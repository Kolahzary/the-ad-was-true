// Dig to the fish: drawing and menus. The rules are in rules.ts, the levels in levels.ts.
import {
  $,
  chaptersOf,
  figures,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { clamp } from "../../../shared/maths.ts";
import {
  C,
  DUCK,
  door,
  duck,
  sponge,
  spot,
  fish,
  grass,
  hand,
  mix,
  outline,
  sky,
  soil,
  star,
  stone,
  wish,
  type Mood,
  type Outline,
} from "./art";
import { Tunnel } from "./finger";
import { chapters, levels } from "./levels";
import { CELL, COLOURS, DT, Dig, GRASS, GX, GY, H, LAVA, W, thirst, type Cause, type Level, type P } from "./rules";
import { danger, play, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause";
interface Save {
  done: Record<string, number>;
  known: string[];
  seen: boolean;
}
let save: Save = { done: {}, known: [], seen: false };
let game: Dig,
  level: Level = levels[0],
  mode: Mode = "menu",
  hinted = false,
  /** Seconds into the hint, or -1. */
  hintT = -1,
  tipT = 0,
  overAt = 0,
  adT = 0,
  time = 0,
  left = 0,
  shake = 0,
  bored = 0,
  shownStars = -1;
const store = () => keep("digfish", JSON.stringify(save));
const bits = makeBits();
const label = (id: string) => list.label(id);
/* once it is over, water that still sloshes about changes nothing */
const earned = () => Math.max(1, (game.outcome?.stars || game.stars) - (hinted ? 1 : 0));

/* ---------- where the world is on the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let dpr = 1,
  S = 1,
  OX = 0,
  OY = 0,
  /* the part of the world the screen shows */
  x0 = 0,
  x1 = W,
  y0 = 0,
  y1 = H;
const layer = () => document.createElement("canvas");
let behind = layer(),
  front = layer(),
  texture = layer(),
  rocky = layer(),
  painted = -1;
const paper = (c: HTMLCanvasElement) => {
  c.width = cv.width;
  c.height = cv.height;
  const q = c.getContext("2d")!;
  q.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr);
  return q;
};
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    top = px("--sat") + 54,
    room = innerHeight - top - px("--sab");
  S = Math.min(innerWidth / W, room / (H - 6));
  OX = (innerWidth - W * S) / 2;
  OY = top + Math.max(0, room - H * S) * 0.45;
  x0 = -OX / S;
  x1 = x0 + innerWidth / S;
  y0 = -OY / S;
  y1 = y0 + innerHeight / S;
  const b = paper(behind);
  sky(b, x0, y0, x1, GRASS + 8);
  soil(paper(texture), x0, x1, y1, false);
  stone(paper(rocky), x0, x1, y1);
  b.save();
  b.beginPath();
  b.rect(x0, GRASS + 2, x1 - x0, y1);
  b.clip();
  soil(b, x0, x1, y1, true);
  b.restore();
  painted = -1;
};
const world = (e: { clientX: number; clientY: number }): P => [(e.clientX - OX) / S, (e.clientY - OY) / S];

/* ---------- drawing ---------- */
const inScreen = (q: CanvasRenderingContext2D, f: () => void) => {
  q.save();
  q.setTransform(1, 0, 0, 1, 0, 0);
  f();
  q.restore();
};
/** Everything solid. Only painted again when the earth has changed: at once under a finger, a little later when lava melts it. */
let paintedAt = 0;
const ground = () => {
  if (painted === game.dug || (painted >= 0 && !tunnel.at && time > paintedAt && time - paintedAt < 0.06)) return;
  const fresh = painted < 0;
  painted = game.dug;
  paintedAt = time;
  const q = fresh ? paper(front) : front.getContext("2d")!;
  /* only the part that changed, with room for the lines around it */
  const edge = 24,
    [a0, b0, a1, b1] = game.where,
    part = fresh ? [0, 0, W, H] : [a0 - edge, b0 - edge, a1 + edge, b1 + edge],
    near = [part[0] - 10, part[1] - 10, part[2] + 10, part[3] + 10];
  game.where = [W, H, 0, 0];
  q.save();
  if (!fresh) {
    /* whole pixels, or the seams would show */
    const [l, r] = [part[0], part[2]].map((x) => Math.round((OX + x * S) * dpr)),
      [u, d] = [part[1], part[3]].map((y) => Math.round((OY + y * S) * dpr));
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.beginPath();
    q.rect(l, u, r - l, d - u);
    q.clip();
    q.clearRect(l, u, r - l, d - u);
    q.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr);
  }
  const fill = (o: Outline, what: HTMLCanvasElement | string, sides: boolean) => {
      q.save();
      q.clip(o.body);
      if (typeof what === "string") {
        q.fillStyle = what;
        q.fillRect(0, 0, W, H);
      } else inScreen(q, () => q.drawImage(what, 0, 0));
      /* light from above, shadow below */
      q.lineCap = "round";
      q.strokeStyle = "rgba(35,18,59,.22)";
      q.lineWidth = 9;
      q.stroke(o.edge);
      q.strokeStyle = "rgba(255,240,200,.38)";
      q.lineWidth = 7;
      q.stroke(o.top);
      q.restore();
      if (!sides) return;
      /* the earth goes on around the world */
      q.save();
      q.beginPath();
      q.rect(x0, GRASS, 0.5 - x0, y1);
      q.rect(W - 0.5, GRASS, x1 - W + 1, y1);
      q.rect(x0, H - 0.5, x1 - x0, y1 - H + 1);
      q.clip();
      inScreen(q, () => q.drawImage(texture, 0, 0));
      q.restore();
    },
    line = (o: Outline, w: number) => {
      q.lineCap = "round";
      q.strokeStyle = C.ink;
      q.lineWidth = w;
      q.stroke(o.edge);
    };
  const seen = game.shown(near),
    earth = outline(seen.earth, 0, near),
    crust = outline(seen.crust, 0, near),
    rock = outline(game.rock, 0, near);
  fill(earth, texture, true);
  line(earth, 2.6);
  q.save();
  q.beginPath();
  q.rect(-5, 0, W + 10, GRASS + 9);
  q.clip();
  grass(q, earth.top);
  q.restore();
  /* a few blades, only where there is ground to stand on */
  q.strokeStyle = "#4cb648";
  q.lineWidth = 2.6;
  q.lineCap = "round";
  q.beginPath();
  for (let x = Math.ceil(x0 / 13) * 13; x < x1; x += 13) {
    const at = x + spot(x, 3) * 9,
      i = Math.round(at / CELL);
    if (i > 0 && i < GX - 1 && game.earth[7 * GX + i] < 0) continue;
    const high = 5 + spot(x, 8) * 6;
    q.moveTo(at, GRASS);
    q.quadraticCurveTo(at, GRASS - high * 0.6, at + (spot(x, 5) - 0.5) * 9, GRASS - high);
  }
  q.stroke();
  for (const [a, b] of [
    [x0, 0],
    [W, x1],
  ])
    if (b - a > 1) {
      const p = new Path2D();
      p.moveTo(a - 9, GRASS);
      p.lineTo(b + 9, GRASS);
      q.save();
      q.beginPath();
      q.rect(a, 0, b - a, GRASS + 9);
      q.clip();
      grass(q, p);
      q.restore();
    }
  fill(crust, C.crust, false);
  line(crust, 2.4);
  fill(rock, rocky, false);
  line(rock, 2.8);
  q.restore();
};
/** Drops that touch become one body of water. */
const field = [new Float32Array(GX * GY), new Float32Array(GX * GY)];
const melt = (kind: number) => {
  const f = field[kind],
    r = 11.5;
  f.fill(0);
  let some = false;
  for (let i = 0; i < game.n; i++) {
    if (game.kind[i] !== kind) continue;
    some = true;
    const px = game.x[i] + game.vx[i] * left,
      py = game.y[i] + game.vy[i] * left,
      i0 = Math.max(0, Math.ceil((px - r) / CELL)),
      i1 = Math.min(GX - 1, Math.floor((px + r) / CELL)),
      j0 = Math.max(0, Math.ceil((py - r) / CELL)),
      j1 = Math.min(GY - 1, Math.floor((py + r) / CELL));
    for (let j = j0; j <= j1; j++)
      for (let k = i0; k <= i1; k++) {
        const d = 1 - ((k * CELL - px) ** 2 + (j * CELL - py) ** 2) / (r * r);
        if (d > 0) f[j * GX + k] += d * d;
      }
  }
  return some;
};
/** Lava that melts its way down shows it: the earth under it has glowing cracks. Lava that stays has none. */
const cracks = () => {
  g.save();
  g.lineCap = g.lineJoin = "round";
  for (const [x, y] of game.melting(20)) {
    const n = Math.round(x),
      deep = 20 + spot(n, 3) * 12,
      side = spot(n, 5) < 0.5 ? -1 : 1,
      glow = 0.75 + 0.25 * Math.sin(time * 2.4 + n);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + side * 5, y + deep * 0.45);
    g.lineTo(x - side * 3, y + deep * 0.7);
    g.lineTo(x + side * 2, y + deep);
    for (const [color, width, alpha] of [
      ["#ff7a1a", 9, 0.35 * glow],
      [C.lava, 4.5, 1],
      [C.lavaL, 2, glow],
    ] as const) {
      g.globalAlpha = alpha;
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
  }
  g.restore();
};
let water: Outline | null = null;
const liquid = (kind: number) => {
  if (kind !== LAVA) water = null;
  if (!melt(kind)) return;
  const o = outline(field[kind], 0.5);
  if (kind !== LAVA) water = o;
  g.lineCap = "round";
  if (kind === LAVA) {
    g.save();
    g.strokeStyle = "rgba(255,150,40,.28)";
    g.lineWidth = 16 + Math.sin(time * 3) * 3;
    g.stroke(o.edge);
    g.restore();
    g.fillStyle = C.lava;
    g.fill(o.body);
    g.save();
    g.clip(o.body);
    g.strokeStyle = C.lavaD;
    g.lineWidth = 7;
    g.stroke(o.edge);
    g.fillStyle = C.lavaL;
    for (let i = 0; i < game.n; i++)
      if (game.kind[i] === LAVA && spot(i, 4) < 0.22) {
        const p = Math.sin(time * 1.6 + spot(i, 9) * 6.3);
        if (p < 0) continue;
        g.beginPath();
        g.ellipse(game.x[i], game.y[i], 7 * p, 4 * p, 0, 0, 7);
        g.fill();
      }
    g.strokeStyle = C.lavaL;
    g.lineWidth = 5;
    g.stroke(o.top);
    g.restore();
  } else {
    g.fillStyle = C.water;
    g.fill(o.body);
    g.save();
    g.clip(o.body);
    g.strokeStyle = C.waterD;
    g.lineWidth = 6;
    g.stroke(o.edge);
    g.strokeStyle = C.waterL;
    g.lineWidth = 6;
    g.stroke(o.top);
    g.fillStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i < game.n; i++)
      if (game.kind[i] !== LAVA && spot(i, 2) < 0.16) {
        g.beginPath();
        g.arc(game.x[i], game.y[i], 1.8, 0, 7);
        g.fill();
      }
    g.restore();
  }
  g.strokeStyle = C.ink;
  g.lineWidth = 2.2;
  g.stroke(o.edge);
};
/** Where the water stands in a bowl, from how many drops are in it. */
const SPACE = 50;
const surface = (i: number, n = game.got[i]) => {
  const f = game.level.fish[i];
  return f.y + f.h - Math.min(f.h - 2, (n * SPACE) / f.w);
};
/* how each fish lies or swims, following slowly */
const swim = [0, 1, 2].map(() => ({ x: 0, y: 0, side: 1, turn: 0 }));
const drawFish = (dt: number) => {
  game.level.fish.forEach((f, i) => {
    const s = swim[i],
      o = game.outcome,
      full = clamp(game.got[i] / game.need[0], 0, 1),
      mood: Mood = o?.won
        ? "happy"
        : o?.cause === "lava" && o.fish === i
          ? "fried"
          : o?.cause === "dry" && game.got[i] < game.need[0]
            ? "faint"
            : full >= 1
              ? "ok"
              : "dry",
      k = Math.min(1.25, (f.w - 8) / 77),
      floor = f.y + f.h - 17 * k,
      free = mood === "ok" || mood === "happy";
    let tx = f.x,
      ty = floor,
      turn = 0;
    if (free) {
      const wide = f.w / 2 - 26 * k,
        t = time * (mood === "happy" ? 2.6 : 1.4) + i * 2;
      tx = f.x + Math.sin(t) * wide;
      ty = Math.min(floor, Math.max(surface(i) + 15 * k, f.y + 10) + Math.sin(t * 2.3) * 4);
      s.side = Math.cos(t) > 0 ? 1 : -1;
      if (mood === "happy" && !still) ty -= Math.max(0, Math.sin(time * 5 + i)) * 30;
    } else {
      /* on the dry floor it flaps */
      const flap = mood === "dry" ? Math.max(0, Math.sin(time * 6 + i * 2)) : 0;
      ty = floor - flap * 7 * (1 - full * 0.6);
      turn = mood === "faint" ? Math.PI * 0.92 : (0.16 - flap * 0.32) * (1 - full);
      const near = nearest(f.x);
      if (mood === "dry" && near) s.side = near > f.x ? 1 : -1;
    }
    const go = Math.min(1, dt * 9);
    s.x = s.x ? mix(s.x, tx, go) : tx;
    s.y = s.y ? mix(s.y, ty, go) : ty;
    s.turn = mix(s.turn, turn, go);
    fish(g, s.x, s.y, k, mood, time + i * 1.3, s.side, s.turn * s.side);
  });
};
/* where each duck sits, following slowly */
const ride = [0, 1].map(() => ({ y: 0, side: 1 }));
const drawDucks = (dt: number) => {
  game.level.ducks?.forEach((d, i) => {
    const s = ride[i],
      k = Math.min(1, (d.w - 6) / 50),
      up = game.open[i] >= 0,
      floor = d.y + d.h - 8 * k,
      stands = (n: number) => d.y + d.h - Math.min(d.h + 4, (n * SPACE) / d.w),
      afloat = game.held[i] > 3,
      ty = Math.min(floor, stands(game.held[i]) - 1);
    /* how high the duck has to come */
    const y = stands(game.lift[i]);
    g.strokeStyle = DUCK[i].light;
    g.lineWidth = 3;
    g.globalAlpha = up ? 0.35 : 0.95;
    g.setLineDash([6, 5]);
    g.beginPath();
    g.moveTo(d.x - d.w / 2 + 2, y);
    g.lineTo(d.x + d.w / 2 - 2, y);
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
    s.y = s.y ? mix(s.y, ty, Math.min(1, dt * 7)) : ty;
    const sway = afloat && !still ? Math.sin(time * 2.4 + i * 2) : 0;
    duck(g, d.x + sway * Math.max(0, d.w / 2 - 25 * k) * 0.5, s.y + sway, k, i, i ? -1 : 1, sway * 0.07);
  });
};
/** The bowls of the ducks have a rim in their colour, and so has the door. */
const drawDoors = () => {
  game.level.ducks?.forEach((d, i) => {
    for (const side of [-1, 1]) {
      g.beginPath();
      g.roundRect(d.x + side * (d.w / 2 + 4.5) - 5.5, d.y - 3, 11, 12, 4);
      g.fillStyle = DUCK[i].body;
      g.fill();
      g.strokeStyle = C.ink;
      g.lineWidth = 2.4;
      g.stroke();
    }
    door(g, d.door.bar, i, game.open[i] < 0 ? 0 : still ? 1 : clamp((game.t - game.open[i]) * 2.5, 0, 1));
  });
};
/** How far each sponge has swollen on the screen, following slowly. */
const swollen = [0, 0, 0];
const drawSponges = (dt: number) => {
  game.level.sponges?.forEach((q, i) => {
    swollen[i] = mix(swollen[i], game.full[i] >= 0 ? 1 : (game.drank[i] / thirst(q)) * 0.9, Math.min(1, dt * 9));
    sponge(g, q.bar, swollen[i]);
  });
};
/** Which way the closest water is. */
const nearest = (x: number) => {
  let best = 0,
    far = 1e9;
  for (let i = 0; i < game.n; i += 7)
    if (game.kind[i] !== LAVA && Math.abs(game.x[i] - x) < far && Math.abs(game.x[i] - x) > 12) {
      far = Math.abs(game.x[i] - x);
      best = game.x[i];
    }
  return best;
};
/** On the wall of each bowl: how far the water has to come for one, two and three stars. */
const marks = (stars: boolean) => {
  game.level.fish.forEach((f, i) => {
    game.need.forEach((n, j) => {
      const y = surface(i, n) + 1,
        on = game.got[i] >= n;
      if (stars) {
        star(g, f.x + f.w / 2 + 4.5, y, on ? 8.5 : 7, on);
        return;
      }
      g.strokeStyle = on ? C.gold : "#fff";
      g.lineWidth = 2.5;
      g.globalAlpha = on ? 0.9 : 0.45;
      g.setLineDash([5, 5]);
      g.beginPath();
      g.moveTo(f.x - f.w / 2 + 3, y);
      g.lineTo(f.x + f.w / 2 - 3, y);
      g.stroke();
      g.globalAlpha = 1;
      g.setLineDash([]);
    });
  });
};
const tunnel = new Tunnel();
let handAt: P | null = null,
  handAlpha = 1;
const draw = (dt: number) => {
  time += dt;
  shake = Math.max(0, shake - dt * 30);
  const jx = still ? 0 : (Math.random() - 0.5) * shake,
    jy = still ? 0 : (Math.random() - 0.5) * shake;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(behind, 0, 0);
  g.setTransform(S * dpr, 0, 0, S * dpr, (OX + jx) * dpr, (OY + jy) * dpr);
  ground();
  liquid(0);
  liquid(LAVA);
  marks(false);
  drawDucks(dt);
  drawFish(dt);
  /* the fish is in the water, not in front of it */
  if (water) {
    g.save();
    g.beginPath();
    for (const f of game.level.fish) g.rect(f.x - f.w / 2, f.y, f.w, f.h);
    g.clip();
    g.fillStyle = "rgba(60,190,255,.2)";
    g.fill(water.body);
    g.restore();
  }
  g.setTransform(1, 0, 0, 1, jx * dpr, jy * dpr);
  g.drawImage(front, 0, 0);
  g.setTransform(S * dpr, 0, 0, S * dpr, (OX + jx) * dpr, (OY + jy) * dpr);
  cracks();
  marks(true);
  drawDoors();
  drawSponges(dt);
  game.level.fish.forEach((f, i) => {
    if (!game.outcome && game.got[i] < game.need[0] * 0.6) wish(g, swim[i].x + 22, f.y - 14, time + i);
  });
  if (hintT >= 0) hintLine();
  bits.draw(g, dt);
  if (tunnel.at && mode === "play") {
    g.strokeStyle = "rgba(255,255,255,.85)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(...tunnel.at, 17, 0, 7);
    g.stroke();
    /* the finger was quicker: dots show what will still be dug */
    if (tunnel.rest.reduce((sum, line) => sum + long(line), 0) > 24) {
      g.save();
      g.lineCap = g.lineJoin = "round";
      g.setLineDash([1, 9]);
      g.lineWidth = 4;
      g.beginPath();
      for (const line of tunnel.rest) line.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.stroke();
      g.restore();
    }
  }
  if (handAt) hand(g, handAt[0], handAt[1], 1, handAlpha);
};

/* ---------- the hint: a hand goes along a good way ---------- */
const HINT = 210;
const along = (p: P[], far: number): { at: P; done: boolean } => {
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (far <= d) return { at: [mix(a[0], b[0], far / d), mix(a[1], b[1], far / d)], done: false };
    far -= d;
  }
  return { at: p[p.length - 1], done: true };
};
const long = (p: readonly P[]) => p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0);
const hintLine = () => {
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  g.setLineDash([2, 13]);
  g.lineDashOffset = -time * 26;
  for (const [c, w] of [
    [C.ink, 9],
    ["#fff", 5],
  ] as [string, number][]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    for (const s of game.level.way) {
      g.beginPath();
      s.p.forEach((q) => g.lineTo(q[0], q[1]));
      g.stroke();
    }
  }
  g.restore();
};
const hintStep = (dt: number) => {
  if (hintT < 0) return;
  hintT += dt;
  let t = hintT * HINT;
  for (const s of game.level.way) {
    /* where the order in time matters, the hand waits too */
    const rest = (s.wait ?? 0) * HINT;
    if (t < rest) {
      handAt = s.p[0];
      handAlpha = 0.9;
      return;
    }
    t -= rest;
    const l = long(s.p) + 60;
    if (t < l) {
      handAt = along(s.p, t).at;
      handAlpha = 0.9;
      return;
    }
    t -= l;
  }
  /* once more, then the line stays for a while */
  handAt = null;
  if (t > HINT * 6) hintT = -1;
};
const hint = () => {
  if (mode !== "play" || game.outcome) return;
  hinted = true;
  hintT = 0;
  shownStars = -1;
  tip(`${t(level.say ?? "One good way.")} ${t("A hint costs one star.")}`, level.say ? 9 : 5);
};

/* ---------- what happens ---------- */
const tip = (what: string, s = 3) => {
  $("tip").textContent = what;
  tipT = s;
};
const happen = () => {
  let close = 0;
  for (let i = 0; i < game.n; i++)
    if (game.kind[i] === LAVA)
      for (const f of game.level.fish)
        if (Math.abs(game.x[i] - f.x) < f.w) close = Math.max(close, 1 - (f.y - game.y[i]) / 170);
  danger.near = mode === "play" ? clamp(close, 0, 1) : 0;
  danger.fill = clamp(Math.min(...game.got) / game.need[2], 0, 1);
  for (const e of game.events) {
    if (e.what === "steam") {
      bits.burst(e.x, e.y - 4, 3, ["#ffffffd0", "#e8e4f5c0"], 50, -90, 5, 0.9);
      play("steam");
    }
    if (e.what === "splash") {
      const i = Math.max(0, e.n ?? 0),
        f = game.level.fish[i];
      if (Math.random() < 0.5)
        bits.burst(f.x + (Math.random() - 0.5) * f.w * 0.5, surface(i), 1, [C.waterL], 60, 260, 2.4, 0.4);
      play("splash");
    }
    if (e.what === "drink" && mode === "play") play("drink");
    if (e.what === "full") {
      bits.burst(e.x, e.y, 9, [C.waterL, "#8fe0cf"], 90, 240, 3, 0.5);
      if (mode === "play") play("full");
    }
    if (e.what === "door") {
      const i = e.n ?? 0,
        d = game.level.ducks![i];
      bits.burst(e.x, e.y, 14, [DUCK[i].body, DUCK[i].light, "#a9a4c4"], 120, 240, 3.6, 0.7);
      bits.burst(d.x, d.y, 8, [DUCK[i].light, C.waterL], 90, 200, 3, 0.6);
      if (mode === "play") play("door");
    }
    if (e.what === "star") {
      const f = game.level.fish[0];
      bits.burst(f.x + f.w / 2, surface(0), 9, [C.gold, "#fff0a3"], 110, 160, 3.4, 0.7);
      if (mode === "play") play("star");
    }
  }
  game.events.length = 0;
};
const ended = () => {
  const o = game.outcome!,
    f = game.level.fish[o.fish];
  tunnel.stop();
  if (o.won) {
    play("win");
    for (const q of game.level.fish)
      bits.burst(q.x, q.y, 34, [C.gold, C.fish, C.water, "#8fdf5a", "#fff"], 230, 330, 4, 1.4, 2);
  } else if (o.cause === "lava") {
    play("fried");
    shake = 14;
    bits.burst(f.x, f.y + f.h * 0.6, 30, [C.lava, C.lavaL, "#5b4a63"], 190, 260, 4, 0.9);
  } else play("dry");
};
const digOn = (dt: number) => {
  const { some, hard } = tunnel.dig(game, dt),
    at = tunnel.at;
  if (some) {
    play("dig");
    if (at && Math.random() < 0.6) bits.burst(...at, 2, ["#a9683a", "#7a4230", "#c9a386"], 90, 420, 3, 0.45);
  } else if (hard) {
    play("rock");
    if (level === levels[1]) tip(t("Rock can't be dug. Go around it."), 2);
  }
};

/* ---------- levels and cards ---------- */
const NEW: Record<string, [(q: CanvasRenderingContext2D) => void, string]> = {
  lava: [
    (q) => pool(q, C.lava, C.lavaL),
    t("Lava. If it touches the fish, that's lunch. Don't open it, and don't dig right next to it."),
  ],
  empty: [
    (q) => {
      q.fillStyle = "#96562f";
      q.fillRect(0, 0, 64, 64);
      q.fillStyle = "#472623";
      q.fillRect(13, 14, 38, 34);
      q.beginPath();
      q.moveTo(11, 22);
      q.lineTo(11, 50);
      q.lineTo(53, 50);
      q.lineTo(53, 22);
      q.lineJoin = q.lineCap = "round";
      q.strokeStyle = C.ink;
      q.lineWidth = 11;
      q.stroke();
      q.strokeStyle = "#a9a4c4";
      q.lineWidth = 6;
      q.stroke();
    },
    t("An empty bowl. Nobody lives there, and water that runs in is lost. Go around it."),
  ],
  melt: [
    (q) => {
      pool(q, C.lava, C.lavaL);
      q.strokeStyle = "#fff";
      q.lineWidth = 5;
      q.lineCap = q.lineJoin = "round";
      q.beginPath();
      q.moveTo(32, 34);
      q.lineTo(32, 56);
      q.moveTo(23, 47);
      q.lineTo(32, 56);
      q.lineTo(41, 47);
      q.stroke();
    },
    t("This lava melts its way down as soon as you start to dig. The water has to be there first. Rock stops it."),
  ],
  stone: [
    (q) => pool(q, C.crust, "#8d7b98"),
    t("Water on lava makes a lid of stone. Below it, the lava still melts its way down."),
  ],
  climb: [
    (q) => {
      q.fillStyle = "#96562f";
      q.fillRect(0, 0, 64, 64);
      q.lineCap = q.lineJoin = "round";
      for (const [c, w] of [
        [C.ink, 19],
        [C.water, 13],
      ] as [string, number][]) {
        q.strokeStyle = c;
        q.lineWidth = w;
        q.beginPath();
        q.moveTo(15, 16);
        q.lineTo(15, 38);
        q.quadraticCurveTo(15, 50, 32, 50);
        q.quadraticCurveTo(49, 50, 49, 38);
        q.lineTo(49, 20);
        q.stroke();
      }
      q.strokeStyle = "#fff";
      q.lineWidth = 4;
      q.beginPath();
      q.moveTo(49, 40);
      q.lineTo(49, 20);
      q.moveTo(42, 27);
      q.lineTo(49, 20);
      q.lineTo(56, 27);
      q.stroke();
      q.fillStyle = "#a9a4c4";
      q.fillRect(28, 0, 8, 34);
    },
    t("Water climbs. Under the wall and up again, as high as the pond still stands on the other side."),
  ],
  duck: [
    (q) => {
      q.fillStyle = "#96562f";
      q.fillRect(0, 0, 64, 64);
      duck(q, 30, 34, 0.95, 0);
      door(q, [14, 52, 50, 52, 6], 0, 0);
    },
    t("A duck. When it floats up to the line, the door in its colour opens, and it stays open."),
  ],
  ducks: [
    (q) => {
      q.fillStyle = "#96562f";
      q.fillRect(0, 0, 64, 64);
      duck(q, 20, 26, 0.65, 0);
      duck(q, 46, 26, 0.65, 1, -1);
      door(q, [12, 45, 27, 45, 5], 0, 0);
      door(q, [38, 45, 53, 45, 5], 1, 0);
    },
    t("Two ducks. Yellow opens yellow, violet opens violet. The dots say it too. You may not need both."),
  ],
  sponge: [
    (q) => {
      q.fillStyle = "#96562f";
      q.fillRect(0, 0, 64, 64);
      for (const [y, full] of [
        [19, 0],
        [47, 1],
      ]) {
        q.lineCap = "butt";
        for (const [c, w] of [
          [C.ink, 15],
          ["#a9a4c4", 10],
        ] as [string, number][]) {
          q.strokeStyle = c;
          q.lineWidth = w;
          q.beginPath();
          q.moveTo(0, y);
          q.lineTo(12, y);
          q.moveTo(52, y);
          q.lineTo(64, y);
          q.stroke();
        }
        sponge(q, [18, y, 46, y, 6], full);
      }
    },
    t(
      "A sponge in a gap. It drinks half of what runs through. When it is full, it is so fat that nothing gets past any more, not even lava.",
    ),
  ],
  three: [
    (q) => {
      fish(q, 21, 17, 0.55, "dry", 1);
      fish(q, 45, 34, 0.55, "dry", 2, -1);
      fish(q, 21, 51, 0.55, "dry", 3);
    },
    t("Three fish and one pond. The driest one counts for your stars."),
  ],
  two: [
    (q) => {
      fish(q, 26, 22, 0.7, "dry", 1);
      fish(q, 40, 46, 0.7, "dry", 2, -1);
    },
    t("Two fish. Both need water, and only the drier one counts for your stars."),
  ],
};
const pool = (q: CanvasRenderingContext2D, c: string, l: string) => {
  q.fillStyle = "#96562f";
  q.fillRect(0, 0, 64, 64);
  q.beginPath();
  q.moveTo(8, 22);
  q.bezierCurveTo(20, 15, 40, 27, 56, 20);
  q.bezierCurveTo(60, 44, 46, 50, 32, 50);
  q.bezierCurveTo(16, 50, 4, 42, 8, 22);
  q.fillStyle = c;
  q.fill();
  q.strokeStyle = C.ink;
  q.lineWidth = 3;
  q.stroke();
  q.beginPath();
  q.moveTo(13, 26);
  q.bezierCurveTo(24, 21, 38, 31, 51, 26);
  q.strokeStyle = l;
  q.lineWidth = 4;
  q.lineCap = "round";
  q.stroke();
};
const icon = (c: HTMLCanvasElement, f: (q: CanvasRenderingContext2D) => void) => {
  const k = Math.min(3, between.dots());
  c.width = c.height = 64 * k;
  const q = c.getContext("2d")!;
  q.scale(k, k);
  f(q);
};
const reset = (l: Level) => {
  level = l;
  game = new Dig(l);
  hinted = false;
  hintT = -1;
  tunnel.stop();
  handAt = null;
  overAt = left = shake = bored = tipT = 0;
  shownStars = -1;
  painted = -1;
  bits.clear();
  for (const s of swim) s.x = s.y = s.turn = 0;
  for (const s of ride) s.y = 0;
  swollen.fill(0);
  $("tip").textContent = "";
};
const go = (id: string) => {
  const l = levels.find((q) => q.id === id)!;
  wake();
  reset(l);
  for (const el of ["menu", "card", "ad"]) show(el, false);
  show("hud", true);
  const name = `${figures(label(id))} ${t(l.name)}`;
  $("name").textContent = name;
  between.played(name, id);
  hud();
  mode = "play";
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k));
  if (!fresh.length) {
    if (l.tip) tip(t(l.tip), 5);
    return;
  }
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${t("Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${NEW[k][1]}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => icon(q, NEW[fresh[i]][0]));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (l.tip) tip(t(l.tip), 5);
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const again = () => {
  if (mode === "play" || mode === "over" || mode === "pause") go(level.id);
};
const hud = () => {
  const n = game.stars ? earned() : 0;
  if (n === shownStars) return;
  shownStars = n;
  $("now").innerHTML = starRow(n);
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
);
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && game.outcome?.won) over();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  for (const el of ["hud", "card", "ad"]) show(el, false);
  $("tip").textContent = "";
  show("menu", true);
  list.paint();
  tellMore(save, (n) => t("{n} new levels are waiting!", { n }));
  tellUpdated(save, $("chapters"));
};
const LOST: Record<Cause, [string, string]> = {
  lava: [t("Fish soup"), t("The lava got there first.")],
  dry: [t("Still thirsty"), t("Too much of the water ran somewhere else.")],
};
const over = () => {
  const o = game.outcome!,
    c = $("card");
  mode = "over";
  const last = level === levels[levels.length - 1],
    many = level.fish.length > 1,
    three = level.fish.length > 2;
  if (o.won) {
    const n = earned(),
      next = levels[levels.indexOf(level) + 1];
    save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
    markWon(save, level.id);
    store();
    const drops = { n: Math.min(...game.got), all: game.need[2] },
      how =
        o.stars === 3
          ? t("Full to the top star.")
          : three
            ? t("The driest one got {n} drops. Three stars take {all}.", drops)
            : many
              ? t("The drier one got {n} drops. Three stars take {all}.", drops)
              : t("It got {n} drops. Three stars take {all}.", drops);
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(last ? "You finished the ad" : three ? "Three happy fish" : many ? "Two happy fish" : "One happy fish")}</h2><p>${how}${hinted ? ` ${t("The hint cost a star.")}` : ""}</p>${next ? `<button class="go" id="nx">${t("Next level")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Levels")}</button></div>`;
    if (next) $("nx").onclick = () => go(next.id);
  } else {
    between.lost();
    const [title, why] = LOST[o.cause!],
      out = o.cause === "lava" ? game.freed() : -1,
      drunk = o.cause === "dry" ? game.drank.reduce((a, b) => a + b, 0) : 0,
      kept = o.cause === "dry" ? game.held.reduce((a, b) => a + b, 0) : 0,
      because =
        out >= 0
          ? game.held.length < 2
            ? t("The duck let the lava out.")
            : COLOURS[out] === "yellow"
              ? t("The yellow duck let the lava out.")
              : t("The violet duck let the lava out.")
          : kept > 9
            ? `${why} ${t(game.held.length > 1 ? "The ducks have {n} drops." : "The duck has {n} drops.", { n: kept })}`
            : drunk > 9
              ? `${why} ${t(game.drank.length > 1 ? "The sponges drank {n} drops." : "The sponge drank {n} drops.", { n: drunk })}`
              : why,
      need =
        o.cause === "dry"
          ? ` ${t(many ? "Each fish needs {n} drops." : "The fish needs {n} drops.", { n: game.need[0] })}`
          : "";
    c.innerHTML = `<h2>${title}</h2><p>${because}${need}</p><button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  }
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  settle(c);
};
const pause = () => {
  if (mode !== "play" || game.outcome) return;
  mode = "pause";
  tunnel.cancel();
  const c = $("card");
  c.innerHTML = `<h2>${t("Paused")}</h2><p>${t("Nothing flows and nothing melts until you are back.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Levels")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`;
  $("on").onclick = () => {
    wake();
    show("card", false);
    mode = "play";
  };
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  $("on").focus({ preventScroll: true });
};

/* The fake ad: the lake is right there, and the hand digs to the lava. The same rules as in the game. */
const AD: Level = {
  id: "ad",
  name: "",
  water: [{ box: [24, 74, 130, 62, 26] }],
  lava: [{ box: [214, 84, 116, 54, 22] }],
  fish: [{ x: 180, y: 410, w: 116, h: 70 }],
  stars: [0.4, 0.6, 0.8],
  way: [
    {
      p: [
        [90, 130],
        [150, 280],
        [180, 400],
      ],
    },
  ],
};
const startAd = () => {
  reset(AD);
  size();
  mode = "ad";
  adT = 0;
  for (const el of ["menu", "hud", "card"]) show(el, false);
  show("ad", true);
  $("cap").textContent = t("Only 1% can save the fish");
};
const adStep = (dt: number) => {
  adT += dt;
  const ease = (a: P, b: P, t: number): P => {
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    },
    rest: P = [300, 470],
    lake: P = [92, 150],
    fire: P = [270, 128],
    bend: P = [236, 260],
    end: P = [184, 398];
  handAlpha = 1;
  handAt =
    adT < 1.4
      ? ease(rest, lake, (adT - 0.3) / 0.9)
      : adT < 2.6
        ? [lake[0] + Math.sin(adT * 9) * 5, lake[1] + Math.abs(Math.sin(adT * 7)) * 6]
        : adT < 3.5
          ? ease(lake, fire, (adT - 2.6) / 0.7)
          : adT < 4.1
            ? ease(fire, bend, (adT - 3.5) / 0.6)
            : adT < 4.8
              ? ease(bend, end, (adT - 4.1) / 0.6)
              : ease(end, rest, (adT - 5) / 0.6);
  if (adT > 3.45 && adT < 4.8) {
    if (tunnel.at) tunnel.move(handAt);
    else tunnel.start(handAt);
    digOn(dt);
  } else tunnel.stop();
  $("cap").textContent = game.outcome
    ? t("The water was right there")
    : adT < 1.4
      ? t("Only 1% can save the fish")
      : adT < 2.6
        ? t("Yes! The water!")
        : adT < 3.6
          ? t("Wait. Where are you going?")
          : t("NO! That is lava!");
  if ((game.outcome && (overAt += dt) > 2) || adT > 14) yourTurn();
};
const yourTurn = () => {
  overAt = 0;
  save.seen = true;
  store();
  show("ad", false);
  handAt = null;
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Dig with your finger. The water really flows, and so does the lava.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`;
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input ---------- */
let pointer = -1;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || pointer >= 0) return;
  pointer = e.pointerId;
  if (!game.outcome) tunnel.start(world(e));
  bored = 0;
  if (hintT < 0) handAt = null;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* gone already */
  }
});
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId !== pointer) return;
  /* a quick finger has been in more places than one since the last picture */
  const all = e.getCoalescedEvents?.() ?? [];
  for (const q of all.length ? all : [e]) tunnel.move(world(q));
});
const lift = (e: PointerEvent) => {
  if (e.pointerId !== pointer) return;
  if (e.type === "pointerup") {
    tunnel.move(world(e));
    tunnel.lift();
  } else tunnel.cancel();
  pointer = -1;
};
cv.addEventListener("pointerup", lift);
cv.addEventListener("pointercancel", lift);
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === "h") hint();
  if (k === "r") again();
  if (k === "p") pause();
  if (k === "escape") {
    if (mode === "play") pause();
    else if (mode !== "ad") menu();
  }
});
$("home").onclick = menu;
$("again").onclick = again;
$("hint").onclick = hint;
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});

/* ---------- loop ---------- */
const tick = (dt: number) => {
  const runs = mode === "play" || mode === "ad" || mode === "over";
  if (mode === "ad") adStep(dt);
  if (mode === "play" && tunnel.at && !game.outcome) digOn(dt);
  if (runs) {
    const before = !!game.outcome;
    for (left += dt / DT; left >= 1; left--) game.step();
    if (!before && game.outcome) ended();
    happen();
  }
  if (mode === "play") {
    hud();
    hintStep(dt);
    /* nobody touched the first level yet: show them how */
    if (level === levels[0] && !save.done[level.id] && hintT < 0) {
      bored += dt;
      const q = (bored - 1) % 2.6;
      handAt = !tunnel.at && !game.outcome && game.got[0] === 0 && bored > 1 ? along(level.way[0].p, q * 190).at : null;
      handAlpha = clamp((2.4 - q) * 3, 0, 1);
    }
    /* the water stands still somewhere, and nobody digs */
    if (game.stands() && !tipT) {
      tip(game.advice(), 6);
      game.quiet = game.slow = 0;
    }
    if (tipT > 0 && (tipT = Math.max(0, tipT - dt)) === 0) $("tip").textContent = "";
    if (game.outcome && (overAt += dt) > (game.outcome.won ? 1.7 : 1.8)) {
      overAt = 0;
      $("tip").textContent = "";
      over();
    }
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(mode === "pause" || mode === "info" ? 0 : dt);
};
const start = async () => {
  save = saved("digfish", save);
  await fonts();
  reset(levels[0]);
  size();
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "play" && !game.outcome) pause();
    else menu();
    return true;
  },
  digfish: {
    get game() {
      return game;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    go,
    menu,
    tick,
    hint,
    tunnel,
    levels,
    view: () => ({ S, OX, OY }),
  },
});
start();
