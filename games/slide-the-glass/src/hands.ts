// Simulated players. One thinks about what a push will do and has a slightly shaky hand, one just pushes.
import { CHERRY, R, begin, copy, handOf, leanOf, line, push, settle, wantOf } from "./rules.ts";
import type { Bar, State } from "./rules.ts";
/** How good things stand for somebody who has to serve everybody. */
export const worth = (b: Bar, s: State) => {
  if (s.over === "done") return 2000 - s.pushed * 12 - s.broken * 50;
  let v = -(s.broken + s.left) * 95 - s.left * 130;
  const wants: { w: number; x: number; y: number }[] = [];
  b.guests.forEach((g, i) => {
    v += s.got[i] * 130;
    const w = wantOf(b, s, i);
    if (w) wants.push({ w, ...handOf(g) });
  });
  const top = Math.max(...b.guests.flatMap((g, i) => g.want.slice(s.got[i]))),
    G = s.glasses;
  for (let i = 0; i < G.length; i++) {
    const g = G[i];
    v -= 5;
    /* a cherry is worth most on the biggest one that is still too small */
    if (g.k === CHERRY) {
      v += 2.5 ** (top - 2) * 7;
      for (const q of G) if (q.k < top) v += 2.5 ** (q.k - 1) * 3 * (1 - Math.hypot(q.x - g.x, q.y - g.y) / 260);
      continue;
    }
    /* a drink that nobody will ever want is only in the way */
    if (g.k > top) v -= 60;
    else v += 2.5 ** (g.k - 1) * 9;
    let near = 0;
    for (const q of wants) {
      const d = Math.hypot(g.x - q.x, g.y - q.y);
      if (q.w === g.k) near = Math.max(near, 2.5 ** (g.k - 1) * 4 * (1 - d / 260));
      else if (d < 18 + R[g.k]) v -= 3;
    }
    v += near;
    for (let j = i + 1; j < G.length; j++)
      if (G[j].k === g.k && g.k < top) v += 2.5 ** (g.k - 1) * 3 * (1 - Math.hypot(G[j].x - g.x, G[j].y - g.y) / 260);
  }
  return v;
};
export interface Hand {
  /** How far off the direction (radians) and the strength (share) may be. */
  turn: number;
  power: number;
  /** How many pushes it tries out in its head, and how often each with a wobble. */
  tries: number;
  again: number;
}
export const careful: Hand = { turn: 0.02, power: 0.03, tries: 260, again: 4 };
export const quick: Hand = { turn: 0.02, power: 0.03, tries: 90, again: 2 };
const wobble = (rnd: () => number) => rnd() + rnd() - 1;
export const think = (b: Bar, s: State, h: Hand, rnd: () => number): [number, number] => {
  const all: [number, number, number][] = [];
  for (let i = 0; i < h.tries; i++) {
    /* every second try aims at a glass that stands there, the others go anywhere */
    const at = i % 2 && s.glasses.length ? s.glasses[Math.floor(rnd() * s.glasses.length)] : null,
      a = at ? Math.atan2(at.x - b.start.x, at.y - b.start.y) + (rnd() - 0.5) * 0.2 : (rnd() * 2 - 1) * 1.15,
      p = 0.22 + rnd() * 0.78,
      q = copy(s);
    if (!push(b, q, a, p)) return [0, 0.5];
    settle(b, q);
    all.push([worth(b, q), a, p]);
  }
  all.sort((x, y) => y[0] - x[0]);
  let best = -1e9,
    way: [number, number] = [all[0][1], all[0][2]];
  for (const [v, a, p] of all.slice(0, 14)) {
    let sum = v;
    for (let i = 0; i < h.again; i++) {
      const q = copy(s);
      push(b, q, a + wobble(rnd) * h.turn, p * (1 + wobble(rnd) * h.power));
      settle(b, q);
      sum += worth(b, q);
    }
    if (sum > best) [best, way] = [sum, [a, p]];
  }
  return way;
};
export const play = (b: Bar, start: State, h: Hand | null, rnd: () => number) => {
  const s = copy(start),
    ways: [number, number][] = [];
  while (!s.over) {
    const [a, p] = h ? think(b, s, h, rnd) : [(rnd() * 2 - 1) * 0.7, 0.3 + rnd() * 0.7],
      real: [number, number] = h ? [a + wobble(rnd) * h.turn, p * (1 + wobble(rnd) * h.power)] : [a, p];
    ways.push(real);
    push(b, s, ...real);
    settle(b, s);
  }
  return { s, ways };
};
/** Remembered for each shape: every bar has a shape of its own. */
const aims = new WeakMap<Bar["shape"], Map<string, [number, number]>>();
/** The push that ends on this guest's mat when nothing else stands on the bar: the most exact one, or the most direct one. */
const straight = (b: Bar, i: number, pushed: number, direct: boolean): [number, number] => {
  if (!aims.has(b.shape)) aims.set(b.shape, new Map());
  const known = aims.get(b.shape)!,
    key = `${i} ${leanOf(b, pushed)} ${direct}`,
    old = known.get(key);
  if (old) return old;
  const h = handOf(b.guests[i]),
    ahead = Math.atan2(h.x - b.start.x, h.y - b.start.y),
    empty = { ...begin(b), glasses: [], pushed },
    free = { ...b, glasses: [] };
  let least = 1e9,
    way: [number, number] = [0, 0.5];
  const look = (a0: number, a1: number, da: number, p0: number, p1: number, dp: number) => {
    for (let a = a0; a <= a1; a += da)
      for (let p = p0; p <= p1; p += dp) {
        const l = line(free, empty, a, p),
          q = l.pts[l.pts.length - 1],
          d = Math.hypot(q.x - h.x, q.y - h.y),
          bad = direct ? Math.max(d, 9) + Math.abs(a - ahead) * 20 : d;
        if (!l.end && bad < least) [least, way] = [bad, [a, p]];
      }
  };
  look(-1.3, 1.3, 0.08, 0.3, 1, 0.05);
  const [a, p] = way;
  look(a - 0.06, a + 0.06, 0.02, p - 0.04, Math.min(1, p + 0.04), 0.02);
  known.set(key, way);
  return way;
};
/** Always straight at the mat of the first guest in this order who still waits, whatever the glass is and whatever stands there. */
export const straightAt = (b: Bar, order: number[], direct: boolean, rnd: () => number) => {
  const s = begin(b);
  while (!s.over) {
    const [a, p] = straight(
      b,
      order.find((i) => wantOf(b, s, i))!,
      s.pushed,
      direct,
    );
    push(b, s, a + (rnd() - 0.5) * 0.06, p + (rnd() - 0.5) * 0.04);
    settle(b, s);
  }
  return s;
};
/** Every order in which one can go through the guests. */
export const orders = (n: number): number[][] =>
  n < 2
    ? [Array.from({ length: n }, (_, i) => i)]
    : orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, at) => [...o.slice(0, at), n - 1, ...o.slice(at)]));
export const dice = (seed: number) => {
  let v = (seed | 0) + 0x6d2b79f5;
  return () => {
    v = (v + 0x6d2b79f5) | 0;
    let t = Math.imul(v ^ (v >>> 15), 1 | v);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
