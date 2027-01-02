// The race: two on one slide, 60 steps a second, the same rules for both. No drawing, no chance: the same fingers give the same race.
import { clamp } from "../../../shared/maths.ts";
import { BEFORE, LONG, SHORT, downTo, place, shortWay, spotAt, under, type Slide } from "./slide";

export const DT = 1 / 60;
export type Mode = "slide" | "air" | "splash" | "done";
export interface Rider {
  mode: Mode;
  /** On the slide: metres down, metres right of the middle, how fast to the side, and where the finger wants to be. */
  s: number;
  u: number;
  du: number;
  to: number;
  v: number;
  /** In the world. In the air these move by themselves. */
  x: number;
  y: number;
  z: number;
  h: number;
  vx: number;
  vy: number;
  vz: number;
  /** In the air: how fast the finger wants to fly, which way the picture looks, the highest point, and where the slide was left. */
  tx: number;
  tz: number;
  view: number;
  top: number;
  left: number;
  /** Seconds in this mode. */
  t: number;
  /** Seconds during which nobody can bump into this one. */
  safe: number;
  dizzy: number;
  /** Pushed over the rim by the other one, a moment ago. */
  pushed: number;
  end: number;
  /** Sparklers that still burn. */
  fire: number;
  /** Where the balloons put it down the last time, and how often in a row it fell off soon after that. */
  fell: [number, number];
}
export type Event =
  | { who: number; what: "leave"; pushed: boolean }
  | { who: number; what: "land"; gain: number; hard: boolean }
  | { who: number; what: "splash"; burst: boolean }
  | { who: number; what: "back" }
  | { who: number; what: "duck" | "jet" | "pad" | "torch" }
  /** One sparkler less, or all of them. */
  | { who: number; what: "out"; left: number }
  /** Which way at a fork. */
  | { who: number; what: "way"; short: boolean }
  | { who: number; what: "bump"; hard: number }
  | { who: number; what: "done"; jumped: boolean };
export interface Race {
  slide: Slide;
  time: number;
  riders: Rider[];
  /** Per thing: seconds until it is back. */
  gone: number[];
  events: Event[];
}
const HOLD = 11.6,
  LIP = 46,
  /** How fast one can fly. */
  FAST = 25;
export const FALL = 10;
/** How a trampoline throws. */
const BOUNCE = 12;
/** How quickly one can change direction in the air, in metres per second squared. */
export const AIR = 23;
/** What a metre of finger does to the speed in the air, in metres per second. */
export const LEAN = 2.6;
/** What a finger did since the last step, in metres on the slide: to the right, and away from the player. */
export type Drag = [number, number];
/** How far past the rim a finger can pull, in half widths. */
export const REACH = 2.2;
/** How strongly the ring follows the finger, and how hard a bend throws it out. */
export const PULL = 52,
  THROW = 4;
/** A ring that falls further than this bursts, wherever it is. So nobody can skip half a slide. */
export const HIGH = 14;
/** What each sparkler adds, in metres per second squared, and the fall that puts all of them out. A duck only splashes one. */
export const SPARK = 2,
  HARD_FALL = 9;
/** Seconds until the balloons have brought somebody back. */
export const BACK = 1.6;
/** Whoever falls off again within SOON metres of where the balloons put them is carried ON metres further each time, up to FAR. That is
    less than one slides in the seconds a fall costs, so falling never pays. */
export const SOON = 20,
  ON = 14,
  FAR = 42;

/** swap: the first one starts on the right. */
export const newRace = (slide: Slide, n = 2, swap = false): Race => ({
  slide,
  time: 0,
  gone: slide.things.map(() => 0),
  events: [],
  riders: Array.from({ length: n }, (_, i) => {
    const u = n === 1 ? 0 : !i === swap ? 1.1 : -1.1,
      r: Rider = {
        ...place(slide, 1, u),
        mode: "slide",
        s: 1,
        u,
        du: 0,
        to: u,
        v: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        tx: 0,
        tz: 0,
        view: 0,
        top: 0,
        left: 0,
        t: 0,
        safe: 1,
        dizzy: 0,
        pushed: 0,
        end: 0,
        fire: slide.plan.fire ? 3 : 0,
        fell: [0, 0],
      };
    return r;
  }),
});
export const windAt = (slide: Slide, time: number) => {
  const [force, turn] = slide.plan.wind ?? [0, 1];
  return force && Math.floor(time / turn) % 2 ? -force : force;
};

/** One rider flies on for a step. Says what is met: a part of the slide, a trampoline, the pool or the water. */
export const fly = (sl: Slide, r: Rider, wind: number, dt = DT) => {
  const ax = r.tx - r.vx,
    az = r.tz - r.vz,
    k = Math.min(1, (AIR * dt) / (Math.hypot(ax, az) || 1));
  r.vx += ax * k;
  r.vz += az * k;
  r.vy = Math.max(-11, r.vy - FALL * dt);
  const was = r.y;
  r.x += (r.vx + wind) * dt;
  r.z += r.vz * dt;
  r.y += r.vy * dt;
  r.top = Math.max(r.top, r.y);
  if (r.vy < 0 && r.t > 0.25)
    for (const p of under(sl, r.x, r.z, 0.7))
      if (was >= p.y - 0.15 && r.y <= p.y) return { on: "slide" as const, ...p };
  for (const p of sl.pads)
    if (r.vy < 0 && was >= p.y && r.y <= p.y && Math.hypot(r.x - p.x, r.z - p.z) < p.r)
      return { on: "pad" as const, to: p.to };
  if (r.top - r.y > HIGH) return { on: "high" as const };
  if (r.y > 0.3) return null;
  if (Math.hypot(r.x - sl.pool.x, r.z - sl.pool.z) < sl.pool.r) return { on: "pool" as const };
  return { on: "water" as const };
};
/** Where this flight would end if the finger stayed where it is, and some points on the way. */
export const guess = (sl: Slide, r: Rider, time: number) => {
  const q = { ...r },
    way: [number, number, number][] = [];
  for (let i = 0; i < 400; i++) {
    const met = fly(sl, q, windAt(sl, time + i * DT));
    q.t += DT;
    if (met)
      return { x: q.x, y: Math.max(q.y, 0), z: q.z, on: met.on, after: i * DT, s: met.on === "slide" ? met.s : 0, way };
    if (i % 8 === 7) way.push([q.x, q.y, q.z]);
  }
  return null;
};
/** Whether the sparklers go out below this jump: that is how deep it is from rim to slide, and the little hop up at the start. */
export const douses = (sl: Slide, c: { s: number; to: number }) =>
  spotAt(sl, c.s).y - spotAt(sl, c.to).y > HARD_FALL - 1;
export const leave = (sl: Slide, r: Rider, side: number) => {
  const p = spotAt(sl, r.s);
  /* climbing over the rim costs speed */
  r.v *= 0.8;
  jump(r, p.h, Math.max(5.5, Math.abs(r.du)) * side, 6 - r.v * p.drop * 0.4);
};
/** Off into the air: ahead with the speed it has, `out` to the right, `up` upwards. */
const jump = (r: Rider, h: number, out: number, up: number) => {
  r.mode = "air";
  r.t = 0;
  r.left = r.s;
  r.view = h;
  r.vx = r.tx = Math.sin(h) * r.v + Math.cos(h) * out;
  r.vz = r.tz = Math.sin(h) * out - Math.cos(h) * r.v;
  r.vy = up;
  r.top = r.y;
};

export const step = (g: Race, drag: Drag[]) => {
  const sl = g.slide,
    plan = sl.plan,
    grip = plan.grip ?? 1,
    things = sl.things;
  g.events = [];
  g.time += DT;
  g.gone = g.gone.map((t) => Math.max(0, t - DT));
  g.riders.forEach((r, who) => {
    const say = (e: any) => g.events.push({ who, ...e }),
      /** So many sparklers go out. */
      out = (n: number) => {
        if (!r.fire) return;
        r.fire = Math.max(0, r.fire - n);
        say({ what: "out", left: r.fire });
      };
    r.t += DT;
    r.safe = Math.max(0, r.safe - DT);
    r.dizzy = Math.max(0, r.dizzy - DT);
    r.pushed = Math.max(0, r.pushed - DT);
    const [pull, far] = drag[who] ?? [0, 0];
    if (r.mode === "done") return;
    if (r.mode === "splash") {
      /* balloons carry it back to where it left, or to the other side of a gap: nobody has to miss the same one twice */
      let s = Math.max(1, r.left - 3);
      if (spotAt(sl, r.left).gap) for (s = r.left; spotAt(sl, s).gap;) s += 1;
      const way = r.left > sl.length && shortWay(sl, r.left);
      if (way) s = clamp(s, way.from + 1, way.to - 6);
      /* missed again at once: on behind it, or whoever is small would stay there for ever */
      if (r.fell[1] > 1) s = way ? way.join + 2 : Math.min(r.left + Math.min(FAR, ON * (r.fell[1] - 1)), sl.length - 3);
      for (; spotAt(sl, s).gap;) s += 1;
      const k = clamp((r.t - 0.35) / (BACK - 0.35), 0, 1),
        to = place(sl, s, 0),
        up = k * k * (3 - 2 * k);
      r.x = r.vx + (to.x - r.vx) * up;
      r.y = r.vy + (to.y - r.vy) * up + Math.sin(k * Math.PI) * 2;
      r.z = r.vz + (to.z - r.vz) * up;
      r.h += Math.atan2(Math.sin(to.h - r.h), Math.cos(to.h - r.h)) * 0.08;
      if (k < 1) return;
      r.mode = "slide";
      r.s = s;
      r.fell[0] = downTo(sl, s);
      r.u = r.du = r.to = 0;
      r.v = 9;
      r.t = 0;
      r.safe = 1.3;
      Object.assign(r, to);
      say({ what: "back" });
      return;
    }
    if (r.mode === "air") {
      const c = Math.cos(r.view),
        n = Math.sin(r.view);
      r.tx += (c * pull + n * far) * LEAN;
      r.tz += (n * pull - c * far) * LEAN;
      const fast = Math.hypot(r.tx, r.tz);
      if (fast > FAST) {
        r.tx *= FAST / fast;
        r.tz *= FAST / fast;
      }
      const met = fly(sl, r, windAt(sl, g.time));
      r.v = Math.hypot(r.vx, r.vz);
      if (r.v > 1)
        r.h += Math.atan2(Math.sin(Math.atan2(r.vx, -r.vz) - r.h), Math.cos(Math.atan2(r.vx, -r.vz) - r.h)) * 0.2;
      if (!met) return;
      if (met.on === "pad") {
        /* it throws everybody to the same place, and from there on the finger decides again */
        let t = 0;
        for (let y = r.y, vy = BOUNCE; vy > 0 || y > met.to.y; t += DT) {
          vy = Math.max(-11, vy - FALL * DT);
          y += vy * DT;
        }
        r.vy = BOUNCE;
        r.vx = r.tx = (met.to.x - r.x) / t;
        r.vz = r.tz = (met.to.z - r.z) / t;
        r.t = 0;
        r.top = r.y;
        say({ what: "pad" });
        return;
      }
      if (met.on === "slide") {
        const p = spotAt(sl, met.s),
          fell = r.top - met.y,
          along = Math.cos(Math.atan2(r.vx, -r.vz) - p.h),
          hard = fell > 9;
        r.mode = "slide";
        r.t = 0;
        r.du = Math.sin(Math.atan2(r.vx, -r.vz) - p.h) * r.v * 0.3;
        r.v = clamp(r.v * Math.max(0.6, along), 10, 20) * clamp(1.2 - fell / 30, 0.75, 1);
        r.s = met.s;
        r.u = clamp(met.u, -p.w * 0.9, p.w * 0.9);
        r.to = r.u * 0.5;
        r.safe = 0.3;
        if (hard) r.dizzy = 0.5;
        Object.assign(r, place(sl, r.s, r.u));
        say({ what: "land", gain: downTo(sl, met.s) - downTo(sl, r.left), hard });
        if (fell > HARD_FALL) out(3);
        return;
      }
      if (met.on === "pool") {
        r.mode = "done";
        r.end = g.time;
        say({ what: "done", jumped: true });
        return;
      }
      r.mode = "splash";
      r.t = 0;
      /* from here on: where the balloons picked it up */
      [r.vx, r.vy, r.vz] = [r.x, r.y, r.z];
      r.fell[1] = r.fell[1] && Math.abs(downTo(sl, r.left) - r.fell[0]) < SOON ? r.fell[1] + 1 : 1;
      say({ what: "splash", burst: met.on === "high" });
      out(3);
      return;
    }
    /* on the slide */
    const p = spotAt(sl, r.s);
    if (p.gap) {
      r.pushed = 0;
      jump(r, p.h, 0, 5);
      say({ what: "leave", pushed: false });
      return;
    }
    /* past the rim the finger's pull fades, and it is back on the slide at once when it turns around */
    const over = Math.abs(r.to) - p.w;
    if (over > 0) r.to -= Math.sign(r.to) * (pull * r.to < 0 ? over : over * 3 * DT);
    r.to = clamp(r.to + pull, -p.w * REACH, p.w * REACH);
    const edge = Math.abs(r.u) / p.w,
      side = Math.sign(r.u) || 1;
    const tug = (r.to - r.u) * PULL * grip * (r.dizzy ? 0.35 : 1) - p.k * r.v * r.v * THROW;
    let push = tug - r.du * HOLD * Math.sqrt(grip);
    if (p.rim > 0.5 && edge > 0.86) {
      push -= side * clamp(push * side, 0, LIP);
      /* a quick turn does not swing anybody over the rim: only a finger that keeps pulling does, or the other one */
      if (tug * side < LIP && !(r.pushed > 0) && r.du * side > 0) push -= r.du * 40;
    }
    r.du += push * DT;
    r.u += r.du * DT;
    r.v += (62 * p.drop - 0.0225 * r.v * r.v - 5 * edge * edge - (r.dizzy ? 3 : 0) + r.fire * SPARK) * DT;
    r.v = Math.max(3, r.v);
    /* the inside of a bend is the shorter way */
    const from = r.s;
    r.s += (r.v * DT) / clamp(1 - p.k * r.u, 0.6, 1.5);
    for (const f of sl.forks) {
      if (from < f.at && r.s >= f.at) {
        const short = r.u * f.side > BEFORE - 2 * SHORT,
          aside = f.side * (short ? BEFORE - SHORT : LONG - BEFORE);
        r.u = clamp(r.u - aside, short ? -0.9 : -1.9, short ? 0.9 : 1.9);
        r.to = clamp(r.to - aside, short ? -0.9 : -1.9, short ? 0.9 : 1.9);
        if (short) r.s += f.from - f.at;
        say({ what: "way", short });
        /* on the short way the later forks are behind it in the list, not on the slide */
        break;
      } else if (from >= f.from && from <= f.to && r.s >= f.to - 1) {
        /* down the last step, onto the slide */
        r.s = f.to - 1;
        Object.assign(r, place(sl, r.s, r.u));
        r.left = r.s;
        jump(r, spotAt(sl, r.s).h, 0, 1);
        return;
      }
    }
    things.forEach((t, i) => {
      if (g.gone[i] || Math.abs(t.s - r.s) > 1 || Math.abs(t.u - r.u) > (t.kind === "duck" ? 1 : 0.95)) return;
      if (t.kind === "duck") {
        r.v *= 0.62;
        out(1);
        r.du += (r.u >= t.u ? 1 : -1) * 4;
        g.gone[i] = 3;
      } else if (t.kind === "torch") {
        if (r.fire === 3) return;
        r.fire = 3;
        g.gone[i] = 0.4;
      } else {
        r.v = Math.min(29, r.v + 8);
        g.gone[i] = 0.4;
      }
      say({ what: t.kind });
    });
    if (r.s >= sl.length - 1 && !(r.s > sl.length && shortWay(sl, r.s))) {
      r.mode = "done";
      r.end = g.time;
      say({ what: "done", jumped: false });
      return;
    }
    Object.assign(r, place(sl, r.s, r.u));
    if (Math.abs(r.u) > p.w) {
      leave(sl, r, Math.sign(r.u));
      say({ what: "leave", pushed: r.pushed > 0 && r.to * r.u < p.w * Math.abs(r.u) });
    }
  });
  bump(g);
};
/** Two rings that touch push each other away. Whoever comes faster from the side pushes harder. */
const bump = (g: Race) => {
  const [a, b] = g.riders;
  if (!b || a.mode !== "slide" || b.mode !== "slide" || a.safe || b.safe) return;
  const ds = b.s - a.s,
    du = b.u - a.u,
    d = Math.hypot(ds, du);
  if (d > 1.95) return;
  const nx = d ? ds / d : 0,
    nu = d ? du / d : 1,
    closing = (a.v - b.v) * nx + (a.du - b.du) * nu;
  const apart = (1.95 - d) / 2;
  /* nobody is pushed over the line where the slide parts: one drives over it, and it decides which way */
  const push = (r: Rider, by: number) => {
    const was = r.s;
    r.s += by;
    for (const f of g.slide.forks) {
      if (was < f.at && r.s >= f.at) r.s = f.at - 0.01;
      else if (was >= f.at && r.s < f.at) r.s = f.at;
      if (was >= f.from && was <= f.to) r.s = clamp(r.s, f.from, f.to);
    }
  };
  push(a, -nx * apart);
  push(b, nx * apart);
  a.u -= nu * apart;
  b.u += nu * apart;
  if (closing <= 0) return;
  const hit = closing * 0.8 + 1.2;
  a.v = Math.max(3, a.v - hit * nx * 0.8);
  b.v = Math.max(3, b.v + hit * nx * 0.8);
  a.du -= hit * nu * 1.25;
  b.du += hit * nu * 1.25;
  const hard = Math.abs(hit * nu);
  if (a.du * b.du >= 0 || hard > 1.5) for (const r of [a, b]) r.pushed = 0.7;
  g.events.push({ who: Math.abs(a.du) > Math.abs(b.du) ? 1 : 0, what: "bump", hard });
};
