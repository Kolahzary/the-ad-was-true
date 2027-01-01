// The floor of the day: one of a year that was made beforehand (see make.ts), the same for everybody on that day.
import { unpack } from "./code.ts";
import { DAYS } from "./days.ts";
import type { Level } from "./rules.ts";

/** What a weekday is about, Monday first: the names of the chapters. */
const NAMES = [
  "One free hand",
  "Clean sweep",
  "Heavy furniture",
  "Wake-up call",
  "Not without Tim",
  "Automatic doors",
  "The jogger",
];
/** Day 0 is a Thursday. */
export const weekday = (day: number) => (day + 3) % 7;
/** Whoever begins here has not met everything yet. The same order as on the floors. */
const MET: [string, RegExp][] = [
  ["zombie", /[zs]/],
  ["bite", /[zrst]/],
  ["key", /[abc]/],
  ["mop", /m/],
  ["swap", /a.*b|b.*a|m.*a|a.*m|o.*a|a.*o|m.*m/],
  ["cabinet", /#/],
  ["hole", /O/],
  ["runner", /[rt]/],
  ["sleeper", /[st]/],
  ["clock", /o/],
  ["mat", /1/],
  ["tim", /f/],
];
export const todayOf = (day: number): Level => {
  const { map, way } = unpack(DAYS[day % DAYS.length]),
    all = map.join("");
  return {
    id: "today",
    name: NAMES[weekday(day)],
    map,
    par: way + 2,
    fresh: MET.filter(([, r]) => r.test(all)).map(([k]) => k),
  };
};
