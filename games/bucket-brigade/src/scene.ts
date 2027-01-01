// The picture: a street in the evening, seen from the roof. What is far away is small. Nothing here decides anything.
import { figures } from "../../../shared/texts.ts";
import {
  COLS,
  due,
  LEFT,
  middle,
  REACH,
  RIGHT,
  ROOF,
  SIGHT,
  SLIDE,
  spread,
  strength,
  type Big,
  type Fire,
  type Flame,
  type Level,
  type Who,
} from "./rules";
export type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2,
  INK = "#2a1836",
  DEEP = 9,
  /** Where the street ends for the eye. */
  FAR = 400;
const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 0) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
const done = (g: G, fill: string | CanvasGradient, line = 2, c = INK) => {
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.lineWidth = line;
  g.lineJoin = "round";
  g.strokeStyle = c;
  g.stroke();
};
const stroke = (g: G, p: number[], c: string, w: number) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = c;
  g.stroke();
};
export const words = (g: G, t: string, x: number, y: number, size: number, fill = "#fff", edge = size * 0.24) => {
  g.font = `800 ${size}px 'Baloo 2', sans-serif`;
  g.textAlign = "center";
  g.lineJoin = "round";
  if (edge) {
    g.strokeStyle = INK;
    g.lineWidth = edge;
    g.strokeText(t, x, y);
  }
  g.fillStyle = fill;
  g.fillText(t, x, y);
};
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/* ---------- where things are on the screen ---------- */
/** top: nothing that has to be read stands above it, there is the message. */
export const eye = { w: 360, h: 640, cx: 180, far: 90, near: 520, u: 35, roof: 580, dpr: 1, top: 0 };
/** Screen place of a point on the street, and how long one step is there. */
export const at = (x: number, z: number): [number, number, number] => {
  const s = DEEP / (z + DEEP);
  return [eye.cx + (x - 5) * eye.u * s, eye.far + (eye.near - eye.far) * s, eye.u * s];
};
/** Which x on the line of the squad is under a finger. */
export const under = (px: number) => 5 + (px - eye.cx) / eye.u;

/* ---------- small pictures that are drawn once ---------- */
const small = (w: number, h: number, k: number, f: (g: G) => void) => {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = c.getContext("2d")!;
  g.scale(k, k);
  f(g);
  return c;
};
/** A flame with a face, 40 wide and 52 high, its foot at 20, 50. */
const flame = (g: G, i: number, blue: boolean, ice: boolean) => {
  const a = [0, 3, -3][i],
    [out, mid, hot] = ice
      ? ["#8fc7e8", "#c9e9f7", "#ffffff"]
      : blue
        ? ["#3f62d8", "#6fa4ff", "#e2f2ff"]
        : ["#e8432a", "#ff9a2b", "#ffe36b"];
  g.beginPath();
  g.moveTo(20 + a * 1.6, 3);
  g.bezierCurveTo(24 + a, 14, 37, 20, 36, 35);
  g.bezierCurveTo(35, 46, 28, 50, 20, 50);
  g.bezierCurveTo(12, 50, 5, 46, 4, 35);
  g.bezierCurveTo(4, 27, 9, 25, 9 - a * 0.6, 14);
  g.bezierCurveTo(15, 18, 15 + a, 12, 20 + a * 1.6, 3);
  done(g, out, 2.6);
  g.beginPath();
  g.moveTo(20 + a, 15);
  g.bezierCurveTo(24, 23, 31, 27, 30, 36);
  g.bezierCurveTo(30, 44, 25, 47, 20, 47);
  g.bezierCurveTo(14, 47, 10, 44, 10, 36);
  g.bezierCurveTo(10, 30, 17, 25, 20 + a, 15);
  done(g, mid, 0);
  oval(g, 20, 40, 6.5, 6);
  done(g, hot, 0);
  g.fillStyle = INK;
  for (const x of [14, 25]) {
    oval(g, x, 33, 2.2, 3);
    g.fill();
  }
  stroke(g, blue ? [11, 28, 16, 30] : [11.5, 27.5, 15, 28.5], INK, 1.8);
  stroke(g, blue ? [29, 28, 24, 30] : [28, 27.5, 24.5, 28.5], INK, 1.8);
  oval(g, 19.6, 40, 3, ice ? 0.8 : 2.4);
  done(g, "#7a1f2b", 0);
};
/** A villager from behind, 30 wide and 44 high, the feet at 15, 42. */
const COATS = ["#3f7fc8", "#4a9c78", "#8a5fb0", "#c8703a", "#3f9aa8"];
const villager = (g: G, c: number, leg: number) => {
  for (const q of [-1, 1]) stroke(g, [15 + q * 3, 30, 15 + q * 3.6, 40 - (leg === q ? 4 : 0)], INK, 4.4);
  box(g, 7, 18, 16, 15, 5);
  done(g, COATS[c], 2.2);
  stroke(g, [8.5, 26, 21.5, 26], "#ffe36b", 2);
  stroke(g, [22, 22, 26, 17, 25, 10], INK, 4.6);
  stroke(g, [22, 22, 26, 17, 25, 10], COATS[c], 2);
  stroke(g, [25, 12, 25, 3], "#8a8fa8", 3.4);
  oval(g, 15, 12, 7);
  done(g, "#e9b48a", 2);
  /* a helmet with a brim in the neck */
  g.beginPath();
  g.moveTo(6, 13);
  g.bezierCurveTo(5, 0, 25, 0, 24, 13);
  g.bezierCurveTo(20, 17, 10, 17, 6, 13);
  done(g, "#ffc928", 2);
  stroke(g, [15, 3.5, 15, 14], "#d98a0b", 2);
};
type Pic = HTMLCanvasElement;
let FLAMES: Pic[][] = [],
  TINY: Pic[][] = [],
  PEOPLE: Pic[][] = [],
  PUFF: Pic,
  back: Pic;
const makePictures = () => {
  const k = Math.min(2.2, Math.max(1, eye.dpr) * 1.1);
  FLAMES = [0, 1, 2].map((s) => [0, 1, 2].map((i) => small(40, 52, k, (g) => flame(g, i, s === 1, s === 2))));
  TINY = [0, 1, 2].map((s) =>
    [0, 1, 2].map((i) => small(40, 52, 0.42 * eye.dpr, (g) => flame(g, i, s === 1, s === 2))),
  );
  PEOPLE = COATS.map((_, c) => [0, -1, 1].map((l) => small(30, 44, k * 1.1, (g) => villager(g, c, l))));
  PUFF = small(40, 40, 1, (g) => {
    const q = g.createRadialGradient(20, 20, 2, 20, 20, 19);
    q.addColorStop(0, "rgba(255,255,255,.95)");
    q.addColorStop(0.6, "rgba(240,240,255,.6)");
    q.addColorStop(1, "rgba(240,240,255,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 40, 40);
  });
};

/* ---------- what never moves ---------- */
const street = (g: G, a: number, b: number, stones: string, edge: string) => {
  const [ax, ay] = at(a, FAR),
    [bx] = at(b, FAR),
    [cx, cy] = at(b, -2.4),
    [dx] = at(a, -2.4);
  poly(g, [ax, ay, bx, ay, cx, cy, dx, cy]);
  done(g, stones, 0);
  g.save();
  g.clip();
  /* paving stones, a row for every 0.8 steps */
  for (let r = 0; r < 44; r++) {
    const z = -2.4 + r * 0.8,
      n = Math.round((b - a) / 0.8);
    for (let i = -1; i <= n; i++) {
      const t = rnd(r * 17 + i, 3);
      if (t < 0.42) continue;
      const x = a + (i + (r % 2) / 2) * 0.8,
        [x0, y0, u0] = at(x, z),
        [x1, y1] = at(x + 0.72, z + 0.66);
      if (y0 - y1 < 1.2) continue;
      box(g, x0, y1, Math.max(1, x1 - x0 + 0.04 * u0), y0 - y1, Math.min(4, (y0 - y1) * 0.3));
      g.fillStyle = t > 0.72 ? "rgba(255,226,190,.13)" : "rgba(45,20,50,.14)";
      g.fill();
    }
  }
  g.restore();
  for (const x of [a, b]) {
    const [p, q] = at(x, FAR),
      [r, s] = at(x, -2.4);
    poly(g, [p - 0.6, q, p + 0.6, q, r + eye.u * 0.09, s, r - eye.u * 0.09, s]);
    done(g, edge, 0);
  }
};
const house = (g: G, x: number, z: number, side: number, i: number) => {
  const [px, py, u] = at(x, z),
    w = u * 3.2,
    h = u * (2.4 + rnd(i, 2)),
    wall = ["#e9c79a", "#d9a88a", "#c9b6a0", "#e2b988"][i % 4],
    x0 = side < 0 ? px - w : px;
  box(g, x0, py - h, w, h);
  done(g, wall, 2);
  for (const q of [0.25, 0.72]) {
    box(g, x0 + w * q - u * 0.28, py - h * 0.72, u * 0.56, u * 0.7, 1);
    done(g, "#ffe9a0", 1.6);
  }
  poly(g, [x0 - u * 0.4, py - h, x0 + w / 2, py - h - u * 1.8, x0 + w + u * 0.4, py - h]);
  done(g, ["#a5563f", "#8d5a6a", "#b0713a"][i % 3], 2);
};
const makeBack = (l: Level) => {
  back = small(eye.w, eye.h, eye.dpr, (g) => {
    const { w, h, far } = eye,
      q = g.createLinearGradient(0, 0, 0, far + 20);
    q.addColorStop(0, "#5b4a8c");
    q.addColorStop(0.55, "#e0785f");
    q.addColorStop(1, "#ffd58a");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    oval(g, eye.cx + eye.u * 2, far + 2, eye.u * 1.2);
    done(g, "#fff0b8", 0);
    for (const [c, a, b] of [
      ["#a65a6e", 26, 0.011],
      ["#7d5a6a", 13, 0.017],
    ] as const) {
      g.beginPath();
      g.moveTo(0, far + 40);
      for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, far + 6 - Math.abs(Math.sin(x * b + a)) * a);
      g.lineTo(w, far + 40);
      g.closePath();
      done(g, c, 0);
    }
    const m = g.createLinearGradient(0, far, 0, h);
    m.addColorStop(0, "#8a9a58");
    m.addColorStop(1, "#5f8a4a");
    g.fillStyle = m;
    g.fillRect(0, far + 4, w, h);
    for (let i = 0; i < 90; i++) {
      const z = rnd(i, 1) * 26 - 2,
        side = i % 2 ? 1 : -1,
        [x, y, u] = at(5 + side * (5.2 + rnd(i, 2) * 9), z);
      stroke(
        g,
        [x - u * 0.12, y - u * 0.25, x, y, x + u * 0.12, y - u * 0.28],
        "rgba(45,80,40,.5)",
        Math.max(1, u * 0.06),
      );
    }
    for (let i = 9; i >= 0; i--) {
      house(g, -0.9, 3 + i * 5.4, -1, i);
      house(g, 10.9, 4.4 + i * 5.4, 1, i + 2);
    }
    street(g, LEFT, RIGHT, "#a08478", "#6b5560");
    if (l.side) street(g, 0, SIDEWAY, "#93806f", "#6b5560");
    if (l.buckets) {
      /* the wooden channel */
      const [ax, ay] = at(7.75, FAR),
        [bx] = at(9.85, FAR),
        [cx, cy] = at(9.85, -3),
        [dx] = at(7.75, -3);
      poly(g, [ax - 2, ay, bx + 2, ay, cx + eye.u * 0.2, cy, dx - eye.u * 0.2, cy]);
      done(g, "#9c6535", 2);
      poly(g, [ax, ay, bx, ay, cx, cy, dx, cy]);
      done(g, "#4aa3dc", 1.6);
    }
    /* how far the water reaches */
    const [rx, ry] = at(LEFT, REACH),
      [sx] = at(RIGHT, REACH);
    g.setLineDash([5, 5]);
    stroke(g, [rx, ry, sx, ry], "rgba(255,255,255,.6)", 1.6);
    g.setLineDash([]);
  });
};
const SIDEWAY = 2.5;

/* ---------- the pump on wheels ---------- */
/** About 60 wide with its wheels at 0, 0. n people are at the handles, and they pump as soon as everybody is there. */
const pump = (g: G, t: number, n = 0, places = 0, runs = false) => {
  const a = runs ? Math.sin(t * 9) * 0.2 : 0.16;
  const crew = (behind: boolean) => {
    for (let i = 0; i < Math.min(places, 14); i++) {
      const side = i % 2 ? 1 : -1,
        row = i >> 1,
        far = row % 2 === 0;
      if (far !== behind) continue;
      const x = side * (22 + Math.floor(row / 2) * 9 + (far ? 4 : 0)),
        y = far ? -7 : 3;
      if (i < n)
        g.drawImage(
          PEOPLE[(i * 3 + 1) % PEOPLE.length][0],
          x - 9,
          y - 26 + (runs ? Math.sin(t * 9) * side * 2.4 : 0),
          18,
          26.5,
        );
      else {
        /* a free place */
        oval(g, x, y - 1, 6.5, 2.6);
        done(g, "rgba(255,243,214,.55)", 1.2, "rgba(42,24,54,.7)");
      }
    }
  };
  crew(true);
  for (const q of [-1, 1]) {
    oval(g, q * 12, -7, 8, 8);
    done(g, "#8a5a34", 2.2);
    oval(g, q * 12, -7, 2.4, 2.4);
    done(g, "#ffc928", 1.4);
    for (let i = 0; i < 4; i++) {
      const w = (i * Math.PI) / 4;
      stroke(
        g,
        [q * 12 + Math.cos(w) * 6.6, -7 + Math.sin(w) * 6.6, q * 12 - Math.cos(w) * 6.6, -7 - Math.sin(w) * 6.6],
        INK,
        1,
      );
    }
  }
  box(g, -19, -27, 38, 17, 4);
  done(g, "#d23f3a", 2.2);
  box(g, -19, -16, 38, 4, 1);
  done(g, "#ffc928", 1.4);
  /* a kettle of copper, and the beam on top of it */
  g.beginPath();
  g.moveTo(-8, -27);
  g.bezierCurveTo(-11, -44, 11, -44, 8, -27);
  g.closePath();
  done(g, "#e09a4a", 2.2);
  stroke(g, [-3.5, -36, -4.5, -30], "rgba(255,255,255,.7)", 2);
  g.save();
  g.translate(0, -42);
  g.rotate(a);
  stroke(g, [-29, 0, 29, 0], INK, 5.4);
  stroke(g, [-29, 0, 29, 0], "#a86f3f", 2.8);
  for (const q of [-1, 1]) {
    stroke(g, [q * 29, -5, q * 29, 6], INK, 5);
    stroke(g, [q * 29, -5, q * 29, 6], "#ffc928", 2.4);
  }
  oval(g, 0, 0, 3.4, 3.4);
  done(g, "#ffc928", 1.6);
  g.restore();
  crew(false);
};

/* ---------- who helps ---------- */
/** All about 40 wide with their feet at 0, 0. */
export const helper = (g: G, who: Who, t: number, asleep = false) => {
  const blink = asleep || (t * 0.8) % 3 < 0.1;
  const eyes = (x: number, y: number, d: number, r = 2) => {
    for (const s of [-1, 1])
      if (blink) stroke(g, [x + s * d - 2.4, y, x + s * d, y + 1.6, x + s * d + 2.4, y], INK, 1.8);
      else {
        oval(g, x + s * d, y, r, r * 1.3);
        done(g, INK, 0);
      }
  };
  if (who === "pump") {
    g.save();
    g.scale(0.72, 0.72);
    pump(g, t, 0, 0, !asleep);
    g.restore();
  } else if (who === "elephant") {
    const s = Math.sin(t * 2) * 1.5;
    for (const x of [-11, 9]) {
      box(g, x - 4, -12, 9, 12, 2);
      done(g, "#7f93b8", 2);
    }
    oval(g, 0, -20, 18, 13);
    done(g, "#8ea3c8", 2.2);
    for (const q of [-1, 1]) {
      oval(g, q * 14, -34, 8.5, 11 + s * 0.3, q * 0.25);
      done(g, "#a9b9d8", 2);
    }
    oval(g, 0, -34, 11.5, 11);
    done(g, "#8ea3c8", 2.2);
    eyes(0, -36, 5);
    g.beginPath();
    g.moveTo(-3.5, -31);
    g.bezierCurveTo(-5, -18, 2 + s, -14, 9 + s, asleep ? -14 : -22);
    g.lineTo(12 + s, asleep ? -10 : -19);
    g.bezierCurveTo(6, -8, -1, -16, 4, -31);
    g.closePath();
    done(g, "#8ea3c8", 2);
  } else if (who === "smith") {
    for (const x of [-5, 5]) stroke(g, [x, -10, x, -1], INK, 5);
    box(g, -11, -30, 22, 22, 6);
    done(g, "#c9504a", 2.2);
    box(g, -8, -26, 16, 18, 3);
    done(g, "#6b4a35", 1.8);
    for (const q of [-1, 1]) {
      stroke(g, [q * 11, -26, q * 16, -18, q * 12, -12], INK, 7);
      stroke(g, [q * 11, -26, q * 16, -18, q * 12, -12], "#d99a70", 4);
    }
    oval(g, 0, -38, 9);
    done(g, "#d99a70", 2);
    g.beginPath();
    g.moveTo(-10, -38);
    g.bezierCurveTo(-12, -52, 12, -52, 10, -38);
    g.bezierCurveTo(5, -43, -5, -43, -10, -38);
    done(g, "#5a3326", 2);
    oval(g, 7, -48, 4.5);
    done(g, "#5a3326", 1.8);
    eyes(0, -37, 3.6, 1.6);
    stroke(g, [-2.5, -33, 0, -32, 2.5, -33], INK, 1.6);
  } else if (who === "snow") {
    for (const q of [-1, 1]) {
      oval(g, q * 5, -1.5, 5, 2.6);
      done(g, "#ff9d3c", 1.8);
      oval(g, q * 13, -19, 4, 11, q * -0.3);
      done(g, "#2f3f66", 1.8);
    }
    oval(g, 0, -22, 14, 21);
    done(g, "#2f3f66", 2.2);
    oval(g, 0, -17, 9.5, 14.5);
    done(g, "#fff", 0);
    for (const q of [-1, 1]) {
      oval(g, q * 4.4, -33, 5, 5.6);
      done(g, "#fff", 0);
    }
    eyes(0, -33, 4, 1.7);
    poly(g, [-4, -29, 4, -29, 0, -24]);
    done(g, "#ff9d3c", 1.6);
    /* a scarf */
    stroke(g, [-11, -24, 0, -21, 11, -24], INK, 7);
    stroke(g, [-11, -24, 0, -21, 11, -24], "#7fd0ff", 4);
  } else {
    const s = Math.sin(t * 2) * 1.5;
    g.beginPath();
    for (const [x, y, r] of [
      [-13, -14, 10],
      [13, -14, 10],
      [-5, -22 - s, 12],
      [8, -21 - s, 10],
      [0, -12, 13],
    ]) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
    g.lineWidth = 4.4;
    g.strokeStyle = INK;
    g.stroke();
    g.fillStyle = "#c3cbe2";
    g.fill();
    eyes(0, -17, 5, 1.9);
    if (!asleep) for (const q of [-1, 1]) stroke(g, [q * 8, -23, q * 2.5, -21], INK, 1.8);
    stroke(g, [-3, -9, 0, -10.5, 3, -9], INK, 1.8);
  }
};
export const picture = (who: Who, px = 44) =>
  small(48, 56, (px / 48) * 2, (g) => {
    g.translate(24, 53);
    helper(g, who, 1);
  }).toDataURL();

/* ---------- things that move ---------- */
export interface Look {
  t: number;
  /** Where the squad walks to, for the legs. */
  going: number;
  puffs: { x: number; y: number; r: number; t: number }[];
  sparks: { x: number; t: number; to: number }[];
  texts: { x: number; y: number; t: number; what: string; c: string; size: number }[];
  /** Since the elephant blew, since the cloud came. */
  wave: number;
  rain: number;
  /** Since a barrel was full. */
  up: number;
  who: Who | null;
  /** Buckets that were taken, by number. */
  took: Set<number>;
  shake: number;
  ready: boolean;
}
export const newLook = (): Look => ({
  t: 0,
  going: 0,
  puffs: [],
  sparks: [],
  texts: [],
  wave: 9,
  rain: 9,
  up: 9,
  who: null,
  took: new Set(),
  shake: 0,
  ready: true,
});
const GLASS = { x: 1.3, z: 5.4, tall: 5.6, wide: 2 };
/** Where the barrel is: its middle, its foot, and how long one step is there. */
export const barrelAt = () => at(GLASS.x, GLASS.z);
const glass = (g: G, f: Fire, l: Level, v: Look, i: number) => {
  const b = l.barrels![i],
    /* the next one slides forward when the first is done */
    k = i === f.barrel ? Math.max(0, 1 - v.up * 1.6) : 1,
    order = i - f.barrel - (i === f.barrel ? 0 : 0) + (i === f.barrel ? (f.barrel ? k : 0) : 0),
    [x, y, u] = at(GLASS.x, GLASS.z + order * 5.4),
    w = u * GLASS.wide,
    h = u * GLASS.tall,
    full = i === f.barrel ? f.fill / b.need : 0,
    top = y - h * (0.1 + 0.84 * full);
  if (b.who === "pump") {
    const on = i === f.barrel ? Math.floor(f.fill + 1e-9) : 0,
      k = u / 24;
    oval(g, x, y, u * 1.5, u * 0.36);
    done(g, "rgba(30,15,40,.3)", 0);
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    pump(g, v.t, on, b.need);
    g.restore();
    /* what it wants and what it gives. Below the pump, or it covers the number of the barrel behind it,
       and beside it when the phone lies on its side: there the words at the start stand below */
    const flat = eye.w > eye.h,
      sx = x - (flat ? u * 3 : 0),
      sy = y - (flat ? u * 1.8 : 0),
      left = b.need - on,
      more = left > 9 ? u * 0.26 : 0;
    box(g, sx - u * 1.15 - more, sy + u * 0.5, u * 2.3 + more * 2, u * 1.1, u * 0.28);
    done(g, "#fff3d6", 2);
    words(g, figures(left), sx - u * 0.66 - more * 0.7, sy + u * 1.33, u * 0.86, INK, 0);
    const px = sx - u * 0.12 + more * 0.6;
    oval(g, px, sy + u * 0.83, u * 0.17);
    done(g, INK, 0);
    box(g, px - u * 0.24, sy + u * 1.03, u * 0.48, u * 0.36, u * 0.14);
    done(g, INK, 0);
    words(g, figures(`×${b.times ?? 2}`), sx + u * 0.65 + more * 0.8, sy + u * 1.33, u * 0.86, "#2f7fc8", 0);
    return;
  }
  oval(g, x, y + u * 0.1, w * 0.66, w * 0.2);
  done(g, "rgba(30,15,40,.3)", 0);
  /* a foot of brass */
  box(g, x - w * 0.6, y - u * 0.95, w * 1.2, u * 1.05, u * 0.16);
  done(g, "#c98a2c", 2);
  box(g, x - w / 2, y - h, w, h - u * 0.9, [w * 0.12, w * 0.12, 0, 0]);
  g.fillStyle = "rgba(220,240,255,.28)";
  g.fill();
  g.save();
  g.clip();
  const y0 = y - u * 0.9;
  if (full > 0) {
    g.fillStyle = "rgba(74,163,232,.75)";
    g.fillRect(x - w / 2, Math.min(y0, top), w, Math.max(0, y0 - top));
    oval(g, x, Math.min(y0, top), w / 2, w * 0.1);
    g.fillStyle = "#a9dcff";
    g.fill();
  }
  g.restore();
  g.save();
  g.translate(x, Math.min(y0 - u * 0.05, top + u * 0.45) + Math.sin(v.t * 3 + i) * u * 0.05 * (full ? 1 : 0));
  g.scale(u / 27, u / 27);
  helper(g, b.who, v.t + i, true);
  g.restore();
  box(g, x - w / 2, y - h, w, h - u * 0.9, [w * 0.12, w * 0.12, 0, 0]);
  g.lineWidth = 2;
  g.strokeStyle = INK;
  g.stroke();
  stroke(g, [x - w * 0.36, y - h * 0.92, x - w * 0.36, y - h * 0.3], "rgba(255,255,255,.7)", Math.max(1.4, u * 0.1));
  oval(g, x, y - h, w * 0.54, w * 0.12);
  g.strokeStyle = "#c98a2c";
  g.lineWidth = Math.max(2, u * 0.14);
  g.stroke();
  if (b.leak) {
    const q = (v.t * 1.4) % 1;
    oval(g, x + w * 0.6, y - u * 0.8 + q * u * 0.9, u * 0.1, u * 0.14);
    done(g, "#7fd0ff", 1);
    stroke(g, [x + w * 0.3, y - u * 1.5, x + w * 0.38, y - u * 1.1, x + w * 0.3, y - u * 0.7], INK, 1.6);
  }
  words(g, figures(Math.ceil(b.need - (i === f.barrel ? f.fill : 0))), x, y - u * 0.16, u * 0.92);
};
const bucket = (g: G, sign: string, x: number, y: number, u: number, t: number) => {
  const k = u * 0.72,
    c = sign === "x" ? "#b8453c" : sign === "2" ? "#ffc928" : sign === "3" ? "#4a9c78" : "#c98d52";
  g.save();
  g.translate(x, y + Math.sin(t * 4 + x) * u * 0.05);
  poly(g, [-k, -k * 1.15, k, -k * 1.15, k * 0.74, k * 0.3, -k * 0.74, k * 0.3]);
  done(g, c, Math.max(1, u * 0.06));
  oval(g, 0, -k * 1.15, k, k * 0.26);
  done(g, sign === "x" ? "#5a2630" : "#8fd6ff", Math.max(1, u * 0.06));
  if (sign === "x")
    stroke(g, [k * 0.1, -k * 0.9, -k * 0.2, -k * 0.5, k * 0.3, -k * 0.2, 0, k * 0.2], INK, Math.max(1, u * 0.07));
  if (u > 9) words(g, figures(sign === "x" ? "−3" : sign === "2" ? "×2" : `+${sign}`), 0, k * 0.02, k * 1.02);
  g.restore();
};
const stove = (g: G, z: number, w: Pick<Big, "gift"> & { col: number; wide: number }, t: number, cold: boolean) => {
  const [x, y, u] = at((middle(w.col) + middle(w.col + w.wide - 1)) / 2, z),
    k = (u * w.wide * 0.6) / 40,
    s = cold ? 0 : Math.sin(t * 5);
  g.save();
  g.translate(x, y);
  oval(g, 0, 0, 20 * k, 5 * k);
  done(g, "rgba(30,15,40,.35)", 0);
  g.scale(k, k);
  for (const q of [-1, 1]) {
    box(g, q * 11 - 4, -12 - Math.max(0, q * s) * 4, 8, 12, 2);
    done(g, "#4a4560", 2);
  }
  g.rotate(s * 0.04);
  box(g, 5, -66, 9, 18, 1);
  done(g, "#4a4560", 2);
  box(g, 3, -69, 13, 5, 1);
  done(g, "#6a6484", 2);
  g.beginPath();
  g.moveTo(-15, -52);
  g.bezierCurveTo(-24, -40, -23, -18, -16, -9);
  g.lineTo(16, -9);
  g.bezierCurveTo(23, -18, 24, -40, 15, -52);
  g.closePath();
  done(g, cold ? "#7f95b5" : "#5b5478", 2.4);
  box(g, -17, -55, 34, 5, 2);
  done(g, "#7a7398", 2);
  /* a face with a fire in its mouth */
  for (const q of [-1, 1]) {
    oval(g, q * 7, -41, 3.6, 4);
    done(g, cold ? "#cfe6f5" : "#ffd24a", 1.6);
    oval(g, q * 6.4, -40, 1.5, 1.9);
    done(g, INK, 0);
    stroke(g, [q * 11.5, -47.5, q * 3.5, -44], INK, 2.4);
  }
  box(g, -11, -32, 22, 15, 4);
  done(g, cold ? "#a9d0e8" : "#ff7a2b", 2);
  if (!cold)
    for (const q of [-6, 0, 6]) {
      const f = 7 + Math.sin(t * 13 + q) * 2.5;
      poly(g, [q - 3.6, -18, q, -18 - f, q + 3.6, -18]);
      done(g, "#ffe36b", 0);
    }
  for (const q of [-5.5, 0, 5.5]) stroke(g, [q, -31, q, -18], INK, 1.6);
  if (w.gift) {
    box(g, -13, -68, 14, 13, 3);
    done(g, "#ffc928", 2);
    stroke(g, [-6, -68, -6, -74, -13, -76], INK, 3);
    words(g, figures(`×${w.gift}`), -6, -58, 9.5, "#fff", 2.6);
  }
  g.restore();
};
/** What it still takes to put a stove out. Over the mist and below the message, it is the number to plan with. */
const stoveNumber = (
  g: G,
  z: number,
  hp: number,
  max: number,
  w: Pick<Big, "gift"> & { col: number; wide: number },
) => {
  const [x, y, u] = at((middle(w.col) + middle(w.col + w.wide - 1)) / 2, z),
    k = (u * w.wide * 0.6) / 40,
    size = Math.max(13, 14 * k),
    wd = Math.max(26, 34 * k),
    ty = Math.max(y - (w.gift ? 80 : 74) * k, eye.top + size + 9);
  g.globalAlpha = Math.max(0, Math.min(1, 3 - (2 * z) / SIGHT));
  box(g, x - wd / 2, ty - 5, wd, 6, 3);
  done(g, "#3a2540", 1.4);
  if (hp > 0) {
    box(g, x - wd / 2 + 1, ty - 4, Math.max(2, (wd - 2) * (hp / max)), 4, 2);
    done(g, "#ff5c49", 0);
  }
  words(g, figures(Math.ceil(hp)), x, ty - 7, size);
  g.globalAlpha = 1;
};
const drawFlames = (g: G, f: Fire, v: Look, from: number, to: number) => {
  const cold = f.t < f.frozen;
  f.cols.forEach((col, c) => {
    const x = middle(c);
    /* far ones first */
    let hi = col.length - 1;
    while (hi >= 0 && col[hi].z > to) hi--;
    for (let i = hi; i >= 0; i--) {
      const q: Flame = col[i];
      if (q.z < from) break;
      const [px, py, u] = at(x, q.z),
        fr = cold ? 0 : Math.floor(v.t * 7 + q.max * 3 + c * 1.7 + i * 0.7) % 3,
        w = u * 0.84 * (q.max > 1 ? 1.12 : 1) * (0.72 + 0.28 * (q.hp / q.max)),
        h = w * 1.3,
        hop = cold ? 0 : Math.abs(Math.sin(v.t * 6 + c + q.z * 5)) * u * 0.09;
      g.drawImage((w * eye.dpr < 17 ? TINY : FLAMES)[cold ? 2 : q.max > 1 ? 1 : 0][fr], px - w / 2, py - h - hop, w, h);
    }
  });
};
/** How far before or behind the line villager i stands: three rows at most, so that nobody hides behind the roof. */
const depth = (i: number, n: number) => ((i * 0.7548 + 0.3) % 1) * Math.min(1.5, n * 0.1) - 0.35;
/** What the hoses point at: the nearest thing in front of each, the barrel, or nothing. */
const target = (f: Fire, l: Level, x: number): [number, number, number] => {
  if (!l.side && x < LEFT) {
    if (!l.barrels?.[f.barrel]) return [x, REACH, 0];
    const u = at(GLASS.x, GLASS.z)[2];
    return [GLASS.x + (x - GLASS.x) * 0.35, GLASS.z, u * GLASS.tall];
  }
  let best = REACH + 0.5;
  for (let c = 0; c < f.cols.length; c++)
    if (Math.abs(middle(c) - x) <= 0.31) {
      best = Math.min(best, f.cols[c][0]?.z ?? 99);
      for (const w of f.bigs) if (c >= w.col && c < w.col + w.wide) best = Math.min(best, w.z);
    }
  return [x, best, 0];
};
const jets = (g: G, f: Fire, l: Level, v: Look) => {
  const n = Math.min(f.squad, 26),
    pow = strength(f) / 3,
    lines: number[][] = [];
  for (let i = 0; i < n; i++) {
    const x = f.x + spread(i, f.squad);
    /* at the buckets they have their hands full, and at the pump they would only make it wet */
    if (x > RIGHT || (x < LEFT && l.barrels?.[f.barrel]?.who === "pump")) continue;
    const back = depth(i, f.squad),
      [ax, ay, u] = at(x, back),
      [tx, tz, up] = target(f, l, x),
      [bx, by] = at(tx, tz);
    lines.push([
      ax + u * 0.2,
      ay - u * 0.95,
      (ax + bx) / 2,
      Math.min(ay, by - up) - u * (0.7 + tz * 0.1),
      bx,
      by - up - u * 0.1,
    ]);
  }
  if (!lines.length) return;
  const path = () => {
    g.beginPath();
    for (const [a, b, c, d, e, q] of lines) {
      g.moveTo(a, b);
      g.quadraticCurveTo(c, d, e, q);
    }
  };
  const w = Math.min(6, 2 + pow * 0.7) * (eye.u / 36);
  g.lineCap = "round";
  path();
  g.strokeStyle = "rgba(70,160,235,.75)";
  g.lineWidth = w + 1.6;
  g.stroke();
  g.setLineDash([eye.u * 0.5, eye.u * 0.32]);
  g.lineDashOffset = -v.t * eye.u * 13;
  g.strokeStyle = pow > 3 ? "#ffffff" : "#d6f1ff";
  g.lineWidth = w * 0.62;
  g.stroke();
  g.setLineDash([]);
  /* where it lands */
  for (let i = 0; i < lines.length; i += Math.ceil(lines.length / 9)) {
    const [, , , , x, y] = lines[i],
      r = eye.u * (0.16 + 0.12 * rnd(Math.floor(v.t * 18) + i, 4));
    g.globalAlpha = 0.8;
    g.drawImage(PUFF, x - r * 2, y - r * 2, r * 4, r * 4);
    g.globalAlpha = 1;
  }
};
const squad = (g: G, f: Fire, v: Look) => {
  const n = Math.min(f.squad, 70),
    all = Array.from({ length: n }, (_, i) => ({
      i,
      x: f.x + spread(i, f.squad),
      z: depth(i, f.squad),
    })).sort((a, b) => b.z - a.z);
  for (const { i, x, z } of all) {
    const [px, py, u] = at(x, z),
      w = u * 0.95,
      h = w * 1.47,
      leg = Math.abs(v.going) > 0.4 ? 1 + (Math.floor(v.t * 11 + i) % 2) : 0;
    g.drawImage(PEOPLE[i % PEOPLE.length][leg], px - w / 2, py - h * 0.95, w, h);
  }
};
/** How many they are, on the edge of the roof below them. */
const count = (g: G, f: Fire) => {
  const x = at(f.x, 0)[0],
    y = eye.roof + 15;
  box(g, x - 22, y - 13, 44, 26, 10);
  done(g, "#fff3d6", 2);
  words(g, figures(f.squad), x, y + 7.5, 22, INK, 0);
};
/** The thatched roof at the bottom: a hole for every flame that got through. */
const roof = (g: G, f: Fire, v: Look) => {
  const { w, h, roof: y } = eye,
    q = g.createLinearGradient(0, y, 0, h);
  q.addColorStop(0, "#f0c860");
  q.addColorStop(1, "#b98530");
  g.beginPath();
  g.moveTo(-4, h + 4);
  g.lineTo(-4, y + 7);
  const n = Math.ceil(w / 22);
  for (let i = 0; i <= n; i++) g.quadraticCurveTo(i * 22 - 11, y - 3 - rnd(i, 9) * 4, i * 22 + 4, y + 6);
  g.lineTo(w + 4, h + 4);
  g.closePath();
  done(g, q, 2.6);
  for (let i = 0; i < w / 7; i++) {
    const a = y + 9 + rnd(i, 5) * 18;
    stroke(g, [i * 7 + 2, a, i * 7 + rnd(i, 6) * 5, a + 13], "rgba(120,75,25,.4)", 1.8);
  }
  const lost = ROOF - f.roof,
    wide = Math.min(w, eye.u * 10.6);
  for (let i = 0; i < ROOF; i++) {
    const x = eye.cx - wide / 2 + ((((i * 7) % ROOF) + 0.5) / ROOF) * wide,
      k = i < lost ? 1 : 0;
    if (!k) continue;
    oval(g, x, y + 22, 12, 7);
    done(g, "#4a2a24", 1.6);
    const s = f.over === "lost" ? 1.9 : 0.62,
      fr = Math.floor(v.t * 7 + i) % 3;
    g.drawImage(FLAMES[0][fr], x - 13 * s, y + 24 - 34 * s, 26 * s, 34 * s);
  }
};
export const sizeScene = (l: Level) => {
  makePictures();
  makeBack(l);
};
export const drawScene = (g: G, f: Fire, l: Level, v: Look, dt: number, mist: number) => {
  v.t += dt;
  for (const k of ["wave", "rain", "up"] as const) v[k] += dt;
  v.shake = Math.max(0, v.shake - dt * 24);
  g.save();
  if (v.shake > 0.2) g.translate(Math.sin(v.t * 71) * v.shake, Math.cos(v.t * 83) * v.shake);
  g.drawImage(back, 0, 0, eye.w, eye.h);
  if (l.buckets) {
    /* ripples that run with the buckets */
    for (let i = 0; i < 14; i++) {
      const z = ((((i * 1.9 - f.t * SLIDE) % 26) + 26) % 26) - 2,
        [a, y] = at(7.95 + rnd(i, 2) * 0.8, z),
        [b] = at(8.8 + rnd(i, 3) * 0.8, z);
      stroke(g, [a, y, b, y], "rgba(255,255,255,.45)", Math.max(1, at(0, z)[2] * 0.05));
    }
    for (let i = Math.min(l.buckets.length - 1, f.taken + 18); i >= Math.max(0, f.taken - 3); i--) {
      const q = l.buckets[i],
        z = (due(i) - f.t) * SLIDE;
      if (q === "." || z > SIGHT * 1.15 || z < -3 || v.took.has(i)) continue;
      const [x, y, u] = at(8.8, z);
      bucket(g, q, x, y, u, v.t);
    }
  }
  if (l.barrels) for (let i = Math.min(l.barrels.length - 1, f.barrel + 1); i >= f.barrel; i--) glass(g, f, l, v, i);
  /* the street, from far to near */
  const bigs = [...f.bigs].sort((a, b) => b.z - a.z);
  let to = SIGHT * 1.5;
  for (const w of bigs) {
    if (w.z > to) continue;
    drawFlames(g, f, v, w.z, to);
    stove(g, w.z, w, v.t, f.t < f.frozen);
    to = w.z;
  }
  drawFlames(g, f, v, 0, to);
  /* mist over what is too far to be counted */
  if (mist) {
    const q = g.createLinearGradient(0, eye.far - 14, 0, at(0, SIGHT * 0.62)[1]);
    q.addColorStop(0, "rgba(255,206,140,.95)");
    q.addColorStop(1, "rgba(255,206,140,0)");
    g.fillStyle = q;
    g.fillRect(0, eye.far - 14, eye.w, at(0, SIGHT * 0.62)[1] - eye.far + 14);
  }
  for (const w of bigs) if (w.z <= SIGHT * 1.5) stoveNumber(g, w.z, w.hp, w.max, w);
  if (!v.ready && !f.over) jets(g, f, l, v);
  /* the helpers who stay */
  const stays = (["elephant", "smith", "pump"] as const).filter((w) => f.helpers[w] !== undefined);
  stays.forEach((w, k) => {
    const i = f.helpers.pump !== undefined && w === "smith" ? 1 : k,
      [x, y, u] = at(0.7 + i * 1.5, 1.6 - i * 0.7);
    if (w === "pump") {
      /* it rolls to the side, and there they pump */
      const k = Math.min(1, v.up * 1.4),
        [px, py, pu] = at(1.3 - 0.7 * k, 5.4 - 2.7 * k),
        n = l.barrels!.find((b) => b.who === w)!.need;
      g.save();
      g.translate(px, py);
      g.scale(pu / 29, pu / 29);
      pump(g, v.t, n, n, true);
      g.restore();
      return;
    }
    g.save();
    g.translate(x, y);
    g.scale(u / 21, u / 21);
    if (w === "smith") g.translate(0, Math.abs(Math.sin(v.t * 9)) * -3);
    helper(g, w, v.t);
    g.restore();
  });
  if (v.wave < 0.9) {
    const z = v.wave * 13;
    for (let i = 0; i < 16; i++) {
      const [x, y, u] = at(LEFT + (i + 0.5) * 0.3, Math.min(REACH, z + Math.sin(i * 2) * 0.5)),
        r = u * 0.9;
      g.globalAlpha = 1 - v.wave;
      g.drawImage(PUFF, x - r, y - r * 1.4, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }
  if (v.rain < 1.6) {
    const [x, y, u] = at(5, 7);
    g.save();
    g.translate(x, y - u * 5.4);
    g.scale(u / 8, u / 8);
    helper(g, "cloud", v.t);
    g.restore();
    for (let i = 0; i < 70; i++) {
      const [a, b, q] = at(LEFT + rnd(i, 1) * 4.8, rnd(i, 2) * REACH),
        k = (v.t * 3 + rnd(i, 3)) % 1;
      stroke(g, [a, b - q * 3 * (1 - k), a, b - q * 3 * (1 - k) + q * 0.5], "rgba(170,220,255,.9)", 2);
    }
  }
  for (const p of v.puffs) {
    p.t += dt;
    const k = p.t / 0.5,
      r = p.r * (0.7 + k);
    g.globalAlpha = Math.max(0, 1 - k);
    g.drawImage(PUFF, p.x - r, p.y - r - k * p.r * 1.6, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  v.puffs = v.puffs.filter((p) => p.t < 0.5);
  squad(g, f, v);
  roof(g, f, v);
  if (f.over !== "lost") count(g, f);
  for (const s of v.sparks) {
    s.t += dt;
    const k = Math.min(1, s.t / 0.45),
      [x, y, u] = at(middle(s.x), 0),
      py = y + (eye.roof + 20 - y) * k - Math.sin(k * Math.PI) * u * 1.6;
    g.drawImage(FLAMES[0][0], x + (s.to - x) * k - u * 0.4, py - u, u * 0.8, u * 1.04);
  }
  v.sparks = v.sparks.filter((s) => s.t < 0.45);
  for (const q of v.texts) {
    q.t += dt;
    g.globalAlpha = Math.max(0, Math.min(1, 2.6 - q.t * 2.2));
    words(g, q.what, q.x, q.y - q.t * 34, q.size, q.c);
  }
  g.globalAlpha = 1;
  v.texts = v.texts.filter((q) => q.t < 1.2);
  g.restore();
};
export { COLS };
