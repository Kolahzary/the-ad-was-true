// The nights: who comes, when, and what they will want.
import { MORE } from "./more.ts";
import { SWAN } from "./swan.ts";
import type { Build, Need, Night, Plan, Who } from "./rules.ts";

/** The first week. */
export const WEEK: Night[] = [
  {
    id: "mon",
    name: "Monday",
    text: "Your first night, and you are alone.",
    dirty: 0,
    after: "Three guests. That wasn't so bad.",
    plans: [
      { who: "tourist", at: 2, needs: [["towel", 9]] },
      {
        who: "granny",
        at: 26,
        needs: [
          ["tea", 10],
          ["towel", 46],
        ],
      },
      {
        who: "tourist",
        at: 54,
        needs: [
          ["case", 0],
          ["tea", 24],
        ],
      },
    ],
  },
  {
    id: "tue",
    name: "Tuesday",
    text: "Two rooms are not made yet, and four guests are on the way.",
    dirty: 2,
    after: "Up with sheets, down with sheets. It works.",
    plans: [
      { who: "hurry", at: 3, needs: [["towel", 8]], leaves: 40 },
      {
        who: "granny",
        at: 22,
        needs: [
          ["tea", 9],
          ["towel", 40],
        ],
      },
      {
        who: "tourist",
        at: 44,
        needs: [
          ["case", 0],
          ["towel", 26],
        ],
      },
      {
        who: "couple",
        at: 66,
        needs: [
          ["tea", 14],
          ["tea", 48],
        ],
      },
      {
        who: "tourist",
        at: 96,
        needs: [
          ["towel", 12],
          ["tea", 34],
        ],
      },
    ],
  },
  {
    id: "wed",
    name: "Wednesday",
    text: "Somebody brings a trumpet. Mr. Linden wants his peace.",
    dirty: 1,
    after: "Next time the trumpet sleeps in the cellar.",
    plans: [
      {
        who: "music",
        at: 2,
        needs: [
          ["towel", 9],
          ["noise", 38],
          ["noise", 84],
        ],
      },
      {
        who: "quiet",
        at: 20,
        needs: [
          ["tea", 14],
          ["tea", 74],
        ],
      },
      {
        who: "tourist",
        at: 40,
        needs: [
          ["case", 0],
          ["flood", 34],
        ],
      },
      {
        who: "hurry",
        at: 62,
        needs: [
          ["tea", 7],
          ["towel", 28],
        ],
      },
      {
        who: "granny",
        at: 98,
        needs: [
          ["towel", 10],
          ["tea", 40],
        ],
        attic: true,
      },
      { who: "tourist", at: 118, needs: [["towel", 8]], attic: true },
    ],
  },
  {
    id: "thu",
    name: "Thursday",
    text: "A storm. The fuse box is in the cellar.",
    dirty: 2,
    dark: [52, 124],
    after: "Now you know where the fuse is, even in the dark.",
    plans: [
      {
        who: "family",
        at: 2,
        needs: [
          ["milk", 8],
          ["noise", 44],
          ["milk", 86],
        ],
      },
      {
        who: "tourist",
        at: 18,
        needs: [
          ["towel", 12],
          ["flood", 62],
        ],
      },
      { who: "hurry", at: 40, needs: [["tea", 8]], leaves: 36 },
      {
        who: "quiet",
        at: 64,
        needs: [
          ["case", 0],
          ["tea", 30],
        ],
      },
      {
        who: "couple",
        at: 92,
        needs: [
          ["towel", 8],
          ["tea", 36],
        ],
      },
      { who: "granny", at: 112, needs: [["tea", 10]], attic: true },
      { who: "hurry", at: 132, needs: [["towel", 9]], attic: true },
    ],
  },
  {
    id: "fri",
    name: "Friday",
    text: "A film star, and nobody may know.",
    dirty: 2,
    after: "Granny knew. Granny knew all along.",
    plans: [
      {
        who: "granny",
        at: 2,
        needs: [
          ["towel", 8],
          ["tea", 52],
          ["milk", 96],
        ],
      },
      {
        who: "star",
        at: 13,
        needs: [
          ["case", 0],
          ["tea", 18],
          ["towel", 44],
          ["tea", 88],
        ],
      },
      {
        who: "music",
        at: 35,
        needs: [
          ["towel", 12],
          ["noise", 48],
        ],
      },
      { who: "hurry", at: 55, needs: [["towel", 7]], leaves: 32 },
      {
        who: "tourist",
        at: 76,
        needs: [
          ["flood", 14],
          ["towel", 40],
        ],
      },
      {
        who: "couple",
        at: 91,
        needs: [
          ["tea", 10],
          ["towel", 36],
        ],
        attic: true,
      },
      {
        who: "tourist",
        at: 106,
        needs: [
          ["case", 0],
          ["tea", 22],
        ],
        attic: true,
      },
    ],
  },
  {
    id: "sat",
    name: "Saturday",
    text: "A wedding in the village. Everybody wants a bed.",
    dirty: 3,
    after: "The bride's shoe is still in the lift. Or on the stairs.",
    plans: [
      {
        who: "couple",
        at: 2,
        needs: [
          ["towel", 8],
          ["tea", 40],
        ],
      },
      {
        who: "music",
        at: 14,
        needs: [
          ["case", 0],
          ["towel", 26],
          ["noise", 62],
          ["noise", 104],
        ],
      },
      {
        who: "family",
        at: 34,
        needs: [
          ["milk", 8],
          ["noise", 42],
          ["milk", 78],
        ],
      },
      { who: "hurry", at: 52, needs: [["towel", 6]], leaves: 30 },
      {
        who: "granny",
        at: 78,
        needs: [
          ["tea", 10],
          ["towel", 40],
        ],
      },
      {
        who: "tourist",
        at: 96,
        needs: [
          ["towel", 8],
          ["flood", 38],
        ],
        attic: true,
      },
      { who: "hurry", at: 112, needs: [["tea", 8]], leaves: 28, attic: true },
      {
        who: "tourist",
        at: 128,
        needs: [
          ["towel", 9],
          ["tea", 30],
        ],
        attic: true,
      },
    ],
  },
  {
    id: "sun",
    name: "Sunday",
    text: "The full house, the storm, and the owner sleeps under your roof.",
    dirty: 2,
    dark: [70, 140],
    after: "The whole house is asleep. You did that.",
    plans: [
      {
        who: "star",
        at: 2,
        needs: [
          ["case", 0],
          ["tea", 16],
          ["towel", 60],
          ["tea", 112],
        ],
      },
      {
        who: "family",
        at: 14,
        needs: [
          ["milk", 8],
          ["noise", 50],
          ["milk", 90],
        ],
      },
      {
        who: "quiet",
        at: 34,
        needs: [
          ["towel", 8],
          ["tea", 46],
          ["tea", 96],
        ],
      },
      { who: "hurry", at: 54, needs: [["towel", 7]], leaves: 30 },
      {
        who: "music",
        at: 80,
        needs: [
          ["towel", 9],
          ["noise", 40],
          ["flood", 70],
        ],
      },
      {
        who: "granny",
        at: 100,
        needs: [
          ["case", 0],
          ["tea", 20],
        ],
        attic: true,
      },
      { who: "hurry", at: 116, needs: [["tea", 8]], leaves: 28, attic: true },
      {
        who: "couple",
        at: 134,
        needs: [
          ["towel", 7],
          ["tea", 26],
        ],
        attic: true,
      },
    ],
  },
];
export const NIGHTS: Night[] = [...WEEK, ...MORE, ...SWAN];
/** What one can build in the morning, and what it costs. */
export const BUILDS: { id: Build; name: string; text: string; price: number }[] = [
  { id: "sofa", name: "A sofa in the hall", text: "At the desk they wait half as long again.", price: 20 },
  { id: "shoes", name: "Soft shoes", text: "You walk a fifth faster.", price: 22 },
  { id: "wool", name: "Thick walls", text: "Nobody hears the neighbours any more.", price: 24 },
  { id: "kettle", name: "A better stove", text: "Tea and milk are hot in no time.", price: 30 },
  { id: "chute", name: "Laundry chute", text: "Used sheets go down by themselves.", price: 40 },
  { id: "trolley", name: "A tray", text: "You carry three things, not two.", price: 55 },
  { id: "lift", name: "The lift", text: "Faster than the stairs, when there is power.", price: 70 },
  { id: "attic", name: "Two rooms in the attic", text: "More guests, more money, more stairs.", price: 75 },
];
/** The long night: guests come and go, always a little faster. */
export const longNight = (seed: number): Night => {
  let r = seed >>> 0;
  const luck = () => {
      r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
      return ((r >>> 8) % 10000) / 10000;
    },
    one = <T>(a: T[]) => a[Math.floor(luck() * a.length)],
    plans: Plan[] = [],
    who: Who[] = ["tourist", "hurry", "quiet", "music", "family", "granny", "star", "couple"],
    dark: number[] = [];
  let at = 2,
    last: Who = "music";
  for (let i = 0; i < 120; i++) {
    const w = i < 2 ? "tourist" : one(who.filter((q) => q !== last)),
      needs: [Need, number][] = [];
    let t = 7 + luck() * 5;
    if (luck() < 0.22) needs.push(["case", 0]);
    for (let k = 0; k < (i < 3 ? 1 : 1 + Math.floor(luck() * 1.9)); k++) {
      const q = luck();
      needs.push([
        w === "family" && q < 0.75
          ? "milk"
          : (w === "music" || w === "family") && q > 0.72
            ? "noise"
            : q > 0.9 && i > 3
              ? "flood"
              : q < 0.45
                ? "tea"
                : "towel",
        t,
      ]);
      t += 16 + luck() * 12;
    }
    plans.push({ who: w, at, needs, leaves: t - 6 });
    last = w;
    at += Math.max(11, 27 - i * 0.62) * (0.8 + luck() * 0.4);
  }
  for (let t = 95 + luck() * 40; t < at; t += 85 + luck() * 60) dark.push(t);
  return {
    id: "long",
    name: "The long night",
    text: "They come and go until three have walked out.",
    dirty: 0,
    plans,
    dark,
    after: "",
  };
};
