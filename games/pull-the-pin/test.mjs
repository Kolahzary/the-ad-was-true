// Every level: the stored solution wins in par, random orders win about as often as claimed, and a try sent as a link plays out the same.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";

process.chdir(import.meta.dirname);
if (process.argv.length === 2) {
  // no arguments: share the levels out over half the cores, or as many as SHARES says
  const n = +process.env.SHARES || Math.max(1, Math.min(8, availableParallelism() >> 1));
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
  stdin: {
    contents: `export { moves, playOut as plain } from "../../vendor/actual-gameplay/sim/pinpull"; export { HeapSim as PinSim, playHeap as playOut, TAKE } from "./src/heap"; export * from "./src/try"; export * from "./src/ways";`,
    resolveDir: ".",
  },
  nodePaths: ["node_modules"],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: `node_modules/.cache/sim-${process.pid}.mjs`,
});
const { PinSim, TAKE, playOut, plain, moves, follow, linkOf, readTry, stepOf, wayFrom, waysOf } = await import(
  `./node_modules/.cache/sim-${process.pid}.mjs`
);
rmSync(`node_modules/.cache/sim-${process.pid}.mjs`);
const { chapters, levels, odds, rules, marks } = JSON.parse(readFileSync("src/levels.gen.json", "utf8"));
// node test.mjs            all levels, odds recounted where there are at most 4 pulls
// node test.mjs 0 4        the first of 4 shares, to run several at once
// node test.mjs the-works  one level by name, odds always recounted
const name = levels[process.argv[2]] ? process.argv[2] : null,
  only = name ? [] : process.argv.slice(2).map(Number);
const plainEnd = (level) => {
  const { outcome, seconds } = plain(level, level.solution);
  return { outcome, seconds };
};
let bad = 0,
  i = 0;
/** Pulls these pins, one every 1.6 seconds, between two steps as a finger does. What the game would write down. */
const player = (id, pins) => {
  const sim = new PinSim(levels[id]),
    pulls = [];
  while (!sim.finished && stepOf(sim) < 7200) {
    const at = stepOf(sim),
      next = at % 97 === 40 ? pins[(at - 40) / 97] : null;
    if (next && sim.pull(next)) pulls.push({ id: next, at });
    sim.frame();
  }
  const o = sim.outcome;
  return (
    o && {
      sim,
      t: {
        level: id,
        pulls,
        end: stepOf(sim),
        stars: o.won ? o.stars : 0,
        tries: 4,
        hints: 1,
        rules: marks[id] ?? rules,
      },
    }
  );
};
/** The same try, read from its link and watched. */
const sameAgain = (id, pins) => {
  const made = player(id, pins);
  if (!made) return false;
  const t = readTry(new URL(linkOf(made.t)).hash, levels);
  if (JSON.stringify(t) !== JSON.stringify(made.t)) return false;
  const sim = new PinSim(levels[id]);
  while (!sim.finished && stepOf(sim) < 7200) (follow(sim, t), sim.frame());
  return stepOf(sim) === t.end && JSON.stringify(sim.outcome) === JSON.stringify(made.sim.outcome);
};
if (!name && !(only[0] > 0)) {
  /* people have stars at the first 60 levels, and have sent tries at them: same levels, same order, same rules */
  const all = chapters.flatMap((c) => c.levels),
    short = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12),
    order = short(all.slice(0, 60).join()),
    own = short(
      all
        .slice(0, 60)
        .map((id) => marks[id] ?? "")
        .join(),
    );
  if (rules !== "87eff58" || order !== "b736a8960031" || own !== "e16a88a92b2a")
    (bad++, console.log("BAD  the first 60 levels or the rules are not what they were:", rules, order, own));
  if (new Set(all).size !== all.length || all.length !== Object.keys(levels).length || all.some((id) => !odds[id]))
    (bad++, console.log("BAD  a level is missing in a chapter, or there twice, or has no odds"));
  /* anybody can write a link: only a try that is possible is played */
  const id = Object.keys(levels).find((q) => levels[q].pins.length > 1),
    { t } = player(id, levels[id].solution),
    good = new URL(linkOf(t)).hash,
    [a, b] = levels[id].pins.map((p) => p.id);
  const wrong = {
    empty: "",
    "no such level": good.replace(id, "nowhere"),
    "a level called constructor": good.replace(id, "constructor"),
    "no such pin": good.replace(/pulls=\w+/, "pulls=zz"),
    "no pins": good.replace(/pulls=[^&]*/, "pulls="),
    "a pin twice": good.replace(/pulls=[^&]*/, `pulls=${a}.1_${a}.2`),
    "back in time": good.replace(/pulls=[^&]*/, `pulls=${a}.9_${b}.2`),
    "over before the last pull": good.replace(/end=\d+/, "end=0"),
    "four stars": good.replace(/stars=\d/, "stars=4"),
    "no tries": good.replace(/&tries=\d+/, ""),
    "text for a number": good.replace(/tries=\d+/, "tries=<b>1"),
    "text for the rules": good.replace(/rules=\w+/, "rules=<b>"),
  };
  for (const [what, hash] of Object.entries(wrong))
    if (hash === good || readTry(hash, levels)) (bad++, console.log("BAD  a link with", what, "is played"));
  /* ice: a drop of fire melts it a moment later, a blast does if it is in reach, and whoever is in it is not there until then */
  const base = { id: "ice", name: "", hint: "", parPins: 1, winWhen: "treasureReachesHero", solution: ["p1"] },
    pin = { id: "p1", x: 100, y: 200, w: 40, side: "left" },
    actors = { hero: { x: 120, y: 100 }, treasure: { x: 330, y: 87 }, foes: [] },
    walls = [
      { x: 86, y: 200, w: 14, h: 60 },
      { x: 140, y: 200, w: 14, h: 60 },
    ],
    block = { x: 90, y: 68, w: 60, h: 60, holds: "hero" };
  const melted = (more) => {
    const sim = new PinSim({ ...base, pins: [pin], walls, actors, ice: [block], ...more });
    let there = !!sim.hero;
    sim.replay(["p1"]);
    while (!sim.finished && sim.elapsed < 12 && !sim.ice[0].gone)
      (sim.frame(), (there ||= !!sim.hero && !sim.ice[0].gone));
    const { since, gone } = sim.ice[0];
    return { gone, after: gone ? sim.elapsed - since : null, there, back: !!sim.hero };
  };
  const fire = { pools: [{ liquid: "lava", x: 102, y: 214, w: 36, h: 30, count: 6 }] },
    water = { pools: [{ liquid: "water", x: 102, y: 214, w: 36, h: 30, count: 6 }] },
    /* the fire falls on a crate, this far to the right of the ice */
    crate = (far) => ({
      pins: [{ ...pin, x: 150 + far - 20 }],
      walls: walls.map((w) => ({ ...w, x: w.x + 50 + far - 20 })),
      pools: [{ liquid: "lava", x: 152 + far - 20, y: 214, w: 36, h: 30, count: 6 }],
      bombs: [{ x: 150 + far, y: 80 }],
    });
  for (const [what, more, want] of [
    ["fire on ice", fire, true],
    ["water on ice", water, false],
    ["a blast next to ice", crate(50), true],
    ["a blast far from ice", crate(130), false],
  ]) {
    const { gone, after, there, back } = melted(more);
    if (gone !== want || back !== want || there || (want && Math.abs(after - 1.5) > 0.1))
      (bad++, console.log("BAD ", what, { gone, after, there, back }));
  }
}
/* 1-5: water, then the floor, however long somebody waits in between. He walks over the floor meanwhile, and must fall with it */
const [share, shares] = only.length ? only : [0, 1],
  hangs = [];
if (!name || name === "down-and-out") {
  const level = levels["down-and-out"],
    [water, floor] = level.solution;
  for (let k = 0; k <= 84; k++) {
    if (k % shares !== share) continue;
    const pause = 0.8 + k * 0.05,
      sim = new PinSim(level);
    while (!sim.finished && sim.elapsed < pause + 10) {
      if (!sim.pulled.length && sim.elapsed >= 1) sim.pull(water);
      if (sim.pulled.length === 1 && sim.elapsed >= 1 + pause) sim.pull(floor);
      sim.frame();
    }
    if (!sim.outcome?.won) hangs.push(pause.toFixed(2));
  }
  if (hangs.length)
    (bad++, console.log("BAD  down-and-out is not won with these seconds between the pulls:", ...hangs));
}
for (const [id, level] of Object.entries(levels)) {
  if (name && id !== name) continue;
  if (only.length && i++ % only[1] !== only[0]) continue;
  const o = playOut(level, level.solution).outcome,
    slow = playOut(level, level.solution, 120, 1.5).outcome;
  /* exact odds again: every order, each next pin equally likely. Where an order ends early, all that begin the same end there too */
  let p = 0,
    n = 0;
  const all = moves(level),
    ended = new Set();
  /** Whether somebody gets there who pulls these, waits, and takes the coins as soon as he may. */
  const wins = (way) => {
    const sim = new PinSim(level);
    sim.modest = true;
    sim.replay(way);
    while (!sim.finished && sim.elapsed < 120) sim.frame();
    return sim.outcome?.won;
  };
  const end = (way, won) => {
    ended.add(way.join());
    n++;
    if (won) p += way.reduce((chance, _, k) => chance / (all.length - k), 1);
  };
  const walk = (done) => {
    const over = () => done.some((_, k) => ended.has(done.slice(0, k + 1).join()));
    if (over()) return;
    if (done.length < all.length) return all.filter((m) => !done.includes(m)).forEach((m) => walk([...done, m]));
    const sim = new PinSim(level),
      at = [];
    /* who guesses takes the coins as soon as he may */
    sim.modest = true;
    sim.replay(done);
    while (!sim.finished && sim.elapsed < 120) {
      sim.frame();
      if (sim.pulled.length > at.length) at.push(sim.elapsed);
    }
    /* after 8 seconds the next pin goes even if things still move: without it, this beginning may win */
    for (let k = 1; k < at.length; k++)
      if (at[k] - at[k - 1] > 7.9 && !over() && wins(done.slice(0, k))) end(done.slice(0, k), true);
    if (!over()) end(done.slice(0, at.length), sim.outcome?.won);
  };
  if (name || all.length <= 4) walk([]);
  else p = null;
  /* what the light bulb knows: every order it goes by wins, and together they are all the orders that do */
  const ways = waysOf(level),
    chance = (way) => way.reduce((c, _, k) => c / (all.length - k), 1),
    known =
      Math.abs(ways.reduce((a, w) => a + chance(w), 0) - odds[id].win) < 1e-4 &&
      ways.every((w) => w.every((_, k) => wayFrom(level, w.slice(0, k + 1)))) &&
      ways.slice(1).every((w) => playOut(level, w).outcome?.won && playOut(level, w, 120, 1.5).outcome?.won);
  /* coins lie still until somebody pulls */
  const rest = new PinSim(level);
  while (level.heaps && rest.elapsed < 12) rest.frame();
  const still = !rest.finished && !rest.got && Object.values(rest.lost).every((n) => !n);
  /* the solution, then what is left, so that it always ends */
  const again = sameAgain(id, [...new Set([...level.solution, ...moves(level)])]);
  /* without ice and coins in it, a level is what it was before there was either */
  const { outcome, seconds } = playOut(level, level.solution),
    asBefore =
      !!level.ice ||
      !!level.heaps ||
      JSON.stringify([outcome, seconds]) === JSON.stringify(Object.values(plainEnd(level)));
  const ok =
    asBefore &&
    still &&
    again &&
    known &&
    o?.won &&
    o.stars === 3 &&
    slow?.won &&
    (p === null || Math.abs(p - odds[id].win) < 1e-4);
  if (!ok) bad++;
  console.log(
    ok ? "ok  " : "BAD ",
    id,
    "solution",
    o?.won ? o.stars + " stars" : o?.reason,
    "| slow",
    slow?.won ?? false,
    "| sent",
    again ? "the same" : "DIFFERENT",
    "| ways",
    known ? ways.length : "WRONG",
    ...(asBefore ? [] : ["| NOT AS WITHOUT ICE"]),
    ...(still ? [] : ["| COINS MOVE BY THEMSELVES"]),
    "| odds",
    p === null ? "not recounted" : p.toFixed(4),
    "claimed",
    odds[id].win,
    n,
  );
}
process.exit(bad ? 1 : 0);
