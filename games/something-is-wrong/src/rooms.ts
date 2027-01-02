// Rooms are put together from things. A mistake is put in on purpose, and found again by rules that only look at the room.
import { KINDS, MONTHS, SLEEP, WASH, away, type Box, type House, type Rng, type Room, type Thing } from "./things.ts";
import { LOOKS } from "./people.ts";
import { big, t } from "./words.ts";

export const W = 360,
  H = 480,
  /** Where the wall ends and the floor begins. */
  FLOOR = 318;
export const rng = (seed: number): Rng => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** One place in a room: what may stand there, where, how big, and how often something does. */
type Slot = [kinds: string, x: number, y: number, s?: number, often?: number];
export interface Plan {
  name: string;
  /** "In the kitchen.", said when a hint is about another room. Nothing where there is no other one. */
  inside: string;
  light: number;
  slots: Slot[];
}
export const PLANS: Record<string, Plan> = {
  living: {
    name: t("The living room"),
    inside: t("In the living room."),
    light: 34,
    slots: [
      ["window", 88, 116, 1.05],
      ["clock pendulum", 190, 78],
      ["sea family", 292, 86, 1.05],
      ["shelf", 278, 208, 1, 0.8],
      ["lamp", 30, 350, 0.98],
      ["person", 150, 394],
      ["table", 280, 372, 0.98],
      ["cup teapot", 246, 291],
      ["vase aquarium", 310, 291, 0.92],
      ["cat", 282, 456, 1.05],
      ["slippers", 66, 446, 1],
    ],
  },
  kitchen: {
    name: t("The kitchen"),
    inside: t("In the kitchen."),
    light: 180,
    slots: [
      ["window", 80, 104, 1],
      ["calendar", 180, 96, 1.05],
      ["shelf", 284, 88],
      ["counter", 180, 262, 1],
      ["tap", 72, 262, 1],
      ["scales", 190, 262, 1.02],
      ["teapot cup", 296, 262, 1.05],
      ["chair", 312, 446, 1.12],
      ["cat", 180, 456, 1.05],
      ["plant stool", 52, 446, 1.05],
    ],
  },
  bedroom: {
    name: t("The bedroom"),
    inside: t("In the bedroom."),
    light: 318,
    slots: [
      ["window", 226, 104, 1.02],
      ["sea family", 82, 92, 1.05],
      ["hook", 322, 100, 1],
      ["calendar clock", 152, 206, 0.9, 0.6],
      ["bed", 130, 398, 1.08],
      ["night", 304, 380, 1.05],
      ["alarm", 304, 307, 1.1],
      ["slippers", 284, 440, 1.05],
      ["cat", 104, 462, 1],
    ],
  },
  hall: {
    name: t("The hall"),
    inside: t("In the hall."),
    light: 178,
    slots: [
      ["door", 60, 330, 1.18],
      ["clock pendulum", 164, 76, 1],
      ["hook", 160, 216, 1],
      ["dresser", 276, 372, 1.18],
      ["prints", 66, 358, 1.1],
      ["cat", 118, 468, 0.98],
      ["plant stool", 318, 466, 0.98],
    ],
  },
  bathroom: {
    name: t("The bathroom"),
    inside: t("In the bathroom."),
    light: 180,
    slots: [
      ["washer", 100, 372, 1.14],
      ["window", 280, 98, 0.98],
      ["hook", 206, 128, 1],
      ["shelf", 284, 224, 1],
      ["tub", 262, 392, 0.96],
      ["slippers", 206, 444, 1.05],
      ["cat", 296, 468, 0.94, 0.5],
    ],
  },
  dining: {
    name: t("The dining room"),
    inside: t("In the dining room."),
    light: 180,
    slots: [
      ["window", 66, 108, 0.98],
      ["window", 294, 108, 0.98],
      ["hanging", 180, 0, 1.05],
      ["sea family clock", 180, 186, 0.94],
      ["ghost", 286, 318, 0.92, 1],
      ["chair", 42, 412, 1.1],
      ["chair", 318, 412, 1.1],
      ["table", 180, 424, 1.18],
      ["candles", 180, 326, 1.05],
      ["cup", 114, 326, 1.05],
      ["teapot vase", 244, 326, 1],
      ["cat", 186, 470, 0.86],
    ],
  },
  study: {
    name: t("The study"),
    inside: t("In the study."),
    light: 34,
    slots: [
      ["shelf", 86, 96, 1],
      ["clock", 196, 72, 1],
      ["cage", 298, 122, 1.12],
      ["sea family", 186, 176, 0.95],
      ["lamp", 30, 350, 0.98],
      ["person", 142, 402, 0.98],
      ["table", 286, 384, 0.96],
      ["aquarium", 270, 302, 1],
      ["plant", 326, 460, 1],
      ["cat", 216, 462, 0.95],
    ],
  },
  garden: {
    name: t("The winter garden"),
    inside: t("In the winter garden."),
    light: 180,
    slots: [
      ["window", 66, 108, 1],
      ["window", 190, 108, 1],
      ["cage", 306, 122, 1.12],
      ["ghost", 254, 318, 0.92, 1],
      ["plant", 40, 356, 1.1],
      ["person", 128, 402, 1],
      ["table", 284, 392, 1],
      ["vase", 246, 309, 1],
      ["teapot cup", 312, 309, 1],
      ["stool", 210, 398, 0.9],
      ["cat", 282, 464, 1],
      ["slippers", 52, 448, 1],
    ],
  },
};
export const houseOf = (r: Rng): House => {
  const winter = r() < 0.4,
    q = r(),
    months = winter ? [0, 1, 11] : [3, 4, 5, 7, 8],
    /* not close to twelve, so that both hands can be seen well */
    time = (1 + Math.floor(r() * 10)) * 60 + [5, 15, 20, 35, 40, 50][Math.floor(r() * 6)];
  return {
    night: r() < 0.55,
    weather: winter ? (q < 0.55 ? "snow" : "clear") : q < 0.35 ? "rain" : "clear",
    winter,
    time,
    month: months[Math.floor(r() * months.length)],
    day: 2 + Math.floor(r() * 26),
  };
};
export const build = (kind: string, house: House, r: Rng, plan = PLANS[kind]): Room => {
  const room: Room = {
    kind,
    name: plan.name,
    inside: plan.inside,
    light: plan.light,
    paint: Math.floor(r() * 5),
    house,
    things: [],
  };
  for (const [kinds, x, y, s = 1, often = 1] of plan.slots) {
    const q = r(),
      all = kinds.split(" "),
      k = all[Math.floor(r() * all.length)],
      me: Thing = { k, x, y, s, st: null };
    me.st = KINDS[k].make(r, room, me);
    if (q < often) room.things.push(me);
  }
  return room;
};

/** No wind where a flame stands up straight or a lamp hangs: there the windows are shut. Before the mistakes, which may need a curtain that blows. */
export const calm = (room: Room) => {
  if (!room.things.some((t) => t.k === "hanging" || (t.k === "candles" && !t.st.out))) return;
  for (const t of room.things) if (t.k === "window") t.st.open = t.st.blow = false;
};

/* ---------- mistakes ---------- */
export interface Found {
  /** "cat.tails", or a rule for two things: "clocks", "windows", "shade" */
  id: string;
  why: string;
  /** Room, and where to tap: one place is enough. */
  at: { room: number; box: Box }[];
  hard: number;
}
const placed = (t: Thing, b: Box): Box => [t.x + b[0] * t.s, t.y + b[1] * t.s, b[2] * t.s, b[3] * t.s];
export const boxOf = (t: Thing) => placed(t, KINDS[t.k].box(t.st));
/** What stands on shelves and in front of mirrors, and what hangs on hooks. */
const NAMES: Record<string, string> = {
  vase: t("the vase"),
  bottle: t("the bottle"),
  bear: t("the bear"),
  jar: t("the jar"),
  ball: t("the ball"),
  candle: t("the candle"),
  coat: t("the coat"),
  towel: t("the towel"),
  sock: t("the sock"),
};
/** The reasons that name what is there. */
const reason = ({ k, st }: Thing, w: string): string => {
  const plain = KINDS[k].wrongs[w].why;
  if (plain) return plain;
  if (k === "cat")
    return t(
      st.pose === "sit"
        ? "The cat is sitting, and its shadow is lying down."
        : "The cat is asleep, and its shadow is sitting up.",
    );
  if (k === "dresser") {
    if (w === "gone")
      return t("{Thing} stands in front of the mirror, and in the mirror there is none.", {
        Thing: big(NAMES[st.items[st.mirror.indexOf("")]]),
      });
    if (w === "lit")
      return t(st.lit ? "The candle burns. In the mirror it is out." : "The candle is out. In the mirror it burns.");
    const i = st.items.findIndex((q: string, n: number) => q !== st.mirror[n]);
    return t("{Thing} and {other} have changed places in the mirror. A mirror keeps left on the left.", {
      Thing: big(NAMES[st.items[i]]),
      other: NAMES[st.items[i + 1]],
    });
  }
  if (k === "washer")
    return t(
      st.arm > 0
        ? "This arm is on the right, and in the mirror it is on the left. A mirror doesn't change sides."
        : "This arm is on the left, and in the mirror it is on the right. A mirror doesn't change sides.",
    );
  if (k === "shelf")
    return st.items[st.up - 1] === "books"
      ? t("The books float above the shelf. They stand on nothing.")
      : t("{Thing} floats above the shelf. It stands on nothing.", { Thing: big(NAMES[st.items[st.up - 1]]) });
  if (k === "hook")
    return t(w === "up" ? "{Thing} hangs up instead of down." : "{Thing} hangs below the hook, on nothing at all.", {
      Thing: big(NAMES[st.what]),
    });
  if (k === "calendar")
    return t(
      st.day === 31
        ? "{month} the 31st? There is no such day."
        : st.day === 32
          ? "{month} the 32nd? There is no such day."
          : "{month} the 30th? There is no such day.",
      { month: MONTHS[st.month][0] },
    );
  if (k === "scales")
    return t("The heavy weight, the {heavy}, is up, and the light one, the {light}, is down.", {
      heavy: st.b,
      light: st.a,
    });
  if (k === "slippers")
    return t(
      st.same > 0 ? "Two slippers, and both are for the left foot." : "Two slippers, and both are for the right foot.",
    );
  return t("Something is wrong here.");
};
const CLOCKS = ["clock", "pendulum", "alarm"],
  SHADES: Record<string, string> = {
    chair: t("The shadow of the chair falls towards the light. All others fall away from it."),
    plant: t("The shadow of the plant falls towards the light. All others fall away from it."),
    stool: t("The shadow of the stool falls towards the light. All others fall away from it."),
  },
  BODIES = ["person", "bed", "washer"];
/** What differs in a small group: the one that is alone, or everything if nobody can tell. */
const odd = <T>(all: T[], key: (t: T) => string): T[] => {
  const groups = new Map<string, T[]>();
  for (const t of all) groups.set(key(t), [...(groups.get(key(t)) ?? []), t]);
  if (groups.size < 2) return [];
  const small = Math.min(...[...groups.values()].map((q) => q.length)),
    ones = [...groups.values()].filter((q) => q.length === small);
  return ones.length === 1 ? ones[0] : all;
};
/** Everything that is wrong in these rooms. Knows nothing about what was put in. */
export const check = (rooms: Room[]): Found[] => {
  const out: Found[] = [],
    all = rooms.flatMap((r, room) => r.things.map((t) => ({ t, room, r }))),
    many = rooms.length > 1;
  for (const { t, room, r } of all)
    for (const w of KINDS[t.k].check(t.st, r, t)) {
      const q = KINDS[t.k].wrongs[w];
      out.push({
        id: `${t.k}.${w}`,
        why: reason(t, w),
        hard: q.hard,
        at: [{ room, box: q.area ? placed(t, q.area(t.st)) : boxOf(t) }],
      });
    }
  /* shadows: all away from the light */
  for (const { t, room, r } of all)
    if (t.k in SHADES && t.st.shade !== away(r, t.x))
      out.push({
        id: "shade",
        why: SHADES[t.k],
        hard: 3,
        at: [{ room, box: placed(t, t.st.shade > 0 ? [-26, -40, 104, 62] : [-78, -40, 104, 62]) }],
      });
  /* clocks: all the same time */
  const clocks = all.filter((q) => CLOCKS.includes(q.t.k)),
    late = odd(clocks, (q) => `${q.t.st.time}`);
  if (late.length)
    out.push({
      id: "clocks",
      why:
        many && new Set(clocks.map((q) => q.room)).size > 1
          ? t("The clocks in this house don't show the same time.")
          : t("Two clocks in one room, and they don't show the same time."),
      hard: 2,
      at: late.map((q) => ({ room: q.room, box: boxOf(q.t) })),
    });
  /* windows: the same sky everywhere */
  const windows = all.filter((q) => q.t.k === "window"),
    other = odd(windows, (q) => `${q.t.st.night}${q.t.st.weather}${q.t.st.winter}`);
  if (other.length) {
    const [a, b] = [
        other[0],
        windows.find(
          (q) =>
            q !== other[0] && `${q.t.st.night}${q.t.st.weather}` !== `${other[0].t.st.night}${other[0].t.st.weather}`,
        ) ?? windows[0],
      ],
      nights = a.t.st.night !== b.t.st.night;
    out.push({
      id: "windows",
      why: nights
        ? t("It is day in one window and night in the other.")
        : t("The weather is not the same in all windows."),
      hard: 1,
      at: other.map((q) => ({ room: q.room, box: boxOf(q.t) })),
    });
  }
  if (many) {
    const dates = all.filter((q) => q.t.k === "calendar"),
      wrong = odd(dates, (q) => `${q.t.st.month}.${q.t.st.day}`);
    if (wrong.length && dates.every((q) => !KINDS.calendar.check(q.t.st, q.r, q.t).length))
      out.push({
        id: "dates",
        why: t("Two calendars in one house, and two different days."),
        hard: 2,
        at: wrong.map((q) => ({ room: q.room, box: boxOf(q.t) })),
      });
    /* one cat can't be in two rooms */
    const cats = all.filter((q) => q.t.k === "cat"),
      twice = cats.filter((q) => cats.some((p) => p !== q && p.room !== q.room && p.t.st.c === q.t.st.c));
    const bodies = all.filter((q) => BODIES.includes(q.t.k)),
      both = bodies.filter((q) => bodies.some((p) => p !== q && p.room !== q.room && p.t.st.who === q.t.st.who));
    if (both.length)
      out.push({
        id: "people",
        why: t("The same person is in two rooms at once."),
        hard: 2,
        at: both.map((q) => ({ room: q.room, box: boxOf(q.t) })),
      });
    if (twice.length)
      out.push({
        id: "cats",
        why: t("The same cat is in two rooms at once."),
        hard: 2,
        at: twice.map((q) => ({ room: q.room, box: boxOf(q.t) })),
      });
  }
  return out;
};
/** Mistakes that need two things. */
const HOUSE: Record<string, (rooms: Room[], r: Rng) => boolean> = {
  clocks: (rooms, r) => {
    const all = rooms.flatMap((q) => q.things.filter((t) => CLOCKS.includes(t.k)));
    if (all.length < 2) return false;
    const t = all[Math.floor(r() * all.length)];
    /* hours apart, not minutes */
    t.st.time = (t.st.time + 60 * (3 + Math.floor(r() * 5)) + 25) % 720;
    return true;
  },
  windows: (rooms, r) => {
    const all = rooms.flatMap((q) => q.things.filter((t) => t.k === "window"));
    if (all.length < 2) return false;
    const t = all[Math.floor(r() * all.length)];
    if (t.st.weather === "clear" || r() < 0.6) t.st.night = !t.st.night;
    else {
      t.st.weather = "clear";
      t.st.night = false;
    }
    return true;
  },
  shade: (rooms, r) => {
    /* the light must be seen, and another shadow to compare with */
    const all = rooms.flatMap((q) => {
      const s = q.things.filter((t) => t.k in SHADES || t.k === "cat");
      return s.length > 1 ? q.things.filter((t) => t.k in SHADES && Math.abs(t.x - q.light) > 50) : [];
    });
    if (!all.length) return false;
    const t = all[Math.floor(r() * all.length)];
    t.st.shade = -t.st.shade;
    return true;
  },
  dates: (rooms, r) => {
    const all = rooms.flatMap((q) => q.things.filter((t) => t.k === "calendar"));
    if (all.length < 2) return false;
    all[0].st.day = 2 + ((all[0].st.day + 5 + Math.floor(r() * 9)) % 26);
    return true;
  },
  cats: (rooms, r) => {
    const own = rooms.map((q) => q.things.filter((t) => t.k === "cat")),
      full = own.map((c, i) => (c.length ? i : -1)).filter((i) => i >= 0);
    if (full.length < 2) return false;
    const a = full.splice(Math.floor(r() * full.length), 1)[0],
      b = full[Math.floor(r() * full.length)];
    own[a][0].st.c = own[b][0].st.c;
    return true;
  },
  people: (rooms, r) => {
    const own = rooms.map((q) => q.things.filter((t) => BODIES.includes(t.k))),
      full = own.map((c, i) => (c.length ? i : -1)).filter((i) => i >= 0);
    if (full.length < 2) return false;
    const a = full.splice(Math.floor(r() * full.length), 1)[0],
      b = full[Math.floor(r() * full.length)],
      /* whoever sleeps or washes keeps a face without a hat */
      rank = (i: number) => ["person", "bed", "washer"].indexOf(own[i][0].k),
      wash = rank(b) > rank(a) ? b : a,
      other = wash === a ? b : a;
    own[other][0].st.who = own[wash][0].st.who;
    return true;
  },
};
export const ALONE = Object.entries(KINDS).flatMap(([k, q]) => Object.keys(q.wrongs).map((w) => `${k}.${w}`));
export const TOGETHER = Object.keys(HOUSE);
const FAR: Record<string, number> = { clocks: 2, windows: 1, shade: 3, dates: 2, cats: 2, people: 2 };
/** 1 easy to 3 hard. */
export const hardOf = (id: string) => {
  const [k, w] = id.split(".");
  return w ? KINDS[k].wrongs[w].hard : FAR[k];
};
export interface Picture {
  rooms: Room[];
  wrong: Found[];
  /** Only for places that are seen more than once: what stands on the buttons, how long it was, and which came first. */
  tabs?: string[];
  span?: string;
  order?: number[];
}
const overlap = (a: Box, b: Box) =>
  Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 14 &&
  Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 14;
/** Rooms with exactly these mistakes, or null if they don't fit into them. */
export const make = (kinds: string[], wrongs: string[], seed: number): Picture | null => {
  const r = rng(seed),
    house = houseOf(r);
  /* the sky and the season that a mistake needs */
  if (wrongs.includes("window.star")) Object.assign(house, { night: true, weather: "clear" });
  if (wrongs.includes("window.flower")) Object.assign(house, { winter: true, weather: "snow", month: 0 });
  if (wrongs.includes("calendar.day") && r() < 0.6) Object.assign(house, { month: [1, 3, 5, 8][Math.floor(r() * 4)] });
  const rooms = kinds.map((k) => build(k, house, r));
  rooms.forEach(calm);
  /* every cat in the house is another one */
  const colours = ["#9b97b3", "#d98a3c", "#51496b", "#d9c9b0"];
  rooms.forEach((q) => {
    for (const t of q.things) if (t.k === "cat") t.st.c = colours.splice(Math.floor(r() * colours.length), 1)[0];
  });
  const seen = new Set<number>();
  for (const q of rooms)
    for (const t of q.things)
      if (BODIES.includes(t.k)) {
        const all = t.k === "washer" ? WASH : t.k === "bed" ? SLEEP : LOOKS.map((_, i) => i);
        while (seen.has(t.st.who)) t.st.who = all[(all.indexOf(t.st.who) + 1) % all.length];
        seen.add(t.st.who);
      }
  for (const id of wrongs) {
    const [k, w] = id.split(".");
    if (!w) {
      if (!HOUSE[k](rooms, r)) return null;
      continue;
    }
    const all = rooms.flatMap((room) => room.things.filter((t) => t.k === k).map((t) => ({ t, room })));
    if (!all.length) return null;
    const { t, room } = all[Math.floor(r() * all.length)];
    if (KINDS[k].wrongs[w].spoil(t.st, r, room, t) === false) return null;
  }
  const wrong = check(rooms);
  if (
    wrong
      .map((q) => q.id)
      .sort()
      .join() !== [...wrongs].sort().join()
  )
    return null;
  /* no two in the same place, or one tap would mean two things */
  for (const a of wrong)
    for (const b of wrong)
      if (a !== b && a.at.some((p) => b.at.some((q) => p.room === q.room && overlap(p.box, q.box)))) return null;
  return { rooms, wrong };
};
/** Mistakes that can happen in this kind of room. */
export const canBe = (kinds: string[]) => {
  const has = new Set(kinds.flatMap((k) => PLANS[k].slots.flatMap((s) => s[0].split(" "))));
  return [...ALONE.filter((id) => has.has(id.split(".")[0])), ...TOGETHER];
};
/** In which corner something is: the hint. */
export const corner = (b: Box) => {
  const x = b[0] + b[2] / 2,
    y = b[1] + b[3] / 2,
    side = x < W * 0.38 ? 0 : x > W * 0.62 ? 2 : 1;
  return CORNERS[y < 175 ? 0 : y < 335 ? 1 : 2][side];
};
const CORNERS = [
  [t("Look high up, on the left."), t("Look high up, in the middle."), t("Look high up, on the right.")],
  [t("Look halfway up, on the left."), t("Look halfway up, in the middle."), t("Look halfway up, on the right.")],
  [t("Look low down, on the left."), t("Look low down, in the middle."), t("Look low down, on the right.")],
];
