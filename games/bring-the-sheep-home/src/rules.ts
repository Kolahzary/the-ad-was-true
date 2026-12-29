// The meadow and what every animal wants. The same gates in the same order always give the same evening.
export const W = 9,
  H = 12,
  FLOCK = 12;
/** g: a gate. f: falls shut behind the first who goes through. w: a rotten fence, only for the ram.
 * p, q: two gates on one rope, two of each: when one opens, the other falls shut. */
export type Kind = "g" | "f" | "w" | "p" | "q";
export interface Gate {
  x: number;
  y: number;
  /** 0: on the right side of the tile, 1: at its foot. */
  d: 0 | 1;
  kind: Kind;
}
export interface Field {
  /** For every tile the meadow that it belongs to. Between two meadows there is a hedge. */
  land: string;
  gates: Gate[];
  /** The tile above the barn door, in the last row. */
  barn: number;
  sheep: number;
  black?: number;
  foxes: number[];
  hens: number[];
  dogs: number[];
  bones: number[];
  ram?: number;
  /** Clover: tile and how green, 1 to 4. */
  clover: [tile: number, green: number][];
}
export interface Beast {
  who: "fox" | "dog" | "ram" | "black";
  at: number;
  /** The next tile while it runs. */
  to: number;
  p: number;
  /** Has what it wanted, and stays there. */
  done: string;
}
export interface State {
  /** 0: shut, 1: open, 2: has fallen shut. */
  open: number[];
  /** The way of the first sheep, tile by tile; and how far everybody behind it has come. */
  way: number[];
  p: number;
  back: number[];
  beasts: Beast[];
  /** Which hens and bones are taken. */
  hens: boolean[];
  bones: boolean[];
  /** For gates that fall: where in the way of the herd they were passed. */
  passed: (number | null)[];
  caught: { fox: number; sheep: number } | null;
  home: boolean;
}
export type Note = {
  t: "eat" | "barn" | "caught" | "hens" | "bone" | "held" | "crash" | "shut" | "home" | "black";
  at: number;
  n?: number;
};
export const BARN = W * H;
const TILE = 120,
  GAP = 34,
  SPEED = { sheep: 8, black: 8, fox: 10, dog: 14, ram: 12 };
export { TILE, GAP };
export const begin = (f: Field): State => ({
  open: f.gates.map(() => 0),
  way: [f.sheep],
  p: 0,
  back: Array.from({ length: FLOCK - (f.black === undefined ? 0 : 1) }, () => 0),
  beasts: [
    ...(f.black === undefined ? [] : [{ who: "black" as const, at: f.black, to: -1, p: 0, done: "" }]),
    ...f.foxes.map((at) => ({ who: "fox" as const, at, to: -1, p: 0, done: "" })),
    ...f.dogs.map((at) => ({ who: "dog" as const, at, to: -1, p: 0, done: "" })),
    ...(f.ram === undefined ? [] : [{ who: "ram" as const, at: f.ram, to: -1, p: 0, done: "" }]),
  ],
  hens: f.hens.map(() => false),
  bones: f.bones.map(() => false),
  passed: f.gates.map(() => null),
  caught: null,
  home: false,
});
export const copy = (s: State): State => ({
  ...s,
  open: [...s.open],
  way: [...s.way],
  back: [...s.back],
  beasts: s.beasts.map((b) => ({ ...b })),
  hens: [...s.hens],
  bones: [...s.bones],
  passed: [...s.passed],
});

const edgeOf = (a: number, b: number) => (b === a + 1 ? [a, 0] : b === a - 1 ? [b, 0] : b > a ? [a, 1] : [b, 1]);
export const gateAt = (f: Field, a: number, b: number) => {
  const [t, d] = edgeOf(a, b);
  return f.gates.findIndex((g) => g.d === d && g.y * W + g.x === t);
};
/** Can one walk from a tile to the one next to it? */
export const free = (f: Field, s: State, a: number, b: number) => {
  if (b === BARN || a === BARN) return true;
  if (f.land[a] === f.land[b]) return true;
  const i = gateAt(f, a, b);
  return i >= 0 && s.open[i] === 1;
};
const around = (t: number, barn: number) => {
  const x = t % W,
    y = (t / W) | 0,
    l: number[] = [];
  if (t === barn) l.push(BARN);
  if (y < H - 1) l.push(t + W);
  if (x > 0) l.push(t - 1);
  if (x < W - 1) l.push(t + 1);
  if (y > 0) l.push(t - W);
  return l;
};
/** How far it is from everywhere to a tile; -1 where no way leads. */
const known = new WeakMap<Field, Map<number, Int16Array>>();
export const far = (f: Field, s: State, from: number, barn = false) => {
  let m = known.get(f);
  if (!m) known.set(f, (m = new Map()));
  let k = barn ? 1 : 0;
  for (const o of s.open) k = k * 2 + (o === 1 ? 1 : 0);
  k = k * 128 + from;
  let d = m.get(k);
  if (!d) m.set(k, (d = measure(f, s, from, barn)));
  return d;
};
const measure = (f: Field, s: State, from: number, barn: boolean) => {
  const d = new Int16Array(W * H + 1).fill(-1),
    q = [from];
  d[from] = 0;
  for (let i = 0; i < q.length; i++) {
    const t = q[i];
    if (t === BARN) {
      if (d[f.barn] < 0) {
        d[f.barn] = d[t] + 1;
        q.push(f.barn);
      }
      continue;
    }
    for (const n of around(t, barn ? f.barn : -1)) if (d[n] < 0 && free(f, s, t, n)) ((d[n] = d[t] + 1), q.push(n));
  }
  return d;
};
/** The next tile on the shortest way. */
const step = (f: Field, s: State, from: number, goal: number) => {
  const d = far(f, s, goal, goal === BARN);
  let best = -1;
  for (const n of around(from, goal === BARN ? f.barn : -1))
    if (d[n] >= 0 && free(f, s, from, n) && (best < 0 || d[n] < d[best])) best = n;
  return best;
};
const lead = (s: State) => s.way[s.way.length - 1];
export const length = (s: State) => (s.way.length - 1) * TILE + s.p;
/** Where a sheep is: tile, next tile, and how far between them. */
export const sheepAt = (s: State, i: number): [a: number, b: number, p: number] => {
  const q = s.back[i],
    n = Math.floor(q / TILE);
  return [s.way[n], s.way[Math.min(n + 1, s.way.length - 1)] ?? s.way[n], (q - n * TILE) / TILE];
};
export const allIn = (s: State) => s.way.at(-1) === BARN && s.back.every((q) => q >= length(s));
/** What the herd wants now: the barn, or the greenest clover. */
export const wish = (f: Field, s: State): number => {
  const at = lead(s);
  if (at === BARN) return at;
  const d = far(f, s, at, true);
  if (d[BARN] >= 0) return BARN;
  let best = at,
    green = f.clover.find((c) => c[0] === at)?.[1] ?? 0;
  for (const [t, g] of f.clover) if (d[t] >= 0 && g > green) ((best = t), (green = g));
  return best;
};
/** What an animal wants now, as a tile, and what it is. */
export const want = (f: Field, s: State, i: number): [tile: number, what: string, n: number] | null => {
  const b = s.beasts[i];
  if (b.done) return null;
  const d = far(f, s, b.at, b.who === "black");
  if (b.who === "black") {
    if (b.at === BARN) return null;
    if (allIn(s)) return d[BARN] >= 0 ? [BARN, "barn", 0] : null;
    let best = b.at,
      dry = f.clover.find((c) => c[0] === b.at)?.[1] ?? 9;
    for (const [t, g] of f.clover) if (d[t] >= 0 && g < dry) ((best = t), (dry = g));
    return best === b.at ? null : [best, "clover", 0];
  }
  let best: [number, string, number] | null = null,
    near = 1e9;
  const look = (t: number, what: string, n: number) => {
    if (t !== BARN && d[t] >= 0 && d[t] < near) ((near = d[t]), (best = [t, what, n]));
  };
  if (b.who === "fox") {
    for (let k = 0; k < s.back.length; k++) {
      look(s.way[Math.min(s.way.length - 1, Math.round(s.back[k] / TILE))], "sheep", k);
    }
    s.beasts.forEach((q, k) => q.who === "black" && q.at !== BARN && look(q.at, "black", k));
    f.hens.forEach((t, k) => !s.hens[k] && look(t, "hens", k));
  } else if (b.who === "dog") {
    s.beasts.forEach((q, k) => q.who === "fox" && !q.done && look(q.at, "fox", k));
    f.bones.forEach((t, k) => !s.bones[k] && look(t, "bone", k));
  } else
    f.gates.forEach((g, k) => {
      if (g.kind !== "w" || s.open[k]) return;
      const t = g.y * W + g.x;
      look(t, "fence", k);
      look(g.d ? t + W : t + 1, "fence", k);
    });
  return best;
};
export const place = (t: number, barn: number): [number, number] =>
  t === BARN ? [(barn % W) + 0.5, H + 0.75] : [(t % W) + 0.5, Math.floor(t / W) + 0.5];
const X = (t: number, barn: number) => (t === BARN ? barn % W : t % W) + 0.5,
  Y = (t: number) => (t === BARN ? H + 0.75 : Math.floor(t / W) + 0.5);
const mid = (f: Field, a: number, b: number, p: number): [number, number] => {
  const [x, y] = place(a, f.barn),
    [u, v] = place(b < 0 ? a : b, f.barn);
  return [x + (u - x) * p, y + (v - y) * p];
};
export const beastAt = (f: Field, b: Beast) => mid(f, b.at, b.to, b.p / TILE);
export const flockAt = (f: Field, s: State, i: number) => mid(f, ...sheepAt(s, i));
/** Whoever goes through a gate that falls. */
const through = (f: Field, s: State, a: number, b: number, herd: boolean, note: (n: Note) => void) => {
  const i = a === BARN || b === BARN ? -1 : gateAt(f, a, b);
  if (i < 0 || f.gates[i].kind !== "f" || s.open[i] !== 1) return;
  if (herd) s.passed[i] = length(s);
  else if (s.passed[i] === null) {
    s.open[i] = 2;
    note({ t: "shut", at: a, n: i });
  }
};
/** One small step of time. Says whether anybody has moved. */
export const tick = (f: Field, s: State, note: (n: Note) => void = () => {}, fast = SPEED.fox) => {
  let moved = false;
  if (s.caught || s.home) return false;
  /* the herd */
  if (lead(s) !== BARN || s.p !== 0) {
    let go = s.p !== 0;
    if (!go) {
      const w = wish(f, s);
      go = w !== lead(s);
    }
    if (go) {
      moved = true;
      if (s.p === 0) {
        const n = step(f, s, lead(s), wish(f, s));
        /* the way always ends with the tile that the first one runs to */
        s.way.push(n);
        s.p = -TILE;
      }
      s.p += SPEED.sheep;
      if (s.p >= 0) {
        s.p = 0;
        const n = s.way.length;
        through(f, s, s.way[n - 2], s.way[n - 1], true, note);
        if (lead(s) === BARN) note({ t: "barn", at: BARN });
        else if (wish(f, s) === lead(s)) note({ t: "eat", at: lead(s) });
      }
    }
  }
  const L = length(s),
    rest = s.p === 0 && (lead(s) === BARN || wish(f, s) === lead(s));
  for (let i = 0; i < s.back.length; i++) {
    const to = rest ? L : L - i * GAP;
    if (s.back[i] < to) {
      s.back[i] = Math.min(to, s.back[i] + (rest || i === 0 ? SPEED.sheep : SPEED.sheep + 2));
      moved = true;
    }
  }
  if (s.passed.some((q) => q !== null)) {
    const last = Math.min(...s.back);
    s.passed.forEach((q, i) => {
      if (q !== null && s.open[i] === 1 && last >= q) {
        s.open[i] = 2;
        note({ t: "shut", at: f.gates[i].y * W + f.gates[i].x, n: i });
      }
    });
  }
  /* everybody else */
  s.beasts.forEach((b, i) => {
    if (b.done) return;
    if (b.to < 0) {
      const w = want(f, s, i);
      if (w) {
        if (b.at === w[0]) {
          if (w[1] === "hens") ((s.hens[w[2]] = true), (b.done = "hens"), note({ t: "hens", at: b.at, n: i }));
          else if (w[1] === "bone") ((s.bones[w[2]] = true), (b.done = "bone"), note({ t: "bone", at: b.at, n: i }));
          else if (w[1] === "fence") ((s.open[w[2]] = 1), (b.done = "fence"), note({ t: "crash", at: b.at, n: w[2] }));
          moved = true;
          return;
        }
        b.to = step(f, s, b.at, w[0]);
      }
    }
    if (b.to < 0) return;
    moved = true;
    b.p += b.who === "fox" ? fast : SPEED[b.who];
    if (b.p >= TILE) {
      const a = b.at;
      b.at = b.to;
      b.to = -1;
      b.p = 0;
      through(f, s, a, b.at, false, note);
      if (b.who === "black" && b.at === BARN) note({ t: "black", at: BARN });
    }
  });
  /* who meets whom */
  for (const [i, x] of s.beasts.entries()) {
    if (x.who !== "fox" || x.done) continue;
    const [a, b] = beastAt(f, x),
      near = (t: number, u: number, v: number, p: number, reach: number) => {
        if (u === BARN) return false;
        const c = X(u, f.barn),
          d = Y(u),
          e = c + (X(v, f.barn) - c) * p - a,
          h = d + (Y(v) - d) * p - b;
        return e * e + h * h < reach * reach && t !== i;
      };
    for (const [k, y] of s.beasts.entries())
      if (y.who === "dog" && !y.done && near(k, y.at, y.to < 0 ? y.at : y.to, y.p / TILE, 0.72)) {
        x.done = y.done = "held";
        x.to = y.to = -1;
        x.p = y.p = 0;
        note({ t: "held", at: x.at, n: i });
        break;
      }
    if (x.done) continue;
    let k = -1;
    for (let n = 0; n < s.back.length && k < 0; n++) {
      const q = Math.floor(s.back[n] / TILE),
        u = s.way[q],
        v = q + 1 < s.way.length ? s.way[q + 1] : u;
      if (near(-1, u, v, (s.back[n] - q * TILE) / TILE, 0.66)) k = n;
    }
    if (k < 0 && s.beasts.some((q) => q.who === "black" && near(-1, q.at, q.to < 0 ? q.at : q.to, q.p / TILE, 0.66)))
      k = 99;
    if (k >= 0) {
      s.caught = { fox: i, sheep: k };
      note({ t: "caught", at: x.at, n: i });
      return true;
    }
  }
  if (allIn(s) && !s.beasts.some((b) => b.who === "black" && b.at !== BARN)) {
    s.home = true;
    note({ t: "home", at: BARN });
    return true;
  }
  return moved;
};
export const canTap = (f: Field, s: State, i: number) =>
  !s.caught && !s.home && f.gates[i].kind !== "w" && s.open[i] === 0;
/** The gate at the other end of the rope, or -1. */
export const partner = (f: Field, i: number) =>
  f.gates[i].kind === "p" || f.gates[i].kind === "q"
    ? f.gates.findIndex((g, k) => k !== i && g.kind === f.gates[i].kind)
    : -1;
/** Opens a gate, and says which one the rope has shut, or -1. */
export const swing = (f: Field, s: State, i: number) => {
  const k = partner(f, i),
    was = k >= 0 && s.open[k] === 1;
  s.open[i] = 1;
  if (was) s.open[k] = 0;
  return was ? k : -1;
};
/** Opens a gate and waits until nobody runs any more. */
export const tap = (f: Field, s: State, i: number, fast?: number) => {
  const n = copy(s);
  swing(f, n, i);
  let k = 0;
  while (tick(f, n, undefined, fast)) if (++k > 6000) break;
  settle(f, n);
  return n;
};
/** The way that lies behind the herd is of no use any more. */
export const settle = (f: Field, s: State) => {
  void f;
  if (s.caught) return;
  s.way = [lead(s)];
  s.p = 0;
  s.back = s.back.map(() => 0);
  s.passed = s.passed.map(() => null);
};
export const key = (s: State) =>
  s.caught ? "x" : s.home ? "h" : `${s.open.join("")}|${lead(s)}|${s.beasts.map((b) => b.done || b.at).join(",")}`;
export interface Found {
  /** The shortest order that brings everybody home. */
  best: number[] | null;
  /** How likely it is that somebody who taps without thinking wins. */
  luck: number;
  states: number;
  /** Would a slightly faster or slower fox change anything? */
  close: boolean;
  /** Ends without a way on that are not caught. */
  stuck: number;
}
export const solve = (f: Field, most = 4000, check = false, from = begin(f)): Found => {
  if (f.gates.some((g) => g.kind === "p" || g.kind === "q")) return search(f, most, check, from);
  const seen = new Map<string, { win: number[] | null; luck: number }>();
  let close = false,
    stuck = 0;
  const go = (s: State): { win: number[] | null; luck: number } => {
    if (s.home) return { win: [], luck: 1 };
    if (s.caught) return { win: null, luck: 0 };
    const k = key(s),
      old = seen.get(k);
    if (old) return old;
    const r: { win: number[] | null; luck: number } = { win: null, luck: 0 };
    seen.set(k, r);
    if (seen.size > most) return r;
    let n = 0;
    f.gates.forEach((_, i) => {
      if (!canTap(f, s, i)) return;
      const t = tap(f, s, i);
      if (check && f.foxes.length && !close) {
        const k0 = key(t);
        if (key(tap(f, s, i, 9)) !== k0 || key(tap(f, s, i, 11)) !== k0) close = true;
      }
      const q = go(t);
      n++;
      r.luck += q.luck;
      if (q.win && (!r.win || q.win.length + 1 < r.win.length)) r.win = [i, ...q.win];
    });
    if (n) r.luck /= n;
    else stuck++;
    return r;
  };
  const r = go(from);
  return { best: r.win, luck: r.luck, states: seen.size, close, stuck };
};
/** With a rope one can come back to where one was, so here everything is looked at in the order of its distance. */
const search = (f: Field, most: number, check: boolean, from: State): Found => {
  const name = (s: State) => `${key(s)}|${s.hens.join()}|${s.bones.join()}`,
    all = [{ s: from, by: -1, i: -1, to: [] as number[] }],
    at = new Map([[name(from), 0]]);
  let close = false,
    home = -1;
  for (let n = 0; n < all.length && all.length <= most; n++) {
    const { s, to } = all[n];
    if (s.home || s.caught) continue;
    f.gates.forEach((_, i) => {
      if (!canTap(f, s, i)) return;
      const t = tap(f, s, i),
        k = name(t);
      if (check && f.foxes.length && !close && (name(tap(f, s, i, 9)) !== k || name(tap(f, s, i, 11)) !== k))
        close = true;
      let m = at.get(k);
      if (m === undefined) {
        at.set(k, (m = all.length));
        all.push({ s: t, by: n, i, to: [] });
        if (t.home && home < 0) home = m;
      }
      to.push(m);
    });
  }
  let best: number[] | null = null;
  if (home >= 0) for (best = []; all[home].by >= 0; home = all[home].by) best.unshift(all[home].i);
  /* somebody who taps anything, three times as often as needed */
  let luck: number[] = all.map((q) => (q.s.home ? 1 : 0));
  for (let n = best ? best.length * 3 : 0; n > 0; n--)
    luck = all.map((q, i) => (q.to.length ? q.to.reduce((a, m) => a + luck[m], 0) / q.to.length : luck[i]));
  return {
    best,
    luck: luck[0],
    states: all.length,
    close,
    stuck: all.filter((q) => !q.to.length && !q.s.home && !q.s.caught).length,
  };
};
