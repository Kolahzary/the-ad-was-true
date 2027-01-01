// asks.mjs PART OF SIZE OPTIONS MS : which weeks no habit wins, and what each can't do without
import { solve, NOISE } from "./rules.mjs"; import { make } from "./make.mjs"; import { play, HABITS } from "./players.mjs"; import fs from "node:fs";
export const TAKE = { M: { noMoves: 1 }, F: { onlyFirst: 1 }, A: { noAhead: 1 }, G: { noGood: 1 }, C: { noCheap: 1 }, E: { learnLast: 1 }, L: { learnFirst: 1 }, S: { tonight: 1 } };
export function asks(w, b) { let s = ""; for (const k in TAKE) if (solve(w, TAKE[k], b + 1).b > b + 1) s += k; const q = structuredClone(w); q.people.forEach((p) => (p.snores = false)); if (solve(q, {}, b).b < b) s += "N"; return s; }
if (process.argv[1].endsWith("asks.mjs")) { const [part, of, size] = process.argv.slice(2).map(Number), o = { main: 0.75, cheap: 2, good: 4, soup: 3, same: 0.6, days: 6, purse: 2, more: 1, raise: 1, ...JSON.parse(process.argv[5] ?? "{}") }, t0 = Date.now(), ms = +(process.argv[6] ?? 50000);
  let n = 0, out = []; for (let s = part + 1; Date.now() - t0 < ms; s += of) { const w = make(s, size, o); n++; const x = solve(w, {}, 6); if (x.b > 6) continue; if (HABITS.some((h) => play(w, h) <= x.b + 1)) continue; out.push([s, size, x.b, asks(w, x.b), o]); }
  fs.writeFileSync(`found-${size}-${process.argv[7]}-${part}.json`, JSON.stringify(out)); console.log(n, out.length); }
