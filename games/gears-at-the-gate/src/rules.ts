// The machine: pegs in a triangle pattern, two sizes of gears, and what turns how fast. No page in here.
import type { Device } from "./fight.ts";
/** small: radius 1. big: radius 3. double: a big one with a small one in front, on the same axle. */
export type Kind = "small" | "big" | "double";
export interface Gear {
  kind: Kind;
  at: number;
}
export interface Peg {
  x: number;
  y: number;
}
/** Something the machine drives. */
export interface End {
  name: Device;
  at: number;
  /** The gear that sits on it for good, or none: then the player chooses one. */
  kind?: Kind;
  /** 1 like the hands of a clock, -1 against them, 0 if both are fine. */
  way: number;
  /** It moves only with so much strength, 1 is the strength of the crank. */
  heavy: number;
}
export interface Board {
  w: number;
  h: number;
  pegs: Peg[];
  stones: Peg[];
  /** Where there is no peg, _ in the map. */
  gaps: Peg[];
  /** One, or two: the second one is turned the other way round. */
  cranks: Gear[];
  rusty: Gear[];
  /** Two rusty wheels with a belt around them: the pegs they sit on. */
  belts: [number, number][];
  ends: End[];
  box: Record<Kind, number>;
}
export const RADIUS: Record<Kind, number> = { small: 1, big: 3, double: 3 };
export const ROW = Math.sqrt(3);
const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
export const far = (a: Peg, b: Peg) => Math.hypot(a.x - b.x, a.y - b.y);

/** How two gears meet: the radius with which each of them works, or null if they don't touch. */
export const meet = (a: Kind, b: Kind, d: number): [number, number] | null => {
  if (near(d, RADIUS[a] + RADIUS[b])) return [RADIUS[a], RADIUS[b]];
  /* a big gear close to a double sits on its little wheel */
  if (near(d, 4) && a === "double" && b === "big") return [1, 3];
  if (near(d, 4) && a === "big" && b === "double") return [3, 1];
  return null;
};
export const clash = (a: Kind, b: Kind, d: number) => d < RADIUS[a] + RADIUS[b] - 0.01 && !meet(a, b, d);

/** The map: two characters for a peg, every second row half a step to the right.
    . peg, # stone, c C crank small or big, k K the second crank, s S rusty gear small or big, 1 to 4 an end, _ no peg.
    a A the two wheels of a belt, small or big, b B those of a second belt. */
export const board = (
  rows: string[],
  ends: { name: Device; kind?: Kind; way?: number; heavy?: number }[],
  box: Partial<Record<Kind, number>>,
): Board => {
  const b: Board = {
    w: Math.max(...rows.map((r, i) => r.trimEnd().length * 2 - 1 + (i % 2))) + 1,
    h: (rows.length - 1) * ROW + 2,
    pegs: [],
    stones: [],
    gaps: [],
    cranks: [],
    rusty: [],
    belts: [],
    ends: [],
    box: { small: 0, big: 0, double: 0, ...box },
  };
  const round: number[][] = [[], []];
  rows.forEach((r, j) =>
    [...r].forEach((c, i) => {
      const p = { x: 1 + i * 2 + (j % 2), y: 1 + j * ROW };
      if (c === "#") b.stones.push(p);
      if (c === "_") b.gaps.push(p);
      if (!".cCkKsSDaAbB1234".includes(c)) return;
      const at = b.pegs.push(p) - 1;
      if ("cC".includes(c)) b.cranks[0] = { kind: c === "c" ? "small" : "big", at };
      if ("kK".includes(c)) b.cranks[1] = { kind: c === "k" ? "small" : "big", at };
      if (c === "s" || c === "S" || c === "D")
        b.rusty.push({ kind: c === "s" ? "small" : c === "S" ? "big" : "double", at });
      const belt = "ab".indexOf(c.toLowerCase());
      if (belt >= 0) {
        b.rusty.push({ kind: c < "a" ? "big" : "small", at });
        round[belt].push(at);
      }
      if (c >= "1" && c <= "4") b.ends[+c - 1] = { way: 0, heavy: 0, ...ends[+c - 1], at };
    }),
  );
  for (const [p, q] of round) if (q !== undefined) b.belts.push([p, q]);
  return b;
};
/** How much faster one gear turns another, below zero for the other way round, 0 if it doesn't. A belt turns both its wheels alike. */
export const drives = (b: Board, from: Gear, to: Gear) => {
  if (b.belts.some((l) => l.includes(from.at) && l.includes(to.at))) return 1;
  const m = meet(from.kind, to.kind, far(b.pegs[from.at], b.pegs[to.at]));
  return m ? -m[0] / m[1] : 0;
};

/** Everything that sits on the board. */
export const allOf = (b: Board, mine: Gear[]): Gear[] => [
  ...b.cranks,
  ...b.rusty,
  ...b.ends.flatMap((e) => (e.kind ? [{ kind: e.kind, at: e.at }] : [])),
  ...mine,
];
/** What keeps a gear from sitting there, next to what sits there already. */
export const obstacle = (b: Board, all: Gear[], g: Gear) => {
  const p = b.pegs[g.at],
    r = RADIUS[g.kind];
  if (p.x < r - 0.01 || p.y < r - 0.01 || p.x > b.w - r + 0.01 || p.y > b.h - r + 0.01) return "edge";
  if (b.stones.some((s) => far(s, p) <= r + 0.6)) return "stone";
  if (all.some((o) => o.at === g.at || clash(o.kind, g.kind, far(b.pegs[o.at], p)))) return "gear";
  return "";
};
export const fits = (b: Board, all: Gear[], g: Gear) => !obstacle(b, all, g);
export interface Run {
  /** The speed of every gear, 0 for one that hangs on nothing. The crank has 1, the second one -1. */
  speed: number[];
  /** Gears that want to turn two ways at once, in a ring or between two cranks. Nothing turns then. */
  stuck: number[];
  /** Ends that are too heavy. Nothing turns then either. */
  heavy: number[];
  /** wrong: it turns, but not the way it should. */
  ends: ("still" | "wrong" | "heavy" | "good")[];
  /** How fast every end turns, 0 while the machine is stuck or too heavy, and for a bow that would unwind. */
  drive: number[];
}
export const run = (b: Board, mine: Gear[]): Run => {
  const all = allOf(b, mine),
    speed = all.map(() => 0),
    from = all.map(() => -1),
    list = b.cranks.map((_, i) => i);
  b.cranks.forEach((_, i) => (speed[i] = i ? -1 : 1));
  let stuck: number[] = [];
  for (const i of list)
    for (let k = 0; k < all.length; k++) {
      if (k === i || k === from[i]) continue;
      const m = drives(b, all[i], all[k]);
      if (!m) continue;
      const v = speed[i] * m;
      if (!speed[k]) {
        speed[k] = v;
        from[k] = i;
        list.push(k);
      } else if (!near(speed[k] / v, 1) && !stuck.length) {
        /* the ring: both ways back to where they part */
        const up = (n: number) => {
            const l = [n];
            while (from[l[l.length - 1]] >= 0) l.push(from[l[l.length - 1]]);
            return l;
          },
          x = up(i),
          y = up(k),
          top = x.find((n) => y.includes(n)) ?? -1;
        /* or the whole row from one crank to the other */
        stuck = top < 0 ? [...x, ...y] : [...x.slice(0, x.indexOf(top) + 1), ...y.slice(0, y.indexOf(top))];
      }
    }
  const at = b.ends.map((e) => all.findIndex((g) => g.at === e.at)),
    ends = b.ends.map((e, k) => {
      const v = at[k] < 0 ? 0 : speed[at[k]];
      if (!v) return "still";
      if (e.heavy && 1 / Math.abs(v) < e.heavy - 0.01) return "heavy";
      return e.way && Math.sign(v) !== e.way ? "wrong" : "good";
    }),
    heavy = ends.flatMap((e, i) => (e === "heavy" ? [i] : [])),
    dead = stuck.length > 0 || heavy.length > 0;
  return {
    speed,
    stuck,
    heavy,
    ends,
    drive: b.ends.map((e, k) => (dead || at[k] < 0 || (ends[k] === "wrong" && e.name === "bow") ? 0 : speed[at[k]])),
  };
};
