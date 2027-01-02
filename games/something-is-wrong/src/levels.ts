// The rooms of the six chapters, the picture of the day and the long night.
import { PLANS, canBe, hardOf, make, rng, type Picture } from "./rooms.ts";
import * as later from "./later.ts";
import type { Rng } from "./things.ts";

export interface Level {
  id: string;
  name: string;
  rooms: string[];
  /** What is wrong the first time. After three wrong taps it is something else. */
  wrongs: string[];
  /** The number is not told: the player says when that is all. */
  open?: boolean;
  text?: string;
  /** The same place more than once, with some time in between. `rooms` are then the places. */
  time?: { span: later.Span; times: number };
}
/** What a player reads about a level. All of it is translated where it is shown. */
type Said = Partial<Level> & { name: string };
const L = (id: string, rooms: string, wrongs: string, more: Said): Level => ({
  id,
  rooms: rooms.split(" "),
  wrongs: wrongs ? wrongs.split(" ") : [],
  ...more,
});
export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  {
    title: "One thing is wrong",
    blurb: "Look at the room. One thing in it can't be. Tap it.",
    levels: [
      L("a1", "dining", "hanging.lean", { name: "Dinner is ready", text: "One thing in this room can't be. Tap it." }),
      L("a2", "study", "aquarium.bird", {
        name: "The quiet study",
        text: "There is no clock. Look as long as you like.",
      }),
      L("a3", "bathroom", "washer.none", { name: "Brush your teeth" }),
      L("a4", "kitchen", "tap.side", { name: "Tea for one" }),
      L("a5", "living", "person.flip", { name: "A good book" }),
      L("a6", "hall", "dresser.gone", { name: "Somebody came home" }),
      L("a7", "garden", "person.wave", { name: "Under glass" }),
      L("a8", "bedroom", "bed.feet", { name: "Sleep well" }),
      L("a9", "kitchen", "scales.up", { name: "Three pounds of flour" }),
      L("a10", "living", "lamp.plug", { name: "Warm light" }),
      L("a11", "bathroom", "slippers.same", { name: "Saturday bath" }),
      L("a12", "living", "window.star", { name: "A thin moon" }),
    ],
  },
  {
    title: "Three things are wrong",
    blurb: "The same rooms on another evening. Now it is three at a time.",
    levels: [
      L("b1", "dining", "windows candles.lean table.leg", {
        name: "Two windows",
        text: "Now three things are wrong. Find them all.",
      }),
      L("b2", "kitchen", "cup.down shelf.up calendar.day", { name: "Breakfast" }),
      L("b3", "bedroom", "sea.tilt clocks hook.up", { name: "The spare bed" }),
      L("b4", "study", "cage.fish person.hands lamp.plug", { name: "The bird is silent" }),
      L("b5", "hall", "prints.wall dresser.lit pendulum.up", { name: "Wet shoes" }),
      L("b6", "garden", "ghost.on person.wool cage.cut", { name: "The visitor" }),
      L("b7", "bathroom", "washer.arm shelf.tilt window.blow", { name: "Fog on the mirror" }),
      L("b8", "living", "family.hand cat.shadow teapot.spouts", { name: "The family" }),
    ],
  },
  {
    title: "The house",
    blurb: "Several rooms, one house. They have to agree with each other: one time, one sky, one cat of each colour.",
    levels: [
      L("c1", "living hall", "clocks hook.up", {
        name: "What time is it?",
        text: "Two rooms of one house. Go from one to the other and compare.",
      }),
      L("c2", "kitchen bedroom", "dates cup.down", { name: "What day is it?" }),
      L("c3", "living study", "cats aquarium.tilt person.wool", { name: "Two cats" }),
      L("c4", "bathroom bedroom", "windows washer.arm bed.feet", { name: "Good morning, good night" }),
      L("c5", "living garden", "people cat.tails sea.wind", { name: "Who is that?" }),
      L("c6", "hall living kitchen", "clocks cats door.handle", { name: "Late guests" }),
      L("c7", "dining garden study", "windows cage.cut chair.leg cat.shadow", { name: "Rain on one side" }),
      L("c8", "bedroom hall bathroom kitchen", "clocks people dresser.swap slippers.same", {
        name: "Everybody is asleep",
      }),
    ],
  },
  {
    title: "Perhaps nothing",
    blurb: "Nobody tells you how many. It may be none at all. You have to dare to say so.",
    levels: [
      L("d1", "living", "", {
        name: "A normal evening",
        open: true,
        text: "How many things are wrong here? Perhaps none. Press the button when you are sure.",
      }),
      L("d2", "kitchen", "shade", { name: "Cold tiles", open: true }),
      L("d3", "hall", "dresser.swap door.handle", { name: "The clock ticks", open: true }),
      L("d4", "dining", "", { name: "Nobody at the table", open: true }),
      L("d5", "study", "sea.wind cat.tails", { name: "The old study", open: true }),
      L("d6", "bedroom bathroom", "slippers.same", { name: "Steps upstairs", open: true }),
      L("d7", "garden living", "people window.star cats", { name: "Winter in the glass house", open: true }),
      L("d8", "living kitchen bedroom hall", "", { name: "Good night", open: true }),
    ],
  },
];
const T = (id: string, rooms: string, span: later.Span, wrongs: string, more: Said, times = 2) =>
  L(id, rooms, wrongs, { time: { span, times }, ...more });
chapters.push(
  {
    title: "Some time later",
    blurb: "The same place twice. Much has changed, and most of that is fine. What can't have happened?",
    levels: [
      T("e1", "party", "hour", "jug.back", {
        name: "After the party",
        text: "The same room, an hour later. A lot has changed. One thing can't have.",
      }),
      T("e2", "yard", "hour", "nest.back", { name: "The first warm day" }),
      T("e3", "party", "minute", "candles.fast", {
        name: "Wait a minute",
        text: "Only one minute has gone by. What was too fast?",
      }),
      T("e4", "beach", "hour", "ice.must", {
        name: "By the sea",
        text: "It can also be wrong that something has not changed.",
      }),
      T("e5", "decade", "years", "kid.young snowman.same", {
        name: "Ten years",
        text: "Ten years later. Two things are wrong.",
      }),
      T(
        "e6",
        "evening",
        "hour",
        "apple.back person.beard sea.sail",
        { name: "A long evening", text: "Three pictures, an hour apart. Three things are wrong." },
        3,
      ),
    ],
  },
  {
    title: "Which came first?",
    blurb: "Nobody says any more which picture is the older one. The things in it know, but one of them is wrong.",
    levels: [
      T("f1", "party", "", "candles.back", {
        name: "No date on it",
        text: "Which picture came first? The things in it tell you. One doesn't fit.",
      }),
      T("f2", "beach", "", "sunny.back", { name: "Sun and sea" }),
      T("f3", "party evening", "night", "cake.back letter.back sea.sail", {
        name: "The next morning",
        text: "Two rooms, at night and in the morning. Three things are wrong.",
      }),
      T("f4", "yard", "minute", "snail.far", {
        name: "Sixty seconds",
        open: true,
        text: "One minute later. How many things are wrong? Perhaps none.",
      }),
      T("f5", "evening", "hour", "", { name: "An hour to read", open: true }),
      T(
        "f6",
        "yard",
        "",
        "tree.back",
        { name: "Three pictures", text: "Three pictures, all mixed up. Put them in order. One thing doesn't fit." },
        3,
      ),
    ],
  },
);
export const levels = chapters.flatMap((c) => c.levels);
const cache = new Map<string, Picture>();
/** Some mistakes for these rooms, of the hardness that is asked for. */
const some = (rooms: string[], n: number, low: number, high: number, seed: number, not: string[] = []): Picture => {
  const r = rng(seed);
  for (let t = 0; ; t++) {
    /* if nothing of this hardness fits, anything will do */
    const all = canBe(rooms).filter((id) => {
        const h = hardOf(id);
        return !not.includes(id) && (t > 60 || (h >= low && h <= high));
      }),
      own: string[] = [];
    while (own.length < n && all.length) own.push(all.splice(Math.floor(r() * all.length), 1)[0]);
    const p = own.length === n && make(rooms, own, Math.floor(r() * 1e9));
    if (p) return p;
  }
};
/** The same for places that are seen more than once. */
const someLater = (l: Level, n: number, seed: number, not: string[]): Picture => {
  const r = rng(seed),
    spec = { places: l.rooms, ...l.time! };
  for (let t = 0; ; t++) {
    const all = later.canBe(spec).filter((id) => t > 60 || !not.includes(id)),
      own: string[] = [];
    while (own.length < n && all.length) own.push(all.splice(Math.floor(r() * all.length), 1)[0]);
    const p = own.length === n && later.make(spec, own, Math.floor(r() * 1e9));
    if (p) return p;
  }
};
const text = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1000003, 7);
/** The same picture for everybody. `again`: how often the player lost it. */
export const pictureOf = (l: Level, again = 0): Picture => {
  const key = `${l.id}.${again}`;
  let p = cache.get(key) ?? null;
  if (!p && !again)
    for (let s = text(l.id); !p; s++)
      p = l.time ? later.make({ places: l.rooms, ...l.time }, l.wrongs, s) : make(l.rooms, l.wrongs, s);
  if (!p && l.time)
    p = someLater(
      l,
      l.open ? Math.floor(rng(text(key))() * 4) : l.wrongs.length,
      text(key),
      l.wrongs.length === 1 ? pictureOf(l, again - 1).wrong.map((w) => w.id) : [],
    );
  if (!p) {
    const r = rng(text(key)),
      h = l.wrongs.map(hardOf),
      /* a single one: about as hard, and never the same twice in a row */
      one = h.length === 1,
      low = Math.min(...h) - (one && h[0] > 2 ? 1 : 0),
      high = Math.max(...h) + (one && h[0] < 2 ? 1 : 0);
    p = l.open
      ? some(l.rooms, Math.floor(r() * 4), 2, 3, text(key))
      : some(l.rooms, h.length, low, high, text(key), one ? pictureOf(l, again - 1).wrong.map((w) => w.id) : []);
  }
  cache.set(key, p);
  return p;
};
const ROOMS = Object.keys(PLANS);
const mix = (r: Rng, from: string[], n: number) => {
  const all = [...from];
  return Array.from({ length: n }, () => all.splice(Math.floor(r() * all.length), 1)[0]);
};
/** One new picture every day: two rooms and four mistakes. */
export const todayOf = (n: number): { rooms: string[]; pic: Picture } => {
  const r = rng(n * 7 + 3),
    rooms = mix(r, ROOMS, 2);
  return { rooms, pic: some(rooms, 4, 1, 3, n * 13 + 5) };
};
/** The long night: room after room, and nobody says how many. */
export const nightOf = (seed: number, n: number): Picture => {
  const r = rng(seed + n * 101),
    q = r(),
    /* it gets harder, but never more than three */
    many = q < 0.3 ? 0 : q < 0.65 ? 1 : q < 0.9 ? 2 : 3,
    low = n < 3 ? 1 : 1 + (r() < Math.min(0.8, n * 0.08) ? 1 : 0);
  return some(mix(r, ROOMS, n > 5 && r() < 0.5 ? 2 : 1), many, low, n < 4 ? 2 : 3, seed + n * 977);
};
export const wrongTaps = 3;
export const starsFor = (slips: number, hints: number) => Math.max(1, 3 - slips - hints);
