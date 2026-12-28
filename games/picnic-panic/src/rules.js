// The rules: the board, the numbers and the picnic itself. No drawing in here.
import { TAU, clamp, hyp, lerp } from "../../../shared/maths.ts";
import { forget, keep } from "../../../shared/saved.ts";

/* ---------- board ---------- */
const W = 420,
  H = 780;
const CAKE = { x: 118, y: 552 };
const PLATES = [
  [115, 170],
  [190, 170],
  [265, 170],
  [135, 300],
  [212, 300],
  [289, 300],
  [72, 430],
  [147, 430],
  [222, 430],
  [295, 430],
  [255, 494],
];
const makePath = (pts) => {
  // sampled every 2 units
  const o = [];
  let [x0, y0] = pts[0],
    left = 0;
  for (const [x, y] of pts.slice(1)) {
    const L = hyp(x - x0, y - y0);
    for (let s = left; s < L; s += 2) {
      o.push([lerp(x0, x, s / L), lerp(y0, y, s / L)]);
      left = s + 2 - L;
    }
    x0 = x;
    y0 = y;
  }
  return { p: o, len: (o.length - 1) * 2 };
};
const round = (pts, r) => {
  const o = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i],
      [cx, cy] = pts[i + 1],
      l1 = hyp(ax - bx, ay - by),
      l2 = hyp(cx - bx, cy - by);
    const p = [bx + ((ax - bx) / l1) * r, by + ((ay - by) / l1) * r],
      q = [bx + ((cx - bx) / l2) * r, by + ((cy - by) / l2) * r];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10,
        u = 1 - t;
      o.push([u * u * p[0] + 2 * u * t * bx + t * t * q[0], u * u * p[1] + 2 * u * t * by + t * t * q[1]]);
    }
  }
  o.push(pts.at(-1));
  return o;
};
const CORNERS = round(
  [
    [-56, 105],
    [352, 105],
    [352, 235],
    [66, 235],
    [66, 365],
    [352, 365],
    [352, 555],
    [172, 555],
  ],
  38,
);
const GROUND = makePath(CORNERS);
const AIR = makePath(
  [...Array(41)].map((_, i) => {
    const t = i / 40,
      u = 1 - t;
    return [
      u * u * u * 480 + 3 * u * u * t * 120 + 3 * u * t * t * 420 + t * t * t * 140,
      u * u * u * 70 + 3 * u * u * t * 130 + 3 * u * t * t * 330 + t * t * t * 520,
    ];
  }),
);
const at = (path, d) => {
  const i = clamp(d / 2, 0, path.p.length - 1.001),
    k = i | 0,
    a = path.p[k],
    b = path.p[k + 1];
  return [lerp(a[0], b[0], i - k), lerp(a[1], b[1], i - k), Math.atan2(b[1] - a[1], b[0] - a[0])];
};

/* ---------- numbers ---------- */
const TOWERS = {
  ketchup: { name: "Ketchup", cost: 50, from: 1, range: 98, rate: 2.3, dmg: 8, col: "#e23a2e" },
  popcorn: { name: "Popcorn", cost: 80, from: 2, range: 112, rate: 0.75, dmg: 17, r: 44, col: "#fff1c4" },
  slushie: { name: "Slushie", cost: 70, from: 3, range: 86, rate: 0.95, dmg: 4, slow: 0.5, col: "#54c8f0" },
  mustard: { name: "Mustard", cost: 110, from: 4, range: 165, rate: 0.62, dmg: 34, col: "#ffc81f" },
};
const KEYS = Object.keys(TOWERS),
  MAXLV = 5,
  LAST = 8;
const BUGS = {
  ant: { hp: 22, sp: 56, pay: 4, soda: 1.6, r: 11 },
  runner: { hp: 17, sp: 104, pay: 4, soda: 1.8, r: 10 },
  beetle: { hp: 105, sp: 40, pay: 12, soda: 5, r: 15, armor: 5 },
  wasp: { hp: 44, sp: 58, pay: 8, soda: 3.5, r: 12, fly: 1 },
  stag: { hp: 300, sp: 30, pay: 80, soda: 25, r: 28, armor: 8, boss: 1, grab: 2 },
  raccoon: { hp: 410, sp: 25, pay: 200, soda: 0, r: 34, boss: 1, grab: 4 },
};
const WAVES = [
  [["ant", 9, 0.85, 0]],
  [
    ["ant", 14, 0.55, 0],
    ["runner", 5, 0.6, 6],
  ],
  [
    ["ant", 16, 0.42, 0],
    ["beetle", 3, 1.8, 3],
    ["runner", 6, 0.4, 10],
  ],
  [
    ["wasp", 5, 1.1, 0],
    ["runner", 12, 0.4, 4],
    ["ant", 16, 0.35, 8],
  ],
  [
    ["ant", 34, 0.26, 0],
    ["beetle", 6, 1.2, 4],
  ],
  [
    ["runner", 18, 0.3, 0],
    ["wasp", 10, 0.6, 4],
    ["ant", 26, 0.25, 8],
    ["beetle", 4, 1, 10],
  ],
  [
    ["beetle", 9, 0.9, 0],
    ["ant", 36, 0.22, 3],
    ["stag", 1, 1, 9],
  ],
  [
    ["ant", 34, 0.24, 0],
    ["runner", 16, 0.3, 5],
    ["raccoon", 1, 1, 7],
    ["wasp", 12, 0.6, 12],
    ["beetle", 6, 1, 14],
  ],
];
const waveOf = (n) => {
  if (n <= LAST) return WAVES[n - 1];
  const k = n - LAST,
    w = [
      ["ant", 30 + 4 * k, 0.2, 0],
      ["runner", 12 + 3 * k, 0.25, 4],
      ["beetle", 5 + 2 * k, 0.7, 6],
    ];
  if (k % 2) w.push(["wasp", 8 + 3 * k, 0.4, 3]);
  if (k % 3 == 0) w.push(["raccoon", 1 + ((k / 6) | 0), 4, 8]);
  else w.push(["stag", 1 + ((k / 3) | 0), 3, 8]);
  return w;
};
/* grow: how much tougher bugs get per wave. thumb: how much of that a squash keeps up with. test.mjs table shows what a change does */
const TUNE = { grow: 1.7, late: 1.3, pay: 1, thumb: 0.85, soda: 0.7 };
const hpOf = (n) => Math.pow(TUNE.grow, Math.min(n, LAST) - 1) * Math.pow(TUNE.late, Math.max(0, n - LAST));
const PERKS = [
  { id: "double", icon: "ketchup", name: "Double squirt", text: "Ketchup also hits a second bug.", max: 1 },
  {
    id: "chili",
    icon: "ketchup",
    name: "Chili ketchup",
    text: "Ketchup burns bugs for 3 more seconds.",
    max: 1,
  },
  { id: "butter", icon: "popcorn", name: "Extra butter", text: "Popcorn bursts 45% wider.", max: 1 },
  {
    id: "kernel",
    icon: "popcorn",
    name: "Loose kernels",
    text: "Every popcorn burst throws 3 smaller ones.",
    max: 1,
  },
  { id: "freeze", icon: "slushie", name: "Brain freeze", text: "Chilled bugs take 40% more damage.", max: 1 },
  { id: "dijon", icon: "mustard", name: "Strong Dijon", text: "Mustard hits 60% harder.", max: 2 },
  { id: "sugar", icon: "slushie", name: "Sugar rush", text: "Everything fires 20% faster.", max: 3 },
  { id: "tips", icon: "coin", name: "Tip jar", text: "Bugs drop 30% more coins.", max: 2 },
  { id: "thumb", icon: "thumb", name: "Heavy thumb", text: "Squashing is 4 times stronger and wider.", max: 2 },
  { id: "fizz", icon: "soda", name: "Shaken soda", text: "Soda fills 60% faster and starts full now.", max: 2 },
  {
    id: "baker",
    icon: "cake",
    name: "Second helping",
    text: "Put up to 3 lost slices back on the cake.",
    max: 9,
  },
];

/* ---------- simulation (no drawing in here) ---------- */
let seed = 1;
const R = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let G,
  fx = () => {},
  uid = 0;
/* who listens to what happens here */
const setFx = (f) => {
  fx = f;
};
const fresh = () => ({
  t: 0,
  wave: 1,
  coins: 110,
  slices: 10,
  lost: 0,
  bugs: [],
  tw: PLATES.map(() => null),
  shots: [],
  q: [],
  wt: 0,
  total: 0,
  active: false,
  started: false,
  cd: 0,
  soda: 0,
  blast: null,
  perks: {},
  kills: 0,
  saved: 0,
  endless: false,
  over: null,
  hold: false,
  thumbCd: 0,
  upgraded: false,
  merged: false,
  check: null,
});
const P = (id) => G.perks[id] || 0;
const checkpoint = () => {
  G.check = {
    wave: G.wave,
    coins: G.coins,
    lost: G.lost,
    soda: G.soda,
    kills: G.kills,
    saved: G.saved,
    perks: { ...G.perks },
    endless: G.endless,
    started: G.started,
    upgraded: G.upgraded,
    merged: G.merged,
    tw: G.tw.map((t) => t && [t.type, t.lv]),
  };
  keepRun();
};
/* the last finished wave is kept, so leaving the page does not lose the picnic */
const keepRun = () => {
  if (G.check?.wave > 1 && G.over != "win") keep("picnicRun", JSON.stringify(G.check));
  else forget("picnicRun");
};
const newGame = (d, s) => {
  seed = s ?? (Math.random() * 1e9) | 0;
  G = fresh();
  if (d?.wave) {
    Object.assign(G, {
      ...d,
      tw: d.tw.map((t, i) => t && mk(t[0], t[1], i)),
      perks: { ...d.perks },
      slices: 10 - d.lost,
      cd: 12,
    });
    G.check = null;
  }
  checkpoint();
  fx("reset");
};
const mk = (type, lv, i) => ({
  type,
  lv,
  i,
  x: PLATES[i][0],
  y: PLATES[i][1],
  cd: 0.2,
  rec: 0,
  look: 0,
  pop: 1,
});
const stat = (t) => {
  const b = TOWERS[t.type],
    k = t.lv - 1;
  return {
    range: b.range * (1 + 0.07 * k),
    rate: b.rate * Math.pow(1.06, k) * (1 + 0.2 * P("sugar")),
    dmg: b.dmg * Math.pow(2, k) * (t.type == "mustard" ? 1 + 0.6 * P("dijon") : 1),
    r: (b.r || 0) * (1 + 0.05 * k) * (1 + 0.45 * P("butter")),
    slow: (b.slow || 0) * Math.pow(0.92, k),
  };
};
const upCost = (t) => TOWERS[t.type].cost * Math.pow(2, t.lv - 1),
  worth = (t) => Math.round(TOWERS[t.type].cost * Math.pow(2, t.lv - 1) * 0.7);
const open = (type) => G.wave >= TOWERS[type].from;
const build = (type, i) => {
  const c = TOWERS[type].cost;
  if (G.tw[i] || G.coins < c || !open(type)) return false;
  G.coins -= c;
  G.tw[i] = mk(type, 1, i);
  if (!G.started) {
    G.started = true;
    G.cd = 0.9;
  }
  fx("build", G.tw[i]);
  return true;
};
const upgrade = (i) => {
  const t = G.tw[i];
  if (!t || t.lv >= MAXLV) return false;
  const c = upCost(t);
  if (G.coins < c) {
    fx("poor", t);
    return false;
  }
  G.coins -= c;
  t.lv++;
  t.pop = 1;
  G.upgraded = true;
  fx("level", t);
  return true;
};
const moveTo = (a, b) => {
  if (a == b) return;
  const s = G.tw[a],
    t = G.tw[b];
  if (t && t.type == s.type && t.lv == s.lv && t.lv < MAXLV) {
    G.tw[a] = null;
    t.lv++;
    t.pop = 1;
    G.merged = true;
    fx("level", t);
    return "merge";
  }
  G.tw[b] = s;
  G.tw[a] = t;
  for (const i of [a, b]) {
    const q = G.tw[i];
    if (q) {
      q.i = i;
      [q.x, q.y] = PLATES[i];
      q.pop = 0.6;
    }
  }
  fx("move", s);
  return "move";
};
const sell = (i) => {
  const t = G.tw[i];
  G.coins += worth(t);
  G.tw[i] = null;
  fx("sell", t);
};
const startWave = () => {
  if (G.active || G.over || G.hold) return;
  if (G.cd > 1 && G.wave > 1) {
    const b = Math.ceil(G.cd) * 2;
    G.coins += b;
    fx("early", b);
  }
  G.q = [];
  for (const [type, n, gap, t0] of waveOf(G.wave))
    for (let i = 0; i < n; i++) G.q.push({ type, t: t0 + i * gap + R() * gap * 0.3 });
  G.q.sort((a, b) => a.t - b.t);
  G.total = G.q.length;
  G.active = true;
  G.wt = 0;
  fx("wave", G.wave);
};
const endWave = () => {
  const bonus = 20 + 8 * G.wave;
  G.active = false;
  G.coins += bonus;
  fx("clear", bonus);
  if (G.wave == LAST && !G.endless) {
    G.over = "win";
    keepRun();
    fx("win");
    return;
  }
  G.wave++;
  G.cd = 12;
  if (G.wave % 2 == 0) {
    G.hold = true;
    fx("perks", offer());
  } else checkpoint();
  const n = KEYS.find((k) => TOWERS[k].from == G.wave);
  if (n) fx("unlock", n);
};
const offer = () => {
  const pool = PERKS.filter(
    (p) => P(p.id) < p.max && (!TOWERS[p.icon] || p.id == "sugar" || open(p.icon)) && (p.id != "baker" || G.lost > 0),
  );
  for (let i = pool.length; i-- > 1;) {
    const j = (R() * (i + 1)) | 0;
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
};
const take = (id) => {
  G.perks[id] = P(id) + 1;
  if (id == "fizz") G.soda = 100;
  if (id == "baker") {
    const n = Math.min(3, G.lost);
    G.lost -= n;
    G.slices += n;
  }
  G.hold = false;
  checkpoint();
};
const goOn = () => {
  G.over = null;
  G.endless = true;
  G.wave++;
  G.cd = 12;
  checkpoint();
};
const place = (b) => {
  const [x, y, a] = at(b.path, b.d);
  b.a = b.dir > 0 ? a : a + Math.PI;
  b.x = x - Math.sin(a) * b.lane;
  b.y = y + Math.cos(a) * b.lane;
};
const spawn = (type) => {
  const k = BUGS[type],
    h = k.hp * hpOf(G.wave);
  const b = {
    id: ++uid,
    type,
    k,
    hp: h,
    max: h,
    d: 0,
    dir: 1,
    path: k.fly ? AIR : GROUND,
    lane: k.boss ? 0 : (R() - 0.5) * 20,
    sp: k.sp * (0.93 + R() * 0.14),
    chill: 0,
    slow: 1,
    stun: 0,
    burn: 0,
    carry: 0,
    hit: 0,
    ph: R() * 9,
    push: 0,
  };
  place(b);
  G.bugs.push(b);
  if (k.boss) fx("boss", b);
};
const hurt = (b, d, pierce) => {
  if (b.hp <= 0) return;
  if (b.chill > 0 && P("freeze")) d *= 1.4;
  if (!pierce && b.k.armor) d = Math.max(d * 0.3, d - b.k.armor);
  b.hp -= d;
  b.hit = 0.1;
  fx("hit", b, d);
  if (b.hp <= 0) die(b);
};
const die = (b) => {
  const c = Math.max(1, Math.round(b.k.pay * TUNE.pay * (1 + 0.3 * P("tips"))));
  G.coins += c;
  G.kills++;
  G.soda = Math.min(100, G.soda + b.k.soda * (1 + 0.6 * P("fizz")));
  if (b.carry) {
    G.slices += b.carry;
    G.saved += b.carry;
  }
  fx("die", b, c);
  b.carry = 0;
};
const inR = (t, b, r) => {
  const dx = b.x - t.x,
    dy = b.y - t.y;
  r += b.k.r * 0.5;
  return dx * dx + dy * dy < r * r;
};
const target = (t, r, not, ground) => {
  let best = null,
    s = -1;
  for (const b of G.bugs) {
    if (b.hp <= 0 || b == not || (ground && b.k.fly) || !inR(t, b, r)) continue;
    const v = b.carry ? 1e5 - b.d : b.dir < 0 ? 0 : (b.d / b.path.len) * 1e3;
    if (v > s) {
      s = v;
      best = b;
    }
  }
  return best;
};
const burst = (x, y, r, d, kid) => {
  fx("burst", x, y, r);
  for (const b of G.bugs) if (!b.k.fly && hyp(b.x - x, b.y - y) < r + b.k.r * 0.5) hurt(b, d);
  if (!kid && P("kernel"))
    for (let i = 0; i < 3; i++) {
      const a = R() * TAU;
      G.shots.push({
        kind: "corn",
        kid: 1,
        x,
        y,
        x0: x,
        y0: y,
        tx: x + Math.cos(a) * 44,
        ty: y + Math.sin(a) * 30,
        t: 0,
        T: 0.35,
        r: r * 0.6,
        dmg: d * 0.45,
      });
    }
};
const fire = (t) => {
  const s = stat(t);
  if (t.type == "slushie") {
    let any = 0;
    for (const b of G.bugs)
      if (!b.k.fly && b.hp > 0 && inR(t, b, s.range)) {
        any = 1;
        b.slow = b.k.boss ? (1 + s.slow) / 2 : s.slow;
        b.chill = 1.5;
        hurt(b, s.dmg, 1);
      }
    if (!any) return;
    fx("chill", t, s.range);
  } else {
    const b = target(t, s.range, null, t.type == "popcorn");
    if (!b) return;
    t.look = Math.atan2(b.y - t.y, b.x - t.x);
    if (t.type == "ketchup") {
      const o = [b];
      if (P("double")) {
        const c = target(t, s.range, b);
        if (c) o.push(c);
      }
      for (const g of o)
        G.shots.push({
          kind: "ketchup",
          x: t.x + Math.cos(t.look) * 10,
          y: t.y - 34,
          to: g,
          dmg: s.dmg,
          lv: t.lv,
        });
      fx("squirt", t);
    }
    if (t.type == "popcorn") {
      const T = 0.5,
        [x, y] = at(
          b.path,
          clamp(b.d + (b.stun > 0 ? 0 : b.sp * (b.chill > 0 ? b.slow : 1) * b.dir * T), 0, b.path.len),
        );
      G.shots.push({
        kind: "corn",
        x: t.x,
        y: t.y - 40,
        x0: t.x,
        y0: t.y - 40,
        tx: x,
        ty: y,
        t: 0,
        T,
        r: s.r,
        dmg: s.dmg,
        lv: t.lv,
      });
      fx("lob", t);
    }
    if (t.type == "mustard") {
      const L = s.range * 1.2,
        ux = Math.cos(t.look),
        uy = Math.sin(t.look);
      for (const e of G.bugs) {
        const dx = e.x - t.x,
          dy = e.y - t.y,
          k = dx * ux + dy * uy;
        if (k > -5 && k < L && Math.abs(dx * uy - dy * ux) < 8 + e.k.r) hurt(e, s.dmg, 1);
      }
      fx("jet", t, L);
    }
  }
  t.rec = 1;
  t.cd = 1 / s.rate;
};
const squash = (x, y) => {
  if (G.thumbCd > 0) return 0;
  G.thumbCd = 0.14;
  const p = P("thumb"),
    r = 26 + 12 * p,
    d = 9 * Math.pow(hpOf(G.wave), TUNE.thumb) * Math.pow(4, p);
  let n = 0;
  for (const b of G.bugs)
    if (b.hp > 0 && hyp(b.x - x, b.y - y) < r + b.k.r * 0.4) {
      n++;
      hurt(b, d, p);
    }
  fx("squash", x, y, r, n);
  return n;
};
const soda = () => {
  if (G.soda < 100 || G.over || G.hold || !G.active) return false;
  G.soda = 0;
  G.blast = { f: 1, hit: new Set() };
  fx("soda");
  return true;
};
const step = (dt) => {
  if (G.over || G.hold) return;
  G.t += dt;
  G.thumbCd -= dt;
  if (G.active) {
    G.wt += dt;
    while (G.q.length && G.q[0].t <= G.wt) spawn(G.q.shift().type);
  } else if (G.started) {
    G.cd -= dt;
    if (G.cd <= 0) startWave();
  }
  if (G.blast) {
    const f = (G.blast.f -= dt * 0.95);
    for (const b of G.bugs)
      if (b.hp > 0 && !G.blast.hit.has(b) && b.d / b.path.len >= f) {
        G.blast.hit.add(b);
        if (b.dir > 0) b.push = b.k.boss ? 50 : 130;
        b.stun = b.k.boss ? 0.6 : 1.1;
        hurt(b, 62 * Math.pow(hpOf(G.wave), TUNE.soda) * (b.carry && !b.k.boss ? 2 : 1), 1);
      }
    if (f <= 0) G.blast = null;
  }
  for (const b of G.bugs) {
    if (b.hp <= 0) continue;
    b.hit -= dt;
    b.chill -= dt;
    if (b.burn > 0) {
      b.burn -= dt;
      b.hp -= b.bd * dt;
      if (b.hp <= 0) {
        die(b);
        continue;
      }
    }
    if (b.push > 0) {
      const m = Math.min(b.push, dt * 420);
      b.push -= m;
      b.d = Math.max(0, b.d - m);
    }
    if (b.stun > 0) b.stun -= dt;
    else b.d += b.sp * (b.chill > 0 ? b.slow : 1) * (b.dir < 0 ? 1.12 : 1) * b.dir * dt;
    if (b.dir > 0 && b.d >= b.path.len) {
      b.d = b.path.len;
      b.dir = -1;
      const n = Math.min(b.k.grab || 1, G.slices);
      G.slices -= n;
      b.carry = n;
      if (n) fx("steal", b);
    } else if (b.dir < 0 && b.d <= 0) {
      b.hp = 0;
      b.gone = 1;
      if (b.carry) {
        G.lost += b.carry;
        fx("lost", b);
      }
      if (G.lost >= 10) {
        G.over = "lose";
        fx("lose");
        return;
      }
    }
    place(b);
  }
  for (const t of G.tw)
    if (t) {
      t.rec = Math.max(0, t.rec - dt * 6);
      t.pop = Math.max(0, t.pop - dt * 4);
      t.cd -= dt;
      if (t.cd <= 0) fire(t);
    }
  const keep = [];
  const now = G.shots;
  G.shots = keep;
  for (const s of now) {
    if (s.kind == "ketchup") {
      const b = s.to,
        dx = b.x - s.x,
        dy = b.y - s.y,
        L = hyp(dx, dy),
        m = 560 * dt;
      s.a = Math.atan2(dy, dx);
      if (L <= m + 4) {
        if (b.hp > 0) {
          if (P("chili")) {
            b.burn = 3;
            b.bd = s.dmg * 0.3;
          }
          hurt(b, s.dmg);
        }
        fx("splat", b.x, b.y);
      } else {
        s.x += (dx / L) * m;
        s.y += (dy / L) * m;
        keep.push(s);
      }
    } else {
      s.t += dt;
      const k = s.t / s.T;
      if (k >= 1) burst(s.tx, s.ty, s.r, s.dmg, s.kid);
      else {
        s.x = lerp(s.x0, s.tx, k);
        s.y = lerp(s.y0, s.ty, k) - Math.sin(k * Math.PI) * (s.kid ? 24 : 62);
        keep.push(s);
      }
    }
  }
  if (G.bugs.some((b) => b.hp <= 0)) G.bugs = G.bugs.filter((b) => b.hp > 0);
  if (G.active && !G.q.length && !G.bugs.length) endWave();
};

export {
  BUGS,
  CAKE,
  CORNERS,
  G,
  GROUND,
  H,
  KEYS,
  LAST,
  MAXLV,
  PERKS,
  PLATES,
  TOWERS,
  TUNE,
  W,
  WAVES,
  at,
  build,
  fx,
  goOn,
  moveTo,
  newGame,
  offer,
  open,
  place,
  sell,
  setFx,
  soda,
  squash,
  startWave,
  stat,
  step,
  take,
  upCost,
  upgrade,
  worth,
};
