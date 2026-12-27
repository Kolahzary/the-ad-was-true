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
  wall: { name: "Wall", cost: [40, 80, 170], does: ["Blocks the path", "Stone wall", "Iron wall"] },
  mine: { name: "Gold mine", cost: [70, 150], does: ["Digs up coins", "Digs faster"] },
  smith: { name: "Smithy", cost: [90, 190, 340], does: ["Stronger army", "Even stronger army", "Strongest army"] },
};
export const SIEGE = 11;
export const CREW = [8, 12, 16];
const BARRACKS = [2.7, 1.9, 1.4],
  ARROW = [4, 7.5, 13],
  RANGE = [6.2, 6.8, 7.4],
  BANG = [13, 26],
  WALL = [140, 340, 800],
  DIG = [3, 6],
  NEARER = [1, 1.35, 1.7];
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

/** Puts every pad as near as possible to its place on the path, with room for the building behind it. */
export const placeSites = (def: MapDef, path: Path) => {
  const taken: { x: number; y: number }[] = def.forts.map((f) => {
      const q = at(path, f * path.len - 1);
      return q;
    }),
    home = at(path, BASE_S),
    top = Math.max(...def.line.map((l) => l[1]));
  return def.sites.map(([type, f, after], i): Site => {
    const s = f * path.len,
      near = at(path, s);
    let best = 1e9,
      bx = 0,
      by = 0;
    for (let x = -7.4; x <= 7.4; x += 0.4)
      for (let y = Math.max(0.6, near.y - 9); y <= Math.min(top - 1, near.y + 9); y += 0.4) {
        if (onto(path, x, y).d < 2.35 || onto(path, x, y + 1.9).d < 2.25 || onto(path, x, y + 1).d < 2.2) continue;
        /* the castle would hide anything right behind or beside it */
        if (Math.abs(x - home.x) < 3.7 && y < home.y + (Math.abs(x - home.x) < 2.6 ? 5 : 3.8) && y > home.y - 4)
          continue;
        if (taken.some((t) => Math.hypot(t.x - x, (t.y - y) * 0.85) < 3.1)) continue;
        const d = Math.hypot(x - near.x, y + 0.6 - near.y);
        if (d < best) {
          best = d;
          bx = x;
          by = y;
        }
      }
    if (best > 11) throw new Error(`${def.id}: no room for ${type} ${i}`);
    taken.push({ x: bx, y: by });
    return {
      i,
      type,
      x: bx,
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
    };
  });
};

/* ---------- the game ---------- */
export class Sim {
  def: MapDef;
  path: Path;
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
  base = { hp: 220, max: 220, cd: 0, hit: 0, s: BASE_S, x: 0, y: 0 };
  hero: Unit;
  heroDown = 0;
  heroCalm = 9;
  move = { x: 0, y: 0 };
  pay = 0;
  paying: Site | null = null;
  /** A boat lands orcs behind the front. `warn` counts down while it comes in. */
  raid = { cd: 55, warn: 0, s: 0, x: 0, y: 0, side: 1, n: 0 };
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
    this.seed = seed * 7919 + map * 101;
    this.purse = 70 + 15 * this.def.power + Math.min(6, tries) * 35;
    const b = at(this.path, this.base.s);
    this.base.x = b.x;
    this.base.y = b.y;
    const P = this.def.power,
      L = this.path.len;
    this.forts = this.def.forts.map((f, i) => {
      const s = Math.min(L - 1.2, f * L),
        q = at(this.path, s),
        hp = (420 + 170 * i + 60 * P) * TUNE.fort;
      return { s, x: q.x, y: q.y, hp, max: hp, cd: 1, hit: 0, down: false, i };
    });
    this.sites = placeSites(this.def, this.path);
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
    this.hero.px = this.hero.x;
    this.hero.py = this.hero.y;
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
    s.open = !this.forts.slice(0, s.after).some((f) => !f.down) && s.level < c.length;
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
      ...v,
    };
  }
  private toWorld(u: Unit) {
    const p = at(this.path, u.s, u.o);
    u.px = u.x;
    u.py = u.y;
    u.x = p.x;
    u.y = p.y;
  }
  soldier(s: number, knight: boolean, x?: number, y?: number, home = -1) {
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
  /** Orcs get tougher with time, and quickly so when a game drags on. */
  age() {
    return this.t * TUNE.late + Math.max(0, this.t - this.def.par * 1.8) * 0.006;
  }
  foe(kind: string, s: number, o = (this.rnd() - 0.5) * 2 * HALF * 0.9) {
    const f = FOES[kind],
      k = (1 + TUNE.ph * this.def.power + 0.08 * this.front + this.age()) * TUNE.hp,
      big = kind === "boss" ? 1 + 0.35 * this.def.power : 1;
    const u = this.unit(false, kind, s, o, {
      ...f,
      hp: f.hp * k * big,
      dmg: f.dmg * (1 + TUNE.pd * this.def.power + this.age() * 0.6),
    });
    this.toWorld(u);
    u.px = u.x;
    u.py = u.y;
    this.units.push(u);
    return u;
  }
  coin(x: number, y: number, v: number, heap = 0) {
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
      let v = FOES[u.kind].coin + u.carry;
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
    const f = this.forts[this.front],
      low = this.base.s + 9,
      high = Math.max(low + 1, f.s * 0.55);
    r.s = low + this.rnd() * (high - low);
    const p = at(this.path, r.s);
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
    r.cd = 34;
    const fast = P > 0;
    this.emit("land", r.x, r.y);
    while (points > 0.2) {
      const kind = P > 1 && points > 5 && this.rnd() < 0.15 ? "brute" : fast && this.rnd() < 0.4 ? "runner" : "grunt";
      points -= FOES[kind].need;
      const u = this.foe(kind, r.s);
      u.x = u.px = r.x - r.side * this.rnd() * 1.2;
      u.y = u.py = r.y + (this.rnd() - 0.5) * 2.4;
      u.off = 1;
    }
  }
  private spawnWave() {
    const f = this.forts[this.front];
    if (!f) return;
    const P = this.def.power,
      w = this.wave;
    w.n++;
    let points = (TUNE.a + TUNE.p * P + TUNE.f * this.front + this.t * TUNE.t) * TUNE.foes;
    if (this.t < 50) points *= 0.6 + this.t / 125;
    if (w.n % 5 === 0) {
      points *= 1.6;
      this.emit("bigWave");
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
      this.foe(kind, f.s - 1.2 + this.rnd() * 1.6);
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
    this.stepShots(dt);
    this.stepCoins(dt);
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
      if (f.down || f.i !== this.front) continue;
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
      if (!u.mine && !u.dead && Math.abs(u.s - c.s) < 1.4) n += u.kind === "brute" || u.kind === "boss" ? 3 : 1;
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
        const p = at(this.path, this.base.s + 1.6);
        h.x = h.px = p.x;
        h.y = h.py = p.y;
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
    const top = this.path.pts[this.path.pts.length - 1].y + 2;
    h.x = Math.max(-LIMX, Math.min(LIMX, h.x));
    h.y = Math.max(-0.5, Math.min(top, h.y));
    const on = onto(this.path, h.x, h.y);
    h.s = on.s;
    h.o = on.o;
    h.cd -= dt;
    if (h.cd <= 0) {
      const near = this.units
        .filter((u) => !u.mine && !u.dead && Math.hypot(u.x - h.x, u.y - h.y) < h.reach + u.r)
        .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))
        .slice(0, 3);
      const f = this.forts[this.front],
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
    this.emit("build", s);
  }
  private stepSites(dt: number) {
    for (const s of this.sites) {
      if (!s.level) continue;
      s.cd -= dt;
      s.hit -= dt;
      const l = s.level - 1;
      if (s.type === "barracks" && s.cd <= 0 && this.crew(s) < Math.round(CREW[l] * TUNE.cap)) {
        s.cd = BARRACKS[l] * TUNE.b;
        s.n++;
        this.soldier(onto(this.path, s.x, s.y).s, l === 2 && s.n % 3 === 0, s.bx, s.by - 0.9, s.i);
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
          /* nobody near: bombard the fort */ const f = this.forts[this.front],
            d = f && !f.down ? Math.hypot(f.x - s.bx, f.y - s.by) : 99;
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
  hitFort(f: Fort, d: number) {
    if (f.down) return;
    f.hp -= d;
    f.hit = 0.12;
    this.emit("fortHit", f);
    if (f.hp > 0) return;
    f.down = true;
    f.hp = 0;
    for (let i = 0; i < 12 + this.front * 4; i++)
      this.coin(f.x + (this.rnd() - 0.5) * 3, f.y + (this.rnd() - 0.5) * 2, 6);
    this.emit("fortDown", f);
    const last = this.front === this.forts.length - 1;
    if (last) {
      this.bossOut = true;
      this.foe("boss", f.s, 0);
      this.emit("boss");
      this.wave.cd = 9e9;
      return;
    }
    this.front++;
    this.frontT = 0;
    this.wave.cd = 9;
    for (const s of this.sites) if (!s.level) this.price(s);
  }
  private stepUnits(dt: number) {
    const all = this.units,
      mine: Unit[] = [],
      foes: Unit[] = [];
    for (const u of all) if (!u.dead) (u.mine ? mine : foes).push(u);
    const hero = this.hero,
      heroIn =
        !this.heroDown && Math.abs(hero.o) < HALF + 1.3 && Math.abs(at(this.path, hero.s, hero.o).x - hero.x) < 1,
      fort = this.forts[this.front],
      fortUp = fort && !fort.down;
    const walls = this.sites.filter((s) => s.type === "wall" && s.level > 0);
    for (const u of all) {
      if (u.dead) continue;
      u.cd -= dt;
      u.hit -= dt;
      u.look -= dt;
      u.swing = Math.max(0, u.swing - dt * 4);
      u.moving = false;
      if (u.off > 0) {
        /* walking from the barracks door to the path */ const p = at(this.path, u.s, u.o),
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
          const d = Math.hypot(v.s - u.s, v.o - u.o) - v.r;
          if (d < best) {
            best = d;
            u.tgt = v;
          }
        }
        if (!u.mine && heroIn && Math.hypot(hero.s - u.s, hero.o - u.o) - 0.3 < best) u.tgt = hero;
      }
      if (u.tgt === hero && !heroIn) u.tgt = null;
      const way = u.mine ? 1 : -1;
      let ds = 0,
        dO = 0,
        hit = false;
      const wall = u.mine ? undefined : walls.find((w) => w.level > 0 && u.s > w.s && u.s - w.s < 0.75 + u.r);
      if (u.tgt) {
        const v = u.tgt,
          a = v.s - u.s,
          b = v.o - u.o,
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
                  if (w !== v && !w.dead && Math.hypot(w.s - v.s, w.o - v.o) < (u.kind === "boss" ? 1.5 : 0.8))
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
        const end = this.path.len - 0.5;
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
        u.s = Math.max(this.base.s + (u.mine ? 0.6 : 1.2), Math.min(this.path.len - 0.4, u.s));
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
    const full = u.carry >= 25;
    let goal = full || !fort ? (fort ? fort.s : this.path.len) : this.base.s + 8,
      o = u.o;
    if (!full) {
      let d = 9;
      for (const c of this.coins) {
        if (c.t < 1.5) continue;
        const q = onto(this.path, c.x, c.y);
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
    if (Math.abs(a) < 0.1 && !full) goal = this.path.len;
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
