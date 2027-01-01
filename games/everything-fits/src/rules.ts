// The rules: a floor, pieces that fill it, and what the people who move in would like. No drawing in here.
export type Kind =
  | "hall"
  | "living"
  | "kitchen"
  | "bath"
  | "bed"
  | "kid"
  | "work"
  | "store"
  | "music"
  /* and in one room */
  | "rug"
  | "cot"
  | "sofa"
  | "telly"
  | "desk"
  | "wardrobe"
  | "piano"
  | "plant"
  | "table"
  | "basket";
/** Through these one may walk. Everything else is a dead end. */
export const WALK: Kind[] = ["hall", "living", "rug"];
export type Shape = [number, number][];
export interface Piece {
  kind: Kind;
  shape: Shape;
  /** Who lives in it. */
  who?: string;
}
export type Wish =
  /** A window, the sun (south, at the bottom), quiet (not at the street, on the left), the pipe, and which floor. */
  | { is: "window" | "sun" | "quiet" | "pipe" | "street" | "up" | "down"; a: number }
  /** Beside each other, or with a over the head of b, on two floors. */
  | { is: "near" | "far" | "over" | "clear"; a: number; b: number };
export interface Flat {
  id: string;
  w: number;
  h: number;
  /** One letter a cell: # not ours, . floor, P floor with a water pipe under it. */
  rows: string[];
  /** Sides of cells with a window: cell * 4 + side (0 up, 1 right, 2 down, 3 left). */
  windows: number[];
  door: number;
  /** Two floors in one picture, the upper one above, a free row between them. The stairs lie at the same place in both: upstairs, downstairs. */
  stairs?: [number, number];
  pieces: Piece[];
  wishes: Wish[];
}
/** Where a piece lies: turns to the right, and its first corner. */
export interface Spot {
  turn: number;
  x: number;
  y: number;
}
export const STEP = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** Turned to the right, and pushed into the corner again. */
export const turned = (s: Shape, n: number): Shape => {
  let l = s;
  for (let i = 0; i < ((n % 4) + 4) % 4; i++) {
    const h = Math.max(...l.map((q) => q[1]));
    l = l.map(([x, y]) => [h - y, x]);
  }
  const a = Math.min(...l.map((q) => q[0])),
    b = Math.min(...l.map((q) => q[1]));
  return l.map(([x, y]): [number, number] => [x - a, y - b]).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
};
export const cellsOf = (f: Flat, p: Piece, s: Spot): number[] | null => {
  const out: number[] = [];
  for (const [x, y] of turned(p.shape, s.turn)) {
    const X = x + s.x,
      Y = y + s.y;
    if (X < 0 || Y < 0 || X >= f.w || Y >= f.h || f.rows[Y][X] === "#") return null;
    out.push(Y * f.w + X);
  }
  return out;
};
export const beside = (f: Flat, c: number, side: number) => {
  const x = (c % f.w) + STEP[side][0],
    y = Math.floor(c / f.w) + STEP[side][1];
  return x < 0 || y < 0 || x >= f.w || y >= f.h ? -1 : y * f.w + x;
};
/** Which piece lies on every cell, -1 for none. */
export const cover = (f: Flat, spots: (Spot | null)[]) => {
  const on = new Int8Array(f.w * f.h).fill(-1);
  spots.forEach((s, i) => {
    if (s) for (const c of cellsOf(f, f.pieces[i], s) ?? []) on[c] = i;
  });
  return on;
};
/** A home that isn't done, in a few letters for the save: for every piece how it is turned, and its place, or -- while it waits. */
export const packed = (spots: (Spot | null)[], turns: number[]) =>
  spots.map((s, i) => `${(((s ? s.turn : turns[i]) % 4) + 4) % 4}${s ? `${s.x}${s.y}` : "--"}`).join(" ");
/** And back again, or null if it doesn't fit: the home may be another one by now, or somebody else wrote into the save. */
export const unpacked = (f: Flat, text: unknown): { spots: (Spot | null)[]; turns: number[] } | null => {
  const l = typeof text === "string" ? text.split(" ") : [];
  if (l.length !== f.pieces.length || !l.every((q) => /^[0-3](--|\d\d)$/.test(q))) return null;
  const spots = l.map((q): Spot | null => (q[1] === "-" ? null : { turn: +q[0], x: +q[1], y: +q[2] })),
    on = new Set<number>();
  for (const [i, s] of spots.entries())
    for (const c of s ? (cellsOf(f, f.pieces[i], s) ?? [-1]) : []) {
      if (c < 0 || on.has(c)) return null;
      on.add(c);
    }
  return { spots, turns: l.map((q) => +q[0]) };
};
export const touches = (f: Flat, on: Int8Array, a: number, b: number) => {
  for (let c = 0; c < on.length; c++)
    if (on[c] === a)
      for (let s = 0; s < 4; s++) {
        const k = beside(f, c, s);
        if (k >= 0 && on[k] === b) return true;
      }
  return false;
};
/** How far down the same place of the lower floor is. */
export const deep = (f: Flat) => (f.stairs ? f.stairs[1] - f.stairs[0] : 0);
/** Is this square upstairs? */
export const isUp = (f: Flat, c: number) => !!f.stairs && c < deep(f);
/** Does a lie over the head of b, if only with one corner? */
export const above = (f: Flat, on: Int8Array, a: number, b: number) => {
  const d = deep(f);
  for (let c = 0; d && c + d < on.length; c++) if (on[c] === a && on[c + d] === b) return true;
  return false;
};
const some = (on: Int8Array, a: number, f: (c: number) => boolean) => {
  for (let c = 0; c < on.length; c++) if (on[c] === a && f(c)) return true;
  return false;
};
/** Too loud for whoever wants it quiet: the row of squares beside the street. A wall further in is quiet, also where the house has a step. */
export const isLoud = (f: Flat, c: number) => c % f.w === 0;
/** Is this wish true? Only asked when the piece lies there. */
export const granted = (f: Flat, on: Int8Array, w: Wish): boolean => {
  if (w.is === "near") return touches(f, on, w.a, w.b);
  if (w.is === "far") return !touches(f, on, w.a, w.b);
  if (w.is === "over") return above(f, on, w.a, w.b);
  if (w.is === "clear") return !above(f, on, w.b, w.a);
  if (w.is === "up") return some(on, w.a, (c) => isUp(f, c));
  if (w.is === "down") return !some(on, w.a, (c) => isUp(f, c));
  if (w.is === "pipe") return some(on, w.a, (c) => f.rows[Math.floor(c / f.w)][c % f.w] === "P");
  const sides = f.windows.filter((q) => on[q >> 2] === w.a).map((q) => q & 3);
  if (w.is === "window") return sides.length > 0;
  if (w.is === "sun") return sides.includes(2);
  if (w.is === "street") return sides.includes(3);
  return !some(on, w.a, (c) => isLoud(f, c));
};
/** Do the stairs join these two? */
const climbs = (f: Flat, on: Int8Array, a: number, b: number) =>
  !!f.stairs && f.stairs.some((c, i) => on[c] === a && on[f.stairs![1 - i]] === b);
/** Rooms that one can't walk to: from the front door through halls and living rooms, and up the stairs. */
export const lost = (f: Flat, on: Int8Array): number[] => {
  const first = on[f.door >> 2],
    n = f.pieces.length,
    seen = new Set<number>();
  if (first >= 0 && WALK.includes(f.pieces[first].kind)) {
    const list = [first];
    seen.add(first);
    for (const a of list)
      for (let b = 0; b < n; b++)
        if (!seen.has(b) && WALK.includes(f.pieces[b].kind) && (touches(f, on, a, b) || climbs(f, on, a, b))) {
          seen.add(b);
          list.push(b);
        }
    for (let b = 0; b < n; b++) if (!seen.has(b) && list.some((a) => touches(f, on, a, b))) seen.add(b);
  }
  return f.pieces.map((_, i) => i).filter((i) => !seen.has(i));
};
export const solved = (f: Flat, spots: (Spot | null)[]) => {
  if (spots.some((s) => !s)) return false;
  const on = cover(f, spots);
  for (let c = 0; c < on.length; c++) if (on[c] < 0 && f.rows[Math.floor(c / f.w)][c % f.w] !== "#") return false;
  return !lost(f, on).length && f.wishes.every((w) => granted(f, on, w));
};
/** All ways to fill the floor. With `free`, wishes and ways don't count. Two equal pieces that swap places are one way. */
export const solve = (f: Flat, most = 2, free = false, steps: { n: number; most?: number } = { n: 0 }) => {
  const size = f.w * f.h,
    on = new Int8Array(size).fill(-1),
    open: number[] = [];
  for (let c = 0; c < size; c++) if (f.rows[Math.floor(c / f.w)][c % f.w] !== "#") open.push(c);
  const ways = f.pieces.map((p) => {
      const l: { turn: number; s: Shape }[] = [],
        had = new Set<string>();
      for (let t = 0; t < 4; t++) {
        const s = turned(p.shape, t),
          k = JSON.stringify(s);
        if (!had.has(k)) {
          had.add(k);
          l.push({ turn: t, s });
        }
      }
      return l;
    }),
    same = f.pieces.map((p, i) =>
      f.pieces.findIndex(
        (q, k) =>
          k < i &&
          q.kind === p.kind &&
          q.who === p.who &&
          JSON.stringify(q.shape) === JSON.stringify(p.shape) &&
          !f.wishes.some((w) => w.a === i || w.a === k || ("b" in w && (w.b === i || w.b === k))),
      ),
    ),
    spots: (Spot | null)[] = f.pieces.map(() => null),
    out: Spot[][] = [];
  const go = () => {
    steps.n++;
    if (out.length >= most || steps.n > (steps.most ?? Infinity)) return;
    const c = open.find((c) => on[c] < 0);
    if (c === undefined) {
      if (spots.some((s) => !s)) return;
      if (free || (!lost(f, on).length && f.wishes.every((w) => granted(f, on, w))))
        out.push(spots.map((s) => ({ ...s! })));
      return;
    }
    const cx = c % f.w,
      cy = Math.floor(c / f.w);
    f.pieces.forEach((_, i) => {
      if (spots[i] || (same[i] >= 0 && !spots[same[i]])) return;
      for (const { turn, s } of ways[i]) {
        /* the first cell of the shape lies on the first free one */
        const x = cx - s[0][0],
          y = cy - s[0][1],
          l: number[] = [];
        if (
          !s.every(([u, v]) => {
            const X = x + u,
              Y = y + v,
              k = Y * f.w + X;
            if (X < 0 || Y < 0 || X >= f.w || Y >= f.h || on[k] >= 0 || f.rows[Y][X] === "#") return false;
            l.push(k);
            return true;
          })
        )
          continue;
        spots[i] = { turn, x, y };
        for (const k of l) on[k] = i;
        go();
        for (const k of l) on[k] = -1;
        spots[i] = null;
        if (out.length >= most) return;
      }
    });
  };
  go();
  return out;
};
