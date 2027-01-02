// What a case is, and what follows from what. No pictures in here.
export type Who = "mina" | "barn" | "cora" | "linus" | "pip" | "tilda" | "anton";
/** An answer: for every gap in the sentence one of its options. */
export type Answer = Record<string, string>;
/** Answers that can't be: everything that is named in here has to match. */
export type Pattern = Record<string, string[]>;
/** Which name or place stands in which gap of a sentence, in English: {a: "Pip"} for "It wasn't {a}." */
export type Of = Record<string, string>;
export interface Clue {
  /** What it rules out. */
  no?: Pattern[];
  /** Said to somebody who gives an answer that it rules out. */
  why?: string;
  /** It only means something together with these. */
  with?: string[];
}
export interface Thing extends Clue {
  id: string;
  /** Which picture, when it isn't the one with the same name. */
  art?: string;
  name: string;
  x: number;
  y: number;
  look: string;
  /** Can be seen only after a look at this one. */
  in?: string;
}
export interface Say extends Clue {
  text: string;
  of?: Of;
  /** It isn't true, and this thing shows it. */
  lie?: string;
  /** What is said then. */
  then?: string;
  /** What follows from that: whoever is caught says what they really know. */
  now?: Clue;
}
export interface Person {
  who: Who;
  x: number;
  says: Say[];
}
export interface Gap {
  id: string;
  options: { id: string; name: string; note?: string }[];
}
export interface Kept extends Clue {
  id: string;
  name: string;
  look: string;
}
export interface Case {
  id: string;
  room: string;
  title: string;
  intro: string;
  /** The answer as a sentence, with the gaps in braces. */
  line: string;
  gaps: Gap[];
  answer: Answer;
  things: Thing[];
  people: Person[];
  /** thing>person: what they say about it. */
  asks: Record<string, string>;
  /** What happened, page by page. */
  end: string[];
  /** What stands in the gaps of the intro and of the end. */
  of?: Of;
  keep?: Kept;
  /** Every option fits into only one of the gaps. */
  apart?: boolean;
  /** In the cases of the day exactly one says something wrong: the one who did it. */
  one?: boolean;
}
/** What somebody has found out: things, "who:n" for what was said, "thing>who" for what was asked. */
export type Known = ReadonlySet<string>;
export const matches = (no: Pattern[] | undefined, a: Answer) =>
  !!no?.some((p) => Object.entries(p).every(([k, l]) => l.includes(a[k])));
export const answers = (c: Case): Answer[] =>
  c.gaps
    .reduce<Answer[]>((l, g) => l.flatMap((a) => g.options.map((o) => ({ ...a, [g.id]: o.id }))), [{}])
    .filter((a) => !twice(c, a));
/** The same option in two gaps, where that can't be. */
export const twice = (c: Case, a: Answer) => {
  const l = Object.values(a).filter(Boolean);
  return !!c.apart && new Set(l).size < l.length;
};
/** Does this clue speak against the answer, with what is known? */
const speaks = (q: Clue | undefined, known: Known, a: Answer) =>
  !!q && matches(q.no, a) && (q.with ?? []).every((k) => known.has(k));
/** Why an answer can't be. `said` is what somebody has said, for {text} in the sentence. */
export interface Why {
  from: string;
  why: string;
  of?: Of;
  said?: Say;
}
/** All clues that somebody has, with the words that speak against an answer. */
export const against = (c: Case, known: Known, a: Answer): Why | null => {
  for (const t of c.things) if (known.has(t.id) && speaks(t, known, a)) return { from: t.id, why: t.why! };
  const name = (w: string) => c.gaps[0].options.find((o) => o.id === w)?.name ?? w;
  for (const p of c.people)
    for (const [i, s] of p.says.entries()) {
      if (!known.has(`${p.who}:${i}`)) continue;
      const wrong = speaks(s, known, a);
      if (s.lie && known.has(`${s.lie}>${p.who}`) && speaks(s.now, known, a))
        return { from: `${p.who}:${i}`, why: s.now!.why! };
      if (c.one) {
        if (p.who === a.who && !wrong)
          return {
            from: `${p.who}:${i}`,
            why: "If it was {name}, then {name} would be telling the truth. But the one who did it says something wrong.",
            of: { name: name(p.who) },
          };
        if (p.who !== a.who && wrong)
          return {
            from: `${p.who}:${i}`,
            why: "Then {name} would be wrong as well: “{text}” But only the one who did it says something wrong.",
            of: { name: name(p.who) },
            said: s,
          };
      } else if (wrong && !s.lie) return { from: `${p.who}:${i}`, why: s.why! };
    }
  return null;
};
/** The answers that nothing speaks against. */
export const left = (c: Case, known: Known) => answers(c).filter((a) => !against(c, known, a));
export const visible = (c: Case, known: Known) => c.things.filter((t) => !t.in || known.has(t.in));
/** Everything that one can do now and hasn't done yet: what counts first. */
export const todo = (c: Case, known: Known): string[] => {
  const l: string[] = [];
  for (const t of visible(c, known)) if (!known.has(t.id)) l.push(t.id);
  for (const p of c.people) {
    const i = p.says.findIndex((_, n) => !known.has(`${p.who}:${n}`));
    if (i >= 0) l.push(`${p.who}:${i}`);
  }
  for (const p of c.people)
    for (const [i, s] of p.says.entries())
      if (s.lie && known.has(s.lie) && known.has(`${p.who}:${i}`) && !known.has(`${s.lie}>${p.who}`))
        l.push(`${s.lie}>${p.who}`);
  return l;
};
/** Everything in the room that can be known. */
export const all = (c: Case): Set<string> => {
  const k = new Set<string>();
  for (const t of c.things) k.add(t.id);
  for (const p of c.people)
    for (const [i, s] of p.says.entries()) {
      k.add(`${p.who}:${i}`);
      if (s.lie) k.add(`${s.lie}>${p.who}`);
    }
  return k;
};
export const same = (a: Answer, b: Answer) => Object.keys(b).every((k) => a[k] === b[k]);
