// look.mjs SIZE FROM TO : what does each thing one can do matter?
import { solve } from "./rules.mjs"; import { make } from "./make.mjs";
const [size, a, b] = process.argv.slice(2).map(Number); const t0 = Date.now(); let n = 0, win = 0; const sum = {}; const W = { noMoves: { noMoves: 1 }, onlyFirst: { onlyFirst: 1 }, noBuys: { noBuys: 1 }, noGood: { noGood: 1 }, noCheap: { noCheap: 1 } };
const hist = {}; for (let s = a; s < b && Date.now() - t0 < 50000; s++) { n++; const w = make(s, size), x = solve(w); if (x.b === 99) continue; win++; hist[x.b] = (hist[x.b] ?? 0) + 1;
  for (const [k, h] of Object.entries(W)) { const y = solve(w, h, Math.min(99, x.b + 6)); const o = (sum[k] ??= { hurts: 0, lost: 0, more: 0 }); if (y.b > x.b) { o.hurts++; o.more += Math.min(6, y.b - x.b); } if (y.b > x.b + 1) o.lost++; } }
console.log(JSON.stringify({ size, n, win, ms: Date.now() - t0, hist, sum }));
