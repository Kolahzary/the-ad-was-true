// kind.mjs PART OF: how forgiving is a week? One evening of the best plan is replaced by what looks best for tonight; can it still be won? And which share of the evenings decides it
import fs from "node:fs"; import { solve, moves, badly, gone } from "./rules.mjs"; import { play, HABITS, name } from "./players.mjs"; const [part, of] = process.argv.slice(2).map(Number);
const all = Object.assign({}, ...[0, 1, 2, 3].map((p) => JSON.parse(fs.readFileSync(`twelve-${p}.json`)))); const bits = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
/** the rest of a week from evening d on */
const rest = (w, d, a, good, m, need) => ({ ...w, nights: w.nights.slice(d), start: a, purse: m, faults: w.faults.map((f, i) => ({ ...f, from: good >> i & 1 ? 99 : Math.max(0, (f.from ?? 0) - d) })), people: w.people.map((p, i) => ({ ...p, earn: p.need && !need[i] ? p.earn + w.raise : p.earn, need: need[i], leaves: p.leaves === undefined ? undefined : Math.max(0, p.leaves - d), comes: p.comes ? Math.max(0, p.comes - d) : undefined })) });
for (const id of Object.keys(all).filter((i) => i % of === part)) { const out = []; for (const x of all[id].slice(0, 12)) { const w = x.w, limit = x.b + 1; let steps = 0, fatal = 0;
    for (const h of [{ move: "tonight", buy: "cheap", learn: "last" }, { move: "tonight", buy: "goodelse", learn: "first" }]) { let W = w, left = limit;
      for (let d = 0; d < w.nights.length; d++) { // the habit decides this evening alone
        const one = { ...W, nights: W.nights }; const tr = {}; play(one, { ...h, tell: (s) => (tr.s ??= s) }); const s = tr.s; if (!s) break; steps++;
        const b = left - s.bad; const ok = b >= 0 && s.m >= 0 && (d === w.nights.length - 1 ? s.need.every((z) => !z) : solve(rest(W, 1, s.a, s.good, s.m, s.need), {}, b).b <= b); if (!ok) fatal++;
        const y = solve(W, {}, left); if (!y.plan) break; const p = y.plan[0]; const a = [...p.arr].map(Number), need = W.people.map((q) => q.need); let j = W.people.map((q, i) => i).filter((i) => W.people[i].need); j.forEach((i, t) => { need[i] = Math.floor(p.l / 4 ** (j.length - 1 - t)) % 4; });
        left -= bits(p.ill); W = rest(W, 1, a, p.good, p.m, need); } }
    out.push(Math.round((100 * fatal) / steps)); }
  console.log(`${id}: weeks ${all[id].length}, evenings on which a habit loses the week: ${out.join(" ")} %`); }
