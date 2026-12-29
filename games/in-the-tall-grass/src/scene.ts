// The night on the screen: squares of 16 dots, everything else on top.
import { gateOpen, lit, sees, type Map as Wood, type State } from "./rules.ts";
import { sprite } from "./sprites.ts";

export type G = CanvasRenderingContext2D;
export interface View {
  w: number;
  h: number;
  dpr: number;
  /** One square, always a whole number of dots. */
  k: number;
  x: number;
  y: number;
}
/** The colours of the ground get stranger from chapter to chapter: light, middle, dark, water, and the night over it. */
export const MOOD: [string, string, string, string, string][] = [
  ["#b9dc8f", "#a5cd7c", "#8dba68", "#58a7d6", "rgba(24,22,80,.30)"],
  ["#a9d6a0", "#94c68d", "#7bb079", "#4f9ccb", "rgba(22,20,84,.36)"],
  ["#a3cdb6", "#8cbba3", "#74a48e", "#4a8fc4", "rgba(26,18,86,.40)"],
  ["#a7bfc9", "#92adba", "#7a96a6", "#4577b8", "rgba(24,14,84,.42)"],
  ["#b9b0c9", "#a59bb9", "#8d82a5", "#5a63ae", "rgba(28,10,74,.44)"],
  ["#c9a9b5", "#b793a1", "#9f7989", "#7a4f9a", "rgba(36,6,60,.46)"],
  /* a year later: autumn, late autumn, snow */
  ["#e2d08c", "#d3be78", "#b79f5c", "#5f93b8", "rgba(40,20,74,.34)"],
  ["#d6bb9c", "#c7a988", "#a3805f", "#56809f", "rgba(30,14,68,.36)"],
  ["#f2f6fb", "#e2eaf4", "#b7c6da", "#5577ad", "rgba(28,26,92,.42)"],
];
/** What trees and grass look like in a chapter. */
const LEAVES = ["", "", "", "", "", "", "autumn", "bare", "snow"];
export const rnd = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const dot = (g: G, c: string, x: number, y: number, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const ground = (g: G, mood: number, x: number, y: number) => {
  const [a, b, c] = MOOD[mood];
  dot(g, (x + y) % 2 ? a : b, 0, 0, 16, 16);
  const r = rnd(x + 40, y + 40);
  if (r < 0.5) {
    const u = 2 + Math.floor(r * 22),
      v = 3 + Math.floor(rnd(y + 40, x + 40) * 10);
    dot(g, c, u, v, 1, 2);
    dot(g, c, u + 2, v - 1, 1, 3);
  } else if (r > 0.93) {
    dot(g, "#fff8e8", 6, 7, 3, 1);
    dot(g, "#fff8e8", 7, 6, 1, 3);
    dot(g, "#ffd23f", 7, 7);
  }
};
const water = (g: G, mood: number, x: number, y: number, t: number, up: boolean) => {
  dot(g, MOOD[mood][3], 0, 0, 16, 16);
  if (up)
    (dot(g, "#1b1430", 0, 0, 16, 1), dot(g, MOOD[mood][2], 0, 1, 16, 2), dot(g, "rgba(27,20,48,.35)", 0, 3, 16, 2));
  const a = Math.floor(t * 1.6 + rnd(x, y) * 7) % 4;
  dot(g, "rgba(255,255,255,.55)", 2 + a, 7, 4, 1);
  dot(g, "rgba(255,255,255,.55)", 9 - a, 12, 4, 1);
};
export interface Scene {
  m: Wood;
  s: State;
  /** The turn before, and how far the step has come. */
  from: State;
  t: number;
  time: number;
  mood: number;
  /** Squares that glow because something can be put there. */
  glow: number[];
  target: number;
  /** Which creature a hollow once was, for every one that is out there. */
  hollow: string[];
  walk: number;
  /** Which row of the picture slips aside, 0 for none. */
  slip: number;
  calm: boolean;
  won: number;
}
/** The ground and all trees, with the night over the wood outside. Drawn once, because none of it moves. */
let base: HTMLCanvasElement | null = null,
  baseKey = "";
const still = (v: View, m: Wood, mood: number) => {
  const key = [v.w, v.h, v.dpr, v.k, v.x, v.y, mood, m.cell.join("")].join();
  if (base && key === baseKey) return base;
  baseKey = key;
  base ??= document.createElement("canvas");
  base.width = Math.round(v.w * v.dpr);
  base.height = Math.round(v.h * v.dpr);
  const g = base.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#1b1430";
  g.fillRect(0, 0, base.width, base.height);
  for (let y = -Math.ceil(v.y / v.k); y <= Math.ceil((v.h - v.y) / v.k); y++)
    for (let x = -Math.ceil(v.x / v.k); x < Math.ceil((v.w - v.x) / v.k); x++) {
      const inside = x >= 0 && y >= 0 && x < m.w && y < m.h;
      place(g, v, x, y);
      square(g, mood, x, y, inside ? m.cell[y * m.w + x] : "#");
      if (!inside) shadow(g, mood, 1, true);
    }
  return base;
};
const place = (g: G, v: View, x: number, y: number) => {
  const k = (v.k / 16) * v.dpr;
  g.setTransform(k, 0, 0, k, Math.round((v.x + x * v.k) * v.dpr), Math.round((v.y + y * v.k) * v.dpr));
};
const square = (g: G, mood: number, x: number, y: number, c: string) => {
  ground(g, mood, x, y);
  if (c === "#") g.drawImage(sprite("tree", LEAVES[mood]), 0, 0);
};
const shadow = (g: G, mood: number, a: number, outside: boolean) => {
  g.globalAlpha = a;
  dot(g, MOOD[mood][4], 0, 0, 16, 16);
  if (outside) dot(g, "rgba(16,10,40,.42)", 0, 0, 16, 16);
  g.globalAlpha = 1;
};
/** One foot, with the toes to where it went. */
const foot = (g: G, x: number, y: number, d: number, mood: number) => {
  const c = mood > 7 ? "#5a6f9c" : "#4a2a1e",
    tall = d === 0 || d === 2;
  dot(g, c, x, y, tall ? 3 : 5, tall ? 5 : 3);
  if (d === 0) (dot(g, c, x, y - 2), dot(g, c, x + 2, y - 2));
  else if (d === 2) (dot(g, c, x, y + 6), dot(g, c, x + 2, y + 6));
  else (dot(g, c, d === 3 ? x - 2 : x + 6, y), dot(g, c, d === 3 ? x - 2 : x + 6, y + 2));
};
const FACE = ["up", "side", "down", "side"];
export const draw = (g: G, v: View, q: Scene) => {
  const { m, s, from, t, time, mood } = q,
    W = m.w,
    H = m.h,
    was = gateOpen(m, from),
    open = t > 0.5 ? gateOpen(m, s) : was;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(still(v, m, mood), 0, 0);
  g.imageSmoothingEnabled = false;
  const at = (x: number, y: number) => place(g, v, x, y);
  /* what is on the ground */
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = m.cell[y * W + x];
      if (c !== "~" && c !== "o") continue;
      at(x, y);
      if (c === "~") water(g, mood, x, y, q.calm ? 1 : time, y === 0 || m.cell[(y - 1) * W + x] !== "~");
      if (c === "o") {
        const u = y * W + x,
          p = t > 0.5 ? s : from,
          down = p.you === u || p.foes.includes(u) || p.help.some((h, i) => h === u && m.n.with[i] === "dob");
        g.drawImage(sprite(down ? "sunk" : "stone"), 0, 0);
      }
    }
  /* your last footsteps, while somebody goes in them */
  if (!s.end)
    [1, 0].forEach((i) => {
      const c = s.trail[i];
      if (c === undefined || c === s.you || "~H".includes(m.cell[c]) || (i && c === s.trail[0])) return;
      const n = i ? s.trail[0] : s.you,
        d = m.next[c].indexOf(n);
      at(c % W, Math.floor(c / W));
      g.globalAlpha = i ? 0.75 : 1;
      if (d === 0 || d === 2)
        for (const [u, w] of d
          ? [
              [4, 3],
              [9, 8],
            ]
          : [
              [4, 8],
              [9, 3],
            ])
          foot(g, u, w, d, mood);
      else
        for (const [u, w] of d === 3
          ? [
              [8, 4],
              [3, 9],
            ]
          : [
              [3, 4],
              [8, 9],
            ])
          foot(g, u, w, d, mood);
      g.globalAlpha = 1;
    });
  /* where the tall ones look */
  if (!s.end)
    s.foes.forEach((f, i) => {
      if (m.n.strange[i].kind !== "shade" || lit(m, s, f)) return;
      for (let c = 0; c < m.cell.length; c++)
        if (c !== f && !"#~GH".includes(m.cell[c]) && m.cell[c] !== "," && sees(m, s, f, c, open)) {
          at(c % W, Math.floor(c / W));
          for (const [u, w] of [
            [2, 2],
            [12, 2],
            [2, 12],
            [12, 12],
          ])
            dot(g, "rgba(229,72,77,.8)", u, w, 2, 2);
        }
    });
  for (const c of q.glow) {
    at(c % W, Math.floor(c / W));
    const a = 0.45 + Math.sin(time * 5) * 0.2;
    dot(g, `rgba(255,226,110,${a})`, 1, 1, 14, 14);
    g.strokeStyle = "#fff8e8";
    g.lineWidth = 1;
    g.strokeRect(1.5, 1.5, 13, 13);
  }
  if (q.target >= 0) {
    at(q.target % W, Math.floor(q.target / W));
    g.strokeStyle = "#fff8e8";
    g.lineWidth = 1;
    g.strokeRect(2.5, 2.5, 11, 11);
  }
  /* everything that stands, from the back to the front */
  const things: { y: number; f: () => void }[] = [],
    put = (y: number, f: () => void) => things.push({ y, f }),
    between = (a: number, b: number): [number, number] => [
      mix(a % W, b % W, t),
      mix(Math.floor(a / W), Math.floor(b / W), t),
    ];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = m.cell[y * W + x];
      if (c === "G")
        put(y - (open ? 0.4 : 0), () => {
          at(x, y);
          g.drawImage(sprite(open ? "open" : "gate"), 0, 0);
        });
      else if (c === "H")
        put(y - 0.3, () => {
          at(x, y);
          g.drawImage(sprite("home"), 0, 0);
        });
      else if (c === ",") {
        /* half of it behind whoever stands in it, half in front */
        put(y - 0.35, () => {
          const sway = q.calm ? 0 : Math.round(Math.sin(time * 1.4 + x * 1.3 + y) * 0.7);
          at(x, y);
          g.drawImage(sprite("grass0", LEAVES[mood]), 0, 0, 16, 9, sway, 0, 16, 9);
        });
        put(y + 0.24, () => {
          at(x, y);
          g.drawImage(sprite("grass0", LEAVES[mood]), 0, 9, 16, 7, 0, 9, 16, 7);
        });
      }
    }
  s.help.forEach((h, i) => {
    const h0 = from.help[i],
      name = m.n.with[i];
    if (h < 0 && h0 < 0) return;
    /* a hop out of the arms, or into them */
    const [x, y] = between(h0 === -1 ? from.you : h0 < 0 ? h : h0, h === -1 ? s.you : h < 0 ? h0 : h),
      hop = h === h0 ? 0 : Math.sin(t * Math.PI) * 0.5;
    if (h < 0 && t >= 1) return;
    const wet = name === "wim";
    put(y - (wet ? 0.3 : 0.01), () => {
      at(x, y - hop + (wet ? 0.12 : 0));
      const bob = !q.calm && h === h0 ? Math.floor(time * 2 + i) % 2 : 0;
      g.drawImage(sprite(name), 0, bob ? 1 : 0, 16, 16);
      if (name === "skree" && h >= 0 && !q.calm) {
        const u = Math.floor(time * 3) % 3;
        dot(g, "#fff8e8", 13 + u, 3 - u, 1, 3);
        dot(g, "#fff8e8", 12 + u, 5 - u, 2, 1);
      }
    });
  });
  s.foes.forEach((f, i) => {
    const kind = m.n.strange[i].kind,
      f0 = from.foes[i],
      [x, y] = between(f0, f),
      frozen = lit(m, s, f);
    put(y, () => {
      const flip = f % W < f0 % W,
        step = f !== f0 && t < 1 ? Math.floor(t * 4) % 2 : 0,
        off = q.calm || frozen ? 0 : kind === "shade" ? Math.round(Math.sin(time * 2.2 + i) * 0.6) : 0;
      let name = "shade",
        tint = "",
        turn = flip;
      if (kind === "twin") {
        name = `${FACE[s.face]}0`;
        if (step && FACE[s.face] === "side") name = "side1";
        tint = "twin";
        turn = s.face === 1;
      } else if (kind === "still") {
        const dx = (f % W) - (s.you % W),
          dy = Math.floor(f / W) - Math.floor(s.you / W);
        name = [dy < 0, dx > 0, dy > 0, dx < 0][s.face] || frozen ? "still" : "still1";
      } else if (kind === "small") name = step ? "small1" : "small0";
      else if (kind === "hollow") {
        name = q.hollow[i];
        tint = "hollow";
      }
      at(x + (turn ? 1 : 0), y);
      if (turn) g.scale(-1, 1);
      if (kind === "shade" && !q.calm) g.globalAlpha = 0.92;
      g.drawImage(sprite(name, tint), 0, step - off);
      g.globalAlpha = 1;
      at(x, y);
      /* it has seen something */
      if (kind === "shade" && s.mind[i] >= 0 && !frozen && !s.end) {
        dot(g, "#fff8e8", 6, -8, 4, 7);
        dot(g, "#e5484d", 7, -7, 2, 3);
        dot(g, "#e5484d", 7, -3, 2, 1);
      }
      if (kind === "hollow" && !frozen && !s.end)
        for (let a = 0; a < 2; a++) dot(g, s.odd === a ? "#fff8e8" : "rgba(255,248,232,.35)", 5 + a * 4, -3, 2, 2);
    });
  });
  if (!(s.end === "home" && t >= 1)) {
    const [x, y] = between(from.you, s.you);
    put(y + 0.02, () => {
      const move = from.you !== s.you && t < 1,
        kind = FACE[s.face],
        step = move ? Math.floor(q.walk * 2) % 2 : 0;
      at(x + (s.face === 3 ? 1 : 0), y);
      if (s.face === 3) g.scale(-1, 1);
      g.drawImage(sprite(kind === "side" && step ? "side1" : `${kind}0`), 0, step ? -1 : 0);
    });
  }
  things.sort((a, b) => a.y - b.y);
  for (const o of things) o.f();
  /* the night lies over everything. Lumi makes a hole in it, and it is a bit lighter around you */
  const lamp = m.n.with.indexOf("lumi"),
    l = s.help[lamp] ?? -1,
    [yx, yy] = between(from.you, s.you);
  for (let y = -1; y <= H; y++)
    for (let x = -1; x <= W; x++) {
      const inside = x >= 0 && y >= 0 && x < W && y < H,
        near = Math.abs(x - yx) + Math.abs(y - yy) < 1.5;
      at(x, y);
      if (!inside) {
        if (!near) continue;
        square(g, mood, x, y, "#");
        shadow(g, mood, 0.45, true);
        continue;
      }
      const c = y * W + x;
      if (l >= 0 && lit(m, s, c)) dot(g, "rgba(255,214,90,.2)", 0, 0, 16, 16);
      else if (m.cell[c] !== "H") shadow(g, mood, near ? 0.45 : 1, false);
    }
  if (q.won > 0) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = `rgba(255,232,160,${Math.min(0.5, q.won)})`;
    g.fillRect(0, 0, v.w * v.dpr, v.h * v.dpr);
  }
  /* the picture slips */
  if (q.slip && !q.calm) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const y = Math.floor((v.y + rnd(q.slip, 1) * v.k * H) * v.dpr),
      h = Math.floor((0.15 + rnd(q.slip, 2) * 0.5) * v.k * v.dpr),
      d = Math.round((rnd(q.slip, 3) - 0.5) * v.k * v.dpr * 0.7);
    g.drawImage(g.canvas, 0, y, v.w * v.dpr, h, d, y, v.w * v.dpr, h);
  }
};
