// A town in one short word, for the list of days: what a place always is stands here, and only its numbers stand in the word.
import type { Deal, Town } from "./rules.ts";
type Number_ = "t" | "pay" | "coins" | "up" | "lv" | "from" | "till";
/** A sign for every place, what it always is, and which numbers follow. */
const KINDS: [string, Partial<Deal> & { id: string }, Number_[]][] = [
  ["c", { id: "crates", hands: true }, ["t", "coins", "till"]],
  ["d", { id: "dishes", hands: true }, ["t", "coins"]],
  ["s", { id: "school" }, ["t", "pay", "up", "from", "till"]],
  ["l", { id: "library" }, ["t", "up", "till"]],
  ["o", { id: "cobbler", dress: "shoes" }, ["t", "pay", "till"]],
  ["a", { id: "dance", wear: "shoes" }, ["t", "up", "from"]],
  ["t", { id: "tailor", dress: "coat" }, ["t", "pay", "till"]],
  ["i", { id: "dinner", wear: "coat" }, ["t", "up", "from"]],
  ["p", { id: "pigs", hands: true, dirty: true }, ["t", "coins"]],
  ["h", { id: "chimney", hands: true, dirty: true }, ["t", "coins"]],
  ["b", { id: "bath", wash: true }, ["t", "pay"]],
  ["y", { id: "lady", heart: true }, ["t"]],
  ["Y", { id: "lady", take: "bread", heart: true }, ["t"]],
  ["F", { id: "lady", take: "flowers", give: "hat", heart: true }, ["t"]],
  ["g", { id: "bench", heart: true }, ["t", "till"]],
  ["k", { id: "kitten", heart: true, dirty: true }, ["t"]],
  ["L", { id: "post", give: "letter" }, ["t"]],
  ["S", { id: "sailor", take: "letter" }, ["t", "coins", "up"]],
  ["B", { id: "baker", give: "bread" }, ["t", "pay"]],
  ["f", { id: "florist", give: "flowers" }, ["t"]],
  ["n", { id: "singer", take: "flowers", give: "drum" }, ["t"]],
  ["m", { id: "magician", take: "hat", give: "drum" }, ["t"]],
  ["D", { id: "band", take: "drum" }, ["t", "up"]],
  ["w", { id: "newspaper" }, ["t", "coins", "till"]],
  ["e", { id: "chess" }, ["t", "up", "lv"]],
  ["M", { id: "cart", friend: true }, ["t"]],
  ["P", { id: "piano", two: true }, ["t", "coins"]],
  ["T", { id: "top" }, ["t", "lv"]],
  ["C", { id: "top", wear: "coat" }, ["t", "lv"]],
];
export const STAIRS: [number, number][] = [
  [0, 5],
  [1, 4],
  [3, 8],
  [4, 7],
];
const sign = (n: number) => n.toString(36),
  value = (c: string) => parseInt(c, 36);
const kindOf = (d: Deal) =>
  KINDS.find(([, k]) => k.id === d.id && k.take === d.take && k.wear === d.wear && k.dirty === d.dirty)!;
/** Stairs, the last hour, coins, and whoever else has plans; then the nine places. */
export const pack = (w: Town) =>
  `${sign(STAIRS.reduce((n, [a], i) => n + (w.stairs.some(([x]) => x === a) ? 1 << i : 0), 0))}${sign(w.dusk)}${sign(w.coins)}${
    w.rival ? [w.rival.at, ...w.rival.wants].join("") : ""
  } ${w.deals
    .map((d) => {
      if (!d) return "-";
      const [c, , numbers] = kindOf(d);
      return c + numbers.map((k) => sign(d[k] ?? 0)).join("");
    })
    .join("")}`;
export const unpack = (word: string): Town => {
  const [head, places] = word.split(" "),
    [stairs, dusk, coins, at, ...wants] = [...head].map(value),
    deals: (Deal | null)[] = [];
  for (let i = 0; i < places.length;) {
    const kind = KINDS.find(([c]) => c === places[i]);
    i++;
    if (!kind) {
      deals.push(null);
      continue;
    }
    const d: Deal = { t: 0, ...kind[1] };
    for (const k of kind[2]) {
      const n = value(places[i++]);
      if (n || k === "t") d[k] = n;
    }
    deals.push(d);
  }
  return {
    stairs: STAIRS.filter((_, i) => stairs & (1 << i)),
    start: 0,
    dawn: 6,
    dusk,
    coins,
    ...(at === undefined ? {} : { rival: { at, wants } }),
    deals,
  };
};
