// The town from above, a little tilted: everything that stands up is drawn higher the taller it is. All of it in code.
import { figures, t } from "../../../shared/texts";
import * as R from "./rules.ts";
import type { Day, Person, State, Who } from "./rules.ts";
export type G = CanvasRenderingContext2D;
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  cream: "#fff6df",
  road: "#6f6a8f",
  roadD: "#65608a",
  walk: "#d9cfe6",
  walkD: "#bfb2d4",
  grass: "#8fd06a",
  grassD: "#74b955",
  bus: "#ff5c49",
  busD: "#c93a35",
  skin: "#fff0dc",
  water: "#4aa8e8",
};
const L = R.CELL;
export const spot = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 3) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const done = (g: G, fill: string, w = 2.4) => {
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
const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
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

/* ---------- the places: a colour, a name and a sign each ---------- */
export const PLACES: Record<string, { name: string; c: string; sign: (g: G) => void }> = {
  A: {
    name: "bakery",
    c: "#ff9330",
    sign: (g) => {
      g.save();
      g.rotate(-0.5);
      oval(g, 0, 0, 8, 4.6);
      g.fill();
      g.restore();
      line(g, [-4, -1, -1.5, 3], "#ff9330", 1.6);
      line(g, [0, -3.5, 2.5, 0.5], "#ff9330", 1.6);
    },
  },
  B: {
    name: "school",
    c: "#3f7fe0",
    sign: (g) => {
      poly(g, [-8, -5, 0, -3, 8, -5, 8, 5, 0, 7, -8, 5]);
      g.fill();
      line(g, [0, -3, 0, 7], "#3f7fe0", 1.6);
    },
  },
  C: {
    name: "pool",
    c: "#12b5a6",
    sign: (g) => {
      for (const y of [-4, 1.5, 7]) {
        g.beginPath();
        g.moveTo(-8, y);
        g.quadraticCurveTo(-4, y - 5, 0, y);
        g.quadraticCurveTo(4, y + 5, 8, y);
        g.strokeStyle = "#fff";
        g.lineWidth = 2.6;
        g.lineCap = "round";
        g.stroke();
      }
    },
  },
  D: {
    name: "stadium",
    c: "#4f9e34",
    sign: (g) => {
      oval(g, 0, 0, 7.5);
      g.fill();
      oval(g, 0, 0, 2.8);
      g.fillStyle = "#4f9e34";
      g.fill();
      for (let i = 0; i < 5; i++) {
        const a = -1.57 + i * 1.257;
        line(g, [Math.cos(a) * 3, Math.sin(a) * 3, Math.cos(a) * 7, Math.sin(a) * 7], "#4f9e34", 1.5);
      }
    },
  },
  E: {
    name: "cinema",
    c: "#e23f4e",
    sign: (g) => {
      const p: number[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -1.57 + i * 0.628,
          r = i % 2 ? 3.7 : 8.6;
        p.push(Math.cos(a) * r, Math.sin(a) * r + 0.6);
      }
      poly(g, p);
      g.fill();
    },
  },
  F: {
    name: "garden",
    c: "#f061ae",
    sign: (g) => {
      for (let i = 0; i < 5; i++) {
        const a = -1.57 + i * 1.257;
        oval(g, Math.cos(a) * 4.7, Math.sin(a) * 4.7, 3.7);
        g.fill();
      }
      oval(g, 0, 0, 2.6);
      g.fillStyle = "#f061ae";
      g.fill();
    },
  },
  G: {
    name: "music hall",
    c: "#8a50d8",
    sign: (g) => {
      oval(g, -3, 5, 3.6, 3);
      g.fill();
      line(g, [0, 4.5, 0, -7, 6, -5, 6, -1.5], "#fff", 2.4);
    },
  },
  H: {
    name: "harbour",
    c: "#7b5340",
    sign: (g) => {
      oval(g, 0, -5.5, 2.4);
      g.strokeStyle = "#fff";
      g.lineWidth = 2;
      g.stroke();
      line(g, [0, -3, 0, 7], "#fff", 2.2);
      g.beginPath();
      g.arc(0, 1, 6.4, 0.25, 2.9);
      g.stroke();
      line(g, [-3.5, -1, 3.5, -1], "#fff", 2);
    },
  },
};
/** A round sign of a place. */
export const sign = (g: G, id: string, x: number, y: number, r = 11, edge = 2.6) => {
  const p = PLACES[id];
  oval(g, x, y, r);
  done(g, p.c, edge);
  g.save();
  g.translate(x, y);
  g.scale(r / 12.5, r / 12.5);
  g.fillStyle = "#fff";
  p.sign(g);
  g.restore();
};

/* ---------- the town, worked out once ---------- */
interface House {
  /** In units, the ground it stands on. */
  x: number;
  y: number;
  w: number;
  h: number;
  tall: number;
  roof: string;
  wall: string;
  kind: number;
  place?: string;
}
export interface Plan {
  houses: House[];
  trees: { x: number; y: number; r: number; k: number }[];
  dashes: [number, number, number, number][];
  lamps: [number, number][];
  stalls: [number, number][];
  /** Castle wall, and the low gates in it with how wide they are. */
  walls: [number, number][];
  gates: [number, number, number][];
  w: number;
  h: number;
}
const ROOFS = ["#e98b6d", "#d9726b", "#c98db0", "#8fa3cf", "#d9b06a", "#9cbf9a", "#b48fd0"],
  WALLS = ["#fff1d6", "#f6e2ee", "#e4ecf8", "#fbe3c4", "#e6f0dc"];
const plans = new WeakMap<string[], Plan>();
export const planOf = (day: Day): Plan => {
  const was = plans.get(day.town);
  if (was) return was;
  const t = day.town,
    w = t[0].length,
    h = t.length,
    used = new Set<number>(),
    p: Plan = { houses: [], trees: [], dashes: [], lamps: [], stalls: [], walls: [], gates: [], w: w * L, h: h * L },
    all = R.stops(day),
    free = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && t[y][x] === "#" && !used.has(y * w + x),
    house = (x: number, y: number, a: number, b: number, place?: string) => {
      const k = p.houses.length + 1;
      p.houses.push({
        x: x * L + 9,
        y: y * L + 26,
        w: a * L - 18,
        h: b * L - 38,
        tall: place ? 34 : b < 2 ? 22 : 24 + Math.floor(spot(k, 2) * 3) * 5,
        roof: place ? PLACES[place].c : ROOFS[Math.floor(spot(k, x + y) * ROOFS.length)],
        wall: place ? "#fffaf0" : WALLS[Math.floor(spot(k, 3) * WALLS.length)],
        kind: Math.floor(spot(k, 5) * 4),
        place,
      });
      for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) used.add(j * w + i);
    };
  for (const s of all) house(s.box[0], s.box[1], s.box[2] - s.box[0] + 1, s.box[3] - s.box[1] + 1, s.id);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = t[y][x];
      if (c === "T")
        for (let i = 0; i < 2; i++) {
          const k = y * w * 2 + x * 2 + i;
          p.trees.push({
            x: (x + 0.27 + i * 0.46 + (spot(k, 1) - 0.5) * 0.16) * L,
            y: (y + 0.42 + ((x + i) % 2) * 0.32 + (spot(k, 2) - 0.5) * 0.14) * L,
            r: 15 + spot(k, 3) * 6,
            k: Math.floor(spot(k, 4) * 5),
          });
        }
      if (c === "m") p.stalls.push([x, y]);
      if (c === "w") p.walls.push([x, y]);
      if (c === "n" && t[y][x - 1] !== "n") p.gates.push([x, y, t[y].slice(x).match(/^n+/)![0].length]);
      if (!free(x, y)) continue;
      /* two cells wide where there is room, and not deeper than two */
      let a = 1,
        b = 1;
      const deep = () => {
        for (let i = x; i < x + a; i++) if (!free(i, y + b)) return false;
        return true;
      };
      if (free(x + 1, y) && (!free(x + 2, y) || spot(x, y + 7) > 0.35)) a = 2;
      if (deep()) b = 2;
      house(x, y, a, b);
    }
  const road = (x: number, y: number) => R.isRoad(t[y]?.[x]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!road(x, y) || t[y][x] === "s") continue;
      /* the line in the middle of a street that is two cells wide */
      if (road(x + 1, y) && !road(x - 1, y) && !road(x + 2, y))
        p.dashes.push([(x + 1) * L, y * L + 12, (x + 1) * L, y * L + 40]);
      if (road(x, y + 1) && !road(x, y - 1) && !road(x, y + 2))
        p.dashes.push([x * L + 12, (y + 1) * L, x * L + 40, (y + 1) * L]);
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        if (!road(x + a, y + b) && road(x + a, y) && road(x, y + b) && t[y + b]?.[x + a] !== "~")
          p.lamps.push([(x + (a > 0 ? 1 : 0)) * L + a * 8, (y + (b > 0 ? 1 : 0)) * L + b * 8]);
    }
  p.houses.sort((a, b) => a.y + a.h - b.y - b.h);
  plans.set(t, p);
  return p;
};

/* ---------- pictures of what doesn't change, so that a frame is quick ---------- */
let shelf = new Map<string, HTMLCanvasElement>();
export const forget = () => {
  shelf = new Map();
};
/** Draws a box of the town from a picture of it, and makes that picture if there is none yet. grain: dots per unit. */
const kept = (g: G, key: string, x: number, y: number, w: number, h: number, grain: number, draw: (g: G) => void) => {
  const k = `${key} ${grain.toFixed(3)}`;
  let c = shelf.get(k);
  if (!c) {
    c = document.createElement("canvas");
    c.width = Math.ceil(w * grain);
    c.height = Math.ceil(h * grain);
    const q = c.getContext("2d")!;
    q.scale(grain, grain);
    q.translate(-x, -y);
    draw(q);
    shelf.set(k, c);
  }
  g.drawImage(c, x, y, c.width / grain, c.height / grain);
};
type See = (x: number, y: number, r: number) => boolean;
const PART = 360;
export const streets = (g: G, day: Day, t: number, see: See, grain: number) => {
  const p = planOf(day);
  for (let y = 0; y < p.h; y += PART)
    for (let x = 0; x < p.w; x += PART)
      if (see(x + PART / 2, y + PART / 2, PART / 2 + 2))
        kept(g, `ground ${x} ${y}`, x, y, PART + 1.5, PART + 1.5, grain, (q) =>
          ground(q, day, (a, b, r) => a > x - r && b > y - r && a < x + PART + r && b < y + PART + r),
        );
  day.town.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== "~" || !see((x + 0.5) * L, (y + 0.5) * L, 40)) return;
      const k = Math.sin(t * 1.4 + x * 2 + y) * 5;
      line(g, [x * L + 16 + k, y * L + 24, x * L + 34 + k, y * L + 24], "rgba(255,255,255,.4)", 2.6);
      line(g, [x * L + 34 - k, y * L + 46, x * L + 48 - k, y * L + 46], "rgba(255,255,255,.4)", 2.6);
    }),
  );
};
export const home = (g: G, h: House, lit: number, seed: number, grain: number) => {
  /* the windows light up in five steps */
  const l = Math.round(lit * 5) / 5;
  kept(g, `house ${seed} ${l}`, h.x - 6, h.y - h.tall - 6, h.w + 20, h.h + h.tall + 18, grain, (q) =>
    house(q, h, l, seed),
  );
};
/** Trees come in eight sizes and five colours. */
export const wood = (g: G, x: number, y: number, r: number, k: number, t: number, grain: number) => {
  const n = Math.round((r - 15) / 1.5),
    size = 15 + n * 1.5,
    s = Math.sin(t * 1.1 + x) * 0.8;
  g.save();
  g.translate(x + s, y);
  kept(g, `tree ${n} ${k}`, -24, -48, 50, 62, grain, (q) => tree(q, size, k));
  g.restore();
};

/* ---------- ground ---------- */
const ground = (g: G, day: Day, see: See) => {
  const p = planOf(day),
    m = day.town,
    w = m[0].length,
    road = (x: number, y: number) => R.isRoad(m[y]?.[x]);
  g.fillStyle = C.road;
  g.fillRect(0, 0, p.w, p.h);
  for (let y = 0; y < m.length; y++)
    for (let x = 0; x < w; x++) {
      const c = m[y][x];
      if (!see((x + 0.5) * L, (y + 0.5) * L, 50)) continue;
      if (c === "s") {
        g.fillStyle = "#ecd7a2";
        g.fillRect(x * L - 0.5, y * L - 0.5, L + 1, L + 1);
        for (let i = 0; i < 5; i++) {
          oval(g, (x + spot(x * 9 + i, y)) * L, (y + spot(y * 7 + i, x)) * L, 2.2 + spot(i, x) * 2, 1.6);
          g.fillStyle = i % 2 ? "#d9bf84" : "#f8ebc6";
          g.fill();
        }
      }
      if (road(x, y)) continue;
      g.fillStyle = c === "T" ? C.grass : c === "~" ? C.water : c === "=" ? "#a89a88" : C.walk;
      /* round corners where the streets meet */
      const r = [
        road(x - 1, y) && road(x, y - 1) ? 13 : 0,
        road(x + 1, y) && road(x, y - 1) ? 13 : 0,
        road(x + 1, y) && road(x, y + 1) ? 13 : 0,
        road(x - 1, y) && road(x, y + 1) ? 13 : 0,
      ];
      g.beginPath();
      if (c === "=") g.rect(x * L, y * L, L + 0.5, L + 0.5);
      else g.roundRect(x * L, y * L, L + 0.7, L + 0.7, r);
      g.fill();
      /* the kerb */
      if (c === "=") continue;
      g.strokeStyle = c === "T" ? C.grassD : c === "~" ? "#e9ddc8" : C.walkD;
      g.lineWidth = 4;
      for (const [a, b, q] of [
        [0, -1, [x * L + r[0], y * L + 2, (x + 1) * L - r[1], y * L + 2]],
        [0, 1, [x * L + r[3], (y + 1) * L - 2, (x + 1) * L - r[2], (y + 1) * L - 2]],
        [-1, 0, [x * L + 2, y * L + r[0], x * L + 2, (y + 1) * L - r[3]]],
        [1, 0, [(x + 1) * L - 2, y * L + r[1], (x + 1) * L - 2, (y + 1) * L - r[2]]],
      ] as [number, number, number[]][])
        if (road(x + a, y + b)) {
          g.beginPath();
          g.moveTo(q[0], q[1]);
          g.lineTo(q[2], q[3]);
          g.stroke();
        }
    }
  g.strokeStyle = "rgba(255,255,255,.42)";
  g.lineWidth = 3.4;
  g.lineCap = "round";
  g.beginPath();
  for (const [a, b, c, d] of p.dashes)
    if (see(a, b, 40)) {
      g.moveTo(a, b);
      g.lineTo(c, d);
    }
  g.stroke();
  /* rails, also across the street */
  m.forEach((r, y) => {
    if (!r.includes("=")) return;
    for (let x = 0; x < r.length * 4; x++) {
      if (!see(x * 15, (y + 0.5) * L, 40)) continue;
      const over = r[Math.floor(x / 4)] === "x";
      if (!over) line(g, [x * 15 + 7, y * L + 13, x * 15 + 7, y * L + 47], "#7c6a58", 5);
    }
    for (const q of [21, 39]) {
      line(g, [0, y * L + q, r.length * L, y * L + q], C.ink, 5);
      line(g, [0, y * L + q, r.length * L, y * L + q], "#c6ccdf", 2.4);
    }
  });
};
/** Where people get off: a painted field in front of the door. */
export const field = (g: G, s: R.Stop, t: number, on: boolean) => {
  const c = PLACES[s.id].c,
    [ox, oy] = s.out,
    x = s.x - ox * 30,
    y = s.y - oy * 30,
    w = ox ? 40 : 92,
    h = ox ? 92 : 40;
  g.save();
  g.translate(x, y);
  g.globalAlpha = on ? 0.55 + 0.2 * Math.sin(t * 5) : 0.32;
  box(g, -w / 2, -h / 2, w, h, 9);
  g.fillStyle = c;
  g.fill();
  g.globalAlpha = 1;
  g.setLineDash([9, 7]);
  g.lineDashOffset = on ? -t * 22 : 0;
  g.strokeStyle = "#fff";
  g.lineWidth = 3;
  g.stroke();
  g.setLineDash([]);
  g.restore();
};

/* ---------- a castle wall, a low gate, a ferry ---------- */
const STONE = "#cfc4b4",
  STONED = "#a99c8c";
export const wall = (g: G, x: number, y: number) => {
  const l = x * L,
    t = y * L;
  g.fillStyle = STONE;
  g.fillRect(l - 0.5, t - 8, L + 1, 44);
  g.fillStyle = STONED;
  g.fillRect(l - 0.5, t + 34, L + 1, 24);
  for (const [a, b, w] of [
    [4, 39, 15],
    [28, 46, 17],
    [44, 38, 11],
    [10, 50, 12],
  ])
    line(g, [l + a, t + b, l + a + w, t + b], "rgba(35,18,59,.25)", 2);
  line(g, [l, t - 8, l + L, t - 8], C.ink, 2.6);
  line(g, [l, t + 58, l + L, t + 58], C.ink, 2.6);
  for (let i = 0; i < 3; i++) {
    box(g, l + 3 + i * 20, t + 24, 13, 14, 2);
    done(g, "#e2d9ca", 2.2);
  }
};
/** How low it is hangs in front of it. no: an upper deck is on the bus. */
export const gate = (g: G, x: number, y: number, n: number, no: boolean, t: number, big = 1) => {
  const l = x * L,
    w = n * L,
    a = y * L;
  g.fillStyle = "rgba(35,18,59,.35)";
  g.fillRect(l, a + 34, w, 18);
  box(g, l - 6, a - 12, w + 12, 44, 4);
  done(g, STONE, 2.6);
  for (let i = 0; i < 2 * n; i++) {
    box(g, l + 7 + i * 30, a + 14, 16, 14, 2);
    done(g, "#e2d9ca", 2.2);
  }
  const s = no ? Math.sin(t * 7) * 2 : 0;
  for (const q of [0.18, 0.82]) line(g, [l + w * q, a + 30, l + w * q, a + 40 + s], C.ink, 2.4);
  box(g, l + 6, a + 38 + s, w - 12, 11, 4);
  done(g, "#fff", 2.4);
  for (let i = 0; i < w / 20 - 1; i++) {
    poly(g, [
      l + 12 + i * 20,
      a + 48 + s,
      l + 18 + i * 20,
      a + 39 + s,
      l + 26 + i * 20,
      a + 39 + s,
      l + 20 + i * 20,
      a + 48 + s,
    ]);
    g.fillStyle = "#ff5c49";
    g.fill();
  }
  /* the sign: a bus with an upper deck, crossed out */
  const cx = l + w / 2,
    cy = a - 4;
  g.save();
  g.translate(cx, cy);
  g.scale(big, big);
  oval(g, 0, 0, 17);
  done(g, "#fff", 2.4);
  oval(g, 0, 0, 14);
  g.strokeStyle = "#e23f4e";
  g.lineWidth = 4;
  g.stroke();
  box(g, -8, -8, 16, 7, 2);
  done(g, C.bus, 1.4);
  box(g, -8, -1, 16, 8, 2);
  done(g, C.bus, 1.4);
  line(g, [-9, 9, 9, -9], "#e23f4e", 3.6);
  g.restore();
};
/** The deck shows how long a bus may be. */
export const boat = (g: G, f: R.Ferry, k: number, t: number) => {
  const [x, y] = R.deck(f, k),
    l = x * L,
    a = y * L,
    w = f.w * L,
    h = f.h * L,
    tall = h > w;
  g.save();
  g.translate(0, Math.sin(t * 1.7) * 1.2);
  box(g, l + 5, a + 9, w - 6, h, 16);
  g.fillStyle = "rgba(35,18,59,.25)";
  g.fill();
  box(g, l + 1, a + 1, w - 2, h - 2, 14);
  done(g, "#fff6df", 3);
  box(g, l + 8, a + 6, w - 16, h - 12, 5);
  done(g, "#c98d52", 2);
  g.save();
  g.clip();
  for (let i = 14; i < (tall ? h : w); i += 14)
    line(g, tall ? [l, a + i, l + w, a + i] : [l + i, a, l + i, a + h], "rgba(35,18,59,.16)", 1.6);
  g.restore();
  /* as long as this, and no longer */
  g.setLineDash([7, 6]);
  const n = 1 + f.wagons,
    part = 50;
  for (let i = 0; i < n; i++) {
    const q = (i - (n - 1) / 2) * part;
    if (tall) box(g, l + w / 2 - 15, a + h / 2 + q - part / 2 + 3, 30, part - 6, 6);
    else box(g, l + w / 2 + q - part / 2 + 3, a + h / 2 - 15, part - 6, 30, 6);
    g.strokeStyle = "rgba(255,255,255,.85)";
    g.lineWidth = 2.6;
    g.stroke();
  }
  g.setLineDash([]);
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    oval(g, l + 5 + i * (w - 10), a + 20 + j * (h - 40), 5, 7);
    done(g, "#ff5c49", 2);
    oval(g, l + 5 + i * (w - 10), a + 20 + j * (h - 40), 1.6, 2.6);
    done(g, "#fff", 0);
  }
  g.restore();
};
/** Where the ferry lands: poles and a sign, also when it is away. */
export const landing = (g: G, f: R.Ferry, e: number, t: number) => {
  const [x, y] = f.ends[e];
  for (const [i, j] of f.h > f.w
    ? [
        [0, e ? f.h : 0],
        [f.w, e ? f.h : 0],
      ]
    : [
        [e ? f.w : 0, 0],
        [e ? f.w : 0, f.h],
      ]) {
    line(g, [(x + i) * L, (y + j) * L, (x + i) * L, (y + j) * L - 20], C.ink, 9);
    line(g, [(x + i) * L, (y + j) * L, (x + i) * L, (y + j) * L - 20], "#9c6a4a", 5);
    oval(g, (x + i) * L, (y + j) * L - 23 + Math.sin(t * 2 + i) * 0.4, 5);
    done(g, C.gold, 2);
  }
};
const wave = (g: G, x: number, y: number, s: number, c: string) => {
  g.beginPath();
  for (const q of [-4, 2.5]) {
    g.moveTo(x - 8 * s, y + q * s);
    g.quadraticCurveTo(x - 4 * s, y + (q - 5) * s, x, y + q * s);
    g.quadraticCurveTo(x + 4 * s, y + (q + 5) * s, x + 8 * s, y + q * s);
  }
  g.strokeStyle = c;
  g.lineWidth = 2.6 * s;
  g.lineCap = "round";
  g.stroke();
};
/** The sea comes from both sides. At either end a clock shows how long it stays as it is. */
const tide = (g: G, h: R.Hole, t: number, now: number, l: number, r: number, a: number, b: number, k: number) => {
  const tall = b - a > r - l,
    half = (tall ? r - l : b - a) / 2;
  if (k) {
    const w = half * (h.is === "shut" ? 1 : k * 0.55);
    g.fillStyle = C.water;
    for (const e of [0, 1]) {
      const x = tall && e ? r - w : l,
        y = !tall && e ? b - w : a;
      g.globalAlpha = 0.88;
      g.fillRect(x, y, tall ? w : r - l, tall ? b - a : w);
      g.globalAlpha = 1;
      if (h.is === "soon") {
        const q = tall ? (e ? x : x + w) : e ? y : y + w;
        line(g, tall ? [q, a, q, b] : [l, q, r, q], "#fff", 3);
      }
    }
    if (h.is === "shut")
      for (let i = 0; i < 6; i++) {
        const q = Math.sin(t * 1.5 + i * 2) * 6,
          x = l + (r - l) * (0.2 + spot(i, 4) * 0.5) + q,
          y = a + (b - a) * ((i + 0.5) / 6);
        line(g, [x, y, x + 20, y], "rgba(255,255,255,.55)", 2.6);
      }
  }
  const left = Math.max(0, h.next - now + (h.is === "open" ? R.SOON : 0)),
    all = h.is === "shut" ? h.shut.long : h.shut.every ? h.shut.every - h.shut.long : h.shut.from,
    wet = h.is === "shut";
  if (left > 999) return;
  for (const e of [0, 1]) {
    const x = tall ? r + 26 : e ? r + 14 : l - 14,
      y = tall ? (e ? b - 22 : a + 34) : a - 20;
    line(g, [x, y + 22, x, y + 8], C.ink, 5);
    oval(g, x, y - 8, 19);
    done(g, "#fff", 2.6);
    g.beginPath();
    g.moveTo(x, y - 8);
    g.arc(x, y - 8, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left / all));
    g.closePath();
    g.fillStyle = wet ? "#9fd2f5" : h.is === "soon" ? "#ff8a70" : "#f3dc9c";
    g.fill();
    if (wet) wave(g, x, y - 7, 1, "#1f6fb0");
    else words(g, figures(Math.ceil(left)), x, y - 2, 17, C.ink, 0);
    if (wet) words(g, figures(Math.ceil(left)), x, y + 16, 14, "#fff", 4);
  }
};

/* ---------- things that stand ---------- */
const house = (g: G, h: House, lit: number, seed: number) => {
  const y = h.y + h.h,
    d = h.tall;
  /* shadow, wall, roof */
  g.fillStyle = "rgba(35,18,59,.18)";
  g.fillRect(h.x + 5, h.y + 6, h.w + 4, h.h);
  box(g, h.x, y - d, h.w, d, [0, 0, 3, 3]);
  done(g, h.wall);
  const n = Math.max(1, Math.round(h.w / 25)),
    s = h.w / n;
  for (let i = 0; i < n; i++) {
    const x = h.x + s * (i + 0.5),
      mid = h.place ? Math.abs(i - (n - 1) / 2) < 0.6 : i === Math.floor(n / 2);
    if (mid) {
      box(g, x - 6, y - 18, 12, 18, [3, 3, 0, 0]);
      done(g, h.place ? h.roof : "#9c6a4a", 2);
    } else {
      box(g, x - 5.5, y - d + 9, 11, 11, 2);
      done(g, lit > 0 && spot(seed + i, 9) < lit * 1.3 ? "#ffe07a" : "#9cc7e8", 2);
    }
  }
  box(g, h.x - 3, h.y - d, h.w + 6, h.h + 3, 5);
  done(g, h.roof);
  const rx = h.x,
    ry = h.y - d,
    rw = h.w,
    rh = h.h;
  if (h.place) {
    box(g, rx + 5, ry + 5, rw - 10, rh - 8, 3);
    g.fillStyle = "rgba(255,255,255,.3)";
    g.fill();
    return;
  }
  if (h.kind < 2) {
    /* tiles and a ridge */
    line(g, [rx + 4, ry + rh / 2, rx + rw - 4, ry + rh / 2], "rgba(35,18,59,.45)", 2.4);
    for (let i = 1; i < rw / 13; i++) line(g, [rx + i * 13, ry + 4, rx + i * 13, ry + rh - 3], "rgba(35,18,59,.12)", 2);
    if (h.kind) {
      box(g, rx + rw * 0.68, ry + 3, 10, 14, 2);
      done(g, "#a8655a", 2);
    }
  } else if (h.kind === 2) {
    box(g, rx + 5, ry + 5, rw - 10, rh - 8, 3);
    done(g, "rgba(255,255,255,.22)", 0);
    if (rh > 30) {
      box(g, rx + 10, ry + 10, 15, 12, 2);
      done(g, "#d5dcec", 2);
    }
  } else {
    /* a garden on the roof */
    box(g, rx + 6, ry + 6, rw - 12, rh - 10, 4);
    done(g, "#9ad07a", 1.8);
    for (let i = 0; i < rw / 24 - 1; i++) (oval(g, rx + 17 + i * 22, ry + rh / 2, 5), done(g, "#5fae4a", 1.6));
  }
};
export const pin = (g: G, id: string, x: number, y: number, t: number, big = 1) => {
  const up = Math.sin(t * 2.4 + x) * 1.5;
  g.save();
  g.translate(x, y + up);
  g.scale(big, big);
  poly(g, [-6, -9, 6, -9, 0, 3]);
  done(g, C.ink, 2);
  sign(g, id, 0, -20, 15, 3);
  g.restore();
};
const tree = (g: G, r: number, k: number) => {
  const x = 0,
    y = 0;
  oval(g, x + 4, y + 3, r * 0.9, r * 0.5);
  g.fillStyle = "rgba(35,18,59,.18)";
  g.fill();
  line(g, [x, y, x, y - 10], "#7a4f35", 5);
  oval(g, x, y - 12 - r * 0.5, r);
  done(g, k === 0 ? "#f0a94a" : k % 2 ? "#5fae4a" : "#74bf58");
  oval(g, x - r * 0.3, y - 14 - r * 0.8, r * 0.36);
  g.fillStyle = "rgba(255,255,255,.22)";
  g.fill();
};
export const stall = (g: G, cx: number, cy: number) => {
  const x = cx * L + 5,
    y = cy * L + 8,
    k = cx * 7 + cy;
  g.fillStyle = "rgba(35,18,59,.2)";
  g.fillRect(x + 3, y + 8, 52, 42);
  box(g, x + 1, y + 18, 48, 28, 2);
  done(g, "#c98d52");
  for (let i = 0; i < 4; i++)
    (oval(g, x + 8 + i * 11, y + 37, 4.6), done(g, ["#ff5c49", "#8fd06a", "#ffc928", "#f59ac0"][(k + i) % 4], 1.5));
  for (let i = 0; i < 5; i++) {
    box(g, x - 1 + i * 10.4, y - 6, 10.4, 34, [0, 0, 5, 5]);
    done(g, (i + k) % 2 ? "#fff" : ["#ff5c49", "#4aa8e8", "#ffc928"][k % 3], 1.6);
  }
};
export const lamp = (g: G, x: number, y: number, on: boolean) => {
  line(g, [x, y, x, y - 30], C.ink, 5);
  line(g, [x, y, x, y - 30], "#8d88a8", 2);
  oval(g, x, y - 33, 5);
  done(g, on ? "#fff3a8" : "#d5dcec", 2);
};
export const cone = (g: G, x: number, y: number) => {
  box(g, x - 9, y - 3, 18, 5, 2);
  done(g, "#ff8a30", 1.8);
  poly(g, [x - 6, y - 3, x - 1.5, y - 20, x + 1.5, y - 20, x + 6, y - 3]);
  done(g, "#ff8a30", 1.8);
  line(g, [x - 3.5, y - 10, x + 3.5, y - 10], "#fff", 3.4);
};

/* ---------- people ---------- */
export const face = (g: G, x: number, y: number, c: string, s = 1, sad = false) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(g, 0, 0, 6.6);
  done(g, C.skin, 2);
  g.beginPath();
  g.arc(0, -0.8, 7, Math.PI * 1.02, Math.PI * 1.98);
  g.closePath();
  done(g, c, 1.8);
  g.fillStyle = C.ink;
  for (const q of [-2.3, 2.3]) {
    oval(g, q, 1.4, 1);
    g.fill();
  }
  if (sad) line(g, [-1.8, 4.6, 0, 3.8, 1.8, 4.6], C.ink, 1.1);
  g.restore();
};
/** Somebody on the pavement. hop: 0 to 1 while they wave. */
export const person = (g: G, who: Who, to: string, x: number, y: number, t: number, hop = 0) => {
  const c = PLACES[to].c,
    one = (dx: number, dy: number, s: number, shirt: string, n = 0) => {
      const up = Math.abs(Math.sin(t * 6 + n + x)) * 4 * hop;
      g.save();
      g.translate(x + dx, y + dy - up);
      g.scale(s, s);
      if (!up) {
        oval(g, 1, 1, 7, 3);
        g.fillStyle = "rgba(35,18,59,.2)";
        g.fill();
      }
      line(g, [-2.4, -5, -2.8, 0], C.ink, 2.8);
      line(g, [2.4, -5, 2.8, 0], C.ink, 2.8);
      if (hop) line(g, [4, -12, 9, -19 + Math.sin(t * 9 + n) * 2], C.ink, 2.8);
      box(g, -5, -15, 10, 11, 4);
      done(g, shirt, 2);
      face(g, 0, -20, c);
      g.restore();
    };
  if (who === "class") {
    one(-10, -2, 0.82, "#ffd24a", 0);
    one(10, -2, 0.82, "#8fd0f5", 2);
    one(0, 3, 0.82, "#ffa0b8", 4);
    return;
  }
  if (who === "bride") {
    one(0, 0, 1.12, "#fff", 0);
    const up = Math.abs(Math.sin(t * 6 + x)) * 4 * hop;
    poly(g, [x - 4, y - 11 - up, x + 4, y - 11 - up, x + 14, y + 1 - up, x - 14, y + 1 - up]);
    done(g, "#fff", 2);
    line(g, [x - 6, y - 4 - up, x - 8, y - up], "#d9cfe6", 1.6);
    line(g, [x + 6, y - 4 - up, x + 8, y - up], "#d9cfe6", 1.6);
    poly(g, [
      x - 8,
      y - 27 - up,
      x,
      y - 33 - up,
      x + 8,
      y - 27 - up,
      x + 12,
      y - 12 - up,
      x + 7,
      y - 21 - up,
      x - 7,
      y - 21 - up,
      x - 12,
      y - 12 - up,
    ]);
    done(g, "rgba(255,255,255,.78)", 1.6);
    for (const [a, b, c] of [
      [-3, -11, "#f061ae"],
      [2, -12, C.gold],
      [0, -8, "#e23f4e"],
    ] as [number, number, string][]) {
      oval(g, x + a, y + b - up, 2.7);
      done(g, c, 1);
    }
    return;
  }
  one(
    0,
    0,
    1.05,
    who === "cake"
      ? "#fff"
      : who === "tuba"
        ? "#4c4a78"
        : who === "hurry"
          ? "#4a5a8a"
          : who === "view"
            ? "#ff9d4a"
            : who === "piano"
              ? "#3c3a66"
              : ["#fff0c8", "#cfe6ff", "#ffd9e4", "#e2f2cf"][Math.floor(spot(x, 3) * 4)],
  );
  if (who !== "one") carry(g, who, x + (who === "cat" || who === "dog" ? 13 : who === "piano" ? 20 : 0), y, t);
};
export const carry = (g: G, who: Who, x: number, y: number, t: number) => {
  if (who === "cake") {
    box(g, x - 8, y - 13, 16, 8, 2);
    done(g, "#ffb8d4", 1.8);
    line(g, [x - 7, y - 9, x + 7, y - 9], "#fff", 2);
    oval(g, x, y - 15, 2.4);
    done(g, "#e23f4e", 1.2);
  } else if (who === "tuba") {
    oval(g, x + 5, y - 9, 7.5);
    done(g, C.gold, 2);
    oval(g, x + 5, y - 9, 2.6);
    done(g, "#8a5a10", 0);
    poly(g, [x + 9, y - 14, x + 7, y - 28, x + 19, y - 28, x + 13, y - 14]);
    done(g, C.gold, 2);
  } else if (who === "hurry") {
    box(g, x + 5, y - 9, 10, 8, 2);
    done(g, "#9c6a4a", 1.8);
  } else if (who === "view") {
    /* a field glass, held up to the eyes */
    line(g, [x - 5, y - 13, x - 4, y - 19], C.ink, 2.6);
    line(g, [x + 5, y - 13, x + 4, y - 19], C.ink, 2.6);
    for (const q of [-3.4, 3.4]) {
      oval(g, x + q, y - 21, 3.5);
      done(g, "#9fd8ff", 2.4);
    }
  } else if (who === "piano") {
    box(g, x - 11, y - 25, 24, 23, 2);
    done(g, "#9c5a34", 2);
    box(g, x - 12, y - 13, 26, 5, 1);
    done(g, "#fff", 1.6);
    for (let i = 0; i < 5; i++) line(g, [x - 8 + i * 4.6, y - 13, x - 8 + i * 4.6, y - 10], C.ink, 2);
    for (const q of [-7, 9]) {
      oval(g, x + q, y - 1, 2);
      done(g, C.ink, 0);
    }
  } else if (who === "cat" || who === "dog") {
    const c = who === "cat" ? "#ff9d4a" : "#a9744c",
      w = Math.sin(t * 8) * 2;
    line(g, [x + 6, y - 5, x + 10, y - 11 + w], C.ink, 2.6);
    oval(g, x + 1, y - 4, 7, 4.6);
    done(g, c, 1.8);
    oval(g, x - 5, y - 9, 5);
    done(g, c, 1.8);
    if (who === "cat") {
      poly(g, [x - 9, y - 11, x - 9, y - 17, x - 5, y - 13]);
      done(g, c, 1.5);
      poly(g, [x - 1, y - 11, x - 1, y - 17, x - 5, y - 13]);
      done(g, c, 1.5);
    } else {
      oval(g, x - 10, y - 8, 2.2, 4);
      done(g, "#7a4a2e", 1.5);
      oval(g, x, y - 8, 2.2, 4);
      done(g, "#7a4a2e", 1.5);
    }
    oval(g, x - 6.4, y - 9, 0.9);
    done(g, C.ink, 0);
    oval(g, x - 3.6, y - 9, 0.9);
    done(g, C.ink, 0);
  }
};
/** The bubble over somebody's head: where to, and by when. */
export const bubble = (g: G, p: Person, x: number, y: number, s: number, t: number, left = 0) => {
  g.save();
  g.translate(x, y + Math.sin(t * 3 + p.i * 2) * 1.2);
  g.scale(s, s);
  poly(g, [-5, -13, 5, -13, 0, -3]);
  done(g, "#fff", 2.4);
  oval(g, 0, -23, 14.5);
  done(g, "#fff", 2.6);
  poly(g, [-4, -11.5, 4, -11.5, 0, -5]);
  g.fillStyle = "#fff";
  g.fill();
  if (p.by) {
    g.beginPath();
    g.moveTo(0, -23);
    g.arc(0, -23, 13.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left));
    g.closePath();
    g.fillStyle = left < 0.25 ? "#ff5c49" : C.gold;
    g.fill();
  }
  sign(g, p.to, 0, -23, 10.5, 1.8);
  /* what they want to see on the way, or where they go on to afterwards */
  p.via.forEach((v, i) => {
    const q = (i - (p.via.length - 1) / 2) * 25;
    glasses(g, v, q, -49);
  });
  if (p.then) {
    box(g, 15, -34, 27, 22, 9);
    done(g, "#fff", 2.2);
    poly(g, [12, -27, 18, -23, 12, -19]);
    done(g, C.ink, 0);
    sign(g, p.then.to, 30, -23, 8, 1.4);
  }
  const n = R.SIZE[p.who];
  if (n > 1) {
    oval(g, 12, -33, 7.5);
    done(g, C.ink, 0);
    words(g, figures(n), 12, -28.8, 12, "#fff", 0);
  }
  if (p.who === "view" || p.who === "piano") wish(g, p.who, -13, -33, 1);
  g.restore();
};
/** The small sign of somebody who only rides upstairs, or with a wagon for the piano. */
export const wish = (g: G, who: "view" | "piano", x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(g, 0, 0, 8.5);
  done(g, who === "view" ? "#ff9d4a" : "#fff", 2);
  if (who === "view") {
    poly(g, [0, -5.5, 5, 0, -5, 0]);
    done(g, C.ink, 0);
    line(g, [-4, 3.4, 4, 3.4], C.ink, 2.4);
  } else
    for (const q of [-3, 0, 3]) {
      line(g, [q, -4, q, 4], C.ink, 0.8);
      if (q < 3) line(g, [q + 1.5, -4, q + 1.5, 0.5], C.ink, 1.9);
    }
  g.restore();
};

/** A place as somebody sees it who only wants to look. */
export const glasses = (g: G, id: string, x: number, y: number, s = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  box(g, -5, -14, 10, 6, 2);
  done(g, C.ink, 0);
  box(g, -12, -10, 24, 20, 5);
  done(g, C.ink, 0);
  g.restore();
  sign(g, id, x, y, 8 * s, 1.6 * s);
};

/* ---------- the bus: slices on top of each other ---------- */
const slab = (g: G, x: number, y: number, a: number, w: number, h: number, z: number, r: number, c: string) => {
  g.save();
  g.translate(x, y - z);
  g.rotate(a);
  box(g, -w / 2, -h / 2, w, h, r);
  g.fillStyle = c;
  g.fill();
  g.restore();
};
/** Two seats behind each other and one beside: where heads are, along and across. */
const SEATS: [number, number][] = [
  [-12, -7],
  [-12, 7],
  [3, 0],
];
const UP: [number, number][] = [
  [-10, 0],
  [6, 0],
];
export const part = (
  g: G,
  x: number,
  y: number,
  a: number,
  long: number,
  first: boolean,
  tall: boolean,
  who: (Person | null)[],
  high: (Person | null)[],
  t: number,
  night: number,
  c = [C.bus, C.busD],
) => {
  const w = long - 3,
    h = 32,
    top = tall ? 26 : 14;
  slab(g, x + 4, y + 5, a, w + 2, h + 2, 0, 8, "rgba(35,18,59,.25)");
  /* wheels */
  for (const q of [-w * 0.3, w * 0.3])
    for (const s of [-1, 1])
      slab(
        g,
        x + Math.cos(a) * q - Math.sin(a) * s * 15,
        y + Math.sin(a) * q + Math.cos(a) * s * 15,
        a,
        11,
        6,
        1,
        2,
        C.ink,
      );
  for (let z = 3; z <= top + 1; z += 3) slab(g, x, y, a, w + 4.4, h + 4.4, z, 9, C.ink);
  for (let z = 3; z <= top; z += 2)
    slab(g, x, y, a, w, h, z, 7, z > 6 && z < 11 ? "#cfe9ff" : z > 17 && z < 22 ? "#cfe9ff" : z < 5 ? c[1] : c[0]);
  slab(g, x, y, a, w - 6, h - 6, top, 5, "#fff3d8");
  if (first) {
    /* the front window and the lamps */
    const f = w / 2 - 4;
    slab(g, x + Math.cos(a) * f, y + Math.sin(a) * f, a, 7, h - 5, top + 1, 3, "#9fd8ff");
    for (const s of [-1, 1])
      slab(
        g,
        x + Math.cos(a) * (w / 2) - Math.sin(a) * s * 11,
        y + Math.sin(a) * (w / 2) + Math.cos(a) * s * 11,
        a,
        4,
        6,
        6,
        2,
        night > 0.3 ? "#fff8b0" : "#ffe58a",
      );
  }
  const heads = [
    ...(tall ? UP : SEATS).map(([q, s], i) => ({ q: q + (first ? -3 : 3), s, p: tall ? high[i] : who[i] })),
    ...(first ? [{ q: w / 2 - 14, s: tall ? 9 : 8, p: undefined }] : []),
  ].map((o) => ({ ...o, x: x + Math.cos(a) * o.q - Math.sin(a) * o.s, y: y + Math.sin(a) * o.q + Math.cos(a) * o.s }));
  for (const o of heads.sort((p, q) => p.y - q.y)) {
    const up = o.y - top - 3;
    if (o.p === null) {
      oval(g, o.x, up + 3, 4.6, 3.8);
      g.fillStyle = "rgba(35,18,59,.2)";
      g.fill();
    } else if (o.p === undefined) face(g, o.x, up, "#34478f", 0.95);
    else face(g, o.x, up + Math.sin(t * 9 + o.p.i) * 0.6, PLACES[o.p.to].c, 1, o.p.sad);
  }
};
/** Who sits where: a piano in a wagon of its own from the back, who wants to see something upstairs, the others from the front. */
export const seating = (s: State) => {
  const seats: (Person | null)[] = Array(R.seats(s)).fill(null),
    up = seats.length - R.count(s, "roof") * 2,
    sit = (p: Person, from: number) => {
      for (let k = R.SIZE[p.who], i = from; k && i < seats.length; i++) if (!seats[i]) ((seats[i] = p), k--);
    };
  let wagon = up;
  for (const p of R.riders(s))
    if (p.who === "piano") sit(p, (wagon -= 3));
    else if (p.who === "view") sit(p, up);
  for (const p of R.riders(s)) if (p.who !== "piano" && p.who !== "view") sit(p, 0);
  return seats;
};
/** fresh: 1 right after it has grown, for a jump of joy. */
export const bus = (g: G, s: State, t: number, night: number, fresh = 0) => {
  const seats = seating(s),
    roofs = R.count(s, "roof");
  let f = { x: s.x, y: s.y };
  const parts = s.back.map((b, i) => {
    const long = i ? R.WAGON : R.VAN,
      /* the van reaches a bit over its front point */
      x = (f.x + b.x) / 2 + (i ? 0 : Math.cos(b.a) * 7),
      y = (f.y + b.y) / 2 + (i ? 0 : Math.sin(b.a) * 7),
      o = { x, y, a: b.a, long: i ? long : long + 6, i, hx: f.x, hy: f.y };
    f = b;
    return o;
  });
  /* seats: three per part, then two on every upper deck */
  const low = parts.map((_, i) => seats.slice(i * 3, i * 3 + 3)),
    up = parts.map((_, i) => seats.slice(parts.length * 3 + i * 2, parts.length * 3 + i * 2 + 2));
  if (fresh) {
    const q = 1 + Math.sin(fresh * 9) * 0.14 * fresh;
    g.save();
    g.translate(s.x, s.y);
    g.scale(q, 2 - q);
    g.translate(-s.x, -s.y);
  }
  for (const p of parts) if (p.i) slab(g, p.hx, p.hy, p.a, 16, 12, 6, 3, C.ink);
  for (const p of [...parts].sort((a, b) => a.y - b.y || a.i - b.i))
    part(g, p.x, p.y, p.a, p.long, !p.i, p.i < roofs, low[p.i], up[p.i], t, night);
  if (fresh) g.restore();
};
/** The pictures on the cards when the bus grows. */
export const upgrade = (g: G, u: R.Grow) => {
  const none = [null, null, null];
  if (u === "wagon") {
    part(g, 22, 8, 0, 48, true, false, none, [], 0, 0);
    slab(g, -5, 8, 0, 16, 12, 6, 3, C.ink);
    part(g, -28, 8, 0, 44, false, false, none, [], 0, 0, ["#ffc928", "#d98a0b"]);
  } else if (u === "roof") {
    g.save();
    g.scale(1.25, 1.25);
    part(g, 0, 14, 0, 54, true, true, none, [null, null], 0, 0);
    g.restore();
  } else if (u === "engine") {
    part(g, 14, 8, 0, 54, true, false, none, [], 0, 0);
    for (const [x, y, w] of [
      [-44, -6, 22],
      [-40, 6, 16],
      [-46, 18, 24],
    ])
      line(g, [x, y, x + w, y], "#ff8a30", 5);
  } else {
    g.save();
    oval(g, 0, 0, 23);
    done(g, "#e23f4e", 3.4);
    oval(g, 0, 0, 17);
    g.strokeStyle = "#fff";
    g.lineWidth = 3;
    g.stroke();
    // The first Persian letter is a plain stroke: on the white ring it would be lost.
    const rtl = document.documentElement.dir === "rtl";
    words(g, t("STOP"), 0, rtl ? 3.5 : 5.5, rtl ? 12 : 14, "#fff", 0);
    for (const q of [-1, 1]) {
      g.beginPath();
      g.arc(0, 0, 32, q > 0 ? -0.7 : Math.PI - 0.7, q > 0 ? 0.7 : Math.PI + 0.7);
      g.strokeStyle = C.ink;
      g.lineWidth = 5;
      g.lineCap = "round";
      g.stroke();
    }
    g.restore();
  }
};
export const car = (g: G, x: number, y: number, a: number, k: number, night: number) => {
  const c = [
    ["#4aa8e8", "#2f7fb8"],
    ["#ffc928", "#d98a0b"],
    ["#8fd06a", "#5f9e42"],
    ["#c98df0", "#935ac0"],
  ][k % 4];
  slab(g, x + 3, y + 4, a, 38, 22, 0, 7, "rgba(35,18,59,.25)");
  for (let z = 2; z <= 13; z += 3)
    slab(
      g,
      x - (z > 7 ? Math.cos(a) * 2 : 0),
      y - (z > 7 ? Math.sin(a) * 2 : 0),
      a,
      z > 7 ? 24 : 40,
      z > 7 ? 22 : 24,
      z,
      7,
      C.ink,
    );
  for (let z = 2; z <= 7; z += 2) slab(g, x, y, a, 36, 20, z, 6, c[0]);
  for (let z = 8; z <= 12; z += 2)
    slab(g, x - Math.cos(a) * 2, y - Math.sin(a) * 2, a, 20, 18, z, 5, z > 11 ? c[1] : "#cfe9ff");
  for (const s of [-1, 1])
    slab(
      g,
      x + Math.cos(a) * 18 - Math.sin(a) * s * 7,
      y + Math.sin(a) * 18 + Math.cos(a) * s * 7,
      a,
      3,
      5,
      4,
      1,
      night > 0.3 ? "#fff8b0" : "#ffe58a",
    );
};

/* ---------- what shuts a street ---------- */
/** What is written on the hole in the road. In there t is the time. */
const works = () => t("WORKS");
/** twice: the train is already drawn at another crossing. */
export const hole = (g: G, h: R.Hole, t: number, day: Day, now: number, twice = false) => {
  const c = h.shut.cells,
    xs = c.map((q) => q[0]),
    ys = c.map((q) => q[1]),
    l = Math.min(...xs) * L,
    r = (Math.max(...xs) + 1) * L,
    a = Math.min(...ys) * L,
    b = (Math.max(...ys) + 1) * L,
    k = h.is === "shut" ? 1 : h.is === "soon" ? Math.max(0, 1 - (h.next - now) / R.SOON) : 0;
  if (h.shut.what === "works") {
    if (h.is !== "shut") return;
    g.fillStyle = "rgba(90,60,40,.55)";
    g.fillRect(l + 8, a + 8, r - l - 16, b - a - 16);
    for (let x = l + 12; x <= r - 10; x += 32) for (const y of [a + 12, b - 6]) cone(g, x, y);
    for (let y = a + 40; y < b - 20; y += 32) for (const x of [l + 12, r - 12]) cone(g, x, y);
    words(g, works(), (l + r) / 2, (a + b) / 2 + 5, 15, "#fff", 4);
    return;
  }
  if (h.shut.what === "train") {
    /* barriers on both sides, up when it is open */
    const on = h.is !== "open" && Math.sin(t * 9) > 0;
    for (const y of [a + 2, b + 6]) {
      const w = r - l - 14,
        e = (1 - k) * 1.35;
      oval(g, l + 3, y, 6);
      done(g, on ? "#ff5c49" : "#8d88a8", 2.4);
      const ex = l + 6 + Math.cos(e) * w,
        ey = y - 10 - Math.sin(e) * w * 0.55;
      line(g, [l + 6, y - 10, ex, ey], C.ink, 8);
      line(g, [l + 6, y - 10, ex, ey], "#fff", 4.6);
      g.setLineDash([12, 12]);
      line(g, [l + 6, y - 10, ex, ey], "#ff5c49", 4.6);
      g.setLineDash([]);
    }
    if (h.is === "shut" && !twice) {
      const q = 1 - (h.next - now) / h.shut.long,
        full = day.town[0].length * L + 520,
        x = q * (full + 260) - 260;
      for (let i = 0; i < 4; i++) {
        const w = x - i * 88;
        for (let z = 2; z < 20; z += 3) slab(g, w, a + 30, 0, 86, 38, z, 6, C.ink);
        for (let z = 2; z < 18; z += 3)
          slab(g, w, a + 30, 0, 82, 34, z, 5, z > 8 && z < 14 ? "#cfe9ff" : i ? "#3aa79f" : "#ffc928");
        slab(g, w, a + 30, 0, 74, 26, 19, 4, i ? "#2f8780" : "#d98a0b");
      }
    }
    return;
  }
  if (h.shut.what === "tide") return tide(g, h, t, now, l, r, a, b, k);
  if (h.is === "open") return;
  if (h.shut.bridge !== undefined && h.is === "shut") {
    /* on a bridge they stay until their time is over, between two barriers in the colour of the bridge */
    for (const y of [a + 6, b - 2]) {
      line(g, [l + 6, y - 9, r - 6, y - 9], C.ink, 9);
      line(g, [l + 6, y - 9, r - 6, y - 9], BRIDGE[h.shut.bridge], 5.4);
      for (const x of [l + 8, r - 8]) line(g, [x, y, x, y - 13], C.ink, 4);
    }
    if (h.shut.what === "market") {
      for (const c of h.shut.cells) if (c[1] * L > a && (c[1] + 1) * L < b) stall(g, c[0], c[1]);
      for (const [i, x] of [l + 24, r - 26, l + 62].entries()) person(g, "one", "CAF"[i], x, b - 22, t + i, 0);
    } else
      for (let i = 0; i < 8; i++) {
        const way = ((t * 20 + i * 18) % (b - a - 30)) + 22;
        person(g, i % 4 === 1 ? "tuba" : "one", "GEFA"[i % 4], (l + r) / 2 + (i % 2 ? 22 : -22), a + way, t + i, 0.6);
      }
    return;
  }
  /* ducks and parades walk along the shut cells, there and back */
  const across = r - l >= b - a,
    n = h.shut.what === "ducks" ? 6 : 12,
    q = h.is === "shut" ? 1 - (h.next - now) / h.shut.long : 0;
  if (h.is === "soon") {
    oval(g, (l + r) / 2, (a + b) / 2, 22 + Math.sin(t * 7) * 3);
    done(g, "rgba(255,201,40,.85)", 3);
    words(g, "!", (l + r) / 2, (a + b) / 2 + 11, 32, C.ink, 0);
  }
  for (let i = 0; i < n; i++) {
    const gap = 21,
      len = across ? r - l : b - a,
      way = q * (len + n * gap + 30) - i * gap - 14;
    if (way < -10 || way > len + 10) continue;
    const x = across ? l + way : (l + r) / 2 + (i % 2 ? 10 : -10) * (h.shut.what === "parade" ? 1 : 0),
      y = across ? (a + b) / 2 + (i % 2 ? 11 : -9) * (h.shut.what === "parade" ? 1 : 0) : a + way;
    if (h.shut.what === "ducks") duck(g, x, y + 4, i ? 0.95 : 1.5, t + i);
    else {
      person(g, i % 4 === 1 ? "tuba" : "one", "GEFA"[i % 4], x, y + 12, t + i, 0.6);
      if (i === 0) {
        line(g, [x + 8, y + 8, x + 8, y - 34], C.ink, 3);
        poly(g, [x + 8, y - 34, x + 34, y - 28, x + 8, y - 18]);
        done(g, "#ff5c49", 2.2);
      }
    }
  }
};
/** A small ball, for the line of the day. */
export const ball = (g: G, x: number, y: number, r: number, whistle = false) => {
  oval(g, x, y, r);
  done(g, whistle ? C.gold : "#fff", 2);
  oval(g, x, y, r * 0.4);
  done(g, C.ink, 0);
};
/** The two bridges have a colour each, on the map, at the barriers and in the line of the day. */
export const BRIDGE = ["#35c08a", "#ff7ab8"];
/** A note, for a concert in the line of the day. */
export const note = (g: G, x: number, y: number, r: number, over = false) => {
  oval(g, x, y, r);
  done(g, over ? C.gold : "#fff", 2);
  line(g, [x - 0.6, y + 2.6, x - 0.6, y - 4, x + 3, y - 2.6], C.ink, 1.7);
  oval(g, x - 2, y + 2.8, 1.9, 1.5);
  done(g, C.ink, 0);
};
/** On the map: who will cross here, long before they do. */
export const warning = (g: G, h: R.Hole, big: number) => {
  const c = h.shut.cells,
    x = (c.reduce((a, q) => a + q[0], 0) / c.length + 0.5) * L,
    y = (c.reduce((a, q) => a + q[1], 0) / c.length + 0.5) * L;
  g.save();
  g.translate(x, y);
  g.scale(big, big);
  poly(g, [0, -19, 19, 13, -19, 13]);
  done(g, h.shut.bridge === undefined ? C.gold : BRIDGE[h.shut.bridge], 3);
  if (h.shut.what === "tide") wave(g, 0, 5, 1, "#1f6fb0");
  else if (h.shut.what === "market") {
    for (const q of [-6, 6]) line(g, [q, -2, q, 9], C.ink, 2);
    for (let i = 0; i < 4; i++) {
      box(g, -9 + i * 4.5, -6, 4.5, 8, [0, 0, 2, 2]);
      done(g, i % 2 ? "#fff" : "#ff5c49", 1.4);
    }
  } else if (h.shut.what === "ducks") duck(g, -2, 11, 0.8, 0);
  else if (h.shut.what === "train") {
    box(g, -7, -5, 14, 13, 3);
    done(g, "#3aa79f", 2);
    box(g, -4.5, -2.5, 9, 4.5, 1);
    done(g, "#fff", 0);
  } else {
    line(g, [-3, 9, -3, -8], C.ink, 2.4);
    poly(g, [-3, -8, 8, -4, -3, 0]);
    done(g, "#ff5c49", 1.8);
  }
  g.restore();
};
export const duck = (g: G, x: number, y: number, s: number, t: number) => {
  g.save();
  g.translate(x, y - Math.abs(Math.sin(t * 9)) * 2);
  g.rotate(Math.sin(t * 9) * 0.09);
  g.scale(s, s);
  line(g, [-2, -2, -2, 2], "#f0902a", 2);
  line(g, [3, -2, 3, 2], "#f0902a", 2);
  oval(g, 0, -7, 9, 6);
  done(g, "#fff", 2);
  oval(g, 7, -15, 5.4);
  done(g, "#fff", 2);
  poly(g, [11, -16, 17, -14, 11, -12]);
  done(g, "#f0902a", 1.5);
  oval(g, 8, -16, 1);
  done(g, C.ink, 0);
  g.restore();
};
export const hand = (g: G, x: number, y: number, down: number) => {
  g.save();
  g.translate(x, y + (1 - down) * 8);
  g.rotate(-0.35);
  g.scale(1.25, 1.25);
  const p = new Path2D(
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
  );
  g.fillStyle = "#fff";
  g.fill(p);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.stroke(p);
  g.restore();
};
