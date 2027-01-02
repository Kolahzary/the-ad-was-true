// The river: the fish, the net, and what gets in its way. No page needed.
import type { Camp, Fish } from "./camp.ts";
import { FAR, ICE, LEFT, RIGHT, clamp, far, mix, type Spot } from "./places.ts";

/** One knot of the net every so many metres. */
const NEXT = 0.4;
/** How far out the water is free of ice. */
export const beachOf = (c: Camp) => (c.own.has("ice") ? FAR : ICE);

/* ---------- fish ---------- */
/** A new fish. `any`: somewhere in the river, otherwise it comes from the right. */
export const spawn = (c: Camp, f: Partial<Fish> = {}, any = false): Fish => {
  const r = c.rnd,
    open = c.own.has("ice"),
    deep = open && r() < 0.5,
    red = open && r() < c.day.red;
  return Object.assign(f, {
    red,
    x: any ? -9.5 + r() * 31 : 20 + r() * 4,
    z: deep ? ICE - r() * 7.6 : -0.9 - r() * 7,
    a: Math.PI + (r() - 0.5) * 2,
    v: 0.45 + r() * 0.7,
    ph: r() * 6.28,
    s: red ? 1.4 + r() * 0.3 : 0.8 + r() * 0.35,
    y: 0,
    jump: 0,
    roll: (r() - 0.5) * 2.1,
    caught: false,
    school: false,
    fall: 0,
    fx: 0,
    fz: 0,
    tx: 0,
    tz: 0,
    heap: r(),
  }) as Fish;
};
/** A big shoal, close together, that swims through once. */
const school = (c: Camp) => {
  const r = c.rnd,
    z = c.own.has("ice") ? -4 - r() * 3.5 : -4.2;
  for (let i = 0; i < 170; i++) {
    const f = spawn(c),
      a = r() * 6.28,
      d = Math.sqrt(r());
    Object.assign(f, { x: 17 + Math.cos(a) * d * 3.4, z: z + Math.sin(a) * d * 1.9, a: Math.PI, v: 1.35 + r() * 0.12 });
    f.school = true;
    c.shoal.push(f);
  }
  c.ev.push({ e: "shoal" });
};
/** So many pieces is the old one worth, and so many seconds before a shoal the gulls are there. */
export const OLD = 40,
  GULLS = 6;
export const worth = (f: Fish) => (f.old ? OLD : f.red ? 3 : 1);
/** What only some days have: the little ones, the jellyfish and the old one. */
export const settle = (c: Camp) => {
  const { day, rnd } = c;
  for (const [x, z, n] of day.little ?? [])
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28,
        d = Math.sqrt(rnd());
      c.shoal.push(
        Object.assign(spawn(c), {
          red: false,
          small: true,
          home: { x, z },
          x: x + Math.cos(a) * d * 1.7,
          z: z + Math.sin(a) * d * 1.1,
          s: 0.42 + rnd() * 0.12,
          v: 0.5 + rnd() * 0.3,
        }),
      );
    }
  for (let i = 0; i < (day.jelly ?? 0); i++)
    /* two swarms, and clear water between them */
    c.jelly.push({
      x: -2 + (i % 2) * 12 + (i >> 1) * 1.5,
      z: -2.8 - ((i * 2.3) % 6.4),
      ph: rnd() * 6.28,
      hit: false,
    });
  if (day.old) c.shoal.push(older(c, {}));
};
export const older = (c: Camp, f: Partial<Fish>): Fish =>
  Object.assign(spawn(c, f), { red: false, old: true, s: 4.2, v: 1.1, x: 12, z: beachOf(c) * 0.62, a: Math.PI });
/** The gulls circle where the next shoal comes up. It feeds there for a while, and then swims off. */
const feed = (c: Camp, dt: number) => {
  const w = c.day.gulls;
  if (!w) return;
  const g = c.gulls;
  const before = g.t;
  g.t -= dt;
  if (before > GULLS && g.t <= GULLS) c.ev.push({ e: "gulls", x: g.x, z: g.z });
  if (g.t > 0) return;
  if (!g.up) {
    g.up = true;
    for (let i = 0; i < w.n; i++) {
      const a = c.rnd() * 6.28,
        d = Math.sqrt(c.rnd());
      c.shoal.push(
        Object.assign(spawn(c), {
          x: g.x + Math.cos(a) * d * 2.1,
          z: g.z + Math.sin(a) * d * 1.5,
          home: { x: g.x, z: g.z },
          stay: w.stay,
          school: true,
          v: 0.9 + c.rnd() * 0.4,
        }),
      );
    }
    c.ev.push({ e: "shoal", x: g.x, z: g.z });
  }
  if (g.t > -w.stay) return;
  const [x, z] = w.at[++g.i % w.at.length];
  Object.assign(g, { x, z, up: false, t: w.every - w.stay });
};

/** The way to turn from one direction to another, the short way round. */
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const swim = (c: Camp, dt: number) => {
  const { net, you, day, rnd } = c,
    out = net.mode === "out",
    end = beachOf(c),
    night = day.light === "night",
    stream = day.stream ?? 0;
  if (day.shoal && (c.next -= dt) <= 0) {
    c.next = day.shoal;
    school(c);
  }
  feed(c, dt);
  for (const j of c.jelly) {
    j.x -= dt * 0.42;
    j.ph += dt * 1.7;
    if (j.x < -11) j.x += 24;
  }
  let a = 99,
    b = -99,
    top = 99;
  if (out)
    for (const p of net.pts) {
      a = Math.min(a, p.x);
      b = Math.max(b, p.x);
      top = Math.min(top, p.z);
    }
  let gone = false;
  for (const f of c.shoal) {
    if (f.caught) continue;
    if (f.fall) {
      f.fall += dt;
      f.x -= dt * 2;
      f.y -= f.fall * 9 * dt;
      if (f.y < -9) {
        if (f.school) gone = true;
        else if (f.old) older(c, f);
        else spawn(c, f);
      }
      continue;
    }
    let to = f.school
        ? Math.PI + Math.sin(c.t * 0.8 + f.z) * 0.25
        : Math.PI + Math.sin(c.t * 0.35 + f.ph) * 1.1 + Math.sin(f.x * 0.6 + f.z) * 0.5,
      v = f.v;
    if (f.home && (f.stay ?? 1) > 0) {
      /* round and round in their cloud */
      const dx = f.x - f.home.x,
        dz = f.z - f.home.z;
      to = Math.atan2(dz, dx) + (Math.hypot(dx, dz * 1.3) > (f.small ? 0.4 : 0.6) + f.ph * 0.22 ? 2.6 : 1.2);
      if (f.stay) f.stay -= dt;
    } else if (f.stay) v = 2.1;
    if (f.z > -0.95) to = -2.2;
    else if (f.z < end + 0.6) to = 2.2;
    if (out) {
      const dx = f.x - you.x,
        dz = f.z - you.z,
        d = dx * dx + dz * dz;
      if (night) {
        /* to the light, and round it */
        if (d < 34) {
          to = Math.atan2(-dz, -dx) + (d < 1.8 ? 1.7 : 0);
          v = d < 1.8 ? 1.4 : 2.7;
        }
      } else if (f.old && d < 12) {
        /* it says so, but not all the time */
        if (f.fled === undefined || c.t > f.fled) c.ev.push({ e: "saw", x: f.x, z: f.z });
        f.fled = c.t + 12;
        /* it has seen many nets */
        to = Math.atan2(dz, dx);
        v = 5.4;
      } else if (d < (f.old ? 0 : 1.5)) {
        to = Math.atan2(dz, dx);
        v = 3;
      }
    }
    for (const s of c.seals) {
      const dx = f.x - s.x,
        dz = f.z - s.z;
      if (dx * dx + dz * dz < 2.4) {
        to = Math.atan2(dz, dx);
        v = 2.6;
      }
    }
    f.a += turn(f.a, to) * Math.min(1, dt * (v > 2 ? 10 : 1.6));
    f.x += (Math.cos(f.a) * v - stream * 0.55) * dt;
    f.z = clamp(f.z + Math.sin(f.a) * v * dt, end + 0.3, -0.5);
    /* the net is a wall for them */
    if (out && f.x > a - 0.5 && f.x < b + 0.5 && f.z > top - 0.5)
      for (const p of net.pts) {
        const x = f.x - p.x,
          z = f.z - p.z,
          d = x * x + z * z;
        if (d < 0.12 && d > 1e-6) {
          const s = 0.346 / Math.sqrt(d);
          f.x = p.x + x * s;
          f.z = p.z + z * s;
          f.a = Math.atan2(z, x);
          break;
        }
      }
    for (const s of c.stones) push(f, s, s.r + 0.15);
    if (f.jump > 0) {
      f.jump = Math.max(0, f.jump - dt * 1.5);
      f.y = Math.sin(f.jump * Math.PI) * 0.85;
      if (!f.jump) c.ev.push({ e: "drops", x: f.x, z: f.z, n: 5, f: 0.6 });
    } else if (rnd() < dt * 0.006) {
      f.jump = 1;
      c.ev.push({ e: "drops", x: f.x, z: f.z, n: 4, f: 0.5 });
    }
    if (f.old) f.x = clamp(f.x, -8.6, 14);
    else if (f.x < -9.9) f.fall = 0.01;
  }
  if (gone) c.shoal = c.shoal.filter((f) => !(f.school && f.y < -9));
};

/* ---------- stones, ice and seals ---------- */
const push = (p: Spot, s: Spot, r: number) => {
  const x = p.x - s.x,
    z = p.z - s.z,
    d = x * x + z * z;
  if (d >= r * r) return false;
  const k = r / (Math.sqrt(d) || 1);
  p.x = s.x + (d ? x : 1) * k;
  p.z = s.z + z * k;
  return true;
};
export const drift = (c: Camp, dt: number) => {
  for (const s of c.stones) {
    if (!s.v) continue;
    s.x -= s.v * dt;
    if (s.x < -11.5) {
      s.x = 15 + c.rnd() * 7;
      s.z = -2.6 - c.rnd() * 9;
    }
  }
  const out = c.net.mode === "out",
    loop = out && c.net.pts.length > 5 ? loopOf(c) : null;
  /* what would spoil the catch lights up while there is still time to go round it */
  for (const s of c.stones) s.hit = !s.v && !!loop && inside(s.x, s.z, loop);
  for (const j of c.jelly) j.hit = !!loop && inside(j.x, j.z, loop);
  for (const s of c.seals) {
    s.hit = !!loop && inside(s.x, s.z, loop);
    s.flee = Math.max(0, s.flee - dt);
    let to = Math.atan2(s.tz - s.z, s.tx - s.x);
    if (Math.hypot(s.tx - s.x, s.tz - s.z) < 0.8 || (s.wait -= dt) < 0) {
      s.tx = -7 + c.rnd() * 15;
      s.tz = -2.4 - c.rnd() * 9;
      s.wait = 6;
    }
    if (out && far(s, c.you) < 1.7) to = Math.atan2(s.z - c.you.z, s.x - c.you.x);
    s.a += turn(s.a, to) * Math.min(1, dt * 2.2);
    const v = s.flee ? 5 : 1.5;
    s.x = clamp(s.x + Math.cos(s.a) * v * dt, -8.4, 12);
    s.z = clamp(s.z + Math.sin(s.a) * v * dt, FAR + 1.4, -1.5);
    for (const q of c.stones) push(s, q, q.r + 0.6);
  }
};

/* ---------- the net ---------- */
export const measure = (c: Camp) => {
  const p = c.net.pts;
  let l = 0;
  for (let i = 1; i < p.length; i++) l += far(p[i], p[i - 1]);
  return l + (p.length ? far(p[p.length - 1], c.you) : 0);
};
/** Is this place inside these corners? */
export const inside = (x: number, z: number, p: Spot[]) => {
  let is = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i].z > z !== p[j].z > z && x < ((p[j].x - p[i].x) * (z - p[i].z)) / (p[j].z - p[i].z) + p[i].x) is = !is;
  return is;
};
/** The loop as it would be if it were closed now. */
export const loopOf = (c: Camp): Spot[] => [...c.net.pts, { x: c.you.x, z: c.you.z }, { x: RIGHT.x, z: 0 }];

export const take = (c: Camp) => {
  const { net, you } = c;
  net.mode = "out";
  net.pts = [{ ...LEFT }];
  net.away = net.hung = false;
  net.ate = net.leg = net.small = net.stung = 0;
  Object.assign(you, { hop: 1, x: -5.4, z: -0.75, vx: -1, vz: -2 });
  c.ev.push({ e: "dive", x: you.x, z: you.z });
};
export const drop = (c: Camp) => {
  c.net.mode = "idle";
  c.net.pts = [];
  c.net.long = c.net.tight = c.net.loop = 0;
};
/** You swim, and the net comes out behind you. */
export const pull = (c: Camp, dt: number) => {
  const { net, you } = c,
    p = net.pts,
    last = p[p.length - 1];
  if (far(last, you) > NEXT && measure(c) < net.max)
    p.push({ x: mix(last.x, you.x, 0.92), z: mix(last.z, you.z, 0.92) });
  /* swim back over your own net and that part comes in again */
  for (let i = 1; i < p.length - 6; i++)
    if (far(p[i], you) < 0.42) {
      p.length = i + 1;
      break;
    }
  const k = Math.min(1, dt * 1.6),
    stream = (c.day.stream ?? 0) * 0.3 * dt;
  for (let i = 1; i < p.length - 1; i++) {
    p[i].x += ((p[i - 1].x + p[i + 1].x) / 2 - p[i].x) * k - stream;
    p[i].z = Math.min(-0.12, p[i].z + ((p[i - 1].z + p[i + 1].z) / 2 - p[i].z) * k);
    for (const s of c.stones) push(p[i], s, s.r + 0.1);
  }
  net.long = measure(c);
  const over = net.long >= net.max - 0.05;
  net.tight += ((over ? 1 : 0) - net.tight) * Math.min(1, dt * 9);
  if (!over) return;
  /* all of it is out: the loop follows your hand */
  const rest = net.max / p.length,
    n = p.length,
    hold = (q: Spot, to: Spot) => {
      const d = far(q, to);
      if (d <= rest) return;
      q.x = to.x + ((q.x - to.x) * rest) / d;
      q.z = Math.min(-0.12, to.z + ((q.z - to.z) * rest) / d);
    };
  for (let k = 0; k < 5; k++) {
    for (let i = n - 1; i > 0; i--) hold(p[i], i === n - 1 ? you : p[i + 1]);
    for (let i = 1; i < n; i++) hold(p[i], p[i - 1]);
  }
  const e = p[n - 1],
    d = far(e, you);
  if (d > rest * 1.02) {
    you.x = e.x + ((you.x - e.x) * rest) / d;
    you.z = e.z + ((you.z - e.z) * rest) / d;
  }
};
/** The other post: what is inside now is the catch. */
export const close = (c: Camp) => {
  const { net, you, rnd } = c,
    loop = loopOf(c);
  net.mode = "haul";
  net.t = 0;
  net.pts.push({ x: RIGHT.x, z: RIGHT.z });
  net.from = net.pts.map((q) => ({ ...q }));
  net.tight = net.ate = 0;
  net.hung = c.stones.some((s) => !s.v && inside(s.x, s.z, loop));
  let got = c.shoal.filter((f) => !f.fall && !f.small && inside(f.x, f.z, loop));
  if (net.hung) got = got.filter((_, i) => i % 2);
  /* the little ones go back, but as long as they are in the net nobody else has room there */
  net.small = c.shoal.filter((f) => f.small && inside(f.x, f.z, loop)).length;
  if (net.small) got = got.slice(net.small);
  net.stung = c.jelly.filter((j) => inside(j.x, j.z, loop)).length;
  for (let i = 0; i < net.stung; i++) got = got.filter((_, i) => i % 2);
  for (const s of c.seals)
    if (inside(s.x, s.z, loop)) {
      const n = Math.round(got.length / 3);
      net.ate += n;
      for (const f of got.splice(0, n)) {
        if (f.school) f.fall = 99;
        else spawn(c, f);
      }
      s.flee = 2.5;
      s.hit = false;
      Object.assign(s, { tx: 9, tz: -10, wait: 6 });
      c.ev.push({ e: "drops", x: s.x, z: s.z, n: 26, f: 1.2 });
    }
  c.shoal = c.shoal.filter((f) => f.fall !== 99);
  for (const f of got)
    Object.assign(f, {
      caught: true,
      fx: f.x,
      fz: f.z,
      tx: -3.9 + rnd() * 3.8,
      tz: 0.65 + rnd() * 0.9,
      heap: rnd(),
    });
  net.catch = got;
  net.n = got.length;
  net.each = Math.max(45, net.n / 1.5);
  net.due = net.lost = 0;
  c.hauls++;
  Object.assign(you, { hop: 1, x: 1.35, z: 1.5, vx: 0, vz: 0 });
  c.ev.push({
    e: "close",
    x: RIGHT.x,
    z: -0.6,
    n: net.n,
    ate: net.ate,
    hung: net.hung,
    small: net.small,
    stung: net.stung,
    old: got.some((f) => f.old),
  });
};
/** What a fish is worth, and how it lies in the net while that comes in. Returns those that are ready to be cut. */
export const haul = (c: Camp, dt: number): Fish[] => {
  const { net } = c;
  net.t += dt;
  const u = clamp(net.t / 1.5, 0, 1),
    k = u * u * (3 - 2 * u);
  net.pts.forEach((p, i) => {
    const f = net.from[i];
    if (!i || i === net.pts.length - 1) return;
    p.z = mix(f.z, 0.1, k);
    p.x = mix(f.x, clamp(f.x, -4.7, 0.7), k);
  });
  for (const f of net.catch) {
    f.x = mix(f.fx, f.tx, k);
    f.z = mix(f.fz, f.tz, k * k);
    const over = clamp((f.z + 1.2) / 1.6, 0, 1);
    f.y = over * (0.75 + f.heap * Math.min(1.2, net.n / 70)) + k * Math.abs(Math.sin(f.ph + net.t * 13)) * 0.35;
    f.a += Math.sin(f.ph + net.t * 21) * dt * 9;
    if (c.rnd() < dt * 0.9 && k < 0.8) c.ev.push({ e: "drops", x: f.x, z: f.z, n: 2, f: 0.7 });
  }
  if (u < 1) return [];
  net.due += dt * net.each;
  const n = Math.min(Math.floor(net.due), net.catch.length);
  net.due -= n;
  return n ? net.catch.splice(-n) : [];
};
