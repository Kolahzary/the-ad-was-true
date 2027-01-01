// The nights with the inn across the street: more guests than beds, and the Swan takes one of them, until its lamp goes out.
import { attic, p } from "./more.ts";
import type { Night } from "./rules.ts";

export const SWAN: Night[] = [
  {
    id: "swan",
    name: "The Swan",
    text: "Five guests, four beds. The Swan across the street takes one, until its lamp goes out.",
    dirty: 0,
    book: true,
    swan: { beds: 1, until: 54 },
    after: "The Swan has softer pillows. Nobody has to know.",
    plans: [
      p("tourist", 2, [["towel", 9]]),
      p("granny", 18, [
        ["tea", 10],
        ["towel", 44],
      ]),
      p("star", 36, [
        ["case", 0],
        ["tea", 18],
      ]),
      p("granny", 62, [
        ["towel", 9],
        ["tea", 34],
      ]),
      p("granny", 82, [["tea", 10]]),
      p("star", 96, [["tea", 9]], attic),
      p("hurry", 110, [["towel", 8]], attic),
    ],
  },
  {
    id: "first",
    name: "First guest",
    text: "All rooms are free when the trumpet comes. Look who comes after it.",
    dirty: 0,
    book: true,
    swan: { beds: 1, until: 32 },
    after: "The Swan had a concert last night. They say it was long.",
    plans: [
      p("music", 2, [
        ["towel", 9],
        ["noise", 40],
      ]),
      p("quiet", 16, [
        ["tea", 10],
        ["towel", 50],
      ]),
      p("couple", 38, [
        ["case", 0],
        ["tea", 22],
      ]),
      p("granny", 56, [
        ["towel", 9],
        ["tea", 40],
      ]),
      p("granny", 74, [
        ["tea", 9],
        ["towel", 34],
      ]),
      p("star", 92, [["tea", 9]], attic),
      p("tourist", 106, [["towel", 9]], attic),
    ],
  },
  {
    id: "dry",
    name: "Two doors",
    text: "Two doors with wet paint. At midnight the Swan sends its guest back.",
    dirty: 0,
    book: true,
    shut: [
      [1, 132],
      [3, 66],
      [5, 66],
    ],
    swan: { beds: 1, until: 88, back: 134 },
    after: "Room 2 is blue now. It was meant to be green.",
    plans: [
      p("star", 2, [
        ["case", 0],
        ["tea", 20],
        ["towel", 70],
      ]),
      p("granny", 16, [
        ["tea", 10],
        ["towel", 58],
      ]),
      p("star", 42, [
        ["towel", 9],
        ["tea", 44],
      ]),
      p("granny", 54, [["tea", 9]]),
      p("quiet", 78, [["tea", 9]], attic),
      p("hurry", 94, [["towel", 8]], attic),
    ],
  },
  {
    id: "count",
    name: "Count again",
    text: "Three grannies, three film stars. Who is really one too many?",
    dirty: 0,
    book: true,
    swan: { beds: 1, until: 50 },
    after: "Granny has signed an autograph. The film star has asked for it.",
    plans: [
      p("granny", 2, [["towel", 8]], { leaves: 34 }),
      p("star", 15, [
        ["case", 0],
        ["tea", 20],
      ]),
      p("star", 33, [
        ["tea", 9],
        ["towel", 50],
      ]),
      p("granny", 54, [
        ["tea", 9],
        ["towel", 40],
      ]),
      p("star", 70, [
        ["towel", 9],
        ["tea", 30],
      ]),
      p("granny", 90, [["tea", 9]]),
      p("tourist", 104, [["towel", 8]], attic),
      p("hurry", 116, [["tea", 8]], attic),
    ],
  },
  {
    id: "back",
    name: "Midnight",
    text: "The Swan has two beds, but only until midnight. Then both guests come back.",
    dirty: 0,
    book: true,
    swan: { beds: 2, until: 56, back: 138 },
    after: "They have slept in two houses. Breakfast they want in both.",
    plans: [
      p("granny", 2, [["tea", 9]], { leaves: 84 }),
      p("star", 14, [["towel", 9]], { leaves: 84 }),
      p("star", 28, [["tea", 9]]),
      p("granny", 41, [["towel", 9]]),
      p("star", 62, [
        ["case", 0],
        ["tea", 20],
      ]),
      p("granny", 76, [
        ["towel", 9],
        ["tea", 40],
      ]),
      p("tourist", 92, [["towel", 8]], attic),
      p("quiet", 106, [["tea", 9]], attic),
    ],
  },
  {
    id: "both",
    name: "Both houses",
    text: "One bed at the Swan, and only until midnight. At eleven everybody wants tea, and the fuse is old.",
    dirty: 1,
    book: true,
    dark: [36, 126],
    swan: { beds: 1, until: 70, back: 152 },
    strike: [{ at: 104, need: "tea", soon: "Nearly eleven! Then everybody wants tea." }],
    after: "Two houses, one porter, and everybody sleeps. Even the Swan.",
    plans: [
      p("music", 2, [["towel", 9]], { leaves: 112 }),
      p("star", 14, [
        ["case", 0],
        ["towel", 34],
      ]),
      p("granny", 32, [["towel", 20]]),
      p("quiet", 50, [["tea", 9]]),
      p("granny", 72, [["towel", 9]]),
      p("star", 86, [["towel", 40]], attic),
      p("hurry", 112, [["towel", 8]], attic),
    ],
  },
];
