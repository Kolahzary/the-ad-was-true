// Walls a person would find, level by level. Only the test and the tools beside it use them.
import { HALF, type Point } from "./crowd.ts";
import { both, funnel, line } from "./players.ts";
const usual = {
  "funnel 3 m": funnel(3),
  short: both([-7.2, -8], [-1.4, -2.2], [-1.4, 0]),
  "one long": [line([-9.5, -12.5], [3.2, -2], [3.2, 0])],
};
/** One wall from the hedge at the height `top` to the place where the way through begins. */
const right = (top: number, ...p: Point[]) => line([HALF(top) + 0.8, top], ...p),
  left = (top: number, ...p: Point[]) => line([-HALF(top) - 0.8, top], ...p);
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
  warm: {
    low: [right(-5.5, [-3.2, -3.8])],
    slope: [right(-8, [-3.2, -3.6])],
    hook: [right(-6, [-3, -4.6], [-3, -2.6])],
  },
  corner: { flat: [left(-10, [4.4, -9.2])], slope: [left(-12, [4.4, -9])], under: [left(-8.6, [4.4, -8.2])] },
  shieldfire: {
    slope: [right(-9, [-3.6, -6])],
    flat: [right(-7, [-3.6, -6])],
    hook: [right(-8, [-3.4, -7], [-3.4, -4.8])],
  },
  bend: {
    "on from the rocks": [line([-2.4, -4.8], [3, -3]), right(-6, [5.2, -4])],
    "only the lower one": [line([-2.4, -4.8], [3, -2.8])],
  },
  lane: {
    "along the hedge": [right(-10, [-4, -8.5], [-3.3, -3])],
    "half of it": [right(-11, [-4.2, -9.5], [-3.7, -6])],
    low: [right(-5, [-3.4, -3])],
  },
  burnt: { "the upper one": [right(-10.4, [-4, -9])], "the lower one": [left(-4.4, [3.4, -3])] },
  socks: {
    round: [left(-10.6, [-2.2, -10.4], [-0.9, -8.6], [-1.3, -5.2]), right(-4, [-3.2, -2.4])],
    tight: [left(-10.2, [-3, -10.2], [-1, -8.8]), right(-4, [-3.2, -2.4])],
    roof: [left(-10.2, [-0.8, -9.4]), right(-4, [-3.2, -2.4])],
  },
  duck: {
    roof: [line([-3.2, -8.4], [0, -11.2], [3.2, -8.4]), ...both([-6.4, -3.6], [-1.2, -2.6])],
    "to the left": [right(-10, [-2.8, -9.8], [-2.9, -7]), left(-4, [-1.1, -2.4]), right(-4, [1.1, -2.4])],
  },
  dry: {
    flat: [right(-10.6, [-4, -9.4])],
    slope: [right(-12, [-4, -9.2])],
    hook: [right(-10.6, [-3.8, -10.2], [-3.8, -8.2])],
  },
  between: {
    slope: [left(-9.6, [-2.2, -8.4]), right(-9.6, [2.2, -8.4])],
    flat: [left(-9, [-1.5, -8.6]), right(-9, [1.5, -8.6])],
    long: [left(-10, [-2, -7.6], [-1.6, -5]), right(-10, [2, -7.6], [1.6, -5])],
  },
  ess: {
    ess: [right(-10.6, [-3.8, -9.2]), left(-4.4, [3.2, -3])],
    hook: [right(-10.6, [-3.8, -9.6], [-3.8, -7.6]), left(-5, [3.1, -3.2])],
  },
  both: {
    ess: [right(-11, [-4.2, -10]), left(-4.4, [2.6, -2.8])],
    steeper: [right(-12, [-4.2, -9.6]), left(-5.4, [2.6, -2.8])],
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
  burnt: { "to the other one": [left(-4.4, [3.4, -3]), right(-10.4, [-4, -9])] },
};
