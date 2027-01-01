// The street of the day: the same for everybody, another kind for every day of the week.
import { dice, draw, type Wish } from "./make.ts";
import type { Street } from "./rules.ts";

const LONG = ["look", "!look", "near", "!near", "next", "!next", "end", "left", "right", "between", "apart", "same"],
  FLATS = ["look", "!look", "near", "!near", "next", "!next", "same", "above", "below", "floor", "!floor", "theirs"];
/** From Monday to Sunday: easy at first. */
export const WEEK: Wish[] = [
  { people: 4, cols: 4, words: LONG, clues: [4, 5], twos: [1, 3], deep: [2, 2] },
  { people: 5, cols: 5, words: LONG, clues: [4, 6], twos: [1, 4], deep: [2, 2] },
  {
    people: 4,
    cols: 5,
    words: [...LONG, "empty", "!empty"],
    must: ["empty"],
    clues: [4, 6],
    twos: [1, 4],
    deep: [2, 3],
  },
  { people: 6, cols: 3, floors: 2, words: FLATS, clues: [5, 6], twos: [1, 5], deep: [2, 3] },
  { people: 5, cols: 5, words: LONG, moved: "swap", clues: [4, 6], twos: [1, 4], deep: [2, 3] },
  { people: 5, cols: 5, words: [...LONG, "theirs"], joker: "known", clues: [4, 6], twos: [1, 4], deep: [2, 3] },
  { people: 5, cols: 5, words: [...LONG, "theirs"], joker: "one", clues: [6, 7], twos: [1, 5], deep: [2, 4] },
];
/** `day` since the first of January 1970, which was a Thursday. */
export const streetOf = (day: number): Street => {
  const rnd = dice(day * 7919 + 17),
    wish = WEEK[(((day + 3) % 7) + 7) % 7];
  for (;;) {
    const s = draw(wish, rnd);
    if (s) return { ...s, id: "today" };
  }
};
