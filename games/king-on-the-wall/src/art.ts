// Every shape in the game, built from balls, boxes and cones. Vegetables look at the player (+z), the king's people look at them (-z).
import type { Kind } from "./rules";
const T: any = (window as any).THREE,
  PI = Math.PI;
type Part = [any, string, number?, number?, number?, number?, number?, number?, number?, number?, number?];
const box = new T.BoxGeometry(1, 1, 1),
  ball = new T.SphereGeometry(1, 12, 9),
  dot = new T.SphereGeometry(1, 7, 5),
  half = new T.SphereGeometry(1, 12, 5, 0, PI * 2, 0, PI / 2),
  cyl = new T.CylinderGeometry(1, 1, 1, 10),
  cone = new T.ConeGeometry(1, 1, 8),
  cap = new T.CapsuleGeometry(1, 1, 3, 9),
  taper = new T.CylinderGeometry(0.78, 1, 1, 10),
  rock = new T.IcosahedronGeometry(1, 0);
export const slab = box,
  gem = dot,
  disc = new T.CircleGeometry(1, 16).rotateX(-PI / 2);
/** Joins coloured parts into one shape: [geometry, colour, x, y, z, width, height, depth, turn x, turn y, turn z]. */
export const mesh = (parts: Part[]) => {
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [];
  for (const [g0, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
        new T.Vector3(sx, sy, sz),
      ),
    );
    for (const v of g.attributes.position.array) p.push(v);
    for (const v of g.attributes.normal.array) n.push(v);
    const k = new T.Color(col);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  return g;
};
/** The same shape a little fatter. Drawn inside out in dark ink behind it, that gives the outline. */
export const fat = (g: any, w: number) => {
  const o = g.clone(),
    p = o.attributes.position,
    n = o.attributes.normal;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w);
  return o;
};

export const INK = "#2a1631",
  PLUM = "#7b3fc4",
  PLUMD = "#552a91",
  GOLD = "#ffc42e",
  GOLDD = "#d98a08",
  SKIN = "#ffcda6",
  WOOD = "#a56a35",
  WOODD = "#74451f",
  STEEL = "#d5deea",
  CREAM = "#fff6e4",
  LEAF = "#4fb93b",
  LEAFD = "#2e8a35";
const feet = (c: string, w: number, z = 0.05): Part[] => [
  [dot, c, -w, 0.07, z, 0.11, 0.08, 0.15],
  [dot, c, w, 0.07, z, 0.11, 0.08, 0.15],
];
/** Angry eyes, brows and a mouth on the front of something round. */
const face = (y: number, z: number, s = 1, w = 0.13, teeth = true): Part[] => [
  [dot, "#fff", -w * s, y, z, 0.095 * s, 0.105 * s, 0.06 * s],
  [dot, "#fff", w * s, y, z, 0.095 * s, 0.105 * s, 0.06 * s],
  [dot, INK, -w * s * 0.8, y - 0.015 * s, z + 0.05 * s, 0.045 * s],
  [dot, INK, w * s * 0.8, y - 0.015 * s, z + 0.05 * s, 0.045 * s],
  [box, INK, -w * s, y + 0.105 * s, z + 0.03 * s, 0.2 * s, 0.05 * s, 0.07 * s, 0, 0, -0.42],
  [box, INK, w * s, y + 0.105 * s, z + 0.03 * s, 0.2 * s, 0.05 * s, 0.07 * s, 0, 0, 0.42],
  [box, INK, 0, y - 0.17 * s, z + 0.005, 0.21 * s, 0.075 * s, 0.06 * s],
  ...(teeth
    ? [
        [box, "#fff", -0.045 * s, y - 0.155 * s, z + 0.03 * s, 0.045 * s, 0.045 * s, 0.03 * s] as Part,
        [box, "#fff", 0.045 * s, y - 0.155 * s, z + 0.03 * s, 0.045 * s, 0.045 * s, 0.03 * s] as Part,
      ]
    : []),
];
const tuft = (y: number, s = 1, a = LEAF, b = LEAFD): Part[] => [
  [ball, a, 0, y + 0.2 * s, 0, 0.08 * s, 0.25 * s, 0.05 * s],
  [ball, b, -0.12 * s, y + 0.15 * s, 0, 0.075 * s, 0.22 * s, 0.05 * s, 0, 0, 0.6],
  [ball, b, 0.12 * s, y + 0.15 * s, 0, 0.075 * s, 0.22 * s, 0.05 * s, 0, 0, -0.6],
];
const arms = (c: string, w: number, y: number, up = 0.9): Part[] => [
  [cap, c, -w, y, 0.08, 0.05, 0.13, 0.05, -0.5, 0, -up],
  [cap, c, w, y, 0.08, 0.05, 0.13, 0.05, -0.5, 0, up],
];

export const VEG: Record<Kind, any> = {
  turnip: mesh([
    ...feet("#d9c7de", 0.13),
    [ball, "#fbf3ff", 0, 0.36, 0, 0.3, 0.29, 0.28],
    [half, "#b04bc2", 0, 0.41, 0, 0.312, 0.27, 0.292],
    [cone, "#fbf3ff", 0, 0.1, 0, 0.12, 0.16, 0.12, PI],
    ...face(0.37, 0.27),
    ...tuft(0.62),
    ...arms("#e6d3ec", 0.33, 0.33),
  ]),
  radish: mesh([
    ...feet("#ffe3e8", 0.09),
    [ball, "#f0304f", 0, 0.32, 0, 0.23, 0.25, 0.22],
    [ball, "#fff0f2", 0, 0.19, 0, 0.17, 0.15, 0.17],
    ...face(0.35, 0.2, 0.82),
    ...tuft(0.52, 1.05, "#7ed957", "#47ad3b"),
    ...arms("#ffd3da", 0.24, 0.27, 1.3),
  ]),
  cabbage: mesh([
    ...feet("#5b9a3c", 0.15),
    [ball, "#a8dc62", 0, 0.41, 0, 0.33, 0.34, 0.31],
    ...[0, 1, 2, 3, 4].map((i): Part => {
      const a = 0.95 + i * 1.1;
      return [
        half,
        i % 2 ? "#5fae3a" : "#79c447",
        Math.sin(a) * 0.12,
        0.36,
        Math.cos(a) * 0.12 - 0.04,
        0.36,
        0.4,
        0.17,
        0,
        a,
        0,
      ];
    }),
    [half, "#5fae3a", 0, 0.52, -0.05, 0.36, 0.3, 0.3],
    [ball, "#cdee92", 0, 0.8, 0, 0.1, 0.09, 0.1],
    ...face(0.43, 0.3, 1.02),
    ...arms("#5b9a3c", 0.38, 0.35),
  ]),
  onion: mesh([
    ...feet("#c48a35", 0.13),
    [ball, "#e9a93d", 0, 0.36, 0, 0.33, 0.29, 0.3],
    [cone, "#e9a93d", 0, 0.7, 0, 0.16, 0.36, 0.16],
    [ball, "#c67f22", -0.2, 0.37, 0.06, 0.13, 0.26, 0.22],
    [ball, "#c67f22", 0.2, 0.37, 0.06, 0.13, 0.26, 0.22],
    [cone, LEAF, 0.02, 0.93, 0, 0.05, 0.26, 0.05, 0, 0, -0.2],
    [cone, LEAFD, -0.05, 0.9, 0, 0.04, 0.2, 0.04, 0, 0, 0.35],
    ...face(0.37, 0.28),
    ...arms("#d79632", 0.34, 0.31),
  ]),
  shallot: mesh([
    ...feet("#a7527c", 0.08),
    [ball, "#cf6f9e", 0, 0.26, 0, 0.2, 0.2, 0.19],
    [cone, "#cf6f9e", 0, 0.48, 0, 0.1, 0.22, 0.1],
    [cone, LEAF, 0, 0.62, 0, 0.035, 0.16, 0.035],
    ...face(0.27, 0.17, 0.72, 0.13, false),
  ]),
  chilli: mesh([
    ...feet("#8d1010", 0.08),
    [cap, "#ff3b1a", 0, 0.42, 0, 0.17, 0.27, 0.16],
    [cone, "#ff3b1a", 0.05, 0.98, -0.02, 0.14, 0.34, 0.14, 0, 0, -0.35],
    [cone, "#ffd23a", 0.13, 1.17, -0.03, 0.09, 0.26, 0.09, 0, 0, -0.35],
    [cyl, LEAFD, 0, 0.17, 0, 0.18, 0.07, 0.18],
    ...face(0.52, 0.15, 0.8),
    ...arms("#c92107", 0.2, 0.36, 1.4),
  ]),
  bean: mesh([
    [cap, "#2e8a35", -0.09, 0.14, 0.02, 0.045, 0.12, 0.045, -0.3],
    [cap, "#2e8a35", 0.09, 0.14, 0.02, 0.045, 0.12, 0.045, 0.3],
    [dot, "#fff", -0.09, 0.04, 0.1, 0.075, 0.05, 0.12],
    [dot, "#fff", 0.09, 0.04, 0.1, 0.075, 0.05, 0.12],
    [ball, "#8ee04a", 0, 0.42, 0, 0.17, 0.2, 0.16],
    [ball, "#79cf3c", 0.03, 0.7, 0, 0.19, 0.2, 0.17],
    [ball, "#8ee04a", -0.02, 0.97, 0, 0.16, 0.19, 0.15],
    [cone, LEAF, -0.05, 1.2, 0, 0.05, 0.2, 0.05, 0, 0, 0.4],
    [cyl, "#ff4a5e", 0.01, 0.86, 0, 0.185, 0.07, 0.17],
    ...face(0.7, 0.16, 0.8),
    ...arms("#5fb52f", 0.2, 0.55, 1.5),
  ]),
  potato: mesh([
    [dot, "#7d5227", -0.24, 0.1, 0.05, 0.19, 0.12, 0.24],
    [dot, "#7d5227", 0.24, 0.1, 0.05, 0.19, 0.12, 0.24],
    [ball, "#c68b4c", 0, 0.62, 0, 0.56, 0.55, 0.48],
    [ball, "#c68b4c", 0.1, 1, -0.02, 0.4, 0.37, 0.38],
    ...[
      [-0.35, 0.8, 0.31],
      [0.38, 0.45, 0.33],
      [0.3, 1.2, 0.2],
      [-0.2, 0.25, 0.38],
      [-0.13, 1.2, 0.24],
    ].map(([x, y, z]): Part => [dot, "#8f5d2b", x, y, z, 0.065, 0.055, 0.05]),
    ...face(0.86, 0.43, 1.6),
    ...tuft(1.32, 0.7),
    [cap, "#b57a3d", -0.6, 0.62, 0.1, 0.11, 0.22, 0.11, -0.4, 0, -0.5],
    [cap, "#b57a3d", 0.6, 0.66, 0.12, 0.11, 0.22, 0.11, -0.9, 0, 0.5],
    [taper, WOODD, 0.72, 0.95, 0.36, 0.15, 0.85, 0.15, PI + 0.5],
    ...[0, 2, 4].map((i): Part => [
      cone,
      STEEL,
      0.72 + Math.cos(i) * 0.15,
      1.15,
      0.47 + Math.sin(i) * 0.13,
      0.05,
      0.15,
      0.05,
      0,
      0,
      -1.2 + i * 0.6,
    ]),
  ]),
  carrot: mesh([
    ...feet("#e8a400", 0.1),
    [cone, "#ffc21c", 0, 0.42, 0, 0.27, 0.95, 0.25, PI],
    [half, "#ffc21c", 0, 0.88, 0, 0.27, 0.15, 0.25],
    [box, "#d98a08", -0.08, 0.6, 0.18, 0.16, 0.025, 0.04],
    [box, "#d98a08", 0.07, 0.45, 0.13, 0.12, 0.025, 0.04],
    ...face(0.78, 0.2, 0.85),
    ...tuft(0.96, 1.1),
    [ball, "#e6c48f", 0.02, 0.62, -0.36, 0.3, 0.32, 0.26],
    [dot, GOLD, 0, 0.94, -0.36, 0.1],
    [dot, GOLD, 0.12, 0.9, -0.33, 0.09],
  ]),
  boss: mesh([
    [dot, "#b8520c", -0.42, 0.13, 0.1, 0.3, 0.16, 0.36],
    [dot, "#b8520c", 0.42, 0.13, 0.1, 0.3, 0.16, 0.36],
    [ball, "#ff8a1c", 0, 0.92, 0, 0.72, 0.78, 0.72],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Part => {
      const a = (i * PI) / 4 + PI / 8;
      return [ball, i % 2 ? "#ff7a0f" : "#ff962b", Math.sin(a) * 0.52, 0.9, Math.cos(a) * 0.48, 0.46, 0.76, 0.46];
    }),
    [taper, LEAFD, 0, 1.78, 0, 0.16, 0.36, 0.16, 0.15, 0, 0.2],
    ...[0, 1, 2, 3, 4].map((i): Part => [
      cone,
      GOLD,
      Math.sin(i * 1.257) * 0.33,
      1.78,
      Math.cos(i * 1.257) * 0.33,
      0.12,
      0.34,
      0.12,
    ]),
    [cyl, GOLD, 0, 1.62, 0, 0.42, 0.13, 0.42],
    [cone, "#fff3a0", -0.34, 1.1, 0.9, 0.2, 0.26, 0.07, 0, 0, -0.35],
    [cone, "#fff3a0", 0.34, 1.1, 0.9, 0.2, 0.26, 0.07, 0, 0, 0.35],
    [box, INK, -0.36, 1.33, 0.88, 0.46, 0.09, 0.1, 0, 0, -0.42],
    [box, INK, 0.36, 1.33, 0.88, 0.46, 0.09, 0.1, 0, 0, 0.42],
    [box, INK, 0, 0.65, 0.9, 0.92, 0.3, 0.09],
    ...[-0.34, -0.11, 0.11, 0.34].map((x, i): Part => [
      cone,
      "#fff3a0",
      x,
      i % 2 ? 0.6 : 0.7,
      0.95,
      0.1,
      0.2,
      0.06,
      0,
      0,
      i % 2 ? 0 : PI,
    ]),
    ...arms("#b8520c", 1.05, 0.8).map((q): Part => {
      q[5] = 0.13;
      q[6] = 0.3;
      q[7] = 0.13;
      return q;
    }),
  ]),
};
const legs = (c: string): Part[] => [
  [box, c, -0.1, 0.1, 0, 0.13, 0.2, 0.17],
  [box, c, 0.1, 0.1, 0, 0.13, 0.2, 0.17],
];
export const FORK = mesh([
  ...legs("#4b3a63"),
  [cap, CREAM, 0, 0.42, 0, 0.21, 0.17, 0.18],
  [box, PLUM, 0, 0.36, -0.17, 0.27, 0.32, 0.06],
  [box, PLUM, 0, 0.3, 0.02, 0.44, 0.06, 0.38],
  [ball, SKIN, 0, 0.78, 0, 0.18],
  [cyl, "#fff", 0, 0.97, 0, 0.15, 0.17, 0.15],
  [ball, "#fff", 0, 1.1, 0, 0.21, 0.13, 0.2],
  [cap, CREAM, 0.23, 0.45, -0.09, 0.065, 0.11, 0.065, 0.9],
  [cap, CREAM, -0.22, 0.45, -0.09, 0.065, 0.11, 0.065, 0.9],
  [cyl, WOODD, 0.25, 0.47, -0.42, 0.032, 1.1, 0.032, -PI / 2 + 0.12],
  [box, STEEL, 0.25, 0.55, -0.98, 0.27, 0.05, 0.06],
  ...[-0.11, 0, 0.11].map((x): Part => [box, STEEL, 0.25 + x, 0.57, -1.13, 0.042, 0.042, 0.3]),
]);
export const ARCHER = mesh([
  ...legs("#1c6f7a"),
  [cap, "#ffd23f", 0, 0.42, 0, 0.19, 0.17, 0.17],
  [box, WOODD, 0, 0.32, 0, 0.42, 0.06, 0.36],
  [ball, SKIN, 0, 0.77, 0, 0.17],
  [cone, "#23b3a7", 0, 0.98, 0.04, 0.23, 0.36, 0.23, 0.25],
  [cone, "#ff5a43", 0.16, 1.02, 0.06, 0.035, 0.3, 0.035, 0.4, 0, -0.5],
  [cyl, WOODD, -0.1, 0.52, 0.2, 0.07, 0.34, 0.07, 0, 0, 0.35],
  [box, "#fff", -0.17, 0.72, 0.2, 0.05, 0.13, 0.04],
  [new T.TorusGeometry(0.3, 0.028, 5, 10, PI), WOOD, 0.06, 0.5, -0.2, 1, 1, 1, -PI / 2, 0, 0],
  [box, "#fff", 0.06, 0.5, -0.2, 0.6, 0.012, 0.012],
  [cap, "#ffd23f", 0.15, 0.5, -0.14, 0.055, 0.13, 0.055, 1.3],
  [cap, "#ffd23f", -0.13, 0.5, -0.1, 0.055, 0.1, 0.055, 1.3, 0, -0.3],
]);
export const KING = mesh([
  ...legs("#5a2c14"),
  [cap, "#e33b52", 0, 0.48, 0, 0.29, 0.16, 0.25],
  [half, PLUM, 0, 0.17, 0.09, 0.4, 0.62, 0.32],
  [cyl, "#fff", 0, 0.2, 0.09, 0.41, 0.09, 0.33],
  [cyl, "#fff", 0, 0.73, 0.03, 0.24, 0.11, 0.22],
  ...[0, 1, 2, 3, 4].map((i): Part => [
    dot,
    INK,
    -0.32 + i * 0.16,
    0.2,
    0.42 - Math.abs(i - 2) * 0.055,
    0.025,
    0.04,
    0.025,
  ]),
  [ball, SKIN, 0, 0.94, -0.02, 0.22],
  [ball, "#e8772e", 0, 0.84, -0.13, 0.22, 0.21, 0.15],
  [ball, "#e8772e", 0, 0.95, 0.07, 0.225, 0.17, 0.18],
  [dot, "#ffab8a", 0, 0.94, -0.25, 0.055],
  [dot, INK, -0.08, 1.0, -0.2, 0.03],
  [dot, INK, 0.08, 1.0, -0.2, 0.03],
  [cyl, GOLD, 0, 1.14, 0, 0.21, 0.13, 0.21],
  ...[0, 1, 2, 3, 4, 5].map((i): Part => [
    cone,
    GOLD,
    Math.sin((i * PI) / 3) * 0.17,
    1.28,
    Math.cos((i * PI) / 3) * 0.17,
    0.065,
    0.2,
    0.065,
  ]),
  ...[0, 1, 2, 3, 4, 5].map((i): Part => [
    dot,
    i % 2 ? "#ff4a5e" : "#4fd0ff",
    Math.sin((i * PI) / 3) * 0.2,
    1.14,
    Math.cos((i * PI) / 3) * 0.2,
    0.035,
  ]),
  [cap, "#e33b52", 0.28, 0.58, -0.12, 0.08, 0.15, 0.08, 1.2],
  [cap, "#e33b52", -0.28, 0.58, -0.12, 0.08, 0.15, 0.08, 1.2],
]);
/** The king's crossbow on its cart, one shape per level. */
export const BOWS = [0, 1, 2, 3].map((l) => {
  const s = 0.62 + l * 0.12,
    c = [WOOD, WOOD, "#d25a3a", PLUM][l],
    m = [STEEL, STEEL, GOLD, GOLD][l];
  return mesh([
    [box, WOODD, 0, 0.16, -0.36, 0.62, 0.1, 0.5],
    ...[-0.34, 0.34].flatMap((x): Part[] => [
      [cyl, WOOD, x, 0.13, -0.36, 0.15, 0.07, 0.15, 0, 0, PI / 2],
      [dot, m, x * 1.12, 0.13, -0.36, 0.05],
    ]),
    [box, WOODD, 0, 0.36, -0.4, 0.11, 0.34, 0.12],
    [box, c, 0, 0.56, -0.55, 0.14, 0.11, 1.05],
    [box, m, 0, 0.57, -1.05, 0.2, 0.13, 0.1],
    [cap, c, -s * 0.36, 0.58, -0.95, 0.055, s * 0.55, 0.055, 0, 0.35, PI / 2],
    [cap, c, s * 0.36, 0.58, -0.95, 0.055, s * 0.55, 0.055, 0, -0.35, PI / 2],
    [dot, m, -s * 0.82, 0.58, -0.78, 0.075],
    [dot, m, s * 0.82, 0.58, -0.78, 0.075],
    [box, "#fff", -s * 0.41, 0.58, -0.6, s * 0.9, 0.022, 0.022, 0, 0.42],
    [box, "#fff", s * 0.41, 0.58, -0.6, s * 0.9, 0.022, 0.022, 0, -0.42],
    ...(l > 1 ? [[cone, "#ff5a43", 0, 0.62, -1.22, 0.06, 0.2, 0.06, -PI / 2] as Part] : []),
  ]);
});
/** The big spoon: a frame, and the spoon that swings. */
export const FRAME = [0, 1, 2].map((l) =>
  mesh([
    [box, WOODD, -0.32, 0.12, 0, 0.12, 0.16, 1.15],
    [box, WOODD, 0.32, 0.12, 0, 0.12, 0.16, 1.15],
    [box, WOOD, 0, 0.14, 0.45, 0.72, 0.1, 0.12],
    [box, WOOD, 0, 0.14, -0.45, 0.72, 0.1, 0.12],
    [box, WOOD, -0.32, 0.45, -0.1, 0.1, 0.62, 0.12, 0.2],
    [box, WOOD, 0.32, 0.45, -0.1, 0.1, 0.62, 0.12, 0.2],
    [cyl, l > 1 ? GOLD : STEEL, 0, 0.72, -0.16, 0.055, 0.8, 0.055, 0, 0, PI / 2],
    ...(l
      ? [[cyl, "#5c6b80", 0, 0.3, 0.5, 0.2, 0.26, 0.2] as Part, [dot, "#a5502c", 0, 0.45, 0.5, 0.17, 0.1, 0.17] as Part]
      : []),
  ]),
);
export const SPOONS = [0, 1, 2].map((l) =>
  mesh([
    [cap, l > 1 ? GOLD : STEEL, 0, 0, 0.3, 0.045, 0.75, 0.045, PI / 2],
    [ball, l > 1 ? GOLD : STEEL, 0, -0.02, 0.86, 0.2 + l * 0.03, 0.09, 0.25 + l * 0.03],
    [ball, "#a5502c", 0, 0.1, 0.86, 0.14 + l * 0.02],
  ]),
);
export const STONE = mesh([
  [box, "#9aa3b5", 0, 0.72, 0, 2.6, 1.3, 0.95],
  [box, "#b7bfce", 0, 1.38, 0, 2.45, 0.12, 0.84],
  [box, "#858ea2", 0, 0.12, 0, 2.7, 0.24, 1.02],
  [rock, "#9aa3b5", -1.15, 1.15, 0.12, 0.35],
  [rock, "#8b94a8", 1.12, 0.4, 0.2, 0.42],
  [rock, "#aab3c4", 1.1, 1.2, -0.1, 0.36],
  [rock, "#6faa4c", -0.75, 1.44, 0.1, 0.34, 0.1, 0.26],
  [rock, "#6faa4c", 0.4, 1.45, -0.1, 0.42, 0.09, 0.3],
  [box, "#4c5468", -0.45, 0.95, 0.49, 0.36, 0.24, 0.05],
  [box, "#4c5468", 0.45, 0.95, 0.49, 0.36, 0.24, 0.05],
  [box, "#ffe27a", -0.4, 0.91, 0.52, 0.14, 0.13, 0.04],
  [box, "#ffe27a", 0.4, 0.91, 0.52, 0.14, 0.13, 0.04],
  [box, "#747d92", -0.45, 1.14, 0.53, 0.52, 0.12, 0.12, 0, 0, -0.25],
  [box, "#747d92", 0.45, 1.14, 0.53, 0.52, 0.12, 0.12, 0, 0, 0.25],
  [box, "#4c5468", 0, 0.47, 0.49, 0.9, 0.22, 0.05],
  ...[-0.3, -0.1, 0.1, 0.3].map((x): Part => [box, "#c9d0dc", x, 0.52, 0.51, 0.14, 0.13, 0.05]),
]);
/** A signpost: the post, and the board that turns on it. The board points along +x. */
export const POST = mesh([
  [cyl, WOODD, 0, 0.75, 0, 0.09, 1.5, 0.09],
  [ball, "#8b94a8", -0.1, 0.05, 0.08, 0.2, 0.12, 0.16],
  [ball, "#aab3c4", 0.14, 0.05, 0.05, 0.16, 0.1, 0.15],
  [dot, GOLD, 0, 1.56, 0, 0.12],
]);
export const BOARD = mesh([
  [box, "#fff6e4", -0.12, 0, 0, 1.1, 0.12, 0.52],
  [box, "#fff6e4", 0.5, 0, 0, 0.46, 0.12, 0.46, 0, PI / 4],
  [box, "#e33b52", -0.18, 0.05, 0, 0.8, 0.06, 0.17],
  [box, "#e33b52", 0.36, 0.05, 0.13, 0.42, 0.06, 0.15, 0, PI / 4],
  [box, "#e33b52", 0.36, 0.05, -0.13, 0.42, 0.06, 0.15, 0, -PI / 4],
]);
/** One arrow on the ground that shows which way a stone goes. */
export const CHEVRON = mesh([
  [box, "#fff", -0.16, 0, 0, 0.42, 0.04, 0.13, 0, -0.7, 0],
  [box, "#fff", 0.16, 0, 0, 0.42, 0.04, 0.13, 0, 0.7, 0],
]);
export const wall = (x0: number, x1: number) => {
  const p: Part[] = [
    [box, "#e2cfae", (x0 + x1) / 2, 0.3, 0, x1 - x0, 0.6, 0.62],
    [box, "#f5e6c8", (x0 + x1) / 2, 0.62, 0, x1 - x0, 0.08, 0.72],
    [box, "#b69a73", (x0 + x1) / 2, 0.05, 0, x1 - x0, 0.1, 0.72],
  ];
  const n = Math.round((x1 - x0) / 0.62);
  for (let i = 0; i < n; i++)
    p.push([box, i % 2 ? "#f0dfc0" : "#e9d6b4", x0 + 0.31 + i * ((x1 - x0 - 0.1) / n), 0.76, -0.3, 0.36, 0.26, 0.16]);
  for (let i = 0; i < n * 2; i++)
    p.push([
      box,
      i % 3 ? "#d3bc94" : "#cdb48a",
      x0 + 0.2 + ((i * 0.618) % 1) * (x1 - x0 - 0.4),
      0.18 + (i % 3) * 0.16,
      0.32,
      0.26,
      0.1,
      0.02,
    ]);
  return mesh(p);
};
export const post = (flag: string) =>
  mesh([
    [taper, "#e2cfae", 0, 0.75, 0, 0.62, 1.5, 0.62],
    [cyl, "#f5e6c8", 0, 1.52, 0, 0.66, 0.16, 0.66],
    ...[0, 1, 2, 3, 4, 5].map((i): Part => [
      box,
      "#f0dfc0",
      Math.sin((i * PI) / 3) * 0.54,
      1.7,
      Math.cos((i * PI) / 3) * 0.54,
      0.24,
      0.24,
      0.24,
      0,
      (i * PI) / 3,
    ]),
    [cyl, WOODD, 0, 2.2, 0, 0.035, 1.3, 0.035],
    [box, flag, 0.33, 2.62, 0, 0.62, 0.38, 0.04],
    [dot, GOLD, 0, 2.88, 0, 0.07],
  ]);
export const tree = (a: string, b: string) =>
  mesh([
    [cyl, WOODD, 0, 0.3, 0, 0.12, 0.6, 0.12],
    [ball, a, 0, 0.98, 0, 0.62, 0.58, 0.62],
    [ball, b, 0.2, 1.3, 0.1, 0.42, 0.38, 0.42],
    ...[
      [0.35, 0.9, 0.45],
      [-0.4, 1.1, 0.35],
      [0.1, 1.4, 0.45],
    ].map(([x, y, z]): Part => [dot, "#ff5a43", x, y, z, 0.075]),
  ]);
export const bush = (a: string, b: string) =>
  mesh([
    [ball, a, 0, 0.2, 0, 0.42, 0.34, 0.38],
    [ball, b, 0.32, 0.16, 0.08, 0.28, 0.25, 0.27],
    [ball, b, -0.3, 0.15, 0.05, 0.27, 0.22, 0.26],
    ...[
      [0.05, 0.5, 0.18],
      [-0.25, 0.34, 0.24],
      [0.34, 0.36, 0.24],
    ].map(([x, y, z], i): Part => [dot, i % 2 ? "#fff" : "#ffd84a", x, y, z, 0.055]),
  ]);
export const fence = () =>
  mesh([
    [box, "#fff4dc", 0, 0.36, 0, 0.07, 0.09, 1.5],
    [box, "#fff4dc", 0, 0.18, 0, 0.07, 0.08, 1.5],
    ...[-0.55, 0, 0.55].flatMap((z): Part[] => [
      [box, "#fffaf0", 0, 0.27, z, 0.1, 0.54, 0.16],
      [cone, "#fffaf0", 0, 0.6, z, 0.09, 0.14, 0.1],
    ]),
  ]);
export const coin = () =>
  mesh([
    [cyl, GOLDD, 0, 0, 0, 0.2, 0.07, 0.2, PI / 2],
    [cyl, GOLD, 0, 0, 0, 0.165, 0.09, 0.165, PI / 2],
  ]);
export const marker = () => new T.RingGeometry(0.62, 0.78, 28).rotateX(-PI / 2);
