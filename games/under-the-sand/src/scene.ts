// Draws a world: the ground, the sand on it, rocks, buildings and people.
import { figures, t as say } from "../../../shared/texts.ts";
import * as A from "./art.ts";
import { C, box, done, line, oval, spot, words, type G } from "./brush.ts";
import * as R from "./rules.ts";
const { U } = A;
export interface View {
  /** The middle of the screen, in cells, and how large a cell is on the screen. */
  x: number;
  y: number;
  k: number;
  w: number;
  h: number;
  dpr: number;
}
/** What the drawing remembers and the rules don't care about. */
export interface Memo {
  /** How high the sand looks: 1 is thin, 2 is a dune. Follows the rules softly. */
  sand: Float32Array;
  green: Float32Array;
  shake: Record<number, number>;
  walk: Record<string, number>;
  face: Record<string, { f: number; back: boolean }>;
  glad: Record<string, number>;
  /** How far each gate is open, 0 to 1. */
  gate: Record<string, number>;
  sway: number;
  prints: { x: number; y: number; t: number }[];
}
const high = (s: number) =>
  s <= 0 ? 0 : s <= R.THIN ? 0.75 + (s / R.THIN) * 0.25 : 1.2 + ((s - R.THIN) / (R.DUNE - R.THIN)) * 0.8;
export const memo = (W: R.World): Memo => ({
  sand: Float32Array.from(W.sand, high),
  green: new Float32Array(W.sand.length),
  shake: {},
  walk: {},
  face: {},
  glad: {},
  gate: Object.fromEntries(W.places.filter((p) => p.site.what === "gate").map((p) => [p.site.id, +(p.done || p.open)])),
  sway: 0,
  prints: [],
});
export const ease = (W: R.World, m: Memo, dt: number) => {
  for (let i = 0; i < m.sand.length; i++) {
    const to = high(W.sand[i]);
    if (m.sand[i] !== to) {
      const d = to - m.sand[i];
      m.sand[i] = Math.abs(d) < 0.01 ? to : m.sand[i] + d * Math.min(1, dt * 11);
    }
    if (!W.sand[i] && m.green[i] < 1) m.green[i] = Math.min(1, m.green[i] + dt * 0.25);
  }
  for (const k in m.shake) if ((m.shake[k] -= dt) <= 0) delete m.shake[k];
  for (const k in m.glad) if ((m.glad[k] -= dt) <= 0) delete m.glad[k];
  for (const p of W.places)
    if (p.site.what === "gate") {
      const to = +(p.done || p.open),
        was = m.gate[p.site.id];
      m.gate[p.site.id] = to > was ? Math.min(to, was + dt * 5) : Math.max(to, was - dt * 5);
    }
  for (const p of m.prints) p.t += dt;
  while (m.prints.length && m.prints[0].t > 6) m.prints.shift();
};
/** Which gate of this place it is: each has its color and its sign. */
export const which = (W: R.World, id: string) =>
  W.places.filter((p) => p.site.what === "gate").findIndex((p) => p.site.id === id);
/** Is somebody on the plate right now? */
export const stoodOn = (W: R.World, p: R.Place) =>
  Math.hypot(R.mid(W, p.spot)[0] - W.you.x, R.mid(W, p.spot)[1] - W.you.y) < 0.75 ||
  W.men.some((m) => m.goal?.k === "stand" && m.goal.at === p.site.id && !m.path.length);
const isRock = (W: R.World, i: number) => {
  const q = W.map[i];
  if (q === "#") return true;
  const p = W.places.find((p) => p.site.id === q);
  return p?.site.what === "ladder";
};
const isGap = (W: R.World, i: number) =>
  W.map[i] === "~" || W.places.some((p) => p.site.id === W.map[i] && p.site.what === "bridge");
/** The sand between four cells, as a shape. Rock takes the height of the sand beside it. */
const level = (W: R.World, m: Memo, x: number, y: number) => {
  x = Math.max(0, Math.min(W.w - 1, x));
  y = Math.max(0, Math.min(W.h - 1, y));
  const i = y * W.w + x;
  if (!isRock(W, i)) return m.sand[i];
  let v = 0;
  for (const k of R.around(W, i)) if (!isRock(W, k)) v = Math.max(v, m.sand[k]);
  return v;
};
/** How many points in one cell: more makes rounder edges. */
const FINE = 3;
const shape = (f: Float32Array, w: number, h: number, x0: number, y0: number, at: number) => {
  const g = new Path2D(),
    S = U / FINE,
    X0 = (x0 + 0.5) * U,
    Y0 = (y0 + 0.5) * U;
  for (let y = 0; y < h - 1; y++) {
    /* whole rows in one piece */
    let from = -1;
    for (let x = 0; x <= w - 1; x++) {
      const i = y * w + x,
        a = f[i],
        b = f[i + 1],
        c = f[i + w + 1],
        d = f[i + w],
        end = x === w - 1,
        full = !end && a >= at && b >= at && c >= at && d >= at;
      if (full) {
        if (from < 0) from = x;
        continue;
      }
      if (from >= 0) {
        g.rect(X0 + from * S - 0.3, Y0 + y * S - 0.3, (x - from) * S + 0.6, S + 0.6);
        from = -1;
      }
      if (end || (a < at && b < at && c < at && d < at)) continue;
      const X = X0 + x * S,
        Y = Y0 + y * S,
        e = (p: number, q: number) => ((at - p) / (q - p)) * S,
        l: number[] = [];
      if (a >= at) l.push(X, Y);
      if (a >= at !== b >= at) l.push(X + e(a, b), Y);
      if (b >= at) l.push(X + S, Y);
      if (b >= at !== c >= at) l.push(X + S, Y + e(b, c));
      if (c >= at) l.push(X + S, Y + S);
      if (c >= at !== d >= at) l.push(X + e(d, c), Y + S);
      if (d >= at) l.push(X, Y + S);
      if (d >= at !== a >= at) l.push(X, Y + e(a, d));
      g.moveTo(l[0], l[1]);
      for (let k = 2; k < l.length; k += 2) g.lineTo(l[k], l[k + 1]);
      g.closePath();
    }
  }
  return g;
};

const floor = (g: G, W: R.World, m: Memo, x0: number, y0: number, x1: number, y1: number, t: number) => {
  g.fillStyle = "#c08a63";
  g.fillRect(x0 * U, y0 * U, (x1 - x0) * U, (y1 - y0) * U);
  for (let y = Math.max(0, y0); y < Math.min(W.h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(W.w, x1); x++) {
      const i = y * W.w + x,
        X = x * U,
        Y = y * U;
      if (isRock(W, i)) continue;
      if (isGap(W, i)) {
        const up = y > 0 && !isGap(W, i - W.w);
        g.fillStyle = "#3a2a5e";
        g.fillRect(X, Y, U + 0.6, U + 0.6);
        if (up) {
          g.fillStyle = "#7d4336";
          g.fillRect(X, Y, U + 0.6, 17);
          g.fillStyle = "#5b3248";
          g.fillRect(X, Y + 17, U + 0.6, 12);
          for (let q = 0; q < 2; q++)
            line(
              g,
              [X + 8 + q * 20 + spot(i, q) * 6, Y + 3, X + 8 + q * 20 + spot(i, q) * 6, Y + 13 + spot(i, q + 3) * 12],
              "#5e2f2c",
              2.4,
            );
        }
        /* wind far below */
        const s = (t * 9 + spot(i, 1) * 90) % 90;
        if (s < U && !up)
          line(
            g,
            [X + s, Y + 20 + spot(i, 2) * 12, X + Math.min(U, s + 9), Y + 20 + spot(i, 2) * 12],
            "rgba(255,255,255,.12)",
            2.4,
          );
        continue;
      }
      if (m.sand[i] > 0.98) continue;
      /* old slabs, and here and there the rest of a pattern */
      const d = spot(i, 3);
      g.fillStyle = d > 0.6 ? "#c9956c" : d > 0.3 ? "#bd865f" : "#c48f68";
      box(g, X + 1.4, Y + 1.4, U - 2.8, U - 2.8, 5);
      g.fill();
      if (d > 0.955) {
        for (const [u, v] of [
          [11, 11],
          [29, 11],
          [11, 29],
          [29, 29],
        ]) {
          box(g, X + u - 6, Y + v - 6, 12, 12, 2);
          g.fillStyle = (u + v) % 40 ? "#3f8f9a" : "#e8c08a";
          g.fill();
        }
      } else if (d < 0.08) line(g, [X + 9, Y + 12, X + 18, Y + 19, X + 16, Y + 29], "#a06f4c", 1.8);
    }
};
const bridge = (g: G, W: R.World, p: R.Place, t: number) => {
  const all = (p.site.plank ?? 0) + (p.site.stone ?? 0),
    [sx, sy] = R.mid(W, p.spot),
    xs = p.cells.map((i) => i % W.w),
    ys = p.cells.map((i) => Math.floor(i / W.w)),
    x0 = Math.min(...xs) * U,
    x1 = (Math.max(...xs) + 1) * U,
    y0 = Math.min(...ys) * U,
    y1 = (Math.max(...ys) + 1) * U,
    flat = sx * U < x0 || sx * U > x1,
    back = flat ? sx * U > x1 : sy * U > y1,
    long = (flat ? x1 - x0 : y1 - y0) + 12,
    wide = flat ? y1 - y0 : x1 - x0,
    n = Math.round(long / 9.2),
    stone = !p.site.plank;
  g.save();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2);
  if (flat) g.rotate(-Math.PI / 2);
  if (back) g.scale(1, -1);
  if (p.fixed || p.done) for (const u of [-1, 1]) A.shade(g, u * (wide / 2 - 8), 4, 7, long / 2);
  for (let i = 0; i < n; i++) {
    const y = -long / 2 + i * (long / n),
      on = p.done || i < Math.floor((p.fixed / all) * n);
    box(g, -wide / 2 + 4, y, wide - 8, long / n - 0.6, 2);
    if (on)
      done(
        g,
        stone || (p.site.stone && i % 3 === 0) ? (i % 2 ? "#b1acc8" : "#9f99ba") : i % 2 ? C.plank : "#e5b46e",
        1.8,
      );
    else {
      g.setLineDash([5, 5]);
      g.strokeStyle = `rgba(255,240,205,${0.34 + Math.sin(t * 3) * 0.08})`;
      g.lineWidth = 1.6;
      if (i % 2 === 0) g.stroke();
      g.setLineDash([]);
    }
  }
  g.restore();
};
const ladder = (g: G, W: R.World, p: R.Place) => {
  const all = (p.site.plank ?? 0) + (p.site.stone ?? 0),
    [sx, sy] = R.mid(W, p.spot),
    xs = p.cells.map((i) => i % W.w),
    ys = p.cells.map((i) => Math.floor(i / W.w)),
    x0 = Math.min(...xs) * U,
    x1 = (Math.max(...xs) + 1) * U,
    y0 = Math.min(...ys) * U,
    y1 = (Math.max(...ys) + 1) * U,
    flat = sx * U < x0 || sx * U > x1;
  /* the cut in the rock */
  g.fillStyle = "#a75c42";
  g.fillRect(x0, y0 - 12, x1 - x0, y1 - y0 + 12);
  const n = Math.round((flat ? x1 - x0 : y1 - y0 + 12) / 13),
    m = p.done ? n : Math.floor((p.fixed / all) * n);
  for (let i = 0; i < n; i++) {
    const k = flat ? (sx * U < x0 ? i : n - 1 - i) : sy * U > y1 ? n - 1 - i : i,
      on = (flat ? i : i) >= 0 && k < 99 && (sy * U > y1 || flat ? (flat ? k : n - 1 - i) : i) < m;
    if (flat) box(g, x0 + (i * (x1 - x0)) / n, y0 - 6, (x1 - x0) / n - 1, y1 - y0 + 2, 2);
    else box(g, x0 + 6, y0 - 12 + i * 13, x1 - x0 - 12, 11.6, 2);
    if (on) done(g, p.site.stone && (!p.site.plank || i % 2) ? "#b1acc8" : i % 2 ? C.plank : "#e5b46e", 2);
    else {
      g.setLineDash([5, 5]);
      g.strokeStyle = "rgba(255,235,200,.4)";
      g.lineWidth = 1.6;
      g.stroke();
      g.setLineDash([]);
    }
  }
};

/** What is heard from under the sand. */
const CALLS = { dog: "woof!", man: "hey!" };
/** Somebody at a rock, and is this one there? */
const pushes = (W: R.World, m: R.Man) =>
  m.goal?.k === "build" && !m.path.length && W.places.some((p) => p.site.folk && p.site.id === m.goal!.at);
const atRock = (W: R.World, x: number, y: number) =>
  W.places.some(
    (p) =>
      p.site.folk &&
      !p.done &&
      R.known(W, p) &&
      p.front.some((c) => Math.hypot(R.mid(W, c)[0] - x, R.mid(W, c)[1] - y) < 0.8),
  );

export const draw = (g: G, W: R.World, v: View, m: Memo, t: number, extra?: (g: G) => void) => {
  const K = v.k * v.dpr;
  g.setTransform(K / U, 0, 0, K / U, (v.w / 2 - v.x * v.k) * v.dpr, (v.h / 2 - v.y * v.k) * v.dpr);
  const x0 = Math.floor(v.x - v.w / 2 / v.k) - 1,
    x1 = Math.ceil(v.x + v.w / 2 / v.k) + 1,
    y0 = Math.floor(v.y - v.h / 2 / v.k) - 1,
    y1 = Math.ceil(v.y + v.h / 2 / v.k) + 2,
    inside = (i: number) => {
      const x = i % W.w,
        y = Math.floor(i / W.w);
      return x >= x0 && x < x1 && y >= y0 && y < y1;
    },
    at = (i: number): [number, number] => [((i % W.w) + 0.5) * U, (Math.floor(i / W.w) + 0.5) * U];
  floor(g, W, m, x0, y0, x1, y1, t);
  for (const p of W.places) if (p.site.what === "bridge") bridge(g, W, p, t);
  /* green, where the sand is gone for a while */
  for (let i = 0; i < W.sand.length; i++)
    if (m.green[i] > 0.05 && spot(i, 11) > 0.9 && inside(i) && !R.solid(W, i) && !isGap(W, i))
      A.tuft(g, at(i)[0] + (spot(i, 5) - 0.5) * 20, at(i)[1] + 8, m.green[i], i, t);
  /* the sand */
  const w = x1 - x0 + 1,
    rows = y1 - y0 + 1,
    f = new Float32Array(w * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < w; x++) {
      const l = level(W, m, x + x0, y + y0);
      f[y * w + x] = l ? l + (spot((x + x0) * 3 + 1, (y + y0) * 5 + 2) - 0.5) * 0.3 : 0;
    }
  const fw = (w - 1) * FINE + 1,
    fh = (rows - 1) * FINE + 1,
    fine = new Float32Array(fw * fh);
  /* every point is a mix of the nine cells around it, so corners get round */
  for (let y = 0; y < fh; y++)
    for (let x = 0; x < fw; x++) {
      const cx = Math.min(w - 1, Math.round(x / FINE)),
        cy = Math.min(rows - 1, Math.round(y / FINE)),
        u = x / FINE - cx,
        v = y / FINE - cy,
        wx = [0.5 * (0.5 - u) ** 2, 0.75 - u * u, 0.5 * (0.5 + u) ** 2],
        wy = [0.5 * (0.5 - v) ** 2, 0.75 - v * v, 0.5 * (0.5 + v) ** 2];
      let sum = 0;
      for (let b = 0; b < 3; b++)
        for (let a = 0; a < 3; a++)
          sum +=
            wx[a] *
            wy[b] *
            f[Math.max(0, Math.min(rows - 1, cy + b - 1)) * w + Math.max(0, Math.min(w - 1, cx + a - 1))];
      fine[y * fw + x] = sum;
    }
  const cut = (at: number) => shape(fine, fw, fh, x0, y0, at),
    coat = (p: Path2D, lift: number, c: string) => {
      g.save();
      g.translate(0, -lift);
      g.fillStyle = c;
      g.fill(p);
      g.restore();
    };
  const thin = cut(0.45);
  coat(thin, -5, "rgba(90,40,30,.2)");
  coat(thin, 0, C.sandE);
  coat(thin, 3, C.sandD);
  coat(thin, 6, C.sand);
  /* waves in it */
  g.save();
  g.translate(0, -6);
  g.clip(cut(0.62));
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const s = spot(x * 7, y * 3);
      if (s < 0.45) continue;
      g.beginPath();
      g.arc((x + s) * U, (y + 0.9) * U, 15, -2.3, -0.85);
      g.strokeStyle = s > 0.75 ? C.sandL : "rgba(217,167,90,.55)";
      g.lineWidth = 2.6;
      g.lineCap = "round";
      g.stroke();
    }
  g.restore();
  const dune = cut(1.38),
    crown = cut(1.6);
  coat(dune, 3, "rgba(150,90,40,.25)");
  for (let i = 0; i < 4; i++) coat(dune, 7 + i * 3, i < 2 ? C.sandE : C.sandD);
  coat(dune, 19, "#fbdc98");
  coat(crown, 23, C.sandL);
  /* footprints */
  for (const p of m.prints) {
    g.globalAlpha = Math.max(0, 0.3 * (1 - p.t / 6));
    oval(g, p.x * U, p.y * U, 3, 2);
    g.fillStyle = "#6b3b2c";
    g.fill();
  }
  g.globalAlpha = 1;
  /* the plates */
  for (const p of W.places)
    if (p.site.what === "gate" && R.known(W, p)) {
      const [x, y] = at(p.spot);
      A.plate(g, x, y, which(W, p.site.id), p.done || stoodOn(W, p) ? 1 : 0);
      /* the stones lie around it */
      const n = Math.min(8, Math.ceil((p.has.stone / (p.site.stone ?? 1)) * 8));
      for (let i = 0; i < n; i++) {
        const a = (i / 8) * Math.PI * 2 - 2.2;
        A.good(g, "stone", x + Math.cos(a) * 19, y + 8 + Math.sin(a) * 11, 0.62);
      }
    }
  /* where one stands at the saw and at the places */
  if (W.saw && R.sawKnown(W)) {
    const [x, y] = at(W.saw.c);
    box(g, x - 17, y + 24, 74, 32, 12);
    g.setLineDash([6, 6]);
    g.strokeStyle = "rgba(255,246,223,.7)";
    g.lineWidth = 2;
    g.stroke();
    g.setLineDash([]);
  }
  /* everything that stands, from the back to the front */
  const all: [number, () => void][] = [];
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const out = x < 0 || y < 0 || x >= W.w || y >= W.h,
        i = y * W.w + x;
      if (!out && !isRock(W, i)) continue;
      const below = y + 1 < W.h && !out && !isRock(W, i + W.w);
      all.push([y + 0.02, () => A.rock(g, x * U, y * U, below, Math.abs(x * 7 + y * 13))]);
    }
  for (const p of W.places) {
    const [x, y] = at(p.cells[0]),
      all_ = (p.site.plank ?? 0) + (p.site.stone ?? 0),
      row = Math.floor(p.cells[0] / W.w);
    if (p.site.what === "ladder") {
      all.push([Math.floor(p.cells[p.cells.length - 1] / W.w) + 0.04, () => ladder(g, W, p)]);
    } else if (p.site.what === "door") all.push([row + 0.1, () => A.hatch(g, x, y, p.done ? 1 : 0, t)]);
    else if (p.site.what === "rock") {
      const xs = p.cells.map((i) => at(i)[0]),
        ys = p.cells.map((i) => at(i)[1]),
        part = Math.min(1, p.t / R.PUSH);
      if (!p.done)
        all.push([
          Math.floor(p.cells[p.cells.length - 1] / W.w) + 0.5,
          () =>
            A.bigRock(
              g,
              (Math.min(...xs) + Math.max(...xs)) / 2,
              (Math.min(...ys) + Math.max(...ys)) / 2,
              part,
              p.push && !W.over ? Math.sin(t * 31) * (p.push / p.site.folk!) : 0,
            ),
        ]);
    } else if (p.site.what === "gate") {
      const rows = new Map<number, number[]>();
      for (const c of p.cells) rows.set(Math.floor(c / W.w), [...(rows.get(Math.floor(c / W.w)) ?? []), c % W.w]);
      const last = Math.max(...rows.keys());
      for (const [r, l] of rows)
        all.push([
          r + 0.55,
          () =>
            A.stakes(
              g,
              Math.min(...l) * U,
              (r + 0.62) * U,
              l.length,
              which(W, p.site.id),
              m.gate[p.site.id] ?? 0,
              r === last,
            ),
        ]);
    } else if (p.site.what === "well") {
      if (R.known(W, p)) all.push([row + 0.6, () => A.well(g, x, y, Math.max(0.05, p.fixed / all_), t)]);
    } else if (p.site.what === "tower" && R.known(W, p))
      all.push([row + 0.6, () => A.tower(g, x, y, p.fixed / all_, t)]);
  }
  for (const b of W.blocks) {
    if (!b.left || W.sand[b.c] > 0 || !inside(b.c)) continue;
    const [x, y] = at(b.c),
      s = m.shake[b.c] ? Math.sin(m.shake[b.c] * 50) : 0;
    all.push([Math.floor(b.c / W.w) + 0.75, () => (b.what === "log" ? A.trunk : A.boulder)(g, x, y, b.left, s)]);
  }
  for (const [c, l] of W.piles) {
    const [x, y] = at(c);
    all.push([
      Math.floor(c / W.w) + (W.blocks.some((b) => b.c === c && b.left) ? 0.95 : 0.45),
      () => A.heap(g, l, x, y + (W.blocks.some((b) => b.c === c && b.left) ? 15 : 6)),
    ]);
  }
  if (W.saw && R.sawKnown(W)) {
    const s = W.saw,
      [x, y] = at(s.c),
      l = R.none(),
      p = R.none();
    l.log = s.log;
    p.plank = s.plank;
    all.push([
      Math.floor(s.c / W.w) + 0.9,
      () => {
        A.saw(g, x - 20, y - 20, {
          on: s.on || (W.you.act === "saw" && W.you.at === s.c),
          log: s.log,
          plank: s.plank,
          time: t,
          t: s.t / R.TAKES.saw,
        });
        A.heap(g, l, x - 34, y + 13);
        A.heap(g, p, x + 74, y + 13);
        for (const [n, u] of [
          [s.log, -34],
          [s.plank, 74],
        ])
          if (n > 1) words(g, figures(n), x + u, y + 33, 15);
      },
    ]);
  }
  const h = W.you,
    hf = m.face.you ?? { f: 1, back: false };
  all.push([
    h.y + 0.3,
    () =>
      A.person(g, h.x * U, h.y * U + 8, A.LOOK.you, {
        face: hf.f,
        push: atRock(W, h.x, h.y) && !h.vx && !h.vy,
        back: (hf.back && !h.act) || (atRock(W, h.x, h.y) && !h.vx && !h.vy),
        walk: m.walk.you,
        act: h.act as R.Job,
        load: h.load,
        sway: m.sway,
        glad: m.glad.you,
        time: t,
      }),
  ]);
  for (const q of W.men) {
    if (q.state !== "up") continue;
    const fc = m.face[q.id] ?? { f: 1, back: false },
      idle = !q.goal && !m.glad[q.id] && !W.over;
    all.push([
      q.y + 0.29,
      () => {
        const x = q.x * U,
          y = q.y * U + 8;
        if (q.folk.good === "sniff")
          A.dog(g, x, y, {
            face: fc.f,
            walk: m.walk[q.id] ?? 0,
            dig: q.busy && !q.path.length,
            glad: m.glad[q.id],
            time: t,
          });
        else
          A.person(g, x, y, A.LOOK[q.folk.name], {
            face: fc.f,
            back: (fc.back && q.path.length > 0) || pushes(W, q),
            push: pushes(W, q),
            walk: m.walk[q.id],
            act:
              q.busy && !q.path.length && q.job !== "carry" && q.job !== "stand" && !pushes(W, q) ? (q.job ?? "") : "",
            load: q.load,
            glad: m.glad[q.id],
            bored: idle || (q.goal !== null && !q.busy),
            time: t + q.id.charCodeAt(0),
          });
      },
    ]);
    if ((idle || !q.busy) && q.folk.good !== "sniff" && !W.over)
      all.push([
        q.y + 0.3,
        () => {
          for (let i = 0; i < 3; i++) {
            oval(g, q.x * U - 7 + i * 7, q.y * U - 58 + (Math.floor(t * 3) % 3 === i ? -2.5 : 0), 2.6);
            done(g, "#fff", 1.6);
          }
        },
      ]);
  }
  all.sort((a, b) => a[0] - b[0]);
  for (const [, f] of all) f();
  /* what is missing */
  for (const p of W.places) {
    if (p.done || !R.known(W, p)) continue;
    if (p.site.what === "gate") {
      const on = stoodOn(W, p);
      A.waits(g, at(p.spot)[0], at(p.spot)[1] - (on ? 70 : 32), {
        n: which(W, p.site.id),
        who: !on,
        stone: Math.max(0, R.lacks(p, "stone")),
        first: W.first === p.site.id,
        time: t,
      });
      continue;
    }
    const xs = p.cells.map((i) => at(i)[0]),
      ys = p.cells.map((i) => at(i)[1]);
    A.wish(
      g,
      (Math.min(...xs) + Math.max(...xs)) / 2,
      (Math.min(...ys) + Math.max(...ys)) / 2 - (p.site.what === "bridge" ? 14 : p.site.folk ? 74 : 44),
      {
        what: p.site.what,
        plank: R.lacks(p, "plank"),
        stone: R.lacks(p, "stone"),
        first: W.first === p.site.id,
        folk: p.site.folk,
        push: p.push,
        time: t,
      },
    );
  }
  /* somebody calls from under the sand */
  const see = R.has(W, "tower");
  for (const q of W.men) {
    if (q.state !== "sand") continue;
    const [x, y] = at(q.c),
      d = Math.hypot(x / U - h.x, y / U - h.y);
    if (!see && d > 4.4) continue;
    const b = Math.sin(t * 5 + q.c) * 2;
    box(g, x - 19, y - 40 + b, 38, 25, 10);
    done(g, C.cream, 2.4);
    if (see) {
      g.save();
      g.translate(x, y - 25 + b);
      g.scale(0.74, 0.74);
      if (q.folk.good === "sniff") A.dog(g, -3, 8, { face: 1, walk: 0, dig: false, time: t }, 0.7);
      else A.head(g, A.LOOK[q.folk.name], { time: t });
      g.restore();
    } else words(g, say(CALLS[q.folk.good === "sniff" ? "dog" : "man"]), x, y - 22 + b, 14, C.ink, 0);
  }
  extra?.(g);
};
