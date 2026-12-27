// Every level: the stored solution wins in par, and random orders win about as often as claimed.
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";

process.chdir(import.meta.dirname);
if (process.argv.length === 2) {
  // no arguments: share the levels out over half the cores
  const n = Math.max(1, Math.min(8, availableParallelism() >> 1));
  const codes = await Promise.all(
    Array.from(
      { length: n },
      (_, i) =>
        new Promise((done) =>
          spawn(process.execPath, ["test.mjs", String(i), String(n)], { stdio: "inherit" }).on("exit", done),
        ),
    ),
  );
  const failed = codes.some((c) => c !== 0);
  console.log(failed ? "pull-the-pin: FAILED" : "pull-the-pin: every level is right");
  process.exit(failed ? 1 : 0);
}
await build({
  entryPoints: ["../../vendor/actual-gameplay/sim/pinpull.ts"],
  nodePaths: ["node_modules"],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: `node_modules/.cache/sim-${process.pid}.mjs`,
});
const { playOut, moves } = await import(`./node_modules/.cache/sim-${process.pid}.mjs`);
rmSync(`node_modules/.cache/sim-${process.pid}.mjs`);
const { levels, odds } = JSON.parse(readFileSync("src/levels.gen.json", "utf8"));
// node test.mjs            all levels, odds recounted where there are at most 4 pulls
// node test.mjs 0 4        the first of 4 shares, to run several at once
// node test.mjs the-works  one level by name, odds always recounted
const name = levels[process.argv[2]] ? process.argv[2] : null,
  only = name ? [] : process.argv.slice(2).map(Number);
let bad = 0,
  i = 0;
for (const [id, level] of Object.entries(levels)) {
  if (name && id !== name) continue;
  if (only.length && i++ % only[1] !== only[0]) continue;
  const o = playOut(level, level.solution).outcome,
    slow = playOut(level, level.solution, 120, 1.5).outcome;
  // exact odds again: walk every pull order, each next pin equally likely
  let p = 0,
    n = 0;
  const all = moves(level);
  const walk = (done, chance) => {
    if (done.length) {
      const r = playOut(level, done);
      if (r.pulled < done.length || r.outcome?.won || done.length === all.length) {
        n++;
        if (r.outcome?.won) p += chance;
        return;
      }
    }
    const left = all.filter((m) => !done.includes(m));
    for (const m of left) walk([...done, m], chance / left.length);
  };
  if (name || all.length <= 4) walk([], 1);
  else p = null;
  const ok = o?.won && o.stars === 3 && slow?.won && (p === null || Math.abs(p - odds[id].win) < 1e-4);
  if (!ok) bad++;
  console.log(
    ok ? "ok  " : "BAD ",
    id,
    "solution",
    o?.won ? o.stars + " stars" : o?.reason,
    "| slow",
    slow?.won ?? false,
    "| odds",
    p === null ? "not recounted" : p.toFixed(4),
    "claimed",
    odds[id].win,
    n,
  );
}
process.exit(bad ? 1 : 0);
