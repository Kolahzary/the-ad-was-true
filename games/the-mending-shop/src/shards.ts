// Breaks a thing into pieces, and knows which pieces belong together. A thing is about 2 wide and 2 high, its middle is 0, 0.
export type P = [number, number];
export interface Shard {
  /** The outline, in the place where it belongs. */
  line: P[];
  /** Its middle: the point it turns around. */
  at: P;
  /** Who it touches, and the crack between them. */
  next: { who: number; crack: P[] }[];
  /** Where it broke, for a piece whose neighbours are not here but which must not look different. */
  rim?: P[][];
  /** How large a circle fits into it. */
  thumb: number;
  /** Which thing it is from: 0, or 1 for the second thing in the same box. */
  of: number;
}
export const random = (seed: number) => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** Outlines, all going round the same way. */
export type Shape = "plate" | "bowl" | "vase" | "jug" | "tile" | "heart" | "egg" | "cup" | "fish" | "house";
const round = (n: number, f: (a: number) => P): P[] => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
/** From half an outline (right side, from the top down) to the whole. */
const both = (l: P[]): P[] => [...l, ...l.map(([x, y]) => [-x, y] as P).reverse()];
const curve = (l: P[], n = 7): P[] => {
  const out: P[] = [];
  for (let i = 0; i < l.length - 1; i++) {
    const a = l[Math.max(0, i - 1)],
      b = l[i],
      c = l[i + 1],
      d = l[Math.min(l.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        q = (j: 0 | 1) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  return [...out, l[l.length - 1]];
};
export const SHAPES: Record<Shape, P[]> = {
  plate: round(48, (a) => [Math.cos(a), Math.sin(a)]),
  egg: round(48, (a) => [Math.cos(a) * 0.82, Math.sin(a) * (Math.sin(a) < 0 ? 1.08 : 0.92) + 0.06]),
  bowl: both([
    [0.98, -0.62],
    [1.02, -0.5],
    ...curve([
      [0.98, -0.4],
      [0.86, 0.1],
      [0.56, 0.5],
      [0.4, 0.6],
    ]),
    [0.46, 0.76],
  ]),
  cup: both([
    [0.84, -0.86],
    [0.88, -0.74],
    ...curve([
      [0.82, -0.66],
      [0.8, 0.1],
      [0.62, 0.62],
      [0.42, 0.78],
    ]),
    [0.46, 0.9],
  ]),
  vase: both([
    [0.5, -1.02],
    [0.52, -0.9],
    ...curve([
      [0.4, -0.8],
      [0.38, -0.55],
      [0.66, -0.15],
      [0.76, 0.25],
      [0.6, 0.7],
      [0.44, 0.88],
    ]),
    [0.48, 1],
  ]),
  jug: both([
    [0.56, -1],
    [0.58, -0.88],
    ...curve([
      [0.5, -0.8],
      [0.5, -0.5],
      [0.74, 0],
      [0.8, 0.4],
      [0.62, 0.84],
    ]),
    [0.62, 0.98],
  ]),
  tile: both([
    [0.9, -0.94],
    [0.94, -0.9],
    [0.94, 0.9],
    [0.9, 0.94],
  ]),
  heart: round(60, (a) => {
    const s = Math.sin(a);
    return [
      1.02 * Math.sign(s) * Math.abs(s) ** 2.6,
      -(0.8 * Math.cos(a) - 0.3 * Math.cos(2 * a) - 0.12 * Math.cos(3 * a) - 0.05 * Math.cos(4 * a)) * 0.98 - 0.12,
    ] as P;
  }),
  house: both([
    [0, -1.02],
    [0.9, -0.3],
    [0.78, -0.3],
    [0.78, 0.92],
  ]),
  fish: round(56, (a) => [Math.cos(a) * 1.02, Math.sin(a) * 0.68 * (1 - 0.24 * Math.cos(a))]),
};
const area = (l: P[]) =>
  l.reduce((s, [x, y], i) => s + x * l[(i + 1) % l.length][1] - l[(i + 1) % l.length][0] * y, 0) / 2;
export const middle = (l: P[]): P => {
  const f = area(l) * 6;
  let x = 0,
    y = 0;
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length],
      k = a[0] * b[1] - b[0] * a[1];
    x += (a[0] + b[0]) * k;
    y += (a[1] + b[1]) * k;
  });
  return [x / f, y / f];
};
export const within = (l: P[], x: number, y: number) => {
  let yes = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
    const [ax, ay] = l[i],
      [bx, by] = l[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) yes = !yes;
  }
  return yes;
};
export const edgeFar = (l: P[], x: number, y: number) => {
  let best = 9;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
    const [ax, ay] = l[j],
      [bx, by] = l[i],
      dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return best;
};
/** The middle of the largest circle that fits in, roughly, and its size. */
export const core = (l: P[]): [number, number, number] => {
  const xs = l.map((p) => p[0]),
    ys = l.map((p) => p[1]),
    a = Math.min(...xs),
    b = Math.max(...xs),
    c = Math.min(...ys),
    d = Math.max(...ys);
  let best: [number, number, number] = [(a + b) / 2, (c + d) / 2, 0];
  for (let i = 1; i < 12; i++)
    for (let k = 1; k < 12; k++) {
      const x = a + ((b - a) * i) / 12,
        y = c + ((d - c) * k) / 12;
      if (!within(l, x, y)) continue;
      const r = edgeFar(l, x, y);
      if (r > best[2]) best = [x, y, r];
    }
  return best;
};
interface Corner {
  p: P;
  /** Who is on the other side of the line that starts here. -1: outside. */
  who: number;
}
const cell = (outline: P[], sites: P[], i: number): Corner[] => {
  let l: Corner[] = outline.map((p) => ({ p, who: -1 }));
  const a = sites[i];
  sites.forEach((b, j) => {
    if (i === j || !l.length) return;
    const nx = b[0] - a[0],
      ny = b[1] - a[1],
      d = (b[0] * b[0] + b[1] * b[1] - a[0] * a[0] - a[1] * a[1]) / 2,
      far = (p: P) => p[0] * nx + p[1] * ny - d,
      out: Corner[] = [];
    l.forEach((c, k) => {
      const n = l[(k + 1) % l.length],
        u = far(c.p),
        v = far(n.p),
        cut = (): P => {
          const t = u / (u - v);
          return [c.p[0] + (n.p[0] - c.p[0]) * t, c.p[1] + (n.p[1] - c.p[1]) * t];
        };
      if (u <= 0) {
        out.push(c);
        if (v > 0) out.push({ p: cut(), who: j });
      } else if (v <= 0) out.push({ p: cut(), who: c.who });
    });
    l = out;
  });
  return l;
};
/** A crack from a to b that is never straight. Both sides ask for it, so it is made from the smaller number. */
const crack = (a: P, b: P, seed: number, wild: number): P[] => {
  const r = random(seed),
    go = (p: P, q: P, k: number): P[] => {
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        d = Math.hypot(dx, dy);
      if (d < 0.11 || k > 3) return [p];
      const u = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.65) * wild * (k ? 0.8 : 1),
        t = 0.38 + r() * 0.24,
        m: P = [p[0] + dx * t - dy * u, p[1] + dy * t + dx * u];
      return [...go(p, m, k + 1), ...go(m, q, k + 1)];
    };
  return [...go(a, b, 0), b];
};
const crosses = (a: P, b: P, c: P, d: P) => {
  const s = (p: P, q: P, r: P) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};
export const simple = (l: P[]) => {
  for (let i = 0; i < l.length; i++)
    for (let j = i + 2; j < l.length; j++)
      if ((j + 1) % l.length !== i && crosses(l[i], l[i + 1], l[j], l[(j + 1) % l.length])) return false;
  return true;
};
const once = (shape: Shape, n: number, seed: number, of: number): Shard[] | null => {
  const r = random(seed),
    outline = SHAPES[shape],
    dir = area(outline) > 0 ? outline : [...outline].reverse();
  let sites: P[] = [];
  while (sites.length < n) {
    const p: P = [r() * 2.1 - 1.05, r() * 2.1 - 1.05];
    if (within(dir, ...p)) sites.push(p);
  }
  /* a little order, so that no piece gets tiny */
  for (let k = 0; k < 2; k++) {
    sites = sites.map((p, i) => {
      const c = cell(dir, sites, i);
      if (c.length < 3) return p;
      const m = middle(c.map((q) => q.p)),
        f = k ? 0.5 : 1;
      return [p[0] + (m[0] - p[0]) * f, p[1] + (m[1] - p[1]) * f];
    });
  }
  const out: Shard[] = [];
  for (let i = 0; i < n; i++) {
    const c = cell(dir, sites, i);
    if (c.length < 3) return null;
    const line: P[] = [],
      next: Shard["next"] = [];
    for (let k = 0; k < c.length; k++) {
      const a = c[k].p,
        b = c[(k + 1) % c.length].p,
        j = c[k].who,
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (j < 0 || d < 1e-6) {
        line.push(a);
        continue;
      }
      /* a concave outline can cut one crack into two */
      if (next.some((o) => o.who === j)) return null;
      const s = seed * 131 + Math.min(i, j) * 17 + Math.max(i, j) * 1009,
        way = i < j ? crack(a, b, s, 0.2) : crack(b, a, s, 0.2).reverse();
      line.push(...way.slice(0, -1));
      if (d > 0.1) next.push({ who: j, crack: way });
    }
    if (!next.length || !simple(line)) return null;
    const [, , thumb] = core(line);
    out.push({ line, at: middle(line), next, thumb, of });
  }
  /* what i knows about j, j knows about i */
  for (const [i, s] of out.entries())
    for (const o of s.next) if (!out[o.who].next.some((q) => q.who === i)) return null;
  return out;
};
/** How often something had to be broken again because a piece got too small. The seeds are chosen so that it is rare. */
export const effort = { n: 0, most: 1e9 };
/** The same seed always breaks the same way. */
export const smash = (shape: Shape, n: number, seed: number, least: number, of = 0): Shard[] => {
  for (let k = 0; k < 4000; k++) {
    if (++effort.n > effort.most) break;
    const l = once(shape, n, seed * 4001 + k, of);
    if (l && l.every((s) => s.thumb >= least)) return l;
  }
  throw new Error(`${shape} does not break into ${n}`);
};
