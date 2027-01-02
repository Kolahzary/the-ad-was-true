// The bus that grows: the town on the screen, steering with a finger, the map, and menus. The rules are in rules.ts, the days in days.ts.
import {
  $,
  chaptersOf,
  clamp,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  makeBits,
  saved,
  settle,
  fingers,
  show,
  starRow,
  still,
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { chapters, levels } from "./days";
import * as R from "./rules";
import type { Grow, Happening, Person, State } from "./rules";
import { mood, play, wake } from "./sound";
import { village } from "./towns";

/* ---------- state ---------- */
type Mode = "menu" | "plan" | "play" | "grow" | "map" | "pause" | "over" | "ad";
interface Save {
  done: Record<string, number>;
  seen: boolean;
}
let save: Save = { done: {}, seen: false };
type Level = (typeof levels)[number];
let day: Level = levels[0],
  s: State = R.start(day),
  mode: Mode = "menu",
  time = 0,
  acc = 0,
  /** How the card that comes at the end is waited for. */
  overAt = -1,
  shake = 0,
  sayT = 0,
  adT = 0,
  adStep = 0,
  /** What the hand in the ad and the player's finger do. */
  stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null,
  finger: [number, number, number] | null = null,
  floats: { x: number; y: number; t: number; what: string; c: string; size: number }[] = [],
  hops: { p: Person; t: number; on: boolean; x: number; y: number }[] = [],
  grownAt = -9;
const keys = new Set<string>();
const store = () => keep("bus", JSON.stringify(save));
const bits = makeBits();
const { C, mix } = A,
  L = R.CELL;
const label = (id: string) => list.label(id);

/* ---------- the camera ---------- */
const cv = $("cv") as HTMLCanvasElement,
  drawing = fingers(cv),
  g = cv.getContext("2d")!;
let dpr = 1,
  W = 360,
  H = 640,
  sat = 0,
  sab = 0,
  /** What is seen now: the middle, and how big. */
  cam = { x: 0, y: 0, k: 1 },
  fly = 1;
const size = () => {
  dpr = Math.min(between.dots(), 2);
  A.forget();
  W = innerWidth;
  H = innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  sat = px("--sat");
  sab = px("--sab");
};
const TOP = () => sat + 86,
  LOW = () => sab + (R.seats(s) > perRow() ? 88 : 56);
/** Near: about eight cells across. Far: the whole town between the bars. */
const near = () => clamp(Math.min(W / 430, H / 590), 0.62, 1.35);
const sideways = () => matchMedia("(min-width: 600px) and (max-height: 520px)").matches;
const goal = () => {
  const p = A.planOf(day);
  if (mode === "plan" || mode === "map") {
    /* the card is below the town, or next to it on a phone held sideways */
    const side = sideways(),
      card = $("plan"),
      wide = side ? card.offsetWidth + 12 : 0,
      low = side ? 8 : card.offsetHeight + 20 + sab,
      top = side ? 6 + sat : sat + (timed() ? 88 : 60),
      k = Math.min((W - wide - (side ? 64 : 0)) / (p.w - 8), (H - top - low) / (p.h - 40));
    return { x: p.w / 2 - (wide - (side ? 64 : 0)) / 2 / k, y: p.h / 2 - (top - low) / 2 / k, k };
  }
  const k = near(),
    ahead = mode === "ad" ? 30 : 46,
    mid = s.back[s.back.length >> 1],
    pull = Math.min(0.3, s.back.length * 0.07);
  let x = mix(s.x, mid.x, pull) + Math.cos(s.a) * ahead * (s.v / 160),
    y = mix(s.y, mid.y, pull) + Math.sin(s.a) * ahead * (s.v / 160);
  /* not past the edge of the town, where there is room enough */
  const hw = W / 2 / k,
    up = (H / 2 - TOP()) / k,
    down = (H / 2 - LOW()) / k;
  x = p.w > hw * 2 ? clamp(x, hw, p.w - hw) : p.w / 2;
  y = p.h > up + down ? clamp(y, up, p.h - down) : (p.h + up - down) / 2;
  return { x, y, k };
};
const follow = (dt: number, now = false) => {
  const q = goal(),
    f = now ? 1 : 1 - Math.exp(-dt * (fly < 1 ? 5 : 7));
  fly = Math.min(1, fly + dt / 0.9);
  cam.x = mix(cam.x, q.x, f);
  cam.y = mix(cam.y, q.y, f);
  cam.k = cam.k * Math.pow(q.k / cam.k, f);
};
const toScreen = (x: number, y: number): [number, number] => [W / 2 + (x - cam.x) * cam.k, H / 2 + (y - cam.y) * cam.k];
const see = (x: number, y: number, r: number) =>
  Math.abs(x - cam.x) < W / 2 / cam.k + r && Math.abs(y - cam.y) < H / 2 / cam.k + r;

/* ---------- drawing ---------- */
/** 0 in the day, 1 when the last lamp goes on. */
const late = () => clamp(s.t / day.dark, 0, 1);
const draw = (dt: number) => {
  time += dt;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = C.grassD;
  g.fillRect(0, 0, W, H);
  g.save();
  const j = shake > 0 && !still ? Math.sin(time * 70) * shake * 9 : 0;
  shake = Math.max(0, shake - dt * 2.4);
  g.translate(W / 2 + j, H / 2);
  g.scale(cam.k, cam.k);
  g.translate(-cam.x, -cam.y);
  const p = A.planOf(day),
    l = late(),
    night = clamp((l - 0.55) / 0.45, 0, 1),
    all = R.stops(day),
    riders = R.riders(s),
    far = mode === "plan" || mode === "map",
    /* signs stay readable when the town is far away */
    big = clamp(0.86 / cam.k, 1, 2.6),
    /* the pictures are made for near and for far, not for the way between */
    grain = Math.max(0.5, (far ? goal().k : near()) * dpr);
  A.streets(g, day, time, see, grain);
  for (const q of all)
    A.field(
      g,
      q,
      time,
      riders.some((p) => p.to === q.id),
    );
  if (day.ferry && s.boat) A.boat(g, day.ferry, s.boat.k, time);
  for (const h of s.holes) A.hole(g, h, time, day, s.t, s.holes.indexOf(h) > 0);
  /* all that stands, from the back to the front */
  const up: { y: number; f: () => void }[] = [];
  p.houses.forEach((h, i) => {
    if (see(h.x + h.w / 2, h.y + h.h / 2, 110)) up.push({ y: h.y + h.h, f: () => A.home(g, h, night, i, grain) });
  });
  for (const t of p.trees)
    if (see(t.x, t.y, 50)) up.push({ y: t.y, f: () => A.wood(g, t.x, t.y, t.r, t.k, time, grain) });
  for (const [x, y] of p.stalls)
    if (see(x * L + 30, y * L + 30, 60)) up.push({ y: y * L + 50, f: () => A.stall(g, x, y) });
  for (const [x, y] of p.walls)
    if (see(x * L + 30, y * L + 30, 60)) up.push({ y: y * L + 58, f: () => A.wall(g, x, y) });
  for (const [x, y, n] of p.gates)
    if (see(x * L + 60, y * L + 30, 100))
      up.push({ y: y * L + 57, f: () => A.gate(g, x, y, n, R.count(s, "roof") > 0, time, far ? Math.min(2, big) : 1) });
  if (day.ferry) {
    const f = day.ferry;
    for (const e of [0, 1]) up.push({ y: (f.ends[e][1] + (e ? f.h : 0)) * L, f: () => A.landing(g, f, e, time) });
  }
  const lit = p.lamps.length;
  p.lamps.forEach(([x, y], i) => {
    if (see(x, y, 60)) up.push({ y, f: () => A.lamp(g, x, y, lampOn(i, lit, l)) });
  });
  s.cars.forEach((c, i) => {
    const [x, y] = R.carAt(c);
    if (see(x, y, 40)) up.push({ y: y + 8, f: () => A.car(g, x, y, c.a, i, night) });
  });
  up.push({ y: s.y + 12, f: () => A.bus(g, s, time, night, clamp(1 - (time - grownAt) * 1.6, 0, 1)) });
  for (const q of up.sort((a, b) => a.y - b.y)) q.f();
  for (const q of [...s.people].sort((a, b) => a.y - b.y))
    if (q.is === "wait" && see(q.x, q.y, 60)) {
      const d = Math.hypot(q.x - s.x, q.y - s.y);
      A.person(g, q.who, q.to, q.x, q.y, time, d < 190 && !far ? 1 : 0);
    }
  for (const h of hops) {
    h.t += dt * 3.2;
    const k = clamp(h.t, 0, 1),
      [bx, by] = nearest(h.x, h.y),
      x = h.on ? mix(h.p.x, bx, k) : mix(bx, h.x, k),
      y = h.on ? mix(h.p.y, by, k) : mix(by, h.y, k);
    A.person(g, h.p.who, h.p.to, x, y - Math.sin(k * Math.PI) * 26, time, 0);
  }
  hops = hops.filter((h) => h.t < 1);
  /* evening */
  if (l > 0.42) {
    const a = clamp((l - 0.42) / 0.58, 0, 1);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = `rgb(${mix(255, 118, a)},${mix(250, 104, a)},${mix(245, 190, a)})`;
    g.fillRect(cam.x - W / cam.k, cam.y - H / cam.k, (W * 2) / cam.k, (H * 2) / cam.k);
    g.globalCompositeOperation = "lighter";
    p.lamps.forEach(([x, y], i) => {
      if (lampOn(i, lit, l) && see(x, y, 90)) glow(x, y - 26, 64, 0.2);
    });
    if (night > 0.1) {
      glow(s.x + Math.cos(s.a) * 62, s.y - 6 + Math.sin(s.a) * 62, 58, 0.36 * night);
      for (const c of s.cars) {
        const [x, y] = R.carAt(c);
        if (see(x, y, 80)) glow(x + Math.cos(c.a) * 40, y + Math.sin(c.a) * 40, 36, 0.3 * night);
      }
    }
    g.globalCompositeOperation = "source-over";
  }
  for (const q of all) {
    const [x, y] = [((q.box[0] + q.box[2] + 1) / 2) * L, ((q.box[1] + q.box[3] + 1) / 2) * L];
    if (see(x, y, 70)) A.pin(g, q.id, x, y - 14, time, big * (far ? 1.12 : 1));
  }
  for (const q of s.people)
    if (q.is === "wait" && see(q.x, q.y, 70))
      A.bubble(g, q, q.x, q.y - (far ? 8 : 26), big * (far ? 0.84 : 0.92), time, left(q));
    else if (q.is === "later" && (far || q.door[0] !== q.x || q.door[1] !== q.y)) later(q, far ? big : 1);
  if (far) {
    for (const h of s.holes)
      if (h.shut.what !== "works" && h.shut.what !== "tide")
        A.warning(g, h, big * (h.shut.bridge === undefined ? 1 : 1.25));
    /* here you are */
    const r = 26 * big * (1 + Math.sin(time * 5) * 0.08);
    g.beginPath();
    g.arc(s.x - Math.cos(s.a) * 20, s.y - Math.sin(s.a) * 20, r, 0, 7);
    g.strokeStyle = C.ink;
    g.lineWidth = 8 * big;
    g.stroke();
    g.strokeStyle = C.gold;
    g.lineWidth = 4 * big;
    g.stroke();
  }
  for (const f of floats) {
    f.t += dt;
    g.globalAlpha = clamp(3 - f.t * 2.4, 0, 1);
    /* over the people, but a long one never leaves the screen */
    g.font = `800 ${f.size}px 'Baloo 2'`;
    const side = W / 2 / cam.k,
      half = Math.min(side, g.measureText(f.what).width / 2 + 4);
    A.words(g, f.what, clamp(f.x, cam.x - side + half, cam.x + side - half), f.y - f.t * 34, f.size, f.c, 5);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.25);
  bits.draw(g, dt);
  g.restore();
  if (mode === "play" || mode === "grow" || mode === "pause") {
    arrows();
    line(l);
    bars();
  } else if (far && timed()) line(l);
  if (stick && (mode === "play" || mode === "ad")) wheel(stick.x, stick.y, stick.dx, stick.dy);
  if (finger) A.hand(g, finger[0], finger[1], finger[2]);
};
const lampOn = (i: number, n: number, l: number) => l >= 0.5 + (0.5 * ((i * 7) % n)) / Math.max(1, n - 1) - 0.001;
const glow = (x: number, y: number, r: number, a: number) => {
  const q = g.createRadialGradient(x, y, 2, x, y, r);
  q.addColorStop(0, `rgba(255,214,120,${a})`);
  q.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = q;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const left = (p: Person) => (p.by ? clamp((p.by - s.t) / p.by, 0, 1) : 0);
/** Somebody who will come with the train: a pale sign on the map. */
/** Days on which something happens at a certain time have the line of the day on the map too. */
const timed = () =>
  !!day.shut?.some((h) => h.what === "tide" || h.bridge !== undefined) || day.fares.some((f) => f.then?.at);
const later = (p: Person, k: number) => {
  g.globalAlpha = 0.6;
  A.bubble(g, p, p.x, p.y - 8, k * 0.85, time, 0);
  g.globalAlpha = 1;
};
/** The part of the bus that is nearest. */
const nearest = (x: number, y: number) =>
  R.spots(s).reduce((a, b) => (Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b));
/** Signs at the edge of the screen: where the riders want to go, and smaller who waits. */
const arrows = () => {
  const box = { l: 24, r: W - 24, t: TOP() + 22, b: H - LOW() - 26 },
    edge = (x: number, y: number): [number, number, number] | null => {
      const [a, b] = toScreen(x, y);
      if (a > box.l - 14 && a < box.r + 14 && b > box.t - 20 && b < box.b + 34) return null;
      const cx = W / 2,
        cy = (box.t + box.b) / 2,
        dx = a - cx,
        dy = b - cy,
        k = Math.min(
          dx ? (dx > 0 ? box.r - cx : box.l - cx) / dx : 1e9,
          dy ? (dy > 0 ? box.b - cy : box.t - cy) / dy : 1e9,
        );
      return [cx + dx * k, cy + dy * k, Math.atan2(dy, dx)];
    };
  const arrow = (x: number, y: number, a: number, r: number, c: string) => {
    g.beginPath();
    g.moveTo(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9));
    g.lineTo(x + Math.cos(a + 0.75) * (r + 1), y + Math.sin(a + 0.75) * (r + 1));
    g.lineTo(x + Math.cos(a - 0.75) * (r + 1), y + Math.sin(a - 0.75) * (r + 1));
    g.closePath();
    g.fillStyle = c;
    g.fill();
  };
  const used: [number, number][] = [];
  for (const p of s.people) {
    if (p.is !== "wait") continue;
    const q = edge(p.x, p.y);
    if (!q || used.some(([x, y]) => Math.hypot(x - q[0], y - q[1]) < 13)) continue;
    used.push([q[0], q[1]]);
    arrow(q[0], q[1], q[2], 6, C.ink);
    g.beginPath();
    g.arc(q[0], q[1], 8, 0, 7);
    g.fillStyle = p.by ? C.gold : "#fff";
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.arc(q[0], q[1], 4.6, 0, 7);
    g.fillStyle = A.PLACES[p.to].c;
    g.fill();
  }
  for (const q of R.stops(day)) {
    const off = R.riders(s).some((p) => p.to === q.id && !p.via.length),
      look = R.riders(s).some((p) => p.via.includes(q.id));
    if (!off && !look) continue;
    const e = edge(q.x, q.y);
    if (!e) continue;
    arrow(e[0], e[1], e[2], 17, C.ink);
    if (off) A.sign(g, q.id, e[0], e[1], 16, 3);
    else A.glasses(g, q.id, e[0], e[1], 1.25);
  }
};
const perRow = () => Math.max(6, Math.floor((Math.min(W, 520) - 96) / 29));
/** The day: from the sun to the moon, with the tide and the match in it. */
const line = (l: number) => {
  /* on the map of a phone held sideways it is above the card */
  const side = mode !== "play" && mode !== "grow" && mode !== "pause" && sideways(),
    w = side ? $("plan").offsetWidth : Math.min(W - 24, 460),
    x = side ? 12 : (W - w) / 2,
    y = sat + 60,
    q = g.createLinearGradient(x, 0, x + w, 0);
  q.addColorStop(0, "#ffd95a");
  q.addColorStop(0.55, "#ff9a5a");
  q.addColorStop(1, "#3a2f86");
  g.beginPath();
  g.roundRect(x, y, w, 14, 7);
  g.fillStyle = q;
  g.fill();
  for (const h of day.shut ?? [])
    if (h.what === "tide") {
      g.save();
      g.clip();
      for (let t = h.from; t < day.dark; t += h.every ?? 1e9) {
        g.fillStyle = "#3f9fe6";
        g.fillRect(x + (w * t) / day.dark, y, (w * h.long) / day.dark, 14);
        A.line(g, [x + (w * t) / day.dark, y, x + (w * t) / day.dark, y + 14], C.ink, 2);
        A.line(g, [x + (w * (t + h.long)) / day.dark, y, x + (w * (t + h.long)) / day.dark, y + 14], C.ink, 2);
      }
      g.restore();
    }
  /* a bridge in its colour for as long as it is shut, the left one above and the right one below */
  for (const h of day.shut ?? [])
    if (h.bridge !== undefined) {
      const a = x + (w * Math.max(0, h.from)) / day.dark,
        b = x + (w * Math.min(day.dark, h.from + h.long)) / day.dark,
        top = y + h.bridge * 7;
      g.save();
      g.beginPath();
      g.roundRect(x, y, w, 14, 7);
      g.clip();
      g.fillStyle = A.BRIDGE[h.bridge];
      g.fillRect(a, top, b - a, 7);
      A.line(g, [a, top, a, top + 7], C.ink, 2);
      A.line(g, [b, top, b, top + 7], C.ink, 2);
      A.line(g, [a, y + 7, b, y + 7], C.ink, 1.4);
      g.restore();
    }
  g.beginPath();
  g.roundRect(x, y, w, 14, 7);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();
  const ball = day.fares.find((f) => f.then?.at);
  if (ball) {
    const mark = ball.to === "G" ? A.note : A.ball;
    if (ball.by) mark(g, x + (w * ball.by) / day.dark, y + 7, 7);
    mark(g, x + (w * ball.then!.at!) / day.dark, y + 7, 7, true);
  }
  for (const [t, n] of [
    [day.three, 3],
    [day.two, 2],
  ]) {
    const a = x + (w * t) / day.dark,
      gone = s.t > t;
    A.line(g, [a, y + 1, a, y + 13], C.ink, 2.4);
    for (let i = 0; i < n; i++)
      star(a + (n === 3 ? -6 - i * 9.5 : 6 + i * 9.5), y + 21, 5.4, gone ? "#8d84ad" : C.gold);
  }
  const mx = x + w * l;
  g.beginPath();
  g.arc(mx, y + 7, 11, 0, 7);
  g.fillStyle = l > 0.8 ? "#e8ecff" : C.gold;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();
};
const bars = () => {
  /* seats: who sits there wants to go where */
  const seats = A.seating(s),
    /* which seats are upstairs matters only where somebody wants to sit there */
    up = s.people.some((p) => p.who === "view") ? seats.length - R.count(s, "roof") * 2 : Infinity,
    row = perRow(),
    rows = Math.ceil(seats.length / row),
    h = rows * 32 + 14,
    bw = Math.min(W - 16, 500),
    bx = (W - bw) / 2,
    by = H - sab - 8 - h;
  g.beginPath();
  g.roundRect(bx, by, bw, h, 18);
  g.fillStyle = "rgba(35,18,59,.82)";
  g.fill();
  seats.forEach((p, i) => {
    const cx = bx + 21 + (i % row) * 29,
      cy = by + 23 + Math.floor(i / row) * 32;
    if (i >= up) {
      g.beginPath();
      g.roundRect(cx - 14.5, cy - 15, 29, 30, 5);
      g.fillStyle = "rgba(255,157,74,.5)";
      g.fill();
    }
    if (p) {
      if (p.via.length) A.glasses(g, p.via[0], cx, cy + 1, 1.05);
      else A.sign(g, p.to, cx, cy, 12.5, 0);
      if (p.by && !p.sad) {
        g.beginPath();
        g.arc(cx, cy, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left(p));
        g.strokeStyle = left(p) < 0.25 ? "#ff5c49" : C.gold;
        g.lineWidth = 3;
        g.stroke();
      }
    } else {
      g.beginPath();
      g.arc(cx, cy, 11.5, 0, 7);
      g.strokeStyle = "rgba(255,255,255,.45)";
      g.lineWidth = 2;
      g.setLineDash([4, 4]);
      g.stroke();
      g.setLineDash([]);
    }
  });
  /* coins, and when it grows next */
  const next = day.grow[s.grown],
    cx = bx + bw - 60,
    cy = by + h / 2;
  g.beginPath();
  g.arc(cx, cy, 11, 0, 7);
  g.fillStyle = C.gold;
  g.fill();
  g.strokeStyle = "#d98a0b";
  g.lineWidth = 3;
  g.stroke();
  g.font = "800 17px 'Baloo 2'";
  g.textAlign = "left";
  g.fillStyle = "#fff";
  g.fillText(figures(next ? `${s.coins}/${next[0]}` : s.coins), cx + 15, cy + 6);
};
const star = (x: number, y: number, r: number, c: string) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fillStyle = C.ink;
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.stroke();
  g.fillStyle = c;
  g.fill();
};
const wheel = (x: number, y: number, dx: number, dy: number) => {
  g.globalAlpha = 0.75;
  g.beginPath();
  g.arc(x, y, 46, 0, 7);
  g.fillStyle = "rgba(35,18,59,.3)";
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.arc(x + dx, y + dy, 21, 0, 7);
  g.fillStyle = "#fff";
  g.fill();
  g.strokeStyle = C.ink;
  g.stroke();
  g.globalAlpha = 1;
};

/* ---------- what happens, told ---------- */
const say = (what: string, sec = 3.2) => {
  $("say").textContent = what;
  sayT = sec;
};
const pop = (x: number, y: number, what: string, c = "#fff", size = 20) =>
  floats.push({ x, y, t: 0, what, c, size: size / Math.min(1, cam.k) });
/** The sentence that was said last about something that goes on for a while. */
const once = (what: string) => {
  if ($("say").textContent !== what || sayT < 1) {
    say(what, 2.6);
    play("full");
  }
};
const some = (a: string[]) => a[Math.floor(Math.random() * a.length)];
/** What the riders say after a bump. */
const BUMPED = ["“That was a wall!”", "“I'd like to get off now.”", "“My hat!”", "“Is this your first day?”"];
const tell = (log: Happening[]) => {
  for (const h of log) {
    if (h.what === "on") {
      hops.push({ p: h.p, t: 0, on: true, x: h.p.x, y: h.p.y });
      play("on");
    } else if (h.what === "off") {
      const q = R.stops(day).find((q) => q.id === h.to)!;
      hops.push({ p: h.p, t: 0, on: false, x: q.x + q.out[0] * 14, y: q.y + q.out[1] * 14 });
      play("off");
      pop(s.x, s.y - 40, figures(`+${h.p.sad ? 1 : R.PAYS[h.p.who]}`), C.gold, 22);
      bits.burst(q.x, q.y - 16, 8, [A.PLACES[h.to].c, C.gold, "#fff"], 130, 300, 3.4, 0.6, 1);
      if (h.p.sad)
        say(
          t(
            h.p.who === "cake"
              ? "“It was a cake. Now it's soup.”"
              : h.p.by
                ? "“They've started without me!”"
                : "“Well!”",
          ),
        );
      else if (h.p.is === "later" && !day.fares[h.p.i].then?.at)
        say(t("“Won't be long! I'd like to go on afterwards.”"), 2.6);
    } else if (h.what === "saw") {
      const q = R.stops(day).find((q) => q.id === h.to)!;
      play("saw");
      pop(s.x, s.y - 40, t("click!"), "#fff", 18);
      bits.burst(q.x, q.y - 16, 7, ["#fff", C.gold], 110, 200, 3, 0.4, 1);
      if (!h.p.via.length) say(t("“Lovely! I've seen it all now.”"), 2.4);
    } else if (h.what === "sail") {
      play("horn");
    } else if (h.what === "land") {
      if (h.bus) play("bump");
    } else if (h.what === "tall") once(t("The gate is too low for an upper deck."));
    else if (h.what === "long")
      once(
        t(
          day.ferry!.wagons
            ? "Too long for the ferry. It takes one wagon."
            : "Too long for the ferry. It takes no wagon.",
        ),
      );
    else if (h.what === "bump") {
      shake = 1;
      play(h.cake ? "cake" : "bump");
      bits.burst(h.x, h.y, 12, ["#fff", "#cfc3ea", C.gold], 190, 420, 3.6, 0.5, 2);
      if (h.cake) say(t("The lady with the cake will tell everybody."), 4);
      else if (R.riders(s).length) say(t(some(BUMPED)), 2.4);
    } else if (h.what === "scrape") {
      play("scrape");
      if (Math.random() < 0.3) bits.burst(h.x, h.y, 2, [C.gold, "#fff"], 110, 200, 2.4, 0.3);
    } else if (h.what === "full") {
      play("full");
      const w = s.people.filter((p) => p.is === "wait" && Math.hypot(p.x - h.x, p.y - h.y) < 4)[0],
        free = R.seats(s) - R.taken(s);
      if (w && R.early(s, w)) {
        pop(h.x, h.y - 60, t("last!"), "#ffb0a0");
        const n = s.people.filter((q) => q !== w && q.to === w.to && q.is !== "there").length;
        say(
          t(
            n === 1
              ? "“A bride comes last. One guest isn't there yet.”"
              : "“A bride comes last. {n} guests aren't there yet.”",
            { n },
          ),
        );
      } else if (w && free >= R.SIZE[w.who] && !R.friends(s, w)) {
        pop(h.x, h.y - 60, t(w.who === "cat" ? "a DOG!" : "a CAT!"), "#ffb0a0");
        say(t(w.who === "cat" ? "“Not with that dog in there.”" : "“Not with that cat in there.”"));
      } else if (w && w.who === "view" && !R.fitting(s, w)) {
        const none = !R.count(s, "roof");
        pop(h.x, h.y - 60, t(none ? "only upstairs!" : "upstairs is full!"), "#ffb0a0");
        /* an upper deck may still come, or never again today */
        const may = day.grow.slice(s.grown).some(([, ups, back]) => !back && ups.includes("roof"));
        if (none)
          say(
            t(
              may
                ? "“I'd like to see something. Come back with an upper deck!”"
                : "“No upper deck? Then I'd rather walk.”",
            ),
          );
      } else if (w && w.who === "piano" && !R.fitting(s, w)) {
        pop(h.x, h.y - 60, t("needs a wagon!"), "#ffb0a0");
        say(t("“The piano needs a wagon of its own.”"));
      } else pop(h.x, h.y - 60, free && w ? t("needs {n} seats", { n: R.SIZE[w.who] }) : t("full!"), "#ffb0a0");
    } else if (h.what === "bell") {
      const w = s.holes.find((q) => q.is === "soon")?.shut.what;
      play(w === "ducks" ? "quack" : w === "parade" ? "band" : w === "tide" ? "sea" : "bell");
      const both = s.holes.filter((q) => q.shut.bridge !== undefined && q.is !== "open").length > 1;
      if (both) say(t("Now both bridges are shut for a while."));
      else if (w === "market") say(t("They're putting up the market on the bridge."));
      if (w === "tide") say(t("The sea is coming."));
      if (w === "parade" && !both) say(t("Here comes the parade."));
    } else if (h.what === "shut") {
      if (s.holes.some((q) => q.is === "shut" && q.shut.what === "train")) play("train");
    } else if (h.what === "honk") play("honk");
    else if (h.what === "arrive") {
      const f = day.fares[h.p.i];
      if (f.then?.at) {
        if (log.find((q) => q.what === "arrive") === h) play("whistle");
        say(
          t(
            f.to === "G"
              ? "The concert is over. Everybody wants to go home."
              : "The match is over. Everybody wants to go home.",
          ),
          4,
        );
      } else {
        play("arrive");
        say(t(f.then ? "“Done! Can you take me with you?”" : "Somebody got off the train."));
      }
    } else if (h.what === "done" || h.what === "dark") {
      overAt = 0;
      stick = null;
      play(h.what);
      if (h.what === "done")
        for (let i = 0; i < 5; i++)
          bits.burst(
            s.x + (i - 2) * 40,
            s.y - 40,
            16,
            [C.gold, "#ff5c49", "#8fd06a", "#4aa8e8"],
            260,
            360,
            4.5,
            1.3,
            2,
          );
    }
  }
};

/* ---------- cards ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "plan"]) show(el, on.includes(el));
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector("button") as HTMLElement | null)?.focus({ preventScroll: true });
};
const setUp = (q: Level) => {
  if (q.town !== day.town) A.forget();
  day = q;
  s = R.start(q);
  acc = 0;
  overAt = -1;
  floats = [];
  hops = [];
  stick = null;
  finger = null;
  grownAt = -9;
  shake = 0;
  keys.clear();
  bits.clear();
  say("", 0);
};
const go = (id: string) => {
  wake();
  setUp(levels.find((q) => q.id === id)!);
  mode = "plan";
  $("name").textContent = `${figures(label(id))} ${t(day.name)}`;
  between.played(`${figures(label(id))} ${t(day.name)}`, id);
  $("tip").textContent = t(day.tip);
  $("drive").textContent = t("Drive");
  only("hud", "plan");
  show("map", false);
  follow(0, true);
  $("drive").focus({ preventScroll: true });
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
  { word: "Day" },
);
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && overAt >= 0 && R.stars(day, s)) finish();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  only("menu");
  say("", 0);
  list.paint(day.id);
  tellMore(save, (n) => t("{n} new days are waiting!", { n }));
  tellUpdated(save, $("chapters"));
};
const drive = () => {
  wake();
  mode = "play";
  only("hud");
  show("map", true);
  fly = 0;
  acc = 0;
};
const map = () => {
  if (mode !== "play" || overAt >= 0) return;
  play("tick");
  mode = "map";
  stick = null;
  fly = 0;
  $("tip").textContent = t("Time stands still while you look.");
  $("drive").textContent = t("Go on");
  only("hud", "plan");
  show("map", false);
  $("drive").focus({ preventScroll: true });
};
const pause = () => {
  if (mode === "plan") return menu();
  if (mode === "map") return drive();
  if (mode !== "play" || overAt >= 0) return;
  mode = "pause";
  stick = null;
  const left = s.people.filter((p) => p.is !== "there").length;
  card(
    `<h2>${t("Engine off")}</h2><p>${t(left === 1 ? "1 person isn't home yet. Time stands still." : "{n} people aren't home yet. Time stands still.", { n: left })}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Days")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  if (drawing()) settle($("card"));
  $("on").onclick = drive;
  $("ag").onclick = () => go(day.id);
  $("lv").onclick = menu;
};
const UPS: Record<Grow, [string, string]> = {
  wagon: ["A wagon", "3 more seats. Longer, and the back swings out."],
  roof: ["Upper deck", "2 more seats, and no longer. A bit slower."],
  engine: ["Strong engine", "Faster, and quicker to get going."],
  brakes: ["Good brakes", "Stops short, and the wider door takes half the time."],
};
const LOSE: Record<Grow, string> = {
  wagon: "3 seats fewer, and shorter.",
  roof: "2 seats fewer, and lower. A bit faster.",
  engine: "All the seats stay, but slower.",
  brakes: "It takes longer to stop, and to get on and off.",
};
/** Who can only come along with this: it stands on the card. */
const asks = (u: Grow) => {
  const who = u === "roof" ? "view" : u === "wagon" ? "piano" : "",
    n = s.people.filter((p) => p.who === who && p.is === "wait").length;
  if (!n) return "";
  return `<em>${
    who === "view"
      ? t(n === 1 ? "One of them only rides upstairs." : "{n} of them only ride upstairs.", { n })
      : t(n === 1 ? "A piano needs one of its own." : "{n} pianos need one each.", { n })
  }</em>`;
};
const grow = () => {
  mode = "grow";
  stick = null;
  play("coins");
  const all = [...new Set(s.choice!)],
    back = s.giving;
  card(
    `<h2>${t(back ? "Something goes back" : "The bus grows!")}</h2><p>${back ? t("It was only borrowed. What can you do without?") : t("{n} coins. What will it be?", { n: s.coins })}</p><div class="ups">${all.map((u) => `<button data-up="${u}"><canvas data-u="${u}"></canvas><div><b>${t(UPS[u][0])}</b><span>${t(back ? LOSE[u] : UPS[u][1])}</span>${asks(u)}</div></button>`).join("")}</div>`,
  );
  for (const c of $("card").querySelectorAll<HTMLCanvasElement>("canvas")) picture(c, c.dataset.u as Grow);
  for (const b of $("card").querySelectorAll<HTMLElement>("[data-up]"))
    b.onclick = () => {
      if (mode !== "grow") return;
      const log: Happening[] = [];
      R.choose(s, b.dataset.up as Grow, log);
      play(back ? "gone" : "grow");
      grownAt = time;
      pop(
        s.x,
        s.y - 50,
        back ? t("Thank you!") : t("{thing}!", { thing: t(UPS[b.dataset.up as Grow][0]) }),
        C.gold,
        24,
      );
      drive();
      fly = 1;
    };
};
const picture = (c: HTMLCanvasElement, u: Grow) => {
  c.width = 96 * 2.5;
  c.height = 62 * 2.5;
  const q = c.getContext("2d")!;
  q.setTransform(2.5, 0, 0, 2.5, 120, 80);
  A.upgrade(q, u);
};
/** What helps, if it wasn't enough, on days that have nothing of their own to say. */
const LOST = [
  "Look at the map first: who goes the same way?",
  "An empty seat on a long way is a seat wasted.",
  "Going back for one person costs more than waiting for two on the way.",
  "The nearest one is not always the next one.",
];
/** The time on the church clock. */
const clock = (sec: number) => {
  const m = 7 * 60 + Math.round((sec / day.dark) * 13 * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};
const finish = () => {
  overAt = -1;
  mode = "over";
  only("hud");
  say("", 0);
  const got = R.stars(day, s),
    next = levels[levels.indexOf(day) + 1],
    out = s.people.filter((p) => p.is !== "there"),
    sad = s.people.filter((p) => p.sad);
  if (got) {
    save.done[day.id] = Math.max(save.done[day.id] ?? 0, got);
    markWon(save, day.id);
    store();
    const more =
      got === 3
        ? t("Nobody could have done it much better.")
        : s.t <= day.three && sad.length
          ? t(
              sad.some((p) => p.who === "cake")
                ? "The third star needs a cake in one piece."
                : "The third star needs everybody there in time.",
            )
          : got === 2
            ? t("By {time} it's three stars.", { time: clock(day.three) })
            : t("By {time} it's two stars.", { time: clock(day.two) });
    card(
      `<div class="st big">${starRow(got)}</div><h2>${t(next ? "Everybody's home!" : "The last lamp can wait!")}</h2><p>${t("It's {time}.", { time: clock(s.t) })} ${more}</p>${next ? `<button class="go" id="nx">${t("Next day")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Days")}</button></div>`,
    );
    if (next) $("nx").onclick = () => go(next.id);
  } else {
    between.lost();
    const n = out.length,
      /* who was left because the bus never had the right place for them */
      never = (who: R.Who) => out.some((p) => p.who === who && p.is === "wait") && !R.room(s, who),
      why = never("view")
        ? t(day.without?.view ?? "Who wants to see something only gets on when there is an upper deck.")
        : never("piano")
          ? t(day.without?.piano ?? "A piano only gets on when there is a wagon.")
          : t(some(day.lost ?? LOST));
    card(
      `<h2>${t("The last lamp is on")}</h2><p>${t(n === 1 ? "One of them has to walk home." : "{n} of them have to walk home.", { n })} ${why}</p><button class="go" id="ag">${t("Try the day again")}</button><div class="two"><button id="lv">${t("Days")}</button></div>`,
    );
  }
  $("ag").onclick = () => go(day.id);
  $("lv").onclick = menu;
  settle($("card"));
};

/* ---------- the fake ad: a very long bus, and nobody who stops it ---------- */
const AD: Level = {
  id: "ad",
  name: "",
  tip: "",
  town: village,
  start: [7, 13.4, -Math.PI / 2],
  has: ["wagon", "wagon", "wagon"],
  dark: 999,
  two: 999,
  three: 999,
  grow: [],
  fares: [
    { cell: [6, 10], to: "B" },
    { cell: [7, 9], to: "D", who: "cake" },
    { cell: [6, 8], to: "D" },
    { cell: [8, 6], to: "C" },
    { cell: [9, 7], to: "A" },
    { cell: [11, 7], to: "D", who: "tuba" },
    { cell: [13, 7], to: "C" },
    { cell: [12, 9], to: "A" },
    { cell: [13, 10], to: "D" },
    { cell: [10, 11], to: "B", who: "class" },
    { cell: [9, 12], to: "B" },
  ],
};
/** Where the hand steers to, one after the other, and what the big letters say on the way there. */
const FILM: { to: [number, number]; cap?: string }[] = [
  { to: [7, 7], cap: "99% can't pick up EVERYONE" },
  { to: [13, 7], cap: "Just STOP the bus!!" },
  { to: [13, 11.6], cap: "They were RIGHT THERE!!" },
  { to: [7.4, 11.8], cap: "STOOOOP!!" },
  { to: [0.2, 11.8] },
];
const startAd = () => {
  setUp(AD);
  mode = "ad";
  adT = 0;
  adStep = 0;
  $("cap").textContent = t(FILM[0].cap!);
  only("ad");
  follow(0, true);
};
const adTick = (dt: number) => {
  adT += dt;
  const f = FILM[adStep],
    x = W / 2 + 30,
    y = H * 0.76;
  if (!f) {
    /* that was that */
    finger = [x, y, 0];
    stick = null;
    steps(dt, { a: s.a, power: 0 });
    if (adT > 1.9) yourTurn();
    return;
  }
  const dx = f.to[0] * L - s.x,
    dy = f.to[1] * L - s.y,
    a = Math.atan2(dy, dx),
    on = adStep > 0 || adT > 1.3;
  stick = on ? { id: -1, x, y, dx: Math.cos(a) * 40, dy: Math.sin(a) * 40 } : null;
  finger = [x + (on ? Math.cos(a) * 40 : 0), y + (on ? Math.sin(a) * 40 : 0), on ? 1 : 0];
  steps(dt, { a, power: on ? 1 : 0 });
  if (Math.hypot(dx, dy) < 62 || s.bumps || adT > 6) {
    adStep = s.bumps ? FILM.length : adStep + 1;
    adT = 0;
    const last = adStep === FILM.length,
      cap = FILM[adStep]?.cap;
    if (last || cap) $("cap").textContent = last ? t("SO CLOSE!!") : t(cap!);
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  finger = null;
  stick = null;
  mode = "over";
  say("", 0);
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Three seats, a town full of people, and you decide who comes first.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Days")}</button></div>`,
  );
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- input: drag anywhere, the direction counts ---------- */
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "map") return drive();
  if (mode !== "play" || stick || overAt >= 0) return;
  e.preventDefault();
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
});
addEventListener("pointermove", (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x,
    dy = e.clientY - stick.y;
  const d = Math.hypot(dx, dy);
  if (d > 46) {
    /* the ring comes along, so that turning round is always near */
    stick.x += (dx / d) * (d - 46);
    stick.y += (dy / d) * (d - 46);
    dx *= 46 / d;
    dy *= 46 / d;
  }
  stick.dx = dx;
  stick.dy = dy;
});
const release = (e: PointerEvent) => {
  if (stick && e.pointerId === stick.id) stick = null;
};
addEventListener("pointerup", release);
addEventListener("pointercancel", release);
const WAYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Escape") {
    if (mode === "play" || mode === "map" || mode === "plan") pause();
    else if (mode === "pause") drive();
    else if (mode === "over") menu();
  } else if (e.code === "KeyM" && !e.repeat) {
    if (mode === "play") map();
    else if (mode === "map") drive();
  } else if (WAYS[e.code] && mode === "play") {
    e.preventDefault();
    wake();
    keys.add(e.code);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  stick = null;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "play" && overAt < 0) pause();
});
const want = (): R.Want => {
  let x = 0,
    y = 0;
  for (const k of keys) {
    x += WAYS[k][0];
    y += WAYS[k][1];
  }
  if (x || y) return { a: Math.atan2(y, x), power: 1 };
  if (!stick) return { a: s.a, power: 0 };
  const d = Math.hypot(stick.dx, stick.dy);
  return d < 9 ? { a: s.a, power: 0 } : { a: Math.atan2(stick.dy, stick.dx), power: clamp((d - 4) / 32, 0.25, 1) };
};
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", pause);
button("map", map);
button("drive", drive);
button("skip", yourTurn);
button("watch", startAd);
addEventListener("resize", () => {
  size();
  follow(0, true);
});

/* ---------- loop ---------- */
const steps = (dt: number, w: R.Want) => {
  acc = Math.min(0.12, acc + dt);
  const log: Happening[] = [];
  while (acc >= R.STEP && !s.choice && !s.over) {
    acc -= R.STEP;
    const v = s.v;
    R.step(day, s, w, log);
    if (w.power === 0 && v > 90 && s.v <= 90) play("brake");
  }
  tell(log);
};
const tick = (dt: number) => {
  if (mode === "ad") adTick(dt);
  if (mode === "play") {
    if (overAt >= 0) {
      if ((overAt += dt) > 1.5) finish();
    } else {
      steps(dt, want());
      /* first everybody who is there gets off, then the card */
      if (s.choice && !hops.length) grow();
    }
  }
  if (sayT > 0 && (sayT -= dt) <= 0) $("say").textContent = "";
  mood.on = mode !== "pause" && !document.hidden;
  mood.night = mode === "play" ? late() : 0;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") {
    follow(dt);
    draw(dt);
  }
};
const start = async () => {
  save = saved("bus", save);
  size();
  await fonts();
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "play" && overAt < 0) pause();
    else if (mode === "map" || mode === "pause") drive();
    else if (mode === "grow") return true;
    else menu();
    return true;
  },
  bus: {
    get state() {
      return s;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get day() {
      return day;
    },
    go,
    menu,
    drive,
    tick,
    levels,
    rules: R,
    /** As if this had just happened. */
    tell,
    toScreen,
  },
});
start();
