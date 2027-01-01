// habits.mjs PART OF SIZE: how often does a habit get as far as the best plan (or one bad night more)?
import { solve } from "./rules.mjs"; import { make } from "./make.mjs"; import { play, HABITS, name } from "./players.mjs"; const [part, of, size] = process.argv.slice(2).map(Number);
const o = { main: 0.75, cheap: 2, good: 4, soup: 2, same: 0.6, days: 6, purse: 2, more: 1, raise: 1, ...JSON.parse(process.argv[5] ?? "{}") }, sum = {}; let win = 0, none = 0, one = 0, t0 = Date.now(), groups = {};
for (let s = part + 1; Date.now() - t0 < +(process.argv[6] ?? 50000); s += of) { const w = make(s, size, o), x = solve(w, {}, 8); if (x.b > 8) continue; win++; let min = 99; for (const h of HABITS) { const b = play(w, h); if (b <= x.b) sum[name(h)] = (sum[name(h)] ?? 0) + 1; min = Math.min(min, b); } if (min > x.b) none++; if (min > x.b + 1) one++; }
console.log(JSON.stringify({ win, none, one, sum }));
