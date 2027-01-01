// Who judges a day, for the tests and for the maker of new ones: people who don't plan, chance, and what would be without the special thing.
import {
  begin,
  canSleep,
  isBoss,
  moves,
  SLEEP,
  solve,
  stateKey,
  step,
  TOP,
  trip,
  type Deal,
  type State,
  type Town,
} from "./rules.ts";

type Judge = (w: Town, s: State, i: number) => number;
const cost: Judge = (w, s, i) => {
    const r = trip(w, s, i);
    return r.walk + r.wait + w.deals[i]!.t;
  },
  up = (w: Town, i: number) => (w.deals[i]!.up ?? 0) + (i === TOP ? 50 : 0),
  net = (w: Town, i: number) => (w.deals[i]!.coins ?? 0) - (w.deals[i]!.pay ?? 0),
  good = (w: Town, i: number) => {
    const d = w.deals[i]!;
    return up(w, i) * 2 + (d.coins ?? 0) + (d.dress || d.friend ? 3 : 0) + (d.give || d.heart ? 2 : 0);
  };
/** People who take the best of the moment, whatever comes later. */
export const LAZY: Record<string, Judge> = {
  nearest: (w, s, i) => -trip(w, s, i).walk - (i < s.at ? 0.1 : 0),
  "most levels": (w, s, i) => up(w, i) * 10 + net(w, i) - cost(w, s, i) * 0.1,
  "most coins": (w, s, i) => net(w, i) * 10 + up(w, i) - cost(w, s, i) * 0.1,
  quickest: (w, s, i) => -cost(w, s, i),
  "what closes": (w, _, i) => (w.deals[i]!.till ? 30 - w.deals[i]!.till! : 0) + good(w, i) * 0.1,
  "best for the time": (w, s, i) => good(w, i) / (cost(w, s, i) + 0.5),
  "coins, then levels": (w, s, i) => (s.coins < 4 ? net(w, i) * 5 : up(w, i) * 5) - cost(w, s, i),
  "from the bottom up": (_w, _s, i) => -i,
};
/** Up the hill, and back only if there is nothing else. */
export const UPWARD: Judge = (_, s, i) => (i >= s.at ? 100 - i : i - s.at - 50);
/** early: goes to bed with so many hours of sun left. top: into the big house as soon as it can be done. */
export const lazy = (w: Town, f: Judge, early = 0, top = false) => {
  let s = begin(w);
  const way: number[] = [];
  for (;;) {
    const l = moves(w, s);
    if (isBoss(s) || !l.length) return { s, way };
    const by = l.filter((i) => i !== SLEEP),
      i =
        top && by.includes(TOP)
          ? TOP
          : canSleep(w, s) && (!by.length || w.dusk - s.t <= early)
            ? SLEEP
            : by.sort((a, b) => f(w, s, b) - f(w, s, a) || a - b)[0];
    way.push(i);
    s = step(w, s, i);
  }
};
/** How often anything that is possible, one after the other, leads up there, and with a heart. To bed only when nothing else is left, that
    helps them. */
export const luck = (w: Town): [number, number] => {
  const memo = new Map<string, [number, number]>(),
    go = (s: State): [number, number] => {
      if (isBoss(s)) return [1, s.heart ? 1 : 0];
      const k = stateKey(s),
        old = memo.get(k);
      if (old) return old;
      const all = moves(w, s),
        l = all.length > 1 ? all.filter((i) => i !== SLEEP) : all,
        r: [number, number] = [0, 0];
      for (const i of l) {
        const q = go(step(w, s, i));
        r[0] += q[0] / l.length;
        r[1] += q[1] / l.length;
      }
      memo.set(k, r);
      return r;
    };
  return go(begin(w));
};
/** What is special about a day and would not be missed: nobody gets up there sooner or more often without it. */
export const idle = (w: Town, l = luck(w), kind = solve(w, begin(w), true), quick = solve(w, begin(w), false)) => {
  const out: string[] = [],
    without = (what: string, change: (q: Town) => void) => {
      const q = structuredClone(w);
      change(q);
      const m = luck(q),
        a = solve(q, begin(q), true);
      if (!(m[0] + m[1] > (l[0] + l[1]) * 1.15 || !a || a.t < kind!.t)) out.push(what);
    },
    some = (f: (d: Deal) => unknown) => w.deals.some((d) => d && f(d));
  if (w.rival) without("Victor doesn't matter", (q) => delete q.rival);
  if (some((d) => d.dirty) && some((d) => d.dress === "coat"))
    without("the dirt doesn't matter", (q) => q.deals.forEach((d) => d && delete d.dirty));
  if (some((d) => d.till || d.from))
    without("the hours don't matter", (q) => q.deals.forEach((d) => d && (delete d.till, delete d.from)));
  if (w.deals.filter((d) => d?.give && !d.take).length > 1)
    without("the hands don't matter", (q) => (q.deals.find((d) => d?.give && !d.take)!.friend = true));
  if (w.stairs.length) {
    const q = { ...w, stairs: [] },
      a = solve(q, begin(q), true),
      b = solve(q, begin(q), false),
      m = luck(q);
    if (!(!a || a.t > kind!.t || !b || b.t > quick!.t || Math.abs(m[0] - l[0]) > l[0] * 0.05))
      out.push("the stairs are only there to be looked at");
  }
  return out;
};
