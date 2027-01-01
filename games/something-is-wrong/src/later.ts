// The same place twice or three times, with some time in between. Most of what has changed is fine, one thing can't have happened.
// Like rooms.ts: a mistake is put in on purpose, and found again by rules that only look at the pictures.
import { build, calm, check, houseOf, rng, type Found, type Picture, type Plan } from "./rooms.ts";
import { figures, t } from "./words.ts";
import { KINDS, type Box, type House, type Rng, type Room, type Thing } from "./things.ts";

/** How long it was. "": nobody says, and nobody says which picture came first. */
export type Span = "minute" | "hour" | "night" | "years" | "";
const MINUTES: Record<Span, number> = { minute: 1, hour: 60, night: 480, years: 0, "": 0 };

export const PLACES: Record<string, Plan> = {
  party: {
    name: t("The dining room"),
    inside: t("In the dining room."),
    light: 180,
    slots: [
      ["window", 66, 112, 1],
      ["clock", 180, 66, 0.98],
      ["sea", 292, 92, 1.05],
      ["person", 62, 402, 1],
      ["table", 232, 424, 1.42],
      ["cake", 176, 305, 1.04],
      ["candles", 247, 305, 0.94],
      ["jug", 310, 305, 1],
      ["cat", 128, 466, 0.92],
    ],
  },
  evening: {
    name: t("The study"),
    inside: t("In the study."),
    light: 34,
    slots: [
      ["window", 100, 108, 0.98],
      ["pendulum", 206, 86, 0.98],
      ["sea", 300, 78, 1],
      ["lamp", 30, 350, 0.98],
      ["person", 140, 402, 0.98],
      ["table", 274, 394, 1],
      ["vase", 220, 310, 0.98],
      ["apple", 272, 310, 1],
      ["letter", 325, 310, 0.94],
      ["cat", 226, 462, 0.95],
    ],
  },
  yard: {
    name: t("The yard"),
    inside: "",
    light: 40,
    slots: [
      ["sun", 40, 40],
      ["tree", 72, 356, 1.08],
      ["nest", 180, 372, 1],
      ["snowman", 298, 380, 1.04],
      ["puff", 38, 458, 1],
      ["cat", 128, 414, 0.8],
      ["jug", 236, 436, 0.94],
      ["snail", 130, 462, 1],
    ],
  },
  beach: {
    name: t("The beach"),
    inside: "",
    light: 40,
    slots: [
      ["sun", 40, 40],
      ["sail", 200, 206, 1],
      ["parasol", 64, 372, 1.12],
      ["sunny", 176, 400, 1.02],
      ["castle", 300, 356, 1.04],
      ["ice", 262, 434, 0.98],
      ["apple", 60, 414, 1.05],
      ["crab", 150, 460, 1],
    ],
  },
  decade: {
    name: t("The garden"),
    inside: "",
    light: 40,
    slots: [
      ["sun", 40, 40],
      ["cottage", 256, 326, 1],
      ["tree", 74, 352, 1.08],
      ["kid", 150, 410, 1],
      ["kid", 232, 424, 1],
      ["snowman", 316, 430, 0.8],
      ["cat", 60, 452, 0.94],
    ],
  },
};

/* ---------- what only goes one way ---------- */
interface Way {
  /** The furthest it can get. */
  end: number;
  /** Too slow for a minute. */
  slow?: string;
  /** Never stands still for an hour, so that nobody has to wonder whether it could. */
  goes?: boolean;
  /** To stand still for an hour is the mistake itself. */
  must?: string;
  /** It went back. */
  back: string;
  hard: number;
  at?: Box;
}
const WAYS: Record<string, Way> = {
  cake: { end: 4, back: t("There is more cake than before. A slice that was eaten doesn't come back."), hard: 1 },
  jug: {
    end: 1,
    back: t("The jug was in pieces, and now it is whole. It can break, but it can't unbreak."),
    hard: 1,
    at: [-38, -62, 76, 70],
  },
  candles: {
    end: 3,
    back: t("The candles have grown. A candle only gets shorter."),
    slow: t("In one minute the candles have burned down to stumps. That takes hours."),
    hard: 2,
    goes: true,
    at: [-40, -116, 80, 118],
  },
  vase: {
    end: 2,
    back: t("The petals lay on the table, and now they are back on the flowers."),
    hard: 2,
    at: [-32, -86, 64, 94],
  },
  apple: { end: 2, back: t("Somebody has bitten into the apple, and now less of it is missing."), hard: 1 },
  letter: { end: 1, back: t("The letter was open and its seal was broken. Now the seal is whole again."), hard: 2 },
  tree: {
    end: 1,
    back: t("The tree was cut down, and here it stands again, as tall as ever."),
    slow: t("The tree was cut down, sawn and stacked in one minute. Nobody is that quick."),
    hard: 1,
  },
  nest: { end: 2, back: t("The egg in the nest was already open, and now it is closed again."), hard: 2 },
  snowman: {
    end: 2,
    back: t("The snowman has melted the wrong way round: there is more of him than before."),
    slow: t("A whole snowman melts in one minute? He needs a warm day for that."),
    hard: 1,
    goes: true,
  },
  puff: { end: 2, back: t("The wind takes the seeds of a dandelion. It doesn't bring them back."), hard: 2 },
  castle: { end: 2, back: t("The sea has washed over the sandcastle, and now it stands again."), hard: 1 },
  ice: {
    end: 2,
    back: t("The ice cream had melted, and now it is firm again, out there in the sun."),
    slow: t("The ice cream has melted all the way down in one minute. That is too fast."),
    must: t("The ice cream has stood in the sun for an hour, and not a drop of it has melted."),
    hard: 2,
  },
  sunny: {
    end: 1,
    back: t("A sunburn, and then none any more. It takes days until that is gone."),
    slow: t("One minute in the sun, and already red as a crab. Nobody burns that fast."),
    hard: 2,
  },
};
const HEIGHTS = [1.9, 1.25, 0.7, 0.25];
/** How far a thing has got. */
export const far = (t: Thing): number =>
  t.k === "candles" ? HEIGHTS.indexOf(t.st.h) : t.k === "vase" ? t.st.lost : t.st.n;
const set = (t: Thing, n: number) => {
  if (t.k === "candles") t.st.h = HEIGHTS[n];
  else if (t.k === "vase") t.st.lost = n;
  else t.st.n = n;
};

/* ---------- everything else that can't be ---------- */
interface Rule {
  k: string;
  spans: Span[];
  why: (span: Span) => string;
  hard: number;
  /** Makes it wrong in the later picture. False if it can't be here. */
  spoil: (a: Thing, b: Thing, r: Rng, span: Span) => void | false;
  /** Only looks at the two pictures. */
  check: (a: Thing, b: Thing, span: Span) => boolean;
  at?: Box;
}
const turned = (a: Thing, b: Thing) => (b.st.time - a.st.time + 720) % 720;
const clock = (k: string): Rule => ({
  k,
  spans: ["minute", "hour"],
  hard: 2,
  why: (s) =>
    t(
      s === "minute"
        ? "Only a minute has gone by, and the clock says that it was hours."
        : "An hour has gone by, and the clock has gone back instead of on.",
    ),
  spoil: (a, b, r, s) =>
    void (b.st.time = (a.st.time + (s === "minute" ? 1 : -1) * 60 * (2 + Math.floor(r() * 2)) + 720) % 720),
  check: (a, b, s) => turned(a, b) !== MINUTES[s] && !(k === "pendulum" && a.st.time === b.st.time),
});
const RULES: Record<string, Rule> = {
  "clock.turn": clock("clock"),
  "pendulum.turn": clock("pendulum"),
  "pendulum.stop": {
    k: "pendulum",
    spans: ["hour"],
    hard: 3,
    why: () => t("The pendulum swings, but the hands stand where they stood an hour ago."),
    spoil: (a, b) => void (b.st.time = a.st.time),
    check: (a, b) => a.st.time === b.st.time,
  },
  "window.moon": {
    k: "window",
    spans: ["minute", "hour"],
    hard: 3,
    why: (s) =>
      s === "minute"
        ? t("The moon was thin, and a minute later it is full. It needs many nights for that.")
        : t("The moon was thin, and an hour later it is full. It needs many nights for that."),
    spoil: (a, b) =>
      a.st.night && b.st.night && a.st.weather === "clear" && b.st.weather === "clear"
        ? void (b.st.full = true)
        : false,
    check: (a, b) => !a.st.full && !!b.st.full,
  },
  "window.winter": {
    k: "window",
    spans: ["minute", "hour", "night"],
    hard: 1,
    why: (s) =>
      s === "minute"
        ? t("Green trees, and a minute later a bare one and a snowman. Winter doesn't come that fast.")
        : s === "hour"
          ? t("Green trees, and an hour later a bare one and a snowman. Winter doesn't come that fast.")
          : t("Green trees, and one night later a bare one and a snowman. Winter doesn't come that fast."),
    spoil: (_a, b) => void Object.assign(b.st, { winter: true }),
    check: (a, b) => !a.st.winter && b.st.winter,
  },
  "window.dark": {
    k: "window",
    spans: ["minute"],
    hard: 1,
    why: () => t("It was bright day a minute ago, and now it is deep night."),
    spoil: (a, b) => {
      a.st.night = false;
      b.st.night = true;
    },
    check: (a, b) => a.st.night !== b.st.night,
  },
  "person.beard": {
    k: "person",
    spans: ["minute", "hour", "night"],
    hard: 2,
    why: (s) =>
      s === "minute"
        ? t("No beard at all, and a minute later one down to the chest. A beard needs months.")
        : s === "hour"
          ? t("No beard at all, and an hour later one down to the chest. A beard needs months.")
          : t("No beard at all, and one night later one down to the chest. A beard needs months."),
    spoil: (_a, b) => void (b.st.beard = true),
    check: (a, b) => !a.st.beard && !!b.st.beard,
  },
  "sea.sail": {
    k: "sea",
    spans: ["minute", "hour", "night"],
    hard: 3,
    why: () => t("The ship in the painting has sailed on. A painted ship stays where it is."),
    spoil: (a, b) => {
      a.st.ship = -14;
      b.st.ship = 17;
    },
    check: (a, b) => (a.st.ship ?? 0) !== (b.st.ship ?? 0),
  },
  "snail.far": {
    k: "snail",
    spans: ["minute"],
    hard: 3,
    why: () => t("The snail has crossed the whole yard in one minute. Snails don't run."),
    spoil: (a, b) => {
      a.x = 96;
      b.x = 308;
    },
    check: (a, b) => Math.abs(a.x - b.x) > 60,
  },
  "kid.same": {
    k: "kid",
    spans: ["years"],
    hard: 2,
    why: () => t("Ten years later, and this child hasn't grown at all."),
    spoil: (a, b) => {
      a.st.n = b.st.n = 0;
    },
    check: (a, b) => !a.st.n && !b.st.n,
  },
  "kid.young": {
    k: "kid",
    spans: ["years"],
    hard: 1,
    why: () => t("Grown up ten years ago, and a child today. That is the wrong way round."),
    spoil: (a, b) => {
      a.st.n = 1;
      b.st.n = 0;
    },
    check: (a, b) => a.st.n > 0 && !b.st.n,
  },
  "tree.same": {
    k: "tree",
    spans: ["years"],
    hard: 3,
    why: () => t("Ten years later, and the little tree is as little as it was."),
    spoil: (_a, b) => void (b.st.size = 0.42),
    check: (a, b) => a.st.size < 1 && b.st.size === a.st.size,
  },
  "snowman.same": {
    k: "snowman",
    spans: ["years"],
    hard: 1,
    why: () => t("The same snowman still stands there ten years later, on green grass."),
    spoil: (_a, b) => void (b.st.n = 0),
    check: (a, b) => a.st.n < 3 && b.st.n < 3,
  },
};

/** Two pictures of one place: is a change of this kind of thing the wrong way round, too fast, or missing? */
const between = (a: Thing, b: Thing, span: Span): string[] => {
  const out: string[] = [],
    w = WAYS[a.k];
  if (w && span !== "years") {
    const [p, q] = [far(a), far(b)];
    if (q < p) out.push(`${a.k}.back`);
    if (w.slow && span === "minute" && q > p) out.push(`${a.k}.fast`);
    if (w.must && span === "hour" && q === p && p < w.end) out.push(`${a.k}.must`);
  }
  for (const [id, rule] of Object.entries(RULES))
    if (rule.k === a.k && rule.spans.includes(span) && rule.check(a, b, span)) out.push(id);
  return out;
};
const whyOf = (id: string, span: Span) => {
  const [k, w] = id.split(".") as [string, "back" | "fast" | "must"];
  return RULES[id]?.why(span) ?? WAYS[k][w === "fast" ? "slow" : w]!;
};
export const hardOf = (id: string) => RULES[id]?.hard ?? WAYS[id.split(".")[0]].hard + (id.endsWith("back") ? 0 : 1);
const AREAS: Record<string, Box> = {
  ...Object.fromEntries(Object.entries(WAYS).flatMap(([k, w]) => (w.at ? [[k, w.at]] : []))),
};
export const areaOf = (t: Thing): Box => {
  const b = AREAS[t.k] ?? KINDS[t.k].box(t.st);
  return [t.x + b[0] * t.s, t.y + b[1] * t.s, b[2] * t.s, b[3] * t.s];
};

/* ---------- which came first ---------- */
const ORDERS: Record<number, number[][]> = {
  2: [
    [0, 1],
    [1, 0],
  ],
  3: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ],
};
const isWay = (t: Thing) => !!WAYS[t.k];
/** Which things speak against this order. */
export const against = (rooms: Room[], order: number[]) =>
  rooms[0].things.flatMap((t, i) =>
    isWay(t) && order.some((o, j) => j && far(rooms[o].things[i]) < far(rooms[order[j - 1]].things[i])) ? [i] : [],
  );
/** The one order that all but the liars agree on, or null if there is more than one. */
export const first = (rooms: Room[]): { order: number[]; liars: number[] } | null => {
  const all = ORDERS[rooms.length].map((order) => ({ order, liars: against(rooms, order) })),
    least = Math.min(...all.map((q) => q.liars.length)),
    best = all.filter((q) => q.liars.length === least);
  return best.length === 1 ? best[0] : null;
};
export const NAMES3 = ["1", "2", "3"];
/** One thing says something else than all others. */
const liar = (k: string, order: number[]) => {
  const thing = KINDS[k].name,
    [a, b, c] = order.map((o) => o + 1),
    /* more than one of them */
    many = k === "candles";
  return order.length === 2
    ? t(
        many
          ? "Everything else says that picture {a} came first. Only the candles say no."
          : "Everything else says that picture {a} came first. Only {thing} says no.",
        { a, thing },
      )
    : t(
        many
          ? "Everything else says that it went {a}, {b}, {c}. Only the candles say no."
          : "Everything else says that it went {a}, {b}, {c}. Only {thing} says no.",
        { a, b, c, thing },
      );
};

/* ---------- making them ---------- */
export interface Spec {
  places: string[];
  span: Span;
  /** How many pictures of each place. */
  times: number;
}
const beardless = [17, 4, 2, 22];
/** One moment to the next: only what may happen. */
const pass = (t: Thing, span: Span, r: Rng, house: House) => {
  const st = t.st;
  switch (t.k) {
    case "cat":
      /* it goes where it likes */
      st.pose = st.shadow = st.pose === "sit" ? "lie" : "sit";
      break;
    case "candles":
      if (span === "night") st.out = true;
      break;
    case "clock":
    case "pendulum":
      st.time = (st.time + MINUTES[span]) % 720;
      break;
    case "window":
      Object.assign(st, { night: house.night, weather: house.weather });
      if (st.weather !== "clear") st.open = st.blow = false;
      else if (span !== "minute" || r() < 0.5) st.open = st.blow = !st.open;
      break;
    case "person":
      if (r() < 0.75) st.knit = !st.knit;
      break;
    case "lamp":
      st.on = !st.on;
      break;
    case "crab":
      t.x = t.x > 200 ? 112 : 318;
      break;
    case "sail":
      t.x = [130, 190, 250, 320].filter((x) => Math.abs(x - t.x) > 60)[Math.floor(r() * 2)];
      break;
    case "parasol":
      st.shut = !st.shut;
      break;
    case "snail":
      t.x = span === "minute" ? t.x + 9 : span ? (t.x > 200 ? 96 : 300) : t.x > 200 ? 96 : 300;
      break;
    case "cottage":
      Object.assign(st, {
        c: st.c === "#e8b8a0" ? "#b8d0e0" : "#e8b8a0",
        roof: st.roof === "#c9483f" ? "#6a5a94" : "#c9483f",
      });
      break;
    case "kid":
      if (span === "years") st.n = 1;
      st.wave = !st.wave;
      break;
    case "tree":
      if (span === "years") st.size = 1;
      break;
    case "snowman":
      if (span === "years") st.n = 3;
      break;
  }
};
/** How far a thing gets in each picture, if nothing is wrong. */
const course = (t: Thing, span: Span, times: number, r: Rng): number[] => {
  const w = WAYS[t.k],
    out: number[] = [];
  if (span === "minute" && w.slow) {
    const n = Math.floor(r() * w.end);
    return Array.from({ length: times }, () => n);
  }
  if (w.must && span === "hour") return Array.from({ length: times }, (_, i) => Math.min(i, w.end));
  /* a candle doesn't burn all night */
  if (t.k === "candles" && span === "night") return Array.from({ length: times }, (_, i) => (i ? w.end : 0));
  /* somewhere on the way, and mostly a step in between */
  let n = w.end >= times && r() < 0.5 ? 1 : 0;
  n = Math.min(n, Math.max(0, w.end - times + 1));
  for (let i = 0; i < times; i++) {
    out.push(n);
    if (n < w.end && (!span || span === "minute" || (w.goes && span === "hour") || r() < 0.72)) n++;
  }
  return out;
};
const copy = (room: Room): Room => structuredClone(room);
export const make = ({ places, span, times }: Spec, wrongs: string[], seed: number): Picture | null => {
  const r = rng(seed),
    house = houseOf(r),
    rooms: Room[] = [];
  Object.assign(house, { winter: false, weather: r() < 0.25 ? "rain" : "clear", month: 4 });
  if (span === "night") house.night = true;
  if (wrongs.includes("window.moon")) Object.assign(house, { night: true, weather: "clear" });
  if (wrongs.includes("window.dark")) house.night = false;
  if (span === "hour" && house.night === false) house.time = 360 + Math.floor(r() * 6) * 20 + 5;
  const nights: House[] = [house];
  for (let i = 1; i < times; i++) {
    const h = { ...nights[i - 1], time: (nights[i - 1].time + MINUTES[span]) % 720 };
    if (span === "night") h.night = false;
    /* it can get dark in an hour, and it can begin to rain */
    if (span === "hour" && !h.night && i === times - 1 && !wrongs.includes("window.moon")) h.night = r() < 0.6;
    if (!span) h.night = r() < 0.5;
    if (span !== "minute" && !wrongs.includes("window.moon")) h.weather = r() < 0.35 ? "rain" : "clear";
    nights.push(h);
  }
  const colours = ["#9b97b3", "#d98a3c", "#51496b", "#d9c9b0"],
    faces = [...beardless];
  for (const kind of places) {
    const plan = PLACES[kind],
      one = build(kind, house, r, plan),
      mine: Room[] = [];
    const kids = [14, 7];
    /* a clock would say too much, or something wrong */
    if (!span) one.things = one.things.filter((t) => !/clock|pendulum/.test(t.k));
    if (OUT.includes(kind)) Object.assign(one.house, { night: false });
    for (const t of one.things) {
      if (t.k === "cat") t.st.c = colours.splice(Math.floor(r() * colours.length), 1)[0];
      if (t.k === "person")
        Object.assign(t.st, { who: faces.splice(Math.floor(r() * faces.length), 1)[0], beard: false });
      if (t.k === "kid") t.st.who = kids.shift();
      if (t.k === "sea") t.st.ship = 0;
      if (t.k === "vase") t.st.lost = 0;
      if (t.k === "candles") t.st.h = HEIGHTS[0];
      if (t.k === "snail") t.x = [96, 124, 152][Math.floor(r() * 3)];
      if (t.k === "tree" && span === "years") t.st.size = 0.42;
    }
    for (let i = 0; i < times; i++) {
      const next = copy(mine[i - 1] ?? one);
      next.house = OUT.includes(kind) ? { ...nights[i], night: false } : nights[i];
      if (i) for (const t of next.things) pass(t, span, r, next.house);
      mine.push(next);
    }
    if (span !== "years")
      one.things.forEach((t, j) => {
        if (WAYS[t.k]) course(t, span, times, r).forEach((n, i) => set(mine[i].things[j], n));
      });
    mine.forEach(calm);
    rooms.push(...mine);
  }
  /* the mistakes */
  const used = new Set<string>();
  for (const id of wrongs) {
    const [k, w] = id.split("."),
      spots = places.flatMap((_, p) => rooms[p * times].things.flatMap((t, j) => (t.k === k ? [[p, j]] : []))),
      [p, j] = spots[Math.floor(r() * spots.length)] ?? [-1, 0];
    if (p < 0 || used.has(`${p}.${j}`)) return null;
    used.add(`${p}.${j}`);
    const all = rooms.slice(p * times, p * times + times).map((q) => q.things[j]);
    if (RULES[id]) {
      if (!RULES[id].spans.includes(span)) return null;
      const i = Math.floor(r() * (times - 1));
      if (RULES[id].spoil(all[i], all[i + 1], r, span) === false) return null;
      /* and it stays like that */
      for (let q = i + 2; q < times; q++) {
        if (k === "clock" || k === "pendulum") all[q].st.time = (all[q - 1].st.time + MINUTES[span]) % 720;
        if (k === "sea") all[q].st.ship = all[i + 1].st.ship;
        if (w === "moon") all[q].st.full = true;
        if (w === "winter") all[q].st.winter = true;
        if (w === "beard") all[q].st.beard = true;
      }
      if (k === "sea") for (let q = 0; q < i; q++) all[q].st.ship = all[i].st.ship;
    } else if (w === "back") {
      const end = WAYS[k].end,
        from = 1 + Math.floor(r() * end),
        i = Math.floor(r() * (times - 1)),
        ns = Array.from({ length: times }, (_, q) =>
          !span
            ? /* the whole way back, or nobody could tell */
              Math.max(0, Math.min(end, times - 1) - q)
            : span === "hour" && (WAYS[k].must || WAYS[k].goes)
              ? /* on, then back, then on again */
                q <= i
                ? end - (i - q)
                : end - 1 + (q - i - 1)
              : q <= i
                ? from
                : from - 1,
        );
      /* so much that one can see it */
      if (k === "candles" && span && times === 2) ns.splice(0, 2, end, 1);
      ns.forEach((n, q) => set(all[q], n));
    } else if (w === "fast") {
      if (span !== "minute") return null;
      all.forEach((t, q) => set(t, q ? WAYS[k].end : 0));
    } else if (w === "must") {
      if (span !== "hour") return null;
      all.forEach((t, q) => set(t, Math.max(0, q - 1)));
    }
  }
  /* nobody says which came first */
  let list = rooms,
    order = [...Array(times).keys()];
  if (!span) {
    /* three are really mixed up: neither in order nor simply the other way round */
    const some = ORDERS[times].filter((o) => times < 3 || (o.join() !== "0,1,2" && o.join() !== "2,1,0")),
      mix = some[Math.floor(r() * some.length)];
    list = mix.map((i) => rooms[i]);
    order = order.map((i) => mix.indexOf(i));
  }
  const wrong = findAll(list, { places, span, times });
  if (
    !wrong ||
    wrong
      .map((q) => q.id)
      .sort()
      .join() !== [...wrongs].sort().join()
  )
    return null;
  /* each picture for itself has nothing wrong in it */
  for (let i = 0; i < times; i++) {
    const now = places.map((_, p) => list[p * times + i]);
    if (check(now).some((f) => !(f.id === "clocks" && wrongs.some((w) => /^(clock|pendulum)/.test(w))))) return null;
  }
  for (const a of wrong)
    for (const b of wrong)
      if (a !== b && a.at.some((p) => b.at.some((q) => p.room === q.room && over(p.box, q.box)))) return null;
  return { rooms: list, wrong, tabs: tabsOf({ places, span, times }), span, order };
};
const over = (a: Box, b: Box) =>
  Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 20 &&
  Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 20;
const OUT = ["yard", "beach", "decade"];
const tabsOf = ({ places, span, times }: Spec) => {
  if (!span) return times === 2 ? [1, 2].map((n) => t("Picture {n}", { n })) : ["1", "2", "3"].map(figures);
  const later = {
    minute: t("1 minute later"),
    hour: t("1 hour later"),
    night: t("Next day"),
    years: t("10 years later"),
  }[span];
  if (times === 3) return [t("First"), t("1 hour later"), t("2 hours later")];
  return places.length > 1 ? places.flatMap(() => [t("Night"), t("Morning")]) : [t("Before"), later];
};
/** Everything that can't have happened. Knows nothing about what was put in. Null: nobody could tell which picture came first. */
export const findAll = (rooms: Room[], { places, span, times }: Spec): Found[] | null => {
  const out: Found[] = [];
  places.forEach((_, p) => {
    const mine = rooms.slice(p * times, p * times + times),
      at = (j: number) => mine.map((q, i) => ({ room: p * times + i, box: areaOf(q.things[j]) }));
    if (!span) return;
    mine[0].things.forEach((_t, j) => {
      const ids = new Set<string>();
      for (let i = 1; i < times; i++)
        for (const id of between(mine[i - 1].things[j], mine[i].things[j], span)) ids.add(id);
      for (const id of ids) out.push({ id, why: whyOf(id, span), hard: hardOf(id), at: at(j) });
    });
  });
  if (!span) {
    const f = first(rooms);
    if (!f) return null;
    for (const j of f.liars) {
      const { k } = rooms[0].things[j];
      out.push({
        id: `${k}.back`,
        why: liar(k, f.order),
        hard: 3,
        at: rooms.map((q, i) => ({ room: i, box: areaOf(q.things[j]) })),
      });
    }
  }
  return out;
};
/** What can be wrong there. */
export const canBe = ({ places, span }: Spec): string[] => {
  const has = new Set(places.flatMap((p) => PLACES[p].slots.map((s) => s[0]))),
    ways = Object.entries(WAYS).filter(([k]) => has.has(k) && span !== "years"),
    rules = Object.entries(RULES).filter(([, q]) => has.has(q.k) && q.spans.includes(span)),
    /* it would be winter in one room only */
    one = places.length < 2;
  return [
    ...ways.map(([k]) => `${k}.back`),
    ...(span === "minute" ? ways.filter(([, w]) => w.slow).map(([k]) => `${k}.fast`) : []),
    ...(span === "hour" ? ways.filter(([, w]) => w.must).map(([k]) => `${k}.must`) : []),
    ...rules.map(([id]) => id).filter((id) => one || id !== "window.winter"),
  ];
};
/** Said when somebody taps a thing that has changed, and may have. */
const FINE: Record<string, string> = {
  cat: t("A cat sits where it likes, and gets up when it likes."),
  jug: t("A jug can break any moment. That is fine."),
  cake: t("Somebody has had a slice. That is fine."),
  candles: t("Candles burn down. That is fine."),
  vase: t("Petals fall. That is fine."),
  apple: t("Somebody was hungry. That is fine."),
  letter: t("Somebody has read the letter. That is fine."),
  window: t("The sky changes, and windows can be opened. That is fine."),
  person: t("One can put a book away and knit. That is fine."),
  lamp: t("Lamps can be switched on and off. That is fine."),
  crab: t("Crabs are quick. That is fine."),
  sail: t("This ship is a real one, and it sails. That is fine."),
  parasol: t("A parasol can be opened and shut. That is fine."),
  castle: t("The sea takes every sandcastle. That is fine."),
  ice: t("Ice cream melts in the sun. That is fine."),
  sunny: t("Too long in the sun. Ouch, but that is fine."),
  tree: t("Somebody has cut the tree down. Sad, but it can be."),
  nest: t("Eggs hatch. That is fine."),
  snowman: t("Snowmen melt. That is fine."),
  puff: t("The wind takes the seeds. That is fine."),
  snail: t("Slow, but it gets there. That is fine."),
  cottage: t("A house can be painted. That is fine."),
  kid: t("Children grow. That is fine."),
  clock: t("The clock is right."),
  pendulum: t("The clock is right."),
};
export const fineOf = (p: Picture, room: number, j: number): string | null => {
  const me = p.rooms[room].things[j],
    q = JSON.stringify([me.x, me.st]);
  /* of the same place */
  const mine = p.rooms.filter((o) => o.kind === p.rooms[room].kind);
  if (!p.span) {
    if (WAYS[me.k] && p.order && !against(mine, p.order).includes(j)) return t("That fits with most of the others.");
    return mine.some((o) => JSON.stringify([o.things[j].x, o.things[j].st]) !== q)
      ? t("That can go both ways. It tells nothing.")
      : null;
  }
  if (me.k === "tree" && p.span === "years") return t("Trees grow. That is fine.");
  if (me.k === "snowman" && p.span === "years") return t("Of course he is gone. That is fine.");
  return me.k.match(/clock|pendulum/) || mine.some((o) => JSON.stringify([o.things[j].x, o.things[j].st]) !== q)
    ? (FINE[me.k] ?? null)
    : null;
};
