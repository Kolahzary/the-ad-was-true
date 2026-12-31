// Simulated players for test.mjs. A player says where the finger is, thirty times a second.
import { begin, COLS, due, middle, near, REACH, SIDE, staff, step } from "./src/rules.ts";
const BARREL = 1.4,
  BUCKETS = 8.6,
  BESIDE = 6.6,
  MOST = 240;
/** late: how many thirtieths of a second the finger is behind. A real one always is. */
export const play = (l, player, late = 0) => {
  const f = begin(l),
    said = [];
  while (!f.over && f.t < MOST) {
    said.push(player(f, l));
    if (said.length > late) f.to = said[said.length - 1 - late];
    step(f, l);
  }
  return f;
};
const paceOf = (l, c) => (c < COLS ? l.pace : (l.side?.pace ?? 1)),
  /** Seconds until something reaches the house, roughly. */
  danger = (f, l) => {
    let z = 99;
    for (let c = 0; c < COLS + SIDE; c++) z = Math.min(z, near(f, c) / paceOf(l, c));
    return z + Math.max(0, f.frozen - f.t);
  },
  /** On the street: in front of what is nearest. A slow hand looks again only every so often, a sloppy one misses. */
  sweep = (f, l, m) => {
    if (m.next > f.t) return m.at;
    m.next = f.t + m.slow;
    let best = -1,
      least = 1e9;
    for (let c = 0; c < COLS + SIDE; c++) {
      const z = near(f, c),
        v = (z / paceOf(l, c)) * l.pace + Math.abs(middle(c) - f.x) * 0.45;
      if (z > REACH || v >= least) continue;
      least = v;
      best = c;
    }
    return (m.at = best < 0 ? 5 : middle(best) + Math.sin(f.t * 7.3) * m.sloppy);
  },
  coming = (f, l, n) => [...(l.buckets ?? "").slice(f.taken, f.taken + n)].some((q) => q !== "." && q !== "x"),
  empty = (f, l) => l.buckets?.[f.taken] === "x" && due(f.taken) - f.t < 0.45;
/** From quick to clumsy: seconds between two looks, and how far the finger is off (a column is 0.6 wide). */
export const HANDS = [
  { slow: 0.25, sloppy: 0.2 },
  { slow: 0.4, sloppy: 0.35 },
  { slow: 0.5, sloppy: 0.5 },
];
/**
 * Somebody with a plan like "k12 b0 then k": first buckets until they are 12, then the barrel until 0 drops are
 * missing. "w4": on the street until a stove is 4 steps away, "n7": until a blue flame is 7 steps away, "t30": until 30 seconds are over.
 * "s2": in front of the stove in column 2 until it is out. After that whatever is behind "then", in this order.
 * back: goes to the street when something is so many seconds from the house, until: and stays until it is clear for so long.
 */
export const plan = (say, back, until, hand = HANDS[0]) => {
  const [a, b = ""] = say.split("then"),
    steps = a
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((s) => [s[0], +s.slice(1)]),
    rest = [...b.trim()],
    m = { next: 0, at: 5, on: false, i: 0, of: -1, ...hand };
  return (f, l) => {
    const d = danger(f, l),
      there = l.barrels?.[f.barrel],
      /* nobody waits at a pump that wants more than they are */
      barrel = there?.who === "pump" && !staff(f, there) ? undefined : there;
    m.on = m.on ? d <= until : d < back;
    for (; m.i < steps.length; m.i++) {
      const [w, n] = steps[m.i];
      if (w === "k" && f.squad < n && coming(f, l, 8)) break;
      if (w === "b") {
        if (m.of < 0) m.of = f.barrel;
        if (barrel && f.barrel === m.of && f.fill < barrel.need - n) break;
      }
      if (w === "w" && f.bigs[0]?.z > n) break;
      if (w === "n" && !f.cols.some((c) => c.some((q) => q.max > 1 && q.z < n))) break;
      if (w === "t" && f.t < n) break;
      if (w === "s" && f.bigs.some((q) => n >= q.col && n < q.col + q.wide)) break;
      m.of = -1;
    }
    const [w, n] = steps[m.i] ?? [];
    if (w === "s" && !(m.on && d < 1.5)) return middle(n) + Math.sin(f.t * 7.3) * m.sloppy;
    if (m.on || "wnts".includes(w ?? " ")) return sweep(f, l, m);
    const to = w ?? rest.find((q) => (q === "b" ? barrel : coming(f, l, 4)));
    return to === "b" ? BARREL : to === "k" ? (empty(f, l) ? BESIDE : BUCKETS) : sweep(f, l, m);
  };
};
/** Who doesn't decide anything: a place, a rhythm, or one place until there is nothing left in it. */
export const LAZY = {
  "stays at the barrel": () => () => BARREL,
  "stays in the middle": () => () => 5,
  "stays at the buckets": () => () => BUCKETS,
  "one after the other": () => (f) => [BARREL, 5, BUCKETS][Math.floor(f.t / 3) % 3],
  "to and fro": () => (f) => 5 + 4 * Math.sin(f.t * 0.45),
  "to and fro, quicker": () => (f) => 5 + 4 * Math.sin(f.t * 1.2),
  "to and fro, wildly": () => (f) => 5 + 4 * Math.sin(f.t * 2.6),
  "always the buckets": () => plan("then k", 0, 0),
  "always the barrel": () => plan("then b", 0, 0),
};
/** The same order from beginning to end, however well it is played. */
export const HABITS = {
  "buckets, barrel": "then kb",
  "barrel, buckets": "then bk",
  "only buckets": "then k",
  "only barrel": "then b",
};
export const SPANS = [
  [1.5, 3],
  [2.5, 5],
  [4, 8],
  [6, 10],
];
