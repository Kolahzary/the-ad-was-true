// One run, with no drawing. The runner never stops; you only steer.
import { clamp } from "../../../shared/maths.ts";
export type Age = 1 | 2 | 3 | 4 | 5;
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
/** What lies before an obstacle, and the age that obstacle (at z) wants. */
export interface Stretch {
  want: Age;
  z: number;
  items: Item[];
  boss: boolean;
}
/** hits: how often the boss at the end has to be beaten, 0 without a boss. Its five parts are always enough: three hits, and two mistakes before the hearts are gone. */
export interface Course {
  start: Age;
  speed: number;
  hits: number;
  stretches: Stretch[];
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
  run.x += clamp(clamp(to, -EDGE, EDGE) - run.x, -16 * dt, 16 * dt);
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
        run.safe = t.z + 8;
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
        ok = was === s.want;
      ev.push({ type: ok ? "beat" : "fail", i: run.next, was, want: s.want });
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
