import { badly, moves, buys, gone, solve } from "./rules.mjs";
const bits = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
/** Plays a week with habits. move: none | tonight | two (tonight and tomorrow). buy: none | cheap | good | goodelse | count (good if it is asked for twice more). learn: first | last | rich. slip: chance to take the second best (r) */
export function play(w, h, r = () => 1) {
  let a = w.start, good = 0, m = w.purse, bad = 0; const hand = w.people.findIndex((p) => p.hand), need = w.people.map((p) => p.need), n = need.length, D = w.nights.length, asks = (f, d) => d < D && w.nights[d] & w.faults[f].kind && d >= (w.faults[f].from ?? 0);
  for (let d = 0; d < D; d++) { let best = null;
    const arrs = h.move === "none" ? [a] : moves(w, d, a), can = h.buy === "none" ? [[0, 0, 0]] : buys(w, d, good, hand < 0 ? m : m + w.cheap);
    if (hand >= 0) { if (!gone(w, hand, d)) for (const [c, t, g] of can.slice()) if (t) can.push([c - w.cheap, t, g, 1]); for (let i = can.length - 1; i >= 0; i--) if (can[i][0] > m) can.splice(i, 1); }
    for (const b of arrs) for (const [c, t, g, by] of can) {
      if (h.buy === "cheap" && g || h.buy === "good" && t) continue; let ok = true; if (g || t) for (let f = 0; f < w.faults.length; f++) { const again = w.nights.reduce((s, _, e) => s + (e > d && asks(f, e) ? 1 : 0), 0);
        if (g >> f & 1 && !asks(f, d)) ok = false; if (h.buy === "count" && (g >> f & 1 && !again || t >> f & 1 && again && m - c >= w.good - w.cheap)) ok = false; if (h.buy === "goodelse" && t >> f & 1 && m - c >= w.good - w.cheap) ok = false; } if (!ok) continue;
      let v = 100 * bits(badly(w, d, b, good | g | t)) + c * (h.buy === "goodelse" ? 0.01 : 1) + (b === a || b.every((x, i) => x === a[i]) ? 0 : 0.5);
      if (h.move === "two" && d + 1 < D) v += 90 * Math.min(...moves(w, d + 1, b).map((e) => bits(badly(w, d + 1, e, good | g)))); v += r.slip ? r() * r.slip : 0;
      if (!best || v < best.v) best = { v, b, c, t, g, by }; }
    a = best.b; good |= best.g; m -= best.c; const x = badly(w, d, a, good | best.t); bad += bits(x);
    for (let p = 0; p < n; p++) { if (gone(w, p, d) || x >> p & 1 || best.by && p === hand) continue; const days = (w.people[p].leaves ?? D) - d;
      const l = need[p] > 0 && (h.learn === "first" || days <= need[p] + (h.learn === "safe" ? 1 : 0) || (h.learn === "rich" && m >= w.good)); if (l) need[p]--; else m += w.people[p].earn + (w.people[p].need && !need[p] ? w.raise ?? 0 : 0); }
    m -= w.soup ?? 0; h.tell?.({ a, good, m, bad, need: need.slice() }); if (m < 0) return 99; if (w.people.some((p, i) => need[i] > 0 && (p.leaves ?? D) <= d + 1)) return 99; }
  return bad;
}
export const HABITS = []; for (const move of ["none", "tonight", "two"]) for (const buy of ["none", "cheap", "good", "goodelse", "count"]) for (const learn of ["first", "last", "safe", "rich"]) HABITS.push({ move, buy, learn });
export const name = (h) => [h.move, h.buy, h.learn].join("/");
