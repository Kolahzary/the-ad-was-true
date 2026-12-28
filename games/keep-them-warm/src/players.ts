// Simulated players for the test: one tries anything, one does whatever is best for the next hours.
import * as R from "./rules.ts";
import type { Level, State } from "./rules.ts";
/** The same dice every time. */
export const dice = (n: number) => () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x7fffff;
/** How often somebody gets through the night who does anything at all. */
export const wanders = (l: Level, nights: number) => {
  const d = dice(7);
  let good = 0;
  for (let i = 0; i < nights; i++) {
    let s = R.start(l);
    while (!s.done) {
      const all = R.choices(l, s);
      s = R.step(l, s, all[Math.floor(d() * all.length)])!;
    }
    if (R.won(s)) good++;
  }
  return good / nights;
};
/** Does what is best after this many hours, and never thinks further. Gives the end. */
export const hurries = (l: Level, deep: number): State => {
  const worth = (s: State, d: number): number => {
    if (s.frozen >= 0) return s.hour - 99;
    if (!d || s.done) return Math.min(...s.rooms.filter((r) => r.who).map((r) => r.warm - R.line(r)));
    return Math.max(...R.choices(l, s).map((a) => worth(R.step(l, s, a)!, d - 1)));
  };
  let s = R.start(l);
  while (!s.done) {
    let best = -Infinity,
      to = s;
    for (const a of R.choices(l, s)) {
      const q = R.step(l, s, a)!,
        w = worth(q, deep - 1);
      if (w > best) {
        best = w;
        to = q;
      }
    }
    s = to;
  }
  return s;
};
