// The dog, the bees and everything they can meet, drawn in code. Sizes are the sizes the rules use, y down.
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const C = {
  ink: "#23123b",
  line: "#2438b8",
  lineL: "#5f7bff",
  paper: "#fffaf0",
  grid: "#cfe5f2",
  gold: "#ffc928",
  goldD: "#d98a0b",
  goldL: "#fff0a3",
  red: "#e8344a",
  water: "#2ba3ef",
  waterL: "#b5ebff",
  lava: "#ff5a1c",
  lavaL: "#ffd23f",
  stone: "#b4bdd6",
  stoneD: "#929cbb",
  grass: "#69c04b",
  grassL: "#9ae06d",
  dirt: "#c98a52",
  dirtD: "#a96c3a",
  wood: "#c98a4b",
  woodD: "#7a4a22",
  steel: "#e3ebf7",
  steelD: "#8fa2c4",
  mat: "#1f6f78",
};
/** Where to draw, and the time for blinking and flapping. */
export const pen = { g: null as unknown as CanvasRenderingContext2D, time: 0 };
export type Mood = "calm" | "scared" | "happy" | "ko";

export const rr = (x: number, y: number, w: number, h: number, r: number) => {
  const g = pen.g;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};
export const poly = (p: number[][], close = true) => {
  const g = pen.g;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
};
/** The same noise for the same place, so grass and bricks do not move. */
export const spot = (x: number, y: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
export const paint = (fill: string, w = 2) => {
  const g = pen.g;
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.lineJoin = "round";
  g.stroke();
};
export const oval = (x: number, y: number, a: number, b: number, c: string, line = true, turn = 0) => {
  const g = pen.g;
  g.beginPath();
  g.ellipse(x, y, a, b, turn, 0, TAU);
  if (line) paint(c);
  else {
    g.fillStyle = c;
    g.fill();
  }
};
export const at = (x: number, y: number, k: number, turn: number, f: () => void) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  if (turn) g.rotate(turn);
  if (k !== 1) g.scale(k, k);
  g.lineCap = "round";
  f();
  g.restore();
};
export const figure = (text: string, x: number, y: number, size: number, fill: string) => {
  const g = pen.g;
  g.font = `400 ${size}px "Luckiest Guy","Arial Black",sans-serif`;
  g.textAlign = "center";
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = size * 0.26;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
};

/* ---------- the dog: a circle of radius 18 to the rules, so he sits inside it ---------- */
const COATS = { dog: ["#e79a4a", "#b8662a", "#fff1da"], pup: ["#f4efe6", "#6f6480", "#ffffff"] };
export const dog = (x: number, y: number, who: string, mood: Mood, look: Vec, bumps = 0, k = 1) => {
  const [coat, dark, pale] = who === "pup" ? COATS.pup : COATS.dog,
    t = pen.time + (who === "pup" ? 0.7 : 0),
    g = pen.g;
  const hop = mood === "happy" ? Math.abs(Math.sin(t * 9)) * 9 : 0,
    shiver = mood === "scared" ? Math.sin(t * 46) * 0.7 : 0,
    breath = mood === "ko" ? 0 : Math.sin(t * 3) * 0.4;
  at(x + shiver, y - hop, k, mood === "ko" ? 0.16 : 0, () => {
    const wag = mood === "happy" ? Math.sin(t * 26) * 5 : mood === "calm" ? Math.sin(t * 5) * 2.5 : -3;
    for (const [w, c] of [
      [8, C.ink],
      [4.4, dark],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(9, 12);
      g.quadraticCurveTo(17, 11, 16 + wag * 0.5, 3 + (mood === "scared" ? 9 : 0));
      g.stroke();
    }
    oval(0, 9 - breath * 0.5, 11.5, 9 + breath * 0.5, coat);
    oval(0, 11, 6.5, 6, pale, false);
    oval(-6, 15.8, 4.3, 2.7, pale);
    oval(6, 15.8, 4.3, 2.7, pale);
    rr(-8.5, 4, 17, 4.6, 2.2);
    paint(C.red, 1.6);
    oval(0, 9.2, 2.4, 2.4, C.gold);
    g.translate(0, breath - (mood === "ko" ? -1.5 : 0));
    oval(0, -5, 13.4, 11.4, coat);
    oval(5.6, -7.4, 5.6, 6.2, dark, false, -0.25);
    /* ears: they hang, fly up when he hops and go flat when he is scared */
    const ear = mood === "happy" ? -0.5 - hop * 0.05 : mood === "scared" ? 0.35 : Math.sin(t * 2) * 0.05;
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 9.5, -13);
      g.rotate(-s * ear);
      g.beginPath();
      g.moveTo(-s * 3, -1);
      g.bezierCurveTo(s * 5, -5, s * 10, 3, s * 7.5, 12);
      g.bezierCurveTo(s * 5, 16, s * 0.5, 12, -s * 0.5, 5);
      g.closePath();
      paint(dark);
      g.restore();
    }
    oval(0, 0.6, 7.4, 5.2, pale, false);
    oval(0, -2.4, 2.9, 2.1, C.ink, false);
    oval(-0.9, -3, 0.9, 0.6, "#fff", false);
    for (const s of [-1, 1]) {
      const ex = s * 5.2,
        ey = -7.5;
      g.strokeStyle = C.ink;
      g.lineWidth = 2;
      if (mood === "ko") {
        g.beginPath();
        g.moveTo(ex - 2.6, ey - 2.6);
        g.lineTo(ex + 2.6, ey + 2.6);
        g.moveTo(ex + 2.6, ey - 2.6);
        g.lineTo(ex - 2.6, ey + 2.6);
        g.stroke();
      } else if (mood === "happy") {
        g.beginPath();
        g.arc(ex, ey + 1.5, 3, Math.PI, 0);
        g.stroke();
      } else if ((t + 0.4) % 3.7 < 0.12) {
        g.beginPath();
        g.moveTo(ex - 3, ey);
        g.lineTo(ex + 3, ey);
        g.stroke();
      } else {
        oval(ex, ey, 3.5, 4, "#fff", false);
        g.lineWidth = 1.2;
        g.stroke();
        const r = mood === "scared" ? 1.4 : 2.1;
        oval(ex + look.x * 1.4, ey + look.y * 1.8, r, r * 1.15, C.ink, false);
      }
      if (mood === "scared") {
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(ex - s * 3, ey - 6.4);
        g.lineTo(ex + s * 2.6, ey - 4.6);
        g.stroke();
      }
    }
    g.strokeStyle = C.ink;
    g.lineWidth = 1.6;
    g.beginPath();
    if (mood === "happy") {
      g.moveTo(-3.6, 1);
      g.quadraticCurveTo(0, 8.5, 3.6, 1);
      g.closePath();
      g.fillStyle = "#8d1e38";
      g.fill();
      g.stroke();
      oval(0, 4.2, 1.9, 2, "#ff7d96", false);
    } else if (mood === "scared") {
      g.moveTo(-3.6, 3);
      g.lineTo(-1.8, 1.7);
      g.lineTo(0, 3);
      g.lineTo(1.8, 1.7);
      g.lineTo(3.6, 3);
      g.stroke();
    } else if (mood === "ko") {
      g.arc(0, 4, 2.3, Math.PI, 0);
      g.stroke();
      oval(3, 4.2, 1.8, 2.8, "#ff7d96", false);
    } else {
      g.moveTo(0, -0.4);
      g.lineTo(0, 1.4);
      g.moveTo(-3, 1.2);
      g.quadraticCurveTo(-1.4, 3, 0, 1.4);
      g.quadraticCurveTo(1.4, 3, 3, 1.2);
      g.stroke();
    }
    /* stings */
    for (let i = 0; i < bumps; i++) {
      const [bx, by] = [
        [-8, -14],
        [4, -17],
        [10, -6],
        [-11, -4],
        [0, -13],
      ][i % 5];
      oval(bx, by, 3.4, 3, "#ff8e8e");
      oval(bx - 0.8, by - 0.9, 1, 0.8, "#fff", false);
    }
  });
  if (mood === "scared") {
    const q = (t * 1.4) % 1;
    g.save();
    g.globalAlpha *= 1 - q;
    for (const s of [-1, 1]) {
      const sx = x + s * 19,
        sy = y - 14 + q * 9;
      g.beginPath();
      g.moveTo(sx, sy - 5);
      g.quadraticCurveTo(sx + 4, sy + 1, sx, sy + 2);
      g.quadraticCurveTo(sx - 4, sy + 1, sx, sy - 5);
      g.fillStyle = C.water;
      g.fill();
    }
    g.restore();
  }
};

export const bee = (x: number, y: number, face: number, phase: number, tilt = 0, k = 1) =>
  at(x, y, k, tilt, () => {
    const g = pen.g,
      f = Math.sin(pen.time * 60 + phase * 9);
    g.scale(face, 1);
    for (const s of [0, 1]) {
      g.save();
      g.translate(-0.5 - s * 2.5, -4);
      g.rotate(-0.5 - s * 0.35 + f * 0.45);
      oval(0, -4.5, 2.9, 5, "rgba(214,240,255,.92)", false);
      g.strokeStyle = C.ink;
      g.lineWidth = 1.1;
      g.stroke();
      g.restore();
    }
    poly([
      [-6, -1.6],
      [-10, 0.4],
      [-6, 2],
    ]);
    g.fillStyle = C.ink;
    g.fill();
    oval(0, 0, 7.2, 5.4, C.gold, false);
    g.save();
    g.clip();
    g.fillStyle = C.ink;
    g.fillRect(-4.7, -6, 2.3, 12);
    g.fillRect(-0.8, -6, 2.3, 12);
    g.restore();
    g.beginPath();
    g.ellipse(0, 0, 7.2, 5.4, 0, 0, TAU);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.6;
    g.stroke();
    oval(4.3, -0.8, 1.9, 2.1, "#fff", false);
    oval(4.9, -0.5, 1, 1.2, C.ink, false);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(2.2, -3.8);
    g.lineTo(6.2, -2.4);
    g.stroke();
  });

export const hive = (x: number, y: number, k: number, shake: number, left: number) =>
  at(x + Math.sin(pen.time * 40) * shake * 2, y, k, Math.sin(pen.time * 2) * 0.03, () => {
    for (const [hy, a, b, c] of [
      [13, 15, 8, "#d98f2b"],
      [5, 21, 9, "#eda93b"],
      [-5, 20, 9, "#f6bd4f"],
      [-14, 13, 8, "#ffd26e"],
    ] as [number, number, number, string][])
      oval(0, hy, a, b, c, true);
    oval(0, 3, 6.5, 7, C.ink, false);
    if (left > 0) for (const s of [-1, 1]) oval(s * 2.5, 2 + Math.sin(pen.time * 7 + s) * 0.6, 1.2, 1.6, C.gold, false);
  });

/* ---------- things that hurt ---------- */
export const saw = (x: number, y: number, r: number) =>
  at(x, y, 1, pen.time * 11, () => {
    const p: number[][] = [],
      n = Math.round(r * 0.8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      p.push(
        [Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06],
        [Math.cos(a + 0.72 * (TAU / n)) * r * 0.78, Math.sin(a + 0.72 * (TAU / n)) * r * 0.78],
      );
    }
    poly(p);
    paint(C.steel);
    oval(0, 0, r * 0.52, r * 0.52, C.steelD);
    oval(0, 0, r * 0.2, r * 0.2, C.red);
    const g = pen.g;
    g.strokeStyle = "rgba(255,255,255,.8)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, r * 0.66, 0.2, 1.3);
    g.stroke();
  });
export const flame = (x: number, y: number, k = 1) =>
  at(x, y, k, 0, () => {
    const g = pen.g,
      t = pen.time * 9 + x,
      a = Math.sin(t) * 2.4,
      b = Math.sin(t * 1.7) * 1.8;
    for (const s of [-1, 1])
      at(0, -2, 1, s * 0.28, () => {
        rr(-11, -2.6, 22, 5.2, 2.5);
        paint(C.woodD, 1.6);
      });
    g.beginPath();
    g.moveTo(-11, -4);
    g.bezierCurveTo(-14, -15, -6 + b, -18, -4 + a, -31);
    g.bezierCurveTo(3 + a, -25, 4, -22, 6 + b, -25);
    g.bezierCurveTo(13, -16, 13, -9, 11, -4);
    g.quadraticCurveTo(0, 1, -11, -4);
    g.closePath();
    paint(C.lava);
    g.beginPath();
    g.moveTo(-6, -4);
    g.bezierCurveTo(-8, -12, -2 + b * 0.5, -13, a * 0.6, -20);
    g.bezierCurveTo(5, -13, 7, -9, 6, -4);
    g.quadraticCurveTo(0, -1, -6, -4);
    g.fillStyle = C.lavaL;
    g.fill();
  });
export const boulder = (x: number, y: number, r: number, turn: number) =>
  at(x, y, 1, turn, () => {
    const g = pen.g;
    oval(0, 0, r, r, "#9792ad");
    g.beginPath();
    g.arc(-r * 0.1, -r * 0.1, r * 0.7, 2.6, 4.7);
    g.strokeStyle = "#c9c5da";
    g.lineWidth = r * 0.17;
    g.stroke();
    oval(r * 0.35, r * 0.25, r * 0.2, r * 0.16, "#736d8c", false);
    oval(-r * 0.3, r * 0.42, r * 0.14, r * 0.11, "#736d8c", false);
  });
export const bomb = (x: number, y: number, r: number, turn: number, lit: boolean) =>
  at(x, y, 1, turn, () => {
    const g = pen.g;
    for (const [w, c] of [
      [5, C.ink],
      [2, C.wood],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(3, -r + 2);
      g.quadraticCurveTo(6, -r - 7, 11, -r - 5);
      g.stroke();
    }
    rr(-1, -r - 2, 8, 5, 1.5);
    paint(C.steelD, 1.6);
    oval(0, 0, r, r, lit && Math.floor(pen.time * 12) % 2 ? "#e8344a" : "#3a3557");
    g.beginPath();
    g.arc(-1, -1, r * 0.62, 3.3, 4.6);
    g.strokeStyle = "rgba(255,255,255,.75)";
    g.lineWidth = 2.6;
    g.stroke();
    if (lit) {
      const s = 4 + Math.sin(pen.time * 30) * 1.6;
      g.translate(11, -r - 5);
      poly([
        [0, -s * 1.6],
        [s * 0.4, -s * 0.4],
        [s * 1.6, 0],
        [s * 0.4, s * 0.4],
        [0, s * 1.6],
        [-s * 0.4, s * 0.4],
        [-s * 1.6, 0],
        [-s * 0.4, -s * 0.4],
      ]);
      paint(C.lavaL, 1.2);
    }
  });
/** The ring that runs out before a boulder falls or a bomb goes off. */
export const ring = (x: number, y: number, r: number, left: number) => {
  const g = pen.g;
  g.lineCap = "round";
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.strokeStyle = "rgba(35,18,59,.16)";
  g.lineWidth = 6;
  g.stroke();
  if (left <= 0) return;
  g.beginPath();
  g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.stroke();
  g.strokeStyle = left < 0.35 ? C.red : C.gold;
  g.lineWidth = 4;
  g.stroke();
};

/* ---------- ink: as wide as the line the rules use ---------- */
export const ink = (p: Vec[], width: number, alpha = 1, core = C.lineL) => {
  if (!p.length) return;
  const g = pen.g;
  g.save();
  g.globalAlpha *= alpha;
  g.lineCap = g.lineJoin = "round";
  if (p.length === 1) {
    oval(p[0].x, p[0].y, width / 2, width / 2, C.line, false);
    g.restore();
    return;
  }
  /* the round caps stay inside the real ends */
  const q = p.map((v) => ({ ...v })),
    pull = (a: Vec, b: Vec) => {
      const d = Math.hypot(b.x - a.x, b.y - a.y),
        m = Math.min(width * 0.4, d / 2);
      if (d > 0) {
        a.x += ((b.x - a.x) / d) * m;
        a.y += ((b.y - a.y) / d) * m;
      }
    };
  pull(q[0], q[1]);
  pull(q[q.length - 1], q[q.length - 2]);
  const path = () => {
    g.beginPath();
    q.forEach((v, i) => (i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)));
    g.stroke();
  };
  g.strokeStyle = C.line;
  g.lineWidth = width;
  path();
  g.strokeStyle = core;
  g.lineWidth = width * 0.38;
  path();
  g.restore();
};

const HAND = new Path2D(
  "M24 6q7-3 9 5l5 20q6-4 9 2 6-4 9 3 6-2 8 5l3 14q2 13-11 17l-9 2q-9 1-15-7L18 49q-3-7 5-7l6 3L20 14q-1-6 4-8z",
);
/** The pointing hand from the ads, fingertip at (x, y). */
export const hand = (x: number, y: number, press: number) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(0.85 - press * 0.1, 0.85 - press * 0.1);
  g.translate(-22, -5);
  g.fillStyle = "#fff";
  g.fill(HAND);
  g.strokeStyle = C.ink;
  g.lineWidth = 3.5;
  g.lineJoin = "round";
  g.stroke(HAND);
  g.restore();
};
