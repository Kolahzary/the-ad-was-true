// The rooms and the furniture, seen from above. A piece is drawn once and then turned as a whole.
import { C, box, curve, done, line, mix, oval, poly, rod, spot, type G } from "./brush.ts";
import type { Kind, Piece, Shape } from "./rules.ts";

/** One square of the floor. */
export const U = 48;
/** The way around some squares, moved inwards. */
export const around = (cells: Shape, inset: number, round = 0) => {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`)),
    next = new Map<string, [number, number][]>(),
    put = (a: [number, number], b: [number, number]) => {
      const k = `${a}`;
      next.set(k, [...(next.get(k) ?? []), b]);
    };
  for (const [x, y] of cells) {
    if (!has.has(`${x},${y - 1}`)) put([x, y], [x + 1, y]);
    if (!has.has(`${x + 1},${y}`)) put([x + 1, y], [x + 1, y + 1]);
    if (!has.has(`${x},${y + 1}`)) put([x + 1, y + 1], [x, y + 1]);
    if (!has.has(`${x - 1},${y}`)) put([x, y + 1], [x, y]);
  }
  const p = new Path2D();
  while (next.size) {
    const first = [...next.keys()][0],
      loop: [number, number][] = [];
    let at = first;
    do {
      const l = next.get(at)!,
        b = l.pop()!;
      if (!l.length) next.delete(at);
      loop.push(at.split(",").map(Number) as [number, number]);
      at = `${b}`;
    } while (at !== first && next.has(at));
    /* only the corners */
    const n = loop.length,
      c = loop.filter((q, i) => {
        const a = loop[(i + n - 1) % n],
          b = loop[(i + 1) % n];
        return (a[0] === q[0]) !== (q[0] === b[0]);
      }),
      m = c.length,
      pts = c.map((q, i) => {
        const a = c[(i + m - 1) % m],
          b = c[(i + 1) % m],
          /* clockwise: inwards is to the right */
          d1 = [Math.sign(q[0] - a[0]), Math.sign(q[1] - a[1])],
          d2 = [Math.sign(b[0] - q[0]), Math.sign(b[1] - q[1])];
        return [q[0] * U + (-d1[1] - d2[1]) * inset, q[1] * U + (d1[0] + d2[0]) * inset];
      });
    const [z, a] = [pts[m - 1], pts[0]];
    p.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2);
    for (let i = 0; i < m; i++) {
      const q = pts[i],
        b = pts[(i + 1) % m];
      p.arcTo(q[0], q[1], (q[0] + b[0]) / 2, (q[1] + b[1]) / 2, round);
      p.lineTo((q[0] + b[0]) / 2, (q[1] + b[1]) / 2);
    }
    p.closePath();
  }
  return p;
};
/** Floor and pattern. */
export const COLOR: Record<Kind, [string, string]> = {
  hall: ["#e9c48f", "#d9ae74"],
  living: ["#f0a868", "#e08f4d"],
  kitchen: ["#ffe08a", "#f4c95c"],
  bath: ["#a9e2ee", "#86cfe0"],
  bed: ["#c3b1ec", "#ab95de"],
  kid: ["#ffc2d1", "#f7a3b8"],
  work: ["#a8d99a", "#8cc47d"],
  store: ["#c9b8a6", "#b5a18c"],
  music: ["#f58f86", "#e3746b"],
  rug: ["#d9534f", "#ffd27a"],
  cot: ["#8f78d8", "#7a62c4"],
  sofa: ["#2fa79a", "#23897f"],
  telly: ["#6d5a50", "#5a483f"],
  desk: ["#c98a4e", "#ad7038"],
  wardrobe: ["#a9683c", "#8a4f29"],
  piano: ["#3a3350", "#2b2540"],
  plant: ["#eeddb2", "#d9c79d"],
  table: ["#e3aa68", "#c98a4e"],
  basket: ["#e3aa68", "#c98a4e"],
};
const floor = (g: G, kind: Kind, cells: Shape) => {
  const [a, b] = COLOR[kind];
  g.fillStyle = a;
  g.fillRect(-U, -U, U * 9, U * 9);
  g.fillStyle = g.strokeStyle = b;
  g.lineWidth = 1.6;
  for (const [x, y] of cells) {
    const X = x * U,
      Y = y * U;
    if (kind === "bath" || kind === "kitchen") {
      g.fillRect(X, Y, U / 2, U / 2);
      g.fillRect(X + U / 2, Y + U / 2, U / 2, U / 2);
    } else if (kind === "hall" || kind === "living" || kind === "work" || kind === "store") {
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        g.moveTo(X, Y + i * 12);
        g.lineTo(X + U, Y + i * 12);
        const u = spot(x * 7 + i, y) * U;
        g.moveTo(X + u, Y + i * 12);
        g.lineTo(X + u, Y + i * 12 + 12);
      }
      g.stroke();
    } else if (kind === "kid" || kind === "music" || kind === "bed")
      for (let i = 0; i < 4; i++) {
        oval(g, X + 12 + (i % 2) * 24, Y + 12 + (i >> 1) * 24, 2.4);
        g.fill();
      }
  }
};

/* ---------- things in a room: the wall is at the top ---------- */
type Thing = { n: 1 | 2; long?: boolean; paint: (g: G) => void };
const soft = (g: G, x: number, y: number, w: number, h: number, c: string, r = 6) => {
  box(g, x, y, w, h, r);
  done(g, c, 2.4);
};
const leaves = (g: G, x: number, y: number, r: number, c = "#4fae63") => {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    oval(g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.56, r * 0.27, a);
    done(g, i % 2 ? c : "#3f9654", 1.8);
  }
  oval(g, x, y, r * 0.2);
  done(g, "#8edc8f", 1.6);
};
const bed = (g: G, w: number, h: number, c: string, d: string, two = false) => {
  soft(g, -w / 2, -h / 2, w, h, "#a9683c", 5);
  soft(g, -w / 2 + 3, -h / 2 + 5, w - 6, h - 8, "#fff6df", 5);
  if (two) {
    soft(g, -w / 2 + 6, -h / 2 + 8, w / 2 - 8, 15, "#fff", 5);
    soft(g, 2, -h / 2 + 8, w / 2 - 8, 15, "#fff", 5);
  } else soft(g, -w / 2 + 7, -h / 2 + 8, w - 14, 15, "#fff", 5);
  soft(g, -w / 2 + 3, -h / 2 + 29, w - 6, h - 32, c, 5);
  g.fillStyle = d;
  g.fillRect(-w / 2 + 4.4, -h / 2 + 36, w - 8.8, 5);
  g.fillRect(-w / 2 + 4.4, -h / 2 + 47, w - 8.8, 5);
};
const THING: Record<string, Thing> = {
  bed: { n: 2, long: true, paint: (g) => bed(g, 40, 86, "#7d63cf", "#a48df0") },
  night: {
    n: 1,
    paint(g) {
      soft(g, -12, -20, 24, 20, "#b8743c", 4);
      oval(g, 0, -10, 7);
      done(g, "#ffe28a", 2);
      oval(g, 0, -10, 2.6);
      done(g, "#fff", 0);
    },
  },
  closet: {
    n: 2,
    paint(g) {
      soft(g, -40, -21, 80, 24, "#a9683c", 4);
      line(g, [0, -20, 0, 2], C.ink, 2);
      for (const x of [-5, 5]) {
        oval(g, x, 0, 2);
        done(g, C.gold, 1.2);
      }
      line(g, [-33, -13, -8, -13], "#c98a5b", 3);
      line(g, [8, -13, 33, -13], "#c98a5b", 3);
    },
  },
  cot: {
    n: 2,
    long: true,
    paint(g) {
      soft(g, -17, -40, 34, 60, "#fff6df", 6);
      soft(g, -12, -35, 24, 14, "#fff", 5);
      soft(g, -12, -17, 24, 32, "#7cc7ea", 5);
      for (let y = -36; y < 20; y += 8) for (const s of [-1, 1]) line(g, [s * 17, y, s * 13, y], "#c98a5b", 2);
      oval(g, 0, -1, 4);
      done(g, C.gold, 1.6);
    },
  },
  ball: {
    n: 1,
    paint(g) {
      oval(g, -5, -4, 11);
      done(g, "#ff6a5a", 2.4);
      curve(g, "M-15 -8Q-5 -1 5 -8M-9 5Q-4 -4 -7 -14", 0, 0, null, 2.4, "#fff");
      soft(g, 6, 4, 13, 13, "#5aa9e6", 3);
      soft(g, -9, 11, 11, 10, "#ffd23f", 3);
    },
  },
  tub: {
    n: 2,
    paint(g) {
      soft(g, -42, -20, 84, 38, "#fff", 14);
      soft(g, -35, -14, 70, 26, "#6fc4e8", 11);
      for (const [x, y, r] of [
        [-20, -4, 6],
        [-10, 2, 5],
        [-22, 5, 4],
        [14, -5, 4],
      ]) {
        oval(g, x, y, r);
        done(g, "#fff", 1.4);
      }
      rod(g, [38, -1, 27, -1], "#cfd6dd", 4);
    },
  },
  toilet: {
    n: 1,
    paint(g) {
      soft(g, -13, -21, 26, 11, "#fff", 4);
      oval(g, 0, 1, 11, 13);
      done(g, "#fff", 2.4);
      oval(g, 0, 2, 6.4, 8.4);
      done(g, "#8fd3ea", 1.8);
    },
  },
  sink: {
    n: 1,
    paint(g) {
      soft(g, -17, -21, 34, 23, "#fff", 7);
      oval(g, 0, -7, 11, 6.6);
      done(g, "#8fd3ea", 1.8);
      rod(g, [0, -18, 0, -10], "#cfd6dd", 3);
    },
  },
  stove: {
    n: 1,
    paint(g) {
      soft(g, -20, -21, 40, 32, "#e8e2ee", 4);
      for (const [x, y] of [
        [-9, -12],
        [9, -12],
        [-9, 2],
        [9, 2],
      ]) {
        oval(g, x, y, 6);
        done(g, "#4a4060", 1.6);
      }
      oval(g, 9, 2, 8);
      done(g, "#e5484d", 2);
      oval(g, 9, 2, 5);
      done(g, "#ffb454", 1.4);
      rod(g, [16, 5, 22, 10], "#4a4060", 2.4);
    },
  },
  fridge: {
    n: 1,
    paint(g) {
      soft(g, -18, -21, 36, 30, "#f6f9fc", 5);
      line(g, [-17, 3, 17, 3], "#b9c6d3", 2.4);
      rod(g, [-11, 9, -2, 9], "#cfd6dd", 2.6);
      soft(g, 2, -14, 9, 9, "#ffd23f", 2);
    },
  },
  dine: {
    n: 1,
    paint(g) {
      for (const [x, y] of [
        [0, -17],
        [0, 17],
        [-17, 0],
        [17, 0],
      ]) {
        oval(g, x, y, 6.4);
        done(g, "#c98a4e", 2);
      }
      oval(g, 0, 0, 14);
      done(g, "#fff6df", 2.4);
      oval(g, 0, 0, 5.6);
      done(g, "#ff8a5c", 1.8);
    },
  },
  work: {
    n: 1,
    paint(g) {
      soft(g, -21, -21, 42, 21, "#fff6df", 4);
      soft(g, -12, -17, 24, 13, "#8fd3ea", 4);
      rod(g, [0, -20, 0, -13], "#cfd6dd", 3);
    },
  },
  sofa: {
    n: 2,
    paint(g) {
      soft(g, -43, -20, 86, 34, "#23897f", 9);
      soft(g, -34, -11, 33, 24, "#37bfb0", 6);
      soft(g, 1, -11, 33, 24, "#37bfb0", 6);
      soft(g, -32, -12, 14, 13, "#ffd23f", 4);
    },
  },
  coffee: {
    n: 1,
    paint(g) {
      oval(g, 0, 0, 20);
      done(g, "#fff1cf", 2);
      oval(g, 0, 0, 15);
      g.strokeStyle = "#e5484d";
      g.lineWidth = 2;
      g.stroke();
      soft(g, -10, -8, 20, 16, "#b8743c", 4);
      oval(g, -2, 0, 3.6);
      done(g, "#fff", 1.6);
    },
  },
  palm: {
    n: 1,
    paint(g) {
      oval(g, 0, 0, 10);
      done(g, "#c8622f", 2.2);
      leaves(g, 0, 0, 19);
    },
  },
  shelf: {
    n: 1,
    paint(g) {
      soft(g, -21, -21, 42, 16, "#a9683c", 3);
      ["#e5484d", "#ffd23f", "#4fae63", "#5aa9e6", "#fff6df", "#e5484d"].forEach((c, i) =>
        soft(g, -18 + i * 6, -18, 6, 11 - (i % 3) * 1.4, c, 1),
      );
    },
  },
  shoes: {
    n: 1,
    paint(g) {
      soft(g, -17, -21, 34, 14, "#e5484d", 3);
      for (const x of [-9, 1]) soft(g, x, -19, 7, 11, "#4a4060", 3);
      soft(g, 10, -18, 5, 9, "#fff", 2);
    },
  },
  mat: {
    n: 1,
    paint(g) {
      soft(g, -19, -13, 38, 26, "#c8622f", 4);
      box(g, -14, -8, 28, 16, 2);
      g.strokeStyle = "#ffd9a0";
      g.lineWidth = 2;
      g.stroke();
    },
  },
  desk: {
    n: 2,
    paint(g) {
      oval(g, 0, 13, 9);
      done(g, "#e5484d", 2.4);
      soft(g, -40, -20, 80, 25, "#b8743c", 4);
      soft(g, -10, -17, 20, 15, "#fff", 2);
      line(g, [-6, -12, 5, -12], "#9aa", 1.6);
      line(g, [-6, -7, 2, -7], "#9aa", 1.6);
      oval(g, -28, -9, 6);
      done(g, "#ffe28a", 2);
      soft(g, 20, -16, 14, 13, "#5aa9e6", 2);
    },
  },
  globe: {
    n: 1,
    paint(g) {
      oval(g, 0, -4, 14);
      done(g, "#5aa9e6", 2.4);
      curve(g, "M-9 -10C-4 -15 2 -12 0 -7C-3 -4 -8 -4 -9 -10ZM2 1C6 -4 11 -2 9 4C6 7 2 6 2 1Z", 0, 0, "#8edc8f", 1.6);
    },
  },
  drums: {
    n: 1,
    paint(g) {
      oval(g, 0, 2, 13);
      done(g, "#fff6df", 2.6);
      oval(g, -13, -11, 8.4);
      done(g, "#e5484d", 2.2);
      oval(g, 12, -12, 8.4);
      done(g, "#e5484d", 2.2);
      oval(g, -13, -11, 5.4);
      done(g, "#fff", 1.4);
      oval(g, 12, -12, 5.4);
      done(g, "#fff", 1.4);
      oval(g, -15, 9, 8);
      done(g, C.gold, 2);
      oval(g, 16, 8, 8);
      done(g, C.gold, 2);
      rod(g, [-6, 10, 5, -1], "#e3aa68", 2.4);
      rod(g, [8, 11, -1, 0], "#e3aa68", 2.4);
    },
  },
  amp: {
    n: 1,
    paint(g) {
      soft(g, -16, -21, 32, 24, "#3a3350", 4);
      oval(g, -6, -8, 6);
      done(g, "#8a7fae", 1.8);
      oval(g, 8, -8, 4);
      done(g, "#8a7fae", 1.6);
      for (let i = 0; i < 3; i++) {
        oval(g, -9 + i * 8, 0, 1.6);
        done(g, C.gold, 0);
      }
    },
  },
  guitar: {
    n: 1,
    paint(g) {
      g.save();
      g.rotate(0.6);
      rod(g, [0, -22, 0, 0], "#8a4f29", 3.6);
      oval(g, 0, 3, 8);
      done(g, "#e08f4d", 2.2);
      oval(g, 0, 13, 10.4);
      done(g, "#e08f4d", 2.2);
      oval(g, 0, 8, 3);
      done(g, C.ink, 0);
      g.restore();
    },
  },
  boxes: {
    n: 1,
    paint(g) {
      soft(g, -19, -20, 22, 20, "#d99a5b", 3);
      line(g, [-8, -20, -8, 0], "#fff1cf", 3);
      soft(g, 1, -4, 18, 18, "#c98a4e", 3);
      line(g, [1, 5, 19, 5], "#fff1cf", 3);
      rod(g, [12, -20, 5, -9], "#e3aa68", 2.4);
    },
  },
};
const FILL: Partial<Record<Kind, string[]>> = {
  hall: ["shoes", "", "", "palm", "", "mat"],
  living: ["sofa", "coffee", "palm", "shelf", "", "shelf"],
  kitchen: ["stove", "work", "fridge", "dine", ""],
  bath: ["tub", "toilet", "sink", ""],
  bed: ["bed", "night", "closet", "palm", ""],
  kid: ["cot", "ball", "shelf", ""],
  work: ["desk", "shelf", "globe", ""],
  store: ["boxes", "boxes"],
  music: ["drums", "guitar", "amp", "shelf", ""],
};
const D = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** Which thing stands where: every one with its back to a wall if it can. */
const plan = (kind: Kind, cells: Shape) => {
  const free = cells.map(([x, y]) => `${x},${y}`),
    all = new Set(free),
    wall = (x: number, y: number, s: number) => !all.has(`${x + D[s][0]},${y + D[s][1]}`),
    out: { t: Thing; name: string; x: number; y: number; r: number }[] = [];
  for (const name of FILL[kind] ?? []) {
    if (!free.length) break;
    if (!name) {
      free.splice(free.length >> 1, 1);
      continue;
    }
    const t = THING[name];
    let best = -1,
      take: string[] = [],
      put = { x: 0, y: 0, r: 0 };
    for (const k of free) {
      const [x, y] = k.split(",").map(Number);
      for (let s = 0; s < 4; s++) {
        const [dx, dy] = D[s];
        if (t.n === 1) {
          const v =
            (wall(x, y, s) ? 3 : 0) +
            (wall(x, y, (s + 1) % 4) || wall(x, y, (s + 3) % 4) ? 1 : 0) -
            (name === "dine" || name === "coffee" ? 6 : 0);
          if (v + 10 > best) {
            best = v + 10;
            take = [k];
            put = { x: x + 0.5, y: y + 0.5, r: s };
          }
          continue;
        }
        /* two squares: with the head at the wall, or with the long side */
        const a = t.long ? [-dx, -dy] : [-dy, dx],
          k2 = `${x + a[0]},${y + a[1]}`;
        if (!free.includes(k2)) continue;
        const v =
          (wall(x, y, s) ? 3 : 0) +
          (!t.long && wall(x + a[0], y + a[1], s) ? 3 : 0) +
          (wall(x, y, (s + 1) % 4) ? 1 : 0);
        if (v + 10 > best) {
          best = v + 10;
          take = [k, k2];
          put = { x: x + 0.5 + a[0] / 2, y: y + 0.5 + a[1] / 2, r: s };
        }
      }
    }
    if (best < 0) continue;
    for (const k of take) free.splice(free.indexOf(k), 1);
    out.push({ t, name, ...put });
  }
  return out;
};
/** Furniture that is a piece by itself. */
const furniture = (g: G, kind: Kind, cells: Shape) => {
  const [a, b] = COLOR[kind],
    xs = cells.map((c) => c[0]),
    ys = cells.map((c) => c[1]),
    w = (Math.max(...xs) + 1) * U,
    h = (Math.max(...ys) + 1) * U,
    full = cells.length * U * U === w * h,
    body = (inset: number, fill: string, r = 9, edge = 2.8) => {
      const p = around(cells, inset, r);
      g.fillStyle = fill;
      g.fill(p);
      if (edge) {
        g.strokeStyle = C.ink;
        g.lineWidth = edge;
        g.lineJoin = "round";
        g.stroke(p);
      }
    },
    has = (x: number, y: number) => cells.some((c) => c[0] === x && c[1] === y);
  if (kind === "rug") {
    body(3, a, 8);
    for (const [i, c] of [
      [8, b],
      [15, "#fff1cf"],
    ] as const) {
      g.strokeStyle = c;
      g.lineWidth = i === 8 ? 3.4 : 1.8;
      g.stroke(around(cells, i, 5));
    }
    for (const [x, y] of cells) {
      poly(g, [x * U + 24, y * U + 17, x * U + 31, y * U + 24, x * U + 24, y * U + 31, x * U + 17, y * U + 24]);
      done(g, b, 0);
    }
  } else if (kind === "cot") {
    g.save();
    g.translate(w / 2, h / 2);
    if (w > h) g.rotate(Math.PI / 2);
    bed(g, Math.min(w, h) - 9, Math.max(w, h) - 9, "#7d63cf", "#a48df0", true);
    g.restore();
  } else if (kind === "sofa") {
    body(4, b, 11);
    for (const [x, y] of cells) soft(g, x * U + 10, y * U + 11, U - 20, U - 20, "#37bfb0", 7);
    const [x, y] = cells[0];
    soft(g, x * U + 9, y * U + 9, 17, 17, "#ffd23f", 5);
  } else if (kind === "telly") {
    body(6, a, 6);
    g.save();
    g.translate(w / 2, h / 2);
    if (h > w) g.rotate(Math.PI / 2);
    soft(g, -36, -13, 72, 17, "#2b2540", 4);
    soft(g, -32, -2, 64, 7, "#8fd3ea", 3);
    rod(g, [-8, -14, -17, -20], "#cfd6dd", 1.8);
    rod(g, [8, -14, 17, -20], "#cfd6dd", 1.8);
    g.restore();
  } else if (kind === "desk") {
    body(4, a, 5);
    g.strokeStyle = b;
    g.lineWidth = 2;
    g.stroke(around(cells, 9, 3));
    const [p, q] = [cells[0], cells[1]];
    soft(g, p[0] * U + 13, p[1] * U + 12, 21, 25, "#fff", 2);
    line(g, [p[0] * U + 18, p[1] * U + 19, p[0] * U + 29, p[1] * U + 19], "#9aa", 1.8);
    line(g, [p[0] * U + 18, p[1] * U + 25, p[0] * U + 26, p[1] * U + 25], "#9aa", 1.8);
    oval(g, q[0] * U + 24, q[1] * U + 24, 10);
    done(g, "#ffe28a", 2.4);
    oval(g, q[0] * U + 24, q[1] * U + 24, 4);
    done(g, "#fff", 0);
    if (cells[2]) {
      soft(g, cells[2][0] * U + 13, cells[2][1] * U + 13, 20, 16, "#e5484d", 2);
      soft(g, cells[2][0] * U + 16, cells[2][1] * U + 17, 20, 16, "#5aa9e6", 2);
    }
  } else if (kind === "wardrobe") {
    body(5, a, 5);
    g.save();
    g.translate(w / 2, h / 2);
    if (h > w) g.rotate(Math.PI / 2);
    const l = Math.max(w, h),
      n = cells.length;
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + i * U + 10;
      soft(g, x, -13, U - 20, 26, "#c98a5b", 3);
      oval(g, x + (i % 2 ? 5 : U - 25), 6, 2.4);
      done(g, C.gold, 1.4);
    }
    g.restore();
  } else if (kind === "piano") {
    body(4, a, 14);
    g.strokeStyle = "#6a5f8c";
    g.lineWidth = 3;
    g.stroke(around(cells, 12, 9));
    /* the keys on the longest side at the edge */
    let best = [0, 0, 0, 0];
    for (const [x, y] of cells)
      for (let s = 0; s < 4; s++) {
        if (has(x + D[s][0], y + D[s][1])) continue;
        const u = [-D[s][1], D[s][0]];
        if (has(x + u[0], y + u[1]) && !has(x + u[0] + D[s][0], y + u[1] + D[s][1]))
          best = [x + 0.5 + u[0] / 2, y + 0.5 + u[1] / 2, s, 1];
      }
    g.save();
    g.translate(best[0] * U, best[1] * U);
    g.rotate((best[2] * Math.PI) / 2);
    soft(g, -38, -17, 76, 17, "#fff", 2);
    for (let i = 1; i < 10; i++)
      line(g, [-38 + i * 7.6, -15, -38 + i * 7.6, -2], i % 5 === 3 ? "#b9b3c9" : C.ink, i % 5 === 3 ? 1.4 : 3.2);
    g.restore();
  } else if (kind === "plant") {
    oval(g, 24, 24, 14);
    done(g, "#c8622f", 2.6);
    leaves(g, 24, 24, 23);
  } else if (kind === "table") {
    const cx = w / 2,
      cy = h / 2;
    for (const [x, y] of full && w === h
      ? [
          [cx, 9],
          [cx, h - 9],
          [9, cy],
          [w - 9, cy],
        ]
      : [
          [cx - (w > h ? 18 : 0), cy - (w > h ? 0 : 18)],
          [cx + (w > h ? 18 : 0), cy + (w > h ? 0 : 18)],
        ]) {
      oval(g, x, y, 9);
      done(g, "#c98a4e", 2.4);
    }
    if (w === h) {
      oval(g, cx, cy, 34);
      done(g, "#fff6df", 2.8);
      oval(g, cx, cy, 27);
      g.strokeStyle = "#e5484d";
      g.lineWidth = 2.4;
      g.stroke();
    } else {
      box(g, 8, 8, w - 16, h - 16, 8);
      done(g, "#fff6df", 2.8);
    }
    oval(g, cx, cy, 9);
    done(g, "#ff8a5c", 2.2);
    oval(g, cx + (w >= h ? 16 : 0), cy + (w >= h ? 6 : 17), 4.6);
    done(g, "#fff", 1.8);
  } else if (kind === "basket") {
    oval(g, 24, 24, 19, 17);
    done(g, "#c98a4e", 2.8);
    oval(g, 24, 24, 13, 11);
    done(g, "#e5484d", 2);
    for (let i = 0; i < 10; i++) {
      const u = (i / 10) * Math.PI * 2;
      line(
        g,
        [24 + Math.cos(u) * 14, 24 + Math.sin(u) * 12, 24 + Math.cos(u + 0.15) * 18, 24 + Math.sin(u + 0.15) * 16],
        "#8a4f29",
        1.8,
      );
    }
    curve(g, "M17 27C17 19 24 18 28 21C33 25 29 31 23 30Z", 0, 0, "#8a7fae", 2);
  }
};
export const isRoom = (k: Kind) => k in FILL;
/** A small sign for a room without a face. */
export const sign = (g: G, k: Kind) => {
  const name = FILL[k]?.[0] || "boxes",
    q = THING[name];
  g.save();
  g.scale(q.n === 2 ? 0.34 : 0.62, q.n === 2 ? 0.44 : 0.62);
  g.translate(0, q.long ? 0 : 4);
  q.paint(g);
  g.restore();
};
/** The square for the face of whoever lives there: an empty one, or else the one of the smallest thing. Never on the bed. */
export const faceAt = (p: Piece): [number, number] => {
  const things = plan(p.kind, p.shape),
    taken = new Set(
      things.flatMap(({ t, x, y, r }) => {
        /* two squares lie along the thing, or beside each other */
        const [dx, dy] = t.n === 1 ? [0, 0] : t.long ? D[r] : D[(r + 1) % 4];
        return [1, -1].map((s) => `${Math.floor(x + (s * dx) / 2)},${Math.floor(y + (s * dy) / 2)}`);
      }),
    ),
    free = p.shape.find(([x, y]) => !taken.has(`${x},${y}`)),
    one = things.filter((q) => q.t.n === 1).pop();
  return free ?? (one ? [Math.floor(one.x), Math.floor(one.y)] : p.shape[p.shape.length - 1]);
};
/** The whole piece, its first corner at 0 0. */
export const piece = (g: G, p: Piece) => {
  if (!isRoom(p.kind)) return furniture(g, p.kind, p.shape);
  g.save();
  g.clip(around(p.shape, 1, 3));
  floor(g, p.kind, p.shape);
  /* a little shade under the walls */
  g.strokeStyle = "rgba(43,26,63,.16)";
  g.lineWidth = 15;
  g.stroke(around(p.shape, 0, 0));
  g.restore();
  const face = p.who ? faceAt(p) : null;
  for (const { t, x, y, r } of plan(p.kind, p.shape)) {
    /* nothing under the face */
    if (face && t.n === 1 && Math.floor(x) === face[0] && Math.floor(y) === face[1]) continue;
    g.save();
    g.translate(x * U, y * U);
    g.rotate((r * Math.PI) / 2);
    g.scale(0.9, 0.9);
    t.paint(g);
    g.restore();
  }
  g.lineJoin = "round";
  for (const [w, c] of [
    [7, C.ink],
    [2.4, "#fff6df"],
  ] as const) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke(around(p.shape, 2.6, 2));
  }
};

/* ---------- the people ---------- */
export const FACE: Record<string, string> = {
  Rosa: "#ff9fb6",
  Iris: "#8fd3ea",
  Milo: "#ffe28a",
  Emil: "#a8d99a",
  Bo: "#f58f86",
};
export const head = (g: G, who: string, glad = true) => {
  const skin = { Rosa: "#ffd9bd", Iris: "#8a5636", Milo: "#f0bd92", Emil: "#f0bd92", Bo: "#5f3a27" }[who] ?? "#f0bd92";
  if (who === "Rosa") {
    oval(g, 0, -15, 6.4);
    done(g, "#e8e4f0", 2.2);
  }
  if (who === "Bo")
    for (const [x, y, r] of [
      [-9, -6, 6],
      [-5, -12, 6.4],
      [4, -13, 6.4],
      [10, -6, 6],
    ]) {
      oval(g, x, y, r);
      done(g, "#2b1a3f", 0);
    }
  for (const s of [-1, 1]) {
    oval(g, s * 11.4, 1, 2.8);
    done(g, skin, 2);
  }
  oval(g, 0, 0, 11.4, 11);
  done(g, skin, 2.4);
  if (who === "Rosa") curve(g, "M-11 -2C-11 -13 11 -13 11 -2C6 -7 3 -8 0 -7C-3 -8 -6 -7 -11 -2Z", 0, 0, "#e8e4f0", 2.2);
  if (who === "Iris") {
    curve(g, "M-11 0C-13 -13 13 -13 11 0C8 -6 -8 -6 -11 0Z", 0, 0, "#2b1a3f", 2);
    curve(g, "M-8 -9L-6 -17H6L8 -9Q0 -12 -8 -9Z", 0, 0, "#fff", 2.2);
    line(g, [0, -15.5, 0, -11.4], "#e5484d", 2.2);
    line(g, [-2.2, -13.5, 2.2, -13.5], "#e5484d", 2.2);
  }
  if (who === "Milo") curve(g, "M-1 -11C-4 -17 5 -19 4 -14C4 -12 1 -13 2 -15", 0, 0, null, 2.4, "#8a4f29");
  if (who === "Emil") {
    curve(g, "M-11 -1C-13 -13 13 -13 11 -1C9 -6 4 -8 -2 -7C-7 -7 -9 -5 -11 -1Z", 0, 0, "#8a4f29", 2.2);
    curve(g, "M-11 2C-9 7 -5 5 0 5C5 5 9 7 11 2C12 12 5 15 0 15C-5 15 -12 12 -11 2Z", 0, 0, "#8a4f29", 2.2);
  }
  if (who === "Bo") line(g, [-10.6, -5, 10.6, -5], "#ffc928", 4);
  for (const s of [-1, 1]) {
    oval(g, s * 4.4, 0.4, 1.7, 2.1);
    done(g, C.ink, 0);
    if (who === "Rosa" || who === "Emil") {
      oval(g, s * 4.6, 0.6, 4);
      g.strokeStyle = C.ink;
      g.lineWidth = 1.4;
      g.stroke();
    }
    oval(g, s * 7.6, 4.4, 2, 1.3);
    g.fillStyle = "rgba(240,90,80,.45)";
    g.fill();
  }
  if (who === "Milo") {
    oval(g, 0, 5.4, 3.6);
    done(g, "#5aa9e6", 1.8);
    oval(g, 0, 5.4, 1.4);
    done(g, "#fff", 0);
  } else {
    g.beginPath();
    if (glad) g.arc(0, who === "Emil" ? 6 : 3.4, 3.2, 0.2, Math.PI - 0.2);
    else g.arc(0, who === "Emil" ? 11 : 8.4, 3.2, Math.PI + 0.3, -0.3);
    g.strokeStyle = who === "Emil" ? "#fff" : C.ink;
    g.lineWidth = 1.8;
    g.lineCap = "round";
    g.stroke();
  }
};
/** Whose room it is: the face in a round frame, 20 from the middle to the edge. */
export const badge = (g: G, who: string) => {
  oval(g, 0, 0, 20);
  done(g, C.ink, 0);
  oval(g, 0, 0, 17.6);
  done(g, "#fff6df", 0);
  oval(g, 0, 0, 15.6);
  done(g, FACE[who] ?? "#ff9fb6", 0);
  g.save();
  g.translate(0, who === "Emil" ? -1 : 2.4);
  g.scale(0.86, 0.86);
  head(g, who);
  g.restore();
};
export const person = (g: G, who: string, x: number, y: number, walk: number, glad: number, k = 1) => {
  const small = who === "Milo" ? 0.76 : 1,
    st = Math.sin(walk);
  g.save();
  g.translate(x, y);
  g.scale(k * small, k * small);
  oval(g, 0, 0, 11, 4);
  done(g, "rgba(43,26,63,.25)", 0);
  g.translate(0, -Math.abs(st) * 2 - glad * Math.abs(Math.sin(walk + glad * 8)) * 5);
  for (const s of [-1, 1]) {
    box(g, s * 4 - 3.4, -7 - Math.max(0, st * s) * 3, 6.8, 7, 3);
    done(g, "#4a4060", 1.8);
  }
  const c = FACE[who] ?? "#ff9fb6";
  for (const s of [-1, 1]) rod(g, [s * 7, -17, s * mix(10, 13, glad), mix(-9, -27, glad)], c, 3.6);
  curve(g, "M-6 -21C-10 -13 -9 -7 -9 -4Q0 -1 9 -4C9 -7 10 -13 6 -21Z", 0, 0, c, 2.2);
  g.translate(0, -29);
  head(g, who);
  g.restore();
};
