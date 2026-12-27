// Every level: the stored solution wins with three stars, drawn at once and drawn like a finger at any frame rate, and
// the odds shown in the game are what they were counted to be. The fake ad has to lose.
import { build } from "esbuild";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
process.chdir(import.meta.dirname);
// node test.mjs             everything, shared out over half the cores; recounts the first 60 random lines of each level
// node test.mjs the-lot     one level by name, all 500 random lines recounted
// node test.mjs count       counts all 500 lines of every level again and writes src/odds.json (a minute or two)
/* Processors round the last digit differently, and that can tip a line that only just holds: 1 of the 1800 on GitHub's x64 machines against an Arm Mac. */
const SLACK = 1;
const ALL = 500, FEW = 60, [what, share, shares] = process.argv.slice(2);
if (!share && (!what || what === "count")) {
  const n = Math.max(1, Math.min(8, availableParallelism() >> 1)), won = {}, first = {};
  const codes = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done) => fork("test.mjs", [what ?? "all", String(i), String(n)]).on("message", ([id, few, all]) => { first[id] = few; won[id] = all; }).on("exit", done))));
  const failed = codes.some((c) => c !== 0);
  if (what === "count" && !failed) { const order = JSON.parse(readFileSync("src/levels.gen.json", "utf8")).chapters.flatMap((c) => c.levels), sorted = (o) => Object.fromEntries(order.map((id) => [id, o[id]])); writeFileSync("src/odds.json", JSON.stringify({ of: ALL, won: sorted(won), first: sorted(first) }, null, 1) + "\n"); }
  console.log(failed ? "save-the-dog: FAILED" : what === "count" ? "save-the-dog: src/odds.json is new" : "save-the-dog: every level is right"); process.exit(failed ? 1 : 0);
}
const tmp = `node_modules/.cache/dog-${process.pid}.mjs`;
await build({ stdin: { contents: `export * from "../../vendor/actual-gameplay/sim/savedog"; export { Loop } from "./src/loop"; export { AD_LINE } from "./src/ad"; export { fallen, struck } from "./src/hurt";`, resolveDir: "." }, nodePaths: ["node_modules"], bundle: true, format: "esm", platform: "node", outfile: tmp });
const { AD_LINE, DogSim, Loop, fallen, playOut, struck } = await import("./" + tmp); rmSync(tmp);
const { chapters, levels } = JSON.parse(readFileSync("src/levels.gen.json", "utf8")), odds = what === "count" ? null : JSON.parse(readFileSync("src/odds.json", "utf8"));
const vec = (line) => line.map(([x, y]) => ({ x, y }));

/* ---------- the random lines: the same ones for a level every time. The recipe is Actual Gameplay's (scripts/savedog-suite.ts) ---------- */
const dice = (word) => { let s = 0x811c9dc5; for (const c of word) s = Math.imul(s ^ c.charCodeAt(0), 0x01000193); return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* Bars, arcs, walls, corners and tents near the dog, 45 to 95% of the ink. */
const randomLines = (level, n) => {
  const roll = dice(level.id), r = { between: (a, b) => a + (b - a) * roll(), pick: (list) => list[Math.floor(roll() * list.length)] }, { x, y } = level.dogs[0], tenth = (v) => Math.round(v * 10) / 10;
  return Array.from({ length: n }, () => {
    const kind = r.pick(["bar", "bar", "arc", "arc", "arc", "wall", "l", "tent"]), long = r.between(0.45, 0.95) * level.inkBudget, cx = x + r.between(-40, 40), top = Math.min(y + r.between(25, 90), 760); let p;
    if (kind === "bar") p = [[cx - long / 2, top], [cx + long / 2, top]];
    else if (kind === "arc") { const q = Math.min(long / Math.PI, 140), lift = r.between(0, 30); p = Array.from({ length: 11 }, (_, i) => [cx + q * Math.cos((Math.PI * i) / 10), y - 10 + lift + q * Math.sin((Math.PI * i) / 10)]); }
    else if (kind === "wall") { const s = r.pick([-1, 1]), a = cx + s * r.between(28, 60), b = cx + s * r.between(28, 60); p = [[a, y - 14], [b, y - 14 + Math.min(long, 140)]]; }
    else if (kind === "l") { const s = r.pick([-1, 1]); p = [[cx - s * long * 0.35, top], [cx + s * 30, top], [cx + s * 30, top - Math.min(long * 0.45, 120)]]; }
    else { const h = Math.min(long / 2.3, 120); p = [[cx - h, y - 12], [cx, y - 12 + h * 0.9], [cx + h, y - 12]]; }
    return p.map(([a, b]) => [tenth(Math.min(Math.max(a, 8), 394)), tenth(Math.min(Math.max(b, 40), 800))]);
  });
};
const saved = (level, lines) => lines.filter((l) => playOut(level, { strokes: [vec(l)] }).outcome?.won).length;

/* ---------- like in the game: a finger, and frames of any length ---------- */
const RATES = { 30: () => 1 / 30, 60: () => 1 / 60, 144: () => 1 / 144, "120 with hiccups": (i) => (i % 37 === 0 ? 0.07 : i % 5 === 0 ? 0.021 : 1 / 120) };
const drawn = (level, lines, wait) => {
  const log = [], sim = new DogSim(level, (c) => { if (c.type !== "loop") log.push(`${sim.elapsed.toFixed(6)} ${c.type} ${c.name ?? c.clip ?? ""} ${c.x?.toFixed(4) ?? ""}`); }), loop = new Loop(sim), todo = [...lines];
  for (let i = 0; i < 9000 && !sim.finished; i++) {
    if (todo.length && (todo.length === lines.length ? i >= 5 : sim.elapsed >= 0.3)) {
      const line = todo.shift(); sim.begin({ x: line[0][0], y: line[0][1] });
      for (let k = 1; k < line.length; k++) { const [a, b] = [line[k - 1], line[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5); for (let j = 1; j <= n; j++) sim.extend({ x: a[0] + ((b[0] - a[0]) * j) / n, y: a[1] + ((b[1] - a[1]) * j) / n }); }
      sim.end();
    }
    loop.advance(wait(i));
  }
  return { won: !!sim.outcome?.won, stars: sim.outcome?.stars, reason: sim.outcome?.reason, ink: sim.inkUsed, log: log.join("\n") };
};

const ids = chapters.flatMap((c) => c.levels), only = levels[what] ? what : null; let bad = 0;
const check = (ok, ...say) => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", ...say); };
if (what && what !== "all" && what !== "count" && !only) { console.log("no level called", what); process.exit(1); }
if (what === "count") { for (const [i, id] of ids.entries()) if (i % shares === +share) { const lines = randomLines(levels[id], ALL), few = saved(levels[id], lines.slice(0, FEW)); process.send([id, few, few + saved(levels[id], lines.slice(FEW))]); } process.exit(0); }
if (share === "0") {
  check(ids.length === 30 && Object.keys(levels).length === 30 && ids.every((id) => levels[id]?.id === id), "30 levels, all in a chapter");
  const ad = drawn(levels[ids[0]], [AD_LINE], RATES[60]); check(ad.reason?.startsWith("The bees got"), "fake ad:", ad.reason ?? "SURVIVED");
  /* with several pups, the one drawn as hurt is the one the rules name */
  let losses = 0, wrong = 0; const who = new Set();
  for (const level of ids.map((id) => levels[id]).filter((l) => l.dogs.length > 1)) for (const line of [null, ...randomLines(level, 25)]) {
    let hit = null; const sim = new DogSim(level, (c) => { if (c.type === "fx") hit ??= struck(sim.dogs, c.name, c.x, c.y); }); if (line) sim.commit(vec(line)); for (let i = 0; i < 3000 && !sim.finished; i++) sim.frame();
    const o = sim.outcome; if (!o || o.won) continue; hit ??= fallen(sim.dogs); const named = sim.dogs.filter((d) => o.reason.toLowerCase().includes(d.id.toLowerCase())); if (named.length !== 1) continue; losses++; who.add(level.id + named[0].id); if (named[0] !== hit) wrong++;
  }
  check(losses > 20 && who.size > 2 && !wrong, "the pup that was hit is the one that looks it:", losses, "losses,", wrong, "wrong");
  /* fire burns a hole in this line and makes two pieces of it. They must fall on; a piece with a zero-length end once got a big invisible box and jumped up */
  const sim = new DogSim(levels.hearth); sim.commit(vec([[184, 253], [210, 199], [266, 181], [293, 127]])); let pieces = 0, up = 0;
  for (let i = 0, last = 999; i < 60; i++) { sim.frame(); const top = Math.max(...sim.strokes.flatMap((s) => s.world.map((q) => q.y))); up = Math.max(up, top - last); last = top; pieces = Math.max(pieces, sim.strokes.length); }
  check(pieces === 2 && up < 5, "a burning line falls on:", pieces, "pieces, highest jump up", up.toFixed(1));
}
for (const [i, id] of ids.entries()) {
  if (only ? id !== only : i % shares !== +share) continue; const level = levels[id];
  const at = playOut(level).outcome, lines = level.solution.strokes.map((s) => s.points), runs = Object.values(RATES).map((f) => drawn(level, lines, f));
  /* a second line can land one step earlier or later, so only levels with one line must match moment for moment */
  const same = runs.every((r) => r.won && r.stars === 3 && r.ink === runs[0].ink && (lines.length > 1 || r.log === runs[0].log));
  const n = only ? ALL : FEW, again = saved(level, randomLines(level, n)), claimed = only ? odds.won[id] : odds.first[id];
  check(at?.won && at.stars === 3 && same && odds.of === ALL && Math.abs(again - claimed) <= SLACK, id.padEnd(20), "solution", at?.won ? at.stars + " stars" : at?.reason, "| by finger", runs.map((r) => (r.won ? r.stars : r.reason)).join(" "), same ? "same at every frame rate" : "DIFFERS", `| random lines ${again} of ${n}, counted before ${claimed}`);
}
process.exit(bad ? 1 : 0);
