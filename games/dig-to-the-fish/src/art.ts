// The fish, the earth and everything in it, drawn in code. All in points of the world, y goes down.
import { TAU, clamp } from "../../../shared/maths.ts";
import { CELL, GRASS, GX, GY, H, W } from "./rules.ts";

export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  water: "#2aa9f5",
  waterL: "#a6e6ff",
  waterD: "#0f74cf",
  lava: "#ff6a1a",
  lavaL: "#ffd84a",
  lavaD: "#c5260f",
  fish: "#ff7d8e",
  fishD: "#d9476c",
  fishL: "#ffd3cf",
  fin: "#ffc23d",
  hole: "#4d2b22",
  crust: "#5b4a63",
};
type G2 = CanvasRenderingContext2D;
/** The same noise for the same place, so stones do not move. */
export const spot = (x: number, y: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const oval = (g: G2, x: number, y: number, a: number, b: number, c: string, line = 0, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, a, b, turn, 0, TAU);
  g.fillStyle = c;
  g.fill();
  if (line) {
    g.strokeStyle = C.ink;
    g.lineWidth = line;
    g.stroke();
  }
};

/* ---------- outlines of what is in the grid ---------- */
export interface Outline {
  /** Everything above the line, as one path. */
  body: Path2D;
  /** Only its edge, for lines. */
  edge: Path2D;
  /** The parts of the edge that look up: grass, and light on water. */
  top: Path2D;
}
/** The outline of all places where the grid is above a value, or only of those in a part of the world (left, top, right, bottom).
    Neighbouring full cells become one box, so this is quick. */
export const outline = (field: Float32Array, level: number, part = [0, 0, W, H]): Outline => {
  const [i0, j0] = [part[0], part[1]].map((v) => Math.max(0, Math.floor(v / CELL))),
    i1 = Math.min(GX - 1, Math.ceil(part[2] / CELL)),
    j1 = Math.min(GY - 1, Math.ceil(part[3] / CELL));
  const body = new Path2D(),
    edge = new Path2D(),
    top = new Path2D();
  for (let j = j0; j < j1; j++) {
    let run = -1;
    for (let i = i0; i < i1; i++) {
      const k = j * GX + i,
        a = field[k] - level,
        b = field[k + 1] - level,
        c = field[k + GX + 1] - level,
        d = field[k + GX] - level,
        full = a > 0 && b > 0 && c > 0 && d > 0;
      if (full) {
        if (run < 0) run = i;
        if (i < i1 - 1) continue;
        body.rect(run * CELL, j * CELL, (i + 1 - run) * CELL, CELL);
        run = -1;
        continue;
      }
      if (run >= 0) {
        body.rect(run * CELL, j * CELL, (i - run) * CELL, CELL);
        run = -1;
      }
      if (a <= 0 && b <= 0 && c <= 0 && d <= 0) continue;
      const x = i * CELL,
        y = j * CELL,
        v = [a, b, c, d],
        p = [
          [x, y],
          [x + CELL, y],
          [x + CELL, y + CELL],
          [x, y + CELL],
        ],
        cut: number[][] = [];
      let first = true;
      for (let e = 0; e < 4; e++) {
        const f = (e + 1) % 4;
        const put = (q: number[]) => {
          if (first) body.moveTo(q[0], q[1]);
          else body.lineTo(q[0], q[1]);
          first = false;
        };
        if (v[e] > 0) put(p[e]);
        if (v[e] > 0 !== v[f] > 0) {
          const t = v[e] / (v[e] - v[f]),
            q = [p[e][0] + (p[f][0] - p[e][0]) * t, p[e][1] + (p[f][1] - p[e][1]) * t];
          cut.push(q);
          put(q);
        }
      }
      body.closePath();
      for (let n = 0; n + 1 < cut.length; n += 2) {
        const [s, t] = [cut[n], cut[n + 1]];
        edge.moveTo(s[0], s[1]);
        edge.lineTo(t[0], t[1]);
        if (Math.abs(t[0] - s[0]) > Math.abs(t[1] - s[1]) * 0.7 && c + d > a + b) {
          top.moveTo(s[0], s[1]);
          top.lineTo(t[0], t[1]);
        }
      }
    }
  }
  return { body, edge, top };
};

/* ---------- what never changes: painted once, larger than the world so wide screens are full too ---------- */
export const sky = (g: G2, x0: number, y0: number, x1: number, y1: number) => {
  const s = g.createLinearGradient(0, Math.min(y0, -80), 0, GRASS);
  s.addColorStop(0, "#58c4f2");
  s.addColorStop(1, "#d8f6ee");
  g.fillStyle = s;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (y0 < -60) oval(g, 310, Math.max(y0 + 90, -120), 22, 22, "#fff2a8");
  g.fillStyle = "#ffffffcc";
  for (const [x, y, r] of [
    [60, -46, 15],
    [230, -84, 18],
    [-120, -70, 20],
    [470, -60, 20],
    [120, -150, 20],
  ])
    for (const [dx, dy, k] of [
      [-1.2, 0.2, 0.7],
      [0, -0.2, 1],
      [1.2, 0.2, 0.75],
    ])
      oval(g, x + dx * r, y + dy * r, r * k * 1.2, r * k * 0.8, "#ffffffd0");
  /* hills far away */
  for (const [c, h, w, d] of [
    ["#a5dcc0", 34, 170, 0],
    ["#7cc894", 20, 120, 60],
  ] as [string, number, number, number][]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x0, GRASS + 4);
    for (let x = x0; x <= x1 + 6; x += 6)
      g.lineTo(x, GRASS - h * (0.55 + 0.45 * Math.sin((x + d) / (w / TAU)) * Math.cos((x - d) / 97)));
    g.lineTo(x1 + 6, GRASS + 4);
    g.fill();
  }
};
/** Lit earth for the walls, or the darker earth at the back of a tunnel. */
export const soil = (g: G2, x0: number, x1: number, y1: number, back: boolean) => {
  const s = g.createLinearGradient(0, GRASS, 0, Math.max(y1, 560));
  for (const [t, c] of (back
    ? [
        [0, "#5c3427"],
        [0.5, "#472623"],
        [1, "#341c26"],
      ]
    : [
        [0, "#a9683a"],
        [0.3, "#96562f"],
        [0.7, "#7a4230"],
        [1, "#5f3338"],
      ]) as [number, string][])
    s.addColorStop(t, c);
  g.fillStyle = s;
  g.fillRect(x0, GRASS - 20, x1 - x0, y1 - GRASS + 20);
  const light = back ? "rgba(255,190,140,.05)" : "rgba(255,214,160,.16)",
    dark = back ? "rgba(0,0,0,.14)" : "rgba(52,20,20,.16)";
  /* layers */
  g.lineWidth = back ? 5 : 7;
  for (let y = 78; y < y1; y += 74) {
    g.strokeStyle = dark;
    g.beginPath();
    for (let x = x0; x <= x1 + 12; x += 12) {
      const q = y + Math.sin(x / 46 + y) * 7 + Math.sin(x / 19 + y * 2) * 2;
      if (x === x0) g.moveTo(x, q);
      else g.lineTo(x, q);
    }
    g.stroke();
  }
  for (let y = GRASS + 14; y < y1; y += 17)
    for (let x = Math.floor(x0 / 17) * 17; x < x1; x += 17) {
      const a = spot(x, y),
        b = spot(y, x);
      if (a > 0.5) continue;
      const px = x + b * 15,
        py = y + a * 28,
        r = 1.2 + b * 2.2;
      oval(g, px, py, r * 1.3, r, a > 0.25 ? light : dark, 0, a * 6);
      if (!back && a < 0.045) {
        /* a pebble */
        oval(g, px, py, 5.5, 4, "#c9a386", 0, b * 3);
        oval(g, px - 1.2, py - 1.2, 2.4, 1.4, "#ecd3b8", 0, b * 3);
      }
    }
  if (back) return;
  /* things somebody lost */
  const bone = (x: number, y: number, turn: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.fillStyle = "#f0dcc0";
    g.fillRect(-9, -2, 18, 4);
    for (const [a, b] of [
      [-9, -2.4],
      [-9, 2.4],
      [9, -2.4],
      [9, 2.4],
    ])
      oval(g, a, b, 3, 3, "#f0dcc0");
    g.restore();
  };
  bone(26, 350, 0.5);
  bone(334, 398, -0.7);
  bone(-60, 240, 0.9);
  bone(430, 190, 0.2);
  g.strokeStyle = "#f0dcc0";
  g.lineWidth = 2.4;
  g.lineCap = "round";
  for (const [x, y] of [
    [326, 520],
    [-90, 420],
    [450, 470],
  ]) {
    g.beginPath();
    for (let a = 0; a < 11; a += 0.3) g.lineTo(x + Math.cos(a) * a * 1.1, y + Math.sin(a) * a * 1.1);
    g.stroke();
  }
};
export const stone = (g: G2, x0: number, x1: number, y1: number) => {
  const s = g.createLinearGradient(0, GRASS, 0, y1);
  s.addColorStop(0, "#a9a4c4");
  s.addColorStop(1, "#77709b");
  g.fillStyle = s;
  g.fillRect(x0, -80, x1 - x0, y1 + 80);
  for (let y = 0; y < y1; y += 26)
    for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) {
      const a = spot(x + 3, y + 9),
        b = spot(y + 5, x);
      g.fillStyle = a > 0.5 ? "rgba(255,255,255,.13)" : "rgba(35,18,59,.12)";
      g.beginPath();
      const cx = x + a * 20,
        cy = y + b * 18;
      for (let n = 0; n < 5; n++)
        g.lineTo(cx + Math.cos(n * 1.257 + a * 3) * (6 + b * 9), cy + Math.sin(n * 1.257 + a * 3) * (4 + a * 7));
      g.fill();
    }
};
export const grass = (g: G2, top: Path2D) => {
  g.lineCap = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = 13;
  g.stroke(top);
  g.strokeStyle = "#4cb648";
  g.lineWidth = 9;
  g.stroke(top);
  g.save();
  g.translate(0, -2);
  g.strokeStyle = "#8fdf5a";
  g.lineWidth = 3;
  g.stroke(top);
  g.restore();
};

/* ---------- the fish ---------- */
export type Mood = "dry" | "ok" | "happy" | "fried" | "faint";
/** A round one with a yellow crest. (x, y) is its middle, `turn` its tilt, and it looks left for a negative side. */
export const fish = (g: G2, x: number, y: number, k: number, mood: Mood, time: number, side = 1, turn = 0) => {
  const burnt = mood === "fried",
    body = burnt ? "#3a3140" : C.fish,
    fin = burnt ? "#2a2230" : C.fin,
    wag = Math.sin(time * (mood === "happy" ? 14 : mood === "dry" ? 9 : 5)) * (mood === "faint" || burnt ? 0 : 0.35);
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(k * side, k);
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = 2.4;
  const shape = (c: string, f: () => void) => {
    g.beginPath();
    f();
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.stroke();
  };
  /* tail */
  g.save();
  g.translate(-17, 0);
  g.rotate(wag);
  shape(fin, () => {
    g.moveTo(3, 0);
    g.quadraticCurveTo(-8, -16, -17, -12);
    g.quadraticCurveTo(-11, 0, -17, 12);
    g.quadraticCurveTo(-8, 16, 3, 0);
  });
  g.restore();
  /* crest */
  shape(fin, () => {
    g.moveTo(-10, -13);
    g.quadraticCurveTo(-11, -25, -4, -22);
    g.quadraticCurveTo(-2, -29, 4, -23);
    g.quadraticCurveTo(10, -26, 10, -14);
  });
  shape(body, () => g.ellipse(0, 0, 21, 17.5, 0, 0, TAU));
  if (!burnt) {
    g.save();
    g.beginPath();
    g.ellipse(0, 0, 19.8, 16.3, 0, 0, TAU);
    g.clip();
    oval(g, 3, 13, 20, 11, C.fishL);
    g.strokeStyle = C.fishD;
    g.lineWidth = 2;
    for (const [a, b] of [
      [-12, -4],
      [-12, 4],
      [-6, 0],
    ]) {
      g.beginPath();
      g.arc(a, b, 4, -1.2, 1.2);
      g.stroke();
    }
    oval(g, 4, -11, 9, 3, "rgba(255,255,255,.35)", 0, 0.1);
    g.restore();
    g.strokeStyle = C.ink;
    g.lineWidth = 2.4;
  }
  /* side fin */
  g.save();
  g.translate(-3, 6);
  g.rotate(0.5 + wag * 1.2);
  shape(fin, () => {
    g.moveTo(2, -4);
    g.quadraticCurveTo(-12, -3, -11, 6);
    g.quadraticCurveTo(-3, 9, 2, 3);
  });
  g.restore();
  /* face */
  const cross = (cx: number) => {
    g.beginPath();
    g.moveTo(cx - 3, -7);
    g.lineTo(cx + 3, -1);
    g.moveTo(cx + 3, -7);
    g.lineTo(cx - 3, -1);
    g.stroke();
  };
  if (mood === "faint") {
    cross(4);
    cross(14);
  } else {
    const blink = mood !== "dry" && !burnt && time % 3.4 < 0.12;
    for (const [ex, er] of [
      [4, 6.2],
      [14, 5.2],
    ]) {
      if (blink || mood === "happy") {
        g.beginPath();
        g.arc(
          ex,
          mood === "happy" ? -3 : -6,
          er * 0.7,
          mood === "happy" ? Math.PI : 0,
          mood === "happy" ? TAU : Math.PI,
        );
        g.stroke();
      } else {
        oval(g, ex, -4, er, er * 1.1, "#fff", 2);
        const look = mood === "dry" ? -2.4 : 0;
        oval(g, ex + 1.2, -4 + look, burnt ? 1.4 : 2.7, burnt ? 1.4 : 3, C.ink);
        if (!burnt) oval(g, ex + 2, -5.2 + look, 1, 1, "#fff");
      }
    }
  }
  g.beginPath();
  if (mood === "happy") {
    g.moveTo(6, 6);
    g.quadraticCurveTo(12, 13, 17, 5);
    g.closePath();
    g.fillStyle = "#8c1d3f";
    g.fill();
  } else if (mood === "ok") g.arc(12, 4, 3.6, 0.2, Math.PI - 0.2);
  else g.ellipse(12, 7, 3, 2 + Math.abs(Math.sin(time * 5)) * 2, 0, 0, TAU);
  g.stroke();
  if (mood === "dry" || mood === "happy") {
    if (mood === "dry") oval(g, -7, -17 + ((time * 14) % 9), 2, 3, C.waterL, 1.4);
    else oval(g, 0, 3, 3, 2, "rgba(255,70,110,.5)");
  }
  g.restore();
  if (burnt)
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.7 + i / 3) % 1;
      oval(
        g,
        x + Math.sin(time * 3 + i * 2) * 5 + (i - 1) * 8,
        y - 18 * k - t * 26,
        3 + t * 5,
        3 + t * 5,
        `rgba(70,60,80,${0.5 * (1 - t)})`,
      );
    }
};
/* ---------- the ducks and their doors ---------- */
/** Yellow and violet, each with its light and dark side. */
export const DUCK = [
  { body: "#ffd52e", light: "#fff0a0", dark: "#e09a10" },
  { body: "#a678ff", light: "#dcc8ff", dark: "#6f3fd0" },
];
/** One dot for the yellow duck and two for the violet one, so nobody has to tell the colours apart. */
const dots = (g: G2, x: number, y: number, r: number, who: number) => {
  for (let i = 0; i <= who; i++) oval(g, x + (i - who / 2) * r * 2.9, y, r, r, C.ink);
};
/** A rubber duck. (x, y) is where it sits on the water. */
export const duck = (g: G2, x: number, y: number, k: number, who: number, side = 1, turn = 0) => {
  const c = DUCK[who];
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.save();
  g.scale(k * side, k);
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = 2.6;
  /* body with a tail */
  const body = new Path2D("M-21-11Q-18 7-4 7 17 8 16-5 14-12 4-11-8-6-21-11Z");
  g.fillStyle = c.body;
  g.fill(body);
  g.save();
  g.clip(body);
  oval(g, -2, 8, 20, 5, c.dark);
  g.restore();
  g.stroke(body);
  /* head */
  oval(g, 8, -17, 9.5, 9, c.body, 2.6);
  oval(g, 5.5, -21, 3.6, 2.2, c.light, 0, -0.5);
  /* beak */
  g.beginPath();
  g.moveTo(16, -19);
  g.quadraticCurveTo(25, -18, 24, -14.5);
  g.quadraticCurveTo(19, -12, 15, -13.5);
  g.closePath();
  g.fillStyle = "#ff8a1e";
  g.fill();
  g.stroke();
  oval(g, 10.5, -18.5, 1.9, 2.3, C.ink);
  oval(g, 11.1, -19.3, 0.7, 0.8, "#fff");
  g.restore();
  dots(g, -3 * k * side, -2.5 * k, 2.3 * k, who);
  g.restore();
};
/** The door of a duck: a plate between two pieces of rock. `gone` goes from 0, shut, to 1, open. */
export const door = (g: G2, bar: readonly number[], who: number, gone: number) => {
  const [ax, ay, bx, by, r] = bar,
    c = DUCK[who],
    long = Math.hypot(bx - ax, by - ay),
    /* it slides into the rock on both sides, and its ends stay to be seen */
    half = mix(long / 2 + r, 5, gone);
  g.save();
  g.translate((ax + bx) / 2, (ay + by) / 2);
  g.rotate(Math.atan2(by - ay, bx - ax));
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.beginPath();
    g.roundRect(long / 2 + r - half, -r - 1, half, 2 * r + 2, 3);
    g.fillStyle = c.body;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = c.dark;
    g.fillRect(0, r - 4, long, 6);
    g.fillStyle = c.light;
    g.fillRect(0, -r, long, 3.4);
    g.restore();
    g.strokeStyle = C.ink;
    g.lineWidth = 2.6;
    g.stroke();
    g.restore();
  }
  if (gone < 0.4) {
    g.rotate(-Math.atan2(by - ay, bx - ax));
    dots(g, 0, 0, 2.6, who);
  }
  g.restore();
};
/** A sponge in a gap. Dry it sits at the first end and the gap is open; the more it has drunk (0 to 1), the more of it is filled. */
export const sponge = (g: G2, bar: readonly number[], drunk: number) => {
  const [ax, ay, bx, by, r] = bar,
    gap = Math.hypot(bx - ax, by - ay) + 2 * r,
    long = mix(gap * 0.34, gap + 3, drunk),
    half = mix(r * 0.95, r + 5, drunk);
  g.save();
  g.translate(ax, ay);
  g.rotate(Math.atan2(by - ay, bx - ax));
  g.translate(-r - 1.5, 0);
  /* bumps all around, always the same ones */
  g.beginPath();
  const n = Math.max(3, Math.round(long / 9));
  g.moveTo(0, -half + 3);
  for (let i = 0; i < n; i++)
    g.quadraticCurveTo((long * (i + 0.5)) / n, -half - 2.5, (long * (i + 1)) / n, -half + (i === n - 1 ? 3 : 1));
  g.quadraticCurveTo(long + 3, 0, long, half - 3);
  for (let i = n; i > 0; i--)
    g.quadraticCurveTo((long * (i - 0.5)) / n, half + 2.5, (long * (i - 1)) / n, half - (i === 1 ? 3 : 1));
  g.closePath();
  g.fillStyle = "#c6dc4e";
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = "#3fb4a6";
  g.globalAlpha = clamp(drunk, 0, 1);
  g.fillRect(-4, -half - 4, long + 8, 2 * half + 8);
  g.globalAlpha = 1;
  g.fillStyle = "rgba(255,255,255,.45)";
  g.fillRect(-4, -half - 1, long + 8, 3);
  g.fillStyle = "rgba(35,18,59,.2)";
  g.fillRect(-4, half - 3.5, long + 8, 6);
  g.fillStyle = "rgba(35,18,59,.55)";
  for (let x = 5, i = 0; x < long - 2; x += 6.5, i++) {
    g.beginPath();
    g.ellipse(x, (spot(i, 2) - 0.5) * half * 1.1, 1.3 + spot(i, 7) * 1.2, 1.2 + spot(i, 5), 0, 0, TAU);
    g.fill();
  }
  g.restore();
  g.strokeStyle = C.ink;
  g.lineWidth = 2.4;
  g.lineJoin = "round";
  g.stroke();
  g.restore();
};
/** What it thinks of: a drop. */
export const wish = (g: G2, x: number, y: number, time: number) => {
  const b = Math.sin(time * 3) * 1.5;
  oval(g, x - 13, y + 19 + b, 2.4, 2.4, "#fff", 1.6);
  oval(g, x - 8, y + 13 + b, 3.6, 3.6, "#fff", 1.8);
  oval(g, x + 3, y + b, 15, 12.5, "#fff", 2.2);
  g.beginPath();
  g.moveTo(x + 3, y - 8 + b);
  g.quadraticCurveTo(x + 11, y + 2 + b, x + 3, y + 7.5 + b);
  g.quadraticCurveTo(x - 5, y + 2 + b, x + 3, y - 8 + b);
  g.fillStyle = C.water;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 1.8;
  g.stroke();
};
export const star = (g: G2, x: number, y: number, r: number, on: boolean) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fillStyle = on ? C.gold : "#6b5f86";
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.lineJoin = "round";
  g.stroke();
};
/** A pointing hand, its fingertip at (x, y). */
export const hand = (g: G2, x: number, y: number, k = 1, alpha = 1) => {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.scale(k, k);
  g.rotate(-0.3);
  g.fillStyle = "#fff";
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(-6, 6);
  g.quadraticCurveTo(-6, -1, 0, -1);
  g.quadraticCurveTo(6, -1, 6, 6);
  g.lineTo(6, 26);
  g.quadraticCurveTo(14, 21, 17, 27);
  g.quadraticCurveTo(25, 23, 27, 31);
  g.quadraticCurveTo(34, 30, 34, 38);
  g.quadraticCurveTo(35, 58, 24, 66);
  g.lineTo(3, 66);
  g.quadraticCurveTo(-6, 58, -15, 44);
  g.quadraticCurveTo(-17, 36, -6, 40);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(17, 28);
  g.lineTo(17, 37);
  g.moveTo(27, 32);
  g.lineTo(27, 40);
  g.stroke();
  g.restore();
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
