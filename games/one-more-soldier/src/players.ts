// Simulated players. The lazy ones have to lose, the ones with a plan have to win: with a slow hand, a sloppy finger, and more than one plan.
import {
  BELTX,
  COLS,
  DX,
  MID,
  OUT,
  REACH,
  STEP,
  SZ,
  TANKX,
  X0,
  RING,
  WAY,
  WIDE,
  aimed,
  begin,
  front,
  nearest,
  placeOf,
  plate,
  shut,
  step,
  windAt,
  type Level,
  type Run,
} from "./rules.ts";
export type Hand = (s: Run) => number;
/** Late: the player acts on what was there so many seconds ago. Off: the finger misses by up to so much. */
export const play = (hand: Hand, l: Level, { late = 0.2, off = 0.12, max = 220, each = 0.2 } = {}) => {
  const s = begin(l),
    todo: [number, number][] = [];
  let next = 0,
    k = 0;
  while (!s.over && s.t < max) {
    if (s.t >= next) {
      /* always the same misses, so that a level is as hard tomorrow as today */
      const u = Math.sin(++k * 78.233) * 43758.5453;
      todo.push([s.t + late, hand(s) + (u - Math.floor(u) - 0.5) * 2 * off]);
      next = s.t + each;
    }
    if (todo.length && todo[0][0] <= s.t) s.to = todo.shift()![1];
    step(s);
    s.ev.length = 0;
  }
  return s;
};
const inWay = (x: number) => Math.max(-1.15, Math.min(2.15, x));
/** Where to stand so that the wind carries the shots to x at z. */
const lead = (s: Run, x: number, z: number) => x - windAt(s.l, s.t + 0.2) * (SZ - 1.4 - z);
/** Goes where the horde is nearest and stays on a big one who can be hit. */
export const mow: Hand = (s) => {
  const b = s.bigs[0],
    z = b ? b.z0 + s.adv : -99;
  if (b && z > REACH + 0.5) {
    let ahead = -99;
    for (let c = 0; c < COLS; c++) if (Math.abs(X0 + c * DX - b.x) < 0.8) ahead = Math.max(ahead, front(s, c));
    if (ahead < z + 1.5) return lead(s, b.x, z);
  }
  let best = 5,
    f = -1e9;
  for (let c = 0; c < COLS; c++) {
    const q = front(s, c) - 0.02 * Math.abs(c - 5);
    if (q > f) {
      f = q;
      best = c;
    }
  }
  return lead(s, inWay(X0 + best * DX), Math.max(f, REACH));
};
/** The same without a look at the wind. */
const plain: Hand = (s) => mow(s.l.wind ? { ...s, l: { ...s.l, wind: undefined } } : s);
const swing =
  (a: [number | "mow", number][]): Hand =>
  (s) => {
    let q = s.t % a.reduce((m, x) => m + x[1], 0);
    for (const [p, d] of a) {
      if (q < d) return p === "mow" ? plain(s) : p;
      q -= d;
    }
    return MID;
  };
export const LAZY: Record<string, Hand> = {
  tank: () => TANKX,
  middle: () => MID,
  belt: () => BELTX,
  mow: plain,
  "tanks, then mow": (s) => (s.tank < s.l.tanks.length ? TANKX : plain(s)),
  "belt 12, then mow": (s) => (s.most < 12 && s.t < 40 ? BELTX : plain(s)),
  "belt 25, then mow": (s) => (s.most < 25 && s.t < 60 ? BELTX : plain(s)),
  ...Object.fromEntries(
    [2, 4, 6, 9].map((d) => [
      `swing ${d}`,
      swing([
        [TANKX, d],
        ["mow", d],
        [BELTX, d],
      ]),
    ]),
  ),
  "belt and middle 5": swing([
    [BELTX, 5],
    ["mow", 5],
  ]),
  "belt and middle 10": swing([
    [BELTX, 10],
    ["mow", 10],
  ]),
};
export interface Plan {
  /** So many soldiers before the first tank. */
  first: number;
  /** So many before a big one with a gun is attacked. */
  more: number;
  /** So many before the next tank, and at most from the belt. */
  strong: number;
  full: number;
  /** To the middle when they are nearer than this, back when they are farther away than that. */
  near: number;
  far: number;
  /** Which of two guns: -1 the left one, 1 the right one. */
  side: number;
  /** What this player doesn't see: for the check that every level's own thought counts. */
  blind?: "gold" | "red" | "drum" | "barrel" | "quick" | "wind" | "tank" | "cat";
}
export const PLAN: Plan = { first: 1, more: 14, strong: 26, full: 48, near: -7, far: -10.3, side: 1 };
/** A player who looks around, one thing after the other. */
export const planner = (p: Partial<Plan> = {}): Hand => {
  const q = { ...PLAN, ...p };
  let out = false;
  return (s) => {
    const z = nearest(s),
      wait = shut(s);
    if (z > q.near && !wait) out = true;
    if (z < q.far || wait) out = false;
    const aim = (x: number, at: number) => (q.blind === "wind" ? x : lead(s, x, at)),
      hunt = () =>
        q.blind === "wind"
          ? plain(s)
          : mow({
              ...s,
              bigs: s.bigs.filter((b) => !(q.blind === "drum" && b.drum) && !(q.blind === "cat" && b.cat)),
            });
    if (q.blind !== "quick") {
      const u = s.runners.filter((r) => r.z > -11).sort((a, b) => b.z - a.z)[0];
      if (u && (u.quick || s.runners.length > 2)) return u.z > OUT ? u.x : aim(inWay(u.x), u.z);
    }
    if (q.blind !== "barrel") {
      const b = s.barrels.find((b) => b.z0 + s.adv > REACH + 0.6);
      if (b && out && !wait) return aim(b.x, b.z0 + s.adv);
    }
    if (q.blind !== "drum") {
      const b = s.bigs.find((b) => b.drum && b.z0 + s.adv > REACH - 2.5);
      if (b && s.n >= Math.min(q.more, 8) && !wait) return aim(b.x, Math.max(REACH, b.z0 + s.adv));
    }
    if (q.blind !== "cat") {
      const b = s.bigs.find((b) => b.cat && b.z0 + s.adv > REACH + 0.5);
      if (b && s.n >= Math.min(q.more, 8) && !wait) return aim(b.x, b.z0 + s.adv);
    }
    const gun = s.bigs.filter((b) => b.gun).sort((a, b) => b.x * q.side - a.x * q.side)[0];
    if (gun && s.n >= q.more && gun.z0 + s.adv > REACH + 1 && !wait) return aim(gun.x, gun.z0 + s.adv);
    if (out) return hunt();
    const tank = q.blind !== "tank" && s.tank < s.l.tanks.length,
      empty = s.l.last !== undefined && s.passed >= s.l.last,
      belt = () => {
        if (q.blind === "red") return BELTX;
        /* the next plate: is there still time, and is it a good one? */
        const i = s.passed,
          left = s.every - s.belt;
        for (let k = 0; k < 2; k++) if (left + k * s.every < 0.75 && plate(s.l, i + k) < 0) return 2.1;
        return BELTX;
      };
    if (q.blind !== "gold" && !out && [0, 1].some((k) => plate(s.l, s.passed + k) > 2)) return BELTX;
    if (tank && !s.tank && s.n >= q.first) return TANKX;
    if (!empty && s.n < q.more) return belt();
    if (tank && s.n >= q.strong) return TANKX;
    if (!empty && s.n < q.full) return belt();
    if (tank) return TANKX;
    return hunt();
  };
};
export const PLANS: Partial<Plan>[] = [];
for (const first of [1, 6, 12])
  for (const more of [10, 18])
    for (const strong of [20, 32]) for (const near of [-7.5, -6.2]) PLANS.push({ first, more, strong, near });
/** Nobody can stand there now, or in a moment. */
const burns = (s: Run, x: number) => s.pots.some((p) => p.at - s.t < 0.9 && Math.abs(x - p.x) < WIDE + 0.15);
const SPOTS = [TANKX, -2.6, -2, -1.4, -0.7, 0, MID, 1.1, 1.7, 2.3, 2.9, BELTX];
/** Keeps out of the fire. With `lure` the ring is led to where the squad needs to be least, without only stepping aside. */
export const careful = (hand: Hand, lure = true, behind = true): Hand => {
  /** Too strong to be shot, and soon here: let them run through the fire. */
  const wall = (s: Run) => {
    const z = OUT - s.l.pace * 9 - s.adv,
      hp = Math.max(0, ...s.cols.flatMap((c) => c.filter((u) => u.z0 > z).map((u) => u.hp)));
    return hp > s.n * s.rate * s.power || s.runners.some((u) => !u.quick && u.hp > s.n * s.rate * s.power);
  };
  const go = (s: Run, to: number) => {
    if (!burns(s, to)) return to;
    const free = SPOTS.filter((x) => !burns(s, x)),
      same = free.filter((x) => placeOf(x) === placeOf(to)).sort((a, b) => Math.abs(a - to) - Math.abs(b - to));
    if (same.length) return same[0];
    const lane = free.filter((x) => placeOf(x) === "lane")[0];
    if (nearest(s) > -10 && lane !== undefined) return lane;
    if (!burns(s, BELTX) && !(s.l.last !== undefined && s.passed >= s.l.last)) return BELTX;
    if (!burns(s, TANKX) && s.tank < s.l.tanks.length) return TANKX;
    return lane ?? free[0] ?? to;
  };
  return (s) => {
    const left = aimed(s);
    if (behind && lure && wall(s)) {
      const side = s.x < 0.5 && s.tank < s.l.tanks.length ? -1 : 1,
        edge = side < 0 ? -1.25 : 1.45;
      if (left < 0.8) return burns(s, edge) ? go(s, side < 0 ? TANKX : BELTX) : edge;
      const fire = s.pots.find((p) => p.end - s.t > 1 && p.x > -2.1 && p.x < 2.1);
      if (fire) return go(s, fire.x < 0 ? TANKX : BELTX);
    }
    const to = hand(s);
    if (!lure || left > Math.min(RING, 0.7)) return go(s, to);
    /* where to take it: at the far edge of a place that isn't needed next */
    const want = placeOf(to),
      belt = !(s.l.last !== undefined && s.passed >= s.l.last) && s.n < 40,
      at = nearest(s) > -9 && !belt ? BELTX : want === "tank" ? (belt ? WAY[0] + 0.2 : BELTX) : TANKX;
    return burns(s, at) ? go(s, to) : at;
  };
};
export { STEP };
