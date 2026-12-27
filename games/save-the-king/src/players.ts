// Simulated players, for the hint button and for balancing the levels.
import {
  CURE,
  DANGERS,
  H,
  RELIEF,
  Rescue,
  SPILL,
  FAN,
  W,
  movesOf,
  random,
  type Colour,
  type Level,
  type Move,
} from "./rules";

/** How much one point of a colour is worth now. Below zero it does harm. */
export const value = (g: Rescue, c: Colour) => {
  const press = (d: number) => (d < 0.12 ? 0 : 0.25 + 6 * d ** 3);
  let v = 0;
  for (const d of DANGERS) if (CURE[d] === c && g.danger[d] !== undefined) v += press(g.danger[d]!);
  if (g.goal?.c === c) v += 1;
  if (c === "red" && g.danger.fire !== undefined) v -= (press(g.danger.fire) + 0.25) * (FAN / RELIEF) * 1.5;
  if (c === "blue" && g.danger.water !== undefined) v -= (press(g.danger.water) + 0.1) * (SPILL / RELIEF) * 1.5;
  return v;
};
export const score = (g: Rescue, m: Move) => {
  let s = 0;
  for (const [c, n] of Object.entries(g.preview(m)) as [Colour, number][])
    s +=
      value(g, c) *
      (g.goal?.c === c && !DANGERS.some((d) => CURE[d] === c && g.danger[d] !== undefined)
        ? Math.min(n, g.left + 1)
        : n);
  /* a barrel is worth keeping until there is a use for it */
  return m.a === m.b ? s - 4 : s;
};
/** The best move on the board now. */
export const advice = (g: Rescue, seen = movesOf(g.cells)): Move | null => {
  let best: Move | null = null,
    top = -1e9;
  for (const m of seen) {
    const s = score(g, m);
    if (s > top) {
      top = s;
      best = m;
    }
  }
  return best;
};

/**
 * swipes: swaps any two neighbours, whether or not it matches.
 * matches: makes any match it sees, whatever the colour.
 * colours: sees part of the moves, and takes the one whose colour helps most.
 * master: the same, but sees every move.
 */
export type Skill = "swipes" | "matches" | "colours" | "master";
/** Plays one game to the end. `pace` is the seconds between the board coming to rest and the next move. */
export const playGame = (
  level: Level,
  board: number,
  skill: Skill,
  pace: number,
  seed: number,
  watch?: (g: Rescue) => void,
) => {
  const g = new Rescue(level, board),
    rnd = random(seed * 7919 + 13);
  let wait = pace * 60;
  while (!g.outcome && g.ticks < 60 * 400) {
    g.tick();
    watch?.(g);
    g.events.length = 0;
    if (g.phase !== "idle" || g.outcome || --wait > 0) continue;
    wait = pace * 60 * (0.6 + rnd() * 0.8);
    if (skill === "swipes") {
      const a = (rnd() * W * H) | 0,
        right = rnd() < 0.5,
        b = right ? a + 1 : a + W;
      if (right ? a % W < W - 1 : b < W * H) g.swap(a, b);
      continue;
    }
    const all = movesOf(g.cells);
    if (skill === "matches") {
      g.do(all[(rnd() * all.length) | 0]);
      continue;
    }
    const seen = skill === "master" ? all : all.filter(() => rnd() < 0.6),
      m = advice(g, seen);
    if (m && (score(g, m) > 0 || skill === "master")) g.do(m);
    else wait = 30;
  }
  return g;
};
