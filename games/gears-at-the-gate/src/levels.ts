// The fifteen levels: three chapters with five each.
import type { Device, Foe } from "./fight.ts";
import { allOf, board, fits, ROW, type Board, type Gear, type Kind } from "./rules.ts";
export interface Level {
  id: string;
  name: string;
  /** What is said before the lever is pulled. */
  say: string;
  /** See board() in rules.ts for the signs. */
  rows: string[];
  ends: { name: Device; kind?: Kind; way?: number; heavy?: number }[];
  box: Partial<Record<Kind, number>>;
  /** Who comes, and how far away they start. */
  foes: [Foe, number][];
  /** The third star: never more gears of one's own on the board than this. */
  few: number;
  /** One machine that wins, for the bulb: kind, column, row, counted as in the map with its half steps. */
  key: string;
  /** For a machine that has to be changed: the one after it, and from which second on. */
  then?: [number, string];
}
const map = (s: string) =>
    s
      .split("\n")
      .filter((r) => r.trim())
      .map((r) => r.replaceAll(" ", "")),
  row = (kind: Foe, from: number, n: number, gap: number): [Foe, number][] =>
    Array.from({ length: n }, (_, i) => [kind, from + i * gap]);

const first: Level[] = [
  {
    id: "wind",
    name: "Wind the bow",
    say: "Drag gears onto the board, from the red one to the purple one. Then pull the lever.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . c . . . 1 . .
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .`),
    ends: [{ name: "bow", kind: "small" }],
    box: { small: 4 },
    foes: [
      ["runner", 14],
      ["runner", 17],
      ["runner", 20],
      ["runner", 26],
    ],
    few: 3,
    key: "s5,3 s7,3 s9,3",
  },
  {
    id: "left",
    name: "The other way round",
    say: "Two gears that touch turn against each other. This bow only winds to the left.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . c . . . 1 . .
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .`),
    ends: [{ name: "bow", kind: "small", way: -1 }],
    box: { small: 5 },
    foes: [
      ["raider", 12],
      ["runner", 14],
      ["raider", 16],
      ["runner", 30],
    ],
    few: 4,
    key: "s4,2 s6,2 s8,2 s10,2",
  },
  {
    id: "rust",
    name: "Old and rusty",
    say: "The rusty gears can't be moved. Three in a ring get stuck, so mind whom you touch.",
    rows: map(`
      . . . . . . . . .
       . . . # . . . .
      . . . . . s . . .
       . c . . . . 1 .
      . . . s . . . . .
       . . . . # . . .
      . . . . . . . . .`),
    ends: [{ name: "bow", kind: "small", way: 1 }],
    box: { small: 4, big: 1 },
    foes: [
      ["raider", 10],
      ["raider", 13],
      ["runner", 14],
      ["raider", 17],
      ["runner", 24],
    ],
    few: 4,
    key: "s4,2 s6,2 s8,2 s12,2",
  },
  {
    id: "hard",
    name: "Slow is strong",
    say: "Arrows bounce off a shield. The hammer breaks it, if the gear on its axle is big: slow, but three times as strong.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . . . . . 1 . .
       . . . . . . . .
      . . . # . . . . .
       . c . . # . . .
      . . . . . . . . .`),
    ends: [{ name: "hammer" }],
    box: { small: 5, big: 1 },
    foes: [
      ["shield", 10],
      ["shield", 12],
      ["shield", 13],
      ["shield", 16],
    ],
    few: 5,
    key: "s4,4 s5,3 s6,2 s8,2 b12,2",
  },
  {
    id: "both",
    name: "One crank for two",
    say: "The hammer for the shields, the bow for all the others. A big gear in the middle reaches far.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 2 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . c . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", way: -1 }],
    box: { small: 5, big: 2 },
    foes: [
      ["raider", 9],
      ["raider", 10.5],
      ["shield", 10.5],
      ["raider", 15],
      ["raider", 17],
      ["shield", 16],
      ["runner", 38],
      ["runner", 40],
    ],
    few: 6,
    key: "s7,5 s6,4 b8,2 b2,2 s12,2 s14,2",
  },
];
const second: Level[] = [
  {
    id: "hole",
    name: "The crack in the wall",
    say: "No pegs in the crack, and a small gear doesn't reach across.",
    rows: map(`
      . . . . _ . . . .
       . . . _ . . . .
      . . . . _ . . . .
       . c . _ . . 1 .
      . . . . _ . . . .
       . . . _ . . . .
      . . . . _ . . . .
       . . . _ . . . .`),
    ends: [{ name: "bow", kind: "small", way: -1 }],
    box: { small: 4, big: 1 },
    foes: [
      ["raider", 10],
      ["raider", 12],
      ["raider", 14],
      ["raider", 17],
      ["runner", 38],
    ],
    few: 2,
    key: "s5,3 b9,3",
  },
  {
    id: "farmers",
    name: "Let them in",
    say: "Two farmers are out there. The door goes up to the right, and it is heavy. Who gets to an open door, gets in.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . . .
       . . . . . . . .
      . . . . . . . 2 .
       . . . . . . . .
      . . . . c . . . .
       . . . . . . . .`),
    ends: [
      { name: "door", way: 1, heavy: 3 },
      { name: "bow", way: 1 },
    ],
    box: { small: 6, big: 2 },
    foes: [
      ["farmer", 6],
      ["farmer", 7.5],
      ["raider", 14],
      ["raider", 16],
      ["raider", 19],
    ],
    few: 6,
    key: "b10,4 s8,2 s6,2 b2,2 s14,4",
  },
  {
    id: "giant",
    name: "Two on one axle",
    say: "Two gears on one axle: in by the big one, out by the little one, and it is three times as strong. A giant needs nine.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . 1 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . c . # . . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }],
    box: { small: 3, big: 2, double: 1 },
    foes: [
      ["giant", 5],
      ["giant", 9],
    ],
    few: 4,
    key: "b4,4 s6,2 d10,2 b14,2",
  },
  {
    id: "quick",
    name: "In by the little one",
    say: "So many, and so quick! The same two on one axle, used the other way round.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . 1 .
       . . . . . . . .
      . c . . . . . . .
       . . . . . . . .`),
    ends: [{ name: "bow", kind: "small", way: 1 }],
    box: { small: 3, big: 1, double: 1 },
    foes: row("runner", 12, 13, 1),
    few: 3,
    key: "s4,6 b6,4 d10,4",
  },
  {
    id: "nine",
    name: "A giant and his friends",
    say: "The bow shoots at whoever is nearest, and a giant can take twelve arrows.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . . .
       . . . . . . . 2
      . . . . . . . . .
       . . . . . . . .
      . . . . . . c . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", kind: "small", way: 1 }],
    box: { small: 6, big: 1, double: 1 },
    foes: [
      ["raider", 7],
      ["raider", 10],
      ["giant", 7],
      ["raider", 13],
      ["giant", 11],
      ["raider", 28],
      ["raider", 30],
    ],
    few: 7,
    key: "s11,7 s9,7 b7,5 d9,3 s13,3",
  },
];
const third: Level[] = [
  {
    id: "uncle",
    name: "Grandfather's wheel",
    say: "His old double wheel sits fast. Is it any good for a giant?",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . D . . . . 1 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . c . . . . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }],
    box: { small: 4, big: 2 },
    foes: [
      ["giant", 5],
      ["giant", 9],
    ],
    few: 4,
    key: "s1,5 s2,4 b8,2 b14,2",
  },
  {
    id: "swap",
    name: "First quick, then strong",
    say: "Nobody is quick and strong at once. You can move gears in the middle of the fight, but he waits for you, and they don't.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . 1 . . . . . .
      . . . . . # . . .
       . . . . . . . .
      . . . . . . c . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }],
    box: { small: 5, big: 1 },
    foes: [...row("runner", 14, 9, 1.5), ["shield", 21], ["shield", 23], ["shield", 25]],
    few: 6,
    key: "s11,5 s9,5 b5,5 s3,3",
    then: [16, "s11,5 s9,5 s8,4 s7,3 b3,3"],
  },
  {
    id: "men",
    name: "Two at the cranks",
    say: "His sister helps, and she turns the other way round. If their gears meet, nobody turns anything.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 2 .
       . . . . . . . .
      . . . . . . . . .
       . . # . . # . .
      . . . . # . . . .
       . . c . . k . .`),
    ends: [
      { name: "door", way: 1, heavy: 3 },
      { name: "bow", way: 1 },
    ],
    box: { small: 8, big: 1 },
    foes: [
      ["farmer", 8],
      ["raider", 13],
      ["raider", 15],
      ["raider", 17],
    ],
    few: 9,
    key: "s4,6 s3,5 s4,4 b2,2 s12,6 s13,5 s12,4 s13,3 s14,2",
  },
  {
    id: "shut",
    name: "And shut it again",
    say: "Shields! The farmers have to come in, and then the door has to go down. One gear can be enough for that.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 2 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . c . . . .
       . . . . . . . .`),
    ends: [{ name: "door", way: 1, heavy: 3 }, { name: "hammer" }],
    box: { small: 4, big: 3 },
    foes: [
      ["farmer", 5],
      ["farmer", 6],
      ["farmer", 7],
      ["shield", 13],
      ["shield", 16],
      ["shield", 18],
      ["shield", 20],
    ],
    few: 7,
    key: "s6,6 s5,5 s4,4 b2,2 b8,2 b14,2",
    then: [8, "s6,6 s5,5 s6,4 b2,2 b8,2 b14,2"],
  },
  {
    id: "last",
    name: "Everything at once",
    say: "Farmers, shields, raiders, and one crank for it all. Think of what comes after the farmers before you pull.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . 2 . . 3 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . c . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", way: -1 }, { name: "door", way: 1, heavy: 3 }],
    box: { small: 8, big: 2 },
    foes: [
      ["farmer", 6],
      ["farmer", 8],
      ["raider", 17],
      ["raider", 19.5],
      ["shield", 18.5],
      ["raider", 25],
      ["shield", 21],
      ["raider", 34],
    ],
    few: 9,
    key: "s7,5 s6,4 s4,4 b2,2 s6,2 s8,2 s10,2 b14,2 s4,6 s3,5",
    then: [9, "s6,6 s4,6 s3,5 s6,4 s4,4 b2,2 s6,2 s8,2 s10,2 b14,2"],
  },
];
export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  { title: "One crank", blurb: "What touches, turns. If it turns at all.", levels: first },
  { title: "Slow and strong, quick and weak", blurb: "Two gears on one axle change everything.", levels: second },
  { title: "The horde doesn't wait", blurb: "A good machine can be changed in a hurry.", levels: third },
];
export const levels = chapters.flatMap((c) => c.levels);
export const boardOf = (l: Pick<Level, "rows" | "ends" | "box">): Board => board(l.rows, l.ends, l.box);
/** "s4,2 b9,3" as gears on the pegs of a board. */
export const gearsOf = (b: Board, key: string): Gear[] =>
  key.split(" ").flatMap((q) => {
    const m = /^([sbd])(\d+),(\d+)$/.exec(q);
    if (!m) return [];
    const at = b.pegs.findIndex((p) => Math.abs(p.x - 1 - +m[2]) < 0.1 && Math.abs(p.y - 1 - +m[3] * ROW) < 0.1);
    return at < 0 ? [] : [{ kind: ({ s: "small", b: "big", d: "double" } as const)[m[1] as "s" | "b" | "d"], at }];
  });
/** And back again. */
export const keyOf = (b: Board, gears: Gear[]): string =>
  gears.map((q) => `${q.kind[0]}${Math.round(b.pegs[q.at].x - 1)},${Math.round((b.pegs[q.at].y - 1) / ROW)}`).join(" ");
/** A machine that was saved, or nothing if it no longer fits: the level may have changed since, or somebody else wrote into the save. */
export const sitting = (b: Board, key: unknown): Gear[] => {
  if (typeof key !== "string") return [];
  const all = gearsOf(b, key);
  return all.every(
    (q, i) =>
      all.slice(0, i).filter((o) => o.kind === q.kind).length < b.box[q.kind] && fits(b, allOf(b, all.slice(0, i)), q),
  )
    ? all
    : [];
};
