// Three places and one squad: what the water does, what comes down the street and who helps. No page in here, and no luck.
export const STEP = 1 / 30;
/** The street seen from above: x goes from 0 to 10, z is how far away something still is. */
export const WIDE = 10,
  LEFT = 2.6,
  RIGHT = 7.4,
  COLS = 8,
  COL = (RIGHT - LEFT) / COLS,
  /** A second street on the left, where otherwise the barrel is: columns 8 to 11. */
  SIDE = 4,
  /** The water reaches this far, and the eye this far. */
  REACH = 12,
  SIGHT = 24,
  ROW = 0.6,
  /** Drops per second from one hose. */
  HOSE = 3,
  /** Buckets are this far apart in seconds, and slide this fast. */
  EVERY = 0.5,
  SLIDE = 3.4,
  ROOF = 10,
  PACE = 11,
  /** So many get on the pump in a second. */
  HOP = 6;
export type Place = "barrel" | "street" | "buckets";
export type Who = "smith" | "elephant" | "snow" | "cloud" | "pump";
export interface Barrel {
  who: Who;
  /** Drops of water, and for the pump: how many villagers stay at its handles. */
  need: number;
  /** Runs out by itself, so many drops a second. */
  leak?: number;
  /** Only the pump: the water of the others gets so many times stronger. */
  times?: number;
  /** A pump that wants more people than one can ever spare: the evening is about leaving it alone. */
  never?: boolean;
}
/** Rows of the street, the nearest first. "#" a flame, "o" a blue one that takes three, "." nothing. [how often, the row] */
export type Rows = [number, string][];
export interface Big {
  /** On which row it walks, counted like the rows. */
  row: number;
  hp: number;
  /** Its first column and how many it is wide. */
  col?: number;
  wide?: number;
  /** What it carries: the water gets so many times stronger. */
  gift?: number;
}
export interface Level {
  id: string;
  name: string;
  say: string;
  squad: number;
  /** How fast the flames come, in steps per second. */
  pace: number;
  /** How far away the first row is. */
  from: number;
  rows: Rows;
  bigs?: Big[];
  barrels?: Barrel[];
  /** One sign every half second: "1" one more, "3" three, "." none, "x" three run away, "2" twice as many. */
  buckets?: string;
  /** A second street, four wide, with a pace of its own. */
  side?: { rows: Rows; pace: number; from: number };
  /** The tip. */
  key?: string;
  /** The penguin is meant for the beginning. */
  early?: boolean;
  /** The evening is about the golden bucket: so many should be there when it comes, and the barrel can wait. */
  gold?: number;
}
export interface Flame {
  z: number;
  hp: number;
  max: number;
}
export interface Walker {
  z: number;
  hp: number;
  max: number;
  col: number;
  wide: number;
  gift: number;
}
export interface Fire {
  t: number;
  /** Middle of the squad, and where the finger wants it. */
  x: number;
  to: number;
  squad: number;
  most: number;
  power: number;
  cols: Flame[][];
  bigs: Walker[];
  /** Which barrel, and what is in it. At the pump: how many are at the handles already. */
  barrel: number;
  fill: number;
  /** How many they were when the last of them stayed at the pump, and how many went on. */
  paid: [number, number] | null;
  /** How many flames each cloud has put out. */
  rained: number[];
  /** Buckets that have come down. */
  taken: number;
  /** The golden one: how many they were when it came, and whether they were there. */
  gold: [number, boolean] | null;
  roof: number;
  /** How many of those that got through came down the alley. */
  alley: number;
  /** Who has come out of the barrel, and since when. */
  helpers: Partial<Record<Who, number>>;
  /** Nothing moves until then. */
  frozen: number;
  /** Seconds spent in each place in the end, newest last. */
  been: Place[];
  over: "" | "won" | "lost";
  why: "" | "roof" | "big";
  left: number;
}
export type Event =
  | { what: "out"; col: number; z: number }
  | { what: "through"; col: number }
  | { what: "bucket"; n: number; sign: string }
  | { what: "helper"; who: Who }
  | { what: "hop" }
  | { what: "big"; z: number; col: number; gift: number }
  | { what: "wave" };
export const placeOf = (x: number): Place => (x < LEFT ? "barrel" : x < RIGHT ? "street" : "buckets");
export const begin = (l: Level): Fire => {
  const cols: Flame[][] = Array.from({ length: COLS + SIDE }, () => []),
    bigs: Walker[] = [];
  let far = 0;
  for (const [n, sort] of l.side?.rows ?? [])
    for (let i = 0; i < n; i++, far++)
      for (let c = 0; c < SIDE; c++)
        if ((sort[c] ?? ".") !== ".")
          cols[COLS + c].push({
            z: l.side!.from + far * ROW,
            hp: sort[c] === "o" ? 3 : 1,
            max: sort[c] === "o" ? 3 : 1,
          });
  let row = 0;
  for (const [n, sort] of l.rows)
    for (let i = 0; i < n; i++, row++)
      for (let c = 0; c < COLS; c++) {
        const q = sort[c] ?? ".";
        if (
          q === "." ||
          (l.bigs ?? []).some((b) => Math.abs(b.row - row) < 2 && c >= colOf(b) && c < colOf(b) + wideOf(b))
        )
          continue;
        const hp = q === "o" ? 3 : 1;
        cols[c].push({ z: l.from + row * ROW, hp, max: hp });
      }
  for (const b of l.bigs ?? [])
    bigs.push({ z: l.from + b.row * ROW, hp: b.hp, max: b.hp, col: colOf(b), wide: wideOf(b), gift: b.gift ?? 0 });
  return {
    t: 0,
    x: 5,
    to: 5,
    squad: l.squad,
    most: l.squad,
    power: 1,
    cols,
    bigs,
    barrel: 0,
    fill: 0,
    paid: null,
    rained: [],
    taken: 0,
    gold: null,
    roof: ROOF,
    alley: 0,
    helpers: {},
    frozen: 0,
    been: [],
    over: "",
    why: "",
    left: 0,
  };
};
const wideOf = (b: Big) => b.wide ?? 4,
  colOf = (b: Big) => b.col ?? (COLS - wideOf(b)) / 2;
/** The middle of column c. */
export const middle = (c: number) => (c < COLS ? LEFT + (c + 0.5) * COL : 0.1 + (c - COLS + 0.5) * COL);
/** The column at x, -1 where there is no street. */
export const column = (x: number, l: Pick<Level, "side">) =>
  x >= LEFT && x < RIGHT
    ? Math.min(COLS - 1, Math.floor((x - LEFT) / COL))
    : l.side && x < LEFT
      ? COLS + Math.max(0, Math.min(SIDE - 1, Math.floor((x - 0.1) / COL)))
      : -1;
/** Half as wide as the squad is. */
export const half = (n: number) => Math.min(1.1, 0.16 * Math.sqrt(n));
/** Where villager i stands beside the middle, always the same place. */
export const spread = (i: number, n: number) => (n < 2 ? 0 : (((i * 0.618034 + 0.5) % 1) * 2 - 1) * half(n));
/** Seconds until bucket i is there. */
export const due = (i: number) => 2 + i * EVERY;
/** How strong one hose is now. */
export const strength = (f: Fire) => HOSE * f.power * (f.helpers.smith !== undefined ? 2 : 1);
/** Whether they are enough for the free handles of the pump. */
export const staff = (f: Pick<Fire, "squad" | "fill">, b: Barrel) => f.squad > b.need - Math.floor(f.fill + 1e-9);
/** What the water of column c hits first. */
const first = (f: Fire, c: number): Flame | Walker | null => {
  const a = f.cols[c][0],
    b = f.bigs.find((w) => c >= w.col && c < w.col + w.wide);
  const n = !a ? b : !b ? a : a.z < b.z ? a : b;
  return n && n.z <= REACH ? n : null;
};
/** Water into one column. What is left over goes on to the next one behind. */
const pour = (f: Fire, c: number, drops: number, ev: Event[]) => {
  while (drops > 0) {
    const q = first(f, c);
    if (!q) return;
    const d = Math.min(q.hp, drops);
    q.hp -= d;
    drops -= d;
    if (q.hp > 1e-9) return;
    if ("gift" in q) {
      f.bigs.splice(f.bigs.indexOf(q), 1);
      if (q.gift) f.power *= q.gift;
      ev.push({ what: "big", z: q.z, col: q.col + q.wide / 2, gift: q.gift });
    } else {
      f.cols[c].shift();
      ev.push({ what: "out", col: c, z: q.z });
    }
  }
};
export const step = (f: Fire, l: Level): Event[] => {
  const ev: Event[] = [];
  if (f.over) return ev;
  f.t += STEP;
  const go = PACE * STEP;
  f.x += Math.max(-go, Math.min(go, Math.max(0.5, Math.min(WIDE - 0.5, f.to)) - f.x));
  const at = placeOf(f.x);
  if (Math.floor(f.t) > f.been.length) f.been.push(at);
  /* water */
  const one = strength(f) * STEP,
    col: number[] = new Array(COLS + SIDE).fill(0);
  let into = 0;
  for (let i = 0; i < f.squad; i++) {
    const x = f.x + spread(i, f.squad);
    const c = column(x, l);
    if (c >= 0) col[c] += one;
    else if (x < LEFT) into += one;
  }
  for (let c = 0; c < col.length; c++) if (col[c]) pour(f, c, col[c], ev);
  /* the barrel */
  const b = l.barrels?.[f.barrel];
  if (b) {
    if (b.who === "pump") {
      /* people instead of water, and one of them has to be left for a hose */
      if (at === "barrel" && staff(f, b)) {
        const n = Math.floor(f.fill + 1e-9);
        f.fill = Math.min(b.need, f.fill + HOP * STEP);
        for (let i = Math.floor(f.fill + 1e-9) - n; i > 0; i--) {
          f.squad--;
          ev.push({ what: "hop" });
        }
      }
    } else f.fill = Math.max(0, f.fill + into - (into ? 0 : (b.leak ?? 0) * STEP));
    if (f.fill >= b.need) {
      f.barrel++;
      f.fill = 0;
      f.helpers[b.who] = f.t;
      ev.push({ what: "helper", who: b.who });
      if (b.who === "pump") {
        f.power *= b.times ?? 2;
        f.paid = [f.squad + b.need, f.squad];
      }
      if (b.who === "snow") f.frozen = f.t + 8;
      if (b.who === "cloud") {
        const before = ev.length;
        for (let c = 0; c < f.cols.length; c++)
          while (f.cols[c][0]?.z <= REACH) ev.push({ what: "out", col: c, z: f.cols[c].shift()!.z });
        f.rained.push(ev.length - before);
      }
    }
  }
  /* the elephant: every five seconds a trunk full over the whole street */
  const e = f.helpers.elephant;
  if (e !== undefined && Math.floor((f.t - e) / 5) > Math.floor((f.t - STEP - e) / 5)) {
    ev.push({ what: "wave" });
    for (let c = 0; c < f.cols.length; c++) pour(f, c, 6, ev);
  }
  /* the buckets */
  while (due(f.taken) <= f.t && f.taken < (l.buckets?.length ?? 0)) {
    const q = l.buckets![f.taken++];
    if (q === "2") f.gold = [f.squad, at === "buckets"];
    if (at !== "buckets" || q === ".") continue;
    const n = q === "x" ? -Math.min(3, f.squad - 1) : q === "2" ? f.squad : +q;
    f.squad += n;
    f.most = Math.max(f.most, f.squad);
    ev.push({ what: "bucket", n, sign: q });
  }
  /* the street */
  if (f.t >= f.frozen) {
    const d = l.pace * STEP,
      e = (l.side?.pace ?? 0) * STEP;
    for (let c = 0; c < f.cols.length; c++) {
      const go = c < COLS ? d : e;
      for (const q of f.cols[c]) q.z -= go;
      while (f.cols[c][0]?.z <= 0) {
        f.cols[c].shift();
        f.roof--;
        if (c >= COLS) f.alley++;
        ev.push({ what: "through", col: c });
      }
    }
    for (const w of f.bigs) {
      w.z -= d;
      if (w.z <= 0) {
        f.over = "lost";
        f.why = "big";
        f.left = Math.ceil(w.hp);
      }
    }
  }
  if (f.roof <= 0 && !f.over) {
    f.roof = 0;
    f.over = "lost";
    f.why = "roof";
  }
  if (!f.over && !f.bigs.length && f.cols.every((q) => !q.length)) f.over = "won";
  return ev;
};
/** The nearest thing in column c, 99 for none. */
export const near = (f: Fire, c: number) =>
  Math.min(f.cols[c][0]?.z ?? 99, ...f.bigs.filter((w) => c >= w.col && c < w.col + w.wide).map((w) => w.z));
export const starsFor = (f: Fire) => (f.roof >= ROOF ? 3 : f.roof >= ROOF / 2 ? 2 : 1);
