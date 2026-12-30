// For the tests: finds every machine of a level that wins without being touched again, and plays it the lazy ways.
// A machine in which each gear is needed is a way from a crank to every end, laid over each other.
import { begin, step } from "./src/fight.ts";
import { boardOf } from "./src/levels.ts";
import { allOf, clash, drives, far, fits, meet, run } from "./src/rules.ts";
const KINDS = ["small", "big", "double"],
  REACH = [1, 3, 3];
/** Plays a fight with a list of [from which second on, how fast every device turns]. */
export const fight = (l, parts) => {
  const dev = l.ends.map((e) => e.name),
    f = begin(l.foes, dev);
  while (!f.over && f.t < 90) step(f, dev, parts.findLast((p) => p[0] <= f.t + 1e-6)[1]);
  return f;
};
/** The board as numbers: a gear is kind * pegs + peg. */
export const survey = (l) => {
  const b = boardOf(l),
    n = b.pegs.length,
    all = KINDS.flatMap((kind) => b.pegs.map((_, at) => ({ kind, at }))),
    dist = (p, q) => far(b.pegs[p.at], b.pegs[q.at]),
    /* whom every gear drives, and how much faster */
    meets = all.map((p) =>
      all.flatMap((q, i) => {
        const m = p.at !== q.at && drives(b, p, q);
        return m ? [[i, m]] : [];
      }),
    ),
    bad = all.map((p) =>
      all.map((q) => p.at === q.at || (!meet(p.kind, q.kind, dist(p, q)) && clash(p.kind, q.kind, dist(p, q)))),
    ),
    fixed = allOf(b, []).map((g) => KINDS.indexOf(g.kind) * n + g.at),
    may = all.map((g) => b.box[g.kind] > 0 && fits(b, allOf(b, []), g)),
    sim = new Map(),
    /** What comes of a machine: the same speeds always end the same way. */
    ends = (mine) => {
      const r = run(b, mine),
        key = r.drive.map((v) => v.toFixed(3)).join();
      if (!sim.has(key)) sim.set(key, fight(l, [[0, r.drive]]));
      return sim.get(key);
    };
  return { b, n, all, meets, bad, fixed, may, ends };
};
/** All ways from the cranks to the end with number k, as [speed, gears]. */
export const waysTo = (s, k) => {
  const { b, n, meets, bad, fixed, may } = s,
    goal = b.ends[k],
    out = [],
    used = [0, 0, 0],
    chain = [],
    near = meets.map((m) => new Set(m.map((q) => q[0])));
  const go = (g, v) => {
    if (g % n === goal.at) {
      if (!goal.heavy || 1 / Math.abs(v) > goal.heavy - 0.01) out.push([v, chain.filter((x) => !fixed.includes(x))]);
      return;
    }
    let reach = 6;
    KINDS.forEach((kind, i) => (reach += (b.box[kind] - used[i]) * 2 * REACH[i]));
    for (const x of fixed.slice(1)) reach += 2 * REACH[Math.floor(x / n)];
    for (const [p, q] of b.belts) reach += far(b.pegs[p], b.pegs[q]);
    if (far(b.pegs[g % n], b.pegs[goal.at]) > reach) return;
    for (const [c, ratio] of meets[g]) {
      const mine = !fixed.includes(c),
        kind = Math.floor(c / n);
      if (mine && (!may[c] || used[kind] >= b.box[KINDS[kind]])) continue;
      if (chain.some((x) => x === c || (x !== g && near[x].has(c)) || bad[x][c])) continue;
      if (mine) used[kind]++;
      chain.push(c);
      go(c, v * ratio);
      chain.pop();
      if (mine) used[kind]--;
    }
  };
  b.cranks.forEach((_, i) => {
    chain.push(fixed[i]);
    go(fixed[i], i ? -1 : 1);
    chain.pop();
  });
  return out;
};
/** Every machine that wins, without gears that nobody needs. */
export const machines = (l) => {
  const s = survey(l),
    { b, n, all, bad } = s,
    /* the ways to every end, sorted by the speed they give; the bow doesn't wind the wrong way round */
    ways = b.ends.map((e, k) => {
      const by = new Map([[0, [[]]]]);
      for (const [v, way] of waysTo(s, k)) {
        const speed = e.name === "bow" && e.way && Math.sign(v) !== e.way ? 0 : +v.toFixed(6);
        by.set(speed, [...(by.get(speed) ?? []), way]);
      }
      return [...by];
    }),
    found = new Map(),
    /* only speeds that win are worth a look */
    pick = (k, drive, lists) => {
      if (k < ways.length) {
        for (const [v, list] of ways[k]) pick(k + 1, [...drive, v], [...lists, list]);
        return;
      }
      if (fight(l, [[0, drive]]).over === "won") lay(0, [], lists);
    },
    lay = (k, set, lists) => {
      if (k === lists.length) {
        found.set([...set].sort((x, y) => x - y).join(), set);
        return;
      }
      for (const way of lists[k]) {
        const more = way.filter((x) => !set.includes(x));
        if (more.some((x) => set.some((y) => bad[x][y]))) continue;
        const q = [...set, ...more];
        if (!KINDS.some((kind, i) => q.filter((x) => Math.floor(x / n) === i).length > b.box[kind]))
          lay(k + 1, q, lists);
      }
    };
  pick(0, [], []);
  return [...found.values()]
    .map((q) => q.map((x) => all[x]))
    .filter((m) => {
      const f = s.ends(m);
      if (f.over !== "won") return false;
      return !m.some((_, i) => {
        const less = s.ends(m.filter((_, k) => k !== i));
        return less.over === "won" && less.hearts >= f.hearts;
      });
    });
};
/** For a level that has to be changed: speeds that would win from the start to the end, whether there is a machine for them or not. */
export const always = (l) => {
  const some = [0, 1 / 9, 1 / 3, 1, 3, 9],
    of = (e) => (e.name === "door" ? [...some, ...some.slice(1).map((v) => -v)] : some),
    go = (k, drive) => {
      if (k < l.ends.length)
        return of(l.ends[k])
          .map((v) => go(k + 1, [...drive, v]))
          .find(Boolean);
      return fight(l, [[0, drive]]).over === "won" ? drive : undefined;
    };
  return go(0, []);
};
/** How often somebody wins who doesn't think. touch: every gear goes where it turns; stop: they pull as soon as it would win. */
export const lazy = (l, { touch, stop }, times, random) => {
  const s = survey(l),
    { b, n, all, meets, bad, may } = s;
  let won = 0,
    stuck = 0;
  for (let t = 0; t < times; t++) {
    const box = KINDS.flatMap((kind, i) => Array(b.box[kind]).fill(i));
    for (let i = box.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [box[i], box[j]] = [box[j], box[i]];
    }
    const mine = [];
    let r = run(b, []);
    for (const kind of box) {
      const free = (x) => may[x] && Math.floor(x / n) === kind && !mine.some((y) => bad[y][x]),
        gears = mine.map((x) => all[x]),
        from = touch
          ? allOf(b, gears).flatMap((g, i) =>
              r.speed[i] ? meets[KINDS.indexOf(g.kind) * n + g.at].map((q) => q[0]) : [],
            )
          : all.map((_, i) => i),
        spots = [...new Set(from)].filter(free);
      if (!spots.length) continue;
      mine.push(spots[Math.floor(random() * spots.length)]);
      if (!touch) continue;
      const now = mine.map((x) => all[x]);
      r = run(b, now);
      if (r.stuck.length || (stop && s.ends(now).over === "won")) break;
    }
    const m = mine.map((x) => all[x]);
    if (run(b, m).stuck.length) stuck++;
    else if (s.ends(m).over === "won") won++;
  }
  return { won: won / times, stuck: stuck / times };
};
