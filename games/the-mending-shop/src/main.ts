// The mending shop: who is at the door, what lies on the table, and the shelf. The three kinds of work are in dish.ts, pane.ts and engine.ts.
import { dayNow, wonDay } from "../../../shared/day";
import { $, fonts, frames, keep, leaving, makeBits, saved, settle, show, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import type { Bench, Hooks } from "./bench";
import { boxOf, type Box } from "./boxes";
import type { Window } from "./glass";
import { curve, type G } from "./brush";
import { makeDish } from "./dish";
import { makeEngine } from "./engine";
import { makePane } from "./pane";
import { face, type Mood, type Who } from "./people";
import { mini, noon, table } from "./shelf";
import { MEET, river } from "./river";
import { play, wake } from "./sound";
import { BRIDGE_END, chapters, things, THE_END, type Thing } from "./things";
import { todayOf } from "./today";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "mended" | "over" | "pause" | "noon";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** The day of the calendar that was finished last, and how many in a row. */
  today: { day: number; row: number };
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  thing: Thing = things[0],
  box: Box,
  bench: Bench,
  mode: Mode = "menu",
  time = 0,
  ended = 0,
  /** When the shop explains something new, -1 for never. */
  tellAt = -1,
  mood: Mood = "sad",
  adT = 0,
  adStep = 0,
  finger: [number, number, number] | null = null,
  pointer = -1,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  /** What the keys hold. */
  key = -1,
  keyAt: [number, number] = [0, 0];
const store = () => keep("mend", JSON.stringify(save)),
  bits = makeBits(),
  isToday = () => thing.id === "today",
  /** After the heart of the clock, and after the bridge, the whole village looks on. */
  scene = () => (thing.id === "f6" ? "clock" : thing.id === "h6" ? "bridge" : ""),
  first = things.findIndex((t) => t.id === "g1");

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  view = { w: 1, h: 1, dpr: 1 };
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  view.dpr = between.dots();
  view.w = innerWidth;
  view.h = innerHeight;
  cv.width = Math.round(view.w * view.dpr);
  cv.height = Math.round(view.h * view.dpr);
  const flat = innerHeight < 540 && innerWidth > innerHeight,
    left = flat ? Math.round(view.w * 0.66) : 0;
  document.body.classList.toggle("flat", flat);
  document.body.style.setProperty("--left", `${left}px`);
  if (mode === "menu" || !bench) return;
  const top = px("--sat") + (flat ? 6 : mode === "ad" ? 130 : 58 + $("panel").offsetHeight),
    wide = Math.min(view.w - 12, 760);
  bench.place(
    { x: flat ? 6 : (view.w - wide) / 2, y: top, w: flat ? left - 12 : wide, h: view.h - top - 6 - px("--sab") },
    view.dpr,
  );
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const say = (w: string) => {
  $("say").textContent = w;
};
const hooks: Hooks = {
  play: (w) => {
    if (mode === "ad") return;
    play(w);
    if (w === "lift" && tellAt >= 0) tellAt = Math.min(tellAt, time);
  },
  say: (w) => mode === "play" && say(w),
  spark: (x, y) => bits.burst(x, y, 9, ["#ffd23f", "#fff6c0", "#ffb020"], 120, 260, 3, 0.5, 1),
  done: () => {
    if (mode !== "play") return;
    mode = "mended";
    mood = "glad";
    ended = 0;
    play("won");
  },
};
const setup = (t: Thing) => {
  thing = t;
  box = boxOf(t.job, t.seed);
  bench =
    box.kind === "dish" && t.job.kind === "dish"
      ? makeDish(t.job, box, t.seed, hooks)
      : box.kind === "glass"
        ? makePane(box.window, hooks)
        : makeEngine(
            (box as Extract<Box, { kind: "engine" }>).machine,
            (t.job as Extract<Thing["job"], { kind: "engine" }>).what,
            (t.job as Extract<Thing["job"], { kind: "engine" }>).also,
            hooks,
          );
};
/** What is new, in the words of the shop. */
const FIRST: Record<string, string> = {
  a1: t("Drag the pieces together. When a crack really fits, it clicks."),
  a3: t("Lay the glass into the window until the light is like in the old picture."),
  a4: t("Put the wheel on the pin where its teeth reach both neighbours."),
  b1: t("Now the pieces lie any way round. A tap turns them."),
  c1: t("One piece in this box belongs to something else."),
  c2: t("This glass can be turned, too. Tap it."),
  c3: t("One wheel too many. It may stay on the table."),
  d1: t("Two broken things in one box."),
  d5: t("Two things have to turn here, the drum and the fan."),
  g1: t("Nothing is painted on it. Only the cracks tell what belongs together."),
  g2: t("The last wheel has to turn the way its arrow shows."),
  g3: t("Every square needs two panes. Which two colours make this one?"),
  g4: t("They look alike. But a crack only clicks with its own."),
  g5: t("Wheels that touch turn against each other. Count them."),
  g6: t("The glass has to go around the stone."),
  h1: t("One piece is from another plate. The cracks know which."),
  h2: t("Three wheels in a ring block each other."),
  h5: t("All panes have the same shape. Only the colours differ."),
  h6: t("There are two arrows. The halves turn against each other."),
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  setup(id === "today" ? todayOf(day) : things.find((t) => t.id === id)!);
  mode = "play";
  mood = "sad";
  finger = null;
  pointer = key = -1;
  bits.clear();
  only("hud", "panel");
  $("name").textContent = thing.name;
  $("sub").textContent = isToday()
    ? t("Thing of the day")
    : t("Thing {n} of {all}", { n: things.indexOf(thing) + 1, all: things.length });
  say(thing.before);
  tellAt = FIRST[id] ? time + 5 : -1;
  size();
  play("bell");
  between.played(
    isToday() ? t("The thing of the day") : `${figures(things.indexOf(thing) + 1)}, ${thing.name}`,
    thing.id,
  );
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const portrait = (who: Who, glad: Mood) => {
  const c = document.createElement("canvas");
  c.width = c.height = 144;
  const e = c.getContext("2d")!;
  face(e, who, 72, 78, 62, glad, 0.4);
  return c.toDataURL();
};
/** Everything is mended, and somebody is glad. */
const thanks = () => {
  mode = "over";
  const before = things.filter((t) => save.done[t.id]).length;
  let more = "";
  if (isToday()) {
    wonDay(save.today, day);
    more = `<p>${save.today.row > 1 ? `${t("{n} days in a row.", { n: save.today.row })} ` : ""}${t("Tomorrow somebody else stands at the door.")}</p>`;
  } else {
    save.done[thing.id] = 1;
    markWon(save, thing.id);
  }
  store();
  const i = things.indexOf(thing),
    next = things.slice(i + 1).find((t) => !save.done[t.id]) ?? things[i + 1],
    c = chapters.find((q) => q.things.includes(thing)),
    whole = !!c?.end && before < things.filter((t) => save.done[t.id]).length && c.things.every((t) => save.done[t.id]);
  if (scene()) return bigScene();
  card(
    `<img class="who" alt="" src="${portrait(thing.who, "glad")}"><h2>${t("Mended!")}</h2><p>${thing.after}</p>${more}<button class="go" id="nx">${t(isToday() ? "Back to the shop" : whole ? "Close the shop for today" : "Next, please")}</button><div class="two"><button id="ag">${t("Again")}</button>${isToday() ? "" : `<button id="lv">${t("The shelf")}</button>`}</div>`,
    true,
  );
  $("nx").onclick = () => (isToday() ? menu() : whole ? evening(c!.end, next.id) : start(next.id));
  $("ag").onclick = () => start(thing.id);
  if (!isToday()) $("lv").onclick = menu;
  settle($("card"));
};
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "mended") thanks();
};
leaving(keepWin);
/** After the last thing of a chapter the story goes on. */
const evening = (text: string, next: string) => {
  mode = "over";
  only();
  play("hint");
  card(
    `<h2>${t("In the evening")}</h2><p>${text}</p><button class="go" id="nx">${t("Open again")}</button><div class="two"><button id="lv">${t("The shelf")}</button></div>`,
  );
  $("nx").onclick = () => start(next);
  $("lv").onclick = menu;
};
const bigScene = () => {
  mode = "noon";
  ended = 0;
  only();
  size();
};
const theEnd = () => {
  mode = "over";
  const clock = scene() === "clock",
    all = things.slice(0, clock ? first : things.length).every((t) => save.done[t.id]),
    more = clock && !save.done.g1;
  card(
    `<h2>${t(clock ? "Twelve o'clock" : "In the middle")}</h2><p>${clock ? THE_END : BRIDGE_END}</p>${all ? "" : `<p>${t("On the shelf there is still something to mend.")}</p>`}${more ? `<button class="go" id="nx">${t("Somebody is at the door")}</button><div class="two"><button id="lv">${t("The shelf")}</button>` : `<button class="go" id="lv">${t("The shelf")}</button><div class="two">`}<button id="ag">${t("Again")}</button></div>`,
    true,
  );
  if (more) $("nx").onclick = () => start("g1");
  $("lv").onclick = menu;
  $("ag").onclick = () => start(thing.id);
  settle($("card"));
};

/* ---------- the shelf ---------- */
/** Two things ahead of the finished ones are open. */
const isOpen = (i: number) => i <= things.filter((t) => save.done[t.id]).length + 2;
const pics = new Map<string, string>();
const pic = (t: Thing) => {
  let u = pics.get(t.id);
  if (!u) {
    const c = document.createElement("canvas");
    c.width = c.height = 168;
    mini(c.getContext("2d")!, t.job, boxOf(t.job, t.seed), 168);
    pics.set(t.id, (u = c.toDataURL()));
  }
  return u;
};
const menu = () => {
  mode = "menu";
  only("menu");
  const n = things.filter((t) => save.done[t.id]).length,
    next = things.find((t, i) => !save.done[t.id] && isOpen(i)) ?? things[0],
    d = dayNow(),
    did = save.today.day === d;
  $("total").innerHTML =
    t("<b>{n}</b> of {all} things", { n, all: things.length }) +
    (things.every((x, i) => !!save.done[x.id] === i < first)
      ? `<br><b>${t("Somebody from the other bank is at the door, with {n} new things!", { n: things.length - first })}</b>`
      : "");
  $("go").textContent = t(!n ? "Open the shop" : n === things.length ? "Mend again" : "Next, please");
  $("go").onclick = () => start(next.id);
  $("day").textContent = did
    ? save.today.row > 1
      ? t("Mended. {n} days in a row", { n: save.today.row })
      : t("Mended. A new one tomorrow")
    : save.today.day === d - 1 && save.today.row
      ? t(save.today.row > 1 ? "{n} days in a row so far" : "{n} day in a row so far", { n: save.today.row })
      : t("The same for everybody");
  $("shelves").innerHTML = chapters
    .map((c) => {
      const i = things.indexOf(c.things[0]),
        open = isOpen(i),
        whole = c.things.every((t) => save.done[t.id]);
      return `<section${open ? "" : ' class="shut"'}><h2>${c.title}</h2><p>${open ? c.blurb : t("Not yet.")}</p><div class="shelf">${c.things
        .map((x, k) => {
          const on = save.done[x.id];
          return `<button data-id="${x.id}"${isOpen(i + k) ? "" : " disabled"} class="${on ? "whole" : x === next && open ? "next" : ""}" aria-label="${t(on ? "{name}, mended" : isOpen(i + k) ? "{name}, broken" : "{name}, not yet", { name: x.name })}">${on ? `<img alt="" data-pic="${x.id}">` : `<b>${figures(i + k + 1)}</b>`}</button>`;
        })
        .join(
          "",
        )}</div>${whole && c.end ? `<details><summary>${t("What happened in the evening")}</summary><p>${c.end}</p></details>` : ""}</section>`;
    })
    .join("");
  tellUpdated(save, $("shelves"));
  hang();
};
/** The pictures come a few at a time, so that the shelf is there at once. */
const hang = () => {
  const l = [...document.querySelectorAll<HTMLImageElement>("#shelves img:not([src])")].slice(0, 3);
  for (const e of l) e.src = pic(things.find((t) => t.id === e.dataset.pic)!);
  if (l.length && mode === "menu") requestAnimationFrame(hang);
};
const HOW: Record<Thing["job"]["kind"], string[]> = {
  dish: [t("Drag a piece to where its crack goes on. If it fits, it clicks."), t("What has clicked moves as one.")],
  glass: [
    t("The light has to be like in the old picture."),
    t("Yellow and red give orange, yellow and blue green, red and blue violet. All three give brown."),
  ],
  engine: [
    t("Two wheels work together when their teeth just meet."),
    t("Everything blue has to turn. The red one has the crank."),
  ],
};
const pause = () => {
  if (mode !== "play") return;
  drop();
  mode = "pause";
  const j = thing.job,
    l = [...HOW[j.kind]];
  if (j.kind === "engine" && j.traps)
    l.push(
      t("The arrow shows which way the last wheel has to turn."),
      t("Wheels that touch turn against each other. One more between them, and it goes the other way."),
      t("No wheel may stay on the table."),
    );
  if (j.kind === "dish" ? j.turns : j.kind === "glass" && j.turns) l.push(t("A tap turns."));
  if (j.spare) l.push(t("One is too many. It stays on the table."));
  card(
    `<h2>${thing.name}</h2><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("The shelf")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(thing.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
/** Piece, where it goes (as a part of the screen), and what the ad shouts. */
const AD: [number, number, number, string][] = [
  [0, 0.3, 0.34, t("Put it back together!!")],
  [1, 0.72, 0.6, t("No, not THERE!!!")],
  [2, 0.28, 0.72, t("Just use GLUE??")],
  [3, 0.6, 0.3, t("WHY is this so HARD?!")],
];
const AD_CUP: Thing = {
  ...things[1],
  id: "ad",
  seed: 9,
  job: { kind: "dish", shape: "cup", paint: "berries", n: 5, turns: true },
};
const startAd = () => {
  setup(AD_CUP);
  mode = "ad";
  only("ad");
  size();
  adT = adStep = 0;
  finger = null;
  $("cap").textContent = t("Only 1% can fix this cup!");
};
const adTick = (dt: number) => {
  adT += dt;
  const u = adT - 1.3,
    n = Math.floor(u / 2.3),
    v = u - n * 2.3;
  if (u < 0) return;
  if (n >= AD.length) {
    finger = null;
    $("cap").textContent = t("IMPOSSIBLE!!!");
    if (u > AD.length * 2.3 + 1.8) yourTurn();
    return;
  }
  const [i, x, y, w] = AD[n],
    to: [number, number] = [x * view.w, y * view.h];
  if (adStep < n * 2 + 1 && v > 0.45) {
    adStep = n * 2 + 1;
    const [a, b] = bench.items()[i];
    adFrom = [a, b];
    bench.down(a, b, false);
    play("lift");
  }
  if (adStep === n * 2 + 1) {
    const q = Math.min(1, Math.max(0, (v - 0.5) / 0.9)),
      e = q * q * (3 - 2 * q),
      wob = v > 1.4 ? Math.sin(v * 60) * 5 : 0,
      at: [number, number] = [adFrom[0] + (to[0] - adFrom[0]) * e + wob, adFrom[1] + (to[1] - adFrom[1]) * e];
    bench.move(...at);
    finger = [at[0], at[1], 1];
    if (v > 1.45) $("cap").textContent = w;
    if (v > 1.9) {
      bench.up(false);
      play("no");
      adStep++;
    }
  } else if (adStep === n * 2) {
    const [a, b] = bench.items()[i];
    finger = [a, b, v / 0.45];
  } else if (finger) finger[2] = 0.3;
};
let adFrom: [number, number] = [0, 0];
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = null;
  bench.up(true);
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Every piece is in the box, and a piece that fits always clicks. There is no clock, and help costs nothing.")}</p><button class="go" id="st">${t("Open the shop")}</button><div class="two"><button id="lv">${t("The shelf")}</button></div>`,
  );
  $("st").onclick = () => start(things[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const drop = () => {
  if (pointer >= 0 || key >= 0) bench.up(true);
  pointer = key = -1;
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || pointer >= 0) return;
  drop();
  if (!bench.down(e.clientX, e.clientY, e.pointerType === "touch")) return;
  pointer = e.pointerId;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* a finger that is gone already */
  }
});
/* only when the finger is up again, or it would press what appears under it */
cv.addEventListener("click", () => {
  if (mode === "mended" && ended > 1.2) thanks();
  else if (mode === "noon" && ended > 2) theEnd();
});
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId === pointer && mode === "play") bench.move(e.clientX, e.clientY);
});
const letGo = (e: PointerEvent, lose = false) => {
  if (e.pointerId !== pointer) return;
  pointer = -1;
  bench.up(lose || mode !== "play");
};
cv.addEventListener("pointerup", (e) => letGo(e));
cv.addEventListener("pointercancel", (e) => letGo(e, true));
$("hint").onclick = () => {
  if (mode !== "play") return;
  wake();
  drop();
  bench.hint();
};
$("home").onclick = pause;
$("shelves").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.id && !b.disabled) start(b.dataset.id);
};
$("today").onclick = () => start("today");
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
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (e.key === "Enter" && mode === "mended" && ended > 1.2) return thanks();
  if (e.key === "Enter" && mode === "noon" && ended > 2) return theEnd();
  if (mode !== "play" || pointer >= 0) return;
  const l = bench.items();
  if (/^[0-9]$/.test(e.key)) {
    const i = (+e.key + 9) % 10;
    if (i >= l.length) return;
    drop();
    keyAt = [...l[i]];
    if (bench.down(...keyAt, false)) key = i;
  } else if (e.key === "h") {
    drop();
    bench.hint();
  } else if (key >= 0) {
    if (e.key.startsWith("Arrow")) {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!;
      keyAt = [
        Math.min(view.w - 8, Math.max(8, keyAt[0] + dx * 14)),
        Math.min(view.h - 8, Math.max(60, keyAt[1] + dy * 14)),
      ];
      bench.move(...keyAt);
    } else if (e.key === "Enter" || e.key === " ") {
      key = -1;
      bench.up(false);
    } else return;
    e.preventDefault();
  }
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const hand = (e: G) => {
  if (!finger) return;
  const [x, y, d] = finger;
  e.save();
  e.translate(x, y + (1 - d) * 12);
  e.rotate(-0.35);
  e.scale(1.2, 1.2);
  curve(
    e,
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
    0,
    0,
    "#fff",
    3,
  );
  e.restore();
};
const pc = $("who") as HTMLCanvasElement,
  pg = pc.getContext("2d")!;
const tick = (dt: number) => {
  time += dt;
  if (mode === "menu") return;
  g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  if (mode === "noon" || (mode === "over" && scene() && ended > 0 && save.done[thing.id])) {
    ended += dt;
    if (scene() === "bridge") {
      river(g, view.w, view.h, ended);
      if (mode === "noon") {
        if (ended >= MEET && ended - dt < MEET) {
          play("click");
          play("won");
        }
        if (ended > 10.5) theEnd();
      }
      return;
    }
    noon(g, view.w, view.h, ended, large());
    if (mode === "noon") {
      const s = Math.floor((ended - 0.4) / 1.5);
      if (s > struck && s < 12) play("strike");
      struck = s;
      if (ended > 19.5) theEnd();
    }
    return;
  }
  struck = -1;
  if (mode === "play" && tellAt >= 0 && time >= tellAt) {
    tellAt = -1;
    say(FIRST[thing.id]);
  }
  if (mode === "ad") adTick(dt);
  if (mode === "mended") {
    ended += dt;
    if (ended > 2.4) thanks();
  }
  table(g, view.w, view.h, view.dpr);
  bench.draw(g, mode === "pause" ? 0 : still ? 1 : dt, time);
  bits.draw(g, dt);
  hand(g);
  if (mode !== "ad") {
    pg.setTransform(1, 0, 0, 1, 0, 0);
    pg.clearRect(0, 0, pc.width, pc.height);
    face(pg, thing.who, 60, 66, 52, mood, time);
  }
};
let struck = -1,
  glass: Window | null = null;
/** The large window of the clock. */
const large = () => {
  const t = things.find((q) => q.id === "f4")!,
    b = glass ? null : boxOf(t.job, t.seed);
  if (b?.kind === "glass") glass = b.window;
  return glass!;
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "mended") thanks();
    else if (mode === "noon") theEnd();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  mend: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get thing() {
      return thing;
    },
    get bench() {
      return bench;
    },
    get said() {
      return $("say").textContent;
    },
    things,
    start,
    menu,
    tick,
    todayOf,
    boxOf,
  },
});
save = saved("mend", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
