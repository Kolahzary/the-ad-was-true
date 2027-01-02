// The last chest: the thumb that steers, the numbers on the screen, the cards, the list of nights and the fake ad. Rules in rules.ts, picture in world.ts.
import {
  $,
  chaptersOf,
  figures,
  fingers,
  fonts,
  frames,
  levelList,
  settle,
  show,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as snd from "../../mind-the-gap/src/sound";
import { AD, chapters, levels } from "./levels";
import { DT, left, offers, stars, start as begin, step, type Game, type Level, type Why } from "./rules";
import { load, store } from "./save";
import { T, fit as fitStage, quality, seen } from "./stage";
import * as world from "./world";

/** over: the moment between the end and the card. */
type Mode = "menu" | "play" | "over" | "pause" | "ad";
let mode: Mode = "menu",
  level: Level = levels[0],
  g: Game = begin(level),
  rest = 0,
  wait = 0,
  after: (() => void) | null = null,
  loaded = false,
  then: () => void = () => {},
  losses = 0,
  talk = 0,
  near = 0,
  partied = 0,
  shown = "",
  adTime = 0;
const told = new Set<string>(),
  save = load(),
  only = (...on: string[]) => {
    for (const el of ["menu", "hud", "card", "ad", "say", "life", "left"]) show(el, on.includes(el));
    show("cv", !on.includes("menu"));
  },
  say = (html: string, seconds = 0) => {
    $("say").innerHTML = html;
    show("say", !!html);
    talk = seconds;
  },
  /** Something is said only once a night. */
  once = (k: string, html: string, seconds: number) => {
    if (told.has(k)) return;
    told.add(k);
    say(html, seconds);
  },
  card = (html: string, low = false) => {
    const c = $("card");
    c.innerHTML = html;
    c.classList.toggle("low", low);
    show("card", true);
    c.scrollTop = 0;
    c.querySelector<HTMLElement>(".go")?.focus({ preventScroll: true });
  };

/* ---------- a night ---------- */
const nightOf = (l: Level) =>
  Math.max(
    0,
    levels.findIndex((q) => q.id === l.id),
  ) % 4;
const start = (id: string, again = false) => {
  const l = levels.find((q) => q.id === id) ?? levels[0];
  if (!loaded) {
    /* the pictures are still on their way */
    then = () => start(id);
    only();
    show("wait", true);
    return;
  }
  if (l !== level) losses = 0;
  level = l;
  g = begin(l);
  world.village(nightOf(l));
  world.start(g);
  rest = wait = partied = 0;
  shown = "";
  after = null;
  told.clear();
  drop();
  keys.clear();
  mode = "play";
  only("hud", "life", "left");
  fit();
  hud();
  snd.play("shout", 0.8);
  say(`<b>${figures(list.label(l.id))} ${t(l.name)}</b>${t(l.hint)}`, 7);
  if (again) between.tried(l.id);
  else between.played(`${figures(list.label(l.id))} ${t(l.name)}`, l.id);
};
const over = () => {
  mode = "over";
  g.air = [];
  drop();
  g.go = { x: 0, z: 0 };
  say("");
  show("left", false);
  snd.hush(0.8);
  const won = g.over === "won";
  snd.play(won ? "won" : "lost", 0.85);
  wait = won ? 1.6 : 1.3;
  if (!won) {
    losses++;
    between.lost();
    after = lostCard;
    return;
  }
  /* now, not with the card: whoever leaves before that has won too */
  losses = 0;
  save.done[level.id] = Math.max(save.done[level.id] ?? 0, stars(g));
  save.seen = true;
  markWon(save, level.id);
  store(save);
  after = wonCard;
};
const WHY: Record<Why, () => string> = {
  purse: () => t("There was still gold in your purse. It helps nobody there: hire more neighbours."),
  fast: () => t("Those who run emptied it. Crossbows stop them, a catapult is too slow."),
  ladder: () => t("They came over the ladder. Put crossbows where it ends, and stand there yourself."),
  side: () => t("Nearly all of it went out on one side. Somebody has to watch that one, too."),
  shield: () =>
    t("Too many bolts hit a shield. From the side or from behind they go through, and a catapult always does."),
  coins: () => t("Too much gold stayed on the road. Fetch it, and hire neighbours for the empty places."),
  chest: () => t("Too many got through to it. Try other places, or other neighbours."),
};
const lostCard = () => {
  card(
    `<h2>${t("The chest is empty")}</h2><p>${WHY[g.why || "chest"]()}</p>${level.tip || losses > 1 ? `<p class="tip">${t("<b>Tip:</b> {tip}", { tip: t(level.tip ?? level.hint) })}</p>` : ""}<button class="go" id="ag">${t("Again")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`,
  );
  $("ag").onclick = () => {
    snd.wake();
    start(level.id, true);
  };
  $("lv").onclick = menu;
  settle($("card"));
};
/** What gets its light back with each night of a village. */
const LIT = [
  () => t("There is light in the first house again."),
  () => t("There is light in the second house again."),
  () => t("There is light in the third house again."),
  () => t("The whole village has light again."),
];
const wonCard = () => {
  const n = stars(g),
    to = levels[levels.indexOf(level) + 1],
    more =
      g.chest < g.l.chest * 0.75
        ? t("One more star for a chest that is nearly full.")
        : g.purse < g.l.rich
          ? t("One more star for {n} gold brought home.", { n: g.l.rich })
          : "";
  card(
    `<div class="st big">${starRow(n)}</div><h2>${to ? t("The chest is safe!") : t("The sun rises!")}</h2><p>${t("You bring home {n} gold.", { n: g.purse })} ${LIT[nightOf(level)]()}</p>${more ? `<p class="tip">${more}</p>` : ""}${to ? `<button class="go" id="nx">${t("Next night")}</button>` : `<button class="go" id="lv">${t("Nights")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="lv">${t("Nights")}</button>` : ""}</div>`,
    true,
  );
  if (to)
    $("nx").onclick = () => {
      snd.wake();
      start(to.id);
    };
  $("ag").onclick = () => {
    snd.wake();
    start(level.id);
  };
  $("lv").onclick = menu;
  settle($("card"));
};
const hud = () => {
  const now = [g.purse, g.chest, g.phase, left(g)].join();
  if (now === shown) return;
  shown = now;
  $("coins").textContent = figures(g.purse);
  $("life").textContent = figures(Math.ceil(g.chest));
  $("life").classList.toggle("low", g.chest < g.l.chest * 0.35);
  show("life", g.phase === "fight" && mode !== "ad");
  $("gone").style.width = `${100 * Math.min(1, left(g) / g.l.men)}%`;
};
/** What to do next, in a few words, and only when it is new. */
const hints = () => {
  const has = (k: string) => g.ev.some((e) => e.k === k),
    early = levels.indexOf(level) < 3;
  if (has("hired") && level === levels[0])
    once("shoot", t("He shoots when he stands still. Whoever is hit drops his sack."), 5);
  else if (has("grab")) once("grab", t("They are at the chest! Stop them before they are away with the gold."), 4.5);
  else if (has("runs")) once("runs", t("Somebody is in a hurry!"), 3);
  else if (has("ladder")) once("ladder", t("There they come over the ladder!"), 3);
  else if (has("clang") && level.id === "shield") once("clang", t("The bolts bounce off. Shoot from the side!"), 4);
  else if (has("back")) once("back", t("What they took goes back into the chest."), 3.5);
  else if (early && g.phase === "fight" && g.coins.length > 35 && world.front(g) > 5)
    once("coins", t("Fetch the gold and hire more of them."), 4);
  const bitten = g.ev.find((e) => e.k === "caught");
  if (bitten?.k === "caught")
    say(bitten.n ? t("One of them had his hand in your purse!") : t("There are too many of them!"), 2.6);
  if (has("rush")) say(t("They run!"), 2.5);
  if (has("flee")) say(t("They give up!"), 2.5);
  if (has("fetch")) say(t("Bring the gold home!"), 3);
};
const RULES = () =>
  `<ul><li>${t("<b>Hire</b> neighbours: stand still inside a stone ring.")}</li><li>${t("<b>Shoot</b>: he does it himself when he stands still.")}</li><li>${t("<b>Gold</b> lies where somebody was hit. Fetch it before others pick it up.")}</li><li>${t("<b>The chest</b> must not be empty. Whoever has gold from it can still be stopped.")}</li></ul>`;
const pause = () => {
  if (mode !== "play") return;
  mode = "pause";
  drop();
  say("");
  snd.hush(0.1);
  card(
    `<h2>${t(level.name)}</h2><p>${t(level.hint)}</p>${RULES()}<button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Nights")}</button><button data-all>${t("All games")}</button></div>`,
  );
  /* the thumb was still steering: a tap meant for the road presses nothing */
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(level.id, true);
  $("lv").onclick = menu;
};
const resume = () => {
  snd.wake();
  show("card", false);
  mode = "play";
};

/* ---------- the list ---------- */
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, { name: l.name }])),
  () => save.done,
  null,
  (id) => {
    snd.wake();
    start(id);
  },
);
const menu = () => {
  mode = "menu";
  after = null;
  drop();
  then = () => {};
  snd.hush(0.1);
  show("wait", false);
  only("menu");
  list.paint(level.id);
  tellUpdated(save, $("chapters"));
};

/* ---------- the fake ad: he hires nobody and keeps his gold ---------- */
const adSays = () =>
  g.over
    ? t("NOOOOO!")
    : adTime < 2
      ? t("Only 1% can save the LAST CHEST!")
      : adTime < 4.5
        ? t("Look, I have SO much gold!")
        : g.chest > 60
          ? t("Helpers? I do it ALONE!")
          : t("Hey! That is MY chest!");
const startAd = () => {
  if (!loaded) {
    then = startAd;
    only();
    show("wait", true);
    return;
  }
  only("ad");
  level = AD;
  g = begin(AD);
  world.village(0);
  world.start(g);
  fit();
  rest = adTime = wait = 0;
  shown = "";
  mode = "ad";
};
/** He runs in circles around the empty rings, and looks the other way when they come. */
const adSteers = () => {
  const a = adTime * 2.1,
    to = { x: 0.6 + Math.cos(a) * 1.1, z: -3.4 + Math.sin(a) * 1.9 },
    d = Math.hypot(to.x - g.hero.x, to.z - g.hero.z) || 1,
    stops = adTime % 3 > 2.1;
  g.go = stops ? { x: 0, z: 0 } : { x: (to.x - g.hero.x) / d, z: (to.z - g.hero.z) / d };
};
const yourTurn = () => {
  save.seen = true;
  store(save);
  mode = "over";
  after = null;
  then = () => {};
  show("wait", false);
  only();
  snd.hush();
  level = levels[0];
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Where your neighbours stand decides the night, and there is nothing to buy with real money.")}</p><button class="go" id="st">${t("Do it better")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`,
  );
  $("st").onclick = () => {
    snd.wake();
    start(levels[0].id);
  };
  $("lv").onclick = menu;
};

/* ---------- the thumb: where it goes down is the middle, and that comes along ---------- */
let stick: { id: number; x: number; y: number; px: number; py: number } | null = null;
const keys = new Set<string>(),
  cv = $("cv"),
  FAR = 52,
  KEY: Record<string, [number, number]> = {
    ArrowRight: [1, 0],
    d: [1, 0],
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    ArrowDown: [0, 1],
    s: [0, 1],
    ArrowUp: [0, -1],
    w: [0, -1],
  };
const steer = () => {
  let x = 0,
    z = 0;
  if (stick) {
    x = (stick.px - stick.x) / FAR;
    /* seen at a slant, a way up the screen is longer than it looks */
    z = (stick.py - stick.y) / FAR / 0.81;
    const l = Math.hypot(x, z),
      k = l < 0.16 ? 0 : Math.min(1, l * 1.35) / l;
    x *= k;
    z *= k;
  } else {
    for (const k of keys) {
      x += KEY[k][0];
      z += KEY[k][1];
    }
    const l = Math.hypot(x, z) || 1;
    x /= l;
    z /= l;
  }
  g.go = { x, z };
};
const thumb = () => {
  show("stick", !!stick);
  if (!stick) return;
  $("stick").style.transform = `translate(${stick.x}px,${stick.y}px)`;
  ($("stick").firstElementChild as HTMLElement).style.transform =
    `translate(${stick.px - stick.x}px,${stick.py - stick.y}px)`;
};
const drawing = fingers(cv);
const drop = () => {
  stick = null;
  thumb();
};
cv.addEventListener("pointerdown", (e) => {
  snd.wake();
  if (mode === "over" && after) wait = Math.min(wait, 0.4);
  if (mode !== "play" || stick) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* it is gone already */
  }
  thumb();
});
addEventListener("pointermove", (e) => {
  if (!stick || stick.id !== e.pointerId) return;
  stick.px = e.clientX;
  stick.py = e.clientY;
  const dx = stick.px - stick.x,
    dy = stick.py - stick.y,
    l = Math.hypot(dx, dy);
  if (l > FAR) {
    stick.x += dx * (1 - FAR / l);
    stick.y += dy * (1 - FAR / l);
  }
  thumb();
});
const lift = (e: PointerEvent) => stick?.id === e.pointerId && drop();
addEventListener("pointerup", lift);
addEventListener("pointercancel", lift);
addEventListener("blur", () => {
  drop();
  keys.clear();
});
cv.addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------- a picture ---------- */
const steps = (dt: number) => {
  rest = Math.min(rest + dt, 0.12);
  while (rest >= DT && !g.over) {
    rest -= DT;
    if (mode === "ad") adSteers();
    else if (!clock.steers) steer();
    step(g);
    if (mode !== "ad") hints();
    for (const e of g.ev) world.tell(e, g);
    g.ev.length = 0;
  }
};
const tick = (dt: number) => {
  if (mode === "play") {
    steps(dt);
    if ((near += dt) > 0.2) {
      near = 0;
      snd.horde(g.phase === "fight" ? Math.max(0.3, Math.min(0.9, 1.1 - world.front(g) / 26)) : 0);
    }
    if (talk > 0 && (talk -= dt) <= 0) say("");
    hud();
    if (g.over) over();
  } else if (mode === "ad") {
    adTime += dt;
    steps(dt);
    const s = adSays();
    if ($("cap").textContent !== s) $("cap").textContent = s;
    if (g.over && (wait += dt) > 1.8) yourTurn();
  } else if (mode === "over" && after) {
    if (g.over === "won" && (partied -= dt) < 0) {
      partied = 0.4;
      world.sparks();
    }
    if ((wait -= dt) > 0) return;
    const f = after;
    after = null;
    f();
  }
};
const draw = (dt: number) => {
  world.draw(g, rest, dt, mode === "play" || mode === "over" || mode === "ad");
  if (!$("life").hidden) bar();
};
/** The number of the chest goes along with it. Asking how wide the screen is costs time, so that is remembered. */
let wide = innerWidth;
const bar = () => {
  const [x, z] = g.r.chest,
    /* under the chest, or over its lid where signs lie right below it */
    over = g.posts.some((q) => Math.abs(q.x - x) < 1.6 && q.z > z && q.z - z < 4.5),
    p = over ? seen(x, 1, z - 1.25) : seen(x, 0.5, z + 1.1);
  $("life").style.transform = `translate(${Math.min(wide - 34, p.x).toFixed(1)}px,${Math.max(p.y, 122).toFixed(1)}px)`;
};
const fit = () => {
  wide = innerWidth;
  fitStage();
};
world.onGrab(() => {
  const c = $("life").classList;
  c.remove("hit");
  void $("life").offsetWidth;
  c.add("hit");
});
/** Too slow for this phone: draw less, one step at a time. */
let count = 0,
  spent = 0;
const watch = (dt: number) => {
  if (mode !== "play") return;
  count++;
  if ((spent += dt) < 1.5) return;
  if (count / spent < 42 && quality.less < 3) {
    quality.less++;
    fit();
  }
  count = spent = 0;
};
/** own: a test brings its own time. steers: it also says where he goes, in g.go. */
const clock = { own: false, steers: false };
frames((dt) => {
  if (!loaded || mode === "menu" || clock.own || document.hidden) return;
  tick(dt);
  draw(mode === "pause" ? 0 : dt);
  watch(dt);
});

/* ---------- buttons and keys ---------- */
$("home").onclick = pause;
$("skip").onclick = () => {
  snd.wake();
  yourTurn();
};
$("watch").onclick = () => {
  snd.wake();
  startAd();
};
const back = () => {
  if (mode === "play") pause();
  else if (mode === "pause") resume();
  else if (mode === "over" || mode === "ad") menu();
  else return false;
  return true;
};
const keyOf = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape" && !e.repeat) return void back();
  const k = keyOf(e);
  if (k === "p" && !e.repeat) return pause();
  if (!KEY[k] || mode !== "play") return;
  keys.add(k);
  e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(keyOf(e)));
addEventListener("resize", () => loaded && fit());
document.addEventListener("visibilitychange", () => document.hidden && pause());
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => back(),
  chest: {
    get mode() {
      return mode;
    },
    get g() {
      return g;
    },
    get loaded() {
      return loaded;
    },
    save,
    levels,
    quality,
    clock,
    offers,
    start,
    startAd,
    steps,
    seen,
    fit,
    tick,
    draw,
    info: world.info,
    sound: snd.state,
  },
});
snd.buttons();
world.calm(still);
if (save.seen) menu();
else startAd();
void fonts("400 22px 'Lilita One'", "20px 'Luckiest Guy'", "800 16px 'Baloo 2'").then(() => {
  T.DefaultLoadingManager.onLoad = () => {
    if (loaded) return;
    loaded = true;
    /* whoever has skipped the ad already sees this night behind the card */
    world.start(g);
    snd.prepare();
    world.warm();
    fit();
    show("wait", false);
    then();
  };
  world.init();
});
