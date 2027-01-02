// Which tangle comes when, and what is said about it.
import { t } from "../../../shared/texts.ts";
import { DAYS } from "./days.ts";
import { unpack, type Tangle } from "./rules.ts";
import { ACTS, DAILY, type Told } from "./tangles.ts";
export { THE_END } from "./tangles.ts";
export interface Show extends Told {
  id: string;
  t: Tangle;
}
/** What is told about a tangle, in the language of the page. */
const told = <T extends Omit<Told, "least">>(q: T): T => ({ ...q, name: t(q.name), say: t(q.say), after: t(q.after) });
export const chapters = ACTS.map((a) => ({
  title: t(a.title),
  blurb: t(a.blurb),
  shows: a.tangles.map(({ code, ...q }): Show => ({ ...told(q), t: unpack(code) })),
}));
export const shows = chapters.flatMap((c) => c.shows);
/** The tangle of the day, the same for everybody. 52 weeks, and every week goes from easy (Monday) to hard (Sunday). */
export const todayOf = (day: number): Show => {
  const at = (n: number) => ((day % n) + n) % n,
    [least, code] = DAYS[at(DAYS.length)];
  return { ...told(DAILY[at(DAILY.length)]), id: "today", least, t: unpack(code) };
};
/** The fake ad: who is pulled, from which notch, and how far. Nothing of it helps. */
export const AD: { show: Show; caps: string[]; pulls: [number, number, number][] } = {
  show: { ...shows.find((x) => x.id === "parcel")!, id: "ad" },
  caps: [t("Only 1% can FREE them!"), t("Just PULL!"), t("HARDER!!!"), t("WHY is it STUCK?!"), t("The show is ON!!!")],
  pulls: [
    [0, 3, -9],
    [1, 13, -10],
    [2, 17, 9],
  ],
};
