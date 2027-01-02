// Freezing town: drawing and menus. The rules are in rules.ts, the nights in levels.ts, sounds in sound.ts.
import {
  BURN,
  COAL,
  EMBERS,
  FIRE,
  GLOW,
  LOGS,
  HOUSES,
  FROZEN,
  GATE,
  RAMP,
  RING,
  ROOM,
  SPOTS,
  STOVE,
  Town,
  TURN,
  WAIT,
  WARN,
  WOOD,
  coldAt,
  squeeze,
  type Job,
  type Level,
  type P,
  type Person,
} from "./rules";
import { OLD as FIRST, chapters, levels, night } from "./levels";
import { silly, turn } from "./players";
import {
  C,
  SIGN,
  TAU,
  at,
  campfire,
  clamp,
  figure,
  flames,
  furnace,
  gate,
  house,
  lump,
  log,
  mine,
  oval,
  paint,
  pen,
  person,
  piles,
  pine,
  poly,
  rr,
  spot,
  stove,
  stump,
} from "./art";
import { play, snd, wake, weather } from "./sound";
import { morning, why } from "./words";
import {
  $,
  chaptersOf,
  figures,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  saved,
  settle,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause";
interface Save {
  done: Record<string, number>;
  night: number;
  known: string[];
  seen: boolean;
}
let save: Save = { done: {}, night: 1, known: [], seen: false };
let level: Level = levels[0],
  game = new Town(level),
  mode: Mode = "menu",
  tipT = 0,
  overAt = 0,
  shake = 0,
  endless = 0,
  lastSecond = -1,
  stormEnd = -99,
  helpedFeed = false,
  helpedBell = false;
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  r: number;
  c: string;
  t: number;
  life: number;
  shape: number;
  grow: number;
}
let bits: Bit[] = [],
  words: { s: string; x: number; y: number; c: string; t: number }[] = [],
  built: number[] = [],
  melt = 60,
  hot = 40,
  storm = 0,
  day = 0,
  fed = 0,
  swingT: Record<number, number> = {};
const store = () => keep("freezetown", JSON.stringify(save));

/* ---------- where everything is. The town is 400 wide; K squashes it so that we look at it from the side a bit ---------- */
const cv = $("cv") as HTMLCanvasElement;
let dpr = 1,
  S = 1,
  K = 0.85,
  ox = 0,
  oy = 0,
  horizon = 90,
  sceneTop = 92,
  sceneBottom = 500,
  sceneX = 0,
  sceneW = 400,
  sat = 0,
  back: HTMLCanvasElement | null = null,
  dawnBack: HTMLCanvasElement | null = null,
  shade: HTMLCanvasElement | null = null,
  trees: HTMLCanvasElement[][] = [],
  woods: { x: number; y: number; k: number; kind: number; forest: number }[] = [];
const X = (x: number) => ox + x * S,
  Y = (y: number) => oy + y * K * S,
  onScreen = (p: P): P => ({ x: X(p.x), y: Y(p.y) });
const FOREST = [
  [-62, -26, 1.05],
  [-38, -40, 1.15],
  [-12, -46, 1.1],
  [16, -42, 1.2],
  [42, -32, 1],
  [-70, 6, 1.1],
  [-46, 26, 0.95],
  [58, -8, 0.95],
  [-20, 34, 0.9],
];
/** Cabins that were there before you came. Their windows light up when the big fire burns well. */
const OLD = [
  { x: 366, y: 236, k: 0.84, on: 52 },
  { x: 28, y: 402, k: 0.9, on: 62 },
  { x: 362, y: 424, k: 0.88, on: 72 },
];
const side = () => innerWidth > innerHeight && innerHeight <= 520;
const size = () => {
  sat = parseFloat(getComputedStyle($("probe")).height) || 0;
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  back = dawnBack = null;
  const panel = $("panel").getBoundingClientRect(),
    right = side() && panel.width > 0;
  sceneX = 0;
  sceneW = right ? panel.left : innerWidth;
  sceneTop = sat + 92;
  sceneBottom = right || !panel.height ? innerHeight : panel.top + 14;
  $("ask").style.bottom = innerHeight - sceneBottom + (right ? 8 : 22) + "px";
  const room = sceneBottom - sceneTop;
  S = Math.min(sceneW / 400, room / 392);
  const units = room / S;
  K = clamp((units - 52) / 458, 0.74, 1);
  const spare = Math.max(0, units - 52 - 458 * K);
  ox = sceneX + (sceneW - 400 * S) / 2;
  oy = sceneBottom - (492 * K + spare * 0.22) * S;
  horizon = Y(34);
  /* trees: the forest where people work, and enough around the town to close it in */
  const ext = Math.ceil(ox / S / 34 + 1),
    far = (x: number, y: number, a: P, b: P) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
      return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
    };
  woods = FOREST.map(([x, y, k], i) => ({ x: WOOD.x + x, y: WOOD.y + y, k, kind: i % 3, forest: i }));
  const low = (innerHeight - oy) / (K * S) + 20;
  for (let gy = 0; 40 + gy * 27 < low; gy++)
    for (let gx = -ext; gx < 12 + ext; gx++) {
      const x = gx * 34 + spot(gx, gy) * 26,
        y = 42 + gy * 27 + spot(gy, gx + 9) * 16,
        out = Math.max(0, -x, x - 400);
      if (spot(gx + 3, gy * 2) > 0.62 + out * 0.01 + (y < 80 ? 0.25 : 0) + (y > 470 ? 0.1 : 0)) continue;
      if (
        OLD.some((q) => Math.abs(x - q.x) < 42 && y > q.y - 34 && y < q.y + 46) ||
        HOUSES.some((q) => Math.abs(x - q.x) < 46 && y > q.y - 34 && y < q.y + 64) ||
        Math.hypot(x - FIRE.x, y - FIRE.y) < 196 ||
        Math.hypot(x - WOOD.x, y - WOOD.y) < 74 ||
        Math.hypot(x - COAL.x, y - COAL.y + 10) < 82 ||
        (level.guests && Math.abs(y - GATE.y) < 40 && x < 110) ||
        [...(level.fires ?? []), ...(level.strays ?? [])].some(
          (q) => Math.abs(x - q.x) < 34 && y > q.y - 24 && y < q.y + 56,
        ) ||
        (level.walkers ?? []).some((q) => far(x, y, q, FIRE) < 30) ||
        far(x, y, WOOD, FIRE) < 28 ||
        far(x, y, COAL, FIRE) < 28 ||
        (x > 150 && x < 260 && y > 90 && y < 200)
      )
        continue;
      woods.push({ x, y, k: 0.8 + spot(gx, gy + 40) * 0.45, kind: (gx + gy + 90) % 3, forest: -1 });
    }
  const u = S * dpr;
  trees = [0, 1, 2].map((kind) =>
    [0.1, 0.4, 0.7, 1].map((snow) => {
      const c = document.createElement("canvas");
      c.width = 48 * u;
      c.height = 68 * u;
      const g = pen.g;
      pen.g = c.getContext("2d")!;
      pen.g.scale(u, u);
      pen.g.translate(24, 60);
      pine(1, snow, kind / 3 + 0.1);
      pen.g = g;
      return c;
    }),
  );
};
const paintBack = (dawn: boolean) => {
  const b = document.createElement("canvas");
  b.width = cv.width;
  b.height = cv.height;
  const old = pen.g,
    g = (pen.g = b.getContext("2d")!),
    w = innerWidth,
    h = innerHeight,
    hz = horizon;
  g.scale(dpr, dpr);
  const sky = g.createLinearGradient(0, 0, 0, hz);
  for (const [a, c] of (dawn
    ? [
        [0, "#4c7bd0"],
        [0.45, "#a98fd0"],
        [0.75, "#ffb08a"],
        [1, "#ffe0a0"],
      ]
    : [
        [0, "#0d1440"],
        [0.6, "#233a80"],
        [1, "#4a69b4"],
      ]) as [number, string][])
    sky.addColorStop(a, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, hz + 4);
  if (dawn) {
    const s = g.createRadialGradient(w * 0.5, hz - 14 * S, 4, w * 0.5, hz - 14 * S, 170 * S);
    s.addColorStop(0, "#fffbe0");
    s.addColorStop(0.13, "#fff0a8");
    s.addColorStop(0.17, "rgba(255,226,140,.65)");
    s.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = s;
    g.fillRect(0, 0, w, hz + 4);
  } else {
    g.fillStyle = "#fff";
    for (let i = 0; i < w / 7; i++) {
      g.globalAlpha = 0.25 + spot(i, 6) * 0.6;
      g.beginPath();
      g.arc(spot(i, 1) * w, spot(i, 2) * hz * 0.85, 0.5 + spot(i, 3) * 1.1, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const y = hz * (0.3 + i * 0.13),
        a = g.createLinearGradient(0, y - 40, 0, y + 30);
      a.addColorStop(0, "rgba(90,240,200,0)");
      a.addColorStop(0.7, `rgba(90,240,200,${0.2 - i * 0.04})`);
      a.addColorStop(1, "rgba(90,240,200,0)");
      g.fillStyle = a;
      g.beginPath();
      g.moveTo(0, y - 40);
      for (let x = 0; x <= w; x += 12) g.lineTo(x, y - 34 + Math.sin(x * 0.012 + i * 2) * 16);
      for (let x = w; x >= 0; x -= 12) g.lineTo(x, y + 14 + Math.sin(x * 0.012 + i * 2) * 16);
      g.fill();
    }
  }
  /* two rows of mountains */
  for (const [row, base, lit, tall, step] of (dawn
    ? [
        [0, "#8d80b8", "#ffe3d0", 74, 92],
        [1, "#7479b4", "#ffeede", 46, 66],
      ]
    : [
        [0, "#2c4488", "#7f9bd8", 74, 92],
        [1, "#365297", "#a5bdec", 46, 66],
      ]) as [number, string, string, number, number][])
    for (let i = -1; i * step * S < w + step * S; i++) {
      const x = (i + spot(i, row) * 0.5) * step * S,
        t = tall * (0.6 + spot(i, row + 5) * 0.6) * Math.min(1.25, S),
        y = hz + 5,
        r = step * 0.85 * S;
      poly([
        [x - r, y],
        [x - r * 0.4, y - t * 0.65],
        [x, y - t],
        [x + r * 0.35, y - t * 0.6],
        [x + r, y],
      ]);
      g.fillStyle = base;
      g.fill();
      poly([
        [x - r * 0.4, y - t * 0.65],
        [x, y - t],
        [x + r * 0.35, y - t * 0.6],
        [x + r * 0.12, y - t * 0.66],
        [x + r * 0.02, y - t * 0.5],
        [x - r * 0.14, y - t * 0.68],
        [x - r * 0.24, y - t * 0.52],
      ]);
      g.fillStyle = lit;
      g.fill();
    }
  /* the ground is painted as if by day; the light is laid over it every frame */
  const gr = g.createLinearGradient(0, hz, 0, h);
  gr.addColorStop(0, "#d4e2fa");
  gr.addColorStop(0.25, "#eaf2ff");
  gr.addColorStop(1, "#f6f9ff");
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(0, hz + 3);
  for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, hz + 2 + Math.sin(x * 0.03) * 3 * S);
  g.lineTo(w, h);
  g.fill();
  for (let i = 0; i < (w * h) / (5200 * S); i++) {
    const x = spot(i, 11) * w,
      y = hz + 14 + spot(i, 12) * (h - hz);
    g.fillStyle = i % 3 ? "rgba(160,186,232,.22)" : "rgba(255,255,255,.75)";
    g.beginPath();
    g.ellipse(x, y, (12 + spot(i, 13) * 34) * S, (3 + spot(i, 14) * 6) * S, 0, 0, TAU);
    g.fill();
  }
  /* trodden paths */
  const path = (a: P, wob: number) => {
    for (const [lw, c] of [
      [21, "rgba(140,166,216,.45)"],
      [15, "rgba(176,197,235,.8)"],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = lw * S;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(X(a.x), Y(a.y));
      g.quadraticCurveTo(X((a.x + FIRE.x) / 2 + wob), Y((a.y + FIRE.y) / 2 + 8), X(FIRE.x), Y(FIRE.y));
      g.stroke();
    }
    for (let i = 0; i < 15; i++) {
      const t = i / 15,
        u = 1 - t,
        x = u * u * a.x + 2 * u * t * ((a.x + FIRE.x) / 2 + wob) + t * t * FIRE.x,
        y = u * u * a.y + 2 * u * t * ((a.y + FIRE.y) / 2 + 8) + t * t * FIRE.y;
      g.fillStyle = "rgba(96,124,186,.5)";
      g.beginPath();
      g.ellipse(X(x + (i % 2 ? 4 : -4)), Y(y), 2.2 * S, 1.6 * S, 0, 0, TAU);
      g.fill();
    }
  };
  path({ x: WOOD.x + 6, y: WOOD.y + 6 }, -8);
  if (level.mine) path({ x: COAL.x - 4, y: COAL.y + 6 }, 8);
  if (level.guests) path({ x: -40, y: GATE.y }, 0);
  for (const q of new Set((level.walkers ?? []).map((q) => q.x))) {
    const from = level.walkers!.find((w) => w.x === q)!;
    path({ x: from.x + (from.x - FIRE.x) * 0.3, y: from.y + (from.y - FIRE.y) * 0.3 }, 0);
  }
  /* a day-lit copy has warm snow */
  if (dawn) {
    g.globalCompositeOperation = "multiply";
    const l = g.createLinearGradient(0, hz, 0, h);
    l.addColorStop(0, "#ffd9c0");
    l.addColorStop(1, "#fff1e4");
    g.fillStyle = l;
    g.fillRect(0, hz, w, h - hz);
    g.globalCompositeOperation = "source-over";
  }
  pen.g = old;
  return b;
};

/* ---------- effects, in pixels ---------- */
const bit = (
  x: number,
  y: number,
  vx: number,
  vy: number,
  g: number,
  r: number,
  c: string,
  life: number,
  shape = 0,
  grow = 0,
) => {
  if (bits.length < 320) bits.push({ x, y, vx, vy, g, r, c, t: 0, life, shape, grow });
};
const burst = (p: P, n: number, c: string[], v: number, grav = 380, r = 3, life = 0.5, shape = 0) => {
  if (still) n = Math.ceil(n / 3);
  while (n--) {
    const a = Math.random() * TAU,
      s = v * (0.3 + Math.random() * 0.7) * S;
    bit(
      p.x,
      p.y,
      Math.cos(a) * s,
      Math.sin(a) * s - v * 0.4 * S,
      grav * S,
      r * S * (0.6 + Math.random() * 0.7),
      c[(Math.random() * c.length) | 0],
      life * (0.7 + Math.random() * 0.6),
      shape,
    );
  }
};
const drawBits = (dt: number) => {
  const g = pen.g;
  for (const b of bits) {
    b.t += dt;
    b.vy += b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.r += b.grow * dt;
    const k = clamp(((b.life - b.t) / b.life) * 1.6, 0, 1);
    g.fillStyle = b.c;
    if (b.shape === 1) {
      g.globalAlpha = k * clamp(b.t * 5, 0, 1);
      g.beginPath();
      g.arc(b.x, b.y, b.r, 0, TAU);
      g.fill();
      g.globalAlpha = 1;
    } else if (b.shape === 2) {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.t * 9);
      g.fillRect(-b.r * k, -b.r * 0.6 * k, b.r * 2 * k, b.r * 1.2 * k);
      g.restore();
    } else {
      g.beginPath();
      g.arc(b.x, b.y, Math.max(0, b.r * k), 0, TAU);
      g.fill();
    }
  }
  bits = bits.filter((b) => b.t < b.life);
};
const drawWords = (dt: number) => {
  const g = pen.g;
  for (const w of words) {
    w.t += dt * 0.8;
    g.globalAlpha = clamp((1 - w.t) * 2.5, 0, 1);
    figure(w.s, w.x, w.y - 26 * S * Math.min(1, w.t * 1.6), 19 * Math.max(0.9, S), w.c);
  }
  g.globalAlpha = 1;
  words = words.filter((w) => w.t < 1);
};
const say = (s: string, p: P, c = "#fff") => {
  pen.g.font = `400 19px "Luckiest Guy","Arial Black",sans-serif`;
  const h = pen.g.measureText(s).width / 2 + 8,
    x = clamp(X(p.x), h, innerWidth - h),
    y = Y(p.y);
  words = words.filter((w) => Math.hypot(w.x - x, w.y - y) > 20);
  words.push({ s, x, y, c, t: 0 });
};
const tip = (what: string, sec = 4) => {
  if (mode === "ad") return;
  $("tip").textContent = what;
  tipT = sec;
};
/** A tip that is only useful the first time. */
const once = (k: string, what: string, sec = 6) => {
  if (mode !== "play" || save.known.includes("t-" + k)) return;
  save.known.push("t-" + k);
  store();
  tip(what, sec);
};

/* ---------- what the rules report ---------- */
const happen = () => {
  for (const e of game.events.splice(0)) {
    if (e.e === "fed") {
      play("fed");
      fed = 1;
      burst(onScreen({ x: FIRE.x, y: FIRE.y - 18 }), 14, ["#ffd23c", "#ff7a1c", "#fff0a3"], 150, -60, 2.6, 0.7);
      helpedFeed = true;
    } else if (e.e === "full") {
      play("full");
      tip(t("The fire is full. More would be wasted."), 2.5);
    } else if (e.e === "empty") {
      play("no");
      tip(t(level.mine ? "Nothing left to burn. Send people out." : "Nothing left to burn. Send people for wood."), 3);
    } else if (e.e === "firedead") {
      play("dead");
      shake = 1;
      say(t("The fire is out!"), { x: FIRE.x, y: FIRE.y - 90 }, "#ff8a7a");
    } else if (e.e === "got") {
      play("got");
      say(
        figures(`+${e.n}`),
        { x: FIRE.x + (e.what === "wood" ? -46 : 50), y: FIRE.y - 6 },
        e.what === "wood" ? "#ffd79a" : "#c9c4ff",
      );
      const j = $(e.what);
      j.classList.remove("up");
      void j.offsetWidth;
      j.classList.add("up");
    } else if (e.e === "chop") {
      play(e.what);
      const p = game.people.find((q) => q.x === e.at.x && q.y === e.at.y);
      if (p) swingT[p.id] = 1;
      burst(
        onScreen({ x: e.at.x + 9, y: e.at.y - 12 }),
        4,
        e.what === "wood" ? ["#d79a5b", "#fff"] : ["#6d679a", "#2b2740", "#fff"],
        70,
        260,
        1.8,
        0.4,
        2,
      );
    } else if (e.e === "cold") {
      const p = game.people[e.id];
      if (p.state !== "rest") {
        play("cold");
        say(t("Brr!"), { x: p.x, y: p.y - 50 }, "#a9dcff");
        once("cold", t("Too cold! They turn round before they freeze, if they can."));
      } else if (indoors(p)) {
        play("cold");
        say(t("Brr!"), { x: p.x, y: p.y - 74 }, "#a9dcff");
      }
    } else if (e.e === "froze") {
      const p = game.people[e.id];
      play("froze");
      shake = Math.max(shake, 0.5);
      burst(onScreen({ x: p.x, y: p.y - 18 }), 14, ["#fff", C.ice, "#8fd0ff"], 130, 300, 2.8, 0.6, 2);
      say(t("Frozen!"), { x: p.x, y: p.y - 56 }, "#bfeaff");
      once("froze", t("Someone froze! Tap them, and somebody will bring them to the fire."), 7);
    } else if (e.e === "thawed") {
      const p = game.people[e.id];
      play("thawed");
      burst(onScreen({ x: p.x, y: p.y - 16 }), 10, ["#bfeaff", "#fff", "#ffd23c"], 100, 260, 2.4, 0.5);
      say(t("Thawed!"), { x: p.x, y: p.y - 50 }, "#ffe27a");
    } else if (e.e === "help") {
      play("help");
      say(t("On my way!"), { x: game.people[e.id].x, y: game.people[e.id].y - 50 }, "#bff7a0");
    } else if (e.e === "lost") {
      play("lost");
      say(t("Too late"), { x: game.people[e.id].x, y: game.people[e.id].y - 56 }, "#ff9a9a");
    } else if (e.e === "built") {
      play("built");
      const i = game.pads.findIndex((p) => p.x === e.at.x && p.y === e.at.y);
      built[i] = 1;
      const at1 = e.kind === "furnace" ? FIRE : e.at;
      burst(onScreen({ x: at1.x, y: at1.y - 20 }), 22, [C.woodL, C.gold, "#fff"], 190, 380, 3.4, 0.8, 2);
      say(t(e.kind === "furnace" ? "Bigger!" : "Built!"), { x: at1.x, y: at1.y - 60 }, C.gold);
    } else if (e.e === "knock") {
      play("knock");
      $("askp").textContent = t(
        e.n === 1 ? "{n} person is at the gate, half frozen." : "{n} people are at the gate, half frozen.",
        { n: e.n },
      );
      $("yes").textContent = e.n === 1 ? t("Let them in") : t("Let all {n} in", { n: e.n });
      if (mode !== "ad") show("ask", true);
    } else if (e.e === "came") {
      play("came");
      show("ask", false);
      say(t(e.n === 1 ? "{n} person" : "{n} people", { n: `+${e.n}` }), { x: GATE.x + 24, y: GATE.y - 60 }, "#bff7a0");
    } else if (e.e === "went") {
      play("went");
      show("ask", false);
      tip(t(e.asked ? "They walk on to the next town." : "Nobody opened. They walk on to the next town."), 3);
    } else if (e.e === "bell") {
      play(e.home ? "bellin" : "bellout");
      helpedBell = true;
    } else if (e.e === "warn") play("warn");
    else if (e.e === "storm") {
      if (e.on) {
        play("storm");
        shake = Math.max(shake, 0.6);
      } else {
        stormEnd = game.time;
        if (game.home) once("over", t("The storm is over. Ring again and they go back to work."), 6);
      }
    } else if (e.e === "lit") {
      play("fed");
      burst(onScreen({ x: e.at.x, y: e.at.y - 6 }), 12, ["#ffd23c", "#ff7a1c", "#fff0a3"], 120, -40, 2.4, 0.6);
      say(figures(`-${LOGS}`), { x: e.at.x, y: e.at.y - 34 }, "#ffd79a");
    } else if (e.e === "stray") {
      play("stray");
      say(t("Help!"), { x: e.at.x, y: e.at.y - 56 }, "#bfeaff");
    } else if (e.e === "walk") {
      play("came");
      const right = e.at.x > FIRE.x;
      say(t("Hello?"), { x: e.at.x, y: e.at.y - 56 }, "#ffe27a");
      tip(
        t(
          right
            ? e.n === 1
              ? "{n} person comes on foot, from the right."
              : "{n} people come on foot, from the right."
            : e.n === 1
              ? "{n} person comes on foot, from the left."
              : "{n} people come on foot, from the left.",
          { n: e.n },
        ),
        4,
      );
    } else if (e.e === "bare") tip(t("That was the last tree. Only coal is left now."), 5);
    else if (e.e === "end") {
      play(e.won ? "win" : "lose");
      $("tip").textContent = "";
      show("ask", false);
      if (e.won)
        for (let i = 0; i < 5; i++)
          burst(
            { x: X(40 + i * 80), y: Y(170 + spot(i, 2) * 90) },
            14,
            [C.gold, "#ff4f9a", "#6fd0ff", "#fff", "#7be04b"],
            260,
            380,
            3.6,
            1.4,
            2,
          );
    }
  }
};

/* ---------- the town ---------- */
const flakes = Array.from({ length: 190 }, (_, i) => ({ x: spot(i, 3), y: spot(i, 8), z: 0.45 + spot(i, 5) * 0.9 }));
const glow = (g: CanvasRenderingContext2D, x: number, y: number, r: number, stops: [number, string][], flat = K) => {
  if (r <= 0) return;
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [a, c] of stops) q.addColorStop(a, c);
  g.fillStyle = q;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
};
const lampOf = (p: Person) =>
  (p.state !== "rest" || (p.coming && p.moving)) && p.state !== "frozen" && p.state !== "lost";
const indoors = (p: Person) =>
  p.state === "rest" && p.house >= 0 && Math.hypot(p.x - game.pads[p.house].x, p.y - game.pads[p.house].y) < 6;
/** How warm the coldest one in a house is, 1 if nobody is there. Below CHILLY they would rather be at the fire. */
const CHILLY = 0.45,
  coldest = (h: Town["pads"][number]) =>
    game.people.reduce((w, p) => (p.house >= 0 && game.pads[p.house] === h && indoors(p) ? Math.min(w, p.warm) : w), 1);
/** Who freezes in a house lies in front of it, and several would lie in one place and look like one. So the picture puts
    them side by side, as far apart as a finger needs, and nobody moves over when one of them is carried home. */
const SIDE = 30,
  sides = new WeakMap<Person, number>();
const lying = (p: Person): P => {
  const lies = (q: Person) =>
    (q.state === "frozen" || q.state === "lost") && !(q.with >= 0 && game.people[q.with].state === "carry");
  if (!lies(p)) {
    sides.delete(p);
    return p;
  }
  const apart = (SIDE * Math.max(S, 0.95)) / S,
    /* 0, right, left, further right, ... */
    at = (q: Person, n: number) => ({ x: q.x + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * apart, y: q.y });
  let n = sides.get(p);
  if (n === undefined) {
    const there = game.people.filter((q) => q !== p && sides.has(q) && lies(q)).map((q) => at(q, sides.get(q)!));
    /* who lies out in the cold doesn't seem to lie in the warm circle, as long as there is room elsewhere */
    const fire = (q: P) => Math.hypot(q.x - FIRE.x, q.y - FIRE.y) < game.radius + 14,
      free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => {
        const me = at(p, i);
        return (
          (!i || (X(me.x) >= 16 && X(me.x) <= innerWidth - 16)) &&
          there.every((q) => Math.hypot(q.x - me.x, q.y - me.y) >= apart * 0.8)
        );
      });
    n = free.find((i) => !i || fire(p) || !fire(at(p, i))) ?? free[0] ?? 0;
    sides.set(p, n);
  }
  return at(p, n);
};
const windAt = () => 0.12 + storm * 0.9;
const scene = (dt: number) => {
  const g = pen.g,
    time = pen.time,
    w = innerWidth,
    h = innerHeight,
    t = game.time,
    o = game.outcome,
    L = level,
    won = !!o?.won,
    cold = game.cold,
    k = S;
  const deep = Math.max(1, ...L.storms.map((s) => s.cold)) - L.cold;
  /* a night without storms looks as cold as it is */
  const rough = L.storms.length ? (cold - L.cold) / Math.max(12, deep) : (cold - 14) / 18;
  storm += ((won ? 0 : clamp(rough, 0, 1)) - storm) * Math.min(1, dt * 3);
  hot += (game.heat - hot) * Math.min(1, dt * 5);
  melt += (Math.max(game.radius, 0) - melt) * Math.min(1, dt * (game.radius > melt ? 1.4 : 0.5));
  fed = Math.max(0, fed - dt * 2.5);
  day += ((won ? 1 : clamp((t - L.dawn + 9) / 9, 0, 1) * 0.55 * (1 - storm)) - day) * Math.min(1, dt * 2);
  const snow = clamp(
      0.3 + (t / L.dawn) * 0.45 + L.storms.reduce((a, s) => a + clamp((t - s.at) / s.len, 0, 1) * 0.14, 0),
      0,
      1,
    ),
    R = game.radius,
    fx = X(FIRE.x),
    fy = Y(FIRE.y),
    upgrade = game.pads.find((p) => p.kind === "furnace")?.level ?? 0;
  if (!back) {
    back = paintBack(false);
    dawnBack = paintBack(true);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(back, 0, 0);
  if (day > 0.01) {
    g.globalAlpha = day;
    g.drawImage(dawnBack!, 0, 0);
    g.globalAlpha = 1;
  }
  g.setTransform(
    dpr,
    0,
    0,
    dpr,
    still ? 0 : (Math.random() - 0.5) * shake * 7 * dpr,
    still ? 0 : (Math.random() - 0.5) * shake * 7 * dpr,
  );
  /* drifts pile up away from the fire */
  for (let i = 0; i < 26; i++) {
    const x = spot(i, 21) * 460 - 30,
      y = 90 + spot(i, 22) * 420,
      d = Math.hypot(x - FIRE.x, y - FIRE.y);
    if (d < 128) continue;
    const s = snow * (0.6 + spot(i, 23) * 0.7);
    g.fillStyle = "rgba(140,168,220,.4)";
    g.beginPath();
    g.ellipse(X(x), Y(y) + 2 * k, 24 * s * k, 7 * s * k, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#fbfdff";
    g.beginPath();
    g.ellipse(X(x), Y(y), 23 * s * k, 6.5 * s * k, 0, 0, TAU);
    g.fill();
  }
  /* bare, wet earth where the fire has melted the snow */
  if (melt > 8) {
    glow(g, fx, fy, melt * k * 1.04, [
      [0, "rgba(122,88,64,.95)"],
      [0.62, "rgba(136,104,82,.85)"],
      [0.86, "rgba(164,142,132,.55)"],
      [1, "rgba(190,190,215,0)"],
    ]);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        d = 30 + Math.sqrt(spot(i, 31)) * 105;
      if (d > melt * 0.88) continue;
      const x = FIRE.x + Math.cos(a) * d,
        y = FIRE.y + Math.sin(a) * d;
      if (i % 3) {
        g.fillStyle = i % 2 ? "#6f5442" : "#a78a70";
        g.beginPath();
        g.ellipse(X(x), Y(y), (2.2 + spot(i, 5) * 3) * k, (1.4 + spot(i, 6) * 1.6) * k, 0, 0, TAU);
        g.fill();
      } else {
        g.strokeStyle = "#7f9a4a";
        g.lineWidth = 1.5 * k;
        g.beginPath();
        for (const q of [-2.5, 0, 2.5]) {
          g.moveTo(X(x) + q * 0.5 * k, Y(y));
          g.lineTo(X(x) + q * k, Y(y) - 5 * k);
        }
        g.stroke();
      }
    }
  }
  /* places to build */
  game.pads.forEach((p, i) => {
    if (p.level >= p.max) return;
    if (p.level && p.kind !== "furnace") return;
    const can = game.stock.wood >= game.cost(p) && !o,
      x = X(p.x),
      y = Y(p.y);
    g.setLineDash([7 * k, 5 * k]);
    g.lineDashOffset = can && !still ? -time * 14 : 0;
    g.lineWidth = 2.6 * k;
    g.strokeStyle = can ? "#e08a00" : "rgba(70,96,160,.75)";
    g.fillStyle = can ? "rgba(255,214,90,.4)" : "rgba(130,158,214,.28)";
    g.beginPath();
    g.ellipse(x, y, 25 * k, 19 * K * k, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.setLineDash([]);
  });
  for (const f of game.fires) {
    if (f.left <= 0) continue;
    glow(g, X(f.x), Y(f.y), GLOW * squeeze(cold) * k, [
      [0, "rgba(122,88,64,.8)"],
      [0.6, "rgba(150,122,104,.6)"],
      [1, "rgba(190,190,215,0)"],
    ]);
  }
  /* everything that stands, from the back to the front */
  const all: { y: number; f: () => void }[] = [],
    left = L.trees === undefined ? 1 : Math.max(0, game.trees) / L.trees;
  for (const q of woods)
    all.push({
      y: q.y,
      f: () => {
        if (q.forest >= 0 && L.trees !== undefined && q.forest >= Math.ceil(left * FOREST.length)) {
          stump(X(q.x), Y(q.y), k);
          return;
        }
        const c = trees[q.kind][Math.round(snow * 3)],
          z = q.k * 1.12,
          sway = still ? 0 : Math.sin(time * (1.1 + storm * 5) + q.x) * (0.006 + storm * 0.03);
        g.save();
        g.translate(X(q.x), Y(q.y));
        g.transform(1, 0, sway, 1, 0, 0);
        g.drawImage(c, -24 * k * z, -60 * k * z, 48 * k * z, 68 * k * z);
        g.restore();
      },
    });
  for (const q of OLD)
    all.push({
      y: q.y,
      f: () =>
        house(
          X(q.x),
          Y(q.y) + 6 * k,
          k * q.k,
          won ? 3 : clamp(Math.floor((hot - q.on) / 7) + 1, 0, 3),
          Math.min(1, snow + 0.25),
          false,
          "#5f6da3",
        ),
    });
  if (L.mine) all.push({ y: COAL.y - 16, f: () => mine(X(COAL.x + 10), Y(COAL.y - 16), k * 0.95, snow) });
  if (L.guests)
    all.push({ y: GATE.y - 14, f: () => gate(X(GATE.x - 4), Y(GATE.y - 14), k, game.gate ? 0.35 : 0, snow) });
  game.pads.forEach((p, i) => {
    if (!p.level || p.kind === "furnace") return;
    const pop = 1 + Math.sin(clamp(1 - (built[i] ?? 0), 0, 1) * Math.PI) * 0.18;
    all.push({
      y: p.y,
      f: () =>
        p.kind === "house"
          ? house(
              X(p.x),
              Y(p.y) + 8 * k,
              k * 1.02 * pop,
              game.people.filter((q) => q.house === i && indoors(q)).length,
              snow,
              game.warmAt(p),
            )
          : stove(X(p.x), Y(p.y) + 3 * k, k * 0.95 * pop, snow),
    });
  });
  game.fires.forEach((f, i) =>
    all.push({ y: f.y, f: () => campfire(X(f.x), Y(f.y), k * 0.95, clamp(f.left / 8, 0, 1), i * 5) }),
  );
  all.push({
    y: FIRE.y + 6,
    f: () => {
      furnace(fx, fy + 10 * k, k * (0.98 + upgrade * 0.05) * (1 + fed * 0.035), hot, upgrade, snow);
      piles(fx, fy + 12 * k, k, game.stock.wood, game.stock.coal);
    },
  });
  for (const p of game.people) {
    if (indoors(p)) continue;
    const x = X(lying(p).x),
      y = Y(p.y),
      near = p.state === "rest" && !p.moving,
      face = near ? (p.x < FIRE.x ? 1 : -1) : p.state === "work" ? (p.job === "coal" ? 1 : p.id % 2 ? 1 : -1) : p.face;
    swingT[p.id] = Math.max(0, (swingT[p.id] ?? 0) - dt * 3.2);
    const carried = p.state === "frozen" && p.with >= 0 && game.people[p.with].state === "carry";
    all.push({
      y: p.y + (carried ? 0.5 : 0),
      f: () => {
        if (carried) {
          g.save();
          g.translate(x - game.people[p.with].face * 11 * k, y - 5 * k);
          g.rotate(-0.2 * game.people[p.with].face);
          person(0, 0, k * 0.92, { coat: p.id, ice: 1, seed: p.id });
          g.restore();
          return;
        }
        const lost = p.state === "lost";
        person(x, y, k * 1.02, {
          coat: p.id,
          face,
          walk: p.moving && mode !== "pause",
          warm: p.warm,
          load: p.load,
          tool: p.state === "work" ? p.job : null,
          swing: p.state === "work" ? 0.25 + (swingT[p.id] ?? 0) : 0,
          ice: lost ? 2 : p.state === "frozen" ? 1 : 0,
          cheer: won,
          carry: p.state === "carry",
          lamp: lampOf(p) && !p.load,
          warmHands: near && !won,
          seed: p.id * 1.7,
        });
      },
    });
  }
  if (game.gate)
    for (let i = 0; i < game.gate.n; i++)
      all.push({
        y: GATE.y + 6 + (i % 2) * 11,
        f: () =>
          person(X(GATE.x - 22 - i * 14), Y(GATE.y + 6 + (i % 2) * 11), k, {
            coat: game.people.length + i,
            face: 1,
            warm: 0.4,
            lamp: i === 0,
            seed: i * 2.3 + 9,
          }),
      });
  all.sort((a, b) => a.y - b.y);
  for (const q of all) q.f();
  /* night: a dark sheet over the town with the lights cut into it */
  if (!shade) shade = document.createElement("canvas");
  const Q = 0.25,
    sw = Math.ceil(w * Q),
    sh = Math.ceil(h * Q);
  if (shade.width !== sw || shade.height !== sh) {
    shade.width = sw;
    shade.height = sh;
  }
  const s = shade.getContext("2d")!;
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = "source-over";
  const mix = (a: number[], b: number[], q: number) => a.map((v, i) => v + (b[i] - v) * q),
    amb = mix(mix([106, 130, 204], [84, 104, 176], storm), [255, 246, 238], day);
  s.fillStyle = `rgb(${amb.map(Math.round).join()})`;
  s.fillRect(0, 0, sw, sh);
  s.setTransform(Q, 0, 0, Q, 0, 0);
  const top = s.createLinearGradient(0, horizon - 40 * k, 0, horizon + 26 * k);
  top.addColorStop(0, "#fff");
  top.addColorStop(1, "rgba(255,255,255,0)");
  s.globalAlpha = 1 - storm * 0.45;
  s.fillStyle = top;
  s.fillRect(0, 0, w, horizon + 26 * k);
  s.globalAlpha = 1;
  const flick = 1 + (still ? 0 : Math.sin(time * 9) * 0.012 + Math.sin(time * 23) * 0.01) + fed * 0.05,
    soft: [number, string][] = [
      [0, "rgba(255,238,204,1)"],
      [0.5, "rgba(255,214,158,.97)"],
      [0.78, "rgba(255,176,118,.62)"],
      [1, "rgba(200,130,130,0)"],
    ];
  if (hot > 0.5) {
    glow(s, fx, fy, R * 1.22 * k * flick, soft);
    glow(
      s,
      fx,
      fy - 26 * k,
      46 * k,
      [
        [0, "rgba(255,255,255,.9)"],
        [1, "rgba(255,220,170,0)"],
      ],
      1,
    );
  }
  for (const p of game.pads)
    if (p.level && p.kind === "stove") glow(s, X(p.x), Y(p.y), STOVE * squeeze(cold) * 1.15 * k * flick, soft);
    else if (
      p.level &&
      p.kind === "house" &&
      game.people.some((q) => q.house >= 0 && game.pads[q.house] === p && indoors(q))
    ) {
      glow(
        s,
        X(p.x),
        Y(p.y) - 8 * k,
        40 * k,
        [
          [0, "rgba(255,226,160,1)"],
          [0.5, "rgba(255,190,110,.6)"],
          [1, "rgba(255,150,80,0)"],
        ],
        0.8,
      );
    }
  for (const f of game.fires)
    if (f.left > 0)
      glow(s, X(f.x), Y(f.y), GLOW * squeeze(cold) * 1.15 * k * flick * Math.min(1, 0.55 + f.left / 9), soft);
  for (const q of OLD)
    if (hot > q.on || won)
      glow(
        s,
        X(q.x),
        Y(q.y) - 8 * k,
        34 * k,
        [
          [0, "rgba(255,226,160,.8)"],
          [1, "rgba(255,150,80,0)"],
        ],
        0.8,
      );
  const lamp: [number, string][] = [
    [0, "rgba(255,232,180,.95)"],
    [0.5, "rgba(255,206,140,.6)"],
    [1, "rgba(230,160,130,0)"],
  ];
  for (const p of game.people)
    if (lampOf(p)) glow(s, X(p.x) + p.face * 8 * k, Y(p.y) - 12 * k, 34 * k, lamp, 0.9);
    else if (p.state === "frozen" || p.state === "lost")
      glow(
        s,
        X(lying(p).x),
        Y(p.y) - 18 * k,
        36 * k,
        [
          [0, "rgba(240,250,255,1)"],
          [0.6, "rgba(220,240,255,.8)"],
          [1, "rgba(150,200,255,0)"],
        ],
        1.1,
      );
  if (L.guests) glow(s, X(GATE.x + 27), Y(GATE.y - 14) - 40 * k, 46 * k, lamp, 1);
  if (game.gate) glow(s, X(GATE.x - 30), Y(GATE.y), 44 * k, lamp, 0.9);
  if (L.mine) glow(s, X(COAL.x + 10), Y(COAL.y - 16) - 14 * k, 38 * k, lamp, 1);
  g.save();
  g.globalCompositeOperation = "multiply";
  g.imageSmoothingEnabled = true;
  g.drawImage(shade, 0, 0, w, h);
  g.globalCompositeOperation = "lighter";
  if (hot > 0.5) {
    glow(
      g,
      fx,
      fy - 20 * k,
      Math.min(120, 40 + R * 0.6) * k * flick,
      [
        [0, `rgba(255,150,50,${0.34 + fed * 0.2})`],
        [1, "rgba(255,110,30,0)"],
      ],
      0.9,
    );
  }
  g.restore();
  /* the edge of the warm circle */
  if (R > 4 && !won) {
    const thin = storm > 0.2 || R < 58;
    g.setLineDash([10 * k, 8 * k]);
    g.lineDashOffset = still ? 0 : -time * 9;
    g.lineWidth = 2.6 * k;
    g.strokeStyle = thin ? "rgba(255,150,90,.95)" : "rgba(255,206,120,.8)";
    g.beginPath();
    g.ellipse(fx, fy, R * k, R * K * k, 0, 0, TAU);
    g.stroke();
    for (const p of game.pads)
      if (p.level && p.kind === "stove") {
        const r = STOVE * squeeze(cold) * k;
        g.lineWidth = 1.8 * k;
        g.beginPath();
        g.ellipse(X(p.x), Y(p.y), r, r * K, 0, 0, TAU);
        g.stroke();
      }
    for (const f of game.fires)
      if (f.left > 0) {
        const r = GLOW * squeeze(cold) * k;
        g.lineWidth = 1.8 * k;
        g.beginPath();
        g.ellipse(X(f.x), Y(f.y), r, r * K, 0, 0, TAU);
        g.stroke();
      }
    g.setLineDash([]);
  }
  /* smoke, sparks and breath */
  if (dt > 0 && !still) {
    const wind = windAt() * 90 * k;
    if (hot > 1 && Math.random() < dt * (4 + hot * 0.14))
      bit(
        fx + (Math.random() - 0.5) * 6 * k,
        fy - (98 + upgrade * 5) * k,
        wind * (0.5 + Math.random() * 0.4),
        -(34 + Math.random() * 16) * k,
        0,
        5 * k,
        Math.random() < 0.5 ? "rgba(196,200,226,.42)" : "rgba(150,152,190,.42)",
        2.4,
        1,
        7 * k,
      );
    if (hot > 20 && Math.random() < dt * hot * 0.09)
      bit(
        fx + (Math.random() - 0.5) * 8 * k,
        fy - 98 * k,
        wind * 0.6 + (Math.random() - 0.5) * 40 * k,
        -(70 + Math.random() * 50) * k,
        40 * k,
        1.5 * k,
        "#ffb52e",
        1.1,
      );
    game.pads.forEach((p, i) => {
      if (
        p.level &&
        p.kind === "house" &&
        Math.random() < dt * 2 &&
        game.people.some((q) => q.house === i && indoors(q))
      )
        bit(X(p.x + 17.5), Y(p.y) - 52 * k, wind * 0.5, -20 * k, 0, 3 * k, "rgba(214,220,240,.5)", 1.8, 1, 5 * k);
    });
    for (const p of game.people)
      if (p.state !== "frozen" && p.state !== "lost" && !indoors(p) && !game.warmAt(p) && Math.random() < dt * 1.3)
        bit(
          X(p.x) + p.face * 9 * k,
          Y(p.y) - 24 * k,
          p.face * 9 * k + wind * 0.3,
          -7 * k,
          0,
          2 * k,
          "rgba(235,244,255,.75)",
          0.9,
          1,
          5 * k,
        );
  }
  drawBits(dt);
  /* the storm itself: haze, then snow that turns into streaks */
  if (storm > 0.02) {
    for (let i = 0; i < 4; i++) {
      const z = ((time * (0.05 + i * 0.013) + i * 0.31) % 1.4) - 0.2;
      glow(
        g,
        z * w,
        sceneTop + (sceneBottom - sceneTop) * (0.18 + i * 0.22),
        w * 0.62,
        [
          [0, `rgba(214,230,255,${0.34 * storm})`],
          [1, "rgba(206,224,255,0)"],
        ],
        0.35,
      );
    }
    g.fillStyle = `rgba(190,212,255,${0.12 * storm})`;
    g.fillRect(0, 0, w, h);
  }
  if (storm > 0.02 && hot > 0.5) {
    g.save();
    g.globalCompositeOperation = "lighter";
    glow(
      g,
      fx,
      fy - 22 * k,
      (34 + R * 0.7) * k * flick,
      [
        [0, `rgba(255,140,40,${0.3 * storm})`],
        [1, "rgba(255,110,30,0)"],
      ],
      0.95,
    );
    g.restore();
  }
  const many1 = Math.round((won ? 14 : 46 + storm * 144) * (still ? 0.4 : 1));
  g.fillStyle = "#fff";
  g.strokeStyle = "rgba(255,255,255,.75)";
  g.lineCap = "round";
  for (let i = 0; i < many1; i++) {
    const f = flakes[i],
      v = still ? 0 : time,
      y = ((f.y + v * (0.07 + storm * 0.34) * f.z) % 1) * (h + 20) - 10,
      x = ((((f.x + v * (0.02 + storm * 0.42) * f.z + Math.sin(v * 0.8 + i) * 0.012) % 1) + 1) % 1) * (w + 60) - 30;
    if (storm > 0.25) {
      const l = (5 + storm * 19) * f.z;
      g.lineWidth = (0.9 + f.z * 1.2) * Math.min(1.3, k);
      g.globalAlpha = 0.35 + f.z * 0.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - l * 1.1, y - l * 0.75);
      g.stroke();
    } else {
      g.globalAlpha = 0.55 + f.z * 0.35;
      g.beginPath();
      g.arc(x, y, (0.8 + f.z * 1.2) * Math.min(1.4, k), 0, TAU);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  /* frost creeps in from the edges of the screen */
  const frost = clamp(storm * 0.75 + (o && !won ? 0.5 : 0), 0, 1);
  if (frost > 0.02) {
    const v = g.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.38, w / 2, h * 0.5, Math.hypot(w, h) * 0.56);
    v.addColorStop(0, "rgba(200,228,255,0)");
    v.addColorStop(1, `rgba(214,236,255,${0.62 * frost})`);
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  }
  signs();
  drawWords(dt);
  game.pads.forEach((_, i) => {
    built[i] = Math.max(0, (built[i] ?? 0) - dt * 2.6);
  });
};
/** What has to be readable in any weather: prices, and who is getting cold. */
const signs = () => {
  const g = pen.g,
    k = S,
    time = pen.time,
    o = game.outcome;
  if (o?.won) return;
  const z = Math.max(k, 0.95);
  const warmth = (x: number, y: number, w: number, warm: number) => {
    const low = warm < TURN,
      thick = (w * 3.5) / 19;
    rr(x - w / 2 - 1.5, y - 1.5, w + 3, thick + 3 * z, 4);
    g.fillStyle = low && Math.sin(time * 12) > 0 ? "#fff" : C.ink;
    g.fill();
    if (warm > 0.02) {
      rr(x - w / 2, y, w * warm, thick, 2);
      g.fillStyle = low ? "#59b7ff" : warm < 0.5 ? "#ffd23c" : "#ff9a2e";
      g.fill();
    }
  };
  game.pads.forEach((p) => {
    if (p.level >= p.max || (p.level && p.kind !== "furnace")) return;
    const cost = game.cost(p),
      can = game.stock.wood >= cost && !o,
      x = X(p.x),
      y = Y(p.y) - 3 * k - (can && !still ? Math.abs(Math.sin(time * 4)) * 4 * k : 0);
    at(x, y, z, () => {
      rr(-23, -40, 46, 45, 9);
      g.globalAlpha = can ? 1 : 0.86;
      paint(can ? "#fff6df" : "#c3d0ea", 2.2);
      at(0, -22, 0.98, () =>
        p.kind === "house" ? SIGN.house() : p.kind === "stove" ? SIGN.stove(0.82) : SIGN.furnace(),
      );
      if (p.kind === "furnace") at(15, -32, 0.72, () => SIGN.up());
      g.globalAlpha = 1;
      rr(-19, -7, 38, 16, 8);
      paint(can ? C.gold : "#8c9cc4", 1.8);
      log(-9, 1.2, 13, 2.7, -0.3);
      g.fillStyle = C.ink;
      g.font = `400 14px "Luckiest Guy","Arial Black",sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      g.fillText(figures(cost), 8, 6.3);
    });
  });
  for (const f of game.fires) {
    const x = X(f.x),
      y = Y(f.y),
      can = game.stock.wood >= LOGS && !o;
    if (f.left > 0) {
      /* how long it still burns; it blinks as soon as it takes more */
      const r = 9 * z,
        cy = y - 38 * k,
        low = f.left <= EMBERS;
      oval(x, cy, r + 2, r + 2, C.ink);
      g.beginPath();
      g.moveTo(x, cy);
      g.arc(x, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(f.left / BURN, 0, 1));
      g.closePath();
      g.fillStyle = low && Math.sin(time * 12) > 0 ? "#fff" : "#ff9a2e";
      g.fill();
      if (!low) continue;
    }
    const up = f.left > 0 ? 50 * k : 12 * k;
    at(x, y - up, z, () => {
      rr(-20, -17, 40, 18, 9);
      g.globalAlpha = can ? 1 : 0.86;
      paint(can ? C.gold : "#8c9cc4", 1.8);
      g.globalAlpha = 1;
      log(-8, -7.5, 14, 2.9, -0.3);
      g.fillStyle = C.ink;
      g.font = `400 14px "Luckiest Guy","Arial Black",sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      g.fillText(figures(LOGS), 8, -2.6);
    });
  }
  for (const p of game.people) {
    if (p.state === "lost" || indoors(p)) continue;
    const x = X(lying(p).x),
      y = Y(p.y);
    if (p.state === "frozen") {
      if (p.with >= 0 && game.people[p.with].state === "carry") continue;
      const left = clamp(1 + p.warm, 0, 1),
        going = p.with >= 0,
        thaw = p.t > 0,
        r = 11 * z,
        cy = y - 58 * k;
      oval(x, cy, r + 2, r + 2, C.ink);
      g.beginPath();
      g.moveTo(x, cy);
      g.arc(x, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * (thaw ? 1 : left));
      g.closePath();
      g.fillStyle = thaw ? "#ffb02e" : going ? "#6fe04b" : left < 0.4 && Math.sin(time * 12) > 0 ? "#fff" : "#ff5a4a";
      g.fill();
      if (!thaw) figure(going ? "✓" : "!", x, cy + 6 * z, 16 * z, "#fff");
      if (!going && !thaw && !still) {
        const q = (time * 1.1) % 1;
        g.strokeStyle = `rgba(255,255,255,${1 - q})`;
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(x, y - 14 * k, (12 + q * 18) * k, (12 + q * 18) * k, 0, 0, TAU);
        g.stroke();
      }
      continue;
    }
    if (p.warm > (p.state === "rest" && game.warmAt(p) ? 0.35 : 0.75)) continue;
    warmth(x, y - (p.load ? 53 : 43) * k, 19 * z, p.warm);
  }
  /* nobody sees who is in a house, so it shows how warm the coldest of them is */
  for (const p of game.pads) {
    const warm = coldest(p);
    if (warm < CHILLY) warmth(X(p.x), Y(p.y) - 62 * k, 30 * z, warm);
  }
};
/** A little bell, for the forecast and the card that explains it. */
const bellSign = () => {
  const g = pen.g;
  g.beginPath();
  g.moveTo(-9, 7);
  g.quadraticCurveTo(-6, 3, -6, -3);
  g.quadraticCurveTo(-5, -10, 0, -10);
  g.quadraticCurveTo(5, -10, 6, -3);
  g.quadraticCurveTo(6, 3, 9, 7);
  g.closePath();
  paint(C.gold, 1.6);
  oval(0, 9, 2.6, 2.4, C.goldD, 1.3);
};
/** The weather of the whole night on one line, with a bell where it is time to ring and a sun where it ends. */
const forecast = () => {
  const g = pen.g,
    w = Math.min(sceneW - 16, 624),
    x = sceneX + (sceneW - w) / 2,
    y = sat + 54,
    h = 36,
    L = level,
    t = game.time,
    c = Math.round(game.cold),
    T = 56;
  rr(x, y, w, h, 12);
  g.fillStyle = "rgba(20,24,72,.88)";
  g.fill();
  const lx = x + T,
    lw = w - T - 32,
    px = (s: number) => lx + (s / L.dawn) * lw,
    py = (q: number) => y + 6 + clamp((q - 8) / 40, 0, 1) * (h - 13);
  g.save();
  rr(x, y, w, h, 12);
  g.clip();
  for (const s of L.storms) {
    const a = px(s.at),
      b = px(s.at + s.len),
      on = t >= s.at && t < s.at + s.len,
      soon = t < s.at && s.at - t < WARN;
    g.fillStyle = on
      ? "rgba(120,190,255,.5)"
      : soon && Math.sin(pen.time * 9) > 0
        ? "rgba(255,70,80,.65)"
        : "rgba(110,160,255,.26)";
    g.fillRect(a, y, b - a, h);
  }
  const line = () => {
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const s = (i / 90) * L.dawn;
      g.lineTo(px(s), py(coldAt(L, s)));
    }
  };
  line();
  g.lineTo(lx + lw, y + h);
  g.lineTo(lx, y + h);
  g.closePath();
  g.fillStyle = "rgba(190,226,255,.28)";
  g.fill();
  line();
  g.strokeStyle = "#dff1ff";
  g.lineWidth = 2.4;
  g.lineJoin = "round";
  g.stroke();
  g.fillStyle = "rgba(14,16,52,.55)";
  g.fillRect(lx, y, px(t) - lx, h);
  g.restore();
  for (const s of L.storms) {
    const m = px(s.at + s.len / 2);
    g.fillStyle = "#fff";
    g.font = `800 12px "Baloo 2",system-ui,sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillText(figures(`-${s.cold}°`), m, y + 13);
  }
  for (const q of L.walkers ?? []) {
    /* who comes on foot, and when */
    const m = px(q.at) + 1,
      cy = y + h - 11;
    g.globalAlpha = t > q.at + 6 ? 0.35 : 1;
    oval(m, cy, 9.5, 9.5, "#ffe9b0", 1.6);
    g.save();
    g.beginPath();
    g.arc(m, cy, 8.6, 0, TAU);
    g.clip();
    at(m, cy + 15, 0.62, () => person(0, 0, 1, { coat: q.x > FIRE.x ? 6 : 8, seed: q.at }));
    g.restore();
    g.globalAlpha = 1;
  }
  for (const s of L.nobell ? [] : L.storms) {
    const m = px(s.at - RING),
      gone = t > s.at;
    g.globalAlpha = gone ? 0.35 : 1;
    at(
      m,
      y + h - 11,
      0.62 + (!gone && !still && t > s.at - WARN ? Math.abs(Math.sin(pen.time * 6)) * 0.14 : 0),
      bellSign,
    );
    g.globalAlpha = 1;
  }
  const sx = lx + lw + 13,
    sy = y + h / 2;
  g.strokeStyle = C.gold;
  g.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.beginPath();
    g.moveTo(sx + Math.cos(a) * 9.5, sy + Math.sin(a) * 9.5);
    g.lineTo(sx + Math.cos(a) * 12.5, sy + Math.sin(a) * 12.5);
    g.stroke();
  }
  oval(sx, sy, 6.5, 6.5, C.gold);
  const mx = px(Math.min(t, L.dawn));
  g.fillStyle = "#ff9a2e";
  g.fillRect(mx - 1.2, y + 2, 2.4, h - 4);
  oval(mx, py(game.cold), 5, 5, "#ff9a2e", 1.8);
  figure(figures(`-${c}°`), x + T / 2, y + h / 2 + 7, 19, storm > 0.3 ? "#9fdcff" : "#fff");
};
const draw = (dt: number) => {
  pen.time += dt;
  shake = Math.max(0, shake - dt * 3);
  const g = pen.g;
  g.lineCap = "round";
  scene(dt);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  forecast();
};

/* ---------- buttons ---------- */
const show = (el: string, on: boolean) => {
  if ($(el).hidden === on) $(el).hidden = !on;
};
const text = (el: Element, s: string) => {
  if (el.textContent !== s) el.textContent = s;
};
const iconOn = (c: HTMLCanvasElement, w: number, f: () => void) => {
  const g = pen.g;
  pen.g = c.getContext("2d")!;
  pen.g.setTransform(1, 0, 0, 1, 0, 0);
  pen.g.clearRect(0, 0, c.width, c.height);
  pen.g.scale(c.width / w, c.width / w);
  pen.g.lineCap = "round";
  f();
  pen.g = g;
};
let fuelShown = "";
const panel = () => {
  const g = game,
    playing = mode === "play" || mode === "ad";
  for (const j of ["wood", "coal"] as Job[]) {
    const b = $(j),
      n = g.crew[j];
    text(b.querySelector("span b")!, figures(g.stock[j]));
    text(b.querySelector("i span")!, figures(n));
    text(b.querySelector("i small")!, t(g.home ? "in" : "out"));
    b.querySelector(".more")!.classList.toggle(
      "no",
      g.crew.wood + g.crew.coal >= g.people.filter((p) => p.state !== "lost" && p.state !== "frozen").length,
    );
    b.querySelector(".less")!.classList.toggle("no", !n);
  }
  const f = $("feed"),
    fuel = g.fuel ?? "none";
  f.style.setProperty("--h", (g.heat / g.cap).toFixed(3));
  f.classList.toggle("none", fuel === "none");
  f.classList.toggle("low", playing && !g.outcome && fuel !== "none" && g.radius < 52);
  if (fuel !== fuelShown) {
    fuelShown = fuel;
    iconOn(f.querySelector("canvas")!, 46, () => at(23, 19, 1.15, () => (fuel === "coal" ? SIGN.coal() : SIGN.wood())));
  }
  const next = g.next,
    bell = $("bell"),
    soon = !!next && next.in < WARN && next.left > 4,
    crew = g.crew.wood + g.crew.coal,
    /* where the sky has no bells the button doesn't ask for it either, it only says how things are */
    alone = !!level.nobell && playing && !g.outcome && !g.home && g.away.length > 0,
    ring = !level.nobell && playing && !g.outcome && soon && !g.home && (crew > 0 || g.away.length > 0);
  const { out, close, lost } = ring || alone || g.home ? g.odds : { out: 0, close: 0, lost: 0 },
    ice = g.people.filter((p) => p.state === "frozen" && p.with < 0 && !g.warmAt(p)).length,
    calm = !next || next.in >= 14;
  let mood = "",
    word1 = t("Ring everyone home");
  if (g.home)
    word1 = ice
      ? storm > 0.3
        ? t("{n} frozen out there", { n: ice })
        : t(ice === 1 ? "{n} frozen. Tap to help!" : "{n} frozen. Tap them!", { n: ice })
      : out
        ? t("{n} coming home...", { n: out })
        : t(level.nobell ? "All in. Send them out?" : calm ? "All in. Back to work?" : "All in. Stay warm");
  else if (alone) {
    mood = lost ? "bad" : close ? "close" : "";
    word1 = lost
      ? t("{lost} of {out} too far out", { lost, out })
      : close
        ? t("{out} out, {close} may freeze", { out, close })
        : t("{out} out, all get home", { out });
  } else if (ring) {
    mood = lost ? "bad" : close ? "close" : "fine";
    word1 = lost
      ? t("Ring! {lost} too far out", { lost })
      : close
        ? t("Hurry! {close} may freeze", { close })
        : t(out ? "Ring now, all get home" : "Ring to keep them in");
  }
  bell.classList.toggle("home", g.home);
  for (const m of ["fine", "close", "bad"]) bell.classList.toggle(m, mood === m);
  bell.classList.toggle(
    "now",
    ring || (playing && !g.outcome && g.home && !ice && calm && !level.nobell && g.time > stormEnd + 1),
  );
  text(bell.querySelector("span")!, word1);
  const s = Math.floor(g.time);
  if (s === lastSecond) return;
  lastSecond = s;
  const wEl = $("warn");
  let word = "";
  if (next && !g.outcome) {
    if (next.in > 0 && next.in <= WARN) word = t("Storm in {n}", { n: Math.ceil(next.in) });
    else if (next.in <= 0) word = t("Storm: {n} s left", { n: Math.ceil(next.left) });
  }
  const dawn = !word && !g.outcome && L_left() <= 12;
  if (dawn) word = t("Dawn in {n}", { n: Math.ceil(L_left()) });
  text(wEl, word);
  wEl.classList.toggle("on", (!!next && next.in <= 0 && !!word) || dawn);
  text(
    $("count"),
    t(g.alive === 1 ? "{n} person, save {need}" : "{n} people, save {need}", { n: g.alive, need: level.need }),
  );
  const stars = starRow(g.alive + g.coming >= level.stars[0] ? 3 : g.alive + g.coming >= level.stars[1] ? 2 : 1);
  if ($("now").innerHTML !== stars) $("now").innerHTML = stars;
};
const L_left = () => level.dawn - game.time;
/** Works on press, and again and again while held. */
const press = (b: HTMLElement, f: () => void, repeat = 0) => {
  let timer = 0;
  const stop = () => {
      clearTimeout(timer);
      timer = 0;
    },
    go1 = () => {
      if (mode === "play") f();
    };
  b.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    wake();
    go1();
    if (!repeat) return;
    const again = () => {
      go1();
      timer = window.setTimeout(again, repeat);
    };
    stop();
    timer = window.setTimeout(again, 380);
  });
  for (const n of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(n, stop);
  b.addEventListener("click", (e) => {
    if (e.detail === 0) {
      wake();
      go1();
    }
  });
};
const send = (j: Job, by: 1 | -1) => {
  if (game.send(j, by)) play(by > 0 ? "tap" : "less");
  else {
    play("no");
    if (by > 0) tip(t("Everyone already has a job."), 2.5);
  }
};
for (const j of ["wood", "coal"] as Job[]) {
  press($(j).querySelector(".more")!, () => send(j, 1), 190);
  press($(j).querySelector(".less")!, () => send(j, -1), 190);
}
press(
  $("feed"),
  () => {
    game.feed();
  },
  230,
);
press($("bell"), () => {
  game.bell();
});
press($("yes"), () => {
  game.answer(true);
});
press($("no"), () => {
  game.answer(false);
});
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || game.outcome) return;
  const near = (p: P, up = 0) => Math.hypot(e.clientX - X(p.x), e.clientY - (Y(p.y) - up * S)),
    reachPx = Math.max(24, 27 * S);
  const ice = game.people
    .filter((p) => p.state === "frozen" && p.with < 0)
    .map((p) => ({ p, d: near(lying(p), 22) }))
    .sort((a, b) => a.d - b.d)[0];
  const small = game.fires.map((f, i) => ({ i, f, d: near(f, 12) })).sort((a, b) => a.d - b.d)[0];
  if (small && small.d < reachPx * 1.3 && !(ice && ice.d < small.d)) {
    if (!game.light(small.i)) {
      play("no");
      tip(
        small.f.left > EMBERS
          ? t("It burns well. More would be wasted.")
          : t("A small fire takes {n} wood. You have {have}.", { n: LOGS, have: game.stock.wood }),
        2.5,
      );
    }
    return;
  }
  if (ice && ice.d < reachPx * 1.45) {
    if (!game.help(ice.p.id)) {
      play("no");
      tip(t("Nobody warm enough is free to go."), 3);
    }
    return;
  }
  const i = game.pads
    .map((p, k) => k)
    .filter((k) => game.pads[k].level < game.pads[k].max && (!game.pads[k].level || game.pads[k].kind === "furnace"))
    .sort((a, b) => near(game.pads[a], 14) - near(game.pads[b], 14))[0];
  if (i !== undefined && near(game.pads[i], 14) < reachPx * 1.2) {
    const p = game.pads[i];
    if (!game.build(i)) {
      play("no");
      tip(t("That takes {n} wood. You have {have}.", { n: game.cost(p), have: game.stock.wood }), 2.5);
    }
    return;
  }
  if (near(FIRE, 34) < 46 * S) {
    game.feed();
    return;
  }
  if (near(WOOD, 18) < 62 * S) send("wood", 1);
  else if (level.mine && near(COAL, 26) < 58 * S) send("coal", 1);
});

/* ---------- the pointing hand: in the ad, and for the first few taps ---------- */
const handEl = $("hand");
let handX = 0,
  handY = 0;
const point = (el: Element | null, dt: number, down: boolean, speed = 7) => {
  show("hand", !!el);
  if (!el) return;
  const r = el.getBoundingClientRect(),
    x = r.left + r.width / 2,
    y = r.top + r.height * 0.55;
  if (!handX) {
    handX = innerWidth / 2;
    handY = innerHeight * 0.6;
  }
  const k = Math.min(1, dt * speed);
  handX += (x - handX) * k;
  handY += (y - handY) * k;
  handEl.style.transform = `translate(${handX - 19}px,${handY - 4}px) scale(${down ? 0.88 : 1})`;
};
const teach = (dt: number) => {
  let el: Element | null = null;
  if (mode === "play" && level === levels[0] && !game.outcome && !save.done[level.id]) {
    const next = game.next;
    if (!helpedFeed && game.time > 0.6) el = $("feed");
    else if (helpedFeed && game.crew.wood < 3 && !game.home && (!next || next.in > WARN))
      el = $("wood").querySelector(".more");
    else if (!helpedBell && next && next.in < 7 && next.in > -6) el = $("bell");
  }
  point(el, dt, !still && Math.sin(pen.time * 9) > 0.2);
};

/* ---------- screens ---------- */
const NEW: Record<string, [() => void, string]> = {
  feed: [
    () => {
      flames([{ x: 32, y: 48, h: 40, seed: 1 }]);
      at(32, 50, 0.95, () => SIGN.wood());
    },
    "Feed puts wood on the fire. A bigger fire warms a bigger circle, and burns faster too.",
  ],
  crew: [
    () => person(30, 58, 1.35, { coat: 0, load: "wood" }),
    "Plus sends someone out for wood. Everyone who works gets colder out there.",
  ],
  bell: [
    () => at(32, 32, 1.9, bellSign),
    "The bell calls everyone home. Ring it before the storm. Ring again to send them back to work.",
  ],
  sky: [
    () => {
      const g = pen.g;
      rr(5, 16, 54, 32, 7);
      g.fillStyle = "#1c2050";
      g.fill();
      g.strokeStyle = "#dff1ff";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(9, 24);
      g.lineTo(20, 24);
      g.lineTo(24, 41);
      g.lineTo(33, 41);
      g.lineTo(37, 24);
      g.lineTo(44, 24);
      g.stroke();
      oval(51, 32, 4.5, 4.5, C.gold);
    },
    "The line at the top is tonight's weather. Each dip is a storm, and the bell in front of it is when to ring. Hold out until the sun.",
  ],
  help: [
    () => person(32, 58, 1.25, { coat: 4, ice: 1 }),
    "People who get too cold freeze. Tap them, and someone carries them to the fire. The red ring is the time left.",
  ],
  gate: [
    () => {
      person(22, 57, 1.15, { coat: 6, warm: 0.4, lamp: true });
      person(46, 57, 1.15, { coat: 8, warm: 0.4, face: -1 });
    },
    "Strangers will knock at the gate. They can work, but they need a warm place too.",
  ],
  house: [
    () => at(32, 56, 0.86, () => house(0, 0, 1, 3, 0.3, true)),
    "Tap a sign to build there. A house keeps {room} people warm through a storm, even far from the fire.",
  ],
  coal: [
    () => at(32, 33, 1.5, () => SIGN.coal()),
    "Coal gives more than twice the heat of wood. The mine is far away. The fire takes coal first.",
  ],
  stove: [
    () => at(32, 58, 1.15, () => stove(0, 0, 1, 0)),
    "A small stove next to the work. People get warm there without walking home.",
  ],
  stray: [
    () => {
      person(32, 58, 1.2, { coat: 5, ice: 1 });
      figure("!", 53, 24, 24, "#ff5a4a");
    },
    "Sometimes somebody lies out in the snow. Tap them, and one of you carries them to the fire. In a storm neither of the two gets back.",
  ],
  fire: [
    () => campfire(32, 50, 1.5, 1, 1),
    "A ring of stones: tap it, and {logs} wood burn there for {seconds} seconds, in a storm too. Whoever lies near it thaws, gets warm, and walks home.",
  ],
  walk: [
    () => {
      person(22, 57, 1.15, { coat: 6, warm: 0.6, lamp: true, walk: true });
      person(46, 57, 1.15, { coat: 8, warm: 0.6, walk: true });
    },
    "Some come on foot, straight to the big fire. The small figure in the sky line shows when. In a storm they need a fire on their way: they stay there until they are warm.",
  ],
  nobell: [
    () => {
      at(32, 32, 1.9, bellSign);
      figure("?", 50, 28, 26, "#fff");
    },
    "Tonight the sky shows no bells. A short wind can be stood, a long storm can't. You decide whether to ring, and the button says who still gets home.",
  ],
  furnace: [
    () => at(32, 59, 0.5, () => furnace(0, 0, 1, 70, 2, 0)),
    "A bigger furnace gets more heat out of every log. The sign is behind it.",
  ],
  trees: [
    () => {
      stump(20, 50, 1.6);
      stump(44, 54, 1.4);
      lump(33, 28, 6);
    },
    "The forest is thin here. When the last tree is gone, only coal is left.",
  ],
};
const reset = (l: Level) => {
  level = l;
  game = new Town(l, 1);
  bits = [];
  words = [];
  built = [];
  swingT = {};
  melt = game.radius;
  hot = game.heat;
  storm = day = shake = fed = overAt = 0;
  stormEnd = -99;
  lastSecond = -1;
  helpedFeed = helpedBell = false;
  fuelShown = "";
  tipT = 0;
  $("tip").textContent = $("warn").textContent = "";
  show("coal", !!l.mine);
  $("row").classList.toggle("two", !l.mine);
  show("ask", false);
};
const stage = (on: boolean) => {
  for (const el of ["notes", "panel"]) show(el, on);
};
const go = (l: Level, n = 0) => {
  wake();
  endless = n;
  reset(l);
  for (const el of ["menu", "card", "ad"]) show(el, false);
  show("hud", true);
  stage(true);
  $("panel").classList.remove("demo");
  const name = n ? t("Night {n}: {name}", { n: FIRST + n, name: t(l.name) }) : `${figures(label(l.id))} ${t(l.name)}`;
  $("name").textContent = name;
  between.played(name, n ? undefined : l.id);
  size();
  mode = "play";
  panel();
  snd.playing = true;
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k));
  if (!fresh.length) {
    if (l.tip) tip(t(l.tip), 6);
    return;
  }
  mode = "info";
  const c = $("card");
  c.classList.remove("low");
  c.innerHTML = `<h2>${t(l === levels[0] ? "Keep them warm" : "Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas width="160" height="160"></canvas><p>${t(NEW[k][1], { room: ROOM, logs: LOGS, seconds: BURN })}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => iconOn(q, 64, NEW[fresh[i]][0]));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (l.tip) tip(t(l.tip), 6);
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const goNight = (n: number) => go(night(n), n);
const again = () => {
  if (endless) goNight(endless);
  else go(level);
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(levels.find((l) => l.id === id)!),
  { word: "Night", ahead: 1 },
);
const { label } = list;
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && game.outcome?.won) over();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  snd.playing = false;
  for (const el of ["hud", "card", "ad", "ask", "hand"]) show(el, false);
  stage(false);
  show("menu", true);
  const all = levels.every((l) => save.done[l.id]),
    first = levels.slice(0, FIRST).every((l) => save.done[l.id]),
    n = FIRST + save.night;
  list.paint();
  tellUpdated(save, $("chapters"));
  if (save.night > 1)
    $("total").insertAdjacentHTML(
      "beforeend",
      t(save.night === 2 ? ", <b>{n}</b> endless one survived" : ", <b>{n}</b> endless ones survived", {
        n: save.night - 1,
      }),
    );
  /* somebody who had finished the game before there were more */
  if (first && !levels.slice(FIRST).some((l) => save.done[l.id]))
    $("total").insertAdjacentHTML(
      "afterbegin",
      `${t("{n} new nights are waiting!", { n: levels.length - FIRST })}<br>`,
    );
  if (all) {
    $("go").textContent = t("Play night {n}", { n });
    $("go").onclick = () => goNight(save.night);
  }
  const m = $("more") as HTMLButtonElement;
  m.disabled = !first;
  m.textContent = first
    ? t("Play night {n}", { n })
    : t("Opens after night {level}", { level: label(levels[FIRST - 1].id) });
  m.onclick = () => goNight(save.night);
};
const over = () => {
  lastSecond = -1;
  panel();
  const o = game.outcome!,
    c = $("card"),
    lost = game.people.length - o.saved,
    next = endless ? true : !!levels[levels.indexOf(level) + 1],
    last = !endless && !next;
  mode = "over";
  if (o.won) {
    const n = game.stars;
    if (endless) {
      save.night = Math.max(save.night, endless + 1);
      between.feel?.("win");
    } else {
      save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
      markWon(save, level.id);
    }
    store();
    const says = [morning(o.saved, lost, o.ice)];
    if (game.sent)
      says.push(
        t(game.sent === 1 ? "{n} stranger was left outside the gate." : "{n} strangers were left outside the gate.", {
          n: game.sent,
        }),
      );
    if (n < 3) says.push(t("Three stars take {n} people.", { n: level.stars[0] }));
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(last ? "Nobody stays outside" : level === levels[FIRST - 1] ? "You outlasted the ad" : "The sun is up")}</h2><p>${says.join(" ")}</p><button class="go" id="nx">${t(last ? "More nights" : "Next night")}</button><div class="two2"><button id="ag">${t("Again")}</button><button id="lv">${t("Levels")}</button></div>`;
    $("nx").onclick = () =>
      endless ? goNight(endless + 1) : next ? go(levels[levels.indexOf(level) + 1]) : goNight(save.night);
  } else {
    between.lost();
    c.innerHTML = `<h2>${t("Frozen solid")}</h2><p>${why(game)} ${t("You had to save {n}.", { n: level.need })}</p><button class="go" id="ag">${t("Try again")}</button><div class="two2"><button id="lv">${t("Levels")}</button></div>`;
  }
  c.classList.add("low");
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  settle(c);
};
const pause = () => {
  if (mode !== "play" || game.outcome) return;
  mode = "pause";
  const c = $("card");
  c.classList.add("low");
  c.innerHTML = `<h2>${t("Paused")}</h2><p>${t("The storm waits until you are back.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two2"><button id="ag">${t("Start over")}</button><button id="lv">${t("Levels")}</button></div><div class="two2"><button data-all>${t("All games")}</button></div>`;
  $("on").onclick = () => {
    wake();
    show("card", false);
    mode = "play";
  };
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  $("on").focus({ preventScroll: true });
};

/* The fake ad is the first night, played as badly as possible: same town, same people, same rules, twice as fast. */
let adDone = 0;
const startAd = () => {
  reset(levels[0]);
  mode = "ad";
  adDone = 0;
  snd.playing = true;
  for (const el of ["menu", "hud", "card"]) show(el, false);
  show("ad", true);
  stage(true);
  show("notes", false);
  $("panel").classList.add("demo");
  $("cap").textContent = t("Only 1% keep this town warm");
  handX = 0;
  size();
};
const adStep = (dt: number) => {
  const s = game.time,
    frozen = game.people.filter((p) => p.state === "frozen" || p.state === "lost").length,
    more = $("wood").querySelector(".more");
  silly(game, s);
  point(s < 8.4 ? $("feed") : s < 15 ? more : null, dt, s > 9.4 && s < 12.6 && Math.sin(pen.time * 16) > 0, 5);
  text(
    $("cap"),
    t(
      adDone
        ? "The wood was right there"
        : s < 4
          ? "Only 1% keep this town warm"
          : s < 8.6
            ? "Yes! Feed the fire!"
            : s < 13
              ? "Wait. Not out there!"
              : s < 19
                ? "NO! There is a storm!"
                : "Come baaaack!",
    ),
  );
  if (frozen === game.people.length || game.outcome) {
    adDone += dt;
    if (adDone > 2.2) yourTurn();
  }
};
const yourTurn = () => {
  $("card").classList.add("low");
  save.seen = true;
  store();
  show("ad", false);
  show("hand", false);
  mode = "over";
  overAt = 0;
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Same town, same storm, same four people.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two2"><button id="lv">${t("Levels")}</button></div>`;
  $("st").onclick = () => go(levels[0]);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- the other buttons ---------- */
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === "play") {
    if (k === "f") game.feed();
    if (k === "b") game.bell();
    if (k === "w") send("wood", 1);
    if (k === "c" && level.mine) send("coal", 1);
  }
  if (k === "p") pause();
  if (k === "escape") {
    if (mode === "play") pause();
    else if (mode !== "ad") menu();
  }
});
$("home").onclick = pause;
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pause();
  }
});

/* ---------- loop ---------- */
const tick = (dt: number) => {
  if (mode === "ad") {
    game.advance(Math.min(0.2, dt * (game.time < 8 ? 1.5 : 2.1)));
    adStep(dt);
    happen();
    panel();
  } else if (mode === "play" || (mode === "over" && game.outcome)) {
    game.advance(dt);
    happen();
  }
  if (mode === "play") {
    panel();
    teach(dt);
    if (tipT > 0 && (tipT -= dt) <= 0) $("tip").textContent = "";
    if (game.outcome && (overAt += dt) > (game.outcome.won ? 2.6 : 2.2)) {
      overAt = 0;
      over();
    }
  } else if (mode !== "ad") show("hand", false);
  snd.storm = storm;
  snd.fire = game.heat / 100;
  if (mode === "pause" || mode === "info") snd.storm *= 0.3;
  weather();
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(mode === "pause" || mode === "info" ? 0 : dt);
};
const start = async () => {
  save = saved("freezetown", save);
  pen.g = cv.getContext("2d")!;
  await fonts();
  for (const j of ["wood", "coal"] as Job[])
    iconOn($(j).querySelector("canvas")!, 34, () => at(17, 15, 0.98, () => SIGN[j]()));
  reset(levels[0]);
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
/* Back button of the Android app: true if the game used it */
Object.assign(window, {
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "play" && !game.outcome) pause();
    else menu();
    return true;
  },
});
Object.assign(window, {
  town: {
    get game() {
      return game;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    go,
    goNight,
    menu,
    tick,
    levels,
    spots: SPOTS,
    onScreen,
    lying,
    coldest,
    turn,
    /** For looking at what they say. */
    NEW: Object.keys(NEW),
    why,
    panel,
    over,
    pause,
    RAMP,
    WAIT,
    FROZEN,
  },
});
start();
