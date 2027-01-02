// Simulated players: they only steer the watchman, and see what somebody at the screen sees. Used by test.mjs and count.mjs.
import * as G from "./rules.ts";
interface P {
  x: number;
  z: number;
}
const D = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z),
  at = (p: G.Spot): P => ({ x: p[0], z: p[1] });
export const near = (g: G.Game, x: number, z: number) => {
  let d = 81;
  for (const q of g.lane)
    for (const m of q) {
      const e = (m.x - x) ** 2 + (m.z - z) ** 2;
      if (e < d) d = e;
    }
  return Math.sqrt(d);
};
/* ---------- the way round the road: dry cells of half a metre ---------- */
const S = 0.5,
  NX = 15,
  NZ = 27,
  X0 = -3.5,
  Z0 = -10.5,
  spot = (c: number): P => ({ x: X0 + (c % NX) * S, z: Z0 + Math.floor(c / NX) * S });
/** Dry ground of a road, without the walls that stand there by now. */
const dry = new Map<string, { d: boolean[]; f: Map<number, Int16Array> }>();
const ground = (g: G.Game) => {
  const key = g.l.where + g.posts.map((p) => (p.kind ? `${p.x},${p.z}` : "")).join();
  let o = dry.get(key);
  if (!o)
    dry.set(
      key,
      (o = {
        f: new Map(),
        d: Array.from({ length: NX * NZ }, (_, c) => {
          const p = spot(c);
          return (
            G.edge(g.r, p.x, p.z) > 0.02 &&
            Math.hypot(p.x - g.r.chest[0], p.z - g.r.chest[1]) > 1.05 &&
            g.posts.every((w) => !w.kind || D(w, p) > 0.55)
          );
        }),
      }),
    );
  return o;
};
const land = (d: boolean[], p: P) => {
  let b = -1,
    w = 1e9;
  for (let c = 0; c < d.length; c++)
    if (d[c]) {
      const e = D(spot(c), p);
      if (e < w) {
        w = e;
        b = c;
      }
    }
  return b;
};
/** How many cells it is from everywhere to there. */
const field = ({ d, f: all }: ReturnType<typeof ground>, to: number) => {
  let f = all.get(to);
  if (f) return f;
  f = new Int16Array(NX * NZ).fill(999);
  f[to] = 0;
  const q = [to];
  for (const c of q)
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = (c % NX) + i,
        z = Math.floor(c / NX) + j,
        n = z * NX + x;
      if (x < 0 || z < 0 || x >= NX || z >= NZ || !d[n] || f[n] < 999) continue;
      f[n] = f[c] + 1;
      q.push(n);
    }
  all.set(to, f);
  return f;
};
/** Where he has to go next to get there without running through them. */
const towards = (g: G.Game, t: P): P => {
  const h = g.hero,
    n = Math.ceil(D(h, t) / 0.5);
  let free = true;
  for (let i = 1; i < n && free; i++) {
    const x = h.x + ((t.x - h.x) * i) / n,
      z = h.z + ((t.z - h.z) * i) / n;
    if (
      (G.edge(g.r, x, z) < 0 && near(g, x, z) < 1) ||
      g.posts.some((p) => p.kind && Math.hypot(p.x - x, p.z - z) < 0.5)
    )
      free = false;
  }
  if (free) return t;
  const o = ground(g),
    { d } = o,
    f = field(o, land(d, t)),
    c = land(d, h);
  let b = c,
    w = f[c];
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const x = (c % NX) + i,
        z = Math.floor(c / NX) + j,
        k = z * NX + x;
      if (x < 0 || z < 0 || x >= NX || z >= NZ || !d[k] || f[k] >= w) continue;
      if (G.edge(g.r, (spot(k).x + h.x) / 2, (spot(k).z + h.z) / 2) < 0) continue;
      w = f[k];
      b = k;
    }
  return b === c ? t : spot(b);
};
const go = (g: G.Game, t: P | null, r = 0.2) => {
  const d = t ? D(g.hero, t) : 0;
  g.go = !t || d < r ? { x: 0, z: 0 } : { x: (t.x - g.hero.x) / d, z: (t.z - g.hero.z) / d };
};
const coin = (g: G.Game, keep: number, far = 99) => {
  let best: P | null = null,
    w = 0;
  const list = g.coins.length > 160 ? g.coins.filter((_, i) => i % 3 === 0) : g.coins;
  for (const c of list) {
    const e = D(c, g.hero);
    if (e > far || (g.phase === "fight" && e > 9)) continue;
    let n = c.chest ? 6 : 0;
    for (const o of list) if (Math.abs(o.x - c.x) < 1.3 && D(o, c) < 1.3) n++;
    const v = n / (1.2 + e);
    if (v > w && !(keep && near(g, c.x, c.z) < keep)) {
      w = v;
      best = c;
    }
  }
  return best;
};
/** How a person's thumb is: thinks every so often, points a little beside, comes a little too near. */
export interface Hand {
  slow: number;
  off: number;
  keep: number;
  /** Seconds until he does anything at all. */ late?: number;
  /** He fetches only what lies so near. */ near?: number;
}
export const HANDS: Record<"sure" | "usual" | "clumsy" | "new" | "careless" | "careful" | "waits", Hand> = {
  sure: { slow: 0.25, off: 0, keep: 1 },
  usual: { slow: 0.6, off: 0.35, keep: 0.9 },
  clumsy: { slow: 1, off: 0.6, keep: 0.6 },
  /* for the first time here */
  new: { slow: 1.3, off: 0.8, keep: 0.4, late: 7 },
  careless: { slow: 0.8, off: 0.7, keep: 0.1, late: 3 },
  careful: { slow: 1, off: 0.5, keep: 2, late: 5 },
  waits: { slow: 1, off: 0.4, keep: 1, late: 6, near: 3.5 },
};
/** What somebody wants to hire, in this order: place and kind. more: the second payment, "last" when all in the list stand, "first" before the next place. */
export interface Plan {
  list: [number, G.Kind][];
  more?: "last" | "first";
  fetch?: boolean;
  /** Where he stands while he waits; by itself beside the first place. */ stand?: P;
}
export const play = (l: G.Level, plan: Plan, hand: Hand, seed: number, max = 300, see?: (g: G.Game) => void) => {
  const g = G.start(l),
    fetch = plan.fetch ?? true,
    stand = plan.stand ?? at(l.hero);
  let t = 0,
    to: P | null = null,
    stay = false,
    r = (seed * 9301 + 49297) % 233280,
    caught = 0;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  while (!g.over && g.t < max) {
    const h = g.hero,
      d = near(g, h.x, h.z);
    if (t-- <= 0) {
      t = hand.slow * 30 * (0.6 + 0.8 * rnd());
      stay = false;
      to = null;
      if (g.t < (hand.late ?? 0)) {
        go(g, null);
        G.step(g);
        g.ev.length = 0;
        continue;
      }
      if (g.phase !== "fight") to = fetch ? coin(g, 0) : null;
      else {
        let buy: { price: number; at: G.Spot } | null = null;
        const more = () => {
          for (const [q] of plan.list) {
            const p = g.posts[q],
              o = p?.kind && G.offers(g, p)[0];
            if (o && (!buy || o.price < buy.price)) buy = o;
          }
        };
        if (plan.more === "first") more();
        if (!buy)
          for (const [q, k] of plan.list) {
            const p = g.posts[q];
            if (!p || p.kind) continue;
            buy = G.offers(g, p).find((o) => o.kind === k) ?? null;
            if (buy) break;
          }
        if (!buy && plan.more) more();
        const c = fetch ? coin(g, hand.keep, hand.near) : null,
          b = buy as { price: number; at: G.Spot } | null;
        if (b && g.purse >= b.price) {
          to = at(b.at);
          stay = true;
        } else if (c && (g.coins.length > 5 || !d || d > 6)) to = c;
        else to = stand;
        if (to && !stay && hand.off)
          to = { x: to.x + (rnd() - 0.5) * 2 * hand.off, z: to.z + (rnd() - 0.5) * 2 * hand.off };
      }
    }
    /* away from them */
    const lim = 0.55 + hand.keep * 0.5;
    if (g.phase === "fight" && d < lim) {
      let n: P | null = null,
        b = 9;
      for (const q of g.lane)
        for (const m of q)
          if (D(m, h) < b) {
            b = D(m, h);
            n = m;
          }
      if (n) go(g, { x: h.x + (h.x - n.x) * 3, z: h.z + (h.z - n.z) * 3 });
    } else if (to && D(h, to) > (stay ? 0.25 : 0.4)) go(g, g.phase === "fight" ? towards(g, to) : to, 0.05);
    else go(g, null);
    G.step(g);
    for (const e of g.ev) if (e.k === "caught") caught++;
    see?.(g);
    g.ev.length = 0;
  }
  return Object.assign(g, { caught });
};
