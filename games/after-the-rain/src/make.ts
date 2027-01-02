// After the rain: draws streets by chance. The street of the day comes from here, and the drafts for the others did too.
import {
  answers,
  can,
  fits,
  jokersOf,
  plans,
  thoughts,
  type Clue,
  type Door,
  type Home,
  type Look,
  type Moved,
  type Name,
  type Plan,
  type Say,
  type Street,
  type Thing,
  type Who,
} from "./rules.ts";

export const PEOPLE: Who[] = ["baker", "sailor", "granny", "painter", "gardener", "doctor", "fiddler", "smith"];
export const DOORS: Door[] = ["red", "blue", "green", "yellow"];
export const THINGS: Thing[] = ["cat", "flowers", "lamp", "umbrella"];
/** The same numbers for everybody on the same day. */
export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const shuffled = <T>(l: readonly T[], rnd: () => number): T[] => {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
};
type Kind = Say["k"];
export interface Wish {
  people: number;
  cols: number;
  floors?: 1 | 2;
  /** Doors without anybody behind them. */
  empty?: number;
  colours?: number;
  things?: Thing[];
  /** Words that may come, and those that have to. A "!" in front: the other way round, then "~": with a name washed off, then "?": nobody knows who
   * said it. */
  words: string[];
  must?: string[];
  moved?: "swap" | "round";
  joker?: "known" | "one" | { at: Look };
  /** How many sentences at least and at most. */
  clues: [number, number];
  /** How many of the steps need two sentences or more, and how many sentences the hardest one needs. */
  twos: [number, number];
  deep: [number, number];
}
/** What kind of sentence it is, as in `Wish`. */
export const kindOf = (c: Clue): string => {
  const { by, k, ...rest } = c;
  return `${c.not ? "!" : ""}${Object.values(rest).includes("?") ? "~" : ""}${by === "?" ? "?" : ""}${k}`;
};
/** Everything that can be said with these words. */
const sayings = (s: Street, w: Wish): Clue[] => {
  const l: Clue[] = [],
    looks: Look[] = [...new Set(s.homes.flatMap((h): Look[] => [h.door, ...h.has]))];
  for (const word of w.words) {
    const not = word.startsWith("!"),
      washed = word.includes("~"),
      k = word.replace(/[!~?]/g, "") as Kind;
    for (const by of word.includes("?") ? (["?"] as Name[]) : s.who) {
      const add = (c: Say) => l.push({ by, ...(not ? { not: true as const } : {}), ...c }),
        others: Name[] = washed ? ["?"] : s.who.filter((x) => x !== by);
      if (k === "look" || k === "near") for (const look of looks) add({ k, look });
      else if (k === "theirs") for (const of of others) for (const look of looks) add({ k, of, look });
      else if (k === "next") for (const to of others) add({ k, to });
      else if (k === "between")
        others.forEach((a, i) => {
          for (const b of washed ? s.who.filter((x) => x !== by) : others.slice(i + 1)) add({ k, a, b });
        });
      else if (k === "same") for (const as of others) add({ k, as });
      else if (k === "empty" || k === "end" || k === "up" || k === "down") add({ k });
      else for (const of of others) add({ k, of });
    }
  }
  return l;
};
/** The same words with "last week" in front, where that makes a difference for somebody. */
const aged = (l: Clue[]): Clue[] => l.map((c) => ({ ...c, old: true as const }));
/** One street, or null if the dice fell badly. */
export const draw = (w: Wish, rnd: () => number): Street | null => {
  const n = w.cols * (w.floors ?? 1),
    who = shuffled(PEOPLE, rnd).slice(0, w.people),
    colours = shuffled(DOORS, rnd).slice(0, w.colours ?? 3);
  let doors: Door[];
  do doors = Array.from({ length: n }, () => colours[Math.floor(rnd() * colours.length)]);
  while (n > 2 && new Set(doors).size < Math.min(colours.length, 2));
  const homes: Home[] = doors.map((door) => ({ door, has: [] })),
    spots = homes.map((_, i) => i);
  for (const t of w.things ?? THINGS) {
    const many = 1 + Math.floor(rnd() * Math.max(1, n / 2));
    for (const d of shuffled(spots, rnd).slice(0, many)) homes[d].has.push(t);
  }
  /* more than two things at one home can't be told apart on a phone */
  if (homes.some((h) => h.has.length > 2)) return null;
  const all = plans(w.people, n),
    plan: Plan = all[Math.floor(rnd() * all.length)],
    pair = shuffled(who, rnd).slice(0, 2) as [Who, Who],
    moved: Moved | undefined = w.moved === "swap" ? { swap: pair } : w.moved ? { round: true } : undefined,
    at = typeof w.joker === "object" ? w.joker : undefined,
    liar = w.joker && !at ? who[Math.floor(rnd() * who.length)] : undefined,
    s: Street = {
      id: "",
      cols: w.cols,
      homes,
      who,
      clues: [],
      ...(moved ? { moved } : {}),
      ...(w.joker ? { joker: at ?? (w.joker === "one" ? ("one" as const) : liar!) } : {}),
    };
  let pool = sayings(s, w);
  if (moved) pool = [...pool, ...aged(pool), ...aged(pool)];
  pool = shuffled(
    pool.filter((c) => can(s, plan, c, liar)),
    rnd,
  );
  /* few sentences of the same kind, and nobody talks all the time */
  const took: Clue[] = [],
    kinds = new Map<string, number>(),
    talk = new Map<Name, number>();
  const one = w.joker === "one",
    /* with a joker nobody names, who it is has to come out too */
    ways = (l: Clue[], of = all) => of.reduce((n, p) => n + (one ? jokersOf(s, p, l).length : +fits(s, p, l)), 0);
  let left = all,
    open = ways([]);
  const take = (c: Clue, free = false) => {
    const key = kindOf(c);
    if ((kinds.get(key) ?? 0) >= 2 || (talk.get(c.by) ?? 0) >= 2) return;
    const next = ways([...took, c], left);
    if (!free && next === open) return;
    took.push(c);
    left = left.filter((p) => fits(s, p, took));
    open = next;
    kinds.set(key, (kinds.get(key) ?? 0) + 1);
    talk.set(c.by, (talk.get(c.by) ?? 0) + 1);
  };
  for (const m of w.must ?? []) {
    const c = pool.find((c) => kindOf(c) === m);
    if (!c) return null;
    take(c, true);
  }
  for (const c of pool) {
    if (open === 1) break;
    take(c);
  }
  if (open !== 1) return null;
  /* no sentence too many: the ones of a kind that had to come go last */
  let clues = took;
  for (const c of [...took].reverse()) {
    const less = clues.filter((x) => x !== c);
    if (ways(less) === 1) clues = less;
  }
  s.clues = shuffled(clues, rnd);
  if (clues.length < w.clues[0] || clues.length > w.clues[1]) return null;
  for (const m of w.must ?? []) if (!clues.some((c) => kindOf(c) === m)) return null;
  /* the joker has to be somebody who says something, and nobody else may fit */
  if (liar && !clues.some((c) => c.by === liar)) return null;
  /* a home that makes jokers: it has to matter, and not everybody may joke */
  if (at) {
    const lie = clues.filter((c) => c.by !== "?" && !fits({ ...s, joker: undefined }, plan, [c])).length;
    if (!lie || lie === clues.length || fits({ ...s, joker: undefined }, plan)) return null;
  }
  if (moved && !clues.some((c) => c.old)) return null;
  /* whoever moved has to matter */
  if (moved && answers({ ...s, moved: undefined })[0]?.join() === plan.join()) return null;
  const steps = thoughts(s),
    twos = steps.filter((t) => t.clues.length > 1).length,
    deep = Math.max(...steps.map((t) => t.clues.length));
  if (twos < w.twos[0] || twos > w.twos[1] || deep < w.deep[0] || deep > w.deep[1]) return null;
  return s;
};
