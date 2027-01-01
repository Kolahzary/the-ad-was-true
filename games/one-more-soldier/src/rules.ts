// What happens on the road: no drawing in here and no luck. x goes across, away from the player z gets smaller.
import { t } from "../../../shared/texts.ts";
export const STEP = 1 / 60,
  /** Where the squad stands, and how fast it can run. */
  SZ = 3,
  RUN = 13,
  /** The horde comes in columns. */
  COLS = 11,
  DX = 0.385,
  X0 = -1.42,
  ROW = 0.44,
  MID = 0.5,
  TANKX = -3.35,
  TANKZ = -6.3,
  BELTX = 3.45,
  LEFT = -3.4,
  /** Shots get this far in the lane and beside it. */
  REACH = -11.5,
  OPEN = -8.5,
  FAST = 34,
  WAY = [-1.65, 2.65],
  /** Here the horde leaves the lane and runs at the squad. */
  OUT = -4.5,
  /** Here the barricade stands. */
  WOOD = -9.4,
  /** The squad on the screen and in the shots is never more than this. */
  SHOWN = 60,
  /** The ring runs along with the squad for so long before the throw. */
  RING = 2.5,
  /** A pot is in the air so long, burns so long, so far to both sides, and takes a soldier so often. */
  AIR = 2,
  BURN = 9,
  WIDE = 1.5,
  /** The fire begins so far in front of the squad. Whoever runs through it burns. */
  DEEP = 2.6,
  BITE = 0.3;

export type Gun = "fast" | "through" | "fan";
export type Kind = "strong" | "thrower" | "medic" | "mechanic";
export interface Hero {
  need: number;
  kind: Kind;
  /** strong: so many per cent more. thrower: what one bomb takes from a big one. */
  more?: number;
}
export type Part =
  | { rows: number; hp: number; /** only these columns */ cols?: [number, number] }
  | { gap: number }
  | {
      big: number;
      at?: number;
      gun?: Gun;
      more?: number;
      boss?: boolean;
      drum?: boolean;
      /** throws the pots: none come once it is gone */ cat?: boolean;
    }
  | { /** what it takes from a big one near it */ barrel: number; at: number; hp?: number };
export interface Level {
  id: string;
  name: string;
  /** What is new, shown before the first touch. */
  hint: string;
  squad: number;
  rate: number;
  /** Where the horde begins, and how fast it comes. */
  from: number;
  pace: number;
  /** Seconds from plate to plate, and what they bring, over and over: 1 to 9, "." nothing, a to i take away 1 to 9. */
  every: number;
  plates: string;
  /** The belt is empty after so many plates. */
  last?: number;
  /** The boss is faster once the shots can reach him. */
  charge?: number;
  tanks: Hero[];
  horde: Part[];
  /** Seconds until the barricade breaks. */
  wood?: number;
  /** [when, how many, how much each can take, where]: they run ahead of the others. */
  quick?: [number, number, number, number][];
  /** When somebody far behind throws a pot of burning pitch at the place where the squad stands then. */
  pots?: number[];
  /** Shots are blown aside: [seconds, how far for every step ahead], over and over. */
  wind?: [number, number][];
  /** Soldiers at the end for two and three stars. */
  stars: [number, number];
  look?: "evening" | "storm" | "night";
}
export interface Man {
  z0: number;
  dx: number;
  hp: number;
  max: number;
  f: number;
}
export interface Big {
  z0: number;
  x: number;
  w: number;
  hp: number;
  max: number;
  gun?: Gun;
  more: number;
  boss: boolean;
  drum: boolean;
  cat: boolean;
  hit: number;
}
export interface Barrel {
  z0: number;
  x: number;
  hp: number;
  dmg: number;
}
export interface Runner {
  x: number;
  z: number;
  hp: number;
  f: number;
  quick: boolean;
}
export type Event =
  | { e: "shot" | "plus" | "minus" | "healed"; n?: number }
  | { e: "hit"; x: number; z: number; big?: boolean }
  | { e: "dead"; x: number; z: number; f: number }
  | { e: "wood"; x: number }
  | { e: "woodgone" | "quick" }
  | { e: "tank"; x: number }
  | { e: "hero"; i: number; hero: Hero }
  | { e: "throw"; x: number; z: number }
  | { e: "blast"; x: number; z: number; r: number }
  | { e: "burst"; x: number; z: number; big: Big }
  | { e: "dropped"; x: number; z: number }
  | { e: "pot" | "fire" | "burnt"; x: number }
  | { e: "ash"; x: number; z: number }
  | { e: "bite"; x: number; z: number; n: number }
  | { e: "blow"; x: number; big: boolean };
/** A pot of pitch: it falls at `at`, and then the place burns until `end`. */
export interface Pot {
  x: number;
  at: number;
  end: number;
  /** When it takes the next soldier. */
  next: number;
}
export type Place = "tank" | "belt" | "lane";
export interface Run {
  l: Level;
  t: number;
  x: number;
  /** Where the finger wants the squad. */
  to: number;
  n: number;
  most: number;
  lost: number;
  /** How many the fire took, and how many the quick ones. */
  burnt: number;
  caught: number;
  power: number;
  rate: number;
  gun?: Gun;
  adv: number;
  cols: Man[][];
  bigs: Big[];
  barrels: Barrel[];
  shots: { x: number; z: number; d: number }[];
  runners: Runner[];
  acc: number;
  turn: number;
  tank: number;
  need: number;
  tankAt: number;
  every: number;
  belt: number;
  /** How many plates have gone by. */
  passed: number;
  throwAt: number;
  blast: number;
  flying: { x: number; z: number; t: number }[];
  healAt: number;
  medic: boolean;
  quick: number;
  hold: number;
  pots: Pot[];
  thrown: number;
  been: Place[];
  /** And whether it shot at some while others, beside them, were much nearer. */
  missed: boolean[];
  over: "" | "won" | "lost";
  why: "" | "boss" | "big" | "horde" | "barrel" | "red" | "pitch";
  ev: Event[];
}

/** Where soldier i stands around the middle of the squad. */
export const spot = (i: number) => {
  const a = i * 2.4,
    q = 0.3 * Math.sqrt(i) + (i ? 0.08 : 0);
  return [Math.cos(a) * q, Math.sin(a) * q * 0.85] as const;
};
export const placeOf = (x: number): Place => (x < WAY[0] ? "tank" : x > 2.75 ? "belt" : "lane");
/** Somebody is there who throws: from far away for ever, or the catapult on the road as long as it stands. */
const throws = (s: Run) => !s.l.horde.some((q) => "big" in q && q.cat) || s.bigs.some((b) => b.cat);
/** Seconds until the next pot is thrown at where the squad stands then. */
export const aimed = (s: Run) => (s.l.pots && throws(s) ? (s.l.pots[s.thrown] ?? Infinity) - s.t : Infinity);
/** What plate number i brings. */
export const plate = (l: Level, i: number) => {
  if (l.last !== undefined && i >= l.last) return 0;
  const c = l.plates.charCodeAt(i % l.plates.length);
  return c >= 97 ? 96 - c : c >= 48 && c <= 57 ? c - 48 : 0;
};
export const windAt = (l: Level, t: number) => {
  if (!l.wind) return 0;
  let q = t % l.wind.reduce((a, [s]) => a + s, 0);
  for (let i = 0; i < l.wind.length; i++) {
    const [s, w] = l.wind[i];
    if (q < s) {
      /* it turns within a second */
      const before = l.wind[(i + l.wind.length - 1) % l.wind.length][1];
      return before + (w - before) * Math.min(1, q);
    }
    q -= s;
  }
  return 0;
};
export const begin = (l: Level): Run => {
  const cols: Man[][] = Array.from({ length: COLS }, () => []),
    bigs: Big[] = [],
    barrels: Barrel[] = [];
  let row = 0;
  for (const part of l.horde) {
    const z0 = l.from - row * ROW;
    if ("big" in part) {
      bigs.push({
        z0,
        x: part.at ?? MID,
        w: part.drum ? 0.6 : 1,
        hp: part.big,
        max: part.big,
        gun: part.gun,
        more: part.more ?? 0,
        boss: !!part.boss,
        drum: !!part.drum,
        cat: !!part.cat,
        hit: 0,
      });
    } else if ("barrel" in part) barrels.push({ z0, x: part.at, hp: part.hp ?? 10, dmg: part.barrel });
    else if ("gap" in part) row += part.gap;
    else
      for (let r = 0; r < part.rows; r++, row++)
        for (let c = 0; c < COLS; c++) {
          if (part.cols && (c < part.cols[0] || c > part.cols[1])) continue;
          /* always the same disorder */
          const u = Math.sin(row * 127.1 + c * 311.7) * 43758.5453,
            v = u - Math.floor(u),
            q = v * 97 - Math.floor(v * 97);
          cols[c].push({
            z0: l.from - row * ROW + (v - 0.5) * 0.24,
            dx: (q - 0.5) * 0.17,
            hp: part.hp,
            max: part.hp,
            f: v,
          });
        }
  }
  /* nobody stands where a big one walks or a barrel rolls */
  for (let c = 0; c < COLS; c++) {
    const x = X0 + c * DX;
    for (const b of bigs)
      if (Math.abs(x - b.x) < b.w * 1.05)
        cols[c] = cols[c].filter((q) => Math.abs(q.z0 - b.z0) > (b.drum ? 0.6 : 0.95));
    for (const b of barrels)
      if (Math.abs(x - b.x) < 0.45) cols[c] = cols[c].filter((q) => Math.abs(q.z0 - b.z0) > 0.45);
    cols[c].sort((a, b) => b.z0 - a.z0);
  }
  return {
    l,
    t: 0,
    x: TANKX,
    to: TANKX,
    n: l.squad,
    most: l.squad,
    lost: 0,
    power: 1,
    rate: l.rate,
    adv: 0,
    cols,
    bigs,
    barrels,
    shots: [],
    runners: [],
    acc: 0,
    turn: 0,
    tank: 0,
    need: l.tanks[0]?.need ?? 0,
    tankAt: 0,
    every: l.every,
    belt: 0,
    passed: 0,
    throwAt: 0,
    blast: 0,
    flying: [],
    healAt: 0,
    medic: false,
    quick: 0,
    hold: 0,
    pots: [],
    thrown: 0,
    been: [],
    missed: [],
    burnt: 0,
    caught: 0,
    over: "",
    why: "",
    ev: [],
  };
};
export const front = (s: Run, c: number) => (s.cols[c].length ? s.cols[c][0].z0 + s.adv : -1e9);
/** The nearest of all who walk in the lane. */
export const nearest = (s: Run) => {
  let z = -1e9;
  for (let c = 0; c < COLS; c++) z = Math.max(z, front(s, c));
  for (const b of s.bigs) z = Math.max(z, b.z0 + s.adv);
  return z;
};
/** Who stands in front of the squad is farther away than somebody else. */
const beside = (s: Run) => {
  let z = -1e9;
  for (let c = 0; c < COLS; c++) if (Math.abs(X0 + c * DX - s.x) < 0.6) z = Math.max(z, front(s, c));
  for (const b of s.bigs) if (Math.abs(b.x - s.x) < 0.8) z = Math.max(z, b.z0 + s.adv);
  return placeOf(s.x) === "lane" && nearest(s) > z + 2;
};
export const colOf = (x: number) => Math.floor((x - X0) / DX + 0.5);
/** The barricade still stands. */
export const shut = (s: Run) => s.l.wood !== undefined && s.t < s.l.wood;
/** Somebody drums, so everybody walks faster. */
export const drummer = (s: Run) => s.bigs.find((b) => b.drum && b.z0 + s.adv > -17);

const lose = (s: Run, why: Run["why"], big: boolean) => {
  s.over = "lost";
  s.why = why;
  s.ev.push({ e: "blow", x: s.x, big });
};
const less = (s: Run, n: number) => {
  n = Math.min(n, s.n);
  s.n -= n;
  s.lost += n;
};
const more = (s: Run, n: number) => {
  s.n += n;
  s.most = Math.max(s.most, s.n);
};
const killed = (s: Run, c: number, i: number) => {
  const [u] = s.cols[c].splice(i, 1);
  u.hp = 0;
  s.ev.push({ e: "dead", x: X0 + c * DX + u.dx, z: u.z0 + s.adv, f: u.f });
};
const struck = (s: Run, c: number, i: number, d: number) => {
  const u = s.cols[c][i];
  if (!u) return;
  u.hp -= d;
  if (u.hp <= 0) killed(s, c, i);
};
const strikeBig = (s: Run, b: Big, d: number) => {
  b.hp -= d;
  b.hit = 0.12;
  if (b.hp > 0 || !s.bigs.includes(b)) return;
  s.bigs.splice(s.bigs.indexOf(b), 1);
  s.ev.push({ e: "burst", x: b.x, z: b.z0 + s.adv, big: b });
  if (b.gun) {
    s.gun = b.gun;
    s.power *= 1 + b.more / 100;
    if (b.gun === "fast") {
      s.power /= 2;
      s.rate *= 2;
    }
    s.hold = 0.8;
    /* only one of two guns: the other one is thrown away */
    for (const o of s.bigs)
      if (o.gun && Math.abs(o.z0 - b.z0) < 1.5) {
        o.gun = undefined;
        s.ev.push({ e: "dropped", x: o.x, z: o.z0 + s.adv });
      }
  }
  if (b.boss && !s.bigs.some((o) => o.boss)) s.over = "won";
};
/** Everybody around a point is gone; a big one only loses d. */
const blast = (s: Run, x: number, z: number, r: number, d: number) => {
  s.ev.push({ e: "blast", x, z, r });
  for (let c = 0; c < COLS; c++) {
    const w = r * r - (X0 + c * DX - x) ** 2;
    if (w <= 0) continue;
    const far = Math.sqrt(w);
    for (let i = s.cols[c].length - 1; i >= 0; i--) {
      const q = s.cols[c][i].z0 + s.adv - z;
      if (q > far) break;
      if (q >= -far) killed(s, c, i);
    }
  }
  s.runners = s.runners.filter((u) => {
    if (Math.hypot(u.x - x, u.z - z) > r) return true;
    s.ev.push({ e: "dead", x: u.x, z: u.z, f: u.f });
    return false;
  });
  for (const b of [...s.bigs]) if (Math.hypot(b.x - x, b.z0 + s.adv - z) < r + b.w * 0.6) strikeBig(s, b, d);
  for (const b of [...s.barrels]) if (Math.hypot(b.x - x, b.z0 + s.adv - z) < r) pop(s, b);
};
const pop = (s: Run, b: Barrel) => {
  const i = s.barrels.indexOf(b);
  if (i < 0) return;
  s.barrels.splice(i, 1);
  blast(s, b.x, b.z0 + s.adv, 1.75, b.dmg);
};
const heroOut = (s: Run) => {
  const hero = s.l.tanks[s.tank];
  if (hero.kind === "strong") s.power *= 1 + (hero.more ?? 100) / 100;
  else if (hero.kind === "thrower") {
    s.blast = hero.more ?? 100;
    s.throwAt = s.t + 1.5;
  } else if (hero.kind === "medic") {
    s.medic = true;
    s.healAt = s.t + 2;
  } else {
    /* the plate on its way keeps its place */
    s.belt *= 0.55;
    s.every *= 0.55;
  }
  more(s, 1);
  s.ev.push({ e: "hero", i: s.tank, hero });
  s.tank++;
  s.tankAt = s.t + 2.2;
  s.need = s.l.tanks[s.tank]?.need ?? 0;
};
/** One shot moves on. False when it has hit something or is too far away. */
const fly = (s: Run, q: Run["shots"][0], side: number) => {
  q.z -= FAST * STEP;
  q.x += side * FAST * STEP;
  for (let i = 0; i < s.runners.length; i++) {
    const u = s.runners[i];
    if (Math.abs(u.x - q.x) < 0.3 && q.z < u.z + 0.3 && q.z > u.z - 0.7) {
      u.hp -= q.d;
      s.ev.push({ e: "hit", x: u.x, z: u.z });
      if (u.hp <= 0) {
        s.runners.splice(i, 1);
        s.ev.push({ e: "dead", x: u.x, z: u.z, f: u.f });
      }
      return false;
    }
  }
  if (Math.abs(q.x - TANKX) < 1.55 && q.z < TANKZ) {
    if (s.tank < s.l.tanks.length && s.t > s.tankAt) {
      s.need -= q.d;
      s.ev.push({ e: "tank", x: q.x });
      if (s.need <= 0) heroOut(s);
    }
    return false;
  }
  const c = colOf(q.x);
  if (c < 0 || c >= COLS) return q.z > OPEN;
  if (shut(s) && q.z < WOOD) {
    s.ev.push({ e: "wood", x: q.x });
    return false;
  }
  const f = front(s, c);
  const barrel = s.barrels.find((b) => Math.abs(q.x - b.x) < 0.42 && q.z < b.z0 + s.adv + 0.3);
  if (barrel && barrel.z0 + s.adv + 0.3 > f) {
    barrel.hp -= q.d;
    s.ev.push({ e: "hit", x: q.x, z: barrel.z0 + s.adv + 0.3 });
    if (barrel.hp <= 0) pop(s, barrel);
    return false;
  }
  const b = s.bigs.find((b) => Math.abs(q.x - b.x) < b.w && q.z < b.z0 + s.adv + 0.55);
  if (b && b.z0 + s.adv + 0.3 > f) {
    s.ev.push({ e: "hit", x: q.x, z: b.z0 + s.adv + 0.9, big: true });
    strikeBig(s, b, q.d);
    return false;
  }
  if (q.z < f + 0.2) {
    s.ev.push({ e: "hit", x: q.x, z: f });
    if (s.gun === "through") {
      for (let i = 4; i >= 0; i--) if (s.cols[c][i] && s.cols[c][i].z0 + s.adv > f - 2) struck(s, c, i, q.d);
    } else struck(s, c, 0, q.d);
    if (s.gun === "fan")
      for (const o of [c - 2, c - 1, c + 1, c + 2])
        if (o >= 0 && o < COLS && Math.abs(front(s, o) - f) < 0.8) struck(s, o, 0, q.d);
    return false;
  }
  return q.z > REACH;
};
export const step = (s: Run) => {
  if (s.over) return;
  const l = s.l,
    dt = STEP;
  s.t += dt;
  /* the finger pulls, the squad runs after it and slows down just before it is there */
  const go = Math.max(LEFT, Math.min(BELTX, s.to)) - s.x;
  s.x += Math.sign(go) * Math.min(Math.abs(go), Math.min(RUN, 0.6 + Math.abs(go) * 20) * dt);
  if (((s.t * 4) | 0) !== (((s.t - dt) * 4) | 0)) (s.been.push(placeOf(s.x)), s.missed.push(beside(s)));
  /* burning pitch: it falls where the squad was when it was thrown */
  if (aimed(s) < 0) {
    s.thrown++;
    s.pots.push({ x: s.x, at: s.t + AIR, end: s.t + AIR + BURN, next: s.t + AIR });
    s.ev.push({ e: "pot", x: s.x });
  }
  for (const p of s.pots) {
    if (s.t < p.at) continue;
    if (s.t - dt < p.at) s.ev.push({ e: "fire", x: p.x });
    if (Math.abs(s.x - p.x) >= WIDE || s.t < p.next) continue;
    p.next = s.t + BITE;
    less(s, 1);
    s.burnt++;
    s.ev.push({ e: "burnt", x: s.x });
    if (!s.n) return lose(s, "pitch", false);
  }
  s.pots = s.pots.filter((p) => s.t < p.end);
  /* the horde */
  if (l.wood !== undefined && s.t >= l.wood && s.t - dt < l.wood) s.ev.push({ e: "woodgone" });
  if (!shut(s) || nearest(s) < WOOD - 0.7) s.adv += (s.hold > 0 ? 0.25 : drummer(s) ? 3 : 1) * l.pace * dt;
  s.hold -= dt;
  /* plates: one after the other, whether anybody is there or not */
  s.belt += dt;
  if (s.belt >= s.every) {
    s.belt -= s.every;
    const v = plate(l, s.passed++);
    if (v && placeOf(s.x) === "belt") {
      if (v > 0) {
        more(s, v);
        s.ev.push({ e: "plus", n: v });
      } else {
        less(s, -v);
        s.ev.push({ e: "minus", n: v });
        if (!s.n) return lose(s, "red", false);
      }
    }
  }
  /* the squad shoots by itself */
  s.acc += s.n * s.rate * dt;
  while (s.acc >= 1) {
    s.acc--;
    s.turn = (s.turn + 1) % s.n;
    const [a, b] = spot(s.turn % SHOWN);
    s.shots.push({ x: s.x + a + 0.07, z: SZ + b - 1.4, d: s.power });
    if (s.shots.length % 3 === 0) s.ev.push({ e: "shot" });
  }
  const side = windAt(l, s.t);
  s.shots = s.shots.filter((q) => fly(s, q, side));
  if (s.over) return;
  /* what the heroes can do */
  if (s.blast && s.t > s.throwAt) {
    const x = Math.max(WAY[0] + 0.3, Math.min(WAY[1] - 0.3, s.x));
    let z = -1e9;
    for (let c = colOf(x) - 1; c <= colOf(x) + 1; c++) if (c >= 0 && c < COLS) z = Math.max(z, front(s, c));
    for (const b of s.bigs) if (Math.abs(b.x - x) < b.w) z = Math.max(z, b.z0 + s.adv);
    if (placeOf(s.x) === "lane" && !shut(s) && z > REACH - 1) {
      s.flying.push({ x, z: z - 0.5, t: 0.7 });
      s.ev.push({ e: "throw", x, z: z - 0.5 });
      s.throwAt = s.t + 2;
    }
  }
  for (const g of s.flying) g.t -= dt;
  for (const g of s.flying.filter((g) => g.t <= 0)) blast(s, g.x, g.z, 1.75, s.blast);
  s.flying = s.flying.filter((g) => g.t > 0);
  if (s.over) return;
  if (s.medic && s.t > s.healAt && s.lost > 0) {
    s.lost--;
    more(s, 1);
    s.healAt = s.t + 2.5;
    s.ev.push({ e: "healed" });
  }
  /* the big ones: once they are here it is over */
  for (const b of s.bigs) {
    b.hit -= dt;
    const z = b.z0 + s.adv;
    if (b.boss && z > REACH - 1 && !shut(s)) b.z0 += (l.charge ?? 0) * dt;
    if (z > SZ - 2.6) return lose(s, b.boss ? "boss" : "big", true);
  }
  for (const b of s.barrels)
    if (b.z0 + s.adv > SZ - 2.2) {
      s.barrels.splice(s.barrels.indexOf(b), 1);
      s.ev.push({ e: "blast", x: b.x, z: SZ - 1.6, r: 1.75 });
      less(s, 8);
      if (!s.n) return lose(s, "barrel", false);
      break;
    }
  /* who gets out of the lane runs at the squad: one for one */
  for (let c = 0; c < COLS; c++)
    while (front(s, c) > OUT) {
      const u = s.cols[c].shift()!;
      s.runners.push({ x: X0 + c * DX + u.dx, z: u.z0 + s.adv, hp: u.hp, f: u.f, quick: false });
      u.hp = 0;
    }
  const q = l.quick?.[s.quick];
  if (q && s.t > q[0]) {
    s.quick++;
    const z = Math.min(OUT - 1, Math.max(-16, nearest(s) + 0.4));
    for (let i = 0; i < q[1]; i++)
      s.runners.push({
        x: q[3] + ((i % 3) - 1) * 0.42,
        z: z - ((i / 3) | 0) * 0.7 - (i % 3) * 0.2,
        hp: q[2],
        f: (i * 0.37) % 1,
        quick: true,
      });
    s.ev.push({ e: "quick" });
  }
  s.runners = s.runners.filter((u) => {
    const dx = s.x - u.x,
      dz = SZ - 0.6 - u.z,
      d = Math.hypot(dx, dz);
    if (d < 0.55 + 0.2 * Math.sqrt(Math.min(SHOWN, s.n))) {
      less(s, 1);
      if (u.quick) s.caught++;
      s.ev.push({ e: "bite", x: u.x, z: u.z, n: 1 });
      return false;
    }
    if (s.pots.length && u.z > SZ - DEEP && s.pots.some((p) => s.t >= p.at && Math.abs(u.x - p.x) < WIDE)) {
      s.ev.push({ e: "dead", x: u.x, z: u.z, f: u.f }, { e: "ash", x: u.x, z: u.z });
      return false;
    }
    const v = (u.quick ? 4.4 : 3.4) * dt,
      /* in the lane they run straight on */
      side = u.z < OUT ? 0 : dx / d;
    u.x += side * v;
    u.z += (u.z < OUT ? 1 : dz / d) * v;
    return true;
  });
  if (s.n <= 0) lose(s, "horde", false);
};
export const starsOf = (s: Run) => (s.over !== "won" ? 0 : s.n >= s.l.stars[1] ? 3 : s.n >= s.l.stars[0] ? 2 : 1);

/** Where the squad was in the last seconds. */
export const spent = (s: Run, sec: number) => {
  const a = s.been.slice(-sec * 4),
    of = (p: Place) => Math.round(a.filter((q) => q === p).length / 4);
  const missed = Math.round(s.missed.slice(-sec * 4).filter(Boolean).length / 4);
  return { tank: of("tank"), belt: of("belt"), lane: of("lane"), missed, all: Math.round(a.length / 4) };
};
/** Why it was lost, and what helps. */
export const why = (s: Run): string => {
  const p = spent(s, 20),
    boss = s.bigs.find((b) => b.boss),
    tank = s.l.tanks[s.tank];
  if (s.why === "pitch")
    return t("The whole squad stood in the fire. Step out of it, and lead the next pot to where you needn't be.");
  if (s.why === "red") return t("The red plates take soldiers away. Step aside when one comes.");
  if (s.why === "barrel") return t("A barrel rolled into the squad. Shoot it while it is still among the horde.");
  /* as many as ever stood there together are gone in the fire: then nothing else is worth a word */
  if (s.burnt >= 5 && s.burnt >= s.most * 0.7 && s.burnt > s.caught)
    return t(
      "The fire took {n} of your soldiers. Lead the pot to where you needn't be, and step aside before it lands.",
      {
        n: s.burnt,
      },
    );
  if (s.caught >= 2 && s.why === "horde" && s.most >= 4 && s.t < 45)
    return t("The quick ones run ahead of the others. Meet them in the middle, as soon as they come out.");
  if (tank && p.tank >= 7)
    return t("The tank could wait: {n} of the last {all} seconds went into it, and {left} were still left.", {
      n: p.tank,
      all: p.all,
      left: Math.ceil(s.need),
    });
  if (s.bigs.some((b) => b.drum && b.z0 + s.adv > REACH - 6) && s.why !== "boss")
    return t("The drummer makes all of them faster. Dig a way to him first.");
  if (p.belt >= 9)
    return t(
      "Enough soldiers are of no use if nobody shoots: you stood at the belt for {n} of the last {all} seconds.",
      { n: p.belt, all: p.all },
    );
  /* only on the first road: later a good plan, too, shoots past the nearest ones to get at somebody behind them */
  if (s.l.id === "road" && p.missed >= 5 && p.missed * 2 >= p.lane)
    return t(
      "Most of them walked past your shots. Those fly straight ahead: in the middle, follow whoever is nearest.",
    );
  if (s.why === "boss" && boss) {
    const left = Math.ceil(boss.hp);
    if (!s.gun && s.l.horde.some((q) => "big" in q && q.gun))
      return t("Without a better gun nobody stops him. A big one carries it: clear the way to him.");
    return s.most < s.l.stars[0] * 0.7
      ? t(
          "He had {left} left, and you were never more than {n}. Fetch more soldiers while the horde is still far away.",
          { left, n: s.most },
        )
      : t("He had {left} left. Clear the way to him earlier, then every shot hits him.", { left });
  }
  if (s.why === "big") return t("The big one got through. Shoot him as soon as the shots reach him.");
  return s.most < 12
    ? t("You were {n} at most. That is too few: the belt brings one soldier after the other.", { n: s.most })
    : t("The horde ran you over. Cut into it before it gets out of the lane.");
};
