// The picture of the night at the bend: takes the rules' numbers and lays out cards and lights. Knows nothing of buttons.
import {
  DT,
  ROADS,
  brook as brookOf,
  cost,
  edge as edgeOf,
  left,
  offers,
  on as onSign,
  place,
  shunned,
  type Event,
  type Game,
  type Kind,
  type Road,
  type Spot,
  type Where,
} from "./rules.ts";
import { figures } from "../../../shared/texts.ts";
import * as snd from "../../mind-the-gap/src/sound.ts";
import {
  T,
  TAU,
  add,
  cam,
  cards,
  flat,
  lamp,
  land,
  light,
  load,
  look as lookAt,
  night,
  quality,
  ren,
  rr,
  scene,
  soft,
  type Card,
  type RGB,
} from "./stage.ts";
export const TOP = 0.5;
type Draw = ReturnType<typeof cards>;
let horde: Draw,
  folk: Draw,
  hero: Draw,
  cat: Draw,
  chest: Draw,
  wall: Draw,
  ring: Draw,
  house: Draw,
  things: Draw,
  gold: Draw,
  flying: Draw,
  lying: Draw,
  icons: HTMLImageElement[] = [],
  time = 0,
  shake = 0,
  still = false;
export const calm = (v: boolean) => (still = v);
const ease = (q: number) => {
  const e = Math.max(0, Math.min(1, q));
  return e * e * (3 - 2 * e);
};
/** Where we are tonight. */
let road: Road = ROADS.bridge,
  CHEST: Spot = road.chest,
  DOOR: Spot = road.door,
  VILLAGE: House[] = [],
  LAMPS: Spot[] = [],
  WELL: Spot = [0, 0],
  where: Where = "bridge";
const edge = (x: number, z: number) => edgeOf(road, x, z),
  brook = (x: number, z: number) => (road.brook.length ? brookOf(road, x, z) : 9);
/** The meadow lies higher than the road, the brook lower. */
export const high = (x: number, z: number) => {
  const d = edge(x, z);
  return d < 0.05 ? 0.02 : TOP * ease(d / 0.45) - 0.75 * ease(-brook(x, z) / 0.35 + 0.1);
};
/** The same for hundreds of coins: remembered every tenth of a metre, for as long as this night lasts. */
const floor = new Map<number, number>(),
  level = (x: number, z: number) => {
    const k = Math.round(x * 10) * 1000 + Math.round(z * 10);
    let h = floor.get(k);
    if (h === undefined) floor.set(k, (h = high(x, z)));
    return h;
  };
const dir = (a: number) => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
/** The village: what stands where. The first four get their light back, one after every night. */
interface House {
  k: number;
  at: Spot;
  s: number;
}
const TOWN: Record<Where, { houses: House[]; lamps: Spot[]; well: Spot }> = {
  bridge: {
    houses: [
      { k: 0, at: [0.9, -12.0], s: 5.2 },
      { k: 1, at: [6.9, -13.0], s: 5.6 },
      { k: 2, at: [3.9, -14.4], s: 6.4 },
      { k: 3, at: [0.2, -16.6], s: 5.2 },
      { k: 0, at: [7.4, -17.4], s: 5.2 },
    ],
    lamps: [
      [2.3, -7.2],
      [7.0, -8.0],
    ],
    well: [6.9, -10.2],
  },
  snail: {
    houses: [
      { k: 0, at: [-1.75, -13.6], s: 4.6 },
      { k: 2, at: [1.5, -15.2], s: 6.2 },
      { k: 3, at: [5.0, -15.0], s: 5.2 },
      { k: 1, at: [-0.9, -18.6], s: 5.4 },
      { k: 0, at: [4.3, -19.6], s: 5.2 },
    ],
    lamps: [
      [-2.9, -4.9],
      [2.95, -3.2],
    ],
    well: [-2.1, -10.6],
  },
  fork: {
    houses: [
      { k: 0, at: [-1.9, -12.6], s: 4.6 },
      { k: 2, at: [1.9, -13.6], s: 6.0 },
      { k: 1, at: [-1.2, -16.4], s: 4.9 },
      { k: 3, at: [1.5, -18.6], s: 4.6 },
    ],
    lamps: [
      [-1.5, -8.6],
      [1.5, -8.6],
    ],
    well: [3.0, -11.2],
  },
};

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  g: number;
  life: number;
  s: number;
  grow: number;
  c: RGB;
  al: number;
  k: number;
  line: boolean;
}
interface Body {
  x: number;
  y: number;
  z: number;
  c: number;
  who: number;
  t: number;
  vx: number;
  vz: number;
  vy: number;
  turn: number;
  id: number;
}
interface Fly {
  x: number;
  y: number;
  z: number;
  to: () => [number, number, number];
  t: number;
  all: number;
  c: number;
  up: number;
  sack?: number;
  then?: () => void;
}
interface Trail {
  a: [number, number, number];
  b: [number, number, number];
  t: number;
  fly: number;
  stay: number;
  wide: number;
}
/** Neighbours on their way from the door to their place. */
interface Walker {
  q: number;
  i: number;
  t: number;
  all: number;
  kind: Kind;
}
let casts: { a: [number, number, number]; b: [number, number, number]; t: number; r: number }[] = [],
  rings: { x: number; z: number; t: number }[] = [],
  beats = 0;
let bits: Bit[] = [],
  bodies: Body[] = [],
  flies: Fly[] = [],
  trails: Trail[] = [],
  walkers: Walker[] = [],
  fires: { x: number; z: number; r: number; t: number; n: number }[] = [],
  stones: { a: [number, number, number]; b: [number, number, number]; t: number }[] = [],
  muzzle: { x: number; y: number; z: number; t: number; dx: number; dz: number }[] = [];
let nets: { x: number; z: number; r: number; t: number }[] = [],
  /** Seconds since they have laid the ladder; before that under 0. */ bridge = -1;
let walk = 0,
  kick = 9,
  built: number[] = [],
  look: number[] = [],
  fired: number[][] = [],
  pads: ReturnType<typeof makePad>[] = [],
  focus: { x: number; z: number } | null = null,
  dim = 1,
  dip = 0;
/** How big he is, how high his crossbow is and how far in front of him it ends. */
const MAN = 1.42,
  GUNUP = 1.36 * MAN,
  GUNFAR = 0.9 * MAN;
const bit = (o: Partial<Bit> & { x: number; z: number; life: number; s: number; c: RGB }) => {
  if (bits.length < 560) bits.push({ y: 0, vx: 0, vy: 0, vz: 0, t: 0, g: 0, grow: 0, al: 1, k: 0, line: false, ...o });
};

/* ---------- prices on the ground ---------- */
/** Drawn like a stamp: a crossbow, a catapult. */
const symbol = (g: CanvasRenderingContext2D, kind: Kind, x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = "#fff";
  g.fillStyle = "#fff";
  g.lineWidth = 9;
  if (kind === "bow") {
    g.beginPath();
    g.moveTo(-38, 8);
    g.quadraticCurveTo(0, -46, 38, 8);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-38, 8);
    g.lineTo(0, 24);
    g.lineTo(38, 8);
    g.stroke();
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(0, 42);
    g.lineTo(0, -34);
    g.stroke();
    g.beginPath();
    g.moveTo(-13, -30);
    g.lineTo(0, -50);
    g.lineTo(13, -30);
    g.closePath();
    g.fill();
  } else if (kind === "net") {
    g.lineWidth = 5;
    g.save();
    g.beginPath();
    g.ellipse(0, 0, 44, 40, 0, 0, 7);
    g.clip();
    for (let i = -3; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * 19 - 50, -50);
      g.lineTo(i * 19 + 50, 50);
      g.moveTo(i * 19 + 50, -50);
      g.lineTo(i * 19 - 50, 50);
      g.stroke();
    }
    g.restore();
    g.lineWidth = 8;
    g.beginPath();
    g.ellipse(0, 0, 44, 40, 0, 0, 7);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(Math.cos(i * 0.785) * 44, Math.sin(i * 0.785) * 40, 7, 0, 7);
      g.fill();
    }
  } else if (kind === "drum") {
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(0, -6, 38, 17, 0, 0, 7);
    g.stroke();
    g.beginPath();
    g.moveTo(-38, -6);
    g.lineTo(-34, 32);
    g.quadraticCurveTo(0, 54, 34, 32);
    g.lineTo(38, -6);
    g.stroke();
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-36, 10);
    g.lineTo(-16, 40);
    g.lineTo(0, 12);
    g.lineTo(16, 40);
    g.lineTo(36, 10);
    g.stroke();
    g.lineWidth = 8;
    for (const i of [-1, 1]) {
      g.beginPath();
      g.moveTo(i * 8, -12);
      g.lineTo(i * 36, -46);
      g.stroke();
      g.beginPath();
      g.arc(i * 8, -12, 7, 0, 7);
      g.fill();
    }
  } else {
    g.beginPath();
    g.moveTo(-38, 30);
    g.lineTo(36, 30);
    g.moveTo(-12, 28);
    g.lineTo(4, -4);
    g.lineTo(20, 28);
    g.moveTo(-28, 22);
    g.lineTo(26, -28);
    g.stroke();
    g.beginPath();
    g.arc(32, -36, 15, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(-22, 36, 11, 0, 7);
    g.arc(22, 36, 11, 0, 7);
    g.fill();
  }
  g.restore();
};
const makePad = () => {
  const c = Object.assign(document.createElement("canvas"), { width: 340, height: 200 }),
    g = c.getContext("2d")!,
    t = new T.CanvasTexture(c);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = 4;
  const m = add(
    new T.PlaneGeometry(2.05, 1.206).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: t, ...flat }),
    6,
  );
  let was = "";
  return {
    m,
    paint: (kind: Kind, text: number, all: number, here: boolean, can: boolean, more: boolean) => {
      const now = [kind, text, here, can, more].join();
      if (now === was) return;
      was = now;
      g.clearRect(0, 0, 340, 200);
      g.save();
      g.beginPath();
      g.roundRect(9, 9, 322, 182, 34);
      g.clip();
      g.fillStyle = here ? "#7a3a08" : can ? "rgba(150,72,14,.94)" : "rgba(30,26,38,.74)";
      g.fillRect(0, 0, 340, 200);
      if (here || text < all) {
        g.fillStyle = "#f0961e";
        g.fillRect(0, 0, 340 * (1 - text / all), 200);
      }
      g.restore();
      g.beginPath();
      g.roundRect(9, 9, 322, 182, 34);
      g.strokeStyle = here ? "#fff" : can ? "#ffd873" : "rgba(255,255,255,.5)";
      g.lineWidth = here ? 14 : 8;
      g.setLineDash(can || here ? [] : [24, 15]);
      g.stroke();
      g.setLineDash([]);
      symbol(g, kind, more ? 58 : 72, 102, more ? 1.0 : 1.3);
      if (more) {
        g.fillStyle = "#ffd23e";
        g.beginPath();
        for (const [x, y] of [
          [122, 48],
          [150, 82],
          [133, 82],
          [133, 150],
          [111, 150],
          [111, 82],
          [94, 82],
        ])
          g.lineTo(x, y);
        g.fill();
      }
      const long = text > 99,
        price = figures(text),
        X = more || long ? 246 : 252;
      g.font = `${long ? 96 : 122}px 'Lilita One'`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = 14;
      g.lineJoin = "round";
      g.strokeStyle = "rgba(30,16,6,.65)";
      if (!more) g.drawImage(icons[0], 0, 0, 64, 64, long ? 128 : 134, 74, 54, 54);
      g.strokeText(price, X, 106);
      g.fillStyle = can || here ? "#fff" : "#e6e0f0";
      g.fillText(price, X, 106);
      t.needsUpdate = true;
    },
  };
};
export const init = () => {
  for (const k of ["bridge", "snail", "fork"] as Where[]) LANDS[k] = load(k);
  horde = cards(load("horde"), [8, 36], 2.15 * (224 / 252), 2.15, 0.82, 1300, 10, 1);
  folk = cards(load("folk"), [8, 18], 2.4 * (256 / 288), 2.4, 0.9, 40, 14);
  hero = cards(load("folk"), [8, 18], 2.4 * (256 / 288), 2.4, 0.9, 1, 15);
  cat = cards(load("cat"), [8, 3], 2.9, 2.9, 0.55, 6, 13);
  chest = cards(load("chest"), [5, 1], 3, 3, 0.62, 1, 11, 0, 2);
  wall = cards(load("wall"), [2, 1], 3.4, 3.4, 0.55, 6, 13.5, 0, 1);
  ring = cards(load("wall"), [2, 1], 3.4, 3.4, 0.55, 6, 5.8, 0, 1);
  house = cards(load("house"), [4, 4], 1, 1, 0, 8, 7, 0, 1);
  things = cards(load("bits"), [4, 1], 1, 1, 0.3, 120, 16, 0, 1);
  lying = cards(load("flat"), [2, 1], 1, 1, 0, 12, 12, 0);
  gold = cards(load("heap"), [8, 1], 0.95, 0.95, 0.1, 1100, 9, 0, 2);
  flying = cards(load("coin"), [8, 1], 1, 1, 0, 260, 23, 0, 2);
  icons = [new Image()];
  icons[0].src = "coin.webp";
};
/** All lands go to the graphics chip at once, so that no night begins with a stutter. */
export const warm = () => {
  for (const k in LANDS) ren.initTexture(LANDS[k]);
};
const LANDS: Record<string, any> = {};
export const start = (g: Game) => {
  where = g.l.where;
  road = g.r;
  CHEST = road.chest;
  DOOR = road.door;
  VILLAGE = TOWN[where].houses;
  LAMPS = TOWN[where].lamps;
  WELL = TOWN[where].well;
  land.material.uniforms.map.value = LANDS[where];
  nets = [];
  bridge = -1;
  floor.clear();
  casts = [];
  rings = [];
  bits = [];
  bodies = [];
  flies = [];
  trails = [];
  walkers = [];
  fires = [];
  stones = [];
  muzzle = [];
  shake = 0;
  focus = null;
  kick = 9;
  dim = 1;
  dip = 0;
  built = g.posts.map(() => 9);
  look = g.posts.map((p) => (p.x < 0 ? 6 : 1));
  fired = g.posts.map(() => [9, 9, 9, 9, 9]);
  while (pads.length < g.posts.length * g.l.kinds.length) pads.push(makePad());
};

/* ---------- what happened, for eyes and ears ---------- */
let payAt = 0;
const chestTop = (): [number, number, number] => [CHEST[0], TOP + 0.8, CHEST[1]];
export const tell = (e: Event, g: Game) => {
  const h = g.hero;
  if (e.k === "hit") {
    const { m } = e,
      dx = m.x - e.from[0],
      dz = m.z - e.from[1],
      d = Math.hypot(dx, dz) || 1,
      f = e.r === 1.6 ? 0.75 : 1.25 - (0.6 * d) / e.r,
      who = m.k === 1 ? 3 : m.id % 3;
    if (bodies.length < 160)
      bodies.push({
        x: m.x,
        y: 0,
        z: m.z,
        c: dir(m.a),
        who,
        t: 0,
        vx: (dx / d) * 3.2 * f + rr(-0.6, 0.6),
        vz: (dz / d) * 2.8 * f,
        vy: rr(3.4, 5.2) * f,
        turn: rr(-4, 4),
        id: m.id,
      });
    /* the sack falls and bursts */
    if (m.gold + m.loot && flies.length < 200)
      flies.push({
        x: m.x,
        y: 1.3,
        z: m.z,
        to: () => [m.x + (dx / d) * 0.25, 0.15, m.z + 0.1],
        t: 0,
        all: 0.3,
        c: 0,
        up: 0.7,
        sack: m.loot ? 1.5 : 1,
      });
    for (let n = 0; n < 3; n++)
      bit({
        x: m.x,
        y: 1.1,
        z: m.z,
        vx: rr(-2, 2),
        vy: rr(1.5, 4),
        vz: rr(-1.5, 1.5),
        g: 10,
        life: rr(0.3, 0.6),
        s: 0.055,
        c: [1, 0.78, 0.25],
        k: 0.85,
        line: true,
      });
    snd.play("fall", 0.2, { gap: 0.06, rate: rr(0.85, 1.2) });
  } else if (e.k === "burst") {
    fires.push({ x: e.x, z: e.z, r: e.r, t: 0, n: Math.random() * 99 });
    boom(e.x, e.z, e.r);
    shake = Math.max(shake, 0.22);
    snd.play("burst", 0.7, { gap: 0.1, rate: rr(0.9, 1.1), pan: e.x / 9 });
  } else if (e.k === "gun") {
    const a = Math.atan2(e.tx - e.x, e.tz - e.z),
      dx = Math.sin(a),
      dz = Math.cos(a),
      x = e.x + dx * GUNFAR,
      y = high(e.x, e.z) + GUNUP,
      z = e.z + dz * GUNFAR;
    kick = 0;
    muzzle.push({ x, y, z, t: 0, dx, dz });
    trails.push({ a: [x, y, z], b: [e.tx, 0.95, e.tz], t: 0, fly: 0.08, stay: 0.3, wide: 0.1 });
    snd.play("knock", 0.5, { gap: 0.05, rate: rr(1.5, 1.7), pan: e.x / 9 });
    snd.play("throw", 0.3, { gap: 0.05, rate: rr(1.6, 1.9), pan: e.x / 9 });
  } else if (e.k === "bow") {
    const p = g.posts[e.q],
      [mx, mz] = MEN[e.i],
      a = Math.atan2(e.x - p.x, e.z - p.z),
      dx = Math.sin(a),
      dz = Math.cos(a),
      x = p.x + mx + dx * 0.8,
      y = TOP + 1.35,
      z = p.z + mz + dz * 0.8;
    fired[e.q][e.i] = 0;
    look[e.q] = dir(a);
    trails.push({ a: [x, y, z], b: [e.x, 0.95, e.z], t: 0, fly: 0.09, stay: 0.24, wide: 0.075 });
    muzzle.push({ x, y, z, t: 0.05, dx, dz });
    snd.play("knock", 0.28, { gap: 0.07, rate: rr(1.7, 2), pan: p.x / 9 });
  } else if (e.k === "throw") {
    const p = g.posts[e.q];
    fired[e.q][0] = 0;
    look[e.q] = dir(Math.atan2(e.x - p.x, e.z - p.z));
    stones.push({ a: [p.x, TOP + 1.6, p.z], b: [e.x, 0.3, e.z], t: 0 });
    snd.play("throw", 0.75, { gap: 0.09, rate: rr(0.7, 0.85), pan: p.x / 9 });
    snd.play("thud", 0.4, { gap: 0.1, rate: 1.4 });
  } else if (e.k === "net") {
    const p = g.posts[e.q];
    fired[e.q][0] = 0;
    fired[e.q][1] = 0;
    look[e.q] = dir(Math.atan2(e.x - p.x, e.z - p.z));
    casts.push({ a: [p.x, TOP + 1.3, p.z], b: [e.x, 0.9, e.z], t: 0, r: e.r });
    snd.play("throw", 0.6, { gap: 0.09, rate: 0.95, pan: p.x / 9 });
  } else if (e.k === "netted") {
    nets.push({ x: e.x, z: e.z, r: e.r, t: 0 });
    snd.play("thud", 0.5, { gap: 0.1, rate: 0.8, pan: e.x / 9 });
    for (let n = 0; n < 12; n++) {
      const a = n * 0.52;
      bit({
        x: e.x + Math.cos(a) * e.r,
        y: 0.1,
        z: e.z + Math.sin(a) * e.r * 0.9,
        vx: Math.cos(a),
        vy: 0.6,
        vz: Math.sin(a),
        life: 0.5,
        s: 0.22,
        grow: 0.5,
        c: [0.62, 0.52, 0.44],
        al: 0.35,
      });
    }
  } else if (e.k === "drum") {
    const q = e.q;
    fired[q][0] = 0;
    look[q] = 0;
    beats++;
    const p = g.posts[q];
    rings.push({ x: p.x, z: p.z, t: 0 });
    snd.play("drum", 0.4, { gap: 0.2, rate: beats % 4 ? 1 : 0.85, pan: p.x / 9 });
  } else if (e.k === "clang") {
    for (let n = 0; n < 5; n++)
      bit({
        x: e.x,
        y: 1,
        z: e.z + 0.3,
        vx: rr(-3, 3),
        vy: rr(1, 4),
        vz: rr(0, 2.5),
        g: 9,
        life: 0.3,
        s: 0.05,
        c: [0.85, 0.93, 1],
        k: 0.9,
        line: true,
      });
    snd.play("iron", 0.3, { gap: 0.08, rate: rr(0.9, 1.15), pan: e.x / 9 });
  } else if (e.k === "ladder") {
    if (bridge < 0) {
      bridge = 0;
      snd.play("thud", 0.8, { rate: 0.8 });
    }
    snd.play("shout", 0.6, { rate: 1.3 });
  } else if (e.k === "coin") {
    flies.push({
      x: e.x,
      y: high(e.x, e.z) + 0.1,
      z: e.z,
      to: () => [h.x, high(h.x, h.z) + 1.2, h.z],
      t: 0,
      all: 0.24,
      c: rr(0, 8) | 0,
      up: 0.8,
    });
    snd.play("coin", 0.2, { gap: 0.045, rate: rr(0.95, 1.15) });
  } else if (e.k === "back") {
    flies.push({
      x: e.x,
      y: 1.2,
      z: e.z,
      to: chestTop,
      t: 0,
      all: 0.7,
      c: 0,
      up: 3,
      sack: 1.4,
      then: () => {
        dip = 1;
        glitter(CHEST[0], TOP + 0.8, CHEST[1], 12);
        snd.play("coin", 0.6, { rate: 0.8 });
      },
    });
    snd.play("rise", 0.45, { gap: 0.1, rate: 1.5 });
  } else if (e.k === "grab") {
    dip = 1;
    for (let n = 0; n < 4; n++)
      bit({
        x: CHEST[0] + rr(-0.6, 0.6),
        y: TOP + 0.9,
        z: CHEST[1] + 0.3,
        vx: rr(-1, 1),
        vy: rr(2, 4),
        vz: rr(0, 2),
        g: 9,
        life: 0.6,
        s: 0.07,
        c: [1, 0.78, 0.2],
        k: 0.8,
        line: true,
      });
    snd.play("coin", 0.5, { gap: 0.12, rate: rr(0.55, 0.7) });
    snd.play("knock", 0.3, { gap: 0.14, rate: 0.8 });
    grabbed();
  } else if (e.k === "pay") {
    const p = g.posts[e.q],
      o = offers(g, p).find((f) => f.kind === p.wants),
      [x, z] = o?.at ?? p.at;
    if (time - payAt > 0.045) {
      payAt = time;
      flies.push({ x: h.x, y: TOP + 1.3, z: h.z, to: () => [x, TOP, z], t: 0, all: 0.28, c: rr(0, 8) | 0, up: 0.9 });
      snd.play("coin", 0.22, { gap: 0.05, rate: 0.8 + (0.6 * p.paid) / (p.paid + (o?.price ?? 9)) });
    }
  } else if (e.k === "hired") {
    const p = g.posts[e.q],
      n = p.kind === "bow" ? (p.rank > 1 ? 5 : 3) : p.kind === "net" ? 2 : 1;
    snd.play("shout", 0.45, { rate: 1.35 });
    snd.play("rise", 0.7);
    if (p.rank > 1) {
      built[e.q] = 0;
      jump(p.x, p.z);
    }
    for (let i = p.rank > 1 && p.kind === "bow" ? 3 : 0; i < (p.rank > 1 && p.kind !== "bow" ? 0 : n); i++)
      walkers.push({ q: e.q, i, t: -i * 0.14, all: Math.max(0.3, p.way - 0.1), kind: p.kind! });
  } else if (e.k === "flee") {
    shake = 0.3;
    snd.play("shout", 0.9, { rate: 1.25 });
    snd.play("won", 0.6);
  } else if (e.k === "caught") {
    shake = 0.4;
    snd.play("bite", 0.8);
    snd.play("knock", 0.7);
    for (let n = 0; n < Math.min(14, e.n); n++) {
      const a = rr(0, TAU),
        d = rr(0.8, 2);
      flies.push({
        x: h.x,
        y: 1.6,
        z: h.z,
        to: () => [h.x + Math.cos(a) * d, 0.1, h.z + Math.sin(a) * d],
        t: 0,
        all: rr(0.4, 0.7),
        c: n % 8,
        up: 2,
      });
    }
  } else if (e.k === "rush" || e.k === "runs") {
    snd.play("shout", e.k === "rush" ? 1 : 0.55, { rate: e.k === "rush" ? 0.75 : 1.6 });
    if (e.k === "rush") shake = 0.3;
  }
};
const glitter = (x: number, y: number, z: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const a = rr(0, TAU);
    bit({
      x,
      y,
      z,
      vx: Math.cos(a) * rr(0.5, 2.4),
      vy: rr(1.5, 4.5),
      vz: Math.sin(a) * rr(0.5, 2),
      g: 8,
      life: rr(0.4, 0.9),
      s: 0.075,
      c: [1, 0.82, 0.3],
      k: 0.9,
      line: true,
    });
  }
};
/** Something stands there now: dust, and sparks that rise. */
const jump = (x: number, z: number) => {
  for (let n = 0; n < 18; n++)
    bit({
      x: x + Math.cos(n) * 1.1,
      y: TOP,
      z: z + Math.sin(n) * 0.9,
      vx: Math.cos(n) * 2,
      vy: rr(0.4, 1.4),
      vz: Math.sin(n) * 1.6,
      life: 0.55,
      s: 0.3,
      grow: 0.6,
      c: [0.72, 0.66, 0.6],
      al: 0.4,
    });
  for (let n = 0; n < 26; n++) {
    const a = n * 0.242;
    bit({
      x: x + Math.cos(a) * 1.1,
      y: TOP + 0.1,
      z: z + Math.sin(a),
      vy: rr(1.5, 4),
      life: rr(0.5, 0.9),
      s: 0.09,
      c: [1, 0.78, 0.25],
      k: 0.9,
      line: true,
    });
  }
};
let grabbed = () => {};
export const onGrab = (f: () => void) => (grabbed = f);
const boom = (x: number, z: number, r: number) => {
  const many = quality.less > 1 ? 0.5 : 1;
  for (let i = 0; i < 10 * r * many; i++) {
    const a = rr(0, TAU),
      d = rr(0.2, 1.1) * r;
    bit({
      x: x + Math.cos(a) * d,
      y: rr(0.2, 1),
      z: z + Math.sin(a) * d,
      vx: Math.cos(a) * 1.6,
      vy: rr(0.8, 2),
      vz: Math.sin(a) * 1.2,
      life: rr(0.5, 1),
      s: 0.45,
      grow: 1,
      c: [0.62, 0.52, 0.44],
      al: 0.42,
    });
  }
  for (let i = 0; i < 16 * r * many; i++) {
    const a = rr(0, TAU),
      v = rr(2, 6.5);
    bit({
      x,
      y: 0.6,
      z,
      vx: Math.cos(a) * v,
      vy: rr(1, 6),
      vz: Math.sin(a) * v * 0.8,
      g: 9,
      life: rr(0.35, 0.8),
      s: 0.05,
      c: [1, 0.66, 0.2],
      k: 0.85,
      line: true,
    });
  }
};

const between2 = (w: Walker, p: { x: number; z: number }, e: number): Spot => [
  DOOR[0] + (p.x + MEN[w.i][0] - DOOR[0]) * e,
  DOOR[1] + (p.z + MEN[w.i][1] - DOOR[1]) * e,
];
/** Everybody a little different, and always the same. */
const ODD = Float32Array.from({ length: 1024 }, (_, i) => {
  const v = Math.sin(i * 12.9) * 43758.5;
  return v - Math.floor(v);
});
/* ---------- one picture ---------- */
/** Where the camera looks when he stands in the middle. */
const VIEW: Record<Where, Spot> = { bridge: [0.1, -4.7], snail: [0, -4.2], fork: [0, -5.2] };
let lights = 0;
/** So many windows of this village are lit already. */
export const village = (n: number) => (lights = n);
const pool: Card[] = [];
let used = 0;
const put = (list: Card[], o: Card) => {
  const q = (pool[used++] ??= {} as Card);
  q.x = o.x;
  q.y = o.y ?? 0;
  q.z = o.z;
  q.s = o.s;
  q.c = o.c;
  q.r = o.r;
  q.al = o.al ?? 1;
  q.light = o.light ?? 1;
  q.pale = o.pale ?? 0;
  q.shade = o.shade ?? 0;
  q.turn = o.turn ?? 0;
  list.push(q);
};
const L = {
  horde: [] as Card[],
  folk: [] as Card[],
  cat: [] as Card[],
  wall: [] as Card[],
  ring: [] as Card[],
  gold: [] as Card[],
  fly: [] as Card[],
  things: [] as Card[],
  house: [] as Card[],
  flat: [] as Card[],
};
const MEN: [number, number][] = [
    [-0.52, 0.22],
    [0.52, 0.2],
    [0, -0.3],
    [-0.72, -0.5],
    [0.72, -0.5],
  ],
  WHO = [6, 8, 10, 8, 6];
const bare = (who: number, f: number) => (who === 3 ? 12 + f : 20 + who * 4 + f);
export const draw = (g: Game, rest: number, dt: number, moves: boolean) => {
  time += dt;
  used = 0;
  for (const k in L) L[k as keyof typeof L].length = 0;
  soft.clear();
  const k = moves ? Math.min(1, rest / DT) : 1,
    fleeing = g.phase !== "fight";
  if (moves) walk += dt * 6.2 * (g.rush ? 1.9 : 1);
  const between = (m: { x: number; z: number; ox: number; oz: number }): [number, number] => [
    m.ox + (m.x - m.ox) * k,
    m.oz + (m.z - m.oz) * k,
  ];
  for (const q of g.lane) {
    const front = q.length ? q[0].s : 0;
    for (const m of q) {
      if (m.z < -42) {
        if (fleeing) continue;
        break;
      }
      const [x, z] = between(m),
        i = m.id,
        w = ODD[i & 1023],
        u = (i * 0.618) % 1,
        busy = m.grab > 0;
      put(L.horde, {
        x: x + (w - 0.5) * 0.12,
        z: z + (u - 0.5) * 0.12,
        y: moves ? Math.abs(Math.sin((busy ? time * 9 : walk * 0.8) + i * 2.4)) * 0.05 : 0,
        s: (1.06 + u * 0.07) * (1 + 0.05 * Math.min(3, m.gold - 1)),
        c: dir(m.a),
        r:
          fleeing || (!m.gold && !m.shield)
            ? bare(i % 3, ((fleeing ? time * 9 + i : busy ? 0 : walk + i * 1.7) | 0) % 4)
            : m.shield
              ? 32 + (busy || m.held ? 0 : ((walk + i * 1.7) | 0) % 4)
              : (i % 3) * 4 + (busy || m.held ? 0 : ((walk + i * 1.7) | 0) % 4),
        light: 0.94 + w * 0.14,
        shade: front - m.s < 0.5 || fleeing ? 0.42 : 0,
      });
    }
  }
  /* on the free edge: those in a hurry, and those with gold out of the chest */
  for (const m of g.path) {
    const [x0, z0] = between(m),
      e = ODD[m.id & 1023] - 0.5,
      x = x0 + Math.cos(m.a) * e * 0.5,
      z = z0 - Math.sin(m.a) * e * 0.5,
      f = ((time * 11 + m.id) | 0) % 4;
    put(L.horde, {
      x,
      z,
      y: Math.abs(Math.sin(time * 14 + m.id)) * 0.07 + (m.k === 3 ? level(x, z) : 0),
      s: 1.14,
      c: dir(m.a),
      r: (m.k === 1 || fleeing ? 12 : m.k === 3 ? (m.id % 3) * 4 : 16) + f,
      light: 1.08,
      shade: 0.5,
    });
    if (m.k === 2) {
      const many = g.path.length > 12 ? 0.4 : 1;
      soft.add(x, 1.35, z, 0.6, [1, 0.62, 0.12], (0.26 + 0.07 * Math.sin(time * 9 + m.id)) * many, 0.95);
      if (Math.random() < dt * 8 * many)
        bit({
          x: x + rr(-0.2, 0.2),
          y: 1.3,
          z,
          vy: 1,
          vx: rr(-0.6, 0.6),
          g: 5,
          life: 0.6,
          s: 0.06,
          c: [1, 0.8, 0.25],
          k: 0.9,
        });
    }
  }
  /* hit: thrown over, then up and away without his sack */
  for (const b of bodies) {
    b.t += dt;
    if (b.t < 0.62) {
      b.vy -= 15 * dt;
      b.y = Math.max(0, b.y + b.vy * dt);
      if (b.y > 0) {
        b.x += b.vx * dt;
        b.z += b.vz * dt;
      }
      put(L.horde, {
        x: b.x,
        z: b.z,
        y: b.y,
        s: 1.05,
        c: b.c,
        r: bare(b.who, 0),
        pale: Math.max(0, 0.6 - b.t * 3),
        light: 1,
        shade: 0.35,
        turn: b.turn * Math.min(0.42, b.t),
      });
    } else {
      b.z -= 3.6 * dt;
      b.x += (b.x < -2 ? -1.6 : 1.2) * dt;
      put(L.horde, {
        x: b.x,
        z: b.z,
        y: 0.03,
        s: 1.03,
        c: 4,
        r: bare(b.who, ((b.t * 9) | 0) % 4),
        shade: 0.2,
        al: Math.max(0, 1 - (b.t - 0.62) / 0.55),
      });
    }
  }
  bodies = bodies.filter((b) => b.t < 1.17);
  /* gold on the road; what comes out of the chest lies there as a whole sack */
  for (const c of g.coins) {
    const w = (c.id * 0.618) % 1,
      a = Math.min(1, Math.max(0, c.t - 0.12) / 0.25),
      y = level(c.x, c.z) + 0.02 + Math.sin(a * Math.PI) * 0.6;
    if (c.chest) {
      put(L.things, { x: c.x, z: c.z, y, s: 0.95 + 0.06 * Math.sin(time * 6), c: 0, r: 0, shade: 0.5, light: 1.5 });
      soft.add(c.x, y + 0.4, c.z, 0.9, [1, 0.62, 0.12], 0.4 + 0.12 * Math.sin(time * 6), 0.95);
    } else
      put(L.gold, {
        x: c.x,
        z: c.z,
        y,
        s: (0.7 + w * 0.2) * a,
        c: c.id % 8,
        r: 0,
        shade: 0.5,
        light: 1.15 + 0.12 * w + (Math.sin(time * 3 + c.id * 1.9) > 0.985 ? 0.7 : 0),
        turn: (w - 0.5) * 0.6,
      });
  }
  for (const f of flies) {
    f.t += dt;
    const e = Math.max(0, Math.min(1, f.t / f.all)),
      [x, y, z] = f.to(),
      q = { x: f.x + (x - f.x) * e, y: f.y + (y - f.y) * e + Math.sin(e * Math.PI) * f.up, z: f.z + (z - f.z) * e };
    if (f.sack)
      put(L.things, { ...q, s: 0.72 * f.sack * (1 - 0.3 * e), c: 0, r: 0, light: f.sack > 1 ? 1.4 : 1, turn: f.t * 6 });
    else put(L.fly, { ...q, s: 0.52, c: (f.c + ((f.t * 24) | 0)) % 8, r: 0 });
    if (e >= 1) f.then?.();
  }
  flies = flies.filter((f) => f.t < f.all);
  /* the chest */
  dip = Math.max(0, dip - dt * 5);
  const full = g.chest / g.l.chest;
  chest([
    {
      x: CHEST[0],
      z: CHEST[1],
      y: TOP,
      s: 0.95 * (1 + 0.05 * dip),
      c: g.chest <= 0 ? 0 : full < 0.3 ? 1 : full < 0.6 ? 2 : full < 0.9 ? 3 : 4,
      r: 0,
      shade: 0.5,
      light: 1.1 + 0.25 * dip,
    },
  ]);
  if (g.chest > 0) {
    soft.add(CHEST[0], TOP + 0.8, CHEST[1], 1.5, [1, 0.66, 0.16], 0.12 + 0.2 * full, 0.95);
    if (Math.random() < dt * 5 * full)
      bit({
        x: CHEST[0] + rr(-0.8, 0.8),
        y: TOP + 0.9,
        z: CHEST[1] + rr(-0.2, 0.3),
        vy: 0.7,
        life: 0.7,
        s: 0.09,
        c: [1, 0.9, 0.55],
        k: 0.95,
      });
  }
  /* the village: dark, until its light comes back */
  const lit = (i: number) => i < lights || (i === lights && g.over === "won");
  VILLAGE.forEach((v, i) =>
    put(L.house, {
      x: v.at[0],
      z: v.at[1],
      y: TOP + [0.131, 0.132, 0.216, 0.113][v.k] * v.s,
      s: v.s,
      c: v.k,
      r: (lit(i) ? 1 : 0) + (where === "fork" ? 2 : 0),
      shade: 0.3,
      light: 0.95,
    }),
  );
  for (const [x, z] of LAMPS) put(L.things, { x, z, y: TOP + 0.33, s: 2.3, c: 2, r: 0, shade: 0.3 });
  put(L.things, { x: WELL[0], z: WELL[1], y: TOP + 0.35, s: 2.7, c: 3, r: 0, shade: 0.35 });
  /* places, and who stands there */
  let pad = 0;
  for (const P of pads) P.m.visible = false;
  g.posts.forEach((p, q) => {
    built[q] += dt;
    for (let i = 0; i < 5; i++) fired[q][i] += dt;
    const b = built[q] < 0.4 ? 1 + 0.12 * Math.sin((built[q] / 0.4) * Math.PI) : 1,
      on = p.kind && !(p.way > 0 && p.rank === 1);
    put(p.kind ? L.wall : L.ring, {
      x: p.x,
      z: p.z + 0.05,
      y: TOP,
      s: 0.86 * b,
      c: p.kind ? 1 : 0,
      r: 0,
      shade: p.kind ? 0.4 : 0.2,
    });
    if (p.kind === "bow")
      for (let i = 0; i < (p.rank > 1 ? 5 : 3); i++) {
        if (walkers.some((w) => w.q === q && w.i === i)) continue;
        const f = fired[q][i],
          A = (look[q] * Math.PI) / 4,
          kb = f < 0.2 ? 0.14 * (1 - f / 0.2) : 0;
        put(L.folk, {
          x: p.x + MEN[i][0] - Math.sin(A) * kb,
          z: p.z + MEN[i][1] - Math.cos(A) * kb,
          y: TOP,
          s: 0.98,
          c: look[q],
          r: WHO[i] + (f < 0.22 ? 1 : 0),
          shade: 0.4,
          light: 1.06,
        });
      }
    if (p.kind === "cat") {
      const f = fired[q][0],
        s = f < 0.55 ? 1 : f < 1.3 ? 2 : 0,
        A = (look[q] * Math.PI) / 4;
      put(L.cat, {
        x: p.x,
        z: p.z,
        y: TOP,
        s: (p.rank > 1 ? 1.14 : 1) * b,
        c: look[q],
        r: s,
        shade: 0.45,
        light: 1.05,
      });
      if (on && s === 0)
        soft.add(
          p.x - Math.sin(A) * 0.95,
          TOP + 0.95,
          p.z - Math.cos(A) * 0.95,
          0.42,
          [1, 0.5, 0.1],
          0.6 + 0.2 * Math.sin(time * 17),
          0.9,
        );
      if (!walkers.some((w) => w.q === q))
        put(L.folk, {
          x: p.x + Math.cos(A) * 0.75 - Math.sin(A) * 0.5,
          z: p.z - Math.sin(A) * 0.75 - Math.cos(A) * 0.5,
          y: TOP,
          s: 0.98,
          c: look[q],
          r: s === 1 ? 13 : 12,
          shade: 0.4,
          light: 1.06,
        });
    }
    if (p.kind === "net")
      for (let i = 0; i < 2; i++) {
        if (walkers.some((w) => w.q === q && w.i === i)) continue;
        put(L.folk, {
          x: p.x + (i ? 0.45 : -0.45),
          z: p.z + (i ? -0.1 : 0.15),
          y: TOP,
          s: (p.rank > 1 ? 1.08 : 1) * b,
          c: look[q],
          r: fired[q][i] < 1.6 + i * 0.3 ? 15 : 14,
          shade: 0.4,
          light: 1.06,
        });
      }
    if (p.kind === "drum" && !walkers.some((w) => w.q === q)) {
      const hit = fired[q][0] < 0.16;
      put(L.folk, {
        x: p.x,
        z: p.z + 0.1,
        y: TOP + (hit ? 0.04 : 0),
        s: (p.rank > 1 ? 1.24 : 1.12) * b,
        c: 0,
        r: 16 + (beats % 2),
        shade: 0.45,
        light: 0.82,
      });
    }
    for (const o of offers(g, p)) {
      const P = pads[pad++];
      if (!P) break;
      P.m.visible = true;
      const d = onSign(o.at, g.hero),
        here = d < 1 && !offers(g, p).some((f) => f !== o && f.kind !== o.kind && onSign(f.at, g.hero) < d);
      P.paint(o.kind, o.price, cost(g.l, o.kind, p.kind ? 1 : 0), here, g.purse >= o.price, !!p.kind);
      P.m.position.set(o.at[0], TOP + 0.03, o.at[1]);
    }
  });
  for (const w of walkers) {
    w.t += dt;
    const p = g.posts[w.q],
      e = ease(w.t / w.all),
      [x, z] = between2(w, p, e);
    if (w.t > 0)
      put(L.folk, {
        x,
        z,
        y: high(x, z) + Math.abs(Math.sin(w.t * 13)) * 0.12,
        s: 0.98,
        c: dir(Math.atan2(p.x - DOOR[0], p.z - DOOR[1])),
        r:
          w.kind === "cat"
            ? 12
            : w.kind === "net"
              ? 14
              : w.kind === "drum"
                ? 16 + (((w.t * 7) | 0) % 2)
                : WHO[w.i] + (((w.t * 9) | 0) % 2),
        shade: 0.4,
        light: 1.1,
      });
  }
  walkers = walkers.filter((w) => {
    if (w.t < w.all) return true;
    const p = g.posts[w.q];
    if (!walkers.some((o) => o !== w && o.q === w.q && o.t < o.all) && p.rank === 1) {
      built[w.q] = 0;
      jump(p.x, p.z);
      snd.play("thud", 0.6);
    }
    return false;
  });
  /* the watchman */
  const h = g.hero,
    [x, z] = between(h),
    thrown = h.down > 0.8 ? Math.sin(((1.3 - h.down) / 0.5) * Math.PI) * 1.5 : 0,
    y =
      high(x, z) +
      thrown +
      g.posts.reduce((a, p) => {
        const d = Math.hypot(p.x - x, p.z - z);
        return p.kind && d < 1.5
          ? Math.max(a, 0.75 * Math.sin(Math.max(0, Math.min(1, (1.5 - d) / 0.8)) * Math.PI))
          : a;
      }, 0),
    behind = g.posts.some((p) => p.kind && p.z > z && Math.abs(p.x - x) < 1.6 && p.z - z < 2);
  kick += dt;
  hero.to(behind ? 12.6 : 15);
  hero([
    {
      x,
      z,
      y,
      s: MAN,
      c: dir(h.a),
      r: h.down ? 1 : h.runs ? ((time * 12) | 0) % 4 : kick < 0.14 ? 5 : 4,
      shade: 0.5,
      light: 1.12,
      turn: h.down > 0.8 ? (1.3 - h.down) * 9 : h.down > 0 ? 1.45 * Math.min(1, h.down * 3) : 0,
      al:
        h.safe && !h.down
          ? 0.65 + 0.35 * Math.sin(time * 26)
          : g.posts.some((p) => offers(g, p).some((o) => onSign(o.at, h) < 1))
            ? 0.5
            : 1,
    },
  ]);
  soft.add(x + 0.3, y + 0.95, z + 0.05, 0.5, [1, 0.62, 0.2], 0.55 * dim, 0.95);
  const wet = brook(x, z) < 0 && edge(x, z) > 0;
  if (h.runs && moves && Math.random() < dt * (wet ? 40 : 12))
    bit({
      x: x + rr(-0.2, 0.2),
      y: y + 0.1,
      z,
      vx: rr(-1, 1),
      vy: wet ? rr(1.5, 3) : 0.5,
      g: wet ? 9 : 0,
      life: 0.5,
      s: wet ? 0.07 : 0.18,
      grow: wet ? 0 : 0.4,
      c: wet ? [0.7, 0.9, 1] : [0.5, 0.42, 0.36],
      al: wet ? 0.8 : 0.35,
    });
  /* bolts: a bright line from the bow to where it hits */
  for (const q of trails) {
    q.t += dt;
    const e = Math.min(1, q.t / q.fly),
      old = Math.max(0, 1 - Math.max(0, q.t - q.fly) / q.stay),
      from = Math.max(0, (q.t - q.fly * 0.6) / (q.stay * 1.3)),
      at = (u: number) => [
        q.a[0] + (q.b[0] - q.a[0]) * u,
        q.a[1] + (q.b[1] - q.a[1]) * u,
        q.a[2] + (q.b[2] - q.a[2]) * u,
      ];
    for (let i = 0; i < 5; i++) {
      const b = at(from + ((e - from) * i) / 5),
        c = at(from + ((e - from) * (i + 1)) / 5),
        u = 0.4 + 0.12 * (i + 1);
      soft.add(
        b[0],
        b[1],
        b[2],
        q.wide * 1.9,
        [1, 0.56, 0.1],
        old * u * 0.85,
        0.5,
        c[0] - b[0],
        c[1] - b[1],
        c[2] - b[2],
      );
      soft.add(b[0], b[1], b[2], q.wide * 0.75, [1, 0.95, 0.72], old * u, 0.7, c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    }
  }
  trails = trails.filter((q) => q.t < q.fly + q.stay);
  for (const m of muzzle) {
    m.t += dt;
    const e = m.t / 0.14;
    if (e >= 1) continue;
    soft.add(m.x, m.y, m.z, 0.42 * (1 - 0.5 * e), [1, 0.72, 0.3], 0.8 * (1 - e * e), 0.8);
  }
  muzzle = muzzle.filter((m) => m.t < 0.14);
  /* what the catapult throws: a burning bale in a high arc, sparks behind it */
  for (const s of stones) {
    s.t += dt;
    const e = Math.min(1, s.t / 0.95),
      at = (u: number) => [
        s.a[0] + (s.b[0] - s.a[0]) * u,
        s.a[1] + (s.b[1] - s.a[1]) * u + Math.sin(u * Math.PI) * 4.2,
        s.a[2] + (s.b[2] - s.a[2]) * u,
      ],
      p = at(e);
    put(L.things, { x: p[0], y: p[1], z: p[2], s: 0.85, c: 1, r: 0, turn: s.t * 8, light: 1.3 });
    for (let i = 0; i < 9; i++) {
      const u = Math.max(0, e - i * 0.03),
        a = at(u),
        b = at(Math.max(0, u - 0.03));
      soft.add(
        a[0],
        a[1],
        a[2],
        0.36 * (1 - i * 0.09),
        i < 3 ? [1, 0.72, 0.25] : [1, 0.4, 0.06],
        0.8 * (1 - i / 9),
        0.75,
        b[0] - a[0],
        b[1] - a[1],
        b[2] - a[2],
      );
    }
    soft.add(s.b[0], 0.05, s.b[2], 0.4 + e, [0, 0, 0], 0.25 * e, 0);
  }
  stones = stones.filter((s) => s.t < 0.95);
  /* nets: they open in the air, lie on them for a while and are pulled back in */
  for (const s of casts) {
    s.t += dt;
    const e = Math.min(1, s.t / 0.95);
    put(L.flat, {
      x: s.a[0] + (s.b[0] - s.a[0]) * e,
      y: s.a[1] + (s.b[1] - s.a[1]) * e + Math.sin(e * Math.PI) * 2.6,
      z: s.a[2] + (s.b[2] - s.a[2]) * e,
      s: 2.3 * s.r * (0.25 + 0.75 * e),
      c: 0,
      r: 0,
      turn: s.t * 1.6,
      light: 0.95,
      al: 0.85,
    });
  }
  casts = casts.filter((s) => s.t < 0.95);
  for (const s of nets) {
    s.t += dt;
    put(L.flat, {
      x: s.x,
      y: 0.55 + 0.03 * Math.sin(time * 13 + s.x),
      z: s.z,
      s: 2.3 * s.r * (1 + 0.012 * Math.sin(time * 17)),
      c: 0,
      r: 0,
      turn: 0.95 * 1.6,
      light: 0.85,
      al: Math.min(1, (3.2 - s.t) / 0.35) * 0.72,
    });
  }
  nets = nets.filter((s) => s.t < 3.2);
  /* which side of the fork they take now: lights that run down the road there */
  const not = g.phase === "fight" ? shunned(g) : -1;
  if (not >= 0) {
    const l = not ? 2 : 7;
    for (let i = 0; i < 5; i++) {
      const u = (time * 0.35 + i / 5) % 1,
        [x, z, a] = place(road, l, 27 + u * 12);
      for (const side of [-1, 0, 1])
        soft.add(
          x + Math.cos(a) * side * 0.55 - Math.sin(a) * Math.abs(side) * 0.4,
          1.9,
          z - Math.sin(a) * side * 0.55 - Math.cos(a) * Math.abs(side) * 0.4,
          0.3,
          [1, 0.75, 0.25],
          0.75 * Math.sin(u * Math.PI),
          0.8,
        );
    }
  }
  /* the ladder lies over the strip */
  if (bridge >= 0 && road.short >= 0) {
    bridge += dt;
    const [bx, bz] = place(road, road.short, road.tracks[road.short].len * 0.845),
      q = Math.min(1, bridge / 0.5);
    put(L.flat, {
      x: bx,
      z: bz,
      y: TOP + 0.1 + (1 - q) * 2,
      s: 3.9,
      c: 1,
      r: 0,
      shade: 0.3,
      turn: -0.06 - (1 - q) * 0.5,
      al: q,
    });
  }
  /* the drum: a ring that runs out to those who hear it */
  for (const r of rings) {
    r.t += dt;
    const e = r.t / 0.9;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU,
        R = 0.8 + 5.4 * e;
      soft.add(r.x + Math.cos(a) * R, TOP + 0.1, r.z + Math.sin(a) * R, 0.16, [1, 0.7, 0.25], 0.3 * (1 - e) ** 2, 0.8);
    }
  }
  rings = rings.filter((r) => r.t < 0.9);
  for (const f of fires) {
    f.t += dt;
    const e = f.t / 0.45;
    if (e >= 1) continue;
    const wide = f.r * (0.5 + 0.6 * Math.min(1, e * 2.2)),
      a0 = 1 - e;
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * TAU + f.n,
        l = wide * (0.6 + 0.5 * Math.abs(Math.sin(f.n + n * 2.1)));
      for (let i = 0; i < 4; i++) {
        const u = i / 3;
        soft.add(
          f.x + Math.cos(a) * l * u,
          0.5 + u * 0.4 + e * 0.6,
          f.z + Math.sin(a) * l * u * 0.85,
          0.5 * f.r * (1 - u * 0.5),
          u < 0.35 ? [1, 0.75, 0.28] : u < 0.7 ? [1, 0.46, 0.08] : [0.8, 0.2, 0.04],
          (0.85 - u * 0.25) * Math.min(1, a0 * 1.6),
          0.35,
        );
      }
    }
    soft.add(f.x, 0.8, f.z, 0.5 * f.r, [1, 0.96, 0.8], a0 * a0, 0.6);
  }
  fires = fires.filter((f) => f.t < 0.45);
  for (const b of bits) {
    b.t += dt;
    b.vy -= b.g * dt;
    b.x += b.vx * dt;
    b.y = Math.max(0.03, b.y + b.vy * dt);
    b.z += b.vz * dt;
    const e = b.t / b.life,
      l = b.line ? 0.05 : 0;
    if (e < 1) soft.add(b.x, b.y, b.z, b.s + b.grow * e, b.c, b.al * (1 - e), b.k, b.vx * l, b.vy * l, b.vz * l);
  }
  bits = bits.filter((b) => b.t < b.life);
  /* the night goes with them */
  const gone = 1 - left(g) / g.l.men,
    want = g.phase === "fight" ? 1 - (0.45 * Math.max(0, gone - 0.35)) / 0.65 : g.phase === "flee" ? 0.35 : 0;
  dim += (want - dim) * (1 - Math.exp(-dt * 0.9));
  night.dusk.value = dim;
  lamp(0, x + 0.3, z + 0.2, 2.5, 0.72);
  lamp(1, CHEST[0], CHEST[1] + 0.3, 3.1, 0.95);
  lamp(2, LAMPS[0][0] + 0.4, LAMPS[0][1] + 0.2, 1.9, 0.5);
  lamp(3, VILLAGE[0].at[0] + 0.4, VILLAGE[0].at[1] + 1.6, 2.6, lights ? 0.8 : 0);
  g.posts.forEach((p, i) => lamp(4 + i, p.x, p.z, p.kind ? 2.5 : 1.3, p.kind ? 0.85 : 0.4));
  horde(L.horde);
  folk(L.folk);
  cat(L.cat);
  wall(L.wall);
  ring(L.ring);
  house(L.house);
  things(L.things);
  gold(L.gold);
  flying(L.fly);
  lying(L.flat);
  soft.done();
  /* the camera goes along softly, and always a bit towards the chest */
  const at = VIEW[where],
    to = g.phase === "fight" ? { x: at[0] + x * 0.42, z: at[1] + (z + 3.4) * 0.5 } : { x: x * 0.8, z: z * 0.8 - 1.4 };
  focus ??= { ...to };
  const soon = 1 - Math.exp(-dt * 3);
  focus.x += (to.x - focus.x) * soon;
  focus.z += (to.z - focus.z) * soon;
  shake = Math.max(0, shake - dt);
  const by = still ? 0 : shake * 8;
  lookAt(focus.x, focus.z, Math.sin(time * 71) * by, Math.cos(time * 57) * by * 0.6);
  light();
  ren.render(scene, cam);
};
export const sparks = () => {
  const x = rr(-5, 5),
    z = rr(-10, 4),
    c: RGB = (
      [
        [1, 0.8, 0.3],
        [1, 0.4, 0.25],
        [1, 0.95, 0.8],
      ] as RGB[]
    )[(Math.random() * 3) | 0];
  for (let i = 0; i < 30; i++) {
    const a = rr(0, TAU),
      v = rr(1, 5);
    bit({
      x,
      y: 4,
      z,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      g: 3,
      life: rr(0.7, 1.3),
      s: 0.09,
      c,
      k: 0.9,
      line: true,
    });
  }
  snd.play("pop", 0.4, { rate: 1.3 });
};
/** How far the first of them is from the chest. */
export const front = (g: Game) => Math.min(...g.lane.map((q, i) => (q.length ? road.tracks[i].len - q[0].s : 40)));
export const info = ren.info;
