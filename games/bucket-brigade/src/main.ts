// Bucket brigade: the finger, the cards and the list of levels. What happens is in rules.ts, what it looks like in scene.ts.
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
import { markWon, tellUpdated } from "../../../shared/updated";
import { chapters, levels } from "./levels";
import {
  begin,
  half,
  middle,
  placeOf,
  REACH,
  ROOF,
  staff,
  starsFor,
  STEP,
  step,
  strength,
  type Event,
  type Fire,
  type Level,
} from "./rules";
import { at, barrelAt, drawScene, eye, newLook, picture, sizeScene, under, type Look } from "./scene";
import { air, play, wake, water } from "./sound";
import { big, HELPS, number, rule, whyLost } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "ready" | "run" | "over" | "pause" | "ad";
interface Save {
  /** Stars, 1 to 3. */
  done: Record<string, number>;
  seen: boolean;
  as?: Record<string, string>;
}
let save: Save = { done: {}, seen: false },
  level: Level = levels[0],
  f: Fire = begin(level),
  look: Look = newLook(),
  mode: Mode = "menu",
  was: Mode = "run",
  late = 0,
  /** Flames and drops at the beginning, for the bar. */
  all = 1,
  told = 0,
  /** Lost in a row on this level. */
  losses = 0,
  finger = -1,
  keys = 0,
  /** At the pump with too few. */
  short = false,
  after: (() => void) | null = null,
  wait = 0,
  adT = 0,
  drawn = "";
/** So many there were at first. */
const OLD = 15;
const store = () => keep("buckets", JSON.stringify(save)),
  bits = makeBits();

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    w = innerWidth,
    h = innerHeight,
    low = px("--sab"),
    flat = h < 540 && w > h;
  document.body.classList.toggle("flat", flat);
  eye.dpr = Math.min(2, between.dots());
  eye.w = w;
  eye.h = h;
  eye.cx = w / 2;
  eye.roof = h - low - (flat ? 34 : 56);
  eye.near = eye.roof - (flat ? 30 : 58);
  eye.far = px("--sat") + (mode === "ad" ? 150 : flat ? 62 : Math.max(96, h * 0.15));
  eye.u = Math.min(w / 10.3, (eye.near - eye.far) / 8.2);
  cv.width = Math.round(w * eye.dpr);
  cv.height = Math.round(h * eye.dpr);
  drawn = "";
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "say", "begin"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const say = (what: string, sec = 5) => {
  $("say").textContent = what;
  $("say").classList.remove("off");
  show("say", true);
  eye.top = $("say").getBoundingClientRect().bottom;
  told = sec;
};
const hud = () => {
  const n = t("Roof {n} of {all}", { n: f.roof, all: ROOF }),
    left = work(f) / all;
  if ($("sub").textContent !== n) $("sub").textContent = n;
  $("todo").style.transform = `scaleX(${left.toFixed(3)})`;
};
const work = (q: Fire) =>
  q.cols.reduce((a, c) => a + c.length, 0) + q.bigs.reduce((a, b) => a + (b.hp / b.max) * 40, 0);

/* ---------- an evening ---------- */
const start = (id: string) => {
  const l = levels.find((q) => q.id === id) ?? levels[0];
  if (l !== level) losses = 0;
  level = l;
  reset();
  mode = "ready";
  only("hud", "say", "begin");
  const name = `${figures(list.label(level.id))} ${t(level.name)}`;
  $("name").textContent = name;
  $("begin").textContent = t("Touch and slide to begin");
  say(t(level.say), 1e9);
  between.played(name, level.id);
  size();
  hud();
};
const reset = () => {
  f = begin(level);
  all = work(f);
  look = newLook();
  bits.clear();
  late = 0;
  after = null;
  finger = -1;
  keys = 0;
  short = false;
  air.run = false;
  air.water = 0;
};
const go = () => {
  if (mode !== "ready") return;
  mode = "run";
  look.ready = false;
  air.run = true;
  show("begin", false);
  told = 3.5;
};
const text = (what: string, x: number, y: number, c = "#fff", s = 22) =>
  look.texts.push({ x, y, t: 0, what, c, size: s });
const shown = (e: Event) => {
  if (e.what === "out") {
    const [x, y, u] = at(middle(e.col), e.z);
    if (look.puffs.length < 60) look.puffs.push({ x, y: y - u * 0.4, r: u * 0.55, t: 0 });
    play("out");
  } else if (e.what === "through") {
    look.sparks.push({ x: e.col, t: 0, to: eye.cx + (((ROOF - f.roof) * 7) % ROOF) * eye.u - eye.u * 4.5 });
    look.shake = still ? 0 : 5;
    play("through");
  } else if (e.what === "bucket") {
    const [x, y, u] = at(8.8, 0);
    look.took.add(f.taken - 1);
    bits.burst(x, y - u * 0.4, 7, ["#7fd0ff", "#fff"], 130, 420, 3, 0.5);
    text(
      e.n > 0 ? figures(`+${e.n}`) : figures(`−${-e.n}`),
      x - u * 0.4,
      y - u * 1.5,
      e.n > 0 ? "#ffe36b" : "#ff8a7a",
      e.sign === "2" ? 34 : 24,
    );
    play(e.n < 0 ? "bad" : e.sign === "2" ? "gold" : "bucket");
  } else if (e.what === "helper") {
    const [x, y, u] = barrelAt();
    bits.burst(x, y - u * 5.4, 24, ["#7fd0ff", "#fff", "#ffe36b"], 200, 420, 4, 0.9);
    look.up = 0;
    if (e.who === "snow") play("ice");
    else if (e.who === "cloud") {
      look.rain = 0;
      play("rain");
    }
    play("helper");
    say(
      e.who === "pump"
        ? t("{stay} stay at the pump, {go} go on: water ×{times}!", {
            stay: big(f.paid![0] - f.paid![1]),
            go: number(f.paid![1]),
            times: level.barrels![f.barrel - 1].times ?? 2,
          })
        : t(HELPS[e.who].out),
      2.6,
    );
  } else if (e.what === "hop") {
    play("bucket");
  } else if (e.what === "wave") {
    look.wave = 0;
    play("wave");
  } else {
    const [x, y, u] = at(2.6 + e.col * 0.6, e.z);
    bits.burst(x, y - u, 30, ["#ffe36b", "#ff7a2b", "#fff", "#5b5478"], 260, 420, 5, 1, 1);
    look.shake = still ? 0 : 9;
    play("big");
    if (e.gift) say(t("Its pump is yours: water ×{n}!", { n: e.gift }), 2.6);
  }
};
const runOn = (dt: number) => {
  if (keys) f.to = Math.max(0.6, Math.min(9.4, f.to + keys * dt * 12));
  look.going = f.to - f.x;
  late += dt;
  while (late >= STEP && !f.over) {
    late -= STEP;
    const z = f.bigs[0]?.z ?? 99;
    for (const e of step(f, level)) shown(e);
    /* one hears a stove that is close */
    if (f.bigs[0] && f.bigs[0].z < 7 && Math.floor(z * 1.4) !== Math.floor(f.bigs[0].z * 1.4)) {
      play("step");
      look.shake = still ? 0 : 3;
    }
  }
  air.water = placeOf(f.x) === "buckets" ? 0 : Math.min(1, 0.3 + (f.squad * strength(f)) / 160);
  /* nothing happens at the pump: say why, once per visit */
  const b = level.barrels?.[f.barrel],
    few = b?.who === "pump" && placeOf(f.x) === "barrel" && !staff(f, b);
  if (few && !short)
    say(
      t("{need} have to stay here, and one has to hold a hose. You are only {n}.", {
        need: big(b.need),
        n: number(f.squad),
      }),
      3,
    );
  short = few;
  hud();
  if (f.over) over();
};
const over = () => {
  mode = "over";
  air.run = false;
  air.water = 0;
  show("say", false);
  const won = f.over === "won";
  play(won ? "won" : "lost");
  wait = won ? 1.1 : 1.3;
  if (!won) {
    between.lost();
    losses++;
    look.shake = still ? 0 : 10;
    after = () => {
      card(
        `<h2>${f.why === "big" ? t("The stove is at the house") : t("The roof is on fire")}</h2><p>${whyLost(f, level)}</p>${losses > 1 && level.key ? `<p class="tip">${t("<b>Tip:</b> {tip}", { tip: t(level.key) })}</p>` : ""}<button class="go" id="ag">${t("Again")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`,
        true,
      );
      $("ag").onclick = () => start(level.id);
      $("lv").onclick = menu;
      settle($("card"));
    };
    return;
  }
  losses = 0;
  const n = starsFor(f),
    i = levels.indexOf(level),
    to = levels[i + 1];
  for (let k = 0; k < 4; k++)
    bits.burst(eye.w * (0.2 + k * 0.2), eye.h * 0.4, 14, ["#ffe36b", "#7fd0ff", "#fff", "#ff7a2b"], 180, 260, 4, 1, 1);
  save.done[level.id] = Math.max(save.done[level.id] || 0, n);
  markWon(save, level.id);
  store();
  const lost = ROOF - f.roof;
  const how = !lost
      ? t("Not one spark on the roof.")
      : `${lost === 1 ? t("{n} flame got to the roof.", { n: lost }) : t("{n} flames got to the roof.", { n: lost })} ${n < 2 ? t("Up to five are two stars, none is three.") : t("Three stars are for none.")}`,
    end = to
      ? ""
      : ` ${t("The street is dark, and everybody goes to bed.")} ${f.helpers.elephant === undefined ? t("The elephant has slept through all of it.") : t("The elephant wants to go back into the barrel.")}`;
  after = () => {
    card(
      `<div class="st big">${starRow(n)}</div><h2>${to ? t("The fire is out!") : t("Good night!")}</h2><p>${how}${end}</p>${to ? `<button class="go" id="nx">${t("Next")}</button>` : `<button class="go" id="lv">${t("Levels")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="lv">${t("Levels")}</button>` : ""}</div>`,
      true,
    );
    if (to) $("nx").onclick = () => start(to.id);
    $("ag").onclick = () => start(level.id);
    $("lv").onclick = menu;
    settle($("card"));
  };
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};

/* ---------- the finger ---------- */
const playing = () => mode === "ready" || mode === "run";
const point = (e: PointerEvent) => {
  f.to = Math.max(0.6, Math.min(9.4, under(e.clientX)));
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "over" && after) {
    wait = Math.min(wait, 0.15);
    return;
  }
  if (!playing()) return;
  finger = e.pointerId;
  point(e);
  go();
});
addEventListener("pointermove", (e) => {
  if (e.pointerId === finger && playing()) point(e);
});
const up = (e: PointerEvent) => {
  if (e.pointerId === finger) finger = -1;
};
addEventListener("pointerup", up);
addEventListener("pointercancel", up);

/* ---------- pause and hint ---------- */
const RULES = () => {
  const has = (level.barrels ?? []).filter((b, i, all) => all.findIndex((q) => q.who === b.who) === i);
  const red = level.buckets?.includes("x"),
    gold = level.buckets?.includes("2"),
    bucket = !level.buckets
      ? ""
      : red
        ? gold
          ? t("A bucket brings one more villager, a red one sends three home, the golden one doubles them.")
          : t("A bucket brings one more villager, a red one sends three home.")
        : gold
          ? t("A bucket brings one more villager, the golden one doubles them.")
          : t("A bucket brings one more villager.");
  return `<ul>${[
    has.length > 2 ? "" : t("The water hits what is right in front of each hose, and only as far as the white line."),
    bucket,
    ...has.map((b) => `<img alt="" src="${picture(b.who)}"><span>${rule(b)}</span>`),
    level.bigs ? t("A stove may not get to the house at all.") : "",
    t("The roof takes nine flames. Three stars are for none."),
  ]
    .filter(Boolean)
    .map((q) => `<li>${q}</li>`)
    .join("")}</ul>`;
};
const pause = (tip = false) => {
  if (!playing()) return;
  was = mode;
  mode = "pause";
  air.run = false;
  air.water = 0;
  card(
    `<h2>${tip ? t("A tip") : t(level.name)}</h2>${tip ? `<p>${t(level.key!)}</p>` : ""}${RULES()}<button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Levels")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = was;
  air.run = mode === "run";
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
);
const menu = () => {
  mode = "menu";
  after = null;
  air.run = false;
  air.water = 0;
  only("menu");
  list.paint();
  /* somebody who had finished the first fifteen */
  if (levels.slice(0, OLD).every((l) => save.done[l.id]) && levels.slice(OLD).every((l) => !save.done[l.id]))
    $("total").insertAdjacentHTML(
      "afterbegin",
      `${t("{n} new evenings are waiting!", { n: levels.length - OLD })}<br>`,
    );
  const next = levels.find((l) => !save.done[l.id]);
  if (next) document.querySelector(`#chapters [data-id="${next.id}"]`)?.classList.add("next");
  tellUpdated(save, $("chapters"));
};

/* ---------- the fake ad: whoever plays it stays at the barrel ---------- */
const AD: Level = {
    id: "ad",
    name: "",
    say: "",
    squad: 6,
    pace: 1.5,
    from: 11,
    rows: [
      [6, "##....##"],
      [26, "########"],
    ],
    bigs: [{ row: 9, hp: 460 }],
    buckets: "11111111111111111111111111111111",
    barrels: [{ who: "elephant", need: 888 }],
  },
  AD_SAYS = [
    { at: 0, cap: "Only 1% can save the house!" },
    { at: 2.4, cap: "MORE FRIENDS!!!" },
    { at: 4.2, cap: "The elephant! GET THE ELEPHANT!" },
    { at: 7.6, cap: "Just a little more..." },
    { at: 9.4, cap: "Look at the STREET!!" },
  ];
const startAd = () => {
  level = AD;
  reset();
  mode = "ad";
  look.ready = false;
  adT = 0;
  only("ad");
  size();
};
const adTick = (dt: number) => {
  adT += dt;
  f.to = adT < 1.6 ? 5 + Math.sin(adT * 5) * 1.6 : adT < 4 ? 8.6 : 1.3;
  look.going = f.to - f.x;
  late += dt;
  while (late >= STEP && !f.over) {
    late -= STEP;
    for (const e of step(f, level)) shown(e);
  }
  const cap = f.over ? t("NOOOOO!") : t([...AD_SAYS].reverse().find((q) => adT >= q.at)!.cap);
  if ($("cap").textContent !== cap) $("cap").textContent = cap;
  if (f.over) {
    wait += dt;
    if (wait > 2.2) yourTurn();
  } else wait = 0;
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  after = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Three places, one squad, and never enough time. The same evening at every try, nothing to buy, and no luck.")}</p><button class="go" id="st">${t("Do it better")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`,
  );
  $("st").onclick = () => {
    wake();
    start(levels[0].id);
  };
  $("lv").onclick = menu;
};

/* ---------- a picture ---------- */
const tick = (dt: number) => {
  if (mode === "menu") return;
  if (told > 0 && mode === "run" && (told -= dt) <= 0) $("say").classList.add("off");
  if (mode === "run") runOn(dt);
  else if (mode === "ad") adTick(dt);
  else if (mode === "over" && after && (wait -= dt) <= 0) {
    const a = after;
    after = null;
    a();
  }
  water();
  if (drawn !== `${level.id} ${eye.w} ${eye.h} ${eye.dpr}`) {
    drawn = `${level.id} ${eye.w} ${eye.h} ${eye.dpr}`;
    sizeScene(level);
  }
  g.setTransform(eye.dpr, 0, 0, eye.dpr, 0, 0);
  drawScene(g, f, level, look, mode === "pause" ? 0 : dt, 1);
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
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (playing()) pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (!playing()) return;
  if (e.key === "ArrowLeft") keys = -1;
  else if (e.key === "ArrowRight") keys = 1;
  else if ("123".includes(e.key)) f.to = [1.3, 5, 8.7][+e.key - 1];
  else if (e.key === "p") return pause();
  else if (e.key === "h") return pause(true);
  else return;
  wake();
  go();
  e.preventDefault();
});
addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    keys = 0;
    f.to = f.x;
  }
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "run") pause();
});
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (playing()) pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  brigade: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get level() {
      return level;
    },
    get fire() {
      return f;
    },
    levels,
    start,
    menu,
    tick,
    placeOf,
    half,
    REACH,
    /** Where to put a finger for place x of the squad. */
    at: (x: number) => [eye.cx + (x - 5) * eye.u, eye.near + 20],
  },
});
save = saved("buckets", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
