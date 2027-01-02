// The rules, with no drawing in here. Fixed steps of 1/60 s and a seeded random number, so a game replays the same on every device.
import { MAPS, type Build, type MapDef } from "./maps";
export { MAPS };
export const DT = 1 / 60,
  BASE_S = 3.4,
  HALF = 1.35,
  LIMX = 8.6;

export const FOES: Record<
  string,
  { hp: number; dmg: number; rate: number; speed: number; reach: number; coin: number; r: number; need: number }
> = {
  grunt: { hp: 11, dmg: 2, rate: 0.9, speed: 1.75, reach: 0.8, coin: 5, r: 0.3, need: 1 },
  runner: { hp: 6, dmg: 1.5, rate: 0.6, speed: 3.4, reach: 0.8, coin: 4, r: 0.26, need: 0.8 },
  archer: { hp: 9, dmg: 2.4, rate: 1.4, speed: 1.6, reach: 4.6, coin: 7, r: 0.3, need: 1.4 },
  thief: { hp: 9, dmg: 0, rate: 1, speed: 3.1, reach: 0, coin: 6, r: 0.28, need: 1 },
  brute: { hp: 60, dmg: 7, rate: 1.5, speed: 1.2, reach: 1.15, coin: 28, r: 0.62, need: 5 },
  boss: { hp: 520, dmg: 16, rate: 1.7, speed: 0.95, reach: 1.7, coin: 60, r: 1.05, need: 30 },
};
export const INFO: Record<Build, { name: string; cost: number[]; does: string[] }> = {
  barracks: { name: "Barracks", cost: [45, 110, 230], does: ["Sends soldiers", "Faster soldiers", "Knights too"] },
  tower: { name: "Archer tower", cost: [60, 130, 260], does: ["Shoots and heals", "Stronger arrows", "Fire arrows"] },
  cannon: { name: "Cannon", cost: [110, 230], does: ["Breaks forts", "Bigger bang"] },
  bridge: { name: "Bridge", cost: [300], does: ["Opens the way, for them too"] },
  cart: { name: "Powder cart", cost: [150], does: ["Walk beside it to push it"] },
  wall: { name: "Wall", cost: [40, 80, 170], does: ["Blocks the path", "Stone wall", "Iron wall"] },
  mine: { name: "Gold mine", cost: [70, 150], does: ["Digs up coins", "Digs faster"] },
  smith: { name: "Smithy", cost: [90, 190, 340], does: ["Stronger army", "Even stronger army", "Strongest army"] },
};
export const SIEGE = 11;
/** Half of the river's width. */
export const RIVER = 1.7;
/** How quickly they get tougher still where a game can drag on: smaller is quicker. */
const DRAG = 9000;
/** Seconds until they notice that we have run dry. */
const SEEN = 60;
/** So many seconds with nothing one could pay for, since something was built or a fort fell, and the round is lost: in those that are still won it
    was never more than 126. */
export const DRY = 130;
/** How near one has to be to push the powder cart. */
export const PUSH = 2.4;
/** The cart: an orc nearer than `clear` in front of it stops it, `near` the fort it goes off and takes everybody within `blast`. */
export const CART = { speed: 1.6, hp: 150, clear: 1.7, blast: 2.8, near: 2.6 };
/** How far behind the river the orcs wait for the bridge. */
const GATHER = 7;
export const CREW = [8, 12, 16];
const BARRACKS = [2.7, 1.9, 1.4],
  ARROW = [4, 7.5, 13],
  RANGE = [6.2, 6.8, 7.4],
  BANG = [13, 26],
  WALL = [140, 340, 800],
  DIG = [3, 6],
  NEARER = [1, 1.35, 1.7, 1.7];
export const TUNE = {
  foes: 1,
  hp: 1,
  fort: 0.6,
  coin: 1.8,
  a: 3.6,
  p: 0.2,
  f: 1,
  t: 0.014,
  b: 0.7,
  ph: 0.18,
  pd: 0.14,
  pc: 0.08,
  late: 0.0008,
  sp: 1.25,
  cap: 1,
  smith: 0.14,
  armour: 0.45,
  tow: 1.25,
  sword: 0.1,
  siege: 1.8,
  heal: 2.5,
  raid: 1.35,
};

export interface Unit {
  id: number;
  mine: boolean;
  kind: string;
  s: number;
  o: number;
  x: number;
  y: number;
  px: number;
  py: number;
  hp: number;
  max: number;
  dmg: number;
  rate: number;
  reach: number;
  speed: number;
  r: number;
  cd: number;
  tgt: Unit | null;
  look: number;
  hit: number;
  swing: number;
  moving: boolean;
  face: number;
  dead: boolean;
  carry: number;
  off: number;
  home: number;
  way: number;
}
export interface Site {
  i: number;
  type: Build;
  x: number;
  y: number;
  bx: number;
  by: number;
  s: number;
  after: number;
  level: number;
  left: number;
  full: number;
  cd: number;
  hp: number;
  max: number;
  open: boolean;
  heap: number;
  n: number;
  hit: number;
  t: number;
  way: number;
  /** the other pad of the same place: only one of the two can be built */
  or: number;
  /** soldiers from here take turns between the two ways */
  both: boolean;
  gone: boolean;
}
export interface Fort {
  s: number;
  x: number;
  y: number;
  hp: number;
  max: number;
  cd: number;
  hit: number;
  down: boolean;
  i: number;
  way: number;
  /** a fort on wheels: how far it rolls towards the castle in a second */
  roll: number;
  held: number;
}
export interface Coin {
  id: number;
  x: number;
  y: number;
  v: number;
  t: number;
  fx: number;
  fy: number;
  heap: number;
}
export interface Shot {
  x: number;
  y: number;
  h: number;
  tx: number;
  ty: number;
  t: number;
  T: number;
  kind: "arrow" | "fire" | "ball" | "dart";
  dmg: number;
  u: Unit | null;
  r: number;
  fort?: Fort;
}
export type Event = [string, ...unknown[]];

/* ---------- the path ---------- */
export interface Path {
  pts: { x: number; y: number; nx: number; ny: number }[];
  len: number;
}
const GRID = 0.25;
export const makePath = (line: [number, number][]): Path => {
  const p = [line[0], ...line, line[line.length - 1]],
    raw: [number, number][] = [];
  for (let i = 1; i < p.length - 2; i++)
    for (let k = 0; k < 40; k++) {
      const t = k / 40,
        a = p[i - 1],
        b = p[i],
        c = p[i + 1],
        d = p[i + 2],
        f = (j: 0 | 1) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      raw.push([f(0), f(1)]);
    }
  raw.push(line[line.length - 1]);
  const pts: Path["pts"] = [];
  let need = 0,
    len = 0;
  for (let i = 1; i < raw.length; i++) {
    const [ax, ay] = raw[i - 1],
      [bx, by] = raw[i],
      l = Math.hypot(bx - ax, by - ay);
    if (!l) continue;
    while (need <= len + l) {
      const t = (need - len) / l;
      pts.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, nx: -(by - ay) / l, ny: (bx - ax) / l });
      need += GRID;
    }
    len += l;
  }
  return { pts, len: (pts.length - 1) * GRID };
};
export const at = (p: Path, s: number, o = 0) => {
  const f = Math.max(0, Math.min(p.pts.length - 1.001, s / GRID)),
    i = f | 0,
    t = f - i,
    a = p.pts[i],
    b = p.pts[i + 1];
  return {
    x: a.x + (b.x - a.x) * t + (a.nx + (b.nx - a.nx) * t) * o,
    y: a.y + (b.y - a.y) * t + (a.ny + (b.ny - a.ny) * t) * o,
  };
};
/** The nearest place on the path: how far along, and how far to the side. */
export const onto = (p: Path, x: number, y: number) => {
  let best = 1e9,
    k = 0;
  for (let i = 0; i < p.pts.length; i++) {
    const q = p.pts[i],
      d = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (d < best) {
      best = d;
      k = i;
    }
  }
  const q = p.pts[k];
  return { s: k * GRID, o: (x - q.x) * q.nx + (y - q.y) * q.ny, d: Math.sqrt(best) };
};

/** Which path a place belongs to: the nearest one. */
const nearestWay = (ways: Path[], x: number, y: number) => {
  let w = 0,
    d = 1e9;
  ways.forEach((p, i) => {
    const e = onto(p, x, y).d;
    if (e < d - 1e-6) {
      d = e;
      w = i;
    }
  });
  return w;
};
/** Puts every pad as near as possible to its place on the path, with room for the building behind it. */
export const placeSites = (def: MapDef, ways: Path[]) => {
  const taken: { x: number; y: number }[] = def.forts.map((f, i) => {
      const p = ways[def.fortWay?.[i] ?? 0],
        q = at(p, f * p.len - 1);
      return q;
    }),
    home = at(ways[0], BASE_S),
    top = Math.max(...def.line.map((l) => l[1]), ...(def.line2 ?? []).map((l) => l[1])),
    off = (x: number, y: number, d: number) => ways.every((p) => onto(p, x, y).d >= d),
    river = def.river && at(ways[0], def.river * ways[0].len),
    list: Site[] = [];
  for (const [type, f, after, more] of def.sites) {
    const path = ways[more?.way ?? 0],
      s = f * path.len,
      near = at(path, s),
      /* two pads side by side need room for both */ half = more?.or ? 1.25 : 0;
    let best = 1e9,
      bx = 0,
      by = 0;
    for (let x = -7.4 + half; x <= 7.4 - half; x += 0.4)
      for (let y = Math.max(0.6, near.y - 9); y <= Math.min(top - 1, near.y + 9); y += 0.4) {
        if (half) {
          if (!off(x - half, y, 2.35) || !off(x + half, y, 2.35)) continue;
        } else if (!off(x, y, 2.35)) continue;
        if (!off(x, y + 1.9, 2.25) || !off(x, y + 1, 2.2)) continue;
        /* the castle would hide anything right behind or beside it */
        if (Math.abs(x - home.x) < 3.7 && y < home.y + (Math.abs(x - home.x) < 2.6 ? 5 : 3.8) && y > home.y - 4)
          continue;
        if (river && y > river.y - 4.8 && y < river.y + RIVER + 1.2) continue;
        if (taken.some((t) => Math.hypot(t.x - x, (t.y - y) * (def.airy ? 0.68 : 0.85)) < 3.1 + half)) continue;
        const d = Math.hypot(x - near.x, y + 0.6 - near.y);
        if (d < best) {
          best = d;
          bx = x;
          by = y;
        }
      }
    if (more?.at) [bx, by, best] = [...more.at, 0];
    if (best > 11) throw new Error(`${def.id}: no room for ${type} ${list.length}`);
    taken.push({ x: bx, y: by });
    const one = (type: Build, x: number, or: number) =>
      list.push({
        i: list.length,
        type,
        x,
        y: by,
        bx,
        by: by + 1.9,
        s,
        after,
        level: 0,
        left: 0,
        full: 0,
        cd: 0,
        hp: 0,
        max: 0,
        open: false,
        heap: 0,
        n: 0,
        hit: 0,
        t: 0,
        way: more?.way ?? 0,
        or,
        both: !!more?.both,
        gone: false,
      });
    if (more?.or) {
      one(type, bx - half, list.length + 1);
      one(more.or, bx + half, list.length - 1);
    } else one(type, bx, -1);
  }
  if (river) {
    /* the pad of the bridge lies on the path itself, on our side */
    const s = def.river! * ways[0].len - RIVER - 1.5,
      q = at(ways[0], s);
    list.push({
      ...list[0],
      i: list.length,
      type: "bridge",
      x: q.x,
      y: q.y,
      bx: river.x,
      by: river.y,
      s: def.river! * ways[0].len,
      after: 0,
    });
  }
  return list;
};

/* ---------- the game ---------- */
export class Sim {
  def: MapDef;
  /** The first of the ways. Most maps have only this one. */
  path: Path;
  ways: Path[];
  /** Up to here two ways are one. */
  join = 0;
  /** The river, while there is one: how far along it is, and whether the bridge is done. */
  river: { s: number; x: number; y: number; open: boolean; since: number } | null = null;
  /** The powder cart, while there is one. `push` says whether somebody pushes it, `stop` whether an orc is in the way. */
  cart: { s: number; x: number; y: number; hp: number; push: boolean; stop: boolean; hit: number; site: Site } | null =
    null;
  /** Without gold from orcs: for how long there has been nothing left to pick up and nothing one could pay for. */
  broke = 0;
  /** The same since the last thing that was built and the last fort that fell, added up. */
  dry = 0;
  private whole = 1e9;
  /** How many carts were paid for, and how many of them went off on the way. */
  carts = 0;
  lost = 0;
  /** The hero as seen from every way. */
  private seen: { s: number; o: number; in: boolean }[] = [];
  private turn = 0;
  t = 0;
  purse: number;
  over: "" | "win" | "lose" = "";
  why = "";
  units: Unit[] = [];
  sites: Site[];
  forts: Fort[];
  coins: Coin[] = [];
  shots: Shot[] = [];
  events: Event[] = [];
  base = { hp: 220, max: 220, cd: 0, hit: -9, s: BASE_S, x: 0, y: 0 };
  hero: Unit;
  heroDown = 0;
  heroCalm = 9;
  move = { x: 0, y: 0 };
  pay = 0;
  paying: Site | null = null;
  /** A boat lands orcs behind the front. `warn` counts down while it comes in. */
  raid = { cd: 55, warn: 0, s: 0, x: 0, y: 0, side: 1, n: 0, way: 0 };
  wave = { cd: 7, n: 0 };
  front = 0;
  frontT = 0;
  bossOut = false;
  kills = 0;
  earned = 0;
  spent = 0;
  stolen = 0;
  private id = 0;
  private seed: number;
  /** `ad`: the staged scene of the fake ad. 30 coins, a pad that costs 180, and nobody guarding the path. */
  constructor(
    public map: number,
    public tries = 0,
    seed = 1,
    public ad = false,
  ) {
    this.def = MAPS[map];
    this.path = makePath(this.def.line);
    this.ways = this.def.line2 ? [this.path, makePath(this.def.line2)] : [this.path];
    if (this.ways[1]) {
      const [a, b] = this.ways;
      let i = 0;
      while (i < b.pts.length && i < a.pts.length && Math.hypot(a.pts[i].x - b.pts[i].x, a.pts[i].y - b.pts[i].y) < 1.2)
        i++;
      this.join = Math.max(0, i - 1) * GRID;
    }
    this.seed = seed * 7919 + map * 101;
    this.purse = Math.round(70 + 15 * this.def.power) + (this.def.purse ?? 0) + Math.min(6, tries) * 35;
    const b = at(this.path, this.base.s);
    this.base.x = b.x;
    this.base.y = b.y;
    const P = this.def.power;
    this.forts = this.def.forts.map((f, i) => {
      const way = this.def.fortWay?.[i] ?? 0,
        L = this.ways[way].len,
        s = Math.min(L - 1.2, f * L),
        q = at(this.ways[way], s),
        hp = (420 + 170 * i + 60 * P) * TUNE.fort * (this.def.fortHp?.[i] ?? 1);
      return {
        s,
        x: q.x,
        y: q.y,
        hp,
        max: hp,
        cd: 1,
        hit: 0,
        down: false,
        i,
        way,
        roll: this.def.roll?.[i] ?? 0,
        held: 0,
      };
    });
    this.sites = placeSites(this.def, this.ways);
    if (this.def.river) {
      const s = this.def.river * this.path.len,
        q = at(this.path, s);
      this.river = { s, x: q.x, y: q.y, open: false, since: 0 };
    }
    for (const s of this.sites) this.price(s);
    this.hero = this.unit(true, "hero", this.base.s + 2, 0, {
      hp: 70,
      dmg: 6,
      rate: 0.5,
      speed: 4.7,
      reach: 1.45,
      r: 0.36,
    });
    this.toWorld(this.hero);
    if (!ad) this.atHome();
    this.hero.px = this.hero.x;
    this.hero.py = this.hero.y;
    /* gold that lies about from the start, on our side of the river */
    for (let n = 0, k = 0; n < (this.def.gold ?? 0) && k < 900; k++) {
      const x = (this.rnd() - 0.5) * 15,
        y = 2 + this.rnd() * ((this.river?.y ?? 20) - 6);
      if (this.coins.some((c) => Math.hypot(c.x - x, c.y - y) < 1.6)) continue;
      if (this.sites.some((q) => Math.hypot(q.bx - x, q.by - y) < 1.7) || Math.hypot(b.x - x, b.y - y) < 3) continue;
      this.coin(x, y, 6);
      n++;
    }
    if (this.def.poor) this.strew(0);
    for (let i = 0; i < (ad ? 7 : 4); i++) this.soldier(this.base.s + (ad ? 6 : 2.5) + i * 0.5, false);
    if (ad) {
      this.purse = 30;
      this.base.hp = this.base.max = 60;
      const s = this.sites[1];
      s.left = s.full = 180;
      for (let i = 0; i < 34; i++) this.foe("grunt", 19 + i * 0.32);
      this.events.length = 0;
    }
  }
  /** Gold that lies about on the way to a fort, in small heaps. There is always as much as the island says, closer together where room is scarce. */
  private strew(i: number) {
    const from = i ? this.forts[i - 1].y + 1 : 2,
      to = this.forts[i].y - 2;
    for (let n = 0, k = 0; n < this.def.poor![i]; k++) {
      const x = (this.rnd() - 0.5) * 15,
        y = from + this.rnd() * (to - from);
      if (this.coins.some((c) => Math.hypot(c.x - x, c.y - y) < (k < 2000 ? 1.5 : 1))) continue;
      if (this.sites.some((q) => Math.hypot(q.bx - x, q.by - y) < 1.7)) continue;
      if (Math.hypot(this.base.x - x, this.base.y - y) < 3) continue;
      this.coins.push({ id: ++this.id, x, y, v: 10, t: 0, fx: x, fy: y, heap: 0 });
      n++;
    }
  }
  rnd() {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  emit(...e: Event) {
    if (this.events.length < 400) this.events.push(e);
  }
  /** How many soldiers of this barracks are alive. Each one can only keep so many. */
  crew(s: Site) {
    let n = 0;
    for (const u of this.units) if (u.home === s.i && !u.dead) n++;
    return n;
  }
  /** Smithies make everyone stronger. */
  strong() {
    return 1 + TUNE.smith * this.smith();
  }
  smith() {
    return this.sites.reduce((a, s) => a + (s.type === "smith" ? s.level : 0), 0);
  }
  /** The most expensive thing on the map right now is not always the best: nearer to the orcs costs more. */
  price(s: Site) {
    const c = INFO[s.type].cost;
    s.open =
      !s.gone &&
      (!s.after || this.forts[s.after - 1].down) &&
      s.level < c.length &&
      !(this.river && !this.river.open && s.type !== "bridge" && s.y > this.river.y);
    s.full = s.left = s.level < c.length ? Math.round((c[s.level] * NEARER[s.after]) / 5) * 5 : 0;
  }
  private unit(
    mine: boolean,
    kind: string,
    s: number,
    o: number,
    v: { hp: number; dmg: number; rate: number; speed: number; reach: number; r: number },
  ): Unit {
    return {
      id: ++this.id,
      mine,
      kind,
      s,
      o,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      max: v.hp,
      cd: 0,
      tgt: null,
      look: 0,
      hit: 0,
      swing: 0,
      moving: false,
      face: 0,
      dead: false,
      carry: 0,
      off: 0,
      home: -1,
      way: 0,
      ...v,
    };
  }
  private toWorld(u: Unit) {
    const p = at(this.ways[u.way], u.s, u.o);
    u.px = u.x;
    u.py = u.y;
    u.x = p.x;
    u.y = p.y;
  }
  soldier(s: number, knight: boolean, x?: number, y?: number, home = -1, way = this.pick(s)) {
    if (this.units.filter((u) => u.mine).length >= 75) return;
    const k = this.strong(),
      o = (this.rnd() - 0.5) * 2 * HALF * 0.8;
    const u = this.unit(
      true,
      knight ? "knight" : "soldier",
      s,
      o,
      knight
        ? { hp: 38 * k, dmg: 5 * k, rate: 0.85, speed: 1.9 * TUNE.sp, reach: 0.85, r: 0.36 }
        : { hp: 12 * k, dmg: 2.2 * k, rate: 0.85, speed: 2.1 * TUNE.sp, reach: 0.8, r: 0.3 },
    );
    u.home = home;
    u.way = way;
    this.toWorld(u);
    if (x !== undefined) {
      u.x = x;
      u.y = y!;
      u.off = 1;
    }
    u.px = u.x;
    u.py = u.y;
    this.units.push(u);
  }
  /** The first fort that still stands on a way, or its last one. */
  head(way: number) {
    let f = this.forts[0];
    for (const q of this.forts)
      if (q.way === way) {
        f = q;
        if (!q.down) break;
      }
    return f;
  }
  /** Where ways part, soldiers take turns, but nobody walks to a fort that has fallen. */
  private pick(s: number) {
    if (this.ways.length < 2) return 0;
    const w = this.turn++ % 2;
    return s > this.join && this.join > 4 ? 0 : this.wanted(w) ? w : 1 - w;
  }
  /** Is there anything left to fight for on this way? */
  private wanted(way: number) {
    if (this.bossOut) return this.units.some((u) => u.kind === "boss" && u.way === way);
    return !this.head(way).down;
  }
  /** Orcs get tougher with time, and quickly so when a game drags on. */
  age() {
    /* an iron gate stays shut however long one waits, and without gold nothing new comes: nobody should sit there for long */
    const { iron, poor, par } = this.def,
      late = Math.max(0, this.t - par * (iron ? 1.4 : 1.8));
    return this.t * TUNE.late + late * (iron || poor ? 0.01 + late / DRAG : 0.006);
  }
  foe(kind: string, s: number, o = (this.rnd() - 0.5) * 2 * HALF * 0.9, way = 0) {
    const f = FOES[kind],
      k = (1 + TUNE.ph * this.def.power + 0.08 * this.front + this.age()) * TUNE.hp,
      big = kind === "boss" ? 1 + 0.35 * this.def.power : 1;
    const u = this.unit(false, kind, s, o, {
      ...f,
      hp: f.hp * k * big,
      dmg: f.dmg * (1 + TUNE.pd * this.def.power + this.age() * 0.6),
    });
    u.way = way;
    this.toWorld(u);
    u.px = u.x;
    u.py = u.y;
    this.units.push(u);
    return u;
  }
  coin(x: number, y: number, v: number, heap = 0) {
    const R = this.river;
    if (R && Math.abs(y - R.y) < RIVER + 1.2) y = R.y + (y < R.y ? -1 : 1) * (RIVER + 1.2);
    v = Math.max(1, Math.round(v * TUNE.coin * (1 - TUNE.pc * this.def.power)));
    if (this.coins.length > 150) {
      let near = this.coins[0],
        d = 1e9;
      for (const c of this.coins) {
        const e = Math.hypot(c.x - x, c.y - y);
        if (e < d) {
          d = e;
          near = c;
        }
      }
      near.v += v;
      return;
    }
    const a = this.rnd() * 6.283,
      r = 0.3 + this.rnd() * 0.8;
    this.coins.push({
      id: ++this.id,
      x: Math.max(-LIMX, Math.min(LIMX, x + Math.cos(a) * r)),
      y: y + Math.sin(a) * r,
      v,
      t: 0,
      fx: x,
      fy: y,
      heap,
    });
  }
  /** Beside the castle: behind it nobody would see whom they steer. On the side towards the middle, or on the other one if a pad is there:
      nobody pays without having gone somewhere. */
  atHome() {
    const { x, y } = this.base,
      side = x > 0 ? -1 : 1,
      room = (q: number) => Math.min(2.4, ...this.sites.map((s) => Math.hypot(s.x - q, s.y - y - 0.3))),
      [best] = [3, 3.3]
        .flatMap((d) => [x + side * d, x - side * d])
        .filter((q) => Math.abs(q) < LIMX - 0.5)
        .sort((a, b) => room(b) - room(a));
    this.hero.x = best;
    this.hero.y = y + 0.3;
  }
  hurt(u: Unit, d: number, by = "") {
    if (u.dead) return;
    u.hp -= d;
    u.hit = 0.12;
    if (u.hp > 0) return;
    u.dead = true;
    if (u.kind === "hero") {
      this.heroDown = 4.5;
      const lost = Math.floor(this.purse * 0.3);
      this.purse -= lost;
      for (let v = lost; v > 0; v -= 10) this.coin(u.x, u.y, Math.min(10, v));
      this.emit("heroDown", u.x, u.y);
      return;
    }
    this.emit(u.mine ? "fall" : "kill", u, by);
    if (!u.mine) {
      this.kills++;
      let v = this.def.poor ? u.carry : FOES[u.kind].coin + u.carry;
      while (v > 0) {
        const c = Math.min(v, u.kind === "boss" ? 10 : 5);
        this.coin(u.x, u.y, c);
        v -= c;
      }
      if (u.kind === "boss") this.finish("win", "");
    }
  }
  finish(r: "win" | "lose", why: string) {
    if (this.over) return;
    this.over = r;
    this.why = why;
    this.emit("over", r);
  }
  private stepRaid(dt: number) {
    const r = this.raid;
    if (this.bossOut) return;
    if (r.warn > 0) {
      r.warn -= dt;
      if (r.warn <= 0) this.land();
      return;
    }
    r.cd -= dt;
    if (r.cd > 0) return;
    if (this.ways.length > 1) {
      r.way = this.rnd() < 0.5 ? 0 : 1;
      if (this.head(r.way).down) r.way = 1 - r.way;
    }
    const f = this.head(r.way),
      low = this.base.s + 9,
      high = Math.max(low + 1, f.s * 0.55);
    r.s = low + this.rnd() * (high - low);
    if (this.river && !this.river.open) r.s = Math.min(r.s, this.river.s - 5);
    const p = at(this.ways[r.way], r.s);
    r.side = p.x > 0 ? 1 : -1;
    r.x = r.side * (LIMX + 0.6);
    r.y = p.y;
    r.warn = 5;
    r.n++;
    this.emit("raid", r.x, r.y, r.side);
  }
  private land() {
    const r = this.raid,
      P = this.def.power;
    let points = (4 + 1.3 * P + 1.6 * this.front + r.n * 0.5) * TUNE.raid * Math.min(1, 0.4 + r.n * 0.2);
    if (this.def.raids) points *= this.def.raids;
    r.cd = 34;
    const fast = P > 0;
    this.emit("land", r.x, r.y);
    while (points > 0.2) {
      const kind = P > 1 && points > 5 && this.rnd() < 0.15 ? "brute" : fast && this.rnd() < 0.4 ? "runner" : "grunt";
      points -= FOES[kind].need;
      const u = this.foe(kind, r.s, undefined, r.way);
      u.x = u.px = r.x - r.side * this.rnd() * 1.2;
      u.y = u.py = r.y + (this.rnd() - 0.5) * 2.4;
      u.off = 1;
    }
  }
  private spawnWave() {
    const P = this.def.power,
      w = this.wave;
    w.n++;
    /* two ways take turns, until the fort on one of them has fallen */
    let way = this.ways.length > 1 ? w.n % 2 : 0;
    if (this.head(way).down) way = 1 - way;
    const f = this.ways.length > 1 ? this.head(way) : this.forts[this.front];
    if (!f) return;
    let points = (TUNE.a + TUNE.p * P + TUNE.f * this.front + this.t * TUNE.t) * TUNE.foes;
    if (this.def.waves) points *= this.def.waves;
    /* they see that we have run dry: a lost game is over soon, and a good army still has its chance */
    if (this.broke > SEEN) points *= 1 + (this.broke - SEEN) / 30;
    if (this.river && !this.river.open) points *= this.def.calm ?? 1;
    if (this.t < 50) points *= 0.6 + this.t / 125;
    if (w.n % 5 === 0) {
      points *= 1.6;
      this.emit("bigWave", f);
    }
    const kinds = this.def.foes.filter((k) => k[2] <= this.front),
      total = kinds.reduce((a, k) => a + k[1], 0);
    let guard = 0;
    while (points > 0.3 && guard++ < 40 && this.units.length < 190) {
      let r = this.rnd() * total,
        kind = kinds[0][0];
      for (const k of kinds) {
        r -= k[1];
        if (r <= 0) {
          kind = k[0];
          break;
        }
      }
      const need = FOES[kind].need;
      if (need > points + 0.6 && kind !== "grunt") kind = "grunt";
      points -= FOES[kind].need;
      this.foe(kind, f.s - 1.2 + this.rnd() * 1.6, undefined, way);
    }
    w.cd = 8.5;
  }

  step() {
    if (this.over) return;
    const dt = DT;
    this.t += dt;
    this.frontT += dt;
    this.stepHero(dt);
    this.stepSites(dt);
    this.stepUnits(dt);
    if (this.cart) this.stepCart(this.cart, dt);
    this.stepShots(dt);
    this.stepCoins(dt);
    if (this.def.poor && !this.bossOut) this.stepPurse(dt);
    const b = this.base;
    b.hit -= dt;
    b.cd -= dt;
    if (b.cd <= 0) {
      const u = this.nearest(b.x, b.y, 6.5);
      if (u) {
        b.cd = 0.9;
        this.shoot(b.x, b.y, 2.6, u, "arrow", 4 + this.def.power * 0.5, 0);
      }
    }
    for (const f of this.forts) {
      f.hit -= dt;
      if (f.down || f !== this.head(f.way)) continue;
      if (f.roll) this.rollFort(f, dt);
      f.cd -= dt;
      if (f.cd <= 0) {
        let best: Unit | null = null,
          d = 5.2;
        for (const u of this.units)
          if (u.mine && !u.dead) {
            const e = Math.hypot(u.x - f.x, u.y - f.y);
            if (e < d) {
              d = e;
              best = u;
            }
          }
        if (!this.heroDown && Math.hypot(this.hero.x - f.x, this.hero.y - f.y) < d) best = this.hero;
        if (best) {
          f.cd = 1.15;
          this.shoot(f.x, f.y, 2.8, best, "dart", 4.5 + this.def.power * 0.9, 0);
        }
      }
    }
    if (!this.ad) {
      this.wave.cd -= dt;
      if (this.wave.cd <= 0) this.spawnWave();
      this.stepRaid(dt);
    }
    this.units = this.units.filter((u) => !u.dead);
  }
  private stepPurse(dt: number) {
    const dry = !this.cart && !this.coins.length && !this.sites.some((s) => s.open && s.left <= this.purse),
      was = this.broke,
      left = this.forts.reduce((n, f) => n + f.hp, 0);
    /* whoever still brings a fort down has used the gold well */
    this.broke = dry && left >= this.whole ? was + dt : 0;
    if (dry) this.dry += dt;
    this.whole = left;
    if (was < 4 && this.broke >= 4) this.emit("broke");
    if (was < SEEN && this.broke >= SEEN) this.emit("seen");
  }
  /** The powder cart rolls while the hero is beside it and no orc stands in front of it. At the gate it goes off. */
  private stepCart(c: NonNullable<Sim["cart"]>, dt: number) {
    const f = this.forts[this.front];
    c.hit -= dt;
    c.push = c.stop = false;
    if (!f || f.down) return;
    if (c.hp <= 0) return this.bang(c);
    c.push = !this.heroDown && Math.hypot(this.hero.x - c.x, this.hero.y - c.y) < PUSH;
    c.stop = this.units.some((u) => !u.mine && !u.dead && !u.off && u.s > c.s - 0.3 && u.s - c.s < CART.clear);
    if (!c.push || c.stop) return;
    c.s += CART.speed * dt;
    const p = at(this.path, c.s);
    c.x = p.x;
    c.y = p.y;
    if (c.s > f.s - CART.near) this.bang(c, f);
  }
  /** It goes off: at the gate the fort falls, anywhere else it takes the orcs around it along. */
  private bang(c: NonNullable<Sim["cart"]>, f?: Fort) {
    this.cart = null;
    c.site.level = 0;
    if (!f) this.lost++;
    this.emit("cartBang", c.x, c.y, !!f);
    for (const u of this.units)
      if (!u.mine && !u.dead && Math.hypot(u.x - c.x, u.y - c.y) < CART.blast) this.hurt(u, 45, "ball");
    if (!f && !this.heroDown && Math.hypot(this.hero.x - c.x, this.hero.y - c.y) < CART.blast) this.hurt(this.hero, 45);
    if (f) {
      c.site.gone = true;
      this.hitFort(f, 1e5, true);
    }
    this.price(c.site);
  }
  /** A fort on wheels. Soldiers in front of it hold it back, a wall stops it until it breaks. */
  private rollFort(f: Fort, dt: number) {
    let n = 0;
    for (const u of this.units) if (u.mine && !u.dead && u.way === f.way && f.s - u.s < 2.6) n++;
    f.held = Math.min(0.75, n * 0.09);
    const wall = this.sites.find((s) => s.type === "wall" && s.level && s.way === f.way && f.s > s.s && f.s - s.s < 2);
    if (wall) {
      f.held = 1;
      wall.hp -= 26 * dt;
      wall.hit = 0.12;
      if (wall.hp <= 0) {
        wall.level = 0;
        this.price(wall);
        this.emit("wallDown", wall);
      }
    }
    f.s -= f.roll * (1 - f.held) * dt;
    if (f.s < this.base.s + 3) {
      f.s = this.base.s + 3;
      this.base.hp -= 45 * dt;
      this.base.hit = 0.15;
      this.emit("baseHit");
      if (this.base.hp <= 0) {
        this.base.hp = 0;
        this.finish("lose", "fort");
      }
    }
    const p = at(this.ways[f.way], f.s);
    f.x = p.x;
    f.y = p.y;
  }
  private nearest(x: number, y: number, r: number, group = false) {
    let best: Unit | null = null,
      score = 1e9;
    for (const u of this.units) {
      if (u.mine || u.dead) continue;
      const d = Math.hypot(u.x - x, u.y - y);
      if (d > r) continue;
      const q = group ? -this.crowd(u) * 3 + d * 0.1 : u.s;
      if (q < score) {
        score = q;
        best = u;
      }
    }
    return best;
  }
  private crowd(c: Unit) {
    let n = 0;
    for (const u of this.units)
      if (!u.mine && !u.dead && u.way === c.way && Math.abs(u.s - c.s) < 1.4)
        n += u.kind === "brute" || u.kind === "boss" ? 3 : 1;
    return n;
  }
  shoot(x: number, y: number, h: number, u: Unit, kind: Shot["kind"], dmg: number, r: number) {
    const T = Math.max(0.18, Math.hypot(u.x - x, u.y - y) / (kind === "ball" ? 9 : 15));
    this.shots.push({ x, y, h, tx: u.x, ty: u.y, t: 0, T, kind, dmg, u: r ? null : u, r });
    this.emit("shot", kind, x, y, u.x, u.y);
  }
  private stepShots(dt: number) {
    for (const q of this.shots) {
      q.t += dt;
      if (q.fort) {
        q.tx = q.fort.x;
        q.ty = q.fort.y;
        if (q.t >= q.T) {
          this.emit("bang", q.tx, q.ty, q.r);
          this.hitFort(q.fort, q.dmg);
        }
        continue;
      }
      if (q.u && !q.u.dead) {
        q.tx = q.u.x;
        q.ty = q.u.y;
      }
      if (q.t < q.T) continue;
      if (q.r) {
        this.emit("bang", q.tx, q.ty, q.r);
        for (const u of this.units)
          if (!u.mine && !u.dead && Math.hypot(u.x - q.tx, u.y - q.ty) < q.r + u.r) this.hurt(u, q.dmg, "ball");
      } else if (q.u && !q.u.dead) {
        this.hurt(q.u, q.dmg, q.kind);
        if (q.u.kind === "hero") this.heroCalm = 0;
        if (q.kind === "fire")
          for (const u of this.units)
            if (!u.mine && !u.dead && u !== q.u && Math.hypot(u.x - q.tx, u.y - q.ty) < 0.9)
              this.hurt(u, q.dmg * 0.35, "fire");
      }
    }
    this.shots = this.shots.filter((q) => q.t < q.T);
  }
  private stepCoins(dt: number) {
    const h = this.hero;
    for (const c of this.coins) {
      c.t += dt;
      if (this.heroDown || this.ad || c.t < 0.35) continue;
      const d = Math.hypot(h.x - c.x, h.y - c.y);
      if (d < 0.55) {
        this.purse += c.v;
        this.earned += c.v;
        if (c.heap) this.sites[c.heap - 1].heap -= c.v;
        this.emit("coin", c.v, c.x, c.y);
        c.v = 0;
      } else if (d < 2.1) {
        const k = (dt * (4 + (2.1 - d) * 7)) / d;
        c.x += (h.x - c.x) * k;
        c.y += (h.y - c.y) * k;
      }
    }
    this.coins = this.coins.filter((c) => c.v > 0);
  }
  private stepHero(dt: number) {
    const h = this.hero;
    h.px = h.x;
    h.py = h.y;
    h.hit -= dt;
    h.swing = Math.max(0, h.swing - dt * 4);
    this.paying = null;
    if (this.heroDown > 0) {
      this.heroDown -= dt;
      if (this.heroDown <= 0) {
        this.heroDown = 0;
        h.dead = false;
        h.hp = h.max;
        this.atHome();
        h.px = h.x;
        h.py = h.y;
        this.heroCalm = 9;
        this.emit("heroUp");
      } else return;
    }
    this.heroCalm += dt;
    if (this.heroCalm > 3) h.hp = Math.min(h.max, h.hp + 14 * dt);
    const k = this.strong();
    let mx = this.move.x,
      my = this.move.y;
    const m = Math.hypot(mx, my);
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    h.moving = m > 0.12;
    if (h.moving) {
      h.x += mx * h.speed * dt;
      h.y += my * h.speed * dt;
      h.face = Math.atan2(mx, my);
    }
    for (const s of this.sites)
      if (s.level && s.type !== "wall") {
        const dx = h.x - s.bx,
          dy = h.y - s.by,
          d = Math.hypot(dx, dy) || 1;
        if (d < 1.15) {
          h.x = s.bx + (dx / d) * 1.15;
          h.y = s.by + (dy / d) * 1.15;
        }
      }
    for (const f of this.forts)
      if (!f.down) {
        const dx = h.x - f.x,
          dy = h.y - f.y,
          d = Math.hypot(dx, dy) || 1;
        if (d < 1.7) {
          h.x = f.x + (dx / d) * 1.7;
          h.y = f.y + (dy / d) * 1.7;
        }
      }
    if (this.river) {
      const R = this.river,
        far = RIVER + 0.35;
      if (Math.abs(h.y - R.y) < far) {
        /* over the bridge, or not at all */
        if (R.open && Math.abs(h.px - R.x) < 1.6) h.x = Math.max(R.x - 1.4, Math.min(R.x + 1.4, h.x));
        else h.y = R.y + (h.py < R.y ? -far : far);
      }
    }
    const top = Math.max(...this.ways.map((p) => p.pts[p.pts.length - 1].y)) + 2;
    h.x = Math.max(-LIMX, Math.min(LIMX, h.x));
    h.y = Math.max(-0.5, Math.min(top, h.y));
    this.seen = this.ways.map((p) => {
      const q = onto(p, h.x, h.y);
      return { s: q.s, o: q.o, in: Math.abs(q.o) < HALF + 1.3 && Math.abs(at(p, q.s, q.o).x - h.x) < 1 };
    });
    const on = this.seen[this.seen[1] && Math.abs(this.seen[1].o) < Math.abs(this.seen[0].o) ? 1 : 0];
    h.s = on.s;
    h.o = on.o;
    h.cd -= dt;
    if (h.cd <= 0) {
      const near = this.units
        .filter((u) => !u.mine && !u.dead && Math.hypot(u.x - h.x, u.y - h.y) < h.reach + u.r)
        .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))
        .slice(0, 3);
      const f =
          this.ways.length > 1 && Math.abs(h.s - this.head(1).s) < 4 && !this.head(1).down && this.seen[1].in
            ? this.head(1)
            : this.ways.length > 1
              ? this.head(0)
              : this.forts[this.front],
        fort = f && !f.down && Math.hypot(f.x - h.x, f.y - h.y) < 2.5;
      if (near.length || fort) {
        h.cd = h.rate;
        h.swing = 1;
        const t = near[0] ?? f;
        h.face = Math.atan2(t.x - h.x, t.y - h.y);
        for (const u of near) this.hurt(u, h.dmg * k, "hero");
        if (!near.length) this.hitFort(f, h.dmg * k * TUNE.sword);
        this.emit("swing", h.x, h.y);
      }
    }
    /* paying: stand still or walk over it, the coins flow faster the longer he stays */
    for (const s of this.sites)
      if (s.open && Math.hypot(h.x - s.x, h.y - s.y) < 1.05) {
        this.paying = s;
        break;
      }
    for (const s of this.sites) if (s !== this.paying) s.t = 0;
    /* just running across a pad costs nothing */
    if (this.paying && this.purse > 0) {
      const s = this.paying;
      s.t += h.moving ? dt : dt * 3;
      if (s.t < 0.35) return;
      this.pay += dt * Math.min(170, 30 + s.t * 60);
      while (this.pay >= 1 && this.purse > 0 && s.left > 0) {
        this.pay--;
        this.purse--;
        s.left--;
        this.spent++;
      }
      this.emit("pay", s.x, s.y);
      if (s.left <= 0) this.build(s);
    } else this.pay = 0;
  }
  build(s: Site) {
    s.level++;
    s.t = 0;
    this.pay = 0;
    s.cd = 0.4;
    if (s.or >= 0 && !this.sites[s.or].gone) {
      /* room for one: the other pad goes, and what was already paid there comes back */
      const o = this.sites[s.or];
      this.purse += o.full - o.left;
      o.gone = true;
      o.open = false;
    }
    if (s.type === "bridge") {
      this.river!.open = true;
      this.river!.since = this.t;
      for (const q of this.sites) if (!q.level) this.price(q);
    }
    if (s.type === "cart") {
      const p = at(this.path, s.s);
      this.carts++;
      this.cart = { s: s.s, x: p.x, y: p.y, hp: CART.hp, push: false, stop: false, hit: 0, site: s };
    }
    if (s.type === "wall") s.hp = s.max = WALL[s.level - 1];
    if (s.type === "smith")
      for (const u of [...this.units, this.hero])
        if (u.mine) {
          const k = this.strong() / (this.strong() - TUNE.smith);
          u.max *= k;
          u.hp *= k;
          if (u !== this.hero) u.dmg *= k;
        }
    this.price(s);
    this.dry = 0;
    this.emit("build", s);
  }
  private stepSites(dt: number) {
    for (const s of this.sites) {
      if (!s.level) {
        /* the orcs build the bridge from their side, so there is less and less left to pay */
        if (s.type === "bridge" && !this.over) {
          s.cd += dt * this.def.bridge!;
          while (s.cd >= 1 && s.left > 0) {
            s.cd--;
            s.left--;
          }
          if (s.left <= 0) this.build(s);
        }
        continue;
      }
      s.cd -= dt;
      s.hit -= dt;
      const l = s.level - 1;
      if (s.type === "barracks" && s.cd <= 0 && this.crew(s) < Math.round(CREW[l] * TUNE.cap)) {
        s.cd = BARRACKS[l] * TUNE.b;
        s.n++;
        const w = s.both ? this.pick(0) : nearestWay(this.ways, s.x, s.y),
          from = onto(this.ways[w], s.x, s.y).s;
        this.soldier(
          from,
          l === 2 && s.n % 3 === 0,
          s.bx,
          s.by - 0.9,
          s.i,
          !s.both && (from < this.join || this.ways.length < 2) ? this.pick(from) : w,
        );
      }
      if (s.type === "tower")
        for (const u of this.units)
          if (u.mine && u.hp < u.max && Math.hypot(u.x - s.bx, u.y - s.by) < RANGE[l])
            u.hp = Math.min(u.max, u.hp + TUNE.heal * (l + 1) * dt);
      if (s.type === "tower" && s.cd <= 0) {
        const u = this.nearest(s.bx, s.by, RANGE[l]);
        if (u) {
          s.cd = 0.75;
          this.shoot(s.bx, s.by, 3, u, l === 2 ? "fire" : "arrow", ARROW[l] * TUNE.tow, 0);
        }
      }
      if (s.type === "cannon" && s.cd <= 0) {
        const u = this.nearest(s.bx, s.by, 7.2, true);
        if (u) {
          s.cd = 2.1;
          this.shoot(s.bx, s.by, 1.6, u, "ball", BANG[l] * TUNE.tow, l ? 1.9 : 1.5);
        } else {
          /* nobody near: bombard the fort */ let f = this.forts[this.front],
            d = f && !f.down && !this.def.iron ? Math.hypot(f.x - s.bx, f.y - s.by) : 99;
          if (this.ways.length > 1)
            for (const q of [this.head(0), this.head(1)]) {
              const e = q.down ? 99 : Math.hypot(q.x - s.bx, q.y - s.by);
              if (e < d) {
                d = e;
                f = q;
              }
            }
          if (d < SIEGE) {
            s.cd = 2.1;
            this.shots.push({
              x: s.bx,
              y: s.by,
              h: 1.6,
              tx: f.x,
              ty: f.y,
              t: 0,
              T: d / 9,
              kind: "ball",
              dmg: BANG[l] * TUNE.siege,
              u: null,
              r: 1.5,
              fort: f,
            });
            this.emit("shot", "ball", s.bx, s.by, f.x, f.y);
          }
        }
      }
      if (s.type === "mine" && s.cd <= 0) {
        s.cd = 2;
        if (s.heap < 60) {
          const v = Math.max(1, Math.round(DIG[l] * TUNE.coin * (1 - TUNE.pc * this.def.power)));
          s.heap += v;
          this.coin(s.x + 1.2, s.y + 0.4, DIG[l], s.i + 1);
        }
      }
    }
  }
  hitFort(f: Fort, d: number, powder = false) {
    if (f.down) return;
    if (this.def.iron && !powder) {
      f.hit = 0.06;
      this.emit("iron", f.x, f.y);
      return;
    }
    f.hp -= d;
    f.hit = 0.12;
    this.emit("fortHit", f);
    if (f.hp > 0) return;
    f.down = true;
    f.hp = 0;
    for (let i = 0; i < 12 + this.front * 4; i++)
      this.coin(f.x + (this.rnd() - 0.5) * 3, f.y + (this.rnd() - 0.5) * 2, 6);
    this.emit("fortDown", f);
    const last = this.forts.every((q) => q.down);
    if (last) {
      this.bossOut = true;
      this.foe("boss", f.s, 0, f.way);
      this.emit("boss");
      this.wave.cd = 9e9;
      return;
    }
    this.front++;
    this.frontT = this.dry = 0;
    if (this.def.poor) this.strew(this.front);
    if (this.ways.length < 2) this.wave.cd = 9;
    for (const s of this.sites) if (!s.level) this.price(s);
  }
  private stepUnits(dt: number) {
    const all = this.units,
      mine: Unit[] = [],
      foes: Unit[] = [];
    for (const u of all) if (!u.dead) (u.mine ? mine : foes).push(u);
    const hero = this.hero,
      heads = this.ways.map((_, i) => (this.ways.length > 1 ? this.head(i) : this.forts[this.front])),
      up = !this.heroDown,
      stood = heads.map((f) => f && !f.down),
      join = this.join,
      R = this.river && !this.river.open ? this.river.s : 0,
      two = this.ways.length > 1,
      wanted = two ? [this.wanted(0), this.wanted(1)] : [];
    const walls = this.sites.filter((s) => s.type === "wall" && s.level > 0);
    for (const u of all) {
      if (u.dead) continue;
      const fort = heads[u.way],
        fortUp = stood[u.way],
        he = this.seen[u.way],
        heroIn = up && he.in;
      u.cd -= dt;
      u.hit -= dt;
      u.look -= dt;
      u.swing = Math.max(0, u.swing - dt * 4);
      u.moving = false;
      if (u.off > 0) {
        /* walking from the barracks door to the path */ const p = at(this.ways[u.way], u.s, u.o),
          dx = p.x - u.x,
          dy = p.y - u.y,
          d = Math.hypot(dx, dy);
        u.px = u.x;
        u.py = u.y;
        u.moving = true;
        u.face = Math.atan2(dx, dy);
        if (d < 0.1) {
          u.off = 0;
        } else {
          const k = Math.min(1, (2.6 * dt) / d);
          u.x += dx * k;
          u.y += dy * k;
        }
        continue;
      }
      if (u.kind === "thief") {
        this.stepThief(u, dt, fort);
        continue;
      }
      const aim = u.reach > 2 ? u.reach : 2.7;
      if (u.look <= 0 || (u.tgt && u.tgt.dead)) {
        u.look = 0.22;
        u.tgt = null;
        let best = aim;
        for (const v of u.mine ? foes : mine) {
          if (v.dead || v.off > 0) continue;
          if (two && v.way !== u.way && (u.s > join || v.s > join)) continue;
          if (R && v.s > R !== u.s > R) continue;
          const d = Math.hypot(v.s - u.s, v.o - u.o) - v.r;
          if (d < best) {
            best = d;
            u.tgt = v;
          }
        }
        if (!u.mine && heroIn && Math.hypot(he.s - u.s, he.o - u.o) - 0.3 < best) u.tgt = hero;
      }
      if (u.tgt === hero && !heroIn) u.tgt = null;
      let way = u.mine ? 1 : -1;
      if (two && u.mine && !wanted[u.way] && wanted[1 - u.way]) {
        /* nothing left to do here: back to where the ways part, and up the other one */
        if (u.s <= Math.max(join, this.base.s + 1.2)) {
          u.way = 1 - u.way;
          if (join < 4) u.off = 1;
        } else way = -1;
      }
      let ds = 0,
        dO = 0,
        hit = false;
      const cart = !u.mine && this.cart && u.s > this.cart.s && u.s - this.cart.s < 0.95 + u.r ? this.cart : null;
      const wall = u.mine
        ? undefined
        : walls.find((w) => w.level > 0 && (w.way === u.way || w.s < join) && u.s > w.s && u.s - w.s < 0.75 + u.r);
      if (u.tgt) {
        const v = u.tgt,
          a = (v === hero ? he.s : v.s) - u.s,
          b = (v === hero ? he.o : v.o) - u.o,
          d = Math.hypot(a, b) || 0.01;
        if (d - v.r <= u.reach) {
          hit = true;
          if (u.cd <= 0) {
            u.cd = u.rate;
            u.swing = 1;
            if (u.kind === "archer") this.shoot(u.x, u.y, 0.8, v, "dart", u.dmg, 0);
            else {
              /* armour: swords do little to a brute, arrows and cannonballs go straight through */ this.hurt(
                v,
                u.dmg * (v.kind === "brute" ? TUNE.armour : 1),
              );
              if (v === hero) this.heroCalm = 0;
              this.emit("clash", v.x, v.y);
              if (u.kind === "brute" || u.kind === "boss")
                for (const w of mine)
                  if (
                    w !== v &&
                    !w.dead &&
                    w.way === v.way &&
                    Math.hypot(w.s - v.s, w.o - v.o) < (u.kind === "boss" ? 1.5 : 0.8)
                  )
                    this.hurt(w, u.dmg * 0.6);
            }
          }
          u.face = Math.atan2(v.x - u.x, v.y - u.y);
        } else {
          ds = a / d;
          dO = b / d;
        }
      }
      if (!hit && wall) {
        if (u.cd <= 0) {
          u.cd = u.rate;
          u.swing = 1;
          wall.hp -= u.dmg;
          wall.hit = 0.12;
          this.emit("wallHit", wall);
          if (wall.hp <= 0) {
            wall.level = 0;
            this.price(wall);
            this.emit("wallDown", wall);
          }
        }
        hit = true;
      }
      if (!hit && cart) {
        if (u.cd <= 0) {
          u.cd = u.rate;
          u.swing = 1;
          cart.hp -= u.dmg;
          cart.hit = 0.12;
          this.emit("wallHit");
        }
        hit = true;
      }
      if (!hit && u.mine && fortUp && fort.s - u.s < 1.9) {
        if (u.cd <= 0) {
          u.cd = u.rate;
          u.swing = 1;
          this.hitFort(fort, u.dmg * TUNE.sword);
        }
        hit = true;
      }
      if (!hit && !u.mine && u.s < this.base.s + 1.7) {
        if (u.cd <= 0) {
          u.cd = u.rate;
          u.swing = 1;
          this.base.hp -= u.dmg;
          this.base.hit = 0.15;
          this.emit("baseHit");
          if (this.base.hp <= 0) {
            this.base.hp = 0;
            this.finish("lose", "base");
            return;
          }
        }
        hit = true;
      }
      if (!hit) {
        if (!u.tgt) {
          ds = way;
          const ahead = u.mine && fortUp && fort.s - u.s < 6 ? -u.o * 0.15 : 0;
          dO = ahead;
        }
        u.s += ds * u.speed * dt;
        u.o += dO * u.speed * dt;
        u.moving = true;
        const end = this.ways[u.way].len - 0.5;
        if (u.mine && u.s > end) u.s = end;
      }
    }
    /* keep them from standing inside each other */
    for (const g of [mine, foes]) {
      g.sort((a, b) => a.s - b.s);
      for (let i = 0; i < g.length; i++) {
        const a = g[i];
        if (a.off > 0) continue;
        for (let j = i + 1; j < g.length && g[j].s - a.s < 1.2; j++) {
          const b = g[j];
          if (b.off > 0) continue;
          if (two && a.way !== b.way && (a.s > join || b.s > join)) continue;
          const w = (a.r + b.r) * 0.92,
            x = b.s - a.s,
            y = b.o - a.o,
            d = Math.hypot(x, y);
          if (d >= w) continue;
          const k = ((w - d) * 0.25) / (d || 1),
            px = d ? x * k : 0,
            py = d ? y * k : a.id % 2 ? 0.02 : -0.02,
            heavy = b.r / (a.r + b.r);
          a.s -= px * 2 * heavy;
          a.o -= py * 2 * heavy;
          b.s += px * 2 * (1 - heavy);
          b.o += py * 2 * (1 - heavy);
        }
      }
    }
    for (const u of all)
      if (!u.dead && u.off <= 0) {
        const lim = Math.max(0.2, HALF + 0.35 - u.r);
        u.o = Math.max(-lim, Math.min(lim, u.o));
        u.s = Math.max(this.base.s + (u.mine ? 0.6 : 1.2), Math.min(this.ways[u.way].len - 0.4, u.s));
        if (R) {
          /* the river: soldiers wait below the pad of the bridge, orcs gather further back, out of reach of towers */
          const stop = u.mine ? R - RIVER - 3.1 : R + GATHER;
          if (u.mine ? u.s > stop : u.s > R && u.s < stop) {
            u.s = stop;
            u.moving = false;
          }
        }
        const fort = heads[u.way],
          fortUp = stood[u.way];
        if (u.mine && fortUp && u.s > fort.s - 1.2) u.s = fort.s - 1.2;
        const x = u.x,
          y = u.y;
        this.toWorld(u);
        u.px = x;
        u.py = y;
        if (u.moving) {
          const dx = u.x - x,
            dy = u.y - y;
          if (dx * dx + dy * dy > 1e-5) u.face = Math.atan2(dx, dy);
        }
      }
  }
  /** Thieves do not fight. They run for the coins on the path and carry them home. */
  private stepThief(u: Unit, dt: number, fort: Fort | undefined) {
    u.moving = true;
    const full = u.carry >= 25,
      end = this.ways[u.way].len;
    let goal = full || !fort ? (fort ? fort.s : end) : this.base.s + 8,
      o = u.o;
    if (!full) {
      let d = 9;
      for (const c of this.coins) {
        if (c.t < 1.5) continue;
        const q = onto(this.ways[u.way], c.x, c.y);
        if (Math.abs(q.o) > HALF + 0.6 || q.d > HALF + 0.6) continue;
        const e = Math.abs(q.s - u.s);
        if (e < d) {
          d = e;
          goal = q.s;
          o = q.o;
          if (Math.hypot(c.x - u.x, c.y - u.y) < 0.6) {
            u.carry += c.v;
            if (c.heap) this.sites[c.heap - 1].heap -= c.v;
            c.v = 0;
            this.emit("steal", u.x, u.y);
            break;
          }
        }
      }
    }
    const a = goal - u.s;
    if (Math.abs(a) < 0.1 && !full) goal = end;
    u.s += Math.sign(goal - u.s) * Math.min(Math.abs(goal - u.s), u.speed * dt);
    u.o += Math.max(-2 * dt, Math.min(2 * dt, o - u.o));
    if ((full || u.carry) && fort && u.s > fort.s - 0.8) {
      this.stolen += u.carry;
      u.dead = true;
      this.emit("gotAway", u.x, u.y, u.carry);
    } else if (!u.carry && u.s < this.base.s + 8.2) u.carry = 0.01;
    if (u.carry === 0.01 && fort) u.s = Math.min(fort.s, u.s + 2 * u.speed * dt);
  }
}
