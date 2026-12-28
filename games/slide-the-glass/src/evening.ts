// The long evening: guests keep coming, and it lasts until three glasses are broken or three guests have gone home thirsty.
import { dice } from "./hands.ts";
import type { Bar } from "./rules.ts";
const SEATS: Bar["guests"] = [
  { x: 50, y: 200, side: "t", want: [] },
  { x: 0, y: 140, side: "l", want: [] },
  { x: 100, y: 110, side: "r", want: [] },
];
export const evening = (seed: number): Bar => {
  const r = dice(seed),
    pick = (from: number[]) => from[Math.floor(r() * from.length)],
    glasses: number[] = [];
  /* the later it gets, the bigger the thirst */
  const guests: Bar["guests"] = SEATS.map((s, i) => ({
    ...s,
    want: Array.from({ length: 80 }, (_, n) =>
      n < 1 ? [2, 1, 2][i] : n < 3 ? pick([1, 2, 2, 3]) : n < 7 ? pick([2, 2, 3, 3]) : pick([2, 3, 3, 4]),
    ),
  }));
  /* nobody waits for ever, and late at night even less */
  for (const q of guests) q.wait = q.want.map((k, i) => Math.max(k * 3 + 1, Math.round((5 + k * 6) * 0.94 ** i)));
  while (glasses.length < 900) glasses.push(pick(glasses.length < 14 ? [1, 1, 1, 2] : [1, 1, 2, 2]));
  return {
    id: "evening",
    name: "The long evening",
    shape: [
      [0, 0],
      [0, 200],
      [100, 200],
      [100, 0],
    ],
    open: [1],
    start: { x: 50, y: 14 },
    guests,
    glasses,
    spare: 0,
  };
};
