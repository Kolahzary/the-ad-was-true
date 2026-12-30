// The people of the court, from the waist up, with faces that change. The point 0,0 is the middle of the lower edge.
import { C, box, curve, done, line, oval, poly, rod, spot } from "./brush.ts";
import type { G } from "./brush.ts";
import type { Colour, Mood, Who } from "./week.ts";
export const DYE: Record<Colour, [string, string]> = {
  red: ["#e2483d", "#ae2c2f"],
  blue: ["#3f86e0", "#2a5cab"],
  green: ["#4fae57", "#317d42"],
  yellow: ["#ffcf3a", "#d9990f"],
};
export const SKIN = ["#ffdcc0", "#f0bd92", "#c98a5b", "#8a5636", "#5f3a27"];
export const HAIR = ["#2a1c1c", "#6b3d22", "#c9702e", "#e9c25a", "#d8d4de"];
export const CUTS = 6;
export interface Look {
  skin: number;
  hair: number;
  cut: number;
}
/* ---------- faces ---------- */
interface Face {
  /** brows: slant and height; eyes: how far open; looks aside */
  slant: number;
  up: number;
  eye: number;
  mouth: "flat" | "smile" | "open" | "frown" | "shout" | "o" | "smirk" | "small";
  look?: number;
}
const FACES: Record<Mood, Face> = {
  calm: { slant: 0, up: 0, eye: 1, mouth: "flat" },
  glad: { slant: -0.12, up: -3, eye: 1, mouth: "smile" },
  laugh: { slant: -0.2, up: -5, eye: 0, mouth: "open" },
  cross: { slant: 0.36, up: 3, eye: 0.7, mouth: "frown" },
  rage: { slant: 0.58, up: 4, eye: 1.12, mouth: "shout" },
  shock: { slant: -0.25, up: -9, eye: 1.4, mouth: "o" },
  sly: { slant: 0.16, up: 0, eye: 0.55, mouth: "smirk", look: 1 },
  sad: { slant: -0.5, up: -1, eye: 0.75, mouth: "small" },
  tired: { slant: -0.2, up: 2, eye: 0.36, mouth: "flat" },
};
interface Features {
  brow: string;
  /** thickness of the brows */
  bw?: number;
  nose?: "round" | "long" | "small" | "red";
  lashes?: boolean;
  cheeks?: string;
  bags?: boolean;
  /** Distance between the eyes, and how far down the mouth is. */
  gap?: number;
  low?: number;
  noMouth?: boolean;
  shade: string;
}
/** talk: 0 to 1, how far the mouth is open for a word. */
export const face = (g: G, mood: Mood, t: number, talk: number, o: Features) => {
  const f = FACES[mood],
    gap = o.gap ?? 14,
    blink = (t * 0.31 + gap * 0.17) % 1 > 0.965 ? 0.1 : 1;
  if (o.cheeks) for (const s of [-1, 1]) (oval(g, s * (gap + 8), 13, 7, 4.6), done(g, o.cheeks, 0));
  for (const s of [-1, 1]) {
    const x = s * gap;
    if (f.eye === 0) curve(g, "M-7 2Q0 -7 7 2", x, 0, null, 3);
    else {
      const h = 7.6 * f.eye * blink;
      oval(g, x, 0, 6.6, Math.max(0.9, h));
      done(g, "#fff", 2);
      if (h > 1.6) {
        g.save();
        oval(g, x, 0, 6.6, h);
        g.clip();
        oval(g, x + (f.look ?? 0) * 2.6, mood === "tired" ? 1.4 : 0.6, 3.6, 4.2);
        done(g, C.ink, 0);
        oval(g, x + (f.look ?? 0) * 2.6 + 1.2, -1, 1.2);
        done(g, "#fff", 0);
        g.restore();
      }
      if (f.eye < 0.8 && blink === 1) {
        /* the lid */
        line(g, [x - 7.5, -h * 0.8, x + 7.5, -h * 0.8], C.ink, 3);
      }
      if (o.lashes) line(g, [x + s * 6, -h * 0.6, x + s * 10.5, -h * 0.6 - 3.6], C.ink, 2.4);
    }
    if (o.bags || mood === "tired") curve(g, "M-5 0Q0 3.500 5 0", x, 10, null, 1.8, o.shade);
    const one = mood === "sly" && s > 0 ? -6 : 0,
      a = f.slant * s;
    g.save();
    g.translate(x, -14 + f.up + one);
    g.rotate(a);
    line(g, [-7.5, 1, 0, -1.4, 7.5, 1], o.brow, o.bw ?? 3.6);
    g.restore();
  }
  const n = o.nose ?? "small";
  if (n === "small") curve(g, "M-3 0Q0 4 4 0", 0, 9, null, 2.4, o.shade);
  else if (n === "long") curve(g, "M1 -9Q9 6 3 9Q-1 11 -4 8", 0, 5, null, 2.6, o.shade);
  else {
    oval(g, 0, 9, 7.5, 6.5);
    done(g, n === "red" ? "#f0776a" : o.shade, 2);
  }
  if (o.noMouth) return;
  g.save();
  g.translate(0, 23 + (o.low ?? 0));
  const w = talk;
  if (w > 0.25 && f.mouth !== "open" && f.mouth !== "shout" && f.mouth !== "o") {
    oval(g, mood === "sly" ? 3 : 0, 0, 7, 2 + w * 5);
    done(g, "#7c1f36", 2.4);
  } else if (f.mouth === "flat") line(g, [-7, 0, 7, mood === "tired" ? 1.6 : 0], C.ink, 2.8);
  else if (f.mouth === "smile") curve(g, "M-10 -3Q0 8 10 -3", 0, 0, null, 3);
  else if (f.mouth === "smirk") curve(g, "M-8 1Q4 4 11 -5", 0, 0, null, 3);
  else if (f.mouth === "small") curve(g, "M-6 3Q0 -3 6 3", 0, 0, null, 2.8);
  else if (f.mouth === "frown") curve(g, "M-9 4Q0 -5 9 4", 0, 0, null, 3);
  else if (f.mouth === "o") (oval(g, 0, 2, 5, 6.5 + w * 2), done(g, "#7c1f36", 2.4));
  else {
    const h = f.mouth === "open" ? 12 + w * 4 : 13 + w * 6;
    curve(
      g,
      f.mouth === "open"
        ? `M-12 -5H12Q11 ${h} 0 ${h}Q-11 ${h} -12 -5Z`
        : `M-9 -4Q0 -10 9 -4L12 ${h - 3}Q0 ${h - 7} -12 ${h - 3}Z`,
      0,
      0,
      "#7c1f36",
      2.6,
    );
    line(g, f.mouth === "open" ? [-9, -3.4, 9, -3.4] : [-6, -5, 6, -5], "#fff", 3.4);
  }
  g.restore();
};

/* ---------- parts ---------- */
export const bust = (g: G, w: number, c: string, neck = 13, h = 104) =>
  curve(
    g,
    `M${-w} 6C${-w - 5} ${-h * 0.62} ${-w * 0.86} ${-h * 0.82} ${-neck} ${-h}H${neck}C${w * 0.86} ${-h * 0.82} ${w + 5} ${-h * 0.62} ${w} 6Z`,
    0,
    0,
    c,
    3,
  );
export const neck = (g: G, c: string, w = 13) => (box(g, -w, -122, w * 2, 26, 4), done(g, c, 2.6));
export const head = (g: G, c: string, rx = 34, ry = 39) => (oval(g, 0, 0, rx, ry), done(g, c, 3));
export const ears = (g: G, c: string, x = 34) => {
  for (const s of [-1, 1]) (oval(g, s * x, 3, 6, 9), done(g, c, 2.6));
};
export const arms = (g: G, w: number, c: string) => {
  /* the lines where the arms are */
  for (const s of [-1, 1]) line(g, [s * (w - 17), 4, s * (w - 20), -44], c, 2.6);
};
export const hand = (g: G, x: number, y: number, c: string, r = 9) => (oval(g, x, y, r, r * 0.9), done(g, c, 2.6));

export interface Pose {
  mood: Mood;
  t: number;
  talk: number;
  /** The General's colour. */
  sash?: Colour;
  coat?: Colour | "";
  look?: Look;
}
/* ---------- everybody ---------- */
export const HY = -146;
const queen = (g: G, p: Pose) => {
  const skin = "#ffd9c2";
  /* hair behind: a tower */
  curve(g, "M-44 8C-58 -30 -46 -74 0 -78C46 -74 58 -30 44 8Z", 0, HY, "#e9e4f2", 3);
  bust(g, 72, C.purple);
  arms(g, 72, C.purpleD);
  curve(g, "M-22 -98Q0 -40 22 -98", 0, 0, "#f7d9e8", 2.6);
  neck(g, skin, 11);
  /* the fur collar */
  curve(
    g,
    "M-60 -62C-56 -96 -30 -104 -14 -102C-12 -78 -4 -62 0 -54C4 -62 12 -78 14 -102C30 -104 56 -96 60 -62C40 -50 16 -38 0 -34C-16 -38 -40 -50 -60 -62Z",
    0,
    0,
    C.white,
    3,
  );
  for (const [x, y] of [
    [-42, -72],
    [-26, -84],
    [-22, -56],
    [42, -72],
    [26, -84],
    [22, -56],
    [0, -44],
  ])
    line(g, [x, y, x, y + 5], C.ink, 3);
  oval(g, 0, -96, 6, 7);
  done(g, "#3f86e0", 2.4);
  g.save();
  g.translate(0, HY + (p.mood === "rage" ? Math.sin(p.t * 40) * 1.2 : 0));
  head(g, skin, 33, 37);
  curve(
    g,
    "M-35 -6C-34 -32 -18 -42 0 -36C18 -42 34 -32 35 -6C26 -14 22 -24 0 -24C-22 -24 -26 -14 -35 -6Z",
    0,
    0,
    "#f5f1fb",
    2.8,
  );
  curve(g, "M-26 -46Q0 -62 26 -46M-34 -28Q-44 -44 -30 -58", 0, 0, null, 2, "#b9aed0");
  face(g, p.mood, p.t, p.talk, { brow: "#8b7da6", nose: "long", lashes: true, cheeks: "#ffb3a8", shade: "#d08d7c" });
  for (const s of [-1, 1]) (oval(g, s * 35, 16, 4, 5.5), done(g, "#52d0c0", 2));
  /* the crown, never quite straight */
  g.translate(2, -66);
  g.rotate(p.mood === "laugh" ? 0.16 + Math.sin(p.t * 16) * 0.05 : 0.1);
  curve(g, "M-26 12L-30 -16L-15 -4L0 -24L15 -4L30 -16L26 12Q0 18 -26 12Z", 0, 0, C.gold, 3);
  for (const [x, y, c] of [
    [-30, -17, "#e2483d"],
    [0, -25, "#3f86e0"],
    [30, -17, "#e2483d"],
  ] as const)
    (oval(g, x, y, 4), done(g, c, 2));
  line(g, [-24, 6, 0, 10, 24, 6], C.goldD, 3);
  g.restore();
};
const general = (g: G, p: Pose) => {
  const skin = "#f7b99a",
    [a, b] = DYE[p.sash ?? "red"];
  bust(g, 92, "#3d4263", 18, 106);
  arms(g, 92, "#2a2d48");
  neck(g, skin, 18);
  curve(g, "M-26 -108H26V-90Q0 -80 -26 -90Z", 0, 0, C.gold, 3);
  /* the sash */
  g.save();
  poly(g, [-62, -88, -36, -98, 74, 6, 34, 6]);
  done(g, a, 3);
  line(g, [-52, -88, 44, 4], b, 3);
  g.restore();
  for (const s of [-1, 1]) {
    curve(g, "M-24 0C-22 -16 22 -16 24 0Z", s * 72, -74, C.gold, 3);
    for (let i = -2; i < 3; i++) line(g, [s * 72 + i * 9, -73, s * 72 + i * 10, -62], C.goldD, 4);
  }
  for (let i = 0; i < 5; i++) {
    const x = 26 + (i % 3) * 17 + (i > 2 ? 8 : 0),
      y = -58 + (i > 2 ? 26 : 0);
    box(g, x - 4, y - 11, 8, 11, 1);
    done(g, ["#e2483d", "#4fae57", "#3f86e0"][i % 3], 2);
    oval(g, x, y + 4, 6);
    done(g, C.gold, 2.2);
  }
  g.save();
  g.translate(0, HY - 2 + (p.mood === "rage" ? Math.sin(p.t * 44) * 1.6 : 0));
  ears(g, skin, 40);
  head(g, p.mood === "rage" ? "#f28a74" : skin, 40, 41);
  face(g, p.mood, p.t, p.talk, {
    brow: "#f1edf5",
    bw: 7,
    nose: "red",
    cheeks: "#f0917c",
    gap: 15,
    noMouth: true,
    shade: "#c9785f",
  });
  /* the mouth is somewhere below all that */
  const open = p.mood === "rage" || p.mood === "laugh" ? 9 : p.talk * 7;
  if (open > 2) (oval(g, 0, 27, 10, open), done(g, "#7c1f36", 2.6));
  const lift = p.mood === "laugh" || p.mood === "glad" ? -7 : p.mood === "sad" || p.mood === "tired" ? 8 : 0;
  curve(
    g,
    `M0 13C-12 10 -26 16 -34 ${12 + lift}C-44 ${8 + lift} -52 ${14 + lift} -50 ${2 + lift}C-60 ${22 + lift} -36 34 -20 29C-10 27 -4 23 0 20C4 23 10 27 20 29C36 34 60 ${22 + lift} 50 ${2 + lift}C52 ${14 + lift} 44 ${8 + lift} 34 ${12 + lift}C26 16 12 10 0 13Z`,
    0,
    0,
    "#fbf8ff",
    2.8,
  );
  /* the hat */
  curve(g, "M-56 -20C-40 -34 -34 -66 0 -68C34 -66 40 -34 56 -20C36 -30 -36 -30 -56 -20Z", 0, 0, "#3d4263", 3);
  line(g, [-48, -26, 0, -35, 48, -26], C.gold, 4);
  oval(g, 0, -48, 8);
  done(g, a, 2.6);
  const w = Math.sin(p.t * 2) * 3;
  curve(g, `M4 -62C10 -92 40 -100 ${54 + w} -84C44 -84 46 -74 34 -72C30 -62 14 -62 4 -62Z`, 0, 0, C.white, 2.8);
  g.restore();
};
const duke = (g: G, p: Pose) => {
  const skin = "#f3e2cf",
    grey = "#6d7488";
  bust(g, 58, grey, 12, 108);
  arms(g, 58, "#4d5366");
  poly(g, [-14, -106, 14, -106, 0, -40]);
  done(g, "#efe9f7", 2.6);
  curve(g, "M0 -92C-14 -100 -14 -80 0 -88C14 -80 14 -100 0 -92Z", 0, 0, "#8e2f6b", 2.4);
  neck(g, skin, 10);
  /* a collar as high as his opinion of himself */
  curve(
    g,
    "M-12 -104C-34 -108 -42 -126 -46 -146C-28 -134 -14 -124 -8 -106ZM12 -104C34 -108 42 -126 46 -146C28 -134 14 -124 8 -106Z",
    0,
    0,
    "#8b93a8",
    2.8,
  );
  g.save();
  g.translate(0, HY - 8);
  g.rotate(p.mood === "sly" ? 0.07 : 0);
  ears(g, skin, 27);
  curve(
    g,
    "M-27 -12C-28 -34 -16 -44 0 -44C16 -44 28 -34 27 -12C26 14 14 34 0 42C-14 34 -26 14 -27 -12Z",
    0,
    0,
    skin,
    3,
  );
  curve(
    g,
    "M-29 -6C-34 -34 -20 -54 4 -52C24 -52 33 -32 29 -6C25 -16 22 -28 0 -30C-18 -28 -25 -18 -29 -6ZM0 -30L0 -20L-8 -30Z",
    0,
    0,
    "#1f1a2e",
    2.8,
  );
  curve(g, "M-14 -44Q2 -48 16 -40", 0, 0, null, 2.4, "#6a6488");
  face(g, p.mood, p.t, p.talk, { brow: "#1f1a2e", nose: "long", gap: 12, shade: "#b8977e", bw: 3 });
  curve(g, "M-5 33Q0 30 5 33L0 52Z", 0, 0, "#1f1a2e", 2);
  curve(g, "M-2 17Q-12 14 -17 20M2 17Q12 14 17 20", 0, 0, null, 2.6, "#1f1a2e");
  g.restore();
  /* fingertips on fingertips */
  const k = Math.sin(p.t * 3) * 1.5;
  for (const s of [-1, 1]) {
    curve(g, `M${s * 44} 6L${s * 26} -18L${s * (8 + k)} -30L${s * 14} -8L${s * 30} 6Z`, 0, 0, grey, 2.6);
    for (let i = 0; i < 3; i++) rod(g, [s * (10 + k), -24 + i * 6, s * (1 + k * 0.5), -34 + i * 7], skin, 3.4);
  }
};
const marta = (g: G, p: Pose) => {
  const skin = SKIN[3];
  bust(g, 82, "#e8a13c", 15, 102);
  arms(g, 82, "#b87420");
  curve(g, "M-42 6V-62Q0 -46 42 -62V6Z", 0, 0, C.white, 3);
  line(g, [-42, -62, -24, -96], C.white, 7);
  line(g, [42, -62, 24, -96], C.white, 7);
  neck(g, skin, 15);
  g.save();
  g.translate(0, HY);
  ears(g, skin, 38);
  head(g, skin, 38, 37);
  face(g, p.mood, p.t, p.talk, {
    brow: "#2a1c1c",
    bw: 4.4,
    nose: "round",
    cheeks: "#a8603f",
    gap: 15,
    shade: "#6b3f26",
  });
  curve(
    g,
    "M-38 -18C-62 -30 -56 -62 -30 -58C-24 -78 24 -78 30 -58C56 -62 62 -30 38 -18C16 -26 -16 -26 -38 -18Z",
    0,
    0,
    C.white,
    3,
  );
  curve(g, "M-37 -14Q0 -28 37 -14L36 -24Q0 -38 -36 -24Z", 0, 0, "#efe6d2", 2.6);
  g.restore();
  /* the ladle conducts */
  const a = Math.sin(p.t * (p.talk > 0 ? 5 : 1.4)) * 0.12;
  g.save();
  g.translate(74, -16);
  g.rotate(0.2 + a);
  rod(g, [0, 10, 0, -58], C.ironL, 5);
  oval(g, 0, -66, 13, 10);
  done(g, C.iron, 2.8);
  hand(g, 0, 0, skin, 12);
  g.restore();
};
const tilda = (g: G, p: Pose) => {
  const skin = SKIN[0];
  curve(g, "M-40 40C-54 0 -44 -40 0 -44C44 -40 54 0 40 40Z", 0, HY + 4, HAIR[2], 3);
  bust(g, 66, "#4aa6a0", 13, 102);
  arms(g, 66, "#2d7975");
  curve(g, "M-34 6V-58H34V6Z", 0, 0, "#f3ead2", 3);
  curve(g, "M-14 -100Q0 -76 14 -100", 0, 0, skin, 2.6);
  neck(g, skin, 12);
  g.save();
  g.translate(0, HY);
  head(g, skin, 34, 38);
  face(g, p.mood, p.t, p.talk, { brow: "#9c5122", cheeks: "#ffb09a", shade: "#d08a6a", lashes: true });
  for (const [x, y] of [
    [-14, 13],
    [-9, 16],
    [-18, 17],
    [14, 13],
    [9, 16],
    [18, 17],
  ])
    (oval(g, x, y, 1.3), done(g, "#c9702e", 0));
  /* headscarf */
  curve(g, "M-37 -4C-40 -46 40 -46 37 -4C26 -20 -26 -20 -37 -4Z", 0, 0, "#e2483d", 3);
  for (const [x, y] of [
    [-22, -20],
    [-6, -28],
    [11, -27],
    [25, -17],
    [2, -18],
  ])
    (oval(g, x, y, 2.6), done(g, "#fff", 0));
  curve(g, "M34 -10C50 -22 58 -8 46 -4C58 4 48 16 36 0Z", 0, 0, "#e2483d", 2.6);
  curve(g, "M-37 0C-44 14 -30 22 -34 34", 0, 0, null, 6, HAIR[2]);
  g.restore();
};
const jory = (g: G, p: Pose) => {
  const skin = SKIN[2];
  bust(g, 62, "#f0e3c4", 12, 102);
  curve(g, "M-58 6C-60 -50 -50 -80 -18 -98L-10 -40L-14 6ZM58 6C60 -50 50 -80 18 -98L10 -40L14 6Z", 0, 0, "#8a5a3c", 3);
  neck(g, skin, 12);
  curve(g, "M-18 -102L0 -86L18 -102L12 -80L-12 -80Z", 0, 0, "#4fae57", 2.6);
  g.save();
  g.translate(0, HY);
  ears(g, skin, 33);
  head(g, skin, 33, 37);
  face(g, p.mood, p.t, p.talk, { brow: "#3a2418", nose: "small", cheeks: "#d9875a", shade: "#8f5a38" });
  curve(
    g,
    "M-36 -4C-46 -40 -20 -56 -6 -48C2 -60 32 -54 34 -38C44 -30 40 -14 35 -4C32 -14 28 -22 20 -26C8 -16 -10 -20 -20 -28C-26 -22 -32 -14 -36 -4Z",
    0,
    0,
    "#3a2418",
    3,
  );
  for (const [x, y, a] of [
    [-14, -46, -0.5],
    [10, -48, 0.4],
    [26, -36, 0.9],
  ])
    line(g, [x, y, x + Math.sin(a) * 17, y - Math.cos(a) * 14], C.gold, 3);
  g.restore();
};
const fennel = (g: G, p: Pose) => {
  const skin = SKIN[1];
  bust(g, 64, "#6f8f4a", 12, 100);
  arms(g, 64, "#4d6a30");
  line(g, [-30, -80, -24, 6], "#8a5a3c", 8);
  line(g, [30, -80, 24, 6], "#8a5a3c", 8);
  neck(g, skin, 12);
  g.save();
  g.translate(0, HY + 2);
  ears(g, skin, 33);
  head(g, skin, 33, 36);
  curve(g, "M-33 4C-40 40 -18 58 0 58C18 58 40 40 33 4C24 18 12 12 0 13C-12 12 -24 18 -33 4Z", 0, 0, "#f4f0f8", 2.8);
  face(g, p.mood, p.t, p.talk, { brow: "#f4f0f8", bw: 5, nose: "round", low: 4, shade: "#cf9468" });
  curve(g, "M-58 -14C-34 -26 34 -26 58 -14C60 -4 -60 -4 -58 -14Z", 0, -4, "#e8c25a", 3);
  curve(g, "M-32 -22C-32 -58 32 -58 32 -22Q0 -30 -32 -22Z", 0, 0, "#e8c25a", 3);
  line(g, [-31, -25, 0, -31, 31, -25], "#b8543c", 6);
  g.restore();
  for (const s of [-1, 1]) {
    hand(g, s * 40, -14, skin, 12);
    box(g, s * 40 - 6, -20, 12, 6, 2);
    done(g, "#ffe9d2", 1.8);
  }
};
const pim = (g: G, p: Pose) => {
  const skin = SKIN[0];
  g.save();
  g.scale(0.84, 0.84);
  bust(g, 52, "#6d7488", 11, 98);
  arms(g, 52, "#4d5366");
  neck(g, skin, 10);
  curve(g, "M-42 -86C-30 -112 30 -112 42 -86C28 -70 -28 -70 -42 -86Z", 0, 0, C.white, 3);
  g.save();
  g.translate(0, HY + 8);
  ears(g, skin, 36);
  head(g, skin, 36, 36);
  face(g, p.mood, p.t, p.talk, { brow: "#7a4a22", cheeks: "#ffb3a0", gap: 14, shade: "#d08a6a" });
  curve(g, "M-39 4C-46 -56 46 -56 39 4C34 -2 32 -12 30 -16Q0 -10 -30 -16C-32 -12 -34 -2 -39 4Z", 0, 0, "#c98a3c", 3);
  g.restore();
  /* the pencil behind the ear */
  line(g, [30, -146, 50, -172], C.ink, 8);
  line(g, [30, -146, 49, -171], C.gold, 4.6);
  g.restore();
};
/** Lord Biscuit. */
export const dog = (g: G, x: number, y: number, t: number, glad = false) => {
  g.save();
  g.translate(x, y);
  const w = Math.sin(t * (glad ? 16 : 3)) * (glad ? 7 : 2);
  curve(g, `M26 -14C40 -18 ${44 + w} -34 ${38 + w} -40`, 0, 0, null, 8, C.ink);
  curve(g, `M26 -14C40 -18 ${44 + w} -34 ${38 + w} -40`, 0, 0, null, 4, "#e6b26a");
  curve(g, "M-20 0C-26 -30 28 -34 32 0Z", 0, 0, "#e6b26a", 3);
  oval(g, -16, -32, 19, 17);
  done(g, "#f0c685", 3);
  oval(g, -21, -25, 10, 7.5);
  done(g, "#fff1d6", 2);
  oval(g, -23, -28, 3.6, 2.8);
  done(g, C.ink, 0);
  const blink = (t * 0.23) % 1 > 0.96;
  for (const q of [-23, -9])
    blink ? line(g, [q - 3, -36, q + 3, -36], C.ink, 2) : (oval(g, q, -36, 2.6), done(g, C.ink, 0));
  curve(g, "M-32 -42C-46 -40 -42 -18 -34 -22ZM-2 -44C14 -44 10 -18 2 -24Z", 0, 0, "#b9793f", 2.8);
  curve(g, "M-14 -14L-24 -20V-8ZM-14 -14L-4 -20V-8Z", 0, 0, "#e2483d", 2.2);
  g.restore();
};
/* ---------- you ---------- */
const cutBack = (g: G, k: number, c: string) => {
  if (k === 0) curve(g, "M-40 42C-52 0 -44 -42 0 -46C44 -42 52 0 40 42Q0 54 -40 42Z", 0, 0, c, 3);
  else if (k === 1) for (const s of [-1, 1]) (oval(g, s * 38, -26, 15), done(g, c, 3));
  else if (k === 3) curve(g, "M30 -30C64 -34 60 20 44 48C40 24 34 10 26 -6Z", 0, 0, c, 3);
  else if (k === 4)
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (0.94 + (i / 10) * 1.12);
      oval(g, Math.cos(a) * 36, Math.sin(a) * 38 + 2, 14);
      done(g, c, 3);
    }
};
const cutFront = (g: G, k: number, c: string) => {
  if (k === 0) curve(g, "M-36 0C-40 -46 40 -46 36 0C30 -12 26 -20 8 -26C-4 -16 -28 -14 -36 0Z", 0, 0, c, 3);
  else if (k === 1) curve(g, "M-35 -4C-38 -46 38 -46 35 -4C28 -20 14 -26 0 -28C-14 -26 -28 -20 -35 -4Z", 0, 0, c, 3);
  else if (k === 2)
    curve(
      g,
      "M-36 -4C-44 -30 -30 -50 -8 -48C10 -58 38 -44 36 -4C32 -14 30 -20 26 -24C10 -20 -8 -20 -24 -28C-30 -20 -34 -12 -36 -4Z",
      0,
      0,
      c,
      3,
    );
  else if (k === 3) curve(g, "M-35 -2C-38 -46 38 -46 35 -2C26 -12 24 -22 16 -28C0 -18 -24 -20 -35 -2Z", 0, 0, c, 3);
  else if (k === 4) {
    for (let i = 0; i < 6; i++) (oval(g, -27 + i * 10.8, -32 - Math.sin((i / 5) * Math.PI) * 5, 9.5), done(g, c, 2.6));
  } else {
    /* a scarf around the head */
    curve(g, "M-38 26C-52 -14 -40 -48 0 -50C40 -48 52 -14 38 26C40 -8 28 -28 0 -30C-28 -28 -40 -8 -38 26Z", 0, 0, c, 3);
    curve(g, "M-38 24C-26 44 26 44 38 24C40 60 -40 60 -38 24Z", 0, 0, c, 3);
  }
};
const you = (g: G, p: Pose) => {
  const k = p.look ?? { skin: 1, hair: 1, cut: 2 },
    skin = SKIN[k.skin],
    hair = HAIR[k.hair],
    [a, b] = p.coat ? DYE[p.coat] : ["#d9c9a8", "#a8946c"],
    shade = ["#d08a6a", "#c08455", "#8f5a38", "#5f3a22", "#3c2418"][k.skin];
  g.save();
  g.translate(0, HY);
  cutBack(g, k.cut, hair);
  g.restore();
  bust(g, 62, a, 13, 102);
  arms(g, 62, b);
  neck(g, skin, 12);
  if (p.coat) {
    curve(g, "M-26 -98L0 -60L26 -98L34 -84L0 -36L-34 -84Z", 0, 0, b, 2.8);
    for (let i = 0; i < 3; i++) (oval(g, 0, -28 + i * 14, 3.6), done(g, C.gold, 2));
  } else {
    curve(g, "M-30 6V-52Q0 -44 30 -52V6Z", 0, 0, C.white, 2.8);
    curve(g, "M-22 -100L0 -84L22 -100L16 -78H-16Z", 0, 0, C.white, 2.8);
  }
  g.save();
  g.translate(0, HY);
  if (k.cut !== 5) ears(g, skin, 33);
  head(g, skin, 33, 37);
  face(g, p.mood, p.t, p.talk, {
    brow: k.hair === 4 ? "#9a94a8" : hair,
    cheeks: k.skin < 3 ? "rgba(240,110,90,.35)" : "rgba(190,80,50,.35)",
    shade,
  });
  cutFront(g, k.cut, hair);
  g.restore();
};
/** You from behind, small: so that you see the coat you are standing there in. bow: 0 to 1. */
export const back = (g: G, x: number, y: number, bow: number, p: Pose) => {
  const k = p.look ?? { skin: 1, hair: 1, cut: 2 },
    [a, b] = p.coat ? DYE[p.coat] : ["#d9c9a8", "#a8946c"],
    hair = HAIR[k.hair];
  g.save();
  g.translate(x, y + bow * 96);
  g.scale(0.92, 0.92);
  bust(g, 60, a, 13, 100);
  arms(g, 60, b);
  line(g, [0, -70, 0, 6], b, 2.6);
  curve(g, "M-24 -98Q0 -80 24 -98L28 -86Q0 -66 -28 -86Z", 0, 0, b, 2.6);
  g.translate(0, HY + 6 + bow * 34);
  if (k.cut !== 5) ears(g, SKIN[k.skin], 33);
  if (k.cut === 1 || k.cut === 4) cutBack(g, k.cut, hair);
  oval(g, 0, 0, 35, 39);
  done(g, hair, 3);
  if (k.cut === 0) curve(g, "M-36 0C-46 30 -40 44 -38 46Q0 58 38 46C40 44 46 30 36 0Z", 0, 0, hair, 3);
  if (k.cut === 2) curve(g, "M-26 26Q0 42 26 26", 0, 0, null, 2.4, "rgba(0,0,0,.3)");
  if (k.cut === 3) {
    curve(g, "M-9 -4C-16 30 -10 56 0 66C10 56 16 30 9 -4Z", 0, 0, hair, 3);
    line(g, [-9, 0, 9, 0], "#e2483d", 6);
  }
  if (k.cut === 5) curve(g, "M-34 10C-44 40 -40 50 -46 58Q0 74 46 58C40 50 44 40 34 10Z", 0, 0, hair, 3);
  if (k.cut === 4)
    for (let i = 0; i < 12; i++)
      (oval(g, spot(i, 1) * 50 - 25, spot(i, 2) * 54 - 28, 6), done(g, "rgba(0,0,0,.14)", 0));
  g.restore();
};
/** The people across the river are in folk.ts and are added from there. */
export const DRAW: Partial<Record<Who, (g: G, p: Pose) => void>> = {
  queen,
  general,
  duke,
  marta,
  tilda,
  jory,
  fennel,
  pim,
  you,
};
export const person = (g: G, who: Who, x: number, y: number, size: number, p: Pose) => {
  g.save();
  g.translate(x, y);
  g.scale(size, size * (1 + Math.sin(p.t * 1.9 + x) * 0.006));
  DRAW[who]?.(g, p);
  g.restore();
};
/** Only the head, for the row at the top and for the cards. */
export const bustOf = (g: G, who: Who, x: number, y: number, size: number, p: Pose) => {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.translate(0, 146);
  DRAW[who]?.(g, p);
  g.restore();
};
