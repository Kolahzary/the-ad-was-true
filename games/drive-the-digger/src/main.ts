import { dayNow, wonDay } from "../../../shared/day";
import {
  $,
  clamp,
  fingers,
  fonts,
  frames,
  keep,
  leaving,
  makeBits,
  saved,
  settle,
  show,
  still,
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import {
  FINDS,
  findArt,
  newGround,
  scene,
  toScreen,
  touchCell,
  type FindKind,
  type Ground,
  type View,
} from "./draw.ts";
import { dig, type Plan } from "./ground.ts";
import { PLANS } from "./mines.ts";
import * as R from "./rules.ts";
import { play, wake } from "./sound.ts";
import { stuck } from "./stuck.ts";
import { findOf, todayOf } from "./today.ts";
import { CHAPTERS, THE_BANG, THE_END, THE_VERY_END, TOLD } from "./words.ts";

type Mode = "menu" | "ad" | "turn" | "play" | "pause" | "over";
interface Save {
  /** 1: the door is found, 2: in good time as well. */
  done: Record<string, number>;
  /** The finds that are at home. */
  finds: Record<string, number>;
  /** The best time in seconds. */
  best: Record<string, number>;
  seen: boolean;
  today: { day: number; row: number };
}
let save: Save = { done: {}, finds: {}, best: {}, seen: false, today: { day: 0, row: 0 } },
  plan: Plan = PLANS[0],
  m: R.Mine = dig(plan),
  s: R.State = R.begin(m),
  ground: Ground,
  mode: Mode = "menu",
  time = 0,
  owed = 0,
  busy = 0,
  door = 0,
  turning = 0,
  shake = 0,
  ended = 0,
  /* how long grey stone has been in the way, and where */
  caught = 0,
  cx = 0,
  cy = 0,
  full = false,
  low = false,
  /** Something was bought or brought home: does the rest of the mine still pay for the way to the door? It is said once. */
  count = false,
  told = false,
  sayT = 0,
  stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null,
  adT = 0,
  adStep = -1,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  floats: { x: number; y: number; t: number; text: string; c: string }[] = [];
const g = ($("cv") as HTMLCanvasElement).getContext("2d")!,
  cv = g.canvas,
  drawing = fingers(cv),
  v: View = { px: 10, dpr: 1, w: 1, h: 1, x: 0, y: 0 },
  bits = makeBits(),
  keys = new Set<string>(),
  store = () => keep("digger", JSON.stringify(save)),
  isToday = () => plan.id === "today",
  findHere = (): FindKind => (isToday() ? FINDS[findOf(day)] : TOLD[plan.id].find),
  clock = (n: number) => figures(`${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`),
  NAME: Record<R.Part, string> = { blade: "Blade", bed: "Bed", motor: "Motor" },
  DUST: Record<number, string[]> = {
    [R.SOIL]: ["#c48246", "#8c5630"],
    [R.CLAY]: ["#a8577e", "#7c3f60"],
    [R.ROCK]: ["#8aa0c4", "#566a90"],
    [R.COPPER]: ["#ff9a5c", "#c48246"],
    [R.GOLD]: ["#ffd94d", "#fff3b0"],
    [R.GEM]: ["#5fe0cf", "#dffcf6"],
    [R.GRAVEL]: ["#d9c7a0", "#b09c74"],
    [R.FIND]: ["#fff", "#ffd94d"],
  };

/* ---------- the screen ---------- */
const size = () => {
  const w = innerWidth,
    h = innerHeight,
    flat = h < 540 && w > h;
  v.dpr = between.dots();
  v.w = w;
  v.h = h;
  cv.width = Math.round(w * v.dpr);
  cv.height = Math.round(h * v.dpr);
  const u = Math.max(7, Math.min(w / R.W, flat ? h / 32 : h / 46));
  v.px = Math.max(1, Math.floor(u * v.dpr));
  v.x = (w - (R.W * v.px) / v.dpr) / 2;
  document.body.classList.toggle("flat", flat);
  document.documentElement.style.setProperty("--yard", `${Math.round((R.YARD * v.px) / v.dpr) + 68}px`);
  ground = newGround(m, v.px);
  look(1);
};
/** Barrels go off one after the other: how deep the last one was, and how long there is still something to see. */
const boom = { y: 0, t: 0 };
/** The camera follows, and looks a little ahead. */
const look = (k: number) => {
  const u = v.px / v.dpr,
    seen = v.h / u,
    over = (mode === "ad" ? 118 : 58) / u,
    want = s.y - over - (seen - over) * 0.42 + Math.sin(s.a) * Math.min(5, seen * 0.1) * Math.min(1, s.v / 6),
    /* with a row of bangs it goes along, as far as the digger stays in the picture, with some room to see where it drives */
    aim = boom.t > 0 ? clamp(boom.y - seen * 0.6, s.y - seen * 0.84, s.y - over - seen * 0.16) : want,
    to = Math.max(-over, Math.min(m.h - seen + 1, aim));
  v.y += (to - v.y) * k;
};
const only = (...on: string[]) => {
  for (const id of ["hud", "shop", "ad", "card", "menu", "say", "deep"]) show(id, on.includes(id));
  $("card").classList.remove("low");
  cv.style.visibility = on.includes("menu") ? "hidden" : "";
};
const say = (t: string, long = 4) => {
  if (mode !== "play") return;
  $("say").textContent = t;
  show("say", true);
  sayT = long;
};
const text = (id: string, t: string) => {
  const e = $(id);
  if (e.textContent !== t) e.textContent = t;
};
const hud = () => {
  const has = R.loaded(s),
    room = R.BED[s.have.bed];
  $("lamp").style.setProperty("--n", `${(s.lamp / m.lamp) * 100}%`);
  $("lamp").classList.toggle("low", s.mode === "down" && s.lamp < m.lamp * 0.35);
  $("load").style.setProperty("--n", `${(has / room) * 100}%`);
  $("load").classList.toggle("full", has >= room);
  text("coins", figures(s.money));
  text("clock", clock(s.time));
  $("clock").classList.toggle("late", s.time > m.par);
  const home = s.mode === "home" && mode === "play";
  if ($("shop").hidden === home) {
    show("shop", home);
    $("say").classList.toggle("yard", home);
  }
  if (home)
    for (const p of R.PARTS) {
      const b = $(`b-${p}`) as HTMLButtonElement,
        c = R.priceOf(m, s, p);
      b.disabled = s.money < c;
      text(`p-${p}`, c === Infinity ? t("The best") : figures(c));
      $(`l-${p}`).dataset.n = String(s.have[p]);
    }
  $("me").style.top = `${(s.y / m.h) * 100}%`;
  show("it", s.find === 0);
  for (const e of $("deep").querySelectorAll("b")) e.hidden = s.cells[Number(e.dataset.i)] !== R.LIGHT;
};

/* ---------- a mine ---------- */
/** The mark on the depth bar stands where the find lies now: when the lamp goes out it is somewhere else. */
const mark = () => ($("it").style.top = `${(Math.floor(s.cells.indexOf(R.FIND) / R.W) / m.h) * 100}%`);
const open = (p: Plan) => {
  plan = p;
  m = dig(p);
  s = R.begin(m);
  ground = newGround(m, v.px);
  bits.clear();
  floats = [];
  owed = busy = door = shake = ended = caught = 0;
  full = low = count = told = false;
  lost = 0;
  tooNear = false;
  stick = null;
  mark();
  for (const e of $("deep").querySelectorAll("b")) e.remove();
  m.cells.forEach((k, j) => {
    if (k !== R.LIGHT) return;
    const e = document.createElement("b");
    e.dataset.i = String(j);
    e.style.top = `${(Math.floor(j / R.W) / m.h) * 100}%`;
    $("deep").prepend(e);
  });
  look(1);
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  open(id === "today" ? todayOf(day) : PLANS.find((p) => p.id === id)!);
  mode = "play";
  only("hud", "deep");
  $("card").innerHTML = "";
  text("name", isToday() ? t("Mine of the day") : t(plan.name));
  size();
  $("say").classList.add("yard");
  hud();
  say(isToday() ? t("A new shaft, only for today. The door is at the bottom.") : t(TOLD[id].before), 7);
  between.played(isToday() ? t("Mine of the day") : `${figures(PLANS.indexOf(plan) + 1)}, ${t(plan.name)}`, plan.id);
};
const float = (x: number, y: number, t: string, c = "#ffd94d") => floats.push({ x, y, t: 0, text: t, c });
let sold = 0,
  /** What the barrels of a row have taken along, and whether the digger was one of them. */
  lost = 0,
  tooNear = false;
const happened = (l: R.Event[]) => {
  const u = v.px / v.dpr;
  for (const e of l)
    switch (e.kind) {
      case "break": {
        touchCell(ground, e.x, e.y);
        const rich = e.what === R.COPPER || e.what === R.GOLD || e.what === R.GEM;
        if (rich || Math.random() < 0.3)
          bits.burst(
            (e.x + 0.5) * u,
            (e.y + 0.5) * u,
            rich ? 4 : 2,
            DUST[e.what] ?? DUST[R.SOIL],
            70,
            260,
            u * 0.24,
            0.45,
            e.what === R.GEM ? 1 : 0,
          );
        if (e.what === R.GEM) play("gem", 120);
        else if (rich) play("ore", 70);
        else play("crumble", 65);
        break;
      }
      case "slide":
        touchCell(ground, e.x, e.y);
        touchCell(ground, e.x, e.y + 1);
        play("slide", 140);
        break;
      case "fill":
        touchCell(ground, e.x, e.y);
        bits.burst((e.x + 0.5) * u, (e.y + 0.5) * u, 2, ["#bfe8ff", "#6fc3ea"], 60, 300, u * 0.2, 0.4);
        play("splash", 110);
        break;
      case "sell":
        busy = 0.25;
        sold += R.KIND[e.what].worth;
        if (Math.random() < 0.4)
          bits.burst(R.HOME[0] * u, (R.HOME[1] - 3) * u, 1, DUST[e.what] ?? ["#c48246"], 90, 300, u * 0.3, 0.5);
        play("sell", 55);
        break;
      case "hard":
        if (e.what === R.WATER) {
          if (mode === "play" && sayT < 1) say(t("Nothing on the bed that makes a way. Dig some soil first."), 2.5);
          break;
        }
        if (e.what === R.STONE) {
          /* one slides along it all the time: only who really stands still is told */
          if (Math.hypot(s.x - cx, s.y - cy) > 0.7) {
            [cx, cy] = [s.x, s.y];
            caught = 0;
          }
          caught += 1 / 60;
          if (caught < 0.8 || mode !== "play") break;
        }
        shake = 0.12;
        play("hard", 170);
        if (mode === "play" && !still)
          bits.burst(
            (s.x + Math.cos(s.a) * 3) * u,
            (s.y + Math.sin(s.a) * 3) * u,
            1,
            ["#ffe27a", "#fff"],
            120,
            200,
            u * 0.16,
            0.25,
          );
        if (mode === "play" && sayT < 1)
          say(
            t(
              e.what === R.CLAY
                ? "Purple clay: the second motor breaks it."
                : e.what === R.ROCK
                  ? plan.barrels
                    ? "Blue rock: it takes the third motor, or powder."
                    : "Blue rock: it takes the third motor."
                  : plan.barrels
                    ? "Grey stone: only powder breaks it."
                    : "Grey stone: nothing breaks it. Go around it.",
            ),
            2.5,
          );
        break;
      case "light":
        low = false;
        play("light", 200);
        bits.burst(s.x * u, s.y * u, 20, ["#fff3b0", "#ffd94d", "#fff"], 150, 120, u * 0.3, 0.8, 1);
        if (mode !== "play") break;
        if (e.had > 0.7) say(t("The lamp was still nearly full. That lantern would have been worth more later."), 4);
        else float(s.x, s.y - 3, t("Full lamp!"), "#fff3b0");
        break;
      case "find": {
        const home = s.find === 2;
        play("find", 300);
        bits.burst(s.x * u, s.y * u, 26, ["#fff", "#ffd94d", "#ff9ecb"], 170, 160, u * 0.35, 0.9, 1);
        if (mode !== "play") break;
        if (!home) say(t("You have found something! Now bring it home."));
        else if (isToday()) say(t("A fine find. It goes on the shelf of the day."));
        else {
          say(t(TOLD[plan.id].found), 6);
          save.finds[plan.id] = 1;
          store();
        }
        break;
      }
      case "fuse":
        play("fuse", 300);
        say(t("It burns! Away from it, out of the circle!"), 2.6);
        break;
      case "bang": {
        for (let b = -8; b <= 8; b++)
          for (let a = -8; a <= 8; a++) if (a * a + b * b < 60) touchCell(ground, e.x + a, e.y + b);
        play("bang", 90);
        if (e.caught) boom.t = 0;
        else if (s.fuses.length || boom.t > 0)
          Object.assign(boom, { y: Math.floor((s.fuses.at(-1)?.i ?? e.y * R.W) / R.W), t: 1 });
        shake = 0.5;
        const [x, y] = [(e.x + 0.5) * u, (e.y + 0.5) * u];
        bits.burst(x, y, 26, ["#ffe27a", "#ff8a2b", "#fff", "#ff5a3c"], 330, 120, u * 0.6, 0.6);
        bits.burst(x, y, 22, ["#4a4462", "#6a6188", "#8c5630"], 260, 500, u * 0.5, 0.9);
        lost += e.lost;
        if (e.caught) {
          play("dark", 500);
          stick = null;
          tooNear = true;
          say(
            t(
              e.find
                ? "You were too near! The winch pulls you up. The find stays down here."
                : "You were too near! The winch pulls you up, but the load is gone.",
            ),
            5,
          );
          mark();
        } else if (!s.fuses.length && !tooNear) {
          /* the last one of a row */
          if (lost >= 60) say(t("Bang! Gold and gems for {n} coins went up with it.", { n: lost }), 4.5);
          else say(t("Bang! Now there is a way."), 2.5);
        }
        if (!s.fuses.length) {
          lost = 0;
          tooNear = false;
        }
        break;
      }
      case "dark":
        play("dark", 500);
        stick = null;
        say(
          t(
            e.find
              ? "The lamp is out! The winch pulls you up. The find stays here, where the light went out."
              : "The lamp is out! The winch pulls you up, but the load is gone.",
          ),
          e.find ? 6 : 4.5,
        );
        mark();
        break;
      case "home":
        full = low = false;
        count = true;
        break;
      case "done":
        play("won", 900);
        ended = 1.7;
        break;
    }
  hinting();
  if (count && mode === "play" && s.mode === "home" && !R.loaded(s) && !busy) {
    count = false;
    if (!told && stuck(m, s)) noWay();
  }
};
const hinting = () => {
  if (mode !== "play" || s.mode !== "down") return;
  if (!full && R.loaded(s) >= R.BED[s.have.bed]) {
    full = true;
    play("full");
    if (s.trips < 4) say(t("The bed is full. The crusher at the top pays for it."));
    else float(s.x, s.y - 3, t("Full"), "#fff");
  }
  if (!low && s.lamp < m.lamp * 0.35) {
    low = true;
    play("low");
    if (s.trips < 5) say(t("The lamp gets weak. Go up in time!"), 3);
  }
};
const won = () => {
  mode = "over";
  const quick = s.time <= m.par,
    found = s.find === 2,
    took = Math.ceil(s.time);
  let more = "";
  if (isToday()) {
    wonDay(save.today, day);
    more = `<p>${save.today.row > 1 ? t("<b>{n} days in a row.</b> A new mine is waiting tomorrow.", { n: save.today.row }) : t("A new mine is waiting tomorrow.")}</p>`;
  } else {
    /* where a story ends: after so many mines, and what is said then */
    const ends: [number, string][] = [
        [12, `<b>${t(THE_END)}</b> ${t("And behind the big door it goes on.")}`],
        [24, `<b>${t(THE_VERY_END)}</b> ${t("And under it somebody has left powder.")}`],
        [PLANS.length, `<b>${t(THE_BANG)}</b>`],
      ],
      done = (n: number) => PLANS.slice(0, n).every((p) => save.done[p.id]),
      was = ends.map(([n]) => done(n));
    save.done[plan.id] = Math.max(save.done[plan.id] || 0, quick ? 2 : 1);
    markWon(save, plan.id);
    save.best[plan.id] = Math.min(save.best[plan.id] || took, took);
    more = `<p>${t(TOLD[plan.id].behind)}</p>${ends
      .filter(([n], i) => !was[i] && done(n))
      .slice(-1)
      .map(([, words]) => `<p>${words}</p>`)
      .join("")}`;
  }
  store();
  const i = PLANS.indexOf(plan),
    to = isToday() ? null : (PLANS.slice(i + 1).find((p) => !save.done[p.id]) ?? PLANS[i + 1] ?? null),
    home = found || (!isToday() && save.finds[plan.id]);
  only("hud", "card");
  card(
    `<h2>${t("The door!")}</h2>${more}<ul class="got"><li class="yes">${t("The door")}</li><li${quick ? ' class="yes"' : ""}>${t("{time}, star up to {best}", { time: clock(took), best: clock(m.par) })}</li><li${home ? ' class="yes"' : ""}>${t(home ? "The find is at home" : s.find === 1 ? "The find has to go up to the crusher first" : "A find is still down there")}</li></ul><button class="go" id="nx">${t(to ? "Next mine" : "The mines")}</button><div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="mn">${t("The mines")}</button>` : ""}</div>`,
  );
  $("nx").onclick = () => (to ? start(to.id) : menu());
  $("ag").onclick = () => start(plan.id);
  if (to) $("mn").onclick = menu;
  settle($("card"));
};
/** Leaving before the card is up must not lose the win. */
leaving(() => {
  if (mode !== "play" || !ended) return;
  ended = 0;
  won();
});
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const pause = () => {
  if (mode !== "play" || ended) return;
  mode = "pause";
  stick = null;
  card(
    `<h2>${t("Pause")}</h2><ul><li>${t("Hold and drag anywhere, and the digger drives that way.")}</li><li>${t("At the top, time stands still. The crusher pays, and you can buy.")}</li><li>${t("The second motor breaks purple clay, the third one blue rock.")}</li><li>${t("When the lamp goes out, only the load is lost.")}</li>${plan.barrels ? `<li>${t("A powder barrel burns for three seconds. Then everything in the circle is gone, also grey stone and gold. Don't stand in it.")}</li>` : ""}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="mn">${t("The mines")}</button><button data-all>${t("All games")}</button></div>`,
  );
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(plan.id);
  $("mn").onclick = menu;
};
/** What is left doesn't pay for the motor any more. Whoever wants to can stay, for the find. */
const noWay = () => {
  told = true;
  mode = "pause";
  stick = null;
  /* a tip from before would lie on the card */
  sayT = 0;
  show("say", false);
  card(
    `<h2>${t("Not enough left")}</h2><p>${t("The way to the door needs a stronger motor, and what is left in this mine doesn't pay for it any more. Next time, buy the motor a little earlier.")}</p><button class="go" id="ag">${t("Start again")}</button><div class="two"><button id="on">${t("Stay here")}</button><button id="mn">${t("The mines")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(plan.id);
  $("mn").onclick = menu;
  settle($("card"));
};
const resume = () => {
  mode = "play";
  show("card", false);
  $("card").innerHTML = "";
};
const buy = (p: R.Part) => {
  wake();
  if (mode !== "play") return;
  if (!R.buy(m, s, p)) return play("no", 150);
  play("buy");
  count = true;
  const u = v.px / v.dpr;
  bits.burst(s.x * u, s.y * u, 18, ["#ffd94d", "#fff", "#7fc48a"], 150, 200, u * 0.3, 0.7, 1);
  float(s.x, s.y - 3, t("{name}!", { name: t(NAME[p]) }), "#fff");
  if (p === "motor" && s.have.motor < 3)
    say(t(s.have.motor === 1 ? "This motor breaks purple clay." : "This motor breaks blue rock."), 3);
  hud();
};

/* ---------- the mines ---------- */
/** Two mines ahead of the finished ones are open. */
const isOpen = (i: number) => i <= PLANS.filter((p) => save.done[p.id]).length + 1;
const pics = new Map<FindKind, string>();
const picOf = (k: FindKind) => {
  let p = pics.get(k);
  if (!p) {
    const c = document.createElement("canvas");
    c.width = c.height = 112;
    const q = c.getContext("2d")!;
    q.translate(56, 56);
    q.scale(2.2, 2.2);
    findArt(q, k);
    pics.set(k, (p = c.toDataURL()));
  }
  return p;
};
const menu = () => {
  mode = "menu";
  stick = null;
  ended = 0;
  only("menu");
  $("card").innerHTML = "";
  const n = PLANS.reduce((a, p) => a + (save.done[p.id] || 0) + (save.finds[p.id] ? 1 : 0), 0),
    to =
      PLANS.find((p, i) => !save.done[p.id] && isOpen(i)) ??
      PLANS.find((p) => save.done[p.id] !== 2 || !save.finds[p.id]) ??
      PLANS[0],
    q = dayNow();
  $("total").innerHTML = t("<b>{n}</b> of {all} stars", { n, all: PLANS.length * 3 });
  tellMore(save, (n) => t("{n} new mines are waiting!", { n }));
  $("go").textContent = Object.keys(save.done).length ? t("Play mine {n}", { n: PLANS.indexOf(to) + 1 }) : t("Play");
  $("go").onclick = () => start(to.id);
  $("day").textContent =
    save.today.day === q
      ? save.today.row > 1
        ? t("The door is found. {n} days in a row", { n: save.today.row })
        : t("The door is found. A new one tomorrow")
      : save.today.day === q - 1 && save.today.row
        ? save.today.row > 1
          ? t("{n} days in a row. Go on?", { n: save.today.row })
          : t("{n} day in a row. Go on?", { n: 1 })
        : t("The same shaft for everybody");
  $("mines").innerHTML = CHAPTERS.map((c) => {
    const ok = isOpen(PLANS.findIndex((p) => p.id === c.ids[0]));
    return `<section${ok ? "" : ' class="shut"'}><h2>${t(c.title)}</h2><p>${t(c.blurb)}</p><div class="row">${c.ids
      .map((id) => {
        const i = PLANS.findIndex((p) => p.id === id),
          d = save.done[id] || 0,
          f = !!save.finds[id],
          of = { n: i + 1, name: t(PLANS[i].name), got: d + (f ? 1 : 0) },
          called = f
            ? t("Mine {n}, {name}, {got} of 3 stars, found: {find}", { ...of, find: t(TOLD[id].find) })
            : t("Mine {n}, {name}, {got} of 3 stars", of);
        return `<button data-id="${id}"${isOpen(i) ? "" : " disabled"}${id === to.id ? ' class="next"' : ""} aria-label="${called}"><em>${figures(i + 1)}</em>${f ? `<img src="${picOf(TOLD[id].find)}" alt="">` : "<u>?</u>"}<i>${[d > 0, d > 1, f].map((x) => `<s${x ? ' class="on"' : ""}></s>`).join("")}</i></button>`;
      })
      .join("")}</div></section>`;
  }).join("");
  tellUpdated(save, $("mines"));
};

/* ---------- the fake ad ---------- */
const CAPS = ["Only 1% reach the door!", "Why doesn't he buy a motor?", "Noooo! Not the lamp!"];
const startAd = () => {
  open(PLANS[1]);
  mode = "ad";
  /* a shaft down to the purple clay, and a driver who has never heard of a motor */
  for (let y = 12; y < 36; y++) for (let x = 13; x < 24; x++) m.cells[y * R.W + x] = s.cells[y * R.W + x] = R.AIR;
  s.x = R.W / 2;
  s.y = 15;
  s.mode = "down";
  s.lamp = 15;
  s.trips = 9;
  for (let i = 0; i < 40; i++) s.load[R.SOIL]++;
  adT = 0;
  adStep = -1;
  only("ad");
  size();
};
const adStick = (): [number, number] => {
  if (adT < 1) return [0, 0];
  const t = adT % 3.4;
  /* pushes, goes back a bit, pushes again */
  if (t > 2.7) return [Math.sin(adT * 2) * 0.7, -0.8];
  return [Math.sin(adT * 1.7) * 0.55, 1];
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "turn";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Hold and drag to drive. Dig, bring it to the crusher, and buy what you need. A motor, for example.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("The mines")}</button></div>`,
  );
  $("st").onclick = () => start(PLANS[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const REACH = 46;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || stick || e.button) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* a finger that is gone already */
  }
});
addEventListener("pointermove", (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x,
    dy = e.clientY - stick.y;
  const d = Math.hypot(dx, dy);
  if (d > REACH * 1.35) {
    /* the middle comes along, so that turning back is always quick */
    stick.x += dx * (1 - (REACH * 1.35) / d);
    stick.y += dy * (1 - (REACH * 1.35) / d);
    dx = e.clientX - stick.x;
    dy = e.clientY - stick.y;
  }
  stick.dx = dx;
  stick.dy = dy;
});
const up = (e: PointerEvent) => {
  if (stick?.id === e.pointerId) stick = null;
};
addEventListener("pointerup", up);
addEventListener("pointercancel", up);
const steer = (): [number, number] => {
  if (stick) {
    const d = Math.hypot(stick.dx, stick.dy);
    if (d < 7) return [0, 0];
    const k = Math.min(1, 0.35 + d / REACH) / d;
    return [stick.dx * k, stick.dy * k];
  }
  const on = (...l: string[]) => (l.some((k) => keys.has(k)) ? 1 : 0),
    x = on("ArrowRight", "d") - on("ArrowLeft", "a"),
    y = on("ArrowDown", "s") - on("ArrowUp", "w"),
    d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === "Escape" || k === "p") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else return;
  } else if (mode !== "play") return;
  else if ("123".includes(k)) buy(R.PARTS[+k - 1]);
  else if (k.startsWith("Arrow") || (k.length === 1 && "wasd".includes(k))) {
    wake();
    keys.add(k);
  } else return;
  e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener("blur", () => {
  keys.clear();
  stick = null;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "play" && s.mode === "down") pause();
});
for (const p of R.PARTS) $(`b-${p}`).onclick = () => buy(p);
$("home").onclick = pause;
$("mines").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.id) start(b.dataset.id);
};
$("today").onclick = () => start("today");
$("watch").onclick = startAd;
$("skip").onclick = yourTurn;
addEventListener("resize", size);

/* ---------- a picture ---------- */
const stickArt = (x: number, y: number, dx: number, dy: number) => {
  const d = Math.hypot(dx, dy),
    k = d > REACH ? REACH / d : 1;
  g.beginPath();
  g.arc(x, y, REACH, 0, 7);
  g.fillStyle = "rgba(255,243,214,.16)";
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(255,243,214,.6)";
  g.stroke();
  g.beginPath();
  g.arc(x + dx * k, y + dy * k, 21, 0, 7);
  g.fillStyle = "rgba(255,243,214,.85)";
  g.fill();
  g.strokeStyle = "#1f1630";
  g.stroke();
};
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  busy = Math.max(0, busy - dt);
  shake = Math.max(0, shake - dt);
  if (sayT > 0 && mode !== "pause") {
    sayT -= dt;
    if (sayT <= 0) show("say", false);
  }
  const runs = mode === "play" || mode === "ad";
  let dir: [number, number] = [0, 0];
  if (runs) {
    if (mode === "ad") {
      adT += dt;
      dir = adStick();
      const n = s.mode === "dark" || s.mode === "home" ? 2 : adT < 3.4 ? 0 : 1;
      if (n !== adStep) $("cap").textContent = t(CAPS[(adStep = n)]);
    } else dir = steer();
    owed = Math.min(0.1, owed + dt);
    const l: R.Event[] = [];
    while (owed >= 1 / 60) {
      owed -= 1 / 60;
      R.step(m, s, dir[0], dir[1], l);
      if (mode === "ad" && s.mode === "home") {
        /* nobody sees how it comes home */
        s.mode = "dark";
        s.wait = 9;
      }
    }
    happened(l);
    turning += s.v * dt;
    if (sold && !busy) {
      float(R.HOME[0], R.HOME[1] - 4, figures(`+${sold}`));
      sold = 0;
    }
    if (mode === "play") hud();
    /* the heart of the hill, for whoever stops to listen */
    if (mode === "play" && plan.id === "h3" && s.mode === "down" && s.v < 0.5) play("tick", 800);
    if (mode === "ad" && adT > 18.5) yourTurn();
    if (ended) {
      ended -= dt;
      door = Math.min(1, door + dt * 1.3);
      if (ended <= 0) {
        ended = 0;
        won();
      }
    }
  }
  boom.t = s.mode === "down" ? boom.t - dt : 0;
  look(still ? 1 : Math.min(1, dt * 5));
  if (!seen) return;
  const y = v.y;
  if (shake && !still) v.y += Math.sin(time * 90) * 0.06;
  scene(g, ground, { m, s, time: still ? 1 : time, turning, busy, find: findHere(), door }, v);
  const u = v.px / v.dpr;
  g.save();
  g.translate(v.x, -v.y * u);
  bits.draw(g, dt);
  g.restore();
  v.y = y;
  for (const f of floats) {
    f.t += dt;
    const [a, b] = toScreen(v, f.x, f.y - f.t * 2.5);
    g.globalAlpha = Math.min(1, (1.3 - f.t) * 2.5);
    g.font = "400 21px 'Luckiest Guy', sans-serif";
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 6;
    g.strokeStyle = "#1f1630";
    g.strokeText(f.text, a, b);
    g.fillStyle = f.c;
    g.fillText(f.text, a, b);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.25);
  if (stick) stickArt(stick.x, stick.y, stick.dx, stick.dy);
  else if (mode === "ad" && s.mode === "down") stickArt(v.w / 2, v.h - 110, dir[0] * REACH, dir[1] * REACH);
  else if (mode === "play" && !s.trips && !still && !keys.size && plan === PLANS[0]) {
    const t = (time % 1.8) / 1.8;
    stickArt(v.w / 2, v.h * 0.56, 0, Math.min(1, t * 1.8) * REACH);
  }
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "turn") menu();
    else return false;
    return true;
  },
  digger: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get plan() {
      return plan;
    },
    get m() {
      return m;
    },
    get s() {
      return s;
    },
    get view() {
      return v;
    },
    plans: PLANS,
    start,
    menu,
    tick,
    todayOf,
  },
});
save = saved("digger", save);
/* a save that somebody else wrote into */
const plain = (x: unknown) => !!x && typeof x === "object" && !Array.isArray(x);
for (const k of ["done", "finds", "best"] as const) if (!plain(save[k])) save[k] = {};
if (!plain(save.today) || typeof save.today.day !== "number") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames((dt) => tick(dt));
});
