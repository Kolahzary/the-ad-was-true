// The drinks, the guests, the cat and the bar itself. One unit is one unit of the bar.
import { C, box, curve, done, line, oval, poly, spot } from "./brush.ts";
import type { G } from "./brush.ts";
import { CAT, CHERRY, R, handOf } from "./rules.ts";
import type { Bar, Guest } from "./rules.ts";
/* ---------- drinks: seen from above, a little from the front ---------- */
interface Drink {
  name: string;
  /** In the middle of a sentence. */
  one: string;
  /** glass, drink, the drink's lighter spots */
  c: [string, string, string];
  tall: number;
}
export const DRINKS: Drink[] = [
  { name: "", one: "", c: ["", "", ""], tall: 0 },
  { name: "Water", one: "water", c: ["#dff4ff", "#8fd4f7", "#c9efff"], tall: 0.8 },
  { name: "Lemonade", one: "a lemonade", c: ["#fffbe0", "#ffdf3e", "#fff39a"], tall: 0.95 },
  { name: "Berry juice", one: "a berry juice", c: ["#ffe1e6", "#e8384f", "#ff7f8d"], tall: 1.05 },
  { name: "Mint tea", one: "a mint tea", c: ["#e2f8e0", "#4fb357", "#93dc8a"], tall: 1.1 },
  { name: "Milkshake", one: "a milkshake", c: ["#ffe6f3", "#ff8fc4", "#ffd0e6"], tall: 1.25 },
  { name: "Sundae", one: "a sundae", c: ["#eee4ff", "#8a5ad8", "#c3a4f5"], tall: 1.2 },
  { name: "The house special", one: "the house special", c: ["#fff0c8", "#ff9a2e", "#ffd07a"], tall: 1.3 },
  { name: "Cherry", one: "a cherry", c: ["#ffd9df", "#e2233b", "#ff8d9b"], tall: 0.4 },
];
/** Red and round, with a stem and a leaf, and larger than it rolls: it must not be overlooked. */
const cherry = (g: G, x: number, y: number, t: number, q: number) => {
  g.save();
  g.translate(x, y);
  g.scale(q, q);
  oval(g, 0.6, 1.6, 7.4, 5.4);
  done(g, "rgba(35,18,59,.28)", 0);
  curve(g, "M0 -7Q1 -14 6 -16", 0, 0, null, 3);
  curve(g, "M0 -7Q1 -14 6 -16", 0, 0, null, 1.4, "#8bbf4a");
  curve(g, "M5 -16C7 -21 13 -21 16 -17C13 -13 8 -13 5 -16Z", 0, 0, "#6fce5b", 1.1);
  oval(g, 0, -2.6, 7);
  done(g, "#e2233b", 1.3);
  curve(g, "M-2.500 -8Q0 -6.500 2.500 -8", 0, 0, null, 1.1, "#8c1c3a");
  oval(g, -2.6, -4.6, 2.1, 1.5);
  done(g, "#ffd3da", 0);
  /* a spark now and then */
  const u = (t * 0.6 + x * 0.013) % 1;
  if (t && u < 0.3) {
    const l = Math.sin((u / 0.3) * Math.PI) * 3.4;
    line(g, [4 - l, -6, 4 + l, -6], "#fff", 1);
    line(g, [4, -6 - l, 4, -6 + l], "#fff", 1);
  }
  g.restore();
};
/** k: which one. The point is the middle of its foot. pop: a little larger. */
export const drink = (g: G, k: number, x: number, y: number, t = 0, pop = 1, r = R[k]) => {
  if (k === CHERRY) return cherry(g, x, y, t, (pop * r) / R[CHERRY]);
  const d = DRINKS[k],
    [glass, juice, light] = d.c,
    h = r * d.tall;
  g.save();
  g.translate(x, y);
  g.scale(pop, pop);
  const w = 1.1;
  /* the side of the glass */
  curve(
    g,
    `M${-r * 0.86} 0A${r * 0.86} ${r * 0.72} 0 0 0 ${r * 0.86} 0L${r} ${-h}A${r} ${r * 0.84} 0 0 1 ${-r} ${-h}Z`,
    0,
    0,
    glass,
    w,
  );
  g.save();
  g.globalAlpha = 0.85;
  curve(
    g,
    `M${-r * 0.78} ${r * 0.04}A${r * 0.78} ${r * 0.6} 0 0 0 ${r * 0.78} ${r * 0.04}L${r * 0.88} ${-h * 0.8}H${-r * 0.88}Z`,
    0,
    0,
    juice,
    0,
  );
  g.restore();
  line(g, [-r * 0.62, r * 0.1, -r * 0.7, -h * 0.55], "rgba(255,255,255,.75)", r * 0.13);
  /* the top */
  oval(g, 0, -h, r, r * 0.84);
  done(g, glass, w);
  oval(g, 0, -h, r * 0.82, r * 0.66);
  done(g, juice, w * 0.6);
  oval(g, -r * 0.2, -h - r * 0.16, r * 0.42, r * 0.28);
  done(g, light, 0);
  g.translate(0, -h);
  const q = r / 10;
  g.scale(q, q);
  if (k === 1) {
    for (const [a, b, c] of [
      [-2, -1, 0.3],
      [3, 2, -0.4],
    ] as const) {
      g.save();
      g.translate(a, b);
      g.rotate(c);
      box(g, -2.4, -2.4, 4.8, 4.8, 1);
      done(g, "rgba(255,255,255,.85)", 0.8);
      g.restore();
    }
  } else if (k === 2) {
    oval(g, 6.6, -3.4, 4.6);
    done(g, "#ffd21f", 1);
    oval(g, 6.6, -3.4, 3.4);
    done(g, "#fff7b8", 0);
    for (let i = 0; i < 3; i++)
      line(
        g,
        [
          6.6 - Math.cos(i * 1.05) * 3.2,
          -3.4 - Math.sin(i * 1.05) * 3.2,
          6.6 + Math.cos(i * 1.05) * 3.2,
          -3.4 + Math.sin(i * 1.05) * 3.2,
        ],
        "#ffd21f",
        0.8,
      );
  } else if (k === 3) {
    line(g, [1, 1, 8, -13], C.ink, 3.4);
    line(g, [1, 1, 8, -13], "#fff", 2);
    for (const [a, b] of [
      [-4, 0],
      [-1, 3],
      [-2, -3],
    ])
      (oval(g, a, b, 2.4), done(g, "#8c1c3a", 0.8));
  } else if (k === 4) {
    for (const a of [-0.9, 0, 0.9]) {
      g.save();
      g.rotate(a);
      curve(g, "M0 1C-5 -3 -4 -9 0 -12C4 -9 5 -3 0 1Z", 0, 0, a ? "#2f8f45" : "#5ecb6a", 1);
      line(g, [0, 0, 0, -9], "#1f6a34", 0.7);
      g.restore();
    }
  } else if (k === 5) {
    curve(g, "M-7 1C-9 -4 -5 -7 -3 -7C-3 -12 3 -13 4 -8C8 -8 9 -2 7 1C4 4 -4 4 -7 1Z", 0, 0, "#fff", 1);
    curve(g, "M-4 -2Q0 1 4 -3", 0, 0, null, 0.9, "#f3b7d5");
    oval(g, 1, -12, 2.8);
    done(g, "#e2233b", 1);
    curve(g, "M1 -14Q3 -18 6 -18", 0, 0, null, 1);
  } else if (k === 6) {
    for (const [a, b, c] of [
      [-3.6, -1, "#fff0c8"],
      [3.6, -1, "#ff9fc8"],
      [0, -5, "#8fe0c8"],
    ] as const)
      (oval(g, a, b, 4.4), done(g, c, 1));
    line(g, [4, -4, 10, -14], C.ink, 1.4);
    g.save();
    g.translate(10, -14);
    g.rotate(0.5);
    curve(g, "M-9 2C-7 -7 7 -7 9 2Q4.500 -1 0 2Q-4.500 -1 -9 2Z", 0, 0, "#ff5c49", 1);
    curve(g, "M-3 1Q-1.500 -5 0 -5Q1.500 -5 3 1Q0 -1 -3 1Z", 0, 0, "#ffd21f", 0.7);
    g.restore();
  } else if (k === 7) {
    curve(g, "M-6 0C-10 -10 0 -10 0 -3C0 -10 10 -10 6 0C4 5 -4 5 -6 0Z", 0, 0, "#ff5c78", 1);
    line(g, [-2, -4, -5, -18], C.ink, 1.4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 5,
        l = 3 + ((i * 7 + Math.floor(t * 14)) % 4);
      line(g, [-5, -18, -5 + Math.cos(a) * l, -18 + Math.sin(a) * l], i % 2 ? "#ffe07a" : "#fff", 1.1);
    }
    oval(g, 6, -4, 4);
    done(g, "#9bd84a", 1);
  }
  g.restore();
};
/** A shadow of a drink: what somebody waits for. */
export const ghost = (g: G, k: number, x: number, y: number, a = 0.6, r = R[k]) => {
  g.save();
  g.globalAlpha = a;
  drink(g, k, x, y, 0, 1, r);
  g.restore();
};

/* ---------- guests: a head, shoulders, and a hand on the bar ---------- */
const SKIN = ["#ffdcc0", "#f0bd92", "#c98a5b", "#8a5636", "#5f3a27"],
  SHIRT = ["#3f86e0", "#e2483d", "#4fae57", "#ff9a2e", "#8a5ad8", "#2aa8a0", "#ef6aa8", "#5a6478"],
  HAIR = ["#2a1c1c", "#6b3d22", "#c9702e", "#e9c25a", "#d8d4de"];
export type Feel = "wait" | "glad" | "drink" | "shock" | "no";
/** who: any number, always the same person. feel: how they are; t: time. */
export const guest = (g: G, who: number, q: Guest, feel: Feel, t: number, reach = 0) => {
  const v = (k: number, n: number) => Math.floor(spot(who + 1, k) * n),
    skin = SKIN[v(1, 5)],
    shirt = SHIRT[v(2, 8)],
    hair = HAIR[v(1, 5) > 2 ? v(3, 2) : v(3, 5)],
    cut = v(4, 6),
    out = q.side === "l" ? -1 : q.side === "r" ? 1 : 0,
    x = q.x + out * 17,
    y = q.y + (out ? -4 : 15),
    bob = feel === "glad" ? -Math.abs(Math.sin(t * 9)) * 3 : Math.sin(t * 1.6 + who) * 0.5,
    h = handOf(q);
  g.save();
  g.translate(x, -y);
  /* shoulders */
  curve(g, "M-15 14C-17 0 -9 -6 0 -6C9 -6 17 0 15 14Z", 0, bob * 0.4, shirt, 1.3);
  g.translate(0, -12 + bob);
  if (cut === 1) curve(g, "M-12 12C-15 -4 -11 -14 0 -14C11 -14 15 -4 12 12Z", 0, 0, hair, 1.3);
  if (cut === 4) (oval(g, 0, -13, 5), done(g, hair, 1.3));
  oval(g, 0, 0, 10, 10.6);
  done(g, skin, 1.3);
  if (cut === 0)
    curve(g, "M-10.500 -1C-11 -13 11 -13 10.500 -1C7 -6 3 -7 0 -6C-4 -7 -8 -5 -10.500 -1Z", 0, 0, hair, 1.2);
  else if (cut === 1 || cut === 4)
    curve(g, "M-10.500 0C-12 -14 12 -14 10.500 0C8 -5 5 -8 -2 -8C-5 -7 -9 -4 -10.500 0Z", 0, 0, hair, 1.2);
  else if (cut === 2) {
    curve(g, "M-10.500 -4C-10 -14 10 -14 10.500 -4Q0 -8 -10.500 -4Z", 0, 0, shirt, 1.2);
    curve(g, "M-2 -5Q10 -7 15 -2Q8 -2 0 -3Z", 0, 0, shirt, 1.2);
  } else if (cut === 3) {
    for (let i = 0; i < 6; i++) (oval(g, -8.5 + i * 3.4, -8 - Math.sin((i / 5) * Math.PI) * 3, 3.4), done(g, hair, 1));
  } else {
    /* a bald head and a beard */
    curve(g, "M-10 2C-11 13 11 13 10 2C6 6 3 4 0 4C-3 4 -6 6 -10 2Z", 0, 0, hair, 1.2);
  }
  /* eyes follow the bar */
  const look = [-out * 1.1, out ? 0.6 : 1],
    blink = (t * 0.27 + who * 0.31) % 1 > 0.965;
  for (const s of [-1, 1]) {
    if (feel === "glad" || feel === "drink") curve(g, "M-2 1Q0 -2 2 1", s * 4, -1, null, 1.3);
    else if (blink) line(g, [s * 4 - 2, -1, s * 4 + 2, -1], C.ink, 1.2);
    else {
      oval(g, s * 4, -1, 2.3, feel === "shock" ? 3.2 : 2.6);
      done(g, "#fff", 0.8);
      oval(g, s * 4 + look[0] * 0.8, -1 + look[1] * 0.7, 1.3);
      done(g, C.ink, 0);
    }
  }
  if (feel === "glad") curve(g, "M-4 4Q0 10 4 4Z", 0, 0, "#7c1f36", 1);
  else if (feel === "shock") (oval(g, 0, 6, 2, 2.6), done(g, "#7c1f36", 1));
  else if (feel === "no") curve(g, "M-3 6.500Q0 4 3 6.500", 0, 0, null, 1.2);
  else if (feel === "wait") curve(g, "M-2.500 5.500Q0 7 2.500 5.500", 0, 0, null, 1.2);
  g.restore();
  /* the arm on the bar, or stretched out to take the glass */
  const sx = x - out * 9,
    sy = -y + 7,
    hx = q.x - out * 1 + (h.x - q.x) * reach + (out ? 0 : 9 * (1 - reach)),
    hy = -(q.y + (out ? 7 * (1 - reach) : -2) + (h.y - q.y) * reach);
  line(g, [sx + (out ? 0 : 9), sy, hx, hy], C.ink, 6.6);
  line(g, [sx + (out ? 0 : 9), sy, hx, hy], shirt, 4.4);
  oval(g, hx, hy, 3.6);
  done(g, skin, 1.1);
};
/** What they will want after this one, in a bubble next to the head: whoever plans ahead has to see it. */
export const later = (g: G, q: Guest, kinds: number[]) => {
  const out = q.side === "l" ? -1 : q.side === "r" ? 1 : 0,
    n = Math.min(kinds.length, 3),
    x = q.x + out * 17 + (out ? 0 : 22),
    y = -q.y - (out ? 37 : 30);
  for (const [dx, dy, r] of out ? [[0, 12, 1.5]] : [[-11, 3, 1.5]]) {
    oval(g, x + dx, y + dy, r);
    done(g, "#fff", 0.9);
  }
  box(g, x - 8, y - 9, 16 + (n - 1) * 13, 18, 8);
  done(g, "#fff", 1.2);
  kinds.slice(0, n).forEach((k, i) => drink(g, k, x + i * 13, y + 4.5, 0, 1, 4.6));
};
/** The beer mat in front of a guest, with what should stand on it. */
export const mat = (g: G, q: Guest, k: number, t: number, waits = -1) => {
  const h = handOf(q),
    r = 13.5;
  oval(g, h.x, -h.y, r);
  done(g, "rgba(255,246,223,.94)", 1.1);
  g.save();
  g.setLineDash([3, 2.4]);
  g.lineDashOffset = -t * 5;
  oval(g, h.x, -h.y, r - 2);
  g.strokeStyle = "#e2483d";
  g.lineWidth = 1.1;
  g.stroke();
  g.restore();
  if (waits >= 0) {
    g.beginPath();
    g.arc(h.x, -h.y, r + 0.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * waits);
    g.strokeStyle = C.ink;
    g.lineWidth = 4.2;
    g.lineCap = "round";
    g.stroke();
    g.strokeStyle = waits > 0.5 ? "#7ed957" : waits > 0.25 ? C.gold : Math.sin(t * 8) > 0 ? "#ff6a55" : "#ffb0a5";
    g.lineWidth = 2.6;
    g.stroke();
  }
  if (k) ghost(g, k, h.x, -h.y + 5, 0.8, 7);
};

/* ---------- the cat ---------- */
export const cat = (g: G, x: number, y: number, t: number, awake = 0) => {
  g.save();
  g.translate(x, -y);
  const b = Math.sin(t * 2) * 0.4;
  oval(g, 0, 1, CAT + 1.4, CAT * 0.9 + 1.4);
  done(g, "rgba(35,18,59,.2)", 0);
  /* curled up */
  oval(g, 0, 0, CAT + b * 0.6, CAT * 0.86 + b * 0.5);
  done(g, "#f08a3c", 1.3);
  for (const a of [-0.5, 0, 0.5])
    line(g, [Math.sin(a) * 6 + 2, -CAT * 0.8 + Math.abs(a) * 3, Math.sin(a) * 4 + 2, -CAT * 0.36], "#c4601c", 1.5);
  curve(g, "M9 3C10 9 -2 12 -9 7", 0, 0, null, 4.8);
  curve(g, "M9 3C10 9 -2 12 -9 7", 0, 0, null, 2.8, "#f7b06a");
  g.translate(-4, 1 - awake * 2);
  curve(g, "M-6 -3L-6.500 -9L-1.500 -6ZM6 -3L6.500 -9L1.500 -6Z", 0, 0, "#f08a3c", 1.1);
  oval(g, 0, 0, 6.6, 5.6);
  done(g, "#f7a050", 1.2);
  if (awake > 0.1) {
    for (const s of [-1, 1]) {
      oval(g, s * 2.6, -0.6, 1.7, 1.9);
      done(g, "#d9f06a", 0.7);
      oval(g, s * 2.6, -0.6, 0.6, 1.5);
      done(g, C.ink, 0);
    }
    curve(g, "M-3 -4L-0.800 -2.800M3 -4L0.800 -2.800", 0, 0, null, 1);
  } else for (const s of [-1, 1]) curve(g, "M-1.600 0Q0 1.500 1.600 0", s * 2.7, -0.4, null, 1);
  curve(g, "M-0.900 1.400H0.900L0 2.400Z", 0, 0, "#ff8fa8", 0.6);
  g.restore();
  if (!awake)
    for (let i = 0; i < 2; i++) {
      const q = (t * 0.4 + i / 2) % 1;
      g.globalAlpha = 1 - q;
      g.font = `800 ${5 + q * 4}px 'Baloo 2'`;
      g.textAlign = "center";
      g.fillStyle = "#fff";
      g.fillText("z", x + 5 + q * 7, -y - 8 - q * 12);
      g.globalAlpha = 1;
    }
};

/* ---------- the bar and the room ---------- */
const path = (g: G, b: Bar, dy = 0) =>
  poly(
    g,
    b.shape.flatMap(([x, y]) => [x, -y + dy]),
  );
/** Drawn once per bar, on its own canvas. */
export const room = (g: G, b: Bar) => {
  const xs = b.shape.map((p) => p[0]),
    ys = b.shape.map((p) => p[1]),
    W = Math.max(...xs),
    H = Math.max(...ys);
  /* the floor */
  g.fillStyle = "#3b2352";
  g.fillRect(-900, -900, 2000, 2000);
  for (let i = -16; i < 24; i++)
    for (let j = -8; j < 26; j++)
      if ((i + j) % 2 === 0) {
        g.fillStyle = "#452a60";
        g.fillRect(i * 26, 60 - j * 26, 26, 26);
      }
  /* the wall behind, with shelves */
  g.fillStyle = "#6a2f4a";
  g.fillRect(-900, -H - 900, 2000, 900 - 16);
  g.fillStyle = "#8a3f58";
  g.fillRect(-900, -H - 24, 2000, 8);
  line(g, [-900, -H - 16, 1100, -H - 16], C.ink, 1.4);
  for (const row of [0, 1, 2]) {
    const y = -H - 52 - row * 34;
    box(g, -500, y, 1100, 4, 1);
    done(g, C.woodD, 1.2);
    for (let i = 0; i < 92; i++) {
      const x = W / 2 - 520 + i * 11.4 + spot(i, row) * 3,
        h = 12 + spot(i, row + 5) * 9;
      box(g, x, y - h, 7, h, 1.5);
      done(g, ["#7fc4f0", "#ffcf3a", "#e2483d", "#4fae57", "#ff9fc8", "#b89af0"][Math.floor(spot(i, row + 9) * 6)], 1);
      box(g, x + 2, y - h - 5, 3, 5.4, 0.5);
      done(g, "#fff3d8", 0.9);
    }
  }
  /* lamps over the bar throw a warm light on the floor */
  const q = g.createRadialGradient(W / 2, -H / 2, 20, W / 2, -H / 2, H * 0.95);
  q.addColorStop(0, "rgba(255,196,110,.34)");
  q.addColorStop(1, "rgba(255,196,110,0)");
  g.fillStyle = q;
  g.fillRect(-500, -H - 400, 1200, H + 900);
  /* the bar: its front, then its top */
  path(g, b, 13);
  done(g, C.woodD, 1.6);
  path(g, b, 0);
  done(g, C.wood, 1.6);
  g.save();
  path(g, b, 0);
  g.clip();
  for (let i = 0; i < 40; i++) {
    const x = -10 + i * 9 + spot(i, 1) * 4;
    curve(
      g,
      `M${x} 20C${x + spot(i, 2) * 8 - 4} ${-H * 0.3} ${x + spot(i, 3) * 8 - 4} ${-H * 0.7} ${x} ${-H - 20}`,
      0,
      0,
      null,
      0.9,
      i % 3 ? "#b46c2f" : "#d38a49",
    );
  }
  const s = g.createLinearGradient(0, 0, W, -H);
  s.addColorStop(0.2, "rgba(255,255,255,0)");
  s.addColorStop(0.42, "rgba(255,240,210,.26)");
  s.addColorStop(0.5, "rgba(255,240,210,.05)");
  s.addColorStop(0.6, "rgba(255,240,210,.2)");
  s.addColorStop(0.75, "rgba(255,255,255,0)");
  g.fillStyle = s;
  g.fillRect(-40, -H - 20, W + 80, H + 40);
  for (const c of b.cloth ?? []) {
    /* the cloth is checked, with a fold */
    g.save();
    oval(g, c.x, -c.y, c.rx, c.ry);
    g.clip();
    g.fillStyle = "#fff6ea";
    g.fillRect(c.x - c.rx, -c.y - c.ry, c.rx * 2, c.ry * 2);
    g.fillStyle = "rgba(226,72,61,.42)";
    for (let i = -8; i < 9; i++) {
      if (i % 2) continue;
      g.fillRect(c.x + i * 5, -c.y - c.ry, 5, c.ry * 2);
      g.fillRect(c.x - c.rx, -c.y + i * 5, c.rx * 2, 5);
    }
    g.restore();
    oval(g, c.x, -c.y, c.rx, c.ry);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.3;
    g.stroke();
  }
  for (const w of b.wet ?? []) {
    oval(g, w.x, -w.y, w.rx, w.ry);
    done(g, "rgba(120,205,255,.5)", 0);
    g.strokeStyle = "rgba(225,248,255,.9)";
    g.lineWidth = 1.2;
    g.stroke();
    for (let i = 0; i < 5; i++) {
      const a = spot(i, 4) * 6.3,
        r = 0.25 + spot(i, 5) * 0.5;
      curve(
        g,
        "M-5 0Q0 -2.500 5 0",
        w.x + Math.cos(a) * w.rx * r,
        -w.y + Math.sin(a) * w.ry * r,
        null,
        1.2,
        "rgba(255,255,255,.85)",
      );
    }
  }
  g.restore();
  for (const h of b.holes ?? []) {
    oval(g, h.x, -h.y, h.rx + 1.6, h.ry + 1.6);
    done(g, C.brass, 1.2);
    oval(g, h.x, -h.y, h.rx, h.ry);
    done(g, "#1a0d2b", 1.2);
    for (let i = 0; i < 4; i++)
      line(
        g,
        [
          h.x - h.rx * 0.45,
          -h.y - h.ry * 0.5 + i * h.ry * 0.34,
          h.x + h.rx * 0.45,
          -h.y - h.ry * 0.5 + i * h.ry * 0.34,
        ],
        `rgba(196,122,58,${0.75 - i * 0.17})`,
        2,
      );
  }
  /* the rails, and stripes where there is none */
  b.shape.forEach(([x, y], i) => {
    const [u, v] = b.shape[(i + 1) % b.shape.length];
    if (b.open.includes(i)) {
      const n = Math.round(Math.hypot(u - x, v - y) / 8);
      for (let k = 0; k < n; k++)
        line(
          g,
          [
            x + ((u - x) * (k + 0.2)) / n,
            -y - ((v - y) * (k + 0.2)) / n,
            x + ((u - x) * (k + 0.62)) / n,
            -y - ((v - y) * (k + 0.62)) / n,
          ],
          "#ff6a55",
          2,
        );
      return;
    }
    line(g, [x, -y, u, -v], C.ink, 5);
    line(g, [x, -y, u, -v], C.brass, 3);
    line(g, [x, -y - 0.6, u, -v - 0.6], C.brassL, 0.9);
  });
  b.shape.forEach(([x, y]) => (oval(g, x, -y, 3), done(g, C.brass, 1.1)));
};
export const pin = (g: G, x: number, y: number, r: number, i: number, hit = 0) => {
  g.save();
  g.translate(x + Math.sin(hit * 40) * hit * 2, -y);
  curve(
    g,
    `M${-r} 0A${r} ${r * 0.9} 0 0 0 ${r} 0L${r * 0.8} ${-r * 1.5}H${-r * 0.8}Z`,
    0,
    0,
    i % 2 ? "#5a5f78" : "#f4f1ff",
    1.2,
  );
  oval(g, 0, -r * 1.5, r * 0.8, r * 0.62);
  done(g, "#c6ccdf", 1.2);
  for (const [a, b] of [
    [-0.3, 0],
    [0.3, 0],
    [0, -0.22],
    [0, 0.22],
  ])
    (oval(g, a * r, -r * 1.5 + b * r, 0.7), done(g, C.ink, 0));
  g.restore();
};
