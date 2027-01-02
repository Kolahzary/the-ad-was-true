// Brings a tested pull request to main, which publishes the website. Ask the owner first: AGENTS.md.
//   node tools/publish.mjs 371              only says whether pull request 371 could go
//   node tools/publish.mjs 371 --publish    waits for its turn, the tests and other checks, pushes exactly that commit to main, waits for the website
// One after the other, see lock.mjs. Has main moved on, the change is put on top of it and tested again. Only when that needs a decision it stops.
// Needs git and the GitHub CLI, logged in.
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { general, openComments, said } from "./comments.mjs";
import { lock } from "./lock.mjs";
import { result } from "./patience.mjs";

const [number, really] = process.argv.slice(2),
  run = (...a) => execFileSync(a[0], a.slice(1), { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim(),
  api = (path, jq) => run("gh", "api", `repos/{owner}/{repo}/${path}`, "--jq", jq),
  wait = (secs) => new Promise((ok) => setTimeout(ok, secs * 1000)),
  stop = (words) => {
    console.log(words);
    process.exit(1);
  };
if (!/^\d+$/.test(number ?? "") || (really && really !== "--publish"))
  stop("like this, with the number of the pull request: node tools/publish.mjs 371 [--publish]");
/* what GitHub has, not what lies here: a branch on this computer may be older or newer than what was tested */
const head = () => {
  const [state, base, sha, branch, own, draft] = api(
    `pulls/${number}`,
    '[.state, .base.ref, .head.sha, .head.ref, (.head.repo.full_name == .base.repo.full_name | tostring), (.draft | tostring)] | join(" ")',
  ).split(" ");
  if (state !== "open") stop(`pull request ${number} is ${state}`);
  if (base !== "main") stop(`pull request ${number} goes to ${base}, not to main`);
  if (own !== "true") stop(`pull request ${number} comes from somebody else: the owner decides about it`);
  if (draft === "true")
    stop(`pull request ${number} is a draft, and drafts are not tested: first \`gh pr ready ${number}\``);
  return { sha, branch };
};
const { sha, branch } = head(),
  turn = lock(`pull request ${number}`);
let commit = sha;
run("git", "fetch", "-q", "origin", `pull/${number}/head`);

/** Does it still sit on top of main? */
const fits = () => {
  run("git", "fetch", "-q", "origin", "main");
  if (run("git", "rev-parse", "origin/main") === commit) stop("this commit is main already");
  try {
    run("git", "merge-base", "--is-ancestor", "origin/main", commit);
    return true;
  } catch {
    return false;
  }
};
/** Puts the same change on top of the newest main and pushes the branch. In a folder of its own, so nobody's work is touched. */
const onTop = () => {
  /* a rebase would flatten it, and the pull requests in it would not close by themselves */
  if (run("git", "rev-list", "--merges", `origin/main..${commit}`))
    stop(
      "main has moved on, and this branch has others merged into it: merge origin/main into it by hand, push it, and try again",
    );
  const dir = mkdtempSync(join(tmpdir(), "publish-")),
    there = (...a) => run("git", "-C", dir, ...a);
  let next = "";
  run("git", "worktree", "add", "-q", "--detach", dir, commit);
  try {
    there("rebase", "-q", "origin/main");
    next = there("rev-parse", "HEAD");
  } catch {
    /* next stays empty */
  }
  run("git", "worktree", "remove", "--force", dir);
  if (!next) stop("main has moved on, and both changed the same lines: rebase by hand, push the branch, and try again");
  if (next === run("git", "rev-parse", "origin/main")) stop("everything in it is on main already");
  run(
    "git",
    "push",
    "-q",
    `--force-with-lease=refs/heads/${branch}:${commit}`,
    "origin",
    `${next}:refs/heads/${branch}`,
  );
  commit = next;
  console.log(
    `main had moved on. ${branch} sits on top of it now, as ${next.slice(0, 7)}, and is tested again. Your own copy of the branch is the old one`,
  );
};
/** The newest check `tests` of exactly this commit. An older run may have been stopped by a newer one, and publishing skips it for a tested commit. */
const tests = () => {
  try {
    return api(
      `commits/${commit}/check-runs?check_name=tests&filter=all`,
      '[(.check_runs // [])[] | select(.conclusion != "skipped")] | sort_by(.started_at) | last | if . == null then "missing" else .conclusion // .status end',
    );
  } catch (e) {
    if (String(e.stderr).includes("HTTP 422")) stop("GitHub doesn't know this commit");
    throw e;
  }
};
/** GitHub has a run of the tests for this commit that waits for machines or is working. Meanwhile the check itself is missing. */
const running = () =>
  api(
    `actions/workflows/tests.yml/runs?head_sha=${commit}`,
    '[.workflow_runs[] | select(.status != "completed")] | length',
  ) !== "0";
/** Is something else still looking at this commit? A review somebody asked for is one of these checks. */
const looking = () =>
  api(
    `commits/${commit}/check-runs?filter=latest&per_page=100`,
    '[.check_runs[] | select(.status != "completed") | .name] | join(", ")',
  );
/** Every comment gets an answer before it goes out: AGENTS.md. */
const answered = () => {
  const open = openComments(number);
  if (open.length)
    stop(
      `not answered yet: ${open.map((c) => `${c.id} ${c.where}`).join(", ")}. See node tools/comments.mjs ${number}`,
    );
};

const heard = general(said(number));
if (heard) console.log(heard);
const fitted = fits();
console.log(run("git", "log", "--oneline", `origin/main..${commit}`));
if (!really) {
  answered();
  const now = tests(),
    still = looking(),
    who = turn.who(),
    could = now === "success" && !still;
  console.log(
    `tests: ${now}.${still ? ` Still looking: ${still}.` : ""}${who ? ` First comes ${who}.` : ""}${fitted ? "" : " Main has moved on, so it will be put on top of it and tested again."} ${could ? "It could go: --publish does it" : "Not yet"}`,
  );
  process.exit(could && fitted ? 0 : 1);
}
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => process.exit(1));
process.on("exit", () => turn.free());
const lost = () => stop("not published: somebody else has taken over the lock, see tools/lock.mjs"),
  pause = async () => {
    await wait(15);
    if (!turn.keep()) lost();
  };
if (!(await turn.take())) stop("not published: two hours were not enough to get a turn");
if (head().sha !== commit) stop("not published: the pull request has changed while this waited. Look at it again");
for (let round = 1; ; round++) {
  if (!fits()) {
    if (round > 3) stop("not published: main moves on all the time. Somebody pushes without tools/publish.mjs");
    onTop();
  }
  const now = await result({ tests, running, pause });
  if (now !== "success") stop(`not published, tests: ${now}`);
  let still = looking();
  for (let i = 0; i < 60 && still; i++) {
    await pause();
    still = looking();
  }
  if (still) stop(`not published, still looking after 15 minutes: ${still}`);
  answered();
  if (fits()) break;
}
if (head().sha !== commit) stop("not published: somebody pushed to the pull request. Look at it again");
if (!turn.push(commit, "main")) lost();
console.log(`main is ${commit.slice(0, 7)} now, the website follows`);
let site = "";
for (let i = 0; i < 80 && !site; i++) {
  await wait(15);
  turn.keep();
  site = api(`actions/workflows/pages.yml/runs?head_sha=${commit}`, '.workflow_runs[0].conclusion // ""');
}
if (site !== "success") stop(`the website: ${site || "not done after 20 minutes"}. Look at it now`);
console.log("the website is online. Look at the changed page");
