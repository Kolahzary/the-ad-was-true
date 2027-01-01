// the solver against trying everything, with a handyman and somebody who comes later (3 nights)
import { solve, moves, badly, buys, gone } from "./rules.mjs"; import { rng } from "./make.mjs";
const all = (w, d, arr, good, m, need, b, best) => { if (b >= best) return best; if (d === w.nights.length) return need.some((x) => x > 0) ? best : b; const hand = w.people.findIndex((p) => p.hand);
  for (const a of moves(w, d, arr)) for (const [c0, t, g] of buys(w, d, good, m + 2)) for (const by of t && !gone(w, hand, d) ? [0, 1] : [0]) { const c = c0 - by * w.cheap; if (c > m) continue; const x = badly(w, d, a, good | g | t); const can = []; let base = 0, bb = b;
    w.people.forEach((p, i) => { if (x >> i & 1) bb++; else if (!gone(w, i, d) && !(by && i === hand)) { if (need[i] > 0) can.push(i); else base += p.earn + (p.need ? w.raise : 0); } });
    for (let u = 0; u < 1 << can.length; u++) { const q = need.slice(); let add = base; can.forEach((i, j) => { if (u >> j & 1) q[i]--; else add += w.people[i].earn; }); const m2 = m - c + add - w.soup;
      if (m2 < 0 || w.people.some((p, i) => q[i] > 0 && (p.leaves ?? 99) <= d + 1)) continue; best = all(w, d + 1, a, good | g, m2, q, bb, best); } } return best; };
let bad = 0, won = 0, byHand = 0; for (let s = 1; s <= 150; s++) { const r = rng(s * 97), k = (n) => Math.floor(r() * n); r(); r(); const w = { beds: [2, 2], cheap: 2, good: 4, soup: k(5), raise: 1, moves: 1, purse: k(5), nights: [0, 0, 0].map(() => k(4)), faults: [{ cell: 0, kind: 1 + k(2) }, { cell: 1, kind: 1 + k(2), from: k(2) }],
    people: [{ hand: true, minds: 0, earn: 1, need: 0 }, { minds: k(16) & 11, snores: k(2) > 0, earn: 1, need: k(2) }, { minds: 0, earn: 1 + k(2), need: k(3), leaves: k(2) ? 2 : undefined }, { minds: k(2) * 8, snores: k(2) > 0, earn: 2, need: 0, comes: k(3) }], start: [[0, 0, 1, 1], [0, 1, 0, 1], [1, 0, 0, 1]][k(3)] };
  const a = solve(w).b, b = all(w, 0, w.start, 0, w.purse, w.people.map((p) => p.need), 0, 99); if (a !== b) { bad++; console.log("differs", s, a, b); } if (a < 99) won++; if (solve(w, { noHand: 1 }).b > a) byHand++; }
console.log("150 compared, different", bad, "can be won", won, "the handyman matters", byHand);
