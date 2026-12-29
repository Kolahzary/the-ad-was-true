// Small machines: wheels with teeth on pins. Two wheels work together when their distance is exactly right.
import { effort, random } from "./shards.ts";
export interface Pin {
  x: number;
  y: number;
}
export interface Machine {
  w: number;
  h: number;
  pins: Pin[];
  /** Teeth of the wheels that sit fast, by pin: 0 for an empty pin. The first pin has the crank. */
  fast: number[];
  /** The pins that have to turn: one, or two. */
  ends: number[];
  /** Which way every end has to turn, 1 like the hands of a clock and -1 against them. Without it any way is fine. */
  way?: number[];
  /** The wheels in the box. */
  box: number[];
  spare: boolean;
  /** For every wheel its pin, -1 for the spare one. */
  key: number[];
}
/** The radius of a wheel: so much for every tooth. */
export const U = 0.07;
const GAP = 0.016;
export const far = (a: Pin, b: Pin) => Math.hypot(a.x - b.x, a.y - b.y);
export const meets = (d: number, a: number, b: number) => Math.abs(d - (a + b) * U) < GAP;
/** Teeth in each other's way. */
export const clash = (d: number, a: number, b: number) => d < (a + b) * U - GAP;
/** How every pin turns: 0 not at all, otherwise its speed. null if something is stuck. */
export const run = (m: Machine, teeth: number[]): number[] | null => {
  const v = teeth.map(() => 0);
  v[0] = 1;
  const list = [0];
  for (const a of list)
    for (let b = 0; b < teeth.length; b++) {
      if (a === b || !teeth[b] || !meets(far(m.pins[a], m.pins[b]), teeth[a], teeth[b])) continue;
      const u = (-v[a] * teeth[a]) / teeth[b];
      if (!v[b]) {
        v[b] = u;
        list.push(b);
      } else if (Math.abs(v[b] - u) > 1e-6) return null;
    }
  return v;
};
export const teethOf = (m: Machine, at: number[]) => {
  const t = m.fast.slice();
  at.forEach((p, i) => {
    if (p >= 0) t[p] = m.box[i];
  });
  return t;
};
/** Whether wheel i can sit on a pin, with the others as they are. */
export const fits = (m: Machine, at: number[], i: number, pin: number) => {
  if (m.fast[pin] || at.some((p, k) => p === pin && k !== i)) return false;
  const t = teethOf(
    m,
    at.map((p, k) => (k === i ? -1 : p)),
  );
  return t.every((q, k) => !q || k === pin || !clash(far(m.pins[k], m.pins[pin]), q, m.box[i]));
};
/** Whether end k turns, and the way its arrow shows. */
export const good = (m: Machine, v: number[], k: number) =>
  v[m.ends[k]] !== 0 && (!m.way || Math.sign(v[m.ends[k]]) === m.way[k]);
export const works = (m: Machine, at: number[]) => {
  const v = run(m, teethOf(m, at));
  return !!v && m.ends.every((_, k) => good(m, v, k)) && at.filter((p) => p < 0).length <= (m.spare ? 1 : 0);
};
/** All ways to make it work, at most `most`. Equal wheels count once. */
export const waysOf = (m: Machine, most = 2): number[][] => {
  const out: number[][] = [],
    seen = new Set<string>(),
    at = m.box.map(() => -1);
  const go = (i: number, left: number) => {
    if (out.length >= most) return;
    if (i === m.box.length) {
      if (!works(m, at)) return;
      const k = teethOf(m, at).join();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(at.slice());
      }
      return;
    }
    for (let p = 0; p < m.pins.length; p++)
      if (fits(m, at, i, p)) {
        at[i] = p;
        go(i + 1, left);
        at[i] = -1;
      }
    if (left) go(i + 1, left - 1);
  };
  go(0, m.spare ? 1 : 0);
  return out;
};
export interface WheelPlan {
  w: number;
  h: number;
  /** How many wheels stand between the crank and the end, and how many of all are loose. */
  chain: number;
  loose: number;
  /** Pins that nobody needs. */
  empty: number;
  spare?: boolean;
  /** A second thing that turns, with so many wheels between it and the others. */
  second?: number;
  /** A riddle: the ends have arrows, and there are so many pins that only look right. */
  traps?: number;
}
export const SIZES = [6, 8, 10, 13, 16];
export const makeMachine = (p: WheelPlan, seed: number): Machine => {
  for (let t = 0; t < 40000; t++) {
    effort.n += 0.02;
    const r = random(seed * 6151 + t),
      int = (n: number) => Math.floor(r() * n),
      pins: Pin[] = [{ x: 0.75 + r() * (p.w - 1.5), y: p.h - 0.75 - r() * 0.3 }],
      teeth = [8],
      inside = (a: Pin, n: number) =>
        a.x > n * U + 0.12 && a.y > n * U + 0.12 && a.x < p.w - n * U - 0.12 && a.y < p.h - n * U - 0.12,
      /* one more wheel beside `at` */
      grow = (at: number, n: () => number) => {
        for (let k = 0; k < 14; k++) {
          const u = n(),
            a = r() * Math.PI * 2,
            d = (teeth[at] + u) * U,
            q = { x: pins[at].x + Math.cos(a) * d, y: pins[at].y + Math.sin(a) * d };
          if (!inside(q, u) || pins.some((o, j) => j !== at && far(o, q) < (teeth[j] + u) * U + 0.14)) continue;
          pins.push(q);
          return teeth.push(u) - 1;
        }
        return -1;
      },
      any = () => SIZES[int(SIZES.length)],
      ends: number[] = [];
    let at = 0;
    for (let i = 0; i < p.chain && at >= 0; i++) at = grow(at, any);
    if (at >= 0) at = grow(at, () => 10);
    /* the first end is above, the crank below */
    if (at < 0 || pins[at].y > p.h * 0.45) continue;
    ends.push(at);
    if (p.second !== undefined) {
      at = 1 + int(p.chain);
      for (let i = 0; i < p.second && at >= 0; i++) at = grow(at, any);
      if (at >= 0) at = grow(at, () => 9);
      if (at < 0) continue;
      ends.push(at);
    }
    const last = pins.length - 1,
      mid = pins.map((_, i) => i).filter((i) => i && !ends.includes(i));
    for (let i = mid.length - 1; i > 0; i--) {
      const j = int(i + 1);
      [mid[i], mid[j]] = [mid[j], mid[i]];
    }
    const loose = mid.slice(0, p.loose),
      box = loose.map((i) => teeth[i]);
    if (loose.length < p.loose || (p.loose > 2 && new Set(box).size < Math.min(3, p.loose - 1))) continue;
    for (let k = 0; k < 40 && pins.length < last + 1 + p.empty; k++) {
      const q = { x: 0.55 + r() * (p.w - 1.1), y: 0.55 + r() * (p.h - 1.1) };
      if (
        pins.every((o) => far(o, q) > 0.45) &&
        mid
          .filter((i) => !loose.includes(i))
          .concat(0, ends)
          .every((i) => far(pins[i], q) > (teeth[i] + 6) * U - GAP)
      )
        pins.push(q);
    }
    if (pins.length < last + 1 + p.empty) continue;
    if (p.spare) box.push(SIZES[int(SIZES.length)]);
    const m: Machine = {
      w: p.w,
      h: p.h,
      pins,
      fast: pins.map((_, i) => (i <= last && !loose.includes(i) ? teeth[i] : 0)),
      ends,
      box,
      spare: !!p.spare,
      key: [],
    };
    /* from the largest to the smallest, so that the order says nothing */
    m.box.sort((a, b) => b - a);
    const l = waysOf(m);
    if (l.length !== 1) continue;
    m.key = l[0];
    return m;
  }
  throw new Error("no machine");
};

/** Not fair: teeth that look as if they met, though they don't, and wheels that seem to have just room enough. */
const unsure = (d: number) => (d > 0.004 && d < 0.12) || (d < -0.004 && d > -0.05);
/**
 * A machine with arrows, and with pins where a wheel fits, turns and is still wrong. There is no search in here: a seed
 * gives its machine at once or none at all. The seeds were looked for beforehand, and the test proves that there is one way.
 */
export const makeRiddle = (p: WheelPlan, seed: number): Machine | null => {
  const r = random(seed * 6151 + 17),
    int = (n: number) => Math.floor(r() * n),
    pins: Pin[] = [{ x: 0.75 + r() * (p.w - 1.5), y: p.h - 0.75 - r() * 0.3 }],
    teeth = [8],
    inside = (a: Pin, n: number) =>
      a.x > n * U + 0.12 && a.y > n * U + 0.12 && a.x < p.w - n * U - 0.12 && a.y < p.h - n * U - 0.12,
    grow = (at: number, n: () => number) => {
      for (let k = 0; k < 14; k++) {
        const u = n(),
          a = r() * Math.PI * 2,
          d = (teeth[at] + u) * U,
          q = { x: pins[at].x + Math.cos(a) * d, y: pins[at].y + Math.sin(a) * d };
        if (!inside(q, u) || pins.some((o, j) => j !== at && far(o, q) < (teeth[j] + u) * U + 0.14)) continue;
        pins.push(q);
        return teeth.push(u) - 1;
      }
      return -1;
    },
    any = () => SIZES[int(SIZES.length)],
    ends: number[] = [];
  let at = 0;
  for (let i = 0; i < p.chain && at >= 0; i++) at = grow(at, any);
  if (at >= 0) at = grow(at, () => 10);
  if (at < 0 || pins[at].y > p.h * 0.5) return null;
  ends.push(at);
  if (p.second !== undefined) {
    at = int(p.chain + 1);
    for (let i = 0; i < p.second && at >= 0; i++) at = grow(at, any);
    if (at >= 0) at = grow(at, () => 10);
    if (at < 0) return null;
    ends.push(at);
  }
  const last = pins.length - 1,
    mid = pins.map((_, i) => i).filter((i) => i && !ends.includes(i));
  for (let i = mid.length - 1; i > 0; i--) {
    const j = int(i + 1);
    [mid[i], mid[j]] = [mid[j], mid[i]];
  }
  const loose = mid.slice(0, p.loose),
    box = loose.map((i) => teeth[i]);
  if (loose.length < p.loose) return null;
  if (p.spare) box.push(any());
  const kinds = [...new Set(box)],
    hard = pins.map((_, i) => i).filter((i) => !loose.includes(i));
  if (kinds.length < Math.min(3, box.length)) return null;
  /* mostly where a wheel would meet two others */
  for (let k = 0; k < 400 && pins.length <= last + p.traps!; k++) {
    const n = kinds[int(kinds.length)],
      a = int(pins.length),
      ra = (n + (teeth[a] || kinds[int(kinds.length)])) * U;
    let q: Pin;
    if (r() < 0.7) {
      const b = int(pins.length),
        rb = (n + (teeth[b] || kinds[int(kinds.length)])) * U,
        d = far(pins[a], pins[b]);
      if (a === b || d > ra + rb || d < Math.abs(ra - rb)) continue;
      const u = (ra * ra - rb * rb + d * d) / (2 * d),
        v = Math.sqrt(Math.max(0, ra * ra - u * u)) * (r() < 0.5 ? 1 : -1),
        ex = (pins[b].x - pins[a].x) / d,
        ey = (pins[b].y - pins[a].y) / d;
      q = { x: pins[a].x + ex * u - ey * v, y: pins[a].y + ey * u + ex * v };
    } else {
      const f = r() * Math.PI * 2;
      q = { x: pins[a].x + Math.cos(f) * ra, y: pins[a].y + Math.sin(f) * ra };
    }
    if (
      !inside(q, n) ||
      pins.some((o) => far(o, q) < 0.56) ||
      hard.some((i) => far(pins[i], q) < (teeth[i] + n) * U - GAP / 2)
    )
      continue;
    pins.push(q);
    teeth.push(0);
  }
  if (pins.length <= last + p.traps!) return null;
  const fast = pins.map((_, i) => (hard.includes(i) ? teeth[i] : 0));
  for (let a = 0; a < pins.length; a++)
    for (let b = 0; b < a; b++)
      for (const x of fast[a] ? [fast[a]] : kinds)
        for (const y of fast[b] ? [fast[b]] : kinds) if (unsure(far(pins[a], pins[b]) - (x + y) * U)) return null;
  const list = box.map((n, i) => ({ n, p: i < loose.length ? loose[i] : -1 })).sort((a, b) => b.n - a.n),
    m: Machine = {
      w: p.w,
      h: p.h,
      pins,
      fast,
      ends,
      box: list.map((o) => o.n),
      spare: !!p.spare,
      key: list.map((o) => o.p),
    },
    v = run(m, teethOf(m, m.key));
  if (!v || ends.some((e) => !v[e])) return null;
  m.way = ends.map((e) => Math.sign(v[e]));
  return m;
};
