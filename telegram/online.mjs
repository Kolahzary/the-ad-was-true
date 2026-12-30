// Puts the bot online, and nothing else does: node telegram/online.mjs
// Only from a clean copy of main whose check `tests` is green, and only after the flows on a real phone engine (phone.mjs). Then it looks whether
// the bot is connected and its menu and texts are right. If not, the version from before comes back, and it says why.
//   node telegram/online.mjs try    everything up to that point, and nothing goes online
// Wants to be logged in at Cloudflare (`wrangler login`) and ANDROID_HOME, see phone.mjs. A changed table comes first and by hand, see README.md:
// the version from before has to be able to live with it, because only the Worker comes back, not the table.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const WRANGLER = "pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0".split(" "),
  here = import.meta.dirname,
  root = new URL("..", import.meta.url).pathname,
  HERE = /"HERE": "([^"]+)"/.exec(readFileSync(new URL("wrangler.jsonc", import.meta.url), "utf8"))[1],
  CHECKS = "https://api.github.com/repos/Kolahzary/the-ad-was-true/commits/";

/** What it does with the world, so that the test can put something else there. */
export const real = {
  git: (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim(),
  /** Runs something and shows what it says. Throws when it fails. */
  run: (...a) => execFileSync(a[0], a.slice(1), { cwd: root, stdio: "inherit" }),
  wrangler: (...a) => execFileSync(WRANGLER[0], [...WRANGLER.slice(1), ...a], { cwd: here, encoding: "utf8" }),
  json: async (url) => (await fetch(url, { signal: AbortSignal.timeout(15000), cache: "no-store" })).json(),
  phone: async () => (await import("./phone.mjs")).onPhone(),
  wait: (secs) => new Promise((ok) => setTimeout(ok, secs * 1000)),
  say: console.log,
};

/** The version that all visitors get now. */
const version = ({ wrangler }) => {
  const text = wrangler("deployments", "status", "--json"),
    { versions } = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  if (versions?.length !== 1) throw new Error("Cloudflare shows visitors more than one version. Look at that first");
  return versions[0].version_id;
};
/** Asks the bot how it is until it has been fine three times in a row. Gives back what is wrong, or "". */
const health = async ({ json, wait }) => {
  let good = 0,
    wrong = "";
  /* the bot looks at Telegram once a minute at most, and some of Cloudflare's machines give the old version for a few seconds */
  for (let i = 0; i < 15 && good < 3; i++) {
    await wait(10);
    try {
      const s = await json(`${HERE}status`);
      wrong =
        s.connected !== true
          ? "it is not connected with Telegram"
          : s.menu !== true
            ? "its menu or texts are not right"
            : "";
      if (s.problem) wrong = `${wrong || "it has a problem"}: ${s.problem}`;
    } catch (e) {
      wrong = `it does not answer: ${e.message}`;
    }
    good = wrong ? 0 : good + 1;
  }
  return good < 3 ? wrong || "it is only fine now and then" : "";
};

/** Gives back whether the bot is as it should be. */
export const online = async (w = real, { only = false } = {}) => {
  const { git, run, wrangler, json, phone, say } = w,
    no = (why) => {
      say(`Nothing went online: ${why}`);
      return false;
    };
  git("fetch", "--quiet", "origin", "main");
  const commit = git("rev-parse", "HEAD");
  if (git("status", "--porcelain")) return no("there are changes here that are not committed");
  if (commit !== git("rev-parse", "origin/main")) return no("this is not the newest main");
  /* 15368 is GitHub Actions */
  const { check_runs: checks = [] } = await json(
    `${CHECKS}${commit}/check-runs?check_name=tests&app_id=15368&filter=latest`,
  );
  if (!checks.some((c) => c.conclusion === "success"))
    return no(`the check "tests" is not green for ${commit.slice(0, 7)}`);
  try {
    run("pnpm", "build");
    run("node", "telegram/test.mjs");
  } catch (e) {
    return no(e.message);
  }
  const wrong = await phone().catch((e) => [e.message]);
  if (wrong.length) return no(`on the phone\n  ${wrong.join("\n  ")}`);
  if (only) {
    say("Everything is fine. Nothing went online, this was only a try");
    return true;
  }
  /* before anything changes: what is there now, and is it well? Otherwise it would get the blame for an old problem */
  const before = version(w);
  say(`Online now: ${before}`);
  wrangler("deploy", "--strict", "--message", commit.slice(0, 7));
  const problem = await health(w);
  if (!problem) {
    say(`Online: ${version(w)}, ${commit.slice(0, 7)}. Connected, and the menu and the texts are right`);
    return true;
  }
  say(`Something is wrong: ${problem}. The version from before comes back`);
  wrangler("rollback", before, "--yes", "--message", `${commit.slice(0, 7)}: ${problem}`.slice(0, 100));
  const still = await health(w);
  say(
    still
      ? `${before} is back, and it is still not fine: ${still}. So it was perhaps not the new version`
      : `${before} is back and fine`,
  );
  return false;
};

if (process.argv[1] === import.meta.filename)
  process.exit((await online(real, { only: process.argv[2] === "try" })) ? 0 : 1);
