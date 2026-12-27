// Save the king: drawing, sound and menus. The rules are in rules.ts, the levels in levels.ts.
import {
  CURE,
  DANGERS,
  H,
  HZ,
  N,
  Rescue,
  W,
  movesOf,
  type Cause,
  type Colour,
  type Danger,
  type Level,
  type Move,
  type Phase,
} from "./rules";
import { BOARDS, chapters, levels } from "./levels";
import { advice } from "./players";
import {
  C,
  PIECE,
  TALL,
  TAU,
  at,
  clamp,
  crown,
  drop,
  figure,
  flames,
  hand,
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
  wall,
  type Mood,
} from "./art";

const $ = (id: string) => document.getElementById(id)!;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause";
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
  harm = 0,
  picked = -1;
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
const store = () => {
  try {
    localStorage.saveking = JSON.stringify(save);
  } catch {
    /* private mode */
  }
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const worst = () => Math.max(0, ...DANGERS.map((d) => game.danger[d] ?? 0));

/* ---------- sound ---------- */
let AC: AudioContext | null = null,
  out: GainNode,
  mus: GainNode,
  nb: AudioBuffer,
  muted = between.muted(),
  beatAt = 0,
  bar = 0;
const wake = () => {
  if (AC) {
    if (AC.state === "suspended") AC.resume().catch(() => {});
    return;
  }
  try {
    AC = new AudioContext();
    out = AC.createGain();
    out.gain.value = muted ? 0 : 0.5;
    const k = AC.createDynamicsCompressor();
    out.connect(k);
    k.connect(AC.destination);
    mus = AC.createGain();
    mus.gain.value = 0.28;
    mus.connect(out);
    nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const a = nb.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    beatAt = AC.currentTime + 0.1;
  } catch {
    AC = null;
  }
};
const tone = (f: number, d: number, type: OscillatorType = "sine", v = 0.2, to = f, w = 0, dst?: AudioNode) => {
  if (!AC || muted) return;
  const o = AC.createOscillator(),
    a = AC.createGain(),
    t = AC.currentTime + Math.max(0, w);
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(a);
  a.connect(dst ?? out);
  o.start(t);
  o.stop(t + d + 0.02);
};
const hiss = (d: number, v: number, f: number, q = 1, to = f, w = 0) => {
  if (!AC || muted) return;
  const s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    a = AC.createGain(),
    t = AC.currentTime + w;
  s.buffer = nb;
  s.loop = true;
  b.type = "bandpass";
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(b);
  b.connect(a);
  a.connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + d);
};
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12),
  run = (ns: number[], gap: number, d: number, v: number, type: OscillatorType = "triangle") =>
    ns.forEach((n, i) => tone(midi(n), d, type, v, midi(n), i * gap));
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
  win: () => run([67, 72, 76, 79, 76, 79, 84], 0.09, 0.26, 0.26),
  lose: () => run([62, 60, 57, 53], 0.16, 0.28, 0.24),
};
const play = (n: string) => SOUND[n]?.();
setInterval(() => {
  if (!AC || AC.state !== "running" || document.hidden) return;
  if (beatAt < AC.currentTime - 0.3) beatAt = AC.currentTime + 0.05;
  while (beatAt < AC.currentTime + 0.3) {
    /* a sneaking tune that speeds up when he is close to the end */
    const w = beatAt - AC.currentTime,
      i = bar % 16,
      c = (bar >> 4) % 4,
      root = [45, 45, 41, 40][c],
      third = c === 2 ? 4 : c === 3 ? 4 : 3,
      hot = mode === "play" ? worst() : 0;
    if (i % 4 === 0) tone(midi(root - (i % 8 ? 5 : 0)), 0.2, "triangle", 0.36, midi(root - (i % 8 ? 5 : 0)), w, mus);
    if (i % 4 === 2)
      for (const n of [0, third, 7]) tone(midi(root + 12 + n), 0.07, "triangle", 0.1, midi(root + 12 + n), w, mus);
    if (bar & 32 && [0, 2, 3, 6, 8, 11, 14].includes(i)) {
      const n = root + 24 + [0, third, 7, 12, 7, third, 2][[0, 2, 3, 6, 8, 11, 14].indexOf(i)];
      tone(midi(n), 0.14, "sine", 0.16, midi(n), w, mus);
    }
    beatAt += 0.15 - 0.04 * clamp((hot - 0.4) / 0.4, 0, 1);
    bar++;
  }
}, 100);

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
  dpr = Math.min(devicePixelRatio || 1, 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  back = null;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    w = innerWidth,
    top = px("--sat") + 56,
    h = innerHeight - top - 8 - px("--sab"),
    sh = 40;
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
  const tip = $("tip").style;
  tip.left = sc.x + sc.w / 2 + "px";
  tip.top = sc.y + 6 + "px";
  tip.maxWidth = sc.w - 16 + "px";
};
const tall = () => TALL * kk,
  cellAt = (i: number): P => ({ x: bd.x + ((i % W) + 0.5) * bd.c, y: bd.y + (Math.floor(i / W) + 0.5) * bd.c }),
  inScene = (x: number, y: number): P => ({ x: sc.x + x * S, y: sc.y + y * S });
const roofY = (d: number) => {
  const head = ground - tall() - 2,
    top = Math.min(16, head - 30);
  return top + (head - top) * d - 14 * kk * 0.8;
};
const waterY = (d: number) => ground + 4 - d * (tall() * 0.93 + 4),
  fireX = (d: number) => 16 + d * (KX - 34);
/** With a flood the fire floats on planks, so it is never under water. */
const fireY = () => (game.danger.water === undefined ? ground : Math.min(ground, waterY(shown.water ?? 0) + 2));
/** Where a colour goes to work in the scene. */
const target = (c: Colour, goal: boolean): P => {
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
      if (e.e === "thud") shake = 1;
      if (e.e === "mix" && mode === "play") tip("No useful match left, so the board got mixed.", 3);
    } else if (e.e === "pop") {
      const bad =
          (e.c === "red" && game.danger.fire !== undefined) || (e.c === "blue" && game.danger.water !== undefined),
        cures = DANGERS.some((d) => CURE[d] === e.c && game.danger[d] !== undefined),
        stepC = game.goal?.c === e.c,
        goal = stepC || (game.step > 0 && game.left === (game.goal?.n ?? 0) && level.goals[game.step - 1].c === e.c);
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
        harm += e.power;
        play("flare");
        say("Hotter!", target("red", false), "#ff8a5c");
      }
      if (e.c === "blue" && game.danger.water !== undefined) harm += e.power;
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
          e.kind === "jester"
            ? "The jester! Swap him with a colour you need."
            : "A barrel! Tap it when you need its colour.",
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
      say({ fire: "Fire is out!", water: "Dry feet!", frost: "Warm again!", roof: "All the way up!" }[e.d], p, "#fff");
    } else if (e.e === "goal") {
      play("goal");
      const c = level.goals[e.step - 1].c;
      say(GOALWORD[c], inScene(DOOR, ground - 74 * kk), C.goldL);
    } else if (e.e === "end") {
      endT = 0;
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
const tip = (t: string, sec = 4) => {
  $("tip").textContent = t;
  tipT = sec;
};

/* ---------- the rescue scene ---------- */
const flakes = Array.from({ length: 26 }, (_, i) => [spot(i, 3), spot(i, 8), 0.5 + spot(i, 5)]);
const scene = (dt: number) => {
  const g = pen.g,
    time = pen.time,
    o = game.outcome,
    d = (k: Danger) => shown[k] ?? 0,
    has = (k: Danger) => game.danger[k] !== undefined,
    h = tall(),
    lost = o && !o.won ? o.cause! : null,
    won = !!o?.won;
  for (const k of DANGERS)
    if (has(k)) {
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
    if (now.c === "yellow") {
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
      padlock(dx, dy + dh * 0.46, 1.1 * kk * bump, part > 0.6 ? (part - 0.6) * 1.4 : 0);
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
  /* the leak */
  const wy = waterY(d("water")),
    dry = game.plugged > 0;
  if (has("water")) {
    const py = V * 0.42;
    if (!dry && !won) {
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
    if (dry) {
      at(33, py, 0.75, () => piece(0, 0, 1, "green"));
      const t = (time * 1.2) % 1;
      drop(38, py + 18 + t * 40, 1.2);
    }
  }
  if (has("fire")) {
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
    if (fy < ground - 3)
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
  /* the king */
  const top = Math.max(0, ...DANGERS.map((k) => (has(k) ? d(k) : 0))),
    away = won ? clamp((endT - 0.45) / 1.1, 0, 1) : 0,
    out1 = away >= 1;
  let mood: Mood = won ? "happy" : top > 0.45 ? "scared" : "",
    kx = KX + (dx - KX) * away,
    ky = ground;
  if (has("roof") && lost === "roof") {
    g.save();
    g.translate(kx, ground);
    g.scale(1.5, 0.24);
    king(0, 0, kk, { mood: "ko", bare: true });
    g.restore();
  } else if (lost === "water") {
    ky = waterY(shown.water!) + h * 0.42 + Math.sin(time * 2) * 4;
    king(kx, ky, kk, { mood: "ko", tilt: 1.35 + Math.sin(time * 1.6) * 0.08, bare: true });
    crown(kx + 58, waterY(shown.water!) - 2 + Math.sin(time * 2.4) * 3, kk * 0.9);
  } else if (!out1)
    king(kx, ky, kk * (1 - away * 0.12), {
      mood: lost ? (lost === "fire" ? "scared" : "ko") : mood,
      walk: away > 0,
      look: !won && has("fire") && d("fire") > 0.4 ? -1 : 0,
      soot: lost === "fire",
      cold: d("frost"),
      shake: lost || still ? 0 : has("frost") && d("frost") > 0.5 ? 0.9 : 0,
    });
  if (lost === "fire" && Math.random() < dt * 14) {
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
  if (has("frost") && !out1) {
    const v = d("frost"),
      ih = v * (h + 6),
      iw = 27 * kk;
    if (v > 0.03 && !won) {
      g.fillStyle = `rgba(185,236,255,${0.42 + v * 0.16})`;
      const jag: number[][] = [[kx - iw - 4, ground]];
      for (let i = 0; i <= 6; i++)
        jag.push([kx - iw + (iw * 2 * i) / 6, ground - ih + (i % 2 ? 7 : -3) * Math.min(1, v * 3)]);
      jag.push([kx + iw + 4, ground]);
      poly(jag);
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 2.5;
      g.stroke();
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(kx - iw * 0.7, ground - ih * 0.3);
      g.lineTo(kx - iw * 0.4, ground - ih * 0.62);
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
  if (has("water") && d("water") > 0.005) {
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
  if (has("roof")) {
    const ry = roofY(d("roof")),
      warn = !o && !still && game.thudIn < 0.8 * HZ ? Math.sin(time * 60) * 1.5 : 0;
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
    if (lost === "roof") crown(kx + 34 * kk, ground - 4, kk * 0.9);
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
    figure("Run!", gx + goalW / 2, y + h / 2 + 8, 20, C.gold);
    return;
  }
  piece(gx + 19, y + h / 2, 0.76, game.goal.c);
  g.fillStyle = C.ink;
  g.font = `400 21px "Luckiest Guy","Arial Black",sans-serif`;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillText(String(Math.max(0, Math.ceil(game.left))), gx + 38, y + h / 2 + 8);
  level.goals.slice(game.step + 1, game.step + n).forEach((q, i) => {
    g.globalAlpha = 0.75;
    piece(gx + 80 + i * (small ? 13 : 20), y + h / 2, 0.4, q.c);
    g.globalAlpha = 1;
  });
};
const bounce = (k: number) => (k < 0.72 ? (k / 0.72) ** 2 : 1 - Math.sin(((k - 0.72) / 0.28) * Math.PI) * 0.045);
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
  /* no planning while the clock stands still */
  if (mode !== "pause")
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
      if (ph === "pop" && game.popping?.gone.has(i))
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
      if (s > 0.02) piece(x, y, u * 0.94 * s, p.c, p.kind, p.ice, turn);
    });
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
  scene(dt);
  needs();
  board();
  drawBits(dt);
  if (mode === "ad") hand(handAt.x, handAt.y, bd.c / 58, handPress);
  else if (show1 && mode === "play" && game.phase === "idle" && !down) {
    const t = (pen.time * 0.8) % 1,
      p = cellAt(show1.a),
      q = cellAt(show1.b),
      e = clamp((t - 0.25) / 0.4, 0, 1);
    hand(p.x + (q.x - p.x) * e, p.y + (q.y - p.y) * e, bd.c / 58, t > 0.15 && t < 0.75 ? 1 : 0);
  }
};

/* ---------- screens ---------- */
const show = (el: string, on: boolean) => {
  $(el).hidden = !on;
};
const label = (id: string) => {
  const c = chapters.findIndex((k) => k.levels.some((l) => l.id === id));
  return `${c + 1}-${chapters[c].levels.findIndex((l) => l.id === id) + 1}`;
};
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
  five: [
    () => {
      (["blue", "yellow", "red", "green", "purple"] as Colour[]).forEach((c, i) =>
        piece(32 + Math.sin((i / 5) * TAU) * 19, 33 - Math.cos((i / 5) * TAU) * 19, 0.42, c),
      );
    },
    "All five colours at once, so matches are harder to find. The board still always has one that helps.",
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
  level = l;
  game = new Rescue(l, n);
  shown = { ...game.danger };
  hinted = askedHint = false;
  ring = show1 = null;
  harm = 0;
  picked = -1;
  down = null;
  bits = [];
  flying = [];
  words = [];
  shake = flare = overAt = endT = 0;
  doorShut = 1;
  lastSecond = -1;
  $("tip").textContent = "";
  tipT = 0;
};
const firstMove = () => {
  if (level === levels[0] && !save.done[level.id])
    show1 = movesOf(game.cells).find((m) => game.preview(m).blue) ?? advice(game);
};
const go = (id: string) => {
  wake();
  const l = levels.find((q) => q.id === id)!,
    n = save.tries[id] ?? 0;
  save.tries[id] = n + 1;
  store();
  reset(l, n % BOARDS);
  size();
  show("menu", false);
  show("card", false);
  show("ad", false);
  show("hud", true);
  $("name").textContent = `${label(id)} ${l.name}`;
  between.played(`${label(id)} ${l.name}`);
  hud();
  mode = "play";
  firstMove();
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k));
  if (!fresh.length) {
    if (l.tip) tip(l.tip, 5);
    return;
  }
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${l === levels[0] ? "How to save him" : "Something new"}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${NEW[k][1]}</p></div>`).join("")}<button class="go" id="ok">Got it</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => icon(q, NEW[fresh[i]][0]));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (l.tip) tip(l.tip, 5);
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const again = () => {
  if (mode === "play" || mode === "over" || mode === "pause") go(level.id);
};
const starRow = (n: number) =>
  [0, 1, 2]
    .map(
      (i) =>
        `<svg viewBox="0 0 24 24" class="${i < n ? "on" : ""}"><path d="m12 2 3 6.500 7 .9-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.9z"/></svg>`,
    )
    .join("");
const hud = () => {
  const s = Math.floor(game.seconds);
  if (s === lastSecond) return;
  lastSecond = s;
  $("time").textContent = clock(s);
  $("now").innerHTML = starRow(Math.max(1, game.stars - (hinted ? 1 : 0)));
  if (mode === "play" && worst() > 0.75) play("alarm");
};
const open = (id: string) => levels.findIndex((l) => l.id === id) <= levels.filter((l) => save.done[l.id]).length + 2;
const menu = () => {
  /* leaving before the card is up must not lose the win */ if (mode === "play" && game.outcome?.won) over();
  mode = "menu";
  for (const el of ["hud", "card", "ad"]) show(el, false);
  $("tip").textContent = "";
  show("menu", true);
  const got = Object.values(save.done).reduce((a, b) => a + b, 0),
    next = levels.find((l) => !save.done[l.id] && open(l.id)) ?? levels[0];
  $("total").innerHTML = `<b>${got}</b> of ${levels.length * 3} stars`;
  $("go").textContent = got ? `Play ${label(next.id)}` : "Play";
  $("go").onclick = () => go(next.id);
  $("chapters").innerHTML = chapters
    .map(
      (c, i) =>
        `<section><h2>${i + 1}. ${c.title}</h2><p>${c.blurb}</p><div class="tiles">${c.levels.map((l) => `<button data-id="${l.id}" ${open(l.id) ? "" : "disabled"} aria-label="Level ${label(l.id)}, ${l.name}, ${save.done[l.id] ?? 0} stars"><b>${label(l.id)}</b><span class="st">${starRow(save.done[l.id] ?? 0)}</span></button>`).join("")}</div></section>`,
    )
    .join("");
};
$("chapters").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b && !b.disabled) go(b.dataset.id!);
};
const LOST: Record<Cause, [string, string]> = {
  fire: ["Well done, the king", "The fire reached him. Blue puts it out."],
  water: ["In over his head", "The water rose over his crown. Green plugs the leak."],
  frost: ["Frozen solid", "The frost closed over him. Red warms him up."],
  roof: ["A very flat king", "The ceiling came all the way down. Purple pushes it up."],
};
const over = () => {
  const o = game.outcome!,
    c = $("card");
  mode = "over";
  const last = level === levels[levels.length - 1];
  if (o.won) {
    const n = Math.max(1, game.stars - (hinted ? 1 : 0)),
      next = levels[levels.indexOf(level) + 1];
    save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
    store();
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${last ? "You finished the ad" : "The king is free"}</h2><p>Out in ${clock(game.seconds)}. ${game.stars === 3 ? "That is quick enough for three stars." : `Three stars take ${clock(level.stars[0])}.`}${hinted ? " The hint cost a star." : ""}</p>${next ? `<button class="go" id="nx">Next level</button>` : ""}<div class="two"><button id="ag">Again</button><button id="lv">Levels</button></div>`;
    if (next) $("nx").onclick = () => go(next.id);
  } else {
    const [t, why] = LOST[o.cause!],
      own =
        o.cause === "fire" && harm >= 6
          ? " You also matched red, and red feeds the fire."
          : o.cause === "water" && harm >= 9
            ? " All that blue made the flood rise faster."
            : "",
      left = game.goal
        ? ` ${{ yellow: "The lock", blue: "The burning door", green: "The bridge", red: "The frozen door", purple: "The gate" }[game.goal.c]} still needed ${Math.ceil(game.left)}.`
        : "";
    c.innerHTML = `<h2>${t}</h2><p>${why}${own}${left}</p><button class="go" id="ag">Try again</button><div class="two"><button id="lv">Levels</button></div>`;
  }
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  (document.getElementById("nx") ?? $("ag")).focus({ preventScroll: true });
};
const pause = () => {
  if (mode !== "play" || game.outcome) return;
  mode = "pause";
  down = null;
  const c = $("card");
  c.innerHTML = `<h2>Paused</h2><p>Nothing burns, drips, freezes or falls until you are back.</p><button class="go" id="on">Go on</button><div class="two"><button id="ag">Start over</button><button id="lv">Levels</button></div><div class="two"><button data-all>All games</button></div>`;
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
  if (mode !== "play" || game.outcome) return;
  askedHint = game.phase !== "idle";
  if (askedHint) return;
  const m = advice(game);
  if (!m) return;
  hinted = true;
  ring = m;
  ringT = 6;
  lastSecond = -1;
  tip(m.a === m.b ? "Tap the ringed barrel. A hint costs one star." : "Swap the ringed pieces. A hint costs one star.");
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
  $("cap").textContent = "Only 1% can save the king";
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
  $("cap").textContent = game.outcome
    ? "The blue ones were right there"
    : adT < 1.4
      ? "Only 1% can save the king"
      : adT < 2.8
        ? "Yes! The blue ones!"
        : adT < 3.8
          ? "Wait. Not the red!"
          : "NO! That is heat!";
  if ((game.outcome && (overAt += dt) > 2) || adT > 14) yourTurn();
};
const yourTurn = () => {
  overAt = 0;
  save.seen = true;
  store();
  show("ad", false);
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>Your turn</h2><p>This is the real game, not a video of one. The colour you match decides what happens to the king.</p><button class="go" id="st">Play it for real</button><div class="two"><button id="lv">Levels</button></div>`;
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
  const p = game.cells[a],
    q = game.cells[b];
  if (game.phase === "idle" && !game.swap(a, b))
    tip(p.ice || q.ice ? "Frozen. Match it, or match next to it." : "A stone. Match next to it to break it.");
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
  if (p.kind === "jester") tip("Swap him with a piece. That colour goes to work.");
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
const sound = () => {
  for (const b of document.querySelectorAll(".snd")) {
    b.classList.toggle("off", muted);
    b.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  }
  if (AC) out.gain.value = muted ? 0 : 0.5;
};
for (const b of document.querySelectorAll<HTMLElement>(".snd"))
  b.onclick = () => {
    muted = !muted;
    wake();
    sound();
    between.mute(muted);
  };
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pause();
    AC?.suspend().catch(() => {});
  } else AC?.resume().catch(() => {});
});

/* ---------- loop ---------- */
let prev = 0;
const tick = (dt: number) => {
  if (mode === "ad") adStep(dt);
  if (mode === "play" || mode === "ad" || mode === "over") {
    game.advance(dt);
    happen();
    if (mode === "play") hud();
    if (askedHint && game.phase === "idle") hint();
  }
  if (mode === "play") {
    if (tipT > 0 && (tipT -= dt) <= 0) $("tip").textContent = "";
    if (ring && (ringT -= dt) <= 0) ring = null;
    if (game.outcome && (overAt += dt) > (game.outcome.won ? 1.9 : 1.7)) {
      overAt = 0;
      $("tip").textContent = "";
      over();
    }
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(mode === "pause" || mode === "info" ? 0 : dt);
};
const frame = (now: number) => {
  const dt = Math.min(0.1, (now - prev) / 1000 || 0);
  prev = now;
  tick(dt);
  requestAnimationFrame(frame);
};
const start = async () => {
  try {
    save = { ...save, ...JSON.parse(localStorage.saveking || "{}") };
  } catch {
    /* first visit */
  }
  pen.g = cv.getContext("2d")!;
  await Promise.race([
    Promise.all([document.fonts.load("20px 'Luckiest Guy'"), document.fonts.load("800 16px 'Baloo 2'")]).catch(
      () => {},
    ),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
  reset(levels[0], 0);
  size();
  sound();
  if (save.seen) menu();
  else startAd();
  requestAnimationFrame(frame);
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
    levels,
    spot: cellAt,
    view: () => ({ sc, bd, strip, V, kk }),
  },
});
start();
