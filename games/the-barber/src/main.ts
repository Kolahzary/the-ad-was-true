// The barber who listens: the chair, the finger, the day it was for, and the menus. The hair is in rules.ts, the people are in customers.ts.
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
import { C, line as stroke, words, type G } from "./brush";
import {
  chapters,
  filmOf,
  levels,
  ouches,
  seat,
  starsFor,
  type Customer,
  type Level,
  type Shot,
  type Thing,
} from "./customers";
import { fallOf, falling, person, trail, type Fall, type Mood } from "./draw";
import {
  F,
  JAW,
  MID,
  TOP,
  comb,
  cut,
  fingers,
  grow,
  has,
  nextStep,
  onDay,
  snip,
  steady,
  type Head,
  type Piece,
  type Snip,
  type Step,
  type Way,
  type Zone,
} from "./rules";
import * as V from "./scenes";
import { air, play, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ask" | "film" | "over" | "pause" | "ad";
type Line = [number, number, number, number];
interface Save {
  done: Record<string, number>;
  seen: boolean;
}
let save: Save = { done: {}, seen: false },
  level: Level = levels[0],
  /** Who sits in the chair, when several come. */
  at = 0,
  heads: Head[] = [],
  fell: Piece[][] = [],
  spent = 0,
  hints = 0,
  /** What was asked already. It stays known when the level is tried again. */
  known = new Set<string>(),
  thought = new Set<string>(),
  tool: "scissors" | "comb" = "scissors",
  mode: Mode = "menu",
  time = 0,
  wet = 0,
  wetV = 0,
  busy = 0,
  drag: { line: Line; moved: boolean; id?: number } | null = null,
  now: Snip | null = null,
  falls: Fall[] = [],
  held: { t: Thing; u: number } | null = null,
  tip: Step | null = null,
  mood: Mood = "calm",
  moodT = 0,
  film: Shot[] = [],
  /** Who has been in the chair, when two are in the shop. */
  sat = new Set<number>(),
  /** The fan: how long it still blows, and to which side. */
  gust = 0,
  gustTo: 1 | -1 = -1,
  shot = 0,
  shotT = 0,
  told = false,
  adT = 0,
  finger: [number, number, number] | null = null,
  keys: { zone: number; v: number } | null = null;
/** So many chapters there were at first. */
const OLD = 3;
const bits = makeBits();
const store = () => keep("barber", JSON.stringify(save));
const who = (): Customer => level.people[at];
const head = () => heads[at];
/** Who is waiting on the bench, or -1. */
const waits = () => (level.bench ? 1 - at : -1),
  BENCH = [303, 292, 36] as const;
/** The things on the shelf stand here. */
const SPOTS = [58, 146, 232];

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  back = document.createElement("canvas");
let dpr = 1,
  K = 1,
  OX = 0,
  OY = 0,
  backOf = "";
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    flat = innerHeight < 520 && innerWidth > innerHeight;
  document.body.classList.toggle("flat", flat);
  if (flat) {
    K = Math.min((innerHeight - 8 - px("--sat") - px("--sab")) / V.H, (innerWidth - 250) / V.W);
    OX = 6;
    OY = px("--sat") + (innerHeight - px("--sat") - px("--sab") - V.H * K) / 2;
    document.body.style.setProperty("--left", `${Math.round(OX + V.W * K + 10)}px`);
  } else {
    const top = 56 + px("--sat"),
      room = innerHeight - top - px("--sab") - (innerWidth < 350 ? 160 : 144);
    K = Math.min(innerWidth / V.W, room / V.H);
    OX = (innerWidth - V.W * K) / 2;
    OY = top + (room - V.H * K) * 0.25;
    document.body.style.setProperty("--under", `${Math.round(OY + V.H * K)}px`);
  }
  backOf = "";
};
const outside = () =>
  ["c2", "e2"].includes(level.id)
    ? "wind"
    : ["a2", "b4", "e4"].includes(level.id)
      ? "snow"
      : level.id === "c6"
        ? "rain"
        : "sun";
/** The scissors, open or shut, at the end of the line. */
const blades = (q: G, x: number, y: number, turn: number, open: number) => {
  q.save();
  q.translate(x, y);
  q.rotate(turn);
  for (const s of [-1, 1]) {
    q.save();
    q.rotate(s * open);
    stroke(q, [0, 0, -34, 0], C.ink, 8);
    stroke(q, [0, 0, -34, 0], "#dfe7f0", 4);
    stroke(q, [0, 0, 14, s * -4], C.ink, 8);
    q.beginPath();
    q.arc(21, s * -8, 7.5, 0, 7);
    q.strokeStyle = C.ink;
    q.lineWidth = 8;
    q.stroke();
    q.strokeStyle = "#e85d75";
    q.lineWidth = 4;
    q.stroke();
    q.restore();
  }
  q.restore();
};
const cutLine = (l: Line, s: Snip | null, gold = false) => {
  const [x1, y1, x2, y2] = steady(l);
  if (s && s.hits.length) {
    /* what would fall */
    g.save();
    g.globalAlpha = 0.62;
    g.lineCap = "butt";
    g.lineJoin = "round";
    g.strokeStyle = "#ff5a6e";
    g.lineWidth = 10;
    for (const { lock, at: a } of s.hits) {
      const way = trail(head(), lock, { wet: head().wet ? 1 : 0 }, a);
      if (way.length < 2) continue;
      g.beginPath();
      for (const [x, y] of way) g.lineTo(x, y);
      g.stroke();
    }
    g.restore();
  }
  g.setLineDash(gold ? [10, 8] : []);
  g.lineDashOffset = gold ? -time * 30 : 0;
  stroke(g, [x1, y1, x2, y2], C.ink, 6);
  stroke(g, [x1, y1, x2, y2], gold ? C.gold : "#fff", 3);
  g.setLineDash([]);
  if (gold) return;
  const [ax, ay, bx, by] = l;
  blades(g, bx, by, Math.atan2(by - ay, bx - ax), 0.3);
  if (s && s.hits.length) {
    const up = Math.min(y1, y2) < 60;
    words(
      g,
      fingers(s.off),
      clamp((x1 + x2) / 2, 70, 290),
      up ? Math.max(y1, y2) + 34 : Math.min(y1, y2) - 16,
      20,
      "#fff",
      6,
    );
  }
};
const hand = () => {
  if (!finger) return;
  const [x, y, d] = finger;
  g.save();
  g.translate(x, y + (1 - d) * 10);
  g.rotate(-0.35);
  g.scale(1.25, 1.25);
  const p = new Path2D(
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
  );
  g.fillStyle = "#fff";
  g.fill(p);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.stroke(p);
  g.restore();
};
/** So long the fan blows. */
const GUST = 2.4;
/** Only every now and then, and never while somebody cuts. */
const blink = () => !still && !drag && time % 4.3 < 0.13;
const filmed = () => mode === "film" || (mode === "over" && film.length > 0);
const draw = (dt: number) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#2a1430";
  g.fillRect(0, 0, cv.width, cv.height);
  g.save();
  g.beginPath();
  g.roundRect(OX * dpr, OY * dpr, V.W * K * dpr, V.H * K * dpr, (innerWidth > V.W * K + 12 ? 16 : 0) * dpr);
  g.clip();
  if (filmed()) {
    g.setTransform(K * dpr, 0, 0, K * dpr, OX * dpr, OY * dpr);
    const { who: w, s, bad } = film[shot],
      p = level.people[w],
      h = onDay(heads[w], s.day),
      u = clamp(shotT / 0.45, 0, 1);
    V.place(g, s.place, time, s.day.wet, s.day.wind);
    const seen = {
      wet: s.day.wet ? 1 : 0,
      mood: (!told ? "calm" : bad ? (ouches.has(bad) ? "shock" : "oops") : "glad") as Mood,
      time,
      blow: s.day.wind ? s.day.wind * 0.5 : 0,
      hat: s.hat,
    };
    if (s.both)
      for (const i of [0, 1]) {
        g.save();
        g.translate(i ? 146 : -26, 118);
        g.scale(0.66, 0.66);
        person(g, { look: level.people[i].look, h: onDay(heads[i], s.day), ...seen, eye: [i ? -0.5 : 0.5, 0] });
        g.restore();
        words(g, level.people[i].name, i ? 265 : 93, 126, 17, "#fff", 5);
      }
    else person(g, { look: p.look, h, ...seen, eye: [0, 0] });
    V.before(g, s.place, time, !!s.day.wet);
    bits.draw(g, dt);
    /* where and when */
    g.fillStyle = "rgba(36,20,46,.86)";
    g.font = "800 17px 'Baloo 2'";
    const wide = g.measureText(s.when).width + 26;
    g.beginPath();
    g.roundRect(180 - wide / 2, 8 - (1 - u) * 40, wide, 30, 12);
    g.fill();
    words(g, s.when, 180, 29 - (1 - u) * 40, 17, "#fff2b8", 0);
    if (u < 1) {
      g.fillStyle = `rgba(30,14,36,${1 - u})`;
      g.fillRect(0, 0, V.W, V.H);
    }
    g.restore();
    return;
  }
  const key = `${level.id}.${K}`;
  if (key !== backOf) {
    backOf = key;
    back.width = Math.ceil(V.W * K * dpr);
    back.height = Math.ceil(V.H * K * dpr);
    const q = back.getContext("2d")!;
    q.setTransform(K * dpr, 0, 0, K * dpr, 0, 0);
    V.shop(q, outside());
  }
  g.drawImage(back, Math.round(OX * dpr), Math.round(OY * dpr));
  g.setTransform(K * dpr, 0, 0, K * dpr, OX * dpr, OY * dpr);
  const [x, y, w, hh] = V.GLASS,
    p = who();
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, hh, 18);
  g.clip();
  const aim: [number, number] | undefined = drag
    ? [clamp((drag.line[2] - 180) / 120, -1, 1), clamp((drag.line[3] - 175) / 120, -1, 1)]
    : undefined;
  if (gust > 0) {
    const blow = gustTo * 0.5 * clamp(gust * 3, 0, 1) * clamp((GUST - gust) * 4, 0, 1),
      q = onDay(head(), { wind: gustTo, wet: head().wet });
    person(g, { look: p.look, h: q, wet, mood, time, eye: aim, cape: true, blow });
    V.breeze(g, gustTo, time);
  } else person(g, { look: p.look, h: head(), wet, mood, time, eye: aim, cape: true, blink: blink() });
  g.restore();
  V.glass(g);
  if (waits() >= 0 && mode !== "ad") {
    const o = level.people[waits()],
      [bx, by, r] = BENCH;
    V.waiting(g, o.look, heads[waits()], bx, by, r, time);
    words(g, o.bench ?? o.name, bx, by + r + 9, 15, "#fff", 5);
  }
  for (const f of falls) {
    f.at += dt;
    falling(g, f);
  }
  falls = falls.filter((f) => f.at < 1.5);
  if (mode !== "ad") {
    p.things.forEach((t, i) => V.thing(g, t.photo && !t.photo.look ? own(t) : t, SPOTS[i]));
    V.tea(
      g,
      322,
      402,
      spent <= level.tea ? 1 - (0.45 * spent) / Math.max(1, level.tea) : spent <= level.tea + 3 ? 0.3 : 0,
      time,
    );
  }
  if (tip?.do === "cut" && mode === "play" && !drag) cutLine(tip.line, null, true);
  if (tip?.do === "comb" && mode === "play") arrow(tip.zone, tip.way);
  if (keys && mode === "play") {
    const l = keyLine();
    cutLine(l, snip(head(), l));
  }
  if (drag?.moved && tool === "scissors") cutLine(drag.line, now);
  if (drag?.moved && tool === "comb") {
    const [ax, ay, bx, by] = drag.line;
    stroke(g, [ax, ay, bx, by], C.ink, 7);
    stroke(g, [ax, ay, bx, by], "#8edcb4", 3.6);
    g.save();
    g.translate(bx, by);
    stroke(g, [-22, 0, 22, 0], C.ink, 11);
    for (let i = -4; i <= 4; i++) stroke(g, [i * 5, 0, i * 5, 13], C.ink, 3.4);
    stroke(g, [-22, 0, 22, 0], "#8edcb4", 6);
    g.restore();
  }
  bits.draw(g, dt);
  if (held) {
    held.u += dt * 6;
    V.show(g, held.t, still ? 1 : held.u);
  }
  hand();
  g.restore();
};
/** A photo of the customer: with the face that sits in the chair. */
const own = (t: Thing): Thing => ({ ...t, photo: { ...t.photo!, look: who().look } });
/** Where the comb should go. */
const PLACE: Record<Zone, [number, number]> = {
  fringe: [180, 140],
  left: [108, 190],
  right: [252, 190],
  beard: [180, 270],
};
const arrow = (z: Zone, way: Way) => {
  const [x, y] = PLACE[z],
    dir = z === "fringe" ? (way === "left" ? -1 : 1) : z === "left" ? -1 : 1,
    a = x - dir * 28 + Math.sin(time * 4) * 6,
    b = a + dir * 58;
  for (const [c, wd] of [
    [C.ink, 11],
    [C.gold, 6],
  ] as const) {
    stroke(g, [a, y, b, y], c, wd);
    stroke(g, [b - dir * 15, y - 13, b, y, b - dir * 15, y + 13], c, wd);
  }
};

/* ---------- the rows below the picture ---------- */
const say = (s: string, own = false) => {
  $("say").textContent = s;
  $("say").classList.toggle("own", own);
};
const count = () => {
  const left = level.tea - spent,
    { name } = who();
  $("name").textContent =
    level.people.length < 2 || level.bench
      ? name
      : level.back
        ? t(at ? "{name}, 3 weeks later" : "{name}, today", { name })
        : t("{name}, {n} of {all}", { name, n: at + 1, all: level.people.length });
  $("sub").textContent =
    left > 0
      ? t(left === 1 ? "Tea hot for {n} move" : "Tea hot for {n} moves", { n: left })
      : t(left === 0 ? "Tea still hot" : left >= -3 ? "Tea only warm" : "Tea cold");
  const h = head();
  $("scissors").classList.toggle("on", tool === "scissors");
  $("comb").classList.toggle("on", tool === "comb");
  $("scissors").setAttribute("aria-pressed", `${tool === "scissors"}`);
  $("comb").setAttribute("aria-pressed", `${tool === "comb"}`);
  show("comb", !!level.comb);
  show("ask", who().asks.length > 0);
  $("water").classList.toggle("dry", h.wet);
  $("water").querySelector("span")!.textContent = t(h.wet ? "Dry" : "Wet");
  $("done").querySelector("span")!.textContent = t(coming() >= 0 ? "Next" : "Done");
  for (const id of ["water", "comb", "ask", "done"]) $(id).classList.remove("glow");
  if (tip?.do === "wet") $("water").classList.add("glow");
  if (tip?.do === "comb" && tool !== "comb") $("comb").classList.add("glow");
  if (tip?.do === "ask") $("ask").classList.add("glow");
  if (tip?.do === "done") $("done").classList.add("glow");
};
/** Who sits down next, or -1 when everybody was in the chair. */
const coming = () => (level.bench ? (sat.has(1 - at) ? -1 : 1 - at) : at < level.people.length - 1 ? at + 1 : -1);
/** Something was done that takes a moment. */
const moved = () => {
  spent++;
  tip = null;
  keys = null;
  count();
};
const feel = (m: Mood, t = 1) => {
  mood = m;
  moodT = t;
};

/* ---------- what the barber does ---------- */
const free = () => mode === "play" && !held && time >= busy;
const scissors = (l: Line) => {
  const h = head();
  if (h.kind === "curly" && !h.wet) {
    play("no");
    say(t("Dry curls jump away from the scissors. Wet them first."), true);
    return;
  }
  const s = snip(h, l);
  if (!s.hits.length || s.off < 0.05) {
    play("no");
    say(t(s.hits.length ? "There is nothing to cut there." : "Draw the line across the hair."), true);
    return;
  }
  for (const { lock, at: a } of s.hits) if (falls.length < 40) falls.push(fallOf(h, lock, a, wet, who().look.hair));
  const was = { ...h.way };
  fell[at].push(...cut(h, s));
  play("snip");
  if (navigator.vibrate && !still) navigator.vibrate(12);
  const back = (Object.keys(was) as Zone[]).some((z) => was[z] !== h.way[z]);
  say(back ? t("Too short now: it falls out of where the comb had put it.") : fingers(s.off, true), true);
  feel(s.off > 3 ? "shock" : "calm", 1.1);
  moved();
};
const water = () => {
  if (!free()) return;
  wake();
  const h = head();
  h.wet = !h.wet;
  busy = time + 0.55;
  if (h.wet) {
    play("water");
    for (let i = 0; i < 5; i++)
      bits.burst(120 + i * 30, 60 + (i % 2) * 30, 7, ["#8fd4f2", "#dff4ff"], 120, 380, 3.4, 0.7);
    say(t(h.kind === "curly" ? "Wet. The curls hang down, twice as long." : "Wet. It hangs a finger lower now."), true);
  } else {
    play("dryer");
    say(t(h.kind === "curly" ? "Dry. The curls jump up, to half." : "Dry. It is a finger shorter now."), true);
  }
  moved();
};
const combing = ([x1, y1, x2, y2]: Line) => {
  const h = head(),
    dx = x2 - x1,
    dy = y2 - y1,
    mx = (x1 + x2) / 2 - MID,
    my = (y1 + y2) / 2;
  let z: Zone = "fringe";
  if (my > JAW + 5 && Math.abs(mx) < 50 && has(h, "beard")) z = "beard";
  else if (Math.abs(x1 - MID) > 52 && Math.abs(mx) > 45) z = mx < 0 ? "left" : "right";
  if (!has(h, z)) return;
  const way: Way =
    z === "fringe"
      ? Math.abs(dx) > Math.abs(dy) * 0.8
        ? dx < 0
          ? "left"
          : "right"
        : dy < 0
          ? "back"
          : "down"
      : dy > Math.abs(dx) * 1.4 || Math.sign(dx) === -Math.sign(mx)
        ? "down"
        : "back";
  if (h.wet && h.way[z] === way) return say(t("It lies like that already."), true);
  const no = comb(h, z, way);
  play(no ? "no" : "comb");
  if (no) {
    say(no, true);
    return;
  }
  say(
    t(
      z === "fringe"
        ? way === "down"
          ? "The fringe hangs down."
          : way === "back"
            ? "All of it over the head."
            : "The fringe lies to one side."
        : way === "back"
          ? "Behind the ear."
          : "It hangs down again.",
    ),
    true,
  );
  moved();
};
const look = (t: Thing) => {
  play("look");
  say(t.say);
  show("new", false);
  if (t.fan && gust <= 0) {
    gustTo = gustTo > 0 ? -1 : 1;
    gust = GUST;
    play("fan");
  }
  if (t.photo || t.paper) held = { t: t.photo && !t.photo.look ? own(t) : t, u: 0 };
};
const keyOf = (q: string, i = at) => `${level.id}.${i}.${q}`,
  askedOf = (p: Customer, i: number) => p.asks.filter(([q]) => known.has(keyOf(q, i))).length;
/** What somebody says, between the marks of the language. */
const quote = (said: string) => t("“{said}”", { said });
const askCard = () => {
  if (!free()) return;
  wake();
  mode = "ask";
  const p = who();
  card(
    `<h2>${p.name}</h2><p>${quote(p.says)}</p><div class="asks">${p.asks
      .map(([q, a], i) =>
        known.has(keyOf(q)) ? `<div><b>${q}</b>${quote(a)}</div>` : `<button data-q="${i}">${q}</button>`,
      )
      .join(
        "",
      )}</div><p class="small">${t("A new question cools the tea like a cut does. What you know, you know.")}</p><button class="go" id="on">${t("Back to the chair")}</button>`,
  );
  for (const b of $("card").querySelectorAll<HTMLElement>("[data-q]"))
    b.onclick = () => {
      const [q, a] = p.asks[+b.dataset.q!];
      known.add(keyOf(q));
      play("ask");
      moved();
      const d = document.createElement("div");
      d.innerHTML = `<b>${q}</b>${quote(a)}`;
      b.replaceWith(d);
      say(a);
      ($("on") as HTMLElement).focus({ preventScroll: true });
    };
  $("on").onclick = resume;
};
const hint = () => {
  if (!free()) return;
  wake();
  hints++;
  play("hint");
  const p = who(),
    key = `${level.id}.${at}`;
  if (!thought.has(key)) {
    thought.add(key);
    say(p.think, true);
    return;
  }
  tip = nextStep(head(), p.goal, fell[at], askedOf(p, at));
  if (tip.do === "comb") tool = "comb";
  if (tip.do === "cut") tool = "scissors";
  count();
  say(
    {
      wet: t("Take the water now."),
      cut: t("Cut along the golden line."),
      comb: t("Take the comb, and pull where the arrow goes."),
      ask: t("Leave the scissors. Ask something."),
      done: t("That is it. Don't touch it any more."),
      gone: t("Too much is gone, and it doesn't grow back today. Start again, behind the pause button."),
    }[tip.do],
    true,
  );
};
/** "Done": the next one sits down, or the day comes that it was for. */
const finish = () => {
  if (!free()) return;
  wake();
  tip = keys = null;
  if (coming() >= 0 && !level.back) return chair(coming());
  film = filmOf(level, heads, fell, level.people.map(askedOf), level.back ? at : undefined);
  mode = "film";
  shot = -1;
  show("bar", false);
  nextShot();
};
/** The scissors are put down for good, and every day turns out well. */
const allWell = () => film.length > 0 && film.every((f) => !f.bad) && !(level.back && coming() >= 0);
const won = () => {
  save.done[level.id] = Math.max(save.done[level.id] ?? 0, starsFor(spent, level.tea, hints));
  markWon(save, level.id);
  store();
};
/** Leaving before the stars are up must not lose the win. */
const keepWin = () => {
  if (mode === "film" && allWell()) won();
};
leaving(keepWin);
/** Somebody sits down. */
const chair = (i: number) => {
  at = i;
  sat.add(i);
  wet = heads[i].wet ? 1 : 0;
  wetV = gust = 0;
  falls = [];
  tip = keys = null;
  tool = "scissors";
  play("bell");
  count();
  say(who().says);
};
/** The two in the shop change places. */
const swap = () => {
  if (!free() || waits() < 0) return;
  show("new", false);
  chair(waits());
};
const nextShot = () => {
  if (shot === film.length - 1) {
    /* and some weeks later the same head is back */
    heads[at + 1] = seat(level, at + 1, heads);
    film = [];
    bits.clear();
    mode = "play";
    show("bar", true);
    return chair(at + 1);
  }
  shot++;
  shotT = still ? 0.45 : 0;
  told = false;
  bits.clear();
  $("name").textContent = level.people[film[shot].who].name;
  say("…", true);
  play("bell");
};
const filmTick = (dt: number) => {
  shotT += dt;
  const { bad, s } = film[shot];
  if (!told && shotT > 1.25) {
    told = true;
    say(bad ?? s.glad);
    if (bad) return over(false);
    play("glad");
    bits.burst(180, 120, 16, ["#fff2b8", C.gold, "#ff9db0"], 170, 120, 5, 1, 3);
    if (shot === film.length - 1 && !(level.back && coming() >= 0)) over(true);
  }
  if (told && shotT > 4.6 && mode === "film") nextShot();
};
const over = (good: boolean) => {
  mode = "over";
  const got = good ? starsFor(spent, level.tea, hints) : 0,
    next = levels[levels.indexOf(level) + 1];
  if (good) won();
  play(good ? "won" : "lost");
  if (!good) between.lost();
  $("after").innerHTML = good
    ? `<div class="st">${starRow(got)}</div><div class="two">${next ? `<button class="go" id="nx">${t("Next customer")}</button>` : `<button class="go" id="lv2">${t("All done!")}</button>`}<button id="ag">${t("Again")}</button><button id="lv">${t("List")}</button></div>`
    : `<div class="two"><button class="go" id="ag">${t("Another try")}</button><button id="lv">${t("List")}</button></div>`;
  if (good && got < 3)
    $("after").insertAdjacentHTML(
      "afterbegin",
      `<i>${t(hints ? "A hint costs a star." : "The tea wasn't hot any more.")}</i>`,
    );
  show("after", true);
  if (next && good) $("nx").onclick = () => start(next.id);
  if (!next && good) $("lv2").onclick = menu;
  $("ag").onclick = () => start(level.id, true);
  $("lv").onclick = menu;
  settle($("after"));
};

/* ---------- menus ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const sit = (l: Level) => {
  level = l;
  at = spent = hints = wet = wetV = busy = 0;
  heads = l.people.map((p, i) => (l.back && i ? grow(p.hair) : seat(l, i, [])));
  sat = new Set([0]);
  gust = 0;
  fell = l.people.map(() => []);
  falls = [];
  film = [];
  held = tip = keys = drag = now = finger = null;
  tool = "scissors";
  mood = "calm";
  thought.clear();
  bits.clear();
};
const start = (id: string, again = false) => {
  wake();
  const l = levels.find((q) => q.id === id)!;
  if (!again) known.clear();
  sit(l);
  mode = "play";
  air.on = true;
  show("after", false);
  show("bar", true);
  only("hud", "panel");
  size();
  count();
  play("bell");
  say(who().says);
  show("new", !!l.text && !again);
  $("new").textContent = l.text ? t(l.text) : "";
  $("new").classList.toggle("up", !!l.bench);
  between.played(`${figures(list.label(id))} ${t(l.name)}`, id);
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => start(id),
  { word: "Customer" },
);
const menu = () => {
  keepWin();
  mode = "menu";
  only("menu");
  list.paint(level.id);
  const fresh = chapters.slice(OLD).flatMap((c) => c.levels);
  if (
    chapters.slice(0, OLD).every((c) => c.levels.every((l) => save.done[l.id])) &&
    !fresh.some((l) => save.done[l.id])
  )
    $("total").insertAdjacentHTML("beforeend", `<br />${t("The bell again: twelve more customers!")}`);
  tellUpdated(save, $("chapters"));
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const CHEVRON = `<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" /></svg>`;
const pause = () => {
  if (mode !== "play") return;
  mode = "pause";
  card(
    `<h2>${t(level.name)}</h2><p>${t("Find out what they really need, and which day it is for. Hair that is off is off.")}</p><ul><li>${t("Wet hair hangs one finger lower. Curls are twice as long when they are wet.")}</li><li>${t("It grows one finger in three weeks.")}</li>${level.comb ? `<li>${t("A comb needs wet, straight hair. It holds until water or wind.")}</li>` : ""}<li>${t("The numbers on the mirror are fingers.")}</li>${level.bench ? `<li>${t("Tap whoever is waiting, and they change places.")}</li>` : ""}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("Customers")}</button></div><div class="two"><button class="all" data-all>${CHEVRON}${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(level.id, true);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const AD: { line: Line; text: string }[] = [
  { line: [112, 106, 250, 118], text: t("Just a LITTLE off?!") },
  { line: [66, 150, 132, 140], text: t("NOOOO!!!") },
];
const startAd = () => {
  sit(levels[1]);
  mode = "ad";
  heads = [grow({ kind: "straight", fringe: 4.2, left: 7, right: 7 })];
  only("ad");
  size();
  adT = 0;
  $("cap").textContent = t("Only 1% can cut a fringe!");
};
const adTick = (dt: number) => {
  const was = adT;
  adT += dt;
  const u = adT - 1.6,
    i = Math.floor(u / 2.4);
  if (u < 0) finger = [300, 330, 0];
  else if (i < AD.length) {
    const { line: l, text } = AD[i],
      v = u - i * 2.4,
      a = clamp(v / 0.6, 0, 1),
      b = clamp((v - 0.7) / 0.7, 0, 1),
      [px, py] = i ? [AD[i - 1].line[2], AD[i - 1].line[3]] : [300, 330];
    const x = v < 0.7 ? px + (l[0] - px) * a : l[0] + (l[2] - l[0]) * b,
      y = v < 0.7 ? py + (l[1] - py) * a : l[1] + (l[3] - l[1]) * b;
    finger = [x, y, a];
    drag = b > 0 && b < 1 ? { line: [l[0], l[1], x, y], moved: true } : null;
    now = drag ? snip(head(), drag.line) : null;
    if (was - 1.6 < i * 2.4 + 1.4 && u >= i * 2.4 + 1.4) {
      drag = null;
      const s = snip(head(), l);
      for (const { lock, at: q } of s.hits) falls.push(fallOf(head(), lock, q, 0, who().look.hair));
      cut(head(), s);
      play("snip");
      $("cap").textContent = text;
      feel("shock", 9);
    }
  } else {
    drag = null;
    $("cap").textContent = t("HAIR FAIL!!!");
    if (u > AD.length * 2.4 + 2) yourTurn();
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  film = [];
  finger = drag = null;
  sit(levels[0]);
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Nobody comes in ugly here. They come for a reason, and they only tell you half of it.")}</p><button class="go" id="st">${t("Open the shop")}</button><div class="two"><button id="lv">${t("Customers")}</button></div>`,
  );
  $("st").onclick = () => start(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const spotOf = (e: PointerEvent): [number, number] => [(e.clientX - OX) / K, (e.clientY - OY) / K];
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "film" && told) return nextShot();
  if (mode !== "play") return;
  if (held) {
    held = null;
    return;
  }
  if (time < busy || drag) return;
  const [x, y] = spotOf(e);
  keys = null;
  drag = { line: [x, y, x, y], moved: false, id: e.pointerId };
  now = null;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* a pointer that is gone already */
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId || mode !== "play") return;
  const [x, y] = spotOf(e);
  drag.line[2] = x;
  drag.line[3] = y;
  const d = Math.hypot(x - drag.line[0], y - drag.line[1]);
  drag.moved = d > 14;
  now = drag.moved && tool === "scissors" && !(head().kind === "curly" && !head().wet) ? snip(head(), drag.line) : null;
});
const tap = (x: number, y: number) => {
  if (y > 340) {
    const i = SPOTS.findIndex((q) => Math.abs(q - x) < 43);
    if (who().things[i]) return look(who().things[i]);
    if (x > 285) return say(t("{tea}. Hot tea is worth three stars.", { tea: $("sub").textContent! }), true);
  }
  if (waits() >= 0 && Math.hypot(x - BENCH[0], y - BENCH[1]) < BENCH[2] + 12) return swap();
  say(who().says);
};
cv.addEventListener("pointerup", (e) => {
  /* another finger on the glass cuts nothing */
  if (!drag || drag.id !== e.pointerId) return;
  const [x, y] = spotOf(e),
    d = drag;
  d.line[2] = x;
  d.line[3] = y;
  drag = now = null;
  if (mode !== "play") return;
  if (!d.moved) {
    /* back to where it began: nothing is cut */
    if (Math.hypot(x - d.line[0], y - d.line[1]) <= 14) tap(x, y);
    return;
  }
  gust = 0;
  show("new", false);
  if (tool === "scissors") scissors(d.line);
  else combing(d.line);
});
cv.addEventListener("pointercancel", (e) => {
  if (drag?.id === e.pointerId) drag = now = null;
});
const pick = (next: typeof tool) => {
  if (mode !== "play") return;
  wake();
  tool = next;
  held = null;
  say(
    t(next === "comb" ? "Pull wet hair to where it should lie." : "Draw a line. It is cut when you lift your finger."),
    true,
  );
  count();
};
$("scissors").onclick = () => pick("scissors");
$("comb").onclick = () => pick("comb");
/* a thing that is held up is put down first */
const down = (f: () => void) => () => {
  held = null;
  show("new", false);
  f();
};
$("water").onclick = down(water);
$("ask").onclick = down(askCard);
$("done").onclick = down(finish);
$("hint").onclick = down(hint);
$("home").onclick = () => {
  held = null;
  if (mode === "film" || mode === "over") menu();
  else pause();
};
const KEYS: Zone[] = ["fringe", "left", "right", "beard"];
const keyLine = (): Line => {
  const z = KEYS[keys!.zone],
    [a, b] = { fringe: [-52, 52], left: [-104, -50], right: [50, 104], beard: [-42, 42] }[z],
    y = (z === "beard" ? JAW : TOP) + keys!.v * F;
  return [MID + a, y, MID + b, y];
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (held) held = null;
    else if (mode === "play") pause();
    else if (mode === "pause" || mode === "ask") resume();
    else if (mode === "over" || mode === "film") menu();
    return;
  }
  if (mode !== "play") return;
  if (e.key === "h") hint();
  else if (e.key === "w") water();
  else if (e.key === "b") swap();
  else if (e.key === "c" && keys && level.comb) {
    const z = KEYS[keys.zone],
      ways: Way[] = z === "fringe" ? ["down", "left", "back", "right"] : ["down", "back"],
      no = comb(head(), z, ways[(ways.indexOf(head().way[z]) + 1) % ways.length]);
    play(no ? "no" : "comb");
    if (no) say(no, true);
    else {
      const k = keys;
      moved();
      keys = k;
    }
  } else if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    if (!keys) keys = { zone: 0, v: 3 };
    else if (e.key === "ArrowUp" || e.key === "ArrowDown")
      keys.v = clamp(keys.v + (e.key === "ArrowUp" ? -0.2 : 0.2), 0.4, 10.6);
    else {
      const d = e.key === "ArrowLeft" ? 3 : 1;
      do keys.zone = (keys.zone + d) % 4;
      while (!has(head(), KEYS[keys.zone]));
    }
  } else if ((e.key === "Enter" || e.key === " ") && keys && !(e.target as HTMLElement).closest?.("button")) {
    e.preventDefault();
    if (free()) scissors(keyLine());
  }
});
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
addEventListener("resize", size);

/** seen: a test that plays hundreds of rounds draws only what it looks at. */
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (mode === "film") filmTick(dt);
  else if (mode === "over" && film.length) shotT += dt;
  if (gust > 0) gust -= dt;
  if (moodT > 0 && (moodT -= dt) <= 0) mood = "calm";
  /* water runs in, and curls jump when they dry */
  if (heads.length) {
    const to = head().wet ? 1 : 0,
      /* a long step at once would make this spring swing up to a strand without an end */
      n = Math.max(4, Math.ceil(dt / 0.0125));
    for (let i = 0; i < n; i++) {
      const jump = head().kind === "curly" && !head().wet && !still;
      wetV += ((to - wet) * (jump ? 160 : 90) - wetV * (jump ? 9 : 19)) * (dt / n);
      wet += wetV * (dt / n);
    }
    if (Math.abs(to - wet) < 0.002 && Math.abs(wetV) < 0.02) {
      wet = to;
      wetV = 0;
    }
  }
  if (seen) draw(dt);
};
Object.assign(window, {
  goBack: () => {
    if (held) held = null;
    else if (mode === "play") pause();
    else if (mode === "pause" || mode === "ask") resume();
    else if (mode === "over" || mode === "film") menu();
    else return false;
    return true;
  },
  barber: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get head() {
      return head();
    },
    get at() {
      return at;
    },
    get level() {
      return level;
    },
    get spent() {
      return spent;
    },
    get free() {
      return free();
    },
    get step() {
      return nextStep(head(), who().goal, fell[at], askedOf(who(), at));
    },
    get film() {
      return film.map((f) => f.bad);
    },
    levels,
    start,
    menu,
    tick,
    spots: SPOTS,
    bench: BENCH,
    /** A place in the picture, on the screen. */
    xy: (x: number, y: number) => [OX + x * K, OY + y * K],
  },
});
save = saved("barber", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
size();
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  size();
  frames((dt) => tick(dt));
});
