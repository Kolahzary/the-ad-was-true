// Escape the zombies: drawing, moving and menus. The rules are in rules.ts, the floors in levels.ts.
import {
  $,
  chaptersOf,
  clamp,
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
import { dayNow, wonDay } from "../../../shared/day";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { chapters, levels } from "./levels";
import * as R from "./rules";
import type { Happening, Item, Level, Move, State } from "./rules";
import { mood, play, wake } from "./sound";
import { todayOf, weekday } from "./today";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause";
interface Save {
  done: Record<string, number>;
  known: string[];
  seen: boolean;
  today: { day: number; stars: number; row: number };
  /** The floor of the day, left in the middle: the steps so far, and if there was a hint. */
  half?: { day: number; did: string; hint: boolean };
}
let save: Save = { done: {}, known: [], seen: false, today: { day: 0, stars: 0, row: 0 } };
let level: Level = levels[0],
  floor = R.read(level.map),
  s: State = floor.start,
  past: State[] = [],
  /** The steps that led from one to the next. */
  did: Move[] = [],
  /** The day whose floor is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  mode: Mode = "menu",
  hinted = false,
  /** The moves of the hint and how many the player has followed. */
  way: Move[] = [],
  thinking: ReturnType<typeof R.search> | null = null,
  /** After a loss: looks for the last step from which there was still a way out, and how many steps ago that was. */
  looking: ReturnType<typeof R.lastWay> | null = null,
  ago = 1,
  /** Where a step gets him bitten: right, down, left, up, and staying. */
  bites: boolean[] = [],
  /** How far each sliding door is open, by its edge, and how deep each mat is pressed, by its square. */
  doors = new Map<number, number>(),
  /** Squares he still walks to after one tap. */
  route: number[] = [],
  time = 0,
  tipT = 0,
  overAt = -1,
  shake = 0,
  bored = 0,
  adT = 0,
  adStep = 0;
const store = () => keep("zombies", JSON.stringify(save));
const isToday = () => level.id === "today";
/** Whoever leaves the floor of the day in the middle finds it as it was. */
const keepHalf = () => {
  if (!isToday()) return;
  delete save.half;
  /* the last step may have been the one that got him bitten: that one is taken back */
  const way = s.over ? did.slice(0, -1) : did;
  if (s.over !== "out" && way.length && way.length < 99) save.half = { day, did: way.join(""), hint: hinted };
  store();
};
const bits = makeBits();
const { Q, C, mix } = A;
const label = (id: string) => (chapters.some((c) => c.levels.some((l) => l.id === id)) ? list.label(id) : "");
const starsFor = (steps: number) =>
  Math.max(1, (steps <= level.par ? 3 : steps <= level.par * 1.5 ? 2 : 1) - (hinted ? 1 : 0));

/* ---------- where the floor is on the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let dpr = 1,
  S = 1,
  OX = 0,
  OY = 0;
const ground = document.createElement("canvas");
const THEME: A.Theme[] = [
  { floor: ["#8f86c4", "#867cbc"], line: "#7a70b0", top: "#f3e6c4", face: "#d3b98a", faceD: "#a98c63", out: "#1c1238" },
  { floor: ["#74b3b8", "#6baab0"], line: "#5f9ca3", top: "#ffe9d2", face: "#e0a98a", faceD: "#b67f66", out: "#0f2436" },
  { floor: ["#c9a27a", "#c19a72"], line: "#ad8761", top: "#dfe6f5", face: "#9fb0d3", faceD: "#7787ad", out: "#24142b" },
  { floor: ["#8fb57c", "#87ad74"], line: "#789d66", top: "#fff0d0", face: "#d8b27a", faceD: "#ab8653", out: "#12241f" },
  { floor: ["#c78fa8", "#bf87a0"], line: "#ab748d", top: "#e9f0ff", face: "#a7b6e0", faceD: "#7c8bb8", out: "#2a1230" },
  { floor: ["#7f98cf", "#7790c7"], line: "#6a82b8", top: "#ffeab8", face: "#e0b45f", faceD: "#b48a3f", out: "#101a3c" },
  { floor: ["#d9c9a8", "#d1c09e"], line: "#bcaa86", top: "#e4f4f4", face: "#8fb8c4", faceD: "#64909f", out: "#152a38" },
  { floor: ["#a89bb8", "#a092b0"], line: "#8c7e9e", top: "#ffdcc4", face: "#e08f7a", faceD: "#b26656", out: "#231630" },
  { floor: ["#6d7fa8", "#6577a0"], line: "#586a92", top: "#ffe08a", face: "#d98f4a", faceD: "#a86730", out: "#0b1230" },
];
const theme = () =>
  THEME[
    isToday()
      ? weekday(day)
      : Math.max(
          0,
          chapters.findIndex((c) => c.levels.includes(level)),
        ) % THEME.length
  ];
const X = (i: number) => (i % floor.w) * Q + Q / 2,
  Y = (i: number) => Math.floor(i / floor.w) * Q + Q / 2;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    top = px("--sat") + 54,
    room = innerHeight - top - px("--sab") - 78,
    w = floor.w * Q + 24,
    h = floor.h * Q + A.HIGH + 24;
  S = Math.min(innerWidth / w, room / h, 1.6);
  OX = (innerWidth - floor.w * Q * S) / 2;
  OY = top + (room - h * S) / 2 + (A.HIGH + 9) * S;
  paintGround();
};
/** What never changes: the night outside and the bare floor. */
const paintGround = () => {
  ground.width = cv.width;
  ground.height = cv.height;
  const q = ground.getContext("2d")!,
    t = theme();
  q.scale(dpr, dpr);
  q.fillStyle = t.out;
  q.fillRect(0, 0, innerWidth, innerHeight);
  /* the house across the street */
  const step = 46;
  for (let y = 0; y * step < innerHeight + step; y++)
    for (let x = 0; x * step < innerWidth + step; x++) {
      const v = A.spot(x + y * 31, 7);
      q.fillStyle = v < 0.07 ? "rgba(255,214,110,.32)" : "rgba(255,255,255,.045)";
      q.fillRect(x * step + 6, y * step + 6, 15, 26);
      q.fillRect(x * step + 24, y * step + 6, 15, 26);
    }
  q.translate(OX, OY);
  q.scale(S, S);
  const w = floor.w * Q,
    h = floor.h * Q;
  q.fillStyle = "rgba(0,0,0,.35)";
  q.fillRect(-12, -A.HIGH - 4, w + 24, h + A.HIGH + 24);
  for (let i = 0; i < floor.w * floor.h; i++) {
    const x = (i % floor.w) * Q,
      y = Math.floor(i / floor.w) * Q;
    q.fillStyle = t.floor[((i % floor.w) ^ Math.floor(i / floor.w)) & 1];
    q.fillRect(x, y, Q, Q);
    if (A.spot(i, 3) < 0.35) {
      q.fillStyle = "rgba(255,255,255,.07)";
      q.fillRect(x + 8 + A.spot(i, 8) * 30, y + 8 + A.spot(i, 9) * 34, 10, 4);
    }
  }
  q.strokeStyle = t.line;
  q.lineWidth = 1.5;
  q.beginPath();
  for (let x = 1; x < floor.w; x++) {
    q.moveTo(x * Q, 0);
    q.lineTo(x * Q, h);
  }
  for (let y = 1; y < floor.h; y++) {
    q.moveTo(0, y * Q);
    q.lineTo(w, y * Q);
  }
  q.stroke();
};
const square = (e: { clientX: number; clientY: number }) => {
  const x = Math.floor((e.clientX - OX) / S / Q),
    y = Math.floor((e.clientY - OY) / S / Q);
  return x < 0 || y < 0 || x >= floor.w || y >= floor.h ? -1 : y * floor.w + x;
};

/* ---------- one step, shown over a moment ---------- */
interface Walk {
  p: number[];
  from: number;
  each: number;
}
interface Show {
  t: number;
  long: number;
  me: Walk;
  friend: Walk | null;
  zombies: Map<number, Walk & { end?: "hit" | "fall" }>;
  box: (Walk & { plug: boolean }) | null;
  /** A bump against something that does not give way. */
  bump: number;
  then: [number, () => void][];
}
let now: Show | null = null;
let side = 1,
  sides: number[] = [];
const STEP = 0.13,
  /** Where on a square people stand. */
  FOOT = 13;
const at = (w: Walk, t: number): [number, number, number] => {
  const k = clamp((t - w.from) / w.each, 0, w.p.length - 1),
    i = Math.min(w.p.length - 2, Math.floor(k));
  if (w.p.length < 2) return [X(w.p[0]), Y(w.p[0]), 0];
  return [mix(X(w.p[i]), X(w.p[i + 1]), k - i), mix(Y(w.p[i]), Y(w.p[i + 1]), k - i), k];
};
const finish = () => {
  if (!now) return;
  const n = now;
  now = null;
  for (const [, f] of n.then) f();
};
const look = () => {
  bites = s.over
    ? []
    : [0, 1, 2, 3, 4].map((m) => ["bitten", "friend"].includes(R.step(floor, s, m as Move)?.over ?? ""));
};
const NAME: Record<Item, string> = { a: "Red key", b: "Blue key", c: "Yellow key", mop: "Mop", clock: "Wind it up" };
const act = (m: Move): boolean => {
  finish();
  if (s.over) return false;
  const log: Happening[] = [],
    was = s,
    q = R.step(floor, s, m, log);
  if (!q) {
    no(m);
    return false;
  }
  if (way.length) way = way[0] === m ? way.slice(1) : [];
  past.push(was);
  did.push(m);
  keepHalf();
  s = q;
  bored = 0;
  const pushed = log.find((e) => e.what === "push" || e.what === "plug") as
      { what: string; from: number; to: number } | undefined,
    lead = was.me === s.me && m !== R.WAIT ? 0.12 : 0.05,
    n: Show = {
      t: 0,
      long: STEP,
      me: { p: was.me === s.me ? [s.me] : [was.me, s.me], from: 0, each: STEP },
      friend:
        was.friend >= 0
          ? { p: was.friend === s.friend ? [s.friend] : [was.friend, s.friend], from: 0, each: STEP }
          : null,
      zombies: new Map(),
      box: pushed ? { p: [pushed.from, pushed.to], from: 0, each: STEP, plug: pushed.what === "plug" } : null,
      bump: was.me === s.me && m < 4 ? m : -1,
      then: [],
    };
  if (m < 4 && m % 2 === 0) side = m ? -1 : 1;
  if (was.me !== s.me) play("step");
  if ([...floor.slides.keys()].some((e) => R.slid(floor, was, e) !== R.slid(floor, s, e)))
    n.then.push([STEP + 0.04, () => play("slide")]);
  for (const e of log) {
    const [x, y] = "at" in e ? [X(e.at), Y(e.at)] : [0, 0];
    if (e.what === "take")
      n.then.push([
        STEP,
        () => {
          play("take");
          bits.burst(x, y - 10, 8, ["#fff", C.gold], 90, 120, 2.6, 0.5);
        },
      ]);
    if (e.what === "open" || e.what === "smash")
      n.then.push([
        0.08,
        () => {
          play(e.what);
          const c = Math.floor(e.edge / 2),
            down = e.edge % 2;
          bits.burst(
            X(c) + (down ? 0 : Q / 2),
            Y(c) + (down ? Q / 2 : 0),
            16,
            e.what === "open" ? ["#fff", C.gold] : ["#d99a55", "#a9713a", "#f3f1ff"],
            150,
            420,
            4,
            0.7,
            2,
          );
          shake = Math.max(shake, e.what === "smash" ? 6 : 2);
        },
      ]);
    if (e.what === "hit") {
      n.zombies.set(e.zombie, { p: [e.at], from: 0, each: STEP, end: "hit" });
      n.long = Math.max(n.long, 0.62);
      n.then.push([
        0.08,
        () => {
          play("hit");
          shake = 8;
          bits.burst(x, y - 30, 14, [C.gold, "#fff"], 170, 200, 4, 0.6, 1);
        },
      ]);
    }
    if (e.what === "walk") {
      const p = [was.zombies[e.zombie].at, ...e.path];
      n.zombies.set(e.zombie, { p, from: lead, each: p.length > 2 ? 0.1 : 0.17 });
      n.long = Math.max(n.long, lead + 0.2);
      const dx = (p[p.length - 1] % floor.w) - (p[0] % floor.w);
      if (dx) sides[e.zombie] = Math.sign(dx);
      n.then.push([lead + 0.05, () => play("shuffle")]);
    }
    if (e.what === "fall") {
      n.zombies.get(e.zombie)!.end = "fall";
      n.long = Math.max(n.long, 0.75);
      n.then.push([lead + 0.2, () => play("fall")]);
    }
    if (e.what === "wake") n.then.push([0.1, () => play("wake")]);
    if (e.what === "push") n.then.push([0, () => play("push")]);
    if (e.what === "plug")
      n.then.push([
        STEP,
        () => {
          play("plug");
          shake = 7;
          bits.burst(X(e.to), Y(e.to), 14, ["#d9ccf5", "#8f86c4"], 120, 200, 4, 0.5);
        },
      ]);
    if (e.what === "ring") n.then.push([0, () => play("ring")]);
    if (e.what === "join")
      n.then.push([
        STEP,
        () => {
          play("join");
          bits.burst(x, y - 40, 7, ["#ff5a7a"], 80, -60, 5, 0.9, 3);
          tip(t("Tim comes along, right behind you. He can carry one thing too."), 4);
        },
      ]);
  }
  if (s.over && s.over !== "out")
    n.then.push([
      n.long - 0.04,
      () => {
        play("bitten");
        shake = 12;
      },
    ]);
  if (s.over) overAt = 0;
  now = n;
  mood.ring = !!s.clock;
  look();
  hud();
  return true;
};
/** Why a step can't be done. */
const no = (m: Move) => {
  const to = m < 4 ? R.next(floor, s.me, m) : -1;
  route = [];
  play("wall");
  now = {
    t: 0,
    long: 0.14,
    me: { p: [s.me], from: 0, each: 1 },
    friend: s.friend >= 0 ? { p: [s.friend], from: 0, each: 1 } : null,
    zombies: new Map(),
    box: null,
    bump: m < 4 ? m : -1,
    then: [],
  };
  if (m < 4 && m % 2 === 0) side = m ? -1 : 1;
  if (to < 0) return;
  const lock = s.shut.get(R.edge(floor, s.me, m));
  if (!R.slid(floor, s, R.edge(floor, s.me, m)))
    tip(
      t(
        [...floor.mats.values()].filter((k) => k === floor.slides.get(R.edge(floor, s.me, m))).length > 1
          ? "It opens while somebody stands on every mat with its mark."
          : "It is open as long as somebody stands on its mat. Anybody.",
      ),
    );
  else if (lock)
    tip(
      t(
        lock === "="
          ? "Nailed shut. One good swing with a mop would do."
          : "Locked. The key has the same mark as the door.",
      ),
    );
  else if (!R.free(floor, s, s.me, m)) return;
  else if (s.holes.has(to)) tip(t("Too deep. A cabinet would fit in there."));
  else if (s.boxes.has(to)) tip(t("It won't move. Something is behind it."));
  else if (to === floor.exit) tip(t("Not without Tim! He is still hiding somewhere."));
};
const back = () => {
  if (!past.length || (mode !== "play" && mode !== "over")) return;
  now = null;
  route = [];
  way = [];
  thinking = looking = null;
  s = past.pop()!;
  did.pop();
  keepHalf();
  /* the picture of the step before must not come back */
  overAt = -1;
  bits.clear();
  mode = "play";
  show("card", false);
  mood.ring = !!s.clock;
  play("back");
  look();
  hud();
};
/** The way to a square further off, if there is one without stepping on other things. */
const path = (to: number): number[] => {
  for (const careful of [true, false]) {
    const from = new Map([[s.me, -1]]),
      q = [s.me];
    for (const i of q)
      for (let d = 0; d < 4; d++) {
        const n = R.next(floor, i, d);
        if (n < 0 || from.has(n) || !R.free(floor, s, i, d) || floor.desks.has(n) || s.boxes.has(n) || s.holes.has(n))
          continue;
        if (n !== to && (n === floor.exit || (careful && s.items.has(n)) || s.zombies.some((z) => z.at === n)))
          continue;
        from.set(n, i);
        q.push(n);
      }
    if (!from.has(to)) continue;
    const p: number[] = [];
    for (let i = to; i !== s.me; i = from.get(i)!) p.unshift(i);
    return p;
  }
  return [];
};
const toward = (to: number) => ([0, 1, 2, 3] as Move[]).find((d) => R.next(floor, s.me, d) === to);
const go1 = () => {
  const d = toward(route[0]);
  route.shift();
  if (d === undefined || (bites[d] && route.length)) {
    route = [];
    return;
  }
  /* he stops by himself as soon as somebody gets close */
  if (!act(d) || bites.some((b) => b)) route = [];
};

/* ---------- drawing ---------- */
const spots = (i: number): [number, number] => [X(i), Y(i)];
const wallsOfRow = (y: number) => {
  const t = theme(),
    { w, h } = floor,
    solid = (x: number, y: number) =>
      y === 0 || y === h ? x >= 0 && x < w : floor.walls.has(((y - 1) * w + x) * 2 + 1),
    upright = (x: number, y: number) =>
      y >= 0 && y < h && (x === 0 || x === w ? true : floor.walls.has((y * w + x - 1) * 2)),
    H = A.HIGH,
    top: number[][] = [],
    ends: number[][] = [];
  for (let x = 0; x < w; x++) {
    if (solid(x, y)) {
      let to = x;
      while (to + 1 < w && solid(to + 1, y)) to++;
      const a = x * Q - 5,
        b = (to + 1) * Q + 5;
      g.fillStyle = "rgba(20,8,45,.2)";
      if (y < h) g.fillRect(a, y * Q + 5, b - a, 8);
      g.fillStyle = C.ink;
      g.fillRect(a - 1.3, y * Q - H, b - a + 2.6, H + 6.5);
      g.fillStyle = t.face;
      g.fillRect(a + 1.2, y * Q - H, b - a - 2.4, H + 4);
      g.fillStyle = t.faceD;
      g.fillRect(a + 1.2, y * Q - 1, b - a - 2.4, 5);
      top.push([a, y * Q - H - 5, b - a, 10]);
      x = to;
    } else if (y > 0 && y < h) {
      const k = s.shut.get(((y - 1) * w + x) * 2 + 1);
      if (k) A.doorAcross(g, k, x * Q + Q / 2, y * Q);
      const e = ((y - 1) * w + x) * 2 + 1,
        q = floor.slides.get(e);
      if (q) A.slideAcross(g, q, x * Q + Q / 2, y * Q, doors.get(e) ?? 0);
    }
  }
  if (y < h)
    for (let x = 0; x <= w; x++)
      if (upright(x, y)) {
        const foot = !upright(x, y + 1) && !solid(x - 1, y + 1) && !solid(x, y + 1);
        top.push([x * Q - 5, y * Q - H - 5, 10, Q + (foot ? 10 : 4)]);
        if (foot) ends.push([x * Q - 5, (y + 1) * Q - H + 5]);
        g.fillStyle = "rgba(20,8,45,.16)";
        g.fillRect(x * Q + 5, y * Q - 5, 7, Q);
      }
  g.fillStyle = C.ink;
  for (const [a, b, c, d] of top) g.fillRect(a - 1.3, b - 1.3, c + 2.6, d + 2.6);
  g.fillStyle = t.top;
  for (const [a, b, c, d] of top) g.fillRect(a + 1.2, b + 1.2, c - 2.4, d - 2.4);
  /* where a wall comes down from the row above there is no line across */
  if (y > 0)
    for (let x = 0; x <= w; x++)
      if (upright(x, y - 1) && (upright(x, y) || solid(x - 1, y) || solid(x, y)))
        g.fillRect(x * Q - 3.8, y * Q - H - 9, 7.6, 10);
  for (const [a, b] of ends) {
    g.fillStyle = C.ink;
    g.fillRect(a - 1.3, b - 1.3, 12.6, H + 2.6);
    g.fillStyle = t.face;
    g.fillRect(a + 1.2, b + 1.2, 7.6, H - 2.4);
  }
  if (y < h)
    for (let x = 1; x < w; x++) {
      const k = s.shut.get((y * w + x - 1) * 2);
      if (k) A.doorDown(g, k, x * Q, y * Q + Q / 2);
      const e = (y * w + x - 1) * 2,
        q = floor.slides.get(e);
      if (q) A.slideDown(g, q, x * Q, y * Q + Q / 2, doors.get(e) ?? 0);
    }
};
/** The sliding doors follow what stands on the mats. Whoever walks through is through before they shut. */
const slide = (dt: number) => {
  const was = now && now.t < STEP + 0.04 ? past[past.length - 1] : undefined;
  for (const e of floor.slides.keys()) {
    const to = R.slid(floor, s, e) || (was && R.slid(floor, was, e)) ? 1 : 0,
      at = doors.get(e) ?? to;
    doors.set(e, at + clamp(to - at, -dt * 7, dt * 7));
  }
};
const draw = (dt: number) => {
  time += dt;
  slide(dt);
  shake = Math.max(0, shake - dt * 34);
  const jx = still ? 0 : (Math.random() - 0.5) * shake,
    jy = still ? 0 : (Math.random() - 0.5) * shake;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(ground, 0, 0);
  g.setTransform(S * dpr, 0, 0, S * dpr, (OX + jx) * dpr, (OY + jy) * dpr);
  const t = now?.t ?? 0,
    lost = !!s.over && s.over !== "out" && (!now || t > now.long - 0.05),
    won = s.over === "out" && !now;
  /* flat things first */
  for (const [i, k] of floor.mats) A.mat(g, k, ...spots(i), R.heavy(s, i) ? 1 : 0);
  for (const i of s.holes) A.hole(g, ...spots(i));
  for (const i of filled()) A.plugged(g, ...spots(i));
  if (now?.box?.plug && now.t < STEP) A.hole(g, ...spots(now.box.p[1]));
  A.stairs(g, ...spots(floor.exit), time, s.friend >= 0 && !s.joined);
  if (mode === "play" && !s.over && !now) {
    /* where he can go, and where not to */
    for (let d = 0; d < 4; d++) {
      const to = R.next(floor, s.me, d);
      if (to < 0) continue;
      if (bites[d] && R.free(floor, s, s.me, d)) A.bite(g, ...spots(to), time);
      else if (
        !way.length &&
        R.free(floor, s, s.me, d) &&
        !floor.desks.has(to) &&
        !s.holes.has(to) &&
        !s.boxes.has(to) &&
        to !== floor.exit &&
        !s.items.has(to)
      ) {
        g.fillStyle = "rgba(255,255,255,.5)";
        g.beginPath();
        g.arc(X(to), Y(to), 5, 0, 7);
        g.fill();
      }
    }
    if (bites[4]) {
      g.strokeStyle = C.red;
      g.lineWidth = 3;
      g.setLineDash([8, 6]);
      g.strokeRect(X(s.me) - 25, Y(s.me) - 25, 50, 50);
      g.setLineDash([]);
    }
  }
  /* everything that stands, row by row from the back */
  const tall: { y: number; f: () => void }[] = [];
  const add = (y: number, f: () => void) => tall.push({ y, f });
  for (const i of floor.desks) add(Y(i), () => A.desk(g, X(i), Y(i), i));
  for (const i of s.boxes) if (!now?.box || now.box.p[1] !== i) add(Y(i), () => A.cabinet(g, ...spots(i)));
  if (now?.box && (!now.box.plug || t < STEP)) {
    const [x, y] = at(now.box, t);
    add(y, () => A.cabinet(g, x, y));
  }
  for (const [i, k] of s.items) {
    const b = Math.sin(time * 3 + i) * 2.5;
    add(Y(i) - 8, () => {
      A.shadow(g, X(i), Y(i) + 10, 13);
      A.thing(g, k, X(i), Y(i) - 11 + b);
    });
  }
  if (s.clock) {
    const i = s.clock.at;
    add(Y(i) - 9, () => {
      A.shadow(g, X(i), Y(i) + 10, 14);
      for (let k = 0; k < 2; k++) {
        const r = ((time * 1.4 + k / 2) % 1) * 60;
        g.strokeStyle = `rgba(255,255,255,${0.7 - r / 86})`;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(X(i), Y(i) - 8, 14 + r, 0, 7);
        g.stroke();
      }
      A.thing(g, "clock", X(i), Y(i) - 11, 1.1, time);
      number(figures(s.clock!.left), X(i), Y(i) + 21);
    });
  }
  let near = 0;
  const cur = now ? (past[past.length - 1] ?? s) : s;
  (now && now.zombies.size ? cur : s).zombies.forEach((z, i) => {
    const w = now?.zombies.get(i),
      q = s.zombies[i];
    if (z.at < 0) return;
    const [x, y, k] = w ? at(w, t) : (spots(q.at < 0 ? z.at : q.at).concat(0) as [number, number, number]);
    const end = w?.end,
      far = Math.abs(X(s.me) - x) + Math.abs(Y(s.me) - y);
    if (q.awake) near = Math.max(near, 1 - far / 260);
    if (end === "fall" && w) {
      const d = clamp((t - w.from - (w.p.length - 1) * w.each) / 0.3, 0, 1);
      if (d >= 1) return;
      add(y, () => {
        g.save();
        if (d > 0) {
          g.beginPath();
          g.rect(x - 40, y - 80, 80, 80 + 9);
          g.clip();
        }
        A.zombie(g, x, y + FOOT + d * 70, 1 - d * 0.3, {
          time: time * 3,
          walk: k,
          side: sides[i],
          fast: z.fast,
          hungry: d ? 1 : 0,
        });
        g.restore();
      });
      return;
    }
    if (end === "hit") {
      const d = clamp((t - 0.08) / 0.5, 0, 1);
      add(y, () => {
        g.save();
        g.globalAlpha = clamp((1 - d) * 3, 0, 1);
        if (d > 0) {
          A.zombie(g, x, y + FOOT, 1, { time, fast: z.fast, out: true, side: sides[i] });
          A.dizzy(g, x, y - 20, time);
        } else A.zombie(g, x, y + FOOT, 1, { time, fast: z.fast, asleep: !z.awake, side: sides[i] });
        g.restore();
      });
      return;
    }
    add(y, () => {
      A.shadow(g, x, y + FOOT);
      A.zombie(g, x, y + FOOT, 1, {
        time: time + i * 1.7,
        walk: k,
        side: far < 70 && !s.clock ? Math.sign(X(s.me) - x) || sides[i] : sides[i],
        fast: z.fast,
        asleep: !q.awake,
        hungry: lost && far < 40 ? (Math.sin(time * 14) + 1) / 2 : clamp(1.4 - far / 90, 0, 1),
      });
      if (!q.awake) A.zzz(g, x + 8, y - 38, time + i);
    });
  });
  if (s.friend >= 0 || now?.friend) {
    const [x, y, k] = now?.friend ? at(now.friend, t) : [...spots(s.friend), 0];
    add(y - 0.5, () => {
      A.shadow(g, x, y + FOOT, 15);
      A.tim(g, x, y + FOOT, 0.92, {
        time,
        walk: k,
        side: Math.sign(X(s.me) - x),
        hiding: !s.joined,
        look: won ? "happy" : lost && s.over === "friend" ? "bitten" : near > 0.6 || !s.joined ? "scared" : "calm",
      });
    });
  }
  {
    let [x, y, k] = now ? at(now.me, t) : [...spots(s.me), 0];
    if (now && now.bump >= 0) {
      const b = Math.sin(clamp(t / 0.14, 0, 1) * Math.PI) * 11;
      x += [1, 0, -1, 0][now.bump] * b;
      y += [0, 1, 0, -1][now.bump] * b;
    }
    add(y, () => {
      A.shadow(g, x, y + FOOT);
      A.rosa(
        g,
        x,
        y + FOOT,
        1,
        {
          time,
          walk: k,
          side,
          look: won
            ? "happy"
            : lost && s.over === "bitten"
              ? "bitten"
              : bites.some((b) => b) || (lost && s.over === "friend")
                ? "scared"
                : "calm",
        },
        s.hand[0],
      );
    });
  }
  mood.near = mode === "play" ? clamp(near, 0, 1) : 0;
  if (near > 0.55 && Math.random() < dt) play("groan");
  tall.sort((a, b) => a.y - b.y);
  let i = 0;
  for (let y = 0; y <= floor.h; y++) {
    wallsOfRow(y);
    for (; i < tall.length && tall[i].y < (y + 1) * Q; i++) tall[i].f();
  }
  if (way.length && mode === "play") hintWay();
  bits.draw(g, dt);
  if (finger) {
    const [x, y, p] = finger;
    A.hand(g, x, y, p);
  }
};
/** Holes that a cabinet has filled. */
const filled = () =>
  [...floor.start.holes].filter((i) => !s.holes.has(i) && !(now?.box?.plug && now.box.p[1] === i && now.t < STEP));
const number = (what: string, x: number, y: number) => {
  g.font = "800 17px 'Baloo 2'";
  g.textAlign = "center";
  g.lineJoin = "round";
  g.strokeStyle = C.ink;
  g.lineWidth = 5;
  g.strokeText(what, x, y);
  g.fillStyle = "#fff";
  g.fillText(what, x, y);
};
let finger: [number, number, number] | null = null;

/* ---------- the hint: the next steps, as long as he follows them ---------- */
/** Does he walk this stretch in both directions within these steps? */
const both = (steps: Move[], stretch: number) => {
  const to = new Set<Move>();
  let q: State | null = s;
  for (const m of steps) {
    if (m < 4 && R.edge(floor, q.me, m) === stretch) to.add(m);
    if (!(q = R.step(floor, q, m))) break;
  }
  return to.size > 1;
};
const hintWay = () => {
  let q = s,
    n = 0;
  const shown = way.slice(0, 5),
    drawn = new Set<string>(),
    /* waiting twice in one place is two words, one below the other */
    words = new Map<number, number>();
  g.lineCap = g.lineJoin = "round";
  for (const m of shown) {
    const to = R.step(floor, q, m);
    if (!to) break;
    const x = X(q.me),
      y = Y(q.me);
    g.globalAlpha = 1 - n * 0.17;
    /* there and back along the same stretch: each keeps to its own right, and nothing is painted twice */
    const stretch = m < 4 ? R.edge(floor, q.me, m) : -1;
    if (drawn.has(`${stretch} ${m}`)) {
      q = to;
      n++;
      continue;
    }
    if (m < 4) drawn.add(`${stretch} ${m}`);
    const line = words.get(q.me) ?? 0;
    if (m >= 4) words.set(q.me, line + 1);
    if (m === R.WAIT || m === R.WIND) number(t(m === R.WAIT ? "wait" : "wind it up"), x, y + 28 + line * 17);
    else {
      const a = (m * Math.PI) / 2,
        b = Math.sin(time * 6 - n * 0.9) * 2.5;
      g.save();
      g.translate(x + Math.cos(a) * 30, y + Math.sin(a) * 30);
      g.rotate(a);
      g.translate(b, both(shown, stretch) ? 11 : 0);
      for (const [c, w] of [
        [C.ink, 11],
        [C.gold, 6],
      ] as [string, number][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(-12, 0);
        g.lineTo(11, 0);
        g.moveTo(3, -8);
        g.lineTo(11, 0);
        g.lineTo(3, 8);
        g.stroke();
      }
      g.restore();
    }
    g.globalAlpha = 1;
    q = to;
    n++;
  }
};
const hint = () => {
  if (mode !== "play" || s.over || thinking) return;
  route = [];
  thinking = R.search(floor, s);
  tip(t("Thinking…"), 20);
};
const think = () => {
  if (!thinking) return;
  const t0 = performance.now();
  let w: Move[] | null | "more" = "more";
  while (w === "more" && performance.now() - t0 < 14) w = thinking.run(150);
  if (w === "more") return;
  thinking = null;
  if (w) {
    way = w;
    if (!hinted) tip(t("Follow the arrows. A hint costs one star."), 4);
    else tip("", 0);
    hinted = true;
    hud();
    return;
  }
  /* too late: that much is free */
  tip(t("There is no way out from here any more. Step back a little."), 5);
  $("back").classList.add("now");
};

/* ---------- words and buttons ---------- */
const tip = (what: string, sec = 3) => {
  $("tip").textContent = what;
  tipT = sec;
};
let handShown = "";
const hud = () => {
  $("now").innerHTML = `${figures(s.steps)} <span class="st">${starRow(starsFor(s.steps))}</span>`;
  ($("back") as HTMLButtonElement).disabled = !past.length;
  $("back").classList.remove("now");
  const h = $("hand") as HTMLButtonElement,
    k = s.hand.join() + R.hands(s);
  h.disabled = !s.hand.length;
  h.classList.toggle("now", s.hand.includes("clock"));
  if (k === handShown) return;
  handShown = k;
  h.setAttribute(
    "aria-label",
    s.hand.length
      ? s.hand.map((i) => t(NAME[i])).reduce((one, other) => t("{one} and {other}", { one, other }))
      : t("Empty hands"),
  );
  h.innerHTML = s.hand.length
    ? s.hand.map(() => "<canvas></canvas>").join("") +
      (s.hand.length < 2 || s.hand.includes("clock")
        ? `<span>${t(NAME[s.hand.find((i) => i === "clock") ?? s.hand[0]])}</span>`
        : "")
    : `<span>${t(s.joined ? "Two free hands" : "One free hand")}</span>`;
  h.querySelectorAll("canvas").forEach((c, i) => icon(c, 44, (q) => A.thing(q, s.hand[i], 22, 22, 0.95)));
};
const icon = (c: HTMLCanvasElement, n: number, f: (q: CanvasRenderingContext2D) => void) => {
  const k = Math.min(3, between.dots());
  c.width = c.height = n * k;
  const q = c.getContext("2d")!;
  q.scale(k, k);
  f(q);
};
const NEW: Record<string, [(q: CanvasRenderingContext2D) => void, string]> = {
  zombie: [
    (q) => A.zombie(q, 30, 60, 0.95, { time: 1 }),
    "A zombie. He takes a step when you take one, straight towards you. He is too dumb to walk around a wall.",
  ],
  bite: [(q) => A.bite(q, 32, 32, 0), "A step to this square gets you bitten. Look before you walk."],
  key: [(q) => A.thing(q, "a", 32, 32, 1.4), "A key opens the door with the same mark, once. You have one free hand."],
  mop: [
    (q) => A.thing(q, "mop", 32, 32, 1.3),
    "Your mop. One good swing, then it breaks: walk into a zombie, or into a door that is nailed shut.",
  ],
  swap: [
    (q) => {
      A.thing(q, "a", 23, 24, 0.95);
      A.thing(q, "b", 42, 42, 0.95);
    },
    "One hand holds one thing. Walk over another, and you swap them. The first one stays there.",
  ],
  cabinet: [
    (q) => {
      q.scale(0.95, 0.95);
      A.cabinet(q, 33, 38);
    },
    "A cabinet. You can push it, never pull it. It stops zombies, and it fills a hole.",
  ],
  hole: [(q) => A.hole(q, 32, 34), "A hole in the floor. You won't step into it, but zombies never look down."],
  runner: [
    (q) => A.zombie(q, 30, 60, 0.95, { time: 1, fast: true }),
    "A jogger. He never gave it up: two steps for each of yours. You can't outrun him, only outsmart him.",
  ],
  sleeper: [
    (q) => A.zombie(q, 28, 58, 0.95, { time: 1, asleep: true }),
    "This one sleeps. He wakes up if you stop right next to him, or if something rings.",
  ],
  clock: [
    (q) => A.thing(q, "clock", 32, 33, 1.4),
    "An alarm clock. Tap your hand below to wind it up and leave it. For {n} steps they want nothing else.",
  ],
  mat: [
    (q) => {
      q.scale(0.62, 0.62);
      A.mat(q, "1", 32, 72, 0);
      A.slideAcross(q, "1", 66, 30, 0);
    },
    "A sliding door and its mat. The door is open as long as somebody stands on the mat. Anybody: you, a cabinet, or one of them.",
  ],
  tim: [
    (q) => A.tim(q, 32, 60, 0.95, { time: 1, look: "scared" }),
    "Tim, the trainee. Walk up to him and he follows you, one step behind. The door stays shut without him.",
  ],
};

/* ---------- levels and cards ---------- */
const reset = (l: Level) => {
  level = l;
  floor = R.read(l.map);
  s = floor.start;
  past = [];
  did = [];
  now = null;
  way = [];
  route = [];
  thinking = null;
  looking = null;
  ago = 1;
  finger = null;
  doors.clear();
  hinted = false;
  overAt = -1;
  shake = bored = tipT = 0;
  side = 1;
  sides = s.zombies.map((z) => (z.at % floor.w > s.me % floor.w ? -1 : 1));
  mood.ring = false;
  handShown = "";
  bits.clear();
  $("tip").textContent = "";
  look();
  size();
};
/** The steps from before, without showing them again. */
const goOn = (half: NonNullable<Save["half"]>) => {
  for (const c of half.did) {
    const q = R.step(floor, s, +c as Move);
    if (!q || q.over) break;
    past.push(s);
    did.push(+c as Move);
    s = q;
  }
  hinted = half.hint;
  mood.ring = !!s.clock;
  look();
};
const go = (id: string, over = false) => {
  /* "again" and "one step back" stay on the same day, the menu asks for the day that is now */
  if (id === "today" && (mode === "menu" || !day)) day = dayNow();
  const l = id === "today" ? todayOf(day) : levels.find((q) => q.id === id)!;
  wake();
  reset(l);
  if (isToday()) {
    if (save.half?.day === day && !over) goOn(save.half);
    else keepHalf();
  }
  for (const el of ["menu", "card", "ad"]) show(el, false);
  show("hud", true);
  show("bar", true);
  const name = isToday() ? t("Floor of the day") : `${figures(label(id))} ${t(l.name)}`;
  $("name").textContent = name;
  between.played(name, isToday() ? undefined : id);
  hud();
  mode = "play";
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k)),
    says = isToday() && !Object.keys(save.done).length ? levels[0].tip : l.tip;
  if (!fresh.length) {
    if (says) tip(t(says), 6);
    return;
  }
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${t("Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${t(NEW[k][1], { n: R.RING })}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => icon(q, 64, NEW[fresh[i]][0]));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (says) tip(t(says), 6);
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const again = () => {
  if (mode === "play" || mode === "over" || mode === "pause") go(level.id, true);
};
/** How many floors there were before the sliding doors came. */
const OLD = 30;
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
  { word: "Floor" },
);
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && s.over === "out") over();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  for (const el of ["hud", "bar", "card", "ad"]) show(el, false);
  $("tip").textContent = "";
  mood.near = 0;
  mood.ring = false;
  show("menu", true);
  list.paint();
  const q = dayNow(),
    { day: last, row } = save.today;
  $("day").textContent =
    last === q
      ? row > 1
        ? t("Out of there. {n} days in a row", { n: row })
        : t("Out of there. A new one tomorrow")
      : save.half?.day === q
        ? t("Go on where you were")
        : last === q - 1 && row
          ? row > 1
            ? t("{n} days in a row so far", { n: row })
            : t("One day in a row so far")
          : t("A hard one, the same for everybody");
  if (last === q && save.today.stars)
    $("day").insertAdjacentHTML("afterbegin", `<span class="st">${starRow(save.today.stars)}</span>`);
  tellUpdated(save, $("chapters"));
  /* whoever had finished finds more */
  if (levels.every((l, i) => i < OLD === !!save.done[l.id]))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new floors are waiting!", { n: levels.length - OLD })}<br>`);
};
/** Did the one who bit come through a sliding door with his last steps? */
const slipped = () => {
  const was = past[past.length - 1],
    meal = s.over === "friend" ? s.friend : s.me,
    k = s.zombies.findIndex((z) => z.at === meal);
  if (!was || k < 0) return false;
  let i = was.zombies[k].at;
  for (let n = s.zombies[k].fast ? 2 : 1; n > 0 && i !== meal; n--) {
    const d = R.wants(floor, i, meal).find((d) => R.free(floor, s, i, d) || floor.slides.has(R.edge(floor, i, d)));
    if (d === undefined) return false;
    if (floor.slides.has(R.edge(floor, i, d))) return true;
    i = R.next(floor, i, d);
  }
  return false;
};
const over = () => {
  const c = $("card");
  mode = "over";
  mood.ring = false;
  $("tip").textContent = "";
  if (s.over === "out") {
    const n = starsFor(s.steps),
      next = isToday() ? undefined : levels[levels.indexOf(level) + 1],
      says = [
        t("{n} steps.", { n: s.steps }),
        s.steps <= level.par ? t("Nobody does it much faster.") : t("Three stars take {n} or fewer.", { n: level.par }),
      ];
    if (hinted) says.push(t("The hint cost a star."));
    if (isToday()) {
      const won = wonDay(save.today, day);
      if (won !== "late") save.today.stars = won === "first" ? n : Math.max(save.today.stars || 0, n);
      /* won after midnight the next one is there already */
      if (day === dayNow())
        says.push(
          save.today.row > 1
            ? t("{n} days in a row. Tomorrow there is another floor.", { n: save.today.row })
            : t("Tomorrow there is another floor."),
        );
      keepHalf();
    } else {
      save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
      markWon(save, level.id);
    }
    store();
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(next || isToday() ? "Out of there" : "You left the building")}</h2><p>${says.join(" ")}</p>${next ? `<button class="go" id="nx">${t("Next floor")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Floors")}</button></div>`;
    if (next) $("nx").onclick = () => go(next.id);
  } else {
    between.lost();
    const why = [
      slipped()
        ? t("The sliding door was open, and an open door is open for them too.")
        : s.over === "friend"
          ? t("He walks one step behind you. Keep them away from him too.")
          : ago > 1
            ? ""
            : t("That last step was one too many. Take it back and look where he will go."),
      ago > 1 ? t("{n} steps ago there was still a way out.", { n: ago }) : "",
    ];
    c.innerHTML = `<h2>${t(s.over === "friend" ? "They got Tim" : "Bitten")}</h2><p>${why.filter(Boolean).join(" ")}</p><button class="go" id="bk">${ago > 1 ? t("{n} steps back", { n: ago }) : t("One step back")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Floors")}</button></div>`;
    $("bk").onclick = () => {
      past.length -= ago - 1;
      did.length = past.length;
      back();
    };
  }
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  settle(c);
};
const pause = () => {
  if (mode !== "play" || s.over) return;
  finish();
  mode = "pause";
  route = [];
  const c = $("card");
  c.innerHTML = `<h2>${t("Paused")}</h2><p>${t("Nobody moves until you do. Really, take your time.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Floors")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`;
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

/* The fake ad: the key is right there, and the hand walks past it into the arms of a zombie. The same rules as in the game. */
const AD: Level = {
  id: "ad",
  name: "",
  par: 9,
  map: [
    "+-+-+-+-+-+",
    "|     A  E|",
    "+ +-+-+-+-+",
    "|  a|     |",
    "+ + + + + +",
    "|         |",
    "+ + + + + +",
    "|@       z|",
    "+-+-+-+-+-+",
  ],
};
/** Squares the hand of the ad taps, and what the ad shouts. */
const AD_WAY = [16, 17, 18, 19],
  AD_SAYS = ["Take the KEY!", "No! The key!!", "WHERE ARE YOU GOING?", "DON'T HUG HIM!"];
const startAd = () => {
  reset(AD);
  mode = "ad";
  adT = 0;
  adStep = -1;
  for (const el of ["menu", "hud", "bar", "card"]) show(el, false);
  show("ad", true);
  $("cap").textContent = t("99% never leave this office");
};
const adTick = (dt: number) => {
  adT += dt;
  const first = 1.6,
    each = 1.15,
    i = Math.floor((adT - first) / each),
    k = (((adT - first) % each) + each) % each,
    from: [number, number] = i > 0 ? spots(AD_WAY[Math.min(i, AD_WAY.length) - 1]) : [220, 330],
    to: [number, number] = i >= 0 && i < AD_WAY.length ? spots(AD_WAY[i]) : from,
    e = clamp(k / 0.7, 0, 1),
    go = e * e * (3 - 2 * e);
  finger =
    i < 0
      ? [220 + Math.sin(adT * 3) * 8, 330, 0]
      : [mix(from[0], to[0], go), mix(from[1], to[1], go), k > 0.72 ? 1 : 0];
  if (i >= 0 && i < AD_WAY.length) {
    $("cap").textContent = t(AD_SAYS[i]);
    if (k > 0.75 && adStep < i && !s.over) {
      adStep = i;
      const d = toward(AD_WAY[i]);
      act(d ?? 4);
    }
  }
  if (s.over) {
    $("cap").textContent = t("The key was RIGHT THERE");
    if ((overAt += dt) > 2.4) yourTurn();
  } else if (adT > 14) yourTurn();
};
const yourTurn = () => {
  overAt = -1;
  save.seen = true;
  store();
  show("ad", false);
  finger = null;
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Tap next to Rosa, or swipe. The zombies move only when you do, so think as long as you like.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Floors")}</button></div>`;
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input ---------- */
let down: { id: number; x: number; y: number; used: boolean } | null = null;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || s.over) return;
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false };
  route = [];
  if (finger) finger = null;
});
cv.addEventListener("pointermove", (e) => {
  if (!down || e.pointerId !== down.id || down.used || mode !== "play") return;
  const dx = e.clientX - down.x,
    dy = e.clientY - down.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
  down.used = true;
  act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3);
});
cv.addEventListener("pointerup", (e) => {
  if (!down || e.pointerId !== down.id) return;
  const tap = !down.used;
  down = null;
  if (!tap || mode !== "play" || s.over) return;
  const to = square(e);
  if (to < 0) return;
  if (to === s.me) {
    act(R.WAIT);
    return;
  }
  const d = toward(to);
  if (d !== undefined) {
    act(d);
    return;
  }
  finish();
  route = path(to);
  if (route.length) go1();
  else play("wall");
});
cv.addEventListener("pointercancel", () => {
  down = null;
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const d = ["arrowright", "arrowdown", "arrowleft", "arrowup"].indexOf(k),
    w = ["d", "s", "a", "w"].indexOf(k);
  if (mode === "play" && !s.over && (d >= 0 || w >= 0)) {
    e.preventDefault();
    route = [];
    act(Math.max(d, w) as Move);
  }
  if (mode === "play" && !s.over && k === " " && e.target === document.body) act(R.WAIT);
  if (mode === "play" && k === "e" && s.hand.includes("clock")) act(R.WIND);
  if (k === "z" || k === "backspace") back();
  if (k === "h") hint();
  if (k === "r") again();
  if (k === "p") pause();
  if (k === "escape") {
    if (mode === "play") pause();
    else if (mode !== "ad") menu();
  }
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", menu);
button("again", again);
button("hint", hint);
button("back", back);
button("wait", () => {
  if (mode === "play" && !s.over) {
    route = [];
    act(R.WAIT);
  }
});
button("hand", () => {
  if (mode !== "play" || s.over) return;
  route = [];
  if (s.hand.includes("clock")) act(R.WIND);
  else if (s.hand.includes("mop")) tip(t("Walk into a zombie or into planks to use the mop."));
  else if (s.hand.length) tip(t("Walk into the door with the same mark to use the key."));
});
button("skip", yourTurn);
button("today", () => go("today"));
button("watch", startAd);
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});

/* ---------- loop ---------- */
const tick = (dt: number) => {
  if (mode === "ad") adTick(dt);
  if (now && mode !== "pause" && mode !== "info") {
    now.t += dt;
    const due = now.then.filter(([t]) => t <= now!.t);
    now.then = now.then.filter(([t]) => t > now!.t);
    for (const [, f] of due) f();
    if (now.t >= now.long) finish();
  }
  if (mode === "play") {
    think();
    if (!now && route.length) go1();
    /* nobody moved on the first floor yet: show them how */
    if (level === levels[0] && !save.done[level.id] && !way.length && !s.over) {
      bored += dt;
      if (bored > 3 && !past.length) {
        const q = (bored - 3) % 2.2,
          to = [0, 1, 2, 3]
            .map((d) => [d, R.next(floor, s.me, d)])
            .find(([d, t]) => t >= 0 && R.free(floor, s, s.me, d))![1];
        finger = q < 1.7 ? [X(to), Y(to) + 4, q > 0.8 && q < 1.2 ? 1 : 0] : null;
      } else finger = null;
    }
    if (tipT > 0 && (tipT = Math.max(0, tipT - dt)) === 0) $("tip").textContent = "";
    if (s.over && !now) {
      if (overAt === 0 && s.over === "out") {
        play("out");
        bits.burst(X(s.me), Y(s.me) - 20, 44, [C.gold, C.red, "#5ad1ff", "#8fdf5a", "#fff"], 250, 330, 4, 1.3, 2);
      }
      if (overAt === 0 && s.over !== "out") {
        looking = R.lastWay(floor, past);
        ago = 1;
      }
      if (looking) {
        const t0 = performance.now();
        let n: ReturnType<typeof looking.run> = "more";
        while (n === "more" && performance.now() - t0 < 14) n = looking.run(150);
        if (n !== "more") {
          looking = null;
          ago = n ?? 1;
        }
      }
      /* the card waits a little for the answer, but not for long */
      if ((overAt += dt) > (s.over === "out" ? 1.1 : looking ? 2.5 : 0.9)) {
        looking = null;
        overAt = -1;
        over();
      }
    }
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(mode === "pause" ? 0 : dt);
};
const start = async () => {
  save = saved("zombies", save);
  if (!save.today || typeof save.today !== "object") save.today = { day: 0, stars: 0, row: 0 };
  await fonts();
  reset(levels[0]);
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "play" && !s.over) pause();
    else menu();
    return true;
  },
  zombies: {
    get state() {
      return s;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get way() {
      return way;
    },
    go,
    menu,
    act,
    back,
    hint,
    tick,
    levels,
    todayOf,
    get day() {
      return day;
    },
    /** For looking at what they say. */
    NEW: Object.keys(NEW),
    no,
    blocked: (m: Move) => !R.step(floor, s, m),
    over,
    pause,
    view: () => ({ S, OX, OY, w: floor.w }),
  },
});
start();
