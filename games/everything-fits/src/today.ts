// The home of the day: the same for everybody. What makes a good one was looked for before, so that a phone needs one try.
import { luckOf, make, type Made } from "./make.ts";
import { folk, houses } from "./plans.ts";
import type { Flat, Spot } from "./rules.ts";
import { seeds } from "./seeds.ts";

/** Seven kinds of homes, one for every day of the week. */
export const kinds = ["d2", "e4", "c4", "d3", "e3", "c2", "c3"];
export const tryOne = (kind: number, seed: number): Made | null => {
  const k = kinds[kind],
    p = houses.find((h) => h.id === k[0])!.homes[+k[1] - 1];
  return make({ ...(k[0] === "e" ? p : folk(p)), steps: 40000 }, luckOf(seed), "today");
};
export const todayOf = (day: number): Flat & { keys: Spot[][] } => {
  const n = ((day % seeds.length) + seeds.length) % seeds.length,
    m = tryOne(n % 7, seeds[n])!;
  return { ...m.f, keys: [m.key] };
};
