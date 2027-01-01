// Brings a tested pull request to main, which publishes the website. Ask the owner first: AGENTS.md.
//   node tools/publish.mjs 371              only says whether pull request 371 could go
//   node tools/publish.mjs 371 --publish    waits for the tests and the review, pushes exactly that commit to main, waits for the website
// Needs git and the GitHub CLI, logged in.
import { execFileSync } from "node:child_process";
import { openComments } from "./comments.mjs";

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
const [state, base, commit, own] = api(
  `pulls/${number}`,
  '[.state, .base.ref, .head.sha, (.head.repo.full_name == .base.repo.full_name | tostring)] | join(" ")',
).split(" ");
if (state !== "open") stop(`pull request ${number} is ${state}`);
if (base !== "main") stop(`pull request ${number} goes to ${base}, not to main`);
if (own !== "true") stop(`pull request ${number} comes from somebody else: the owner decides about it`);
run("git", "fetch", "-q", "origin", `pull/${number}/head`);

/** Does it still sit on top of main? */
const fits = () => {
  run("git", "fetch", "-q", "origin", "main");
  if (run("git", "rev-parse", "origin/main") === commit) stop("this commit is main already");
  try {
    run("git", "merge-base", "--is-ancestor", "origin/main", commit);
  } catch {
    stop("main has moved on: rebase, push the branch, and let it be tested again");
  }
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
/** Is something else still looking at this commit? The review that comes by itself is one of these checks. */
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

fits();
console.log(run("git", "log", "--oneline", `origin/main..${commit}`));
let now = tests();
if (!really) {
  answered();
  const still = looking();
  console.log(
    `tests: ${now}.${still ? ` Still looking: ${still}.` : ""} ${now === "success" && !still ? "It could go: --publish does it" : "Not yet"}`,
  );
  process.exit(now === "success" && !still ? 0 : 1);
}
for (let i = 0; i < 120 && ["missing", "queued", "in_progress", "waiting", "pending"].includes(now); i++) {
  await wait(15);
  now = tests();
}
if (now !== "success") stop(`not published, tests: ${now}`);
let still = looking();
for (let i = 0; i < 60 && still; i++) {
  await wait(15);
  still = looking();
}
if (still) stop(`not published, still looking after 15 minutes: ${still}`);
answered();
fits();
run("git", "push", "-q", "origin", `${commit}:refs/heads/main`);
console.log(`main is ${commit.slice(0, 7)} now, the website follows`);
let site = "";
for (let i = 0; i < 80 && !site; i++) {
  await wait(15);
  site = api(`actions/workflows/pages.yml/runs?head_sha=${commit}`, '.workflow_runs[0].conclusion // ""');
}
if (site !== "success") stop(`the website: ${site || "not done after 20 minutes"}. Look at it now`);
console.log("the website is online. Look at the changed page");
