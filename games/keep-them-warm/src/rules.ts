// One night in a cold house. Everything you do takes an hour, and then the weather does its part.
// Nothing is left to chance: the weather of every hour is known from the start.

/** Things on the shelf. "tea" is the pot when it is full of melted snow. */
export type Item = "plank" | "log" | "chair" | "table" | "blanket" | "pot" | "tea" | "match";
/** Places in a room where something can be put. */
export type Spot = "left" | "right" | "roof" | "stove" | "hatch" | "axe" | "people";
/** What is in a wall: nothing, a broken window, a door, a door that stands open. */
export type Wall = "." | "w" | "d" | "o";
/** Calm, wind from the left or right, a storm from the left or right, snow, bitter frost. */
export type Sky = "." | "l" | "r" | "L" | "R" | "s" | "f";
export interface Plan {
  left?: Wall;
  right?: Wall;
  roof?: boolean;
  stove?: boolean;
  axe?: boolean;
  /** Who is here: g grandma, m mum, k the kid. */
  who?: string;
  warm: number;
}
/** A neighbour who comes to a door of the lowest room, at an hour that is known from the start, with one thing. */
export interface Knock {
  hour: number;
  at: "left" | "right";
  who: Neighbour;
  brings: Item;
}
export type Neighbour = "miller" | "baker" | "twins" | "smith" | "aunt" | "postman";
export interface Level {
  id: string;
  name: string;
  /** One room, or two: upstairs first. */
  rooms: Plan[];
  sky: string;
  items: Partial<Record<Item, number>>;
  knocks?: Knock[];
  /** Degrees in the morning for two and for three stars. */
  stars: [number, number];
  tip?: string;
  fresh?: string[];
  /** The game shows what to do when the wind has turned to the other side. */
  turns?: boolean;
}
export interface Cover {
  left?: Item;
  right?: Item;
  roof?: Item;
  hatch?: Item;
}
export interface Room {
  warm: number;
  /** Hours of fire left in the stove. */
  fuel: number;
  lit: boolean;
  open: { left: boolean; right: boolean };
  on: Cover;
  who: string;
  wrapped: boolean;
}
export interface State {
  hour: number;
  rooms: Room[];
  items: Partial<Record<Item, number>>;
  /** Which room got too cold, or -1. */
  frozen: number;
  done: boolean;
}
export type Act =
  | { do: "wait" }
  | { do: "put"; item: Item; room: number; at: Spot }
  | { do: "take"; room: number; at: Spot }
  | { do: "shut"; room: number; at: "left" | "right" }
  | { do: "move"; room: number };
/** Something that changed the temperature or the house during the hour, for the drawing. */
export interface Effect {
  what:
    | "night"
    | "hole"
    | "fire"
    | "tea"
    | "rise"
    | "blown"
    | "torn"
    | "burst"
    | "burnt"
    | "full"
    | "lit"
    | "chop"
    | "came"
    | "went";
  room: number;
  at?: Spot;
  by?: number;
  /** Who came in, or went home again. */
  knock?: Knock;
}

export const FIRE = 3,
  TEA = 3,
  /** How far below zero somebody in a blanket can bear it. */
  BEAR = 3,
  TOP = 12,
  MOST = 6;
export const BURNS: Partial<Record<Item, number>> = { log: 3, plank: 2, chair: 1 };
export const ITEMS: Item[] = ["match", "log", "plank", "chair", "table", "blanket", "pot", "tea"];

export const start = (l: Pick<Level, "rooms" | "items">): State => ({
  hour: 0,
  rooms: l.rooms.map((r) => ({
    warm: r.warm,
    fuel: 0,
    lit: false,
    open: { left: r.left === "w" || r.left === "o", right: r.right === "w" || r.right === "o" },
    on: {},
    who: r.who ?? "",
    wrapped: false,
  })),
  items: { ...l.items },
  frozen: -1,
  done: false,
});
export const copy = (s: State): State => ({
  ...s,
  rooms: s.rooms.map((r) => ({ ...r, open: { ...r.open }, on: { ...r.on } })),
  items: { ...s.items },
});
export const has = (s: State, i: Item) => (s.items[i] ?? 0) > 0;
const give = (s: State, i: Item, n = 1) => {
  const v = (s.items[i] ?? 0) + n;
  if (v) s.items[i] = v;
  else delete s.items[i];
};
const door = (w?: Wall) => w === "d" || w === "o";

/** Can this thing go there now? */
export const fits = (l: Pick<Level, "rooms">, s: State, item: Item, n: number, at: Spot): boolean => {
  const p = l.rooms[n],
    r = s.rooms[n];
  if (!p || !has(s, item)) return false;
  if (at === "stove") {
    if (!p.stove) return false;
    if (item === "match") return !r.lit && r.fuel > 0;
    if (item === "tea") return r.lit;
    const b = BURNS[item];
    return !!b && r.fuel < MOST && (r.lit || has(s, "match"));
  }
  if (at === "axe") return !!p.axe && item === "table";
  if (at === "people") return item === "blanket" && !!r.who && !r.wrapped;
  if (at === "hatch") return s.rooms.length > 1 && n === 1 && !r.on.hatch && (item === "plank" || item === "blanket");
  if (at === "roof") return !!p.roof && !r.on.roof && (item === "plank" || item === "blanket" || item === "pot");
  const w = p[at];
  if (!w || w === "." || r.on[at]) return false;
  if (item === "blanket") return r.open[at];
  if (item === "plank" || item === "table") return true;
  return door(w) && (item === "chair" || item === "log");
};
/** Everything that can be done now. Waiting comes first, so that a good plan has no idle work in it. */
export const choices = (l: Pick<Level, "rooms">, s: State): Act[] => {
  const all: Act[] = [];
  if (s.done) return all;
  all.push({ do: "wait" });
  for (let n = 0; n < s.rooms.length; n++) {
    const r = s.rooms[n];
    for (const at of ["left", "right", "roof", "stove", "hatch", "axe", "people"] as Spot[])
      for (const item of ITEMS) if (fits(l, s, item, n, at)) all.push({ do: "put", item, room: n, at });
    for (const at of ["left", "right", "roof", "hatch"] as const) if (r.on[at]) all.push({ do: "take", room: n, at });
    if (r.wrapped) all.push({ do: "take", room: n, at: "people" });
    for (const at of ["left", "right"] as const)
      if (door(l.rooms[n][at]) && r.open[at] && !r.on[at]) all.push({ do: "shut", room: n, at });
    if (s.rooms.length > 1 && r.who && !s.rooms[1].on.hatch) all.push({ do: "move", room: n });
  }
  return all;
};
/** Only the doing, without the hour. Gives false if it can't be done. */
const apply = (l: Pick<Level, "rooms">, s: State, a: Act, log?: Effect[]): boolean => {
  if (a.do === "wait") return true;
  const r = s.rooms[a.room];
  if (!r) return false;
  if (a.do === "put") {
    if (!fits(l, s, a.item, a.room, a.at)) return false;
    give(s, a.item, -1);
    if (a.at === "stove") {
      if (a.item === "tea") {
        r.warm = Math.min(TOP, r.warm + TEA);
        give(s, "pot");
        log?.push({ what: "tea", room: a.room, at: "stove", by: TEA });
        return true;
      }
      r.fuel += BURNS[a.item] ?? 0;
      if (!r.lit) {
        if (a.item !== "match") give(s, "match", -1);
        r.lit = true;
        log?.push({ what: "lit", room: a.room, at: "stove" });
      }
    } else if (a.at === "axe") {
      give(s, "plank", 2);
      log?.push({ what: "chop", room: a.room, at: "axe" });
    } else if (a.at === "people") r.wrapped = true;
    else r.on[a.at] = a.item;
    return true;
  }
  if (a.do === "take") {
    if (a.at === "people") {
      if (!r.wrapped) return false;
      r.wrapped = false;
      give(s, "blanket");
      return true;
    }
    const at = a.at as keyof Cover,
      i = r.on[at];
    if (!i) return false;
    delete r.on[at];
    give(s, i);
    return true;
  }
  if (a.do === "shut") {
    if (!door(l.rooms[a.room][a.at]) || !r.open[a.at] || r.on[a.at]) return false;
    r.open[a.at] = false;
    return true;
  }
  if (s.rooms.length < 2 || !r.who || s.rooms[1].on.hatch) return false;
  const to = s.rooms[1 - a.room];
  to.who += r.who;
  to.wrapped ||= r.wrapped;
  r.who = "";
  r.wrapped = false;
  return true;
};
/** All a night needs to go on. */
type Night = Pick<Level, "rooms" | "sky" | "knocks">;
/** One hour of weather. Changes the state. */
const pass = (l: Night, s: State, log?: Effect[]) => {
  const sky = (l.sky[s.hour] ?? ".") as Sky,
    from = sky === "l" || sky === "L" ? "left" : sky === "r" || sky === "R" ? "right" : "",
    storm = sky === "L" || sky === "R",
    low = s.rooms.length - 1;
  /* whoever knocks comes in first, and leaves the door open for the weather of this hour */
  for (const k of l.knocks ?? []) {
    if (k.hour !== s.hour) continue;
    const r = s.rooms[low],
      free = !r.on[k.at];
    if (free) {
      r.open[k.at] = true;
      give(s, k.brings);
    }
    log?.push({ what: free ? "came" : "went", room: low, at: k.at, knock: k });
  }
  for (let n = 0; n < s.rooms.length; n++) {
    const r = s.rooms[n],
      p = l.rooms[n],
      night = sky === "f" ? -2 : -1;
    let sum = night,
      wind = false;
    log?.push({ what: "night", room: n, by: night });
    for (const at of ["left", "right"] as const) {
      if (!p[at] || p[at] === ".") continue;
      const hit = at === from;
      if (hit && storm) {
        if (r.on[at] === "blanket") {
          delete r.on[at];
          give(s, "blanket");
          log?.push({ what: "torn", room: n, at });
        }
        if (!r.on[at] && !r.open[at]) {
          r.open[at] = true;
          log?.push({ what: "burst", room: n, at });
        }
      }
      if (!r.open[at] || r.on[at]) continue;
      const by = hit ? (storm ? -3 : -2) : -1;
      sum += by;
      wind ||= hit;
      log?.push({ what: "hole", room: n, at, by });
    }
    if (p.roof) {
      if (sky === "s" && r.on.roof === "blanket") {
        delete r.on.roof;
        give(s, "blanket");
        log?.push({ what: "torn", room: n, at: "roof" });
      }
      if (sky === "s" && r.on.roof === "pot") {
        delete r.on.roof;
        give(s, "tea");
        log?.push({ what: "full", room: n, at: "roof" });
      } else if (!r.on.roof || r.on.roof === "pot") {
        const by = sky === "s" ? -3 : -1;
        sum += by;
        log?.push({ what: "hole", room: n, at: "roof", by });
      }
    }
    if (r.lit && wind) {
      r.lit = false;
      log?.push({ what: "blown", room: n, at: "stove" });
    }
    if (r.lit) {
      sum += FIRE;
      log?.push({ what: "fire", room: n, at: "stove", by: FIRE });
      if (!--r.fuel) {
        r.lit = false;
        log?.push({ what: "burnt", room: n, at: "stove" });
      }
    }
    r.warm = Math.min(TOP, r.warm + sum);
  }
  if (s.rooms.length > 1) {
    const [up, low] = s.rooms;
    if (!low.on.hatch && low.warm > up.warm + 1) {
      low.warm--;
      up.warm++;
      log?.push({ what: "rise", room: 1, at: "hatch", by: 1 });
    }
  }
  s.hour++;
  s.frozen = s.rooms.findIndex((r) => r.who && r.warm <= line(r));
  s.done = s.frozen >= 0 || s.hour >= l.sky.length;
};
/** Where it gets too cold for the people in a room. */
export const line = (r: Room) => (r.wrapped ? -BEAR : 0);
export const step = (l: Night, s: State, a: Act, log?: Effect[]): State | null => {
  if (s.done) return null;
  const q = copy(s);
  if (!apply(l, q, a, log)) return null;
  pass(l, q, log);
  return q;
};
/** The wind blows in on one side, and what would stop it hangs on the other: take that down, then put it up here. */
export const turned = (l: Level, s: State): Act | null => {
  const from = { l: "left", r: "right" }[l.sky[s.hour] ?? "."] as "left" | "right" | undefined;
  if (!from || s.done) return null;
  const [r] = s.rooms,
    other = from === "left" ? "right" : "left";
  if (!r.open[from] || r.on[from]) return null;
  if (r.on[other] === "plank") return { do: "take", room: 0, at: other };
  return fits(l, s, "plank", 0, from) ? { do: "put", item: "plank", room: 0, at: from } : null;
};
/** What was done, before the hour passes. */
export const doing = (l: Pick<Level, "rooms">, s: State, a: Act): State => {
  const q = copy(s);
  apply(l, q, a);
  return q;
};
/** What the coming hour does to every place if nothing is done. */
export const ahead = (l: Night, s: State): Effect[] => {
  const log: Effect[] = [];
  if (!s.done) pass(l, copy(s), log);
  return log;
};
/** How warm the coldest of them has it. */
export const coldest = (s: State) => Math.min(...s.rooms.filter((r) => r.who).map((r) => r.warm));
export const won = (s: State) => s.done && s.frozen < 0;

/** Everything but the temperatures. */
export const shape = (s: State) => {
  let k = "";
  for (const r of s.rooms)
    k += `${r.fuel}${r.lit ? "!" : ""}${r.open.left ? 1 : 0}${r.open.right ? 1 : 0}${r.on.left ?? ""},${r.on.right ?? ""},${r.on.roof ?? ""},${r.on.hatch ?? ""}${r.wrapped ? "w" : ""}${r.who.length};`;
  for (const i of ITEMS) k += s.items[i] ?? 0;
  return k;
};
interface Node {
  s: State;
  a: Act | null;
  from: Node | null;
}
/** The best end from here: hour by hour, always keeping the warmest house of every kind. */
export const search = (l: Night, from: State, most = 400000) => {
  let now: Node[] = [{ s: from, a: null, from: null }],
    next = new Map<string, Node[]>(),
    i = 0,
    seen = 0,
    best: Node | null = null;
  const better = (a: State, b: State) => a.rooms.every((r, n) => r.warm >= b.rooms[n].warm);
  return {
    get seen() {
      return seen;
    },
    /** Looks at n houses. "more" until it knows. */
    run(n: number): Act[] | null | "more" {
      while (n--) {
        if (i >= now.length) {
          now = [...next.values()].flat();
          next = new Map();
          i = 0;
          if (!now.length) {
            if (!best) return null;
            const way: Act[] = [];
            for (let q: Node | null = best; q?.a; q = q.from) way.unshift(q.a);
            return way;
          }
        }
        const node = now[i++];
        if (++seen > most) return null;
        for (const a of choices(l, node.s)) {
          const s = step(l, node.s, a);
          if (!s || s.frozen >= 0) continue;
          const to = { s, a, from: node };
          if (s.done) {
            if (!best || coldest(s) > coldest(best.s)) best = to;
            continue;
          }
          const k = shape(s),
            row = next.get(k);
          if (!row) next.set(k, [to]);
          else if (!row.some((q) => better(q.s, s))) {
            const rest = row.filter((q) => !better(s, q.s));
            rest.push(to);
            next.set(k, rest);
          }
        }
      }
      return "more";
    },
  };
};
export const solve = (l: Night, s: State, most?: number) => {
  const q = search(l, s, most);
  let way: Act[] | null | "more" = "more";
  while (way === "more") way = q.run(1000);
  return { way, seen: q.seen };
};
/** The last of these hours from which somebody still gets through the night, as a place in the list. The first one always does. */
export const lastGood = (l: Night, hours: State[]) => {
  let i = hours.length - 1;
  while (i > 0 && !solve(l, hours[i]).way) i--;
  return i;
};
/** What a storm took from the room that got too cold, counted from the hour `to`, and how it got in: through the blanket, through the door, or
    nobody had closed that side. Null if the same moves would have ended badly without the storm, too. `hours` is how it was before every hour,
    `went` what was done then and what came of it. */
export const stormTook = (
  l: Night,
  hours: State[],
  went: { a: Act; log: Effect[] }[],
  to: number,
  s: State,
): { how: "torn" | "burst" | "open"; warm: number; fire: boolean } | null => {
  const cost = { torn: 0, burst: 0, open: 0 },
    how: { left?: keyof typeof cost; right?: keyof typeof cost } = {},
    calm = {
      ...l,
      sky: [...l.sky].map((k, h) => (h >= hours[to].hour && (k === "L" || k === "R") ? "." : k)).join(""),
    };
  let q = hours[to],
    fires = 0,
    blown = false,
    still = 0;
  went.forEach(({ a, log }, i) => {
    /* a door that no storm has opened can't be shut: then that hour is a quiet one */
    if (i >= to && !q.done) {
      const quiet: Effect[] = [],
        burns = (e: Effect) => e.what === "fire" && e.room === s.frozen;
      q = step(calm, q, a, quiet) ?? step(calm, q, { do: "wait" }, ((quiet.length = 0), quiet))!;
      fires += +quiet.some(burns) - +log.some(burns);
      still += quiet.filter((e) => e.what === "hole" && e.room === s.frozen && e.at !== "roof").length;
      blown ||=
        "LR".includes(l.sky[hours[i].hour] ?? ".") && log.some((e) => e.what === "blown" && e.room === s.frozen);
    }
    for (const at of ["left", "right"] as const) {
      const here = log.filter((e) => e.room === s.frozen && e.at === at),
        hole = here.find((e) => e.what === "hole"),
        by = here.find((e) => e.what === "torn") ?? here.find((e) => e.what === "burst");
      if (!hole) delete how[at];
      else {
        how[at] = by ? (by.what as "torn" | "burst") : (how[at] ?? "open");
        /* through a door that a storm has opened, the wind of a quiet hour comes in as well */
        if (i >= to && (hole.by === -3 || how[at] !== "open")) cost[how[at]!] -= hole.by ?? 0;
      }
    }
  });
  const most = (["torn", "burst", "open"] as const).reduce((a, b) => (cost[b] > cost[a] ? b : a));
  if (!cost[most] || q.frozen >= 0) return null;
  /* a stove that the storm blew out is missing as well, but no more than they would have had in the quiet night */
  const all = Math.min(cost[most] + fires * FIRE, q.rooms[s.frozen].warm - s.rooms[s.frozen].warm + still),
    fire = blown && all > cost[most];
  return { how: most, warm: fire ? all : cost[most], fire };
};
/** How it ends after these moves, or null if one of them can't be done. */
export const after = (l: Night, s: State, way: Act[]) => {
  let q: State | null = s;
  for (const a of way) if (q) q = step(l, q, a);
  return q;
};
