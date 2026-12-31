// Looks at a finished release of the app: files, checksum, version, and the same key as the release before. Changes nothing.
//   node tools/release-check.mjs 1.18
// Needs the GitHub CLI and ANDROID_HOME with build tools.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const version = process.argv[2],
  run = (...a) => execFileSync(a[0], a.slice(1), { encoding: "utf8" }).trim();
if (!/^\d+\.\d+$/.test(version ?? "")) throw new Error("like this: node tools/release-check.mjs 1.18");
const tools = join(process.env.ANDROID_HOME ?? join(homedir(), "Android/Sdk"), "build-tools"),
  newest = readdirSync(tools)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .at(-1),
  tool = (name, ...a) => run(join(tools, newest, name), ...a),
  folder = mkdtempSync(join(tmpdir(), "release-")),
  tags = run("gh", "api", "repos/{owner}/{repo}/releases?per_page=100", "--jq", ".[].tag_name").split("\n"),
  before = tags[tags.indexOf(`v${version}`) + 1];
if (!tags.includes(`v${version}`)) throw new Error(`there is no release v${version}`);
if (!before) throw new Error("there is no release before it to compare the key with");
let bad = 0;
const check = (yes, words) => {
  console.log(yes ? "ok   " : "WRONG", words);
  if (!yes) bad++;
};
const get = (tag) => {
  const to = join(folder, tag);
  run("gh", "release", "download", tag, "-D", to);
  return join(
    to,
    readdirSync(to).find((f) => f.endsWith(".apk")),
  );
};
const signed = (apk) =>
  tool("apksigner", "verify", "--print-certs", apk).match(/certificate SHA-256 digest: (\w+)/)?.[1];
try {
  const apk = get(`v${version}`),
    sum = createHash("sha256").update(readFileSync(apk)).digest("hex"),
    [, code, name] = /versionCode='(\d+)' versionName='([^']+)'/.exec(tool("aapt2", "dump", "badging", apk)),
    [, codeBefore] = /versionCode='(\d+)'/.exec(tool("aapt2", "dump", "badging", get(before)));
  check(readFileSync(`${apk}.sha256`, "utf8").startsWith(sum), "the checksum fits");
  check(name === version, `the version inside is ${name}`);
  check(+code > +codeBefore, `its number is ${code}, after ${codeBefore} in ${before}`);
  const key = signed(apk);
  check(
    key && key === signed(join(folder, before, `the-ad-was-true-${before.slice(1)}.apk`)),
    `the same key as ${before}`,
  );
} finally {
  rmSync(folder, { recursive: true });
}
process.exit(bad ? 1 : 0);
