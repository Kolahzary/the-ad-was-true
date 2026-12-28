// The mine of the day: made by rules from a number. Only numbers that a simulated driver has finished are used.
import { random, type Plan } from "./ground.ts";
import { DAYS } from "./days.ts";
const NAMES = [
  "Old Berta",
  "The deep Monday",
  "Lucky shaft",
  "The mole's way",
  "Cold cellar",
  "Grandpa's mine",
  "The bent shaft",
  "Copper lane",
  "The long ladder",
  "Quiet hill",
  "The seventh shaft",
  "Badger hole",
];
export const planOf = (seed: number): Plan => {
  const r = random(seed * 31 + 7),
    n = (a: number, b: number) => Math.round(a + r() * (b - a)),
    side = () => (r() < 0.5 ? n(6, 10) : n(26, 30)),
    h = n(130, 190),
    layers: Plan["layers"] = [["y", n(36, 60)]],
    blobs: Plan["blobs"] = [],
    walls: Plan["walls"] = [];
  let y = layers[0][1];
  while (y < h - 45) {
    y += n(30, 48);
    layers.push([["s", "y", "r", "r"][n(0, 3)], y]);
  }
  blobs.push(["c", side(), n(22, 28), 5, 3], ["c", side(), n(30, 40), 4, 3]);
  for (let d = 48; d < h - 20; d += n(16, 26)) blobs.push([r() < 0.24 && d > 80 ? "d" : "g", side(), d, 3.6, 2.6]);
  const extra = n(0, 3);
  if (extra === 0) blobs.push(["w", 18, n(56, h - 40), 30, n(4, 6), 0.2]);
  if (extra === 1) for (let i = 0; i < 3; i++) blobs.push(["v", side(), n(30, h - 30), n(6, 9), n(5, 8)]);
  if (extra === 2)
    for (let i = 0, d = n(40, 60); i < 3 && d < h - 16; i++, d += n(24, 36)) {
      const left = (i + seed) % 2;
      walls.push(["x", left ? 0 : 13, d, left ? 23 : 36, d + n(-4, 4), 1.2]);
    }
  if (extra === 3) for (let i = 0; i < 2; i++) blobs.push(["w", side(), n(50, h - 30), n(8, 12), n(5, 8), 0.3]);
  return {
    id: "today",
    name: NAMES[seed % NAMES.length],
    h,
    lamp: n(34, 46),
    seed: seed + 500,
    layers,
    blobs,
    walls,
    bits: [
      ["c", n(8, 16), 18, h - 20, 1.4],
      ["g", n(3, 7), 60, h - 10, 1.3],
      ["x", n(4, 9), 28, h - 16, 1.8],
    ],
    door: n(8, 27),
    find: [side(), n(40, h - 30)],
    par: 0,
  };
};
/** The number behind the seed is the best time of a simulated driver. For the star there is more. */
export const todayOf = (day: number): Plan => {
  const n = DAYS.length,
    [seed, par] = DAYS[((day % n) + n) % n];
  return { ...planOf(seed), par: Math.round((par * 1.7 + 15) / 5) * 5 };
};
/** What there is to find in the mine of the day, 0 to 11. */
export const findOf = (day: number) => (((day * 5) % 12) + 12) % 12;
