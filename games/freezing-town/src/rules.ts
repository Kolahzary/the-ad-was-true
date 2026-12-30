// Freezing town: the rules. Nothing here draws, looks at a clock or calls Math.random. Only + - * / and square roots
// are used, which every processor rounds the same way, so the same night and the same taps always end the same.
export const HZ = 60,
  DT = 1 / HZ;
export interface P {
  x: number;
  y: number;
}
/** The town seen from straight above, 400 wide. The drawing squashes it. */
export const FIRE: P = { x: 200, y: 300 },
  WOOD: P = { x: 76, y: 132 },
  COAL: P = { x: 332, y: 104 },
  GATE: P = { x: 56, y: 246 };
export type Job = "wood" | "coal";
export const SITE: Record<Job, P> = { wood: WOOD, coal: COAL };
/** Places to stand around the fire, the warmest first. */
export const SPOTS: P[] = [
  [18, 51],
  [-23, 49],
  [47, 27],
  [-49, 23],
  [53, -11],
  [-53, -11],
  [0, 82],
  [53, 63],
  [-53, 63],
  [80, 17],
  [-80, 17],
  [28, 77],
  [-28, 77],
  [75, -33],
  [-75, -33],
  [37, 101],
  [-37, 101],
  [94, 54],
  [-94, 54],
  [95, -51],
  [-95, -51],
  [75, -78],
  [-75, -78],
].map(([x, y]) => ({ x: FIRE.x + x, y: FIRE.y + y }));
export type PadKind = "house" | "stove" | "furnace";
export interface Pad {
  kind: PadKind;
  x: number;
  y: number;
  at?: Job;
  level: number;
  max: number;
}
export const HOUSES: P[] = [
  { x: 78, y: 332 },
  { x: 322, y: 330 },
  { x: 132, y: 424 },
  { x: 250, y: 434 },
];
const STOVES: Record<Job, P> = { wood: { x: 112, y: 158 }, coal: { x: 298, y: 132 } },
  FURNACE: P = { x: 204, y: 152 };
export const COST: Record<PadKind, number> = { house: 10, stove: 8, furnace: 14 };

/** `cold` is degrees below zero. Storms: when they start, how long they last, how cold they are. */
export interface Storm {
  at: number;
  len: number;
  cold: number;
}
export interface Level {
  id: string;
  name: string;
  people: number;
  need: number;
  /** people at dawn for three stars and for two */ stars: [number, number];
  wood: number;
  coal?: number;
  heat: number;
  cold: number;
  storms: Storm[];
  dawn: number;
  /** people already sent for wood when the night starts */ crew?: number;
  guests?: { at: number; n: number; warm: number }[];
  mine?: boolean;
  houses?: number;
  stoves?: boolean;
  bigger?: number;
  /** trips the forest is good for */ trees?: number;
  /** places out in the snow where a small fire can burn */ fires?: P[];
  /** people who lie in the snow, frozen, from that second on */ strays?: { at: number; x: number; y: number }[];
  /** people who come on foot, straight to the fire */ walkers?: {
    at: number;
    n: number;
    x: number;
    y: number;
    warm: number;
  }[];
  /** degrees it is colder at dawn than at the start, a little more every second */ colder?: number;
  /** the sky shows no bells: whether to ring is up to the player */ nobell?: boolean;
  /** What the card before the night explains. */ fresh?: string[];
  tip?: string;
}
export type State = "rest" | "out" | "work" | "back" | "help" | "carry" | "frozen" | "lost";
export interface Person {
  id: number;
  x: number;
  y: number;
  warm: number;
  state: State;
  job: Job | null;
  load: Job | null;
  t: number;
  spot: number;
  house: number;
  /** who they are helping, or who carries them */ with: number;
  face: number;
  moving: boolean;
  /** froze away from home */ outside: boolean;
  /** found in the snow or still walking here, and not at the fire yet */ coming: boolean;
}
/** A place for a small fire, and the seconds it still burns. */
export interface Small extends P {
  left: number;
}
export type Happening =
  | { e: "fed"; what: Job }
  | { e: "full" }
  | { e: "empty" }
  | { e: "firedead" }
  | { e: "got"; what: Job; n: number; at: P }
  | { e: "chop"; what: Job; at: P }
  | { e: "cold"; id: number }
  | { e: "froze"; id: number }
  | { e: "thawed"; id: number }
  | { e: "lost"; id: number }
  | { e: "help"; id: number }
  | { e: "built"; kind: PadKind; at: P }
  | { e: "knock"; n: number }
  | { e: "came"; n: number }
  | { e: "went"; asked: boolean }
  | { e: "bell"; home: boolean }
  | { e: "warn"; cold: number }
  | { e: "storm"; on: boolean }
  | { e: "bare" }
  | { e: "lit"; at: P }
  | { e: "stray"; at: P }
  | { e: "walk"; n: number; at: P }
  | { e: "end"; won: boolean };

export const HEAT: Record<Job, number> = { wood: 11, coal: 26 },
  LOAD: Record<Job, number> = { wood: 2, coal: 2 },
  WORK: Record<Job, number> = { wood: 5, coal: 5 };
export const RAMP = 3,
  WARN = 10,
  SPEED = 40,
  REACH = 20,
  READY = 0.85,
  TURN = 0.3,
  /** seconds a frozen person can wait for help at 20 below; half as long at 40 below */ FROZEN = 18,
  THAW = 2.5,
  ROOM = 3,
  SHELTER = 0.13,
  WAIT = 15,
  /** warmth left at the fire that still counts as a close call */ CLOSE = 0.2,
  /** seconds before a storm when even those furthest out still have time to walk home */ RING = 6,
  STOVE = 66,
  CAP = 100,
  /** a small fire: the logs it takes, the seconds they burn, when it takes more, how far it warms */ LOGS = 3,
  BURN = 18,
  EMBERS = 6,
  GLOW = 76,
  /** warm enough to leave a small fire and walk on */ ONWARD = 0.7;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const far = (a: P, b: P) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Degrees below zero at a moment of the night. */
export const coldAt = (l: Level, t: number) => {
  const calm = l.colder ? l.cold + l.colder * clamp(t / l.dawn, 0, 1) : l.cold;
  let c = calm;
  for (const s of l.storms) {
    const k = clamp((t - s.at) / RAMP, 0, 1) * clamp((s.at + s.len - t) / RAMP, 0, 1);
    c = Math.max(c, calm + (s.cold - calm) * k);
  }
  return c;
};
/** What the cold does: warmth lost per second outside, how far the fire reaches, how fast it burns, how fast people walk. */
export const chill = (cold: number) => 0.0034 * cold,
  squeeze = (cold: number) => 1 - 0.016 * (cold - 10),
  hunger = (cold: number) => 1 + 0.03 * (cold - 10),
  wade = (cold: number) => 1 - 0.014 * (cold - 10);
export const reach = (heat: number, cold: number) => (heat <= 0 ? 0 : (32 + 1.05 * heat) * squeeze(cold));

export class Town {
  ticks = 0;
  heat: number;
  stock: Record<Job, number>;
  crew: Record<Job, number> = { wood: 0, coal: 0 };
  home = false;
  people: Person[] = [];
  pads: Pad[] = [];
  fires: Small[] = [];
  events: Happening[] = [];
  gate: { n: number; left: number; warm: number } | null = null;
  trees: number;
  /** ice: how many of the saved were still frozen when it ended. */
  outcome: { won: boolean; saved: number; ice: number } | null = null;
  lostOut = 0;
  lostHome = 0;
  /** and whoever lay in the snow or was on the way here */ lostFar = 0;
  /** seconds with nothing left to burn */ dry = 0;
  sent = 0;
  private spare = 0;
  private rnd: () => number;
  private still = 0;
  /* the cold of this step, worked out once */ private when = -1;
  private now = 0;
  constructor(
    public level: Level,
    public seed = 1,
  ) {
    this.heat = level.heat;
    this.stock = { wood: level.wood, coal: level.coal ?? 0 };
    this.trees = level.trees ?? 1e9;
    this.crew.wood = level.crew ?? 0;
    this.rnd = random(seed * 977 + 5);
    for (let i = 0; i < level.people; i++) this.add(SPOTS[i], 1).spot = i;
    for (let i = 0; i < (level.houses ?? 0); i++) this.pads.push({ kind: "house", ...HOUSES[i], level: 0, max: 1 });
    if (level.stoves) {
      this.pads.push({ kind: "stove", at: "wood", ...STOVES.wood, level: 0, max: 1 });
      if (level.mine) this.pads.push({ kind: "stove", at: "coal", ...STOVES.coal, level: 0, max: 1 });
    }
    if (level.bigger) this.pads.push({ kind: "furnace", ...FURNACE, level: 0, max: level.bigger });
    this.fires = (level.fires ?? []).map((p) => ({ ...p, left: 0 }));
    for (const s of level.strays ?? []) if (s.at <= 0) this.lie(s);
  }
  /** Somebody lies in the snow, frozen. */
  private lie(at: P) {
    const p = this.add(at, 0);
    p.state = "frozen";
    p.outside = p.coming = true;
  }
  private add(p: P, warm: number): Person {
    const q: Person = {
      id: this.people.length,
      x: p.x,
      y: p.y,
      warm,
      state: "rest",
      job: null,
      load: null,
      t: 0,
      spot: -1,
      house: -1,
      with: -1,
      face: 1,
      moving: false,
      outside: false,
      coming: false,
    };
    this.people.push(q);
    return q;
  }

  get time() {
    return this.ticks / HZ;
  }
  get cold() {
    if (this.when !== this.ticks) {
      this.when = this.ticks;
      this.now = coldAt(this.level, this.time);
    }
    return this.now;
  }
  get radius() {
    return reach(this.heat, this.cold);
  }
  get power() {
    return 1 + 0.35 * (this.pads.find((p) => p.kind === "furnace")?.level ?? 0);
  }
  get cap() {
    return CAP + 15 * (this.pads.find((p) => p.kind === "furnace")?.level ?? 0);
  }
  /** Everybody who is not lost. */
  get alive() {
    return this.people.filter((p) => p.state !== "lost").length;
  }
  /** People who can still knock at the gate, or stand there now, or will lie in the snow or come on foot. */
  get coming() {
    let n = this.gate?.n ?? 0;
    for (const g of this.level.guests ?? []) if (this.ticks < Math.round(g.at * HZ)) n += g.n;
    for (const g of this.level.walkers ?? []) if (this.ticks < Math.round(g.at * HZ)) n += g.n;
    for (const s of this.level.strays ?? []) if (this.ticks < Math.round(s.at * HZ)) n++;
    return n;
  }
  get stars() {
    const n = this.alive;
    return n >= this.level.stars[0] ? 3 : n >= this.level.stars[1] ? 2 : 1;
  }
  /** The storm blowing now, or the next one, with the seconds until it starts (below zero: it is here). */
  get next() {
    const t = this.time,
      s = this.level.storms.find((q) => t < q.at + q.len);
    return s ? { ...s, in: s.at - t, left: s.at + s.len - t } : null;
  }
  /** What goes into the fire next: coal if there is any. */
  get fuel(): Job | null {
    return this.stock.coal > 0 ? "coal" : this.stock.wood > 0 ? "wood" : null;
  }
  cost(p: Pad) {
    return COST[p.kind] + (p.kind === "furnace" ? 8 * p.level : 0);
  }
  working(j: Job) {
    return this.people.filter((p) => p.job === j).length;
  }
  /** Healthy people without a job. */
  get free() {
    return this.people.filter((p) => !p.job && (p.state === "rest" || p.state === "back")).length;
  }
  stoveAt(j: Job) {
    return this.pads.some((p) => p.kind === "stove" && p.at === j && p.level > 0);
  }
  /** Is this place warm now? */
  warmAt(p: P) {
    const c = this.cold;
    return (
      far(p, FIRE) <= this.radius ||
      this.pads.some((q) => q.kind === "stove" && q.level > 0 && far(p, q) <= STOVE * squeeze(c)) ||
      !!this.litAt(p)
    );
  }
  /** The small fire that warms this place now, or in so many seconds if nobody adds a log. */
  litAt(p: P, later = 0) {
    if (!this.fires.length) return undefined;
    const r = GLOW * squeeze(later ? coldAt(this.level, this.time + later) : this.cold);
    return this.fires.find((q) => q.left > later && far(p, q) <= r);
  }

  /** Out in the cold, and the bell would call them home (or they are already on their way). */
  get away() {
    return this.people.filter((p) => p.state === "out" || p.state === "work" || p.state === "back");
  }
  /** How warm someone outside will be when they reach the fire, if they turn round now and the fire stays as big as it is. Zero: they freeze on the way. */
  arrives(p: Person) {
    const step = 0.1;
    let x = p.x,
      y = p.y,
      w = p.warm;
    const slow = p.load ? 0.92 : 1;
    for (let t = this.time; t < this.time + 60; t += step) {
      const dx = FIRE.x - x,
        dy = FIRE.y - y,
        d = Math.sqrt(dx * dx + dy * dy),
        c = coldAt(this.level, t);
      if (d <= 57) break;
      const lit = !!this.litAt({ x, y }, t - this.time);
      if (lit && w < ONWARD && d > reach(this.heat, c)) {
        w += 0.14 * step;
        continue;
      }
      const go = Math.min(d, SPEED * wade(c) * slow * step);
      x += (dx / d) * go;
      y += (dy / d) * go;
      const warm =
        d <= reach(this.heat, c) ||
        lit ||
        this.pads.some((q) => q.kind === "stove" && q.level > 0 && far({ x, y }, q) <= STOVE * squeeze(c));
      w = warm ? Math.min(1, w + 0.14 * step) : w - chill(c) * step;
      if (w <= 0) return 0;
    }
    return w;
  }
  /** If the bell rings now: how many are outside, how many of them only just make it, and how many do not. */
  get odds() {
    const all = this.away.map((p) => this.arrives(p));
    return {
      out: all.length,
      close: all.filter((w) => w > 0 && w < CLOSE).length,
      lost: all.filter((w) => w <= 0).length,
    };
  }

  /* ---------- what the player can do ---------- */
  feed() {
    if (this.outcome) return false;
    const f = this.fuel;
    if (!f) {
      this.events.push({ e: "empty" });
      return false;
    }
    const gain = HEAT[f] * this.power;
    if (this.heat + gain * 0.5 > this.cap) {
      this.events.push({ e: "full" });
      return false;
    }
    this.stock[f]--;
    this.heat = Math.min(this.cap, this.heat + gain);
    this.events.push({ e: "fed", what: f });
    return true;
  }
  send(j: Job, by: 1 | -1) {
    if (this.outcome || (j === "coal" && !this.level.mine)) return false;
    if (by < 0) {
      if (this.crew[j] <= 0) return false;
      this.crew[j]--;
      return true;
    }
    if (this.crew.wood + this.crew.coal >= this.people.filter((p) => p.state !== "lost" && p.state !== "frozen").length)
      return false;
    this.crew[j]++;
    return true;
  }
  bell() {
    if (this.outcome) return false;
    this.home = !this.home;
    this.events.push({ e: "bell", home: this.home });
    return true;
  }
  build(i: number) {
    const p = this.pads[i];
    if (this.outcome || !p || p.level >= p.max || this.stock.wood < this.cost(p)) return false;
    this.stock.wood -= this.cost(p);
    p.level++;
    this.events.push({ e: "built", kind: p.kind, at: { x: p.x, y: p.y } });
    return true;
  }
  /** A few logs on a small fire out in the snow. */
  light(i: number) {
    const f = this.fires[i];
    if (this.outcome || !f || f.left > EMBERS || this.stock.wood < LOGS) return false;
    this.stock.wood -= LOGS;
    f.left += BURN;
    this.events.push({ e: "lit", at: { x: f.x, y: f.y } });
    return true;
  }
  /** Someone from the fire goes out and carries a frozen person home. */
  help(id: number) {
    const who = this.people[id];
    if (this.outcome || !who || who.state !== "frozen" || who.with >= 0) return false;
    let best: Person | null = null,
      d = 1e9;
    for (const p of this.people)
      if (p.state === "rest" && p.warm > 0.4 && !p.coming) {
        const q = far(p, who) - p.warm * 60 + (p.job ? 25 : 0);
        if (q < d) {
          d = q;
          best = p;
        }
      }
    if (!best) return false;
    best.state = "help";
    best.with = id;
    best.house = best.spot = -1;
    who.with = best.id;
    this.events.push({ e: "help", id: best.id });
    return true;
  }
  answer(yes: boolean) {
    const g = this.gate;
    if (!g || this.outcome) return false;
    this.gate = null;
    if (!yes) {
      this.sent += g.n;
      this.events.push({ e: "went", asked: true });
      return true;
    }
    for (let i = 0; i < g.n; i++)
      this.add({ x: GATE.x - 10 - (i % 3) * 13, y: GATE.y - 5 + (i % 2) * 11 }, g.warm).coming = this.fires.length > 0;
    this.events.push({ e: "came", n: g.n });
    return true;
  }

  /* ---------- one step ---------- */
  advance(dt: number) {
    this.spare += dt;
    while (this.spare > DT - 1e-9) {
      this.spare -= DT;
      this.tick();
    }
  }
  private go(p: Person, to: P, speed: number, near = 1.5) {
    const dx = to.x - p.x,
      dy = to.y - p.y,
      d = Math.sqrt(dx * dx + dy * dy);
    if (d <= near) {
      p.moving = false;
      return true;
    }
    const s = Math.min(d, speed * DT);
    p.x += (dx / d) * s;
    p.y += (dy / d) * s;
    p.moving = true;
    if (Math.abs(dx) > 2) p.face = dx < 0 ? -1 : 1;
    /* around the furnace, not through it */
    const fx = p.x - FIRE.x,
      fy = p.y - FIRE.y,
      f = Math.sqrt(fx * fx + fy * fy);
    if (f < 42 && far(to, FIRE) > 42) {
      const k = 42 / Math.max(1, f),
        side = dx * fy - dy * fx > 0 ? 1 : -1;
      p.x = FIRE.x + fx * k - fy * k * 0.012 * side * -1;
      p.y = FIRE.y + fy * k + fx * k * 0.012 * side * -1;
    }
    return false;
  }
  /** The best place to rest: a free spot in the warm circle, then a house, then any spot. */
  private settle(p: Person) {
    const r = this.radius - 6,
      taken = new Set<number>(),
      full = this.pads.map(() => 0);
    for (const q of this.people)
      if (q !== p && q.state === "rest") {
        if (q.spot >= 0) taken.add(q.spot);
        if (q.house >= 0) full[q.house]++;
      }
    const free = SPOTS.findIndex((_, i) => !taken.has(i)),
      inside = free >= 0 && far(SPOTS[free], FIRE) <= r,
      room = this.pads.findIndex((q, i) => q.kind === "house" && q.level > 0 && full[i] < ROOM);
    p.spot = p.house = -1;
    if (inside || room < 0) p.spot = free < 0 ? SPOTS.length - 1 : free;
    else p.house = room;
  }
  private fine(p: Person) {
    if (p.house >= 0) return this.warmAt(this.pads[p.house]) || (p.warm > 0.45 && !(p.job && !this.home));
    return p.spot >= 0 && far(SPOTS[p.spot], FIRE) <= this.radius - 2;
  }
  private indoors(p: Person) {
    return p.state === "rest" && p.house >= 0 && far(p, this.pads[p.house]) < 6;
  }

  tick() {
    if (this.outcome) return;
    this.ticks++;
    const L = this.level,
      t = this.time,
      c = this.cold,
      pace = SPEED * wade(c),
      was = this.heat;
    if (!this.fuel) this.dry += DT;
    this.heat = Math.max(0, this.heat - (0.5 + 0.016 * this.heat) * hunger(c) * DT);
    if (was > 0 && this.heat <= 0) this.events.push({ e: "firedead" });
    for (const s of L.storms) {
      const k = Math.round(s.at * HZ);
      if (this.ticks === k - WARN * HZ || (k < WARN * HZ && this.ticks === 1))
        this.events.push({ e: "warn", cold: s.cold });
      if (this.ticks === k) this.events.push({ e: "storm", on: true });
      if (this.ticks === Math.round((s.at + s.len) * HZ)) this.events.push({ e: "storm", on: false });
    }
    for (const g of L.guests ?? [])
      if (this.ticks === Math.round(g.at * HZ)) {
        this.gate = { n: g.n, left: WAIT, warm: g.warm };
        this.events.push({ e: "knock", n: g.n });
      }
    for (const s of L.strays ?? [])
      if (this.ticks === Math.round(s.at * HZ)) {
        this.lie(s);
        this.events.push({ e: "stray", at: { x: s.x, y: s.y } });
      }
    for (const g of L.walkers ?? [])
      if (this.ticks === Math.round(g.at * HZ)) {
        const dx = FIRE.x - g.x,
          dy = FIRE.y - g.y,
          d = Math.sqrt(dx * dx + dy * dy);
        /* one behind the other */
        for (let i = 0; i < g.n; i++)
          this.add({ x: g.x - (dx / d) * 13 * i, y: g.y - (dy / d) * 13 * i }, g.warm).coming = true;
        this.events.push({ e: "walk", n: g.n, at: { x: g.x, y: g.y } });
      }
    for (const f of this.fires) f.left = Math.max(0, f.left - DT);
    if (this.gate && (this.gate.left -= DT) <= 0) {
      this.sent += this.gate.n;
      this.gate = null;
      this.events.push({ e: "went", asked: false });
    }
    /* hand out the jobs */
    const fit = this.people.filter((p) => p.state !== "lost" && p.state !== "frozen");
    while (this.crew.wood + this.crew.coal > fit.length)
      this.crew[this.crew.wood >= this.crew.coal ? "wood" : "coal"]--;
    for (const j of ["wood", "coal"] as Job[]) {
      const mine = fit.filter((p) => p.job === j);
      if (mine.length > this.crew[j]) {
        const p =
          mine.find((q) => q.state === "rest") ??
          mine.find((q) => q.state === "out") ??
          mine.find((q) => q.state === "work") ??
          mine[0];
        p.job = null;
        if (p.state === "out" || p.state === "work") {
          p.state = "back";
          p.load = null;
        }
      } else if (mine.length < this.crew[j]) {
        let best: Person | null = null;
        for (const p of fit) if (!p.job && p.state === "rest" && !p.coming && (!best || p.warm > best.warm)) best = p;
        if (best) best.job = j;
      }
    }
    for (const p of this.people) this.step(p, c, pace);
    const up = this.people.some((p) => p.state !== "lost" && p.state !== "frozen");
    this.still = up ? 0 : this.still + DT;
    if (this.alive + this.coming < L.need || this.still > 9) this.end(false);
    else if (t >= L.dawn) this.end(true);
  }
  private step(p: Person, c: number, pace: number) {
    if (p.state === "lost") return;
    const warm = this.warmAt(p),
      who = p.with >= 0 ? this.people[p.with] : null;
    if (p.state === "frozen") {
      if (who && who.state === "carry") {
        p.x = who.x;
        p.y = who.y;
        return;
      }
      if (warm) {
        p.t += DT;
        if (p.t >= THAW) {
          p.state = "rest";
          p.warm = 0.35;
          p.t = 0;
          p.spot = p.house = -1;
          if (this.fires.length && far(p, FIRE) > this.radius) p.coming = true;
          if (who) {
            who.state = "back";
            who.with = -1;
          }
          p.with = -1;
          this.events.push({ e: "thawed", id: p.id });
        }
        return;
      }
      p.t = 0;
      if ((p.warm -= (DT / FROZEN) * (c / 20)) <= -1) {
        p.state = "lost";
        if (who) {
          who.state = "back";
          who.with = -1;
        }
        p.with = -1;
        if (p.coming) this.lostFar++;
        else if (p.outside) this.lostOut++;
        else this.lostHome++;
        this.events.push({ e: "lost", id: p.id });
      }
      return;
    }
    const before = p.warm;
    p.warm = warm ? Math.min(1, p.warm + 0.14 * DT) : p.warm - chill(c) * (this.indoors(p) ? SHELTER : 1) * DT;
    if (before >= TURN && p.warm < TURN) this.events.push({ e: "cold", id: p.id });
    if (p.warm <= 0) {
      p.outside = p.state !== "rest";
      p.warm = 0;
      p.t = 0;
      p.load = null;
      p.job = null;
      p.spot = p.house = -1;
      if (who) {
        who.with = -1;
      }
      p.with = -1;
      p.state = "frozen";
      p.moving = false;
      this.events.push({ e: "froze", id: p.id });
      return;
    }
    if (p.coming && far(p, FIRE) <= Math.max(60, this.radius - 6)) p.coming = false;
    /* on the way home they stay at a small fire until they are warm enough */
    if (
      this.fires.length &&
      (p.coming || p.state === "back") &&
      p.warm < ONWARD &&
      far(p, FIRE) > this.radius &&
      this.litAt(p)
    ) {
      p.moving = false;
      return;
    }
    const site = p.job ? SITE[p.job] : null;
    if (p.state === "rest") {
      if (p.job && !this.home && p.warm >= READY && !(p.job === "wood" && this.trees <= 0)) {
        p.state = "out";
        p.spot = p.house = -1;
        return;
      }
      if (p.coming) {
        /* straight to the big fire, a bed can wait */
        this.go(p, FIRE, pace, 48);
        return;
      }
      if ((p.spot < 0 && p.house < 0) || (!this.fine(p) && this.ticks % 20 === p.id % 20)) this.settle(p);
      this.go(p, p.house >= 0 ? this.pads[p.house] : SPOTS[p.spot], pace);
    } else if (p.state === "out") {
      if (this.home || p.warm < TURN || !site) {
        p.state = "back";
        return;
      }
      const k = (p.id * 7) % 5;
      if (this.go(p, { x: site.x + (k - 2) * 13, y: site.y + ((k * 3) % 5) * 7 - 8 }, pace, REACH * 0.2)) {
        p.state = "work";
        p.t = WORK[p.job!] * (0.9 + this.rnd() * 0.2);
      }
    } else if (p.state === "work") {
      if (this.home || p.warm < TURN) {
        p.state = "back";
        return;
      }
      const b = p.t;
      p.t -= DT;
      if (((b * 1.4) | 0) !== ((p.t * 1.4) | 0)) this.events.push({ e: "chop", what: p.job!, at: { x: p.x, y: p.y } });
      if (p.t <= 0) {
        p.state = "back";
        p.load = p.job;
        if (p.job === "wood" && --this.trees === 0) this.events.push({ e: "bare" });
      }
    } else if (p.state === "back") {
      if (
        this.go(
          p,
          { x: FIRE.x + (((p.id * 3) % 5) - 2) * 9, y: FIRE.y + (((p.id * 7) % 5) - 2) * 9 },
          pace * (p.load ? 0.92 : 1),
          48,
        )
      ) {
        if (p.load) {
          this.stock[p.load] += LOAD[p.load];
          this.events.push({ e: "got", what: p.load, n: LOAD[p.load], at: { x: p.x, y: p.y } });
          p.load = null;
        }
        p.state = "rest";
      }
    } else if (p.state === "help") {
      if (!who || who.state !== "frozen") {
        p.state = "back";
        p.with = -1;
      } else if (this.go(p, who, pace * 1.1, 8)) p.state = "carry";
    } else if (p.state === "carry") {
      if (!who) {
        p.state = "back";
        return;
      }
      if (this.go(p, FIRE, pace * 0.85, 50)) {
        who.x = p.x + 10;
        who.y = p.y + 4;
        who.with = -1;
        p.with = -1;
        p.state = "rest";
      }
    }
  }
  private end(won: boolean) {
    this.outcome = { won, saved: this.alive, ice: this.people.filter((p) => p.state === "frozen").length };
    this.events.push({ e: "end", won });
  }
}
