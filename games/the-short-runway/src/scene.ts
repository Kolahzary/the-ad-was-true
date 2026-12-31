// The picture: a valley from the side, and the map of the whole flight under it. Nothing here decides anything.
import { still, TAU, clamp } from "../../../shared/kit";
import {
  edge,
  goal,
  groundAt,
  lawn,
  STALL,
  swing,
  type Block,
  type Flight,
  type Plane,
  type Pt,
  type Ring,
  type Runway,
  type Sky,
} from "./rules";
export type G = CanvasRenderingContext2D;
const INK = "#23123b";
export const eye = {
  w: 360,
  h: 640,
  dpr: 1,
  s: 0.9,
  left: 80,
  base: 500,
  x: 0,
  y: 0,
  map: { x: 10, y: 560, w: 340, h: 62 },
};
/** What only the eye needs. */
export interface Look {
  t: number;
  /** The way flown so far: x, h, v. */
  trail: number[];
  /** Seconds since a ring was taken, by its number. */
  took: number[];
  /** Turn of the plane after a crash. */
  spin: number;
  crash: number;
  puffs: { x: number; h: number; t: number; c: string; r: number }[];
  shake: number;
  /** Show the way of the tip on the map. */
  tip: boolean;
  /** When the last sack got in. */
  load: number;
  /** Where the last flight touched down or ended. */
  end: Pt | null;
}
export const newLook = (): Look => ({
  t: 0,
  trail: [],
  took: [],
  spin: 0,
  crash: 0,
  puffs: [],
  shake: 0,
  tip: false,
  load: -9,
  end: null,
});
export const X = (x: number) => (x - eye.x) * eye.s + eye.left,
  Y = (h: number) => eye.base - (h - eye.y) * eye.s;

const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 0) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const done = (g: G, fill: string | CanvasGradient, line = 2, c = INK) => {
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.lineWidth = line;
  g.lineJoin = "round";
  g.strokeStyle = c;
  g.stroke();
};
const stroke = (g: G, p: number[], c: string, w: number) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = c;
  g.stroke();
};
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/* ---------- the weather ---------- */
interface Paint {
  sky: [string, string, string];
  far: string;
  mid: string;
  grass: [string, string];
  rim: string;
  tree: [string, string];
  sun: string | null;
  cloud: string;
}
const PAINT: Record<Sky, Paint> = {
  morning: {
    sky: ["#7cc7ee", "#c5e8f2", "#fff1cf"],
    far: "#a9cfdc",
    mid: "#8cc3a5",
    grass: ["#7fc256", "#4d9450"],
    rim: "#b7e27a",
    tree: ["#3f8f56", "#2d6f4c"],
    sun: "#fff6c9",
    cloud: "#ffffff",
  },
  noon: {
    sky: ["#3f9fe0", "#8fd0f0", "#e4f5ee"],
    far: "#86b6d6",
    mid: "#75b790",
    grass: ["#8cc24a", "#5a9641"],
    rim: "#cdea72",
    tree: ["#4b9445", "#33703f"],
    sun: "#fffbe0",
    cloud: "#ffffff",
  },
  grey: {
    sky: ["#5d6f8e", "#93a5b8", "#cdd2cf"],
    far: "#8495a9",
    mid: "#6f9087",
    grass: ["#6d9a5c", "#48714f"],
    rim: "#97bd78",
    tree: ["#3f7154", "#2d5546"],
    sun: null,
    cloud: "#e3e8ec",
  },
  evening: {
    sky: ["#4a4a9c", "#e0799a", "#ffd08a"],
    far: "#9a6da3",
    mid: "#6f6a9a",
    grass: ["#7a9a56", "#4c6b55"],
    rim: "#e0c96a",
    tree: ["#4a6b5a", "#34504f"],
    sun: "#ffe9a8",
    cloud: "#ffd9d0",
  },
  snow: {
    sky: ["#6fb0dc", "#b9dff0", "#f3f7f4"],
    far: "#a7c6dc",
    mid: "#c3dbe6",
    grass: ["#f4f9fb", "#b9d3e2"],
    rim: "#ffffff",
    tree: ["#3d7f72", "#2b625e"],
    sun: "#ffffff",
    cloud: "#ffffff",
  },
};
const paintOf = (f: Flight) => PAINT[f.sky ?? "morning"];

const cloud = (g: G, x: number, y: number, s: number, c: string) => {
  g.beginPath();
  g.ellipse(x, y, 30 * s, 11 * s, 0, 0, TAU);
  g.ellipse(x - 13 * s, y - 8 * s, 14 * s, 11 * s, 0, 0, TAU);
  g.ellipse(x + 8 * s, y - 12 * s, 17 * s, 14 * s, 0, 0, TAU);
  g.fillStyle = c;
  g.fill();
};
const behind = (g: G, f: Flight, look: Look) => {
  const p = paintOf(f),
    { w, h } = eye,
    sky = g.createLinearGradient(0, 0, 0, h * 0.86);
  p.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  if (p.sun) {
    oval(g, w * 0.78, h * 0.24, 46);
    g.globalAlpha = 0.35;
    done(g, p.sun, 0);
    g.globalAlpha = 1;
    oval(g, w * 0.78, h * 0.24, 30);
    done(g, p.sun, 0);
  }
  g.globalAlpha = 0.85;
  for (let i = 0; i < 7; i++) {
    const way = w + 240,
      x = ((((i * 233 - eye.x * 0.1 * (0.6 + rnd(i, 2)) - look.t * 2) % way) + way) % way) - 120;
    cloud(g, x, h * (0.12 + 0.36 * rnd(i, 1)), 0.6 + rnd(i, 3) * 0.8, p.cloud);
  }
  g.globalAlpha = 1;
  /* two rows of hills that go by more slowly */
  for (const [k, c, up, big] of [
    [0.16, p.far, 0.3, 90],
    [0.38, p.mid, 0.17, 52],
  ] as [number, string, number, number][]) {
    const y = Y(0) - eye.h * up + (eye.y * eye.s * k) / 2;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) {
      const q = (x + eye.x * eye.s * k) / 100;
      g.lineTo(x, y - (Math.sin(q * 1.3) * 0.5 + Math.sin(q * 2.9 + 1) * 0.28 + Math.abs(Math.sin(q * 0.7 + 2))) * big);
    }
    g.lineTo(w, h);
    g.closePath();
    done(g, c, 0);
  }
};

/* ---------- the land ---------- */
const visible = (a: number, b: number) => X(b) > -60 && X(a) < eye.w + 60;
const nearRunway = (f: Flight, x: number, room = 40) =>
  f.runways.some((r) => x > r.from - room - 60 && x < r.to + room);
const land = (g: G, f: Flight, look: Look) => {
  const p = paintOf(f),
    x0 = eye.x - eye.left / eye.s - 20,
    x1 = eye.x + (eye.w - eye.left) / eye.s + 20,
    low = eye.h + 20;
  if (f.sea !== undefined) {
    const y = Y(f.sea),
      q = g.createLinearGradient(0, y, 0, y + 120);
    q.addColorStop(0, f.sky === "evening" ? "#c0769c" : "#4aa9cf");
    q.addColorStop(1, f.sky === "evening" ? "#4a4a8c" : "#1f5f98");
    g.fillStyle = q;
    g.fillRect(0, y, eye.w, low - y);
    for (let r = 0; r < 4; r++)
      for (let i = Math.floor(x0 / 50); i * 50 < x1; i++) {
        const x = X(i * 50 + rnd(i, r) * 40 + Math.sin(look.t * 1.2 + i + r) * 5);
        stroke(g, [x, y + 5 + r * 13, x + 14 + r * 4, y + 5 + r * 13], "rgba(255,255,255,.45)", 2);
      }
  }
  /* trees and houses stand behind the edge of the grass */
  for (let i = Math.floor(x0 / 34); i * 34 < x1; i++) {
    const x = i * 34 + rnd(i, 5) * 24,
      h = groundAt(f.land, x);
    if (x < -300 || rnd(i, 6) < 0.42 || nearRunway(f, x) || (f.sea !== undefined && h < f.sea + 4)) continue;
    if ((f.rocks ?? []).some((q) => x > q.low[0][0] - 30 && x < q.low[q.low.length - 1][0] + 30)) continue;
    if ((f.blocks ?? []).some((q) => q.kind === "bridge" && x > q.from - 30 && x < q.to + 30)) continue;
    const s = eye.s * (0.75 + rnd(i, 7) * 0.5),
      a = X(x),
      y = Y(h) + 3;
    if (rnd(i, 8) > 0.9) house(g, a, y, s, i, f.sky === "snow");
    else if (rnd(i, 9) > 0.5) {
      stroke(g, [a, y, a, y - 12 * s], "#6b4630", 4 * s);
      oval(g, a, y - 19 * s, 11 * s, 13 * s);
      done(g, p.tree[0], 1.6);
    } else {
      stroke(g, [a, y, a, y - 8 * s], "#6b4630", 4 * s);
      poly(g, [a - 10 * s, y - 6 * s, a, y - 36 * s, a + 10 * s, y - 6 * s]);
      done(g, p.tree[1], 1.6);
      if (f.sky === "snow") {
        poly(g, [a - 5 * s, y - 21 * s, a, y - 36 * s, a + 5 * s, y - 21 * s]);
        done(g, "#fff", 0);
      }
    }
  }
  const pts: number[] = [];
  pts.push(X(x0), Y(groundAt(f.land, x0)));
  for (const [x, h] of f.land) if (x > x0 && x < x1) pts.push(X(x), Y(h));
  pts.push(X(x1), Y(groundAt(f.land, x1)));
  const q = g.createLinearGradient(0, Y(200), 0, low);
  q.addColorStop(0, p.grass[0]);
  q.addColorStop(1, p.grass[1]);
  poly(g, [...pts, X(x1), low, X(x0), low]);
  if (f.sea !== undefined) {
    /* sand under the water is not worth drawing */
    g.save();
    g.beginPath();
    g.rect(0, 0, eye.w, Y(f.sea) + 2);
    g.clip();
    poly(g, [...pts, X(x1), low, X(x0), low]);
  }
  done(g, q, 0);
  stroke(g, pts, INK, 5);
  stroke(g, pts, p.rim, 3);
  if (f.sea !== undefined) g.restore();
  /* tufts */
  for (let i = Math.floor(x0 / 23); i * 23 < x1; i++) {
    const x = i * 23 + rnd(i, 11) * 20,
      h = groundAt(f.land, x);
    if (f.sea !== undefined && h < f.sea + 20) continue;
    const y = Y(h) + 9 + rnd(i, 12) * 46;
    stroke(g, [X(x) - 3, y, X(x), y + 3, X(x) + 3, y], p.rim, 1.6);
  }
};
const house = (g: G, x: number, y: number, s: number, i: number, snow: boolean) => {
  box(g, x - 13 * s, y - 16 * s, 26 * s, 17 * s, 1);
  done(g, ["#fff1d8", "#f7d9c4", "#dfe9ee"][i & 1 ? 0 : 1 + (i % 4 === 0 ? 1 : 0)], 1.8);
  poly(g, [x - 17 * s, y - 15 * s, x, y - 30 * s, x + 17 * s, y - 15 * s]);
  done(g, snow ? "#fff" : "#c9543f", 1.8);
  box(g, x - 3 * s, y - 9 * s, 7 * s, 10 * s, 1);
  done(g, "#7a4a36", 1.2);
};
const rock = (g: G, f: Flight) => {
  for (const { low, top } of f.rocks ?? []) {
    const a = low[0][0],
      b = low[low.length - 1][0];
    if (!visible(a, b)) continue;
    const back: number[] = [X(a), Y(groundAt(f.land, a)) + 4];
    for (const [x, h] of low) back.push(X(x), Y(h));
    back.push(X(b), Y(groundAt(f.land, b)) + 4);
    for (const [x, h] of [...f.land].reverse()) if (x > a && x < b) back.push(X(x), Y(h) + 4);
    poly(g, back);
    done(g, "#3a2c4a", 0);
    /* lamps, so that one sees how high the roof is */
    for (let x = a + 40; x < b - 10; x += 70) {
      const y = Y(groundAt(low, x));
      oval(g, X(x), y + 8, 26, 20);
      done(g, "rgba(255,214,120,.16)", 0);
      stroke(g, [X(x), y, X(x), y + 5], INK, 2);
      oval(g, X(x), y + 7, 3);
      done(g, "#ffe08a", 1.4);
    }
    const p: number[] = [];
    for (const [x, h] of top) p.push(X(x), Y(h));
    for (const [x, h] of [...low].reverse()) p.push(X(x), Y(h));
    const q = g.createLinearGradient(0, Y(400), 0, Y(60));
    q.addColorStop(0, "#a99cb0");
    q.addColorStop(1, "#6d6080");
    poly(g, p);
    done(g, q, 3);
    g.save();
    g.clip();
    for (let i = 0; i < 26; i++) {
      const x = a + rnd(i, 21) * (b - a),
        h = 90 + rnd(i, 22) * 330;
      stroke(g, [X(x) - 9, Y(h) + 5, X(x), Y(h), X(x) + 7, Y(h) + 6], "rgba(35,18,59,.3)", 2.4);
    }
    stroke(
      g,
      top.flatMap(([x, h]) => [X(x), Y(h) + 4]),
      f.sky === "snow" ? "#fff" : "#d5cbd8",
      9,
    );
    g.restore();
  }
};
/** Somebody at a stop: waves until the sack is in the plane. */
const waiter = (g: G, x: number, y: number, s: number, t: number, had: boolean, coat: string) => {
  const w = had ? 0 : Math.sin(t * 7) * 4 * s;
  stroke(g, [x - 3 * s, y, x - 2 * s, y - 9 * s, x + 2 * s, y - 9 * s, x + 3 * s, y], INK, 4 * s);
  poly(g, [x - 5.5 * s, y - 7 * s, x - 3.5 * s, y - 20 * s, x + 3.5 * s, y - 20 * s, x + 5.5 * s, y - 7 * s]);
  done(g, coat, 2);
  const arm = [x + 3 * s, y - 18 * s, x + 9 * s, y - (had ? 14 : 25) * s, x + 11 * s + w, y - (had ? 11 : 33) * s];
  stroke(g, arm, INK, 5.4 * s);
  stroke(g, arm, coat, 2.8 * s);
  oval(g, x, y - 24.5 * s, 4.8 * s);
  done(g, "#e9b48a", 2);
  g.beginPath();
  g.arc(x, y - 25.5 * s, 5 * s, Math.PI, TAU);
  done(g, "#4a4058", 1.8);
};
const sack = (g: G, x: number, y: number, s: number) => {
  g.beginPath();
  g.moveTo(x - 3 * s, y - 12 * s);
  g.quadraticCurveTo(x - 10 * s, y, x - 5 * s, y);
  g.lineTo(x + 5 * s, y);
  g.quadraticCurveTo(x + 10 * s, y, x + 3 * s, y - 12 * s);
  g.closePath();
  done(g, "#e0b060", 2);
  stroke(g, [x - 4 * s, y - 12 * s, x + 4 * s, y - 12 * s], "#8a5a2a", 2.6);
};
/** What stands behind the strip of a stop: the pump, and whoever has the post. */
const halt = (g: G, f: Flight, r: Runway, i: number, p: Plane, look: Look) => {
  const off = swing(r.sway, p.t),
    s = eye.s,
    y = Y(r.h) + 1,
    x = X(r.from + off + (r.to - r.from) * 0.5),
    had = p.had[i];
  if (x < -90 || x > eye.w + 90) return;
  box(g, x - 34 * s, y - 25 * s, 13 * s, 25 * s, [4 * s, 4 * s, 0, 0]);
  done(g, "#e2364a", 2.2);
  box(g, x - 31.5 * s, y - 21 * s, 8 * s, 7 * s, 1.5);
  done(g, had ? "#ffc928" : "#fff6df", 1.6);
  stroke(g, [x - 21 * s, y - 18 * s, x - 16 * s, y - 13 * s, x - 17 * s, y - 6 * s], INK, 2.4);
  if (r.pump) return;
  waiter(g, x, y, s, look.t, had, ["#3f7fe0", "#2fa45a", "#8a5ac0"][Math.round(r.from) % 3]);
  /* the sack jumps into the plane */
  const k = had ? (look.t - look.load) / 0.5 : 0;
  if (k < 1)
    sack(
      g,
      x + 19 * s + (X(p.x) - x - 19 * s) * k,
      y + (Y(p.h + 10) - y) * k - Math.sin(k * Math.PI) * 30 * s,
      s * (1 - k * 0.4),
    );
};
const runway = (g: G, f: Flight, r: Runway, look: Look, t: number) => {
  const off = swing(r.sway, t),
    a = X(r.from + off),
    b = X(r.to + off),
    y = Y(r.h),
    s = eye.s;
  if (b < -80 || a > eye.w + 80) return;
  if (r.sway) {
    /* a ferry with a flat roof */
    poly(g, [a - 14 * s, y + 5, b + 34 * s, y + 5, b + 14 * s, y + 34 * s, a + 2 * s, y + 34 * s]);
    done(g, "#d8483c", 2.6);
    stroke(g, [a - 8 * s, y + 13 * s, b + 27 * s, y + 13 * s], "#fff1d8", 3);
    if (r.stop !== undefined) {
      /* one starts over the bow of this one: only windows in its side */
      for (let x = a + 24 * s; x < b - 10 * s; x += 30 * s) {
        oval(g, x, y + 23 * s, 4.4 * s);
        done(g, "#8fd4f7", 1.8);
      }
    } else {
      box(g, b + 6 * s, y - 26 * s, 20 * s, 32 * s, 3);
      done(g, "#fff6df", 2.2);
      box(g, b + 10 * s, y - 20 * s, 12 * s, 8 * s, 2);
      done(g, "#8fd4f7", 1.6);
    }
  }
  const early = lawn(f, r) * s;
  if (early) stroke(g, [a - early, y + 1.5, a, y + 1.5], "#e9dfa2", 5);
  box(g, a, y - 1, b - a, 8 * s, 2);
  done(g, r.sway ? "#8a7a86" : "#6b6478", 2.2);
  for (let x = r.from + off + 14; x < r.line + off - 18; x += 30)
    stroke(g, [X(x), y + 3 * s, X(x + 13), y + 3 * s], "#fff6df", 2.4);
  if (r.stop !== undefined) {
    /* no line and no hay: only where it ends */
    for (let i = 0; i < 4; i++) {
      box(g, b - (24 - i * 6) * s, y - 1, 6 * s, 8 * s, 0);
      done(g, i % 2 ? "#e2364a" : "#fff", 0);
    }
    stroke(g, [b, y + 3 * s, b, y - 9 * s], INK, 5);
    stroke(g, [b, y + 3 * s, b, y - 9 * s], "#e2364a", 2.4);
    if (!edge(f, r)) {
      stroke(g, [b + 6 * s, y + 3 * s, b + 22 * s, y + 3 * s], "#7a5a3a", 6 * s);
    }
    if (r.sway) return;
    const w = Math.sin(look.t * 3) * 3;
    stroke(g, [a - 6, y, a - 6, y - 30 * s], INK, 2.6);
    poly(g, [a - 6, y - 31 * s, a + 14 * s, y - 28 * s + w, a + 14 * s, y - 23 * s + w, a - 6, y - 21 * s]);
    done(g, "#ffc928", 1.8);
    return;
  }
  /* the white line, and what waits behind it */
  const l = X(r.line + off);
  box(g, l - 2.5, y - 2, 6, 10 * s, 1);
  done(g, "#fff", 1.4);
  stroke(g, [l, y, l, y - 26 * s], INK, 3);
  poly(g, [l, y - 27 * s, l + 17 * s, y - 21 * s, l, y - 15 * s]);
  done(g, "#ffc928", 2);
  if (r.sway) return;
  /* a wind sock where the runway begins, hay where it ends */
  const w = Math.sin(look.t * 3) * 3;
  stroke(g, [a - 6, y, a - 6, y - 30 * s], INK, 2.6);
  poly(g, [a - 6, y - 31 * s, a + 14 * s, y - 28 * s + w, a + 14 * s, y - 23 * s + w, a - 6, y - 21 * s]);
  done(g, "#ff7a3d", 1.8);
  for (const [dx, k] of [
    [16, 1],
    [30, 0.8],
  ]) {
    box(g, b + (dx - 9 * k) * s, y - 17 * k * s, 19 * k * s, 18 * k * s, 6 * s);
    done(g, "#eec14e", 2);
    stroke(g, [b + (dx - 4) * s, y - 11 * k * s, b + (dx + 5) * s, y - 10 * k * s], "#b98622", 1.6);
  }
  for (let i = 0; i < 3; i++) hen(g, b + (44 + i * 13) * s, y, s, look, i);
};
const hen = (g: G, x: number, y: number, s: number, look: Look, i: number) => {
  const up =
      look.crash > 0 ? Math.abs(Math.sin(look.t * 9 + i)) * 16 : Math.max(0, Math.sin(look.t * 2.2 + i * 2) - 0.8) * 8,
    yy = y - 5 * s - up;
  oval(g, x, yy, 5 * s, 4 * s);
  done(g, i === 1 ? "#c9713f" : "#fff", 1.6);
  oval(g, x - 4.5 * s, yy - 4 * s, 2.4 * s);
  done(g, i === 1 ? "#c9713f" : "#fff", 1.4);
  stroke(g, [x - 5 * s, yy - 7 * s, x - 3.5 * s, yy - 6.4 * s], "#e2364a", 2.4);
  stroke(g, [x - 7 * s, yy - 3.6 * s, x - 8.5 * s, yy - 3 * s], "#ff9d0b", 2);
};

/* ---------- what hangs in the air ---------- */
const ring = (g: G, r: Ring, i: number, f: Plane, look: Look, front: boolean) => {
  const x = X(r.x),
    y = Y(r.h + swing(r.sway, f.t)),
    ry = (r.r ?? 26) * eye.s,
    rx = ry * 0.3,
    got = f.got[i],
    lost = f.missed[i],
    t = got ? look.t - (look.took[i] ?? 0) : 0;
  if (x < -60 || x > eye.w + 60) return;
  g.save();
  g.globalAlpha = lost ? 0.35 : got ? clamp(1 - t * 1.6, 0, 1) : 1;
  const k = got ? 1 + t * 0.9 : 1,
    a = front ? Math.PI / 2 : -Math.PI / 2;
  if (r.sway && !front) {
    /* it hangs under a balloon */
    stroke(g, [x, y - ry, x, y - ry - 14], INK, 2);
    oval(g, x, y - ry - 27, 14, 16);
    done(g, "#ff7a8a", 2.2);
    oval(g, x - 4, y - ry - 31, 3.5, 5);
    done(g, "rgba(255,255,255,.6)", 0);
  }
  for (const [c, w] of [
    [INK, 9],
    [lost ? "#b9b2c6" : "#ffc928", 5.4],
    [lost ? "#d7d2de" : "#fff0a8", 1.8],
  ] as [string, number][]) {
    g.beginPath();
    g.ellipse(x, y, rx * k, ry * k, 0, a, a + Math.PI);
    g.lineWidth = w * Math.min(1, eye.s);
    g.lineCap = "butt";
    g.strokeStyle = c;
    g.stroke();
  }
  g.restore();
};
const goose = (g: G, x: number, y: number, s: number, t: number) => {
  const w = Math.sin(t * 9) * 8 * s;
  oval(g, x, y, 9 * s, 4.6 * s, 0.1);
  done(g, "#fff", 1.8);
  stroke(g, [x - 7 * s, y - 1 * s, x - 14 * s, y - 5 * s], INK, 5.4 * s);
  stroke(g, [x - 7 * s, y - 1 * s, x - 14 * s, y - 5 * s], "#fff", 2.8 * s);
  stroke(g, [x - 15 * s, y - 5 * s, x - 19 * s, y - 4 * s], "#ff9d0b", 3 * s);
  poly(g, [x - 3 * s, y - 2 * s, x + 5 * s, y - 2 * s, x + 4 * s, y - 3 * s - w]);
  done(g, "#d9dce8", 1.8);
};
const block = (g: G, f: Flight, b: Block, look: Look, t: number) => {
  if (!visible(b.from, b.to)) return;
  const off = swing(b.sway, t),
    a = X(b.from),
    c = X(b.to),
    lo = Y(b.low + off),
    hi = Y(b.high + off),
    s = eye.s;
  if (b.kind === "geese") {
    for (let i = 0; i < 7; i++) {
      const u = (i % 4) / 3,
        v = i < 4 ? 0.22 : 0.76;
      goose(
        g,
        a + (c - a) * (i < 4 ? 0.08 + u * 0.84 : 0.22 + u * 0.8),
        hi + (lo - hi) * (v + 0.12 * Math.sin(i * 2)),
        s * 0.95,
        look.t + i * 0.7,
      );
    }
  } else if (b.kind === "storm") {
    const top = Math.min(hi, -20);
    const n = Math.max(3, Math.round((c - a) / 46)),
      m = Math.max(2, Math.round((lo - 14 - top) / 58)),
      side = (lo - 14 - top) / m;
    g.beginPath();
    g.moveTo(a, top);
    g.lineTo(c, top);
    /* round on all sides: down the right one, along the bottom, up the left one */
    for (let i = 0; i < m; i++) g.quadraticCurveTo(c + 22, top + side * (i + 0.5), c, top + side * (i + 1));
    for (let i = 0; i < n; i++) {
      const x0 = c - ((c - a) * i) / n,
        x1 = c - ((c - a) * (i + 1)) / n;
      g.quadraticCurveTo((x0 + x1) / 2, lo + 12, x1, lo - 14);
    }
    for (let i = m; i > 0; i--) g.quadraticCurveTo(a - 22, top + side * (i - 0.5), a, top + side * (i - 1));
    g.closePath();
    const q = g.createLinearGradient(0, Math.max(0, lo - 330), 0, lo);
    q.addColorStop(0, "rgba(66,62,92,.55)");
    q.addColorStop(1, "#4a4668");
    done(g, q, 3);
    const flash = still ? 0 : Math.max(0, Math.sin(look.t * 1.7) - 0.93) * 14;
    for (let i = 0; i < n; i += 2) {
      const x = a + ((c - a) * (i + 0.5)) / n;
      g.globalAlpha = 0.35 + flash * 0.6;
      poly(g, [
        x,
        lo - 60,
        x - 9,
        lo - 32,
        x - 1,
        lo - 32,
        x - 6,
        lo - 10,
        x + 9,
        lo - 40,
        x + 1,
        lo - 40,
        x + 6,
        lo - 60,
      ]);
      done(g, "#ffe36b", 0);
      g.globalAlpha = 1;
    }
  } else if (b.kind === "bridge") {
    /* the far pillars, then the deck that one flies under */
    const foot = Y(groundAt(f.land, (b.from + b.to) / 2) - (b.sway ? 0 : 0));
    for (const x of [a + 5, c - 5]) {
      box(g, x - 5 * s, hi, 10 * s, foot - hi + 6, 0);
      done(g, "#a78b78", 2);
    }
    if (b.sway) for (const x of [a + 5, c - 5]) stroke(g, [x, Y(b.high + b.sway[0] + 30), x, hi], INK, 2.4);
    box(g, a - 9 * s, hi, c - a + 18 * s, lo - hi, 4 * s);
    done(g, "#c98a5a", 2.8);
    for (let y = hi + 9; y < lo - 5; y += 11) stroke(g, [a - 3, y, c + 3, y], "rgba(35,18,59,.28)", 2);
    stroke(g, [a - 9 * s, hi - 9 * s, c + 9 * s, hi - 9 * s], INK, 3);
    for (let x = a - 7 * s; x <= c + 9 * s; x += 11 * s) stroke(g, [x, hi, x, hi - 9 * s], INK, 2);
  } else {
    /* a barn, open at both ends, roof from low to high */
    poly(g, [a - 12 * s, lo, a + 14 * s, hi, c - 14 * s, hi, c + 12 * s, lo]);
    done(g, "#b8402f", 2.8);
    g.save();
    g.clip();
    for (let x = a + 10; x < c - 6; x += 16) stroke(g, [x, lo - 4, x + 3, hi + 5], "rgba(35,18,59,.25)", 2);
    g.restore();
  }
};
/** The inside of a barn, behind the plane. */
const barnBack = (g: G, f: Flight) => {
  for (const b of f.blocks ?? [])
    if (b.kind === "barn" && visible(b.from, b.to)) {
      const a = X(b.from),
        c = X(b.to),
        y = Y(groundAt(f.land, b.from));
      box(g, a, Y(b.low) - 3, c - a, y - Y(b.low) + 4);
      done(g, "#6b2f33", 2.4);
      for (let x = a + 14; x < c; x += 16) stroke(g, [x, Y(b.low), x, y - 3], "rgba(0,0,0,.2)", 2);
    }
};
const airs = (g: G, f: Flight, look: Look) => {
  for (const w of f.airs ?? []) {
    if (!visible(w.from, w.to)) continue;
    const top = Math.min(w.top ?? 460, eye.y + (eye.base - 40) / eye.s),
      bottom = w.up ? groundAt(f.land, (w.from + w.to) / 2) : w.top ? 60 : 200,
      a = X(w.from),
      c = X(w.to);
    if (w.up) {
      const warm = w.up > 0,
        q = g.createLinearGradient(a, 0, c, 0),
        tone = warm ? "255,190,90" : "90,110,190";
      q.addColorStop(0, `rgba(${tone},0)`);
      q.addColorStop(0.3, `rgba(${tone},.34)`);
      q.addColorStop(0.7, `rgba(${tone},.34)`);
      q.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = q;
      g.fillRect(a, Y(top), c - a, Y(bottom) - Y(top));
      if (warm) cloud(g, (a + c) / 2, Y(top) - 6, 1.5 * eye.s, "#fff");
      const n = Math.max(2, Math.round((c - a) / 34)),
        high = top - bottom;
      for (let i = 0; i < n * 5; i++) {
        const u = ((((look.t * Math.abs(w.up)) / high + (i % 5) / 5 + (i % n) * 0.13) % 1) + 1) % 1,
          x = a + ((c - a) * ((i % n) + 0.5)) / n,
          y = warm ? Y(bottom + u * high) : Y(top - u * high),
          d = warm ? 1 : -1;
        g.globalAlpha = Math.sin(u * Math.PI);
        stroke(g, [x - 6, y + 5 * d, x, y - 2 * d, x + 6, y + 5 * d], warm ? "#fff4d0" : "#e4e9ff", 3.4);
        g.globalAlpha = 1;
      }
    }
    if (w.along) {
      const low = w.top
          ? 0
          : (f.airs ?? []).reduce((m, q) => (q !== w && q.top && q.along ? Math.max(m, q.top) : m), 0),
        n = Math.round((w.to - w.from) / 46);
      for (let i = 0; i < n * 2; i++) {
        const span = w.to - w.from,
          x = w.from + ((((rnd(i, 31) * span + look.t * w.along * 2.4) % span) + span) % span),
          h = low + 16 + rnd(i, 32) * ((w.top ?? low + 230) - low - 26);
        if (h < groundAt(f.land, x) + 8) continue;
        const d = Math.sign(w.along);
        g.globalAlpha = 0.75;
        stroke(g, [X(x) - 15 * d, Y(h), X(x) + 11 * d, Y(h)], w.along < 0 ? "#dfe6ff" : "#fff", 2.4);
        stroke(
          g,
          [X(x) + 5 * d, Y(h) - 4, X(x) + 11 * d, Y(h), X(x) + 5 * d, Y(h) + 4],
          w.along < 0 ? "#dfe6ff" : "#fff",
          2.4,
        );
        g.globalAlpha = 1;
      }
    }
  }
};

/* ---------- the plane, its wheels at 0, 0 ---------- */
export const plane = (g: G, x: number, y: number, a: number, s: number, t: number, burn: boolean, dead = false) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.translate(0, -8);
  g.rotate(-a);
  /* tail */
  poly(g, [-17, -2, -24, -13, -18, -13, -10, -3]);
  done(g, "#e2364a", 2);
  /* body */
  g.beginPath();
  g.moveTo(-19, -3);
  g.quadraticCurveTo(-4, -9, 9, -7);
  g.quadraticCurveTo(17, -5, 16, 0);
  g.quadraticCurveTo(15, 5, 7, 5);
  g.quadraticCurveTo(-6, 5, -19, -1);
  g.closePath();
  done(g, "#fff6df", 2.2);
  stroke(g, [-14, -1.4, 7, 0], "#e2364a", 2.4);
  /* the pilot */
  oval(g, -1, -11, 4);
  done(g, "#e9b48a", 1.8);
  g.beginPath();
  g.arc(-1, -11.5, 4.3, Math.PI, TAU);
  done(g, "#7a4a36", 1.6);
  oval(g, 1.5, -11, 2);
  done(g, "#bfe6fa", 1.4);
  if (!dead) {
    const w = Math.sin(t * 13) * 2;
    stroke(g, [-4, -8, -10, -10 + w, -15, -9 - w], INK, 4.4);
    stroke(g, [-4, -8, -10, -10 + w, -15, -9 - w], "#ffc928", 2.4);
  }
  /* lower wing, wheels */
  stroke(g, [2, 4, 1, 7], INK, 2.4);
  oval(g, 1, 6.6, 2.7);
  done(g, "#4a4058", 1.6);
  oval(g, -17.5, 1.6, 1.4);
  done(g, "#4a4058", 1);
  box(g, -7, -1, 16, 3.6, 1.8);
  done(g, "#e2364a", 1.8);
  /* nose */
  oval(g, 15.5, -1.4, 2.4, 3.4);
  done(g, "#ffc928", 1.6);
  if (dead) stroke(g, [18, -7, 18.6, -1, 16, 5], INK, 2);
  else {
    g.globalAlpha = burn ? 0.75 : 0.55;
    oval(g, 18, -1.4, 1.5, burn ? 12 : 8 + Math.sin(t * 40) * 3);
    done(g, "#fff", 1);
    g.globalAlpha = 1;
  }
  g.restore();
};

/* ---------- the map of the whole flight ---------- */
const fastColour = (v: number) => (v < 80 ? "#3f7fe0" : v < 112 ? "#2fa45a" : v < 138 ? "#f0a01e" : "#e2364a");
export const topOf = (f: Flight) =>
  Math.max(
    300,
    f.start.h + 40,
    ...(f.airs ?? []).map((q) => (q.up ? (q.top ?? 0) + 24 : 0)),
    ...f.land.map((q) => q[1] + 60),
    ...f.rings.map((r) => r.h + 50 + (r.sway?.[0] ?? 0)),
  );
export const drawMap = (
  g: G,
  f: Flight,
  p: Plane,
  look: Look,
  m: { x: number; y: number; w: number; h: number },
  line = 2,
) => {
  const end = Math.max(...f.runways.map((r) => r.to + (r.sway?.[0] ?? 0))) + 90,
    top = topOf(f),
    k = m.w / end,
    v = (m.h - 8) / top,
    mx = (x: number) => m.x + clamp(x, 0, end) * k,
    my = (h: number) => m.y + m.h - 4 - Math.min(h, top) * v,
    paint = paintOf(f);
  g.save();
  box(g, m.x, m.y, m.w, m.h, 10);
  done(g, "#fff6df", 2.6);
  g.clip();
  for (const w of f.airs ?? []) {
    g.fillStyle = w.up
      ? w.up > 0
        ? "rgba(255,170,60,.4)"
        : "rgba(80,100,190,.4)"
      : (w.along ?? 0) > 0
        ? "rgba(90,190,230,.25)"
        : "rgba(80,100,190,.25)";
    const hi = my(w.top ?? top),
      lo = w.up || w.top ? my(0) : my((f.airs ?? []).reduce((q, o) => (o.top && o.along ? Math.max(q, o.top) : q), 0));
    g.fillRect(mx(w.from), hi, (w.to - w.from) * k, lo - hi);
  }
  if (f.sea !== undefined) {
    g.fillStyle = "#6bb9da";
    g.fillRect(m.x, my(f.sea), m.w, m.h);
  }
  poly(g, [
    mx(0),
    m.y + m.h,
    mx(0),
    my(groundAt(f.land, 0)),
    ...f.land.flatMap(([x, h]) => (x > 0 && x < end ? [mx(x), my(h)] : [])),
    mx(end),
    my(groundAt(f.land, end)),
    mx(end),
    m.y + m.h,
  ]);
  done(g, paint.grass[1], 0);
  for (const { low, top: back } of f.rocks ?? []) {
    poly(g, [...back.flatMap(([x, h]) => [mx(x), my(h)]), ...[...low].reverse().flatMap(([x, h]) => [mx(x), my(h)])]);
    done(g, "#8b7d99", 0);
  }
  for (const b of f.blocks ?? []) {
    const off = swing(b.sway, p.t);
    g.fillStyle = b.kind === "storm" ? "#4a4668" : b.kind === "geese" ? "#8a83a0" : "#a5663c";
    const hi = Math.max(m.y, my(b.high + off));
    g.fillRect(mx(b.from), hi, Math.max(3, (b.to - b.from) * k), Math.max(2.5, my(b.low + off) - hi));
  }
  f.runways.forEach((r, i) => {
    const off = swing(r.sway, p.t);
    stroke(g, [mx(r.from + off), my(r.h) - 0.5, mx(r.to + off), my(r.h) - 0.5], INK, 5);
    stroke(
      g,
      [mx(r.from + off), my(r.h) - 0.5, mx(r.line + off), my(r.h) - 0.5],
      r.stop === undefined ? "#fff" : p.had[i] ? "#7be08a" : "#ffc928",
      2,
    );
    if (r.stop !== undefined && !p.had[i] && !r.pump) {
      const x = mx((r.from + r.to) / 2 + off);
      oval(g, x, my(r.h) - 6, 3.2);
      done(g, "#ffc928", 1.6);
    }
  });
  if (look.tip) {
    g.setLineDash([4, 4]);
    const r = goal(f);
    stroke(g, [...f.tip.flatMap(([x, h]) => [mx(x), my(h + 6)]), mx(r.from + 12), my(r.h + 4)], "#7a3fd0", 2.4);
    g.setLineDash([]);
  }
  f.rings.forEach((r, i) => {
    oval(g, mx(r.x), my(r.h + swing(r.sway, p.t)), 2.6, Math.max(4, (r.r ?? 26) * v));
    g.lineWidth = 2.6;
    g.strokeStyle = p.got[i] ? "#2fa45a" : p.missed[i] ? "#e2364a" : "#d98a0b";
    g.stroke();
  });
  const q = look.trail;
  for (let i = 3; i < q.length; i += 3)
    stroke(g, [mx(q[i - 3]), my(q[i - 2]), mx(q[i]), my(q[i + 1])], fastColour(q[i + 2]), line);
  g.restore();
  const x = mx(p.x),
    y = clamp(my(p.h), m.y + 4, m.y + m.h - 4);
  if (p.over && p.over !== "landed") {
    stroke(g, [x - 5, y - 5, x + 5, y + 5], INK, 6);
    stroke(g, [x + 5, y - 5, x - 5, y + 5], INK, 6);
    stroke(g, [x - 5, y - 5, x + 5, y + 5], "#ff5a4a", 3);
    stroke(g, [x + 5, y - 5, x - 5, y + 5], "#ff5a4a", 3);
  } else {
    oval(g, x, y, 4.6);
    done(g, "#e2364a", 2);
  }
};

/* ---------- everything ---------- */
export const aim = (f: Flight, p: Plane, dt: number) => {
  const { s } = eye,
    high = (eye.base - 96) / s,
    floor = Math.min(...f.land.map((q) => q[1]), 0),
    low = f.sea !== undefined ? f.sea : Math.max(0, floor),
    want = topOf(f) + 60 <= high ? low : clamp(p.h - high * 0.5, low, Math.max(low, topOf(f) + 120 - high));
  eye.x = p.x;
  eye.y = dt < 0 ? want : eye.y + (want - eye.y) * Math.min(1, dt * 3);
};
export const drawScene = (g: G, f: Flight, p: Plane, look: Look, dt: number, map = true) => {
  look.t += dt;
  g.save();
  if (look.shake > 0) {
    look.shake = Math.max(0, look.shake - dt * 18);
    g.translate(Math.sin(look.t * 70) * look.shake, Math.cos(look.t * 83) * look.shake * 0.6);
  }
  behind(g, f, look);
  airs(g, f, look);
  land(g, f, look);
  barnBack(g, f);
  rock(g, f);
  f.runways.forEach((r, i) => r.stop !== undefined && halt(g, f, r, i, p, look));
  for (const r of f.runways) runway(g, f, r, look, p.t);
  for (const b of f.blocks ?? []) if (b.kind !== "barn") block(g, f, b, look, p.t);
  f.rings.forEach((r, i) => ring(g, r, i, p, look, false));
  /* the way behind the plane, a dot every 14 steps */
  const q = look.trail;
  for (let i = Math.max(0, q.length - 3 * 60); i < q.length; i += 6) {
    oval(g, X(q[i]) - 14 * eye.s, Y(q[i + 1] + 6), 1.9);
    done(g, "rgba(255,255,255,.75)", 0);
  }
  for (const u of look.puffs) {
    u.t += dt;
    oval(g, X(u.x), Y(u.h), (u.r + u.t * 13) * eye.s);
    g.globalAlpha = Math.max(0, 0.7 - u.t * 1.1);
    done(g, u.c, 0);
    g.globalAlpha = 1;
  }
  look.puffs = look.puffs.filter((u) => u.t < 0.65);
  const dead = !!p.over && p.over !== "landed" && p.over !== "gone" && p.over !== "forgot",
    wob = p.stalled ? Math.sin(look.t * 30) * 0.12 : 0;
  plane(g, X(p.x), Y(p.h), p.a + wob - look.spin, eye.s, look.t, p.hold && p.petrol > 0 && !dead, dead);
  f.rings.forEach((r, i) => ring(g, r, i, p, look, true));
  for (const b of f.blocks ?? []) if (b.kind === "barn") block(g, f, b, look, p.t);
  g.restore();
  if (map) drawMap(g, f, p, look, eye.map);
};
export { STALL };
