// Simulated players, for the tests: somebody who plays well, somebody who only follows the arrow, and somebody who does nothing.
import { advice, begin, step, wayTo, type Camp } from "./camp.ts";
import type { Day } from "./days.ts";
import { COUNTER, COUNTER2, PILE, RIGHT, type Spot, clamp } from "./places.ts";
import { beachOf, inside } from "./river.ts";

export type Player = (c: Camp) => [number, number];
const towards = (c: Camp, goal: Spot, near = 0.3): [number, number] => {
  const x = goal.x - c.you.x,
    z = goal.z - c.you.z,
    d = Math.hypot(x, z);
  return d < near ? [0, 0] : [x / d, z / d];
};
export const idle = (): Player => () => [0, 0];
/** Goes where the arrow points, and not very fast. */
export const follower =
  (fast = 0.72): Player =>
  (c) => {
    const { goal } = advice(c);
    if (!goal) return [0, 0];
    const [x, z] = towards(c, c.net.mode === "out" ? goal : wayTo(c.you, goal), 0.2);
    return [x * fast, z * fast];
  };
/** Follows the arrow, but looks around as people do: now and then it stands on the pile or at a counter for a while. */
export const wanderer = (seed: number, fast = 0.9): Player => {
  const follow = follower(fast),
    rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let to: Spot | null = null,
    until = 0,
    next = 4 + rnd() * 10;
  return (c) => {
    if (c.net.mode === "out") return follow(c);
    if (to && c.t > until) to = null;
    if (!to && c.t > next) {
      to = [PILE, PILE, COUNTER, COUNTER2][Math.floor(rnd() * 4)];
      until = c.t + 3 + rnd() * 3;
      next = until + 4 + rnd() * 10;
    }
    if (!to) return follow(c);
    const [x, z] = towards(c, wayTo(c.you, to), 0.2);
    return [x * fast, z * fast];
  };
};
/** Half an ellipse from one post to the other. */
const loop = (mid: number, wide: number, deep: number): Spot[] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (1 - i / 8);
    return { x: mid + Math.cos(a) * wide, z: -0.8 - Math.sin(a) * deep };
  });
const length = (p: Spot[]) => p.reduce((l, q, i) => (i ? l + Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z) : 0), 0);
/** Not against a stone: past it, on the side that is nearer. */
const round = (c: Camp, [x, z]: [number, number]): [number, number] => {
  for (const s of c.stones) {
    const a = s.x - c.you.x,
      b = s.z - c.you.z,
      d = Math.hypot(a, b),
      ahead = (a * x + b * z) / d;
    if (d > s.r + 1 || ahead < 0.2) continue;
    const side = a * z - b * x > 0 ? 1 : -1;
    return [(-b / d) * side, (a / d) * side];
  }
  return [x, z];
};
/** Looks for the loop with the most fish and nothing in the way, swims it, and does on land what the arrow says. */
export const careful = (): Player => {
  let way: Spot[] | null = null,
    i = 0;
  const plan = (c: Camp) => {
    let best = -1e9,
      got: Spot[] = loop(-2.6, 3.4, 4);
    for (const mid of [-4, -3, -2, -1, 0.5])
      for (const wide of [2.6, 3.4, 4.4, 5.6, 7])
        for (const deep of [2.6, 4, 5.4, 6.8, 8.4, 10.5, 12.5]) {
          const p = [{ x: -5, z: -0.6 }, ...loop(mid, wide, deep), { x: RIGHT.x, z: -0.7 }].map((q) => ({
            x: clamp(q.x, -8.2, 11),
            z: q.z,
          }));
          if (length(p) > c.net.max * 0.93 || p.some((q) => q.z < beachOf(c) + 1)) continue;
          if (c.stones.some((s) => !s.v && p.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < s.r + 0.9))) continue;
          let n = 0;
          for (const f of c.shoal) if (inside(f.x + 1.2, f.z, p)) n += f.red ? 3 : 1;
          if (c.stones.some((s) => !s.v && inside(s.x, s.z, p))) n *= 0.45;
          if (c.seals.some((s) => inside(s.x, s.z, p))) n *= 0.7;
          /* a longer way takes longer */
          n /= 6 + length(p) / 5;
          if (n > best) {
            best = n;
            got = p;
          }
        }
    return got;
  };
  return (c) => {
    if (c.net.mode !== "out") {
      way = null;
      return follower(1)(c);
    }
    if (!way) {
      way = plan(c);
      i = 0;
    }
    if (c.net.tight > 0.8) i = way.length - 1;
    while (i < way.length - 1 && Math.hypot(way[i].x - c.you.x, way[i].z - c.you.z) < 0.8) i++;
    return round(c, towards(c, way[i], 0.05));
  };
};
/** A whole day, without a page. */
export const play = (day: Day, player: Player, { dt = 1 / 60, until = 900, from = begin(day) } = {}) => {
  while (!from.won && from.t < until) {
    step(from, dt, player(from));
    from.ev.length = 0;
  }
  return from;
};
