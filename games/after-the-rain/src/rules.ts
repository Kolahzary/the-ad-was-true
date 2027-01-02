// After the rain: who lives where. Everything that decides a street is here, without a page, so that the tests can try every way to hand out
// the parcels.
export type Who = "baker" | "sailor" | "granny" | "painter" | "gardener" | "doctor" | "fiddler" | "smith";
export type Door = "red" | "blue" | "green" | "yellow";
export type Thing = "cat" | "flowers" | "lamp" | "umbrella";
export type Look = Door | Thing;
/** What one sees of a home from the street. */
export interface Home {
  door: Door;
  has: Thing[];
}
/** What somebody says about themselves, or about somebody else. `not` turns it round. Next door is always the door beside it on the same floor. */
/** A name, or "?" where the rain has washed it off. */
export type Name = Who | "?";
export type Say = { not?: true } & (
  | { k: "look"; look: Look }
  | { k: "theirs"; of: Name; look: Look }
  | { k: "near"; look: Look }
  | { k: "next"; to: Name }
  | { k: "empty" }
  | { k: "end" }
  | { k: "left"; of: Name }
  | { k: "right"; of: Name }
  | { k: "between"; a: Name; b: Name }
  | { k: "apart"; of: Name }
  | { k: "same"; as: Name }
  | { k: "up" }
  | { k: "down" }
  | { k: "above"; of: Name }
  | { k: "below"; of: Name }
  | { k: "floor"; of: Name }
);
export type Clue = { by: Name; old?: true } & Say;
/** Two who changed homes yesterday, or everybody one door to the right and the last one to the first door. */
export type Moved = { swap: [Who, Who] } | { round: true };
export interface Street {
  id: string;
  /** Doors beside each other. Two floors: the upper one first in `homes`. */
  cols: number;
  homes: Home[];
  who: Who[];
  clues: Clue[];
  moved?: Moved;
  /** Who says the opposite of everything today. "one": one of them does, and nobody says who. `at`: everybody who has this at home does. */
  joker?: Who | "one" | { at: Look };
}
/** The door of everybody, in the order of `who`. */
export type Plan = number[];

const row = (s: Street, d: number) => Math.floor(d / s.cols),
  col = (s: Street, d: number) => d % s.cols,
  beside = (s: Street, a: number, b: number) => row(s, a) === row(s, b) && Math.abs(a - b) === 1;
export const floors = (s: Street) => s.homes.length / s.cols;
const shows = (s: Street, d: number, look: Look) => s.homes[d].door === look || s.homes[d].has.includes(look as Thing);

/** Where everybody lived last week. */
export const before = (s: Street, p: Plan): Plan => {
  const m = s.moved;
  if (!m) return p;
  if ("round" in m) {
    const n = s.homes.length;
    return p.map((d) => (d + n - 1) % n);
  }
  const [a, b] = m.swap.map((w) => s.who.indexOf(w));
  return p.map((d, i) => (i === a ? p[b] : i === b ? p[a] : d));
};

/** What a sentence can have been before the rain: itself, or one for everybody whose name may have stood there. Nobody speaks of themselves. */
const read = new WeakMap<Clue, Clue[]>();
export const readings = (s: Street, c: Clue): Clue[] => {
  let l = read.get(c);
  if (l) return l;
  l = [c];
  for (const k of ["by", "of", "to", "as", "a", "b"])
    l = l.flatMap((x) => {
      const o = x as unknown as Record<string, Name>;
      if (o[k] !== "?") return [x];
      const named = ["by", "of", "to", "as", "a", "b"].map((n) => o[n]);
      return s.who.filter((w) => !named.includes(w)).map((w) => ({ ...x, [k]: w }) as Clue);
    });
  read.set(c, l);
  return l;
};
/** Whether the words are true, whoever says them. All names have to be there, see `readings`. */
export const holds = (s: Street, now: Plan, c: Clue): boolean => {
  const p = c.old ? before(s, now) : now,
    at = (w: Name) => p[s.who.indexOf(w as Who)],
    d = at(c.by),
    doors = s.homes.map((_, i) => i);
  const yes = (() => {
    switch (c.k) {
      case "look":
        return shows(s, d, c.look);
      case "theirs":
        return shows(s, at(c.of), c.look);
      case "near":
        return doors.some((x) => beside(s, x, d) && shows(s, x, c.look));
      case "next":
        return beside(s, d, at(c.to));
      case "empty":
        return doors.some((x) => beside(s, x, d) && !p.includes(x));
      case "end":
        return col(s, d) === 0 || col(s, d) === s.cols - 1;
      case "left":
        return col(s, d) < col(s, at(c.of));
      case "right":
        return col(s, d) > col(s, at(c.of));
      case "between":
        return beside(s, d, at(c.a)) && beside(s, d, at(c.b));
      case "apart":
        return row(s, d) === row(s, at(c.of)) && Math.abs(d - at(c.of)) === 2;
      case "same":
        return s.homes[d].door === s.homes[at(c.as)].door;
      case "up":
        return row(s, d) === 0;
      case "down":
        return row(s, d) === 1;
      case "above":
        return at(c.of) - d === s.cols;
      case "below":
        return d - at(c.of) === s.cols;
      case "floor":
        return row(s, d) === row(s, at(c.of));
    }
  })();
  return yes !== !!c.not;
};
/** Whether this home makes everybody in it a joker today. */
const jokes = (s: Street, d: number) => typeof s.joker === "object" && shows(s, d, s.joker.at);
/** Whether somebody can have said this if everybody lives like this. `joker` is the one who turns words round, if it is a person. */
export const can = (s: Street, p: Plan, c: Clue, joker?: Who): boolean =>
  readings(s, c).some((x) => holds(s, p, x) === (x.by !== joker && !jokes(s, p[s.who.indexOf(x.by as Who)])));
/** Who could be the joker, undefined for nobody. */
const jokers = (s: Street): (Who | undefined)[] =>
  s.joker === "one" ? s.who : [typeof s.joker === "string" ? s.joker : undefined];
/** Whether everything in `clues` fits this plan, the joker's words turned round. */
export const fits = (s: Street, p: Plan, clues = s.clues): boolean =>
  jokers(s).some((j) => clues.every((c) => can(s, p, c, j)));
/** The same for many groups of sentences at once: which ones fit, as bits, for everybody who could be the joker. */
const bits = (s: Street, open: Plan[]) => {
  const ok = open.map((p) => jokers(s).map((j) => s.clues.reduce((m, c, i) => m | (can(s, p, c, j) ? 1 << i : 0), 0)));
  return (group: number) => open.filter((_, i) => ok[i].some((m) => (m & group) === group));
};

const made = new Map<string, Plan[]>();
/** Every way to give `n` people one of `doors` homes each. */
export const plans = (n: number, doors: number): Plan[] => {
  const key = `${n}/${doors}`;
  let l = made.get(key);
  if (l) return l;
  l = [[]];
  for (let i = 0; i < n; i++)
    l = l.flatMap((p) => Array.from({ length: doors }, (_, d) => d).flatMap((d) => (p.includes(d) ? [] : [[...p, d]])));
  made.set(key, l);
  return l;
};
export const answers = (s: Street, clues = s.clues) =>
  plans(s.who.length, s.homes.length).filter((p) => fits(s, p, clues));
const solved = new WeakMap<Street, Plan>();
/** Where they really live. */
export const truth = (s: Street): Plan => {
  let p = solved.get(s);
  if (!p) {
    p = answers(s)[0];
    solved.set(s, p);
  }
  return p;
};
/** Who the joker was, once one knows where everybody lives. */
export const joked = (s: Street): Who | undefined => jokersOf(s, truth(s))[0];
/** Who the joker can be if everybody lives like this. */
export const jokersOf = (s: Street, p: Plan, clues = s.clues): Who[] =>
  s.who.filter((w) => typeof s.joker === "string" && clues.every((c) => can(s, p, c, w)));

/* ---------- thinking ---------- */
/** The parcels one is sure of, by person: -1 for the others. */
export type Known = number[];
export interface Thought {
  /** The sentences one has to hold together, by number. */
  clues: number[];
  who: number;
  door: number;
}
/** Every group of k out of n. */
const groups = (n: number, k: number): number[][] =>
  k === 0 ? [[]] : n < k ? [] : [...groups(n - 1, k - 1).map((g) => [...g, n - 1]), ...groups(n - 1, k)];
/** The easiest next thing one can be sure of: as few sentences together as possible, and those that leave the fewest ways open. */
export const think = (s: Street, known: Known): Thought | null => {
  const open = plans(s.who.length, s.homes.length).filter((p) => p.every((d, i) => known[i] < 0 || known[i] === d));
  const left = bits(s, open);
  for (let k = 0; k <= s.clues.length; k++) {
    let best: Thought | null = null,
      few = 1e9;
    for (const g of groups(s.clues.length, k)) {
      const l = left(g.reduce((m, i) => m | (1 << i), 0));
      if (!l.length || l.length >= few) continue;
      const who = s.who.findIndex((_, i) => known[i] < 0 && l.every((p) => p[i] === l[0][i]));
      if (who < 0) continue;
      few = l.length;
      best = { clues: [...g].sort((a, b) => a - b), who, door: l[0][who] };
    }
    if (best) return best;
  }
  return null;
};
/** How many sentences one has to hold together, step by step, until every parcel has its door. */
export const thoughts = (s: Street): Thought[] => {
  const known: Known = s.who.map(() => -1),
    l: Thought[] = [];
  while (known.includes(-1)) {
    const t = think(s, known);
    if (!t) break;
    known[t.who] = t.door;
    l.push(t);
  }
  return l;
};

/* ---------- a round ---------- */
export interface Round {
  s: Street;
  /** The parcel in front of every door: who it is for, -1 for none. */
  at: number[];
  /** Doors that have opened: the right parcel is there, and it stays. */
  open: boolean[];
  wrong: number;
  over: "" | "won" | "lost";
}
/** So many wrong doors, and it rains again. With a third one, guessing would win most of the small streets. */
export const WET = 2;
export const begin = (s: Street): Round => ({
  s,
  at: s.homes.map(() => -1),
  open: s.homes.map(() => false),
  wrong: 0,
  over: "",
});
export const doorOf = (r: Round, who: number) => r.at.indexOf(who);
export const full = (r: Round) => r.s.who.every((_, i) => doorOf(r, i) >= 0);
/** Puts a parcel in front of a door, or back into the bag with -1. What lay there goes where the new one came from. */
export const put = (r: Round, who: number, door: number): boolean => {
  const from = doorOf(r, who);
  if (r.over || from === door || (from >= 0 && r.open[from]) || (door >= 0 && r.open[door])) return false;
  const was = door >= 0 ? r.at[door] : -1;
  if (from >= 0) r.at[from] = was;
  if (door >= 0) r.at[door] = who;
  return true;
};
export interface Ring {
  /** The doors that opened to the right parcel, in order. */
  right: number[];
  /** The first door with a wrong parcel, whose parcel it was, and who lives there: -1 for nobody. */
  door?: number;
  had?: number;
  lives?: number;
  /** A sentence that this plan had against it. */
  clue?: number;
  /** In this plan whoever said it lived in a home that makes jokers. */
  jokes?: boolean;
}
/** Rings at every door with a parcel, from the left, upstairs first. At the first wrong one whoever opens says who they are, and that is where it
 * ends: the right parcel goes there, the wrong one back into the bag. */
export const ring = (r: Round): Ring => {
  const t = truth(r.s),
    out: Ring = { right: [] };
  if (r.over || !full(r)) return out;
  const plan = r.s.who.map((_, i) => doorOf(r, i)),
    j = r.s.joker === "one" ? joked(r.s) : typeof r.s.joker === "string" ? r.s.joker : undefined;
  for (let d = 0; d < r.at.length; d++) {
    const w = r.at[d];
    if (w < 0 || r.open[d]) continue;
    if (t[w] === d) {
      r.open[d] = true;
      out.right.push(d);
      continue;
    }
    const lives = t.indexOf(d),
      against = r.s.clues.map((c, i) => (can(r.s, plan, c, j) ? -1 : i)).filter((i) => i >= 0),
      /* never say who the joker is, if nobody knows */
      say = r.s.joker === "one" ? against.filter((i) => r.s.clues[i].by !== j) : against,
      /* best one that speaks of the parcel at this door */
      about = say.find((i) => r.s.clues[i].by === r.s.who[w]);
    Object.assign(out, { door: d, had: w, lives, clue: about ?? say[0] });
    const by = r.s.who.indexOf(r.s.clues[out.clue ?? 0].by as Who);
    if (out.clue !== undefined && by >= 0 && jokes(r.s, plan[by])) out.jokes = true;
    r.wrong++;
    r.at[d] = -1;
    if (lives >= 0) {
      const from = doorOf(r, lives);
      if (from >= 0) r.at[from] = -1;
      r.at[d] = lives;
      r.open[d] = true;
    }
    if (r.wrong >= WET) r.over = "lost";
    break;
  }
  if (r.s.who.every((_, i) => r.open[t[i]])) r.over = "won";
  return out;
};
export const starsOf = (r: Round, helped: boolean) => Math.max(1, 3 - r.wrong - (helped ? 1 : 0));
