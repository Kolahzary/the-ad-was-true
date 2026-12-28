// An evening as one short line: how many trays, the guests, the rows in the kitchen.
import { DISHES, ROUND, type Dish, type Evening, type Kind } from "./rules.ts";
const LETTER = "stehrwol".split(""),
  ORDER: Dish[] = ["salmon", "tuna", "egg", "shrimp", "roll", "rice", "roe", "eel"],
  KIND: Record<string, Kind> = { P: "plain", W: "polite", C: "child", T: "pair", K: "cat" };
const dish = (c: string) => ORDER[LETTER.indexOf(c)],
  letter = (d: Dish) => LETTER[ORDER.indexOf(d)];
export const pack = (e: Evening) =>
  `${e.trays} ${e.guests
    .map((g) => {
      const k = Object.keys(KIND).find((x) => KIND[x] === g.kind)!;
      return k + (g.want.length ? g.want.map(letter).join("") : g.many);
    })
    .join("")} ${e.rows.map((r) => r.map(letter).join("")).join(".")}`;
export const seats = (n: number) => Array.from({ length: n }, (_, i) => Math.round(((i + 1) * ROUND) / (n + 1)));
export const unpack = (s: string): Evening => {
  const [trays, who, rows] = s.split(" "),
    l = who.match(/[PWCTK][a-z0-9]+/g)!,
    at = seats(l.length);
  return {
    trays: +trays,
    guests: l.map((w, i) => {
      const n = Number(w.slice(1));
      return { kind: KIND[w[0]], want: n ? [] : [...w.slice(1)].map(dish), many: n || 0, seat: at[i] };
    }),
    rows: rows.split(".").map((r) => [...r].map(dish)),
  };
};
/** The same evening with other dishes, when nobody takes a dish for its colour or because it is a fish. */
export const swap = (e: Evening, by: number): Evening => {
  if (e.guests.some((g) => g.kind === "child" || g.kind === "cat")) return e;
  const f = (d: Dish) => DISHES[(DISHES.indexOf(d) + by) % DISHES.length];
  return { ...e, guests: e.guests.map((g) => ({ ...g, want: g.want.map(f) })), rows: e.rows.map((r) => r.map(f)) };
};
