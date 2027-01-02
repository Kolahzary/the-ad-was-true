// Everything that is said about people, tests and what came out. Always whole sentences, and one of its own where it is about "you": in
// other languages more changes then than one word.
import { t } from "../../../shared/texts.ts";
import type { Told } from "./cases.ts";
import {
  bits,
  isTrue,
  outcome,
  part,
  spoils,
  traitOf,
  unlinked,
  worldsOf,
  type Link,
  type Say,
  type State,
} from "./rules.ts";
import { VILLAGE, type Trait } from "./village.ts";

/** What stands on the card, and what it does. */
export const TESTS: Record<Trait | "walk" | "saw", [string, string]> = {
  hands: [t("Water"), t("It goes into a bowl of water. Flour and soot from somebody's hands come off.")],
  size: [t("Door mark"), t("Somebody held on to the door. How high up is the mark?")],
  shoes: [t("Prints in the mud"), t("Somebody walked through the mud. Big shoes or small ones?")],
  smell: [t("The dog"), t("The dog sniffs at it and looks for the same smell.")],
  hat: [t("Window"), t("A child at the window saw a shadow run by. Did it wear a hat?")],
  hair: [t("A hair on it"), t("There is a hair on it. Dark, red or white?")],
  voice: [t("The parrot"), t("The parrot heard somebody laugh, and can do it too. High or deep?")],
  home: [t("Nan's bench"), t("Old Nan sits outside all day and saw which way somebody ran home.")],
  walk: [t("Behind the house"), t("Tap everybody who has to go behind the house. Then rattle the corn and listen.")],
  saw: [t("The see-saw"), t("Tap people: once for the left side, twice for the right side.")],
};
/** From hand to hand: what is found where it was hidden comes from the second one. */
const THERE: Partial<Record<Trait, [string, string]>> = {
  size: [t("Barn door"), t("Somebody held on to the barn door. How high up is the mark?")],
  shoes: [t("Prints in the hay"), t("Somebody walked through the hay. Big shoes or small ones?")],
  hat: [t("The owl"), t("The owl in the barn saw somebody come in. With a hat?")],
  home: [t("Nan's sister"), t("She sits near the barn and saw which way somebody ran home.")],
  smell: [t("The dog"), t("The dog sniffs in the barn and looks for the same smell.")],
};
const HERE: Partial<Record<Trait, [string, string]>> = {
  hair: [t("Hair at the door"), t("There is a hair at the door. Dark, red or white?")],
  smell: [t("Dog at the door"), t("The dog sniffs at the door and looks for the same smell.")],
};
/** What the two have both, or what is different about them: on the card, and in a sentence. */
const LINKS: Partial<Record<string, [string, string]>> = {
  "home true": [t("Same home"), t("The two live in the same place.")],
  "shoes true": [t("Same shoes"), t("The two wear the same kind of shoes.")],
  "shoes false": [t("Different shoes"), t("One of the two has big shoes, the other small ones.")],
  "hat true": [t("Both or no hat"), t("The two both wear a hat, or neither does.")],
  "hat false": [t("Only one hat"), t("One of the two wears a hat, the other doesn't.")],
  "hair true": [t("Same hair"), t("The two have hair of the same colour.")],
  "size true": [t("Same height"), t("The two are both tall, or both short.")],
  "size false": [t("Tall and short"), t("One of the two is tall, the other is short.")],
  "voice true": [t("Same voice"), t("The two both have a deep voice, or both a high one.")],
  "voice false": [t("Different voices"), t("One of the two has a deep voice, the other a high one.")],
};
export const linkOf = (l: Link) => LINKS[`${l.trait} ${l.same}`]!;
export const nameOf = (c: Told, i: number) => VILLAGE[c.who[i]].name;
/* names one after the other, as many as there are */
const and = (l: string[]) => l.reduce((a, b) => t("{a} and {b}", { a, b }));
export const or = (l: string[]) => l.reduce((a, b) => t("{a} or {b}", { a, b }));
const list = (l: string[]) => l.reduce((a, b) => t("{a}, {b}", { a, b }));
export const testOf = (c: Told, nr: number): [string, string] => {
  const q = c.tests[nr];
  if (q.k === "word") {
    const name = nameOf(c, q.of!);
    return [t("Did {name} lie?", { name }), t("You ask around whether {name} told the truth.", { name })];
  }
  const k = q.k === "trait" ? q.trait! : q.k;
  return c.call?.[k] ?? (q.on && q.trait && (q.on === 2 ? THERE : HERE)[q.trait]) ?? TESTS[k];
};
/** From hand to hand: whom of the two it is about. */
export const aboutWhom = (c: Told, nr: number) => {
  if (!c.hand || c.tests[nr].k === "word") return "";
  if (c.tests[nr].on === 1) return t("This is about who took it.");
  return {
    hid: t("This is about who hid it."),
    ate: t("This is about who ate it."),
    has: t("This is about who has it."),
  }[c.hand.second];
};
/** What the button asks, as long as one of the two is missing. */
export const askWho = (c: Told, second: boolean) =>
  second ? { hid: t("Who hid it?"), ate: t("Who ate it?"), has: t("Who has it?") }[c.hand!.second] : t("Who took it?");
/** What else happens. */
export const alsoOf = (c: Told, nr: number) => {
  const q = c.tests[nr],
    has = (x: Trait) => c.tests.some((o) => o.trait === x && spoils(q, o));
  if (q.until === 1) return t("It rains after your first try. Then the prints are gone.");
  if (q.until) return t("After {n} tries the child goes to bed.", { n: q.until });
  if (q.trait === "hands") {
    if (has("smell") && has("hair")) return t("After that no smell and no hair is left on it.");
    if (has("smell")) return t("After that no smell is left on it.");
    if (has("hair")) return t("After that no hair is left on it.");
  }
  if (q.trait === "smell") {
    if (has("voice")) return t("The parrot is afraid of him and flies away.");
  }
  return "";
};
/** Why a test can't be done any more. */
export const whyGone = (c: Told, nr: number) => {
  const q = c.tests[nr];
  if (q.until === 1) return t("Too late: the rain has washed the prints away.");
  if (q.until) return t("Too late: the child has gone to bed.");
  if (q.trait === "smell") return t("Not any more: the water has taken the smell.");
  if (q.trait === "hair") return t("Not any more: the water has taken the hair.");
  if (q.trait === "voice") return t("Not any more: the dog has frightened the parrot.");
  return "";
};
/** One or two words for the card. */
export const SHORT: Record<string, string> = {
  "hands clean": t("clean"),
  "hands flour": t("flour"),
  "hands soot": t("soot"),
  "size tall": t("high up"),
  "size short": t("low down"),
  "shoes big": t("big"),
  "shoes small": t("small"),
  "smell fish": t("fish"),
  "smell cheese": t("cheese"),
  "smell nothing": t("none"),
  "hat hat": t("a hat"),
  "hat no hat": t("no hat"),
  "hair dark": t("dark"),
  /* not only "red": hair of this colour has a word of its own in Turkish */
  "hair red": t("red hair"),
  "hair white": t("white"),
  "voice deep": t("deep"),
  "voice high": t("high"),
  "home hill": t("the hill"),
  "home river": t("the river"),
  "home wood": t("the wood"),
  "word true": t("true"),
  "word lie": t("a lie"),
  "walk here": t("honk here"),
  "walk there": t("honk there"),
  "walk both": t("both"),
  "saw left": t("left down"),
  "saw right": t("right down"),
  "saw level": t("level"),
};
const SEEN: Record<string, string> = {
  "hands clean": t("The water stays clear: clean hands."),
  "hands flour": t("The water turns white: flour!"),
  "hands soot": t("The water turns black: soot!"),
  "size tall": t("High up: somebody tall."),
  "size short": t("Low down: somebody short."),
  "shoes big": t("Big shoes!"),
  "shoes small": t("Small shoes!"),
  "smell fish": t("The dog looks for fish."),
  "smell cheese": t("The dog looks for cheese."),
  "smell nothing": t("The dog yawns. It smells of nothing."),
  "hat hat": t("“With a hat!”"),
  "hat no hat": t("“Without a hat!”"),
  "hair dark": t("The hair is dark."),
  "hair red": t("The hair is red."),
  "hair white": t("The hair is white."),
  "voice deep": t("“HO HO HO!” A deep voice."),
  "voice high": t("“Hee hee hee!” A high voice."),
  "home hill": t("“Up the hill!”"),
  "home river": t("“Down to the river!”"),
  "home wood": t("“Into the wood!”"),
  "word true": t("Everybody says so: it is true."),
  "word lie": t("Nobody else says so. That was a lie!"),
  "walk here": t("It honks here, in front of the house."),
  "walk there": t("It honks behind the house."),
  "walk both": t("It honks here AND behind the house."),
  "saw left": t("The left side goes down."),
  "saw right": t("The right side goes down."),
  "saw level": t("It stays level."),
};
const keysOf = (c: Told, nr: number, out: string) => {
  const q = c.tests[nr];
  return out.split("+").map((v) => `${q.k === "trait" ? q.trait : q.k} ${v}`);
};
export const seen = (c: Told, nr: number, out: string) => {
  const [x, y] = keysOf(c, nr, out);
  if (y) return t("Two things: {a} and {b}!", { a: SHORT[x], b: SHORT[y] });
  return `${SEEN[x]}${c.pair && c.tests[nr].k === "trait" ? ` ${t("That goes for both of them.")}` : ""}`;
};
export const shortOf = (c: Told, nr: number, out: string) =>
  keysOf(c, nr, out)
    .map((k) => SHORT[k])
    .join(" + ");
/* ---------- people ---------- */
const LIKE: Record<string, string> = {
  "hands clean": t("clean hands"),
  "hands flour": t("flour on the hands"),
  "hands soot": t("soot on the hands"),
  "size tall": t("tall"),
  "size short": t("short"),
  "shoes big": t("big shoes"),
  "shoes small": t("small shoes"),
  "smell fish": t("a fish in the pocket"),
  "smell cheese": t("cheese in the pocket"),
  "smell nothing": t("no smell"),
  "hat hat": t("a hat"),
  "hat no hat": t("no hat"),
  "hair dark": t("dark hair"),
  "hair red": t("red hair"),
  "hair white": t("white hair"),
  "voice deep": t("a deep voice"),
  "voice high": t("a high voice"),
  "home hill": t("from the hill"),
  "home river": t("from the river"),
  "home wood": t("from the wood"),
};
/** Only what matters today. */
export const about = (c: Told, i: number) => {
  const l = new Set<Trait>();
  for (const q of c.tests) if (q.trait) l.add(q.trait);
  for (const s of c.says ?? []) if (s?.like) l.add(s.like[0]);
  for (const k of c.hand?.links ?? []) l.add(k.trait);
  const all = [...l].map((x) =>
    c.hidden?.who === c.who[i] && c.hidden.trait === x
      ? t("nobody knows which shoes")
      : LIKE[`${x} ${traitOf(c, i, x)}`],
  );
  if (c.heavy?.[c.who[i]]) all.push(t("weighs as much as two"));
  return all.length ? `${cap(list(all))}.` : "";
};
/** What they say about somebody they don't name. "not" in front: nobody like this. */
const LIKES: Record<string, string> = {
  "home wood": t("Somebody from the wood."),
  "size short": t("Somebody short."),
  "shoes small": t("Somebody with small shoes."),
  "hat hat": t("Somebody with a hat."),
  "hat no hat": t("Somebody without a hat."),
  "not home hill": t("Nobody from the hill."),
  "not home river": t("Nobody from the river."),
  "not home wood": t("Nobody from the wood."),
  "not size tall": t("Nobody tall."),
  "not size short": t("Nobody short."),
  "not shoes big": t("Nobody with big shoes."),
  "not hands clean": t("Nobody with clean hands."),
  "not hands flour": t("Nobody with flour on the hands."),
  "not hands soot": t("Nobody with soot on the hands."),
  "not hair dark": t("Nobody with dark hair."),
  "not hair red": t("Nobody with red hair."),
};
/** The same from hand to hand. */
const LIKES_BY: Record<string, string> = {
  "took size tall": t("Somebody tall took it."),
  "took size short": t("Somebody short took it."),
  "took shoes small": t("Somebody with small shoes took it."),
  "took hat hat": t("Somebody with a hat took it."),
  "took hat no hat": t("Somebody without a hat took it."),
  "took hair dark": t("Somebody with dark hair took it."),
  "took hands soot": t("Somebody with soot took it."),
  "hid size tall": t("Somebody tall hid it."),
  "hid hands clean": t("Somebody with clean hands hid it."),
  "not hid shoes big": t("Nobody with big shoes hid it."),
  "not hid hands soot": t("Nobody with soot hid it."),
  "not hid home wood": t("Nobody from the wood hid it."),
  "ate size short": t("Somebody short ate it."),
  "not ate hair dark": t("Nobody with dark hair ate it."),
};
/** What somebody says, in a few words. Only what is really said in a case stands here: the test finds what is missing for a new one. */
export const says = (c: Told, i: number, s: Say): string => {
  const verb = c.hand && s.on ? (s.on === 1 ? "took" : c.hand.second) : "",
    no = s.not ? "not " : "";
  if (s.like) return verb ? LIKES_BY[`${no}${verb} ${s.like.join(" ")}`] : LIKES[`${no}${s.like.join(" ")}`];
  const me = s.who!.includes(c.who[i]),
    name = or(s.who!.map((id) => VILLAGE[id].name)),
    said: Record<string, string> = {
      took: t("{name} took it.", { name }),
      hid: t("{name} hid it.", { name }),
      "not took": t("{name} didn't take it!", { name }),
      "not took me": t("I didn't take it!"),
      "not hid me": t("I didn't hide it!"),
      "not me": t("Not me!"),
      "not ": t("Not {name}!", { name }),
      "": s.who!.length > 1 ? `${name}.` : t("It was {name}!", { name }),
    };
  return said[`${no}${verb}${me ? (verb ? " me" : "me") : ""}`];
};
export const both = (c: Told, m: number) => and(bits(m).map((i) => nameOf(c, i)));
/** From hand to hand: the first one and the second. */
export const two = (c: Told, did: number) =>
  ([1, 2] as const).map((on) => {
    const i = bits(part(did, on))[0];
    return c.who[i] === "you" ? t("you") : nameOf(c, i);
  });
export const cap = (x: string) => {
  /* an i in Turkish has its own capital */
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang || "en";
  return x.charAt(0).toLocaleUpperCase(lang) + x.slice(1);
};
const isYou = (c: Told, m: number) => c.who[bits(m)[0]] === "you";
/** From hand to hand: which sentence it is. "You" are only in cases where something was hidden. */
const kind = (c: Told, did: number) =>
  isYou(c, part(did, 1)) ? "youTook" : isYou(c, part(did, 2)) ? "youHid" : c.hand!.second;
/** Who it was, for a list. */
export const named = (c: Told, m: number) => {
  if (!c.hand) return isYou(c, m) ? t("you") : both(c, m);
  const [a, b] = two(c, m);
  return t("{a} → {b}", { a, b });
};
/** The verdict. */
export const itWas = (c: Told, m: number) => {
  if (c.hand) {
    const [a, b] = two(c, m);
    return {
      hid: t("{a} took it, and {b} hid it!", { a, b }),
      ate: t("{a} took it, and {b} ate it!", { a, b }),
      has: t("{a} took it, and {b} has it!", { a, b }),
      youHid: t("{a} took it, and you hid it!", { a }),
    }[kind(c, m) as "hid"];
  }
  if (isYou(c, m)) return t("It was you!");
  return t(c.say ?? "It was {name}!", { name: both(c, m) });
};
/** What came of it. */
export const told = (c: Told, did: number) => {
  if (!c.hand) return isYou(c, did) ? t(c.you!) : t(c.after, { name: both(c, did) });
  const [name, other] = two(c, did);
  return kind(c, did) === "youHid" ? t(c.you!, { name }) : t(c.after, { name, other });
};
const clashHand = (c: Told, s: State, did: number): string => {
  const all = worldsOf(c),
    mine = all.filter((w) => w.did === did),
    names = two(c, did),
    [a, b] = names,
    how = kind(c, did),
    unfit = {
      youTook: t("That doesn't fit you and {b}.", { b }),
      youHid: t("That doesn't fit {a} and you.", { a }),
      "": t("That doesn't fit {a} and {b}.", { a, b }),
    }[how === "youTook" || how === "youHid" ? how : ""];
  if (!mine.length) {
    const l = (c.hidden?.may ?? [undefined]).map((hid) => unlinked(c, { did, hid, lie: 0 }));
    if (l.every(Boolean)) return `${linkOf(l[0]!)[1]} ${unfit}`;
    const lie = c.who.map((_, i) => i).filter((i) => !isTrue(c, i, did));
    if (c.lies === "one")
      return t("If {a} took it, and {b} hid it, more than one would have lied: {names}.", {
        a,
        b,
        names: and(lie.map((k) => nameOf(c, k))),
      });
    const must = bits(c.lies === "first" ? part(did, 1) : c.lies === "second" ? part(did, 2) : part(did)),
      extra = lie.find((k) => !must.includes(k));
    if (extra !== undefined) {
      const name = nameOf(c, extra);
      return (
        {
          hid: t("If {a} took it, and {b} hid it, {name} would have lied too. But the others tell the truth.", {
            a,
            b,
            name,
          }),
          ate: t("If {a} took it, and {b} ate it, {name} would have lied too. But the others tell the truth.", {
            a,
            b,
            name,
          }),
          youTook: t("If you took it, and {b} hid it, {name} would have lied too. But the others tell the truth.", {
            b,
            name,
          }),
          youHid: t("If {a} took it, and you hid it, {name} would have lied too. But the others tell the truth.", {
            a,
            name,
          }),
        } as Record<string, string>
      )[how];
    }
    /* only in the cases where it is hidden, and not by you: the test finds out if a new case needs more */
    const name = nameOf(c, must.find((k) => !lie.includes(k) && c.says![k]) ?? must[0]);
    return how === "hid"
      ? t("If {a} took it, and {b} hid it, what {name} says would be true. But that has to be a lie.", { a, b, name })
      : "";
  }
  /* one after the other, and together where a hidden thing matters */
  let left = mine;
  for (const l of s.log) {
    const now = left.filter((w) => outcome(c, w, l.t, l.a, l.b) === l.out);
    if (now.length) {
      left = now;
      continue;
    }
    const q = c.tests[l.t],
      said = shortOf(c, l.t, l.out),
      name = names[(q.on ?? 2) - 1];
    if (q.k === "trait") {
      const v = { test: testOf(c, l.t)[0], said, name, other: shortOf(c, l.t, outcome(c, left[0], l.t)) },
        you = how === (q.on === 1 ? "youTook" : "youHid");
      return (
        {
          took: t("“{test}” showed: {said}. If {name} took it, it would have been: {other}.", v),
          hid: t("“{test}” showed: {said}. If {name} hid it, it would have been: {other}.", v),
          ate: t("“{test}” showed: {said}. If {name} ate it, it would have been: {other}.", v),
          youHid: t("“{test}” showed: {said}. If you hid it, it would have been: {other}.", v),
        } as Record<string, string>
      )[you ? how : q.on === 1 ? "took" : c.hand!.second];
    }
    if (q.k === "word") return `${t("You asked about {name}: {said}.", { name: nameOf(c, q.of!), said })} ${unfit}`;
    if (q.k === "walk") return t("Think of where it honked, and where {name} stood.", { name });
    return t("Think of the see-saw, and where {name} sat.", { name });
  }
  return "";
};
/** Why it can't have been these, "" if it can. */
export const clash = (c: Told, s: State, did: number): string => {
  if (c.hand) return clashHand(c, s, did);
  const all = worldsOf(c),
    name = both(c, did),
    mine = all.filter((w) => w.did === did);
  if (!mine.length) {
    const lie = c.who.map((_, i) => i).filter((i) => !isTrue(c, i, did)),
      i = bits(did)[0];
    if (c.lies === "one")
      return t("If it was {name}, more than one of them would have lied: {names}.", {
        name,
        names: and(lie.map((k) => nameOf(c, k))),
      });
    const other = lie.find((k) => k !== i);
    return other === undefined
      ? ""
      : t("If it was {name}, {other} would have lied too. But only one of them does.", {
          name,
          other: nameOf(c, other),
        });
  }
  for (const l of s.log) {
    if (mine.some((w) => outcome(c, w, l.t, l.a, l.b) === l.out)) continue;
    const q = c.tests[l.t],
      said = shortOf(c, l.t, l.out);
    if (q.k === "trait") {
      const v = { test: testOf(c, l.t)[0], said, name, other: shortOf(c, l.t, outcome(c, mine[0], l.t)) };
      return isYou(c, did)
        ? t("“{test}” showed: {said}. For You it would have been: {other}.", v)
        : t("“{test}” showed: {said}. For {name} it would have been: {other}.", v);
    }
    if (q.k === "word")
      return `${t("You asked about {name}: {said}.", { name: nameOf(c, q.of!), said })} ${t("That doesn't fit {name}.", { name })}`;
    if (q.k === "walk") return t("Think of where it honked, and where {name} stood.", { name });
    return t("Think of the see-saw, and where {name} sat.", { name });
  }
  return "";
};
