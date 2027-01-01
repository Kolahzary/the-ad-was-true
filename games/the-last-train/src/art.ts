// Everything that is drawn, in code, on a canvas. Nothing here knows the rules.
import type { Kind } from "./rules.ts";
type G = CanvasRenderingContext2D;
/** A room is this wide and high. The rails are at y = 0, a lower room stands at FLOOR. */
export const W = 112,
  H = 74,
  FLOOR = -20;
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  red: "#ff5c49",
  dead: "#9ccf6a",
  deadD: "#6fa347",
  wood: "#c98d52",
  woodD: "#9c6535",
  woodL: "#e2ad70",
  iron: "#4c4a68",
  ironL: "#7d7ba3",
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const spot = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 3) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const done = (g: G, fill: string | CanvasGradient, w = 2.4) => {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = w;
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
const limb = (g: G, p: number[], c: string, w = 5) => {
  line(g, p, C.ink, w + 3.6);
  line(g, p, c, w);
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

/* ---------- people: x is the middle, y the floor, about 40 high ---------- */
interface Looks {
  skin: string;
  hair: string;
  shirt: string;
  legs: string;
  hat?: "cap" | "cook" | "band" | "goggles" | "beanie" | "bun" | "tails";
  hatC?: string;
  beard?: string;
  small?: boolean;
}
export const LOOKS: Record<string, Looks> = {
  ida: { skin: "#f0b48c", hair: "#8a3b24", shirt: "#3f6fc0", legs: "#2f4a86", hat: "goggles", hatC: "#8a5a2c" },
  bo: { skin: "#b97a52", hair: "#2b1a2e", shirt: "#f4efe2", legs: "#6b6b8c", hat: "cook", hatC: "#ffffff" },
  mika: { skin: "#f3c19b", hair: "#e9b23c", shirt: "#4f8a4a", legs: "#3d5a3c", hat: "band", hatC: "#e4574f" },
  tor: { skin: "#eeb08a", hair: "#c2602c", shirt: "#e08a34", legs: "#4a4a6e", beard: "#c2602c" },
  nell: { skin: "#8f5b3f", hair: "#241530", shirt: "#e0609a", legs: "#5b3a7c", hat: "bun" },
  sam: {
    skin: "#f1c4a4",
    hair: "#e6e4ef",
    shirt: "#6d7f8f",
    legs: "#3e4658",
    hat: "cap",
    hatC: "#2f4a86",
    beard: "#e6e4ef",
  },
  pia: {
    skin: "#f5c29c",
    hair: "#5a2f1e",
    shirt: "#3aa79f",
    legs: "#a34a5c",
    hat: "tails",
    hatC: "#ffc928",
    small: true,
  },
};
export type Pose = "stand" | "walk" | "shovel" | "stir" | "hammer" | "aim" | "fight" | "sleep" | "out" | "cheer";
const face = (g: G, y: number, pose: Pose, tired: number, t: number) => {
  const shut = pose === "sleep" || pose === "out" || (t * 0.8) % 3.7 < 0.12;
  for (const s of [-1, 1]) {
    if (pose === "cheer") line(g, [s * 4.3 - 2.2, y + 1, s * 4.3, y - 1.6, s * 4.3 + 2.2, y + 1], C.ink, 1.9);
    else if (shut) line(g, [s * 4.3 - 2.2, y, s * 4.3, y + 1.2, s * 4.3 + 2.2, y], C.ink, 1.8);
    else {
      g.fillStyle = C.ink;
      oval(g, s * 4.3, y, 1.8, 2.4);
      g.fill();
      /* heavy lids */
      if (tired > 0.6) line(g, [s * 4.3 - 2.6, y - 1.8, s * 4.3 + 2.6, y - 1.8], C.ink, 2);
    }
  }
  if (pose === "cheer" || pose === "out") {
    oval(g, 0, y + 5.4, pose === "out" ? 1.8 : 2.8, 2.2);
    g.fillStyle = "#8f2b3a";
    g.fill();
  } else if (pose === "fight" || pose === "aim") line(g, [-2.6, y + 5.6, 2.6, y + 5], C.ink, 1.7);
  else line(g, [-2, y + 5, 0, y + (tired > 0.6 ? 4.4 : 6), 2, y + 5], C.ink, 1.6);
};
const head = (g: G, l: Looks, pose: Pose, tired: number, t: number) => {
  /* the middle of the head is at 0, 0 */
  if (l.hat === "bun") {
    oval(g, 0, -11, 5, 4.5);
    done(g, l.hair, 2);
  }
  if (l.hat === "tails")
    for (const s of [-1, 1]) {
      oval(g, s * 10.5, 1, 3.6, 5, s * 0.4);
      done(g, l.hair, 2);
    }
  oval(g, 0, 0, 9.6, 9.4);
  done(g, l.skin, 2.2);
  if (l.beard) {
    g.beginPath();
    g.arc(0, 0.6, 8.4, 0.25, Math.PI - 0.25);
    g.quadraticCurveTo(0, 0, 8, 2.8);
    g.fillStyle = l.beard;
    g.fill();
  }
  /* hair */
  g.beginPath();
  g.arc(0, -0.6, 9.7, Math.PI * 1.04, Math.PI * 1.96);
  g.quadraticCurveTo(0, -7, -9.4, -1.6);
  done(g, l.hair, 1.8);
  if (l.hat === "cook") {
    for (const [a, b] of [
      [-5, -14],
      [5, -14],
      [0, -16.5],
    ]) {
      oval(g, a, b, 5.6, 5);
      done(g, "#fff", 2);
    }
    box(g, -8, -12.5, 16, 6, 1.5);
    done(g, "#fff", 2);
  }
  if (l.hat === "cap") {
    g.beginPath();
    g.arc(0, -4, 9.8, Math.PI, 0);
    g.closePath();
    done(g, l.hatC!, 2);
    box(g, -2, -5.6, 14, 3.4, 1.6);
    done(g, l.hatC!, 1.8);
  }
  if (l.hat === "band" || l.hat === "tails") line(g, [-8.6, -4.4, 0, -6.6, 8.6, -4.4], l.hatC!, 3);
  if (l.hat === "goggles") {
    line(g, [-9, -4.6, 9, -4.6], "#5a3a22", 3);
    for (const s of [-1, 1]) {
      oval(g, s * 4, -6.4, 3.4);
      done(g, "#a9e3f5", 1.7);
    }
  }
  face(g, 1.4, pose, tired, t);
};
export const person = (g: G, id: string, x: number, y: number, pose: Pose, t: number, side = 1, tired = 0) => {
  const l = LOOKS[id],
    k = l.small ? 0.86 : 1,
    walk = pose === "walk" ? Math.sin(t * 16) : 0,
    beat = Math.sin(t * (pose === "hammer" ? 9 : pose === "fight" ? 11 : 6));
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (pose === "sleep") {
    /* only the head on the pillow, the bed draws the rest */
    head(g, l, pose, tired, t);
    g.restore();
    return;
  }
  if (pose === "out") {
    /* asleep on the floor, against the wall */
    limb(g, [2, -3, 14, -2.5], l.legs, 5);
    box(g, -7, -15, 13, 14, 5);
    done(g, l.shirt, 2.2);
    g.translate(-1, -21 + Math.sin(t * 2) * 0.5);
    g.rotate(0.35);
    head(g, l, pose, tired, t);
    g.restore();
    return;
  }
  if (pose === "cheer") g.translate(0, -Math.abs(Math.sin(t * 6)) * 6);
  g.scale(side, 1);
  for (const s of [-1, 1])
    limb(g, [s * 3.6, -9, s * 3.6 + s * walk * 2.4, -2.4 - Math.max(0, s * walk) * 2.6], l.legs, 4.6);
  const lean = pose === "shovel" ? 0.12 + beat * 0.14 : pose === "fight" ? 0.1 * beat : 0;
  g.rotate(lean);
  /* what is in the hands, behind the body */
  if (pose === "shovel") {
    const a = 9 + beat * 5;
    line(g, [-3, -21, a + 8, -8 + beat * 2], C.ink, 4.6);
    line(g, [-3, -21, a + 8, -8 + beat * 2], C.woodL, 2.2);
    poly(g, [a + 5, -9 + beat * 2, a + 15, -11 + beat * 2, a + 17, -3 + beat * 2, a + 8, -3 + beat * 2]);
    done(g, "#b9c3dc", 2);
  }
  box(g, -7.5, -23, 15, 16, 5.5);
  done(g, l.shirt, 2.2);
  if (l.hat === "cook") line(g, [0, -20, 0, -11], "#cfc6b0", 1.6);
  const arm = (p: number[]) => {
    limb(g, p, l.shirt, 3.8);
    oval(g, p[p.length - 2], p[p.length - 1], 2.4);
    done(g, l.skin, 1.6);
  };
  if (pose === "shovel") {
    arm([-5, -19, 3 + beat * 2, -16]);
    arm([6, -19, 10 + beat * 4, -12]);
  } else if (pose === "stir") {
    arm([-6, -19, -9, -12]);
    arm([6, -19, 11 + Math.cos(t * 5) * 2.6, -15 + Math.sin(t * 5) * 1.4]);
  } else if (pose === "hammer") {
    const u = Math.max(0, beat);
    arm([-6, -19, -8, -12]);
    g.save();
    g.translate(6, -19);
    g.rotate(-0.5 - u * 1.1);
    line(g, [4, 0, 15, 0], C.ink, 4.4);
    line(g, [4, 0, 15, 0], C.woodL, 2);
    box(g, 12, -5.5, 5.5, 11, 1.5);
    done(g, "#b9c3dc", 1.8);
    arm([0, 0, 7, 0]);
    g.restore();
  } else if (pose === "aim") {
    arm([-6, -19, -3, -29]);
    arm([6, -19, 5, -30]);
  } else if (pose === "fight") {
    g.save();
    g.translate(2, -18);
    g.rotate(beat * 0.5);
    line(g, [-8, 0, 20, -2], C.ink, 4.6);
    line(g, [-8, 0, 20, -2], C.woodL, 2.2);
    box(g, 17, -7.5, 9, 12, 2);
    done(g, "#f0d27a", 1.8);
    g.restore();
    arm([-5, -19, 2, -17]);
    arm([6, -19, 10, -18 + beat * 2]);
  } else if (pose === "cheer") {
    arm([-6, -19, -12, -28]);
    arm([6, -19, 12, -28]);
  } else {
    arm([-6.5, -19, -9, -11 + walk]);
    arm([6.5, -19, 9, -11 - walk]);
  }
  g.translate(0, -31 + (pose === "walk" ? Math.abs(walk) : Math.sin(t * 2.2) * 0.5));
  if (tired > 0.75) g.rotate(Math.sin(t * 1.6) * 0.12);
  head(g, l, pose, tired, t);
  g.restore();
};
/** Only the face, for the row of people below. */
export const portrait = (g: G, id: string, x: number, y: number, k: number, pose: Pose, tired: number, t: number) => {
  g.save();
  /* room for the tall hat */
  const tall = LOOKS[id].hat === "cook";
  g.translate(x, y + (tall ? 5 * k : 0));
  g.scale(tall ? k * 0.88 : k, tall ? k * 0.88 : k);
  box(g, -8, 7, 16, 14, 6);
  done(g, LOOKS[id].shirt, 2.2);
  head(g, LOOKS[id], pose, tired, t);
  g.restore();
};

/* ---------- zombies: they run to the right ---------- */
export const zombie = (
  g: G,
  x: number,
  y: number,
  k: number,
  seed: number,
  t: number,
  pose: "run" | "hang" | "stand" | "fall",
) => {
  const suit = ["#5b5f86", "#7a5a86", "#4f7a76", "#86685a"][seed % 4],
    s = Math.sin(t * 12 + seed * 1.7);
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (pose === "fall") g.rotate(t * 7);
  if (pose === "hang") {
    /* both arms up at the wall, the legs dangle */
    for (const q of [-1, 1]) limb(g, [q * 3, -6, q * 3 - 3 + s * q * 2, 4], "#43466a", 4.4);
    limb(g, [2, -18, 9, -28 + s], suit, 4);
    limb(g, [-3, -18, 7, -24 - s], suit, 4);
  } else {
    for (const q of [-1, 1]) limb(g, [q * 2.6, -8, q * 2.6 + q * s * 5, -2 - Math.max(0, q * s) * 3], "#43466a", 4.4);
    limb(g, [3, -18, 13, -19 + s * 1.6], suit, 4);
  }
  g.rotate(pose === "run" ? 0.22 : 0);
  box(g, -6.5, -22, 13, 15, 4.5);
  done(g, suit, 2.1);
  if (pose !== "hang") {
    limb(g, [-2, -17, 11, -15 - s * 1.6], suit, 4);
    oval(g, 12.5, -15 - s * 1.6, 2.4);
    done(g, C.dead, 1.6);
  }
  g.translate(1.5, -29 + s * 0.6);
  oval(g, 0, 0, 8.6, 8.4);
  done(g, C.dead, 2.1);
  g.beginPath();
  g.arc(0, -1.5, 8.6, Math.PI * 1.08, Math.PI * 1.8);
  g.quadraticCurveTo(0, -5, -8, -2);
  done(g, "#3b2036", 1.6);
  for (const [a, r] of [
    [-1.5, 2.2],
    [4.4, 2.8],
  ]) {
    oval(g, a, -0.4, r);
    done(g, "#fff4d8", 1.4);
    g.fillStyle = C.red;
    oval(g, a + 0.7, -0.4, 1);
    g.fill();
  }
  line(g, [0, 5, 5.5, 4.4], C.ink, 2.6);
  g.restore();
};

/* ---------- the train ---------- */
export const NAMES: Record<Kind, string> = {
  engine: "Engine",
  beds: "Beds",
  kitchen: "Kitchen",
  workshop: "Workshop",
  gun: "Gun",
  garden: "Garden",
};
const WALL: Record<Kind, [string, string]> = {
  engine: ["#5a5478", "#4b4666"],
  beds: ["#6f7fc0", "#5c6cae"],
  kitchen: ["#e0a765", "#cf9554"],
  workshop: ["#8a8fa6", "#797e96"],
  gun: ["#8f7a5c", "#7e6a4d"],
  garden: ["#7fb07a", "#6e9f69"],
};
/** Where people stand in a room: from its left edge and from its floor. */
export const PLACES: Record<Kind, [number, number][]> = {
  engine: [
    [38, 0],
    [19, 0],
    [56, 0],
  ],
  kitchen: [
    [47, 0],
    [24, 0],
    [94, 0],
  ],
  workshop: [
    [42, 0],
    [72, 0],
    [18, 0],
  ],
  gun: [
    [56, 0],
    [84, 0],
    [24, 0],
  ],
  beds: [
    [20, -15],
    [20, -43],
    [67, -15],
  ],
  garden: [
    [56, 0],
    [84, 0],
    [28, 0],
  ],
};
/** A room, seen from the side. x is its left edge, y its floor. `busy` is how much work is done in it. */
export const room = (g: G, k: Kind, x: number, y: number, busy: number, t: number) => {
  const [a, b] = WALL[k],
    top = y - H;
  g.save();
  g.beginPath();
  g.rect(x, top, W, H);
  g.fillStyle = a;
  g.fill();
  g.clip();
  g.fillStyle = b;
  for (let i = 0; i < W; i += 16) g.fillRect(x + i, top, 7, H);
  g.fillStyle = "rgba(35,18,59,.18)";
  g.fillRect(x, top, W, 7);
  /* a small window with the night going by */
  if (k !== "gun" && k !== "beds") {
    box(g, x + 66, top + 13, 24, 18, 4);
    done(g, "#24346e", 2);
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillRect(x + 66 + ((99 - t * 30) % 24) + (t * 30 > 99 ? 24 : 0), top + 20, 4, 2);
  }
  if (k === "kitchen") {
    box(g, x + 58, y - 24, 28, 22, 3);
    done(g, "#6d5a6e");
    box(g, x + 63, y - 17, 18, 11, 2);
    done(g, busy ? "#ff8a3a" : "#33283f", 1.8);
    box(g, x + 61, y - 36, 22, 12, [2, 2, 5, 5]);
    done(g, "#c6ccdf");
    if (busy)
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.7 + i / 3) % 1;
        g.fillStyle = `rgba(255,255,255,${0.6 * (1 - q)})`;
        oval(g, x + 72 + Math.sin(t * 3 + i) * 3, y - 40 - q * 20, 3 + q * 4);
        g.fill();
      }
    line(g, [x + 8, y - 48, x + 42, y - 48], C.woodD, 4);
    for (const [q, c] of [
      [13, "#e4574f"],
      [22, "#ffd98a"],
      [31, "#7fb07a"],
    ] as const) {
      box(g, x + q - 3.5, y - 59, 8, 10, 2);
      done(g, c, 1.8);
    }
  }
  if (k === "workshop") {
    box(g, x + 50, y - 20, 50, 6, 2);
    done(g, C.wood);
    for (const q of [56, 93]) limb(g, [x + q, y - 13, x + q, y - 2], C.woodD, 3.4);
    box(g, x + 74, y - 29, 18, 9, 2);
    done(g, "#c6ccdf", 2);
    for (const [q, r] of [
      [14, 0.3],
      [26, -0.2],
      [38, 0.15],
    ]) {
      g.save();
      g.translate(x + q, y - 52);
      g.rotate(r);
      line(g, [0, -6, 0, 8], C.ink, 4.6);
      line(g, [0, -6, 0, 8], "#c6ccdf", 2.2);
      box(g, -4.5, -10, 9, 5, 1.5);
      done(g, "#c6ccdf", 1.7);
      g.restore();
    }
    if (busy && Math.sin(t * 9) < -0.6) {
      g.fillStyle = C.gold;
      for (let i = 0; i < 4; i++)
        g.fillRect(x + 58 + spot(i, Math.floor(t * 9)) * 16, y - 28 - spot(i, 3 + Math.floor(t * 9)) * 14, 2.5, 2.5);
    }
  }
  if (k === "beds") {
    for (const [q, h] of [
      [8, 6],
      [8, 34],
      [55, 6],
      [55, 34],
    ]) {
      if (q === 55 && h === 34) {
        /* a lamp instead of a fourth bed */
        line(g, [x + 78, top, x + 78, top + 15], C.ink, 2);
        poly(g, [x + 71, top + 24, x + 74, top + 14, x + 82, top + 14, x + 85, top + 24]);
        done(g, C.gold, 2);
        continue;
      }
      box(g, x + q, y - h - 6, 44, 7, 2);
      done(g, C.wood, 2);
      box(g, x + q + 2, y - h - 13, 17, 8, 3);
      done(g, "#fff", 1.8);
      line(g, [x + q, y - h - 14, x + q, y - h + 3], C.ink, 3.4);
      line(g, [x + q + 44, y - h - 12, x + q + 44, y - h + 3], C.ink, 3.4);
    }
  }
  if (k === "gun") {
    /* the ladder to the roof */
    for (const s of [-1, 1]) limb(g, [x + 56 + s * 7, top, x + 56 + s * 7, y - 2], C.woodL, 2);
    for (let i = 0; i < 5; i++) line(g, [x + 50, y - 10 - i * 14, x + 62, y - 10 - i * 14], C.woodD, 2.8);
    for (const [q, h] of [
      [12, 0],
      [28, 0],
      [20, 13],
      [92, 0],
    ]) {
      box(g, x + q - 8, y - h - 14, 16, 13, 2);
      done(g, "#7f9a5a", 2);
      line(g, [x + q - 4, y - h - 8, x + q + 4, y - h - 8], "#5d7540", 2);
    }
  }
  if (k === "garden") {
    for (const q of [6, 62]) {
      for (let i = 0; i < 4; i++) {
        const s = Math.sin(t * 1.4 + i + q) * 1.5;
        line(g, [x + q + 7 + i * 10, y - 10, x + q + 7 + i * 10 + s, y - 24], "#3f7d44", 2.6);
        oval(g, x + q + 4 + i * 10 + s, y - 22, 4, 2.4, 0.5);
        done(g, "#8fd06a", 1.3);
        oval(g, x + q + 11 + i * 10 + s, y - 18, 3.2);
        done(g, i % 2 ? "#ff6a4d" : "#ffb03a", 1.3);
      }
      box(g, x + q, y - 13, 44, 12, 2);
      done(g, C.wood, 2);
    }
  }
  g.restore();
};
/** The covers over people in bed, drawn after them. */
export const covers = (g: G, x: number, y: number, at: number) => {
  const [px, py] = PLACES.beds[at];
  g.beginPath();
  g.moveTo(x + px + 8, y + py + 3);
  g.quadraticCurveTo(x + px + 14, y + py - 7, x + px + 24, y + py - 4);
  g.quadraticCurveTo(x + px + 33, y + py - 3, x + px + 32, y + py + 7);
  g.lineTo(x + px + 8, y + py + 7);
  g.closePath();
  done(g, "#e4574f", 2);
};
const wheel = (g: G, x: number, r: number, turn: number) => {
  oval(g, x, -r, r);
  done(g, C.iron, 2.6);
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI) / 3;
    line(
      g,
      [
        x - Math.cos(a) * r * 0.66,
        -r - Math.sin(a) * r * 0.66,
        x + Math.cos(a) * r * 0.66,
        -r + Math.sin(a) * r * 0.66,
      ],
      C.ironL,
      2,
    );
  }
  oval(g, x, -r, r * 0.26);
  done(g, C.gold, 1.6);
};
/** The frame around the rooms of a wagon, its roof and wheels. hp is 0 to 1. */
export const wagon = (
  g: G,
  x: number,
  decks: number,
  turn: number,
  hp: number,
  seed: number,
  gun: boolean,
  swing: number,
  flash: number,
) => {
  const top = FLOOR - H * decks;
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.strokeRect(x, top, W, H * decks);
  g.strokeStyle = "#a8564e";
  g.lineWidth = 3;
  g.strokeRect(x, top, W, H * decks);
  if (decks > 1) {
    line(g, [x, FLOOR - H, x + W, FLOOR - H], C.ink, 7);
    line(g, [x + 1, FLOOR - H, x + W - 1, FLOOR - H], C.wood, 3);
  }
  /* the roof */
  g.beginPath();
  g.moveTo(x - 7, top + 1);
  g.quadraticCurveTo(x + W / 2, top - 17, x + W + 7, top + 1);
  g.closePath();
  done(g, "#7c3f45");
  box(g, x - 4, FLOOR - 1, W + 8, 8, 2);
  done(g, C.iron);
  for (const q of [22, 42, W - 42, W - 22]) wheel(g, x + q, 9.5, turn);
  /* cracks and holes */
  if (hp < 0.75) {
    const n = Math.ceil((0.8 - hp) * 7);
    for (let i = 0; i < n; i++) {
      const cx = x + 3,
        cy = top + 14 + spot(i, seed) * (H * decks - 30);
      line(g, [cx - 4, cy, cx + 3, cy + 5, cx, cy + 9, cx + 9, cy + 16], C.ink, 2.2);
    }
  }
  if (gun) {
    /* the turret on the roof: it points back over the train */
    const tx = x + 56,
      ty = top - 12;
    box(g, tx - 13, ty - 1, 26, 11, 3);
    done(g, C.iron);
    g.save();
    g.translate(tx, ty - 5);
    g.rotate(swing);
    box(g, -34 + flash * 5, -4, 30, 8, 2);
    done(g, C.ironL);
    box(g, -10, -8, 20, 15, 5);
    done(g, "#7f9a5a");
    if (flash > 0) {
      poly(g, [-34, 0, -44, -8, -42, -2, -54, 0, -42, 3, -44, 9]);
      done(g, C.gold, 1.6);
    }
    g.restore();
  }
};
export const coupling = (g: G, x: number) => {
  line(g, [x - 12, FLOOR + 4, x + 2, FLOOR + 4], C.ink, 7);
  line(g, [x - 12, FLOOR + 4, x + 2, FLOOR + 4], C.ironL, 2.8);
};
/** The locomotive. The cab is a room, in front of it the boiler. */
export const engine = (g: G, x: number, turn: number, fire: number, t: number, coal: number) => {
  const f = FLOOR;
  /* the boiler */
  box(g, x + 66, f - 50, 62, 50, [6, 20, 6, 4]);
  done(g, "#3f5f9c");
  for (const q of [84, 104]) line(g, [x + q, f - 49, x + q, f - 2], "#2f4a7c", 4);
  box(g, x + 98, f - 74, 17, 26, 2);
  done(g, C.iron);
  box(g, x + 94, f - 80, 25, 9, 3);
  done(g, C.iron);
  oval(g, x + 82, f - 52, 8, 7);
  done(g, C.gold);
  oval(g, x + 128, f - 34, 6.5, 8);
  done(g, "#fff3b8");
  poly(g, [x + 112, f + 2, x + 142, f + 13, x + 112, f + 13]);
  done(g, "#a8564e");
  /* the cab, open to us */
  g.save();
  g.beginPath();
  g.rect(x, f - H, 72, H);
  g.fillStyle = WALL.engine[0];
  g.fill();
  g.clip();
  g.fillStyle = WALL.engine[1];
  for (let i = 0; i < 72; i += 16) g.fillRect(x + i, f - H, 7, H);
  box(g, x + 14, f - H + 14, 30, 20, 4);
  done(g, "#24346e", 2);
  /* the fire door */
  box(g, x + 58, f - 34, 20, 30, 4);
  done(g, fire > 0 ? `hsl(${20 + Math.sin(t * 13) * 7} 100% ${52 + Math.min(fire, 2) * 6}%)` : "#2b2440");
  /* what is left of the coal */
  const h = Math.min(1, coal / 40);
  if (h > 0)
    for (let i = 0; i < 2 + h * 9; i++) {
      oval(g, x + 5 + spot(i, 41) * (12 - i * 0.6), f - 3 - i * 2.6, 4.6, 3.8);
      done(g, "#2b2440", 1.4);
    }
  g.restore();
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.strokeRect(x, f - H, 72, H);
  g.strokeStyle = "#a8564e";
  g.lineWidth = 3;
  g.strokeRect(x, f - H, 72, H);
  box(g, x - 8, f - H - 9, 90, 11, 5);
  done(g, "#7c3f45");
  box(g, x - 4, f - 1, 136, 8, 2);
  done(g, C.iron);
  wheel(g, x + 18, 9.5, turn);
  wheel(g, x + 46, 12.5, turn * 0.8);
  wheel(g, x + 76, 12.5, turn * 0.8);
  wheel(g, x + 104, 9.5, turn);
  const a = turn * 0.8;
  line(
    g,
    [x + 46 + Math.cos(a) * 7, -12.5 + Math.sin(a) * 7, x + 76 + Math.cos(a) * 7, -12.5 + Math.sin(a) * 7],
    C.ink,
    5.4,
  );
  line(
    g,
    [x + 46 + Math.cos(a) * 7, -12.5 + Math.sin(a) * 7, x + 76 + Math.cos(a) * 7, -12.5 + Math.sin(a) * 7],
    "#c6ccdf",
    2.4,
  );
};
export const CAB = 72;
export const hand = (g: G, x: number, y: number, press: number) => {
  g.save();
  g.translate(x + 9, y + 10 - press * 5);
  g.rotate(-0.35);
  g.scale(1.2, 1.2);
  box(g, -5, -14, 10, 30, 5);
  done(g, "#fff");
  box(g, -7, 8, 28, 24, 9);
  done(g, "#fff");
  for (const q of [5, 12]) line(g, [q, 9, q, 17]);
  box(g, -5, -14, 10, 26, 5);
  g.fillStyle = "#fff";
  g.fill();
  g.restore();
};

/* ---------- small signs, about 24 big, the middle at x, y ---------- */
export type Sign =
  | "horde"
  | "tunnel"
  | "hill"
  | "snow"
  | "bridge"
  | "tree"
  | "station"
  | "waits"
  | "above"
  | "sea"
  | "goal"
  | "coal"
  | "food"
  | "repair"
  | "door"
  | Kind;
export const sign = (g: G, k: Sign, x: number, y: number, s = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (k === "horde") {
    oval(g, 0, 0, 9.4, 9);
    done(g, C.dead, 2);
    for (const q of [-3.6, 3.6]) {
      oval(g, q, -1, 2.8);
      done(g, "#fff4d8", 1.4);
      g.fillStyle = C.red;
      oval(g, q, -1, 1.1);
      g.fill();
    }
    line(g, [-4, 5, 4, 5], C.ink, 2.4);
  }
  if (k === "tunnel") {
    g.beginPath();
    g.arc(0, 1, 11, Math.PI, 0);
    g.lineTo(11, 9);
    g.lineTo(-11, 9);
    g.closePath();
    done(g, "#9a8fb4", 2);
    g.beginPath();
    g.arc(0, 2.5, 6, Math.PI, 0);
    g.lineTo(6, 9);
    g.lineTo(-6, 9);
    g.closePath();
    done(g, C.ink, 1.6);
  }
  if (k === "hill") {
    poly(g, [-12, 9, 12, 9, 12, -8]);
    done(g, "#c9a06a", 2);
    line(g, [-7, 1, 3, -6, -2, -7, 3, -6, 2, -1], "#fff", 2.2);
  }
  if (k === "snow")
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + 0.52;
      line(g, [Math.cos(a) * 10, Math.sin(a) * 10, -Math.cos(a) * 10, -Math.sin(a) * 10], C.ink, 5);
      line(g, [Math.cos(a) * 10, Math.sin(a) * 10, -Math.cos(a) * 10, -Math.sin(a) * 10], "#e4f6ff", 2.8);
    }
  if (k === "bridge") {
    line(g, [-12, -3, 12, -3], C.ink, 6);
    line(g, [-12, -3, 12, -3], C.woodL, 3);
    for (const q of [-8, 0, 8]) line(g, [q, 0, q + (q ? -q / 8 : 0) * 2, 9], C.woodD, 3);
    line(g, [-2, -7, 2, -3, -1, 1], C.red, 2.4);
  }
  if (k === "above") {
    /* a footbridge, and two heads that look down from it */
    for (const q of [-4, 4]) {
      oval(g, q, -7, 4.2);
      done(g, C.dead, 1.6);
      g.fillStyle = C.red;
      oval(g, q, -7, 1.3);
      g.fill();
    }
    for (const q of [-9, 9]) line(g, [q, -1, q, 10], C.ink, 4.6);
    line(g, [-12, -1, 12, -1], C.ink, 6);
    line(g, [-12, -1, 12, -1], "#e0609a", 3);
    line(g, [0, 3, 0, 9, -3, 6, 0, 9, 3, 6], "#fff", 2);
  }
  if (k === "tree") {
    limb(g, [-11, 6, 9, -3], C.woodD, 5);
    for (const [a, b] of [
      [8, -6],
      [2, -5],
      [11, 1],
    ]) {
      oval(g, a, b, 5.4);
      done(g, "#5da24f", 1.8);
    }
  }
  if (k === "waits") {
    /* somebody with one arm up */
    limb(g, [-2.6, 5, -2.6, 10], "#5b3a7c", 2.6);
    limb(g, [2.6, 5, 2.6, 10], "#5b3a7c", 2.6);
    limb(g, [4, -1, 9, -9], "#e0609a", 2.4);
    limb(g, [-4, -1, -7, 4], "#e0609a", 2.4);
    box(g, -5, -3, 10, 9, 3.5);
    done(g, "#e0609a", 1.8);
    oval(g, 0, -7.4, 4.8);
    done(g, "#f3c19b", 1.8);
  }
  if (k === "station") {
    box(g, -10, -4, 20, 13, 2);
    done(g, "#ffe2a0", 2);
    poly(g, [-13, -3, 0, -12, 13, -3]);
    done(g, C.red, 2);
    box(g, -3, 1, 6, 8, 1);
    done(g, C.ink, 1);
  }
  if (k === "sea") {
    oval(g, 0, 0, 10);
    done(g, "#ffd36a", 2);
    g.save();
    oval(g, 0, 0, 9);
    g.clip();
    g.fillStyle = "#3fa3d8";
    g.fillRect(-12, 1, 24, 12);
    line(g, [-9, 4.5, -5, 3, -1, 4.5, 3, 3, 8, 4.5], "#fff", 1.6);
    g.restore();
  }
  if (k === "goal") {
    line(g, [-6, 10, -6, -11], C.ink, 4.6);
    line(g, [-6, 10, -6, -11], "#fff", 1.8);
    poly(g, [-4, -11, 11, -6, -4, 0]);
    done(g, C.gold, 2);
  }
  if (k === "coal")
    for (const [a, b, r] of [
      [-6, 4, 6],
      [6, 4, 6],
      [0, -4, 6.5],
    ]) {
      oval(g, a, b, r, r * 0.86);
      done(g, "#3a3152", 2);
      line(g, [a - 2, b - 2, a + 1, b - 3], "#8d84b4", 1.6);
    }
  if (k === "food") {
    g.beginPath();
    g.arc(0, -1, 10.5, 0, Math.PI);
    g.closePath();
    done(g, "#5aa0d8", 2);
    oval(g, 0, -1.5, 10.5, 3.6);
    done(g, "#ff9d4a", 2);
    line(g, [-3, -8, -2, -11, -4, -13], "#fff", 1.8);
    line(g, [3, -8, 4, -11, 2, -13], "#fff", 1.8);
  }
  if (k === "repair" || k === "workshop") {
    g.rotate(0.7);
    line(g, [0, -5, 0, 10], C.ink, 6);
    line(g, [0, -5, 0, 10], C.woodL, 3);
    box(g, -8, -11, 16, 7.5, 2);
    done(g, "#c6ccdf", 2);
  }
  if (k === "beds") {
    box(g, -11, 0, 22, 6, 2);
    done(g, C.wood, 2);
    box(g, -9, -6, 8, 6, 2);
    done(g, "#fff", 1.6);
    box(g, -1, -5, 11, 6, 2);
    done(g, C.red, 1.6);
    words(g, "z", 7, -7, 12, "#fff", 3);
  }
  if (k === "kitchen") {
    box(g, -9, -5, 18, 13, [2, 2, 6, 6]);
    done(g, "#c6ccdf", 2);
    line(g, [-12, -2, -9, -2], C.ink, 3);
    line(g, [12, -2, 9, -2], C.ink, 3);
    line(g, [-10, -7, 10, -7], C.ink, 4);
  }
  if (k === "gun") {
    box(g, -13, -5, 17, 7, 2);
    done(g, C.ironL, 2);
    box(g, 0, -7, 11, 12, 4);
    done(g, "#7f9a5a", 2);
    box(g, 0, 5, 11, 4, 1);
    done(g, C.iron, 1.8);
  }
  if (k === "door") {
    /* a broom */
    g.rotate(0.6);
    line(g, [0, -12, 0, 4], C.ink, 5.4);
    line(g, [0, -12, 0, 4], C.woodL, 2.6);
    box(g, -7, 2, 14, 10, 2);
    done(g, "#f0d27a", 2);
  }
  if (k === "garden") {
    line(g, [0, 4, 0, -7], "#3f7d44", 3);
    oval(g, -5, -5, 5, 3, 0.5);
    done(g, "#8fd06a", 1.6);
    oval(g, 5, -7, 5, 3, -0.5);
    done(g, "#8fd06a", 1.6);
    box(g, -8, 3, 16, 7, 2);
    done(g, C.wood, 2);
  }
  if (k === "engine") {
    box(g, -4, -5, 15, 11, [3, 7, 2, 2]);
    done(g, "#3f5f9c", 2);
    box(g, -11, -9, 9, 15, 2);
    done(g, "#a8564e", 2);
    box(g, 5, -11, 4, 6, 1);
    done(g, C.iron, 1.6);
    for (const q of [-6, 1, 8]) {
      oval(g, q, 7, 3);
      done(g, C.iron, 1.6);
    }
  }
  g.restore();
};
