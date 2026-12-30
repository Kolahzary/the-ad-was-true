// Nine houses with five homes each. Every house brings one new thing to think about.
import type { Plan } from "./make.ts";

export interface House {
  id: string;
  name: string;
  /** What is new here, said once. */
  text: string;
  /** For the program that makes homes, also those of the day. */
  homes: Plan[];
}
/** Who lives in what kind of room. */
const FOLK: Partial<Record<string, string[]>> = {
  bed: ["Rosa", "Iris"],
  kid: ["Milo"],
  work: ["Emil"],
  music: ["Bo"],
};
export const folk = (p: Plan): Plan => {
  const n: Record<string, number> = {};
  return { ...p, who: p.kinds.map((k) => FOLK[k]?.[(n[k] = (n[k] ?? -1) + 1)] ?? "") };
};
const none = { wish: [] as Plan["wish"], most: 0 };
export const houses: House[] = [
  {
    id: "a",
    name: "Mill Lane 1",
    text: "Every room has to touch a hall or a living room, and the front door has to open into one.",
    homes: [
      { ...none, kinds: ["hall", "bed", "bath"], w: 3, h: 3, ways: 9 },
      { ...none, kinds: ["hall", "bed", "bath", "kitchen"], w: 4, h: 4, ways: 6 },
      { ...none, kinds: ["hall", "living", "bed", "bath"], w: 4, h: 4, ways: 3 },
      { ...none, kinds: ["hall", "living", "bed", "bath", "kitchen"], w: 5, h: 4, ways: 3 },
      { ...none, kinds: ["hall", "living", "bed", "kid", "bath", "kitchen"], w: 5, h: 5, ways: 2 },
    ],
  },
  {
    id: "b",
    name: "Harbour Street 7",
    text: "A bath and a kitchen need a tap in the floor. A bedroom wants a window.",
    homes: [
      { kinds: ["hall", "living", "bed", "bath"], w: 4, h: 4, pipe: true, wish: [], most: 0, ways: 2 },
      { kinds: ["hall", "bed", "bed", "bath", "kitchen"], w: 5, h: 4, pipe: true, wish: [], most: 0 },
      { kinds: ["hall", "living", "bed", "bath", "kitchen"], w: 5, h: 5, pipe: true, window: true, wish: [], most: 0 },
      {
        kinds: ["hall", "living", "bed", "kid", "bath", "store"],
        w: 5,
        h: 5,
        pipe: true,
        window: true,
        wish: [],
        most: 0,
      },
      {
        kinds: ["hall", "living", "bed", "kid", "bath", "kitchen", "store"],
        w: 6,
        h: 5,
        pipe: true,
        window: true,
        wish: [],
        most: 0,
      },
    ],
  },
  {
    id: "c",
    name: "Station Road 12",
    text: "Now people move in, and a face shows whose room it is. Tap a wish to hear it.",
    homes: [
      {
        kinds: ["hall", "living", "bed", "kid", "bath"],
        w: 5,
        h: 4,
        pipe: true,
        window: true,
        wish: ["sun", "quiet"],
        least: 1,
        most: 2,
      },
      {
        kinds: ["hall", "living", "bed", "work", "bath", "kitchen"],
        w: 5,
        h: 5,
        pipe: true,
        wish: ["window", "sun", "quiet"],
        least: 2,
        most: 3,
      },
      {
        kinds: ["hall", "bed", "bed", "kid", "bath", "kitchen"],
        w: 5,
        h: 5,
        pipe: true,
        wish: ["window", "sun", "quiet", "street"],
        least: 3,
        most: 3,
      },
      {
        kinds: ["hall", "living", "bed", "kid", "work", "bath", "kitchen"],
        w: 6,
        h: 5,
        pipe: true,
        wish: ["window", "sun", "quiet", "street"],
        least: 3,
        most: 4,
      },
      {
        kinds: ["hall", "living", "bed", "bed", "kid", "bath", "kitchen", "store"],
        w: 6,
        h: 5,
        pipe: true,
        wish: ["window", "sun", "quiet", "street"],
        least: 3,
        most: 4,
      },
    ],
  },
  {
    id: "d",
    name: "Garden Row 3",
    text: "Some want to live wall to wall, and some really don't.",
    homes: [
      {
        kinds: ["hall", "living", "bed", "music", "bath"],
        w: 5,
        h: 4,
        pipe: true,
        wish: ["window", "near", "far"],
        least: 1,
        most: 2,
      },
      {
        kinds: ["hall", "bed", "kid", "music", "bath", "kitchen"],
        w: 5,
        h: 5,
        pipe: true,
        wish: ["window", "near", "far"],
        least: 2,
        most: 3,
      },
      {
        kinds: ["hall", "living", "bed", "kid", "music", "bath", "kitchen"],
        w: 6,
        h: 5,
        pipe: true,
        wish: ["window", "near", "far"],
        least: 3,
        most: 3,
      },
      {
        kinds: ["hall", "living", "bed", "work", "music", "bath", "kitchen", "store"],
        w: 6,
        h: 5,
        pipe: true,
        wish: ["window", "near", "far"],
        least: 3,
        most: 4,
      },
      {
        kinds: ["hall", "living", "bed", "kid", "work", "music", "bath", "kitchen"],
        w: 6,
        h: 6,
        pipe: true,
        wish: ["window", "near", "far", "sun", "quiet"],
        least: 3,
        most: 5,
      },
    ],
  },
  {
    id: "e",
    name: "Under the roof",
    text: "The rooms are done, now the furniture. The carpet is the way: everything has to touch it.",
    homes: [
      {
        kinds: ["rug", "cot", "wardrobe", "plant"],
        w: 4,
        h: 4,
        wish: ["sun", "window", "near", "far"],
        least: 1,
        most: 2,
      },
      {
        kinds: ["rug", "cot", "wardrobe", "desk", "basket"],
        w: 4,
        h: 5,
        wish: ["sun", "window", "near", "far"],
        least: 2,
        most: 3,
      },
      {
        kinds: ["rug", "sofa", "telly", "table", "plant", "basket"],
        w: 5,
        h: 4,
        wish: ["sun", "window", "near", "far"],
        least: 2,
        most: 4,
      },
      {
        kinds: ["rug", "cot", "piano", "wardrobe", "desk", "plant"],
        w: 5,
        h: 5,
        wish: ["sun", "window", "near", "far"],
        least: 3,
        most: 4,
      },
      {
        kinds: ["rug", "sofa", "telly", "piano", "table", "desk", "plant", "basket"],
        w: 5,
        h: 5,
        wish: ["sun", "window", "near", "far"],
        least: 3,
        most: 5,
      },
    ],
  },
  {
    id: "f",
    name: "The corner house",
    text: "Everything at once, and nobody can have it all easily.",
    homes: [
      {
        kinds: ["hall", "living", "bed", "kid", "music", "bath", "kitchen", "store"],
        w: 6,
        h: 5,
        pipe: true,
        wish: ["window", "near", "far", "sun", "quiet", "street"],
        least: 3,
        most: 5,
      },
      {
        kinds: ["hall", "living", "bed", "bed", "work", "bath", "kitchen", "store"],
        w: 6,
        h: 6,
        pipe: true,
        wish: ["window", "near", "far", "sun", "quiet", "street"],
        least: 3,
        most: 5,
      },
      {
        kinds: ["hall", "hall", "bed", "kid", "music", "work", "bath", "kitchen"],
        w: 6,
        h: 6,
        pipe: true,
        wish: ["window", "near", "far", "sun", "quiet", "street"],
        least: 3,
        most: 5,
      },
      {
        kinds: ["hall", "living", "bed", "bed", "kid", "music", "bath", "kitchen", "store"],
        w: 6,
        h: 6,
        pipe: true,
        wish: ["window", "near", "far", "sun", "quiet", "street"],
        least: 3,
        most: 5,
      },
      {
        kinds: ["hall", "living", "bed", "bed", "kid", "music", "work", "bath", "kitchen"],
        w: 7,
        h: 6,
        pipe: true,
        wish: ["window", "near", "far", "sun", "quiet", "street"],
        least: 3,
        most: 6,
      },
    ],
  },
  /* The homes on two floors are picked by hand in homes.ts, so there is no plan for them. */
  {
    id: "g",
    name: "Stair Street 9",
    text: "Two floors now. The stairs are at the same place in both, and need a hall or a living room at each end.",
    homes: [],
  },
  {
    id: "h",
    name: "Thin Ceilings 4",
    text: "One hears everything from above. Think of who lives over whom.",
    homes: [],
  },
  {
    id: "i",
    name: "The old brewery",
    text: "Lofts full of furniture, and flats around a yard. The last ones take everything you know.",
    homes: [],
  },
];
