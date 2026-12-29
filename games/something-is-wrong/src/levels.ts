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
const L = (id: string, name: string, rooms: string, wrongs: string, more: Partial<Level> = {}): Level => ({
  id,
  name,
  rooms: rooms.split(" "),
  wrongs: wrongs ? wrongs.split(" ") : [],
  ...more,
});
export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  {
    title: "One thing is wrong",
    blurb: "Look at the room. One thing in it can't be. Tap it.",
    levels: [
      L("a1", "Dinner is ready", "dining", "hanging.lean", { text: "One thing in this room can't be. Tap it." }),
      L("a2", "The quiet study", "study", "aquarium.bird", { text: "There is no clock. Look as long as you like." }),
      L("a3", "Brush your teeth", "bathroom", "washer.none"),
      L("a4", "Tea for one", "kitchen", "tap.side"),
      L("a5", "A good book", "living", "person.flip"),
      L("a6", "Somebody came home", "hall", "dresser.gone"),
      L("a7", "Under glass", "garden", "person.wave"),
      L("a8", "Sleep well", "bedroom", "bed.feet"),
      L("a9", "Three pounds of flour", "kitchen", "scales.up"),
      L("a10", "Warm light", "living", "lamp.plug"),
      L("a11", "Saturday bath", "bathroom", "slippers.same"),
      L("a12", "A thin moon", "living", "window.star"),
    ],
  },
  {
    title: "Three things are wrong",
    blurb: "The same rooms on another evening. Now it is three at a time.",
    levels: [
      L("b1", "Two windows", "dining", "windows candles.lean table.leg", {
        text: "Now three things are wrong. Find them all.",
      }),
      L("b2", "Breakfast", "kitchen", "cup.down shelf.up calendar.day"),
      L("b3", "The spare bed", "bedroom", "sea.tilt clocks hook.up"),
      L("b4", "The bird is silent", "study", "cage.fish person.hands lamp.plug"),
      L("b5", "Wet shoes", "hall", "prints.wall dresser.lit pendulum.up"),
      L("b6", "The visitor", "garden", "ghost.on person.wool cage.cut"),
      L("b7", "Fog on the mirror", "bathroom", "washer.arm shelf.tilt window.blow"),
      L("b8", "The family", "living", "family.hand cat.shadow teapot.spouts"),
    ],
  },
  {
    title: "The house",
    blurb: "Several rooms, one house. They have to agree with each other: one time, one sky, one cat of each colour.",
    levels: [
      L("c1", "What time is it?", "living hall", "clocks hook.up", {
        text: "Two rooms of one house. Go from one to the other and compare.",
      }),
      L("c2", "What day is it?", "kitchen bedroom", "dates cup.down"),
      L("c3", "Two cats", "living study", "cats aquarium.tilt person.wool"),
      L("c4", "Good morning, good night", "bathroom bedroom", "windows washer.arm bed.feet"),
      L("c5", "Who is that?", "living garden", "people cat.tails sea.wind"),
      L("c6", "Late guests", "hall living kitchen", "clocks cats door.handle"),
      L("c7", "Rain on one side", "dining garden study", "windows cage.cut chair.leg cat.shadow"),
      L("c8", "Everybody is asleep", "bedroom hall bathroom kitchen", "clocks people dresser.swap slippers.same"),
    ],
  },
  {
    title: "Perhaps nothing",
    blurb: "Nobody tells you how many. It may be none at all. You have to dare to say so.",
    levels: [
      L("d1", "A normal evening", "living", "", {
        open: true,
        text: "How many things are wrong here? Perhaps none. Press the button when you are sure.",
      }),
      L("d2", "Cold tiles", "kitchen", "shade", { open: true }),
      L("d3", "The clock ticks", "hall", "dresser.swap door.handle", { open: true }),
      L("d4", "Nobody at the table", "dining", "", { open: true }),
      L("d5", "The old study", "study", "sea.wind cat.tails", { open: true }),
      L("d6", "Steps upstairs", "bedroom bathroom", "slippers.same", { open: true }),
      L("d7", "Winter in the glass house", "garden living", "people window.star cats", { open: true }),
      L("d8", "Good night", "living kitchen bedroom hall", "", { open: true }),
    ],
  },
];
const T = (
  id: string,
  name: string,
  rooms: string,
  span: later.Span,
  wrongs: string,
  more: Partial<Level> = {},
  times = 2,
) => L(id, name, rooms, wrongs, { time: { span, times }, ...more });
chapters.push(
  {
    title: "Some time later",
    blurb: "The same place twice. Much has changed, and most of that is fine. What can't have happened?",
    levels: [
      T("e1", "After the party", "party", "hour", "jug.back", {
        text: "The same room, an hour later. A lot has changed. One thing can't have.",
      }),
      T("e2", "The first warm day", "yard", "hour", "nest.back"),
      T("e3", "Wait a minute", "party", "minute", "candles.fast", {
        text: "Only one minute has gone by. What was too fast?",
      }),
      T("e4", "By the sea", "beach", "hour", "ice.must", {
        text: "It can also be wrong that something has not changed.",
      }),
      T("e5", "Ten years", "decade", "years", "kid.young snowman.same", {
        text: "Ten years later. Two things are wrong.",
      }),
      T(
        "e6",
        "A long evening",
        "evening",
        "hour",
        "apple.back person.beard sea.sail",
        {
          text: "Three pictures, an hour apart. Three things are wrong.",
        },
        3,
      ),
    ],
  },
  {
    title: "Which came first?",
    blurb: "Nobody says any more which picture is the older one. The things in it know, but one of them is wrong.",
    levels: [
      T("f1", "No date on it", "party", "", "candles.back", {
        text: "Which picture came first? The things in it tell you. One doesn't fit.",
      }),
      T("f2", "Sun and sea", "beach", "", "sunny.back"),
      T("f3", "The next morning", "party evening", "night", "cake.back letter.back sea.sail", {
        text: "Two rooms, at night and in the morning. Three things are wrong.",
      }),
      T("f4", "Sixty seconds", "yard", "minute", "snail.far", {
        open: true,
        text: "One minute later. How many things are wrong? Perhaps none.",
      }),
      T("f5", "An hour to read", "evening", "hour", "", { open: true }),
      T(
        "f6",
        "Three pictures",
        "yard",
        "",
        "tree.back",
        {
          text: "Three pictures, all mixed up. Put them in order. One thing doesn't fit.",
        },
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
