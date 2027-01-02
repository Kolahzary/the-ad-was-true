// The people, the bear, trees, houses and goods, drawn in code. One cell is 40 wide. Things stand with their feet at (x, y).
import { figures, t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, mix, oval, poly, rod, spot, words, type G } from "./brush.ts";
import type { Good, Kind } from "./rules.ts";
export const U = 40;
const TAU = Math.PI * 2;
export const shade = (g: G, x: number, y: number, rx: number, ry = rx * 0.4) => {
  oval(g, x, y, rx, ry);
  g.fillStyle = "rgba(60,60,130,.2)";
  g.fill();
};

/* ---------- goods ---------- */
export const good = (g: G, k: Good, x: number, y: number, s = 1, turn = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(s, s);
  if (k === "log") {
    box(g, -12, -4, 24, 8, 4);
    done(g, C.wood, 2);
    line(g, [-6, -1, 2, -1], C.woodD, 1.3);
    oval(g, 9, 0, 3.2, 4);
    done(g, C.woodL, 1.8);
    oval(g, 9, 0, 1, 1.4);
    g.fillStyle = C.woodD;
    g.fill();
  } else if (k === "plank") {
    box(g, -13, -3.4, 26, 6.8, 1.5);
    done(g, C.plank, 2);
    line(g, [-8, 0.4, 5, 0.4], "#cf9a55", 1.3);
  } else if (k === "chair") {
    line(g, [-6, 6, -6, -9], C.ink, 5);
    line(g, [6, 6, 6, -2], C.ink, 5);
    line(g, [-6, 6, -6, -9], "#e2574c", 2.2);
    line(g, [6, 6, 6, -2], "#e2574c", 2.2);
    box(g, -8, -3, 16, 5, 2);
    done(g, "#ff8a72", 1.8);
    box(g, -8.5, -11, 5, 9, 2);
    done(g, "#ff8a72", 1.8);
  } else {
    const c = k === "fish" ? "#7fc4ee" : "#e9a13a",
      d = k === "fish" ? "#4a90c8" : "#b56a18";
    poly(g, [-7, 0, -13, -5, -13, 5]);
    done(g, d, 1.8);
    g.beginPath();
    g.moveTo(-9, 0);
    g.quadraticCurveTo(0, -9, 11, 0);
    g.quadraticCurveTo(0, 9, -9, 0);
    done(g, c, 2);
    line(g, [2, -4, 1, 0, 2, 4], d, 1.4);
    oval(g, 6.5, -1, 1.1);
    g.fillStyle = C.ink;
    g.fill();
    if (k === "smoked") line(g, [-4, -2, -2, 2, 0, -2], "#8a4a10", 1.2);
  }
  g.restore();
};
export const HIGH: Record<Good, number> = { log: 7, plank: 5.4, chair: 13, fish: 6, smoked: 6 };
/** A pile that lies on the ground: rows of three. */
export const heap = (g: G, k: Good, n: number, x: number, y: number) => {
  const per = k === "chair" ? 3 : 2;
  for (let i = 0; i < Math.min(n, 24); i++) {
    const row = Math.floor(i / per),
      a = i % per;
    good(
      g,
      k,
      x + (a - (per - 1) / 2) * (k === "chair" ? 17 : 25) + (spot(i, 3) - 0.5) * 3,
      y - 4 - row * HIGH[k] * 0.95,
      0.95,
      (spot(i, 7) - 0.5) * 0.14,
    );
  }
};
export const coin = (g: G, x: number, y: number, r = 7) => {
  oval(g, x, y, r, r);
  done(g, C.gold, 2);
  oval(g, x, y, r * 0.5, r * 0.55);
  g.strokeStyle = C.goldD;
  g.lineWidth = 1.6;
  g.stroke();
};

/* ---------- trees ---------- */
/** v: 0 to 3, the shape. */
/** A tree. `shut`: one that can't be chopped, pale and far away under its snow. */
export const pine = (g: G, v: number, x = 0, y = 0, k = 1, shut = false) => {
  const [dark, light, wood, ink] = shut ? [C.farD, C.far, C.farW, C.farI] : [C.pine, C.pineL, C.woodD, C.ink];
  g.save();
  g.translate(x, y);
  g.scale(k * (v & 1 ? -1 : 1), k);
  box(g, -4, -11, 8, 12, 2);
  done(g, wood, 2.2, ink);
  const n = v > 1 ? 3 : 4,
    top = v > 1 ? 50 : 60;
  for (let i = 0; i < n; i++) {
    const w = 18.5 - i * (v > 1 ? 4.6 : 3.7),
      b = -8 - i * (v > 1 ? 13 : 12.4),
      t = i === n - 1 ? -top : b - 23;
    g.beginPath();
    g.moveTo(0, t);
    g.quadraticCurveTo(w * 0.35, b - 9, w, b);
    g.quadraticCurveTo(w * 0.5, b + 5, 0, b + 3.4);
    g.quadraticCurveTo(-w * 0.5, b + 5, -w, b);
    g.quadraticCurveTo(-w * 0.35, b - 9, 0, t);
    done(g, i % 2 ? light : dark, 2.4, ink);
    /* snow on the left, where the wind comes from */
    g.beginPath();
    g.moveTo(0, t + 1.5);
    g.quadraticCurveTo(-w * 0.32, b - 9, -w + 2, b - 0.5);
    g.quadraticCurveTo(-w * 0.62, b - 1.5, -w * 0.42, b - 6);
    g.quadraticCurveTo(-w * 0.2, b - 5, 0, b - 13);
    g.quadraticCurveTo(w * 0.24, b - 7.5, w * 0.5, b - 6.5);
    g.quadraticCurveTo(w * 0.22, b - 13, 0, t + 1.5);
    g.fillStyle = C.snow;
    g.fill();
  }
  g.restore();
};
export const stump = (g: G, x: number, y: number, grown: number) => {
  shade(g, x, y, 11, 4);
  box(g, x - 6, y - 7, 12, 8, 2);
  done(g, C.wood, 2);
  oval(g, x, y - 7, 6, 2.8);
  done(g, C.woodL, 1.8);
  if (grown > 0.45) pine(g, 2, x, y - 5, 0.18 + (grown - 0.45) * 0.7);
};

/* ---------- people ---------- */
export interface Look {
  skin: string;
  coat: string;
  coatD: string;
  hat: string;
  hair: string;
  beard?: boolean;
  long?: boolean;
  check?: boolean;
  apron?: string;
}
const SKIN = ["#ffd9b5", "#f0b98a", "#c98756", "#8a5533", "#5f3a26"],
  COAT = [
    ["#3f7be0", "#2b57ab"],
    ["#e08a1e", "#a85f0d"],
    ["#8a55d6", "#6338a4"],
    ["#2f9e6e", "#1d6e4b"],
    ["#d6508c", "#9d3163"],
    ["#36a4ad", "#207079"],
    ["#7f8a35", "#575f20"],
    ["#c95a3a", "#913a22"],
  ],
  HAT = ["#ffd45c", "#ff8fa8", "#8fe0ff", "#c6f08a", "#fff0d0", "#ff9d5c", "#d8b8ff"],
  HAIR = ["#3a2438", "#7a4423", "#c9812e", "#e9d3a0", "#b9b4c4", "#1f1528"];
export const lookOf = (n: number): Look => {
  const p = (k: number, l: number) => Math.floor(spot(n % 9973, k) * l),
    [coat, coatD] = COAT[p(1, COAT.length)];
  return {
    skin: SKIN[p(2, SKIN.length)],
    coat,
    coatD,
    hat: HAT[p(3, HAT.length)],
    hair: HAIR[p(4, HAIR.length)],
    beard: p(5, 5) === 0,
    long: p(6, 2) === 0,
  };
};
export const WOOD: Look = {
  skin: "#f0b98a",
  coat: "#e2483d",
  coatD: "#a32a2c",
  hat: "#ffc928",
  hair: "#7a3d1c",
  beard: true,
  check: true,
};
export const WORKER: Record<string, Look> = {
  cutter: { skin: "#8a5533", coat: "#2f9e6e", coatD: "#1d6e4b", hat: "#ffd45c", hair: "#1f1528", check: true },
  fisher: { skin: "#ffd9b5", coat: "#3f7be0", coatD: "#2b57ab", hat: "#ffe36b", hair: "#c9812e", long: true },
  carrier: { skin: "#c98756", coat: "#e08a1e", coatD: "#a85f0d", hat: "#8fe0ff", hair: "#3a2438" },
  seller: {
    skin: "#f0b98a",
    coat: "#8a55d6",
    coatD: "#6338a4",
    hat: "#ff8fa8",
    hair: "#b9b4c4",
    long: true,
    apron: "#fff6df",
  },
};
export interface Pose {
  /** Where it goes: -1 left, 1 right. */
  face?: number;
  /** Seen from behind. */
  back?: boolean;
  /** Runs on while walking. */
  walk?: number;
  /** 1 to 0 while the axe comes down. */
  swing?: number;
  axe?: boolean;
  rod?: boolean;
  load?: Good[];
  /** How far the pile leans. */
  sway?: number;
  dizzy?: number;
  glad?: number;
  time: number;
  lamp?: boolean;
  bag?: Good;
}
const pile = (g: G, load: Good[], sway: number, x: number, y: number) => {
  let h = 0;
  load.forEach((k, i) => {
    const t = i / 9;
    good(g, k, x + sway * t * t * 9 + (spot(i, 2) - 0.5) * 2.4, y - h - HIGH[k] / 2, 0.98, sway * t * 0.12);
    h += HIGH[k] * 0.86;
  });
};
export const person = (g: G, x: number, y: number, l: Look, p: Pose, k = 1) => {
  const walk = p.walk ?? 0,
    st = walk ? Math.sin(walk) : 0,
    f = p.face ?? 1,
    t = p.time,
    load = p.load ?? [],
    up = Math.abs(st) * 2 + (p.glad ? Math.abs(Math.sin(t * 9)) * 6 : 0);
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  shade(g, 0, 0, 13, 4.6);
  if (p.dizzy) g.rotate(Math.sin(t * 13) * 0.12);
  /* boots */
  for (const s of [-1, 1]) {
    box(g, s * 5 - 4.2, -7 - Math.max(0, st * s) * 4, 8.4, 7.4, 3);
    done(g, "#5a3a4a", 2);
  }
  g.translate(0, -up);
  g.scale(f, 1);
  const arm = (s: number, hx: number, hy: number) => {
    rod(g, [s * 8, -20, hx, hy], l.coatD, 4.4);
    oval(g, hx, hy, 3);
    done(g, l.hat, 1.8);
  };
  if (!p.back && load.length) pile(g, load, (p.sway ?? 0) * f, -3, -16);
  if (p.back) {
    if (p.lamp) lamp(g, 13, -10, t);
    arm(-1, -11, -13 + st * 2);
    arm(1, 11, -13 - st * 2);
  } else if (load.length) arm(-1, -12, -15);
  else arm(-1, -11.5, -12 + st * 3);
  /* the coat */
  g.beginPath();
  g.moveTo(-7.5, -25);
  g.quadraticCurveTo(-12.5, -15, -11, -5);
  g.quadraticCurveTo(0, -1.5, 11, -5);
  g.quadraticCurveTo(12.5, -15, 7.5, -25);
  g.closePath();
  done(g, l.coat, 2.4);
  if (l.check) {
    g.save();
    g.clip();
    g.globalAlpha = 0.5;
    for (const q of [-5, 3]) line(g, [q, -26, q, -2], l.coatD, 3);
    for (const q of [-19, -11]) line(g, [-13, q, 13, q], l.coatD, 3);
    g.restore();
  }
  if (l.apron && !p.back) {
    box(g, -6, -17, 13, 13, 3);
    done(g, l.apron, 1.8);
  }
  line(g, [-10.2, -6.4, 0, -4, 10.2, -6.4], "rgba(255,255,255,.75)", 2.4);
  /* the head */
  if (l.long) {
    box(g, -11, -40, 22, 20, 8);
    done(g, l.hair, 2.2);
  }
  oval(g, 0, -33, 10, 9.6);
  done(g, l.skin, 2.4);
  if (p.back) {
    g.beginPath();
    g.ellipse(0, -33, 9, 8.8, 0, 0, TAU);
    g.fillStyle = l.hair;
    g.fill();
  } else {
    if (l.beard) {
      g.beginPath();
      g.moveTo(-9.2, -32);
      g.quadraticCurveTo(-8, -20.5, 1, -20.5);
      g.quadraticCurveTo(9.5, -21, 9.4, -32);
      g.quadraticCurveTo(2, -26.5, -9.2, -32);
      done(g, l.hair, 2);
    }
    g.fillStyle = C.ink;
    if (p.dizzy) {
      for (const q of [-1.5, 5.5]) {
        line(g, [q - 1.8, -36, q + 1.8, -32.5], C.ink, 1.6);
        line(g, [q + 1.8, -36, q - 1.8, -32.5], C.ink, 1.6);
      }
    } else if (p.glad || (t + l.coat.charCodeAt(2)) % 4.1 < 0.12) {
      for (const q of [-1.5, 5.5]) {
        g.beginPath();
        g.arc(q, -33.5, 1.9, Math.PI, 0);
        g.strokeStyle = C.ink;
        g.lineWidth = 1.7;
        g.stroke();
      }
    } else
      for (const q of [-1.5, 5.5]) {
        oval(g, q, -34, 1.4, 2);
        g.fill();
      }
    oval(g, 8.2, -30, 1.9, 1.4);
    g.fillStyle = "rgba(255,120,110,.6)";
    g.fill();
    if (!l.beard) {
      g.beginPath();
      g.arc(2.4, -30, 2.2, 0.2, Math.PI - 0.2);
      g.strokeStyle = C.ink;
      g.lineWidth = 1.6;
      g.stroke();
    } else line(g, [0, -26.5, 4.4, -26.5], C.ink, 1.7);
  }
  /* the hat */
  g.beginPath();
  g.moveTo(-10, -37);
  g.quadraticCurveTo(-9, -48.5, 1, -48.5);
  g.quadraticCurveTo(10.5, -48.5, 10.5, -37);
  g.closePath();
  done(g, l.coat, 2.2);
  box(g, -11.5, -40.5, 23, 6, 3);
  done(g, l.hat, 2.2);
  oval(g, 0, -49.5, 3.6);
  done(g, C.snowL, 2);
  if (p.back && load.length) {
    pile(g, load, (p.sway ?? 0) * f, 0, -11);
    line(g, [-7, -24, -7, -10], C.woodD, 2.4);
    line(g, [7, -24, 7, -10], C.woodD, 2.4);
  }
  /* the arm in front */
  if (!p.back) {
    const s = p.swing ?? 0;
    if (p.axe && s > 0) {
      const a = mix(1.25, -1.1, s);
      g.save();
      g.translate(9, -18);
      g.rotate(a);
      axe(g, 0, -8);
      g.restore();
      arm(1, 9 + Math.sin(a) * 8, -18 - Math.cos(a) * 8);
    } else if (p.rod) {
      line(g, [11, -14, 27, -34], C.ink, 4.4);
      line(g, [11, -14, 27, -34], C.woodL, 1.8);
      line(g, [27, -34, 30, 2 + Math.sin(t * 3) * 1.5], "rgba(43,26,63,.55)", 1.2);
      arm(1, 11, -14);
    } else {
      if (p.lamp) lamp(g, 12, -9 - st * 3, t);
      if (p.bag) good(g, p.bag, 12, -14 - st * 3, 0.9);
      arm(1, 11.5, -12 - st * 3);
    }
  } else if (p.axe && (p.swing ?? 0) > 0) {
    g.save();
    g.translate(10, -20);
    g.rotate(mix(0.5, -0.8, p.swing ?? 0));
    axe(g, 0, -8);
    g.restore();
  }
  g.restore();
  if (p.dizzy)
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * TAU) / 3;
      star(g, x + Math.cos(a) * 17, y - 52 * k + Math.sin(a) * 5, 4, C.gold);
    }
};
export const star = (g: G, x: number, y: number, r: number, c: string, w = 1.6) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.46 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  done(g, c, w);
};
export const axe = (g: G, x: number, y: number) => {
  line(g, [x, y + 12, x, y - 12], C.ink, 5.6);
  line(g, [x, y + 12, x, y - 12], C.woodL, 2.6);
  g.beginPath();
  g.moveTo(x - 2, y - 13);
  g.quadraticCurveTo(x + 8, y - 17, x + 11, y - 15);
  g.quadraticCurveTo(x + 13, y - 8, x + 10, y - 1);
  g.quadraticCurveTo(x + 6, y - 5, x - 2, y - 5);
  g.closePath();
  done(g, "#cfd9ea", 2.2);
};
const lamp = (g: G, x: number, y: number, t: number) => {
  line(g, [x, y - 5, x, y], C.ink, 2);
  box(g, x - 4, y, 8, 10, 2.5);
  done(g, Math.sin(t * 9) > 0 ? "#ffe07a" : "#ffd45c", 2);
};

/* ---------- the bear ---------- */
export const bear = (g: G, x: number, y: number, p: { face: number; walk: number; mood: string; time: number }) => {
  const st = p.walk ? Math.sin(p.walk) : 0,
    c = "#7a4a2c",
    d = "#5a3320",
    eat = p.mood === "eat",
    run = p.mood === "home";
  g.save();
  g.translate(x, y);
  shade(g, 0, 0, 27, 8);
  g.scale(p.face, 1);
  g.translate(0, -Math.abs(st) * 2.5);
  for (const [q, s] of [
    [-15, 1],
    [10, -1],
    [-8, -1],
    [17, 1],
  ] as const) {
    box(g, q - 5.5, -13 + Math.max(0, st * s) * -4, 11, 13.5, 4.5);
    done(g, q === -15 || q === 10 ? d : c, 2.4);
  }
  oval(g, -25, -25, 4.5);
  done(g, d, 2.2);
  g.beginPath();
  g.moveTo(-25, -20);
  g.bezierCurveTo(-28, -44, 0, -45, 13, -39);
  g.bezierCurveTo(27, -36, 25, -11, 14, -9);
  g.bezierCurveTo(0, -5, -22, -5, -25, -20);
  done(g, c, 2.6);
  curve(g, "M-14-13q14 5 26-1", 0, 0, null, 2, d);
  /* the head: down while eating */
  g.translate(22, eat ? -19 + Math.sin(p.time * 12) * 2 : -33);
  if (run) g.rotate(-0.12);
  for (const q of [-8, 6]) {
    oval(g, q, -11, 4.6);
    done(g, c, 2.2);
    oval(g, q, -10.5, 2);
    g.fillStyle = "#c98f66";
    g.fill();
  }
  oval(g, 0, 0, 13.5, 12.5);
  done(g, c, 2.5);
  oval(g, 6, 4, 8, 6.2);
  done(g, "#d9a77c", 2.2);
  oval(g, 10, 0.5, 3.4, 2.4);
  g.fillStyle = C.ink;
  g.fill();
  if (run) {
    oval(g, -3, -3, 3, 3.6);
    done(g, "#fff", 1.6);
    oval(g, 5, -4, 3, 3.6);
    done(g, "#fff", 1.6);
    g.fillStyle = C.ink;
    oval(g, -3.5, -3, 1.2);
    g.fill();
    oval(g, 4.5, -4, 1.2);
    g.fill();
    oval(g, 7, 7, 2.2, 2.8);
    g.fill();
  } else {
    oval(g, -3, -3, 1.6, 2);
    g.fill();
    oval(g, 5, -4, 1.6, 2);
    g.fill();
    line(g, [-6.5, -7.5, -1, -6], C.ink, 2.2);
    line(g, [8.5, -8.5, 3, -7], C.ink, 2.2);
    curve(g, "M2 7q4 3 8-1", 0, 0, null, 1.8);
  }
  g.restore();
};

/* ---------- houses ---------- */
const roof = (g: G, x: number, y: number, w: number, h: number, c: string, cD: string) => {
  /* snow lies on it */
  poly(g, [x - 5, y, x + w * 0.17, y - h, x + w * 0.83, y - h, x + w + 5, y]);
  done(g, c, 2.6);
  g.save();
  g.clip();
  for (let i = 1; i < 5; i++) line(g, [x - 6, y - (h * i) / 4.5, x + w + 6, y - (h * i) / 4.5], cD, 1.8);
  g.restore();
  g.beginPath();
  g.moveTo(x + w * 0.17 - 5, y - h + 9);
  g.quadraticCurveTo(x + w * 0.14, y - h - 6, x + w * 0.24, y - h - 6);
  g.lineTo(x + w * 0.78, y - h - 6);
  g.quadraticCurveTo(x + w * 0.88, y - h - 5, x + w * 0.83 + 6, y - h + 10);
  g.quadraticCurveTo(x + w * 0.76, y - h + 4, x + w * 0.68, y - h + 12);
  g.quadraticCurveTo(x + w * 0.58, y - h + 21, x + w * 0.49, y - h + 11);
  g.quadraticCurveTo(x + w * 0.4, y - h + 4, x + w * 0.33, y - h + 13);
  g.quadraticCurveTo(x + w * 0.24, y - h + 18, x + w * 0.17 - 5, y - h + 9);
  done(g, C.snow, 2.4);
};
const walls = (g: G, x: number, y: number, w: number, h: number, c: string, cD: string) => {
  box(g, x, y - h, w, h, 3);
  done(g, c, 2.6);
  g.save();
  g.clip();
  for (let i = 1; i < h / 8; i++) line(g, [x, y - i * 8, x + w, y - i * 8], cD, 1.8);
  g.restore();
};
export const pane = (g: G, x: number, y: number, w: number, h: number, lit: number) => {
  box(g, x, y, w, h, 2.5);
  done(g, lit > 0.3 ? "#ffd95c" : "#8fc7e8", 2.2);
  line(g, [x + w / 2, y, x + w / 2, y + h], C.ink, 1.8);
  line(g, [x, y + h / 2, x + w, y + h / 2], C.ink, 1.8);
};
const ROOFS = [
  ["#d6503f", "#a83629"],
  ["#3f7bc4", "#2b588f"],
  ["#d98a2a", "#a56415"],
  ["#7d57c2", "#583a92"],
  ["#2f9e8a", "#1d7062"],
  ["#c94f86", "#943460"],
];
/** x, y: the middle of the front wall, on the ground. */
export const house = (
  g: G,
  kind: Kind,
  x: number,
  y: number,
  o: { lit: number; time: number; n: number; has?: Record<Good, number>; busy?: boolean; k?: number; bare?: boolean },
) => {
  const { lit, time: t } = o,
    k = o.k ?? 1;
  g.save();
  g.translate(x, y);
  g.scale(k, 2 - k > 1.2 ? k : k * (2 - k));
  if (kind === "shop") {
    shade(g, 0, -4, 84, 14);
    for (const q of [-72, 72]) rod(g, [q, -4, q, -62], C.woodL, 5);
    /* a counter seen from behind, so one sees what lies there */
    box(g, -78, -30, 156, 30, 4);
    done(g, C.wood, 2.6);
    for (let i = -58; i < 78; i += 20) line(g, [i, -26, i, -3], C.woodD, 1.8);
    box(g, -81, -37, 162, 10, 4);
    done(g, C.woodL, 2.6);
    const has = o.has!;
    const all = (["log", "plank", "chair", "fish", "smoked"] as Good[]).filter((q) => has[q] > 0);
    all.forEach((q, i) => {
      const at = -56 + i * 28;
      for (let j = 0; j < Math.min(has[q], q === "chair" ? 3 : 8); j++)
        good(g, q, at + (spot(j, 1) - 0.5) * 2, -40 - j * HIGH[q] * 0.8, 0.85);
    });
  } else if (kind === "fire") {
    shade(g, 0, -12, 22, 9);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      oval(g, Math.cos(a) * 16, -14 + Math.sin(a) * 8, 5.5, 4.5);
      done(g, i % 2 ? "#a9a6bd" : "#8f8aa8", 2);
    }
    const n = o.has!.log;
    for (let i = 0; i < Math.min(4, n); i++)
      good(g, "log", (i % 2 ? 1 : -1) * 2, -14 - i * 3, 0.85, (i % 2 ? 1 : -1) * 0.5);
    if (o.busy) flames(g, 0, -13, 22 + n * 2.2, t);
    else if (!n) words(g, "?", 0, -8, 16, "#fff", 4);
  } else if (kind === "float") {
    /* a slide of planks down to the water */
    shade(g, 0, -6, 38, 10);
    for (const q of [-30, 26]) rod(g, [q, -2, q, q < 0 ? -34 : -18], C.woodL, 5);
    g.beginPath();
    g.moveTo(-38, -44);
    g.lineTo(38, -20);
    g.lineTo(38, -4);
    g.lineTo(-38, -28);
    g.closePath();
    done(g, C.plank, 2.6);
    line(g, [-36, -36, 37, -12], C.woodD, 2);
    for (let i = 0; i < Math.min(4, o.has!.log); i++) good(g, "log", -24 + i * 15, -43 + i * 4.8, 0.8, 0.3);
  } else if (kind === "mill") {
    /* a saw under a roof, and a wheel in the water that turns it */
    shade(g, 0, -5, 62, 13);
    walls(g, -52, 0, 78, 32, "#d9a066", "#b57a42");
    box(g, -38, -25, 46, 25, 3);
    done(g, C.ink, 2);
    for (let i = 0; i < Math.min(3, o.has!.log); i++) good(g, "log", -22 + (i % 2) * 3, -5 - i * 6, 0.85);
    if (o.busy) good(g, "log", -6 + ((t * 9) % 12), -5, 0.85);
    roof(g, -56, -30, 86, 34, ROOFS[2][0], ROOFS[2][1]);
    const a = t * 1.5;
    oval(g, 44, -24, 24);
    done(g, C.woodL, 2.6);
    oval(g, 44, -24, 16);
    done(g, "#7fb8e6", 2);
    for (let i = 0; i < 8; i++) {
      const q = (i / 8) * TAU + a;
      line(g, [44, -24, 44 + Math.cos(q) * 25, -24 + Math.sin(q) * 25], C.woodD, 3.4);
    }
    oval(g, 44, -24, 4);
    done(g, C.wood, 2);
  } else {
    const [c, cD] =
      kind === "saw"
        ? ROOFS[2]
        : kind === "smoke"
          ? ROOFS[1]
          : kind === "work"
            ? ROOFS[4]
            : kind === "hut"
              ? ROOFS[0]
              : ROOFS[o.n % ROOFS.length];
    if (kind === "saw") {
      shade(g, 0, -5, 62, 13);
      for (const q of [-50, 50]) rod(g, [q, -4, q, -52], C.woodL, 5.5);
      box(g, -50, -22, 100, 15, 3);
      done(g, C.wood, 2.6);
      for (const q of [-36, 36]) line(g, [q, -8, q, 0], C.ink, 6);
      const a = o.busy ? t * 14 : 0.3;
      g.save();
      g.translate(3, -24);
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const r = i % 2 ? 13 : 17;
        g.lineTo(Math.cos((i / 24) * TAU + a) * r, Math.sin((i / 24) * TAU + a) * r);
      }
      g.closePath();
      done(g, "#cfd9ea", 2.2);
      oval(g, 0, 0, 4);
      done(g, "#8f8aa8", 2);
      g.restore();
      box(g, -50, -20, 100, 13, 3);
      done(g, C.wood, 2.4);
      for (let i = 0; i < Math.min(4, o.has!.log); i++) good(g, "log", -32 + (i % 2) * 3, -26 - i * 5.5, 0.9);
      if (o.busy) good(g, "log", -8 + ((t * 9) % 12), -25, 0.9);
      roof(g, -56, -48, 112, 26, c, cD);
    } else {
      const w = kind === "work" ? 108 : 72,
        h = 34;
      shade(g, 4, -8, w * 0.6, 18);
      /* the chimney */
      const cx = w * 0.22;
      box(g, cx - 6, -h - 52, 13, 26, 2);
      done(g, "#b0a4c0", 2.2);
      box(g, cx - 8, -h - 55, 17, 6, 3);
      done(g, C.snow, 2);
      walls(g, -w / 2, 0, w, h, kind === "smoke" ? "#c9a184" : "#d9a066", kind === "smoke" ? "#a27a5c" : "#b57a42");
      roof(g, -w / 2, -h + 4, w, 40, c, cD);
      box(g, -9, -24, 18, 24, [7, 7, 0, 0]);
      done(g, cD, 2.4);
      oval(g, 5, -11, 1.6);
      g.fillStyle = C.gold;
      g.fill();
      pane(g, -w / 2 + 8, -25, 14, 13, lit);
      pane(g, w / 2 - 22, -25, 14, 13, lit);
      if (!o.bare) {
        /* what they do hangs over the door */
        oval(g, 0, -h - 8, 12);
        done(g, C.cream, 2.2);
        if (kind === "cutter") {
          g.save();
          g.translate(-1.5, -h - 7);
          g.scale(0.62, 0.62);
          g.rotate(0.35);
          axe(g, 0, 0);
          g.restore();
        } else if (kind === "fisher" || kind === "smoke")
          good(g, kind === "smoke" ? "smoked" : "fish", 0.5, -h - 8, 0.72);
        else if (kind === "work") good(g, "chair", 0, -h - 6, 0.8);
        else if (kind === "seller") coin(g, 0, -h - 8, 6.5);
        else if (kind === "carrier") {
          for (const i of [0, 1, 2]) good(g, "log", 0, -h - 3 - i * 5, 0.6);
        } else curve(g, "M0 4C-9-2-5-9 0-4 5-9 9-2 0 4z", 0, -h - 6, "#e2483d", 1.8);
      }
    }
  }
  g.restore();
};
export const flames = (g: G, x: number, y: number, h: number, t: number) => {
  for (const [c, k] of [
    ["#e2482a", 1],
    ["#ff8a2a", 0.74],
    ["#ffd95c", 0.44],
  ] as const) {
    const a = t * 7,
      hh = h * k * (1 + Math.sin(a) * 0.1),
      w = h * 0.36 * k,
      s = Math.sin(a * 0.8) * h * 0.1;
    g.beginPath();
    g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 1.5, y - hh * 0.45, x - w * 0.2 + s, y - hh * 0.6, x + s * 1.3, y - hh);
    g.bezierCurveTo(x + w * 0.3 + s, y - hh * 0.6, x + w * 1.6, y - hh * 0.4, x + w, y);
    g.closePath();
    if (k === 1) done(g, c, 2.2);
    else {
      g.fillStyle = c;
      g.fill();
    }
  }
};
/** The evening sledge with a horse in front, seen from the side. Goods lie on it. */
export const sledge = (g: G, x: number, y: number, full: number, walk: number, t: number) => {
  g.save();
  g.translate(x, y);
  shade(g, 20, 0, 120, 12);
  /* the horse */
  const up = walk ? Math.abs(Math.sin(t * 9)) * 2.5 : 0;
  line(g, [20, -22, 62, -26], C.woodD, 3);
  for (const [i, q] of [68, 78, 100, 109].entries()) {
    const s = walk ? Math.sin(t * 9 + i * 1.7) * 7 : 0;
    rod(g, [q, -22, q + s, 0], "#8a5a3c", 6);
  }
  curve(g, "M58-36C50-32 50-18 53-10", 0, -up, "#4e3226", 6);
  oval(g, 88, -32 - up, 30, 15);
  done(g, "#a66e49", 2.6);
  g.beginPath();
  g.moveTo(104, -38 - up);
  g.lineTo(118, -66 - up);
  g.lineTo(130, -60 - up);
  g.lineTo(114, -26 - up);
  g.closePath();
  done(g, "#a66e49", 2.6);
  oval(g, 130, -60 - up, 14, 8);
  done(g, "#b98059", 2.6);
  line(g, [103, -44 - up, 116, -69 - up], "#4e3226", 7);
  line(g, [119, -67 - up, 121, -75 - up], "#a66e49", 5);
  oval(g, 127, -63 - up, 1.8);
  g.fillStyle = C.ink;
  g.fill();
  box(g, 76, -48 - up, 26, 20, 5);
  done(g, "#d6503f", 2.2);
  /* the sledge */
  line(g, [-76, -3, 22, -3, 34, -14], C.ink, 7);
  line(g, [-76, -3, 22, -3, 34, -14], C.woodL, 3.4);
  for (const q of [-56, -10]) rod(g, [q, -4, q, -18], C.woodL, 5);
  for (let i = 0; i < Math.min(12, full); i++)
    good(g, i % 3 ? "plank" : "log", -54 + (i % 4) * 15, -40 - Math.floor(i / 4) * 7, 0.9);
  box(g, -76, -40, 88, 24, 5);
  done(g, C.wood, 2.6);
  line(g, [-72, -28, 8, -28], C.woodD, 2);
  g.restore();
};
/** The big lantern in the middle of the village. on: 0 to 1. */
export const lantern = (g: G, x: number, y: number, on: number, t: number) => {
  shade(g, x, y, 24, 8);
  box(g, x - 17, y - 9, 34, 11, 4);
  done(g, "#a9a6bd", 2.4);
  rod(g, [x, y - 8, x, y - 78], "#6a5a8a", 7);
  box(g, x - 14, y - 116, 28, 36, 6);
  done(g, on > 0.1 ? "#ffdf6b" : "#7fa7c4", 2.6);
  line(g, [x, y - 116, x, y - 80], C.ink, 2);
  if (on > 0.1) flames(g, x, y - 84, 22 * on, t);
  poly(g, [x - 19, y - 114, x, y - 134, x + 19, y - 114]);
  done(g, "#d6503f", 2.6);
  poly(g, [x - 11, y - 123, x, y - 135, x + 11, y - 123]);
  done(g, C.snow, 2);
};
/** A fence between two poles, where the bears came through. */
export const fence = (g: G, x: number, y: number, k = 1) => {
  shade(g, x, y, 25, 6);
  for (let i = -2; i <= 2; i++) {
    const h = (27 + (i & 1) * 4) * k;
    poly(g, [
      x + i * 10 - 4,
      y + 2,
      x + i * 10 - 4,
      y - h,
      x + i * 10,
      y - h - 6 * k,
      x + i * 10 + 4,
      y - h,
      x + i * 10 + 4,
      y + 2,
    ]);
    done(g, C.woodL, 2.2);
  }
  for (const q of [9, 20]) {
    box(g, x - 26, y - q * k - 2.5, 52, 5.5, 2);
    done(g, C.wood, 2);
  }
};
/** Where a bear comes from: paws in the snow, and at night two eyes. */
export const den = (g: G, x: number, y: number, night: number, t: number) => {
  g.fillStyle = "rgba(90,80,150,.42)";
  for (const [q, r, a] of [
    [-9, 8, 0.2],
    [7, -2, -0.1],
    [-6, -14, 0.1],
  ] as const) {
    oval(g, x + q, y + r, 4, 3.2, a);
    g.fill();
    for (const i of [-1, 0, 1]) {
      oval(g, x + q + i * 3.6, y + r - 5 + Math.abs(i), 1.5, 1.8);
      g.fill();
    }
  }
  if (night > 0.4 && t % 3.3 > 0.18)
    for (const q of [-6, 6]) {
      oval(g, x + q, y - 24, 3, 3.6);
      g.fillStyle = "#ffe36b";
      g.fill();
    }
};

/* ---------- signs in the snow ---------- */
export type Icon = Kind | "land" | "basket" | "axe" | "boots" | "fence" | "last" | "bridge" | "road";
export const icon = (g: G, k: Icon, x: number, y: number) => {
  g.save();
  g.translate(x, y);
  if (k === "land") {
    pine(g, 2, -6, 12, 0.5);
    pine(g, 0, 7, 13, 0.42);
  } else if (k === "bridge") {
    box(g, -15, -11, 30, 21, 3);
    done(g, C.water, 2.2);
    for (let i = 0; i < 4; i++) {
      box(g, -6.5, -13 + i * 6.4, 13, 5.6, 1.5);
      done(g, C.plank, 1.6);
    }
  } else if (k === "road") {
    box(g, -15, -4, 30, 13, 3);
    done(g, "#dcd3df", 2.2);
    line(g, [-10, 5, 12, 5], "#b3a5bd", 2);
    for (const [q, r] of [
      [-8, 7],
      [7, 8],
      [0, 6],
    ]) {
      oval(g, q, -5, r, 5);
      done(g, C.snow, 2);
    }
  } else if (k === "axe") {
    g.rotate(0.4);
    axe(g, -2, 1);
  } else if (k === "basket") {
    curve(g, "M-11-4Q0-22 11-4", 0, 0, null, 6);
    curve(g, "M-11-4Q0-22 11-4", 0, 0, null, 2.4, C.woodL);
    poly(g, [-13, -5, 13, -5, 9, 11, -9, 11]);
    done(g, C.woodL, 2.4);
    line(g, [-10, 1, 10, 1], C.woodD, 2);
    line(g, [-9, 6, 9, 6], C.woodD, 2);
  } else if (k === "boots") {
    for (const q of [-7, 5]) {
      curve(g, `M${q - 4}-10h8v12h6q3 1 2 7h-16z`, 0, 0, "#d6503f", 2.4);
      box(g, q - 5.5, -13, 11, 5.5, 2.5);
      done(g, C.snow, 2);
    }
  } else if (k === "fence") {
    g.scale(0.66, 0.66);
    fence(g, 0, 15);
  } else if (k === "last") {
    g.scale(0.29, 0.29);
    lantern(g, 0, 56, 1, 1);
  } else if (k === "fire") flames(g, 0, 11, 22, 1);
  else if (k === "saw") {
    good(g, "log", -3, -8, 0.95);
    good(g, "plank", 0, 1, 1);
    good(g, "plank", 1, 6.5, 1);
  } else if (k === "smoke") {
    curve(g, "M-6-10q5-4 0-9M4-10q5-4 0-9", 0, 0, null, 2.2, "#8f8aa8");
    good(g, "smoked", 1, 0, 1.15);
  } else if (k === "float") {
    curve(g, "M-15 8q5-5 10 0t10 0 10 0", 0, 2, null, 3, C.water);
    good(g, "log", -1, -5, 1.05, 0.45);
  } else if (k === "work") good(g, "chair", 0, 0, 1.35);
  else {
    /* somebody who comes to live here, with what they do */
    person(
      g,
      k === "cutter" ? -4 : k === "fisher" ? -7 : 0,
      12,
      WORKER[k] ?? WOOD,
      { time: 1, face: 1, load: k === "carrier" ? ["log", "log", "log"] : [], rod: k === "fisher" },
      0.6,
    );
    if (k === "cutter") {
      g.translate(11, 2);
      g.rotate(0.3);
      g.scale(0.85, 0.85);
      axe(g, 0, 0);
    } else if (k === "seller") coin(g, 12, -2, 6);
  }
  g.restore();
};
export interface SignLook {
  icon: Icon;
  left: number;
  /** What it wants, when it doesn't want coins. */
  good: Good | null;
  part: number;
  can: boolean;
  time: number;
  pop: number;
  /** The other sign of a pair. */
  or?: Icon;
  /** He stands right to pay. */
  on?: boolean;
  /** Somebody asked for what this one opens. */
  call?: boolean;
}
const beat = (o: SignLook) =>
  (o.call ? 1.08 + Math.sin(o.time * 9) * 0.1 : o.can ? 1 + Math.sin(o.time * 5) * 0.035 : 1) * o.pop;
/** What a sign costs. Drawn by itself, later than the sign: a tree in front of it must not cover it. */
export const price = (g: G, x: number, y: number, o: SignLook) => {
  g.save();
  g.translate(x, y);
  g.scale(beat(o), beat(o));
  if (o.good) good(g, o.good, -10, 15, o.good === "chair" ? 0.7 : 0.55);
  else coin(g, -12, 15, 5.5);
  words(g, figures(o.left), 6, 21, 17, "#fff", 4.5);
  g.restore();
};
export const sign = (g: G, x: number, y: number, o: SignLook) => {
  g.save();
  g.translate(x, y);
  g.scale(beat(o), beat(o));
  const r = 23;
  box(g, -r, -r, r * 2, r * 2, 9);
  g.fillStyle = o.can ? "rgba(255,226,120,.95)" : "rgba(255,250,235,.86)";
  g.fill();
  if (o.part > 0) {
    g.save();
    g.clip();
    g.fillStyle = "#ffb52e";
    g.fillRect(-r, r - r * 2 * o.part, r * 2, r * 2 * o.part);
    g.restore();
  }
  if (!o.on) g.setLineDash([7, 5]);
  g.strokeStyle = o.can || o.call ? C.goldD : "#7d74a8";
  g.lineWidth = o.on || o.call ? 4 : 2.8;
  box(g, -r, -r, r * 2, r * 2, 9);
  g.stroke();
  g.setLineDash([]);
  icon(g, o.icon, 0, -6);
  if (o.or) {
    /* a small flag: this one, or that one */
    box(g, -23, -44, 46, 24, 8);
    done(g, "#ffd9e2", 2.2);
    /* a longer word is smaller: beside it stands the other sign */
    g.font = "800 14px 'Baloo 2'";
    words(g, t("or"), -10, -27, Math.min(14, (14 * 25) / g.measureText(t("or")).width), C.ink, 0);
    g.save();
    g.translate(11, -32);
    g.scale(0.52, 0.52);
    icon(g, o.or, 0, 0);
    g.restore();
  }
  g.restore();
};
