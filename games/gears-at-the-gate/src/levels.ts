// The thirty levels: six chapters with five each.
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
  /** For a machine that has to be changed: the one after it, from which second on, and how many of the foes, counted from the first, need the old one. */
  then?: [number, string, number];
  /** And the one after that, where it has to be changed twice. */
  later?: [number, string, number];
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
    then: [16, "s11,5 s9,5 s8,4 s7,3 b3,3", 9],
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
    then: [8, "s6,6 s5,5 s6,4 b2,2 b8,2 b14,2", 3],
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
    then: [9, "s6,6 s4,6 s3,5 s6,4 s4,4 b2,2 s6,2 s8,2 s10,2 b14,2", 2],
  },
];
const fourth: Level[] = [
  {
    id: "belt",
    name: "A belt across the crack",
    say: "A belt: both of its wheels turn the same way, and equally fast. No gear of yours reaches across this crack.",
    rows: map(`
      . . . . _ _ . . .
       . . . _ _ . . .
      . . . . _ _ . . .
       c . . a _ a . 1
      . . . . _ _ . . .
       . . . _ _ . . .
      . . . . _ _ . . .`),
    ends: [{ name: "bow", kind: "small", way: 1 }],
    box: { small: 4 },
    foes: [
      ["raider", 11],
      ["raider", 13],
      ["runner", 17],
      ["raider", 17],
      ["runner", 26],
    ],
    few: 4,
    key: "s2,2 s4,2 s6,2 s13,3",
  },
  {
    id: "spare",
    name: "Nobody asked for this belt",
    say: "Touch one of its wheels, and the other one turns too. That is a new way to get stuck.",
    rows: map(`
      . . . . . . . . .
       . . . . # . . .
      . . . a . . . . .
       c . . . . . . 1
      . . . . . a . . .
       . . # . . . . .
      . . . . . . . . .`),
    ends: [{ name: "bow", kind: "small", way: -1 }],
    box: { small: 6, big: 1 },
    foes: [
      ["raider", 10],
      ["raider", 13],
      ["runner", 14],
      ["raider", 17],
      ["runner", 24],
    ],
    few: 5,
    key: "s2,2 s3,1 s5,1 s11,3 s13,3",
  },
  {
    id: "stretch",
    name: "One big wheel, one small",
    say: "In by the big wheel, out by the small one: the belt makes it three times as strong. A giant needs nine.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . . A . . . . 1 .
       . . . . . . . .
      . . . # . . . . .
       . . . . a . . .
      . c . . . . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }],
    box: { small: 4, big: 1 },
    foes: [
      ["giant", 5],
      ["giant", 9],
    ],
    few: 5,
    key: "s1,5 s2,4 s10,4 s12,4 b14,2",
  },
  {
    id: "beyond",
    name: "Both on the far side",
    say: "Raiders and shields, and one belt for hammer and bow. Whatever it brings across has to do for two.",
    rows: map(`
      . . . _ _ . . . .
       . . . _ _ . . .
      . . . _ _ . . 1 .
       . . . _ _ . . .
      . . a _ _ a . . .
       . . . _ _ . . .
      . c . _ _ . 2 . .
       . . . _ _ . . .`),
    ends: [{ name: "hammer" }, { name: "bow", way: 1 }],
    box: { small: 7, big: 1 },
    foes: [
      ["raider", 9],
      ["raider", 10.5],
      ["shield", 11],
      ["raider", 14],
      ["raider", 15.5],
      ["shield", 16],
      ["runner", 34],
      ["runner", 36],
      ["runner", 38],
    ],
    few: 6,
    key: "s1,5 s2,4 s12,4 b14,2 s13,5 s12,6",
  },
  {
    id: "cross",
    name: "Over and across",
    say: "Two at the cranks, two belts, and stones in between. Whoever stands on the left can work for the right.",
    rows: map(`
      . . . . . . . . .
       . . . . # . . .
      . 1 . . # . . 2 .
       . . . . # . . .
      . . b . # . a . .
       . # # . # . . .
      . . a . # b . . .
       . c . . # . k .`),
    ends: [
      { name: "door", way: 1, heavy: 3 },
      { name: "bow", way: 1 },
    ],
    box: { small: 6, big: 1 },
    foes: [
      ["farmer", 8],
      ["raider", 13],
      ["raider", 15],
      ["raider", 17],
    ],
    few: 5,
    key: "s11,5 b2,2 s11,3 s12,2 s14,2",
  },
];
const fifth: Level[] = [
  {
    id: "large",
    name: "Not a single small one",
    say: "Only big gears in the box today. But two of them carry a small one on their backs.",
    rows: map(`
      . . . . . . . . .
       c . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . 1 .
      . . . . . . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }],
    box: { big: 4, double: 2 },
    foes: [
      ["giant", 5],
      ["giant", 9],
    ],
    few: 4,
    key: "d3,3 b7,3 d11,3 b13,5",
  },
  {
    id: "iron",
    name: "The iron door",
    say: "The farmers are back, and the new door is made of iron. It needs nine, or it doesn't move at all.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 2 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . . c . . .
       . . . . . . . .`),
    ends: [
      { name: "door", way: 1, heavy: 9 },
      { name: "bow", way: 1 },
    ],
    box: { small: 6, big: 2, double: 1 },
    foes: [
      ["farmer", 6],
      ["farmer", 8],
      ["raider", 14],
      ["raider", 16],
      ["raider", 18],
    ],
    few: 6,
    key: "b12,4 s10,2 d6,2 b2,2 s14,2",
  },
  {
    id: "crank",
    name: "The big crank",
    say: "This crank is a big one. A small gear beside it is three times as quick, and a big one is not strong at all.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      2 . . . . . . 1 .
       . . . . . . . .
      . . . . . . . . .
       . . . C . . . .
      . . . . . . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", kind: "small" }],
    box: { small: 5, big: 2, double: 1 },
    foes: [...row("raider", 11, 6, 1.4), ["shield", 11], ["shield", 13], ["shield", 16]],
    few: 6,
    key: "d10,2 b14,2 s6,2 s4,2 s2,2",
  },
  {
    id: "slow",
    name: "One slow, one quick",
    say: "Giants, and a whole crowd. The hammer has to be really slow now, and the bow really quick.",
    rows: map(`
      . . . . . . . . 2
       . . . . . . . .
      . 1 . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . c . k . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", kind: "small", way: 1 }],
    box: { small: 4, big: 2, double: 2 },
    foes: [
      ["giant", 10],
      ["giant", 12],
      ["giant", 14],
      ["shield", 12],
      ...row("runner", 9.5, 11, 1),
      ...row("raider", 16, 3, 1.5),
    ],
    few: 5,
    key: "d4,4 b2,2 b12,4 d14,2",
  },
  {
    id: "arrows",
    name: "Twelve arrows each",
    say: "Six giants, and no hammer. That is a lot of arrows. How quick can a bow be?",
    rows: map(`
      . . . . . . . . 1
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . . . . . .
       . C . . . . . .
      . . . . . . . . .
       . . . . . . . .`),
    ends: [{ name: "bow", kind: "small", way: -1 }],
    box: { small: 4, big: 1, double: 1 },
    foes: row("giant", 4, 6, 1),
    few: 4,
    key: "s5,3 s6,2 b10,2 d14,2",
  },
];
const sixth: Level[] = [
  {
    id: "belts",
    name: "Two belts, two gears",
    say: "One belt winds the bow, the other lifts the hammer. You have two gears. See who comes next.",
    rows: map(`
      . . . . . . 2 b .
       . 1 . . . . . .
      . . . . . . . . .
       . . A . . . B .
      . . . . . . . . .
       . . . . . . . .
      . a . . c . . . .
       . . . . . . . .`),
    ends: [
      { name: "bow", kind: "small", way: 1 },
      { name: "hammer", kind: "small" },
    ],
    box: { small: 2 },
    foes: [...row("raider", 9, 5, 1), ["shield", 16], ["shield", 18], ["shield", 20], ...row("raider", 42, 6, 1)],
    few: 2,
    key: "s4,6 s6,6",
    then: [14, "s9,5 s11,5", 5],
    later: [34, "s4,6 s6,6", 8],
  },
  {
    id: "pair",
    name: "The same pair twice",
    say: "You have one pair on one axle. First it makes the hammer strong, and later the bow quick.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 2 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . c . . . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", kind: "small", way: 1 }],
    box: { small: 4, big: 2, double: 1 },
    foes: [["shield", 5], ["giant", 7.5], ...row("raider", 36, 11, 1)],
    few: 4,
    key: "s6,6 b2,2 d4,4",
    then: [22, "s12,2 b6,4 d8,2", 2],
  },
  {
    id: "again",
    name: "Open, shut, open",
    say: "Two farmers now, two more much later, shields in between. One gear can turn the door round.",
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
      ["shield", 13],
      ["shield", 13.8],
      ["shield", 17],
      ["shield", 17.8],
      ["farmer", 48],
      ["farmer", 50],
    ],
    few: 6,
    key: "s4,4 s5,5 s6,6 b2,2 b8,2 b14,2",
    then: [7, "s6,4 s5,5 s6,6 b2,2 b8,2 b14,2", 2],
    later: [30, "s4,4 s5,5 s6,6 b2,2 b8,2 b14,2", 6],
  },
  {
    id: "between",
    name: "Between two waves",
    say: "The bow has to be quick, and the door is heavy. There are not enough gears for both, but there is a pause.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 2 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . . . c . . . .
       . . . . . . . .`),
    ends: [
      { name: "door", way: 1, heavy: 3 },
      { name: "bow", kind: "small", way: 1 },
    ],
    box: { small: 4, big: 1, double: 1 },
    foes: [
      ["raider", 8],
      ["raider", 9],
      ["raider", 10],
      ["farmer", 20],
      ["farmer", 21],
      ["raider", 44],
      ["raider", 45],
      ["raider", 46],
    ],
    few: 5,
    key: "s4,4 s5,5 s7,5 b6,2 d10,2",
    then: [12, "s4,4 s5,5 s7,5 b2,2", 3],
    later: [32, "s4,4 s5,5 s7,5 b6,2 d10,2", 5],
  },
  {
    id: "long",
    name: "A long day at the gate",
    say: "Farmers early, farmers late, and in between everybody who has a club. There are two at the cranks.",
    rows: map(`
      . . . . . . . . .
       . . . . . . . .
      . 1 . . . . . 3 .
       . . . . . . . .
      . . . . . . . . .
       . . . . . . . .
      . . c . 2 . k . .
       . . . . . . . .`),
    ends: [{ name: "hammer" }, { name: "bow", kind: "small", way: 1 }, { name: "door", way: 1, heavy: 3 }],
    box: { small: 6, big: 2, double: 1 },
    foes: [
      ["farmer", 6],
      ["farmer", 7.5],
      ["raider", 17],
      ["raider", 22],
      ["shield", 25],
      ["giant", 12.5],
      ["farmer", 62],
      ["farmer", 64],
    ],
    few: 8,
    key: "s10,2 s12,4 s9,5 s11,5 b2,2 b14,2 d6,2",
    then: [9, "s10,2 s8,4 s9,5 s11,5 b2,2 b14,2 d6,2", 2],
    later: [48, "s10,2 s12,4 s9,5 s11,5 b2,2 b14,2 d6,2", 6],
  },
];
export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  { title: "One crank", blurb: "What touches, turns. If it turns at all.", levels: first },
  { title: "Slow and strong, quick and weak", blurb: "Two gears on one axle change everything.", levels: second },
  { title: "The horde doesn't wait", blurb: "A good machine can be changed in a hurry.", levels: third },
  { title: "The belt", blurb: "Two wheels far apart, and both turn the same way.", levels: fourth },
  { title: "Pairs, and a big crank", blurb: "Nine times as strong, or nine times as quick.", levels: fifth },
  { title: "Change it, and change it back", blurb: "The horde comes in waves, and so do the farmers.", levels: sixth },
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
