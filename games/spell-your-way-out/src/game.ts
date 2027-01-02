// The page of the game: the letters, the stage on the screen, hints and menus. What belongs to one language comes from version.ts.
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
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { cast, icon } from "./figures";
import { mean, press } from "./keys";
import { water } from "./places";
import { begin, carried, goal, leadsOut, now, perform, starsFor } from "./play";
import { never, react, REACTIONS } from "./reactions";
import type { Scene } from "./moves";
import { mood, play, pluck, wake } from "./sound";
import type { Script, Stage } from "./stage";
import { fits, isThing, makes, THINGS } from "./things";
import { V } from "./version";

const { chapters } = V,
  levels = chapters.flatMap((c) => c.levels);

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "list";
interface Save {
  done: Record<string, number>;
  /** Found things, as "scene.WORD". */
  known: string[];
  seen: boolean;
}
let save: Save = { done: {}, known: [], seen: false };
let scene: Scene = levels[0],
  S: Stage,
  mode: Mode = "menu",
  film: Script | null = null,
  /** A word that waits until the film is over. */
  queue = "",
  /** Which letters are chosen, by their place, and whether a finger is drawing them. */
  path: number[] = [],
  swiping = false,
  /** Whether the last letter came from a keyboard. */
  typed = false,
  at: [number, number] | null = null,
  /** How near the finger came to each letter of a swipe. */
  near = new Map<number, number>(),
  /** Where each letter sits on the wheel. */
  order: number[] = [],
  time = 0,
  idle = 0,
  /** Words since something useful happened, and how much has been given away. */
  tries = 0,
  help = 0,
  outAt = -1,
  last = "",
  adT = 0,
  adStep = -1,
  finger: [number, number, number] | null = null;
const store = () => keep(V.save, JSON.stringify(save));
const bits = makeBits();
const { C, mix, spot } = A;
const all = () => makes(scene.letters);
/** What he carries from the scene before. */
const his = () => carried(scene, S);
/** The letters that are there. A missing one comes last, so the places of the others stay the same. */
const have = () => now(scene, S);
const one = (w: string) => THINGS[w].same ?? w;
const knows = (w: string) => save.known.includes(`${scene.id}.${one(w)}`);
const found = () => all().filter(knows).length;
const solved = () => !!save.done[scene.id];
/** What the light bulb helps with now, and the word for it. */
const aim = () => goal(scene, S, solved(), knows);
const label = (id: string) => figures(list.label(id));

/* ---------- where things are ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let dpr = 1,
  /** The stage: size, left edge, floor line, and the box it is seen through. */
  K = 1,
  OX = 0,
  OY = 0,
  view = { x: 0, y: 0, w: 360, h: 300 },
  wheel = { x: 180, y: 500, r: 76 };
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    sat = px("--sat"),
    sab = px("--sab"),
    w = innerWidth,
    h = innerHeight,
    side = w > h * 1.15 && h < 620,
    d = $("desk").style;
  if (side) {
    const dw = Math.min(300, w * 0.42);
    view = { x: 0, y: 0, w: w - dw, h };
    Object.assign(d, {
      left: `${w - dw}px`,
      width: `${dw}px`,
      top: `${sat + 54}px`,
      height: `${h - sat - 54 - sab}px`,
    });
    lay(dw, h - sat - 54 - sab);
    wheel.x += w - dw;
    wheel.y += sat + 54;
  } else {
    const dw = Math.min(w, 480),
      dh = clamp(h * 0.42, 240, 330) + sab;
    view = { x: 0, y: 0, w, h: h - dh };
    Object.assign(d, { left: `${(w - dw) / 2}px`, width: `${dw}px`, top: `${h - dh}px`, height: `${dh - sab}px` });
    lay(dw, dh - sab);
    wheel.x += (w - dw) / 2;
    wheel.y += h - dh;
  }
  const top = 56 + sat,
    room = view.h - top;
  K = Math.min(view.w / 360, room / 262);
  /* tall phones: some more ground below, some more sky above */
  const below = clamp((room - 262 * K) * 0.3, 0, 70) + 34 * K;
  OX = view.x + (view.w - 360 * K) / 2;
  OY = view.h - below - 250 * K;
};
/** The wheel inside the desk. */
const lay = (w: number, h: number) => {
  const n = scene.letters.length > 6 ? 27 : 30,
    r = Math.min((h - 54) / 2 - n - 2, w / 2 - 78, 98);
  $("wheel").classList.toggle("many", n < 30);
  wheel = { x: w / 2, y: 52 + (h - 52) / 2, r };
  const b = $("wheel").style;
  Object.assign(b, {
    left: `${w / 2 - r - 34}px`,
    top: `${wheel.y - r - 34}px`,
    width: `${r * 2 + 68}px`,
    height: `${r * 2 + 68}px`,
  });
};
/** The middle of letter i on the screen. */
const spotOf = (i: number): [number, number] => {
  const n = scene.letters.length,
    a = -Math.PI / 2 + (order.indexOf(i) / n) * Math.PI * 2;
  return [wheel.x + Math.cos(a) * wheel.r, wheel.y + Math.sin(a) * wheel.r];
};
const inView = (x: number, y: number): [number, number] => [OX + x * K, OY + y * K];
const place = () => {
  for (const b of $("wheel").querySelectorAll<HTMLElement>("button")) {
    const [x, y] = spotOf(+b.dataset.i!);
    b.style.left = `${x - wheel.x + wheel.r + 34}px`;
    b.style.top = `${y - wheel.y + wheel.r + 34}px`;
  }
};
const shuffle = () => {
  const was = order.join();
  for (let k = 0; k < 9; k++) {
    order = [...scene.letters]
      .map((_, i) => [i, Math.random()])
      .sort((a, b) => a[1] - b[1])
      .map((q) => q[0]);
    /* the letters must not stand there as the answer, forwards or backwards */
    const text = order.map((i) => scene.letters[i]).join(""),
      ring = text + text,
      back = [...ring].reverse().join("");
    if (order.join() !== was && !scene.ways.some((q) => q.some((w) => ring.includes(w) || back.includes(w)))) break;
  }
  place();
};

/* ---------- words ---------- */
const word = () => path.map((i) => scene.letters[i]).join("");
/** A word letter by letter, or in one piece where letters join. */
const pieces = (w: string) => (V.joined && w ? [w] : [...w]);
const paint = (bad = false) => {
  hold();
  const w = $("word"),
    tapped = path.length && !swiping && mode === "play";
  w.classList.toggle("bad", bad);
  w.innerHTML =
    (tapped
      ? `<button class="del" aria-label="${t("Take the last letter back")}"><svg viewBox="0 0 24 24"><path d="M8 5h13v14H8l-6-7zM12 9l5 6m0-6-5 6"/></svg></button>`
      : "") +
    pieces(path.length ? word() : film && (isThing(last) || REACTIONS[last]) ? last : "")
      .map((c) => `<b${V.joined ? ' class="whole"' : ""}>${c}</b>`)
      .join("") +
    (tapped && path.length > 1
      ? `<button class="ok" aria-label="${t("Take this word")}"><svg viewBox="0 0 24 24"><path d="m4 12 6 6L20 6"/></svg></button>`
      : "") +
    (path.length || film || mode !== "play" || S.out
      ? ""
      : help > 2 && aim()?.[1] !== his()
        ? [...(aim()?.[1] ?? "")].map((c, i) => `<b class="ghost">${i < help - 2 ? c : ""}</b>`).join("")
        : Object.keys(save.done).length
          ? ""
          : `<span>${t("Swipe from letter to letter")}</span>`);
  for (const b of $("wheel").querySelectorAll<HTMLElement>("button")) {
    const i = +b.dataset.i!;
    b.classList.toggle("on", path.includes(i));
    b.classList.toggle("lit", lit().includes(i));
    const none = i >= have().length;
    if (b.classList.contains("none") !== none) {
      b.classList.toggle("none", none);
      b.classList.toggle("new", !none);
      b.textContent = none ? "?" : scene.letters[i];
      b.setAttribute("aria-label", none ? t("Missing letter") : scene.letters[i]);
    }
  }
};
/** The button with what he carries. It moves until somebody has been through a scene with it, and when it is what helps now. */
let inHand = "";
const hold = () => {
  const b = $("carry"),
    w = mode === "play" ? his() : "";
  show("carry", !!w);
  if (!w) return;
  if (w !== inHand) {
    small(b.querySelector("canvas")!, w);
    b.setAttribute("aria-label", t("Use what he carries: {thing}", { thing: w }));
    inHand = w;
  }
  b.classList.toggle(
    "ready",
    !film && !S.out && (help > 1 ? aim()?.[1] === w : !levels.some((q) => q.carry && save.done[q.id])),
  );
};
const count = (up = false) => {
  const b = $("count"),
    n = all().length,
    f = found();
  b.textContent = t("{n} of {all}", { n: f, all: n });
  b.setAttribute("aria-label", t("{n} of {all} things found. Show them", { n: f, all: n }));
  if (!up) return;
  b.classList.remove("up");
  void b.offsetWidth;
  b.classList.add("up");
  setTimeout(() => b.classList.remove("up"), 900);
};
const drop = () => {
  path = [];
  swiping = false;
  at = null;
  paint();
};
const say = (t: string, sec = 0, think = false) => {
  S.say(t, sec || Math.max(2.6, 1.4 + t.length * 0.055));
  thinking = think;
  caption();
};
let thinking = false;
const caption = () => {
  const el = $("say"),
    t = mode === "ad" || mode === "list" ? "" : S.text;
  if (el.textContent !== t) el.textContent = t;
  el.classList.toggle("think", thinking);
};
const real = (w: string) => isThing(w) || !!REACTIONS[w];
const submit = () => {
  if (typed) path = mean(path, have(), real);
  /* that word has had its joke already: with the near letters it may be something he can hold */
  if (typed && spelled.has(word())) path = mean(path, have(), isThing);
  const w = word();
  if (w.length < 2) {
    drop();
    return;
  }
  if (film) {
    queue = w;
    drop();
    return;
  }
  spell(w);
};
/** Instead of a word: he uses what he carries. It is no find, so nothing counts. */
const CARRIED = "@";
const spell = (q: string) => {
  const w = q === CARRIED ? his() : q;
  if (!w) return;
  idle = 0;
  last = w;
  thinking = false;
  if (q === CARRIED || (isThing(w) && fits(w, have()))) {
    drop();
    said.push(w);
    film = perform(scene, S, w, { x: S.hero.x, y: S.hero.y, face: S.hero.face });
    S.text = "";
    paint();
    const fresh = q !== CARRIED && !knows(w);
    if (fresh && mode === "play") {
      const was = aim()?.[1];
      save.known.push(`${scene.id}.${one(w)}`);
      const n = found(),
        m = all().length;
      /* who got out before collects the stars at once */
      if (save.done[scene.id]) save.done[scene.id] = Math.max(save.done[scene.id], starsFor(n, m));
      store();
      /* while he looks for the rest every new thing is a success, and the help stays with the thing it is about */
      if (solved()) tries = 0;
      if (aim()?.[1] !== was) help = 0;
      play(n === m ? "all" : "found");
      count(true);
    }
    return;
  }
  if (REACTIONS[w]) {
    /* a word, but no thing: it doesn't count, and he shows what he makes of it */
    drop();
    const times = spelled.get(w) ?? 0;
    spelled.set(w, times + 1);
    film = react(S, w, times);
    paint();
    return;
  }
  /* no such word */
  const x = S.hero.pose;
  play("nope");
  S.hero.pose = "shrug";
  S.hero.mood = "sly";
  say(never(w), 2.4);
  film = (function* (): Script {
    let t = 0;
    while (t < 0.7) t += yield;
    S.hero.pose = x;
    S.hero.mood = "fine";
  })();
  const p = [...path];
  drop();
  path = p;
  paint(true);
  path = [];
  setTimeout(() => {
    if (!path.length) paint();
  }, 450);
  tries += 0.5;
  nudge();
};
/** After a word that didn't help: when he has tried enough, he thinks about it. */
const nudge = () => {
  const need = !help && scene.soon?.(S) ? 1 : ([3, 6, 9][help] ?? 99);
  if (tries >= need && mode === "play" && !S.out) helpNext(true);
};
/** Hints cost nothing: first what he thinks, then a picture, then the letters one by one. Also for the rest of the things, once he has been out. */
const helpNext = (alone = false) => {
  const to = aim();
  if (alone && (help >= 3 || !to)) return;
  if (!to) {
    say(t("Every single thing is found. There is nothing more in these letters."), 5, true);
    $("hint").classList.remove("ready");
    return;
  }
  const [line, w] = to;
  help = Math.min(help + 1, w === his() ? 2 : 2 + w.length);
  idle = 0;
  play("think");
  say(line, help > 1 ? 7 : 6, true);
  $("hint").classList.remove("ready");
  paint();
};
/** Letters of the word he needs that are lit up now, by their place on the wheel. */
const lit = (): number[] => {
  if (help < 3 || mode !== "play") return [];
  const used: number[] = [];
  for (const c of (aim()?.[1] ?? "").slice(0, help - 2)) {
    const i = [...scene.letters].findIndex((q, k) => q === c && !used.includes(k));
    if (i >= 0) used.push(i);
  }
  return used;
};
const flags = () => Object.keys(S.did).filter((k) => S.did[k]).length;
const after = () => {
  film = null;
  const step = flags();
  if (step !== marks) {
    marks = step;
    tries = 0;
    if (!solved()) help = 0;
  } else if (isThing(last)) tries++;
  else if (REACTIONS[last]) tries += 0.5;
  paint();
  if (S.out) {
    outAt = 0;
    play("out");
    for (let i = 0; i < 4; i++)
      bits.burst(60 + i * 80, 60, 12, [C.gold, C.red, "#fff", "#7fd0ff"], 170, 260, 4, 1.3, 2);
    return;
  }
  if (queue) {
    const w = queue;
    queue = "";
    spell(w);
    return;
  }
  last = "";
  nudge();
};
let marks = 0;
/** How often he has reacted to a word in this scene. */
const spelled = new Map<string, number>();
/** The things he has been given in this scene, in order. */
let said: string[] = [];

/* ---------- what the scripts ask for: sounds and sparks ---------- */
let floats: { x: number; y: number; t: number; what: string; c: string; size: number }[] = [];
const float = (what: string, x: number, y: number, c = "#fff", n = 1, s = 20) => {
  for (let i = 0; i < n; i++)
    floats.push({ x: x + (i - (n - 1) / 2) * 16, y: y - spot(i, 5) * 14, t: -i * 0.12, what, c, size: s });
};
const cue = (what: string, x = S.hero.x, y = S.hero.y - 60) => {
  play(what);
  if (what === "dots") float("…", x, y - 6, "#fff", 1, 30);
  else if (what === "puff") bits.burst(x, y, 9, ["#fff", "#e6dcff"], 80, 0, 7, 0.4);
  else if (what === "get") bits.burst(x, y, 9, [C.gold, "#fff"], 130, 120, 3.4, 0.5, 1);
  else if (what === "huh") float("!", x, y - 8, C.gold, 1, 34);
  else if (what === "bite") bits.burst(x, y, 6, [C.woodL, C.cream], 90, 400, 2.6, 0.5);
  else if (what === "splash") bits.burst(x, y, 16, [C.water, "#bfe8ff"], 190, 480, 4, 0.7);
  else if (what === "drip") bits.burst(x, y, 2, [C.water], 20, 420, 3.4, 0.6);
  else if (what === "dig") bits.burst(x, y, 8, ["#d8bd78", "#9c7a4a"], 150, 420, 3.6, 0.6);
  else if (what === "saw") bits.burst(x, y, 4, [C.gold, "#fff"], 120, 300, 2.4, 0.4);
  else if (what === "stink") bits.burst(x, y, 12, ["#9ac45a", "#c4d86a"], 60, -60, 8, 1.2);
  else if (what === "opera" || what === "sing") float("♪", x + 20, y - 20, C.gold, 4, 24);
  else if (what === "kiss" || what === "love") float("♥", x, y, C.red, 3, 24);
  else if (what === "laugh") float(t("ha"), x + 30, y - 10, "#fff", 3, 19);
  else if (what === "gift" || what === "yay")
    bits.burst(x, y, 22, [C.gold, C.red, "#7fd0ff", "#fff"], 200, 240, 4, 1.2, 2);
  else if (what === "thud") bits.burst(x, y, 9, ["#cbbfe6", "#fff"], 120, 200, 4, 0.5);
  else if (what === "land") bits.burst(x, y, 5, ["#cbbfe6"], 70, 100, 3.4, 0.4);
  else if (what === "clank") bits.burst(x, y, 6, [C.gold, "#fff"], 130, 200, 2.6, 0.35, 1);
};

/* ---------- drawing ---------- */
const bubble = (w: string) => {
  /* what he thinks of: only the shape of it */
  const top = ($("say").getBoundingClientRect().bottom + 6 - OY) / K,
    y = Math.max(S.hero.y - 128, top + 34),
    x = clamp(S.hero.x + (y > S.hero.y - 118 ? 76 : 52), 70, 300),
    from = [S.hero.x + 13, S.hero.y - 70];
  for (const [k, r] of [
    [0.12, 3.4],
    [0.36, 5],
  ])
    (A.oval(g, mix(from[0], x - 12, k), mix(from[1], y + 4, k), r), A.done(g, "#e6f4ff", 2));
  A.curve(
    g,
    "M-30 14C-46 10 -42 -12 -28 -12C-26 -30 2 -34 8 -24C24 -32 42 -18 34 -6C46 6 34 22 20 18C10 30 -22 30 -30 14Z",
    x,
    y,
    "#e6f4ff",
    2.6,
  );
  /* drawn once in one colour on its own small canvas */
  if (shade.w !== w) {
    shade.w = w;
    shade.c.width = shade.c.height = 180;
    const q = shade.c.getContext("2d")!;
    q.setTransform(3, 0, 0, 3, 90, 90);
    icon(q, w);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = "source-in";
    q.fillStyle = "#3d5f86";
    q.fillRect(0, 0, 180, 180);
  }
  g.drawImage(shade.c, x - 28, y - 32, 60, 60);
};
const shade = { w: "", c: document.createElement("canvas") };
const draw = (dt: number) => {
  time += dt;
  S.shake = Math.max(0, S.shake - dt * 26);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, innerWidth, innerHeight);
  g.save();
  const wide = view.w > 380 * K,
    vx = wide ? OX : view.x,
    vw = wide ? 360 * K : view.w;
  g.beginPath();
  g.roundRect(vx, wide ? 52 : view.y - 20, vw, view.h - (wide ? 52 : -20), wide ? 20 : [0, 0, 22, 22]);
  g.clip();
  const j = still ? 0 : S.shake * K;
  g.translate(OX + (Math.random() - 0.5) * j, OY + (Math.random() - 0.5) * j);
  g.scale(K, K);
  scene.back(g, S, time);
  cast(g, S, time);
  scene.front?.(g, S, time);
  if (S.v.flood) water(g, mix(330, 214, S.v.flood), time);
  if (S.v.rain)
    for (let i = 0; i < 90; i++) {
      const y = ((spot(i, 3) * 700 + time * 620) % 700) - 400,
        x = spot(i, 4) * 400 - 10;
      A.line(g, [x, y, x - 5, y + 17], "rgba(190,225,255,.75)", 2.4);
    }
  /* a word about heat or darkness */
  for (const [k, c] of [
    [(S.v.glow ?? 0) * 0.28, "#ff8c32"],
    [(S.v.dim ?? 0) * 0.62, "#0c0828"],
  ] as [number, string][])
    if (k) {
      g.globalAlpha = k;
      g.fillStyle = c;
      g.fillRect(-400, -600, 1200, 1400);
      g.globalAlpha = 1;
    }
  for (const b of [S.hero, ...Object.values(S.others)])
    if (b.mood === "asleep" && !b.hide)
      for (let i = 0; i < 2; i++) {
        const q = (time * 0.45 + i / 2) % 1;
        g.globalAlpha = 1 - q;
        A.words(g, "z", b.x + b.face * -4 + 12 + q * 12, b.y - 62 - q * 26, 13 + q * 9, "#fff", 3);
        g.globalAlpha = 1;
      }
  for (const f of floats) {
    f.t += dt;
    if (f.t < 0) continue;
    g.globalAlpha = clamp(3 - f.t * 2.6, 0, 1);
    A.words(g, f.what, f.x + Math.sin(f.t * 5) * 3, f.y - f.t * 26, f.size, f.c, 4);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.15);
  const to = help > 1 && !film && mode === "play" && aim();
  if (to) bubble(to[1]);
  bits.draw(g, dt);
  g.restore();
  /* the line through the letters */
  if (path.length) {
    const p = path.flatMap((i) => spotOf(i));
    if (swiping && at) p.push(...at);
    A.line(g, p, "#23123b", 17);
    A.line(g, p, C.gold, 11);
  } else {
    g.beginPath();
    g.arc(wheel.x, wheel.y, wheel.r + 32, 0, 7);
    g.fillStyle = "rgba(255,255,255,.07)";
    g.fill();
  }
  if (finger) hand(finger[0], finger[1], finger[2]);
};
const hand = (x: number, y: number, down: number) => {
  g.save();
  g.translate(x, y + (1 - down) * 8);
  g.rotate(-0.35);
  g.scale(1.25, 1.25);
  A.curve(
    g,
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
    0,
    0,
    "#fff",
    3,
  );
  g.restore();
};

/* ---------- scenes and cards ---------- */
const setUp = (q: Scene) => {
  scene = q;
  S = begin(q, cue);
  film = null;
  queue = last = "";
  tries = help = marks = 0;
  spelled.clear();
  said = [];
  idle = 0;
  outAt = -1;
  floats = [];
  finger = null;
  thinking = false;
  bits.clear();
  $("wheel").innerHTML = [...q.letters].map((c, i) => `<button data-i="${i}">${c}</button>`).join("");
  $("hint").classList.remove("ready");
  size();
  shuffle();
  drop();
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "desk", "card", "ad"]) show(el, on.includes(el));
  for (const el of ["hint", "mix"]) show(el, !on.includes("ad"));
  if (on.includes("ad")) show("carry", false);
};
const go = (id: string) => {
  wake();
  mode = "play";
  setUp(levels.find((q) => q.id === id)!);
  only("hud", "desk");
  size();
  place();
  $("name").textContent = `${label(id)} ${scene.name}`;
  between.played(`${label(id)} ${scene.name}`, id);
  count();
  say(scene.intro, 60);
  paint();
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
  { word: "Scene" },
);
/** Leaving before the card is up must not lose the win, also not while he walks out. */
const keepWin = () => {
  if ((mode === "play" || mode === "list") && (S.out || leadsOut(scene, said))) win();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  only("menu");
  S.text = "";
  caption();
  list.paint(scene.id);
  tellMore(save, (n) => t("{n} new scenes are waiting!", { n }));
  tellUpdated(save, $("chapters"));
};
const win = () => {
  save.done[scene.id] = Math.max(save.done[scene.id] ?? 0, starsFor(found(), all().length));
  markWon(save, scene.id);
  store();
};
const small = (c: HTMLCanvasElement, w: string) => {
  c.width = 52 * 2.5;
  c.height = 46 * 2.5;
  const q = c.getContext("2d")!;
  q.setTransform(2.5, 0, 0, 2.5, 65, 58);
  icon(q, w);
};
/** The things of this scene: the found ones with a picture, the others with their length only. */
const things = () =>
  `<ul class="things">${all()
    .sort((a, b) => +knows(b) - +knows(a) || a.length - b.length)
    .map((w) =>
      knows(w)
        ? `<li><canvas data-w="${w}"></canvas>${w}</li>`
        : `<li class="no" aria-label="${t("Not found yet, {n} letters", { n: w.length })}"><i>?</i><span>${"<u></u>".repeat(w.length)}</span></li>`,
    )
    .join("")}</ul>`;
/** The buttons below the things stay where one sees them, and an arrow above them shows that there are more things. */
const foot = (buttons: string) => `<div class="foot">${buttons}</div>`;
const more = () => {
  const c = $("card");
  c.querySelector(".foot")?.classList.toggle("more", c.scrollTop + c.clientHeight < c.scrollHeight - 8);
};
$("card").addEventListener("scroll", more, { passive: true });
addEventListener("resize", more);
/* "More levels, please!" comes a moment later and makes it higher */
const grows = new ResizeObserver(more);
const stays = () => {
  more();
  grows.disconnect();
  grows.observe($("card").querySelector(".foot")!);
};
const fill = () => {
  for (const c of $("card").querySelectorAll<HTMLCanvasElement>("canvas")) small(c, c.dataset.w!);
};
const open = () => {
  if (mode !== "play" || S.out) return;
  mode = "list";
  drop();
  const n = found(),
    m = all().length,
    c = $("card");
  c.innerHTML = `<h2>${t("{n} of {all} things", { n, all: m })}</h2><p>${n === m ? t("He has had everything in his hands that these letters can make.") : t("Nearly everything these letters can make does something. Finding all of them is the third star.")}</p>${things()}${foot(`<button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Scenes")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`)}`;
  fill();
  $("on").onclick = shut;
  $("ag").onclick = () => go(scene.id);
  $("lv").onclick = menu;
  caption();
  show("card", true);
  c.scrollTop = 0;
  stays();
  $("on").focus({ preventScroll: true });
};
const shut = () => {
  wake();
  show("card", false);
  mode = "play";
  paint();
};
const finish = () => {
  win();
  mode = "over";
  drop();
  const c = $("card"),
    n = found(),
    m = all().length,
    got = starsFor(n, m),
    next = levels[levels.indexOf(scene) + 1],
    half = Math.ceil(m / 2);
  S.text = "";
  caption();
  c.innerHTML = `<div class="st big">${starRow(got)}</div><h2>${scene.won ?? t("He's out!")}</h2><p>${scene.done ? `${scene.done} ` : ""}${n === m ? t("And you found every single thing.") : n < half ? t("You found {n} of {all} things. With {half} it's two stars, with all of them three.", { n, all: m, half }) : t("You found {n} of {all} things. With all of them it's three stars.", { n, all: m })}</p>${things()}${foot(`${next ? `<button class="go" id="nx">${t("Next scene")}</button>` : ""}<div class="two"><button id="ag">${n === m ? t("Again") : t("Find the rest")}</button><button id="lv">${t("Scenes")}</button></div>`)}`;
  fill();
  if (next) $("nx").onclick = () => go(next.id);
  $("ag").onclick = () => go(scene.id);
  $("lv").onclick = menu;
  show("card", true);
  c.scrollTop = 0;
  stays();
  settle(c);
};

/* ---------- the fake ad ---------- */
const startAd = () => {
  mode = "ad";
  setUp(levels.find((q) => q.id === V.ad.scene)!);
  /* always the same wheel in the video */
  order = [...V.ad.order];
  only("ad", "desk");
  size();
  place();
  paint();
  caption();
  adT = 0;
  adStep = 0;
  $("cap").textContent = V.ad.title;
};
const adTick = (dt: number) => {
  if (film) {
    finger = [wheel.x + 40 + Math.sin(time * 3) * 6, wheel.y + 40, 0];
    adT = 0;
    return;
  }
  adT += dt;
  const a = V.ad.words[adStep],
    rest: [number, number] = [wheel.x + 40, wheel.y + 40];
  if (!a) {
    $("cap").textContent = V.ad.end;
    finger = null;
    if (adT > 1.8) yourTurn();
    return;
  }
  const start = adStep ? 0.5 : 1.5,
    each = 0.34,
    k = (adT - start) / each,
    used: number[] = [];
  for (const c of a[0]) used.push([...scene.letters].findIndex((q, i) => q === c && !used.includes(i)));
  const pts = used.map(spotOf);
  if (k < 0) {
    finger = [mix(rest[0], pts[0][0], clamp(adT / start, 0, 1)), mix(rest[1], pts[0][1], clamp(adT / start, 0, 1)), 0];
    return;
  }
  const n = Math.min(Math.floor(k), pts.length - 1),
    q = pts[Math.min(n + 1, pts.length - 1)],
    f = clamp(k - n, 0, 1);
  finger = [mix(pts[n][0], q[0], f), mix(pts[n][1], q[1], f), 1];
  at = [finger[0], finger[1]];
  if (path.length !== n + 1) {
    swiping = true;
    path = used.slice(0, n + 1);
    pluck(n);
    paint();
  }
  if (k > pts.length + 0.4) {
    $("cap").textContent = a[1];
    adStep++;
    spell(a[0]);
    adT = 0;
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  finger = null;
  film = null;
  drop();
  mode = "over";
  S.text = "";
  caption();
  only("card");
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Swipe letters into a word, and he uses whatever it is. Wrong words are welcome: most of them do something.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Scenes")}</button></div>`;
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
/** The nearest letter, or -1. `any`: also the empty place. */
const letterAt = (x: number, y: number, far: number, any = false): number => {
  let best = -1,
    d = far;
  for (let i = 0; i < (any ? scene.letters : have()).length; i++) {
    const [a, b] = spotOf(i),
      q = Math.hypot(x - a, y - b);
    if (q < d) [d, best] = [q, i];
  }
  return best;
};
let down: { id: number; first: number; moved: boolean } | null = null;
const playing = () => mode === "play" && !S.out;
const add = (i: number, before = path) => {
  typed = false;
  path = [...before, i];
  pluck(path.length - 1);
  paint();
};
$("wheel").addEventListener("pointerdown", (e) => {
  wake();
  if (!playing() || down) return;
  const i = letterAt(e.clientX, e.clientY, 40, true);
  if (i < 0) return;
  e.preventDefault();
  if (i >= have().length) {
    missing();
    return;
  }
  down = { id: e.pointerId, first: i, moved: false };
  at = [e.clientX, e.clientY];
  idle = 0;
});
addEventListener("pointermove", (e) => {
  if (!down || e.pointerId !== down.id || !playing()) return;
  const [ax, ay] = at ?? [e.clientX, e.clientY],
    n = Math.ceil(Math.hypot(e.clientX - ax, e.clientY - ay) / 8) || 1;
  /* a quick finger is seen only now and then: nothing on its way gets lost */
  for (let k = 1; k <= n; k++) moved(mix(ax, e.clientX, k / n), mix(ay, e.clientY, k / n));
});
const moved = (x: number, y: number) => {
  if (!down) return;
  at = [x, y];
  /* seven letters are so close that the way from one to the next but one brushes the one between */
  const i = letterAt(x, y, scene.letters.length > 6 ? 21 : 29);
  if (!down.moved) {
    const [a, b] = spotOf(down.first);
    if (Math.hypot(x - a, y - b) < 34 && (i < 0 || i === down.first)) return;
    /* now it is a swipe: it starts a new word */
    down.moved = true;
    swiping = true;
    path = [];
    near.clear();
    add(down.first);
  }
  if (i < 0) return;
  if (i === path[path.length - 2]) {
    path.pop();
    paint();
  } else if (!path.includes(i)) {
    near.delete(i);
    add(i);
  }
  const [a, b] = spotOf(i);
  near.set(i, Math.min(near.get(i) ?? 99, Math.hypot(x - a, y - b)));
};
/** The letters a swipe means. When they make no word, but do without the one or two that it only brushed, those are left out. */
const meant = (): number[] => {
  const text = (p: number[]) => p.map((i) => scene.letters[i]).join(""),
    fine = (p: number[]) => p.length > 1 && real(text(p));
  if (fine(path)) return path;
  const brushed = path.slice(1, -1).filter((i) => (near.get(i) ?? 0) > 9),
    less = [...brushed.map((i) => [i]), ...brushed.flatMap((i, k) => brushed.slice(k + 1).map((j) => [i, j]))]
      .map((out) => path.filter((i) => !out.includes(i)))
      .find(fine);
  return less ?? path;
};
addEventListener("pointerup", (e) => {
  if (!down || e.pointerId !== down.id) return;
  const d = down;
  down = null;
  at = null;
  if (!playing()) return;
  if (d.moved) {
    swiping = false;
    path = meant();
    submit();
  } else tap(d.first);
});
addEventListener("pointercancel", () => {
  if (down) drop();
  down = null;
});
/** Somebody taps on the empty place. */
const missing = () => {
  play("no");
  if (!film) say(scene.late!, 4, true);
};
/** One letter after the other, for whoever doesn't like to swipe. */
const tap = (i: number) => {
  swiping = false;
  if (path[path.length - 1] === i) {
    path.pop();
    paint();
  } else if (!path.includes(i)) add(i);
};
$("wheel").addEventListener("click", (e) => {
  /* from the keyboard or a screen reader: no pointer was there before */
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
  if (b && !e.detail && playing()) +b.dataset.i! < have().length ? tap(+b.dataset.i!) : missing();
});
$("word").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b || !playing()) return;
  wake();
  if (b.className === "ok") submit();
  else {
    path.pop();
    paint();
  }
});
addEventListener("keydown", (e) => {
  const k = e.key;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === "Escape") {
    if (mode === "play") path.length ? drop() : open();
    else if (mode === "list") shut();
    else if (mode === "over") menu();
    return;
  }
  if (!playing()) return;
  if (/^\p{L}$/u.test(k)) {
    wake();
    /* a key that is held down doesn't go back and forth between two near letters */
    if (e.repeat && V.near) return;
    const next = press(k, path, have());
    if (next) {
      /* Enter shall take the word now, and not press the button that was used last */
      (document.activeElement as HTMLElement | null)?.blur();
      swiping = false;
      idle = 0;
      add(next.pop()!, next);
      typed = true;
    } else play("no");
  } else if (k === "Backspace") {
    path.pop();
    paint();
  } else if (k === "Enter" && path.length > 1 && !(e.target as HTMLElement).closest?.("button")) submit();
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", menu);
button("count", open);
button("carry", () => {
  if (!playing()) return;
  drop();
  if (film) queue = CARRIED;
  else spell(CARRIED);
});
button("mix", () => {
  if (!playing()) return;
  play("whoosh");
  drop();
  shuffle();
});
button("hint", () => {
  if (playing() && !film) helpNext();
});
button("skip", yourTurn);
button("watch", startAd);
addEventListener("resize", () => {
  size();
  place();
});

/* ---------- loop ---------- */
const tick = (dt: number) => {
  if (mode === "ad") adTick(dt);
  const runs = mode === "play" || mode === "ad" || (mode === "over" && !!film);
  if (runs && film) {
    /* whoever already spells the next word doesn't want to wait */
    const n = (queue || path.length) && mode === "play" ? 4 : 1,
      /* the film in the ad is a bit faster */
      step = Math.min(dt, 0.05) * (mode === "ad" ? 1.4 : 1);
    const had = have(),
      held = his();
    for (let i = 0; i < n && film; i++) if (film.next(step).done) after();
    /* the missing letter is on the wheel as soon as he has it */
    if (have() !== had) paint();
    /* and what he swapped is in the frame at once */
    if (his() !== held) hold();
  }
  if (S.text && S.textT > 0 && mode !== "list" && (S.textT -= dt) <= 0 && !film) S.text = "";
  if (!S.text) thinking = false;
  if (mode === "play") {
    caption();
    if (!film && !S.out) {
      idle += dt;
      if (idle > 25 && !help && aim()) $("hint").classList.add("ready");
      if (idle > 50 && !help) helpNext(true);
    }
    if (outAt >= 0 && (outAt += dt) > 1) {
      outAt = -1;
      finish();
    }
  }
  mood.on = mode !== "list" && !document.hidden;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
const start = async () => {
  save = saved(V.save, save);
  await fonts();
  setUp(levels[0]);
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "list") shut();
    else menu();
    return true;
  },
  spell: {
    get stage() {
      return S;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get scene() {
      return scene;
    },
    get busy() {
      return !!film;
    },
    get help() {
      return help;
    },
    go,
    menu,
    tick,
    levels,
    makes,
    /** Where a letter is on the screen. */
    at: spotOf,
    inView,
  },
});
start();
