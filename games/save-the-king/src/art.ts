// The king, the pieces and everything that is after him, drawn in code. y goes down; people stand with their feet at (x, y).
// The brick wall, the eyes, the padlock and the pointing hand started as copies of the ones in Number tower.
import type { Colour, Kind } from "./rules";

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  goldD: "#d98a0b",
  goldL: "#fff0a3",
  steel: "#dfe8f5",
  steelD: "#8fa2c4",
  wood: "#a9713a",
  woodD: "#7a4a22",
  skin: "#ffd9b0",
  water: "#2aa5f7",
  ice: "#bdeeff",
};
export const PIECE: Record<Colour, { fill: string; dark: string; light: string }> = {
  blue: { fill: "#2f9dff", dark: "#1463c9", light: "#b5e2ff" },
  yellow: { fill: "#ffc928", dark: "#d98a0b", light: "#fff3b0" },
  red: { fill: "#f4472f", dark: "#b01e22", light: "#ffc46b" },
  green: { fill: "#4cc04a", dark: "#23803a", light: "#c2f3a0" },
  purple: { fill: "#a65cf0", dark: "#6a2bb5", light: "#e6c8ff" },
};
/** What the drawing needs to know: where to draw, and the time for blinking and breathing. */
export const pen = { g: null as unknown as CanvasRenderingContext2D, time: 0 };
export type Mood = "" | "scared" | "happy" | "ko";

export const rr = (x: number, y: number, w: number, h: number, r: number, c = pen.g) => {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};
export const poly = (p: number[][], c = pen.g) => {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
/** The same noise for the same place, so bricks do not move. */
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
export const oval = (x: number, y: number, a: number, b: number, c: string, line = true) => {
  const g = pen.g;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, TAU);
  if (line) paint(c);
  else {
    g.fillStyle = c;
    g.fill();
  }
};
export const at = (x: number, y: number, k: number, f: () => void) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineCap = "round";
  f();
  g.restore();
};
export const wall = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  [base, dark, light]: [string, string, string],
  size = 1,
) => {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = dark;
  c.fillRect(x, y, w, h);
  const bh = 17 * size,
    bw = 38 * size;
  for (let row = Math.floor(y / bh); row * bh < y + h; row++)
    for (let col = Math.floor(x / bw) - 1; col * bw < x + w + bw; col++) {
      const v = spot(col, row),
        bx = col * bw + (row % 2 ? bw / 2 : 0);
      c.fillStyle = v > 0.8 ? light : base;
      c.globalAlpha = v < 0.25 ? 0.7 : 1;
      rr(bx + 1, row * bh + 1, bw - 2, bh - 2, 3, c);
      c.fill();
    }
  c.restore();
};
/** Big letters with a thick outline, so they read on anything. */
export const figure = (
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  align: CanvasTextAlign = "center",
) => {
  const g = pen.g;
  g.font = `400 ${size}px "Luckiest Guy","Arial Black",sans-serif`;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = size * 0.3;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
};

/* ---------- pieces: about 40 wide, around (0, 0) ---------- */
const shine = (x: number, y: number, a: number, b: number, turn: number) => {
  const g = pen.g;
  g.fillStyle = "rgba(255,255,255,.75)";
  g.beginPath();
  g.ellipse(x, y, a, b, turn, 0, TAU);
  g.fill();
};
const shapes: Record<Colour, () => void> = {
  /* a drop, a key, a spiky sun, a square block and an arrow: five outlines that differ without any colour */
  blue: () => {
    const g = pen.g,
      p = PIECE.blue;
    g.beginPath();
    g.moveTo(0, -20);
    g.bezierCurveTo(5, -10, 15, -2, 15, 6);
    g.arc(0, 5, 15, 0.05, Math.PI - 0.05);
    g.bezierCurveTo(-15, -2, -5, -10, 0, -20);
    g.closePath();
    paint(p.fill, 2.6);
    g.save();
    g.clip();
    g.fillStyle = p.dark;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.arc(5, -2, 21, 0.2, 2.1);
    g.arc(-1, -4, 19, 2.1, 0.2, true);
    g.fill();
    g.restore();
    shine(-6, 3, 3, 6, 0.4);
  },
  yellow: () => {
    const g = pen.g,
      p = PIECE.yellow;
    g.save();
    g.rotate(0.62);
    g.beginPath();
    g.moveTo(-4.5, 0);
    g.lineTo(-4.5, 21);
    g.lineTo(4.5, 21);
    g.lineTo(12.5, 21);
    g.lineTo(12.5, 14.5);
    g.lineTo(5, 14.5);
    g.lineTo(5, 11.5);
    g.lineTo(10, 11.5);
    g.lineTo(10, 5.5);
    g.lineTo(4.5, 5.5);
    g.lineTo(4.5, 0);
    g.closePath();
    paint(p.fill, 2.6);
    g.beginPath();
    g.arc(0, -9, 12, 0, TAU);
    g.moveTo(4.5, -9);
    g.arc(0, -9, 4.5, 0, TAU, true);
    g.fillStyle = p.fill;
    g.fill("evenodd");
    g.lineWidth = 2.6;
    g.stroke();
    g.strokeStyle = p.light;
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(0, -9, 8.3, 2.6, 4.6);
    g.stroke();
    g.restore();
  },
  red: () => {
    const p = PIECE.red,
      pts: number[][] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU - Math.PI / 2,
        r = i % 2 ? 13 : 21;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    poly(pts);
    paint(p.fill, 2.6);
    oval(0, 0, 10, 10, p.light, false);
    oval(0, 0, 6, 6, "#fff3c4", false);
  },
  green: () => {
    const g = pen.g,
      p = PIECE.green;
    rr(-17, -17, 34, 34, 6);
    paint(p.fill, 2.6);
    g.save();
    g.clip();
    g.fillStyle = p.dark;
    g.globalAlpha = 0.55;
    g.fillRect(-17, 12, 34, 6);
    g.globalAlpha = 1;
    g.strokeStyle = p.dark;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-17, -5);
    g.lineTo(17, -5);
    g.moveTo(-17, 6);
    g.lineTo(17, 6);
    g.moveTo(-3, -17);
    g.lineTo(-3, -5);
    g.moveTo(7, -5);
    g.lineTo(7, 6);
    g.moveTo(-7, -5);
    g.lineTo(-7, 6);
    g.moveTo(1, 6);
    g.lineTo(1, 17);
    g.stroke();
    g.restore();
    shine(-10, -11.5, 4.5, 1.8, 0);
  },
  purple: () => {
    const p = PIECE.purple;
    poly([
      [0, -20],
      [18, 0],
      [8.5, 0],
      [8.5, 6],
      [-8.5, 6],
      [-8.5, 0],
      [-18, 0],
    ]);
    paint(p.fill, 2.6);
    rr(-8.5, 10.5, 17, 8, 2);
    paint(p.fill, 2.6);
    const g = pen.g;
    g.strokeStyle = p.light;
    g.lineWidth = 2.8;
    g.beginPath();
    g.moveTo(-10, -5);
    g.lineTo(-1, -14.5);
    g.stroke();
  },
};
/** His things: 0 the crown, 1 a slipper, 2 the bear. */
const things: (() => void)[] = [
  () => crown(-1, 9, 1.12),
  () => {
    const g = pen.g;
    g.beginPath();
    g.moveTo(-18, 4);
    g.quadraticCurveTo(-19, 13, -11, 13);
    g.lineTo(13, 13);
    g.quadraticCurveTo(20, 13, 19, 5);
    g.quadraticCurveTo(17, -5, 5, -6);
    g.quadraticCurveTo(0, 3, -18, 4);
    g.closePath();
    paint("#e0435f", 2.4);
    g.beginPath();
    g.moveTo(-18, 9);
    g.lineTo(18.5, 9);
    g.strokeStyle = "#fff3d6";
    g.lineWidth = 3;
    g.stroke();
    oval(9, -7, 6.5, 6, "#fff3d6");
  },
  () => {
    const g = pen.g;
    for (const q of [-1, 1]) {
      oval(q * 10, -11, 5, 5, "#b9763a");
      oval(q * 10, 12, 5.5, 5, "#b9763a");
    }
    oval(0, 8, 10.5, 9.5, "#b9763a");
    oval(0, -5, 12.5, 11, "#c98747");
    oval(0, 0, 5.6, 4.4, "#f3d6a6", false);
    oval(0, -2, 2.2, 1.6, C.ink, false);
    for (const q of [-1, 1]) oval(q * 5, -7, 1.7, 2, C.ink, false);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-2.5, 2);
    g.quadraticCurveTo(0, 4, 2.5, 2);
    g.stroke();
  },
];
export const thing = (x: number, y: number, k: number, look: number) => at(x, y, k, things[look] ?? things[0]);
const bomb = () => {
  const g = pen.g,
    t = pen.time * 9;
  g.strokeStyle = C.ink;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(6, -9);
  g.quadraticCurveTo(9, -19, 16, -15);
  g.stroke();
  g.strokeStyle = "#e9c98a";
  g.lineWidth = 2.8;
  g.stroke();
  oval(-2, 3, 14.5, 14.5, "#2b2838");
  at(6, -8, 1, () => {
    g.rotate(0.6);
    rr(-5, -3, 10, 6, 2);
    paint("#6d6880", 2);
  });
  g.fillStyle = "rgba(255,255,255,.75)";
  g.beginPath();
  g.ellipse(-7, -3, 4, 2.6, -0.7, 0, TAU);
  g.fill();
  for (const [c, q] of [
    ["#ff7a1c", 7],
    ["#ffe27a", 4],
  ] as [string, number][]) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + t * 0.1,
        l = i % 2 ? q * 0.45 : q * (1 + Math.sin(t + i) * 0.15);
      g.lineTo(16 + Math.cos(a) * l, -15 + Math.sin(a) * l);
    }
    g.fill();
  }
};
export const piece = (
  x: number,
  y: number,
  k: number,
  c: Colour | null,
  kind: Kind = "plain",
  ice = false,
  turn = 0,
  look = 0,
) =>
  at(x, y, k, () => {
    const g = pen.g;
    if (turn) g.rotate(turn);
    if (kind === "thing") {
      rr(-20.5, -20.5, 41, 41, 9);
      paint("#fff6df", 2.4);
      at(0, 1, 0.98, things[look] ?? things[0]);
    } else if (kind === "bomb") {
      rr(-20.5, -20.5, 41, 41, 9);
      paint("#ff9b8a", 2.4);
      bomb();
    } else if (kind === "stone") {
      poly([
        [-15, 15],
        [-19, 2],
        [-11, -14],
        [3, -18],
        [16, -9],
        [19, 6],
        [13, 16],
      ]);
      paint("#8d879c", 2.6);
      poly([
        [-11, -14],
        [3, -18],
        [16, -9],
        [4, -5],
        [-7, -3],
      ]);
      g.fillStyle = "#b9b4c6";
      g.fill();
      g.strokeStyle = "#5c566c";
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(4, -5);
      g.lineTo(-1, 4);
      g.lineTo(5, 9);
      g.stroke();
    } else if (kind === "jester") {
      const b = Math.sin(pen.time * 5) * 1.5;
      for (const [s, col] of [
        [-1, "#f4472f"],
        [1, "#2f9dff"],
      ] as [number, string][]) {
        g.beginPath();
        g.moveTo(s * 1, 9);
        g.quadraticCurveTo(s * 3, -10, s * 13, -11);
        g.quadraticCurveTo(s * 21, -9, s * 19, 1 + b);
        g.quadraticCurveTo(s * 13, 0, s * 13, 9);
        g.closePath();
        paint(col, 2.6);
        oval(s * 19, 3 + b, 3.6, 3.6, C.gold);
      }
      g.beginPath();
      g.moveTo(-8, 9);
      g.quadraticCurveTo(-7, -8, 0, -17);
      g.quadraticCurveTo(7, -8, 8, 9);
      g.closePath();
      paint("#4cc04a", 2.6);
      oval(0, -17, 3.6, 3.6, C.gold);
      rr(-15, 7, 30, 9, 4);
      paint(C.gold, 2.6);
      for (const q of [-8, 0, 8]) oval(q, 11.5, 1.8, 1.8, C.ink, false);
    } else if (kind === "barrel") {
      const p = PIECE[c!];
      g.beginPath();
      g.moveTo(-13, -19);
      g.quadraticCurveTo(-21, 0, -13, 19);
      g.lineTo(13, 19);
      g.quadraticCurveTo(21, 0, 13, -19);
      g.closePath();
      paint(C.wood, 2.6);
      g.save();
      g.clip();
      g.strokeStyle = C.woodD;
      g.lineWidth = 1.8;
      g.beginPath();
      for (const q of [-9, 0, 9]) {
        g.moveTo(q, -20);
        g.lineTo(q * 1.25, 0);
        g.lineTo(q, 20);
      }
      g.stroke();
      g.fillStyle = p.fill;
      g.fillRect(-22, -16.5, 44, 5);
      g.fillRect(-22, 11.5, 44, 5);
      g.restore();
      const glow = 0.5 + Math.sin(pen.time * 5) * 0.5;
      oval(0, 0, 12.5, 12.5, `rgba(255,250,225,${0.86 + glow * 0.14})`);
      g.save();
      g.scale(0.5, 0.5);
      shapes[c!]();
      g.restore();
    } else if (c) shapes[c]();
    if (ice) {
      rr(-20, -20, 40, 40, 6);
      g.fillStyle = "rgba(190,238,255,.4)";
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 2.4;
      g.stroke();
      g.beginPath();
      g.moveTo(-14, -4);
      g.lineTo(-3, -15);
      g.moveTo(-14, 5);
      g.lineTo(6, -15);
      g.moveTo(6, 15);
      g.lineTo(15, 5);
      g.stroke();
    }
  });

/* ---------- the king: nightshirt, slippers, ginger beard, a crown too big for him ---------- */
export const TALL = 66;
const eyes = (x: number, y: number, gap: number, mood: Mood, look: number) => {
  const g = pen.g;
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    if (mood === "ko") {
      g.beginPath();
      g.moveTo(ex - 3, y - 3);
      g.lineTo(ex + 3, y + 3);
      g.moveTo(ex + 3, y - 3);
      g.lineTo(ex - 3, y + 3);
      g.stroke();
      continue;
    }
    if (mood === "happy") {
      g.beginPath();
      g.arc(ex, y + 1, 3.4, Math.PI, 0);
      g.stroke();
      continue;
    }
    const big = mood === "scared" ? 1.25 : 1;
    oval(ex, y, 3.7 * big, 4.5 * big, "#fff", false);
    if (pen.time % 3.4 < 0.12) {
      g.fillStyle = C.ink;
      g.fillRect(ex - 3.5, y - 0.8, 7, 1.8);
    } else oval(ex + look * 1.5, y + 0.4, mood === "scared" ? 1.4 : 2, mood === "scared" ? 1.7 : 2.5, C.ink, false);
  }
};
export interface Look {
  mood?: Mood;
  face?: number;
  walk?: boolean;
  look?: number;
  soot?: boolean;
  cold?: number;
  shake?: number;
  tilt?: number;
  bare?: boolean;
}
export const king = (
  x: number,
  y: number,
  k: number,
  { mood = "", face = 1, walk = false, look = 0, soot = false, cold = 0, shake = 0, tilt = 0, bare = false }: Look,
) =>
  at(x + Math.sin(pen.time * 55) * shake, y, k, () => {
    const g = pen.g,
      st = walk ? Math.sin(pen.time * 16) : 0,
      fear = mood === "scared" ? Math.sin(pen.time * 13) * 1.2 : 0;
    if (mood === "happy" && !walk) g.translate(0, -Math.abs(Math.sin(pen.time * 8)) * 7);
    if (tilt) {
      g.translate(0, -22);
      g.rotate(tilt);
      g.translate(0, 22);
    }
    const mix = (a: string) => (soot ? "#3d3547" : a),
      shirt = mix("#fdf3dc"),
      skin = mix(cold > 0.55 ? "#b9d6f2" : cold > 0.3 ? "#e3d6d2" : C.skin),
      beard = mix("#e8752a");
    for (const s of [-1, 1]) oval(s * 7 + st * s * 5, -3, 7, 3.8, mix("#2f9e6e"));
    g.beginPath();
    g.moveTo(-12, -30);
    g.quadraticCurveTo(-20, -14, -17 + st, -4);
    g.quadraticCurveTo(0, -1, 17 + st, -4);
    g.quadraticCurveTo(20, -14, 12, -30);
    g.closePath();
    paint(shirt, 2.2);
    g.save();
    g.clip();
    g.strokeStyle = mix("#e58aa0");
    g.lineWidth = 2.4;
    g.beginPath();
    for (const q of [-13, -6.5, 0, 6.5, 13]) {
      g.moveTo(q * 0.7, -32);
      g.lineTo(q * 1.15, 0);
    }
    g.stroke();
    g.restore();
    /* arms: up when he panics or cheers */
    const up = mood === "scared" || mood === "happy";
    for (const s of [-1, 1]) {
      const hx = s * (up ? 21 : 18),
        hy = up ? -45 + fear * s : -15 - st * s * 2;
      for (const [w, c] of [
        [9.5, C.ink],
        [5.5, shirt],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(s * 11, -26);
        g.quadraticCurveTo(s * 20, -28, hx, hy);
        g.stroke();
      }
      oval(hx, hy, 4, 4, skin);
    }
    g.translate(0, Math.abs(st) - (mood === "scared" ? Math.abs(fear) * 0.5 : 0));
    oval(0, -39, 14, 12.5, skin, true);
    g.beginPath();
    g.moveTo(-14, -39);
    g.quadraticCurveTo(-17, -24, -7, -21);
    g.quadraticCurveTo(-4, -17, 0, -16);
    g.quadraticCurveTo(4, -17, 7, -21);
    g.quadraticCurveTo(17, -24, 14, -39);
    g.quadraticCurveTo(9, -33, 0, -34);
    g.quadraticCurveTo(-9, -33, -14, -39);
    g.closePath();
    paint(beard);
    if (mood === "scared" || mood === "ko") oval(0, -27, 4, 4.5 + Math.abs(fear), "#5a1020");
    else {
      g.beginPath();
      g.arc(0, -29, 4.5, 0, Math.PI);
      g.closePath();
      paint("#a3243b", 1.8);
    }
    oval(face * 1.5, -35, 3.8, 3, soot ? "#51475c" : cold > 0.3 ? "#7aa7e0" : "#f79a7c");
    eyes(face * 1.5, -42, 5.2, mood, look || face * 0.6);
    g.strokeStyle = beard;
    g.lineWidth = 2.6;
    g.beginPath();
    for (const s of [-1, 1]) {
      const d = mood === "scared" ? -1.5 : 1;
      g.moveTo(face * 1.5 + s * 2.5, -48.5 - d * 0.5 + (mood === "scared" ? -1.5 : 0));
      g.lineTo(face * 1.5 + s * 9, -48.5 + d);
    }
    g.stroke();
    if (!bare) crown(1.5, -48 + Math.sin(pen.time * 13) * (mood === "scared" ? 0.8 : 0), 1, soot);
  });
export const crown = (x: number, y: number, k: number, soot = false) =>
  at(x, y, k, () => {
    pen.g.rotate(0.08);
    poly([
      [-13, 0],
      [-16, -15],
      [-7.5, -8],
      [0, -19],
      [7.5, -8],
      [16, -15],
      [13, 0],
    ]);
    paint(soot ? "#6b5a3a" : C.gold, 2.2);
    for (const [q, r] of [
      [-16, -15],
      [0, -19],
      [16, -15],
    ])
      oval(q, r, 2.4, 2.4, soot ? "#4a4152" : "#ef3e4a", true);
  });

/* ---------- things in the room ---------- */
/** Tongues of fire, each with its foot at (x, y). All the red goes down first, so the bright middles stay visible. */
export const flames = (all: { x: number; y: number; h: number; seed: number }[]) => {
  const g = pen.g;
  for (const [c, k] of [
    ["#d92b1c", 1],
    ["#ff7a1c", 0.74],
    ["#ffd23c", 0.44],
  ] as [string, number][])
    for (const { x, y, h, seed } of all) {
      const t = pen.time * 5 + seed * 7,
        w = h * 0.34 * k,
        hh = h * k * (1 + Math.sin(t) * 0.08),
        lean = Math.sin(t * 0.8) * h * 0.1;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - w, y);
      g.bezierCurveTo(x - w * 1.4, y - hh * 0.45, x - w * 0.2 + lean, y - hh * 0.6, x + lean * 1.3, y - hh);
      g.bezierCurveTo(x + w * 0.3 + lean, y - hh * 0.6, x + w * 1.5, y - hh * 0.4, x + w, y);
      g.closePath();
      g.fill();
    }
};
export const padlock = (x: number, y: number, k: number, open = 0) =>
  at(x, y, k, () => {
    const g = pen.g;
    g.save();
    g.translate(0, -open * 6);
    for (const [w, c] of [
      [6.5, C.ink],
      [2.8, C.steel],
    ] as [number, string][]) {
      g.beginPath();
      g.moveTo(-5.5, 0);
      g.lineTo(-5.5, -5);
      g.arc(0, -5, 5.5, Math.PI, 0);
      g.lineTo(5.5, 0);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    g.restore();
    rr(-10, -2, 20, 15, 4);
    paint(C.gold, 2.2);
    oval(0, 4, 2.2, 2.2, C.ink, false);
    g.fillStyle = C.ink;
    g.fillRect(-1, 4, 2, 5);
  });
export const spikes = (y: number, from: number, to: number, size: number) => {
  const g = pen.g;
  for (let x = from; x < to; x += size) {
    poly([
      [x + 1, y],
      [x + size - 1, y],
      [x + size / 2, y + size * 1.15],
    ]);
    paint(C.steelD, 2);
    poly([
      [x + size * 0.2, y + 1],
      [x + size * 0.45, y + 1],
      [x + size / 2, y + size * 0.95],
    ]);
    g.fillStyle = C.steel;
    g.fill();
  }
};
export const drop = (x: number, y: number, k: number) => {
  const g = pen.g;
  g.fillStyle = "#aee6ff";
  g.beginPath();
  g.moveTo(x, y - 5 * k);
  g.quadraticCurveTo(x + 4 * k, y + k, x, y + 2 * k);
  g.quadraticCurveTo(x - 4 * k, y + k, x, y - 5 * k);
  g.fill();
};

/** An eye as the dragon has it: shut, or open and looking left. */
export const eye = (x: number, y: number, k: number, open: boolean) =>
  at(x, y, k, () => {
    const g = pen.g;
    if (open) {
      oval(0, 0, 7, 6, "#ffe14d");
      oval(-1.5, 0, 1.7, 4.6, C.ink, false);
    } else {
      g.strokeStyle = C.ink;
      g.lineWidth = 2.6;
      g.beginPath();
      g.arc(0, -2.5, 6, 0.25, Math.PI - 0.25);
      g.stroke();
    }
  });
/** The dragon by the door, about 80 wide, head to the left. stirred: 0 fast asleep, 1 one eye, 2 both eyes, 3 awake. */
export const dragon = (x: number, y: number, k: number, stirred: number) =>
  at(x, y, k, () => {
    const g = pen.g,
      skin = "#27a596",
      dark = "#17766c",
      belly = "#d7f2c4",
      breath = Math.sin(pen.time * (stirred ? 3.4 : 1.7)) * (stirred > 2 ? 0 : 1.4),
      up = [0, 1, 9, 30][Math.min(3, stirred)];
    /* the back with its plates, then the body and the folded wing */
    for (let i = 0; i < 6; i++) {
      const a = -2.7 + i * 0.42,
        px = 10 + Math.cos(a) * 27,
        py = -12 + Math.sin(a) * (17 + breath);
      poly([
        [px - 5, py + 4],
        [px + Math.cos(a) * 9, py + Math.sin(a) * 9],
        [px + 5, py + 4],
      ]);
      paint("#ff9d3c", 2);
    }
    oval(10, -12, 28, 14 + breath, skin);
    g.beginPath();
    g.moveTo(2, -20 - breath);
    g.quadraticCurveTo(22, -40 - breath, 36, -16);
    g.quadraticCurveTo(28, -18, 24, -10);
    g.quadraticCurveTo(18, -17, 13, -9);
    g.quadraticCurveTo(9, -17, 2, -20 - breath);
    g.closePath();
    paint(dark, 2.2);
    /* the tail comes round to the front */
    for (const [w, c] of [
      [11, C.ink],
      [7, skin],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(36, -8);
      g.quadraticCurveTo(44, -1, 24, -4);
      g.lineTo(4, -4);
      g.stroke();
    }
    poly([
      [8, -10],
      [-5, -4],
      [8, 1],
    ]);
    paint("#ff9d3c", 2);
    /* neck and head: they come up as he wakes */
    if (up > 2)
      for (const [w, c] of [
        [17, C.ink],
        [12.5, skin],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(-6, -11);
        g.quadraticCurveTo(-12, -14 - up * 0.6, -18, -12 - up);
        g.stroke();
      }
    g.translate(-20, -9 - up + breath * 0.3);
    for (const q of [2, 9]) {
      poly([
        [q - 3, -7],
        [q + 4, -17],
        [q + 4, -6],
      ]);
      paint(belly, 2);
    }
    if (stirred > 2) {
      poly([
        [-4, 4],
        [-19, 10],
        [-6, 12],
        [8, 8],
      ]);
      paint(belly, 2);
    }
    rr(-20, -9, 33, 17, 8);
    paint(skin, 2.2);
    oval(-15, -4, 1.6, 1.6, C.ink, false);
    if (stirred > 1) eye(-7, -5, 0.62, true);
    eye(3, -4, 0.8, stirred > 0);
    if (stirred < 2)
      for (let i = 0; i < 3; i++) {
        const t = (pen.time * 0.35 + i / 3) % 1;
        g.globalAlpha = Math.min(1, (1 - t) * 2);
        figure("z", -14 - t * 8 + Math.sin(t * 9) * 3, -14 - t * 30, 9 + t * 8, "#fff");
        g.globalAlpha = 1;
      }
  });
/** The front of the tub he sits in; the king is drawn before it. The water he floats on is at y. */
export const tub = (x: number, y: number, k: number) =>
  at(x, y, k, () => {
    const g = pen.g;
    g.beginPath();
    g.moveTo(-27, -19);
    g.quadraticCurveTo(-24, 5, -14, 6);
    g.lineTo(14, 6);
    g.quadraticCurveTo(24, 5, 27, -19);
    g.closePath();
    paint(C.wood, 2.4);
    g.save();
    g.clip();
    g.strokeStyle = C.woodD;
    g.lineWidth = 1.8;
    g.beginPath();
    for (const q of [-16, -5, 5, 16]) {
      g.moveTo(q * 1.1, -20);
      g.lineTo(q * 0.8, 8);
    }
    g.stroke();
    g.fillStyle = C.steelD;
    g.fillRect(-30, -12, 60, 3.6);
    g.fillRect(-30, -2, 60, 3.6);
    g.restore();
    rr(-30, -23, 60, 6, 3);
    paint("#c98d50", 2.2);
  });
/** The key in its block of ice, foot at (x, y). part: how much has thawed. */
export const iceKey = (x: number, y: number, k: number, part = 0) =>
  at(x, y, k, () => {
    const g = pen.g,
      h = 40 - part * 16,
      w = 17 - part * 4;
    at(0, -17, 0.62, () => shapes.yellow());
    poly([
      [-w - 2, 0],
      [-w + 1, -h * 0.55],
      [-w * 0.55, -h],
      [w * 0.5, -h - 2],
      [w, -h * 0.5],
      [w + 2, 0],
    ]);
    g.fillStyle = "rgba(170,228,255,.62)";
    g.fill();
    g.strokeStyle = "#fff";
    g.lineWidth = 2.6;
    g.stroke();
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-w * 0.6, -h * 0.35);
    g.lineTo(-w * 0.2, -h * 0.75);
    g.stroke();
  });

const HAND = new Path2D(
  "M24 6q7-3 9 5l5 20q6-4 9 2 6-4 9 3 6-2 8 5l3 14q2 13-11 17l-9 2q-9 1-15-7L18 49q-3-7 5-7l6 3L20 14q-1-6 4-8z",
);
/** The pointing hand from the ads, fingertip at (x, y). */
export const hand = (x: number, y: number, k: number, press: number) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(k * (1 - press * 0.1), k * (1 - press * 0.1));
  g.translate(-22, -5);
  g.fillStyle = "#fff";
  g.fill(HAND);
  g.strokeStyle = C.ink;
  g.lineWidth = 3.5;
  g.lineJoin = "round";
  g.stroke(HAND);
  g.restore();
};
