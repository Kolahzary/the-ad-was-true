// Made by gen.mjs, every one of them solved by the test.
import type { Flat, Spot } from "./rules.ts";

/** With all ways to do it, for the hints. */
export const homes: (Flat & { keys: Spot[][] })[] = [
  {
    id: "a1",
    w: 3,
    h: 3,
    rows: ["...", "...", "..."],
    windows: [],
    door: 33,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
    ],
    wishes: [],
    keys: [
      [
        { turn: 0, x: 2, y: 0 },
        { turn: 0, x: 0, y: 0 },
        { turn: 1, x: 0, y: 2 },
      ],
      [
        { turn: 1, x: 0, y: 2 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 2, y: 0 },
      ],
      [
        { turn: 1, x: 0, y: 2 },
        { turn: 0, x: 1, y: 0 },
        { turn: 0, x: 0, y: 0 },
      ],
      [
        { turn: 0, x: 2, y: 0 },
        { turn: 0, x: 0, y: 1 },
        { turn: 1, x: 0, y: 0 },
      ],
    ],
  },
  {
    id: "a2",
    w: 4,
    h: 4,
    rows: ["....", "....", "....", "..##"],
    windows: [],
    door: 0,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
        ],
      },
    ],
    wishes: [],
    keys: [
      [
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 1, y: 1 },
        { turn: 0, x: 0, y: 3 },
        { turn: 1, x: 2, y: 0 },
      ],
    ],
  },
  {
    id: "a3",
    w: 4,
    h: 4,
    rows: ["....", "....", "....", "#..."],
    windows: [],
    door: 61,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    wishes: [],
    keys: [
      [
        { turn: 1, x: 0, y: 0 },
        { turn: 1, x: 2, y: 1 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 1, y: 3 },
      ],
    ],
  },
  {
    id: "a4",
    w: 5,
    h: 4,
    rows: ["#...#", ".....", ".....", "....."],
    windows: [],
    door: 4,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [],
    keys: [
      [
        { turn: 1, x: 1, y: 0 },
        { turn: 0, x: 2, y: 0 },
        { turn: 1, x: 3, y: 1 },
        { turn: 1, x: 2, y: 2 },
        { turn: 0, x: 0, y: 1 },
      ],
      [
        { turn: 1, x: 1, y: 0 },
        { turn: 0, x: 2, y: 0 },
        { turn: 2, x: 2, y: 2 },
        { turn: 1, x: 4, y: 1 },
        { turn: 0, x: 0, y: 1 },
      ],
      [
        { turn: 1, x: 1, y: 0 },
        { turn: 0, x: 2, y: 2 },
        { turn: 2, x: 2, y: 0 },
        { turn: 1, x: 4, y: 2 },
        { turn: 0, x: 0, y: 1 },
      ],
    ],
  },
  {
    id: "a5",
    w: 5,
    h: 5,
    rows: ["#....", ".....", ".....", ".....", "#...."],
    windows: [],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [],
    keys: [
      [
        { turn: 3, x: 2, y: 2 },
        { turn: 0, x: 2, y: 0 },
        { turn: 0, x: 0, y: 0 },
        { turn: 2, x: 0, y: 3 },
        { turn: 1, x: 3, y: 3 },
        { turn: 2, x: 3, y: 0 },
      ],
      [
        { turn: 2, x: 0, y: 0 },
        { turn: 0, x: 3, y: 0 },
        { turn: 3, x: 0, y: 3 },
        { turn: 3, x: 0, y: 0 },
        { turn: 0, x: 3, y: 2 },
        { turn: 2, x: 3, y: 2 },
      ],
    ],
  },
  {
    id: "b1",
    w: 4,
    h: 4,
    rows: ["#...", "...P", "....", "...."],
    windows: [],
    door: 61,
    pieces: [
      {
        kind: "hall",
        shape: [
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "living",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
    ],
    wishes: [{ is: "pipe", a: 3 }],
    keys: [
      [
        { turn: 1, x: 0, y: 1 },
        { turn: 3, x: 1, y: 2 },
        { turn: 0, x: 1, y: 0 },
        { turn: 0, x: 3, y: 0 },
      ],
    ],
  },
  {
    id: "b2",
    w: 5,
    h: 4,
    rows: ["P....", ".....", ".....", "##..P"],
    windows: [],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 3 },
      { is: "pipe", a: 4 },
    ],
    keys: [
      [
        { turn: 2, x: 2, y: 0 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 2, y: 2 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 4, y: 1 },
      ],
    ],
  },
  {
    id: "b3",
    w: 5,
    h: 5,
    rows: ["...##", "..P..", ".....", ".....", "P...."],
    windows: [57, 77, 98],
    door: 0,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 3 },
      { is: "pipe", a: 4 },
      { is: "window", a: 2 },
    ],
    keys: [
      [
        { turn: 3, x: 1, y: 3 },
        { turn: 0, x: 0, y: 0 },
        { turn: 2, x: 3, y: 2 },
        { turn: 1, x: 0, y: 3 },
        { turn: 3, x: 2, y: 0 },
      ],
    ],
  },
  {
    id: "b4",
    w: 5,
    h: 5,
    rows: ["#....", ".P...", ".....", ".....", "....#"],
    windows: [7, 83, 90, 93],
    door: 17,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "store",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "window", a: 2 },
      { is: "window", a: 3 },
    ],
    keys: [
      [
        { turn: 1, x: 4, y: 0 },
        { turn: 1, x: 2, y: 0 },
        { turn: 0, x: 0, y: 3 },
        { turn: 3, x: 3, y: 3 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 1, y: 0 },
      ],
    ],
  },
  {
    id: "b5",
    w: 6,
    h: 5,
    rows: ["..P...", "......", "......", "#....P", "#....."],
    windows: [69, 93, 103, 114],
    door: 16,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 2],
          [1, 3],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "store",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "window", a: 2 },
      { is: "window", a: 3 },
    ],
    keys: [
      [
        { turn: 0, x: 1, y: 2 },
        { turn: 0, x: 3, y: 0 },
        { turn: 3, x: 1, y: 3 },
        { turn: 0, x: 5, y: 0 },
        { turn: 1, x: 4, y: 3 },
        { turn: 3, x: 0, y: 0 },
        { turn: 1, x: 0, y: 1 },
      ],
    ],
  },
  {
    id: "c1",
    w: 5,
    h: 4,
    rows: [".....", "..P..", ".....", "....."],
    windows: [8, 57, 66, 70],
    door: 0,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [0, 1],
        ],
      },
      {
        kind: "living",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
        who: "Milo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "window", a: 2 },
      { is: "window", a: 3 },
      { is: "sun", a: 3 },
      { is: "quiet", a: 2 },
    ],
    keys: [
      [
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 0, y: 1 },
        { turn: 1, x: 3, y: 0 },
        { turn: 0, x: 2, y: 3 },
        { turn: 1, x: 2, y: 1 },
      ],
    ],
  },
  {
    id: "c2",
    w: 5,
    h: 5,
    rows: [".....", ".....", ".....", "..P..", "..P.#"],
    windows: [3, 4, 83],
    door: 12,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
        who: "Emil",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "quiet", a: 2 },
      { is: "window", a: 2 },
    ],
    keys: [
      [
        { turn: 3, x: 0, y: 0 },
        { turn: 1, x: 3, y: 0 },
        { turn: 0, x: 1, y: 0 },
        { turn: 3, x: 3, y: 3 },
        { turn: 0, x: 1, y: 3 },
        { turn: 2, x: 0, y: 3 },
      ],
    ],
  },
  {
    id: "c3",
    w: 5,
    h: 5,
    rows: ["#...#", "#....", ".....", ".....", "P...P"],
    windows: [7, 13, 57, 82, 94],
    door: 77,
    pieces: [
      {
        kind: "hall",
        shape: [
          [1, 0],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "street", a: 2 },
      { is: "window", a: 1 },
      { is: "quiet", a: 3 },
    ],
    keys: [
      [
        { turn: 1, x: 2, y: 2 },
        { turn: 1, x: 3, y: 0 },
        { turn: 0, x: 1, y: 0 },
        { turn: 0, x: 1, y: 3 },
        { turn: 0, x: 3, y: 4 },
        { turn: 3, x: 0, y: 2 },
      ],
    ],
  },
  {
    id: "c4",
    w: 6,
    h: 5,
    rows: [".P....", "......", "......", "....P.", "##...."],
    windows: [20, 21, 93, 114],
    door: 69,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
          [2, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Emil",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [1, 0],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "window", a: 4 },
      { is: "window", a: 2 },
      { is: "quiet", a: 3 },
    ],
    keys: [
      [
        { turn: 2, x: 3, y: 0 },
        { turn: 2, x: 0, y: 2 },
        { turn: 0, x: 4, y: 0 },
        { turn: 0, x: 1, y: 0 },
        { turn: 0, x: 2, y: 3 },
        { turn: 3, x: 0, y: 0 },
        { turn: 3, x: 3, y: 3 },
      ],
    ],
  },
  {
    id: "c5",
    w: 6,
    h: 5,
    rows: ["....P#", "......", "P.....", "......", "......"],
    windows: [12, 98, 99, 102, 118],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      { kind: "store", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "window", a: 2 },
      { is: "quiet", a: 4 },
      { is: "quiet", a: 3 },
    ],
    keys: [
      [
        { turn: 3, x: 2, y: 0 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 1, y: 3 },
        { turn: 3, x: 3, y: 3 },
        { turn: 2, x: 4, y: 1 },
        { turn: 1, x: 3, y: 0 },
        { turn: 1, x: 0, y: 2 },
        { turn: 0, x: 3, y: 3 },
      ],
    ],
  },
  {
    id: "d1",
    w: 5,
    h: 4,
    rows: [".....", ".....", ".....", "#...P"],
    windows: [16, 42, 70],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "far", a: 2, b: 3 },
    ],
    keys: [
      [
        { turn: 0, x: 2, y: 0 },
        { turn: 2, x: 1, y: 1 },
        { turn: 0, x: 3, y: 1 },
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 3, y: 3 },
      ],
    ],
  },
  {
    id: "d2",
    w: 5,
    h: 5,
    rows: ["##...", ".....", ".....", "...PP", "....."],
    windows: [57, 83, 90, 98],
    door: 37,
    pieces: [
      {
        kind: "hall",
        shape: [
          [2, 0],
          [2, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
        who: "Milo",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "window", a: 3 },
      { is: "far", a: 3, b: 5 },
    ],
    keys: [
      [
        { turn: 2, x: 2, y: 1 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 2, y: 0 },
        { turn: 0, x: 0, y: 3 },
        { turn: 2, x: 2, y: 3 },
        { turn: 2, x: 3, y: 2 },
      ],
    ],
  },
  {
    id: "d3",
    w: 6,
    h: 5,
    rows: [".....#", "......", "......", ".....P", "..P..."],
    windows: [3, 51, 99, 110],
    door: 44,
    pieces: [
      {
        kind: "hall",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Milo",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "far", a: 3, b: 6 },
      { is: "far", a: 2, b: 6 },
      { is: "near", a: 2, b: 5 },
    ],
    keys: [
      [
        { turn: 1, x: 3, y: 0 },
        { turn: 2, x: 3, y: 2 },
        { turn: 2, x: 0, y: 2 },
        { turn: 2, x: 1, y: 1 },
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 0, y: 4 },
        { turn: 0, x: 5, y: 2 },
      ],
    ],
  },
  {
    id: "d4",
    w: 6,
    h: 5,
    rows: ["......", "......", "......", "......", ".PP..#"],
    windows: [27, 51, 110],
    door: 12,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
        who: "Emil",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      { kind: "store", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "near", a: 2, b: 6 },
      { is: "window", a: 4 },
      { is: "far", a: 2, b: 3 },
    ],
    keys: [
      [
        { turn: 1, x: 1, y: 2 },
        { turn: 2, x: 3, y: 0 },
        { turn: 3, x: 4, y: 1 },
        { turn: 0, x: 0, y: 0 },
        { turn: 1, x: 0, y: 1 },
        { turn: 0, x: 0, y: 3 },
        { turn: 0, x: 2, y: 4 },
        { turn: 0, x: 2, y: 3 },
      ],
    ],
  },
  {
    id: "d5",
    w: 6,
    h: 6,
    rows: ["#.....", "......", "......", "P....P", "......", ".....#"],
    windows: [4, 7, 69, 137],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
          [1, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
        who: "Emil",
      },
      {
        kind: "music",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 6 },
      { is: "pipe", a: 7 },
      { is: "near", a: 5, b: 7 },
      { is: "quiet", a: 3 },
      { is: "far", a: 4, b: 6 },
    ],
    keys: [
      [
        { turn: 2, x: 4, y: 2 },
        { turn: 2, x: 1, y: 0 },
        { turn: 1, x: 3, y: 0 },
        { turn: 0, x: 2, y: 3 },
        { turn: 1, x: 2, y: 5 },
        { turn: 0, x: 0, y: 3 },
        { turn: 0, x: 5, y: 2 },
        { turn: 1, x: 0, y: 1 },
      ],
    ],
  },
  {
    id: "e1",
    w: 4,
    h: 4,
    rows: ["....", "....", "....", "#..."],
    windows: [4, 54],
    door: 13,
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [3, 1],
        ],
      },
      {
        kind: "cot",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "wardrobe",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      { kind: "plant", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "near", a: 1, b: 2 },
      { is: "window", a: 1 },
    ],
    keys: [
      [
        { turn: 1, x: 2, y: 0 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 0, y: 2 },
        { turn: 0, x: 1, y: 3 },
      ],
    ],
  },
  {
    id: "e2",
    w: 4,
    h: 5,
    rows: ["...#", "....", "....", "....", "...#"],
    windows: [8, 67],
    door: 61,
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [0, 1],
        ],
      },
      {
        kind: "cot",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "wardrobe",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "desk",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      { kind: "basket", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "near", a: 1, b: 2 },
      { is: "window", a: 1 },
    ],
    keys: [
      [
        { turn: 2, x: 0, y: 2 },
        { turn: 0, x: 1, y: 0 },
        { turn: 1, x: 0, y: 0 },
        { turn: 1, x: 0, y: 4 },
        { turn: 0, x: 3, y: 1 },
      ],
    ],
  },
  {
    id: "e3",
    w: 5,
    h: 4,
    rows: [".....", ".....", "##...", "##..#"],
    windows: [4, 73],
    door: 16,
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
        ],
      },
      {
        kind: "sofa",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "telly",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "table",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      { kind: "plant", shape: [[0, 0]] },
      { kind: "basket", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "far", a: 1, b: 2 },
      { is: "far", a: 3, b: 5 },
      { is: "near", a: 1, b: 4 },
    ],
    keys: [
      [
        { turn: 2, x: 1, y: 0 },
        { turn: 0, x: 2, y: 1 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 3, y: 2 },
        { turn: 0, x: 3, y: 1 },
        { turn: 0, x: 1, y: 1 },
      ],
    ],
  },
  {
    id: "e4",
    w: 5,
    h: 5,
    rows: ["#....", ".....", ".....", ".....", "##..."],
    windows: [7, 62],
    door: 20,
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
        ],
      },
      {
        kind: "cot",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "piano",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "wardrobe",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "desk",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      { kind: "plant", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "near", a: 1, b: 4 },
      { is: "far", a: 1, b: 2 },
      { is: "window", a: 5 },
    ],
    keys: [
      [
        { turn: 0, x: 0, y: 1 },
        { turn: 1, x: 3, y: 2 },
        { turn: 0, x: 0, y: 2 },
        { turn: 1, x: 2, y: 0 },
        { turn: 1, x: 2, y: 2 },
        { turn: 0, x: 1, y: 0 },
      ],
    ],
  },
  {
    id: "e5",
    w: 5,
    h: 5,
    rows: ["....#", ".....", ".....", ".....", "#...."],
    windows: [4, 87],
    door: 57,
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [1, 3],
        ],
      },
      {
        kind: "sofa",
        shape: [
          [1, 0],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "telly",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "piano",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 2],
        ],
      },
      {
        kind: "table",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "desk",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      { kind: "plant", shape: [[0, 0]] },
      { kind: "basket", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "near", a: 3, b: 6 },
      { is: "near", a: 5, b: 6 },
      { is: "far", a: 1, b: 2 },
    ],
    keys: [
      [
        { turn: 3, x: 1, y: 1 },
        { turn: 3, x: 0, y: 0 },
        { turn: 0, x: 4, y: 3 },
        { turn: 1, x: 1, y: 3 },
        { turn: 1, x: 3, y: 0 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 1, y: 3 },
        { turn: 0, x: 1, y: 1 },
      ],
    ],
  },
  {
    id: "f1",
    w: 6,
    h: 5,
    rows: ["#...P.", "#.....", "P.....", "......", ".....#"],
    windows: [93, 98, 102, 114],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
        ],
      },
      { kind: "store", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "far", a: 2, b: 6 },
      { is: "window", a: 2 },
      { is: "sun", a: 3 },
    ],
    keys: [
      [
        { turn: 1, x: 1, y: 2 },
        { turn: 0, x: 2, y: 0 },
        { turn: 0, x: 3, y: 3 },
        { turn: 3, x: 0, y: 3 },
        { turn: 2, x: 4, y: 1 },
        { turn: 0, x: 4, y: 0 },
        { turn: 2, x: 0, y: 0 },
        { turn: 0, x: 4, y: 1 },
      ],
    ],
  },
  {
    id: "f2",
    w: 6,
    h: 6,
    rows: ["......", ".P....", "......", "......", "......", "...P##"],
    windows: [3, 21, 117, 118],
    door: 8,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
          [0, 3],
          [1, 3],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 2],
        ],
        who: "Iris",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Emil",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
        ],
      },
      {
        kind: "store",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "sun", a: 2 },
      { is: "far", a: 4, b: 6 },
      { is: "window", a: 3 },
    ],
    keys: [
      [
        { turn: 2, x: 0, y: 2 },
        { turn: 2, x: 2, y: 0 },
        { turn: 0, x: 4, y: 2 },
        { turn: 0, x: 4, y: 0 },
        { turn: 0, x: 0, y: 4 },
        { turn: 2, x: 2, y: 4 },
        { turn: 1, x: 0, y: 0 },
        { turn: 1, x: 0, y: 1 },
      ],
    ],
  },
  {
    id: "f3",
    w: 6,
    h: 6,
    rows: [".....P", "......", ".P....", "......", ".....#", ".....#"],
    windows: [16, 94, 123, 134],
    door: 93,
    pieces: [
      {
        kind: "hall",
        shape: [
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "hall",
        shape: [
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Milo",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
        who: "Bo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
        ],
        who: "Emil",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 6 },
      { is: "pipe", a: 7 },
      { is: "near", a: 3, b: 6 },
      { is: "quiet", a: 5 },
      { is: "street", a: 2 },
    ],
    keys: [
      [
        { turn: 1, x: 4, y: 1 },
        { turn: 0, x: 0, y: 2 },
        { turn: 1, x: 0, y: 4 },
        { turn: 2, x: 0, y: 0 },
        { turn: 1, x: 2, y: 4 },
        { turn: 0, x: 3, y: 0 },
        { turn: 0, x: 0, y: 1 },
        { turn: 1, x: 5, y: 0 },
      ],
    ],
  },
  {
    id: "f4",
    w: 6,
    h: 6,
    rows: ["#.....", "......", "..P...", "P.....", "......", "#....."],
    windows: [75, 98, 117, 130, 138],
    door: 69,
    pieces: [
      {
        kind: "hall",
        shape: [
          [2, 0],
          [2, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "music",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      { kind: "store", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "pipe", a: 6 },
      { is: "pipe", a: 7 },
      { is: "near", a: 2, b: 6 },
      { is: "far", a: 2, b: 4 },
      { is: "sun", a: 4 },
    ],
    keys: [
      [
        { turn: 2, x: 1, y: 3 },
        { turn: 0, x: 4, y: 2 },
        { turn: 1, x: 3, y: 0 },
        { turn: 3, x: 3, y: 4 },
        { turn: 2, x: 2, y: 4 },
        { turn: 0, x: 0, y: 0 },
        { turn: 1, x: 2, y: 0 },
        { turn: 0, x: 0, y: 2 },
        { turn: 0, x: 3, y: 2 },
      ],
    ],
  },
  {
    id: "f5",
    w: 7,
    h: 6,
    rows: [".......", "...P...", ".......", ".......", "P......", "###...."],
    windows: [25, 59, 109, 137, 158],
    door: 12,
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        who: "Milo",
      },
      {
        kind: "music",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Emil",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 7 },
      { is: "pipe", a: 8 },
      { is: "near", a: 2, b: 3 },
      { is: "far", a: 6, b: 7 },
      { is: "window", a: 6 },
    ],
    keys: [
      [
        { turn: 2, x: 2, y: 0 },
        { turn: 2, x: 2, y: 3 },
        { turn: 3, x: 5, y: 1 },
        { turn: 0, x: 5, y: 4 },
        { turn: 3, x: 0, y: 2 },
        { turn: 1, x: 0, y: 0 },
        { turn: 2, x: 5, y: 0 },
        { turn: 1, x: 0, y: 4 },
        { turn: 2, x: 1, y: 1 },
      ],
    ],
  },
  {
    id: "g1",
    w: 4,
    h: 6,
    rows: ["....", "....", "####", "....", ".P..", "P..."],
    windows: [],
    door: 77,
    stairs: [7, 19],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 3 },
      { is: "pipe", a: 4 },
    ],
    keys: [
      [
        { turn: 2, x: 2, y: 0 },
        { turn: 2, x: 1, y: 3 },
        { turn: 2, x: 0, y: 0 },
        { turn: 0, x: 0, y: 4 },
        { turn: 1, x: 0, y: 3 },
      ],
    ],
  },
  {
    id: "g2",
    w: 4,
    h: 7,
    rows: ["....", "P..P", "#...", "####", "#.P.", "#...", "#..."],
    windows: [39, 76],
    door: 93,
    stairs: [11, 27],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 2],
        ],
        who: "Rosa",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 3 },
      { is: "pipe", a: 4 },
      { is: "down", a: 2 },
      { is: "window", a: 2 },
    ],
    keys: [
      [
        { turn: 3, x: 1, y: 5 },
        { turn: 3, x: 1, y: 1 },
        { turn: 3, x: 1, y: 4 },
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 1, y: 0 },
      ],
    ],
  },
  {
    id: "g3",
    w: 5,
    h: 7,
    rows: ["#....", ".....", ".P...", "#####", ".....", "....P", "##.##"],
    windows: [4, 50, 83],
    door: 129,
    stairs: [2, 22],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Iris",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "down", a: 3 },
      { is: "window", a: 2 },
    ],
    keys: [
      [
        { turn: 1, x: 2, y: 4 },
        { turn: 2, x: 2, y: 0 },
        { turn: 0, x: 2, y: 1 },
        { turn: 0, x: 0, y: 4 },
        { turn: 0, x: 3, y: 4 },
        { turn: 1, x: 0, y: 0 },
      ],
    ],
  },
  {
    id: "g4",
    w: 6,
    h: 7,
    rows: ["#..P.#", "###..#", "######", ".P...#", "......", "......", "......"],
    windows: [38, 147, 154, 158],
    door: 89,
    stairs: [2, 20],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
        who: "Milo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Emil",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "store",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "up", a: 4 },
      { is: "street", a: 3 },
      { is: "sun", a: 2 },
    ],
    keys: [
      [
        { turn: 1, x: 1, y: 0 },
        { turn: 1, x: 2, y: 3 },
        { turn: 2, x: 3, y: 5 },
        { turn: 3, x: 0, y: 5 },
        { turn: 0, x: 3, y: 0 },
        { turn: 0, x: 0, y: 3 },
        { turn: 0, x: 5, y: 4 },
      ],
    ],
  },
  {
    id: "g5",
    w: 6,
    h: 7,
    rows: ["......", "P.....", ".....#", "######", ".....#", ".....P", "##...."],
    windows: [3, 45, 140, 158],
    door: 113,
    stairs: [2, 26],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
          [0, 3],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        who: "Milo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 6 },
      { is: "pipe", a: 7 },
      { is: "down", a: 4 },
      { is: "sun", a: 5 },
      { is: "near", a: 3, b: 6 },
    ],
    keys: [
      [
        { turn: 0, x: 2, y: 4 },
        { turn: 1, x: 0, y: 0 },
        { turn: 1, x: 4, y: 0 },
        { turn: 2, x: 1, y: 1 },
        { turn: 3, x: 0, y: 4 },
        { turn: 2, x: 2, y: 5 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 4, y: 5 },
      ],
    ],
  },
  {
    id: "h1",
    w: 4,
    h: 7,
    rows: ["..P.", "....", "....", "####", "...#", "...#", "...#"],
    windows: [3, 46, 106],
    door: 105,
    stairs: [9, 25],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "music",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "clear", a: 2, b: 3 },
      { is: "window", a: 3 },
    ],
    keys: [
      [
        { turn: 3, x: 0, y: 0 },
        { turn: 1, x: 1, y: 4 },
        { turn: 1, x: 0, y: 4 },
        { turn: 0, x: 2, y: 0 },
        { turn: 1, x: 1, y: 0 },
      ],
    ],
  },
  {
    id: "h2",
    w: 5,
    h: 7,
    rows: [".....", ".....", "...##", "#####", "##.P.", "....#", "..P.#"],
    windows: [4, 38, 123],
    door: 113,
    stairs: [7, 27],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 2],
          [0, 3],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
        who: "Milo",
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "over", a: 3, b: 4 },
      { is: "over", a: 2, b: 4 },
    ],
    keys: [
      [
        { turn: 1, x: 0, y: 5 },
        { turn: 1, x: 0, y: 1 },
        { turn: 0, x: 3, y: 0 },
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 2, y: 4 },
        { turn: 1, x: 0, y: 6 },
      ],
    ],
  },
  {
    id: "h3",
    w: 5,
    h: 7,
    rows: ["..P..", ".....", ".....", "#####", ".....", ".P...", "..P.."],
    windows: [4, 37, 96],
    door: 137,
    stairs: [13, 33],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Emil",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
          [2, 1],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      { kind: "store", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "clear", a: 2, b: 3 },
      { is: "far", a: 2, b: 3 },
      { is: "window", a: 3 },
    ],
    keys: [
      [
        { turn: 0, x: 0, y: 6 },
        { turn: 3, x: 2, y: 0 },
        { turn: 0, x: 0, y: 1 },
        { turn: 0, x: 2, y: 4 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 0, y: 4 },
        { turn: 0, x: 3, y: 0 },
      ],
    ],
  },
  {
    id: "h4",
    w: 6,
    h: 7,
    rows: ["......", "......", ".P....", "######", "......", "P...P.", "......"],
    windows: [4, 8, 112, 162],
    door: 117,
    stairs: [2, 26],
    pieces: [
      {
        kind: "hall",
        shape: [
          [1, 0],
          [1, 1],
          [1, 2],
          [0, 3],
          [1, 3],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [0, 4],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Iris",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
          [1, 2],
        ],
        who: "Bo",
      },
      {
        kind: "kid",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
        who: "Milo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 6 },
      { is: "pipe", a: 7 },
      { is: "clear", a: 3, b: 5 },
      { is: "over", a: 5, b: 7 },
      { is: "far", a: 2, b: 7 },
    ],
    keys: [
      [
        { turn: 3, x: 2, y: 4 },
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 3, y: 5 },
        { turn: 0, x: 4, y: 0 },
        { turn: 1, x: 0, y: 5 },
        { turn: 3, x: 1, y: 1 },
        { turn: 3, x: 0, y: 1 },
        { turn: 0, x: 0, y: 4 },
      ],
    ],
  },
  {
    id: "h5",
    w: 6,
    h: 8,
    rows: ["#..P..", "......", "......", "######", "...###", ".P....", "......", "#.P..."],
    windows: [50, 132, 165, 189],
    door: 105,
    stairs: [9, 33],
    pieces: [
      {
        kind: "hall",
        shape: [
          [1, 0],
          [1, 1],
          [1, 2],
          [0, 3],
          [1, 3],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        who: "Emil",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 7 },
      { is: "pipe", a: 8 },
      { is: "clear", a: 2, b: 6 },
      { is: "over", a: 4, b: 8 },
      { is: "up", a: 6 },
      { is: "quiet", a: 5 },
      { is: "quiet", a: 2 },
    ],
    keys: [
      [
        { turn: 1, x: 2, y: 4 },
        { turn: 0, x: 2, y: 1 },
        { turn: 0, x: 1, y: 6 },
        { turn: 0, x: 3, y: 6 },
        { turn: 1, x: 0, y: 1 },
        { turn: 0, x: 1, y: 0 },
        { turn: 0, x: 4, y: 1 },
        { turn: 1, x: 3, y: 0 },
        { turn: 1, x: 0, y: 4 },
      ],
    ],
  },
  {
    id: "i1",
    w: 4,
    h: 7,
    rows: ["....", "....", "....", "####", "....", "....", "...."],
    windows: [29, 67, 106],
    door: 93,
    stairs: [3, 19],
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "rug",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
      {
        kind: "cot",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "sofa",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "telly",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      { kind: "plant", shape: [[0, 0]] },
      { kind: "basket", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "over", a: 2, b: 3 },
      { is: "window", a: 5 },
      { is: "near", a: 2, b: 6 },
    ],
    keys: [
      [
        { turn: 3, x: 2, y: 0 },
        { turn: 2, x: 1, y: 4 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 0, y: 5 },
        { turn: 0, x: 1, y: 5 },
        { turn: 0, x: 0, y: 4 },
        { turn: 0, x: 2, y: 1 },
      ],
    ],
  },
  {
    id: "i2",
    w: 4,
    h: 7,
    rows: ["P...", ".#..", "....", "####", "P...", ".#..", "...."],
    windows: [36, 42, 77, 81],
    door: 109,
    stairs: [10, 26],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "living",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
        who: "Rosa",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        who: "Milo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 4 },
      { is: "pipe", a: 5 },
      { is: "over", a: 3, b: 5 },
    ],
    keys: [
      [
        { turn: 1, x: 1, y: 6 },
        { turn: 3, x: 2, y: 0 },
        { turn: 1, x: 1, y: 4 },
        { turn: 3, x: 0, y: 1 },
        { turn: 1, x: 0, y: 0 },
        { turn: 1, x: 0, y: 4 },
      ],
    ],
  },
  {
    id: "i3",
    w: 5,
    h: 7,
    rows: [".....", ".....", ".....", "#####", ".....", ".....", "....."],
    windows: [8, 46, 80, 134],
    door: 117,
    stairs: [1, 21],
    pieces: [
      {
        kind: "rug",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
        ],
      },
      {
        kind: "rug",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
        ],
      },
      {
        kind: "cot",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
      {
        kind: "piano",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [0, 2],
          [1, 2],
        ],
      },
      {
        kind: "sofa",
        shape: [
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
      {
        kind: "wardrobe",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "desk",
        shape: [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      },
      { kind: "plant", shape: [[0, 0]] },
      { kind: "basket", shape: [[0, 0]] },
    ],
    wishes: [
      { is: "clear", a: 2, b: 3 },
      { is: "near", a: 3, b: 7 },
      { is: "up", a: 7 },
      { is: "window", a: 6 },
    ],
    keys: [
      [
        { turn: 2, x: 1, y: 0 },
        { turn: 2, x: 1, y: 4 },
        { turn: 0, x: 0, y: 5 },
        { turn: 1, x: 2, y: 1 },
        { turn: 1, x: 0, y: 0 },
        { turn: 0, x: 2, y: 5 },
        { turn: 2, x: 3, y: 5 },
        { turn: 0, x: 1, y: 1 },
        { turn: 0, x: 0, y: 4 },
      ],
    ],
  },
  {
    id: "i4",
    w: 5,
    h: 7,
    rows: [".....", "..#.P", ".....", "#####", "P....", "P.#..", "....."],
    windows: [16, 50, 105, 130],
    door: 137,
    stairs: [11, 31],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [3, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Iris",
      },
      {
        kind: "music",
        shape: [
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [1, 0],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
      {
        kind: "store",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 5 },
      { is: "pipe", a: 6 },
      { is: "clear", a: 2, b: 4 },
      { is: "window", a: 4 },
      { is: "clear", a: 3, b: 5 },
    ],
    keys: [
      [
        { turn: 0, x: 0, y: 2 },
        { turn: 2, x: 1, y: 5 },
        { turn: 0, x: 0, y: 0 },
        { turn: 0, x: 3, y: 4 },
        { turn: 2, x: 2, y: 0 },
        { turn: 1, x: 0, y: 5 },
        { turn: 0, x: 0, y: 4 },
        { turn: 0, x: 4, y: 1 },
      ],
    ],
  },
  {
    id: "i5",
    w: 6,
    h: 7,
    rows: ["P.....", "..#...", ".....P", "######", "......", "..#...", "#.P..."],
    windows: [20, 45, 56, 66, 99],
    door: 117,
    stairs: [4, 28],
    pieces: [
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ],
      },
      {
        kind: "hall",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [1, 1],
        ],
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Rosa",
      },
      {
        kind: "bed",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Iris",
      },
      {
        kind: "kid",
        shape: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        who: "Milo",
      },
      {
        kind: "work",
        shape: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
        who: "Emil",
      },
      {
        kind: "music",
        shape: [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 2],
        ],
        who: "Bo",
      },
      {
        kind: "bath",
        shape: [
          [0, 0],
          [0, 1],
        ],
      },
      {
        kind: "kitchen",
        shape: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
      },
    ],
    wishes: [
      { is: "pipe", a: 7 },
      { is: "pipe", a: 8 },
      { is: "clear", a: 3, b: 6 },
      { is: "far", a: 4, b: 8 },
      { is: "window", a: 3 },
      { is: "window", a: 2 },
    ],
    keys: [
      [
        { turn: 0, x: 1, y: 0 },
        { turn: 0, x: 2, y: 4 },
        { turn: 0, x: 0, y: 4 },
        { turn: 0, x: 3, y: 1 },
        { turn: 0, x: 4, y: 5 },
        { turn: 1, x: 1, y: 6 },
        { turn: 3, x: 0, y: 1 },
        { turn: 0, x: 0, y: 0 },
        { turn: 1, x: 5, y: 0 },
      ],
    ],
  },
];
