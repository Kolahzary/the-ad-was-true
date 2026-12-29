// Windows of coloured glass. Where panes lie over each other the colours mix: yellow 1, red 2, blue 4, and their sums.
import { effort, random } from "./shards.ts";
export interface Pane {
  /** Squares, from 0, 0. */
  cells: [number, number][];
  colour: 1 | 2 | 4;
}
export interface Spot {
  x: number;
  y: number;
  turn: number;
}
export interface Window {
  w: number;
  h: number;
  /** Squares that are stone, not window. */
  shut: number[];
  /** The light every square should have. */
  want: number[];
  panes: Pane[];
  /** Whether panes can be turned. */
  turns: boolean;
  /** One pane too many: it belongs to another window. */
  spare: boolean;
  key: (Spot | null)[];
}
export const turned = (l: [number, number][], n: number): [number, number][] => {
  let q = l;
  for (let i = 0; i < ((n % 4) + 4) % 4; i++) q = q.map(([x, y]) => [-y, x]);
  const a = Math.min(...q.map((c) => c[0])),
    b = Math.min(...q.map((c) => c[1]));
  return q.map(([x, y]): [number, number] => [x - a, y - b]).sort((p, r) => p[1] - r[1] || p[0] - r[0]);
};
/** The squares a pane covers, or null if it sticks out. */
export const under = (q: Window, i: number, s: Spot): number[] | null => {
  const out: number[] = [];
  for (const [x, y] of turned(q.panes[i].cells, s.turn)) {
    const u = x + s.x,
      v = y + s.y;
    if (u < 0 || v < 0 || u >= q.w || v >= q.h || q.shut.includes(v * q.w + u)) return null;
    out.push(v * q.w + u);
  }
  return out;
};
export const light = (q: Window, spots: (Spot | null)[]) => {
  const l = q.want.map(() => 0);
  spots.forEach((s, i) => {
    if (s) for (const c of under(q, i, s) ?? []) l[c] |= q.panes[i].colour;
  });
  return l;
};
export const right = (q: Window, spots: (Spot | null)[]) =>
  light(q, spots).every((c, i) => c === q.want[i]) && spots.filter((s) => !s).length <= (q.spare ? 1 : 0);
/** All ways to get the light, at most `most`: with every pane, or with all but one if there is one too many. */
export const ways = (q: Window, most = 2, patience = 300000): (Spot | null)[][] => {
  const out: (Spot | null)[][] = [],
    seen = new Set<string>(),
    n = q.panes.length,
    options = q.panes.map((p, i) => {
      const l: { s: Spot; c: number[] }[] = [],
        looks = new Set<string>();
      for (let turn = 0; turn < (q.turns ? 4 : 1); turn++) {
        const k = turned(p.cells, turn).join();
        if (looks.has(k)) continue;
        looks.add(k);
        for (let y = 0; y < q.h; y++)
          for (let x = 0; x < q.w; x++) {
            const c = under(q, i, { x, y, turn });
            if (c && c.every((v) => q.want[v] & p.colour)) l.push({ s: { x, y, turn }, c });
          }
      }
      return l;
    }),
    order = q.panes.map((_, i) => i).sort((a, b) => options[a].length - options[b].length),
    now: (Spot | null)[] = q.panes.map(() => null),
    lit = q.want.map(() => 0);
  let steps = 0;
  const go = (k: number, left: number) => {
    if (out.length >= most || steps++ > patience) return;
    if (k === n) {
      if (left || !lit.every((c, i) => c === q.want[i])) return;
      const id = q.panes
        .map(
          (p, i) =>
            `${p.colour}:${
              now[i]
                ? under(q, i, now[i]!)!
                    .sort((a, b) => a - b)
                    .join()
                : "-"
            }`,
        )
        .sort()
        .join("|");
      if (seen.has(id)) return;
      seen.add(id);
      out.push(now.slice());
      return;
    }
    const i = order[k];
    for (const o of options[i]) {
      const was = o.c.map((c) => lit[c]);
      o.c.forEach((c) => (lit[c] |= q.panes[i].colour));
      now[i] = o.s;
      go(k + 1, left);
      now[i] = null;
      o.c.forEach((c, j) => (lit[c] = was[j]));
    }
    if (left) go(k + 1, left - 1);
  };
  go(0, q.spare ? 1 : 0);
  return out;
};
export interface GlassPlan {
  w: number;
  h: number;
  shut?: number[];
  panes: number;
  colours: number;
  /** At least so many squares with mixed light. */
  mixed: number;
  turns?: boolean;
  spare?: boolean;
  /** Made in another way: two layers, so that no square has one plain colour, or panes that all have the same shape. */
  how?: "double" | "same";
  /** Or a picture: the light of every square. */
  picture?: number[];
}
export const makeWindow = (p: GlassPlan, seed: number): Window => {
  const shut = p.shut ?? [],
    open = Array.from({ length: p.w * p.h }, (_, i) => i).filter((c) => !shut.includes(c));
  for (let t = 0; t < 9000; t++) {
    effort.n += 0.02;
    const r = random(seed * 7919 + t),
      int = (n: number) => Math.floor(r() * n),
      many = p.panes + (p.spare ? 1 : 0),
      panes: Pane[] = [],
      put: number[][] = [];
    for (let i = 0; i < many; i++) {
      const size = 2 + int(4),
        l = [open[int(open.length)]];
      for (let k = 0; k < 30 && l.length < size; k++) {
        const c = l[int(l.length)],
          d = int(4),
          x = (c % p.w) + [0, 1, 0, -1][d],
          y = Math.floor(c / p.w) + [-1, 0, 1, 0][d],
          n = y * p.w + x;
        if (x >= 0 && y >= 0 && x < p.w && y < p.h && !shut.includes(n) && !l.includes(n)) l.push(n);
      }
      if (l.length < 2) break;
      put.push(l);
      panes.push({
        cells: turned(
          l.map((c) => [c % p.w, Math.floor(c / p.w)]),
          0,
        ),
        colour: ([1, 2, 4] as const)[i < p.colours ? i : int(p.colours)],
      });
    }
    if (panes.length < many) continue;
    const want = Array.from({ length: p.w * p.h }, () => 0);
    put.forEach((l, i) => {
      if (i < p.panes) for (const c of l) want[c] |= panes[i].colour;
    });
    const mixed = want.filter((c) => c > 2 && c !== 4).length;
    if (mixed < p.mixed || open.filter((c) => !want[c]).length > open.length * 0.2) continue;
    /* no pane right under another of its colour, that looks like a mistake */
    if (
      put.some((a, i) =>
        put.some((b, j) => i < j && j < p.panes && panes[i].colour === panes[j].colour && a.some((c) => b.includes(c))),
      )
    )
      continue;
    /* no two equal panes */
    if (panes.some((a, i) => panes.some((b, j) => i < j && a.colour === b.colour && a.cells.length === b.cells.length)))
      continue;
    const q: Window = { w: p.w, h: p.h, shut, want, panes, turns: !!p.turns, spare: !!p.spare, key: [] };
    /* they come turned */
    if (p.turns) panes.forEach((a) => (a.cells = turned(a.cells, int(4))));
    const l = ways(q);
    if (l.length !== 1 || (p.spare && l[0][many - 1])) continue;
    q.key = l[0];
    return q;
  }
  throw new Error("no window");
};

/** Cuts a surface into connected parts of `low` to `high` squares. */
const parts = (cells: number[], w: number, low: number, high: number, r: () => number): number[][] | null => {
  const left = new Set(cells),
    out: number[][] = [];
  while (left.size) {
    const beside = (c: number) =>
        [c % w ? c - 1 : -1, (c + 1) % w ? c + 1 : -1, c - w, c + w].filter((n) => left.has(n)),
      /* the loneliest square first, so that nothing is left over */
      first = [...left].sort((a, b) => beside(a).length - beside(b).length || a - b)[0],
      l = [first],
      size = low + Math.floor(r() * (high - low + 1));
    left.delete(first);
    while (l.length < size) {
      const next = l.flatMap(beside);
      if (!next.length) break;
      const c = next[Math.floor(r() * next.length)];
      l.push(c);
      left.delete(c);
    }
    if (l.length < low) return null;
    out.push(l);
  }
  return out;
};
/**
 * The windows of the last chapters. There is no search in here: a seed gives its window at once or none at all. The
 * seeds were looked for beforehand, and the test proves that there is one way.
 */
export const makeLight = (p: GlassPlan, seed: number): Window | null => {
  const r = random(seed * 7919 + 13),
    int = (n: number) => Math.floor(r() * n),
    shut = p.shut ?? [],
    open = Array.from({ length: p.w * p.h }, (_, i) => i).filter((c) => !shut.includes(c)),
    /* squares and colour */
    put: { l: number[]; c: 1 | 2 | 4 }[] = [],
    free = (l: number[], c: number) => !put.some((q) => q.c === c && q.l.some((n) => l.includes(n)));
  if (p.picture) {
    for (const c of [1, 2, 4] as const) {
      const l = parts(
        open.filter((n) => p.picture![n] & c),
        p.w,
        2,
        6,
        r,
      );
      if (!l) return null;
      put.push(...l.map((q) => ({ l: q, c })));
    }
  } else if (p.how === "double") {
    for (let layer = 0; layer < 2; layer++) {
      const l = parts(open, p.w, 3, 5, r);
      if (!l) return null;
      for (const q of l) {
        const c = ([1, 2, 4] as const).filter((k) => free(q, k));
        if (!c.length) return null;
        put.push({ l: q, c: c[int(c.length)] });
      }
    }
  } else {
    const cells: [number, number][] = [[2, 2]];
    while (cells.length < 4) {
      const [x, y] = cells[int(cells.length)],
        d = int(4),
        n: [number, number] = [x + [0, 1, 0, -1][d], y + [-1, 0, 1, 0][d]];
      if (!cells.some((c) => c[0] === n[0] && c[1] === n[1])) cells.push(n);
    }
    for (let i = 0; i < p.panes; i++) {
      const c = ([1, 2, 4] as const)[i % 3],
        q = turned(cells, int(4)),
        x = int(p.w),
        y = int(p.h),
        l = q.map(([a, b]) => (a + x < p.w && b + y < p.h ? (b + y) * p.w + a + x : -1));
      if (l.some((n) => !open.includes(n)) || !free(l, c)) return null;
      put.push({ l, c });
    }
  }
  if (put.length !== p.panes) return null;
  const want = Array.from({ length: p.w * p.h }, () => 0);
  for (const q of put) for (const n of q.l) want[n] |= q.c;
  if (open.filter((n) => !want[n]).length > open.length * 0.2 && !p.picture) return null;
  if (want.filter((c) => c > 2 && c !== 4).length < p.mixed) return null;
  for (let i = put.length - 1; i > 0; i--) {
    const j = int(i + 1);
    [put[i], put[j]] = [put[j], put[i]];
  }
  const key: Spot[] = [],
    panes = put.map(({ l, c }): Pane => {
      const at = l.map((n): [number, number] => [n % p.w, Math.floor(n / p.w)]),
        t = int(4);
      key.push({ x: Math.min(...at.map((q) => q[0])), y: Math.min(...at.map((q) => q[1])), turn: (4 - t) % 4 });
      return { cells: turned(at, t), colour: c };
    });
  return { w: p.w, h: p.h, shut, want, panes, turns: true, spare: false, key };
};
