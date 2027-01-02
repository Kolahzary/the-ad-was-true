// Every shape in the game, built from boxes, balls and cones. All of them look away from the camera (towards -z).
import type { Build } from "./maps";
const T: any = (window as any).THREE;
type Part = [any, string, number?, number?, number?, number?, number?, number?, number?, number?, number?];
const PI = Math.PI;
const box = new T.BoxGeometry(1, 1, 1),
  ball = new T.SphereGeometry(1, 12, 9),
  half = new T.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI / 2),
  /* rounder things that stand around in great numbers */
  leaf = new T.SphereGeometry(1, 8, 5),
  cyl = new T.CylinderGeometry(1, 1, 1, 12),
  cap = new T.CapsuleGeometry(1, 1, 3, 10),
  cone = new T.ConeGeometry(1, 1, 12),
  pyr = new T.ConeGeometry(1, 1, 4).rotateY(PI / 4),
  taper = new T.CylinderGeometry(0.82, 1, 1, 12),
  stone = new T.IcosahedronGeometry(1, 0);
/** Joins coloured parts into one mesh. */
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
const SKIN = "#ffcfa3",
  STEEL = "#c9d6e6",
  WOOD = "#8a5a2c",
  WOODD = "#6b4320",
  GOLD = "#ffc928",
  BLUE = "#2b7bff",
  BLUED = "#1450b8";
const legs = (col: string, w = 0.13): Part[] => [
  [box, col, -w, 0.13, 0, 0.16, 0.27, 0.2],
  [box, col, w, 0.13, 0, 0.16, 0.27, 0.2],
];
/** An arm with something in its hand. It turns around the shoulder at 0,0,0. */
const arm = (sleeve: string, hand: string, tool: Part[]): any =>
  mesh([[cap, sleeve, 0, -0.13, -0.04, 0.085, 0.14, 0.085, -0.3], [ball, hand, 0, -0.29, -0.1, 0.09], ...tool]);
const sword = (len: number, col = STEEL, hilt = GOLD): Part[] => [
  [box, hilt, 0, -0.29, -0.18, 0.24, 0.06, 0.06],
  [box, col, 0, -0.29, -0.2 - len / 2, 0.1, 0.035, len],
  [cone, col, 0, -0.29, -0.2 - len - 0.05, 0.05, 0.12, 0.02, -PI / 2],
];
const orcHead = (skin: string, s = 1, y = 0.86): Part[] => [
  [ball, skin, 0, y, 0, 0.27 * s, 0.24 * s, 0.25 * s],
  [cone, skin, -0.32 * s, y + 0.05 * s, 0.02, 0.08 * s, 0.26 * s, 0.05 * s, 0, 0, 1.25],
  [cone, skin, 0.32 * s, y + 0.05 * s, 0.02, 0.08 * s, 0.26 * s, 0.05 * s, 0, 0, -1.25],
  [ball, "#fff34a", -0.1 * s, y + 0.05 * s, -0.215 * s, 0.062 * s],
  [ball, "#fff34a", 0.1 * s, y + 0.05 * s, -0.215 * s, 0.062 * s],
  [ball, "#200", -0.1 * s, y + 0.045 * s, -0.265 * s, 0.03 * s],
  [ball, "#200", 0.1 * s, y + 0.045 * s, -0.265 * s, 0.03 * s],
  [box, "#7a1f1a", 0, y - 0.1 * s, -0.22 * s, 0.2 * s, 0.04 * s, 0.05 * s],
  [cone, "#fffbe8", -0.08 * s, y - 0.055 * s, -0.25 * s, 0.03 * s, 0.1 * s],
  [cone, "#fffbe8", 0.08 * s, y - 0.055 * s, -0.25 * s, 0.03 * s, 0.1 * s],
];

/** kind: [body, arm, shoulder x, shoulder y, scale] */
export const FOLK: Record<string, [any, any, number, number, number]> = {
  hero: [
    mesh([
      ...legs("#7a4a22"),
      [cap, "#ffffff", 0, 0.52, 0, 0.27, 0.2, 0.22],
      [box, GOLD, 0, 0.42, 0, 0.56, 0.08, 0.46],
      [box, "#e0332a", 0, 0.5, 0.25, 0.52, 0.62, 0.05, 0.22],
      [box, "#ff5a43", 0, 0.8, 0.17, 0.5, 0.12, 0.14],
      [ball, SKIN, 0, 0.98, 0, 0.22],
      [half, GOLD, 0, 1.01, 0, 0.27, 0.27, 0.27],
      [cyl, GOLD, 0, 1.02, 0, 0.29, 0.06, 0.29],
      [box, "#e0332a", 0, 1.32, 0.04, 0.07, 0.26, 0.42],
      [ball, "#28150a", -0.08, 0.96, -0.2, 0.03],
      [ball, "#28150a", 0.08, 0.96, -0.2, 0.03],
      [cap, "#ffffff", -0.31, 0.56, -0.06, 0.085, 0.14, 0.085, -0.4],
    ]),
    arm("#ffffff", SKIN, sword(0.78, "#eef6ff")),
    0.31,
    0.72,
    1.12,
  ],
  soldier: [
    mesh([
      ...legs("#173a7a"),
      [cap, BLUE, 0, 0.5, 0, 0.26, 0.18, 0.21],
      [box, "#ffffff", 0, 0.5, 0.2, 0.34, 0.36, 0.05],
      [ball, SKIN, 0, 0.92, 0, 0.21],
      [half, BLUED, 0, 0.94, 0, 0.27, 0.28, 0.27],
      [cyl, BLUED, 0, 0.95, 0, 0.3, 0.05, 0.3],
      [box, "#ffffff", 0, 1.17, 0, 0.07, 0.12, 0.3],
      [cyl, "#ffffff", -0.31, 0.5, -0.16, 0.25, 0.06, 0.25, PI / 2],
      [cyl, BLUE, -0.31, 0.5, -0.19, 0.19, 0.06, 0.19, PI / 2],
      [ball, GOLD, -0.31, 0.5, -0.22, 0.07],
    ]),
    arm(BLUE, SKIN, sword(0.42)),
    0.3,
    0.66,
    0.78,
  ],
  knight: [
    mesh([
      ...legs("#5d6d84"),
      [cap, STEEL, 0, 0.54, 0, 0.31, 0.22, 0.25],
      [box, BLUE, 0, 0.52, 0.24, 0.42, 0.46, 0.05],
      [ball, STEEL, 0, 1.02, 0, 0.25, 0.27, 0.25],
      [box, "#14233f", 0, 1.03, -0.21, 0.32, 0.06, 0.1],
      [box, GOLD, 0, 1.34, 0.02, 0.08, 0.24, 0.44],
      [box, "#ffffff", -0.38, 0.52, -0.2, 0.46, 0.6, 0.07],
      [box, BLUE, -0.38, 0.52, -0.23, 0.36, 0.5, 0.06],
      [box, GOLD, -0.38, 0.52, -0.26, 0.08, 0.5, 0.03],
    ]),
    arm(STEEL, STEEL, sword(0.6)),
    0.37,
    0.74,
    0.92,
  ],
  grunt: [
    mesh([
      ...legs("#4b2a1c"),
      [cap, "#c4392d", 0, 0.46, 0, 0.28, 0.16, 0.22],
      [box, "#5c3420", 0, 0.36, 0, 0.58, 0.09, 0.46],
      ...orcHead("#7cc443", 1.12),
      [box, "#d8332a", 0, 0.97, 0, 0.54, 0.09, 0.52],
      [cone, "#2a1a12", 0, 1.2, 0.03, 0.08, 0.26, 0.1],
      [ball, "#d8332a", -0.3, 0.64, 0, 0.13],
      [ball, "#d8332a", 0.3, 0.64, 0, 0.13],
      [cap, "#6fb03c", -0.32, 0.5, -0.1, 0.08, 0.13, 0.08, -0.7],
    ]),
    arm("#6fb03c", "#6fb03c", [
      [cyl, WOOD, 0, -0.29, -0.3, 0.035, 0.55, 0.035, PI / 2],
      [box, "#8d99a8", 0, -0.24, -0.5, 0.05, 0.3, 0.2],
    ]),
    0.32,
    0.6,
    0.8,
  ],
  runner: [
    mesh([
      ...legs("#3f5a1e", 0.1),
      [cap, "#e88a1c", 0, 0.42, -0.04, 0.2, 0.14, 0.17, -0.25],
      ...orcHead("#a4cf3f", 0.92, 0.76),
      [cone, "#e0332a", 0, 1.08, 0.1, 0.08, 0.34, 0.08, 0.6],
      [cap, "#a4cf3f", -0.24, 0.46, -0.1, 0.06, 0.12, 0.06, -0.8],
    ]),
    arm("#a4cf3f", "#a4cf3f", sword(0.24, "#dfe7ef", WOOD)),
    0.25,
    0.54,
    0.76,
  ],
  archer: [
    mesh([
      ...legs("#3a2c4d"),
      [cap, "#6b3fa0", 0, 0.47, 0, 0.25, 0.17, 0.2],
      ...orcHead("#5e9c4a"),
      [cone, "#57308a", 0, 1.06, 0.05, 0.3, 0.42, 0.3, 0.25],
      [cyl, WOOD, 0.12, 0.62, 0.22, 0.09, 0.4, 0.09, 0, 0, -0.4],
      [box, "#ffffff", 0.2, 0.84, 0.22, 0.04, 0.16, 0.04],
    ]),
    arm("#6b3fa0", "#5e9c4a", [
      [new T.TorusGeometry(0.3, 0.03, 5, 12, PI), WOOD, 0, -0.29, -0.14, 1, 1, 1, 0, PI / 2, PI / 2],
      [box, "#fff", 0, -0.29, -0.12, 0.012, 0.6, 0.012],
    ]),
    0.28,
    0.62,
    0.8,
  ],
  thief: [
    mesh([
      ...legs("#2b2b38", 0.1),
      [cap, "#3b3b4f", 0, 0.43, 0, 0.21, 0.15, 0.18],
      ...orcHead("#8cc04a", 0.92, 0.78),
      [box, "#15151f", 0, 0.83, -0.19, 0.42, 0.11, 0.1],
      [ball, "#fff34a", -0.09, 0.83, -0.25, 0.045],
      [ball, "#fff34a", 0.09, 0.83, -0.25, 0.045],
      [ball, "#c99a55", 0, 0.62, 0.32, 0.27, 0.32, 0.25],
      [ball, GOLD, 0.05, 0.9, 0.3, 0.1],
    ]),
    arm("#3b3b4f", "#8cc04a", []),
    0.25,
    0.55,
    0.78,
  ],
  brute: [
    mesh([
      ...legs("#3c2517", 0.17),
      [cap, "#4f8f33", 0, 0.6, 0, 0.42, 0.24, 0.34],
      [box, "#9aa7b8", 0, 0.66, -0.2, 0.62, 0.5, 0.24],
      [box, "#5c3420", 0, 0.34, 0, 0.8, 0.12, 0.62],
      ...orcHead("#5da33c", 1.05, 1.14),
      [half, "#9aa7b8", 0, 1.2, 0.02, 0.3, 0.26, 0.3],
      [cone, "#fff3d0", -0.28, 1.36, 0, 0.08, 0.3, 0.08, 0, 0, 0.7],
      [cone, "#fff3d0", 0.28, 1.36, 0, 0.08, 0.3, 0.08, 0, 0, -0.7],
      [ball, "#9aa7b8", -0.46, 0.92, 0, 0.2],
      [ball, "#9aa7b8", 0.46, 0.92, 0, 0.2],
    ]),
    arm("#5da33c", "#5da33c", [
      [taper, WOOD, 0, -0.29, -0.5, 0.17, 0.8, 0.17, PI / 2],
      [cone, STEEL, 0, -0.08, -0.65, 0.05, 0.16, 0.05],
      [cone, STEEL, 0.18, -0.29, -0.75, 0.05, 0.16, 0.05, 0, 0, -PI / 2],
    ]),
    0.52,
    0.86,
    1.05,
  ],
  boss: [
    mesh([
      ...legs("#33201a", 0.2),
      [ball, "#3f7a30", 0, 0.66, 0, 0.56, 0.5, 0.46],
      [box, "#7b1d1a", 0, 0.42, 0, 1.02, 0.16, 0.82],
      [ball, GOLD, 0, 0.42, -0.42, 0.13],
      [box, "#a5231c", 0, 0.72, 0.42, 0.86, 0.9, 0.07, 0.2],
      ...orcHead("#4f9438", 1.25, 1.28),
      [cyl, GOLD, 0, 1.55, 0, 0.3, 0.16, 0.3],
      ...[0, 1, 2, 3, 4, 5].map((i): Part => [
        cone,
        GOLD,
        Math.cos((i * PI) / 3) * 0.26,
        1.7,
        Math.sin((i * PI) / 3) * 0.26,
        0.08,
        0.24,
        0.08,
      ]),
      [stone, "#7c8797", -0.58, 1.02, 0, 0.27],
      [stone, "#7c8797", 0.58, 1.02, 0, 0.27],
      [cone, "#fff3d0", -0.62, 1.3, 0, 0.08, 0.3, 0.08],
      [cone, "#fff3d0", 0.62, 1.3, 0, 0.08, 0.3, 0.08],
    ]),
    arm("#4f9438", "#4f9438", [
      [cyl, WOODD, 0, -0.29, -0.5, 0.06, 1, 0.06, PI / 2],
      [box, "#596476", 0, -0.29, -0.98, 0.6, 0.46, 0.4],
      [box, "#8493a8", 0, -0.29, -0.98, 0.66, 0.34, 0.28],
    ]),
    0.62,
    0.98,
    1.62,
  ],
};

const flag = (x: number, y: number, z: number, h: number, col: string): Part[] => [
  [cyl, WOODD, x, y + h / 2, z, 0.035, h, 0.035],
  [box, col, x + 0.26, y + h - 0.17, z, 0.5, 0.32, 0.04],
];
const roof = (col: string, x: number, y: number, z: number, w: number, h: number, d: number): Part[] => [
  [pyr, col, x, y + h / 2, z, w, h, d],
];
const merlons = (r: number, y: number, n: number, col: string): Part[] =>
  [...Array(n)].map((_, i): Part => [
    box,
    col,
    Math.cos((i / n) * PI * 2) * r,
    y,
    Math.sin((i / n) * PI * 2) * r,
    0.24,
    0.26,
    0.24,
    0,
    (-i / n) * PI * 2,
  ]);
export const castle = () =>
  mesh([
    [taper, "#e4ebf5", 0, 1.1, 0, 1.35, 2.2, 1.35],
    [cyl, "#c4d0e0", 0, 2.25, 0, 1.36, 0.3, 1.36],
    ...merlons(1.22, 2.5, 10, "#f4f8ff"),
    [cyl, "#e4ebf5", 0, 2.8, 0, 0.72, 1.1, 0.72],
    [cone, BLUE, 0, 3.95, 0, 1, 1.3, 1],
    [ball, GOLD, 0, 4.65, 0, 0.12],
    ...flag(0, 4.6, 0, 0.9, "#ffc928"),
    [box, "#6b4320", 0, 0.62, -1.18, 0.86, 1.2, 0.3],
    [box, GOLD, 0, 1.26, -1.22, 1, 0.12, 0.28],
    ...[-1, 1].flatMap((s): Part[] => [
      [taper, "#d5dfec", s * 1.75, 0.8, 0.3, 0.55, 1.6, 0.55],
      [cone, BLUE, s * 1.75, 2.05, 0.3, 0.76, 0.95, 0.76],
      ...flag(s * 1.75, 2.4, 0.3, 0.5, "#ffffff"),
    ]),
    [box, "#ffffff", 0, 2.8, -0.7, 0.24, 0.42, 0.12],
  ]);
/** The iron gate of a fort, in front of its door: two plates with rivets, and a bar across. */
const gate = (w: number): Part[] => [
  ...[-1, 1].flatMap((s): Part[] => [
    [box, "#8f9cab", s * 0.5 * w, 0.95 * w, 1.72 * w, 0.94 * w, 1.9 * w, 0.2],
    [box, "#6b7785", s * 0.5 * w, 1.55 * w, 1.84 * w, 0.94 * w, 0.16, 0.08],
    [box, "#6b7785", s * 0.5 * w, 0.35 * w, 1.84 * w, 0.94 * w, 0.16, 0.08],
    [box, "#3f4954", s * 1.12 * w, 1.05 * w, 1.66 * w, 0.3, 2.3 * w, 0.42],
    [cone, "#3f4954", s * 1.12 * w, 2.4 * w, 1.66 * w, 0.24, 0.5, 0.24],
    ...[0.2, 0.8].flatMap((x): Part[] => [
      [ball, "#d8e0ea", s * x * w, 1.55 * w, 1.9 * w, 0.07],
      [ball, "#d8e0ea", s * x * w, 0.35 * w, 1.9 * w, 0.07],
    ]),
  ]),
  [box, "#3f4954", 0, 0.95 * w, 1.88 * w, 1.9 * w, 0.2, 0.14],
  [ball, "#ffc928", 0, 0.95 * w, 1.96 * w, 0.16, 0.2, 0.1],
];
export const fort = (last: boolean, iron = false) => {
  const w = last ? 1.25 : 1;
  return mesh([
    ...(iron ? gate(w) : []),
    [taper, iron ? "#59636f" : "#7a4f2a", 0, 1.1 * w, 0, 1.05 * w, 2.2 * w, 1.05 * w],
    [cyl, iron ? "#39424c" : "#54341a", 0, 0.5 * w, 0, 1.1 * w, 0.16, 1.1 * w],
    [cyl, iron ? "#39424c" : "#54341a", 0, 1.6 * w, 0, 0.98 * w, 0.16, 0.98 * w],
    [cyl, iron ? "#454f5a" : "#5f3d20", 0, 2.3 * w, 0, 1.25 * w, 0.25, 1.25 * w],
    ...[...Array(10)].map((_, i): Part => [
      cone,
      iron ? "#7d8996" : "#8d5e34",
      Math.cos((i * PI) / 5) * 1.15 * w,
      2.65 * w,
      Math.sin((i * PI) / 5) * 1.15 * w,
      0.17,
      0.6,
      0.17,
    ]),
    [cone, "#d8332a", 0, 3.3 * w, 0, 1.05 * w, 1.25 * w, 1.05 * w],
    ...flag(0, 3.7 * w, 0, 1, "#d8332a"),
    [ball, "#fff3d6", 0, 1.35 * w, 1 * w, 0.34, 0.34, 0.2],
    [ball, "#2a1510", -0.12, 1.38 * w, 1.17 * w, 0.09],
    [ball, "#2a1510", 0.12, 1.38 * w, 1.17 * w, 0.09],
    [box, "#fff3d6", 0, 1.08 * w, 1.05 * w, 0.26, 0.18, 0.16],
    ...[-1, 1].flatMap((s): Part[] => [
      [pyr, "#b8392d", s * 2.35 * w, 0.75, 0.35, 0.95, 1.5, 0.95],
      [box, "#3a2114", s * 2.35 * w, 0.35, 1, 0.5, 0.7, 0.12],
      [cyl, WOOD, s * 2.35 * w, 1.55, 0.35, 0.05, 0.5, 0.05],
    ]),
    ...[-3, -2, 2, 3].map((i): Part => [cone, "#a97a48", i * 0.62 * w, 0.5, 1.5, 0.13, 1, 0.13, 0.25]),
  ]);
};
/** A fort that rolls: no huts beside it, a platform under it. Its four wheels are separate, because they turn. */
export const rollingFort = (last: boolean) => {
  const w = last ? 1.25 : 1;
  return mesh([
    [box, WOODD, 0, 0.62, 0, 2.5 * w, 0.3, 2.3 * w],
    [box, WOOD, 0, 0.82, 0, 2.2 * w, 0.14, 2 * w],
    [taper, "#7a4f2a", 0, 0.8 + 1.05 * w, 0, 0.98 * w, 2.1 * w, 0.98 * w],
    [cyl, "#54341a", 0, 0.8 + 1.5 * w, 0, 0.95 * w, 0.16, 0.95 * w],
    [cyl, "#5f3d20", 0, 0.8 + 2.15 * w, 0, 1.2 * w, 0.25, 1.2 * w],
    ...[...Array(10)].map((_, i): Part => [
      cone,
      "#8d5e34",
      Math.cos((i * PI) / 5) * 1.1 * w,
      0.8 + 2.5 * w,
      Math.sin((i * PI) / 5) * 1.1 * w,
      0.17,
      0.6,
      0.17,
    ]),
    [cone, "#d8332a", 0, 0.8 + 3.1 * w, 0, 1 * w, 1.2 * w, 1 * w],
    ...flag(0, 0.8 + 3.5 * w, 0, 1, "#d8332a"),
    [ball, "#fff3d6", 0, 0.8 + 1.25 * w, 0.95 * w, 0.34, 0.34, 0.2],
    [ball, "#2a1510", -0.12, 0.8 + 1.28 * w, 1.12 * w, 0.09],
    [ball, "#2a1510", 0.12, 0.8 + 1.28 * w, 1.12 * w, 0.09],
    [box, "#fff3d6", 0, 0.8 + 0.98 * w, 1 * w, 0.26, 0.18, 0.16],
    /* the ram in front */
    [cyl, "#5f3d20", 0, 0.75, 1.5 * w, 0.2, 1.3, 0.2, PI / 2],
    [cone, STEEL, 0, 0.75, 2.3 * w, 0.26, 0.5, 0.26, PI / 2],
  ]);
};
/** The powder cart, without its wheels: kegs on a flat bed, and a handle at the back for whoever pushes it. */
export const cart = () =>
  mesh([
    [box, WOOD, 0, 0.5, 0, 1.15, 0.16, 1.6],
    [box, WOODD, -0.56, 0.68, 0, 0.1, 0.24, 1.6],
    [box, WOODD, 0.56, 0.68, 0, 0.1, 0.24, 1.6],
    ...[
      [-0.27, 0.42],
      [0.27, 0.42],
      [-0.27, -0.3],
      [0.27, -0.3],
    ].flatMap(([x, z]): Part[] => [
      [cyl, "#c4392d", x, 0.92, z, 0.25, 0.68, 0.25],
      [cyl, GOLD, x, 0.76, z, 0.265, 0.07, 0.265],
      [cyl, GOLD, x, 1.08, z, 0.265, 0.07, 0.265],
    ]),
    [cyl, "#c4392d", 0, 1.5, 0.06, 0.25, 0.62, 0.25],
    [cyl, GOLD, 0, 1.5, 0.06, 0.265, 0.07, 0.265],
    [cyl, "#fff3d6", 0.05, 1.95, 0.06, 0.03, 0.34, 0.03, 0, 0, -0.3],
    [ball, "#ff8a1f", 0.11, 2.13, 0.06, 0.08],
    [cyl, WOODD, -0.42, 0.72, 1.05, 0.05, 0.75, 0.05, PI / 2 - 0.4],
    [cyl, WOODD, 0.42, 0.72, 1.05, 0.05, 0.75, 0.05, PI / 2 - 0.4],
    [cyl, WOODD, 0, 0.86, 1.38, 0.05, 1, 0.05, 0, 0, PI / 2],
  ]);
export const wheel = () =>
  mesh([
    [cyl, "#3a2114", 0, 0, 0, 0.58, 0.26, 0.58, 0, 0, PI / 2],
    [cyl, "#a97a48", 0, 0, 0, 0.44, 0.3, 0.44, 0, 0, PI / 2],
    [box, "#5f3d20", 0, 0, 0, 0.34, 0.12, 0.84],
    [box, "#5f3d20", 0, 0, 0, 0.34, 0.84, 0.12],
    [cyl, STEEL, 0, 0, 0, 0.13, 0.38, 0.13, 0, 0, PI / 2],
  ]);
/** The bridge, plank after plank from the far side, so that only the finished part can be drawn. */
export const PLANKS = 11;
export const bridge = (half: number) =>
  mesh(
    [...Array(PLANKS)].flatMap((_, i): Part[] => {
      const z = -half + ((i + 0.5) / PLANKS) * half * 2,
        d = (half * 2) / PLANKS;
      return [
        [box, i % 2 ? "#a97a48" : "#98693a", 0, 0.08, z, 3.5, 0.14, d * 0.86],
        [box, WOODD, -1.7, 0.42, z, 0.14, 0.7, 0.14],
        [box, WOODD, 1.7, 0.42, z, 0.14, 0.7, 0.14],
        [box, WOOD, -1.7, 0.78, z, 0.12, 0.12, d],
        [box, WOOD, 1.7, 0.78, z, 0.12, 0.12, d],
      ];
    }),
  );
export const rubble = () =>
  mesh([
    [taper, "#54341a", 0, 0.25, 0, 1.05, 0.5, 1.05],
    [cyl, "#6b4726", 0.7, 0.45, 0.3, 0.12, 1.5, 0.12, 0.5, 0, 1.2],
    [cyl, "#6b4726", -0.6, 0.4, 0.1, 0.12, 1.4, 0.12, 1.1, 0, -0.7],
    [stone, "#3a2618", -0.3, 0.5, -0.4, 0.4],
    [cone, "#a02a22", 0.3, 0.55, 0.7, 0.7, 0.7, 0.7, 1.2, 0, 0.7],
    [stone, "#4a3322", 0.9, 0.2, -0.6, 0.32],
  ]);
/** Buildings, one shape per level. The barrel of the cannon is separate because it turns. */
export const HOUSE: Record<Build, (l: number) => any> = {
  barracks: (l) =>
    mesh([
      [box, l > 1 ? "#e4ebf5" : "#f3dfb9", 0, 0.65, 0, 1.9, 1.3, 1.4],
      [box, WOODD, 0, 0.05, 0, 2.1, 0.16, 1.6],
      ...[-0.9, 0, 0.9].map((x): Part => [box, WOOD, x, 0.65, 0.71, 0.12, 1.3, 0.06]),
      ...roof(BLUE, 0, 1.28, 0, 1.65, 1.05 + l * 0.15, 1.3),
      [box, "#4a2c14", 0, 0.45, 0.72, 0.5, 0.86, 0.08],
      [cyl, "#ffffff", 0, 1.2, 0.76, 0.24, 0.07, 0.24, PI / 2],
      [cyl, BLUED, 0, 1.2, 0.79, 0.17, 0.07, 0.17, PI / 2],
      ...flag(-0.95, 1, -0.4, 1.4, "#ffc928"),
      ...(l > 0
        ? [[box, "#d9e4f2", 1.25, 0.45, 0.1, 0.7, 0.9, 1] as Part, ...roof(BLUED, 1.25, 0.88, 0.1, 0.72, 0.6, 0.9)]
        : []),
      ...(l > 1 ? [...flag(1.3, 1.2, 0, 1.2, "#ffffff"), [ball, GOLD, 0, 2.75, 0, 0.16] as Part] : []),
    ]),
  tower: (l) => {
    const h = 1.9 + l * 0.35,
      st = l > 1 ? "#dbe5f2" : "#c3cedd";
    return mesh([
      [taper, st, 0, h / 2, 0, 0.72, h, 0.72],
      [cyl, "#9fadc0", 0, 0.12, 0, 0.84, 0.24, 0.84],
      [cyl, WOOD, 0, h + 0.06, 0, 0.86, 0.16, 0.86],
      ...merlons(0.76, h + 0.25, 7, st),
      [box, "#26354f", 0, h * 0.55, 0.62, 0.16, 0.4, 0.12],
      [ball, SKIN, 0, h + 0.5, 0, 0.17],
      [cap, BLUE, 0, h + 0.2, 0, 0.19, 0.14, 0.17],
      ...[-1, 1].map((s): Part => [cyl, WOODD, s * 0.6, h + 0.65, 0, 0.05, 1, 0.05]),
      [cone, l > 1 ? "#ff7a1f" : BLUE, 0, h + 1.5, 0, 1, 0.95, 1],
      [ball, GOLD, 0, h + 2, 0, 0.1],
      ...(l > 0 ? flag(0, h + 1.9, 0, 0.6, GOLD) : []),
    ]);
  },
  cannon: (l) =>
    mesh([
      [taper, l ? "#dbe5f2" : "#aebbcd", 0, 0.45, 0, 1.05, 0.9, 1.05],
      [cyl, "#8594aa", 0, 0.94, 0, 0.98, 0.12, 0.98],
      ...merlons(0.92, 1.08, 8, l ? "#f4f8ff" : "#c3cedd"),
      [ball, "#26354f", 0.95, 0.16, 0.85, 0.17],
      [ball, "#26354f", 1.25, 0.16, 0.7, 0.17],
      [ball, "#26354f", 1.1, 0.42, 0.78, 0.17],
      ...(l ? flag(-0.85, 0.9, 0, 1.3, GOLD) : []),
    ]),
  wall: (l) => {
    const c = ["#8a5a2c", "#b9c5d6", "#6d7d95"][l];
    return mesh([
      ...[-1.85, -1.4, -0.95, 0.95, 1.4, 1.85].flatMap((x): Part[] =>
        l
          ? [
              [box, c, x, 0.6, 0, 0.46, 1.2, 0.5],
              [box, "#f4f8ff", x, 1.28, 0, 0.26, 0.2, 0.5],
            ]
          : [
              [cyl, c, x, 0.55, 0, 0.2, 1.1, 0.2],
              [cone, "#b98148", x, 1.25, 0, 0.2, 0.34, 0.2],
            ],
      ),
      ...[-0.7, 0.7].map((x): Part => [box, l ? "#dfe8f4" : WOODD, x, 0.8, 0, 0.24, 1.6, 0.6]),
      [box, l ? BLUE : WOODD, 0, 1.55, 0, 1.7, 0.24, 0.5],
      ...[-0.45, -0.15, 0.15, 0.45].map((x): Part => [cone, STEEL, x, 0.35, -0.35, 0.07, 0.8, 0.07, -1]),
    ]);
  },
  mine: (l) =>
    mesh([
      [stone, "#8292a8", 0, 0.6, -0.2, 1.25, 1.15, 0.95],
      [stone, "#9daabd", -0.75, 0.4, 0.2, 0.65],
      [stone, "#73839a", 0.8, 0.4, 0, 0.7],
      [box, "#1a1420", 0, 0.45, 0.62, 0.72, 0.9, 0.3],
      ...[-0.42, 0.42].map((x): Part => [box, WOOD, x, 0.5, 0.78, 0.13, 1, 0.13]),
      [box, WOOD, 0, 1.02, 0.78, 1.05, 0.14, 0.16],
      [stone, GOLD, 0.55, 1.05, 0.35, 0.2],
      [stone, GOLD, -0.6, 0.85, 0.5, 0.16],
      [box, "#5b6675", 0.2, 0.3, 1.1, 0.62, 0.36, 0.45],
      ...[0, 1, 2, 3].map((i): Part => [ball, GOLD, 0.05 + (i % 2) * 0.28, 0.5, 1 + (i >> 1) * 0.18, 0.13]),
      ...(l ? [[stone, GOLD, 0.1, 1.65, -0.2, 0.32] as Part, ...flag(-0.9, 0.7, -0.2, 1.1, GOLD)] : []),
    ]),
  bridge: () => bridge(2),
  cart: () => cart(),
  smith: (l) =>
    mesh([
      [box, "#cbbba6", 0, 0.6, -0.1, 1.7, 1.2, 1.2],
      ...roof("#5b4a86", 0, 1.18, -0.1, 1.5, 0.95, 1.15),
      [box, "#77869b", 0.72, 1.35, -0.3, 0.42, 1.7, 0.42],
      [box, "#ff8a1f", 0.05, 0.42, 0.52, 0.56, 0.6, 0.08],
      [box, "#3a2114", 0.05, 0.78, 0.53, 0.8, 0.12, 0.1],
      [cyl, WOODD, -0.8, 0.2, 0.95, 0.24, 0.4, 0.24],
      [box, "#3d4757", -0.8, 0.48, 0.95, 0.56, 0.18, 0.24],
      [box, STEEL, 0.9, 0.55, 0.62, 0.06, 0.9, 0.12, 0, 0, 0.2],
      ...(l > 0 ? [[box, GOLD, 0, 2.1, -0.1, 0.14, 0.4, 0.14] as Part] : []),
      ...(l > 1 ? flag(-0.7, 1.1, -0.3, 1.2, GOLD) : []),
    ]),
};
export const barrel = () =>
  mesh([
    [box, WOOD, 0, 0.08, 0.1, 0.5, 0.2, 0.7],
    [taper, "#33415a", 0, 0.34, -0.32, 0.26, 1.15, 0.26, -PI / 2 + 0.18],
    [cyl, GOLD, 0, 0.45, -0.85, 0.25, 0.1, 0.25, -PI / 2 + 0.18],
    [ball, "#33415a", 0, 0.24, 0.2, 0.26],
  ]);
export const boat = () =>
  mesh([
    [ball, "#5c3420", 0, 0.15, 0, 1.6, 0.55, 0.75],
    [box, "#7a4f2a", 0, 0.45, 0, 2.7, 0.2, 1.1],
    [cyl, WOODD, 0, 1.4, 0, 0.07, 2.2, 0.07],
    [box, "#d8332a", 0, 1.75, 0.02, 1.4, 1.1, 0.05],
    [ball, "#fff3d6", 0, 1.8, 0.05, 0.24, 0.24, 0.06],
    [cone, "#fff3d0", 1.55, 0.7, 0, 0.14, 0.6, 0.14, 0, 0, -0.5],
  ]);
export const tree = (snow: boolean, a: string, b: string) =>
  mesh([
    [cyl, WOODD, 0, 0.25, 0, 0.12, 0.5, 0.12],
    [cone, a, 0, 0.85, 0, 0.62, 0.9, 0.62],
    [cone, a, 0, 1.35, 0, 0.48, 0.8, 0.48],
    [cone, b, 0, 1.78, 0, 0.34, 0.7, 0.34],
    ...(snow ? [[cone, "#ffffff", 0, 1.52, 0, 0.4, 0.36, 0.4] as Part] : []),
  ]);
/** A round crown: blossom and autumn leaves. */
export const crown = (a: string, b: string) =>
  mesh([
    [cyl, WOODD, 0, 0.4, 0, 0.11, 0.8, 0.11],
    [leaf, a, 0, 1.15, 0, 0.6, 0.52, 0.6],
    [leaf, b, -0.3, 1.45, 0.1, 0.36, 0.32, 0.36],
    [leaf, b, 0.32, 1.32, 0.15, 0.32, 0.28, 0.32],
    [leaf, a, 0.08, 1.65, -0.1, 0.34, 0.3, 0.34],
  ]);
/** Glowing mushrooms, for the night. */
export const mushroom = (a: string, b: string) =>
  mesh([
    [taper, "#dfe6ff", 0, 0.5, 0, 0.15, 1, 0.15],
    [half, a, 0, 0.9, 0, 0.62, 0.55, 0.62],
    [cyl, b, 0, 0.9, 0, 0.6, 0.05, 0.6],
    ...[0, 1, 2, 3].map((i): Part => [
      leaf,
      b,
      Math.cos(i * 1.6) * 0.38,
      1.2,
      Math.sin(i * 1.6) * 0.38,
      0.11,
      0.08,
      0.11,
    ]),
    [taper, "#dfe6ff", 0.55, 0.22, 0.25, 0.08, 0.45, 0.08],
    [half, b, 0.55, 0.4, 0.25, 0.27, 0.26, 0.27],
  ]);
export const palm = (a: string, b: string) =>
  mesh([
    [cyl, "#a87a48", 0.05, 0.8, 0, 0.1, 1.6, 0.1, 0, 0, 0.1],
    ...[0, 1, 2, 3, 4, 5].map((i): Part => [
      ball,
      i % 2 ? a : b,
      -0.05 + Math.cos((i * PI) / 3) * 0.45,
      1.62,
      Math.sin((i * PI) / 3) * 0.45,
      0.5,
      0.09,
      0.18,
      0,
      (-i * PI) / 3,
      -0.25,
    ]),
  ]);
export const dead = (a: string) =>
  mesh([
    [taper, a, 0, 0.7, 0, 0.13, 1.4, 0.13],
    [cyl, a, 0.25, 1.2, 0, 0.05, 0.8, 0.05, 0, 0, -0.8],
    [cyl, a, -0.22, 1, 0.05, 0.05, 0.7, 0.05, 0.3, 0, 0.8],
    [cyl, a, 0, 1.5, -0.15, 0.04, 0.6, 0.04, -0.5],
  ]);
export const rock = (a: string) =>
  mesh([
    [stone, a, 0, 0.25, 0, 0.6, 0.45, 0.5],
    [stone, a, 0.5, 0.15, 0.2, 0.3],
  ]);
export const coin = () =>
  mesh([
    [cyl, "#d58a06", 0, 0, 0, 0.2, 0.07, 0.2, PI / 2],
    [cyl, GOLD, 0, 0, 0, 0.165, 0.09, 0.165, PI / 2],
  ]);
export const gem = ball,
  slab = box;
