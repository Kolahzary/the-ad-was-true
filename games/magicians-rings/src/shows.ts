// Which tangle comes when, and what is said about it.
import { DAYS } from "./days.ts";
import { solve, tableOf, unpack, type Tangle } from "./rules.ts";
import { ACTS, DAILY, type Told } from "./tangles.ts";
export { THE_END } from "./tangles.ts";
export interface Show extends Told {
  id: string;
  t: Tangle;
}
export const chapters = ACTS.map((a) => ({
  title: a.title,
  blurb: a.blurb,
  shows: a.tangles.map(({ code, ...q }): Show => ({ ...q, t: unpack(code) })),
}));
export const shows = chapters.flatMap((c) => c.shows);
/** The tangle of the day, the same for everybody. 52 weeks, and every week goes from easy (Monday) to hard (Sunday). */
export const todayOf = (day: number): Show => {
  const at = (n: number) => ((day % n) + n) % n,
    [least, code] = DAYS[at(DAYS.length)];
  return { ...DAILY[at(DAILY.length)], id: "today", least, t: unpack(code) };
};
/** The fake ad: who is pulled, from which notch, and how far. Nothing of it helps. */
export const AD: { show: Show; caps: string[]; pulls: [number, number, number][] } = {
  show: { ...shows.find((x) => x.id === "parcel")!, id: "ad" },
  caps: ["Only 1% can FREE them!", "Just PULL!", "HARDER!!!", "WHY is it STUCK?!", "The show is ON!!!"],
  pulls: [
    [0, 3, -9],
    [1, 13, -10],
    [2, 17, 9],
  ],
};
