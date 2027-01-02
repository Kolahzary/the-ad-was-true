// Screens, two fingers, and the loop that keeps the race going.
import {
  $,
  clamp,
  figures,
  fingers as atWork,
  fonts,
  frames,
  settle,
  show as visible,
  starRow,
  t,
} from "../../../shared/kit.ts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { LOOKS, RINGS } from "./look";
import { EASY, HARD, computer, seeded, type Finger, type Skill } from "./players";
import { DT, newRace, step, type Drag, type Event, type Race } from "./race";
import { load, store } from "./save";
import { downTo, lay, type Slide } from "./slide";
import { slides } from "./slides";
import * as snd from "./sound";
import * as world from "./world";

type Mode = "ad" | "menu" | "ready" | "count" | "race" | "pause" | "end";
const save = load(),
  cv = $("cv") as HTMLCanvasElement,
  drawing = atWork(cv);
let mode: Mode = "menu",
  ad = false,
  at = 0,
  two = save.two,
  slide: Slide,
  g: Race,
  was: world.Show["was"] = [],
  /** Who drags for each rider: null is a finger on the glass. */
  bots: (Finger | null)[] = [null, null],
  rest = 0,
  count = 0,
  told = 0,
  /** Seconds since the race was decided. */
  over = 0,
  won = -1,
  /** Every race the two change sides at the start, because one side has the inside of the first bend. */
  sides = false,
  /** In the ad: how often Kevin has already jumped ahead. */
  jumps = 0;
/** No finger on this one: a mouse and keys. */
const desk = matchMedia("(pointer:fine)").matches;

/* ---------- what is on the screen ---------- */
const part = (i: number, name: string) => $("h" + i).querySelector<HTMLElement>("." + name)!;
const put = (e: HTMLElement, text: string) => {
  if (e.textContent !== text) e.textContent = text;
};
const say = (i: number, text: string, kind = "", ms = 1100) => {
  if (!two && i) return;
  const e = part(i, "say");
  e.textContent = text;
  e.className = "say " + kind;
  void e.offsetWidth;
  e.classList.add("on");
  clearTimeout((e as any).t);
  (e as any).t = setTimeout(() => (e.textContent = ""), ms);
};
const show = (next: Mode) => {
  mode = next;
  const play = next !== "menu" && next !== "ad" && !(next === "end" && ad);
  document.body.classList.toggle("duo", two && play);
  visible("menu", next === "menu");
  visible("h0", play);
  visible("h1", play && two);
  visible("bar", play && next !== "end");
  visible("pause", next === "ready" || next === "count" || next === "race");
  visible("ad", next === "ad");
  visible("card", next === "pause" || (next === "end" && (!two || ad)));
  visible("after", next === "end" && two && !ad);
  for (const i of [0, 1]) part(i, "ready").hidden = next !== "ready" && !(next === "end" && two);
  if (next !== "race") snd.flow(0);
};
const time = (s: number) => t("{n} s", { n: figures(s.toFixed(1)) }),
  far = (m: number) => t("{n} m", { n: figures(m) });
const hints = (i: number) => {
  const r = g.riders[i];
  if (mode !== "race" || !slide.plan.gold || r.mode === "done") return "";
  const f = slide.forks.find((k) => k.at > r.s - 2 && k.at < r.s + 45);
  if (r.mode === "slide" && f)
    return f.side < 0
      ? t("Two ways: short and narrow on the left, long and wide on the right.")
      : t("Two ways: short and narrow on the right, long and wide on the left.");
  if (r.mode === "air") return t("Drag the ring onto the slide. Green: you land.");
  const c = slide.plan.cuts.find((k) => k.s > r.s - 3 && k.s < r.s + 34);
  if (r.mode !== "slide" || !c) return "";
  return c.side < 0
    ? t("Golden rim on the left: keep pushing over it!")
    : t("Golden rim on the right: keep pushing over it!");
};
/** far(8) with a sign before it: +8 m. It stands on the left, also where one reads from the right. */
const gained = (m: number) => t("{n} m", { n: `\u200e${figures(`+${m}`)}` });
const AHEAD: Record<string, string> = { high: "Nothing there", water: "Water", pad: "Trampoline", pool: "The pool!" };
const hud = () => {
  g.riders.forEach((r, i) => {
    ($("dot" + i) as HTMLElement).style.left =
      clamp((r.mode === "done" ? slide.length : downTo(slide, r.s)) / slide.length, 0, 1) * 100 + "%";
  });
  for (const i of two ? [0, 1] : [0]) {
    const me = g.riders[i],
      it = g.riders[1 - i],
      ahead =
        me.mode === "done"
          ? it.mode !== "done" || me.end < it.end
          : it.mode !== "done" && downTo(slide, me.s) >= downTo(slide, it.s);
    put(part(i, "rank"), mode === "race" ? (ahead ? t("1st") : t("2nd")) : "");
    part(i, "rank").classList.toggle("first", ahead);
    put(part(i, "hint"), hints(i));
    /* what the flight will bring, while there is still time to do something about it */
    const to = mode === "race" ? world.ahead[i] : null,
      gain = part(i, "gain");
    put(
      gain,
      !to
        ? ""
        : to.on === "slide"
          ? `${to.gain < 0 ? far(Math.round(to.gain)) : gained(Math.round(to.gain))}${to.out ? `\n${t("The fire goes out")}` : ""}`
          : t(AHEAD[to.on]),
    );
    gain.classList.toggle("bad", !!to && (to.on === "high" || to.on === "water"));
  }
};

/* ---------- from screen to screen ---------- */
const start = (n: number) => {
  at = n;
  slide = lay(slides[at]);
  g = newRace(slide, 2, sides);
  was = [];
  rest = over = 0;
  won = -1;
  fingers.length = 0;
  for (const d of drag) d[0] = d[1] = 0;
  world.load(slide);
};
/** The computer gets better from slide to slide. In the second set, where there is more to think about, it begins at half again. */
const rival = (n: number): Skill => {
  const k = n < 10 ? clamp(n / 8, 0, 1) : clamp(0.5 + (n - 10) / 18, 0, 1),
    mix = (key: "late" | "miss" | "dare" | "greed" | "line") => EASY[key] + (HARD[key] - EASY[key]) * k;
  return { late: mix("late"), miss: mix("miss"), dare: mix("dare"), greed: mix("greed"), line: mix("line") };
};
const ask = (i: number) =>
  t(
    !desk
      ? "Put a finger here and keep it there"
      : !two
        ? "Click and drag, or press ← →"
        : i
          ? "Press A or D"
          : "Press ← or →",
  );
const ready = (n = at) => {
  ad = false;
  sides = !sides;
  start(n);
  bots = [null, two ? null : computer(rival(n), seeded(1 + Math.floor(Math.random() * 1e6)))];
  save.seen = true;
  save.two = two;
  store(save);
  /* a race of two is not won or lost against a level */
  if (two) between.played(t(slides[at].name));
  else between.played(t(slides[at].name), slides[at].id);
  snd.music(slides[at].place);
  for (const i of [0, 1]) {
    put(part(i, "title"), t(slides[at].name));
    put(part(i, "text"), t(slides[at].text));
    put(
      part(i, "how"),
      two && !save.wins[0] && !save.wins[1]
        ? t(
            innerWidth > innerHeight
              ? "Sit side by side, one finger each."
              : "Sit opposite each other, one finger each.",
          )
        : "",
    );
    put(part(i, "touch"), ask(i));
    part(i, "touch").classList.remove("ok");
    part(i, "say").textContent = "";
  }
  show("ready");
};
/** The slide from above, for its tile. */
const plan = (n: number) => {
  const { spots } = lay(slides[n]),
    l = LOOKS[slides[n].place],
    xs = spots.map((p) => p.x),
    zs = spots.map((p) => p.z),
    x = Math.min(...xs),
    z = Math.min(...zs),
    w = Math.max(...xs) - x,
    h = Math.max(...zs) - z,
    /* lying down if it is longer than wide */
    flat = h > w,
    k = Math.min(104 / (flat ? h : w), 54 / (flat ? w : h)),
    at = (p: { x: number; z: number }) =>
      flat
        ? [(p.z - z) * k + 60 - (h * k) / 2, (p.x - x) * k + 32 - (w * k) / 2]
        : [(p.x - x) * k + 60 - (w * k) / 2, (p.z - z) * k + 32 - (h * k) / 2];
  let d = "",
    pen = "M";
  spots.forEach((p, i) => {
    if (p.gap) pen = "M";
    else if (i % 5 === 0) {
      d +=
        pen +
        at(p)
          .map((v) => v.toFixed(1))
          .join(" ");
      pen = "L";
    }
  });
  const path = (color: string, wide: number) => `<path d="${d}" stroke="${color}" stroke-width="${wide}"/>`;
  return `<svg viewBox="0 0 120 64" aria-hidden="true">${path("#1b2340", 7.5)}${path(l.rim, 5.5)}${path(l.slide[0], 3)}</svg>`;
};
const plans = slides.map((_, n) => plan(n));
const menu = () => {
  ad = false;
  start(at);
  bots = [computer(HARD, seeded(5)), computer(EASY, seeded(9))];
  snd.music(null);
  const next = slides.findIndex((p) => !save.done[p.id]),
    go = two || next < 0 ? at : next;
  $("slides").replaceChildren(
    ...slides.map((p, i) => {
      const b = document.createElement("button"),
        l = LOOKS[p.place];
      b.dataset.id = p.id;
      b.style.background = `linear-gradient(${l.sky[1]},${l.sky[2]} 45%,${l.water} 46%)`;
      b.innerHTML = `${plans[i]}<span></span>${two ? "" : `<div class="st">${starRow(save.done[p.id] ?? 0)}</div>`}`;
      b.querySelector("span")!.textContent = `${figures(i + 1)}. ${t(p.name)}`;
      b.setAttribute(
        "aria-label",
        two || !save.done[p.id]
          ? t("Slide {n}, {name}", { n: i + 1, name: t(p.name) })
          : t("Slide {n}, {name}, {stars} of 3 stars", { n: i + 1, name: t(p.name), stars: save.done[p.id] }),
      );
      b.onclick = () => {
        snd.wake();
        ready(i);
      };
      return b;
    }),
  );
  if (!two) tellUpdated(save, $("slides"));
  $("pick2").setAttribute("aria-pressed", String(two));
  $("pick1").setAttribute("aria-pressed", String(!two));
  const [a, b] = save.wins;
  $("total").textContent = two
    ? a + b
      ? t("Races won: Ilse {a}, Otto {b}", { a, b })
      : t("One phone, one finger each")
    : t("{n} of {all} stars", { n: Object.values(save.done).reduce((x, y) => x + y, 0), all: slides.length * 3 });
  if (!two) tellMore(save, (n) => t("{n} new slides are waiting!", { n }));
  $("go").textContent = t("Play slide {n}", { n: go + 1 });
  $("go").onclick = () => {
    snd.wake();
    ready(go);
  };
  show("menu");
};
const startAd = () => {
  ad = true;
  two = false;
  jumps = 0;
  start(0);
  bots = [computer({ ...EASY, dare: 0 }, seeded(4)), computer({ ...EASY, dare: 0, line: 0 }, seeded(6))];
  $("cap").textContent = t("Race real players!");
  $("toast").textContent = "";
  snd.music("candy");
  show("ad");
};
/** Everything that is wrong with such an ad: Kevin is said to be somebody, and whenever he falls behind he is suddenly in front. */
const cheat = () => {
  const [me, kevin] = g.riders,
    now = g.time;
  put(
    $("toast"),
    now < 1 ? "" : t(now < 4 ? "Kevin_07 has joined" : now < 7 ? "No internet connection" : "2 000 000 players online"),
  );
  if (now > 4 + jumps * 3.2 && jumps < 3 && me.mode === "slide") {
    jumps++;
    world.spray(kevin.x, kevin.y + 0.8, kevin.z, ["#ff3bd4", "#39e0ff", "#fff"], 30, 6, 0.3);
    kevin.mode = "slide";
    kevin.s = me.s + 13;
    kevin.u = kevin.to = me.u > 0 ? -1.4 : 1.4;
    kevin.du = 0;
    kevin.v = me.v + 1;
    was = [];
    snd.glitch();
    $("cap").textContent = t(jumps === 1 ? "So close!" : jumps === 2 ? "100% online!" : "Can you beat him?");
  }
  if (now < 13.5) return;
  card(
    t("Kevin was nobody"),
    t(
      "He was a computer, and he jumped ahead whenever you led. Here the other player sits opposite you. And if you are alone, the computer says that it is one, and has to slide like you.",
    ),
    0,
    [
      [t("Two players"), () => ((two = true), ready(0))],
      [t("Alone"), () => ((two = false), ready(0))],
    ],
  );
  show("end");
};
const card = (title: string, text: string, stars: number, buttons: [string, () => void][]) => {
  $("cardT").textContent = title;
  $("cardP").textContent = text;
  $("cardS").innerHTML = stars ? starRow(stars) : "";
  $("cardB").replaceChildren(
    ...buttons.map(([label, f], i) => {
      const b = document.createElement("button");
      b.textContent = label;
      if (!i) b.className = "go";
      b.onclick = () => {
        snd.wake();
        f();
      };
      return b;
    }),
  );
};
const next = () => ready((at + 1) % slides.length);
const pause = () => {
  if (mode !== "ready" && mode !== "count" && mode !== "race") return;
  const back = mode;
  card(t("Paused"), t(slides[at].name), 0, [
    [t("Go on"), () => show(back === "ready" ? "ready" : ((count = 3), "count"))],
    [t("Start again"), () => ready()],
    [t("All slides"), menu],
  ]);
  $("cardB").insertAdjacentHTML("beforeend", `<button data-all>${t("All games")}</button>`);
  show("pause");
  if (drawing()) settle($("card"));
};
/** Alone: what this race was worth. Kept as soon as you are down, the card comes a moment later. */
const result = { star: 1, best: false },
  keepIt = () => {
    const { end } = g.riders[0],
      id = slide.plan.id;
    result.star = won ? 1 : end <= slide.plan.star ? 3 : 2;
    result.best = !save.best[id] || end < save.best[id];
    save.done[id] = Math.max(save.done[id] ?? 0, result.star);
    if (result.best) save.best[id] = Math.round(end * 10) / 10;
    markWon(save, id);
    store(save);
  };
const finish = () => {
  const [a, b] = g.riders;
  if (two) {
    for (const i of [0, 1]) {
      const me = g.riders[i];
      put(part(i, "title"), t(won === i ? "You win!" : "Second"));
      put(part(i, "text"), me.mode === "done" ? time(me.end) : t("Still on the way"));
      put(part(i, "how"), "");
      put(part(i, "touch"), t("Races won: {a} : {b}", { a: save.wins[i], b: save.wins[1 - i] }));
      part(i, "touch").classList.remove("ok");
      part(i, "say").textContent =
        part(i, "gain").textContent =
        part(i, "hint").textContent =
        part(i, "rank").textContent =
          "";
    }
    show("end");
    settle($("after"));
    return;
  }
  /* the computer has to get there too: whoever waits for it would only look at its back */
  for (let i = 0; i < 6000 && b.mode !== "done"; i++) step(g, [[0, 0], bots[1]!(g, 1)]);
  const { star, best } = result;
  part(0, "say").textContent = part(0, "gain").textContent = part(0, "rank").textContent = "";
  card(
    won ? t("The computer won") : t("You won!"),
    [
      best
        ? t("You {time}, your best.", { time: time(a.end) })
        : t("You {time}, best {best}.", { time: time(a.end), best: time(save.best[slide.plan.id]) }),
      t("Computer {time}.", { time: time(b.end) }),
      star === 3
        ? ""
        : won
          ? t("Beat it for the next star.")
          : t("Third star under {time}.", { time: time(slide.plan.star) }),
    ].join(" "),
    star,
    [
      [t("Next slide"), next],
      [t("Again"), () => ready()],
      [t("All slides"), menu],
    ],
  );
  show("end");
  settle($("card"));
};

/* ---------- what happens on the way ---------- */
/** Which figure each rider is. The mask falls when Kevin has jumped for the first time. */
const who = () => (ad ? [0, jumps ? 2 : 1] : mode === "menu" ? [0, 1] : [0, two ? 1 : 2]);
const happened = (e: Event) => {
  const i = e.who,
    r = g.riders[i],
    ring = RINGS[who()[i]],
    loud = two || !i;
  if (e.what === "leave") {
    if (loud) snd.leave();
    if (e.pushed) {
      say(i, t("Pushed off!"), "bad");
      say(1 - i, t("Bumped off!"), "good");
    }
  } else if (e.what === "land") {
    world.spray(r.x, r.y + 0.3, r.z, ["#fff", "#bfeaff", "#8fdcff"], 26, 6, 0.24);
    world.shake(i, e.hard ? 0.7 : 0.35);
    if (loud) snd.land(e.hard);
    if (e.gain > 25) say(i, gained(Math.round(e.gain)), "good");
    else if (e.gain < 0) say(i, t("Back up: {far}", { far: far(Math.round(e.gain)) }), "bad");
  } else if (e.what === "splash") {
    world.spray(r.x, e.burst ? r.y : 0.2, r.z, ["#fff", "#bfeaff", ring], 60, 9, 0.35, 1.4);
    world.shake(i, 1);
    if (loud) (e.burst ? snd.burst : snd.splash)();
    say(i, t("Missed the slide"), "bad", 1500);
  } else if (e.what === "duck") {
    world.spray(r.x, r.y + 0.6, r.z, ["#ffd23f", "#fff", "#ff7a1f"], 18, 6, 0.2);
    world.shake(i, 0.5);
    if (loud) snd.quack();
    say(i, t("Quack! Slower"), "bad", 700);
  } else if (e.what === "jet") {
    world.spray(r.x, r.y + 0.3, r.z, ["#19d3ff", "#fff"], 16, 5, 0.2);
    if (loud) snd.jet();
    say(i, t("Jet!"), "good", 600);
  } else if (e.what === "pad") {
    world.spray(r.x, r.y, r.z, ["#ff5a8a", "#ffd23f", "#fff"], 20, 6, 0.22);
    if (loud) snd.boing();
    say(i, t("Boing!"), "good", 700);
  } else if (e.what === "torch") {
    world.spray(r.x, r.y + 0.8, r.z, ["#ffd23f", "#ff8a1f", "#fff"], 22, 6, 0.18, 1.4);
    if (loud) snd.jet();
    say(i, t("All three burn!"), "good", 800);
  } else if (e.what === "out") {
    world.spray(r.x, r.y + 1, r.z, ["#dfe6f2", "#aab4c8"], 10, 2, 0.24);
  } else if (e.what === "bump") {
    world.spray(
      (g.riders[0].x + g.riders[1].x) / 2,
      r.y + 0.6,
      (g.riders[0].z + g.riders[1].z) / 2,
      ["#fff", "#ffd23f"],
      12,
      5,
      0.18,
    );
    world.shake(0, 0.4);
    world.shake(1, 0.4);
    snd.bump();
  } else if (e.what === "done") {
    world.spray(r.x, 0.5, r.z, ["#fff", "#bfeaff", ring], 70, 11, 0.35, 1.3);
    if (loud) snd.there(won < 0);
    if (won < 0) {
      won = i;
      if (two) {
        save.wins[i]++;
        store(save);
      }
      say(i, t("You win!"), "good big", 9000);
      if (!two && i) say(0, t("The computer is there"), "bad", 1800);
    } else say(i, t("{time} behind", { time: time(r.end - g.riders[won].end) }), "big", 9000);
    if (!two && !i) keepIt();
  }
};
const advance = (dt: number) => {
  rest += dt;
  while (rest >= DT) {
    rest -= DT;
    was = g.riders.map(({ x, y, z, h }) => ({ x, y, z, h }));
    for (const i of [0, 1]) for (const k of [0, 1]) drag[i][k] += keys[i][k] * 9 * DT;
    step(
      g,
      bots.map((b, i) => (b ? b(g, i) : drag[i])),
    );
    for (const d of drag) d[0] = d[1] = 0;
    if (mode === "race") for (const e of g.events) happened(e);
  }
};
const tick = (dt: number, blind = false) => {
  dt = Math.min(0.05, dt);
  if (mode === "menu") {
    advance(dt);
    if (g.riders[0].mode === "done") start(at);
  } else if (mode === "ad") {
    advance(dt);
    cheat();
  } else if (mode === "ready") {
    if (fingers[0] && (!two || fingers[1])) {
      count = 3;
      show("count");
    }
  } else if (mode === "count") {
    const n = Math.ceil(count);
    count -= dt * 1.6;
    if (told !== n && n > 0) {
      told = n;
      snd.tick(false);
      for (const i of [0, 1]) say(i, figures(n), "big", 700);
    }
    if (count <= 0) {
      told = 0;
      snd.tick(true);
      for (const i of [0, 1]) say(i, t("Go!"), "good big", 700);
      for (const d of drag) d[0] = d[1] = 0;
      show("race");
    }
  } else if (mode === "race") {
    advance(dt);
    const [a, b] = g.riders;
    snd.flow(Math.max(...(two ? [a, b] : [a]).map((r) => (r.mode === "slide" ? r.v / 26 : 0))));
    /* nobody has to wait for ever */
    const late = two && won >= 0 && g.time > g.riders[won].end + 12;
    if (late || (two ? a.mode === "done" && b.mode === "done" : a.mode === "done")) {
      over += dt;
      if (over > 1.3) finish();
    }
  }
  if (!$("h0").hidden && mode !== "end") hud();
  world.draw(g, dt, {
    who: who(),
    alone: !two || mode === "menu" || ad,
    names: ad ? ["", "Kevin_07"] : undefined,
    part: rest / DT,
    was,
    mood: mode === "menu" || mode === "ad" ? "menu" : mode === "race" ? "race" : mode === "end" ? "end" : "ready",
    blind,
  });
};

/* ---------- a finger for each half, or the keys ---------- */
const drag: Drag[] = [
    [0, 0],
    [0, 0],
  ],
  keys: Drag[] = [
    [0, 0],
    [0, 0],
  ],
  fingers: ({ id: number; x: number; y: number } | undefined)[] = [];
/** Whose half this is. */
const whose = (x: number, y: number) =>
  !two ? 0 : innerWidth > innerHeight ? (x > innerWidth / 2 ? 1 : 0) : y < innerHeight / 2 ? 1 : 0;
const touch = (i: number) => {
  if (mode !== "ready") return;
  put(part(i, "touch"), t(two ? "Ready! Waiting for the other one" : "Ready!"));
  part(i, "touch").classList.add("ok");
};
cv.onpointerdown = (e) => {
  snd.wake();
  const i = whose(e.clientX, e.clientY);
  if (fingers[i]) return;
  fingers[i] = { id: e.pointerId, x: e.clientX, y: e.clientY };
  touch(i);
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* already gone */
  }
};
cv.onpointermove = (e) => {
  const i = fingers.findIndex((f) => f?.id === e.pointerId);
  if (i < 0) return;
  const f = fingers[i]!,
    [, , w, , turned] = world.half(i, !two);
  const metre = ((turned ? -1 : 1) * 8.5) / Math.min(w, 480);
  drag[i][0] += (e.clientX - f.x) * metre;
  drag[i][1] -= (e.clientY - f.y) * metre;
  f.x = e.clientX;
  f.y = e.clientY;
};
cv.onpointerup = cv.onpointercancel = (e) => {
  const i = fingers.findIndex((f) => f?.id === e.pointerId);
  if (i < 0) return;
  fingers[i] = undefined;
  if (mode === "ready") {
    put(part(i, "touch"), ask(i));
    part(i, "touch").classList.remove("ok");
  }
};
/** Whose key it is, along which way it drags, and to which side. */
const KEYS: Record<string, [number, 0 | 1, number]> = {
  ArrowLeft: [0, 0, -1],
  ArrowRight: [0, 0, 1],
  ArrowUp: [0, 1, 1],
  ArrowDown: [0, 1, -1],
  a: [1, 0, -1],
  d: [1, 0, 1],
  w: [1, 1, 1],
  s: [1, 1, -1],
};
addEventListener("keydown", (e) => {
  if (e.key === "Escape") return void (window as any).goBack();
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!k || e.repeat || $("h0").hidden) return;
  const i = two ? k[0] : 0;
  snd.wake();
  keys[i][k[1]] = k[2];
  if (g.riders[i].mode === "slide" && !k[1]) g.riders[i].to = g.riders[i].u;
  if (mode === "ready") {
    fingers[i] ??= { id: -1 - i, x: 0, y: 0 };
    touch(i);
  }
});
addEventListener("keyup", (e) => {
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (k && keys[two ? k[0] : 0][k[1]] === k[2]) keys[two ? k[0] : 0][k[1]] = 0;
});
$("pause").onclick = pause;
$("again").onclick = () => ready();
$("next").onclick = next;
$("list").onclick = menu;
$("skip").onclick = menu;
$("watch").onclick = startAd;
$("pick2").onclick = () => ((two = true), menu());
$("pick1").onclick = () => ((two = false), menu());
/** In a pause one picture is enough, until the screen changes. */
let still = false;
document.addEventListener("visibilitychange", () => {
  still = false;
  if (document.hidden) pause();
});
addEventListener("resize", () => {
  still = false;
  world.size();
});
/* Back button of the Android app: true if the game used it */
Object.assign(window, {
  goBack: () => {
    if (mode === "menu" || ad) return false;
    /* two who are about to begin: the next finger was meant for the slide */
    const waiting = two && (mode === "ready" || mode === "count");
    if (mode === "race") pause();
    else menu();
    if (waiting) settle($("menu"));
    return true;
  },
  slide2: {
    get mode() {
      return mode;
    },
    get g() {
      return g;
    },
    save,
    ready,
    menu,
    startAd,
    slides,
    tick,
    /** Alone against the computer. */
    start: (id?: string) => {
      two = false;
      ready(
        Math.max(
          0,
          slides.findIndex((q) => q.id === id),
        ),
      );
    },
    stats: world.stats,
    /** As if it had just happened in the race. */
    happened,
    hud,
    ahead: world.ahead,
    pick: (n: boolean) => (two = n),
    /** Computers take over both fingers. */ bots: (a = HARD, b = HARD) => {
      bots = [computer(a, seeded(3)), computer(b, seeded(8))];
      show("race");
    },
    run: (secs: number) => {
      for (let i = 0; i < secs * 60; i++) tick(DT, true);
      tick(DT);
    },
  },
});
world.init(cv);
if (save.seen) menu();
else startAd();
/* the names over the heads are painted with our font, so paint them again once it has arrived */
void fonts().then(() => {
  still = false;
  world.words();
});
frames((dt) => {
  if (mode === "pause" && still) return;
  still = mode === "pause";
  tick(dt);
});
