// What is true across the river, and who says so. One of the four servants always lies, and after Wednesday it is another one.
// The words are in river.ts. No page needed.
import { dice } from "./week.ts";
import type { Room, Servant, State } from "./week.ts";
export const SERVANTS: Servant[] = ["olga", "silas", "wick", "dot"];
/** Everything one has to find out, with all that could be true. */
export const TOPICS = {
  greet: ["king", "boy"],
  gift: ["frog", "kite", "drum"],
  game: ["hard", "let"],
  book: ["pirates", "ghost", "cheese"],
  purse: ["custom", "stolen"],
  ear: ["left", "right"],
  bridge: ["mill", "oak", "chapel"],
  hide: ["boat", "tree", "clock"],
  why: ["speech", "crown"],
  plan: ["ink", "page", "clock"],
} as const;
export type Topic = keyof typeof TOPICS;
export type Truth = { [K in Topic]: (typeof TOPICS)[K][number] };
export interface Abroad {
  /** What is true, and what the liar says instead. */
  is: Truth;
  lie: Truth;
  /** Who lies until Wednesday, and who does it from Thursday on. */
  liar: Servant;
  next: Servant;
  /** What the Baron did not touch, if somebody gets him to talk. */
  slip: Truth["plan"];
}
/** Who talks in which room about what. Nobody is in the study: what lies there is true. */
export const SAYS: Record<string, [Servant | "", Topic]> = {
  "0.nursery": ["olga", "greet"],
  "0.lamps": ["wick", "greet"],
  "0.coach": ["silas", "gift"],
  "0.bakery": ["dot", "gift"],
  "1.nursery": ["olga", "game"],
  "1.bakery": ["dot", "game"],
  "1.coach": ["silas", "book"],
  "1.study": ["", "book"],
  "2.lamps": ["wick", "purse"],
  "2.bakery": ["dot", "purse"],
  "2.coach": ["silas", "greet"],
  "2.study": ["", "purse"],
  "3.nursery": ["olga", "ear"],
  "3.bakery": ["dot", "ear"],
  "3.coach": ["silas", "bridge"],
  "3.study": ["", "bridge"],
  "4.lamps": ["wick", "hide"],
  "4.study": ["", "hide"],
  "4.coach": ["silas", "why"],
  "4.nursery": ["olga", "why"],
  "5.bakery": ["dot", "plan"],
  "5.lamps": ["wick", "plan"],
  "5.nursery": ["olga", "bridge"],
  "5.coach": ["silas", "ear"],
  "6.nursery": ["olga", "plan"],
  "6.coach": ["silas", "plan"],
  "6.bakery": ["dot", "plan"],
};
/** What a choice is about. After the answer everybody knows it, unless it was "mid", the way out. */
export const ABOUT: Record<string, Topic> = {
  greet: "greet",
  gift: "gift",
  game: "game",
  book: "book",
  purse: "purse",
  ear: "ear",
  bridge: "bridge",
  hide: "hide",
  why: "why",
  greet2: "greet",
  plan: "plan",
};
export const drawAbroad = (seed: number): Abroad => {
  const r = dice(seed ^ 0x5eed),
    one = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)],
    is = {} as Record<Topic, string>,
    lie = {} as Record<Topic, string>;
  for (const t of Object.keys(TOPICS) as Topic[]) {
    const all: readonly string[] = TOPICS[t];
    is[t] = one(all);
    lie[t] = one(all.filter((v) => v !== is[t]));
  }
  const liar = one(SERVANTS);
  return {
    is: is as Truth,
    lie: lie as Truth,
    liar,
    next: one(SERVANTS.filter((s) => s !== liar)),
    slip: one(TOPICS.plan.filter((v) => v !== is.plan)),
  };
};
const early = (room: string) => +room[0] < 3;
/** What is heard or seen in a room. */
export const claim = (a: Abroad, room: string): string => {
  const [who, t] = SAYS[room];
  return who && who === (early(room) ? a.liar : a.next) ? a.lie[t] : a.is[t];
};

/* ---------- what somebody can know who only has the notebook ---------- */
const answer = (s: State, id: string) => s.log.find((l) => l.id === id)?.pick;
/** What has come out: seen in the study, or shown by what happened after an answer. */
export const settled = (s: State): Partial<Record<Topic, string>> => {
  const out: Partial<Record<Topic, string>> = {};
  for (const r of s.seen) if (SAYS[r] && !SAYS[r][0]) out[SAYS[r][1]] = s.a!.is[SAYS[r][1]];
  /* what was done about the treaty shows only at the very end */
  for (const l of s.log)
    if (ABOUT[l.id] && l.id !== "plan" && l.pick !== "mid") out[ABOUT[l.id]] = s.a!.is[ABOUT[l.id]];
  return out;
};
/** Who could be the liar as far as anybody has said it: until Wednesday, and after it. */
const said = (s: State): [Servant[], Servant[]] => {
  const a = s.a!,
    named = answer(s, "who"),
    told = answer(s, "tell");
  return [
    named ? [a.liar] : SERVANTS,
    SERVANTS.filter(
      (w) => (!named || w !== a.liar) && (!told || told === "mid" || (told === a.next ? w === told : w !== told)),
    ),
  ];
};
export interface World {
  liar: Servant;
  /** What could be true if this is the liar. */
  could: Record<Topic, string[]>;
}
/** Every liar who fits to all that was heard and seen, for one half of the week. */
export const worlds = (s: State, first: boolean, seen = s.seen): World[] => {
  const known = settled({ ...s, seen }),
    heard = seen.filter((r) => SAYS[r]?.[0] && early(r) === first);
  return said(s)
    [first ? 0 : 1].map((liar) => ({
      liar,
      could: Object.fromEntries(
        (Object.keys(TOPICS) as Topic[]).map((t) => [
          t,
          (TOPICS[t] as readonly string[]).filter(
            (v) =>
              (known[t] === undefined || known[t] === v) &&
              !(t === "plan" && s.flags.includes("slip") && v === s.a!.slip) &&
              heard.every((r) => SAYS[r][1] !== t || (claim(s.a!, r) === v) === (SAYS[r][0] !== liar)),
          ),
        ]),
      ) as Record<Topic, string[]>,
    }))
    .filter((w) => Object.values(w.could).every((v) => v.length));
};
const isEarly = (t: Topic) => ["greet", "gift", "game", "book", "purse"].includes(t);
/** What could be true about one thing, for somebody who thinks it through to the end. */
export const could = (s: State, t: Topic, seen = s.seen): string[] => [
  ...new Set(worlds(s, isEarly(t), seen).flatMap((w) => w.could[t])),
];
/** Whose word can be tested by now, and what came of it. Only what has come out counts, the thinking is left to the player. */
export const proved = (s: State, room: string): boolean | null => {
  const [who, t] = SAYS[room],
    k = settled(s)[t];
  if (!who) return null;
  if (early(room) && answer(s, "who")) return who !== s.a!.liar;
  return k === undefined ? null : claim(s.a!, room) === k;
};
export type FarRoom = Extract<Room, "nursery" | "coach" | "lamps" | "bakery" | "study">;

/* ---------- how it ends ---------- */
export const FAR = { king: 7, aunt: 5, friend: 5, reader: 4 };
export const bridged = (s: State) => ["fooled", "signed"].every((f) => s.flags.includes(f));
export const crownedFar = (s: State) => bridged(s) && s.q >= FAR.king && s.g >= FAR.aunt;
export const finishFar = (s: State) =>
  s.end ||
  (s.q < 0 || s.g < -1
    ? "barrel"
    : s.q >= FAR.friend && s.q >= s.g
      ? "frogs"
      : s.g >= FAR.reader
        ? "teacher"
        : "tuesday");
