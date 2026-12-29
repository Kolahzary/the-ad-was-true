// An evening as one short line: how many trays, the guests, the rows in the kitchen. A + is somebody who waits for the stool of the one before.
import { DISHES, ROUND, type Dish, type Evening, type Kind } from "./rules.ts";
const LETTER = "stehrwol".split(""),
  ORDER: Dish[] = ["salmon", "tuna", "egg", "shrimp", "roll", "rice", "roe", "eel"],
  KIND: Record<string, Kind> = { P: "plain", W: "polite", C: "child", T: "pair", K: "cat", E: "parrot" };
const dish = (c: string) => ORDER[LETTER.indexOf(c)],
  letter = (d: Dish) => LETTER[ORDER.indexOf(d)];
export const pack = (e: Evening) =>
  `${e.trays} ${e.guests
    .map((g) => {
      const k = Object.keys(KIND).find((x) => KIND[x] === g.kind)!;
      return (g.waits ? "+" : "") + k + (g.want.length ? g.want.map(letter).join("") : g.many);
    })
    .join("")} ${e.rows.map((r) => r.map(letter).join("")).join(".")}`;
export const seats = (n: number) => Array.from({ length: n }, (_, i) => Math.round(((i + 1) * ROUND) / (n + 1)));
export const unpack = (s: string): Evening => {
  const [trays, who, rows] = s.split(" "),
    l = who.match(/\+?[PWCTKE][a-z0-9]+/g)!,
    at = seats(l.filter((w) => w[0] !== "+").length);
  let stool = -1;
  return {
    trays: +trays,
    guests: l.map((q) => {
      const waits = q[0] === "+",
        w = waits ? q.slice(1) : q,
        n = Number(w.slice(1));
      if (!waits) stool++;
      return {
        kind: KIND[w[0]],
        want: n ? [] : [...w.slice(1)].map(dish),
        many: n || 0,
        seat: at[stool],
        ...(waits ? { waits } : {}),
      };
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
