// Save the king: drawing, sound and menus. The rules are in rules.ts, the levels in levels.ts.
import {
  CURE,
  DANGERS,
  H,
  HALF,
  HZ,
  RELIEF,
  N,
  Rescue,
  W,
  come,
  movesOf,
  type Cause,
  type Colour,
  type Danger,
  type Goal,
  type Level,
  type Move,
  type Now,
  type Phase,
  type Tie,
  falls,
} from "./rules";
import { BOARDS, chapters, levels } from "./levels";
import { advice } from "./players";
import { below } from "./below";
import { digs } from "./dig-levels";
import type { Dig, End } from "./dig";
import {
  C,
  PIECE,
  TALL,
  TAU,
  at,
  clamp,
  crown,
  dragon,
  drop,
  eye,
  figure,
  flames,
  hand,
  iceKey,
  king,
  oval,
  padlock,
  paint,
  pen,
  piece,
  poly,
  rr,
  spikes,
  spot,
  thing,
  tub,
  wall,
  type Mood,
} from "./art";
import {
  $,
  chaptersOf,
  figures,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  makeSound,
  midi,
  saved,
  settle,
  show,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause";
const dug = digs.flatMap((c) => c.levels);
interface P {
  x: number;
  y: number;
}
interface Save {
  done: Record<string, number>;
  tries: Record<string, number>;
  known: string[];
  seen: boolean;
}
let save: Save = { done: {}, tries: {}, known: [], seen: false };
let game: Rescue,
  level: Level = levels[0],
  mode: Mode = "menu",
  hinted = false,
  ring: Move | null = null,
  ringT = 0,
  tipT = 0,
  overAt = 0,
  endT = 0,
  adT = 0,
  shake = 0,
  /** How much red fed the fire, and how much blue came on top of the water. */
  reds = 0,
  blues = 0,
  /** The water was past the white line before the move. */
  deep = false,
  picked = -1;
/** A level in which the danger runs through what one clears. It has rules and a picture of its own. */
let dig: Dig | null = null;
/** Which of his things he has back. */
let got: number[] = [];
let shown: Partial<Record<Danger, number>> = {},
  flare = 0,
  doorShut = 1,
  lastSecond = -1;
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
let bits: Bit[] = [],
  flying: { c: Colour; a: P; b: P; t: number; bad: boolean }[] = [],
  words: { s: string; x: number; y: number; c: string; t: number }[] = [];
const store = () => keep("saveking", JSON.stringify(save));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const worst = () =>
  Math.max(
    has("tub") ? game.danger.water! + game.danger.roof! : 0,
    ...DANGERS.map((d) => (d === "fire" && fireHelps() ? Math.max(0, game.danger[d]! - 0.2) : (game.danger[d] ?? 0))),
  );
/** Does this level have that rule? */
const has = (t: Tie) => !!level.ties?.includes(t);
/** A danger past the half, where it starts to work on another one. */
const past = (d: Danger) => (game.danger[d] ?? 0) >= HALF;
/** The fire warms him or thaws the key: then he has no reason to be afraid of it yet. */
const fireHelps = () => game.danger.fire !== undefined && (has("warm") || has("dark") || !!game.goal?.melt);
/** What the next move will add to each danger, whatever it is, for the light end of the bars. */
let coming: Partial<Record<Danger, number>> = {};
const foresee = () => {
  const s: Now = {
    danger: { ...game.danger },
    away: { ...game.away },
    step: game.step,
    left: game.left,
    moves: game.moves + 1,
  };
  come(level, s, () => {});
  for (const d of DANGERS) if (s.danger[d] !== undefined) coming[d] = s.danger[d]! - game.danger[d]!;
};

/* ---------- sound ---------- */
/* a sneaking tune that speeds up when he is close to the end */
const { wake, tone, hiss, run } = makeSound({
  volume: 0.28,
  step: () => 0.15 - 0.04 * clamp(((mode === "play" ? worst() : 0) - 0.4) / 0.4, 0, 1),
  note: (bar, tone) => {
    const i = bar % 16,
      c = (bar >> 4) % 4,
      root = [45, 45, 41, 40][c],
      third = c === 2 ? 4 : c === 3 ? 4 : 3;
    if (i % 4 === 0) tone(midi(root - (i % 8 ? 5 : 0)), 0.2, "triangle", 0.36);
    if (i % 4 === 2) for (const n of [0, third, 7]) tone(midi(root + 12 + n), 0.07, "triangle", 0.1);
    if (bar & 32 && [0, 2, 3, 6, 8, 11, 14].includes(i)) {
      const n = root + 24 + [0, third, 7, 12, 7, third, 2][[0, 2, 3, 6, 8, 11, 14].indexOf(i)];
      tone(midi(n), 0.14, "sine", 0.16);
    }
  },
});
const SOUND: Record<string, () => void> = {
  swap: () => hiss(0.09, 0.2, 900, 1.5, 1800),
  no: () => tone(190, 0.12, "square", 0.07, 140),
  pick: () => tone(520, 0.07, "sine", 0.14, 760),
  blue: () => {
    hiss(0.35, 0.3, 1100, 0.8, 420);
    tone(700, 0.16, "sine", 0.14, 300);
  },
  sizzle: () => hiss(0.5, 0.28, 5200, 0.8, 2600),
  yellow: () => run([84, 91], 0.06, 0.16, 0.14, "sine"),
  red: () => {
    hiss(0.3, 0.25, 500, 0.7, 1500);
    tone(260, 0.25, "triangle", 0.2, 520);
  },
  green: () => {
    for (let i = 0; i < 3; i++) hiss(0.06, 0.34, 420 - i * 50, 2, 200, i * 0.07);
  },
  purple: () => {
    tone(220, 0.3, "sawtooth", 0.08, 440);
    for (let i = 0; i < 4; i++) hiss(0.03, 0.25, 2400, 5, 2000, i * 0.06);
  },
  dud: () => tone(300, 0.1, "triangle", 0.12, 220),
  flare: () => {
    hiss(0.5, 0.45, 300, 0.6, 1200);
    tone(120, 0.4, "sawtooth", 0.1, 240);
  },
  made: () => run([79, 84, 88], 0.05, 0.16, 0.18),
  burst: () => {
    hiss(0.35, 0.6, 320, 0.6, 90);
    tone(95, 0.35, "sine", 0.5, 35);
  },
  jester: () => run([72, 76, 79, 84, 88, 91, 96], 0.045, 0.16, 0.2, "square"),
  nudge: () => hiss(0.16, 0.14, 1400, 1, 2400),
  crack: () => hiss(0.12, 0.35, 3200, 2, 1400),
  iced: () => run([96, 101], 0.05, 0.2, 0.08, "sine"),
  stone: () => {
    hiss(0.12, 0.5, 260, 1, 120);
    tone(90, 0.16, "sine", 0.4, 50);
  },
  thud: () => {
    tone(70, 0.3, "sine", 0.6, 32);
    hiss(0.16, 0.4, 200, 0.8, 90);
  },
  mix: () => hiss(0.5, 0.25, 600, 1, 2200),
  goal: () => {
    hiss(0.08, 0.4, 3000, 4);
    run([72, 79, 84], 0.07, 0.2, 0.2);
  },
  alarm: () => {
    tone(880, 0.09, "square", 0.05, 880);
    tone(660, 0.09, "square", 0.05, 660, 0.11);
  },
  near: () => {
    hiss(0.07, 0.16, 700, 1.5, 420);
    tone(150, 0.09, "sine", 0.16, 110);
  },
  tight: () => {
    tone(140, 0.1, "square", 0.07, 120);
    hiss(0.05, 0.3, 2600, 5);
  },
  stir: () => {
    tone(92, 0.5, "sawtooth", 0.12, 58);
    hiss(0.45, 0.2, 260, 0.8, 120);
  },
  roar: () => {
    tone(110, 0.9, "sawtooth", 0.2, 46);
    hiss(0.9, 0.5, 700, 0.6, 180);
  },
  saved: () => run([72, 79, 84, 91], 0.06, 0.2, 0.22),
  boom: () => {
    hiss(0.9, 0.8, 240, 0.5, 60);
    tone(80, 0.8, "sine", 0.7, 26);
  },
  melt: () => run([91, 86], 0.09, 0.14, 0.12, "sine"),
  win: () => run([67, 72, 76, 79, 76, 79, 84], 0.09, 0.26, 0.26),
  lose: () => run([62, 60, 57, 53], 0.16, 0.28, 0.24),
};
const play = (n: string) => SOUND[n]?.();

/* ---------- where everything is, in pixels; the scene is always 400 of its own points wide ---------- */
const cv = $("cv") as HTMLCanvasElement;
let dpr = 1,
  S = 1,
  V = 260,
  sc = { x: 0, y: 0, w: 400, h: 260 },
  bd = { x: 0, y: 0, c: 48 },
  strip = { x: 0, y: 0, w: 400, h: 38 },
  back: HTMLCanvasElement | null = null;
let ground = 244,
  kk = 1.8;
const KX = 178,
  DOOR = 336,
  GAP = [238, 288];
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  back = null;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    w = innerWidth,
    top = px("--sat") + 56,
    h = innerHeight - top - 8 - px("--sab"),
    sh = level.still ? 78 : 40;
  if (dig) {
    bd = pit.place(w, top, h);
    $("card").style.setProperty("--beside", `${(w - bd.c * W) / 2 - 20}px`);
    tipAt(w / 2, bd.y + bd.c * H + 9, Math.min(w - 24, bd.c * W - 12));
    return;
  }
  if (w > h * 1.25) {
    const c = Math.floor(Math.min((h - 12) / H, (w * 0.5 - 24) / W, 92)),
      bw = c * W,
      bh = c * H,
      sw = Math.min(w - bw - 36, bh * 1.15),
      x = (w - sw - bw - 14) / 2,
      y = top + (h - bh) / 2;
    sc = { x, y: y + 4, w: sw, h: bh - sh - 4 };
    strip = { x, y: y + bh - sh + 4, w: sw, h: sh - 4 };
    bd = { x: x + sw + 14, y, c };
  } else {
    const c = Math.floor(Math.min((w - 12) / W, (h * 0.56) / H, 96)),
      bw = c * W,
      bh = c * H,
      x = (w - bw) / 2,
      room = Math.min(h - bh - sh - 8, bw * 1.18),
      y = top + Math.max(0, (h - bh - sh - 8 - room) / 2);
    sc = { x, y, w: bw, h: room };
    strip = { x, y: y + room + 5, w: bw, h: sh - 4 };
    bd = { x, y: y + room + sh + 8, c };
  }
  S = sc.w / 400;
  V = sc.h / S;
  ground = V - 18;
  kk = clamp((V - 44) / 108, 0.95, 2.5);
  tipAt(sc.x + sc.w / 2, sc.y + 6, sc.w - 16);
};
const tipAt = (x: number, y: number, w: number) => {
  const tip = $("tip").style;
  tip.left = x + "px";
  tip.top = y + "px";
  tip.maxWidth = w + "px";
};
const tall = () => TALL * kk,
  cellAt = (i: number): P => ({ x: bd.x + ((i % W) + 0.5) * bd.c, y: bd.y + (Math.floor(i / W) + 0.5) * bd.c }),
  inScene = (x: number, y: number): P => ({ x: sc.x + x * S, y: sc.y + y * S });
const roofY = (d: number) => {
  const head = ground - tall() - 2,
    top = Math.min(16, head - 30);
  return top + (head - top) * d - 14 * kk * 0.8;
};
/** In the tub he floats: water and ceiling meet exactly when his crown touches the spikes. */
const headroom = () => ground - tall() - 2 - Math.min(16, ground - tall() - 32);
const waterY = (d: number) => ground + 4 - d * (has("tub") ? headroom() : tall() * 0.93 + 4),
  fireX = (d: number) => 16 + d * (KX - 34);
/** With a flood the fire floats on planks, so it is never under water. */
const fireY = () =>
  game.danger.water === undefined || has("drown") ? ground : Math.min(ground, waterY(shown.water ?? 0) + 2);
/** Where a colour goes to work in the scene. */
const target = (c: Colour, goal: boolean): P => {
  if (goal && game.level.chain) return inScene(DOOR, ground - 40 * kk);
  if (goal) return c === "green" ? inScene((GAP[0] + GAP[1]) / 2, ground) : inScene(DOOR, ground - 40 * kk);
  if (c === "blue")
    return game.danger.fire !== undefined
      ? inScene(fireX(shown.fire ?? 0) * 0.8, fireY() - 14 * kk)
      : inScene(90, waterY(shown.water ?? 0));
  return c === "green"
    ? inScene(26, V * 0.42)
    : c === "purple"
      ? inScene(KX, Math.max(6, roofY(shown.roof ?? 0)))
      : c === "red" && game.danger.frost === undefined
        ? inScene(fireX(shown.fire ?? 0) * 0.8, fireY() - 14 * kk)
        : inScene(KX, ground - tall() * 0.45);
};
const paintBack = () => {
  back = document.createElement("canvas");
  back.width = cv.width;
  back.height = cv.height;
  const c = back.getContext("2d")!;
  c.scale(dpr, dpr);
  const sky = c.createLinearGradient(0, 0, 0, innerHeight);
  sky.addColorStop(0, "#4b1f78");
  sky.addColorStop(1, "#8a2f78");
  c.fillStyle = sky;
  c.fillRect(0, 0, innerWidth, innerHeight);
  if (dig) {
    pit.back(c);
    return;
  }
  /* the cellar he is locked in */
  c.save();
  rr(sc.x, sc.y, sc.w, sc.h, 16, c);
  c.clip();
  c.translate(sc.x, sc.y);
  c.scale(S, S);
  wall(c, 0, 0, 400, V, ["#6f5a9e", "#57447f", "#8470b3"], Math.max(1, kk * 0.8));
  const gl = c.createRadialGradient(KX, ground - tall() * 0.6, 20, KX, ground - tall() * 0.6, 260);
  gl.addColorStop(0, "rgba(255,222,150,.5)");
  gl.addColorStop(1, "rgba(35,18,59,.45)");
  c.fillStyle = gl;
  c.fillRect(0, 0, 400, V);
  c.fillStyle = "#b98f56";
  c.fillRect(0, ground, 400, 30);
  c.fillStyle = "#e2c58f";
  c.fillRect(0, ground, 400, 6);
  c.fillStyle = "rgba(60,30,10,.35)";
  for (let x = 0; x < 400; x += 40) c.fillRect(x, ground + 6, 2.5, 24);
  c.fillStyle = C.ink;
  c.fillRect(0, ground - 1.5, 400, 2.5);
  c.restore();
  /* the board */
  rr(bd.x - 5, bd.y - 5, bd.c * W + 10, bd.c * H + 10, 14, c);
  c.fillStyle = "#2a1845";
  c.fill();
  for (let i = 0; i < N; i++) {
    const x = i % W,
      y = Math.floor(i / W);
    c.fillStyle = (x + y) % 2 ? "#4a3270" : "#533a7c";
    rr(bd.x + x * bd.c + 1, bd.y + y * bd.c + 1, bd.c - 2, bd.c - 2, 8, c);
    c.fill();
  }
};

/* ---------- effects, in pixels ---------- */
const burst = (x: number, y: number, n: number, c: string[], v: number, grav = 380, r = 3, life = 0.5, shape = 0) => {
  if (still) n = Math.ceil(n / 3);
  while (n-- && bits.length < 340) {
    const a = Math.random() * TAU,
      s = v * (0.3 + Math.random() * 0.7);
    bits.push({
      x,
      y,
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
const drawBits = (dt: number) => {
  const g = pen.g;
  for (const b of bits) {
    b.t += dt;
    b.vy += b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const k = clamp(((b.life - b.t) / b.life) * 1.6, 0, 1),
      r = b.r * k;
    g.fillStyle = b.c;
    if (b.shape === 0) {
      g.beginPath();
      g.arc(b.x, b.y, r, 0, TAU);
    } else if (b.shape === 2) {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.t * 9);
      g.beginPath();
      g.rect(-r, -r * 0.6, r * 2, r * 1.2);
      g.fill();
      g.restore();
      continue;
    } else {
      const q = r * 1.6;
      poly([
        [b.x, b.y - q],
        [b.x + q * 0.28, b.y - q * 0.28],
        [b.x + q, b.y],
        [b.x + q * 0.28, b.y + q * 0.28],
        [b.x, b.y + q],
        [b.x - q * 0.28, b.y + q * 0.28],
        [b.x - q, b.y],
        [b.x - q * 0.28, b.y - q * 0.28],
      ]);
    }
    g.fill();
  }
  bits = bits.filter((b) => b.t < b.life);
  for (const f of flying) {
    f.t += dt / 0.42;
    if (f.t < 0) continue;
    const t = clamp(f.t, 0, 1),
      e = t * t * (3 - 2 * t),
      x = f.a.x + (f.b.x - f.a.x) * e,
      y = f.a.y + (f.b.y - f.a.y) * e - Math.sin(t * Math.PI) * bd.c * 0.7;
    piece(x, y, (bd.c / 48) * (0.8 - t * 0.3), f.c, "plain", false, t * 2);
    if (f.t >= 1)
      burst(f.b.x, f.b.y, 4, f.bad ? ["#ff7a1c", "#ffd23c"] : [PIECE[f.c].fill, PIECE[f.c].light], 110, 260, 3.4, 0.4);
  }
  flying = flying.filter((f) => f.t < 1);
  for (const w of words) {
    w.t += dt * 0.9;
    g.globalAlpha = clamp((1 - w.t) * 2.5, 0, 1);
    figure(w.s, w.x, w.y - 28 * Math.min(1, w.t * 1.6), 24, w.c);
  }
  g.globalAlpha = 1;
  words = words.filter((w) => w.t < 1);
};
const say = (s: string, p: P, c: string) => {
    g0(s, p);
    words = words.filter((w) => Math.hypot(w.x - p.x, w.y - p.y) > 26);
    words.push({ s, x: p.x, y: p.y, c, t: 0 });
  },
  g0 = (s: string, p: P) => {
    pen.g.font = `400 24px "Luckiest Guy","Arial Black",sans-serif`;
    const h = pen.g.measureText(s).width / 2 + 8;
    p.x = clamp(p.x, h, innerWidth - h);
  };

/* ---------- what the rules report ---------- */
const GOALWORD: Record<Colour, string> = {
  yellow: "Unlocked!",
  blue: "Door is out!",
  green: "Bridge is done!",
  red: "Thawed!",
  purple: "Gate is up!",
};
const happen = () => {
  const ev = game.events.splice(0);
  for (const e of ev) {
    if (e.e === "swap" || e.e === "no" || e.e === "nudge" || e.e === "mix" || e.e === "thud") {
      play(e.e);
      if (e.e === "thud") shake = level.still ? (level.chain ? 0.8 : 0.35) : 1;
      if (e.e === "mix" && mode === "play") tip(t("No useful match left, so the board got mixed."), 3);
    } else if (e.e === "near") {
      play("near");
      if (mode === "play" && worst() > 0.75) play("alarm");
      const now = ties();
      for (const [k, { calls, d }] of Object.entries(TURNS)) {
        const call = calls[now[k] ? 0 : 1];
        if (now[k] !== tied[k] && now[k] !== undefined && call)
          say(t(call), d === "fire" ? inScene(70, ground - 60 * kk) : inScene(KX - 40, ground - 74 * kk), "#fff");
      }
      tied = now;
    } else if (e.e === "tight") {
      play("tight");
      say(t("Too few!"), inScene(DOOR, ground - 74 * kk), "#ffb3a1");
      if (mode === "play") tip(t("Three keys don't move this lock. Four in a row do, and barrels too."), 4);
    } else if (e.e === "melt") {
      play("melt");
      const p = inScene(iceX(), ground - 20 * iceK());
      burst(p.x, p.y, 6, [C.ice, "#fff"], 90, 420, 3, 0.5);
    } else if (e.e === "saved") {
      const p = cellAt(e.at),
        k = inScene(KX, ground - tall() * 0.9);
      got.push(e.look);
      play("saved");
      burst(p.x, p.y, 16, [C.gold, "#fff"], 190, 120, 4, 0.7, 1);
      burst(k.x, k.y, 12, [C.gold, "#fff"], 150, 60, 3.6, 0.6, 1);
      say(
        t(e.look === 0 ? "My crown!" : e.look === 1 ? "My slipper!" : "My bear!"),
        inScene(KX, ground - tall() * 1.05),
        C.goldL,
      );
    } else if (e.e === "bomb") {
      const p = cellAt(e.at);
      if (e.how === "wet") {
        play("sizzle");
        burst(p.x, p.y, 14, ["#dfe6f2", "#9fb4cc"], 90, -60, 5, 0.9);
        say(t("Pffft."), { x: p.x, y: p.y - bd.c * 0.6 }, "#d8f1ff");
      } else {
        play("boom");
        flare = 1;
        const q = e.how === "wall" ? inScene(DOOR, ground - 40 * kk) : p;
        shake = 1.6;
        burst(q.x, q.y, 34, ["#ff7a1c", "#ffe27a", "#6d6880", "#fff"], 330, 380, 5, 0.9, 2);
        say(t("BOOM!"), { x: q.x, y: q.y - 20 }, "#ffd9a0");
      }
    } else if (e.e === "stir") {
      const n = level.dragon!;
      play(e.n >= n ? "roar" : "stir");
      if (e.n >= n) flare = 1;
      say(
        t(e.n >= n ? "ROAR!" : e.n === n - 1 ? "Hrrm?!" : "Hm?"),
        inScene(dragonX() - 10, ground - 66 * dragonK()),
        "#b9ffe9",
      );
      if (mode === "play" && e.n < n)
        tip(
          t(e.n === n - 1 ? "Once more, and the dragon is awake." : "Nobody needed that colour. The dragon heard it."),
          4,
        );
    } else if (e.e === "pop" && level.still && e.wave > 0) {
      /* what falls together by itself does nothing here, and must not look as if it did */
      for (const i of e.cells) {
        const p = cellAt(i);
        burst(p.x, p.y, 3, ["#cfc4e6", "#8d7fb0"], 80, 300, 2.6, 0.35);
      }
      hiss(0.05, 0.1, 900, 2, 600);
    } else if (e.e === "pop") {
      const bad =
          (e.c === "red" && game.danger.fire !== undefined && !(level.still && fireHelps())) ||
          (e.c === "blue" && game.danger.water !== undefined),
        cures = DANGERS.some((d) => CURE[d] === e.c && game.danger[d] !== undefined),
        colour = (q?: Goal | null) => q?.c === e.c && !q.melt && !q.drop && !q.blow,
        goal =
          colour(game.goal) ||
          (game.step > 0 && game.left === (game.goal?.n ?? 0) && colour(level.goals[game.step - 1]));
      if (goal && level.chain && e.c === "yellow") say(t("Clank!"), inScene(DOOR, ground - 60 * kk), "#d7d2e6");
      e.cells.forEach((i, n) => {
        const p = cellAt(i);
        burst(p.x, p.y, 5, [PIECE[e.c].fill, PIECE[e.c].light, "#fff"], 130, 300, 3.2, 0.4);
        if (cures || goal || bad)
          flying.push({
            c: e.c,
            a: p,
            b: target(e.c, goal && !(cures && n % 2)),
            t: -n * 0.05,
            bad: bad && e.c === "red",
          });
      });
      play(cures || goal || bad ? e.c : "dud");
      if (e.c === "blue" && game.danger.fire !== undefined) play("sizzle");
      if (e.c === "red" && game.danger.fire !== undefined) {
        flare = 1;
        reds += e.power;
        play("flare");
        say(t("Hotter!"), target("red", false), "#ff8a5c");
      }
      if (e.c === "blue" && game.danger.water !== undefined) blues += e.power;
      if (e.wave > 0) tone(midi(76 + e.wave * 3), 0.15, "sine", 0.14);
    } else if (e.e === "burst") {
      const p = cellAt(e.at);
      play("burst");
      shake = Math.max(shake, 0.6);
      burst(p.x, p.y, 20, [PIECE[e.c].fill, C.wood, "#fff"], 260, 420, 4.5, 0.6, 2);
    } else if (e.e === "jester") {
      const p = cellAt(e.at);
      play("jester");
      burst(p.x, p.y, 26, ["#f4472f", "#2f9dff", "#4cc04a", C.gold, "#a65cf0"], 280, 300, 4, 0.8, 2);
    } else if (e.e === "made") {
      const p = cellAt(e.at);
      play("made");
      if (mode === "play" && !save.known.includes(e.kind))
        tip(
          t(
            e.kind === "jester"
              ? "The jester! Swap him with a colour you need."
              : "A barrel! Tap it when you need its colour.",
          ),
          5,
        );
      burst(p.x, p.y, 12, [C.gold, "#fff"], 140, 60, 3.4, 0.5, 1);
    } else if (e.e === "crack" || e.e === "iced" || e.e === "stone") {
      const p = cellAt(e.at);
      play(e.e);
      burst(
        p.x,
        p.y,
        10,
        e.e === "stone" || (e.e === "crack" && e.what === "stone") ? ["#8d879c", "#b9b4c6"] : ["#fff", C.ice],
        130,
        420,
        3.6,
        0.5,
        2,
      );
    } else if (e.e === "out") {
      const p = inScene(e.d === "fire" ? 60 : KX, ground - 60 * kk);
      say(
        t(
          e.d === "fire"
            ? "Fire is out!"
            : e.d === "water"
              ? "Dry feet!"
              : e.d === "frost"
                ? "Warm again!"
                : "All the way up!",
        ),
        p,
        "#fff",
      );
    } else if (e.e === "goal") {
      play("goal");
      const { c, melt, drop, blow } = level.goals[e.step - 1];
      if (!blow)
        say(
          t(drop ? "That's all of it!" : melt ? "The key is free!" : GOALWORD[c]),
          inScene(DOOR, ground - 74 * kk),
          C.goldL,
        );
    } else if (e.e === "end") {
      endT = 0;
      if (!e.won) $("tip").textContent = "";
      play(e.won ? "win" : "lose");
      shake = e.won ? 0 : 1.2;
      if (e.won)
        for (let i = 0; i < 4; i++) {
          const p = inScene(60 + i * 90, V * 0.35);
          burst(p.x, p.y, 16, [C.gold, "#ff4f9a", "#6fd0ff", "#fff", "#7be04b"], 260, 380, 4, 1.3, 2);
        }
    }
  }
};
/** What is past the half now, and what to call out when that changes. */
const TURNS: Record<string, { calls: string[]; d: Danger }> = {
  drown: { calls: ["Psssh!"], d: "fire" },
  warm: { calls: ["Ah, warm!", "Brrr!"], d: "frost" },
  chill: { calls: ["The leak is frozen!", "It leaks again!"], d: "water" },
};
const ties = (): Record<string, boolean | undefined> => ({
  drown: has("drown") ? past("water") : undefined,
  warm: has("warm") ? past("fire") : undefined,
  chill: has("chill") ? past("frost") : undefined,
});
let tied: Record<string, boolean | undefined> = {};
/** The dragon and the block of ice fit between him and the door or the fire, also where he is drawn large. */
const dragonK = () => Math.min(kk * 0.92, 1.35),
  dragonX = () => KX + 21 * kk + 38 * dragonK(),
  iceK = () => Math.min(kk * 0.85, 1.4),
  iceX = () => KX - 30 * kk - 3 - 18 * iceK();
const tip = (what: string, sec = 4) => {
  $("tip").textContent = what;
  tipT = sec;
};

/* ---------- the rescue scene ---------- */
const flakes = Array.from({ length: 26 }, (_, i) => [spot(i, 3), spot(i, 8), 0.5 + spot(i, 5)]);
/** The next of his things to come down: the lowest one on the board. */
const nextThing = () => {
  let low = -1;
  if (game.goal?.drop)
    game.cells.forEach((p, i) => {
      if (p.kind === "thing") low = i;
    });
  return low < 0 ? -1 : (game.cells[low].look ?? 0);
};
/** Does the roof still wait for the bang of the wall? */
const wallAhead = () => level.goals.some((q, i) => q.blow && i >= game.step);
const scene = (dt: number) => {
  const g = pen.g,
    time = pen.time,
    o = game.outcome,
    d = (k: Danger) => shown[k] ?? 0,
    on = (k: Danger) => game.danger[k] !== undefined,
    h = tall(),
    lost = o && !o.won ? o.cause! : null,
    won = !!o?.won;
  for (const k of DANGERS)
    if (on(k)) {
      const to = won
        ? Math.min(game.danger[k]!, 0.5)
        : lost === k && k === "roof"
          ? 1 + (h * 0.62) / Math.max(30, ground - h - 18)
          : game.danger[k]!;
      shown[k] = shown[k]! + (to - shown[k]!) * Math.min(1, dt * (k === "roof" ? 11 : 5));
    }
  flare = Math.max(0, flare - dt * 1.6);
  if (o) endT += dt;
  const sx = still ? 0 : (Math.random() - 0.5) * shake * 9,
    sy = still ? 0 : (Math.random() - 0.5) * shake * 9;
  g.save();
  rr(sc.x, sc.y, sc.w, sc.h, 16);
  g.clip();
  g.translate(sc.x + sx, sc.y + sy);
  g.scale(S, S);
  /* the door, and behind it the light */
  const dw = 40 * kk,
    dh = 84 * kk,
    dx = clamp(DOOR, 0, 396 - dw / 2 - 4),
    dy = ground - dh;
  doorShut = won ? Math.max(0, doorShut - dt * 3) : 1;
  rr(dx - dw / 2 - 5, dy - 5, dw + 10, dh + 6, 14);
  paint("#c7a469", 2.5);
  rr(dx - dw / 2, dy, dw, dh + 1, 10);
  paint("#fff3b8", 2.5);
  if (doorShut > 0) {
    g.save();
    g.translate(dx - dw / 2, 0);
    g.scale(doorShut, 1);
    rr(0, dy, dw, dh, 10);
    paint("#9a5f2e", 2.5);
    g.strokeStyle = "#6b3d1a";
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 1; i < 4; i++) {
      g.moveTo((dw * i) / 4, dy + 5);
      g.lineTo((dw * i) / 4, ground - 2);
    }
    g.stroke();
    g.fillStyle = "#6a6480";
    for (const y of [0.2, 0.75]) g.fillRect(2, dy + dh * y, dw - 4, 5);
    g.restore();
  }
  /* the gap in the floor, bridged block by block */
  const gapAt = level.goals.findIndex((q) => q.c === "green");
  if (gapAt >= 0) {
    const part = game.step > gapAt ? 1 : game.step === gapAt ? 1 - game.left / level.goals[gapAt].n : 0;
    g.fillStyle = "#1d1030";
    g.fillRect(GAP[0], ground - 2, GAP[1] - GAP[0], 40);
    const n = 5,
      bw = (GAP[1] - GAP[0]) / n;
    for (let i = 0; i < n; i++)
      if (part >= (i + 1) / n - 0.001) {
        rr(GAP[0] + i * bw, ground - 1, bw, 13, 2);
        paint(PIECE.green.fill, 1.8);
      }
  }
  /* what holds the door shut now */
  const now = won ? null : game.goal,
    bump = 1 + Math.max(0, Math.sin(time * 4)) * 0.03;
  if (now) {
    const part = 1 - game.left / now.n;
    if (now.blow) {
      /* bricked up, with a crack where a bomb would do it */
      g.save();
      rr(dx - dw / 2 - 7, dy - 7, dw + 14, dh + 8, 6);
      g.clip();
      wall(g, dx - dw / 2 - 8, dy - 8, dw + 16, dh + 10, ["#c4604a", "#7d3427", "#d97f68"], kk * 0.5);
      g.restore();
      rr(dx - dw / 2 - 7, dy - 7, dw + 14, dh + 8, 6);
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.stroke();
      piece(dx, dy + dh * 0.5, 0.62 * kk * bump, null, "bomb");
    } else if (now.drop) {
      /* nothing holds the door: he does not want to go yet */
      oval(dx + dw * 0.32, dy + dh * 0.55, 3 * kk, 3 * kk, C.gold);
    } else if (now.c === "yellow" || now.melt) {
      for (const s of [-1, 1])
        for (const [w, c] of [
          [7, C.ink],
          [3.5, C.steelD],
        ] as [number, string][]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.setLineDash([8, 5]);
          g.beginPath();
          g.moveTo(dx - (s * dw) / 2, dy + dh * 0.18);
          g.lineTo(dx + (s * dw) / 2, dy + dh * 0.78);
          g.stroke();
        }
      g.setLineDash([]);
      if (now.big) {
        rr(dx - dw / 2 - 7, dy + dh * 0.44, dw + 14, dh * 0.2, 4);
        paint(C.steelD, 2.5);
      }
      if (level.chain) {
        const top = roofY(d("roof"));
        for (const [w, c] of [
          [7, C.ink],
          [3.5, C.steelD],
        ] as [number, string][]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.setLineDash([7, 5]);
          g.beginPath();
          g.moveTo(dx, Math.min(top, dy));
          g.lineTo(dx, dy + dh * 0.42);
          g.stroke();
        }
        g.setLineDash([]);
      }
      padlock(dx, dy + dh * 0.46, (now.big ? 1.75 : 1.1) * kk * bump, part > 0.6 && !now.melt ? (part - 0.6) * 1.4 : 0);
    } else if (now.c === "blue")
      flames(
        [0, 1, 2, 3, 4].map((i) => ({
          x: dx - dw / 2 + (i + 0.5) * (dw / 5),
          y: ground,
          h: (0.95 - part * 0.55) * dh * (0.7 + spot(i, 4) * 0.4),
          seed: i,
        })),
      );
    else if (now.c === "red") {
      g.globalAlpha = 0.9 - part * 0.35;
      rr(dx - dw / 2 - 7, dy - 6 + part * dh * 0.5, dw + 14, dh * (1 - part * 0.5) + 8, 9);
      paint(C.ice, 2.5);
      g.globalAlpha = 1;
      g.strokeStyle = "#fff";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(dx - dw * 0.3, ground - dh * 0.25);
      g.lineTo(dx + dw * 0.1, ground - dh * 0.5 + part * 8);
      g.stroke();
    } else if (now.c === "purple") {
      const up = part * dh * 0.55;
      g.save();
      g.beginPath();
      g.rect(dx - dw, dy - 8, dw * 2, dh + 9);
      g.clip();
      for (const [w, c] of [
        [8, C.ink],
        [4, C.steelD],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        for (let i = 0; i < 4; i++) {
          const x = dx - dw / 2 + (dw * (i + 0.5)) / 4;
          g.moveTo(x, dy - 8);
          g.lineTo(x, ground - 4 - up);
        }
        for (let y = 0; y < 4; y++) {
          const q = ground - 14 - up - y * dh * 0.25;
          g.moveTo(dx - dw / 2 - 4, q);
          g.lineTo(dx + dw / 2 + 4, q);
        }
        g.stroke();
      }
      g.restore();
    }
  }
  /* the leak: plugged for a while, or frozen */
  const wy = waterY(d("water")),
    icy = has("chill") && past("frost"),
    dry = game.plugged > 0 || !!game.away.water;
  if (on("water")) {
    const py = V * 0.42;
    if (!dry && !icy && !won) {
      const sway = Math.sin(time * 9) * 2;
      g.fillStyle = "rgba(90,190,255,.9)";
      g.beginPath();
      g.moveTo(26, py - 9);
      g.quadraticCurveTo(62 + sway, py - 4, 66 + sway, Math.min(wy + 6, ground));
      g.lineTo(46 + sway, Math.min(wy + 6, ground));
      g.quadraticCurveTo(46, py + 10, 26, py + 9);
      g.fill();
    }
    rr(-6, py - 13, 32, 26, 4);
    paint("#7d8aa8", 2.5);
    rr(20, py - 17, 10, 34, 3);
    paint(C.steelD, 2.5);
    if (icy) {
      poly([
        [28, py - 15],
        [44, py - 9],
        [42, py + 4],
        [39, py + 30],
        [35, py + 12],
        [31, py + 22],
        [27, py + 14],
      ]);
      paint(C.ice, 2.2);
      g.fillStyle = "#fff";
      g.fillRect(32, py - 8, 3, 12);
    } else if (dry) {
      at(33, py, 0.75, () => piece(0, 0, 1, "green"));
      const t = (time * 1.2) % 1;
      drop(38, py + 18 + t * 40, 1.2);
    }
  }
  if (on("fire")) {
    const v = d("fire"),
      front = fireX(v),
      size = (26 + v * 58 + flare * 26) * kk * 0.8,
      fy = fireY();
    if (v > 0.01) {
      const gl = g.createRadialGradient(front * 0.6, fy, 5, front * 0.6, fy, 150);
      gl.addColorStop(0, `rgba(255,150,30,${0.35 + v * 0.3})`);
      gl.addColorStop(1, "rgba(255,150,30,0)");
      g.fillStyle = gl;
      g.fillRect(-10, 0, 420, V);
    }
    const n = 3 + Math.floor(v * 6);
    if (fy < ground - 3 && !has("drown"))
      for (let x = -14; x < Math.max(60, front); x += 46) {
        rr(x, fy - 1, 44, 9, 3);
        paint(C.wood);
      }
    if (v > 0.01)
      flames(
        Array.from({ length: n }, (_, i) => ({
          x: (front * (i + 0.3)) / n,
          y: fy + 1,
          h: size * (0.65 + 0.35 * (i / n) + spot(i, 1) * 0.25),
          seed: i,
        })),
      );
    if (v <= 0.01) {
      g.fillStyle = "#3a2a35";
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.ellipse(14 + i * 13, fy, 9, 4, 0, 0, TAU);
        g.fill();
      }
      if (Math.random() < dt * 5) {
        const p = inScene(20 + Math.random() * 40, fy - 6);
        bits.push({
          x: p.x,
          y: p.y,
          vx: 6,
          vy: -36,
          g: -10,
          r: 7,
          c: "rgba(200,190,215,.5)",
          t: 0,
          life: 1.3,
          shape: 0,
        });
      }
    }
  }
  /* the key in its block of ice, until the fire has thawed it */
  const iced = level.goals.findIndex((q) => q.melt);
  if (iced >= game.step && !won) {
    const part = game.step === iced ? 1 - game.left / level.goals[iced].n : 0;
    const ix = iceX(),
      ik = iceK();
    iceKey(ix, ground, ik, part);
    if (game.step === iced && past("fire")) {
      const t = (time * 1.4) % 1;
      drop(ix - 12 * ik, ground - 20 * ik + t * 18 * ik, 1.1 * ik);
      drop(ix + 10 * ik, ground - 26 * ik + ((t + 0.5) % 1) * 24 * ik, 1.1 * ik);
    }
  }
  /* he is glad about the fire: warm air goes over to him */
  if (has("warm") && past("fire") && !o) {
    g.strokeStyle = "rgba(255,196,92,.85)";
    g.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) {
      const x = fireX(d("fire")) + 10 + ((i * 18 + time * 22) % 54),
        y = ground - (22 + i * 17) * kk;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 5, y - 6, x + 10, y);
      g.quadraticCurveTo(x + 15, y + 6, x + 20, y);
      g.stroke();
    }
  }
  if (level.dragon) {
    const awake = lost === "dragon";
    if (awake)
      flames(
        [0, 1, 2, 3].map((i) => ({
          x: KX - 26 * kk + i * 17 * kk,
          y: ground,
          h: (46 + spot(i, 6) * 22) * kk,
          seed: i,
        })),
      );
    dragon(
      dragonX(),
      on("water") ? Math.min(ground, wy + 12) : ground,
      dragonK(),
      awake ? 3 : Math.min(2, game.stirred + 2 - Math.min(2, level.dragon - 1)),
    );
  }
  /* the king */
  const tubbed = has("tub"),
    calm = level.still && fireHelps(),
    top = Math.max(
      tubbed ? d("water") + d("roof") : 0,
      ...DANGERS.map((k) => (on(k) ? (k === "fire" && calm ? Math.max(0, d(k) - 0.2) : d(k)) : 0)),
    ),
    away = won ? clamp((endT - 0.45) / 1.1, 0, 1) : 0,
    out1 = away >= 1;
  let mood: Mood = won ? "happy" : top > 0.45 ? "scared" : "",
    kx = KX + (dx - KX) * away,
    ky = tubbed ? Math.min(ground, wy) + (ground - Math.min(ground, wy)) * Math.min(1, away * 2) : ground;
  if (on("roof") && lost === "roof" && !tubbed) {
    g.save();
    g.translate(kx, ground);
    g.scale(1.5, 0.24);
    king(0, 0, kk, { mood: "ko", bare: true });
    g.restore();
  } else if (lost === "water" && !tubbed) {
    ky = waterY(shown.water!) + h * 0.42 + Math.sin(time * 2) * 4;
    king(kx, ky, kk, { mood: "ko", tilt: 1.35 + Math.sin(time * 1.6) * 0.08, bare: true });
    crown(kx + 58, waterY(shown.water!) - 2 + Math.sin(time * 2.4) * 3, kk * 0.9);
  } else if (!out1)
    king(kx, ky, kk * (1 - away * 0.12), {
      mood: lost ? (lost === "fire" || lost === "dragon" ? "scared" : "ko") : mood,
      walk: away > 0,
      look: !won && on("fire") && d("fire") > 0.4 ? -1 : 0,
      soot: lost === "fire" || lost === "dragon" || lost === "bomb",
      bare: !!level.things?.some((q) => q.kind === "thing" && !q.look) && !got.includes(0),
      cold: d("frost"),
      shake: lost || still ? 0 : on("frost") && d("frost") > 0.5 ? 0.9 : 0,
    });
  /* what he has back lies beside him, and he thinks of the next thing */
  if (level.things && !out1 && lost !== "roof") {
    [...new Set(got.filter((q) => q))].forEach((q, i) =>
      thing(kx + (won ? -1 : 1) * (27 + i * 24) * kk * 0.9, ground - 12 * kk * 0.8, 0.8 * kk, q),
    );
    const next = nextThing();
    if (next >= 0 && !o) {
      const bx = kx + 50 * kk,
        by = Math.max(24 * kk, ground - h * 0.98);
      for (const [q, w, z] of [
        [23, 0.72, 2.2],
        [31, 0.84, 3.4],
      ])
        oval(kx + q * kk, ground - h * w, z * kk, z * kk, "#fff");
      oval(bx, by, 19 * kk, 17 * kk, "#fff");
      thing(bx, by, 0.72 * kk, next);
    }
  }
  if (tubbed && away < 0.1 && !out1) tub(kx, ky + 3, kk);
  if ((lost === "fire" || lost === "dragon" || lost === "bomb") && Math.random() < dt * 14) {
    const p = inScene(kx + (Math.random() - 0.5) * 30, ground - h);
    bits.push({ x: p.x, y: p.y, vx: 0, vy: -50, g: -20, r: 9, c: "rgba(70,60,80,.55)", t: 0, life: 1.2, shape: 0 });
  }
  if (mood === "scared" && !o)
    for (const s of [-1, 1]) {
      const t = (time * 1.6 + s * 0.25 + 1) % 1;
      g.globalAlpha = 1 - t;
      drop(kx + s * (20 + t * 12) * kk, ground - h * (0.78 + Math.sin(t * 3) * 0.12), 1.1 * kk);
      g.globalAlpha = 1;
    }
  /* ice climbs up around him, snow blows in */
  if (on("frost") && !out1) {
    const v = d("frost"),
      ih = v * (h + 6),
      iw = 27 * kk;
    if (v > 0.03 && !won) {
      g.fillStyle = `rgba(185,236,255,${0.42 + v * 0.16})`;
      const jag: number[][] = [[kx - iw - 4, ky]];
      for (let i = 0; i <= 6; i++)
        jag.push([kx - iw + (iw * 2 * i) / 6, ky - ih + (i % 2 ? 7 : -3) * Math.min(1, v * 3)]);
      jag.push([kx + iw + 4, ky]);
      poly(jag);
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 2.5;
      g.stroke();
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(kx - iw * 0.7, ky - ih * 0.3);
      g.lineTo(kx - iw * 0.4, ky - ih * 0.62);
      g.stroke();
    }
    g.strokeStyle = "rgba(255,255,255,.9)";
    g.fillStyle = "#fff";
    for (const [a, b, r] of flakes.slice(0, 8 + Math.floor(v * 18))) {
      const t = still ? a : (a + time * 0.12 * r) % 1;
      g.beginPath();
      g.arc(((b + time * 0.05 + t * 0.4) % 1) * 400, t * ground, 1.6 + r * 1.6, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#e9faff";
    for (let x = 0; x < 400; x += 22) {
      const l = (6 + spot(x, 2) * 26) * v;
      poly([
        [x, 0],
        [x + 14, 0],
        [x + 7, l],
      ]);
      g.fill();
    }
    g.fillStyle = `rgba(160,220,255,${v * 0.22})`;
    g.fillRect(0, 0, 400, V);
  }
  if (on("water") && d("water") > 0.005) {
    const wave = (off: number, a: number) => {
      g.beginPath();
      g.moveTo(0, V);
      for (let x = 0; x <= 400; x += 10) g.lineTo(x, wy + Math.sin(x * 0.045 + time * 2.4 + off) * a);
      g.lineTo(400, V);
      g.closePath();
    };
    wave(0, 3);
    g.fillStyle = "rgba(30,140,240,.55)";
    g.fill();
    wave(1.4, 3);
    g.strokeStyle = "rgba(210,242,255,.95)";
    g.lineWidth = 3;
    g.stroke();
    if (lost === "water")
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.6 + i / 4) % 1;
        oval(
          kx + 24 + Math.sin(i * 9 + time) * 6,
          ground - t * (ground - wy),
          3 + i,
          3 + i,
          "rgba(220,246,255,.7)",
          false,
        );
      }
  }
  if (on("roof")) {
    const ry = roofY(d("roof")),
      warn = !o && !still && !level.still && game.thudIn < 0.8 * HZ ? Math.sin(time * 60) * 1.5 : 0;
    const sz = 15 * kk * 0.8;
    wall(g, -10, -20, 420, ry + 20 + warn, ["#7c7690", "#4f4960", "#958fa8"], 1);
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-10, ry + warn);
    g.lineTo(410, ry + warn);
    g.stroke();
    spikes(ry + warn, -4, 404, sz);
    for (const x of [70, 300])
      for (const [w, c] of [
        [7, C.ink],
        [3.5, C.steelD],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.setLineDash([7, 5]);
        g.beginPath();
        g.moveTo(x, -20);
        g.lineTo(x, ry - 4);
        g.stroke();
      }
    g.setLineDash([]);
    if (lost === "roof" && !tubbed) crown(kx + 34 * kk, ground - 4, kk * 0.9);
  }
  /* the further away from the fire, the darker */
  if (has("dark") && !won) {
    const v = clamp(d("fire") / 0.6, 0, 1),
      gl = g.createLinearGradient(0, 0, 400, 0);
    gl.addColorStop(0, `rgba(14,6,32,${0.25 * (1 - v)})`);
    gl.addColorStop(1, `rgba(14,6,32,${0.35 + 0.42 * (1 - v)})`);
    g.fillStyle = gl;
    g.fillRect(0, 0, 400, V);
  }
  /* red edges when it gets close */
  const near = o ? 0 : clamp((top - 0.6) / 0.4, 0, 1);
  if (near > 0) {
    g.strokeStyle = `rgba(255,40,50,${near * (0.55 + (still ? 0 : Math.sin(time * 9) * 0.35))})`;
    g.lineWidth = 16;
    rr(0, 0, 400, V, 18);
    g.stroke();
  }
  g.restore();
  rr(sc.x, sc.y, sc.w, sc.h, 16);
  g.strokeStyle = C.ink;
  g.lineWidth = 4;
  g.stroke();
};
/** Below the scene: how far each danger is and which piece stops it, and at the end what is left to do. */
const needs = () => {
  if (level.still) {
    plan();
    return;
  }
  const g = pen.g,
    ks = DANGERS.filter((k) => game.danger[k] !== undefined),
    small = strip.w / (ks.length + 1) < 74,
    n = Math.min(level.goals.length - game.step, small ? 2 : 9),
    goalW = Math.min(strip.w * 0.46, 82 + Math.max(0, n - 1) * (small ? 13 : 20)),
    w = (strip.w - goalW - ks.length * 6) / ks.length,
    y = strip.y,
    h = strip.h,
    BAR: Record<Danger, string> = { fire: "#ff7a1c", water: "#2aa5f7", frost: "#9fe6ff", roof: "#b9b4c6" };
  ks.forEach((k, i) => {
    const x = strip.x + i * (w + 6),
      v = shown[k]!,
      hot = v > 0.6 && !game.outcome;
    rr(x, y, w, h, 11);
    g.fillStyle = hot && (still || Math.sin(pen.time * 10) > 0) ? "#d3122f" : "#2a1845";
    g.fill();
    piece(x + 17, y + h / 2, 0.66, CURE[k]);
    const bx = x + 34,
      bw = w - 42;
    rr(bx, y + h / 2 - 7, bw, 14, 7);
    g.fillStyle = "#120a22";
    g.fill();
    if (v > 0.01) {
      g.save();
      rr(bx, y + h / 2 - 7, bw, 14, 7);
      g.clip();
      g.fillStyle = hot ? "#ff4a4a" : BAR[k];
      g.fillRect(bx, y, bw * v, h);
      g.restore();
    }
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = 1.5;
    rr(bx, y + h / 2 - 7, bw, 14, 7);
    g.stroke();
  });
  const gx = strip.x + strip.w - goalW;
  rr(gx, y, goalW, h, 11);
  g.fillStyle = "#fff6df";
  g.fill();
  if (!game.goal) {
    figure(t("Run!"), gx + goalW / 2, y + h / 2 + 8, 20, C.gold);
    return;
  }
  piece(gx + 19, y + h / 2, 0.76, game.goal.c);
  g.fillStyle = C.ink;
  g.font = `400 21px "Luckiest Guy","Arial Black",sans-serif`;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillText(figures(Math.max(0, Math.ceil(game.left))), gx + 38, y + h / 2 + 8);
  level.goals.slice(game.step + 1, game.step + n).forEach((q, i) => {
    g.globalAlpha = 0.75;
    piece(gx + 80 + i * (small ? 13 : 20), y + h / 2, 0.4, q.c);
    g.globalAlpha = 1;
  });
};
const BAR: Record<Danger, string> = { fire: "#ff7a1c", water: "#2aa5f7", frost: "#9fe6ff", roof: "#b9b4c6" };
/** The same for the levels without a clock, in two rows: the bars also show what the next move brings, and the half if it matters. */
const plan = () => {
  const g = pen.g,
    x0 = strip.x,
    h = (strip.h - 5) / 2,
    list: Danger[][] = has("tub")
      ? [["water", "roof"], ...DANGERS.filter((k) => k !== "water" && k !== "roof").map((k) => [k])]
      : DANGERS.map((k) => [k]),
    all = list.filter((q) => q.every((k) => game.danger[k] !== undefined)),
    parts = all.reduce((a, q) => a + (q.length > 1 ? 1.7 : 1), 0),
    unit = (strip.w - (all.length - 1) * 6) / parts;
  if (game.phase === "idle" && !game.outcome) foresee();
  let x = x0;
  const y = strip.y,
    blink = still || Math.sin(pen.time * 10) > 0;
  for (const q of all) {
    const w = unit * (q.length > 1 ? 1.7 : 1),
      two = q.length > 1,
      v = q.map((k) => shown[k]!),
      helps = q[0] === "fire" && fireHelps(),
      sum = v[0] + (v[1] ?? 0),
      hot = sum > (helps ? 0.8 : 0.65) && !game.outcome;
    rr(x, y, w, h, 11);
    g.fillStyle = hot && blink ? "#d3122f" : "#2a1845";
    g.fill();
    const cured = (k: Danger) => level.colours.includes(CURE[k]);
    const sign = (k: Danger, px: number) => {
      g.globalAlpha = cured(k) ? 1 : 0.3;
      piece(px, y + h / 2, 0.62, CURE[k]);
      g.globalAlpha = 1;
      if (!cured(k)) {
        g.strokeStyle = "#ff8f8f";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(px - 10, y + h / 2 + 10);
        g.lineTo(px + 10, y + h / 2 - 10);
        g.stroke();
      }
    };
    sign(q[0], x + 16);
    if (two) sign(q[1], x + w - 16);
    const bx = x + 32,
      bw = w - (two ? 64 : 40),
      by = y + h / 2 - 8;
    g.save();
    rr(bx, by, bw, 16, 8);
    g.fillStyle = "#120a22";
    g.fill();
    g.clip();
    q.forEach((k, i) => {
      const a = v[i],
        more = game.outcome ? 0 : (coming[k] ?? 0),
        fill = (from: number, to: number, c: string) => {
          g.fillStyle = c;
          g.fillRect(i ? bx + bw * (1 - to) : bx + bw * from, by, bw * (to - from), 16);
        };
      fill(0, a, BAR[k]);
      if (more > 0) {
        fill(a, Math.min(1, a + more), BAR[k]);
        g.globalAlpha = 0.62;
        fill(a, Math.min(1, a + more), "#fff");
        g.globalAlpha = 1;
      } else if (more < 0) {
        g.globalAlpha = 0.6;
        fill(Math.max(0, a + more), a, "#120a22");
        g.globalAlpha = 1;
      }
    });
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = 1.5;
    rr(bx, by, bw, 16, 8);
    g.stroke();
    /* the half, where one danger starts to work on another */
    const marks =
      (q[0] === "fire" && (has("warm") || level.goals.some((p, i) => p.melt && i >= game.step))) ||
      (q[0] === "water" && (has("drown") || has("wet"))) ||
      (q[0] === "roof" && wallAhead()) ||
      (q[0] === "frost" && has("chill"));
    if (marks) {
      const mx = bx + bw * HALF;
      g.strokeStyle = C.ink;
      g.lineWidth = 6;
      for (const [w1, c] of [
        [6, C.ink],
        [2.6, past(q[0]) ? C.gold : "#fff"],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w1;
        g.beginPath();
        g.moveTo(mx, by - 4);
        g.lineTo(mx, by + 20);
        g.stroke();
      }
    }
    x += w + 6;
  }
  /* the way out, step by step, and how the dragon sleeps */
  const y2 = y + h + 5,
    eyes = level.dragon ? 30 + level.dragon * 22 : 0,
    gw = strip.w - (eyes ? eyes + 6 : 0);
  rr(x0, y2, gw, h, 11);
  g.fillStyle = "#fff6df";
  g.fill();
  if (!game.goal) figure(t("Run!"), x0 + gw / 2, y2 + h / 2 + 8, 20, C.gold);
  else {
    let gx = x0 + 19;
    level.goals.slice(game.step).forEach((q, i) => {
      g.globalAlpha = i ? 0.6 : 1;
      if (i) {
        poly([
          [gx - 8, y2 + h / 2 - 6],
          [gx, y2 + h / 2],
          [gx - 8, y2 + h / 2 + 6],
        ]);
        g.fillStyle = C.ink;
        g.fill();
        gx += 16;
      }
      if (q.melt) iceKey(gx, y2 + h / 2 + 13, 0.6);
      else if (q.drop) piece(gx, y2 + h / 2, i ? 0.52 : 0.7, null, "thing", false, 0, i ? 0 : Math.max(0, nextThing()));
      else if (q.blow) piece(gx, y2 + h / 2, i ? 0.52 : 0.7, null, "bomb");
      else piece(gx, y2 + h / 2, i ? 0.55 : 0.74, q.c);
      g.fillStyle = C.ink;
      g.font = `400 ${i ? 17 : 21}px "Luckiest Guy","Arial Black",sans-serif`;
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      const more = figures(Math.max(0, Math.ceil(i ? q.n : game.left)));
      g.fillText(more, gx + 18, y2 + h / 2 + (i ? 6 : 8));
      gx += 18 + g.measureText(more).width;
      if (q.big) {
        g.font = `800 15px "Baloo 2",system-ui,sans-serif`;
        g.fillText(t("4 or more at once"), gx + 12, y2 + h / 2 + 5);
      }
      gx += 20;
      g.globalAlpha = 1;
    });
  }
  if (eyes) {
    const ex = x0 + gw + 6;
    rr(ex, y2, eyes, h, 11);
    g.fillStyle = game.stirred >= level.dragon! - 1 && blink ? "#d3122f" : "#27a596";
    g.fill();
    for (let i = 0; i < level.dragon!; i++) eye(ex + 26 + i * 22, y2 + h / 2, 1, i < game.stirred);
  }
};
const bounce = (k: number) => (k < 0.72 ? (k / 0.72) ** 2 : 1 - Math.sin(((k - 0.72) / 0.28) * Math.PI) * 0.045);
/** Columns of the board that the fire lights up. */
let seen = W;
const board = () => {
  const g = pen.g,
    ph: Phase = game.phase,
    k = game.k,
    c = bd.c,
    u = c / 46,
    [a, b] = game.pair,
    lift = down && mode === "play" ? down.i : -1;
  g.save();
  g.beginPath();
  g.rect(bd.x - 4, bd.y - 4, c * W + 8, c * H + 8);
  g.clip();
  const notGreen: { x: number; y: number }[] = [];
  /* the way down for everything that falls out at the bottom */
  if (level.things && ph === "idle" && !game.outcome) {
    const beat = still ? 0.5 : 0.5 + Math.sin(pen.time * 4) * 0.5;
    game.cells.forEach((p, i) => {
      if (!falls(p)) return;
      const x = bd.x + (i % W) * c,
        y = bd.y + (Math.floor(i / W) + 1) * c,
        good =
          p.kind === "thing" ||
          game.fuse === "wet" ||
          (game.fuse === "wall" && (game.danger.roof ?? 0) + (coming.roof ?? 0) < HALF),
        /* down to the next thing below it, or all the way */
        under = game.cells.findIndex((q, j) => j > i && (j - i) % W === 0 && falls(q)),
        end = bd.y + (under < 0 ? H : Math.floor(under / W)) * c;
      if (p.kind === "thing" && !game.goal?.drop) return;
      g.fillStyle = good ? `rgba(255,214,92,${0.26 + beat * 0.1})` : `rgba(255,66,58,${0.26 + beat * 0.12})`;
      if (end > y) g.fillRect(x + 1, y, c - 2, end - y);
      if (under >= 0) return;
      g.fillStyle = good ? C.gold : "#ff4a3d";
      poly([
        [x + c * 0.22, end - 4],
        [x + c * 0.78, end - 4],
        [x + c * 0.5, end + 3],
      ]);
      g.fill();
      if (p.kind === "bomb" && game.fuse === "wet" && game.danger.water! - 5 * RELIEF < HALF)
        notGreen.push({ x: x + c * 0.74, y: end - c * 0.25 });
    });
  }
  /* no planning while the clock stands still */
  if (mode !== "pause" || level.still)
    game.cells.forEach((p, i) => {
      let { x, y } = cellAt(i),
        s = 1,
        turn = 0;
      if ((ph === "swap" || ph === "back") && (i === a || i === b)) {
        const q = cellAt(i === a ? b : a),
          e = k * k * (3 - 2 * k);
        x = q.x + (x - q.x) * e;
        y = q.y + (y - q.y) * e;
      }
      if (ph === "pop" && falls(p) && game.popping?.gone.has(i)) y += k * k * c * 1.1;
      else if (ph === "pop" && game.popping?.gone.has(i))
        s = k < 0.25 ? 1 + k * 0.7 : Math.max(0, 1.17 * (1 - (k - 0.25) / 0.75));
      if (ph === "fall" && p.drop) y -= p.drop * c * (1 - bounce(k));
      if (ph === "mix" || (ph === "nudge" && (i === a || i === b))) {
        s = 0.35 + 0.65 * Math.abs(Math.cos(k * Math.PI));
        turn = k * TAU;
      }
      if (i === picked || i === lift) {
        rr(bd.x + (i % W) * c + 2, bd.y + Math.floor(i / W) * c + 2, c - 4, c - 4, 9);
        g.fillStyle = "rgba(255,255,255,.28)";
        g.fill();
        if (i === picked) {
          g.strokeStyle = "#fff";
          g.lineWidth = 3;
          g.stroke();
        }
        s *= 1.08;
      }
      if (s > 0.02) piece(x, y, u * 0.94 * s, p.c, p.kind, p.ice, turn, p.look);
    });
  /* a match works first, and then things fall: after a green one the water may be too low for the bomb */
  for (const q of notGreen) {
    oval(q.x, q.y, c * 0.27, c * 0.27, C.ink);
    oval(q.x, q.y, c * 0.235, c * 0.235, "#fff");
    piece(q.x, q.y, u * 0.34, "green");
    g.strokeStyle = "#e0261c";
    g.lineWidth = c * 0.075;
    g.beginPath();
    g.moveTo(q.x - c * 0.16, q.y + c * 0.16);
    g.lineTo(q.x + c * 0.16, q.y - c * 0.16);
    g.stroke();
  }
  if (has("dark")) {
    seen += ((game.outcome ? W : game.lit) - seen) * 0.14;
    const x = bd.x + seen * c,
      gl = g.createLinearGradient(x - 6, 0, x + 6, 0);
    gl.addColorStop(0, "rgba(16,8,34,0)");
    gl.addColorStop(1, "#100822");
    g.fillStyle = gl;
    if (seen < W - 0.05) g.fillRect(x - 6, bd.y - 4, bd.x + W * c + 10 - x, c * H + 8);
  }
  g.restore();
  if (ring && ph === "idle" && mode !== "pause") {
    const z = 1 + Math.sin(pen.time * 8) * 1.5;
    g.strokeStyle = "#fff";
    g.lineWidth = 4;
    for (const i of new Set([ring.a, ring.b])) {
      rr(bd.x + (i % W) * c + 2 - z, bd.y + Math.floor(i / W) * c + 2 - z, c - 4 + z * 2, c - 4 + z * 2, 10);
      g.stroke();
    }
  }
};
let handAt: P = { x: 0, y: 0 },
  handPress = 0;
/** In the first level a hand shows the first match. */
let show1: Move | null = null;
const draw = (dt: number) => {
  pen.time += dt;
  const g = pen.g;
  if (!back) paintBack();
  shake = Math.max(0, shake - dt * 3.5);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(back!, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.lineCap = "round";
  if (dig) {
    g.save();
    if (!still) g.translate((Math.random() - 0.5) * shake * 7, (Math.random() - 0.5) * shake * 7);
    pit.draw(picked < 0 && down ? down.i : picked, ring);
    g.restore();
  } else {
    scene(dt);
    needs();
    board();
  }
  drawBits(dt);
  if (mode === "ad") hand(handAt.x, handAt.y, bd.c / 58, handPress);
  else if (show1 && mode === "play" && (dig ? pit.idle : game.phase === "idle") && !down) {
    const t = (pen.time * 0.8) % 1,
      p = cellAt(show1.a),
      q = cellAt(show1.b),
      e = clamp((t - 0.25) / 0.4, 0, 1);
    hand(p.x + (q.x - p.x) * e, p.y + (q.y - p.y) * e, bd.c / 58, t > 0.15 && t < 0.75 ? 1 : 0);
  }
};

const pit = below({
  play,
  burst,
  still,
  say: (w, p, c) => say(w, p, c),
  shake: (k) => {
    shake = Math.max(shake, k);
  },
});

/* ---------- screens ---------- */
type Icon = () => void;
const NEW: Record<string, [Icon, string]> = {
  blue: [() => piece(32, 32, 1.2, "blue"), "Match three blue drops to put out the fire."],
  yellow: [
    () => piece(32, 32, 1.2, "yellow"),
    "Match three yellow keys to open the lock. When it is open, he is free.",
  ],
  heat: [
    () => {
      flames([{ x: 44, y: 60, h: 40, seed: 1 }]);
      piece(24, 26, 0.95, "red");
    },
    "Red is heat. Match it near a fire and the fire grows.",
  ],
  barrel: [
    () => piece(32, 32, 1.25, "blue", "barrel"),
    "Four in a row do more, and leave a barrel. Tap it when you need it: it takes everything around it along, all as its own colour.",
  ],
  order: [
    () => {
      piece(18, 32, 0.75, "blue");
      poly([
        [29, 25],
        [37, 32],
        [29, 39],
      ]);
      paint("#fff");
      piece(49, 32, 0.7, "yellow");
    },
    "Some doors take more than a key. The sign at the bottom right shows what is next, and what comes after.",
  ],
  jester: [
    () => piece(32, 32, 1.3, null, "jester"),
    "Five in a row call the jester. Swap him with any piece, and every piece of that colour goes to work, twice as hard.",
  ],
  green: [() => piece(32, 32, 1.2, "green"), "Green blocks plug the leak for a few seconds, and the water goes down."],
  bridge: [
    () => {
      pen.g.fillStyle = "#1d1030";
      pen.g.fillRect(12, 38, 40, 26);
      piece(22, 42, 0.45, "green");
      piece(42, 42, 0.45, "green");
    },
    "There is a gap in front of the door. Green blocks build a bridge.",
  ],
  spill: [
    () => {
      piece(22, 24, 0.9, "blue");
      pen.g.fillStyle = C.water;
      pen.g.fillRect(0, 44, 64, 20);
    },
    "The water you throw on a fire stays in the room. With a leak, every blue match raises the flood a little.",
  ],
  red: [() => piece(32, 32, 1.2, "red"), "No fire here, only frost. Red warms him up."],
  thaw: [
    () => {
      rr(14, 10, 36, 48, 7);
      paint(C.ice, 2.5);
      piece(44, 44, 0.6, "red");
    },
    "This door is frozen shut. Red thaws it before the key will turn.",
  ],
  ice: [
    () => piece(32, 32, 1.2, "yellow", "plain", true),
    "When he is more than half frozen, the board freezes too. A frozen piece can't be moved. Match it, or match next to it, to free it.",
  ],
  purple: [() => piece(32, 32, 1.2, "purple"), "The ceiling comes down in thuds. Purple pushes it back up."],
  gate: [
    () => {
      for (const x of [16, 32, 48]) {
        rr(x - 3, 8, 6, 40, 2);
        paint(C.steelD);
      }
      rr(8, 22, 48, 6, 2);
      paint(C.steelD);
      piece(46, 46, 0.6, "purple");
    },
    "A heavy gate. Purple lifts it, and pushes the ceiling up at the same time.",
  ],
  stone: [
    () => piece(32, 32, 1.2, null, "stone"),
    "Every thud drops a stone on the board. It can't be moved. Match next to it to break it.",
  ],
  still: [
    () => {
      rr(8, 24, 48, 16, 8);
      paint("#120a22");
      rr(9, 25, 22, 14, 6);
      pen.g.fillStyle = BAR.fire;
      pen.g.fill();
      pen.g.fillRect(29, 25, 13, 14);
      pen.g.globalAlpha = 0.62;
      pen.g.fillStyle = "#fff";
      pen.g.fillRect(29, 25, 13, 14);
      pen.g.globalAlpha = 1;
    },
    "No clock here. With each of your moves everything comes one step closer: the pale end of the bar. Only your own match counts, not what falls together after it.",
  ],
  dragon: [
    () => dragon(33, 52, 0.72, 0),
    "A dragon sleeps by the door. Match a colour that nobody needs now, and it stirs. The third time it is awake.",
  ],
  big: [
    () => padlock(32, 30, 2, 0),
    "A big old lock. Three keys don't move it. Four or more at once do, and so does a yellow barrel or the jester.",
  ],
  chain: [
    () => {
      spikes(12, 4, 60, 11);
      pen.g.strokeStyle = C.steelD;
      pen.g.lineWidth = 4;
      pen.g.setLineDash([6, 4]);
      pen.g.beginPath();
      pen.g.moveTo(32, 0);
      pen.g.lineTo(32, 36);
      pen.g.stroke();
      pen.g.setLineDash([]);
      padlock(32, 42, 1.3);
    },
    "The lock hangs on the chain of the ceiling. Every match of keys lets the ceiling down a notch, a big one no more than a small one.",
  ],
  drown: [
    () => {
      flames([{ x: 32, y: 48, h: 34, seed: 1 }]);
      pen.g.fillStyle = "rgba(42,165,247,.8)";
      pen.g.fillRect(0, 38, 64, 26);
    },
    "There is no blue here. But when the water is past the white line, it puts out the fire. He can stand in it up to his beard.",
  ],
  warm: [
    () => {
      flames([{ x: 18, y: 58, h: 40, seed: 1 }]);
      king(44, 60, 0.75, { mood: "" });
    },
    "There is no red here. But a fire past the white line warms him. Too close is still too close.",
  ],
  chill: [
    () => {
      rr(-4, 18, 34, 22, 4);
      paint("#7d8aa8", 2.5);
      poly([
        [28, 16],
        [46, 22],
        [42, 34],
        [38, 56],
        [33, 42],
        [28, 48],
      ]);
      paint(C.ice, 2.2);
    },
    "There is no green here. But while the frost is past the white line, the leak is frozen. Warm him up, and it leaks again.",
  ],
  tub: [
    () => {
      spikes(4, 2, 62, 12);
      king(32, 58, 0.62, { mood: "" });
      tub(32, 59, 0.62);
    },
    "He has found a tub, so he floats. Water lifts him, the ceiling comes down, and in between there has to be room for a king.",
  ],
  dark: [
    () => {
      flames([{ x: 14, y: 56, h: 42, seed: 1 }]);
      const gl = pen.g.createLinearGradient(20, 0, 50, 0);
      gl.addColorStop(0, "rgba(16,8,34,0)");
      gl.addColorStop(1, "#100822");
      pen.g.fillStyle = gl;
      pen.g.fillRect(0, 0, 64, 64);
    },
    "The fire is the only light down here. The smaller it is, the less of the board you see.",
  ],
  melt: [
    () => {
      iceKey(40, 56, 1.1);
      flames([{ x: 12, y: 58, h: 34, seed: 1 }]);
    },
    "The key is in a block of ice. No match gets it out, only the fire: while that is past the white line, every move thaws it a bit.",
  ],
  thing: [
    () => {
      piece(32, 18, 0.75, null, "thing");
      for (const q of [16, 32, 48]) piece(q, 47, 0.42, q === 32 ? "green" : "blue");
      poly([
        [25, 56],
        [39, 56],
        [32, 63],
      ]);
      paint(C.gold, 2);
    },
    "He won't leave without his crown, and it lies among the pieces. Match what is under it, until it falls out at the bottom. You can also swap it sideways, if that makes a match.",
  ],
  count: [
    () => {
      spikes(12, 4, 60, 11);
      piece(32, 40, 0.9, "purple");
      pen.g.strokeStyle = "#e0435f";
      pen.g.lineWidth = 6;
      pen.g.beginPath();
      pen.g.moveTo(14, 58);
      pen.g.lineTo(50, 22);
      pen.g.stroke();
    },
    "There is no purple here. Nothing holds the ceiling, so there is only time for a few moves.",
  ],
  bomb: [
    () => piece(32, 32, 1.35, null, "bomb"),
    "This must not fall out at the bottom. Match something under it, and it comes down. A barrel or the jester next to it won't set it off.",
  ],
  wall: [
    () => {
      wall(pen.g, 4, 4, 56, 56, ["#c4604a", "#7d3427", "#d97f68"], 0.7);
      piece(32, 32, 0.95, null, "bomb");
    },
    "The door is bricked up. This time let the bomb fall out. But the bang brings the ceiling down by half, so there has to be room above the white line.",
  ],
  wet: [
    () => {
      piece(32, 24, 0.95, null, "bomb");
      pen.g.fillStyle = "rgba(42,165,247,.8)";
      pen.g.fillRect(0, 34, 64, 30);
    },
    "Deep water puts out a bomb. While the water is past the white line, bombs may fall out at the bottom.",
  ],
  five: [
    () => {
      (["blue", "yellow", "red", "green", "purple"] as Colour[]).forEach((c, i) =>
        piece(32 + Math.sin((i / 5) * TAU) * 19, 33 - Math.cos((i / 5) * TAU) * 19, 0.42, c),
      );
    },
    "All five colours at once, so matches are harder to find. The board still always has one that helps.",
  ],
  hole: [
    () => {
      const g = pen.g;
      for (const [x, y] of [
        [12, 12],
        [52, 12],
        [12, 52],
        [52, 52],
      ])
        piece(x, y, 0.72, x === y ? "yellow" : "green");
      g.fillStyle = "#2f9dff";
      g.fillRect(24, 0, 16, 64);
      g.fillStyle = "#bfe9ff";
      for (const y of [8, 30, 50]) g.fillRect(28 + (y % 7), y, 3, 9);
    },
    "What you match here is gone for good, and nothing falls after it. The water runs down through the holes.",
  ],
  wetkey: [
    () => {
      piece(32, 20, 0.85, "yellow");
      flames([18, 32, 46].map((x, i) => ({ x, y: 62, h: 30, seed: i })));
    },
    "Lead the water onto the fire and the key is free. Lead it onto him and he goes under.",
  ],
  lower: [
    () => {
      pen.g.fillStyle = "#6d6685";
      pen.g.fillRect(4, 2, 56, 12);
      spikes(14, 4, 60, 14);
      crown(32, 58, 1.1);
    },
    "The ceiling comes down a step with every move. The clock doesn't matter.",
  ],
  hotkey: [
    () => {
      iceKey(32, 60, 1.05);
      pen.g.fillStyle = "#ff6a1c";
      pen.g.fillRect(26, 0, 12, 20);
    },
    "This is lava. It thaws the key in the ice, and it is no bath for a king.",
  ],
  boards: [
    () => {
      const g = pen.g;
      g.fillStyle = "#2f9dff";
      g.fillRect(4, 10, 56, 30);
      rr(3, 40, 58, 10, 3);
      paint(C.wood, 2.4);
      oval(32, 26, 11, 11, "#533a7c");
      figure("3", 32, 31.5, 16, "#fff");
    },
    "Boards hold this tank shut for as many moves as it says. Then they break, and everything runs at once.",
  ],
  meet: [
    () => {
      const g = pen.g;
      g.fillStyle = "#2f9dff";
      g.fillRect(0, 21, 26, 24);
      g.fillStyle = "#ff6a1c";
      g.fillRect(38, 21, 26, 24);
      piece(32, 33, 0.66, null, "stone");
    },
    "Where lava meets water, that spot turns to rock. Rock closes a way for good.",
  ],
};
const icon = (c: HTMLCanvasElement, f: Icon) => {
  c.width = c.height = 160;
  const g = pen.g;
  pen.g = c.getContext("2d")!;
  pen.g.scale(2.5, 2.5);
  pen.g.lineCap = "round";
  f();
  pen.g = g;
};
const reset = (l: Level, n: number) => {
  dig = null;
  level = l;
  game = new Rescue(l, n);
  shown = { ...game.danger };
  hinted = askedHint = false;
  ring = show1 = null;
  reds = blues = 0;
  deep = false;
  picked = -1;
  down = null;
  bits = [];
  flying = [];
  words = [];
  got = [];
  shake = flare = overAt = endT = 0;
  doorShut = 1;
  lastSecond = -1;
  $("tip").textContent = "";
  tipT = 0;
  coming = {};
  tied = ties();
  seen = game.lit;
};
const firstMove = () => {
  if (level === levels[0] && !save.done[level.id])
    show1 = movesOf(game.cells).find((m) => game.preview(m).blue) ?? advice(game);
};
/** The start of a level under the board. */
const goBelow = (l: Dig) => {
  save.tries[l.id] = (save.tries[l.id] ?? 0) + 1;
  store();
  reset(levels[0], 0);
  dig = l;
  pit.begin(l);
};
const go = (id: string) => {
  wake();
  const under = dug.find((q) => q.id === id);
  if (under) {
    goBelow(under);
    enter(under);
    return;
  }
  const l = levels.find((q) => q.id === id)!,
    n = save.tries[id] ?? 0;
  save.tries[id] = n + 1;
  store();
  reset(l, n % BOARDS);
  enter(l);
};
const enter = (l: { id: string; name: string; fresh?: string[]; tip?: string }) => {
  const { id } = l;
  size();
  show("menu", false);
  show("card", false);
  show("ad", false);
  show("hud", true);
  const name = `${figures(label(id))} ${t(l.name)}`;
  $("name").textContent = name;
  between.played(name, id);
  hud();
  mode = "play";
  $("card").classList.remove("low");
  if (!dig) firstMove();
  else if (dig === dug[0] && !save.done[dig.id]) show1 = { a: dig.way[0][0], b: dig.way[0][1] };
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k));
  if (!fresh.length) {
    if (l.tip) tip(t(l.tip), 5);
    return;
  }
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${t(l === levels[0] ? "How to save him" : "Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${t(NEW[k][1])}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => icon(q, NEW[fresh[i]][0]));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (l.tip) tip(t(l.tip), 5);
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const again = () => {
  if (mode === "play" || mode === "over" || mode === "pause") go(dig?.id ?? level.id);
};
const hud = () => {
  if (dig) {
    const { left, made } = pit.pit;
    if (made === lastSecond) return;
    lastSecond = made;
    $("time").textContent = t(left === 1 ? "{n} move left" : "{n} moves left", { n: left });
    $("now").innerHTML = starRow(digStars(made + (pit.won ? 0 : 1)));
    return;
  }
  const s = level.still ? game.moves : Math.floor(game.seconds);
  if (s === lastSecond) return;
  lastSecond = s;
  $("time").textContent = level.still ? moves(s) : figures(clock(s));
  $("now").innerHTML = starRow(Math.max(1, game.stars - (hinted ? 1 : 0)));
  if (mode === "play" && !level.still && worst() > 0.75) play("alarm");
};
const digStars = (made: number) =>
  Math.max(1, (made <= dig!.stars[0] ? 3 : made <= dig!.stars[1] ? 2 : 1) - (hinted ? 1 : 0));
const moves = (n: number) => t(n === 1 ? "{n} move" : "{n} moves", { n });
const list = levelList(
  [...chaptersOf(chapters), ...chaptersOf(digs).map((c) => ({ ...c, id: `d${c.id}` }))],
  Object.fromEntries([...levels, ...dug].map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
);
const { label } = list;
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && (dig ? pit.won : game.outcome?.won)) over();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  $("card").classList.remove("low");
  mode = "menu";
  for (const el of ["hud", "card", "ad"]) show(el, false);
  $("tip").textContent = "";
  show("menu", true);
  list.paint();
  const [old, late, bags] = [
      levels.filter((l) => !l.still),
      levels.filter((l) => l.still && !l.things),
      levels.filter((l) => l.things),
    ],
    all = (q: { id: string }[]) => q.every((l) => save.done[l.id]),
    none = (q: { id: string }[]) => !q.some((l) => save.done[l.id]);
  if (all(old) && none([...late, ...bags]))
    $("total").insertAdjacentHTML("beforeend", `<br />${t("Six more cellars: thirty levels, and no clock!")}`);
  else if (all(old) && all(late) && none(bags))
    $("total").insertAdjacentHTML(
      "beforeend",
      `<br />${t("Three more cellars: fifteen new levels, and he won't leave without his crown!")}`,
    );
  else if (all(levels) && none(dug))
    $("total").insertAdjacentHTML(
      "beforeend",
      `<br />${t("Two more cellars: ten levels in which everything runs downhill!")}`,
    );
  tellUpdated(save, $("chapters"));
};
const LOST: Record<Cause, [string, string]> = {
  fire: ["Well done, the king", "The fire reached him. Blue puts it out."],
  water: ["In over his head", "The water rose over his crown. Green plugs the leak."],
  frost: ["Frozen solid", "The frost closed over him. Red warms him up."],
  roof: ["A very flat king", "The ceiling came all the way down. Purple pushes it up."],
  dragon: [
    "Good morning, dragon",
    "Three times you matched a colour that nobody needed. While a bar is empty, its colour is only noise.",
  ],
  bomb: ["Boom", "The bomb fell out at the bottom. Match beside it, not under it."],
  pinned: [
    "No room for a crown",
    "The water lifted him into the spikes. Green lets it drain, purple pushes the ceiling up, and both make room.",
  ],
};
const NEEDED: Record<Colour, string> = {
  yellow: "The lock still needed {n}.",
  blue: "The burning door still needed {n}.",
  green: "The bridge still needed {n}.",
  red: "The frozen door still needed {n}.",
  purple: "The gate still needed {n}.",
};
/** Why it was lost where the usual colour isn't there. */
const why = (c: Cause) =>
  t(
    c === "bomb" && deep
      ? "The green match let the water sink below the white line, and only then did the bomb fall out."
      : c === "bomb" && has("wet")
        ? "The bomb fell out at the bottom, and the water was not past the white line."
        : c === "roof" && game.step > 0 && level.goals[game.step - 1].blow && game.left === game.goal?.n
          ? "The bang brought the ceiling down by half, and there was no room for that. Purple first, then the bomb."
          : c === "roof" && !level.colours.includes("purple")
            ? "The ceiling came all the way down. Without purple only the number of moves counts, so three at once under his things."
            : c === "fire" && has("drown") && !level.colours.includes("blue")
              ? "The fire reached him, and there is no blue here. Water past the white line puts it out."
              : c === "frost" && has("warm")
                ? "The frost closed over him, and there is no red here. A fire past the white line warms him."
                : c === "water" && has("chill")
                  ? "The water rose over his crown. The leak is only frozen while the frost is past the white line."
                  : c === "pinned" && !level.colours.includes("green")
                    ? "The water lifted him into the spikes. The leak is only frozen while the frost is past the white line, and purple pushes the ceiling up."
                    : c === "roof" && level.chain
                      ? "Every match of keys let the ceiling down. Purple pushes it up, and four keys at once pull no harder than three."
                      : LOST[c][1],
  );
const over = () => {
  if (dig) {
    overBelow();
    return;
  }
  const o = game.outcome!,
    c = $("card");
  mode = "over";
  if (o.won) {
    const n = Math.max(1, game.stars - (hinted ? 1 : 0)),
      next = levels[levels.indexOf(level) + 1] ?? dug[0];
    save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
    markWon(save, level.id);
    store();
    const need = level.stars[0],
      says = level.still
        ? [
            t(game.moves === 1 ? "Out in {n} move." : "Out in {n} moves.", { n: game.moves }),
            game.stars === 3 ? t("That is few enough for three stars.") : t("Three stars take {n}.", { n: need }),
          ]
        : [
            t("Out in {time}.", { time: clock(game.seconds) }),
            game.stars === 3
              ? t("That is quick enough for three stars.")
              : t("Three stars take {n}.", { n: clock(need) }),
          ];
    if (hinted) says.push(t("The hint cost a star."));
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t("The king is free")}</h2><p>${says.join(" ")}</p><button class="go" id="nx">${t("Next level")}</button><div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Levels")}</button></div>`;
    $("nx").onclick = () => go(next.id);
  } else {
    between.lost();
    const what = LOST[o.cause!][0],
      own = level.still
        ? ""
        : o.cause === "fire" && reds >= 6
          ? ` ${t("You also matched red, and red feeds the fire.")}`
          : o.cause === "water" && blues >= 9
            ? ` ${t("All that blue made the flood rise faster.")}`
            : "",
      left = game.goal
        ? game.goal.drop
          ? ` ${t(Math.ceil(game.left) === 1 ? "One of his things was still up there." : "{n} of his things were still up there.", { n: Math.ceil(game.left) })}`
          : game.goal.blow
            ? o.cause === "bomb"
              ? ""
              : ` ${t("The wall was still standing.")}`
            : ` ${t(game.goal.melt ? "The block of ice still needed {n}." : NEEDED[game.goal.c], { n: Math.ceil(game.left) })}`
        : "";
    c.innerHTML = `<h2>${t(what)}</h2><p>${why(o.cause!)}${own}${left}</p><button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  }
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  settle(c);
};
/** What is said when it went wrong under the board, and a small picture of the way it took. */
const LOSTBELOW: Record<Exclude<End, "won">, [string, string]> = {
  water: ["In over his head", "The water found a way down to him. The white line shows how it ran."],
  lava: ["Hotter than a bath", "The lava found a way down to him. The white line shows how it ran."],
  late: ["A very flat king", "The ceiling comes down a step with every move, and there were no more moves."],
  stuck: ["Nothing left to match", "What is gone here stays gone, and no three are left to bring together."],
};
const overBelow = () => {
  const l = dig!,
    { over: how, made } = pit.pit,
    c = $("card");
  mode = "over";
  const next = dug[dug.indexOf(l) + 1];
  if (how === "won") {
    const n = digStars(made);
    save.done[l.id] = Math.max(save.done[l.id] ?? 0, n);
    markWon(save, l.id);
    store();
    const says = [
      t(made === 1 ? "Out in {n} move." : "Out in {n} moves.", { n: made }),
      made <= l.stars[0] ? t("That is few enough for three stars.") : t("Three stars take {n}.", { n: l.stars[0] }),
    ];
    if (hinted) says.push(t("The hint cost a star."));
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(next ? "The king is free" : "You finished the ad")}</h2><p>${says.join(" ")}</p>${next ? `<button class="go" id="nx">${t("Next level")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Levels")}</button></div>`;
    if (next) $("nx").onclick = () => go(next.id);
  } else {
    between.lost();
    /* the way it took stays in sight */
    c.classList.add("low");
    const [what, reason] = LOSTBELOW[how!];
    c.innerHTML = `<h2>${t(what)}</h2><p>${t(reason)}</p><button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  }
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  settle(c);
};
const ended = () => (dig ? !!pit.pit.over : !!game.outcome);
const pause = () => {
  if (mode !== "play" || ended()) return;
  mode = "pause";
  down = null;
  const c = $("card");
  c.innerHTML = `<h2>${t("Paused")}</h2><p>${t("Nothing burns, drips, freezes or falls until you are back.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Levels")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`;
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
/** While the board is still moving, the hint waits for it. */
let askedHint = false;
const hint = () => {
  if (mode !== "play" || ended()) return;
  askedHint = dig ? !pit.idle : game.phase !== "idle";
  if (askedHint) return;
  /* in the first level it rings what the hand shows, not a second move */
  const m = show1 ?? (dig ? pit.hint() : advice(game));
  if (!m) {
    if (dig) tip(t("From here I see no way out. Better start over."));
    return;
  }
  hinted = true;
  ring = m;
  ringT = 6;
  lastSecond = -1;
  tip(
    t(m.a === m.b ? "Tap the ringed barrel. A hint costs one star." : "Swap the ringed pieces. A hint costs one star."),
  );
};

/* The fake ad: the blue match is right there, and the hand feeds the fire. Real rules, only faster. */
const AD: Level = {
  id: "ad",
  name: "",
  colours: ["blue", "yellow", "green", "red", "purple"],
  goals: [{ c: "yellow", n: 30 }],
  dangers: { fire: { from: 0.42, rate: 0.085 } },
  stars: [9, 9],
  board: ["gypgypg", "ypgypgy", "pbbgbyp", "gyrpygy", "yrprgpg", "pgygpyp"],
};
let adDone = false;
const startAd = () => {
  reset(AD, 0);
  size();
  mode = "ad";
  adT = 0;
  adDone = false;
  for (const el of ["menu", "hud", "card"]) show(el, false);
  show("ad", true);
  $("cap").textContent = t("Only 1% can save the king");
};
const adStep = (dt: number) => {
  adT += dt;
  const mix = (a: P, b: P, t: number) => {
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    },
    blue = cellAt(18),
    red = cellAt(23),
    under = cellAt(30),
    away = { x: bd.x + bd.c * 5.5, y: bd.y + bd.c * 5 };
  handAt =
    adT < 1.5
      ? mix(away, blue, (adT - 0.4) / 0.8)
      : adT < 2.7
        ? mix(blue, cellAt(17), Math.sin((adT - 1.5) * 5) * 0.25 + 0.2)
        : adT < 3.5
          ? mix(blue, red, (adT - 2.7) / 0.6)
          : mix(red, under, (adT - 3.6) / 0.25);
  handPress = adT > 3.4 && adT < 4.1 ? 1 : 0;
  if (adT > 4.2) handAt = mix(under, away, (adT - 4.4) / 0.6);
  if (adT > 3.7 && !adDone) {
    adDone = true;
    game.swap(23, 30);
  }
  $("cap").textContent = t(
    game.outcome
      ? "The blue ones were right there"
      : adT < 1.4
        ? "Only 1% can save the king"
        : adT < 2.8
          ? "Yes! The blue ones!"
          : adT < 3.8
            ? "Wait. Not the red!"
            : "NO! That is heat!",
  );
  if ((game.outcome && (overAt += dt) > 2) || adT > 14) yourTurn();
};
const yourTurn = () => {
  overAt = 0;
  save.seen = true;
  store();
  show("ad", false);
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. The colour you match decides what happens to the king.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input: swipe a piece, or tap two; tap a barrel to set it off ---------- */
let down: (P & { i: number; id: number }) | null = null;
const cellOf = (e: PointerEvent) => {
  const x = Math.floor((e.clientX - bd.x) / bd.c),
    y = Math.floor((e.clientY - bd.y) / bd.c);
  return x >= 0 && x < W && y >= 0 && y < H ? y * W + x : -1;
};
const near = (a: number, b: number) =>
  a >= 0 && b >= 0 && (Math.abs(a - b) === W || (Math.abs(a - b) === 1 && Math.floor(a / W) === Math.floor(b / W)));
const act = (a: number, b: number) => {
  ring = show1 = null;
  picked = -1;
  if (dig) {
    const no = pit.swap(a, b);
    if (no) {
      play("no");
      tip(t(no === "rock" ? "Rock stays where it is." : "A hole stays empty. Two pieces can change places."));
    }
    return;
  }
  const p = game.cells[a],
    q = game.cells[b];
  if (game.phase === "idle" && !game.swap(a, b))
    tip(
      t(
        falls(p) || falls(q)
          ? "The jester only goes with colours."
          : p.ice || q.ice
            ? "Frozen. Match it, or match next to it."
            : "A stone. Match next to it to break it.",
      ),
    );
  else if (game.phase !== "idle") game.swap(a, b);
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || down) return;
  const i = cellOf(e);
  if (i < 0) {
    picked = -1;
    return;
  }
  down = { x: e.clientX, y: e.clientY, i, id: e.pointerId };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* gone already */
  }
});
/** A swipe far enough swaps the piece. Also asked when the finger lifts: a quick flick can end before a long enough move is reported. */
const swiped = (e: PointerEvent) => {
  if (!down || mode !== "play") return false;
  const dx = e.clientX - down.x,
    dy = e.clientY - down.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < bd.c * 0.36) return false;
  const i = down.i,
    j = i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * W);
  down = null;
  if (j >= 0 && j < N && near(i, j)) act(i, j);
  return true;
};
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId === down?.id) swiped(e);
});
cv.addEventListener("pointerup", (e) => {
  wake();
  if (!down || e.pointerId !== down.id || swiped(e)) return;
  const { i } = down;
  down = null;
  if (mode !== "play" || cellOf(e) !== i) return;
  if (dig) {
    if (near(picked, i)) act(picked, i);
    else if (!pit.tap(i)) {
      picked = picked === i || !/[a-z]/.test(pit.pit.cells[i]) ? -1 : i;
      play("pick");
    }
    return;
  }
  const p = game.cells[i];
  if (near(picked, i)) {
    act(picked, i);
    return;
  }
  if (p.kind === "barrel" && !p.ice) {
    ring = show1 = null;
    picked = -1;
    game.tap(i);
    return;
  }
  if (p.kind === "jester") tip(t("Swap him with a piece. That colour goes to work."));
  picked = picked === i ? -1 : i;
  play("pick");
});
cv.addEventListener("pointercancel", () => {
  down = null;
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === "h") hint();
  if (k === "r") again();
  if (k === "p") pause();
  if (k === "escape") {
    if (mode === "play") pause();
    else if (mode !== "ad") menu();
  }
});
$("home").onclick = menu;
$("again").onclick = again;
$("hint").onclick = hint;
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
  if (document.hidden) pause();
});

/* ---------- loop ---------- */
const tick = (dt: number) => {
  if (game.phase === "idle" && !game.outcome) deep = has("wet") && past("water");
  if (mode === "ad") adStep(dt);
  if (dig && (mode === "play" || mode === "over")) {
    pit.advance(dt);
    if (mode === "play") hud();
    if (askedHint && pit.idle) hint();
    if (mode === "play" && pit.ended) {
      $("tip").textContent = "";
      over();
    }
  } else if (mode === "play" || mode === "ad" || mode === "over") {
    game.advance(dt);
    happen();
    if (mode === "play") hud();
    if (askedHint && game.phase === "idle") hint();
  }
  if (mode === "play") {
    if (tipT > 0 && (tipT -= dt) <= 0) $("tip").textContent = "";
    if (ring && (ringT -= dt) <= 0) ring = null;
    if (!dig && game.outcome && (overAt += dt) > (game.outcome.won ? 1.9 : 1.7)) {
      overAt = 0;
      $("tip").textContent = "";
      over();
    }
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(mode === "pause" || mode === "info" ? 0 : dt);
};
const start = async () => {
  save = saved("saveking", save);
  pen.g = cv.getContext("2d")!;
  await fonts();
  reset(levels[0], 0);
  size();
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
/* Back button of the Android app: true if the game used it */
Object.assign(window, {
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "play" && !ended()) pause();
    else menu();
    return true;
  },
});
Object.assign(window, {
  king: {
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
    menu,
    tick,
    hint,
    advice: () => advice(game),
    get shown() {
      return show1;
    },
    get ring() {
      return ring;
    },
    NEW: Object.keys(NEW),
    over,
    pause,
    startAd,
    levels,
    dug,
    pit,
    spot: cellAt,
    view: () => ({ sc, bd, strip, V, kk }),
  },
});
start();
