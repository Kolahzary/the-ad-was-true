// The weeks. Who stands what stays the same in all of them: Gregor the heat of the boilers, Henrik and Amara the rain on deck.
import { HOT, NOISE, WET } from "./rules.ts";
import type { Person, Week } from "./rules.ts";
const GREGOR: Person = { who: "gregor", minds: HOT },
  NILA: Person = { who: "nila", minds: HOT | NOISE },
  HENRIK: Person = { who: "henrik", minds: WET },
  AMARA: Person = { who: "amara", minds: WET };
export const weeks: Week[] = [
  {
    /* Only moving. New: one move an evening. When the weather turns two have to change places, so the calm evening before is there to begin.
       Whoever never moves has three bad nights, whoever only thinks of tonight has one. */
    id: "turns",
    name: "The weather turns",
    beds: [2, 2],
    people: [GREGOR, NILA, HENRIK, AMARA],
    start: [0, 1, 0, 1],
    faults: [
      { cabin: 0, kind: HOT },
      { cabin: 0, kind: WET },
    ],
    nights: [HOT, 0, WET, 0, HOT],
    bad: 2,
  },
];
export const chapters = [
  {
    id: "beds",
    title: "Who sleeps where?",
    blurb: "No money at all: everything that is broken stays broken. You can only move people.",
    levels: weeks,
  },
];
