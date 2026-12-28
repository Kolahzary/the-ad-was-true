// The rules are right, saved data cannot break the game, and simulated players show that every level is fair and needs steering.
// node test.mjs          everything
// node test.mjs table    how a casual player does on each level, for balancing
// node test.mjs seeds    looks for the parts of every level again, for SEEDS in src/levels.ts
import { build } from "esbuild";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
process.chdir(import.meta.dirname);
mkdirSync("node_modules/.cache", { recursive: true });
const out = "./node_modules/.cache/evo.mjs";
await build({
  stdin: {
    contents: `export * from "./src/sim"; export * from "./src/save"; export * from "./src/levels"; export * from "./src/players";`,
    resolveDir: import.meta.dirname,
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: out,
  logLevel: "silent",
});
const G = await import(out + "?" + Date.now());
if (process.argv[2] === "seeds") {
  console.log(G.levels.map((_, i) => `  [${G.search(i).join(", ")}],`).join("\n"));
  process.exit();
}
const item = (kind, z, x = 0, d = 0, e = 0) => ({ kind, z, x, d, e });
const course = (start, ...stretches) => ({
  start,
  speed: 10,
  hits: 0,
  stretches: stretches.map(([want, z, ...items]) => ({ want, z, items, boss: false })),
});
/** Runs straight at x until z, and gives back all events. */
const go = (run, z, x = 0) => {
  const ev = [];
  while (run.z < z && !run.over) ev.push(...G.move(run, 1 / 60, x));
  return ev;
};
const types = (ev) => ev.map((e) => e.type).join();

/* time and ages */
assert.deepEqual([0, 2, 3, 8, 9, 14].map(G.ageOf), [1, 1, 2, 3, 4, 5]);
{
  const r = G.newRun(course(1, [2, 40, item("time", 5, 0, 1), item("time", 8, 0, 1), item("time", 11, 2, 1)]));
  assert.equal(r.time, 1, "starts in the middle of its age");
  const ev = go(r, 20);
  assert.equal(r.time, 3, "picks up what it touches, misses the other lane");
  assert.equal(types(ev), "time,time,age");
  assert.deepEqual([ev[2].from, ev[2].to], [1, 2]);
}
{
  const r = G.newRun(course(5, [1, 40, item("gates", 5, 0, 6, -3)]));
  go(r, 10, -2);
  assert.equal(r.time, 14, "time stops at the last age");
}
{
  const r = G.newRun(course(3, [1, 40, item("gates", 5, 0, 3, -3)]));
  go(r, 10, 2);
  assert.equal(G.ageOf(r.time), 2, "right half of a pair");
}
{
  const g = item("slide", 50, 1, 3);
  assert.ok(Math.abs(G.slideX(g, 50) - 1) < 1e-9);
  assert.ok(
    new Set([0, 10, 20, 30].map((z) => Math.sign(G.slideX(g, z)))).size === 2,
    "a sliding gate crosses the road",
  );
  const a = G.newRun(course(3, [1, 80, g]));
  go(a, 60, 1.5);
  assert.equal(G.ageOf(a.time), 4);
  const b = G.newRun(course(3, [1, 80, g]));
  go(b, 60, -2);
  assert.equal(G.ageOf(b.time), 3, "can be missed");
}
{
  const g = item("flip", 50, 0, 3, -3);
  assert.deepEqual(G.halves(g, 50), [3, -3]);
  assert.deepEqual(G.halves(g, 44), [3, -3], "no swap in the last metres");
  assert.deepEqual(G.halves(g, 40), [-3, 3]);
}
/* dodging */
{
  const r = G.newRun(course(1, [1, 60, item("ball", 10), item("ball", 13), item("ball", 30), item("heart", 40)]));
  const ev = go(r, 50);
  assert.equal(types(ev), "hurt,hurt,heart", "no second hit right after the first");
  assert.equal(r.hearts, 2);
}
{
  const r = G.newRun(course(1, [1, 60, item("meteor", 10)]));
  go(r, 20, 2);
  assert.equal(r.hearts, 3);
}
{
  const r = G.newRun(course(1, [1, 60, item("heart", 10)]));
  go(r, 20);
  assert.equal(r.hearts, 3, "never more than three");
}
/* obstacles */
{
  const r = G.newRun(course(1, [1, 10], [2, 20]));
  const ev = go(r, 30);
  assert.equal(types(ev), "beat,fail,won");
  assert.equal(r.hearts, 2);
  assert.equal(r.time, 1, "a mistake costs a heart, not your time");
  assert.deepEqual([ev[1].was, ev[1].want], [1, 2]);
}
{
  const r = G.newRun(course(1, [5, 10], [5, 20], [5, 30], [1, 40]));
  assert.equal(types(go(r, 60)), "fail,fail,fail,lost");
  assert.equal(r.over, "lost");
}
{
  const c = course(1, [1, 10], [2, 20], [1, 30], [1, 40], [1, 50]);
  c.hits = 3;
  c.stretches.forEach((s) => (s.boss = true));
  const r = G.newRun(c);
  assert.equal(types(go(r, 80)), "beat,fail,beat,beat,won", "a boss needs three hits");
  assert.equal(r.next, 4);
}
{
  const r = G.newRun(course(1, [1, 50]));
  G.move(r, 1 / 60, 2);
  assert.ok(r.x > 0.1 && r.x < 0.5, "follows the finger fast, but does not jump");
  G.move(r, 1, 99);
  assert.equal(r.x, G.EDGE);
}
/* saving */
for (const t of [undefined, "{", "null", "7", '{"done":5}', '{"done":[1]}', '{"seen":"x"}'])
  assert.deepEqual(G.loadSave(t), { done: {}, seen: false }, String(t));
assert.deepEqual(
  G.loadSave('{"done":{"0":3,"1":9,"2":"x"}}'),
  { done: { 0: 3 }, seen: true },
  "whoever has stars has seen the ad",
);
assert.equal(G.loadSave('{"seen":true}').seen, true);
assert.deepEqual(
  G.loadSave('{"seen":true,"later":7}'),
  { done: {}, seen: true, later: 7 },
  "keeps what a newer version saved",
);

/* the first lesson: whoever grabs every blue coin is right for the lion, whoever then grabs every orange one is right for the rocks */
{
  const c = G.course(0);
  let t = 1;
  for (const [k, want] of [
    [0, 2],
    [1, 1],
  ]) {
    for (const it of c.stretches[k].items) t = G.shift(t, it.d);
    assert.equal(G.ageOf(t), want, "lesson " + (k + 1));
  }
}

/* the levels, with players */
assert.equal(G.levels.length, 15);
const rows = [],
  hard = [];
G.levels.forEach((level, i) => {
  const c = G.course(i),
    n = "level " + (i + 1);
  assert.deepEqual(c, G.course(i), n + " is the same every time");
  assert.deepEqual(G.SEEDS[i], G.search(i), n + " has old numbers: node test.mjs seeds prints the new ones");
  const flat = c.stretches.flatMap((s) => [...s.items.map((t) => t.z), s.z]);
  assert.ok(
    flat.every((z, k) => !k || z >= flat[k - 1]),
    n + " in order",
  );
  c.stretches.forEach((s, k) => {
    const lost = G.reach(s);
    if (!i && k < 2) for (const t of [...lost]) if (k ? t > 6 : t !== 1) lost.delete(t);
    /* the lesson: times nobody has there */ assert.equal(
      lost.size,
      0,
      `${n} part ${k + 1} cannot be done from time ${[...lost]}`,
    );
  });
  const think = G.play(c, G.thinker());
  assert.equal(think.over + think.hearts, "won3", n + " can be won with 3 hearts");
  assert.ok(G.play(c, () => 0).hearts < 3, n + ": doing nothing is enough");
  if (i) assert.ok(G.play(c, G.greedy()).hearts < 3, n + ": always forward is enough");
  let won = 0,
    stars = 0;
  for (let k = 0; k < 60; k++) {
    const r = G.play(c, G.casual(k));
    if (r.over === "won") {
      won++;
      stars += r.hearts;
    }
  }
  const secs = think.z / c.speed;
  rows.push(
    `${String(i + 1).padStart(2)} ${level.world.padEnd(8)} ${secs.toFixed(0)}s  casual wins ${Math.round((won / 60) * 100)}%  ${(stars / Math.max(1, won)).toFixed(1)} stars  nothing: ${G.play(c, () => 0).over}`,
  );
  assert.ok(secs > 18 && secs < 60, `${n} takes ${secs}`);
  if (won < (i < 3 ? 54 : 27)) hard.push(`${n}: a casual player wins only ${won} of 60`);
});
if (process.argv[2] === "table") console.log(rows.join("\n"));
assert.deepEqual(hard, []);
console.log("evolution-run: rules, saving and 15 levels are right");
