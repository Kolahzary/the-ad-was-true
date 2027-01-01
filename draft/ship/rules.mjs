// The warden's week, free of any place. Everything is known before: no luck.
// Evening: at most `moves` moves (swap two, or one into a free bed), money on what is broken, and each one earns or learns tomorrow.
// Night: everybody sleeps well or badly. Day: who slept badly neither earns nor learns. Whoever has to leave must have learnt enough.
// week = { beds:[2,2,2], people:[{minds:"hwn"-bits it can stand, snores, earn, need, leaves}], start:[cell per person], faults:[{cell,kind,from?}], nights:[bits of kinds], purse, cheap, good, moves, bad }
export const HOT = 1, WET = 2, COLD = 4, NOISE = 8;
const away = (w, p, d) => w.people[p].leaves !== undefined && d >= w.people[p].leaves;
/** not here in night d: has left, or comes later (then the bed is kept free) */
export const gone = (w, p, d) => away(w, p, d) || d < (w.people[p].comes ?? 0);
/** Who sleeps badly in night d. arr: cell of each, ok: bits of faults that are mended (for good or for tonight) */
export function badly(w, d, arr, ok) {
  let out = 0; const n = arr.length;
  for (let p = 0; p < n; p++) { if (gone(w, p, d)) continue; const a = w.people[p]; let why = 0;
    for (let f = 0; f < w.faults.length; f++) { const x = w.faults[f]; if (x.cell === arr[p] && d >= (x.from ?? 0) && !(ok >> f & 1) && w.nights[d] & x.kind & ~a.minds) why = 1; }
    if (!why && !(a.minds & NOISE)) for (let q = 0; q < n; q++) if (q !== p && arr[q] === arr[p] && w.people[q].snores && !gone(w, q, d)) why = 1;
    if (why) out |= 1 << p; }
  return out;
}
/** All arrangements one evening can reach. */
export function moves(w, d, arr) {
  let now = [arr]; const seen = new Map([[arr.join(""), arr]]), n = arr.length;
  for (let m = 0; m < w.moves; m++) { const next = [];
    for (const a of now) { const room = w.beds.slice(); for (let p = 0; p < n; p++) if (!away(w, p, d)) room[a[p]]--;
      const put = (b) => { const k = b.join(""); if (!seen.has(k)) { seen.set(k, b); next.push(b); } };
      for (let p = 0; p < n; p++) { if (gone(w, p, d)) continue;
        for (let c = 0; c < room.length; c++) if (c !== a[p] && room[c] > 0) { const b = a.slice(); b[p] = c; put(b); }
        for (let q = p + 1; q < n; q++) if (!gone(w, q, d) && a[p] !== a[q]) { const b = a.slice(); b[p] = a[q]; b[q] = a[p]; put(b); } } }
    now = next; }
  return [...seen.values()];
}
/** What one can buy: [money, bits for tonight, bits for good]. Only what is broken, and a cheap one only when the night asks for it. */
export function buys(w, d, good, purse, how = {}) {
  let l = [[0, 0, 0]];
  w.faults.forEach((x, f) => { if (good >> f & 1) return; const add = [];
    for (const [c, t, g] of l) {
      if (!how.noCheap && w.nights[d] & x.kind && d >= (x.from ?? 0) && c + w.cheap <= purse) add.push([c + w.cheap, t | 1 << f, g]);
      if (!how.noGood && c + w.good <= purse) add.push([c + w.good, t, g | 1 << f]); }
    l = l.concat(add); });
  return l;
}
const bits = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
/** The fewest bad nights with which everybody leaves with a trade (99: not possible). how: what is forbidden. cap: give up above it.
    Exact: a good repair is only looked at in a night in which it helps somebody, earlier it would never be better. */
export function solve(w, how = {}, cap = w.bad ?? 99) {
  const n = w.people.length, D = w.nights.length, C = w.beds.length, L = w.people.map((_, i) => i).filter((i) => w.people[i].need), F = w.faults.length;
  const code = (a) => a.reduce((x, c) => x * C + c, 0), arrs = new Map(), near = Array.from({ length: D }, () => new Map()), sick = Array.from({ length: D }, () => new Map());
  const keep = (a) => { const k = code(a); if (!arrs.has(k)) arrs.set(k, a); return k; };
  const reach = (d, k) => { let l = near[d].get(k); if (!l) near[d].set(k, l = moves(w, d, arrs.get(k)).map(keep)); return l; };
  const ill = (d, k, ok) => { const q = k * (1 << F) + ok; let x = sick[d].get(q); if (x === undefined) sick[d].set(q, x = badly(w, d, arrs.get(k), ok)); return x; };
  const hand = w.people.findIndex((p) => p.hand);
  const shops = Array.from({ length: D }, () => new Map());
  // the ways to shop for an arrangement: each bought thing must help somebody tonight
  const shop = (d, k, good) => { const q = k * (1 << F) + good; let l = shops[d].get(q); if (l) return l; l = [];
    const act = []; for (let f = 0; f < F; f++) if (!(good >> f & 1) && w.nights[d] & w.faults[f].kind && d >= (w.faults[f].from ?? 0) && arrs.get(k).some((c, p) => c === w.faults[f].cell && !gone(w, p, d))) act.push(f);
    for (let m = 0; m < 1 << act.length; m++) { const on = act.filter((_, i) => m >> i & 1); let t = 0; for (const f of on) t |= 1 << f; const x = ill(d, k, good | t);
      if (on.some((f) => ill(d, k, good | t & ~(1 << f)) === x)) continue;
      if (how.noBuys && on.length) continue;
      for (let g = 0; g < 1 << on.length; g++) { let gb = 0, c = 0; on.forEach((f, i) => { if (g >> i & 1) { gb |= 1 << f; c += w.good; } else c += w.cheap; });
        if (how.noGood && gb || how.noCheap && gb !== t) continue; l.push([c, t & ~gb, gb, x, 0]); if (hand >= 0 && t & ~gb && !gone(w, hand, d) && !how.noHand) l.push([c - w.cheap, t & ~gb, gb, x, 1]); } }
    shops[d].set(q, l); return l; };
  const need0 = L.reduce((x, p) => x * 4 + w.people[p].need, 0), unit = L.map((_, i) => 4 ** (L.length - 1 - i)), left = (l, i) => Math.floor(l / unit[i]) % 4;
  let now = new Map([[0, [{ b: 0, m: w.purse, k: keep(w.start), g: 0, l: need0, how: null }]]]), size = 0;
  for (let d = 0; d < D; d++) { const next = new Map(), days = L.map((p) => (w.people[p].leaves ?? D) - d - 1);
    for (const list of now.values()) { const s0 = list[0], to = how.noMoves || (how.onlyFirst && d) ? [s0.k] : reach(d, s0.k);
      let low = null; if (how.tonight) { low = []; for (const k of to) for (const [c, , , x] of shop(d, k, s0.g)) low.push([c, bits(x)]); }
      const least = low && new Map(list.map((s) => [s, Math.min(...low.filter((y) => y[0] <= s.m).map((y) => y[1]))]));
      for (const k of to) for (const [c, t, g, x, by] of shop(d, k, s0.g)) { const bb = bits(x);
        if (how.noAhead && k !== s0.k && bb >= bits(ill(d, s0.k, s0.g | t | g))) continue; let base = 0; const can = [];
        for (let p = 0; p < n; p++) if (!(x >> p & 1) && !gone(w, p, d) && !(by && p === hand)) { const i = L.indexOf(p); if (i >= 0 && left(s0.l, i) && !(how.learnLast && left(s0.l, i) <= days[i])) can.push(i); else base += w.people[p].earn + (i >= 0 && !left(s0.l, i) ? w.raise ?? 0 : 0); }
        for (let u = how.learnFirst ? (1 << can.length) - 1 : 0; u < 1 << can.length; u++) { let add = base, l = s0.l; can.forEach((i, j) => { if (u >> j & 1) l -= unit[i]; else add += w.people[L[i]].earn; });
          if (L.some((_, i) => left(l, i) > Math.max(0, days[i]))) continue;
          const key = (k * (1 << F) + (s0.g | g)) * 4 ** L.length + l; let q = next.get(key);
          for (const s of list) { const b = s.b + bb, m = s.m - c + add - (w.soup ?? 0); if (s.m < c || m < 0 || b > cap || least && bb > least.get(s)) continue; if (!q) next.set(key, q = []);
            if (q.some((y) => y.b <= b && y.m >= m)) continue; for (let i = q.length - 1; i >= 0; i--) if (q[i].b >= b && q[i].m <= m) q.splice(i, 1);
            q.push({ b, m, k, g: s0.g | g, l, how: [s, t, g, u, x] }); } } } }
    now = next; size += next.size; if (!next.size) return { b: 99, size }; }
  let best = null; for (const q of now.values()) for (const s of q) if (!best || s.b < best.b || (s.b === best.b && s.m > best.m)) best = s;
  if (!best) return { b: 99, size };
  const plan = []; for (let s = best; s?.how; s = s.how[0]) plan.unshift({ arr: arrs.get(s.k).join(""), tonight: s.how[1], good: s.how[2], ill: s.how[4], m: s.m, l: s.l });
  return { b: best.b, m: best.m, size, plan };
}
