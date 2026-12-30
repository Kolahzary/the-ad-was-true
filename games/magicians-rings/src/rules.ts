// The rules, without a page. One rule for everything: through a ring one gets only at its gap.
// A bead gets past another ring only where that ring has its gap. A ring comes off when at every place where another one lies on top of it
// there is a gap, its own or the other's, all at the same moment.
// Two rings on one silk ribbon turn together, until one of them comes off. Then the ribbon falls.
/** Places a ring can stand in, all the way round. */
export const N = 24;
/** Where a ring stands when it is gone. */
export const GONE = N;
export interface Ring {
  /** Its middle and how big it is. A thumb is about half a unit wide. */
  x: number;
  y: number;
  r: number;
  /** Notches from its first gap, which is always at 0. */
  gaps: number[];
  beads: number[];
  /** Nailed to the wall: it can't be turned. It still comes off when nothing holds it. */
  nail?: boolean;
}
export interface Cross {
  i: number;
  j: number;
  /** The notch on ring i, and the one on ring j. */
  pi: number;
  pj: number;
  x: number;
  y: number;
  /** Which one lies on top. */
  top: number;
  /** How far the worse one is from its notch, in degrees. */
  off: number;
}
/** A silk ribbon between two rings: when one turns, the other turns too, the same way round (1) or the other way (-1). */
export interface Tie {
  i: number;
  j: number;
  way: 1 | -1;
}
export interface Tangle {
  rings: Ring[];
  cross: Cross[];
  start: number[];
  ties?: Tie[];
}
const TAU = Math.PI * 2,
  mod = (a: number) => ((a % N) + N) % N;

/** Where circles cross. `tops` has one letter for each place, 1 if the later ring lies on top. */
export const crossings = (rings: Pick<Ring, "x" | "y" | "r">[], tops: string): Cross[] => {
  const out: Cross[] = [];
  for (let i = 0; i < rings.length; i++)
    for (let j = i + 1; j < rings.length; j++) {
      const a = rings[i],
        b = rings[j],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy);
      if (d >= a.r + b.r || d <= Math.abs(a.r - b.r)) continue;
      const u = (a.r * a.r - b.r * b.r + d * d) / (2 * d),
        h = Math.sqrt(a.r * a.r - u * u);
      for (const s of [1, -1]) {
        const x = a.x + (u * dx - s * h * dy) / d,
          y = a.y + (u * dy + s * h * dx) / d,
          at = (c: { x: number; y: number }) => (Math.atan2(y - c.y, x - c.x) / TAU) * N,
          p = at(a),
          q = at(b),
          off = Math.max(Math.abs(p - Math.round(p)), Math.abs(q - Math.round(q))) * (360 / N);
        out.push({
          i,
          j,
          pi: mod(Math.round(p)),
          pj: mod(Math.round(q)),
          x,
          y,
          top: tops[out.length] === "1" ? j : i,
          off,
        });
      }
    }
  return out;
};

/** One place as ring `me` sees it. */
interface Place {
  c: Cross;
  o: number;
  mine: number;
  its: number;
  /** The other one lies on top here. */
  under: boolean;
}
export interface Table {
  n: number;
  at: Place[][];
  gap: boolean[][];
  bead: boolean[][];
  nail: boolean[];
  /** For ring i at notch a and ring o: one bit for each notch of o that doesn't go, or that holds i. */
  stop: Int32Array;
  hold: Int32Array;
  /** The other ring on the ribbon, or -1, and which way round that one goes. */
  mate: number[];
  way: number[];
}
const has = (l: number[]) => Array.from({ length: N }, (_, k) => l.includes(k));
export const tableOf = (t: Pick<Tangle, "rings" | "cross" | "ties">): Table => {
  const n = t.rings.length,
    at: Place[][] = t.rings.map(() => []),
    gap = t.rings.map((r) => has(r.gaps)),
    bead = t.rings.map((r) => has(r.beads)),
    stop = new Int32Array(n * N * n),
    hold = new Int32Array(n * N * n);
  for (const c of t.cross) {
    at[c.i].push({ c, o: c.j, mine: c.pi, its: c.pj, under: c.top === c.j });
    at[c.j].push({ c, o: c.i, mine: c.pj, its: c.pi, under: c.top === c.i });
  }
  for (let i = 0; i < n; i++)
    for (const p of at[i])
      for (let a = 0; a < N; a++)
        for (let b = 0; b < N; b++) {
          const m = mod(p.mine - a),
            h = mod(p.its - b),
            k = (i * N + a) * n + p.o;
          if ((bead[i][m] && !gap[p.o][h]) || (bead[p.o][h] && !gap[i][m])) stop[k] |= 1 << b;
          if (p.under && !gap[i][m] && !gap[p.o][h]) hold[k] |= 1 << b;
        }
  const mate = t.rings.map(() => -1),
    way = t.rings.map(() => 1);
  for (const q of t.ties ?? []) {
    mate[q.i] = q.j;
    mate[q.j] = q.i;
    way[q.i] = way[q.j] = q.way;
  }
  return { n, at, gap, bead, nail: t.rings.map((r) => !!r.nail), stop, hold, mate, way };
};
/** The ring that turns with ring i just now, or -1. */
export const mateOf = (t: Table, s: ArrayLike<number>, i: number) =>
  t.mate[i] >= 0 && s[t.mate[i]] !== GONE ? t.mate[i] : -1;
/** Two rings on one ribbon count as one: touching the other of them is still the same turn. */
export const handOf = (t: Table, i: number) => (t.mate[i] >= 0 ? Math.min(i, t.mate[i]) : i);
/** Nailed, or on a ribbon with a ring that is. */
export const stuck = (t: Table, s: ArrayLike<number>, i: number) => {
  const m = mateOf(t, s, i);
  return t.nail[i] || (m >= 0 && t.nail[m]);
};

/** Can ring i stand at notch a, with the others where they are? */
export const fits = (t: Table, s: ArrayLike<number>, i: number, a: number) => {
  for (let o = 0; o < t.n; o++) if ((t.stop[(i * N + a) * t.n + o] >> s[o]) & 1) return false;
  return true;
};
export const held = (t: Table, s: ArrayLike<number>, i: number) => {
  for (let o = 0; o < t.n; o++) if ((t.hold[(i * N + s[i]) * t.n + o] >> s[o]) & 1) return true;
  return false;
};
/** Takes away every ring that nothing holds, and says which, in that order. */
export const drop = (t: Table, s: number[] | Uint8Array): number[] => {
  const off: number[] = [];
  for (let go = true; go;) {
    go = false;
    for (let i = 0; i < t.n; i++)
      if (s[i] !== GONE && !held(t, s, i)) {
        s[i] = GONE;
        off.push(i);
        go = true;
      }
  }
  return off;
};
/** What is in the way when ring i wants to go one notch further, with the ring on its ribbon. */
export interface Bump {
  /** The place, whose bead it is, and the ring that has no gap there. */
  c: Cross;
  bead: number;
  ring: number;
}
export const bumps = (t: Table, was: ArrayLike<number>, i: number, by: 1 | -1): Bump[] => {
  const out: Bump[] = [],
    s = Array.from(was),
    o = mateOf(t, s, i);
  s[i] = mod(s[i] + by);
  if (o >= 0) s[o] = mod(s[o] + by * t.way[i]);
  for (const me of o >= 0 ? [i, o] : [i])
    for (const p of t.at[me]) {
      if (s[p.o] === GONE || (me === o && p.o === i)) continue;
      const m = mod(p.mine - s[me]),
        h = mod(p.its - s[p.o]);
      if (t.bead[me][m] && !t.gap[p.o][h]) out.push({ c: p.c, bead: me, ring: p.o });
      else if (t.bead[p.o][h] && !t.gap[me][m]) out.push({ c: p.c, bead: p.o, ring: me });
    }
  return out;
};
/** The places at which something lies on top of ring i and holds it. */
export const holders = (t: Table, s: ArrayLike<number>, i: number): Cross[] =>
  s[i] === GONE
    ? []
    : t.at[i]
        .filter((p) => p.under && s[p.o] !== GONE && !t.gap[i][mod(p.mine - s[i])] && !t.gap[p.o][mod(p.its - s[p.o])])
        .map((p) => p.c);
/** One notch further, in place. False if something is in the way; then nothing has changed. */
export const nudge = (t: Table, s: number[], i: number, by: 1 | -1): number[] | false => {
  if (s[i] === GONE || stuck(t, s, i)) return false;
  return shift(t, s, i, by) && drop(t, s);
};
/** Turns ring i, and the one on its ribbon at the same moment, if both can stand there. */
const shift = (t: Table, s: number[] | Uint8Array, i: number, by: number) => {
  const a = mod(s[i] + by),
    o = mateOf(t, s, i);
  if (o < 0) {
    if (!fits(t, s, i, a)) return false;
    s[i] = a;
    return true;
  }
  const was = s[i],
    its = s[o];
  s[i] = a;
  s[o] = mod(its + by * t.way[i]);
  if (fits(t, s, i, a) && fits(t, s, o, s[o])) return true;
  s[i] = was;
  s[o] = its;
  return false;
};

export interface Turn {
  ring: number;
  to: number[];
}
export interface Way {
  turns: Turn[];
  seen: number;
}
/** The fewest turns until everything is off. A turn is one ring, as far as one likes; `last` is the ring that is still in the hand and
    costs nothing. Null if there is no way, or none among the first `most` positions. */
export const solve = (t: Table, start: number[], last = -1, most = Infinity): Way | null => {
  const n = t.n,
    W = Array.from({ length: n }, (_, i) => 25 ** (n - 1 - i)),
    size = 25 ** n,
    all = size - 1, // every ring at 24
    from = new Map<number, number>(),
    /* one bit for "seen", and one for each ring whose turn has already gone through here */
    been = new Uint8Array(size),
    SEEN = 128,
    s = new Uint8Array(n),
    read = (k: number) => {
      for (let i = 0; i < n; i++) s[i] = Math.floor(k / W[i]) % 25;
    },
    code = () => {
      let k = 0;
      for (let i = 0; i < n; i++) k += s[i] * W[i];
      return k;
    };
  let count = 1;
  const s0 = start.slice();
  drop(t, s0);
  s.set(s0);
  const first = code();
  been[first] = SEEN;
  /** Everything that one turn of ring i, or of the ring on its ribbon, reaches from k0. It also goes on through positions that were known before: only a turn of the
      same ring that came through here has already been everywhere this one can go. */
  const turn = (k0: number, i: number, out: number[]) => {
    const bit = 1 << i;
    if (been[k0] & bit) return;
    been[k0] |= bit;
    const pile = [k0];
    while (pile.length) {
      const k = pile.pop()!;
      read(k);
      /* when one of two is off, the other goes on alone */
      const me = s[i] === GONE && t.mate[i] >= 0 ? t.mate[i] : i;
      if (s[me] === GONE || stuck(t, s, me)) continue;
      for (let d = 1; d < N; d += N - 2) {
        if (!shift(t, s, me, d)) continue;
        drop(t, s);
        const q = code();
        read(k);
        if (been[q] & bit) continue;
        been[q] |= bit;
        pile.push(q);
        if (been[q] & SEEN) continue;
        been[q] |= SEEN;
        count++;
        from.set(q, k0 * n + i);
        out.push(q);
      }
    }
  };
  let level = [first];
  if (last >= 0) {
    const free: number[] = [];
    turn(first, handOf(t, last), free);
    level = level.concat(free);
  }
  while (level.length) {
    if (been[all]) {
      const turns: Turn[] = [];
      for (let k = all; k !== first;) {
        const f = from.get(k)!;
        read(k);
        const to = [...s];
        k = Math.floor(f / n);
        read(k);
        /* of two on a ribbon, the one that stays in the hand to the end */
        const i = f % n,
          o = t.mate[i];
        turns.unshift({ ring: o < 0 || legOf(t, [...s], i, to) ? i : o, to });
      }
      return { turns, seen: count };
    }
    const next: number[] = [];
    for (const k of level) {
      if (count > most) return null;
      for (let i = 0; i < n; i++) if (handOf(t, i) === i) turn(k, i, next);
    }
    level = next;
  }
  return null;
};

/* ---------- a tangle as one line ----------
   rings with | between them: x y r in hundredths, beads, start, and then g and more gaps, n for a nail. Then a / and who lies on top.
   With ribbons one more / and each of them: 0+2 for the same way round, 0-2 for the other way. */
export const pack = (t: Tangle) =>
  `${t.rings
    .map(
      (r, i) =>
        `${Math.round(r.x * 100)} ${Math.round(r.y * 100)} ${Math.round(r.r * 100)} ${r.beads.join(".") || "-"} ${t.start[i]}${r.gaps.length > 1 ? ` g${r.gaps.slice(1).join(".")}` : ""}${r.nail ? " n" : ""}`,
    )
    .join(
      "|",
    )}/${t.cross.map((c) => (c.top === c.j ? 1 : 0)).join("")}${t.ties?.length ? `/${t.ties.map((q) => `${q.i}${q.way > 0 ? "+" : "-"}${q.j}`).join(" ")}` : ""}`;
export const unpack = (line: string): Tangle => {
  const [rs, tops, tied] = line.split("/"),
    start: number[] = [],
    rings = rs.split("|").map((q): Ring => {
      const [x, y, r, beads, at, ...more] = q.split(" "),
        g = more.find((m) => m[0] === "g");
      start.push(+at);
      return {
        x: +x / 100,
        y: +y / 100,
        r: +r / 100,
        beads: beads === "-" ? [] : beads.split(".").map(Number),
        gaps: [0, ...(g ? g.slice(1).split(".").map(Number) : [])],
        ...(more.includes("n") ? { nail: true } : {}),
      };
    });
  const ties = tied?.split(" ").map((q): Tie => ({ i: +q[0], j: +q[2], way: q[1] === "+" ? 1 : -1 }));
  return { rings, cross: crossings(rings, tops), start, ...(ties ? { ties } : {}) };
};

/** How to do a turn: notches to go in one direction first, below zero against the clock. Going on from there may need another look. */
export const legOf = (t: Table, from: number[], ring: number, to: number[]): number => {
  const key = (s: number[]) => s.join(),
    goal = key(to),
    seen = new Set([key(from)]);
  let level: { s: number[]; by: number; leg: number; bent: boolean }[] = [
    { s: from.slice(), by: 0, leg: 0, bent: false },
  ];
  while (level.length) {
    const next: typeof level = [];
    for (const q of level)
      for (const by of [1, -1] as const) {
        const s = q.s.slice();
        if (!nudge(t, s, ring, by) || seen.has(key(s))) continue;
        const bent = q.bent || (q.by !== 0 && q.by !== by),
          leg = bent ? q.leg : q.leg + by;
        if (key(s) === goal) return leg;
        seen.add(key(s));
        next.push({ s, by, leg, bent });
      }
    level = next;
  }
  return 0;
};
/** Turns for three stars, and for two. */
export const parOf = (least: number): [number, number] => [least + (least > 7 ? 2 : least > 3 ? 1 : 0), least * 2 + 1];
export const starsFor = (least: number, turns: number, helped: boolean) => {
  const [three, two] = parOf(least);
  return turns <= three && !helped ? 3 : turns <= two ? 2 : 1;
};
