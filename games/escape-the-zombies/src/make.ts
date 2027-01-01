// Looks for the floors of the day. Too slow for a phone, so a year of them is made beforehand: see make.mjs and days.ts.
// It begins with any floor and changes a little at a time, as long as that brings it closer to what a good floor has to be.
import { dice, hurries, plans } from "./players.ts";
import * as R from "./rules.ts";
import type { Floor, Move } from "./rules.ts";

/** A floor while it is being made: what is on every square, and on the edge to its right (even) and below it (odd). */
export interface Draft {
  w: number;
  h: number;
  on: string[];
  edge: string[];
}
/** What the floors of a weekday are about. Monday first. Signs as in `read`; A B = 1 are doors, they stand on an edge. */
export const KITS: string[][] = [
  ["abABz", "abABzz", "abABzs", "abABzO"],
  ["mzz", "mz=", "mzzaA", "mm=z", "mszaA"],
  ["#Oz", "#zz", "#OzaA", "#zaA", "#Os"],
  ["ozz", "osz", "ozO", "ozaA", "ossaA"],
  ["fzaA", "fzz", "fzO", "fsaA", "fz#"],
  ["1*z", "1*#z", "1*sz", "1*zaA", "1*zO"],
  ["raA", "rO", "r#", "rm", "rz", "rOaA"],
];
/** `*` in a kit is the sliding door that belongs to the mat. */
const DOOR: Record<string, string> = { A: "A", B: "B", "=": "=", "*": "1" };

export const lines = (d: Draft): string[] => {
  const out = ["+" + "-+".repeat(d.w)];
  for (let y = 0; y < d.h; y++) {
    let a = "|",
      b = "+";
    for (let x = 0; x < d.w; x++) {
      const i = y * d.w + x,
        under = d.edge[i * 2 + 1];
      a += d.on[i] + (x === d.w - 1 ? "|" : d.edge[i * 2]);
      b += (y === d.h - 1 ? "-" : under === "|" ? "-" : under) + "+";
    }
    out.push(a, b);
  }
  return out;
};
/** Edges between two squares, not those of the building. */
const inner = (d: Draft) => {
  const e: number[] = [];
  for (let i = 0; i < d.w * d.h; i++) {
    if (i % d.w < d.w - 1) e.push(i * 2);
    if (i < d.w * (d.h - 1)) e.push(i * 2 + 1);
  }
  return e;
};
const floorOf = (d: Draft) => R.read(lines(d));
/** Nobody builds a room that one can't get into. */
const whole = (d: Draft) => {
  const seen = new Set([0]),
    row = [0];
  for (const i of row)
    for (const [j, e, can] of [
      [i + 1, i * 2, i % d.w < d.w - 1],
      [i - 1, i * 2 - 2, i % d.w > 0],
      [i + d.w, i * 2 + 1, i < d.w * (d.h - 1)],
      [i - d.w, (i - d.w) * 2 + 1, i >= d.w],
    ] as [number, number, boolean][])
      if (can && d.edge[e] !== "|" && !seen.has(j)) {
        seen.add(j);
        row.push(j);
      }
  return seen.size === d.w * d.h;
};

/** Every position one can get into, where each step leads, and how far it is from there to the way out (-1: there is none any more). */
export const chart = (f: Floor, most: number) => {
  const all = [f.start],
    id = new Map([[R.key(f.start), 0]]),
    to: number[][] = [],
    far: number[] = [];
  for (let i = 0; i < all.length; i++) {
    to[i] = [];
    for (const m of R.MOVES) {
      const s = R.step(f, all[i], m);
      if (!s || (s.over && s.over !== "out")) continue;
      if (s.over) {
        to[i].push(-1);
        continue;
      }
      const k = R.key(s);
      let j = id.get(k);
      if (j === undefined) {
        if (all.length >= most) return null;
        id.set(k, (j = all.length));
        all.push(s);
      }
      to[i].push(j);
    }
  }
  const from: number[][] = all.map(() => []);
  let row: number[] = [];
  to.forEach((t, i) => {
    far[i] = -1;
    for (const j of t)
      if (j >= 0) from[j].push(i);
      else if (far[i] < 0) {
        far[i] = 1;
        row.push(i);
      }
  });
  for (let n = 2; row.length; n++) {
    const on: number[] = [];
    for (const i of row)
      for (const j of from[i])
        if (far[j] < 0) {
          far[j] = n;
          on.push(j);
        }
    row = on;
  }
  return { to, far };
};
export type Chart = NonNullable<ReturnType<typeof chart>>;
/** Of the positions in the first steps: how many have no way out any more, though nobody says so? */
export const doomed = (c: Chart, steps: number) => {
  const seen = new Set([0]);
  let row = [0];
  for (let n = 0; n < steps; n++) {
    row = [...new Set(row.flatMap((i) => c.to[i]))].filter((i) => i >= 0 && !seen.has(i));
    for (const i of row) seen.add(i);
  }
  return [...seen].filter((i) => c.far[i] < 0).length / seen.size;
};
/** Taps at random, never into an open mouth, and takes a few steps back where nothing else is left. How often is that the way out? */
export const gropes = (c: Chart, random: () => number, tries = 300) => {
  let won = 0;
  for (let n = 0; n < tries; n++) {
    const past = [0];
    for (let t = c.far[0] * 4; t > 0; t--) {
      const i = past[past.length - 1],
        o = c.to[i].filter((j) => j !== past[past.length - 2] && j !== i);
      if (!o.length) {
        past.length = Math.max(1, past.length - 3);
        continue;
      }
      const j = o[Math.floor(random() * o.length)];
      if (j < 0) {
        won++;
        break;
      }
      past.push(j);
    }
  }
  return won / tries;
};
/** The shortest way out of a floor, Infinity if there is none (or if it takes too long to find out). */
const long = (f: Floor) => R.solve(f, f.start, 9000)?.length ?? Infinity;
/** How much does each thing matter? How far off is the way out without it: shorter, longer, or none at all. */
export const matters = (map: string[], way: number): [string, number][] => {
  const out: [string, number][] = [],
    put = (y: number, x: number, c: string) => map.map((l, i) => (i === y ? l.slice(0, x) + c + l.slice(x + 1) : l));
  map.forEach((l, y) => {
    for (let x = 0; x < l.length; x++) {
      const square = y % 2 === 1 && x % 2 === 1,
        edge = !square && /[AB=1]/.test(l[x]);
      if (square ? !/[zrsabmo#Of]/.test(l[x]) : !edge) continue;
      const n = Math.abs(long(R.read(put(y, x, " "))) - way);
      /* a sliding door also must not be one that could as well be a wall */
      const shut = edge && l[x] === "1" ? Math.abs(long(R.read(put(y, x, y % 2 ? "|" : "-"))) - way) : n;
      out.push([l[x], Math.min(n, shut)]);
    }
  });
  return out;
};
export const SHORT = 12,
  LONG = 18;
/** What a floor of the day has to be, as points. Full marks: 10. `bar` saves the slow questions for floors that can still win. */
const marks = (d: Draft, bar: number): number => {
  if (!whole(d)) return -1;
  const map = lines(d),
    f = R.read(map),
    c = chart(f, 3500);
  if (!c) return -1;
  const way = c.far[0];
  if (way < 0) return 0;
  let p = 1 + Math.min(1, way / SHORT) * 3;
  if (way > LONG) p -= (way - LONG) * 0.5;
  if (way < 7) return p;
  /* nobody says that a floor is lost already, so that must not happen in the first steps, and seldom soon after */
  p += (1 - doomed(c, 3)) * 0.5 + (1 - Math.max(0, doomed(c, 5) - 0.15)) * 0.5;
  p += 1 - Math.min(1, Math.max(0, gropes(c, dice(5), 120) - 0.02) * 5);
  if (p + 4 < bar) return p;
  const m = matters(map, way);
  p += (m.filter(([, n]) => n > 1).length / m.length) * 3;
  if (p + 1 < bar) return p;
  return p + (hurries(f) ? 0 : 1);
};
export interface Found {
  map: string[];
  way: number;
  think: number;
}
/** How many steps does one have to think ahead? 99: even 12 are not enough. */
export const think = (f: Floor) => {
  for (const k of [1, 2, 3, 4, 5, 6, 8, 10, 12]) {
    let won = 0;
    for (let i = 0; i < 4; i++) if (plans(f, k, dice(i + 1))) won++;
    if (won > 2) return k;
  }
  return 99;
};
const full = (p: number) => p > 9.999;
/** Standing about and walking up and down is no way out worth looking for. */
export const lively = (f: Floor, way: Move[]) => {
  let s = f.start,
    stood = 0;
  const been = new Set([s.me]);
  for (const m of way) {
    s = R.step(f, s, m)!;
    if (m === R.WAIT) stood++;
    been.add(s.me);
  }
  return stood < 3 && been.size > way.length / 2;
};
/** One floor with these things, or null if this beginning leads nowhere. */
export const grow = (kit: string, random: () => number, tries = 700): Found | null => {
  const pick = <T>(l: T[]) => l[Math.floor(random() * l.length)],
    w = random() < 0.6 ? 5 : 6,
    h = w === 5 ? pick([6, 7]) : pick([5, 6, 7]),
    d: Draft = { w, h, on: Array(w * h).fill(" "), edge: Array(w * h * 2).fill(" ") },
    edges = inner(d);
  for (const e of edges) if (random() < 0.2) d.edge[e] = "|";
  for (const c of "@E" + kit)
    if (DOOR[c]) d.edge[pick(edges.filter((e) => " |".includes(d.edge[e])))] = DOOR[c];
    else d.on[pick(d.on.flatMap((q, i) => (q === " " ? [i] : [])))] = c;
  let best = marks(d, 0);
  for (let n = 0; n < tries && !full(best); n++) {
    if (n === 150 && best < 5) return null;
    if (n === 400 && best < 8) return null;
    const on = [...d.on],
      edge = [...d.edge];
    for (let k = 1 + Math.floor(random() * 3); k > 0; k--) {
      const r = random();
      if (r < 0.45) {
        const e = pick(edges.filter((e) => " |".includes(d.edge[e])));
        d.edge[e] = d.edge[e] === "|" ? " " : "|";
      } else if (r < 0.85) {
        const i = pick(d.on.flatMap((q, i) => (q !== " " ? [i] : []))),
          x = (i % w) + Math.floor(random() * 5) - 2,
          y = Math.floor(i / w) + Math.floor(random() * 5) - 2,
          j = random() < 0.3 ? Math.floor(random() * w * h) : y * w + x;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        [d.on[i], d.on[j]] = [d.on[j], d.on[i]];
      } else {
        const locks = edges.filter((e) => !" |".includes(d.edge[e]));
        if (!locks.length) continue;
        const a = pick(locks),
          b = pick(edges);
        [d.edge[a], d.edge[b]] = [d.edge[b], d.edge[a]];
      }
    }
    const p = marks(d, best);
    if (p >= best) best = p;
    else {
      d.on = on;
      d.edge = edge;
    }
  }
  if (!full(best)) return null;
  /* a wall that changes nothing goes: what is left is there for a reason */
  for (const e of [...edges].sort(() => random() - 0.5)) {
    if (d.edge[e] !== "|") continue;
    d.edge[e] = " ";
    if (!full(marks(d, 10))) d.edge[e] = "|";
  }
  const f = floorOf(d),
    way = R.solve(f) as Move[];
  if (!lively(f, way)) return null;
  /* looking one step ahead, with two kinds of luck, and tapping at random for longer than above */
  if ([1, 2].every((n) => plans(f, 1, dice(n)))) return null;
  const c = chart(f, 3500);
  if (!c || [3, 4, 5, 6].some((n) => gropes(c, dice(n), 300) > 0.06)) return null;
  const t = think(f);
  if (t < 4 || t > 12) return null;
  return { map: lines(d), way: way.length, think: t };
};
