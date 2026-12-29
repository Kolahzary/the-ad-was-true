// Everything that is drawn, in code, on a canvas. One square of the floor is 60 wide. Nothing here knows the rules.
import type { Item } from "./rules";
export const Q = 60,
  HIGH = 13;
type G = CanvasRenderingContext2D;
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  skin: "#f3b58a",
  skinD: "#d98d63",
  hair: "#3b2036",
  glove: "#ffd23b",
  gloveD: "#e09a12",
  overall: "#2fa7a0",
  overallD: "#1d7c7d",
  dead: "#9ccf6a",
  deadD: "#6fa347",
  suit: "#5b5f86",
  suitD: "#43466a",
  run: "#f0609a",
  runD: "#c23f78",
  shirt: "#f4efe2",
  red: "#e8413c",
};
/** The colours of the three keys. Each also has its own shape, for those who don't tell the colours apart. */
export const KEY = { a: ["#ff5a4f", "#b92f38"], b: ["#3f9bff", "#2363bd"], c: ["#ffc928", "#c5860b"] } as const;
export interface Theme {
  floor: [string, string];
  line: string;
  top: string;
  face: string;
  faceD: string;
  out: string;
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const spot = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 4) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const done = (g: G, fill: string, w = 2.6) => {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.stroke();
};
const line = (g: G, p: number[], c = C.ink, w = 2.6) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.stroke();
};
/** An arm or a leg: a thick line with an outline. */
const limb = (g: G, p: number[], c: string, w = 7) => {
  line(g, p, C.ink, w + 4.5);
  line(g, p, c, w);
};
export const shadow = (g: G, x: number, y: number, r = 17) => {
  g.fillStyle = "rgba(20,8,45,.28)";
  oval(g, x, y, r, r * 0.4);
  g.fill();
};

/* ---------- people: x is the middle, y the ground they stand on, about 54 high ---------- */
export type Look = "calm" | "scared" | "happy" | "bitten";
interface Pose {
  /** Steps taken, for the legs. */
  walk?: number;
  side?: number;
  time: number;
  look?: Look;
}
const eyes = (g: G, y: number, look: Look, side: number, blink: boolean) => {
  if (look === "happy") {
    for (const s of [-1, 1]) line(g, [s * 6 - 3, y + 1.5, s * 6, y - 2, s * 6 + 3, y + 1.5], C.ink, 2.4);
    return;
  }
  if (look === "bitten") {
    for (const s of [-1, 1]) {
      line(g, [s * 6 - 2.6, y - 2.6, s * 6 + 2.6, y + 2.6], C.ink, 2.2);
      line(g, [s * 6 + 2.6, y - 2.6, s * 6 - 2.6, y + 2.6], C.ink, 2.2);
    }
    return;
  }
  const big = look === "scared" ? 4.7 : 3.1;
  for (const s of [-1, 1]) {
    if (blink) {
      line(g, [s * 6 - 3, y, s * 6 + 3, y], C.ink, 2);
      continue;
    }
    if (look === "scared") {
      oval(g, s * 6.2, y, big, big + 0.8);
      done(g, "#fff", 1.7);
    }
    g.fillStyle = C.ink;
    oval(g, s * 6 + side * 1.3, y, look === "scared" ? 2 : 2.6, look === "scared" ? 2.2 : 3.2);
    g.fill();
  }
};
const legs = (g: G, walk: number, trousers: string, shoe: string) => {
  const s = Math.sin(walk * Math.PI) * 4.5;
  for (const [x, d] of [
    [-5.5, s],
    [5.5, -s],
  ]) {
    limb(g, [x, -14, x, -5 - Math.max(0, d)], trousers, 7);
    oval(g, x + 0.5, -2.5 - Math.max(0, d), 5.6, 3.6);
    done(g, shoe, 2.2);
  }
};
/** Rosa, who only came to clean. */
export const rosa = (g: G, x: number, y: number, k: number, p: Pose, holds?: Item) => {
  const walk = p.walk ?? 0,
    side = p.side ?? 0,
    look = p.look ?? "calm",
    bob = Math.abs(Math.sin(walk * Math.PI)) * 2.5 + (look === "happy" ? Math.abs(Math.sin(p.time * 7)) * 7 : 0),
    air = Math.sin(p.time * 2.4) * 0.6;
  g.save();
  g.translate(x, y - (look === "happy" ? bob : 0));
  g.scale(k, k);
  legs(g, walk, C.overallD, "#fff");
  g.translate(0, -bob * 0.6);
  const up = look === "happy" || look === "bitten",
    hx = 13 + (up ? 4 : 0),
    hy = up ? -36 : -15 - air;
  if (holds) held(g, holds, hx + 1, hy);
  limb(g, [-9, -24, -hx, hy], "#e6f2ef", 6);
  /* the body */
  box(g, -10.5, -29, 21, 19, 7);
  done(g, C.overall);
  g.fillStyle = C.overallD;
  box(g, -5.5, -21, 11, 7, 2.5);
  g.fill();
  line(g, [-6, -28, -5, -21], C.overallD, 3);
  line(g, [6, -28, 5, -21], C.overallD, 3);
  limb(g, [9, -24, hx, hy], "#e6f2ef", 6);
  for (const s of [-1, 1]) {
    oval(g, s * hx, hy, 4.8);
    done(g, C.glove, 2.2);
  }
  /* the head: a bun, a scarf with a knot */
  g.translate(0, air);
  oval(g, -side * 2, -57, 6.5, 5.5);
  done(g, C.hair);
  oval(g, 0, -40, 15, 14);
  done(g, C.skin);
  g.save();
  oval(g, 0, -40, 13.7, 12.7);
  g.clip();
  g.fillStyle = C.hair;
  g.beginPath();
  g.moveTo(-16, -40);
  g.quadraticCurveTo(-11, -47, 0, -47.5);
  g.quadraticCurveTo(11, -47, 16, -40);
  g.lineTo(16, -60);
  g.lineTo(-16, -60);
  g.fill();
  g.restore();
  g.beginPath();
  g.moveTo(-15, -42);
  g.quadraticCurveTo(-13, -55, 0, -55.5);
  g.quadraticCurveTo(13, -55, 15, -42);
  g.quadraticCurveTo(0, -50, -15, -42);
  done(g, C.red);
  g.fillStyle = "#fff";
  for (const [a, b] of [
    [-8, -50],
    [0, -52],
    [8, -50],
  ]) {
    oval(g, a, b, 1.4);
    g.fill();
  }
  eyes(g, -38, look, side, p.time % 3.7 < 0.12);
  g.fillStyle = "rgba(255,90,90,.35)";
  for (const s of [-1, 1]) {
    oval(g, s * 9.5, -33, 2.8, 1.9);
    g.fill();
  }
  if (look === "scared" || look === "bitten") {
    oval(g, 0, -31.5, 2.7, 3.3);
    g.fillStyle = "#7c2036";
    g.fill();
  } else {
    g.beginPath();
    g.arc(side, -34, look === "happy" ? 4 : 3, 0.25, Math.PI - 0.25);
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
  }
  g.restore();
};
/** Tim, the trainee. Hid under a desk. */
export const tim = (g: G, x: number, y: number, k: number, p: Pose & { hiding?: boolean }) => {
  const walk = p.walk ?? 0,
    side = p.side ?? 0,
    look = p.look ?? "calm",
    shake = p.hiding ? Math.sin(p.time * 38) * 0.6 : 0;
  g.save();
  g.translate(x + shake, y - (look === "happy" ? Math.abs(Math.sin(p.time * 7 + 1)) * 7 : 0));
  g.scale(k, k);
  if (p.hiding) {
    /* on the floor, knees up */
    limb(g, [-6, -6, -10, -13, -5, -4], "#3d5a9e", 6);
    limb(g, [6, -6, 10, -13, 5, -4], "#3d5a9e", 6);
    g.translate(0, 9);
  } else legs(g, walk, "#3d5a9e", "#5a3a2a");
  box(g, -9.5, -28, 19, 18, 6);
  done(g, C.shirt);
  line(g, [0, -28, 0, -19], C.red, 3);
  box(g, -3.5, -19, 7, 6, 1.5);
  done(g, "#fff", 1.6);
  const hy = look === "happy" ? -36 : p.hiding ? -29 : -14;
  for (const s of [-1, 1]) {
    limb(g, [s * 8, -24, s * 13, p.hiding ? -21 : (hy - 24) / 2, s * (p.hiding ? 10 : 12), hy], C.shirt, 5);
    oval(g, s * (p.hiding ? 10 : 12), hy, 3.6);
    done(g, C.skin, 2);
  }
  oval(g, 0, -40, 13.5, 13);
  done(g, "#ffd0a8");
  g.beginPath();
  g.moveTo(-14, -41);
  g.quadraticCurveTo(-16, -56, -3, -55);
  g.lineTo(2, -59);
  g.lineTo(3, -54);
  g.quadraticCurveTo(16, -54, 14, -41);
  g.quadraticCurveTo(8, -48, 0, -46.5);
  g.quadraticCurveTo(-9, -46, -14, -41);
  done(g, "#ef8a2c");
  eyes(g, -38, look, side, p.time % 4.1 < 0.12);
  for (const s of [-1, 1]) {
    oval(g, s * 6.2, -38, 5.4);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.8;
    g.stroke();
  }
  if (look === "scared" || look === "bitten") line(g, [-3, -30, -1, -31.5, 1, -30, 3, -31.5], C.ink, 1.8);
  else line(g, [-3, -30.5, 0, -29, 3, -30.5], C.ink, 1.8);
  g.restore();
};
interface Dead {
  time: number;
  walk?: number;
  side?: number;
  up?: number;
  fast?: boolean;
  asleep?: boolean;
  /** 0 to 1: how close to a bite. */
  hungry?: number;
  /** Lies on his back, seeing stars. */
  out?: boolean;
}
/** An office zombie, or a jogger. `side` -1 or 1: which way he looks. */
export const zombie = (g: G, x: number, y: number, k: number, p: Dead) => {
  const walk = p.walk ?? 0,
    side = p.side || 1,
    cloth = p.fast ? C.run : C.suit,
    clothD = p.fast ? C.runD : C.suitD,
    sway = p.asleep || p.out ? 0 : Math.sin(p.time * (p.fast ? 6 : 2.2)) * 0.05,
    mouth = p.hungry ?? 0;
  g.save();
  g.translate(x, y);
  g.scale(k * side, k);
  if (p.out) {
    g.translate(-20, -9);
    g.rotate(Math.PI / 2 - 0.1);
    g.translate(0, 0);
  }
  g.rotate(sway);
  if (p.asleep) {
    /* sits on the floor, chin on his chest */
    limb(g, [-5, -7, 3, -3, 12, -3], clothD, 7);
    limb(g, [4, -7, 9, -4, 17, -3], clothD, 7);
    g.translate(0, 9 + Math.sin(p.time * 1.7) * 0.8);
  } else {
    legs(g, walk, clothD, p.fast ? "#fff" : "#3a2438");
    if (p.fast) for (const s of [-5.5, 5.5]) line(g, [s - 2, -8, s + 2, -8], "#fff", 2);
  }
  box(g, -10, -29, 20, 19, 5);
  done(g, cloth);
  if (p.fast) {
    line(g, [-8, -20, 8, -20], "#fff", 3);
    g.fillStyle = "#fff";
    box(g, -4, -27, 9, 6, 1);
    g.fill();
    g.fillStyle = C.ink;
    g.fillRect(-2, -25.5, 1.5, 3);
    g.fillRect(1.5, -25.5, 1.5, 3);
  } else {
    g.beginPath();
    g.moveTo(-4, -28);
    g.lineTo(5, -28);
    g.lineTo(0.5, -18);
    g.closePath();
    g.fillStyle = C.shirt;
    g.fill();
    line(g, [1, -27, 2.5, -20, 0, -16], C.red, 3);
    /* torn at the bottom */
    line(g, [-8, -11, -5, -14, -3, -11], C.ink, 1.8);
  }
  /* arms towards the food */
  if (p.asleep || p.out) {
    for (const s of [-1, 1]) {
      limb(g, [s * 9, -24, s * 13, -12], cloth, 6);
      oval(g, s * 13, -10, 4);
      done(g, C.dead, 2.2);
    }
  } else {
    const reach = 19 + mouth * 3,
      a = Math.sin(p.time * (p.fast ? 8 : 3)) * 1.8;
    for (const [o, b] of [
      [-23, a],
      [-19, -a],
    ]) {
      limb(g, [3, o - 1, reach - 5, o + b - 2], cloth, 6);
      oval(g, reach, o + b - 2.5, 4.2);
      done(g, C.dead, 2.2);
      line(g, [reach + 2.5, o + b - 4.5, reach + 5.5, o + b - 5.5], C.ink, 1.8);
      line(g, [reach + 3, o + b - 1.5, reach + 6, o + b - 1], C.ink, 1.8);
    }
  }
  /* the head, a little to one side */
  g.save();
  g.translate(1.5, -40);
  g.rotate(p.asleep ? 0.28 : -0.1 + Math.sin(p.time * 1.9) * 0.05);
  oval(g, 0, 0, 14.5, 13.5);
  done(g, C.dead);
  g.fillStyle = C.deadD;
  for (const [a, b, r] of [
    [-9, 4, 2.6],
    [-6, 7.5, 1.6],
    [9.5, -5, 2],
  ]) {
    oval(g, a, b, r);
    g.fill();
  }
  if (p.fast) {
    g.save();
    oval(g, 0, 0, 13.2, 12.2);
    g.clip();
    g.fillStyle = C.run;
    g.fillRect(-16, -10, 32, 5.5);
    g.restore();
    line(g, [-12, -9.5, 0, -11, 12, -9.5], C.ink, 1.8);
    line(g, [-13.5, -4.5, 0, -6, 13.5, -4.5], C.ink, 1.8);
    g.beginPath();
    for (const a of [-7, -2, 3, 8]) {
      g.moveTo(a - 3, -12);
      g.lineTo(a, -18 + Math.abs(a) * 0.3);
      g.lineTo(a + 3, -12);
    }
    done(g, "#7b4b2a", 2);
  } else {
    g.beginPath();
    g.moveTo(-13, -5);
    g.quadraticCurveTo(-13, -16, 1, -15.5);
    g.quadraticCurveTo(12, -15, 13, -6);
    g.quadraticCurveTo(8, -11, 3, -9);
    g.quadraticCurveTo(-4, -12, -13, -5);
    done(g, "#4d3a55", 2.2);
    line(g, [3, -15, 7, -20], C.ink, 2.2);
  }
  if (p.asleep) for (const s of [-4, 7]) line(g, [s - 3, 0, s, 1.5, s + 3, 0], C.ink, 2.2);
  else if (p.out)
    for (const s of [-4, 7]) {
      line(g, [s - 2.6, -2.6, s + 2.6, 2.6], C.ink, 2.2);
      line(g, [s + 2.6, -2.6, s - 2.6, 2.6], C.ink, 2.2);
    }
  else {
    oval(g, -3.5, -1, 5);
    done(g, "#fffbd0", 2);
    oval(g, 7.5, -1.5, 3.9);
    done(g, "#fffbd0", 2);
    g.fillStyle = C.red;
    oval(g, -2, -0.7, 1.9);
    g.fill();
    oval(g, 8.5, -1.3, 1.6);
    g.fill();
  }
  g.beginPath();
  const open = p.asleep ? 1.6 : 2.6 + mouth * 4;
  g.ellipse(3, 7, 5.5, open, 0, 0, 7);
  done(g, "#6b1f35", 2);
  if (!p.asleep) {
    g.fillStyle = "#fff";
    g.fillRect(-0.5, 7 - open, 2.6, 2.6);
    g.fillRect(4, 7 + open - 2.6, 2.4, 2.4);
  }
  g.restore();
  g.restore();
};
export const zzz = (g: G, x: number, y: number, time: number) => {
  g.font = "800 15px 'Baloo 2'";
  g.textAlign = "center";
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.5 + i * 0.5) % 1;
    g.globalAlpha = Math.sin(t * Math.PI);
    g.lineWidth = 4;
    g.strokeStyle = C.ink;
    g.strokeText("z", x + 6 + t * 10, y - t * 17);
    g.fillStyle = "#fff";
    g.fillText("z", x + 6 + t * 10, y - t * 17);
  }
  g.globalAlpha = 1;
};
/** Only stars above the head of somebody who met the mop. */
export const dizzy = (g: G, x: number, y: number, time: number) => {
  for (let i = 0; i < 3; i++) {
    const a = time * 5 + i * 2.1;
    star(g, x + Math.cos(a) * 14, y + Math.sin(a) * 5, 4.5);
  }
};
export const star = (g: G, x: number, y: number, r: number, c = C.gold) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.lineJoin = "round";
  done(g, c, 2);
};

/* ---------- things ---------- */
/** The mark that belongs to a key and its door: a round, a square or a three-cornered one. */
const mark = (g: G, k: "a" | "b" | "c", x: number, y: number, r: number) => {
  g.beginPath();
  if (k === "a") g.arc(x, y, r, 0, 7);
  else if (k === "b") g.roundRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, 1.5);
  else {
    g.moveTo(x, y - r * 1.15);
    g.lineTo(x + r * 1.15, y + r * 0.85);
    g.lineTo(x - r * 1.15, y + r * 0.85);
    g.closePath();
  }
};
/** One of the things to carry, about 36 wide, around x, y. */
export const thing = (g: G, i: Item, x: number, y: number, k = 1, time = 0) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineJoin = g.lineCap = "round";
  if (i === "mop") {
    g.rotate(0.7);
    limb(g, [0, -19, 0, 7], "#d99a55", 4);
    g.beginPath();
    g.moveTo(-5, 6);
    g.lineTo(5, 6);
    g.quadraticCurveTo(13, 14, 10, 19);
    g.quadraticCurveTo(6, 16, 5, 20);
    g.quadraticCurveTo(1, 16, -1, 20);
    g.quadraticCurveTo(-4, 16, -6, 20);
    g.quadraticCurveTo(-13, 16, -5, 6);
    done(g, "#f3f1ff");
    line(g, [-2, 10, -4, 15], "#b9b3d8", 1.8);
    line(g, [2, 10, 3, 15], "#b9b3d8", 1.8);
    box(g, -6, 3.5, 12, 5, 2);
    done(g, C.red, 2.2);
  } else if (i === "clock") {
    g.rotate(Math.sin(time * 40) * (time ? 0.12 : 0));
    line(g, [-7, 11, -11, 16], C.ink, 4);
    line(g, [7, 11, 11, 16], C.ink, 4);
    for (const s of [-1, 1]) {
      oval(g, s * 8.5, -11.5, 6, 4.6, s * 0.7);
      done(g, C.gold, 2.4);
    }
    line(g, [0, -13, 0, -18], C.ink, 3);
    oval(g, 0, 0, 13.5);
    done(g, C.red);
    oval(g, 0, 0, 9);
    done(g, "#fff", 2);
    line(g, [0, -5.5, 0, 0, 4, 2], C.ink, 2.2);
  } else {
    const [c, d] = KEY[i];
    g.rotate(-0.6);
    const shape = () => {
      line(g, [3, 0, 17, 0], C.ink, 8.5);
      line(g, [12, 0, 12, 6], C.ink, 8);
      line(g, [17, 0, 17, 7], C.ink, 8);
      mark(g, i, -6, 0, 10);
      done(g, c, 3);
      line(g, [4, 0, 17, 0], c, 4);
      line(g, [12, 0, 12, 6], c, 3.6);
      line(g, [17, 0, 17, 7], c, 3.6);
    };
    shape();
    mark(g, i, -6, 0, 4);
    done(g, d, 2.2);
  }
  g.restore();
};
const held = (g: G, i: Item, x: number, y: number) => {
  if (i === "mop") {
    g.save();
    g.translate(x, y - 6);
    g.rotate(-0.55);
    thing(g, i, 0, 0, 0.95);
    g.restore();
  } else thing(g, i, x + 4, y - 3, 0.62);
};
export const cabinet = (g: G, x: number, y: number) => {
  y -= 7;
  shadow(g, x, y + 21, 25);
  box(g, x - 21, y - 31, 42, 15, [5, 5, 0, 0]);
  done(g, "#d7dcec");
  box(g, x - 21, y - 18, 42, 40, [0, 0, 5, 5]);
  done(g, "#a9b3cf");
  for (const o of [-13, 4]) {
    box(g, x - 16, y + o, 32, 13, 2.5);
    done(g, "#c3cbe2", 2);
    line(g, [x - 5, y + o + 6.5, x + 5, y + o + 6.5], C.ink, 3);
  }
};
export const desk = (g: G, x: number, y: number, n: number) => {
  y -= 7;
  shadow(g, x, y + 21, 27);
  const kind = spot(n, 5);
  if (kind < 0.4) {
    /* a pot plant */
    g.strokeStyle = C.ink;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.46;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * 14, y - 6 + Math.sin(a) * 17, 13, 5.5, a, 0, 7);
      done(g, i % 2 ? "#3fae5e" : "#56c46f", 2.2);
    }
    g.beginPath();
    g.moveTo(x - 13, y - 1);
    g.lineTo(x + 13, y - 1);
    g.lineTo(x + 10, y + 21);
    g.lineTo(x - 10, y + 21);
    g.closePath();
    done(g, "#d9744a");
    box(g, x - 15, y - 5, 30, 8, 3);
    done(g, "#ec8a5c");
    return;
  }
  box(g, x - 25, y - 8, 50, 30, 4);
  done(g, "#9a5f38");
  box(g, x + 3, y - 1, 17, 19, 3);
  done(g, "#b97946", 2);
  line(g, [x + 9, y + 6, x + 14, y + 6], C.ink, 2.4);
  box(g, x - 28, y - 24, 56, 21, 5);
  done(g, "#c98a52");
  if (kind < 0.75) {
    box(g, x - 15, y - 42, 27, 21, 3);
    done(g, "#4b4468");
    box(g, x - 11.5, y - 38.5, 20, 13.5, 1.5);
    g.fillStyle = "#7fe3ff";
    g.fill();
    line(g, [x - 8, y - 34, x + 2, y - 34], "#fff", 2);
    line(g, [x - 8, y - 30, x + 5, y - 30], "#fff", 2);
    box(g, x + 15, y - 21, 7, 8, 1.5);
    done(g, "#fff", 2);
  } else {
    for (let i = 0; i < 4; i++) {
      box(g, x - 20 + (i % 2) * 2, y - 16 - i * 4, 22, 6, 1);
      done(g, i % 2 ? "#fff" : "#e8e2f4", 1.9);
    }
    oval(g, x + 15, y - 17, 6, 4.5);
    done(g, "#ff9d5c", 2);
  }
};
export const hole = (g: G, x: number, y: number) => {
  y -= 4;
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283,
      r = 25 - (i % 2) * 5 - spot(i, 4) * 3;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86);
  }
  g.closePath();
  g.lineJoin = "round";
  done(g, "#150a26", 3.4);
  g.save();
  g.clip();
  g.fillStyle = "#3b2550";
  g.translate(0, -7);
  g.fill();
  g.fillStyle = "#1d0f33";
  g.translate(0, 14);
  g.fill();
  g.restore();
  line(g, [x - 24, y - 6, x - 30, y - 9], C.ink, 2.4);
  line(g, [x + 21, y + 10, x + 28, y + 15], C.ink, 2.4);
};
/** The cabinet that fills a hole, seen from above. */
export const plugged = (g: G, x: number, y: number) => {
  hole(g, x, y);
  y -= 4;
  box(g, x - 20, y - 17, 40, 34, 4);
  done(g, "#b7c0d9");
  line(g, [x - 14, y - 11, x + 14, y - 11], "#dfe4f2", 3);
};
/** The stairs down, with the green light above them. */
export const stairs = (g: G, x: number, y: number, time: number, bar: boolean) => {
  y -= 5;
  box(g, x - 25, y - 21, 50, 46, 5);
  done(g, "#1c5b46");
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ["#7ff0ae", "#56cf8e", "#36a573", "#23805b"][i];
    g.fillRect(x - 21, y - 17 + i * 9.7, 42, 8.2);
  }
  g.strokeStyle = `rgba(127,255,180,${0.55 + Math.sin(time * 3) * 0.3})`;
  g.lineWidth = 3;
  box(g, x - 27.5, y - 23.5, 55, 51, 7);
  g.stroke();
  const b = Math.sin(time * 3) * 2;
  g.beginPath();
  g.moveTo(x - 6, y - 14 + b);
  g.lineTo(x + 6, y - 14 + b);
  g.lineTo(x + 6, y - 1 + b);
  g.lineTo(x + 14, y - 1 + b);
  g.lineTo(x, y + 14 + b);
  g.lineTo(x - 14, y - 1 + b);
  g.lineTo(x - 6, y - 1 + b);
  g.closePath();
  g.lineJoin = "round";
  done(g, "#fff");
  if (!bar) return;
  line(g, [x - 24, y - 24, x + 24, y + 24], C.ink, 9);
  line(g, [x - 24, y - 24, x + 24, y + 24], C.red, 4.5);
};

/* ---------- walls. They stand on the edge and are HIGH high ---------- */
/** On the edge above row y, from x0 to x1. */
export const wallAcross = (g: G, t: Theme, x0: number, x1: number, y: number) => {
  g.fillStyle = "rgba(20,8,45,.2)";
  g.fillRect(x0, y + 5, x1 - x0, 7);
  g.fillStyle = t.face;
  g.fillRect(x0, y - HIGH + 5, x1 - x0, HIGH);
  g.fillStyle = t.faceD;
  g.fillRect(x0, y - 1, x1 - x0, 6);
  g.fillStyle = t.top;
  g.fillRect(x0, y - HIGH - 5, x1 - x0, 10);
  line(g, [x0, y - HIGH - 5, x1, y - HIGH - 5], C.ink, 2.4);
  line(g, [x0, y - HIGH + 5, x1, y - HIGH + 5], C.ink, 2);
  line(g, [x0, y + 5, x1, y + 5], C.ink, 2.4);
};
/** Between two columns, seen from above, from y0 to y1. `foot`: it ends here, so its front shows. */
export const wallDown = (g: G, t: Theme, x: number, y0: number, y1: number, foot: boolean) => {
  g.fillStyle = "rgba(20,8,45,.16)";
  g.fillRect(x + 5, y0, 6, y1 - y0);
  g.fillStyle = t.top;
  g.fillRect(x - 5, y0 - HIGH - 5, 10, y1 - y0 + 10);
  line(g, [x - 5, y0 - HIGH - 5, x - 5, y1 - HIGH + 5], C.ink, 2.4);
  line(g, [x + 5, y0 - HIGH - 5, x + 5, y1 - HIGH + 5], C.ink, 2.4);
  if (foot) {
    box(g, x - 5, y1 - HIGH + 5, 10, HIGH, 0);
    done(g, t.face, 2.4);
  }
};
export const doorAcross = (g: G, k: "A" | "B" | "C" | "=", x: number, y: number) => {
  if (k === "=") {
    for (const [a, b, r] of [
      [0, -5, -0.09],
      [0, -16, 0.07],
      [0, 2, 0.03],
    ]) {
      g.save();
      g.translate(x + a, y + b - 3);
      g.rotate(r);
      box(g, -28, -5, 56, 10, 2);
      done(g, "#d99a55", 2.4);
      for (const s of [-22, 22]) {
        oval(g, s, 0, 1.6);
        g.fillStyle = C.ink;
        g.fill();
      }
      g.restore();
    }
    return;
  }
  const q = k.toLowerCase() as "a" | "b" | "c",
    [c, d] = KEY[q];
  box(g, x - 28, y - HIGH - 4, 56, HIGH + 9, 3);
  done(g, d);
  box(g, x - 28, y - HIGH - 6, 56, 9, 3);
  done(g, c);
  mark(g, q, x, y - 5, 6.5);
  done(g, "#fff", 2.4);
  oval(g, x, y - 5, 2);
  g.fillStyle = C.ink;
  g.fill();
};
export const doorDown = (g: G, k: "A" | "B" | "C" | "=", x: number, y: number) => {
  if (k === "=") {
    for (const [b, r] of [
      [-17, 0.1],
      [2, -0.12],
      [18, 0.05],
    ]) {
      g.save();
      g.translate(x, y + b - 14);
      g.rotate(r);
      box(g, -12, -5.5, 24, 11, 2);
      done(g, "#d99a55", 2.4);
      for (const s of [-7, 7]) {
        oval(g, s, 0, 1.6);
        g.fillStyle = C.ink;
        g.fill();
      }
      g.restore();
    }
    return;
  }
  const q = k.toLowerCase() as "a" | "b" | "c",
    [c, d] = KEY[q];
  box(g, x - 7, y - 28 - HIGH + 4, 14, 49 + HIGH, 3);
  done(g, d);
  box(g, x - 7, y - 28 - HIGH + 2, 14, 54, 3);
  done(g, c);
  mark(g, q, x, y - 18, 7.5);
  done(g, "#fff", 2.4);
  oval(g, x, y - 18, 2.2);
  g.fillStyle = C.ink;
  g.fill();
};
/** The marks of the sliding doors: a star and a moon, unlike those of the keys. */
export const SLIDE = { "1": ["#37d6c4", "#137f86"], "2": ["#c58bff", "#7440b8"] } as const;
const sign = (g: G, k: "1" | "2", x: number, y: number, r: number, c = "#fff") => {
  if (k === "1") return star(g, x, y, r * 1.2, c);
  g.beginPath();
  g.arc(x, y, r, 0.9, 5.4);
  g.quadraticCurveTo(x - r * 0.75, y, x + r * 0.62, y + r * 0.78);
  g.closePath();
  g.lineJoin = "round";
  done(g, c, 2);
};
/** The mat of a sliding door. `down` from 0 to 1: how much somebody stands on it. */
export const mat = (g: G, k: "1" | "2", x: number, y: number, down: number) => {
  const [c, d] = SLIDE[k],
    h = 4 * (1 - down);
  y += 2;
  g.fillStyle = "rgba(20,8,45,.25)";
  box(g, x - 25, y - 20, 50, 45, 7);
  g.fill();
  box(g, x - 25, y - 23, 50, 45, 7);
  done(g, d);
  box(g, x - 25, y - 23 - h, 50, 45, 7);
  done(g, c);
  box(g, x - 20, y - 18 - h, 40, 35, 4);
  g.strokeStyle = down > 0.5 ? "#fff" : d;
  g.lineWidth = 2.4;
  g.setLineDash([5, 4]);
  g.stroke();
  g.setLineDash([]);
  sign(g, k, x, y - h, 10, down > 0.5 ? "#fff6b0" : "#fff");
};
/** Sliding doors of glass. `open` from 0 to 1: how far the two halves are in the wall. */
export const slideAcross = (g: G, k: "1" | "2", x: number, y: number, open: number) => {
  const [c, d] = SLIDE[k],
    w = 28 * (1 - open * 0.78);
  g.fillStyle = d;
  g.fillRect(x - 28, y + 1, 56, 4);
  for (const s of [-1, 1]) {
    const a = s < 0 ? x - 28 : x + 28 - w;
    box(g, a, y - HIGH - 5, w, HIGH + 10, 2);
    done(g, "rgba(190,240,255,.88)", 2.2);
    box(g, a, y - HIGH - 7, w, 8, 2);
    done(g, c, 2.2);
  }
  if (open < 0.5) sign(g, k, x, y - 4, 7);
};
export const slideDown = (g: G, k: "1" | "2", x: number, y: number, open: number) => {
  const [c, d] = SLIDE[k],
    h = 27 * (1 - open * 0.78);
  y -= HIGH + 2;
  g.fillStyle = d;
  g.fillRect(x - 3, y - 25 + HIGH, 6, 56);
  box(g, x - 6, y - 26, 12, h, 2);
  done(g, c, 2.2);
  box(g, x - 6, y + 28 - h, 12, h, 2);
  done(g, c, 2.2);
  box(g, x - 6, y + 28, 12, HIGH, 2);
  done(g, "rgba(190,240,255,.88)", 2.2);
  if (open < 0.5) sign(g, k, x, y + 1, 7.5);
};
/** Where a step ends in somebody's teeth. */
export const bite = (g: G, x: number, y: number, time: number) => {
  const k = 1 + Math.sin(time * 6) * 0.05;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.fillStyle = "rgba(232,65,60,.3)";
  box(g, -25, -25, 50, 50, 10);
  g.fill();
  g.strokeStyle = C.red;
  g.lineWidth = 3;
  g.setLineDash([8, 6]);
  g.stroke();
  g.setLineDash([]);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(-15, s * 13);
    g.quadraticCurveTo(0, s * 17, 15, s * 13);
    g.lineTo(11, s * 4);
    g.lineTo(6, s * 10);
    g.lineTo(0, s * 3);
    g.lineTo(-6, s * 10);
    g.lineTo(-11, s * 4);
    g.closePath();
    g.lineJoin = "round";
    done(g, "#fff", 2.4);
  }
  g.restore();
};
/** The finger of the ad and of the hint. */
export const hand = (g: G, x: number, y: number, press: number) => {
  g.save();
  g.translate(x, y);
  g.scale(1.15 - press * 0.12, 1.15 - press * 0.12);
  g.rotate(-0.35);
  g.beginPath();
  g.moveTo(-6, 4);
  g.quadraticCurveTo(-6, -5, 0, -5);
  g.quadraticCurveTo(6, -5, 6, 4);
  g.lineTo(6, 19);
  g.quadraticCurveTo(21, 20, 22, 28);
  g.lineTo(20, 45);
  g.quadraticCurveTo(18, 54, 6, 54);
  g.quadraticCurveTo(-6, 54, -11, 45);
  g.lineTo(-19, 32);
  g.quadraticCurveTo(-18, 24, -11, 28);
  g.lineTo(-6, 33);
  g.closePath();
  g.lineJoin = "round";
  done(g, "#fff", 3.4);
  line(g, [11, 24, 11, 31], C.ink, 2.2);
  line(g, [16, 25.5, 16, 31], C.ink, 2.2);
  g.restore();
};
