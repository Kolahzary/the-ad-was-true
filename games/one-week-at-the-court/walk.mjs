// Every way through a week, added up: how likely each end is for somebody who plays in a certain way.
import * as W from "./src/week.ts";
import { beats as B } from "./src/story.ts";
const council = B.findIndex((b) => b.id === "council"),
  MONEY = ["2.kitchen", "3.gallery"],
  LATER = B.map((_, i) => new Set([...(i <= council ? MONEY : []), ...B.slice(i).flatMap((b) => b.clues ?? [])]));
/** pick(beat, state, next): which of the next states this player may choose. Without it: any. */
export const ends = (f, pick) => {
  const out = {};
  let now = new Map();
  const add = (m, s, p) => {
    if (s.end || s.at >= B.length) {
      const e = W.finish(s);
      out[e] = (out[e] ?? 0) + p;
      return;
    }
    const b = B[s.at],
      day = b.kind === "rooms" ? `${b.day}.` : "-",
      keep = s.seen
        .filter((r) => r.startsWith(day) || (pick ? LATER[s.at].has(r) : s.at <= council && MONEY.includes(r)))
        .sort(),
      k = [s.at, s.q, s.g, s.d, [...s.flags].sort(), keep].join("|"),
      o = m.get(k);
    if (o) o.p += p;
    else m.set(k, { s: { ...s, log: [], seen: keep }, p });
  };
  add(now, W.begin(f), 1);
  while (now.size) {
    const next = new Map();
    for (const { s, p } of now.values()) {
      const b = B[s.at];
      if (b.kind === "scene") {
        add(next, W.goOn(B, s), p);
        continue;
      }
      let a =
        b.kind === "rooms"
          ? b.rooms.filter((r) => !W.been(s, `${b.day}.${r}`)).map((r) => W.visit(B, s, r))
          : b.options(s).map((o) => W.choose(B, s, o.id));
      if (pick) a = pick(b, s, a);
      for (const n of a) add(next, n, p / a.length);
    }
    now = next;
  }
  return out;
};
const best = (b, s, a) => {
  const o = b.options(s).map(W.worth),
    top = Math.max(...o);
  return a.filter((_, i) => o[i] === top);
};
/** Looks into rooms anyhow, but uses what was seen there. Guesses the rest. */
export const attentive = (b, s, a) =>
  b.kind === "rooms" || !b.clues.some((c) => s.seen.includes(c) || !/^\d/.test(c)) ? a : best(b, s, a);
/** Knows everything. */
export const wise = (b, s, a) => (b.kind === "rooms" ? a : best(b, s, a));
export const over = (n, pick) => {
  const sum = {};
  for (let i = 0; i < n; i++)
    for (const [k, v] of Object.entries(ends(W.draw(i), pick))) sum[k] = (sum[k] ?? 0) + (v * 100) / n;
  return Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +v.toFixed(2)]));
};
if (process.argv[2] === "table")
  for (const [n, p] of Object.entries({ blind: null, attentive, wise }))
    console.log(n, over(+process.argv[3] || 10, p));
