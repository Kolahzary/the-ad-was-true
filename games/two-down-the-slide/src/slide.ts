// A slide as a line through the air: where it is, how steep, how wide, and what lies on it. No drawing.
// Everything in metres. Heading 0 looks along -z, a turn to the right makes it larger. `u` is how far right of the middle one sits.

/** A piece of slide: `go` metres long, turning `turn` degrees on the way (right is more), falling `drop` for every metre. */
export interface Piece {
  go: number;
  turn?: number;
  drop?: number;
  /** Half the width at its end. */
  wide?: number;
  /** Nothing here: whoever comes fast enough flies over it. */
  gap?: boolean;
  /** What lies on it: how many metres into the piece, and how far right of the middle. */
  on?: [Thing["kind"], number, number][];
  /** Trampolines on poles beside it: metres into the piece, how far right, and how much lower. They catch any fall. */
  pads?: [number, number, number][];
}
export interface Thing {
  kind: "duck" | "jet";
  /** How far down the slide, and how far right of the middle. */
  s: number;
  u: number;
}
/** A place where leaving the slide pays off: over which side, and where one can land. */
export interface Cut {
  s: number;
  side: -1 | 1;
  to: number;
}
export interface Plan {
  id: string;
  name: string;
  /** One sentence: what is special here. */
  text: string;
  place: "garden" | "sea" | "ice" | "night" | "candy";
  pieces: Piece[];
  /** No rim: one falls off without having to push. */
  bare?: boolean;
  /** How well the ring holds on, 1 is normal, less is ice. */
  grip?: number;
  /** Wind to the side in the air, metres per second squared, and how many seconds until it turns. */
  wind?: [number, number];
  /** Seconds for the third star. */
  star: number;
  /** Found by `node test.mjs cuts`: what the computer knows, and where the rim is painted gold on the first slides. */
  cuts: Cut[];
  gold?: boolean;
}
/** One point every half metre. */
export interface Spot {
  x: number;
  y: number;
  z: number;
  h: number;
  /** Curvature: 1 / radius, right is more. */
  k: number;
  drop: number;
  w: number;
  /** How high the rim is. */
  rim: number;
  gap: boolean;
}
export const STEP = 0.5,
  /** The surface at the end, above the water. */
  LOW = 1.4;
export interface Slide {
  plan: Plan;
  spots: Spot[];
  length: number;
  grid: Map<number, number[]>;
  pool: { x: number; z: number; r: number };
  /** Trampolines lean towards the part of the slide they throw everybody to: `to`. */
  pads: { x: number; y: number; z: number; r: number; to: { x: number; y: number; z: number; s: number } }[];
  things: Thing[];
}
const CELL = 4,
  key = (x: number, z: number) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL);

/** A running average, so that bends and slopes begin softly. */
const soften = (a: number[], n: number) => {
  const sum = [0];
  for (const v of a) sum.push(sum[sum.length - 1] + v);
  return a.map((_, i) => {
    const from = Math.max(0, i - n),
      to = Math.min(a.length, i + n + 1);
    return (sum[to] - sum[from]) / (to - from);
  });
};
export const lay = (plan: Plan): Slide => {
  const k: number[] = [],
    drop: number[] = [],
    wide: number[] = [],
    gap: boolean[] = [],
    things: Thing[] = [],
    poles: [number, number, number][] = [];
  let w = plan.pieces[0].wide ?? 2.3;
  for (const p of plan.pieces) {
    const n = Math.round(p.go / STEP),
      to = p.wide ?? w,
      from = k.length * STEP;
    for (const [kind, at, u] of p.on ?? []) things.push({ kind, s: from + at, u });
    for (const [at, u, down] of p.pads ?? []) poles.push([from + at, u, down]);
    for (let i = 0; i < n; i++) {
      k.push((((p.turn ?? 0) / 180) * Math.PI) / (n * STEP));
      drop.push(p.drop ?? 0.1);
      wide.push(w + ((to - w) * (i + 1)) / n);
      gap.push(!!p.gap);
    }
    w = to;
  }
  const bend = soften(k, 8),
    fall = soften(drop, 10),
    spots: Spot[] = [];
  let x = 0,
    y = 0,
    z = 0,
    h = 0;
  for (let i = 0; i < k.length; i++) {
    spots.push({ x, y, z, h, k: bend[i], drop: fall[i], w: wide[i], rim: plan.bare ? 0.16 : 1.15, gap: gap[i] });
    h += bend[i] * STEP;
    x += Math.sin(h) * STEP;
    z -= Math.cos(h) * STEP;
    y -= fall[i] * STEP;
  }
  const last = spots[spots.length - 1],
    lift = LOW - last.y,
    grid = new Map<number, number[]>();
  spots.forEach((p, i) => {
    p.y += lift;
    const c = key(p.x, p.z);
    grid.set(c, [...(grid.get(c) ?? []), i]);
  });
  const r = 7,
    pads = poles.map(([s, u, down]) => {
      const p = spots[Math.round(s / STEP)];
      const x = p.x + Math.cos(p.h) * u,
        y = p.y - down,
        z = p.z + Math.sin(p.h) * u;
      let at = 0;
      /* as far down the slide as a throw of thirty metres goes */
      spots.forEach((q, i) => {
        if (i * STEP > s + 40 && !q.gap && q.y < y + 3 && q.y > y - 5 && Math.hypot(q.x - x, q.z - z) < 30) at = i;
      });
      if (!at) throw new Error(`${plan.id}: the trampoline at ${s} throws nowhere`);
      const { x: tx, y: ty, z: tz } = spots[at];
      return { x, y, z, r: 4, to: { x: tx, y: ty, z: tz, s: at * STEP } };
    });
  return {
    pads,
    things,
    plan,
    spots,
    grid,
    length: spots.length * STEP,
    pool: { x: last.x + Math.sin(last.h) * (r + 1), z: last.z - Math.cos(last.h) * (r + 1), r },
  };
};
export const spotAt = (sl: Slide, s: number): Spot =>
  sl.spots[Math.max(0, Math.min(sl.spots.length - 1, Math.floor(s / STEP)))];
/** The slide is a gutter: how much higher one sits at `u`. */
export const bowl = (p: Spot, u: number) => p.rim * Math.min(1.2, Math.abs(u / p.w)) ** 2.4;
/** Where one is in the world at s metres, u to the right. */
export const place = (sl: Slide, s: number, u: number) => {
  const i = Math.max(0, Math.min(sl.spots.length - 1.001, s / STEP)),
    a = sl.spots[Math.floor(i)],
    b = sl.spots[Math.min(sl.spots.length - 1, Math.floor(i) + 1)],
    f = i - Math.floor(i),
    h = a.h + (b.h - a.h) * f,
    over = Math.max(0, s - (sl.spots.length - 1) * STEP);
  return {
    x: a.x + (b.x - a.x) * f + Math.cos(h) * u + Math.sin(h) * over,
    y: a.y + (b.y - a.y) * f + bowl(a, u),
    z: a.z + (b.z - a.z) * f + Math.sin(h) * u - Math.cos(h) * over,
    h,
  };
};
/** All parts of the slide over or under a point of the map: how far down, how far to the side, how high. */
export const under = (sl: Slide, x: number, z: number, more = 0) => {
  const best = new Map<number, { s: number; u: number; y: number; d: number }>();
  for (let cx = -1; cx <= 1; cx++)
    for (let cz = -1; cz <= 1; cz++)
      for (const i of sl.grid.get(key(x + cx * CELL, z + cz * CELL)) ?? []) {
        const p = sl.spots[i];
        if (p.gap) continue;
        const dx = x - p.x,
          dz = z - p.z,
          along = Math.abs(dx * Math.sin(p.h) - dz * Math.cos(p.h)),
          u = dx * Math.cos(p.h) + dz * Math.sin(p.h);
        if (along > STEP * 0.75 || Math.abs(u) > p.w + more) continue;
        /* parts that follow each other are the same place: the nearest point counts */
        const part = Math.floor(i / 40),
          near = best.get(part) ?? best.get(part - 1);
        if (!near || along < near.d) {
          best.delete(part - 1);
          best.set(part, { s: i * STEP, u, y: p.y + bowl(p, u), d: along });
        }
      }
  return [...best.values()];
};
