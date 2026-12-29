// The mines behind the big door, 13 to 24. New in them: a lantern that somebody has left fills the lamp, once.
import type { Plan } from "./ground.ts";
type Blob = Plan["blobs"][number];
type Wall = NonNullable<Plan["walls"]>[number];
/** A winding way through the ground, from point to point: empty, or of something soft. */
const way = (what: string, r: number, ...at: [number, number][]) => {
  const l: Blob[] = [];
  for (let i = 1; i < at.length; i++) {
    const [a, b] = at[i - 1],
      [c, d] = at[i],
      n = Math.ceil(Math.hypot(c - a, d - b) / 2.5);
    for (let j = 0; j <= n; j++)
      l.push([what, Math.round(a + ((c - a) * j) / n), Math.round(b + ((d - b) * j) / n), r, r, 0.15]);
  }
  return l;
};
/** A shut room at the side, 0 is the left one. Its wall is so thick that only a wide blade reaches over it. */
const barred = (side: 0 | 1, from: number, to: number): Wall[] => {
  const x = side ? 26 : 8,
    out = side ? 36 : 0;
  return [
    ["x", x + 0.5, from, x + 0.5, to, 0.5],
    ["x", x, from, out, from, 0.8],
    ["x", x, to, out, to, 0.8],
  ];
};
/** Rooms, four in a row, 9 wide and 11 high. Every line: the floor above the row, then its walls between the rooms. 1 is shut. */
const rooms = (top: number, ...rows: [string, string?][]): Wall[] => {
  const l: Wall[] = [];
  rows.forEach(([floor, side = ""], j) => {
    const y = top + j * 11;
    [...floor].forEach((c, i) => {
      if (c === "1") l.push(["x", i * 9, y, i * 9 + 9, y, 0.9]);
    });
    [...side].forEach((c, i) => {
      if (c === "1") l.push(["x", i * 9 + 9, y, i * 9 + 9, y + 11, 0.9]);
    });
  });
  return l;
};
export const DEEPER: Plan[] = [
  /* the first lantern: who takes it too early, wastes it */
  {
    id: "e1",
    name: "Somebody's lantern",
    h: 172,
    lamp: 21,
    seed: 21,
    layers: [
      ["y", 74],
      ["y", 110],
    ],
    blobs: [
      ["c", 8, 24, 4, 2.6],
      ["c", 27, 40, 4, 3],
      ["g", 8, 66, 4, 2.4],
      ["g", 28, 84, 4, 2.4],
      ["g", 9, 104, 4, 2.4],
      ["g", 28, 120, 4, 3],
    ],
    bits: [
      ["c", 8, 18, 120, 1.4],
      ["x", 6, 40, 130, 1.7],
    ],
    lights: [
      [18, 56],
      [14, 104],
    ],
    door: 24,
    find: [6, 122],
    par: 155,
  },
  /* old tunnels: quick, but they wind */
  {
    id: "e2",
    name: "Somebody was here before",
    h: 210,
    lamp: 20,
    seed: 35,
    layers: [
      ["y", 40],
      ["r", 84],
    ],
    blobs: [
      ["c", 8, 22, 5, 3],
      ["g", 29, 60, 4, 2.6],
      ["g", 8, 80, 4, 2.6],
      ["d", 28, 112, 2.4, 2],
      ["d", 7, 140, 3, 2],
      ...way(".", 2.9, [27, 16], [28, 40], [20, 54], [8, 60], [7, 74]),
      ...way(".", 2.9, [20, 54], [24, 78], [30, 92], [22, 104], [10, 112], [8, 132]),
      ...way(".", 2.9, [22, 104], [28, 124], [27, 146], [16, 158], [14, 178]),
    ],
    bits: [
      ["c", 8, 18, 170, 1.4],
      ["g", 5, 90, 190, 1.2],
    ],
    lights: [
      [8, 134],
      [14, 180],
    ],
    door: 27,
    find: [31, 142],
    par: 190,
  },
  /* a tiny lamp and a chain of lanterns: spend them on gold, or keep them for the door? */
  {
    id: "e3",
    name: "One light after another",
    h: 180,
    lamp: 18,
    seed: 22,
    layers: [
      ["y", 60],
      ["r", 130],
    ],
    blobs: [
      ["c", 8, 22, 5, 3],
      ["c", 28, 26, 5, 3],
      ["g", 18, 40, 4, 2.4],
      ["g", 28, 54, 4, 2.6],
      ["g", 8, 74, 4, 3],
      ["g", 28, 96, 4, 3],
      ["d", 8, 118, 3, 2],
      ["d", 28, 142, 3, 2],
    ],
    bits: [
      ["c", 12, 18, 150, 1.4],
      ["g", 4, 60, 160, 1.2],
      ["x", 6, 30, 160, 1.7],
    ],
    lights: [
      [8, 40],
      [28, 66],
      [8, 88],
      [28, 110],
      [8, 134],
      [26, 156],
    ],
    door: 9,
    find: [31, 126],
    par: 200,
  },
  /* the only mine where the blade comes first: it reaches over the grey stone */
  {
    id: "f1",
    name: "Behind bars",
    h: 170,
    lamp: 40,
    seed: 24,
    layers: [
      ["y", 60],
      ["r", 124],
    ],
    blobs: [
      ["c", 18, 24, 5, 2.6],
      ["g", 4, 50, 5, 18, 0],
      ["g", 32, 62, 5, 18, 0],
      ["d", 4, 96, 5, 16, 0],
      ["d", 32, 108, 5, 16, 0],
      ...way(".", 2.6, [12, 37], [12, 63]),
      ...way(".", 2.6, [23, 49], [23, 75]),
      ...way(".", 2.6, [12, 85], [12, 107]),
      ...way(".", 2.6, [23, 97], [23, 119]),
    ],
    walls: [...barred(0, 34, 66), ...barred(1, 46, 78), ...barred(0, 82, 110), ...barred(1, 94, 122)],
    bits: [["c", 5, 18, 34, 1.3]],
    price: { blade: [180, 500, 1200], motor: [450, 1600, 4000] },
    door: 18,
    find: [5, 118],
    par: 200,
  },
  /* nothing to dig over the lake: what makes the way has to come along from the top */
  {
    id: "f2",
    name: "The empty hall",
    h: 180,
    lamp: 40,
    seed: 25,
    layers: [
      [".", 40],
      ["w", 82],
      ["s", 106],
      ["y", 116],
      ["r", 144],
    ],
    blobs: [
      ["c", 8, 24, 5, 3],
      ["c", 28, 30, 5, 3],
      ["x", 9, 58, 4, 5],
      ["x", 27, 68, 4, 5],
      ["g", 8, 114, 4, 3],
      ["g", 28, 120, 4, 3],
      ["d", 18, 136, 3, 2],
    ],
    bits: [
      ["c", 8, 110, 160, 1.4],
      ["g", 4, 126, 160, 1.2],
    ],
    door: 9,
    find: [30, 140],
    par: 155,
  },
  /* a bed that nobody can pay for: only the best is worth the way */
  {
    id: "f3",
    name: "The thimble",
    h: 170,
    lamp: 36,
    seed: 36,
    layers: [
      ["y", 44],
      ["r", 104],
    ],
    blobs: [
      ["c", 8, 22, 5, 3],
      ["c", 28, 26, 5, 3],
      ["g", 28, 52, 5, 4],
      ["g", 8, 62, 5, 4],
      ["d", 28, 88, 5, 4],
      ["d", 8, 120, 5, 4],
    ],
    bits: [
      ["c", 10, 18, 100, 1.4],
      ["x", 7, 40, 160, 1.8],
    ],
    price: { bed: [2500, 5000, 9000], motor: [600, 2400, 5600] },
    door: 18,
    find: [30, 132],
    par: 190,
  },
  /* a soft way winds through hard ground. The third motor is hardly to be paid */
  {
    id: "g1",
    name: "The soft way",
    h: 190,
    lamp: 42,
    seed: 29,
    layers: [
      ["y", 34],
      ["r", 70],
      ["y", 128],
      ["r", 150],
      ["y", 176],
    ],
    blobs: [
      ...way(
        "s",
        3.6,
        [10, 30],
        [10, 46],
        [27, 58],
        [28, 78],
        [12, 90],
        [7, 108],
        [20, 124],
        [29, 138],
        [24, 156],
        [10, 168],
        [9, 178],
      ),
      ["c", 8, 22, 5, 3],
      ["c", 28, 24, 5, 3],
      ["g", 29, 68, 3, 3],
      ["g", 8, 100, 3, 3],
      ["d", 28, 132, 2.6, 2],
      ["g", 24, 150, 3, 3],
      ["d", 18, 104, 3, 2],
    ],
    bits: [
      ["c", 8, 18, 34, 1.4],
      ["g", 4, 60, 160, 1.2],
    ],
    price: { motor: [420, 2600, 6000] },
    door: 9,
    find: [30, 104],
    par: 170,
  },
  /* skin after skin, and every skin hides something better */
  {
    id: "g2",
    name: "The onion",
    h: 180,
    lamp: 42,
    seed: 27,
    layers: [
      ["y", 134],
      ["r", 150],
    ],
    blobs: [
      ["c", 7, 22, 5, 3],
      ["c", 28, 26, 4, 3],
      ["y", 18, 80, 24, 42, 0.05],
      ["c", 18, 80, 19, 35, 0.05],
      ["y", 18, 80, 17, 32, 0.05],
      ["r", 18, 80, 14.5, 27, 0.05],
      ["g", 18, 80, 10, 19, 0.05],
      ["r", 18, 80, 8.5, 16.5, 0.05],
      ["d", 18, 80, 4, 8, 0.1],
    ],
    bits: [
      ["c", 6, 18, 40, 1.4],
      ["g", 4, 126, 170, 1.2],
    ],
    door: 9,
    find: [18, 92],
    par: 190,
  },
  /* one way down, and a long side way with the best of it */
  {
    id: "g3",
    name: "The maze",
    h: 180,
    lamp: 44,
    seed: 28,
    layers: [
      ["y", 96],
      ["r", 126],
    ],
    blobs: [
      ["c", 7, 22, 5, 3],
      ["c", 28, 20, 5, 2.4],
      ["g", 5, 36, 3, 2.6],
      ["g", 31, 47, 3, 2.6],
      ["d", 31, 58, 3, 2.6],
      ["g", 22, 80, 3, 2.6],
      ["g", 31, 91, 3, 2.6],
      ["d", 5, 102, 3, 2.4],
    ],
    walls: rooms(
      30,
      ["1110", "010"],
      ["1101", "001"],
      ["0111", "100"],
      ["0101", "010"],
      ["1010", "001"],
      ["0110", "010"],
      ["1001", "000"],
      ["1110"],
    ),
    bits: [["c", 12, 18, 170, 1.3]],
    lights: [[13, 58]],
    price: { motor: [320, 1000, 3000] },
    door: 9,
    find: [22, 58],
    par: 210,
  },
  /* a long lake, and what lies on the islands pays for the next one */
  {
    id: "h1",
    name: "Stepping stones",
    h: 180,
    lamp: 44,
    seed: 30,
    layers: [
      ["w", 48],
      ["y", 112],
      ["r", 146],
    ],
    blobs: [
      ["c", 8, 24, 5, 3],
      ["c", 28, 32, 5, 3],
      ["s", 9, 62, 6, 4, 0.2],
      ["g", 9, 62, 2.4, 2],
      ["s", 27, 76, 6, 4, 0.2],
      ["g", 27, 76, 2.4, 2],
      ["s", 11, 92, 6, 4, 0.2],
      ["d", 11, 92, 2, 1.6],
      ["g", 28, 122, 4, 3],
      ["d", 8, 134, 3, 2],
    ],
    bits: [
      ["c", 10, 18, 44, 1.4],
      ["g", 5, 116, 170, 1.2],
      ["x", 5, 118, 165, 1.8],
    ],
    door: 27,
    find: [31, 96],
    par: 195,
  },
  /* a moat, a wall, and the gate is where nobody looks */
  {
    id: "h2",
    name: "The castle",
    h: 190,
    lamp: 40,
    seed: 32,
    layers: [
      ["y", 44],
      ["r", 130],
    ],
    blobs: [
      ["c", 8, 24, 5, 3],
      ["c", 28, 28, 4, 3],
      ["w", 18, 84, 16, 22, 0.15],
      ["x", 18, 84, 11, 16, 0.08],
      ["s", 18, 84, 8.8, 13.6, 0.05],
      ["d", 18, 78, 5, 5, 0.2],
      ["g", 18, 92, 6, 2.5, 0.2],
      ["s", 18, 99, 3.2, 4, 0],
      ["g", 5, 54, 3, 2],
      ["g", 31, 116, 3, 2],
    ],
    bits: [
      ["c", 12, 18, 180, 1.4],
      ["g", 4, 120, 180, 1.2],
    ],
    lights: [[18, 71]],
    door: 26,
    find: [18, 86],
    par: 170,
  },
  /* the longest way: a hall, bars, a lake, and the heart */
  {
    id: "h3",
    name: "The heart of the hill",
    h: 270,
    lamp: 32,
    seed: 40,
    layers: [
      ["y", 38],
      ["r", 128],
      ["y", 226],
    ],
    blobs: [
      ["c", 8, 22, 5, 3],
      ["c", 28, 26, 5, 3],
      ["g", 8, 44, 4, 3],
      [".", 18, 66, 14, 11, 0.25],
      ["w", 18, 86, 30, 5, 0.15],
      ["d", 32, 108, 5, 14, 0],
      ["g", 4, 108, 5, 14, 0],
      ...way(".", 2.6, [18, 97], [18, 121]),
      [".", 18, 108, 7, 11, 0],
      ["c", 18, 172, 22, 36, 0.05],
      ["r", 18, 172, 20, 33, 0.05],
      ["g", 18, 172, 12, 22, 0.05],
      ["r", 18, 172, 10.5, 19, 0.05],
      ["d", 18, 172, 5, 9, 0.1],
      ["d", 30, 236, 3, 2],
    ],
    walls: [...barred(0, 96, 120), ...barred(1, 96, 120)],
    bits: [
      ["c", 10, 18, 60, 1.4],
      ["g", 5, 214, 255, 1.2],
    ],
    lights: [
      [28, 72],
      [18, 132],
      [6, 214],
    ],
    price: { motor: [360, 1500, 4200] },
    door: 9,
    find: [18, 186],
    par: 225,
  },
].map((p) => ({ ...p, smooth: true })) as Plan[];
