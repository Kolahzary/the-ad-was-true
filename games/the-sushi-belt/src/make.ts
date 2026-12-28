// Invents evenings: first somebody eats everything in some order, then the plates are put back into rows.
import { seats } from "./code.ts";
import {
  begin,
  DISHES,
  lost,
  put,
  solve,
  won,
  type Dish,
  type Evening,
  type Guest,
  type Kind,
  type State,
} from "./rules.ts";
export const random = (seed: number) => {
  let s = (seed * 48271 + 11) % 2147483647 || 1;
  for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
export interface Wish {
  trays: number;
  rows: number;
  dishes: number;
  who: Kind[];
  /** Plates for everybody who has a list. */
  each: [number, number];
}
export const invent = (q: Wish, r: () => number): Evening => {
  const at = seats(q.who.length),
    pick = <T>(l: T[]) => l[Math.floor(r() * l.length)],
    menu = DISHES.slice()
      .sort(() => 0)
      .map((d) => [r(), d] as const)
      .sort((a, b) => a[0] - b[0])
      .slice(0, q.dishes)
      .map((x) => x[1]),
    guests: Guest[] = q.who.map((kind, i) => {
      const n = q.each[0] + Math.floor(r() * (q.each[1] - q.each[0] + 1)),
        list = kind === "plain" || kind === "polite";
      return { kind, want: list ? Array.from({ length: n }, () => pick(menu)) : [], many: list ? 0 : 2, seat: at[i] };
    }),
    all: Dish[] = guests.flatMap((g) => {
      if (g.kind === "child") return [pick(["tuna", "roe"] as Dish[]), pick(["tuna", "roe"] as Dish[])];
      if (g.kind === "cat")
        return [pick(["salmon", "eel", "shrimp"] as Dish[]), pick(["salmon", "eel", "shrimp"] as Dish[])];
      if (g.kind === "pair") {
        const d = pick(menu);
        return [d, d];
      }
      return g.want;
    }),
    rows: Dish[][] = Array.from({ length: q.rows }, () => []);
  const mixed = all.map((d) => [r(), d] as const).sort((a, b) => a[0] - b[0]);
  mixed.forEach(([, d], i) => rows[i % q.rows].push(d));
  return { trays: q.trays, guests, rows };
};
/** How often somebody gets through who taps any row. */
export const luck = (e: Evening, games: number, careful: boolean) => {
  const r = random(9);
  let n = 0;
  for (let g = 0; g < games; g++) {
    let s = begin(e);
    for (;;) {
      let l = e.rows.map((_, i) => i).filter((i) => s.gone[i] < e.rows[i].length);
      if (!l.length) break;
      if (careful) {
        /* takes what somebody eats at once, if there is such a plate */
        const eats = l.filter((i) => {
          const q = put(e, s, i);
          return q && q.ate.flat().length > s.ate.flat().length;
        });
        if (eats.length) l = eats;
      }
      const q = put(e, s, l[Math.floor(r() * l.length)]);
      if (!q || (lost(e, q) && !won(e, q))) break;
      s = q;
    }
    if (won(e, s)) n++;
  }
  return n / games;
};
/** How often somebody gets through who thinks two plates ahead: eats as much as possible, with as few plates left on the belt. */
export const thoughtful = (e: Evening, games: number) => {
  const r = random(23),
    good = (s: State) => s.ate.reduce((n, a) => n + a.length, 0) * 2 - s.on.filter(Boolean).length,
    ahead = (s: State, deep: number): number => {
      if (won(e, s)) return 1000;
      if (lost(e, s)) return -1000;
      let best = good(s);
      if (deep)
        for (let i = 0; i < e.rows.length; i++) {
          const q = put(e, s, i);
          if (q) best = Math.max(best, ahead(q, deep - 1) - 0.4);
        }
      return best;
    };
  let n = 0;
  for (let g = 0; g < games; g++) {
    let s = begin(e);
    while (!won(e, s) && !lost(e, s)) {
      let best: State[] = [],
        bv = -Infinity;
      for (let i = 0; i < e.rows.length; i++) {
        const q = put(e, s, i);
        if (!q) continue;
        const v = ahead(q, 2);
        if (v > bv + 0.01) {
          bv = v;
          best = [q];
        } else if (v > bv - 0.01) best.push(q);
      }
      if (!best.length) break;
      s = best[Math.floor(r() * best.length)];
    }
    if (won(e, s)) n++;
  }
  return n / games;
};
/** How good an evening is, when somebody who thinks should get through this often at the first try. */
export const judge = (e: Evening, goal: number, hasty: number) => {
  const a = solve(e);
  if (!a || a.ways < 3) return null;
  const careful = luck(e, 80, true);
  if (careful > hasty + 0.12) return null;
  const any = luck(e, 60, false),
    think = thoughtful(e, 12),
    w = Math.log10(a.ways);
  return {
    ...a,
    any,
    careful,
    think,
    v:
      10 -
      Math.abs(think - goal) * 6 -
      Math.abs(careful - hasty) * 6 -
      any * 8 -
      Math.max(0, 1.3 - w) * 2 -
      Math.max(0, w - 3.5) +
      Math.min(1.5, a.dead / 300),
  };
};
