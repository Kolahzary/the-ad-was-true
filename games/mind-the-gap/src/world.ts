// The picture of a fight: takes the rules' numbers and lays out cards and lights. Knows nothing of buttons.
import { DT, GOAL, HALF, type Point } from "./crowd.ts";
import {
  RISE,
  SQUARES,
  burning,
  fits,
  holes,
  lands,
  open,
  type Event,
  type Fighter,
  type Game,
  type Kind,
  type Man,
} from "./rules.ts";
import * as snd from "./sound.ts";
import {
  T,
  TAU,
  cam,
  ashes,
  dragons,
  flow,
  fly,
  glow,
  men,
  noCoins,
  quality,
  ren,
  rockCards,
  rr,
  scene,
  showLand,
  showSpots,
  signs,
  soft,
  toss,
  type Card,
  type RGB,
} from "./stage.ts";

/** Whoever is under the finger: a card, or a fighter from a square. */
export interface Held {
  card?: Kind;
  from: number;
  x: number;
  z: number;
  /** Over the land, not still on the card. */
  out: boolean;
  id: number;
}
export type Stroke = Point[] & { id?: number; end?: boolean; seen?: number[] };
export interface Scene {
  g: Game;
  /** draw: everybody waits. fight: they come. still: nothing moves. */
  mode: "draw" | "fight" | "still";
  /** Seconds since the last step of the rules. */
  rest: number;
  held: Held | null;
  raw: Stroke | null;
  /** Where the coins fly to, in pixels. */
  purse: { x: number; y: number };
}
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
interface Fallen {
  x: number;
  z: number;
  i: number;
  t: number;
  vx: number;
  burnt: boolean;
}
interface Stake {
  p: Game["s"]["posts"][number];
  x: number;
  z: number;
  c: number;
  s: number;
  turn: number;
  /** How long ago it came out of the ground, and how long ago it fell. */
  up: number;
  down: number;
}
let time = 0,
  shake = 0,
  bits: Bit[] = [],
  falls: Fallen[] = [],
  runners: { x: number; z: number; t: number }[] = [],
  look: Stake[] = [],
  bow: number[] = Array(10).fill(9),
  rose: ({ t: number; from: { x: number; z: number } | null; rank: number; kind: Kind } | null)[] =
    Array(10).fill(null),
  rocks: Card[] = [],
  own: { s: number; r: number; light: number; p: number }[] = [],
  since = 0,
  still = false,
  /** How high each fire on the ground leaps up: 1 when it has just taken somebody. */
  flare: number[] = [],
  now: Game["l"];
const ROW: Record<Man, number> = { plain: 0, shield: 5, hammer: 6, quick: 7 };
export const calm = (v: boolean) => (still = v);
export const merged = () => rose.some(Boolean);

const bit = (o: Partial<Bit> & { x: number; z: number; life: number; s: number; c: RGB }) => {
  if (bits.length < 420) bits.push({ y: 0, vx: 0, vy: 0, vz: 0, t: 0, g: 0, grow: 0, al: 1, k: 0, line: false, ...o });
};
/** Another level: its land, its rocks, and a face for everybody. */
export const load = (g: Game) => {
  showLand(g.l.stream);
  showSpots(g.l);
  flare = (g.l.embers ?? []).map(() => 0);
  now = g.l;
  rocks = rockCards(g.l.rocks ?? []);
  for (const q of g.l.closed ?? [])
    rocks.push({ x: SQUARES[q].x, z: SQUARES[q].z + 0.5, s: 1.02, c: (q % 3) * 2, r: 8, big: true, shade: 0.4 });
  SQUARES.forEach((_, q) => glow[q].show(open(g, q)));
  own = g.kind.map((k, i) => {
    const q = (n: number) => {
        const v = Math.sin(i * n) * 43758.5453;
        return v - Math.floor(v);
      },
      f = q(78.2);
    return {
      s: k === "hammer" ? 1.62 : (k === "shield" ? 1.22 : 1.12) + q(12.9) * 0.06,
      r: k === "plain" ? (f < 0.5 ? 0 : f < 0.77 ? 1 : 2) : ROW[k],
      light: 0.9 + q(37.7) * 0.22,
      p: q(93.9) * 8,
    };
  });
  clear();
};
export const clear = () => {
  bits = [];
  falls = [];
  runners = [];
  rose.fill(null);
  bow.fill(9);
  shake = 0;
  noCoins();
};
/** Stakes for the walls that stand now. New ones shoot out of the ground if `rise`. */
export const fence = (g: Game, rise = false) => {
  const had = new Map(look.map((q) => [`${q.x},${q.z}`, q]));
  look = [];
  const by = new Map<number, typeof g.s.posts>();
  for (const p of g.s.posts) by.get(p.line)?.push(p) ?? by.set(p.line, [p]);
  for (const posts of by.values())
    posts.forEach((p, i) => {
      const n = posts[i + 1],
        /* one more between two, but not over the stream */
        q = n && Math.hypot(n.x - p.x, n.z - p.z) < 0.85 ? n : null;
      for (let k = 0; k < (q ? 2 : 1); k++) {
        const x = q ? p.x + ((q.x - p.x) * k) / 2 : p.x,
          z = q ? p.z + ((q.z - p.z) * k) / 2 : p.z,
          m = look.length,
          old = had.get(`${x},${z}`);
        look.push({
          p,
          x,
          z,
          c: (m * 7) % 6,
          s: 1.14 + ((m * 13) % 9) / 40,
          turn: Math.sin(m * 5.1) * 0.05,
          up: old?.up ?? (rise ? -m * 0.002 : 1),
          down: old?.down ?? 0,
        });
      }
    });
};
/** The finger has drawn a little further: earth and splinters fly. */
export const splinters = (a: Point, p: Point) => {
  for (let k = 0; k < 3; k++)
    bit({
      x: p[0] + rr(-0.2, 0.2),
      y: 0.3,
      z: p[1] + rr(-0.2, 0.2),
      vx: rr(-2, 2),
      vy: rr(1, 4),
      vz: rr(-2, 2),
      g: 9,
      life: rr(0.25, 0.5),
      s: rr(0.05, 0.1),
      c: [1, 0.72, 0.25],
      k: 1,
      line: true,
    });
  bit({ x: p[0], y: 0.1, z: p[1], vy: 0.6, life: 0.6, s: 0.5, grow: 0.8, c: [0.72, 0.58, 0.4], al: 0.4 });
  if ((since += Math.hypot(p[0] - a[0], p[1] - a[1])) > 0.55) {
    since = 0;
    snd.play("stake", 0.5, { rate: rr(0.85, 1.2) });
  }
};

/* ---------- what happened, for eyes and ears ---------- */
export const tell = (e: Event) => {
  if (e.k === "shot") {
    bow[e.q] = 0;
    snd.play("bow", 0.32, { gap: 0.05, rate: rr(0.92, 1.1), pan: SQUARES[e.q].x / 9 });
  } else if (e.k === "hit") {
    falls.push({ x: e.x, z: e.z, i: e.i, t: 0, vx: rr(-0.4, 0.4), burnt: e.burnt });
    if (!e.burnt) snd.play("hit", 0.3, { gap: 0.05, rate: rr(0.85, 1.2) });
    toss(e.x, e.z);
    snd.play("coin", 0.16, { gap: 0.09, rate: rr(0.95, 1.12) });
  } else if (e.k === "hurt") {
    for (let n = 0; n < 5; n++)
      bit({
        x: e.x,
        y: 1.2,
        z: e.z,
        vx: rr(-3, 3),
        vy: rr(0, 3),
        vz: rr(0, 2),
        g: 8,
        life: 0.3,
        s: 0.06,
        c: [1, 0.85, 0.5],
        k: 1,
        line: true,
      });
    snd.play("knock", 0.3, { gap: 0.09, rate: rr(1.1, 1.4) });
  } else if (e.k === "embers") {
    flare[e.n] = 1;
    for (let n = 0; n < 3; n++)
      bit({
        x: e.x + rr(-0.2, 0.2),
        y: 0.8,
        z: e.z,
        vx: rr(-0.8, 0.8),
        vy: rr(2, 4.5),
        life: rr(0.35, 0.7),
        s: 0.06,
        c: [1, 0.65, 0.2],
        k: 0.9,
        line: true,
      });
    snd.play("pop", 0.22, { gap: 0.13, rate: rr(1.1, 1.45), pan: e.x / 9 });
  } else if (e.k === "out") {
    ashes(now, e.n);
    snd.play("hiss", 0.6);
    const f = now.embers![e.n];
    for (let n = 0; n < 16; n++)
      bit({
        x: f.x + rr(-f.r, f.r) * 0.7,
        y: 0.3,
        z: f.z + rr(-f.r, f.r) * 0.6,
        vx: rr(-0.3, 0.3),
        vy: rr(0.8, 2),
        life: rr(0.9, 1.7),
        s: 0.4,
        grow: 0.9,
        c: [0.42, 0.39, 0.37],
        al: 0.4,
      });
  } else if (e.k === "gate") {
    for (let n = 0; n < Math.min(4, e.n); n++) runners.push({ x: rr(-2.4, 2.4), z: GOAL, t: 0 });
  } else if (e.k === "merged") {
    const q = SQUARES[e.q];
    rose[e.q] = { t: 0, from: e.from >= 0 ? SQUARES[e.from] : null, rank: e.rank, kind: e.kind };
    snd.play("rise", 0.75, { rate: e.rank === 3 ? 1.26 : 1 });
    for (let n = 0; n < 26; n++) {
      const a = n * 0.7;
      bit({
        x: q.x + Math.cos(a) * 0.7,
        y: 0.1,
        z: q.z + 0.3 + Math.sin(a) * 0.5,
        vx: Math.cos(a) * 0.4,
        vy: rr(2, 5),
        life: rr(0.6, 1.3),
        s: 0.07,
        c: [1, 0.8, 0.3],
        k: 0.9,
        line: true,
      });
    }
  } else if (e.k === "burst") {
    for (let n = 0; n < 9; n++) {
      const a = rr(0, TAU),
        d = rr(0, 0.6);
      bit({
        x: e.x + Math.cos(a) * d,
        y: 0.8,
        z: e.z + Math.sin(a) * d,
        vx: Math.cos(a),
        vy: 1.2,
        vz: Math.sin(a),
        life: rr(0.2, 0.42),
        s: 0.4,
        grow: 0.5,
        c: n % 3 ? [1, 0.45, 0.06] : [1, 0.85, 0.4],
        al: 0.75,
        k: 0.3,
      });
    }
    snd.play("pop", 0.4, { gap: 0.08, rate: rr(0.9, 1.15) });
  } else if (e.k === "breath") {
    shake = Math.max(shake, 0.35);
    snd.play("fire", 0.9);
  } else if (e.k === "bought") {
    const q = SQUARES[e.q];
    for (let n = 0; n < 14; n++)
      bit({
        x: q.x,
        y: 0.2,
        z: q.z,
        vx: Math.cos(n) * 2.4,
        vy: rr(0.5, 2),
        vz: Math.sin(n) * 1.8,
        life: 0.55,
        s: 0.28,
        grow: 0.5,
        c: [0.78, 0.64, 0.45],
        al: 0.5,
      });
    snd.play("buy", 0.6);
    if (e.kind === "dragon") {
      shake = 0.4;
      snd.play("shout", 0.7, { rate: 0.55 });
    }
  } else if (e.k === "moved") snd.play("step", 0.5);
  else if (e.k === "wood") snd.play("buy", 0.6);
  else if (e.k === "built") snd.play("thud", 0.7);
};
/** Somebody knocks at the gate: called when he gets there. */
let knock = () => {};
export const onKnock = (f: () => void) => (knock = f);

/* ---------- one picture ---------- */
const list: Card[] = [],
  drakes: Card[] = [],
  marks: Card[] = [],
  pool: Card[] = [];
let used = 0;
const put = (o: Card) => {
  const q = (pool[used] ??= {} as Card);
  used++;
  q.x = o.x;
  q.y = o.y ?? 0;
  q.z = o.z;
  q.s = o.s;
  q.c = o.c;
  q.r = o.r;
  q.flip = o.flip ?? false;
  q.big = o.big ?? false;
  q.al = o.al ?? 1;
  q.light = o.light ?? 1;
  q.pale = o.pale ?? 0;
  q.shade = o.shade ?? 0;
  q.turn = o.turn ?? 0;
  list.push(q);
};
const crowd = ({ g, mode, rest }: Scene, dt: number) => {
  const { s } = g,
    waits = mode === "draw",
    k = waits ? 1 : Math.min(1, rest / DT),
    stream = g.l.stream,
    ponds = g.l.ponds ?? [],
    fires = (g.l.embers ?? []).filter((_, n) => burning(g, n));
  let front = -13.5;
  if (!waits) {
    front = -99;
    for (let i = 0; i < s.n; i++) if (s.on[i] && s.z[i] > front) front = s.z[i];
    front -= 1.4;
  }
  let foam = 0,
    steam = 0;
  for (let i = 0; i < s.n; i++) {
    if (!s.on[i]) continue;
    const z = s.oz[i] + (s.z[i] - s.oz[i]) * k;
    if (z < -31) continue;
    const o = own[i],
      x = s.ox[i] + (s.x[i] - s.ox[i]) * k,
      v = Math.hypot(s.vx[i], s.vz[i]),
      special = o.r > 2,
      wet =
        (!!stream && z > stream.from + 0.1 && z < stream.to + 0.2) ||
        ponds.some((p) => Math.hypot(x - p.x, z - p.z) < p.r * 0.96);
    if (!waits) o.p += dt * (2.2 + (special && o.r === 7 ? 13 : 9) * Math.min(1, v));
    put({
      x: x + (waits ? Math.sin(time * 1.7 + i) * 0.02 : 0),
      z,
      y: (waits ? Math.max(0, Math.sin(time * 3 + i * 2.4)) * 0.03 : 0) + (o.r === 5 ? 0.22 : 0) - (wet ? 0.16 : 0),
      s: o.s,
      c: waits ? i % 8 : (o.p | 0) % 8,
      r: o.r,
      light: o.light * (special ? 1.06 : 1),
      pale: s.wet[i] && g.l.embers ? -0.42 : 0,
      shade: wet ? 0.01 : z > front || o.r === 6 ? 0.45 : special ? 0.02 : 0,
    });
    /* the fire can't take a wet one: it hisses, and he walks on */
    if (s.wet[i] && steam < 3 && !waits && Math.random() < dt * 5)
      for (const f of fires)
        if (Math.hypot(x - f.x, z - f.z) < f.r) {
          steam++;
          snd.play("hiss", 0.16, { gap: 0.22, rate: rr(1.2, 1.7), pan: x / 9 });
          bit({
            x,
            y: 1,
            z,
            vx: rr(-0.3, 0.3),
            vy: rr(1.4, 2.4),
            life: 0.8,
            s: 0.26,
            grow: 0.7,
            c: [0.93, 0.96, 1],
            al: 0.5,
          });
        }
    /* white water around their legs */
    if (wet && foam < 170 && !waits) {
      foam++;
      soft.add(
        x,
        0.02,
        z + 0.42,
        0.42 + 0.07 * Math.sin(time * 9 + i),
        [0.8, 0.93, 0.96],
        z > front - 1.2 ? 0.5 : 0.1,
        0.15,
      );
    }
  }
};
const wood = (dt: number, rises: boolean) => {
  for (const q of look) {
    const p = q.p;
    if (!p.up) {
      if (!q.down)
        for (let n = 0; n < 4; n++)
          bit({
            x: q.x,
            y: rr(0.3, 1.5),
            z: q.z,
            vx: rr(-3, 3),
            vy: rr(1, 5),
            vz: rr(0, 4),
            g: 11,
            life: rr(0.5, 0.9),
            s: rr(0.06, 0.13),
            c: [0.42, 0.25, 0.12],
          });
      if (!q.down) {
        snd.play("crash", 0.6, { gap: 0.25, rate: rr(0.9, 1.15) });
        shake = Math.max(shake, 0.2);
      }
      q.down += dt + 1e-4;
      if (q.down > 1.6) continue;
      const w = Math.min(1, q.down / 0.35);
      put({
        x: q.x,
        z: q.z + w * 0.5,
        s: q.s,
        c: q.c,
        r: 3,
        turn: (q.x > 0 ? -1 : 1) * w * w * 1.45,
        light: 0.9,
        al: Math.min(1, (1.6 - q.down) * 2),
        shade: 0.2,
      });
      continue;
    }
    if (rises) q.up += dt;
    if (q.up < 0) continue;
    const e = 1 - (1 - Math.min(1, q.up / 0.16)) ** 3,
      load = Math.min(1, p.load / 22),
      hurt = 1 - p.hp / p.full;
    put({
      x: q.x + (load > 0.3 ? Math.sin(time * 34 + q.x * 9) * 0.03 * load : 0),
      z: q.z,
      y: (e - 1) * 1.4,
      s: q.s,
      c: q.c,
      r: 3,
      turn: q.turn + Math.sin(q.x * 31) * 0.22 * hurt,
      light: 1 - 0.35 * hurt,
      shade: 0.4,
    });
    if (hurt > 0.35 && Math.random() < dt * 5 * hurt)
      bit({ x: q.x, y: 1.4, z: q.z, vx: rr(-1, 1), vy: 2, vz: 1, g: 9, life: 0.5, s: 0.05, c: [0.6, 0.4, 0.2] });
  }
};
/** The wall under the finger, stake by stake. */
const stroke = (raw: Stroke, l: Game["l"]) => {
  const { stream } = l,
    none = holes(l);
  let d = 0,
    n = 0;
  raw.seen ??= [];
  for (let i = 1; i < raw.length; i++) {
    const [ax, az] = raw[i - 1],
      [bx, bz] = raw[i],
      q = Math.hypot(bx - ax, bz - az);
    while (d < q) {
      const x = ax + ((bx - ax) * d) / q,
        z = az + ((bz - az) * d) / q;
      raw.seen[n] ??= time;
      const a = Math.min(1, (time - raw.seen[n]) / 0.16);
      if ((!stream || z < stream.from || z > stream.to) && !none.some((f) => Math.hypot(x - f.x, z - f.z) < f.r))
        put({
          x,
          z,
          y: -((1 - a) ** 3) * 1.4,
          s: 1.14 + ((n * 13) % 9) / 40,
          c: (n * 7) % 6,
          r: 3,
          turn: Math.sin(n * 5.1) * 0.05,
          light: 1 + (1 - a) * 0.9,
          pale: (1 - a) * 0.6,
          shade: 0.4 * a,
          al: a > 0 ? 1 : 0,
        });
      n++;
      d += 0.21;
    }
    d -= q;
  }
  const [x, z] = raw.at(-1)!;
  soft.add(x, 0.8, z, 0.9 + Math.sin(time * 40) * 0.12, [1, 0.62, 0.18], 0.7);
  soft.add(x, 0.9, z, 0.35, [1, 0.95, 0.7], 0.9);
};
const fallen = (dt: number) => {
  for (const f of falls) {
    f.t += dt;
    const o = own[f.i],
      w = Math.min(1, f.t / 0.34);
    put({
      x: f.x + f.vx * w * 0.6,
      z: f.z - w * 0.35,
      y: Math.sin(w * Math.PI) * 0.3,
      s: o.s * (2.8 / 1.95),
      c: f.t < 0.09 ? 8 : f.t < 0.2 ? 9 : f.t < 0.34 ? 10 : 11,
      r: o.r,
      light: o.light * (f.burnt ? 0.35 : 1),
      pale: f.burnt ? 0 : Math.max(0, 0.85 - f.t * 3),
      shade: 0.3,
      al: Math.min(1, (0.7 - f.t) * 4),
    });
  }
  falls = falls.filter((f) => f.t < 0.7);
  for (const f of runners) {
    f.t += dt;
    f.z += dt * 5;
    put({ x: f.x, z: f.z, s: 1.15, c: ((time * 14) | 0) % 8, r: 0, shade: 0.45 });
    if (f.z <= 8.2) continue;
    f.t = 9;
    shake = Math.max(shake, 0.15);
    snd.play("knock", 0.7, { gap: 0.08 });
    knock();
    for (let n = 0; n < 6; n++)
      bit({
        x: f.x,
        y: 0.6,
        z: 8.4,
        vx: rr(-2, 2),
        vy: rr(1, 3),
        life: 0.5,
        s: 0.3,
        grow: 0.6,
        c: [0.75, 0.68, 0.55],
        al: 0.5,
      });
  }
  runners = runners.filter((f) => f.t < 8);
};
/** One fighter, wherever he stands or is carried. */
const body = (g: Game, u: Pick<Fighter, "kind" | "rank">, x: number, z: number, q: number, al = 1, k = 1) => {
  const n = u.rank,
    s = k * [0, 1, 1.13, 1.27][n];
  if (u.kind === "dragon") {
    const breathes = g.fire.some((f) => f.q === q);
    drakes.push({
      x: x + (breathes ? Math.sin(time * 40) * 0.03 : 0),
      z: z + 0.1,
      y: 0.25 + Math.sin(time * 2.6) * 0.14,
      s: (0.74 + (breathes ? 0.05 : 0) + Math.sin(time * 2.6 + 0.6) * 0.012) * s,
      c: n - 1,
      r: 0,
      al,
      shade: 0.35,
      light: 1.08,
      turn: Math.sin(time * 1.3) * 0.03,
    });
  } else if (u.kind === "drummer")
    put({
      x,
      z: z + 0.35,
      s: 1.28 * s,
      c: (n === 1 ? 8 : n * 2) + (((time * (5 + n)) | 0) % 2),
      r: n === 1 ? 3 : 4,
      light: 1.1,
      shade: 0.45,
      al,
    });
  else {
    const b = bow[q] ?? 9;
    put({
      x,
      z: z + 0.35,
      y: b < 0.12 ? 0.03 : 0,
      s: 1.28 * s,
      c: (n === 1 ? 6 : n * 2 - 4) + (b < 0.18 ? 1 : 0),
      r: n === 1 ? 3 : 4,
      light: 1.1,
      shade: 0.45,
      al,
      turn: b < 0.1 ? 0.03 : 0,
    });
  }
  for (let i = 0; i < (n > 1 ? n : 0); i++)
    marks.push({ x: x + (i - (n - 1) / 2) * 0.42, y: 0.1, z: z + 1, s: 0.4, c: 0, r: 0 });
};
export const squareAt = (x: number, z: number) =>
  SQUARES.findIndex((q) => Math.abs(q.x - x) < 1.05 && Math.abs(q.z - z) < 1);
/** May whoever is held be let go on this square? 2: somebody rises there. */
export const goes = (g: Game, h: Held, q: number) =>
  h.card ? lands(g, h.card, q) : q === h.from || !open(g, q) ? 0 : fits(g.on[h.from], g.on[q]) ? 2 : 1;
const fighters = ({ g, held, mode }: Scene, dt: number, before: boolean) => {
  const over = held?.out ? squareAt(held.x, held.z) : -1,
    away = (q: number) => held?.from === q && Math.hypot(held.x - SQUARES[q].x, held.z - SQUARES[q].z) > 0.6,
    arrow = (x: number, z: number, big = 1) =>
      marks.push({ x, y: 2.5 + Math.sin(time * 6) * 0.14, z, s: 0.75 * big, c: 1, r: 0 });
  glow.forEach((u, q) => {
    const f = held ? goes(g, held, q) : 0;
    u.set(f ? (q === over ? 2.6 : f === 2 ? 2 : 1.3) : g.on[q] ? 1 : 0);
  });
  g.on.forEach((u, q) => {
    if (!u || away(q)) return;
    const { x, z } = SQUARES[q],
      w = rose[q];
    let k = 1;
    if (w && (w.t += dt) < RISE) {
      /* the other one goes over to him, then light, and he is bigger */
      const e = w.t / RISE,
        a = Math.min(1, w.t / 0.2),
        l = Math.sin(Math.min(1, e * 1.1) * Math.PI);
      if (w.from && a < 1)
        body(
          g,
          { kind: w.kind, rank: w.rank - 1 },
          w.from.x + (x - w.from.x) * a,
          w.from.z + (z - w.from.z) * a,
          -1,
          1 - a * 0.5,
        );
      k = e < 0.3 ? 0.8 + e * 1.4 : 1.22 - Math.min(1, (e - 0.3) / 0.3) * 0.22;
      soft.add(x, 0.05, z + 0.5, 1.25, [1, 0.86, 0.45], 0.55 * l, 0.8);
      soft.add(x, 0.1, z + 0.3, 0.75, [1, 0.93, 0.65], 0.26 * l, 0.9, 0, 3, 0);
      marks.push({ x, y: 1.6 + e * 2, z, s: 0.95, c: 1, r: 0, al: Math.min(1, (1 - e) * 3) });
    } else if (u.rank > 1)
      soft.add(
        x,
        0.05,
        z + 0.55,
        1 + 0.05 * Math.sin(time * 3 + q),
        u.rank === 3 ? [1, 0.8, 0.3] : [0.75, 0.85, 1],
        0.24,
        0.9,
      );
    body(g, u, x, z, q, 1, k);
  });
  if (held?.out) {
    const u = held.card ? { kind: held.card, rank: 1 } : g.on[held.from];
    if (u && (held.card || away(held.from))) body(g, u, held.x, held.z, -1, 0.9);
    SQUARES.forEach((q, i) => goes(g, held, i) === 2 && arrow(q.x, q.z, i === over ? 1.3 : 1));
  } else if (mode === "fight" && !g.over && !before && g.on.every((u, q) => u || !open(g, q)))
    for (let a = 0; a < 10; a++) if (g.on.some((o) => fits(g.on[a], o))) arrow(SQUARES[a].x, SQUARES[a].z, 0.7);
};
const TRAIL = [0, 0.07, 0.1, 0.12],
  LIGHT: RGB[] = [
    [0, 0, 0],
    [1, 0.88, 0.5],
    [0.85, 0.95, 1],
    [1, 0.5, 0.1],
  ],
  /** Red outside, nearly white inside: how many, how wide, colour, how strong, how much it shines. */
  FLAMES: [number, number, RGB, number, number][] = [
    [22, 1, [0.86, 0.2, 0.03], 0.62, 0.1],
    [22, 0.7, [1, 0.5, 0.06], 0.72, 0.2],
    [14, 0.36, [1, 0.88, 0.48], 0.8, 0.5],
  ];
/** The fires on the ground: tongues that rise from the coals, wide and red below, thin and yellow above. */
const campfires = (g: Game, dt: number) => {
  g.l.embers?.forEach((f, n) => {
    if (!burning(g, n)) return;
    const up = (flare[n] = Math.max(0, flare[n] - dt * 4)),
      many = quality.less > 1 ? 11 : 18;
    soft.add(f.x, 0.05, f.z, f.r * 1.9, [1, 0.42, 0.08], 0.26 + 0.12 * up + 0.04 * Math.sin(time * 9), 1);
    for (let i = 0; i < many; i++) {
      const a = i * 2.4 + n,
        d = f.r * 0.78 * Math.sqrt((i + 0.5) / many),
        t = (time * (1.5 + (i % 5) * 0.17) + i * 0.37) % 1,
        s = f.r * (0.36 - 0.22 * t) * (1 + 0.25 * up),
        high = (0.15 + t * (1.15 - 0.55 * (d / f.r))) * (1 + 0.45 * up);
      soft.add(
        f.x + Math.cos(a) * d * (1 - t * 0.35) + Math.sin(time * 7 + i) * 0.06,
        high,
        f.z + Math.sin(a) * d * (1 - t * 0.35),
        s,
        t < 0.3 ? [1, 0.82, 0.36] : t < 0.62 ? [1, 0.5, 0.08] : [0.88, 0.22, 0.04],
        0.62 * (1 - t * t),
        0.45,
        0,
        s * 0.9,
        0,
      );
    }
    if (Math.random() < dt * 5)
      bit({
        x: f.x + rr(-0.6, 0.6),
        y: 0.8,
        z: f.z,
        vx: rr(-0.4, 0.4),
        vy: rr(1.5, 3),
        life: rr(0.6, 1.1),
        s: 0.045,
        c: [1, 0.6, 0.15],
        k: 0.9,
        line: true,
      });
  });
};
const air = ({ g, rest }: Scene, dt: number) => {
  const { s } = g;
  campfires(g, dt);
  for (const a of g.air) {
    const q = 1 - (a.t - rest) / 0.35,
      way = (e: number) => [
        a.x + 0.12 + (s.x[a.i] - a.x) * e,
        1.6 - 0.5 * e + Math.sin(e * Math.PI) * 0.8,
        a.z - 0.6 + (s.z[a.i] + 0.9 - a.z) * e,
      ],
      h = way(Math.min(1, q)),
      b = way(Math.max(0, q - 0.28)),
      n = a.rank;
    soft.add(
      b[0],
      b[1],
      b[2],
      TRAIL[n],
      LIGHT[n],
      n === 1 ? 0.75 : 0.95,
      n === 3 ? 0.5 : 1,
      h[0] - b[0],
      h[1] - b[1],
      h[2] - b[2],
    );
    if (n === 3) soft.add(h[0], h[1], h[2], 0.26, [1, 0.8, 0.35], 0.9, 0.6);
  }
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
  for (const f of g.fire) {
    const from = 1.7,
      far = Math.max(from + 0.4, 2 + f.t * 9),
      end = Math.min(1, (1.6 - f.t) * 3.2),
      tail = Math.max(0, f.t - 1.05) * 14;
    for (const [many, wide, c, al, k] of FLAMES) {
      const n = quality.less > 1 ? Math.round(many * 0.55) : many;
      for (let i = 0; i < n; i++) {
        const d = from + ((far - from) * (i + Math.random())) / n;
        if (d < from + tail) continue;
        const w = (0.16 + d * 0.085) * wide,
          off = rr(-w, w),
          z = 0.2 + d * 0.055 * (0.6 + wide);
        soft.add(
          f.x + f.dx * d + f.dz * off,
          1.75 - 1.25 * Math.min(1, d / 6) + rr(0, 0.35),
          f.z + f.dz * d - f.dx * off,
          z,
          c,
          al * end,
          k,
          f.dx * z * 1.2,
          0,
          f.dz * z * 1.2,
        );
      }
    }
    for (let i = 0; i < 2; i++)
      if (Math.random() < dt * 60)
        bit({
          x: f.x + f.dx * far * 0.9 + rr(-0.7, 0.7),
          y: 0.6,
          z: f.z + f.dz * far * 0.9,
          vx: rr(-1.2, 1.2),
          vy: rr(1.5, 4),
          vz: rr(-1, 1),
          life: rr(0.4, 0.8),
          s: 0.06,
          c: [1, 0.6, 0.15],
          k: 0.9,
          line: true,
        });
    if (f.t > 0.9 && Math.random() < dt * 16)
      bit({
        x: f.x + f.dx * rr(5, far),
        y: 0.7,
        z: f.z + f.dz * rr(5, far),
        vx: rr(-0.5, 0.5),
        vy: 1.4,
        life: 1.3,
        s: 0.5,
        grow: 1,
        c: [0.2, 0.17, 0.15],
        al: 0.3,
      });
  }
};
/** before: somebody has merged already in this fight, so nobody needs to be shown how. see: also paint it. */
export const draw = (sc: Scene, dt: number, before = false, see = true) => {
  time += dt;
  list.length = drakes.length = marks.length = used = 0;
  soft.clear();
  for (const r of rocks) put(r);
  crowd(sc, dt);
  wood(dt, true);
  if (sc.raw && sc.raw.length) stroke(sc.raw, sc.g.l);
  fallen(dt);
  fighters(sc, dt, before);
  air(sc, dt);
  signs(marks);
  fly(dt, sc.purse);
  for (let q = 0; q < 10; q++) bow[q] += dt;
  men(list);
  dragons(drakes);
  soft.done();
  flow(time);
  shake = Math.max(0, shake - dt);
  cam.position.x = shake && !still ? Math.sin(time * 71) * shake * 0.35 : 0;
  cam.updateMatrixWorld();
  if (see) ren.render(scene, cam);
};
/** Where a finger may draw: from hedge to hedge, and not among those who wait. */
export const clip = (x: number, z: number): Point => {
  const h = HALF(z) + 0.35;
  return [Math.max(-h, Math.min(h, x)), Math.max(-26, Math.min(1.6, z))];
};
export const info = ren.info;
export { T };
