// Under the sand: the finger, the camera, who does what, the storm and the menus. The rules are in rules.ts, the maps in maps.ts.
import { dayNow, wonDay } from "../../../shared/day";
import {
  $,
  clamp,
  fingers,
  fonts,
  frames,
  keep,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  still,
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { C, done, line, mix, oval, words } from "./brush";
import { maps, stage } from "./maps";
import * as R from "./rules";
import { draw, ease, memo, stoodOn, which, type Memo, type View } from "./scene";
import { air, play, pluck, wake } from "./sound";
import { todayOf } from "./today";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ask" | "ad" | "end" | "pause";
interface Save {
  /** Stars, and the most seconds that were left. */
  done: Record<string, number>;
  best: Record<string, number>;
  seen: boolean;
  /** The day of the calendar that was played last, its stars, and how many days in a row. */
  today: { day: number; stars: number; row: number };
}
let save: Save = { done: {}, best: {}, seen: false, today: { day: 0, stars: 0, row: 0 } };
let W: R.World = R.begin(maps[0]),
  M: Memo = memo(W),
  mode: Mode = "menu",
  time = 0,
  acc = 0,
  since = 0,
  /** The storm waits for the first step. */
  going = false,
  stick: { id: number; x: number; y: number; dx: number; dy: number; t: number; far: number } | null = null,
  keys = new Set<string>(),
  adT = 0,
  endT = 0,
  heyT = 0,
  /** Who is asked what to do, and who still waits for a first word. */
  asked = "",
  /** Which gate is asked about: who stands on its plate? */
  plate = "",
  queue: string[] = [],
  told = "",
  /** Until when the page says how a rock moves. */
  pushT = 0,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0;
let flies: { good: R.Good; x: number; y: number; to: [number, number]; you: boolean; t: number }[] = [],
  floats: { x: number; y: number; t: number; w: string; c: string; s: number }[] = [];
const bits = makeBits();
const store = () => keep("sand", JSON.stringify(save));
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const isToday = () => W.c.id === "today";
const NAME: Record<R.Task, string> = {
  dig: "Dig",
  chop: "Chop",
  carry: "Carry",
  saw: "Saw",
  build: "Build",
  stand: "on the plate",
};
const GOOD: Record<string, string> = {
  dig: "is quick with the shovel.",
  chop: "is quick with the axe.",
  carry: "carries twice as much, and runs.",
  saw: "is quick at the saw.",
  build: "is quick with the hammer.",
};
const BUILT: Record<R.Work, string> = {
  bridge: "The bridge holds!",
  ladder: "Up we go!",
  door: "It's open!",
  tower: "What a view!",
  well: "Water! Everybody is quicker.",
  rock: "It rolls away!",
  gate: "It stays open!",
};

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  drawing = fingers(cv),
  g = cv.getContext("2d")!;
const V: View = { x: 0, y: 0, k: 40, w: 1, h: 1, dpr: 1 };
/** What the row of faces covers. */
let low = 0;
const near = () => clamp(Math.min(V.w / 9.4, V.h / 13), 32, 74);
const size = () => {
  V.dpr = Math.min(between.dots(), 2);
  V.w = innerWidth;
  V.h = innerHeight;
  cv.width = V.w * V.dpr;
  cv.height = V.h * V.dpr;
  V.k = near();
};
const lookAt = (x: number, y: number, how: number) => {
  const hw = V.w / 2 / V.k,
    hh = V.h / 2 / V.k,
    side = 0.3,
    down = low / V.k,
    X = W.w - side * 2 < hw * 2 ? W.w / 2 : clamp(x, hw + side, W.w - hw - side),
    Y = W.h + 2.4 + down < hh * 2 ? W.h / 2 - 0.6 + down / 2 : clamp(y + down / 2, hh - 1.6, W.h - hh + 0.4 + down);
  V.x = mix(V.x, X, how);
  V.y = mix(V.y, Y, how);
};
const only = (...ids: string[]) => {
  for (const id of ["menu", "hud", "ad", "card", "end", "crew", "ask", "drop"]) show(id, ids.includes(id));
};
const float = (w: string, x: number, y: number, c = "#fff", s = 17) => floats.push({ x, y, t: 0, w, c, s });
/** A small canvas for a button, 0, 0 is its middle. */
const small = (el: HTMLCanvasElement, w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
  const d = Math.min(between.dots(), 3);
  el.width = w * d;
  el.height = h * d;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  const q = el.getContext("2d")!;
  q.scale(d, d);
  q.translate(w / 2, h / 2);
  f(q);
};
const face = (el: HTMLCanvasElement, name: string, s = 40, bored = false) =>
  small(el, s, s, (q) => {
    q.scale(s / 38, s / 38);
    if (name === "Biscuit") {
      q.translate(-9, 15);
      A.dog(q, 0, 0, { face: 1, walk: 0, dig: false, time: 1 }, 1.1);
    } else {
      q.translate(0, 4);
      A.head(q, A.LOOK[name], { time: 1, bored });
    }
  });
const icon = (el: HTMLCanvasElement, k: R.Job, s = 44) =>
  small(el, s, s, (q) => {
    q.scale(s / 46, s / 46);
    if (k === "saw") q.translate(-12, 3);
    else if (k === "carry") q.translate(0, 4);
    else {
      q.rotate(0.5);
      q.translate(0, k === "dig" ? 10 : 8);
    }
    A.tool(q, k, k === "carry" ? 1.25 : 1.08);
  });

/** The sign of a gate, as on its plate. */
const mark = (el: HTMLCanvasElement, id: string, s = 27) =>
  small(el, s, s, (q) => {
    q.scale(s / 27, s / 27);
    oval(q, 0, 0, 11);
    done(q, A.GATE[which(W, id)], 2);
    A.sign(q, 0, 0, 6.5, which(W, id), "#fff", 0);
  });

/* ---------- who does what ---------- */
/** The gates somebody can stand for: the plate is found, and it is not open for good. */
const plates = () => W.places.filter((p) => p.site.what === "gate" && !p.done && R.known(W, p));
const canReach = (m: R.Man, p: R.Place) => R.flood(W, R.cellAt(W, m.x, m.y), m.id)[p.spot] >= 0;
const hands = () => W.men.filter((m) => m.state === "up" && m.folk.good !== "sniff");
let shown = "";
const crew = () => {
  const l = hands(),
    now = l.map((m) => `${m.id}${m.job}${m.goal && m.busy ? 1 : 0}`).join();
  if (now === shown) return;
  const fresh =
    shown.replace(/[^0-9,]/g, "").length !== now.replace(/[^0-9,]/g, "").length || !$("crew").children.length;
  shown = now;
  if (fresh || $("crew").children.length !== l.length) {
    $("crew").innerHTML = l
      .map((m) => `<button data-id="${m.id}"><canvas></canvas><canvas></canvas></button>`)
      .join("");
    const many = V.w / l.length < 49 ? Math.ceil(l.length / 2) : l.length;
    $("crew").style.gridTemplateColumns = `repeat(${many}, minmax(44px, 62px))`;
    low = l.length ? $("crew").offsetHeight + 8 : 0;
  }
  l.forEach((m, i) => {
    const b = $("crew").children[i] as HTMLElement,
      [a, c] = b.querySelectorAll("canvas"),
      bored = !!m.job && !(m.goal && m.busy);
    face(a, m.folk.name, 40, bored);
    /* no job yet: no picture of one. A canvas nobody has drawn on would be a big yellow box */
    c.hidden = !m.job;
    if (m.job === "stand") mark(c, m.post);
    else if (m.job) icon(c, m.job, 27);
    b.classList.toggle("bored", bored);
    const who = { name: t(m.folk.name), job: m.job ? t(NAME[m.job]) : t("nothing yet") };
    b.setAttribute(
      "aria-label",
      bored ? t("{name}: {job}, has to wait. Change", who) : t("{name}: {job}. Change", who),
    );
  });
};
/** What lies ready for each job, empty when there is nothing to do. */
const ready = (): Record<R.Job, string> => {
  const open = W.places.filter((p) => !p.done && p.site.what !== "gate" && R.known(W, p)),
    d = R.flood(W, R.cellAt(W, W.you.x, W.you.y), "you"),
    lying =
      [...W.piles.values()].reduce((a, l) => a + R.sum(l), 0) +
      (open.some((p) => R.lacks(p, "plank") > 0) ? (W.saw?.plank ?? 0) : 0),
    lack = open.reduce((a, p) => a + Math.max(0, R.lacks(p, "plank")), 0),
    nail = open.reduce((a, p) => a + p.has.plank + p.has.stone - p.fixed, 0),
    rock = open.find((p) => p.site.folk && d[p.spot] >= 0),
    dunes = W.sand.filter((s, c) => s > R.THIN && R.sides(W, c).some((k) => d[k] >= 0 || W.sand[k] > R.THIN)).length,
    wood = Math.max(0, R.wants(W, "log")),
    stone = Math.max(0, R.wants(W, "stone"));
  return {
    dig: dunes ? t("dunes") : W.sand.some((s) => s > 0) ? t("a little") : "",
    chop: wood || stone ? t("{n} more", { n: wood + stone }) : t("enough"),
    carry: lying ? t("{n} lying", { n: lying }) : "",
    saw:
      !W.saw || W.sand[W.saw.c]
        ? t("no saw yet")
        : W.saw.log > 1
          ? t("{n} logs", { n: W.saw.log })
          : W.saw.log
            ? t("1 log")
            : lack
              ? t("no logs")
              : "",
    build: nail
      ? t("{n} ready", { n: nail })
      : rock
        ? t("rock {n}/{all}", { n: rock.push, all: rock.site.folk! })
        : open.length
          ? t("waits")
          : "",
  };
};
/** Nobody goes without a first job, also when the card of somebody else comes in between. */
const firstJob = () => {
  const m = W.men.find((m) => m.id === asked);
  if (m && !m.job && m.folk.good !== "sniff") R.give(W, asked, m.folk.good);
};
const ask = (id: string, first = false) => {
  const m = W.men.find((m) => m.id === id);
  if (!m || (mode !== "play" && mode !== "ask")) return;
  if (asked !== id) firstJob();
  mode = "ask";
  plate = "";
  asked = id;
  /* whoever was tapped before being introduced isn't introduced again */
  queue = queue.filter((q) => q !== id);
  stick = null;
  keys.clear();
  const e = $("ask"),
    r = ready(),
    name = t(m.folk.name),
    dog = m.folk.good === "sniff",
    called = (j: R.Job) => {
      const job = t(NAME[j]),
        ready = r[j];
      if (m.folk.good !== j) return ready ? t("{job}: {ready}", { job, ready }) : t("{job}: nothing", { job });
      return ready
        ? t("{job}: {ready}, {name} is good at it", { job, ready, name })
        : t("{job}: nothing, {name} is good at it", { job, name });
    },
    stand = plates()
      .map(
        (p) =>
          `<button data-g="${p.site.id}" class="${R.onPost(W, p.site.id) === m ? "on" : ""}"><canvas></canvas><b>${t(R.onPost(W, p.site.id) === m ? "Stands on the plate" : "Stand on the plate")}</b></button>`,
      )
      .join("");
  e.innerHTML = dog
    ? `<div class="who"><canvas></canvas><div><h2>${t("{name}!", { name })}</h2><p>${t("A dog. Nobody has to tell him anything: he digs where people are.")}</p></div></div><div class="stand">${stand}</div><button class="go" id="good">${t(m.job === "stand" ? "Dig again" : "Good dog")}</button>`
    : `<div class="who"><canvas></canvas><div><h2>${first ? t("This is {name}", { name }) : name}</h2><p>${t(GOOD[m.folk.good])}</p></div></div><div class="jobs">${R.JOBS.map(
        (j) =>
          `<button data-j="${j}" class="${m.job === j ? "on" : ""}" aria-label="${called(j)}">${m.folk.good === j ? '<svg viewBox="0 0 24 24"><path d="m12 2 3 7 7 .6-5.300 4.700 1.700 7.200L12 17.500l-6.400 4 1.700-7.200L2 9.600 9 9z"/></svg>' : ""}<canvas></canvas><b>${t(NAME[j])}</b>${r[j] ? `<i>${r[j]}</i>` : t("<i>nothing</i>")}</button>`,
      ).join("")}</div><div class="stand">${stand}</div>`;
  face(e.querySelector("canvas")!, m.folk.name, 62);
  for (const b of e.querySelectorAll<HTMLElement>("[data-g]")) mark(b.querySelector("canvas")!, b.dataset.g!);
  for (const b of e.querySelectorAll<HTMLElement>("[data-j]"))
    icon(b.querySelector("canvas")!, b.dataset.j as R.Job, 46);
  show("ask", true);
};
/** A plate was tapped: who stands here? */
const askPlate = (site: string) => {
  const p = plates().find((p) => p.site.id === site);
  if (!p || (mode !== "play" && mode !== "ask")) return;
  firstJob();
  mode = "ask";
  asked = "";
  plate = site;
  stick = null;
  keys.clear();
  const on = R.onPost(W, site),
    l = W.men.filter((m) => m.state === "up"),
    can = l.filter((m) => canReach(m, p)),
    lack = R.lacks(p, "stone"),
    e = $("ask"),
    called = (m: R.Man) => {
      const name = t(m.folk.name),
        here = can.includes(m);
      if (m.folk.good === "sniff") return here ? name : t("{name}, can't get here", { name });
      const job = t(NAME[m.folk.good]);
      return here
        ? t("{name}, good at: {job}", { name, job })
        : t("{name}, good at: {job}, can't get here", { name, job });
    };
  e.innerHTML = `<div class="who"><canvas></canvas><div><h2>${t("Who stands here?")}</h2><p>${[
    lack > 1
      ? t("The gate stays open as long as somebody does. With {n} more stones here it stays open for good.", {
          n: lack,
        })
      : t(
          lack > 0
            ? "The gate stays open as long as somebody does. With one more stone here it stays open for good."
            : "The gate stays open as long as somebody does.",
        ),
    l.length && !can.length
      ? t("Nobody else gets here: stand on it yourself.")
      : l.length
        ? ""
        : t("For now that is you."),
  ]
    .filter(Boolean)
    .join(
      " ",
    )}</p></div></div><div class="folk" style="--n:${l.length > 5 ? Math.ceil(l.length / 2) : Math.max(l.length, 4)}">${l
    .map(
      (m) =>
        `<button data-p="${m.id}" class="${m === on ? "on" : ""}" ${can.includes(m) || m === on ? "" : "disabled"} aria-label="${called(m)}"><canvas></canvas>${m.folk.good === "sniff" ? "" : "<canvas></canvas>"}<b>${t(m.folk.name)}</b></button>`,
    )
    .join("")}</div>${
    on || lack > 0
      ? `<div class="two">${on ? `<button data-p="">${t("Nobody")}</button>` : ""}${lack > 0 ? `<button data-first>${t(W.first === site ? "Stones not first" : "Stones here first")}</button>` : ""}</div>`
      : ""
  }`;
  small(e.querySelector("canvas")!, 62, 62, (q) => {
    q.scale(1.35, 1.35);
    A.plate(q, 0, -3, which(W, site), 0);
  });
  for (const b of e.querySelectorAll<HTMLElement>(".folk button")) {
    const m = W.men.find((m) => m.id === b.dataset.p)!,
      [a, c] = b.querySelectorAll("canvas");
    face(a, m.folk.name, 44);
    if (c) icon(c, m.folk.good as R.Job, 24);
  }
  show("ask", true);
};
/** Somebody goes to the plate, or nobody stands there any more. */
const send = (who: string, site: string) => {
  R.post(W, who || null, site);
  play("tap");
};
const first = (site: string) => {
  W.first = W.first === site ? "" : site;
  for (const m of W.men) if (m.job === "carry" && !R.sum(m.load)) m.goal = null;
};
const answer = (j?: R.Job) => {
  if (mode !== "ask") return;
  if (j) {
    R.give(W, asked, j);
    play("tap");
  }
  firstJob();
  asked = plate = "";
  mode = "play";
  show("ask", false);
  crew();
  if (queue.length) ask(queue.shift()!, true);
};
/* On a phone the tap that opens the card also clicks on whatever of the card is under the finger then. Only a finger that came
   down on the card counts, and a key. */
let pressed = false;
addEventListener("pointerdown", (e) => (pressed = $("ask").contains(e.target as Node)), true);
$("ask").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b || (e.detail && !pressed)) return;
  if (b.dataset.g !== undefined) send(asked, b.dataset.g);
  else if (b.dataset.p !== undefined) send(b.dataset.p, plate);
  else if (b.dataset.first !== undefined) first(plate);
  else if (b.id === "good") {
    const m = W.men.find((m) => m.id === asked);
    if (m?.job === "stand") R.post(W, null, m.post);
  }
  answer(b.dataset.j as R.Job | undefined);
};
$("crew").onclick = (e) => {
  const id = (e.target as HTMLElement).closest("button")?.dataset.id;
  wake();
  if (!id) return;
  if (mode === "ask" && asked === id) return answer();
  if (mode === "play" || mode === "ask") {
    play("tap");
    ask(id);
  }
};
$("drop").onclick = () => {
  if (mode !== "play") return;
  R.putDown(W);
  pluck(2);
};

/* ---------- a map ---------- */
const setUp = (w: R.World) => {
  W = w;
  M = memo(w);
  flies = [];
  floats = [];
  queue = [];
  asked = plate = "";
  bits.clear();
  stick = null;
  keys.clear();
  acc = 0;
  endT = 0;
  told = "";
  going = false;
  shown = "";
  low = 0;
  $("crew").innerHTML = "";
  size();
  lookAt(w.you.x, w.you.y, 1);
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  setUp(R.begin(id === "today" ? todayOf(day) : maps.find((m) => m.id === id)!));
  mode = "play";
  between.played(t(W.c.name), W.c.id);
  only("hud", "crew");
};
const seen = (x: number, y: number) => Math.abs(x - V.x) < V.w / 2 / V.k + 1 && Math.abs(y - V.y) < V.h / 2 / V.k + 1;
const happened = (e: R.Event) => {
  const h = W.you,
    at = (i: number): [number, number] => R.mid(W, i),
    close = (x: number, y: number) => Math.hypot(x - h.x, y - h.y) < 3;
  if (e.is === "sand") {
    const [x, y] = at(e.c);
    if (!seen(x, y)) return;
    bits.burst(
      x * A.U,
      y * A.U,
      e.deep ? 12 : 5,
      [C.sand, C.sandL, C.sandD],
      e.deep ? 150 : 95,
      210,
      e.deep ? 6 : 4,
      0.55,
    );
    if (close(x, y)) play(e.deep ? "dig" : "sand");
  } else if (e.is === "show") {
    const [x, y] = at(e.c),
      w = e.what === "S" ? t("a saw!") : "";
    if (w) float(w, x + 0.5, y - 1, C.gold, 20);
    if (e.what === "S") play("built");
  } else if (e.is === "chop") {
    M.shake[e.c] = 0.25;
    const [x, y] = at(e.c);
    if (e.you) play(e.what === "log" ? "chop" : "rock");
    else if (seen(x, y)) play("far");
    if (seen(x, y))
      bits.burst(
        x * A.U,
        y * A.U - 10,
        5,
        e.what === "log" ? [C.woodL, C.wood] : ["#c4c0d8", "#9893b2"],
        110,
        420,
        3,
        0.45,
      );
  } else if (e.is === "made") {
    const [x, y] = at(W.saw!.c);
    if (seen(x, y)) {
      play("saw");
      bits.burst((x + 0.5) * A.U, y * A.U - 4, 6, [C.woodL, C.plank], 120, 380, 3, 0.5);
    }
  } else if (e.is === "nail") {
    const [x, y] = at(W.places.find((p) => p.site.id === e.site)!.cells[0]);
    if (seen(x, y)) play("nail");
  } else if (e.is === "built") {
    const p = W.places.find((p) => p.site.id === e.site)!,
      [x, y] = at(p.cells[0]);
    play("built");
    bits.burst(x * A.U, y * A.U, 24, [C.gold, "#ff8fa8", "#8fe0ff", "#fff"], 190, 260, 5, 0.9, 1);
    float(t(BUILT[p.site.what]), x, y - 1.2, "#fff", 19);
    if (p.site.what === "rock")
      bits.burst(x * A.U + 20, y * A.U + 20, 22, ["#9893b2", "#c4c0d8", C.sandL], 210, 320, 7, 0.8, 1);
    if (p.site.what === "well" || p.site.what === "tower")
      for (const m of W.men) if (m.state === "up") M.glad[m.id] = 1.2;
  } else if (e.is === "gate") {
    const l = W.places.find((p) => p.site.id === e.site)!.cells.map(at);
    if (!l.some((c) => seen(...c))) return;
    play(e.open ? "open" : "shut");
    for (const [x, y] of l) bits.burst(x * A.U, y * A.U + 6, 4, [C.sand, C.sandD], 70, 260, 4, 0.45);
  } else if (e.is === "found") {
    const m = W.men.find((m) => m.id === e.who)!;
    play(m.folk.good === "sniff" ? "bark" : "found");
    M.glad[m.id] = 1.6;
    M.glad.you = 1;
    bits.burst(m.x * A.U, m.y * A.U - 20, 22, [C.gold, C.sandL, "#fff"], 180, 240, 5, 0.8, 1);
    float(t("{name}!", { name: t(m.folk.name) }), m.x, m.y - 1.9, C.gold, 23);
    if (!W.over && mode === "play") queue.push(m.id);
  } else if (e.is === "move") {
    if (!seen(...e.from) && !seen(...e.to)) return;
    if (flies.length < 60) flies.push({ good: e.good, x: e.from[0], y: e.from[1], to: e.to, you: e.you, t: 0 });
    if (e.you) {
      const n = R.sum(h.load);
      pluck(n);
      if (n >= R.CAP && e.to[0] === h.x) {
        float(t("full!"), h.x, h.y - 2, C.gold, 18);
        play("full");
      }
    }
  } else if (e.is === "won" || e.is === "storm") over();
};
const over = () => {
  if (mode === "ad") return;
  mode = "end";
  endT = 0;
  stick = null;
  queue = [];
  say("");
  only("hud");
  if (W.over === "won") {
    const left = Math.floor(W.c.time - W.t),
      n = R.starsFor(W.c, left);
    if (isToday()) {
      const was = save.today,
        is = wonDay(was, day);
      if (is !== "late") was.stars = is === "again" ? Math.max(was.stars, n) : n;
    } else {
      save.done[W.c.id] = Math.max(save.done[W.c.id] ?? 0, n);
      markWon(save, W.c.id);
      save.best[W.c.id] = Math.max(save.best[W.c.id] ?? 0, left);
    }
    store();
    play("won");
  } else {
    play("storm");
    between.lost();
  }
};
const endCard = () => {
  const won = W.over === "won",
    left = Math.floor(W.c.time - W.t),
    n = won ? R.starsFor(W.c, left) : 0,
    out = R.missing(W),
    next = maps[maps.indexOf(W.c) + 1],
    l = hands().filter((m) => m.job && m.did + m.stood > 5),
    lazy = [...l].sort((a, b) => b.stood - a.stood)[0],
    long =
      lazy && lazy.stood > 14
        ? t("{name} stood around for {n} seconds.", { name: t(lazy.folk.name), n: Math.round(lazy.stood) })
        : l.length
          ? t("Hardly anybody stood around.")
          : "",
    more = won && n < 3 ? ` ${t("The next star needs {n} seconds.", { n: W.c.left[n === 2 ? 0 : 1] })}` : "";
  /* the pause card has buttons with the same names */
  $("card").innerHTML = "";
  $("end").innerHTML =
    `${won ? `<div class="st big">${starRow(n)}</div>` : ""}<h2>${t(won ? "Everybody is here" : "The storm is here")}</h2><p>${won ? `${t("{n} seconds before the storm.", { n: left })}${more}` : out === 1 ? t("One is still out there, and safe under a blanket until you try again.") : t("{n} are still out there, and safe under a blanket until you try again.", { n: out })}</p>${l.length ? `<div class="work" aria-label="${t("How much of the time everybody worked")}">${l.map((m) => `<span><canvas data-n="${m.folk.name}"></canvas><u><s style="width:${Math.round((100 * m.did) / (m.did + m.stood))}%"></s></u></span>`).join("")}</div>` : ""}${long ? `<p>${long}</p>` : ""}${won && next && !isToday() ? `<button class="go" id="nx">${t("Next: {name}", { name: t(next.name) })}</button>` : `<button class="go" id="ag">${t("Once more")}</button>`}<div class="two">${won && next && !isToday() ? `<button id="ag">${t("Again")}</button>` : ""}<button id="lv">${t("Maps")}</button></div>`;
  only("end");
  for (const c of $("end").querySelectorAll<HTMLCanvasElement>("canvas")) face(c, c.dataset.n!, 34);
  if ($("nx")) $("nx").onclick = () => start(next.id);
  $("ag").onclick = () => start(W.c.id);
  $("lv").onclick = menu;
  settle($("end"));
};

/* ---------- menus ---------- */
const open = (i: number) => !i || !!save.done[maps[i - 1].id] || !!save.done[maps[i].id];
const menu = () => {
  mode = "menu";
  stick = null;
  only("menu");
  say("");
  const got = maps.reduce((a, m) => a + Math.min(3, save.done[m.id] ?? 0), 0),
    now = maps.find((m, i) => open(i) && !save.done[m.id]) ?? maps.find((m) => (save.done[m.id] ?? 0) < 3) ?? maps[0],
    was = save.today,
    row = was.row,
    d = dayNow();
  $("total").innerHTML = t("<b>{n}</b> of {all} stars", { n: got, all: maps.length * 3 });
  /* somebody who had found everybody before there were more places */
  const old = OLD.find((n) => !maps.slice(n).some((m) => save.done[m.id]));
  if (old && maps.slice(0, old).every((m) => save.done[m.id]))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new places are waiting!", { n: maps.length - old })}<br>`);
  $("go").textContent = t("Play: {name}", { name: t(now.name) });
  $("go").onclick = () => start(now.id);
  $("today").querySelector("b")!.innerHTML =
    was.day === d
      ? row > 1
        ? t("Everybody found, {n} of 3 stars, {row} days in a row", { n: was.stars, row })
        : t("Everybody found, {n} of 3 stars", { n: was.stars })
      : was.day === d - 1 && row
        ? row === 1
          ? t("Yesterday is done. And today?")
          : t("{n} days in a row. And today?", { n: row })
        : t("A new place every morning, the same for everyone");
  $("maps").innerHTML = maps
    .map(
      (m, i) =>
        `<button data-id="${m.id}" ${open(i) ? "" : "disabled"}><canvas width="184" height="184"></canvas><h2>${t(m.name)}</h2><p>${open(i) ? t(m.text) : t("First find everybody before this one.")}</p><span class="st">${starRow(save.done[m.id] ?? 0)}${save.done[m.id] ? `<i>${t("{n} s left", { n: save.best[m.id] ?? 0 })}</i>` : ""}</span></button>`,
    )
    .join("");
  tellUpdated(save, $("maps"));
  $("maps")
    .querySelectorAll("button")
    .forEach((b, i) => {
      picture(b.querySelector("canvas")!, maps[i], !!save.done[maps[i].id]);
      b.onclick = () => start(maps[i].id);
    });
};
/** So many places there were at first, and later. */
const OLD = [10, 22];
/** A map as a small picture: sand, or what was under it. */
const picture = (c: HTMLCanvasElement, m: R.Chart, found: boolean) => {
  const w = R.begin(m);
  if (found) {
    w.sand.fill(0);
    for (const p of w.places) p.done = true;
    for (const p of w.men) p.state = "door";
  }
  const o = memo(w);
  if (found) o.green.fill(1);
  draw(
    c.getContext("2d")!,
    w,
    { x: w.w / 2, y: w.h / 2 - 0.3, k: 184 / Math.min(w.w, w.h), w: 184, h: 184, dpr: 1 },
    o,
    1,
  );
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const pause = () => {
  if (mode === "ask") answer();
  queue = [];
  if (mode === "ask") answer();
  if (mode !== "play" || W.over) return;
  mode = "pause";
  stick = null;
  keys.clear();
  card(
    `<h2>${t(W.c.name)}</h2><p>${t("Find everybody before the storm. Three stars with {n} seconds left, two with {two}.", { n: W.c.left[0], two: W.c.left[1] })}</p><p>${t("Tap a face to give somebody another job. Tap what has to be built, and everybody brings things there first.")}${W.places.some((p) => p.site.what === "gate") ? ` ${t("Tap a plate to say who stands on it.")}` : ""}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Maps")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(W.c.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const startAd = () => {
  mode = "ad";
  setUp(R.begin(stage));
  W.you.load = { log: 14, plank: 6, stone: 3 };
  adT = 0;
  going = true;
  $("cap").textContent = t("Only 1% can find him!");
  only("ad");
};
const [AX, AY] = [6.5, 7.5];
/** Round and round, never where it calls. */
const adWalk = (): [number, number] => {
  if (adT < 0.6 || adT > 7.4) return [0, 0];
  const h = W.you,
    a = Math.atan2(h.y - AY, h.x - AX) + 0.5,
    x = AX + Math.cos(a) * 2.75,
    y = AY + Math.sin(a) * 2.75,
    d = Math.hypot(x - h.x, y - h.y) || 1;
  return [((x - h.x) / d) * 0.95, ((y - h.y) / d) * 0.95];
};
const adTick = (dt: number) => {
  const was = adT;
  adT += dt;
  const at = (s: number) => was < s && adT >= s;
  if (at(2.8)) $("cap").textContent = t("Where could he be?");
  if (at(5.2)) $("cap").textContent = t("This is IMPOSSIBLE!");
  if (at(7.4)) {
    $("cap").textContent = t("WHYYY??");
    play("storm");
  }
  if (Math.floor(was / 1.1) !== Math.floor(adT / 1.1) && adT < 7.4) play("hey");
  if (at(10.6)) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "pause";
  stick = null;
  say("");
  only();
  W.c = stage;
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Run over the sand, find the people under it, and give everybody something to do.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Maps")}</button></div>`,
  );
  $("st").onclick = () => start(maps[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const REACH = 46;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "ask") {
    answer();
    return;
  }
  if (mode !== "play" || stick) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: time, far: 0 };
  cv.setPointerCapture?.(e.pointerId);
});
addEventListener("pointermove", (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x,
    dy = e.clientY - stick.y;
  const d = Math.hypot(dx, dy),
    far = REACH * 1.25;
  stick.far = Math.max(stick.far, d);
  /* the stick comes along, so turning back is quick */
  if (d > far) {
    stick.x += dx * (1 - far / d);
    stick.y += dy * (1 - far / d);
    dx *= far / d;
    dy *= far / d;
  }
  stick.dx = dx;
  stick.dy = dy;
});
const let_go = (e: PointerEvent) => {
  if (!stick || e.pointerId !== stick.id) return;
  const { far, t } = stick;
  stick = null;
  if (far < 9 && time - t < 0.4 && e.type === "pointerup") tapped(e.clientX, e.clientY);
};
addEventListener("pointerup", let_go);
addEventListener("pointercancel", let_go);
/** A short tap: on somebody, or on something that has to be built. */
const tapped = (X: number, Y: number) => {
  const x = V.x + (X - V.w / 2) / V.k,
    y = V.y + (Y - V.h / 2) / V.k,
    /* the dog can stand on a plate, so with one he can be asked too */
    m = W.men
      .filter((m) => m.state === "up" && (m.folk.good !== "sniff" || plates().length))
      .map((m) => ({ m, d: Math.hypot(m.x - x, m.y - 0.6 - y) }))
      .sort((a, b) => a.d - b.d)[0];
  let p: R.Place | null = null,
    v = 1.6;
  for (const q of W.places) {
    if (q.done || !R.known(W, q)) continue;
    /* a gate: the plate counts as much as the stakes */
    if (q.site.what === "gate") {
      const d = Math.hypot(R.mid(W, q.spot)[0] - x, R.mid(W, q.spot)[1] - 0.2 - y);
      if (d < v) {
        v = d;
        p = q;
      }
    }
    const mid = q.cells.map((c) => R.mid(W, c)),
      d = Math.hypot(
        mid.reduce((a, c) => a + c[0], 0) / mid.length - x,
        mid.reduce((a, c) => a + c[1], 0) / mid.length - 0.6 - y,
      );
    if (d < v) {
      v = d;
      p = q;
    }
  }
  if (m && m.d < 0.9 && m.d < v) {
    play("tap");
    ask(m.m.id);
  } else if (p?.site.what === "gate") {
    play("tap");
    askPlate(p.site.id);
  } else if (p) {
    play("tap");
    W.first = W.first === p.site.id ? "" : p.site.id;
    if (W.first && p.site.folk) {
      /* whoever has the hammer comes to push */
      float(t("Everybody push!"), R.mid(W, p.cells[0])[0] + 0.5, R.mid(W, p.cells[0])[1] - 1.7, C.gold, 19);
      for (const m of W.men)
        if (m.job === "build") {
          m.goal = null;
          m.path = [];
          m.think = 0;
        }
      pushT = time + 7;
    } else if (W.first) float(t("This first!"), R.mid(W, p.cells[0])[0], R.mid(W, p.cells[0])[1] - 1.7, C.gold, 19);
    for (const m of W.men) if (m.job === "carry" && !R.sum(m.load)) m.goal = null;
  }
};
const WAYS: Record<string, [number, number]> = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, -1],
  s: [0, 1],
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "ask") answer();
    else if (mode === "play") pause();
    else if (mode === "pause" && W.c.id !== "ad") resume();
    else if (mode === "end") menu();
    return;
  }
  if (mode === "play" && /^[1-9]$/.test(e.key)) {
    const m = hands()[+e.key - 1];
    if (m) ask(m.id);
    return;
  }
  if (mode === "ask" && plate && /^[1-9]$/.test(e.key))
    return $("ask").querySelectorAll<HTMLElement>(".folk button")[+e.key - 1]?.click();
  if (mode === "ask" && /^[1-5]$/.test(e.key)) return answer(R.JOBS[+e.key - 1]);
  const k = e.key.toLowerCase();
  if (mode !== "play" || !WAYS[k]) return;
  wake();
  keys.add(k);
  e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => {
  keys.clear();
  stick = null;
});
const wish = (): [number, number] => {
  if (stick) {
    const d = Math.hypot(stick.dx, stick.dy);
    if (d < 9) return [0, 0];
    const v = Math.min(1, (d - 4) / (REACH - 14));
    return [(stick.dx / d) * v, (stick.dy / d) * v];
  }
  let x = 0,
    y = 0;
  for (const k of keys) {
    x += WAYS[k][0];
    y += WAYS[k][1];
  }
  const d = Math.hypot(x, y);
  return d ? [x / d, y / d] : [0, 0];
};
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", pause);
button("skip", yourTurn);
button("watch", startAd);
button("today", () => start("today"));
addEventListener("resize", () => {
  size();
  shown = "";
  $("crew").innerHTML = "";
  if (mode === "play" || mode === "ask") crew();
  lookAt(W.you.x, W.you.y, 1);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});

/* ---------- a word at the right moment ---------- */
const say = (w: string) => {
  const e = $("say");
  if (e.textContent !== w) e.textContent = w;
};
/** Everything lies ready, and only the hammer is missing. */
const ALL_THERE: Record<string, string> = {
  bridge: t("All is there for the bridge."),
  ladder: t("All is there for the ladder."),
  door: t("All is there for the door."),
  tower: t("All is there for the tower."),
  well: t("All is there for the well."),
};
/** Since when everything lies ready somewhere and nobody builds. */
let lull = { at: 0, id: "", n: 0 };
/** Is that so for a while already? Then what it is. */
const nobodyBuilds = () => {
  const p = R.ready(W),
    n = p ? p.fixed + p.t : 0;
  if (!p || lull.id !== p.site.id || lull.n !== n || W.t < lull.at || hands().some((m) => m.job === "build"))
    lull = { at: W.t, id: p?.site.id ?? "", n };
  return p && W.t - lull.at > 5 ? ALL_THERE[p.site.what] : "";
};
const word = (): string => {
  if (mode !== "play") return "";
  const idle = nobodyBuilds();
  const rock = W.places.find((p) => p.site.folk && !p.done && R.known(W, p));
  if (rock) {
    const n = rock.site.folk!,
      all = hands().length + 1,
      on = hands().filter((m) => m.job === "build").length,
      near = rock.front.some((c) => Math.hypot(R.mid(W, c)[0] - W.you.x, R.mid(W, c)[1] - W.you.y) < 2);
    if (rock.push < n && (time < pushT || near)) {
      if (all < n) return t("{n} have to push at once. Find more people first.", { n });
      if (on + 1 < n)
        return t("{n} have to push at once: you, and {more} with the job Build. Tap a face.", { n, more: n - 1 });
      if (!near) return t("Now push with them.");
    }
  }
  /* gates: a plate that nobody can get to, and the first time what a plate is for */
  for (const p of plates()) {
    const m = R.onPost(W, p.site.id);
    if (m && !p.open && !canReach(m, p))
      return t("{name} is behind the gate. Stand on the plate, then it opens.", { name: t(m.folk.name) });
  }
  if (W.c.id === "m23" && !save.done.m23) {
    const p = W.places.find((p) => p.site.what === "gate")!,
      close = p.cells.some((c) => Math.hypot(R.mid(W, c)[0] - W.you.x, R.mid(W, c)[1] - W.you.y) < 2.6);
    if (!R.known(W, p)) return close ? t("A gate. Somewhere in the sand there is a plate for it.") : "";
    if (!R.onPost(W, p.site.id)) {
      if (!p.open && close) return t("Somebody has to stand on the plate, or the gate is shut.");
      if (stoodOn(W, p))
        return t(
          hands().length
            ? "It opens! Tap the plate: who stays here?"
            : "It opens! But only while somebody stands here.",
        );
    }
  }
  if (idle)
    return `${idle} ${hands().length ? t("Build it, or give somebody the job Build.") : t("Stand next to it and build.")}`;
  const h = W.you,
    first = W.c.id === "m1",
    wait = W.places.find((p) => !p.done && R.known(W, p));
  if (first && W.t < 9 && !W.men.some((m) => m.state === "up")) return t("Drag to run. The sand flies away.");
  if (first && !save.done.m1) {
    if (h.load.log && !R.sawKnown(W)) return t("Logs. There must be a saw somewhere.");
    if (h.load.log >= 4) return t("Bring the logs to the saw.");
    if (h.load.plank && wait) return t("Planks. Bring them to the bridge.");
    if (W.saw?.log && h.act !== "saw" && !W.men.some((m) => m.job === "saw"))
      return t("Somebody has to stand at the saw.");
    if (wait && !W.saw?.plank && !R.sum(h.load) && W.t > 12) return t("Trunks give logs. Just stand next to one.");
  }
  if (W.c.id === "m2" && !save.done.m2) {
    const m = hands().find((m) => m.job && !m.busy && m.stood > 6);
    if (m && told !== "wait") {
      told = "wait";
    }
    if (m && told === "wait" && W.t < 80)
      return t("{name} has nothing to do. Tap the face for another job.", { name: t(m.folk.name) });
  }
  if (R.sum(h.load) >= R.CAP && h.load.stone && !wait && W.t > 20) return "";
  return "";
};

/* ---------- drawing ---------- */
const above = (g: CanvasRenderingContext2D) => {
  const { U } = A;
  bits.draw(g, 0);
  for (const f of flies) {
    const u = f.t / 0.26;
    A.good(
      g,
      f.good,
      mix(f.x, f.to[0], u) * U,
      (mix(f.y, f.to[1], u) - 0.4 - Math.sin(u * Math.PI) * 0.8) * U,
      0.95,
      u * 2.6,
    );
  }
  for (const f of floats) {
    g.globalAlpha = clamp((1.7 - f.t) * 3, 0, 1);
    const k = Math.min(1, f.t * 7),
      wide = 0.27 * f.w.length * (f.s / 19),
      half = V.w / 2 / V.k;
    words(
      g,
      f.w,
      clamp(f.x, V.x - half + wide / 1.4, V.x + half - wide / 1.4) * U,
      (f.y - f.t * 0.7) * U,
      f.s * (0.6 + 0.4 * k),
      f.c,
      5,
    );
    g.globalAlpha = 1;
  }
};
/** Something that matters and can't be seen: a small bubble at the edge. */
const edge = (x: number, y: number, c: string, f: () => void) => {
  const X = (x - V.x) * V.k,
    Y = (y - V.y) * V.k,
    w = V.w / 2 - 26,
    top = V.h / 2 - 92,
    down = V.h / 2 - low - 34;
  if (Math.abs(X) < w + 12 && Y > -top - 6 && Y < down + 12) return;
  const k = Math.min(w / Math.abs(X || 1), Y < 0 ? top / -Y : down / (Y || 1)),
    px = V.w / 2 + X * k,
    py = V.h / 2 + Y * k;
  g.save();
  g.translate(px, py);
  g.save();
  g.rotate(Math.atan2(Y, X));
  g.beginPath();
  g.moveTo(27, 0);
  g.lineTo(13, -9);
  g.lineTo(13, 9);
  g.closePath();
  done(g, c, 2);
  g.restore();
  oval(g, 0, 0, 17);
  done(g, c, 2.4);
  f();
  g.restore();
};
/** 0 to 1: how near the storm is. */
const storm = () =>
  mode === "ad"
    ? clamp((adT - 7.2) / 2, 0, 1)
    : W.over === "storm"
      ? 1
      : mode === "end"
        ? 0.12
        : clamp((W.t - W.c.time + 32) / 32, 0, 1) * 0.72;
let blow = 0;
const paint = (dt: number) => {
  draw(g, W, V, M, time, above);
  g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  if (mode === "play" || mode === "ask") {
    for (const p of W.places) {
      if (p.done || !R.known(W, p)) continue;
      if (p.site.what === "gate") {
        const lack = R.lacks(p, "stone") > 0;
        if (!stoodOn(W, p) || lack)
          edge(...R.mid(W, p.spot), W.first === p.site.id ? C.gold : C.cream, () => {
            oval(g, 0, 0, 11);
            done(g, A.GATE[which(W, p.site.id)], 2);
            A.sign(g, 0, 0, 6.5, which(W, p.site.id), "#fff", 0);
          });
        continue;
      }
      const [x, y] = R.mid(W, p.cells[0]);
      edge(x, y, W.first === p.site.id ? C.gold : C.cream, () =>
        p.site.folk
          ? A.boulder(g, 0, 4, 3)
          : A.good(g, R.lacks(p, "plank") > 0 || !p.site.stone ? "plank" : "stone", 0, 0, 0.8),
      );
    }
    if (R.has(W, "tower"))
      for (const m of W.men)
        if (m.state === "sand")
          edge((m.c % W.w) + 0.5, Math.floor(m.c / W.w) + 0.5, "#8fe0ff", () => {
            g.scale(0.85, 0.85);
            if (m.folk.good === "sniff") A.dog(g, -3, 9, { face: 1, walk: 0, dig: false, time }, 0.7);
            else A.head(g, A.LOOK[m.folk.name], { time });
          });
  }
  /* the storm */
  blow = mix(blow, storm(), 1 - Math.exp(-dt * 3));
  if (blow > 0.01) {
    g.fillStyle = `rgba(222,140,60,${blow * 0.62})`;
    g.fillRect(0, 0, V.w, V.h);
    g.lineCap = "round";
    const n = still ? 0 : Math.floor(blow * 70);
    for (let i = 0; i < n; i++) {
      const v = 500 + (i % 7) * 130,
        l = 30 + (i % 5) * 26,
        x = ((i * 137.5 + time * v) % (V.w + 200)) - 100,
        y = ((i * 71.3 + time * (30 + (i % 4) * 20)) % (V.h + 60)) - 30;
      line(
        g,
        [x, y, x + l, y + l * 0.12],
        i % 3 ? `rgba(255,229,168,${0.3 + blow * 0.4})` : `rgba(160,90,40,${0.2 + blow * 0.3})`,
        2 + (i % 3),
      );
    }
  }
  if (stick && stick.far > 8 && mode === "play") {
    g.globalAlpha = 0.5;
    oval(g, stick.x, stick.y, REACH + 6);
    g.strokeStyle = "#fff";
    g.lineWidth = 4;
    g.stroke();
    oval(g, stick.x + stick.dx, stick.y + stick.dy, 20);
    g.fillStyle = "#fff";
    g.fill();
    g.globalAlpha = 1;
  }
};
const hud = () => {
  const put = (id: string, v: string) => {
      const e = $(id);
      if (e.textContent !== v) e.textContent = v;
    },
    left = Math.max(0, W.c.time - W.t),
    n = R.missing(W);
  put("clock", figures(mmss(Math.ceil(left))));
  put("miss", figures(n));
  $("time").classList.toggle("late", left < 32);
  $("time").style.setProperty("--p", `${(100 * (1 - left / W.c.time)).toFixed(1)}%`);
  show("drop", mode === "play" && R.sum(W.you.load) > 0);
  $("drop").style.bottom = `calc(${low + 6}px + var(--sab))`;
  $("ask").style.bottom = `calc(${Math.max(low, 68) + 10}px + var(--sab))`;
  $("say").style.bottom = `calc(${low + 14}px + var(--sab))`;
};

/* ---------- loop ---------- */
const moves = (dt: number, was: [number, number][]) => {
  const all: [string, number, number][] = [
    ["you", W.you.x, W.you.y],
    ...W.men.map((m): [string, number, number] => [m.id, m.x, m.y]),
  ];
  all.forEach(([id, x, y], i) => {
    const dx = (x - was[i][0]) / (dt || 1),
      dy = (y - was[i][1]) / (dt || 1),
      v = Math.hypot(dx, dy);
    if (v < 0.4 || v > 30) {
      M.walk[id] = 0;
      return;
    }
    M.walk[id] = (M.walk[id] || 0.01) + v * dt * 3.9;
    const f = (M.face[id] ??= { f: 1, back: false });
    if (Math.abs(dx) > 0.5) f.f = dx > 0 ? 1 : -1;
    f.back = dy < -0.6 && -dy > Math.abs(dx) * 0.9;
    if (!i) {
      M.sway = mix(M.sway, clamp(-dx * 0.42, -2, 2), 1 - Math.exp(-dt * 8));
      since += v * dt;
      if (since > 0.62) {
        since = 0;
        M.prints.push({ x: x + (M.prints.length % 2 ? 0.12 : -0.12), y: y + 0.14, t: 0 });
      }
    }
  });
  /* whoever works looks at the work */
  if (W.you.act && W.you.at >= 0)
    (M.face.you ??= { f: 1, back: false }).f = R.mid(W, W.you.at)[0] >= W.you.x - 0.1 ? 1 : -1;
  for (const m of W.men)
    if (m.goal && !m.path.length)
      (M.face[m.id] ??= { f: 1, back: false }).f = R.mid(W, m.goal.c)[0] >= m.x - 0.1 ? 1 : -1;
};
const tick = (dt: number) => {
  if (mode !== "pause" && mode !== "ask") time += dt;
  if (mode === "play" && queue.length) {
    /* first one sees who it is */
    if ((heyT -= dt) <= 0) {
      ask(queue.shift()!, true);
      heyT = 0.7;
    }
  } else heyT = 0.7;
  if (mode === "play" || mode === "ad") {
    if (mode === "ad" || Math.hypot(...wish())) going = true;
    acc = going && !queue.length ? Math.min(acc + dt, 0.25) : 0;
    const was: [number, number][] = [[W.you.x, W.you.y], ...W.men.map((m): [number, number] => [m.x, m.y])],
      t = W.t;
    while (acc >= R.DT) {
      acc -= R.DT;
      R.step(W, ...(mode === "ad" ? adWalk() : wish()));
      for (const e of W.events.splice(0)) happened(e);
      if ((mode !== "play" && mode !== "ad") || queue.length) break;
    }
    if (W.t > t) moves(W.t - t, was);
    else if (!Math.hypot(...wish())) M.walk.you = 0;
  }
  if (mode === "ad") adTick(dt);
  if (mode !== "pause" && mode !== "menu") {
    ease(W, M, mode === "ask" ? 0 : dt);
    for (const f of flies) f.t += dt;
    flies = flies.filter((f) => f.t < 0.26);
    if (mode !== "ask") {
      for (const f of floats) f.t += dt;
      floats = floats.filter((f) => f.t < 1.7);
    }
  }
  if (mode === "play" || mode === "ask") {
    if (hands().length) crew();
    hud();
    lookAt(W.you.x + W.you.vx * 0.9, W.you.y - 0.3 + W.you.vy * 0.9, 1 - Math.exp(-dt * 5));
    /* a voice from below */
    if (mode === "play" && Math.floor(time / 2.4) !== Math.floor((time - dt) / 2.4))
      if (
        W.men.some(
          (m) =>
            m.state === "sand" && Math.hypot((m.c % W.w) + 0.5 - W.you.x, Math.floor(m.c / W.w) + 0.5 - W.you.y) < 4.4,
        )
      )
        play("hey");
  }
  if (mode === "ad") lookAt(AX, AY + 0.6, 1);
  if (mode === "end") {
    const was = endT;
    endT += dt;
    const e = $("end"),
      side = V.h < 540 && V.w > 640,
      cw = e.hidden || !side ? 0 : e.offsetWidth + 14,
      ch = e.hidden || side ? 0 : e.offsetHeight + 14,
      far = Math.max(12, Math.min(near(), (V.w - cw) / (W.w + 0.4), (V.h - ch) / (W.h + 0.6))),
      soft = endT < 1.2 ? 0 : 1 - Math.exp(-dt * 3.4);
    V.k = mix(V.k, far, soft);
    V.x = mix(V.x, W.w / 2 + cw / 2 / V.k, soft);
    V.y = mix(V.y, W.h / 2 + ch / 2 / V.k - 0.3, soft);
    if (W.over === "won")
      for (const m of ["you", ...W.men.filter((m) => m.state === "up").map((m) => m.id)]) M.glad[m] = 1;
    if (was < 2.4 && endT >= 2.4) endCard();
    if (W.over === "won" && Math.random() < dt * 2.4 && !still)
      bits.burst(
        (2 + Math.random() * (W.w - 4)) * A.U,
        (1 + Math.random() * W.h * 0.7) * A.U,
        24,
        [
          ["#ffc928", "#fff"],
          ["#ff8fa8", "#fff"],
          ["#8fe0ff", "#fff"],
        ][Math.floor(Math.random() * 3)],
        230,
        130,
        6,
        1.1,
        1,
      );
  }
  air.on = mode !== "pause" && !document.hidden;
  air.storm = blow;
  if (mode !== "end" && mode !== "ad") say(word());
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") {
    if (mode !== "pause" && mode !== "ask") bits.draw(sink, dt);
    paint(dt);
  }
};
/* the particles move here, and are drawn between the things and the storm */
const sink = document.createElement("canvas").getContext("2d")!;
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "ask") answer();
    else if (mode === "pause" && W.c.id !== "ad") resume();
    else if (mode === "play" && !W.over) pause();
    else menu();
    return true;
  },
  sand: {
    get world() {
      return W;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get asked() {
      return asked;
    },
    get plate() {
      return plate;
    },
    view: V,
    start,
    menu,
    tick,
    maps,
    rules: R,
    /** For the pictures: another finger. */
    walk: (x: number, y: number) => {
      stick =
        Math.hypot(x, y) > 0.05
          ? { id: -1, x: V.w / 2, y: V.h * 0.75, dx: x * REACH, dy: y * REACH, t: time, far: 50 }
          : null;
    },
  },
});
save = saved("sand", save);
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.best || typeof save.best !== "object") save.best = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, stars: 0, row: 0 };
fonts().then(() => {
  size();
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
