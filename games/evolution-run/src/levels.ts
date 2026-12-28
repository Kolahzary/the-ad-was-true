// The 15 levels. Each part is drawn from a fixed number, and thrown away until it is fair and cannot be done by standing still.
import { BAND, LAST, ageOf, effect, reach, shift, type Age, type Course, type Item, type Stretch } from "./sim";

export type Place = "Meadow" | "Desert" | "Snow" | "Night" | "Volcano";
export interface Level {
  world: Place;
  start: Age;
  wants: Age[];
  speed: number;
  boss?: Age[];
}
const L = (world: Place, speed: number, start: Age, wants: Age[], boss?: Age[]): Level => ({
  world,
  speed,
  start,
  wants,
  boss,
});
export const levels: Level[] = [
  L("Meadow", 9, 1, [2, 1, 3, 2]),
  L("Meadow", 9.5, 2, [3, 1, 4, 3, 5]),
  L("Meadow", 10, 1, [3, 4, 2], [1, 3, 2, 4, 1]),
  L("Desert", 10, 2, [4, 3, 1, 2, 5]),
  L("Desert", 10.5, 3, [1, 3, 5, 4, 2]),
  L("Desert", 10.5, 1, [2, 4, 3], [5, 3, 4, 2, 5]),
  L("Snow", 10.5, 4, [2, 3, 1, 4, 5]),
  L("Snow", 11, 2, [5, 4, 2, 1, 3]),
  L("Snow", 11, 3, [1, 4, 5], [3, 1, 2, 4, 3]),
  L("Night", 11, 1, [3, 5, 2, 4, 1]),
  L("Night", 11.5, 5, [4, 1, 3, 2, 5]),
  L("Night", 11.5, 2, [3, 1, 4], [2, 5, 3, 1, 4]),
  L("Volcano", 11.5, 3, [5, 2, 4, 1, 3, 5]),
  L("Volcano", 12, 1, [4, 2, 5, 3, 1, 4]),
  L("Volcano", 12, 2, [1, 5, 3], [4, 2, 5, 1, 3]),
];

/* rows of three lanes: + coin forward, - coin back */
const CHUNKS = [
  ["+.-", "+.-", "+.-"],
  ["+.-", ".+-", "-.+"],
  ["-+-", "-+-", "-+-"],
  ["+-+", "+-+", "+-+"],
  ["+..", "-+.", "..+"],
  ["+-.", ".+-", "-.+"],
  ["++-", "-++", "+-+"],
  ["-.-", ".+.", "-.-", ".+."],
  ["+..", "+.-", "..-"],
  [".+.", "+-+", ".+."],
];
const LANES = [-2, 0, 2],
  ROW = 3.2;
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** One try at a part that starts at z. */
const draw = (r: () => number, z: number, want: Age, world: Place, late: number, boss: boolean): Stretch => {
  const items: Item[] = [],
    add = (kind: Item["kind"], x: number, d = 0, e = 0) => items.push({ kind, z, x, d, e }),
    of = <E>(a: E[]) => a[Math.floor(r() * a.length)];
  const coins = () => {
    const swap = r() < 0.5,
      flip = r() < 0.5;
    for (const row of of(CHUNKS)) {
      for (let i = 0; i < 3; i++) {
        const c = row[flip ? 2 - i : i];
        if (c !== ".") add("time", LANES[i], (c === "+") === swap ? -1 : 1);
      }
      z += ROW;
    }
    z += 1.5;
  };
  const gate = () => {
    z += 3;
    const s = r() < 0.5 ? 1 : -1;
    if (world === "Desert" && r() < 0.7) add("slide", of([-1.3, -0.6, 0.6, 1.3]), of([3, -3, 6, -6]));
    else {
      const [d, e] = of([
        [3, -3],
        [3, -3],
        [3, 6],
        [-3, -6],
        [6, -3],
        [3, -6],
      ]);
      add(world === "Night" && r() < 0.75 ? "flip" : "gates", 0, s > 0 ? d : e, s > 0 ? e : d);
    }
    z += 5.5;
  };
  const dodge = () => {
    z += 2;
    for (let k = 0; k < 2; k++) {
      const free = of([0, 1, 2]),
        wide = world === "Snow" ? late < 7 : late < 13 || !k;
      LANES.forEach((x, i) => {
        if (wide ? i === free : i !== free) add(world === "Snow" ? "ball" : "meteor", x);
        else if (r() < 0.5) add("time", x, r() < 0.5 ? 1 : -1);
      });
      z += 8;
    }
  };
  const parts = [coins, gate, coins];
  if (late > 0 && !boss) parts.push(coins);
  if (world === "Snow" || (world === "Volcano" && r() < 0.8)) parts.splice(1 + Math.floor(r() * 2), 0, dodge);
  parts.forEach((f) => f());
  if (r() < 0.12 && late > 0 && !boss) add("heart", of(LANES));
  return { want, z: z + 11, items, boss };
};
/** The age you end with by running straight at x. */
const straight = (s: Stretch, from: number, x: number) =>
  ageOf(
    s.items.reduce((t, it) => {
      const e = effect(it, x);
      return typeof e === "number" ? shift(t, e) : t;
    }, from),
  );

export const course = (i: number): Course => {
  const l = levels[i],
    r = random(i * 7919 + 17),
    stretches: Stretch[] = [];
  let z = 12,
    before = l.start;
  [...l.wants, ...(l.boss ?? [])].forEach((want, k) => {
    const mid = (before - 1) * BAND + 1;
    let best: Stretch | null = null,
      least = LAST + 2;
    if (i === 0 && k < 2) best = lesson(z, want, k); // the first two parts teach the two colours
    for (let tries = 0; !best || (least > 0 && tries < 4000 && !(i === 0 && k < 2)); tries++) {
      const s = draw(r, z, want, l.world, i, k >= l.wants.length);
      if (straight(s, mid, 0) === want) continue;
      const lost = reach(s).size;
      if (lost < least) {
        best = s;
        least = lost;
      }
    }
    stretches.push(best);
    z = best.z + 8;
    before = want;
  });
  return { start: l.start, speed: l.speed, hits: l.boss ? 3 : 0, stretches };
};
/** Part 1: only blue coins. Part 2: only orange ones. */
const lesson = (z: number, want: Age, k: number): Stretch => {
  const items: Item[] = [];
  for (const x of k ? [2, 2, 0, -2, -2] : [-2, -2, 0, 2]) {
    items.push({ kind: "time", z, x, d: k ? -1 : 1, e: 0 });
    z += ROW;
  }
  return { want, z: z + 9, items, boss: false };
};
/** The fake ad: all blue, straight into a rock wall. */
export const AD: Course = {
  start: 1,
  speed: 12,
  hits: 0,
  stretches: [
    {
      want: 1,
      z: 66,
      boss: false,
      items: [
        ...[-2, -2, 0, 2, 2, 2].map((x, k): Item => ({ kind: "time", z: 14 + k * 3.2, x, d: 1, e: 0 })),
        { kind: "gates", z: 38, x: 0, d: 6, e: -3 },
        ...[0, 0, 2, 2].map((x, k): Item => ({ kind: "time", z: 43 + k * 3.2, x, d: 1, e: 0 })),
      ],
    },
  ],
};
