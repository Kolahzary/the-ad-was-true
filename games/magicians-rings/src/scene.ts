// The stage: rings with gaps and beads, the curtain, the magician with his wand, and the rabbit. All drawn here, on a canvas.
import { TAU, clamp } from "../../../shared/kit";
import { GONE, N, type Cross, type Tangle, type Tie } from "./rules";
export type G = CanvasRenderingContext2D;
export const INK = "#1b1430";
export interface Paint {
  name: string;
  c: string;
  dark: string;
  light: string;
}
export const PAINT: Paint[] = [
  { name: "red", c: "#ff6b5e", dark: "#c2362f", light: "#ffc0b5" },
  { name: "blue", c: "#4fb6ff", dark: "#1d74c4", light: "#c3e7ff" },
  { name: "green", c: "#5fd38a", dark: "#23905a", light: "#cdf6da" },
  { name: "yellow", c: "#ffcf3f", dark: "#cf8c0c", light: "#fff1b8" },
  { name: "purple", c: "#c792ff", dark: "#7d47c9", light: "#ecd8ff" },
];
export const IRON: Paint = { name: "iron", c: "#a9b3c4", dark: "#5f6a80", light: "#e6ebf3" };
export const paintOf = (t: Tangle, i: number) => (t.rings[i].nail ? IRON : PAINT[i]);

/** Where the tangle is on the screen, and how big. */
export interface View {
  k: number;
  /** A quarter turn, for low and wide screens. */
  flat: boolean;
  x: number;
  y: number;
  /** The middle of the tangle, in its own units. */
  mx: number;
  my: number;
  /** The strip with the magician. */
  low: { x: number; y: number; w: number; h: number };
}
interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}
const EDGE = 0.17;
export const layout = (t: Tangle, a: Area, low: Area): View => {
  const x0 = Math.min(...t.rings.map((r) => r.x - r.r)) - EDGE,
    x1 = Math.max(...t.rings.map((r) => r.x + r.r)) + EDGE,
    y0 = Math.min(...t.rings.map((r) => r.y - r.r)) - EDGE,
    y1 = Math.max(...t.rings.map((r) => r.y + r.r)) + EDGE,
    w = x1 - x0,
    h = y1 - y0,
    up = Math.min(a.w / w, a.h / h),
    side = Math.min(a.w / h, a.h / w),
    flat = side > up * 1.08;
  return {
    k: Math.min(flat ? side : up, 104),
    flat,
    x: a.x + a.w / 2,
    y: a.y + a.h / 2,
    mx: (x0 + x1) / 2,
    my: (y0 + y1) / 2,
    low,
  };
};
export const spot = (v: View, x: number, y: number): [number, number] => {
  const a = (x - v.mx) * v.k,
    b = (y - v.my) * v.k;
  return v.flat ? [v.x + b, v.y - a] : [v.x + a, v.y + b];
};
/** An angle on the screen for a notch. */
export const angle = (v: View, notch: number) => (notch / N) * TAU - (v.flat ? TAU / 4 : 0);

/** Half of the opening, along the ring, in units. */
const OPEN = 0.155;
const thick = (k: number) => clamp(k * 0.15, 8, 15);

/** A ring that turned by `a` notches, with its middle at 0. Only the metal, no beads. */
const metal = (g: G, r: number, k: number, gaps: number[], a: number, turn: number, p: Paint) => {
  const R = r * k,
    w = thick(k),
    half = OPEN / r,
    ends = gaps.map((q) => ((a + q) / N) * TAU + turn).sort((m, n) => m - n),
    arcs = ends.map((e, i): [number, number] => [e + half, (ends[i + 1] ?? ends[0] + TAU) - half]);
  g.lineCap = "butt";
  const stroke = (c: string, wide: number, off = 0, cut = 0) => {
    g.strokeStyle = c;
    g.lineWidth = wide;
    for (const [m, n] of arcs) {
      g.beginPath();
      g.arc(0, 0, R + off, m + cut, n - cut);
      g.stroke();
    }
  };
  const edge = 1.7 / R;
  stroke(INK, w + 3.6, 0, -edge);
  stroke(p.dark, w);
  stroke(p.c, w * 0.72, w * 0.12);
  stroke(p.light, w * 0.2, w * 0.2, 0.09);
  /* golden ends, so that a gap can't be missed */
  const cap = (0.06 * k) / R;
  g.strokeStyle = "#ffe9a6";
  g.lineWidth = w;
  for (const [m, n] of arcs)
    for (const [b, e] of [
      [m, m + cap],
      [n - cap, n],
    ]) {
      g.beginPath();
      g.arc(0, 0, R, b, e);
      g.stroke();
    }
};
const bead = (g: G, x: number, y: number, k: number, p: Paint) => {
  const r = k * 0.128;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = p.c;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.4;
  g.stroke();
  g.beginPath();
  g.arc(x, y, r * 0.62, 0, TAU);
  g.strokeStyle = p.dark;
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.arc(x - r * 0.3, y - r * 0.34, r * 0.3, 0, TAU);
  g.fillStyle = "#fff";
  g.fill();
};
const nailHead = (g: G, x: number, y: number, k: number) => {
  const r = k * 0.075;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = "#3b4256";
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.moveTo(x - r * 0.5, y - r * 0.5);
  g.lineTo(x + r * 0.5, y + r * 0.5);
  g.strokeStyle = "#dfe5ef";
  g.lineWidth = 1.8;
  g.stroke();
};
/** Two notches far from every place where rings cross and from the gap: that is where the nails go. */
const nailsAt = (t: Tangle, i: number) => {
  const busy = t.cross
      .flatMap((c) => (c.i === i ? [c.pi] : c.j === i ? [c.pj] : []))
      .concat(t.rings[i].gaps.map((q) => q + t.start[i]))
      .concat(t.rings[i].beads.map((q) => q + t.start[i])),
    far = (m: number) => Math.min(...busy.map((b) => Math.min((m - b + 2 * N) % N, (b - m + 2 * N) % N))),
    all = [...Array(N).keys()].sort((a, b) => far(b) - far(a)),
    one = all[0],
    two = all.find((m) => Math.min((m - one + N) % N, (one - m + N) % N) >= 6 && far(m) >= 1) ?? all[1];
  return [one, two];
};

/* ---------- the silk ribbon ---------- */
const SILK = { c: "#ff8fd0", dark: "#c9428f", light: "#ffd9ef" },
  /* the one that is crossed, and turns the other ring the other way */
  CROSSED = { c: "#fff6e6", dark: "#b99a72", light: "#ffffff" };
/** Where a ribbon goes round its two rings, in notches of the wall: far from the places where rings cross, and near each other. */
const known = new WeakMap<Tie, [number, number]>();
const loops = (t: Tangle, q: Tie): [number, number] => {
  const had = known.get(q);
  if (had) return had;
  const at = (i: number, m: number): [number, number] => {
      const r = t.rings[i],
        w = (m / N) * TAU;
      return [r.x + Math.cos(w) * r.r, r.y + Math.sin(w) * r.r];
    },
    /* how much is in the way at a point: other rings, places, nails */
    busy = (i: number, m: number) => {
      const [x, y] = at(i, m),
        r = t.rings[i],
        far = (q: number) => Math.min((q + t.start[i] - m + 2 * N) % N, (m - q - t.start[i] + 2 * N) % N);
      return (
        /* not on a bead or a gap when it begins */
        [...r.gaps, ...r.beads].reduce((a, q) => a + Math.max(0, 2 - far(q)) * (r.nail ? 6 : 1.5), 0) +
        t.cross.reduce((a, c) => a + Math.max(0, 0.42 - Math.hypot(c.x - x, c.y - y)) * 30, 0) +
        t.rings.reduce(
          (a, o, k) => a + (k === i ? 0 : Math.max(0, 0.2 - Math.abs(Math.hypot(o.x - x, o.y - y) - o.r)) * 12),
          0,
        )
      );
    };
  let best = 1e9,
    out: [number, number] = [0, 0];
  for (let a = 0; a < N; a++)
    for (let b = 0; b < N; b++) {
      const [x, y] = at(q.i, a),
        [u, w] = at(q.j, b),
        long = Math.hypot(u - x, w - y);
      let cost = busy(q.i, a) + busy(q.j, b) + long + Math.max(0, (q.way > 0 ? 0.5 : 0.62) - long) * 20;
      for (let k = 1; k < 8; k++) {
        const px = x + ((u - x) * k) / 8,
          py = y + ((w - y) * k) / 8;
        for (const c of t.cross) cost += Math.max(0, 0.26 - Math.hypot(c.x - px, c.y - py)) * 8;
      }
      if (cost < best) {
        best = cost;
        out = [a, b];
      }
    }
  known.set(q, out);
  return out;
};
/** The two strands between the rings: side by side, or crossed. They run when the rings turn. */
const ribbon = (g: G, v: View, s: Shown, q: Tie, fall = 0) => {
  const l = loops(s.t, q),
    p = q.way > 0 ? SILK : CROSSED,
    ends = [q.i, q.j].map((i, n) => {
      const r = s.t.rings[i],
        [cx, cy] = spot(v, r.x, r.y),
        w = angle(v, l[n]);
      return { x: cx + Math.cos(w) * r.r * v.k, y: cy + Math.sin(w) * r.r * v.k };
    }),
    [a, b] = ends,
    d = Math.hypot(b.x - a.x, b.y - a.y) || 1,
    nx = -(b.y - a.y) / d,
    ny = (b.x - a.x) / d,
    off = clamp(v.k * 0.085, 5, 9),
    wide = clamp(v.k * 0.062, 4, 6.5),
    /* a long one is crossed more than once, always so that it ends the other way round */
    twists = 1 + 2 * Math.max(0, Math.round((d / (v.k * 0.5) - 1) / 2)),
    run = fall ? 0 : ((s.at[q.i] % 1) + 1) % 1;
  g.save();
  g.globalAlpha *= 1 - fall;
  g.translate(0, fall * fall * v.k * 2.4);
  for (const k of [1, -1]) {
    const path = () => {
      g.beginPath();
      g.moveTo(a.x + nx * off * k, a.y + ny * off * k);
      if (q.way > 0) g.lineTo(b.x + nx * off * k, b.y + ny * off * k);
      else
        for (let m = 1; m <= 24; m++) {
          const e = Math.cos((m / 24) * Math.PI * twists) * off * k;
          g.lineTo(a.x + ((b.x - a.x) * m) / 24 + nx * e, a.y + ((b.y - a.y) * m) / 24 + ny * e);
        }
    };
    g.lineCap = "round";
    for (const [c, w] of [
      [INK, wide + 3.4],
      [p.c, wide],
    ] as const) {
      path();
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    path();
    g.lineCap = "butt";
    g.setLineDash([4, 8]);
    g.lineDashOffset = -k * run * 12;
    g.strokeStyle = p.dark;
    g.lineWidth = wide * 0.8;
    g.stroke();
    g.setLineDash([]);
  }
  g.restore();
};
/** The silk goes once round a ring. */
const loopAt = (g: G, v: View, s: Shown, q: Tie, n: 0 | 1) => {
  const i = n ? q.j : q.i,
    r = s.t.rings[i],
    [x, y] = spot(v, r.x, r.y),
    w = angle(v, loops(s.t, q)[n]),
    p = q.way > 0 ? SILK : CROSSED,
    half = 0.105 / r.r,
    R = r.r * v.k;
  g.lineCap = "butt";
  for (const [c, wide, more] of [
    [INK, 9.6, 1.8 / R],
    [p.c, 6, 0],
  ] as const) {
    g.beginPath();
    g.arc(x, y, R, w - half - more, w + half + more);
    g.strokeStyle = c;
    g.lineWidth = thick(v.k) + wide;
    g.stroke();
  }
  for (const k of [-0.42, 0.42]) {
    const m = w + half * k,
      t = thick(v.k) / 2 + 3;
    g.beginPath();
    g.moveTo(x + Math.cos(m - 0.02) * (R - t), y + Math.sin(m - 0.02) * (R - t));
    g.lineTo(x + Math.cos(m + 0.02) * (R + t), y + Math.sin(m + 0.02) * (R + t));
    g.strokeStyle = p.dark;
    g.lineWidth = 1.8;
    g.stroke();
  }
};
/** Which way a ring on a ribbon goes: a small bent arrow beside it, on the side where the ribbon isn't. */
const arrow = (g: G, v: View, s: Shown, i: number, way: number) => {
  const q = s.t.ties!.find((c) => c.i === i || c.j === i)!,
    r = s.t.rings[i],
    [x, y] = spot(v, r.x, r.y),
    mine = q.i === i ? 0 : 1,
    l = loops(s.t, q),
    o = s.t.rings[mine ? q.i : q.j],
    to = (l[1 - mine] / N) * TAU,
    w = angle(v, l[mine]),
    out = r.r * v.k + thick(v.k) / 2 + 13,
    ox = x + Math.cos(w) * out,
    /* outside if the ribbon goes through the inside, but not beyond the edge of the screen */
    outside =
      Math.hypot(o.x + Math.cos(to) * o.r - r.x, o.y + Math.sin(to) * o.r - r.y) < r.r &&
      (v.flat || (ox > 24 && ox < v.x * 2 - 24)),
    R = outside ? out : 2 * r.r * v.k - out,
    long = (0.36 * r.r * v.k) / R,
    tip = w + way * long,
    hx = x + Math.cos(tip) * R,
    hy = y + Math.sin(tip) * R,
    dir = tip + (way * TAU) / 4;
  g.lineCap = g.lineJoin = "round";
  for (const [c, b] of [
    [INK, 8.5],
    ["#fff", 4.4],
  ] as const) {
    g.beginPath();
    g.arc(x, y, R, w - way * long, tip, way < 0);
    for (const e of [2.5, -2.5]) {
      g.moveTo(hx, hy);
      g.lineTo(hx + Math.cos(dir + e) * 10, hy + Math.sin(dir + e) * 10);
    }
    g.strokeStyle = c;
    g.lineWidth = b;
    g.stroke();
  }
};

/** A ring that comes off flies to the wand. */
export interface Fly {
  i: number;
  a: number;
  t: number;
}
export interface Mark {
  c: Cross;
  open: boolean;
}
export interface Shown {
  t: Tangle;
  /** Where each ring stands, in notches, also between two of them. GONE: not there. */
  at: number[];
  /** How much a ring shakes, 1 to 0. */
  shake: number[];
  flies: Fly[];
  /** Rings on the wand, in the order they came. */
  off: number[];
  /** The ring under the finger, and the places where something lies on top of it. */
  held: number;
  marks: Mark[];
  /** The place where something knocked, and how long ago. */
  knock: { x: number; y: number; t: number } | null;
  /** Turn this ring until its gap is there. */
  tip: { ring: number; to: number } | null;
  /** Ribbons that have just come loose, and how long ago. */
  loose: { q: Tie; t: number }[];
  /** Which way the ring in the hand goes, 1 or -1. */
  way: number;
  time: number;
  mood: "calm" | "glad" | "sorry";
}

const ringAt = (g: G, v: View, s: Shown, i: number, a: number) => {
  const r = s.t.rings[i],
    [x, y] = spot(v, r.x, r.y),
    q = s.shake[i] ? Math.sin(s.time * 60) * s.shake[i] * 4 : 0;
  g.save();
  g.translate(x + q, y);
  metal(g, r.r, v.k, r.gaps, a, v.flat ? -TAU / 4 : 0, paintOf(s.t, i));
  g.restore();
};
const beadsAt = (g: G, v: View, s: Shown, i: number, a: number) => {
  const r = s.t.rings[i],
    [x, y] = spot(v, r.x, r.y),
    q = s.shake[i] ? Math.sin(s.time * 60) * s.shake[i] * 4 : 0;
  for (const b of r.beads) {
    const w = angle(v, a + b);
    bead(g, x + q + Math.cos(w) * r.r * v.k, y + Math.sin(w) * r.r * v.k, v.k, paintOf(s.t, i));
  }
  if (r.nail)
    for (const m of nailsAt(s.t, i)) {
      const w = angle(v, m);
      nailHead(g, x + q + Math.cos(w) * r.r * v.k, y + Math.sin(w) * r.r * v.k, v.k);
    }
};
const glow = (g: G, v: View, s: Shown, i: number, c: string, w: number) => {
  const r = s.t.rings[i],
    [x, y] = spot(v, r.x, r.y);
  g.beginPath();
  g.arc(x, y, r.r * v.k, 0, TAU);
  g.strokeStyle = c;
  g.lineWidth = thick(v.k) + w;
  g.stroke();
};

/** Everything that hangs before the curtain. */
export const tangle = (g: G, v: View, s: Shown) => {
  const there = s.at.map((a, i) => (a === GONE ? -1 : i)).filter((i) => i >= 0);
  /* what they throw on the curtain, with the gap in it */
  for (const i of there) {
    const r = s.t.rings[i],
      [x, y] = spot(v, r.x, r.y),
      half = OPEN / r.r,
      ends = r.gaps.map((q) => angle(v, s.at[i] + q)).sort((m, n) => m - n);
    ends.forEach((e, n) => {
      g.beginPath();
      g.arc(x + 3, y + 8, r.r * v.k, e + half, (ends[n + 1] ?? ends[0] + TAU) - half);
      g.strokeStyle = "rgba(20,8,44,.34)";
      g.lineWidth = thick(v.k);
      g.stroke();
    });
  }
  const tied = (s.t.ties ?? []).filter((q) => s.at[q.i] !== GONE && s.at[q.j] !== GONE),
    held = s.held >= 0 && s.at[s.held] !== GONE ? tied.find((q) => q.i === s.held || q.j === s.held) : undefined;
  if (s.held >= 0 && s.at[s.held] !== GONE) glow(g, v, s, s.held, "rgba(255,255,255,.38)", 14);
  if (held) glow(g, v, s, held.i === s.held ? held.j : held.i, "rgba(255,190,230,.34)", 12);
  if (s.tip && s.at[s.tip.ring] !== GONE)
    glow(g, v, s, s.tip.ring, `rgba(255,240,150,${0.45 + 0.25 * Math.sin(s.time * 6)})`, 16);
  for (const f of s.loose) ribbon(g, v, s, f.q, clamp(f.t / 0.8, 0, 1));
  for (const q of tied) ribbon(g, v, s, q);
  for (const i of there) ringAt(g, v, s, i, s.at[i]);
  /* where two cross, the one on top is drawn once more, with a little shadow below it */
  for (const c of s.t.cross) {
    if (s.at[c.i] === GONE || s.at[c.j] === GONE) continue;
    const [x, y] = spot(v, c.x, c.y),
      r = s.t.rings[c.top],
      [cx, cy] = spot(v, r.x, r.y),
      w = Math.atan2(y - cy, x - cx),
      reach = thick(v.k) * 1.25;
    /* the shadow only falls where the upper ring has metal */
    const gapHere = r.gaps.some((q) => {
      const d = ((((angle(v, s.at[c.top] + q) - w) % TAU) + TAU * 1.5) % TAU) - TAU / 2;
      return Math.abs(d) < OPEN / r.r + 0.06;
    });
    /* a little smaller than the ring drawn over it, or its edge would show */
    if (!gapHere) {
      g.save();
      g.beginPath();
      g.arc(x, y, reach - 2, 0, TAU);
      g.clip();
      g.beginPath();
      g.arc(cx, cy, r.r * v.k, w - 0.6, w + 0.6);
      g.strokeStyle = "rgba(20,8,44,.5)";
      g.lineWidth = thick(v.k) + 11;
      g.stroke();
      g.restore();
    }
    g.save();
    g.beginPath();
    g.arc(x, y, reach, 0, TAU);
    g.clip();
    ringAt(g, v, s, c.top, s.at[c.top]);
    g.restore();
  }
  for (const q of tied) for (const n of [0, 1] as const) loopAt(g, v, s, q, n);
  for (const i of there) beadsAt(g, v, s, i, s.at[i]);
  if (held && !s.t.rings[held.i].nail && !s.t.rings[held.j].nail) {
    arrow(g, v, s, s.held, s.way);
    arrow(g, v, s, held.i === s.held ? held.j : held.i, s.way * held.way);
  }
  for (const m of s.marks) {
    const [x, y] = spot(v, m.c.x, m.c.y),
      r = v.k * (m.open ? 0.2 : 0.2 + 0.02 * Math.sin(s.time * 8));
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.strokeStyle = INK;
    g.lineWidth = 6.5;
    g.stroke();
    g.strokeStyle = m.open ? "#8dffb0" : "#ffffff";
    g.lineWidth = 3.4;
    if (!m.open) g.setLineDash([5, 4]);
    g.stroke();
    g.setLineDash([]);
    /* a tick where it is open, a small lock where it is held */
    const bx = x + r * 0.95,
      by = y - r * 0.95;
    g.beginPath();
    g.arc(bx, by, 9, 0, TAU);
    g.fillStyle = m.open ? "#2fa35c" : "#fff";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    if (m.open) {
      g.moveTo(bx - 4, by);
      g.lineTo(bx - 1, by + 3.5);
      g.lineTo(bx + 4.5, by - 3.5);
      g.strokeStyle = "#fff";
      g.lineWidth = 2.6;
    } else {
      g.rect(bx - 3.6, by - 0.6, 7.2, 5.2);
      g.fillStyle = INK;
      g.fill();
      g.beginPath();
      g.arc(bx, by - 0.8, 2.6, Math.PI, 0);
      g.lineWidth = 1.8;
    }
    g.stroke();
  }
  if (s.tip && s.at[s.tip.ring] !== GONE) {
    const r = s.t.rings[s.tip.ring],
      [x, y] = spot(v, r.x, r.y),
      from = s.at[s.tip.ring],
      to = s.tip.to,
      R = r.r * v.k + thick(v.k) + 5,
      long = (to - from) / N,
      done = still_(s.time, 1.5),
      a0 = angle(v, from),
      a1 = angle(v, from + long * N * done);
    for (const [c, w] of [
      [INK, 9],
      ["#fff3a6", 5],
    ] as const) {
      g.beginPath();
      g.arc(x, y, R, a0, a1, to < from);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.stroke();
    }
    const w = angle(v, to),
      ex = x + Math.cos(w) * r.r * v.k,
      ey = y + Math.sin(w) * r.r * v.k;
    g.beginPath();
    g.arc(ex, ey, v.k * 0.2, 0, TAU);
    g.setLineDash([6, 5]);
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = "#fff3a6";
    g.lineWidth = 3.6;
    g.stroke();
    g.setLineDash([]);
  }
  if (s.knock && s.knock.t < 0.4) {
    const [x, y] = spot(v, s.knock.x, s.knock.y),
      q = s.knock.t / 0.4;
    g.strokeStyle = `rgba(255,255,255,${1 - q})`;
    g.lineWidth = 4;
    g.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const w = (i / 7) * TAU,
        a = v.k * (0.2 + q * 0.12),
        b = v.k * (0.3 + q * 0.2);
      g.beginPath();
      g.moveTo(x + Math.cos(w) * a, y + Math.sin(w) * a);
      g.lineTo(x + Math.cos(w) * b, y + Math.sin(w) * b);
      g.stroke();
    }
  }
};
/** 0 to 1 and again, with a rest at the end. */
const still_ = (time: number, long: number) => Math.min(1, ((time % long) / long) * 1.35);

/* ---------- the stage ---------- */
/** The curtain, its folds and the floor. It never changes, so it is drawn once. */
export const curtain = (g: G, w: number, h: number, floor: number) => {
  const sky = g.createLinearGradient(0, 0, 0, floor);
  sky.addColorStop(0, "#2a1a52");
  sky.addColorStop(0.6, "#4a2a78");
  sky.addColorStop(1, "#3a2063");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, floor + 2);
  const n = Math.max(7, Math.round(w / 52)),
    f = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * f,
      q = g.createLinearGradient(x, 0, x + f, 0);
    q.addColorStop(0, "rgba(14,5,38,.38)");
    q.addColorStop(0.35, "rgba(170,120,240,.13)");
    q.addColorStop(0.6, "rgba(170,120,240,.04)");
    q.addColorStop(1, "rgba(14,5,38,.38)");
    g.fillStyle = q;
    g.fillRect(x, 0, f + 1, floor);
  }
  /* a spot of light where the rings hang */
  const l = g.createRadialGradient(w / 2, floor * 0.52, 20, w / 2, floor * 0.52, Math.max(w, floor) * 0.6);
  l.addColorStop(0, "rgba(255,228,190,.2)");
  l.addColorStop(1, "rgba(255,228,190,0)");
  g.fillStyle = l;
  g.fillRect(0, 0, w, floor);
  /* golden hem */
  g.fillStyle = "#d99a2b";
  g.fillRect(0, floor - 9, w, 9);
  g.fillStyle = "#ffd76a";
  for (let x = 3; x < w; x += 9) g.fillRect(x, floor - 7, 4, 9);
  /* boards */
  g.fillStyle = "#6d4327";
  g.fillRect(0, floor + 2, w, h - floor);
  g.fillStyle = "#7d4f2f";
  for (let i = 0, y = floor + 2; y < h; i++, y += 15) g.fillRect(0, y + 2, w, 10);
  g.strokeStyle = "rgba(40,18,10,.5)";
  g.lineWidth = 2;
  for (let i = 0, y = floor + 2; y < h; i++, y += 15)
    for (let x = ((i * 97) % 130) - 40; x < w; x += 170) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + 15);
      g.stroke();
    }
};
const fill = (g: G, c: string, w = 2.6) => {
  g.fillStyle = c;
  g.fill();
  if (w) {
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.lineJoin = g.lineCap = "round";
    g.stroke();
  }
};
const dot = (g: G, x: number, y: number, r: number, c = INK, w = 0) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  fill(g, c, w);
};
const line = (g: G, d: string, c = INK, w = 2.6) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineJoin = g.lineCap = "round";
  g.stroke(new Path2D(d));
};
const shape = (g: G, d: string, c: string, w = 2.6) => {
  const p = new Path2D(d);
  g.fillStyle = c;
  g.fill(p);
  g.strokeStyle = INK;
  g.lineWidth = w;
  g.lineJoin = g.lineCap = "round";
  g.stroke(p);
};
/** Mr Pomeroy: a long thin magician with a moustache that shows how he feels. Drawn about 90 high, his chin at 0. */
const pomeroy = (g: G, mood: Shown["mood"], time: number) => {
  const up = mood === "glad" ? -7 : mood === "sorry" ? 7 : 0,
    blink = time % 4.3 < 0.13;
  shape(g, "M-30 46C-30 18 -18 8 0 8S30 18 30 46Z", "#27336b");
  shape(g, "M-9 9L0 46L9 9Z", "#fff");
  shape(g, "M0 14L-11 8V21ZM0 14L11 8V21Z", "#e5484d", 2.2);
  shape(g, "M-17 -26C-19 -4 -10 8 0 8S19 -4 17 -26Z", "#f6c9a4");
  dot(g, -17.5, -12, 4, "#f6c9a4", 2.2);
  dot(g, 17.5, -12, 4, "#f6c9a4", 2.2);
  /* the hat */
  g.save();
  if (mood === "glad") g.translate(0, -5 - Math.abs(Math.sin(time * 7)) * 5);
  shape(g, "M-17 -28L-20 -62C-10 -66 10 -66 20 -62L17 -28Z", "#2b2147");
  shape(g, "M-17.500 -36L-16.800 -28H16.800L17.500 -36Z", "#e5484d", 2);
  g.beginPath();
  g.ellipse(0, -27, 28, 5, 0, 0, TAU);
  fill(g, "#2b2147");
  g.restore();
  if (blink) line(g, "M-10 -14H-5M5 -14H10", INK, 2.4);
  else {
    dot(g, -7, -14, 2.5);
    dot(g, 7, -14, 2.5);
  }
  line(
    g,
    mood === "sorry" ? "M-11 -21L-4 -23M11 -21L4 -23" : "M-11 -21Q-7 -24 -4 -21M11 -21Q7 -24 4 -21",
    "#5b3a26",
    2.2,
  );
  shape(g, "M0 -13C4 -8 4 -5 0 -4.500C-3 -5 -3 -7 -2 -8", "#eeb58c", 1.8);
  shape(g, `M0 -3C-6 -5 -12 0 -23 ${-3 + up}C-17 4 -6 5 0 1C6 5 17 4 23 ${-3 + up}C12 0 6 -5 0 -3Z`, "#5b3a26", 2);
  if (mood === "glad") line(g, "M-4 4Q0 7 4 4", INK, 2);
};
/** The rabbit in the second hat, who has seen every show. */
const rabbit = (g: G, mood: Shown["mood"], time: number) => {
  const lift = mood === "glad" ? -8 - Math.abs(Math.sin(time * 9)) * 7 : Math.sin(time * 1.6) * 1.2,
    ear = mood === "sorry" ? 10 : Math.sin(time * 0.9) > 0.93 ? 5 : 0;
  g.save();
  g.translate(0, lift);
  shape(g, `M-9 -22C-19 -44 ${-14 - ear} -58 ${-9 - ear} -57C-3 -56 -2 -38 -2 -24Z`, "#fffaf2");
  shape(g, `M9 -22C19 -44 ${14 + ear} -58 ${9 + ear} -57C3 -56 2 -38 2 -24Z`, "#fffaf2");
  line(g, `M-8 -28Q-12 -44 ${-9 - ear * 0.8} -50M8 -28Q12 -44 ${9 + ear * 0.8} -50`, "#f7b7b7", 3);
  shape(g, "M-16 6C-20 -14 -12 -27 0 -27S20 -14 16 6Z", "#fffaf2");
  if (time % 3.7 < 0.12) line(g, "M-9 -13H-4M4 -13H9", INK, 2.4);
  else {
    dot(g, -6.5, -13, 2.4);
    dot(g, 6.5, -13, 2.4);
  }
  shape(g, "M-2.500 -7.500H2.500L0 -5Z", "#f28b93", 1.6);
  line(g, "M0 -5V-3M-4 -2Q-2 0 0 -3Q2 0 4 -2M-9 -6L-19 -8M-9 -4L-19 -3M9 -6L19 -8M9 -4L19 -3", INK, 1.5);
  g.restore();
  shape(g, "M-17 0L-20 30H20L17 0Z", "#2b2147");
  shape(g, "M-18.200 12L-19 20H19L18.200 12Z", "#e5484d", 2);
  g.beginPath();
  g.ellipse(0, 0, 27, 5, 0, 0, TAU);
  fill(g, "#3a2d5c");
  shape(g, "M-11 -2C-13 5 -5 6 -5 -1Z", "#fffaf2", 2);
  shape(g, "M11 -2C13 5 5 6 5 -1Z", "#fffaf2", 2);
};
const wandAt = (v: View, k: number, n: number, i: number): [number, number, number] => {
  const { x, y, w, h } = v.low,
    from = x + 74 * k,
    to = x + w - 62 * k,
    gap = Math.min(30 * k, (to - from) / Math.max(1, n));
  return [from + gap * (i + 0.6), y + h * 0.36, Math.min(gap * 0.62, 17 * k)];
};
/** The strip below: the magician, his wand with the rings that are free, and the rabbit. */
export const people = (g: G, v: View, s: Shown) => {
  const { x, y, w, h } = v.low,
    k = clamp(h / 84, 0.55, 1.25),
    n = s.t.rings.length;
  g.save();
  g.translate(x + 36 * k, y + h - 40 * k);
  g.scale(k * 0.95, k * 0.95);
  pomeroy(g, s.mood, s.time);
  g.restore();
  const wy = y + h * 0.36,
    a = x + 58 * k,
    b = x + w - 66 * k;
  const hung = s.off.filter((i) => !s.flies.some((f) => f.i === i));
  for (const [c, q] of [
    [INK, 9 * k],
    ["#3d3357", 5.5 * k],
  ] as const) {
    g.beginPath();
    g.moveTo(a, wy);
    g.lineTo(b, wy);
    g.strokeStyle = c;
    g.lineWidth = q;
    g.lineCap = "round";
    g.stroke();
  }
  for (const [m, q] of [
    [a, a + 9 * k],
    [b - 9 * k, b],
  ]) {
    g.beginPath();
    g.moveTo(m, wy);
    g.lineTo(q, wy);
    g.strokeStyle = "#fff";
    g.lineWidth = 5.5 * k;
    g.stroke();
  }
  /* his hand on it */
  dot(g, a + 14 * k, wy + 1, 7.5 * k, "#fff", 2.4);
  hung.forEach((i) => {
    const [rx, ry, r] = wandAt(v, k, n, s.off.indexOf(i));
    small(g, rx, ry + r * 0.86, r, paintOf(s.t, i), Math.sin(s.time * 2 + i) * 0.05);
  });
  g.save();
  g.translate(x + w - 34 * k, y + h - 32 * k);
  g.scale(k, k);
  rabbit(g, s.mood, s.time);
  g.restore();
  for (const f of s.flies) {
    const r = s.t.rings[f.i],
      [fx, fy] = spot(v, r.x, r.y),
      [tx, ty, tr] = wandAt(v, k, n, s.off.indexOf(f.i)),
      q = clamp((f.t - 0.28) / 0.55, 0, 1),
      e = q * q * (3 - 2 * q),
      lift = Math.sin(Math.min(1, f.t / 0.28) * Math.PI * 0.5) * 0.12,
      size = r.r * v.k * (1 + lift) * (1 - e) + tr * e;
    g.save();
    g.translate(fx + (tx - fx) * e, fy + (ty + tr * 0.86 - fy) * e - Math.sin(q * Math.PI) * 30);
    metal(g, r.r, size / r.r, r.gaps, f.a + e * 10, v.flat ? -TAU / 4 : 0, paintOf(s.t, f.i));
    if (e < 0.5)
      for (const b of r.beads) {
        const w2 = angle(v, f.a + e * 10 + b);
        bead(g, Math.cos(w2) * size, Math.sin(w2) * size, size / r.r, paintOf(s.t, f.i));
      }
    g.restore();
  }
};
const small = (g: G, x: number, y: number, r: number, p: Paint, tilt: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  for (const [c, w] of [
    [INK, r * 0.5 + 3],
    [p.dark, r * 0.5],
    [p.c, r * 0.3],
  ] as const) {
    g.beginPath();
    g.arc(0, 0, r, TAU * 0.13, TAU * 1.02);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = "butt";
    g.stroke();
  }
  g.restore();
};
/** A white glove, for the fake ad. */
export const glove = (g: G, x: number, y: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(-0.35);
  g.scale(1.25, 1.25);
  shape(
    g,
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
    "#fff",
    3,
  );
  g.restore();
};
