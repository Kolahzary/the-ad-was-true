// The thing of the day: the same for everybody.
import type { Thing } from "./things.ts";
import { DAILY } from "./things.ts";
import { random } from "./shards.ts";
import { luck } from "./luck.ts";

const DISH: [Thing["job"] & { kind: "dish" }, string][] = (
  [
    ["plate", "sea", "The blue plate"],
    ["cup", "berries", "The breakfast cup"],
    ["tile", "cat", "The cat on the wall"],
    ["jug", "lemons", "The lemon jug"],
    ["plate", "map", "The old map"],
    ["egg", "bands", "The painted egg"],
    ["tile", "lake", "The view of the lake"],
    ["plate", "night", "The moon plate"],
    ["tile", "sun", "The garden sun"],
    ["cup", "checks", "The picnic cup"],
  ] as const
).map(([shape, paint, name]) => [{ kind: "dish", shape, paint, n: 7, turns: true }, name]);
const GLASS = ["The skylight", "The garden door", "The bathroom window", "The lamp by the stairs"];
const ENGINE = [
  ["mill", "The mill on the roof"],
  ["fan", "The hat with the fan"],
  ["clock", "The kitchen clock"],
  ["boat", "The bath boat"],
  ["coffee", "The pepper mill"],
  ["train", "The birthday train"],
  ["lamp", "The night light"],
  ["robot", "The helper"],
] as const;
/** What is in the box of a day, without looking whether it can be made. */
export const plan = (day: number, seed: number): Thing => {
  const r = random(day * 31 + 7),
    who = DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length],
    kind = ((day % 3) + 3) % 3;
  if (!kind) {
    const [job, name] = DISH[Math.floor(r() * DISH.length)],
      other = DISH[Math.floor(r() * DISH.length)][0];
    return {
      id: "today",
      name,
      ...who,
      seed,
      job: {
        ...job,
        n: 6 + Math.floor(r() * 3),
        ...(r() < 0.4 && other.paint !== job.paint ? { spare: { shape: other.shape, paint: other.paint } } : {}),
      },
    };
  }
  if (kind === 1) {
    const big = r() < 0.5;
    return {
      id: "today",
      name: GLASS[Math.floor(r() * GLASS.length)],
      ...who,
      seed,
      job: {
        kind: "glass",
        w: 4,
        h: big ? 5 : 4,
        panes: big ? 6 : 5,
        colours: 3,
        mixed: big ? 6 : 4,
        turns: true,
        spare: r() < 0.4,
      },
    };
  }
  const [what, name] = ENGINE[Math.floor(r() * ENGINE.length)],
    long = r() < 0.5;
  return {
    id: "today",
    name,
    ...who,
    seed,
    job: { kind: "engine", what, w: 4.5, h: 4.9, chain: long ? 6 : 5, loose: long ? 5 : 4, empty: 2, spare: r() < 0.5 },
  };
};
export const todayOf = (day: number) => {
  const n = ((day % luck.length) + luck.length) % luck.length;
  return plan(n, luck[n]);
};
