// The last chest, rules only: no drawing, no luck, fixed step. x to the right, z towards the viewer, metres.
import { LINES, type Line } from "./roads.ts";
export const DT = 1 / 30,
  GAP = 0.7,
  LANES = 10,
  RUN = 5.2,
  REACH = 1.3;
export type Where = "bridge" | "snail" | "fork";
export type Spot = [number, number];
/** x, z and the way he looks, every tenth of a metre. */
interface Track {
  at: Float32Array;
  len: number;
}
const FINE = 10;
/** A road with a track for every man abreast, each with its own length. Along the inner edge a free strip: there run those who have been at the chest, and those who are in a hurry. */
export interface Road {
  tracks: Track[];
  /** Which way a track belongs to. */ way: number[];
  /** The free strip of every way. */ free: number[];
  /** The track over the ladder. */ short: number;
  lines: Line[];
  brook: Line;
  chest: Spot;
  door: Spot;
  /** Where the watchman may be: x from and to, z from and to. */ room: [number, number, number, number];
  /** Where he lands when they throw him out. */ home: [number, number, number, number][];
}
const track = (W: Line, u: number, free: boolean): Track => {
  const p = W.map(([x, z, w], i): Spot => {
      const a = W[Math.max(0, i - 3)],
        b = W[Math.min(W.length - 1, i + 3)],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [x - ((b[1] - a[1]) / d) * u * (w - 0.3), z + ((b[0] - a[0]) / d) * u * (w - 0.3)];
    }),
    s = [0],
    tight = W[0][2] < 2 ? 1.3 : 2.6;
  for (let i = 1; i < p.length; i++)
    s.push(
      s[i - 1] +
        Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) /
          (free ? 1 : 1 + 0.45 * Math.max(0, Math.min(1, tight - W[i][2]))),
    );
  const len = s.at(-1)!,
    n = Math.ceil(len * FINE) + 2,
    at = new Float32Array(n * 3);
  for (let i = 0, a = 0; i < n; i++) {
    const m = Math.min(len, i / FINE);
    while (a < s.length - 2 && s[a + 1] < m) a++;
    const e = (m - s[a]) / (s[a + 1] - s[a] || 1),
      dx = p[a + 1][0] - p[a][0],
      dz = p[a + 1][1] - p[a][1];
    at.set([p[a][0] + dx * e, p[a][1] + dz * e, Math.atan2(dx, dz)], i * 3);
  }
  return { at, len };
};
const PLACE: Record<Where, Pick<Road, "chest" | "door" | "room" | "home">> = {
  bridge: { chest: [4.5, -7.9], door: [1.6, -11.6], room: [-7.6, 7.2, -14, 8.6], home: [[-2, 3, -9, 2.6]] },
  snail: { chest: [0, -2.2], door: [-2.3, -12.6], room: [-7.2, 7.2, -15, 7.6], home: [[-3.2, 3.2, -9, 2.6]] },
  fork: { chest: [0, -7.4], door: [-0.9, -11.2], room: [-7.2, 7.2, -14, 6.4], home: [[-3.5, 3.5, -10, 2.6]] },
};
const road = (k: Where): Road => {
  const { ways, brook, short } = LINES[k],
    tracks: Track[] = [],
    way: number[] = [],
    n = LANES / ways.length;
  /* the inner edge is on the other side where the road turns the other way */
  ways.forEach((W, w) => {
    const side = ways.length > 1 && w ? -1 : 1;
    for (let i = 0; i < n; i++) {
      tracks.push(track(W, side * (1 - (i / (n - 1)) * (n > 5 ? 1.62 : 1.5)), false));
      way.push(w);
    }
  });
  const free = ways.map((W, w) => {
    way.push(w);
    return tracks.push(track(W, ways.length > 1 && w ? 0.97 : -0.97, true)) - 1;
  });
  if (short) {
    tracks.push(track(short, 0, true));
    way.push(0);
  }
  return { tracks, way, free, short: short ? tracks.length - 1 : -1, lines: ways, brook, ...PLACE[k] };
};
export const ROADS: Record<Where, Road> = { bridge: road("bridge"), snail: road("snail"), fork: road("fork") };
/** Where somebody on this track is after so many metres: x, z and where he looks. Negative: still out of the picture. */
export const place = (r: Road, l: number, s: number): [number, number, number] => {
  const { at, len } = r.tracks[l];
  if (s <= 0) return [at[0], at[1] + s, 0];
  const u = Math.min(s, len) * FINE,
    i = Math.floor(u),
    e = u - i,
    k = i * 3;
  return [at[k] + (at[k + 3] - at[k]) * e, at[k + 1] + (at[k + 4] - at[k + 1]) * e, at[k + 2]];
};
const off = (W: Line, x: number, z: number, d: number) => {
  for (const [a, b, w] of W) {
    const e = Math.sqrt((a - x) ** 2 + (b - z) ** 2) - w;
    if (e < d) d = e;
  }
  return d;
};
/** How far a place is from the edge of the road or of the brook: under 0 on it. */
export const edge = (r: Road, x: number, z: number) => r.lines.reduce((d, W) => off(W, x, z, d), 1e9),
  brook = (r: Road, x: number, z: number) => off(r.brook, x, z, 1e9);

/** The neighbours one can hire. Crossbows: one bolt, one thief, quick and always first at those who run. The catapult: a wide burst into the dense crowd, slow, not close by, and whoever runs is gone when the stone comes down. The net hits nobody and holds everybody under it. The drummer makes those beside him faster. */
export type Kind = "bow" | "cat" | "net" | "drum";
export const HELP: Record<Kind, { wait: number; far: number; near: number; men: number }> = {
  bow: { wait: 1.2, far: 7.6, near: 0, men: 3 },
  cat: { wait: 3.1, far: 10.5, near: 3.2, men: 1 },
  net: { wait: 6.2, far: 8.6, near: 0, men: 2 },
  drum: { wait: 0.5, far: 6.2, near: 0, men: 1 },
};
/** What the second payment makes of them: five crossbows, a heavier stone, a wider net, a louder drum. */
export const MORE: Record<Kind, number> = { bow: 5 / 3, cat: 1.32, net: 1.3, drum: 1.25 },
  BURST = 1.45,
  FLY = 0.95,
  NET = 2,
  HOLD = 3.2,
  BEAT = 1.55;
/** His own crossbow: he shoots by himself when he stands still. */
export const GUN = { wait: 0.42, far: 7.5, aim: 0.22 };
/** A shield stops what comes from in front: so far to both sides, as a cosine. */
const FRONT = Math.cos((62 * Math.PI) / 180);
export interface Place {
  at: Spot;
  /** Where one pays for more of the same. */ by: Spot;
}
export interface Level {
  id: string;
  name: string;
  /** What is new, said before it begins. */ hint: string;
  /** What decides this night, for the card after a loss. Without it that card says the hint again. */ tip?: string;
  where: Where;
  /** How many come, all in all. */ men: number;
  /** How far down the road the first ones are. */ from: number;
  speed: number;
  faster: number;
  /** Gold in the chest. */ chest: number;
  /** What a runner takes. */ quick: number;
  purse: number;
  places: Place[];
  kinds: Kind[];
  /** What they cost. */ price: Partial<Record<Kind, number>>;
  /** The second payment: so many times the first. */ more: number;
  /** When somebody whistles, all of them run: when, how long, how much faster. */ rush?: [number, number, number][];
  /** Runners: when, and how many one after the other. */ runs?: [number, number][];
  /** The same over the ladder, each with a sack. */ ladder?: [number, number][];
  /** Every so many has a sack; 1: all. */ sacks?: number;
  /** Every so many has a shield. */ shields?: number;
  /** They take the side with fewer neighbours. */ sly?: boolean;
  /** So many are left when they lose heart. */ flee: number;
  /** Brought home for the third star. */ rich: number;
  hero: Spot;
}
/** One hand takes one piece and needs so long for it. Gold that lies there is picked up again by thieves who pass. */
const HAND = 1,
  GRAB = 0.8,
  LAST = 5,
  PULL = 4,
  ROLL = 6;
/** 0 in the crowd, 1 a runner without a sack, 2 back from the chest with gold, 3 over the ladder. */
export interface Man {
  id: number;
  l: number;
  s: number;
  k: 0 | 1 | 2 | 3;
  x: number;
  z: number;
  ox: number;
  oz: number;
  a: number;
  /** What is in his sack. */ gold: number;
  /** What he took out of the chest. */ loot: number;
  /** Seconds with his hands in the chest. */ grab: number;
  shield?: boolean;
  /** Seconds under a net, and until the next one holds him. */ held?: number;
  free?: number;
  dead?: boolean;
}
export interface Coin {
  x: number;
  z: number;
  t: number;
  /** Seconds under their feet. */ under: number;
  id: number;
  n: number;
  /** It comes from the chest and goes back there. */ chest?: boolean;
  /** From his own shot: it rolls to him. */ his?: boolean;
  gone?: boolean;
}
export interface Post extends Place {
  x: number;
  z: number;
  kind: Kind | null;
  rank: number;
  /** Paid so far, and for what. */ paid: number;
  wants: Kind | null;
  wait: number;
  next: number;
  /** Seconds until they are there. */ way: number;
}
export type Phase = "fight" | "flee" | "fetch";
export type Why = "purse" | "fast" | "ladder" | "side" | "shield" | "coins" | "chest";
export type Event =
  | { k: "hit"; m: Man; from: Spot; r: number }
  | { k: "clang"; x: number; z: number }
  | { k: "burst"; x: number; z: number; r: number; n: number }
  | { k: "netted"; x: number; z: number; r: number; n: number }
  | { k: "grab"; m: Man }
  | { k: "away"; m: Man }
  | { k: "back"; n: number; x: number; z: number }
  | { k: "pick"; x: number; z: number }
  | { k: "rush" }
  | { k: "runs" }
  | { k: "ladder" }
  | { k: "caught"; n: number }
  | { k: "coin"; x: number; z: number; n: number }
  | { k: "pay"; q: number }
  | { k: "hired"; q: number }
  | { k: "gun"; x: number; z: number; tx: number; tz: number }
  | { k: "bow"; q: number; i: number; x: number; z: number }
  | { k: "throw"; q: number; x: number; z: number; r: number }
  | { k: "net"; q: number; x: number; z: number; r: number }
  | { k: "drum"; q: number }
  | { k: "flee" }
  | { k: "fetch" };
interface Air {
  x: number;
  z: number;
  t: number;
  r: number;
  q: number;
  net?: boolean;
}
export const start = (l: Level) => {
  const r = ROADS[l.where],
    g = {
      l,
      r,
      t: 0,
      phase: "fight" as Phase,
      since: 0,
      lane: [] as Man[][],
      path: [] as Man[],
      coins: [] as Coin[],
      purse: l.purse,
      chest: l.chest,
      stock: l.men,
      runs: 0,
      climbs: 0,
      /** Who still waits to run, and over which track. */ queue: [] as {
        l: number;
        n: number;
        k: 1 | 3;
        wait: number;
      }[],
      rush: false,
      away: 0,
      posts: l.places.map((p): Post => ({
        ...p,
        x: p.at[0],
        z: p.at[1],
        kind: null,
        rank: 0,
        paid: 0,
        wants: null,
        wait: 0,
        next: 0,
        way: 0,
      })),
      air: [] as Air[],
      hero: {
        x: l.hero[0],
        z: l.hero[1],
        ox: l.hero[0],
        oz: l.hero[1],
        a: -1.2,
        down: 0,
        safe: 0,
        /** Seconds until he can catch the next one. */ hold: 0,
        pay: 0,
        runs: false,
        wait: 0.35,
        aims: false,
        shots: 0,
        still: 0,
        to: null as Spot | null,
      },
      go: { x: 0, z: 0 },
      hit: 0,
      got: 0,
      spent: 0,
      clangs: 0,
      bolts: 0,
      /** Who took how much out of the chest, and over which way. */ took: { slow: 0, fast: 0, ladder: 0 },
      by: r.lines.map(() => 0),
      look: 0,
      over: "" as "" | "won" | "lost",
      why: "" as "" | Why,
      ev: [] as Event[],
      id: 0,
    };
  for (let i = 0; i < LANES; i++) {
    const q: Man[] = [];
    let s = r.tracks[i].len * l.from - (i % 2) * GAP * 0.5 - ((i * 0.618) % 1) * 1.6;
    while (s > -1) {
      q.push(man(g, i, s));
      s -= GAP;
      g.stock--;
    }
    g.lane.push(q);
  }
  return g;
};
export type Game = ReturnType<typeof start>;
const man = (g: { id: number; r: Road; l: Level }, l: number, s: number, k: Man["k"] = 0): Man => {
  const [x, z, a] = place(g.r, l, s),
    id = g.id++,
    crowd = k === 0;
  return {
    id,
    l,
    s,
    k,
    x,
    z,
    ox: x,
    oz: z,
    a,
    gold: k === 3 || (crowd && !((id * 7) % (g.l.sacks ?? 1))) ? 1 : 0,
    loot: 0,
    grab: 0,
    shield: crowd && !!g.l.shields && !((id * 5) % g.l.shields),
  };
};
const go = (g: Game, m: Man) => {
  const { at, len } = g.r.tracks[m.l],
    u = Math.max(0, Math.min(m.s, len)) * FINE,
    i = Math.floor(u),
    e = u - i,
    k = i * 3;
  m.ox = m.x;
  m.oz = m.z;
  m.x = at[k] + (at[k + 3] - at[k]) * e;
  m.z = at[k + 1] + (at[k + 4] - at[k + 1]) * e + Math.min(0, m.s);
  m.a = m.s > 0 ? at[k + 2] : 0;
};
const drop = (g: Game, x: number, z: number, n: number, chest = false, his = false) => {
  g.coins.push({ x, z, t: 0, under: 0, id: g.id++, n, chest, his });
};
/** One hit: his sack falls and bursts, and he is off. */
const strike = (g: Game, m: Man, from: Spot, r: number, his = false) => {
  if (m.dead) return 0;
  m.dead = true;
  g.hit++;
  for (let i = 0; i < m.gold; i++)
    drop(
      g,
      m.x + (((m.id * 0.618 + i * 0.4) % 1) - 0.5) * 0.7,
      m.z + (((m.id * 0.382 + i * 0.3) % 1) - 0.5) * 0.7,
      1,
      false,
      his,
    );
  if (m.loot) drop(g, m.x, m.z, m.loot, true);
  g.ev.push({ k: "hit", m, from, r });
  return 1;
};
/** Whether his shield is between him and somebody there. */
export const shut = (m: Man, x: number, z: number) => {
  if (!m.shield) return false;
  const d = Math.hypot(x - m.x, z - m.z) || 1;
  return ((x - m.x) * Math.sin(m.a) + (z - m.z) * Math.cos(m.a)) / d > FRONT;
};
/** One bolt: a shield stops it from in front. */
const bolt = (g: Game, m: Man, x: number, z: number, his = false) => {
  g.bolts++;
  if (shut(m, x, z)) {
    g.clangs++;
    g.ev.push({ k: "clang", x: m.x, z: m.z });
  } else if (strike(g, m, [x, z], 1.6, his)) clear(g);
};
const clear = (g: Game) => {
  for (let i = 0; i < LANES; i++) if (g.lane[i].some((m) => m.dead)) g.lane[i] = g.lane[i].filter((m) => !m.dead);
  g.path = g.path.filter((m) => !m.dead);
};
const under = (g: Game, a: Air, f: (m: Man) => number) => {
  let n = 0;
  for (const q of [...g.lane, g.path])
    for (const m of q) if (Math.abs(m.x - a.x) < a.r && Math.hypot(m.x - a.x, m.z - a.z) < a.r) n += f(m);
  return n;
};
const land = (g: Game, a: Air) => {
  const { x, z, r } = a;
  if (a.net) {
    const n = under(g, a, (m) => (m.free ? 0 : ((m.held = HOLD), (m.free = HOLD + 4), 1)));
    g.ev.push({ k: "netted", x, z, r, n });
    return;
  }
  const n = under(g, a, (m) => strike(g, m, [x, z], r));
  if (n) clear(g);
  g.ev.push({ k: "burst", x, z, r, n });
};
export const crowd = (g: Game) => {
  let n = 0;
  for (const q of g.lane) n += q.length;
  return n;
};
/** All who may still come or are on the road. */
export const left = (g: Game) => g.stock + crowd(g) + g.path.length;
export const cost = (l: Level, k: Kind, rank: number) => Math.round((l.price[k] ?? 0) * (rank ? l.more : 1));
/** What one can pay for at this place now: which kind, how much, and where the price lies. */
export const offers = (g: Game, p: Post): { kind: Kind; price: number; at: Spot }[] => {
  if (g.phase !== "fight" || p.way > 0) return [];
  if (p.kind) return p.rank > 1 ? [] : [{ kind: p.kind, price: cost(g.l, p.kind, 1) - p.paid, at: p.by }];
  const n = g.l.kinds.length,
    /* with the chest right below, the third sign would lie behind its lid: then all of them lie a little higher, and clear of the house */
    up = n > 2 && Math.abs(p.x - g.r.chest[0]) < 1.6 && p.z < g.r.chest[1] && g.r.chest[1] - p.z < 4.5 ? 0.9 : 0;
  return g.l.kinds.map((kind, i) => ({
    kind,
    price: cost(g.l, kind, 0) - (p.wants === kind ? p.paid : 0),
    at: [p.x + up * 0.5, p.z - 0.3 - up + (i - (n - 1) / 2) * 1.24],
  }));
};
/** How far he is from the middle of a sign: under 1 he stands on it. */
export const on = (at: Spot, h: { x: number; z: number }) =>
  Math.max(Math.abs(at[0] - h.x) / 1.05, Math.abs(at[1] - h.z) / 0.72);
const back = (g: Game, m: Man) => {
  m.k = 2;
  m.l = g.r.free[g.r.way[m.l]];
  m.s = g.r.tracks[m.l].len;
  m.grab = 0;
  m.shield = false;
  g.path.push(m);
  g.ev.push({ k: "grab", m });
};
const take = (g: Game, m: Man, n: number) => {
  const k = Math.min(n, g.chest);
  g.chest -= k;
  m.loot += k;
  g.took[m.k === 1 ? "fast" : m.k === 3 ? "ladder" : "slow"] += k;
  g.by[g.r.way[m.l]] += k;
};
/** How many neighbours stand on each side of the fork. */
export const sides = (g: Game) => {
  const n = [0, 0];
  for (const p of g.posts) if (p.kind && Math.abs(p.x) > 0.5) n[p.x < 0 ? 0 : 1] += p.rank;
  return n;
};
/** Which way they would rather not take. */
export const shunned = (g: Game) => {
  if (!g.l.sly) return -1;
  const [a, b] = sides(g);
  return a > b ? 0 : b > a ? 1 : -1;
};
const walk = (g: Game) => {
  const { l: L, r: R } = g,
    whistle = L.rush?.find(([t, long]) => g.t > t && g.t < t + long),
    v = L.speed * (1 + L.faster * g.t) * (whistle?.[2] ?? 1),
    not = shunned(g);
  if (whistle && !g.rush) g.ev.push({ k: "rush" });
  g.rush = !!whistle;
  for (let l = 0; l < LANES; l++) {
    const q = g.lane[l],
      end = R.tracks[l].len - (l % 2) * 0.25,
      rare = R.way[l] === not;
    let front = 1e9;
    for (const m of q) {
      if (m.free) {
        m.free = Math.max(0, m.free - DT);
        m.held = Math.max(0, m.held! - DT);
      }
      m.s = Math.max(m.s, Math.min(m.s + (m.held ? 0 : v * DT), end, front - GAP));
      front = m.s;
      go(g, m);
    }
    const m = q[0];
    if (m && m.s > end - 0.1 && g.chest > 0 && !m.held && (m.grab += DT) > GRAB) {
      q.shift();
      take(g, m, HAND);
      back(g, m);
    }
    while (g.stock > 0 && (!q.length || q.at(-1)!.s > (rare ? 1.9 : -0.6))) {
      g.stock--;
      q.push(man(g, l, (q.length ? Math.min(q.at(-1)!.s, 0) : 0) - GAP));
    }
  }
  /* those in a hurry: one after the other along the free edge, in turn on each way */
  const r = L.runs?.[g.runs],
    c = L.ladder?.[g.climbs];
  if (r && g.t >= r[0]) {
    const w = R.free.length < 2 ? 0 : not >= 0 ? 1 - not : g.runs % 2;
    g.runs++;
    g.queue.push({ l: R.free[w], n: r[1], k: 1, wait: 0 });
    g.ev.push({ k: "runs" });
  }
  if (c && g.t >= c[0]) {
    g.climbs++;
    g.queue.push({ l: R.short, n: c[1], k: 3, wait: 0 });
    g.ev.push({ k: "ladder" });
  }
  for (const q of g.queue)
    if ((q.wait -= DT) <= 0) {
      q.n--;
      q.wait = q.k === 3 ? 0.34 : 0.32;
      g.path.push(man(g, q.l, R.tracks[q.l].len * (q.k === 3 ? 0.42 : 0) + (q.k === 3 ? 0 : 16), q.k));
    }
  g.queue = g.queue.filter((q) => q.n > 0);
  for (const m of g.path) {
    if (m.free) {
      m.free = Math.max(0, m.free - DT);
      m.held = Math.max(0, m.held! - DT);
    }
    if (m.held) {
      m.ox = m.x;
      m.oz = m.z;
      continue;
    }
    if (m.k === 2) {
      m.s -= 2.7 * DT;
      go(g, m);
      m.a += Math.PI;
      if (m.z < -25) {
        m.dead = true;
        g.away += m.loot;
        g.ev.push({ k: "away", m });
      }
      continue;
    }
    const end = R.tracks[m.l].len;
    if (m.s < end) m.s = Math.min(end, m.s + (m.k === 3 ? 1.9 : 4) * DT);
    else if (g.chest <= 0) {
      back(g, { ...m });
      m.dead = true;
      continue;
    } else if ((m.grab += DT) > 0.7) {
      m.dead = true;
      take(g, m, m.k === 3 ? Math.ceil(L.quick / 2) : L.quick);
      back(g, { ...m, dead: false });
    }
    go(g, m);
  }
  g.path = g.path.filter((m) => !m.dead);
  /* what lies there is picked up again by whoever goes past: his sack gets heavier. Looked at five times a second */
  for (const c of g.coins) c.t += DT;
  if (!g.coins.length || (g.look = (g.look + 1) % 6)) return;
  FEET.fill(null);
  for (const q of g.lane)
    for (const m of q) {
      const i = foot(m.x, m.z);
      if (i >= 0) FEET[i] = m;
    }
  for (const c of g.coins) {
    if (c.his) continue;
    const i = foot(c.x, c.z),
      m = i < 0 ? null : FEET[i];
    if (m && (c.under += DT * 6) > LAST) {
      c.gone = true;
      if (c.chest) m.loot += c.n;
      else m.gold += c.n;
      g.ev.push({ k: "pick", x: c.x, z: c.z });
    }
  }
};
/** Who stands where, half a metre wide. */
const FEET: (Man | null)[] = new Array(40 * 80).fill(null),
  foot = (x: number, z: number) => {
    const i = Math.round(x * 2) + 20,
      j = Math.round(z * 2) + 60;
    return i < 0 || i > 39 || j < 0 || j > 79 ? -1 : j * 40 + i;
  };
const runner = (g: Game) => {
  const h = g.hero,
    l = Math.hypot(g.go.x, g.go.z),
    rich = g.phase !== "fight",
    [x0, x1, z0, z1] = g.r.room;
  h.ox = h.x;
  h.oz = h.z;
  h.down = Math.max(0, h.down - DT);
  h.safe = Math.max(0, h.safe - DT);
  h.runs = l > 0.05 && !h.down;
  h.still = h.runs ? 0 : h.still + DT;
  if (h.runs) {
    const k = (Math.min(1, l) * RUN * (rich ? 1.35 : 1) * DT) / l;
    h.a = Math.atan2(g.go.x, g.go.z);
    h.x = Math.max(x0, Math.min(x1, h.x + g.go.x * k));
    h.z = Math.max(rich ? -22 : z0, Math.min(z1, h.z + g.go.z * k));
    const round = (x: number, z: number, r: number) => {
      const d = Math.hypot(h.x - x, h.z - z);
      if (d >= r || !d) return;
      /* pushed out, and along the side he is already on, so that nobody gets stuck behind it */
      const nx = (h.x - x) / d,
        nz = (h.z - z) / d,
        side = Math.sign(nx * g.go.z - nz * g.go.x) || 1,
        on = -(nx * g.go.x + nz * g.go.z),
        slip = on > 0 ? on * RUN * DT * 0.8 : 0;
      h.x = x + nx * r - nz * side * slip;
      h.z = z + nz * r + nx * side * slip;
    };
    for (const p of g.posts) if (p.kind) round(p.x, p.z, 0.5);
    round(g.r.chest[0], g.r.chest[1], 1.05);
  }
  if (g.phase === "fight" && !h.down) {
    /* one alone he can stop with his bare hands */
    h.hold = Math.max(0, h.hold - DT);
    for (const m of g.path)
      if (!h.hold && !m.dead && Math.hypot(m.x - h.x, m.z - h.z) < 0.75) {
        strike(g, m, [h.x, h.z], 1.6, true);
        h.hold = 0.8;
      }
    g.path = g.path.filter((m) => !m.dead);
    if (!h.safe)
      for (const q of g.lane)
        for (const m of q)
          if (!h.safe && !m.held && Math.hypot(m.x - h.x, m.z - h.z) < 0.42) {
            /* many throw him out, and one of them has his hand in the purse */
            const n = Math.min(g.purse, Math.max(1, Math.round(g.purse * 0.1)));
            h.down = 1.3;
            h.safe = 2.8;
            h.pay = 0;
            if (g.purse) {
              g.purse -= n;
              m.gold += n;
            }
            let to: Spot = [...g.l.hero],
              best = 1e9;
            for (const [a, b, c, e] of g.r.home)
              for (let x = a; x <= b; x += 0.25)
                for (let z = c; z <= e; z += 0.4) {
                  const d = Math.hypot(x - h.x, z - h.z);
                  if (
                    d < 0.9 ||
                    d >= best ||
                    edge(g.r, x, z) < 0.35 ||
                    g.posts.some((p) => p.kind && Math.hypot(p.x - x, p.z - z) < 1.3)
                  )
                    continue;
                  best = d;
                  to = [x, z];
                }
            h.to = to;
            g.ev.push({ k: "caught", n });
          }
  }
  if (h.down > 0) {
    if (h.to && h.down > 0.8) {
      const e = DT / (h.down - 0.8 + DT);
      h.x += (h.to[0] - h.x) * e;
      h.z += (h.to[1] - h.z) * e;
    }
    return;
  }
  for (const c of g.coins) {
    const d = Math.hypot(h.x - c.x, h.z - c.z);
    if (d < 0.01 || c.t < 0.3 || !(c.his || d < (c.chest ? 1.8 : PULL))) continue;
    const v = Math.min(d, ROLL * (c.his ? 1 : 0.6) * DT);
    c.x += ((h.x - c.x) / d) * v;
    c.z += ((h.z - c.z) / d) * v;
  }
  for (const c of g.coins)
    if (!c.gone && c.t > 0.3 && Math.hypot(c.x - h.x, c.z - h.z) < (rich ? 2.4 : REACH)) {
      c.gone = true;
      if (c.chest) {
        g.chest = Math.min(g.l.chest, g.chest + c.n);
        g.ev.push({ k: "back", n: c.n, x: c.x, z: c.z });
      } else {
        g.got += c.n;
        g.purse += c.n;
        g.ev.push({ k: "coin", x: c.x, z: c.z, n: c.n });
      }
    }
  if (h.runs || h.still < 0.2 || !g.purse) return;
  /* standing on a price pays, coin by coin */
  let q = -1,
    best = 1,
    f: ReturnType<typeof offers>[0] | undefined;
  g.posts.forEach((p, i) => {
    for (const o of offers(g, p)) {
      const d = on(o.at, h);
      if (d < best) {
        best = d;
        q = i;
        f = o;
      }
    }
  });
  if (!f) return;
  const p = g.posts[q];
  if (p.wants !== f.kind) {
    g.purse += p.paid;
    p.paid = 0;
    p.wants = f.kind;
  }
  h.pay += DT * 34;
  while (h.pay >= 1 && g.purse > 0) {
    h.pay--;
    g.purse--;
    g.spent++;
    p.paid++;
    g.ev.push({ k: "pay", q });
    if (p.paid < cost(g.l, f.kind, p.kind ? 1 : 0)) continue;
    p.paid = 0;
    p.rank++;
    p.wait = 0.3;
    h.pay = 0;
    p.way = p.kind ? 0.5 : 0.5 + Math.hypot(p.x - g.r.door[0], p.z - g.r.door[1]) / 7;
    p.kind = f.kind;
    g.ev.push({ k: "hired", q });
    /* he steps out of the ring */
    break;
  }
};
/** Whom a crossbow takes: first who carries gold away, then who runs, then who is nearest to the chest. */
const mark = (g: Game, x: number, z: number, far: number, skip: number, nearest = false) => {
  let best: Man | null = null,
    d = 1e9;
  for (const m of g.path) {
    const e = Math.hypot(m.x - x, m.z - z);
    if (e < far && !m.dead) {
      const w = (m.k === 2 ? 0 : 50) + e;
      if (w < d) {
        d = w;
        best = m;
      }
    }
  }
  if (best) return best;
  const all: { m: Man; w: number }[] = [];
  for (let l = 0; l < LANES; l++)
    for (const m of g.lane[l]) {
      if (m.dead) continue;
      const e = Math.hypot(m.x - x, m.z - z);
      if (e < far) {
        all.push({ m, w: nearest ? e : g.r.tracks[l].len - m.s });
        if (!nearest) break;
      }
    }
  all.sort((a, b) => a.w - b.w);
  return all[Math.min(skip, all.length - 1)]?.m ?? null;
};
/** How much faster somebody shoots here: the loudest drummer near by counts. */
export const beat = (g: Game, x: number, z: number) => {
  let b = 1;
  for (const p of g.posts)
    if (p.kind === "drum" && !(p.way > 0) && Math.hypot(p.x - x, p.z - z) < HELP.drum.far)
      b = Math.max(b, p.rank > 1 ? BEAT * MORE.drum : BEAT);
  return b;
};
const own = (g: Game) => {
  const h = g.hero;
  if (h.runs || h.down || g.phase !== "fight") {
    h.wait = GUN.aim;
    h.aims = false;
    return;
  }
  const m = mark(g, h.x, h.z, GUN.far, 0, true);
  h.aims = !!m;
  if (!m) {
    h.wait = Math.max(h.wait - DT, 0.05);
    return;
  }
  h.a = Math.atan2(m.x - h.x, m.z - h.z);
  if ((h.wait -= DT * beat(g, h.x, h.z)) > 0) return;
  h.wait += GUN.wait;
  h.shots++;
  g.ev.push({ k: "gun", x: h.x, z: h.z, tx: m.x, tz: m.z });
  bolt(g, m, h.x, h.z, true);
};
/** The foremost of the crowd somebody here can reach, and the way he is on. */
const first = (g: Game, p: Post, far: number, near: number) => {
  let m: Man | null = null,
    d = 1e9;
  for (let l = 0; l < LANES; l++)
    for (const o of g.lane[l]) {
      const e = Math.hypot(o.x - p.x, o.z - p.z);
      if (e < far && e > near) {
        const w = g.r.tracks[l].len - o.s;
        if (w < d) {
          d = w;
          m = o;
        }
        break;
      }
    }
  return m;
};
const helpers = (g: Game) => {
  g.posts.forEach((p, q) => {
    if (p.way > 0) {
      p.way -= DT;
      return;
    }
    if (!p.kind || g.phase !== "fight") return;
    if ((p.wait -= DT * (p.kind === "drum" ? 1 : beat(g, p.x, p.z))) > 0) return;
    const H = HELP[p.kind];
    if (p.kind === "drum") {
      p.wait += H.wait;
      g.ev.push({ k: "drum", q });
      return;
    }
    if (p.kind === "bow") {
      const n = p.rank > 1 ? 5 : 3,
        m = mark(g, p.x, p.z, H.far, p.next % 3);
      if (!m) return void (p.wait = 0.1);
      p.wait += H.wait / n;
      g.ev.push({ k: "bow", q, i: p.next, x: m.x, z: m.z });
      p.next = (p.next + 1) % n;
      bolt(g, m, p.x, p.z);
      return;
    }
    /* into the middle of the way, a little behind the foremost, where they are dense */
    const m = first(g, p, H.far, H.near);
    if (!m) return void (p.wait = 0.2);
    p.wait += H.wait;
    const net = p.kind === "net",
      mid = g.r.way[m.l] * (LANES / g.r.lines.length) + ((LANES / g.r.lines.length) >> 1),
      T = g.r.tracks,
      [x, z] = place(g.r, mid, (m.s / T[m.l].len) * T[mid].len - (net ? 1 : 0.55)),
      r = (net ? NET : BURST) * (p.rank > 1 ? MORE[p.kind] : 1);
    g.air.push({ x, z, t: FLY, r, q, net });
    g.ev.push({ k: net ? "net" : "throw", q, x, z, r });
  });
  for (const a of g.air) if ((a.t -= DT) <= 0) land(g, a);
  g.air = g.air.filter((a) => a.t > 0);
};
/** They see that it is hopeless: sacks away, and back up the road. */
const flee = (g: Game) => {
  for (const q of [...g.lane, g.path])
    for (const m of q) {
      if (m.gold + m.loot) {
        for (let i = 0; i < m.gold; i++) drop(g, m.x, m.z, 1);
        if (m.loot) drop(g, m.x, m.z, m.loot, true);
        m.gold = m.loot = 0;
      }
      m.s -= (4.2 + ((m.id * 0.618) % 1) * 1.4) * DT;
      go(g, m);
      m.a += Math.PI;
    }
  for (const c of g.coins) c.t += DT;
};
const next = (g: Game, p: "flee" | "fetch") => {
  g.phase = p;
  g.since = 0;
  g.ev.push({ k: p });
};
/** Why it was lost, in the order of what helps most to know. */
const reason = (g: Game): Why => {
  const all = g.took.slow + g.took.fast + g.took.ladder || 1,
    free = g.posts.filter((p) => !p.kind).length,
    n = sides(g);
  if (g.posts.some((p) => offers(g, p).some((o) => o.price * 1.5 <= g.purse))) return "purse";
  if (g.took.fast > all * 0.45) return "fast";
  if (g.took.ladder > all * 0.45) return "ladder";
  if (g.by.length > 1 && g.by.some((b, i) => b > all * 0.7 && n[i] < n[1 - i])) return "side";
  if (g.clangs > g.bolts * 0.4) return "shield";
  return free > 1 ? "coins" : "chest";
};
export const step = (g: Game) => {
  if (g.over) return;
  g.t += DT;
  g.since += DT;
  if (g.phase === "fight") walk(g);
  else flee(g);
  runner(g);
  own(g);
  helpers(g);
  g.coins = g.coins.filter((c) => !c.gone);
  if (g.phase === "fight") {
    if (g.chest <= 0) {
      g.over = "lost";
      g.why = reason(g);
    } else if (
      !g.stock &&
      !g.queue.length &&
      g.runs >= (g.l.runs?.length ?? 0) &&
      g.climbs >= (g.l.ladder?.length ?? 0) &&
      crowd(g) <= g.l.flee
    ) {
      g.air = [];
      next(g, "flee");
    }
  } else if (g.phase === "flee" && g.since > 2.6) {
    next(g, "fetch");
    g.lane = g.lane.map(() => []);
    g.path = [];
  } else if (g.phase === "fetch" && (g.coins.filter((c) => c.z > -20).length < 6 || g.since > 11)) {
    for (const c of g.coins) if (c.chest) g.chest = Math.min(g.l.chest, g.chest + c.n);
    g.over = "won";
  }
};
/** One for holding out, one for a chest that is nearly full, one for what is brought home. */
export const stars = (g: Game) => (g.over !== "won" ? 0 : 1 + +(g.chest >= g.l.chest * 0.75) + +(g.purse >= g.l.rich));
