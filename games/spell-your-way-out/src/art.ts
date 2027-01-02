// The brush, the people and the animals. Everything is drawn in code, on a canvas.
export type G = CanvasRenderingContext2D;
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  red: "#ff5c49",
  redD: "#c93a35",
  skin: "#fff4e2",
  wood: "#c98d52",
  woodD: "#9c6535",
  woodL: "#e2ad70",
  iron: "#7d7ba3",
  ironL: "#c6ccdf",
  green: "#6fb85c",
  greenD: "#4c8f45",
  blue: "#5aa0e8",
  water: "#3f93d8",
  pink: "#f59ac0",
  cream: "#fff6df",
  brown: "#8a5a3c",
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const spot = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
};
export const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 3) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
export const done = (g: G, fill: string | CanvasGradient, w = 2.4) => {
  g.fillStyle = fill;
  g.fill();
  if (!w) return;
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.lineJoin = "round";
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
/** A line with an edge. */
export const rod = (g: G, p: number[], c: string, w = 4) => {
  line(g, p, C.ink, w + 3.4);
  line(g, p, c, w);
};
export const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
export const curve = (g: G, d: string, x = 0, y = 0, fill: string | null = null, w = 2.4, c = C.ink) => {
  const p = new Path2D(d);
  g.save();
  g.translate(x, y);
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (w) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = "round";
    g.stroke(p);
  }
  g.restore();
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

/* ---------- people: x is the middle, y the floor, about 74 high ---------- */
export interface Look {
  shirt: string;
  stripes?: string;
  hat?: "cap" | "cook" | "pirate" | "beret" | "veil" | "bun" | "old" | "dark" | "band" | "helmet" | "his" | "bobble";
  hatC?: string;
  beard?: string;
  tash?: string;
  skirt?: string;
  wide?: number;
  size?: number;
  shades?: boolean;
  patch?: boolean;
  skin?: string;
}
export const LOOKS: Record<string, Look> = {
  hero: { shirt: "#ff9d3c", stripes: "#fff4e2" },
  /** With the hat that isn't his, and with the one that is. */
  hatted: { shirt: "#ff9d3c", stripes: "#fff4e2", hat: "his" },
  own: { shirt: "#ff9d3c", stripes: "#fff4e2", hat: "bobble" },
  guard: { shirt: "#4b62b4", hat: "cap", hatC: "#34478f", tash: "#6b4128", wide: 1.5 },
  cook: { shirt: "#ffffff", hat: "cook", tash: "#c2602c", wide: 1.6 },
  man: { shirt: "#7fa35c", tash: "#23123b" },
  agent: { shirt: "#2b2440", hat: "dark", hatC: "#2b2440", shades: true },
  lad: { shirt: "#5aa0e8", hat: "band", hatC: "#e4574f", size: 0.72 },
  pal: { shirt: "#8fd06a", stripes: "#fff4e2" },
  mate: { shirt: "#3aa79f", stripes: "#fff4e2" },
  father: { shirt: "#8a6fb0", hat: "old", beard: "#e6e4ef", wide: 1.2 },
  bride: { shirt: "#ffffff", hat: "veil", skirt: "#ffffff" },
  pirate: { shirt: "#c93a35", stripes: "#fff4e2", hat: "pirate", beard: "#2b2440", patch: true },
  painter: { shirt: "#5aa0e8", hat: "beret", hatC: "#c93a35", tash: "#23123b" },
  sumo: { shirt: "#f3c19b", hat: "bun", wide: 2.9 },
  seasick: { shirt: "#3f6f9c", hat: "band", hatC: "#23123b", beard: "#d8d4e4", wide: 1.4, skin: "#a9c97a" },
  ferryman: { shirt: "#3f6f9c", hat: "band", hatC: "#23123b", beard: "#d8d4e4", wide: 1.4 },
  keeper: { shirt: "#e8b23a", hat: "band", hatC: "#c93a35", beard: "#e6e4ef", wide: 1.3 },
  troll: { shirt: "#7a5a3c", skin: "#9ac46a", beard: "#5f8f45", wide: 2.6, size: 1.2 },
  aunt: { shirt: "#d86a9a", hat: "bun", skirt: "#d86a9a", wide: 1.5 },
  woman: { shirt: "#4fa39a", hat: "bun", skirt: "#4fa39a" },
  piper: { shirt: "#c93a35", hat: "beret", hatC: "#4c8f45", tash: "#c2602c", skirt: "#4c8f45" },
  /** He has the bobble hat. That is where it went. */
  director: { shirt: "#3b3553", hat: "bobble", tash: "#e6e4ef", wide: 1.9 },
  boss: { shirt: "#3b3553", hat: "his", tash: "#e6e4ef", wide: 1.9 },
  bare: { shirt: "#3b3553", tash: "#e6e4ef", wide: 1.9 },
  farmer: { shirt: "#7f9a4c", hat: "old", tash: "#c2602c", wide: 1.5 },
  baker: { shirt: "#ffffff", hat: "cook", tash: "#e6e4ef", wide: 2 },
  seller: { shirt: "#b8643c", hat: "bun", skirt: "#b8643c", wide: 1.5 },
  toll: { shirt: "#3aa79f", hat: "cap", hatC: "#1f6f69", tash: "#23123b", wide: 1.3 },
  elf: { shirt: "#4c8f45", hat: "beret", hatC: "#c93a35", size: 0.66 },
  mum: { shirt: "#7d5ab8", hat: "bun", skirt: "#7d5ab8", wide: 1.3, size: 0.95 },
  singer: { shirt: "#c04a8a", hat: "helmet", skirt: "#c04a8a", wide: 1.7 },
};
export type Pose =
  | "stand"
  | "walk"
  | "sneak"
  | "sit"
  | "sleep"
  | "carry"
  | "up"
  | "reach"
  | "shrug"
  | "climb"
  | "hop"
  | "kneel"
  | "fall"
  | "flat"
  | "folded"
  | "laugh"
  | "row";
export type Mood = "fine" | "happy" | "sad" | "wow" | "angry" | "asleep" | "love" | "dizzy" | "sly" | "sing";
export interface Body {
  look: string;
  x: number;
  y: number;
  /** 1 looks right, -1 left. */
  face: number;
  pose: Pose;
  mood: Mood;
  /** Seconds, for the movement. */
  t: number;
  rot?: number;
  size?: number;
  /** A thing on the head, and one in the hands. */
  wear?: string;
  hold?: string;
  tint?: string;
  hide?: boolean;
  nose?: number;
}
const eyes = (g: G, mood: Mood, t: number, y: number) => {
  const blink = (t * 0.7) % 3.3 < 0.12;
  for (const s of [-1, 1]) {
    const x = 3 + s * 4.6;
    if (mood === "asleep" || blink) line(g, [x - 2.4, y, x, y + 1.4, x + 2.4, y], C.ink, 1.8);
    else if (mood === "happy" || mood === "sing") line(g, [x - 2.4, y + 1, x, y - 1.6, x + 2.4, y + 1], C.ink, 2);
    else if (mood === "dizzy") {
      line(g, [x - 2, y - 2, x + 2, y + 2], C.ink, 1.8);
      line(g, [x + 2, y - 2, x - 2, y + 2], C.ink, 1.8);
    } else if (mood === "love") {
      curve(g, "M0 3C-5 -1-3-4 0-1.500C3-4 5-1 0 3Z", x, y, C.red, 1);
    } else {
      const wide = mood === "wow" ? 3.4 : 1.9;
      oval(g, x, y, wide, wide * 1.25);
      if (mood === "wow") {
        done(g, "#fff", 1.5);
        oval(g, x + 0.6, y, 1.4);
      }
      g.fillStyle = C.ink;
      g.fill();
      if (mood === "angry") line(g, [x - 3 * s, y - 3.8, x + 3 * s, y - 5.8], C.ink, 2);
      if (mood === "sly") line(g, [x - 3, y - 2.6, x + 3, y - 2.6], C.ink, 2);
      if (mood === "sad") line(g, [x - 3 * s, y - 6, x + 3 * s, y - 4.2], C.ink, 1.6);
    }
  }
};
const mouth = (g: G, mood: Mood, y: number, t: number) => {
  const x = 3;
  if (mood === "wow") {
    oval(g, x, y + 1, 2.4, 3);
    done(g, "#8f2b3a", 1.4);
  } else if (mood === "sing") {
    oval(g, x, y + 1, 4, 3.4 + Math.sin(t * 9) * 1.6);
    done(g, "#8f2b3a", 1.6);
  } else if (mood === "happy" || mood === "love") {
    g.beginPath();
    g.arc(x, y - 1.5, 4.6, 0.15, Math.PI - 0.15);
    g.closePath();
    done(g, "#8f2b3a", 1.5);
  } else if (mood === "sad" || mood === "angry" || mood === "dizzy")
    line(g, [x - 3.4, y + 2, x, y, x + 3.4, y + 2], C.ink, 1.8);
  else if (mood === "sly") line(g, [x - 3, y + 1, x + 1, y + 1.8, x + 4.4, y - 0.6], C.ink, 1.8);
  else if (mood === "asleep") {
    oval(g, x, y + 1, 1.8 + Math.sin(t * 2.2) * 0.8);
    done(g, "#8f2b3a", 1.2);
  } else line(g, [x - 2.6, y + 0.6, x, y + 1.6, x + 2.8, y + 0.4], C.ink, 1.8);
};
/** His own hat. */
export const bobble = (g: G) => {
  curve(g, "M-13 -5C-15 -24 15 -24 13 -5Z", 0, 0, "#ff9d3c");
  line(g, [-9, -13, 9, -13], C.cream, 3.4);
  box(g, -15, -9, 30, 6, 3);
  done(g, C.cream, 2.2);
  oval(g, 0, -21, 5);
  done(g, C.cream, 2.2);
};
export const head = (g: G, l: Look, mood: Mood, t: number, nose = 0, tint?: string) => {
  if (l.hat === "bun") {
    oval(g, 0, -15, 5, 4);
    done(g, "#23123b", 1.8);
  }
  if (l.hat === "veil") {
    curve(g, "M-4 -16C-20 -12 -22 14 -20 30L-4 26Z", 0, 0, "#ffffffcc", 1.8);
  }
  oval(g, 0, 0, 13.5, 13);
  done(g, tint ?? l.skin ?? C.skin, 2.8);
  if (l.beard) curve(g, "M-9 4C-8 18 12 19 13 3C8 8 -4 8 -9 4Z", 0, 0, l.beard, 1.6);
  eyes(g, mood, t, -1);
  if (l.shades) {
    box(g, -4.5, -4, 8, 6, 2);
    done(g, C.ink, 0);
    box(g, 5, -4, 8, 6, 2);
    done(g, C.ink, 0);
    line(g, [-12, -3, 12, -3], C.ink, 2);
  }
  if (l.patch) {
    line(g, [-12, -7, 13, 2], C.ink, 1.8);
    oval(g, 7.6, -1, 4, 4);
    done(g, C.ink, 0);
  }
  mouth(g, mood, 6, t);
  if (l.tash) curve(g, "M3 4C-1 1 -6 3 -8 7C-4 8 0 7 3 5C6 7 10 8 13 6C11 2 7 1 3 4Z", 0, 0, l.tash, 1.2);
  if (nose) {
    oval(g, 6, 2, nose);
    done(g, C.red, 1.8);
  }
  if (l.hat === "cap") {
    curve(g, "M-13 -6C-14 -18 12 -20 13 -7Z", 0, 0, l.hatC!, 2.4);
    curve(g, "M4 -8C10 -10 18 -8 20 -4C14 -5 8 -5 4 -5Z", 0, 0, C.ink, 1.6);
    oval(g, 3, -12, 2.6);
    done(g, C.gold, 1.3);
  }
  if (l.hat === "cook") {
    for (const [a, b, r] of [
      [-7, -21, 7],
      [7, -21, 7],
      [0, -25, 8],
    ]) {
      oval(g, a, b, r);
      done(g, "#fff", 2);
    }
    box(g, -10, -19, 20, 10, 2);
    done(g, "#fff", 2);
  }
  if (l.hat === "dark" || l.hat === "old") {
    const c = l.hat === "dark" ? "#2b2440" : "#7a6a5a";
    box(g, -10, -21, 20, 12, [5, 5, 0, 0]);
    done(g, c, 2);
    line(g, [-10, -12, 10, -12], l.hat === "dark" ? "#fff" : C.redD, 2);
    box(g, -17, -10.5, 34, 4.5, 2);
    done(g, c, 2);
  }
  if (l.hat === "pirate") {
    curve(g, "M-18 -7C-12 -12 -10 -24 0 -24C10 -24 12 -12 18 -7C8 -11 -8 -11 -18 -7Z", 0, 0, "#2b2440", 2.2);
    words(g, "x", 0, -11, 13, "#fff", 0);
  }
  if (l.hat === "beret") curve(g, "M-15 -8C-17 -19 14 -22 15 -10C8 -8 -8 -6 -15 -8Z", 0, 0, l.hatC!, 2.2);
  if (l.hat === "his") {
    box(g, -10.5, -33, 21, 21, [3, 3, 0, 0]);
    done(g, "#3a3152");
    line(g, [-10, -17, 10, -17], C.red, 4);
    box(g, -19, -13.5, 38, 6, 3);
    done(g, "#3a3152");
  }
  if (l.hat === "bobble") bobble(g);
  if (l.hat === "band") line(g, [-12, -5, 0, -8, 12, -5], l.hatC!, 4);
  if (l.hat === "helmet") {
    curve(g, "M-13 -5C-13 -20 13 -20 13 -5Z", 0, 0, "#e8c24a", 2.2);
    curve(g, "M-12 -10C-20 -12 -20 -20 -18 -24C-14 -20 -11 -18 -9 -16Z", 0, 0, "#fff", 1.8);
    curve(g, "M12 -10C20 -12 20 -20 18 -24C14 -20 11 -18 9 -16Z", 0, 0, "#fff", 1.8);
    line(g, [-13, 2, -17, 20], "#ffd76a", 5);
  }
};
/** Where the hands are for a pose, from the feet. */
export const hands = (b: Body): [number, number, number, number] => {
  const t = b.t,
    s = Math.sin(t * 11);
  switch (b.pose) {
    case "walk":
      return [-10 + s * 5, -26, 10 + s * 5, -26];
    case "sneak":
      return [4, -36, 15, -38 + Math.sin(t * 7) * 2];
    case "carry":
      return [15, -38, 21, -36];
    case "up":
      return [-9, -76, 11, -76];
    case "reach":
      return [-8, -28, 25, -40];
    case "shrug":
      return [-20, -42, 20, -42];
    case "climb":
      return [6, -58 + s * 7, 9, -58 - s * 7];
    case "hop":
      return [-15, -48 + s * 3, 17, -48 - s * 3];
    case "kneel":
      return [12, -30, 18, -34];
    case "fall":
      return [-20, -58 + s * 6, 20, -58 - s * 6];
    case "folded":
      return [10, -32, -6, -32];
    case "laugh":
      return [6, -26, 9, -24];
    case "sit":
      return [8, -20, 14, -20];
    case "sleep":
      return [6, -18, -4, -16];
    case "row":
      return [12 + Math.sin(t * 4) * 7, -30, 14 + Math.sin(t * 4) * 7, -28];
    default:
      return [-12, -25, 12, -25];
  }
};
export const person = (g: G, b: Body, wear?: (g: G) => void) => {
  if (b.hide) return;
  const l = LOOKS[b.look],
    k = (b.size ?? 1) * (l.size ?? 1),
    s = Math.sin(b.t * 11),
    wide = l.wide ?? 1,
    low = b.pose === "sit" || b.pose === "sleep" || b.pose === "row" ? 16 : b.pose === "kneel" ? 11 : 0;
  g.save();
  g.translate(b.x, b.y);
  g.scale(b.face * k, k);
  if (b.pose === "flat") {
    g.translate(-30, -9);
    g.rotate(-Math.PI / 2);
  }
  if (b.rot) {
    g.translate(0, -38);
    g.rotate(b.rot);
    g.translate(0, 38);
  }
  const jump = b.pose === "hop" ? -Math.abs(s) * 9 : b.pose === "laugh" ? -Math.abs(Math.sin(b.t * 15)) * 3 : 0;
  g.translate(0, jump);
  const hip = -22 + low,
    neck = -44 + low,
    limb = (p: number[]) => line(g, p, C.ink, 4.4);
  /* legs */
  if (b.pose === "walk" || b.pose === "sneak") {
    const w = b.pose === "sneak" ? Math.sin(b.t * 7) * 11 : s * 11;
    for (const q of [1, -1])
      limb([0, hip, q * w * 0.6 + 2, hip / 2 - 1, q * w, -Math.max(0, -q * Math.cos(b.t * 11) * 5)]);
  } else if (low === 16) for (const q of [0, 6]) limb([0, hip, 13 + q, hip - 6, 17 + q, -1]);
  else if (b.pose === "kneel") {
    limb([0, hip, 11, hip, 12, 0]);
    limb([0, hip, -3, -1, -13, -1]);
  } else if (b.pose === "hop") {
    limb([0, hip, 3, -10, 0, 0]);
    limb([0, hip, 11, -18, 4, -12]);
  } else if (b.pose === "climb" || b.pose === "fall") {
    limb([0, hip, 8, -13 + s * 4, 3, -2 + s * 5]);
    limb([0, hip, -6, -12 - s * 4, -4, -s * 5]);
  } else {
    limb([0, hip, -6 * wide, 0, -2 * wide, 0]);
    limb([0, hip, 6 * wide, 0, 10 * wide, 0]);
  }
  /* body */
  const [ax, ay, bx, by] = hands(b),
    sh = neck + 4;
  limb([-3 * wide, sh + 2, (ax - 3) / 2 - (b.pose === "carry" ? 0 : 3), (ay + low + sh) / 2 + 4, ax, ay + low]);
  if (l.skirt) {
    poly(g, [-5, neck + 6, 5, neck + 6, 15 * Math.min(1.3, wide), -5, -15 * Math.min(1.3, wide), -5]);
    done(g, l.skirt);
  }
  box(g, -7 * wide, neck, 14 * wide, 25, 6);
  done(g, b.tint ?? l.shirt, 2.6);
  if (l.stripes && !b.tint) {
    g.save();
    box(g, -7 * wide + 1.3, neck + 1.3, 14 * wide - 2.6, 22.4, 5);
    g.clip();
    g.fillStyle = l.stripes;
    for (let i = 0; i < 3; i++) g.fillRect(-20, neck + 4 + i * 8, 40, 4);
    g.restore();
  }
  if (b.look === "guard") {
    line(g, [-7 * wide + 2, neck + 18, 7 * wide - 2, neck + 18], C.ink, 3);
    oval(g, 2, neck + 18, 2.6);
    done(g, C.gold, 1.2);
  }
  if (b.look === "sumo") {
    line(g, [-18, neck + 21, 18, neck + 21], "#5b62c0", 6);
  }
  /* head */
  g.save();
  g.translate(
    b.pose === "sleep" ? 4 : 0,
    neck - 11 + (b.pose === "walk" ? -Math.abs(s) * 1.5 : Math.sin(b.t * 2.4) * 0.6),
  );
  if (b.pose === "sleep") g.rotate(0.3 + Math.sin(b.t * 2.2) * 0.04);
  if (b.pose === "laugh") g.rotate(-0.3);
  head(g, l, b.mood, b.t, b.nose, b.tint && b.tint !== l.shirt ? b.tint : undefined);
  wear?.(g);
  g.restore();
  limb([3 * wide, sh + 2, (bx + 3) / 2 + (b.pose === "carry" ? 0 : 3), (by + low + sh) / 2 + 4, bx, by + low]);
  g.restore();
};

/* ---------- animals: the middle at 0, the feet at 0, they look right ---------- */
export const dog = (
  g: G,
  x: number,
  y: number,
  face: number,
  pose: "sit" | "run" | "eat" | "sleep" | "bark",
  t: number,
) => {
  const s = Math.sin(t * 13),
    c = "#a9744c";
  g.save();
  g.translate(x, y);
  g.scale(face, 1);
  if (pose === "run") for (const q of [-13, -8, 9, 14]) line(g, [q, -12, q + s * 7 * (q % 2 ? 1 : -1), 0], C.ink, 5);
  else for (const q of [-13, 10]) line(g, [q, -10, q + 1, 0], C.ink, 5.5);
  line(g, [-18, -20, -27, -29 + Math.sin(t * (pose === "sleep" ? 1 : 12)) * 5], C.ink, 5);
  oval(g, -1, -17, 20, 11);
  done(g, c);
  line(g, [8, -25, 13, -16], C.redD, 5);
  const hy = pose === "eat" ? -12 : pose === "sleep" ? -13 : -33 + (pose === "bark" ? s * 2 : 0);
  g.translate(17, hy);
  oval(g, 0, 0, 12, 11);
  done(g, c);
  oval(g, 9, 4, 8, 6);
  done(g, "#e2b48a", 2);
  oval(g, 15, 1, 3.2, 2.6);
  done(g, C.ink, 0);
  curve(g, "M-7 -8C-16 -8 -16 8 -10 9C-6 8 -5 -2 -7 -8Z", 0, 0, "#7a4a2e", 2);
  if (pose === "sleep" || pose === "eat") line(g, [1, -2, 3.5, -1, 6, -2], C.ink, 2);
  else {
    oval(g, 3, -3, 2);
    done(g, C.ink, 0);
    if (pose === "bark") {
      line(g, [0, -8, 6, -6], C.ink, 2);
      oval(g, 9, 9, 5, 3 + s * 2);
      done(g, "#8f2b3a", 1.6);
    }
  }
  g.restore();
};
/** Small round animals: a body, ears and a face, in other colours. */
export const critter = (
  g: G,
  o: {
    c: string;
    w?: number;
    h?: number;
    ear?: "round" | "long" | "point";
    tail?: string;
    nose?: string;
    legs?: number;
    belly?: string;
  },
  t: number,
  s = 1,
) => {
  const w = o.w ?? 15,
    h = o.h ?? 11,
    m = Math.sin(t * 14) * 3;
  g.save();
  g.scale(s, s);
  const legs = o.legs ?? 6;
  for (const q of [-w * 0.55, w * 0.5]) line(g, [q, -legs, q + m * (q > 0 ? 1 : -1), 0], C.ink, 3.6);
  if (o.tail) curve(g, o.tail, -w, -legs - h * 0.7, null, 3.2);
  oval(g, 0, -legs - h * 0.8, w, h);
  done(g, o.c);
  g.translate(w * 0.85, -legs - h * 1.35);
  if (o.ear === "long")
    for (const q of [-3, 3]) {
      oval(g, q, -14, 3, 10, q * 0.05);
      done(g, o.c, 2);
    }
  if (o.ear === "round")
    for (const q of [-6, 5]) {
      oval(g, q, -7, 4.5);
      done(g, o.c, 2);
    }
  if (o.ear === "point")
    for (const q of [-6, 4]) {
      poly(g, [q - 3, -4, q, -13, q + 4, -5]);
      done(g, o.c, 2);
    }
  oval(g, 0, 0, h * 0.85, h * 0.78);
  done(g, o.c);
  if (o.nose) {
    oval(g, h * 0.62, 2, 4, 3.4);
    done(g, o.nose, 1.6);
  }
  oval(g, 1.5, -2, 1.7);
  done(g, C.ink, 0);
  g.restore();
};
