// The levels. The first 15 are here: each part is drawn from a fixed number, chosen so that it is fair and cannot be done by standing
// still. The ones after them are laid by hand, in more.ts.
import { MORE, lay } from "./more";
import {
  BAND,
  LAST,
  ageOf,
  effect,
  reach,
  shift,
  type Age,
  type Course,
  type Item,
  type Place,
  type Stretch,
} from "./sim";

export interface Level {
  world: Place;
  start: Age;
  speed: number;
  boss?: unknown;
}
interface Drawn extends Level {
  wants: Age[];
  boss?: Age[];
}
const L = (world: Place, speed: number, start: Age, wants: Age[], boss?: Age[]): Drawn => ({
  world,
  speed,
  start,
  wants,
  boss,
});
const DRAWN: Drawn[] = [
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
export const levels: Level[] = [...DRAWN, ...MORE];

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
/** seed() is where it has got to: random(r.seed()) goes on exactly like r. */
const random = (seed: number) =>
  Object.assign(
    () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    { seed: () => seed },
  );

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

/** The number each part is drawn from, found by search(). Looking for them takes too long on a phone, so they are kept here.
    After a change to the levels or to draw(), `node test.mjs seeds` prints them again. The lessons need none. */
export const SEEDS: number[][] = [
  [0, 0, 17, -2087330584],
  [7936, 503961212, 1007914488, 1511867764, -895168822],
  [1007922407, 1511875683, 2015828959, 1824005368, 432451634, -1654878967, 1248534595, 793369916],
  [23774, -127858620, 545189347, 417306953, -2053670830],
  [-1959416514, 376102575, 248220181, -135427001, -2094875208],
  [-127842782, -2087290989, 2079793913, 1880394022, 552781485, -774831052, 985217264, -605736361],
  [47531, -823611730, -902705527, 737036695, 1034013780],
  [440067529, -1143309796, 1760103766, -1463015781, 1440397781],
  [-1391490365, -951478286, -199336522, 1056758518, -1534525359, 353405351, -981783486, -1109665880],
  [71288, -1959376919, 376142170, 1000401540, -959046667],
  [-1959369000, 752220971, -1207227236, -831156354, -910250151],
  [87126, -1959361081, 376158008, -447501253, 1824076639, 936476181, 297064211, 1432853157],
  [688295612, 496472021, 304648430, 488895721, 2128637943, -1797834771],
  [440115043, 248291452, 56467861, 1696210083, 1816516177, 1624692586],
  [110883, -1959337324, 2143806381, 1951982790, 992864835, 2064712584, 353452865, 1425300614],
];
const taught = (i: number, k: number) => i === 0 && k < 2; // the first two parts teach the two colours
/** Puts the parts of a level one behind the other. */
const build = (i: number, part: (k: number, z: number, want: Age, before: Age, boss: boolean) => Stretch): Course => {
  const l = DRAWN[i],
    stretches: Stretch[] = [];
  let z = 12,
    before = l.start;
  [...l.wants, ...(l.boss ?? [])].forEach((want, k) => {
    const s = taught(i, k) ? lesson(z, want, k) : part(k, z, want, before, k >= l.wants.length);
    stretches.push(s);
    z = s.z + 8;
    before = want;
  });
  return { start: l.start, speed: l.speed, hits: l.boss ? 3 : 0, stretches };
};
export const course = (i: number): Course =>
  i >= DRAWN.length
    ? lay(MORE[i - DRAWN.length])
    : build(i, (k, z, want, _, boss) => draw(random(SEEDS[i][k]), z, want, levels[i].world, i, boss));
/** Tries parts until each is fair and cannot be done by standing still, and gives back their numbers. */
export const search = (i: number): number[] => {
  const r = random(i * 7919 + 17),
    seeds = DRAWN[i].wants.map(() => 0);
  build(i, (k, z, want, before, boss) => {
    let best: Stretch | null = null,
      least = LAST + 2;
    for (let tries = 0; !best || (least > 0 && tries < 4000); tries++) {
      const seed = r.seed(),
        s = draw(r, z, want, levels[i].world, i, boss);
      if (straight(s, (before - 1) * BAND + 1, 0) === want) continue;
      const lost = reach(s).size;
      if (lost < least) {
        best = s;
        least = lost;
        seeds[k] = seed;
      }
    }
    return best;
  });
  return seeds;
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
