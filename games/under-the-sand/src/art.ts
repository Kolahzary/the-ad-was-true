// People, tools, rocks and buildings. Everything is drawn in code.
import { figures } from "../../../shared/texts.ts";
import { C, box, curve, done, line, mix, oval, poly, rod, spot, type G } from "./brush.ts";
import type { Good, Job, Load, Work } from "./rules.ts";
/** One cell on the canvas. */
export const U = 40;
const TAU = Math.PI * 2;
export const shade = (g: G, x: number, y: number, rx: number, ry = rx * 0.4) => {
  oval(g, x, y, rx, ry);
  g.fillStyle = "rgba(70,30,40,.2)";
  g.fill();
};

/* ---------- what is carried ---------- */
export const good = (g: G, k: Good, x: number, y: number, s = 1, turn = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(s, s);
  if (k === "log") {
    box(g, -13, -4.4, 26, 8.8, 4.4);
    done(g, "#a9744a", 2.2);
    line(g, [-6, -1.6, 4, -1.6], "#7d5030", 1.5);
    oval(g, 10.4, 0, 3.4, 4.2);
    done(g, "#e8c08a", 2);
  } else if (k === "plank") {
    box(g, -14, -3, 28, 6, 1.6);
    done(g, C.plank, 2.2);
    line(g, [-9, 0, 5, 0], "#c98f4c", 1.3);
  } else {
    poly(g, [-9, 5, -10.5, -2, -5, -7, 4, -7.5, 10, -2, 9.5, 5]);
    done(g, "#a7a3bd", 2.2);
    line(g, [-5, -3, 2, -4], "#d3d0e2", 2);
  }
  g.restore();
};
const HIGH: Record<Good, number> = { log: 7, plank: 5, stone: 9 };
const listOf = (l: Load): Good[] => [
  ...Array(l.stone).fill("stone"),
  ...Array(l.log).fill("log"),
  ...Array(l.plank).fill("plank"),
];
/** A tidy heap on the ground. */
export const heap = (g: G, l: Load, x: number, y: number, most = 12) => {
  const all = listOf(l).slice(0, most);
  if (!all.length) return;
  shade(g, x, y + 3, 18, 7);
  all.forEach((k, i) => {
    const row = Math.floor(i / 2);
    good(g, k, x + (i % 2 ? 7 : -7) + (row % 2) * 2, y - row * (HIGH[k] - 0.6), 0.86, (spot(i, 7) - 0.5) * 0.24);
  });
};

/* ---------- people ---------- */
export type Hat = "straw" | "scarf" | "cap" | "turban" | "band" | "helmet" | "bun" | "none";
export interface Look {
  skin: string;
  coat: string;
  coatD: string;
  hair: string;
  hat: Hat;
  hatC: string;
  beard?: boolean;
  long?: boolean;
  glasses?: boolean;
  wide?: number;
}
export const LOOK: Record<string, Look> = {
  you: {
    skin: "#d99a66",
    coat: "#e2483d",
    coatD: "#a32a2c",
    hair: "#3a2438",
    hat: "straw",
    hatC: "#ffd45c",
    long: true,
  },
  Bruno: {
    skin: "#f3c39a",
    coat: "#4a8f5a",
    coatD: "#2e6540",
    hair: "#c9742e",
    hat: "cap",
    hatC: "#ffb03d",
    beard: true,
    wide: 1.12,
  },
  Mina: { skin: "#8a5533", coat: "#f0a92e", coatD: "#b8760f", hair: "#1f1528", hat: "bun", hatC: "#e5484d" },
  Tariq: {
    skin: "#b97a4a",
    coat: "#3f7be0",
    coatD: "#2b57ab",
    hair: "#241a30",
    hat: "turban",
    hatC: "#fff6df",
    beard: true,
  },
  Hana: { skin: "#f6cfa8", coat: "#8a55d6", coatD: "#6338a4", hair: "#2a1d2e", hat: "scarf", hatC: "#ff8fa8" },
  Olga: {
    skin: "#ffdcc0",
    coat: "#36a4ad",
    coatD: "#207079",
    hair: "#e9c46a",
    hat: "band",
    hatC: "#e5484d",
    long: true,
    wide: 1.08,
  },
  Nuri: { skin: "#5f3a26", coat: "#d6508c", coatD: "#9d3163", hair: "#1a1220", hat: "none", hatC: "#ffd45c" },
  Edda: {
    skin: "#ffe0c8",
    coat: "#7f8a35",
    coatD: "#575f20",
    hair: "#d8d3de",
    hat: "helmet",
    hatC: "#ffc928",
    glasses: true,
  },
  Pavel: {
    skin: "#eab48a",
    coat: "#c95a3a",
    coatD: "#913a22",
    hair: "#7a4423",
    hat: "none",
    hatC: "#fff",
    glasses: true,
  },
  Yuki: {
    skin: "#f4c9a0",
    coat: "#5a6bd8",
    coatD: "#3b489f",
    hair: "#1f1528",
    hat: "helmet",
    hatC: "#ff8a3c",
    long: true,
  },
  Sam: {
    skin: "#c98756",
    coat: "#56b06a",
    coatD: "#357a46",
    hair: "#5a2f1c",
    hat: "band",
    hatC: "#8fe0ff",
    beard: true,
  },
};
export interface Pose {
  /** Both hands against a rock. */
  push?: boolean;
  /** Where it goes: -1 left, 1 right. */
  face?: number;
  back?: boolean;
  /** Runs on while walking. */
  walk?: number;
  /** What the hands do, and how long already. */
  act?: Job | "";
  load?: Load;
  sway?: number;
  glad?: number;
  /** Has nothing to do. */
  bored?: boolean;
  time: number;
}
const pile = (g: G, load: Load, sway: number, x: number, y: number) => {
  let h = 0;
  listOf(load).forEach((k, i) => {
    const t = i / 9;
    good(g, k, x + sway * t * t * 9 + (spot(i, 2) - 0.5) * 2.4, y - h - HIGH[k] / 2, 0.96, sway * t * 0.12);
    h += HIGH[k] * 0.9;
  });
};
/** The tools, the hand is at 0, 0. */
export const tool = (g: G, k: Job, s = 1) => {
  g.save();
  g.scale(s, s);
  if (k === "dig") {
    rod(g, [0, 9, 0, -14], C.woodL, 3);
    rod(g, [-3.5, 9.5, 3.5, 9.5], C.woodL, 2.4);
    curve(g, "M-6 -13H6V-22C6 -27 2 -30 0 -31C-2 -30 -6 -27 -6 -22Z", 0, 0, "#c9d3e6", 2.2);
  } else if (k === "chop") {
    rod(g, [0, 8, 0, -21], C.woodL, 3);
    curve(g, "M1 -25C6 -28 11 -27 14 -29C16 -23 16 -17 13 -12C9 -14 5 -14 1 -13Z", 0, 0, "#dfe7f5", 2.2);
  } else if (k === "build") {
    rod(g, [0, 8, 0, -16], C.woodL, 3);
    box(g, -8, -24, 17, 9, 2.4);
    done(g, "#8d93ad", 2.2);
  } else if (k === "saw") {
    curve(g, "M4 -4L30 -9L30 -2L6 6Z", 0, 0, "#dfe7f5", 2);
    line(g, [8, 5, 10, 7.4, 12, 4, 14.5, 6.2, 16.5, 2.6, 19, 4.8, 21, 1.2, 23.5, 3.4, 25.5, 0], C.ink, 1.4);
    box(g, -6, -6, 11, 13, 4);
    done(g, "#e5484d", 2.2);
  } else {
    /* a basket */
    curve(g, "M-9 -6C-9 -19 9 -19 9 -6", 0, 0, null, 5.4);
    curve(g, "M-9 -6C-9 -19 9 -19 9 -6", 0, 0, null, 2.4, C.woodL);
    curve(g, "M-13 -7H13L10 9H-10Z", 0, 0, "#d79a55", 2.2);
    line(g, [-10.6, -1.6, 10.6, -1.6], "#a86d31", 1.8);
    line(g, [-10, 3.6, 10, 3.6], "#a86d31", 1.8);
  }
  g.restore();
};
/** The head alone, its middle at 0, 0. For the buttons too. */
export const head = (g: G, l: Look, p: { back?: boolean; glad?: number; bored?: boolean; time: number }) => {
  const t = p.time;
  if (l.long) {
    box(g, -11.4, -7, 22.8, 19, 8);
    done(g, l.hair, 2.2);
  }
  oval(g, 0, 0, 10, 9.6);
  done(g, l.skin, 2.4);
  if (p.back) {
    oval(g, 0, 0, 9, 8.8);
    g.fillStyle = l.hair;
    g.fill();
  } else {
    /* hair over the forehead */
    if (l.hat !== "scarf" && l.hat !== "turban") {
      g.beginPath();
      g.moveTo(-9.8, -1);
      g.quadraticCurveTo(-9, -10, 1, -10);
      g.quadraticCurveTo(9.5, -9, 9.8, -2);
      g.quadraticCurveTo(4, -6.4, -3, -5.4);
      g.quadraticCurveTo(-8, -4.4, -9.8, -1);
      done(g, l.hair, 1.6);
    }
    if (l.beard) {
      g.beginPath();
      g.moveTo(-9.4, 1);
      g.quadraticCurveTo(-8, 12.4, 1, 12.4);
      g.quadraticCurveTo(9.5, 12, 9.6, 1);
      g.quadraticCurveTo(2, 6.4, -9.4, 1);
      done(g, l.hair, 1.8);
    }
    const shut = p.glad || p.bored || (t + l.coat.charCodeAt(2)) % 4.1 < 0.12;
    for (const q of [-1.5, 5.5]) {
      if (shut) {
        g.beginPath();
        if (p.bored) g.arc(q, -1.2, 1.9, 0, Math.PI);
        else g.arc(q, -0.2, 1.9, Math.PI, 0);
        g.strokeStyle = C.ink;
        g.lineWidth = 1.7;
        g.stroke();
      } else {
        oval(g, q, -0.8, 1.4, 2);
        g.fillStyle = C.ink;
        g.fill();
      }
      if (l.glasses) {
        oval(g, q, -0.6, 3.4);
        g.strokeStyle = C.ink;
        g.lineWidth = 1.3;
        g.stroke();
      }
    }
    oval(g, 8, 3, 1.9, 1.4);
    g.fillStyle = "rgba(240,90,80,.45)";
    g.fill();
    if (l.beard) line(g, [0, 6.6, 4.4, 6.6], "#fff", 1.7);
    else {
      g.beginPath();
      if (p.bored) (g.moveTo(0.6, 4.6), g.lineTo(4.4, 4.6));
      else g.arc(2.4, 3, p.glad ? 3 : 2.2, 0.2, Math.PI - 0.2);
      g.strokeStyle = C.ink;
      g.lineWidth = 1.6;
      g.stroke();
    }
  }
  /* what is on the head */
  if (l.hat === "straw") {
    oval(g, 0, -6.4, 17, 5.4, -0.06);
    done(g, l.hatC, 2.2);
    g.beginPath();
    g.moveTo(-9, -7);
    g.quadraticCurveTo(-8, -17, 0, -17);
    g.quadraticCurveTo(8, -17, 9, -7.6);
    g.quadraticCurveTo(0, -4.4, -9, -7);
    done(g, l.hatC, 2.2);
    line(g, [-8.6, -8.4, 0, -6.6, 8.7, -8.8], "#e5484d", 2.6);
  } else if (l.hat === "cap") {
    g.beginPath();
    g.moveTo(-10, -4);
    g.quadraticCurveTo(-9, -14, 1, -14);
    g.quadraticCurveTo(10, -14, 10.4, -5);
    g.closePath();
    done(g, l.hatC, 2.2);
    if (!p.back) curve(g, "M4 -6H17C17 -3 12 -2.4 5 -3.4Z", 0, 0, l.hatC, 2.2);
  } else if (l.hat === "scarf") {
    g.beginPath();
    g.moveTo(-10.4, 3);
    g.quadraticCurveTo(-12.5, -13.4, 1, -13.4);
    g.quadraticCurveTo(12.5, -13, 10.6, 1);
    if (p.back) g.quadraticCurveTo(0, 14, -10.4, 3);
    else g.quadraticCurveTo(6, -6.6, -2, -6);
    if (!p.back) g.quadraticCurveTo(-7, -5, -10.4, 3);
    done(g, l.hatC, 2.2);
    if (!p.back) curve(g, "M-10 2C-16 5 -16 11 -14 14C-10 12 -8 8 -8 5Z", 0, 0, l.hatC, 2);
  } else if (l.hat === "turban") {
    curve(g, "M-11 -3C-15 -12 -5 -18 2 -16C10 -17 15 -9 11 -3C4 -7 -4 -7 -11 -3Z", 0, 0, l.hatC, 2.2);
    curve(g, "M-9 -5C-4 -13 4 -14 9 -13M-3 -6C2 -9 7 -10 11.5 -8", 0, 0, null, 1.6);
    oval(g, 1, -9.5, 2.2);
    done(g, "#3f7be0", 1.4);
  } else if (l.hat === "band") {
    curve(g, "M-10 -4C-4 -8.6 4 -8.6 10 -4.6L9.8 -8C4 -12 -4 -12 -9.8 -7.6Z", 0, 0, l.hatC, 1.8);
    curve(g, "M-9.6 -6C-15 -6 -17 -3 -18 1M-9.6 -5C-14 -2 -14 1 -14 4", 0, 0, null, 2.6, l.hatC);
  } else if (l.hat === "helmet") {
    g.beginPath();
    g.moveTo(-11, -4);
    g.quadraticCurveTo(-10, -15, 0, -15);
    g.quadraticCurveTo(10, -15, 11, -4);
    g.closePath();
    done(g, l.hatC, 2.2);
    box(g, -12.6, -6.4, 26, 4, 2);
    done(g, l.hatC, 2);
    line(g, [0, -14, 0, -7], "rgba(255,255,255,.7)", 2.4);
  } else if (l.hat === "bun") {
    oval(g, -3, -13, 5.4, 5);
    done(g, l.hair, 2.2);
    line(g, [-7.4, -9.4, 1.6, -9.6], l.hatC, 3);
  } else if (l.hair) {
    /* short curls */
    for (const [u, v, r] of [
      [-7, -6, 4],
      [-1, -9, 4.6],
      [6, -7, 4],
    ]) {
      oval(g, u, v, r);
      done(g, l.hair, 1.8);
    }
    oval(g, -1, -6.6, 7, 3);
    g.fillStyle = l.hair;
    g.fill();
  }
};
export const person = (g: G, x: number, y: number, l: Look, p: Pose, k = 1) => {
  const walk = p.walk ?? 0,
    st = walk ? Math.sin(walk) : 0,
    f = p.face ?? 1,
    t = p.time,
    n = p.load ? p.load.log + p.load.plank + p.load.stone : 0,
    act = n && p.act !== "dig" ? "" : (p.act ?? ""),
    beat = act ? (t * 2.4 + l.coat.charCodeAt(3) * 0.13) % 1 : 0,
    up = Math.abs(st) * 2 + (p.glad ? Math.abs(Math.sin(t * 9)) * 6 : 0);
  g.save();
  g.translate(x, y);
  g.scale(k * (l.wide ?? 1), k);
  shade(g, 0, 0, 13, 4.6);
  for (const s of [-1, 1]) {
    box(g, s * 5 - 4, -7 - Math.max(0, st * s) * 4, 8, 7.2, 3);
    done(g, "#6b4a3c", 2);
  }
  g.translate(0, -up);
  g.scale(f, 1);
  const arm = (s: number, hx: number, hy: number) => {
    rod(g, [s * 7.6, -20, hx, hy], l.coatD, 4.2);
    oval(g, hx, hy, 2.9);
    done(g, l.skin, 1.8);
  };
  if (!p.back && n) pile(g, p.load!, (p.sway ?? 0) * f, -3, -14);
  if (n) arm(-1, -11.5, -15);
  else if (p.push) arm(-1, -9, -34 + Math.sin(t * 11) * 1.6);
  else if (p.glad) arm(-1, -14, -31);
  else arm(-1, -11, -12 + st * 3);
  if (p.push && !n) arm(1, 9, -34 - Math.sin(t * 11) * 1.6);
  else if (p.back) arm(1, 11, -12 - st * 2);
  /* the shirt */
  g.beginPath();
  g.moveTo(-7, -25);
  g.quadraticCurveTo(-11.5, -15, -10, -5);
  g.quadraticCurveTo(0, -2.4, 10, -5);
  g.quadraticCurveTo(11.5, -15, 7, -25);
  g.closePath();
  done(g, l.coat, 2.4);
  line(g, [-9.6, -9.4, 0, -7, 9.6, -9.4], l.coatD, 2.8);
  g.save();
  g.translate(0, -33);
  head(g, l, p);
  g.restore();
  if (p.back && n) {
    pile(g, p.load!, (p.sway ?? 0) * f, 0, -11);
    line(g, [-7, -24, -7, -10], C.woodD, 2.4);
    line(g, [7, -24, 7, -10], C.woodD, 2.4);
  }
  /* the arm in front, with a tool */
  if (act && !p.back) {
    const down = beat < 0.55 ? beat / 0.55 : 1 - (beat - 0.55) / 0.45,
      e = down * down;
    g.save();
    if (act === "dig") {
      const u = Math.sin(beat * TAU);
      g.translate(11 + u * 2, -14 + u * 3);
      g.rotate(2.5 + u * 0.25);
      tool(g, "dig", 0.86);
    } else if (act === "saw") {
      g.translate(11 + Math.sin(beat * TAU * 1.5) * 5, -15);
      tool(g, "saw", 0.8);
    } else {
      g.translate(9.5, -18);
      g.rotate(mix(-0.7, 1.35, e));
      g.translate(0, -8);
      tool(g, act, 0.84);
    }
    g.restore();
    if (act === "chop" || act === "build") {
      const a = mix(-0.7, 1.35, e);
      arm(1, 9.5 + Math.sin(a) * 8, -18 - Math.cos(a) * 8);
    } else arm(1, 11 + (act === "saw" ? Math.sin(beat * TAU * 1.5) * 5 : 0), -14);
  } else if (!p.back && (!p.push || n)) arm(1, p.glad ? 14 : 11, p.glad ? -31 : -12 - st * 3);
  g.restore();
};
/** Biscuit. */
export const dog = (
  g: G,
  x: number,
  y: number,
  p: { face: number; walk: number; dig: boolean; glad?: number; time: number },
  k = 1,
) => {
  const st = p.walk ? Math.sin(p.walk * 1.4) : 0,
    t = p.time;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  shade(g, 0, 0, 15, 4.6);
  g.scale(p.face, 1);
  if (p.dig) g.rotate(0.22);
  const c = "#d98f4a";
  /* the tail */
  g.save();
  g.translate(-12, -14);
  g.rotate(-0.7 + Math.sin(t * (p.glad ? 26 : 12)) * 0.4);
  rod(g, [0, 0, -9, -4], c, 4);
  g.restore();
  for (const [u, s] of [
    [-8, 1],
    [-3, -1],
    [5, -1],
    [9, 1],
  ]) {
    box(g, u - 2.6 + st * s * 3, -8 - (p.dig && u > 4 ? Math.abs(Math.sin(t * 22 + u)) * 5 : 0), 5.2, 8.4, 2.4);
    done(g, s > 0 ? c : "#b9713a", 1.8);
  }
  box(g, -13, -19, 25, 13, 6.4);
  done(g, c, 2.4);
  oval(g, -4, -15, 5, 3);
  g.fillStyle = "#fff0d6";
  g.fill();
  /* the head */
  g.translate(12, -22 + (p.dig ? 5 : 0) + Math.abs(st));
  oval(g, 0, 0, 8.4, 7.6);
  done(g, c, 2.4);
  oval(g, 6.4, 2.4, 5, 3.8);
  done(g, "#fff0d6", 2);
  oval(g, 10.4, 0.8, 2, 1.7);
  g.fillStyle = C.ink;
  g.fill();
  oval(g, 2.4, -1.6, 1.4, 1.9);
  g.fill();
  curve(g, "M-6 -6C-12 -5 -12 5 -8 7C-4 6 -3 -1 -2 -6Z", 0, 0, "#8a4f24", 2);
  line(g, [-6, 8, 4, 8.6], "#e5484d", 3.4);
  g.restore();
};

/* ---------- the land ---------- */
/** Rock stands higher than the ground. Under it, if nothing stands there, one sees its side. */
export const rock = (g: G, x: number, y: number, side: boolean, seed: number) => {
  const h = 13;
  if (side) {
    g.fillStyle = "#8f4a3a";
    g.fillRect(x - 0.5, y + U - h - 1, U + 1, h + 3);
    for (let i = 0; i < 3; i++)
      line(
        g,
        [
          x + 5 + i * 13 + spot(seed, i) * 5,
          y + U - h + 3,
          x + 5 + i * 13 + spot(seed, i) * 5,
          y + U - 3 - spot(seed, i + 4) * 5,
        ],
        "#733528",
        2.4,
      );
  }
  g.fillStyle = "#c8744e";
  g.fillRect(x - 0.5, y - h - 0.5, U + 1, U + 1);
  const q = spot(seed, 9);
  if (q > 0.72) {
    oval(g, x + 8 + spot(seed, 2) * 22, y - h + 8 + spot(seed, 3) * 22, 8 + spot(seed, 5) * 6, 4);
    g.fillStyle = "rgba(255,200,150,.32)";
    g.fill();
  } else if (q < 0.14) curve(g, "M0 0L7 5L6 12M7 5L14 4", x + 10, y - h + 12, null, 2, "#a75c3e");
  if (side) line(g, [x, y + U - h - 1, x + U, y + U - h - 1], "#e39a70", 3);
};
export const boulder = (g: G, x: number, y: number, left: number, shake = 0) => {
  const k = 0.62 + left * 0.07;
  shade(g, x, y + 9, 17 * k);
  g.save();
  g.translate(x + shake * 2, y + 8);
  g.scale(k, k);
  poly(g, [-17, 0, -19, -13, -10, -25, 5, -28, 17, -18, 19, -4, 14, 2]);
  done(g, "#9893b2", 2.8);
  curve(g, "M-9 -21L4 -24L11 -17L-2 -14Z", 0, 0, "#c4c0d8", 0);
  line(g, [-2, -14, -5, -4, 0, 0], "#6f6a8c", 2);
  g.restore();
};
/** An old trunk, half in the ground. */
export const trunk = (g: G, x: number, y: number, left: number, shake = 0) => {
  const k = left / 8;
  shade(g, x, y + 9, 18);
  g.save();
  g.translate(x + shake * 2, y + 9);
  const h = 12 + 26 * k;
  rod(g, [2, -h * 0.6, 15, -h * 0.6 - 11 * k - 2], "#8d6242", 4);
  poly(g, [-10, 1, -8, -h, 7, -h - 2, 11, 1]);
  done(g, "#a9744a", 2.6);
  line(g, [-3, -h + 6, -4, -4], "#7d5030", 2);
  line(g, [3, -h + 9, 4, -8], "#7d5030", 2);
  oval(g, -0.5, -h - 1, 7.6, 3.4);
  done(g, "#e8c08a", 2.2);
  oval(g, -0.5, -h - 1, 3, 1.3);
  g.strokeStyle = "#a9744a";
  g.lineWidth = 1.4;
  g.stroke();
  g.restore();
};
export const saw = (
  g: G,
  x: number,
  y: number,
  p: { on: boolean; log: number; plank: number; time: number; t: number },
) => {
  const w = U * 2;
  shade(g, x + U, y + U - 1, 40, 8);
  /* legs, the table and the blade */
  for (const u of [8, w - 13]) {
    box(g, x + u, y + 18, 6, 21, 2);
    done(g, C.woodD, 2);
  }
  g.save();
  g.translate(x + U + 2, y + 17);
  g.rotate(p.on ? p.time * 14 : 0.2);
  g.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      r = i % 2 ? 17 : 14;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  done(g, "#dfe7f5", 2.4);
  oval(g, 0, 0, 4);
  done(g, "#e5484d", 2);
  g.restore();
  if (p.on) {
    good(g, "log", x + 14 + p.t * 34, y + 13, 1.05);
    good(g, "plank", x + 52 + p.t * 18, y + 14, 0.7);
  }
  box(g, x + 2, y + 18, w - 4, 11, 3);
  done(g, C.woodL, 2.6);
  line(g, [x + 8, y + 23, x + w - 10, y + 23], "#c58a48", 1.6);
};

/* ---------- what gets built ---------- */
export const hatch = (g: G, x: number, y: number, open: number, time: number) => {
  const knock = open < 1 && time % 2.6 < 0.5 ? Math.abs(Math.sin(time * 26)) * 3 : 0;
  box(g, x - 18, y - 14, 36, 30, 5);
  done(g, open >= 1 ? "#3b2240" : "#6b4a3c", 2.8);
  if (open >= 1) {
    for (const u of [-6, 6]) line(g, [x + u, y - 10, x + u, y + 13], C.woodL, 2.8);
    for (const v of [-5, 2, 9]) line(g, [x - 6, y + v, x + 6, y + v], C.woodL, 2.8);
    box(g, x - 18, y - 32, 36, 18, 4);
    done(g, "#b8743c", 2.6);
  } else {
    box(g, x - 15, y - 12 - knock, 30, 24, 3);
    done(g, "#b8743c", 2.4);
    for (const u of [-5, 5]) line(g, [x + u, y - 11 - knock, x + u, y + 11 - knock], "#8a4f24", 2);
    oval(g, x + 9, y + 1 - knock, 2.6);
    done(g, C.gold, 1.6);
  }
};
export const well = (g: G, x: number, y: number, part: number, time: number) => {
  shade(g, x, y + 12, 22, 9);
  if (part <= 0) return;
  oval(g, x, y + 5, 18, 10);
  done(g, "#8a84a8", 2.6);
  oval(g, x, y - 1 - part * 4, 18, 10);
  done(g, "#b7b2cc", 2.6);
  oval(g, x, y - 1 - part * 4, 12, 6);
  done(g, part >= 1 ? "#4aa8e8" : "#4a3a55", 2);
  if (part < 1) return;
  oval(g, x + Math.sin(time * 2) * 4, y - 5, 5, 1.6);
  g.fillStyle = "#bfe7ff";
  g.fill();
  for (const u of [-15, 15]) rod(g, [x + u, y - 4, x + u, y - 36], C.woodL, 3.4);
  poly(g, [x - 24, y - 34, x, y - 50, x + 24, y - 34]);
  done(g, "#e5484d", 2.6);
};
export const tower = (g: G, x: number, y: number, part: number, time: number) => {
  shade(g, x, y + 12, 20, 8);
  const h = 74 * Math.max(0.12, part);
  for (const u of [-1, 1]) rod(g, [x + u * 16, y + 10, x + u * 9, y + 10 - h], C.woodL, 4);
  for (let v = 10; v < h - 4; v += 15) {
    const a = mix(16, 9, v / 74),
      b = mix(16, 9, Math.min(1, (v + 13) / 74));
    line(g, [x - a, y + 10 - v, x + b, y - 3 - v], C.wood, 3);
  }
  if (part < 1) return;
  box(g, x - 17, y - 72, 34, 13, 3);
  done(g, C.wood, 2.6);
  poly(g, [x - 20, y - 88, x, y - 101, x + 20, y - 88]);
  done(g, "#3f7be0", 2.6);
  for (const u of [-14, 14]) rod(g, [x + u, y - 72, x + u, y - 88], C.woodL, 2.6);
  curve(g, `M0 0C8 -5 ${12 + Math.sin(time * 5) * 2} 3 20 -2V10C12 14 8 6 0 11Z`, x, y - 118, "#ffc928", 2);
  line(g, [x, y - 101, x, y - 119], C.ink, 3);
};
/** The big rock in the way. part: how far it has rolled, shake: somebody pushes. */
export const bigRock = (g: G, x: number, y: number, part: number, shake: number) => {
  const up = part * 15;
  shade(g, x, y + 28, 40, 14);
  g.save();
  g.translate(x + shake * 1.6, y - 8 - up);
  g.beginPath();
  g.moveTo(-39, 14);
  g.bezierCurveTo(-46, -18, -28, -44, 2, -45);
  g.bezierCurveTo(32, -45, 45, -18, 39, 13);
  g.bezierCurveTo(34, 38, -32, 40, -39, 14);
  g.closePath();
  done(g, "#9893b2", 3);
  g.save();
  g.clip();
  /* it rolls: the light patches and cracks move over it */
  g.translate(0, -part * 46);
  for (const v of [0, 62]) {
    curve(g, "M-24 -22C-14 -38 10 -40 22 -30C10 -26 -8 -24 -24 -22Z", 0, v, "#c4c0d8", 0);
    line(g, [-12, 0 + v, -4, 10 + v, -8, 22 + v], "#6f6a8c", 3);
    line(g, [14, -14 + v, 20, -4 + v, 15, 5 + v], "#6f6a8c", 2.6);
    oval(g, -25, 8 + v, 5, 3.4);
    g.fillStyle = "#827d9f";
    g.fill();
  }
  g.restore();
  g.restore();
};
/** How many have to push, and how many do. */
const crowd = (g: G, x: number, y: number, p: { folk: number; push: number; first: boolean; time: number }) => {
  const w = p.folk * 19 + 12,
    v = y + Math.sin(p.time * 2.4) * 1.5,
    c = p.first ? C.gold : C.cream;
  curve(g, "M-6 -1L0 8L6 -1", x, v + 13, c, 2.6);
  box(g, x - w / 2, v - 15, w, 29, 9);
  done(g, c, 2.6);
  g.fillStyle = c;
  g.fillRect(x - 5, v + 10, 10, 3.4);
  for (let i = 0; i < p.folk; i++) {
    const a = x + (i - (p.folk - 1) / 2) * 19,
      on = i < p.push;
    g.beginPath();
    g.moveTo(a - 6.5, v + 9);
    g.bezierCurveTo(a - 6.5, v - 4, a + 6.5, v - 4, a + 6.5, v + 9);
    g.closePath();
    done(g, on ? "#36a45a" : "#e3d1a5", on ? 2 : 1.6);
    oval(g, a, v - 6, 4.6);
    done(g, on ? "#36a45a" : "#e3d1a5", on ? 2 : 1.6);
  }
  if (p.first) star(g, x + w / 2 - 1, v - 14, 9, "#fff");
};
/* ---------- gates and their plates: the same color and the same sign ---------- */
export const GATE = ["#ff7a6b", "#5aa9ff", "#7ecf6a"];
/** 0 a ring, 1 a triangle, 2 a square. */
export const sign = (g: G, x: number, y: number, r: number, n: number, c = "#fff", w = 2) => {
  if (!n) oval(g, x, y, r * 0.86);
  else if (n === 1) poly(g, [x, y - r * 1.05, x + r, y + r * 0.72, x - r, y + r * 0.72]);
  else box(g, x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56, 1.5);
  done(g, c, w);
};
/** A plate in the ground. down: 0 to 1, how far somebody has pressed it in. */
export const plate = (g: G, x: number, y: number, n: number, down: number) => {
  const h = 6 * (1 - down * 0.75);
  oval(g, x, y + 7, 21, 12);
  done(g, "#5c3a4a", 2.4);
  box(g, x - 17, y + 5 - h, 34, h + 2, 2);
  g.fillStyle = "#8a84a8";
  g.fill();
  oval(g, x, y + 7 - h, 18, 10);
  done(g, "#c4c0d8", 2.4);
  oval(g, x, y + 7 - h, 13.5, 7.2);
  done(g, GATE[n], 1.8);
  g.save();
  g.translate(x, y + 7 - h);
  g.scale(1, 0.6);
  sign(g, 0, 0, 6.5, n, "#fff", 0);
  g.restore();
};
/** One row of stakes over so many cells. open: 0 to 1, how far they are in the ground. */
export const stakes = (g: G, x: number, y: number, cells: number, n: number, open: number, front: boolean) => {
  const h = mix(40, 3, open),
    w = cells * U,
    k = cells * 3;
  g.fillStyle = "rgba(60,25,40,.3)";
  g.fillRect(x, y - 3, w, 8);
  for (let i = 0; i < k; i++) {
    const a = x + ((i + 0.5) * w) / k;
    poly(g, [a - 5.6, y + 3, a - 5.6, y - h + 5, a, y - h - 3 * (1 - open), a + 5.6, y - h + 5, a + 5.6, y + 3]);
    done(g, i % 2 ? "#a9744a" : "#b98257", 2.2);
  }
  if (open > 0.7) return;
  box(g, x - 1, y - h * 0.62, w + 2, 8, 2);
  done(g, GATE[n], 2.2);
  if (front) {
    oval(g, x + w / 2, y - h * 0.55, 11);
    done(g, GATE[n], 2.4);
    sign(g, x + w / 2, y - h * 0.55, 6, n, "#fff", 0);
  }
};
/** What a plate waits for: somebody, or so many stones, after which nobody has to stand there any more. */
export const waits = (
  g: G,
  x: number,
  y: number,
  p: { n: number; who: boolean; stone: number; first: boolean; time: number },
) => {
  const w = (p.who ? 30 : 0) + (p.stone ? 56 : 0);
  if (!w) return;
  const v = y + Math.sin(p.time * 2.4) * 1.5,
    c = p.first ? C.gold : C.cream;
  curve(g, "M-6 -1L0 8L6 -1", x, v + 13, c, 2.6);
  box(g, x - w / 2, v - 14, w, 27, 9);
  done(g, c, 2.6);
  g.fillStyle = c;
  g.fillRect(x - 5, v + 9, 10, 3.4);
  if (p.who) {
    const a = x - w / 2 + 15;
    g.beginPath();
    g.moveTo(a - 7, v + 9);
    g.bezierCurveTo(a - 7, v - 4, a + 7, v - 4, a + 7, v + 9);
    g.closePath();
    done(g, GATE[p.n], 1.8);
    oval(g, a, v - 5, 5);
    done(g, GATE[p.n], 1.8);
  }
  if (p.stone) {
    const a = x + w / 2 - 54;
    good(g, "stone", a + 15, v, 0.82);
    g.font = "800 19px 'Baloo 2'";
    g.textAlign = "left";
    g.fillStyle = C.ink;
    g.fillText(figures(p.stone), a + 29, v + 6.4);
  }
};
/** What is missing, over the place. */
export const wish = (
  g: G,
  x: number,
  y: number,
  p: { what: Work; plank: number; stone: number; first: boolean; time: number; folk?: number; push?: number },
) => {
  if (p.folk) return crowd(g, x, y, { folk: p.folk, push: p.push ?? 0, first: p.first, time: p.time });
  const l: [Good, number][] = [];
  if (p.plank > 0) l.push(["plank", p.plank]);
  if (p.stone > 0) l.push(["stone", p.stone]);
  if (!l.length) return;
  const w = l.length * 54 + 6,
    v = y + Math.sin(p.time * 2.4) * 1.5;
  curve(g, "M-6 -1L0 8L6 -1", x, v + 13, p.first ? C.gold : C.cream, 2.6);
  box(g, x - w / 2, v - 14, w, 27, 9);
  done(g, p.first ? C.gold : C.cream, 2.6);
  g.fillStyle = p.first ? C.gold : C.cream;
  g.fillRect(x - 5, v + 9, 10, 3.4);
  l.forEach(([k, n], i) => {
    const a = x - w / 2 + 3 + i * 54;
    good(g, k, a + 17, v, 0.82);
    g.font = "800 19px 'Baloo 2'";
    g.textAlign = "left";
    g.fillStyle = C.ink;
    g.fillText(figures(n), a + 32, v + 6.4);
  });
  if (p.first) star(g, x + w / 2 - 1, v - 13, 9, "#fff");
};
export const star = (g: G, x: number, y: number, r: number, c: string, w = 2) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  done(g, c, w);
};
/** Something green, where the sand is gone. */
export const tuft = (g: G, x: number, y: number, k: number, seed: number, time: number) => {
  const s = Math.sin(time * 1.6 + seed) * 1.4;
  if (seed % 5 === 0) {
    /* a small cactus */
    rod(g, [x, y, x, y - 13 * k], "#4f9a5a", 6 * k);
    rod(g, [x + 5 * k, y - 6 * k, x + 7 * k, y - 11 * k], "#4f9a5a", 3 * k);
    oval(g, x, y - 16 * k, 2.4 * k);
    done(g, "#ff8fa8", 1.2);
    return;
  }
  for (const [u, h] of [
    [-5, 9],
    [0, 13],
    [5, 8],
  ])
    line(g, [x + u * 0.5, y, x + u * k + s, y - h * k], seed % 2 ? "#6d9a4a" : "#87ad53", 2.6);
};
