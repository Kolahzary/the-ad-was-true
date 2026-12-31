// Simulated players: how somebody draws, and how somebody buys. For finding the numbers of a level and for the test.
import type { Point } from "./crowd.ts";
import {
  begin,
  beside,
  buy,
  chop,
  fits,
  merge,
  open,
  price,
  step,
  wall,
  type Game,
  type Kind,
  type Level,
} from "./rules.ts";
export const line = (...p: Point[]): Point[] => {
  const o: Point[] = [];
  for (let i = 1; i < p.length; i++)
    for (let k = 0; k < 20; k++)
      o.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / 20, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / 20]);
  o.push(p.at(-1)!);
  return o;
};
/** The same on both sides. */
export const both = (...p: Point[]): Point[][] => [line(...p), line(...p.map(([x, z]): Point => [-x, z]))];
/** A funnel that ends in a gap so wide. */
export const funnel = (wide: number, top = -12.5, end = 0): Point[][] =>
  both([-9.5, top], [-wide / 2, end - 2.5], [-wide / 2, end]);
/** A hand that trembles: every point up to so far beside where it should be. */
export const shaky = (w: Point[][], much: number, seed = 1): Point[][] => {
  let s = seed * 7919 + 13;
  const r = () => ((((s = (s * 16807) % 2147483647) - 1) / 2147483646 - 0.5) * 2 * much) as number;
  return w.map((l) => l.map(([x, z]): Point => [x + r(), z + r()]));
};
/** What somebody draws who does not think, on every level. */
export const LAZY: Record<string, Point[][]> = {
  nothing: [],
  tiny: [line([-2, -3], [2, -3])],
  "shut it": [line([-7.4, -7.5], [7.4, -7.5])],
};
export type Hand = (g: Game) => void;
const count = (g: Game, k: Kind) => g.on.filter((u) => u?.kind === k).length,
  strong = (g: Game) => g.on.filter((u) => u?.kind === "archer" && u.rank > 1).length,
  full = (g: Game) => g.on.every((u, q) => u || !open(g, q)),
  drum = (g: Game, q: number) => g.on.some((u) => u?.kind === "drummer" && beside(u.q, q)),
  middle = (q: number) => Math.abs((q % 5) - 2) + (q > 4 ? 0.5 : 0),
  pairs = (g: Game) => {
    const o: [number, number][] = [];
    for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (fits(g.on[a], g.on[b])) o.push([a, b]);
    return o;
  };
/** Merges so many early, then only when every square is taken. where: how good a pair is. */
const careful =
  (where: (g: Game, a: number, b: number) => number, early: number): Hand =>
  (g) => {
    const f = full(g);
    if (f || strong(g) < early) {
      const o = pairs(g).filter(([, b]) => f || g.on[b]!.kind === "archer"),
        v = ([a, b]: [number, number]) => where(g, a, b) + (g.on[b]!.rank === 1 ? 5 : 0);
      if (o.length && (!f || g.coins >= price(g, "archer"))) merge(g, ...o.sort((p, q) => v(q) - v(p))[0]);
    }
    buy(g, "archer");
  };
const byDrum = (g: Game, a: number, b: number) => (drum(g, b) ? 3 : 0) - (drum(g, a) ? 1 : 0) - middle(b) * 0.1;
export const HANDS: Record<string, Hand> = {
  never: () => {},
  "no merging": (g) => {
    if (!full(g)) buy(g, "archer");
  },
  "at once": (g) => {
    const p = pairs(g)[0];
    if (p) merge(g, ...p);
    buy(g, "archer");
  },
  "card only": (g) => void buy(g, "archer"),
  "for the dragon": (g) => void buy(g, "dragon"),
  "at the edge": careful((_, a, b) => middle(b) - middle(a), 0),
  "in the middle": careful((_, a, b) => middle(a) - middle(b), 0),
  "2 in the middle": careful((_, a, b) => middle(a) - middle(b), 2),
  "2 by the drum": careful(byDrum, 2),
  "full, by the drum": careful(byDrum, 0),
  /** Six archers, a drummer behind the middle, then more archers, and a dragon when there is money. */
  mixed: (g) => {
    if (count(g, "archer") >= 6 && !count(g, "drummer") && g.l.cards.includes("drummer")) {
      if (g.on[7]?.kind === "archer") return void buy(g, "drummer");
      return void buy(g, "drummer", 7);
    }
    if (g.coins >= price(g, "dragon") && g.l.cards.includes("dragon") && count(g, "dragon") < 2)
      return void buy(g, "dragon");
    careful(byDrum, 0)(g);
  },
};
/** Also builds: one wall after the other as soon as there is wood for it, and wood comes first, once there are six archers. */
export const builder =
  (walls: Point[][], then: Hand): Hand =>
  (g) => {
    const next = walls[g.walls.length - (g as Game & { first?: number }).first!];
    if (!next || count(g, "archer") < 5) return then(g);
    let far = 0;
    for (let i = 1; i < next.length; i++) far += Math.hypot(next[i][0] - next[i - 1][0], next[i][1] - next[i - 1][1]);
    if (g.wood >= far - 0.5) wall(g, next);
    else chop(g);
  };
export interface Played {
  g: Game;
  /** The longest time in which nothing could be bought. */
  idle: number;
}
/** Plays a level to its end. Looks twice a second. */
export const play = (l: Level, walls: Point[][], hand: Hand): Played => {
  const g = begin(l, walls);
  (g as Game & { first?: number }).first = g.walls.length;
  let last = 0,
    idle = 0,
    n = 0;
  while (!g.over) {
    if (n++ % 15 === 0) {
      if (l.cards.some((k) => g.coins >= price(g, k))) {
        idle = Math.max(idle, g.s.t - last);
        last = g.s.t;
      }
      hand(g);
    }
    step(g);
    g.ev.length = 0;
  }
  return { g, idle: Math.max(idle, g.s.t - last) };
};
