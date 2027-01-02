// Simulated drivers. They see the same town, plan a route and steer with a direction and a speed, like a finger does.
import * as R from "./rules.ts";
import type { Day, Grow, State } from "./rules.ts";
const G = 30;
interface Net {
  w: number;
  h: number;
  /** Extra cost of being there, Infinity where the bus doesn't fit. */
  cost: Float64Array;
}
const net = (day: Day, holes: [number, number][] = [], tall = false): Net => {
  const w = day.town[0].length * 2 + 1,
    h = day.town.length * 2 + 1,
    cost = new Float64Array(w * h).fill(Infinity),
    bad = (x: number, y: number) =>
      !R.isRoad(R.at(day, x, y)) || (tall && R.at(day, x, y) === "n") || holes.some(([a, b]) => a === x && b === y);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = i * G,
        y = j * G;
      let near = 99;
      for (let b = Math.floor(y / R.CELL) - 1; b <= Math.floor(y / R.CELL) + 1; b++)
        for (let a = Math.floor(x / R.CELL) - 1; a <= Math.floor(x / R.CELL) + 1; a++)
          if (bad(a, b))
            near = Math.min(
              near,
              Math.hypot(
                Math.max(a * R.CELL - x, 0, x - (a + 1) * R.CELL),
                Math.max(b * R.CELL - y, 0, y - (b + 1) * R.CELL),
              ),
            );
      if (near >= 20) cost[j * w + i] = near < 31 ? 1.25 : near < 50 ? 1.05 : 1;
    }
  return { w, h, cost };
};
/** Way lengths from everywhere to one spot. */
const spread = (n: Net, goal: number): { far: Float64Array; to: Int32Array } => {
  const far = new Float64Array(n.w * n.h).fill(Infinity),
    to = new Int32Array(n.w * n.h).fill(-1),
    heap: [number, number][] = [[0, goal]];
  far[goal] = 0;
  while (heap.length) {
    const top = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
        if (heap[c][0] >= last[0]) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    const [d, k] = top;
    if (d > far[k]) continue;
    const x = k % n.w,
      y = (k / n.w) | 0;
    for (let b = -1; b < 2; b++)
      for (let a = -1; a < 2; a++) {
        if ((!a && !b) || x + a < 0 || x + a >= n.w || y + b < 0 || y + b >= n.h) continue;
        const q = (y + b) * n.w + x + a,
          c = n.cost[q];
        if (
          c === Infinity ||
          (a && b && (n.cost[y * n.w + x + a] === Infinity || n.cost[(y + b) * n.w + x] === Infinity))
        )
          continue;
        const e = d + G * (a && b ? 1.414 : 1) * c;
        if (e >= far[q]) continue;
        far[q] = e;
        to[q] = k;
        let i = heap.length;
        heap.push([e, q]);
        while (i) {
          const p = (i - 1) >> 1;
          if (heap[p][0] <= e) break;
          heap[i] = heap[p];
          i = p;
        }
        heap[i] = [e, q];
      }
  }
  return { far, to };
};
const nearest = (n: Net, x: number, y: number) => {
  let best = 0,
    d = Infinity;
  for (let j = 0; j < n.h; j++)
    for (let i = 0; i < n.w; i++) {
      const c = n.cost[j * n.w + i];
      if (c === Infinity) continue;
      const q = Math.hypot(i * G - x, j * G - y) + (c - 1) * 40;
      if (q < d) [d, best] = [q, j * n.w + i];
    }
  return best;
};
/* ---------- planning ---------- */
interface Place {
  x: number;
  y: number;
  node: number;
  gx: number;
  gy: number;
}
/** One ride: from somewhere to somewhere. Whoever has something to do on the way has two of them. */
export interface Leg {
  i: number;
  n: 0 | 1;
  to: string;
  who: R.Who;
  at: number;
  by: number;
  via: string[];
  /** The ride after this one, how long it takes until then, and the earliest time. */
  next: number;
  stay: number;
  from: number;
}
/** A way that isn't always there: a road in the sea, or a ferry. */
interface Link {
  ends: [number, number];
  /** From the end nodes to everywhere, without and with an upper deck. */
  far: { far: Float64Array; to: Int32Array }[][];
  long: number;
  shut: R.Shut | null;
}
interface Base {
  n: Net;
  ways: { far: Float64Array; to: Int32Array }[];
  dist: number[][];
  first: number[];
}
export interface Town extends Base {
  day: Day;
  legs: Leg[];
  /** Where every ride begins, then the places. */
  places: Place[];
  /** The same for a bus with an upper deck, where there is a low gate. */
  tall: Base;
  links: Link[];
  ids: string[];
  start: number;
}
/** What is known in the morning: when the sea comes, and when a bridge is shut. */
const known = (h: R.Shut) => h.what === "tide" || h.bridge !== undefined,
  tides = (day: Day) => (day.shut ?? []).filter(known);
export const survey = (day: Day): Town => {
  const sea = tides(day).flatMap((h) => h.cells),
    n = net(day, sea),
    low = day.town.some((r) => r.includes("n")),
    s = R.start(day),
    all = R.stops(day),
    legs: Leg[] = day.fares.map((f, i) => ({
      i,
      n: 0,
      to: f.to,
      who: f.who ?? "one",
      at: f.at ?? 0,
      by: f.by ?? 0,
      via: f.via ?? [],
      next: -1,
      stay: f.then?.stay ?? 2,
      from: f.then?.at ?? 0,
    }));
  day.fares.forEach((f, i) => {
    if (!f.then) return;
    legs[i].next = legs.length;
    legs.push({ ...legs[i], n: 1, to: f.then.to, at: Infinity, by: 0, via: [], next: -1 });
  });
  const spots = [
      ...legs.map((l) => {
        if (!l.n) return [s.people[l.i].x, s.people[l.i].y];
        const q = all.find((q) => q.id === day.fares[l.i].to)!;
        return [q.x, q.y];
      }),
      ...all.map((q) => [q.x, q.y]),
    ],
    places = spots.map(([x, y]) => {
      const node = nearest(n, x, y);
      return { x, y, node, gx: (node % n.w) * G, gy: ((node / n.w) | 0) * G };
    }),
    first = nearest(n, s.x, s.y),
    base = (n: Net): Base => {
      const ways = places.map((p) => spread(n, p.node));
      return {
        n,
        ways,
        dist: places.map((p) => ways.map((w) => w.far[p.node])),
        first: ways.map((w) => w.far[first]),
      };
    },
    flat = base(n),
    tall = low ? base(net(day, sea, true)) : flat,
    link = (ax: number, ay: number, bx: number, by: number, shut: R.Shut | null): Link => {
      const ends: [number, number] = [nearest(n, ax, ay), nearest(n, bx, by)];
      return {
        ends,
        far: [flat, tall].map((q) => ends.map((e) => spread(q.n, e))),
        long: Math.hypot(ax - bx, ay - by),
        shut,
      };
    },
    links = tides(day).map((h) => {
      const xs = h.cells.map((c) => c[0]),
        ys = h.cells.map((c) => c[1]),
        [l, t, r, b] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1];
      return R.isRoad(R.at(day, l - 1, t)) && R.isRoad(R.at(day, r, t))
        ? link(l * 60 - 60, ((t + b) / 2) * 60, r * 60 + 60, ((t + b) / 2) * 60, h)
        : link(((l + r) / 2) * 60, t * 60 - 60, ((l + r) / 2) * 60, b * 60 + 60, h);
    }),
    f = day.ferry;
  if (f) {
    const [[ax, ay], [bx, by]] = f.ends,
      flatways = ax !== bx,
      side = Math.sign(flatways ? bx - ax : by - ay),
      land = (x: number, y: number, d: number): [number, number] =>
        flatways
          ? [(d > 0 ? x + f.w : x) * 60 + d * 50, (y + f.h / 2) * 60]
          : [(x + f.w / 2) * 60, (d > 0 ? y + f.h : y) * 60 + d * 50];
    links.push(link(...land(ax, ay, -side), ...land(bx, by, side), null));
  }
  return { ...flat, day, legs, places, tall, links, ids: all.map((q) => q.id), start: first };
};
const tallNow = (n: { has: Grow[] }) => (R.count(n, "roof") ? 1 : 0);
const baseOf = (T: Town, n: { has: Grow[] }): Base => (tallNow(n) ? T.tall : T);
/** From when on a road in the sea is dry for long enough. The bells count as shut. */
const dry = (h: R.Shut, t: number, need: number) => {
  if (h.every && need > h.every - h.long - R.SOON) return Infinity;
  for (let k = 0; t < Infinity; k++) {
    if (k && !h.every) return t;
    const from = h.from + k * (h.every ?? 0) - R.SOON;
    if (t + need < from) return t;
    t = Math.max(t, from + R.SOON + h.long + 0.3);
    if (!h.every) return t;
  }
  return t;
};
interface Way {
  t: number;
  link: number;
  end: 0 | 1;
}
/** The quickest way to place k: all on dry land, or once over the sea. */
const route = (
  T: Town,
  n: { t: number; has: Grow[]; boat: number },
  k: number,
  from: { at: number; node: number },
  pace = 1,
): Way => {
  const v = R.fast(n) * pace,
    b = baseOf(T, n),
    tall = tallNow(n),
    far = from.at < 0 ? b.ways[k].far[from.node] : b.dist[from.at][k];
  let way: Way = { t: n.t + far / v, link: -1, end: 0 };
  const node = from.at < 0 ? from.node : T.places[from.at].node;
  T.links.forEach((l, i) => {
    if (!l.shut && R.tooLong(T.day, n)) return;
    for (const e of [0, 1] as const) {
      const d = l.far[tall][e].far[node],
        rest = l.far[tall][1 - e].far[T.places[k].node];
      let t = n.t + d / v;
      if (l.shut) t = dry(l.shut, t, l.long / v + 0.5) + l.long / v;
      else t += (n.boat === e ? 0 : T.day.ferry!.sail) + T.day.ferry!.sail + 2.6;
      t += rest / v;
      if (t < way.t) way = { t, link: i, end: e };
    }
  });
  return way;
};
export interface Plan {
  go: number[];
  ups: Grow[];
  t: number;
}
export interface Node {
  t: number;
  at: number;
  on: number[];
  wait: number;
  home: number;
  coins: number;
  has: Grow[];
  grown: number;
  go: number[];
  ups: Grow[];
  score: number;
  /** When everybody is ready to go, what the sightseers still want to see, and where the ferry lies. */
  ready: number[];
  via: string[][];
  boat: number;
}
/** Which places one comes past on the way from a to b. */
const past = new WeakMap<Base, Map<number, string[]>>();
const passing = (T: Town, b: Base, from: number, k: number): string[] => {
  let all = past.get(b);
  if (!all) past.set(b, (all = new Map()));
  const key = (from + 1) * 100 + k,
    was = all.get(key);
  if (was) return was;
  const seen = new Set<string>(),
    w = b.ways[k];
  for (let q = from < 0 ? T.start : T.places[from].node; q >= 0; q = w.to[q])
    T.ids.forEach((id, i) => {
      const p = T.places[T.legs.length + i];
      if (Math.hypot((q % b.n.w) * G - p.x, ((q / b.n.w) | 0) * G - p.y) < R.REACH - 8) seen.add(id);
    });
  all.set(key, [...seen]);
  return all.get(key)!;
};
/** Drives to place k in thought: everybody gets off and on there as in the rules. */
const visit = (T: Town, n: Node, k: number, pace: number): Node[] => {
  const { day, legs } = T,
    v = R.fast(n) * pace,
    door = R.door(n),
    b = baseOf(T, n),
    d = n.at < 0 ? b.first[k] : b.dist[n.at][k],
    m: Node = { ...n, on: [...n.on], go: [...n.go, k], at: k, t: n.t + (d + 45) / v + 0.75 };
  if (T.links.length) {
    const w = route(T, n, k, { at: n.at, node: T.start }, pace);
    if (w.t === Infinity) return [];
    m.t = w.t + 45 / v + 0.75;
    if (w.link >= 0 && !T.links[w.link].shut) m.boat = 1 - w.end;
  }
  const p = T.places[k],
    near = (q: Place) => Math.hypot(q.x - p.gx, q.y - p.gy) < R.REACH - 8;
  let did = false;
  const looks = m.on.some((i) => m.via[i].length);
  if (looks) {
    const seen = d < Infinity ? passing(T, b, n.at, k) : [];
    m.via = [...m.via];
    for (const i of m.on) {
      const was = m.via[i].length;
      m.via[i] = m.via[i].filter((id) => !seen.includes(id) && !near(T.places[legs.length + T.ids.indexOf(id)]));
      if (m.via[i].length < was) did = true;
    }
  }
  for (const i of [...m.on]) {
    const l = legs[i],
      to = T.places[legs.length + T.ids.indexOf(l.to)];
    if (m.via[i].length || !near(to)) continue;
    m.on.splice(m.on.indexOf(i), 1);
    m.home++;
    const late = l.by && m.t > l.by;
    m.coins += late ? 1 : R.PAYS[l.who];
    if (late) m.score += 12;
    m.t += door;
    did = true;
    if (l.next >= 0) {
      m.ready = [...m.ready];
      m.ready[l.next] = Math.max(l.from, m.t + l.stay);
    }
  }
  let all = [m];
  const next = day.grow[m.grown];
  if (did && next && m.coins >= next[0]) {
    const ups = R.choices(
      day,
      m,
      m.on.reduce((a, i) => a + R.SIZE[legs[i].who], 0),
      m.on.map((i) => legs[i].who),
    );
    if (ups.length)
      all = [...new Set(ups)].map((g) => {
        const has = [...m.has];
        if (next[2]) has.splice(has.indexOf(g), 1);
        else has.push(g);
        return { ...m, on: [...m.on], has, ups: [...m.ups, g], grown: m.grown + 1 };
      });
  }
  return all.filter((m) => {
    const cap = R.seats(m);
    let full = m.on.reduce((a, i) => a + R.SIZE[legs[i].who], 0),
      got = did;
    for (let i = 0; i < legs.length; i++) {
      if (!(m.wait & (1 << i)) || !near(T.places[i])) continue;
      const { who } = legs[i];
      if (m.ready[i] > m.t) {
        if (i !== k || m.ready[i] === Infinity) continue;
        m.t = m.ready[i];
      }
      if (full + R.SIZE[who] > cap || !fits(T, m, i)) continue;
      full += R.SIZE[who];
      m.on.push(i);
      m.wait &= ~(1 << i);
      m.t += door;
      got = true;
    }
    return got;
  });
};
/** Whether they get on, as far as the others go. */
const fits = (T: Town, m: Node, i: number) => {
  const { who, to } = T.legs[i];
  if (!R.placed(m, [...m.on.map((j) => T.legs[j].who), who])) return false;
  if (who === "bride") return !T.legs.some((l, j) => j !== i && l.to === to && (m.wait & (1 << j) || m.on.includes(j)));
  return !m.on.some((j) => {
    const w = T.legs[j].who;
    return (who === "cat" && w === "dog") || (who === "dog" && w === "cat");
  });
};
const root = (T: Town): Node => ({
  t: 0,
  at: -1,
  on: [],
  wait: (1 << T.legs.length) - 1,
  home: 0,
  coins: 0,
  has: [...(T.day.has ?? [])],
  grown: 0,
  go: [],
  ups: [],
  score: 0,
  ready: T.legs.map((l) => l.at),
  via: T.legs.map((l) => l.via),
  boat: T.day.ferry?.at ?? 0,
});
/** Which ride somebody is on or waits for. */
const legOf = (T: Town, p: R.Person) => (T.legs[p.i].next >= 0 && !p.then ? T.legs[p.i].next : p.i);
/** The real state as a start for thinking. at: the place he stands at. */
const from = (T: Town, s: State, at: number): Node => {
  const n: Node = {
    ...root(T),
    t: s.t,
    at,
    on: R.riders(s).map((p) => legOf(T, p)),
    wait: 0,
    home: 0,
    coins: s.coins,
    has: [...s.has],
    grown: s.grown,
    boat: s.boat?.to ?? 0,
  };
  for (const p of s.people) {
    const l = legOf(T, p),
      next = T.legs[l].next;
    if (p.is === "wait" || p.is === "later") n.wait |= 1 << l;
    if (next >= 0) n.wait |= 1 << next;
    if (p.is === "there") n.home++;
    if (l !== p.i) n.home++;
    n.via[l] = p.via;
    n.ready[l] = p.is === "later" ? p.at : l === p.i ? T.legs[l].at : 0;
  }
  return n;
};
const options = (T: Town, n: Node): number[] => {
  const { legs } = T,
    all = new Set<number>(),
    place = (id: string) => legs.length + T.ids.indexOf(id);
  for (const i of n.on) for (const id of n.via[i].length ? n.via[i] : [legs[i].to]) all.add(place(id));
  const cap = R.seats(n),
    full = n.on.reduce((a, i) => a + R.SIZE[legs[i].who], 0);
  for (let i = 0; i < legs.length; i++)
    if (n.wait & (1 << i) && n.ready[i] < Infinity && full + R.SIZE[legs[i].who] <= cap) all.add(i);
  return [...all];
};
/** The best plans that a wide search finds. */
export const best = (T: Town, width = 300, pace = 1, keep = 6, begin = root(T)): Plan[] => {
  let front = [begin];
  const done: Node[] = [],
    total = T.legs.length;
  for (let d = 0; d < 90 && front.length; d++) {
    const next: Node[] = [];
    for (const n of front)
      for (const k of options(T, n))
        for (const m of visit(T, n, k, pace)) {
          if (m.home === total) {
            done.push(m);
            continue;
          }
          next.push(m);
        }
    /* time so far, less what has been done: a ride brought home is worth more than one begun */
    const val = (n: Node) => n.t + n.score - n.home * 6.5 - n.on.length * 3;
    const seen = new Map<string, Node>();
    for (const n of next) {
      const key = `${n.at}|${n.wait}|${[...n.on].sort((a, b) => a - b).map((i) => `${i}${n.via[i]}`)}|${[...n.has].sort()}`,
        o = seen.get(key);
      if (!o || o.t > n.t) seen.set(key, n);
    }
    front = [...seen.values()].sort((a, b) => val(a) - val(b)).slice(0, width);
  }
  return done
    .sort((a, b) => a.t + a.score - b.t - b.score)
    .slice(0, keep)
    .map(({ go, ups, t }) => ({ go, ups, t }));
};
/** Always the nearest thing that can be done. */
export const greedy = (T: Town, pace = 1, begin = root(T)): Plan => {
  let n = begin;
  while (n.home < T.legs.length && n.go.length < 120) {
    const b = baseOf(T, n),
      d = (k: number) =>
        T.links.length ? route(T, n, k, { at: n.at, node: T.start }).t : n.at < 0 ? b.first[k] : b.dist[n.at][k],
      all = options(T, n).sort((a, b) => d(a) - d(b));
    let m: Node | undefined;
    for (const k of all) if ((m = visit(T, n, k, pace)[0])) break;
    if (!m) break;
    n = m;
  }
  return { go: n.go, ups: n.ups, t: n.t };
};

/* ---------- really driving ---------- */
export type Brain = (T: Town, n: Node) => Plan | undefined;
/** Who drives: somebody who thinks it all through, somebody who keeps only a few ways in mind, and somebody who takes whatever is nearest. */
export const clever: Brain = (T, n) => best(T, 90, 1, 1, n)[0],
  sane: Brain = (T, n) => best(T, 5, 1, 1, n)[0],
  hasty: Brain = (T, n) => greedy(T, 1, n);
const nearby = (T: Town, n: Node, all: number[]): Plan | undefined => {
  const far = (k: number) =>
      T.links.length
        ? route(T, n, k, { at: n.at, node: T.start }).t
        : (n.at < 0 ? baseOf(T, n).first : baseOf(T, n).dist[n.at])[k],
    k = all.filter((k) => k >= T.legs.length || fits(T, n, k)).sort((a, b) => far(a) - far(b))[0];
  return k === undefined ? undefined : { go: [k], ups: [], t: 0 };
};
/** Three lazy ways: one ride after the other, fill the bus and then empty it, and anything at all. */
export const single: Brain = (T, n) => {
    const all = options(T, n),
      bring = all.filter((k) => k >= T.legs.length);
    return nearby(T, n, bring.length ? bring : all);
  },
  fill: Brain = (T, n) => {
    const all = options(T, n),
      get = all.filter((k) => k < T.legs.length && n.ready[k] <= n.t && fits(T, n, k));
    return nearby(
      T,
      n,
      get.length ? get : all.some((k) => k >= T.legs.length) ? all.filter((k) => k >= T.legs.length) : all,
    );
  };
export const any =
  (seed: number): Brain =>
  (T, n) => {
    const all = options(T, n).filter((k) => k >= T.legs.length || fits(T, n, k));
    seed = (seed * 48271) % 2147483647;
    return all.length ? { go: [all[seed % all.length]], ups: [], t: 0 } : undefined;
  };
export interface Hand {
  /** How much of the speed, how late the hand is, and in how many directions it can point. */
  power: number;
  late: number;
  ways: number;
}
export const good: Hand = { power: 1, late: 0, ways: 0 },
  loose: Hand = { power: 0.9, late: 0.15, ways: 24 };
/** Somebody at the wheel. steer: where to with it now. pick: what the bus shall get. */
export const pilot = (T: Town, brain: Brain, hand: Hand = good) => {
  const { day } = T,
    line: R.Want[] = [],
    f = T.legs.length,
    who = (s: State, k: number) => s.people.find((p) => legOf(T, p) === k);
  let target = -1,
    /** On the way over the sea: which one, from which end, and how far with it. */
    over: { link: number; end: 0 | 1; step: 0 | 1 | 2 } | null = null,
    asked = -1,
    stand = -1,
    calm = 0,
    n = baseOf(T, { has: day.has ?? [] }).n,
    way = baseOf(T, { has: day.has ?? [] }).ways,
    shut = `${"0".repeat(day.shut?.length ?? 0)}${tallNow({ has: day.has ?? [] })}`,
    stuck = 0,
    given = 0;
  const pick = (s: State): Grow => {
    target = -1;
    if (brain !== clever && brain !== sane) return s.choice![0];
    /* tries each of them in thought */
    return s
      .choice!.map((g) => ({
        g,
        t:
          brain(T, {
            ...from(T, s, stand),
            has: s.giving ? s.has.filter((_, i) => i !== s.has.indexOf(g)) : [...s.has, g],
            grown: s.grown + 1,
          })?.t ?? 1e9,
      }))
      .sort((a, b) => a.t - b.t)[0].g;
  };
  const steer = (s: State): R.Want => {
    /* what is shut now changes the way */
    const now = `${s.holes
      .map((h) =>
        !known(h.shut) &&
        h.is !== "open" &&
        !(
          h.is === "soon" &&
          R.spots(s).some(([x, y]) =>
            h.shut.cells.some(([a, b]) => Math.hypot((a + 0.5) * 60 - x, (b + 0.5) * 60 - y) < 50),
          )
        )
          ? 1
          : 0,
      )
      .join("")}${tallNow(s)}`;
    if (now !== shut) {
      shut = now;
      n = net(
        day,
        s.holes.filter((h, i) => now[i] === "1" || known(h.shut)).flatMap((h) => h.shut.cells),
        !!tallNow(s),
      );
      const m = n;
      way = T.places.map((p) => spread(m, m.cost[p.node] === Infinity ? nearest(m, p.gx, p.gy) : p.node));
    }
    const useful = (k: number) =>
        k >= 0 &&
        (k < f
          ? ["wait", "later"].includes(who(s, k)?.is ?? "")
          : R.riders(s).some((q) => (q.via.length ? q.via.includes(T.ids[k - f]) : q.to === T.ids[k - f]))),
      want: R.Want = { a: s.a, power: 0 };
    if (!over?.step && !useful(target) && (calm > 0.4 || target < 0 || s.v > 30)) {
      const m = from(T, s, stand);
      if (given >= 0) m.wait &= ~given;
      /* standing somewhere between two places: the nearest one counts */
      if (m.at < 0 && s.t > 0.1) {
        let d = Infinity;
        const here = T.links.length ? nearest2(n, s.x, s.y) : -1;
        T.places.forEach((p, i) => {
          if (here >= 0 && way[i].far[here] === Infinity) return;
          const q = Math.hypot(p.gx - s.x, p.gy - s.y);
          if (q < d) [d, m.at] = [q, i];
        });
      }
      const p = brain(T, m);
      target = p?.go[0] ?? options(T, m)[0] ?? -1;
      calm = 0;
      if (target < 0) {
        given = 0;
        const p = s.people.find((p) => p.is === "wait");
        target = p ? legOf(T, p) : -1;
      }
    }
    const p = T.places[target];
    if (T.links.length && target >= 0 && asked !== target && !over?.step) {
      const r = route(
        T,
        { t: s.t, has: s.has, boat: s.boat?.to ?? 0 },
        target,
        { at: -1, node: nearest2(n, s.x, s.y) },
        hand.power,
      );
      asked = target;
      over = r.link < 0 ? null : { link: r.link, end: r.end, step: 0 };
    }
    if (!useful(target)) asked = -1;
    if (over) {
      /* to the landing, over the sea, and on */
      const l = T.links[over.link],
        spot = (e: number): [number, number] => [(l.ends[e] % n.w) * G, ((l.ends[e] / n.w) | 0) * G],
        [ax, ay] = spot(over.end),
        [bx, by] = spot(1 - over.end),
        to = (x: number, y: number) => {
          want.a = Math.atan2(y - s.y, x - s.x);
          want.power = hand.power;
        },
        there = l.shut
          ? s.holes.every(
              (h) =>
                h.shut !== l.shut ||
                h.is === "open" ||
                /* the sea waits for a bus that stands in its way, so off it goes */
                (h.is === "soon" && s.t > h.next + 1),
            )
          : s.boat!.k === s.boat!.to && s.boat!.to === over.end;
      if (over.step === 0) {
        if (Math.hypot(ax - s.x, ay - s.y) < 42) {
          if (there) over.step = 1;
        } else {
          const w = l.far[tallNow(s)][over.end],
            here = nearest2(n, s.x + Math.cos(s.a) * 12, s.y + Math.sin(s.a) * 12);
          let q = here,
            goal = q;
          for (let i = 0; i < 9 && w.to[q] >= 0; i++) {
            q = w.to[q];
            const x = (q % n.w) * G,
              y = ((q / n.w) | 0) * G;
            if (Math.hypot(x - s.x, y - s.y) > 120) break;
            if (free(n, s.x, s.y, x, y)) goal = q;
          }
          to((goal % n.w) * G, ((goal / n.w) | 0) * G);
        }
      } else if (l.shut) {
        to(bx, by);
        if (Math.hypot(bx - s.x, by - s.y) < 50) over = null;
      } else {
        const F = day.ferry!,
          [dx, dy] = R.deck(F, s.boat!.k),
          a = Math.atan2(by - ay, bx - ax),
          flatways = Math.abs(bx - ax) > Math.abs(by - ay),
          half = ((flatways ? F.w : F.h) / 2) * 60 - 26,
          mx = (dx + F.w / 2) * 60,
          my = (dy + F.h / 2) * 60;
        if (over.step === 1) {
          if (s.boat!.k === s.boat!.to && s.boat!.to !== over.end) over.step = 2;
          else if ((mx + Math.cos(a) * half - s.x) * Math.cos(a) + (my + Math.sin(a) * half - s.y) * Math.sin(a) > 4)
            to(mx + Math.cos(a) * (half + 30), my + Math.sin(a) * (half + 30));
        } else {
          to(bx, by);
          if (Math.hypot(bx - s.x, by - s.y) < 40) over = null;
        }
      }
      if (over || want.power) {
        calm = 0;
        stuck = 0;
      }
    } else if (p) {
      const close = Math.min(...R.spots(s).map(([x, y]) => Math.hypot(x - p.x, y - p.y))),
        reach = (s.v * s.v) / (2 * R.brake(s));
      if (
        close < R.REACH - 14 ||
        (close < R.REACH - 14 + reach && Math.cos(Math.atan2(p.y - s.y, p.x - s.x) - s.a) > 0.3)
      ) {
        calm = s.v < 26 ? calm + R.STEP : 0;
        if (calm) stand = target;
        if (calm > 2.5 && target < f && who(s, target)?.is === "wait") {
          /* no seat for them: something went another way than planned */
          given |= 1 << target;
          target = -1;
          calm = 0;
        }
      } else {
        calm = 0;
        const here = nearest2(n, s.x + Math.cos(s.a) * 12, s.y + Math.sin(s.a) * 12),
          w = way[target];
        if (w.far[here] < Infinity) {
          /* the furthest spot of the way that can be reached in a straight line */
          let q = here,
            goal = q;
          for (let i = 0; i < 9 && w.to[q] >= 0; i++) {
            q = w.to[q];
            const x = (q % n.w) * G,
              y = ((q / n.w) | 0) * G;
            if (Math.hypot(x - s.x, y - s.y) > 120) break;
            if (free(n, s.x, s.y, x, y)) goal = q;
          }
          want.a = Math.atan2(((goal / n.w) | 0) * G - s.y, (goal % n.w) * G - s.x);
          want.power = hand.power;
        }
        stuck = s.v < 12 && want.power ? stuck + R.STEP : 0;
        if (stuck > 3) {
          want.a += Math.PI;
          if (stuck > 3.8) stuck = 0;
        }
      }
    }
    if (hand.ways) want.a = (Math.round((want.a / Math.PI / 2) * hand.ways) / hand.ways) * Math.PI * 2;
    line.push(want);
    return line.length > hand.late * 60 ? line[line.length - 1 - Math.floor(hand.late * 60)] : { a: s.a, power: 0 };
  };
  return { steer, pick, aim: () => target, over: () => over };
};
/** A whole day without a page. */
/** list: what the bus grows by, one after the other, whatever the driver thinks of it. */
export const drive = (
  T: Town,
  brain: Brain,
  hand: Hand = good,
  see?: (s: State, w: R.Want) => void,
  list: Grow[] = [],
) => {
  const s = R.start(T.day),
    log: R.Happening[] = [],
    ups: Grow[] = [],
    when: number[] = [],
    p = pilot(T, brain, hand);
  while (!s.over && s.t < 400) {
    if (s.choice) {
      const pick = p.pick(s),
        told = list[ups.length];
      ups.push(s.choice.includes(told) ? told : pick);
      when.push(s.t);
      R.choose(s, ups[ups.length - 1], log);
    }
    const w = p.steer(s);
    R.step(T.day, s, w, log);
    see?.(s, w);
  }
  return { s, log, ups, when };
};
const nearest2 = (n: Net, x: number, y: number) => {
  let best = 0,
    d = Infinity;
  const i0 = Math.round(x / G),
    j0 = Math.round(y / G);
  for (let j = j0 - 2; j <= j0 + 2; j++)
    for (let i = i0 - 2; i <= i0 + 2; i++) {
      if (i < 0 || j < 0 || i >= n.w || j >= n.h || n.cost[j * n.w + i] === Infinity) continue;
      const q = Math.hypot(i * G - x, j * G - y);
      if (q < d) [d, best] = [q, j * n.w + i];
    }
  return best;
};
const free = (n: Net, ax: number, ay: number, bx: number, by: number) => {
  const d = Math.hypot(bx - ax, by - ay),
    m = Math.ceil(d / 12);
  for (let i = 1; i <= m; i++) {
    const x = Math.round((ax + ((bx - ax) * i) / m) / G),
      y = Math.round((ay + ((by - ay) * i) / m) / G);
    if (!(n.cost[y * n.w + x] < Infinity)) return false;
  }
  return true;
};
/** A whole day in thought only: seconds until everybody is home, Infinity if nothing more can be done. */
export const imagine = (T: Town, brain: Brain, pace = 1): number => {
  let n = root(T);
  for (let i = 0; n.home < T.legs.length; i++) {
    const k = i < 150 ? brain(T, { ...n, go: [], ups: [] })?.go[0] : undefined,
      m = k === undefined ? undefined : visit(T, n, k, pace)[0];
    if (!m) return Infinity;
    n = m;
  }
  return n.t;
};
