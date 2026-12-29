// All evenings: what is served, and who tells what.
import { swap, unpack } from "./code.ts";
import { CODES, DAYS } from "./codes.ts";
import type { Evening } from "./rules.ts";
import { DAILY, WEEKS, type Told } from "./weeks.ts";
export interface Night extends Told {
  id: string;
  e: Evening;
}
export const chapters = WEEKS.map((w, c) => ({
  title: w.title,
  blurb: w.blurb,
  nights: w.evenings.map((t, i): Night => ({ ...t, id: "abcdefghi"[c] + (i + 1), e: unpack(CODES[c][i]) })),
}));
export const nights = chapters.flatMap((c) => c.nights);
/** The evening of the day: the same for everybody. After all of them they come back with other dishes, where that is possible. */
export const todayOf = (day: number): Night => {
  const n = DAYS.length,
    i = ((day % n) + n) % n,
    e = unpack(DAYS[i]);
  return {
    ...DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length],
    id: "today",
    e: swap(e, Math.abs(Math.floor(day / n)) % 8),
  };
};
