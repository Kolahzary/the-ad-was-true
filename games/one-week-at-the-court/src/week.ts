// How a week goes: what is true in it, who trusts whom, and what every choice does. The words are in story.ts.
// The week across the river goes the same way: what is true there is in abroad.ts, its words are in river.ts. No page needed.
import type { Abroad } from "./abroad.ts";
export type Colour = "red" | "blue" | "green" | "yellow";
export type Battle = "bridge" | "hill" | "puddle";
export type Door = "kitchen" | "roses" | "chapel";
export type Toast = "dog" | "cook" | "father";
export type Room =
  "gallery" | "laundry" | "kitchen" | "garden" | "stables" | "nursery" | "coach" | "lamps" | "bakery" | "study";
/** The four across the river who know everything, and one of them lies. */
export type Servant = "olga" | "silas" | "wick" | "dot";
export type Who =
  | "queen"
  | "general"
  | "duke"
  | "marta"
  | "tilda"
  | "jory"
  | "fennel"
  | "pim"
  | "dog"
  | "linus"
  | "hedwig"
  | "pike"
  | Servant
  | "you"
  | "";
export type Mood = "calm" | "glad" | "laugh" | "cross" | "rage" | "shock" | "sly" | "sad" | "tired";
export type Place =
  | Room
  | "throne"
  | "salon"
  | "council"
  | "hall"
  | "corridor"
  | "dungeon"
  | "border"
  | "pier"
  | "little"
  | "school"
  | "reeds";
export type NearEnd = "scullery" | "goats" | "dungeon" | "duke" | "spoons" | "captain" | "reader" | "inn" | "seat";
export type FarEnd = "crow" | "lines" | "barrel" | "toll" | "tuesday" | "teacher" | "frogs" | "stay" | "bridge";
export type EndId = NearEnd | FarEnd;
export const COLOURS: Colour[] = ["red", "blue", "green", "yellow"];
/** What is true this week. It is drawn anew every time, so nobody can know it from the week before. */
export interface Facts {
  loves: Colour;
  hates: Colour;
  /** The General's regiment: his sash has this colour. */
  sash: Colour;
  bow: "nod" | "floor";
  ear: "plain" | "sweet";
  proud: Battle;
  lost: Battle;
  cup: "empty" | "no";
  /** Who is behind the letter: the Queen, to test you, or the Duke. */
  letter: "test" | "real";
  /** Whether somebody listens behind the curtain on Wednesday. */
  spy: boolean;
  thief: "magpie" | "valet" | "general";
  /** Whether somebody follows you on Saturday. */
  watched: boolean;
  door: Door;
  toast: Toast;
}
export interface Line {
  who: Who;
  t: string;
  mood?: Mood;
  /** Something to look at, large. */
  show?: string;
}
/** What a choice does to those who count. */
export interface Effect {
  q?: number;
  g?: number;
  d?: number;
  flag?: string;
  end?: EndId;
}
export interface Option extends Effect {
  id: string;
  text: string;
  coat?: Colour;
  says: Line[];
}
export interface State {
  f: Facts;
  /** What is true across the river, if the week is spent there. Then q is the King, g his aunt and d the Baron. */
  a?: Abroad;
  /** The beat that is on now, from 0. */
  at: number;
  q: number;
  g: number;
  d: number;
  flags: string[];
  /** Rooms that were visited, as "day.room". */
  seen: string[];
  /** What was chosen, and what it was worth next to the best there was. */
  log: { id: string; pick: string; lost: number }[];
  coat: Colour | "";
  end: EndId | "";
}
export interface Rooms {
  kind: "rooms";
  day: number;
  id: string;
  visits: number;
  lines: Line[];
  rooms: Room[];
  when?: (s: State) => boolean;
}
export interface Scene {
  kind: "scene";
  day: number;
  id: string;
  place: Place;
  when?: (s: State) => boolean;
  lines: (s: State) => Line[];
}
export interface Choice {
  kind: "choice";
  day: number;
  id: string;
  place: Place;
  /** Where it goes on after the choice. */
  then?: Place;
  /** The best there could have been, if not everybody gets to see it. */
  top?: number;
  when?: (s: State) => boolean;
  ask: (s: State) => Line[];
  options: (s: State) => Option[];
  /** Where it could have been found out, as "day.room" or the id of an earlier scene. */
  clues: string[];
  /** For the end: what was overlooked. */
  missed: (s: State) => string;
  /** One of the rooms is enough for all that `missed` says. */
  same?: boolean;
}
export type Beat = Rooms | Scene | Choice;

/* ---------- drawing the facts ---------- */
export const dice = (seed: number) => {
  let v = (seed | 0) + 0x6d2b79f5;
  return () => {
    v = (v + 0x6d2b79f5) | 0;
    let t = Math.imul(v ^ (v >>> 15), 1 | v);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const draw = (seed: number): Facts => {
  const r = dice(seed),
    one = <T>(a: T[]): T => a[Math.floor(r() * a.length)],
    mixed = <T>(a: T[]): T[] =>
      a
        .map((v) => [r(), v] as [number, T])
        .sort((x, y) => x[0] - y[0])
        .map((v) => v[1]),
    c = mixed(COLOURS),
    b = mixed<Battle>(["bridge", "hill", "puddle"]);
  return {
    loves: c[0],
    hates: c[1],
    sash: c[2],
    bow: one(["nod", "floor"]),
    ear: one(["plain", "sweet"]),
    proud: b[0],
    lost: b[1],
    cup: one(["empty", "no"]),
    letter: one(["test", "real"]),
    spy: r() < 0.6,
    thief: one(["magpie", "valet", "general"]),
    watched: r() < 0.5,
    door: one(["kitchen", "roses", "chapel"]),
    toast: one(["dog", "cook", "father"]),
  };
};

/* ---------- going through it ---------- */
export const has = (s: State, flag: string) => s.flags.includes(flag);
export const been = (s: State, ...rooms: string[]) => rooms.some((r) => s.seen.includes(r));
export const begin = (f: Facts): State => ({
  f,
  at: 0,
  q: 0,
  g: 0,
  d: 0,
  flags: [],
  seen: [],
  log: [],
  coat: "",
  end: "",
});
/** How low somebody's trust may fall before it is over. */
export const FLOOR = -3;
export const worth = (o: Effect) =>
  o.end === "dungeon"
    ? -9
    : o.end === "duke"
      ? -4
      : (o.q ?? 0) +
        (o.g ?? 0) +
        (o.flag === "foiled" || o.flag === "believed" || o.flag === "pretend" ? 2 : 0) +
        (o.flag === "fooled" || o.flag === "signed" ? 6 : o.flag === "slip" ? 1 : 0) -
        (o.flag === "lie" || o.flag === "mocked" ? 2 : o.flag === "traitor" ? 6 : 0);
const skip = (beats: Beat[], s: State): State => {
  let at = s.at;
  while (at < beats.length) {
    const b = beats[at];
    if (!b.when || b.when(s)) break;
    at++;
  }
  return at === s.at ? s : { ...s, at };
};
/** Goes into a room in the morning. The last visit of the day also moves the day on. */
export const visit = (beats: Beat[], s: State, room: Room): State => {
  const b = beats[s.at];
  if (s.end || b?.kind !== "rooms" || !b.rooms.includes(room) || been(s, `${b.day}.${room}`)) return s;
  const n = { ...s, seen: [...s.seen, `${b.day}.${room}`] };
  return left(beats, n) ? n : skip(beats, { ...n, at: n.at + 1 });
};
/** How many rooms there is still time for this morning. */
export const left = (beats: Beat[], s: State) => {
  const b = beats[s.at];
  return b?.kind === "rooms" ? b.visits - s.seen.filter((r) => r.startsWith(`${b.day}.`)).length : 0;
};
export const goOn = (beats: Beat[], s: State): State =>
  s.end || beats[s.at]?.kind !== "scene" ? s : skip(beats, { ...s, at: s.at + 1 });
export const choose = (beats: Beat[], s: State, id: string): State => {
  const b = beats[s.at];
  if (s.end || b?.kind !== "choice") return s;
  const all = b.options(s),
    o = all.find((o) => o.id === id);
  if (!o) return s;
  const n: State = {
    ...s,
    q: s.q + (o.q ?? 0),
    g: s.g + (o.g ?? 0),
    d: s.d + (o.d ?? 0),
    flags: o.flag ? [...s.flags, o.flag] : s.flags,
    log: [...s.log, { id: b.id, pick: id, lost: (b.top ?? Math.max(...all.map(worth))) - worth(o) }],
    coat: o.coat ?? s.coat,
    end: o.end ?? "",
  };
  if (!n.end && n.q <= FLOOR) n.end = s.a ? "crow" : "scullery";
  if (!n.end && n.g <= FLOOR) n.end = s.a ? "lines" : "goats";
  return n.end ? n : skip(beats, { ...n, at: n.at + 1 });
};
/** What the Queen thinks on Sunday night, and what it brings. Nothing here is luck. */
export const NEEDS = { seatQ: 6, seatG: 4, reader: 5, captain: 4, spoons: 0 };
export const crowned = (s: State) => has(s, "foiled") && s.q >= NEEDS.seatQ && s.g >= NEEDS.seatG;
export const finish = (s: State): EndId =>
  s.end ||
  (s.q >= NEEDS.reader && s.q >= s.g
    ? "reader"
    : s.g >= NEEDS.captain
      ? "captain"
      : s.q >= NEEDS.spoons
        ? "spoons"
        : "scullery");
/** The choice that cost the most, the earlier one if two are equal. */
export const worst = (s: State) =>
  s.log.reduce<State["log"][number] | null>((a, b) => (b.lost > (a?.lost ?? 0) ? b : a), null);

/* ---------- what somebody could know who only has the notebook ---------- */
/** The answers that were worth most, if this is what is true. */
const tops = (b: Choice, s: State, f: Facts) => {
  const o = b.options({ ...s, f }),
    most = Math.max(...o.map(worth));
  return o.filter((q) => worth(q) === most).map((q) => q.id);
};
/** Everything that could be true about one thing, with the rest as it is. */
const others = (f: Facts): Facts[][] => {
  const battles: Battle[] = ["bridge", "hill", "puddle"],
    three = <T>(a: T[]) => a.flatMap((x) => a.filter((y) => y !== x).map((y) => [x, y] as [T, T])),
    each = <K extends keyof Facts>(k: K, v: Facts[K][]) => v.map((q) => ({ ...f, [k]: q }));
  return [
    three(COLOURS).flatMap(([loves, hates]) =>
      COLOURS.filter((c) => c !== loves && c !== hates).map((sash) => ({ ...f, loves, hates, sash })),
    ),
    three(battles).map(([proud, lost]) => ({ ...f, proud, lost })),
    each("bow", ["nod", "floor"]),
    each("ear", ["plain", "sweet"]),
    each("cup", ["empty", "no"]),
    each("letter", ["test", "real"]),
    each("spy", [true, false]),
    each("thief", ["magpie", "valet", "general"]),
    each("watched", [true, false]),
    each("door", ["kitchen", "roses", "chapel"]),
    each("toast", ["dog", "cook", "father"]),
  ];
};
/** The rooms that have a clue for a choice. */
export const clueRooms = (b: Choice) => b.clues.filter((c) => /^\d/.test(c));
/** Whether the notes from these rooms were enough: one answer is the best in every week in which they would say the same.
    Every choice hangs on one thing that is true, so one is looked at after the other. */
export const enough = (b: Choice, s: State, seen: string[], note: (room: string, f: Facts, s: State) => string) => {
  const mine = clueRooms(b).filter((c) => seen.includes(c));
  return (
    mine.length > 0 &&
    others(s.f).every((all) => {
      const left = all.filter((f) => mine.every((c) => note(c, f, s) === note(c, s.f, s))).map((f) => tops(b, s, f));
      return left[0].some((id) => left.every((t) => t.includes(id)));
    })
  );
};

/* ---------- a week as a row of moves, for saving it and for going back ---------- */
/** One move: a room, what was chosen, or "+" for having listened. Null if that can't be done now. */
export const move = (beats: Beat[], s: State, m: string): State | null => {
  const b = beats[s.at];
  if (!b || s.end) return null;
  const n =
    b.kind === "scene"
      ? m === "+"
        ? goOn(beats, s)
        : s
      : b.kind === "rooms"
        ? visit(beats, s, m as Room)
        : choose(beats, s, m);
  return n === s ? null : n;
};
/** Plays the moves again, all or up to a day. Null if they don't fit, because the story has changed since. */
export const again = (
  beats: Beat[],
  seed: number,
  did: string[],
  day = 9,
  first = begin(draw(seed)),
): { s: State; did: string[] } | null => {
  let s = first;
  const kept: string[] = [];
  for (const m of did) {
    if (s.at >= beats.length || beats[s.at].day >= day) break;
    const n = move(beats, s, m);
    if (!n) return null;
    s = n;
    kept.push(m);
  }
  return { s, did: kept };
};
