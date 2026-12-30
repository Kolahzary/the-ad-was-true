// Simulated players, for the hint button and for balancing the levels.
import {
  CURE,
  DANGERS,
  H,
  HALF,
  BLAST,
  RELIEF,
  Rescue,
  SPILL,
  FAN,
  W,
  caught,
  come,
  litOf,
  movesOf,
  random,
  work,
  type Colour,
  type Danger,
  type Level,
  type Move,
  type Now,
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
const nothing = () => {};
/**
 * The next moves in thought: whatever is close gets a match of three against it, if this level has that colour.
 * n: for how many moves he lives, spare: how many of them are free for the door, thawed: what the fire does for it.
 */
const AHEAD = 18,
  /** What thaws later counts less. */ SOON = 0.9;
const ahead = (l: Level, s: Now) => {
  const { step } = s,
    v = (d: Danger) => s.danger[d] ?? 0;
  let spare = 0,
    thawed = 0;
  for (let n = 0; n < AHEAD; n++) {
    const was = s.left;
    come(l, s, nothing);
    s.moves++;
    if (l.goals[step]?.melt && s.step === step && s.left < was) thawed += SOON ** n;
    if (caught(l, s)) return { n, spare, thawed };
    const tub = l.ties?.includes("tub") ? Math.min(v("water"), v("roof")) : 0,
      near = DANGERS.filter(
        (d) => l.colours.includes(CURE[d]) && v(d) + (d === "water" || d === "roof" ? tub : 0) > 0.7,
      );
    if (near.length)
      work(
        l,
        s,
        near
          .map((d) => CURE[d])
          .sort((a, b) => v(DANGERS.find((d) => CURE[d] === b)!) - v(DANGERS.find((d) => CURE[d] === a)!))[0],
        3,
        nothing,
      );
    else if (l.goals[s.step]?.melt && v("fire") < HALF && l.colours.includes("red")) work(l, s, "red", 3, nothing);
    else spare++;
  }
  return { n: AHEAD, spare, thawed };
};
/** In a still level: what the move does, and how long he lives after it. `knows` false: somebody who has not seen how the dangers get in each other's way. */
const stillScore = (g: Rescue, m: Move, knows: boolean, below = true) => {
  const l = knows ? g.level : { ...g.level, ties: [] },
    w = g.look(m),
    now: Now = { danger: { ...g.danger }, away: { ...g.away }, step: g.step, left: g.left, moves: g.moves + 1 },
    todo = (s: Now) => s.left + l.goals.slice(s.step + 1).reduce((a, q) => a + q.n, 0),
    before = todo(now);
  for (const { c, power } of w.shares) work(l, now, c, power, nothing);
  if (now.step >= l.goals.length) return 1000;
  let fell = 0;
  if (l.things && below) {
    const t = g.falling(m, "thing"),
      b = g.falling(m, "bomb"),
      wall = l.goals[now.step]?.blow,
      wet = l.ties?.includes("wet") && now.danger.water! >= HALF;
    if (b.out && !wet && !wall) return -900;
    fell += t.rows * 0.75 + t.out * 0.5;
    if (l.goals[now.step]?.drop) {
      now.left -= t.out;
      if (now.left <= 0) {
        now.step++;
        now.left = l.goals[now.step]?.n ?? 0;
      }
      if (now.step >= l.goals.length) return 1000;
    }
    if (wall && b.out) {
      if (now.danger.roof !== undefined) now.danger.roof = Math.min(1, now.danger.roof + BLAST);
      now.step++;
      now.left = l.goals[now.step]?.n ?? 0;
      if ((now.danger.roof ?? 0) >= 1) return -900;
      if (now.step >= l.goals.length) return 1000;
      fell += 3;
    } else if (wall) fell += b.rows * 0.75;
    else if (b.out) fell += 1.5;
    else if (!wet && !l.goals.some((q, i) => q.blow && i >= now.step))
      fell -= b.rows * (l.ties?.includes("wet") ? 0.3 : 0.9);
    else if (wet) fell += b.rows * 0.3;
  }
  /* what he wants lies in the dark: then a bigger fire is worth something */
  if (l.ties?.includes("dark") && l.goals[now.step]?.drop) {
    const x = Math.min(...g.cells.map((p, i) => (p.kind === "thing" ? i % W : W)));
    fell -= Math.max(0, x + 1 - litOf(l, now.danger.fire)) * 0.6;
  }
  let s = fell + (before - todo(now)) / 3 + w.made.length * 1.5 - (m.a === m.b ? 1.5 : 0);
  if (l.dragon && !g.quiet(w, m)) s -= g.stirred + 1 >= l.dragon ? 1000 : (l.things ? 6 : 3) + g.stirred * 3;
  /* a fire that is good for something is no worry before it is close */
  const wanted = !!l.goals[now.step]?.melt || !!l.ties?.some((t) => t === "warm" || t === "dark");
  for (const d of DANGERS) if (d !== "fire" || !wanted) s -= (now.danger[d] ?? 0) * 0.6;
  /* without green nothing ever drains, so every move with a thawed pipe is a loss */
  if (l.ties?.includes("chill") && !l.colours.includes("green") && now.danger.frost! < HALF) s -= 1.6;
  const { n, spare, thawed } = ahead(l, now);
  return s + spare * 0.5 + thawed * 1.5 - (n === 0 ? 500 : 16 / n ** 2);
};
export const score = (g: Rescue, m: Move, knows = true, below = true) => {
  if (g.level.still) return stillScore(g, m, knows, below);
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
/** The moves one can see: all of them, unless part of the board is dark. */
export const visible = (g: Rescue) => {
  const lit = g.lit,
    all = movesOf(g.cells);
  return lit < W ? all.filter((m) => m.a % W < lit && m.b % W < lit) : all;
};
/** The best move on the board now. */
export const advice = (g: Rescue, seen = visible(g), knows = true, below = true): Move | null => {
  let best: Move | null = null,
    top = -1e9;
  for (const m of seen) {
    const s = score(g, m, knows, below);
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
 * naive: the same, but has not understood how the dangers of the late levels get in each other's way.
 * door: only ever the colour of the door, and any match if there is none.
 * above: looks at the colours like the others, but not at where things lie on the board.
 * master: like colours, but sees every move.
 */
export type Skill = "swipes" | "matches" | "colours" | "naive" | "door" | "above" | "master";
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
      /* a thing in the way can leave only a barrel to tap */
      if (level.things && g.cells[a].kind === "barrel") g.tap(a);
      else if (right ? a % W < W - 1 : b < W * H) g.swap(a, b);
      continue;
    }
    const all = movesOf(g.cells);
    if (skill === "matches") {
      g.do(all[(rnd() * all.length) | 0]);
      continue;
    }
    if (skill === "door") {
      const c = g.goal!.c,
        kind = g.goal!.drop ? "thing" : g.goal!.blow ? "bomb" : null,
        worthIt = all.filter((m) => (kind ? g.falling(m, kind).rows > 0 : g.preview(m)[c]));
      g.do((worthIt.length ? worthIt : all)[(rnd() * (worthIt.length || all.length)) | 0]);
      continue;
    }
    const lit = level.still ? visible(g) : all,
      seen = skill === "master" ? lit : lit.filter(() => rnd() < 0.6),
      m = advice(g, seen, skill !== "naive", skill !== "above");
    /* without a clock nobody wakes a dragon because of a match overlooked: look again */
    if (m && level.dragon && skill !== "master" && !g.quiet(g.look(m), m) && lit.some((q) => g.quiet(g.look(q), q))) {
      wait = 30;
      continue;
    }
    if (m && (level.still || score(g, m) > 0 || skill === "master")) g.do(m);
    else wait = 30;
  }
  return g;
};
