// The rules: one porter, two hands, a house seen from the side. No drawing in here.
// The house is 100 wide. Floor 0 is the cellar, 1 the reception, 2 and up are the rooms. Times are seconds.
export type Item = "sheets" | "towel" | "dirty" | "tea" | "milk" | "mop" | "case";
/** What a guest can want. noise: somebody plays or cries, and the porter has to go there. */
export type Need = "towel" | "tea" | "milk" | "flood" | "noise" | "case";
export type Who = "tourist" | "hurry" | "quiet" | "music" | "family" | "granny" | "star" | "couple";
export type Build = "attic" | "lift" | "shoes" | "trolley" | "chute" | "kettle" | "sofa" | "wool";
export interface Kind {
  name: string;
  /** Seconds until they feel forgotten. */
  wait: number;
  tip: number;
  /** What kind of room they need to sleep well, and in words. */
  wish?: "low" | "high" | "still";
  wishes?: string;
  /** Makes noise that the neighbours hear. */
  loud?: boolean;
}
export const WHO: Record<Who, Kind> = {
  tourist: { name: "The traveller", wait: 46, tip: 4 },
  hurry: { name: "The one in a hurry", wait: 31, tip: 8 },
  quiet: { name: "Mr. Linden", wait: 44, tip: 6, wish: "still", wishes: "wants no noise next door" },
  music: { name: "The trumpet player", wait: 48, tip: 6, loud: true },
  family: { name: "The baby", wait: 42, tip: 6, loud: true },
  granny: { name: "Granny", wait: 50, tip: 5, wish: "low", wishes: "can't climb stairs" },
  star: { name: "The film star", wait: 34, tip: 11, wish: "high", wishes: "wants the view from the top" },
  couple: { name: "The two in love", wait: 48, tip: 5, wish: "still", wishes: "want no noise next door" },
};
export const WEARS: Record<Need, Item | null> = {
  towel: "towel",
  tea: "tea",
  milk: "milk",
  flood: "mop",
  noise: null,
  case: "case",
};
export interface Plan {
  who: Who;
  /** When the bell rings. */
  at: number;
  /** What they will want, and how long after they have moved in. */
  needs: [Need, number][];
  /** Leaves early, and leaves a room that has to be made. Seconds after moving in. */
  leaves?: number;
  /** Comes only when there are rooms in the attic. */
  attic?: boolean;
}
export interface Night {
  id: string;
  name: string;
  text: string;
  /** Rooms that nobody has made yet when the night begins. */
  dirty: number;
  plans: Plan[];
  /** Lights go out at these times. */
  dark?: number[];
  /** What the porter thinks when all are asleep. */
  after: string;
  /** The guest book is open: one sees who comes, and whoever gets a wrong room comes back down. */
  book?: boolean;
  /** These rooms are not made yet, instead of a number of them. */
  unmade?: number[];
  /** Rooms where the painters are, and when they are done. */
  shut?: [room: number, until: number][];
  /** At this time everybody who has a room wants the same, or all pipes on the top floor burst. */
  strike?: { at: number; need: Need; soon: string }[];
  /** The inn across the street takes so many guests, until its lamp goes out. back: then it sends them over again. */
  swan?: { beds: number; until: number; back?: number };
}
export const DT = 1 / 30;
export const STAIRS = 9,
  LIFT = 91,
  DESK = 52;
export const roomX = (n: number) => (n % 2 ? 69 : 36);
export interface Spot {
  id: string;
  floor: number;
  x: number;
}
export interface Room {
  n: number;
  floor: number;
  x: number;
  /** clean: ready. used: the old sheets are still on. bare: no sheets. */
  bed: "clean" | "used" | "bare";
  guest: number;
  /** A burst pipe: how long it has been running. */
  wet: number;
  /** The painters are in here until then. 0: nobody paints. */
  shut: number;
}
export interface Wish {
  need: Need;
  /** Seconds left, and how many there were. */
  left: number;
  all: number;
}
export interface Guest {
  id: number;
  who: Who;
  plan: Plan;
  /** door: on the way in. desk: waits to be checked in. up: goes to the room. in: there. bye: on the way out. gone. */
  is: "door" | "desk" | "up" | "in" | "bye" | "gone";
  floor: number;
  x: number;
  room: number;
  /** Seconds since they moved in. */
  t: number;
  hearts: number;
  /** While they wait at the desk. */
  desk: Wish | null;
  wishes: Wish[];
  /** How many of the plan have come already. */
  next: number;
  asleep: boolean;
  /** The room is not what they need. */
  sad: boolean;
  /** Where they are going. */
  to: { floor: number; x: number };
  vx: number;
  climb: number;
  full: number;
  up: number;
  lift: boolean;
  /** On the way to the Swan, or asleep there. */
  away: boolean;
}
/** Somebody who walks: along the floor, up, and along again. */
export interface Body {
  floor: number;
  x: number;
  vx: number;
  /** Seconds left on the stairs or in the lift, and how many there were. */
  climb: number;
  full: number;
  /** 1 up, -1 down. */
  up: number;
  lift: boolean;
}
export type Event =
  | { is: "bell"; guest: number }
  | { is: "in"; guest: number; room: number; sad: boolean }
  | { is: "wish"; guest: number; need: Need }
  | { is: "take"; item: Item; spot: string }
  | { is: "put"; item: Item; spot: string }
  | { is: "cook"; spot: string }
  | { is: "ready"; spot: string }
  | { is: "serve"; guest: number; need: Need; coins: number }
  | { is: "bed"; room: number }
  | { is: "strip"; room: number }
  | { is: "forgot"; guest: number }
  | { is: "left"; guest: number }
  | { is: "sleep"; guest: number }
  | { is: "early"; guest: number; coins: number }
  | { is: "down"; guest: number; why: string }
  | { is: "strike"; n: number }
  | { is: "open"; room: number }
  | { is: "sent"; guest: number }
  | { is: "lamp" }
  | { is: "dark" }
  | { is: "light" }
  | { is: "full" }
  | { is: "hands" }
  | { is: "over" };
export interface State {
  t: number;
  floors: number;
  builds: Build[];
  porter: Body & { hold: Item[]; busy: number; does: string };
  /** Where the porter is told to go, one after another. */
  plan: string[];
  /** Stands at the spot and has done what there was to do. */
  there: string;
  /** Here one tap after another puts something back, until he holds none of it. */
  puts: string;
  rooms: Room[];
  guests: Guest[];
  /** Pots on the stove: seconds left, or null, and how many cups are ready. */
  pots: Record<"tea" | "milk", { left: number | null; ready: number }>;
  /** How patient everybody is tonight. */
  calm: number;
  dark: boolean;
  darks: number;
  coins: number;
  forgot: number;
  left: number;
  /** Went home happy, or sleeps. */
  served: number;
  /** Nights with the guest book: how many came back down, and how many times it struck. */
  book: boolean;
  back: number;
  struck: number;
  /** What everybody will want in a moment. */
  soon: Need | "";
  /** A guest at the desk whom the porter has greeted: time stands still until there is a room. */
  asks: number;
  /** The Swan: how many beds it still has tonight, until when, and when it sends its guests back. */
  swan: { beds: number; until: number; back?: number } | null;
  /** Who was sent there, also those who are back. */
  sent: number[];
  over: "" | "done" | "lost";
  events: Event[];
}
export const LOST = 3;
export const has = (s: State, b: Build) => s.builds.includes(b);
export const room4 = (s: State) => (has(s, "trolley") ? 3 : 2);
export const spots = (s: State): Spot[] => [
  { id: "sheets", floor: 0, x: 25 },
  { id: "towel", floor: 0, x: 40 },
  { id: "dirty", floor: 0, x: 55 },
  { id: "mop", floor: 0, x: 69 },
  { id: "tea", floor: 1, x: 24 },
  { id: "milk", floor: 1, x: 37 },
  { id: "desk", floor: 1, x: DESK },
  { id: "fuse", floor: 0, x: 82 },
  ...s.rooms.map((r) => ({ id: "room" + r.n, floor: r.floor, x: r.x })),
];
/** The way to the Swan: only for a guest who stands at the desk, the porter never goes there. */
export const STREET: Spot = { id: "swan", floor: 1, x: 83 };
export const spotOf = (s: State, id: string) => (id === "swan" ? STREET : spots(s).find((q) => q.id === id)!);

/** lost: how often this night went wrong before. Every time the guests are a bit more patient. */
export const begin = (n: Night, builds: Build[] = [], lost = 0): State => {
  const attic = builds.includes("attic"),
    rooms: Room[] = Array.from({ length: attic ? 6 : 4 }, (_, i) => ({
      n: i,
      floor: 2 + (i >> 1),
      x: roomX(i),
      bed: "clean",
      guest: -1,
      wet: 0,
      shut: n.shut?.find((q) => q[0] === i)?.[1] ?? 0,
    }));
  /* the unmade rooms are spread over the house */
  for (let i = 0; i < n.dirty; i++) rooms[[1, 2, 0, 3][i % 4]].bed = "used";
  for (const i of n.unmade ?? []) if (rooms[i]) rooms[i].bed = "used";
  return {
    t: 0,
    floors: attic ? 5 : 4,
    builds: [...builds],
    porter: { floor: 1, x: DESK, vx: 0, climb: 0, full: 1, up: 0, lift: false, hold: [], busy: 0, does: "" },
    plan: [],
    there: "",
    puts: "",
    rooms,
    guests: n.plans
      .filter((p) => !p.attic || attic)
      .map((plan, id) => ({
        id,
        who: plan.who,
        plan,
        is: "door",
        floor: 1,
        x: 108,
        room: -1,
        t: 0,
        hearts: 2,
        desk: null,
        wishes: [],
        next: 0,
        asleep: false,
        sad: false,
        to: { floor: 1, x: 60 },
        vx: 0,
        climb: 0,
        full: 1,
        up: 0,
        lift: false,
        away: false,
      })),
    pots: { tea: { left: null, ready: 0 }, milk: { left: null, ready: 0 } },
    calm: CALM * (1 + 0.14 * Math.min(5, lost)),
    dark: false,
    darks: 0,
    coins: 0,
    forgot: 0,
    left: 0,
    served: 0,
    book: !!n.book,
    back: 0,
    struck: 0,
    soon: "",
    asks: -1,
    swan: n.swan ? { ...n.swan } : null,
    sent: [],
    over: "",
    events: [],
  };
};
/* ---------- walking ---------- */
const SPEED = 33,
  STEP = 1.05;
/** One step towards (floor, x). True: there. */
const walk = (s: State, b: Body, floor: number, x: number, v: number, stairs: number) => {
  if (b.climb > 0) {
    b.climb -= DT;
    if (b.climb <= 0) {
      b.floor += b.up;
      b.climb = 0;
      b.up = 0;
    } else return false;
  }
  const same = b.floor === floor;
  let to = x;
  if (!same) {
    /* the lift only pays for more than one floor, or when it is nearer */
    const n = Math.abs(floor - b.floor),
      byStairs = Math.abs(b.x - STAIRS) + Math.abs(x - STAIRS) + n * stairs * v,
      byLift = Math.abs(b.x - LIFT) + Math.abs(x - LIFT) + (0.5 + n * 0.42) * v,
      lift = has(s, "lift") && !s.dark && byLift < byStairs;
    to = lift ? LIFT : STAIRS;
    if (Math.abs(b.x - to) < 0.8) {
      const up = Math.sign(floor - b.floor);
      b.x = to;
      b.vx = 0;
      b.lift = lift;
      b.up = up;
      b.climb = b.full = lift ? 0.42 + (n > 1 ? 0 : 0.5) : stairs;
      return false;
    }
  }
  const d = to - b.x;
  if (Math.abs(d) <= v * DT) {
    b.x = to;
    b.vx = 0;
    return same;
  }
  b.vx = Math.sign(d) * v;
  b.x += b.vx * DT;
  return false;
};
/** Tell the porter where to go: now, or after what is planned already. */
export const go = (s: State, id: string, later = false) => {
  if (s.over || s.asks >= 0) return false;
  if (later) {
    if (s.plan.length < 5) s.plan.push(id);
  } else s.plan = [id];
  if (s.there === id && s.plan[0] === id) s.there = "";
  return true;
};
/** Told so often to go there: does one more tap mean "no, not there"? As many towels as hands, but a room only once. */
export const enough = (s: State, id: string) => {
  const n = s.plan.filter((q) => q === id).length;
  return n >= (["sheets", "towel", "tea", "milk"].includes(id) ? room4(s) : id === "mop" ? 2 : 1);
};
/* ---------- rooms ---------- */
/** Whom one hears in room n: next door, above and below. */
export const neighbours = (s: State, n: number) =>
  s.rooms.filter(
    (r) =>
      r.n !== n &&
      (r.floor === s.rooms[n].floor || (Math.abs(r.floor - s.rooms[n].floor) === 1 && r.x === s.rooms[n].x)),
  );
/** What would be wrong with this room for this guest. Empty: it is right. */
export const wrong = (s: State, g: Guest, n: number): string => {
  const k = WHO[g.who],
    r = s.rooms[n],
    top = Math.max(...s.rooms.map((q) => q.floor));
  if (k.wish === "low" && r.floor > 2) return "too many stairs";
  if (k.wish === "high" && r.floor < top) return "no view";
  if (
    k.wish === "still" &&
    !has(s, "wool") &&
    neighbours(s, n).some((q) => q.guest >= 0 && WHO[s.guests[q.guest].who].loud)
  )
    return "too loud";
  if (
    k.loud &&
    !has(s, "wool") &&
    neighbours(s, n).some((q) => q.guest >= 0 && WHO[s.guests[q.guest].who].wish === "still")
  )
    return "wakes the neighbours";
  return "";
};
export const free = (s: State) => s.rooms.filter((r) => r.guest < 0 && r.bed === "clean" && !r.wet && !r.shut);
/** The guest at the desk gets a room. */
export const give = (s: State, n: number): boolean => {
  const g = s.guests[s.asks],
    r = s.rooms[n];
  if (!g || !free(s).includes(r)) return false;
  const bad = wrong(s, g, n);
  g.sad = bad === "too many stairs" || bad === "no view" || bad === "too loud";
  /* and the quiet ones who are there already */
  if (bad === "wakes the neighbours")
    for (const q of neighbours(s, n))
      if (q.guest >= 0 && WHO[s.guests[q.guest].who].wish === "still") s.guests[q.guest].sad = true;
  g.is = "up";
  g.room = n;
  g.desk = null;
  g.to = { floor: r.floor, x: r.x - 8.5 };
  r.guest = g.id;
  s.asks = -1;
  s.events.push({ is: "in", guest: g.id, room: n, sad: g.sad });
  if (g.plan.needs.some((q) => q[0] === "case")) s.events.push({ is: "wish", guest: g.id, need: "case" });
  return true;
};
/** The lamp of the inn across the street is lit: it has a bed. */
export const swan = (s: State) => !!s.swan && s.swan.beds > 0 && s.t < s.swan.until;
/** Rings the bell while the Swan still has its lamp lit. */
export const before = (s: State, g: Guest) => !!s.swan && g.plan.at + 4 < s.swan.until;
/** The guest at the desk sleeps at the Swan. */
export const send = (s: State): boolean => {
  const g = s.guests[s.asks];
  if (!g || !s.swan || !swan(s)) return false;
  s.swan.beds--;
  s.asks = -1;
  g.desk = null;
  g.is = "bye";
  g.away = true;
  s.sent.push(g.id);
  s.events.push({ is: "sent", guest: g.id });
  return true;
};
/** Not now: the guest goes on waiting. */
export const later = (s: State) => {
  s.asks = -1;
  /* or the porter would ask again at once */
  if (s.plan[0] === "desk") s.plan.shift();
};
const CALM = 1;
const long = (s: State, g: Guest, need: Need | "desk") => {
  const k = WHO[g.who];
  return (
    s.calm *
    k.wait *
    (need === "flood" ? 0.85 : need === "noise" ? 0.7 : need === "desk" ? 0.95 : 1) *
    (g.sad ? 0.72 : 1) *
    (need === "desk" && has(s, "sofa") ? 1.45 : 1)
  );
};
const pay = (s: State, g: Guest, w: Wish) => {
  const n = Math.max(1, Math.round(WHO[g.who].tip * (0.45 + 0.75 * (w.left / w.all))));
  s.coins += n;
  return n;
};
/* ---------- what the porter does where he stands ---------- */
const drop = (s: State, item: Item) => {
  const i = s.porter.hold.indexOf(item);
  if (i < 0) return false;
  s.porter.hold.splice(i, 1);
  return true;
};
const busy = (s: State, t: number, does: string) => {
  s.porter.busy = t;
  s.porter.does = does;
  return true;
};
/** For how many this thing is wanted right now. What everybody will want in a moment can't be too many. */
export const wants = (s: State, item: Item) =>
  item === "sheets"
    ? s.rooms.filter((r) => r.guest < 0 && r.bed !== "clean" && !r.shut).length
    : s.soon && WEARS[s.soon] === item
      ? 9
      : s.guests.reduce((n, g) => n + g.wishes.filter((w) => WEARS[w.need] === item).length, 0) +
        (item === "mop" ? s.rooms.filter((r) => r.guest < 0 && r.wet).length : 0);
/** Full hands, and here is where a thing in them comes from: it goes back, and the next ones too. When nobody wants it, it goes back
    at once, but not when he was told to take two. */
const back = (s: State, at: "sheets" | "towel" | "tea" | "milk", twice: boolean) => {
  const n = s.porter.hold.filter((q) => q === at).length;
  if (!n) s.puts = "";
  if (!n || !(s.puts === at || s.porter.hold.length >= room4(s) || (!twice && n > wants(s, at)))) return false;
  drop(s, at);
  s.puts = n > 1 ? at : "";
  if (at === "tea" || at === "milk") s.pots[at].ready++;
  s.events.push({ is: "put", item: at, spot: at });
  return busy(s, 0.28, "take");
};
/** Does the guest of this room want it? */
const wanted = (s: State, id: string, item: Item) => {
  const g = id.startsWith("room") ? s.guests[s.rooms[+id.slice(4)]?.guest] : null;
  return !!g?.wishes.some((w) => WEARS[w.need] === item);
};
/** One thing at a time. False: there is nothing (more) to do here. `twice`: he was told to do it once more before he had done it. */
const act = (s: State, id: string, first: boolean, twice: boolean): boolean => {
  if (s.puts !== id) s.puts = "";
  const h = s.porter.hold,
    room = h.length < room4(s);
  const take = (item: Item) => {
    if (!room) {
      if (first) s.events.push({ is: "hands" });
      return false;
    }
    h.push(item);
    s.events.push({ is: "take", item, spot: id });
    return busy(s, 0.28, "take");
  };
  const at = id;
  if (at === "sheets" || at === "towel") {
    if (!first) return false;
    return back(s, at, twice) || take(at);
  }
  if (at === "mop") {
    if (!first) return false;
    if (drop(s, "mop")) {
      s.events.push({ is: "put", item: "mop", spot: id });
      return busy(s, 0.28, "take");
    }
    return take("mop");
  }
  if (at === "dirty") {
    if (!drop(s, "dirty")) return false;
    s.events.push({ is: "put", item: "dirty", spot: id });
    return busy(s, 0.2, "take");
  }
  if (at === "tea" || at === "milk") {
    const p = s.pots[at];
    if (first && back(s, at, twice)) return true;
    if (p.ready) {
      if (!first && s.porter.does !== "wait") return false;
      if (!room) {
        if (first) s.events.push({ is: "hands" });
        return false;
      }
      p.ready--;
      h.push(at);
      s.events.push({ is: "take", item: at, spot: id });
      return busy(s, 0.28, "take");
    }
    if (p.left === null && !s.dark && first) {
      p.left = has(s, "kettle") ? 1.8 : 4.5;
      s.events.push({ is: "cook", spot: id });
      return busy(s, 0.35, "cook");
    }
    /* whoever has nothing else to do waits for it, and whoever goes to a room next where they want it */
    return p.left !== null && !s.dark && room && (s.plan.length < 2 || (!h.includes(at) && wanted(s, s.plan[1], at)))
      ? busy(s, 0.1, "wait")
      : false;
  }
  if (id === "fuse") {
    if (!s.dark) return false;
    s.dark = false;
    s.events.push({ is: "light" });
    return busy(s, 0.7, "fuse");
  }
  if (id === "desk") {
    /* a heavy case waits next to the desk */
    if (first || s.plan.length < 2) {
      const g = s.guests.find((g) => g.is === "desk");
      if (g && !free(s).length && !swan(s)) {
        if (first && !casesHere(s)) s.events.push({ is: "full" });
      } else if (g) {
        s.asks = g.id;
        return busy(s, 0.01, "greet");
      }
    }
    if (first && casesHere(s)) return take("case");
    return false;
  }
  const r = s.rooms[+id.slice(4)],
    g = r && r.guest >= 0 ? s.guests[r.guest] : null;
  if (!r || r.shut) return false;
  if (g && g.is === "in") {
    for (const w of g.wishes) {
      const item = WEARS[w.need];
      if (item && !h.includes(item)) continue;
      if (item && item !== "mop") drop(s, item);
      if (w.need === "flood") r.wet = 0;
      g.wishes.splice(g.wishes.indexOf(w), 1);
      s.events.push({ is: "serve", guest: g.id, need: w.need, coins: pay(s, g, w) });
      return busy(
        s,
        w.need === "flood" ? 1.5 : w.need === "noise" ? 0.8 : 0.45,
        w.need === "flood" ? "mop" : w.need === "noise" ? "hush" : "give",
      );
    }
    return false;
  }
  /* faster than the guest: he waits at the door with the case */
  if (g?.is === "up" && h.some((q) => wanted(s, id, q))) return busy(s, 0.1, "wait");
  if (g) return false;
  if (r.wet && h.includes("mop")) {
    r.wet = 0;
    return busy(s, 1.5, "mop");
  }
  if (r.bed === "used") {
    const chute = has(s, "chute");
    if (!room && !chute) {
      if (first) s.events.push({ is: "hands" });
      return false;
    }
    r.bed = "bare";
    if (!chute) h.push("dirty");
    s.events.push({ is: "strip", room: r.n });
    return busy(s, 0.8, "bed");
  }
  if (r.bed === "bare" && drop(s, "sheets")) {
    r.bed = "clean";
    s.events.push({ is: "bed", room: r.n });
    return busy(s, 1.3, "bed");
  }
  return false;
};
/** Cases that still stand next to the desk. */
export const casesHere = (s: State) => cases(s) - s.porter.hold.filter((q) => q === "case").length;
const cases = (s: State) =>
  s.guests.filter((g) => (g.is === "up" || g.is === "in") && g.wishes.some((w) => w.need === "case")).length;

/* ---------- one step ---------- */
/** He stands there, and it was tapped twice before he came. */
const AGAIN = "again";
const porter = (s: State) => {
  const p = s.porter;
  if (p.busy > 0) {
    p.busy -= DT;
    p.vx = 0;
    if (p.busy > 0) return;
    p.busy = 0;
  }
  const id = s.plan[0];
  if (!id) {
    p.vx = 0;
    /* half way up the stairs nobody stops */
    if (p.climb > 0) walk(s, p, p.floor + p.up, p.x, SPEED, STEP);
    return;
  }
  const q = spotOf(s, id);
  if (!q) {
    s.plan.shift();
    return;
  }
  const quick = has(s, "shoes") ? 1.22 : 1;
  if (!walk(s, p, q.floor, q.x, SPEED * quick, STEP / quick)) return;
  const first = s.there !== id,
    twice = s.there === AGAIN;
  s.there = id;
  if (act(s, id, first, twice)) return;
  s.plan.shift();
  if (s.plan[0] === id) s.there = AGAIN;
};
const forget = (s: State, g: Guest) => {
  g.hearts--;
  s.forgot++;
  s.events.push({ is: "forgot", guest: g.id });
  if (g.hearts <= 0) out(s, g);
};
/** Out into the night. */
const out = (s: State, g: Guest) => {
  s.left++;
  s.events.push({ is: "left", guest: g.id });
  if (g.room >= 0) {
    const r = s.rooms[g.room];
    r.guest = -1;
    if (g.is === "in") r.bed = "used";
  }
  s.porter.hold = s.porter.hold.filter((q) => q !== "case" || cases(s) > 1);
  g.wishes = [];
  g.desk = null;
  g.is = "bye";
  if (s.asks === g.id) s.asks = -1;
  if (s.left >= LOST) over(s, "lost");
};
const over = (s: State, how: State["over"]) => {
  s.over = how;
  s.events.push({ is: "over" });
};
/** So long somebody looks at a wrong room before they come back down. */
const STAYS = 3;
/** The trumpet next door is no trouble before it is unpacked. */
const hears = (s: State, g: Guest) =>
  WHO[g.who].wish !== "still" ||
  neighbours(s, g.room).some((r) => r.guest >= 0 && WHO[s.guests[r.guest].who].loud && s.guests[r.guest].is === "in");
const down = (s: State, g: Guest) => {
  const r = s.rooms[g.room],
    why = wrong(s, g, g.room);
  s.back++;
  /* the case comes down with them */
  if (g.wishes.some((w) => w.need === "case")) {
    g.next = 0;
    if (s.porter.hold.filter((q) => q === "case").length >= cases(s)) drop(s, "case");
  }
  Object.assign(g, { is: "door", room: -1, wishes: [], asleep: false, sad: false, t: 0 });
  r.guest = -1;
  r.bed = "used";
  s.events.push({ is: "down", guest: g.id, why });
  /* it counts like being forgotten */
  if (--g.hearts <= 0) out(s, g);
};
/** The clock strikes: the same for everybody who has a room, or water from every pipe on the top floor. */
const strike = (s: State, need: Need) => {
  const top = Math.max(...s.rooms.map((r) => r.floor));
  for (const r of s.rooms) {
    const g = r.guest >= 0 ? s.guests[r.guest] : null;
    if (need === "flood" && r.floor < top) continue;
    if (g?.is === "in" && !g.wishes.some((w) => w.need === need)) {
      const all = long(s, g, need);
      g.wishes.push({ need, left: all, all });
      g.asleep = false;
      s.events.push({ is: "wish", guest: g.id, need });
    } else if (need === "flood" && !g && !r.shut) r.wet = 8;
  }
};
const guests = (s: State) => {
  let line = 0;
  for (const g of s.guests) {
    if (g.is === "gone") continue;
    if (g.is === "door") {
      if (s.t < g.plan.at) continue;
      if (g.x === 108) s.events.push({ is: "bell", guest: g.id });
    }
    if (g.is === "door" || g.is === "desk") {
      const to = 61 + line++ * 8.5;
      if (walk(s, g, 1, to, 22, 1) && g.is === "door") {
        g.is = "desk";
        const all = long(s, g, "desk");
        g.desk = { need: "noise", left: all, all };
      }
      if (g.desk && (g.desk.left -= DT) <= 0) {
        g.desk.left = g.desk.all;
        forget(s, g);
      }
      continue;
    }
    if (g.is === "bye") {
      if (walk(s, g, 1, 110, 30, 0.9)) {
        g.is = "gone";
        if (g.away && s.swan?.back !== undefined)
          Object.assign(g, { is: "door", x: 108, away: false, plan: { ...g.plan, at: s.swan.back } });
      }
      continue;
    }
    if (g.is === "up") {
      if (!g.wishes.length && !g.next && g.plan.needs[0]?.[0] === "case") {
        const all = long(s, g, "case");
        g.wishes.push({ need: "case", left: all, all });
        g.next = 1;
      }
      if (walk(s, g, g.to.floor, g.to.x, 22, 1.1)) g.is = "in";
    } else g.t += DT;
    if (s.book && g.is === "in" && g.sad && g.t > STAYS && hears(s, g)) {
      down(s, g);
      continue;
    }
    if (g.is === "in") {
      const n = g.plan.needs[g.next];
      if (n && g.t >= n[1]) {
        const all = long(s, g, n[0]);
        g.next++;
        g.wishes.push({ need: n[0], left: all, all });
        g.asleep = false;
        s.events.push({ is: "wish", guest: g.id, need: n[0] });
      }
      if (!g.wishes.length && g.plan.leaves !== undefined && g.next >= g.plan.needs.length && g.t >= g.plan.leaves) {
        const r = s.rooms[g.room],
          n = 6;
        r.guest = -1;
        r.bed = "used";
        s.coins += n;
        s.served++;
        g.is = "bye";
        s.events.push({ is: "early", guest: g.id, coins: n });
        continue;
      }
      if (!g.asleep && !g.wishes.length && g.next >= g.plan.needs.length && g.plan.leaves === undefined && g.t > 3) {
        g.asleep = true;
        s.events.push({ is: "sleep", guest: g.id });
      }
    }
    for (const w of [...g.wishes]) {
      /* in the dark everybody is less patient, and noise is worse for the ones next door */
      w.left -= DT * (s.dark ? 1.25 : 1);
      if (w.need === "flood") {
        const r = s.rooms[g.room],
          was = r.wet;
        r.wet += DT;
        /* it comes through the ceiling */
        if (was < 24 && r.wet >= 24) {
          const under = s.rooms.find((q) => q.floor === r.floor - 1 && q.x === r.x && q.guest >= 0),
            o = under && s.guests[under.guest];
          if (o && o.is === "in" && !o.wishes.some((q) => q.need === "flood")) {
            const all = long(s, o, "flood");
            o.wishes.push({ need: "flood", left: all, all });
            o.asleep = false;
            s.events.push({ is: "wish", guest: o.id, need: "flood" });
          }
        }
      }
      if (w.left <= 0) {
        w.left = w.all;
        forget(s, g);
        if (g.is !== "in" && g.is !== "up") break;
      }
    }
  }
};
/** So many seconds before it strikes one hears about it. */
export const SOON = 24;
export const step = (s: State, n: Night) => {
  if (s.over || s.asks >= 0) return;
  s.t += DT;
  if (n.dark && s.darks < n.dark.length && s.t >= n.dark[s.darks]) {
    s.darks++;
    s.dark = true;
    s.events.push({ is: "dark" });
  }
  if (s.swan?.beds && s.t >= s.swan.until) {
    s.swan.beds = 0;
    s.events.push({ is: "lamp" });
  }
  const hour = n.strike?.[s.struck];
  s.soon = hour && s.t >= hour.at - SOON ? hour.need : "";
  if (hour && s.t >= hour.at) {
    s.events.push({ is: "strike", n: s.struck++ });
    s.soon = "";
    strike(s, hour.need);
  }
  for (const r of s.rooms)
    if (r.shut && s.t >= r.shut) {
      r.shut = 0;
      s.events.push({ is: "open", room: r.n });
    }
  for (const k of ["tea", "milk"] as const) {
    const p = s.pots[k];
    if (p.left === null || s.dark) continue;
    p.left -= DT;
    if (p.left <= 0) {
      p.left = null;
      p.ready += 2;
      s.events.push({ is: "ready", spot: k });
    }
  }
  porter(s);
  if (s.asks >= 0) return;
  guests(s);
  if (!s.over && s.struck >= (n.strike?.length ?? 0) && s.guests.every((g) => g.is === "gone" || g.asleep))
    over(s, "done");
};
/** One star for the night, one if nobody walked out, one if nobody was forgotten, or sent to a wrong room. */
export const starsFor = (s: State) => (s.over !== "done" ? 0 : 1 + (s.left ? 0 : 1) + (s.forgot || s.back ? 0 : 1));
