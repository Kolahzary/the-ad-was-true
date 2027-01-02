// One run, with no drawing. The runner never stops; you only steer.
import { clamp } from "../../../shared/maths.ts";
export type Age = 1 | 2 | 3 | 4 | 5;
export type Place = "Meadow" | "Desert" | "Snow" | "Night" | "Volcano";
/** time goes from 0 to 14: three steps per age. */
export const BAND = 3,
  LAST = 14,
  EDGE = 2.3,
  REACH = 0.95;
export const ageOf = (time: number) => (Math.floor(time / BAND) + 1) as Age;

/** time: a coin worth d steps. gates: a pair, d left and e right. flip: a pair whose signs swap on the way. slide: one gate that
    crosses the road and is at x when you get there. ball, meteor: dodge it. heart: one heart back. */
export type Kind = "time" | "gates" | "flip" | "slide" | "ball" | "meteor" | "heart";
export interface Item {
  kind: Kind;
  z: number;
  x: number;
  d: number;
  e: number;
}
/** What lies before an obstacle, and the age that obstacle (at z) wants. or: the road forks there, the left side wants the one age and
    the right side the other. ways: from where to where a hedge splits the road. world: where this part is, if the level travels. */
export interface Stretch {
  want: Age;
  or?: Age;
  z: number;
  items: Item[];
  boss: boolean;
  ways?: [number, number][];
  world?: Place;
}
/** hits: how often the boss at the end has to be beaten, 0 without a boss. There are always two parts more than hits: with a third mistake the hearts are gone. */
export interface Course {
  start: Age;
  speed: number;
  hits: number;
  stretches: Stretch[];
  /** Every boss part has its own king. */
  kings?: boolean;
  /** Where the second of two kings comes from. */
  second?: Place;
}
export interface Run {
  course: Course;
  z: number;
  x: number;
  time: number;
  hearts: number;
  hits: number;
  next: number;
  item: number;
  safe: number;
  over: "won" | "lost" | null;
}
export type Event =
  | { type: "time" | "gate" | "heart" | "hurt"; item: Item; d: number }
  | { type: "age"; from: Age; to: Age }
  | { type: "beat" | "fail"; i: number; was: Age; want: Age }
  | { type: "won" | "lost" };

/** Where a sliding gate is while the runner is at z. */
export const slideX = (g: Item, z: number) => 1.5 * Math.sin(Math.asin(clamp(g.x / 1.5, -1, 1)) + (g.z - z) / 7);
/** The two values of a pair of gates while the runner is at z. The last swap is 7 metres before it. */
export const halves = (g: Item, z: number): [number, number] =>
  g.kind === "flip" && Math.floor((g.z - z + 1.9) / 9) % 2 ? [g.e, g.d] : [g.d, g.e];
/** What an item does to a runner who passes it at x: steps in time, a hit, a heart, or nothing. */
export const effect = (t: Item, x: number): number | "hurt" | "heart" => {
  if (t.kind === "gates" || t.kind === "flip") return x < 0 ? t.d : t.e;
  if (t.kind === "slide") return Math.abs(x - t.x) < 1.35 ? t.d : 0;
  if (Math.abs(x - t.x) >= REACH) return 0;
  return t.kind === "time" ? t.d : t.kind === "heart" ? "heart" : "hurt";
};
/** The age an obstacle wants from a runner at x. */
export const wantAt = (s: Stretch, x: number) => (s.or && x >= 0 ? s.or : s.want);
/** Is there a hedge in the middle of the road at z? */
export const split = (s: Stretch | undefined, z: number) => !!s?.ways?.some(([a, b]) => z >= a && z < b);
/** How near to the hedge one can run. On a side one takes everything that lies on it. */
export const HEDGE = 0.9;
/** Where a finger that points to x leads a runner who is at now. */
export const aim = (s: Stretch | undefined, z: number, now: number, x: number) =>
  !split(s, z) ? clamp(x, -EDGE, EDGE) : now < 0 ? clamp(x, -EDGE, -HEDGE) : clamp(x, HEDGE, EDGE);
export const shift = (time: number, d: number) => clamp(time + d, 0, LAST);

export const newRun = (course: Course): Run => ({
  course,
  z: 0,
  x: 0,
  time: (course.start - 1) * BAND + 1,
  hearts: 3,
  hits: course.hits,
  next: 0,
  item: 0,
  safe: -1,
  over: null,
});

/** Moves the run dt seconds on, steering towards x = to, and tells what happened. */
export const move = (run: Run, dt: number, to: number): Event[] => {
  const ev: Event[] = [];
  if (run.over) return ev;
  run.x += clamp(aim(run.course.stretches[run.next], run.z, run.x, to) - run.x, -16 * dt, 16 * dt);
  run.z += run.course.speed * dt;
  for (;;) {
    const s = run.course.stretches[run.next],
      t = s.items[run.item];
    if (t) {
      if (t.z > run.z) return ev;
      run.item++;
      const e = effect(t, run.x);
      if (e === "hurt") {
        if (t.z < run.safe) continue;
        /* the next row stands 8 metres on */
        run.safe = t.z + 9;
        run.hearts--;
        ev.push({ type: "hurt", item: t, d: 0 });
      } else if (e === "heart") {
        run.hearts = Math.min(3, run.hearts + 1);
        ev.push({ type: "heart", item: t, d: 0 });
      } else if (e) {
        const from = ageOf(run.time);
        run.time = shift(run.time, e);
        const now = ageOf(run.time);
        ev.push({ type: t.kind === "time" ? "time" : "gate", item: t, d: e });
        if (now !== from) ev.push({ type: "age", from, to: now });
      }
    } else {
      if (s.z > run.z) return ev;
      const was = ageOf(run.time),
        want = wantAt(s, run.x),
        ok = was === want;
      ev.push({ type: ok ? "beat" : "fail", i: run.next, was, want });
      if (!ok) run.hearts--;
      else if (s.boss) run.hits--;
      run.next++;
      run.item = 0;
      if (run.hearts > 0 && (s.boss ? !run.hits : run.next === run.course.stretches.length)) run.over = "won";
    }
    if (run.hearts <= 0) run.over = "lost";
    if (run.over) {
      ev.push({ type: run.over });
      return ev;
    }
  }
};

/** The most a player should have to move sideways between two things: one lane per row of coins. */
export const EASY = 0.7;
/** The times from which a stretch cannot be done without a hit, by trying every way through it. */
export const reach = (s: Stretch): Set<number> => {
  const lost = new Set<number>();
  for (let from = 0; from <= LAST; from++) if (!route(s, from)) lost.add(from);
  return lost;
};
const XS = [-2, -1, 0, 1, 2];
/** A way through a stretch: where to be at each item. Prefers the middle of the wanted age, then little steering. */
export const route = (s: Stretch, from: number, x0?: number): number[] | null => {
  type Node = { cost: number; xs: number[] };
  let states = new Map<string, Node>(
      XS.map((x) => [x + "," + from, { cost: x0 === undefined ? 0 : Math.abs(x - x0), xs: [] }]),
    ),
    z = s.items[0]?.z ?? 0;
  for (const t of s.items) {
    const next = new Map<string, Node>(),
      can = (t.z - z) * EASY + 0.01;
    z = t.z;
    for (const [k, n] of states) {
      const [x, time] = k.split(",").map(Number);
      for (const to of XS) {
        const by = Math.abs(to - x);
        if (by > can) continue;
        const e = effect(t, to === 0 && (t.kind === "gates" || t.kind === "flip") ? 0.5 : to);
        if (e === "hurt") continue;
        const key = to + "," + (typeof e === "number" ? shift(time, e) : time),
          cost = n.cost + by + (e === "heart" ? -3 : 0);
        if (cost < (next.get(key)?.cost ?? 1e9)) next.set(key, { cost, xs: [...n.xs, to] });
      }
    }
    states = next;
  }
  let best: Node | null = null;
  for (const [k, n] of states) {
    const time = +k.split(",")[1];
    if (ageOf(time) !== s.want) continue;
    const cost = n.cost + (time % BAND === 1 ? 0 : 1);
    if (!best || cost < best.cost) best = { cost, xs: n.xs };
  }
  return best?.xs ?? null;
};
