// One day in the camp: what you carry, who is hungry, what the signs cost, and the two who help. The river is in river.ts. No page needed.
// Everything moves with the time that really went by, so nothing stands still and nothing jumps, however many pictures a phone manages.
import type { Day, Thing } from "./days.ts";
import * as at from "./places.ts";
import {
  COUNTER,
  COUNTER2,
  GATE,
  GRILL,
  KITCHEN,
  LAST,
  LEFT,
  MONEY,
  MONEY2,
  PILE,
  POT,
  RIGHT,
  TABLE,
  YARD,
  clamp,
  far,
  type Spot,
  type V3,
} from "./places.ts";
import {
  GULLS,
  beachOf,
  close,
  drift,
  drop,
  haul,
  inside,
  loopOf,
  older,
  pull,
  settle,
  spawn,
  swim,
  take,
  worth,
} from "./river.ts";

export interface Fish extends Spot {
  red: boolean;
  a: number;
  v: number;
  ph: number;
  s: number;
  y: number;
  jump: number;
  roll: number;
  caught: boolean;
  /** Belongs to a big shoal, and doesn't come back. */
  school: boolean;
  /** Only on some days: one of the little ones, the old one, where a cloud feeds and how long it stays. */
  small?: boolean;
  old?: boolean;
  /** The old one: until then it doesn't say again that it has seen you. */
  fled?: number;
  home?: Spot;
  stay?: number;
  fall: number;
  fx: number;
  fz: number;
  tx: number;
  tz: number;
  heap: number;
}
/** v: ice that drifts, metres per second. hit: it lies in the loop right now. */
export interface Stone extends Spot {
  r: number;
  v: number;
  hit: boolean;
}
export interface Seal extends Spot {
  a: number;
  tx: number;
  tz: number;
  wait: number;
  flee: number;
  hit: boolean;
}
export interface Walker extends Spot {
  vx: number;
  vz: number;
  turn: number;
  walk: number;
  hop: number;
  /** What they carry leans back when they set off, and swings when they stop. */
  sway: { x: number; z: number; vx: number; vz: number; ox: number; oz: number };
}
/** How many are on this pile, and how many of those are still in the air. */
export interface Pile {
  n: number;
  air: number;
}
export interface Helper extends Walker {
  on: boolean;
  arms: Pile;
}
export type Kind = "fish" | "bowl" | "note";
export interface Fly {
  kind: Kind;
  from: V3;
  to: () => V3;
  done: () => void;
  t: number;
  long: number;
  high: number;
  spin: number;
}
export interface Guest extends Spot {
  line: number;
  /** Pieces that are on the way to them, and those that they have. */
  due: number;
  ate: number;
  joy: number;
  gone: boolean;
  ph: number;
  s: number;
  coat: number;
}
/** People at one counter. `left`: how many are still hungry. */
export interface Crowd {
  left: number;
  lines: Guest[][];
  all: Guest[];
  bench: Pile;
  money: Pile;
  /** Pieces that were eaten. */
  given: number;
  needs: number;
  pays: number;
  now: Guest | null;
}
export interface Sign extends Spot {
  what: Thing;
  price: number;
  left: number;
  air: number;
  /** Money came in just now. */
  lit: number;
}
/** What happened, for ears and eyes. */
export interface Event {
  e: string;
  x?: number;
  z?: number;
  y?: number;
  n?: number;
  f?: number;
  what?: Thing;
  ate?: number;
  hung?: boolean;
  /** In the net: little ones, jellyfish, and was the old one there? */
  small?: number;
  stung?: number;
  old?: boolean;
}
export interface Camp {
  day: Day;
  t: number;
  rnd: () => number;
  own: Set<Thing>;
  signs: Sign[];
  you: Walker;
  /** What you carry: fish or bowls, and money behind you. */
  arms: Pile;
  bowls: Pile;
  cash: Pile;
  spent: number;
  pile: Pile;
  pot: Pile;
  table: Pile;
  /** What lies on the belt, three pieces each: how far it is, from 0 to 1. */
  belt: number[];
  fish: Crowd;
  soup: Crowd;
  mate: Helper;
  cook: Helper;
  net: {
    mode: "idle" | "out" | "haul";
    max: number;
    pts: Spot[];
    from: Spot[];
    long: number;
    tight: number;
    t: number;
    /** You have gone away from the post since you were there last. */
    away: boolean;
    n: number;
    /** What would be inside if it were closed now. */
    loop: number;
    /** How much of the way round is done, for the arrow: 0 out, 1 along the far side, 2 back. */
    leg: number;
    catch: Fish[];
    each: number;
    due: number;
    lost: number;
    ate: number;
    hung: boolean;
    /** How many little ones and jellyfish were in it. */
    small: number;
    stung: number;
  };
  shoal: Fish[];
  stones: Stone[];
  seals: Seal[];
  jelly: (Spot & { ph: number; hit: boolean })[];
  /** Where the gulls are, and in how many seconds the shoal comes. Below 0 it is there. */
  gulls: Spot & { i: number; t: number; up: boolean };
  next: number;
  flies: Fly[];
  ev: Event[];
  due: Record<string, number>;
  hauls: number;
  /** All pieces that were ever caught, and the best catch. */
  caught: number;
  best: number;
  won: boolean;
  /** Only in the ad: nobody holds you at the edge. */
  ad: boolean;
  fell: number;
}
/** A day that somebody left. */
export interface Kept {
  id: string;
  t: number;
  cash: number;
  fish: number;
  soup: number;
  own: Thing[];
}

const RUN = 6.2,
  SWIM = 5.2,
  FINS = 6.7,
  /** More doesn't lie on the pile, in the pot, on the table and on a counter. */
  FULL = 300,
  POTFUL = 90,
  TABLEFUL = 60,
  BENCHFUL = 80,
  TRAY = 21,
  /** What the helper takes at once. */
  LOAD = 30;
const SIGN: Record<Thing, Spot> = {
  net: { x: -5.2, z: 3.1 },
  mate: { x: 0.6, z: 5.4 },
  ice: { x: -1.9, z: 4.1 },
  kitchen: { x: 3.4, z: 9.2 },
  belt: { x: 4.2, z: 5.2 },
  cook: { x: 3.6, z: 13.6 },
  fins: { x: -4.8, z: 4 },
  fire: { x: -4.4, z: 14.4 },
  rope: { x: -5.2, z: 3.1 },
  grill: { x: -0.4, z: 19.1 },
};

/* ---------- a new day ---------- */
const seeded = (text: string) => {
  let s = 7;
  for (const c of text) s = (s * 31 + c.charCodeAt(0)) % 2147483646;
  s++;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
const swing = () => ({ x: 0, z: 0, vx: 0, vz: 0, ox: 0, oz: 0 });
const pile = (n = 0): Pile => ({ n, air: 0 });
export const here = (p: Pile) => p.n - p.air;
const crowd = (rnd: () => number, n: number, lines: number, z: number, needs: number, pays: number): Crowd => {
  const c: Crowd = {
    left: n,
    lines: Array.from({ length: lines }, () => []),
    all: [],
    bench: pile(),
    money: pile(),
    given: 0,
    needs,
    pays,
    now: null,
  };
  for (let i = 0; i < n; i++) {
    const line = i % lines,
      row = Math.floor(i / lines),
      g: Guest = {
        line,
        x: rowAt(row) + (rnd() - 0.5) * 0.3,
        z: z + line * 0.76 + (row % 2) * 0.36 + (rnd() - 0.5) * 0.24,
        due: 0,
        ate: 0,
        joy: 0,
        gone: false,
        ph: rnd() * 6,
        s: 1.05 + rnd() * 0.18,
        coat: Math.floor(rnd() * 5),
      };
    c.lines[line].push(g);
    c.all.push(g);
  }
  return c;
};
const rowAt = (row: number) => 9.25 + row * 0.92;
const helper = (x: number, z: number, on: boolean): Helper => ({
  x,
  z,
  vx: 0,
  vz: 0,
  turn: 0,
  walk: 0,
  hop: 0,
  sway: swing(),
  on,
  arms: pile(),
});

export const begin = (day: Day, kept?: Kept | null): Camp => {
  const rnd = seeded(day.id),
    own = new Set([...day.has, ...(kept?.own ?? [])]),
    c: Camp = {
      day,
      t: kept?.t ?? 0,
      rnd,
      own,
      signs: day.signs
        .filter(([w]) => !own.has(w))
        .map(([what, price]) => ({ what, price, left: price, air: 0, lit: 0, ...SIGN[what] })),
      you: { x: -2.6, z: 3.4, vx: 0, vz: 0, turn: -2.4, walk: 0, hop: 0, sway: swing() },
      arms: pile(),
      bowls: pile(),
      cash: pile(kept?.cash),
      spent: 0,
      pile: pile(),
      pot: pile(),
      table: pile(),
      belt: [],
      fish: crowd(rnd, clamp(kept?.fish ?? day.fish, 0, day.fish), 13, 1, 3, 3),
      soup: crowd(rnd, clamp(kept?.soup ?? day.soup, 0, day.soup), 9, 12.4, 1, 6),
      mate: helper(5, 3, own.has("mate")),
      cook: helper(2.6, 16, own.has("cook")),
      net: {
        mode: "idle",
        max: 17,
        pts: [],
        from: [],
        long: 0,
        tight: 0,
        t: 0,
        away: true,
        n: 0,
        loop: 0,
        leg: 0,
        catch: [],
        each: 0,
        due: 0,
        lost: 0,
        ate: 0,
        hung: false,
        small: 0,
        stung: 0,
      },
      shoal: [],
      stones: (day.stones ?? []).map(([x, z, r]) => ({ x, z, r, v: 0, hit: false })),
      seals: [],
      jelly: [],
      gulls: { x: day.gulls?.at[0][0] ?? 0, z: day.gulls?.at[0][1] ?? 0, i: 0, t: 7, up: false },
      next: 4,
      flies: [],
      ev: [],
      due: {},
      hauls: 0,
      caught: 0,
      best: 0,
      won: false,
      ad: false,
      fell: 0,
    };
  grow(c);
  for (let i = 0; i < day.swim; i++) c.shoal.push(spawn(c, {}, true));
  for (let i = 0; i < (day.floes ?? 0); i++)
    c.stones.push({
      x: -6 + (i / day.floes!) * 26,
      z: -2.8 - rnd() * 8.5,
      r: 0.6 + rnd() * 0.45,
      v: 0.85 + rnd() * 0.5,
      hit: false,
    });
  for (let i = 0; i < (day.seals ?? 0); i++)
    c.seals.push({ x: 2 + i * 4, z: -5, a: 3, tx: -3, tz: -4, wait: 6, flee: 0, hit: false });
  settle(c);
  /* before the first step nobody stands in a stone */
  return c;
};
/** What was bought works from now on. */
const grow = (c: Camp) => {
  c.net.max = c.own.has("rope") ? 34 : c.own.has("net") ? 25 : 17;
  c.mate.on = c.own.has("mate");
  c.cook.on = c.own.has("cook");
};
/** How much fits into the arms. */
export const holds = (c: Camp) => (c.own.has("rope") ? 90 : c.own.has("net") ? 60 : 40);
export const keepOf = (c: Camp): Kept => ({
  id: c.day.id,
  t: Math.round(c.t),
  /* the fish that lie about spoil, the money doesn't */
  cash: c.cash.n + c.fish.money.n + c.soup.money.n + c.signs.reduce((a, s) => a + s.price - s.left + s.air, 0),
  fish: c.fish.left,
  soup: c.soup.left,
  own: [...c.own],
});
export const starsOf = (c: Camp) => (c.t <= c.day.stars[0] ? 3 : c.t <= c.day.stars[1] ? 2 : 1);

/* ---------- things that fly from one pile to the next ---------- */
interface Throw {
  long: number;
  high: number;
  /** Runs when it lands. */
  then?: (i: number) => void;
}
const send = (c: Camp, kind: Kind, from: V3, to: Pile, place: (i: number) => V3, { long, high, then }: Throw) => {
  const i = to.n++;
  to.air++;
  c.flies.push({
    kind,
    from,
    to: () => place(Math.max(0, Math.min(i, to.n - 1))),
    long,
    high,
    t: 0,
    spin: c.rnd() * 3,
    done: () => {
      to.air--;
      then?.(i);
    },
  });
};
const land = (c: Camp, dt: number) => {
  for (let i = c.flies.length - 1; i >= 0; i--) {
    const f = c.flies[i];
    if ((f.t += dt / f.long) < 1) continue;
    c.flies.splice(i, 1);
    f.done();
  }
};
/** What a walker holds: two next to each other, and up. The higher, the more it leans. */
export const heldAt = (w: Walker, i: number, kind: Kind, behind = false): V3 => {
  const back = behind ? -0.5 : kind === "note" ? 0.52 : 0.55,
    wide = (i % 2 ? 1 : -1) * (kind === "note" ? 0.27 : 0.37),
    high = kind === "note" ? at.NOTE : kind === "bowl" ? at.BOWL : at.HI,
    up = 0.06 + Math.floor(i / 2) * high,
    lean = up * up * 0.055 + up * 0.08;
  return [
    w.x + Math.sin(w.turn) * back + Math.cos(w.turn) * wide + w.sway.x * lean,
    0.8 + up - lean * 0.12 * Math.hypot(w.sway.x, w.sway.z),
    w.z + Math.cos(w.turn) * back - Math.sin(w.turn) * wide + w.sway.z * lean,
  ];
};
/** Money is behind you while the arms are full. */
const full = (c: Camp) => c.arms.n + c.bowls.n > 0;
/** So many a second while it is allowed. `f` says false when there is nothing left. */
const every = (c: Camp, what: string, rate: number, dt: number, ok: boolean, f: () => boolean) => {
  if (!ok) {
    c.due[what] = 0;
    return;
  }
  c.due[what] = (c.due[what] ?? 0) + dt * rate;
  while (c.due[what] >= 1) {
    c.due[what]--;
    if (!f()) {
      c.due[what] = 0;
      return;
    }
  }
};

/* ---------- walking ---------- */
const DOOR = 1.05;
/** Keeps somebody on the ground where people walk: three rooms with a gate between each two. `z` is where they came from. */
const rooms = (c: Camp, p: Spot, z: number) => {
  for (const [a, b, gate, open] of [
    [YARD.d, KITCHEN.c, GATE, c.own.has("kitchen")],
    [KITCHEN.d, GRILL.c, LAST, c.own.has("grill")],
  ] as [number, number, Spot, boolean][]) {
    if (p.z <= a || p.z >= b) continue;
    if (open && Math.abs(p.x - gate.x) < DOOR + 0.25) p.x = clamp(p.x, gate.x - DOOR, gate.x + DOOR);
    else p.z = z < gate.z ? a : b;
  }
  p.x = clamp(p.x, YARD.a, YARD.b);
  p.z = clamp(p.z, YARD.c, GRILL.d);
};
/** The next place to go to on the way to `goal`: through the gate if it lies behind the fence. */
export const wayTo = (p: Spot, goal: Spot): Spot => {
  for (const g of [GATE, LAST]) {
    if (p.z < g.z === goal.z < g.z) continue;
    const s = p.z < g.z ? 1 : -1;
    if (goal.z < p.z && g === GATE && p.z > LAST.z) continue;
    return Math.abs(p.x - g.x) < 0.7 ? { x: g.x, z: g.z + s * 1.2 } : { x: g.x, z: g.z - s * 1.1 };
  }
  return goal;
};
const steps = (w: Walker, dt: number, wet: boolean) => {
  const v = Math.hypot(w.vx, w.vz);
  if (v > 0.25) {
    const d = Math.atan2(w.vx, w.vz) - w.turn;
    w.turn += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 16);
  }
  w.walk += v * dt * (wet ? 1.5 : 2.3);
  const s = w.sway;
  s.vx += (s.ox - w.vx) * 0.9 - (s.x * 60 + s.vx * 5) * dt;
  s.vz += (s.oz - w.vz) * 0.9 - (s.z * 60 + s.vz * 5) * dt;
  s.x = clamp(s.x + s.vx * dt * 5, -2.4, 2.4);
  s.z = clamp(s.z + s.vz * dt * 5, -2.4, 2.4);
  s.ox = w.vx;
  s.oz = w.vz;
};
const around = (p: Spot, s: Spot, r: number) => {
  const d = far(p, s);
  if (d >= r) return;
  p.x = s.x + ((p.x - s.x) / (d || 1)) * r;
  p.z = s.z + ((p.z - s.z) / (d || 1)) * r;
};
const obstacles = (c: Camp, p: Spot) => {
  around(p, LEFT, 0.62);
  around(p, RIGHT, 0.62);
  if (here(c.pile)) around(p, PILE, 1.25);
  if (c.own.has("kitchen")) {
    around(p, POT, 1.35);
    around(p, TABLE, 0.95);
  }
};

/* ---------- a step ---------- */
export const step = (c: Camp, dt: number, want: [number, number]) => {
  /* a slow phone takes two small steps */
  const n = Math.ceil(dt / 0.034);
  for (let i = 0; i < n; i++) small(c, dt / n, want);
};
const small = (c: Camp, dt: number, [wx, wz]: [number, number]) => {
  const { you, net } = c,
    out = net.mode === "out",
    v = out ? (c.own.has("fins") ? FINS : SWIM) : RUN,
    k = 1 - Math.exp(-dt * 16),
    z = you.z;
  if (!c.won) c.t += dt;
  land(c, dt);
  you.vx += (wx * v - you.vx) * k;
  you.vz += (wz * v - you.vz) * k;
  you.x += you.vx * dt;
  you.z += you.vz * dt;
  you.hop = Math.max(0, you.hop - dt * 3);
  if (out) inWater(c, dt, wx);
  else {
    rooms(c, you, z);
    obstacles(c, you);
    const d = far(you, LEFT);
    if (d > 1.9) net.away = true;
    if (net.mode === "idle" && net.away && d < 1.3 && !c.arms.air && !c.bowls.air && !c.won) {
      putBack(c);
      take(c);
    }
  }
  if (net.mode === "haul") bring(c, dt);
  steps(you, dt, net.mode === "out");
  hands(c, dt);
  kitchen(c, dt);
  helpers(c, dt);
  serve(c, "fish", dt);
  serve(c, "soup", dt);
  people(c, dt);
  drift(c, dt);
  swim(c, dt);
  if (!c.won && !c.fish.left && !c.soup.left && c.signs.every((s) => s.what !== "grill")) {
    c.won = true;
    c.ev.push({ e: "won" });
  }
};
const inWater = (c: Camp, dt: number, wx: number) => {
  const { you, net } = c;
  if (c.fell) {
    c.fell += dt;
    return;
  }
  you.x -= (c.day.stream ?? 0) * 0.5 * dt;
  you.x = clamp(you.x, c.ad ? -10.4 : -9.3, 13);
  you.z = clamp(you.z, beachOf(c) + (c.own.has("ice") ? 0.9 : 0.35), -0.7);
  for (const s of c.stones) around(you, s, s.r + 0.45);
  pull(c, dt);
  every(c, "count", 12, dt, net.pts.length > 3, () => {
    const loop = loopOf(c);
    net.loop = net.small = 0;
    for (const f of c.shoal)
      if (!f.fall && inside(f.x, f.z, loop)) {
        if (f.small) net.small++;
        else net.loop++;
      }
    c.due.count = 0;
    return true;
  });
  /* the edge pulls, but not so hard that you can't get away */
  if (you.x < -8 && wx > -0.1 && !c.ad) you.x += dt * 0.5;
  if (c.ad && you.x < -10.1) {
    c.fell = 0.01;
    c.ev.push({ e: "fell", x: you.x, z: you.z });
  }
  if (far(you, LEFT) > 2.6) net.away = true;
  if (net.leg < 2 && far(you, wayRound(c)) < 1.1) net.leg++;
  if (Math.hypot(you.vx, you.vz) > 2 && c.rnd() < dt * 26)
    c.ev.push({ e: "drops", x: you.x - Math.sin(you.turn) * 0.7, z: you.z - Math.cos(you.turn) * 0.7, n: 2, f: 0.6 });
  if (net.away && net.long > 6 && far(you, RIGHT) < 1.75) {
    close(c);
    c.best = Math.max(c.best, net.n);
  } else if (net.away && far(you, LEFT) < 1.25) {
    drop(c);
    net.away = false;
    Object.assign(you, { x: -4.6, z: 1.6, hop: 1 });
    c.ev.push({ e: "home" });
  }
};
/** Are there gulls that the arrow leads to? */
const seen = (c: Camp) => !!c.day.gulls?.shown && (c.gulls.up || c.gulls.t < GULLS);
/** The arrow points out to the left first, and then along the far side. */
const wayRound = (c: Camp): Spot => {
  const deep = Math.max(beachOf(c) + 1.2, -c.net.max * 0.31),
    g = c.gulls;
  /* round the gulls as long as they are there, if the net is long enough for it */
  if (seen(c)) {
    const far = Math.max(deep, g.z - 2.4);
    return c.net.leg
      ? { x: g.x + 1.6, z: far }
      : { x: Math.max(-8, Math.min(-5.6, g.x - 2.8)), z: Math.max(deep, g.z) };
  }
  return c.net.leg ? { x: 0.9, z: deep } : { x: -6.2, z: deep * 0.6 };
};
/** With full arms nobody can swim: fish go back on the pile, bowls on the table. */
const putBack = (c: Camp) => {
  while (c.arms.n) send(c, "fish", heldAt(c.you, --c.arms.n, "fish"), c.pile, at.pileAt, { long: 0.6, high: 2.4 });
  while (c.bowls.n) send(c, "bowl", heldAt(c.you, --c.bowls.n, "bowl"), c.table, at.tableAt, { long: 0.9, high: 3 });
};
/** The catch comes in, is cut, and flies on the pile. */
const bring = (c: Camp, dt: number) => {
  const { net } = c;
  for (const f of haul(c, dt)) {
    const n = worth(f);
    if (c.pile.n + n > FULL) net.lost++;
    else {
      c.caught += n;
      for (let i = 0; i < n; i++)
        send(c, "fish", [f.x, 0.5 + f.y, f.z], c.pile, at.pileAt, {
          long: 0.5 + c.rnd() * 0.12,
          high: 2.4,
          then: (i) => void (i % 3 || c.ev.push({ e: "plop", n: i })),
        });
    }
    if (f.school) f.fall = 99;
    else if (f.old) older(c, Object.assign(f, { caught: false }));
    else spawn(c, f);
  }
  if (net.catch.length || net.t <= 1.9) return;
  c.shoal = c.shoal.filter((f) => f.fall !== 99);
  if (net.lost) c.ev.push({ e: "full", n: net.lost });
  drop(c);
};

/* ---------- what you do on land, by standing in the right place ---------- */
/** Where you stand at a counter. */
const atCounter = (p: Spot, counter: Spot) => Math.abs(p.z - counter.z) < 2.3 && p.x > 5.7;
/** How many pieces this pot can still use today. */
const soupWanted = (c: Camp) => c.soup.left - c.table.n - c.bowls.n - c.cook.arms.n - c.soup.bench.n;
/** Fish in the arms that nobody can use any more today: all who wanted fish have eaten, and there is enough for the pot. */
const spare = (c: Camp) => c.arms.n > 0 && !c.fish.left && c.pot.n >= soupWanted(c) * 3;
const hands = (c: Camp, dt: number) => {
  const { you } = c,
    dry = c.net.mode !== "out";
  every(c, "pick", 48, dt, dry && far(you, PILE) < 2 && !c.bowls.n && c.arms.n < holds(c) && here(c.pile) > 0, () => {
    if (here(c.pile) <= 0 || c.arms.n >= holds(c)) return false;
    const from = at.pileAt(--c.pile.n);
    send(c, "fish", from, c.arms, (i) => heldAt(you, i, "fish"), {
      long: 0.24,
      high: 0.7,
      then: (i) => void c.ev.push({ e: "pick", n: i }),
    });
    return true;
  });
  every(c, "give", 40, dt, dry && atCounter(you, COUNTER) && here(c.arms) > 0 && c.fish.left > 0, () => {
    if (here(c.arms) <= 0 || c.fish.bench.n >= BENCHFUL) return false;
    send(c, "fish", heldAt(you, --c.arms.n, "fish"), c.fish.bench, at.benchAt, { long: 0.3, high: 1 });
    return true;
  });
  every(c, "gives", 14, dt, dry && atCounter(you, COUNTER2) && here(c.bowls) > 0, () => {
    if (here(c.bowls) <= 0 || c.soup.bench.n >= BENCHFUL) return false;
    send(c, "bowl", heldAt(you, --c.bowls.n, "bowl"), c.soup.bench, at.bench2At, { long: 0.34, high: 1 });
    return true;
  });
  const cooks = c.own.has("kitchen");
  every(c, "pour", 40, dt, cooks && far(you, POT) < 2.3 && here(c.arms) > 0, () => {
    if (here(c.arms) <= 0 || c.pot.n >= POTFUL || c.pot.n >= soupWanted(c) * 3) return false;
    send(c, "fish", heldAt(you, --c.arms.n, "fish"), c.pot, potAt, {
      long: 0.4,
      high: 1.6,
      then: (i) => void c.ev.push({ e: "plop", n: i }),
    });
    return true;
  });
  /* bowls need empty arms, and no other place takes these fish */
  if (cooks && far(you, TABLE) < 1.8 && here(c.table) > 0 && !c.arms.air && spare(c)) putBack(c);
  every(
    c,
    "lift",
    20,
    dt,
    cooks && far(you, TABLE) < 1.8 && !c.arms.n && c.bowls.n < TRAY * 2 && here(c.table) > 0,
    () => {
      if (here(c.table) <= 0 || c.bowls.n >= TRAY * 2) return false;
      const from = at.tableAt(--c.table.n);
      send(c, "bowl", from, c.bowls, (i) => heldAt(you, i, "bowl"), {
        long: 0.24,
        high: 0.7,
        then: (i) => void c.ev.push({ e: "pick", n: i }),
      });
      return true;
    },
  );
  for (const [crowd, place, notes] of [
    [c.fish, MONEY, at.moneyAt],
    [c.soup, MONEY2, at.money2At],
  ] as const)
    every(
      c,
      notes === at.moneyAt ? "coins" : "coins2",
      60,
      dt,
      dry && far(you, place) < 1.5 && here(crowd.money) > 0,
      () => {
        if (here(crowd.money) <= 0) return false;
        send(c, "note", notes(--crowd.money.n), c.cash, (i) => heldAt(you, i, "note", full(c)), {
          long: 0.26,
          high: 0.8,
          then: (i) => void c.ev.push({ e: "pick", n: i }),
        });
        return true;
      },
    );
  const s = dry ? c.signs.find((q) => q.left > 0 && far(you, q) < 1.15) : undefined;
  every(c, "pay", s ? Math.max(45, s.price / 1.6) : 0, dt, !!s && here(c.cash) > 0, () => {
    if (!s || here(c.cash) <= 0 || s.left - s.air <= 0) return false;
    s.air++;
    c.flies.push({
      kind: "note",
      from: heldAt(you, --c.cash.n, "note", full(c)),
      to: () => [s.x, 0.05, s.z],
      long: 0.28,
      high: 1,
      t: 0,
      spin: c.rnd() * 3,
      done: () => {
        s.air--;
        s.left--;
        s.lit = 0.2;
        c.spent++;
        c.ev.push({ e: "pay", n: s.price - s.left });
        if (!s.left) buy(c, s);
      },
    });
    return true;
  });
  for (const q of c.signs) q.lit = Math.max(0, q.lit - dt);
};
const potAt = (): V3 => [POT.x, 1.35, POT.z];
const buy = (c: Camp, s: Sign) => {
  c.signs = c.signs.filter((q) => q !== s);
  c.own.add(s.what);
  grow(c);
  c.ev.push({ e: "bought", what: s.what, x: s.x, z: s.z });
  if (s.what === "ice")
    /* they have waited under it */
    for (let i = 0; i < 340; i++) {
      const f = spawn(c, {}, true);
      f.z = -8.9 - c.rnd() * 7;
      f.red = c.rnd() < c.day.red;
      if (f.red) f.s = 1.5;
      c.shoal.push(f);
    }
};

/* ---------- pot, belt, and the two who help ---------- */
const kitchen = (c: Camp, dt: number) => {
  if (c.own.has("kitchen"))
    every(c, "cook", c.own.has("fire") ? 7 : 3.2, dt, here(c.pot) >= 3 && c.table.n < TABLEFUL, () => {
      if (here(c.pot) < 3 || c.table.n >= TABLEFUL) return false;
      c.pot.n -= 3;
      send(c, "bowl", [POT.x, 1.6, POT.z], c.table, at.tableAt, {
        long: 0.5,
        high: 1.4,
        then: (i) => void c.ev.push({ e: "bowl", n: i }),
      });
      return true;
    });
  if (!c.own.has("belt")) return;
  const wants = c.fish.left * 3 - c.fish.bench.n - c.belt.length * 3;
  every(c, "belt", 4, dt, here(c.pile) >= 3 && wants > 0 && c.fish.bench.n < BENCHFUL - 20, () => {
    if (here(c.pile) < 3) return false;
    c.pile.n -= 3;
    c.belt.push(0);
    return false;
  });
  /* only one at a time on each metre: the next one waits a moment */
  if (c.due.belt === 0 && c.belt.at(-1) === 0) c.due.belt = 1e-6;
  c.belt = c.belt.map((k) => k + dt / 2.1);
  while (c.belt[0] >= 1) {
    c.belt.shift();
    for (let i = 0; i < 3; i++) send(c, "fish", at.beltAt(1), c.fish.bench, at.benchAt, { long: 0.2, high: 0.4 });
  }
};
const go = (c: Camp, w: Helper, goal: Spot, v: number, dt: number) => {
  const next = wayTo(w, goal),
    d = far(w, next),
    k = 1 - Math.exp(-dt * 10),
    speed = d > 0.3 || next !== goal ? v : 0,
    z = w.z;
  w.vx += (((next.x - w.x) / (d || 1)) * speed - w.vx) * k;
  w.vz += (((next.z - w.z) / (d || 1)) * speed - w.vz) * k;
  w.x += w.vx * dt;
  w.z += w.vz * dt;
  rooms(c, w, z);
  if (c.own.has("kitchen")) {
    around(w, POT, 1.4);
    around(w, TABLE, 0.9);
  }
  steps(w, dt, false);
  return far(w, goal);
};
const helpers = (c: Camp, dt: number) => {
  const { mate, cook } = c;
  if (mate.on) {
    /* with the belt there, fish for the pot are what is missing */
    const pot = c.own.has("kitchen") && c.pot.n < soupWanted(c) * 3 && (c.own.has("belt") || !c.fish.left),
      need = pot || c.fish.left > 0,
      ready = here(c.pile) > 0 && need,
      brings = mate.arms.n >= LOAD || (mate.arms.n > 0 && (!ready || far(mate, PILE) > 2.4)),
      to = pot ? { x: POT.x + 1.7, z: POT.z - 0.8 } : { x: COUNTER.x - 0.1, z: COUNTER.z + 0.4 },
      goal = brings && need ? to : { x: PILE.x + 1.4, z: PILE.z + 1.2 },
      d = go(c, mate, goal, 4.8, dt);
    every(c, "mateTakes", 30, dt, goal !== to && d < 0.7 && ready && mate.arms.n < LOAD, () => {
      if (here(c.pile) <= 0 || mate.arms.n >= LOAD) return false;
      c.pile.n--;
      mate.arms.n++;
      return true;
    });
    every(c, "mateGives", 30, dt, goal === to && d < 0.9 && mate.arms.n > 0, () => {
      const into = pot ? c.pot : c.fish.bench;
      if (!mate.arms.n || into.n >= (pot ? POTFUL : BENCHFUL)) return false;
      send(c, "fish", heldAt(mate, --mate.arms.n, "fish"), into, pot ? potAt : at.benchAt, { long: 0.3, high: 1.2 });
      return true;
    });
  }
  if (cook.on) {
    const brings = cook.arms.n >= 18 || (cook.arms.n > 0 && (here(c.table) <= 0 || far(cook, TABLE) > 2.2)),
      goal = brings ? { x: COUNTER2.x - 0.1, z: COUNTER2.z + 0.3 } : { x: TABLE.x + 1.25, z: TABLE.z - 0.2 },
      d = go(c, cook, goal, 4.6, dt);
    every(c, "cookTakes", 14, dt, !brings && d < 0.7 && here(c.table) > 0, () => {
      if (here(c.table) <= 0 || cook.arms.n >= 18) return false;
      c.table.n--;
      cook.arms.n++;
      return true;
    });
    every(c, "cookGives", 14, dt, brings && d < 0.9, () => {
      if (!cook.arms.n || c.soup.bench.n >= BENCHFUL) return false;
      send(c, "bowl", heldAt(cook, --cook.arms.n, "bowl"), c.soup.bench, at.bench2At, { long: 0.3, high: 1 });
      return true;
    });
  }
};

/* ---------- people ---------- */
const serve = (c: Camp, what: "fish" | "soup", dt: number) => {
  const w = c[what],
    fish = what === "fish";
  every(c, `serve${what}`, fish ? 26 : 9, dt, here(w.bench) > 0 && (!!w.now || here(w.bench) >= w.needs), () => {
    if (here(w.bench) <= 0) return false;
    if (!w.now) {
      if (here(w.bench) < w.needs) return false;
      /* somebody at the front of one of the longest lines */
      const longest = Math.max(...w.lines.map((l) => l.length));
      if (!longest) return false;
      const lines = w.lines.filter((l) => l.length >= longest - 1 && l.length);
      w.now = lines[Math.floor(c.rnd() * lines.length)].shift()!;
    }
    const g = w.now,
      from = (fish ? at.benchAt : at.bench2At)(--w.bench.n);
    if (++g.due >= w.needs) w.now = null;
    c.flies.push({
      kind: fish ? "fish" : "bowl",
      from,
      to: () => [g.x, 1.5, g.z],
      long: 0.34,
      high: 1.3,
      t: 0,
      spin: c.rnd() * 3,
      done: () => {
        w.given++;
        if (++g.ate === w.needs) happy(c, w, g);
      },
    });
    return true;
  });
};
const happy = (c: Camp, w: Crowd, g: Guest) => {
  const fish = w === c.fish,
    near = c.net.mode !== "out" && far(c.you, fish ? COUNTER : COUNTER2) < 3.4;
  g.joy = 1;
  g.gone = true;
  w.left--;
  c.ev.push({ e: "coin", n: w.left, x: g.x, z: g.z });
  for (let i = 0; i < w.pays; i++) {
    const from: V3 = [g.x, 1.6 + i * 0.1, g.z],
      how = { long: 0.5 + i * 0.04, high: 2.2 };
    if (near) send(c, "note", from, c.cash, (i) => heldAt(c.you, i, "note", full(c)), how);
    else send(c, "note", from, w.money, fish ? at.moneyAt : at.money2At, how);
  }
};
/** Whoever has eaten goes home, and the others move up. */
const people = (c: Camp, dt: number) => {
  for (const w of [c.fish, c.soup]) {
    let gone = false;
    for (const l of w.lines)
      l.forEach((g, row) => {
        const x = rowAt(row);
        if (g.x > x + 0.2) g.x = Math.max(x + 0.2, g.x - dt * 2.4);
      });
    for (const g of w.all) {
      g.joy = Math.max(0, g.joy - dt * 0.9);
      if (g.gone && g.joy < 0.55) g.x += dt * 4.4;
      if (g.x > 27) gone = true;
    }
    if (gone) w.all = w.all.filter((g) => g.x <= 27);
  }
};

/* ---------- what to do now ---------- */
export type Say =
  | "swim"
  | "good"
  | "tight"
  | "stone"
  | "seal"
  | "jelly"
  | "little"
  | "gulls"
  | "old"
  | "haul"
  | "counter"
  | "paid"
  | "buy"
  | "money"
  | "pick"
  | "pot"
  | "bowls"
  | "soup"
  | "net"
  | "wait";
/** One sentence and one place, always: whoever follows them wins. */
export const advice = (c: Camp): { say: Say; goal: Spot | null; sign?: Sign } => {
  const { you, net } = c;
  if (net.mode === "out") {
    const wide = net.loop >= net.max * 1.6;
    if (net.tight > 0.5) return { say: "tight", goal: RIGHT };
    if (c.stones.some((s) => s.hit)) return { say: "stone", goal: RIGHT };
    if (c.seals.some((s) => s.hit)) return { say: "seal", goal: RIGHT };
    /* these can still be left out again, so the way goes on */
    const on = wide || net.leg === 2 ? RIGHT : wayRound(c);
    if (c.jelly.some((s) => s.hit)) return { say: "jelly", goal: on };
    /* so many of them that hardly anybody else gets in */
    if (net.small > 6) return { say: "little", goal: on };
    if (wide || net.leg === 2) return { say: "good", goal: RIGHT };
    const there = c.shoal.some((f) => f.old && Math.abs(f.x) < 7);
    return { say: seen(c) ? "gulls" : there ? "old" : "swim", goal: wayRound(c) };
  }
  const hungry = c.fish.left > 0,
    cooks = c.own.has("kitchen"),
    potWants = cooks && c.pot.n < soupWanted(c) * 3,
    near = c.signs[0],
    cash = here(c.cash),
    lying = c.fish.money.n + c.soup.money.n,
    /* what this sign still costs is there, or a good part of it */
    can = near && cash >= Math.min(near.left, 60),
    fish = here(c.arms);
  if (fish > 0 && (c.arms.n >= holds(c) || c.pile.n === 0 || far(you, PILE) > 2.2)) {
    /* the fish crowd first, unless the belt or the helper does that */
    if (potWants && (!hungry || c.own.has("belt") || (c.mate.on && c.soup.bench.n + c.table.n < 6)))
      return { say: "pot", goal: POT };
    if (hungry) return { say: "counter", goal: COUNTER };
  }
  if (here(c.bowls) > 0 && (c.bowls.n >= TRAY || c.table.n === 0 || far(you, TABLE) > 2))
    return { say: "soup", goal: COUNTER2 };
  if (c.cash.air > 2) return { say: "paid", goal: null };
  if (can) return { say: "buy", goal: near, sign: near };
  if (near && cash + lying >= Math.min(near.left, 60) && lying > 0)
    return { say: "money", goal: c.fish.money.n >= c.soup.money.n ? MONEY : MONEY2 };
  /* is enough of it caught, or on its way? */
  const atFirst = c.fish.left * 3 - c.fish.bench.n - c.belt.length * 3,
    forPot = soupWanted(c) * 3 - c.pot.n,
    /* what lies on the first counter never becomes soup, and the pot feeds nobody there */
    enough = c.pile.n + c.mate.arms.n + c.arms.n >= Math.max(0, atFirst) + Math.max(0, forPot),
    free = (!c.arms.n || spare(c)) && !c.bowls.n;
  if (free && here(c.table) >= (enough ? 1 : 8) && (enough || !c.cook.on)) return { say: "bowls", goal: TABLE };
  if (
    here(c.pile) > 0 &&
    !c.bowls.n &&
    ((hungry && !c.mate.on) || (potWants && (enough || !c.mate.on)) || (enough && hungry && !c.own.has("belt")))
  )
    return { say: "pick", goal: PILE };
  if (net.mode === "haul") return { say: "haul", goal: null };
  if (enough) return { say: "wait", goal: null };
  return { say: "net", goal: LEFT };
};
