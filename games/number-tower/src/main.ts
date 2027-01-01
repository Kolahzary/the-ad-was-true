// Number tower: drawing, sound and menus. The rules and the levels are in vendor/actual-gameplay.
import {
  TowerSim,
  daily,
  enter,
  options,
  solve,
  startState,
  thingValue,
  type Beat,
  type Room,
  type Thing,
  type TowerLevel,
  type TowerState,
} from "../../../vendor/actual-gameplay/sim/tower";
import {
  C,
  TAU,
  bricks,
  cage,
  cat,
  clamp,
  fights,
  figure,
  hand,
  hero,
  key,
  padlock,
  pen,
  rr,
  spot,
  tall,
  thing,
  type Mood,
} from "./art";
import { ahead, tooLate } from "./ahead";
import {
  $,
  figures,
  fonts,
  frames,
  keep,
  kept,
  leaving,
  levelList,
  makeBits,
  makeSound,
  midi,
  percent,
  settle as calm,
  show,
  starRow,
  still,
  t,
  type Chapter,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import data from "./levels.gen.json";

const { chapters, levels, odds } = data as unknown as {
  chapters: Chapter[];
  levels: Record<string, TowerLevel>;
  odds: Record<string, number>;
};
const ORDER = chapters.flatMap((c) => c.levels);

/* somebody who had done all there was, and that was these many, sees that there are more */
const OLD = [32, 47];

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  known: string[];
  day: string;
  dayStars: number;
}
interface P {
  x: number;
  y: number;
}
let save: Save = { done: {}, seen: false, known: [], day: "", dayStars: 0 };
let sim: TowerSim,
  level: TowerLevel,
  st: TowerState,
  mode: Mode = "menu",
  id = ORDER[0],
  today = "",
  dayOdds = 0;
let hist: number[] = [],
  path: P[] = [],
  home: P = { x: 0, y: 0 },
  drag: P | null = null,
  held = false,
  queued = -1,
  hinted = false,
  ring = -1,
  lossCause = "";
/** Rooms that a falling tower has squashed, and the towers that lie on the next one. */
let flat = new Set<number>(),
  fallen = new Set<number>();
let gone = new Set<string>(),
  beatNow: Beat | null = null,
  fired = false,
  shake = 0,
  bump = 0,
  overAt = 0,
  adT = 0,
  tipT = 0,
  laugh = false;
const bits = makeBits();
let pops: { x: number; y: number; s: string; c: string; t: number }[] = [],
  flung: { th: Thing; k: number; x: number; y: number; t: number }[] = [];
const store = () => keep("numtower", JSON.stringify(save));
const pct = (p: number) => {
  const v = p * 100;
  return percent(v >= 10 ? Math.round(v) : v >= 1 ? Math.round(v * 10) / 10 : +v.toPrecision(1));
};
const oddsNow = () => (today ? dayOdds : (odds[id] ?? 0));

/* ---------- sound ---------- */
const { wake, tone, hiss } = makeSound({
  volume: 0.3,
  step: 0.145,
  note: (bar, tone) => {
    const i = bar % 16,
      c = (bar >> 4) % 4,
      root = [48, 53, 45, 55][c],
      third = c === 2 ? 3 : 4;
    if (i % 4 === 0) tone(midi(root - (i % 8 ? 5 : 12)), 0.22, "triangle", 0.34, midi(root - (i % 8 ? 5 : 12)));
    if (i % 4 === 2)
      for (const n of [0, third, 7]) tone(midi(root + 12 + n), 0.09, "triangle", 0.1, midi(root + 12 + n));
    if (bar & 64 && [0, 3, 6, 8, 11, 14].includes(i)) {
      const n = root + 24 + [7, 12, third, 7, 9, third][[0, 3, 6, 8, 11, 14].indexOf(i)];
      tone(midi(n), 0.2, "sine", 0.17, midi(n));
    }
  },
});
const run = (ns: number[], gap: number, d: number, v: number, type: OscillatorType = "triangle") =>
  ns.forEach((n, i) => tone(midi(n), d, type, v, midi(n), i * gap));
const SOUND: Record<string, () => void> = {
  step: () => {
    for (let i = 0; i < 3; i++) hiss(0.05, 0.22, 700 + i * 90, 1.5, 400, i * 0.13);
  },
  hit: () => {
    hiss(0.12, 0.5, 2800, 2, 900);
    tone(140, 0.2, "sine", 0.5, 45);
    tone(1250, 0.14, "square", 0.05, 900);
  },
  gain: () => run([72, 76, 79], 0.05, 0.16, 0.2),
  times: () => run([72, 76, 79, 84, 88], 0.045, 0.18, 0.2),
  drain: () => {
    hiss(0.25, 0.3, 1800, 2, 500);
    tone(420, 0.3, "sawtooth", 0.1, 130);
  },
  flip: () => run([84, 79, 86, 81], 0.05, 0.14, 0.16, "sine"),
  item: () => run([88, 95], 0.07, 0.22, 0.18, "sine"),
  unlock: () => {
    hiss(0.06, 0.4, 3200, 4);
    hiss(0.2, 0.3, 1500, 1, 400, 0.1);
  },
  break: () => {
    hiss(0.35, 0.6, 500, 0.6, 140);
    tone(300, 0.6, "sawtooth", 0.1, 60, 0.1);
  },
  tips: () => {
    hiss(0.6, 0.25, 300, 1, 900);
    tone(120, 0.65, "sawtooth", 0.07, 70);
  },
  crash: () => {
    hiss(0.7, 0.8, 700, 0.5, 90);
    hiss(0.25, 0.5, 2400, 1, 500, 0.04);
    tone(95, 0.5, "sine", 0.55, 34);
  },
  no: () => tone(190, 0.12, "square", 0.08, 140),
  pick: () => tone(520, 0.08, "sine", 0.18, 820),
  undo: () => run([76, 71], 0.06, 0.12, 0.16),
  win: () => run([67, 72, 76, 79, 76, 79, 84], 0.09, 0.26, 0.26),
  lose: () => run([62, 60, 57, 53], 0.16, 0.28, 0.24),
};
const play = (n: string) => SOUND[n]?.();

/* ---------- where everything is: 402 points wide, y down, as tall as the screen allows ---------- */
const cv = $("cv") as HTMLCanvasElement,
  W = 402,
  WALL = 8,
  STEPS = 16;
let S = 1,
  OX = 0,
  OY = 0,
  VH = 600,
  dpr = 1,
  cellW = 100,
  cellH = 100,
  left = 80,
  base = 500,
  ground = 516,
  F = 1,
  back: HTMLCanvasElement | null = null,
  /** one picture for each tower that can fall, otherwise one for all of it */
  fronts: HTMLCanvasElement[] = [],
  gap = 0;
/** From the left wall of the first tower to the right wall of the last. */
const broad = () => level.w * cellW + (level.w - 1) * gap;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  back = null;
  fronts = [];
  if (!level) return;
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0,
    H = innerHeight - sat - 62 - 74,
    extra = 30 + STEPS + 58;
  S = Math.min(innerWidth / W, H / (level.h * 84 + extra), 1.7);
  VH = H / S;
  OX = (innerWidth - W * S) / 2;
  OY = sat + 62;
  gap = !level.falls ? 0 : level.w > 2 ? 27 : 36;
  cellW = Math.min(level.w === 1 ? 210 : 170, (306 - gap * (level.w - 1)) / level.w);
  cellH = clamp((VH - extra) / level.h, 84, Math.min(168, cellW * 1.45));
  ground = Math.min(VH - 30, (VH + level.h * cellH + extra) / 2);
  base = ground - STEPS;
  left = 80 + (306 - broad()) / 2;
  F = clamp(Math.min(cellW / 104, cellH / 88), 1, 1.65);
  home = { x: Math.min(44, left - 38), y: ground };
  if (sim) {
    path = [];
  }
};
const col = (i: number) => i % level.w,
  row = (i: number) => Math.floor(i / level.w),
  floorY = (i: number) => base - row(i) * cellH - WALL / 2,
  roomX = (i: number) => left + col(i) * (cellW + gap);
/** How many floors a tower has, and on which room it falls: the one beside its top floor. */
const high = (c: number) => level.rooms.filter((r, i) => r && col(i) === c).length,
  target = (c: number) => (high(c) - 1) * level.w + c + 1,
  last = () => level.w - 1;
/** The corner a tower tips over, and how far it leans now. */
const corner = (c: number): P => ({ x: roomX(c) + cellW + 4, y: base });
const leans = (c: number): number => {
  if (!level.falls || c < 0 || c >= last()) return 0;
  const most = Math.asin(Math.min(0.5, (gap + 20) / (high(c) * cellH))) + (fallen.has(c + 1) ? leans(c + 1) : 0),
    b = sim?.beat;
  if (fallen.has(c)) return most;
  if (b?.kind === "fall" && b.tower === c) {
    const t = sim.beatProgress / FALLS;
    return t < 1 ? most * t * t * t : most;
  }
  /* one room left: it is about to go */
  const rest = level.rooms.filter((r, i) => r && col(i) === c && !hist.includes(i) && !flat.has(i)).length;
  return rest === 1 && !still ? Math.sin(pen.time * 7) * 0.006 + 0.012 : 0;
};
/** A point in a tower, where it is now that the tower leans. */
const leant = (c: number, p: P): P => {
  const a = leans(c);
  if (!a) return p;
  const o = corner(c),
    x = p.x - o.x,
    y = p.y - o.y;
  return { x: o.x + x * Math.cos(a) - y * Math.sin(a), y: o.y + x * Math.sin(a) + y * Math.cos(a) };
};
/** The part of the beat after which a falling tower has landed. */
const FALLS = 0.6;
const stand = (i: number): P => leant(col(i), { x: roomX(i) + WALL / 2 + (cellW - WALL) * 0.17, y: floorY(i) });
/** The same, in a tower that stands upright: for what is drawn in the tower's own leaning picture. */
const foot = (i: number) => roomX(i) + WALL / 2 + (cellW - WALL) * 0.17;
const slot = (i: number, n: number) =>
  roomX(i) + WALL / 2 + (cellW - WALL) * (level.rooms[i]!.things.length > 1 ? [0.45, 0.79][n] : 0.64);
const roomAt = (x: number, y: number) => {
  const c = Math.floor((x - left + gap / 2) / (cellW + gap)),
    r = Math.floor((base - y) / cellH);
  return c >= 0 && c < level.w && r >= 0 && r < level.h ? r * level.w + c : -1;
};
/* the first chapter is the ad: every floor is open from outside, so there are no ladders */
const asAd = () => level.entries.length === level.rooms.length;
const linked = (a: number, b: number) =>
  !asAd() &&
  b >= 0 &&
  b < level.rooms.length &&
  !!level.rooms[a] &&
  !!level.rooms[b] &&
  (Math.abs(a - b) === level.w || (Math.abs(a - b) === 1 && row(a) === row(b))) &&
  !level.walls.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
const near = (i: number) => {
  const all = [i - 1, i + 1, i - level.w, i + level.w].filter((j) => linked(i, j));
  /* up a tower that has fallen, and in through the hole */
  for (const c of fallen) {
    const top = target(c) - 1;
    if (i === top) all.push(top + 1);
    if (i === top + 1) all.push(top);
  }
  return all;
};
/** A cleared room right beside this one, with a closed wall or floor in between. */
const walledOff = (i: number) =>
  [i - 1, i + 1, i - level.w, i + level.w].some(
    (j) => hist.includes(j) && (Math.abs(i - j) === level.w || row(i) === row(j)) && !linked(i, j),
  );
/** The way from where he stands to a room, through rooms he has cleared. */
const route = (from: number | null, to: number): P[] => {
  if (asAd()) return [from === null ? home : stand(from), stand(to)];
  const been = new Set([...hist, ...flat]),
    outside = (i: number) => level.entries.includes(i),
    prev = new Map<number, number>(),
    start = from ?? -1,
    line = [start];
  prev.set(start, start);
  while (line.length) {
    const i = line.shift()!;
    if (i === to) break;
    const next = i < 0 ? level.entries : [...near(i), ...(outside(i) ? [-1] : [])];
    for (const j of next)
      if (!prev.has(j) && (j < 0 || j === to || been.has(j))) {
        prev.set(j, i);
        line.push(j);
      }
  }
  const way: number[] = [];
  for (let i = to; ; i = prev.get(i)!) {
    way.unshift(i);
    if (i === start || !prev.has(i)) break;
  }
  const pts: P[] = [];
  way.forEach((i, n) => {
    if (i >= 0) {
      const s = stand(i);
      if (way[n - 1] === -1) pts.push({ x: s.x, y: ground });
      pts.push(s);
      if (way[n + 1] === -1) pts.push({ x: s.x, y: ground });
    } else if (n === 0) pts.push(home);
  });
  return pts;
};
const along = (p: P[], t: number): P & { dx: number } => {
  const len = p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.y - p[i].y)),
    all = len.reduce((a, b) => a + b, 0);
  let d = clamp(t, 0, 1) * all;
  for (let i = 0; i < len.length; i++) {
    if (d <= len[i] || i === len.length - 1) {
      const k = len[i] ? d / len[i] : 1;
      return { x: p[i].x + (p[i + 1].x - p[i].x) * k, y: p[i].y + (p[i + 1].y - p[i].y) * k, dx: p[i + 1].x - p[i].x };
    }
    d -= len[i];
  }
  return { ...p[p.length - 1], dx: 0 };
};

const paintBack = () => {
  back = document.createElement("canvas");
  back.width = cv.width;
  back.height = cv.height;
  const c = back.getContext("2d")!,
    w = innerWidth,
    h = innerHeight;
  c.scale(dpr, dpr);
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#6cc7f7");
  sky.addColorStop(0.75, "#d3f1ff");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const gy = OY + ground * S;
  c.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < 6; i++) {
    const x = spot(i, 9) * w,
      y = OY + spot(i, 5) * (gy - OY) * 0.6,
      r = (13 + spot(i, 2) * 14) * S;
    c.beginPath();
    c.ellipse(x, y, r * 2, r * 0.8, 0, 0, TAU);
    c.ellipse(x - r * 0.6, y - r * 0.5, r * 0.9, r * 0.8, 0, 0, TAU);
    c.ellipse(x + r * 0.6, y - r * 0.4, r * 0.8, r * 0.7, 0, 0, TAU);
    c.fill();
  }
  for (const [hill, high, seed] of [
    ["#a9dcae", 120, 1],
    ["#7fc983", 66, 7],
  ] as [string, number, number][]) {
    c.fillStyle = hill;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8)
      c.lineTo(
        x,
        gy -
          (high * 0.55 + Math.sin(x / (86 * S) + seed) * high * 0.3 + Math.sin(x / (37 * S) + seed * 3) * high * 0.1) *
            S,
      );
    c.lineTo(w, h);
    c.fill();
  }
  c.fillStyle = "#6fbf4f";
  c.fillRect(0, gy - 4 * S, w, h);
  c.fillStyle = "#8ed767";
  c.fillRect(0, gy - 4 * S, w, 7 * S);
  c.fillStyle = "rgba(40,110,30,.25)";
  for (let i = 0; i < 46; i++) c.fillRect(spot(i, 21) * w, gy + 12 * S + spot(i, 22) * (h - gy), 7 * S, 2.5 * S);
};
/** The stone parts, drawn once. Rooms change colour behind them. willReadFrequently keeps this picture off the graphics chip: some drivers start a new canvas with an old frame in it, which then shows through. */
const sheet = () => {
  const front = document.createElement("canvas");
  front.width = cv.width;
  front.height = cv.height;
  const c = front.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr);
  fronts.push(front);
  return c;
};
const steps = (c: CanvasRenderingContext2D, x: number) => {
  for (let n = 0; n < 3; n++) {
    rr(x - 16, base + n * 6 - 2, 32, 7, 1, c);
    c.fillStyle = ["#fbecc4", "#efdcaa", "#dcc48b"][n];
    c.fill();
    c.strokeStyle = C.ink;
    c.lineWidth = 2;
    c.stroke();
  }
};
const planks = (c: CanvasRenderingContext2D, i: number) => {
  const y = floorY(i),
    x = roomX(i) + 3;
  c.fillStyle = "#7a4a22";
  rr(x, y, cellW - 6, WALL, 1, c);
  c.fill();
  for (let n = 0, q = (cellW - 6) / 4; n < 4; n++) {
    rr(x + n * q + 0.8, y + (n % 2), q - 1.6, 7, 1, c);
    c.fillStyle = n % 2 ? "#c98a4b" : "#b5763a";
    c.fill();
    c.strokeStyle = C.ink;
    c.lineWidth = 1.8;
    c.stroke();
  }
  c.beginPath();
  const m = x + cellW * 0.52;
  c.moveTo(m, y);
  c.lineTo(m + 5, y + 3);
  c.lineTo(m + 1, y + 5);
  c.lineTo(m + 7, y + 8);
  c.strokeStyle = C.ink;
  c.lineWidth = 2;
  c.stroke();
};
const crenels = (c: CanvasRenderingContext2D, x0: number, wide: number, top: number) => {
  bricks(c, x0, top - 6, wide, 10);
  for (let x = x0, n = 0; x < x0 + wide - 8; x += 18, n++) if (n % 2 === 0) bricks(c, x, top - 15, 14, 10);
};
/** One tower of a row: it leans as a whole, so it is a picture of its own. */
const paintTower = (k: number) => {
  const c = sheet(),
    n = high(k),
    x = roomX(k),
    top = base - n * cellH,
    /* the giant stands on the roof, under the open sky */
    roofless = k === last();
  bricks(c, x - 8, base - 4, cellW + 16, STEPS + 4);
  for (let f = 1; f < n; f++) {
    const i = f * level.w + k;
    if (level.rooms[i]!.max === undefined) bricks(c, x - 4, floorY(i), cellW + 8, WALL);
  }
  for (let f = 0; f < n; f++) if (level.rooms[f * level.w + k]!.max !== undefined) planks(c, f * level.w + k);
  for (let f = 0; f < n - (roofless ? 1 : 0); f++)
    for (const wx of [x, x + cellW]) bricks(c, wx - 4, base - (f + 1) * cellH - 4, WALL, cellH + 4);
  if (roofless) {
    const y = base - (n - 1) * cellH;
    bricks(c, x - 10, y - 4, cellW + 20, 9);
    for (const wx of [x - 10, x + cellW - 4]) bricks(c, wx, y - 14, 14, 11);
  } else crenels(c, x - 8, cellW + 16, top);
  steps(c, x + WALL / 2 + (cellW - WALL) * 0.17);
  if (!k) return;
  /* where the one before will land, the wall has had enough already */
  const y = floorY(target(k - 1)) - cellH * 0.62;
  c.strokeStyle = C.ink;
  c.lineWidth = 1.7;
  c.beginPath();
  for (const [a, b] of [
    [-3, -16],
    [4, -9],
    [3, 14],
    [-3, 11],
  ]) {
    c.moveTo(x, y);
    c.lineTo(x + a * 0.4, y + b * 0.45);
    c.lineTo(x + a, y + b);
  }
  c.stroke();
};
const paintFront = () => {
  if (level.falls) {
    for (let k = 0; k < level.w; k++) paintTower(k);
    return;
  }
  const c = sheet();
  const wide = level.w * cellW,
    top = base - level.h * cellH,
    door = Math.min(56, cellH - 24);
  bricks(c, left - 8, base - 4, wide + 16, STEPS + 4);
  for (let r = 1; r < level.h; r++)
    for (let k = 0; k < level.w; k++) {
      const i = r * level.w + k,
        y = base - r * cellH - 4,
        x = left + k * cellW;
      if (level.rooms[i]?.max === undefined) bricks(c, x - 4, y, cellW + 8, WALL);
    }
  level.rooms.forEach((r, i) => r?.max !== undefined && planks(c, i));
  for (let r = 0; r < level.h; r++)
    for (let k = 0; k <= level.w; k++) {
      const i = r * level.w + k,
        y = base - (r + 1) * cellH,
        open = k === 0 ? asAd() : k < level.w && linked(i - 1, i);
      bricks(c, left + k * cellW - 4, y - 4, WALL, open ? cellH - door : cellH + 4);
      /* a wooden beam over every doorway: a closed wall has none, and that is easy to miss on a small phone */
      if (open && k > 0) {
        rr(left + k * cellW - 11, y + cellH - door - 7, 22, 7, 2, c);
        c.fillStyle = "#c98a4b";
        c.fill();
        c.strokeStyle = C.ink;
        c.lineWidth = 2;
        c.stroke();
      }
    }
  crenels(c, left - 8, wide + 16, top);
  if (!asAd()) for (const i of level.entries) steps(c, stand(i).x);
};
const ladder = (x: number, y0: number, y1: number) => {
  const g = pen.g;
  for (const [w, c] of [
    [6, C.ink],
    [2.8, "#d9a05a"],
  ] as [number, string][]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x - 9, y0);
    g.lineTo(x - 9, y1);
    g.moveTo(x + 9, y0);
    g.lineTo(x + 9, y1);
    for (let y = y0 - 8; y > y1 + 2; y -= 11) {
      g.moveTo(x - 9, y);
      g.lineTo(x + 9, y);
    }
    g.stroke();
  }
};

/* ---------- effects ---------- */
const { burst } = bits;
const drawBits = (dt: number) => {
  const g = pen.g;
  bits.draw(g, dt);
  for (const p of pops) {
    p.t += dt;
    g.globalAlpha = clamp((1 - p.t) * 2.5, 0, 1);
    figure(p.s, p.x, p.y - 26 * Math.min(1, p.t * 1.6), 21, p.c);
  }
  g.globalAlpha = 1;
  pops = pops.filter((p) => p.t < 1);
};

/* ---------- playing the beats ---------- */
const nameOf = (th: Thing) =>
  figures(
    th.kind === "plus"
      ? `+${th.n}`
      : th.kind === "minus"
        ? `-${th.n}`
        : th.kind === "times"
          ? `×${th.k}`
          : th.kind === "halve"
            ? `÷${th.k}`
            : "",
  );
/** The sign on a wooden floor. */
const most = (n: number) => t("max {n}", { n });
/** The moment something lands: the blow, the pick-up, the crack. */
/** What stands there now: a snowman gets smaller with his number, down to a puddle. */
const asNow = (t: Thing, v: number): Thing => (t.kind === "melter" ? { ...t, n: v } : t),
  sizeNow = (t: Thing, v: number) => (t.kind === "melter" && v > 0 ? 0.62 + 0.38 * Math.min(1, v / t.n) : 1);
/** The one on the last roof of a row. */
const GIANT = 1.45;
const land = (b: Beat) => {
  const n = b.thing ?? 0,
    t = level.rooms[b.room]!.things[n],
    s = stand(b.room),
    x = b.thing === undefined ? s.x : slot(b.room, n),
    y = s.y - 20;
  if (b.kind === "fight" && !b.n) {
    /* he walks through what is left of a snowman */
    play("drain");
    gone.add(b.room + ":" + n);
    burst(x, s.y - 4, 14, ["#9fd4f5", "#fff"], 130, 300, 3, 0.5, 1);
    pops.push({ x, y: y - 14, s: "+0", c: C.sky, t: 0 });
  } else if (b.kind === "fight") {
    play("hit");
    shake = t.kind === "boss" ? 1.4 : 0.8;
    burst(x - 8, y, 14, ["#fff", C.gold, C.red], 190, 200, 3.5, 0.5, 1);
    if (b.won) {
      gone.add(b.room + ":" + n);
      flung.push({ th: asNow(t, b.n!), k: sizeNow(t, b.n!), x, y: s.y, t: 0 });
      bump = 1;
      pops.push({ x, y: y - 14, s: `+${b.n}`, c: C.sky, t: 0 });
    } else laugh = true;
  } else if (b.kind === "gain") {
    play(b.op === "times" ? "times" : b.op === "plus" ? "gain" : b.op === "mirror" ? "flip" : "drain");
    const bad = b.op === "minus" || b.op === "halve";
    if (!bad) gone.add(b.room + ":" + n);
    burst(x, y, 12, bad ? [C.red, "#fff"] : [C.gold, "#fff", C.sky], 130, 120, 3.2, 0.6, 1);
    if (bad) shake = 0.6;
    bump = 1;
    pops.push({ x, y: y - 12, s: nameOf(t) || figures(`${b.from} → ${b.to}`), c: bad ? C.bad : C.good, t: 0 });
  } else if (b.kind === "item") {
    play("item");
    gone.add(b.room + ":" + n);
    burst(x, y, 10, [C.gold, C.goldL], 110, 100, 3, 0.5, 1);
  } else if (b.kind === "unlock") {
    play("unlock");
    gone.add(b.room + ":lock");
    burst(roomX(b.room) + cellW / 2, y - 10, 16, [C.gold, C.steelD], 160, 500, 3.5, 0.6);
  } else if (b.kind === "fall") {
    play("crash");
    shake = 2;
    fallen.add(b.tower!);
    const hy = floorY(b.room) - cellH * 0.6,
      hx = roomX(b.room);
    burst(hx, hy, 26, [C.stone, C.stoneD, C.stoneL], 210, 620, 5, 0.9, 1);
    burst(hx, hy, 12, ["#fff", "#d8cdb8"], 90, -30, 7, 0.8);
    if (b.hit) {
      flat.add(b.room);
      level.rooms[b.room]!.things.forEach((_, n) => gone.add(b.room + ":" + n));
      burst(slot(b.room, 0), floorY(b.room) - 6, 14, [C.stoneD, C.stoneL, "#fff"], 160, 500, 4, 0.7, 2);
    }
  } else if (b.kind === "break") {
    play("break");
    shake = 1.2;
    gone.add(b.room + ":floor");
    burst(s.x + 14, s.y, 16, ["#c98a4b", "#7a4a22"], 170, 620, 4.5, 0.8, 2);
  }
};
const settle = () => {
  gone = new Set();
  flat = new Set();
  fallen = new Set();
  if (level.falls) {
    level.rooms.forEach((r, i) => r && st.mask & (1 << i) && !hist.includes(i) && flat.add(i));
    for (let c = 0; c < last(); c++)
      if (level.rooms.every((r, i) => !r || col(i) !== c || st.mask & (1 << i))) fallen.add(c);
  }
  for (const i of hist) {
    gone.add(i + ":lock");
    level.rooms[i]!.things.forEach((t, n) => {
      if (t.kind !== "minus" && t.kind !== "halve") gone.add(i + ":" + n);
    });
  }
};
const step = (dt: number) => {
  sim.frame(dt * (queued >= 0 ? 2.2 : 1.15));
  const b = sim.beat;
  if (b !== beatNow) {
    if (beatNow && !fired) land(beatNow);
    beatNow = b;
    fired = false;
    if (b?.kind === "walk") play("step");
    if (b?.kind === "fall") play("tips");
    if (b?.kind === "win") {
      play("win");
      const x = roomX(b.room) + cellW / 2,
        y = base - level.h * cellH - 30;
      for (let i = 0; i < 4; i++) burst(x, y, 20, [C.gold, "#ff4f9a", C.sky, "#fff", C.good], 300, 420, 4, 1.4, 2);
    }
    if (b?.kind === "lose") play("lose");
  }
  if (
    b &&
    !fired &&
    sim.beatProgress >= (b.kind === "fall" ? FALLS : b.kind === "unlock" || b.kind === "break" ? 0.3 : 0.42)
  ) {
    fired = true;
    land(b);
  }
  if (!sim.busy && !sim.outcome && queued >= 0) {
    const q = queued;
    queued = -1;
    tryRoom(q);
  }
};
const tip = (says: string) => {
  $("tip").textContent = says;
  tipT = 4;
};
const tryRoom = (i: number, from?: P) => {
  if (sim.outcome || i < 0 || !level.rooms[i]) return false;
  if (sim.busy) {
    if (!hist.includes(i)) queued = i;
    return false;
  }
  if (hist.includes(i) || flat.has(i)) return false;
  if (!options(level, st).includes(i)) {
    play("no");
    const room = level.rooms[i]!,
      close = level.entries.includes(i) || near(i).some((j) => hist.includes(j));
    tip(
      room.locked && close
        ? t("Locked. He needs a key first.")
        : level.entries.some((e) => !hist.includes(e)) && !hist.length
          ? t("He starts in a ground floor room.")
          : level.falls
            ? t("No way in yet. He climbs up from below, or goes in through a hole.")
            : walledOff(i)
              ? t("There is a wall in between. Find another way in.")
              : t("No way in from here yet. Clear a room next to it."),
    );
    return false;
  }
  const way = route(sim.at, i);
  path = from ? [from, stand(i)] : way;
  const r = enter(level, st, i, false);
  lossCause = r.result === "loss" ? r.cause : "";
  sim.enter(i);
  hist.push(i);
  if (r.result !== "loss") st = r.state;
  ring = -1;
  queued = -1;
  tipT = 0;
  $("tip").textContent = hintLine();
  buttons();
  return true;
};
/** Put the tower back as it was after these rooms, with no waiting. */
const replayTo = (rooms: number[]) => {
  sim = new TowerSim(level);
  st = startState(level);
  hist = [];
  for (const i of rooms) {
    const r = enter(level, st, i, false);
    if (r.result === "loss") break;
    sim.enter(i);
    sim.frame(60);
    st = r.state;
    hist.push(i);
  }
  settle();
  beatNow = null;
  fired = false;
  bits.clear();
  pops = [];
  flung = [];
  path = [];
  drag = null;
  held = false;
  queued = -1;
  ring = -1;
  laugh = false;
  shake = bump = overAt = 0;
};
const undo = (rooms = 1) => {
  if (!hist.length || mode === "ad" || mode === "menu") return;
  replayTo(hist.slice(0, -rooms));
  mode = "play";
  show("card", false);
  play("undo");
  $("tip").textContent = hintLine();
  buttons();
};
const hintLine = () => (today ? t("Everyone gets this tower today.") : t(level.hint ?? ""));
const buttons = () => {
  ($("undo") as HTMLButtonElement).disabled = ($("again") as HTMLButtonElement).disabled = !hist.length;
};

/* ---------- draw ---------- */
/** Where a tower has come through the wall. */
const hole = (i: number) => {
  const g = pen.g,
    x = roomX(i),
    y = floorY(i) - cellH + 8;
  g.beginPath();
  for (const [n, [a, b]] of [
    [-5, 0.02],
    [6, 0.0],
    [4, 0.16],
    [8, 0.3],
    [3, 0.44],
    [7, 0.6],
    [4, 0.72],
    [-5, 0.74],
  ].entries())
    g[n ? "lineTo" : "moveTo"](x + a, y + b * (cellH - 8));
  g.closePath();
  g.fillStyle = "#c98f4c";
  g.fill();
};
/** What a tower has landed on: as flat as it gets, and half under stones. */
const squashed = (th: Thing, i: number) => {
  const g = pen.g,
    x = slot(i, 0),
    y = floorY(i);
  g.save();
  g.translate(x, y);
  g.scale(1.25, 0.24);
  thing(th, 0, 0, F, "ko");
  g.restore();
  for (const [a, b, w, h, turn] of [
    [-25, -6, 15, 10, 0.3],
    [-10, -4, 12, 8, -0.2],
    [13, -5, 14, 9, 0.15],
    [-18, -14, 12, 8, -0.4],
  ]) {
    g.save();
    g.translate(x + a, y + b);
    g.rotate(turn);
    rr(-w / 2, -h / 2, w, h, 2);
    g.fillStyle = a > 0 ? "#d3b178" : C.stone;
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }
};
const tier = () => {
  const r = sim.shownPower / level.start;
  return r < 2 ? 0 : r < 5 ? 1 : r < 15 ? 2 : 3;
};
const draw = (dt: number) => {
  pen.time += dt;
  const g = pen.g,
    time = pen.time;
  if (!back) paintBack();
  if (!fronts.length) paintFront();
  shake = Math.max(0, shake - dt * 3.5);
  bump = Math.max(0, bump - dt * 3);
  const sx = still ? 0 : (Math.random() - 0.5) * shake * 8,
    sy = still ? 0 : (Math.random() - 0.5) * shake * 8;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(back!, 0, 0);
  const world = () => g.setTransform(S * dpr, 0, 0, S * dpr, (OX + sx) * dpr, (OY + sy) * dpr);
  world();
  g.lineCap = "round";
  const p = sim.shownPower,
    b = sim.beat,
    t = sim.beatProgress,
    busy = sim.busy,
    over = !!sim.outcome,
    ok = options(level, st),
    wide = broad(),
    top = base - level.h * cellH,
    /* rooms on which a tower falls that has one room left */
    doomed = !level.falls
      ? []
      : Array.from({ length: last() }, (_, c) => c)
          .filter(
            (c) => level.rooms.filter((q, i) => q && col(i) === c && !hist.includes(i) && !flat.has(i)).length === 1,
          )
          .map(target)
          .filter((i) => !hist.includes(i) && !flat.has(i)),
    /* towers that lean lie over the ones they lean on */
    towers = level.falls ? Array.from({ length: level.w }, (_, k) => last() - k) : [-1],
    live = mode === "play" && !busy && !over;
  const bossAt = level.rooms.findIndex((r) => r?.things.some((q) => q.kind === "boss")),
    won = b?.kind === "win" || !!sim.outcome?.won,
    freed = won ? (b ? clamp(t * 2, 0, 1) : 1) : 0;
  /* roof: a flag and the cat */
  const roof = level.falls ? top + cellH : top,
    fx = level.falls ? roomX(bossAt) + 4 : left + (bossAt % level.w === 0 && level.w > 1 ? wide - 14 : 12),
    ft = level.falls ? roof - 40 : top;
  g.strokeStyle = C.ink;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(fx, roof - 6);
  g.lineTo(fx, ft - 48);
  g.stroke();
  const wv = Math.sin(time * 4) * 2.5;
  g.beginPath();
  g.moveTo(fx, ft - 48);
  g.quadraticCurveTo(fx + 11, ft - 50 + wv, fx + 23, ft - 41 + wv);
  g.quadraticCurveTo(fx + 11, ft - 37 + wv, fx, ft - 34);
  g.closePath();
  g.fillStyle = won ? C.good : C.red;
  g.fill();
  g.lineWidth = 2;
  g.stroke();
  const cx = level.falls ? left + wide - 4 : clamp(roomX(bossAt) + cellW / 2, left + 28, left + wide - 28),
    ck = level.falls ? 0.82 : 1,
    cy = level.falls ? roof - 4 : top - 5,
    prison = () => {
      cage(cx, cy, ck, freed, false);
      cat(cx, cy - 2, 0.95 * ck, won ? "happy" : "scared");
      cage(cx, cy, ck, freed, true);
    };
  if (!level.falls) prison();
  const over1 = drag && held ? roomAt(drag.x, drag.y - 14) : -1;
  for (const tower of towers) {
    const mine = (i: number) => tower < 0 || col(i) === tower;
    world();
    if (tower >= 0) {
      const o = corner(tower);
      g.translate(o.x, o.y);
      g.rotate(leans(tower));
      g.translate(-o.x, -o.y);
    }
    /* rooms */
    level.rooms.forEach((room, i) => {
      if (!mine(i)) return;
      const x = roomX(i),
        y = base - (row(i) + 1) * cellH,
        been = flat.has(i) || (hist.includes(i) && !(i === hist[hist.length - 1] && (busy || (over && !won)))),
        open = ok.includes(i);
      /* no room at all: one looks through the tower */
      if (!room || (level.falls && i === bossAt)) return;
      g.fillStyle = been ? "#d9a65f" : open || i === hist[hist.length - 1] ? "#7a66a6" : "#4d4173";
      g.fillRect(x, y, cellW + 0.6, cellH + 0.6);
      g.save();
      g.beginPath();
      g.rect(x, y, cellW, cellH);
      g.clip();
      for (let r = 0; r < cellH / 22; r++)
        for (let k = 0; k < cellW / 30; k++)
          if (spot(k + col(i) * 9, r + row(i) * 7) > 0.66) {
            g.fillStyle = been ? "rgba(255,240,190,.25)" : "rgba(255,255,255,.07)";
            rr(x + k * 30 + (r % 2) * 14, y + r * 22 + 5, 25, 16, 3);
            g.fill();
          }
      g.restore();
      if (been) {
        const gl = g.createRadialGradient(x + cellW / 2, y + 14, 2, x + cellW / 2, y + 14, cellW * 0.7);
        gl.addColorStop(0, "rgba(255,240,170,.75)");
        gl.addColorStop(1, "rgba(255,240,170,0)");
        g.fillStyle = gl;
        g.fillRect(x, y, cellW, cellH);
      }
    });
    if (!asAd())
      level.rooms.forEach((_, i) => {
        if (mine(i) && linked(i, i + level.w)) ladder(foot(i), floorY(i), floorY(i + level.w) - 7);
      });
    g.drawImage(fronts[Math.max(0, tower)], -OX / S, -OY / S, innerWidth / S, innerHeight / S);
    if (tower > 0 && fallen.has(tower - 1)) hole(target(tower - 1));
    if (!asAd())
      level.rooms.forEach((r, i) => {
        if (mine(i) && linked(i, i + level.w) && level.rooms[i + level.w]!.max === undefined) {
          const x = foot(i),
            y = floorY(i + level.w);
          g.fillStyle = "#3a2f58";
          g.fillRect(x - 13, y + 1, 26, WALL - 2);
          ladder(x, y + WALL + 1, y - 9);
        }
      });
    /* what is in the rooms */
    level.rooms.forEach((room, i) => {
      if (!room || !mine(i)) return;
      const x = roomX(i),
        y = base - (row(i) + 1) * cellH,
        open = ok.includes(i),
        here = i === hist[hist.length - 1];
      if (open && live) {
        const a = 0.55 + Math.sin(time * 4) * 0.3;
        g.strokeStyle = i === over1 ? "#fff" : `rgba(255,220,90,${a})`;
        g.lineWidth = i === over1 ? 5 : 3;
        rr(x + 7, y + 7, cellW - 14, cellH - 14, 8);
        g.stroke();
      }
      if (i === ring && live) {
        g.strokeStyle = "#fff";
        g.lineWidth = 5;
        const k = Math.sin(time * 8) * 2;
        rr(x + 5 - k, y + 5 - k, cellW - 10 + k * 2, cellH - 10 + k * 2, 10);
        g.stroke();
      }
      if (gone.has(i + ":floor")) {
        g.fillStyle = "#1d1433";
        g.fillRect(x + cellW * 0.08, floorY(i), cellW * 0.42, WALL);
      }
      if (flat.has(i)) {
        squashed(room.things[0], i);
        return;
      }
      if (doomed.includes(i) && live) {
        /* what the next room cleared in the tower beside it will do */
        const a = 0.6 + Math.sin(time * 7) * 0.4;
        g.strokeStyle = `rgba(255,107,94,${a})`;
        g.lineWidth = 3.5;
        g.setLineDash([8, 6]);
        rr(x + 6, y + 6, cellW - 12, cellH - 12, 8);
        g.stroke();
        g.setLineDash([]);
      }
      room.things.forEach((th, n) => {
        if (gone.has(i + ":" + n)) return;
        const tx = slot(i, n),
          ty = floorY(i),
          fighting = b?.kind === "fight" && here && b.thing === n,
          v = fighting ? b!.n! : thingValue(th, st.turn),
          danger = v >= p,
          k =
            th.kind === "boss" && level.falls
              ? GIANT
              : th.kind === "boss"
                ? Math.min(F * 1.08, (cellH - 32) / 60)
                : F * sizeNow(th, v),
          now = asNow(th, v),
          used = hist.includes(i);
        const mood: Mood = fights(th) ? (here && laugh ? "grin" : danger ? "grin" : "scared") : "",
          jump = here && laugh && fights(th) ? -Math.abs(Math.sin(time * 9)) * 6 : 0;
        if (used && !fights(th)) g.globalAlpha = 0.45;
        thing(now, tx + (fighting && !fired ? Math.sin(t * 40) * 1.5 : 0), ty + jump, k, mood);
        g.globalAlpha = 1;
        if (used && !fights(th)) return;
        const ny = ty - tall(now) * k - 5 + jump,
          sz = (String(v).length > 2 && room.things.length > 1 ? 16 : 18) * Math.min(F, 1.25);
        if (fights(th)) figure(figures(v), tx, ny, sz, danger ? C.bad : "#fff");
        else if (nameOf(th))
          figure(nameOf(th), tx, ny, sz, th.kind === "minus" || th.kind === "halve" ? "#ffb25e" : C.good);
        if (th.kind === "grower" || (th.kind === "melter" && v > 0)) {
          const grows = th.kind === "grower",
            gy = ty - (grows ? 26 * k : 13 * k);
          rr(tx - 13, gy - 8, 26, 16, 5);
          g.fillStyle = grows ? "#1f6b12" : "#1c56a8";
          g.fill();
          g.strokeStyle = C.ink;
          g.lineWidth = 1.8;
          g.stroke();
          g.fillStyle = "#fff";
          g.font = "800 14px 'Baloo 2',sans-serif";
          g.textAlign = "center";
          g.direction = "ltr";
          g.fillText(figures(grows ? `+${th.grow}` : `-${th.melt}`), tx, gy + 5);
        }
      });
      if (room.max !== undefined && !hist.includes(i)) {
        const s = most(room.max),
          w = 26 + String(room.max).length * 10,
          /* on the boards it is about: higher up it would cover a number in a low room */
          mx = x + 7,
          my = floorY(i) - 8;
        rr(mx, my, w, 17, 4);
        g.fillStyle = p > room.max ? C.bad : "#f3d9a4";
        g.fill();
        g.strokeStyle = C.ink;
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = C.ink;
        g.font = "800 14px 'Baloo 2',sans-serif";
        g.textAlign = "center";
        g.direction = "inherit";
        g.fillText(s, mx + w / 2, my + 13);
      }
      if (room.locked && !gone.has(i + ":lock")) {
        for (const [w, c] of [
          [7, C.ink],
          [3.5, C.steelD],
        ] as [number, string][]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.setLineDash([7, 5]);
          g.beginPath();
          g.moveTo(x + 6, y + 8);
          g.lineTo(x + 24, floorY(i) - 4);
          g.moveTo(x + 24, y + 8);
          g.lineTo(x + 6, floorY(i) - 4);
          g.stroke();
        }
        g.setLineDash([]);
        padlock(x + 15, y + cellH / 2, 1.05);
      }
    });
  }
  world();
  if (level.falls) prison();
  for (const f of flung) {
    f.t += dt * 2;
    if (f.t < 1) {
      g.globalAlpha = 1 - f.t * f.t;
      thing(f.th, f.x + f.t * 34, f.y - Math.sin(f.t * 2.6) * 26, F * f.k * (1 - f.t * 0.3), "ko", -1, f.t * 2.4);
      g.globalAlpha = 1;
    }
  }
  flung = flung.filter((f) => f.t < 1);
  /* the hero */
  let at: P = sim.at === null ? home : stand(sim.at),
    face = 1,
    walk = false,
    mood: Mood = "",
    swing = 0,
    hang = false,
    tilt = 0;
  if (drag && held) {
    at = { x: drag.x, y: drag.y + 16 };
    hang = true;
    mood =
      over1 >= 0 &&
      ok.includes(over1) &&
      level.rooms[over1]!.things.some((q, n) => n === 0 && fights(q) && thingValue(q, st.turn) >= p)
        ? "scared"
        : "";
  } else if (b?.kind === "walk") {
    const w = path.length ? path : [at, stand(b.room)],
      q = along(w, t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
    at = q;
    if (asAd() && w.length === 2) at = { x: q.x, y: q.y - Math.sin(t * Math.PI) * 26 };
    face = q.dx < -1 ? -1 : 1;
    walk = true;
  } else if (b && b.thing !== undefined) {
    const to = slot(b.room, b.thing) - 24,
      k = t < 0.42 ? (t / 0.42) ** 2 : t < 0.65 ? 1 : (1 - t) / 0.35;
    if (b.kind === "fight" && !b.won && t > 0.42) {
      at = { x: at.x + (to - at.x) * (1 - t) * 1.2, y: at.y - Math.sin(clamp((t - 0.42) / 0.58, 0, 1) * Math.PI) * 14 };
      mood = "ko";
      tilt = -(t - 0.42) * 2.4;
    } else {
      at = { x: at.x + Math.max(0, to - at.x) * k, y: at.y };
      walk = t < 0.3 || t > 0.7;
      swing = b.kind === "fight" ? (t < 0.3 ? -0.6 : t < 0.55 ? 1 : 0) : 0;
    }
  } else if (b?.kind === "break" || (lossCause === "floor" && (b?.kind === "lose" || over))) {
    const q = b?.kind === "break" ? clamp((t - 0.3) / 0.7, 0, 1) : 1,
      down = Math.min(row(hist[hist.length - 1]) ? cellH : STEPS, cellH);
    at = { x: at.x + 8, y: at.y + down * q * q };
    mood = q < 1 ? "scared" : "ko";
    tilt = q * 1.3;
  } else if (b?.kind === "lose" || (over && !won)) {
    mood = lossCause === "stuck" ? "scared" : "ko";
    tilt = lossCause === "stuck" ? 0 : -1.4;
  }
  if (won) mood = "happy";
  const hk = F * (0.98 + tier() * 0.04);
  hero(at.x, at.y, hk, { face, walk, mood, tier: tier(), swing, hang, tilt });
  const hy = Math.min(at.y - (Math.abs(tilt) > 0.6 ? 24 : tier() > 2 ? 54 : 50) * hk - 3, VH + 20);
  figure(figures(p), Math.max(at.x, 16), hy, (21 + bump * 9) * Math.min(F, 1.2), C.sky);
  for (let i = 0; i < sim.shownKeys; i++) key(at.x + 24 + i * 13, hy - 7, 0.75);
  drawBits(dt);
  if (mode === "ad") hand(handAt.x, handAt.y, handPress);
  else if (live && id === ORDER[0] && !today && !save.done[id] && !hist.length && !held) {
    const r = level.solution![0];
    hand(slot(r, 0), floorY(r) - 12, Math.max(0, Math.sin(time * 4)));
  }
};
let handAt: P = { x: 200, y: 500 },
  handPress = 0;

/* ---------- screens ---------- */
const NEW: Record<string, { icon: Thing | string; says: string }> = {
  red: { icon: "17", says: "A red number beats him right now. So does a tie." },
  walk: { icon: "walk", says: "He walks now. He can enter a ground floor room, or a room next to one he cleared." },
  wall: { icon: "wall", says: "No doorway and no ladder means no way through." },
  times: { icon: { kind: "times", k: 2 }, says: "A potion multiplies his number." },
  minus: { icon: { kind: "minus", n: 5 }, says: "Spikes take their number away. At zero he is done." },
  halve: { icon: { kind: "halve", k: 2 }, says: "A saw divides his number and rounds down." },
  mirror: { icon: { kind: "mirror" }, says: "A mirror turns his number around: 12 becomes 21, and 20 becomes 2." },
  key: { icon: { kind: "key" }, says: "A key opens one locked room." },
  lock: { icon: "lock", says: "A locked room uses up one key." },
  limit: { icon: "max", says: "A wooden floor only holds the number on its sign. Bigger, and he falls through." },
  grower: {
    icon: { kind: "grower", n: 5, grow: 2 },
    says: "Mushrooms grow. The green sign says how much they gain every time he enters a room.",
  },
  melter: {
    icon: { kind: "melter", n: 9, melt: 3 },
    says: "Snowmen melt. The blue sign says how much they lose every time he enters a room. In the end there is only a puddle.",
  },
  falls: {
    icon: "falls",
    says: "An empty tower tips onto the next one. Whatever is on the floor it hits is squashed, good or bad, and the hole is a way in.",
  },
};
const partsOf = (l: TowerLevel) => {
  const s = new Set<string>();
  if (l.entries.length < l.rooms.length) s.add("walk");
  for (const r of l.rooms as (Room | null)[]) {
    for (const t of r?.things ?? []) if (NEW[t.kind]) s.add(t.kind);
    if (r?.max !== undefined) s.add("limit");
    if (r?.locked) s.add("lock");
  }
  if (l.walls.length && !l.falls) s.add("wall");
  if (l.falls) s.add("falls");
  if (l.id !== ORDER[0]) s.add("red");
  return Object.keys(NEW).filter((k) => s.has(k));
};
const icon = (c: HTMLCanvasElement, what: Thing | string) => {
  c.width = c.height = 160;
  const g = pen.g;
  pen.g = c.getContext("2d")!;
  pen.g.scale(2.5, 2.5);
  pen.g.lineCap = "round";
  if (typeof what !== "string") {
    thing(what, 32, what.kind === "melter" ? 56 : 53, what.kind === "melter" ? 0.88 : 1.05);
  } else if (what === "17") {
    thing({ kind: "enemy", n: 12 }, 32, 58, 0.85, "grin");
    figure(figures(17), 32, 21, 19, C.bad);
  } else if (what === "lock") padlock(32, 30, 1.7);
  else if (what === "wall") {
    bricks(pen.g, 27, 4, 10, 56);
  } else if (what === "falls") {
    const c = pen.g;
    bricks(c, 39, 6, 20, 56);
    c.fillStyle = "#4d4173";
    for (const y of [12, 29, 46]) c.fillRect(43, y, 12, 12);
    c.save();
    c.translate(24, 62);
    c.rotate(0.36);
    bricks(c, -20, -40, 20, 40);
    c.fillStyle = "#d9a65f";
    for (const y of [-34, -17]) c.fillRect(-16, y, 12, 12);
    c.restore();
  } else if (what === "walk") {
    ladder(32, 62, 4);
  } else {
    rr(8, 40, 48, 9, 2);
    pen.g.fillStyle = "#c98a4b";
    pen.g.fill();
    pen.g.strokeStyle = C.ink;
    pen.g.lineWidth = 2.2;
    pen.g.stroke();
    rr(9, 13, 46, 18, 4);
    pen.g.fillStyle = "#f3d9a4";
    pen.g.fill();
    pen.g.stroke();
    pen.g.fillStyle = C.ink;
    pen.g.font = "800 14px 'Baloo 2',sans-serif";
    pen.g.textAlign = "center";
    pen.g.fillText(most(24), 32, 27);
  }
  pen.g = g;
};
const begin = (l: TowerLevel, name: string, chance: number) => {
  wake();
  level = l;
  hinted = false;
  replayTo([]);
  size();
  show("menu", false);
  show("card", false);
  show("ad", false);
  show("hud", true);
  $("name").textContent = name;
  between.played(name);
  $("odd").textContent = t("Guessing wins {odds}", { odds: pct(chance) });
  $("tip").textContent = hintLine();
  tipT = 0;
  buttons();
  mode = "play";
  const fresh = partsOf(l).filter((k) => !save.known.includes(k));
  if (!fresh.length) return;
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${t(fresh.length > 1 ? "New in here" : "Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${t(NEW[k].says)}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => icon(q, NEW[fresh[i]].icon));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const go = (q: string) => {
  id = q;
  today = "";
  begin(levels[q], `${figures(label(q))} ${t(levels[q].name ?? "")}`, odds[q]);
  between.tried(q);
};
const date = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const goDay = () => {
  const d = date(),
    l = daily(d);
  today = d;
  id = l.id!;
  dayOdds = solve(l).randomWin;
  begin(l, t("Tower of the day"), dayOdds);
};
const again = () => {
  if (mode !== "play" && mode !== "over") return;
  if (!today) between.tried(id);
  replayTo([]);
  mode = "play";
  show("card", false);
  $("tip").textContent = hintLine();
  buttons();
};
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
  const had = OLD.find((n) => ORDER.every((q, i) => !!save.done[q] === i < n));
  if (had)
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new towers are waiting!", { n: ORDER.length - had })}<br>`);
  tellUpdated(save, $("chapters"));
  const n = save.day === date() ? save.dayStars : 0;
  $("dayn").textContent = n ? t("{n} of 3 stars", { n }) : t("New every day");
};
const list = levelList(
    chapters,
    levels,
    () => save.done,
    (q) => pct(odds[q]),
    go,
  ),
  { label } = list;
$("day").onclick = goDay;
const LOST: Record<string, { lost: string }> = {
  fight: { lost: "Too big for him" },
  floor: { lost: "The floor gave way" },
  drain: { lost: "Nothing left of him" },
  halve: { lost: "Nothing left of him" },
  stuck: { lost: "Nowhere left to go" },
};
/** The reasons that the rules give, with their numbers. */
const WHY: { lost: string }[] = [
  { lost: "The {a} boss beats your {b}." },
  { lost: "The {a} boss matches your {b}. A tie is a loss." },
  { lost: "A {a} beats your {b}." },
  { lost: "A {a} matches your {b}. A tie is a loss." },
  { lost: "That floor holds {a}. You are {b}." },
  { lost: "Minus {a} leaves nothing of your {b}." },
  { lost: "Halved to nothing." },
  { lost: "No room left to enter." },
];
const why = (reason: string) => {
  const [a = "", b = ""] = reason.match(/\d+/g) ?? [],
    known = WHY.find((w) => w.lost.replace("{a}", a).replace("{b}", b) === reason);
  return known ? t(known.lost, { a, b }) : reason;
};
/** What a snowman had to do with it: he was the one, or he gave too little against the one behind him. */
const snowSays = () => {
  const last = hist[hist.length - 1],
    things = level.rooms[last]!.things,
    snow = things.findIndex((q) => q.kind === "melter");
  if (lossCause !== "fight" || snow < 0) return "";
  const blow = enter(level, st, last).events.pop(),
    by = blow?.kind === "fight" ? blow.thing : -1,
    v = thingValue(things[snow], st.turn),
    then = thingValue(things[snow], st.turn + 1);
  if (by === snow)
    return ` ${then ? t("One room later the snowman is only {n}.", { n: then }) : t("One room later the snowman is a puddle.")}`;
  if (by > snow) return ` ${v ? t("The snowman only gave him {n}.", { n: v }) : t("Nothing was left of the snowman.")}`;
  return "";
};
/** What he missed because a tower fell on it. */
const flatSays = () => {
  const under = (k: string) => [...flat].some((i) => level.rooms[i]!.things.some((q) => q.kind === k));
  return under("key") && level.rooms.some((r, i) => r?.locked && !hist.includes(i) && !flat.has(i))
    ? ` ${t("The key lies under the rubble.")}`
    : under("times")
      ? ` ${t("A potion went flat under a tower.")}`
      : "";
};
const over = () => {
  const o = sim.outcome!,
    c = $("card");
  mode = "over";
  if (o.won) {
    const n = Math.max(1, o.stars - (hinted ? 1 : 0)),
      next = today ? undefined : ORDER[ORDER.indexOf(id) + 1];
    if (today) {
      if (save.day !== today) save.dayStars = 0;
      save.day = today;
      save.dayStars = Math.max(save.dayStars, n);
      between.feel?.("win");
    } else {
      save.done[id] = Math.max(save.done[id] ?? 0, n);
      markWon(save, id);
    }
    store();
    const best = sim.best,
      end = sim.power,
      all = ORDER.every((q) => save.done[q]);
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(all && !today && !next ? "You finished the ad" : "The cat is free")}</h2><p>${t("He ended on {n}.", { n: end })} ${end >= best ? t("No order does better.") : t("The best order reaches {n}.", { n: best })}${hinted ? ` ${t("The hint cost a star.")}` : ""} ${t("Picking rooms at random wins this tower {odds} of the time.", { odds: pct(oddsNow()) })}</p>${next ? `<button class="go" id="nx">${t("Next level")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Levels")}</button></div>`;
    if (next) $("nx").onclick = () => go(next);
  } else {
    between.lost();
    /* mostly the mistake was some rooms before the one where he fell */
    const n = tooLate(level, hist),
      far = n > 1;
    c.innerHTML = `<h2>${t(LOST[lossCause]?.lost ?? "He lost")}</h2><p>${why(o.reason)}${snowSays()}${flatSays()}${far ? ` ${t("{n} rooms ago he could still win.", { n })}` : ""}</p><button class="go" id="ub">${far ? t("{n} rooms back", { n }) : t("Take it back")}</button><div class="two">${far ? `<button id="u1">${t("Take it back")}</button>` : ""}<button id="ag">${t("Start over")}</button><button id="lv">${t("Levels")}</button></div>`;
    $("ub").onclick = () => undo(n);
    if (far) $("u1").onclick = () => undo();
  }
  $("ag").onclick = () => {
    hinted = false;
    again();
  };
  $("lv").onclick = menu;
  show("card", true);
  calm(c);
};
/** The next room of the best order from here, wherever here is. */
const hint = () => {
  if (mode !== "play" || sim.busy || sim.outcome) return;
  const a = ahead(level, st);
  if (a.next < 0) {
    const n = tooLate(level, hist);
    tip(
      n > 1
        ? t("He can't win from here. {n} rooms ago he still could.", { n })
        : t("He can't win from here. Take a room back."),
    );
    return;
  }
  hinted = true;
  ring = a.next;
  tip(t("Go to the ringed room. A hint costs one star."));
};

/* The fake ad: he is a 5, the hand shows him a 2, then drops him on a 6. */
const startAd = () => {
  id = ORDER[0];
  today = "";
  level = levels[id];
  replayTo([]);
  size();
  mode = "ad";
  adT = 0;
  show("menu", false);
  show("hud", false);
  show("card", false);
  show("ad", true);
  $("cap").textContent = t("Only 1% can save the cat");
};
const adStep = (dt: number) => {
  adT += dt;
  const mix = (a: P, b: P, t: number) => {
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    },
    grab = { x: home.x, y: home.y - 18 },
    two = { x: stand(1).x + 14, y: floorY(1) - 34 },
    six = { x: stand(2).x + 14, y: floorY(2) - 34 };
  handAt =
    adT < 1.6
      ? mix({ x: 250, y: ground + 10 }, grab, (adT - 0.5) / 0.9)
      : adT < 3.3
        ? mix(grab, two, (adT - 1.8) / 0.8)
        : mix(two, six, (adT - 3.5) / 0.8);
  handPress = adT > 1.5 && adT < 4.5 ? 1 : 0;
  if (adT > 1.7 && !hist.length) {
    held = true;
    drag = { x: handAt.x, y: handAt.y + 16 };
  }
  $("cap").textContent =
    adT < 2.2
      ? t("Only 1% can save the cat")
      : adT < 3.5
        ? t("Yes! The 2!")
        : adT < 5.6
          ? t("NO! That is a 6!")
          : t("It says 5 on his head");
  if (adT > 4.6 && !hist.length) {
    const from = { ...drag!, y: drag!.y + 16 };
    held = false;
    drag = null;
    tryRoom(2, from);
  }
  if ((sim.outcome && (overAt += dt) > 1.6) || adT > 14) yourTurn();
};
const yourTurn = () => {
  overAt = 0;
  save.seen = true;
  store();
  show("ad", false);
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Beat anyone smaller and their number is yours. The odds on each tower are real too.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  $("st").onclick = () => go(ORDER[0]);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input: tap a room, or drag him there as in the ads ---------- */
const spotAt = (e: PointerEvent): P => ({ x: (e.clientX - OX) / S, y: (e.clientY - OY) / S });
let down: P | null = null;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play") return;
  down = spotAt(e);
  const h = sim.at === null ? home : stand(sim.at);
  if (!sim.busy && !sim.outcome && Math.abs(down.x - h.x) < 26 && down.y > h.y - 62 && down.y < h.y + 14) {
    drag = down;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      /* gone already */
    }
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!drag || !down || mode !== "play") return;
  drag = spotAt(e);
  if (!held && Math.hypot(drag.x - down.x, drag.y - down.y) > 9) {
    held = true;
    play("pick");
  }
});
cv.addEventListener("pointerup", (e) => {
  wake();
  const p = spotAt(e),
    was = held,
    from = drag;
  held = false;
  drag = null;
  if (mode !== "play" || !down) {
    down = null;
    return;
  }
  const i = roomAt(p.x, was ? p.y - 14 : p.y),
    start = roomAt(down.x, down.y);
  down = null;
  if (was) {
    if (i >= 0) tryRoom(i, from ? { x: from.x, y: from.y + 16 } : undefined);
  } else if (i === start) tryRoom(i);
});
cv.addEventListener("pointercancel", () => {
  held = false;
  drag = null;
  down = null;
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === "play") {
    const o = options(level, st)[+k - 1];
    if (+k >= 1 && o !== undefined) tryRoom(o);
    else if (k === "h") hint();
  }
  if (mode === "play" || mode === "over") {
    if (k === "u" || k === "backspace") undo();
    if (k === "r") again();
  }
  if (k === "escape" && mode !== "ad") menu();
});
$("home").onclick = menu;
$("again").onclick = again;
$("undo").onclick = () => undo();
$("hint").onclick = hint;
$("skip").onclick = () => {
  wake();
  held = false;
  drag = null;
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  overAt = 0;
  startAd();
};
addEventListener("resize", size);

/* ---------- loop ---------- */
const tick = (dt: number) => {
  if (mode === "ad") adStep(dt);
  if (mode !== "menu") step(dt);
  if (tipT > 0 && (tipT -= dt) <= 0) {
    $("tip").textContent = hintLine();
  }
  if (mode === "play" && sim.outcome) {
    overAt += dt;
    if (overAt > (sim.outcome.won ? 0.9 : 0.5)) {
      overAt = 0;
      over();
    }
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
const start = async () => {
  try {
    save = { ...save, ...JSON.parse(kept("numtower") || "{}") };
  } catch {
    /* unreadable save: start fresh */
  }
  pen.g = cv.getContext("2d")!;
  await fonts();
  level = levels[ORDER[0]];
  replayTo([]);
  size();
  if (save.seen) menu();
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
  tower: {
    get sim() {
      return sim;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get hist() {
      return hist;
    },
    get level() {
      return level;
    },
    get fallen() {
      return fallen;
    },
    get flat() {
      return flat;
    },
    go,
    goDay,
    menu,
    tick,
    hint,
    undo,
    startAd,
    ORDER,
    levels,
    chapters,
    partsOf,
    NEW,
    tap: tryRoom,
    /** All reasons to lose, with some numbers in them. */
    reasons: WHY.map((w) => w.lost.replace("{a}", "128").replace("{b}", "64")),
    view: () => ({ OX, OY, S, F, cellW, cellH, VH }),
    spot: (i: number) => ({ x: OX + (roomX(i) + cellW / 2) * S, y: OY + (floorY(i) - cellH / 2) * S }),
    heroAt: () => {
      const h = sim.at === null ? home : stand(sim.at);
      return { x: OX + h.x * S, y: OY + (h.y - 20) * S };
    },
  },
});
start();
