// The meadow from above, and everybody in it.
import { C, box, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { BARN, beastAt, flockAt, H, partner, W, type Beast, type Field, type Gate, type State } from "./rules.ts";
export const U = 40,
  BARNS = 62;
/** Upright the barn is at the foot; on a wide screen the land lies on its side and the barn is on the right. */
export const view = { side: false };
export const P = (x: number, y: number): [number, number] => (view.side ? [y * U, x * U] : [x * U, y * U]);
export const wide = () => (view.side ? H * U + BARNS : W * U);
export const high = () => (view.side ? W * U : H * U + BARNS);
const GRASS = ["#a8d46f", "#9ccb66", "#b4da7a", "#a2cf74", "#adcf6a", "#98c86e"];

/* ---------- what never moves ---------- */
const tuft = (g: G, x: number, y: number, c: string) => {
  line(g, [x, y, x - 3, y - 6], c, 1.8);
  line(g, [x, y, x, y - 7], c, 1.8);
  line(g, [x, y, x + 3, y - 5], c, 1.8);
};
const hedge = (g: G, l: [number, number, number, number][]) => {
  const dots: [number, number, number][] = [];
  l.forEach(([x, y, u, v], n) => {
    for (let i = 0; i <= 4; i++) {
      const k = i / 4;
      dots.push([
        x + (u - x) * k + (spot(n * 7 + i, 1) - 0.5) * 2,
        y + (v - y) * k + (spot(n * 7 + i, 2) - 0.5) * 2,
        6.4 + spot(n * 7 + i, 3) * 1.8,
      ]);
    }
  });
  dots.sort((a, b) => a[1] - b[1]);
  g.fillStyle = "rgba(40,60,30,.28)";
  for (const [x, y, r] of dots) (oval(g, x + 1, y + 5, r + 1, r * 0.8), g.fill());
  g.fillStyle = C.ink;
  for (const [x, y, r] of dots) (oval(g, x, y, r + 2.2), g.fill());
  g.fillStyle = "#3f8a4c";
  for (const [x, y, r] of dots) (oval(g, x, y, r), g.fill());
  g.fillStyle = "#58a85c";
  for (const [x, y, r] of dots) (oval(g, x - 1, y - 2, r * 0.68), g.fill());
  dots.forEach(([x, y], i) => {
    if (i % 9) return;
    oval(g, x + 2, y - 1, 2);
    g.fillStyle = i % 2 ? "#ff9ecb" : "#fff3d6";
    g.fill();
  });
};
export const clover = (g: G, x: number, y: number, green: number) => {
  const n = [2, 5, 9, 14, 20][green],
    c = ["#cdb96a", "#8fc25a", "#63b04f", "#3f9c49", "#22873f"][green],
    r = [11, 13, 16, 18, 20][green];
  oval(g, x, y + 2, r + 2, (r + 2) * 0.72);
  g.fillStyle = ["#d8c67c", "#9ccc62", "#74bb57", "#52a94f", "#349647"][green];
  g.fill();
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = Math.sqrt((i + 0.5) / n) * r,
      u = x + Math.cos(a) * q,
      v = y + Math.sin(a) * q * 0.7;
    if (!green) {
      line(g, [u, v + 3, u + 2, v - 4], "#a8924a", 2);
      continue;
    }
    g.fillStyle = C.ink;
    for (const [e, f] of [
      [-2.4, 0],
      [2.4, 0],
      [0, -3],
    ])
      (oval(g, u + e, v + f, 3.4), g.fill());
    g.fillStyle = c;
    for (const [e, f] of [
      [-2.4, 0],
      [2.4, 0],
      [0, -3],
    ])
      (oval(g, u + e, v + f, 2.3), g.fill());
  }
  /* one blossom for every step of green, so that it can be counted */
  for (let i = 0; i < green; i++) {
    const u = x + (i - (green - 1) / 2) * 9.5,
      v = y - 3 + (i % 2) * 5;
    for (let k = 0; k < 5; k++) {
      oval(g, u + Math.cos(k * 1.257) * 2.8, v + Math.sin(k * 1.257) * 2.8, 2.6);
      done(g, "#fff", 1.4);
    }
    for (let k = 0; k < 5; k++) {
      oval(g, u + Math.cos(k * 1.257) * 2.6, v + Math.sin(k * 1.257) * 2.6, 2.2);
      done(g, "#fff", 0);
    }
    oval(g, u, v, 2.2);
    done(g, "#ffc928", 0);
  }
};
export const barnAt = (f: Field): [number, number] => {
  const [x, y] = P((f.barn % W) + 0.5, H);
  return view.side ? [x + 30, y] : [x, y + 30];
};
const barnBack = (g: G, f: Field) => {
  const [x, y] = barnAt(f);
  g.save();
  g.translate(x, y);
  if (view.side) g.rotate(-Math.PI / 2);
  box(g, -44, -30, 88, 58, 5);
  done(g, "#6b3526", 3);
  box(g, -36, -28, 72, 50, 3);
  done(g, "#4a241c", 0);
  g.fillStyle = "#f0c862";
  for (let i = 0; i < 60; i++) {
    const a = -34 + spot(i, 1) * 66,
      b = -14 + spot(i, 2) * 34;
    line(g, [a, b, a + 7 * (spot(i, 3) - 0.3), b + 5 * (spot(i, 4) - 0.5)], i % 3 ? "#f0c862" : "#d9a33e", 2.2);
  }
  g.restore();
};
const barnFront = (g: G, f: Field, shut: number) => {
  const [x, y] = barnAt(f);
  g.save();
  g.translate(x, y);
  if (view.side) g.rotate(-Math.PI / 2);
  /* the roof is only over the far half, so that one sees who is in */
  curve(g, "M-52 30L-52 14L-40 4L40 4L52 14L52 30Z", 0, 0, "#c93f3a", 3);
  line(g, [-46, 16, 46, 16], "#e87a6a", 3);
  for (let i = -4; i <= 4; i++) line(g, [i * 10, 7, i * 12, 29], "#9c2c2c", 1.8);
  oval(g, 0, 18, 7);
  done(g, "#fff3d6", 2.2);
  curve(g, "M-3.500 21L-3.500 17Q0 12 3.500 17L3.500 21Z", 0, 0, C.ink, 0);
  if (shut > 0) {
    const w = 36 * shut;
    for (const s of [-1, 1]) {
      box(g, s < 0 ? -36 : 36 - w, -32, w, 36, 2);
      done(g, "#e0685a", 2.6);
      if (shut > 0.6) line(g, [s < 0 ? -33 : 33, -28, s < 0 ? -36 + w - 3 : 36 - w + 3, 0], "#fff3d6", 3);
    }
  }
  g.restore();
};
/** Grass, clover and hedges: drawn once for every field. */
export const ground = (g: G, f: Field) => {
  g.fillStyle = "#7fb35a";
  g.fillRect(-60, -60, wide() + 120, high() + 120);
  const ids = [...new Set(f.land)];
  for (let t = 0; t < W * H; t++) {
    const [x, y] = P(t % W, Math.floor(t / W));
    g.fillStyle = GRASS[ids.indexOf(f.land[t]) % GRASS.length];
    g.fillRect(x - 0.5, y - 0.5, U + 1, U + 1);
    if ((t + Math.floor(t / W)) % 2) {
      g.fillStyle = "rgba(255,255,255,.07)";
      g.fillRect(x, y, U, U);
    }
    if (spot(t, 1) > 0.45) tuft(g, x + 8 + spot(t, 2) * 24, y + 14 + spot(t, 3) * 20, "rgba(70,120,50,.5)");
    if (spot(t, 4) > 0.9) {
      oval(g, x + 8 + spot(t, 5) * 24, y + 10 + spot(t, 6) * 20, 2);
      g.fillStyle = "#fff";
      g.fill();
    }
  }
  for (const [t, n] of f.clover) {
    g.save();
    g.translate(...P((t % W) + 0.5, Math.floor(t / W) + 0.5));
    g.scale(1.22, 1.22);
    clover(g, 0, 0, n);
    g.restore();
  }
  for (const t of f.foxes) den(g, ...P((t % W) + 0.5, Math.floor(t / W) + 0.5));
  const l: [number, number, number, number][] = [],
    side = (a: number, b: number, c: number, d: number) => {
      const p = P(a, b),
        q = P(c, d);
      l.push([p[0], p[1], q[0], q[1]]);
    },
    bx = f.barn % W;
  for (let x = 0; x < W; x++) {
    side(x, 0, x + 1, 0);
    if (Math.abs(x - bx) > 0) side(x, H, x + 1, H);
  }
  for (let y = 0; y < H; y++) (side(0, y, 0, y + 1), side(W, y, W, y + 1));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (const d of [0, 1]) {
        const u = d ? x : x + 1,
          v = d ? y + 1 : y;
        if (
          u >= W ||
          v >= H ||
          f.land[y * W + x] === f.land[v * W + u] ||
          f.gates.some((q) => q.x === x && q.y === y && q.d === d)
        )
          continue;
        if (d) side(x, y + 1, x + 1, y + 1);
        else side(x + 1, y, x + 1, y + 1);
      }
  barnBack(g, f);
  hedge(g, l);
};
const den = (g: G, x: number, y: number) => {
  for (const [a, b, r] of [
    [-14, -6, 9],
    [13, -7, 9],
    [0, -13, 11],
  ]) {
    oval(g, x + a, y + b, r);
    done(g, "#4f8f4a", 2.2);
  }
  oval(g, x, y, 13, 9);
  done(g, "#6b4a34", 2.2);
  oval(g, x, y + 2, 9, 5.5);
  done(g, "#3a2620", 0);
};

/* ---------- gates ---------- */
export const gatePoint = (q: Gate): [number, number] => P(q.x + (q.d ? 0.5 : 1), q.y + (q.d ? 1 : 0.5));
/** The rope from one gate to the other. The ring on it slides to the gate that is open. */
const rope = (g: G, a: Gate, b: Gate, to: number) => {
  const [x, y] = gatePoint(a),
    [u, v] = gatePoint(b),
    sag = 10 + Math.hypot(u - x, v - y) * 0.07,
    at = (k: number): [number, number] => [x + (u - x) * k, y - 9 + (v - y) * k + Math.sin(k * Math.PI) * sag],
    l = Array.from({ length: 21 }, (_, i) => at(i / 20)).flat(),
    c = a.kind === "p" ? ["#bfe0ff", "#1f5fa6"] : ["#ffd0e2", "#a02a5c"];
  line(g, l, C.ink, 5.4);
  line(g, l, c[0], 2.8);
  for (let i = 1; i < 20; i++) {
    const [p, q] = at(i / 20);
    line(g, [p - 1.3, q + 1.3, p + 1.3, q - 1.3], c[1], 1.3);
  }
  const [p, q] = at(0.5 + to * 0.27);
  oval(g, p, q, 5.6);
  done(g, C.gold, 2.2);
  oval(g, p, q, 2);
  done(g, c[1], 0);
};
/** swing: 0 shut, 1 open. turn: it waits, and this is its number in the row. */
export const gate = (g: G, q: Gate, open: number, swing: number, time: number, can: boolean, turn: number) => {
  const [x, y] = gatePoint(q),
    flat = view.side ? !q.d : !!q.d;
  g.save();
  g.translate(x, y);
  g.scale(1.14, 1.14);
  if (can || turn) {
    g.globalAlpha = turn ? 0.9 : 0.5 + Math.sin(time * 3 + x) * 0.14;
    oval(g, 0, 0, turn ? 21 : 18);
    g.fillStyle = "#fff6b0";
    g.fill();
    g.globalAlpha = 1;
  }
  const post = (a: number, b: number, c: string) => {
      box(g, a - 3.5, b - 9, 7, 14, 2);
      done(g, c, 2);
    },
    wood = { g: "#f2a84a", f: "#d6def0", w: "#a58f78", p: "#4fa3ee", q: "#f06a9b" }[q.kind],
    dark = { g: "#b3642c", f: "#8a94a8", w: "#84705c", p: "#1f5fa6", q: "#a02a5c" }[q.kind],
    s = q.kind === "w" ? 0 : swing;
  if (q.kind === "w") {
    /* a rotten fence, or what is left of it */
    if (open) {
      for (let i = 0; i < 5; i++) {
        g.save();
        g.translate((spot(i, 21) - 0.5) * 34, (spot(i, 22) - 0.5) * 26);
        g.rotate(spot(i, 23) * 6);
        box(g, -7, -2.5, 14, 5, 1);
        done(g, wood, 1.8);
        g.restore();
      }
    } else if (flat)
      for (let i = -2; i <= 2; i++) {
        g.save();
        g.translate(i * 8, 0);
        g.rotate((spot(i + 5, 31) - 0.5) * 0.35);
        box(g, -3.2, -12, 6.4, 18, 1);
        done(g, wood, 2);
        g.restore();
      }
    else
      for (let i = -2; i <= 2; i++) {
        g.save();
        g.translate((spot(i + 5, 33) - 0.5) * 3, i * 8);
        g.rotate((spot(i + 5, 31) - 0.5) * 0.4);
        box(g, -5, -4, 10, 7, 1);
        done(g, wood, 2);
        g.restore();
      }
    if (!open) curve(g, "M-9 -4L-3 1L-6 5M4 -7L8 -1L5 4", 0, 0, null, 2, C.ink);
    g.restore();
    return;
  }
  if (flat) {
    /* across: it turns away upwards */
    const w = 30 * (1 - s) + 5 * s,
      h = 9 * (1 - s) + 26 * s;
    if (q.kind === "f" && s > 0) {
      /* the grating hangs above, and waits */
      box(g, -17, -31, 34, 9 + 0 * h, 1);
      done(g, wood, 2);
      for (let i = -2; i <= 2; i++) line(g, [i * 6.5, -30, i * 6.5, -20], dark, 2);
    } else {
      box(g, -16, -6 - (h - 9) * s, w, h, 1.5);
      done(g, wood, 2);
      if (s < 0.5) for (let i = -2; i <= 2; i++) line(g, [i * 6, -5, i * 6, 2], dark, 2);
      if (s < 0.5 && q.kind === "g") line(g, [-13, 2, 12, -5], "#f0c07a", 2);
    }
    post(-18, 0, dark);
    post(18, 0, dark);
    if (q.kind === "f") (line(g, [-18, -12, -18, -32], C.ink, 3), line(g, [18, -12, 18, -32], C.ink, 3));
  } else {
    const h = 32 * (1 - s) + 5 * s,
      w = 7 * (1 - s) + 26 * s;
    post(0, -17, dark);
    if (q.kind === "f" && s > 0) {
      box(g, -4.5, -42, 9, 26, 1);
      done(g, wood, 2);
      for (let i = 0; i < 4; i++) line(g, [-3, -38 + i * 6, 3, -38 + i * 6], dark, 2);
    } else {
      box(g, -3.5, -16, w, h, 1.5);
      done(g, wood, 2);
      if (s < 0.5) for (let i = -2; i <= 2; i++) line(g, [-2.5, i * 6 - 1, 2.5, i * 6 - 1], dark, 2);
    }
    post(0, 19, dark);
  }
  if (open === 2) {
    /* has fallen, and stays */
    oval(g, 0, 0, 8);
    done(g, "#e5484d", 2.2);
    line(g, [-3, -3, 3, 3], "#fff", 2.6);
    line(g, [3, -3, -3, 3], "#fff", 2.6);
  }
  if (turn) {
    oval(g, 0, 0, 9.5);
    done(g, "#fff", 2.4);
    g.fillStyle = C.ink;
    g.font = '800 13px "Baloo 2", Nunito, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(turn), 0, 1);
  }
  g.restore();
};

/* ---------- animals: they look to the right ---------- */
const legs = (g: G, xs: number[], y: number, run: number, c: string, l = 5) => {
  xs.forEach((x, i) => {
    const k = run ? Math.sin(run * 14 + i * 2.2) * 2.6 : 0;
    line(g, [x, y, x + k, y + l], C.ink, 4.2);
    line(g, [x, y, x + k, y + l - 0.6], c, 1.8);
  });
};
export type Look = { run: number; mood?: "calm" | "glad" | "shy" | "scared"; time: number };
const eye = (g: G, x: number, y: number, o: Look, r = 2.3) => {
  if (o.mood === "glad") return curve(g, `M${x - r} ${y + 0.5}Q${x} ${y - r} ${x + r} ${y + 0.5}`, 0, 0, null, 1.5);
  const big = o.mood === "scared" ? 1.35 : 1;
  oval(g, x, y, r * big);
  done(g, "#fff", 1.2);
  oval(g, x + 0.7, y + (o.mood === "shy" ? 0.9 : 0), r * 0.5);
  done(g, C.ink, 0);
};
export const sheep = (g: G, o: Look, black = false) => {
  const hop = o.run ? Math.abs(Math.sin(o.run * 9)) * 2.4 : 0,
    wool = black ? "#4a4358" : "#fffaf0",
    wool2 = black ? "#5f5870" : "#fff",
    skin = black ? "#d9c3a8" : "#4a3f52";
  g.fillStyle = "rgba(40,60,30,.25)";
  oval(g, 0, 7, 11, 3.4);
  g.fill();
  g.save();
  g.translate(0, -hop);
  legs(g, [-5, -1.5, 3, 6], 2, o.run, skin);
  g.fillStyle = C.ink;
  const puffs = [
    [-8, -3, 4.6],
    [-6, -8, 4.6],
    [0, -10, 5],
    [5, -8, 4.6],
    [6, -3, 4.6],
    [1, 0, 5],
    [-5, 0, 4.6],
  ];
  for (const [x, y, r] of puffs) (oval(g, x, y, r + 1.7), g.fill());
  g.fillStyle = wool;
  for (const [x, y, r] of puffs) (oval(g, x, y, r), g.fill());
  oval(g, -1, -4.5, 7);
  g.fillStyle = wool2;
  g.fill();
  /* the head */
  g.save();
  g.translate(8.5, -6.5);
  if (!o.run && o.mood !== "scared" && o.mood !== "glad") g.rotate(Math.max(0, Math.sin(o.time * 1.4)) * 0.5);
  oval(g, -4, -1.5, 3.4, 1.9, 0.5);
  done(g, skin, 1.5);
  oval(g, 1, 0, 4.6, 5.2);
  done(g, skin, 1.8);
  oval(g, -1, -4.4, 3.4, 2.4);
  done(g, wool, 1.4);
  eye(g, 1.6, -0.6, o, 1.9);
  g.restore();
  g.restore();
};
const tail = (g: G, x: number, y: number, a: number, c: string, tip: string) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  curve(g, "M0 0Q-6 -7 -15 -5Q-19 -2 -15 1Q-7 5 0 3Z", 0, 0, c, 1.9);
  curve(g, "M-15 -5Q-19 -2 -15 1Q-12 1 -11 -1.500Q-12 -4 -15 -5Z", 0, 0, tip, 1.4);
  g.restore();
};
export const fox = (g: G, o: Look) => {
  const hop = o.run ? Math.abs(Math.sin(o.run * 8)) * 3 : 0;
  g.fillStyle = "rgba(40,60,30,.25)";
  oval(g, 0, 8, 14, 3.6);
  g.fill();
  g.save();
  g.translate(0, -hop);
  tail(g, -9, -2, o.run ? 0.1 : 0.35 + Math.sin(o.time * 2) * 0.16, "#ee7a2c", "#fff");
  legs(g, [-7, -3, 4, 8], 2, o.run, "#4a2f2a", 6);
  curve(g, "M-11 -2Q-11 -9 -2 -9L7 -9Q12 -8 11 -1Q9 4 0 4Q-10 4 -11 -2Z", 0, 0, "#ee7a2c", 1.9);
  g.translate(11, -9);
  if (o.mood === "shy") g.rotate(0.25);
  curve(g, "M-6 -4L-7 -13L-1 -8ZM2 -8L6 -13L7 -5Z", 0, 0, "#ee7a2c", 1.8);
  curve(g, "M-7 -3Q-6 -9 0 -9Q6 -9 7 -4Q13 0 12 2Q6 5 0 5Q-7 4 -7 -3Z", 0, 0, "#ee7a2c", 1.9);
  curve(g, "M-4 4Q-2 0 4 1Q9 0 12 2Q6 5 0 5Q-3 5 -4 4Z", 0, 0, "#fff", 1.2);
  oval(g, 12, 1.4, 1.8);
  done(g, C.ink, 0);
  eye(g, 2, -3, o);
  if (o.mood === "shy") {
    oval(g, -1.5, 1, 2.2, 1.4);
    done(g, "#ff8f9f", 0);
  }
  g.restore();
};
export const dog = (g: G, o: Look) => {
  const hop = o.run ? Math.abs(Math.sin(o.run * 8)) * 3 : 0;
  g.fillStyle = "rgba(40,60,30,.25)";
  oval(g, 0, 8, 13, 3.6);
  g.fill();
  g.save();
  g.translate(0, -hop);
  curve(g, "M-10 -5Q-17 -9 -16 -15", 0, 0, null, 6);
  curve(g, "M-10 -5Q-17 -9 -16 -15", 0, 0, null, 2.8, "#fff");
  legs(g, [-7, -3, 4, 8], 2, o.run, "#fff", 6);
  curve(g, "M-11 -2Q-11 -10 -2 -10L7 -10Q12 -9 11 -1Q9 4 0 4Q-10 4 -11 -2Z", 0, 0, "#fff", 1.9);
  curve(g, "M-9 -5Q-7 -10 -1 -9.500Q2 -5 -3 -2Q-8 -1 -9 -5Z", 0, 0, "#5a4a78", 0);
  box(g, 5, -9, 4, 10, 1);
  done(g, "#e5484d", 1.4);
  g.translate(11, -10);
  curve(g, "M-6 -4Q-6 -10 0 -10Q6 -10 7 -5Q12 -3 12 1Q8 5 1 5Q-6 4 -6 -4Z", 0, 0, "#fff", 1.9);
  curve(g, "M-5 -9Q-12 -8 -10 2Q-6 4 -4 -3Z", 0, 0, "#5a4a78", 1.8);
  curve(g, "M1 -9.500Q6 -10 7 -5Q4 -2 1 -4Z", 0, 0, "#5a4a78", 0);
  oval(g, 11.5, -1.5, 2.2, 1.8);
  done(g, C.ink, 0);
  eye(g, 3.5, -4, o);
  if (o.mood === "glad" || o.run) curve(g, "M5 2Q8 8 10 2Z", 0, 0, "#ff7f96", 1.4);
  g.restore();
};
export const ram = (g: G, o: Look) => {
  const hop = o.run ? Math.abs(Math.sin(o.run * 9)) * 3 : 0;
  g.fillStyle = "rgba(40,60,30,.25)";
  oval(g, 0, 9, 15, 4);
  g.fill();
  g.save();
  g.translate(0, -hop);
  legs(g, [-8, -3, 4, 8], 2, o.run, "#4a3f52", 7);
  g.fillStyle = C.ink;
  const puffs = [
    [-10, -4, 6],
    [-7, -11, 6],
    [1, -13, 6.4],
    [7, -9, 6],
    [6, -2, 6],
    [-3, 0, 6.4],
  ];
  for (const [x, y, r] of puffs) (oval(g, x, y, r + 1.9), g.fill());
  g.fillStyle = "#d9cdbb";
  for (const [x, y, r] of puffs) (oval(g, x, y, r), g.fill());
  oval(g, -1, -6, 8);
  g.fill();
  g.translate(12, -8);
  if (o.run) g.rotate(0.4);
  oval(g, 1, 0, 5.8, 6.6);
  done(g, "#5a4a58", 2);
  eye(g, 2.4, -1, o, 2.2);
  curve(g, "M0 -5Q-10 -9 -10 0Q-9 7 -3 4Q0 1 -4 -0.500", 0, 0, null, 6.4);
  curve(g, "M0 -5Q-10 -9 -10 0Q-9 7 -3 4Q0 1 -4 -0.500", 0, 0, null, 3.2, "#f0c070");
  g.restore();
};
export const hens = (g: G, full: boolean, time: number) => {
  /* the hen house */
  g.fillStyle = "rgba(40,60,30,.25)";
  oval(g, 0, 13, 20, 5);
  g.fill();
  box(g, -15, -8, 30, 21, 2);
  done(g, "#e0a35c", 2.2);
  poly(g, [-20, -7, 0, -22, 20, -7]);
  done(g, "#4a79c4", 2.2);
  curve(g, "M-6 13L-6 3Q0 -4 6 3L6 13Z", 0, 0, "#3a2620", 1.8);
  if (full) {
    /* somebody in there regrets it */
    for (const x of [-2.4, 2.8]) {
      oval(g, x, 5, 2.2);
      done(g, "#fff", 1);
      oval(g, x + 0.4, 5.6, 1);
      done(g, C.ink, 0);
    }
  }
  const at = full
    ? [
        [-13, -17, 1],
        [10, -19, -1],
        [0, -26, 1],
      ]
    : [
        [-20, 11, 1],
        [18, 12, -1],
        [9, -18, -1],
      ];
  at.forEach(([x, y, s], i) => {
    g.save();
    g.translate(x, y - Math.max(0, Math.sin(time * 5 + i * 2)) * (full ? 3 : 1));
    g.scale(s, 1);
    curve(
      g,
      "M-6 -2Q-8 -6 -6 -7Q-3 -4 1 -5Q2 -10 5 -9Q8 -8 6 -4Q6 4 0 4Q-5 4 -6 -2Z",
      0,
      0,
      i === 1 ? "#d9834a" : "#fff",
      1.7,
    );
    curve(g, "M7 -7L10 -5.500L7 -4.500Z", 0, 0, "#ffb02e", 1);
    curve(g, "M3 -9Q4 -12 6 -9.500", 0, 0, null, 2.2, "#e5484d");
    oval(g, 5, -6.5, 0.9);
    done(g, C.ink, 0);
    g.restore();
  });
};
export const bone = (g: G) => {
  g.save();
  g.rotate(-0.5);
  for (const w of [2, 0]) {
    g.fillStyle = w ? C.ink : "#fffaf0";
    for (const [x, y] of [
      [-9, -3],
      [-9, 3],
      [9, -3],
      [9, 3],
    ])
      (oval(g, x, y, 3.6 + w), g.fill());
    g.fillRect(-9, -2.5 - w, 18, 5 + w * 2);
  }
  g.restore();
};
export const heart = (g: G, x: number, y: number, k: number, c = "#ff7f96") =>
  curve(
    g,
    `M0 ${5 * k}C${-9 * k} ${-2 * k} ${-5 * k} ${-8 * k} 0 ${-3 * k}C${5 * k} ${-8 * k} ${9 * k} ${-2 * k} 0 ${5 * k}Z`,
    x,
    y,
    c,
    1.8,
  );

/* ---------- the whole picture ---------- */
export interface Scene {
  f: Field;
  s: State;
  time: number;
  /** How far every gate has swung. */
  swing: number[];
  /** Which way everybody looks: the herd first, then the others. */
  face: Map<string, number>;
  can: (i: number) => boolean;
  /** The gates that wait for their turn. */
  queue: number[];
  /** 0 open, 1 shut: the barn door in the evening. */
  shut: number;
  running: boolean;
  /** Seconds since the fox has caught somebody. */
  since: number;
}
/** Where a sheep of the herd stands beside the others. */
const beside = (i: number, wideOut: number): [number, number] => {
  const a = i * 2.4 + 0.5,
    r = Math.sqrt((i + 0.6) / 12) * wideOut;
  return [Math.cos(a) * r, Math.sin(a) * r * 0.8];
};
/** How much room there is around a tile before a hedge comes. */
const room = (f: Field, t: number, x: number, y: number) => {
  if (t === BARN) return [Math.max(-0.72, Math.min(0.72, x * 1.2)), y * 0.42 - 0.22];
  const same = (a: number, b: number) => a >= 0 && b >= 0 && a < W && b < H && f.land[b * W + a] === f.land[t],
    u = t % W,
    v = Math.floor(t / W),
    lim = (q: number, less: boolean, more: boolean) => Math.max(less ? -0.8 : -0.26, Math.min(more ? 0.8 : 0.26, q));
  return [lim(x, same(u - 1, v), same(u + 1, v)), lim(y, same(u, v - 1), same(u, v + 1))];
};
const spread = new Map<string, number>();
export const flockPoint = (f: Field, s: State, i: number, dt: number): [number, number] => {
  const [x, y] = flockAt(f, s, i),
    n = Math.round(s.back[i] / 120),
    t = s.way[Math.min(n, s.way.length - 1)],
    still = s.back[i] % 120 === 0 && s.p === 0,
    k = String(i),
    w = spread.get(k) ?? 1,
    to = still ? 1 : 0,
    m = w + Math.max(-dt * 3, Math.min(dt * 3, to - w));
  spread.set(k, m);
  const [a, b] = beside(i, 0.98),
    [c, d] = room(f, t, a, b),
    [e, h] = beside(i, 0.3);
  return [x + e + (c - e) * m, y + h + (d - h) * m];
};
export const calm = () => spread.clear();
export const scene = (g: G, o: Scene, dt: number) => {
  const { f, s, time } = o,
    l: { y: number; x: number; draw: () => void }[] = [],
    put = (x: number, y: number, k: number, look: string, draw: () => void, up = 0) => {
      const [a, b] = P(x, y),
        /* somebody who runs looks where they run */
        was = o.face.get(`${look}x`) ?? a,
        way = Math.abs(a - was) > 0.25 ? Math.sign(a - was) : (o.face.get(look) ?? 1);
      o.face.set(`${look}x`, a);
      o.face.set(look, way);
      l.push({
        x: a,
        y: b + up,
        draw: () => {
          g.save();
          g.translate(a, b + 3);
          g.scale(k * way, k);
          draw();
          g.restore();
        },
      });
    };
  f.hens.forEach((t, i) => {
    const [a, b] = P((t % W) + 0.5, Math.floor(t / W) + 0.5);
    l.push({ x: a, y: b + 12, draw: () => (g.save(), g.translate(a, b), hens(g, s.hens[i], time), g.restore()) });
  });
  f.bones.forEach((t, i) => {
    if (s.bones[i]) return;
    const [a, b] = P((t % W) + 0.5, Math.floor(t / W) + 0.5);
    l.push({ x: a, y: b, draw: () => (g.save(), g.translate(a, b), bone(g), g.restore()) });
  });
  f.gates.forEach((q, i) => {
    const [a, b] = gatePoint(q),
      k = partner(f, i);
    if (k > i) rope(g, q, f.gates[k], o.swing[k] - o.swing[i]);
    l.push({
      x: a,
      y: b - (o.swing[i] > 0.5 ? 14 : 0),
      draw: () => gate(g, q, s.open[i], o.swing[i], time, !o.running && o.can(i), o.queue.indexOf(i) + 1),
    });
  });
  const home = s.home,
    scared = !!s.caught;
  s.back.forEach((_, i) => {
    if (s.caught?.sheep === i) return;
    let [x, y] = flockPoint(f, s, i, dt);
    if (s.caught) {
      /* everybody else makes room */
      const [a, b] = beastAt(f, s.beasts[s.caught.fox]),
        d = Math.hypot(x - a, y - b) || 1,
        far = Math.max(0, 1.5 - d) * Math.min(1, o.since * 3),
        [t] = [s.way[Math.min(Math.round(s.back[i] / 120), s.way.length - 1)]],
        [u, w] = flockAt(f, s, i),
        [m, n] = room(f, t, x + ((x - a) / d) * far - u, y + ((y - b) / d) * far - w);
      x = u + m;
      y = w + n;
    }
    put(x, y, 0.92, `s${i}`, () =>
      sheep(g, {
        run: o.running && !s.caught && !home ? time + i * 0.13 : 0,
        time: time + i * 1.7,
        mood: home ? "glad" : scared ? "scared" : "calm",
      }),
    );
  });
  s.beasts.forEach((b, i) => {
    const [x, y] = beastAt(f, b),
      run = b.to >= 0 && !s.caught ? time + i : 0,
      got = s.caught?.fox === i,
      mood: Look["mood"] = got
        ? "shy"
        : home
          ? b.who === "fox"
            ? "shy"
            : "glad"
          : b.done === "held"
            ? b.who === "dog"
              ? "glad"
              : "shy"
            : b.done
              ? "glad"
              : "calm",
      k = { run, time: time + i, mood };
    if (b.who === "black") {
      if (s.caught?.sheep === 99) return;
      /* in the middle of the herd it runs in front, or nobody would see it slip through a gate */
      const among =
        b.to >= 0 &&
        s.back.some((_, j) => {
          const [u, w] = flockAt(f, s, j);
          return Math.hypot(u - x, w - y) < 1.3;
        });
      return put(b.at === BARN ? x - 0.7 : x, y, 0.95, `b${i}`, () => sheep(g, k, true), among ? 40 : 0);
    }
    if (b.done === "hens") return;
    const off = b.done === "held" ? (b.who === "dog" ? 0.42 : -0.34) : 0;
    put(
      x + (view.side ? 0 : off),
      y + (view.side ? off : 0),
      got ? 1.02 + Math.min(0.35, o.since) : b.who === "ram" ? 0.98 : 1.02,
      `b${i}`,
      () => {
        (b.who === "fox" ? fox : b.who === "dog" ? dog : ram)(g, k);
        if (got) {
          /* it carries one, and neither of them knows where to look */
          g.save();
          g.translate(2, -20 + Math.sin(time * 4));
          g.rotate(-0.12);
          sheep(g, { run: 0, mood: "shy", time }, s.caught!.sheep === 99);
          g.restore();
          /* drops of sweat */
          for (const [i, x] of [-19, 24].entries()) {
            const k = (time * 0.9 + i * 0.5) % 1;
            curve(g, "M0 -5Q4 1 0 3Q-4 1 0 -5Z", x, -18 + k * 12, "#8fd8ff", 1.4);
          }
        }
      },
      got ? 999 : 0,
    );
    if (b.done === "bone") {
      const [u, v] = P(x, y);
      l.push({
        x: u,
        y: v + 2,
        draw: () => (
          g.save(),
          g.translate(u + 9 * (o.face.get(`b${i}`) ?? 1), v + 6),
          g.scale(0.7, 0.7),
          bone(g),
          g.restore()
        ),
      });
    }
    if (b.done === "held" || b.done === "fence") {
      const [u, v] = P(x, y);
      l.push({ x: u, y: v + 3, draw: () => b.done === "fence" && stars(g, u, v - 26, time) });
    }
  });
  l.sort((a, b) => a.y - b.y).forEach((q) => q.draw());
  barnFront(g, f, o.shut);
  void (0 as unknown as Beast);
};
const stars = (g: G, x: number, y: number, time: number) => {
  for (let i = 0; i < 3; i++) {
    const a = time * 3 + i * 2.1;
    oval(g, x + Math.cos(a) * 11, y + Math.sin(a) * 4, 2.6);
    done(g, C.gold, 1.4);
  }
};
