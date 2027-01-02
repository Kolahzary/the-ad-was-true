// The sea and everybody who lives in it. One unit is one tile. The same moves always give the same swim.
export interface Plan {
  id: string;
  name: string;
  /** Who chased you, and is lunch in the end. */
  foe: string;
  first: string;
  map: string[];
  /** How big the hunters are: A is the one with the name. */
  hunters: Record<string, number>;
  start?: number;
  /** Nets that go to and fro: from tile, to tile, top, bottom, seconds. */
  nets?: [number, number, number, number, number][];
}
/** How wide you are at every size, in tiles. Up to 2 fits through a gap of one tile, up to 5 through two. */
export const R = [0.16, 0.3, 0.41, 0.56, 0.74, 0.93, 1.16];
export const SPEED = [1, 4.3, 4.2, 4.05, 3.9, 3.8, 3.7];
/** Points until the next size. */
export const NEED = [0, 6, 12, 22, 36, 60, 999];
const WORTH = [1, 2, 4, 7, 12, 20, 30];
export const HEARTS = 3;
export type Kind = "bug" | "fish" | "spike" | "hunter" | "shark" | "jelly" | "urchin" | "turtle" | "octopus";
export interface Fish {
  kind: Kind;
  size: number;
  x: number;
  y: number;
  /** Where it looks. */
  a: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
  tx: number;
  ty: number;
  /** calm, hunt (sees you), lost (looks for you), tired, sleep, bleh (has spat you out), gone. */
  mood: "calm" | "hunt" | "lost" | "tired" | "sleep" | "bleh" | "flee" | "gone";
  t: number;
  n: number;
  boss: boolean;
  /** Hunters: the two ends of their round. */
  ends: [number, number][];
  leg: number;
  wait: number;
}
export interface Sea {
  plan: Plan;
  w: number;
  h: number;
  cells: string[];
  fish: Fish[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  size: number;
  food: number;
  hearts: number;
  safe: number;
  time: number;
  pearl: { x: number; y: number; got: boolean } | null;
  hidden: boolean;
  noise: number;
  seed: number;
  over: "" | "won" | "lost";
  /** Full enough to grow, but the place is too narrow. */
  tight: boolean;
  /** How often somebody has bitten you. */
  bites: number;
  /** The turtle you are under. */
  under: Fish | null;
  /** Black clouds: where, and for how many seconds more. */
  ink: { x: number; y: number; t: number }[];
}
export type Note = {
  t: "eat" | "grow" | "bite" | "sting" | "pearl" | "seen" | "wake" | "won" | "lost" | "net" | "tired" | "tight" | "ink";
  x: number;
  y: number;
  n: number;
  who?: Fish;
  /** In the ink, where nobody sees you: did they come to look for you, or did they only bump into you on their round? */
  dark?: "sought" | "met";
};
const chance = (s: Sea) => {
  s.seed = (Math.imul(s.seed, 1103515245) + 12345) & 0x7fffffff;
  return ((s.seed >> 8) & 0xffff) / 65536;
};
export const cell = (s: Sea, x: number, y: number) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  return i < 0 || j < 0 || i >= s.w || j >= s.h ? "#" : s.cells[j][i];
};
export const begin = (plan: Plan, seed = 7, hearts = HEARTS): Sea => {
  const s: Sea = {
    plan,
    w: plan.map[0].length,
    h: plan.map.length,
    cells: plan.map.map((r) => r.replace(/[^#k<>^v]/g, " ")),
    fish: [],
    x: 1,
    y: 1,
    vx: 0,
    vy: 0,
    a: 0,
    size: plan.start ?? 1,
    food: 0,
    hearts,
    safe: 2,
    time: 0,
    pearl: null,
    hidden: false,
    noise: 0,
    seed,
    over: "",
    tight: false,
    bites: 0,
    under: null,
    ink: [],
  };
  const at = (c: string): [number, number] | null => {
    for (let j = 0; j < s.h; j++) {
      const i = plan.map[j].indexOf(c);
      if (i >= 0) return [i + 0.5, j + 0.5];
    }
    return null;
  };
  const add = (kind: Kind, size: number, x: number, y: number, o: Partial<Fish> = {}) =>
    s.fish.push({
      kind,
      size,
      x,
      y,
      a: chance(s) < 0.5 ? 0 : Math.PI,
      vx: 0,
      vy: 0,
      hx: x,
      hy: y,
      tx: x,
      ty: y,
      mood: "calm",
      t: chance(s) * 2,
      n: s.fish.length,
      boss: false,
      ends: [],
      leg: 0,
      wait: 0,
      ...o,
    });
  plan.map.forEach((row, j) =>
    [...row].forEach((c, i) => {
      const x = i + 0.5,
        y = j + 0.5;
      if (c === "@") ((s.x = x), (s.y = y));
      else if (c === "*") s.pearl = { x, y, got: false };
      else if (c === "0") add("bug", 0, x, y);
      else if (c >= "1" && c <= "5") add("fish", +c, x, y);
      else if (c === "f") add("spike", 2, x, y);
      else if (c === "j") add("jelly", 9, x, y);
      else if (c === "x") add("urchin", 9, x, y);
      else if (c === "o") add("octopus", 9, x, y, { a: 0, t: 0 });
      else if (c === "Z") add("shark", 6, x, y, { mood: "sleep" });
      else if (c === "T" || c === "U") {
        add("turtle", 9, x, y, { ends: [[x, y], at(c.toLowerCase()) ?? [x, y]], leg: 1, wait: 1 });
      } else if (c >= "A" && c <= "D") {
        const to = at(c.toLowerCase());
        /* somebody as wide as two tiles stands on the line between them */
        add("hunter", plan.hunters[c], x, y, { boss: c === "A", ends: [[x, y], to ?? [x, y]], leg: 1 });
      }
    }),
  );
  return s;
};
/** Keeps a round body out of the rock. */
const push = (s: Sea, x: number, y: number, r: number): [number, number, boolean] => {
  let hit = false;
  for (let k = 0; k < 2; k++) {
    /* the edges are taken before anybody is pushed */
    const j1 = Math.floor(y + r),
      i0 = Math.floor(x - r),
      i1 = Math.floor(x + r);
    for (let j = Math.floor(y - r); j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        if (cell(s, i + 0.5, j + 0.5) !== "#") continue;
        const u = Math.max(i, Math.min(i + 1, x)),
          v = Math.max(j, Math.min(j + 1, y)),
          dx = x - u,
          dy = y - v,
          d = Math.hypot(dx, dy);
        if (d >= r) continue;
        hit = true;
        if (d > 1e-6) ((x = u + (dx / d) * r), (y = v + (dy / d) * r));
        else {
          /* the middle is inside the rock: out by the shortest way */
          const l = x - i,
            q = i + 1 - x,
            t = y - j,
            b = j + 1 - y,
            m = Math.min(l, q, t, b);
          if (m === l) x = i - r;
          else if (m === q) x = i + 1 + r;
          else if (m === t) y = j - r;
          else y = j + 1 + r;
        }
      }
  }
  return [x, y, hit];
};
/** Does it stick in the rock? */
const sticks = (s: Sea, x: number, y: number, r: number) => push(s, x, y, r - 0.04)[2];
/** From here to there, along the rock if need be. Whoever is too wide for a gap stays outside. */
const swim = (s: Sea, x: number, y: number, u: number, v: number, r: number): [number, number, boolean] => {
  const p = push(s, u, v, r);
  if (!sticks(s, p[0], p[1], r)) return p;
  for (const [a, b] of [
    [u, y],
    [x, v],
  ]) {
    const q = push(s, a, b, r);
    if (!sticks(s, q[0], q[1], r)) return [q[0], q[1], true];
  }
  return sticks(s, x, y, r) ? p : [x, y, true];
};
/** Nothing but water between two points? Kelp hides, too. */
export const sees = (s: Sea, x: number, y: number, u: number, v: number) => {
  const n = Math.ceil(Math.hypot(u - x, v - y) * 3);
  for (let i = 1; i < n; i++) if (cell(s, x + ((u - x) * i) / n, y + ((v - y) * i) / n) === "#") return false;
  return true;
};
/** An octopus gets a fright when you come so close, and after that he needs a while. */
export const FRIGHT = 1.25,
  INK = 6,
  REST = 11;
/** How wide a cloud is: it spreads quickly and goes slowly. */
export const cloud = (t: number) => 2.3 * Math.min(1, (INK - t) * 2.5, 0.35 + t * 0.6);
/** Is there ink on the line between two points? */
const black = (s: Sea, x: number, y: number, u: number, v: number) =>
  s.ink.some((c) => {
    const l = (u - x) ** 2 + (v - y) ** 2,
      k = l ? Math.max(0, Math.min(1, ((c.x - x) * (u - x) + (c.y - y) * (v - y)) / l)) : 0;
    return Math.hypot(x + (u - x) * k - c.x, y + (v - y) * k - c.y) < cloud(c.t) * 0.85;
  });
/* ---------- ways through the sea, on a grid of half tiles ---------- */
const ways = new WeakMap<string[], Map<number, Int16Array>>();
let line = new Int32Array(0);
export const flow = (s: Sea, x: number, y: number, r: number) => {
  let m = ways.get(s.plan.map);
  if (!m) ways.set(s.plan.map, (m = new Map()));
  const W = s.w * 2 + 1,
    H = s.h * 2 + 1,
    gi = Math.round(x * 2),
    gj = Math.round(y * 2),
    k = (gj * W + gi) * 200 + Math.round(r * 100),
    old = m.get(k);
  if (old) return old;
  const ok = open(s, r),
    d = new Int16Array(W * H).fill(-1),
    near: number[] = [];
  /* the goal itself may lie a little too close to a rock */
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const n = (gj + b) * W + gi + a;
      if (gi + a >= 0 && gi + a < W && gj + b >= 0 && gj + b < H && ok[n])
        ((d[n] = Math.abs(a) + Math.abs(b)), near.push(n));
    }
  near.sort((a, b) => d[a] - d[b]);
  if (line.length < W * H) line = new Int32Array(W * H);
  line.set(near);
  let end = near.length;
  for (let i = 0; i < end; i++) {
    const n = line[i],
      a = n % W,
      c = d[n] + 1;
    if (a > 0 && ok[n - 1] && d[n - 1] < 0) ((d[n - 1] = c), (line[end++] = n - 1));
    if (a < W - 1 && ok[n + 1] && d[n + 1] < 0) ((d[n + 1] = c), (line[end++] = n + 1));
    if (n >= W && ok[n - W] && d[n - W] < 0) ((d[n - W] = c), (line[end++] = n - W));
    if (n < W * (H - 1) && ok[n + W] && d[n + W] < 0) ((d[n + W] = c), (line[end++] = n + W));
  }
  if (m.size > 1500) m.clear();
  m.set(k, d);
  return d;
};
const opens = new WeakMap<string[], Map<number, Uint8Array>>();
export const open = (s: Sea, r: number) => {
  let m = opens.get(s.plan.map);
  if (!m) opens.set(s.plan.map, (m = new Map()));
  let o = m.get(r);
  if (o) return o;
  const W = s.w * 2 + 1,
    H = s.h * 2 + 1;
  o = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const [, , hit] = push(s, i / 2, j / 2, r - 0.02);
      o[j * W + i] = hit ? 0 : 1;
    }
  m.set(r, o);
  return o;
};
/** The direction that leads towards the goal of a flow. */
export const down = (s: Sea, d: Int16Array, x: number, y: number): [number, number] | null => {
  const W = s.w * 2 + 1,
    H = s.h * 2 + 1,
    i = Math.round(x * 2),
    j = Math.round(y * 2);
  let best = -1,
    low = 1e9;
  for (let b = -2; b <= 2; b++)
    for (let a = -2; a <= 2; a++) {
      const u = i + a,
        v = j + b;
      if (u < 0 || v < 0 || u >= W || v >= H) continue;
      const n = v * W + u;
      if (d[n] < 0) continue;
      const c = d[n] + Math.hypot(u / 2 - x, v / 2 - y) * 1.5;
      if (c < low && sees(s, x, y, u / 2, v / 2)) ((low = c), (best = n));
    }
  if (best < 0) return null;
  return [(best % W) / 2, Math.floor(best / W) / 2];
};
export const can = (s: Sea, f: Fish) =>
  f.kind === "bug" ||
  ((f.kind === "fish" || f.kind === "spike" || f.kind === "hunter" || f.kind === "shark") && f.size < s.size);
export const danger = (s: Sea, f: Fish) =>
  f.mood !== "gone" &&
  f.mood !== "bleh" &&
  ((f.kind === "hunter" && f.size > s.size) ||
    (f.kind === "shark" && f.size > s.size) ||
    f.kind === "jelly" ||
    f.kind === "urchin" ||
    (f.kind === "spike" && f.size >= s.size));
const turn = (a: number, b: number, most: number) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + Math.max(-most, Math.min(most, d));
};
const FLOW: Record<string, [number, number]> = { "<": [-1, 0], ">": [1, 0], "^": [0, -1], v: [0, 1] };
export const netAt = (s: Sea, n: [number, number, number, number, number]) => {
  const t = (s.time / n[4]) % 2,
    k = t < 1 ? t : 2 - t;
  return n[0] + (n[1] - n[0]) * (k * k * (3 - 2 * k));
};
const SEE = 5.6;
/** So close to her middle you are under the turtle. */
export const SHELL = 1.05;
/** One step of time. dx, dy: where the finger pulls, not longer than 1. */
export const step = (s: Sea, dx: number, dy: number, dt: number, note: (n: Note) => void = () => {}) => {
  if (s.over) return;
  s.time += dt;
  s.safe = Math.max(0, s.safe - dt);
  const r = R[s.size],
    want = Math.hypot(dx, dy),
    top = SPEED[s.size];
  s.vx += (dx * top - s.vx) * Math.min(1, dt * 7);
  s.vy += (dy * top - s.vy) * Math.min(1, dt * 7);
  let cx = 0,
    cy = 0;
  const c = FLOW[cell(s, s.x, s.y)];
  const lift = s.size <= 3 ? s.fish.find((f) => f.kind === "turtle" && Math.hypot(f.x - s.x, f.y - s.y) < SHELL) : null;
  s.under = lift ?? null;
  if (lift) {
    /* she takes you along, also against the stream, and whoever rests ends up in the middle */
    const k = want > 0.08 ? 0 : 1.6;
    cx = lift.vx + (lift.x - s.x) * k;
    cy = lift.vy + (lift.y - s.y) * k;
  } else if (c) {
    const k = s.size <= 2 ? 5.2 : s.size === 3 ? 3 : 1.4;
    cx = c[0] * k;
    cy = c[1] * k;
  }
  [s.x, s.y] = swim(s, s.x, s.y, s.x + (s.vx + cx) * dt, s.y + (s.vy + cy) * dt, r);
  if (want > 0.08) s.a = turn(s.a, Math.atan2(dy, dx), dt * 12);
  if (s.ink.length) {
    /* the stream takes the ink along, as it does with the small ones */
    for (const c of s.ink) {
      c.t -= dt;
      /* also a stream that begins right beside it */
      const k =
        FLOW[cell(s, c.x, c.y)] ??
        Object.entries(FLOW).find(([q, [x, y]]) => cell(s, c.x + x * 1.1, c.y + y * 1.1) === q)?.[1];
      if (k && cell(s, c.x + k[0] * 0.8, c.y + k[1] * 0.8) !== "#") ((c.x += k[0] * 3 * dt), (c.y += k[1] * 3 * dt));
    }
    s.ink = s.ink.filter((c) => c.t > 0);
  }
  s.hidden = (cell(s, s.x, s.y) === "k" && s.size <= 3) || !!lift || black(s, s.x, s.y, s.x, s.y);
  s.noise = Math.hypot(s.vx, s.vy) / top;
  const hurt = (f: Fish | null, t: "bite" | "sting" | "net") => {
    if (s.safe > 0) return;
    s.hearts--;
    s.bites++;
    s.safe = 2.8;
    const dark = !black(s, s.x, s.y, s.x, s.y)
      ? undefined
      : f?.mood === "lost" || f?.mood === "hunt"
        ? "sought"
        : "met";
    note({ t, x: s.x, y: s.y, n: s.hearts, who: f ?? undefined, dark });
    if (f && (f.kind === "hunter" || f.kind === "shark")) {
      f.mood = "bleh";
      f.t = 5;
    }
    const a = f ? Math.atan2(s.y - f.y, s.x - f.x) : s.a + Math.PI;
    s.vx = Math.cos(a) * 9;
    s.vy = Math.sin(a) * 9;
    if (s.hearts <= 0) {
      s.over = "lost";
      note({ t: "lost", x: s.x, y: s.y, n: 0, who: f ?? undefined });
    }
  };
  for (const n of s.plan.nets ?? [])
    if (s.size > 2 && Math.abs(netAt(s, n) - s.x) < r + 0.1 && s.y > n[2] - 0.3 && s.y < n[3] + 0.3) hurt(null, "net");
  for (const f of s.fish) {
    if (f.mood === "gone") {
      if (f.kind === "bug" && (f.t -= dt) < 0 && Math.hypot(f.hx - s.x, f.hy - s.y) > 2)
        ((f.mood = "calm"), (f.x = f.hx), (f.y = f.hy));
      continue;
    }
    live(s, f, dt, note);
    if (s.over) return;
    if (f.kind === "turtle" || f.kind === "octopus") continue;
    /* who touches whom */
    const d = Math.hypot(f.x - s.x, f.y - s.y),
      q = f.kind === "bug" ? 0.35 : f.kind === "jelly" ? 0.5 : f.kind === "urchin" ? 0.45 : R[f.size];
    if (d > r + q) continue;
    if (can(s, f)) {
      const bite = d < r + q * 0.55 + 0.08;
      if (!bite) continue;
      if (f.kind === "spike") {
        /* only from behind: its back is where the thorns are not */
        const to = Math.atan2(s.y - f.y, s.x - f.x);
        if (Math.cos(to - f.a) > 0.1) {
          hurt(f, "sting");
          continue;
        }
      }
      f.mood = "gone";
      f.t = 9;
      s.food += WORTH[f.size];
      note({ t: "eat", x: f.x, y: f.y, n: f.size, who: f });
      if (f.boss) {
        s.over = "won";
        note({ t: "won", x: f.x, y: f.y, n: 0, who: f });
        return;
      }
    } else if (
      (f.kind === "hunter" || f.kind === "shark") &&
      f.size > s.size &&
      f.mood !== "bleh" &&
      !s.under &&
      d < q + r * 0.5
    )
      hurt(f, "bite");
    else if ((f.kind === "jelly" || f.kind === "urchin") && d < q + r * 0.7) hurt(f, "sting");
    else if (f.kind === "spike" && d < q + r * 0.6 && Math.cos(Math.atan2(s.y - f.y, s.x - f.x) - f.a) > 0.1)
      hurt(f, "sting");
  }
  if (s.food >= NEED[s.size] && s.size <= s.plan.hunters.A) {
    if (room(s)) {
      s.food -= NEED[s.size];
      s.size++;
      s.tight = false;
      [s.x, s.y] = push(s, s.x, s.y, R[s.size]);
      note({ t: "grow", x: s.x, y: s.y, n: s.size });
    } else if (!s.tight) {
      s.tight = true;
      note({ t: "tight", x: s.x, y: s.y, n: s.size });
    }
  }
  if (s.pearl && !s.pearl.got && Math.hypot(s.pearl.x - s.x, s.pearl.y - s.y) < r + 0.35) {
    s.pearl.got = true;
    note({ t: "pearl", x: s.pearl.x, y: s.pearl.y, n: 0 });
  }
};
/** Would you still get out of here, and to your lunch, one size bigger? */
const room = (s: Sea) => {
  const f = s.fish.find((q) => q.boss);
  if (!f) return true;
  const r = R[s.size + 1],
    [x, y] = push(s, s.x, s.y, r),
    d = flow(s, f.ends[0][0], f.ends[0][1], r);
  return Math.hypot(x - s.x, y - s.y) < 0.45 && !sticks(s, x, y, r) && !!down(s, d, x, y);
};
/** The turtle fits through a gap of two tiles. */
const WIDE = 0.85;
const go = (s: Sea, f: Fish, x: number, y: number, v: number, dt: number, quick = 5) => {
  const a = Math.atan2(y - f.y, x - f.x),
    d = Math.hypot(y - f.y, x - f.x),
    k = d < 0.15 ? 0 : v;
  f.vx += (Math.cos(a) * k - f.vx) * Math.min(1, dt * quick);
  f.vy += (Math.sin(a) * k - f.vy) * Math.min(1, dt * quick);
  if (k) f.a = turn(f.a, a, dt * 9);
  const [u, w, hit] = swim(
    s,
    f.x,
    f.y,
    f.x + f.vx * dt,
    f.y + f.vy * dt,
    f.kind === "bug" ? 0.2 : f.kind === "turtle" ? WIDE : Math.max(0.2, R[f.size] - 0.03),
  );
  f.x = u;
  f.y = w;
  return hit;
};
const live = (s: Sea, f: Fish, dt: number, note: (n: Note) => void) => {
  const d = Math.hypot(f.x - s.x, f.y - s.y);
  f.t -= dt;
  if (f.kind === "urchin") return;
  if (f.kind === "octopus") {
    if (f.t <= 0 && d < FRIGHT + R[s.size]) {
      f.t = REST;
      s.ink.push({ x: f.x, y: f.y, t: INK });
      note({ t: "ink", x: f.x, y: f.y, n: 0, who: f });
    }
    return;
  }
  if (f.kind === "bug") {
    f.x = f.hx + Math.sin(s.time * 0.9 + f.n) * 0.22;
    f.y = f.hy + Math.cos(s.time * 0.7 + f.n * 2) * 0.22;
    return;
  }
  if (f.kind === "turtle") {
    /* from one end to the other, with a rest at both */
    const e = f.ends[f.leg];
    if (f.wait <= 0 && Math.hypot(e[0] - f.x, e[1] - f.y) < 0.4) ((f.leg = 1 - f.leg), (f.wait = 1.8));
    /* where two of them meet, the one that is there first waits for the other */
    if (!f.leg && f.wait > 0 && s.fish.some((q) => q !== f && q.kind === "turtle" && q.leg)) f.wait = 1.8;
    if ((f.wait -= dt) > 0) return void go(s, f, f.x, f.y, 0, dt, 3);
    const to = down(s, flow(s, f.ends[f.leg][0], f.ends[f.leg][1], WIDE), f.x, f.y);
    if (to) go(s, f, to[0], to[1], 1.7, dt, 3);
    return;
  }
  if (f.kind === "jelly") {
    /* up and down between rock and rock, the slower the higher */
    if (!f.leg) f.leg = 1;
    const y = f.y + f.leg * dt * 0.9;
    if (cell(s, f.x, y + f.leg * 0.55) === "#" || Math.abs(y - f.hy) > 3) f.leg = -f.leg;
    else f.y = y;
    return;
  }
  const seen =
    !s.hidden && s.safe <= 0.6 && sees(s, f.x, f.y, s.x, s.y) && !(s.ink.length && black(s, f.x, f.y, s.x, s.y));
  if (f.kind === "fish" || f.kind === "spike") {
    const eats = f.kind === "fish" && s.size > f.size;
    if (eats && d < 1.6 + R[s.size] && seen) {
      f.mood = "flee";
      f.t = 1;
    } else if (f.mood === "flee" && f.t < 0) f.mood = "calm";
    if (f.mood === "flee") {
      const a = Math.atan2(f.y - s.y, f.x - s.x),
        hit = go(s, f, f.x + Math.cos(a) * 2, f.y + Math.sin(a) * 2, SPEED[f.size] * 0.62, dt, 4);
      if (hit) f.x += Math.sin(f.n * 7 + s.time) * dt * 0.6;
      return;
    }
    if (f.t < 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 0.2) {
      const a = chance(s) * 6.283,
        l = 0.8 + chance(s) * 1.9;
      f.t = 2.2 + chance(s) * 2;
      const x = f.hx + Math.cos(a) * l,
        y = f.hy + Math.sin(a) * l * 0.7;
      if (sees(s, f.hx, f.hy, x, y)) ((f.tx = x), (f.ty = y));
    }
    go(s, f, f.tx, f.ty, 0.9, dt, 3);
    return;
  }
  /* hunters and the shark */
  const v = SPEED[Math.min(f.size, s.size)] * (f.kind === "shark" ? 1.16 : 1.09);
  if (f.size < s.size) {
    /* now it is the other way round */
    if (d < 4.5 && seen) ((f.mood = "flee"), (f.t = 1.4));
    if (f.mood === "flee" && f.t > 0) {
      const g = flow(s, f.ends[f.leg]?.[0] ?? f.hx, f.ends[f.leg]?.[1] ?? f.hy, R[f.size]),
        a = Math.atan2(f.y - s.y, f.x - s.x),
        to = down(s, g, f.x, f.y);
      if (Math.hypot(f.ends[f.leg]?.[0] - f.x, f.ends[f.leg]?.[1] - f.y) < 0.7) f.leg = 1 - f.leg;
      const away =
        to && Math.cos(Math.atan2(to[1] - f.y, to[0] - f.x) - a) > -0.2
          ? to
          : [f.x + Math.cos(a) * 2, f.y + Math.sin(a) * 2];
      go(s, f, away[0], away[1], SPEED[s.size] * 0.72, dt);
      return;
    }
    if (f.mood !== "calm" && f.mood !== "sleep") f.mood = "calm";
  }
  if (f.mood === "sleep") {
    const near = d < 4.2 && s.noise > 0.62 && sees(s, f.x, f.y, s.x, s.y);
    if (near && f.size > s.size) {
      f.leg += dt;
      if (f.leg > 0.35) {
        f.mood = "hunt";
        f.t = 7;
        note({ t: "wake", x: f.x, y: f.y, n: 0, who: f });
      }
    } else f.leg = Math.max(0, f.leg - dt * 0.5);
    return;
  }
  if (f.mood === "bleh" || f.mood === "tired") {
    /* one moment, and then slowly back to its round: whoever has just been spat out gets a rest */
    const home =
      f.kind === "hunter" && f.t < (f.mood === "bleh" ? 3.6 : 1.6)
        ? down(s, flow(s, f.ends[f.leg][0], f.ends[f.leg][1], R[f.size]), f.x, f.y)
        : null;
    if (home) go(s, f, home[0], home[1], 1.9, dt, 3);
    else go(s, f, f.x, f.y, 0, dt, 3);
    if (f.t < 0) f.mood = "calm";
    return;
  }
  const look =
    f.size > s.size &&
    seen &&
    d < SEE + R[f.size] &&
    (d < 2.2 + R[f.size] || Math.cos(Math.atan2(s.y - f.y, s.x - f.x) - f.a) > 0.1);
  if (f.mood === "hunt") {
    if (look || (seen && d < SEE + 1.5)) ((f.tx = s.x), (f.ty = s.y));
    else {
      f.mood = "lost";
      f.leg = f.kind === "shark" ? 0 : f.leg;
      f.wait = 1.6;
    }
    if (f.t < 0) {
      f.mood = "tired";
      f.t = 2.4;
      note({ t: "tired", x: f.x, y: f.y, n: 0, who: f });
      return;
    }
    f.wait -= dt;
    if (f.wait > 0) {
      f.a = turn(f.a, Math.atan2(s.y - f.y, s.x - f.x), dt * 6);
      go(s, f, f.x, f.y, 0, dt, 6);
    } else go(s, f, f.tx, f.ty, v, dt, 6);
    return;
  }
  if (look) {
    if (f.mood !== "lost") {
      /* it stops for a moment first, and everybody can see why */
      note({ t: "seen", x: f.x, y: f.y, n: 0, who: f });
      f.t = f.kind === "shark" ? 6.5 : 4.2;
      f.wait = 0.5;
    }
    f.mood = "hunt";
    f.tx = s.x;
    f.ty = s.y;
    return;
  }
  if (f.mood === "lost") {
    /* swims to where it has seen you last, and looks around */
    f.wait -= dt;
    if (Math.hypot(f.tx - f.x, f.ty - f.y) > 0.4) go(s, f, f.tx, f.ty, v * 0.7, dt);
    else f.a += dt * 3;
    if (f.wait < 0) f.mood = "calm";
    return;
  }
  /* on its round */
  if (f.kind === "shark") {
    /* back to bed */
    f.mood = "sleep";
    return;
  }
  const e = f.ends[f.leg];
  if (Math.hypot(e[0] - f.x, e[1] - f.y) < 0.6) f.leg = 1 - f.leg;
  const to = down(s, flow(s, f.ends[f.leg][0], f.ends[f.leg][1], R[f.size]), f.x, f.y);
  if (to) go(s, f, to[0], to[1], 1.9, dt);
};
