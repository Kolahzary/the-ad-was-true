// The people, the furnace, houses, trees, mine and gate, drawn in code. y goes down; everything stands with its feet at (x, y).
// The big letters and the pointing hand started as copies of the ones in Save the king.
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const C = {
  ink: "#1b1438",
  gold: "#ffc928",
  goldD: "#d98a0b",
  cream: "#fff6df",
  snow: "#f4f8ff",
  snowD: "#c5d6f2",
  ice: "#bfeaff",
  wood: "#a86a3a",
  woodD: "#74431f",
  woodL: "#d79a5b",
  iron: "#565070",
  ironD: "#373150",
  ironL: "#8780a6",
  brass: "#e0a63a",
  fire: "#ff7a1c",
  skin: "#ffd9b0",
};
/** What the drawing needs to know: where to draw, and the time for flickering and breathing. */
export const pen = { g: null as unknown as CanvasRenderingContext2D, time: 0 };
/** The same noise for the same place, so nothing jumps around. */
export const spot = (x: number, y: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
export const rr = (x: number, y: number, w: number, h: number, r: number, c = pen.g) => {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
};
export const poly = (p: number[][], c = pen.g) => {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
export const paint = (fill: string, w = 1.8) => {
  const g = pen.g;
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.lineJoin = "round";
  g.stroke();
};
export const oval = (x: number, y: number, a: number, b: number, c: string, line = 0) => {
  const g = pen.g;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, TAU);
  if (line) paint(c, line);
  else {
    g.fillStyle = c;
    g.fill();
  }
};
export const at = (x: number, y: number, k: number, f: () => void) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineCap = "round";
  f();
  g.restore();
};
/** A line with a dark edge: arms, poles, pipes. */
const limb = (p: number[][], w: number, c: string) => {
  const g = pen.g;
  g.lineJoin = "round";
  for (const [t, col] of [
    [w + 3, C.ink],
    [w, c],
  ] as [number, string][]) {
    g.strokeStyle = col;
    g.lineWidth = t;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
};
/** Big letters with a thick outline, so they read on anything. */
export const figure = (
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  align: CanvasTextAlign = "center",
) => {
  const g = pen.g;
  g.font = `400 ${size}px "Luckiest Guy","Arial Black",sans-serif`;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = size * 0.28;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
};
/** Tongues of fire with their feet at (x, y): all the red first, so the bright middles stay visible. */
export const flames = (all: { x: number; y: number; h: number; seed: number }[]) => {
  const g = pen.g;
  for (const [c, k] of [
    ["#d92b1c", 1],
    ["#ff7a1c", 0.76],
    ["#ffd23c", 0.46],
  ] as [string, number][])
    for (const { x, y, h, seed } of all) {
      const t = pen.time * 6 + seed * 7,
        w = h * 0.36 * k,
        hh = h * k * (1 + Math.sin(t) * 0.1),
        lean = Math.sin(t * 0.8) * h * 0.1;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - w, y);
      g.bezierCurveTo(x - w * 1.4, y - hh * 0.45, x - w * 0.2 + lean, y - hh * 0.6, x + lean * 1.3, y - hh);
      g.bezierCurveTo(x + w * 0.3 + lean, y - hh * 0.6, x + w * 1.5, y - hh * 0.4, x + w, y);
      g.closePath();
      g.fill();
    }
};
export const log = (x: number, y: number, len: number, r: number, turn = 0) =>
  at(x, y, 1, () => {
    pen.g.rotate(turn);
    rr(-len / 2, -r, len, r * 2, r);
    paint(C.wood, 1.6);
    oval(len / 2 - r * 0.8, 0, r * 0.75, r * 0.9, C.woodL, 1.3);
  });
export const lump = (x: number, y: number, r: number) => {
  poly([
    [x - r, y + r * 0.6],
    [x - r * 0.8, y - r * 0.5],
    [x, y - r],
    [x + r * 0.9, y - r * 0.4],
    [x + r, y + r * 0.6],
  ]);
  paint("#2b2740", 1.4);
  poly([
    [x - r * 0.5, y - r * 0.4],
    [x, y - r * 0.75],
    [x + r * 0.3, y - r * 0.3],
  ]);
  pen.g.fillStyle = "#6d679a";
  pen.g.fill();
};
/** Snow lying on an edge from (x1, y1) to (x2, y2), `h` thick. */
const cap = (pts: number[][], h: number) => {
  if (h < 0.4) return;
  const g = pen.g;
  g.save();
  g.lineJoin = "round";
  g.lineCap = "round";
  for (const [w, c, dy] of [
    [h + 3, C.ink, 0],
    [h, C.snow, 0],
  ] as [number, string, number][]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - h * 0.3 + dy) : g.moveTo(x, y - h * 0.3 + dy)));
    g.stroke();
  }
  g.restore();
};

/* ---------- people: wrapped up, with a bobble hat ---------- */
export const COATS = [
  ["#e2483d", "#ffc928"],
  ["#2f9e6e", "#ff8fa8"],
  ["#e08a1e", "#3f7be0"],
  ["#8a55d6", "#8fe06a"],
  ["#2f7fe0", "#ff7a4d"],
  ["#c94a8c", "#7be0e0"],
  ["#7a8a2e", "#ffd6f0"],
  ["#3aa7a0", "#e2483d"],
  ["#a85a34", "#bfeaff"],
  ["#5b61d6", "#ffc928"],
  ["#d65b5b", "#d7f08a"],
  ["#4b8f3a", "#ffb35c"],
  ["#b0552e", "#fff0a3"],
];
export interface Look {
  coat?: number;
  face?: number;
  walk?: boolean;
  warm?: number;
  load?: "wood" | "coal" | null;
  tool?: "wood" | "coal" | null;
  swing?: number;
  ice?: number;
  cheer?: boolean;
  carry?: boolean;
  lamp?: boolean;
  warmHands?: boolean;
  seed?: number;
}
const mixc = (a: string, b: string, k: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16),
    f = (i: number) =>
      Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)
        .toString(16)
        .padStart(2, "0");
  return "#" + f(1) + f(3) + f(5);
};
export const person = (
  x: number,
  y: number,
  k: number,
  {
    coat = 0,
    face = 1,
    walk = false,
    warm = 1,
    load = null,
    tool = null,
    swing = 0,
    ice = 0,
    cheer = false,
    carry = false,
    lamp = false,
    warmHands = false,
    seed = 0,
  }: Look,
) => {
  const shiver = !ice && warm < 0.45 ? Math.sin(pen.time * 60 + seed) * (0.9 - warm) : 0,
    blue = ice ? 0.7 : clamp(0.75 - warm * 1.3, 0, 0.6);
  at(x + shiver, y, k, () => {
    const g = pen.g,
      t = pen.time * 11 + seed,
      st = walk ? Math.sin(t) : 0,
      [c1, c2] = COATS[coat % COATS.length],
      main = mixc(c1, "#8fc4f0", blue),
      hat = mixc(c2, "#cfe9ff", blue),
      skin = mixc(C.skin, "#8fbdf5", blue);
    g.scale(face, 1);
    oval(0, 0, 9, 3.2, "rgba(20,25,70,.25)");
    for (const s of [-1, 1]) {
      rr(s * 3.6 - 3 + st * s * 2.4, -5 - Math.max(0, st * s) * 2, 6, 6, 2.4);
      paint("#4a3550", 1.5);
    }
    g.translate(0, cheer ? -Math.abs(Math.sin(t * 0.7)) * 6 : -Math.abs(st) * 1.3);
    const lean = carry ? 0.12 : walk ? 0.05 : 0;
    g.rotate(lean);
    /* the arm behind, the coat, then the head */
    const up = cheer ? -26 - Math.sin(t) * 2 : load || carry ? -20 : warmHands ? -13 : -8;
    limb(
      [
        [-6, -15],
        [-9.5, cheer ? -22 : -10 + st * 2],
      ],
      3.4,
      main,
    );
    g.beginPath();
    g.moveTo(-6, -18);
    g.quadraticCurveTo(-10, -9, -9, -3);
    g.quadraticCurveTo(0, -0.5, 9, -3);
    g.quadraticCurveTo(10, -9, 6, -18);
    g.closePath();
    paint(main);
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-8, -4.6);
    g.quadraticCurveTo(0, -2.2, 8, -4.6);
    g.stroke();
    oval(0.8, -23.5, 7.6, 7.2, skin, 1.8);
    if (blue > 0.25) oval(6.2, -21.8, 1.8, 1.4, "#6fa3ee");
    else oval(5.6, -21.4, 1.9, 1.3, "#ff9d86");
    /* face: eyes to the front */
    g.fillStyle = C.ink;
    if (ice) {
      g.fillRect(1.2, -24.6, 2.6, 1.4);
      g.fillRect(5.2, -24.6, 2.2, 1.4);
    } else if (cheer) {
      g.strokeStyle = C.ink;
      g.lineWidth = 1.4;
      for (const q of [2, 6]) {
        g.beginPath();
        g.arc(q, -23.5, 1.4, Math.PI, 0);
        g.stroke();
      }
    } else if ((pen.time + seed) % 3.7 < 0.13) {
      g.fillRect(1.2, -24.4, 2.4, 1);
      g.fillRect(5, -24.4, 2.2, 1);
    } else
      for (const q of [2.4, 6.2]) {
        g.beginPath();
        g.ellipse(q, -24, 1.15, 1.7, 0, 0, TAU);
        g.fill();
      }
    g.strokeStyle = C.ink;
    g.lineWidth = 1.2;
    g.beginPath();
    if (ice || warm < 0.35) {
      g.moveTo(2.4, -19.6);
      g.lineTo(3.8, -20.4);
      g.lineTo(5, -19.6);
      g.lineTo(6.2, -20.4);
    } else g.arc(4.2, -20.8, 1.7, 0.2, Math.PI - 0.2);
    g.stroke();
    /* scarf, hat */
    rr(-6.6, -18.6, 13.6, 4.4, 2.2);
    paint(hat, 1.5);
    g.beginPath();
    g.moveTo(-7.4, -26);
    g.quadraticCurveTo(-7, -34.5, 0.6, -34.5);
    g.quadraticCurveTo(8.4, -34.5, 8.6, -26);
    g.closePath();
    paint(main);
    rr(-8, -28, 17.4, 4, 2);
    paint(hat, 1.5);
    oval(0.4, -35.6, 2.9, 2.9, C.snow, 1.4);
    if (load === "wood") {
      log(-1, -20 - 9, 21, 3.4, -0.12);
      log(-1, -20 - 14.6, 19, 3.2, -0.05);
    } else if (load === "coal") {
      g.beginPath();
      g.moveTo(-14, -13);
      g.quadraticCurveTo(-18, -27, -8, -27);
      g.quadraticCurveTo(-1, -26, -3, -13);
      g.closePath();
      paint("#7d6a56");
      lump(-9.5, -27, 3.4);
      lump(-5.5, -26.4, 2.8);
    }
    if (tool)
      at(7, -13, 1, () => {
        g.rotate(0.9 - swing * 1.9);
        limb(
          [
            [0, 2],
            [0, -14],
          ],
          1.8,
          C.woodL,
        );
        if (tool === "wood") {
          poly([
            [-1, -17],
            [7, -18.5],
            [7.5, -10.5],
            [-1, -12],
          ]);
          paint("#dfe8f5", 1.4);
        } else {
          g.strokeStyle = C.ink;
          g.lineWidth = 4.6;
          g.beginPath();
          g.arc(0, -8, 8, -2.5, -0.64);
          g.stroke();
          g.strokeStyle = "#dfe8f5";
          g.lineWidth = 2;
          g.stroke();
        }
      });
    limb(
      [
        [6, -15],
        [warmHands ? 12 : cheer ? 10.5 : 10, up],
      ],
      3.4,
      main,
    );
    oval(warmHands ? 12.4 : cheer ? 10.8 : 10.3, up, 2.3, 2.3, hat, 1.3);
    if (lamp && !tool) {
      g.strokeStyle = C.ink;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(10.3, up + 1);
      g.lineTo(10.3, up + 4);
      g.stroke();
      rr(7.4, up + 4, 6, 7, 1.6);
      paint("#ffe27a", 1.4);
    }
  });
  if (ice)
    at(x, y, k, () => {
      const g = pen.g;
      poly([
        [-13, 1],
        [-15, -14],
        [-11, -33],
        [-3, -41],
        [8, -39],
        [14, -27],
        [15, -8],
        [12, 2],
      ]);
      g.lineJoin = "round";
      g.strokeStyle = C.ink;
      g.lineWidth = 4.4;
      g.stroke();
      g.fillStyle = "rgba(176,230,255,.62)";
      g.fill();
      g.strokeStyle = "#f4fcff";
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = "rgba(255,255,255,.4)";
      g.beginPath();
      g.moveTo(8, -39);
      g.lineTo(14, -27);
      g.lineTo(15, -8);
      g.lineTo(8, -12);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(255,255,255,.95)";
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-9, -11);
      g.lineTo(-6, -27);
      g.moveTo(-3, -31);
      g.lineTo(0, -35);
      g.moveTo(9, -8);
      g.lineTo(10, -17);
      g.stroke();
      if (ice > 1) {
        g.beginPath();
        g.moveTo(-13, -33);
        g.quadraticCurveTo(-10, -47, 1, -47);
        g.quadraticCurveTo(13, -46, 14, -31);
        g.quadraticCurveTo(8, -35, 4, -32);
        g.quadraticCurveTo(-3, -37, -13, -33);
        g.closePath();
        paint(C.snow, 1.8);
        g.beginPath();
        g.moveTo(-22, 4);
        g.quadraticCurveTo(-18, -9, -8, -8);
        g.quadraticCurveTo(1, -14, 9, -8);
        g.quadraticCurveTo(19, -9, 22, 4);
        g.closePath();
        paint(C.snow, 1.8);
      }
    });
};

/* ---------- the furnace, the reason anyone is alive ---------- */
export const furnace = (x: number, y: number, k: number, heat: number, level: number, snow: number) =>
  at(x, y, k, () => {
    const g = pen.g,
      glow = clamp(heat / 60, 0, 1),
      roar = heat > 5 ? Math.sin(pen.time * 17) * 0.5 * glow : 0;
    oval(0, 2, 45, 17, "rgba(20,20,60,.35)");
    g.beginPath();
    g.ellipse(0, -1, 41, 15, 0, 0, TAU);
    paint("#7f7899", 2);
    g.beginPath();
    g.ellipse(0, -5, 38, 13, 0, 0, TAU);
    paint("#a49dbd", 2);
    /* side tanks come with the upgrades */
    for (const s of level > 1 ? [-1, 1] : level ? [1] : []) {
      limb(
        [
          [s * 20, -46],
          [s * 33, -46],
          [s * 33, -30],
        ],
        5,
        C.brass,
      );
      rr(s * 33 - 9, -38, 18, 33, 7);
      paint("#c2543a", 2);
      g.fillStyle = "rgba(255,255,255,.25)";
      g.fillRect(s * 33 - 5, -34, 3, 24);
      for (const q of [-31, -13]) {
        g.fillStyle = C.brass;
        g.fillRect(s * 33 - 8, q, 16, 3);
      }
    }
    rr(-7.5, -104, 15, 36, 2);
    paint(C.iron, 2);
    g.fillStyle = C.ironL;
    g.fillRect(-4.5, -100, 3, 30);
    rr(-10.5, -107, 21, 7, 2.5);
    paint(C.ironD, 2);
    rr(-9.5, -84, 19, 5, 2);
    paint(C.brass, 1.6);
    if (heat > 74) flames([{ x: 0, y: -105, h: 14 + (heat - 74) * 0.5, seed: 3 }]);
    g.beginPath();
    g.moveTo(-25, -7);
    g.lineTo(-25, -55);
    g.quadraticCurveTo(-23, -74, 0, -76);
    g.quadraticCurveTo(23, -74, 25, -55);
    g.lineTo(25, -7);
    g.quadraticCurveTo(0, 3, -25, -7);
    g.closePath();
    paint(mixc(C.iron, "#b8573a", glow * 0.45), 2.4);
    g.save();
    g.clip();
    g.fillStyle = "rgba(255,255,255,.17)";
    g.fillRect(-20, -80, 7, 80);
    g.fillStyle = "rgba(20,10,40,.28)";
    g.fillRect(14, -80, 14, 90);
    g.restore();
    for (const q of [-57, -10]) {
      g.beginPath();
      g.moveTo(-26, q);
      g.quadraticCurveTo(0, q + 7, 26, q);
      g.lineTo(26, q + 5);
      g.quadraticCurveTo(0, q + 12, -26, q + 5);
      g.closePath();
      paint(C.brass, 1.8);
    }
    /* the door with the fire behind it, and a round window above */
    g.beginPath();
    g.moveTo(-15, -9);
    g.lineTo(-15, -30);
    g.arc(0, -30, 15, Math.PI, 0);
    g.lineTo(15, -9);
    g.quadraticCurveTo(0, -4, -15, -9);
    g.closePath();
    paint(C.ironD, 2);
    g.beginPath();
    g.moveTo(-11, -11);
    g.lineTo(-11, -29);
    g.arc(0, -29, 11, Math.PI, 0);
    g.lineTo(11, -11);
    g.quadraticCurveTo(0, -7.5, -11, -11);
    g.closePath();
    g.fillStyle = heat > 0 ? mixc("#5a1c1c", "#ff9a2e", glow) : "#1d1530";
    g.fill();
    if (heat > 0) {
      g.save();
      g.clip();
      flames([-7, 0, 7].map((q, i) => ({ x: q, y: -8, h: 10 + glow * 24 + (i === 1 ? 5 : 0) + roar, seed: i })));
      g.restore();
    } else {
      oval(-3, -11, 5, 2, "#4a4060");
      oval(4, -10.5, 4, 1.8, "#393052");
    }
    g.strokeStyle = C.ink;
    g.lineWidth = 2.2;
    g.beginPath();
    for (const q of [-5.5, 0, 5.5]) {
      g.moveTo(q, -39);
      g.lineTo(q, -8);
    }
    g.stroke();
    oval(0, -63.5, 5.5, 5, heat > 0 ? mixc("#8a2c1c", "#ffe27a", glow) : "#1d1530", 1.8);
    const s = snow * (1 - glow * 0.75) * 7;
    if (s > 0.8)
      cap(
        [
          [-19, -69],
          [-9, -74.5],
        ],
        s,
      );
    if (s > 0.8)
      cap(
        [
          [11, -74],
          [19, -69],
        ],
        s,
      );
  });
/** Wood on the left, coal on the right, as much as there is. */
export const piles = (x: number, y: number, k: number, wood: number, coal: number) => {
  const n = Math.min(15, Math.ceil(wood * 0.75));
  let i = 0;
  for (let row = 0; row < 5 && i < n; row++)
    for (let q = 0; q < 5 - row && i < n; q++, i++)
      log(x + (-52 - q * 7.5 - row * 3.7 + 14) * k, y + (10 - row * 6) * k, 17 * k, 3.5 * k, -0.5);
  const m = Math.min(12, Math.ceil(coal));
  i = 0;
  for (let row = 0; row < 4 && i < m; row++)
    for (let q = 0; q < 5 - row && i < m; q++, i++)
      lump(x + (36 + q * 7.4 + row * 3.7) * k, y + (11 - row * 5) * k, 4.8 * k);
};

/* ---------- buildings ---------- */
/** A log cabin. Every person inside lights a window. */
export const house = (x: number, y: number, k: number, inside: number, snow: number, warm: boolean, roof = "#c2543a") =>
  at(x, y, k, () => {
    const g = pen.g,
      lit = warm ? "#ffe07a" : "#ffb84d",
      dark = "#33405e";
    oval(0, 1, 34, 9, "rgba(20,25,70,.28)");
    rr(13, -58, 9, 20, 1.5);
    paint("#8d7f96", 1.8);
    cap(
      [
        [14, -58],
        [21, -58],
      ],
      1 + snow * 4,
    );
    rr(-26, -30, 52, 31, 2);
    paint(C.wood, 2);
    g.strokeStyle = C.woodD;
    g.lineWidth = 1.5;
    g.beginPath();
    for (let q = -23; q < 0; q += 7) {
      g.moveTo(-25, q);
      g.lineTo(25, q);
    }
    g.stroke();
    for (const s of [-1, 1]) for (let q = -26.5; q < 0; q += 7) oval(s * 26, q, 2.8, 3, C.woodL, 1.3);
    rr(-6, -20, 12, 21, 2);
    paint(C.woodD, 1.7);
    rr(-3.4, -17, 6.8, 6.5, 1.4);
    paint(inside > 2 ? lit : dark, 1.3);
    [-16, 16].forEach((q, i) => {
      rr(q - 5.5, -20, 11, 10, 1.5);
      paint(inside > i ? lit : dark, 1.7);
      g.strokeStyle = C.ink;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(q, -20);
      g.lineTo(q, -10);
      g.moveTo(q - 5, -15);
      g.lineTo(q + 5, -15);
      g.stroke();
      if (inside > i) {
        g.fillStyle = "rgba(60,30,40,.55)";
        g.beginPath();
        g.arc(q + 1, -11.6, 2.4, Math.PI, 0);
        g.fill();
      }
    });
    poly([
      [-34, -26],
      [0, -55],
      [34, -26],
      [29, -23],
      [0, -47],
      [-29, -23],
    ]);
    paint(C.woodD, 2);
    poly([
      [-27, -29],
      [0, -52],
      [27, -29],
    ]);
    paint(roof, 2);
    cap(
      [
        [-33, -27.5],
        [0, -55.5],
        [33, -27.5],
      ],
      4 + snow * 8,
    );
    if (snow > 0.3) {
      oval(-28, 1, 9 * snow, 5 * snow, C.snow);
      oval(29, 1.5, 8 * snow, 4.5 * snow, C.snow);
    }
  });
export const stove = (x: number, y: number, k: number, snow: number) =>
  at(x, y, k, () => {
    const g = pen.g;
    oval(0, 1, 14, 5, "rgba(20,25,70,.3)");
    for (const s of [-1, 1])
      limb(
        [
          [s * 6, -4],
          [s * 8, 0],
        ],
        2.4,
        C.ironD,
      );
    rr(-3, -43, 6, 20, 1.5);
    paint(C.iron, 1.7);
    rr(-5, -46, 10, 4.5, 1.6);
    paint(C.ironD, 1.6);
    g.beginPath();
    g.moveTo(-9, -25);
    g.quadraticCurveTo(-14, -13, -8, -3);
    g.lineTo(8, -3);
    g.quadraticCurveTo(14, -13, 9, -25);
    g.closePath();
    paint("#8a4a50", 2);
    rr(-6, -17, 12, 10, 3);
    paint("#ff9a2e", 1.6);
    g.save();
    g.clip();
    flames([-3, 3].map((q, i) => ({ x: q, y: -7, h: 10, seed: i + 5 })));
    g.restore();
    rr(-10, -27, 20, 4, 2);
    paint(C.brass, 1.5);
    cap(
      [
        [-8, -27],
        [-5, -27],
      ],
      snow * 3,
    );
  });
/** A ring of stones out in the snow. burn 0: nothing in it, 1: three fresh logs. */
export const campfire = (x: number, y: number, k: number, burn: number, seed: number) =>
  at(x, y, k, () => {
    const stones = (from: number, to: number) => {
      for (let i = from; i < to; i++) {
        const a = (i / 9) * TAU - 0.2;
        oval(
          Math.cos(a) * 17,
          Math.sin(a) * 8.5,
          5 + spot(i, seed) * 1.4,
          4 + spot(i, seed + 1),
          i % 2 ? "#8f98b8" : "#a9b2cf",
          1.6,
        );
      }
    };
    oval(0, 1, 21, 10, "rgba(20,25,70,.3)");
    stones(5, 9);
    oval(0, 0, 13, 6, burn > 0 ? "#5a3a34" : "#5b6180");
    if (burn > 0) {
      log(-3, 0, 20, 3, 0.35);
      log(3, 0, 20, 3, -0.4);
      flames(
        [-6, 0, 6].map((q, i) => ({
          x: q,
          y: 2,
          h: (i === 1 ? 24 : 15) * (0.5 + 0.5 * Math.min(1, burn)),
          seed: seed + i,
        })),
      );
    }
    stones(0, 5);
  });
export const pine = (k: number, snow: number, seed: number) => {
  const g = pen.g;
  oval(0, 0, 17 * k, 5.5 * k, "rgba(20,25,70,.25)");
  rr(-3 * k, -9 * k, 6 * k, 10 * k, 1);
  paint(C.woodD, 1.7);
  const green = ["#2c7a66", "#2f8468", "#276e62"][Math.floor(seed * 3) % 3];
  for (const [y, w, h] of [
    [-6, 19, 24],
    [-20, 15.5, 22],
    [-34, 11.5, 21],
  ]) {
    const s = snow;
    g.beginPath();
    g.moveTo(-w * k, y * k);
    g.quadraticCurveTo(-w * 0.4 * k, (y - h * 0.4) * k, 0, (y - h) * k);
    g.quadraticCurveTo(w * 0.4 * k, (y - h * 0.4) * k, w * k, y * k);
    g.quadraticCurveTo(w * 0.5 * k, (y + 4) * k, 0, (y + 2) * k);
    g.quadraticCurveTo(-w * 0.5 * k, (y + 4) * k, -w * k, y * k);
    g.closePath();
    paint(green, 1.8);
    g.save();
    g.clip();
    g.fillStyle = C.snow;
    g.beginPath();
    g.moveTo(-w * k, (y - h * 0.05 + (1 - s) * -4) * k);
    g.quadraticCurveTo(-w * 0.3 * k, (y - h * (0.42 - s * 0.2)) * k, w * 0.25 * k, (y - h * (0.55 - s * 0.35)) * k);
    g.lineTo(w * 0.3 * k, (y - h * 1.1) * k);
    g.lineTo(-w * 1.1 * k, (y - h * 1.1) * k);
    g.closePath();
    g.fill();
    g.restore();
  }
};
export const stump = (x: number, y: number, k: number) =>
  at(x, y, k, () => {
    rr(-5, -7, 10, 8, 2);
    paint(C.woodD, 1.6);
    oval(0, -7, 5.2, 2.6, C.woodL, 1.5);
    oval(-7, 1, 4, 2, C.snow);
  });
export const mine = (x: number, y: number, k: number, snow: number) =>
  at(x, y, k, () => {
    const g = pen.g;
    oval(4, 4, 66, 13, "rgba(20,25,70,.25)");
    poly([
      [-60, 4],
      [-52, -26],
      [-34, -50],
      [-8, -66],
      [20, -62],
      [44, -40],
      [60, -20],
      [68, 5],
    ]);
    paint("#6d6788", 2.4);
    poly([
      [-34, -50],
      [-8, -66],
      [20, -62],
      [8, -44],
      [-14, -40],
    ]);
    g.fillStyle = "#928cab";
    g.fill();
    poly([
      [44, -40],
      [60, -20],
      [68, 5],
      [40, 4],
      [34, -18],
    ]);
    g.fillStyle = "#524c6e";
    g.fill();
    g.beginPath();
    g.moveTo(-22, 5);
    g.lineTo(-22, -22);
    g.quadraticCurveTo(0, -36, 22, -22);
    g.lineTo(22, 5);
    g.closePath();
    g.fillStyle = "#15102a";
    g.fill();
    for (const s of [-1, 1]) {
      rr(s * 22 - 4, -28, 8, 34, 2);
      paint(C.wood, 2);
    }
    rr(-31, -35, 62, 9, 2.5);
    paint(C.woodL, 2);
    oval(0, -21, 3.4, 4, "#ffe27a", 1.4);
    for (const [px, py] of [
      [-44, -8],
      [45, -8],
      [36, -28],
    ])
      lump(px, py, 6);
    cap(
      [
        [-51, -29],
        [-34, -50],
        [-8, -66],
        [20, -62],
        [43, -41],
      ],
      5 + snow * 8,
    );
    cap(
      [
        [-28, -36],
        [28, -36],
      ],
      2 + snow * 4,
    );
    /* rails and a cart */
    g.strokeStyle = "#4a4468";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-9, 4);
    g.lineTo(-15, 26);
    g.moveTo(9, 4);
    g.lineTo(7, 26);
    for (let i = 0; i < 4; i++) {
      g.moveTo(-12 - i * 1.6, 8 + i * 5.5);
      g.lineTo(11 - i, 8 + i * 5.5);
    }
    g.stroke();
  });
export const gate = (x: number, y: number, k: number, open: number, snow: number) =>
  at(x, y, k, () => {
    const g = pen.g;
    const stake = (q: number, dy: number, h: number) => {
      poly([
        [q - 4, dy],
        [q - 4, dy - h],
        [q, dy - h - 6],
        [q + 4, dy - h],
        [q + 4, dy],
      ]);
      paint(C.wood, 1.8);
      if (snow > 0.05)
        cap(
          [
            [q - 2, dy - h - 3],
            [q + 2, dy - h - 3],
          ],
          1 + snow * 3,
        );
    };
    for (let i = 0; i < 9; i++) stake(-24 - i * 8, -7 + (i % 2), 23 + spot(i, 3) * 5);
    g.save();
    g.translate(-18, 0);
    g.scale(1 - open * 0.8, 1);
    rr(0, -33, 34, 32, 2);
    paint(C.woodL, 1.9);
    g.strokeStyle = C.woodD;
    g.lineWidth = 1.8;
    g.beginPath();
    for (const q of [8, 17, 26]) {
      g.moveTo(q, -32);
      g.lineTo(q, -2);
    }
    g.moveTo(1, -5);
    g.lineTo(33, -29);
    g.stroke();
    g.restore();
    for (const s of [-1, 1]) {
      rr(s * 20 - 4, -46, 8, 48, 2);
      paint(C.woodD, 2);
    }
    rr(-30, -52, 60, 8, 3);
    paint(C.woodL, 2);
    cap(
      [
        [-27, -53],
        [27, -53],
      ],
      3 + snow * 5,
    );
    limb(
      [
        [24, -34],
        [30, -38],
      ],
      2.6,
      C.woodD,
    );
    flames([{ x: 31, y: -38, h: 13, seed: 8 }]);
  });

/* ---------- small signs, also used on the cards ---------- */
export const SIGN = {
  wood: (k = 1) =>
    at(0, 0, k, () => {
      log(1, 5, 26, 4.6, -0.12);
      log(-1, -5, 24, 4.4, -0.12);
    }),
  coal: (k = 1) =>
    at(0, 0, k, () => {
      lump(-7, 5, 7);
      lump(7, 6, 6.5);
      lump(0, -4, 7.5);
    }),
  house: (k = 1) => at(0, 14, k * 0.62, () => house(0, 0, 1, 3, 0.2, true)),
  stove: (k = 1) => at(0, 15, k * 0.8, () => stove(0, 0, 1, 0)),
  furnace: (k = 1) => at(0, 15, k * 0.36, () => furnace(0, 0, 1, 60, 1, 0)),
  up: (k = 1) =>
    at(0, 0, k, () => {
      poly([
        [0, -8],
        [8, 0],
        [3.5, 0],
        [3.5, 7],
        [-3.5, 7],
        [-3.5, 0],
        [-8, 0],
      ]);
      paint("#6fe04b", 1.8);
    }),
};
const HAND = new Path2D(
  "M24 6q7-3 9 5l5 20q6-4 9 2 6-4 9 3 6-2 8 5l3 14q2 13-11 17l-9 2q-9 1-15-7L18 49q-3-7 5-7l6 3L20 14q-1-6 4-8z",
);
/** The pointing hand from the ads, fingertip at (x, y). */
export const hand = (x: number, y: number, k: number, press: number) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(k * (1 - press * 0.1), k * (1 - press * 0.1));
  g.translate(-22, -5);
  g.fillStyle = "#fff";
  g.fill(HAND);
  g.strokeStyle = C.ink;
  g.lineWidth = 3.5;
  g.lineJoin = "round";
  g.stroke(HAND);
  g.restore();
};
