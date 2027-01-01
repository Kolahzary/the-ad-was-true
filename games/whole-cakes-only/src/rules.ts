// The rules: plates on a counter, slices that go where most of their kind are. No drawing in here.
/** Six kinds of cake. A plate is how many slices of each it holds, six slices at most. */
export const KINDS = 6,
  FULL = 6;
export type Plate = number[];
/** What a guest wants. whole: six of a kind. half: six slices of these two, at least two of each. small: four of a kind and nothing else. */
export type Order =
  { is: "whole"; k: number } | { is: "half"; k: number; l: number } | { is: "small"; k: number } | { is: "any" };
export interface Day {
  id: string;
  name: string;
  text?: string;
  /** Rows of the counter: . free, space nothing, c a glass cover, 1-9 the cat, who stays for that many plates, m a mouse. */
  rows: string[];
  orders: Order[];
  /** Kinds in the shop, and the number that makes the plates. */
  kinds: number[];
  seed: number;
  /** How mixed the plates are, 0 to 1. */
  mixed: number;
  /** Plates already on the counter: place, then the slices. Under a cover it can be seen, and waits until the glass opens. */
  there?: [number, Plate][];
  /** The mice: place, the kind they like, and how many slices they eat before they go. */
  mice?: [number, number, number][];
  /** Plates for three and for two stars. */
  par: [number, number];
}
export type Step =
  | { is: "put"; at: number; plate: Plate }
  | { is: "move"; k: number; n: number; from: number; to: number; over: number }
  | { is: "sell"; at: number; what: Plate; order: number }
  | { is: "open"; at: number }
  | { is: "cat"; at: number }
  | { is: "eat"; k: number; from: number; at: number }
  | { is: "mouse"; at: number };
export interface State {
  cells: (Plate | null)[];
  /** Glass covers, and for how many plates the cat still sits there. */
  covers: number[];
  cats: Record<number, number>;
  /** Plates under a cover, and the mice: what they like, and how many slices they still want. */
  under: Record<number, Plate>;
  mice: Record<number, { k: number; n: number }>;
  hand: Plate[];
  /** Plates put down so far, and made so far. */
  used: number;
  made: number;
  /** Which orders are done. */
  done: boolean[];
  sold: number;
  over: "" | "done" | "full" | "gone";
}
export const total = (p: Plate) => p.reduce((a, b) => a + b, 0);
export const wide = (d: Day) => Math.max(...d.rows.map((r) => r.length));
const ofDay = new WeakMap<Day, boolean[]>();
/** Is there a place, or is it a hole or the edge? Asked some hundred thousand times when a morning is made. */
export const isPlace = (d: Day, i: number) => {
  let all = ofDay.get(d);
  if (!all) {
    const w = wide(d);
    all = d.rows.flatMap((r) => Array.from({ length: w }, (_, x) => (r[x] ?? " ") !== " "));
    ofDay.set(d, all);
  }
  return all[i] ?? false;
};
const nextTo = new WeakMap<Day, number[][]>();
/** The places that touch, left right up down. */
export const around = (d: Day, i: number): number[] => {
  let all = nextTo.get(d);
  if (!all) {
    const w = wide(d),
      n = w * d.rows.length;
    all = Array.from({ length: n }, (_, j) =>
      [
        [0, -1],
        [-1, 0],
        [1, 0],
        [0, 1],
      ]
        .map(([x, y]) => [(j % w) + x, Math.floor(j / w) + y])
        .filter(([x, y]) => x >= 0 && x < w && y >= 0 && y < d.rows.length)
        .map(([x, y]) => y * w + x)
        .filter((q) => isPlace(d, q)),
    );
    nextTo.set(d, all);
  }
  return all[i];
};
const luck = (seed: number, i: number) => {
  let t = (seed + Math.imul(i, 0x9e3779b9)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Plate number n of a day: always the same. */
export const plateOf = (d: Day, n: number): Plate => {
  const r = (i: number) => luck(d.seed + n * 7919, i),
    p: Plate = Array(KINDS).fill(0),
    q = r(1),
    many = q < 1 - d.mixed ? 1 : q < 1 - d.mixed * 0.35 ? 2 : 3,
    pool = [...d.kinds];
  let left = [2, 3, 3, 4, 4, 5][Math.floor(r(2) * 6)];
  if (many === 1) left = Math.min(left, 4);
  for (let i = 0; i < many && left; i++) {
    const k = pool.splice(Math.floor(r(3 + i) * pool.length), 1)[0],
      rest = many - i - 1,
      c = rest ? 1 + Math.floor(r(7 + i) * Math.max(1, left - rest)) : left;
    p[k] = Math.min(4, Math.min(c, left));
    left -= p[k];
  }
  return p;
};
export const HAND = 3;
export const begin = (d: Day): State => {
  const w = wide(d),
    n = w * d.rows.length,
    s: State = {
      cells: Array(n).fill(null),
      covers: [],
      cats: {},
      under: {},
      mice: {},
      hand: [],
      used: 0,
      made: 0,
      done: d.orders.map(() => false),
      sold: 0,
      over: "",
    };
  for (let i = 0; i < n; i++) {
    const c = d.rows[Math.floor(i / w)][i % w];
    if (c === "c") s.covers.push(i);
    else if (c > "0" && c <= "9") s.cats[i] = +c;
  }
  for (const [i, p] of d.there ?? [])
    if (s.covers.includes(i)) s.under[i] = [...p];
    else s.cells[i] = [...p];
  for (const [i, k, m] of d.mice ?? []) s.mice[i] = { k, n: m };
  while (s.hand.length < HAND) s.hand.push(plateOf(d, s.made++));
  return s;
};
export const copy = (s: State): State => ({
  ...s,
  cells: s.cells.map((p) => p && [...p]),
  covers: [...s.covers],
  cats: { ...s.cats },
  under: Object.fromEntries(Object.entries(s.under).map(([i, p]) => [i, [...p]])),
  mice: Object.fromEntries(Object.entries(s.mice).map(([i, m]) => [i, { ...m }])),
  hand: s.hand.map((p) => [...p]),
  done: [...s.done],
});
export const isFree = (d: Day, s: State, i: number) =>
  i >= 0 && isPlace(d, i) && !s.cells[i] && !s.covers.includes(i) && !(i in s.cats) && !(i in s.mice);
export const places = (d: Day, s: State) => s.cells.map((_, i) => i).filter((i) => isFree(d, s, i));
export const fits = (o: Order, p: Plate) => {
  const n = total(p);
  if (o.is === "whole") return p[o.k] === FULL;
  if (o.is === "any") return p.includes(FULL);
  if (o.is === "small") return p[o.k] === 4 && n === 4;
  return p[o.k] + p[o.l] === FULL && p[o.k] > 1 && p[o.l] > 1;
};
/** A kind that nobody bakes any more, and of which too little is left for the guests. -1 if there is none. */
export const gone = (d: Day, s: State): number => {
  for (let k = 0; k < KINDS; k++) {
    if (d.kinds.includes(k) || !d.there?.some(([, p]) => p[k])) continue;
    const need = d.orders.reduce(
      (a, o, j) =>
        a +
        (s.done[j] || o.is === "any"
          ? 0
          : o.is === "half"
            ? o.k === k || o.l === k
              ? 2
              : 0
            : o.k === k
              ? o.is === "whole"
                ? FULL
                : 4
              : 0),
      0,
    );
    if (need && [...s.cells, ...Object.values(s.under)].reduce((a, p) => a + (p?.[k] ?? 0), 0) < need) return k;
  }
  return -1;
};
/** Put a plate of the hand down. Every slice goes to the touching plate where most of its kind are,
    with equal numbers to the plate that is being looked at. Whatever has changed looks around again. */
export const put = (d: Day, s: State, h: number, at: number): Step[] | null => {
  if (s.over || !s.hand[h] || !isFree(d, s, at)) return null;
  const steps: Step[] = [{ is: "put", at, plate: [...s.hand[h]] }],
    look = [at];
  s.cells[at] = s.hand[h];
  s.hand.splice(h, 1);
  s.used++;
  const sell = (i: number) => {
    const p = s.cells[i];
    if (!p) return false;
    let o = d.orders.findIndex((q, j) => !s.done[j] && q.is !== "any" && fits(q, p));
    if (o < 0) o = d.orders.findIndex((q, j) => !s.done[j] && fits(q, p));
    if (o < 0 && !p.includes(FULL)) return false;
    if (o >= 0) s.done[o] = true;
    s.sold++;
    s.cells[i] = null;
    steps.push({ is: "sell", at: i, what: p, order: o });
    for (const q of around(d, i))
      if (s.covers.includes(q)) {
        s.covers.splice(s.covers.indexOf(q), 1);
        steps.push({ is: "open", at: q });
        /* what was under the glass takes part from now on */
        if (s.under[q]) {
          s.cells[q] = s.under[q];
          delete s.under[q];
          look.push(q);
        }
      }
    return true;
  };
  const settle = () => {
    while (look.length) {
      const c = look.shift()!;
      if (!s.cells[c]) continue;
      if (sell(c)) continue;
      for (let again = true; again && s.cells[c];) {
        again = false;
        const near = around(d, c).filter((i) => s.cells[i]),
          /* the kind of which there is most goes first */
          kinds = s.cells[c]!.map((n, k) => ({ k, n: n ? n + near.reduce((a, i) => a + s.cells[i]![k], 0) : 0 }))
            .filter((q) => q.n)
            .sort((a, b) => b.n - a.n || a.k - b.k);
        for (const { k } of kinds) {
          const all = [c, ...near].filter((i) => s.cells[i] && s.cells[i]![k]);
          if (all.length < 2 || !all.includes(c)) continue;
          const n = (i: number) => s.cells[i]![k],
            goals = [...all].sort((a, b) => n(b) - n(a));
          for (const to of goals) {
            let moved = false;
            for (const from of [...goals].reverse()) {
              if (from === to || !s.cells[from]) continue;
              const m = Math.min(FULL - total(s.cells[to]!), n(from));
              /* only when the slices are more together afterwards */
              if (m <= 0 || m <= n(from) - n(to)) continue;
              s.cells[from]![k] -= m;
              s.cells[to]![k] += m;
              steps.push({ is: "move", k, n: m, from, to, over: c });
              if (!total(s.cells[from]!)) s.cells[from] = null;
              else if (from !== c && !look.includes(from)) look.push(from);
              moved = true;
            }
            if (moved) {
              if (to !== c && !look.includes(to)) look.push(to);
              sell(to);
              again = true;
              break;
            }
          }
          if (again) break;
        }
      }
      /* what is left may be just what somebody wants */
      sell(c);
    }
  };
  settle();
  /* every mouse takes one slice of what it likes from each plate that touches it */
  for (const i of Object.keys(s.mice).map(Number)) {
    const m = s.mice[i];
    for (const q of around(d, i)) {
      const p = s.cells[q];
      if (!p?.[m.k] || !m.n) continue;
      p[m.k]--;
      m.n--;
      steps.push({ is: "eat", k: m.k, from: q, at: i });
      if (!total(p)) s.cells[q] = null;
      else look.push(q);
    }
    if (!m.n) {
      delete s.mice[i];
      steps.push({ is: "mouse", at: i });
    }
  }
  settle();
  /* the cat gets up when it likes */
  for (const i of Object.keys(s.cats).map(Number))
    if (--s.cats[i] <= 0) {
      delete s.cats[i];
      steps.push({ is: "cat", at: i });
    }
  while (s.hand.length < HAND) s.hand.push(plateOf(d, s.made++));
  if (s.done.every(Boolean)) s.over = "done";
  else if (gone(d, s) >= 0) s.over = "gone";
  else if (!places(d, s).length) s.over = "full";
  return steps;
};
export const starsFor = (d: Day, s: State) =>
  s.over !== "done" ? 0 : s.used <= d.par[0] ? 3 : s.used <= d.par[1] ? 2 : 1;
