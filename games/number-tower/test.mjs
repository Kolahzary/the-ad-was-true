// Every level and a year of daily towers: the stored order wins with the best number, and the odds shown in the game are right.
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
process.chdir(import.meta.dirname);
const tmp = `node_modules/.cache/tower-${process.pid}.mjs`;
await build({
  stdin: {
    contents: `export * from "../../vendor/actual-gameplay/sim/tower"; export { ahead } from "./src/ahead";`,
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
  const walk = (been, n, keys) => {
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
        if (t.kind === "enemy" || t.kind === "boss" || t.kind === "grower") {
          const v = t.n + (t.grow ?? 0) * been.length;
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
      } else p += walk([...been, i], m, k);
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
for (let i = 0; i < 366; i++) {
  const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
    l = T.daily(d);
  T.validateLevel(l);
  check(d, l, T.solve(l).randomWin);
}
console.log(bad ? `number-tower: ${bad} FAILED` : `number-tower: ${ids.length} levels and 366 daily towers are right`);
process.exit(bad ? 1 : 0);
