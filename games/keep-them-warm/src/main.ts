// Keep them warm: drawing, tapping and menus. The rules are in rules.ts, the nights in levels.ts.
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
import { markWon, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { chapters, levels } from "./levels";
import { answers } from "./players";
import * as R from "./rules";
import type { Act, Effect, Item, Knock, Level, Neighbour, Spot, State } from "./rules";
import { mood, play, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause";
interface Save {
  done: Record<string, number>;
  known: string[];
  seen: boolean;
}
let save: Save = { done: {}, known: [], seen: false };
let level: Level = levels[0],
  s: State = R.start(level),
  past: State[] = [],
  /* what was done in each of these hours and what came of it; what comes after the last one is from a try that was taken back */
  went: { a: R.Act; log: Effect[] }[] = [],
  /** After the bulb has said that it is too late: where Undo goes, a place in `past`. */
  good = -1,
  mode: Mode = "menu",
  hinted = false,
  /** What the hint says to do next, and after that. */
  way: Act[] = [],
  /** The wind has turned, and this is what to do about it. Shown without asking, costs nothing. */
  nudge: Act | null = null,
  thinking: ReturnType<typeof R.search> | null = null,
  /** What is in the hand: a thing from the shelf, or the people of a room. */
  held: Item | number | null = null,
  /** Where the finger drags it. */
  drag: { x: number; y: number } | null = null,
  time = 0,
  tipT = 0,
  overAt = -1,
  shake = 0,
  bored = 0,
  adT = 0,
  adStep = 0;
const store = () => keep("warm", JSON.stringify(save));
const bits = makeBits();
const { AT, C, H, W, ROOF, mix } = A;
const label = (id: string) => (chapters.some((c) => c.levels.some((l) => l.id === id)) ? list.label(id) : "");
const starsFor = (warm: number) =>
  Math.max(1, (warm >= level.stars[1] ? 3 : warm >= level.stars[0] ? 2 : 1) - (hinted ? 1 : 0));
const PAPER: A.Paper[] = [
  { wall: "#8c7bb8", pattern: "#8473b1", low: "#6f5e9d", floor: "#c98d52" },
  { wall: "#6fa3a0", pattern: "#679a98", low: "#548583", floor: "#c08a5c" },
  { wall: "#b98a6a", pattern: "#b08162", low: "#97694c", floor: "#a8744a" },
  { wall: "#7f98c4", pattern: "#768fbc", low: "#5f77a6", floor: "#c98d52" },
  { wall: "#a87f9c", pattern: "#9f7593", low: "#875e7c", floor: "#b67f50" },
  { wall: "#7f9f78", pattern: "#77966f", low: "#61805a", floor: "#b5814f" },
];
/** The chapters in which somebody knocks: below, and upstairs. */
const LATER: [A.Paper, A.Paper][] = [
  [
    { wall: "#c08b8f", pattern: "#b78286", low: "#9c686d", floor: "#c08a5c" },
    { wall: "#7f98c4", pattern: "#768fbc", low: "#5f77a6", floor: "#c98d52" },
  ],
  [
    { wall: "#5f97a8", pattern: "#578ea0", low: "#437585", floor: "#c98d52" },
    { wall: "#bb9a63", pattern: "#b2915a", low: "#977846", floor: "#a8744a" },
  ],
  [
    { wall: "#9a7fb5", pattern: "#9177ad", low: "#775d94", floor: "#c08a5c" },
    { wall: "#74a58c", pattern: "#6b9c83", low: "#558069", floor: "#b5814f" },
  ],
];
const chapter = () =>
  Math.max(
    0,
    chapters.findIndex((c) => c.levels.includes(level)),
  );

/* ---------- where the house is on the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let dpr = 1,
  S = 1,
  OX = 0,
  OY = 0;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    ad = mode === "ad",
    /* a phone that lies on its side: the house at the left, everything else in a column at the right */
    side = !ad && matchMedia("(orientation: landscape) and (max-height: 500px)").matches,
    top = px("--sat") + (ad ? 150 : side ? 4 : level.knocks ? 134 : 112),
    room = innerHeight - top - px("--sab") - (ad ? 60 : side ? 4 : 146),
    wide = innerWidth - (side ? clamp(innerWidth * 0.42, 268, 330) + 10 : 0),
    n = level.rooms.length,
    tall = ROOF + 28 + H * n + 16;
  S = Math.min(wide / W, room / tall, 1.7);
  OX = (wide - W * S) / 2;
  OY = top + Math.max(0, (room - tall * S) * 0.62) + (ROOF + 28) * S;
};
/** The top of a room. */
const Y = (n: number) => n * H;
const place = (n: number, at: Spot): [number, number] => {
  const y = Y(n),
    p = level.rooms[n];
  if (at === "left" || at === "right") return [AT[at], y + (p[at] === "w" ? 53 : 83)];
  if (at === "roof") return [AT.roof + 4, A.roofAt(y) + 6];
  if (at === "stove") return [AT.stove, y + H - 34];
  if (at === "hatch") return [AT.hatch, y + 8];
  if (at === "axe") return [AT.axe, y + 66];
  return [AT.people, y + H - 32];
};
const inHouse = (x: number, y: number): [number, number] => [(x - OX) / S, (y - OY) / S];

/* ---------- one hour, shown over a moment ---------- */
interface Show {
  t: number;
  long: number;
  /** Before, and after the doing but before the weather. */
  was: State;
  mid: State;
  a: Act;
  log: Effect[];
  /** People on their way to the other room. */
  walk: { who: string; from: number; wrapped: boolean } | null;
  then: [number, () => void][];
}
let now: Show | null = null,
  /** What the coming hour does if nothing is done. */
  next: { log: Effect[]; to: State } | null = null;
const SOFT = 0.42,
  finish = () => {
    if (!now) return;
    const n = now;
    now = null;
    for (const [, f] of n.then) f();
  };
const look = () => {
  next = s.done ? null : { log: R.ahead(level, s), to: R.step(level, s, { do: "wait" })! };
  mood.fire = s.rooms.some((r) => r.lit);
  const k = level.sky[s.hour] ?? ".";
  mood.wind = "LR".includes(k) ? 1 : "lr".includes(k) ? 0.6 : 0.1;
  mood.cold = clamp(1 - (R.coldest(s) - 1) / 6, 0, 1);
};
const act = (a: Act): boolean => {
  finish();
  if (s.done) return false;
  const log: Effect[] = [],
    q = R.step(level, s, a, log);
  if (!q) {
    play("no");
    return false;
  }
  if (way.length) way = JSON.stringify(way[0]) === JSON.stringify(a) ? way.slice(1) : [];
  held = null;
  drag = null;
  went[past.length] = { a, log };
  past.push(s);
  const mid = R.doing(level, s, a),
    lead = a.do === "wait" ? 0 : a.do === "move" ? 0.45 : 0.2,
    n: Show = {
      t: 0,
      long: lead + 1.15,
      was: s,
      mid,
      a,
      log,
      walk: a.do === "move" ? { who: s.rooms[a.room].who, from: a.room, wrapped: s.rooms[a.room].wrapped } : null,
      then: [],
    };
  bored = 0;
  if (a.do === "put") {
    const [x, y] = place(a.room, a.at);
    play(
      a.item === "blanket"
        ? "soft"
        : a.item === "tea"
          ? "tea"
          : a.at === "axe"
            ? "chop"
            : a.at === "stove"
              ? log.some((e) => e.what === "lit")
                ? "lit"
                : "wood"
              : a.item === "pot"
                ? "pot"
                : a.item === "plank"
                  ? "plank"
                  : "wood",
    );
    if (a.item === "tea") bits.burst(AT.stove, y - 30, 14, ["#fff", "#d8f0ff"], 60, -80, 6, 1);
    else if (a.at === "axe") bits.burst(x, y + 10, 16, [C.wood, C.woodL, C.woodD], 150, 420, 4, 0.7, 2);
    else if (a.at !== "stove") bits.burst(x, y, 9, ["#fff", C.woodL], 90, 200, 2.6, 0.45);
  } else if (a.do === "take") play("take");
  else if (a.do === "shut") play("shut");
  else if (a.do === "move") play("walk");
  n.then.push([lead + 0.1, () => play("hour")]);
  for (const e of log) {
    if (e.what !== "came" && e.what !== "went") continue;
    n.long = Math.max(n.long, lead + 1.7);
    n.then.push([lead * 0.5, () => play(e.what === "came" ? "came" : "knock")]);
  }
  if (mood.wind > 0.5) n.then.push([lead + 0.15, () => play("gust")]);
  for (const e of log) {
    if (!["blown", "torn", "burst", "full", "burnt"].includes(e.what)) continue;
    n.then.push([
      lead + SOFT,
      () => {
        const [x, y] = place(e.room, e.at!);
        if (e.what === "blown" || e.what === "burnt") {
          if (e.what === "blown") play("blown");
          bits.burst(x, y, e.what === "blown" ? 14 : 6, ["#8c88a8", "#c9c6dd"], 70, -90, 5, 0.9);
        } else if (e.what === "full") play("pot");
        else {
          play(e.what);
          shake = 9;
          bits.burst(x, y, 16, ["#fff", "#cfe8ff"], 170, 240, 3.5, 0.6);
        }
      },
    ]);
  }
  s = q;
  if (s.done) overAt = 0;
  if (s.done)
    n.then.push([
      n.long - 0.05,
      () => {
        if (s.frozen >= 0) play("frozen");
      },
    ]);
  now = n;
  look();
  hud();
  const told = log.find((e) => e.what === "blown" || e.what === "torn" || e.what === "burst");
  const guest = log.filter((e) => e.knock);
  met = [...met.filter((e) => e.knock!.hour < s.hour - 1), ...guest];
  nudge = level.turns && past.length ? R.turned(level, s) : null;
  if (nudge && mode === "play")
    tip(
      t(
        nudge.do === "take"
          ? "The wind has turned. Tap the plank to take it down!"
          : "Now put the plank up where the wind comes in.",
      ),
      60,
    );
  else if (guest.length && !s.done && mode === "play") tip(guest.map(greet).join(" "), 5);
  else if (told && !s.done && mode === "play")
    tip(
      t(
        told.what === "blown"
          ? "The wind blew the fire out."
          : told.what === "burst"
            ? "The storm pushed the door open."
            : told.at === "roof"
              ? "So much snow! The blanket came down."
              : "The storm tore the blanket down.",
      ),
      4,
    );
  return true;
};
/** An hour back, or to the hour from which the night can still be won. */
const back = (to = good < 0 ? past.length - 1 : good) => {
  if (!past[to] || (mode !== "play" && mode !== "over")) return;
  now = null;
  way = [];
  thinking = null;
  held = null;
  s = past[to];
  past.length = to;
  nudge = level.turns && past.length ? R.turned(level, s) : null;
  /* the picture of the hour before must not come back */
  overAt = -1;
  bits.clear();
  mode = "play";
  show("card", false);
  play("back");
  look();
  hud();
};

/* ---------- whoever knocks ---------- */
const NEIGHBOUR: Record<Neighbour, string> = {
  miller: "The miller",
  smith: "The smith",
  baker: "The baker",
  postman: "The postman",
  aunt: "Aunt Olga",
  twins: "The twins",
};
/** The same people in the middle of a sentence. */
const GUEST: Record<Neighbour, string> = {
  miller: "the miller",
  smith: "the smith",
  baker: "the baker",
  postman: "the postman",
  aunt: "Aunt Olga",
  twins: "the twins",
};
const BRINGS: Record<Item, string> = {
  plank: "a plank",
  log: "a log",
  chair: "a chair",
  table: "a table",
  blanket: "a blanket",
  pot: "a pot",
  tea: "soup, frozen in the pot",
  match: "a match",
};
const oClock = (i: number) => ((5 + 12 - level.sky.length + i) % 12) + 1,
  many = (k: Knock) => k.who === "twins",
  /** Which door, if there are two. */
  door = (k: Knock) => {
    const low = level.rooms[level.rooms.length - 1];
    return t(low.left !== "d" || low.right !== "d" ? "the door" : k.at === "left" ? "the left door" : "the right door");
  },
  greet = (e: Effect) => {
    const k = e.knock!,
      says = { who: t(NEIGHBOUR[k.who]), what: t(BRINGS[k.brings]), door: door(k) };
    return e.what === "came"
      ? t("{who} brought {what}. Now {door} stands open.", says)
      : t(many(k) ? "Nobody opens {door}. {who} go home again." : "Nobody opens {door}. {who} goes home again.", says);
  };
/** Who has knocked so far, and whether they came in. */
let met: Effect[] = [];
/** After a loss: the knock with the wrong answer, if that is why nobody could get through the night any more. */
const blame = () => {
  for (const e of met) {
    const k = e.knock!,
      came = e.what === "came";
    if (k.hour >= s.hour || answers(level, k, came) > 0 || answers(level, k, !came) <= 0) continue;
    return t(
      came
        ? "{who} came in at {n} o'clock with {what}, and so did the cold. It wasn't worth it."
        : "{who} knocked at {n} o'clock with {what}, and nobody opened.",
      { who: t(NEIGHBOUR[k.who]), n: oClock(k.hour), what: t(BRINGS[k.brings]) },
    );
  }
  return "";
};
/** Who still comes to a door, the next one first. */
const expected = (at: "left" | "right", hour: number) =>
  (level.knocks ?? []).filter((k) => k.at === at && k.hour >= hour).sort((a, b) => a.hour - b.hour)[0];
const visitors = (v: State, hour: number, lead: number) => {
  const n = level.rooms.length - 1,
    y = Y(n);
  for (const at of ["left", "right"] as const) {
    const k = expected(at, hour);
    if (!k) continue;
    const side = at === "left" ? -1 : 1,
      x = AT[at],
      here = k.hour === hour,
      came = now?.log.find((e) => e.knock === k)?.what;
    if (here && now && now.t > lead * 0.5) {
      const since = now.t - lead * 0.5;
      if (came === "came") {
        /* a step inside, and the thing goes to the shelf */
        const q = clamp(since / 0.4, 0, 1),
          go = clamp((since - 0.75) / 0.6, 0, 1);
        A.neighbour(g, k.who, x - side * 13 * q, y + H - 8, time, go ? undefined : k.brings, 1.18);
        if (go > 0 && go < 1)
          A.thing(g, k.brings, mix(x - side * 13, W / 2, go), mix(y + H - 30, y + H + 60, go * go), 1);
      } else A.says(g, x, y + 22, side, t("Another time!"));
      continue;
    }
    if (here && v.rooms[n].open[at] && !v.rooms[n].on[at]) A.neighbour(g, k.who, x, y + H - 9, time, k.brings, 0.98);
    if (here && !now) A.says(g, x, y + 22 - Math.abs(Math.sin(time * 5)) * 2, side, t("Knock!"));
    else A.note(g, x, y, figures(oClock(k.hour)), k.brings, 0, time);
  }
};

/* ---------- drawing ---------- */
const flakes = Array.from({ length: 70 }, (_, i) => ({
  x: A.spot(i, 1),
  y: A.spot(i, 2),
  v: 0.6 + A.spot(i, 3) * 0.8,
}));
const blend = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`;
let gone = 0;
const outside = (dt: number, kind: string) => {
  const w = innerWidth,
    h = innerHeight,
    aim = s.done && s.frozen < 0 ? 1 : (s.hour / level.sky.length) * 0.42;
  gone += (aim - gone) * Math.min(1, dt * 2.5);
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, blend([22, 30, 78], [92, 120, 200], gone));
  q.addColorStop(0.62, blend([52, 66, 128], [255, 190, 150], gone));
  q.addColorStop(1, blend([88, 104, 168], [255, 226, 180], gone));
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = `rgba(255,255,255,${0.7 * (1 - gone)})`;
  for (let i = 0; i < 40; i++) g.fillRect(A.spot(i, 5) * w, A.spot(i, 6) * h * 0.5, 2, 2);
  if (gone > 0.6) {
    g.fillStyle = `rgba(255,236,170,${gone})`;
    g.beginPath();
    g.arc(w * 0.82, mix(h * 0.7, OY - 40 * S, clamp((gone - 0.6) * 2.5, 0, 1)), 30, 0, 7);
    g.fill();
  }
  /* hills and the ground */
  const floor = OY + H * level.rooms.length * S;
  g.fillStyle = blend([70, 86, 150], [244, 200, 190], gone);
  g.beginPath();
  g.moveTo(0, floor);
  for (let x = 0; x <= w + 20; x += 20)
    g.lineTo(x, floor - 34 - Math.sin(x * 0.011 + 1) * 22 - Math.sin(x * 0.031) * 8);
  g.lineTo(w, floor);
  g.fill();
  g.fillStyle = blend([168, 186, 232], [255, 244, 236], gone);
  g.fillRect(0, floor - 2, w, h - floor + 2);
  g.fillStyle = blend([140, 158, 212], [240, 220, 222], gone);
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.ellipse(A.spot(i, 11) * w, floor + 26 + A.spot(i, 12) * (h - floor - 20), 34 + A.spot(i, 13) * 40, 4, 0, 0, 7);
    g.fill();
  }
  const push = kind === "L" ? 1 : kind === "l" ? 0.5 : kind === "R" ? -1 : kind === "r" ? -0.5 : 0,
    many = kind === "s" ? 70 : push ? 46 : kind === "f" ? 0 : 16;
  drift += dt * push * (still ? 0.2 : 1);
  fall += dt * (kind === "s" ? 0.16 : 0.07);
  g.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < many; i++) {
    const f = flakes[i],
      x = (((f.x + drift * f.v * 1.1 + Math.sin(time + i) * 0.01) % 1) + 1) % 1,
      y = (f.y + fall * f.v) % 1,
      r = kind === "s" ? 3 : 2.2;
    if (Math.abs(push) > 0.4) {
      g.globalAlpha = 0.5 * Math.min(1, Math.abs(push) + 0.3);
      g.fillRect(x * w, y * h, 26 * Math.abs(push) + 6, 2.2);
      g.globalAlpha = 1;
    } else {
      g.beginPath();
      g.arc(x * w, y * h, r, 0, 7);
      g.fill();
    }
  }
};
let drift = 0,
  fall = 0;
/** Wind or snow that comes in through a hole. */
const inside = (n: number, e: Effect, power: number, pot: boolean) => {
  const y = Y(n);
  g.save();
  g.lineCap = "round";
  if (e.at === "roof") {
    const from = A.roofAt(y),
      to = y + H - (pot ? 26 : 9),
      many = e.by === -3 ? 13 : 4;
    g.fillStyle = "#fff";
    for (let i = 0; i < many; i++) {
      const k = (time * (0.5 + A.spot(i, 21) * 0.3) + A.spot(i, 22)) % 1;
      g.globalAlpha = power * Math.min(1, (1 - k) * 4);
      g.beginPath();
      g.arc(AT.roof + 4 + (A.spot(i, 23) - 0.5) * 26 + Math.sin(k * 9 + i) * 3, mix(from, to, k), 2.4, 0, 7);
      g.fill();
    }
  } else {
    const d = e.at === "left" ? 1 : -1,
      [x, cy] = place(n, e.at!),
      hard = -e.by!,
      long = [0, 24, 58, 92][hard];
    g.strokeStyle = "#dff3ff";
    g.lineWidth = hard > 1 ? 3 : 2.2;
    for (let i = 0; i < hard * 2 + 1; i++) {
      const k = (time * (0.6 + hard * 0.35) + A.spot(i, 31)) % 1,
        yy = cy + (i / (hard * 2) - 0.5) * 40,
        a = x + d * k * long,
        b = a + d * (8 + hard * 6);
      g.globalAlpha = power * 0.85 * Math.sin(k * Math.PI);
      g.beginPath();
      g.moveTo(a, yy + Math.sin(k * 5 + i) * 3);
      g.quadraticCurveTo((a + b) / 2, yy - 5 + Math.sin(k * 5 + i) * 3, b, yy + Math.sin(k * 5 + i) * 3);
      g.stroke();
    }
  }
  g.restore();
};
const feels = (r: R.Room): A.Feel => {
  const over = r.warm - R.line(r);
  return over <= 0 ? "frozen" : over <= 2 ? "cold" : over <= 5 ? "fine" : "warm";
};
const DEG = (n: number) => figures(`${n < 0 ? "−" : ""}${Math.abs(n)}°`),
  BY = (n: number) => figures(`${n < 0 ? "−" : "+"}${Math.abs(n)}`),
  /** How long the stove still has something to burn. */
  LEFT = (n: number) => t("{n} h", { n });
/** The board with the degrees: now, and in an hour. */
const board = (n: number, warm: number, then: number | null, line: number) => {
  const y = Y(n) + (n === 0 ? -20 : 9),
    x = n === 0 ? 146 : 168,
    w = then === null ? 52 : 98;
  g.fillStyle = C.ink;
  g.beginPath();
  g.roundRect(x - w / 2 - 2.5, y - 2.5, w + 5, 31, 10);
  g.fill();
  const cold = clamp((warm - line) / 7, 0, 1);
  g.fillStyle = cold < 0.3 ? "#2f6fd0" : cold < 0.75 ? "#5b4a92" : "#c4602c";
  g.beginPath();
  g.roundRect(x - w / 2, y, w, 26, 8);
  g.fill();
  if (then === null) {
    A.words(g, DEG(warm), x + 1, y + 20, 21, "#fff", 0);
    return;
  }
  A.words(g, DEG(warm), x - 26, y + 20, 21, "#fff", 0);
  A.line(g, [x - 5, y + 13, x + 7, y + 13], "#fff", 2.4);
  A.line(g, [x + 3, y + 9, x + 7, y + 13, x + 3, y + 17], "#fff", 2.4);
  A.words(g, DEG(then), x + 29, y + 20, 21, then <= line ? "#ffb3a8" : then > warm ? "#ffe07a" : "#cfe6ff", 0);
};
let catAt: number = AT.cat;
const draw = (dt: number) => {
  time += dt;
  shake = Math.max(0, shake - dt * 30);
  const lead = now ? now.long - 1.15 : 0,
    t = now?.t ?? 0,
    /* the weather that is shown is the one of the hour that is being decided */
    hour = now ? now.was.hour : Math.min(s.hour, level.sky.length - 1),
    kind = s.done && !now && s.frozen < 0 ? "." : (level.sky[hour] ?? "."),
    v = now ? (t < 0.06 ? now.was : t < lead + SOFT ? now.mid : s) : s,
    log = now ? now.log : (next?.log ?? []),
    k = now ? clamp((t - lead - 0.35) / 0.5, 0, 1) : 1;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  outside(dt, kind);
  const jx = still ? 0 : (Math.random() - 0.5) * shake,
    jy = still ? 0 : (Math.random() - 0.5) * shake;
  g.setTransform(S * dpr, 0, 0, S * dpr, (OX + jx) * dpr, (OY + jy) * dpr);
  const rooms = level.rooms,
    n = rooms.length,
    late = LATER[chapter() - PAPER.length],
    paper = late?.[0] ?? PAPER[chapter() % PAPER.length],
    paper2 = late?.[1] ?? PAPER[(chapter() + 3) % PAPER.length];
  A.chimney(g, 0);
  for (let i = 0; i < n; i++) A.room(g, Y(i), i === n - 1 ? paper : paper2, i === 0, chapter(), rooms[i].axe);
  A.roof(g, 0, !!rooms[0].roof);
  A.shell(g, 0, n);
  const warmth = (i: number) => (now ? mix(now.was.rooms[i].warm, s.rooms[i].warm, k) : s.rooms[i].warm);
  for (let i = 0; i < n; i++) {
    const p = rooms[i],
      r = v.rooms[i],
      y = Y(i);
    for (const at of ["left", "right"] as const) {
      const side = at === "left" ? -1 : 1;
      if (p[at] === "w") A.windowHole(g, AT[at], y, r.on[at]);
      else if (p[at] && p[at] !== ".") {
        const comes = now && t > lead * 0.5 && log.some((e) => e.what === "came" && e.room === i && e.at === at);
        A.doorHole(g, AT[at], y, r.open[at] || !!comes, side, r.on[at], time);
      }
    }
    if (i === 1) A.hatch(g, y, r.on.hatch);
    if (p.axe) A.axe(g, y, now?.a.do === "put" && now.a.at === "axe" && t < 0.4 ? Math.sin(t * 24) * 0.8 : 0);
    if (p.stove) {
      A.stove(g, y, r.lit, r.fuel, time, i === 0 ? A.roofAt(y) - 26 : y - 2);
      if (r.lit) {
        const q = g.createRadialGradient(AT.stove, y + H - 34, 8, AT.stove, y + H - 34, 130);
        q.addColorStop(0, `rgba(255,170,60,${0.42 + Math.sin(time * 9) * 0.04})`);
        q.addColorStop(1, "rgba(255,150,60,0)");
        g.save();
        A.inner(g, y, i === 0);
        g.clip();
        g.fillStyle = q;
        g.fillRect(A.A, y - ROOF, A.B - A.A, H + ROOF);
        g.restore();
      }
    }
    if (p.roof && r.on.roof && r.on.roof !== "pot") A.roofCover(g, y, r.on.roof);
    /* the cold creeps in from the corners */
    const frost = clamp((3.5 - warmth(i)) / 4, 0, 1);
    if (frost > 0) {
      g.save();
      A.inner(g, y, i === 0);
      g.clip();
      for (const [cx, cy] of [
        [A.A, y],
        [A.B, y],
        [A.A, y + H],
        [A.B, y + H],
      ]) {
        const q = g.createRadialGradient(cx, cy, 5, cx, cy, 105);
        q.addColorStop(0, `rgba(205,238,255,${0.85 * frost})`);
        q.addColorStop(1, "rgba(205,238,255,0)");
        g.fillStyle = q;
        g.fillRect(A.A, y - ROOF, A.B - A.A, H + ROOF);
      }
      g.restore();
    }
  }
  /* whoever is home. The cat makes room for the pot and goes to the other side */
  const away = rooms.some((p, i) => p.stove && v.rooms[i].on.roof === "pot");
  catAt = mix(catAt, away ? 76 : AT.cat, Math.min(1, dt * 9));
  for (let i = 0; i < n; i++) {
    const r = v.rooms[i];
    if (now?.walk && t < lead) continue;
    if (!r.who) continue;
    const feel =
      s.done && s.frozen < 0 && !now
        ? "warm"
        : now && k < 1 && s.done
          ? feels(now.was.rooms[i])
          : feels({ ...r, warm: Math.round(warmth(i)) });
    A.family(g, Y(i), r.who, feel, r.wrapped, time);
    if (r.who.includes("k") && level.rooms[i].stove)
      A.cat(g, catAt, Y(i) + H - 9, feel === "warm" || feel === "fine", time);
  }
  if (now?.walk && t < lead) {
    /* down or up the ladder, one little crowd */
    const w = now.walk,
      q = clamp(t / lead, 0, 1),
      x = q < 0.3 ? mix(AT.people, AT.hatch, q / 0.3) : q > 0.7 ? mix(AT.hatch, AT.people, (q - 0.7) / 0.3) : AT.hatch,
      y = mix(Y(w.from), Y(1 - w.from), clamp((q - 0.3) / 0.4, 0, 1)),
      there = now.was.rooms[1 - w.from];
    A.family(g, y, w.who, "fine", w.wrapped, time, x, 0.9);
    if (there.who) A.family(g, Y(1 - w.from), there.who, feels(there), there.wrapped, time);
  }
  /* in front of them all, or nobody would see it */
  for (let i = 0; i < n; i++) if (v.rooms[i].on.roof === "pot") A.pot(g, Y(i));
  if (level.knocks) visitors(v, hour, lead);
  /* what comes in, and what it costs */
  const strong = now ? clamp(1.6 - Math.abs(t - lead - 0.4) * 1.6, 0.25, 1) : 1;
  if (!s.done || now)
    for (const e of log)
      if (e.what === "hole" && (e.at === "roof" || v.rooms[e.room].open[e.at as "left"]))
        inside(e.room, e, strong, v.rooms[e.room].on.roof === "pot");
  for (let i = 0; i < n; i++) {
    const r = s.rooms[i],
      line = R.line(r),
      hot = hover?.rooms[i].warm;
    /* how cold an empty room gets is nobody's problem */
    g.globalAlpha = (now ? now.mid : s).rooms[i].who ? 1 : 0.6;
    if (now || !r.who) board(i, Math.round(warmth(i)), null, line);
    else if (s.done || mode === "ad") board(i, s.rooms[i].warm, null, line);
    else board(i, r.warm, hot ?? next!.to.rooms[i].warm, line);
    g.globalAlpha = 1;
  }
  if ((mode === "play" || mode === "info" || mode === "ad" || mode === "pause") && (!s.done || now)) {
    const up = now ? clamp((t - lead - 0.1) / 0.8, 0, 1) : 0;
    for (const e of log) {
      if (!e.by || e.what === "night" || e.what === "tea") continue;
      const [x, y] = place(e.room, e.at!),
        [bx, by] =
          e.at === "stove"
            ? [x + 1, y - 27]
            : e.at === "roof"
              ? [x + 22, y - 2]
              : e.at === "hatch"
                ? [x - 1, y + 27]
                : [x, y + (level.rooms[e.room][e.at as "left"] === "w" ? 42 : -36)];
      g.globalAlpha = now ? clamp((1 - up) * 3, 0, 1) : 1;
      const q = now ? up * up : 0,
        ty = Y(e.room) + (e.room === 0 ? 0 : 25);
      A.words(
        g,
        e.at === "hatch" ? `↑ ${figures(1)}` : BY(e.by),
        mix(bx, 146, q),
        mix(by, ty, q),
        19,
        e.by > 0 ? "#ffd84a" : "#ffb3a8",
        5,
      );
      g.globalAlpha = 1;
    }
    if (!now)
      for (let i = 0; i < n; i++)
        if (s.rooms[i].fuel) A.words(g, LEFT(s.rooms[i].fuel), AT.stove, Y(i) + H - 13, 14, "#fff", 4);
  }
  if (mode === "play" && !s.done && !now) glow();
  if (mode === "play" && !now && held === null && !s.done) {
    if (way.length) hintWay(way[0]);
    else if (nudge) hintWay(nudge);
  }
  bits.draw(g, dt);
  if (drag && typeof held === "string") {
    const [x, y] = inHouse(drag.x, drag.y);
    A.thing(g, held, x, y - 22, 1.15);
  } else if (drag && typeof held === "number")
    A.family(
      g,
      inHouse(drag.x, drag.y)[1] - H + 20,
      s.rooms[held].who,
      "fine",
      false,
      time,
      inHouse(drag.x, drag.y)[0],
    );
  if (finger) A.hand(g, finger[0], finger[1], finger[2]);
};
/** Where the thing in the hand can go. */
const targets = (): [number, Spot][] => {
  const all: [number, Spot][] = [];
  if (held === null) return all;
  if (typeof held === "number")
    return R.choices(level, s).some((a) => a.do === "move" && a.room === held) ? [[1 - held, "people"]] : all;
  for (let n = 0; n < s.rooms.length; n++)
    for (const at of ["left", "right", "roof", "stove", "hatch", "axe", "people"] as Spot[])
      if (R.fits(level, s, held, n, at)) all.push([n, at]);
  return all;
};
const glow = () => {
  const p = 0.5 + Math.sin(time * 5) * 0.5;
  for (const [n, at] of targets()) {
    const [x, y] = place(n, at),
      r = (at === "people" ? 38 : at === "left" || at === "right" ? 31 : 25) + p * 3;
    g.strokeStyle = C.ink;
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(x, y, r, r, 0, 0, 7);
    g.stroke();
    g.strokeStyle = C.gold;
    g.lineWidth = 3.6;
    g.stroke();
    g.fillStyle = `rgba(255,201,40,${0.12 + p * 0.14})`;
    g.fill();
  }
};
let finger: [number, number, number] | null = null,
  /** How the hour would end if the thing were dropped here. */
  hover: State | null = null;

/* ---------- the hint: the next thing to do, as long as he follows it ---------- */
const shelfAt = (i: Item): [number, number] => {
  const b = document.querySelector(`#shelf [data-item="${i}"]`)?.getBoundingClientRect();
  return b ? inHouse(b.x + b.width / 2, b.y + b.height / 2) : [W / 2, H * level.rooms.length + 60];
};
const hintWay = (a: Act) => {
  if (a.do === "wait") return;
  const to = a.do === "move" ? place(1 - a.room, "people") : place(a.room, a.at),
    from = a.do === "put" ? shelfAt(a.item) : a.do === "move" ? place(a.room, "people") : to,
    k = (time * 0.6) % 1,
    e = clamp(k / 0.7, 0, 1),
    q = e * e * (3 - 2 * e),
    x = mix(from[0], to[0], q),
    y = mix(from[1], to[1], q);
  if (a.do === "put") A.thing(g, a.item, x, y - 8, 0.95);
  A.hand(g, x, y, from === to ? (Math.sin(time * 6) + 1) / 2 : k > 0.72 ? 1 : 0);
};
const hint = () => {
  if (mode !== "play" || s.done || thinking) return;
  finish();
  choose(null);
  thinking = R.search(level, s);
  tip(t("Thinking…"), 20);
};
const think = () => {
  if (!thinking) return;
  const t0 = performance.now();
  let w: Act[] | null | "more" = "more";
  while (w === "more" && performance.now() - t0 < 14) w = thinking.run(20);
  if (w === "more") return;
  thinking = null;
  if (w) {
    way = w;
    if (!hinted) tip(t("Do what the hand shows. A hint costs one star."), 4);
    else tip("", 0);
    hinted = true;
    hud();
    return;
  }
  /* too late: that much is free */
  good = R.lastGood(level, past);
  tip(
    t("Nobody gets through the night from here. At {n} o'clock they still could: Undo goes back there.", {
      n: oClock((past[good] ?? s).hour),
    }),
    6,
  );
  $("back").classList.add("now");
};

/* ---------- words and buttons ---------- */
const tip = (what: string, sec = 3) => {
  $("tip").textContent = what;
  tipT = sec;
};
const NAME: Record<Item, string> = {
  plank: "Plank",
  log: "Log",
  chair: "Chair",
  table: "Table",
  blanket: "Blanket",
  pot: "Pot",
  tea: "Pot full of snow",
  match: "Matches",
};
/** Said when a thing is picked up. */
const USE: Record<Item, string> = {
  plank: "Plank: closes any hole, or burns for 2 hours.",
  log: "Log: burns for 3 hours, or keeps a door shut.",
  chair: "Chair: burns for 1 hour, or keeps a door shut.",
  table: "Table: closes a hole, or makes 2 planks at an axe.",
  blanket: "Blanket: closes a hole, or wraps them up.",
  pot: "Pot: catches one hour of snow under the roof.",
  tea: "Snow. On a burning stove it makes tea: 3° more.",
  match: "Match: lights what is still in the stove.",
};
const SKY: Record<string, string> = {
  ".": "A calm hour. The night takes 1°, and every open hole 1° more.",
  l: "Wind from the left: 2° through an open hole on that side, and it blows the fire out.",
  r: "Wind from the right: 2° through an open hole on that side, and it blows the fire out.",
  L: "Storm from the left: 3°. It tears blankets down and pushes doors open.",
  R: "Storm from the right: 3°. It tears blankets down and pushes doors open.",
  s: "Heavy snow: 3° through a hole in the roof, and a blanket up there comes down.",
  f: "Bitter frost: the night takes 2° instead of 1.",
};
const icon = (c: HTMLCanvasElement, n: number, f: (q: CanvasRenderingContext2D) => void) => {
  const k = Math.min(3, between.dots());
  c.width = c.height = n * k;
  const q = c.getContext("2d")!;
  q.scale(k, k);
  f(q);
};
let shelf = "";
const hud = () => {
  const stars = (n: number) => starRow(n).replace(/<svg[^>]*class=""[^]*?<\/svg>/g, "");
  $("now").innerHTML = `${stars(2)}${DEG(level.stars[0])}&ensp;${stars(3)}${DEG(level.stars[1])}`;
  ($("back") as HTMLButtonElement).disabled = !past.length;
  $("back").classList.remove("now");
  good = -1;
  $("wait").classList.toggle("now", way[0]?.do === "wait");
  document.querySelectorAll("#hours div").forEach((d, i) => {
    d.classList.toggle("past", i < s.hour);
    d.classList.toggle("now", i === s.hour);
  });
  const hi = way[0]?.do === "put" ? way[0].item : "",
    k = JSON.stringify([s.items, held, hi]);
  if (k === shelf) return;
  shelf = k;
  const have = R.ITEMS.filter((i) => s.items[i]);
  $("shelf").innerHTML = have.length
    ? have
        .map(
          (i) =>
            `<button data-item="${i}" class="${held === i ? "on" : ""} ${hi === i ? "now" : ""}" aria-label="${t("{what}, {n}", { what: t(NAME[i]), n: s.items[i]! })}"><canvas></canvas>${s.items[i]! > 1 ? `<b>${figures(s.items[i]!)}</b>` : ""}</button>`,
        )
        .join("")
    : `<p>${t(s.hour < (level.knocks?.[0].hour ?? 0) ? "Nothing at all. But the neighbours are coming." : "Nothing left. But you can take things down again.")}</p>`;
  $("shelf")
    .querySelectorAll("canvas")
    .forEach((c, i) => icon(c, 44, (q) => A.thing(q, have[i], 22, 23, 0.95)));
};
const hours = () => {
  const row = level.knocks ?? [];
  $("hours").innerHTML =
    [...level.sky].map((_, i) => `<div><canvas></canvas><b>${figures(oClock(i))}</b></div>`).join("") +
    `<div class="sun"><canvas></canvas><b>${figures(6)}</b></div>`;
  $("hours")
    .querySelectorAll("canvas")
    .forEach((c, i) => icon(c, 26, (q) => A.sky(q, level.sky[i] ?? "sun", 13, 13)));
  $("hours").classList.toggle("knocks", !!row.length);
  if (row.length)
    [...$("hours").children].forEach((d, i) => {
      const who = row.filter((k) => k.hour === i),
        c = document.createElement("canvas");
      c.className = "who";
      d.append(c);
      icon(c, 26, (q) => {
        if (!who.length) return;
        q.fillStyle = "#fff6df";
        q.beginPath();
        q.roundRect(0, 2, 26, 22, 5);
        q.fill();
        who.forEach((k, j) => A.thing(q, k.brings, who.length > 1 ? 7 + j * 12 : 13, 14, who.length > 1 ? 0.36 : 0.52));
      });
    });
};
$("hours").onclick = (e) => {
  const i = [...$("hours").children].indexOf((e.target as HTMLElement).closest("div")!);
  if (i < 0 || mode !== "play") return;
  const who = (level.knocks ?? []).filter((k) => k.hour === i);
  tip(
    [
      ...who.map((k) =>
        t(
          many(k)
            ? "{n} o'clock: {who} come to {door} with {what}."
            : "{n} o'clock: {who} comes to {door} with {what}.",
          { n: oClock(i), who: t(GUEST[k.who]), door: door(k), what: t(BRINGS[k.brings]) },
        ),
      ),
      level.sky[i] ? t(SKY[level.sky[i]]) : t("Morning. Everybody has to be above 0° until then."),
    ].join(" "),
    who.length ? 9 : 6,
  );
};
const choose = (h: Item | number | null) => {
  held = h;
  hover = null;
  if (typeof h === "string") {
    play("pick");
    tip(targets().length ? t(USE[h]) : t("{what}: nothing to do with it right now.", { what: t(NAME[h]) }), 5);
  } else if (typeof h === "number") {
    play("pick");
    tip(
      t(
        targets().length
          ? s.rooms[h].wrapped
            ? "Tap the other room to go there, or them again to take the blanket."
            : "Tap the other room to go there."
          : "The hatch is closed. They can't get through.",
      ),
      5,
    );
  }
  hud();
};
type Q = CanvasRenderingContext2D;
const NEW: Record<string, [(q: Q) => void, string]> = {
  night: [
    (q) => {
      A.sky(q, ".", 32, 24);
      A.words(q, DEG(-1), 32, 56, 20, "#cfe6ff", 0);
    },
    "The night takes 1° every hour. At 0° they have to leave. And everything you do takes an hour.",
  ],
  window: [
    (q) => {
      q.scale(0.95, 0.95);
      A.windowHole(q, 34, -18);
    },
    "A broken window: 1° more every hour. Tap the plank, then the window.",
  ],
  stove: [
    (q) => {
      q.translate(32, 60);
      q.scale(0.95, 0.95);
      A.stove(q, 9 - H, true, 3, 1, -80);
    },
    "The stove gives 3° an hour. A log burns for 3 hours, a plank for 2, a chair for 1. Lighting it takes a match.",
  ],
  wind: [
    (q) => A.sky(q, "l", 32, 32),
    "Wind takes 2° through an open window on its side, and blows the fire out. The row above shows the whole night.",
  ],
  take: [
    (q) => {
      q.scale(0.95, 0.95);
      A.windowHole(q, 34, -18, "plank");
    },
    "Tap what you put up to take it down again. That takes an hour too, and then you have the plank back.",
  ],
  roof: [
    (q) => {
      A.sky(q, "s", 32, 22);
      A.words(q, DEG(-3), 32, 56, 20, "#cfe6ff", 0);
    },
    "A hole in the roof: 1° an hour, but 3° when it snows. A plank closes it.",
  ],
  blanket: [
    (q) => A.thing(q, "blanket", 32, 31, 1.35),
    "A blanket closes a hole until a storm or snow brings it down. Or put it around them: then they can bear it down to −3°.",
  ],
  pot: [
    (q) => A.thing(q, "tea", 32, 34, 1.3),
    "Put the pot under the hole in the roof before it snows. Full of snow on a burning stove it makes tea: 3° at once.",
  ],
  storm: [
    (q) => A.sky(q, "R", 32, 32),
    "A storm: 3° through a hole on its side. It tears blankets down and pushes doors open.",
  ],
  door: [
    (q) => {
      q.scale(0.72, 0.72);
      A.doorHole(q, 44, -48, false, 1, "chair");
    },
    "A chair, a log or a plank against the door keeps it shut in a storm. If it is open, tap it to shut it.",
  ],
  hatch: [
    (q) => {
      q.scale(0.9, 0.9);
      A.hatch(q, 14);
      q.translate(0, 0);
    },
    "Warm air goes up: 1° an hour, as long as it is warmer below. A plank or a blanket closes the hatch.",
  ],
  two: [
    (q) => {
      q.translate(32, 60);
      A.family(q, 9 - H, "g", "fine", false, 1, 0, 1.05);
    },
    "Both rooms count. Tap Grandma, then the other room, and she goes there. A room with nobody in it may freeze.",
  ],
  axe: [
    (q) => {
      q.scale(1.2, 1.2);
      q.translate(27 - AT.axe, 27 - 66);
      A.axe(q, 0);
    },
    "A table closes a window or a door. Or take it to the axe, and it becomes two planks.",
  ],
  knock: [
    (q) => {
      q.translate(32, 60);
      A.neighbour(q, "miller", 0, 0, 1, "log", 0.95);
    },
    "The neighbours come when the slip over the door says so. If nothing stands in front of it, they come in, put down what they bring, and leave the door open.",
  ],
  frost: [
    (q) => A.sky(q, "f", 32, 32),
    "Bitter frost: that hour takes 2° instead of 1, however well you closed everything.",
  ],
};
/* the ladder and the board are far from the corner in the house */
const shifted: Record<string, number> = { stove: AT.stove * 0.95, hatch: AT.hatch * 0.9 - 32 };

/* ---------- nights and cards ---------- */
const reset = (l: Level) => {
  level = l;
  s = R.start(l);
  past = [];
  now = null;
  way = [];
  nudge = null;
  thinking = null;
  finger = null;
  held = null;
  drag = null;
  hover = null;
  hinted = false;
  overAt = -1;
  met = [];
  shake = bored = tipT = gone = 0;
  shelf = "";
  bits.clear();
  $("tip").textContent = "";
  look();
  hours();
  size();
};
const go = (id: string) => {
  const l = levels.find((q) => q.id === id)!;
  wake();
  mode = "play";
  reset(l);
  for (const el of ["menu", "card", "ad"]) show(el, false);
  for (const el of ["hud", "bar", "hours"]) show(el, true);
  const name = `${figures(label(id))} ${t(l.name)}`;
  $("name").textContent = name;
  between.played(name, id);
  hud();
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k));
  if (!fresh.length) {
    if (l.tip) tip(t(l.tip), 6);
    return;
  }
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${t("Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${t(NEW[k][1])}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) =>
    icon(q, 64, (b) => {
      b.translate(-(shifted[fresh[i]] ?? 0), 0);
      NEW[fresh[i]][0](b);
    }),
  );
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (l.tip) tip(t(l.tip), 6);
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const again = () => {
  if (mode === "play" || mode === "over" || mode === "pause") go(level.id);
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
  { word: "Night" },
);
/** The nights before anybody knocked. */
const OLD = 30;
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && R.won(s)) over();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  for (const el of ["hud", "bar", "hours", "card", "ad"]) show(el, false);
  $("tip").textContent = "";
  mood.wind = 0.2;
  mood.fire = false;
  show("menu", true);
  list.paint();
  /* who had seen the end of the winter should see that it goes on */
  if (levels.slice(0, OLD).every((l) => save.done[l.id]) && !levels.slice(OLD).some((l) => save.done[l.id]))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new nights are waiting!", { n: levels.length - OLD })}<br>`);
  tellUpdated(save, $("chapters"));
};
const over = () => {
  const c = $("card");
  mode = "over";
  $("tip").textContent = "";
  if (R.won(s)) {
    const warm = R.coldest(s),
      n = starsFor(warm),
      following = levels[levels.indexOf(level) + 1];
    save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
    markWon(save, level.id);
    store();
    const says = [
      t("{warm} at sunrise.", { warm: DEG(warm) }),
      warm >= level.stars[1]
        ? t("Warmer than that is hardly possible.")
        : t("Three stars take {n}.", { n: DEG(level.stars[1]) }),
    ];
    if (hinted) says.push(t("The hint cost a star."));
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(following ? "Good morning" : "The winter is over")}</h2><p>${says.join(" ")}</p>${following ? `<button class="go" id="nx">${t("Next night")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Nights")}</button></div>`;
    if (following) $("nx").onclick = () => go(following.id);
  } else {
    between.lost();
    const left = level.sky.length - s.hour,
      why = blame(),
      /* the mistake is often hours older than the loss */
      to = R.lastGood(level, past),
      then = { n: oClock((past[to] ?? s).hour) },
      near = to === past.length - 1,
      storm = R.stormTook(level, past, went.slice(0, past.length), to, s),
      gone = t(
        left > 1
          ? "They went over to the neighbours, {n} hours before sunrise."
          : left
            ? "They went over to the neighbours, {n} hour before sunrise."
            : "They went over to the neighbours, just before sunrise.",
        { n: left },
      );
    /* an answer at the door says more than the weather */
    const blew =
      why || !storm
        ? ""
        : `${t(
            storm.how === "torn"
              ? "The storm tore the blanket down."
              : storm.how === "burst"
                ? "The storm pushed the door open."
                : "Nobody had closed the side the storm came from.",
          )} ${storm.fire ? `${t("The storm blew the fire out, too.")} ` : ""}${t("That cost {n}°.", { n: storm.warm })} `;
    c.innerHTML = `<h2>${t("Too cold")}</h2><p>${gone} ${blew}${why || (near ? t("Go back and do something else with that hour.") : t("At {n} o'clock they could still have made it.", then))}</p><button class="go" id="bk">${near ? t("One hour back") : t("Back to {n} o'clock", then)}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Nights")}</button></div>`;
    $("bk").onclick = () => back(to);
  }
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  settle(c);
};
const pause = () => {
  if (mode !== "play" || s.done) return;
  finish();
  mode = "pause";
  choose(null);
  const c = $("card");
  c.innerHTML = `<h2>${t("Paused")}</h2><p>${t("The night waits for you. An hour only passes when you do something.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Nights")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`;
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

/* The fake ad: the hand burns everything while the window stands open. The same rules as in the game. */
const AD: Level = {
  id: "ad",
  name: "",
  rooms: [{ left: "w", right: ".", stove: true, who: "mkg", warm: 8 }],
  sky: "llllll",
  items: { plank: 1, log: 1, match: 2 },
  stars: [3, 6],
};
const AD_WAY: Act[] = [
  { do: "put", item: "log", room: 0, at: "stove" },
  { do: "put", item: "plank", room: 0, at: "stove" },
  { do: "wait" },
];
/** What the picture shouts meanwhile. */
const AD_SAYS = ["The WINDOW first!", "NOT THE PLANK!!", "Do SOMETHING!"];
const startAd = () => {
  mode = "ad";
  reset(AD);
  adT = 0;
  adStep = -1;
  for (const el of ["menu", "hud", "bar", "hours", "card"]) show(el, false);
  show("ad", true);
  $("cap").textContent = t("Only 1% get them through the night");
};
const adTick = (dt: number) => {
  adT += dt;
  const first = 1.8,
    each = 2.5,
    i = Math.floor((adT - first) / each),
    k = (((adT - first) % each) + each) % each,
    a = AD_WAY[i],
    rest: [number, number] = [W / 2, H + 50];
  finger = [rest[0] + Math.sin(adT * 3) * 8, rest[1], 0];
  held = null;
  drag = null;
  if (a && i >= 0) {
    $("cap").textContent = t(AD_SAYS[i]);
    if (a.do === "put" && adStep < i) {
      const [x, y] = place(0, a.at),
        e = clamp(k / 0.9, 0, 1),
        q = e * e * (3 - 2 * e);
      finger = [mix(70, x, q), mix(H + 40, y, q), 1];
      held = a.item;
      drag = { x: OX + finger[0] * S, y: OY + (finger[1] + 14) * S };
    }
    if (k > 1 && adStep < i && !s.done) {
      adStep = i;
      act(a);
    }
  }
  if (s.done && !now) {
    $("cap").textContent = t("The plank was for the WINDOW");
    if ((overAt += dt) > 2.4) yourTurn();
  } else if (adT > 16) yourTurn();
};
const yourTurn = () => {
  overAt = -1;
  save.seen = true;
  store();
  show("ad", false);
  finger = null;
  held = drag = null;
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Tap a thing, then tap where it should go. Nothing happens until you do something, so take your time.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`;
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input ---------- */
/** The place closest to the finger, out of these. */
const nearest = (x: number, y: number, all: [number, Spot][], far = 46): [number, Spot] | null => {
  const [hx, hy] = inHouse(x, y);
  let best: [number, Spot] | null = null,
    d = far;
  for (const [n, at] of all) {
    const [px, py] = place(n, at),
      q =
        at === "people"
          ? Math.hypot((hx - px) / 1.5, hy - py)
          : Math.hypot(hx - px, (hy - py) / (at === "left" || at === "right" ? 1.3 : 1));
    if (q < d) {
      d = q;
      best = [n, at];
    }
  }
  return best;
};
const doTo = ([n, at]: [number, Spot]) =>
  typeof held === "number" ? act({ do: "move", room: held }) : act({ do: "put", item: held as Item, room: n, at });
/** A tap with empty hands. */
const poke = (x: number, y: number) => {
  const all: [number, Spot][] = [];
  level.rooms.forEach((p, n) => {
    for (const at of ["left", "right"] as const) if (p[at] && p[at] !== ".") all.push([n, at]);
    for (const at of ["roof", "stove", "axe"] as const) if (p[at]) all.push([n, at]);
    if (n === 1) all.push([n, "hatch"]);
    if (s.rooms[n].who) all.push([n, "people"]);
  });
  /* taking it back costs an hour, so a tap on the pot itself only says how */
  const [hx, hy] = inHouse(x, y);
  if (s.rooms.some((r, n) => r.on.roof === "pot" && Math.hypot(hx - A.POT[0], hy - Y(n) - A.POT[1]) < 20)) {
    tip(t("The pot waits for snow. Tap the hole in the roof to take it back."));
    return;
  }
  const hit = nearest(x, y, all, 40);
  if (!hit) return;
  const [n, at] = hit,
    r = s.rooms[n];
  if (at === "people") {
    if (level.rooms.length > 1) choose(n);
    else if (r.wrapped) act({ do: "take", room: n, at });
    else tip(t("They have to stay above {n}.", { n: DEG(R.line(r)) }));
    return;
  }
  if (at === "stove") {
    tip(
      r.lit
        ? t(r.fuel > 1 ? "The fire burns for {n} more hours." : "The fire burns for {n} more hour.", { n: r.fuel })
        : t(r.fuel ? "The fire is out. A match lights it again." : "Cold. Give it something to burn."),
    );
    return;
  }
  if (at === "axe") {
    tip(t("The axe makes two planks out of a table."));
    return;
  }
  if (r.on[at]) {
    act({ do: "take", room: n, at });
    return;
  }
  if (at !== "roof" && at !== "hatch" && level.rooms[n][at] !== "w") {
    if (r.open[at]) act({ do: "shut", room: n, at });
    else {
      const k = n === level.rooms.length - 1 && expected(at as "left" | "right", s.hour);
      tip(
        k
          ? t(
              many(k)
                ? "{n} o'clock: {who} come with {what}, if nothing stands in front of the door."
                : "{n} o'clock: {who} comes with {what}, if nothing stands in front of the door.",
              { n: oClock(k.hour), who: t(GUEST[k.who]), what: t(BRINGS[k.brings]) },
            )
          : t("The door is shut. A storm pushes it open if nothing stands against it."),
        k ? 6 : 3,
      );
    }
    return;
  }
  tip(
    t(
      at === "roof"
        ? "A hole in the roof. A plank closes it. A blanket too, until it snows."
        : at === "hatch"
          ? "Warm air goes up here. A plank or a blanket closes it."
          : "Broken. A plank or a blanket closes it.",
    ),
  );
};
const playing = () => mode === "play" && !s.done;
let down: { id: number; x: number; y: number; from: Item | number | null; far: boolean; was: boolean } | null = null;
const press = (e: PointerEvent, from: Item | number | null) => {
  wake();
  if (!playing()) return;
  finish();
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, from, far: false, was: held === from && from !== null };
};
$("shelf").addEventListener("pointerdown", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b) press(e, b.dataset.item as Item);
});
cv.addEventListener("pointerdown", (e) => {
  if (!playing()) return;
  const who: [number, Spot][] = s.rooms.flatMap((r, n) =>
      r.who && level.rooms.length > 1 ? [[n, "people"] as [number, Spot]] : [],
    ),
    hit = held === null ? nearest(e.clientX, e.clientY, who, 30) : null;
  press(e, hit ? hit[0] : null);
});
addEventListener("pointermove", (e) => {
  if (!down || e.pointerId !== down.id || down.from === null || !playing()) return;
  if (!down.far) {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) return;
    down.far = true;
    choose(down.from);
  }
  drag = { x: e.clientX, y: e.clientY };
  const [hit] = [nearest(e.clientX, e.clientY - 18 * S, targets(), 55)];
  hover =
    hit && held !== null
      ? R.step(
          level,
          s,
          typeof held === "number" ? { do: "move", room: held } : { do: "put", item: held, room: hit[0], at: hit[1] },
        )
      : null;
});
addEventListener("pointerup", (e) => {
  if (!down || e.pointerId !== down.id) return;
  const d = down;
  down = null;
  hover = null;
  if (!playing()) return;
  if (d.far) {
    const hit = nearest(e.clientX, e.clientY - 18 * S, targets(), 55);
    drag = null;
    if (hit) doTo(hit);
    else choose(null);
    return;
  }
  if (typeof d.from === "string") {
    choose(d.was ? null : d.from);
    return;
  }
  if (e.target !== cv) return;
  if (held !== null) {
    const hit = nearest(e.clientX, e.clientY, targets());
    if (hit) doTo(hit);
    else {
      const r = typeof held === "number" ? s.rooms[held] : null,
        at = typeof held === "number" && nearest(e.clientX, e.clientY, [[held, "people"]]) ? held : -1;
      if (r?.wrapped && at >= 0) act({ do: "take", room: at, at: "people" });
      else {
        choose(null);
        $("tip").textContent = "";
      }
    }
    return;
  }
  poke(e.clientX, e.clientY);
});
addEventListener("pointercancel", () => {
  if (down?.far) choose(null);
  down = drag = hover = null;
});
/* the shelf with the keyboard: the button picks the thing up, Tab and Enter; then 1, 2, 3 … for the places that glow */
$("shelf").addEventListener("click", (e) => {
  if (e.detail || !playing()) return;
  const b = (e.target as HTMLElement).closest("button");
  if (b) {
    const i = b.dataset.item as Item;
    choose(held === i ? null : i);
    if (held === i)
      tip(
        `${t(USE[i])} ${t("Press {keys}.", {
          keys: targets()
            .map((_, n) => figures(n + 1))
            .join(` ${t("or")} `),
        })}`,
        6,
      );
    (document.querySelector(`#shelf [data-item="${i}"]`) as HTMLElement | null)?.focus();
  }
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (playing() && /^[1-9]$/.test(k)) {
    const t = targets()[+k - 1];
    if (t) doTo(t);
  }
  if (playing() && k === " " && e.target === document.body) act({ do: "wait" });
  if (k === "z" || k === "backspace") back();
  if (k === "h") hint();
  if (k === "r") again();
  if (k === "p") pause();
  if (k === "escape") {
    if (held !== null) choose(null);
    else if (mode === "play") pause();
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
button("back", () => back());
button("wait", () => {
  if (playing()) act({ do: "wait" });
});
button("skip", yourTurn);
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
    if (now?.t >= now?.long) finish();
  }
  if (mode === "play") {
    think();
    if (tipT > 0 && (tipT -= dt) <= 0) $("tip").textContent = "";
    if (s.done && !now) {
      if (overAt === 0 && s.frozen < 0) play("dawn");
      overAt += dt;
      if (overAt > (s.frozen < 0 ? 1.1 : 0.7)) over();
    } else if ((bored += dt) > 45 && !way.length && past.length < 2) {
      bored = -60;
      tip(t("Stuck? The light bulb shows a good way."), 5);
    }
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
const begin = async () => {
  save = saved("warm", save);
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
    if (mode === "play" && !s.done) pause();
    else menu();
    return true;
  },
  warm: {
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
    pause,
    tick,
    levels,
    /** For looking at what they say. */
    choose,
    poke,
    over,
    startAd,
    NEW: Object.keys(NEW),
    /** Where a place is on the screen. */
    at: (n: number, at: Spot) => {
      const [x, y] = place(n, at);
      return [OX + x * S, OY + y * S];
    },
  },
});
begin();
