// twelve.mjs PART OF MS : one template for each week, the search fills in the numbers
import { HOT, WET, COLD, NOISE, solve } from "./rules.mjs"; import { rng } from "./make.mjs"; import { play, HABITS } from "./players.mjs"; import { TAKE } from "./asks.mjs"; import fs from "node:fs";
const P = (o = {}) => { const p = { minds: 0, snores: false, earn: 1, need: 0, ...o }; if (p.snores) p.minds |= NOISE; return p; }, base = { cheap: 2, good: 4, soup: 2, raise: 1, moves: 1 };
const T = {
  /* nobody has money: one can only move people */
  1: (k) => ({ beds: [2, 2], people: [P({ minds: HOT }), P({ minds: HOT }), P(), P()], start: k.pick([[0, 1, 0, 1], [1, 1, 0, 0], [1, 1, 0, 0]]), faults: [{ cell: 0, kind: HOT }], nights: k.nights(4, [HOT, HOT, 0]), purse: 2, without: "noMoves" }),
  /* the same fan again and again */
  2: (k) => ({ beds: [2, 2], people: [P({ earn: k.n(2) + 1 }), P(), P({ need: k.n(2) }), P()], start: [0, 0, 1, 1], faults: [{ cell: k.n(2), kind: HOT }], nights: k.nights(5, [HOT, HOT, HOT, 0]), purse: 2 + k.n(3), without: "noGood" }),
  /* two snore */
  3: (k) => ({ beds: [2, 2, 2], people: [P({ snores: true }), P({ snores: true, minds: NOISE * k.n(2) }), P({ minds: NOISE * k.n(2) }), P({ minds: HOT }), P({ need: k.n(3) }), P()], start: k.pick([[0, 1, 0, 1, 2, 2], [0, 1, 2, 0, 1, 2], [0, 2, 1, 1, 0, 2]]), faults: [{ cell: k.n(3), kind: HOT }], nights: k.nights(5, [HOT, HOT, 0]), purse: 2 + k.n(2), soup: 3, without: "quiet" }),
  /* fine until Wednesday, then rain */
  4: (k) => ({ beds: [2, 2, 1], people: [P({ minds: WET }), P({ minds: WET }), P({ snores: k.n(2) > 0 }), P({ need: 1 + k.n(2) })], start: k.pick([[0, 1, 2, 1], [1, 1, 0, 0], [1, 2, 0, 0]]), faults: [{ cell: 0, kind: WET }, { cell: 1, kind: WET, from: k.n(2) * 3 }, { cell: 2, kind: HOT }], nights: [0, k.pick([0, HOT]), WET, WET, k.pick([WET, HOT])], purse: 2, without: "noAhead" }),
  /* who has to learn in time */
  5: (k) => ({ beds: [2, 2], people: [P({ need: 2, leaves: 2 + k.n(2) }), P({ need: 2, leaves: 3 + k.n(2) }), P(), P({ earn: 2 })], start: k.pick([[0, 1, 0, 1], [0, 0, 1, 1]]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: k.pick([HOT, WET]) }], nights: k.nights(5, [HOT, WET, 0]), purse: 2 + k.n(4), without: "learnLast" }),
  /* learning pays: 3 coins a day afterwards */
  6: (k) => ({ beds: [2, 2], raise: 2, people: [P({ need: 1 + k.n(2) }), P({ need: 1 + k.n(2) }), P({ need: 2 }), P()], start: [0, 0, 1, 1], faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: HOT }], nights: k.nights(6, [HOT, HOT, 0]), purse: 2 + k.n(4), without: "learnLast" }),
  /* there isn't enough for everybody: whose turn is it? */
  7: (k) => ({ beds: [2, 2], people: [P({ need: 2 + k.n(2) }), P({ need: 2 }), P({ earn: 2 }), P()], start: k.pick([[0, 1, 0, 1], [0, 0, 1, 1]]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: HOT }, { cell: 1, kind: WET }], nights: k.nights(5, [HOT, HOT, WET, HOT | WET]), purse: 2 + k.n(3), without: "tonight" }),
  /* one can mend with their own hands, but is not paid for that day */
  8: (k) => ({ beds: [2, 2], people: [P({ hand: true, earn: 1 }), P({ need: 1 + k.n(2) }), P({ snores: k.n(2) > 0 }), P()], start: k.pick([[0, 1, 0, 1], [0, 0, 1, 1]]), faults: [{ cell: 0, kind: k.pick([HOT, COLD]) }, { cell: 1, kind: WET }, { cell: 0, kind: WET }], nights: k.nights(5, [HOT, WET, WET, HOT | WET, COLD]), purse: 1 + k.n(3), without: "noHand" }),
  /* somebody comes on Wednesday, and snores */
  9: (k) => ({ beds: [2, 2, 2], people: [P({ snores: true, comes: 2, earn: 2 }), P({ snores: true }), P({ minds: NOISE }), P({ need: 1 + k.n(2) }), P({ minds: k.pick([0, HOT]) })], start: k.pick([[0, 1, 2, 0, 1], [0, 1, 1, 0, 2], [1, 0, 2, 1, 2]]), faults: [{ cell: k.n(3), kind: HOT }, { cell: k.n(3), kind: WET }], nights: k.nights(5, [HOT, WET, 0]), purse: 2, without: "stays" }),
  /* whoever goes leaves a bed: late weeks get easier */
  10: (k) => ({ beds: [2, 2], people: [P({ need: 1 + k.n(2), leaves: 2 + k.n(2) }), P({ snores: true, earn: 2 }), P({ need: 1 + k.n(2), leaves: 2 + k.n(3) }), P({ minds: k.pick([0, WET, HOT]) })], start: k.pick([[0, 0, 1, 1], [0, 1, 0, 1]]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: WET }], nights: k.nights(6, [HOT, WET, 0]), purse: 2 + k.n(3), without: "onlyFirst" }),
  /* everybody can't stand something else */
  11: (k) => ({ beds: [2, 2, 2], people: [P({ minds: WET | COLD }), P({ minds: HOT | COLD }), P({ minds: HOT | WET }), P({ minds: HOT }), P({ need: 2, minds: COLD }), P({ need: 1 + k.n(2), minds: WET })], start: k.shuffle([0, 0, 1, 1, 2, 2]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: WET }, { cell: 2, kind: COLD }], nights: k.nights(5, [HOT | WET, WET | COLD, HOT | COLD, HOT, WET]), purse: 2, soup: 4, without: "onlyFirst" }),
  /* all of it */
  12: (k) => ({ beds: [2, 2, 2], people: [P({ hand: true }), P({ snores: true, earn: 2 }), P({ need: 2, leaves: 3 + k.n(2) }), P({ need: 1 + k.n(2), comes: 1 + k.n(2) }), P({ minds: HOT | NOISE * k.n(2) })], start: k.shuffle([0, 0, 1, 2, 2]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: WET, from: k.n(3) }, { cell: 2, kind: HOT }], nights: k.nights(6, [HOT, WET, HOT | WET, 0]), purse: 2 + k.n(3), without: "noGood" }),
};
/* second try: the same ideas, but with somebody to move AND something to pay for */
const B = {
  6: (k) => ({ beds: [2, 2], raise: 2, people: [P({ need: 1 + k.n(2) }), P({ need: 1 + k.n(2), minds: k.pick([0, HOT]) }), P({ need: k.n(3), minds: HOT }), P({ snores: k.n(2) > 0 })], start: k.pick([[0, 0, 1, 1], [0, 1, 0, 1], [1, 0, 0, 1]]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: k.pick([HOT, WET]) }], nights: k.nights(5, [HOT, HOT, WET, 0]), without: "learnLast" }),
  7: (k) => ({ beds: [2, 2], people: [P({ need: 1 + k.n(2), minds: k.pick([HOT, WET]) }), P({ need: k.n(3) }), P({ earn: 2, minds: k.pick([0, HOT]) }), P({ snores: k.n(2) > 0 })], start: k.pick([[0, 1, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1]]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: HOT }, { cell: 1, kind: WET }], nights: k.nights(5, [HOT, HOT, WET, HOT | WET]), without: "tonight" }),
  8: (k) => ({ beds: [2, 2], people: [P({ hand: true }), P({ need: 1 + k.n(2), minds: k.pick([HOT, WET]) }), P({ snores: true }), P({ minds: k.pick([0, NOISE, HOT]) })], start: k.pick([[0, 1, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1]]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: WET }, { cell: 1, kind: HOT }], nights: k.nights(5, [HOT, WET, WET, HOT | WET]), without: "noHand" }),
  9: (k) => ({ beds: [2, 2], people: [P({ snores: true, comes: 1 + k.n(2), earn: 2 }), P({ need: 1 + k.n(2), minds: k.pick([0, HOT]) }), P({ minds: k.pick([NOISE, NOISE | WET]) }), P({ need: k.n(2), minds: k.pick([0, WET]) })], start: k.pick([[0, 0, 1, 1], [1, 0, 0, 1], [0, 1, 1, 0]]), faults: [{ cell: 0, kind: k.pick([HOT, WET]) }, { cell: 1, kind: HOT }], nights: k.nights(5, [HOT, HOT, WET, 0]), without: "stays" }),
  11: (k) => ({ beds: [2, 2], people: [P({ minds: HOT }), P({ minds: WET, need: k.n(3) }), P({ minds: k.pick([HOT, WET]), need: 1 + k.n(2) }), P({ earn: 2 })], start: k.shuffle([0, 0, 1, 1]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: WET }, { cell: 1, kind: HOT, from: k.n(3) }], nights: k.nights(5, [HOT | WET, HOT, WET]), without: "onlyFirst" }),
  12: (k) => ({ beds: [2, 2], people: [P({ hand: true }), P({ snores: true, earn: 2 }), P({ need: 1 + k.n(2), leaves: 2 + k.n(2) }), P({ need: 1 + k.n(2), minds: k.pick([HOT, WET]) })], start: k.shuffle([0, 0, 1, 1]), faults: [{ cell: 0, kind: HOT }, { cell: 1, kind: WET, from: k.n(3) }, { cell: 1, kind: HOT }], nights: k.nights(6, [HOT, WET, HOT | WET, 0]), without: "noGood" }),
};
const SECOND = process.argv[5] === "both"; if (SECOND) { for (const i in T) delete T[i]; Object.assign(T, B); }
/** the same week without its idea: more bad nights (or, for things in the week, fewer) */
export const gap = (w, b) => { if (w.without === "quiet") { const q = structuredClone(w); q.people.forEach((p) => (p.snores = false)); return b - solve(q, {}, b).b; }
  if (w.without === "stays") { const q = structuredClone(w); q.people.forEach((p) => p.comes && ((p.snores = false))); return b - solve(q, {}, b).b; } return solve(w, { [w.without]: 1 }, b + 4).b - b; };
if (process.argv[1].endsWith("twelve.mjs")) { const [part, of, ms] = process.argv.slice(2).map(Number), out = {};
  for (const id of Object.keys(T).filter((_, i) => i % of === part)) { const t0 = Date.now(); let n = 0, ok = 0, idea = 0, lazy = 0; const keep = [];
    for (let s = 1; Date.now() - t0 < ms; s++) { const r = rng(s * 7907 + id * 31); r(); r(); r(); const n_ = (q) => Math.floor(r() * q), k = { n: n_, pick: (l) => l[n_(l.length)], shuffle: (l) => l.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), nights: (d, l) => Array.from({ length: d }, () => l[n_(l.length)]) };
      const w = { ...base, ...T[id](k), id: +id, seed: s }; w.soup = Math.max(0, w.people.reduce((q, p) => q + (p.comes ? 0 : p.earn), 0) - n_(4)); w.purse = 1 + n_(6); n++; const x = solve(w, {}, 3); if (x.b > 3) continue; ok++; const g = gap(w, x.b); if (g < (w.without === "stays" || w.without === "quiet" ? 1 : 2)) continue; if (SECOND && (solve(w, { noMoves: 1 }, x.b + 1).b <= x.b + 1 || solve(w, { noBuys: 1, noHand: 1 }, x.b + 1).b <= x.b + 1)) continue; idea++;
      const won = HABITS.filter((h) => play(w, h) <= x.b + 1).length; if (won) lazy++; keep.push({ w, b: x.b, g, won }); }
    keep.sort((a, b) => a.won - b.won || a.b - b.b); out[id] = keep.slice(0, 40); console.log(`${id}: tried ${n}, can be won ${ok}, the idea matters ${idea}, and no habit wins ${idea - lazy}`); }
  fs.writeFileSync(`${SECOND ? "both" : "twelve"}-${part}.json`, JSON.stringify(out)); }
