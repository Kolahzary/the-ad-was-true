// Invents houses, and says how good they are.
import { act, begin, future, hands, solve, type Hand, type Plan, type State, type Tool } from "./rules.ts";
export const random = (seed: number) => {
  let s = (seed * 48271 + 11) % 2147483647 || 1;
  for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
export interface Wish {
  w: number;
  h: number;
  /** Which tools may be in the bag, and which must be. */
  bag: Tool[];
  must: Tool[];
  /** What the street is about. */
  about: ("baby" | "dog" | "cat" | "neighbour" | "live" | "hot" | "piano" | "snow")[];
  /** At most so many things that go wrong at the beginning. */
  trouble: number;
  least: number;
  most: number;
}
const blank = (q: Wish, r: () => number): Plan => {
  const n = q.w * q.h,
    no = () => Array<boolean>(n).fill(false),
    bag = q.must.slice(),
    rest = q.bag.filter((t) => !bag.includes(t));
  while (bag.length < 3) bag.push(rest.splice(Math.floor(r() * rest.length), 1)[0]);
  return {
    id: "",
    name: "",
    w: q.w,
    h: q.h,
    hole: no().map((_, i) => i < n - q.w && r() < 0.5),
    leak: no(),
    pipe: no(),
    live: Array(n).fill(""),
    drain: no(),
    candle: no(),
    fire: Array(n).fill(0),
    water: Array(n).fill(0),
    smoke: no(),
    window: no().map(() => r() < 0.6),
    piano: -1,
    snow: no(),
    baby: -1,
    dog: -1,
    cat: -1,
    neighbour: [],
    tools: bag
      .sort((a, b) => q.bag.indexOf(a) - q.bag.indexOf(b))
      .map((kind) => ({ kind, uses: 1, ...(kind === "bucket" ? { full: r() < 0.4 } : {}) })),
  };
};
export const troubles = (p: Plan) =>
  p.fire.filter(Boolean).length +
  p.leak.filter(Boolean).length +
  p.live.filter(Boolean).length +
  p.smoke.filter(Boolean).length +
  p.neighbour.length;
/** Whether a house makes sense before anything happens. */
export const sound = (q: Wish, p: Plan) => {
  const n = p.w * p.h,
    has = (a: Wish["about"][0]) => q.about.includes(a);
  if (has("baby") !== p.baby >= 0 || has("dog") !== p.dog >= 0 || has("cat") !== p.cat >= 0) return false;
  if (has("piano") !== p.piano >= 0 || p.snow.some((x, i) => x !== (has("snow") && i < p.w))) return false;
  if (p.neighbour.length > (has("neighbour") ? 2 : 0) || (has("neighbour") && !p.neighbour.length)) return false;
  if (!has("hot") && p.live.includes("hot")) return false;
  if (!has("live") && !has("hot") && p.live.some(Boolean)) return false;
  if ((has("live") || has("hot")) && !p.live.some(Boolean)) return false;
  if (
    troubles(p) > q.trouble ||
    p.fire.filter(Boolean).length > 3 ||
    p.live.filter(Boolean).length > 2 ||
    p.pipe.filter(Boolean).length > 2
  )
    return false;
  for (let r = 0; r < n; r++) {
    const last = r >= n - p.w;
    if (last && p.hole[r]) return false;
    if (p.drain[r] && (!last || p.live[r])) return false;
    if (p.water[r] && (p.hole[r] || p.fire[r] || p.live[r] || p.leak[r])) return false;
    if (p.leak[r] && (p.live[r] || p.fire[r] || !p.pipe[r])) return false;
    if (p.smoke[r] && (p.fire[r] || (p.window[r] && r >= p.w && p.hole[r - p.w]))) return false;
    if ([p.baby, p.dog, p.cat].includes(r) && (p.fire[r] || p.water[r] || p.smoke[r] || p.leak[r])) return false;
    if (p.candle[r] && (r !== p.cat - p.w || p.fire[r] || p.water[r])) return false;
  }
  if (p.baby >= 0 && (p.baby === p.dog || p.baby === p.cat || p.pipe[p.baby] || p.live[p.baby])) return false;
  if (p.dog >= 0 && (p.dog === p.cat || p.live[p.dog] || p.pipe[p.dog])) return false;
  if (p.cat >= 0 && (p.cat < p.w || p.pipe[p.cat])) return false;
  /* the piano stands alone, high up, and may hang over a hole already */
  if (p.piano >= 0) {
    const i = p.piano;
    if (i >= n - p.w || [p.baby, p.dog, p.cat].includes(i) || p.pipe[i] || p.live[i] || p.candle[i]) return false;
    if (p.fire[i] || p.water[i] || p.smoke[i]) return false;
  }
  for (const v of p.neighbour) if ((v.room % p.w && v.room % p.w !== p.w - 1) || v.at < 1 || v.at > 5) return false;
  return new Set(p.neighbour.map((v) => v.at)).size === p.neighbour.length;
};
/** The same house with one thing changed. */
export const change = (q: Wish, o: Plan, r: () => number): Plan => {
  const p = structuredClone(o),
    n = p.w * p.h,
    any = () => Math.floor(r() * n),
    swap = <T>(l: T[]) => {
      const a = any(),
        b = any();
      [l[a], l[b]] = [l[b], l[a]];
    };
  for (let k = r() < 0.4 ? 2 : 1; k > 0; k--) {
    const m = Math.floor(r() * (p.piano < 0 ? 18 : 20)),
      a = any();
    if (m < 2) {
      if (a < n - p.w) p.hole[a] = !p.hole[a];
    } else if (m === 2) swap(p.fire);
    else if (m === 3) p.fire[a] = p.fire[a] ? (r() < 0.5 ? 0 : 3 - Math.min(2, p.fire[a])) : 1 + Math.floor(r() * 2);
    else if (m === 4) swap(p.live);
    else if (m === 5) p.live[a] = p.live[a] ? "" : r() < 0.5 ? "on" : "hot";
    else if (m === 6) {
      const b = any();
      for (const l of [p.leak, p.pipe]) [l[a], l[b]] = [l[b], l[a]];
    } else if (m === 7) p.leak[a] = p.pipe[a] = !p.leak[a];
    else if (m === 8) p.pipe[a] = p.leak[a] || !p.pipe[a];
    else if (m === 9) p.water[a] = p.water[a] ? 0 : 1 + Math.floor(r() * 2);
    else if (m === 10) p.smoke[a] = !p.smoke[a];
    else if (m === 11) p.drain[n - 1 - (a % p.w)] = !p.drain[n - 1 - (a % p.w)];
    else if (m === 12) p.window[a] = !p.window[a];
    else if (m === 13 && p.baby >= 0) p.baby = a;
    else if (m === 14 && p.dog >= 0) p.dog = a;
    else if (m === 15 && p.cat >= 0) {
      p.cat = a;
      p.candle = p.candle.map((_, i) => i === a - p.w && r() < 0.8);
    } else if (m === 16 && q.about.includes("neighbour")) {
      if (r() < 0.25) p.neighbour.push({ room: a, at: 1 + Math.floor(r() * 4) });
      else if (r() < 0.2) p.neighbour.pop();
      else for (const v of p.neighbour) r() < 0.5 ? (v.room = any()) : (v.at = 1 + Math.floor(r() * 4));
    } else if (m > 17) p.piano = Math.floor(r() * (n - p.w));
    else if (m === 17) {
      const t = p.tools[Math.floor(r() * 3)],
        rest = q.bag.filter((b) => !p.tools.some((x) => x.kind === b));
      if (t.kind === "bucket" && r() < 0.5) t.full = !t.full;
      else if (rest.length && !q.must.includes(t.kind)) {
        t.kind = rest[Math.floor(r() * rest.length)];
        delete t.full;
        if (t.kind === "bucket") t.full = r() < 0.5;
      }
      p.tools.sort((x, y) => q.bag.indexOf(x.kind) - q.bag.indexOf(y.kind));
    }
  }
  return p;
};
/** A house in which everything stands, but nothing is good yet. */
export const invent = (q: Wish, r: () => number): Plan | null => {
  let p = blank(q, r);
  const n = p.w * p.h,
    any = () => Math.floor(r() * n);
  for (let i = 0; i < 4000; i++) {
    const c = structuredClone(p);
    if (q.about.includes("baby")) c.baby = any();
    if (q.about.includes("dog")) c.dog = any();
    if (q.about.includes("cat")) ((c.cat = any()), (c.candle = c.candle.map((_, k) => k === c.cat - c.w)));
    if (q.about.includes("neighbour")) c.neighbour = [{ room: any(), at: 1 + Math.floor(r() * 4) }];
    if (q.about.includes("piano")) c.piano = Math.floor(r() * (n - c.w));
    if (q.about.includes("snow")) c.snow = c.snow.map((_, k) => k < c.w);
    if (q.about.includes("live")) c.live[any()] = "on";
    if (q.about.includes("hot")) c.live[any()] = "hot";
    c.fire[any()] = 1;
    if (r() < 0.6) {
      const a = any();
      c.leak[a] = c.pipe[a] = true;
    }
    if (sound(q, c)) return c;
    if (i % 50 === 49) p = blank(q, r);
  }
  return null;
};
/** How often somebody saves the house who does something, anything, but nothing that loses it at once. */
export const luck = (p: Plan, games: number, long: number) => {
  const r = random(77);
  let won = 0;
  for (let i = 0; i < games; i++) {
    let s: State = begin(p);
    for (let k = 0; k < long && !s.lost; k++) {
      const l = hands(p, s);
      let q = act(p, s, l[Math.floor(r() * l.length)]);
      if (q.lost) q = act(p, s, l[Math.floor(r() * l.length)]);
      s = q;
      if (!s.lost && future(p, s).saved) {
        won++;
        break;
      }
    }
  }
  return won / games;
};
export interface Judged {
  v: number;
  way: Hand[];
  ways: number;
  luck: number;
  time: number;
  /** All three tools are needed. */
  all: number;
  /** The kinds of hands in their order: two houses with the same line feel the same. */
  line: string;
}
const CAP = 5000;
/** How much a house makes one think. Less than 10: not finished yet. */
export const judge = (q: Wish, p: Plan): Judged | null => {
  if (!sound(q, p)) return null;
  const f = future(p, begin(p)),
    none = { way: [], ways: 0, luck: 1, time: f.all.length, all: 0, line: "" };
  if (!f.lost) return { ...none, v: 0 };
  let v = Math.min(3, f.all.length) * 0.5;
  const a = solve(p, undefined, q.most, CAP);
  if (!a) return { ...none, v };
  v += 2;
  let all = 0;
  for (let i = 0; i < 3; i++)
    if (!solve({ ...p, tools: p.tools.map((t, k) => (k === i ? { ...t, uses: 0 } : t)) }, undefined, q.most + 1, CAP))
      all++;
  v += all * 2.5;
  v +=
    Math.min(a.way.length, q.least) * 0.9 -
    Math.log2(a.ways) * 0.5 -
    a.way.filter((h) => h.tool < 0).length * 0.8 -
    Math.max(0, 3 - f.all.length) * 1.5;
  /* what the street is about has to matter */
  const other = (c: Partial<Plan>) => {
    const b = solve({ ...p, ...c }, undefined, q.most, CAP);
    return !b ? 1 : b.way.length !== a.way.length ? 1 : b.ways > a.ways * 1.5 ? 0.6 : 0;
  };
  if (p.baby >= 0) v += 2 * other({ baby: -1 });
  if (p.cat >= 0) v += 2 * other({ cat: -1, candle: p.candle.map(() => false) });
  if (p.piano >= 0) v += 2 * other({ piano: -1 });
  if (p.snow.some(Boolean)) v += 2 * other({ snow: p.snow.map(() => false) });
  if (p.neighbour.length) v += 2 * other({ neighbour: [] });
  if (p.live.some(Boolean)) v += 2 * other({ live: p.live.map(() => "" as const) });
  let t = begin(p);
  const line: string[] = [],
    kinds = new Set<string>();
  for (const h of a.way) {
    const out: { kind: string }[] = [];
    t = act(p, t, h, out as never);
    line.push(h.way ?? "wait");
    if (h.way) kinds.add(h.way);
    for (const e of out)
      if (
        ["hiss", "plug", "candle", "cat", "throw", "spread", "piano", "melt"].includes(e.kind) &&
        !(h.way === "pour" && e.kind === "hiss")
      )
        kinds.add(e.kind);
  }
  if (p.dog >= 0) v += kinds.has("plug") ? 1.5 : 0;
  v += kinds.size * 0.6;
  const l = v > 9 ? luck(p, 120, q.most + 2) : 1;
  return {
    v: v - l * 25 + (v > 9 ? 0 : 25),
    way: a.way,
    ways: a.ways,
    luck: l,
    time: f.all.length,
    all,
    line: line.join(" "),
  };
};
export const climb = (q: Wish, seed: number, turns: number) => {
  const r = random(seed);
  let p = invent(q, r),
    j = p && judge(q, p),
    last = 0;
  if (!p || !j) return null;
  for (let i = 0; i < turns && i - last < 320; i++) {
    const c = change(q, p, r),
      n = judge(q, c);
    if (!n) continue;
    if (n.v > j.v) last = i;
    if (n.v >= j.v || (n.v > j.v - 1 && r() < 0.02)) {
      p = c;
      j = n;
    }
  }
  return { p, j };
};
