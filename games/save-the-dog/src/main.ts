// Save the dog: menus, input and drawing. The rules and the levels are in vendor/actual-gameplay.
import { DRAW_AREA } from "../../../vendor/actual-gameplay/sim/savedog";
import { Sim, type Level } from "./rules";
import {
  HONEYS,
  PETALS,
  crate,
  flowers,
  gates,
  ghost,
  honey,
  kennel,
  planks,
  posts,
  strings,
  trail,
  wind,
} from "./scene";
import {
  BLAST_RADIUS,
  solutionStrokes,
  surviveSeconds,
  type DogLevel,
} from "../../../vendor/actual-gameplay/sim/savedog/level";
import { WIDTH } from "../../../vendor/actual-gameplay/sim/savedog/stroke";
import type { Cue } from "../../../vendor/actual-gameplay/sim/clock";
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";
import {
  C,
  TAU,
  bee,
  bomb,
  boulder,
  clamp,
  dog,
  figure,
  flame,
  hand,
  hive,
  ink,
  oval,
  paint,
  pen,
  poly,
  ring,
  rr,
  saw,
  spot,
  type Mood,
} from "./art";
import { hum, mood, play, quiet, wake } from "./sound";
import { Loop } from "./loop";
import { bulb, type Shown } from "./bulb";
import { fallen, struck } from "./hurt";
import { AD_LINE } from "./ad";
import { follower, linkOf, packed, readTry, wordsOf, type Try } from "./try";
import { sendCard } from "../../../shared/send";
import { dayNumber, dressed, pageOf } from "./daily";
import counted from "./odds.json";
import {
  $,
  figures,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  percent,
  saved,
  settle as calm,
  show,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import data from "./levels.gen.json";

const {
  chapters,
  levels,
  marks: madeWith,
  sendTo,
  sends,
} = data as unknown as {
  chapters: { id: string; title: string; blurb: string; levels: string[] }[];
  levels: Record<string, Level>;
  /** The rules each level is made with now. */
  marks: Record<string, string>;
  /** Where tries go, or nothing: then there is no button. */
  sendTo: string;
  /** From the first chapter on, how many can be sent. */
  sends: number;
};
const ORDER = chapters.flatMap((c) => c.levels),
  odds = counted.won as Record<string, number>;

/* ---------- state ---------- */
/** `day`: the number of the last page of the day he was saved on, its stars, and on how many days in a row. */
interface Save {
  done: Record<string, number>;
  seen: boolean;
  day?: { n: number; stars: number; run: number };
}
let save: Save = { done: {}, seen: false };
/** The day number while the page of the day is on the table. */
let today: number | null = null;
let sim: Sim,
  loop: Loop,
  level: Level,
  id = ORDER[0],
  mode: "menu" | "play" | "show" | "ad" | "over" = "menu";
/** Somebody's try that is played again, and how long that is on. */
let shown: Try | null = null,
  showT = 0;
/** How often this level was tried in a row, up to the win. */
let tried = { id: "", n: 0 };
let hinted = false,
  shake = 0,
  overAt = 0,
  adT = 0,
  tipT = 0,
  lastCount = 0,
  inkFlash = 0,
  finger: number | null = null,
  tip0 = "",
  penInk = 0,
  penLoud = 0;
/** Three times as fast, once the bees are out. */
let fast = false;
/** Letting go now throws the line away. */
let tossing = false;
/** The lines of the last try that failed, shown faintly on the next one. */
let lastTry: { id: string; lines: Vec[][] } | null = null;
/** Where every bee and dog came from, for the close-up of a loss. */
let paths = new Map<object, Vec[]>();
/** A loss as it happened: where, and the way that led there. */
let end: { at: Vec; way: Vec[]; bee: boolean } | null = null;
/** What happened to the lines, to explain a loss: what took them, and whether the bees were ever shut out. */
let lost = "",
  shutOut = false,
  /* where there are flowers: whether there was ever a line over one of them */
  hadRoof = false,
  /* the pot ran dry in the middle of a line, and more was still to come */
  cutShort = false;
/** Whether the wind carried ink away, and where each line started. */
let blown = false,
  born = new WeakMap<object, Vec>();
/** The one it happened to. The others are only frightened. */
let hit: Sim["dogs"][number] | null = null;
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
}
interface Mark {
  points: Vec[];
  label: string;
  at: Vec;
  t: number;
}
let bits: Bit[] = [],
  rings: { x: number; y: number; r: number; c: string; t: number }[] = [],
  marks: Mark[] = [],
  away: { x: number; y: number; vx: number; vy: number; p: number }[] = [];
const store = () => keep("savedog", JSON.stringify(save));
const share = (q: string, n = odds[q]) => {
  const p = (n / counted.of) * 100;
  return n ? percent(p >= 10 ? Math.round(p) : p.toFixed(1)) : t("0 in {all}", { all: counted.of });
};

/* ---------- where everything is: the page is 402 points wide, and the rules count y upwards ---------- */
const cv = $("cv") as HTMLCanvasElement,
  FLOOR = 34,
  W = 402;
let S = 1,
  OX = 0,
  OY = 0,
  dpr = 1,
  roof = 696,
  low = 0,
  back: HTMLCanvasElement | null = null;
const Y = (y: number) => roof - y,
  up = (p: Vec): Vec => ({ x: p.x, y: Y(p.y) });
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  back = null;
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0,
    top = sat + 96,
    H = innerHeight - top - 66;
  /* as wide as the screen allows, as long as 526 points of height fit; what is left over goes to the sky first, then to the ground */
  S = Math.min(innerWidth / W, H / 526, 1.7);
  const tall = H / S;
  roof = FLOOR + Math.min(tall, 690);
  OX = (innerWidth - W * S) / 2;
  OY = top + Math.max(0, tall - 690) * S * 0.5;
  low = (innerHeight - OY) / S;
  document.documentElement.style.setProperty("--page", Math.round(W * S) + "px");
};
/** A hive above the top of the page hangs just inside it, and its bees come out of it there. */
const hiveY = (y: number) => Math.min(y, roof - 30),
  beeY = (y: number) => {
    const h = roof - 30;
    return Y(y > h ? h + (y - h) * 0.15 : y);
  };

/* ---------- the page: paper, ground, water. Drawn once per level ---------- */
const bricks = (x: number, y: number, w: number, h: number) => {
  const c = pen.g;
  c.save();
  rr(x, y, w, h, 2);
  c.fillStyle = C.stone;
  c.fill();
  c.clip();
  for (let row = Math.floor(y / 14); row * 14 < y + h; row++)
    for (let col = Math.floor(x / 28) - 1; col * 28 < x + w + 28; col++) {
      const bx = col * 28 + (row % 2 ? 14 : 0),
        by = row * 14,
        v = spot(col, row);
      c.fillStyle = v < 0.25 ? "#a2acc9" : v > 0.8 ? "#c6cee3" : C.stone;
      c.fillRect(bx + 0.7, by + 0.7, 26.6, 12.6);
      c.fillStyle = "rgba(255,255,255,.32)";
      c.fillRect(bx + 0.7, by + 0.7, 26.6, 2);
      c.fillStyle = "rgba(40,30,90,.18)";
      c.fillRect(bx + 0.7, by + 11.3, 26.6, 2);
    }
  c.restore();
  rr(x, y, w, h, 2);
  c.strokeStyle = C.ink;
  c.lineWidth = 2.5;
  c.stroke();
};
const earth = (x: number, y: number, w: number, h: number) => {
  const c = pen.g;
  c.save();
  rr(x, y, w, h, 3);
  c.fillStyle = C.dirt;
  c.fill();
  c.clip();
  c.fillStyle = C.dirtD;
  for (let i = 0; i < (w * h) / 260; i++) {
    c.beginPath();
    c.ellipse(x + spot(i, x) * w, y + 16 + spot(i, x + 9) * (h - 12), 3.4, 2, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = C.grass;
  c.fillRect(x, y, w, 10);
  c.beginPath();
  for (let q = x; q < x + w + 9; q += 9) c.arc(q, y + 9, 5, 0, Math.PI);
  c.fill();
  c.fillStyle = C.grassL;
  c.fillRect(x, y, w, 4);
  c.restore();
  rr(x, y, w, h, 3);
  c.strokeStyle = C.ink;
  c.lineWidth = 2.5;
  c.stroke();
};
/** A slope is only a thin line to the rules, so it is a plank: bees can fly under it. */
const plank = (p: number[][], icy: boolean) => {
  const c = pen.g;
  for (let i = 1; i < p.length; i++) {
    const [[ax, ay], [bx, by]] = [p[i - 1], p[i]],
      a = Math.atan2(Y(by) - Y(ay), bx - ax),
      long = Math.hypot(bx - ax, by - ay);
    c.save();
    c.translate(ax, Y(ay));
    c.rotate(a);
    if (icy && Math.abs(by - ay) > 2 * Math.abs(bx - ax)) {
      /* on a wall icicles would stick out sideways and look like spikes, so there is only smooth ice, half on each side of the line */
      rr(0, -3.5, long, 7, 2);
      paint("#c9f1ff", 2.5);
      c.fillStyle = "#fff";
      c.fillRect(2, -2, long - 4, 3);
    } else if (icy) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(long, 0);
      for (let q = long; q > 0; q -= 15) {
        c.lineTo(q - 4, 9);
        c.lineTo(q - 8, 13 + spot(q, 4) * 9);
        c.lineTo(q - 12, 9);
      }
      c.lineTo(0, 7);
      c.closePath();
      paint("#c9f1ff", 2.5);
      c.fillStyle = "#fff";
      c.fillRect(2, 1.5, long - 4, 3);
    } else {
      rr(0, 0, long, 8, 2);
      paint(C.wood, 2.5);
      c.strokeStyle = "rgba(90,45,15,.55)";
      c.lineWidth = 1.5;
      for (let q = 26; q < long; q += 34) {
        c.beginPath();
        c.moveTo(q, 1.5);
        c.lineTo(q, 6.5);
        c.stroke();
      }
      c.fillStyle = "rgba(255,255,255,.35)";
      c.fillRect(2, 1.5, long - 4, 1.8);
    }
    c.restore();
  }
};
const DECOR: Record<string, (x: number, y: number, w: number, h: number) => void> = {
  bush: (x, y, w, h) => {
    const b = y + h / 2;
    for (const [dx, dy, r] of [
      [-0.26, -0.3, 0.3],
      [0.26, -0.3, 0.3],
      [0, -0.5, 0.36],
    ])
      oval(x + dx * w, b + dy * h, r * w, r * h * 1.05, "#58ad48");
    pen.g.fillStyle = "#58ad48";
    pen.g.fillRect(x - w * 0.42, b - h * 0.34, w * 0.84, h * 0.32);
    for (const [dx, dy] of [
      [-0.2, -0.4],
      [0.1, -0.6],
      [0.28, -0.28],
    ])
      oval(x + dx * w, b + dy * h, 2.3, 2.3, "#ff6f91", false);
  },
  mushroom_red: (x, y, w, h) => {
    rr(x - w * 0.18, y - 2, w * 0.36, h / 2 + 2, 4);
    paint(C.paper);
    const g = pen.g;
    g.beginPath();
    g.moveTo(x - w / 2, y + 2);
    g.quadraticCurveTo(x - w / 2, y - h / 2, x, y - h / 2);
    g.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y + 2);
    g.closePath();
    paint(C.red);
    for (const [dx, dy] of [
      [-0.22, -0.12],
      [0.08, -0.3],
      [0.26, -0.08],
    ])
      oval(x + dx * w, y + dy * h, 2.4, 2, "#fff", false);
  },
  rock: (x, y, w, h) => {
    poly([
      [x - w / 2, y + h / 2],
      [x - w * 0.4, y - h * 0.15],
      [x - w * 0.05, y - h * 0.42],
      [x + w * 0.38, y - h * 0.1],
      [x + w / 2, y + h / 2],
    ]);
    paint("#a39db8");
  },
  torch_on_a: (x, y) => {
    rr(x - 2.5, y - 2, 5, 16, 2);
    paint(C.woodD, 1.6);
  },
};
DECOR.torch_on_b = DECOR.torch_on_a;
const pit = (r: { x: number; y: number; w: number; h: number }, hot: boolean) => {
  const c = pen.g,
    y = Y(r.y + r.h),
    h = low - y + 4,
    d = c.createLinearGradient(0, y, 0, y + 90);
  d.addColorStop(0, hot ? "#ff7a1c" : "#4cb8f6");
  d.addColorStop(1, hot ? "#c4220f" : "#1669b8");
  c.fillStyle = d;
  c.fillRect(r.x, y, r.w, h);
};
const paintBack = () => {
  back = document.createElement("canvas");
  back.width = cv.width;
  back.height = cv.height;
  const c = back.getContext("2d")!,
    old = pen.g;
  pen.g = c;
  c.fillStyle = C.mat;
  c.fillRect(0, 0, back.width, back.height);
  c.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr);
  const top = -OY / S,
    wide = OX / S;
  c.strokeStyle = "rgba(255,255,255,.13)";
  c.lineWidth = 1;
  c.beginPath();
  for (let x = -Math.ceil(wide / 30) * 30; x < W + wide; x += 30) {
    c.moveTo(x, top);
    c.lineTo(x, low);
  }
  for (let y = Math.floor(top / 30) * 30; y < low; y += 30) {
    c.moveTo(-wide, y);
    c.lineTo(W + wide, y);
  }
  c.stroke();
  /* squared paper with pencil clouds */
  c.fillStyle = "rgba(10,20,40,.28)";
  c.fillRect(5, top, W, low - top);
  c.fillStyle = C.paper;
  c.fillRect(0, top, W, low - top);
  c.save();
  c.beginPath();
  c.rect(0, top, W, low - top);
  c.clip();
  c.strokeStyle = C.grid;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 21; x < W; x += 20) {
    c.moveTo(x, top);
    c.lineTo(x, low);
  }
  for (let y = Math.floor(top / 20) * 20; y < low; y += 20) {
    c.moveTo(0, y);
    c.lineTo(W, y);
  }
  c.stroke();
  c.strokeStyle = "#a9c6dc";
  c.lineWidth = 2.5;
  c.lineCap = c.lineJoin = "round";
  const h = roof - 200;
  for (const [x, y, k] of [
    [88, 0.36, 1],
    [312, 0.24, 0.8],
    [250, 0.6, 0.65],
  ]) {
    c.save();
    c.translate(x, h * y);
    c.scale(k, k);
    c.beginPath();
    c.moveTo(-34, 12);
    c.arc(-30, 0, 12, 1.9, 4.6);
    c.arc(-10, -10, 16, 3.5, 5.8);
    c.arc(14, -6, 13, 4.3, 6.1);
    c.arc(28, 3, 9, 4.7, 7.8);
    c.closePath();
    c.fillStyle = "#fff";
    c.fill();
    c.stroke();
    c.restore();
  }
  for (const x of [0, W]) {
    c.strokeStyle = "#f08a96";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x, low);
    c.stroke();
  }
  for (const l of sim.liquids) pit(l.rect, l.kind === "lava");
  for (const d of sim.decor) DECOR[d.sprite]?.(d.x, Y(d.y), d.w, d.h);
  for (const t of sim.terrain)
    if (t.type === "rect") {
      const { x, y, w, h } = t.rect,
        a = Y(y + h),
        tall = y <= FLOOR ? low - a + 6 : h;
      (t.skin === "grass" ? earth : bricks)(x, a, w, tall);
    } else if (t.type === "chain")
      plank(
        t.points.map((p) => [p.x, p.y]),
        t.skin === "ice",
      );
    else boulder(t.center.x, Y(t.center.y), t.radius, 0);
  for (const r of sim.spikes) {
    const b = Y(r.y);
    for (let q = 0; q < Math.floor(r.w / 12); q++) {
      const x = r.x + (q * r.w) / Math.floor(r.w / 12),
        w = r.w / Math.floor(r.w / 12);
      poly([
        [x, b],
        [x + w / 2, b - r.h],
        [x + w, b],
      ]);
      paint(C.steelD, 1.8);
    }
  }
  for (const r of sim.forbidden) {
    const y = Y(r.y + r.h);
    c.save();
    c.beginPath();
    c.rect(r.x, y, r.w, r.h);
    c.fillStyle = "rgba(232,52,74,.10)";
    c.fill();
    c.clip();
    c.strokeStyle = "rgba(232,52,74,.30)";
    c.lineWidth = 4;
    c.beginPath();
    for (let q = -r.h; q < r.w; q += 18) {
      c.moveTo(r.x + q, y + r.h);
      c.lineTo(r.x + q + r.h, y);
    }
    c.stroke();
    c.restore();
    c.setLineDash([9, 7]);
    c.strokeStyle = C.red;
    c.lineWidth = 2.5;
    c.strokeRect(r.x, y, r.w, r.h);
    c.setLineDash([]);
    const mid = r.x + r.w / 2;
    if (r.w < 96) {
      /* the words are wider than this one: a crossed-out line of ink says the same */
      const q = Math.min(9, Math.max(6, r.h / 2 - 1)),
        at = y + Math.min(q + 3, r.h / 2);
      c.lineCap = "round";
      c.beginPath();
      c.arc(mid, at, q, 0, 7);
      c.fillStyle = "#fff";
      c.fill();
      c.lineWidth = q * 0.36;
      c.strokeStyle = C.line;
      c.beginPath();
      c.moveTo(mid - q * 0.55, at + q * 0.3);
      c.quadraticCurveTo(mid - q * 0.1, at - q * 0.8, mid + q * 0.55, at - q * 0.1);
      c.stroke();
      c.strokeStyle = "#c01f38";
      c.lineWidth = q * 0.3;
      c.beginPath();
      c.arc(mid, at, q, 0, 7);
      c.moveTo(mid - q * 0.7, at - q * 0.7);
      c.lineTo(mid + q * 0.7, at + q * 0.7);
      c.stroke();
      continue;
    }
    c.font = "800 15px 'Baloo 2',sans-serif";
    c.textAlign = "center";
    c.lineWidth = 5;
    c.strokeStyle = C.paper;
    c.strokeText(t("No ink here"), mid, y + 19);
    c.fillStyle = "#c01f38";
    c.fillText(t("No ink here"), mid, y + 19);
  }
  posts(sim, Y, low);
  c.restore();
  pen.g = old;
};

/* ---------- effects ---------- */
const burst = (x: number, y: number, n: number, c: string[], v: number, grav = 380, r = 3, life = 0.5, shape = 0) => {
  if (still) n = Math.ceil(n / 3);
  while (n-- && bits.length < 320) {
    const a = Math.random() * TAU,
      s = v * (0.3 + Math.random() * 0.7);
    bits.push({
      x,
      y: Y(y),
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - v * 0.35,
      g: grav,
      r: r * (0.6 + Math.random() * 0.7),
      c: c[(Math.random() * c.length) | 0],
      t: 0,
      life: life * (0.7 + Math.random() * 0.6),
      shape,
    });
  }
};
const wave = (x: number, y: number, r: number, c: string) => rings.push({ x, y: Y(y), r, c, t: 0 });
const wet = (x: number) =>
  sim.liquids.find((l) => x >= l.rect.x - 9 && x <= l.rect.x + l.rect.w + 9)?.kind === "lava"
    ? [C.lava, C.lavaL]
    : [C.water, C.waterL];
const FX: Record<string, (x: number, y: number) => void> = {
  land: (x, y) => burst(x, y, 6, ["#e6dcc6", "#cbbd9f"], 70, 60, 3.2, 0.4),
  lit: (x, y) => burst(x, y + 14, 8, [C.lavaL, C.red], 90, 80, 2.6, 0.4, 1),
  sink: (x, y) => {
    burst(x, y, 14, wet(x), 190, 620, 3.4, 0.7);
    lost = wet(x)[0] === C.lava ? "lava" : "water";
  },
  thud: (x, y) => {
    burst(x, y, 8, ["#d8cfe6", "#b9b0cc"], 90, 60, 3.5, 0.4);
    shake = 0.6;
  },
  flattened: (x, y) => {
    burst(x, y, 12, ["#fff", C.gold], 150, 160, 3.4, 0.6, 1);
    shake = 1.4;
  },
  drown: (x, y) => burst(x, y, 20, wet(x), 220, 620, 4, 0.8),
  sting: (x, y) => {
    burst(x, y, 14, [C.red, C.gold, "#fff"], 170, 100, 3.6, 0.5, 1);
    shake = 1;
  },
  hurt: (x, y) => {
    burst(x, y, 14, [C.red, "#fff"], 170, 100, 3.6, 0.5, 1);
    shake = 1.2;
  },
  win: (x, y) => {
    for (let i = 0; i < 4; i++)
      burst(x, y + 40, 22, [C.gold, C.red, "#36d6c3", C.lineL, "#ff7ac3"], 330, 420, 4, 1.4, 2);
  },
  loose: (x, y) => burst(x, y, 6, ["#d8cfe6", "#b9b0cc"], 60, 200),
  fuse: (x, y) => burst(x + 11, y + 17, 8, [C.lavaL, "#fff"], 90, 100, 2.6, 0.4, 1),
  blast: (x, y) => {
    burst(x, y, 36, [C.gold, C.lava, "#fff", "#4a3352"], 340, 260, 5.5, 0.6);
    wave(x, y, BLAST_RADIUS, C.lava);
    shake = 1.6;
  },
  beeGone: (x, y) => burst(x, y, 6, [C.gold, C.ink], 130, 200, 3),
  blasted: (x, y) => {
    burst(x, y, 14, [C.lava, C.gold], 180);
    shake = 1.4;
  },
  burned: (x, y) => {
    burst(x, y, 18, [C.lava, C.gold, "#5b2b2b"], 170, -60, 4);
    shake = 1;
  },
  singe: (x, y) => burst(x, y, 7, [C.lava, "#5b4b6b"], 80, -90, 3.2, 0.6),
  stick: (x, y) => burst(x, y, 9, HONEYS, 110, 240, 3.4, 0.5),
  wilt: (x, y) => burst(x, y, 12, PETALS, 90, 160, 4, 1, 1),
  gate: (x, y) => {
    burst(x, y, 26, ["#ffcf3b", "#3a3557", "#fff"], 260, 420, 4.5, 0.7, 2);
    shake = 0.7;
  },
  home: (x, y) => burst(x, y + 26, 16, [C.gold, C.red, "#36d6c3"], 200, 300, 3.6, 0.8, 1),
  turn: (x, y) => burst(x, y + 22, 3, [C.gold], 60, 60, 2.6, 0.4, 1),
  ember: (x, y) => burst(x, y, 2, [C.lava, C.lavaL], 40, -110, 2.6, 0.5),
  ash: (x, y) => {
    burst(x, y, 6, ["#8b839c", "#5b4b6b"], 40, -40, 3, 0.7);
    lost = "fire";
  },
  catch: (x, y) => {
    burst(x, y, 10, [C.lava, C.lavaL], 100, -120, 3.4, 0.6);
    lost = "fire";
  },
  cut: (x, y) => {
    burst(x, y, 18, [C.line, C.lineL, "#fff"], 230, 420, 3.6, 0.7, 2);
    lost = "saw";
    shake = 0.5;
  },
};
const want: Record<string, number> = {};
const cue = (c: Cue) => {
  if (c.type === "sound") {
    play(c.name);
    if (c.name === "win") setTimeout(() => play("woof"), 700);
  } else if (c.type === "fx") {
    FX[c.name]?.(c.x, c.y);
    hit ??= struck(sim?.dogs ?? [], c.name, c.x, c.y);
  } else if (c.type === "loop") want[c.name] = c.on ? c.volume : 0;
};

/* ---------- draw ---------- */
const track = (p: Vec[], t: number): Vec => {
  const len = p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.y - p[i].y));
  let d = clamp(t, 0, 1) * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) {
    if (d <= len[i]) {
      const k = len[i] ? d / len[i] : 0;
      return { x: p[i].x + (p[i + 1].x - p[i].x) * k, y: p[i].y + (p[i + 1].y - p[i].y) * k };
    }
    d -= len[i];
  }
  return p[p.length - 1];
};
const surface = (r: { x: number; y: number; w: number; h: number }, hot: boolean) => {
  const g = pen.g,
    y = Y(r.y + r.h),
    t = pen.time * (hot ? 1.2 : 2.2),
    wave1 = () => {
      g.beginPath();
      for (let x = r.x; x <= r.x + r.w; x += 6) {
        const q = y + Math.sin(x * 0.11 + t) * 2.2;
        x === r.x ? g.moveTo(x, q) : g.lineTo(x, q);
      }
    };
  g.lineCap = "butt";
  wave1();
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.stroke();
  wave1();
  g.strokeStyle = hot ? C.lavaL : C.waterL;
  g.lineWidth = 3.5;
  g.stroke();
  g.lineCap = "round";
  if (hot)
    for (let i = 0; i < r.w / 34; i++) {
      const b = (pen.time * 0.5 + spot(i, r.x)) % 1;
      oval(r.x + 14 + i * 34, y + 26 - b * 18, 3 * b + 1, 3 * b + 1, C.lavaL, false);
    }
};
const nearBee = (p: Vec): Vec => {
  let best: Vec | null = null,
    d = 1e9;
  for (const b of sim.bees) {
    const q = b.position,
      e = Math.hypot(q.x - p.x, q.y - p.y);
    if (e < d) {
      d = e;
      best = q;
    }
  }
  best ??= { x: sim.hives[0].x, y: sim.hives[0].y };
  d = Math.hypot(best.x - p.x, best.y - p.y) || 1;
  return { x: (best.x - p.x) / d, y: -(best.y - p.y) / d };
};
const solution = () => solutionStrokes(level as DogLevel);
const guide = () => hinted && !sim.finished && sim.drawn.length < solution().length;
/** What the bulb shows now, and what it has said that has to wait. While a finger draws nothing of it changes. */
let lit: Shown = { from: 0, to: 0, wait: "" },
  waits: Shown["wait"] | null = null;
const light = () => {
  if (!hinted || finger !== null || mode !== "play") return;
  if (!guide()) {
    if (waits !== null && !sim.finished) say((tip0 = t(level.hint ?? "")));
    waits = null;
    return;
  }
  lit = bulb(sim, solution());
  const now = lit.to > lit.from ? "" : lit.wait;
  if (now === (waits ?? "")) return;
  waits = now;
  tip0 = t(
    now === "ink"
      ? "Wait for more ink."
      : now === "bees"
        ? "Wait until they are all at the flower."
        : now
          ? "Wait until the fan rests."
          : "Now! Trace the green line.",
  );
  say(tip0);
};
const teach = () =>
  mode === "play" && id === ORDER[0] && !save.done[id] && !hinted && sim.frozen && !sim.liveStroke.length;
/** After a loss the page comes closer, with the dog in the free space below the card. */
const camera = () => {
  const k = !still && end ? clamp(overAt / 0.7, 0, 1) : 0,
    z = 1 + 0.65 * k * k * (3 - 2 * k);
  if (z === 1) return { z, x: 0, y: 0 };
  const e = (z - 1) / 0.65,
    fx = OX + end!.at.x * S,
    fy = OY + Y(end!.at.y) * S,
    to = (f: number, want: number, size: number) => clamp(f + (want - f) * e - z * f, size - z * size, 0);
  return { z, x: to(fx, innerWidth / 2, innerWidth), y: to(fy, innerHeight * 0.72, innerHeight) };
};
const draw = (dt: number) => {
  pen.time += dt;
  const g = pen.g,
    time = pen.time;
  if (!back) paintBack();
  shake = Math.max(0, shake - dt * 3.5);
  inkFlash = Math.max(0, inkFlash - dt * 2);
  const cam = camera(),
    sx = still ? 0 : (Math.random() - 0.5) * shake * 9,
    sy = still ? 0 : (Math.random() - 0.5) * shake * 9;
  g.setTransform(cam.z, 0, 0, cam.z, cam.x * dpr, cam.y * dpr);
  g.globalAlpha = 1;
  g.drawImage(back!, 0, 0);
  g.setTransform(
    S * dpr * cam.z,
    0,
    0,
    S * dpr * cam.z,
    ((OX + sx) * cam.z + cam.x) * dpr,
    ((OY + sy) * cam.z + cam.y) * dpr,
  );
  g.lineCap = "round";
  g.save();
  g.beginPath();
  g.rect(-2, -OY / S - 9, W + 4, low + OY / S + 18);
  g.clip();
  /* hives on their ropes, pinned to the paper below the buttons */
  const out = sim.swarm.spawned,
    all = sim.swarm.total;
  for (const h of sim.hives)
    if (h.y >= 100) {
      g.strokeStyle = C.woodD;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(h.x, 4);
      g.lineTo(h.x, Y(hiveY(h.y)) - 18);
      g.stroke();
      oval(h.x, 4, 5, 5, C.red);
      oval(h.x - 1.4, 2.6, 1.5, 1.2, "#fff", false);
    }
  for (const h of sim.hives) {
    const y = hiveY(h.y),
      small = h.y < 100;
    /* where the flower decides, how many live there matters */
    hive(
      h.x,
      Y(y),
      sim.garden && small ? 0.5 + h.count * 0.075 : small ? 0.78 : 1.15,
      sim.launchAt !== null && out < all ? 0.7 : 0,
      all - out,
    );
  }
  wind(sim, Y);
  for (const l of sim.liquids) surface(l.rect, l.kind === "lava");
  for (const h of sim.homes) kennel(h.x, Y(h.y), sim.inside.get(h)?.id ?? null);
  planks(sim, Y);
  honey(sim, Y);
  gates(sim, Y);
  flowers(sim, Y);
  for (const d of sim.decor) if (d.sprite.startsWith("torch")) flame(d.x, Y(d.y) - 1, 0.55);
  for (const s of sim.saws) {
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    saw(s.x, Y(s.y), s.r);
  }
  /* line of the hint, or the first level's helping hand */
  const sol = solution().map((q) => q.map(up));
  if (guide()) {
    g.save();
    g.setLineDash([2, 11]);
    g.lineDashOffset = -time * 22;
    g.lineCap = "round";
    g.lineWidth = 6;
    g.strokeStyle = "#1fae6b";
    for (const q of sol.slice(lit.from, lit.to)) {
      poly(
        q.map((p) => [p.x, p.y]),
        false,
      );
      g.stroke();
    }
    g.restore();
    if (lit.to > lit.from) {
      const p = track(sol[lit.from], (time * 0.45) % 1.25);
      oval(p.x, p.y, 6, 6, "#7ff0b5");
    }
  }
  if (lastTry?.id === id && sim.frozen && mode === "play" && !guide()) ghost(lastTry.lines, Y);
  for (const s of sim.strokes) {
    const t = s.state === "live" ? 0 : (sim.elapsed - s.since) / (s.state === "cut" ? 0.2 : 0.35);
    if (t >= 1) continue;
    ink(s.world.map(up), WIDTH, 1 - t);
    if (sim.pinnedInk && s.state === "live")
      for (const p of [s.world[0], s.world[s.world.length - 1]]) {
        const q = up(p);
        oval(q.x, q.y, 4.6, 4.6, C.red);
        oval(q.x - 1.2, q.y - 1.4, 1.3, 1.1, "#fff", false);
      }
  }
  strings(sim, Y);
  for (const e of sim.embers) {
    const q = up(e);
    oval(q.x, q.y, 5 + Math.sin(time * 30) * 1.2, 5, C.lavaL, false);
    oval(q.x, q.y, 3, 3, C.lava, false);
  }
  for (const p of sim.props)
    if (p.state === "live") {
      const q = up(p.position);
      if (p.shape === "ball") boulder(q.x, q.y, p.radius, -p.angle);
      else crate(q.x, q.y, p.size.w, p.size.h, -p.angle);
    }
  for (const f of sim.flames) flame(f.x + f.w / 2, Y(f.y));
  for (const r of sim.rocks) {
    const q = up(r.position);
    if (r.held) {
      g.strokeStyle = C.ink;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(q.x, q.y - r.radius - 20);
      g.lineTo(q.x, q.y - r.radius);
      g.stroke();
      rr(q.x - 14, q.y - r.radius - 24, 28, 7, 3);
      paint(C.steelD);
    }
    if (r.state === "live") boulder(q.x, q.y, r.radius, -r.angle);
    if (r.held) ring(q.x, q.y, r.radius - 8, sim.waitLeft(r.releaseAt));
  }
  for (const b of sim.bombs) {
    const q = up(b.position),
      lit = sim.released;
    g.setLineDash([4, 8]);
    g.strokeStyle = lit ? "rgba(232,52,74,.75)" : "rgba(35,18,59,.28)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(q.x, q.y, BLAST_RADIUS, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    bomb(q.x, q.y, b.radius, -b.angle, lit);
    ring(q.x, q.y, b.radius + 8, sim.waitLeft(b.blastAt));
  }
  const o = sim.outcome;
  if (end) trail(end.way, end.bee ? beeY : Y, overAt / 0.9);
  for (const d of sim.dogs) {
    const q = up(d.position),
      m: Mood = o?.won
        ? "happy"
        : o && d === hit && !o.reason.endsWith("get home.")
          ? "ko"
          : sim.released
            ? "scared"
            : "calm";
    dog(
      q.x,
      q.y,
      d.id,
      m,
      nearBee(d.position),
      o && !o.won && d === hit && o.reason.startsWith("The bees") ? Math.min(5, 1 + Math.floor(overAt * 5)) : 0,
    );
  }
  if (!o?.won)
    for (const b of sim.bees) {
      const p = b.position,
        v = b.velocity;
      bee(p.x, beeY(p.y), b.facing, b.phase, clamp((-v.y / 260) * b.facing, -0.6, 0.6));
    }
  for (const b of away) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy -= 260 * dt;
    bee(b.x + Math.sin(time * 8 + b.p) * 5, b.y, b.vx < 0 ? -1 : 1, b.p);
  }
  away = away.filter((b) => b.y > -OY / S - 40);
  /* the line under the finger, and what was refused */
  if (sim.liveStroke.length) ink(sim.liveStroke.map(up), WIDTH, tossing ? 0.25 : 0.85);
  for (const m of marks) {
    m.t += dt;
    const a = clamp((1.3 - m.t) * 2, 0, 1);
    g.save();
    g.globalAlpha = a;
    if (m.label && m.points.length > 1) {
      g.beginPath();
      m.points.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.setLineDash([9, 9]);
      g.lineWidth = 5;
      g.lineCap = g.lineJoin = "round";
      g.strokeStyle = C.red;
      g.stroke();
      g.setLineDash([]);
    } else for (const p of m.points) oval(p.x, p.y, 3, 3, C.red, false);
    if (m.label) {
      g.font = "800 17px 'Baloo 2',sans-serif";
      g.textAlign = "center";
      g.lineWidth = 6;
      g.lineJoin = "round";
      g.strokeStyle = C.paper;
      g.strokeText(m.label, m.at.x, m.at.y - m.t * 8);
      g.fillStyle = "#c01f38";
      g.fillText(m.label, m.at.x, m.at.y - m.t * 8);
    }
    g.restore();
  }
  marks = marks.filter((m) => m.t < 1.3);
  for (const r of rings) {
    r.t += dt * 2.6;
    g.globalAlpha = Math.max(0, 1 - r.t);
    g.strokeStyle = r.c;
    g.lineWidth = 6 * (1 - r.t) + 1;
    g.beginPath();
    g.arc(r.x, r.y, r.r * Math.min(1, 0.2 + r.t), 0, TAU);
    g.stroke();
  }
  rings = rings.filter((r) => r.t < 1);
  g.globalAlpha = 1;
  for (const b of bits) {
    b.t += dt;
    b.vy += b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const k = clamp(((b.life - b.t) / b.life) * 1.6, 0, 1);
    g.fillStyle = b.c;
    g.save();
    g.translate(b.x, b.y);
    g.scale(k, k);
    if (b.shape === 0) {
      g.beginPath();
      g.arc(0, 0, b.r, 0, TAU);
    } else if (b.shape === 2) {
      g.rotate(b.t * 9);
      g.beginPath();
      g.rect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2);
    } else {
      const r = b.r * 1.5;
      poly([
        [0, -r],
        [r * 0.28, -r * 0.28],
        [r, 0],
        [r * 0.28, r * 0.28],
        [0, r],
        [-r * 0.28, r * 0.28],
        [-r, 0],
        [-r * 0.28, -r * 0.28],
      ]);
    }
    g.fill();
    g.restore();
  }
  bits = bits.filter((b) => b.t < b.life);
  /* the last three seconds, big */
  if (sim.released && !o) {
    const n = Math.ceil(sim.timeLeft);
    if (n <= 3 && n > 0) {
      const k = 1 - (n - sim.timeLeft);
      g.globalAlpha = 0.25 + k * 0.6;
      figure(figures(n), 201, Y(roof - 150), 74 + k * 26, C.gold);
      g.globalAlpha = 1;
      if (n !== lastCount) {
        lastCount = n;
        play("count");
      }
    }
  }
  if (teach()) {
    const q = sol[0],
      k = clamp((time % 3.2) / 2, 0, 1),
      p = track(q, k);
    g.save();
    g.setLineDash([3, 10]);
    g.strokeStyle = "rgba(36,56,184,.55)";
    g.lineWidth = 6;
    g.beginPath();
    for (let i = 0; i <= 40 * k; i++) {
      const s = track(q, i / 40);
      i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y);
    }
    g.stroke();
    g.restore();
    hand(p.x, p.y, k > 0 && k < 1 ? 1 : 0);
  }
  if (mode === "ad") hand(handAt.x, handAt.y, handPress);
  g.restore();
};
let handAt: Vec = { x: 300, y: 500 },
  handPress = 0;

/* ---------- the ink pot and the clock, always in view ---------- */
let gauge = "";
const meter = () => {
  const left = sim.inkLeft,
    more = sim.inkComing,
    used = sim.inkBudget - more - left,
    worth = Math.max(1, (used <= level.stars[0] ? 3 : used <= level.stars[1] ? 2 : 1) - (hinted ? 1 : 0)),
    wait = sim.launchAt !== null && !sim.released,
    secs = Math.ceil(sim.timeLeft - 1e-6),
    key = [Math.round((left / sim.inkBudget) * 200), worth, wait, secs, inkFlash > 0, more].join();
  if (key === gauge) return;
  gauge = key;
  $("ink").style.width = (left / sim.inkBudget) * 100 + "%";
  $("more").style.left = $("ink").style.width;
  $("more").style.width = (more / sim.inkBudget) * 100 + "%";
  $("fast").hidden = !sim.released;
  $("hint").hidden = sim.released || mode === "show";
  $("worth").innerHTML = starRow(worth);
  $("worth").setAttribute(
    "aria-label",
    t(worth === 1 ? "{n} star with this much ink" : "{n} stars with this much ink", { n: worth }),
  );
  $("pot").classList.toggle("dry", inkFlash > 0 || (left < 1 && !more));
  $("clock").textContent = t("{n}s", { n: secs });
  $("clock").classList.toggle("run", sim.released);
};

/* ---------- screens ---------- */
const say = (what: string, secs = 0) => {
  $("tip").textContent = what;
  tipT = secs;
};
/** Only for people who use the keyboard: after a touch the ring around the button is just noise. */
let keys = false;
const focus = (q: string) => {
  if (keys) $(q).focus({ preventScroll: true });
};
const hushed = () => {
  for (const k in want) want[k] = 0;
  quiet();
  mood.hurry = false;
};
const pageToday = () => {
  const n = dayNumber();
  return { n, level: dressed(pageOf(n)), won: pageOf(n)[2] };
};
const load = (q: string) => {
  if (sim && !sim.finished) sim.cancel();
  hushed();
  id = q;
  level = today === null ? levels[q] : dressed(pageOf(today));
  finger = null;
  fast = tossing = false;
  paths = new Map();
  end = null;
  $("fast").setAttribute("aria-pressed", "false");
  $("bot").classList.remove("toss");
  bits = [];
  rings = [];
  marks = [];
  away = [];
  shake = overAt = inkFlash = lastCount = penLoud = 0;
  lost = "";
  shutOut = hadRoof = blown = cutShort = false;
  hit = null;
  waits = null;
  gauge = "";
  sim = new Sim(level, cue);
  loop = new Loop(sim, shown ? follower(sim, shown) : undefined);
  size();
  const at = (n: number) => (1 - n / level.inkBudget) * 100 + "%";
  $("t3").style.left = at(level.stars[0]);
  $("t2").style.left = at(level.stars[1]);
};
/** Leaving before the card is up must not lose the win, and it was a try like any other. */
const settle = () => {
  if (mode !== "play" || !sim?.outcome?.won) return;
  tried.n++;
  over();
};
leaving(settle);
const go = (q: string, keep = false) => {
  wake();
  settle();
  shown = null;
  if (tried.id !== q || sim.outcome?.won) tried = { id: q, n: 0 };
  if (!keep) hinted = false;
  if (levels[q]) today = null;
  load(q);
  const won = today === null ? odds[q] : pageOf(today)[2];
  mode = "play";
  for (const s of ["menu", "card", "ad"]) show(s, false);
  show("hud", true);
  const name = today === null ? `${figures(label(q))} ${t(level.name)}` : t(level.name);
  $("name").textContent = name;
  between.played(name, today === null ? q : undefined);
  $("odd").textContent = won
    ? t("Random lines win {odds}", { odds: share(q, won) })
    : t("Random lines: 0 in {all} won", { all: counted.of });
  tip0 = t(level.hint ?? "");
  say(tip0);
};
const goDay = () => {
  settle();
  const d = pageToday();
  today = d.n;
  go(d.level.id);
};
/** Start the same level over. A hint stays on the page, and so does its price. */
const again = () => (shown ? watch(shown) : go(id, true));
const hint = () => {
  if (mode !== "play" || sim.finished) return;
  hinted = true;
  if (!sim.frozen) again();
  lit = bulb(sim, solution());
  say(
    t(
      lit.to - lit.from > 1
        ? "Trace the green lines, one right after the other. A hint costs one star."
        : "Trace the green line. A hint costs one star.",
    ),
  );
};
const list = levelList(
    chapters,
    levels,
    () => save.done,
    (q) => share(q),
    (q) => go(q),
  ),
  { label } = list;
/** Levels he is safe in, but with a star still to get. */
const missing = () => ORDER.filter((q) => save.done[q] && save.done[q] < 3);
const menu = () => {
  settle();
  const from = mode !== "menu" && mode !== "ad" && today === null ? id : null;
  today = null;
  shown = null;
  hushed();
  if (sim && !sim.finished) sim.cancel();
  mode = "menu";
  finger = null;
  hinted = false;
  for (const s of ["hud", "card", "ad"]) show(s, false);
  show("menu", true);
  list.paint(from);
  tellMore(save, (n) => t("{n} new levels are waiting!", { n }));
  tellUpdated(save, $("chapters"));
  const n = dayNumber(),
    d = save.day,
    run = d && d.n >= n - 1 ? d.run : 0,
    short = missing();
  $("day").innerHTML =
    `<b>${t("Page of the day")}</b><span>${[d?.n === n ? t("{n} of 3 stars", { n: d.stars }) : t("New today"), ...(run > 1 ? [t("{n} days in a row", { n: run })] : [])].join(t(", "))}</span>`;
  $("day").onclick = goDay;
  show("short", !!short.length);
  if (short.length) {
    $("short").innerHTML =
      `<b>${t("Missing stars")}</b><span>${t(short.length > 1 ? "{n} levels, next {level}" : "{n} level, next {level}", { n: short.length, level: label(short[0]) })}</span>`;
    $("short").onclick = () => go(short[0]);
  }
  /* back from a level: the menu opens where that level is */
  $("menu").scrollTop = 0;
  if (from && ORDER.indexOf(from) > 4)
    document.querySelector(`[data-id="${from}"]`)?.closest("section")?.scrollIntoView({ block: "center" });
};
/** What happened: to him, or to the pup. */
const WHAT: Record<string, [string, string]> = {
  bees: ["The bees got him", "The bees got the pup"],
  home: ["He did not get home", "The pup did not get home"],
  off: ["He fell off the page", "The pup fell off the page"],
  walked: ["He walked in", "The pup walked in"],
  lava: ["He fell in the lava", "The pup fell in the lava"],
  water: ["He fell in the water", "The pup fell in the water"],
  saw: ["He touched the saw", "The pup touched the saw"],
  spikes: ["He fell on the spikes", "The pup fell on the spikes"],
  fire: ["He got burned", "The pup got burned"],
  floor: ["The floor is gone", "The floor is gone"],
  squashed: ["Squashed", "Squashed"],
  bomb: ["Too close to the bomb", "Too close to the bomb"],
};
/** A line lies above one of them, also where only its middle does. One that only shuts a hole in the floor is no roof, and neither is what
 *  lies where nobody may draw: it fell there. */
const roofed = () =>
  sim.strokes.some((k) =>
    k.world.some((a, i, all) => {
      const b = all[i + 1] ?? a,
        n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 20) || 1;
      return Array.from({ length: n + 1 }, (_, q) => [a.x + ((b.x - a.x) * q) / n, a.y + ((b.y - a.y) * q) / n]).some(
        ([x, y]) =>
          sim.dogs.some((d) => Math.abs(x - d.position.x) < 50 && y > d.position.y + 10 && y < d.position.y + 110) &&
          !sim.forbidden.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h),
      );
    }),
  );
/** Where there are flowers a loss is about them: passed by, not reached, or empty. Nothing if it was his roof that gave way after that. */
const flowerSays = () => {
  const q = hit?.position ?? sim.dogs[0].position,
    far = (b: { position: Vec }) => Math.hypot(b.position.x - q.x, b.position.y - q.y),
    who = sim.bees.length ? sim.bees.reduce((a, b) => (far(b) < far(a) ? b : a)) : null,
    empty = sim.flowers.every((f) => !f.left),
    /* the others find the flower, only this one doesn't: it is in there with him */
    inside = !!who && !sim.garden!.way(who) && sim.bees.some((b) => sim.garden!.way(b));
  if (
    sim.walkers.some((w) => w.dog === hit) &&
    sim.flowers.some((f) => f.left && Math.hypot(f.head.x - q.x, f.head.y - q.y) < 60)
  )
    return t("He walked down to the flower, and they were there. His way has to lead over it before he gets there.");
  if (cutShort)
    return t("The pot was empty before your line was done. Wait until the new ink is there, then draw it in one go.");
  /* it was the roof then: pushed away, or never closed */
  if (inside && hadRoof) return t("They found a gap. Close every side, down to the ground.");
  if (empty && hadRoof) return null;
  return t(
    empty
      ? "The flower was empty, and then they came for him. It only keeps them busy for a while."
      : !who || sim.garden!.way(who)
        ? "He was in their way to the flower, or too close to it. Make them fly somewhere else."
        : "They had no way to the flower, so they came for him. Leave it open for them, or let them in first.",
  );
};
/** Why it went wrong: what happened to him, in English because it also comes with a try that is sent to us, then what to do about it. */
const why = (reason: string): [string, string] => {
  const pup = reason.includes("Pup") || reason.includes(" pup"),
    /* what took the line, if anything did */
    took =
      lost === "saw"
        ? t("A saw cut your line, and a cut line is gone.")
        : lost === "water"
          ? t("Your line fell in the water. It has to stand on solid ground.")
          : lost === "lava"
            ? t("Your line fell in the lava. It has to stand on solid ground.")
            : lost === "fire"
              ? t("Your line caught fire and burned away. Keep it off the flames.")
              : null,
    say = (what: string, then: string): [string, string] => [WHAT[what][pup ? 1 : 0], then];
  const walked = !!hit && sim.walkers.some((w) => w.dog === hit),
    bees = reason.startsWith("The bees"),
    lava = reason.includes("lava"),
    water = reason.includes("went under"),
    open = sim.gates.some((k) => k.open);
  if (bees && blown)
    return say(
      "bees",
      t("The wind blew your line away. Lean it on something, or draw it where the wind carries it to him."),
    );
  /* the short line that only starts the clock may fall where it likes */
  const flower = bees && sim.garden && (!took || sim.plan.lure || hadRoof) ? flowerSays() : null;
  if (flower) return say("bees", flower);
  if (bees && walked && !shutOut && !took)
    return say("bees", t("They were quicker. Help him home sooner, or keep them out until he is there."));
  if (bees && open && !took)
    return say("bees", t("The striped wall was gone and they came in there. Draw a new one before its ring runs out."));
  if (bees)
    return say(
      "bees",
      (sim.garden && hadRoof ? null : took) ??
        t(
          shutOut
            ? "The roof held at first, then they pushed it aside. Give it wide feet or something to lean on."
            : "They found a gap. Close every side, down to the ground.",
        ),
    );
  if (reason.includes("did not get home"))
    return say("home", t("Keeping him safe is not enough here. He has to be in his kennel before the time is up."));
  if (reason.includes("fell out"))
    return say("off", t("Something pushed him over the edge. Leave him room, or hold him in."));
  if ((lava || water) && walked)
    return say("walked", t("He keeps going until something steep turns him round. Build a bridge, or a wall."));
  if ((lava || water) && open)
    return say("floor", t("Striped floors do not last. Draw him a new one below it in time."));
  if (lava && sim.honey.length)
    return say("lava", t("Nothing caught him. Let your line touch the honey on both sides, below him."));
  if (water && sim.planks.length)
    return say("water", t("The plank tipped or swung too far. Put the same ink on both sides of its middle."));
  if (lava || water) return say(lava ? "lava" : "water", t("He slid or was pushed in. Your line can hold him back."));
  if (reason.includes("saw"))
    return say("saw", t("Something pushed him into the blade. Keep your line from leaning on him."));
  if (reason.includes("spikes"))
    return say("spikes", t("Something pushed him off. Keep your line from leaning on him."));
  if (reason.includes("burned"))
    return say("fire", t("Something pushed him into the fire. Keep your line from leaning on him."));
  if (reason.startsWith("Flattened"))
    return say("squashed", took ?? t("Something heavy landed on him. Your line has to catch it first."));
  return say("bomb", took ?? t("Only ink or ground between him and the bomb stops the blast."));
};
const over = () => {
  const o = sim.outcome!,
    c = $("card"),
    q = id,
    day = today,
    next = day === null ? ORDER[ORDER.indexOf(q) + 1] : undefined;
  mode = "over";
  if (day === null) between.way?.(q, packed(thisTry()));
  hushed();
  if (o.won) {
    const n = Math.max(1, o.stars - (hinted ? 1 : 0)),
      first = !ORDER.every((k) => save.done[k]);
    if (day === null) {
      save.done[q] = Math.max(save.done[q] ?? 0, n);
      markWon(save, q);
    } else {
      save.day = {
        n: day,
        stars: Math.max(n, save.day?.n === day ? save.day.stars : 0),
        run: save.day?.n === day ? save.day.run : save.day?.n === day - 1 ? save.day.run + 1 : 1,
      };
      between.feel?.("win");
    }
    store();
    lastTry = null;
    const won = day === null ? odds[q] : pageOf(day)[2],
      left = day === null && n === 3 ? missing().filter((k) => k !== q) : [];
    const all = ORDER.every((k) => save.done[k]),
      spare = Math.round(o.score - level.stars[o.stars === 2 ? 0 : 1]);
    const title =
        all && first && day === null
          ? t("You finished the ad")
          : t(n === 1 ? "He is safe" : n === 2 ? "Good dog" : "Perfect line"),
      many = sim.dogs.length + sim.safe.length > 1,
      says = [
        hinted
          ? t("The hint cost you one star.")
          : o.stars < 3
            ? t(o.stars === 2 ? "{n} less ink would give three stars." : "{n} less ink would give two stars.", {
                n: Math.max(1, spare),
              })
            : won
              ? t(many ? "Out of {all} random lines, {n} saved them." : "Out of {all} random lines, {n} saved him.", {
                  all: counted.of,
                  n: won,
                })
              : t("Not one of {all} random lines did it.", { all: counted.of }),
      ];
    if (day !== null)
      says.push(
        save.day!.run > 1
          ? t("That is {n} days in a row.", { n: save.day!.run })
          : t("Come back tomorrow for a new page."),
      );
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${title}</h2><p>${says.join(" ")}</p>${next ? `<button class="go" id="nx">${t("Next level")}</button>` : ""}${!next && left.length ? `<button class="go" id="ms">${t("Get missing stars")}</button>` : ""}<div class="two"><button id="ag">${t(n < 3 ? "Try for 3 stars" : "Again")}</button><button id="lv">${t("Levels")}</button></div>${sendable()}`;
    for (let i = 0; i < n; i++)
      setTimeout(
        () => {
          if (mode === "over") play("star" + i);
        },
        200 + i * 220,
      );
    const ms = document.getElementById("ms");
    if (ms) ms.onclick = () => go(left[0]);
    if (next) $("nx").onclick = () => go(next);
  } else {
    lastTry = { id: q, lines: sim.committed.map((l) => l.slice()) };
    between.lost();
    const [what, then] = why(o.reason);
    c.innerHTML = `<h2>${t(what)}</h2><p>${then}</p><button class="go" id="ag">${t("Try again")}</button><div class="two">${hinted ? "" : `<button id="hn">${t("Show me a line")}</button>`}<button id="lv">${t("Levels")}</button></div>${tried.n >= STUCK ? sendable() : ""}`;
  }
  $("ag").onclick = () => (o.won ? go(q) : again());
  $("lv").onclick = menu;
  const h = document.getElementById("hn");
  if (h)
    h.onclick = () => {
      again();
      hint();
    };
  const s = document.getElementById("send");
  if (s) s.onclick = send;
  show("card", true);
  calm(c);
};

/* ---------- send a try, and watch one ---------- */
/** Lost this often, somebody may want to say so. */
const STUCK = 3,
  /** A try that is sent, or can't be, has no button. The page of the day can't. */
  sendable = () =>
    sendTo && today === null && sent !== sim.drawn && chapters.slice(0, sends).some((c) => c.levels.includes(id))
      ? `<button class="send" id="send">${t("Send us this try")}</button>`
      : "";
let sent: Sim["drawn"] | null = null;
/** What was just played. */
const thisTry = (): Try => ({
  level: id,
  lines: sim.drawn,
  end: loop.end,
  stars: sim.outcome?.won ? sim.outcome.stars : 0,
  tries: tried.n,
  hint: hinted,
  cheap: false,
  rules: madeWith[id],
});
const send = () => {
  const o = sim.outcome!,
    mine = sim.drawn,
    ink = sim.inkUsed,
    it = thisTry();
  sendCard({
    to: sendTo,
    words: () => wordsOf(it, level, `${label(id)} ${level.name}`, ink, o.won ? "" : why(o.reason)[0]),
    packed: () => packed(it),
    tick: o.won ? { label: t("This felt like cheating"), on: false, set: (on) => (it.cheap = on) } : undefined,
    sent: () => (sent = mine),
    back: over,
  });
};
/** Plays a try again. It counts for nothing here. */
const watch = (it: Try) => {
  settle();
  today = null;
  hinted = false;
  shown = it;
  load(it.level);
  mode = "show";
  showT = 0;
  for (const s of ["menu", "card", "ad"]) show(s, false);
  show("hud", true);
  $("name").textContent = `${figures(label(it.level))} ${t(level.name)}`;
  $("odd").textContent = t("Somebody's try");
  say((tip0 = t("You are watching how somebody else did it")));
};
const watched = (it: Try) => {
  const o = sim.outcome!,
    same = (o.won ? o.stars : 0) === it.stars,
    values = { stars: o.won ? o.stars : 0, n: it.tries },
    says = [
      o.won
        ? it.tries === 1
          ? t(
              it.hint
                ? "{stars} of 3 stars, on the first try, with a hint."
                : "{stars} of 3 stars, on the first try, without a hint.",
              values,
            )
          : t(
              it.hint
                ? "{stars} of 3 stars, after {n} tries, with a hint."
                : "{stars} of 3 stars, after {n} tries, without a hint.",
              values,
            )
        : it.tries === 1
          ? t(it.hint ? "On the first try, with a hint." : "On the first try, without a hint.")
          : t(it.hint ? "After {n} tries, with a hint." : "After {n} tries, without a hint.", values),
    ];
  if (it.cheap) says.push(t("They say it felt like cheating."));
  if (!same) {
    says.push(
      it.stars
        ? t("For them it ended differently: he was safe, with {n} of 3 stars.", { n: it.stars })
        : t("For them it ended differently: he was not safe."),
    );
    if (it.rules !== madeWith[it.level]) says.push(t("The game has changed since."));
  }
  mode = "over";
  hushed();
  $("card").innerHTML =
    `<h2>${o.won ? t("He is safe") : t(why(o.reason)[0])}</h2><p>${says.join(" ")}</p><button class="go" id="me">${t("Play it yourself")}</button><div class="two"><button id="ag">${t("Watch again")}</button><button id="lv">${t("Levels")}</button></div>`;
  $("me").onclick = () => go(it.level);
  $("ag").onclick = () => watch(it);
  $("lv").onclick = menu;
  show("card", true);
  focus("me");
};
/** The try in the address, once: after that the page is the game again. */
const fromLink = () => {
  if (!location.hash.startsWith("#dog=")) return false;
  const it = readTry(location.hash, levels);
  history.replaceState(null, "", location.pathname + location.search);
  if (it) watch(it);
  return !!it;
};
addEventListener("hashchange", fromLink);

/* ---------- the fake ad: a perfect roof, next to the dog ---------- */
const startAd = () => {
  hinted = false;
  shown = null;
  today = null;
  load(ORDER[0]);
  mode = "ad";
  adT = 0;
  for (const s of ["menu", "hud", "card"]) show(s, false);
  show("ad", true);
  $("cap").textContent = t("Only 1% can save the dog");
};
const adStep = (dt: number) => {
  const was = adT;
  adT += dt;
  const line = AD_LINE.map(([x, y]) => ({ x, y })),
    t0 = 1.4,
    t1 = 3.6,
    rest = { x: 300, y: 330 },
    ease = (t: number) => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    mix = (a: Vec, b: Vec, t: number) => up({ x: a.x + (b.x - a.x) * ease(t), y: a.y + (b.y - a.y) * ease(t) });
  handAt =
    adT < t0
      ? mix(rest, line[0], (adT - 0.5) / 0.8)
      : adT < t1
        ? up(track(line, (adT - t0) / (t1 - t0)))
        : mix(line[line.length - 1], rest, (adT - t1 - 0.2) / 0.9);
  handPress = adT > t0 && adT < t1 ? 1 : 0;
  if (was < t0 && adT >= t0) {
    sim.begin(line[0]);
    $("cap").textContent = t("So easy! Just draw a roof");
  }
  if (sim.liveStroke.length) {
    const a = clamp((was - t0) / (t1 - t0), 0, 1),
      b = clamp((adT - t0) / (t1 - t0), 0, 1);
    for (let i = 1; i <= 8; i++) sim.extend(track(line, a + ((b - a) * i) / 8));
    if (adT >= t1) {
      sim.end();
      $("cap").textContent = t("Perfect roof!");
    }
  }
  if (was < 5.2 && adT >= 5.2) $("cap").textContent = t("Wait. Where is the dog?");
  if (sim.outcome) $("cap").textContent = t("NOT THERE!");
  if ((sim.outcome && (overAt += dt) > 2) || adT > 16) yourTurn();
};
const yourTurn = () => {
  hushed();
  overAt = 0;
  save.seen = true;
  store();
  show("ad", false);
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Draw a line, it falls like a real thing, and it has to keep the bees off him for ten seconds.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  $("st").onclick = () => go(ORDER[0]);
  $("lv").onclick = menu;
  show("card", true);
  focus("st");
};

/* ---------- input: one finger draws, others are ignored ---------- */
const point = (e: PointerEvent): Vec => ({ x: (e.clientX - OX) / S, y: roof - (e.clientY - OY) / S });
/* a line that starts just outside the page starts at its edge */
const inside = (p: Vec): Vec => ({
  x: clamp(p.x, DRAW_AREA.x, DRAW_AREA.x + DRAW_AREA.w),
  y: clamp(p.y, DRAW_AREA.y, DRAW_AREA.y + DRAW_AREA.h),
});
const SAY: Record<string, string> = {
  blocked: "Draw in the open",
  "no ink here": "No ink in there",
  "out of ink": "Not enough ink",
};
const dry = () => {
  if (sim.inkComing && sim.liveStroke.length) cutShort = true;
  inkFlash = 1;
  play("empty");
  say(t(sim.inkComing ? "Empty for now. More ink is on its way." : "The ink pot is empty."), 2.5);
};
/** A line that used up the pot can leave a rest like 0.00000000000003. */
const noInk = () => sim.inkLeft < 0.01;
/** Over the bar at the bottom a line can be thrown away: nothing is ever drawn there. */
const aim = (e: PointerEvent) => {
  tossing = e.clientY > innerHeight - 50 && sim.liveStroke.length > 0;
  $("bot").classList.toggle("toss", tossing);
  $("bot").classList.toggle("drawing", finger !== null);
  /* "The ink pot is empty" stays for its time, also while the finger still moves and when it lets go */
  if (finger !== null && (tossing || tipT <= 0))
    say(t(tossing ? "Let go to throw this line away" : "Slide down here to throw the line away"));
};
const rest = () => {
  tossing = false;
  $("bot").classList.remove("toss", "drawing");
  if (mode === "play" && tipT <= 0) say(tip0);
};
cv.addEventListener("pointerdown", (e) => {
  keys = false;
  wake();
  if (mode !== "play" || finger !== null || sim.finished || e.button > 0) return;
  e.preventDefault();
  if (sim.inkLeft < 1) {
    dry();
    return;
  }
  const p = point(e);
  if (p.x < -20 || p.x > W + 20) return;
  finger = e.pointerId;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* already gone */
  }
  cutShort = false;
  sim.begin(inside(p));
  penInk = sim.inkLeft;
  aim(e);
});
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId !== finger) return;
  aim(e);
  if (tossing) return;
  const had = !noInk();
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) sim.extend(point(q));
  if (had && noInk() && sim.liveStroke.length) dry();
});
const lift = (e: PointerEvent) => {
  if (e.pointerId !== finger) return;
  finger = null;
  const toss = tossing;
  rest();
  if (mode !== "play") return;
  if (e.type === "pointercancel" || toss) {
    sim.cancel();
    return;
  }
  sim.extend(point(e));
  sim.end();
  for (const f of sim.effects)
    if (f.kind !== "chips") {
      const no = f.kind === "reject",
        points = f.points.map(up);
      marks.push({ points, label: no ? t(SAY[f.reason] ?? f.reason) : "", at: no ? up(f.label) : points[0], t: 0 });
      if (no)
        say(
          t(
            f.reason === "no ink here"
              ? "Ink cannot go in the red box."
              : f.reason === "blocked"
                ? "That line was inside something. Draw in the open."
                : "Not enough ink left for that.",
          ),
          3,
        );
    }
  sim.effects = [];
};
cv.addEventListener("pointerup", lift);
cv.addEventListener("pointercancel", lift);
cv.addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("pointerup", () => {
  keys = false;
  wake();
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  keys = true;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (k === "h") hint();
  if (k === "f") hurry();
  if (k === "r" && (mode === "play" || mode === "show" || (mode === "over" && $("ad").hidden && sim.outcome))) again();
  if (k === "escape" && mode !== "ad") menu();
});
$("home").onclick = menu;
$("again").onclick = again;
$("hint").onclick = hint;
const hurry = () => {
  if ((mode !== "play" && mode !== "show") || !sim.released || sim.finished) return;
  fast = !fast;
  $("fast").setAttribute("aria-pressed", String(fast));
};
$("fast").onclick = hurry;
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
/* a line in progress would jump with the page, so it is dropped */
addEventListener("resize", () => {
  if (sim) {
    if (finger !== null) {
      sim.cancel();
      finger = null;
      rest();
    }
    bits = [];
    rings = [];
    marks = [];
    away = [];
    size();
  }
});

/* ---------- loop ---------- */
/** Every few points of the way of all bees and dogs, not more than a few seconds of it. */
const remember = () => {
  if (end) return;
  for (const o of [...sim.bees, ...sim.dogs]) {
    const p = o.position,
      l = paths.get(o) ?? [];
    if (!l.length) paths.set(o, l);
    const q = l[l.length - 1];
    if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 7 || sim.finished) {
      l.push({ x: p.x, y: p.y });
      if (l.length > 70) l.shift();
    }
  }
};
const ended = () => {
  const o = sim.outcome!;
  if (o.won) return;
  hit ??= fallen(sim.dogs);
  const { x, y } = hit.position,
    bee = o.reason.startsWith("The bees"),
    far = (b: { position: Vec }) => Math.hypot(b.position.x - x, b.position.y - y);
  const who = bee && sim.bees.length ? sim.bees.reduce((a, b) => (far(b) < far(a) ? b : a)) : hit;
  end = { at: { x: clamp(x, 0, W), y: Math.max(y, FLOOR) }, way: (paths.get(who) ?? []).slice(), bee };
};
const tick = (dt: number) => {
  if (mode === "menu") {
    cv.style.visibility = "hidden";
    return;
  }
  cv.style.visibility = "";
  if (mode === "ad") adStep(dt);
  /* a moment to look at the page before somebody else's line falls */
  if (mode === "show" && (showT += dt) < 1) {
    meter();
    draw(dt);
    return;
  }
  const before = !!sim.outcome,
    coming = sim.inkComing;
  for (let i = fast && finger === null ? 3 : 1; i > 0; i--) if (!sim.outcome) loop.advance(dt);
  if (sim.outcome && before) {
    if (!end) loop.advance(dt);
    else if (overAt < 0.9 && hit && Math.hypot(hit.position.x - end.at.x, hit.position.y - end.at.y) < 20)
      loop.advance(dt * 0.18);
  }
  if (sim.inkComing < coming && mode === "play" && finger === null) say(t("More ink!"), 1.6);
  light();
  remember();
  if (!before && sim.outcome && mode !== "ad") ended();
  if (sim.fans.length)
    for (const k of sim.strokes) {
      const p = k.position,
        a = born.get(k) ?? p;
      born.set(k, a);
      blown ||= sim.fans.some(
        (f) => (f.way === "right" ? p.x - a.x : f.way === "left" ? a.x - p.x : f.way === "up" ? p.y - a.y : 0) > 60,
      );
    }
  if (sim.garden) hadRoof ||= roofed();
  if (sim.bees.length && !sim.routeOpen && !sim.finished && sim.beeClock > 1)
    shutOut ||=
      (!sim.garden || hadRoof) &&
      sim.bees.some((b) =>
        sim.dogs.some((d) => Math.hypot(b.position.x - d.position.x, b.position.y - d.position.y) < 130),
      );
  if (!before && sim.outcome?.won)
    for (const b of sim.bees) {
      const p = b.position;
      away.push({
        x: p.x,
        y: beeY(p.y),
        vx: (p.x < 201 ? -1 : 1) * (40 + spot(b.phase, 1) * 120),
        vy: -60,
        p: b.phase,
      });
    }
  mood.hurry = sim.released && !sim.finished;
  const flow = dt > 0 ? Math.max(0, penInk - sim.inkLeft) / dt : 0;
  penInk = sim.inkLeft;
  penLoud += ((sim.liveStroke.length ? Math.sqrt(Math.min(1, flow / 800)) : 0) - penLoud) * Math.min(1, dt * 20);
  if (mode === "play" || mode === "show" || mode === "ad") {
    for (const n of ["buzz", "saw", "fire"]) hum(n, want[n] ?? 0);
    hum("wind", sim.fans.some((f) => sim.blowing(f).on) && !sim.finished ? 1 : 0);
    hum("scratch", penLoud < 0.02 ? 0 : penLoud);
  }
  if (tipT > 0 && (tipT -= dt) <= 0) say(tip0);
  if (sim.outcome && mode !== "ad") {
    overAt += dt;
    const late = overAt > (sim.outcome.won ? 1.6 : 1.7);
    if (mode === "play" && late) {
      tried.n++;
      over();
    } else if (mode === "show" && late) watched(shown!);
  }
  if (mode === "play" || mode === "show") meter();
  /* a link whose line can't be drawn here any more */
  if (mode === "show" && sim.frozen && showT > 3) menu();
  draw(dt);
};
const start = async () => {
  save = saved("savedog", save);
  await fonts();
  pen.g = cv.getContext("2d")!;
  load(ORDER[0]);
  if (!fromLink()) {
    if (save.seen) menu();
    else startAd();
  }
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
  dogs: {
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
    hint,
    startAd,
    tick,
    watch,
    link: () => linkOf(thisTry()),
    ORDER,
    levels,
    goDay,
    get lost() {
      return lost;
    },
    why,
    camera,
    get end() {
      return end;
    },
    view: () => ({ OX, OY, S, roof }),
    /** The green lines that are there now. */
    green: () => (guide() ? solution().slice(lit.from, lit.to) : []),
    seconds: () => surviveSeconds(level as DogLevel),
  },
});
start();
