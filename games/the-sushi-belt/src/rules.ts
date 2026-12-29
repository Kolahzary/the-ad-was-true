// The rules of the belt. Nothing is left to chance: a plate goes onto the belt, the belt turns until nobody takes anything any more, and then it waits.
/** Every dish has its own shape and its own colour. */
export type Dish = "salmon" | "tuna" | "egg" | "roll" | "shrimp" | "rice" | "roe" | "eel";
export const DISHES: Dish[] = ["salmon", "tuna", "egg", "roll", "shrimp", "rice", "roe", "eel"];
export const isFish = (d: Dish) => d === "salmon" || d === "tuna" || d === "eel" || d === "shrimp";
export const isRed = (d: Dish) => d === "tuna" || d === "roe";
/** plain: eats what is on the list. polite: only when the one before has got more. child: takes anything red as well, as long as it is hungry.
 * pair: takes anything, and then wants the same again. cat: takes every fish that comes by, until it is full.
 * parrot: takes only what was eaten last on the stool before. */
export type Kind = "plain" | "polite" | "child" | "pair" | "cat" | "parrot";
export interface Guest {
  kind: Kind;
  /** In this order. A child, a pair and a cat have a number of plates instead. */
  want: Dish[];
  /** How many plates, for those who take what they like. */
  many: number;
  /** The place at the belt, from 1 to ROUND - 1. The kitchen is at 0. */
  seat: number;
  /** Waits for the stool of the guest before in the list, and sits down as soon as that one is full. */
  waits?: true;
}
export interface Evening {
  /** So many trays go round, the same way apart from each other. */
  trays: number;
  guests: Guest[];
  /** What stands in the kitchen, the front one first. */
  rows: Dish[][];
}
/** The belt in steps. */
export const ROUND = 60;
export interface State {
  /** What stands on every tray. */
  on: (Dish | null)[];
  /** How far the first tray is from the kitchen. */
  at: number;
  /** How many plates of every row are gone. */
  gone: number[];
  /** What everybody has eaten. */
  ate: Dish[][];
}
export type Step =
  | { kind: "turn" }
  | { kind: "put"; dish: Dish; row: number; tray: number }
  | { kind: "take"; guest: number; dish: Dish; tray: number };
export const begin = (e: Evening): State => ({
  on: Array(e.trays).fill(null),
  at: 0,
  gone: e.rows.map(() => 0),
  ate: e.guests.map(() => []),
});
export const total = (g: Guest) => (g.kind === "plain" || g.kind === "polite" ? g.want.length : g.many);
export const full = (g: Guest, ate: Dish[]) => ate.length >= total(g);
/** Whether somebody has a stool, or had one. */
export const sits = (e: Evening, s: State, i: number) => !e.guests[i].waits || full(e.guests[i - 1], s.ate[i - 1]);
/** Who sits on the stool before this one now: the one the belt reaches first. -1 when there is none. */
export const before = (e: Evening, s: State, i: number) => {
  while (e.guests[i].waits) i--;
  i--;
  while (i >= 0 && !sits(e, s, i)) i--;
  return i;
};
/** What was eaten last on the stool before, no matter by whom. */
export const heard = (e: Evening, s: State, i: number): Dish | undefined => {
  let j = before(e, s, i);
  while (j > 0 && !s.ate[j].length && e.guests[j].waits) j--;
  return j < 0 ? undefined : s.ate[j][s.ate[j].length - 1];
};
/** Whether somebody polite still has to wait. */
export const holds = (e: Evening, s: State, i: number) => {
  const j = before(e, s, i);
  return s.ate[j].length <= s.ate[i].length && !full(e.guests[j], s.ate[j]);
};
/** Whether a guest takes this plate now. */
export const takes = (e: Evening, s: State, i: number, d: Dish) => {
  const g = e.guests[i],
    ate = s.ate[i];
  if (full(g, ate) || !sits(e, s, i)) return false;
  switch (g.kind) {
    case "plain":
      return g.want[ate.length] === d;
    case "polite":
      return g.want[ate.length] === d && !holds(e, s, i);
    case "child":
      return isRed(d);
    case "pair":
      return ate.length % 2 ? ate[ate.length - 1] === d : true;
    case "cat":
      return isFish(d);
    case "parrot":
      return heard(e, s, i) === d;
  }
};
export const copy = (s: State): State => ({
  on: s.on.slice(),
  at: s.at,
  gone: s.gone.slice(),
  ate: s.ate.map((a) => a.slice()),
});
/** Where a tray stands. */
export const placeOf = (e: Evening, s: State, tray: number) => (s.at + (tray * ROUND) / e.trays) % ROUND;
/** Turns the belt as long as somebody still takes something, and then until a free tray stands at the kitchen. */
const settle = (e: Evening, s: State, out?: Step[]) => {
  const turn = (n: number) => {
    s.at = (s.at + n) % ROUND;
    if (out) for (let i = 0; i < n; i++) out.push({ kind: "turn" });
  };
  for (;;) {
    /* who is the next, in one round? */
    let best = ROUND + 1,
      who = -1,
      tray = -1;
    for (let t = 0; t < e.trays; t++) {
      const d = s.on[t];
      if (!d) continue;
      const at = placeOf(e, s, t);
      for (let i = 0; i < e.guests.length; i++) {
        const far = ((e.guests[i].seat - at + ROUND - 1) % ROUND) + 1;
        if (far < best && takes(e, s, i, d)) {
          best = far;
          who = i;
          tray = t;
        }
      }
    }
    if (who < 0) break;
    turn(best);
    const dish = s.on[tray]!;
    s.on[tray] = null;
    s.ate[who].push(dish);
    out?.push({ kind: "take", guest: who, dish, tray });
  }
  let far = ROUND;
  for (let t = 0; t < e.trays; t++) if (!s.on[t]) far = Math.min(far, (ROUND - placeOf(e, s, t)) % ROUND);
  if (far < ROUND) turn(far);
};
export const can = (e: Evening, s: State, row: number) => s.gone[row] < e.rows[row].length && s.on.includes(null);
/** Puts the front plate of a row onto the free tray at the kitchen. */
export const put = (e: Evening, from: State, row: number, out?: Step[]): State | null => {
  if (!can(e, from, row)) return null;
  const s = copy(from),
    d = e.rows[row][s.gone[row]++],
    t = s.on.findIndex((x, i) => !x && placeOf(e, s, i) === 0);
  s.on[t] = d;
  out?.push({ kind: "put", dish: d, row, tray: t });
  settle(e, s, out);
  return s;
};
export const won = (e: Evening, s: State) =>
  e.guests.every((g, i) => full(g, s.ate[i])) && s.gone.every((n, i) => n === e.rows[i].length) && !s.on.some(Boolean);
/** The belt is full, or the kitchen is empty and somebody is still hungry. */
export const lost = (e: Evening, s: State) =>
  !won(e, s) && (!s.on.includes(null) || s.gone.every((n, i) => n === e.rows[i].length));
/** The same for two states that go on in the same way: it doesn't matter which tray stands at the kitchen. */
const key = (e: Evening, s: State) => {
  let k = s.gone.join("") + "|";
  const parrots = e.guests.some((q) => q.kind === "parrot");
  const n = e.trays,
    first = Math.max(
      0,
      s.on.findIndex((_, i) => placeOf(e, s, i) === 0),
    );
  for (let i = 0; i < n; i++) {
    const d = s.on[(first + i) % n];
    k += d ? DISHES.indexOf(d) : "-";
  }
  k += "|";
  for (let i = 0; i < e.guests.length; i++) {
    const a = s.ate[i];
    k += a.length;
    if (e.guests[i].kind === "pair" && a.length % 2) k += a[a.length - 1];
    /* a parrot hears what the others chose */
    else if (parrots && !e.guests[i].want.length && a.length) k += a[a.length - 1];
  }
  return k;
};
/** A way to the end from here, or null when there is none. dead: what is known already to lead nowhere. */
export const wayFrom = (e: Evening, from: State, dead = new Set<string>()): number[] | null => {
  const way: number[] = [],
    go = (s: State): boolean => {
      if (won(e, s)) return true;
      const k = key(e, s);
      if (dead.has(k)) return false;
      dead.add(k);
      const next = e.rows
        .map((_, r) => [r, put(e, s, r)] as const)
        .filter((x): x is readonly [number, State] => !!x[1] && !lost(e, x[1]))
        .sort((a, b) => a[1].on.filter(Boolean).length - b[1].on.filter(Boolean).length);
      for (const [r, q] of next) {
        way.push(r);
        if (go(q)) return true;
        way.pop();
      }
      return false;
    };
  return go(from) ? way : null;
};
/** How many plates have to be taken back until it can work out again. past: all states before this one, the oldest first. */
export const wrongFor = (e: Evening, past: State[]): number => {
  const dead = new Set<string>();
  for (let n = 1; n < past.length; n++) if (wayFrom(e, past[past.length - n], dead)) return n;
  return past.length;
};
export interface Found {
  way: number[];
  /** How many states there are, and from how many of them nobody gets to the end. */
  states: number;
  dead: number;
  /** How many ways in all, capped. */
  ways: number;
}
/** Looks at everything that can happen. */
export const solve = (e: Evening, from = begin(e), most = 120000): Found | null => {
  const seen = new Map<string, { good: boolean; row: number; ways: number }>();
  let over = false;
  const go = (s: State): { good: boolean; row: number; ways: number } => {
    const k = key(e, s),
      old = seen.get(k);
    if (old) return old;
    const me = { good: won(e, s), row: -1, ways: 0 };
    if (me.good) me.ways = 1;
    seen.set(k, me);
    if (seen.size > most) {
      over = true;
      return me;
    }
    if (!me.good)
      for (let r = 0; r < e.rows.length && !over; r++) {
        const q = put(e, s, r);
        if (!q || lost(e, q)) continue;
        const a = go(q);
        if (a.good) {
          if (!me.good) me.row = r;
          me.good = true;
          me.ways = Math.min(1e6, me.ways + a.ways);
        }
      }
    return me;
  };
  const a = go(from);
  if (over && !a.good) return null;
  if (!a.good) return null;
  const way: number[] = [];
  for (let s: State | null = from, m = a; m.row >= 0 && s;) {
    way.push(m.row);
    s = put(e, s, m.row);
    if (!s) break;
    m = seen.get(key(e, s))!;
  }
  let dead = 0;
  for (const v of seen.values()) if (!v.good) dead++;
  return { way, states: seen.size, dead, ways: a.ways };
};
