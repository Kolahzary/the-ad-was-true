// The race: a track of pieces, five things to use, and what each thing does where. Everybody obeys the same numbers.
export const TOOLS = ["shoes", "fins", "pick", "umbrella", "tray"] as const;
export type Tool = (typeof TOOLS)[number];
export type Kind = "road" | "river" | "cliff" | "gap" | "ice" | "down" | "mud" | "wind" | "lift";
/** Metres per second. */
export const SPEED: Record<Kind, Record<Tool, number>> = {
  road: { shoes: 7, fins: 2.8, pick: 4.8, umbrella: 5, tray: 2.6 },
  river: { shoes: 1.9, fins: 7.2, pick: 1.7, umbrella: 4.8, tray: 3.6 },
  cliff: { shoes: 1.9, fins: 1.3, pick: 6, umbrella: 1.5, tray: 1.1 },
  gap: { shoes: 2, fins: 2, pick: 2.2, umbrella: 6.6, tray: 2 },
  ice: { shoes: 3.2, fins: 2.5, pick: 6, umbrella: 5, tray: 8.6 },
  down: { shoes: 7, fins: 3, pick: 4.6, umbrella: 6, tray: 11 },
  mud: { shoes: 3, fins: 5.6, pick: 2.6, umbrella: 2.6, tray: 4.6 },
  wind: { shoes: 6.4, fins: 2.8, pick: 4.6, umbrella: 9.5, tray: 2.6 },
  /* the warm air above a chimney: only an umbrella gets in here */
  lift: { shoes: 2, fins: 2, pick: 2, umbrella: 7, tray: 2 },
};
/** How far a piece goes along and up, for every metre of its way. */
export const LEAN: Record<Kind, [number, number]> = {
  road: [1, 0],
  river: [1, 0],
  cliff: [0.24, 0.97],
  gap: [1, 0],
  ice: [1, 0],
  down: [0.86, -0.5],
  mud: [1, 0],
  wind: [1, 0],
  lift: [0.3, 0.95],
};
export interface Part {
  k: Kind;
  n: number;
  /** A stall stands at the end of it: what is in the hand stays there, and this comes into the bag instead. Whoever has one already runs past. */
  stall?: Tool;
}
export interface Fork {
  /** Whoever holds this at the sign goes the other way. */
  tool: Tool;
  other: Part[];
  main: Part[];
}
export type Piece = Part | Fork;
export interface Rival {
  name: string;
  bag: Tool[];
  /** Seconds from the edge to the hand, piece after piece, again and again. Below 0: before the edge. */
  late: number[];
  /** Never notices these. */
  blind?: Kind[];
}
export interface Track {
  id: string;
  name: string;
  pieces: Piece[];
  rivals: Rival[];
  /** What is in the bag, if it can't be chosen. */
  bag?: Tool[];
  /** What there is to choose from. */
  shelf?: Tool[];
  /** How many of them fit into the bag, if not three. */
  fits?: number;
  text?: string;
}
/** A piece of the way, with its place in the world. */
export interface Seg {
  i: number;
  k: Kind;
  n: number;
  x: number;
  y: number;
  /** The end of it. */
  x1: number;
  y1: number;
  /** Where on the whole way it begins and ends: 0 to 1. The same for both ways of a fork. */
  p0: number;
  p1: number;
  next: number;
  /** At the end of this piece: whoever holds the tool goes to `to`. */
  fork?: { tool: Tool; to: number };
  stall?: Tool;
  /** 0 on the main way, 1 on the other one. */
  way: number;
  /** In a tunnel under the main way. */
  under?: boolean;
}
const isFork = (p: Piece): p is Fork => "tool" in p;
const along = (l: Part[]) => l.reduce((a, q) => a + q.n * LEAN[q.k][0], 0);
export const END = -1;
/** Ways that go up are drawn above, the others below. */
export const UP: Tool[] = ["pick", "umbrella"],
  DEEP = 6.6;
export const layOut = (pieces: Piece[]): Seg[] => {
  const segs: Seg[] = [];
  let x = 0,
    y = 0,
    last: number[] = [];
  const add = (q: Part, x0: number, y0: number, way: number) => {
    const s: Seg = {
      i: segs.length,
      k: q.k,
      n: q.n,
      x: x0,
      y: y0,
      x1: x0 + q.n * LEAN[q.k][0],
      y1: y0 + q.n * LEAN[q.k][1],
      p0: 0,
      p1: 0,
      next: END,
      way,
      ...(q.stall && { stall: q.stall }),
    };
    segs.push(s);
    return s;
  };
  const link = (to: number) => {
    for (const i of last) segs[i].next = to;
  };
  for (const p of pieces) {
    if (!isFork(p)) {
      const s = add(p, x, y, 0);
      link(s.i);
      last = [s.i];
      x += p.n * LEAN[p.k][0];
      y += p.n * LEAN[p.k][1];
      continue;
    }
    /* both ways end at the same place: the last piece of the shorter one gets longer */
    const a = p.main.map((q) => ({ ...q })),
      b = p.other.map((q) => ({ ...q })),
      d = along(a) - along(b),
      s = d > 0 ? b : a,
      e = s[s.length - 1];
    e.n += Math.abs(d) / LEAN[e.k][0];
    const from = last[0],
      lay = (l: Part[], way: number, y0: number) => {
        let u = x,
          v = y0,
          first = -1,
          was = -1;
        for (const q of l) {
          const t = add(q, u, v, way);
          if (first < 0) first = t.i;
          else segs[was].next = t.i;
          was = t.i;
          u += q.n * LEAN[q.k][0];
          v += q.n * LEAN[q.k][1];
        }
        return { first, was, v, u };
      },
      up = UP.includes(p.tool),
      m = lay(a, 0, y),
      o = lay(b, 1, up ? y : y - DEEP);
    /* a way below runs along under the other one, a way above ends a little higher */
    {
      let i = o.first,
        x0 = x,
        y0 = y - DEEP;
      if (up) {
        x0 = segs[i].x1;
        y0 = segs[i].y1;
        i = segs[i].next;
      }
      for (let q = o.first; q !== END && segs[q]; q = segs[q].next) segs[q].under = !up;
      const y1 = up ? Math.max(o.v, m.v + 3.4) : Math.min(y, m.v) - DEEP,
        at = (u: number) => y0 + ((y1 - y0) * (u - x0)) / (o.u - x0);
      for (; i !== END && segs[i]; i = segs[i].next) {
        segs[i].y = at(segs[i].x);
        segs[i].y1 = at(segs[i].x1);
      }
    }
    segs[from].next = m.first;
    segs[from].fork = { tool: p.tool, to: o.first };
    last = [m.was, o.was];
    x = m.u;
    y = m.v;
  }
  /* how far along: measured on the main way */
  let sum = 0;
  const main = segs.filter((s) => !s.way),
    all = main.reduce((a, s) => a + s.n, 0);
  for (const s of main) {
    s.p0 = sum / all;
    sum += s.n;
    s.p1 = sum / all;
  }
  for (const s of segs)
    if (s.fork) {
      let t = segs[s.fork.to],
        n = 0;
      const own: Seg[] = [];
      while (t && t.way) {
        own.push(t);
        n += t.n;
        t = segs[t.next];
      }
      const a = s.p1,
        b = t ? t.p0 : 1;
      let u = 0;
      for (const q of own) {
        q.p0 = a + ((b - a) * u) / n;
        u += q.n;
        q.p1 = a + ((b - a) * u) / n;
      }
    }
  return segs;
};

/* ---------- a runner ---------- */
/** Steps per second. */
export const HZ = 60;
/** The striped ground before every edge, in metres: a change here costs nothing. */
export const STRIPES = 3.4;
/** Steps that a change costs anywhere else, and how fast one is meanwhile. */
export const CHANGE = 27,
  HOP = 0.3;
export const BOOST = 1.22;
export interface Runner {
  seg: number;
  /** Metres into the piece. */
  at: number;
  tool: Tool;
  /** What it has with it. Only a stall changes that. */
  bag: Tool[];
  /** Chosen on the stripes: in the hand as soon as the edge comes. */
  next: Tool | null;
  change: number;
  boost: number;
  stun: number;
  /** Good changes in a row. */
  row: number;
  /** Steps it took, or -1 on the way. */
  done: number;
  way: number[];
  good: number;
  /** What it left at the last stall, in which step, and at the end of which piece. */
  left?: { t: Tool; now: number; seg: number };
}
export const newRunner = (tool: Tool, bag: readonly Tool[] = [tool]): Runner => ({
  seg: 0,
  at: 0,
  tool,
  bag: [...bag],
  next: null,
  change: 0,
  boost: 0,
  stun: 0,
  row: 0,
  done: -1,
  way: [0],
  good: 0,
});
export const onStripes = (segs: Seg[], r: Runner) => {
  const s = segs[r.seg];
  return s.next !== END && s.n - r.at <= Math.min(STRIPES, s.n * 0.6);
};
export type Tapped = "same" | "stripes" | "hop" | "";
export const tap = (segs: Seg[], r: Runner, t: Tool): Tapped => {
  if (r.done >= 0) return "";
  if (onStripes(segs, r)) {
    if (t === (r.next ?? r.tool)) return "same";
    r.next = t === r.tool ? null : t;
    return "stripes";
  }
  if (t === r.tool) return "same";
  r.tool = t;
  r.next = null;
  r.change = CHANGE;
  r.boost = 0;
  r.row = 0;
  return "hop";
};
export const speedOf = (segs: Seg[], r: Runner) =>
  SPEED[segs[r.seg].k][r.tool] * (r.stun > 0 ? 0.12 : r.change > 0 ? HOP : r.boost > 0 ? BOOST : 1);
export type Event = "" | "edge" | "good" | "end";
/** One step of time. */
export const step = (segs: Seg[], r: Runner, now: number): Event => {
  if (r.done >= 0) return "";
  r.at += speedOf(segs, r) / HZ;
  if (r.change) r.change--;
  if (r.boost) r.boost--;
  if (r.stun) r.stun--;
  const s = segs[r.seg];
  if (r.at < s.n) return "";
  if (s.next === END) {
    r.done = now + 1 - (r.at - s.n) / (speedOf(segs, r) / HZ);
    r.at = s.n;
    return "end";
  }
  const from = r.tool;
  if (r.next) {
    r.tool = r.next;
    r.next = null;
  }
  if (s.stall && !r.bag.includes(s.stall)) {
    r.left = { t: r.tool, now, seg: r.seg };
    r.bag[r.bag.indexOf(r.tool)] = s.stall;
    r.tool = s.stall;
  }
  const to = s.fork && s.fork.tool === r.tool ? s.fork.to : s.next,
    k = segs[to].k,
    old = s.fork && s.fork.tool === from ? segs[s.fork.to].k : segs[s.next].k;
  r.at -= s.n;
  r.seg = to;
  r.way.push(to);
  if (r.tool === from) return "edge";
  r.change = 0;
  if (SPEED[k][r.tool] <= SPEED[old][from]) {
    r.row = 0;
    return "edge";
  }
  r.row++;
  r.good++;
  r.boost = 26 + Math.min(5, r.row) * 6;
  return "good";
};
export const progress = (segs: Seg[], r: Runner) => {
  if (r.done >= 0) return 1;
  const s = segs[r.seg];
  return s.p0 + ((s.p1 - s.p0) * r.at) / s.n;
};
export const best = (k: Kind, bag: readonly Tool[]) => bag.reduce((a, b) => (SPEED[k][b] > SPEED[k][a] ? b : a));

/* ---------- somebody who plays by a plan ---------- */
/** Seconds from piece i to the end with this bag, every change on the stripes. */
export const plan = (segs: Seg[], bag: readonly Tool[], blind: readonly Kind[] = []) => {
  const time: number[] = [],
    other: boolean[] = [],
    secs = (i: number): number => {
      if (i === END) return 0;
      if (time[i] !== undefined) return time[i];
      const s = segs[i],
        a = secs(s.next),
        f = s.fork && bag.includes(s.fork.tool) && !blind.includes(segs[s.fork.to].k) ? secs(s.fork.to) : 1e9;
      other[i] = f < a;
      return (time[i] = s.n / SPEED[s.k][best(s.k, bag)] + Math.min(a, f));
    };
  secs(0);
  return { time, other };
};
export interface Hands {
  bag: Tool[];
  late: number[];
  blind?: Kind[];
  /** Leaves at a stall whatever is in the hand just then, without a thought. */
  careless?: boolean;
}
/** The best way from piece i to the end with this bag, stalls and all: seconds, the next piece, and what is in the hand at the edge. */
export interface Step {
  secs: number;
  to: number;
  hold: Tool;
}
export const planStalls = (segs: Seg[], careless = false) => {
  const known = new Map<string, Step>(),
    from = (i: number, bag: readonly Tool[]): Step => {
      if (i === END) return { secs: 0, to: END, hold: bag[0] };
      const id = `${i} ${[...bag].sort().join()}`,
        old = known.get(id);
      if (old) return old;
      const s = segs[i],
        own = best(s.k, bag),
        run = s.n / SPEED[s.k][own];
      let out: Step = { secs: 1e9, to: END, hold: own };
      if (s.next === END) out = { secs: run, to: END, hold: own };
      else
        for (const hold of bag) {
          const swap = s.stall && !bag.includes(s.stall);
          if (swap && careless && hold !== own) continue;
          const now = swap ? bag.map((t) => (t === hold ? s.stall! : t)) : bag,
            hand = swap ? s.stall! : hold,
            to = s.fork && s.fork.tool === hand ? s.fork.to : s.next,
            /* with the wrong thing in the hand behind the edge one stumbles */
            wrong = best(segs[to].k, now) === hand ? 0 : 0.35,
            secs = run + wrong + from(to, now).secs;
          if (secs < out.secs - 1e-9) out = { secs, to, hold };
        }
      known.set(id, out);
      return out;
    };
  return from;
};
/** Like hands below, for a track with stalls. */
const handsAtStalls = (segs: Seg[], h: Hands) => {
  const plan = planStalls(segs, h.careless);
  let n = 0,
    planned = -1,
    due = -1,
    want: Tool | null = null;
  return (r: Runner, now: number): Tool | null => {
    if (r.done >= 0) return null;
    const s = segs[r.seg];
    if (planned !== r.seg) {
      planned = r.seg;
      n++;
      /* the stall put something into the hand that is wrong here */
      const own = best(s.k, r.bag);
      if (!want && SPEED[s.k][own] > SPEED[s.k][r.tool] * 1.05 && r.left && now - r.left.now < 3) {
        want = own;
        due = now + 12;
      }
    }
    const late = h.late[n % h.late.length];
    if (want && now >= due) {
      const t = want;
      want = null;
      if (t !== r.tool && r.bag.includes(t)) return t;
    }
    if (s.next === END || want) return null;
    const q = plan(r.seg, r.bag),
      k = segs[q.to].k,
      left = ((s.n - r.at) / speedOf(segs, r)) * HZ,
      held = r.next ?? r.tool,
      swap = s.stall && !r.bag.includes(s.stall),
      /* it matters what is in the hand at the edge, not only behind it */
      must = swap || q.to !== s.next || s.fork?.tool === held;
    if (q.hold === held || (swap && h.careless)) return null;
    if (!must && SPEED[k][q.hold] <= SPEED[k][held] * 1.05) return null;
    if (left <= Math.max(1, -late * HZ) + 1) {
      due = now + Math.max(0, left + (must ? Math.min(late * HZ, -3) : late * HZ));
      want = q.hold;
      if (now >= due) {
        want = null;
        return q.hold;
      }
    }
    return null;
  };
};
/** Decides in every step whether to tap, and what. Knows the track, but has its own hands. */
export const hands = (segs: Seg[], h: Hands) => {
  if (segs.some((s) => s.stall)) return handsAtStalls(segs, h);
  const { other } = plan(segs, h.bag, h.blind);
  let n = 0,
    /* when the thing for the piece it stands on is due */
    due = -1,
    want: Tool | null = null,
    planned = -1;
  return (r: Runner, now: number): Tool | null => {
    if (r.done >= 0) return null;
    const s = segs[r.seg];
    /* one look ahead per piece */
    if (planned !== r.seg) {
      planned = r.seg;
      n++;
    }
    const late = h.late[n % h.late.length];
    if (want && now >= due) {
      const t = want;
      want = null;
      if (t !== r.tool) return t;
    }
    if (s.next === END) return null;
    const to = other[r.seg] ? s.fork!.to : s.next,
      k = segs[to].k,
      t = other[r.seg] ? s.fork!.tool : best(k, h.bag),
      left = ((s.n - r.at) / speedOf(segs, r)) * HZ;
    if (h.blind?.includes(k)) return null;
    /* not worth it for a puddle */
    if (SPEED[k][t] <= SPEED[k][r.next ?? r.tool] * 1.05 && !other[r.seg]) return null;
    if (!want && left <= Math.max(1, -late * HZ) + 1) {
      due = now + Math.max(0, left + late * HZ);
      want = t;
      /* at a sign one must be in time, or the other way is gone */
      if (other[r.seg] && late >= 0) due = now + Math.max(0, left - 3);
      if (now >= due) {
        want = null;
        return (r.next ?? r.tool) === t ? null : t;
      }
    }
    return null;
  };
};
export const firstOf = (segs: Seg[], bag: readonly Tool[]) => best(segs[0].k, bag);
/** A whole race of one alone. */
export const runAlone = (segs: Seg[], h: Hands) => {
  const r = newRunner(firstOf(segs, h.bag), h.bag),
    brain = hands(segs, h);
  let now = 0;
  while (r.done < 0 && now < 60 * 240) {
    const t = brain(r, now);
    if (t) tap(segs, r, t);
    step(segs, r, now);
    now++;
  }
  return { r, secs: r.done / HZ };
};
export const bagsOf = (shelf: readonly Tool[], fits = 3) => {
  const out: Tool[][] = [];
  if (fits < 3) {
    for (let a = 0; a < shelf.length; a++) for (let b = a + 1; b < shelf.length; b++) out.push([shelf[a], shelf[b]]);
    return out;
  }
  for (let a = 0; a < shelf.length; a++)
    for (let b = a + 1; b < shelf.length; b++)
      for (let c = b + 1; c < shelf.length; c++) out.push([shelf[a], shelf[b], shelf[c]]);
  return out;
};
