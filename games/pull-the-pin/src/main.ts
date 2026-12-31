// Pull the pin: drawing, sound and menus. The rules and the first levels are in vendor/actual-gameplay, ice is in ice.ts.
import {
  BLAST_RADIUS,
  BOMB_SIZE,
  FRIEND_RADIUS,
  HERO_RADIUS,
  KNOB_OFFSET,
  LIQUID_RADIUS,
  PIN_THICKNESS,
  doorRect,
  segmentQuad,
  type Cracked,
  type HeroMind,
  type Particle,
  type Pin,
  type Rect,
} from "../../../vendor/actual-gameplay/sim/pinpull";
import { STEP, position, tagOf } from "../../../vendor/actual-gameplay/sim/sk";
import type { Cue } from "../../../vendor/actual-gameplay/sim/clock";
import {
  $,
  leaving,
  TAU,
  clamp,
  figures,
  fonts,
  frames,
  keep,
  kept,
  levelList,
  makeBits,
  makeSound,
  midi,
  percent,
  show,
  starRow,
  still,
  t,
  type Chapter,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import { follow, packed, readTry, stepOf, wordsOf, type Try } from "./try";
import { wayFrom } from "./ways";
import { MELT, type Ice } from "./ice";
import { HeapSim, POOR, TAKE, type HeapLevel } from "./heap";
import * as gold from "./gold";
import { sendCard } from "../../../shared/send";
import data from "./levels.gen.json";

const { chapters, levels, odds, rules, marks, sendTo, sends } = data as unknown as {
  chapters: Chapter[];
  levels: Record<string, HeapLevel>;
  odds: Record<string, { win: number; detail: string }>;
  /** The mark for the rules a try is made with, see build.mjs: of the first six chapters, and of each later level. */
  rules: string;
  marks: Record<string, string>;
  sendTo: string;
  /** From the first chapter on, how many can be sent. */
  sends: number;
};
const rulesOf = (id: string) => marks[id] ?? rules;
const ORDER = chapters.flatMap((c) => c.levels),
  /** So many chapters there were before the ice, and before the heaps of coins. */
  NEWS = [
    { old: 12, say: "{n} new levels are waiting, full of gold!" },
    { old: 9, say: "{n} new levels are waiting, and it is cold in there!" },
  ];
const C = {
  night: "#141a3c",
  room: "#432a63",
  roomLow: "#2a1845",
  stone: "#e2c58f",
  stoneD: "#b98f56",
  stoneL: "#f7e4b6",
  ink: "#23123b",
  gold: "#ffc928",
  goldD: "#d98a0b",
  goldL: "#fff0a3",
  water: "#1c9bf5",
  lava: "#ff5316",
  gas: "#79c93a",
  gem: "#ff4f9a",
  red: "#ef3e4a",
};
const ROPE = ["#36d6c3", "#ff7ac3", "#9f8bff", "#ff9d3b"];

/* ---------- state ---------- */
interface Save {
  done: Record<string, number>;
  last: string;
  seen: boolean;
}
let save: Save = { done: {}, last: ORDER[0], seen: false };
let sim: HeapSim,
  level: HeapLevel,
  mode: "menu" | "play" | "ad" | "show" | "over" = "menu";
let time = 0,
  hinted = 0,
  hintAge = 0,
  shake = 0,
  overAt = 0,
  adT = 0,
  melt = 0,
  noWay = false;
/* this try: the pulls so far, and which one it is at this level since the last win */
let pulls: Try["pulls"] = [],
  tried = { id: "", n: 0 },
  shown: Try | null = null;
const bits = makeBits();
let rings: { x: number; y: number; r: number; c: string; t: number }[] = [];
const store = () => keep("pullpin", JSON.stringify(save));
const pct = (id: string) => {
  const p = (odds[id]?.win ?? 0) * 100;
  return percent(p >= 10 ? Math.round(p) : Math.round(p * 10) / 10);
};

/* ---------- sound ---------- */
const { wake, tone, hiss } = makeSound({
  volume: 0.32,
  step: 0.16,
  note: (bar, tone) => {
    const i = bar % 16,
      root = [50, 46, 53, 48][(bar >> 4) % 4],
      up = [0, 7, 12, 15, 19, 15, 12, 7];
    if (i % 8 === 0) tone(midi(root - 12), 0.5, "triangle", 0.3, midi(root - 12));
    if (i % 2 === 0)
      tone(
        midi(root + up[i / 2] + ((bar >> 4) % 4 === 0 || up[i / 2] !== 15 ? 0 : 1)),
        0.3,
        "sine",
        0.22,
        midi(root + up[i / 2]),
      );
    if (bar & 32 && [2, 5, 10, 13].includes(i))
      tone(
        midi(root + 24 + [0, 7, 5, 3][[2, 5, 10, 13].indexOf(i)]),
        0.35,
        "triangle",
        0.13,
        midi(root + 24 + [0, 7, 5, 3][[2, 5, 10, 13].indexOf(i)]),
      );
  },
});
const last: Record<string, number> = {};
const SOUND: Record<string, () => void> = {
  pinPull: () => {
    hiss(0.12, 0.35, 2600, 3, 5200);
    tone(620, 0.16, "triangle", 0.25, 1240, 0.03);
  },
  splash: () => hiss(0.25, 0.25, 900, 0.8, 400),
  sizzle: () => hiss(0.45, 0.3, 5200, 0.8, 2600),
  cooked: () => {
    hiss(0.5, 0.4, 3000, 0.7, 600);
    tone(300, 0.4, "sawtooth", 0.14, 70);
  },
  caught: () => {
    tone(150, 0.18, "square", 0.16, 90);
    tone(330, 0.3, "sawtooth", 0.13, 80, 0.08);
  },
  hit: () => {
    tone(110, 0.25, "sine", 0.5, 40);
    hiss(0.12, 0.3, 400);
  },
  gas: () => hiss(0.5, 0.25, 700, 0.5, 1500),
  blast: () => {
    hiss(0.5, 0.7, 260, 0.6, 60);
    tone(80, 0.45, "sine", 0.6, 28);
  },
  wallBreak: () => hiss(0.3, 0.5, 500, 0.6, 160),
  fuse: () => hiss(0.6, 0.15, 6500, 2, 7500),
  boulderLand: () => {
    tone(85, 0.2, "sine", 0.5, 40);
    hiss(0.1, 0.2, 250);
  },
  door: () => hiss(0.25, 0.25, 300, 1.5, 500),
  plate: () => tone(260, 0.08, "square", 0.08, 180),
  gemLand: () => [84, 91].forEach((n, i) => tone(midi(n), 0.2, "sine", 0.2, midi(n), i * 0.06)),
  clink: () => {
    const n = 88 + Math.floor(Math.random() * 9);
    tone(midi(n), 0.09, "triangle", 0.09, midi(n));
    tone(midi(n + 7), 0.06, "sine", 0.05, midi(n + 7), 0.02);
  },
  grab: () => tone(330, 0.07, "square", 0.08, 220),
  gateGood: () => [76, 83, 88].forEach((n, i) => tone(midi(n), 0.2, "triangle", 0.2, midi(n), i * 0.06)),
  pop: () => tone(500, 0.07, "sine", 0.2, 900),
  melt: () => tone(500, 0.5, "triangle", 0.2, 110),
  win: () => [67, 71, 74, 79, 74, 79, 83].forEach((n, i) => tone(midi(n), 0.24, "triangle", 0.26, midi(n), i * 0.09)),
  lose: () => [62, 60, 57, 53].forEach((n, i) => tone(midi(n), 0.28, "triangle", 0.24, midi(n), i * 0.16)),
};
const play = (name: string) => {
  const n = performance.now();
  if (n - (last[name] ?? 0) < 70) return;
  last[name] = n;
  SOUND[name]?.();
};

/* ---------- canvas: 402 x 695 points, y down; the rules use y up from 874 ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
/* the room is only as tall as the level needs, so the pieces are as big as the screen allows */
let roof = 714,
  VH = 695;
const Y = (y: number) => roof + 21 - y;
let S = 1,
  OX = 0,
  OY = 0,
  dpr = 1,
  back: HTMLCanvasElement | null = null;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  VH = roof + 21 - 40 + (level?.heaps ? gold.BAR : 0);
  gold.melt();
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0,
    H = innerHeight - sat;
  S = Math.min(innerWidth / 402, (H - 66 - 78) / VH, 1.7);
  OX = (innerWidth - 402 * S) / 2;
  OY = sat + 62 + Math.max(0, (H - 140 - VH * S) / 2);
  back = null;
};
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};
const poly = (c: CanvasRenderingContext2D, p: number[][]) => {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
/* the same bricks every time: noise from the place, not from chance */
const spot = (x: number, y: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const bricks = (c: CanvasRenderingContext2D, path: () => void, box: Rect) => {
  c.save();
  path();
  c.fillStyle = C.stone;
  c.fill();
  c.clip();
  for (let row = Math.floor(box.y / 14); row * 14 < box.y + box.h; row++)
    for (let col = Math.floor(box.x / 28) - 1; col * 28 < box.x + box.w + 28; col++) {
      const x = col * 28 + (row % 2 ? 14 : 0),
        y = row * 14,
        v = spot(col, row);
      c.fillStyle = v < 0.25 ? "#d3b178" : v > 0.8 ? "#eed5a3" : C.stone;
      c.fillRect(x + 0.7, y + 0.7, 26.6, 12.6);
      c.fillStyle = "rgba(255,255,255,.28)";
      c.fillRect(x + 0.7, y + 0.7, 26.6, 2);
      c.fillStyle = "rgba(120,70,20,.22)";
      c.fillRect(x + 0.7, y + 11.3, 26.6, 2);
    }
  c.restore();
  path();
  c.strokeStyle = C.ink;
  c.lineWidth = 2.5;
  c.lineJoin = "round";
  c.stroke();
};
const flip = (r: Rect): Rect => ({ x: r.x, y: Y(r.y + r.h), w: r.w, h: r.h });
const barred = (c: CanvasRenderingContext2D, r: Rect, fill: string) => {
  const b = flip(r);
  c.fillStyle = fill;
  c.fillRect(b.x, b.y, b.w, b.h);
  c.strokeStyle = "#8b93b8";
  c.lineWidth = 3;
  c.beginPath();
  if (b.w >= b.h)
    for (let x = b.x + 5; x < b.x + b.w - 2; x += 9) {
      c.moveTo(x, b.y);
      c.lineTo(x, b.y + b.h);
    }
  else
    for (let y = b.y + 5; y < b.y + b.h - 2; y += 9) {
      c.moveTo(b.x, y);
      c.lineTo(b.x + b.w, y);
    }
  c.stroke();
  c.strokeStyle = C.ink;
  c.lineWidth = 2;
  c.strokeRect(b.x, b.y, b.w, b.h);
};
const paintBack = () => {
  back = document.createElement("canvas");
  back.width = cv.width;
  back.height = cv.height;
  const c = back.getContext("2d")!;
  if (level.heaps) gold.sky(c, back.width, back.height, spot);
  else {
    const sky = c.createLinearGradient(0, 0, 0, back.height);
    sky.addColorStop(0, "#141a3c");
    sky.addColorStop(1, "#33306e");
    c.fillStyle = sky;
    c.fillRect(0, 0, back.width, back.height);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255,255,255,${0.15 + spot(i, 3) * 0.5})`;
      c.beginPath();
      c.arc(spot(i, 1) * back.width, spot(i, 2) * back.height, (0.6 + spot(i, 4) * 1.2) * dpr, 0, TAU);
      c.fill();
    }
  }
  c.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr);
  const top = Y(roof),
    bottom = Y(68);
  const room = c.createLinearGradient(0, top, 0, bottom);
  room.addColorStop(0, level.heaps ? "#3d4a78" : C.room);
  room.addColorStop(1, level.heaps ? "#20284c" : C.roomLow);
  c.fillStyle = room;
  c.fillRect(30, top, 342, bottom - top);
  c.save();
  c.beginPath();
  c.rect(38, top, 326, bottom - top);
  c.clip();
  for (let row = 0; row < 26; row++)
    for (let col = 0; col < 9; col++)
      if (spot(col, row + 50) > 0.62) {
        c.fillStyle = "rgba(255,255,255,.035)";
        rr(c, 40 + col * 38 + (row % 2) * 19, top + row * 25 + 3, 34, 20, 4);
        c.fill();
      }
  c.restore();
  /* crenellations on the two side walls */
  for (const x of [20, 360]) {
    rr(c, x, top - 12, 22, 14, 3);
    c.fillStyle = C.stoneL;
    c.fill();
    c.strokeStyle = C.ink;
    c.lineWidth = 2.5;
    c.stroke();
  }
  for (const r of level.drains ?? []) barred(c, r, "#0d0820");
  for (const r of level.grates ?? []) barred(c, r, "#0d0820");
  for (const r of level.vents ?? []) barred(c, r, "rgba(121,201,58,.5)");
  /* one path for all the walls, so touching walls have no seam between them */
  for (const w of sim.walls()) {
    const b = flip(w);
    if (b.y < top) {
      b.h -= top - b.y;
      b.y = top;
    }
    bricks(c, () => rr(c, b.x, b.y, b.w, b.h, 2), b);
  }
  for (const s of level.slabs ?? []) {
    const q = segmentQuad({ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }, (s.t ?? 14) / 2).map((p) => [p.x, Y(p.y)]),
      xs = q.map((p) => p[0]),
      ys = q.map((p) => p[1]);
    bricks(c, () => poly(c, q), {
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    });
  }
  const goal = level.actors.goal;
  if (goal) {
    const b = flip(goal);
    rr(c, b.x + 2, b.y, b.w - 4, b.h, 14);
    c.fillStyle = "#ffe9a0";
    c.fill();
    c.strokeStyle = C.ink;
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = C.goldD;
    c.font = "800 13px 'Baloo 2',sans-serif";
    c.textAlign = "center";
    c.fillText(t("EXIT"), b.x + b.w / 2, b.y + b.h / 2 + 4);
  }
};

/* liquids: add up soft blobs, then keep what is dense enough, so drops melt into one body */
const LW = 402,
  LH = 695,
  liq = document.createElement("canvas");
liq.width = LW;
liq.height = LH;
const lg = liq.getContext("2d", { willReadFrequently: true })!;
const blob = document.createElement("canvas"),
  BR = Math.round(LIQUID_RADIUS * 3);
blob.width = blob.height = BR * 2;
{
  const c = blob.getContext("2d")!,
    im = c.createImageData(BR * 2, BR * 2);
  for (let y = 0; y < BR * 2; y++)
    for (let x = 0; x < BR * 2; x++) {
      const d = ((x + 0.5 - BR) ** 2 + (y + 0.5 - BR) ** 2) / BR ** 2,
        i = (y * BR * 2 + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
      im.data[i + 3] = d >= 1 ? 0 : (1 - d) ** 2 * 191;
    }
  c.putImageData(im, 0, 0);
}
const LOOK: Record<Particle["kind"], { core: number[]; rim: number[]; a: number }> = {
  water: { core: [28, 155, 245], rim: [170, 236, 255], a: 0.93 },
  lava: { core: [255, 83, 22], rim: [255, 214, 64], a: 1 },
  gas: { core: [96, 178, 52], rim: [205, 255, 140], a: 0.7 },
};
const liquid = (kind: Particle["kind"]) => {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1,
    y1 = -1;
  const at: number[] = [];
  for (const p of sim.particles)
    if (p.kind === kind) {
      const q = position(p.body),
        x = q.x,
        y = Y(q.y);
      at.push(x, y);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  if (!at.length) return;
  x0 = clamp(Math.floor(x0 - BR), 0, LW - 1);
  y0 = clamp(Math.floor(y0 - BR), 0, LH - 1);
  const w = clamp(Math.ceil(x1 + BR), 1, LW) - x0,
    h = clamp(Math.ceil(y1 + BR), 1, LH) - y0;
  if (w <= 0 || h <= 0) return;
  lg.clearRect(0, 0, LW, LH);
  lg.globalCompositeOperation = "lighter";
  for (let i = 0; i < at.length; i += 2) lg.drawImage(blob, at[i] - BR, at[i + 1] - BR);
  lg.globalCompositeOperation = "source-over";
  const im = lg.getImageData(x0, y0, w, h),
    d = im.data,
    L = LOOK[kind];
  for (let i = 0, n = w * h; i < n; i++) {
    const k = i * 4,
      a = d[k + 3] / 255;
    if (a < 0.42) {
      d[k + 3] = 0;
      continue;
    }
    /* read the pixels above before they are overwritten: rows go down, so keep the raw sum in red */
    const above = i >= w * 3 ? d[(i - w * 3) * 4 + 3] : 0,
      deep = clamp((a - 0.54) / 0.31, 0, 1),
      top = above === 0 ? 0.45 : 0,
      wave =
        kind === "lava"
          ? 0.16 * Math.sin(((i % w) + x0) * 0.16 + time * 2) * Math.sin(((i / w) | 0) * 0.2 + time * 1.4)
          : 0,
      m = clamp(deep - top + wave, 0, 1);
    d[k] = L.rim[0] + (L.core[0] - L.rim[0]) * m;
    d[k + 1] = L.rim[1] + (L.core[1] - L.rim[1]) * m;
    d[k + 2] = L.rim[2] + (L.core[2] - L.rim[2]) * m;
    d[k + 3] = clamp((a - 0.42) / 0.12, 0, 1) * 255 * L.a;
  }
  lg.putImageData(im, x0, y0);
  if (kind === "lava") {
    g.save();
    g.shadowColor = "#ff7a1f";
    g.shadowBlur = 14 * S * dpr;
    g.drawImage(liq, x0, y0, w, h, x0, y0, w, h);
    g.restore();
  } else g.drawImage(liq, x0, y0, w, h, x0, y0, w, h);
};

/* ---------- characters, each drawn from the feet up ---------- */
const oval = (x: number, y: number, a: number, b: number, c: string, line = true) => {
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, TAU);
  g.fillStyle = c;
  g.fill();
  if (line) {
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
  }
};
const eyes = (x: number, y: number, gap: number, mood: string, look = 0) => {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.lineCap = "round";
    if (mood === "ko") {
      g.beginPath();
      g.moveTo(ex - 3, y - 3);
      g.lineTo(ex + 3, y + 3);
      g.moveTo(ex + 3, y - 3);
      g.lineTo(ex - 3, y + 3);
      g.stroke();
    } else if (mood === "happy") {
      g.beginPath();
      g.arc(ex, y + 1, 3.4, Math.PI, 0);
      g.stroke();
    } else if (mood === "cold") {
      oval(ex, y, 4.4, 4.9, "#fff", false);
      oval(ex + look * 1.5, y + 0.5, 1.6, 1.8, C.ink, false);
    } else {
      oval(ex, y, 3.7, 4.5, "#fff", false);
      const shut = (time + ((gap * 7) % 3)) % 3.6 < 0.12;
      if (shut) {
        g.fillStyle = C.ink;
        g.fillRect(ex - 3.5, y - 0.8, 7, 1.8);
      } else oval(ex + look * 1.5, y + 0.5, 1.9, 2.4, C.ink, false);
    }
  }
};
const hero = (x: number, y: number, face: number, walk: boolean, mood: string, scared: boolean, k = 1, a = 1) => {
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.scale(k, k);
  const p = time * 13,
    st = walk ? Math.sin(p) : 0;
  if (mood === "happy") g.translate(0, -Math.abs(Math.sin(time * 9)) * 9);
  if (scared && mood === "") g.translate(Math.sin(time * 40) * 0.7, 0);
  if (mood === "ko") g.rotate(0.25);
  oval(-5 + st * 4, -2.5, 5, 3.5, "#5b3420");
  oval(5 - st * 4, -2.5, 5, 3.5, "#5b3420");
  rr(g, -10, -19 + Math.abs(st), 20, 17, 8);
  g.fillStyle = "#2f7df0";
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = C.gold;
  g.fillRect(-9, -8 + Math.abs(st), 18, 3);
  const up = mood === "happy" ? -13 : 0;
  oval(-12, -11 + up - st * 2, 3.6, 3.6, "#ffd9b0");
  oval(12, -11 + up + st * 2, 3.6, 3.6, "#ffd9b0");
  g.translate(0, Math.abs(st));
  oval(0, -29, 13.5, 12.5, "#ffd9b0");
  /* red cap with a feather */
  g.beginPath();
  g.moveTo(-14.5, -31);
  g.quadraticCurveTo(-12, -46, 2, -45);
  g.quadraticCurveTo(14, -44, 14.5, -31);
  g.quadraticCurveTo(0, -37, -14.5, -31);
  g.closePath();
  g.fillStyle = C.red;
  g.fill();
  g.stroke();
  g.save();
  g.translate(-face * 8, -40);
  g.rotate(-face * (0.7 + st * 0.1));
  oval(0, -6, 2.6, 8, "#fff");
  g.restore();
  eyes(face * 2.5, -27, 5, mood, face);
  g.beginPath();
  if (mood === "happy") {
    g.arc(face * 2.5, -22, 4, 0, Math.PI);
    g.fillStyle = "#a3243b";
    g.fill();
  } else if (scared || mood === "ko") g.ellipse(face * 2.5, -20, 2.4, 3, 0, 0, TAU);
  else g.arc(face * 2.5, -22.5, 3, 0.2, Math.PI - 0.2);
  g.lineWidth = 1.8;
  g.stroke();
  g.restore();
};
const goblin = (x: number, y: number, face: number, walk: boolean, mood: string, k = 1, a = 1) => {
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.scale(k, k);
  if (mood === "ko") g.rotate(1.2);
  const st = walk ? Math.sin(time * 14) : Math.sin(time * 3) * 0.15;
  oval(-5 + st * 4, -2.5, 5, 3.4, "#3b6e22");
  oval(5 - st * 4, -2.5, 5, 3.4, "#3b6e22");
  rr(g, -10, -18, 20, 16, 7);
  g.fillStyle = "#8a5a2b";
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.stroke();
  for (const s of [-1, 1]) {
    poly(g, [
      [s * 10, -29],
      [s * 25, -36 + st * 3],
      [s * 12, -21],
    ]);
    g.fillStyle = "#6bb536";
    g.fill();
    g.stroke();
  }
  oval(0, -27, 13.5, 12, "#7fcb43");
  eyes(face * 2, -29, 5.2, mood, face);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-9 + face * 2, -37);
  g.lineTo(-1 + face * 2, -33.5);
  g.moveTo(9 + face * 2, -37);
  g.lineTo(1 + face * 2, -33.5);
  g.stroke();
  rr(g, -6 + face * 2, -22.5, 12, 4.5, 2);
  g.fillStyle = "#4a1020";
  g.fill();
  poly(g, [
    [-4 + face * 2, -18],
    [-2.5 + face * 2, -23],
    [-1 + face * 2, -18],
  ]);
  g.fillStyle = "#fff";
  g.fill();
  poly(g, [
    [4 + face * 2, -18],
    [2.5 + face * 2, -23],
    [1 + face * 2, -18],
  ]);
  g.fill();
  g.save();
  g.translate(face * 13, -11);
  g.rotate(face * (0.5 + st * 0.5));
  rr(g, -3, -20, 6, 22, 3);
  g.fillStyle = "#a9713a";
  g.fill();
  g.strokeStyle = C.ink;
  g.stroke();
  g.restore();
  g.restore();
};
const cat = (x: number, y: number, mood: string, k = 1, a = 1) => {
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.scale(k, k);
  if (mood === "happy") g.translate(0, -Math.abs(Math.sin(time * 8)) * 6);
  if (mood === "ko") g.rotate(0.3);
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.lineCap = "round";
  const tw = Math.sin(time * 3) * 4;
  const tail = () => {
    g.beginPath();
    g.moveTo(8, -5);
    g.quadraticCurveTo(18, -6, 15 + tw, -18);
    g.stroke();
  };
  tail();
  g.strokeStyle = "#ff9d3b";
  g.lineWidth = 3.5;
  tail();
  oval(0, -8, 9.5, 8.5, "#ff9d3b");
  oval(0, -6, 5, 5.5, "#fff3dc", false);
  for (const s of [-1, 1]) {
    poly(g, [
      [s * 3, -28],
      [s * 10.5, -34],
      [s * 11, -23],
    ]);
    g.fillStyle = "#ff9d3b";
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
  }
  oval(0, -21, 11, 9.5, "#ff9d3b");
  eyes(0, -22, 4.5, mood);
  oval(0, -17.5, 1.6, 1.2, "#ff5f7e", false);
  g.lineWidth = 1.2;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * 6, -18);
    g.lineTo(s * 13, -19.5);
    g.moveTo(s * 6, -16.5);
    g.lineTo(s * 13, -15);
  }
  g.stroke();
  g.restore();
};
const gem = (x: number, y: number, a: number, k = 1, alpha = 1) => {
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.rotate(a);
  g.scale(k, k);
  const o = [
    [-8, -12],
    [8, -12],
    [14, -4],
    [0, 12],
    [-14, -4],
  ];
  poly(g, o);
  g.fillStyle = C.gem;
  g.fill();
  poly(g, [
    [-8, -12],
    [-5, -4],
    [-14, -4],
  ]);
  g.fillStyle = "#ff9cc9";
  g.fill();
  poly(g, [
    [-5, -4],
    [5, -4],
    [0, 12],
  ]);
  g.fillStyle = "#ff77b4";
  g.fill();
  poly(g, [
    [8, -12],
    [14, -4],
    [5, -4],
  ]);
  g.fillStyle = "#d92d78";
  g.fill();
  poly(g, o);
  g.strokeStyle = C.ink;
  g.lineWidth = 2.2;
  g.lineJoin = "round";
  g.stroke();
  g.restore();
  const s = (Math.sin(time * 3) + 1) / 2;
  g.fillStyle = `rgba(255,255,255,${s * alpha})`;
  poly(g, [
    [x + 7, y - 15],
    [x + 8.5, y - 10.5],
    [x + 13, y - 9],
    [x + 8.5, y - 7.5],
    [x + 7, y - 3],
    [x + 5.5, y - 7.5],
    [x + 1, y - 9],
    [x + 5.5, y - 10.5],
  ]);
  g.fill();
};
const crackedWall = (c: Cracked) => {
  const b = flip(c.rect);
  g.globalAlpha = 0.92;
  bricks(g, () => rr(g, b.x, b.y, b.w, b.h, 2), b);
  g.globalAlpha = 1;
  g.strokeStyle = C.ink;
  g.lineWidth = 2.2;
  g.beginPath();
  const tall = b.h > b.w,
    n = Math.max(3, Math.round(Math.max(b.w, b.h) / 9));
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      v = 0.25 + spot(i, b.x) * 0.5,
      x = tall ? b.x + b.w * v : b.x + b.w * t,
      y = tall ? b.y + b.h * t : b.y + b.h * v;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
    if (i % 2) {
      g.lineTo(tall ? b.x + (v > 0.5 ? b.w : 0) : x + 3, tall ? y + 4 : b.y + (v > 0.5 ? b.h : 0));
      g.moveTo(x, y);
    }
  }
  g.stroke();
};
/* a block of ice: you see through it, and it gets smaller and drips while it melts */
const iceDraw = (ice: Ice) => {
  const m = ice.since === null ? 0 : clamp((sim.elapsed - ice.since) / MELT, 0, 1),
    f = flip(ice.spec),
    q = still || !m ? 0 : Math.sin(time * 40) * 0.6,
    b = { x: f.x + m * 3 + q, y: f.y + m * 6, w: f.w - m * 6, h: f.h - m * 6 };
  if (ice.held && ice.spec.holds) {
    const at = position(ice.held);
    /* he can't blink in there */
    if (ice.spec.holds === "hero") hero(at.x, Y(at.y - HERO_RADIUS), 1, false, "cold", false);
    else gem(at.x, Y(at.y), 0);
  }
  g.save();
  rr(g, b.x, b.y, b.w, b.h, 5 + m * 5);
  const fill = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
  fill.addColorStop(0, ice.held ? "rgba(205,243,255,.62)" : "rgba(214,246,255,.95)");
  fill.addColorStop(1, ice.held ? "rgba(110,200,245,.55)" : "rgba(120,205,248,.92)");
  g.fillStyle = fill;
  g.fill();
  g.clip();
  /* light runs across it at a slant, always in the same places */
  g.strokeStyle = "rgba(255,255,255,.75)";
  for (let i = 0, x = b.x - b.h; x < b.x + b.w; x += 26, i++) {
    g.lineWidth = i % 2 ? 3 : 7;
    g.beginPath();
    g.moveTo(x + 8 * spot(i, f.x), b.y + b.h);
    g.lineTo(x + 8 * spot(i, f.x) + b.h, b.y);
    g.stroke();
  }
  g.restore();
  rr(g, b.x, b.y, b.w, b.h, 5 + m * 5);
  g.strokeStyle = "#2b6fa8";
  g.lineWidth = 2.5;
  g.stroke();
  /* snow on top */
  if (m < 0.35) {
    g.beginPath();
    g.moveTo(b.x + 2, b.y + 1);
    for (let x = b.x + 2; x < b.x + b.w - 3; x += 9)
      g.quadraticCurveTo(x + 4.5, b.y + 4 + 6 * spot(x, f.y), Math.min(x + 9, b.x + b.w - 2), b.y + 1);
    g.lineTo(b.x + b.w - 2, b.y - 2);
    g.lineTo(b.x + 2, b.y - 2);
    g.closePath();
    g.fillStyle = `rgba(255,255,255,${1 - m / 0.35})`;
    g.fill();
  }
  if (m && Math.random() < 0.3) burst(b.x + Math.random() * b.w, ice.spec.y + 2, 1, ["#aaecff"], 30, 300, 2.6, 0.5);
};
const pinDraw = (p: Pin, rope: string | null, hot: boolean) => {
  const c = p.center,
    w = p.spec.w,
    d = p.direction,
    T = PIN_THICKNESS;
  g.save();
  g.translate(c.x, Y(c.y));
  g.rotate(-p.angle);
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = 2.5;
  const kx = d * (w / 2 + KNOB_OFFSET);
  rr(g, Math.min((d * w) / 2, kx), -3.5, KNOB_OFFSET, 7, 2);
  g.fillStyle = C.goldD;
  g.fill();
  g.stroke();
  const gr = g.createLinearGradient(0, -T / 2, 0, T / 2);
  gr.addColorStop(0, C.goldL);
  gr.addColorStop(0.4, C.gold);
  gr.addColorStop(1, C.goldD);
  rr(g, -w / 2, -T / 2, w, T, 6);
  g.fillStyle = gr;
  g.fill();
  g.stroke();
  if (rope) {
    rr(g, d * (w / 2 - 10) - 4, -T / 2, 8, T, 1);
    g.fillStyle = rope;
    g.fill();
    g.stroke();
  }
  const big = level.heaps ? 2.5 : 0,
    kr = (hot ? 13.5 + Math.sin(time * 7) * 1.6 : 13) + big;
  g.beginPath();
  g.arc(kx, 0, kr, 0, TAU);
  g.arc(kx, 0, 5.5 + big / 2, 0, TAU, true);
  g.fillStyle = rope ?? C.gold;
  g.fill("evenodd");
  g.stroke();
  g.beginPath();
  g.arc(kx, 0, kr - 3.5, Math.PI * 1.1, Math.PI * 1.7);
  g.strokeStyle = "rgba(255,255,255,.75)";
  g.lineWidth = 2.5;
  g.stroke();
  g.restore();
};
const thought = (x: number, y: number, held: HeroMind["held"]) => {
  const s = x > 320 ? -1 : 1,
    bx = x + s * 26,
    by = y - 60;
  oval(x + s * 10, y - 46, 2.5, 2.5, "#fff");
  oval(bx, by, 15, 13, "#fff");
  if (held === "noWay") {
    g.fillStyle = C.ink;
    g.font = "800 19px 'Baloo 2',sans-serif";
    g.textAlign = "center";
    g.fillText("?", bx, by + 6.5);
  } else if (held === "goblin") {
    g.save();
    g.translate(bx, by + 12);
    g.scale(0.5, 0.5);
    g.translate(0, 2);
    goblin(0, 0, -s, false, "");
    g.restore();
  } else if (held === "bomb") {
    oval(bx, by + 1, 6, 6, "#333a55");
    g.strokeStyle = C.goldD;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(bx + 3, by - 4);
    g.lineTo(bx + 7, by - 8);
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(bx, by - 9);
    g.quadraticCurveTo(bx + 9, by + 2, bx + 5, by + 6);
    g.quadraticCurveTo(bx, by + 10, bx - 5, by + 6);
    g.quadraticCurveTo(bx - 9, by + 2, bx, by - 9);
    g.fillStyle = held === "gas" ? C.gas : C.lava;
    g.fill();
  }
};
const HAND = new Path2D(
  "M24 6q7-3 9 5l5 20q6-4 9 2 6-4 9 3 6-2 8 5l3 14q2 13-11 17l-9 2q-9 1-15-7L18 49q-3-7 5-7l6 3L20 14q-1-6 4-8z",
);

/* ---------- effects ---------- */
const burst: typeof bits.burst = (x, y, ...rest) => bits.burst(x, Y(y), ...rest);
const ring = (x: number, y: number, r: number, c: string) => rings.push({ x, y: Y(y), r, c, t: 0 });
const FX: Record<string, (x: number, y: number, n?: number) => void> = {
  pin: (x, y) => burst(x, y, 7, [C.goldL, C.gold], 110, 100, 2.5),
  splash: (x, y) => burst(x, y, 9, ["#aaecff", "#5cc4ff"], 170, 620, 3),
  steam: (x, y) => burst(x, y, 6, ["#ffffff", "#d9d3ee"], 50, -120, 5, 0.7),
  gem: (x, y) => {
    burst(x, y, 16, ["#fff", C.gem, C.gold], 170, 150, 3.4, 0.7, 1);
    ring(x, y, 46, C.gem);
  },
  burn: (x, y) => {
    burst(x, y, 18, [C.lava, C.gold, "#5b2b2b"], 190, 100, 4);
    shake = 1;
  },
  caught: (x, y) => {
    burst(x, y, 12, ["#fff", C.red], 150, 100, 3.5, 0.5, 1);
    shake = 1;
  },
  knockout: (x, y) => burst(x, y, 8, ["#fff", C.gold], 120, 160, 3.4, 0.6, 1),
  melt: (x, y) => burst(x, y, 10, [C.gem, C.lava], 90),
  win: (x, y) => {
    for (let i = 0; i < 4; i++) burst(x, y + 30, 22, [C.gold, C.gem, "#36d6c3", "#fff", C.red], 330, 420, 4, 1.3, 2);
  },
  thaw: (x, y) => burst(x, y, 14, ["#fff", "#cdf3ff", "#8fdcff"], 150, 420, 3.4, 0.6),
  gone: (x, y) => burst(x, y, 2, ["#fff3ae", "#8d8794"], 60, -90, 3, 0.45),
  grab: (x, y) => burst(x, y, 2, [C.goldL, C.gold], 70, 60, 2.4, 0.35, 1),
  walk: (x, y) => burst(x, y, 4, ["#c9b7e6"], 40, -30, 2.5, 0.3),
  thud: (x, y) => {
    burst(x, y, 8, ["#e9dcf5", C.stone], 90, 60, 3.5, 0.4);
    shake = 0.5;
  },
  fuse: (x, y) => burst(x, y + BOMB_SIZE / 2, 6, [C.gold, "#fff"], 90, 100, 2.6, 0.4, 1),
  soak: (x, y) => burst(x, y, 6, ["#aaecff"], 80),
  blast: (x, y, n = BLAST_RADIUS) => {
    burst(x, y, 34, [C.gold, C.lava, "#fff", "#4a3352"], 330, 260, 5, 0.6);
    ring(x, y, n, C.gold);
    shake = 1.6;
  },
  rubble: (x, y) => burst(x, y, 9, [C.stone, C.stoneD], 170, 620, 5, 0.7),
  plateDown: (x, y) => burst(x, y, 4, [C.goldL], 60),
  plateUp: () => {},
  gassed: (x, y) => burst(x, y, 10, ["#b9f27c", C.gas], 60, -120, 5, 0.7),
  friend: (x, y) => {
    burst(x, y + 20, 14, [C.gem, "#ff9cc9"], 130, -60, 4, 0.9, 3);
    ring(x, y, 46, C.gem);
  },
  crush: (x, y) => {
    burst(x, y, 10, ["#fff", C.gold], 140, 160, 3.4, 0.6, 1);
    shake = 1.2;
  },
  blasted: (x, y) => {
    burst(x, y, 14, [C.lava, C.gold], 180);
    shake = 1.2;
  },
};
const cue = (c: Cue) => {
  if (c.type === "sound") play(c.name);
  else if (c.type === "fx") FX[c.name]?.(c.x, c.y, c.n);
  else if (c.type === "puff") burst(c.x, c.y, 3, ["#fff"], 40, -100, 4, 0.5);
};

/* ---------- draw ---------- */
const draw = (dt: number) => {
  time += dt;
  if (!back) paintBack();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(back!, 0, 0);
  shake = Math.max(0, shake - dt * 3.5);
  const sx = still ? 0 : (Math.random() - 0.5) * shake * 9,
    sy = still ? 0 : (Math.random() - 0.5) * shake * 9;
  g.setTransform(S * dpr, 0, 0, S * dpr, (OX + sx) * dpr, (OY + sy) * dpr);
  g.lineCap = "round";
  const top = Y(roof);
  /* torches */
  for (const x of level.heaps ? [] : [66, 336]) {
    const y = top + 44,
      f = Math.sin(time * 11 + x) * 2;
    const gl = g.createRadialGradient(x, y, 2, x, y, 58);
    gl.addColorStop(0, "rgba(255,190,80,.38)");
    gl.addColorStop(1, "rgba(255,190,80,0)");
    g.fillStyle = gl;
    g.fillRect(x - 60, y - 60, 120, 120);
    g.fillStyle = "#6d4327";
    g.fillRect(x - 2.5, y + 4, 5, 18);
    g.beginPath();
    g.moveTo(x - 6, y + 5);
    g.quadraticCurveTo(x - 6, y - 6, x + f, y - 15);
    g.quadraticCurveTo(x + 7, y - 4, x + 6, y + 5);
    g.closePath();
    g.fillStyle = "#ff9d2b";
    g.fill();
    oval(x, y + 1, 2.8, 4, "#fff0a3", false);
  }
  for (const d of sim.doors) {
    const b = flip(doorRect(d));
    /* one that slides down goes into the floor, not out of the picture */
    b.h = Math.min(b.h, Y(68) - b.y);
    if (b.h <= 0) continue;
    rr(g, b.x, b.y, b.w, b.h, 3);
    g.fillStyle = "#a8642e";
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = "#59627f";
    for (const t of [0.2, 0.7])
      b.h > b.w ? g.fillRect(b.x + 1, b.y + b.h * t, b.w - 2, 5) : g.fillRect(b.x + b.w * t, b.y + 1, 5, b.h - 2);
  }
  for (const c of sim.cracked) if (!c.gone) crackedWall(c);
  for (const i of sim.ice) if (!i.gone) iceDraw(i);
  /* a plate can stand on a pin: without the pin there is no plate */
  const plates = sim.plates.filter(
    ({ spec }) =>
      !sim.pins.some(
        (p) =>
          p.pulled &&
          !p.spec.angle &&
          p.spec.y + PIN_THICKNESS === spec.y &&
          p.spec.x <= spec.x &&
          p.spec.x + p.spec.w >= spec.x + spec.w,
      ),
  );
  for (const p of plates) {
    const x = p.spec.x,
      y = Y(p.spec.y),
      h = p.pressed ? 3 : 8;
    rr(g, x, y - h, p.spec.w, h, 3);
    g.fillStyle = p.pressed ? "#59d98c" : "#ff6d5a";
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
  }
  g.setLineDash([1, 7]);
  g.lineWidth = 3;
  for (const d of sim.doors)
    if (!d.latched)
      for (const p of d.plates) {
        if (!plates.includes(p)) continue;
        g.strokeStyle = p.pressed ? "#59d98c" : "rgba(255,255,255,.55)";
        g.beginPath();
        g.moveTo(p.spec.x + p.spec.w / 2, Y(p.spec.y + 8));
        g.lineTo(d.spec.x + d.spec.w / 2, Y(d.spec.y + d.spec.h / 2));
        g.stroke();
      }
  g.setLineDash([]);
  const groups = [...new Set(sim.pins.map((p) => p.group).filter(Boolean))];
  groups.forEach((n, i) => {
    const tied = sim.pins.filter((p) => p.group === n && !p.pulled).sort((a, b) => b.knob.y - a.knob.y);
    if (tied.length < 2) return;
    for (const [w, c] of [
      [6, C.ink],
      [3, ROPE[i % 4]],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      tied.forEach((p, j) => {
        const x = clamp(p.knob.x, 14, 388),
          y = Y(p.knob.y);
        if (j) {
          const q = tied[j - 1].knob;
          g.quadraticCurveTo((x + clamp(q.x, 14, 388)) / 2 + 10, (y + Y(q.y)) / 2 + 14, x, y);
        } else g.moveTo(x, y);
      });
      g.stroke();
    }
  });
  const sol = wayFrom(level, sim.pulled) ?? [],
    showHint = hintAge > 0;
  for (const p of sim.pins)
    if (!p.gone) pinDraw(p, p.group ? ROPE[groups.indexOf(p.group) % 4] : null, !p.pulled && mode === "play");
  gold.carpet(g, sim, Y, time);
  liquid("water");
  liquid("lava");
  for (const b of sim.bombs) {
    if (b.state === "gone") continue;
    const q = position(b.body),
      x = q.x,
      y = Y(q.y);
    if (b.state !== "wet") {
      g.setLineDash([3, 7]);
      g.strokeStyle = b.state === "lit" ? C.gold : "rgba(255,255,255,.35)";
      g.lineWidth = b.state === "lit" ? 4 : 2;
      g.beginPath();
      g.arc(x, y, BLAST_RADIUS, 0, TAU);
      g.stroke();
      g.setLineDash([]);
    }
    g.save();
    g.translate(x, y);
    g.rotate(-b.body.getAngle());
    const z = BOMB_SIZE,
      fl = b.state === "lit" && Math.floor(time * 14) % 2;
    rr(g, -z / 2, -z / 2, z, z, 3);
    g.fillStyle = fl ? "#ffd0a0" : b.state === "wet" ? "#6d7fa6" : "#d34a35";
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2.5;
    g.stroke();
    if (b.state === "wet") {
      g.beginPath();
      g.moveTo(0, -8);
      g.quadraticCurveTo(8, 2, 4.5, 5.5);
      g.quadraticCurveTo(0, 9, -4.5, 5.5);
      g.quadraticCurveTo(-8, 2, 0, -8);
      g.fillStyle = "#aaecff";
      g.fill();
    } else {
      g.fillStyle = "#ffe08a";
      g.fillRect(-z / 2 + 1.5, -5, z - 3, 10);
      poly(g, [
        [2, -9],
        [-6, 1.5],
        [-0.5, 1.5],
        [-2, 9],
        [6, -2],
        [0.5, -2],
      ]);
      g.fillStyle = C.ink;
      g.fill();
    }
    g.restore();
    if (b.state === "lit") burst(q.x, q.y + 14, 1, [C.gold, "#fff"], 60, 60, 2, 0.3, 1);
  }
  for (const b of sim.boulders) {
    const q = position(b.body),
      r = b.radius;
    g.save();
    g.translate(q.x, Y(q.y));
    g.rotate(-b.body.getAngle());
    oval(0, 0, r, r, "#8f8ba6");
    g.beginPath();
    g.arc(-3, -3, r * 0.68, 2.6, 5);
    g.strokeStyle = "#bdb9d0";
    g.lineWidth = 3.5;
    g.stroke();
    oval(r * 0.35, r * 0.3, 3.5, 2.8, "#6f6a88", false);
    oval(-r * 0.35, r * 0.45, 2.5, 2, "#6f6a88", false);
    g.restore();
  }
  if (sim.treasure) {
    const q = position(sim.treasure),
      m = sim.treasureMelting >= 0 ? clamp((sim.elapsed - sim.treasureMelting) / 0.5, 0, 1) : 0;
    if (m < 1) gem(q.x, Y(q.y), -sim.treasure.getAngle(), 1 - m * 0.7, 1 - m);
  }
  if (sim.friend) {
    const q = position(sim.friend),
      t = sim.friendState === "ko" ? clamp((sim.elapsed - sim.friendStateSince - 0.6) / 0.5, 0, 1) : 0;
    if (t < 1) cat(q.x, Y(q.y - FRIEND_RADIUS), sim.friendState === "idle" ? "" : sim.friendState, 1 - t * 0.6, 1 - t);
  }
  for (const f of sim.foes) {
    if (f.gone) continue;
    const since = sim.elapsed - f.since;
    let t = 0;
    if (f.state === "ko") t = clamp((since - 0.7) / 0.4, 0, 1);
    else if (f.state === "sink") t = clamp(since / 0.35, 0, 1);
    if (t >= 1 || (tagOf(f.body).removed && f.state === "idle")) continue;
    const q = position(f.body);
    goblin(q.x, Y(q.y - HERO_RADIUS), f.facing || 1, f.walking, f.state === "idle" ? "" : "ko", 1 - t * 0.6, 1 - t);
  }
  if (sim.hero) {
    const q = position(sim.hero),
      feet = q.y - HERO_RADIUS + gold.climb(sim, q.x, dt),
      ko = sim.heroState === "ko",
      t = ko ? clamp((sim.elapsed - sim.heroStateSince - 0.6) / 0.5, 0, 1) : 0,
      held = sim.heroMind.held,
      live = !sim.finished && !sim.dying && sim.heroState === "idle";
    if (t < 1)
      hero(
        q.x,
        Y(feet),
        sim.heroFacing || 1,
        sim.heroWalking,
        ko ? "ko" : sim.heroState === "excited" ? "happy" : "",
        live && held !== "no" && held !== "noWay",
        1 - t * 0.6,
        1 - t,
      );
    if (live && held !== "no" && sim.heroMind.wants && (held !== "noWay" || sim.pulled.length))
      thought(q.x, Y(feet), held);
  }
  gold.coins(g, sim, Y, S * dpr);
  gold.bar(g, sim, Y(54) + 7, dt, figures);
  liquid("gas");
  for (const r of rings) {
    r.t += dt * 2.6;
    g.globalAlpha = Math.max(0, 1 - r.t);
    g.strokeStyle = r.c;
    g.lineWidth = 5 * (1 - r.t) + 1;
    g.beginPath();
    g.arc(r.x, r.y, r.r * Math.min(1, 0.2 + r.t), 0, TAU);
    g.stroke();
  }
  rings = rings.filter((r) => r.t < 1);
  g.globalAlpha = 1;
  bits.draw(g, dt);
  if (showHint) {
    hintAge -= dt;
    sol.slice(0, hinted).forEach((id, i) => {
      const named = sim.pins.find((p) => p.id === id)!;
      for (const p of named.group ? sim.pins.filter((q) => q.group === named.group) : [named]) {
        if (p.pulled) continue;
        const x = clamp(p.knob.x, 20, 382),
          y = Y(p.knob.y);
        g.strokeStyle = "#fff";
        g.lineWidth = 4;
        g.beginPath();
        g.arc(x, y, 20 + Math.sin(time * 9) * 2, 0, TAU);
        g.stroke();
        oval(x - p.direction * 17, y - 19, 10, 10, "#fff");
        g.fillStyle = C.ink;
        g.font = "800 15px 'Baloo 2',sans-serif";
        g.textAlign = "center";
        g.fillText(figures(i + 1), x - p.direction * 17, y - 14);
      }
    });
  }
  if (mode === "ad" || (mode === "play" && level.id === ORDER[0] && !save.done[ORDER[0]] && !sim.pulled.length))
    handDraw();
};
let handAt = { x: 201, y: 500 },
  handPress = 0;
const handDraw = () => {
  if (mode === "play") {
    const p = sim.pins.find((q) => q.id === level.solution![0])!;
    handAt = { x: p.knob.x, y: Y(p.knob.y) };
    handPress = Math.max(0, Math.sin(time * 4));
  }
  g.save();
  g.translate(handAt.x - 10, handAt.y - 2);
  g.scale(0.85 - handPress * 0.1, 0.85 - handPress * 0.1);
  g.translate(-22, -5);
  g.fillStyle = "#fff";
  g.fill(HAND);
  g.strokeStyle = C.ink;
  g.lineWidth = 3.5;
  g.lineJoin = "round";
  g.stroke(HAND);
  g.restore();
};

/* ---------- screens ---------- */
const load = (id: string) => {
  level = levels[id];
  bits.clear();
  rings = [];
  pulls = [];
  hinted = 0;
  hintAge = 0;
  noWay = false;
  $("again").classList.remove("now");
  shake = 0;
  sim = new HeapSim(level, cue);
  gold.empty();
  const high = [
    ...(level.walls ?? []),
    ...(level.cracked ?? []),
    ...(level.doors ?? []),
    ...(level.pools ?? []),
    ...(level.vents ?? []),
    ...(level.ice ?? []),
    ...(level.heaps ?? []),
  ].map((q) => q.y + q.h);
  for (const p of sim.pins) high.push(p.knob.y + 16);
  for (const b of sim.boulders) high.push(position(b.body).y + b.radius);
  for (const f of level.actors.foes ?? []) high.push(f.y + 40);
  /* a tower full of gold needs no room for torches: it is as big as the screen */
  roof = clamp(Math.max(...high) + (level.heaps ? 30 : 74), 400, 714);
  document.body.classList.toggle("day", !!level.heaps);
  size();
};
const pull = (id: string) => {
  const at = stepOf(sim);
  if (sim.pull(id)) pulls.push({ id, at });
};
const go = (id: string) => {
  wake();
  /* a restart after a pull is a try too */
  tried = tried.id === id && !sim.outcome?.won ? { id, n: tried.n + (pulls.length ? 1 : 0) } : { id, n: 1 };
  load(id);
  mode = "play";
  save.last = id;
  store();
  show("menu", false);
  show("card", false);
  show("ad", false);
  show("hud", true);
  show("hint", true);
  const name = `${figures(label(id))} ${t(level.name)}`;
  $("name").textContent = name;
  between.played(name, id);
  $("odd").textContent = t("Guessing wins {odds}", { odds: pct(id) });
  $("tip").textContent = cat4(t(level.hint ?? ""));
};
const cat4 = (t: string) => t.replace("friend", "cat");
const WHY: Record<string, { lost: string }> = {
  [POOR.lava]: { lost: "The lava melted too many coins" },
  [POOR.goblin]: { lost: "The goblin kept too many coins" },
  [POOR.drain]: { lost: "Too many coins went down the drain" },
  [POOR.short]: { lost: "Too few coins reached him" },
  "Nothing left to pull.": { lost: "He cannot get there now" },
  "Settled short of the goal.": { lost: "He cannot get there now" },
  "The hero got cooked.": { lost: "He got cooked" },
  "The goblin got the hero.": { lost: "The goblin got him" },
  "The treasure melted.": { lost: "The gem melted" },
  "The treasure went down the drain.": { lost: "The gem went down the drain" },
  "Flattened by a boulder.": { lost: "Flattened by a boulder" },
  "He breathed the gas.": { lost: "He breathed the gas" },
  "Too close to the blast.": { lost: "Too close to the blast" },
  "The goblin got your friend.": { lost: "The goblin got your cat" },
  "Your friend breathed the gas.": { lost: "Your cat breathed the gas" },
  "Your friend got cooked.": { lost: "Your cat got cooked" },
  "Your friend was flattened.": { lost: "Your cat was flattened" },
  "Your friend was too close to the blast.": { lost: "Your cat was too close to the blast" },
};
/** Why it was lost, in English: that is also what comes with a try that is sent to us. */
const why = (reason: string) => WHY[reason]?.lost ?? cat4(reason).replace(/\.$/, "");
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && sim.outcome?.won) over();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  show("hud", false);
  show("card", false);
  show("ad", false);
  show("menu", true);
  list.paint();
  /* whoever had finished the game sees that there is more */
  const after = (old: number) => chapters.slice(old).flatMap((c) => c.levels),
    done = (id: string) => save.done[id],
    news = NEWS.find((q) => ORDER.slice(0, -after(q.old).length).every(done) && !after(q.old).some(done));
  if (news) $("total").insertAdjacentHTML("afterbegin", `${t(news.say, { n: after(news.old).length })}<br>`);
  tellUpdated(save, $("chapters"));
};
const list = levelList(chapters, levels, () => save.done, pct, go),
  { label } = list;
const heapOf = (l: HeapLevel) => (l.heaps ?? []).reduce((n, h) => n + h.count, 0);
const over = () => {
  const o = sim.outcome!,
    id = level.id,
    c = $("card");
  mode = "over";
  between.way?.(id, packed(thisTry()));
  const i = ORDER.indexOf(id),
    next = ORDER[i + 1];
  if (o.won) {
    const n = Math.max(1, o.stars - (hinted ? 1 : 0));
    save.done[id] = Math.max(save.done[id] ?? 0, n);
    markWon(save, id);
    store();
    const all = ORDER.every((q) => save.done[q]);
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(all && !next ? "You finished the ad" : n < 2 ? "Got there" : n < 3 ? "Nicely done" : "Perfect")}</h2><p>${level.heaps ? `${t("{n} of {all} coins.", { n: sim.got, all: heapOf(level) })} ` : ""}${hinted ? `${t("The hint cost you one star.")} ` : ""}${t("Pulling pins at random wins this level {odds} of the time.", { odds: pct(id) })}</p>${next ? `<button class="go" id="nx">${t("Next level")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Levels")}</button></div>${sendable()}`;
    if (next) $("nx").onclick = () => go(next);
  } else {
    between.lost();
    c.innerHTML = `<h2>${t(why(o.reason))}</h2><p>${wayFrom(level, sim.pulled) ? t("Those were the right pins, but too soon. Let it all come to rest before you pull the next one.") : t(level.parPins === 1 ? "The right order exists. It takes 1 pull." : "The right order exists. It takes {n} pulls.", { n: level.parPins })}</p><button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="hn">${t("Show me a pull")}</button><button id="lv">${t("Levels")}</button></div>${tried.n >= STUCK ? sendable() : ""}`;
  }
  $("ag").onclick = () => go(id);
  $("lv").onclick = menu;
  const h = document.getElementById("hn");
  if (h)
    h.onclick = () => {
      go(id);
      hint();
    };
  const s = document.getElementById("send");
  if (s) s.onclick = send;
  show("card", true);
  $(o.won && next ? "nx" : "ag").focus({ preventScroll: true });
};

/* ---------- send a try, and watch one ---------- */
/** Lost this often, somebody may want to say so. */
const STUCK = 3,
  SEND = `<button class="send" id="send">${t("Send us this try")}</button>`,
  /** A try that is sent, or can't be, has no button. */
  sendable = () =>
    sendTo && sent !== pulls && chapters.slice(0, sends).some((c) => c.levels.includes(level.id)) ? SEND : "";
let sent: Try["pulls"] | null = null;
/** What was just played. */
const thisTry = (): Try => ({
  level: level.id,
  pulls,
  end: stepOf(sim),
  stars: sim.outcome?.won ? sim.outcome.stars : 0,
  tries: tried.n,
  hints: hinted,
  rules: rulesOf(level.id),
});
const send = () => {
  const o = sim.outcome!,
    id = level.id,
    it = thisTry(),
    words = wordsOf(it, level, `${label(id)} ${level.name}`, o.won ? "" : why(o.reason)),
    mine = pulls;
  sendCard({ to: sendTo, words: () => words, packed: () => packed(it), sent: () => (sent = mine), back: over });
};
/** Plays a try again. It counts for nothing here. */
const watch = (it: Try) => {
  load(it.level);
  shown = it;
  mode = "show";
  overAt = 0;
  tried = { id: "", n: 0 };
  show("menu", false);
  show("card", false);
  show("ad", false);
  show("hud", true);
  show("hint", false);
  $("name").textContent = `${figures(label(it.level))} ${t(level.name)}`;
  $("odd").textContent = t("Somebody's try");
  $("tip").textContent = t("You are watching how somebody else did it");
};
const watched = (it: Try) => {
  const o = sim.outcome,
    same = !!o && (o.won ? o.stars : 0) === it.stars;
  mode = "over";
  const says = [
    it.tries === 1
      ? t(it.hints ? "On the first try, with hints." : "On the first try, without hints.")
      : t(it.hints ? "After {n} tries, with hints." : "After {n} tries, without hints.", { n: it.tries }),
  ];
  if (!same) {
    says.push(
      it.stars
        ? t("For them it ended differently: they got there with {n} of 3 stars.", { n: it.stars })
        : t("For them it ended differently: they did not get there."),
    );
    if (it.rules !== rulesOf(it.level)) says.push(t("The game has changed since."));
  }
  $("card").innerHTML =
    `<h2>${t(!o ? "Nothing more happens" : o.won ? "Got there" : why(o.reason))}</h2><p>${says.join(" ")}</p><button class="go" id="me">${t("Play it yourself")}</button><div class="two"><button id="ag">${t("Watch again")}</button><button id="lv">${t("Levels")}</button></div>`;
  $("me").onclick = () => go(it.level);
  $("ag").onclick = () => watch(it);
  $("lv").onclick = menu;
  show("card", true);
  $("me").focus({ preventScroll: true });
};
/** The try in the address, once: after that the page is the game again. */
const fromLink = () => {
  if (!location.hash.startsWith("#try=")) return false;
  const it = readTry(location.hash, levels);
  history.replaceState(null, "", location.pathname + location.search);
  if (it) watch(it);
  return !!it;
};
addEventListener("hashchange", fromLink);
/* every right order wins when things come to rest between the pulls, see test.mjs: whoever loses with one was too quick */
const stuckWords = () =>
    t(
      wayFrom(level, sim.pulled)
        ? "The right pins, but too soon. Restart, and wait in between"
        : "He cannot get there now. Restart and try another pin",
    ),
  /** Nothing moves any more, and no order that begins with these pulls gets him there. */
  stuck = () => {
    if (!pulls.length || sim.finished || sim.dying || sim.winLatchedAt !== null || sim.enough) return false;
    const way = wayFrom(level, sim.pulled),
      since = (stepOf(sim) - pulls[pulls.length - 1].at) * STEP;
    if ((way && sim.pulled.length < way.length) || since < 2) return false;
    /* some liquid never lies quite still. After the right pulls that may be what he waits for */
    return sim["calmFrames"] > 60 || (!way && since > 8 && !sim.heroWalking);
  };
const hint = () => {
  if (mode !== "play") return;
  const way = wayFrom(level, sim.pulled);
  /* a hint only helps from here if there is still a way */
  if (stuck() || sim.winLatchedAt !== null || (way && sim.pulled.length >= way.length)) {
    $("tip").textContent = stuck() ? stuckWords() : t("All the right pins are out. Wait for it");
    return;
  }
  if (!way) {
    $("tip").textContent = t("That pull was a wrong turn. Restart for a hint");
    return;
  }
  hinted = Math.min(way.length, Math.max(hinted, sim.pulled.length) + 1);
  hintAge = 5;
  $("tip").textContent = t("Ringed pins are the right order. Hints cost one star");
};

/* The fake ad: he studies the right pin, then pulls the other one. */
const startAd = () => {
  load(ORDER[0]);
  tried = { id: "", n: 0 };
  mode = "ad";
  adT = 0;
  show("menu", false);
  show("hud", false);
  show("card", false);
  show("ad", true);
  $("cap").textContent = t("Only 2% can get the gem");
};
const adStep = (dt: number) => {
  adT += dt;
  const right = sim.pins.find((p) => p.id === level.solution![0])!,
    wrong = sim.pins.find((p) => p.id !== level.solution![0])!;
  const to = (p: Pin) => ({ x: p.knob.x, y: Y(p.knob.y) }),
    rest = { x: 210, y: 520 };
  const mix = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => {
    t = clamp(t, 0, 1);
    t = t * t * (3 - 2 * t);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  handAt = adT < 2.6 ? mix(rest, to(right), (adT - 0.6) / 1) : mix(to(right), to(wrong), (adT - 2.6) / 0.7);
  handPress = adT > 1.7 && adT < 2.5 ? Math.abs(Math.sin(adT * 9)) * 0.7 : adT > 3.5 && adT < 3.8 ? 1 : 0;
  if (adT > 2.2) $("cap").textContent = t("Yes! That one!");
  if (adT > 2.8) $("cap").textContent = t("NO! Not that one!");
  if (adT > 3.6 && !sim.pulled.length) sim.pull(wrong.id);
  if (sim.dying || sim.outcome) $("cap").textContent = t("Why are they always like this");
  if ((sim.outcome && adT > 5.5 && (overAt += dt) > 1.3) || adT > 14) yourTurn();
};
const yourTurn = () => {
  overAt = 0;
  save.seen = true;
  store();
  show("ad", false);
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. The odds are real too: every pull order of every level was tried and counted.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  $("st").onclick = () => go(ORDER[0]);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input ---------- */
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play") return;
  const x = (e.clientX - OX) / S,
    y = roof + 21 - (e.clientY - OY) / S,
    p = sim.pinAt({ x, y });
  if (p) pull(p.id);
});
addEventListener("pointerup", wake);
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (mode === "play") {
    const n = +k;
    const open = sim.pins.filter((p) => !p.pulled);
    if (n >= 1 && open[n - 1]) pull(open[n - 1].id);
    else if (k === "h") hint();
  }
  if (k === "r" && (mode === "play" || mode === "over")) go(level.id);
  if (k === "escape" && mode !== "ad") menu();
});
$("home").onclick = menu;
$("again").onclick = () => (mode === "show" ? watch(shown!) : go(level.id));
$("hint").onclick = hint;
$("take").onclick = () => mode === "play" && pull(TAKE);
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  overAt = 0;
  startAd();
};
addEventListener("resize", size);

/* ---------- loop ---------- */
let acc = 0;
/** Steps to do at once while watching: somebody who thinks for a minute is not worth watching for a minute. */
const hurry = (t: Try) => {
  const now = stepOf(sim),
    next = t.pulls.find((p) => p.at >= now)?.at ?? now,
    since = now - (t.pulls.filter((p) => p.at < now).at(-1)?.at ?? -1e9);
  return since > 3 / STEP && next - now > 1 / STEP ? 8 : 1;
};
const tick = (dt: number) => {
  if (mode === "ad") adStep(dt);
  if (mode !== "menu") {
    acc = Math.min(acc + dt, 0.1);
    while (acc >= STEP) {
      if (mode === "show") for (let i = hurry(shown!); i > 0; i--) (follow(sim, shown!), sim.frame());
      else sim.frame();
      acc -= STEP;
    }
  }
  /* he would stand there for ever: say so, and show the way out */
  if (mode === "play" && !noWay && stuck()) {
    noWay = true;
    $("tip").textContent = stuckWords();
    $("again").classList.add("now");
  }
  const may = mode === "play" && sim.enough;
  if (may) $("take").textContent = t("Take {n} coins and go", { n: sim.got });
  show("take", may);
  show("tip", !may);
  if (mode === "play" && sim.outcome) {
    overAt += dt;
    if (overAt > (sim.outcome.won ? 1.5 : 0.7)) {
      overAt = 0;
      over();
    }
  } else if (mode === "play") overAt = 0;
  if (mode === "show" && (sim.outcome || stepOf(sim) > shown!.end + 2 / STEP) && (overAt += dt) > 1.5) {
    overAt = 0;
    watched(shown!);
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
const start = async () => {
  try {
    save = { ...save, ...JSON.parse(kept("pullpin") || "{}") };
  } catch {
    /* unreadable save: start fresh */
  }
  await fonts();
  size();
  load(ORDER[0]);
  if (fromLink()) {
    /* watching */
  } else if (save.seen) menu();
  else startAd();
  frames(tick);
};
/* Back button of the Android app: true if the game used it */
Object.assign(window, {
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    menu();
    return true;
  },
});
Object.assign(window, {
  pin: {
    get sim() {
      return sim;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    go,
    menu,
    tick,
    hint,
    startAd,
    ORDER,
    levels,
    reasons: Object.keys(WHY),
    view: () => ({ OX, OY, S, roof }),
  },
});
start();
