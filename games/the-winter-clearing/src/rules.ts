// The rules: walking, chopping, carrying, selling, paying for land, helpers and bears. No drawing in here.
// Lengths are cells, times are seconds. The same steps always give the same day.
import { t } from "../../../shared/texts.ts";
export type Good = "log" | "plank" | "chair" | "fish" | "smoked";
export const GOODS: Good[] = ["log", "plank", "chair", "fish", "smoked"];
export const PRICE: Record<Good, number> = { log: 3, plank: 7, chair: 18, fish: 4, smoked: 10 };
export type Kind =
  | "shop"
  | "hut"
  | "fire"
  | "cutter"
  | "fisher"
  | "carrier"
  | "seller"
  | "saw"
  | "smoke"
  | "work"
  | "home"
  /* logs go into the river here, and a mill beside the counter takes them out and saws them */
  | "float"
  | "mill";
/** What a building takes, how many of them for one piece, what it makes, and how long that takes. */
export const MAKES: Partial<Record<Kind, { from: Good; need: number; to: Good; time: number }>> = {
  saw: { from: "log", need: 1, to: "plank", time: 1.3 },
  smoke: { from: "fish", need: 1, to: "smoked", time: 1.7 },
  work: { from: "plank", need: 2, to: "chair", time: 2.6 },
  mill: { from: "log", need: 1, to: "plank", time: 1 },
};
export type Tool = "basket" | "axe" | "boots";
export interface Sign {
  /** The letter on the map. */
  id: string;
  name: string;
  price: number;
  /** Some signs want planks, not coins. */
  planks?: number;
  /** Or something else that has to be carried there. */
  goods?: [Good, number];
  /** Another picture than the usual one for land. */
  icon?: "bridge" | "road";
  /** Clears the road. Until then nobody comes by. */
  road?: boolean;
  /** The other sign of a pair: whoever pays for one can't have the other any more. */
  or?: string;
  /** One of these: land, a building with somebody in it, a tool, a fence, or the end. */
  land?: string;
  build?: Kind;
  tool?: Tool;
  fence?: boolean;
  last?: boolean;
  /** Signs that have to be paid before. */
  after?: string;
}
export interface Chart {
  id: string;
  name: string;
  text: string;
  /** Left the land: # forest for ever, ~ water, = road, a the start, other letters are opened later. Right what stands there. */
  rows: string[];
  signs: Sign[];
  /** Seconds for three stars and for two. */
  par: [number, number];
  /** Nobody comes by all day. At dusk a sledge buys everything that lies on the counter. */
  sledge?: boolean;
  /** Who swings an axe wants a fish now and then, or sits down. */
  hungry?: boolean;
  /** What to think about, for somebody who was slower than that. */
  tip?: string;
}
export const DT = 1 / 30;
export const DAY = 70,
  DUSK = 12,
  NIGHT = 38,
  ROUND = DAY + DUSK + NIGHT;
export const LIGHT = 4.6,
  LOGTIME = 9,
  FIREMAX = 6,
  SEATS = 4;
const TREE = { grow: 17, logs: 3 },
  FULL = 24,
  OUT = 16,
  /** With one fish somebody with an axe goes out this often. */
  MEAL = 2,
  /** How fast the river is, in cells a second. */
  FLOW = 2.6;
/** How many logs the mill and the river hold together. */
export const PIER = 24;

export interface House {
  id: string;
  kind: Kind;
  /** The cells it stands on. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where one stands to use it, and how far from there still counts. */
  mx: number;
  my: number;
  mw: number;
  /** What was brought, and what is ready. */
  has: Record<Good, number>;
  out: number;
  t: number;
  /** More fits on this counter than usual. */
  room?: number;
  /** Somebody lives here who wants fish. */
  eats?: boolean;
}
export interface Tree {
  x: number;
  y: number;
  hits: number;
  /** Seconds until it is a tree again. 0: it stands. */
  t: number;
}
export interface Helper {
  id: string;
  role: "cutter" | "fisher" | "carrier" | "seller";
  x: number;
  y: number;
  load: Good[];
  path: number[];
  tree: number;
  from: string;
  to: string;
  t: number;
  /** For the drawing: how it moves. */
  vx: number;
  vy: number;
  busy: boolean;
  /** How often he goes out before the next fish. */
  fed?: number;
}
export interface Bear {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mood: "prowl" | "eat" | "home";
  t: number;
  ate: number;
  den: number;
  path: number[];
  goal: string;
}
export interface Guest {
  want: Good;
  n: number;
  got: number;
  /** Below 0: still on the way. */
  t: number;
  who: number;
}
export interface Thing {
  id: number;
  good: Good;
  x: number;
  y: number;
  t: number;
}
export type Event =
  | { is: "chop"; tree: number; by: string }
  | { is: "fell"; tree: number }
  | { is: "move"; good: Good; from: [number, number]; to: [number, number] | "hero" }
  | { is: "full" }
  | { is: "sold"; seat: number; coins: number }
  | { is: "coins"; n: number }
  | { is: "pay"; sign: string }
  | { is: "done"; sign: string }
  | { is: "made"; house: string }
  | { is: "knock"; n: number }
  | { is: "eat"; house: string }
  | { is: "boo"; bear: number; coins: number }
  | { is: "dusk" }
  | { is: "dawn" }
  | { is: "won" };
export interface State {
  t: number;
  seed: number;
  coins: number;
  plate: number;
  earned: number;
  paid: Record<string, number>;
  done: string[];
  hero: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    load: Good[];
    still: number;
    dizzy: number;
    swing: number;
    act: number;
  };
  houses: House[];
  trees: Tree[];
  holes: { x: number; y: number }[];
  /** Where families move in when the lantern burns. */
  homes: [number, number][];
  helpers: Helper[];
  bears: Bear[];
  dens: { x: number; y: number; shut: boolean; sign: string }[];
  guests: (Guest | null)[];
  gone: number[];
  /** Goods that have been on the counter. */
  seen: Good[];
  things: Thing[];
  next: number;
  /** Logs in the river: where they went in, and how far they have come. Only on a map with a mill. */
  river?: { from: string; d: number }[];
  lost: number;
  boos: number;
  over: boolean;
  events: Event[];
}
export interface World {
  c: Chart;
  w: number;
  h: number;
  land: string[];
  s: State;
  /** 1: nobody walks there. */
  solid: Uint8Array;
  spots: Record<string, [number, number]>;
}

const rnd = (s: State) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const none = (): Record<Good, number> => ({ log: 0, plank: 0, chair: 0, fish: 0, smoked: 0 });
export const SIZE: Record<Kind, [number, number]> = {
  shop: [4, 1],
  hut: [2, 2],
  fire: [1, 1],
  cutter: [2, 2],
  fisher: [2, 2],
  carrier: [2, 2],
  seller: [2, 2],
  saw: [3, 1],
  smoke: [2, 2],
  work: [3, 2],
  home: [2, 2],
  float: [2, 1],
  mill: [3, 1],
};
/** The building stands behind the place where one stands. */
export const houseAt = (id: string, kind: Kind, x: number, y: number): House => {
  const [w, h] = SIZE[kind];
  return {
    id,
    kind,
    x: x - Math.floor((w - 1) / 2),
    y: y - h,
    w,
    h,
    mx: x + (w % 2 ? 0.5 : 1),
    my: y + 0.5,
    mw: Math.max(0.9, w / 2),
    has: none(),
    out: 0,
    t: 0,
  };
};
export const nightOf = (t: number) => {
  const u = t % ROUND;
  return u < DAY ? 0 : u < DAY + DUSK ? (u - DAY) / DUSK : u < ROUND - 6 ? 1 : (ROUND - u) / 6;
};
export const isNight = (t: number) => t % ROUND >= DAY + DUSK;
const count = (w: World, tool: Tool) => w.c.signs.filter((q) => q.tool === tool && w.s.done.includes(q.id)).length;
export const cap = (w: World) => 8 + 6 * count(w, "basket");
export const hitsFor = (w: World) => Math.max(1, 3 - count(w, "axe"));
export const speedOf = (w: World) =>
  4.4 * (1 + 0.2 * count(w, "boots")) * (1 - 0.3 * Math.min(1, w.s.hero.load.length / cap(w)));
export const openAt = (w: World, x: number, y: number) => {
  const c = w.land[y]?.[x];
  return c === "a" || c === "=" || (!!c && w.s.done.some((d) => w.c.signs.find((q) => q.id === d)?.land === c));
};
/** A sign for a way over water. */
export const spans = (q: Sign) => !!q.planks || q.name.includes("bridge");
/** Water under land that is not there yet: a bridge, or ice. */
export const wet = (w: World, x: number, y: number) => {
  const q = w.c.signs.find((q) => q.land === w.land[y]?.[x]);
  return !!q && (spans(q) || q.name.includes("ice"));
};
/** What has to be brought to a sign. Null: coins. */
export const asks = (q: Sign): [Good, number] | null => q.goods ?? (q.planks ? ["plank", q.planks] : null);
/** The other one of a pair was taken. */
export const gone = (w: World, q: Sign) => !!q.or && w.s.done.includes(q.or);
/** That is there, or the other one of its pair: one is as good as the other for whatever comes after it. */
const there = (w: World, id: string) => w.s.done.includes(id) || w.c.signs.some((o) => o.id === id && gone(w, o));
/** What is still missing before the last sign turns up. */
export const missing = (w: World) => {
  const last = w.c.signs.find((q) => q.last)!;
  return w.c.signs.filter((q) => last.after?.includes(q.id) && !there(w, q.id));
};
/** Signs that stand there now. */
export const signsNow = (w: World) =>
  w.c.signs.filter((q) => {
    const [x, y] = w.spots[q.id];
    return (
      !w.s.done.includes(q.id) && !gone(w, q) && openAt(w, x, y) && (!q.after || [...q.after].every((a) => there(w, a)))
    );
  });
const build = (w: World) => {
  const { s } = w;
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) w.solid[y * w.w + x] = openAt(w, x, y) ? 0 : 1;
  for (const t of s.trees) if (!t.t) w.solid[t.y * w.w + t.x] = 1;
  for (const q of s.holes) w.solid[q.y * w.w + q.x] = 1;
  for (const q of s.houses)
    for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) w.solid[y * w.w + x] = 1;
};
const apply = (w: World, q: Sign) => {
  const { s } = w,
    [x, y] = w.spots[q.id];
  s.done.push(q.id);
  if (q.build) s.houses.push(houseAt(q.id, q.build, x, y));
  /* the first two are a welcome */
  if (w.c.hungry && q.build === "cutter") Object.assign(s.houses.at(-1)!, { eats: true }).has.fish = 2;
  if (q.build === "cutter" || q.build === "fisher" || q.build === "carrier" || q.build === "seller")
    s.helpers.push({
      id: q.id,
      role: q.build,
      x: x + 0.5,
      y: y + 0.5,
      load: [],
      path: [],
      tree: -1,
      from: "",
      to: "",
      t: 0,
      vx: 0,
      vy: 0,
      busy: false,
    });
  if (q.last) {
    s.homes.forEach(([x, y], i) => s.houses.push(houseAt("home" + i, "home", x, y)));
    s.trees = s.trees.filter(
      (t) => !s.houses.some((o) => t.x >= o.x && t.x < o.x + o.w && t.y >= o.y && t.y <= o.y + o.h),
    );
  }
  if (q.fence) for (const d of s.dens) if (d.sign === q.id) d.shut = true;
  build(w);
};
/** What was already paid for the other one of a pair comes back. */
const giveBack = (w: World, q: Sign) => {
  const o = w.c.signs.find((o) => o.id === q.or),
    n = (o && w.s.paid[o.id]) ?? 0;
  if (!o || !n) return;
  const want = asks(o),
    [x, y] = w.spots[o.id];
  delete w.s.paid[o.id];
  if (want) for (let i = 0; i < n; i++) drop(w.s, want[0], x + 0.5, y + 0.5);
  else w.s.coins += n;
};
export interface Kept {
  t: number;
  seed: number;
  coins: number;
  plate: number;
  earned: number;
  paid: Record<string, number>;
  done: string[];
  at: [number, number];
  load: Good[];
  seen: Good[];
  has: Record<string, [number[], number]>;
  lost: number;
  boos: number;
  /** Trips that are left until somebody is hungry again. */
  fed?: Record<string, number>;
}
export const begin = (c: Chart, seed = 1, kept?: Kept): World => {
  const land = c.rows.map((r) => r.split(" ")[0]),
    put = c.rows.map((r) => r.split(" ")[1] ?? ""),
    w = land[0].length,
    h = land.length,
    spots: World["spots"] = {};
  const s: State = {
    t: 0,
    seed,
    coins: 0,
    plate: 0,
    earned: 0,
    paid: {},
    done: [],
    hero: { x: 0, y: 0, vx: 0, vy: 0, load: [], still: 0, dizzy: 0, swing: 0, act: 0 },
    houses: [],
    trees: [],
    holes: [],
    homes: [],
    helpers: [],
    bears: [],
    dens: [],
    guests: Array(SEATS).fill(null),
    gone: Array.from({ length: SEATS }, (_, i) => 1 + i * 1.2),
    seen: ["log"],
    things: [],
    next: 1,
    lost: 0,
    boos: 0,
    over: false,
    events: [],
  };
  const W: World = { c, w, h, land, s, solid: new Uint8Array(w * h), spots };
  put.forEach((r, y) =>
    [...r].forEach((k, x) => {
      if (k === "T") s.trees.push({ x, y, hits: 0, t: 0 });
      else if (k === "O") s.holes.push({ x, y });
      else if (k === "h") s.homes.push([x, y]);
      else if (k === "S") s.houses.push(houseAt("shop", "shop", x, y));
      else if (k === "l") {
        s.houses.push(houseAt("mill", "mill", x, y));
        s.river = [];
      } else if (k === "H") s.houses.push(houseAt("hut", "hut", x, y));
      else if (k === "F") s.houses.push(houseAt("fire" + s.houses.length, "fire", x, y));
      else if (k === "@") [s.hero.x, s.hero.y] = [x + 0.5, y + 0.5];
      else if (k === "D") s.dens.push({ x, y, shut: false, sign: "" });
      else if (k !== "." && k !== undefined) spots[k] = [x, y];
    }),
  );
  /* a fence shuts the nearest way the bears come */
  for (const q of c.signs)
    if (q.fence) {
      const [x, y] = spots[q.id];
      s.dens.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)).sign = q.id;
    }
  if (c.sledge) shopOf(s).room = 60;
  build(W);
  if (kept) {
    for (const id of kept.done) {
      const q = c.signs.find((q) => q.id === id);
      if (q && !q.last && !s.done.includes(id) && !gone(W, q)) apply(W, q);
    }
    Object.assign(s, {
      t: kept.t,
      seed: kept.seed,
      coins: kept.coins,
      plate: kept.plate,
      earned: kept.earned,
      paid: { ...kept.paid },
      lost: kept.lost,
      boos: kept.boos,
    });
    [s.hero.x, s.hero.y] = kept.at;
    s.hero.load = kept.load.filter((k) => GOODS.includes(k)).slice(0, cap(W));
    s.seen = GOODS.filter((k) => k === "log" || kept.seen.includes(k));
    for (const q of s.houses) {
      const k = kept.has[q.id];
      if (k) {
        GOODS.forEach((g, i) => (q.has[g] = k[0][i]));
        q.out = k[1];
      }
    }
    for (const q of s.helpers) if (kept.fed?.[q.id]) q.fed = Math.min(MEAL, kept.fed[q.id]);
    build(W);
    clear(W);
  }
  return W;
};
export const keep = (w: World): Kept => {
  const { s } = w,
    /* whoever is hungry after a while and just puts something down has done this trip, and all of it counts */
    down = (q: House) => (q.eats && s.helpers.find((o) => o.id === q.id && o.busy)?.load.length) || 0,
    fed: Record<string, number> = {};
  for (const q of s.houses) {
    const n = (s.helpers.find((o) => o.id === q.id)?.fed ?? 0) - (down(q) ? 1 : 0);
    if (n > 0) fed[q.id] = n;
  }
  return {
    t: Math.round(s.t * 30) / 30,
    seed: s.seed >>> 0,
    coins: s.coins,
    plate: s.plate,
    earned: s.earned,
    paid: { ...s.paid },
    done: [...s.done],
    at: [Math.round(s.hero.x * 100) / 100, Math.round(s.hero.y * 100) / 100],
    load: [...s.hero.load],
    seen: [...s.seen],
    /* what is in the river will be at the mill by then */
    has: Object.fromEntries(
      s.houses.map((q) => [
        q.id,
        [GOODS.map((g) => q.has[g] + (q.kind === "mill" && g === "log" ? (s.river?.length ?? 0) : 0)), q.out + down(q)],
      ]),
    ),
    lost: s.lost,
    boos: s.boos,
    ...(Object.keys(fed).length ? { fed } : {}),
  };
};

/** All trees stand again after a break. The ones between the player and the counter are felled once more. */
const clear = (w: World) => {
  const { s } = w,
    m = s.hero,
    tree = (c: number) => s.trees.find((t) => !t.t && t.y * w.w + t.x === c && openAt(w, t.x, t.y)),
    fell = (c: number) => {
      const t = tree(c);
      if (!t) return;
      t.t = TREE.grow;
      w.solid[c] = 0;
    };
  fell(cellOf(w, m.x, m.y));
  if (canLeave(w)) return;
  const was = w.solid.slice(),
    shop = shopOf(s);
  for (const t of s.trees) if (openAt(w, t.x, t.y)) w.solid[t.y * w.w + t.x] = 0;
  const path = toHouse(w, shop, m.x, m.y);
  w.solid.set(was);
  path.forEach(fell);
};

/* ---------- walking ---------- */
export const solidAt = (w: World, x: number, y: number) => {
  const X = Math.floor(x),
    Y = Math.floor(y);
  return X < 0 || Y < 0 || X >= w.w || Y >= w.h || w.solid[Y * w.w + X] === 1;
};
const BODY = 0.27,
  /** How far from a tree one can chop it. */
  ARM = 1.32;
const hitsWall = (w: World, x: number, y: number) =>
  solidAt(w, x - BODY, y - BODY) ||
  solidAt(w, x + BODY, y - BODY) ||
  solidAt(w, x - BODY, y + BODY) ||
  solidAt(w, x + BODY, y + BODY);
/** Moves as far as it goes, and slides along what is in the way. */
export const walk = (w: World, b: { x: number; y: number }, dx: number, dy: number) => {
  const stuck = hitsWall(w, b.x, b.y);
  if (stuck || !hitsWall(w, b.x + dx, b.y)) b.x += dx;
  else if (!dy) {
    /* around a corner */
    const up = Math.floor(b.y - 0.5) + 0.5,
      to = Math.abs(up - b.y) < Math.abs(up + 1 - b.y) ? up : up + 1;
    if (!hitsWall(w, b.x + dx, to)) b.y += Math.sign(to - b.y) * Math.min(Math.abs(dx), Math.abs(to - b.y));
  }
  if (stuck || !hitsWall(w, b.x, b.y + dy)) b.y += dy;
  else if (!dx) {
    const up = Math.floor(b.x - 0.5) + 0.5,
      to = Math.abs(up - b.x) < Math.abs(up + 1 - b.x) ? up : up + 1;
    if (!hitsWall(w, to, b.y + dy)) b.x += Math.sign(to - b.x) * Math.min(Math.abs(dy), Math.abs(to - b.x));
  }
  b.x = Math.min(w.w - BODY, Math.max(BODY, b.x));
  b.y = Math.min(w.h - BODY, Math.max(BODY, b.y));
};
/** The cells to walk over, from near (x, y) to a cell for which `there` holds. Empty: there is no way, or it is here. */
export const way = (w: World, x: number, y: number, there: (c: number) => boolean): number[] => {
  const from = Math.floor(y) * w.w + Math.floor(x),
    back = new Int32Array(w.w * w.h).fill(-1),
    row = [from];
  back[from] = from;
  for (let i = 0; i < row.length; i++) {
    const c = row[i];
    if (there(c)) {
      const out: number[] = [];
      for (let q = c; q !== from; q = back[q]) out.push(q);
      return out.reverse();
    }
    const X = c % w.w;
    for (const d of [-w.w, w.w, X ? -1 : 0, X < w.w - 1 ? 1 : 0]) {
      const n = c + d;
      if (!d || n < 0 || n >= back.length || back[n] >= 0 || w.solid[n]) continue;
      back[n] = c;
      row.push(n);
    }
  }
  return [];
};
/** Whether the player can still get to the counter: with a full back he can't chop himself a way out. */
export const canLeave = (w: World) => {
  const { hero, houses } = w.s,
    shop = houses.find((q) => q.kind === "shop");
  if (!shop) return true;
  const there = (c: number) => near(shop, (c % w.w) + 0.5, Math.floor(c / w.w) + 0.5);
  return there(cellOf(w, hero.x, hero.y)) || way(w, hero.x, hero.y, there).length > 0;
};
export const cellOf = (w: World, x: number, y: number) => Math.floor(y) * w.w + Math.floor(x);
/** One step along a path. True: arrived. */
const follow = (w: World, b: { x: number; y: number; vx: number; vy: number; path: number[] }, v: number) => {
  if (!b.path.length) {
    b.vx = b.vy = 0;
    return true;
  }
  const c = b.path[0],
    tx = (c % w.w) + 0.5,
    ty = Math.floor(c / w.w) + 0.5,
    d = Math.hypot(tx - b.x, ty - b.y);
  if (d < 0.14) {
    b.path.shift();
    return !b.path.length;
  }
  b.vx = ((tx - b.x) / d) * v;
  b.vy = ((ty - b.y) / d) * v;
  b.x += b.vx * Math.min(DT, d / v);
  b.y += b.vy * Math.min(DT, d / v);
  /* something was built or grew in the way */
  if (w.solid[c]) b.path = [];
  return false;
};
export const near = (q: House, x: number, y: number) => Math.abs(x - q.mx) < q.mw && Math.abs(y - q.my) < 0.85;
export const onSign = (w: World, id: string, x: number, y: number) => {
  const [X, Y] = w.spots[id];
  return Math.abs(x - X - 0.5) < 0.75 && Math.abs(y - Y - 0.5) < 0.75;
};
const toHouse = (w: World, q: House, x: number, y: number) =>
  way(w, x, y, (c) => near(q, (c % w.w) + 0.5, Math.floor(c / w.w) + 0.5) && Math.abs((c % w.w) + 0.5 - q.mx) < 1);

/* ---------- what is where ---------- */
export const shopOf = (s: State) => s.houses[s.houses.findIndex((q) => q.kind === "shop")];
export const lit = (s: State) => s.houses.filter((q) => q.kind === "fire" && q.has.log > 0 && nightOf(s.t) > 0.3);
export const inLight = (s: State, x: number, y: number, r = LIGHT) =>
  lit(s).some((q) => Math.hypot(q.mx - x, q.y + 0.5 - y) < r);
export const takes = (q: House, g: Good) => {
  if (q.kind === "shop") return q.has[g] < (q.room ?? FULL);
  if (q.kind === "float") return g === "log" && q.has.log < 12;
  if (q.eats) return g === "fish" && q.has.fish < 6;
  if (q.kind === "fire") return g === "log" && q.has.log < FIREMAX;
  const m = MAKES[q.kind];
  return !!m && m.from === g && q.has[g] < 12;
};
export const gives = (q: House): Good | null =>
  q.kind === "cutter" ? "log" : q.kind === "fisher" ? "fish" : (MAKES[q.kind]?.to ?? null);
/** People on the road ask for logs, and for whatever they have ever seen on the counter. */
const known = (s: State): Good[] => GOODS.filter((g) => s.seen.includes(g));
const drop = (s: State, good: Good, x: number, y: number) =>
  s.things.push({ id: s.next++, good, x: x + (rnd(s) - 0.5) * 1.1, y: y + (rnd(s) - 0.5) * 0.9, t: 0 });

/** The forest he stands at and can't chop, when there is no tree in reach that he can: its land, "#" when it stays for ever. */
export const shutAt = (w: World): string => {
  const { hero: h, trees } = w.s;
  if (trees.some((t) => openAt(w, t.x, t.y) && Math.hypot(t.x + 0.5 - h.x, t.y + 0.5 - h.y) < ARM)) return "";
  let out = "";
  for (const [i, j] of [
    [0.55, 0],
    [-0.55, 0],
    [0, 0.55],
    [0, -0.55],
  ]) {
    const x = Math.floor(h.x + i),
      y = Math.floor(h.y + j),
      c = w.land[y]?.[x] ?? "#";
    if ("=~".includes(c) || openAt(w, x, y) || wet(w, x, y)) continue;
    /* forest that can be had is the better answer */
    if (!out || out === "#") out = c;
  }
  return out;
};
/** The sign that opens this land. Null: nothing will. */
export const opens = (w: World, land: string) => w.c.signs.find((q) => q.land === land && !gone(w, q)) ?? null;

/** What he is told there, and the sign that opens it if it stands there already. */
export const whyShut = (w: World, land: string): { word: string; sign: Sign | null } => {
  const q = opens(w, land);
  if (!q) return { word: t("Nobody chops here. This forest stays."), sign: null };
  if (!signsNow(w).includes(q)) return { word: t("This forest isn't yours yet. Its sign comes later."), sign: null };
  return { word: t("This forest isn't yours yet. The sign “{name}” opens it.", { name: t(q.name) }), sign: q };
};

/* ---------- one step ---------- */
const hero = (w: World, ix: number, iy: number) => {
  const { s } = w,
    m = s.hero,
    l = Math.hypot(ix, iy);
  if (m.dizzy > 0) {
    m.dizzy -= DT;
    ix = iy = 0;
  }
  const v = speedOf(w) * Math.min(1, l),
    k = l > 0.08 && m.dizzy <= 0 ? v / l : 0,
    ax = m.x,
    ay = m.y;
  if (k) walk(w, m, ix * k * DT, iy * k * DT);
  m.vx = (m.x - ax) / DT;
  m.vy = (m.y - ay) / DT;
  m.still = k ? Math.max(0, m.still - DT * 3) : Math.min(1, m.still + DT);
  /* the next tree in reach */
  m.swing = Math.max(0, m.swing - DT);
  if (m.swing <= 0 && m.dizzy <= 0 && m.load.length < cap(w)) {
    let best = -1,
      d = ARM;
    s.trees.forEach((t, i) => {
      const q = Math.hypot(t.x + 0.5 - m.x, t.y + 0.5 - m.y);
      if (!t.t && q < d && openAt(w, t.x, t.y)) [best, d] = [i, q];
    });
    if (best >= 0) {
      m.swing = 0.36;
      chop(w, best, "hero", hitsFor(w));
    } else {
      const q = s.holes.find((q) => openAt(w, q.x, q.y) && Math.hypot(q.x + 0.5 - m.x, q.y + 0.5 - m.y) < 1.4);
      if (q && !k) {
        m.swing = 0.62;
        m.load.push("fish");
        s.events.push({ is: "move", good: "fish", from: [q.x + 0.5, q.y + 0.5], to: "hero" });
      }
    }
  }
  /* what lies around */
  if (m.dizzy <= 0)
    s.things = s.things.filter((t) => {
      if (t.t < 0.35 || m.load.length >= cap(w) || Math.hypot(t.x - m.x, t.y - m.y) > 1.5) return true;
      m.load.push(t.good);
      s.events.push({ is: "move", good: t.good, from: [t.x, t.y], to: "hero" });
      return false;
    });
  m.act -= DT;
  if (m.act > 0 || m.dizzy > 0) return;
  /* only somebody who stops there means it */
  const stop = l < 0.08 || Math.hypot(m.vx, m.vy) < 0.4;
  if (!stop) return;
  for (const q of s.houses) {
    if (!near(q, m.x, m.y)) continue;
    let i = m.load.length - 1;
    while (i >= 0 && !takes(q, m.load[i])) i--;
    if (i >= 0) {
      const [g] = m.load.splice(i, 1);
      q.has[g]++;
      m.act = 0.07;
      s.events.push({ is: "move", good: g, from: [m.x, m.y - 0.8], to: [q.x + q.w / 2, q.y + q.h / 2] });
      return;
    }
    const g = gives(q);
    if (g && q.out > 0 && m.load.length < cap(w)) {
      q.out--;
      m.load.push(g);
      m.act = 0.07;
      s.events.push({ is: "move", good: g, from: [q.mx, q.my - 0.6], to: "hero" });
      return;
    }
    if (q.kind === "shop" && s.plate > 0) {
      const n = Math.max(1, Math.ceil(s.plate / 6));
      s.plate -= n;
      s.coins += n;
      m.act = 0.05;
      s.events.push({ is: "coins", n });
      return;
    }
  }
  for (const q of signsNow(w)) {
    if (!onSign(w, q.id, m.x, m.y)) continue;
    const paid = s.paid[q.id] ?? 0;
    const want = asks(q);
    if (want) {
      const i = m.load.lastIndexOf(want[0]);
      if (i < 0) continue;
      m.load.splice(i, 1);
      s.paid[q.id] = paid + 1;
      m.act = 0.08;
      s.events.push({
        is: "move",
        good: want[0],
        from: [m.x, m.y - 0.8],
        to: [w.spots[q.id][0] + 0.5, w.spots[q.id][1] + 0.5],
      });
    } else {
      if (!s.coins) continue;
      const n = Math.min(s.coins, q.price - paid, Math.max(1, Math.ceil(q.price / 34)));
      s.coins -= n;
      s.paid[q.id] = paid + n;
      m.act = 0.034;
    }
    s.events.push({ is: "pay", sign: q.id });
    if (s.paid[q.id] >= (want?.[1] ?? q.price)) {
      apply(w, q);
      giveBack(w, q);
      m.act = 0.5;
      s.events.push({ is: "done", sign: q.id });
      if (q.last) {
        s.over = true;
        s.events.push({ is: "won" });
      }
    }
    return;
  }
};
const chop = (w: World, i: number, by: string, need: number) => {
  const t = w.s.trees[i];
  t.hits++;
  w.s.events.push({ is: "chop", tree: i, by });
  if (t.hits < need) return false;
  t.hits = 0;
  t.t = TREE.grow * (0.85 + rnd(w.s) * 0.4);
  w.solid[t.y * w.w + t.x] = 0;
  w.s.events.push({ is: "fell", tree: i });
  if (by === "hero") for (let k = 0; k < TREE.logs; k++) drop(w.s, "log", t.x + 0.5, t.y + 0.5);
  return true;
};
const houses = (w: World) => {
  const { s } = w;
  for (const q of s.houses) {
    const m = MAKES[q.kind];
    if (m) {
      if (q.has[m.from] >= m.need && q.out < OUT) {
        q.t += DT;
        if (q.t >= m.time) {
          q.t = 0;
          q.has[m.from] -= m.need;
          q.out++;
          s.events.push({ is: "made", house: q.id });
        }
      } else q.t = 0;
    }
    if (q.kind === "fire" && q.has.log > 0 && nightOf(s.t) > 0.3) {
      q.t += DT;
      if (q.t >= LOGTIME) {
        q.t = 0;
        q.has.log--;
      }
    }
  }
};
/** The cells of the river from a float to the mill. */
const streams = new WeakMap<Chart, Record<string, number[]>>();
export const streamOf = (w: World, id: string): number[] => {
  const all = streams.get(w.c) ?? {};
  streams.set(w.c, all);
  if (all[id]) return all[id];
  const wetAt = (c: number) => {
      const l = w.land[Math.floor(c / w.w)]?.[c % w.w];
      return l === "~" || w.c.signs.some((q) => q.land === l && spans(q));
    },
    beside = (q: House) =>
      Array.from({ length: w.w * w.h }, (_, c) => c)
        .filter(wetAt)
        .sort(
          (a, b) =>
            Math.hypot((a % w.w) + 0.5 - q.mx, Math.floor(a / w.w) - q.y) -
            Math.hypot((b % w.w) + 0.5 - q.mx, Math.floor(b / w.w) - q.y),
        )[0],
    from = beside(w.s.houses.find((q) => q.id === id)!),
    to = beside(w.s.houses.find((q) => q.kind === "mill")!),
    dry = { ...w, solid: w.solid.map((_, c) => (wetAt(c) ? 0 : 1)) };
  return (all[id] = [from, ...way(dry, (from % w.w) + 0.5, Math.floor(from / w.w) + 0.5, (c) => c === to)]);
};
const river = (w: World) => {
  const { s } = w;
  if (!s.river) return;
  const mill = s.houses.find((q) => q.kind === "mill")!;
  for (const q of s.houses) {
    if (q.kind !== "float") continue;
    q.t -= DT;
    if (q.t > 0 || !q.has.log || mill.has.log + s.river.length >= PIER) continue;
    q.t = 0.3;
    q.has.log--;
    s.river.push({ from: q.id, d: 0 });
  }
  s.river = s.river.filter((o) => {
    o.d += FLOW * DT;
    if (o.d < streamOf(w, o.from).length - 1) return true;
    mill.has.log++;
    return false;
  });
};
/** Where the sledge is: 0 away, 1 in front of the counter. */
export const sledgeAt = (w: World) => {
  const u = w.s.t % ROUND;
  return !w.c.sledge || u < DAY - 3 || u > DAY + DUSK + 3
    ? 0
    : u < DAY
      ? (u - DAY + 3) / 3
      : u > DAY + DUSK
        ? 1 - (u - DAY - DUSK) / 3
        : 1;
};
const sledge = (w: World) => {
  const { s } = w,
    shop = shopOf(s);
  shop.t -= DT;
  if (sledgeAt(w) < 1 || shop.t > 0) return;
  const g = [...GOODS].sort((a, b) => PRICE[b] - PRICE[a]).find((g) => shop.has[g] > 0);
  if (!g) return;
  shop.t = 0.07;
  shop.has[g]--;
  s.plate += PRICE[g];
  s.earned += PRICE[g];
  s.events.push({ is: "move", good: g, from: [shop.x + shop.w / 2, shop.y + 0.3], to: seatAt(shop, 1.5) });
};
const trade = (w: World) => {
  const { s } = w,
    shop = shopOf(s),
    there = near(shop, s.hero.x, s.hero.y) || s.helpers.some((q) => q.role === "seller" && q.busy);
  for (const g of GOODS) if (shop.has[g] > 0 && !s.seen.includes(g)) s.seen.push(g);
  if (w.c.sledge) return sledge(w);
  if (snowedIn(w)) return;
  for (let i = 0; i < SEATS; i++) {
    const g = s.guests[i];
    if (!g) {
      s.gone[i] -= DT;
      if (s.gone[i] > 0) continue;
      const can = known(s),
        /* the good things are asked for more often, and nobody asks for what already two are waiting for */
        w8 = can.map(
          (k) =>
            (s.guests.filter((q) => q?.want === k).length > 1 ? 0.1 : k === "log" ? 1 : 1.5) * (shop.has[k] ? 1.6 : 1),
        ),
        all = w8.reduce((a, b) => a + b, 0);
      let r = rnd(s) * all,
        k = 0;
      while (k < can.length - 1 && (r -= w8[k]) > 0) k++;
      const want = can[k];
      s.guests[i] = {
        want,
        n: want === "chair" ? 1 : 2 + Math.floor(rnd(s) * 3),
        got: 0,
        t: -1.4,
        who: Math.floor(rnd(s) * 1e6),
      };
      continue;
    }
    g.t += DT;
    if (g.t < 0) continue;
    if (g.got >= g.n || (g.got && g.t > 40)) {
      /* whoever has waited long enough pays for what there was */
      const coins = g.got * PRICE[g.want];
      s.plate += coins;
      s.earned += coins;
      s.events.push({ is: "sold", seat: i, coins });
      s.guests[i] = null;
      s.gone[i] = 0.5 + rnd(s) * 0.7;
    } else if (g.t > 26 && !g.got) {
      /* somebody else has it, maybe */
      s.guests[i] = null;
      s.gone[i] = 0.6;
    } else if (there && shop.has[g.want] > 0 && g.t > 0.14 * (g.got + 1)) {
      shop.has[g.want]--;
      g.got++;
      s.events.push({ is: "move", good: g.want, from: [shop.x + shop.w / 2, shop.y + 0.3], to: seatAt(shop, i) });
    }
  }
};
/** Snow lies on the road, and nobody comes. */
export const snowedIn = (w: World) => w.c.signs.some((q) => q.road && !w.s.done.includes(q.id));
export const seatAt = (shop: House, i: number): [number, number] => [shop.x + 0.5 + i, shop.y - 0.55];

/* ---------- helpers ---------- */
const HANDS = { cutter: 4, fisher: 4, carrier: 7, seller: 0 };
const helpers = (w: World) => {
  const { s } = w;
  for (const q of s.helpers) {
    const own = s.houses.find((b) => b.id === q.id)!;
    q.t -= DT;
    if (q.role === "seller") {
      const shop = shopOf(s);
      if (q.busy) continue;
      if (!q.path.length) q.path = toHouse(w, shop, q.x, q.y);
      if (follow(w, q, 2.6) && near(shop, q.x, q.y)) q.busy = true;
    } else if (q.role === "cutter" || q.role === "fisher") {
      const good = gives(own)!;
      if (q.load.length >= HANDS[q.role]) {
        /* home with it */
        if (near(own, q.x, q.y)) {
          q.path = [];
          q.vx = q.vy = 0;
          if (q.t <= 0 && own.out < OUT + 4) {
            q.load.pop();
            own.out++;
            q.t = 0.1;
            s.events.push({ is: "move", good, from: [q.x, q.y - 0.7], to: [own.mx, own.my - 0.5] });
            if (!q.load.length) {
              q.tree = -1;
              if (q.fed) q.fed--;
            } else q.busy = true;
          }
          if (!q.load.length) q.busy = false;
          continue;
        }
        if (!q.path.length) q.path = toHouse(w, own, q.x, q.y);
        follow(w, q, 2.5);
        continue;
      }
      if (q.busy && near(own, q.x, q.y) && q.load.length) {
        if (q.t <= 0 && own.out < OUT + 4) {
          q.load.pop();
          own.out++;
          q.t = 0.1;
          s.events.push({ is: "move", good, from: [q.x, q.y - 0.7], to: [own.mx, own.my - 0.5] });
          if (!q.load.length) {
            q.busy = false;
            if (q.fed) q.fed--;
          }
        }
        continue;
      }
      if (own.out >= OUT + 4) continue;
      if (own.eats && !q.load.length && !q.fed) {
        /* nobody works hungry: he sits at home until there is fish */
        if (!near(own, q.x, q.y)) {
          if (!q.path.length) q.path = toHouse(w, own, q.x, q.y);
          follow(w, q, 2.5);
          continue;
        }
        q.path = [];
        q.vx = q.vy = 0;
        if (!own.has.fish) continue;
        own.has.fish--;
        q.fed = MEAL;
      }
      if (q.role === "cutter") {
        const t = s.trees[q.tree];
        if (!t || t.t) {
          /* nothing stands there: no need to look for a way */
          if (!s.trees.some((t) => !t.t && openAt(w, t.x, t.y))) {
            q.path = [];
            q.tree = -1;
            continue;
          }
          q.path = way(w, q.x, q.y, (c) => {
            const i = s.trees.findIndex(
              (t, i) =>
                !t.t &&
                openAt(w, t.x, t.y) &&
                Math.abs((c % w.w) - t.x) + Math.abs(Math.floor(c / w.w) - t.y) === 1 &&
                !s.helpers.some((o) => o !== q && o.tree === i),
            );
            if (i >= 0) q.tree = i;
            return i >= 0;
          });
          if (!s.trees[q.tree] || s.trees[q.tree].t) q.tree = -1;
          continue;
        }
        if (follow(w, q, 2.5) && q.t <= 0) {
          if (Math.hypot(t.x + 0.5 - q.x, t.y + 0.5 - q.y) > 1.3) q.tree = -1;
          else {
            q.t = 0.62;
            if (chop(w, q.tree, q.id, 3)) {
              for (let k = 0; k < TREE.logs && q.load.length < 4; k++) q.load.push("log");
              if (q.load.length < 4) q.load.push("log");
              q.tree = -1;
            }
          }
        }
      } else {
        const hole = (c: number) =>
          s.holes.some(
            (o) => openAt(w, o.x, o.y) && Math.abs((c % w.w) - o.x) + Math.abs(Math.floor(c / w.w) - o.y) === 1,
          );
        if (!q.path.length && !hole(cellOf(w, q.x, q.y))) q.path = way(w, q.x, q.y, hole);
        if (follow(w, q, 2.5) && q.t <= 0 && hole(cellOf(w, q.x, q.y))) {
          q.t = 1.15;
          q.load.push("fish");
        }
      }
    } else carry(w, q);
  }
};
const carry = (w: World, q: Helper) => {
  const { s } = w;
  if (!q.to) {
    if (q.t > 0) return;
    q.t = 0.5;
    let best = 0;
    const late = s.t % ROUND > DAY * 0.6;
    for (const a of s.houses) {
      const g = gives(a);
      if (!g || a.out < 2) continue;
      for (const b of s.houses) {
        if (b === a || !takes(b, g)) continue;
        if (b.kind === "fire" && !late) continue;
        if (s.helpers.some((o) => o !== q && o.role === "carrier" && o.from === a.id && o.to === b.id)) continue;
        const waits = s.guests.filter((o) => o?.want === g).length,
          n = Math.min(a.out, HANDS.carrier),
          far = Math.hypot(a.mx - q.x, a.my - q.y) + Math.hypot(a.mx - b.mx, a.my - b.my),
          need =
            b.kind === "shop"
              ? (b.has[g] < 5 ? 1 + waits * 0.5 : 6 / (b.has[g] + 4)) * PRICE[g]
              : b.kind === "fire"
                ? 14
                : b.has[g] < 5
                  ? 9
                  : 4,
          v = (n * need) / (far + 6);
        if (v > best) {
          best = v;
          q.from = a.id;
          q.to = b.id;
        }
      }
    }
    if (!best) return;
    q.path = [];
  }
  const a = s.houses.find((b) => b.id === q.from)!,
    b = s.houses.find((b) => b.id === q.to)!,
    g = gives(a)!;
  if (!q.busy) {
    if (near(a, q.x, q.y)) {
      q.path = [];
      q.vx = q.vy = 0;
      if (q.t > 0) return;
      q.t = 0.09;
      if (q.load.length < HANDS.carrier && a.out > 0) {
        a.out--;
        q.load.push(g);
        s.events.push({ is: "move", good: g, from: [a.mx, a.my - 0.5], to: [q.x, q.y - 0.7] });
      } else if (q.load.length) q.busy = true;
      else q.to = "";
      return;
    }
    if (!q.path.length) q.path = toHouse(w, a, q.x, q.y);
    follow(w, q, 2.7);
    return;
  }
  if (near(b, q.x, q.y)) {
    q.path = [];
    q.vx = q.vy = 0;
    if (q.t > 0) return;
    q.t = 0.09;
    if (q.load.length && takes(b, g)) {
      q.load.pop();
      b.has[g]++;
      s.events.push({ is: "move", good: g, from: [q.x, q.y - 0.7], to: [b.x + b.w / 2, b.y + b.h / 2] });
    } else if (q.load.length) {
      /* no room any more: to the shop, or lay it back */
      const shop = shopOf(s);
      if (b !== shop && takes(shop, g)) q.to = "shop";
      else {
        a.out += q.load.length;
        q.load = [];
      }
      q.path = [];
    }
    if (!q.load.length) {
      q.busy = false;
      q.to = "";
    }
    return;
  }
  if (!q.path.length) q.path = toHouse(w, b, q.x, q.y);
  follow(w, q, 2.5);
};

/* ---------- bears ---------- */
const bears = (w: World) => {
  const { s } = w,
    u = s.t % ROUND,
    m = s.hero;
  if (u >= DAY + DUSK && u - DT < DAY + DUSK)
    s.dens.forEach((d, i) => {
      if (!d.shut && openAt(w, d.x, d.y))
        s.bears.push({
          id: s.next++,
          x: d.x + 0.5,
          y: d.y + 0.5,
          vx: 0,
          vy: 0,
          mood: "prowl",
          t: 1 + i * 2.5,
          ate: 0,
          den: i,
          path: [],
          goal: "",
        });
    });
  for (const b of s.bears) {
    const home = s.dens[b.den];
    if (u < DAY && b.mood !== "home") goHome(w, b);
    if (b.mood !== "home" && inLight(s, b.x, b.y)) goHome(w, b);
    b.t -= DT;
    if (b.mood === "home") {
      if (follow(w, b, 4.4)) {
        if (Math.hypot(b.x - home.x - 0.5, b.y - home.y - 0.5) < 0.6) b.mood = "eat";
        else goHome(w, b);
        if (b.mood === "eat") b.ate = 99;
      }
      continue;
    }
    if (b.t > 0) {
      b.vx = b.vy = 0;
      continue;
    }
    /* once is enough: a bear that has eaten goes home */
    if (b.mood === "eat" && b.ate >= 4) {
      goHome(w, b);
      continue;
    }
    const d = Math.hypot(m.x - b.x, m.y - b.y);
    /* empty hands and an axe: nobody argues with that */
    if (d < 1.25 && m.dizzy <= 0) {
      if (!m.load.length) {
        const n = 10 + 5 * Math.floor(s.t / ROUND);
        s.coins += n;
        s.earned += n;
        s.boos++;
        s.events.push({ is: "boo", bear: b.id, coins: n });
        goHome(w, b);
      } else {
        s.events.push({ is: "knock", n: m.load.length });
        s.lost++;
        const eats = Math.min(2, m.load.length);
        m.load.splice(-eats);
        for (const g of m.load) {
          drop(s, g, m.x, m.y);
          const t = s.things.at(-1)!;
          t.x += (rnd(s) - 0.5) * 1.4;
          t.y += (rnd(s) - 0.5) * 1.2;
        }
        m.load = [];
        m.dizzy = 1;
        b.mood = "eat";
        b.ate = 9;
        b.t = 2.2;
      }
      continue;
    }
    if (b.mood === "eat") {
      const q = s.houses.find((o) => o.id === b.goal);
      if (q && b.ate < 4) {
        const g = q.kind === "shop" ? GOODS.filter((g) => q.has[g] > 0).at(-1) : null;
        if (g || (gives(q) && q.out > 0)) {
          if (g) q.has[g]--;
          else q.out--;
          b.ate++;
          b.t = 1.3;
          s.events.push({ is: "eat", house: q.id });
          continue;
        }
      }
      b.mood = "prowl";
      continue;
    }
    /* towards a pile on somebody's back, or whatever lies in front of a house */
    const dark = (x: number, y: number) => !inLight(s, x, y, LIGHT + 0.5);
    if (m.load.length && d < 6.5 && dark(m.x, m.y)) {
      if (b.goal !== "hero" || !b.path.length) {
        b.goal = "hero";
        const c = cellOf(w, m.x, m.y);
        b.path = way(w, b.x, b.y, (q) => q === c).slice(0, 3);
      }
      follow(w, b, 3.05);
      continue;
    }
    const q = s.houses.find((o) => o.id === b.goal);
    if (q && !b.path.length && near(q, b.x, b.y)) {
      b.mood = "eat";
      b.t = 0.8;
      continue;
    }
    if (!b.path.length) {
      const food = s.houses.filter(
        (o) => dark(o.mx, o.my) && (o.kind === "shop" ? GOODS.some((g) => o.has[g] > 0) : gives(o) && o.out > 1),
      );
      food.sort((a, c) => Math.hypot(a.mx - b.x, a.my - b.y) - Math.hypot(c.mx - b.x, c.my - b.y));
      b.goal = food[0]?.id ?? "";
      if (food[0]) b.path = toHouse(w, food[0], b.x, b.y);
      else {
        const x = Math.floor(rnd(s) * w.w),
          y = Math.floor(rnd(s) * w.h);
        b.path = w.solid[y * w.w + x] ? [] : way(w, b.x, b.y, (c) => c === y * w.w + x).slice(0, 6);
        b.t = 0.4;
      }
    }
    follow(w, b, 2.2);
  }
  s.bears = s.bears.filter((b) => b.ate < 99);
};
const goHome = (w: World, b: Bear) => {
  const d = w.s.dens[b.den];
  b.mood = "home";
  b.goal = "";
  b.path = way(w, b.x, b.y, (c) => c === d.y * w.w + d.x);
  if (!b.path.length) b.path = [d.y * w.w + d.x];
};

export const step = (w: World, ix: number, iy: number) => {
  const { s } = w;
  if (s.over) return;
  const was = s.t % ROUND;
  s.t += DT;
  const u = s.t % ROUND;
  if (was < DAY && u >= DAY) s.events.push({ is: "dusk" });
  if (u < was) s.events.push({ is: "dawn" });
  hero(w, ix, iy);
  if (s.over) return;
  houses(w);
  river(w);
  trade(w);
  helpers(w);
  bears(w);
  for (const t of s.things) t.t += DT;
  s.things = s.things.filter((t) => t.t < 45);
  s.trees.forEach((t) => {
    if (!t.t) return;
    t.t -= DT;
    if (t.t > 0) return;
    /* not through somebody's feet */
    const on = (b: { x: number; y: number }) => Math.abs(b.x - t.x - 0.5) < 0.85 && Math.abs(b.y - t.y - 0.5) < 0.85;
    if (on(s.hero) || s.helpers.some(on) || s.bears.some(on)) {
      t.t = 1;
      return;
    }
    t.t = 0;
    const c = t.y * w.w + t.x;
    w.solid[c] = 1;
    /* and it never closes the player's last way out */
    if (!canLeave(w)) {
      t.t = 1;
      w.solid[c] = 0;
    }
  });
};
export const starsFor = (c: Chart, t: number) => (Math.floor(t) <= c.par[0] ? 3 : Math.floor(t) <= c.par[1] ? 2 : 1);
/** The village at the end of the day. */
export const finished = (c: Chart): World => {
  const w = begin(c);
  for (const q of c.signs) if (!gone(w, q)) apply(w, q);
  return w;
};
