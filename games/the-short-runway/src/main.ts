// The short runway: the finger, the cards and the list of flights. What the plane does is in rules.ts, what it looks like in scene.ts.
import {
  $,
  chaptersOf,
  fonts,
  frames,
  keep,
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
import { chapters, levels } from "./levels";
import { begin, canStart, short, starsFor, STEP, step, tank, type Event, type Flight, type Plane } from "./rules";
import { aim, drawMap, drawScene, eye, newLook, X, Y, type Look } from "./scene";
import { air, listen, play, wake } from "./sound";
import { RULES, title, whyLost } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "ready" | "run" | "over" | "pause" | "ad";
interface Save {
  /** Stars, 1 to 3. */
  done: Record<string, number>;
  seen: boolean;
  as?: Record<string, string>;
}
let save: Save = { done: {}, seen: false },
  flight: Flight = levels[0],
  p: Plane = begin(flight),
  look: Look = newLook(),
  mode: Mode = "menu",
  was: Mode = "run",
  late = 0,
  told = 0,
  /** Lost in a row on this flight. */
  losses = 0,
  /** The plane as it stood at the last stop, and its way until there: one may go on from here. */
  kept: { p: Plane; trail: number[] } | null = null,
  finger = -1,
  key = false,
  after: (() => void) | null = null,
  wait = 0,
  adT = 0;
const store = () => keep("runway", JSON.stringify(save)),
  bits = makeBits();

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    w = innerWidth,
    h = innerHeight,
    flat = h < 540 && w > h,
    low = px("--sab"),
    mh = flat ? 44 : 66;
  document.body.classList.toggle("flat", flat);
  eye.dpr = Math.min(2, between.dots());
  eye.w = w;
  eye.h = h;
  const mw = Math.min(w - 20, 620);
  eye.map = { x: (w - mw) / 2, y: h - low - mh - 10, w: mw, h: mh };
  eye.base = eye.map.y - (flat ? 16 : 34);
  eye.s = Math.min(w / 390, Math.max(flat ? 0.72 : 0.8, (eye.base - 120) / 420));
  eye.left = Math.min(w * 0.24, 190);
  cv.width = Math.round(w * eye.dpr);
  cv.height = Math.round(h * eye.dpr);
  aim(flight, p, -1);
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "say", "begin"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const say = (what: string, sec = 5) => {
  $("say").textContent = what;
  $("say").classList.remove("off");
  show("say", true);
  told = sec;
};
const hud = () => {
  const v = Math.round(p.v);
  $("v").textContent = figures(v);
  $("speed").dataset.is = v < 72 ? "slow" : v < 112 ? "good" : v < 138 ? "fast" : "wild";
  $("needle").style.left = `${Math.min(100, Math.max(0, ((p.v - 40) / 160) * 100)).toFixed(1)}%`;
  $("fuel").style.transform = `scaleX(${(tank(flight) ? p.petrol / tank(flight) : 0).toFixed(3)})`;
};

/* ---------- a flight ---------- */
const reset = () => {
  p = begin(flight);
  look = newLook();
  bits.clear();
  late = 0;
  after = null;
  finger = -1;
  key = false;
  air.fly = false;
};
const start = (id: string, tip = false) => {
  const l = levels.find((q) => q.id === id) ?? levels[0];
  if (l !== flight) losses = 0;
  flight = l;
  kept = null;
  reset();
  look.tip = tip;
  mode = "ready";
  only("hud", "say", "begin");
  $("name").textContent = `${figures(list.label(l.id))} ${t(l.name)}`;
  $("tank").classList.toggle("none", !tank(l));
  say(t(tip ? l.key : l.say), 1e9);
  between.played(`${figures(list.label(l.id))} ${t(l.name)}`, l.id);
  size();
  hud();
};
/** Stands at a stop with the post in: nothing hurries. */
const standing = () => p.on >= 0 && !p.over && p.had[p.on] && p.v <= 0;
/** Once more from the last stop, as everything was there. */
const again = () => {
  const { id, name } = flight,
    k = kept!,
    { tip } = look;
  reset();
  p = structuredClone(k.p);
  look.trail = [...k.trail];
  look.tip = tip;
  only("hud", "say");
  between.played(`${figures(list.label(id))} ${t(name)}`, id);
  size();
  hud();
  mode = "run";
  air.fly = true;
  say(t("Hold when you want to start."), 4);
};
const go = () => {
  if (mode !== "ready") return;
  mode = "run";
  air.fly = true;
  show("begin", false);
  told = 3;
};
const puff = (n: number, c: string, r = 7, dx = 0) => {
  for (let i = 0; i < n; i++)
    look.puffs.push({
      x: p.x + dx + (Math.random() - 0.5) * 26,
      h: p.h + Math.random() * 14,
      t: -Math.random() * 0.2,
      c,
      r: r * (0.6 + Math.random()),
    });
};
const shown = (e: Event) => {
  const x = X(p.x),
    y = Y(p.h + 8);
  if (e === "ring") {
    const i = flight.rings.findLastIndex((r, i) => p.got[i] && r.x <= p.x);
    look.took[i] = look.t;
    bits.burst(x, y, 14, ["#ffe36b", "#fff", "#ff9d0b"], 170, 200, 3.6, 0.7, 1);
    play("ring");
  } else if (e === "miss") play("miss");
  else if (e === "hop") {
    puff(4, "#efe6d0");
    play("hop");
  } else if (e === "wheels") {
    puff(6, "#efe6d0");
    play("wheels");
  } else if (e === "stop") {
    look.load = look.t;
    play("post");
    say(
      t(
        flight.runways[p.on].pump
          ? "The tank is full. Hold when you want to start."
          : "The post is in. Hold when you want to start.",
      ),
      4,
    );
  } else if (e === "up") {
    puff(5, "#efe6d0");
    play("hop");
  } else if (e === "stall") play("stall");
  else if (e === "empty") {
    play("empty");
    puff(5, "#5b5478", 5, -18);
    if (mode === "run") say(t("The petrol is gone."), 1.8);
  } else if (e !== "landed") {
    look.crash = 1;
    look.shake = still || e === "gone" || e === "forgot" ? 0 : 9;
    if (e === "past") {
      play("hay");
      bits.burst(x + 14, y, 40, ["#eec14e", "#d9a62e", "#fff0a8"], 260, 420, 5, 1.1, 2);
    } else if (e === "water") {
      play("splash");
      bits.burst(x, y, 34, ["#bfe6fa", "#fff", "#6bb9da"], 260, 480, 4, 0.9);
    } else if (e === "storm") {
      play("thunder");
      bits.burst(x, y, 22, ["#ffe36b", "#fff"], 240, 200, 4, 0.6, 1);
    } else if (e === "geese") {
      play("honk");
      bits.burst(x, y, 30, ["#fff", "#e3e6f0"], 200, 120, 4, 1.4, 2);
    } else if (e === "forgot") play("miss");
    else if (e !== "gone") {
      play("crash");
      puff(10, "#cfc6b4", 9);
      bits.burst(x, y, 18, ["#e2364a", "#fff6df", "#7a4a36"], 240, 420, 4, 0.9, 2);
    }
  }
};
const fly = (dt: number) => {
  p.hold = finger >= 0 || key;
  late += dt;
  while (late >= STEP && !p.over) {
    late -= STEP;
    for (const e of step(p, flight)) shown(e);
    const q = look.trail;
    if (!q.length || p.x - q[q.length - 3] > 7) q.push(p.x, p.h, p.v);
    if (p.v <= 0 && p.on >= 0 && p.had[p.on] && kept?.p.on !== p.on && canStart(p, flight))
      kept = { p: structuredClone(p), trail: [...q] };
  }
  air.v = p.v;
  air.burn = p.hold && p.petrol > 0 && (p.on < 0 || p.ready);
  if (p.over) air.fly = false;
};
const runOn = (dt: number) => {
  fly(dt);
  hud();
  if (p.over) over();
};
/** The last flight, and the one that used to be. */
const END: Record<string, string> = {
  light: "The keeper has read the letter twice. It is from his mother. You may keep the plane.",
  round: "They heard the engine long before they saw you, and put the kettle on. Nobody flies back today.",
};
/** The map with the way flown, for a card. */
const paper = () => {
  const c = $("way") as HTMLCanvasElement,
    w = c.clientWidth || 300,
    h = 118;
  c.width = w * eye.dpr;
  c.height = h * eye.dpr;
  const q = c.getContext("2d")!;
  q.scale(eye.dpr, eye.dpr);
  drawMap(q, flight, p, look, { x: 2, y: 2, w: w - 4, h: h - 4 }, 3);
};
const LEGEND = `<p class="legend"><i class="slow"></i>${t("slow")} <i class="good"></i>${t("good")} <i class="fast"></i>${t("fast")} <i class="wild"></i>${t("very fast")}</p>`;
const over = () => {
  mode = "over";
  show("say", false);
  if (p.over !== "landed") {
    losses++;
    between.lost();
    wait = 1.1;
    after = () => {
      card(
        `<h2>${title(p, flight)}</h2><canvas id="way" height="118" aria-label="${t("The map with your way on it")}"></canvas>${LEGEND}<p>${whyLost(p, flight)}</p>${losses > 1 ? `<p class="tip">${t("<b>Tip:</b> {tip}", { tip: t(flight.key) })}</p>` : ""}${kept ? `<button class="go" id="fs">${t("On from the last stop")}</button><div class="two"><button id="ag">${t("From the start")}</button>` : `<button class="go" id="ag">${t("Again")}</button><div class="two">`}${losses > 1 ? `<button id="tp">${t("Show the tip on the map")}</button>` : ""}<button id="lv">${t("Flights")}</button></div>`,
      );
      look.tip = losses > 1;
      paper();
      $("ag").onclick = () => start(flight.id);
      if (kept) $("fs").onclick = again;
      if (losses > 1) $("tp").onclick = () => start(flight.id, true);
      $("lv").onclick = menu;
      settle($("card"));
    };
    return;
  }
  losses = 0;
  play("won");
  wait = 1;
  const n = starsFor(p, flight),
    i = levels.indexOf(flight),
    to = levels[i + 1],
    rings = p.got.filter(Boolean).length,
    end = END[flight.id];
  for (let k = 0; k < 4; k++)
    bits.burst(eye.w * (0.2 + k * 0.2), eye.h * 0.35, 14, ["#ffe36b", "#7fd0ff", "#fff", "#ff7a2b"], 180, 260, 4, 1, 1);
  save.done[flight.id] = Math.max(save.done[flight.id] || 0, n);
  markWon(save, flight.id);
  store();
  const line = short(p, flight);
  after = () => {
    card(
      `<div class="st big">${starRow(n)}</div><h2>${t(end ? "The post is there!" : "Down, and in one piece!")}</h2><canvas id="way" height="118" aria-label="${t("The map with your way on it")}"></canvas>${LEGEND}<ul class="ticks"><li class="on">${t("Landed")}</li><li class="${rings === p.got.length ? "on" : ""}">${t("Rings: {n} of {all}", { n: rings, all: p.got.length })}</li><li class="${line ? "on" : ""}">${t(line ? "Stopped before the white line" : "Rolled over the white line")}</li></ul>${end ? `<p>${t(end)}</p>` : ""}${to ? `<button class="go" id="nx">${t("Next")}</button>` : `<button class="go" id="lv">${t("Flights")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="lv">${t("Flights")}</button>` : ""}</div>`,
    );
    paper();
    if (to) $("nx").onclick = () => start(to.id);
    $("ag").onclick = () => start(flight.id);
    $("lv").onclick = menu;
    settle($("card"));
  };
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  show("begin", false);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};

/* ---------- the finger ---------- */
const playing = () => mode === "ready" || mode === "run";
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "over" && after) {
    wait = Math.min(wait, 0.15);
    return;
  }
  if (!playing()) return;
  finger = e.pointerId;
  go();
});
const up = (e: PointerEvent) => {
  if (e.pointerId === finger) finger = -1;
};
addEventListener("pointerup", up);
addEventListener("pointercancel", up);
addEventListener("blur", () => {
  finger = -1;
  key = false;
});
cv.addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------- pause and tip ---------- */
const pause = (tip = false) => {
  if (!playing()) return;
  was = mode;
  mode = "pause";
  finger = -1;
  key = false;
  air.fly = false;
  const had = look.tip;
  look.tip ||= tip;
  card(
    `<h2>${tip ? t("A tip") : t(flight.name)}</h2><canvas id="way" height="118" aria-label="${t("The map of this flight")}"></canvas><p>${t(tip ? flight.key : flight.say)}</p>${RULES(flight)}<button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Flights")}</button><button data-all>${t("All games")}</button></div>`,
  );
  paper();
  if (!tip) look.tip = had;
  $("on").onclick = resume;
  $("ag").onclick = () => start(flight.id, look.tip);
  $("lv").onclick = menu;
};
/** After a pause the plane waits for the finger. */
const resume = () => {
  wake();
  show("card", false);
  if (standing() && was === "run") {
    mode = "run";
    air.fly = true;
    return say(t("Hold when you want to start."), 4);
  }
  show("begin", true);
  mode = "ready";
  if (was === "ready") return;
  told = 0;
  $("say").classList.add("off");
};

/* ---------- the list ---------- */
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, { name: l.name }])),
  () => save.done,
  null,
  (id) => {
    wake();
    start(id);
  },
  { word: "Flight" },
);
const menu = () => {
  mode = "menu";
  after = null;
  air.fly = false;
  only("menu");
  list.paint(flight.id);
  tellMore(save, (n) => t("{n} new flights are waiting!", { n }));
  tellUpdated(save, $("chapters"));
};

/* ---------- the fake ad: whoever plays it lets go too late, and holds too late ---------- */
const AD: Flight = {
    ...levels[0],
    id: "ad",
    say: "",
    key: "",
    start: { h: 190, v: 110 },
    land: [
      [0, 40],
      [500, 20],
      [800, 0],
      [2600, 0],
    ],
    rings: [
      { x: 300, h: 170 },
      { x: 560, h: 230 },
      { x: 800, h: 120 },
    ],
    runways: [{ from: 1000, to: 1130, line: 1090, h: 0 }],
    tip: [[0, 190]],
  },
  /** From, until: the finger is down. */
  AD_HOLDS = [
    [0.9, 1.7],
    [2.5, 3.4],
    [5.2, 5.75],
    [6.6, 6.9],
  ],
  AD_SAYS: { at: number; cap: string }[] = [
    { at: 0, cap: "99% can't land this plane!" },
    { at: 2.2, cap: "The RINGS! Get the RINGS!" },
    { at: 4.2, cap: "So close..." },
    { at: 5.8, cap: "Now land it. EASY!" },
    { at: 7.2, cap: "SLOW DOWN!!!" },
  ];
const startAd = () => {
  flight = AD;
  reset();
  mode = "ad";
  adT = 0;
  wait = 0;
  only("ad");
  size();
};
const adTick = (dt: number) => {
  adT += dt;
  key = AD_HOLDS.some(([a, b]) => adT > a && adT < b);
  fly(dt);
  air.fly = false;
  const cap = p.over ? t("NOOOOO!") : t([...AD_SAYS].reverse().find((q) => adT >= q.at)!.cap);
  if ($("cap").textContent !== cap) $("cap").textContent = cap;
  if (p.over && (wait += dt) > 2) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  after = null;
  key = false;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. One finger, one small plane, and always a little too little runway. The same flight at every try, nothing to buy, and no luck.")}</p><button class="go" id="st">${t("Fly it better")}</button><div class="two"><button id="lv">${t("Flights")}</button></div>`,
  );
  $("st").onclick = () => {
    wake();
    start(levels[0].id);
  };
  $("lv").onclick = menu;
};

/* ---------- a picture ---------- */
const tick = (dt: number) => {
  if (mode === "menu") return listen();
  if (told > 0 && mode === "run" && (told -= dt) <= 0) $("say").classList.add("off");
  if (mode === "run") runOn(dt);
  else if (mode === "ad") adTick(dt);
  else if (mode === "over" && after && (wait -= dt) <= 0) {
    const a = after;
    after = null;
    a();
  }
  listen();
  aim(flight, p, dt);
  g.setTransform(eye.dpr, 0, 0, eye.dpr, 0, 0);
  drawScene(g, flight, p, look, mode === "pause" ? 0 : dt, mode !== "ad");
  bits.draw(g, dt);
};

/* ---------- buttons and keys ---------- */
$("home").onclick = () => pause();
$("hint").onclick = () => {
  wake();
  pause(true);
};
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
const HOLD = [" ", "ArrowUp", "w"];
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (playing()) pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (!playing()) return;
  if (e.key === "p") return pause();
  if (e.key === "h") return pause(true);
  if (!HOLD.includes(e.key) || (e.target as HTMLElement).closest?.("button")) return;
  e.preventDefault();
  if (e.repeat) return;
  key = true;
  wake();
  go();
});
addEventListener("keyup", (e) => {
  if (HOLD.includes(e.key)) key = false;
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "run") pause();
});
/** A test that brings its own time sets this. */
const clock = { own: false };
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (playing()) pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  runway: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get flight() {
      return flight;
    },
    get plane() {
      return p;
    },
    get look() {
      return look;
    },
    clock,
    levels,
    start,
    menu,
    tick,
    /** For the picture on the tile: closer, and without the map. */
    photo: (s: number) => {
      eye.s = s;
      eye.base = eye.h * 0.8;
      eye.left = eye.w * 0.34;
      drawScene(g, flight, p, look, 0, false);
    },
  },
});
save = saved("runway", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames((dt) => clock.own || tick(dt));
});
