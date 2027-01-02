// Whole cakes only: the counter on the screen, dragging, the preview and the menus. The rules are in rules.ts.
import { dayNow, wonDay } from "../../../shared/day";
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
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { C, box, curve, done, line, mix, oval, words, type G } from "./brush";
import { chapters, days } from "./days";
import * as P from "./players";
import * as R from "./rules";
import type { Day, Plate, State, Step } from "./rules";
import { air, play, sell, slice, wake } from "./sound";
import { todayOf } from "./today";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** The day of the calendar that was finished last, in how many plates, and how many in a row. */
  today: { day: number; used: number; row: number };
}
let save: Save = { done: {}, seen: false, today: { day: 0, used: 0, row: 0 } };
let day: Day = days[0],
  S: State = R.begin(day),
  back: State[] = [],
  mode: Mode = "menu",
  time = 0,
  overAt = -1,
  /** The day whose counter is open. It stays that day, also when it is won after midnight or tried again. */
  date = 0,
  /** What is in the finger: which plate, where, and over which place. */
  drag: { h: number; x: number; y: number; id: number; far: boolean; sx: number; sy: number } | null = null,
  /** Chosen with a tap or a key instead of a finger. */
  pick = -1,
  aim = -1,
  guess: { key: string; steps: Step[]; full: boolean; done: boolean; gone: number } | null = null,
  adT = 0,
  finger: [number, number, number] | null = null;
const store = () => keep("cakes", JSON.stringify(save));
const bits = makeBits();
const isToday = () => day.id === "today";

/* ---------- what the eye sees: a little behind the rules ---------- */
interface Shown {
  cells: (Plate | null)[];
  covers: number[];
  under: Record<number, Plate>;
  cats: Record<number, number>;
  mice: Record<number, { k: number; n: number }>;
  done: boolean[];
}
let shown: Shown = { cells: [], covers: [], under: {}, cats: {}, mice: {}, done: [] },
  acts: Step[] = [],
  now: { s: Step; t: number; long: number } | null = null,
  flying: {
    k: number;
    from: [number, number];
    to: [number, number];
    cell: number;
    /** Into the mouth of a mouse, not onto a plate. */
    bite?: boolean;
    t: number;
    wait: number;
    i: number;
  }[] = [],
  parcels: { x: number; y: number; t: number; order: number; what: Plate }[] = [],
  gone: { x: number; y: number; t: number; is: "open" | "cat" | "mouse"; k?: number }[] = [],
  /** Mice with a full mouth: for how long already. */
  munch: Record<number, number> = {},
  floats: { x: number; y: number; t: number; w: string; c: string; s: number }[] = [],
  pops: Record<number, number> = {},
  notePop: Record<number, number> = {},
  row = 0,
  hop: number[] = [1, 1, 1];
const sync = () => {
  acts = [];
  now = null;
  flying = [];
  const c = R.copy(S);
  shown = { cells: c.cells, covers: c.covers, under: c.under, cats: c.cats, mice: c.mice, done: c.done };
};

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  floor = document.createElement("canvas");
let dpr = 1,
  K = 80,
  OX = 0,
  OY = 0,
  flat = false,
  TR = 34,
  tray: [number, number][] = [],
  notes: [number, number][] = [],
  NS = 1;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = floor.width = innerWidth * dpr;
  cv.height = floor.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    W = innerWidth,
    H = innerHeight - px("--sab"),
    top = 58 + px("--sat"),
    n = day.orders.length,
    cols = R.wide(day),
    rows = day.rows.length;
  flat = innerHeight < 520 && W > innerHeight;
  document.body.classList.toggle("flat", flat);
  let left = 0,
    right = W,
    y0 = top,
    y1 = H;
  if (flat) {
    left = 226;
    right = W - 104;
    y0 = 8 + px("--sat");
    const each = Math.min(5, n);
    NS = Math.min(0.92, 210 / (each * 46));
    notes = day.orders.map((_, i) => [10 + 23 * NS + (i % each) * 46 * NS, top + 4 + Math.floor(i / each) * 52 * NS]);
    TR = Math.min(38, (H - 16) / 3 / 2 - 5);
    tray = [0, 1, 2].map((i) => [W - 52, 12 + TR + (i * (H - 24 - TR * 2)) / 2]);
    y1 = H - 6;
  } else {
    const wide = Math.min(W, 620),
      each = Math.min(n, Math.floor((wide - 8) / 48)),
      lines = Math.ceil(n / each),
      /* a tall screen has room for bigger notes */
      big = clamp(Math.min((wide - 8) / (each * 48), innerHeight / 700), 1, 1.35);
    NS = big;
    const per = Math.ceil(n / lines);
    notes = day.orders.map((_, i) => {
      const l = Math.floor(i / per),
        here = Math.min(per, n - l * per);
      return [W / 2 + ((i % per) - (here - 1) / 2) * 48 * NS, top + 6 + l * 52 * NS];
    });
    y0 = top + 10 + lines * 52 * NS;
    TR = Math.min(clamp(innerHeight * 0.055, 33, 52), (W - 98) / 7);
    /* the first days say something under the counter */
    y1 = H - TR * 2 - 30 - (day.text ? 64 : 0);
    const gap = Math.min(W / 3.6, TR * 2.52);
    tray = [0, 1, 2].map((i) => [W / 2 + (i - 1) * gap - (W < 460 ? 32 : 0), H - TR - 14]);
  }
  K = Math.min((right - left - 12) / cols, (y1 - y0 - 8) / rows, 118);
  OX = (left + right) / 2 - (cols * K) / 2;
  OY = (y0 + y1) / 2 - (rows * K) / 2;
  const q = floor.getContext("2d")!;
  q.setTransform(dpr, 0, 0, dpr, 0, 0);
  A.shop(q, W, innerHeight, flat ? -20 : y0 - 6);
  /* the tray */
  const [a, b] = [tray[0], tray[2]];
  if (flat) box(q, W - 100, 4, 96, H - 8, 18);
  else box(q, a[0] - TR - 10, a[1] - TR - 9, b[0] - a[0] + TR * 2 + 20, TR * 2 + 18, 22);
  done(q, "#fff6df", 2.6);
  if (flat) {
    q.fillStyle = "rgba(255,217,226,.75)";
    q.fillRect(0, 0, 222, innerHeight);
    line(q, [222, 0, 222, innerHeight], C.ink, 2.4);
  }
};
const xy = (i: number): [number, number] => {
  const w = R.wide(day);
  return [OX + ((i % w) + 0.5) * K, OY + (Math.floor(i / w) + 0.5) * K];
};
const cellAt = (x: number, y: number) => {
  const w = R.wide(day),
    c = Math.floor((x - OX) / K),
    r = Math.floor((y - OY) / K);
  return c < 0 || r < 0 || c >= w || r >= day.rows.length ? -1 : r * w + c;
};
/** How big a plate of radius 40 is on the counter. */
const PS = () => (K / 88) * 0.98;

/* ---------- what happens ---------- */
const NICE = ["", "", "Two at once!", "THREE AT ONCE!", "FOUR AT ONCE!", "FIVE AT ONCE!"];
/** Where the middle of a painted word goes, so that all of it is on the screen. least: how far from both sides it stays anyway.
    left: what is covered there. */
const inside = (w: string, x: number, size: number, least: number, left = 0) => {
  g.font = `800 ${size}px 'Baloo 2'`;
  const far = Math.max(least, g.measureText(w).width / 2 + 4);
  return clamp(x, left + far, innerWidth - far);
};
const float = (w: string, x: number, y: number, c = "#fff", s = 22) =>
  floats.push({ x: inside(w, x, s, 80), y, t: 0, w, c, s });
const seatOf = (cell: number, k: number, extra: number): [number, number] => {
  const p = shown.cells[cell],
    [x, y] = xy(cell);
  if (!p) return [x, y];
  const i = p.slice(0, k + 1).reduce((a, b) => a + b, 0) + extra,
    a = A.angle(i);
  return [x + Math.cos(a) * 20 * PS(), y + Math.sin(a) * 20 * PS()];
};
const enter = (s: Step) => {
  now = { s, t: 0, long: 0.1 };
  if (s.is === "put") {
    shown.cells[s.at] = [...s.plate];
    pops[s.at] = 0;
    play("put");
  } else if (s.is === "move") {
    const p = shown.cells[s.from];
    for (let i = 0; i < s.n; i++)
      flying.push({
        k: s.k,
        from: seatOf(s.from, s.k, -1 - i),
        to: seatOf(s.to, s.k, i),
        cell: s.to,
        t: 0,
        wait: i * 0.055,
        i,
      });
    if (p) {
      p[s.k] -= s.n;
      if (!R.total(p)) shown.cells[s.from] = null;
    }
    now.long = 0.27 + s.n * 0.055;
  } else if (s.is === "sell") {
    const [x, y] = xy(s.at);
    row++;
    shown.cells[s.at] = null;
    parcels.push({ x, y, t: 0, order: s.order, what: s.what });
    sell(row);
    bits.burst(x, y, 16, [A.CAKES[s.what.findIndex((n) => n > 0)].c[0], "#fff", C.gold], 190, 260, 5, 0.7, 1);
    if (row > 1) float(t(NICE[Math.min(5, row)]), x, y - K * 0.35, C.gold, 20 + row * 3);
    now.long = 0.3;
  } else if (s.is === "open") {
    const [x, y] = xy(s.at);
    shown.covers = shown.covers.filter((q) => q !== s.at);
    if (shown.under[s.at]) {
      shown.cells[s.at] = shown.under[s.at];
      delete shown.under[s.at];
      pops[s.at] = 0;
      now.long = 0.3;
    }
    gone.push({ x, y, t: 0, is: "open" });
    play("open");
  } else if (s.is === "eat") {
    const p = shown.cells[s.from],
      m = shown.mice[s.at];
    flying.push({ k: s.k, from: seatOf(s.from, s.k, -1), to: xy(s.at), cell: s.at, bite: true, t: 0, wait: 0, i: 0 });
    if (p) {
      p[s.k]--;
      if (!R.total(p)) shown.cells[s.from] = null;
    }
    if (m) m.n--;
    now.long = 0.2;
  } else if (s.is === "mouse") {
    const [x, y] = xy(s.at);
    gone.push({ x, y, t: 0, is: "mouse", k: shown.mice[s.at]?.k ?? 0 });
    delete shown.mice[s.at];
    play("full");
  } else {
    const [x, y] = xy(s.at);
    gone.push({ x, y, t: 0, is: "cat" });
    delete shown.cats[s.at];
    play("cat");
  }
};
const act = (dt: number) => {
  for (const f of flying) {
    f.t += dt;
    if (f.t >= f.wait + 0.25 && f.bite) {
      munch[f.cell] = 0;
      play("nibble");
    } else if (f.t >= f.wait + 0.25) {
      const p = (shown.cells[f.cell] ??= Array(R.KINDS).fill(0));
      p[f.k]++;
      pops[f.cell] = 0;
      slice(R.total(p) - 1);
    }
  }
  flying = flying.filter((f) => f.t < f.wait + 0.25);
  if (now && (now.t += dt) >= now.long) now = null;
  if (!now && acts.length) {
    enter(acts.shift()!);
    if (!acts.length) shown.cats = { ...S.cats };
  }
};
const busy = () => !!now || acts.length > 0 || flying.length > 0;
const put = (h: number, at: number) => {
  const before = R.copy(S);
  sync();
  const steps = R.put(day, S, h, at);
  if (!steps) return false;
  back.push(before);
  row = 0;
  acts = steps;
  hop[h] = hop[1] = hop[2] = 0;
  if (h === 0) hop[0] = 0;
  pick = aim = -1;
  guess = null;
  count();
  return true;
};
const undo = () => {
  if (!back.length || (mode !== "play" && mode !== "over")) return;
  S = back.pop()!;
  sync();
  overAt = -1;
  pick = aim = -1;
  drag = guess = null;
  parcels = [];
  play("back");
  count();
};
const look = (h: number, at: number) => {
  if (!R.isFree(day, S, at) || !S.hand[h]) return null;
  const key = `${h},${at},${S.used}`;
  if (guess?.key !== key) {
    const c = R.copy(S),
      steps = R.put(day, c, h, at)!;
    guess = {
      key,
      steps,
      full: c.over === "full",
      done: c.over === "done",
      gone: c.over === "gone" ? R.gone(day, c) : -1,
    };
    play("over");
  }
  return guess;
};

/* ---------- the row at the top ---------- */
const count = () => {
  $("name").textContent = day.name && t(day.name);
  const [a, b] = day.par,
    n = S.used;
  $("sub").textContent =
    n <= a
      ? t("{n} of {all} plates for three stars", { n, all: a })
      : n <= b
        ? t("{n} of {all} plates for two stars", { n, all: b })
        : t("{n} plates", { n });
  ($("undo") as HTMLButtonElement).disabled = !back.length;
};

/* ---------- drawing ---------- */
const arrow = (q: G, a: [number, number], b: [number, number], c: string, n: number) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d],
    s = K * 0.2,
    p = [a[0] + u[0] * s, a[1] + u[1] * s, b[0] - u[0] * s, b[1] - u[1] * s];
  line(q, p, C.ink, 13);
  line(q, p, "#fff", 8.5);
  q.save();
  q.translate(p[2], p[3]);
  q.rotate(Math.atan2(u[1], u[0]));
  curve(q, "M-4 -13L14 0L-4 13Z", 0, 0, "#fff", 2.4);
  q.restore();
  const v = (time * 1.3) % 1;
  q.save();
  q.translate(mix(p[0], p[2], v), mix(p[1], p[3], v));
  oval(q, 0, 0, 10);
  done(q, c, 2.2);
  words(q, figures(n), 0, 5.5, 15, C.ink, 0);
  q.restore();
};
/** What a mouse is going to take. */
const bite = (a: [number, number], b: [number, number], k: number) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    [u, v] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d],
    p = [a[0] + u * K * 0.3, a[1] + v * K * 0.3, a[0] + u * K * 0.62, a[1] + v * K * 0.62];
  g.setLineDash([1, 9]);
  line(g, p, C.ink, 8);
  line(g, p, "#fff", 4.5);
  g.setLineDash([]);
  g.save();
  g.translate(p[2], p[3]);
  oval(g, 0, 0, 12);
  done(g, "#fffdf4", 2.2);
  g.translate(-8.5, 0);
  g.scale(0.5, 0.5);
  A.slice(g, k);
  g.restore();
};
const preview = () => {
  const h = drag?.far ? drag.h : pick;
  if (h < 0 || aim < 0 || busy()) return;
  const q = look(h, aim);
  if (!q) return;
  const [x, y] = xy(aim);
  if (!drag) {
    g.globalAlpha = 0.7;
    A.plate(g, S.hand[h], x, y, PS());
    g.globalAlpha = 1;
  }
  /* several kinds between the same two plates lie next to each other */
  const lanes: Record<string, number> = {};
  for (const s of q.steps)
    if (s.is === "move") {
      const a = xy(s.from),
        b = xy(s.to),
        lane = [s.from, s.to].sort((m, n) => m - n).join(),
        n = (lanes[lane] = (lanes[lane] ?? -1) + 1),
        side = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 19,
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        ox = (Math.abs(b[1] - a[1]) / d) * side,
        oy = (Math.abs(b[0] - a[0]) / d) * side;
      arrow(g, [a[0] + ox, a[1] + oy], [b[0] + ox, b[1] + oy], A.CAKES[s.k].c[0], s.n);
    } else if (s.is === "eat") bite(xy(s.from), xy(s.at), s.k);
  for (const s of q.steps)
    if (s.is === "sell") {
      const [a, b] = xy(s.at),
        u = Math.sin(time * 6) * 3;
      g.save();
      g.translate(a + K * 0.29, b - K * 0.27 + u);
      g.scale(PS() * 0.52, PS() * 0.52);
      A.parcel(g, 0);
      g.restore();
    }
  const no =
    q.gone >= 0 ? t("Too little {cake} left!", { cake: t(A.CAKES[q.gone].name) }) : q.full ? t("Counter full!") : "";
  if (no) words(g, no, inside(no, x, 20, q.full ? 80 : 120, flat && !q.full ? 220 : 0), y - K * 0.5, 20, "#ff8a78", 6);
};
const draw = (dt: number) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(floor, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = PS(),
    h = drag?.far ? drag.h : pick;
  shown.cells.forEach((p, i) => {
    if (!R.isPlace(day, i)) return;
    const [x, y] = xy(i);
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    A.doily(g, i === aim && R.isFree(day, S, i) && h >= 0);
    g.restore();
  });
  shown.cells.forEach((p, i) => {
    if (!p) return;
    const [x, y] = xy(i),
      t = pops[i];
    let k = 1;
    if (t !== undefined) {
      k = 1 + Math.sin(Math.min(1, t * 6) * Math.PI) * 0.09;
      if ((pops[i] += dt) > 0.2) delete pops[i];
    }
    A.plate(g, p, x, y, s * k);
  });
  for (const i of shown.covers) {
    const [x, y] = xy(i);
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    A.cover(g, shown.under[i]);
    g.restore();
  }
  for (const [i, m] of Object.entries(shown.mice)) {
    const [x, y] = xy(+i),
      t = munch[+i];
    if (t !== undefined && (munch[+i] += dt * 2) > 1) delete munch[+i];
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    A.mouse(g, time + +i, m.k, m.n, 0, munch[+i] ?? 0);
    g.restore();
  }
  for (const [i, n] of Object.entries(shown.cats)) {
    const [x, y] = xy(+i);
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    A.cat(g, time + +i, n);
    g.restore();
  }
  for (const q of gone) {
    q.t += dt;
    g.save();
    g.translate(q.x, q.y);
    g.scale(s, s);
    if (q.is === "cat") A.cat(g, time, 0, clamp(q.t * 1.8, 0, 1));
    else if (q.is === "mouse") A.mouse(g, time, q.k ?? 0, 0, clamp(q.t * 1.8, 0, 1));
    else {
      g.translate(0, -q.t * 90);
      g.globalAlpha = clamp(1 - q.t * 1.8, 0, 1);
      A.cover(g);
    }
    g.restore();
  }
  gone = gone.filter((q) => q.t < 0.56);
  /* the notes */
  day.orders.forEach((o, i) => {
    const [x, y] = notes[i];
    g.save();
    g.translate(x, y);
    g.scale(NS, NS);
    if (notePop[i] !== undefined && (notePop[i] += dt * 3) > 1) delete notePop[i];
    A.note(g, o, shown.done[i], notePop[i] ?? 0);
    g.restore();
  });
  /* the tray */
  S.hand.forEach((p, i) => {
    hop[i] = Math.min(1, hop[i] + dt * 4);
    if (drag?.far && drag.h === i) return;
    const [x, y] = tray[i],
      e = 1 - (1 - hop[i]) ** 3,
      up = pick === i ? -8 - Math.sin(time * 6) * 2 : 0;
    if (pick === i) {
      oval(g, x + (1 - e) * 80, y + up, TR + 5);
      done(g, C.gold, 2.4);
    }
    A.plate(g, p, x + (1 - e) * 80, y + up, (TR / A.R) * (0.6 + e * 0.4));
  });
  for (const f of flying) {
    const u = clamp((f.t - f.wait) / 0.25, 0, 1),
      e = u * u * (3 - 2 * u),
      x = mix(f.from[0], f.to[0], e),
      y = mix(f.from[1], f.to[1], e) - Math.sin(u * Math.PI) * K * 0.28;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.rotate(u * 3 + f.i);
    g.translate(-18, 0);
    A.slice(g, f.k);
    g.restore();
  }
  for (const q of parcels) {
    const was = q.t;
    q.t += dt;
    const [nx, ny] = q.order >= 0 ? [notes[q.order][0], notes[q.order][1] + 26 * NS] : [q.x, -80],
      u = clamp((q.t - 0.5) / 0.45, 0, 1),
      e = u * u;
    if (was < 0.95 && q.t >= 0.95 && q.order >= 0) {
      shown.done[q.order] = true;
      notePop[q.order] = 0;
    }
    g.save();
    g.translate(
      mix(q.x, nx, e),
      mix(q.y, ny, e) - Math.sin(u * Math.PI) * 30 - Math.sin(clamp(q.t / 0.5, 0, 1) * Math.PI) * 14,
    );
    const k = s * mix(1.05, 0.4, e);
    g.scale(k, k);
    if (q.t < 0.22) {
      A.dish(g);
      A.cakes(g, q.what);
    } else A.parcel(g, clamp(1 - (q.t - 0.22) * 6, 0, 1));
    g.restore();
  }
  parcels = parcels.filter((q) => q.t < 0.96);
  bits.draw(g, dt);
  for (const f of floats) {
    f.t += dt;
    g.globalAlpha = clamp(3.4 - f.t * 2.4, 0, 1);
    words(g, f.w, f.x, f.y - f.t * 26, f.s * Math.min(1, 0.4 + f.t * 6), f.c, 7);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.45);
  if (drag?.far && S.hand[drag.h]) {
    /* above the finger, so that one sees it, and close to its place when there is one */
    const [x, y] = aim >= 0 ? xy(aim) : [drag.x, drag.y - lift()],
      u = aim >= 0 ? 0.72 : 0;
    A.plate(g, S.hand[drag.h], mix(drag.x, x, u), mix(drag.y - lift(), y, u), PS() * 1.05);
  }
  preview();
  if (finger) {
    const [x, y, d] = finger;
    g.save();
    g.translate(x, y + (1 - d) * 8);
    g.rotate(-0.35);
    g.scale(1.2, 1.2);
    curve(
      g,
      "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
      0,
      0,
      "#fff",
      3,
    );
    g.restore();
  }
};
const lift = () => (mode === "ad" ? 0 : K * 0.55);

/* ---------- pages ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "undo"]) show(el, on.includes(el));
};
const setUp = (d: Day) => {
  day = d;
  S = R.begin(d);
  back = [];
  drag = guess = finger = null;
  pick = aim = -1;
  overAt = -1;
  parcels = [];
  gone = [];
  floats = [];
  pops = {};
  notePop = {};
  munch = {};
  hop = [0, -0.3, -0.6];
  bits.clear();
  sync();
  size();
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !date) date = dayNow();
  mode = "play";
  setUp(id === "today" ? todayOf(date) : days.find((l) => l.id === id)!);
  only("hud", "undo");
  count();
  between.played(isToday() ? t("Today's counter") : `${figures(list.label(id))} ${t(day.name)}`, day.id);
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(days.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => start(id),
  { word: "Day" },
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
  list.paint(isToday() ? null : day.id);
  tellMore(save, (n) => t("{n} new days are waiting!", { n }));
  tellUpdated(save, $("chapters"));
  const { day: last, used: n, row } = save.today,
    d = dayNow();
  $("today").querySelector("b")!.textContent =
    last === d
      ? row > 1
        ? t("Done in {n} plates, {row} days in a row", { n, row })
        : t("Done in {n} plates", { n })
      : last === d - 1 && row
        ? row === 1
          ? t("Yesterday is done. And today?")
          : t("{n} days in a row. And today?", { n: row })
        : t("A new counter every morning, the same for everyone");
};
const result = () => {
  if (S.over !== "done") return;
  if (isToday()) {
    const t = save.today,
      is = wonDay(t, date);
    if (is !== "late") t.used = is === "again" ? Math.min(t.used, S.used) : S.used;
  } else {
    save.done[day.id] = Math.max(save.done[day.id] ?? 0, R.starsFor(day, S));
    markWon(save, day.id);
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
const finish = () => {
  result();
  mode = "over";
  if (S.over === "done") {
    const got = R.starsFor(day, S),
      next = days[days.indexOf(day) + 1];
    play("won");
    const n = S.used,
      { used: best, row } = save.today,
      fewer =
        got === 3
          ? t("It hardly goes with fewer.")
          : got === 2
            ? t("For three stars at most {n}.", { n: day.par[0] })
            : t("For two stars at most {n}.", { n: day.par[1] }),
      said = isToday()
        ? [
            t("Today's counter in {n} plates.", { n }),
            fewer,
            best < n && t("Your best today: {n}.", { n: best }),
            row > 1 && t("{n} days in a row.", { n: row }),
          ]
        : [
            !next && t("Every cake whole, every guest home, and the cat may have the crumbs."),
            t("{n} plates.", { n }),
            fewer,
          ];
    card(
      `<div class="st big">${starRow(got)}</div><h2>${t(next || isToday() ? "Sold out!" : "The last plate")}</h2><p>${said.filter(Boolean).join(" ")}</p>${next && !isToday() ? `<button class="go" id="nx">${t("Next day")}</button>` : `<button class="go" id="lv">${t("All days")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${next && !isToday() ? `<button id="lv">${t("Days")}</button>` : ""}</div>`,
    );
    if (next && !isToday()) $("nx").onclick = () => start(next.id);
  } else {
    play("lost");
    between.lost();
    const k = R.gone(day, S),
      cake = S.over === "gone" ? t(A.CAKES[k].name) : "";
    card(
      `<h2>${cake ? t("Too little {cake}", { cake }) : t("The counter is full")}</h2><p>${cake ? t("Nobody bakes {cake} today, and what is left is not enough for the guests who want it.", { cake }) : t("No place for the next plate.")} ${t("You can take plates back, as many as you like, and put them somewhere else.")}</p><button class="go" id="un">${t("Take one back")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Days")}</button></div>`,
    );
    $("un").onclick = () => {
      wake();
      show("card", false);
      undo();
      mode = "play";
    };
  }
  $("ag").onclick = () => start(day.id);
  $("lv").onclick = menu;
  settle($("card"));
};
const pause = () => {
  if (mode !== "play" || S.over) return;
  mode = "pause";
  drag = null;
  const has = (is: string) => day.orders.some((o) => o.is === is);
  card(
    `<h2>${t(day.name)}</h2><div class="rules"><p>${t("Every slice goes to the touching plate where most of its kind are. With equal numbers it comes to the plate you put down. A plate holds six slices.")}</p>${has("small") ? `<p>${t("<b>Four slices on a note:</b> exactly four of a kind, alone on a plate.")}</p>` : ""}${has("half") ? `<p>${t("<b>Two kinds on a note:</b> six slices of these two, at least two of each.")}</p>` : ""}${day.mice ? `<p>${t("<b>A mouse:</b> after every plate it takes one slice of its cake from each plate next to it. The number says how many until it goes.")}</p>` : ""}${Object.keys(R.begin(day).under).length ? `<p>${t("<b>Cake under glass:</b> it comes out when a cake is sold right next to it.")}</p>` : ""}</div><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Days")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(day.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const AD = ["Only 2% can finish a cake!", "", "SO EASY! Watch me!", "", "WHERE IS THE LEMON??", "WHYYY??"];
let adMove: [number, number] | null = null;
const adDay: Day = {
  id: "ad",
  name: "",
  rows: ["...", "..."],
  orders: [{ is: "whole", k: 0 }],
  kinds: [0, 1, 2, 3, 4, 5],
  seed: 8,
  mixed: 0.95,
  par: [9, 9],
};
const startAd = () => {
  mode = "ad";
  setUp(adDay);
  hop = [1, 1, 1];
  only("ad");
  adT = 0;
  adMove = null;
  $("cap").textContent = t(AD[0]);
};
/** Where a plate does least good. */
const worst = (): [number, number] => {
  let best: [number, number] = [0, 0],
    low = 1e9;
  for (let h = 0; h < 3; h++)
    for (const i of R.places(day, S)) {
      const c = R.copy(S),
        n = R.put(day, c, h, i)!.length,
        v = n * 100 + (c.over === "full" ? -500 : P.value(day, c));
      if (v < low) {
        low = v;
        best = [h, i];
      }
    }
  return best;
};
const adTick = (dt: number) => {
  adT += dt;
  if (S.over) {
    finger = null;
    drag = null;
    $("cap").textContent = t(AD[5]);
    if (adT > 2.1) yourTurn();
    return;
  }
  adMove ??= worst();
  const [x0, y0] = tray[adMove[0]],
    [x1, y1] = xy(adMove[1]),
    u = clamp((adT - 0.55) / 0.75, 0, 1),
    e = u * u * (3 - 2 * u),
    x = mix(x0, x1, e),
    y = mix(y0, y1, e);
  finger = [x + 6, y + 6, adT > 0.4 ? 1 : 0];
  drag = adT > 0.45 ? { h: adMove[0], x, y, id: -1, far: true, sx: 0, sy: 0 } : null;
  if (adT > 1.45) {
    const [h, i] = adMove;
    drag = adMove = null;
    put(h, i);
    adT = 0;
    if (AD[S.used]) $("cap").textContent = t(AD[S.used]);
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = drag = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Put a plate next to another one, and equal slices find each other. The arrows show it before you let go. Six of a kind, and a whole cake leaves the shop.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Days")}</button></div>`,
  );
  $("st").onclick = () => start(days[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const handAt = (x: number, y: number) => tray.findIndex(([a, b]) => Math.hypot(a - x, b - y) < TR + 12);
/** The free place nearest to the plate in the finger. */
const under = (x: number, y: number) => {
  const i = cellAt(x, y);
  if (R.isFree(day, S, i)) return i;
  let near = -1,
    d = K * 0.72;
  for (const q of R.places(day, S)) {
    const [a, b] = xy(q),
      e = Math.hypot(a - x, b - y);
    if (e < d) {
      d = e;
      near = q;
    }
  }
  return near;
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || S.over || drag) return;
  const { clientX: x, clientY: y } = e,
    h = handAt(x, y);
  if (h >= 0) {
    drag = { h, x, y, id: e.pointerId, far: false, sx: x, sy: y };
    cv.setPointerCapture?.(e.pointerId);
    play("lift");
    return;
  }
  /* a plate that was tapped: the first tap on a place shows, the second one puts */
  const i = cellAt(x, y);
  if (pick >= 0 && R.isFree(day, S, i)) {
    if (aim === i) put(pick, i);
    else aim = i;
  }
});
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!drag.far && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 9) {
    drag.far = true;
    pick = -1;
  }
  if (drag.far) aim = under(drag.x, drag.y - lift());
});
addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { h, far } = drag;
  drag = null;
  if (!far) {
    pick = pick === h ? -1 : h;
    aim = -1;
    return;
  }
  if (aim >= 0) put(h, aim);
  else play("back");
  aim = -1;
});
addEventListener("pointercancel", () => {
  if (mode !== "ad") drag = null;
  aim = -1;
});
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") pick >= 0 ? (pick = aim = -1) : pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (mode !== "play" || S.over) return;
  const free = R.places(day, S),
    w = R.wide(day);
  if ("123".includes(e.key)) {
    pick = +e.key - 1;
    if (!free.includes(aim)) aim = free[0];
  } else if (e.key === "Backspace" || e.key === "z") undo();
  else if (e.key.startsWith("Arrow")) {
    (document.activeElement as HTMLElement | null)?.blur();
    if (pick < 0) pick = 0;
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!,
      x = aim % w,
      y = Math.floor(aim / w);
    aim =
      aim < 0
        ? free[0]
        : (free
            .map((i) => ({
              i,
              a: ((i % w) - x) * dx + (Math.floor(i / w) - y) * dy,
              b: Math.abs(((i % w) - x) * dy) + Math.abs((Math.floor(i / w) - y) * dx),
            }))
            .filter((q) => q.a > 0)
            .sort((a, b) => a.a + a.b * 2 - b.a - b.b * 2)[0]?.i ?? aim);
  } else if (
    (e.key === "Enter" || e.key === " ") &&
    pick >= 0 &&
    aim >= 0 &&
    !(e.target as HTMLElement).closest?.("button")
  ) {
    wake();
    put(pick, aim);
  } else return;
  e.preventDefault();
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", pause);
button("undo", undo);
button("skip", yourTurn);
button("watch", startAd);
button("today", () => start("today"));
addEventListener("resize", size);

/* ---------- loop ---------- */
const tick = (dt: number) => {
  time += dt;
  if (mode === "ad") adTick(dt);
  if (mode !== "menu" && mode !== "pause") act(dt);
  if (mode === "play" && S.over && !busy()) {
    if (overAt < 0) overAt = 0;
    if ((overAt += dt) > (S.over === "done" ? 1.3 : 0.9)) finish();
  }
  air.on = mode !== "pause" && !document.hidden;
  const say = $("say"),
    text = mode === "play" && S.used < 2 && !S.over && !drag?.far && day.text ? t(day.text) : "";
  if (say.textContent !== text) say.textContent = text;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
/** A save from somewhere else, or half of one, must not stop the game. */
const tidy = (q: Save): Save => {
  const num = (v: unknown) => (Number.isFinite(v) && (v as number) > 0 ? Math.round(v as number) : 0),
    t = (q.today && typeof q.today === "object" ? q.today : {}) as Save["today"];
  return {
    ...q,
    done: Object.fromEntries(
      Object.entries(q.done && typeof q.done === "object" ? q.done : {})
        .filter(([k, v]) => days.some((d) => d.id === k) && num(v))
        .map(([k, v]) => [k, Math.min(3, num(v))]),
    ),
    seen: !!q.seen,
    today: { day: num(t.day), used: num(t.used), row: num(t.row) },
  };
};
const boot = async () => {
  save = tidy(saved("cakes", save));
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
  cakes: {
    get state() {
      return S;
    },
    get mode() {
      return mode;
    },
    get day() {
      return day;
    },
    get save() {
      return save;
    },
    busy,
    /** Draw what the rules say, at once. */
    sync,
    hand: (i: number) => tray[i],
    /** As if a cake were sold at place i, the n-th one at once. */
    sold: (n: number, i: number) => {
      row = n - 1;
      enter({ is: "sell", at: i, order: -1, what: [R.FULL, 0, 0, 0, 0, 0] });
    },
    /** Where a finger has to be, so that the plate is over place i. */
    at: (i: number) => [xy(i)[0], xy(i)[1] + lift()],
    start,
    menu,
    tick,
    days,
    todayOf,
  },
});
void boot();
