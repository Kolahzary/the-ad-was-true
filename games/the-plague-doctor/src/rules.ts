// The rules: patients with signs, a book of illnesses, herbs, beds, a candle, and rats that go from house to house.
/** Where one can look. What one finds there: 0 nothing, 1 or 2 one of the two signs of that place. */
export const PARTS = ["head", "eyes", "mouth", "chest", "hands", "belly"] as const;
export type Part = 0 | 1 | 2 | 3 | 4 | 5;
export const HERBS = ["sage", "mint", "marigold", "garlic", "nettle", "elder"] as const;
export interface Illness {
  name: string;
  /** For every place 0, 1 or 2. */
  signs: number[];
  /** The two herbs that help. */
  needs: [number, number];
  /** Needs a bed from the first night on. */
  hard?: boolean;
}
export type Gift = "candle" | "bed" | "hands" | "herbs" | "cat" | "";
export interface Person {
  name: string;
  gift: Gift;
}
export interface House {
  x: number;
  y: number;
  who: number[];
}
export interface Town {
  id: string;
  name: string;
  text: string;
  nights: number;
  /** Which illnesses of the book are about, and from which night on. */
  ills: [number, number][];
  houses: House[];
  roads: [number, number][];
  rats: number[];
  /** Rats that come later: night, house. */
  later?: [number, number][];
  beds: number;
  candle: number;
  hands: number;
  /** Herbs in the beginning, and what grows every day. */
  herbs: number;
  grows: number;
  seed: number;
  /** Pages with a piece torn off: which illness, and the one herb that can still be read. */
  torn?: [number, number][];
  /** One roof, one illness: whoever lives in the same house has the same. Only in the newest towns. */
  roof?: boolean;
  /** People that may be lost for three and for two stars; with more than the third, nobody is left to go on. */
  par: [number, number, number];
}
export interface Patient {
  who: number;
  ill: number;
  /** How bad: 0 can go home with a cup, 1 needs a bed, 2 is taken to the next town. */
  bad: number;
  /** What the doctor has looked at. */
  seen: boolean[];
  /** In a bed. */
  bed: boolean;
  /** Had the right cup tonight; had a wrong one. */
  well: boolean;
  wrong: number[][];
  /** The cup that helped. */
  right?: number[];
  /** Has had a cup tonight, right or wrong. */
  cup: boolean;
}
export type Fate = "ok" | "ill" | "safe" | "gone";
export interface State {
  night: number;
  /** night: with the patients. day: on the map. */
  now: "night" | "day" | "end";
  fate: Fate[];
  patients: Patient[];
  rats: number[];
  shut: number[];
  herbs: number[];
  candle: number;
  hands: number;
  beds: number;
  gifts: Gift[];
  /** Who isn't here any more, but what helped them and what didn't is written down. Only where a page is torn. */
  old?: Patient[];
  /** What happened at dawn, for the picture. */
  dawn: { home: number[]; cart: number[]; worse: number[]; /** Houses that got rats from outside. */ came?: number[] };
  won: boolean;
}
export const luck = (seed: number, i: number) => {
  let t = (seed + Math.imul(i, 0x9e3779b9)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const LOOK = 1,
  BREW = 1,
  CUP = 3,
  PICK = 2,
  MOST = 9;
const count = (s: State, g: Gift) => s.gifts.filter((q) => q === g).length;
export const next = (t: Town, h: number) => t.roads.flatMap(([a, b]) => (a === h ? [b] : b === h ? [a] : []));
/** Where the rats of a house go tonight: to the open neighbour with the most people, or nowhere. */
export const spread = (t: Town, s: State): [number, number][] => {
  const out: [number, number][] = [],
    taken = new Set([...s.rats, ...s.shut]);
  for (const h of s.rats) {
    const to = next(t, h)
      .filter((q) => !taken.has(q))
      .sort((a, b) => t.houses[b].who.length - t.houses[a].who.length || a - b)[0];
    if (to === undefined) continue;
    taken.add(to);
    out.push([h, to]);
  }
  return out;
};
/** In which house somebody lives. */
export const homeOf = (t: Town, who: number) => t.houses.findIndex((h) => h.who.includes(who));
/** Where one roof means one illness: all from this house that have been ill so far, themselves too. Else only themselves. */
export const mates = (t: Town, s: State, p: Patient) =>
  t.roof
    ? [
        p,
        ...[...s.patients, ...(s.old ?? [])].filter(
          (q) => q.who !== p.who && t.houses[homeOf(t, p.who)].who.includes(q.who),
        ),
      ]
    : [p];
/** What is known about somebody: what one saw on them, and under one roof also what one saw on the others. */
export const sees = (t: Town, s: State, p: Patient) => p.seen.map((_, i) => mates(t, s, p).some((q) => q.seen[i]));
/** Who falls ill tonight: the first healthy one in every house with rats. */
export const falls = (t: Town, s: State) =>
  s.rats.map((h) => t.houses[h].who.find((w) => s.fate[w] === "ok")).filter((w): w is number => w !== undefined);
const illOf = (t: Town, who: number, night: number) => {
  const about = t.ills.filter(([, from]) => from <= night),
    /* something new is seen at once */
    fresh = about.filter(([, from]) => from === night && night > 0);
  const pool = fresh.length && luck(t.seed + night, who + 50) < 0.5 ? fresh : about;
  return pool[Math.floor(luck(t.seed, who * 31 + night) * pool.length)][0];
};
const arrive = (t: Town, s: State, book: Illness[]) => {
  for (const who of falls(t, s)) {
    const first = t.roof && [...s.patients, ...(s.old ?? [])].find((q) => t.houses[homeOf(t, who)].who.includes(q.who)),
      ill = first ? first.ill : illOf(t, who, s.night),
      seen = book[ill].signs.map(() => false),
      /* what they say at the door is the first sign */
      has = book[ill].signs.map((n, i) => (n ? i : -1)).filter((i) => i >= 0);
    /* and it is one that many illnesses share */
    const share = (part: number) =>
      t.ills.filter(([i, from]) => from <= s.night && book[i].signs[part] === book[ill].signs[part]).length;
    seen[has.sort((a, b) => share(b) - share(a) || luck(t.seed, who + a) - luck(t.seed, who + b))[0]] = true;
    s.fate[who] = "ill";
    s.patients.push({ who, ill, bad: book[ill].hard ? 1 : 0, seen, bed: false, well: false, wrong: [], cup: false });
  }
};
export const begin = (t: Town, people: number, book: Illness[]): State => {
  const s: State = {
    night: 0,
    now: "night",
    fate: Array(people).fill("ok"),
    patients: [],
    rats: [...t.rats],
    shut: [],
    herbs: HERBS.map(() => t.herbs),
    candle: t.candle,
    hands: 0,
    beds: t.beds,
    gifts: [],
    dawn: { home: [], cart: [], worse: [] },
    won: false,
  };
  for (const [n, h] of t.later ?? []) if (n === 0) s.rats.push(h);
  arrive(t, s, book);
  return s;
};
export const copy = <T>(s: T): T => JSON.parse(JSON.stringify(s));
/** The pages of the book tonight. */
export const pages = (t: Town, s: State) => t.ills.filter(([, from]) => from <= s.night).map(([i]) => i);
type Needs = Record<number, number[]>;
const helps = (needs: number[], cup: number[]) => needs.every((h) => cup.includes(h));
/** Does this page fit the patient, if the pages say what is in "needs"? */
export const fits = (p: Patient, i: number, book: Illness[], needs: number[]) =>
  book[i].signs.every((n, part) => !p.seen[part] || n === book[p.ill].signs[part]) &&
  !p.wrong.some((cup) => helps(needs, cup)) &&
  (!p.right || helps(needs, p.right));
/** Every way in which the torn pages could go on: no two pages have the same two herbs, and all that was tried has to fit. */
export const readings = (t: Town, s: State, book: Illness[]): Needs[] => {
  const on = pages(t, s),
    torn = (t.torn ?? []).filter(([i]) => on.includes(i));
  let all: Needs[] = [{}];
  for (const i of on) if (!torn.some(([q]) => q === i)) all[0][i] = book[i].needs;
  for (const [i, h] of torn)
    all = all.flatMap((n) =>
      HERBS.map((_, k) => k)
        .filter((k) => k !== h && !Object.values(n).some((q) => q.includes(k) && q.includes(h)))
        .map((k) => ({ ...n, [i]: [h, k] })),
    );
  if (!torn.length) return all;
  const known = [...s.patients, ...(s.old ?? [])];
  return all.filter((n) => known.every((p) => on.some((i) => mates(t, s, p).every((q) => fits(q, i, book, n[i])))));
};
/** The illnesses of this town that fit everything that was seen, and every cup that didn't help. */
export const possible = (t: Town, s: State, p: Patient, book: Illness[], all = readings(t, s, book)) =>
  pages(t, s).filter((i) => all.some((n) => mates(t, s, p).every((q) => fits(q, i, book, n[i]))));
/** What the book says about a house, or nothing if nobody from there has been ill yet. */
export const houseIs = (t: Town, s: State, h: number, book: Illness[], all = readings(t, s, book)) => {
  const p = t.roof && [...s.patients, ...(s.old ?? [])].find((q) => t.houses[h].who.includes(q.who));
  return p ? possible(t, s, p, book, all) : [];
};
/** The herbs that a torn page may still need beside the one that can be read. */
export const missing = (t: Town, s: State, i: number, book: Illness[], all = readings(t, s, book)) => {
  const h = (t.torn ?? []).find(([q]) => q === i)?.[1];
  /* a page that isn't in the book yet has nothing to find out */
  return h === undefined || !pages(t, s).includes(i)
    ? []
    : HERBS.map((_, k) => k).filter((k) => k !== h && all.some((n) => n[i].includes(k)));
};
export const look = (s: State, p: Patient, part: number) => {
  if (s.now !== "night" || p.seen[part] || p.well || s.candle < LOOK) return false;
  s.candle -= LOOK;
  p.seen[part] = true;
  return true;
};
export const freeBeds = (s: State) => s.beds - s.patients.filter((p) => p.bed).length;
/** Why this cup can't be given, or "" if it can. */
export const whyNot = (s: State, p: Patient, cup: number[]) =>
  s.now !== "night" || p.well
    ? "well"
    : p.cup
      ? "cup"
      : !cup.length
        ? "empty"
        : s.candle < BREW
          ? "candle"
          : cup.some((h) => s.herbs[h] < 1)
            ? "herbs"
            : p.bad > 0 && !p.bed && freeBeds(s) < 1
              ? "bed"
              : "";
export const give = (s: State, p: Patient, cup: number[], book: Illness[]) => {
  if (whyNot(s, p, cup)) return false;
  s.candle -= BREW;
  for (const h of cup) s.herbs[h]--;
  p.cup = true;
  if (p.bad > 0) p.bed = true;
  if (book[p.ill].needs.every((h) => cup.includes(h))) {
    p.well = true;
    p.right = [...cup];
  } else p.wrong.push([...cup]);
  return true;
};
/** The night is over: who had the right cup goes home, all others get worse. */
export const dawn = (t: Town, s: State, people: Person[]) => {
  s.dawn = { home: [], cart: [], worse: [] };
  s.patients = s.patients.filter((p) => {
    if ((t.torn || t.roof) && (p.well || p.bad > 0)) (s.old ??= []).push(copy(p));
    if (p.well) {
      s.fate[p.who] = "safe";
      s.dawn.home.push(p.who);
      const g = people[p.who].gift;
      if (g) s.gifts.push(g);
      if (g === "bed") s.beds++;
      return false;
    }
    p.bad++;
    p.cup = false;
    if (p.bad < 2) {
      s.dawn.worse.push(p.who);
      return true;
    }
    s.fate[p.who] = "gone";
    s.dawn.cart.push(p.who);
    return false;
  });
  /* the rats have been on their way too */
  for (const [, to] of spread(t, s)) s.rats.push(to);
  s.night++;
  s.dawn.came = (t.later ?? [])
    .filter(([n, h]) => n === s.night && !s.rats.includes(h) && !s.shut.includes(h))
    .map(([, h]) => h);
  s.rats.push(...s.dawn.came);
  const lost = s.fate.filter((f) => f === "gone").length;
  if (lost > t.par[2]) {
    s.now = "end";
    return;
  }
  if (s.night >= t.nights) {
    /* the ship with the doctors from the city is here: whoever is still ill is in good hands */
    for (const p of s.patients) s.fate[p.who] = "safe";
    s.now = "end";
    s.won = true;
    return;
  }
  s.now = "day";
  s.hands = t.hands + count(s, "hands");
  s.herbs = s.herbs.map((n) => Math.min(MOST, n + t.grows + count(s, "herbs")));
};
/** Work of a day: 1 closes the holes of a house, 2 drives the rats out and closes them. */
export const costOf = (s: State, h: number) => (s.rats.includes(h) ? (s.gifts.includes("cat") ? 1 : 2) : 1);
export const close = (s: State, h: number) => {
  if (s.now !== "day" || s.shut.includes(h) || s.hands < costOf(s, h)) return false;
  s.hands -= costOf(s, h);
  s.rats = s.rats.filter((q) => q !== h);
  s.shut.push(h);
  return true;
};
export const pick = (s: State, herb: number) => {
  if (s.now !== "day" || s.hands < 1 || s.herbs[herb] >= MOST) return false;
  s.hands--;
  s.herbs[herb] = Math.min(MOST, s.herbs[herb] + PICK);
  return true;
};
export const evening = (t: Town, s: State, book: Illness[]) => {
  if (s.now !== "day") return;
  s.now = "night";
  /* what is left of the candle burns on */
  s.candle = t.candle + count(s, "candle") * 2 + Math.min(3, s.candle);
  arrive(t, s, book);
  /* nobody ill and no rats: it is over earlier */
  if (!s.patients.length && !s.rats.length && !(t.later ?? []).some(([n]) => n > s.night)) {
    s.now = "end";
    s.won = true;
  }
};
/** Why somebody who needed help tonight didn't get it, once the night is over. */
export type Why = "cup" | "bed" | "candle" | "none";
export const whyLost = (s: State, p: Patient): Why =>
  p.cup ? "cup" : p.bad > 0 && !p.bed && freeBeds(s) < 1 ? "bed" : s.candle < BREW ? "candle" : "none";
export const lost = (s: State) => s.fate.filter((f) => f === "gone").length;
/** For one more star: the mornings worth going back to, from how many had left on each. On the last one with few enough the next ones are
    often past help already, so it is the two before that. */
export const worth = (left: number[], most: number) => {
  const last = left.map((n) => n <= most).lastIndexOf(true);
  return last < 0 ? [] : [...new Set([Math.max(0, last - 2), Math.max(0, last - 1)])];
};
export const starsFor = (t: Town, s: State) =>
  s.now !== "end" || !s.won ? 0 : lost(s) <= t.par[0] ? 3 : lost(s) <= t.par[1] ? 2 : 1;
