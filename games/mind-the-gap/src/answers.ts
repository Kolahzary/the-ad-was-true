// Walls a person would find, level by level. Only the test and the tools beside it use them.
import type { Point } from "./crowd.ts";
import { both, funnel, line } from "./players.ts";
const usual = {
  "funnel 3 m": funnel(3),
  short: both([-7.2, -8], [-1.4, -2.2], [-1.4, 0]),
  "one long": [line([-9.5, -12.5], [3.2, -2], [3.2, 0])],
};
export const ANSWERS: Record<string, Record<string, Point[][]>> = {
  gap: { ...usual, "funnel 2 m": funnel(2), "funnel 5 m": funnel(5) },
  twigs: {
    short: usual.short,
    "very short": both([-6.2, -5.5], [-1.4, -1.6], [-1.4, 0]),
    "one long": usual["one long"],
  },
  drum: usual,
  shields: usual,
  rocks: {
    "from the rocks": [line([-2.4, -4.8], [-1.4, -2.5], [-1.4, 0]), line([9.5, -12.5], [1.4, -2.5], [1.4, 0])],
    "from the rocks, short": [line([-2.4, -4.8], [-1.4, -2.5], [-1.4, 0]), line([7.2, -8], [1.4, -2.2], [1.4, 0])],
    short: usual.short,
  },
  ford: {
    "above and below": [...both([-9.2, -12], [-2.6, -7.1]), ...both([-6, -4.4], [-1.4, -1.6], [-1.4, 0])],
    "only below": both([-6, -4.4], [-1.4, -1.6], [-1.4, 0]),
    "funnel 3 m": usual["funnel 3 m"],
  },
  quick: { "funnel 3 m": usual["funnel 3 m"], short: usual.short },
  hammers: { "funnel 3 m": usual["funnel 3 m"], "funnel 5 m": funnel(5), short: usual.short },
  six: usual,
  two: {
    "one gap": usual["funnel 3 m"],
    "two gaps": [...both([-9.5, -12.5], [-5, -5], [-4.2, -1]), ...both([-0.4, -7.7], [-2.2, -3.5], [-2.2, -1])],
  },
  later: { small: both([-5.4, -3.4], [-1.6, -1.2]), "one side": [line([-6.4, -6], [-1, -1.6])] },
  wet: {
    "above and below": [...both([-9.2, -12], [-2.6, -7.1]), ...both([-6, -4.4], [-1.4, -1.6], [-1.4, 0])],
    "only below": both([-6, -4.4], [-1.4, -1.6], [-1.4, 0]),
  },
  smiths: {
    "from the rocks": [line([-2.4, -4.8], [-1.4, -2.5], [-1.4, 0]), line([9.5, -12.5], [1.4, -2.5], [1.4, 0])],
    "wide open": [line([7.2, -8], [2.6, -2.2], [2.6, 0])],
  },
  all: {
    "one gap": usual["funnel 3 m"],
    "two gaps": [...both([-9.5, -12.5], [-5, -5], [-4.2, -1]), ...both([-0.4, -7.7], [-2.2, -3.5], [-2.2, -1])],
  },
};
/** What somebody builds with bought wood. */
export const LATER: Record<string, Record<string, Point[][]>> = {
  later: {
    "longer and longer": [
      ...both([-1.6, -1.2], [-1.4, 0.4]),
      ...both([-7.4, -7.6], [-5.4, -3.4]),
      ...both([-9.4, -11.6], [-7.4, -7.6]),
    ],
    "a second one above": [...both([-8, -9.2], [-1.6, -6]), ...both([-1.6, -1.2], [-1.4, 0.4])],
  },
};
