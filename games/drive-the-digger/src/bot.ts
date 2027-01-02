// Somebody who drives without looking for the best way: goes where something is worth it, watches the lamp, buys in a given order. For the tests and for the star times.
import {
  AIR,
  BARREL,
  begin,
  BED,
  BLADE,
  BLAST,
  buy,
  DOOR,
  FILL,
  FIND,
  HOME,
  KIND,
  LIGHT,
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
const HEAP_KEY = new Float64Array(99999),
  HEAP_CELL = new Int32Array(99999);
/** Seconds to every cell, from where the digger stands, for its middle. */
export const reach = (m: Mine, s: State, from: [number, number]) => {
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
  cost.fill(1 / speed);
  for (let i = 0; i < n; i++) {
    /* not so near to a barrel that the blade could touch it */
    if (s.cells[i] === BARREL) {
      const r = Math.hypot(3, half) + 0.8;
      for (let b = -7; b <= 7; b++)
        for (let a = -7; a <= 7; a++) {
          const x = (i % W) + a,
            j = i + b * W + a;
          if (x >= 0 && x < W && j >= 0 && j < n && a * a + b * b <= r * r) cost[j] = Infinity;
        }
      continue;
    }
    const b = block[s.cells[i]];
    if (!b) continue;
    /* everywhere the body would touch it */
    const x = i % W,
      y = Math.floor(i / W);
    for (let yy = Math.max(0, y - 2); yy <= Math.min(m.h - 1, y + 2); yy++)
      for (let xx = Math.max(0, x - 2); xx <= Math.min(W - 1, x + 2); xx++)
        if (Math.abs(xx - x) + Math.abs(yy - y) <= 3) cost[yy * W + xx] += b;
  }
  for (let i = 0; i < n; i++) {
    const x = i % W,
      k = s.cells[i];
    if (x < 2 || x > W - 3 || i < 2 * W) cost[i] = Infinity;
    else if (cost[i] < 1e9 && k !== AIR && k !== FILL && k !== WATER) cost[i] += (KIND[k].hp / 10 / power) * 2 * half;
  }
  const start = Math.floor(from[1]) * W + Math.floor(from[0]),
    /* a heap: the seconds, and the cells that belong to them */
    key = HEAP_KEY,
    cell = HEAP_CELL;
  let size = 1;
  key[0] = 0;
  cell[0] = start;
  d[start] = 0;
  while (size) {
    const t = key[0],
      i = cell[0],
      k = key[--size],
      c = cell[size];
    if (size) {
      /* the last one goes in at the top and sinks */
      let p = 0;
      for (;;) {
        let q = 2 * p + 1;
        if (q >= size) break;
        if (q + 1 < size && key[q + 1] < key[q]) q++;
        if (k <= key[q]) break;
        key[p] = key[q];
        cell[p] = cell[q];
        p = q;
      }
      key[p] = k;
      cell[p] = c;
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
        /* a new one comes in at the bottom and climbs */
        let e = size++;
        while (e) {
          const p = (e - 1) >> 1;
          if (key[p] <= q) break;
          key[e] = key[p];
          cell[e] = cell[p];
          e = p;
        }
        key[e] = q;
        cell[e] = j;
      }
    }
  }
  return { d, prev };
};
/** Away from whatever burns: the way home, until it is far enough. */
export const flee = (m: Mine, s: State): [number, number] => {
  const near = s.fuses.some((q) => Math.hypot(s.x - (q.i % W) - 0.5, s.y - Math.floor(q.i / W) - 0.5) < BLAST + 2.2);
  if (!near) return [0, 0];
  const a = reach(m, { ...s, cells: s.cells.map((k) => (k === BARREL ? AIR : k)) }, [s.x, s.y]),
    l: number[] = [];
  for (let i = Math.floor(HOME[1]) * W + Math.floor(HOME[0]); i >= 0; i = a.prev[i]) l.push(i);
  const to = l[Math.max(0, l.length - 4)];
  return [(to % W) + 0.5 - s.x, Math.floor(to / W) + 0.5 - s.y];
};
/** The nearest place from which a push reaches this barrel. -1 if there is none. */
export const beside = (d: Float64Array, i: number) => {
  let to = -1;
  for (let b = -8; b <= 8; b++)
    for (let a = -8; a <= 8; a++) {
      const x = (i % W) + a,
        j = i + b * W + a;
      if (x >= 0 && x < W && j >= 0 && j < d.length && a * a + b * b < 50 && d[j] < (to < 0 ? 1e9 : d[to])) to = j;
    }
  return to;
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
  /** Knows how far the blade reaches, and that a lantern fills the lamp. Without it: the driver that the first twelve mines were made with. */
  wise?: boolean;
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
    goal = "",
    last = -1;
  /* places where nothing more can be got */
  const empty = new Set<number>();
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
    if (s.fuses.length && s.mode === "down") {
      const [x, y] = flee(m, s),
        l = Math.hypot(x, y) || 1;
      go(x / l, y / l);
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
      const a = reach(m, s, [s.x, s.y]);
      home = reach(m, s, HOME).d;
      const here = Math.floor(s.y) * W + Math.floor(s.x),
        back = home[here];
      /* the door, when it can be reached with this lamp */
      let door = -1;
      for (let x = 0; x < W; x++) {
        const i = (m.h - 5) * W + x;
        if (s.cells[(m.h - 3) * W + x] === DOOR && a.d[i] < (door < 0 ? Infinity : a.d[door])) door = i;
      }
      const left = s.lamp;
      /* the best lantern: on the way to the door, or when the lamp is half empty */
      let light = -1;
      if (w.wise && s.mode === "down") {
        const full = loaded(s) >= BED[s.have.bed] * 0.8;
        for (let i = YARD * W; i < s.cells.length; i++) {
          if (s.cells[i] !== LIGHT || !(a.d[i] * care + 0.3 < left) || a.d[i] > (light < 0 ? Infinity : a.d[light]))
            continue;
          const on = reach(m, s, [(i % W) + 0.5, Math.floor(i / W) + 0.5]).d;
          if (
            (door >= 0 && on[door] * care * 1.15 < m.lamp && (!w.find || s.find === 2)) ||
            (!full && left < m.lamp * 0.6 && home[i] * care * 1.25 + 3 < m.lamp)
          )
            light = i;
        }
      }
      /* no way to the door, but one to a barrel, and room for it in the lamp */
      let bang = -1,
        from = -1;
      if (door < 0 && s.mode === "down" && loaded(s) < BED[s.have.bed] * 0.6)
        for (let i = YARD * W; i < s.cells.length; i++) {
          if (s.cells[i] !== BARREL) continue;
          const q = beside(a.d, i);
          if (q >= 0 && (a.d[q] + home[q]) * care * 1.2 + 4 < left && (from < 0 || a.d[q] < a.d[from]))
            [bang, from] = [i, q];
        }
      if (bang >= 0) {
        goal = "bang";
        way = [...path(a.prev, from), bang, bang, bang];
      } else if (door >= 0 && a.d[door] * care * 1.15 < left && (!w.find || s.find === 2)) {
        goal = "door";
        way = path(a.prev, door);
        /* and through it */
        for (let k = 1; k < 4; k++) way.push(way[way.length - 1] + W);
      } else if (light >= 0) {
        goal = "light";
        way = path(a.prev, light);
      } else if (s.mode === "down" && (back * care * 1.25 + 1.5 > left || loaded(s) >= BED[s.have.bed] * 0.97)) {
        goal = "home";
        const h = Math.floor(HOME[1]) * W + Math.floor(HOME[0]);
        way = path(a.prev, h);
      } else {
        /* the place that gives the most for the time: what lies around it, by the way there and home */
        let best = -1,
          bv = -1;
        const room = BED[s.have.bed] - loaded(s),
          wide = w.wise ? Math.ceil(BLADE[s.have.blade] / 2) - 1 : 3;
        if (goal === "dig" && Math.hypot((last % W) + 0.5 - s.x, Math.floor(last / W) + 0.5 - s.y) < 1.2)
          empty.add(last);
        for (let y = YARD + 1; y < m.h - 4; y += 2)
          for (let x = 2; x < W - 2; x += 2) {
            const i = y * W + x,
              t = a.d[i];
            if (w.wise && empty.has(i)) continue;
            if (!(t < 1e9) || (t + home[i] * 1.25) * care + 1 > left) continue;
            let v = 0;
            for (let yy = y - wide; yy <= y + wide; yy++)
              for (let xx = x - wide; xx <= x + wide; xx++)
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
          last = best;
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
