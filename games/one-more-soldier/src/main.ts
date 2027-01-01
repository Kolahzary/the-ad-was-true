// One more soldier: the finger, the cards, the list of levels, and what is heard. The rules are in rules.ts, the picture in world.ts.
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
import { hand } from "./finger";
import { AD, chapters, levels } from "./levels";
import {
  BELTX,
  COLS,
  LEFT,
  MID,
  STEP,
  TANKX,
  begin,
  drummer,
  front,
  starsOf,
  step,
  why,
  type Big,
  type Event,
  type Level,
  type Run,
} from "./rules";
import { load, store } from "./save";
import * as snd from "./sound";
import { T, fit, quality, rewrite } from "./stage";
import * as tank from "./tank";
import * as world from "./world";

/** ready: everything stands still and waits for the finger. over: the moment between the end and the card. */
type Mode = "menu" | "ready" | "run" | "over" | "pause" | "ad";
let mode: Mode = "menu",
  level: Level = levels[0],
  run: Run = begin(level),
  /** Where the squad was one step ago: the picture lies in between. */
  before = run.x,
  rest = 0,
  /** Lost in a row on this level. */
  losses = 0,
  wait = 0,
  after: (() => void) | null = null,
  /** The pictures are here. */
  loaded = false,
  then: () => void = () => {},
  shown = -1,
  told = "",
  beat = 0,
  drum = 0;
const save = load(),
  R = Math.random,
  playing = () => mode === "ready" || mode === "run",
  only = (...on: string[]) => {
    for (const el of ["menu", "hud", "card", "ad", "hint", "begin"]) show(el, on.includes(el));
    show("cv", !on.includes("menu"));
  },
  say = (text: string) => {
    if (text === told) return;
    told = text;
    if (text) $("hint").textContent = text;
    show("hint", !!text);
  };

/* ---------- a level ---------- */
const set = (l: Level) => {
  level = l;
  run = begin(l);
  before = run.x;
  rest = wait = beat = drum = 0;
  after = null;
  shown = -1;
  feet = new WeakMap();
  world.load(run);
};
const start = (id: string) => {
  const l = levels.find((q) => q.id === id) ?? levels[0];
  if (l !== level) losses = 0;
  if (!loaded) {
    /* the pictures are still on their way */
    then = () => start(id);
    only();
    show("wait", true);
    return;
  }
  only("hud", "begin");
  set(l);
  mode = "ready";
  const name = `${figures(list.label(l.id))} ${t(l.name)}`;
  $("name").textContent = name;
  $("name").classList.remove("off");
  $("begin").textContent = t("Touch and slide to start");
  told = "";
  say(t(l.hint));
  between.played(name, l.id);
};
const go = () => {
  if (mode !== "ready") return;
  mode = "run";
  show("begin", false);
  /* up there come the big ones */
  $("name").classList.add("off");
};
const guide = () => {
  /* the hint stays for the first seconds; on the first road there is a second one, once the first hero is out, and a third one
     for the first six seconds in the middle after that */
  if (level.id !== "road") return say(run.t < 6 ? t(level.hint) : "");
  say(
    run.t < 5
      ? t("Slide left and right. They shoot by themselves.")
      : run.tank === 1 && run.t < 11
        ? t(level.hint)
        : run.been.at(-1) === "lane" && run.been.slice(44).filter((p) => p === "lane").length < 24
          ? t("Shots fly straight ahead: go where they are nearest.")
          : "",
  );
};
const over = () => {
  mode = "over";
  say("");
  snd.hush();
  const won = run.over === "won";
  snd.play(won ? "won" : "lost", 0.6, { late: won ? 1.5 : 1.3 });
  wait = won ? 2.6 : 1.9;
  if (!won) {
    losses++;
    between.lost();
    after = () => {
      card(
        `<h2>${t(run.why === "boss" ? "One blow" : run.why === "red" || run.why === "pitch" ? "Nobody left" : "Run over")}</h2><p>${why(run)}</p>${losses > 1 ? `<p class="tip">${t("<b>Tip:</b> {tip}", { tip: t(level.hint) })}</p>` : ""}<button class="go" id="ag">${t("Again")}</button><div class="two"><button id="lv">${t("Roads")}</button></div>`,
      );
      $("ag").onclick = () => start(level.id);
      $("lv").onclick = menu;
      settle($("card"));
    };
    return;
  }
  /* now, not with the card: whoever leaves before that has won too */
  losses = 0;
  const n = starsOf(run),
    to = levels[levels.indexOf(level) + 1],
    want = level.stars[n - 1];
  save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
  save.seen = true;
  markWon(save, level.id);
  store(save);
  after = () => {
    card(
      `<div class="st big">${starRow(n)}</div><h2>${t(to ? "The road is yours" : "All roads are yours")}</h2><p>${t(run.n === 1 ? "<b>{n}</b> soldier is still standing, after {secs} seconds." : "<b>{n}</b> soldiers are still standing, after {secs} seconds.", { n: run.n, secs: Math.round(run.t) })}${n < 3 ? ` ${t(n === 1 ? "{n} make two stars." : "{n} make three stars.", { n: want })}` : ""}</p>${to ? `<button class="go" id="nx">${t("Next")}</button>` : `<button class="go" id="lv">${t("Roads")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="lv">${t("Roads")}</button>` : ""}</div>`,
    );
    if (to) $("nx").onclick = () => start(to.id);
    $("ag").onclick = () => start(level.id);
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
  c.querySelector<HTMLElement>(".go")?.focus({ preventScroll: true });
};
const pause = () => {
  if (!playing()) return;
  mode = "pause";
  held = null;
  say("");
  snd.hush(0.1);
  card(
    `<h2>${t(level.name)}</h2><p>${t(level.hint)}</p><ul><li>${/[a-f]/.test(level.plates) ? t("<b>Right:</b> every plate is a soldier more, only the red ones take some away.") : t("<b>Right:</b> every plate is a soldier more.")}</li><li>${t("<b>Left:</b> shoot the number down, and a hero joins you.")}</li><li>${t("<b>Middle:</b> only here you push them back.")}</li>${level.id === "road" ? `<li>${t("Shots fly straight ahead: go where they are nearest.")}</li>` : ""}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Roads")}</button><button data-all>${t("All games")}</button></div>`,
  );
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
};
/** After a pause everything waits for the finger. */
const resume = () => {
  snd.wake();
  show("card", false);
  $("begin").textContent = t("Touch to go on");
  show("begin", true);
  mode = "ready";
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
  { word: "Road" },
);
/** So many there were before the pots. */
const OLD = 14;
const menu = () => {
  mode = "menu";
  after = null;
  then = () => {};
  snd.hush(0.1);
  show("wait", false);
  only("menu");
  list.paint(level.id);
  if (levels.every((l, i) => !!save.done[l.id] === i < OLD))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new roads are waiting!", { n: levels.length - OLD })}<br>`);
  tellUpdated(save, $("chapters"));
};

/* ---------- the fake ad ---------- */
const AD_SAYS: [number, string][] = [
  [0, "Only 1% can hold this road!"],
  [2, "The TANK! There is a LEGEND in it!"],
  [4.6, "Forget the others! SHOOT THE TANK!"],
  [6.8, "Almost..."],
];
const startAd = () => {
  if (!loaded) {
    then = startAd;
    only();
    show("wait", true);
    return;
  }
  only("ad");
  set(AD);
  mode = "ad";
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
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. One finger, three places to be, and you can only be in one of them. The same road at every try, no luck, and nothing to buy.")}</p><button class="go" id="st">${t("Do it better")}</button><div class="two"><button id="lv">${t("Roads")}</button></div>`,
  );
  $("st").onclick = () => {
    snd.wake();
    start(levels[0].id);
  };
  $("lv").onclick = menu;
};

/* ---------- what is heard ---------- */
let feet = new WeakMap<Big, number>();
const hear = (e: Event) => {
  if (e.e === "shot")
    snd.play(run.gun ? "shot2" : "shot", (run.gun ? 0.3 : 0.36) + R() * 0.12, {
      gap: 0.062 + R() * 0.02,
      rate: (run.gun === "through" ? 0.8 : 0.94) + R() * 0.12,
      pan: run.x / 9,
    });
  else if (e.e === "dead") snd.play("fall", 0.2 + R() * 0.12, { gap: 0.075, rate: 0.85 + R() * 0.35, pan: e.x / 7 });
  else if (e.e === "plus") snd.more(e.n);
  else if (e.e === "healed") snd.play("plus", 0.5, { rate: 1.12 });
  else if (e.e === "minus") snd.play("minus", 0.7);
  else if (e.e === "tank") snd.play("glass", 0.16 + R() * 0.08, { gap: 0.09, rate: 0.92 + R() * 0.16, pan: -0.4 });
  else if (e.e === "wood") snd.play("knock", 0.16 + R() * 0.08, { gap: 0.09, rate: 0.9 + R() * 0.2 });
  else if (e.e === "woodgone") snd.play("crash", 0.9);
  else if (e.e === "quick") snd.play("shout", 0.7);
  else if (e.e === "throw") snd.play("throw", 0.5);
  else if (e.e === "pot") snd.play("throw", 0.75, { rate: 0.7, pan: e.x / 9 });
  else if (e.e === "fire") snd.play("burst", 0.6, { rate: 0.8, pan: e.x / 7 });
  else if (e.e === "ash") snd.play("fall", 0.28, { gap: 0.06, rate: 0.7 + R() * 0.2, pan: e.x / 7 });
  else if (e.e === "burnt") snd.play("minus", 0.5, { gap: 0.25, rate: 1.1 });
  else if (e.e === "blast") snd.play("burst", 0.7, { rate: 1.25, gap: 0.05, pan: e.x / 7 });
  else if (e.e === "hero") {
    snd.play("open", 0.8, { pan: -0.35 });
    snd.play("hero", 0.5, { late: 0.55 });
  } else if (e.e === "burst") {
    snd.play(e.big.boss ? "down" : "burst", 0.95);
    if (e.big.gun) snd.play("gun", 0.6, { late: 0.75 });
  } else if (e.e === "bite") snd.play("bite", 0.5, { gap: 0.07, rate: 0.9 + R() * 0.2 });
  else if (e.e === "blow") snd.play(e.big ? "blow" : "bite", 0.95);
};
/** How near the horde is, the steps of the big ones, one each time a foot comes down, and the drum. */
const near = () => {
  if ((beat += STEP) > 0.2) {
    beat = 0;
    let f = -30;
    for (let c = 0; c < COLS; c++) f = Math.max(f, front(run, c));
    snd.horde(Math.max(0, Math.min(1, (f + 17) / 12)));
  }
  for (const b of run.bigs) {
    const z = b.z0 + run.adv,
      n = Math.floor(z / (b.boss ? 0.62 : 0.5)),
      was = feet.get(b);
    if (z < -17 || n === was || b.drum) continue;
    feet.set(b, n);
    if (was === undefined) continue;
    const v = Math.min(1, 0.25 + (z + 17) / 16) * (b.boss ? 0.85 : 0.6);
    snd.play("step", v, { rate: b.boss ? 0.8 : 1 });
    if (b.boss) snd.play("iron", v * 0.3, { late: 0.05, rate: 0.9 + R() * 0.1 });
  }
  if (drummer(run) && (drum += STEP) > 4 / 9) {
    drum -= 4 / 9;
    snd.play("drum", 0.55);
  }
};
tank.onPop(() => snd.play("screw", 0.45, { gap: 0.05, rate: 0.9 + R() * 0.25, pan: -0.4 }));
world.onLand(
  () => snd.play("step", 0.8, { rate: 1.15 }),
  () => snd.play("hero", 0.55, { rate: 1.335 }),
);

/* ---------- a picture ---------- */
const tick = (dt: number) => {
  if (mode === "run" || mode === "ad") {
    rest = Math.min(rest + dt, 0.1);
    while (rest >= STEP && !run.over) {
      rest -= STEP;
      before = run.x;
      if (mode === "ad") run.to = TANKX;
      else if (keys) run.to = aim(run.to + keys * STEP * 9);
      run.ev.length = 0;
      step(run);
      for (const e of run.ev) {
        world.tell(e, run);
        if (mode === "run") hear(e);
      }
      if (mode === "run") near();
    }
  }
  if (mode === "run") {
    if (run.over) over();
    else guide();
  } else if (mode === "ad") {
    const cap = t(run.over ? "NOOOOO!" : [...AD_SAYS].reverse().find((q) => run.t >= q[0])![1]);
    if ($("cap").textContent !== cap) $("cap").textContent = cap;
    if (run.over && (wait += dt) > 2) yourTurn();
  } else if (mode === "over" && after && (wait -= dt) <= 0) {
    const f = after;
    after = null;
    f();
  }
  if (shown !== run.n) $("n").textContent = figures((shown = run.n));
};
const draw = (dt: number, see = true) =>
  world.draw(
    run,
    dt,
    run.over ? run.x : before + (run.x - before) * Math.min(1, rest / STEP),
    mode === "run" || mode === "ad",
    see,
  );
/** Too slow for this phone: draw less, one step at a time. */
let count = 0,
  spent = 0;
const watch = (dt: number) => {
  if (mode !== "run") return;
  count++;
  if ((spent += dt) < 1.5) return;
  if (count / spent < 42 && quality.less < 3) {
    quality.less++;
    fit();
  }
  count = spent = 0;
};
/** A test that brings its own time sets this. */
const clock = { own: false };
frames((dt) => {
  if (!loaded || mode === "menu" || clock.own || document.hidden) return;
  tick(dt);
  draw(mode === "pause" ? 0 : dt);
  watch(dt);
});

/* ---------- the finger ---------- */
const cv = $("cv"),
  drawing = fingers(cv),
  string = hand(),
  wide = () => Math.min(innerWidth, innerHeight * 0.62),
  aim = (x: number) => Math.max(LEFT, Math.min(BELTX, x));
let held: number | null = null,
  keys = 0;
cv.addEventListener("pointerdown", (e) => {
  snd.wake();
  if (mode === "over" && after) wait = Math.min(wait, 0.4);
  if (!playing() || held !== null) return;
  held = e.pointerId;
  string.down(e.clientX);
  go();
});
addEventListener("pointermove", (e) => {
  if (e.pointerId !== held) return;
  const far = string.move(e.clientX);
  if (mode === "run") run.to = aim(run.to + (far / wide()) * 10.4);
});
const up = (e: PointerEvent) => {
  if (e.pointerId === held) held = null;
};
addEventListener("pointerup", up);
addEventListener("pointercancel", up);
addEventListener("blur", () => {
  held = null;
  keys = 0;
});
cv.addEventListener("contextmenu", (e) => e.preventDefault());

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
  if (playing()) pause();
  else if (mode === "pause") resume();
  else if (mode === "over" || mode === "ad") menu();
  else return false;
  return true;
};
/** 1, 2, 3 go to a place, the arrows a little way. */
const PLACES: Record<string, number> = { 1: TANKX, 2: MID, 3: BELTX },
  WAYS: Record<string, number> = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") return void back();
  if (!playing()) return;
  if (e.key === "p") return pause();
  if (e.key in PLACES) run.to = PLACES[e.key];
  else if (e.key in WAYS) {
    if (!e.repeat) run.to = run.x;
    keys = WAYS[e.key];
  } else if (e.key !== " " || (e.target as HTMLElement).closest?.("button")) return;
  e.preventDefault();
  snd.wake();
  go();
});
addEventListener("keyup", (e) => {
  if (WAYS[e.key] === keys) keys = 0;
});
addEventListener("resize", () => loaded && fit());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "run") pause();
});
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => back(),
  squad: {
    get mode() {
      return mode;
    },
    get run() {
      return run;
    },
    get loaded() {
      return loaded;
    },
    get running() {
      return world.isRunning();
    },
    save,
    levels,
    quality,
    clock,
    start,
    startAd,
    over,
    menu,
    fit,
    tick,
    draw,
    info: world.info,
    rings: world.redRings,
    sound: snd.state,
  },
});
snd.buttons();
if (save.seen) menu();
else startAd();
/* numbers are painted with our letters, so these come first; then the pictures of the figures */
void fonts("400 68px 'Lilita One'", "20px 'Luckiest Guy'", "800 16px 'Baloo 2'").then(() => {
  T.DefaultLoadingManager.onLoad = () => {
    if (loaded) return;
    loaded = true;
    snd.prepare();
    rewrite();
    world.load(run);
    fit();
    world.warm();
    show("wait", false);
    then();
  };
  world.init(still);
});
