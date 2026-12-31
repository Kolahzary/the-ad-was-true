// Characters and things, drawn in code. Everyone stands with their feet at (x, y), y down.
// The hero, the goblin and the cat started as copies of the ones in Pull the pin.
import type { Thing } from "../../../vendor/actual-gameplay/sim/tower/level";

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const C = {
  ink: "#23123b",
  stone: "#e2c58f",
  stoneD: "#b98f56",
  stoneL: "#f7e4b6",
  gold: "#ffc928",
  goldD: "#d98a0b",
  goldL: "#fff0a3",
  red: "#ef3e4a",
  steel: "#dfe8f5",
  steelD: "#8fa2c4",
  sky: "#6fd0ff",
  good: "#7be04b",
  bad: "#ff6b5e",
  wood: "#a9713a",
  woodD: "#7a4a22",
};
/** What the drawing needs to know: where to draw, and the time for blinking and breathing. */
export const pen = { g: null as unknown as CanvasRenderingContext2D, time: 0 };
export type Mood = "" | "grin" | "scared" | "happy" | "ko";

export const rr = (x: number, y: number, w: number, h: number, r: number, c = pen.g) => {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};
export const poly = (p: number[][], c = pen.g) => {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
/** The same noise for the same place, so bricks do not move. */
export const spot = (x: number, y: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const paint = (fill: string, w = 2) => {
  const g = pen.g;
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.lineJoin = "round";
  g.stroke();
};
export const oval = (x: number, y: number, a: number, b: number, c: string, line = true) => {
  const g = pen.g;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, TAU);
  if (line) paint(c);
  else {
    g.fillStyle = c;
    g.fill();
  }
};
const at = (x: number, y: number, k: number, f: () => void) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineCap = "round";
  f();
  g.restore();
};

export const bricks = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  c.save();
  rr(x, y, w, h, 2, c);
  c.fillStyle = C.stone;
  c.fill();
  c.clip();
  for (let row = Math.floor(y / 14); row * 14 < y + h; row++)
    for (let col = Math.floor(x / 28) - 1; col * 28 < x + w + 28; col++) {
      const bx = col * 28 + (row % 2 ? 14 : 0),
        by = row * 14,
        v = spot(col, row);
      c.fillStyle = v < 0.25 ? "#d3b178" : v > 0.8 ? "#eed5a3" : C.stone;
      c.fillRect(bx + 0.7, by + 0.7, 26.6, 12.6);
      c.fillStyle = "rgba(255,255,255,.28)";
      c.fillRect(bx + 0.7, by + 0.7, 26.6, 2);
      c.fillStyle = "rgba(120,70,20,.22)";
      c.fillRect(bx + 0.7, by + 11.3, 26.6, 2);
    }
  c.restore();
  rr(x, y, w, h, 2, c);
  c.strokeStyle = C.ink;
  c.lineWidth = 2.5;
  c.lineJoin = "round";
  c.stroke();
};

/** A number over a head: thick outline, so it reads on anything. */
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
  /* +5 is +5 in every language, also where one reads from right to left */
  g.direction = "ltr";
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = size * 0.3;
  text = text.replace("\u200e", "");
  /* the font's ÷ looks like a + at this size, so draw a wide one */
  if (text[0] === "÷") {
    text = text.slice(1);
    const w = size * 0.6,
      my = y - size * 0.36,
      sx = x - w * 0.75;
    x += w * 0.6;
    for (const pad of [size * 0.15, 0]) {
      g.fillStyle = pad ? C.ink : fill;
      g.beginPath();
      g.rect(sx - w / 2 - pad, my - size * 0.075 - pad, w + pad * 2, size * 0.15 + pad * 2);
      for (const s of [-1, 1]) {
        const cy = my + s * size * 0.31;
        g.moveTo(sx + size * 0.11 + pad, cy);
        g.arc(sx, cy, size * 0.11 + pad, 0, TAU);
      }
      g.fill();
    }
  }
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
};

const eyes = (x: number, y: number, gap: number, mood: Mood, look = 0) => {
  const g = pen.g;
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    if (mood === "ko") {
      g.beginPath();
      g.moveTo(ex - 3, y - 3);
      g.lineTo(ex + 3, y + 3);
      g.moveTo(ex + 3, y - 3);
      g.lineTo(ex - 3, y + 3);
      g.stroke();
      continue;
    }
    if (mood === "happy") {
      g.beginPath();
      g.arc(ex, y + 1, 3.4, Math.PI, 0);
      g.stroke();
      continue;
    }
    oval(ex, y, 3.7, 4.5, "#fff", false);
    const shut = (pen.time + gap * 1.7) % 3.6 < 0.12;
    if (shut) {
      g.fillStyle = C.ink;
      g.fillRect(ex - 3.5, y - 0.8, 7, 1.8);
    } else
      oval(
        ex + look * 1.4,
        y + (mood === "scared" ? 1 : 0.4),
        mood === "scared" ? 1.3 : 1.9,
        mood === "scared" ? 1.6 : 2.4,
        C.ink,
        false,
      );
    if (mood === "grin" || mood === "scared") {
      const d = mood === "grin" ? 1 : -1;
      g.beginPath();
      g.moveTo(ex + s * 4, y - 6.5 - d * 1.6);
      g.lineTo(ex - s * 3.5, y - 6.5 + d * 1.6);
      g.stroke();
    }
  }
};
const mouth = (x: number, y: number, mood: Mood, w = 5) => {
  const g = pen.g;
  g.strokeStyle = C.ink;
  g.lineWidth = 1.8;
  g.beginPath();
  if (mood === "grin") {
    g.moveTo(x - w, y - 2);
    g.quadraticCurveTo(x, y + w, x + w, y - 2);
    g.closePath();
    g.fillStyle = "#4a1020";
    g.fill();
    g.stroke();
    g.fillStyle = "#fff";
    g.fillRect(x - w * 0.55, y - 1.8, w * 0.45, 2.4);
    g.fillRect(x + w * 0.1, y - 1.8, w * 0.45, 2.4);
  } else if (mood === "scared") {
    g.moveTo(x - w * 0.8, y + 1);
    for (let i = 1; i <= 4; i++) g.lineTo(x - w * 0.8 + i * w * 0.4, y + (i % 2 ? -1 : 1));
    g.stroke();
  } else if (mood === "ko") {
    g.ellipse(x, y + 1, 2.2, 2.6, 0, 0, TAU);
    g.stroke();
  } else {
    g.arc(x, y - 1.5, w * 0.6, 0.2, Math.PI - 0.2);
    g.stroke();
  }
};
const sweat = (x: number, y: number) => {
  const g = pen.g,
    t = (pen.time * 1.3 + x * 0.1) % 1;
  g.globalAlpha *= 1 - t;
  g.beginPath();
  g.moveTo(x, y - 4 + t * 7);
  g.quadraticCurveTo(x + 4, y + 2 + t * 7, x, y + 3 + t * 7);
  g.quadraticCurveTo(x - 4, y + 2 + t * 7, x, y - 4 + t * 7);
  g.fillStyle = "#aee6ff";
  g.fill();
  g.globalAlpha /= Math.max(0.001, 1 - t);
};

/* ---------- blades and things ---------- */
const blade = (len: number, fat = 1) => {
  const g = pen.g;
  poly([
    [-3 * fat, 0],
    [-3 * fat, -len + 5],
    [0, -len],
    [3 * fat, -len + 5],
    [3 * fat, 0],
  ]);
  paint(C.steel);
  g.fillStyle = C.steelD;
  g.fillRect(0, -len + 5, 1.6 * fat, len - 6);
  rr(-7 * fat, -2, 14 * fat, 4.5, 2);
  paint(C.gold);
  rr(-2, 2, 4, 6, 2);
  paint(C.woodD);
};
export const key = (x: number, y: number, k = 1) =>
  at(x, y, k, () => {
    const g = pen.g;
    g.beginPath();
    g.arc(-6, 0, 5.5, 0, TAU);
    g.arc(-6, 0, 2, 0, TAU, true);
    g.fillStyle = C.gold;
    g.fill("evenodd");
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
    poly([
      [-0.5, -1.8],
      [12, -1.8],
      [12, 5],
      [9, 5],
      [9, 2],
      [6.5, 2],
      [6.5, 5],
      [3.5, 5],
      [3.5, 1.8],
      [-0.5, 1.8],
    ]);
    paint(C.gold);
  });
export const padlock = (x: number, y: number, k = 1) =>
  at(x, y, k, () => {
    const g = pen.g;
    for (const [w, c] of [
      [6.5, C.ink],
      [2.8, C.steel],
    ] as [number, string][]) {
      g.beginPath();
      g.moveTo(-5.5, 0);
      g.lineTo(-5.5, -5);
      g.arc(0, -5, 5.5, Math.PI, 0);
      g.lineTo(5.5, 0);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    rr(-10, -2, 20, 15, 4);
    paint(C.gold, 2.2);
    oval(0, 4, 2.2, 2.2, C.ink, false);
    g.fillStyle = C.ink;
    g.fillRect(-1, 4, 2, 5);
  });

/** Items float a little; spikes and saws stay on the floor. Returns nothing, draws around the feet point. */
const items: Partial<Record<Thing["kind"], () => void>> = {
  plus: () => {
    const g = pen.g;
    g.translate(0, -8);
    g.rotate(0.35);
    blade(29, 1.15);
  },
  times: () => {
    const g = pen.g;
    poly([
      [-4, -32],
      [4, -32],
      [4, -24],
      [12, -8],
      [10, 0],
      [-10, 0],
      [-12, -8],
      [-4, -24],
    ]);
    paint("#e8f6ff", 2.2);
    poly([
      [-7.5, -15],
      [7.5, -15],
      [11, -7.5],
      [9.2, -1.5],
      [-9.2, -1.5],
      [-11, -7.5],
    ]);
    g.fillStyle = "#ff9d1f";
    g.fill();
    for (let i = 0; i < 3; i++) {
      const t = (pen.time * 0.7 + i / 3) % 1;
      oval(-4 + i * 4, -3 - t * 10, 1.7, 1.7, "#ffe28a", false);
    }
    rr(-5.5, -37, 11, 6, 2);
    paint(C.wood);
  },
  minus: () => {
    const g = pen.g;
    for (const x of [-15, -5, 5, 15]) {
      poly([
        [x - 6, 0],
        [x, -23 - (Math.abs(x) < 10 ? 4 : 0)],
        [x + 6, 0],
      ]);
      paint(C.steelD);
      poly([
        [x - 1, -2],
        [x, -20],
        [x + 3.5, -2],
      ]);
      g.fillStyle = C.steel;
      g.fill();
    }
    rr(-23, -4, 46, 5, 2);
    paint("#6a5470");
  },
  halve: () => {
    const g = pen.g;
    g.save();
    g.beginPath();
    g.rect(-30, -40, 60, 40);
    g.clip();
    g.translate(0, -6);
    g.rotate(pen.time * 6);
    const p: number[][] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      p.push([Math.cos(a) * 22, Math.sin(a) * 22], [Math.cos(a + 0.36) * 16, Math.sin(a + 0.36) * 16]);
    }
    poly(p);
    paint(C.steel);
    oval(0, 0, 10, 10, C.steelD);
    oval(0, 0, 3.5, 3.5, C.red);
    g.restore();
    rr(-26, -4, 52, 5, 2);
    paint("#6a5470");
  },
  mirror: () => {
    const g = pen.g;
    rr(-12, -4, 24, 5, 2);
    paint(C.goldD);
    oval(0, -21, 14, 17.5, C.gold);
    oval(0, -21, 10, 13.5, "#c8f1ff");
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-6, -24);
    g.lineTo(6, -24);
    g.lineTo(3, -27);
    g.moveTo(6, -18);
    g.lineTo(-6, -18);
    g.lineTo(-3, -15);
    g.stroke();
  },
  key: () => key(-2, -14, 1.35),
};

/* ---------- enemies ---------- */
interface Look {
  mood: Mood;
  face: number;
  big?: boolean;
}
const slime = ({ mood }: Look) => {
  const g = pen.g,
    b = Math.sin(pen.time * 5) * 1.6;
  g.beginPath();
  g.moveTo(-17, 0);
  g.bezierCurveTo(-20, -14, -11, -25 - b, 0, -25 - b);
  g.bezierCurveTo(11, -25 - b, 20, -14, 17, 0);
  g.closePath();
  paint("#4fc3a1");
  oval(-7, -18 - b, 3, 2, "rgba(255,255,255,.7)", false);
  eyes(0, -12.5, 5.4, mood);
  mouth(0, -4.5, mood, 4.5);
};
const goblin = ({ mood, face }: Look) => {
  const g = pen.g,
    st = Math.sin(pen.time * 3) * 0.15;
  oval(-5, -2.5, 5, 3.4, "#3b6e22");
  oval(5, -2.5, 5, 3.4, "#3b6e22");
  rr(-10, -18, 20, 16, 7);
  paint("#8a5a2b");
  for (const s of [-1, 1]) {
    poly([
      [s * 10, -29],
      [s * 24, -35 + (mood === "scared" ? 9 : st * 3)],
      [s * 12, -21],
    ]);
    paint("#6bb536");
  }
  oval(0, -27, 13.5, 12, "#7fcb43");
  eyes(face * 2, -28, 5.2, mood, face);
  mouth(face * 2, -19.5, mood, 5);
  g.save();
  g.translate(face * 13, -11);
  g.rotate(face * (0.4 + st));
  rr(-3, -20, 6, 22, 3);
  paint(C.wood);
  g.restore();
};
const bones = ({ mood, face }: Look) => {
  const g = pen.g,
    st = Math.sin(pen.time * 4) * 1.2;
  g.strokeStyle = C.ink;
  for (const [w, c] of [
    [6.5, C.ink],
    [3, "#f6f1e4"],
  ] as [number, string][]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(-5, -1.5);
    g.lineTo(-4, -11);
    g.moveTo(5, -1.5);
    g.lineTo(4, -11);
    g.moveTo(0, -11);
    g.lineTo(0, -21);
    g.moveTo(-8, -18);
    g.lineTo(8, -18);
    g.moveTo(-6, -13.5);
    g.lineTo(6, -13.5);
    g.moveTo(8, -18);
    g.lineTo(12, -12 + st);
    g.moveTo(-8, -18);
    g.lineTo(-12, -12 - st);
    g.stroke();
  }
  g.save();
  g.translate(face * 13, -12 + st);
  g.rotate(face * 0.35);
  blade(21, 0.9);
  g.restore();
  rr(-7, -27, 14, 7, 2);
  paint("#f6f1e4");
  oval(0, -33, 12.5, 10.5, "#f6f1e4");
  if (mood === "ko") eyes(0, -33, 5, mood);
  else
    for (const s of [-1, 1]) {
      oval(s * 5, -33, 3.8, 4, C.ink, false);
      oval(s * 5 + face, -33 + (mood === "scared" ? 1 : 0), 1.4, 1.4, mood === "grin" ? "#ff5a3c" : "#fff", false);
    }
  g.strokeStyle = C.ink;
  g.lineWidth = 1.4;
  g.beginPath();
  for (const x of [-3.5, 0, 3.5]) {
    g.moveTo(x, -26.5);
    g.lineTo(x, -21);
  }
  g.stroke();
};
const ogre = ({ mood, face }: Look) => {
  const g = pen.g,
    st = Math.sin(pen.time * 2.5) * 0.8;
  oval(-8, -3, 7, 4, "#a14d2c");
  oval(8, -3, 7, 4, "#a14d2c");
  rr(-17, -27 + st, 34, 25 - st, 11);
  paint("#e07a45");
  rr(-14, -10, 28, 7, 3);
  paint("#5b3420");
  oval(-18, -15 + st, 5.5, 6.5, "#e07a45");
  g.save();
  g.translate(face * 19, -14 + st);
  g.rotate(face * 0.3);
  rr(-5, -27, 10, 29, 5);
  paint(C.wood);
  for (const y of [-22, -13]) oval(face * 4, y, 2.4, 2.4, C.steel);
  g.restore();
  oval(face * 18, -14 + st, 5.5, 5.5, "#e07a45");
  oval(0, -35 + st, 14.5, 12, "#ef9157");
  for (const s of [-1, 1]) {
    poly([
      [s * 8, -44 + st],
      [s * 14, -51 + st],
      [s * 13.5, -40 + st],
    ]);
    paint("#fff3dc");
  }
  eyes(face * 1.5, -37 + st, 5.6, mood, face);
  mouth(face * 1.5, -28.5 + st, mood, 6.5);
};
const shroom = ({ mood }: Look) => {
  const b = Math.sin(pen.time * 4) * 1.2;
  rr(-10, -20, 20, 20, 8);
  paint("#fff3dc");
  eyes(0, -13.5, 4.8, mood);
  mouth(0, -5, mood, 4.5);
  const g = pen.g;
  g.beginPath();
  g.moveTo(-20, -18 - b * 0.4);
  g.quadraticCurveTo(-19, -39 - b, 0, -40 - b);
  g.quadraticCurveTo(19, -39 - b, 20, -18 - b * 0.4);
  g.quadraticCurveTo(0, -24, -20, -18 - b * 0.4);
  g.closePath();
  paint("#58b83d", 2.2);
  for (const [x, y, r] of [
    [-13, -25, 2.8],
    [0, -36, 2.6],
    [13, -25, 2.8],
  ])
    oval(x, y - b, r, r * 0.85, "#e9ffc9", false);
};
const boss = ({ mood, face }: Look) => {
  const g = pen.g,
    st = Math.sin(pen.time * 2.2) * 1;
  g.beginPath();
  g.moveTo(-13, -30);
  g.quadraticCurveTo(-27, -12, -23, 0);
  g.lineTo(23, 0);
  g.quadraticCurveTo(27, -12, 13, -30);
  g.closePath();
  paint("#8e1f3f", 2.2);
  oval(-7, -3, 7, 4, "#3a1c52");
  oval(7, -3, 7, 4, "#3a1c52");
  rr(-14, -27 + st, 28, 25 - st, 10);
  paint("#6b36a0", 2.2);
  rr(-12, -11, 24, 5, 2);
  paint(C.gold);
  g.save();
  g.translate(face * 20, -14 + st);
  g.rotate(face * 0.25);
  rr(-2, -30, 4, 34, 2);
  paint(C.woodD);
  poly([
    [0, -34],
    [13, -38],
    [16, -26],
    [13, -15],
    [0, -19],
  ]);
  paint(C.steel);
  poly([
    [0, -34],
    [-9, -31],
    [-9, -22],
    [0, -19],
  ]);
  paint(C.steelD);
  g.restore();
  oval(face * 19, -13 + st, 5, 5, "#8a50c4");
  oval(-face * 17, -13 + st, 5, 5, "#8a50c4");
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 9, -42 + st);
    g.quadraticCurveTo(s * 23, -43 + st, s * 21, -57 + st);
    g.quadraticCurveTo(s * 15, -49 + st, s * 6, -47 + st);
    g.closePath();
    paint("#fff3dc");
  }
  oval(0, -36 + st, 15, 12.5, "#8a50c4");
  poly([
    [-9, -46 + st],
    [-10, -56 + st],
    [-4.5, -51 + st],
    [0, -58 + st],
    [4.5, -51 + st],
    [10, -56 + st],
    [9, -46 + st],
  ]);
  paint(C.gold);
  eyes(face * 1.5, -38 + st, 6, mood, face);
  mouth(face * 1.5, -29 + st, mood, 6.5);
};
const snowman = ({ mood, face }: Look) => {
  const g = pen.g,
    st = Math.sin(pen.time * 2.4) * 0.7;
  oval(0, -1.5, 21, 4, "#9fd4f5");
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 13, -22 + st);
    g.lineTo(s * 22, -30 + st);
    g.moveTo(s * 18, -26.5 + st);
    g.lineTo(s * 23, -25 + st);
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.stroke();
  }
  oval(0, -13, 17, 13, "#f4fbff");
  oval(0, -33 + st, 12.5, 11, "#ffffff");
  eyes(face * 1.5, -35.5 + st, 4.6, mood, face);
  mouth(face * 1.5, -26.5 + st, mood, 4.5);
  poly([
    [face * 1.5, -33 + st],
    [face * 12, -30.5 + st],
    [face * 1.5, -29.5 + st],
  ]);
  paint("#ff8a2b", 1.8);
  rr(-13, -44 + st, 26, 4, 2);
  paint("#3a4a86");
  rr(-8.5, -54 + st, 17, 11, 2);
  paint("#3a4a86");
};
const puddle = () => {
  oval(0, -3, 20, 4.5, "#9fd4f5");
  oval(-5, -4, 7, 1.5, "#e6f6ff", false);
  poly([
    [6, -4],
    [17, -8],
    [8, -1],
  ]);
  paint("#ff8a2b", 1.8);
};
/** Who stands there: the bigger the number, the bigger the enemy. */
const who = (t: Thing): [(l: Look) => void, number] =>
  t.kind === "boss"
    ? [boss, 59]
    : t.kind === "grower"
      ? [shroom, 41]
      : t.kind === "melter"
        ? t.n > 0
          ? [snowman, 55]
          : [puddle, 13]
        : "n" in t && t.n <= 4
          ? [slime, 27]
          : "n" in t && t.n <= 12
            ? [goblin, 40]
            : "n" in t && t.n <= 35
              ? [bones, 44]
              : [ogre, 51];
export const fights = (t: Thing) =>
  t.kind === "enemy" || t.kind === "boss" || t.kind === "grower" || t.kind === "melter";
const TALL: Partial<Record<Thing["kind"], number>> = { plus: 38, times: 39, minus: 29, halve: 30, mirror: 40, key: 25 };
/** How high the thing is, so its number can sit on top. */
export const tall = (t: Thing) => (fights(t) ? who(t)[1] : TALL[t.kind]!);
export const thing = (t: Thing, x: number, y: number, k: number, mood: Mood = "", face = -1, turn = 0) => {
  const bob =
    t.kind === "plus" || t.kind === "times" || t.kind === "key" ? Math.sin(pen.time * 2.6 + x) * 1.6 - 2.5 : 0;
  at(x, y + bob * k, k, () => {
    const g = pen.g;
    if (turn) {
      g.translate(0, -20);
      g.rotate(turn);
      g.translate(0, 20);
    }
    if (fights(t)) {
      who(t)[0]({ mood, face });
      if (mood === "scared") sweat(-face * 15, -who(t)[1] + 8);
    } else items[t.kind]!();
  });
};

/* ---------- the hero: better gear as his number grows ---------- */
export interface HeroLook {
  face?: number;
  walk?: boolean;
  mood?: Mood;
  tier?: number;
  swing?: number;
  hang?: boolean;
  tilt?: number;
}
export const hero = (
  x: number,
  y: number,
  k: number,
  { face = 1, walk = false, mood = "", tier = 0, swing = 0, hang = false, tilt = 0 }: HeroLook,
) =>
  at(x, y, k, () => {
    const g = pen.g,
      st = walk ? Math.sin(pen.time * 15) : hang ? Math.sin(pen.time * 9) * 0.5 : 0;
    if (mood === "happy") g.translate(0, -Math.abs(Math.sin(pen.time * 9)) * 9);
    if (tilt) {
      g.translate(0, -8);
      g.rotate(tilt);
      g.translate(0, 8);
    }
    if (tier >= 3) {
      g.beginPath();
      g.moveTo(-9, -20);
      g.quadraticCurveTo(-face * 24, -10, -face * 20 + st * 3, 0);
      g.lineTo(face * 6, -2);
      g.lineTo(9, -20);
      g.closePath();
      paint(C.red);
    }
    const drop = hang ? 3 : 0;
    oval(-5 + st * 4, -2.5 + drop, 5, 3.5, "#5b3420");
    oval(5 - st * 4, -2.5 + drop, 5, 3.5, "#5b3420");
    rr(-10, -19 + Math.abs(st), 20, 17, 8);
    paint(tier >= 2 ? C.steel : "#2f7df0");
    g.fillStyle = C.gold;
    g.fillRect(-9, -8 + Math.abs(st), 18, 3);
    const up = mood === "happy" ? -13 : 0;
    oval(-face * 12, -11 + up - st * 2, 3.6, 3.6, "#ffd9b0");
    if (tier >= 2) {
      g.beginPath();
      g.arc(-face * 13, -11 + up, 8.5, 0, TAU);
      paint(tier >= 3 ? C.gold : "#2f7df0");
      oval(-face * 13, -11 + up, 3.2, 3.2, C.steel);
    }
    g.save();
    g.translate(face * 13, -11 + up + st * 2);
    g.rotate(face * (0.45 + swing * 1.7));
    if (tier === 0) {
      rr(-2, -20, 4, 25, 2);
      paint(C.wood);
    } else blade(20 + tier * 5, 0.8 + tier * 0.16);
    oval(0, 1, 3.6, 3.6, "#ffd9b0");
    g.restore();
    g.translate(0, Math.abs(st));
    oval(0, -29, 13.5, 12.5, "#ffd9b0");
    /* red cap with a feather, a crown on top at the end */
    g.beginPath();
    g.moveTo(-14.5, -31);
    g.quadraticCurveTo(-12, -46, 2, -45);
    g.quadraticCurveTo(14, -44, 14.5, -31);
    g.quadraticCurveTo(0, -37, -14.5, -31);
    g.closePath();
    paint(C.red);
    g.save();
    g.translate(-face * 8, -40);
    g.rotate(-face * (0.7 + st * 0.1));
    oval(0, -6, 2.6, 8, "#fff");
    g.restore();
    if (tier >= 3) {
      poly([
        [-9, -39],
        [-10, -48],
        [-4.5, -44],
        [0, -50],
        [4.5, -44],
        [10, -48],
        [9, -39],
      ]);
      paint(C.gold);
    }
    eyes(face * 2.5, -27, 5, mood === "grin" ? "" : mood, face);
    if (mood === "happy") {
      g.beginPath();
      g.arc(face * 2.5, -22, 4, 0, Math.PI);
      paint("#a3243b", 1.8);
    } else mouth(face * 2.5, -20.5, mood, 4.5);
  });

export const cat = (x: number, y: number, k: number, mood: Mood) =>
  at(x, y, k, () => {
    const g = pen.g;
    if (mood === "happy") g.translate(0, -Math.abs(Math.sin(pen.time * 8)) * 6);
    const tw = Math.sin(pen.time * 3) * 4;
    for (const [w, c] of [
      [7, C.ink],
      [3.5, "#ff9d3b"],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(7, -5);
      g.quadraticCurveTo(15, -6, 12 + tw * 0.5, -18);
      g.stroke();
    }
    oval(0, -8, 9.5, 8.5, "#ff9d3b");
    oval(0, -6, 5, 5.5, "#fff3dc", false);
    for (const s of [-1, 1]) {
      poly([
        [s * 3, -28],
        [s * 10.5, -34],
        [s * 11, -23],
      ]);
      paint("#ff9d3b");
    }
    oval(0, -21, 11, 9.5, "#ff9d3b");
    eyes(0, -22, 4.5, mood);
    oval(0, -17.5, 1.6, 1.2, "#ff5f7e", false);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.2;
    g.beginPath();
    for (const s of [-1, 1]) {
      g.moveTo(s * 6, -18);
      g.lineTo(s * 13, -19.5);
      g.moveTo(s * 6, -16.5);
      g.lineTo(s * 13, -15);
    }
    g.stroke();
  });
/** The cat's cage on the roof; `open` from 0 to 1 lifts the front away. */
export const cage = (x: number, y: number, k: number, open: number, front: boolean) =>
  at(x, y, k, () => {
    const g = pen.g;
    if (!front) {
      rr(-19, -42, 38, 42, 9);
      g.fillStyle = "rgba(35,18,59,.35)";
      g.fill();
      return;
    }
    if (open >= 1) return;
    g.globalAlpha *= 1 - open;
    g.translate(open * 30, -open * 40);
    g.rotate(open * 1.2);
    g.strokeStyle = C.ink;
    g.lineWidth = 5;
    const bars = () => {
      g.beginPath();
      for (const bx of [-9.5, 0, 9.5]) {
        g.moveTo(bx, -42);
        g.lineTo(bx, -3);
      }
      g.stroke();
    };
    bars();
    g.strokeStyle = C.steelD;
    g.lineWidth = 2.4;
    bars();
    rr(-19, -42, 38, 42, 9);
    g.strokeStyle = C.ink;
    g.lineWidth = 6;
    g.stroke();
    g.strokeStyle = C.steelD;
    g.lineWidth = 3;
    g.stroke();
  });

const HAND = new Path2D(
  "M24 6q7-3 9 5l5 20q6-4 9 2 6-4 9 3 6-2 8 5l3 14q2 13-11 17l-9 2q-9 1-15-7L18 49q-3-7 5-7l6 3L20 14q-1-6 4-8z",
);
/** The pointing hand from the ads, fingertip at (x, y). */
export const hand = (x: number, y: number, press: number) => {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.scale(0.85 - press * 0.1, 0.85 - press * 0.1);
  g.translate(-22, -5);
  g.fillStyle = "#fff";
  g.fill(HAND);
  g.strokeStyle = C.ink;
  g.lineWidth = 3.5;
  g.lineJoin = "round";
  g.stroke(HAND);
  g.restore();
};
