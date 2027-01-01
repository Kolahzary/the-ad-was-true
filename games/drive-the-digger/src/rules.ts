// The mine and the digger, in steps of a sixtieth of a second. No pictures in here, so that a simulated driver can use it too.
export const W = 36;
/** What a cell is. */
export const AIR = 0,
  SOIL = 1,
  CLAY = 2,
  ROCK = 3,
  STONE = 4,
  COPPER = 5,
  GOLD = 6,
  GEM = 7,
  GRAVEL = 8,
  WATER = 9,
  FILL = 10,
  DOOR = 11,
  FIND = 12,
  /** A lantern somebody has left: it fills the lamp, once. */
  LIGHT = 13,
  /** A powder barrel: touched, it burns for a moment, and then there is a hole, also in grey stone. */
  BARREL = 14;
/** Which motor it takes, how long one cell lasts, what one load of it is worth. */
export const KIND: { hard: number; hp: number; worth: number }[] = [
  { hard: 0, hp: 0, worth: 0 },
  { hard: 1, hp: 1, worth: 1 },
  { hard: 2, hp: 1.6, worth: 2 },
  { hard: 3, hp: 2.4, worth: 3 },
  { hard: 99, hp: 0, worth: 0 },
  { hard: 1, hp: 1.4, worth: 6 },
  { hard: 1, hp: 1.8, worth: 14 },
  { hard: 1, hp: 2.2, worth: 45 },
  { hard: 1, hp: 0.5, worth: 0 },
  { hard: 99, hp: 0, worth: 0 },
  { hard: 0, hp: 0, worth: 0 },
  { hard: 0, hp: 0, worth: 0 },
  { hard: 1, hp: 3, worth: 0 },
  { hard: 1, hp: 0.5, worth: 0 },
  { hard: 0, hp: 0, worth: 0 },
];
/** Seconds from the first touch to the bang, and how far it reaches, in cells. */
export const FUSE = 3,
  BLAST = 6.5;
/** The edge of the mine, where nothing is to be seen that could break. */
const EDGE = 98;
/** The things to buy, level 0 to 3. */
export const BLADE = [5, 7, 9, 11],
  BED = [80, 150, 260, 420],
  MOTOR = [1, 2, 3, 4];
/** Cells in a second on free ground, and what the motor can break in a second. */
const SPEED = [11, 13, 15, 17],
  POWER = [2.6, 5.5, 10, 16];
export type Part = "blade" | "bed" | "motor";
export const PARTS: Part[] = ["blade", "bed", "motor"];
export interface Mine {
  id: string;
  name: string;
  h: number;
  /** Seconds that the lamp burns on one trip. */
  lamp: number;
  cells: Uint8Array;
  /** What the three steps of every part cost. */
  price: Record<Part, number[]>;
  /** Seconds under the ground for the star. */
  par: number;
  /** Slides along grey stone at any angle. In the first twelve mines the digger gets caught on it when it is pushed there. */
  smooth?: boolean;
}
export interface State {
  cells: Uint8Array;
  /** What is left of a cell that is being broken. */
  hurt: Float32Array;
  x: number;
  y: number;
  /** Where it looks, in radians, 0 is to the right. */
  a: number;
  v: number;
  /** How much of what is on the bed, by kind. */
  load: number[];
  have: Record<Part, number>;
  money: number;
  lamp: number;
  /** Seconds under the ground, all trips together. */
  time: number;
  trips: number;
  /** The find: 0 still in the ground, 1 on the bed, 2 at home. */
  find: number;
  mode: "home" | "down" | "dark" | "done";
  /** Counts the dark until the winch has pulled the digger up. */
  wait: number;
  steps: number;
  /** The barrels that burn: where, and how long still. */
  fuses: { i: number; t: number }[];
}
/** The first rows are the yard: no ground, the lamp doesn't burn, the crusher takes everything. */
export const YARD = 12;
export const HOME: [number, number] = [W / 2, 6.5];
export const BODY = 2.1;
export const begin = (m: Mine): State => ({
  cells: m.cells.slice(),
  hurt: new Float32Array(m.cells.length),
  x: HOME[0],
  y: HOME[1],
  a: Math.PI / 2,
  v: 0,
  load: KIND.map(() => 0),
  have: { blade: 0, bed: 0, motor: 0 },
  money: 0,
  lamp: m.lamp,
  time: 0,
  trips: 0,
  find: 0,
  mode: "home",
  wait: 0,
  steps: 0,
  fuses: [],
});
export const loaded = (s: State) => s.load.reduce((a, b) => a + b, 0);
export const worth = (s: State) => s.load.reduce((a, n, k) => a + n * KIND[k].worth, 0);
export const priceOf = (m: Mine, s: State, p: Part) => m.price[p][s.have[p]] ?? Infinity;
export const buy = (m: Mine, s: State, p: Part) => {
  const c = priceOf(m, s, p);
  if (s.mode !== "home" || s.money < c) return false;
  s.money -= c;
  s.have[p]++;
  return true;
};
export type Event =
  | { kind: "break"; x: number; y: number; what: number }
  | { kind: "sell"; what: number }
  | { kind: "fill"; x: number; y: number }
  | { kind: "hard"; what: number }
  /** find: it was on the bed, and lies on the ground now. */
  | { kind: "dark"; find: boolean }
  | { kind: "home" }
  | { kind: "find" }
  /** A lantern, and how full the lamp was before, 0 to 1. */
  | { kind: "light"; had: number }
  | { kind: "done" }
  /** A barrel begins to burn, and then it goes off. caught: the digger was too near. */
  | { kind: "fuse"; x: number; y: number }
  | { kind: "bang"; x: number; y: number; caught: boolean; find: boolean; lost: number }
  | { kind: "slide"; x: number; y: number };
/** The cheapest thing on the bed. */
const cheapest = (s: State) => {
  let k = -1;
  for (let i = 1; i < KIND.length; i++) if (s.load[i] && (k < 0 || KIND[i].worth < KIND[k].worth)) k = i;
  return k;
};
const take = (m: Mine, s: State, what: number) => {
  if (what === LIGHT) {
    s.lamp = m.lamp;
    return;
  }
  if (what === FIND) {
    s.find = 1;
    return;
  }
  s.load[what]++;
  if (loaded(s) > BED[s.have.bed]) s.load[cheapest(s)]--;
};
/** The cells that the digger touches when it stands at x, y: the body, and the blade in front of it. */
const touch = (s: State, x: number, y: number, h: number, f: (i: number) => void) => {
  const half = BLADE[s.have.blade] / 2,
    c = Math.cos(s.a),
    q = Math.sin(s.a),
    far = half + 3.2;
  for (let cy = Math.max(0, Math.floor(y - far)); cy <= Math.min(h - 1, y + far); cy++)
    for (let cx = Math.max(0, Math.floor(x - far)); cx <= Math.min(W - 1, x + far); cx++) {
      const dx = cx + 0.5 - x,
        dy = cy + 0.5 - y,
        along = dx * c + dy * q,
        side = Math.abs(dy * c - dx * q),
        blade = along > 0.6 && along < 3 && side < half;
      if (blade || dx * dx + dy * dy < BODY * BODY) f(cy * W + cx);
    }
};
/** One step. dx and dy say where to, up to a length of 1. */
export const step = (m: Mine, s: State, dx: number, dy: number, out?: Event[]) => {
  const dt = 1 / 60;
  s.steps++;
  if (s.mode === "done") return;
  if (s.fuses.length) burn(m, s, dt, out);
  if (s.mode === "dark") {
    s.wait -= dt;
    if (s.wait <= 0) {
      s.mode = "home";
      [s.x, s.y] = HOME;
      s.a = Math.PI / 2;
      s.v = 0;
      s.lamp = m.lamp;
      out?.push({ kind: "home" });
    }
    return;
  }
  const push = Math.min(1, Math.hypot(dx, dy)),
    motor = s.have.motor;
  if (push > 0.05) {
    const to = Math.atan2(dy, dx);
    let d = to - s.a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    s.a += Math.max(-9 * dt, Math.min(9 * dt, d));
    /* it turns on the spot when it has to go back */
    s.v += (SPEED[motor] * push * Math.max(0, Math.cos(d)) - s.v) * Math.min(1, dt * 9);
  } else s.v *= 1 - dt * 12;
  move(m, s, s.v * dt, dt, out);
  slide(m, s, out);
  if (s.y < YARD - 1) {
    if (s.mode === "down") {
      s.mode = "home";
      out?.push({ kind: "home" });
    }
    s.lamp = m.lamp;
    if (s.find === 1) {
      s.find = 2;
      out?.push({ kind: "find" });
    }
    /* the crusher eats the load, the best things last */
    if (Math.hypot(s.x - HOME[0], s.y - HOME[1]) < 9)
      for (let n = 0; n < 4; n++) {
        const k = cheapest(s);
        if (k < 0) break;
        s.load[k]--;
        s.money += KIND[k].worth;
        out?.push({ kind: "sell", what: k });
      }
  } else {
    if (s.mode === "home") {
      s.mode = "down";
      s.trips++;
    }
    s.time += dt;
    s.lamp -= dt;
    if (s.lamp <= 0) {
      s.lamp = 0;
      out?.push({ kind: "dark", find: lose(s) });
    }
  }
};
/** The winch pulls it up, without the load. True if the find was on the bed: it lies on the ground again, where that was. */
const lose = (s: State) => {
  s.mode = "dark";
  s.wait = 2.2;
  s.load.fill(0);
  const find = s.find === 1;
  if (find) {
    s.find = 0;
    const i = Math.floor(s.y) * W + Math.floor(s.x);
    s.cells[i] = FIND;
    s.hurt[i] = 0;
  }
  return find;
};
/** What a bang does to this cell: water, lanterns, finds and the floor with the door stay. */
export const breaks = (m: Mine, k: number, i: number) =>
  k !== AIR &&
  k !== FILL &&
  k !== WATER &&
  k !== LIGHT &&
  k !== FIND &&
  k !== DOOR &&
  i >= YARD * W &&
  i < (m.h - 3) * W;
/** Every cell that a barrel reaches. */
export const around = (m: Mine, i: number, f: (j: number) => void, far = BLAST) => {
  const x = i % W,
    y = Math.floor(i / W),
    r = Math.floor(far);
  for (let b = Math.max(0, y - r); b <= Math.min(m.h - 1, y + r); b++)
    for (let a = Math.max(0, x - r); a <= Math.min(W - 1, x + r); a++)
      if ((a - x) ** 2 + (b - y) ** 2 <= far * far) f(b * W + a);
};
const burn = (m: Mine, s: State, dt: number, out?: Event[]) => {
  for (const q of s.fuses) q.t -= dt;
  const now = s.fuses.filter((q) => q.t <= 0);
  s.fuses = s.fuses.filter((q) => q.t > 0);
  for (const { i } of now) {
    let lost = 0;
    s.cells[i] = AIR;
    around(m, i, (j) => {
      const k = s.cells[j];
      if (!breaks(m, k, j)) return;
      /* one sets off the next */
      if (k === BARREL) {
        const q = s.fuses.find((q) => q.i === j);
        if (q) q.t = Math.min(q.t, 0.35);
        else s.fuses.push({ i: j, t: 0.35 });
        return;
      }
      if (KIND[k].worth > 5) lost += KIND[k].worth;
      s.cells[j] = AIR;
      s.hurt[j] = 0;
    });
    const x = i % W,
      y = Math.floor(i / W),
      caught = s.mode === "down" && Math.hypot(s.x - x - 0.5, s.y - y - 0.5) < BLAST + 1;
    out?.push({ kind: "bang", x, y, caught, find: caught && lose(s), lost });
  }
};
const move = (m: Mine, s: State, far: number, dt: number, out?: Event[]) => {
  if (far < 0.0005) return;
  const mx = Math.cos(s.a) * far,
    my = Math.sin(s.a) * far;
  /* water: what is on the bed makes a way */
  const soft: number[] = [];
  let wall = 0,
    /* away from what is in the way */
    nx = 0,
    ny = 0;
  const look = (x: number, y: number) => {
    soft.length = 0;
    wall = nx = ny = 0;
    if (x < BODY || x > W - BODY || y < BODY || y > m.h - BODY) {
      wall = EDGE;
      nx = x < BODY ? 1 : x > W - BODY ? -1 : 0;
      ny = y < BODY ? 1 : y > m.h - BODY ? -1 : 0;
    }
    touch(s, x, y, m.h, (i) => {
      const k = s.cells[i];
      if (k === AIR || k === FILL) return;
      if (k === BARREL) {
        if (s.fuses.some((q) => q.i === i)) return;
        s.fuses.push({ i, t: FUSE });
        out?.push({ kind: "fuse", x: i % W, y: Math.floor(i / W) });
        return;
      }
      if (k === DOOR) {
        s.mode = "done";
        return;
      }
      if (k === WATER) {
        const c = cheapest(s);
        if (c > 0 && KIND[c].worth < 6) {
          s.load[c]--;
          s.cells[i] = FILL;
          out?.push({ kind: "fill", x: i % W, y: Math.floor(i / W) });
        } else {
          /* a little room at the sides, so that one gets back over a narrow way */
          const ex = (i % W) + 0.5 - x,
            ey = Math.floor(i / W) + 0.5 - y;
          if (ex * ex + ey * ey < 2) wall = WATER;
        }
        return;
      }
      if (KIND[k].hard > MOTOR[s.have.motor]) {
        /* the blade scrapes along it, only the body is stopped */
        const ex = (i % W) + 0.5 - x,
          ey = Math.floor(i / W) + 0.5 - y;
        if (ex * ex + ey * ey < BODY * BODY) {
          wall = k;
          nx -= ex;
          ny -= ey;
        }
        return;
      }
      soft.push(i);
    });
  };
  const free = (x: number, y: number) => {
    look(x, y);
    if ((s.mode as string) === "done") return false;
    if (wall) return false;
    if (!soft.length) return true;
    const p = (POWER[s.have.motor] * dt) / soft.length;
    let left = 0;
    for (const i of soft) {
      const k = s.cells[i];
      s.hurt[i] += p;
      if (s.hurt[i] < KIND[k].hp / 10) {
        left++;
        continue;
      }
      s.cells[i] = AIR;
      s.hurt[i] = 0;
      if (k === LIGHT) out?.push({ kind: "light", had: s.lamp / m.lamp });
      take(m, s, k);
      out?.push({ kind: "break", x: i % W, y: Math.floor(i / W), what: k });
      if (k === FIND) out?.push({ kind: "find" });
    }
    return !left;
  };
  if (free(s.x + mx, s.y + my)) {
    s.x += mx;
    s.y += my;
  } else if (wall) {
    const w = wall,
      n = Math.hypot(nx, ny),
      into = n ? (mx * nx + my * ny) / n : 0;
    let tx = 0,
      ty = 0;
    if (m.smooth && into < 0) {
      tx = mx + ((0.04 - into) * nx) / n;
      ty = my + ((0.04 - into) * ny) / n;
    }
    /* along the wall */
    if ((tx || ty) && Math.hypot(mx, my) + into > 0.01 && free(s.x + tx, s.y + ty)) {
      s.x += tx;
      s.y += ty;
    } else if (Math.abs(mx) > 0.01 && free(s.x + mx, s.y)) s.x += mx;
    else if (Math.abs(my) > 0.01 && free(s.x, s.y + my)) s.y += my;
    else s.v *= 0.5;
    if (w === CLAY || w === ROCK || w === STONE || w === WATER) out?.push({ kind: "hard", what: w });
  }
  if ((s.mode as string) === "done") out?.push({ kind: "done" });
};
/** Loose gravel slides down, one cell at a time, where nothing holds it. */
const slide = (m: Mine, s: State, out?: Event[]) => {
  if (s.steps % 5) return;
  const turn = (s.steps / 5) % 2 ? 1 : -1;
  for (let y = m.h - 2; y >= YARD; y--)
    for (let n = 0; n < W; n++) {
      const x = turn > 0 ? n : W - 1 - n,
        i = y * W + x;
      if (s.cells[i] !== GRAVEL) continue;
      let to = i + W;
      if (s.cells[to] !== AIR) {
        const q = x + turn;
        if (q < 0 || q >= W || s.cells[i + turn] !== AIR || s.cells[to + turn] !== AIR) continue;
        to += turn;
      }
      const tx = (to % W) + 0.5 - s.x,
        ty = Math.floor(to / W) + 0.5 - s.y;
      if (tx * tx + ty * ty < 7) continue;
      s.cells[to] = GRAVEL;
      s.cells[i] = AIR;
      s.hurt[i] = 0;
      out?.push({ kind: "slide", x, y });
    }
};
