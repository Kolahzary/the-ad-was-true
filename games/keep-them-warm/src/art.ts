// Everything that is drawn, in code, on a canvas. A room is 340 wide and 135 high. Nothing here knows the rules.
import type { Item, Neighbour } from "./rules";
type G = CanvasRenderingContext2D;
export const W = 340,
  H = 135,
  /** Walls. */
  A = 26,
  B = 314,
  ROOF = 74;
/** Where things are in a room, from the left. */
export const AT = { left: 61, hatch: 101, people: 146, roof: 192, axe: 190, cat: 191, stove: 227, right: 279 } as const;
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  red: "#ff5c49",
  ice: "#8fe0ff",
  wood: "#c98d52",
  woodD: "#9c6535",
  woodL: "#e2ad70",
  iron: "#4c4a68",
  ironL: "#6d6b90",
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const spot = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 3) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const done = (g: G, fill: string | CanvasGradient, w = 2.4) => {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.stroke();
};
export const line = (g: G, p: number[], c: string = C.ink, w = 2.4) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.stroke();
};
const limb = (g: G, p: number[], c: string, w = 6) => {
  line(g, p, C.ink, w + 4);
  line(g, p, c, w);
};
const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
export const words = (g: G, t: string, x: number, y: number, size: number, fill = "#fff", edge = 4) => {
  g.font = `800 ${size}px 'Baloo 2'`;
  g.textAlign = "center";
  g.lineJoin = "round";
  if (edge) {
    g.strokeStyle = C.ink;
    g.lineWidth = edge;
    g.strokeText(t, x, y);
  }
  g.fillStyle = fill;
  g.fillText(t, x, y);
};

/* ---------- things: about 40 big, the middle at x, y ---------- */
const board = (g: G, w: number, h: number) => {
  box(g, -w / 2, -h / 2, w, h, 2.5);
  done(g, C.wood);
  line(g, [-w / 2 + 6, -h * 0.12, w * 0.12, -h * 0.12], C.woodD, 1.4);
  line(g, [-w * 0.1, h * 0.2, w / 2 - 7, h * 0.2], C.woodD, 1.4);
};
export const thing = (g: G, i: Item, x: number, y: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (i === "plank") {
    g.rotate(-0.5);
    board(g, 42, 12);
    g.fillStyle = C.ink;
    for (const s of [-1, 1]) {
      oval(g, s * 16.5, 0, 1.3);
      g.fill();
    }
  }
  if (i === "log") {
    g.rotate(-0.35);
    box(g, -19, -8, 36, 16, 8);
    done(g, "#a8683a");
    line(g, [-10, -3, 2, -3], "#7f4a25", 1.6);
    line(g, [-4, 3, 7, 3], "#7f4a25", 1.6);
    oval(g, 14.5, 0, 6, 8);
    done(g, "#f0c98f", 2.2);
    oval(g, 14.5, 0, 2.6, 3.7);
    g.strokeStyle = "#b97f45";
    g.lineWidth = 1.4;
    g.stroke();
  }
  if (i === "chair") {
    limb(g, [-10, 18, -10, -18], C.woodL, 3.6);
    limb(g, [10, 18, 10, 2], C.woodL, 3.6);
    box(g, -13, -1, 26, 6, 2);
    done(g, C.wood);
    box(g, -13, -19, 7, 15, 3);
    done(g, C.wood);
  }
  if (i === "table") {
    limb(g, [-15, 16, -15, -4], C.woodL, 4);
    limb(g, [15, 16, 15, -4], C.woodL, 4);
    box(g, -22, -12, 44, 9, 3);
    done(g, C.wood);
    line(g, [-15, -8, 4, -8], C.woodD, 1.4);
  }
  if (i === "blanket") {
    box(g, -17, -13, 34, 26, 5);
    done(g, "#e4574f");
    g.save();
    g.clip();
    g.fillStyle = "#ffd98a";
    g.fillRect(-20, -5, 40, 4);
    g.fillRect(-20, 5, 40, 4);
    g.fillStyle = "rgba(35,18,59,.2)";
    g.fillRect(-20, -14, 7, 30);
    g.restore();
    line(g, [-12, 13, -12, 17], C.ink, 2);
    for (const q of [-6, 0, 6, 12]) line(g, [q, 13, q, 17], C.ink, 2);
  }
  if (i === "pot" || i === "tea") {
    box(g, -14, -7, 28, 19, [3, 3, 9, 9]);
    done(g, "#5aa0d8");
    line(g, [-9, -1, -9, 5], "#a6d5f5", 2.6);
    line(g, [-14, -2, -19, -2, -19, 3], C.ink, 2.6);
    line(g, [14, -2, 19, -2, 19, 3], C.ink, 2.6);
    oval(g, 0, -7, 14.5, 4);
    done(g, i === "tea" ? "#eef9ff" : "#2b4766", 2.2);
    if (i === "tea") {
      oval(g, -4, -11, 6.5, 5);
      done(g, "#fff", 2);
      oval(g, 5, -10, 5.5, 4);
      done(g, "#fff", 2);
    }
  }
  if (i === "match") {
    /* a box that is half open, and one of them burning */
    g.save();
    g.translate(-3, 7);
    g.rotate(-0.12);
    box(g, 0, -7, 20, 14, 2);
    done(g, "#efe3c8");
    for (const q of [-3, 0.5, 4]) line(g, [6, q, 17, q], "#d8a865", 2);
    box(g, -17, -8.5, 25, 17, 2.5);
    done(g, "#3f77c9");
    box(g, -13, -4.5, 17, 9, 2);
    g.fillStyle = "#ffe9b0";
    g.fill();
    g.restore();
    line(g, [-9, 1, 6, -10], C.ink, 5.4);
    line(g, [-9, 1, 6, -10], "#f0cf96", 2.6);
    g.beginPath();
    g.moveTo(5, -8);
    g.quadraticCurveTo(0, -14, 8, -23);
    g.quadraticCurveTo(10, -17, 14, -15);
    g.quadraticCurveTo(15, -7, 9, -6);
    g.closePath();
    done(g, "#ff8a2e", 2);
    oval(g, 9, -10.5, 2.6, 3.2);
    g.fillStyle = "#ffe58a";
    g.fill();
  }
  g.restore();
};

/* ---------- the house ---------- */
export interface Paper {
  wall: string;
  pattern: string;
  low: string;
  floor: string;
}
/** What never moves in a room: wallpaper, floor, the walls at both sides. The top is y. */
export const room = (g: G, y: number, p: Paper, top: boolean, seed: number, axe?: boolean) => {
  g.save();
  if (top) poly(g, [A, y + H, A, y, W / 2, y - ROOF, B, y, B, y + H]);
  else {
    g.beginPath();
    g.rect(A, y, B - A, H);
  }
  g.fillStyle = p.wall;
  g.fill();
  g.clip();
  g.fillStyle = p.pattern;
  for (let x = A + 6; x < B; x += 18) g.fillRect(x, y - ROOF, 7, H + ROOF);
  g.fillStyle = p.low;
  g.fillRect(A, y + H - 40, B - A, 40);
  g.fillStyle = "rgba(255,255,255,.18)";
  g.fillRect(A, y + H - 40, B - A, 3);
  g.fillStyle = "rgba(35,18,59,.16)";
  for (let x = A + 20; x < B; x += 24) g.fillRect(x, y + H - 36, 2, 28);
  g.fillStyle = p.floor;
  g.fillRect(A, y + H - 9, B - A, 9);
  if (top) {
    /* beams under the roof */
    line(g, [A, y, W / 2, y - ROOF, B, y], "rgba(35,18,59,.22)", 14);
  }
  g.restore();
  /* a picture on the wall, where nothing else hangs */
  const px = AT.people - 2;
  if (!top && !axe) {
    box(g, px + 24, y + 44, 20, 16, 2);
    done(g, seed % 2 ? "#ffe2a0" : "#bfe3d0", 2);
  }
};
export const shell = (g: G, y: number, rooms: number) => {
  const low = y + H * rooms;
  /* walls and floors, cut open */
  g.fillStyle = C.ink;
  g.fillRect(A - 10, y - 2, 11, low - y + 4);
  g.fillRect(B - 1, y - 2, 11, low - y + 4);
  g.fillStyle = C.woodL;
  g.fillRect(A - 7.5, y, 6, low - y);
  g.fillRect(B + 1.5, y, 6, low - y);
  for (let i = 1; i <= rooms; i++) {
    const f = y + H * i;
    g.fillStyle = C.ink;
    g.fillRect(A - 10, f - 4, B - A + 20, 9);
    g.fillStyle = C.wood;
    g.fillRect(A - 7.5, f - 1.6, B - A + 15, 4.2);
  }
};
export const roof = (g: G, y: number, hole: boolean) => {
  const M = W / 2,
    at = (x: number) => y - ROOF * (1 - Math.abs(x - M) / (M - A)),
    side = (from: number, to: number) => {
      const a = at(from),
        b = at(to);
      poly(g, [from, a - 15, to, b - 15, to, b, from, a]);
      done(g, "#8d5a4a");
      poly(g, [from, a - 21, to, b - 21, to, b - 11, from, a - 11]);
      done(g, "#f4f9ff");
    };
  side(6, M);
  if (hole) {
    side(M, 178);
    side(214, W - 6);
    for (const [x, d] of [
      [178, 1],
      [214, -1],
    ])
      line(g, [x, at(x) - 13, x + d * 6, at(x) - 9, x + d * 2, at(x) - 5, x + d * 7, at(x) - 1], C.ink, 3);
  } else side(M, W - 6);
  /* the ridge */
  oval(g, M, y - ROOF - 19, 9, 5.5);
  done(g, "#fff");
};
/** The inside of a room, to paint into. */
export const inner = (g: G, y: number, top: boolean) => {
  if (top) poly(g, [A + 1, y + H - 5, A + 1, y, W / 2, y - ROOF, B - 1, y, B - 1, y + H - 5]);
  else {
    g.beginPath();
    g.rect(A + 1, y + 5, B - A - 2, H - 10);
  }
};
/** The chimney goes behind the roof. */
export const chimney = (g: G, y: number) => {
  box(g, 244, y - ROOF - 10, 22, 50, 2);
  done(g, "#a8564e");
  box(g, 240, y - ROOF - 16, 30, 9, 2);
  done(g, "#f4f9ff");
};
export const roofAt = (y: number) => y - ROOF * (1 - (AT.roof + 4 - W / 2) / (W / 2 - A));
export const roofCover = (g: G, y: number, i: Item) => {
  const Y = roofAt(y);
  g.save();
  g.translate(196, Y - 5);
  g.rotate(Math.atan2(ROOF, W / 2 - A));
  if (i === "plank")
    for (const [a, b] of [
      [0, -5],
      [2, 5],
    ]) {
      g.save();
      g.translate(a, b);
      board(g, 54, 11);
      g.restore();
    }
  if (i === "blanket") {
    g.beginPath();
    g.moveTo(-25, -7);
    g.lineTo(25, -7);
    g.quadraticCurveTo(12, 20, 0, 19);
    g.quadraticCurveTo(-14, 18, -25, -7);
    done(g, "#e4574f");
    line(g, [-15, 3, 0, 9, 14, 3], "#ffd98a", 3);
  }
  g.restore();
};
/** A broken window. Its middle is x, the room starts at y. */
export const windowHole = (g: G, x: number, y: number, on?: Item) => {
  const t = y + 28;
  box(g, x - 25, t - 4, 50, 58, 3);
  done(g, C.woodL);
  g.fillStyle = "#1a2c5c";
  g.fillRect(x - 20, t + 1, 40, 48);
  g.fillStyle = "#bfe9ff";
  poly(g, [x - 20, t + 1, x - 4, t + 1, x - 12, t + 12, x - 14, t + 24, x - 20, t + 28]);
  g.fill();
  poly(g, [x + 20, t + 49, x + 20, t + 26, x + 12, t + 36, x + 4, t + 38, x - 1, t + 49]);
  g.fill();
  poly(g, [x + 20, t + 1, x + 20, t + 12, x + 11, t + 1]);
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.strokeRect(x - 20, t + 1, 40, 48);
  if (on) cover(g, x, t + 25, 50, on);
};
const cover = (g: G, x: number, y: number, h: number, on: Item) => {
  g.save();
  g.translate(x, y);
  if (on === "plank")
    for (const [b, r] of [
      [-0.32, 0.06],
      [0, -0.05],
      [0.32, 0.04],
    ]) {
      g.save();
      g.translate(0, b * h);
      g.rotate(r);
      board(g, 56, h * 0.27);
      g.fillStyle = C.ink;
      for (const s of [-1, 1]) {
        oval(g, s * 23, 0, 1.5);
        g.fill();
      }
      g.restore();
    }
  if (on === "blanket") {
    g.beginPath();
    g.moveTo(-28, -h / 2 - 5);
    g.lineTo(28, -h / 2 - 5);
    g.quadraticCurveTo(24, 0, 28, h / 2 + 4);
    g.quadraticCurveTo(14, h / 2 - 1, 0, h / 2 + 5);
    g.quadraticCurveTo(-14, h / 2 + 9, -27, h / 2 + 2);
    g.quadraticCurveTo(-23, 0, -28, -h / 2 - 5);
    done(g, "#e4574f");
    for (const q of [-0.18, 0.22]) line(g, [-22, q * h, 0, q * h + 3, 22, q * h], "#ffd98a", 4);
    for (const s of [-1, 1]) {
      oval(g, s * 25, -h / 2 - 3, 2.6);
      done(g, C.gold, 1.6);
    }
  }
  if (on === "table") {
    /* put up on its side, the top against the hole */
    box(g, -28, -h / 2 - 3, 56, h + 5, 4);
    done(g, C.wood);
    line(g, [-20, -h * 0.25, 12, -h * 0.25], C.woodD, 1.6);
    line(g, [-10, h * 0.1, 21, h * 0.1], C.woodD, 1.6);
    for (const s of [-1, 1]) {
      box(g, s * 18 - 4, -h * 0.32, 8, h * 0.64, 2);
      done(g, C.woodL, 2);
    }
  }
  g.restore();
};
/** A door. The hinges are at the outer side. */
export const doorHole = (g: G, x: number, y: number, open: boolean, side: number, on?: Item, time = 0) => {
  const t = y + 40,
    h = H - 49;
  box(g, x - 25, t - 5, 50, h + 5, [4, 4, 0, 0]);
  done(g, C.woodL);
  g.fillStyle = open ? "#1a2c5c" : "#7b4a3b";
  g.fillRect(x - 19, t + 1, 38, h - 1);
  if (open) {
    const w = 11 + Math.sin(time * 7) * 1.6;
    poly(g, [x + side * 19, t + 1, x + side * (19 - w), t + 7, x + side * (19 - w), t + h - 3, x + side * 19, t + h]);
    done(g, "#a3614c", 2);
    g.fillStyle = "#eef7ff";
    oval(g, x, t + h, 17, 4);
    g.fill();
  } else {
    box(g, x - 19, t + 1, 38, h - 1, 1);
    done(g, "#a3614c", 2);
    for (const b of [8, 42]) {
      box(g, x - 12, t + b, 24, 26, 2);
      g.fillStyle = "#8a4d3d";
      g.fill();
    }
    oval(g, x - side * 14, t + 40, 2.6);
    done(g, C.gold, 1.6);
  }
  if (on === "chair") {
    g.save();
    g.translate(x - side * 6, y + H - 31);
    g.rotate(side * 0.28);
    thing(g, "chair", 0, 0, 1.15);
    g.restore();
  } else if (on === "log") {
    thing(g, "log", x - 4, y + H - 18, 1);
    thing(g, "log", x + 6, y + H - 26, 0.9);
  } else if (on) cover(g, x, t + h / 2 - 2, h - 8, on);
};
/** The pot stands right under the hole. */
export const POT = [AT.roof + 4, H - 19] as const;
export const pot = (g: G, y: number) => thing(g, "pot", POT[0], y + POT[1], 0.9);
/** The stove, with what still burns in it. */
export const stove = (g: G, y: number, lit: boolean, fuel: number, time: number, top: number) => {
  const x = AT.stove,
    f = y + H - 9;
  /* the pipe */
  g.fillStyle = C.ink;
  g.fillRect(x - 6, top, 13, f - 52 - top);
  g.fillStyle = C.ironL;
  g.fillRect(x - 3.6, top, 8, f - 52 - top);
  for (const s of [-1, 1]) limb(g, [x + s * 13, f - 6, x + s * 15, f - 1], C.iron, 4);
  box(g, x - 21, f - 50, 42, 45, 6);
  done(g, C.iron);
  box(g, x - 24, f - 55, 48, 8, 3);
  done(g, C.ironL);
  box(g, x - 14, f - 41, 28, 25, 4);
  done(g, lit ? "#ff7a2e" : "#1b1830", 2);
  if (fuel) {
    g.save();
    box(g, x - 14, f - 41, 28, 25, 4);
    g.clip();
    for (let i = 0; i < Math.min(3, fuel); i++) {
      box(g, x - 11 + i * 2, f - 21 - i * 5, 21, 5, 2);
      done(g, lit ? "#7c2f1d" : "#a8683a", 1.4);
    }
    if (lit)
      for (let i = 0; i < 4; i++) {
        const h = 12 + Math.sin(time * 11 + i * 1.9) * 4;
        for (const [c, k] of [
          ["#ffc928", 1],
          ["#fff2b0", 0.5],
        ] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(x - 13 + i * 7, f - 16);
          g.quadraticCurveTo(
            x - 13 + i * 7,
            f - 20 - h * k * 0.5,
            x - 9.5 + i * 7 + Math.sin(time * 6 + i) * 2,
            f - 18 - h * k,
          );
          g.quadraticCurveTo(x - 6 + i * 7, f - 20 - h * k * 0.5, x - 6 + i * 7, f - 16);
          g.fill();
        }
      }
    g.restore();
  }
  line(g, [x - 7, f - 10, x + 7, f - 10], C.ironL, 2.5);
};
/** The way up, or what covers it. y is the top of the lower room. */
export const hatch = (g: G, y: number, on?: Item) => {
  const x = AT.hatch;
  g.fillStyle = "#1c1238";
  g.fillRect(x - 15, y - 5, 30, 10);
  for (const s of [-1, 1]) limb(g, [x + s * 9, y - 9, x + s * 9, y + H - 11], C.woodL, 2.6);
  for (let i = 0; i < 6; i++) line(g, [x - 8, y + 14 + i * 19, x + 8, y + 14 + i * 19], C.woodD, 3.4);
  if (on === "plank") {
    g.save();
    g.translate(x, y + 5);
    board(g, 46, 11);
    g.restore();
  }
  if (on === "blanket") {
    g.beginPath();
    g.moveTo(x - 24, y - 1);
    g.lineTo(x + 24, y - 1);
    g.quadraticCurveTo(x + 13, y + 17, x, y + 16);
    g.quadraticCurveTo(x - 13, y + 17, x - 24, y - 1);
    done(g, "#e4574f");
    line(g, [x - 14, y + 7, x, y + 11, x + 14, y + 7], "#ffd98a", 3);
  }
};
export const axe = (g: G, y: number, swing = 0) => {
  g.save();
  g.translate(AT.axe, y + 66);
  g.rotate(-0.5 + swing);
  limb(g, [0, 18, 0, -15], C.woodL, 4);
  g.beginPath();
  g.moveTo(-3, -17);
  g.lineTo(9, -21);
  g.quadraticCurveTo(17, -11, 10, -1);
  g.lineTo(-3, -6);
  g.closePath();
  done(g, "#cfd8ee");
  g.restore();
};

/* ---------- the family: x is the middle, y the floor ---------- */
export type Feel = "warm" | "fine" | "cold" | "frozen";
const face = (g: G, y: number, feel: Feel, time: number, seed: number, wide = 5) => {
  const blink = (time * 0.9 + seed) % 3.4 < 0.12;
  if (feel === "warm")
    for (const s of [-1, 1]) line(g, [s * wide - 2.4, y + 1, s * wide, y - 1.6, s * wide + 2.4, y + 1], C.ink, 2);
  else if (blink) for (const s of [-1, 1]) line(g, [s * wide - 2.2, y, s * wide + 2.2, y], C.ink, 1.8);
  else
    for (const s of [-1, 1]) {
      if (feel !== "fine") {
        oval(g, s * wide, y, 3.4, 3.9);
        done(g, "#fff", 1.1);
      }
      g.fillStyle = C.ink;
      oval(g, s * wide, y, feel === "fine" ? 2 : 1.6, feel === "fine" ? 2.5 : 1.8);
      g.fill();
    }
  g.beginPath();
  if (feel === "warm") {
    g.arc(0, y + 5, 3.4, 0, Math.PI);
    g.closePath();
    done(g, "#a5333c", 1.6);
  } else if (feel === "fine") line(g, [-2.4, y + 7, 0, y + 8, 2.4, y + 7], C.ink, 1.8);
  else {
    /* chattering teeth */
    const q = Math.sin(time * 40 + seed) > 0 ? 1 : 0;
    box(g, -3.7, y + 5.8, 7.4, 3.4 + q, 1.6);
    done(g, "#fff", 1.4);
    line(g, [-3.2, y + 7.5 + q / 2, 3.2, y + 7.5 + q / 2], C.ink, 0.9);
  }
  g.fillStyle = feel === "warm" || feel === "fine" ? "rgba(240,90,90,.38)" : "rgba(60,130,255,.34)";
  for (const s of [-1, 1]) {
    oval(g, s * (wide + 0.9), y + 4.9, 1.9, 1.3);
    g.fill();
  }
};
const skinOf = (feel: Feel, a: string) => (feel === "frozen" ? "#a9d2f2" : feel === "cold" ? "#e3c3bd" : a);
const grandma = (g: G, feel: Feel, t: number) => {
  /* in her rocking chair */
  const rock = feel === "frozen" ? 0 : Math.sin(t * 1.7) * 0.04;
  g.rotate(rock);
  g.beginPath();
  g.arc(0, -26, 27, Math.PI * 0.26, Math.PI * 0.76);
  g.strokeStyle = C.ink;
  g.lineWidth = 6;
  g.stroke();
  g.strokeStyle = C.woodL;
  g.lineWidth = 2.6;
  g.stroke();
  box(g, -13.5, -42, 27, 36, 7);
  done(g, C.wood);
  box(g, -11, -26, 22, 22, 8);
  done(g, "#8a62b8");
  oval(g, 0, -10, 12.5, 7);
  done(g, "#6f4b9c");
  for (const s of [-1, 1]) limb(g, [s * 10, -22, s * 7, -12], "#a583d0", 4.5);
  oval(g, 0, -47, 5.5, 5);
  done(g, "#e8e6f2");
  oval(g, 0, -36, 11.5, 11);
  done(g, skinOf(feel, "#f3c19b"));
  g.beginPath();
  g.arc(0, -37, 11.8, Math.PI * 1.02, Math.PI * 1.98);
  g.quadraticCurveTo(0, -42, -11.8, -37);
  done(g, "#e8e6f2");
  face(g, -35, feel, t, 1);
  for (const s of [-1, 1]) {
    oval(g, s * 5, -35, 4.6);
    g.strokeStyle = "#b07a18";
    g.lineWidth = 1.4;
    g.stroke();
  }
};
const mum = (g: G, feel: Feel, t: number) => {
  for (const s of [-1, 1]) limb(g, [s * 4.5, -12, s * 4.5, -3], "#3d4a80", 5.5);
  box(g, -10, -30, 20, 21, 7);
  done(g, "#e98f3e");
  g.fillStyle = "#fff0c9";
  g.fillRect(-8.6, -20, 17.2, 3);
  const arms = feel === "warm" || feel === "fine";
  for (const s of [-1, 1])
    limb(g, arms ? [s * 9, -26, s * 12, -14] : [s * 9, -26, s * 11, -19, -s * 3, -18], "#e98f3e", 4.5);
  oval(g, 0, -40.6, 12.8, 12.2);
  done(g, "#7a3b2a", 2);
  oval(g, 0, -39.5, 10.6, 10.6);
  g.fillStyle = skinOf(feel, "#f3b58a");
  g.fill();
  g.beginPath();
  g.arc(0, -40.5, 11.2, Math.PI, 0);
  g.quadraticCurveTo(5, -47, 0, -43);
  g.quadraticCurveTo(-5, -47, -11.2, -40.5);
  g.fillStyle = "#7a3b2a";
  g.fill();
  face(g, -38, feel, t, 2);
};
const kid = (g: G, feel: Feel, t: number) => {
  const hop = feel === "warm" ? Math.abs(Math.sin(t * 5)) * 2.5 : 0;
  g.translate(0, -hop);
  for (const s of [-1, 1]) limb(g, [s * 3.6, -8, s * 3.6, -2.5], "#a34a5c", 4.5);
  box(g, -8, -20, 16, 14, 6);
  done(g, "#3aa79f");
  for (const s of [-1, 1])
    limb(
      g,
      feel === "warm"
        ? [s * 7, -17, s * 12, -22]
        : feel === "fine"
          ? [s * 7, -17, s * 9.5, -9]
          : [s * 7, -17, s * 9, -13, -s * 2, -12],
      "#3aa79f",
      3.8,
    );
  oval(g, 0, -30, 10.4, 10.2);
  done(g, skinOf(feel, "#f7c39c"));
  /* a woolly hat */
  g.beginPath();
  g.arc(0, -32.5, 10.8, Math.PI, 0);
  g.closePath();
  done(g, "#e4574f", 2);
  box(g, -11.4, -35, 22.8, 5, 2.4);
  done(g, "#fff0c9", 1.8);
  oval(g, 0, -45, 3.4);
  done(g, "#fff0c9", 1.8);
  face(g, -28.4, feel, t, 3, 4.2);
};
export const cat = (g: G, x: number, y: number, warm: boolean, t: number) => {
  g.save();
  g.translate(x, y);
  if (warm) {
    const b = Math.sin(t * 2) * 0.5;
    oval(g, 0, -5 - b / 2, 12, 6 + b);
    done(g, "#f2f0ff", 2);
    line(g, [9, -3, 2, -0.5, -5, -1.5], C.ink, 4.6);
    line(g, [9, -3, 2, -0.5, -5, -1.5], "#4a4164", 2.4);
    oval(g, -8, -7, 5.6, 5);
    done(g, "#4a4164", 2);
    for (const s of [-1, 1]) {
      poly(g, [-8 + s * 4.6 - 2, -10, -8 + s * 4.8, -15, -8 + s * 4.6 + 1.6, -9.6]);
      done(g, "#4a4164", 1.6);
      line(g, [-8 + s * 2.4 - 1.2, -7, -8 + s * 2.4 + 1.2, -7], "#fff", 1.4);
    }
  } else {
    const q = Math.sin(t * 34) * 0.5;
    g.translate(q, 0);
    oval(g, 0, -7, 7, 7.5);
    done(g, "#f2f0ff", 2);
    limb(g, [6, -3, 11, -7, 10, -14], "#4a4164", 2.6);
    oval(g, 0, -17, 6.6, 5.8);
    done(g, "#4a4164", 2);
    for (const s of [-1, 1]) {
      poly(g, [s * 5 - 2, -21, s * 5.6, -26, s * 5 + 1.6, -20]);
      done(g, "#4a4164", 1.6);
      oval(g, s * 2.6, -17, 1.8, 2.1);
      g.fillStyle = "#ffe36b";
      g.fill();
    }
  }
  g.restore();
};
/** Whoever is in a room, side by side, with a blanket around them or not. */
export const family = (
  g: G,
  y: number,
  who: string,
  feel: Feel,
  wrapped: boolean,
  t: number,
  x: number = AT.people,
  k = 1,
) => {
  const f = y + H - 9,
    all = [..."gmk"].filter((c) => who.includes(c));
  k *= all.length > 2 ? 1.14 : 1.28;
  const wide = { g: 30, m: 25, k: 21 } as Record<string, number>,
    sum = all.reduce((n, c) => n + wide[c], 0);
  let at = x - (sum * k) / 2;
  const shiver = feel === "cold" ? Math.sin(t * 38) * 0.9 : 0;
  g.fillStyle = "rgba(20,8,45,.22)";
  oval(g, x, f, sum * 0.56, 4.5);
  g.fill();
  all.forEach((c, i) => {
    g.save();
    g.translate(at + (wide[c] * k) / 2 + shiver * (i % 2 ? -1 : 1), f);
    g.scale(k, k);
    (c === "g" ? grandma : c === "m" ? mum : kid)(g, feel, t + i * 0.7);
    g.restore();
    at += wide[c] * k;
  });
  if (wrapped && all.length) {
    const a = x - (sum * k) / 2 - 3,
      b = x + (sum * k) / 2 + 3;
    g.beginPath();
    g.moveTo(a + 3, f - 22);
    g.quadraticCurveTo(x, f - 14, b - 3, f - 22);
    g.quadraticCurveTo(b + 4, f - 8, b + 2, f + 1);
    g.quadraticCurveTo(x, f + 5, a - 2, f + 1);
    g.quadraticCurveTo(a - 4, f - 8, a + 3, f - 22);
    done(g, "#e4574f");
    line(g, [a + 3, f - 12, x, f - 7, b - 3, f - 12], "#ffd98a", 4);
  }
  if (feel === "cold" || feel === "frozen")
    for (let i = 0; i < 2; i++) {
      const q = (t * 0.5 + i / 2) % 1;
      g.fillStyle = `rgba(255,255,255,${0.5 * (1 - q)})`;
      oval(g, x + (i ? 9 : -12) + q * 9, f - 40 - q * 14, 3 + q * 5);
      g.fill();
    }
};
/** Who knocks: dressed for the snow, with the thing in both hands. x is the middle, y the floor. */
const COATS: Record<Neighbour, { coat: string; skin: string; hat: string; beard?: string; tall?: number }> = {
  miller: { coat: "#d8d2c0", skin: "#f3c19b", hat: "#f7f3e6", beard: "#e8e6f2" },
  smith: { coat: "#5b4a6e", skin: "#d99a70", hat: "#c4602c", beard: "#6b4128", tall: 1.05 },
  baker: { coat: "#e98f8f", skin: "#f7c39c", hat: "#ffffff" },
  postman: { coat: "#3f77c9", skin: "#e2a878", hat: "#2c4f8f" },
  aunt: { coat: "#3aa779", skin: "#f3b58a", hat: "#ffc928" },
  twins: { coat: "#e98f3e", skin: "#f3c19b", hat: "#3aa79f", tall: 0.74 },
};
const one = (g: G, who: Neighbour, t: number, i: number) => {
  const c = COATS[who];
  for (const s of [-1, 1]) limb(g, [s * 4.5, -10, s * 4.5, -3], "#4a4164", 5.5);
  box(g, -11, -33, 22, 25, 8);
  done(g, i ? "#8a62b8" : c.coat);
  if (who === "postman") line(g, [-9, -31, 8, -12], "#ffd98a", 3);
  if (who === "smith") {
    box(g, -7, -27, 14, 19, 3);
    done(g, "#a3714c", 1.8);
  }
  /* snow on the shoulders */
  g.fillStyle = "#fff";
  for (const s of [-1, 1]) {
    oval(g, s * 8.4, -32, 4, 1.9);
    g.fill();
  }
  oval(g, 0, -42, 10.8, 10.6);
  done(g, c.skin);
  if (c.beard) {
    g.beginPath();
    g.moveTo(-10.4, -39);
    g.quadraticCurveTo(-9, -26, 0, -25.5);
    g.quadraticCurveTo(9, -26, 10.4, -39);
    g.quadraticCurveTo(5, -34.5, 0, -36);
    g.quadraticCurveTo(-5, -34.5, -10.4, -39);
    done(g, c.beard, 1.8);
  }
  if (who === "aunt") {
    g.beginPath();
    g.arc(0, -43, 12, Math.PI * 0.86, Math.PI * 0.14);
    g.quadraticCurveTo(0, -52, -11, -38);
    done(g, c.hat, 2);
    oval(g, 0, -29.5, 3.4, 2.6);
    done(g, c.hat, 1.8);
  } else if (who === "baker") {
    box(g, -9, -56, 18, 10, 4);
    done(g, c.hat, 2);
    for (const s of [-6, 0, 6]) {
      oval(g, s, -58, 5.4, 5);
      done(g, c.hat, 1.6);
    }
    box(g, -8, -54, 16, 6, 1);
    g.fillStyle = c.hat;
    g.fill();
  } else {
    g.beginPath();
    g.arc(0, -45, 11, Math.PI, 0);
    g.closePath();
    done(g, i ? "#e4574f" : c.hat, 2);
    if (who === "postman") {
      box(g, -13, -47, 26, 4.5, 2);
      done(g, "#23407a", 1.6);
      oval(g, 0, -51, 2.4);
      done(g, C.gold, 1.4);
    } else {
      box(g, -11.6, -47.5, 23.2, 5, 2.4);
      done(g, "#fff0c9", 1.8);
    }
  }
  face(g, -40, "fine", t, 4 + i, 4.4);
};
export const neighbour = (g: G, who: Neighbour, x: number, y: number, t: number, brings?: Item, k = 1) => {
  const c = COATS[who],
    size = k * (c.tall ?? 1);
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  if (who === "twins")
    for (const s of [0, 1]) {
      g.save();
      g.translate(s ? 11 : -11, 0);
      one(g, who, t, s);
      g.restore();
    }
  else one(g, who, t, 0);
  if (brings) thing(g, brings, 0, -19, 0.82 / (c.tall ?? 1));
  g.restore();
};
/** A slip of paper over a door: when somebody comes, and with what. */
export const note = (g: G, x: number, y: number, hour: string, brings: Item, soon: number, time: number) => {
  g.save();
  g.translate(x, y + 20);
  g.rotate(soon ? Math.sin(time * 16) * 0.07 : -0.03);
  box(g, -29, -13, 58, 27, 4);
  done(g, soon ? "#ffe07a" : "#fff6df", 2.2);
  thing(g, brings, -11, 1, 0.62);
  words(g, hour, 16, 7, 19, C.ink, 0);
  oval(g, 0, -13, 2.6);
  done(g, C.red, 1.6);
  g.restore();
};
/** What somebody says at the door. side: where the wall is, so that it stays in the picture. */
export const says = (g: G, x: number, y: number, side: number, t: string) => {
  g.font = "800 15px 'Baloo 2'";
  const w = g.measureText(t).width + 16,
    a = side < 0 ? x - 30 : x + 30 - w;
  poly(g, [x - 6, y + 10, x + 6, y + 10, x, y + 20]);
  done(g, "#fff");
  box(g, a, y - 12, w, 24, 9);
  done(g, "#fff");
  g.fillStyle = "#fff";
  g.fillRect(x - 5, y + 8, 10, 4);
  words(g, t, a + w / 2, y + 5.5, 15, C.ink, 0);
};
export const hand = (g: G, x: number, y: number, press: number) => {
  g.save();
  g.translate(x + 9, y + 10 - press * 5);
  g.rotate(-0.35);
  g.scale(1.2, 1.2);
  box(g, -5, -14, 10, 30, 5);
  done(g, "#fff");
  box(g, -7, 8, 28, 24, 9);
  done(g, "#fff");
  for (const q of [5, 12]) line(g, [q, 9, q, 17]);
  box(g, -5, -14, 10, 26, 5);
  g.fillStyle = "#fff";
  g.fill();
  g.restore();
};

/* ---------- the weather in small, for the row of hours: 24 by 24 around the middle ---------- */
export const sky = (g: G, k: string, x: number, y: number) => {
  g.save();
  g.translate(x, y);
  const flip = k === "r" || k === "R";
  if (k === ".") {
    g.beginPath();
    g.arc(0, 0, 8.5, 0.9, 5.2);
    g.quadraticCurveTo(-3.5, 0, 5.3, 6.6);
    g.fillStyle = "#fff0b8";
    g.fill();
  }
  if (k === "s" || k === "f") {
    const c = k === "s" ? "#fff" : C.ice;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + 0.52,
        r = k === "s" ? 9 : 9.5;
      line(g, [Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * r, -Math.sin(a) * r], c, 2.6);
    }
    if (k === "f") {
      oval(g, 0, 0, 5.2);
      g.strokeStyle = c;
      g.lineWidth = 2.2;
      g.stroke();
    }
  }
  if ("lrLR".includes(k)) {
    if (flip) g.scale(-1, 1);
    const big = k === "L" || k === "R",
      c = big ? C.red : "#fff";
    for (const q of big ? [-6, 6] : [0]) {
      line(g, [-10, q, 9, q], c, 3.2);
      line(g, [3.5, q - 5, 9.5, q, 3.5, q + 5], c, 3.2);
    }
  }
  if (k === "sun") {
    g.fillStyle = C.gold;
    oval(g, 0, 0, 6.5);
    g.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(g, [Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a) * 11.5, Math.sin(a) * 11.5], C.gold, 2.6);
    }
  }
  g.restore();
};
