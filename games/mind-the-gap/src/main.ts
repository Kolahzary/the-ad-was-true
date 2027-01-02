// Mind the gap: the finger that draws and drags, the cards, the list of levels, and the fake ad. The rules are in rules.ts and crowd.ts, the
// picture in world.ts.
import { $, chaptersOf, figures, fonts, frames, levelList, settle, show, starRow, still, t } from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import { DT, HALF, type Point } from "./crowd";
import { AD, chapters, levels } from "./levels";
import {
  GATE,
  SQUARES,
  begin,
  buy,
  chop,
  fits,
  move,
  open,
  price,
  room,
  starsOf,
  step,
  wall,
  type Game,
  type Kind,
  type Level,
} from "./rules";
import { load, store } from "./save";
import * as snd from "./sound";
import { T, fit as fitStage, ground, init, paintCoin, quality, rim, seen, warm } from "./stage";
import * as world from "./world";

/** draw: nobody moves yet, the finger draws walls. over: the moment between the end and the card. */
type Mode = "menu" | "draw" | "fight" | "over" | "pause" | "ad";
let mode: Mode = "menu",
  level: Level = levels[0],
  /** The walls as the finger drew them. They stay for the next try. */
  lines: Point[][] = [],
  g: Game = begin(level),
  /** Metres of wood that are left before the fight. */
  left = level.wood,
  raw: world.Stroke | null = null,
  held: world.Held | null = null,
  rest = 0,
  wait = 0,
  after: (() => void) | null = null,
  /** What a pause goes back to. */
  before: Mode = "draw",
  loaded = false,
  then: () => void = () => {},
  losses = 0,
  /** What the fight has explained already. */
  told = 0,
  merged = false,
  shown = "",
  talk = 0,
  adTime = 0;
const save = load(),
  only = (...on: string[]) => {
    for (const el of ["menu", "hud", "card", "ad", "say", "fight", "under", "gate", "cards"]) show(el, on.includes(el));
    show("cv", !on.includes("menu"));
  },
  /** high: under the buttons, so that nobody's view of the gap is covered. */
  say = (html: string, high = false) => {
    $("say").innerHTML = html;
    $("say").classList.toggle("high", high);
    show("say", !!html);
  },
  /** Something short in the middle of the fight. */
  tell = (html: string, seconds = 3.2) => {
    say(html, true);
    talk = seconds;
  },
  far = (p: Point[]) => {
    let d = 0;
    for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return d;
  };
const cards = [...document.querySelectorAll<HTMLElement>(".c")];
for (const c of document.querySelectorAll<HTMLCanvasElement>("canvas[width='128']")) paintCoin(c);

/* ---------- a level ---------- */
/** The game again from its beginning, with the walls that are drawn. */
const redo = () => {
  g = begin(level, lines);
  left = level.wood - g.used;
  world.fence(g);
  hud();
};
const TELL = () => `<b>${figures(list.label(level.id))} ${t(level.name)}</b>${t(level.hint)}`;
const toDraw = (keep: boolean) => {
  mode = "draw";
  if (!keep) lines = [];
  raw = held = null;
  rest = wait = 0;
  after = null;
  snd.hush(0.4);
  only("hud", "fight");
  redo();
  world.load(g);
  fit();
  say(lines.length ? "" : TELL());
};
const start = (id: string) => {
  const l = levels.find((q) => q.id === id) ?? levels[0],
    same = l === level;
  if (!same) losses = 0;
  if (!loaded) {
    /* the pictures are still on their way */
    then = () => start(id);
    only();
    show("wait", true);
    return;
  }
  level = l;
  toDraw(same);
  say(TELL());
  between.played(`${figures(list.label(l.id))} ${t(l.name)}`, l.id);
};
const fight = () => {
  if (!lines.length) return;
  const again = mode !== "draw";
  redo();
  world.load(g);
  mode = "fight";
  raw = held = null;
  rest = told = talk = 0;
  merged = false;
  shown = "";
  only("hud", "under", "gate", "cards");
  for (const c of cards) c.hidden = !level.cards.includes(c.dataset.k as Kind);
  $("cards").style.setProperty("--n", `${level.cards.length}`);
  hud();
  fit();
  snd.play("shout", 0.8);
  if (again) between.tried(level.id);
};
const hud = () => {
  const f = mode === "fight" || mode === "over";
  $("undo").setAttribute("aria-label", f ? t("Back to the walls") : t("Take back the last wall"));
  show("wood", !f);
  show("purse", f);
  if (!f) {
    $("wood").querySelector("b")!.style.width = `${Math.max(0, ((left - (raw ? far(raw) : 0)) / level.wood) * 100)}%`;
    ($("undo") as HTMLButtonElement).disabled = !lines.length;
    ($("fight") as HTMLButtonElement).disabled = !lines.length;
    return;
  }
  ($("undo") as HTMLButtonElement).disabled = false;
  const m = Math.max(0, g.wood - (raw ? far(raw) : 0)),
    now = [g.coins, g.gate, g.hit + g.s.through, m.toFixed(0), g.on.map((u) => (u ? u.kind + u.rank : 0))].join();
  if (now === shown) return;
  shown = now;
  $("coins").textContent = figures(g.coins);
  $("stands").textContent = figures(g.gate);
  $("left").textContent = t("{n} still coming", { n: level.n - g.hit - g.s.through });
  $("more").textContent = t("Wood: {n} m", { n: m.toFixed(0) });
  show("more", m >= 1);
  for (const c of cards) {
    const k = c.dataset.k as Kind | "wood",
      p = price(g, k),
      to = k === "wood" ? null : room(g, k);
    c.querySelector(".p")!.textContent = figures(p);
    c.classList.toggle("no", g.coins < p || (k !== "wood" && !to));
    c.classList.toggle("up", !!to && !!(to.takes || to.pair !== undefined));
  }
};
const over = () => {
  mode = "over";
  raw = held = null;
  say("");
  snd.hush(0.8);
  const won = g.over === "won";
  snd.play(won ? "won" : "lost", 0.8);
  wait = won ? 0.9 : 1.3;
  if (!won) {
    losses++;
    between.lost();
    after = lostCard;
    return;
  }
  /* now, not with the card: whoever leaves before that has won too */
  losses = 0;
  save.done[level.id] = Math.max(save.done[level.id] ?? 0, starsOf(g));
  save.seen = true;
  markWon(save, level.id);
  store(save);
  after = wonCard;
};
const why = () =>
  g.why === "shut"
    ? t("You shut the way. Whoever finds no way through takes an axe, and comes out angry.")
    : g.why === "broken"
      ? t("The wood broke where they pressed hardest. A wall that leads them on holds longer than one that stops them.")
      : g.why === "purse"
        ? t("Coins in the purse shoot at nobody. Buy as soon as you can.")
        : g.why === "shields"
          ? t(
              "Arrows bounced off the big shields. Archers with stars shoot through them, and those at the edge past them.",
            )
          : g.why === "hammer"
            ? t("The hammers broke your wall. They walk straight on, so leave the way open for them.")
            : g.why === "few"
              ? t(
                  "Too few archers stood there. Two in one shoot harder, but not as often: fill the squares first, then merge.",
                )
              : g.why === "wet"
                ? t("Whoever has been in the water doesn't burn. Lead them round it, and then through the fire.")
                : g.why === "cold"
                  ? t(
                      "Too many went past the fire. They take the shortest way, so build one that leads right through it.",
                    )
                  : g.why === "out"
                    ? t("The fires had burnt down, and too many were left. Buy more archers, and earlier.")
                    : t("Too many came through side by side. Where it is narrow, only a few can come at once.");
const lostCard = () => {
  card(
    `<h2>${t("Overrun")}</h2><p>${why()}</p>${losses > 1 ? `<p class="tip">${t("<b>Tip:</b> {tip}", { tip: t(level.hint) })}</p>` : ""}<button class="go" id="nw">${t("New walls")}</button><div class="two"><button id="ag">${t("Same walls again")}</button><button id="lv">${t("Levels")}</button></div>`,
  );
  $("nw").onclick = () => {
    snd.wake();
    toDraw(true);
    between.tried(level.id);
  };
  $("ag").onclick = () => {
    snd.wake();
    fight();
  };
  $("lv").onclick = menu;
  settle($("card"));
};
const wonCard = () => {
  const n = starsOf(g),
    to = levels[levels.indexOf(level) + 1],
    got = GATE - g.gate;
  card(
    `<div class="st big">${starRow(n)}</div><h2>${to ? t("They are gone!") : t("All of them are gone!")}</h2><p>${got === 0 ? t("{n} soldiers, and nobody reached the gate.", { n: level.n }) : got === 1 ? t("One of {n} reached the gate. Three stars if nobody does.", { n: level.n }) : t("{got} of {n} reached the gate. Three stars if nobody does.", { got, n: level.n })}</p>${to ? `<button class="go" id="nx">${t("Next level")}</button>` : `<button class="go" id="lv">${t("Levels")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="lv">${t("Levels")}</button>` : ""}</div>`,
  );
  if (to) $("nx").onclick = () => start(to.id);
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
  settle($("card"));
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  show("fight", false);
  c.scrollTop = 0;
  c.querySelector<HTMLElement>(".go")?.focus({ preventScroll: true });
};
const pause = () => {
  if (mode !== "draw" && mode !== "fight") return;
  before = mode;
  mode = "pause";
  drop();
  say("");
  snd.hush(0.1);
  card(
    `<h2>${t(level.name)}</h2><p>${t(level.hint)}</p><ul><li>${t("<b>Walls</b> lead them. Shut the way, and they fetch their axes.")}</li><li>${t("<b>Coins</b> come from everybody you hit. Tap a card, or drag it to a square.")}</li><li>${t("<b>Two of a kind</b> become a stronger one: drag one onto the other. It makes room, too.")}</li><li>${t("<b>Drums</b> make everybody beside them faster.")}</li></ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("New walls")}</button><button id="lv">${t("Levels")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => toDraw(true);
  $("lv").onclick = menu;
};
const resume = () => {
  snd.wake();
  show("card", false);
  mode = before;
  if (mode === "draw") {
    show("fight", true);
    if (!lines.length) say(TELL());
  }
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
/** So many there were before the fires. */
const OLD = 14;
const menu = () => {
  mode = "menu";
  after = null;
  raw = held = null;
  then = () => {};
  snd.hush(0.1);
  show("wait", false);
  only("menu");
  list.paint(level.id);
  if (levels.every((l, i) => !!save.done[l.id] === i < OLD))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new levels are waiting!", { n: levels.length - OLD })}<br>`);
  tellUpdated(save, $("chapters"));
};

/* ---------- the fake ad ---------- */
const adSays = () =>
  g.over
    ? t("NOOOOO!")
    : adTime < 1.2
      ? t("Only 1% can stop 900 soldiers!")
      : adTime < 3.2
        ? t("Just draw a WALL!")
        : g.s.broken
          ? t("Are those... AXES?!")
          : t("Nobody gets through THAT!");
/** From hedge to hedge, with no gap at all. */
const adWall = (k: number): Point[] =>
  Array.from({ length: Math.max(2, Math.round(60 * k)) }, (_, i): Point => [
    -7.6 + (i / 59) * 15.2,
    -4.5 + Math.sin(i * 0.3) * 0.25,
  ]);
const startAd = () => {
  if (!loaded) {
    then = startAd;
    only();
    show("wait", true);
    return;
  }
  only("ad");
  level = AD;
  lines = [];
  raw = held = null;
  g = begin(AD);
  world.fence(g);
  world.load(g);
  fit();
  rest = adTime = wait = 0;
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
  level = levels[0];
  lines = [];
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Every wall counts, the same wall always ends the same way, and there is nothing to buy with real money.")}</p><button class="go" id="st">${t("Do it better")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`,
  );
  $("st").onclick = () => {
    snd.wake();
    start(levels[0].id);
  };
  $("lv").onclick = menu;
};

/* ---------- the finger ---------- */
const cv = $("cv");
/** A forgiving hand: an end near the hedge or near another wall is joined to it. */
const join = (p: Point[]) => {
  const o = p.map(([x, z]): Point => [x, z]);
  for (const first of [true, false]) {
    const e = first ? o[0] : o.at(-1)!,
      h = HALF(e[1]);
    let to: Point | null = null;
    if (Math.min(h, rim(e[1])) - Math.abs(e[0]) < 1.3) to = [Math.sign(e[0]) * (h + 0.35), e[1]];
    else
      for (const l of lines)
        for (const q of l) if (!to && Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.8) to = [q[0], q[1]];
    if (!to) continue;
    if (first) o.unshift(to);
    else o.push(to);
  }
  return o;
};
const stock = () => (mode === "draw" ? left : g.wood);
const drop = () => {
  raw = null;
  held = null;
  for (const c of cards) c.classList.remove("held");
};
cv.addEventListener("pointerdown", (e) => {
  snd.wake();
  if (mode === "over" && after) wait = Math.min(wait, 0.3);
  if (held || raw || (mode !== "draw" && mode !== "fight")) return;
  const [x, z] = ground(e.clientX, e.clientY),
    q = world.squareAt(x, z);
  if (mode === "fight" && q >= 0) {
    if (!g.on[q]) return;
    held = { from: q, x, z, out: true, id: e.pointerId };
  } else {
    if (stock() < 1.5) {
      if (mode === "draw") say(t("No wood left. Take a wall back, or fight."));
      else if (level.cards.includes("wood")) tell(t("Buy wood first, then draw."));
      return;
    }
    raw = [world.clip(x, z)];
    raw.id = e.pointerId;
    if (mode === "draw") say("");
  }
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* it is gone already */
  }
});
addEventListener("pointermove", (e) => {
  if (raw && raw.id === e.pointerId) {
    const all = e.getCoalescedEvents?.() ?? [];
    for (const v of all.length ? all : [e]) {
      const p = world.clip(...ground(v.clientX, v.clientY)),
        a = raw.at(-1)!,
        d = Math.hypot(p[0] - a[0], p[1] - a[1]);
      if (d < 0.22) continue;
      if (far(raw) + d > stock()) {
        if (!raw.end && mode === "draw") say(t("No wood left."));
        raw.end = true;
        break;
      }
      raw.push(p);
      world.splinters(a, p);
    }
    hud();
  }
  if (!held || held.id !== e.pointerId) return;
  /* a card comes along only after a real pull, and a little above the finger */
  if (held.card && !held.out && Math.hypot(e.clientX - held.x, e.clientY - held.z) < 14) return;
  held.out = true;
  [held.x, held.z] = ground(e.clientX, e.clientY - (held.card ? 26 : 0));
});
const NOROOM = () =>
  fullNow() && !g.on.some((a) => g.on.some((b) => fits(a, b)))
    ? t("Every square is taken and nobody can rise. Drag your strongest to the middle.")
    : t("There is no square for this one.");
const fullNow = () => g.on.every((u, q) => u || !open(g, q));
/** Buys without a square: the game finds the best one. */
const tap = (k: Kind | "wood") => {
  if (mode !== "fight") return;
  const poor = g.coins < price(g, k),
    done = !poor && (k === "wood" ? chop(g) : buy(g, k));
  if (done && k === "wood") tell(t("Now draw a wall with it."));
  if (done) return;
  snd.play("no", 0.5);
  if (!poor) tell(NOROOM(), 4.2);
};
const lift = (e: PointerEvent) => {
  if (raw && raw.id === e.pointerId) {
    const p = raw;
    raw = null;
    if (far(p) >= 0.9) {
      const l = join(p);
      if (mode === "fight") {
        if (wall(g, l)) world.fence(g);
      } else {
        lines.push(l);
        redo();
        snd.play("thud", 0.7);
      }
    }
    hud();
    if (mode === "draw" && !lines.length) say(TELL());
  }
  if (!held || held.id !== e.pointerId) return;
  const h = held,
    q = h.out ? world.squareAt(h.x, h.z) : -1;
  drop();
  if (e.type === "pointercancel" || mode !== "fight") return;
  if (!h.card) {
    if (q >= 0) move(g, h.from, q);
  } else if (!h.out) tap(h.card);
  else if (q >= 0 && !buy(g, h.card, q)) {
    snd.play("no", 0.5);
    tell(
      h.card === "archer"
        ? t("Only an archer without stars can take him in.")
        : h.card === "drummer"
          ? t("Only a drummer without stars can take him in.")
          : t("Only a dragon without stars can take it in."),
    );
  }
};
addEventListener("pointerup", lift);
addEventListener("pointercancel", lift);
addEventListener("blur", () => {
  drop();
  if (mode === "draw" || mode === "fight") hud();
});
cv.addEventListener("contextmenu", (e) => e.preventDefault());
for (const c of cards) {
  const k = c.dataset.k as Kind | "wood";
  c.addEventListener("contextmenu", (e) => e.preventDefault());
  c.addEventListener("pointerdown", (e) => {
    snd.wake();
    if (mode !== "fight" || held || raw) return;
    if (k === "wood" || g.coins < price(g, k)) return tap(k);
    held = { card: k, from: -1, x: e.clientX, z: e.clientY, out: false, id: e.pointerId };
    c.classList.add("held");
  });
  /* the keyboard has no finger that goes down */
  c.onclick = (e) => e.detail === 0 && tap(k);
}

/* ---------- a picture ---------- */
let near = 0;
const steps = (dt: number) => {
  rest = Math.min(rest + dt, 0.12);
  while (rest >= DT && !g.over) {
    rest -= DT;
    step(g);
    for (const e of g.ev) {
      if (e.k === "merged") merged = true;
      if (mode === "fight" || e.k !== "shot") world.tell(e);
    }
    g.ev.length = 0;
  }
};
const guide = () => {
  if (told < 1 && g.coins >= price(g, "archer")) {
    told = 1;
    if (level === levels[0]) tell(t("Tap a card to buy."));
  }
  if (told < 2 && fullNow()) {
    told = 2;
    if (!merged && !save.done[level.id] && levels.indexOf(level) < 5)
      tell(t("No room left? Drag one fighter onto another of the same kind."), 6);
  }
  if (told < 3 && merged) {
    told = 3;
    if (levels.indexOf(level) < 2) tell(t("Two of a kind make a stronger one."), 3.6);
  }
};
const tick = (dt: number) => {
  if (mode === "fight") {
    steps(dt);
    /* events from the finger between two steps */
    if ((near += dt) > 0.2) {
      near = 0;
      let z = -30;
      for (let i = 0; i < g.s.n; i++) if (g.s.on[i] && g.s.z[i] > z) z = g.s.z[i];
      snd.horde(Math.max(0.3, Math.min(1, (z + 16) / 16)));
    }
    if (talk > 0 && (talk -= dt) <= 0) say("");
    hud();
    if (g.over) over();
    else guide();
  } else if (mode === "ad") {
    adTime += dt;
    if (adTime < 2.6) {
      const k = Math.max(0, Math.min(1, (adTime - 1) / 1.5));
      raw = k > 0 ? Object.assign(adWall(k), { id: -1, seen: raw?.seen }) : null;
    } else {
      if (!lines.length) {
        raw = null;
        lines = [adWall(1)];
        g = begin(AD, lines);
        world.fence(g);
      }
      steps(dt);
    }
    const s = adSays();
    if ($("cap").textContent !== s) $("cap").textContent = s;
    if (g.over && (wait += dt) > 1.8) yourTurn();
  } else if (mode === "over" && after && (wait -= dt) <= 0) {
    const f = after;
    after = null;
    f();
  }
};
const draw = (dt: number, see = true) => {
  const p = $("purse").getBoundingClientRect();
  world.draw(
    {
      g,
      mode:
        mode === "draw" || (mode === "ad" && !lines.length) || (mode === "pause" && before === "draw")
          ? "draw"
          : "fight",
      rest,
      held,
      raw,
      purse: p.width ? { x: p.left + 20, y: p.top + 22 } : { x: innerWidth - 90, y: 34 },
    },
    dt,
    merged,
    see,
  );
};
const fit = () => {
  fitStage();
  const p = seen(0, 1.2, 10.2);
  $("gate").style.left = `${p.x}px`;
  /* never behind the cards */
  const cards = $("cards").getBoundingClientRect();
  $("gate").style.top = `${cards.height ? Math.min(p.y, cards.top - 24) : p.y}px`;
};
world.onKnock(() => {
  const c = $("gate").classList;
  c.remove("hit");
  void $("gate").offsetWidth;
  c.add("hit");
});
/** Too slow for this phone: draw less, one step at a time. */
let count = 0,
  spent = 0;
const watch = (dt: number) => {
  if (mode !== "fight") return;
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

/* ---------- buttons and keys ---------- */
$("home").onclick = pause;
$("undo").onclick = () => {
  snd.wake();
  if (mode === "fight") toDraw(true);
  else if (mode === "draw" && !raw) {
    lines.pop();
    redo();
    snd.play("thud", 0.4);
    say(lines.length ? "" : TELL());
  }
};
$("fight").onclick = () => {
  snd.wake();
  if (mode === "draw") fight();
};
$("skip").onclick = () => {
  snd.wake();
  yourTurn();
};
$("watch").onclick = () => {
  snd.wake();
  startAd();
};
const back = () => {
  if (mode === "draw" || mode === "fight") pause();
  else if (mode === "pause") resume();
  else if (mode === "over" || mode === "ad") menu();
  else return false;
  return true;
};
/** 1 to 4 buy what the cards say, from the left. */
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === "Escape") return void back();
  if (e.key === "p") return pause();
  const k = level.cards[+e.key - 1];
  if (k && mode === "fight") tap(k);
});
addEventListener("resize", () => loaded && fit());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "fight") pause();
});
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => back(),
  gap: {
    get mode() {
      return mode;
    },
    get g() {
      return g;
    },
    get lines() {
      return lines;
    },
    get left() {
      return left;
    },
    get loaded() {
      return loaded;
    },
    save,
    levels,
    quality,
    clock,
    SQUARES,
    start,
    startAd,
    fight,
    toDraw,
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
    /* whoever has skipped the ad already sees this field behind the card */
    world.fence(g);
    world.load(g);
    snd.prepare();
    warm();
    fit();
    show("wait", false);
    then();
  };
  init();
});
