// Whole weeks across the river, played by somebody who plays in a certain way: how do they end?
import * as W from "./src/week.ts";
import { ABOUT, SAYS, TOPICS, claim, drawAbroad, finishFar, worlds } from "./src/abroad.ts";
import { farBeats as B } from "./src/river.ts";
export const setOut = (seed) => ({ ...W.begin(W.draw(seed)), a: drawAbroad(seed), coat: "blue" });
const early = (t) => ["greet", "gift", "game", "book", "purse"].includes(t);
/** How likely each liar is, and what is true then, for somebody who keeps the notes and thinks. */
export const odds = (s, first, seen = s.seen) => {
  const all = worlds(s, first, seen).map((w) => {
      let p = 1;
      const of = {};
      for (const t of Object.keys(TOPICS)) {
        const says = seen.filter((r) => SAYS[r]?.[0] && +r[0] < 3 === first && SAYS[r][1] === t);
        /* a lie about one of three things could have been the other lie as well */
        const q = 1 / (TOPICS[t].length - 1) ** says.filter((r) => SAYS[r][0] === w.liar).length;
        of[t] = Object.fromEntries(w.could[t].map((v) => [v, 1 / w.could[t].length]));
        p *= (w.could[t].length / TOPICS[t].length) * q;
      }
      return { liar: w.liar, p, of };
    }),
    sum = all.reduce((a, w) => a + w.p, 0);
  return all.map((w) => ({ ...w, p: w.p / sum }));
};
export const chance = (s, t, seen) => {
  const out = {};
  for (const w of odds(s, early(t), seen))
    for (const [v, p] of Object.entries(w.of[t])) out[v] = (out[v] ?? 0) + p * w.p;
  return Object.entries(out).sort((a, b) => b[1] - a[1]);
};
const any = (a, r) => a[Math.floor(r() * a.length)],
  free = (b, s) => b.rooms.filter((q) => !W.been(s, `${b.day}.${q}`)),
  has = (o, id) => o.some((q) => q.id === id);
/** Does anything. */
export const blind = (b, s, r) => (b.kind === "rooms" ? any(free(b, s), r) : any(b.options(s), r).id);
/** Always the same answer, by its place. */
export const place = (n) => (b, s, r) =>
  b.kind === "rooms" ? free(b, s)[0] : (b.options(s).at(n)?.id ?? b.options(s).at(-1).id);
/** Always the way out, if there is one. */
export const careful = (b, s, r) =>
  b.kind === "rooms"
    ? any(free(b, s), r)
    : (["mid", "refuse", "say"].find((i) => has(b.options(s), i)) ?? any(b.options(s), r).id);
/** Believes everybody. */
export const believer = (b, s, r) => {
  if (b.kind === "rooms") return any(free(b, s), r);
  if (b.id === "tell") return any(b.options(s), r).id;
  if (b.id === "who") return "mid";
  if (!ABOUT[b.id])
    return any(
      b.options(s).filter((o) => o.id !== "accept" && o.id !== "look"),
      r,
    ).id;
  const own = s.seen.filter((k) => SAYS[k][1] === ABOUT[b.id]);
  return own.length
    ? claim(s.a, any(own.filter((k) => !SAYS[k][0]).length ? own.filter((k) => !SAYS[k][0]) : own, r))
    : any(b.options(s), r).id;
};
const think = (b, s, r) => {
  if (b.id === "who" || b.id === "tell") {
    const [a] = odds(s, b.id === "who").sort((x, y) => y.p - x.p);
    return b.id === "who" && a.p < 0.6 ? "mid" : a.liar;
  }
  if (b.id === "offer") return "slip";
  if (b.id === "quiet") return "say";
  const t = ABOUT[b.id];
  if (!t) return any(b.options(s), r).id;
  const [[v, p]] = chance(s, t);
  return p < 0.51 && has(b.options(s), "mid") ? "mid" : v;
};
/** Goes anywhere, but thinks about what was said. */
export const thinker = (b, s, r) => (b.kind === "rooms" ? any(free(b, s), r) : think(b, s, r));
/** Also thinks about where to go: into the rooms after which there is the least doubt. */
export const planner = (b, s, r) => {
  if (b.kind !== "rooms") return think(b, s, r);
  const next = B.filter((q) => q.kind === "choice" && q.day === b.day),
    first = b.day < 3,
    doubt = (at) => {
      const st = { ...s, seen: at };
      let d = 1 - Math.max(...odds(st, first).map((w) => w.p));
      for (const q of next) if (ABOUT[q.id]) d += 1 - chance(st, ABOUT[q.id])[0][1];
      return d;
    };
  /* over everything that could be heard there, as far as this player knows */
  let best = null;
  for (const room of free(b, s)) {
    const key = `${b.day}.${room}`,
      [who, t] = SAYS[key];
    let sum = 0,
      all = 0;
    for (const w of odds(s, first))
      for (const [v, p] of Object.entries(w.of[t]))
        for (const lie of TOPICS[t].filter((x) => x !== v)) {
          const q = (w.p * p) / (TOPICS[t].length - 1),
            a = {
              ...s.a,
              is: { ...s.a.is, [t]: v },
              lie: { ...s.a.lie, [t]: lie },
              ...(first ? { liar: w.liar } : { next: w.liar }),
            },
            st = { ...s, a: { ...a } };
          /* what was heard before about the same thing stays as it was */
          if (s.seen.some((k) => SAYS[k][1] === t && +k[0] < 3 === first && claim(a, k) !== claim(s.a, k))) continue;
          sum +=
            q *
            (() => {
              const keep = { ...st, seen: [...s.seen, key] };
              let d = 1 - Math.max(...odds(keep, first).map((x) => x.p));
              for (const c of next) if (ABOUT[c.id]) d += 1 - chance(keep, ABOUT[c.id])[0][1];
              return d;
            })();
          all += q;
        }
    const d = all ? sum / all : doubt(s.seen);
    if (!best || d + r() * 1e-6 < best.d) best = { d, room };
  }
  return best.room;
};
export const week = (seed, player) => {
  const r = W.dice(seed * 31 + 7);
  let s = setOut(seed);
  const did = [];
  while (s.at < B.length && !s.end) {
    const b = B[s.at],
      m = b.kind === "scene" ? "+" : player(b, s, r),
      n = W.move(B, s, m);
    if (!n) throw new Error(`stuck at ${b.id} with ${m}`);
    did.push(m);
    s = n;
  }
  return { s, did, end: finishFar(s) };
};
export const many = (n, player) => {
  const out = {};
  for (let i = 0; i < n; i++) {
    const e = week(i * 7919 + 1, player).end;
    out[e] = (out[e] ?? 0) + 100 / n;
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, +v.toFixed(1)]));
};
if (process.argv[2] === "table")
  for (const [k, p, n] of [
    ["blind", blind, 4000],
    ["first", place(0), 1500],
    ["second", place(1), 1500],
    ["last", place(-1), 1500],
    ["careful", careful, 1500],
    ["believer", believer, 4000],
    ["thinker", thinker, 1500],
    ["planner", planner, 200],
  ])
    console.log(k.padEnd(9), many(n, p));
