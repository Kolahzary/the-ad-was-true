// The fight on top of the crowd: archers, drummers and dragons on ten squares, a coin for everybody they hit, and a gate behind them. No
// drawing in here and no luck, so a level can be played by the test as well.
import { Crowd, DT, stakes, type Field, type Point } from "./crowd.ts";
export { DT };
export type Kind = "archer" | "drummer" | "dragon";
/** plain; shield: ordinary arrows bounce off from ahead; quick: runs ahead; hammer: goes straight on, through wood too. */
export type Man = "plain" | "shield" | "quick" | "hammer";
export interface Level extends Omit<Field, "strong"> {
  id: string;
  name: string;
  /** What is new here, said while one draws. */
  hint: string;
  faster?: number;
  wood: number;
  strong?: number;
  start: [Kind, number, number?][];
  /** Who is for sale. "wood" is new wood in the middle of the fight. */
  cards: (Kind | "wood")[];
  /** Special men: which kind, from which to which number in the crowd (0 stands in front), and every how many. */
  men?: [Man, number, number, number][];
  /** Squares nobody can stand on. */
  closed?: number[];
  coin?: number;
}
export interface Fighter {
  kind: Kind;
  q: number;
  rank: number;
  wait: number;
}
export type Event =
  | { k: "shot"; q: number; i: number; rank: number }
  | { k: "hit"; i: number; x: number; z: number; burnt: boolean }
  | { k: "hurt"; i: number; x: number; z: number }
  | { k: "burst"; x: number; z: number }
  | { k: "breath"; q: number }
  | { k: "embers"; n: number; x: number; z: number }
  | { k: "out"; n: number }
  | { k: "gate"; n: number }
  | { k: "bought"; kind: Kind; q: number }
  | { k: "merged"; q: number; from: number; kind: Kind; rank: number }
  | { k: "moved"; a: number; b: number }
  | { k: "wood" }
  | { k: "built"; line: number };
export interface Arrow {
  i: number;
  from: number;
  t: number;
  rank: number;
  x: number;
  z: number;
}
export interface Flame {
  id: number;
  x: number;
  z: number;
  dx: number;
  dz: number;
  t: number;
  q: number;
}
export interface Game {
  l: Level;
  s: Crowd;
  kind: Man[];
  hp: Uint8Array;
  coins: number;
  gate: number;
  on: (Fighter | null)[];
  air: Arrow[];
  fire: Flame[];
  ev: Event[];
  hit: number;
  over: "" | "won" | "lost";
  why: "" | "shut" | "broken" | "purse" | "shields" | "hammer" | "wide" | "few" | "wet" | "cold" | "out";
  bought: number;
  /** Wood that is left in the hand, in metres. */
  wood: number;
  /** Used in all. */
  used: number;
  /** Arrows on their way to somebody. */
  aimed: Uint8Array;
  /** The flame that burnt him last: one flame hurts once. */
  burnt: Uint16Array;
  /** The fires on the ground: how long until the next one, how many it has taken, and how long it burnt for nobody while they went by. */
  embers: { wait: number; took: number; idle: number }[];
  /** Who came through: how many of each kind. */
  passed: Record<Man, number>;
  walls: Point[][];
}
/** Five squares in front, five behind. */
export const SQUARES = Array.from({ length: 10 }, (_, i) => ({ x: ((i % 5) - 2) * 2.02, z: i < 5 ? 3.35 : 5.3 }));
export const GATE = 20,
  COIN = 5,
  RANGE = 15,
  PRICES: Record<Kind | "wood", number> = { archer: 60, drummer: 300, dragon: 1200, wood: 120 },
  /** Every archer makes the next one dearer. */
  MORE = 15,
  /** How much wood one gets for it. */
  BUNDLE = 10,
  TOP = 3,
  /** Rising takes a moment, and then nobody shoots there. */
  RISE = 1.6,
  FLY = 0.35,
  /** Seen from the archer, a shield covers whoever comes more from ahead than this. */
  FLANK = 1.1;
/** What a rank does. An archer of rank 2 shoots through three in a row, one of rank 3 a fire arrow into the middle of them, but each of them
    more slowly: in the thick of the crowd they are worth the two they were made of. What merging brings is room, and a way past the shields. */
export const ARCHER: { wait: number; far: number; most: number; along?: number }[] = [
    { wait: 0, far: 0, most: 0 },
    { wait: 0.8, far: 0, most: 1 },
    { wait: 1.5, far: 3, most: 6, along: 5 },
    { wait: 1.7, far: 5, most: 10, along: 1.35 },
  ],
  BEAT = [0, 1.2, 2.2, 3.2],
  BREATH = [0, 9, 5.4, 3.4];

const LIFE: Record<Man, number> = { plain: 1, shield: 1, quick: 1, hammer: 8 };
/** Where no stake holds. */
export const holes = (l: Level) => [...(l.embers ?? []), ...(l.ponds ?? [])];
export const begin = (l: Level, lines: Point[][] = []): Game => {
  let left = l.wood;
  const walls = lines.map((q) => {
      const o = stakes(q, left, l.stream, holes(l));
      left -= o.used;
      return o.list;
    }),
    s = new Crowd({ ...l, strong: l.strong ?? 24 }, walls),
    kind: Man[] = Array(l.n).fill("plain");
  for (const [k, a, b, every] of l.men ?? []) for (let i = a; i < Math.min(b, l.n); i += every) kind[i] = k;
  const hp = Uint8Array.from(kind, (k) => LIFE[k]);
  kind.forEach((k, i) => {
    if (k === "quick") s.pace[i] = 1.9;
    if (k === "hammer") {
      s.straight[i] = 1;
      s.weight[i] = 14;
      s.pace[i] = 0.9;
    }
  });
  const g: Game = {
    l,
    s,
    kind,
    hp,
    coins: 0,
    gate: GATE,
    on: Array(10).fill(null),
    air: [],
    fire: [],
    ev: [],
    hit: 0,
    over: "",
    why: "",
    bought: 0,
    wood: 0,
    used: l.wood - left,
    aimed: new Uint8Array(l.n),
    burnt: new Uint16Array(l.n),
    embers: (l.embers ?? []).map(() => ({ wait: 0, took: 0, idle: 0 })),
    passed: { plain: 0, shield: 0, quick: 0, hammer: 0 },
    walls,
  };
  for (const [k, q, rank] of l.start) put(g, k, q, rank);
  return g;
};
const put = (g: Game, kind: Kind, q: number, rank = 1, wait = 0.3 + q * 0.13) => (g.on[q] = { kind, q, rank, wait });
export const price = (g: Game, kind: Kind | "wood") => PRICES[kind] + (kind === "archer" ? MORE * g.bought : 0);
export const fits = (a: Fighter | null, b: Fighter | null) =>
  !!a && !!b && a !== b && a.kind === b.kind && a.rank === b.rank && a.rank < TOP;
export const open = (g: Game, q: number) => !g.l.closed?.includes(q);
const rise = (g: Game, q: number, from = -1) => {
  const u = g.on[q]!;
  put(g, u.kind, q, u.rank + 1, RISE);
  g.ev.push({ k: "merged", q, from, kind: u.kind, rank: u.rank + 1 });
};
/** Two become one of the next rank, on the square of the second. */
export const merge = (g: Game, a: number, b: number) => {
  if (g.over || !fits(g.on[a], g.on[b])) return false;
  g.on[a] = null;
  rise(g, b, a);
  return true;
};
const NEAR = [2, 1, 3, 0, 4, 7, 6, 8, 5, 9],
  BEHIND = [7, 6, 8, 5, 9, 2, 1, 3, 0, 4];
export interface Room {
  q: number;
  /** Somebody stands there and takes him in. */
  takes?: boolean;
  /** Whoever stands there goes to this one first. */
  pair?: number;
}
/** Where a new fighter can go: a free square, somebody who takes him in, or a pair that makes room for him. */
export const room = (g: Game, kind: Kind): Room | null => {
  const free = (kind === "archer" ? NEAR : BEHIND).find((q) => !g.on[q] && open(g, q));
  if (free !== undefined) return { q: free };
  const takes = g.on.findIndex((u) => u?.kind === kind && u.rank === 1);
  if (takes >= 0) return { q: takes, takes: true };
  for (const own of [true, false])
    for (let r = 1; r < TOP; r++)
      for (let a = 9; a >= 0; a--) {
        const u = g.on[a];
        if (!u || u.rank !== r || (u.kind === kind) !== own) continue;
        const b = g.on.findIndex((o) => fits(u, o));
        if (b >= 0) return { q: a, pair: b };
      }
  return null;
};
/** Can this one be let go on that square? 2: he makes somebody rise there. */
export const lands = (g: Game, kind: Kind, q: number): 0 | 1 | 2 => {
  const u = g.on[q];
  return !open(g, q) ? 0 : !u ? 1 : u.kind === kind && u.rank === 1 ? 2 : 0;
};
/** q: a certain square. Without it the game finds one. */
export const buy = (g: Game, kind: Kind, q?: number) => {
  const p = price(g, kind);
  if (g.over || g.coins < p) return false;
  const way = q === undefined ? 0 : lands(g, kind, q),
    to: Room | null = q === undefined ? room(g, kind) : way ? { q, takes: way === 2 } : null;
  if (!to) return false;
  if (to.pair !== undefined) merge(g, to.q, to.pair);
  g.coins -= p;
  if (kind === "archer") g.bought++;
  if (to.takes) rise(g, to.q);
  else {
    put(g, kind, to.q);
    g.ev.push({ k: "bought", kind, q: to.q });
  }
  return true;
};
/** Somebody goes to another square, and whoever stands there comes back. Two that fit become one. */
export const move = (g: Game, a: number, b: number) => {
  const u = g.on[a],
    v = g.on[b];
  if (g.over || !u || a === b || !open(g, b)) return false;
  if (fits(u, v)) return merge(g, a, b);
  g.on[b] = u;
  u.q = b;
  g.on[a] = v;
  if (v) v.q = a;
  g.ev.push({ k: "moved", a, b });
  return true;
};
/** New wood for the middle of the fight. */
export const chop = (g: Game) => {
  if (g.over || g.coins < PRICES.wood) return false;
  g.coins -= PRICES.wood;
  g.wood += BUNDLE;
  g.ev.push({ k: "wood" });
  return true;
};
/** One more wall while they come, as long as the bought wood lasts. */
export const wall = (g: Game, line: Point[]) => {
  const o = stakes(line, g.wood, g.l.stream, holes(g.l));
  if (g.over || o.list.length < 2) return false;
  g.wood = Math.max(0, g.wood - o.used);
  g.used += o.used;
  g.s.add(o.list);
  g.walls.push(o.list);
  g.ev.push({ k: "built", line: g.walls.length - 1 });
  return true;
};
export const beside = (a: number, b: number) =>
  a !== b && Math.abs((a % 5) - (b % 5)) <= 1 && Math.abs(((a / 5) | 0) - ((b / 5) | 0)) <= 1;
/** How much faster the drums beside this square make somebody. */
export const drums = (g: Game, q: number) =>
  g.on.reduce((n, o) => n + (o?.kind === "drummer" && beside(o.q, q) ? BEAT[o.rank] : 0), 0);

const hurt = (g: Game, i: number, n: number, burnt = false) => {
  const { s } = g;
  if (!s.on[i]) return;
  if (g.hp[i] > n) {
    g.hp[i] -= n;
    g.ev.push({ k: "hurt", i, x: s.x[i], z: s.z[i] });
    return;
  }
  g.hp[i] = 0;
  s.on[i] = 0;
  g.hit++;
  g.coins += (g.l.coin ?? COIN) * (g.kind[i] === "hammer" ? 6 : 1);
  g.ev.push({ k: "hit", i, x: s.x[i], z: s.z[i], burnt });
};
/** An arrow lands: rank 2 goes on through the next two behind him, rank 3 burns those close by. */
const land = (g: Game, a: Arrow) => {
  const { s } = g,
    x = s.x[a.i],
    z = s.z[a.i];
  if (g.aimed[a.i]) g.aimed[a.i]--;
  hurt(g, a.i, a.rank);
  if (a.rank === 1) return;
  const l = Math.hypot(x - a.x, z - a.z) || 1,
    dx = (x - a.x) / l,
    dz = (z - a.z) / l,
    near: [number, number][] = [];
  for (let i = 0; i < s.n; i++) {
    if (!s.on[i] || i === a.i) continue;
    const X = s.x[i] - x,
      Z = s.z[i] - z;
    if (a.rank === 2) {
      const along = X * dx + Z * dz;
      if (along > 0 && along < ARCHER[2].along! && Math.abs(X * dz - Z * dx) < 0.42) near.push([along, i]);
    } else {
      const d = Math.hypot(X, Z);
      if (d < ARCHER[3].along!) near.push([d, i]);
    }
  }
  near.sort((p, q) => p[0] - q[0]);
  for (const [, i] of near.slice(0, ARCHER[a.rank].most - 1)) hurt(g, i, a.rank, a.rank === 3);
  if (a.rank === 3) g.ev.push({ k: "burst", x, z });
};
/** Does the shield stop an ordinary arrow from this square? */
export const covered = (g: Game, q: number, i: number) =>
  g.kind[i] === "shield" && Math.abs(g.s.x[i] - SQUARES[q].x) <= FLANK * Math.abs(g.s.z[i] - SQUARES[q].z);
/** Those who are furthest, the first one first. */
const front = (g: Game) => {
  const { s } = g,
    all: number[] = [];
  for (let i = 0; i < s.n; i++) if (s.on[i] && g.aimed[i] < g.hp[i] && s.z[i] > -22) all.push(i);
  let some = all;
  if (all.length > 90) {
    const z = new Float32Array(all.length);
    for (let i = 0; i < all.length; i++) z[i] = s.z[all[i]];
    z.sort();
    const least = z[z.length - 90];
    some = all.filter((i) => s.z[i] >= least);
  }
  return some.sort((a, b) => s.z[b] - s.z[a]);
};
/** Does this fire still burn? */
export const burning = (g: Game, n: number) => g.embers[n].took < (g.l.embers![n].lasts ?? Infinity);
/** Each fire takes the dry one nearest to its middle, and then needs a moment. */
const embers = (g: Game) => {
  const { s, l } = g;
  l.embers?.forEach((f, n) => {
    const o = g.embers[n];
    if (!burning(g, n) || (o.wait -= DT) > 0) return;
    let best = -1,
      by = false,
      d = f.r;
    for (let i = 0; i < s.n; i++) {
      by ||= !!s.on[i] && s.z[i] > f.z + f.r;
      if (!s.on[i] || s.wet[i] || Math.abs(s.z[i] - f.z) >= d) continue;
      const q = Math.hypot(s.x[i] - f.x, s.z[i] - f.z);
      if (q >= d) continue;
      d = q;
      best = i;
    }
    if (best < 0) {
      o.wait = 0;
      if (by) o.idle += DT;
      return;
    }
    o.wait += 1 / f.takes;
    o.took++;
    g.ev.push({ k: "embers", n, x: s.x[best], z: s.z[best] });
    hurt(g, best, 2, true);
    if (!burning(g, n)) g.ev.push({ k: "out", n });
  });
};
let flames = 0;
export const step = (g: Game) => {
  if (g.over) return;
  const { s, l } = g,
    was = s.through;
  s.speed = l.speed * (1 + (l.faster ?? 0) * s.t);
  s.step();
  if (s.through > was) {
    g.gate -= s.through - was;
    g.ev.push({ k: "gate", n: s.through - was });
  }
  embers(g);
  let list: number[] | null = null;
  for (const u of g.on) {
    if (!u || u.kind === "drummer") continue;
    u.wait -= DT * (1 + drums(g, u.q));
    if (u.wait > 0) continue;
    const me = SQUARES[u.q];
    list ??= front(g);
    if (u.kind === "archer") {
      const far = RANGE + ARCHER[u.rank].far;
      let best = -1,
        d = 1e9;
      for (const i of list) {
        if (g.aimed[i] >= g.hp[i]) continue;
        const e = Math.hypot(s.x[i] - me.x, s.z[i] - me.z),
          q = e - s.z[i] * 0.3;
        if (q >= d || e >= far || (u.rank === 1 && covered(g, u.q, i))) continue;
        d = q;
        best = i;
      }
      if (best < 0) {
        u.wait = 0.1;
        continue;
      }
      g.aimed[best]++;
      u.wait += ARCHER[u.rank].wait;
      g.air.push({ i: best, from: u.q, t: FLY, rank: u.rank, x: me.x, z: me.z });
      g.ev.push({ k: "shot", q: u.q, i: best, rank: u.rank });
    } else {
      if (!list.length || s.z[list[0]] < -7) {
        u.wait = 0.1;
        continue;
      }
      const m = list.slice(0, 24),
        x = m.reduce((a, i) => a + s.x[i], 0) / m.length - me.x,
        z = m.reduce((a, i) => a + s.z[i], 0) / m.length - me.z,
        d = Math.hypot(x, z);
      u.wait += BREATH[u.rank];
      g.fire.push({ id: (flames = (flames % 60000) + 1), x: me.x, z: me.z, dx: x / d, dz: z / d, t: 0, q: u.q });
      g.ev.push({ k: "breath", q: u.q });
    }
  }
  for (const a of g.air) if ((a.t -= DT) <= 0) land(g, a);
  g.air = g.air.filter((a) => a.t > 0);
  for (const f of g.fire) {
    f.t += DT;
    const far = 2 + f.t * 9;
    for (let i = 0; i < s.n; i++) {
      if (!s.on[i] || g.burnt[i] === f.id) continue;
      const x = s.x[i] - f.x,
        z = s.z[i] - f.z,
        along = x * f.dx + z * f.dz;
      if (along <= 0 || along >= far || along <= far - 3 || Math.abs(x * f.dz - z * f.dx) >= 0.6 + along * 0.09)
        continue;
      g.burnt[i] = f.id;
      hurt(g, i, 5, true);
    }
  }
  g.fire = g.fire.filter((f) => f.t < 1.6);
  if (g.gate <= 0) {
    g.gate = 0;
    g.over = "lost";
    g.why = why(g);
  } else if (g.hit + s.through >= s.n || s.t > 240) g.over = "won"; /* whoever is still out there then has given up */
};
/** Why the fires didn't take those who came as far as the archers. */
const pastFire = ({ s, hp }: Game) => {
  let wet = 0,
    by = 0;
  for (let i = 0; i < s.n; i++)
    if (hp[i] && s.z[i] > -4) {
      by++;
      if (s.wet[i]) wet++;
    }
  return wet > by * 0.4 ? "wet" : "cold";
};
/** What went wrong, for the card after a loss. */
const why = (g: Game): Game["why"] => {
  const { s } = g;
  if (s.angry) return "shut";
  const past = g.l.embers ? pastFire(g) : "";
  if (past && g.embers.every((_, n) => !burning(g, n))) return "out";
  /* they walked past every fire longer than through it */
  if (past && g.embers.every((o, n) => o.idle > o.took / g.l.embers![n].takes)) return past;
  if (g.kind.some((k, i) => k === "hammer" && s.on[i]) && s.broken > 2) return "hammer";
  if (s.broken > 3) return "broken";
  if (g.coins >= price(g, "archer") * 2) return "purse";
  /* three squares and more are empty, though there would have been somebody for them */
  const stand = g.on.filter(Boolean).length,
    room = g.on.filter((u, q) => !u && open(g, q)).length;
  if (room >= 3 && g.bought + g.l.start.length >= stand * 2) return "few";
  let shields = 0,
    here = 0;
  for (let i = 0; i < s.n; i++)
    if (s.on[i] && s.z[i] > -4) {
      here++;
      if (g.kind[i] === "shield") shields++;
    }
  if (shields > here * 0.5 && !past) return "shields";
  return past || "wide";
};
/** Three stars if nobody reached the gate, two if at least half of it stands. */
export const starsOf = (g: Game) => (g.over !== "won" ? 0 : g.gate >= GATE ? 3 : g.gate >= GATE / 2 ? 2 : 1);
