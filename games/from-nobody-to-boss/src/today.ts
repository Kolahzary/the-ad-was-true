// The hill of the day: one of a year that was made beforehand (see make.ts), the same for everybody on that day.
import { unpack } from "./code.ts";
import { DAYS } from "./days.ts";
import type { Day } from "./towns.ts";

/** What a weekday is about, Monday first: see KITS in make.ts. */
const ABOUT: { name: string; before: string; afters: string[] }[] = [
  {
    name: "Monday in new shoes",
    before: "There's a dance on the hill today, and your shoes have more holes than shoe.",
    afters: ["Your feet hurt. It was worth it.", "The old boss asks where you got those shoes."],
  },
  {
    name: "Two errands on Tuesday",
    before: "A letter for the captain, a loaf for Mrs. Plum, and only two hands.",
    afters: [
      "The captain has written back already. It only says: “Thanks.”",
      "Mrs. Plum has kept the crust for you. It's the best part.",
    ],
  },
  {
    name: "Victor's Wednesday",
    before: "Victor has plans again. The numbers say what he wants, and in which order.",
    afters: [
      "Victor says he never wanted the chair. He looks at it for a long time.",
      "Victor is already making plans for next Wednesday.",
    ],
  },
  {
    name: "A clean coat on Thursday",
    before: "There's a fine dinner today. They look at your coat first, and at you after that.",
    afters: [
      "There's soup on the coat now. Nobody says a word to the boss.",
      "Six pockets, and now there is something in one of them: the key.",
    ],
  },
  {
    name: "Friday with Mia",
    before: "Mia's cart is stuck again. Two can carry more than one, and a piano is a job for two.",
    afters: ["Mia has a new cart. It is stuck already.", "Mia turns you around in the chair. Twice is too much."],
  },
  {
    name: "Swap Saturday",
    before: "The band needs a drum, and nobody sells one. Who would like tulips? Who has a hat?",
    afters: [
      "Everybody got something today. You got the chair.",
      "The band is still playing. It is still the same tune.",
    ],
  },
  {
    name: "Sunday hours",
    before: "On Sundays not everybody is open all day. Look at the hours before you walk.",
    afters: [
      "From the chair you can see the sun go down. All of it.",
      "The old boss goes home at five. So will you, from tomorrow.",
    ],
  },
];
/** Day 0 is a Thursday. */
export const weekday = (day: number) => (day + 3) % 7;
export const todayOf = (day: number): Day => {
  const { name, before, afters } = ABOUT[weekday(day)];
  return {
    id: "today",
    name,
    before,
    after: afters[Math.floor((day + 3) / 7) % afters.length],
    town: unpack(DAYS[day % DAYS.length]),
  };
};
