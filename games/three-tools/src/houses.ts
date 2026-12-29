// The streets and their houses.
import { unpack } from "./code.ts";
import { CODES } from "./codes.ts";
import type { Plan } from "./rules.ts";
import { STREETS, THE_END, type Told } from "./street.ts";
export interface Home extends Told {
  id: string;
  /** The fewest hands. */
  least: number;
  plan: Plan;
}
export const chapters = STREETS.map((s, c) => ({
  title: s.title,
  blurb: s.blurb,
  houses: s.homes.map((h, i): Home => {
    const id = "abcdefghi"[c] + (i + 1),
      [code, least] = CODES[c][i];
    return { ...h, id, least, plan: unpack(code, id, h.name) };
  }),
}));
export const houses = chapters.flatMap((c) => c.houses);
export { THE_END };
/** The house of the advert: a bucket, a wrench, a blanket and somebody who takes the wrong one. */
export const AD = CODES[0][1][0];
