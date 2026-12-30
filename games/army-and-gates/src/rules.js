// The rules: the run over the bridge, the levels, the guns and the perks. No drawing in here.
import { TAU, clamp, hyp, lerp } from "../../../shared/maths.ts";
import { RANGE, lay } from "./bridges.js";

/* ================= rules (no drawing in here) =================
   x: across the bridge, -RW..RW. y: distance ahead of the squad. */
const RW = 3.6,
  SPEED = 6.5,
  GAP = 26,
  DPS = 0.95,
  WEAPON = [1, 1.55, 2.3, 3.4, 5],
  GUNS = ["Rifle", "Fast rifle", "Twin rifle", "Minigun", "Laser"],
  SHOWN = 110;
const TUNE = {
  horde: 1,
  boss: 1,
  step: 0.075,
  through: 0.6,
  laser: [3.3, 4.7],
  cold: [2.4, 3.5],
  hot: [4.4, 6],
  warm: 2.6,
  cool: 2,
  late: 0.7,
  far: 1.45,
  ray: 2,
  bang: 0.2,
  bangs: 0.6,
};
/* G.w is how good the gun is, 0 to 4, and WEAPON what the levels expect from it. From 3 on the player has picked a kind
   (G.kind, 3 minigun or 4 laser), and 4 is the same kind with a star.
   Minigun: weak at first, strong after it has been hitting something for a while.
   Laser: goes on through everyone in line and loses only part of the strength it spends on each. */
const gunNow = () => (G.w < 3 ? G.w : G.kind);
const power = (heat = G.heat) => {
  const k = G.w - 3;
  return k < 0 ? WEAPON[G.w] : G.kind == 3 ? lerp(TUNE.cold[k], TUNE.hot[k], heat) : TUNE.laser[k];
};
let seed = 1;
const R = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/* c choice of gates · h horde · s shootable gate or horde · b crate or horde · w saw · m brutes */
const PLAN = [
  "csbch",
  "chsbch",
  "cshbcsh",
  "scwhbcmh",
  "cshwbscmh",
  "csbmhwsch",
  "cwsbhcmsh",
  "scmbwhcsmh",
  "cshbwcmsbh",
  "csmbhwcsmbh",
];
const PERKS = [
  { id: "squad", max: 4, name: "Bigger squad", text: "Start every level with 6 more soldiers." },
  { id: "sharp", max: 5, name: "Sharp bullets", text: "All bullets do 25% more damage." },
  { id: "medic", max: 3, name: "Field medic", text: "One in five fallen soldiers gets back up." },
  { id: "paint", max: 2, name: "Gate crew", text: "Gates go up 60% faster when you shoot them." },
  { id: "nade", max: 3, name: "Grenades", text: "Throws a grenade at the crowd every few seconds." },
  { id: "crack", max: 3, name: "Can opener", text: "Crates and bosses take 40% more damage." },
  { id: "dodge", max: 2, name: "Quick feet", text: "Saws and boss slams hurt a third less." },
  { id: "recruit", max: 3, name: "Recruiter", text: "Every + gate gives 25% more soldiers." },
  { id: "gun", max: 2, name: "Better guns", text: "Start every level one weapon higher." },
];
const FORM = [...Array(SHOWN)].map((_, i) => [
  Math.cos(i * 2.39996) * Math.sqrt(i),
  Math.sin(i * 2.39996) * Math.sqrt(i),
]);
let G,
  fx = () => {},
  save = { lv: 1, perks: {}, best: 0, tries: 0 };
/* what others may change: who listens to what happens here, and the saved game */
const setFx = (f) => {
    const o = fx;
    fx = f;
    return o;
  },
  setSave = (s) => (save = s);
const P = (id) => G.perks[id] || 0;
/* the starting squad grows with the level, perk or not */
const startN = (lv) => 6 + Math.min(24, Math.round((lv - 1) * 1.6));
const startW = (lv) => Math.min(2, ((lv - 1) / 4) | 0);
/* levels that turned out much harder or easier than their neighbours. 11 to 60 are measured: a good player should win and a
   finger that never moves should not. Each line is ten levels.
   After 60 nothing is measured, and a level that is too easy is better than one nobody gets through */
const EASE = { 1: 0.6, 5: 0.95, 6: 0.85, 7: 0.75, 8: 0.85, 9: 0.72, 10: 0.95 };
// prettier-ignore
[
  1.08, 0.77, 1.25, 0.84, 1.26, 1.61, 1.22, 2.2, 1.87, 2.94,
  1.1, 1.73, 1.28, 1.55, 2, 4.8, 1.62, 3.8, 1.4, 2.8,
  1.22, 1.3, 1.08, 1.28, 2.3, 1.4, 1, 0.85, 1, 0.78,
  1.36, 1.2, 1.7, 1.7, 2.8, 1.12, 0.85, 1.12, 2.8, 1.2,
  1.7, 1, 1, 0.84, 1.26, 1.2, 1.2, 0.85, 0.92, 1.6,
].forEach((v, i) => (EASE[i + 11] = v));
/* the first bridge of level 25 was either far too easy or a wall, whatever its strength */
const OTHER = { 25: 5 };
const lvSeed = (lv) => lv * 7919 + 13 + (OTHER[lv] || 0) * 1000003;
/* Build a level around "par": the squad a sensible player would have at each point. */
const makeLevel = (lv) => {
  seed = lvSeed(lv);
  let plan = PLAN[lv - 1];
  if (!plan) {
    plan = "cs";
    const pool = "chsbmwchs";
    while (plan.length < 12) plan += pool[(R() * pool.length) | 0];
    plan += "h";
  }
  const par = { p: startN(lv) + Math.min(10, (lv - 1) * 0.8), w: startW(lv) },
    md = 1 + 0.13 * (lv - 1),
    hard = (lv > 10 ? TUNE.far : 0.7 + TUNE.step * lv) * (EASE[lv] || (lv > 60 ? 0.7 : 1)),
    rows = [];
  const pd = () => par.p * DPS * WEAPON[par.w] * md;
  const horde = (total, power, x0, x1, kind = 0) => {
    const m = clamp(Math.round(total), 3, x1 - x0 > 4 ? 95 : 60);
    return { k: "horde", m, hp: Math.max(1, total / m), pow: Math.max(1, Math.round(power / m)), x0, x1, kind };
  };
  let y = 30,
    bad = 0;
  [...plan].forEach((c, i) => {
    const row = { y, c, items: [], men: par.p, fire: pd() },
      side = R() < 0.5 ? -1 : 1,
      add = (o) => row.items.push(o),
      lane = (s) => (s < 0 ? [-RW + 0.35, -0.35] : [0.35, RW - 0.35]);
    if (c == "c") {
      const r = R(),
        p = par.p;
      let a, b;
      const near = (f) => Math.max(2, Math.round(p * f));
      if (lv == 1 && i == 0) {
        a = { op: "+", v: 10 };
        b = { op: "-", v: 4 };
      } else if (r < 0.5) {
        a = { op: "x", v: 2 };
        b = { op: "+", v: near(0.5 + R() * 1.05) };
      } else if (r < 0.68 && lv > 1 && p < 150) {
        a = { op: "x", v: 3 };
        b = { op: "+", v: near(1.2 + R() * 1.5) };
      } else if (r < 0.8 && lv > 2 && i > 1 && p > 50 && !bad) {
        bad = 1;
        a = { op: "-", v: near(0.25 + R() * 0.5) };
        b = { op: "/", v: 2 };
      } else {
        a = { op: "+", v: near(0.6 + R() * 0.5) };
        b = { op: "-", v: near(0.4) };
      }
      add({ k: "gate", s: side, ...a });
      add({ k: "gate", s: -side, ...b });
      const ap = (g, n) => (g.op == "+" ? n + g.v : g.op == "-" ? n - g.v : g.op == "x" ? n * g.v : n / g.v);
      par.p = Math.max(4, Math.max(ap(a, p), ap(b, p))) * 0.96;
    }
    if (c == "s") {
      const start = -Math.max(3, Math.round(par.p * 0.35));
      add({
        k: "gate",
        s: side,
        op: "+",
        v: start,
        shoot: 1,
        soft: Math.max(6, par.p * 0.6),
        cost: (pd() * 2.7) / (par.p * 1.15),
      });
      add(horde(pd() * 1.15 * hard * TUNE.horde, par.p * 0.55, ...lane(-side)));
      par.p += par.p * 0.38;
    }
    if (c == "h") {
      add(horde(pd() * 2.5 * hard * TUNE.horde, par.p * 1.05, -2.7, 2.7));
      par.p *= 0.93;
    }
    if (c == "m") {
      const m = 2 + Math.min(3, (lv / 4) | 0);
      add({
        k: "horde",
        m,
        hp: (pd() * 1.7 * hard * TUNE.horde) / m,
        pow: Math.max(3, Math.round((par.p * 0.55) / m)),
        x0: -2.4,
        x1: 2.4,
        kind: 1,
      });
      par.p *= 0.93;
    }
    if (c == "b") {
      const gun = par.w < 4 && R() < 0.7;
      add({
        k: "crate",
        x: side * 1.8,
        hp: Math.ceil(pd() * 2.1),
        gun,
        men: Math.max(4, Math.round(par.p * 0.55)),
      });
      add(horde(pd() * 0.95 * hard * TUNE.horde, par.p * 0.5, ...lane(-side)));
      if (gun) par.w++;
      else par.p *= 1.5;
    }
    if (c == "w") {
      add({ k: "saw", ph: R() * TAU, sp: 1.1 + 0.06 * Math.min(lv, 12) });
      if (lv > 5) add({ k: "saw", ph: R() * TAU, sp: 1.3, dy: 7 });
    }
    rows.push(row);
    y += c == "w" ? 15 : GAP;
  });
  return {
    rows,
    len: y + 4,
    boss: { hp: pd() * (5.5 + 0.35 * Math.min(lv, 10)) * (0.75 + hard * 0.35) * TUNE.boss },
    par: par.p,
  };
};
/* The bridges with a railing (bridges.js) use the same road. What one soldier with a rifle does to a thing on the way there is
   one unit of it, measured: the crowds come running, the gates and crates don't. */
const UNIT = { gate: 4.4, crate: 3.8, lane: 3.1, wide: 3.1 },
  bridge = (b) =>
    lay(b, { RW, speed: SPEED, unit: Object.fromEntries(Object.entries(UNIT).map(([k, v]) => [k, v * DPS])) });
const helpN = (lv, tries) => Math.min(5, tries) * Math.ceil(startN(lv) * 0.25);
const newRun = (lv, perks = {}, ad, tries = 0, br = null) => {
  const L = br ? bridge(br) : ad || makeLevel(lv);
  seed = lvSeed(lv) ^ 0x55aa;
  G = {
    lv,
    perks,
    L,
    t: 0,
    d: 0,
    x: 0,
    tx: 0,
    n: ad ? 10 : startN(lv) + 6 * (perks.squad || 0) + helpN(lv, tries),
    w: Math.min(4, ad ? 0 : startW(lv) + (perks.gun || 0)),
    rows: [...L.rows],
    ents: [],
    en: [],
    bul: [],
    acc: 0,
    over: null,
    boss: null,
    bossDone: false,
    nade: 3,
    kills: 0,
    ad: !!ad,
    uid: 0,
    r: 0.5,
    hitAcc: 0,
    heat: 0,
    hot: 0,
    late: 0,
  };
  if (br)
    Object.assign(G, { br, n: br.n, w: br.w || 0, bossDone: true, side: 0, sq: 1, lean: 0, red: null, walked: [] });
  G.kind = save.kind || (G.w > 3 ? 4 : 3);
  shape();
  fx("reset");
};
const shape = () => {
  const v = Math.min(G.n, SHOWN);
  G.vis = v;
  G.c = Math.min(0.25, 1.62 / Math.sqrt(v || 1));
  G.r = 0.28 + G.c * Math.sqrt(v);
};
const setN = (n) => {
  G.n = Math.max(0, Math.min(99999, Math.round(n)));
  shape();
};
const lose = (k, why, x = G.x) => {
  if (G.over || k <= 0) return;
  k = Math.min(G.n, Math.ceil(k));
  let back = 0;
  const q = 0.2 * P("medic");
  if (q && k < G.n) {
    back = k * q;
    back = (back | 0) + (R() < back % 1 ? 1 : 0);
  }
  setN(G.n - k + back);
  fx("lose", k - back, why, x);
  if (G.n <= 0) {
    G.over = "lose";
    fx("over");
  }
};
const gain = (k, x) => {
  setN(G.n + k);
  fx("gain", k, x);
};
const kill = (e) => {
  e.dead = 1;
  G.kills++;
  fx("kill", e);
};
const apply = (g) => {
  const n = G.n;
  let to = n;
  if (g.op == "+") to = n + (g.v > 0 ? Math.round(g.v * (1 + 0.25 * P("recruit"))) : g.v);
  if (g.op == "-") to = n - g.v;
  if (g.op == "x") to = n * g.v;
  if (g.op == "/") to = Math.ceil(n / g.v);
  /* what a gate took that one could have run past */
  if (G.br && g.shoot && g.v < 0 && G.L.pairs[G.walked.length]) G.red = { red: -g.v, took: Math.min(n, -g.v) };
  fx("gate", g, to - n);
  if (to >= n) setN(to);
  else lose(n - to, "gate");
};
const boom = (x, y, r, d) => {
  fx("boom", x, y, r);
  for (const e of G.en)
    if (!e.dead && hyp(e.x - x, e.y - y) < r + e.r) {
      e.hp -= d;
      if (e.hp <= 0) kill(e);
    }
  const b = G.boss;
  if (b && hyp(b.x - x, b.y - y) < r + 1.6) b.hp -= d * 0.5;
};
const spawnHorde = (h, y) => {
  const cols = h.kind ? h.m : Math.max(3, Math.round((h.x1 - h.x0) / 0.46));
  for (let i = 0; i < h.m; i++) {
    const c = i % cols,
      r = (i / cols) | 0;
    G.en.push({
      id: ++G.uid,
      x: lerp(h.x0, h.x1, cols > 1 ? c / (cols - 1) : 0.5) + (R() - 0.5) * 0.22,
      y: y + r * (h.kind ? 1.6 : 0.52) + (R() - 0.5) * 0.25,
      hp: h.hp,
      max: h.hp,
      pow: h.pow,
      kind: h.kind,
      r: h.kind ? 0.7 : 0.27,
      ph: R() * TAU,
      off: (R() - 0.5) * 2,
      sp: (h.kind ? 1.5 : 2.2) + R() * 0.5,
      ...(h.all && { side: h.side, of: G.uid0 }),
    });
  }
};
/* on a bridge with a railing a crowd carries its number, and waits until the shots reach it */
const spawnCrowd = (h, y) => {
  const e = { k: "crowd", id: (G.uid0 = ++G.uid), x: (h.x0 + h.x1) / 2, y, v: h.all, side: h.side };
  G.ents.push(e);
  fx("spawn", e);
  spawnHorde(h, y);
};
/* between the railing and the edge there is just room for the squad, so it closes up. Nobody shoots or walks through a railing */
const RAIL = 1.3 / 1.62,
  /* how things stand after a part of the bridge, and which side it was: 0 left, 1 right (where two things want the fire: 0 both, 1 only the
     gate). red: a gate one walked into while it still said minus so many, and took: how many it got */
  mark = () => ({ n: G.n, w: G.w, ...(G.on && { side: G.on > 0 ? 1 : 0 }), ...G.red }),
  /* where two things want the fire at once: as long as the crowd or crate stands, is the squad in front of it? If not, the
     gate alone is what was chosen */
  leans = (dt) => {
    if (!G.L.pairs[G.walked.length]) return;
    if (G.ents.some((e) => e.y > 0 && e.y < RANGE && (e.k == "crate" ? !e.used : e.k == "crowd" && e.v > 0)))
      G.lean += G.x > 0 ? dt : -dt;
    G.on = G.lean > 0 ? -1 : 1;
  },
  aisle = (dt) => {
    const rail = G.L.rails.find(([a, b]) => G.d > a - 1.2 && G.d < b);
    if (rail && !G.side) {
      G.side = G.on = G.x >= 0 ? 1 : -1;
      fx("rail", G.side);
    }
    if (!rail) G.side = 0;
    leans(dt);
    if (G.d > G.L.ends[G.walked.length]) {
      G.walked.push(mark());
      G.on = G.lean = 0;
      G.red = null;
    }
    G.sq += clamp((G.side ? RAIL : 1) - G.sq, -2 * dt, 2 * dt);
    if (!G.side) return;
    const half = 0.28 + G.c * Math.sqrt(G.vis) * RAIL;
    G.tx = G.side * clamp(G.tx * G.side, 0.2 + half, RW - 0.1 - half);
  };
/* Up to level 10 a level is what it is. After that perks and gates multiply each other, and nothing planned is a match for
   it, so from there a crowd, and a gate that wants to be shot, is as tough for the squad as it was planned to be for the
   expected one. Never weaker than planned. Laser and grenades hit many at once, and that counts too. For grenades only a
   little, or whoever takes them is worse off than without. From level 28 on everybody has every perk, so there it is no choice
   any more and only says how tough those levels are. */
const fire = () => G.n * DPS * power(0.6) * (1 + 0.25 * P("sharp")),
  asMuch = (have, plan) => (G.lv > 10 ? Math.max(1, have / plan) : 1),
  grown = (h, row) => ({
    ...h,
    hp:
      h.hp *
      asMuch(
        fire() * (gunNow() == 4 ? TUNE.ray : 1) * (1 + (G.lv > 27 ? TUNE.bangs : TUNE.bang) * P("nade")),
        row.fire,
      ),
    pow: Math.round((h.pow * asMuch(G.n, row.men)) / (G.lv > 10 ? 1 - 0.2 * P("medic") : 1)),
  });
/* a missed gun is not lost for good: a smaller crate with one stands behind the next row, sized to the squad that has to open it */
const again = () => {
  const hp = Math.ceil(
      Math.max(6, G.n * DPS * power(0.6) * (1 + 0.25 * P("sharp")) * (1 + 0.4 * P("crack")) * TUNE.late),
    ),
    e = {
      k: "crate",
      late: 1,
      gun: true,
      men: 1,
      x: (R() < 0.5 ? -1 : 1) * 1.8,
      y: 37,
      id: ++G.uid,
      acc: 0,
      hp,
      max: hp,
    };
  G.ents.push(e);
  fx("spawn", e);
};
const step = (dt) => {
  if (G.over) return;
  G.t += dt;
  const run = !G.boss || G.boss.y > 12 ? SPEED : 0;
  G.run = run;
  G.d += run * dt;
  const lim = RW - Math.min(G.r, 1.5) * 0.75 - 0.15;
  G.tx = clamp(G.tx, -lim, lim);
  if (G.br) aisle(dt);
  G.x += clamp(G.tx - G.x, -15 * dt, 15 * dt);
  while (G.rows.length && G.rows[0].y - G.d < (G.br ? 66 : 46)) {
    const row = G.rows.shift(),
      y = row.y - G.d;
    for (const it of row.items) {
      if (it.all) spawnCrowd(it, y);
      else if (it.k == "horde") spawnHorde(grown(it, row), y);
      else {
        const e = { ...it, y: y + (it.dy || 0), id: ++G.uid, x: it.x || 0, acc: 0 };
        if (e.k == "crate") e.max = e.hp;
        if (e.shoot) e.cost *= asMuch(fire(), row.fire);
        G.ents.push(e);
        fx("spawn", e);
      }
    }
  }
  if (!G.boss && !G.bossDone && !G.ad && G.d >= G.L.len - 44 && !G.rows.length) {
    /* never over before the boss has swung a few times, however big the squad */
    const hp = Math.max(G.L.boss.hp, G.n * DPS * power(1) * (1 + 0.25 * P("sharp")) * (1 + 0.2 * P("crack")) * 8);
    G.boss = { hp, max: hp, x: 0, y: 44, t: 0, cd: 1.6, tele: [], r: 1.55, swing: 0 };
    fx("boss");
  }
  /* shooting */
  G.hot -= dt;
  G.heat = gunNow() == 3 ? clamp(G.heat + (G.hot > 0 ? dt / TUNE.warm : -dt / TUNE.cool), 0, 1) : 0;
  if (G.heat >= 1 && !G.full) {
    G.full = 1;
    fx("hot");
  } else if (G.heat < 0.5) G.full = 0;
  const dmg = DPS * power() * (1 + 0.25 * P("sharp")) * G.n,
    B = Math.min(64, 4 + G.n * 1.6) * (gunNow() == 3 ? 0.75 + 0.6 * G.heat : 1);
  G.acc += B * dt;
  while (G.acc >= 1) {
    G.acc--;
    const f = FORM[(R() * G.vis) | 0] || FORM[0];
    G.bul.push({ x: G.x + f[0] * G.c * (G.sq || 1), y: f[1] * G.c + 0.4, d: dmg / B, ray: gunNow() == 4 ? [] : null });
    fx("shot");
  }
  if (G.br)
    for (const c of G.ents)
      if (c.k == "crowd") {
        const mine = G.en.filter((e) => e.of == c.id && !e.dead);
        c.v = mine.reduce((s, e) => s + e.pow, 0);
        if (mine.length) c.y = Math.min(...mine.map((e) => e.y));
        else c.y = -99;
      }
  const crack = 1 + 0.4 * P("crack"),
    en = G.en,
    born = [];
  for (const b of G.bul) {
    const y0 = b.y;
    b.y += 44 * dt;
    for (const g of G.ents) {
      if (b.d <= 0) break;
      if (g.y < y0 - 0.6 || g.y > b.y) continue;
      if (g.k == "gate" && g.shoot && !g.used && b.x * g.s > 0) {
        g.acc += b.d * (1 + 0.6 * P("paint"));
        let up = 0;
        let c;
        while (g.acc >= (c = g.cost * (1 + Math.max(0, g.v) / g.soft))) {
          g.acc -= c;
          g.v++;
          up = 1;
        }
        b.d = 0;
        fx("gateHit", g, up, b.x);
      } else if (g.k == "crate" && !g.used && Math.abs(b.x - g.x) < 1.05) {
        g.hp -= b.d * crack;
        b.d = 0;
        fx("crateHit", g);
        if (g.hp <= 0) {
          g.used = 1;
          if (g.gun && G.w == 2) {
            fx("open", g);
            const o = R() < 0.5 ? 1 : -1;
            for (const s of [-1, 1]) {
              const e = { k: "pick", id: ++G.uid, s, x: (s * RW) / 2, y: g.y + 9, kind: s == o ? 3 : 4 };
              born.push(e);
            }
          } else if (g.gun && G.w < 4) {
            G.w++;
            fx("gun", g);
          } else {
            fx("crate", g);
            gain(g.men, g.x);
          }
        }
      }
    }
    if (b.d > 0)
      for (const e of en) {
        if (e.dead || e.y < y0 - e.r || e.y > b.y + e.r || Math.abs(e.x - b.x) > e.r + 0.1) continue;
        G.hot = 0.25;
        if (b.ray) {
          if (b.ray.includes(e.id)) continue;
          b.ray.push(e.id);
          const t = Math.min(b.d, e.hp);
          e.hp -= t;
          b.d -= t * (1 - TUNE.through);
          e.hit = 0.08;
          fx("through", e, b.ray.length);
          if (e.hp <= 0.001) kill(e);
          continue;
        }
        const t = Math.min(b.d, e.hp);
        e.hp -= t;
        b.d -= t;
        e.hit = 0.08;
        if (e.hp <= 0.001) kill(e);
        if (b.d <= 0.001) {
          b.d = 0;
          break;
        }
      }
    const o = G.boss;
    if (b.d > 0 && o && y0 < o.y && b.y >= o.y - 1 && Math.abs(b.x - o.x) < o.r) {
      G.hot = 0.25;
      o.hp -= b.d * crack;
      b.d = 0;
      o.hit = 0.08;
      fx("bossHit", b.x);
    }
  }
  for (const e of born) {
    G.ents.push(e);
    fx("spawn", e);
  }
  G.bul = G.bul.filter((b) => b.d > 0 && b.y < (G.br ? Math.min(RANGE, G.L.len - G.d) : 34));
  if (P("nade") && !G.ad) {
    G.nade -= dt;
    if (G.nade <= 0) {
      let t = null;
      for (const e of en) if (!e.dead && e.y < 24 && e.y > 3 && (!t || e.y < t.y)) t = e;
      if (!t && G.boss && G.boss.y < 22) t = G.boss;
      if (t) {
        G.nade = 5 - P("nade");
        boom(t.x, t.y + 0.5, 1.5, dmg * 0.9);
      }
    }
  }
  /* enemies */
  let hurt = 0,
    hx = 0;
  for (const e of en) {
    if (e.dead) continue;
    e.hit -= dt;
    e.y -= (run + (G.br && e.y > RANGE ? 0 : e.sp)) * dt;
    if (e.side) {
      /* on the other side of the railing they run past */
      if (G.side && G.side != e.side) {
        if (e.y < -6) e.dead = 1;
        continue;
      }
      if (e.y < RANGE && G.side) e.x += clamp(G.x + e.off * G.r * 0.7 - e.x, -3.4 * dt, 3.4 * dt);
    } else if (e.y < (e.kind ? 26 : 17) && e.y > 0) {
      const tx = G.x + e.off * G.r * 0.7;
      e.x += clamp(tx - e.x, -3.4 * dt, 3.4 * dt);
    }
    if (hyp(e.x - G.x, e.y) < G.r + e.r * 0.8) {
      e.dead = 1;
      G.kills++;
      hurt += Math.max(1, Math.ceil(e.pow * (e.kind ? e.hp / e.max : 1)));
      hx = e.x;
      fx("clash", e);
    } else if (e.y < -6) e.dead = 1;
  }
  if (hurt) lose(hurt, "horde", hx);
  if (G.over) return;
  G.en = en.filter((e) => !e.dead);
  /* gates, crates, saws */
  for (const g of G.ents) {
    g.y -= run * dt;
    if (g.k == "gate" && !g.used && g.y <= 0.2) {
      g.used = 1;
      if ((G.x >= 0 ? 1 : -1) == g.s) {
        if (G.br) G.on = g.s;
        apply(g);
      }
    }
    if (g.k == "pick" && !g.used && g.y <= 0.2) {
      g.used = 1;
      if ((G.x >= 0 ? 1 : -1) == g.s) {
        G.kind = g.kind;
        G.w = 3;
        fx("gun", g, 1);
      }
    }
    if (g.k == "crate" && !g.used && g.y < G.r + 0.6 && g.y > -1 && Math.abs(g.x - G.x) < G.r + 0.75) {
      g.used = 1;
      fx("crash", g);
      lose(G.n * 0.3, "crate", g.x);
      if (g.gun && G.w < 4 && !G.br) again();
    }
    if (g.k == "crate" && !g.used && g.y <= -1) {
      g.used = 1;
      if (g.gun && G.w < 4 && !G.br) again();
    }
    if (g.k == "door" && g.y <= G.r + 0.9) {
      G.over = G.n >= g.need ? "win" : "lose";
      G.run = 0;
      G.bul = [];
      fx("door", g, G.over == "win");
      fx("over");
      return;
    }
    if (g.k == "saw") {
      g.x = Math.sin(G.t * g.sp + g.ph) * (RW - 0.9);
      const o = G.r + 0.85 - hyp(g.x - G.x, g.y);
      if (o > 0) {
        G.hitAcc += (3 + G.n * 0.75) * Math.min(1, o) * dt * (1 - 0.33 * P("dodge"));
        if (G.hitAcc >= 1) {
          const k = G.hitAcc | 0;
          G.hitAcc -= k;
          lose(k, "saw", g.x);
        }
      }
    }
    if (G.over) return;
  }
  G.ents = G.ents.filter((g) => g.y > -9);
  /* boss */
  const o = G.boss;
  if (o) {
    o.t += dt;
    o.hit -= dt;
    o.swing = Math.max(0, o.swing - dt * 2.5);
    if (o.y > 11) o.y = Math.max(11, o.y - (run ? run + 2.5 : 2.5) * dt);
    else {
      o.near = (o.near || 0) + dt;
      o.x = Math.sin(o.t * 0.55) * 1.5;
      if (o.near > 17) o.y -= 1.1 * dt;
      o.cd -= dt;
      if (o.cd <= 0) {
        o.cd = Math.max(1.7, 2.7 - 0.08 * G.lv);
        o.c = (o.c || 0) + 1;
        if (o.c % 3 == 0)
          spawnHorde(
            {
              m: Math.round(6 + Math.min(14, G.lv * 1.5)),
              hp: Math.max(1, dmg * 0.045),
              pow: Math.max(1, Math.round(G.L.par * 0.012)),
              x0: -2.6,
              x1: 2.6,
            },
            o.y - 0.5,
          );
        else {
          /* two circles always leave one safe place: the middle, or the far edge */
          const sg = G.x > 0 ? 1 : -1,
            two = G.lv >= 5,
            mid = Math.abs(G.x) < 1.1;
          o.tele.push({ x: two ? (mid ? clamp(G.x, -0.2, 0.2) : sg * 2.25) : clamp(G.x, -2.2, 2.2), t: 1.05 });
          if (two) o.tele.push({ x: (mid ? 1 : -1) * sg * 2.3, t: 1.35 });
          fx("tele");
        }
      }
    }
    for (const s of o.tele) {
      s.t -= dt;
      if (s.t <= 0) {
        o.swing = 1;
        fx("slam", s.x);
        const g = Math.min(G.r, 1.2) * 0.6 + 1.25 - Math.abs(s.x - G.x);
        if (g > 0) lose((2 + G.n * 0.3 * Math.min(1, g / 1.1)) * (1 - 0.33 * P("dodge")), "slam", s.x);
      }
    }
    o.tele = o.tele.filter((s) => s.t > 0);
    if (G.over) return;
    if (o.y < 1.6) {
      lose(G.n, "boss");
      return;
    }
    if (o.hp <= 0) {
      G.boss = null;
      G.bossDone = true;
      for (const e of G.en) kill(e);
      G.en = [];
      G.over = "win";
      fx("bossDie", o);
      fx("over");
    }
  }
};

export { FORM, G, GUNS, PERKS, RW, SHOWN, TUNE, gunNow, helpN, makeLevel, mark, newRun, save, setFx, setSave, step };
