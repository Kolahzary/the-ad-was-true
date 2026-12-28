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
const net = (day: Day, holes: [number, number][] = []): Net => {
  const w = day.town[0].length * 2 + 1,
    h = day.town.length * 2 + 1,
    cost = new Float64Array(w * h).fill(Infinity),
    bad = (x: number, y: number) => !R.isRoad(R.at(day, x, y)) || holes.some(([a, b]) => a === x && b === y);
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
export interface Town {
  day: Day;
  n: Net;
  /** Everybody's kerb first, then the places. */
  places: Place[];
  ways: { far: Float64Array; to: Int32Array }[];
  dist: number[][];
  first: number[];
  ids: string[];
}
export const survey = (day: Day): Town => {
  const n = net(day),
    s = R.start(day),
    all = R.stops(day),
    spots = [...s.people.map((p) => [p.x, p.y]), ...all.map((q) => [q.x, q.y])],
    places = spots.map(([x, y]) => {
      const node = nearest(n, x, y);
      return { x, y, node, gx: (node % n.w) * G, gy: ((node / n.w) | 0) * G };
    }),
    ways = places.map((p) => spread(n, p.node)),
    first = nearest(n, s.x, s.y);
  return {
    day,
    n,
    places,
    ways,
    dist: places.map((p) => ways.map((w) => w.far[p.node])),
    first: ways.map((w) => w.far[first]),
    ids: all.map((q) => q.id),
  };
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
}
/** Drives to place k in thought: everybody gets off and on there as in the rules. */
const visit = (T: Town, n: Node, k: number, pace: number): Node[] => {
  const { day } = T,
    f = day.fares,
    v = R.fast(n) * pace,
    door = R.door(n),
    d = n.at < 0 ? T.first[k] : T.dist[n.at][k],
    m: Node = { ...n, on: [...n.on], go: [...n.go, k], at: k, t: n.t + (d + 45) / v + 0.75 };
  const p = T.places[k],
    near = (q: Place) => Math.hypot(q.x - p.gx, q.y - p.gy) < R.REACH - 8;
  let did = false;
  for (const i of [...m.on]) {
    const to = T.places[f.length + T.ids.indexOf(f[i].to)];
    if (!near(to)) continue;
    m.on.splice(m.on.indexOf(i), 1);
    m.home++;
    const who = f[i].who ?? "one";
    m.coins += f[i].by && m.t > f[i].by! ? 1 : R.PAYS[who];
    if (f[i].by && m.t > f[i].by!) m.score += 12;
    m.t += door;
    did = true;
  }
  let all = [m];
  const next = day.grow[m.grown];
  if (did && next && m.coins >= next[0])
    all = [...new Set(next[1])].map((g) => ({
      ...m,
      on: [...m.on],
      has: [...m.has, g],
      ups: [...m.ups, g],
      grown: m.grown + 1,
    }));
  return all.filter((m) => {
    const cap = R.seats(m);
    let full = m.on.reduce((a, i) => a + R.SIZE[f[i].who ?? "one"], 0),
      got = did;
    for (let i = 0; i < f.length; i++) {
      if (!(m.wait & (1 << i)) || !near(T.places[i])) continue;
      const who = f[i].who ?? "one";
      if ((f[i].at ?? 0) > m.t) {
        if (i !== k) continue;
        m.t = f[i].at!;
      }
      if (full + R.SIZE[who] > cap) continue;
      if (m.on.some((j) => (who === "cat" && f[j].who === "dog") || (who === "dog" && f[j].who === "cat"))) continue;
      full += R.SIZE[who];
      m.on.push(i);
      m.wait &= ~(1 << i);
      m.t += door;
      got = true;
    }
    return got;
  });
};
const root = (T: Town): Node => ({
  t: 0,
  at: -1,
  on: [],
  wait: (1 << T.day.fares.length) - 1,
  home: 0,
  coins: 0,
  has: [...(T.day.has ?? [])],
  grown: 0,
  go: [],
  ups: [],
  score: 0,
});
/** The real state as a start for thinking. at: the place he stands at. */
const from = (T: Town, s: State, at: number): Node => ({
  ...root(T),
  t: s.t,
  at,
  on: R.riders(s).map((p) => p.i),
  wait: s.people.reduce((a, p) => a | (p.is === "wait" || p.is === "later" ? 1 << p.i : 0), 0),
  home: s.people.filter((p) => p.is === "there").length,
  coins: s.coins,
  has: [...s.has],
  grown: s.grown,
});
const options = (T: Town, n: Node): number[] => {
  const f = T.day.fares,
    all = new Set<number>();
  for (const i of n.on) all.add(f.length + T.ids.indexOf(f[i].to));
  const cap = R.seats(n),
    full = n.on.reduce((a, i) => a + R.SIZE[f[i].who ?? "one"], 0);
  for (let i = 0; i < f.length; i++) if (n.wait & (1 << i) && full + R.SIZE[f[i].who ?? "one"] <= cap) all.add(i);
  return [...all];
};
/** The best plans that a wide search finds. */
export const best = (T: Town, width = 300, pace = 1, keep = 6, begin = root(T)): Plan[] => {
  let front = [begin];
  const done: Node[] = [],
    total = T.day.fares.length;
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
      const key = `${n.at}|${n.wait}|${[...n.on].sort((a, b) => a - b)}|${[...n.has].sort()}`,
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
  while (n.home < T.day.fares.length && n.go.length < 120) {
    const d = (k: number) => (n.at < 0 ? T.first[k] : T.dist[n.at][k]),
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
    f = day.fares.length;
  let target = -1,
    stand = -1,
    calm = 0,
    n = T.n,
    way = T.ways,
    shut = "",
    stuck = 0,
    given = 0;
  const pick = (s: State): Grow => {
    target = -1;
    if (brain === hasty) return s.choice![0];
    /* tries each of them in thought */
    return s
      .choice!.map((g) => ({
        g,
        t: brain(T, { ...from(T, s, stand), has: [...s.has, g], grown: s.grown + 1 })?.t ?? 1e9,
      }))
      .sort((a, b) => a.t - b.t)[0].g;
  };
  const steer = (s: State): R.Want => {
    /* what is shut now changes the way */
    const now = s.holes
      .map((h) =>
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
      .join("");
    if (now !== shut) {
      shut = now;
      n = net(
        day,
        s.holes.filter((_, i) => now[i] === "1").flatMap((h) => h.shut.cells),
      );
      const m = n;
      way = T.places.map((p) => spread(m, m.cost[p.node] === Infinity ? nearest(m, p.gx, p.gy) : p.node));
    }
    const useful = (k: number) =>
        k >= 0 &&
        (k < f
          ? s.people[k].is === "wait" || s.people[k].is === "later"
          : R.riders(s).some((q) => q.to === T.ids[k - f])),
      want: R.Want = { a: s.a, power: 0 };
    if (!useful(target) && (calm > 0.4 || target < 0 || s.v > 30)) {
      const m = from(T, s, stand);
      if (given >= 0) m.wait &= ~given;
      /* standing somewhere between two places: the nearest one counts */
      if (m.at < 0 && s.t > 0.1) {
        let d = Infinity;
        T.places.forEach((p, i) => {
          const q = Math.hypot(p.gx - s.x, p.gy - s.y);
          if (q < d) [d, m.at] = [q, i];
        });
      }
      const p = brain(T, m);
      target = p?.go[0] ?? options(T, m)[0] ?? -1;
      calm = 0;
      if (target < 0) {
        given = 0;
        target = s.people.find((p) => p.is === "wait")?.i ?? -1;
      }
    }
    const p = T.places[target];
    if (p) {
      const close = Math.min(...R.spots(s).map(([x, y]) => Math.hypot(x - p.x, y - p.y))),
        reach = (s.v * s.v) / (2 * R.brake(s));
      if (
        close < R.REACH - 14 ||
        (close < R.REACH - 14 + reach && Math.cos(Math.atan2(p.y - s.y, p.x - s.x) - s.a) > 0.3)
      ) {
        calm = s.v < 26 ? calm + R.STEP : 0;
        if (calm) stand = target;
        if (calm > 2.5 && target < f && s.people[target].is === "wait") {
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
  return { steer, pick, aim: () => target };
};
/** A whole day without a page. */
export const drive = (T: Town, brain: Brain, hand: Hand = good, see?: (s: State, w: R.Want) => void) => {
  const s = R.start(T.day),
    log: R.Happening[] = [],
    ups: Grow[] = [],
    p = pilot(T, brain, hand);
  while (!s.over && s.t < 400) {
    if (s.choice) {
      ups.push(p.pick(s));
      R.choose(s, ups[ups.length - 1], log);
    }
    const w = p.steer(s);
    R.step(T.day, s, w, log);
    see?.(s, w);
  }
  return { s, log, ups };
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
