// pick.mjs PART OF MS : weeks for the ship with four known people: s stoker (heat), f fisher (wet), c cook (snores), y young one (nothing special). Two cabins, each with a fan and a porthole.
import { HOT, WET, NOISE, solve, moves, badly, gone } from "./rules.mjs"; import { rng } from "../weeks/make.mjs"; import { play, HABITS } from "./players.mjs"; import fs from "node:fs";
const [part, of, ms] = process.argv.slice(2).map(Number), out = [], t0 = Date.now(); let n = 0, both = 0, hard = 0;
for (let s = part + 1; Date.now() - t0 < ms; s += of) { const r = rng(s * 6151 + 11); r(); r(); r(); const k = (q) => Math.floor(r() * q), pick = (l) => l[k(l.length)], D = pick([4, 5, 5]);
  const P = (o) => ({ minds: 0, snores: false, earn: 1, need: 0, ...o }), learner = k(4), second = k(3) ? (learner + 1 + k(3)) % 4 : -1;
  const ALL = { stoker: { minds: HOT }, fisher: { minds: WET }, cook: { minds: NOISE, snores: true, earn: 2 }, girl: { minds: NOISE }, boy: {}, mate: { earn: 2 }, diver: { minds: WET }, smith: { minds: HOT } };
  const crew = pick([["stoker", "fisher", "boy", "mate"], ["stoker", "fisher", "cook", "girl"], ["stoker", "cook", "girl", "boy"], ["fisher", "cook", "girl", "boy"], ["stoker", "fisher", "girl", "cook"], ["stoker", "fisher", "smith", "mate"], ["stoker", "fisher", "diver", "boy"], ["stoker", "fisher", "cook", "boy"]]);
  const people = crew.map((who) => P({ ...ALL[who], who })); people[learner].need = 1 + k(2); if (second >= 0) people[second].need = 1 + k(2);
  const order = pick([[0, 0, 1, 1], [0, 1, 0, 1], [0, 1, 1, 0]]), flip = k(2), faults = [{ cell: 0, kind: HOT }, { cell: 1, kind: HOT }, { cell: 0, kind: WET }, { cell: 1, kind: WET }].filter(() => r() < 0.75);
  const w = { beds: [2, 2], people, start: order.map((c) => c ^ flip), faults, nights: Array.from({ length: D }, () => pick([HOT, HOT, WET, HOT | WET, 0])), purse: 1 + k(6), soup: 2 + k(3), cheap: 2, good: 4, raise: 1, moves: 1, seed: s }; n++;
  const x = solve(w, {}, 3); if (x.b > 3) continue; const L = x.b + 1, no = (h) => solve(w, h, L).b > L; if (!no({ noMoves: 1 }) || !no({ noBuys: 1 })) continue; both++;
  if (HABITS.some((h) => play(w, h) <= L)) continue; hard++; const why = [["good", { noGood: 1 }], ["cheap", { noCheap: 1 }], ["later", { onlyFirst: 1 }], ["ahead", { noAhead: 1 }], ["tonight", { tonight: 1 }], ["early", { learnLast: 1 }], ["late", { learnFirst: 1 }]].filter(([, h]) => no(h)).map((q) => q[0]);
  out.push({ w, b: x.b, why }); }
fs.writeFileSync(`out/pick-${part}.json`, JSON.stringify(out)); console.log(n, both, hard);
