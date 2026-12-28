// Somebody who plays: goes for the nearest thing to eat, and gets out of the way in time.
import { can, cell, danger, down, flow, NEED, netAt, R, sees, type Fish, type Sea } from "./sea.ts";
export interface Bot {
  t: number;
  goal: Fish | null;
  dx: number;
  dy: number;
  /** Goes for the pearl from this size on, 0: never. */
  pearl: number;
  /** How far it looks ahead, and how good it is: 0 clumsy, 1 careful. */
  care: number;
  /** Seconds between seeing something and doing something about it. */
  slow: number;
  late: [number, number, number][];
}
export const bot = (care = 1, pearl = 0, slow = 0): Bot => ({
  t: 0,
  goal: null,
  dx: 0,
  dy: 0,
  pearl,
  care,
  slow,
  late: [],
});
const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos(i * 0.3927), Math.sin(i * 0.3927)]);
export const steer = (b: Bot, s: Sea, dt: number): [number, number] => {
  if (!b.slow) return now(b, s, dt);
  /* knows where it will be itself by then, but not what the others do */
  const x = s.x + s.vx * b.slow,
    y = s.y + s.vy * b.slow,
    p = now(b, cell(s, x, y) === "#" ? s : { ...s, x, y }, dt);
  b.late.push([s.time + b.slow, ...p]);
  while (b.late.length > 1 && b.late[1][0] <= s.time) b.late.shift();
  return b.late[0][0] <= s.time ? [b.late[0][1], b.late[0][2]] : [0, 0];
};
const now = (b: Bot, s: Sea, dt: number): [number, number] => {
  b.t -= dt;
  if (b.t > 0) return [b.dx, b.dy];
  b.t = 0.1;
  const r = R[s.size],
    from = flow(s, s.x, s.y, r),
    /* how far it is to a place: the nearest free spot around it counts */
    here = (x: number, y: number) => {
      let q = 1e9;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const i = Math.round(x * 2) + a,
            j = Math.round(y * 2) + b,
            d = i < 0 || j < 0 || i > s.w * 2 || j > s.h * 2 ? -1 : from[j * (s.w * 2 + 1) + i];
          if (d >= 0) q = Math.min(q, d);
        }
      return q > 1e8 ? -1 : q;
    },
    bad = s.fish.filter((f) => danger(s, f) && Math.hypot(f.x - s.x, f.y - s.y) < 8);
  let best: [number, number] | null = null,
    low = 1e9;
  const goal = (x: number, y: number, less: number, f: Fish | null) => {
    const q = here(x, y);
    if (q < 0) return;
    let c = q * 0.5 - less;
    for (const e of s.fish)
      if (danger(s, e) && Math.hypot(e.x - x, e.y - y) < (e.kind === "hunter" ? 5 : 2))
        c += e.kind === "hunter" ? 9 : 3;
    if (f && f === b.goal) c -= 2;
    if (c < low) ((low = c), (best = [x, y]), (b.goal = f));
  };
  if (b.pearl && s.size >= b.pearl && s.pearl && !s.pearl.got) goal(s.pearl.x, s.pearl.y, 40, null);
  if (!best)
    for (const f of s.fish)
      if (f.mood !== "gone" && can(s, f)) goal(f.x, f.y, f.boss ? 30 : Math.min(8, f.size * 1.6), f);
  if (!best && b.pearl) for (const f of s.fish) if (f.mood !== "gone" && can(s, f)) goal(f.x, f.y, 0, f);
  let wx = 0,
    wy = 0;
  if (best) {
    const q = best as [number, number],
      near = Math.hypot(q[0] - s.x, q[1] - s.y) < 2.5 && sees(s, s.x, s.y, q[0], q[1]);
    let to: [number, number] | null = near ? q : down(s, flow(s, q[0], q[1], r), s.x, s.y);
    if (near && b.goal?.kind === "spike") {
      /* around it, to its back */
      const f = b.goal,
        side = Math.cos(Math.atan2(s.y - f.y, s.x - f.x) - f.a);
      if (side > -0.35) {
        const back: [number, number] = [f.x - Math.cos(f.a) * 1.3, f.y - Math.sin(f.a) * 1.3],
          k = Math.sign(Math.sin(Math.atan2(s.y - f.y, s.x - f.x) - f.a)) || 1,
          out: [number, number] = [
            f.x + Math.cos(f.a + (k * Math.PI) / 2) * 1.5,
            f.y + Math.sin(f.a + (k * Math.PI) / 2) * 1.5,
          ];
        to = side > 0.3 ? out : back;
      }
    }
    if (to) {
      const l = Math.hypot(to[0] - s.x, to[1] - s.y) || 1;
      const k = b.slow && near ? Math.min(1, 0.35 + l / 2) : 1;
      wx = ((to[0] - s.x) / l) * k;
      wy = ((to[1] - s.y) / l) * k;
    }
  }
  /* every direction gets a mark: towards the goal is good, towards teeth is not */
  let dx = 0,
    dy = 0,
    top = -1e9;
  for (const [x, y] of [[0, 0], ...DIRS]) {
    let m = x * wx + y * wy;
    for (const t of [0.25, 0.6, 1].slice(0, b.care > 0.5 ? 3 : 2)) {
      const u = s.x + x * 4 * t,
        v = s.y + y * 4 * t;
      if (cell(s, u + x * r, v + y * r) === "#") m -= t < 0.3 ? 0.7 : 0.15;
      for (const f of bad) {
        const k = f.kind === "hunter" && f.mood === "hunt" ? 1 : 0.55,
          e =
            f.kind === "hunter" || (f.kind === "shark" && f.mood !== "sleep")
              ? (f.mood === "hunt" ? 4.4 : 3.4) + R[Math.min(f.size, 6)]
              : f.kind === "shark"
                ? 1.7
                : f.kind === "spike"
                  ? 0.75
                  : 1.05,
          fx = f.x + f.vx * t * k,
          fy = f.y + (f.kind === "jelly" ? f.leg * 0.9 * t : f.vy * t * k),
          d = Math.hypot(fx - u, fy - v);
        if (d < e + r && (f.kind !== "hunter" || sees(s, f.x, f.y, s.x, s.y)))
          m -= ((e + r - d) / (e + r)) * (f.kind === "hunter" || f.kind === "shark" ? 4 : 2.2);
      }
      if (s.size > 2 || s.food >= NEED[s.size] - 4)
        for (const n of s.plan.nets ?? []) {
          const at = netAt({ ...s, time: s.time + t }, n);
          if (v > n[2] - 0.8 && v < n[3] + 0.8 && Math.abs(at - u) < r + 0.75) m -= 2.4;
        }
    }
    if (m > top) ((top = m), (dx = x), (dy = y));
  }
  /* quietly past somebody who sleeps */
  if (s.fish.some((f) => f.mood === "sleep" && Math.hypot(f.x - s.x, f.y - s.y) < 5.2 && f.size > s.size))
    ((dx *= 0.5), (dy *= 0.5));
  b.dx = dx;
  b.dy = dy;
  return [dx, dy];
};
