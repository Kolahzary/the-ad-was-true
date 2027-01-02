// The house with its front off. 400 wide, a floor is 112 high, the floor of the hall is 0 and up is minus.
import { figures, t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, mix, oval, poly, spot, words, type G } from "./brush";
import { guest, porter, sleeper, thing, type Look, type Mood } from "./people";
import { clamp } from "../../../shared/kit";
import * as R from "./rules";
import type { Body, Guest, State } from "./rules";

export const FLOOR = 112,
  WIDE = 400;
export const X = (x: number) => x * 4;
export const Y = (floor: number) => (1 - floor) * FLOOR;
/** What is only there to look at. */
export interface Memo {
  step: Record<string, number>;
  face: Record<string, number>;
  mood: Record<number, { m: Mood; t: number }>;
  cabin: number;
  /** Water through the whole house, for the ad: 0 to 1. */
  sea: number;
  open: number;
}
export const memo = (): Memo => ({ step: {}, face: {}, mood: {}, cabin: 1, sea: 0, open: 0 });

const WALLS = [
  ["#f2b8a0", "#e9a489"],
  ["#a9d3c0", "#94c4af"],
  ["#c9b6e8", "#b8a2dd"],
  ["#f4d58a", "#eac670"],
  ["#a7c7ee", "#90b5e2"],
  ["#f0b3cc", "#e59dbb"],
];
const BLANKET = ["#d6594b", "#3f9f86", "#7a5cc0", "#d98a2b", "#4274c4", "#c94a86"];
export const roomBox = (n: number, floor: number): [number, number, number, number] => [
  n % 2 ? 210 : 74,
  Y(floor) - FLOOR + 8,
  132,
  FLOOR - 8,
];

/* ---------- what never moves ---------- */
export const sky = (g: G, w: number, h: number, ground: number, k: number) => {
  const s = g.createLinearGradient(0, 0, 0, ground);
  s.addColorStop(0, "#1a1244");
  s.addColorStop(0.6, "#35296f");
  s.addColorStop(1, "#7a4d8c");
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    oval(g, spot(i, 1) * w, spot(i, 2) * ground * 0.8, (0.5 + spot(i, 3) * 1.1) * k);
    g.fillStyle = `rgba(255,246,223,${0.3 + spot(i, 4) * 0.6})`;
    g.fill();
  }
  oval(g, w * 0.82, Math.max(74, ground * 0.13), 20 * k);
  g.fillStyle = "#fff1c4";
  g.fill();
  oval(g, w * 0.82 + 8 * k, Math.max(74, ground * 0.13) - 5 * k, 17 * k);
  g.fillStyle = "#251b56";
  g.fill();
  for (const [a, c, y] of [
    [0.9, "#2c2161", 60],
    [1.7, "#231a50", 34],
  ] as const) {
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, ground - (y + Math.sin((x / k) * 0.012 * a + a * 4) * 22) * k);
    g.lineTo(w, h);
    g.fillStyle = c;
    g.fill();
  }
};
const window = (g: G, x: number, y: number, w = 30, h = 34) => {
  box(g, x - w / 2, y, w, h, [w / 2, w / 2, 2, 2]);
  done(g, "#2b2266", 2);
  g.save();
  box(g, x - w / 2, y, w, h, [w / 2, w / 2, 2, 2]);
  g.clip();
  for (let i = 0; i < 4; i++) {
    oval(g, x - w / 2 + spot(i, x + 3) * w, y + spot(i, y) * h, 1.1);
    g.fillStyle = "#fff6df";
    g.fill();
  }
  g.restore();
  line(g, [x, y, x, y + h], "#fff6df", 2);
  line(g, [x - w / 2, y + h * 0.5, x + w / 2, y + h * 0.5], "#fff6df", 2);
  box(g, x - w / 2 - 3, y + h - 1, w + 6, 4.5, 2);
  done(g, "#fff6df", 1.6);
};
const stairs = (g: G, floor: number) => {
  /* from this floor to the one above */
  const y = Y(floor);
  g.save();
  const n = 9;
  g.beginPath();
  g.moveTo(62, y);
  for (let i = 0; i < n; i++) {
    const x = 62 - (i * 48) / n,
      h = y - ((i + 1) * FLOOR) / n;
    g.lineTo(x, h);
    g.lineTo(x - 48 / n, h);
  }
  g.lineTo(10, y - FLOOR + 22);
  g.lineTo(50, y);
  g.closePath();
  done(g, C.woodL, 1.9);
  g.restore();
  line(g, [64, y - 26, 16, y - FLOOR - 20], C.woodD, 3.4);
  for (let i = 0; i < 5; i++) {
    const u = i / 4;
    line(g, [mix(62, 18, u), y - mix(10, FLOOR - 4, u), mix(62, 18, u), y - mix(28, FLOOR + 16, u)], C.woodD, 1.8);
  }
};
const shelf = (g: G, x: number, y: number, what: "towel" | "sheets") => {
  box(g, x - 26, y - 66, 52, 66, 3);
  done(g, C.woodD);
  for (let r = 0; r < 3; r++) {
    box(g, x - 22, y - 62 + r * 21, 44, 18, 1);
    done(g, "#4a2a1e", 0);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(x + s * 11, y - 52 + r * 21);
      thing(g, what, 0.86);
      g.restore();
    }
  }
};
export const still = (g: G, s: State) => {
  const top = s.floors - 1,
    up = Y(top) - FLOOR;
  /* the ground, cut open */
  box(g, -14, 0, WIDE + 28, FLOOR + 14, [0, 0, 8, 8]);
  done(g, C.stoneD, 2.4);
  for (let i = 0; i < 40; i++) {
    const e = i % 2 ? -8 : WIDE + 1;
    box(g, e + spot(i, 1) * 3, 6 + ((i >> 1) * 117) / 20, 6, 4, 1.5);
    g.fillStyle = "rgba(255,255,255,.1)";
    g.fill();
  }
  /* the outer walls */
  box(g, -8, up, WIDE + 16, -up + 2, 2);
  done(g, C.brick, 2.4);
  /* the roof */
  const h = 46;
  g.beginPath();
  g.moveTo(-18, up + 3);
  g.lineTo(46, up - h);
  g.lineTo(WIDE - 46, up - h);
  g.lineTo(WIDE + 18, up + 3);
  g.closePath();
  done(g, "#4a3f8c", 2.6);
  g.save();
  g.clip();
  for (let r = 0; r < 5; r++)
    for (let i = -1; i < 26; i++) {
      g.beginPath();
      g.arc(i * 17 + (r % 2) * 8.5, up - h + r * 10.5, 8.5, 0, Math.PI);
      g.strokeStyle = "rgba(20,10,50,.35)";
      g.lineWidth = 1.6;
      g.stroke();
    }
  g.restore();
  box(g, 60, up - h - 20, 22, 26, 2);
  done(g, C.brick);
  box(g, 57, up - h - 23, 28, 7, 2);
  done(g, C.brickD);
  /* the sign */
  box(g, 132, up - 35, 136, 30, 8);
  done(g, "#241a4e", 2.6);
  g.font = "400 21px 'Luckiest Guy'";
  g.textAlign = "center";
  g.fillStyle = C.gold;
  g.fillText(t("THE LITTLE HOTEL"), 200, up - 12.5, 124);
  /* the cellar */
  box(g, 0, 8, WIDE, FLOOR - 8, 1);
  done(g, C.stone, 2);
  for (let r = 0; r < 7; r++)
    for (let i = 0; i < 12; i++) {
      if (spot(i, r + 9) < 0.55) continue;
      box(g, i * 34 + (r % 2) * 16, 13 + r * 14, 30, 11, 3);
      g.fillStyle = "rgba(255,255,255,.055)";
      g.fill();
    }
  shelf(g, X(25), FLOOR, "sheets");
  shelf(g, X(40), FLOOR, "towel");
  /* the hall */
  box(g, 0, -FLOOR + 8, WIDE, FLOOR - 8, 1);
  done(g, "#e8c48f", 2);
  g.fillStyle = "#c9705a";
  g.fillRect(1, -36, WIDE - 2, 36);
  line(g, [0, -36, WIDE, -36], C.ink, 2);
  for (let x = 12; x < WIDE; x += 16) line(g, [x, -30, x, -4], "rgba(80,20,30,.22)", 2);
  /* the kitchen corner */
  box(g, 72, -FLOOR + 8, 104, FLOOR - 8, 1);
  done(g, "#dff0ee", 2);
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 6; i++)
      if ((r + i) % 2) {
        g.fillStyle = "#c4e2df";
        g.fillRect(73.5 + i * 17, -FLOOR + 9 + r * 16, 17, 16);
      }
  box(g, 76, -36, 96, 36, 2);
  done(g, "#6f8fc4");
  box(g, 73, -41, 102, 7, 2);
  done(g, C.woodL);
  for (const x of [X(24), X(37)]) {
    box(g, x - 15, -29, 30, 23, 3);
    done(g, "#4f6ea6", 1.8);
    oval(g, x, -18, 7);
    done(g, "#2d2350", 1.8);
  }
  /* keys on the wall */
  box(g, X(DESK) - 27, -96, 56, 34, 3);
  done(g, C.woodD);
  for (let i = 0; i < 6; i++) {
    const kx = X(DESK) - 17 + (i % 3) * 18,
      ky = -88 + (i > 2 ? 15 : 0);
    line(g, [kx, ky, kx, ky + 7], C.gold, 2);
    oval(g, kx, ky, 2.4);
    done(g, C.gold, 1);
  }
  if (R.has(s, "sofa")) {
    box(g, 262, -42, 78, 30, 9);
    done(g, "#3f8f7f");
    box(g, 256, -30, 90, 22, 7);
    done(g, "#54a896");
    line(g, [301, -28, 301, -12], C.ink, 1.6);
    for (const x of [264, 338]) line(g, [x, -8, x, -1], C.ink, 4);
  } else {
    box(g, 282, -92, 34, 27, 2);
    done(g, C.woodL);
    box(g, 286, -88, 26, 19, 1);
    done(g, "#7fb8d9", 1.4);
    curve(g, "M286 -69L294 -80L300 -74L306 -84L312 -69Z", 0, 0, "#4aa66a", 1.4);
  }
  /* the door to the street */
  box(g, WIDE - 26, -76, 26, 76, [12, 2, 0, 0]);
  done(g, "#2b2266");
  box(g, WIDE - 8, -78, 10, 78, 2);
  done(g, C.woodD);
  box(g, WIDE - 40, -3, 56, 5, 2);
  done(g, C.red, 1.6);
  /* the floors above */
  for (let f = 2; f <= top; f++) {
    const y = Y(f);
    box(g, 0, y - FLOOR + 8, WIDE, FLOOR - 8, 1);
    done(g, "#d8c3b0", 2);
    g.fillStyle = "#b79a92";
    g.fillRect(1, y - 26, WIDE - 2, 26);
    line(g, [0, y - 26, WIDE, y - 26], "rgba(43,26,63,.5)", 1.6);
    if (!R.has(s, "lift")) window(g, 372, y - 84);
  }
  for (const r of s.rooms) {
    const [x, y, w, h] = roomBox(r.n, r.floor),
      c = WALLS[r.n];
    box(g, x, y, w, h, 1);
    done(g, c[0], 2);
    g.save();
    g.clip();
    for (let i = 0; i < 9; i++)
      if (r.n % 3 === 0) {
        g.fillStyle = c[1];
        g.fillRect(x + i * 16, y, 8, h);
      } else if (r.n % 3 === 1)
        for (let k = 0; k < 6; k++) {
          oval(g, x + i * 16 + (k % 2) * 8, y + 8 + k * 13, 2.6);
          g.fillStyle = c[1];
          g.fill();
        }
      else
        for (let k = 0; k < 6; k++) curve(g, "M-4 0L0 -4L4 0L0 4Z", x + i * 16 + (k % 2) * 8, y + 8 + k * 13, c[1], 0);
    g.restore();
    window(g, x + w - 38, y + 14);
    const b = Y(r.floor);
    box(g, x + 1, b - 8, w - 2, 8, 0);
    done(g, C.woodL, 0);
    line(g, [x, b - 8, x + w, b - 8], C.ink, 1.6);
    /* the frame of the bed */
    box(g, x + w - 8, b - 46, 6, 45, 2);
    done(g, C.woodD);
    box(g, x + w - 74, b - 26, 5, 25, 2);
    done(g, C.woodD);
    box(g, x + w - 70, b - 17, 63, 9, 2);
    done(g, C.wood);
    /* the number */
    box(g, x + 5, y + 5, 24, 18, 5);
    done(g, C.cream, 1.7);
    g.font = "800 15px 'Baloo 2'";
    g.textAlign = "center";
    g.fillStyle = C.ink;
    g.fillText(figures(r.n + 1), x + 17, y + 19.5);
  }
  for (let f = 0; f < top; f++) stairs(g, f);
  if (R.has(s, "chute")) {
    /* down behind the wall, along under the ceiling, and into the machine */
    box(g, 337, Y(top) - 40, 9, -Y(top) + 40 + 22, 3);
    done(g, "#b9bfd8", 1.8);
    box(g, 216, 13, 130, 9, 3);
    done(g, "#b9bfd8", 1.8);
    box(g, 216, 13, 9, 46, 3);
    done(g, "#b9bfd8", 1.8);
    for (let f = 2; f <= top; f++) {
      box(g, 333, Y(f) - 44, 15, 13, 3);
      done(g, "#8d95b8", 1.8);
    }
  }
  if (R.has(s, "lift")) {
    box(g, 350, Y(top) - FLOOR + 10, 46, -Y(top) + 2 * FLOOR - 10, 2);
    done(g, "#332a5e", 2);
    line(g, [373, Y(top) - FLOOR + 12, 373, FLOOR], "#6e64a8", 1.6);
    for (let f = 0; f <= top; f++) line(g, [350, Y(f), 396, Y(f)], "#6e64a8", 2);
  }
};

/* ---------- what moves ---------- */
const DESK = R.DESK;
const ring = (g: G, x: number, y: number, u: number, time: number, icon: () => void, tone = "") => {
  const hot = u < 0.28,
    p = hot ? 1 + Math.sin(time * 11) * 0.07 : 1;
  g.save();
  g.translate(x, y);
  g.scale(p, p);
  poly(g, [-5, 13, 5, 13, 0, 21]);
  done(g, C.cream, 2);
  oval(g, 0, 0, 16.5);
  done(g, C.cream, 2);
  icon();
  g.beginPath();
  g.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, u));
  g.strokeStyle = tone || (u > 0.55 ? "#3fae6a" : hot ? "#e0332e" : "#f0a020");
  g.lineWidth = 3.6;
  g.lineCap = "round";
  g.stroke();
  g.restore();
};
const bell = (g: G) => {
  curve(g, "M-8 4C-8 -8 8 -8 8 4Z", 0, 0, C.gold, 1.8);
  line(g, [-9, 5, 9, 5], C.ink, 3);
  oval(g, 0, -6, 1.8);
  done(g, C.gold, 1.4);
};
const heart = (g: G, x: number, y: number) => {
  curve(g, "M0 7C-11 -1 -7 -8 0 -3C7 -8 11 -1 0 7Z", x, y, "#ff6b7d", 1.6);
  curve(g, "M0 -3L-2 0L2 2L0 6", x, y, null, 1.6);
};
/** Where on the stairs or in the lift. */
export const place = (b: Body): [number, number] => {
  if (!(b.climb > 0) || !b.up) return [X(b.x), Y(b.floor)];
  const u = Math.min(1, Math.max(0, 1 - b.climb / b.full)),
    y = Y(b.floor) - b.up * u * FLOOR;
  if (b.lift) return [X(b.x), y];
  const v = b.up > 0 ? u : 1 - u,
    low = b.up > 0 ? Y(b.floor) : Y(b.floor - 1),
    x = v < 0.14 ? mix(36, 60, v / 0.14) : v < 0.86 ? mix(60, 14, (v - 0.14) / 0.72) : mix(14, 36, (v - 0.86) / 0.14);
  return [x, low - Math.min(1, Math.max(0, (v - 0.14) / 0.72)) * FLOOR];
};
const drawBed = (g: G, s: State, n: number, time: number) => {
  const r = s.rooms[n],
    [x, , w] = roomBox(n, r.floor),
    b = Y(r.floor),
    l = x + w - 70,
    who = r.guest >= 0 ? s.guests[r.guest] : null;
  box(g, l, b - 27, 63, 11, 4);
  done(g, r.bed === "bare" ? "#e9dcc0" : "#fff", 1.9);
  if (r.bed === "bare") {
    for (let i = 0; i < 6; i++) line(g, [l + 6 + i * 10, b - 25, l + 6 + i * 10, b - 18], "#b99f78", 1.8);
    return;
  }
  const sleeps = !!who?.asleep;
  if (r.bed === "used" && !who) {
    curve(g, `M${l + 40} ${b - 27}C${l + 38} ${b - 36} ${l + 56} ${b - 40} ${l + 60} ${b - 28}Z`, 0, 0, "#efe6d0", 1.9);
    curve(
      g,
      `M${l - 3} ${b - 14}C${l - 5} ${b - 34} ${l + 8} ${b - 26} ${l + 14} ${b - 36}C${l + 24} ${b - 40} ${l + 24} ${b - 26} ${l + 34} ${b - 30}C${l + 40} ${b - 26} ${l + 30} ${b - 8} ${l + 24} ${b - 12}C${l + 14} ${b - 4} ${l + 6} ${b - 16} ${l - 3} ${b - 14}Z`,
      0,
      0,
      BLANKET[n],
      2,
    );
    curve(g, `M${l + 6} ${b - 24}Q${l + 14} ${b - 20} ${l + 18} ${b - 28}`, 0, 0, null, 1.6);
    return;
  }
  box(g, l + 42, b - 35, 20, 11, 5);
  done(g, "#fff", 1.9);
  if (sleeps && who) {
    g.save();
    g.translate(l + 50, b - 32);
    g.rotate(1.25);
    g.translate(0, 42);
    sleeper(g, who.who, { mood: "sleep", face: -1, step: 0, time, id: who.id });
    g.restore();
    const br = Math.sin(time * 1.7 + n) * 1.2;
    curve(
      g,
      `M${l - 2} ${b - 13}V${b - 26}Q${l + 16} ${b - 42 - br} ${l + 40} ${b - 36}V${b - 13}Z`,
      0,
      0,
      BLANKET[n],
      2,
    );
    line(g, [l + 34, b - 36.5, l + 34, b - 14], "rgba(255,255,255,.75)", 5);
    for (let i = 0; i < 3; i++) {
      const u = (time * 0.45 + i / 3 + n * 0.2) % 1;
      g.globalAlpha = 1 - u;
      words(g, "z", l + 34 - u * 12, b - 52 - u * 26, 10 + u * 8, "#fff", 3);
    }
    g.globalAlpha = 1;
  } else {
    box(g, l - 2, b - 29, 42, 16, 4);
    done(g, BLANKET[n], 2);
    line(g, [l + 35, b - 27, l + 35, b - 15], "rgba(255,255,255,.75)", 5);
  }
};
const brushIcon = (g: G) => {
  line(g, [6, -8, 0, 0], C.ink, 5.5);
  line(g, [6, -8, 0, 0], C.woodL, 2.6);
  curve(g, "M-3 -3L4 3C1 9 -5 9 -8 8C-6 5 -6 1 -3 -3Z", 0, 0, "#5aa9e0", 1.6);
};
/** The sign of the inn across the street. */
const swanIcon = (g: G) => {
  curve(
    g,
    "M-10 2C-8 9 7 10 10 1C7 3 4 -1 0 1C-3 2 -4 0 -3 -3C-2 -6 -2 -10 -6 -10C-9 -10 -10 -8 -10 -6C-7 -7 -6 -6 -6 -4C-7 -2 -10 -1 -10 2Z",
    1,
    1,
    "#fff",
    1.7,
  );
  curve(g, "M-9 -6L-13 -4.500L-9 -3.500Z", 1, 1, "#ff9a3d", 1.2);
};
/** In the hall: has the Swan a bed, and for how long? Not at the door, the lift would stand in front of it. */
const inn = (g: G, s: State, time: number, x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (R.swan(s)) {
    const q = g.createRadialGradient(0, 0, 6, 0, 0, 40);
    q.addColorStop(0, "rgba(255,225,120,.75)");
    q.addColorStop(1, "rgba(255,225,120,0)");
    g.fillStyle = q;
    g.fillRect(-40, -16, 80, 56);
    const left = s.swan!.until - s.t;
    ring(g, 0, 0, Math.min(1, left / 60), time, () => swanIcon(g), left < 12 ? "" : "#5aa9e0");
    if (s.swan!.beds > 1) {
      oval(g, -15, 12, 8);
      done(g, C.gold, 1.7);
      words(g, figures(s.swan!.beds), -15, 17, 13, C.ink, 0);
    }
  } else {
    g.globalAlpha = 0.6;
    oval(g, 0, 0, 14);
    done(g, "#8a7fa8", 1.9);
    swanIcon(g);
  }
  g.restore();
};
/** A ladder, a bucket, sheets over the furniture, and half a wall in blue. */
const painters = (g: G, x: number, b: number, time: number) => {
  g.fillStyle = "rgba(90,169,224,.5)";
  g.beginPath();
  g.moveTo(x + 2, b - 100);
  for (let i = 0; i <= 8; i++) g.lineTo(x + 2 + i * 9, b - 40 + (i % 2) * 9);
  g.lineTo(x + 74, b - 100);
  g.fill();
  curve(
    g,
    `M${x + 58} ${b - 8}Q${x + 60} ${b - 42} ${x + 84} ${b - 40}Q${x + 124} ${b - 44} ${x + 128} ${b - 8}Z`,
    0,
    0,
    "#efe9f6",
    2,
  );
  line(g, [x + 80, b - 38, x + 76, b - 12], "#c9bedb", 1.8);
  line(g, [x + 106, b - 39, x + 110, b - 12], "#c9bedb", 1.8);
  for (const u of [0, 1]) line(g, [x + 18 + u * 14, b - 8, x + 26 + u * 14, b - 76], C.ink, 5);
  for (const u of [0, 1]) line(g, [x + 18 + u * 14, b - 8, x + 26 + u * 14, b - 76], C.woodL, 2.4);
  for (let i = 0; i < 4; i++) line(g, [x + 20 + i * 1.9, b - 22 - i * 15, x + 34 + i * 1.9, b - 22 - i * 15], C.ink, 3);
  g.save();
  g.translate(x + 38, b - 74);
  g.rotate(Math.sin(time * 3) * 0.35);
  brushIcon(g);
  g.restore();
  box(g, x + 44, b - 22, 15, 14, 2);
  done(g, "#c4cbe0", 1.8);
  oval(g, x + 51.5, b - 22, 7.5, 2.4);
  done(g, "#5aa9e0", 1.6);
};
/** What one has to know about somebody before giving them a room, in one word. */
export const tag = (s: State, who: R.Who): string => {
  const k = R.WHO[who];
  if (k.wish === "low") return "low";
  if (k.wish === "high") return "top";
  if (R.has(s, "wool")) return "";
  return k.wish === "still" ? "quiet" : k.loud ? "loud" : "";
};
const WORD: Record<string, string> = { low: "low", top: "top", quiet: "quiet", loud: "loud" };
const TAGS: Record<string, string> = { low: "#8fe0a8", top: "#ffd94a", quiet: "#a7c7ee", loud: "#ff9fc0" };
/** From the guest book: who still comes tonight. It covers the cellar while one chooses a room. */
const toCome = (g: G, s: State, time: number) => {
  const all = s.guests
    .filter((q) => q.id !== s.asks && (q.is === "desk" || q.is === "door"))
    .sort((a, b) => a.plan.at - b.plan.at);
  box(g, 4, 11, WIDE - 8, FLOOR - 14, 10);
  done(g, C.cream, 2.6);
  /* who comes next stands where one begins to read */
  const back = document.documentElement.dir === "rtl",
    at = (x: number) => (back ? WIDE - x : x);
  g.textAlign = back ? "right" : "left";
  g.fillStyle = C.ink;
  g.font = "800 17px 'Baloo 2'";
  const wide = Math.min(54, (WIDE - 24) / Math.max(1, all.length)),
    /* who comes after this line comes too late for the Swan */
    late = R.swan(s) && all.length ? 12 + wide * all.filter((q) => R.before(s, q)).length : -1;
  /* the words make room for the swan */
  g.fillText(
    t(all.length ? "Still to come" : "Nobody else comes tonight"),
    at(late >= 0 && late < 150 ? Math.max(late, 22) + 18 : 16),
    29,
  );
  all.forEach((q, i) => {
    const x = at(12 + wide * (i + 0.5));
    g.save();
    g.translate(x, 86);
    g.scale(0.72, 0.72);
    guest(g, q.who, { mood: "calm", face: 1, step: 0, time, id: q.id });
    g.restore();
    const mark = tag(s, q.who);
    if (mark) {
      box(g, x - wide / 2 + 2, 86, wide - 4, 18, 6);
      done(g, TAGS[mark], 1.5);
      g.font = "800 15px 'Baloo 2'";
      g.textAlign = "center";
      g.fillStyle = C.ink;
      g.fillText(t(WORD[mark]), x, 100, wide - 7);
    }
    if (q.plan.leaves !== undefined) {
      /* goes early: a small clock */
      oval(g, x + 15, 44, 7.5);
      done(g, "#fff", 1.7);
      line(g, [x + 15, 39.5, x + 15, 44, x + 18.5, 46], C.ink, 1.7);
    }
  });
  if (late >= 0) {
    line(g, [at(late), 32, at(late), 104], C.ink, 2.4);
    g.save();
    g.translate(at(clamp(late, 22, WIDE - 24)), 24);
    oval(g, 0, 0, 12);
    done(g, C.gold, 1.8);
    g.scale(0.8, 0.8);
    swanIcon(g);
    g.restore();
  }
};
export interface View {
  time: number;
  /** Rooms to choose from, or null. */
  pick: number[] | null;
  /** How far the sign of the Swan has come up, 0 to 1. */
  sign?: number;
  cursor: string;
}
const lamp = (g: G, x: number, y: number, on: boolean) => {
  line(g, [x, y - 104, x, y - 92], C.ink, 2.4);
  if (on) {
    const q = g.createRadialGradient(x, y - 86, 4, x, y - 78, 62);
    q.addColorStop(0, "rgba(255,240,170,.55)");
    q.addColorStop(1, "rgba(255,240,170,0)");
    g.fillStyle = q;
    g.fillRect(x - 66, y - 104, 132, 104);
  }
  poly(g, [x - 5, y - 93, x + 5, y - 93, x + 11, y - 83, x - 11, y - 83]);
  done(g, on ? "#ffe27a" : "#8a7fa8", 1.9);
};
const look = (m: Memo, key: string, mood: Mood, time: number, id: number, moves: boolean): Look => ({
  mood,
  face: m.face[key] ?? 1,
  step: moves ? (m.step[key] ?? 0) : 0,
  time,
  id,
});
const moodOf = (g: Guest, m: Memo): Mood => {
  const q = m.mood[g.id];
  if (q && q.t > 0) return q.m;
  const w = [...g.wishes, ...(g.desk ? [g.desk] : [])];
  if (w.some((q) => q.need === "flood" && !g.desk)) return "shock";
  return w.some((q) => q.left / q.all < 0.34) || g.sad ? "cross" : "calm";
};
export const move = (g: G, s: State, m: Memo, v: View) => {
  const { time } = v,
    p = s.porter;
  /* the lift */
  if (R.has(s, "lift")) {
    if (p.lift && p.climb > 0) m.cabin = (Y(1) - place(p)[1]) / FLOOR + 1;
    const y = Y(m.cabin);
    box(g, 352, y - 86, 42, 86, 3);
    done(g, s.dark ? "#6a6488" : "#f0d58c", 2);
    line(g, [373, y - 86, 373, y - 100], C.ink, 2.4);
  }
  /* pots on the stove */
  for (const [k, x] of [
    ["tea", X(24)],
    ["milk", X(37)],
  ] as const) {
    const q = s.pots[k],
      on = q.left !== null && !s.dark;
    const j = on ? Math.sin(time * 30) * 0.6 : 0;
    if (k === "tea") {
      curve(g, "M-12 -4C-14 -20 14 -20 12 -4L10 0H-10Z", x - 6 + j, -41, "#e85a4a", 2);
      curve(g, "M11 -8L19 -14L16 -4Z", x - 6 + j, -41, "#e85a4a", 1.8);
      curve(g, "M-6 -16C-6 -26 6 -26 6 -16", x - 6 + j, -41, null, 2.4);
    } else {
      box(g, x - 18 + j, -55, 22, 14, 3);
      done(g, "#9aa5cf", 2);
      line(g, [x + 4 + j, -50, x + 14 + j, -52], C.ink, 3.6);
      oval(g, x - 7 + j, -55, 11, 2.4);
      done(g, "#fff", 1.8);
    }
    if (on)
      for (let i = 0; i < 3; i++) {
        const u = (time * 1.1 + i / 3) % 1;
        oval(g, x - 6 + Math.sin(u * 5 + i) * 4, -64 - u * 20, 2.5 + u * 3.5);
        g.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`;
        g.fill();
      }
    if (q.left !== null)
      ring(g, x, -80, 1 - q.left / (R.has(s, "kettle") ? 1.8 : 4.5), 0, () => thing(g, k, 0.72), "#5aa9e0");
    for (let i = 0; i < Math.min(2, q.ready); i++) {
      g.save();
      g.translate(x + 11 + i * 2, -50 - i * 16);
      thing(g, k, 0.78);
      g.restore();
    }
  }
  /* the cellar */
  const wash = X(55);
  box(g, wash - 23, FLOOR - 52, 46, 52, 5);
  done(g, "#eef1fb");
  oval(g, wash, FLOOR - 24, 14);
  done(g, "#7fb8e8", 2.4);
  g.save();
  oval(g, wash, FLOOR - 24, 12);
  g.clip();
  g.translate(wash, FLOOR - 24);
  g.rotate(time * (s.dark ? 0 : 2.4));
  curve(g, "M-9 -2C-6 -9 2 -8 4 -3C8 0 6 8 -1 7C-6 8 -11 4 -9 -2Z", 0, 0, "#fff", 1.4);
  g.restore();
  oval(g, wash - 14, FLOOR - 45, 2.6);
  done(g, C.red, 1.2);
  const mx = X(69);
  if (!p.hold.includes("mop")) {
    line(g, [mx - 2, FLOOR - 8, mx + 9, FLOOR - 66], C.ink, 5);
    line(g, [mx - 2, FLOOR - 8, mx + 9, FLOOR - 66], C.woodL, 2.4);
    curve(g, "M2 -70L16 -68L20 -82Q10 -88 0 -84Z", mx, FLOOR + 2, "#e8ecff", 2);
  }
  curve(g, "M-15 -22H11L8 0H-12Z", mx - 1, FLOOR, "#5aa9e0", 2);
  curve(g, "M-15 -22C-12 -36 8 -36 11 -22", mx - 1, FLOOR, null, 2);
  const fx = X(82);
  box(g, fx - 15, FLOOR - 78, 30, 40, 4);
  done(g, s.dark ? "#6a6488" : "#c4cbe0");
  curve(g, "M2 -14L-6 1H0L-3 13L7 -3H1Z", fx, FLOOR - 58, C.gold, 1.6);
  oval(g, fx + 9, FLOOR - 72, 2.6);
  done(g, s.dark ? "#ff3b30" : "#5ed07a", 1.2);
  if (s.dark) {
    const u = 0.5 + Math.sin(time * 7) * 0.5;
    oval(g, fx, FLOOR - 58, 26 + u * 5);
    g.strokeStyle = `rgba(255,200,40,${0.9 - u * 0.5})`;
    g.lineWidth = 3;
    g.stroke();
  }
  /* rooms */
  for (const r of s.rooms) {
    const [x, y, w] = roomBox(r.n, r.floor),
      b = Y(r.floor),
      who = r.guest >= 0 ? s.guests[r.guest] : null,
      on = !!who && who.is === "in" && !who.asleep && !s.dark;
    lamp(g, x + 46, b, on);
    if (r.shut) {
      painters(g, x, b, time);
      ring(g, x + 104, y + 30, (r.shut - s.t) / 110, 0, () => brushIcon(g), "#5aa9e0");
      continue;
    }
    drawBed(g, s, r.n, time);
    if (!on && !s.dark) {
      box(g, x, y, w, FLOOR - 8, 1);
      g.fillStyle = who?.asleep ? "rgba(25,14,70,.45)" : "rgba(25,14,70,.24)";
      g.fill();
    }
    if (r.wet) {
      const h = Math.min(34, 5 + r.wet * 0.9);
      line(g, [x + 60, y + 2, x + 60, y + 12], "#9aa5cf", 6);
      for (let i = 0; i < 9; i++) {
        const u = (time * 1.5 + i / 9) % 1,
          a = (spot(i, 4) - 0.5) * 60;
        oval(g, x + 60 + a * u, y + 12 + u * u * (FLOOR - 22 - h), 2.2, 3.4);
        g.fillStyle = "#7cc6f5";
        g.fill();
      }
      g.beginPath();
      g.moveTo(x + 1, b - 1);
      for (let i = 0; i <= 12; i++) g.lineTo(x + 1 + (i * (w - 2)) / 12, b - h + Math.sin(time * 4 + i) * 1.8);
      g.lineTo(x + w - 1, b - 1);
      g.closePath();
      g.fillStyle = "rgba(79,168,232,.72)";
      g.fill();
    }
    if (!who && r.bed !== "clean") {
      box(g, x + 34, y + 5, 24, 22, 6);
      done(g, "#ded3ee", 1.7);
      g.save();
      g.translate(x + 46, y + 16);
      thing(g, r.bed === "used" ? "dirty" : "sheets", 0.7);
      g.restore();
    }
  }
  if (s.swan && !(v.pick && R.swan(s))) inn(g, s, time, 334, -86, 1);
  /* cases next to the desk */
  for (let i = 0; i < R.casesHere(s); i++) {
    g.save();
    g.translate(X(DESK) - 30 - i * 5, -10 - i * 15);
    thing(g, "case", 1.15);
    g.restore();
  }
  /* guests */
  const people = s.guests.filter((q) => q.is !== "gone" && !(q.is === "door" && s.t < q.plan.at) && !q.asleep);
  for (const q of people) {
    const [x, y] = place(q),
      key = "g" + q.id,
      moves = (m.step[key + "m"] ?? 0) > 0;
    g.save();
    g.translate(x, y);
    guest(g, q.who, look(m, key, moodOf(q, m), time, q.id, moves));
    g.restore();
  }
  /* the desk stands in front of the porter */
  const dx = X(DESK),
    behind = p.floor === 1 && !(p.climb > 0) && Math.abs(p.x - DESK) < 9;
  const me = () => {
    const [x, y] = place(p);
    g.save();
    g.translate(x, y);
    porter(g, look(m, "p", "calm", time, 1, (m.step.pm ?? 0) > 0), p.hold, p.does, p.busy);
    g.restore();
  };
  const desk = () => {
    box(g, dx - 24, -34, 50, 34, 3);
    done(g, C.wood);
    box(g, dx - 19, -27, 18, 21, 2);
    done(g, C.woodD, 1.6);
    box(g, dx + 3, -27, 18, 21, 2);
    done(g, C.woodD, 1.6);
    box(g, dx - 28, -39, 58, 7, 2);
    done(g, C.woodL);
    g.save();
    g.translate(dx + 16, -45);
    g.scale(0.8, 0.8);
    bell(g);
    g.restore();
  };
  if (behind) {
    me();
    desk();
  } else {
    desk();
    me();
  }
  if (s.dark || m.sea) shade(g, s, p, m);
  /* what they want, over everything */
  for (const q of s.guests) {
    if (q.is === "gone" || (q.is === "door" && s.t < q.plan.at)) continue;
    const [x, y] = place(q),
      all = [...(q.desk ? [{ ...q.desk, bell: true }] : []), ...q.wishes.map((w) => ({ ...w, bell: false }))];
    all.forEach((w, i) => {
      if (w.need === "case" && q.is === "up") return;
      /* in a room to the right of its number */
      const bx = q.is === "in" ? x + 16 + i * 35 : x + (i - (all.length - 1) / 2) * 34;
      ring(g, Math.max(18, bx), y - 82, w.left / w.all, time + q.id, () => (w.bell ? bell(g) : thing(g, w.need, 0.82)));
    });
    if (q.hearts === 1 && (q.is === "in" || q.is === "desk") && !q.asleep)
      heart(g, x + (q.is === "in" ? -22 : 0), y - 60 + (q.is === "in" ? 0 : -48));
    if (q.is === "bye" && q.hearts <= 0) words(g, "!", x, y - 66, 24, "#ff5a4d", 4);
  }
  /* where one is told to go */
  s.plan.forEach((id, i) => {
    const q = R.spotOf(s, id);
    if (!q) return;
    const x = X(q.x) + (id.startsWith("room") ? 8 : 0),
      y = Y(q.floor) - 8,
      n = s.plan.slice(0, i).filter((o) => o === id).length;
    g.save();
    g.translate(x + n * 20, y);
    oval(g, 0, 0, 10.5 + Math.sin(time * 6 + i) * 0.7);
    done(g, i ? "#fff" : C.gold, 2);
    g.font = "800 15px 'Baloo 2'";
    g.textAlign = "center";
    g.fillStyle = C.ink;
    g.fillText(figures(i + 1), 0, 5.2);
    g.restore();
  });
  if (v.pick) {
    for (const r of s.rooms) {
      const [x, y, w, h] = roomBox(r.n, r.floor),
        can = v.pick.includes(r.n);
      if (can) {
        const u = 0.5 + Math.sin(time * 5) * 0.5;
        box(g, x + 3, y + 3, w - 6, h - 6, 8);
        g.strokeStyle = C.gold;
        g.lineWidth = 4 + u * 3;
        g.stroke();
        box(g, x + w / 2 - 34, y + h / 2 - 15, 68, 30, 12);
        done(g, C.gold, 2.4);
        words(g, t("Room {n}", { n: r.n + 1 }), x + w / 2, y + h / 2 + 6, 16, C.ink, 0);
      } else {
        box(g, x, y, w, h, 1);
        g.fillStyle = "rgba(20,10,50,.55)";
        g.fill();
      }
    }
    if (R.swan(s)) {
      const u = 0.5 + Math.sin(time * 5) * 0.5,
        up = v.sign ?? 1;
      box(g, 270, -101, 127, 98, 8);
      g.fillStyle = "rgba(35,25,90,.55)";
      g.fill();
      if (up < 1) {
        /* it rises from the floor of the hall, and shines when it can be tapped */
        g.save();
        g.clip();
        g.translate(0, (1 - up) * 98);
        g.globalAlpha = 0.35 + up * 0.35;
      }
      g.strokeStyle = C.gold;
      g.lineWidth = 4 + u * 3;
      if (up >= 1) g.stroke();
      inn(g, s, time, 333, -73, 1.25);
      box(g, 283, -42, 101, 30, 12);
      done(g, C.gold, 2.4);
      words(g, t("The Swan"), 333, -21, 16, C.ink, 0);
      if (up < 1) g.restore();
    }
    /* whom one can hear */
    for (const r of s.rooms) {
      const o = r.guest >= 0 ? s.guests[r.guest] : null;
      if (!o || !R.WHO[o.who].loud || R.has(s, "wool")) continue;
      const [x, y, w, h] = roomBox(r.n, r.floor);
      for (const q of R.neighbours(s, r.n)) {
        const [a, b] = roomBox(q.n, q.floor);
        for (let i = 0; i < 2; i++) {
          const u = (time * 0.6 + i / 2) % 1;
          g.save();
          g.globalAlpha = 1 - Math.abs(u - 0.5) * 1.6;
          g.translate(
            mix(x + w / 2, a + w / 2, 0.3 + u * 0.4),
            mix(y + h / 2, b + h / 2, 0.3 + u * 0.4) + Math.sin(u * 9) * 4,
          );
          oval(g, 0, 0, 12);
          done(g, "#ff9fc0", 1.8);
          thing(g, "noise", 0.8);
          g.restore();
        }
      }
    }
  }
  if (v.pick && s.book) toCome(g, s, time);
  if (v.cursor) {
    const q = R.spotOf(s, v.cursor);
    if (q) {
      box(g, X(q.x) - 24, Y(q.floor) - 88, 48, 86, 10);
      g.strokeStyle = "#ff7a3d";
      g.lineWidth = 4;
      g.stroke();
    }
  }
};
let veil: HTMLCanvasElement | null = null;
const shade = (g: G, s: State, p: State["porter"], m: Memo) => {
  if (m.sea) {
    const top = Y(s.floors - 1) - FLOOR,
      y = mix(FLOOR, top + 6, m.sea);
    g.fillStyle = "rgba(60,150,225,.62)";
    g.beginPath();
    g.moveTo(0, FLOOR);
    for (let i = 0; i <= 24; i++) g.lineTo((i * WIDE) / 24, y + Math.sin(m.open * 5 + i) * 3);
    g.lineTo(WIDE, FLOOR);
    g.fill();
  }
  if (!s.dark) return;
  const top = Y(s.floors - 1) - FLOOR,
    h = FLOOR - top;
  veil ??= document.createElement("canvas");
  veil.width = WIDE / 2 + 8;
  veil.height = h / 2 + 4;
  const q = veil.getContext("2d")!;
  q.fillStyle = "rgba(14,8,48,.8)";
  q.fillRect(0, 0, veil.width, veil.height);
  q.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, a: number) => {
    const o = q.createRadialGradient(x, y, 2, x, y, r);
    o.addColorStop(0, `rgba(0,0,0,${a})`);
    o.addColorStop(0.6, `rgba(0,0,0,${a * 0.8})`);
    o.addColorStop(1, "rgba(0,0,0,0)");
    q.fillStyle = o;
    q.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const at = (x: number, y: number): [number, number] => [x / 2 + 4, (y - top) / 2 + 2],
    [x, y] = place(p);
  hole(...at(x, y - 34), 52, 1);
  hole(...at(X(82), FLOOR - 58), 20, 0.8);
  for (const o of s.guests) if (o.is === "in" || o.is === "desk") hole(...at(X(o.x), Y(o.floor) - 44), 26, 0.6);
  g.drawImage(veil, -8, top - 4, veil.width * 2, veil.height * 2);
};
