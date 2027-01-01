// the quick solver against one that tries everything without any shortcut, on tiny weeks
import { solve, moves, badly, buys, gone } from "./rules.mjs"; import { make } from "./make.mjs";
const all = (w, d, arr, good, m, need, b, best) => { if (b >= best) return best; if (d === w.nights.length) return need.some((x) => x > 0) ? best : b;
  for (const a of moves(w, d, arr)) for (const [c, t, g] of buys(w, d, good, m)) { const x = badly(w, d, a, good | g | t); const can = []; let base = 0, bb = b;
    w.people.forEach((p, i) => { if (x >> i & 1) bb++; else if (!gone(w, i, d)) { if (need[i] > 0) can.push(i); else base += p.earn + (p.need ? w.raise ?? 0 : 0); } });
    for (let u = 0; u < 1 << can.length; u++) { const q = need.slice(); let add = base; if (m < c) continue; can.forEach((i, j) => { if (u >> j & 1) q[i]--; else add += w.people[i].earn; });
      if (m - c + add - (w.soup ?? 0) < 0 || w.people.some((p, i) => q[i] > 0 && (p.leaves ?? 99) <= d + 1)) continue; best = all(w, d + 1, a, good | g, m - c + add - (w.soup ?? 0), q, bb, best); } } return best; };
let n = 0, bad = 0; for (let s = 1; s <= 60; s++) { const w = make(s, 1, s % 2 ? { soup: 1, raise: 1, same: 0.6 } : {}); w.nights = w.nights.slice(0, 3); w.people.forEach((p) => { if (p.leaves > 3) delete p.leaves; }); const a = solve(w).b, b = all(w, 0, w.start, 0, w.purse, w.people.map((p) => p.need), 0, 99); n++; if (a !== b) { bad++; console.log("differs", s, a, b); } }
console.log("compared", n, "different", bad);
