// The nights after the first week. The guest book is open, so one can plan who gets which room.
import type { Need, Night, Plan, Who } from "./rules.ts";

/** Somebody who comes at this time and wants these things, so long after moving in. */
export const p = (who: Who, at: number, needs: [Need, number][], more: Partial<Plan> = {}): Plan => ({
  who,
  at,
  needs,
  ...more,
});
/** Only when there are rooms in the attic. */
export const attic = { attic: true };

export const MORE: Night[] = [
  {
    id: "book",
    name: "Guest book",
    text: "Granny and the film star come late. Keep the right rooms for them.",
    dirty: 0,
    book: true,
    after: "It was in the book all along.",
    plans: [
      p("tourist", 2, [["towel", 9]]),
      p("hurry", 18, [["tea", 10]]),
      p("star", 42, [
        ["case", 0],
        ["tea", 20],
      ]),
      p("granny", 62, [
        ["tea", 12],
        ["towel", 34],
      ]),
      p("star", 80, [["towel", 9]], attic),
      p("granny", 96, [["tea", 10]], attic),
    ],
  },
  {
    id: "low",
    name: "Two grannies",
    text: "Two grannies, and the two lower rooms are not made.",
    dirty: 0,
    book: true,
    unmade: [0, 1],
    after: "They have known each other since school. They didn't say a word.",
    plans: [
      p("tourist", 2, [
        ["towel", 9],
        ["tea", 44],
      ]),
      p("granny", 22, [
        ["tea", 10],
        ["towel", 44],
      ]),
      p("star", 40, [
        ["case", 0],
        ["tea", 16],
      ]),
      p("granny", 58, [
        ["towel", 9],
        ["tea", 32],
      ]),
      p("hurry", 76, [["towel", 8]], attic),
      p("star", 92, [["tea", 9]], attic),
    ],
  },
  {
    id: "coach",
    name: "The coach",
    text: "A coach stops at the door, and all of them get out at once.",
    dirty: 0,
    book: true,
    after: "The driver slept in the coach. He says it was quieter.",
    plans: [
      p("music", 2, [
        ["noise", 26],
        ["towel", 62],
      ]),
      p("star", 3, [
        ["case", 0],
        ["tea", 34],
      ]),
      p("quiet", 4, [
        ["tea", 12],
        ["towel", 58],
      ]),
      p("granny", 5, [
        ["towel", 9],
        ["tea", 46],
      ]),
      p("star", 70, [["towel", 9]], attic),
      p("hurry", 71, [["tea", 10]], attic),
    ],
  },
  {
    id: "train",
    name: "Late train",
    text: "The night train is late. They only want to lie down for a bit.",
    dirty: 0,
    book: true,
    after: "So many beds in one night. The washing machine wants a holiday.",
    plans: [
      p("tourist", 2, [["towel", 7]], { leaves: 18 }),
      p("hurry", 12, [["tea", 7]], { leaves: 20 }),
      p("tourist", 26, [["tea", 7]], { leaves: 18 }),
      p("granny", 42, [["towel", 8]], { leaves: 24 }),
      p("star", 60, [["tea", 8]], { leaves: 24 }),
      p("hurry", 74, [["towel", 7]], { leaves: 18 }),
      p("granny", 94, [["tea", 8]]),
      p("star", 112, [["towel", 8]]),
      p("granny", 122, [["tea", 8]], attic),
      p("star", 134, [["tea", 7]], attic),
    ],
  },
  {
    id: "paint",
    name: "Wet paint",
    text: "The painters are still here. Until the paint is dry, the house is small.",
    dirty: 0,
    book: true,
    shut: [
      [1, 60],
      [3, 96],
      [5, 80],
    ],
    after: "One of them has a blue elbow. Nobody has told him.",
    plans: [
      p("hurry", 2, [["towel", 7]], { leaves: 20 }),
      p("granny", 14, [
        ["tea", 10],
        ["towel", 50],
      ]),
      p("star", 38, [
        ["case", 0],
        ["tea", 18],
      ]),
      p("granny", 62, [
        ["towel", 9],
        ["tea", 36],
      ]),
      p("couple", 84, [["tea", 10]], attic),
      p("star", 98, [["towel", 8]]),
      p("tourist", 112, [["tea", 8]], attic),
    ],
  },
  {
    id: "tea",
    name: "Birthday",
    text: "Granny's birthday. At nine everybody wants tea, all at once.",
    dirty: 1,
    book: true,
    strike: [
      { at: 84, need: "tea", soon: "Nearly nine! Then everybody wants tea." },
      { at: 168, need: "towel", soon: "There is cake on everybody. Soon they all want towels." },
    ],
    after: "She is ninety, or a hundred. She has stopped counting, and so have you.",
    plans: [
      p("star", 2, [["towel", 9]]),
      p("family", 16, [
        ["milk", 8],
        ["noise", 34],
      ]),
      p("granny", 34, [["case", 0]]),
      p("granny", 52, [["milk", 7]]),
      p("star", 108, [["towel", 9]], attic),
      p("hurry", 124, [["tea", 7]], { ...attic, leaves: 20 }),
    ],
  },
  {
    id: "band",
    name: "The band",
    text: "The band goes on at midnight, and then the quiet ones come.",
    dirty: 0,
    book: true,
    after: "They forgot the drum. It is a very good table.",
    plans: [
      p("music", 2, [["noise", 14]], { leaves: 34 }),
      p("star", 12, [
        ["case", 0],
        ["tea", 40],
      ]),
      p("music", 24, [["towel", 8]], { leaves: 30 }),
      p("quiet", 44, [
        ["tea", 10],
        ["towel", 60],
      ]),
      p("granny", 62, [
        ["towel", 8],
        ["tea", 34],
      ]),
      p("family", 84, [
        ["milk", 8],
        ["noise", 40],
      ]),
      p("hurry", 100, [["tea", 9]], attic),
      p("star", 114, [["towel", 9]], attic),
    ],
  },
  {
    id: "three",
    name: "Class of '48",
    text: "Three grannies, two rooms without stairs. The first one leaves early.",
    dirty: 0,
    book: true,
    after: "The third one ran up the stairs for her glasses. Nobody saw it.",
    plans: [
      p("tourist", 2, [
        ["towel", 9],
        ["tea", 52],
      ]),
      p("granny", 14, [["tea", 9]], { leaves: 36 }),
      p("star", 30, [
        ["case", 0],
        ["tea", 22],
      ]),
      p("hurry", 44, [["towel", 7]], { leaves: 18 }),
      p("granny", 60, [
        ["towel", 9],
        ["tea", 44],
      ]),
      p("granny", 84, [
        ["case", 0],
        ["tea", 16],
      ]),
      p("star", 98, [["tea", 8]], attic),
      p("hurry", 112, [["towel", 8]], attic),
    ],
  },
  {
    id: "frost",
    name: "Hard frost",
    text: "So cold that the pipes on the top floor will burst, and more than once.",
    dirty: 1,
    book: true,
    strike: [
      { at: 60, need: "flood", soon: "The pipes on the top floor are creaking!" },
      { at: 130, need: "flood", soon: "The pipes are creaking again!" },
    ],
    after: "The icicle at the door is called Bruno now.",
    plans: [
      p("star", 2, [
        ["case", 0],
        ["tea", 26],
      ]),
      p("tourist", 16, [
        ["tea", 9],
        ["towel", 74],
      ]),
      p("granny", 36, [
        ["towel", 9],
        ["tea", 50],
      ]),
      p("granny", 80, [
        ["towel", 8],
        ["tea", 30],
      ]),
      p("star", 96, [["tea", 9]], attic),
      p("quiet", 108, [["towel", 8]], attic),
    ],
  },
  {
    id: "xmas",
    name: "Christmas",
    text: "Too many candles, too many lamps. The fuse will go more than once.",
    dirty: 1,
    book: true,
    dark: [22, 72, 116],
    after: "Under the tree lies a parcel for you. A new fuse.",
    plans: [
      p("family", 2, [
        ["milk", 9],
        ["noise", 40],
        ["milk", 84],
      ]),
      p("star", 18, [
        ["case", 0],
        ["tea", 22],
      ]),
      p("granny", 44, [
        ["tea", 9],
        ["towel", 48],
      ]),
      p("quiet", 66, [
        ["towel", 9],
        ["tea", 38],
      ]),
      p("star", 88, [["tea", 9]], attic),
      p("hurry", 104, [["towel", 8]], attic),
    ],
  },
  {
    id: "eve",
    name: "New Year",
    text: "At midnight nobody sleeps. Until then everybody needs the right bed.",
    dirty: 1,
    book: true,
    dark: [60, 150],
    strike: [{ at: 134, need: "noise", soon: "Nearly midnight! Then the whole house will sing." }],
    after: "Happy new year. The whole house is asleep, and so is the porter, standing up.",
    plans: [
      p("hurry", 2, [["towel", 7]], { leaves: 22 }),
      p("star", 12, [
        ["case", 0],
        ["tea", 20],
      ]),
      p("music", 28, [
        ["towel", 9],
        ["flood", 40],
      ]),
      p("granny", 46, [
        ["tea", 9],
        ["towel", 48],
      ]),
      p("quiet", 68, [["tea", 9]]),
      p("star", 90, [["tea", 8]], attic),
      p("tourist", 104, [["towel", 8]], attic),
    ],
  },
];
