// Simulated pilots. One flies the line of the tip with a slow and unsteady hand, the others have a habit and no plan.
import { begin, groundAt, step, STEP, starsFor, swing } from "./src/rules.ts";

const dice = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
/** Flies `f` with a hand that decides every step; `hand(p, i)` says whether the finger is down. */
export const fly = (f, hand, seen) => {
  const p = begin(f);
  for (let i = 0; i < 120 * 90 && !p.over; i++) {
    p.hold = hand(p, i);
    const ev = step(p, f);
    seen?.(p, ev);
  }
  return p;
};
const along = (line, x) => groundAt(line, x);
/** A person who knows where to be: looks a little ahead, reacts `late` seconds later, is off by up to `off` steps, changes the finger at most every `rest` seconds. */
export const follow = (lineOf, { late = 0.18, off = 6, rest = 0.12, seed = 1 } = {}) => {
  const r = dice(seed * 7919 + 13),
    queue = [],
    a = r() * 7,
    b = r() * 7,
    n = Math.round(late / STEP);
  let now = false,
    since = 9;
  return (p, i) => {
    const line = lineOf(p),
      shake = off * (Math.sin(p.t * 0.9 + a) * 0.6 + Math.sin(p.t * 2.3 + b) * 0.4),
      fast = p.v * Math.cos(p.a),
      soon = p.x + fast * (0.2 + late),
      slope = (along(line, soon + 30) - along(line, soon - 10)) / 40,
      want =
        along(line, p.x + fast * 0.1) + shake * Math.min(1, Math.max(0.2, (p.h - line[line.length - 1][1] - 60) / 60)),
      aim = Math.atan(slope) + Math.max(-0.5, Math.min(0.5, (want - p.h) / 70));
    queue.push(p.a - 0.03 < aim);
    const w = queue.length > n ? queue.shift() : false;
    since += STEP;
    if (w !== now && since > rest) {
      now = w;
      since = 0;
    }
    return now;
  };
};
/** From the last point down to the runway: a long shallow end, and the nose up over the first steps of it. */
export const down = (r, from = 200, high = 60) => [
  [r.from - from, r.h + high],
  [r.from - 20, r.h + 14],
  [r.from + 10, r.h + 6],
  [r.from + 40, r.h - 60],
  [r.to + 900, r.h - 60],
];
/** Flies to whatever comes next and looks two seconds ahead for hills, nothing more. */
export const next = (f, o) =>
  follow((p) => {
    const i = f.rings.findIndex((r) => r.x > p.x + 2),
      ru = f.runways.find((r) => r.to > p.x) ?? f.runways[f.runways.length - 1];
    let line;
    if (i >= 0) {
      const r = f.rings[i];
      line = [
        [p.x, p.h],
        [r.x, r.h - 8 + swing(r.sway, p.t)],
        [r.x + 1, r.h - 8],
      ];
    } else {
      const from = ru.from + swing(ru.sway, p.t);
      line =
        p.x < from
          ? [
              [p.x, p.h],
              [from + 10, ru.h + 6],
              [from + 40, ru.h - 60],
              [ru.to + 900, ru.h - 60],
            ]
          : [
              [p.x, ru.h - 60],
              [ru.to + 900, ru.h - 60],
            ];
    }
    /* a hill in the way */
    const last = line[line.length - 1][1];
    let need = -1e9;
    if (i >= 0 || p.x < ru.from - 40)
      for (let x = p.x; x < p.x + 190; x += 12)
        if (i >= 0 || x < ru.from - 10) need = Math.max(need, groundAt(f.land, x) + 14);
    if (need > p.h - 8 && need > last)
      line = [
        [p.x, need],
        [p.x + 1e4, need],
      ];
    return line;
  }, o);
export const HABITS = {
  nothing: () => () => false,
  hold: () => () => true,
  ...Object.fromEntries(
    [0.5, 0.8, 1.2, 2].flatMap((T) =>
      [0.25, 0.35, 0.45, 0.55, 0.7].map((d) => [`beat ${T} ${d}`, () => (p) => (p.t / T) % 1 < d]),
    ),
  ),
  random: (seed) => {
    const r = dice(seed * 31 + 7);
    let on = false,
      till = 0;
    return (p) => {
      if (p.t > till) {
        on = r() < 0.42;
        till = p.t + 0.15 + r() * 0.6;
      }
      return on;
    };
  },
};
export { starsFor };
