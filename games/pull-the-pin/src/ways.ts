// The orders of pulls that get him there. No page needed, so the test uses it too.
import type { PinLevel } from "../../../vendor/actual-gameplay/sim/pinpull";

/** Most levels can be won in one order only, the stored one. These have more, found by trying all of them. */
const MORE: Record<string, string[][]> = {
  "two-birds": [["p1", "p3", "p2"]],
  "the-works": [["p2", "a1", "p4", "p3"]],
  tub: [["p1", "p2"]],
  "open-shut": [["p1", "p3", "p2"]],
  shield: [["p3", "p2", "p4", "p1"]],
  pillar: [
    ["p4", "p2"],
    ["p2", "p3", "p4"],
  ],
  "too-much": [
    ["p1", "p4", "p2"],
    ["p4", "p1", "p2"],
  ],
  "rock-over": [
    ["p1", "p2", "p4"],
    ["p1", "p4", "p2"],
  ],
  "plate-stays": [["p4", "p1"]],
  "put-out": [["p2", "p3", "p1"]],
  "which-way": [["p1", "p3"]],
  price: [["p2", "p1", "p3"]],
  "burn-out": [["p2", "p3", "p1"]],
  "two-jobs": [["p2", "p3", "p1"]],
  weight: [
    ["p1", "p2", "p3", "p4"],
    ["p1", "p3", "p2", "p4"],
  ],
  rope: [["w", "c", "a"]],
  tower: [
    ["p2", "p3", "p1", "p4"],
    ["p3", "p2", "p1", "p4"],
    ["p3", "p2", "p4", "p1"],
    ["p3", "p4", "p2", "p1"],
  ],
};
export const waysOf = (level: PinLevel): string[][] => [level.solution ?? [], ...(MORE[level.id] ?? [])];

/** The first order that begins with these pulls. None: he can't get there any more. */
export const wayFrom = (level: PinLevel, pulled: string[]) => {
  /* pins of one colour go together, whichever of them was tapped */
  const tied = (id: string) => level.pins.find((p) => p.id === id)?.group ?? id;
  return waysOf(level).find((way) => pulled.every((id, i) => way[i] && tied(id) === tied(way[i])));
};
