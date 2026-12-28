// Simulated players. One thinks about what a push will do and has a slightly shaky hand, one just pushes.
import { R, copy, handOf, push, settle, wantOf } from "./rules.ts";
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
export const dice = (seed: number) => {
  let v = (seed | 0) + 0x6d2b79f5;
  return () => {
    v = (v + 0x6d2b79f5) | 0;
    let t = Math.imul(v ^ (v >>> 15), 1 | v);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
