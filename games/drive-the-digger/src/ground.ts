// Fills a mine with ground: layers with wavy edges, veins, lakes, walls. The same words always make the same mine.
import {
  AIR,
  BARREL,
  CLAY,
  COPPER,
  DOOR,
  FIND,
  GEM,
  GOLD,
  GRAVEL,
  LIGHT,
  ROCK,
  SOIL,
  STONE,
  W,
  WATER,
  YARD,
  type Mine,
} from "./rules.ts";
export const random = (seed: number) => {
  let s = (seed * 48271 + 11) % 2147483647 || 1;
  for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
export const LETTER: Record<string, number> = {
  ".": AIR,
  s: SOIL,
  y: CLAY,
  r: ROCK,
  x: STONE,
  c: COPPER,
  g: GOLD,
  d: GEM,
  v: GRAVEL,
  w: WATER,
};
export interface Plan {
  id: string;
  name: string;
  h: number;
  lamp: number;
  seed: number;
  /** "what from": the ground from this depth on, with a wavy edge. */
  layers: [string, number][];
  /** what, x, y, half width, half height, and how ragged (0 to 1). Later ones lie on top. */
  blobs: [string, number, number, number, number, number?][];
  /** Thin lines of rock: what, x0, y0, x1, y1, half width. */
  walls?: [string, number, number, number, number, number][];
  /** Many small ones: what, how many, from which depth to which, how big. */
  bits?: [string, number, number, number, number][];
  door: number;
  find: [number, number];
  /** Lanterns, each in a little soil. */
  lights?: [number, number][];
  /** Powder barrels, each in a little soil. */
  barrels?: [number, number][];
  smooth?: boolean;
  price?: Partial<Mine["price"]>;
  par: number;
}
export const PRICE = { blade: [260, 900, 2400], bed: [220, 800, 2200], motor: [320, 1300, 3600] };
export const dig = (p: Plan): Mine => {
  const r = random(p.seed),
    cells = new Uint8Array(W * p.h),
    /* a soft noise */
    N = Array.from({ length: 400 }, () => r()),
    noise = (x: number, y: number) => {
      const xi = Math.floor(x),
        yi = Math.floor(y),
        a = x - xi,
        b = y - yi,
        at = (i: number, j: number) => N[(((i * 37 + j * 113) % 400) + 400) % 400],
        u = a * a * (3 - 2 * a),
        w = b * b * (3 - 2 * b);
      return (
        (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - w) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * w
      );
    },
    set = (x: number, y: number, k: number) => {
      if (x >= 0 && x < W && y >= YARD && y < p.h) cells[y * W + x] = k;
    };
  for (let y = YARD; y < p.h; y++)
    for (let x = 0; x < W; x++) {
      let k = SOIL;
      for (const [w, from] of p.layers) if (y >= from + (noise(x / 7, from) - 0.5) * 9) k = LETTER[w];
      set(x, y, k);
    }
  const blob = (k: number, cx: number, cy: number, a: number, b: number, rough: number) => {
    for (let y = Math.floor(cy - b * 1.6); y <= cy + b * 1.6; y++)
      for (let x = Math.floor(cx - a * 1.6); x <= cx + a * 1.6; x++) {
        const d = Math.hypot((x - cx) / a, (y - cy) / b);
        if (d < 1 + (noise(x / 3 + cx, y / 3 + cy) - 0.5) * 2 * rough) set(x, y, k);
      }
  };
  for (const [w, n, from, to, size] of p.bits ?? [])
    for (let i = 0; i < n; i++)
      blob(
        LETTER[w],
        2 + r() * (W - 4),
        from + ((i + r()) / n) * (to - from),
        size * (0.8 + r() * 0.9),
        size * (0.6 + r() * 0.6),
        0.6,
      );
  for (const [w, x, y, a, b, rough] of p.blobs) blob(LETTER[w], x, y, a, b, rough ?? 0.4);
  for (const [w, x0, y0, x1, y1, t] of p.walls ?? []) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n + (noise(i / 5, x0 + y0) - 0.5) * 2.4;
      for (let yy = Math.floor(y - t); yy <= y + t; yy++)
        for (let xx = Math.floor(x - t); xx <= x + t; xx++)
          if (Math.hypot(xx - x, yy - y) <= t + 0.2) set(xx, yy, LETTER[w]);
    }
  }
  /* the find, and the door in the last rows */
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++)
      if (cells[(p.find[1] + y) * W + p.find[0] + x] !== undefined) set(p.find[0] + x, p.find[1] + y, SOIL);
  set(p.find[0], p.find[1], FIND);
  for (const [l, k] of [
    [p.lights, LIGHT],
    [p.barrels, BARREL],
  ] as const)
    for (const [lx, ly] of l ?? []) {
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) set(lx + x, ly + y, SOIL);
      set(lx, ly, k);
    }
  for (let x = 0; x < W; x++) for (let y = p.h - 3; y < p.h; y++) set(x, y, STONE);
  for (let x = -4; x <= 4; x++) for (let y = p.h - 3; y < p.h; y++) set(p.door + x, y, DOOR);
  return {
    id: p.id,
    name: p.name,
    h: p.h,
    lamp: p.lamp,
    cells,
    price: { ...PRICE, ...p.price },
    par: p.par,
    smooth: p.smooth,
  };
};
