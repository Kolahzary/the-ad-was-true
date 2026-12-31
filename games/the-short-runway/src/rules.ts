// The short runway: what a small plane does when one finger holds it up or lets it sink. No page needed: the test flies with this too.
// Everything is in steps, about as long as a hand on the drawing: the plane is 34 of them long, a phone shows about 360 of the valley.
import { clamp } from "../../../shared/maths.ts";

export const STEP = 1 / 120,
  /** Pulls the plane down, and gives it speed when the nose is down. */
  G = 90,
  /** The engine: only while the finger holds, there is petrol, and the more the nose is up. */
  PUSH = 52,
  DRAG = 0.0013,
  /** Slower than this and the nose falls by itself. */
  STALL = 58,
  UP = (52 * Math.PI) / 180,
  DOWN = (-34 * Math.PI) / 180,
  /** Close over a runway the air holds the nose up: this far down at most, from so high. */
  FLAT = (-7 * Math.PI) / 180,
  CUSHION = 45,
  /** Wheels that come down faster than SOFT hop, faster than HARD break. */
  SOFT = 26,
  HARD = 62,
  BRAKE = 52,
  /** On the wheels: so fast through the air, and it flies. */
  LIFT = 76,
  /** From the wheels to the top of the wing. */
  TALL = 17,
  /** Half of the plane, for what it can bump into. */
  LONG = 11;

export type Pt = [x: number, h: number];
export interface Ring {
  x: number;
  h: number;
  /** Half its height. 26 if left out. */
  r?: number;
  /** It goes up and down: how far, and how many seconds for once there and back. */
  sway?: [far: number, sec: number, from?: number];
}
export interface Block {
  /** Something to stay out of: a bridge, a barn door, a storm cloud, a flock of geese. */
  kind: "bridge" | "barn" | "storm" | "geese";
  from: number;
  to: number;
  /** Underneath, and on top. */
  low: number;
  high: number;
  /** It goes up and down: a flock of geese, a bridge that opens. */
  sway?: [far: number, sec: number, from?: number];
}
/** The mountain over a tunnel: its roof, and its back. Both from the same x to the same x. */
export interface Rock {
  low: Pt[];
  top: Pt[];
}
export interface Air {
  from: number;
  to: number;
  /** Steps a second that the air carries the plane: up, and along. */
  up?: number;
  along?: number;
  /** Only so high. */
  top?: number;
}
export interface Runway {
  from: number;
  to: number;
  h: number;
  /** The white line: whoever stops before it gets the third star. */
  line: number;
  /** A boat goes there and back. */
  sway?: [far: number, sec: number, from?: number];
  /** A stop on the way: whoever stands still here gets the sack of post and so many seconds of petrol, and starts again. */
  stop?: number;
  /** Only petrol here, no post: one may fly past. */
  pump?: boolean;
  /** For the test: the tip starts when this many seconds of a round of so many have gone by. */
  leave?: [at: number, round: number];
}
export type Sky = "morning" | "noon" | "grey" | "evening" | "snow";
export interface Flight {
  id: string;
  name: string;
  say: string;
  key: string;
  /** The way of the tip, for the wheels: the map shows it, and the test flies it. */
  tip: Pt[];
  /** Which runway the tip means, 0 if left out. */
  pick?: number;
  /** Which stops the tip uses, all of them if left out. */
  stops?: number[];
  /** The sky. */
  sky?: Sky;
  /** Where the plane is at the beginning. */
  start: { h: number; v: number };
  /** Seconds of engine. */
  petrol: number;
  land: Pt[];
  /** Height of the water, where the land is lower. */
  sea?: number;
  rings: Ring[];
  runways: Runway[];
  blocks?: Block[];
  rocks?: Rock[];
  airs?: Air[];
}
export type End = "landed" | "hit" | "water" | "nose" | "past" | "bump" | "storm" | "geese" | "gone" | "forgot";
export interface Plane {
  t: number;
  x: number;
  h: number;
  v: number;
  /** Where the nose points, in radians. */
  a: number;
  petrol: number;
  hold: boolean;
  /** Which rings, and which were missed. */
  got: boolean[];
  missed: boolean[];
  rolling: number;
  hops: number;
  stalled: boolean;
  /** Speed and sinking at the first touch, to say why. */
  touch: { v: number; sink: number; x: number; in: number } | null;
  over: End | null;
  /** Which runway, once it is on one. */
  on: number;
  /** At which stops it has stood still. */
  had: boolean[];
  /** Stands or rolls at a stop with the post in, and whether the finger was up since: only a new touch starts the engine. */
  ready: boolean;
}
export const swing = (s: [number, number, number?] | undefined, t: number) =>
  s ? s[0] * Math.sin((t / s[1] + (s[2] ?? 0)) * Math.PI * 2) : 0;
export const groundAt = (land: Pt[], x: number) => {
  if (x <= land[0][0]) return land[0][1];
  for (let i = 1; i < land.length; i++) {
    if (x <= land[i][0]) {
      const [x0, h0] = land[i - 1],
        [x1, h1] = land[i];
      return h0 + ((h1 - h0) * (x - x0)) / (x1 - x0);
    }
  }
  return land[land.length - 1][1];
};
/** Before a runway in a field the grass is mown: touching down there is early, but fine. */
export const lawn = (f: Flight, r: Runway) => (!r.sway && Math.abs(groundAt(f.land, r.from - 36) - r.h) < 3 ? 36 : 0);
/** Nothing to roll on behind a stop on a cliff or a ship: there one can go over the edge. */
export const edge = (f: Flight, r: Runway) => !!r.sway || groundAt(f.land, r.to + 25) < r.h - 25;
/** The runway where the flight ends, as the tip means it. */
export const goal = (f: Flight) =>
  f.runways[f.pick ?? 0].stop === undefined
    ? f.runways[f.pick ?? 0]
    : f.runways[f.runways.findIndex((r) => r.stop === undefined)];
/** How much the tank holds. */
export const tank = (f: Flight) => Math.max(f.petrol, ...f.runways.map((r) => r.stop ?? 0));
/** Where the post still waits. */
export const waiting = (p: Plane, f: Flight) =>
  f.runways.filter((r, i) => r.stop !== undefined && !r.pump && !p.had[i]).length;
export const begin = (f: Flight): Plane => ({
  t: 0,
  x: 0,
  h: f.start.h,
  v: f.start.v,
  a: 0,
  petrol: f.petrol,
  hold: false,
  got: f.rings.map(() => false),
  missed: f.rings.map(() => false),
  rolling: 0,
  hops: 0,
  stalled: false,
  touch: null,
  over: null,
  on: -1,
  had: f.runways.map(() => false),
  ready: false,
});
export type Event = "stop" | "up" | "ring" | "miss" | "hop" | "wheels" | "stall" | "empty" | End;
export const step = (p: Plane, f: Flight): Event[] => {
  const out: Event[] = [];
  if (p.over) return out;
  const end = (e: End) => {
    p.over = e;
    out.push(e);
    return out;
  };
  p.t += STEP;
  if (p.on >= 0) {
    const r = f.runways[p.on],
      off = swing(r.sway, p.t),
      was = swing(r.sway, p.t - STEP);
    p.rolling += STEP;
    if (p.had[p.on]) {
      /* the post is in: the engine pushes, and without the finger the brakes hold */
      if (!p.hold) p.ready = true;
      const pull = p.ready && p.hold && p.petrol > 0,
        wind = (f.airs ?? []).reduce(
          (m, w) => m + (p.x > w.from && p.x < w.to && p.h < (w.top ?? 1e9) ? (w.along ?? 0) : 0),
          0,
        );
      if (pull) {
        p.petrol = Math.max(0, p.petrol - STEP);
        if (!p.petrol) out.push("empty");
      }
      p.v = Math.max(0, p.v + (pull ? PUSH - DRAG * p.v * p.v : -BRAKE) * STEP);
      p.x += p.v * STEP + (off - was);
      p.a += ((pull ? 0.06 : 0) - p.a) * STEP * 8;
      p.h = r.h;
      const over = p.x > r.to + off - (edge(f, r) ? 0 : LONG);
      if (over && !edge(f, r)) return end("past");
      if (over || (pull && p.v - wind >= LIFT)) {
        p.on = -1;
        p.v = Math.max(25, p.v - wind);
        p.touch = null;
        out.push("up");
      }
      return out;
    }
    p.v = Math.max(0, p.v - BRAKE * STEP);
    p.x += p.v * STEP + (off - was);
    p.a += (0 - p.a) * STEP * 8;
    p.h = r.h;
    if (p.x + LONG > r.to + off) return end("past");
    if (p.v <= 0) {
      if (r.stop === undefined) return end(waiting(p, f) ? "forgot" : "landed");
      p.had[p.on] = true;
      p.ready = false;
      p.petrol = Math.max(p.petrol, r.stop);
      p.touch = null;
      out.push("stop");
    }
    return out;
  }
  /* the engine only pulls the plane up: with the nose level or down it hums, and a shallow way down is a slow one */
  const burn = p.hold && p.petrol > 0 ? clamp((p.a + 0.06) / 0.2, 0, 1) : 0;
  if (burn) {
    p.petrol = Math.max(0, p.petrol - burn * STEP);
    if (!p.petrol) out.push("empty");
  }
  if (!p.stalled && p.v < STALL) {
    p.stalled = true;
    out.push("stall");
  } else if (p.stalled && p.v > STALL * 1.25) p.stalled = false;
  if (p.stalled) p.a -= 1.9 * STEP;
  else if (p.hold) p.a += Math.min(1.75, (UP - p.a) * 3) * clamp(p.v / 110, 0.5, 1.4) * STEP;
  else p.a -= Math.min(1.3, Math.max(0, p.a - DOWN) * 3) * STEP;
  let lowest = DOWN;
  for (const r of f.runways) {
    const off = swing(r.sway, p.t),
      z = p.h - r.h;
    if (p.x > r.from + off - 50 && p.x < r.to + off && z >= 0 && z < CUSHION)
      lowest = Math.max(lowest, FLAT + (DOWN - FLAT) * (z / CUSHION));
  }
  if (p.a < lowest) p.a += Math.min(lowest - p.a, 2.6 * STEP);
  p.a = clamp(p.a, DOWN, UP);
  p.v += PUSH * burn * STEP - G * Math.sin(p.a) * STEP - DRAG * p.v * p.v * STEP;
  p.v = Math.max(25, p.v);
  let up = p.v * Math.sin(p.a),
    along = p.v * Math.cos(p.a);
  for (const w of f.airs ?? [])
    if (p.x > w.from && p.x < w.to && p.h < (w.top ?? 1e9)) {
      /* the edges are soft */
      const k = clamp(Math.min(p.x - w.from, w.to - p.x) / 25, 0, 1);
      up += (w.up ?? 0) * k;
      along += (w.along ?? 0) * k;
    }
  const x0 = p.x;
  p.x += along * STEP;
  p.h += up * STEP;
  f.rings.forEach((r, i) => {
    if (x0 < r.x && p.x >= r.x) {
      const ok = Math.abs(p.h + TALL / 2 - r.h - swing(r.sway, p.t)) < (r.r ?? 26);
      (ok ? p.got : p.missed)[i] = true;
      out.push(ok ? "ring" : "miss");
    }
  });
  for (const b of f.blocks ?? []) {
    const off = swing(b.sway, p.t);
    if (p.x + LONG > b.from && p.x - LONG < b.to && p.h + TALL > b.low + off && p.h < b.high + off)
      return end(b.kind === "storm" || b.kind === "geese" ? b.kind : "hit");
  }
  for (const { low, top } of f.rocks ?? [])
    if (
      p.x + LONG > low[0][0] &&
      p.x - LONG < low[low.length - 1][0] &&
      p.h + TALL > groundAt(low, p.x) &&
      p.h < groundAt(top, p.x)
    )
      return end("hit");
  for (let i = 0; i < f.runways.length; i++) {
    const r = f.runways[i],
      off = swing(r.sway, p.t);
    if (p.x > r.from + off - lawn(f, r) && p.x < r.to + off && p.h <= r.h && p.h > r.h - 14) {
      const sink = -up;
      p.touch ??= { v: p.v, sink, x: p.x, in: p.x - r.from - off };
      if (sink > HARD) return end("bump");
      p.h = r.h;
      if (sink > SOFT) {
        p.hops++;
        p.a = Math.min(0.5, (sink * 0.45) / p.v);
        p.v *= 0.93;
        out.push("hop");
      } else {
        p.on = i;
        p.v = along;
        out.push("wheels");
      }
      return out;
    }
  }
  /* past a strip where the post still waits: this flight can't be won any more */
  if (f.runways.some((r, i) => r.stop !== undefined && !r.pump && !p.had[i] && p.x > r.to + swing(r.sway, p.t) + 170))
    return end("forgot");
  const g = groundAt(f.land, p.x + LONG * 0.6);
  if (f.sea !== undefined && f.sea > g && p.h < f.sea) return end("water");
  if (p.h < g) return end(up < -20 ? "nose" : "hit");
  if (p.x > f.land[f.land.length - 1][0]) return end("gone");
  return out;
};
/** Whether it can get off the ground again from where it stands at a stop: what is left of the strip has to be long enough. */
export const canStart = (p: Plane, f: Flight) => {
  const q = { ...structuredClone(p), hold: true, ready: true };
  while (q.on >= 0 && !q.over && q.petrol > 0) step(q, f);
  return q.on < 0;
};
/** Whether it stopped before the white line. */
export const short = (p: Plane, f: Flight) => {
  const r = f.runways[p.on];
  return p.x + LONG <= r.line + swing(r.sway, p.t);
};
/** One for the landing, one for every ring, one for stopping before the white line. */
export const starsFor = (p: Plane, f: Flight) => 1 + (p.got.every(Boolean) ? 1 : 0) + (short(p, f) ? 1 : 0);
