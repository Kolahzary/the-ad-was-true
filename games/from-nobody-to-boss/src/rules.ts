// One day on a hill. Walking takes time, your hands hold one thing, and nothing is left to luck.
export type Thing = "letter" | "bread" | "flowers" | "hat" | "drum";
export type Wear = "shoes" | "coat";
/** Something you can do somewhere, once. */
export interface Deal {
  /** What is there: the name of the drawing and of the words. */
  id: string;
  /** Hours of work. */
  t: number;
  /** What you need: a level, coins that you pay, a thing that you hand over, clothes that you wear. */
  lv?: number;
  pay?: number;
  take?: Thing;
  wear?: Wear;
  /** What you get. */
  coins?: number;
  up?: number;
  give?: Thing;
  dress?: Wear;
  /** Somebody comes along: two things at once from now on. */
  friend?: boolean;
  /** Work that needs both hands. */
  hands?: boolean;
  /** Work for two. */
  two?: boolean;
  /** Nobody comes out of it with a clean coat. */
  dirty?: boolean;
  /** The coat gets clean again. */
  wash?: boolean;
  /** Hours of the day when you can begin. */
  from?: number;
  till?: number;
  /** Only because it is nice. */
  heart?: boolean;
}
export interface Town {
  /** Nine places on the road up, from the bottom to the top. The last one is the big house. */
  deals: (Deal | null)[];
  /** Stairs between two places. */
  stairs: [number, number][];
  /** Where you wake up. */
  start: number;
  /** The first and the last hour. */
  dawn: number;
  dusk: number;
  /** How often you go to bed before it counts: 1 is today and tomorrow. */
  nights?: number;
  coins: number;
  /** Somebody else with plans: where from, and what they want, in that order. */
  rival?: { at: number; wants: number[] };
}
export interface State {
  /** 0 is the first day. */
  day: number;
  t: number;
  at: number;
  coins: number;
  level: number;
  held: Thing[];
  shoes: boolean;
  coat: "" | "clean" | "dirty";
  friend: boolean;
  heart: boolean;
  /** One bit for every place that is done. */
  done: number;
  /** What the other one has taken. */
  gone: number;
  rat: number;
  /** How far down the list, and until when at work. */
  next: number;
  busy: number;
}
export const TOP = 8;
/** Not a place: going to bed, wherever you are. */
export const SLEEP = 9;
export const begin = (w: Town): State => ({
  day: 0,
  t: w.dawn,
  at: w.start,
  coins: w.coins,
  level: 1,
  held: [],
  shoes: false,
  coat: "",
  friend: false,
  heart: false,
  done: 0,
  gone: 0,
  rat: w.rival?.at ?? -1,
  next: 0,
  busy: 0,
});
/** The way from one place to another: every place that you come through, the last one too. */
export const road = (w: Town, a: number, b: number): number[] => {
  const from = new Array<number>(9).fill(-1),
    row = [a];
  from[a] = a;
  for (let k = 0; k < row.length; k++) {
    const x = row[k];
    if (x === b) break;
    for (const y of [x + 1, x - 1, ...w.stairs.flatMap(([p, q]) => (p === x ? [q] : q === x ? [p] : []))])
      if (y >= 0 && y < 9 && from[y] < 0) ((from[y] = x), row.push(y));
  }
  const way: number[] = [];
  for (let x = b; x !== a; x = from[x]) way.unshift(x);
  return way;
};
const far = new WeakMap<Town, number[][]>();
export const walk = (w: Town, a: number, b: number) => {
  let m = far.get(w);
  if (!m) {
    m = Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, k) => road(w, i, k).length));
    far.set(w, m);
  }
  return m[a][b];
};
/** One hour of the other one. */
const hour = (w: Town, s: State) => {
  if (!w.rival) return;
  /* whatever somebody has done already is no use to them */
  if (s.busy > s.t) return;
  while (s.next < w.rival.wants.length && (s.done | s.gone) & (1 << w.rival.wants[s.next])) s.next++;
  const to = w.rival.wants[s.next];
  if (to === undefined) return;
  if (s.rat === to) {
    s.gone |= 1 << to;
    s.busy = s.t + Math.max(1, w.deals[to]!.t);
  } else s.rat = road(w, s.rat, to)[0];
};
const pass = (w: Town, s: State, n: number) => {
  for (let i = 0; i < n; i++) {
    hour(w, s);
    s.t++;
  }
};
/** The day n hours later, if you only stand there. */
export const later = (w: Town, s: State, n: number): State => {
  const q = { ...s };
  pass(w, q, n);
  return q;
};
/** What you wear and whom you have helped is still there in the morning, so nobody does that twice. */
export const once = (d: Deal | null) => !!d && (!!d.dress || !!d.friend || !!d.heart || d.id === "top");
export const canSleep = (w: Town, s: State) => s.day < (w.nights ?? 0) && !((s.done | s.gone) & (1 << TOP));
/** The next morning: you wake up where you were, with all you have, and every place is open again. */
export const sleep = (w: Town, s: State): State => {
  const q = later(w, s, Math.max(0, w.dusk - s.t));
  w.deals.forEach((d, i) => {
    if (!once(d)) q.done &= ~(1 << i);
  });
  q.gone &= 1 << TOP;
  q.t = w.dawn;
  q.day++;
  q.next = q.busy = 0;
  return q;
};
export type No =
  | ""
  | "none"
  | "done"
  | "gone"
  | "late"
  | "shut"
  | "level"
  | "coins"
  | "thing"
  | "hands"
  | "two"
  | "wear"
  | "dirty"
  | "have";
export interface Trip {
  no: No;
  walk: number;
  wait: number;
  s: State;
}
/** Go there and do it: what the day looks like after that, or why it can't be. */
export const trip = (w: Town, s: State, i: number): Trip => {
  const d = w.deals[i],
    n = walk(w, s.at, i),
    r: Trip = { no: "", walk: n, wait: 0, s },
    not = (no: No) => ((r.no = no), r);
  if (!d) return not("none");
  if (s.done & (1 << i)) return not("done");
  if (s.gone & (1 << i)) return not("gone");
  if (s.level < (d.lv ?? 0)) return not("level");
  if (d.wear === "shoes" && !s.shoes) return not("wear");
  if (d.wear === "coat" && s.coat !== "clean") return not(s.coat ? "dirty" : "wear");
  if (d.wash && s.coat !== "dirty") return not("have");
  if (d.take && !s.held.includes(d.take)) return not("thing");
  if (s.coins < (d.pay ?? 0)) return not("coins");
  if (d.two && !s.friend) return not("two");
  if (d.hands && s.held.length) return not("hands");
  if (d.give && s.held.length - (d.take ? 1 : 0) >= (s.friend ? 2 : 1)) return not("hands");
  const q: State = { ...s };
  pass(w, q, n);
  q.at = i;
  if (d.till && q.t >= d.till) return not("shut");
  if (d.from && q.t < d.from) {
    r.wait = d.from - q.t;
    pass(w, q, r.wait);
  }
  /* somebody was quicker */
  if (q.gone & (1 << i)) return not("gone");
  if (q.t + d.t > w.dusk) return not("late");
  q.done |= 1 << i;
  pass(w, q, d.t);
  q.coins += (d.coins ?? 0) - (d.pay ?? 0);
  q.level += d.up ?? 0;
  if (d.take) q.held = q.held.filter((x) => x !== d.take);
  if (d.give) q.held = [...q.held, d.give];
  if (d.dirty && q.coat) q.coat = "dirty";
  if (d.wash) q.coat = "clean";
  if (d.dress === "coat") q.coat = "clean";
  if (d.dress === "shoes") q.shoes = true;
  if (d.friend) q.friend = true;
  if (d.heart) q.heart = true;
  r.s = q;
  return r;
};
export const isBoss = (s: State) => !!(s.done & (1 << TOP));
export const moves = (w: Town, s: State) => {
  const l: number[] = [];
  if (!isBoss(s)) for (let i = 0; i < 9; i++) if (!trip(w, s, i).no) l.push(i);
  if (canSleep(w, s)) l.push(SLEEP);
  return l;
};
/** The day after one of these moves. */
export const step = (w: Town, s: State, i: number) => (i === SLEEP ? sleep(w, s) : trip(w, s, i).s);
/** Hours since the first morning of all, nights too. */
export const clock = (s: State) => s.day * 24 + s.t;
const key = (s: State) =>
  `${s.day},${s.t},${s.at},${s.coins},${s.level},${s.held.slice().sort()},${s.shoes},${s.coat},${s.friend},${s.heart},${s.done},${s.gone},${s.rat},${s.next},${s.busy}`;
/** The way up that is done first, with the good deed if it has to be. Null: there is none. */
export const solve = (w: Town, from: State, heart: boolean): { way: number[]; t: number } | null => {
  const memo = new Map<string, { way: number[]; t: number } | null>(),
    go = (s: State): { way: number[]; t: number } | null => {
      if (isBoss(s)) return s.heart || !heart ? { way: [], t: clock(s) } : null;
      const k = key(s),
        old = memo.get(k);
      if (old !== undefined) return old;
      let best: { way: number[]; t: number } | null = null;
      for (const i of moves(w, s)) {
        const r = go(step(w, s, i));
        if (r && (!best || r.t < best.t || (r.t === best.t && r.way.length + 1 < best.way.length)))
          best = { way: [i, ...r.way], t: r.t };
      }
      memo.set(k, best);
      return best;
    };
  return go(from);
};
export const stateKey = key;
