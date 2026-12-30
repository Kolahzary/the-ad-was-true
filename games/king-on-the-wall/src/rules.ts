// King on the wall: the rules. Nothing here draws, looks at a clock or calls Math.random. Only + - * / and square roots
// are used, which every processor rounds the same way, so the same siege and the same taps always end the same.
import type { Level } from "./levels";
export const HZ = 60,
  DT = 1 / HZ;
/** The field from above: x across, y up the lanes. The wall is at y = 0, the vegetables come from FAR. */
export const LANES = [-3.2, 0, 3.2],
  FAR = 14.5,
  HOME = 1.9,
  TOP = 9.8,
  REACH = 9.5;
const COLS = [-0.96, 0.32, -0.32, 0.96];
export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v),
  dist = (x: number, y: number) => Math.sqrt(x * x + y * y);

export type Kind =
  "turnip" | "radish" | "cabbage" | "onion" | "shallot" | "chilli" | "potato" | "carrot" | "boss" | "bean";
/** r: half its width. push: how hard it pushes a stone. armour: taken off every hit. every: seconds between hits. */
export interface Info {
  hp: number;
  speed: number;
  dmg: number;
  every: number;
  pay: number;
  r: number;
  push: number;
  armour: number;
}
export const KIND: Record<Kind, Info> = {
  turnip: { hp: 20, speed: 0.85, dmg: 3, every: 1, pay: 3, r: 0.3, push: 1, armour: 0 },
  radish: { hp: 11, speed: 1.75, dmg: 2, every: 0.8, pay: 2, r: 0.25, push: 0.7, armour: 0 },
  cabbage: { hp: 34, speed: 0.72, dmg: 4, every: 1.1, pay: 6, r: 0.34, push: 1.2, armour: 4 },
  onion: { hp: 26, speed: 0.8, dmg: 3, every: 1, pay: 3, r: 0.33, push: 1, armour: 0 },
  shallot: { hp: 9, speed: 1.35, dmg: 2, every: 0.8, pay: 1, r: 0.21, push: 0.5, armour: 0 },
  chilli: { hp: 18, speed: 1.5, dmg: 12, every: 1, pay: 5, r: 0.26, push: 0.7, armour: 0 },
  potato: { hp: 170, speed: 0.5, dmg: 11, every: 1.4, pay: 18, r: 0.62, push: 3.5, armour: 1 },
  carrot: { hp: 55, speed: 2.1, dmg: 0, every: 1, pay: 35, r: 0.3, push: 0, armour: 0 },
  bean: { hp: 15, speed: 1.15, dmg: 3, every: 0.9, pay: 3, r: 0.24, push: 0, armour: 0 },
  boss: { hp: 900, speed: 0.34, dmg: 22, every: 1.6, pay: 100, r: 1.05, push: 7, armour: 1 },
};
export const LETTER: Record<string, Kind | "stone"> = {
  t: "turnip",
  r: "radish",
  c: "cabbage",
  o: "onion",
  h: "chilli",
  p: "potato",
  g: "carrot",
  B: "boss",
  b: "bean",
  s: "stone",
};

export type Pad = "a0" | "a1" | "a2" | "f0" | "f1" | "f2" | "bow" | "spoon" | "mend";
export const PADS: Pad[] = ["a0", "a1", "a2", "f0", "f1", "f2", "bow", "spoon", "mend"];
export const COST = { a: [40, 75, 130], f: [35, 65, 110], bow: [60, 110, 180], spoon: [90, 140, 210] },
  MEND = 25;
/** What each step buys. Archers and forks: how many, and how good. */
export const ARCHERS = [
    [0, 0],
    [2, 6],
    [3, 8.5],
    [4, 11.5],
  ],
  FORKS = [
    [0, 0, 0],
    [2, 45, 6],
    [3, 72, 9],
    [4, 105, 13],
  ];
export const BOW = [
    [14, 0.62, 0.75],
    [18, 0.6, 0.8],
    [23, 0.58, 0.85],
    [29, 0.56, 0.9],
  ],
  SPOON = [
    [0, 9, 0],
    [16, 3.6, 1.2],
    [22, 3.4, 1.3],
    [30, 3.2, 1.4],
  ];
export const CRASH = 34,
  STONE = 150;

export interface Foe {
  id: number;
  kind: Kind;
  lane: number;
  x: number;
  y: number;
  py: number;
  hp: number;
  max: number;
  wait: number;
  hit: number;
  busy: "" | "fight" | "push";
  back: number;
  call: number;
  /** on the way to the next lane: where across it wants to be */ to: number | null;
  /** a bean in the air: how much of the jump is left, 1 to 0 */ air: number;
}
/** A signpost beside a lane. Whoever can read goes at y where it points: to `to` when it is on, to `off` when it is not. That may be
 *  the same lane, then they walk straight on. */
export interface Sign {
  from: number;
  to: number;
  off: number;
  y: number;
  on: boolean;
}
export interface Stone {
  id: number;
  lane: number;
  y: number;
  py: number;
  hp: number;
  max: number;
  v: number;
  hit: number;
  push: number;
  hold: number;
  /** seconds without anyone pushing */ alone: number;
}
export interface Fork {
  id: number;
  lane: number;
  col: number;
  x: number;
  y: number;
  py: number;
  hp: number;
  max: number;
  wait: number;
  hit: number;
  busy: "" | "fight" | "push";
}
/** foe: what it flies at. It follows its target; if that is gone it lands where the target was. */
export interface Shot {
  kind: "arrow" | "bolt" | "ball";
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  T: number;
  dmg: number;
  r: number;
  foe: number;
  stone: number;
}
export interface Coming {
  at: number;
  lane: number;
  kind: Kind;
  col: number;
}
export type Event =
  | { e: "buy"; pad: Pad }
  | { e: "no"; pad: Pad }
  | { e: "shoot"; kind: Shot["kind"]; x: number; y: number }
  | { e: "land"; kind: Shot["kind"]; x: number; y: number; r: number; stone: boolean }
  | { e: "die"; kind: Kind; x: number; y: number; pay: number; hp: boolean }
  | { e: "forkdie" | "fork"; x: number; y: number }
  | { e: "wall"; dmg: number; x: number }
  | { e: "crash" | "smash" | "pushed" | "stone"; x: number; y: number; pay?: number }
  | { e: "wave"; n: number }
  | { e: "boom"; x: number; y: number }
  | { e: "gone"; x: number; y: number }
  | { e: "call"; x: number; y: number }
  | { e: "turn"; n: number; on: boolean }
  | { e: "jump"; x: number; y: number }
  | { e: "over"; won: boolean };

export class Siege {
  tick = 0;
  purse: number;
  /** how much of their usual strength the vegetables have, after some defeats */ readonly tired: number;
  wall = 100;
  foes: Foe[] = [];
  stones: Stone[] = [];
  forks: Fork[] = [];
  shots: Shot[] = [];
  events: Event[] = [];
  archers = [0, 0, 0];
  guards = [0, 0, 0];
  bow = 0;
  spoon = 0;
  mends = 0;
  signs: Sign[] = [];
  turns = 0;
  /** what the wall suffered from: who, and in which lane. And how many forks a chilli has hit */
  harm: { by: Kind | "stone"; lane: number; dmg: number }[] = [];
  blown = 0;
  outcome: { won: boolean; stars: number } | null = null;
  /** where the king aims: a place in a lane, or one vegetable or stone he keeps following */
  aim = { lane: 1, y: 6, foe: 0, stone: 0 };
  king = { x: 0, wait: 0, shot: 9 };
  wave = -1;
  rest = 0;
  coming: Coming[] = [];
  waveT = 0;
  readonly waves: { at: number; lane: number; kind: Kind | "stone"; n: number }[][];
  kills = 0;
  earned = 0;
  /** left and right have swapped sides */ readonly flipped: boolean;
  private rnd: () => number;
  private ids = 1;
  private bowWait: number[][] = [[], [], []];
  private spoonWait = 1;
  private born = [0, 0, 0];
  constructor(
    readonly level: Level,
    seed = 1,
    tries = 0,
  ) {
    this.rnd = random(seed * 7919 + 13);
    /* every defeat helps a little: coins, or where nobody is for hire, weaker vegetables */
    this.purse = level.purse + (level.shut?.length === 3 ? 0 : Math.min(6, tries) * 15);
    this.tired = level.shut?.length === 3 ? 1 - Math.min(6, tries) * 0.05 : 1;
    const flip = (this.flipped = !level.fixed && this.rnd() < 0.5);
    this.waves = level.waves.map((w) =>
      w.split(" ").map((g) => {
        const m = /^([012])([a-zB])(\d*)(?:@([\d.]+))?$/.exec(g);
        if (!m) throw new Error(`${level.id}: cannot read ${g}`);
        return { lane: flip ? 2 - +m[1] : +m[1], kind: LETTER[m[2]], n: +(m[3] || 1), at: +(m[4] ?? 0) };
      }),
    );
    const side = (l: number) => (flip ? 2 - l : l);
    this.signs = (level.signs ?? []).map(([from, to, y, off = from]) => ({
      from: side(from),
      to: side(to),
      off: side(off),
      y,
      on: false,
    }));
    this.rest = level.first ?? 5;
    for (const p of level.gift ?? []) this.give(flip && /\d/.test(p) ? ((p[0] + (2 - +p[1])) as Pad) : p);
  }
  get t() {
    return this.tick * DT;
  }

  /* ---------- what the player can do: point, and tap a square ---------- */
  point(x: number, y: number) {
    let lane = 0;
    LANES.forEach((l, i) => {
      if (Math.abs(l - x) < Math.abs(LANES[lane] - x)) lane = i;
    });
    y = clamp(y, 0.6, FAR);
    this.aim = { lane, y, foe: 0, stone: 0 };
    let best = 1.1;
    for (const f of this.foes)
      if (f.lane === lane) {
        const d = dist(f.x - x, f.y - y) - KIND[f.kind].r * 0.7;
        if (d < best) {
          best = d;
          this.aim.foe = f.id;
        }
      }
    for (const f of this.foes)
      if (f.to !== null) {
        const d = dist(f.x - x, f.y - y) - KIND[f.kind].r * 0.7;
        if (d < best) {
          best = d;
          this.aim.lane = f.lane;
          this.aim.foe = f.id;
        }
      }
    for (const s of this.stones)
      if (s.lane === lane && Math.abs(s.y - y) < 0.55 && Math.abs(s.y - y) < best) {
        this.aim.foe = 0;
        this.aim.stone = s.id;
      }
  }
  /** Turns a signpost. */
  turn(n: number) {
    const s = this.signs[n];
    if (!s || this.outcome) return false;
    s.on = !s.on;
    this.turns++;
    this.events.push({ e: "turn", n, on: s.on });
    return true;
  }
  has(p: Pad) {
    if (/\d/.test(p) && this.level.shut?.includes(this.flipped ? 2 - +p[1] : +p[1])) return false;
    return p[0] === "a" || this.level.has.includes(p[0]);
  }
  /** How far something is built up. */
  built(p: Pad) {
    return p === "bow"
      ? this.bow
      : p === "spoon"
        ? this.spoon
        : p === "mend"
          ? 0
          : p[0] === "a"
            ? this.archers[+p[1]]
            : this.guards[+p[1]];
  }
  /** The price, or 0 when there is nothing left to buy there. */
  price(p: Pad): number {
    if (!this.has(p)) return 0;
    if (p === "mend") return this.wall < 100 ? MEND + this.mends * 10 : 0;
    const list = p === "bow" ? COST.bow : p === "spoon" ? COST.spoon : p[0] === "a" ? COST.a : COST.f;
    return list[this.built(p)] ?? 0;
  }
  buy(p: Pad): boolean {
    const c = this.price(p);
    if (this.outcome || !c || c > this.purse) {
      this.events.push({ e: "no", pad: p });
      return false;
    }
    this.purse -= c;
    this.give(p);
    this.events.push({ e: "buy", pad: p });
    return true;
  }
  private give(p: Pad) {
    if (p === "bow") this.bow++;
    else if (p === "spoon") {
      this.spoon++;
      this.spoonWait = 0.6;
    } else if (p === "mend") {
      this.mends++;
      this.wall = Math.min(100, this.wall + 20);
    } else if (p[0] === "a") {
      const l = +p[1];
      this.archers[l]++;
      this.bowWait[l].push(
        ...Array.from({ length: ARCHERS[this.archers[l]][0] - this.bowWait[l].length }, (_, i) => 0.3 + i * 0.2),
      );
    } else {
      const l = +p[1];
      this.guards[l]++;
      const [n, hp] = FORKS[this.guards[l]];
      for (const f of this.forks)
        if (f.lane === l) {
          f.hp += hp - f.max;
          f.max = hp;
          f.hp = hp;
        }
      while (this.forks.filter((f) => f.lane === l).length < n) this.recruit(l);
      this.born[l] = 0;
    }
  }
  private recruit(l: number) {
    const used = this.forks.filter((f) => f.lane === l).map((f) => f.col),
      col = [1, 2, 0, 3].find((c) => !used.includes(c))!,
      hp = FORKS[this.guards[l]][1];
    this.forks.push({
      id: this.ids++,
      lane: l,
      col,
      x: LANES[l] + [-0.96, -0.32, 0.32, 0.96][col],
      y: 0.3,
      py: 0.3,
      hp,
      max: hp,
      wait: 0.4,
      hit: 0,
      busy: "",
    });
    this.events.push({ e: "fork", x: LANES[l], y: 0.3 });
  }

  /* ---------- hits ---------- */
  private worth(n: number) {
    return Math.round(n * (this.level.pay ?? 1));
  }
  private pay(n: number) {
    this.purse += n;
    this.earned += n;
  }
  private hurt(f: Foe, dmg: number) {
    if (f.hp <= 0) return;
    f.hp -= Math.max(1, dmg - KIND[f.kind].armour);
    f.hit = 0.12;
    if (f.hp <= 0) this.die(f, true);
  }
  private die(f: Foe, paid: boolean) {
    f.hp = 0;
    const k = KIND[f.kind],
      pay = paid ? (f.kind === "carrot" ? k.pay : this.worth(k.pay)) : 0;
    this.kills++;
    if (pay) this.pay(pay);
    this.events.push({ e: "die", kind: f.kind, x: f.x, y: f.y, pay, hp: paid });
    if (f.kind === "onion") for (const d of [-0.24, 0.24]) this.foe("shallot", f.lane, f.x + d, f.y + 0.1);
    if (f.kind === "chilli") {
      this.events.push({ e: "boom", x: f.x, y: f.y });
      for (const o of [...this.foes]) if (o !== f && o.hp > 0 && dist(o.x - f.x, o.y - f.y) < 1.3) this.hurt(o, 24);
    }
  }
  private hurtStone(s: Stone, dmg: number) {
    if (s.hp <= 0) return;
    s.hp -= dmg;
    s.hit = 0.12;
    if (s.hp <= 0) {
      this.pay(this.worth(15));
      this.events.push({ e: "smash", x: LANES[s.lane], y: s.y, pay: this.worth(15) });
    }
  }
  private hurtWall(d: number, x: number, by: Kind | "stone", lane: number) {
    const h = this.harm.find((q) => q.by === by && q.lane === lane);
    if (h) h.dmg += d;
    else this.harm.push({ by, lane, dmg: d });
    this.wall = Math.max(0, this.wall - d);
    this.events.push({ e: "wall", dmg: d, x });
  }
  private foe(kind: Kind, lane: number, x: number, y: number) {
    const hp = KIND[kind].hp * (kind === "boss" ? (this.level.boss ?? 1) : this.level.tough) * this.tired;
    this.foes.push({
      id: this.ids++,
      kind,
      lane,
      x,
      y,
      py: y,
      hp,
      max: hp,
      wait: 0.3,
      hit: 0,
      busy: "",
      back: 0,
      call: 5,
      to: null,
      air: 0,
    });
  }

  /* ---------- one sixtieth of a second ---------- */
  step() {
    this.tick++;
    if (this.outcome) {
      this.fly();
      return;
    }
    this.spawn();
    this.pushing();
    this.walk();
    this.fighting();
    this.shoot();
    this.fly();
    this.foes = this.foes.filter((f) => f.hp > 0);
    this.stones = this.stones.filter((s) => s.hp > 0);
    for (const f of this.forks) if (f.hp <= 0) this.events.push({ e: "forkdie", x: f.x, y: f.y });
    this.forks = this.forks.filter((f) => f.hp > 0);
    if (this.wall <= 0) this.end(false);
    else if (this.wave === this.waves.length - 1 && !this.coming.length && !this.stonesLeft && !this.foes.length)
      this.end(true);
  }
  private stonesLeft = 0;
  private stoneAt: { at: number; lane: number }[] = [];
  private end(won: boolean) {
    this.outcome = { won, stars: !won ? 0 : this.wall >= 80 ? 3 : this.wall >= 45 ? 2 : 1 };
    this.stones = won ? [] : this.stones;
    this.events.push({ e: "over", won });
  }
  /** The wave that comes next while the field rests, for the warnings at the top of the lanes. */
  get next() {
    return this.coming.length || this.stonesLeft ? null : (this.waves[this.wave + 1] ?? null);
  }
  private spawn() {
    const last = this.wave >= this.waves.length - 1;
    if (!this.coming.length && !this.stonesLeft && !last) {
      if (this.wave >= 0 && this.foes.every((f) => f.kind === "carrot") && this.rest > 3.5) this.rest = 3.5;
      this.rest -= DT;
      if (this.rest <= 0) this.start();
    }
    this.waveT += DT;
    while (this.coming.length && this.coming[0].at <= this.waveT) {
      const c = this.coming.shift()!;
      this.foe(
        c.kind,
        c.lane,
        LANES[c.lane] + (KIND[c.kind].r > 0.5 ? 0 : COLS[c.col] + (this.rnd() - 0.5) * 0.12),
        FAR,
      );
    }
    for (const s of this.stoneAt)
      if (s.at <= this.waveT) {
        const hp = STONE * this.level.tough;
        this.stones.push({
          id: this.ids++,
          lane: s.lane,
          y: FAR - 0.9,
          py: FAR - 0.9,
          hp,
          max: hp,
          v: 0,
          hit: 0,
          push: 0,
          hold: 0,
          alone: 0,
        });
        this.events.push({ e: "stone", x: LANES[s.lane], y: FAR });
      }
    this.stoneAt = this.stoneAt.filter((s) => s.at > this.waveT);
    this.stonesLeft = this.stoneAt.length;
  }
  private start() {
    this.wave++;
    this.waveT = 0;
    this.rest = this.level.pause ?? 13;
    if (this.wave) this.pay(this.level.bonus ?? 15);
    this.events.push({ e: "wave", n: this.wave });
    for (const g of this.waves[this.wave]) {
      if (g.kind === "stone") {
        this.stoneAt.push({ at: g.at, lane: g.lane });
        continue;
      }
      const k = KIND[g.kind],
        row = k.r > 0.5 ? 1 : 4,
        gap = (k.r * 2 + 0.25) / k.speed;
      for (let i = 0; i < g.n; i++)
        this.coming.push({
          at: g.at + Math.floor(i / row) * gap + (row > 1 ? this.rnd() * 0.12 : 0),
          lane: g.lane,
          kind: g.kind,
          col: g.n - i <= g.n % row && g.n % row < 3 && g.n < 4 ? 1 + (i % 2) : i % 4,
        });
    }
    this.coming.sort((a, b) => a.at - b.at);
    this.stonesLeft = this.stoneAt.length;
  }
  /** Vegetables behind a stone push it down, forks in front of it push it up. */
  private pushing() {
    this.stones.sort((a, b) => b.y - a.y || a.id - b.id);
    const above: (Stone | null)[] = [null, null, null];
    for (const s of this.stones) {
      s.py = s.y;
      s.hit -= DT;
      let down = 0,
        up = 0;
      for (const f of this.foes) {
        if (f.lane !== s.lane || f.y < s.y || f.kind === "carrot" || f.kind === "bean" || f.to !== null) {
          continue;
        }
        const far = f.y - s.y - 0.55 - KIND[f.kind].r;
        f.busy = far < 0.75 ? "push" : f.busy;
        if (far < 0.75) down += KIND[f.kind].push;
      }
      /* a stone that touches the one before it pushes along */
      const up2 = above[s.lane];
      if (up2 && up2.y - s.y < 1.15) down += up2.push;
      above[s.lane] = s;
      const front = this.foes.some(
        (f) => f.lane === s.lane && f.y < s.y && f.y < HOME + 1.4 && f.kind !== "bean" && f.to === null,
      );
      for (const f of this.forks)
        if (f.lane === s.lane && f.y < s.y && s.y - f.y < 1.15 && !front) {
          up += 1.3 + 0.35 * this.guards[s.lane];
          f.busy = "push";
        }
      s.push = down;
      s.hold = up;
      s.v = clamp((down - up) * 0.15, -0.55, 0.6);
      s.y -= s.v * DT;
      if (up2 && up2.y < s.y + 1.05) {
        up2.y = s.y + 1.05;
        up2.v = Math.min(up2.v, s.v);
      }
      s.alone = down || up ? 0 : s.alone + DT;
      if (s.alone > 8) {
        s.hp = 0;
        this.events.push({ e: "smash", x: LANES[s.lane], y: s.y, pay: 0 });
        continue;
      }
      if (s.y >= TOP && s.v < 0) {
        s.hp = 0;
        this.pay(this.worth(30));
        this.events.push({ e: "pushed", x: LANES[s.lane], y: s.y, pay: this.worth(30) });
      } else if (s.y <= 1) {
        s.hp = 0;
        this.hurtWall(CRASH, LANES[s.lane], "stone", s.lane);
        this.events.push({ e: "crash", x: LANES[s.lane], y: 0.6 });
        for (const f of this.forks) if (f.lane === s.lane) f.hp -= 30;
      }
    }
  }
  private walk() {
    this.foes.sort((a, b) => a.y - b.y || a.id - b.id);
    for (let i = 0; i < this.foes.length; i++) {
      const f = this.foes[i],
        k = KIND[f.kind];
      f.py = f.y;
      f.hit -= DT;
      f.wait -= DT;
      if (f.busy === "fight") f.busy = "";
      if (this.signs.length && this.cross(f)) continue;
      if (f.kind === "bean" && this.hop(f)) continue;
      if (f.kind === "carrot") {
        if (f.back === 0) {
          f.y -= k.speed * DT;
          if (f.y < 5.5) f.back = 1.6;
        } else if (f.back > 0.01) {
          f.back -= DT;
          if (f.back <= 0.01) f.back = -1;
        } else {
          f.y += k.speed * 1.1 * DT;
          if (f.y > FAR) {
            f.hp = 0;
            this.events.push({ e: "gone", x: f.x, y: f.y });
          }
        }
        continue;
      }
      let to = f.y - k.speed * DT,
        push = false;
      for (const s of this.stones)
        if (s.lane === f.lane && s.hp > 0 && f.py >= s.y - 0.2) {
          const lim = s.y + 0.55 + k.r;
          if (to < lim) {
            to = lim;
            push = true;
          }
        }
      if (!push) f.busy = "";
      for (let j = i - 1; j >= 0 && this.foes[j].y > f.y - 2; j--) {
        const o = this.foes[j],
          R = k.r + KIND[o.kind].r;
        if (o.lane === f.lane && o.kind !== "carrot" && o.hp > 0 && Math.abs(o.x - f.x) < R * 0.85) {
          const q = o.y + R;
          if (to < q) to = Math.min(f.y, q);
        }
      }
      for (const g of this.forks)
        if (g.lane === f.lane && g.hp > 0) {
          const lim = g.y + 0.3 + k.r;
          if (to < lim && f.y > g.y - 0.2) {
            to = Math.max(to, Math.min(f.y, lim));
          }
        }
      f.y = push ? to : Math.max(Math.min(to, f.y), 0.25 + k.r);
      if (f.kind === "boss") {
        f.call -= DT;
        if (f.call <= 0 && f.y < FAR - 2) {
          f.call = 9;
          this.events.push({ e: "call", x: f.x, y: f.y });
          for (const l of this.level.lanes.map((n) => (this.flipped ? 2 - n : n)).sort())
            if (l !== f.lane)
              for (let c = 0; c < 3; c++)
                this.foe(this.level.calls ?? "radish", l, LANES[l] + COLS[c], FAR + (c % 2) * 0.4);
        }
      }
    }
    for (const g of this.forks) {
      g.py = g.y;
      g.hit -= DT;
      g.wait -= DT;
      let to = HOME;
      const s = this.stones.find((q) => q.lane === g.lane && q.hp > 0 && q.y - g.y < 1.6 && q.y > g.y);
      if (s) to = clamp(s.y - 0.9, 0.3, TOP);
      const d = to - g.y,
        v = (Math.abs(s ? d : 0) > 0 ? 2.6 : 1.6) * DT;
      g.y += clamp(d, -v, v);
      if (g.busy === "fight") g.busy = "";
      if (!s) g.busy = "";
    }
  }
  /** Past a sign they go where it points. */
  private cross(f: Foe) {
    if (f.to === null) {
      if (f.kind === "boss" && !this.level.reads) return false;
      const s = f.back
          ? undefined
          : this.signs.find((q) => q.from === f.lane && f.y > q.y && f.y - KIND[f.kind].speed * DT <= q.y),
        to = s ? (s.on ? s.to : s.off) : f.lane;
      if (to === f.lane) return false;
      f.to = LANES[to] + (f.x - LANES[f.lane]);
      f.lane = to;
      f.busy = "";
      if (this.aim.foe === f.id) this.aim.lane = to;
    }
    /* they hurry across, so going round is hardly longer */
    const v = (0.8 + KIND[f.kind].speed) * DT,
      d = f.to - f.x;
    f.x += clamp(d, -v, v);
    f.y -= KIND[f.kind].speed * 0.5 * DT;
    for (const s of this.stones)
      if (s.lane === f.lane && f.py >= s.y) f.y = Math.max(f.y, Math.min(f.py, s.y + 0.55 + KIND[f.kind].r));
    if (Math.abs(d) <= v) {
      f.x = f.to;
      f.to = null;
    }
    return true;
  }
  /** A bean jumps over the first fork or stone in its way, and lands behind it. Whoever pushes the stone is jumped over first. */
  private hop(f: Foe) {
    if (f.air <= 0) {
      const near = (y: number, d: number) => f.y > y && f.y - y < d,
        queue = this.foes.some((o) => o.lane === f.lane && o.busy === "push" && near(o.y, 0.9));
      if (
        !this.stones.some((s) => s.lane === f.lane && near(s.y, queue ? 2.9 : 1)) &&
        !this.forks.some((g) => g.lane === f.lane && near(g.y, 0.75))
      )
        return false;
      f.air = 1;
      this.events.push({ e: "jump", x: f.x, y: f.y });
    }
    f.busy = "";
    f.air = Math.max(0, f.air - DT / 0.75);
    f.y = Math.max(0.25 + KIND.bean.r, f.y - 2.5 * DT);
    return true;
  }
  private fighting() {
    for (const f of this.foes) {
      if (f.hp <= 0 || f.kind === "carrot" || f.air > 0 || f.to !== null) continue;
      const k = KIND[f.kind];
      let g: Fork | null = null,
        best = 9;
      for (const o of this.forks)
        if (o.lane === f.lane && o.hp > 0 && f.kind !== "bean") {
          const dy = f.y - o.y,
            d = Math.abs(o.x - f.x);
          if (dy > -0.3 && dy < 0.45 + k.r && d < best) {
            best = d;
            g = o;
          }
        }
      const wall = f.y <= 0.35 + k.r;
      if (!g && !wall) continue;
      if (f.busy === "push") continue;
      f.busy = "fight";
      if (f.kind === "chilli") {
        for (const o of this.forks)
          if (o.lane === f.lane && Math.abs(o.y - f.y) < 1.6) {
            o.hp -= 45;
            this.blown++;
            o.hit = 0.15;
          }
        if (!g || wall) this.hurtWall(k.dmg, f.x, f.kind, f.lane);
        this.die(f, false);
        continue;
      }
      if (f.wait > 0) continue;
      f.wait = k.every;
      if (g) {
        g.hp -= k.dmg;
        g.hit = 0.12;
      } else this.hurtWall(k.dmg, f.x, f.kind, f.lane);
    }
    for (const g of this.forks) {
      if (g.hp <= 0) continue;
      let t: Foe | null = null,
        best = 1.5;
      for (const f of this.foes)
        if (f.lane === g.lane && f.hp > 0 && f.kind !== "carrot" && f.kind !== "bean") {
          const d = dist(f.x - g.x, f.y - g.y) - KIND[f.kind].r;
          if (d < best) {
            best = d;
            t = f;
          }
        }
      if (!t || g.busy === "push") continue;
      g.busy = "fight";
      if (g.wait <= 0) {
        g.wait = 0.8;
        this.hurt(t, FORKS[this.guards[g.lane]][2]);
      }
    }
    for (const l of [0, 1, 2]) {
      const n = FORKS[this.guards[l]][0];
      if (!n || this.forks.filter((f) => f.lane === l).length >= n) {
        this.born[l] = 0;
        continue;
      }
      this.born[l] += DT;
      if (this.born[l] >= 6.5) {
        this.born[l] = 0;
        this.recruit(l);
      }
    }
  }
  /** What the king shoots at: what he follows, else whatever is closest to the spot, else the first one in the lane. */
  target(): { foe?: Foe; stone?: Stone } | null {
    const a = this.aim,
      l = this.foes.filter((f) => f.lane === a.lane && f.hp > 0 && f.y < FAR - 0.6),
      f = l.find((q) => q.id === a.foe),
      s = this.stones.find((q) => q.id === a.stone && q.hp > 0);
    if (f) return { foe: f };
    if (s) return { stone: s };
    let b: Foe | undefined,
      best = 2.2;
    for (const q of l) {
      const d = Math.abs(q.y - a.y);
      if (d < best) {
        best = d;
        b = q;
      }
    }
    if (!b) b = l.reduce<Foe | undefined>((m, q) => (!m || q.y < m.y ? q : m), undefined);
    return b ? { foe: b } : null;
  }
  private shoot() {
    const K = this.king,
      to = LANES[this.aim.lane],
      d = to - K.x,
      v = 7 * DT;
    K.x += clamp(d, -v, v);
    K.wait -= DT;
    K.shot += DT;
    const f = this.foes.find((q) => q.id === this.aim.foe),
      st = this.stones.find((q) => q.id === this.aim.stone);
    if (f) this.aim.y = clamp(f.y, 0.6, FAR);
    else this.aim.foe = 0;
    if (st) this.aim.y = st.y;
    else this.aim.stone = 0;
    if (K.wait <= 0 && Math.abs(K.x - to) < 0.5) {
      const t = this.target();
      if (t) {
        const [dmg, every, r] = BOW[this.bow],
          x = t.foe?.x ?? LANES[t.stone!.lane],
          y = (t.foe ?? t.stone)!.y;
        K.wait = every;
        K.shot = 0;
        this.shots.push({
          kind: "bolt",
          x: K.x,
          y: -0.6,
          tx: x,
          ty: y,
          t: 0,
          T: 0.16 + y * 0.022,
          dmg,
          r,
          foe: t.foe?.id ?? 0,
          stone: t.stone?.id ?? 0,
        });
        this.events.push({ e: "shoot", kind: "bolt", x: K.x, y: -0.6 });
      }
    }
    for (const l of [0, 1, 2]) {
      const list = this.bowWait[l];
      if (!list.length) continue;
      let f: Foe | undefined;
      const near = this.stones.find((q) => q.lane === l && q.y < REACH && q.push > 0);
      for (const q of this.foes)
        if (q.lane === l && q.hp > 0 && (q.y < REACH || (near && q.y > near.y)) && (!f || q.y < f.y)) f = q;
      for (let i = 0; i < list.length; i++) {
        list[i] -= DT;
        if (list[i] > 0 || !f) continue;
        list[i] = 0.85;
        const x = LANES[l] + [-0.9, 0.9, -0.35, 0.35][i],
          s = this.stones.reduce<Stone | undefined>(
            (m, q) => (q.lane === l && q.y < f!.y && (!m || q.y < m.y) ? q : m),
            undefined,
          );
        /* arrows fly flat: a stone in the way takes them */
        const y = s ? s.y : f.y;
        this.shots.push({
          kind: "arrow",
          x,
          y: 0,
          tx: s ? x : f.x,
          ty: y,
          t: 0,
          T: 0.1 + y * 0.035,
          dmg: ARCHERS[this.archers[l]][1],
          r: 0,
          foe: s ? 0 : f.id,
          stone: s?.id ?? 0,
        });
        this.events.push({ e: "shoot", kind: "arrow", x, y: 0 });
      }
    }
    if (this.spoon) {
      this.spoonWait -= DT;
      const [dmg, every, r] = SPOON[this.spoon];
      if (this.spoonWait <= 0) {
        let b: Foe | undefined,
          most = 0;
        for (const q of this.foes)
          if (q.y > 1.5 && q.y < 12.5 && q.kind !== "carrot") {
            let n = 0;
            for (const o of this.foes)
              if (o.lane === q.lane && dist(o.x - q.x, o.y - q.y) < r) n += Math.min(o.hp, dmg);
            if (n > most) {
              most = n;
              b = q;
            }
          }
        if (b) {
          this.spoonWait = every;
          const T = 0.95,
            lead = b.busy ? 0 : KIND[b.kind].speed * T;
          this.shots.push({
            kind: "ball",
            x: 1.6,
            y: -0.9,
            tx: b.x,
            ty: Math.max(1, b.y - lead),
            t: 0,
            T,
            dmg,
            r,
            foe: 0,
            stone: 0,
          });
          this.events.push({ e: "shoot", kind: "ball", x: 1.6, y: -0.9 });
        }
      }
    }
  }
  private fly() {
    for (const s of this.shots) {
      s.t += DT;
      const f = s.foe ? this.foes.find((q) => q.id === s.foe) : undefined,
        st = s.stone ? this.stones.find((q) => q.id === s.stone) : undefined;
      if (f) {
        s.tx = f.x;
        s.ty = f.y;
      }
      if (st) s.ty = st.y;
      if (s.t < s.T || this.outcome) continue;
      this.events.push({ e: "land", kind: s.kind, x: s.tx, y: s.ty, r: s.r, stone: !!st });
      if (s.kind === "arrow") {
        if (f) this.hurt(f, s.dmg);
        else if (st) this.hurtStone(st, s.dmg * 0.3);
        continue;
      }
      if (st) this.hurtStone(st, s.dmg);
      const near = this.foes.filter(
        (q) => q !== f && q.hp > 0 && dist(q.x - s.tx, q.y - s.ty) < s.r + KIND[q.kind].r * 0.5,
      );
      if (f) this.hurt(f, s.dmg);
      for (const q of near) this.hurt(q, s.kind === "ball" ? s.dmg : s.dmg * 0.5);
      if (s.kind === "ball")
        for (const q of this.stones)
          if (dist(LANES[q.lane] - s.tx, q.y - s.ty) < s.r + 0.6) this.hurtStone(q, s.dmg * 0.6);
    }
    this.shots = this.shots.filter((s) => s.t < s.T);
  }
}
