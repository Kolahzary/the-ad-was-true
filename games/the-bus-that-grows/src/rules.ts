// The rules of the town: driving, getting on and off, growing. No page needed, so the tests can drive too.
export const CELL = 60,
  /** Half the width of the bus. */
  WIDE = 16,
  VAN = 50,
  WAGON = 48,
  /** How far away from the bus people still get on and off. */
  REACH = 80,
  STEP = 1 / 60;
export type Grow = "wagon" | "roof" | "engine" | "brakes";
export type Who = "one" | "cake" | "tuba" | "class" | "hurry" | "cat" | "dog";
/** cell: the road cell they wait next to. They stand on the pavement of the nearest block. */
export interface Fare {
  cell: [number, number];
  to: string;
  who?: Who;
  /** Comes later, with the train for example. */
  at?: number;
  /** Has to be there by then. */
  by?: number;
}
/** Cells that are shut for a while: a train, ducks, a parade, roadworks. */
export interface Shut {
  what: "train" | "ducks" | "parade" | "works";
  cells: [number, number][];
  from: number;
  long: number;
  every?: number;
}
export interface Day {
  id: string;
  name: string;
  /** Rows of cells: . road, # houses, T trees, ~ water, m market stall, = rails, x crossing, A to H places people want to go to. */
  town: string[];
  start: [number, number, number];
  fares: Fare[];
  /** When the last lamp goes on, and until when two and three stars are given. */
  dark: number;
  two: number;
  three: number;
  /** At so many coins the bus grows by one of these. */
  grow: [number, Grow[]][];
  shut?: Shut[];
  cars?: [number, number][][];
  fresh?: string[];
  /** What he has at the start. */
  has?: Grow[];
}
export const SIZE: Record<Who, number> = { one: 1, cake: 1, tuba: 2, class: 3, hurry: 1, cat: 1, dog: 1 },
  PAYS: Record<Who, number> = { one: 1, cake: 2, tuba: 2, class: 3, hurry: 2, cat: 1, dog: 1 };
export interface Person {
  i: number;
  x: number;
  y: number;
  /** Away from the street, for whoever draws them. */
  out: [number, number];
  to: string;
  who: Who;
  at: number;
  by: number;
  is: "later" | "wait" | "on" | "there";
  /** The cake has fallen, or the hurried one was late. */
  sad: boolean;
}
export interface Stop {
  id: string;
  x: number;
  y: number;
  out: [number, number];
  /** The block of the place, in cells: left, top, right, bottom. */
  box: [number, number, number, number];
}
export interface Car {
  way: [number, number][];
  /** How far along the way, and how far to the side. */
  d: number;
  x: number;
  y: number;
  a: number;
  side: number;
  wait: number;
  kerb: number;
}
export interface Hole {
  shut: Shut;
  is: "open" | "soon" | "shut";
  /** When this changes next. */
  next: number;
}
export type Happening =
  | { what: "on" | "off"; p: Person }
  | { what: "bump"; x: number; y: number; hard: number; cake: boolean }
  | { what: "scrape"; x: number; y: number }
  | { what: "full" | "bell" | "shut" | "open" | "dark" | "done" | "honk"; x: number; y: number }
  | { what: "arrive"; p: Person }
  | { what: "grow"; up: Grow };
export interface State {
  t: number;
  x: number;
  y: number;
  a: number;
  v: number;
  /** The back of every part of the bus, the van first. */
  back: { x: number; y: number; a: number }[];
  has: Grow[];
  people: Person[];
  coins: number;
  /** How many times the bus has grown, and what can be chosen now. */
  grown: number;
  choice: Grow[] | null;
  holes: Hole[];
  cars: Car[];
  bumps: number;
  rest: number;
  touch: number;
  over: "" | "done" | "dark";
}
export interface Want {
  /** Direction, and how much of the speed: 0 brakes. */
  a: number;
  power: number;
}
type Built = { has: Grow[] };
export const count = (s: Built, g: Grow) => s.has.filter((q) => q === g).length;
export const seats = (s: Built) => 3 + count(s, "wagon") * 3 + count(s, "roof") * 2;
export const riders = (s: State) => s.people.filter((p) => p.is === "on");
export const taken = (s: State) => riders(s).reduce((a, p) => a + SIZE[p.who], 0);
/** Units per second. Every wagon and every upper deck makes it a bit slower, an engine a good bit faster. */
export const fast = (s: Built) =>
  165 * (1 + 0.16 * count(s, "engine") - 0.05 * count(s, "roof") - 0.02 * count(s, "wagon"));
export const brake = (s: Built) => 250 * (1 + 0.7 * count(s, "brakes"));
/** Seconds that one person needs to get on or off: better brakes come with a wider door. */
export const door = (s: Built) => 0.36 / (1 + count(s, "brakes"));

/* ---------- the town ---------- */
const ROAD = ".xdpo";
export const isRoad = (c: string | undefined) => !!c && ROAD.includes(c);
export const at = (day: Day, x: number, y: number) => day.town[y]?.[x];
/** Middle of the wall next to these cells, and which way the wall is. */
const SIDES: [number, number][] = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];
const known = new WeakMap<string[], Stop[]>();
export const stops = (day: Day): Stop[] => {
  const was = known.get(day.town);
  if (was) return was;
  const all = findStops(day);
  known.set(day.town, all);
  return all;
};
const findStops = (day: Day): Stop[] => {
  const boxes: Record<string, [number, number, number, number]> = {};
  day.town.forEach((r, y) =>
    [...r].forEach((c, x) => {
      if (c < "A" || c > "H") return;
      const b = (boxes[c] ??= [x, y, x, y]);
      b[0] = Math.min(b[0], x);
      b[1] = Math.min(b[1], y);
      b[2] = Math.max(b[2], x);
      b[3] = Math.max(b[3], y);
    }),
  );
  return Object.entries(boxes)
    .sort()
    .map(([id, box]) => {
      const [l, t, r, b] = box,
        mx = ((l + r + 1) / 2) * CELL,
        my = ((t + b + 1) / 2) * CELL;
      /* the door is to the south if there is a street, then to the sides, then to the north */
      const free = (cells: [number, number][]) => cells.every(([x, y]) => isRoad(at(day, x, y)));
      const xs = Array.from({ length: r - l + 1 }, (_, i) => l + i),
        ys = Array.from({ length: b - t + 1 }, (_, i) => t + i);
      if (free(xs.map((x) => [x, b + 1]))) return { id, box, x: mx, y: (b + 1) * CELL, out: [0, -1] };
      if (free(ys.map((y) => [l - 1, y]))) return { id, box, x: l * CELL, y: my, out: [1, 0] };
      if (free(ys.map((y) => [r + 1, y]))) return { id, box, x: (r + 1) * CELL, y: my, out: [-1, 0] };
      if (free(xs.map((x) => [x, t - 1]))) return { id, box, x: mx, y: t * CELL, out: [0, 1] };
      throw Error(`${day.id}: no way to ${id}`);
    });
};
export const start = (day: Day): State => {
  const [cx, cy, a] = day.start,
    s: State = {
      t: 0,
      x: cx * CELL,
      y: cy * CELL,
      a,
      v: 0,
      back: [],
      has: [...(day.has ?? [])],
      people: day.fares.map((f, i) => {
        const [x, y] = f.cell,
          side = SIDES.find(([dx, dy]) => !isRoad(at(day, x + dx, y + dy)));
        if (!side || !isRoad(at(day, x, y))) throw Error(`${day.id}: nobody can wait at ${f.cell}`);
        return {
          i,
          x: (x + 0.5 + side[0] * 0.62) * CELL,
          y: (y + 0.5 + side[1] * 0.62) * CELL,
          out: side,
          to: f.to,
          who: f.who ?? "one",
          at: f.at ?? 0,
          by: f.by ?? 0,
          is: f.at ? "later" : "wait",
          sad: false,
        };
      }),
      coins: 0,
      grown: 0,
      choice: null,
      holes: (day.shut ?? []).map((shut) =>
        shut.from <= 0
          ? { shut, is: "shut", next: shut.from + shut.long }
          : { shut, is: "open", next: shut.from - SOON },
      ),
      cars: (day.cars ?? []).map((way) => ({ way, d: 0, x: 0, y: 0, a: 0, side: 0, wait: 0, kerb: 0 })),
      bumps: 0,
      rest: 0,
      touch: 0,
      over: "",
    };
  lengthen(s);
  for (const c of s.cars) put(c, 0);
  return s;
};
/** Seconds of bells before something shuts. */
export const SOON = 3;
const lengthen = (s: State) => {
  while (s.back.length < 1 + count(s, "wagon")) {
    const n = s.back.length,
      b = n ? s.back[n - 1] : { x: s.x, y: s.y, a: s.a },
      l = n ? WAGON : VAN;
    s.back.push({ x: b.x - Math.cos(b.a) * l, y: b.y - Math.sin(b.a) * l, a: b.a });
  }
};
export const choose = (s: State, g: Grow, log: Happening[] = []) => {
  if (!s.choice?.includes(g)) return;
  s.has.push(g);
  s.choice = null;
  s.grown++;
  lengthen(s);
  log.push({ what: "grow", up: g });
};
/** Round spots that make up the bus, from the front to the back. */
export const spots = (s: State): [number, number][] => {
  const all: [number, number][] = [[s.x - Math.cos(s.a) * 6, s.y - Math.sin(s.a) * 6]];
  let f = { x: s.x, y: s.y };
  for (const b of s.back) {
    all.push([(f.x + b.x) / 2, (f.y + b.y) / 2], [b.x + Math.cos(b.a) * 8, b.y + Math.sin(b.a) * 8]);
    f = b;
  }
  return all;
};
const inside = (cells: [number, number][], x: number, y: number, r: number) =>
  cells.some(([a, b]) => x > a * CELL - r && x < (a + 1) * CELL + r && y > b * CELL - r && y < (b + 1) * CELL + r);
export const solid = (day: Day, s: State, x: number, y: number) =>
  !isRoad(at(day, x, y)) || s.holes.some((h) => h.is === "shut" && h.shut.cells.some(([a, b]) => a === x && b === y));
/** Pushes a round spot out of the walls. Gives how it was pushed, or null. */
const push = (day: Day, s: State, x: number, y: number, r: number): [number, number] | null => {
  let px = 0,
    py = 0;
  for (let n = 0; n < 2; n++) {
    let deep = 0,
      nx = 0,
      ny = 0;
    const qx = x + px,
      qy = y + py;
    for (let b = Math.floor((qy - r) / CELL); b <= Math.floor((qy + r) / CELL); b++)
      for (let a = Math.floor((qx - r) / CELL); a <= Math.floor((qx + r) / CELL); a++) {
        if (!solid(day, s, a, b)) continue;
        const cx = Math.max(a * CELL, Math.min(qx, (a + 1) * CELL)),
          cy = Math.max(b * CELL, Math.min(qy, (b + 1) * CELL)),
          dx = qx - cx,
          dy = qy - cy,
          d = Math.hypot(dx, dy);
        if (d >= r) continue;
        if (d > 0.001) {
          if (r - d > deep) [deep, nx, ny] = [r - d, dx / d, dy / d];
        } else {
          /* the middle is in the wall: the shortest way out */
          const ways: [number, number, number][] = [
            [qx - a * CELL, -1, 0],
            [(a + 1) * CELL - qx, 1, 0],
            [qy - b * CELL, 0, -1],
            [(b + 1) * CELL - qy, 0, 1],
          ].filter(([, i, j]) => !solid(day, s, a + i, b + j)) as [number, number, number][];
          const w = ways.sort((p, q) => p[0] - q[0])[0];
          if (w && w[0] + r > deep) [deep, nx, ny] = [w[0] + r, w[1], w[2]];
        }
      }
    if (!deep) break;
    px += nx * deep;
    py += ny * deep;
  }
  if (n0(px, py)) return null;
  return [px, py];
};
const n0 = (x: number, y: number) => Math.abs(x) + Math.abs(y) < 1e-6;
export const turn = (from: number, to: number) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

/* ---------- cars: they keep to the right, and pull over for the bus ---------- */
const CAR = 11;
export const long = (way: [number, number][]) =>
  way.reduce((a, p, i) => {
    const q = way[(i + 1) % way.length];
    return a + Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
  }, 0) * CELL;
/** Where one is after so many units of a way round, and which way it goes there. */
export const along = (way: [number, number][], d: number): [number, number, number] => {
  let left = d;
  for (let i = 0; ; i = (i + 1) % way.length) {
    const p = way[i],
      q = way[(i + 1) % way.length],
      l = (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1])) * CELL,
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    if (left <= l) return [p[0] * CELL + Math.cos(a) * left, p[1] * CELL + Math.sin(a) * left, a];
    left -= l;
  }
};
const put = (c: Car, d: number) => {
  c.d = (c.d + d) % long(c.way);
  const [x, y, a] = along(c.way, c.d);
  c.x = x;
  c.y = y;
  c.a += turn(c.a, a) * Math.min(1, d * 0.05 + (d ? 0 : 1));
};
/** Where a car really is, a bit to the right when it makes room. */
export const carAt = (c: Car): [number, number] => [c.x - Math.sin(c.a) * c.side, c.y + Math.cos(c.a) * c.side];

/* ---------- one step ---------- */
export const step = (day: Day, s: State, want: Want, log: Happening[] = []) => {
  if (s.over || s.choice) return;
  const dt = STEP;
  s.t += dt;
  s.touch = Math.max(0, s.touch - dt);
  /* what opens and shuts */
  for (const h of s.holes) {
    if (s.t < h.next) continue;
    const c = h.shut.cells[Math.floor(h.shut.cells.length / 2)],
      x = (c[0] + 0.5) * CELL,
      y = (c[1] + 0.5) * CELL;
    if (h.is === "open") {
      h.is = "soon";
      h.next = s.t + SOON;
      log.push({ what: "bell", x, y });
    } else if (h.is === "soon") {
      /* never on top of the bus: they wait until it is gone */
      if (spots(s).some(([x, y]) => inside(h.shut.cells, x, y, WIDE + 3))) continue;
      h.is = "shut";
      h.next = s.t + h.shut.long;
      log.push({ what: "shut", x, y });
    } else {
      h.is = "open";
      h.next = h.shut.every ? s.t + h.shut.every - h.shut.long - SOON : Infinity;
      log.push({ what: "open", x, y });
    }
  }
  /* cars */
  const mine = spots(s);
  for (const c of s.cars) {
    const near = mine.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < 130),
      ahead = (r: number) => {
        const [x, y] = [c.x + Math.cos(c.a) * r, c.y + Math.sin(c.a) * r];
        return (
          mine.some(([a, b]) => Math.hypot(x - a, y - b) < 34) ||
          s.cars.some((o) => o !== c && Math.hypot(x - o.x, y - o.y) < 24) ||
          s.holes.some((h) => h.is !== "open" && inside(h.shut.cells, x, y, 4) && !inside(h.shut.cells, c.x, c.y, 4))
        );
      },
      stop = ahead(26) || ahead(44);
    c.wait = stop ? c.wait + dt : 0;
    /* nose to nose for a while: the car is the one that goes up the kerb */
    c.kerb = c.wait > 0.9 && near ? 2.5 : Math.max(0, c.kerb - dt);
    c.side += Math.max(-dt * 60, Math.min(dt * 60, (c.kerb ? 42 : near ? 15 : 0) - c.side));
    if (!stop) put(c, dt * 62);
  }
  /* driving */
  const top = fast(s) * Math.min(1, Math.max(0, want.power)),
    go = want.power > 0.05;
  let aim = want.a;
  if (go) {
    /* along the wall instead of into it */
    const q = push(day, s, s.x + Math.cos(want.a) * 9, s.y + Math.sin(want.a) * 9, WIDE + 2);
    if (q) {
      const l = Math.hypot(...q),
        nx = q[0] / l,
        ny = q[1] / l,
        wx = Math.cos(want.a),
        wy = Math.sin(want.a),
        into = -(wx * nx + wy * ny);
      if (into > 0 && into < 0.97) aim = Math.atan2(wy + ny * into * 1.12, wx + nx * into * 1.12);
    }
    /* around a car instead of into it */
    for (const c of s.cars) {
      const [x, y] = carAt(c),
        dx = x - s.x,
        dy = y - s.y,
        far = Math.hypot(dx, dy),
        side = turn(aim, Math.atan2(dy, dx));
      if (far > 62 || Math.abs(side) > 1.1 || c.wait > 2.4) continue;
      const k = (62 - far) / 34;
      /* past it on the side it is not on, and with it right ahead on the left */
      aim += (side > 0 || Math.abs(side) < 0.12 ? -1 : 1) * Math.min(1, k) * (1.25 - Math.abs(side));
    }
    const off = turn(s.a, aim),
      /* it slows down by itself for a sharp bend */
      slow = top * (Math.abs(off) > 0.5 ? Math.max(0.42, 1 - Math.abs(off) * 0.33) : 1);
    s.v += Math.max(-brake(s) * dt, Math.min(210 * dt * (1 + 0.25 * count(s, "engine")), slow - s.v));
    const rate = Math.min(4.2, 0.9 + s.v / 38);
    s.a += Math.max(-rate * dt, Math.min(rate * dt, off));
  } else s.v = Math.max(0, s.v - brake(s) * dt);
  s.x += Math.cos(s.a) * s.v * dt;
  s.y += Math.sin(s.a) * s.v * dt;
  const hit = (nx: number, ny: number, x: number, y: number) => {
    const into = -(Math.cos(s.a) * nx + Math.sin(s.a) * ny) * s.v;
    if (into <= 0) return;
    if (into > 110 && !s.touch) {
      s.touch = 0.9;
      s.bumps++;
      const cakes = riders(s).filter((p) => p.who === "cake" && !p.sad);
      for (const p of cakes) p.sad = true;
      log.push({ what: "bump", x, y, hard: into, cake: cakes.length > 0 });
      s.v *= 0.25;
      return;
    }
    s.v = Math.max(s.v - into * 0.16, Math.min(s.v, 34));
  };
  const front = push(day, s, s.x, s.y, WIDE);
  if (front) {
    const l = Math.hypot(...front);
    s.x += front[0];
    s.y += front[1];
    hit(front[0] / l, front[1] / l, s.x - (front[0] / l) * WIDE, s.y - (front[1] / l) * WIDE);
  }
  for (const c of s.cars) {
    const [x, y] = carAt(c);
    /* whoever stands in the way for long lets the bus squeeze past: nobody shall be stuck */
    if (c.wait > 2.4) continue;
    for (const r of [-9, 9]) {
      const cx = x + Math.cos(c.a) * r,
        cy = y + Math.sin(c.a) * r,
        d = Math.hypot(s.x - cx, s.y - cy),
        m = WIDE + CAR;
      if (d >= m || !d) continue;
      const nx = (s.x - cx) / d,
        ny = (s.y - cy) / d;
      s.x += nx * (m - d);
      s.y += ny * (m - d);
      hit(nx, ny, cx, cy);
      if (once(c)) log.push({ what: "honk", x: cx, y: cy });
    }
  }
  /* the wagons follow, and the walls push them */
  let fx = s.x,
    fy = s.y,
    rub = 0;
  s.back.forEach((b, i) => {
    const l = i ? WAGON : VAN;
    let a = Math.atan2(fy - b.y, fx - b.x);
    b.x = fx - Math.cos(a) * l;
    b.y = fy - Math.sin(a) * l;
    for (const [k, w] of [
      [0, 1],
      [0.5, 1.7],
    ]) {
      const x = b.x + (fx - b.x) * k + (k ? 0 : Math.cos(a) * 8),
        y = b.y + (fy - b.y) * k + (k ? 0 : Math.sin(a) * 8),
        q = push(day, s, x, y, WIDE - 1);
      if (!q) continue;
      b.x += q[0] * w;
      b.y += q[1] * w;
      a = Math.atan2(fy - b.y, fx - b.x);
      b.x = fx - Math.cos(a) * l;
      b.y = fy - Math.sin(a) * l;
      const n = Math.hypot(...q);
      if (n > 0.25) {
        rub = Math.max(rub, n);
        if (s.v > 40) log.push({ what: "scrape", x: x - (q[0] / n) * WIDE, y: y - (q[1] / n) * WIDE });
      }
    }
    b.a = a;
    fx = b.x;
    fy = b.y;
  });
  if (rub) s.v = Math.max(Math.min(s.v, 46), s.v * (1 - 2.6 * dt));
  /* who comes, and who gets on and off */
  for (const p of s.people)
    if (p.is === "later" && s.t >= p.at) {
      p.is = "wait";
      log.push({ what: "arrive", p });
    }
  s.rest = Math.max(0, s.rest - dt);
  if (s.v < 26 && !s.rest) {
    const all = stops(day),
      body = spots(s),
      near = (x: number, y: number) => Math.min(...body.map(([a, b]) => Math.hypot(a - x, b - y))) < REACH,
      off = riders(s).find((p) => {
        const q = all.find((q) => q.id === p.to)!;
        return near(q.x, q.y);
      });
    if (off) {
      off.is = "there";
      if (off.by && s.t > off.by) off.sad = true;
      s.coins += off.sad ? 1 : PAYS[off.who];
      s.rest = door(s);
      log.push({ what: "off", p: off });
      if (s.people.every((p) => p.is === "there")) {
        s.over = "done";
        log.push({ what: "done", x: s.x, y: s.y });
        return;
      }
      const next = day.grow[s.grown];
      if (next && s.coins >= next[0]) s.choice = next[1];
      return;
    }
    const free = seats(s) - taken(s),
      wait = s.people
        .filter((p) => p.is === "wait" && near(p.x, p.y))
        .sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y)),
      on = wait.find((p) => SIZE[p.who] <= free && friends(s, p));
    if (on) {
      on.is = "on";
      s.rest = door(s);
      log.push({ what: "on", p: on });
    } else if (wait.length && !off) {
      s.rest = 1.5;
      log.push({ what: "full", x: wait[0].x, y: wait[0].y });
    }
  }
  if (s.t >= day.dark) {
    s.over = "dark";
    log.push({ what: "dark", x: s.x, y: s.y });
  }
};
const honked = new WeakMap<Car, number>();
const once = (c: Car) => {
  const was = honked.get(c) ?? -9;
  if (c.d === was) return false;
  honked.set(c, c.d);
  return true;
};
/** The cat doesn't get on when the dog is there, and the other way round. */
export const friends = (s: State, p: Person) =>
  !riders(s).some((q) => (p.who === "cat" && q.who === "dog") || (p.who === "dog" && q.who === "cat"));
export const stars = (day: Day, s: State) =>
  s.over !== "done" ? 0 : s.t <= day.three && !s.people.some((p) => p.sad) ? 3 : s.t <= day.two ? 2 : 1;
