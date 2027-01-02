// The stage: who and what is on it, and the little scripts that move them. Nothing here needs a page, so the tests can run every script.
import { en, film, fits, THINGS } from "./things.ts";
import type { Body, Mood, Pose } from "./art.ts";
/** A script waits by `yield`, and gets back how many seconds went by. */
export type Script = Generator<void, void, number>;
export interface Prop {
  what: string;
  x: number;
  y: number;
  s: number;
  rot: number;
  alpha: number;
  /** Stays after the script. */
  keep?: boolean;
  /** Behind the people. */
  back?: boolean;
  flip?: boolean;
}
export const FLOOR = 250;
export type Cue = (what: string, x?: number, y?: number) => void;
export class Stage {
  hero: Body = { look: "hero", x: 60, y: FLOOR, face: 1, pose: "stand", mood: "fine", t: 0 };
  /** Others who are on stage: the guard, the cook, whoever comes by. */
  others: Record<string, Body> = {};
  props: Prop[] = [];
  dogs: Record<
    string,
    { x: number; y: number; face: number; pose: "sit" | "run" | "eat" | "sleep" | "bark"; t: number }
  > = {};
  /** Numbers the scene draws from: how far the door is open, how high the water is. */
  v: Record<string, number> = {};
  /** What has been done. Only this decides what a word does. */
  did: Record<string, boolean> = {};
  /** What is on the hero's head. */
  text = "";
  textT = 0;
  out = false;
  /** What he got for what he carried: from now on he has that. */
  has?: string;
  shake = 0;
  /** Sounds and sparks. */
  cue: Cue;
  constructor(cue: Cue = () => {}) {
    this.cue = cue;
  }
  say(t: string, sec = 0) {
    this.text = t;
    this.textT = sec || 1.6 + t.length * 0.05;
  }
}
/* ---------- words for scripts ---------- */
export function* wait(sec: number): Script {
  for (let t = 0; t < sec;) t += yield;
}
type Num<T> = { [K in keyof T as T[K] extends number | undefined ? K : never]?: number };
/** Moves numbers of something to other numbers. */
export function* to<T extends object>(o: T, end: Num<T>, sec: number, ease: (k: number) => number = soft): Script {
  /* whoever has no size yet is as big as everybody */
  const from = Object.fromEntries(
    Object.keys(end).map((k) => [k, (o as Record<string, number>)[k] ?? (k === "size" ? 1 : 0)]),
  );
  for (let t = 0; t < sec;) {
    t += yield;
    const k = ease(Math.min(1, t / sec));
    for (const n in end)
      (o as Record<string, number>)[n] = from[n] + ((end as Record<string, number>)[n] - from[n]) * k;
  }
}
export const soft = (k: number) => k * k * (3 - 2 * k),
  even = (k: number) => k,
  drop = (k: number) => k * k,
  /** Falls and bounces once. */
  bounce = (k: number) => (k < 0.6 ? (k / 0.6) ** 2 : 1 - Math.sin(((k - 0.6) / 0.4) * Math.PI) * 0.16);
/** Several at once. */
export function* both(...all: Script[]): Script {
  let left = all;
  for (const s of left) s.next(0);
  while (left.length) {
    const dt = yield;
    left = left.filter((s) => !s.next(dt).done);
  }
}
export function* walk(b: Body, x: number, speed = 105, pose: Pose = "walk"): Script {
  const d = x - b.x;
  if (Math.abs(d) < 2) return;
  b.face = d > 0 ? 1 : -1;
  b.pose = pose;
  yield* to(b, { x }, Math.abs(d) / speed, even);
  b.pose = "stand";
}
/** Throws or jumps in a curve. */
export function* arc(
  o: { x: number; y: number; rot?: number },
  x: number,
  y: number,
  high: number,
  sec: number,
  turn = 0,
): Script {
  const [ax, ay, r] = [o.x, o.y, o.rot ?? 0];
  for (let t = 0; t < sec;) {
    t += yield;
    const k = Math.min(1, t / sec);
    o.x = ax + (x - ax) * k;
    o.y = ay + (y - ay) * k - Math.sin(k * Math.PI) * high;
    if (turn) o.rot = r + turn * k;
  }
}
export const add = (S: Stage, what: string, x: number, y: number, more: Partial<Prop> = {}): Prop => {
  const p: Prop = { what, x, y, s: 1, rot: 0, alpha: 1, ...more };
  S.props.push(p);
  return p;
};
export const gone = (S: Stage, p: Prop, puff = true) => {
  S.props = S.props.filter((q) => q !== p);
  if (puff) S.cue("puff", p.x, p.y);
};
export const mood = (b: Body, m: Mood, pose?: Pose) => {
  b.mood = m;
  if (pose) b.pose = pose;
};
/** The thing appears in his hands. */
export function* take(S: Stage, what: string, sec = 0.7): Script {
  const h = S.hero;
  h.pose = "carry";
  h.hold = what;
  S.cue("get", h.x + h.face * 20, h.y - 40);
  yield* wait(sec);
}
/** Out of his hands and into the world, where it was. */
export const let_go = (S: Stage, more: Partial<Prop> = {}): Prop => {
  const h = S.hero,
    p = add(S, h.hold ?? en("KEY"), h.x + h.face * 22, h.y - 40, more);
  h.hold = undefined;
  h.pose = "stand";
  return p;
};
/** Back to how he stood before a word. */
export function* home(S: Stage, x: number, face: number): Script {
  const h = S.hero;
  h.hold = h.wear = h.tint = undefined;
  h.rot = 0;
  h.nose = 0;
  h.hide = false;
  mood(h, "fine", "stand");
  if (Math.abs(h.x - x) > 3) yield* walk(h, x, 130);
  h.face = face;
}
export function* guest(S: Stage, look: string, at: number, from = 400): Script {
  const b: Body = { look, x: from, y: S.hero.y, face: from > at ? -1 : 1, pose: "stand", mood: "fine", t: 0 };
  S.others.guest = b;
  yield* walk(b, at, 150);
}
export function* leave(S: Stage, to = 420, speed = 170): Script {
  const b = S.others.guest;
  if (b) yield* walk(b, to, speed);
  delete S.others.guest;
}
/** Somebody who sleeps hears something, and falls asleep again. */
export function* wakes(S: Stage, b: Body | undefined, sec = 1.5): Script {
  const h = S.hero;
  if (!b || b.mood !== "asleep") {
    yield* wait(sec * 0.4);
    return;
  }
  const pose = b.pose;
  S.cue("huh", b.x, b.y - 80);
  mood(b, "wow", pose === "sleep" ? "sit" : pose);
  const [m, p, hold] = [h.mood, h.pose, h.hold];
  h.hold = undefined;
  mood(h, "sly", "shrug");
  yield* wait(sec);
  mood(b, "asleep", pose);
  S.cue("snore", b.x, b.y - 60);
  yield* wait(0.5);
  mood(h, m, p);
  h.hold = hold;
}

/* ---------- what a thing does when the scene has no better idea ---------- */
export function* usual(S: Stage, word: string): Script {
  const h = S.hero,
    t = THINGS[word],
    what = film(word),
    guard = S.others.guard ?? S.others.cook,
    d = h.face;
  if (t.kind === "act") {
    yield* acts(S, word);
    return;
  }
  if (t.kind === "guest") {
    S.cue("step");
    if (what === "BEAST") {
      const b = add(S, en("BEAST"), 420, h.y, { flip: true });
      yield* to(b, { x: h.x + 60 }, 1, even);
      mood(h, "wow", "up");
      S.shake = 6;
      S.cue("roar");
      yield* wait(0.8);
      S.say(t.say);
      mood(h, "happy", "stand");
      yield* wait(1.4);
      b.flip = false;
      yield* to(b, { x: 430 }, 1, even);
      return;
    }
    yield* guest(S, t.who!, Math.min(310, h.x + 58));
    const g = S.others.guest!;
    if (what === "OPERA") {
      mood(g, "sing", "up");
      S.cue("opera");
      S.say(t.say);
      mood(h, "dizzy", "up");
      S.shake = 5;
      yield* wait(0.7);
      yield* wakes(S, guard, 1.7);
    } else if (what === "SUMO") {
      S.shake = 10;
      S.cue("thud");
      mood(h, "wow", "hop");
      S.say(t.say);
      yield* wait(1.4);
    } else if (what === "TEAM") {
      mood(g, "happy", "up");
      mood(h, "happy", "up");
      S.cue("yay");
      S.say(t.say);
      yield* wait(1.4);
    } else {
      mood(g, what === "BRIDE" ? "love" : "happy", what === "BRIDE" ? "up" : "stand");
      mood(h, what === "BRIDE" ? "wow" : "fine", what === "BRIDE" ? "shrug" : "stand");
      S.say(t.say);
      S.cue("talk");
      yield* wait(1.9);
    }
    yield* leave(S);
    return;
  }
  yield* take(S, word);
  switch (t.kind) {
    case "food": {
      S.say(t.say);
      for (let i = 0; i < 3; i++) {
        S.cue("bite", h.x + d * 14, h.y - 52);
        mood(h, i % 2 ? "happy" : "wow");
        yield* wait(0.32);
      }
      h.hold = undefined;
      mood(h, "happy", "stand");
      yield* wait(0.9);
      return;
    }
    case "beast": {
      const p = let_go(S, { flip: d < 0 }),
        air = ["WASP", "BAT", "GNAT", "BIRD", "OWL", "CROW"].includes(what);
      yield* arc(p, h.x + d * 44, air ? h.y - 78 : h.y, 14, 0.35);
      S.cue("beast");
      S.say(t.say);
      mood(h, ["PUMA", "ADDER", "SHARK", "WASP", "BEAR"].includes(what) ? "wow" : "fine", "stand");
      if (what === "WASP") {
        /* it goes for him first */
        mood(h, "wow", "up");
        for (let i = 0; i < 4; i++) yield* to(p, { x: h.x + (i % 2 ? 26 : -26), y: h.y - 70 - i * 5 }, 0.24);
        S.cue("ouch", h.x, h.y - 60);
        mood(h, "dizzy", "hop");
        yield* wait(0.5);
      } else yield* wait(0.8);
      if (S.v.edge && !air && d > 0) {
        /* no floor there */
        yield* to(p, { x: S.v.edge + 8 }, 0.4, even);
        yield* arc(p, S.v.edge + 60, 400, 30, 0.8, 3);
        S.cue("far");
        gone(S, p, false);
        yield* wait(0.5);
        return;
      }
      const end = d > 0 ? 410 : -50;
      yield* to(p, { x: end, y: air ? h.y - 180 : h.y }, Math.abs(end - p.x) / (what === "SNAIL" ? 90 : 170), even);
      gone(S, p, false);
      return;
    }
    case "drop": {
      const p = let_go(S);
      mood(h, "wow", "carry");
      yield* to(p, { y: h.y - 14, x: h.x + d * 9 }, 0.28, drop);
      S.shake = what === "TON" || what === "ANCHOR" ? 14 : 8;
      S.cue("thud", p.x, h.y);
      S.say(t.say);
      mood(h, "dizzy", "hop");
      yield* wait(1.5);
      yield* wakes(S, guard, 1);
      gone(S, p);
      return;
    }
    case "noise": {
      S.cue(what === "HORN" ? "horn" : what === "BELL" ? "bell" : "clank", h.x, h.y - 40);
      S.shake = 5;
      S.say(t.say);
      mood(h, "wow", "carry");
      yield* wait(0.8);
      if (guard?.mood === "asleep") yield* wakes(S, guard);
      return;
    }
    case "wear": {
      h.hold = undefined;
      h.wear = word;
      /* one thing on his head at a time */
      const look = h.look;
      if (look === "hatted" && !["BEARD", "SHAWL", "MASK", "BEAK", "TIE", "APRON"].includes(what)) h.look = "hero";
      mood(h, "happy", "stand");
      S.cue("pop", h.x, h.y - 70);
      S.say(t.say);
      yield* wait(0.8);
      h.face = -d;
      yield* wait(0.6);
      h.face = d;
      yield* wait(0.7);
      h.wear = undefined;
      h.look = look;
      return;
    }
    case "big": {
      h.hold = undefined;
      const p = add(S, word, Math.max(50, Math.min(300, h.x + d * 66)), -30, { back: true });
      mood(h, "wow", "up");
      if (S.v.edge && p.x > S.v.edge - 20) {
        S.say(t.say);
        yield* to(p, { y: 430 }, 0.9, drop);
        S.cue("far");
        mood(h, "sad", "shrug");
        yield* wait(1.2);
        gone(S, p, false);
        return;
      }
      yield* to(p, { y: h.y }, 0.55, bounce);
      S.shake = 8;
      S.cue("thud", p.x, h.y);
      mood(h, "fine", "stand");
      S.say(t.say);
      if (what === "CAR") S.cue("horn");
      yield* wait(1.9);
      gone(S, p);
      return;
    }
    default:
      mood(h, "fine", "carry");
      S.say(t.say);
      yield* wait(1.7);
      mood(h, "fine", "shrug");
      if (h.hold) gone(S, let_go(S));
      h.pose = "shrug";
      yield* wait(0.5);
  }
}
/** Things he does himself. */
function* acts(S: Stage, word: string): Script {
  const h = S.hero,
    d = h.face,
    look = h.look,
    say = () => S.say(THINGS[word].say),
    what = film(word),
    guard = S.others.guard ?? S.others.cook;
  switch (what) {
    case "SPA": {
      const p = add(S, en("SPA"), h.x, h.y - 14);
      p.s = 1.3;
      mood(h, "happy", "sit");
      S.cue("splash", h.x, h.y - 20);
      say();
      yield* wait(2);
      gone(S, p);
      return;
    }
    case "NOSE":
      yield* take(S, en("NOSE"), 0.4);
      h.hold = undefined;
      h.nose = 7;
      S.cue("honk");
      say();
      mood(h, "happy", "stand");
      yield* wait(1.8);
      h.nose = 0;
      return;
    case "RING":
      yield* take(S, en("RING"), 0.4);
      mood(h, "love", "kneel");
      say();
      yield* wait(1.8);
      return;
    case "GAME":
      yield* take(S, en("GAME"), 0.3);
      say();
      for (let i = 0; i < 6; i++) {
        S.cue("beep");
        yield* wait(0.25);
      }
      mood(h, "happy", "up");
      h.hold = undefined;
      yield* wait(0.7);
      return;
    case "PILLOW":
    case "NAP":
      if (what === "PILLOW") yield* take(S, en("PILLOW"), 0.5);
      h.hold = undefined;
      mood(h, "asleep", "sleep");
      say();
      S.cue("snore", h.x, h.y - 50);
      yield* wait(1.9);
      mood(h, "wow", "up");
      yield* wait(0.4);
      return;
    case "SEAT":
    case "SIT": {
      const p = what === "SEAT" ? add(S, en("SEAT"), h.x - d * 4, h.y - 22, { back: true, flip: d < 0 }) : null;
      mood(h, "sly", "sit");
      say();
      yield* wait(1.7);
      if (p) gone(S, p);
      return;
    }
    case "BED": {
      const p = add(S, en("BED"), h.x, h.y - 14, { back: true });
      S.cue("thud");
      yield* wait(0.4);
      mood(h, "asleep", "flat");
      const y = h.y;
      h.y -= 20;
      say();
      S.cue("snore", h.x, h.y - 40);
      yield* wait(1.9);
      h.y = y;
      gone(S, p);
      return;
    }
    case "LICE":
      say();
      S.cue("itch");
      for (let i = 0; i < 8; i++) {
        mood(h, i % 2 ? "dizzy" : "wow", i % 2 ? "up" : "hop");
        yield* wait(0.22);
      }
      return;
    case "CAPE": {
      yield* take(S, en("CAPE"), 0.4);
      h.hold = undefined;
      h.wear = en("CAPE");
      say();
      mood(h, "happy", "up");
      yield* wait(1);
      const x = h.x;
      yield* arc(h, x + d * 50, h.y, 46, 0.5);
      S.cue("thud", h.x, h.y);
      S.shake = 6;
      mood(h, "dizzy", "flat");
      yield* wait(1);
      h.wear = undefined;
      yield* walk(h, x, 100);
      return;
    }
    case "TAR": {
      const p = add(S, en("TAR"), h.x, h.y - 2, { back: true });
      say();
      for (let i = 0; i < 6; i++) {
        S.cue("squish", h.x, h.y);
        mood(h, "angry", i % 2 ? "reach" : "climb");
        yield* wait(0.28);
      }
      gone(S, p);
      return;
    }
    case "INK":
      yield* take(S, en("INK"), 0.4);
      h.hold = undefined;
      S.cue("splash", h.x, h.y - 50);
      h.tint = "#5a6ae0";
      mood(h, "sad", "shrug");
      say();
      yield* wait(1.8);
      return;
    case "RAIN":
      S.v.rain = 1;
      S.cue("rain");
      mood(h, "sad", "shrug");
      say();
      yield* wait(2);
      S.v.rain = 0;
      return;
    case "SEA":
    case "OCEAN":
      S.cue("splash", h.x, h.y);
      say();
      mood(h, "wow", "up");
      yield* to(S.v, { flood: 1 }, 0.7);
      yield* wait(1);
      yield* to(S.v, { flood: 0 }, 0.7);
      S.cue("puff", h.x, h.y - 10);
      return;
    case "YES":
    case "NOD":
      mood(h, "happy", "stand");
      say();
      for (let i = 0; i < 3; i++) {
        yield* to(h, { rot: 0.16 * d }, 0.16);
        yield* to(h, { rot: 0 }, 0.16);
      }
      yield* wait(0.5);
      return;
    case "SWAP":
      say();
      S.cue("pop", h.x, h.y - 40);
      h.rot = Math.PI;
      mood(h, "wow", "up");
      yield* wait(1.6);
      h.rot = 0;
      return;
    case "SING":
      say();
      S.cue("sing", h.x, h.y - 60);
      mood(h, "sing", "up");
      yield* wait(1.4);
      if (guard?.mood === "asleep") yield* wakes(S, guard);
      return;
    case "SPIN":
      say();
      S.cue("whoosh");
      for (let i = 0; i < 9; i++) {
        h.face = -h.face;
        mood(h, "wow", "up");
        yield* wait(0.1);
      }
      h.face = d;
      mood(h, "dizzy", "shrug");
      yield* wait(1);
      return;
    case "SIP":
    case "EAT":
      mood(h, "sad", "reach");
      say();
      S.cue("bite", h.x, h.y - 50);
      yield* wait(1.6);
      return;
    case "AGE":
      h.look = "father";
      mood(h, "sad", "stand");
      S.cue("pop", h.x, h.y - 40);
      say();
      yield* wait(1.8);
      h.look = look;
      S.cue("pop", h.x, h.y - 40);
      return;
    case "TAN":
    case "RED":
      h.tint = what === "TAN" ? "#c98d52" : "#ff5c49";
      mood(h, what === "TAN" ? "happy" : "angry", "stand");
      say();
      yield* wait(1.8);
      return;
    case "LEAP":
      say();
      S.cue("hop");
      mood(h, "happy", "up");
      yield* arc(h, h.x, h.y, 42, 0.6);
      S.cue("land", h.x, h.y);
      yield* wait(0.7);
      return;
    case "RIDE":
      say();
      mood(h, "happy", "sit");
      for (let i = 0; i < 4; i++) {
        S.cue("hop");
        yield* arc(h, h.x, h.y, 12, 0.3);
      }
      return;
    case "DIG":
      say();
      for (let i = 0; i < 5; i++) {
        mood(h, "angry", i % 2 ? "kneel" : "reach");
        S.cue("dig", h.x + d * 18, h.y);
        yield* wait(0.25);
      }
      mood(h, "sad", "shrug");
      yield* wait(0.8);
      return;
    case "READ":
    case "KNIT":
      mood(h, "fine", what === "READ" ? "sit" : "carry");
      h.hold = what === "READ" ? en("NOTE") : undefined;
      say();
      for (let i = 0; i < 4 && what === "KNIT"; i++) {
        S.cue("tick");
        yield* wait(0.2);
      }
      yield* wait(1.7);
      return;
    case "BIG":
      say();
      S.cue("grow");
      yield* to(h, { size: 1.8 }, 0.5);
      mood(h, "happy", "up");
      yield* wait(0.9);
      S.cue("shrink");
      yield* to(h, { size: 1 }, 0.4);
      return;
    case "TEAR":
      mood(h, "sad", "stand");
      say();
      S.cue("drip", h.x + d * 10, h.y - 50);
      yield* wait(1.7);
      return;
    case "STINK":
      say();
      S.cue("stink", h.x, h.y - 20);
      mood(h, "sly", "shrug");
      yield* wait(1);
      if (guard) mood(guard, "dizzy");
      yield* wait(1);
      return;
    case "FAT":
      say();
      S.cue("grow");
      h.look = "sumo";
      mood(h, "wow", "shrug");
      yield* wait(1.6);
      h.look = look;
      S.cue("shrink");
      return;
    case "SILENT": {
      const { x } = h;
      mood(h, "sly");
      say();
      yield* walk(h, x + d * 34, 62, "sneak");
      yield* walk(h, x, 62, "sneak");
      h.face = d;
      return;
    }
    case "LISTEN":
      mood(h, "wow", "stand");
      say();
      yield* to(h, { rot: 0.24 * d }, 0.3);
      S.cue("tick");
      yield* wait(1);
      S.cue("drip", h.x + d * 60, h.y - 60);
      yield* wait(0.8);
      yield* to(h, { rot: 0 }, 0.2);
      return;
    case "DANCE":
      mood(h, "happy", "hop");
      say();
      S.cue("yay");
      for (let i = 0; i < 6; i++) {
        h.face = i % 2 ? d : -d;
        h.pose = i % 2 ? "up" : "hop";
        yield* wait(0.3);
      }
      h.face = d;
      return;
    case "ACTION":
      say();
      S.cue("clank", h.x, h.y - 60);
      for (const [p, m] of [
        ["fall", "sing"],
        ["kneel", "love"],
        ["up", "angry"],
      ] as [Pose, Mood][]) {
        mood(h, m, p);
        yield* wait(0.5);
      }
      mood(h, "happy", "shrug");
      yield* wait(0.5);
      return;
    case "ROW":
      mood(h, "fine", "row");
      say();
      S.cue("row");
      yield* wait(1.9);
      return;
    case "LOVE":
      mood(h, "love", "stand");
      say();
      S.cue("love", h.x, h.y - 80);
      yield* wait(2);
      return;
    case "HONEST":
      mood(h, "sad", "kneel");
      say();
      yield* wait(2);
      return;
    case "GRIN":
    default:
      mood(h, "happy", "stand");
      say();
      S.cue("pop", h.x, h.y - 60);
      yield* wait(1.5);
  }
}
export { fits };
