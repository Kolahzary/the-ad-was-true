// What a test tells, and what is still open after it. No page here: the tests use this file too.
import { VILLAGE, type Id, type Trait } from "./village.ts";

/** A test. Each works once, but for the two that somebody has to be chosen for. */
export interface Test {
  /** trait: looks at one thing about whoever did it. walk: some go behind the house, and one hears where it is. saw: the see-saw, whoever
      did it is heavier. word: finds out whether what somebody said is true. */
  k: "trait" | "walk" | "saw" | "word";
  trait?: Trait;
  /** From hand to hand: which of the two it is about. */
  on?: 1 | 2;
  /** word: whose sentence. */
  of?: number;
  /** Works only as one of the first so many. */
  until?: number;
}
/** Some tests spoil others, in every case: water washes the smell and the hair off, and the dog runs over the prints and frightens the
    parrot. */
export const SPOILS: Partial<Record<Trait, Trait[]>> = { hands: ["smell", "hair"], smell: ["shoes", "voice"] };
export const spoils = (q: Test, other: Test) =>
  q.k === "trait" && other.k === "trait" && q.on === other.on && !!SPOILS[q.trait!]?.includes(other.trait!);
/** What somebody says: it was one of these, or somebody like this. Or it was none of them. */
export interface Say {
  /** From hand to hand: which of the two is meant. */
  on?: 1 | 2;
  who?: Id[];
  like?: [Trait, string];
  not?: boolean;
}
export interface Case {
  id: string;
  who: Id[];
  tests: Test[];
  tries: number;
  /** Two did it together. */
  pair?: boolean;
  /** One gave it to another. Both have to be found, and one knows what the two have in common, or what not. The first one took it, and
      second is what the other one did. */
  hand?: { links: Link[]; second: "hid" | "ate" | "has" };
  /** One trait of somebody can't be seen: it is one of these. */
  hidden?: { who: Id; trait: Trait; may: string[] };
  says?: (Say | null)[];
  /** did: who did it lies, all others tell the truth. one: exactly one lies, whoever that is. first, second: from hand to hand, only
      this one lies (did: both of them). */
  lies?: "did" | "one" | "first" | "second";
  /** Different from what is always so. */
  but?: Partial<Record<Id, Partial<Record<Trait, string>>>>;
  /** How heavy they are on the see-saw. 1 if left out. */
  heavy?: Partial<Record<Id, number>>;
}
/** What the two have both, or what is different about them. */
export interface Link {
  trait: Trait;
  same: boolean;
}
/** One way it can have been. */
export interface World {
  /** Bits of those who did it. From hand to hand: the first one, and HAND places further on the second. */
  did: number;
  /** What the hidden trait is. */
  hid?: string;
  /** Bits of those who lie. */
  lie: number;
}
export interface State {
  /** Which worlds are still possible: numbers in worldsOf(). */
  open: number[];
  /** What has been done, in order. */
  log: { t: number; a: number; b: number; out: string }[];
}
export const bits = (m: number) => {
  const l: number[] = [];
  for (let i = 0; m >> i; i++) if ((m >> i) & 1) l.push(i);
  return l;
};
const HAND = 10,
  LOW = (1 << HAND) - 1;
export const handed = (from: number, to: number) => (1 << from) | (1 << (to + HAND));
/** Bits of all who had to do with it. */
export const folk = (did: number) => (did & LOW) | (did >> HAND);
/** Bits of the one that is meant, or of all. */
export const part = (did: number, on?: 1 | 2) => (on === 1 ? did & LOW : on === 2 ? did >> HAND : folk(did));
export const traitOf = (c: Case, i: number, t: Trait, w?: World) => {
  const id = c.who[i];
  if (c.hidden?.who === id && c.hidden.trait === t) return w?.hid ?? "?";
  return c.but?.[id]?.[t] ?? VILLAGE[id][t];
};
/** Is what they say true in this world? */
export const isTrue = (c: Case, i: number, did: number) => {
  const s = c.says?.[i];
  if (!s) return true;
  const m = c.who.reduce(
    (a, id, k) => (s.who?.includes(id) || (s.like && traitOf(c, k, s.like[0]) === s.like[1]) ? a | (1 << k) : a),
    0,
  );
  return !!(m & part(did, s.on)) !== !!s.not;
};
/** Do these two fit together? The first link that doesn't, if not. */
export const unlinked = (c: Case, w: World) => {
  if (!c.hand) return undefined;
  const [i] = bits(part(w.did, 1)),
    [j] = bits(part(w.did, 2));
  return c.hand.links.find((l) => (traitOf(c, i, l.trait, w) === traitOf(c, j, l.trait, w)) !== l.same);
};
const linked = (c: Case, w: World) => !unlinked(c, w);
export const worldsOf = (c: Case): World[] => {
  const n = c.who.length,
    l: World[] = [],
    maybe: number[] = [];
  if (c.hand) {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) maybe.push(handed(i, j));
  } else for (let did = 1; did < 1 << n; did++) if (bits(did).length === (c.pair ? 2 : 1)) maybe.push(did);
  const liars = (did: number) => (c.lies === "first" ? part(did, 1) : c.lies === "second" ? part(did, 2) : folk(did));
  for (const did of maybe) {
    let lie = 0;
    for (let i = 0; i < n; i++) if (!isTrue(c, i, did)) lie |= 1 << i;
    /* whoever says nothing doesn't lie either */
    if (c.lies && c.lies !== "one" && lie !== bits(liars(did)).reduce((a, i) => (c.says?.[i] ? a | (1 << i) : a), 0))
      continue;
    if (c.lies === "one" && bits(lie).length !== 1) continue;
    for (const hid of c.hidden?.may ?? [undefined]) {
      const w = { did, hid, lie };
      if (linked(c, w)) l.push(w);
    }
  }
  return l;
};
export const begin = (c: Case): State => ({ open: worldsOf(c).map((_, i) => i), log: [] });
/** Why a test can't be done now, "" if it can. */
export const wont = (c: Case, s: State, t: number): "" | "tries" | "done" | "gone" | "late" => {
  const q = c.tests[t];
  if (s.log.length >= c.tries) return "tries";
  if (q.k !== "walk" && q.k !== "saw" && s.log.some((l) => l.t === t)) return "done";
  if (s.log.some((l) => spoils(c.tests[l.t], q))) return "gone";
  if (q.until !== undefined && s.log.length >= q.until) return "late";
  return "";
};
export const weight = (c: Case, m: number, did: number) =>
  bits(m).reduce((a, i) => a + (c.heavy?.[c.who[i]] ?? 1) * 2 + ((did >> i) & 1), 0);
/** Who sits on the see-saw with it in the belly, or has it under the clothes: the second one, if it went from hand to hand. */
const has = (c: Case, did: number) => part(did, c.hand ? 2 : undefined);
/** What one would see. a: those behind the house, or on the left. b: on the right. */
export const outcome = (c: Case, w: World, t: number, a = 0, b = 0): string => {
  const q = c.tests[t];
  if (q.k === "trait")
    return [...new Set(bits(part(w.did, q.on)).map((i) => traitOf(c, i, q.trait!, w)))].sort().join("+");
  if (q.k === "word") return (w.lie >> q.of!) & 1 ? "lie" : "true";
  const did = has(c, w.did);
  if (q.k === "walk") return !(did & ~a) ? "there" : did & a ? "both" : "here";
  const d = weight(c, a, did) - weight(c, b, did);
  return d > 0 ? "left" : d < 0 ? "right" : "level";
};
/** The worlds that are left for each thing one could see. */
export const split = (c: Case, open: number[], t: number, a = 0, b = 0, all = worldsOf(c)) => {
  const m = new Map<string, number[]>();
  for (const i of open) {
    const o = outcome(c, all[i], t, a, b);
    if (!m.has(o)) m.set(o, []);
    m.get(o)!.push(i);
  }
  return m;
};
/** Everybody who may be sent or sat down, without the same thing twice. */
export const choices = (c: Case, t: number): [number, number][] => {
  const q = c.tests[t],
    n = c.who.length,
    l: [number, number][] = [];
  if (q.k === "walk") for (let a = 1; a < (1 << n) - 1; a++) l.push([a, 0]);
  else if (q.k === "saw") {
    for (let a = 1; a < 1 << n; a++) for (let b = a + 1; b < 1 << n; b++) if (!(a & b)) l.push([a, b]);
  } else l.push([0, 0]);
  return l;
};
export const guilty = (all: World[], open: number[]) => [...new Set(open.map((i) => all[i].did))];
/** Is it sure, whatever one sees, with the tries that are left? With what, if one asks for it. */
export const solver = (c: Case) => {
  const all = worldsOf(c),
    lists = c.tests.map((_, t) => choices(c, t)),
    memo = new Map<string, [number, number, number][]>();
  const fine = (s: State) => guilty(all, s.open).length < 2 || ways(s, true).length > 0;
  /** Every first step that is sure to end well. */
  const ways = (s: State, first = false): [number, number, number][] => {
    if (guilty(all, s.open).length < 2 || s.log.length >= c.tries) return [];
    const key = `${first}|${s.open}|${s.log.length}|${s.log.map((l) => l.t).sort()}`;
    const had = memo.get(key);
    if (had) return had;
    const l: [number, number, number][] = [];
    look: for (let t = 0; t < c.tests.length; t++) {
      if (wont(c, s, t)) continue;
      for (const [a, b] of lists[t]) {
        const parts = split(c, s.open, t, a, b, all);
        if (parts.size < 2) continue;
        let yes = true;
        for (const [out, open] of parts)
          if (!fine({ open, log: [...s.log, { t, a, b, out }] })) {
            yes = false;
            break;
          }
        if (yes) {
          l.push([t, a, b]);
          if (first) break look;
        }
      }
    }
    memo.set(key, l);
    return l;
  };
  return { all, fine, ways };
};
/** Does a test. Nobody knows yet who it was: what one sees is always the thing that leaves the most open. So a guess is never right, and
    who works it out is. `turn` decides between equal ones. Whom it tends to be comes first where it can still be proved whatever one sees:
    then it is no gift, the same tests are needed. */
export const tryIt = (
  c: Case,
  s: State,
  t: number,
  a = 0,
  b = 0,
  turn = 0,
  sol = solver(c),
  tends = (_did: number) => false,
): State => {
  const parts = [...split(c, s.open, t, a, b, sol.all)].map(([out, open]) => {
      const n: State = { open, log: [...s.log, { t, a, b, out }] };
      return { n, bad: sol.fine(n) ? 0 : 1, many: guilty(sol.all, open).length };
    }),
    top = Math.max(...parts.map((p) => p.bad * 1000 + p.many)),
    l = parts.filter((p) => p.bad * 1000 + p.many === top);
  return ((top < 1000 ? parts : l).find((p) => p.n.open.some((i) => tends(sol.all[i].did))) ?? l[turn % l.length]).n;
};
/** What comes out when one says that these did it. */
export const verdict = (
  c: Case,
  s: State,
  did: number,
  turn = 0,
  all = worldsOf(c),
  tends = (_did: number) => false,
) => {
  const l = guilty(all, s.open),
    others = l.filter((d) => d !== did);
  if (!others.length) return { right: true, sure: true, did };
  return {
    right: false,
    sure: false,
    was: l.includes(did),
    did: others.find(tends) ?? others[turn % others.length],
  };
};
