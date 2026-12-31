// The bar: glasses slide, bump, become better drinks, get served or fall off the end. No page needed.
// The bar is seen from above: x goes to the right, y goes away from you. The same push always slides the same way.
export interface Pt {
  x: number;
  y: number;
}
export interface Guest extends Pt {
  /** Which side they stand on: left, right or at the far end. */
  side: "l" | "r" | "t";
  /** What they want, one after the other. Then the next guest takes the place. */
  want: number[];
  /** Whoever is in a hurry: for how many pushes each of them waits before they go home. */
  wait?: number[];
}
export interface Spot extends Pt {
  rx: number;
  ry: number;
}
export interface Bar {
  id: string;
  name: string;
  /** The corners of the bar, and which of its edges have a brass rail (the others are open). Edge i goes from corner i to i+1. */
  shape: [number, number][];
  open: number[];
  start: Pt;
  guests: Guest[];
  /** What you push, one after the other. */
  glasses: number[];
  /** Glasses that stand there already: x, y, kind. */
  there?: [number, number, number][];
  wet?: Spot[];
  cloth?: Spot[];
  /** Things that stand in the way: x, y, radius. */
  pins?: [number, number, number][];
  cats?: [number, number][];
  /** Open hatches. */
  holes?: Spot[];
  /** On the boat: how far the bar leans, for each push in turn. */
  lean?: number[];
  /** A full table: when two lemonades or bigger ones meet, a ring goes out from them and pushes everything around. */
  ring?: boolean;
  /** Said once, at the start. */
  hint?: string;
  /** How many glasses must be left over for the third star. */
  spare: number;
}
export interface Glass extends Pt {
  id: number;
  k: number;
  vx: number;
  vy: number;
  /** Was shoved aside without being given a speed: look at the rails again. */
  moved?: boolean;
}
export type Event =
  | { is: "leave"; guest: number }
  | { is: "clink"; x: number; y: number; v: number }
  | { is: "rail"; x: number; y: number; v: number }
  | { is: "pin"; x: number; y: number; v: number; i: number }
  | { is: "merge"; x: number; y: number; k: number; row: number; from: [number, number]; id: number }
  | { is: "ring"; x: number; y: number; k: number; row: number }
  | { is: "serve"; x: number; y: number; k: number; guest: number }
  | {
      is: "break";
      x: number;
      y: number;
      vx: number;
      vy: number;
      k: number;
      how: "edge" | "cat" | "hole";
      cat?: number;
      /** On a full table, and two fell in this push already: this one costs nothing. */
      free: boolean;
    };
export interface State {
  t: number;
  glasses: Glass[];
  /** How many were pushed. */
  pushed: number;
  /** How many glasses it has cost. */
  broken: number;
  /** For each place, how many guests are done, how many went home thirsty in all, and since which push the one there now waits. */
  got: number[];
  left: number;
  since: number[];
  /** Merges in this push. */
  row: number;
  bestRow: number;
  /** How many of them this push has cost. */
  cost: number;
  moving: boolean;
  over: "" | "done" | "broken" | "empty";
  ids: number;
  events: Event[];
}
/** Kinds of drinks: 1 to 7. How big they are. */
export const KINDS = 7;
/** A cherry: the glass that touches it becomes the next drink, and the cherry is gone. */
export const CHERRY = 8;
export const R = [0, 7, 8.4, 9.8, 11.2, 12.8, 14.4, 16.5, 5.6];
/** One of the two is a cherry and the other a drink that can still become better. */
const sweet = (a: number, c: number) => (a === CHERRY) !== (c === CHERRY) && Math.min(a, c) < KINDS;
/** The glass takes the cherry along: how fast it goes on. */
const take = (q: Glass, cherry: Pick<Glass, "vx" | "vy">) => {
  const m = R[q.k] ** 2,
    n = R[CHERRY] ** 2;
  q.vx = (q.vx * m + cherry.vx * n) / (m + n);
  q.vy = (q.vy * m + cherry.vy * n) / (m + n);
  q.k++;
  q.moved = true;
};
export const DT = 1 / 120;
export const FAST = 190;
const DRAG = 62,
  WET = 0.28,
  CLOTH = 3.2,
  RAIL = 0.72,
  CLINK = 0.86;
export const CAT = 11;
/** The ring: from which drink on, how far it goes beyond the glass, and how hard it pushes. */
export const RING = { from: 3, wide: 30, hard: 74 };
export const LIVES = 3;
/** On a full table one push costs at most so many glasses, however many a long row shoves over the edge. So no single push closes the bar. */
export const MOST = 2;
/** The place in front of a guest: whatever comes to rest or drifts slowly into it can be taken. */
export const REACH = 24;
export const SLOW = 34;
export const handOf = (g: Guest): Pt => ({
  x: g.x + (g.side === "l" ? 13 : g.side === "r" ? -13 : 0),
  y: g.y - (g.side === "t" ? 13 : 0),
});
export const inside = (shape: [number, number][], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[i],
      [bx, by] = shape[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
};
export const inSpot = (s: Spot, x: number, y: number) => ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 < 1;
const drag = (b: Bar, x: number, y: number) =>
  DRAG * (b.wet?.some((s) => inSpot(s, x, y)) ? WET : b.cloth?.some((s) => inSpot(s, x, y)) ? CLOTH : 1);
export const leanOf = (b: Bar, pushed: number) => (b.lean ? b.lean[Math.max(0, pushed) % b.lean.length] : 0);
export const wantOf = (b: Bar, s: State, i: number): number => b.guests[i].want[s.got[i]] ?? 0;
/** For how many more pushes this guest waits. */
export const patience = (b: Bar, s: State, i: number): number =>
  wantOf(b, s, i) && b.guests[i].wait ? b.guests[i].wait![s.got[i]] - (s.pushed - s.since[i]) : 99;
export const servedOf = (s: State) => s.got.reduce((a, c) => a + c, 0) - s.left;
export const begin = (b: Bar): State => ({
  t: 0,
  glasses: (b.there ?? []).map(([x, y, k], i) => ({ id: i + 1, k, x, y, vx: 0, vy: 0 })),
  pushed: 0,
  broken: 0,
  got: b.guests.map(() => 0),
  left: 0,
  since: b.guests.map(() => 0),
  row: 0,
  bestRow: 0,
  cost: 0,
  moving: false,
  over: "",
  ids: b.there?.length ?? 0,
  events: [],
});
export const copy = (s: State): State => ({
  ...s,
  glasses: s.glasses.map((g) => ({ ...g })),
  got: [...s.got],
  since: [...s.since],
  events: [],
});
/** a: the direction, 0 is straight ahead and positive to the right. p: how hard, 0 to 1. */
export const push = (b: Bar, s: State, a: number, p: number) => {
  if (s.moving || s.over || s.pushed >= b.glasses.length) return false;
  const v = FAST * Math.max(0.1, Math.min(1, p));
  s.glasses.push({
    id: ++s.ids,
    k: b.glasses[s.pushed],
    x: b.start.x,
    y: b.start.y,
    vx: Math.sin(a) * v,
    vy: Math.cos(a) * v,
  });
  s.pushed++;
  s.row = 0;
  s.cost = 0;
  s.moving = true;
  return true;
};
/** Everything around the new drink is pushed away from it: what is near more, what is heavy less. */
const ring = (s: State, q: Glass) => {
  const far = R[q.k] + RING.wide;
  for (const g of s.glasses) {
    if (g === q) continue;
    const dx = g.x - q.x,
      dy = g.y - q.y,
      d = Math.hypot(dx, dy) || 1e-6,
      near = 1 - Math.max(0, d - R[q.k] - R[g.k]) / (far - R[q.k]);
    if (near <= 0) continue;
    const v = (RING.hard * (0.35 + 0.65 * near) * R[3]) / R[g.k];
    g.vx += (dx / d) * v;
    g.vy += (dy / d) * v;
  }
  s.events.push({ is: "ring", x: q.x, y: q.y, k: q.k, row: s.row });
};
/** Moves one glass on its own: what the bar does to it. Returns why it is gone, if it is. */
const slide = (
  b: Bar,
  s: State | null,
  g: Glass,
  lean: number,
  events: Event[] | null,
): "" | "edge" | "hole" | "cat" => {
  let v = Math.hypot(g.vx, g.vy);
  if (v > 0) {
    /* on the boat it drifts while it slides, and stands still once it is slow */
    g.vx += lean * DT;
    const d = drag(b, g.x, g.y) * DT;
    v = Math.hypot(g.vx, g.vy);
    const k = v <= d + (lean ? 0.35 : 0) ? 0 : (v - d) / v;
    g.vx *= k;
    g.vy *= k;
    g.x += g.vx * DT;
    g.y += g.vy * DT;
  }
  const r = R[g.k],
    n = b.shape.length;
  for (let i = 0; i < n; i++) {
    if (b.open.includes(i)) continue;
    const [ax, ay] = b.shape[i],
      [bx, by] = b.shape[(i + 1) % n],
      dx = bx - ax,
      dy = by - ay,
      q = Math.max(0, Math.min(1, ((g.x - ax) * dx + (g.y - ay) * dy) / (dx * dx + dy * dy))),
      nx = g.x - ax - dx * q,
      ny = g.y - ay - dy * q,
      d = Math.hypot(nx, ny);
    if (d >= r || d === 0) continue;
    const ux = nx / d,
      uy = ny / d,
      into = g.vx * ux + g.vy * uy;
    g.x += ux * (r - d);
    g.y += uy * (r - d);
    if (into < 0) {
      g.vx -= (1 + RAIL) * into * ux;
      g.vy -= (1 + RAIL) * into * uy;
      if (into < -14) events?.push({ is: "rail", x: g.x - ux * r, y: g.y - uy * r, v: -into });
    }
  }
  for (const [i, [x, y, pr]] of (b.pins ?? []).entries()) {
    const nx = g.x - x,
      ny = g.y - y,
      d = Math.hypot(nx, ny) || 1e-6;
    if (d >= r + pr) continue;
    const ux = nx / d,
      uy = ny / d,
      into = g.vx * ux + g.vy * uy;
    g.x += ux * (r + pr - d);
    g.y += uy * (r + pr - d);
    if (into < 0) {
      g.vx -= (1 + CLINK) * into * ux;
      g.vy -= (1 + CLINK) * into * uy;
      if (into < -10) events?.push({ is: "pin", x: x + ux * pr, y: y + uy * pr, v: -into, i });
    }
  }
  for (const [x, y] of b.cats ?? []) if (Math.hypot(g.x - x, g.y - y) < CAT + r * 0.9) return "cat";
  for (const h of b.holes ?? []) if (inSpot(h, g.x, g.y)) return "hole";
  return inside(b.shape, g.x, g.y) ? "" : "edge";
};
export const step = (b: Bar, s: State) => {
  if (!s.moving) return;
  s.t += DT;
  const lean = leanOf(b, s.pushed - 1),
    gone = new Set<Glass>();
  for (const g of s.glasses) {
    /* what stands still stands still */
    if (!g.vx && !g.vy && !g.moved) continue;
    g.moved = false;
    const how = slide(b, s, g, lean, s.events);
    if (!how) continue;
    gone.add(g);
    /* a cherry doesn't break */
    const free = g.k !== CHERRY && !!b.ring && s.cost >= MOST;
    if (g.k !== CHERRY && !free) {
      s.broken++;
      s.cost++;
    }
    s.events.push({
      is: "break",
      x: g.x,
      y: g.y,
      vx: g.vx,
      vy: g.vy,
      k: g.k,
      how,
      free,
      cat: how === "cat" ? b.cats!.findIndex(([x, y]) => Math.hypot(g.x - x, g.y - y) < CAT + R[g.k]) : undefined,
    });
  }
  if (gone.size) s.glasses = s.glasses.filter((g) => !gone.has(g));
  /* bumps: two equal ones become the next kind */
  const G = s.glasses;
  for (let i = 0; i < G.length; i++)
    for (let j = i + 1; j < G.length; j++) {
      const a = G[i],
        c = G[j];
      if (!a.vx && !a.vy && !c.vx && !c.vy && !a.moved && !c.moved) continue;
      const dx = c.x - a.x,
        dy = c.y - a.y,
        far = R[a.k] + R[c.k];
      if (Math.abs(dx) > far || Math.abs(dy) > far) continue;
      const d = Math.hypot(dx, dy) || 1e-6;
      if (d >= far) continue;
      if (sweet(a.k, c.k)) {
        const [q, cherry] = a.k === CHERRY ? [c, a] : [a, c];
        s.row++;
        s.bestRow = Math.max(s.bestRow, s.row);
        const from: [number, number] = [q.id, cherry.id];
        take(q, cherry);
        q.id = ++s.ids;
        s.events.push({ is: "merge", x: q.x, y: q.y, k: q.k, row: s.row, from, id: q.id });
        G.splice(a.k === CHERRY ? i : j, 1);
        /* look at everything next to it again */
        i = -1;
        break;
      }
      if (a.k === c.k && a.k < KINDS) {
        s.row++;
        s.bestRow = Math.max(s.bestRow, s.row);
        const from: [number, number] = [a.id, c.id];
        a.x = (a.x + c.x) / 2;
        a.y = (a.y + c.y) / 2;
        a.vx = (a.vx + c.vx) / 2;
        a.vy = (a.vy + c.vy) / 2;
        a.k++;
        a.moved = true;
        a.id = ++s.ids;
        s.events.push({ is: "merge", x: a.x, y: a.y, k: a.k, row: s.row, from, id: a.id });
        G.splice(j, 1);
        if (b.ring && a.k >= RING.from) {
          ring(s, a);
          /* whoever was looked at before moves now, too */
          i = -1;
          break;
        }
        j = i;
        continue;
      }
      const ux = dx / d,
        uy = dy / d,
        ma = R[a.k] ** 2,
        mc = R[c.k] ** 2,
        m = ma + mc,
        gap = far - d,
        into = (a.vx - c.vx) * ux + (a.vy - c.vy) * uy;
      a.x -= ux * gap * (mc / m);
      a.y -= uy * gap * (mc / m);
      c.x += ux * gap * (ma / m);
      c.y += uy * gap * (ma / m);
      if (gap > 1e-4) a.moved = c.moved = true;
      if (into <= 0) continue;
      const p = ((1 + CLINK) * into) / m;
      a.vx -= p * mc * ux;
      a.vy -= p * mc * uy;
      c.vx += p * ma * ux;
      c.vy += p * ma * uy;
      if (into > 6) s.events.push({ is: "clink", x: a.x + ux * R[a.k], y: a.y + uy * R[a.k], v: into });
    }
  /* whoever has the right drink in front of them takes it */
  for (let i = 0; i < b.guests.length; i++) {
    const w = wantOf(b, s, i);
    if (!w) continue;
    const h = handOf(b.guests[i]),
      q = G.findIndex((g) => g.k === w && Math.hypot(g.x - h.x, g.y - h.y) < REACH && Math.hypot(g.vx, g.vy) < SLOW);
    if (q < 0) continue;
    const [g] = G.splice(q, 1);
    s.got[i]++;
    s.since[i] = s.pushed;
    s.events.push({ is: "serve", x: g.x, y: g.y, k: g.k, guest: i });
  }
  s.moving = G.some((g) => g.vx || g.vy || g.moved);
  if (!s.moving)
    for (let i = 0; i < b.guests.length; i++) {
      if (patience(b, s, i) > 0) continue;
      s.got[i]++;
      s.left++;
      s.since[i] = s.pushed;
      s.events.push({ is: "leave", guest: i });
    }
  if (b.guests.every((_, i) => !wantOf(b, s, i))) s.over = "done";
  else if (s.broken + s.left >= LIVES) s.over = "broken";
  else if (!s.moving && s.pushed >= b.glasses.length) s.over = "empty";
  if (s.over) s.moving = false;
};
/** Until everything stands still. */
export const settle = (b: Bar, s: State) => {
  for (let i = 0; i < 3000 && s.moving; i++) step(b, s);
  s.moving = false;
  return s;
};
/** The thin line: where the glass itself goes, until it stops or touches something that moves or breaks. */
export const line = (b: Bar, s: State, a: number, p: number) => {
  const v = FAST * Math.max(0.1, Math.min(1, p)),
    g: Glass = {
      id: 0,
      k: b.glasses[s.pushed] ?? 1,
      x: b.start.x,
      y: b.start.y,
      vx: Math.sin(a) * v,
      vy: Math.cos(a) * v,
    },
    pts: Pt[] = [{ x: g.x, y: g.y }],
    lean = leanOf(b, s.pushed),
    eaten = new Set<Glass>();
  for (let i = 0; i < 1500; i++) {
    const how = slide(b, null, g, lean, null);
    if (i % 3 === 0) pts.push({ x: g.x, y: g.y });
    if (how) return { pts: [...pts, { x: g.x, y: g.y }], k: g.k, end: how, hit: null };
    const hit = s.glasses.find((q) => !eaten.has(q) && Math.hypot(q.x - g.x, q.y - g.y) < R[q.k] + R[g.k]);
    if (hit?.k === CHERRY && sweet(g.k, CHERRY)) {
      /* it takes the cherry along and goes on */
      take(g, hit);
      eaten.add(hit);
    } else if (hit) return { pts: [...pts, { x: g.x, y: g.y }], k: g.k, end: "hit" as const, hit };
    if (!g.vx && !g.vy) break;
  }
  return { pts: [...pts, { x: g.x, y: g.y }], k: g.k, end: "" as const, hit: null };
};
export const starsFor = (b: Bar, s: State) =>
  s.over !== "done"
    ? 0
    : 1 + (s.broken + s.left === 0 ? 1 : 0) + (s.left === 0 && b.glasses.length - s.pushed >= b.spare ? 1 : 0);
