// Everything that is said about people, tests and what came out.
import type { Told } from "./cases.ts";
import { bits, isTrue, outcome, traitOf, worldsOf, type Say, type State } from "./rules.ts";
import { VILLAGE, type Trait } from "./village.ts";

/** What stands on the card, and what it does. */
export const TESTS: Record<Trait | "walk" | "saw", [string, string]> = {
  hands: ["Water", "It goes into a bowl of water. Flour and soot from somebody's hands come off."],
  size: ["Door mark", "Somebody held on to the door. How high up is the mark?"],
  shoes: ["Prints in the mud", "Somebody walked through the mud. Big shoes or small ones?"],
  smell: ["The dog", "The dog sniffs at it and looks for the same smell."],
  hat: ["Window", "A child at the window saw a shadow run by. Did it wear a hat?"],
  hair: ["A hair on it", "There is a hair on it. Dark, red or white?"],
  voice: ["The parrot", "The parrot heard somebody laugh, and can do it too. High or deep?"],
  home: ["Nan's bench", "Old Nan sits outside all day and saw which way somebody ran home."],
  walk: ["Behind the house", "Tap everybody who has to go behind the house. Then rattle the corn and listen."],
  saw: ["The see-saw", "Tap people: once for the left side, twice for the right side."],
};
export const nameOf = (c: Told, i: number) => VILLAGE[c.who[i]].name;
export const testOf = (c: Told, t: number): [string, string] => {
  const q = c.tests[t];
  if (q.k === "word")
    return [`Did ${nameOf(c, q.of!)} lie?`, `You ask around whether ${nameOf(c, q.of!)} told the truth.`];
  const k = q.k === "trait" ? q.trait! : q.k;
  return c.call?.[k] ?? TESTS[k];
};
/** What else happens. */
export const alsoOf = (c: Told, t: number) => {
  const q = c.tests[t],
    has = (x: Trait) => c.tests.some((o) => o.trait === x);
  if (q.until === 1) return "It rains after your first try. Then the prints are gone.";
  if (q.until) return `After ${q.until} tries the child goes to bed.`;
  if (q.trait === "hands") {
    const l = [has("smell") ? "smell" : "", has("hair") ? "hair" : ""].filter(Boolean);
    if (l.length) return `After that no ${l.join(" and no ")} is left on it.`;
  }
  if (q.trait === "smell") {
    if (has("shoes")) return "He runs all over the prints.";
    if (has("voice")) return "The parrot is afraid of him and flies away.";
  }
  return "";
};
export const NOT_NOW: Record<string, string> = {
  tries: "You have no tries left. Who was it?",
  done: "You have done that. It always shows the same.",
  gone: "Not any more: ",
  late: "Too late: ",
};
export const whyGone = (c: Told, s: State, t: number) => {
  const q = c.tests[t];
  if (q.until === 1) return "the rain has washed the prints away.";
  if (q.until) return "the child has gone to bed.";
  if (q.trait === "smell") return "the water has taken the smell.";
  if (q.trait === "hair") return "the water has taken the hair.";
  if (q.trait === "voice") return "the dog has frightened the parrot.";
  return "the dog has run over the prints.";
};
/** One or two words for the card. */
export const SHORT: Record<string, string> = {
  "hands clean": "clean",
  "hands flour": "flour",
  "hands soot": "soot",
  "size tall": "high up",
  "size short": "low down",
  "shoes big": "big",
  "shoes small": "small",
  "smell fish": "fish",
  "smell cheese": "cheese",
  "smell nothing": "none",
  "hat hat": "a hat",
  "hat no hat": "no hat",
  "hair dark": "dark",
  "hair red": "red",
  "hair white": "white",
  "voice deep": "deep",
  "voice high": "high",
  "home hill": "the hill",
  "home river": "the river",
  "home wood": "the wood",
  "word true": "true",
  "word lie": "a lie",
  "walk here": "honk here",
  "walk there": "honk there",
  "walk both": "both",
  "saw left": "left down",
  "saw right": "right down",
  "saw level": "level",
};
const SEEN: Record<string, string> = {
  "hands clean": "The water stays clear: clean hands.",
  "hands flour": "The water turns white: flour!",
  "hands soot": "The water turns black: soot!",
  "size tall": "High up: somebody tall.",
  "size short": "Low down: somebody short.",
  "shoes big": "Big shoes!",
  "shoes small": "Small shoes!",
  "smell fish": "The dog looks for fish.",
  "smell cheese": "The dog looks for cheese.",
  "smell nothing": "The dog yawns. It smells of nothing.",
  "hat hat": "“With a hat!”",
  "hat no hat": "“Without a hat!”",
  "hair dark": "The hair is dark.",
  "hair red": "The hair is red.",
  "hair white": "The hair is white.",
  "voice deep": "“HO HO HO!” A deep voice.",
  "voice high": "“Hee hee hee!” A high voice.",
  "home hill": "“Up the hill!”",
  "home river": "“Down to the river!”",
  "home wood": "“Into the wood!”",
  "word true": "Everybody says so: it is true.",
  "word lie": "Nobody else says so. That was a lie!",
  "walk here": "It honks here, in front of the house.",
  "walk there": "It honks behind the house.",
  "walk both": "It honks here AND behind the house.",
  "saw left": "The left side goes down.",
  "saw right": "The right side goes down.",
  "saw level": "It stays level.",
};
const keysOf = (c: Told, t: number, out: string) => {
  const q = c.tests[t];
  return out.split("+").map((v) => `${q.k === "trait" ? q.trait : q.k} ${v}`);
};
export const seen = (c: Told, t: number, out: string) => {
  const l = keysOf(c, t, out);
  if (l.length > 1) return `Two things: ${l.map((k) => SHORT[k]).join(" and ")}!`;
  return `${SEEN[l[0]]}${c.pair && c.tests[t].k === "trait" ? " That goes for both of them." : ""}`;
};
export const shortOf = (c: Told, t: number, out: string) =>
  keysOf(c, t, out)
    .map((k) => SHORT[k])
    .join(" + ");
/* ---------- people ---------- */
const LIKE: Record<string, string> = {
  "hands clean": "clean hands",
  "hands flour": "flour on the hands",
  "hands soot": "soot on the hands",
  "size tall": "tall",
  "size short": "short",
  "shoes big": "big shoes",
  "shoes small": "small shoes",
  "smell fish": "a fish in the pocket",
  "smell cheese": "cheese in the pocket",
  "smell nothing": "no smell",
  "hat hat": "a hat",
  "hat no hat": "no hat",
  "hair dark": "dark hair",
  "hair red": "red hair",
  "hair white": "white hair",
  "voice deep": "a deep voice",
  "voice high": "a high voice",
  "home hill": "from the hill",
  "home river": "from the river",
  "home wood": "from the wood",
};
/** Only what matters today. */
export const about = (c: Told, i: number) => {
  const l = new Set<Trait>();
  for (const q of c.tests) if (q.trait) l.add(q.trait);
  for (const s of c.says ?? []) if (s?.like) l.add(s.like[0]);
  const text = [...l]
    .map((t) =>
      c.hidden?.who === c.who[i] && c.hidden.trait === t
        ? "nobody knows which shoes"
        : LIKE[`${t} ${traitOf(c, i, t)}`],
    )
    .join(", ");
  const heavy = c.heavy?.[c.who[i]] ? "weighs as much as two" : "";
  const all = [text, heavy].filter(Boolean).join(", ");
  return all && `${all[0].toUpperCase()}${all.slice(1)}.`;
};
/** What somebody says, in a few words. */
export const says = (c: Told, i: number, s: Say) => {
  if (s.like) {
    const [t, v] = s.like,
      w = LIKE[`${t} ${v}`],
      one = t === "size" ? w : t === "home" ? w : v === "no hat" ? "without a hat" : `with ${w}`;
    return `${s.not ? "Nobody" : "Somebody"} ${one}.`;
  }
  const l = s.who!.map((id) => (id === c.who[i] ? "me" : VILLAGE[id].name));
  return s.not ? `Not ${l.join(" or ")}!` : l.length > 1 ? `${l.join(" or ")}.` : `It was ${l[0]}!`;
};
export const both = (c: Told, m: number) =>
  bits(m)
    .map((i) => nameOf(c, i))
    .join(" and ");
/** Why it can't have been these, "" if it can. */
export const clash = (c: Told, s: State, did: number): string => {
  const all = worldsOf(c),
    n = both(c, did),
    mine = all.filter((w) => w.did === did);
  if (!mine.length) {
    const lie = c.who.map((_, i) => i).filter((i) => !isTrue(c, i, did)),
      i = bits(did)[0];
    if (c.lies === "one")
      return lie.length
        ? `If it was ${n}, more than one of them would have lied: ${lie.map((k) => nameOf(c, k)).join(" and ")}.`
        : `If it was ${n}, nobody would have lied at all.`;
    const other = lie.find((k) => k !== i);
    return other !== undefined
      ? `If it was ${n}, ${nameOf(c, other)} would have lied too. But only one of them does.`
      : `What ${n} says would be true. But whoever did it lies.`;
  }
  for (const l of s.log) {
    if (mine.some((w) => outcome(c, w, l.t, l.a, l.b) === l.out)) continue;
    const q = c.tests[l.t],
      said = shortOf(c, l.t, l.out);
    if (q.k === "trait")
      return `“${testOf(c, l.t)[0]}” showed: ${said}. For ${n} it would have been: ${shortOf(c, l.t, outcome(c, mine[0], l.t))}.`;
    if (q.k === "word") return `You asked about ${nameOf(c, q.of!)}: ${said}. That doesn't fit ${n}.`;
    if (q.k === "walk") return `Think of where it honked, and where ${n} stood.`;
    return `Think of the see-saw, and where ${n} sat.`;
  }
  return "";
};
export const count = (n: number) => (n === 0 ? "No tries" : n === 1 ? "1 try" : `${n} tries`);
