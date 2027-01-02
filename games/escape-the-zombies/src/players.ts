// Simulated players, for the tests and for making floors.
import * as R from "./rules.ts";
import type { Floor, Move, State } from "./rules.ts";
const pick = <T>(a: T[], random: () => number) => a[Math.floor(random() * a.length)];
/** Numbers that look random and are the same every time. */
export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Wanders about without going straight back, and never into an open mouth. */
export const wanders = (f: Floor, random: () => number, most: number) => {
  let s = f.start,
    was = -1;
  for (let i = 0; i < most; i++) {
    const o = ([0, 1, 2, 3] as Move[])
      .map((d) => R.step(f, s, d))
      .filter((q) => q && (!q.over || q.over === "out")) as State[];
    if (!o.length) return false;
    if (o.some((q) => q.over)) return true;
    const on = o.filter((q) => q.me !== was || q.shut.size !== s.shut.size),
      q = pick(on.length ? on : o, random);
    if (q.me !== s.me) was = s.me;
    s = q;
  }
  return false;
};
const alone = (s: State) => {
  const c = R.copy(s);
  c.zombies = [];
  c.clock = null;
  return c;
};
/** Alone in the building nobody holds a sliding door: he hopes they are open. */
const open = (f: Floor): Floor => (f.slides.size ? { ...f, slides: new Map() } : f);
/** Follows the right way for a while, then wanders, until he is bitten: the steps, and the positions before each of them. */
export const bitten = (f: Floor, random: () => number) => {
  const way = R.solve(f) ?? [],
    right = Math.floor(random() * way.length),
    did: Move[] = [],
    past: State[] = [];
  let s = f.start;
  for (let i = 0; i < 400 && !s.over; i++) {
    const m = did.length < right ? way[did.length] : pick([0, 1, 2, 3, R.WAIT] as Move[], random),
      q = R.step(f, s, m);
    if (!q || q.over === "out") continue;
    past.push(s);
    did.push(m);
    s = q;
  }
  return s.over ? { did, past, s } : null;
};
/** Walks the shortest way as if he were alone in the building, and stands aside only for an open mouth. */
export const hurries = (f: Floor) => {
  let s = f.start;
  for (let i = 0; i < 90; i++) {
    const w = R.solve(open(f), alone(s), 20000);
    if (!w?.length) return false;
    const alive = (m: Move) => {
        const q = R.step(f, s, m);
        return q && (!q.over || q.over === "out") ? q : null;
      },
      q = alive(w[0]) ?? ([4, 0, 1, 2, 3] as Move[]).map(alive).find((x) => x);
    if (!q) return false;
    if (q.over) return true;
    s = q;
  }
  return false;
};
/** Thinks k steps ahead: of all the places he can reach alive he takes the one closest to the way out, as if nobody were there. */
export const plans = (f: Floor, k: number, random: () => number) => {
  const far = new Map<string, number>(),
    dist = (s: State) => {
      const c = alone(s),
        id = R.key(c);
      let d = far.get(id);
      if (d === undefined) far.set(id, (d = R.solve(open(f), c, 4000)?.length ?? 99));
      return d;
    },
    been = new Map<string, number>();
  let s = f.start;
  for (let i = 0; i < 90; i++) {
    const here = R.key(s),
      seen = new Set([here]);
    been.set(here, (been.get(here) ?? 0) + 1);
    if (been.get(here)! > 4) return false;
    let row: { s: State; m: Move | null }[] = [{ s, m: null }],
      best: { v: number; m: Move } | null = null;
    for (let j = 0; j < k && row.length && row.length < 1500 && !best; j++) {
      const on: typeof row = [];
      for (const r of row)
        for (const m of R.MOVES) {
          const q = R.step(f, r.s, m);
          if (!q || (q.over && q.over !== "out")) continue;
          if (q.over) best ??= { v: -1, m: r.m ?? m };
          const id = R.key(q);
          if (seen.has(id)) continue;
          seen.add(id);
          on.push({ s: q, m: r.m ?? m });
        }
      row = on;
    }
    if (!best)
      for (const r of row) {
        const v = dist(r.s) + (been.get(R.key(r.s)) ?? 0) * 2 + random() * 0.5;
        if (r.m !== null && (!best || v < best.v)) best = { v, m: r.m };
      }
    if (!best) return false;
    s = R.step(f, s, best.m)!;
    if (s.over) return s.over === "out";
  }
  return false;
};
