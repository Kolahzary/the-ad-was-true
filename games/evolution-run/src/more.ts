// The levels after the first 15, laid by hand. Here the road forks: an obstacle can have two sides that want two ages, and a hedge can
// split the road, so that one gets everything on the side one has chosen.
import type { Age, Course, Item, Place, Stretch } from "./sim";

/** A part: the age its obstacle wants, or two ages for its two sides, and the rows before it, written as below. */
export type Part = [want: Age | [Age, Age], rows: string, world?: Place];
export interface Laid {
  name: string;
  hint: string;
  world: Place;
  speed: number;
  start: Age;
  parts: Part[];
  boss?: Part[];
  /** Every king is another one, and falls at the first hit. */
  kings?: boolean;
  /** Two kings side by side: where the one on the right comes from. */
  second?: Place;
}
const LANES = [-2, 0, 2],
  ROW = 3.2;

/** The rows of a part, from near to far:
    `+.-`     coins on the three lanes, blue + and orange -, h is a heart
    `o.o` `x.x`  snowballs, falling rocks
    `3|-6`    a pair of gates, `3~-6` a pair that swaps, `3@1.3` one that slides and is at 1.3 when you get there
    `[` `]`   a hedge begins and ends; without an end it goes on to the obstacle
    `+^x`     what lies to the left and to the right of a hedge
    `_`       a free row: before a hedge there has to be time to look. `!` the obstacle comes sooner than usual */
const rowsOf = (rows: string, z: number): { items: Item[]; ways: [number, number][]; z: number } => {
  const items: Item[] = [],
    ways: [number, number][] = [];
  let end = 11,
    danger = false;
  const add = (kind: Item["kind"], x: number, d = 0, e = 0) => items.push({ kind, z, x, d, e }),
    small = (c: string, x: number) => {
      if (c === "h") add("heart", x);
      else if (c === "o" || c === "x") add(c === "o" ? "ball" : "meteor", x);
      else if (c !== ".") add("time", x, c === "+" ? 1 : -1);
    };
  for (const row of rows.trim().split(/\s+/)) {
    const pair = /^(-?\d)([|~])(-?\d)$/.exec(row),
      slide = /^(-?\d)@(-?[\d.]+)$/.exec(row),
      dodge = /^[ox.]*[ox][ox.]*$/.test(row);
    if (dodge && !danger) z += 2;
    danger = dodge;
    if (row === "_") z += ROW;
    else if (row === "!") end -= 5;
    else if (row === "[") ways.push([z, 1e9]);
    else if (row === "]") ways[ways.length - 1][1] = z - 1;
    else if (pair) {
      z += 3;
      add(pair[2] === "~" ? "flip" : "gates", 0, +pair[1], +pair[3]);
      z += 5.5;
    } else if (slide) {
      z += 3;
      add("slide", +slide[2], +slide[1]);
      z += 5.5;
    } else if (dodge) {
      [...row].forEach((c, i) => {
        small(c, LANES[i]);
      });
      z += 8;
    } else if (row[1] === "^") {
      small(row[0], -1.6);
      small(row[2], 1.6);
      /* wider apart than elsewhere: they are there to be counted */
      z += 4.4;
    } else {
      [...row].forEach((c, i) => small(c, LANES[i]));
      z += ROW;
    }
    if (row === "[") z += 4;
  }
  return { items, ways, z: z + end };
};

export const lay = (l: Laid): Course => {
  const stretches: Stretch[] = [];
  let z = 12,
    world = l.world;
  for (const [k, [want, rows, place]] of [...l.parts, ...(l.boss ?? [])].entries()) {
    const r = rowsOf(rows, z),
      [left, right] = Array.isArray(want) ? want : [want];
    world = place ?? world;
    stretches.push({
      want: left,
      ...(right && { or: right }),
      z: r.z,
      items: r.items,
      boss: k >= l.parts.length,
      ...(r.ways.length && { ways: r.ways.map(([a, b]): [number, number] => [a, Math.min(b, r.z + 1)]) }),
      world,
    });
    z = r.z + (rows.includes("!") ? 5 : 8);
  }
  const { start, speed, kings, second } = l;
  return { start, speed, hits: l.boss ? l.boss.length - 2 : 0, stretches, kings, second };
};
/** Three levels each. */
export const CHAPTERS = ["Crossroads", "Every step counts", "Think ahead", "The way home"];
export const MORE: Laid[] = [
  {
    name: "Two doors",
    hint: "The road forks. Choose who you want to be!",
    world: "Meadow",
    speed: 10,
    start: 3,
    parts: [
      [[4, 1], "+.- +.- .+-"],
      [[1, 5], "-.+ -.+ 3|-3 +.-"],
      [[2, 4], "+-+ 3|-3 -+-"],
      [[5, 1], "+-+ -6|3 .+- .+-", "Desert"],
      [[3, 5], ".+- 3|6 -.+ -.+"],
      [[4, 2], "+-. -3@0.6 +.- .-+"],
      [[1, 3], "+-+ -3|3 ..+ -++"],
      [[2, 5], ".+- -6@0.6 ++- ++-"],
    ],
  },
  {
    name: "Count first",
    hint: "On a side you get everything. Count first!",
    world: "Meadow",
    speed: 9,
    start: 1,
    parts: [
      [2, "_ [ +^- +^- +^- ] _"],
      [4, "_ _ [ 3|3 +^+ -^+ +^. ] -.+"],
      [1, "_ _ [ -3|-6 -^- -^. ] -+- -+-"],
      [3, "-.+ [ +^+ 6|3 -^. -^. ] +.-", "Snow"],
      [5, "+-+ [ +^+ +^. 3|6 .^- .^- .^- ] --+"],
      [2, "_ _ [ -6|-3 -^- .^- ] -++ -+-"],
      [4, "+-. [ 6|3 .^+ ] _ [ -^+ -^+ -^. ] .+."],
    ],
  },
  {
    name: "Two kings",
    hint: "Two kings, two fears. Hit the one that fears you!",
    world: "Desert",
    speed: 10,
    start: 2,
    parts: [
      [[3, 1], "..+ -3|-6 -+-"],
      [4, "_ _ [ .^+ +^- -^. ] --+ 3|6 +-+ ..+"],
      [[2, 5], "..+ -.+ -3@-1.3 -+-"],
      [3, ".-+ [ -3|3 -^. .^- ] -.+ -+-"],
    ],
    second: "Meadow",
    boss: [
      [[5, 3], "+-- -6|6 -++"],
      [[1, 4], ".+. 3|-3 +.-"],
      [[2, 5], "-++ +-- 3|6 .+."],
      [[4, 1], "-+- -3|-6 ..+ --+"],
      [[3, 5], "+.- 6|3 +-."],
    ],
  },
  {
    name: "Up the stairs",
    /* three steps for each age, no more: without the single gates one miss would be the end */
    hint: "One age at a time. Missed one? A gate helps you to catch up.",
    world: "Meadow",
    speed: 9,
    start: 1,
    parts: [
      [2, "+-- +-- ++- !"],
      [3, "0|3 ++- +-- ++- !"],
      [4, "-++ -+- .+- !", "Desert"],
      [5, "3|0 +.- ++- ++- !"],
      [4, "-+. --+ --+ !"],
      [3, "0|-3 .-+ --+ .-. !", "Snow"],
      [2, ".-. .-+ --+ !"],
      [1, "-3|0 --+ --+ --+ !"],
      [2, "+-+ +.. ++- !", "Night"],
      [3, "0|3 ++- -+. .+. !"],
      [4, "-++ -.+ -.+ !"],
      [5, "0|3 ++- +-+ +.- !"],
      [1, "-6|-3 --+ -6|6 !", "Volcano"],
    ],
  },
  {
    name: "Stay who you are",
    hint: "You are right already. Stay that way!",
    world: "Snow",
    speed: 10.5,
    start: 3,
    parts: [
      [3, "+-- +.. -+."],
      [3, "-.+ 6|-3 -.+ .+- ++-"],
      [3, ".oo +-- -3|3 ++- +.-"],
      [2, "-+. -3|-6 .-."],
      [2, "+-+ -3|-6 +.. -6|3 +-. +-.", "Night"],
      [2, ".+- -3~-6 .+. ++-"],
      [5, "3|6 +.. 3|6"],
      [5, ".+. -3|-6 +-+ +--"],
      [5, "+.. -3~3 +.-"],
    ],
  },
  {
    name: "On the edge",
    hint: "The next one comes at once. Stand at the edge of your age!",
    world: "Snow",
    speed: 10,
    start: 1,
    parts: [
      [2, "..+ -++ -++ -.+"],
      [3, "-.+ !"],
      [[5, 1], ".+- 6|3 -.+ .-."],
      [3, ".-. -6|3 +.. 3|-6 .-."],
      [[4, 2], "+.- -3|6 ..+ +.."],
      [5, ".-. -6|6 ++- 6|3 -.+"],
    ],
    boss: [
      [3, ".+- -3|-6 +-+ +.-"],
      [4, "+-+ !"],
      [2, ".-+ 6|-6 .+- -.+"],
      [1, "-.+ !"],
      [3, ".+. 3|6 --+"],
    ],
  },
  {
    name: "And then?",
    hint: "Look at “then” before you choose a side.",
    world: "Meadow",
    speed: 10,
    start: 3,
    parts: [
      [[2, 4], "-.+ -3|-6 -.+"],
      [1, "+.. +-+ !"],
      [[3, 5], "+.. -6|6 +.. -3|6 .-."],
      [4, ".+. -3|3 .+-"],
      [[1, 4], "+-. 3|-3 ..+ -3|6", "Volcano"],
      [5, "--+ +-. !"],
      [2, "++- -3|-6 +-- +-."],
      [[4, 1], "-.+ .+. 6|-6 .+.", "Desert"],
      [[2, 5], "-+. +.. !"],
      [3, "0|-3 -++ ++- -6|3"],
    ],
  },
  {
    name: "Two roads",
    hint: "Each side has its own end. Which one fits?",
    world: "Desert",
    speed: 9,
    start: 2,
    parts: [
      [[4, 1], "-+. +-- [ .^- .^- .^-"],
      [[2, 5], ".+- -6|3 --+ [ .^+ -3|6 +^+"],
      [[1, 3], ".-+ 6|-6 ..+ [ -3|3 -^+ -^+"],
      [4, "+.. -3|3 -.+ 3|6 .-+"],
      [[5, 2], ".+- .+. [ 6|3 +^. -^+ -^-", "Night"],
      [[4, 3], "+-- 6|-3 +.- [ -^. 3|-6 -^+ -^."],
      [[2, 1], ".-+ -6|6 -+. [ -^- .^- 3|3 -^-"],
    ],
  },
  {
    name: "Wolf and dragon",
    hint: "Hit the king that brings you nearer to the next.",
    world: "Night",
    speed: 10.5,
    start: 3,
    parts: [
      [[4, 2], "++- -6~-3 +.."],
      [1, "-+. +.-"],
      [[3, 5], "++- 6~3 --+ --+"],
      [2, "..+ [ -6|-3 -^- -^. ] -+."],
      [[1, 4], "--+ 3~-6 ..+ +-."],
    ],
    second: "Volcano",
    boss: [
      [[2, 5], "+-+ -6~3 +.-"],
      [[4, 1], ".-. +.-"],
      [[3, 1], ".-+ 6~-3 -++"],
      [[5, 2], ".-+ -+."],
      [[1, 4], ".+. 6~-3 +-+ .-."],
    ],
  },
  {
    name: "The end of time",
    hint: "Nothing comes after the robot, nothing before the caveman.",
    world: "Snow",
    speed: 9,
    start: 5,
    parts: [
      [4, "_ _ [ +^- +^- -^- -^+ -^+ ]"],
      [5, ".-+ [ 6|0 -^- -^- -^- 0|6 ] --+"],
      [3, "_ _ _ [ 6|-3 -3|6 -3|-3 ] +-+"],
      [1, "++- 6|-6 .-.", "Volcano"],
      [2, ".-. [ -^+ -^+ +^+ +^- +^- ] _"],
      [2, "-+- [ 3|-6 -6|3 ] +.."],
      [1, "-+- -++ 3|-3"],
      [3, "_ _ _ [ -6|3 3|-6 3|3 ] -.+"],
    ],
  },
  {
    name: "Look twice",
    hint: "It swaps, slides and falls. Look twice!",
    world: "Night",
    speed: 11,
    start: 4,
    parts: [
      [[2, 5], "++- -3~3 .+- .-."],
      [[1, 3], ".xx 6~-6 +.. +.."],
      [4, "+-- 3~-3 -+- 6~-6", "Volcano"],
      [[2, 5], "x.x ..+ -3~3 ++-"],
      [5, "..+ ..+ -3|6 [ x^3 .^+ .^+ ]"],
      [3, "-++ -3~-6 x.x +.-", "Snow"],
      [[3, 5], "3~6 --+ .oo -.+ --+"],
      [[4, 1], "oo. -3@1.3 -+- -+-"],
    ],
  },
  {
    name: "The way home",
    hint: "Five worlds, five kings, and then home.",
    world: "Volcano",
    speed: 11,
    start: 5,
    parts: [
      [[3, 1], ".xx .-+ -6|3 --+"],
      [5, "-++ [ .^+ -6|3 .^- ] +-+ -3|6 -+.", "Night"],
      [[2, 4], "--+ 6~-6 .-+ +--"],
    ],
    kings: true,
    boss: [
      [[1, 3], "-+. -.+ 3~-3 .+-", "Volcano"],
      [[4, 2], "-++ -6|6 ..+ 3|6 -+.", "Night"],
      [[5, 2], "o.o +-+ 3|-3 .-.", "Snow"],
      [[1, 3], "+.. -6@-0.6 +-. -+-", "Desert"],
      [[2, 5], ".+- -3|6 .-+ +--", "Meadow"],
      [[4, 1], "+-. 6|-3 -++ +-+", "Desert"],
      [[3, 5], "-.+ -3|6 .+- --+", "Meadow"],
    ],
  },
];
