// Every level and a year of daily towers: the stored order wins with the best number, and the odds shown in the game are right.
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
process.chdir(import.meta.dirname);
const tmp = `node_modules/.cache/tower-${process.pid}.mjs`;
await build({
  stdin: {
    contents: `export * from "../../vendor/actual-gameplay/sim/tower"; export { ahead, tooLate } from "./src/ahead";`,
    resolveDir: ".",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: tmp,
});
const T = await import("./" + tmp);
rmSync(tmp);
const { chapters, levels, odds } = JSON.parse(readFileSync("src/levels.gen.json", "utf8"));

/* The rules again, written separately and with nothing remembered between orders, to check the solver's odds and best number. */
const flip = (n) => +String(n).split("").reverse().join("");
const recount = (l) => {
  const wall = new Set(l.walls.flatMap(([a, b]) => [a + "," + b, b + "," + a])),
    W = l.w;
  const touch = (a, b) =>
    (Math.abs(a - b) === W || (Math.abs(a - b) === 1 && Math.floor(a / W) === Math.floor(b / W))) &&
    !wall.has(a + "," + b);
  let best = 0;
  /* an empty tower falls on the next one, and what lies under it is as good as visited, but took no turn */
  const high = Array.from({ length: W }, (_, c) => l.rooms.filter((r, i) => r && i % W === c).length);
  const under = (been) => {
    const all = [...been];
    if (l.falls)
      for (let c = 0; c + 1 < W; c++) {
        const own = Array.from({ length: high[c] }, (_, f) => f * W + c),
          hit = own.at(-1) + 1;
        if (own.every((i) => all.includes(i)) && !all.includes(hit)) all.push(hit);
      }
    return all;
  };
  const walk = (visited, n, keys) => {
    const been = under(visited);
    const can = l.rooms
      .map((_, i) => i)
      .filter(
        (i) =>
          l.rooms[i] &&
          !been.includes(i) &&
          (l.entries.includes(i) || been.some((j) => touch(i, j))) &&
          (!l.rooms[i].locked || keys > 0),
      );
    let p = 0;
    for (const i of can) {
      const r = l.rooms[i];
      let m = n,
        k = keys - (r.locked ? 1 : 0),
        dead = r.max !== undefined && m > r.max,
        won = false;
      for (const t of r.things) {
        if (dead) break;
        if (t.kind === "enemy" || t.kind === "boss" || t.kind === "grower" || t.kind === "melter") {
          const v = Math.max(0, t.n + ((t.grow ?? 0) - (t.melt ?? 0)) * visited.length);
          if (m <= v) dead = true;
          else {
            m += v;
            won = t.kind === "boss";
          }
        } else if (t.kind === "plus") m += t.n;
        else if (t.kind === "times") m *= t.k;
        else if (t.kind === "minus") {
          m -= t.n;
          dead = m <= 0;
        } else if (t.kind === "halve") {
          m = Math.floor(m / t.k);
          dead = m <= 0;
        } else if (t.kind === "mirror") m = flip(m);
        else if (t.kind === "key") k++;
      }
      if (dead) continue;
      if (won) {
        p += 1;
        best = Math.max(best, m);
      } else p += walk([...visited, i], m, k);
    }
    return can.length ? p / can.length : 0;
  };
  return { p: walk([], l.start, 0), best };
};
let bad = 0;
const same = (a, b) => Math.abs(a - b) < 1e-5;
const check = (id, l, claimed) => {
  const s = T.solve(l),
    o = T.playOrder(l, l.solution),
    end = T.playThrough(l, l.solution).sim.outcome,
    a = T.ahead(l, T.startState(l)),
    c = recount(l);
  /* follow the hints from the start: they must reach the best number too */
  let st = T.startState(l),
    final = 0;
  for (;;) {
    const n = T.ahead(l, st).next;
    if (n < 0) break;
    const r = T.enter(l, st, n);
    if (r.result === "win") {
      final = r.final;
      break;
    }
    if (r.result === "loss") break;
    st = r.state;
  }
  const ok =
    o.won &&
    o.final === l.best &&
    end?.won &&
    end.stars === 3 &&
    s.best === l.best &&
    a.best === l.best &&
    final === l.best &&
    c.best === l.best &&
    same(c.p, claimed) &&
    same(s.randomWin, claimed);
  if (!ok) {
    bad++;
    console.log("BAD ", id, { order: o, best: l.best, solver: s.best, hints: final, recount: c, claimed });
  }
  return ok;
};
const ids = chapters.flatMap((c) => c.levels);
if (ids.length !== Object.keys(levels).length) {
  bad++;
  console.log("BAD  chapters and level files differ");
}
for (const id of ids) {
  T.validateLevel(levels[id], true);
  check(id, levels[id], odds[id]);
}

/* Lazy players in our own towers. They all look one room ahead and never walk into a loss they can see. Each plays twice: taking the boss as
   soon as he can be beaten, and leaving him for the end. */
const chaptersIn = (file) => JSON.parse(readFileSync(file, "utf8")).flatMap((c) => c.levels),
  theirs = chaptersIn("../../vendor/actual-gameplay/tower-levels/chapters.json"),
  ours = chaptersIn("levels/chapters.json");
if (ids.join() !== [...theirs, ...ours].join()) {
  bad++;
  console.log("BAD  the old towers come first, in their old order");
}
const FIGHTS = ["enemy", "grower", "melter", "boss"],
  small = ({ fight, gains }) => (gains ? 1e4 - fight : -1);
const lazy = {
  smallest: small,
  biggest: ({ fight, gains }) => (gains ? 1e4 : 0) + fight,
  highest: ({ now }) => now,
  lowest: ({ i }) => -i,
  "lowest right": ({ i, w }) => -Math.floor(i / w) * 10 + (i % w),
  up: ({ i }) => i,
  "snowman first": (o) => (o.snow ? 1e5 : 0) + small(o),
  "snowman last": (o) => (o.snow ? -1e5 : 0) + small(o),
  "mushroom first": (o) => (o.shroom ? 1e5 : 0) + small(o),
  "gifts first": (o) => (o.gains && o.fight < 0 ? 1e5 : 0) + small(o),
};
/* and where several towers stand side by side */
const lazyRow = {
  "a tower down as soon as he can": (o) => (o.fells ? 1e5 : 0) + small(o),
  "a tower down as late as he can": (o) => (o.fells ? -1e5 : 0) + small(o),
  "left to right": ({ i, w }) => -(i % w) * 10 - Math.floor(i / w),
  "right to left": ({ i, w }) => (i % w) * 10 - Math.floor(i / w),
};
const lazyStars = (l, like, bossSoon) => {
  let st = T.startState(l);
  for (;;) {
    const all = T.options(l, st).map((i) => {
        const r = T.enter(l, st, i, false),
          things = l.rooms[i].things,
          foe = things.find((t) => FIGHTS.includes(t.kind)),
          has = (k) => things.some((t) => t.kind === k),
          now = r.state?.power ?? -1;
        return {
          i,
          r,
          now,
          w: l.w,
          gains: now >= st.power,
          fight: foe ? T.thingValue(foe, st.turn) : -1,
          snow: has("melter"),
          shroom: has("grower"),
          boss: has("boss"),
          fells: r.result === "move" && r.fell.length > 0,
        };
      }),
      safe = all.filter((o) => o.r.result !== "loss"),
      open = safe.length ? safe : all,
      rest = open.filter((o) => !o.boss),
      can = bossSoon ? open.find((o) => o.r.result === "win") : undefined,
      pick = can ?? (rest.length ? rest : open).reduce((a, o) => (like(o) > like(a) ? o : a));
    if (pick.r.result === "win") return T.starsFor(pick.r.final, l.best);
    if (pick.r.result === "loss") return 0;
    st = pick.r.state;
  }
};
/* the first one shows what a snowman is, and in the other one the boss is easy and the best number is not */
const EASY = { "first-snow": 3, "whats-the-hurry": 1, timber: 3, "take-it-first": 3 };
for (const id of ours)
  for (const [name, like] of Object.entries(levels[id].falls ? { ...lazy, ...lazyRow } : lazy))
    for (const soon of [true, false])
      if (lazyStars(levels[id], like, soon) > (EASY[id] ?? 0)) {
        bad++;
        console.log("BAD ", id, "is won lazily:", name, soon ? "" : "and the boss last");
      }
const snow = { kind: "melter", n: 10, melt: 3 };
if ([0, 1, 2, 3, 4, 9].map((turn) => T.thingValue(snow, turn)).join() !== "10,7,4,1,0,0") {
  bad++;
  console.log("BAD  a snowman melts the wrong way");
}
/* a row of towers: one falls on the floor beside its roof, takes the next one along when that was its last room, and only once */
const row = levels.domino,
  order = [0, 2, 1, 3, 4],
  seen = [];
let at = T.startState(row);
for (const i of order) {
  const r = T.enter(row, at, i);
  if (r.fell.length) seen.push([i, ...r.fell.map((f) => `${f.from}>${f.room}${f.hit ? "!" : ""}`)].join(" "));
  at = r.state;
}
const last = T.enter(row, at, 6);
if (
  seen.length ||
  last.fell.map((f) => `${f.from}>${f.room}${f.hit}`).join() !== "0>7true,1>8true" ||
  last.state.turn !== 6
) {
  bad++;
  console.log("BAD  the towers don't fall like dominoes", seen, last.fell, last.state);
}
/* without falling, nobody would get out of these */
for (const id of ours)
  if (levels[id].falls && id !== "take-it-first" && T.solve({ ...levels[id], falls: false }).best > 0) {
    bad++;
    console.log("BAD ", id, "can be won without a tower falling");
  }
/* lost: the card says how many rooms ago he could still win, and that is the truth */
const late = [],
  losers = (l, name, luck, careless) => {
    const rooms = [],
      states = [T.startState(l)];
    for (;;) {
      const st = states.at(-1),
        all = T.options(l, st);
      if (!all.length) break;
      const safe = all.filter((i) => T.enter(l, st, i, false).result !== "loss"),
        from = safe.length && !careless ? safe : all,
        i = from[Math.floor(luck() * from.length)],
        r = T.enter(l, st, i, false);
      rooms.push(i);
      if (r.result === "win") return;
      if (r.result === "loss") break;
      states.push(r.state);
    }
    let real = rooms.length - states.length + 1;
    while (T.ahead(l, states[rooms.length - real]).best < 0) real++;
    const says = T.tooLate(l, rooms);
    late.push(real);
    if (says === real) return;
    bad++;
    console.log("BAD ", name, "he could still win", real, "rooms ago, it says", says, rooms);
  };
let seed = 5;
const luck = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const id of ids) for (let k = 0; k < 6; k++) losers(levels[id], id, luck, k % 2);
if (late.length < 100 || late.filter((n) => n > 1).length < 50 || !late.includes(1)) {
  bad++;
  console.log("BAD  too few lost to say anything", late.join(" "));
}
for (let i = 0; i < 366; i++) {
  const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
    l = T.daily(d);
  T.validateLevel(l);
  check(d, l, T.solve(l).randomWin);
}
console.log(bad ? `number-tower: ${bad} FAILED` : `number-tower: ${ids.length} levels and 366 daily towers are right`);
process.exit(bad ? 1 : 0);
