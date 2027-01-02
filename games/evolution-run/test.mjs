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
    contents: `export * from "./src/sim"; export * from "./src/save"; export * from "./src/levels"; export * from "./src/players"; export * from "./src/more";`,
    resolveDir: import.meta.dirname,
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: out,
  logLevel: "silent",
});
const G = await import(out + "?" + Date.now());
/** So many levels are drawn from numbers, the others are laid by hand. */
const OLD = 15;
if (process.argv[2] === "seeds") {
  console.log(
    G.levels
      .slice(0, OLD)
      .map((_, i) => `  [${G.search(i).join(", ")}],`)
      .join("\n"),
  );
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
/* the same where it matters: the rows as they stand in the levels. Whoever is hit by one row is not hit by the next, wherever they run */
{
  const bad = [];
  let pairs = 0;
  G.levels.forEach((_, i) => {
    const c = G.course(i);
    c.stretches.forEach((s, next) => {
      const hurts = (t, x) => G.effect(t, x) === "hurt",
        rows = [...new Set(s.items.filter((t) => t.kind === "ball" || t.kind === "meteor").map((t) => t.z))];
      rows.slice(1).forEach((z, k) => {
        if (z - rows[k] > 12) return;
        pairs++;
        for (const x of [-2, 0, 2])
          for (const to of [-2, 0, 2]) {
            const at = (z, x) => s.items.some((t) => t.z === z && hurts(t, x));
            if (!at(rows[k], x) || !at(z, to)) continue;
            const r = Object.assign(G.newRun(c), {
              next,
              item: s.items.findIndex((t) => t.z === rows[k]),
              z: rows[k] - 0.1,
              x,
            });
            let hits = 0;
            while (r.z < z + 1)
              hits += G.move(r, 1 / 60, r.z > rows[k] ? to : x).filter((e) => e.type === "hurt").length;
            if (hits !== 1) bad.push(`level ${i + 1} at ${z}: ${hits} hits from ${x} to ${to}`);
          }
      });
    });
  });
  assert(pairs > 30, `only ${pairs} pairs of rows`);
  assert.deepEqual(bad, [], `${bad.length} times hit twice`);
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
/* where the road forks */
{
  const fork = () => {
    const c = course(2, [2, 40, item("time", 20, -1.6, 1), item("time", 20, 1.6, -1)], [1, 60]);
    c.stretches[0].or = 4;
    c.stretches[0].ways = [[10, 30]];
    return G.newRun(c);
  };
  const a = fork();
  assert.equal(types(go(a, 41, -2)), "time,beat", "the left side wants the one age");
  const b = fork(),
    ev = go(b, 41, 2);
  assert.deepEqual([ev.at(-1).type, ev.at(-1).was, ev.at(-1).want], ["fail", 2, 4], "the right side the other");
  const c = fork();
  go(c, 15, 1);
  go(c, 29, -2);
  assert.ok(Math.abs(c.x - G.HEDGE) < 1e-9, "nobody gets through a hedge");
  go(c, 35, -2);
  assert.equal(c.x, -2, "after it one is free again");
  const d = fork();
  go(d, 12, 0.1);
  assert.ok(d.x >= G.HEDGE, "whoever runs into the middle is on one side of it");
}
{
  const c = G.lay({
    speed: 10,
    start: 1,
    world: "Snow",
    parts: [
      [[1, 3], "+.h [ -^x 3|0 ] o.. 3@1.3 _"],
      [2, "3~-6 [ +^+ !", "Night"],
    ],
  });
  const [a, b] = c.stretches;
  assert.deepEqual(
    a.items.map((t) => [t.kind, t.x, t.d, t.e]),
    [
      ["time", -2, 1, 0],
      ["heart", 2, 0, 0],
      ["time", -1.6, -1, 0],
      ["meteor", 1.6, 0, 0],
      ["gates", 0, 3, 0],
      ["ball", -2, 0, 0],
      ["slide", 1.3, 3, 0],
    ],
    "rows of a part",
  );
  assert.deepEqual([a.want, a.or, a.world, b.want, b.or, b.world], [1, 3, "Snow", 2, undefined, "Night"]);
  assert.ok(G.split(a, a.items[2].z) && !G.split(a, a.items[5].z), "a hedge ends where the row says so");
  assert.ok(G.split(b, b.z), "or goes on to the obstacle");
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
assert.equal(G.levels.length, 27);
assert.equal(G.levels.length, OLD + G.MORE.length);
assert.equal(G.MORE.length, 3 * G.CHAPTERS.length);
const rows = [],
  hard = [];
G.levels.slice(0, OLD).forEach((level, i) => {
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
/* the levels where the road forks. In these the side one takes decides about the next obstacle too, so only the better side has to lead on. */
const AHEAD = ["And then?", "On the edge", "Wolf and dragon"],
  share = (c, player) => {
    let won = 0,
      stars = 0;
    for (let k = 0; k < 40; k++) {
      const r = G.play(c, player(k));
      if (r.over === "won") {
        won++;
        stars += r.hearts;
      }
    }
    return { won: won / 40, stars: stars / Math.max(1, won) };
  };
G.MORE.forEach((l, j) => {
  const c = G.course(OLD + j),
    n = `level ${OLD + j + 1}, ${l.name}`,
    all = c.stretches;
  assert.deepEqual(c, G.course(OLD + j), n + " is the same every time");
  const flat = all.flatMap((s) => [...s.items.map((t) => t.z), s.z]);
  assert.ok(
    flat.every((z, k) => !k || z >= flat[k - 1]),
    n + " in order",
  );
  if (l.boss) assert.equal(all.filter((s) => s.boss).length, c.hits + 2, n + ": two more parts than hits");
  assert.ok(!all.some((s) => s.boss && s.items.some((t) => t.kind === "heart")), n + ": no hearts at the boss");
  /* whoever got past an obstacle, on either side and at any step of that age, can get past the next one */
  let could = 0;
  all.slice(1).forEach((s, k) => {
    const lost = [];
    for (const [side, age] of [
      [-1, all[k].want],
      [1, all[k].or ?? all[k].want],
    ])
      for (let t = (age - 1) * 3; t < age * 3; t++) {
        const r = G.newRun({ ...c, hits: 0, stretches: [{ ...s, boss: false }] });
        Object.assign(r, { z: all[k].z, x: side * 1.5, time: t });
        const p = G.planner();
        while (!r.over) G.move(r, 1 / 60, p(r));
        if (r.hearts < 3) lost.push(t);
      }
    if (AHEAD.includes(l.name)) could += lost.length ? 1 : 0;
    else assert.deepEqual(lost, [], `${n} part ${k + 2} cannot be done from some steps`);
  });
  if (AHEAD.includes(l.name)) assert.ok(could >= 2, n + ": it never matters how one gets past");
  const plan = G.play(c, G.planner());
  assert.equal(plan.over + plan.hearts, "won3", n + " can be won with 3 hearts");
  for (const [way, p] of [
    ["left", () => -2],
    ["right", () => 2],
    ["in the middle", () => 0],
    ["always forward", G.greedy()],
  ])
    assert.equal(G.play(c, p).over, "lost", `${n}: ${way} is enough`);
  const careful = share(c, G.careful),
    late = share(c, (k) => G.careful(k, { late: 0.25, off: 0.8 })),
    blind = share(c, (k) => G.careful(k, { ahead: 0 })),
    arrow = share(c, G.arrow),
    lost = share(c, G.wander),
    secs = plan.z / c.speed,
    say = ({ won, stars }) => `${Math.round(won * 100)}% ${stars.toFixed(1)}`;
  rows.push(
    `${OLD + j + 1} ${l.name.padEnd(16)} ${secs.toFixed(0)}s  careful ${say(careful)}  late ${say(late)}  only the next one ${say(blind)}  only the arrow ${say(arrow)}  no plan ${say(lost)}`,
  );
  assert.ok(secs > 22 && secs < 50, `${n} takes ${secs}`);
  if (careful.won < 0.95 || careful.stars < 2) hard.push(`${n}: somebody who looks wins only ${say(careful)}`);
  if (late.won < 0.7) hard.push(`${n}: somebody who is a little late wins only ${say(late)}`);
  assert.ok(lost.won <= 0.2, `${n}: running about wins ${say(lost)}`);
  assert.ok(arrow.stars < 2.8, `${n}: only following the arrow wins ${say(arrow)}`);
  /* one miss, a single step beside the age, is not the end: whoever looks can catch up */
  let ended = 0,
    missed = 0;
  all.slice(0, -1).forEach((s, k) => {
    for (const time of [(s.want - 1) * 3 - 1, s.want * 3])
      for (let seed = 0; seed < 4; seed++) {
        const r = G.newRun(c),
          p = G.careful(seed);
        let done = false,
          hit = false;
        while (!r.over) {
          if (!done && r.next === k && r.item >= s.items.length) {
            done = true;
            r.time = Math.max(0, Math.min(14, time));
          }
          for (const e of G.move(r, 1 / 60, p(r))) if (e.type === "fail") hit = true;
        }
        if (hit) missed++;
        if (hit && r.over !== "won") ended++;
      }
  });
  assert.ok(ended <= missed * 0.1, `${n}: one miss is the end in ${ended} of ${missed}`);
  if (AHEAD.includes(l.name)) assert.ok(blind.stars < 2, `${n}: looking ahead is not needed`);
});
if (process.argv[2] === "table") console.log(rows.join("\n"));
assert.deepEqual(hard, []);
console.log(`evolution-run: rules, saving and ${G.levels.length} levels are right`);
