// Somebody who drives without looking for the best way: goes where something is worth it, watches the lamp, buys in a given order. For the tests and for the star times.
import {
  AIR,
  begin,
  BED,
  BLADE,
  buy,
  DOOR,
  FILL,
  FIND,
  HOME,
  KIND,
  loaded,
  MOTOR,
  step,
  STONE,
  W,
  WATER,
  YARD,
  type Mine,
  type Part,
  type State,
} from "./rules.ts";
/** The eight neighbours: to the side, in the array, how far. */
const SIDE = [1, -1, 0, 0, 1, -1, 1, -1],
  OFF = [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1],
  FAR = [1, 1, 1, 1, 1.42, 1.42, 1.42, 1.42];
/** Seconds to every cell, from where the digger stands, for its middle. */
const reach = (m: Mine, s: State, from: [number, number], money: boolean) => {
  const n = W * m.h,
    d = new Float64Array(n).fill(Infinity),
    prev = new Int32Array(n).fill(-1),
    speed = [11, 13, 15, 17][s.have.motor],
    power = [2.6, 5.5, 10, 16][s.have.motor],
    half = BLADE[s.have.blade] / 2,
    hard = MOTOR[s.have.motor],
    /* what it costs to stand with the middle on a cell */
    cost = new Float64Array(n);
  const cheap = s.load.reduce((a, c, k) => a + (KIND[k].worth < 6 ? c : 0), 0);
  const block = KIND.map((k, i) =>
    i === WATER ? (cheap > 40 ? 0.02 : Infinity) : i === STONE || k.hard > hard ? Infinity : 0,
  );
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < W; x++) {
      let c = 1 / speed;
      if (x < 2 || x > W - 3 || y < 2) c = Infinity;
      else
        for (let yy = y - 2; yy <= Math.min(m.h - 1, y + 2) && c < 1e9; yy++)
          for (let xx = x - 2; xx <= x + 2; xx++) {
            if (Math.abs(xx - x) + Math.abs(yy - y) > 3) continue;
            c += block[s.cells[yy * W + xx]];
          }
      if (c < 1e9) {
        const k = s.cells[y * W + x];
        if (k !== AIR && k !== FILL && k !== WATER) c += (KIND[k].hp / 10 / power) * 2 * half;
      }
      cost[y * W + x] = c;
    }
  const start = Math.floor(from[1]) * W + Math.floor(from[0]),
    /* a heap: the seconds, and the cells that belong to them */
    key: number[] = [0],
    cell: number[] = [start];
  d[start] = 0;
  const swap = (a: number, b: number) => {
      const k = key[a],
        c = cell[a];
      key[a] = key[b];
      cell[a] = cell[b];
      key[b] = k;
      cell[b] = c;
    },
    up = (i: number) => {
      while (i) {
        const p = (i - 1) >> 1;
        if (key[p] <= key[i]) break;
        swap(p, i);
        i = p;
      }
    },
    down = () => {
      let i = 0;
      for (;;) {
        let q = 2 * i + 1;
        if (q >= key.length) break;
        if (q + 1 < key.length && key[q + 1] < key[q]) q++;
        if (key[i] <= key[q]) break;
        swap(q, i);
        i = q;
      }
    };
  while (key.length) {
    const t = key[0],
      i = cell[0],
      k = key.pop()!,
      c = cell.pop()!;
    if (key.length) {
      key[0] = k;
      cell[0] = c;
      down();
    }
    if (t > d[i]) continue;
    const x = i % W;
    for (let o = 0; o < 8; o++) {
      const j = i + OFF[o];
      if (j < 0 || j >= n || x + SIDE[o] < 0 || x + SIDE[o] >= W) continue;
      const q = t + cost[j] * FAR[o];
      if (q < d[j]) {
        d[j] = q;
        prev[j] = i;
        key.push(q);
        cell.push(j);
        up(key.length - 1);
      }
    }
  }
  return { d, prev };
};
export interface Run {
  done: boolean;
  time: number;
  trips: number;
  dark: number;
  have: State["have"];
  money: number;
  find: boolean;
  log: string[];
}
export interface Way {
  /** What to buy, one after the other. */
  order: Part[];
  /** How much of the lamp is kept for the way home, 1 is exactly enough. */
  care: number;
  /** Also brings the find home. */
  find?: boolean;
  /** Somebody else holds the wheel and the purse: the real page, for example. */
  on?: { s: State; go: (dx: number, dy: number) => void; buy: (p: Part) => boolean };
}
export const drive = (m: Mine, w: Way, most = 900): Run => {
  const s = w.on?.s ?? begin(m),
    go = w.on?.go ?? ((dx: number, dy: number) => step(m, s, dx, dy)),
    pay = w.on?.buy ?? ((p: Part) => buy(m, s, p)),
    order = w.order.slice(),
    log: string[] = [];
  let dark = 0,
    care = w.care,
    way: number[] = [],
    plan = 0,
    goal = "";
  const path = (prev: Int32Array, to: number) => {
    const l: number[] = [];
    for (let i = to; i >= 0; i = prev[i]) l.push(i);
    return l.reverse();
  };
  let home: Float64Array | null = null,
    stuck = 0,
    lx = 0,
    ly = 0;
  while (s.mode !== "done" && s.time < most && s.steps < most * 120) {
    if (s.mode === "dark") {
      if (s.wait > 2.19) {
        dark++;
        /* once in the dark is enough */
        care *= 1.25;
      }
      go(0, 0);
      plan = 0;
      way = [];
      continue;
    }
    if (s.mode === "home" && loaded(s) && Math.hypot(s.x - HOME[0], s.y - HOME[1]) < 5) {
      /* waits for the crusher */
      go(0, 0);
      goal = "home";
      continue;
    }
    if (s.mode === "home" && !loaded(s)) {
      while (order.length && pay(order[0])) log.push(`${s.time.toFixed(0)}s ${order.shift()}`);
      if (goal === "home") {
        goal = "";
        plan = 0;
      }
    }
    if (plan-- <= 0) {
      plan = 45;
      const a = reach(m, s, [s.x, s.y], true);
      home = reach(m, s, HOME, true).d;
      const here = Math.floor(s.y) * W + Math.floor(s.x),
        back = home[here];
      /* the door, when it can be reached with this lamp */
      let door = -1;
      for (let x = 0; x < W; x++) {
        const i = (m.h - 5) * W + x;
        if (s.cells[(m.h - 3) * W + x] === DOOR && a.d[i] < (door < 0 ? Infinity : a.d[door])) door = i;
      }
      const left = s.lamp;
      if (door >= 0 && a.d[door] * care * 1.15 < left && (!w.find || s.find === 2)) {
        goal = "door";
        way = path(a.prev, door);
        /* and through it */
        for (let k = 1; k < 4; k++) way.push(way[way.length - 1] + W);
      } else if (s.mode === "down" && (back * care * 1.25 + 1.5 > left || loaded(s) >= BED[s.have.bed] * 0.97)) {
        goal = "home";
        const h = Math.floor(HOME[1]) * W + Math.floor(HOME[0]);
        way = path(a.prev, h);
      } else {
        /* the place that gives the most for the time: what lies around it, by the way there and home */
        let best = -1,
          bv = -1;
        const room = BED[s.have.bed] - loaded(s);
        for (let y = YARD + 1; y < m.h - 4; y += 2)
          for (let x = 2; x < W - 2; x += 2) {
            const i = y * W + x,
              t = a.d[i];
            if (!(t < 1e9) || (t + home[i] * 1.25) * care + 1 > left) continue;
            let v = 0;
            for (let yy = y - 3; yy <= y + 3; yy++)
              for (let xx = x - 3; xx <= x + 3; xx++)
                if (xx >= 0 && xx < W && yy < m.h) {
                  const k = s.cells[yy * W + xx];
                  if (KIND[k].hard <= MOTOR[s.have.motor]) v += KIND[k].worth;
                  if (w.find && k === FIND && s.find === 0) v += 9999;
                }
            /* a little for going deeper, so that it doesn't only scratch at the top */
            v = Math.min(v, room * 14) / (t * 1.5 + home[i] * 0.5 + 0.7) + y * 0.02 * (1 + s.trips * 0.35);
            if (v > bv) {
              bv = v;
              best = i;
            }
          }
        if (best < 0) {
          goal = "home";
          way = path(a.prev, Math.floor(HOME[1]) * W + Math.floor(HOME[0]));
        } else {
          goal = "dig";
          way = path(a.prev, best);
        }
      }
    }
    /* follows the way a few cells ahead */
    let n = 0,
      nd = 1e9;
    for (let i = 0; i < Math.min(way.length, 60); i++) {
      const e = Math.hypot((way[i] % W) + 0.5 - s.x, Math.floor(way[i] / W) + 0.5 - s.y);
      if (e < nd) {
        nd = e;
        n = i;
      }
    }
    way = way.slice(n);
    const to = way[Math.min(way.length - 1, 2)];
    if (to === undefined) {
      go(0, 0);
      plan = Math.min(plan, 5);
      continue;
    }
    let dx = (to % W) + 0.5 - s.x,
      dy = Math.floor(to / W) + 0.5 - s.y;
    const l = Math.hypot(dx, dy);
    if (way.length < 3 && l < 0.7) plan = 0;
    dx /= l || 1;
    dy /= l || 1;
    /* wriggles when it doesn't get on */
    if (s.steps % 60 === 0) {
      stuck = Math.hypot(s.x - lx, s.y - ly) < 0.4 && s.mode === "down" ? stuck + 1 : 0;
      lx = s.x;
      ly = s.y;
      if (stuck > 1) plan = 0;
    }
    if (stuck > 1 && s.steps % 60 < 25) [dx, dy] = [Math.sin(s.steps), Math.cos(s.steps * 1.7)];
    go(dx, dy);
  }
  return {
    done: s.mode === "done",
    time: s.time,
    trips: s.trips,
    dark,
    have: s.have,
    money: s.money,
    find: s.find === 2,
    log,
  };
};
