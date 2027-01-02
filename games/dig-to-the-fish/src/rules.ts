// Dig to the fish: the rules. Earth you can dig, water and lava made of drops that push each other, and fish that need water.
// No drawing and no page needed: the simulated players use exactly this.
import { clamp } from "../../../shared/maths.ts";
import { t } from "../../../shared/texts.ts";

/** The world, in its own points. */
export const W = 360,
  H = 560,
  /** One step of the world in seconds. */
  DT = 1 / 60,
  /** Half the width of a tunnel. */
  R = 15,
  /** The earth is a grid of depths: how far a corner is inside something solid, negative in the open. */
  CELL = 5,
  GX = W / CELL + 1,
  GY = H / CELL + 1,
  /** Half a drop. */
  DROP = 4,
  /** Up to this depth drops still get through with ease. */
  TIGHT = -3.5;
const DEEP = 12,
  REACH = 15,
  FALL = 0.13,
  FAST = 4.6,
  /** The space one drop takes in a full pool. */
  ROOM = 47,
  /** The space it takes in a full bowl. */
  FULL = 50;

export type P = [number, number];
/** Round: x, y, radius. Box: x, y, width, height, roundness. Bar: from, to, half its width. */
export type Shape =
  | { o: [number, number, number] }
  | { box: [number, number, number, number, number?] }
  | { bar: [number, number, number, number, number] };
export interface Fish {
  /** The middle of the top edge of the bowl, and how wide and deep it is inside. */
  x: number;
  y: number;
  w: number;
  h: number;
}
/** A bowl with a duck in it. When the duck floats high enough, on water or on lava, its door opens and stays open. */
export interface Duck extends Fish {
  door: { bar: [number, number, number, number, number] };
  /** How full the bowl has to be, 0 to 1. */
  up?: number;
}
/** A gap in the rock with a sponge in it. Dry, it lets everything past. It drinks every second drop of water that comes through, and when
    it is full it is so fat that the gap is shut for good, for water and for lava. What it drank is gone. */
export interface Sponge {
  bar: [number, number, number, number, number];
}
export interface Stroke {
  p: P[];
  /** Seconds to wait before it. */
  wait?: number;
}
export interface Level {
  id: string;
  name: string;
  tip?: string;
  /** Said when the water stands still and nobody has won: that stone is in the way where there is lava, else why water does not climb. */
  stuck?: string;
  /** What the hint says next to its line, where the line alone does not explain it. */
  say?: string;
  /** Things that are explained before the level, once. */
  fresh?: string[];
  rock?: Shape[];
  /** Open from the start. */
  caves?: Shape[];
  /** Bowls where nobody lives. Water that ends up in one is lost. */
  empty?: Fish[];
  /** Bowls with a duck. What ends up in one is lost for the fish, but it opens a door. */
  ducks?: Duck[];
  /** Gaps that shut themselves when they get wet. */
  sponges?: Sponge[];
  water: Shape[];
  lava?: Shape[];
  /** How fast lava melts its way down, in points per second. */
  heat?: number;
  fish: Fish[];
  /** Drops each fish needs for one, two and three stars, as part of all the water there is. */
  stars: [number, number, number];
  /** One good way to do it: for the hint, and for the simulated players. */
  way: Stroke[];
}
/** How many drops a sponge drinks: the longer the gap, the more. */
export const thirst = ({ bar: [ax, ay, bx, by] }: Sponge) => Math.round(Math.hypot(bx - ax, by - ay) * 0.4);
export type Cause = "lava" | "dry";
export interface Outcome {
  won: boolean;
  stars: number;
  cause?: Cause;
  /** Which fish. */
  fish: number;
}

/** How deep a point is inside a shape, negative outside. */
export const inside = (s: Shape, x: number, y: number) => {
  if ("o" in s) return s.o[2] - Math.hypot(x - s.o[0], y - s.o[1]);
  if ("bar" in s) {
    const [ax, ay, bx, by, r] = s.bar,
      dx = bx - ax,
      dy = by - ay,
      t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return r - Math.hypot(x - ax - dx * t, y - ay - dy * t);
  }
  const [bx, by, w, h, r = 8] = s.box,
    qx = Math.abs(x - bx - w / 2) - w / 2 + r,
    qy = Math.abs(y - by - h / 2) - h / 2 + r;
  return r - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
};
/** The stone around a fish: a wall on both sides and a floor, open at the top. */
export const WALL = 9;
export const bowl = (f: Fish): Shape[] => [
  { bar: [f.x - f.w / 2 - WALL / 2, f.y + 3, f.x - f.w / 2 - WALL / 2, f.y + f.h + 4, WALL / 2] },
  { bar: [f.x + f.w / 2 + WALL / 2, f.y + 3, f.x + f.w / 2 + WALL / 2, f.y + f.h + 4, WALL / 2] },
  { box: [f.x - f.w / 2 - WALL, f.y + f.h, f.w + 2 * WALL, WALL + 2, 5] },
];
/** The hollow the fish sits in. */
export const hollow = (f: Fish): Shape => ({ box: [f.x - f.w / 2 - 6, f.y - 26, f.w + 12, f.h + 30, 18] });

/** Open air above the grass. */
export const GRASS = 26,
  SKY: Shape = { box: [-100, -200, W + 200, 200 + GRASS, 4] };

const at = (field: Float32Array, x: number, y: number) => {
  const gx = clamp(x / CELL, 0, GX - 1.001),
    gy = clamp(y / CELL, 0, GY - 1.001),
    i = gx | 0,
    j = gy | 0,
    u = gx - i,
    v = gy - j,
    k = j * GX + i;
  return (field[k] * (1 - u) + field[k + 1] * u) * (1 - v) + (field[k + GX] * (1 - u) + field[k + GX + 1] * u) * v;
};

/** What the ducks and their doors are called. */
export const COLOURS = ["yellow", "violet"];
export const WATER = 0,
  LAVA = 1;
const MOST = 700,
  /** Half as thick as a strip of earth that holds water back is drawn at least, and the two rings around a corner of the grid that find it. */
  CLOD = 7,
  RINGS = [9, 12].map((r) =>
    Array.from({ length: 16 }, (_, i): P => [r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8)]),
  );

export class Dig {
  level: Level;
  /** Depth in earth, in stone that was always there, and in stone made of lava and water. */
  earth = new Float32Array(GX * GY);
  rock = new Float32Array(GX * GY);
  crust = new Float32Array(GX * GY).fill(-DEEP);
  /** The deepest of the three: what drops bump into. */
  solid = new Float32Array(GX * GY);
  /** Where water has squeezed through a strip that is too narrow for it: only the drawing and the advice need to know. */
  washed = new Uint8Array(GX * GY);
  /** The drops. */
  n = 0;
  x = new Float32Array(MOST);
  y = new Float32Array(MOST);
  vx = new Float32Array(MOST);
  vy = new Float32Array(MOST);
  kind = new Uint8Array(MOST);
  /** Lava waits for the first dig, so there is time to look and think. */
  begun = false;
  /** Water at the start. */
  all = 0;
  t = 0;
  /** Water in each bowl now, and what each star takes. */
  got: number[];
  need: [number, number, number];
  /** For each duck: what is in its bowl, what it takes, and since when its door is open (-1: shut). */
  held: number[];
  lift: number[];
  open: number[];
  /** For each sponge: what it has drunk, and since when it is full (-1: not yet). */
  drank: number[];
  full: number[];
  /** Which sponges a drop has met, one bit each, so that each drop is asked only once. */
  private met = new Uint8Array(MOST);
  private turn: number[];
  /** When the last new drop came to each sponge. */
  private came: number[];
  outcome: Outcome | null = null;
  /** What happened, for whoever draws and plays sounds; they empty it. */
  events: {
    what: "steam" | "splash" | "star" | "melt" | "door" | "drink" | "full";
    x: number;
    y: number;
    n?: number;
  }[] = [];
  /** Changes with every change of the earth, so the drawing knows when to look again, and where: left, top, right, bottom. */
  dug = 0;
  where = [0, 0, W, H];
  /** Seconds without a drop arriving or a finger digging. */
  quiet = 0;
  /** For so long hardly more than a drip has reached the fish, and nobody has dug. */
  slow = 0;
  private since = 0;
  private had = 0;
  private dry = 0;
  private most = 0;
  private high: number[];
  /** Which doors have lava standing on them. */
  private hot: boolean[];
  private cells: Uint8Array | null = null;
  private stamp = new Int32Array(GX * GY);
  private px = new Float32Array(MOST);
  private py = new Float32Array(MOST);
  private rho = new Float32Array(MOST);
  private near = new Float32Array(MOST);
  private head = new Int32Array(Math.ceil(W / REACH + 1) * Math.ceil(H / REACH + 3));
  private next = new Int32Array(MOST);
  private pairs: number[] = [];

  constructor(level: Level) {
    this.level = level;
    const ducks = level.ducks ?? [],
      sponges = level.sponges ?? [],
      bowls = [...level.fish, ...(level.empty ?? []), ...ducks];
    const caves = [
        SKY,
        ...(level.caves ?? []),
        ...level.water,
        ...(level.lava ?? []),
        ...bowls.map(hollow),
        ...sponges.map(({ bar: [ax, ay, bx, by, r] }): Shape => ({ bar: [ax, ay, bx, by, r + 10] })),
      ],
      rocks = [...(level.rock ?? []), ...bowls.flatMap(bowl), ...ducks.map((d) => d.door)],
      deep = (list: Shape[], x: number, y: number) => list.reduce((m, s) => Math.max(m, inside(s, x, y)), -DEEP);
    this.held = ducks.map(() => 0);
    this.high = ducks.map(() => 0);
    this.lift = ducks.map((d) => Math.round(((d.up ?? 0.6) * d.w * d.h) / FULL));
    this.open = ducks.map(() => -1);
    this.drank = sponges.map(() => 0);
    this.turn = sponges.map(() => 0);
    this.came = sponges.map(() => 0);
    this.full = sponges.map(() => -1);
    for (let j = 0; j < GY; j++)
      for (let i = 0; i < GX; i++) {
        const k = j * GX + i,
          x = i * CELL,
          y = j * CELL;
        this.earth[k] = clamp(-deep(caves, x, y), -DEEP, DEEP);
        this.rock[k] = clamp(deep(rocks, x, y), -DEEP, DEEP);
      }
    this.settle();
    const fill = (s: Shape, kind: number) => {
      const gap = Math.sqrt(ROOM * 1.07);
      let row = 0;
      for (let y = gap / 2; y < H; y += gap * 0.93, row++)
        for (let x = gap / 2 + (row % 2) * gap * 0.5; x < W; x += gap)
          if (inside(s, x, y) > DROP && at(this.solid, x, y) < -DROP + 1) this.add(kind, x, y);
    };
    for (const s of level.water) fill(s, WATER);
    this.all = this.n;
    for (const s of level.lava ?? []) fill(s, LAVA);
    this.hot = ducks.map(({ door: { bar } }) => {
      let some = false;
      for (let i = 0; i < this.n; i++) some ||= this.kind[i] === LAVA && inside({ bar }, this.x[i], this.y[i]) > -14;
      return some;
    });
    this.got = level.fish.map(() => 0);
    this.need = level.stars.map((p) => Math.round((p * this.all) / level.fish.length)) as [number, number, number];
  }
  add(kind: number, x: number, y: number) {
    if (this.n >= MOST) return;
    const i = this.n++;
    this.kind[i] = kind;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = this.vy[i] = 0;
    this.met[i] = 0;
  }
  private drop(i: number) {
    const l = --this.n;
    this.x[i] = this.x[l];
    this.y[i] = this.y[l];
    this.vx[i] = this.vx[l];
    this.vy[i] = this.vy[l];
    this.kind[i] = this.kind[l];
    this.met[i] = this.met[l];
  }
  private settle() {
    for (let k = 0; k < this.solid.length; k++) this.solid[k] = Math.max(this.earth[k], this.rock[k], this.crust[k]);
    this.dug++;
  }
  private nodes(x: number, y: number, r: number, f: (k: number, d: number, below: number) => void) {
    const i0 = Math.max(0, Math.ceil((x - r) / CELL)),
      i1 = Math.min(GX - 1, Math.floor((x + r) / CELL)),
      j0 = Math.max(0, Math.ceil((y - r) / CELL)),
      j1 = Math.min(GY - 1, Math.floor((y + r) / CELL)),
      w = this.where;
    w[0] = Math.min(w[0], x - r);
    w[1] = Math.min(w[1], y - r);
    w[2] = Math.max(w[2], x + r);
    w[3] = Math.max(w[3], y + r);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * GX + i;
        f(k, Math.hypot(i * CELL - x, j * CELL - y), j * CELL - y);
        this.solid[k] = Math.max(this.earth[k], this.rock[k], this.crust[k]);
      }
  }
  /** One touch of the finger. True if there was earth to take away. */
  dig(x: number, y: number) {
    let some = false;
    /* a rim of earth always stays */
    x = clamp(x, R + 10, W - R - 10);
    y = Math.min(y, H - R - 10);
    this.nodes(x, y, R + DEEP, (k, d) => {
      const left = d - R;
      this.washed[k] = 0;
      if (left < this.earth[k]) {
        if (this.earth[k] > 0 && left < 0 && this.rock[k] < 0) some = true;
        this.earth[k] = Math.max(-DEEP, left);
      }
    });
    this.dug++;
    if (some) {
      this.quiet = this.slow = 0;
      this.begun = true;
    }
    return some;
  }
  solidAt(x: number, y: number) {
    return at(this.solid, x, y);
  }
  /** The earth and the stone made of lava as they should be drawn, in a part of the world (left, top, right, bottom).
      Drops need room, so they stop at a strip nobody would see, or in a gap that is too narrow. There the drawing gets
      a thick bit of earth: what looks open is open. */
  shown(part = [0, 0, W, H]) {
    const { solid, earth, rock, crust } = this,
      seen = { earth: earth.slice(), crust: crust.slice() },
      i0 = Math.max(0, Math.ceil(part[0] / CELL)),
      i1 = Math.min(GX - 1, Math.floor(part[2] / CELL)),
      j0 = Math.max(0, Math.ceil(part[1] / CELL)),
      j1 = Math.min(GY - 1, Math.floor(part[3] / CELL));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * GX + i;
        if (solid[k] <= TIGHT || solid[k] > CLOD - 2 || rock[k] > 0) continue;
        const around = [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((a) => [a, b]));
        /* water has already found its way through here */
        if (around.some(([a, b]) => this.washed[k + b * GX + a] && solid[k + b * GX + a] > solid[k] - 1.5)) continue;
        if (!RINGS.some((ring) => this.parts(i, j, ring))) continue;
        const thick = crust[k] > earth[k] ? seen.crust : seen.earth;
        for (const [a, b] of around)
          if (i + a >= 0 && i + a < GX && j + b >= 0 && j + b < GY) {
            const n = k + b * GX + a;
            thick[n] = Math.max(thick[n], CLOD - Math.hypot(a, b) * CELL);
          }
      }
    return seen;
  }
  /** Is this corner of the grid all that keeps two places with room for drops apart? Looks once around it, and then for a way past it nearby. */
  private parts(i: number, j: number, ring: P[]) {
    const { solid } = this,
      room = ring.map(([dx, dy]) => at(solid, i * CELL + dx, j * CELL + dy) <= TIGHT),
      starts = room.flatMap((yes, n) => (yes && !room[(n + ring.length - 1) % ring.length] ? [n] : []));
    if (starts.length < 2) return false;
    /* the corners around: which have room, and can one get from the first side to all others? */
    const free = (a: number, b: number) =>
        Math.abs(a - i) <= 5 &&
        Math.abs(b - j) <= 5 &&
        a >= 0 &&
        b >= 0 &&
        a < GX &&
        b < GY &&
        solid[b * GX + a] <= TIGHT,
      near = (n: number) => {
        /* the roomiest corner next to a place on the ring */
        const [x, y] = [i + ring[n][0] / CELL, j + ring[n][1] / CELL].map(Math.floor);
        return [
          [x, y],
          [x + 1, y],
          [x, y + 1],
          [x + 1, y + 1],
        ].filter(([a, b]) => free(a, b));
      },
      next = near(starts[0]),
      seen = new Set(next.map(([a, b]) => b * GX + a));
    for (let q = next.pop(); q; q = next.pop())
      for (const [a, b] of [
        [q[0] - 1, q[1]],
        [q[0] + 1, q[1]],
        [q[0], q[1] - 1],
        [q[0], q[1] + 1],
      ])
        if (free(a, b) && !seen.has(b * GX + a)) {
          seen.add(b * GX + a);
          next.push([a, b]);
        }
    return starts.slice(1).some((n) => near(n).length > 0 && !near(n).some(([a, b]) => seen.has(b * GX + a)));
  }
  /** A duck is up: its door is gone for good. */
  private unlock(i: number) {
    const { rock = [], fish, empty = [], ducks = [], sponges = [] } = this.level,
      { bar } = ducks[i].door,
      [ax, ay, bx, by, r] = bar,
      left = [
        ...rock,
        ...[...fish, ...empty, ...ducks].flatMap(bowl),
        ...ducks.filter((_, j) => j !== i && this.open[j] < 0).map((d) => d.door),
        ...sponges.filter((_, j) => this.full[j] >= 0),
      ];
    this.open[i] = this.t;
    this.cells = null;
    this.quiet = 0;
    const [x, y] = [(ax + bx) / 2, (ay + by) / 2];
    this.nodes(x, y, Math.hypot(bx - ax, by - ay) / 2 + r + DEEP, (k) => {
      const [u, v] = [(k % GX) * CELL, Math.floor(k / GX) * CELL];
      this.rock[k] = clamp(
        left.reduce((m, s) => Math.max(m, inside(s, u, v)), -DEEP),
        -DEEP,
        DEEP,
      );
      this.earth[k] = Math.min(this.earth[k], clamp(-inside({ bar: [ax, ay, bx, by, r + 10] }, u, v), -DEEP, DEEP));
    });
    this.dug++;
    this.events.push({ what: "door", x, y, n: i });
  }
  /** Sponges drink what runs through them, until they are full and shut. */
  private soak() {
    (this.level.sponges ?? []).forEach((q, s) => {
      if (this.full[s] >= 0) return;
      const bit = 1 << s,
        most = thirst(q),
        /* water that stands in the gap is drunk, too, one drop after the other */
        slow = this.t - this.came[s] > 0.25 && Math.round(this.t / DT) % 6 === 0;
      let some = false;
      for (let i = this.n - 1; i >= 0 && this.drank[s] < most; i--) {
        if (this.kind[i] !== WATER || inside(q, this.x[i], this.y[i]) < -DROP) continue;
        const fresh = !(this.met[i] & bit);
        this.met[i] |= bit;
        if (fresh) this.came[s] = this.t;
        if (fresh ? this.turn[s]++ % 2 : !slow || some) continue;
        this.events.push({ what: "drink", x: this.x[i], y: this.y[i], n: s });
        this.drop(i);
        this.drank[s]++;
        some = true;
      }
      if (!some) return;
      this.quiet = this.slow = 0;
      if (this.drank[s] >= most) this.shut(s);
    });
  }
  /** A sponge is full: the gap is as good as rock from now on. */
  private shut(s: number) {
    const q = this.level.sponges![s],
      [ax, ay, bx, by, r] = q.bar,
      [x, y] = [(ax + bx) / 2, (ay + by) / 2];
    this.full[s] = this.t;
    this.cells = null;
    this.nodes(x, y, Math.hypot(bx - ax, by - ay) / 2 + r + DEEP, (k) => {
      const deep = inside(q, (k % GX) * CELL, Math.floor(k / GX) * CELL);
      this.rock[k] = Math.max(this.rock[k], clamp(deep, -DEEP, DEEP));
      if (deep > TIGHT) this.washed[k] = 0;
    });
    /* what is in the gap is squeezed out, downwards if there is room */
    const long = Math.hypot(bx - ax, by - ay) || 1,
      down = bx < ax ? -1 : 1,
      n = [(-(by - ay) / long) * down, ((bx - ax) / long) * down];
    for (let i = this.n - 1; i >= 0; i--) {
      if (inside(q, this.x[i], this.y[i]) < -DROP) continue;
      const off = (this.x[i] - x) * n[0] + (this.y[i] - y) * n[1],
        to = [1, -1].find((side) => {
          const go = side * (r + DROP + 1) - off;
          return this.solidAt(this.x[i] + n[0] * go, this.y[i] + n[1] * go) < TIGHT;
        });
      if (!to) this.drop(i);
      else if (off * to < r + DROP + 1) {
        const go = to * (r + DROP + 1) - off;
        this.x[i] += n[0] * go;
        this.y[i] += n[1] * go;
        this.vx[i] = this.vy[i] = 0;
      }
    }
    this.dug++;
    this.events.push({ what: "full", x, y, n: s });
  }
  /** A duck whose door is open and whose bowl is so full of water that it runs over as soon as somebody digs beside it. -1: none. */
  brim() {
    return (this.level.ducks ?? []).findIndex(
      (d, i) => this.open[i] >= 0 && !this.hot[i] && this.held[i] >= (d.w * d.h) / FULL,
    );
  }
  /** The duck that let lava out, if one has. */
  freed() {
    return this.open.findIndex((t, i) => t >= 0 && this.hot[i]);
  }
  /** Is there still enough water and lava that could run into the bowl of this duck? */
  private enough(i: number) {
    const d = this.level.ducks![i],
      others = [...this.level.fish, ...(this.level.empty ?? []), ...this.level.ducks!];
    let k = this.held[i];
    for (let n = 0; n < this.n; n++)
      if (this.y[n] < d.y && !this.locked(n) && !others.some((q) => this.isIn(q, n))) k++;
    return k >= this.lift[i];
  }
  /** For each place, the row that one has to reach on the best way from there to this spot, and can't stay below. -1: there is no way. */
  private climb(x: number, y: number, free: (k: number) => boolean) {
    const top = new Int16Array(GX * GY).fill(-1),
      rows = Array.from({ length: GY }, (): number[] => []),
      from = Math.round(y / CELL);
    rows[from].push(from * GX + Math.round(x / CELL));
    for (let row = GY - 1; row >= 0; row--)
      for (let k = rows[row].pop(); k !== undefined; k = rows[row].pop()) {
        if (top[k] >= 0 || !free(k)) continue;
        top[k] = row;
        for (const n of [k % GX ? k - 1 : -1, k % GX < GX - 1 ? k + 1 : -1, k - GX, k + GX])
          if (n >= 0 && n < top.length && top[n] < 0) rows[Math.min(row, Math.floor(n / GX))].push(n);
      }
    return top;
  }
  /** The same, when a full sponge may have cut the way to this duck: only what can still get there, however one digs. Water and lava
      climb as high as they stand, and no higher. */
  private cut(i: number) {
    if (this.full.every((t) => t < 0)) return false;
    const d = this.level.ducks![i],
      /* a door that nothing can open any more is as good as rock, and so is this duck's own */
      doors = this.level.ducks!.filter((_, j) => j !== i && this.open[j] < 0 && this.enough(j)).map((q) => q.door),
      free = (k: number) =>
        this.rock[k] <= TIGHT || doors.some((q) => inside(q, (k % GX) * CELL, Math.floor(k / GX) * CELL) > -CELL),
      top = this.climb(d.x, d.y + d.h / 2, free);
    const others = [...this.level.fish, ...(this.level.empty ?? []), ...this.level.ducks!];
    let k = this.held[i];
    for (let n = 0; n < this.n; n++) {
      const row = Math.round(this.y[n] / CELL);
      if (top[row * GX + Math.round(this.x[n] / CELL)] >= row - 1 && !others.some((q) => this.isIn(q, n))) k++;
    }
    return k < this.lift[i];
  }
  /** Water that is not behind a door, and not lost in a bowl. */
  private loose() {
    const lost = [...(this.level.empty ?? []), ...(this.level.ducks ?? [])];
    let k = 0;
    for (let i = 0; i < this.n; i++)
      if (this.kind[i] === WATER && !this.locked(i) && !lost.some((q) => this.isIn(q, i))) k++;
    return k;
  }
  /** Is this drop shut in by rock and doors, whatever one digs? */
  private locked(n: number) {
    if (!this.cells) {
      /* from the air above the grass, through everything that is not rock */
      const { rock } = this,
        seen = (this.cells = new Uint8Array(GX * GY)),
        next = [0];
      seen[0] = 1;
      for (let k = next.pop(); k !== undefined; k = next.pop())
        for (const m of [k % GX ? k - 1 : -1, k % GX < GX - 1 ? k + 1 : -1, k - GX, k + GX])
          if (m >= 0 && m < seen.length && !seen[m] && rock[m] < 0) {
            seen[m] = 1;
            next.push(m);
          }
    }
    return !this.cells[Math.round(this.y[n] / CELL) * GX + Math.round(this.x[n] / CELL)];
  }
  /** Does this sponge keep water out of a bowl where it would be lost, an empty one or a duck's? */
  private guards({ bar: [ax, ay, bx, by, r] }: Sponge) {
    const { earth, rock, crust } = this,
      gap: Shape = { bar: [ax, ay, bx, by, r + CELL] },
      seen = new Uint8Array(GX * GY),
      next = Array.from(seen, (_, k) => k).filter((k) => inside(gap, (k % GX) * CELL, Math.floor(k / GX) * CELL) > 0),
      lost = [...(this.level.empty ?? []), ...(this.level.ducks ?? [])].map(
        (q) => Math.round((q.y + q.h / 2) / CELL) * GX + Math.round(q.x / CELL),
      );
    for (const k of next) seen[k] = 1;
    for (let k = next.pop(); k !== undefined; k = next.pop())
      for (const n of [k % GX ? k - 1 : -1, k % GX < GX - 1 ? k + 1 : -1, k - GX, k + GX])
        if (n >= 0 && n < seen.length && !seen[n] && Math.max(earth[n], rock[n], crust[n]) <= TIGHT) {
          seen[n] = 1;
          next.push(n);
        }
    return lost.some((k) => seen[k]);
  }
  /** The drops at these corners of the grid, in ponds: what lies together, and how high it stands. */
  private ponds(from: number[]) {
    const { solid, washed } = this,
      of = new Int32Array(GX * GY),
      all: { at: number[]; row: number }[] = [];
    for (const s of from) {
      if (!of[s]) {
        const next = [s];
        of[s] = all.push({ at: [], row: GY });
        for (let k = next.pop(); k !== undefined; k = next.pop())
          for (const n of [k % GX ? k - 1 : -1, k % GX < GX - 1 ? k + 1 : -1, k - GX, k + GX])
            if (n >= 0 && n < of.length && !of[n] && (solid[n] <= TIGHT || washed[n])) {
              of[n] = of[s];
              next.push(n);
            }
      }
      const pond = all[of[s] - 1];
      pond.at.push(s);
      pond.row = Math.min(pond.row, Math.floor(s / GX));
    }
    return all;
  }
  /** What is between the water and a fish that still needs some: nothing, a door, a full sponge (with a way around it or without), stone made of lava, or
   *  earth. */
  between(): "nothing" | "door" | "sponge" | "around" | "stone" | "earth" | "gate" {
    const { solid, earth, rock, crust, x, y } = this,
      from: number[] = [];
    for (let i = 0; i < this.n; i++)
      if (
        this.kind[i] === WATER &&
        ![...this.level.fish, ...(this.level.empty ?? []), ...(this.level.ducks ?? [])].some((q) => this.isIn(q, i))
      )
        from.push(Math.round(y[i] / CELL) * GX + Math.round(x[i] / CELL));
    const dry = this.level.fish.filter((_, j) => this.got[j] < this.need[0]);
    if (!from.length || !dry.length) return "nothing";
    const reach = (open: (k: number) => boolean) => {
      const seen = new Uint8Array(GX * GY),
        next = from.filter((k) => open(k));
      for (const k of next) seen[k] = 1;
      for (let k = next.pop(); k !== undefined; k = next.pop())
        for (const n of [k % GX ? k - 1 : -1, k % GX < GX - 1 ? k + 1 : -1, k - GX, k + GX])
          if (n >= 0 && n < seen.length && !seen[n] && open(n)) {
            seen[n] = 1;
            next.push(n);
          }
      return dry.every((f) => seen[Math.round((f.y - 10) / CELL) * GX + Math.round(f.x / CELL)]);
    };
    if (reach((k) => solid[k] <= TIGHT || !!this.washed[k])) return "nothing";
    /* a door that is shut stands there like rock, but it is no stone */
    const doors = (this.level.ducks ?? []).filter((_, i) => this.open[i] < 0).map((d) => d.door),
      door = (k: number) => doors.some((s) => inside(s, (k % GX) * CELL, Math.floor(k / GX) * CELL) > -CELL);
    if (doors.length && reach((k) => solid[k] <= TIGHT || !!this.washed[k] || door(k))) return "door";
    /* a full sponge is as good as rock. Is it all that is in the way, whatever one digs? */
    const ponds = this.ponds(from),
      /* what has dripped past a sponge or is left in a tunnel saves nobody */
      big = ponds.filter((pond) => pond.at.length >= this.need[0]),
      /* can enough water still get to every dry fish, however one digs? It climbs as high as it stands, and no higher */
      runs = (open: (k: number) => boolean) =>
        dry.every((f) => {
          const top = this.climb(f.x, f.y - 10, open);
          return (
            ponds.reduce((n, { at, row }) => n + (at.some((k) => top[k] >= row) ? at.length : 0), 0) >= this.need[0]
          );
        }),
      fat = (this.level.sponges ?? []).filter((_, i) => this.full[i] >= 0),
      /* a finger doesn't get to the rim of the earth */
      free = (k: number) =>
        Math.max(rock[k], crust[k]) <= TIGHT &&
        (earth[k] <= TIGHT || Math.abs((k % GX) * CELL - W / 2) <= W / 2 - 10 + TIGHT),
      wet = (k: number) => fat.some((s) => inside(s, (k % GX) * CELL, Math.floor(k / GX) * CELL) > -CELL);
    if (fat.length) {
      const dig = (k: number) => free(k) || door(k);
      if (!reach(dig) && reach((k) => dig(k) || wet(k))) return "sponge";
      /* there is earth, too, but behind it a door that nobody gets around */
      if (runs(dig) && !runs(free)) return "gate";
      /* the way is dug, and only the sponge shuts it. Around it there is another one */
      if (reach((k) => solid[k] <= TIGHT || !!this.washed[k] || wet(k))) return "around";
    }
    /* open but for the stone, or shut by it for good */
    if (
      reach((k) => Math.max(earth[k], rock[k]) <= TIGHT || door(k)) ||
      !reach((k) => Math.max(rock[k], crust[k]) <= TIGHT || door(k))
    )
      return "stone";
    /* the same door, in a level without sponges or as long as they are dry */
    if (doors.length && !runs(free) && runs((k) => free(k) || door(k))) return "gate";
    /* whoever digs on takes the nearest way, and that may lead to the other side of a full sponge. Where a bowl lies behind it in which water
       would be lost, the sponge is full on purpose, and nobody wants to go there */
    const shut = fat.filter((q) => !this.guards(q)),
      past = (k: number) => shut.some((s) => inside(s, (k % GX) * CELL, Math.floor(k / GX) * CELL) > -CELL);
    if (shut.length && big.length) {
      const least = (open: (k: number) => boolean) => {
          const seen = new Uint8Array(GX * GY);
          let edge = big.flatMap((pond) => pond.at),
            dug = 0;
          /* ring by ring: first all that is open already, then one more bit of earth */
          for (; edge.length; dug++) {
            const beyond: number[] = [];
            for (let k = edge.pop(); k !== undefined; k = edge.pop()) {
              if (seen[k]) continue;
              seen[k] = 1;
              for (const n of [k % GX ? k - 1 : -1, k % GX < GX - 1 ? k + 1 : -1, k - GX, k + GX])
                if (n >= 0 && n < seen.length && !seen[n] && open(n)) (earth[n] <= TIGHT ? edge : beyond).push(n);
            }
            if (dry.every((f) => seen[Math.round((f.y - 10) / CELL) * GX + Math.round(f.x / CELL)])) return dug;
            edge = beyond;
          }
          return Infinity;
        },
        way = (k: number) => free(k) || door(k);
      if (least((k) => way(k) || past(k)) < least(way) && runs(way)) return "around";
    }
    return "earth";
  }
  /** Is it time to say something? The water stands still, or it only drips past a bowl that is full. */
  stands() {
    return (
      this.begun &&
      !this.outcome &&
      (this.quiet > 7 || (this.slow > 4 && this.brim() >= 0 && this.between() === "nothing"))
    );
  }
  /** What to say when the water stands still and nobody has won. */
  advice() {
    const why = this.between(),
      { stuck, lava, ducks = [] } = this.level;
    /* a door that is needed and shut: first of all, can anything still open it? */
    const shut = ducks.flatMap((_, i) => (this.open[i] < 0 ? [i] : [])),
      left = shut.filter((i) => this.enough(i)),
      dry = left.find((i) => this.cut(i)) ?? -1,
      /* a sentence for each duck: in other languages the colour changes more than one word */
      which = (i: number) => (ducks.length > 1 ? COLOURS[i] : "one");
    if (shut.length && (why === "door" || why === "gate" || this.loose() < this.need[0] * this.level.fish.length)) {
      if (!left.length)
        return {
          one: t("Too little is left to lift the duck, and the door stays shut. Start over."),
          yellow: t("Too little is left to lift the yellow duck, and the door stays shut. Start over."),
          violet: t("Too little is left to lift the violet duck, and the door stays shut. Start over."),
        }[which(shut[0])]!;
      if (dry >= 0)
        return {
          one: t("The sponge is full, and too little can still get to the duck. Start over."),
          yellow: t("The sponge is full, and too little can still get to the yellow duck. Start over."),
          violet: t("The sponge is full, and too little can still get to the violet duck. Start over."),
        }[which(dry)]!;
      if (why === "door")
        return {
          one: t("The duck doesn't float high enough yet, so its door is shut."),
          yellow: t("The yellow duck doesn't float high enough yet, so its door is shut."),
          violet: t("The violet duck doesn't float high enough yet, so its door is shut."),
        }[which(left[0])]!;
    }
    /* the bowl behind an open door is where the water is */
    const full = this.brim();
    if (full >= 0 && why === "nothing")
      return {
        one: t("The duck's bowl is full to the top. Dig on from there."),
        yellow: t("The yellow duck's bowl is full to the top. Dig on from there."),
        violet: t("The violet duck's bowl is full to the top. Dig on from there."),
      }[which(full)]!;
    if (why === "sponge") return t("A full sponge has shut the way for good. Start over.");
    if (why === "around") return t("The sponge is full, and nothing gets past it any more. Dig another way.");
    if (why === "earth" || why === "gate") return t("There is still earth between the water and the fish. Dig on.");
    /* with lava, a level's own words are about stone, and without it about how water climbs */
    return (why === "stone") === !!lava && stuck
      ? t(stuck)
      : t("There is still water up there. Dig on, or start over.");
  }

  step() {
    this.t += DT;
    const { x, y, vx, vy, px, py, kind, rho, near } = this;
    const cols = Math.ceil(W / REACH + 1);
    for (let i = 0; i < this.n; i++) {
      vy[i] += FALL;
      /* lava is thick */
      if (kind[i] === LAVA) {
        vx[i] *= 0.86;
        vy[i] *= 0.9;
      }
      const v = Math.hypot(vx[i], vy[i]);
      if (v > FAST) {
        vx[i] *= FAST / v;
        vy[i] *= FAST / v;
      }
      px[i] = x[i];
      py[i] = y[i];
      x[i] += vx[i];
      y[i] += vy[i];
    }
    /* who is close to whom */
    this.head.fill(-1);
    const { head, next, pairs } = this;
    pairs.length = 0;
    for (let i = 0; i < this.n; i++) {
      const cx = clamp((x[i] / REACH) | 0, 0, cols - 1),
        cy = clamp((y[i] / REACH) | 0, 0, Math.ceil(H / REACH)),
        c = cy * cols + cx;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const ax = cx + dx,
            ay = cy + dy;
          if (ax < 0 || ay < 0 || ax >= cols) continue;
          for (let j = head[ay * cols + ax] ?? -1; j >= 0; j = next[j]) {
            const ex = x[j] - x[i],
              ey = y[j] - y[i];
            if (ex * ex + ey * ey < REACH * REACH) pairs.push(i, j);
          }
        }
      next[i] = head[c];
      head[c] = i;
      rho[i] = near[i] = 0;
    }
    /* drops that are too close push each other away: that is all water does, and it is enough to flow, splash and level out */
    const q = (a: number, b: number) => 1 - Math.hypot(x[b] - x[a], y[b] - y[a]) / REACH;
    for (let p = 0; p < pairs.length; p += 2) {
      const a = pairs[p],
        b = pairs[p + 1],
        w = q(a, b);
      rho[a] += w * w;
      rho[b] += w * w;
      near[a] += w * w * w;
      near[b] += w * w * w;
    }
    for (let p = 0; p < pairs.length; p += 2) {
      const a = pairs[p],
        b = pairs[p + 1],
        w = q(a, b);
      if (w <= 0) continue;
      let dx = x[b] - x[a],
        dy = y[b] - y[a];
      const r = Math.hypot(dx, dy) || 1;
      if (r === 1 && !dx && !dy) dx = a % 2 ? 1 : -1;
      const push = (PRESS * (rho[a] + rho[b] - 2 * CALM) * w + CLOSE * (near[a] + near[b]) * w * w) * 0.5;
      dx = clamp((dx / r) * push, -3, 3);
      dy = clamp((dy / r) * push, -3, 3);
      x[a] -= dx;
      y[a] -= dy;
      x[b] += dx;
      y[b] += dy;
      /* neighbours drag each other along, lava much more */
      const drag = kind[a] === LAVA && kind[b] === LAVA ? 0.09 : DRAG,
        ux = (vx[b] - vx[a]) * w * drag,
        uy = (vy[b] - vy[a]) * w * drag;
      x[a] += ux;
      y[a] += uy;
      x[b] -= ux;
      y[b] -= uy;
    }
    for (let i = 0; i < this.n; i++) this.bump(i);
    for (let i = 0; i < this.n; i++) {
      vx[i] = x[i] - px[i];
      vy[i] = y[i] - py[i];
    }
    this.meet();
    this.soak();
    this.melt();
    this.look();
  }
  /** Out of the walls again, and slower along them. */
  private bump(i: number) {
    const { x, y, px, py } = this;
    for (let go = 0; go < 2; go++) {
      const deep = at(this.solid, x[i], y[i]) + DROP;
      if (deep <= 0) break;
      let gx = at(this.solid, x[i] + 2, y[i]) - at(this.solid, x[i] - 2, y[i]),
        gy = at(this.solid, x[i], y[i] + 2) - at(this.solid, x[i], y[i] - 2);
      const l = Math.hypot(gx, gy);
      if (l < 0.01) {
        /* deep inside: back where it came from */
        x[i] = px[i];
        y[i] = py[i];
        break;
      }
      gx /= l;
      gy /= l;
      const out = Math.min(deep, 4);
      x[i] -= gx * out;
      y[i] -= gy * out;
      const rub = this.kind[i] === LAVA ? 0.25 : 0.015,
        mx = x[i] - px[i],
        my = y[i] - py[i],
        along = -mx * gy + my * gx;
      x[i] += gy * along * rub;
      y[i] -= gx * along * rub;
    }
    x[i] = clamp(x[i], DROP, W - DROP);
    y[i] = clamp(y[i], DROP, H - DROP);
    if (this.kind[i] === WATER) this.wash(x[i], y[i]);
  }
  /** A drop that stands as high as the strip itself has squeezed into it. */
  private wash(x: number, y: number) {
    const here = at(this.solid, x, y);
    if (here <= TIGHT) return;
    const k = Math.floor(y / CELL) * GX + Math.floor(x / CELL);
    let some = false;
    for (const n of [k, k + 1, k + GX, k + GX + 1])
      if (!this.washed[n] && this.solid[n] > TIGHT && this.solid[n] < here + 1) {
        this.washed[n] = 1;
        some = true;
      }
    if (!some) return;
    this.nodes(x, y, CELL, () => {});
    this.dug++;
  }
  /** Water and lava that touch become stone, one drop each. */
  private meet() {
    const { pairs, kind, x, y } = this,
      gone: number[] = [];
    for (let p = 0; p < pairs.length; p += 2) {
      const a = pairs[p],
        b = pairs[p + 1];
      if (kind[a] === kind[b] || gone.includes(a) || gone.includes(b)) continue;
      if (Math.hypot(x[a] - x[b], y[a] - y[b]) > 9.5) continue;
      gone.push(a, b);
      const mx = (x[a] + x[b]) / 2,
        my = (y[a] + y[b]) / 2;
      this.nodes(mx, my, 7 + DEEP, (k, d) => {
        this.crust[k] = Math.max(this.crust[k], 7 - d);
      });
      this.dug++;
      this.events.push({ what: "steam", x: mx, y: my });
    }
    for (const i of gone.sort((a, b) => b - a)) this.drop(i);
  }
  /** Where lava that melts its way down stands on earth, a place for every `wide` points across. None, if this lava stays where it is. */
  melting(wide: number): P[] {
    if (!this.level.heat) return [];
    /* the lowest drop, and how far the drops go to the left and to the right */
    const low = new Map<number, [number, number, number]>();
    for (let i = 0; i < this.n; i++) {
      if (this.kind[i] !== LAVA) continue;
      const x = this.x[i],
        c = Math.floor(x / wide),
        [y, l, r] = low.get(c) ?? [0, x, x];
      low.set(c, [Math.max(y, this.y[i]), Math.min(l, x), Math.max(r, x)]);
    }
    return [...low].flatMap(([c, [y, l, r]]): P[] => {
      const x = (c + 0.5) * wide,
        /* the wall of a bowl is thin */
        stone = [6, 11, 16].some((d) => at(this.rock, x, y + d) > 0 || at(this.crust, x, y + d) > 0);
      return l < x && x < r && !stone && at(this.earth, x, y + 16) > 0 ? [[x, y + 11]] : [];
    });
  }
  /** Lava eats its way down through earth, never through stone. */
  private melt() {
    const heat = (this.level.heat ?? 0) * DT;
    if (!heat || !this.begun) return;
    const now = Math.round(this.t / DT);
    let some = false;
    for (let i = 0; i < this.n; i++) {
      if (this.kind[i] !== LAVA) continue;
      this.nodes(this.x[i], this.y[i] + 5, 13, (k, d, below) => {
        if (d > 13 || below < -3 || this.stamp[k] === now) return;
        this.stamp[k] = now;
        if (this.earth[k] > -DEEP) {
          this.earth[k] = Math.max(-DEEP, this.earth[k] - heat);
          some = true;
        }
      });
    }
    if (some) this.dug++;
  }
  private isIn(q: Fish, i: number) {
    return Math.abs(this.x[i] - q.x) < q.w / 2 + 1 && this.y[i] > q.y - 2 && this.y[i] < q.y + q.h + 2;
  }
  /** How the fish are doing. */
  private look() {
    const { fish } = this.level,
      got = fish.map(() => 0);
    let free = 0;
    for (let i = 0; i < this.n; i++) {
      const f = fish.findIndex((q) => this.isIn(q, i));
      if (this.kind[i] === LAVA) {
        if (f >= 0 && !this.outcome) this.outcome = { won: false, stars: 0, cause: "lava", fish: f };
        continue;
      }
      if (f >= 0) got[f]++;
      /* water that lies below every fish that still needs some will not come back up */
      else if (this.level.empty?.some((q) => this.isIn(q, i)) || this.level.ducks?.some((q) => this.isIn(q, i)))
        continue;
      else if (
        fish.some((q, j) => this.got[j] < this.need[2] && this.y[i] < q.y + 6) ||
        Math.hypot(this.vx[i], this.vy[i]) > 1.2
      )
        free++;
    }
    const sum = got.reduce((a, b) => a + b, 0);
    if (sum > this.most) {
      this.most = sum;
      this.quiet = 0;
      if (!this.outcome) this.events.push({ what: "splash", x: 0, y: 0, n: got.findIndex((v, j) => v > this.got[j]) });
    } else this.quiet += DT;
    /* a few drops a second are no stream */
    if (this.t - this.since >= 1) {
      this.slow = sum - this.had < this.need[0] * fish.length * 0.08 ? this.slow + this.t - this.since : 0;
      this.had = sum;
      this.since = this.t;
    }
    const before = this.stars;
    this.got = got;
    this.level.ducks?.forEach((d, i) => {
      let held = 0;
      for (let k = 0; k < this.n; k++) if (this.isIn(d, k)) held++;
      this.held[i] = held;
      if (this.open[i] >= 0) return;
      if (held > this.high[i]) {
        this.high[i] = held;
        this.quiet = 0;
      }
      if (held >= this.lift[i]) this.unlock(i);
    });
    if (this.outcome) return;
    if (this.stars > before) this.events.push({ what: "star", x: 0, y: 0, n: this.stars });
    const stars = this.stars;
    if (stars === 3 || (stars > 0 && (this.quiet > 3 || (free === 0 && this.quiet > 0.8))))
      this.outcome = { won: true, stars, fish: 0 };
    /* not enough left for everybody */
    const short = fish.reduce((a, _, j) => a + Math.max(0, this.need[0] - got[j]), 0);
    this.dry = short > free ? this.dry + DT : 0;
    if (this.dry > 1.5)
      this.outcome = { won: false, stars: 0, cause: "dry", fish: got.findIndex((v) => v < this.need[0]) };
  }
  /** What the driest fish has earned. */
  get stars() {
    const least = Math.min(...this.got);
    return this.need.filter((n) => least >= n).length;
  }
}
/* how hard drops push when it gets crowded, how many neighbours are normal, and what keeps two from sitting on one spot */
const PRESS = 0.1,
  CALM = 1.2,
  CLOSE = 1.5,
  DRAG = 0.06;
