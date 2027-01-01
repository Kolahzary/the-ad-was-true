// One after the other: whoever publishes holds the branch `publishing-lock` at GitHub, and everybody else waits, also on another computer.
//   node tools/lock.mjs     says who has it
// GitHub makes the branch only while there is none, so of two that try in the same second one gets it. The holder renews it all the time. One that
// stays the same for 10 minutes belongs to a computer that was switched off, and the next one takes it over. Deleting the branch by hand is safe too:
// who lost the lock can't push to main any more, because both go to GitHub as one step.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const REF = "refs/heads/publishing-lock",
  wait = (secs) => new Promise((ok) => setTimeout(ok, secs * 1000));

/** `what` is what the others read, in public. All times are in seconds. */
export const lock = (
  what,
  { cwd, remote = "origin", ref = REF, renew = 120, stale = 600, every = 15, patience = 7200, say = console.log } = {},
) => {
  const git = (input, ...a) =>
      execFileSync("git", a, {
        cwd,
        input,
        encoding: "utf8",
        stdio: "pipe",
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      }).trim(),
    time = () => `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
    began = time(),
    now = () => git("", "ls-remote", remote, ref).split(/\s/)[0],
    /* a commit of its own, with a page that explains the branch to whoever finds it. The last line makes every one different */
    note = () => {
      const page = `# Somebody is publishing\n\n${what}, since ${began}. This branch goes away by itself, see \`tools/lock.mjs\` on main.\n`,
        tree = git(`100644 blob ${git(page, "hash-object", "-w", "--stdin")}\tREADME.md\n`, "mktree");
      return git(`${what}, since ${began}\n\nRenewed ${time()}\n${randomUUID()}\n`, "commit-tree", tree);
    },
    /* from one state to the next, "" is no lock. Only if nobody else was there in between: then it says false, and nothing of it happened */
    swap = (from, to, ...more) => {
      try {
        git("", "push", "-q", "--atomic", `--force-with-lease=${ref}:${from}`, remote, `${to}:${ref}`, ...more);
        return true;
      } catch (e) {
        const is = now();
        if (is === to) return true; // it arrived, only the answer got lost
        if (is === from) throw e;
        return false;
      }
    };
  let mine = "",
    renewed = 0;
  const got = (commit) => {
    mine = commit;
    renewed = Date.now();
    return true;
  };
  return {
    /** Who has it, in words, or "". */
    who() {
      const held = now();
      if (!held) return "";
      try {
        git("", "fetch", "-q", "--no-write-fetch-head", remote, ref);
        return git("", "log", "-1", "--format=%s", held);
      } catch {
        return "somebody"; // renewed or gone between the two questions
      }
    },
    /** Waits until it is ours. */
    async take() {
      let seen = "",
        looks = 0,
        said = "",
        failed = 0;
      for (const end = Date.now() + patience * 1000; Date.now() < end; await wait(every)) {
        try {
          const held = now();
          /* counted in looks and not by the clock: a computer that slept for an hour has not watched for an hour */
          looks = held === seen ? looks + 1 : 0;
          seen = held;
          if (!held || looks * every >= stale) {
            const next = note();
            if (swap(held, next)) return got(next);
          } else {
            const who = this.who();
            if (who && who !== "somebody" && who !== said) say(`waiting for ${(said = who)}`);
          }
          failed = 0;
        } catch (e) {
          if (++failed === 5) throw e;
        }
      }
      return false;
    },
    /** Call it often. false: somebody else has it now. */
    keep() {
      if (!mine) return false;
      if (Date.now() - renewed < renew * 1000) return true;
      try {
        const next = note();
        return swap(mine, next) ? got(next) : !!(mine = "");
      } catch {
        return true; // no internet for a moment: next time
      }
    },
    /** Pushes this commit to the branch, together with the lock. false: the lock was lost, and nothing was pushed. */
    push(commit, branch) {
      const next = note();
      return !!mine && (swap(mine, next, `${commit}:refs/heads/${branch}`) ? got(next) : !!(mine = ""));
    },
    /** Gives it back, at once. */
    free() {
      if (!mine) return;
      try {
        swap(mine, "");
      } catch {
        say("the lock could not be given back. It runs out by itself after 10 minutes");
      }
      mine = "";
    },
  };
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(lock("").who() || "nobody is publishing");
