// Slide the glass: aiming, the bar on the screen, guests and menus. The rules are in rules.ts, the bars in bars.ts.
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
  show,
  starRow,
  still,
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import type { Feel } from "./art";
import { chapters, levels } from "./bars";
import { C, box, curve, done, line as stroke, mix, oval, words } from "./brush";
import { evening } from "./evening";
import * as R from "./rules";
import type { Bar, Event, Glass, State } from "./rules";
import { air, boom, clink, merge, play, rail, slide, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** Most guests served in one long evening. */
  best: number;
}
let save: Save = { done: {}, seen: false, best: 0 };
let bar: Bar = levels[0],
  S: State = R.begin(bar),
  mode: Mode = "menu",
  time = 0,
  acc = 0,
  /** What is being aimed, in radians and 0 to 1. Null: nothing. */
  aim: { a: number; p: number } | null = null,
  down: { id: number; x: number; y: number } | null = null,
  /** The guess of the thin line, kept until the aim changes. */
  guess: ReturnType<typeof R.line> | null = null,
  slow = 0,
  overAt = -1,
  lean = 0,
  hint = "",
  adT = 0,
  adStep = 0,
  finger: [number, number, number] | null = null;
/** So many bars there were before there were more. */
const OLD = [45, 30];
const store = () => keep("bar", JSON.stringify(save));
const bits = makeBits();
const long = () => bar.id === "evening";
/** Somebody here goes home when it takes too long. */
const hurried = () => bar.guests.some((q) => q.wait);
const served = () => R.servedOf(S);
/* what is only there to look at */
let pops: Record<number, number> = {},
  floats: { x: number; y: number; t: number; w: string; c: string; s: number; row?: boolean }[] = [],
  /** The rings that go out from two big ones that met. */
  rings: { x: number; y: number; from: number; t: number }[] = [],
  falls: { x: number; y: number; vx: number; vy: number; k: number; t: number; how: string; free: boolean }[] = [],
  takes: { guest: number; k: number; x: number; y: number; t: number }[] = [],
  feels: { f: Feel; t: number }[] = [],
  /** The best evening before this one. */
  bestWas = 0,
  /** Where the glasses fell in this round. */
  fell = { edge: 0, cat: 0, hole: 0 },
  /** How many of them in a row of three or more. */
  inRow = 0,
  /** What stood on the bar before the last push. */
  stood: number[] = [],
  cats: number[] = [],
  hits: number[] = [],
  trail: { x: number; y: number; t: number; r: number }[] = [],
  shake = 0;

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  floor = document.createElement("canvas");
let dpr = 1,
  K = 1,
  OX = 0,
  OY = 0,
  painted = "";
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    top = (mode === "ad" ? 118 : 54) + px("--sat"),
    low = innerHeight - px("--sab"),
    xs = bar.shape.map((p) => p[0]),
    ys = bar.shape.map((p) => p[1]),
    w = Math.max(...xs),
    h = Math.max(...ys);
  K = Math.min(innerWidth / (w + 70), (low - top) / (h + 70));
  OX = innerWidth / 2 - (w / 2) * K;
  /* a tall screen shows more of the shelves */
  const room = low - top - (h + 70) * K;
  OY = low - 31 * K - room * 0.35;
  painted = "";
};
const paintFloor = () => {
  const key = bar.id + innerWidth + "." + innerHeight;
  if (key === painted) return;
  painted = key;
  floor.width = cv.width;
  floor.height = cv.height;
  const q = floor.getContext("2d")!;
  q.setTransform(dpr * K, 0, 0, dpr * K, OX * dpr, OY * dpr);
  A.room(q, bar);
};

/* ---------- what happens ---------- */
const float = (w: string, x: number, y: number, c = "#fff", s = 11) => floats.push({ x, y, t: 0, w, c, s });
const NICE = ["", "", "Two in a row!", "Three in a row!", "FOUR!", "FIVE!", "Unbelievable!"];
/** How wide the bar is. */
const wide = () => Math.max(...bar.shape.map((p) => p[0]));
const happen = (e: Event) => {
  if (e.is === "clink") {
    clink(e.v);
    if (e.v > 45) bits.burst(e.x, -e.y, 4, ["#fff", C.brassL], e.v * 0.6, 60, 1.1, 0.3);
  } else if (e.is === "rail") rail(e.v);
  else if (e.is === "pin") {
    hits[e.i] = 0.3;
    play("pin");
  } else if (e.is === "merge") {
    merge(e.k, e.row);
    pops[e.id] = 0;
    bits.burst(e.x, -e.y - 6, 12, [A.DRINKS[e.k].c[1], A.DRINKS[e.k].c[2], "#fff"], 70, 90, 1.9, 0.55);
    if (e.row > 1) {
      /* on a full table the rows are long: only the last word stays */
      if (bar.ring) floats = floats.filter((f) => !f.row);
      const many = bar.ring && e.row > 5;
      float(
        many ? t("{n} in a row!", { n: e.row }) : t(NICE[Math.min(e.row, 6)]),
        clamp(e.x, 26, wide() - 26),
        -e.y - 22,
        C.gold,
        many ? 15 : 12,
      );
      floats[floats.length - 1].row = true;
      slow = 0.16;
    }
  } else if (e.is === "ring") {
    rings.push({ x: e.x, y: e.y, from: R.R[e.k], t: 0 });
    boom(e.k);
    shake = Math.max(shake, 0.25);
  } else if (e.is === "serve") {
    play("serve");
    takes.push({ guest: e.guest, k: e.k, x: e.x, y: e.y, t: 0 });
    feels[e.guest] = { f: "glad", t: 1.7 };
    bits.burst(e.x, -e.y - 6, 14, [C.gold, "#fff", "#ff9fc8"], 80, 80, 2, 0.8, 1);
    if (long()) {
      count();
      best();
    }
  } else if (e.is === "leave") {
    const q = bar.guests[e.guest];
    feels[e.guest] = { f: "no", t: 1.4 };
    float(t("too late!"), clamp(q.x, 14, wide() - 14), -q.y - 26, "#ff8a78", 9);
    play("lost");
    count();
  } else {
    falls.push({ x: e.x, y: e.y, vx: e.vx, vy: e.vy, k: e.k, t: 0, how: e.how, free: e.free });
    if (e.how === "cat") {
      cats[e.cat ?? 0] = 1.5;
      play("meow");
    } else play("fall");
    if (e.k === R.CHERRY || e.free) return;
    fell[e.how]++;
    if (S.row > 2) inRow++;
    feels = bar.guests.map((_, i) => (feels[i]?.f === "glad" ? feels[i] : { f: "shock", t: 1.2 }));
    count();
  }
};
const smash = (f: (typeof falls)[number]) => {
  /* a cherry just rolls away */
  if (f.k === R.CHERRY) return float(t("gone!"), clamp(f.x, 14, 1e3), -f.y - 8, "#ffd3da", 9);
  play("smash");
  shake = 1;
  if (f.how !== "hole") bits.burst(f.x, -f.y, 18, ["#fff", "#dff4ff", A.DRINKS[f.k].c[1]], 90, 160, 2, 0.8, 2);
  if (f.free) float(t("on the house!"), clamp(f.x, 26, 1e3), -f.y + 9, "#ffe9b0", 9);
  else float(t("crash!"), clamp(f.x, 14, 1e3), -f.y - 8, "#ff8a78", 11);
};
const run = () => {
  R.step(bar, S);
  for (const e of S.events) happen(e);
  S.events.length = 0;
};
const go = (a: number, p: number) => {
  const before = S.glasses.map((e) => e.k);
  if (!R.push(bar, S, a, p)) return;
  stood = before;
  play("push");
  hint = "";
  guess = null;
  count();
};

/* ---------- the row at the top ---------- */
const count = () => {
  const gone = S.broken + S.left;
  $("lives").innerHTML = [0, 1, 2]
    .map(
      (i) =>
        `<svg viewBox="0 0 24 24" class="${i < gone ? "off" : ""}"><path d="M5 4h14l-2 16H7z"/>${i < gone ? '<path d="M8 4l4 6-3 4 4 6"/>' : '<path d="M6 10h12"/>'}</svg>`,
    )
    .join("");
  $("lives").setAttribute(
    "aria-label",
    t(hurried() ? "{n} of 3 broken glasses and lost guests" : "{n} of 3 glasses broken", { n: gone }),
  );
  if (mode !== "ad")
    $("name").textContent = long() ? t("{n} served", { n: served() }) : `${label(bar.id)} ${t(bar.name)}`;
};

/* ---------- drawing ---------- */
/** A full table has many glasses: each kind is drawn once for this screen, and copied from then on. */
let stamps: (HTMLCanvasElement | undefined)[] = [],
  stampK = 0;
const stamp = (k: number, x: number, y: number) => {
  const z = dpr * K;
  if (z !== stampK) [stamps, stampK] = [[], z];
  const r = R.R[k],
    w = r * 1.5 + 6,
    up = r * 2.6 + 14,
    low = r + 5;
  let c = stamps[k];
  if (!c) {
    c = stamps[k] = document.createElement("canvas");
    c.width = Math.ceil(w * 2 * z);
    c.height = Math.ceil((up + low) * z);
    const q = c.getContext("2d")!;
    q.setTransform(z, 0, 0, z, w * z, up * z);
    A.drink(q, k, 0, 0);
  }
  g.drawImage(c, x - w, y - up, c.width / z, c.height / z);
};
const glassAt = (q: Glass) => {
  const n = pops[q.id];
  let pop = 1;
  if (n !== undefined) {
    pop = 1 + Math.sin(Math.min(1, n * 4) * Math.PI) * 0.28;
    if (n > 0.4) delete pops[q.id];
  }
  if (bar.ring && pop === 1 && q.k < R.KINDS) stamp(q.k, q.x, -q.y);
  else A.drink(g, q.k, q.x, -q.y, time, pop);
};
const aimLine = () => {
  if (!aim) return;
  guess ??= R.line(bar, S, aim.a, aim.p);
  const p = guess.pts,
    end = p[p.length - 1],
    k = guess.k,
    bad = guess.end === "edge" || guess.end === "hole" || guess.end === "cat";
  g.save();
  g.setLineDash([3.4, 3.4]);
  g.lineDashOffset = -time * 14;
  g.beginPath();
  for (const q of p) g.lineTo(q.x, -q.y);
  g.lineCap = "round";
  g.lineWidth = 3.4;
  g.strokeStyle = "rgba(35,18,59,.6)";
  g.stroke();
  g.lineWidth = 1.8;
  g.strokeStyle = bad ? "#ff8a78" : "#fff";
  g.stroke();
  g.restore();
  if (bad) {
    stroke(g, [end.x - 5, -end.y - 5, end.x + 5, -end.y + 5], C.ink, 5);
    stroke(g, [end.x + 5, -end.y - 5, end.x - 5, -end.y + 5], C.ink, 5);
    stroke(g, [end.x - 5, -end.y - 5, end.x + 5, -end.y + 5], "#ff6a55", 2.6);
    stroke(g, [end.x + 5, -end.y - 5, end.x - 5, -end.y + 5], "#ff6a55", 2.6);
    return;
  }
  const h = guess.hit;
  if (h && k === R.CHERRY && h.k < R.KINDS) {
    A.ghost(g, h.k + 1, h.x, -h.y, 0.75);
    return;
  }
  if (h && h.k === k && k < R.KINDS) {
    /* what the two will be together */
    A.ghost(g, k + 1, (end.x + h.x) / 2, -(end.y + h.y) / 2, 0.75);
    return;
  }
  A.ghost(g, k, end.x, -end.y, 0.55);
  if (h) {
    /* which way the other one will go */
    const dx = h.x - end.x,
      dy = h.y - end.y,
      d = Math.hypot(dx, dy) || 1,
      r = R.R[h.k] + 3,
      x = h.x + (dx / d) * r,
      y = -h.y - (dy / d) * r;
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(-dy, dx));
    curve(g, "M0 -2.500H8V-6L16 0L8 6V2.500H0Z", 0, 0, C.gold, 1.2);
    g.restore();
  }
};
/** The pulled-back glass and the strength next to it. */
const pulled = () => {
  const k = bar.glasses[S.pushed],
    { x, y } = bar.start;
  if (!k || S.moving || S.over) return;
  const p = aim?.p ?? 0,
    a = aim?.a ?? 0,
    back = p * 11,
    px = x - Math.sin(a) * back,
    py = -y + Math.cos(a) * back;
  if (aim) {
    const n = 12;
    g.save();
    g.translate(x, -y);
    for (let i = 0; i < n; i++) {
      const u = -2.3 + (i / (n - 1)) * 1.46;
      if (i / n > p) break;
      stroke(
        g,
        [Math.cos(u) * 21, Math.sin(u) * 21 + 6, Math.cos(u) * 25, Math.sin(u) * 25 + 6],
        i > 9 ? "#ff6a55" : i > 6 ? C.gold : "#a8e07a",
        3,
      );
    }
    g.restore();
  } else if (mode === "play") {
    const q = 0.5 + Math.sin(time * 4) * 0.5;
    oval(g, x, -y, R.R[k] + 3 + q * 2.4, R.R[k] * 0.9 + 3 + q * 2.4);
    g.strokeStyle = `rgba(255,255,255,${0.75 - q * 0.5})`;
    g.lineWidth = 1.4;
    g.stroke();
  }
  A.drink(g, k, px, py, time);
};
/** On the left what becomes what, on the right what comes next. */
const sides = () => {
  const W = Math.max(...bar.shape.map((p) => p[0])),
    top = Math.max(
      ...bar.guests.map((q, i) => Math.max(0, ...q.want.slice(long() ? S.got[i] : 0, long() ? S.got[i] + 2 : 99))),
    ),
    n = clamp(top, 2, 5),
    x = -19;
  box(g, x - 11, -n * 14.5 + 8, 22, n * 14.5 + 6, 4);
  done(g, "#22392f", 1.4);
  box(g, x - 9.4, -n * 14.5 + 9.6, 18.8, n * 14.5 + 2.8, 3);
  g.strokeStyle = C.woodL;
  g.lineWidth = 1;
  g.stroke();
  for (let i = 0; i < n; i++) {
    A.drink(g, i + 1 + (top > 5 ? top - 5 : 0), x, 7 - i * 14.5, 0, 1, 4.7);
    if (i) curve(g, "M-2 1L0 -1.500L2 1", x, 7 - i * 14.5 + 6.6, null, 1.1, "#fff");
  }
  /* the one in front is not counted, but when it is over there is none in front any more */
  const r = W + 19,
    rest = bar.glasses.length - S.pushed - (S.moving || S.over ? 0 : 1);
  box(g, r - 11, -39, 22, 53, 4);
  done(g, "#4a2f6b", 1.4);
  words(g, t("next"), r, -31.6, 6.6, "#fff", 0, 19);
  const from = S.pushed + (S.moving ? 0 : 1);
  for (let i = 0; i < 2; i++) {
    const k = bar.glasses[from + i];
    if (k) A.drink(g, k, r, -14 + i * 17, 0, 1, (i ? 4.6 : 6) * (k === R.CHERRY ? 0.62 : 1));
  }
  if (!long()) {
    box(g, r - 11, 16, 22, 10, 3);
    done(g, C.cream, 1.2);
    words(g, t("{n} left", { n: Math.max(0, rest) }), r, 23.6, 6.6, C.ink, 0, 19);
  }
};
const draw = (dt: number) => {
  paintFloor();
  g.setTransform(1, 0, 0, 1, 0, 0);
  /* the boat takes everything along */
  const want = bar.lean ? R.leanOf(bar, S.moving ? S.pushed - 1 : S.pushed) : 0;
  lean += (want - lean) * Math.min(1, dt * 3);
  g.fillStyle = "#3b2352";
  g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.save();
  shake = Math.max(0, shake - dt * 4);
  if (!still && shake) g.translate((Math.random() - 0.5) * shake * 7, (Math.random() - 0.5) * shake * 7);
  if (lean) {
    g.translate(innerWidth / 2, innerHeight / 2);
    g.rotate(still ? lean * 0.001 : lean * 0.0012 + Math.sin(time * 1.1) * 0.004);
    g.scale(1.03, 1.03);
    g.translate(-innerWidth / 2, -innerHeight / 2);
  }
  g.drawImage(floor, 0, 0, innerWidth, innerHeight);
  g.translate(OX, OY);
  g.scale(K, K);
  bar.guests.forEach((q, i) => {
    const w = R.wantOf(bar, S, i);
    if (w) A.mat(g, q, w, time, q.wait ? clamp(R.patience(bar, S, i) / q.wait[S.got[i]], 0, 1) : -1);
  });
  for (const q of trail) {
    q.t += dt;
    oval(g, q.x, -q.y, q.r * 0.8, q.r * 0.66);
    g.fillStyle = `rgba(255,255,255,${0.16 * (1 - q.t / 0.5)})`;
    g.fill();
  }
  trail = trail.filter((q) => q.t < 0.5);
  for (const q of rings) {
    q.t += dt;
    const u = clamp(q.t / 0.42, 0, 1),
      far = q.from + R.RING.wide * (1 - (1 - u) ** 2);
    g.globalAlpha = 1 - u;
    oval(g, q.x, -q.y, far, far * 0.9);
    g.lineWidth = 7 * (1 - u) + 1;
    g.strokeStyle = C.gold;
    g.stroke();
    g.lineWidth = 2.6 * (1 - u) + 0.6;
    g.strokeStyle = "#fff";
    g.stroke();
    g.globalAlpha = 1;
  }
  rings = rings.filter((q) => q.t < 0.42);
  /* guests at the far end stand behind everything */
  const person = (i: number) => {
    const q = bar.guests[i],
      take = takes.find((e) => e.guest === i),
      f = feels[i],
      w = R.wantOf(bar, S, i),
      n = S.got[i] - (take || f?.f === "glad" || f?.f === "drink" || f?.f === "no" ? 1 : 0);
    /* the last one has gone home, happy */
    if (!w && !take && !(f && f.t > 0)) return;
    A.guest(
      g,
      i * 7 + Math.max(0, n) * 3 + bar.id.length,
      q,
      f && f.t > 0 ? f.f : "wait",
      time,
      take ? Math.sin(clamp(take.t * 2.2, 0, 1) * Math.PI) : 0,
    );
  };
  bar.guests.forEach((q, i) => q.side === "t" && person(i));
  const things: [number, () => void][] = [
    ...S.glasses.map((q): [number, () => void] => [q.y, () => glassAt(q)]),
    ...(bar.pins ?? []).map(([x, y, r], i): [number, () => void] => [y, () => A.pin(g, x, y, r, i, hits[i] ?? 0)]),
    ...(bar.cats ?? []).map(([x, y], i): [number, () => void] => [
      y,
      () => A.cat(g, x, y, time + i, clamp((cats[i] ?? 0) * 2, 0, 1)),
    ]),
  ];
  for (const [, f] of things.sort((a, b) => b[0] - a[0])) f();
  aimLine();
  pulled();
  bar.guests.forEach((q, i) => q.side !== "t" && person(i));
  if (!long())
    bar.guests.forEach((q, i) => {
      const next = q.want.slice(S.got[i] + 1);
      if (next.length) A.later(g, q, next);
    });
  for (const e of takes) {
    const q = bar.guests[e.guest],
      u = clamp(e.t * 2.4 - 0.25, 0, 1),
      out = q.side === "l" ? -1 : q.side === "r" ? 1 : 0;
    if (e.t < 1.25)
      A.drink(
        g,
        e.k,
        mix(e.x, q.x + out * 17 - out * 4, u),
        -mix(e.y, q.y + (out ? 2 : 20), u) - Math.sin(u * Math.PI) * 6,
        time,
        mix(1, 0.62, u),
      );
  }
  for (const f of falls) {
    if (f.how === "cat") {
      /* a paw, and off it goes */
      const u = clamp(f.t * 1.6, 0, 1);
      A.drink(g, f.k, f.x + u * (f.x > wide() / 2 ? 70 : -70), -f.y - Math.sin(u * Math.PI) * 26, time, 1 - u * 0.25);
    } else {
      const u = clamp(f.t * 2, 0, 1);
      g.save();
      g.translate(f.x + f.vx * f.t * 0.5, -f.y - f.vy * f.t * 0.5 + (f.how === "edge" ? u * u * 14 : 0));
      g.rotate(u * 1.4);
      A.drink(g, f.k, 0, 0, time, 1 - u * (f.how === "hole" ? 0.95 : 0.45));
      g.restore();
    }
  }
  for (const f of floats) {
    f.t += dt;
    g.globalAlpha = clamp(3.4 - f.t * 2.8, 0, 1);
    words(g, f.w, f.x, f.y - f.t * 12, f.s * Math.min(1, 0.5 + f.t * 6), f.c, 2.6);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.25);
  bits.draw(g, dt);
  if (mode === "play" || mode === "ad" || mode === "over") sides();
  g.restore();
  if (finger) hand(...finger);
};
const hand = (x: number, y: number, d: number) => {
  g.save();
  g.translate(x, y + (1 - d) * 8);
  g.rotate(-0.35);
  g.scale(1.25, 1.25);
  curve(
    g,
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
    0,
    0,
    "#fff",
    3,
  );
  g.restore();
};

/* ---------- pages ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad"]) show(el, on.includes(el));
};
const setUp = (b: Bar) => {
  bar = b;
  bestWas = save.best;
  S = R.begin(b);
  aim = down = guess = finger = null;
  acc = slow = shake = 0;
  overAt = -1;
  lean = R.leanOf(b, 0);
  pops = {};
  floats = [];
  rings = [];
  falls = [];
  takes = [];
  trail = [];
  feels = [];
  cats = [];
  hits = [];
  fell = { edge: 0, cat: 0, hole: 0 };
  inRow = 0;
  bits.clear();
  size();
};
const label = (id: string) => figures(list.label(id));
const start = (id: string) => {
  wake();
  mode = "play";
  setUp(id === "evening" ? evening(1 + Math.floor(Math.random() * 1e9)) : levels.find((l) => l.id === id)!);
  only("hud");
  hint = bar.hint
    ? t(bar.hint)
    : long()
      ? t("The ring shows how long somebody waits. Three broken glasses or lost guests, and the bar closes.")
      : "";
  count();
  between.played(long() ? t(bar.name) : `${label(id)} ${t(bar.name)}`, bar.id);
};
/** The best long evening, kept at every glass: whoever leaves in the middle keeps it, too. */
const best = () => {
  if (served() <= save.best) return;
  save.best = served();
  store();
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => start(id),
  { word: "Bar" },
);
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && S.over === "done") finish();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  only("menu");
  list.paint(long() ? null : bar.id);
  tellUpdated(save, $("chapters"));
  /* whoever had finished before there were more */
  const had = OLD.find((n) => levels.every((l, i) => !save.done[l.id] === i >= n));
  if (had)
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new bars are waiting!", { n: levels.length - had })}<br>`);
  $("long").querySelector("b")!.textContent = save.best
    ? t("Best: {n} served", { n: save.best })
    : t("How long can you keep the bar open?");
};
const result = () => {
  if (long()) best();
  else if (S.over === "done") {
    save.done[bar.id] = Math.max(save.done[bar.id] ?? 0, R.starsFor(bar, S));
    markWon(save, bar.id);
  }
  store();
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
/** Why it was lost: what is really on the floor, and who is still waiting for what. */
const why = () => {
  if (S.over === "broken") {
    const { cat, hole, edge } = fell,
      most = Math.max(cat, hole, edge);
    /* two or three guests can leave after the same push, so it can be more than three */
    const n = { glasses: S.broken, guests: S.left },
      both = t("Glasses on the floor: {glasses}. Guests who went home thirsty: {guests}.", n);
    if (S.left > S.broken)
      return S.broken
        ? `${both} ${t("Look at the rings first: whose is nearly empty?")}`
        : S.left === 3
          ? t("Three guests went home thirsty. Look at the rings first: whose is nearly empty?")
          : t("{guests} guests went home thirsty. Look at the rings first: whose is nearly empty?", n);
    const gone = S.left
      ? S.broken === 2 && S.left === 1
        ? t("Two glasses on the floor, and one guest went home thirsty.")
        : both
      : S.broken === 3
        ? t("Three glasses on the floor.")
        : t("{glasses} glasses on the floor.", n);
    if (most === cat) return `${gone} ${t("The cat did most of it: a glass must not touch her.")}`;
    if (most === hole) return `${gone} ${t("Most went down the hatch: around it, not over it.")}`;
    if (inRow * 2 > S.broken)
      return `${gone} ${t("A long row shoves everything around: first look what stands near an edge without a rail.")}`;
    return `${gone} ${t("A softer push stops sooner: the thin line shows you where.")}`;
  }
  const i = bar.guests.findIndex((_, i) => R.wantOf(bar, S, i)),
    q = bar.guests[i],
    k = R.wantOf(bar, S, i),
    waits = t(
      q.side === "l"
        ? "The guest on the left is still waiting for {drink}."
        : q.side === "r"
          ? "The guest on the right is still waiting for {drink}."
          : "The guest at the far end is still waiting for {drink}.",
      { drink: t(A.DRINKS[k].one) },
    ),
    there = S.glasses.filter((e) => e.k === k).length,
    big = S.glasses.some((e) => e.k > k && e.k !== R.CHERRY);
  return `${waits} ${t(
    there
      ? stood.includes(k)
        ? "One stands on the bar: bump it over to the mat."
        : "One stands on the bar, but it only came with the last glass."
      : S.glasses.some((e) => e.k === R.CHERRY)
        ? "A cherry was still lying there. It makes any glass the next drink."
        : big
          ? "What stands on the bar is too big already: not every pair has to touch."
          : "Two equal glasses make the next drink, and fewer loose ones means more pairs.",
  )}${there && stood.includes(k) ? ` ${t("Begin with that while a few glasses are left.")}` : ""}`;
};
const finish = () => {
  const was = bestWas;
  result();
  mode = "over";
  if (long()) {
    const n = served();
    play(n > was ? "won" : "lost");
    card(
      `<h2>${t("{n} served", { n })}</h2><p>${why()}</p><p>${n > was ? (was ? t("That's a new best. Before it was {n}.", { n: was }) : t("Good night! Next time, one more.")) : t("Your best evening: {n}.", { n: save.best })}${S.bestRow > 1 ? ` ${t("Your longest row: {n}.", { n: S.bestRow })}` : ""}</p><button class="go" id="ag">${t("Another evening")}</button><div class="two"><button id="lv">${t("Bars")}</button></div>`,
    );
  } else if (S.over === "done") {
    const got = R.starsFor(bar, S),
      next = levels[levels.indexOf(bar) + 1],
      rest = bar.glasses.length - S.pushed;
    play("won");
    card(
      `<div class="st big">${starRow(got)}</div><h2>${t(next ? "Cheers!" : "Last orders!")}</h2><p>${next ? "" : `${t("Everybody has had their glass, and the lights go out one by one.")} `}${got === 3 ? t("Nothing broken, and glasses to spare.") : `${S.broken ? `${t("A star for a night without broken glass.")} ` : ""}${S.left ? `${t("Two stars more when nobody goes home thirsty.")} ` : ""}${!S.left && rest < bar.spare ? t(bar.spare === 1 ? "A star for {n} glass left over, you had {rest}." : "A star for {n} glasses left over, you had {rest}.", { n: bar.spare, rest }) : ""}`}</p>${next ? `<button class="go" id="nx">${t("Next bar")}</button>` : `<button class="go" id="lo">${t("The long evening")}</button>`}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Bars")}</button></div>`,
    );
    if (next) $("nx").onclick = () => start(next.id);
    else $("lo").onclick = () => start("evening");
  } else {
    play("lost");
    between.lost();
    card(
      `<h2>${t(S.over === "broken" ? "The bar is closed" : "No glasses left")}</h2><p>${why()}</p><button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="lv">${t("Bars")}</button></div>`,
    );
  }
  $("ag").onclick = () => start(bar.id);
  $("lv").onclick = menu;
  settle($("card"));
};
const pause = () => {
  if (mode !== "play" || S.over) return;
  mode = "pause";
  aim = down = guess = null;
  const top = Math.max(...bar.guests.flatMap((q) => q.want));
  card(
    `<h2>${t(bar.name)}</h2><p>${long() ? t("A guest who waits too long goes home, and counts like a broken glass. After three the bar closes.") : `${hurried() ? `${t("The ring shows for how many pushes somebody waits. Whoever goes home counts like a broken glass.")} ` : ""}${t(bar.spare === 1 ? "Third star: nothing broken and {n} glass left over." : "Third star: nothing broken and {n} glasses left over.", { n: bar.spare })}`}${bar.ring ? ` ${t("However long the row, one push never costs more than two glasses.")}` : ""}</p><ul class="chain">${Array.from({ length: Math.max(2, top) }, (_, i) => `<li><canvas data-k="${i + 1}"></canvas>${t(A.DRINKS[i + 1].name)}</li>`).join("")}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Bars")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  for (const c of $("card").querySelectorAll<HTMLCanvasElement>("canvas")) {
    c.width = 140;
    c.height = 140;
    const q = c.getContext("2d")!;
    q.setTransform(4.4, 0, 0, 4.4, 70, 100);
    A.drink(q, +c.dataset.k!, 0, 0, 0, 1, 8.4);
  }
  $("on").onclick = resume;
  $("ag").onclick = () => start(bar.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const AD: { a: number; p: number; cap: string; then: string }[] = [
  { a: 0.02, p: 1, cap: "Only 1% can serve a drink!", then: "TOO HARD!!" },
  { a: -0.32, p: 0.95, cap: "SO EASY! Watch me!", then: "THE CAT!!" },
  { a: 0.12, p: 1, cap: "Now for real!!", then: "WHYYY??" },
];
const adBar = (): Bar => ({
  ...levels.find((l) => l.id === "corner")!,
  id: "ad",
  /* out of the way: every push has to go wrong */
  there: [[82, 120, 1]],
  guests: [{ x: 50, y: 200, side: "t", want: [2] }],
  glasses: [1, 1, 1, 1],
});
const startAd = () => {
  mode = "ad";
  setUp(adBar());
  hint = "";
  only("ad");
  adT = 0;
  adStep = 0;
  $("cap").textContent = t(AD[0].cap);
};
const adTick = (dt: number) => {
  adT += dt;
  const a = AD[adStep],
    [x, y] = at(bar.start.x, bar.start.y);
  if (!a) {
    finger = null;
    if (adT > 1.6) yourTurn();
    return;
  }
  const u = clamp((adT - 0.9) / 1.3, 0, 1);
  if (adT < 2.5) {
    const pull = 104 * a.p * u;
    finger = [x - Math.sin(a.a) * pull, y + Math.cos(a.a) * pull, adT > 0.7 ? 1 : 0];
    aim = u > 0.05 ? { a: a.a, p: a.p * u } : null;
    guess = null;
  } else if (aim) {
    aim = null;
    finger = [finger![0], finger![1], 0];
    go(a.a, a.p);
  } else if (!S.moving && !falls.length && adT > 4.1) {
    adStep++;
    adT = 0;
    if (AD[adStep]) $("cap").textContent = t(AD[adStep].cap);
  } else if (S.broken > adStep) $("cap").textContent = t(a.then);
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = aim = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Pull back, look at the thin line, let go. Two equal glasses that touch become the next drink.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Bars")}</button></div>`,
  );
  $("st").onclick = () => start(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const at = (x: number, y: number): [number, number] => [OX + x * K, OY - y * K];
const FULL = () => clamp(Math.min(innerWidth, innerHeight) * 0.34, 95, 170);
const ready = () => mode === "play" && !S.moving && !S.over;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (!ready() || down) return;
  down = { id: e.pointerId, x: e.clientX, y: e.clientY };
  cv.setPointerCapture?.(e.pointerId);
});
const aimAt = (x: number, y: number) => {
  if (!down) return;
  const dx = down.x - x,
    dy = y - down.y,
    d = Math.hypot(dx, dy),
    /* only forwards */
    a = clamp(Math.atan2(dx, dy), -1.35, 1.35);
  const p = clamp((d - 10) / FULL(), 0, 1);
  aim = p > 0.02 && dy > -20 ? { a, p: Math.max(0.1, p) } : null;
  guess = null;
};
addEventListener("pointermove", (e) => {
  if (down && e.pointerId === down.id && ready()) {
    const was = Math.floor((aim?.p ?? 0) * 12);
    aimAt(e.clientX, e.clientY);
    if (Math.floor((aim?.p ?? 0) * 12) !== was) play("pull");
  }
});
addEventListener("pointerup", (e) => {
  if (!down || e.pointerId !== down.id) return;
  aimAt(e.clientX, e.clientY);
  down = null;
  const a = aim;
  aim = null;
  if (a && ready()) go(a.a, a.p);
});
addEventListener("pointercancel", () => {
  down = null;
  aim = null;
});
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") aim ? (aim = null) : pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (!ready() || (e.target as HTMLElement).closest?.("button")) {
    if (!ready() || !e.key.startsWith("Arrow")) return;
    (document.activeElement as HTMLElement | null)?.blur();
  }
  const fine = e.shiftKey ? 0.3 : 1,
    now = aim ?? { a: 0, p: 0.6 };
  if (e.key === "ArrowLeft") aim = { ...now, a: clamp(now.a - 0.03 * fine, -1.35, 1.35) };
  else if (e.key === "ArrowRight") aim = { ...now, a: clamp(now.a + 0.03 * fine, -1.35, 1.35) };
  else if (e.key === "ArrowUp") aim = { ...now, p: clamp(now.p + 0.02 * fine, 0.1, 1) };
  else if (e.key === "ArrowDown") aim = { ...now, p: clamp(now.p - 0.02 * fine, 0.1, 1) };
  else if ((e.key === " " || e.key === "Enter") && aim) {
    const a = aim;
    aim = null;
    wake();
    go(a.a, a.p);
  } else return;
  guess = null;
  e.preventDefault();
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", pause);
button("skip", yourTurn);
button("watch", startAd);
button("long", () => start("evening"));
addEventListener("resize", size);

/* ---------- loop ---------- */
const tick = (dt: number) => {
  time += dt;
  if (mode === "ad") adTick(dt);
  if (mode === "play" || mode === "ad" || mode === "over") {
    /* a good row is worth a closer look */
    slow = Math.max(0, slow - dt);
    acc += dt * (slow ? 0.35 : 1);
    for (let i = 0; acc >= R.DT && i < 24; i++) {
      acc -= R.DT;
      run();
    }
    let v = 0;
    for (const q of S.glasses) {
      const w = Math.hypot(q.vx, q.vy);
      v = Math.max(v, w);
      if (w > 30 && trail.length < 80) trail.push({ x: q.x, y: q.y, t: 0, r: R.R[q.k] });
    }
    if (v > 12) slide(v);
    for (const f of falls) if ((f.t += dt) > (f.how === "cat" ? 0.62 : 0.5)) smash(f);
    falls = falls.filter((f) => f.t <= (f.how === "cat" ? 0.62 : 0.5));
    for (const e of takes) {
      const was = e.t;
      e.t += dt;
      if (was < 0.7 && e.t >= 0.7) {
        play("gulp");
        feels[e.guest] = { f: "drink", t: 0.9 };
      }
    }
    takes = takes.filter((e) => e.t < 1.3);
    for (const f of feels) if (f) f.t -= dt;
    cats = cats.map((c) => Math.max(0, (c ?? 0) - dt));
    hits = hits.map((c) => Math.max(0, (c ?? 0) - dt));
    if (mode === "play" && S.over) {
      if (overAt < 0) overAt = 0;
      if ((overAt += dt) > 1.5) finish();
    }
  }
  air.on = mode !== "pause" && !document.hidden;
  const say = $("say"),
    text = mode === "play" && !aim ? hint : "";
  if (say.textContent !== text) {
    say.textContent = text;
    say.classList.toggle("low", !!bar.ring);
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
const boot = async () => {
  save = saved("bar", save);
  await fonts();
  size();
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "pause") resume();
    else if (mode === "play" && !S.over) pause();
    else menu();
    return true;
  },
  bar: {
    get state() {
      return S;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get bar() {
      return bar;
    },
    get aim() {
      return aim;
    },
    get busy() {
      return S.moving;
    },
    start,
    menu,
    tick,
    at,
    full: FULL,
    levels,
    rules: R,
  },
});
boot();
