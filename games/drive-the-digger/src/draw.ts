// The mine from above: ground in blocks, the digger with its pile, the yard with the crusher, and the light of the lamp.
import { C, box, curve, done, line, oval, type G } from "./brush.ts";
import {
  AIR,
  BARREL,
  BED,
  BLADE,
  BLAST,
  BODY,
  CLAY,
  COPPER,
  DOOR,
  FILL,
  FIND,
  GEM,
  GOLD,
  GRAVEL,
  HOME,
  LIGHT,
  loaded,
  ROCK,
  SOIL,
  STONE,
  W,
  WATER,
  YARD,
  type Mine,
  type State,
} from "./rules.ts";

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const shade = (c: string, by: number) => {
  const f = (i: number) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) + by)));
  return `rgb(${f(1)},${f(3)},${f(5)})`;
};
/** Colour of the top and of the side of a block. */
const LOOK: Record<number, [string, string]> = {
  [SOIL]: ["#c48246", "#7c4826"],
  [CLAY]: ["#a8577e", "#672f50"],
  [ROCK]: ["#6d86ad", "#3c4c6e"],
  [STONE]: ["#4a4462", "#262038"],
  [GRAVEL]: ["#d9c7a0", "#8c7a58"],
};
/** So many colours in small steps, made once. */
const TONES = new Map<string, string>();
const tone = (c: string, n: number) => {
  const k = c + n;
  let t = TONES.get(k);
  if (!t) TONES.set(k, (t = shade(c, n * 5)));
  return t;
};
const under = (m: Mine, y: number) => {
  /* the ground gets darker and bluer with the depth */
  const t = Math.min(1, y / m.h);
  return `rgb(${Math.round(92 - 34 * t)},${Math.round(60 - 18 * t)},${Math.round(52 + 14 * t)})`;
};
export const CW = 18,
  CH = 16;
interface Chunk {
  c: HTMLCanvasElement;
  dirty: boolean;
}
export interface Ground {
  px: number;
  chunks: Chunk[];
  m: Mine;
}
export const newGround = (m: Mine, px: number): Ground => ({
  px,
  m,
  chunks: Array.from({ length: 2 * Math.ceil(m.h / CH) }, () => ({
    c: null as unknown as HTMLCanvasElement,
    dirty: true,
  })),
});
export const touchCell = (q: Ground, x: number, y: number) => {
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const a = x + dx,
      b = y + dy;
    if (a < 0 || a >= W || b < 0 || b >= q.m.h) continue;
    const c = q.chunks[Math.floor(b / CH) * 2 + Math.floor(a / CW)];
    if (c) c.dirty = true;
  }
};
const nugget = (g: G, k: number, x: number, y: number, p: number, h: number) => {
  const r = p * (0.4 + h * 0.1);
  g.beginPath();
  if (k === GEM) {
    g.moveTo(x, y - r * 1.15);
    g.lineTo(x + r, y - r * 0.1);
    g.lineTo(x, y + r * 1.15);
    g.lineTo(x - r, y - r * 0.1);
    g.closePath();
  } else
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + h * 3,
        q = r * (0.86 + ((h * 7 + i * 0.37) % 1) * 0.3);
      if (i) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      else g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
  g.closePath();
  g.fillStyle = k === GEM ? "#4fe0c8" : k === GOLD ? "#ffc928" : "#f08a4b";
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = Math.max(1, p * 0.13);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,.75)";
  g.fillRect(x - r * 0.45, y - r * 0.5, r * 0.45, r * 0.4);
};
const paint = (q: Ground, s: State, cx: number, cy: number, ch: Chunk) => {
  const p = q.px,
    { m } = q;
  ch.c ??= document.createElement("canvas");
  if (ch.c.width !== CW * p) {
    ch.c.width = CW * p;
    ch.c.height = CH * p;
  }
  ch.dirty = false;
  const g = ch.c.getContext("2d")!,
    at = (x: number, y: number) => (y < 0 || y >= m.h || x < 0 || x >= W ? STONE : s.cells[y * W + x]),
    open = (k: number) => k === AIR || k === FILL || k === DOOR || k === WATER,
    ink = Math.max(1, Math.round(p * 0.17));
  for (let j = 0; j < CH; j++)
    for (let i = 0; i < CW; i++) {
      const x = cx * CW + i,
        y = cy * CH + j,
        X = i * p,
        Y = j * p,
        k = at(x, y),
        h = hash(x, y);
      if (y >= m.h) {
        g.fillStyle = "#262038";
        g.fillRect(X, Y, p, p);
        continue;
      }
      if (y < YARD) {
        g.fillStyle = y >= YARD - 1 ? "#8a6a44" : tone("#a9c26b", Math.floor(h * 3) + (y % 4 < 2 ? 0 : -2));
        g.fillRect(X, Y, p, p);
        continue;
      }
      if (open(k)) {
        g.fillStyle = k === WATER ? tone("#3f9fd8", Math.floor(h * 3)) : under(m, y);
        g.fillRect(X, Y, p, p);
        if (k === FILL) {
          g.fillStyle = "#a87a50";
          g.fillRect(X, Y, p, p);
          g.fillStyle = "#7c5836";
          g.fillRect(X + p * h * 0.6, Y + p * 0.4, p * 0.35, p * 0.3);
        } else if (k === WATER) {
          if ((x + y * 2) % 7 === 0) {
            g.fillStyle = "#8fd4f4";
            g.fillRect(X, Y + p * 0.4, p * 1.2, p * 0.2);
          }
        } else if (h > 0.86) {
          g.fillStyle = "rgba(255,220,180,.13)";
          g.fillRect(X + p * 0.2, Y + p * 0.3, p * 0.5, p * 0.4);
        }
        /* the shadow of the wall above it */
        if (!open(at(x, y - 1)) && y > YARD) {
          g.fillStyle = "rgba(15,8,30,.4)";
          g.fillRect(X, Y, p, p * 0.75);
        }
        continue;
      }
      const base = k === COPPER || k === GOLD || k === GEM || k === FIND || k === LIGHT || k === BARREL ? SOIL : k,
        [top, side] = LOOK[base];
      g.fillStyle = tone(top, Math.floor(h * 5) - 2);
      g.fillRect(X, Y, p, p);
      if (base === CLAY && (x + y) % 4 === 0) {
        g.fillStyle = "rgba(255,255,255,.14)";
        g.fillRect(X, Y, p, p * 0.45);
      } else if (base === ROCK) {
        g.fillStyle = (x + (y >> 1)) % 3 ? "rgba(255,255,255,.1)" : "rgba(20,20,60,.18)";
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X + p, Y);
        g.lineTo(X, Y + p);
        g.fill();
      } else if (base === STONE) {
        g.strokeStyle = "rgba(160,150,200,.28)";
        g.lineWidth = ink * 0.8;
        g.beginPath();
        g.moveTo(X, Y + p);
        g.lineTo(X + p, Y);
        g.stroke();
      } else if (base === GRAVEL) {
        g.fillStyle = "rgba(90,70,40,.5)";
        g.fillRect(X + p * h * 0.6, Y + p * (0.2 + h * 0.4), p * 0.3, p * 0.3);
      } else if (h > 0.8) {
        g.fillStyle = "rgba(90,40,10,.3)";
        g.fillRect(X + p * 0.3, Y + p * 0.2, p * 0.4, p * 0.4);
      }
      if (open(at(x, y + 1))) {
        g.fillStyle = side;
        g.fillRect(X, Y + p * 0.42, p, p * 0.58);
        g.fillStyle = C.ink;
        g.fillRect(X, Y + p - ink, p, ink);
      }
      if (open(at(x, y - 1)) && y > YARD) {
        g.fillStyle = C.ink;
        g.fillRect(X, Y, p, ink);
      }
      g.fillStyle = C.ink;
      if (open(at(x - 1, y))) g.fillRect(X, Y, ink, p);
      if (open(at(x + 1, y))) g.fillRect(X + p - ink, Y, ink, p);
      if (k === COPPER || k === GOLD || k === GEM) nugget(g, k, X + p / 2, Y + p / 2, p, h);
    }
};
/** What can be found, one thing in every mine. */
export const FINDS = [
  "shell",
  "bone",
  "crown",
  "boot",
  "clock",
  "egg",
  "key",
  "trumpet",
  "tooth",
  "teapot",
  "star",
  "robot",
] as const;
/** And behind the big door, not among the finds of the day. */
export type FindKind =
  | (typeof FINDS)[number]
  | "helmet"
  | "umbrella"
  | "candle"
  | "cage"
  | "bell"
  | "thimble"
  | "snail"
  | "onion"
  | "wool"
  | "duck"
  | "shield"
  | "heart"
  | "matches"
  | "earmuffs"
  | "piggy"
  | "map"
  | "domino"
  | "rocket";
/** About 40 wide, the middle at 0, 0. */
export const findArt = (g: G, k: FindKind) => {
  switch (k) {
    case "shell":
      oval(g, 0, 0, 18, 17);
      done(g, "#e8b98a", 3);
      curve(g, "M12 4C10 14 -10 14 -11 0C-11 -11 7 -12 8 -1C8 7 -4 7 -4 0", 0, 0, null, 3.4);
      break;
    case "bone":
      curve(
        g,
        "M-14 -6C-22 -12 -20 -20 -12 -16C-8 -22 -2 -16 -7 -9L9 6C16 2 22 8 16 12C20 20 12 22 8 15C2 13 2 8 5 5L-9 -4C-11 -2 -13 -3 -14 -6Z",
        0,
        0,
        "#fff6e0",
        3,
      );
      break;
    case "crown":
      curve(g, "M-18 12L-20 -10L-9 0L0 -16L9 0L20 -10L18 12Z", 0, 0, "#ffc928", 3);
      for (const x of [-10, 0, 10]) (oval(g, x, 6, 2.6), done(g, "#e5383f", 1.6));
      break;
    case "boot":
      curve(g, "M-10 -18H4V-2C8 2 18 2 18 10V15H-10Z", 0, 0, "#8a5a36", 3);
      line(g, [-10, -11, 4, -11], C.ink, 2.4);
      for (const y of [-6, -1]) line(g, [-2, y, 4, y], "#ffe9a8", 2);
      break;
    case "clock":
      oval(g, 0, 2, 16);
      done(g, "#d8a04a", 3);
      oval(g, 0, 2, 11);
      done(g, "#fffaf0", 2);
      line(g, [0, -5, 0, 2, 5, 4], C.ink, 2.4);
      oval(g, 0, -17, 4);
      done(g, "#d8a04a", 2.4);
      break;
    case "egg":
      curve(g, "M0 -18C10 -18 16 -2 15 5C14 14 7 17 0 17C-7 17 -14 14 -15 5C-16 -2 -10 -18 0 -18Z", 0, 0, "#9ad6c0", 3);
      for (const [x, y] of [
        [-6, -4],
        [5, -8],
        [6, 5],
        [-4, 8],
      ])
        (oval(g, x, y, 2.8), done(g, "#5a9c86", 0));
      break;
    case "key":
      oval(g, -9, 0, 9);
      done(g, "#ffc928", 3);
      oval(g, -9, 0, 3.6);
      done(g, "#5c3c34", 2.4);
      curve(g, "M0 -3H19V9H14V4H10V8H5V3H0Z", 0, 0, "#ffc928", 2.8);
      break;
    case "trumpet":
      curve(g, "M-19 -3H2C8 -3 12 -9 18 -12V12C12 9 8 3 2 3H-19Z", 0, 0, "#ffc928", 3);
      box(g, -12, 0, 14, 12, 5);
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.stroke();
      for (const x of [-9, -4, 1]) line(g, [x, -4, x, -9], C.ink, 3);
      break;
    case "tooth":
      curve(g, "M-13 -14C-4 -10 4 -10 13 -14C18 -2 8 18 1 19C-8 14 -17 -2 -13 -14Z", 0, 0, "#fff6e0", 3);
      break;
    case "teapot":
      curve(g, "M10 -4L21 -11L18 6C15 8 12 6 10 6Z", 0, 0, "#59b7ee", 3);
      curve(g, "M-10 -7C-22 -9 -22 9 -10 8", 0, 0, null, 4);
      oval(g, 0, 2, 13, 12);
      done(g, "#59b7ee", 3);
      oval(g, 0, -12, 3);
      done(g, "#ffc928", 2.4);
      break;
    case "star":
      curve(
        g,
        "M0 -19L5.500 -6.500L19 -5.500L8.500 3L12 17L0 9.500L-12 17L-8.500 3L-19 -5.500L-5.500 -6.500Z",
        0,
        0,
        "#ffe27a",
        3,
      );
      break;
    case "robot":
      box(g, -13, -8, 26, 23, 5);
      done(g, "#c3cddb", 3);
      line(g, [0, -8, 0, -16], C.ink, 3);
      oval(g, 0, -17, 3);
      done(g, "#e5383f", 2.2);
      for (const x of [-6, 6]) (oval(g, x, 0, 3.4), done(g, "#4fe0c8", 2));
      line(g, [-6, 9, 6, 9], C.ink, 2.6);
      break;
    case "helmet":
      curve(g, "M-17 6C-17 -18 17 -18 17 6Z", 0, 0, "#ffc928", 3);
      box(g, -20, 5, 40, 7, 3);
      done(g, "#e0a02a", 2.8);
      oval(g, 0, -6, 6);
      done(g, "#fff3b0", 2.6);
      break;
    case "umbrella":
      line(g, [0, -10, 0, 14], C.ink, 3.4);
      curve(g, "M0 13C0 20 9 20 9 13", 0, 0, null, 3.4);
      curve(g, "M-20 1C-18 -22 18 -22 20 1C15 -4 11 -4 7 1C3 -4 -3 -4 -7 1C-11 -4 -15 -4 -20 1Z", 0, 0, "#e5383f", 3);
      break;
    case "candle":
      box(g, -6, -6, 12, 19, 2);
      done(g, "#fff6e0", 2.8);
      curve(g, "M0 -20C6 -13 5 -8 0 -8C-5 -8 -6 -13 0 -20Z", 0, 0, "#ff8a2b", 2.4);
      box(g, -14, 12, 28, 6, 3);
      done(g, "#59b7ee", 2.8);
      break;
    case "cage":
      curve(g, "M-14 15V-3C-14 -20 14 -20 14 -3V15Z", 0, 0, "#fff3d6", 3);
      for (const x of [-7, 0, 7]) line(g, [x, -13, x, 14], "#c9781f", 2.4);
      box(g, -17, 12, 34, 6, 2);
      done(g, "#c9781f", 2.8);
      oval(g, 0, -18, 3);
      done(g, "#ffc928", 2.2);
      break;
    case "bell":
      oval(g, 0, 14, 4.5);
      done(g, "#8a5a36", 2.4);
      curve(g, "M-18 12C-11 7 -13 -16 0 -16C13 -16 11 7 18 12Z", 0, 0, "#ffc928", 3);
      oval(g, 0, -17, 3);
      done(g, "#ffc928", 2.4);
      break;
    case "thimble":
      curve(g, "M-14 15L-9 -11C-7 -18 7 -18 9 -11L14 15Z", 0, 0, "#c3cddb", 3);
      for (const [x, y] of [
        [-4, -8],
        [4, -8],
        [-6, 0],
        [1, 0],
        [7, 0],
      ])
        (oval(g, x, y, 1.6), done(g, "#6a7890", 0));
      line(g, [-12, 8, 12, 8], C.ink, 2.4);
      break;
    case "snail":
      curve(g, "M-19 14C-18 7 -8 9 8 9C12 9 12 -2 15 -4C21 -4 20 14 13 15H-16Z", 0, 0, "#f5c08a", 3);
      line(g, [14, -4, 12, -13], C.ink, 2.4);
      line(g, [18, -4, 20, -12], C.ink, 2.4);
      oval(g, -3, -1, 12);
      done(g, "#a8577e", 3);
      curve(g, "M4 -1C4 -8 -9 -8 -9 0C-9 6 1 6 0 0", 0, 0, null, 2.6);
      break;
    case "onion":
      curve(g, "M0 -19C2 -10 17 -8 17 4C17 13 8 17 0 17C-8 17 -17 13 -17 4C-17 -8 -2 -10 0 -19Z", 0, 0, "#d8894a", 3);
      curve(g, "M-2 -8C-10 -2 -10 10 -3 15", 0, 0, null, 2);
      curve(g, "M2 -8C10 -2 10 10 3 15", 0, 0, null, 2);
      break;
    case "wool":
      oval(g, 0, 0, 15);
      done(g, "#e5688f", 3);
      curve(g, "M-13 -5C-4 -9 6 -6 13 4", 0, 0, null, 2);
      curve(g, "M-14 3C-6 -3 4 1 8 12", 0, 0, null, 2);
      curve(g, "M-4 -14C2 -8 10 -8 14 -3", 0, 0, null, 2);
      curve(g, "M9 12C14 18 18 12 21 17", 0, 0, null, 2.6);
      break;
    case "duck":
      curve(g, "M-19 -1C-14 3 -8 1 -4 0C-7 -16 14 -18 13 -4C19 4 14 15 0 15C-13 15 -19 8 -19 -1Z", 0, 0, "#ffd94d", 3);
      curve(g, "M12 -8L21 -5L12 -2Z", 0, 0, "#ff8a2b", 2.4);
      oval(g, 6, -8, 1.8);
      done(g, C.ink, 0);
      break;
    case "shield":
      curve(g, "M-15 -15C-6 -12 6 -12 15 -15C17 2 12 13 0 19C-12 13 -17 2 -15 -15Z", 0, 0, "#59b7ee", 3);
      curve(g, "M-4 -12H4V-2H12V5H4V14L0 16L-4 14V5H-13V-2H-4Z", 0, 0, "#fff3d6", 0);
      break;
    case "heart":
      curve(g, "M0 18C-22 4 -21 -15 -9 -15C-3 -15 0 -11 0 -8C0 -11 3 -15 9 -15C21 -15 22 4 0 18Z", 0, 0, "#e5383f", 3);
      oval(g, 0, 0, 5);
      done(g, "#ffc928", 2.4);
      line(g, [0, -2, 0, 2], C.ink, 2);
      break;
    case "matches":
      for (const [i, x] of [-10, -3, 11].entries()) {
        line(g, [x, 2, x + 1, -13], C.ink, 5);
        line(g, [x, 2, x + 1, -13], "#f5d9a0", 2.4);
        oval(g, x + 1, -15 + i, 3);
        done(g, "#e5383f", 2);
      }
      box(g, -18, -3, 36, 19, 3);
      done(g, "#59b7ee", 3);
      box(g, -11, 2, 22, 9, 2);
      done(g, "#fff3d6", 2);
      break;
    case "earmuffs":
      curve(g, "M-13 3C-16 -22 16 -22 13 3", 0, 0, null, 8);
      curve(g, "M-13 3C-16 -22 16 -22 13 3", 0, 0, null, 3.4, "#59b7ee");
      for (const x of [-13, 13]) (oval(g, x, 6, 7, 10), done(g, "#e5688f", 3));
      break;
    case "piggy":
      for (const x of [-9, 7]) (box(g, x - 3, 8, 7, 9, 2), done(g, "#e5688f", 2.6));
      oval(g, -1, 1, 17, 13);
      done(g, "#ff9ecb", 3);
      curve(g, "M4 -11L13 -17L13 -7Z", 0, 0, "#ff9ecb", 2.6);
      oval(g, 16, 2, 4.5, 6);
      done(g, "#e5688f", 2.6);
      oval(g, 8, -3, 1.8);
      done(g, C.ink, 0);
      line(g, [-9, -10, -1, -10], C.ink, 3.4);
      break;
    case "map":
      curve(g, "M-19 -11L-6 -15L6 -11L19 -15V11L6 15L-6 11L-19 15Z", 0, 0, "#f4e2b8", 3);
      line(g, [-6, -15, -6, 11], "#c9a468", 2);
      line(g, [6, -11, 6, 15], "#c9a468", 2);
      curve(g, "M-14 7C-8 -6 0 9 8 -2", 0, 0, null, 2.4, "#e5383f");
      line(g, [9, -7, 15, -1], "#e5383f", 3);
      line(g, [15, -7, 9, -1], "#e5383f", 3);
      break;
    case "domino":
      g.save();
      g.rotate(0.3);
      box(g, -10, -18, 20, 36, 4);
      done(g, "#fffaf0", 3);
      line(g, [-8, 0, 8, 0], C.ink, 2.2);
      for (const [x, y] of [
        [0, -9],
        [-5, 5],
        [5, 5],
        [-5, 13],
        [5, 13],
      ])
        (oval(g, x, y, 2.3), done(g, C.ink, 0));
      g.restore();
      break;
    case "rocket":
      line(g, [0, 4, 0, 20], C.ink, 5);
      line(g, [0, 4, 0, 19], "#f5d9a0", 2.2);
      box(g, -7, -8, 14, 19, 2);
      done(g, "#e5383f", 3);
      line(g, [-6, 5, 6, -1], "#fff", 2.6);
      curve(g, "M-11 -7L0 -20L11 -7Z", 0, 0, "#ffc928", 3);
      break;
  }
};
/** A lantern, about 40 high, the middle at 0, 0. */
const lantern = (g: G, time: number) => {
  oval(g, 0, 2, 27 + Math.sin(time * 5) * 2);
  done(g, "rgba(255,226,122,.35)", 0);
  curve(g, "M-9 -13C-9 -25 9 -25 9 -13", 0, 0, null, 3);
  box(g, -11, -15, 22, 6, 2);
  done(g, "#c9781f", 2.6);
  box(g, -9, -9, 18, 20, 3);
  done(g, "#fff3b0", 2.6);
  curve(g, "M0 -6C6 1 5 8 0 8C-5 8 -6 1 0 -6Z", 0, 0, "#ff8a2b", 0);
  box(g, -12, 11, 24, 6, 2);
  done(g, "#c9781f", 2.6);
};
/** A powder barrel, about 40 high, the middle at 0, 0. left: the seconds until it goes off, 0 as long as it doesn't burn. */
const barrel = (g: G, time: number, left: number) => {
  if (left) g.scale(1 + Math.sin(time * 30) * 0.05, 1 + Math.sin(time * 30) * 0.05);
  curve(g, "M-14 -14C-19 -5 -19 8 -14 17H14C19 8 19 -5 14 -14Z", 0, 0, left ? "#ff5a3c" : "#d8402f", 3);
  for (const y of [-7, 9]) line(g, [-16, y, 16, y], C.ink, 5.4);
  for (const y of [-7, 9]) line(g, [-15, y, 15, y], "#c3cddb", 2.4);
  oval(g, 0, -14, 14, 4.6);
  done(g, "#a8301f", 3);
  /* a flame on it, as on every barrel that one shouldn't touch */
  curve(g, "M0 -5C6 1 6 7 0 7C-6 7 -6 1 0 -5Z", 0, 0, "#ffc928", 0);
  curve(g, "M0 -15C1 -22 8 -19 9 -25", 0, 0, null, 3.4);
  if (!left) return;
  const r = 7 + Math.sin(time * 41) * 2.5;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + time * 9;
    line(g, [9 + Math.cos(a) * 2, -26 + Math.sin(a) * 2, 9 + Math.cos(a) * r, -26 + Math.sin(a) * r], "#ffe27a", 3);
  }
};
/** The digger, looking to the right, 1 is one cell. */
export const digger = (g: G, s: State, time: number, turning: number, wobble: number) => {
  const half = BLADE[s.have.blade] / 2,
    f = loaded(s) / BED[s.have.bed],
    b = s.have.bed,
    len = 2.9 + b * 0.5,
    wide = 1.6 + b * 0.16;
  g.save();
  g.lineJoin = "round";
  /* shadow */
  box(g, -len - 0.2, -wide - 0.1, len + 3.4, 2 * wide + 0.6, 0.8);
  done(g, "rgba(15,8,30,.35)", 0);
  /* tracks */
  for (const q of [-1, 1]) {
    box(g, -len + 0.1, q > 0 ? wide - 0.55 : -wide - 0.25, len + 1.7, 0.8, 0.35);
    done(g, "#3a3350", 0.22);
    for (let i = 0; i < 7; i++) {
      const x = -len + 0.4 + (((i / 7) * (len + 1.4) + ((turning % 1) * (len + 1.4)) / 7) % (len + 1.4));
      line(g, [x, q > 0 ? wide - 0.5 : -wide - 0.2, x, q > 0 ? wide + 0.2 : -wide + 0.5], "#6a6188", 0.16);
    }
  }
  /* the bed with the pile */
  box(g, -len, -wide + 0.15, len + 0.2, 2 * wide - 0.3, 0.35);
  done(g, "#c9781f", 0.24);
  box(g, -len + 0.3, -wide + 0.45, len - 0.4, 2 * wide - 0.9, 0.25);
  done(g, "#7c4826", 0);
  const kinds: number[] = [];
  for (let k = 1; k < s.load.length; k++)
    if (s.load[k]) for (let n = 0; n < Math.ceil((s.load[k] / BED[b]) * 26); n++) kinds.push(k);
  kinds.forEach((k, i) => {
    const h = hash(i, 7),
      q = hash(i, 13),
      grow = 0.35 + 0.65 * Math.min(1, f * 1.2),
      x = -len / 2 + 0.1 + (h - 0.5) * (len - 1) * grow + Math.sin(time * 19 + i) * 0.05 * wobble,
      y = (q - 0.5) * (2 * wide - 1.1) * grow * 1.1 - i * 0.012,
      r = 0.42 + hash(i, 3) * 0.24;
    if (k === GEM) {
      g.beginPath();
      g.moveTo(x, y - r);
      g.lineTo(x + r, y);
      g.lineTo(x, y + r);
      g.lineTo(x - r, y);
      g.closePath();
    } else oval(g, x, y, r);
    done(
      g,
      k === GEM
        ? "#4fe0c8"
        : k === GOLD
          ? "#ffc928"
          : k === COPPER
            ? "#f08a4b"
            : k === CLAY
              ? "#a8577e"
              : k === ROCK
                ? "#6d86ad"
                : "#c48246",
      0.13,
    );
  });
  /* the cab */
  box(g, 0.1, -1.15, 1.75, 2.3, 0.4);
  done(g, "#ffb41f", 0.24);
  box(g, 0.75, -0.85, 0.85, 1.7, 0.25);
  done(g, "#bfe6f7", 0.18);
  oval(g, 0.45, -0.75, 0.24);
  done(g, Math.sin(time * 9) > 0 ? "#ff5a3c" : "#a83220", 0.14);
  /* arms and blade: more teeth with every step */
  for (const q of [-0.9, 0.9])
    (line(g, [1.6, q, 2.3, q * 1.25], C.ink, 0.62), line(g, [1.6, q, 2.3, q * 1.25], "#ffb41f", 0.3));
  const col = ["#c3cddb", "#7fd4a0", "#6fb7f0", "#e48af0"][s.have.motor];
  box(g, 2.1, -half, 0.85, 2 * half, 0.35);
  done(g, col, 0.24);
  const n = Math.round(half * 1.7);
  for (let i = 0; i < n; i++) {
    const y = -half + ((i + 0.5) * 2 * half) / n,
      z = Math.sin(time * 26 + i * 2) * 0.12 * Math.min(1, Math.abs(s.v) / 5);
    g.beginPath();
    g.moveTo(2.8, y - 0.36);
    g.lineTo(3.45 + z, y);
    g.lineTo(2.8, y + 0.36);
    g.closePath();
    done(g, "#fff", 0.18);
  }
  g.restore();
};
export interface View {
  /** Device pixels of a cell, and the scale of the canvas. */
  px: number;
  dpr: number;
  w: number;
  h: number;
  x: number;
  /** The first row on the screen, can be a fraction. */
  y: number;
}
export const toScreen = (v: View, x: number, y: number): [number, number] => [
  v.x + (x * v.px) / v.dpr,
  ((y - v.y) * v.px) / v.dpr,
];
const crusher = (g: G, time: number, busy: number) => {
  /* around the middle of the yard, 1 is one cell */
  box(g, -8.5, -5.6, 17, 6.2, 0.8);
  done(g, "#5c6684", 0.3);
  box(g, -7.4, -4.8, 14.8, 3.4, 0.5);
  done(g, "#2a2540", 0.24);
  for (const q of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const t = (time * (0.5 + busy * 5) * q + i / 5 + 10) % 1;
      box(g, -6.9 + i * 2.8, q > 0 ? -3.05 : -4.6, 2.3, 1.45, 0.3);
      done(g, "#9aa6c4", 0.2);
      line(
        g,
        [-6.8 + i * 2.8 + t * 2.1, q > 0 ? -2.9 : -4.45, -6.8 + i * 2.8 + t * 2.1, q > 0 ? -1.75 : -3.3],
        C.ink,
        0.3,
      );
    }
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.rect(-8.3 + i * 1.85, -0.75, 0.93, 0.95);
    done(g, i % 2 ? "#ffc928" : "#2a2540", 0);
  }
};
let dark: HTMLCanvasElement | null = null;
export interface Shown {
  m: Mine;
  s: State;
  time: number;
  turning: number;
  busy: number;
  find: FindKind;
  /** 0 to 1: how open the door is. */
  door: number;
  /** Shows everything, without the dark. */
  day?: boolean;
}
export const scene = (g: G, q: Ground, z: Shown, v: View) => {
  const { s, m } = z,
    p = v.px,
    u = p / v.dpr,
    X = Math.round(v.x * v.dpr),
    Y = Math.round(-v.y * p);
  g.setTransform(1, 0, 0, 1, 0, 0);
  /* left and right of the mine */
  g.fillStyle = "#332c4a";
  g.fillRect(0, 0, v.w * v.dpr, v.h * v.dpr);
  if (Y > 0) {
    /* the meadow above the yard */
    g.fillStyle = "#a4bd67";
    g.fillRect(X, 0, W * p, Y);
  }
  let made = 0;
  for (let cy = Math.max(0, Math.floor(v.y / CH)); cy * CH < v.y + (v.h * v.dpr) / p && cy * CH < m.h; cy++)
    for (let cx = 0; cx < 2; cx++) {
      const c = q.chunks[cy * 2 + cx];
      if (!c) continue;
      if ((c.dirty || !c.c) && (made < 6 || !c.c)) (paint(q, s, cx, cy, c), made++);
      g.drawImage(c.c, X + cx * CW * p, Y + cy * CH * p);
    }
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  const at = (x: number, y: number, f: () => void, k = u) => {
    const [a, b] = toScreen(v, x, y);
    g.save();
    g.translate(a, b);
    g.scale(k, k);
    f();
    g.restore();
  };
  if (v.y < YARD) at(HOME[0], HOME[1], () => crusher(g, z.time, z.busy));
  /* the door */
  let dx = -1;
  for (let x = 0; x < W; x++)
    if (m.cells[(m.h - 3) * W + x] === DOOR) {
      dx = x + 4.5;
      break;
    }
  at(dx, m.h, () => {
    box(g, -5.6, -4.4, 11.2, 5.4, 1.2);
    done(g, "#e0a83a", 0.35);
    box(g, -4.6, -3.6, 9.2, 4.6, 0.6);
    done(g, z.door > 0 ? "#fff3b0" : "#2a2540", 0.24);
    for (const h of [-1, 1]) {
      g.save();
      g.translate(h * 4.6 * z.door, 0);
      box(g, h > 0 ? 0 : -4.6, -3.6, 4.6, 4.6, 0.3);
      done(g, "#9a5a34", 0.24);
      for (const y of [-2.7, -1]) line(g, [h * 0.7, y, h * 4, y], "#6d3c20", 0.35);
      oval(g, h * 0.9, -1.8, 0.38);
      done(g, "#ffc928", 0.18);
      g.restore();
    }
  });
  if (s.find === 0) {
    const i = s.cells.indexOf(FIND);
    if (i >= 0) at((i % W) + 0.5, Math.floor(i / W) + 0.5, () => findArt(g, z.find), u * 0.09);
  }
  const lights: [number, number][] = [];
  for (let i = Math.max(YARD, Math.floor(v.y - 12)) * W; i < Math.min(m.h, v.y + (v.h * v.dpr) / p + 12) * W; i++)
    if (s.cells[i] === LIGHT) lights.push([(i % W) + 0.5, Math.floor(i / W) + 0.5]);
  for (const [x, y] of lights) at(x, y, () => lantern(g, z.time + x), u * 0.09);
  const barrels: [number, number, number][] = [];
  for (let i = YARD * W; i < s.cells.length; i++)
    if (s.cells[i] === BARREL)
      barrels.push([(i % W) + 0.5, Math.floor(i / W) + 0.5, s.fuses.find((q) => q.i === i)?.t ?? 0]);
  for (const [x, y, t] of barrels) at(x, y, () => barrel(g, z.time + x, t), u * 0.1);
  at(s.x, s.y, () => {
    g.rotate(s.a);
    digger(g, s, z.time, z.turning, Math.min(1, s.v / 8));
    if (s.find === 1) {
      g.translate(-1.4, 0);
      g.rotate(-s.a);
      g.scale(0.07, 0.07);
      findArt(g, z.find);
    }
  });
  if (z.day) return;
  /* the dark, with a hole where the lamp shines */
  dark ??= document.createElement("canvas");
  const k = 6,
    w = Math.ceil(v.w / k) + 1,
    h = Math.ceil(v.h / k) + 1;
  if (dark.width !== w || dark.height !== h) {
    dark.width = w;
    dark.height = h;
  }
  const d = dark.getContext("2d")!,
    [sx, sy] = toScreen(v, s.x, s.y),
    left = s.mode === "dark" ? 0 : s.lamp / m.lamp,
    top = toScreen(v, 0, YARD)[1] / k,
    R = ((8 + 13 * Math.pow(left, 0.7)) * u * (1 + Math.sin(z.time * 11) * 0.012)) / k;
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, w, h);
  const l = d.createLinearGradient(0, top - 3, 0, top + (22 * u) / k);
  l.addColorStop(0, "rgba(16,9,36,0)");
  l.addColorStop(1, "rgba(16,9,36,.8)");
  d.fillStyle = l;
  d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = "destination-out";
  if (s.mode !== "dark") {
    const o = d.createRadialGradient(sx / k, sy / k, R * 0.3, sx / k, sy / k, R);
    o.addColorStop(0, "rgba(0,0,0,1)");
    o.addColorStop(0.65, "rgba(0,0,0,.9)");
    o.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = o;
    d.fillRect(0, 0, w, h);
  }
  for (const [x, y] of [[dx, m.h - 1], ...lights, ...barrels]) {
    const [ax, ay] = toScreen(v, x, y),
      o = d.createRadialGradient(ax / k, ay / k, 0, ax / k, ay / k, (11 * u) / k);
    o.addColorStop(0, "rgba(0,0,0,.8)");
    o.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = o;
    d.fillRect(0, 0, w, h);
  }
  g.imageSmoothingEnabled = true;
  g.drawImage(dark, 0, 0, w * k, h * k);
  /* how far a barrel reaches, as soon as one is near it */
  for (const [x, y, t] of barrels) {
    const near = Math.hypot(s.x - x, s.y - y);
    if (!t && near > 13) continue;
    const [a, b] = toScreen(v, x, y);
    g.save();
    g.beginPath();
    g.arc(a, b, (BLAST + 0.5) * u, 0, 7);
    if (t) {
      g.fillStyle = `rgba(255,90,60,${0.14 + 0.1 * Math.sin(z.time * (16 - t * 3))})`;
      g.fill();
    }
    g.setLineDash([u * 0.9, u * 0.7]);
    g.lineWidth = Math.max(2, u * 0.28);
    g.strokeStyle = t ? "#ff7a5c" : `rgba(255,170,140,${Math.min(0.75, (13 - near) * 0.2)})`;
    g.stroke();
    g.restore();
  }
  /* what is worth something blinks in the dark */
  g.fillStyle = "#fff";
  const y0 = Math.max(YARD, Math.floor(v.y)),
    y1 = Math.min(m.h, v.y + v.h / u);
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < W; x++) {
      const c = s.cells[y * W + x];
      if (c !== GOLD && c !== GEM && c !== COPPER && c !== FIND) continue;
      const t = (z.time * 0.35 + hash(x, y) * 7) % 7;
      if (t > (c === FIND ? 3 : 0.8)) continue;
      const [a, b] = toScreen(v, x + 0.5, y + 0.5),
        r = Math.sin((t / (c === FIND ? 3 : 0.8)) * Math.PI) * u * (c === FIND ? 1.3 : 0.8);
      g.fillStyle = c === GOLD ? "#ffe27a" : c === GEM ? "#8ff5e2" : c === FIND ? "#fff" : "#ffb98a";
      g.beginPath();
      g.moveTo(a, b - r);
      g.quadraticCurveTo(a, b, a + r, b);
      g.quadraticCurveTo(a, b, a, b + r);
      g.quadraticCurveTo(a, b, a - r, b);
      g.quadraticCurveTo(a, b, a, b - r);
      g.fill();
    }
};
export { BODY };
