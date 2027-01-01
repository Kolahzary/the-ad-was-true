// Simulated confectioners.
import * as R from "./rules.ts";
import type { Day, State } from "./rules.ts";

const rng = (seed: number) => () =>
  ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296;
/** How good a counter looks: free places, slices that are together, and what the guests still want. */
export const value = (d: Day, s: State) => {
  if (s.over === "done") return 1000 - s.used;
  if (s.over) return -500;
  let v = s.done.filter(Boolean).length * 26 + s.sold * 4;
  const places = R.places(d, s),
    free = places.length,
    open = d.orders.filter((_, j) => !s.done[j]);
  v += free * 5 - (free < 3 ? (3 - free) * 14 : 0);
  /* what a mouse will take: good when nobody wants it, bad when somebody does */
  for (const [i, m] of Object.entries(s.mice)) {
    const need = d.orders.reduce(
        (a, o, j) => a + (s.done[j] || o.is === "any" ? 0 : o.k === m.k || (o.is === "half" && o.l === m.k) ? 1 : 0),
        0,
      ),
      near = R.around(d, +i).reduce((a, q) => a + (s.cells[q]?.[m.k] ?? 0), 0);
    v += near * (need ? -1.6 : 1.2) - m.n * (need ? 0.4 : 1.4);
  }
  s.cells.forEach((p, i) => {
    if (!p) return;
    const n = R.total(p),
      many = p.filter(Boolean).length;
    v += Math.max(...p.map((q) => q * q)) * 0.35 - (many - 1) * 2.4;
    if (n === 6 && many > 1) v -= 4;
    for (const o of open)
      if (o.is === "whole" || o.is === "small") v += p[o.k] * 0.25;
      else if (o.is === "half" && n === p[o.k] + p[o.l] && p[o.k] && p[o.l] && p[o.k] < 5 && p[o.l] < 5)
        v += n * 1.7 + 2.4;
    /* room to breathe around */
    v += R.around(d, i).filter((q) => places.includes(q)).length * 0.3;
    /* and close to a glass with something under it */
    v += R.around(d, i).filter((q) => s.under[q]).length * Math.max(...p) * 0.5;
  });
  return v;
};
export type Head = (d: Day, s: State) => [number, number];
const moves = (d: Day, s: State) => {
  const out: [number, number][] = [];
  for (let h = 0; h < s.hand.length; h++) for (const i of R.places(d, s)) out.push([h, i]);
  return out;
};
const after = (d: Day, s: State, [h, i]: [number, number]) => {
  const c = R.copy(s);
  R.put(d, c, h, i);
  return c;
};
/** Puts the first plate anywhere. */
export const blind = (seed: number): Head => {
  const r = rng(seed);
  return (d, s) => {
    const p = R.places(d, s);
    return [0, p[Math.floor(r() * p.length)]];
  };
};
/** Puts a plate next to one with the same cake, and thinks no further. */
export const hasty = (seed: number): Head => {
  const r = rng(seed);
  return (d, s) => {
    const h = Math.floor(r() * s.hand.length),
      p = R.places(d, s)
        .map((i) => ({
          i,
          v:
            R.around(d, i).reduce(
              (a, q) => a + (s.cells[q] ? s.cells[q]!.filter((n, k) => n && s.hand[h][k]).length : 0),
              0,
            ) +
            r() * 0.9,
        }))
        .sort((a, b) => b.v - a.v);
    return [h, p[0].i];
  };
};
/** Looks at every plate and every place once. */
export const good = (seed: number, shaky = 1.5): Head => {
  const r = rng(seed);
  return (d, s) => {
    let best: [number, number] = [0, 0],
      top = -1e9;
    for (const m of moves(d, s)) {
      const v = value(d, after(d, s, m)) + r() * shaky;
      if (v > top) {
        top = v;
        best = m;
      }
    }
    return best;
  };
};
/** Follows several good ways at once: finds out in how few plates a day can be done. */
export const best = (d: Day, width = 60, max = 90): number[][] | null => {
  let way: { s: State; m: number[][]; v: number }[] = [{ s: R.begin(d), m: [], v: 0 }];
  for (let i = 0; i < max && way.length; i++) {
    const seen = new Set<string>(),
      next: typeof way = [];
    for (const w of way)
      for (const m of moves(d, w.s)) {
        const s = after(d, w.s, m);
        if (s.over === "done") return [...w.m, m];
        if (s.over) continue;
        const key = JSON.stringify([s.cells, s.hand, s.done]);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ s, m: [...w.m, m], v: value(d, s) });
      }
    way = next.sort((a, b) => b.v - a.v).slice(0, width);
  }
  return null;
};
export const play = (d: Day, head: Head, max = 160) => {
  const s = R.begin(d);
  while (!s.over && s.used < max) R.put(d, s, ...head(d, s));
  return s;
};
