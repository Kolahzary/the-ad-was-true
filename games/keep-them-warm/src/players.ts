// Simulated players for the test: one tries anything, one does whatever is best for the next hours. The last one also tells the page
// whether a knock was answered wrongly.
import * as R from "./rules.ts";
import type { Knock, Level, State } from "./rules.ts";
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
/** Does what is best after this many hours, and never thinks further. Gives the end, and into `hours` how it was before every hour. */
export const hurries = (l: Level, deep: number, hours: State[] = []): State => {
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
    hours.push(s);
    s = to;
  }
  return s;
};
/** Closes the window the wind blows through and keeps the fire going. When the wind has turned, the plank comes down `late` hours after that,
    and one hour is wasted. Never takes it down: late = 99. Gives the degrees in the morning, 0 for a loss. */
export const reacts = (l: Level, late: number, wasted: number, fireFirst: boolean): number => {
  const turn = l.sky.indexOf("l");
  let s = R.start(l);
  while (!s.done) {
    const [r] = s.rooms,
      other = s.hour >= turn + late,
      wind = l.sky[s.hour] === "l" ? "left" : l.sky[s.hour] === "r" ? "right" : null,
      put = (item: R.Item, at: R.Spot): R.Act | null =>
        R.fits(l, s, item, 0, at) ? { do: "put", item, room: 0, at } : null,
      burn = wind && !r.on[wind] ? null : ((!r.lit && put("match", "stove")) ?? null) || put("log", "stove"),
      close = other ? put("plank", "left") : put("plank", "right"),
      a: R.Act | null =
        s.hour === wasted
          ? null
          : other && r.on.right
            ? { do: "take", room: 0, at: "right" }
            : other || !fireFirst
              ? close || burn
              : burn || close;
    s = R.step(l, s, a ?? { do: "wait" })!;
  }
  return R.won(s) ? R.coldest(s) : 0;
};
/** The best end if one knock is answered like this, whatever else is done: -99 if nobody gets through. */
export const answers = (l: Level, k: Knock, open: boolean): number => {
  let now = [R.start(l)],
    best = -99;
  while (now.length) {
    const next = new Map<string, State[]>();
    for (const s of now)
      for (const a of R.choices(l, s)) {
        if (s.hour === k.hour) {
          const r = R.doing(l, s, a).rooms.at(-1)!;
          if (!r.on[k.at] !== open) continue;
        }
        const q = R.step(l, s, a)!;
        if (q.frozen >= 0) continue;
        if (q.done) {
          best = Math.max(best, R.coldest(q));
          continue;
        }
        const key = R.shape(q),
          row = next.get(key) ?? [],
          over = (a: State, b: State) => a.rooms.every((r, n) => r.warm >= b.rooms[n].warm);
        if (!row.some((o) => over(o, q))) next.set(key, [...row.filter((o) => !over(q, o)), q]);
      }
    now = [...next.values()].flat();
  }
  return best;
};
