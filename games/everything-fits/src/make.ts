// Makes flats: shapes that fill a floor, and just as many wishes as it takes until there is one way left.
import {
  STEP,
  WALK,
  beside,
  cover,
  granted,
  solve,
  turned,
  type Flat,
  type Kind,
  type Piece,
  type Shape,
  type Spot,
  type Wish,
} from "./rules.ts";

const S = (...r: string[]): Shape => r.flatMap((q, y) => [...q].flatMap((c, x): Shape => (c === "o" ? [[x, y]] : [])));
const B = {
    i1: S("o"),
    i2: S("oo"),
    i3: S("ooo"),
    i4: S("oooo"),
    i5: S("ooooo"),
    l3: S("oo", "o."),
    l4: S("ooo", "o.."),
    j4: S("ooo", "..o"),
    o4: S("oo", "oo"),
    t4: S("ooo", ".o."),
    s4: S("oo.", ".oo"),
    z4: S(".oo", "oo."),
    p5: S("oo", "oo", "o."),
    q5: S("oo", "oo", ".o"),
    v5: S("ooo", "o..", "o.."),
    l5: S("oooo", "o..."),
    j5: S("oooo", "...o"),
    u5: S("ooo", "o.o"),
    t5: S("ooo", ".o.", ".o."),
    y5: S("oooo", ".o.."),
    o6: S("ooo", "ooo"),
    l6: S("oooo", "oo.."),
    o9: S("ooo", "ooo", "ooo"),
    b7: S("ooo", "ooo", "o.."),
    b8: S("oooo", "oooo"),
  },
  K: Record<Kind, (keyof typeof B)[]> = {
    hall: ["i3", "i4", "l4", "j4", "t4", "l5", "j5", "v5", "t5", "y5", "s4", "z4", "i5"],
    living: ["o6", "p5", "q5", "b7", "o4", "l6"],
    kitchen: ["i3", "o4", "l4", "j4", "p5"],
    bath: ["i2", "i3", "l3", "o4"],
    bed: ["o4", "o6", "p5", "q5"],
    kid: ["o4", "l3", "p5", "q5", "i3"],
    work: ["i3", "l3", "o4", "j4"],
    store: ["i1", "i2"],
    music: ["o4", "l4", "p5", "t4"],
    rug: ["i3", "i4", "l4", "j4", "t4", "l5", "j5", "v5", "t5", "y5", "s4", "z4", "i5", "u5"],
    cot: ["o6", "o4"],
    sofa: ["i3", "l4", "j4"],
    telly: ["i2"],
    desk: ["i2", "i3", "l3"],
    wardrobe: ["i2", "i3"],
    piano: ["p5", "q5", "o4"],
    plant: ["i1"],
    table: ["o4", "i2"],
    basket: ["i1"],
  };
export interface Plan {
  kinds: Kind[];
  w: number;
  h: number;
  /** What holds for every bath and kitchen, and for every bedroom. */
  pipe?: boolean;
  window?: boolean;
  /** Which wishes people may have. */
  wish: Wish["is"][];
  /** Not more wishes than this, and at most so many ways to do it. */
  most: number;
  least?: number;
  ways?: number;
  who?: string[];
  /** Give up a try after so many steps: counted, not timed, so that everybody gets the same home. */
  steps?: number;
}
export type Luck = () => number;
export const luckOf = (seed: number): Luck => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const WET: Kind[] = ["bath", "kitchen"],
  LIGHT: Kind[] = ["bed", "kid"];
/** Only wishes that make sense. In a room it depends on the thing. */
const ALONE: Partial<Record<Kind, Wish["is"][]>> = {
    plant: ["sun", "window"],
    desk: ["window"],
    cot: ["window", "sun"],
    basket: ["sun"],
    sofa: ["window"],
    piano: [],
    telly: [],
    wardrobe: [],
    table: ["window"],
  },
  NEAR = [
    "sofa table",
    "sofa basket",
    "cot basket",
    "cot wardrobe",
    "piano plant",
    "sofa plant",
    "desk plant",
    "telly table",
    "cot desk",
  ],
  FAR = [
    "sofa telly",
    "sofa piano",
    "cot piano",
    "plant basket",
    "cot telly",
    "desk telly",
    "desk piano",
    "table basket",
    "wardrobe telly",
    "piano basket",
  ];
const ROOMS: Kind[] = ["bed", "kid", "work", "music"];
const says = (is: "near" | "far", a: Kind, b: Kind) => {
  if (!ROOMS.includes(a)) return (is === "near" ? NEAR : FAR).includes(`${a} ${b}`);
  if (WALK.includes(b) || b === "store") return false;
  if (is === "near") return !((a === "music" && b !== "kitchen") || b === "music" || (a === "work" && b !== "kitchen"));
  return !(b === "bath" && a !== "work");
};
export interface Made {
  f: Flat;
  key: Spot[];
  /** How many ways there are without the wishes. */
  loose: number;
  steps: number;
}
const mix = <T>(l: T[], luck: Luck) => {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(luck() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
};
export const make = (p: Plan, luck: Luck, id = ""): Made | null => {
  const int = (n: number) => Math.floor(luck() * n),
    pieces: Piece[] = p.kinds.map((kind, i) => ({
      kind,
      shape: turned(B[K[kind][int(K[kind].length)]], int(4)),
      ...(p.who?.[i] ? { who: p.who[i] } : {}),
    })),
    area = pieces.reduce((a, q) => a + q.shape.length, 0),
    cut = p.w * p.h - area;
  if (cut < 0 || cut > 7) return null;
  /* what is too much is cut off at the edge */
  const rows = Array.from({ length: p.h }, () => Array<string>(p.w).fill("."));
  if (cut) {
    const corners = mix(
      [
        [0, 0, 1, 1],
        [p.w - 1, 0, -1, 1],
        [0, p.h - 1, 1, -1],
        [p.w - 1, p.h - 1, -1, -1],
      ],
      luck,
    );
    let left = cut;
    for (const [x, y, u, v] of corners) {
      if (!left) break;
      const l = mix(
        [
          [1, 1],
          [2, 1],
          [1, 2],
          [2, 2],
          [3, 1],
          [1, 3],
          [3, 2],
          [2, 3],
        ],
        luck,
      ).find(([a, b]) => a * b <= left && a < p.w - 1 && b < p.h - 1)!;
      for (let b = 0; b < l[1]; b++) for (let a = 0; a < l[0]; a++) rows[y + b * v][x + a * u] = "#";
      left -= l[0] * l[1];
    }
    if (left) return null;
  }
  const f: Flat = { id, w: p.w, h: p.h, rows: rows.map((r) => r.join("")), windows: [], door: -1, pieces, wishes: [] };
  if (solve(f, 1, true, { n: 0, most: p.steps }).length < 1) return null;
  /* a front door, at the top or on the right */
  const edge: number[] = [],
    outer: number[] = [];
  for (let c = 0; c < p.w * p.h; c++) {
    if (f.rows[Math.floor(c / p.w)][c % p.w] === "#") continue;
    for (let s = 0; s < 4; s++) {
      const k = beside(f, c, s);
      if (k >= 0 && f.rows[Math.floor(k / p.w)][k % p.w] !== "#") continue;
      outer.push(c * 4 + s);
      if (s < 2) edge.push(c * 4 + s);
    }
  }
  f.door = edge[int(edge.length)];
  const steps = { n: 0, most: p.steps },
    all = solve(f, 1200, false, steps);
  if (!all.length || all.length >= 1200 || steps.n > (p.steps ?? Infinity)) return null;
  for (let t = 0; t < 14; t++) {
    const key = all[int(all.length)],
      on = cover(f, key),
      wet = pieces.flatMap((q, i) => (WET.includes(q.kind) ? [i] : [])),
      light = pieces.flatMap((q, i) => (LIGHT.includes(q.kind) ? [i] : []));
    f.windows = [];
    f.wishes = [];
    let bad = false;
    const grid = rows.map((r) => [...r]);
    if (p.pipe && wet.length) {
      /* one place for the water, or two beside each other */
      const l = [...on.keys()].filter((c) => wet.includes(on[c]));
      const pipes: number[] = [];
      if (wet.length > 1) {
        const pairs = l.flatMap((c) =>
          STEP.map((_, s) => beside(f, c, s))
            .filter((k) => k > c && wet.includes(on[k]) && on[k] !== on[c])
            .map((k) => [c, k]),
        );
        if (pairs.length && wet.length === 2) pipes.push(...pairs[int(pairs.length)]);
        else
          for (const i of wet)
            pipes.push(
              mix(
                l.filter((c) => on[c] === i),
                luck,
              )[0],
            );
      } else pipes.push(l[int(l.length)]);
      for (const c of pipes) grid[Math.floor(c / p.w)][c % p.w] = "P";
      for (const a of wet) f.wishes.push({ is: "pipe", a });
    }
    f.rows = grid.map((r) => r.join(""));
    const wins = outer.filter((q) => q !== f.door);
    if (p.window && light.length) {
      for (const i of light) {
        const l = wins.filter((q) => on[q >> 2] === i);
        if (!l.length) {
          bad = true;
          break;
        }
        f.windows.push(l[int(l.length)]);
        f.wishes.push({ is: "window", a: i });
      }
    }
    if (bad) continue;
    if (p.wish.some((q) => q === "sun" || q === "street" || q === "window") || p.window) {
      /* a few more, so that the windows don't give it away */
      const l = mix(
        wins.filter((q) => !f.windows.includes(q)),
        luck,
      );
      while (l.length && f.windows.length < Math.min(light.length + 2, 5)) f.windows.push(l.pop()!);
    }
    f.windows.sort((a, b) => a - b);
    /* everything one could wish for that is true */
    const could: Wish[] = [];
    pieces.forEach((q, a) => {
      if (q.kind === "store" || q.kind === "bath" || q.kind === "kitchen" || WALK.includes(q.kind)) return;
      for (const is of p.wish) {
        if (is === "near" || is === "far")
          pieces.forEach((o, b) => {
            if (b !== a && says(is, q.kind, o.kind) && (b > a || !says(is, o.kind, q.kind))) could.push({ is, a, b });
          });
        else if (is === "window" && p.window && LIGHT.includes(q.kind)) continue;
        else if (is === "pipe" || is === "over" || is === "clear") continue;
        else if (ALONE[q.kind] ? ALONE[q.kind]!.includes(is) : is !== "quiet" || q.kind !== "music")
          could.push({ is, a });
      }
    });
    const good = could.filter((w) => granted(f, on, w)),
      base = f.wishes.length;
    let left = all.map((s) => cover(f, s)).filter((o) => f.wishes.every((w) => granted(f, o, w)));
    const loose = left.length;
    while (left.length > (p.ways ?? 1) && f.wishes.length - base < p.most) {
      let best: Wish | null = null,
        rest = left;
      for (const w of mix([...good], luck)) {
        const r = left.filter((o) => granted(f, o, w));
        if (r.length < rest.length) {
          rest = r;
          best = w;
        }
      }
      if (!best) break;
      f.wishes.push(best);
      left = rest;
    }
    if (left.length > (p.ways ?? 1)) continue;
    /* a wish that changes nothing is no wish */
    for (let i = f.wishes.length - 1; i >= base; i--) {
      const others = f.wishes.filter((_, k) => k !== i);
      if (all.map((s) => cover(f, s)).filter((o) => others.every((w) => granted(f, o, w))).length <= (p.ways ?? 1))
        f.wishes = others;
    }
    if (f.wishes.length - base < (p.least ?? 0)) continue;
    return { f, key, loose, steps: steps.n };
  }
  return null;
};
