// The computer, and the made-up players of the tests. They have a finger like everybody else: all they can do is drag, by the same rules.
import { clamp } from "../../../shared/maths.ts";
import {
  AIR,
  DT,
  FALL,
  HARD_FALL,
  HIGH,
  LEAN,
  PULL,
  REACH,
  THROW,
  fly,
  newRace,
  step,
  windAt,
  type Drag,
  type Race,
  type Rider,
} from "./race";
import { BEFORE, LONG, SHORT, downTo, place, spotAt, type Cut, type Slide } from "./slide";

export interface Skill {
  /** Seconds between seeing something and doing something about it. */
  late: number;
  /** How far beside the middle of the slide it aims, in metres. */
  miss: number;
  /** How many of the known places it dares to jump from, 0 to 1. */
  dare: number;
  /** Among the parts of the slide it can reach: 0 takes the nearest, 1 the one that gains most. */
  greed: number;
  /** Takes the inside of bends. */
  line: number;
  /** How often it takes the short way of a fork, 0 to 1. Not there: as often as it dares to jump. */
  short?: number;
  /** Or a plan: for each fork of the slide, whether it takes the short way. */
  ways?: boolean[];
}
export const EASY: Skill = { late: 0.3, miss: 2.4, dare: 0.4, greed: 0.2, line: 0.35 },
  HARD: Skill = { late: 0.16, miss: 1.2, dare: 0.9, greed: 0.75, line: 0.9 },
  /** Somebody who sees the slide for the first time. */
  NEW: Skill = { late: 0.27, miss: 2, dare: 1, greed: 0.35, line: 0.5 };
export type Finger = (g: Race, who: number) => Drag;
export const seeded = (n: number) => () => {
  n = (n * 48271 + 11) % 2147483647;
  return n / 2147483647;
};
export const computer = (skill: Skill, rnd: () => number): Finger => {
  let cut: Cut | null = null,
    asked = -1,
    was = 0,
    up = 99,
    thrown = false,
    goal: { x: number; y: number; z: number } | null = null,
    drift = 0,
    wait = 0,
    now: Drag = [0, 0],
    /** The fork it has thought about, and what it wants there. */
    fork = -1,
    short = false,
    seen: { t: number; x: number; z: number }[] = [];
  /** Where to land: parts of the slide below that the ring can be dragged to in time. */
  const choose = (g: Race, r: Rider) => {
    /* over a gap there is no time to look around */
    const care = spotAt(g.slide, r.left + 2).gap ? 0.6 : 1;
    const list: { x: number; y: number; z: number; good: number }[] = [],
      look = (p: { x: number; y: number; z: number }, gain: number) => {
        if (p.y > r.y - 2.5 || r.top - p.y > HIGH - 1) return;
        const t = (r.vy + Math.sqrt(r.vy * r.vy + 2 * FALL * (r.y - p.y))) / FALL,
          far = Math.hypot(p.x - r.x - r.tx * t, p.z - r.z - r.tz * t),
          reach = Math.max(4, 0.36 * AIR * Math.max(0, t - skill.late - 0.2) ** 2);
        /* without sparklers the rest takes about a fifth longer */
        const cost =
          r.fire && r.top - p.y > HARD_FALL - 0.5
            ? (g.slide.length - downTo(g.slide, r.left)) * 0.07 * r.fire * skill.greed
            : 0;
        if (far < reach * care) list.push({ x: p.x, y: p.y, z: p.z, good: gain * skill.greed - far - cost });
      };
    g.slide.spots.forEach((p, i) => i % 5 || p.gap || look(p, downTo(g.slide, i / 2) - downTo(g.slide, r.left)));
    /* a trampoline is the safest place to fall to */
    for (const p of g.slide.pads) look(p, p.to.s - downTo(g.slide, r.left) + 200);
    look({ ...g.slide.pool, y: 0.3 }, g.slide.length - downTo(g.slide, r.left));
    const best = list.sort((a, b) => b.good - a.good)[0];
    if (!best) return null;
    const a = rnd() * 6.3,
      d = Math.sqrt(rnd()) * skill.miss;
    return { x: best.x + Math.cos(a) * d, y: best.y, z: best.z + Math.sin(a) * d };
  };
  return (g, who) => {
    const r = g.riders[who],
      sl = g.slide;
    if (r.mode === "air") {
      /* looks fifteen times a second, that is enough */
      if (wait-- > 0) return now;
      wait = 3;
      now = [0, 0];
      /* a trampoline throws well enough, so it only watches */
      thrown ||= r.vy > up + 3;
      up = r.vy;
      if (thrown) return now;
      goal ??= choose(g, r);
      if (!goal) return now;
      /* where it would be when it is as low as the goal */
      const at = { ...r };
      let after = 0;
      while (at.y > goal.y + 0.3 && after < 3) {
        fly(sl, at, windAt(sl, g.time + after), DT * 2);
        after += DT * 2;
      }
      seen.push({ t: g.time, x: goal.x - at.x, z: goal.z - at.z });
      while (seen.length > 1 && seen[1].t < g.time - skill.late) seen.shift();
      if (seen[0].t > g.time - skill.late + DT * 4) return now;
      const { x, z } = seen[0],
        c = Math.cos(r.view),
        n = Math.sin(r.view),
        /* the ring moves about this far for a metre of finger */
        k = (3.2 * DT) / (LEAN * Math.max(0.5, after - 0.3)),
        most = 10 * DT,
        right = (c * x + n * z) * k,
        away = (n * x - c * z) * k,
        much = Math.max(1, Math.hypot(right, away) / most);
      return (now = [right / much, away / much]);
    }
    goal = null;
    wait = 0;
    thrown = false;
    up = 99;
    seen = [];
    if (r.mode !== "slide") {
      cut = null;
      return [0, 0];
    }
    if (r.s < was - 1 || (cut && r.s > cut.s + 12)) cut = null;
    was = r.s;
    if (!cut) {
      const next = sl.plan.cuts.find((c) => c.s > r.s + 3);
      if (next && next.s !== asked && next.s < r.s + 30) {
        asked = next.s;
        if (rnd() < skill.dare) cut = next;
      }
    }
    if (rnd() < DT * 2) drift = (rnd() - 0.5) * skill.miss * 0.6;
    const p = spotAt(sl, r.s + r.v * (0.35 - skill.late));
    if (cut && r.s > cut.s - r.v * 0.33) return [clamp(cut.side * p.w * REACH - r.to, -13 * DT, 13 * DT), 0];
    let want = clamp(p.k * 16, -1, 1) * p.w * 0.6 * skill.line + drift;
    for (const t of sl.things) {
      const d = t.s - r.s;
      if (d < 0 || d > r.v * (1 - skill.late)) continue;
      if (t.kind === "jet") want = t.u;
      else if (Math.abs(t.u - want) < 1.4) want = t.u + (t.u > 0 ? -1.6 : 1.6);
    }
    const split = sl.forks.find((f) => f.at > r.s && f.at < r.s + 26);
    if (split) {
      if (fork !== split.at) {
        fork = split.at;
        short =
          skill.ways?.[sl.forks.indexOf(split)] ??
          rnd() < (skill.short ?? (sl.plan.ways?.[sl.forks.indexOf(split)] === false ? 0 : skill.dare));
      }
      want = split.side * (short ? BEFORE - SHORT : LONG - BEFORE) + drift * 0.5;
    }
    want += (p.k * r.v * r.v * THROW) / PULL / (sl.plan.grip ?? 1);
    return [clamp(want - r.to, -12 * DT, 12 * DT), 0];
  };
};
/** Never touches the screen. */
export const nobody: Finger = () => [0, 0];

/** Runs the stretch after a jump for real: how often it works, and the seconds it saves over staying on. */
export const tryCut = (sl: Slide, cut: Cut, skill: Skill, tries = 10) => {
  const from = Math.max(1, cut.s - 40),
    /** Until 30 metres after landing, or after climbing out of the water: the slow seconds there count too. */
    run = (cuts: Cut[], seed: number, each?: (s: number, time: number) => void) => {
      const g = newRace({ ...sl, plan: { ...sl.plan, cuts } }, 1),
        r = g.riders[0],
        finger = computer({ ...skill, dare: 1 }, seeded(seed));
      r.s = from;
      r.v = 15;
      Object.assign(r, place(sl, r.s, r.u));
      let wet = 0,
        to = 0,
        /* a sparkler that went out is missing all the way down */
        goal = sl.length;
      while (g.time < 60 && r.mode !== "done" && !(r.mode === "slide" && r.s >= goal)) {
        step(g, [finger(g, 0)]);
        each?.(r.s, g.time);
        for (const e of g.events) {
          if (e.what === "splash") wet++;
          if (each || spotAt(sl, r.left).gap) continue;
          if (e.what === "land") to ||= r.s;
          if ((e.what === "land" || e.what === "back") && goal === sl.length && !sl.plan.fire) goal = r.s + 30;
        }
      }
      return { time: g.time, wet, to, s: r.mode === "done" ? sl.length : r.s };
    },
    plain: number[] = [];
  run([], 1, (s, time) => (plain[Math.floor(s)] ??= time));
  const at = (s: number) => {
    for (let i = Math.floor(s); i >= 0; i--) if (plain[i]) return plain[i];
    return 0;
  };
  let good = 0,
    saves = 0,
    to = 0;
  for (let i = 0; i < tries; i++) {
    const q = run([cut], i * 977 + 5),
      won = at(q.s) - q.time;
    if (!q.wet && won > 0) good++;
    saves += won;
    to = Math.max(to, q.to || (q.s >= sl.length - 1 ? sl.length : 0));
  }
  return { sure: good / tries, saves: saves / tries, to: Math.round(to) };
};
/** Tries every place of the slide on both sides, and keeps the good ones: somebody new has to have a fair chance there, and it has to
    be worth it. Then whole races: a jump that often goes wrong when it follows another one is left out. */
export const findCuts = (sl: Slide) => {
  const all: (Cut & { sure: number; fair: number; saves: number })[] = [],
    worth = sl.plan.gold ? 0.5 : 1.2;
  for (let s = 20; s < sl.length - 25; s += 8)
    for (const side of [-1, 1] as const) {
      if (spotAt(sl, s).gap) continue;
      const cut = { s, side, to: 0 },
        a = tryCut(sl, cut, HARD, 6);
      if (a.sure < 0.9 || a.saves < worth) continue;
      const b = tryCut(sl, cut, NEW, 10);
      if (b.sure >= 0.7) all.push({ s, side, to: a.to, sure: a.sure, fair: b.sure, saves: a.saves });
    }
  let kept: typeof all = [];
  for (const c of all.sort((a, b) => b.saves * b.fair - a.saves * a.fair))
    if (kept.every((k) => Math.abs(k.s - c.s) > 30)) kept.push(c);
  for (;;) {
    const bad = kept
      .map((c) => ({ c, ...inRaces({ ...sl, plan: { ...sl.plan, cuts: kept } }, c) }))
      .filter((x) => x.went > 2);
    const worst = bad.sort((a, b) => b.wet / b.went - a.wet / a.went)[0];
    if (!worst || worst.wet / worst.went <= 0.15) break;
    kept = kept.filter((c) => c !== worst.c);
  }
  return kept.sort((a, b) => a.s - b.s);
};
/** How often good computers took this jump in whole races, and how often they missed. */
export const inRaces = (sl: Slide, cut: Cut, races = 30) => {
  let went = 0,
    wet = 0;
  for (let i = 0; i < races; i++) {
    const g = newRace(sl, 1),
      finger = computer(HARD, seeded(i * 331 + 7)),
      r = g.riders[0];
    let here = false;
    while (g.time < 120 && r.mode !== "done") {
      step(g, [finger(g, 0)]);
      for (const e of g.events) {
        if (e.what === "leave") {
          here = r.left > cut.s - 14 && r.left < cut.s + 22;
          if (here) went++;
        } else if (e.what === "splash" && here) wet++;
      }
    }
  }
  return { went, wet };
};
