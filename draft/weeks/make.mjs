import { HOT, WET, COLD, NOISE } from "./rules.mjs";
export const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
/** A random week. size 1..3 */
export function make(seed, size = 2, o = {}) { const r = rng(seed * 7919 + size); for (let i = 0; i < 5; i++) r(); const k = (n) => Math.floor(r() * n), pick = (l) => l[k(l.length)];
  const cells = [2, 3, 3][size - 1], n = [4, 5, 6][size - 1], D = o.days ?? [4, 5, 6][size - 1], kinds = [HOT, WET, COLD].slice(0, size === 1 ? 1 + k(2) : 2 + k(2));
  const people = Array.from({ length: n }, () => ({ minds: 0, snores: r() < 0.3, earn: 1 + (r() < 0.3 ? 1 : 0), need: 0 }));
  for (const p of people) { if (r() < 0.45) p.minds |= pick(kinds); if (r() < 0.3) p.minds |= NOISE; }
  const order = people.map((_, i) => i).sort(() => r() - 0.5); for (let i = 0; i < 1 + size; i++) { const p = people[order[i]]; p.need = 1 + k(2); if (r() < 0.6) p.leaves = Math.max(p.need + 1, 2 + k(D - 2)); }
  const start = []; const room = Array(cells).fill(2); for (let i = 0; i < n; i++) { let c; do c = k(cells); while (!room[c]); room[c]--; start.push(c); }
  const main = pick(kinds), faults = [], used = new Set(); for (let i = 0; i < 1 + size + k(2) + (o.more ?? 0); i++) { const c = k(cells), x = r() < (o.same ?? 0) ? main : pick(kinds); if (used.has(c + "," + x)) continue; used.add(c + "," + x); faults.push({ cell: c, kind: x, from: r() < 0.3 ? 1 + k(D - 2) : 0 }); }
  const nights = Array.from({ length: D }, () => (r() < 0.1 ? 0 : (r() < (o.main ?? 0.6) ? main : pick(kinds)) | (r() < 0.25 ? pick(kinds) : 0)));
  const cheap = o.cheap ?? 2, good = o.good ?? 4; return { seed, size, beds: Array(cells).fill(2), people, start, faults, nights, purse: (o.purse ?? 2) + k(3), soup: o.soup ?? 0, raise: o.raise ?? 0, cheap, good, moves: 1 };
}
