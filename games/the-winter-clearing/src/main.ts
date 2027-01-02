// The winter clearing: the finger, the camera, the end of the day and the menus. The rules are in rules.ts, the maps in maps.ts.
import {
  $,
  clamp,
  figures,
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
  t,
} from "../../../shared/kit";
import { unfinished } from "../../../shared/unfinished";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { C, done, line, mix, oval, words } from "./brush";
import { maps, stage } from "./maps";
import * as R from "./rules";
import { draw, iconOf, memo, type Memo, type View } from "./scene";
import { air, cash, play, pluck, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "end" | "pause";
interface Save {
  /** Stars, and the shortest day in seconds, for every map that has a village. */
  done: Record<string, number>;
  best: Record<string, number>;
  seen: boolean;
  /** The day that isn't over yet. Those on other maps stand beside it: shared/unfinished.ts. */
  day: Day | null;
}
interface Day {
  map: string;
  kept: R.Kept;
}
const days = unfinished<Day>(
  "day",
  (d) => [d.map, d.kept],
  (map, kept) => ({ map, kept: kept as R.Kept }),
  (id) => maps.some((m) => m.id === id),
);
let save: Save = { done: {}, best: {}, seen: false, day: null };
let W: R.World = R.begin(maps[0]),
  M: Memo = memo(),
  mode: Mode = "menu",
  time = 0,
  acc = 0,
  since = 0,
  hint = "",
  /** The closed forest he stands at, and for how long. */
  shut = "",
  shutT = 0,
  /** The clock waits for the first step, also after a break. */
  going = false,
  /** The finger: where it came down, and where it is. */
  stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null,
  keys = new Set<string>(),
  shake = 0,
  shown = 0,
  adT = 0,
  adStep = 0,
  endT = 0,
  took = 0,
  morning: R.World | null = null,
  dawnM: Memo = memo(),
  /** How much of the screen shows this morning, 0 to 1. */
  wipe = 0,
  wipeTo = 0;
let flies: { good: R.Good; x: number; y: number; to: [number, number] | "hero"; t: number }[] = [],
  floats: { x: number; y: number; t: number; w: string; c: string; s: number }[] = [];
const bits = makeBits();
const flakes = Array.from({ length: still ? 0 : 60 }, () => ({
  x: Math.random(),
  y: Math.random(),
  v: 0.5 + Math.random(),
}));
const store = () => keep("glade", JSON.stringify(save));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** +8: the sign stands on the left, also where one reads from the right. */
const plus = (n: number) => `\u200e${figures(`+${n}`)}`;
/** The same name in the middle of a sentence. */
const within = (name: string) => name.replace(/^./, (k) => k.toLocaleLowerCase(document.documentElement.lang));

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  drawing = fingers(cv),
  g = cv.getContext("2d")!;
const V: View = { x: 0, y: 0, k: 40, w: 1, h: 1, dpr: 1 };
const near = () => clamp(Math.min(V.w / 9.2, V.h / 13.5), 34, 84);
const size = () => {
  V.dpr = Math.min(between.dots(), 2);
  V.w = innerWidth;
  V.h = innerHeight;
  cv.width = V.w * V.dpr;
  cv.height = V.h * V.dpr;
  V.k = near();
};
const lookAt = (x: number, y: number, how: number) => {
  /* not further than a little forest around the map */
  const hw = V.w / 2 / V.k,
    hh = V.h / 2 / V.k,
    side = 1.2,
    X = W.w + side * 2 < hw * 2 ? W.w / 2 : clamp(x, hw - side, W.w - hw + side),
    Y = W.h + 3.5 < hh * 2 ? W.h / 2 : clamp(y, hh - 2, W.h - hh + 1.5);
  V.x = mix(V.x, X, how);
  V.y = mix(V.y, Y, how);
};
const only = (...ids: string[]) => {
  for (const id of ["menu", "hud", "ad", "card", "end"]) show(id, ids.includes(id));
};
const float = (w: string, x: number, y: number, c = "#fff", s = 17) => floats.push({ x, y, t: 0, w, c, s });

/* ---------- a day ---------- */
const setUp = (w: R.World) => {
  W = w;
  M = memo();
  flies = [];
  floats = [];
  bits.clear();
  stick = null;
  keys.clear();
  acc = 0;
  endT = 0;
  shut = "";
  shutT = 0;
  going = false;
  morning = null;
  wipe = wipeTo = 0;
  shown = w.s.coins;
  size();
  lookAt(w.s.hero.x, w.s.hero.y - 0.5, 1);
};
/** What the big lantern asks for, as a list with pictures. In the middle of a day only what is still missing. */
const asked = (c: R.Chart, w?: R.World) => {
  const last = c.signs.find((q) => q.last)!,
    all = w ? R.missing(w) : c.signs.filter((q) => last.after?.includes(q.id)),
    head = w ? t("The big lantern still waits for") : t("The big lantern asks for");
  return `<p><b>${head}</b></p><ul class="asks${all.length > 5 ? " many" : ""}" aria-label="${head}">${all
    .map((q) => {
      const o = c.signs.find((o) => o.id === q.or);
      return `<li><canvas width="80" height="80" data-i="${iconOf(q)}"></canvas>${o ? t("{a}, or {b}", { a: t(q.name), b: within(t(o.name)) }) : t(q.name)}</li>`;
    })
    .join(
      "",
    )}<li><canvas width="80" height="80" data-i="coin"></canvas>${t("{n} coins", { n: last.price - (w?.s.paid[last.id] ?? 0) })}</li></ul>`;
};
const icons = () => {
  for (const q of $("card").querySelectorAll<HTMLCanvasElement>("canvas[data-i]")) {
    const p = q.getContext("2d")!,
      k = q.dataset.i!;
    p.setTransform(2.1, 0, 0, 2.1, 40, 40);
    if (k === "coin") A.coin(p, 0, 0, 11);
    else A.icon(p, k as A.Icon, 0, 0);
  }
};
/** Before a day on the later maps: what has to be there in the end. Everything else is up to the player. */
const before = (c: R.Chart) => {
  mode = "pause";
  only("hud");
  card(
    `<h2>${t(c.name)}</h2><p>${t(c.text)}</p>${asked(c)}<p>${t("The rest is up to you: not everything is worth its price.")}${c.signs.some((q) => q.or) ? ` ${t("And of two signs with an <b>or</b> you can only have one.")}` : ""}</p><button class="go" id="on">${t("Begin")}</button><div class="two"><button id="lv">${t("Maps")}</button></div>`,
  );
  icons();
  $("on").onclick = resume;
  $("lv").onclick = menu;
};
/** Goes on with the day of this map, if there is one. */
const start = (id: string, anew = false) => {
  wake();
  const c = maps.find((m) => m.id === id)!,
    kept = anew ? undefined : days.of(save, id)?.kept;
  let w: R.World | null = null;
  try {
    if (kept) w = R.begin(c, 1, kept);
  } catch {
    /* not ours any more: a new day */
  }
  setUp(w ?? R.begin(c, 1 + Math.floor(Math.random() * 1e6)));
  mode = "play";
  between.played(c.name, w ? undefined : id);
  only("hud");
  if (!w) days.drop(save, id);
  store();
  if (!w && c.tip) before(c);
};
const keepDay = () => {
  if (mode !== "play" && mode !== "pause") return;
  if (W.s.over || W.c.id === "ad") return;
  /* only looked at: the days on this and the other maps stay as they are */
  if (!W.s.earned && !W.s.done.length) return;
  days.hold(save, { map: W.c.id, kept: R.keep(W) });
  store();
};
const seen = (x: number, y: number) => Math.abs(x - V.x) < V.w / 2 / V.k + 1 && Math.abs(y - V.y) < V.h / 2 / V.k + 1;
const happened = (e: R.Event) => {
  const { s } = W,
    h = s.hero;
  if (e.is === "chop") {
    M.shake[e.tree] = 0.3;
    const t = s.trees[e.tree];
    if (e.by === "hero") {
      M.swing = 1;
      play("chop");
      bits.burst((t.x + 0.5) * A.U, (t.y + 0.4) * A.U, 5, [C.woodL, C.snow, C.pineL], 110, 420, 3, 0.5);
      M.face.hero = { f: t.x + 0.5 > h.x ? 1 : -1, back: false };
    } else if (seen(t.x, t.y)) play("far");
  } else if (e.is === "fell") {
    const t = s.trees[e.tree];
    if (seen(t.x, t.y))
      bits.burst((t.x + 0.5) * A.U, (t.y + 0.2) * A.U, 14, [C.snow, C.pine, C.pineL], 150, 300, 5, 0.7);
    if (Math.hypot(t.x - h.x, t.y - h.y) < 3) play("fell");
  } else if (e.is === "move") {
    if (!seen(...e.from)) return;
    if (flies.length < 60) flies.push({ good: e.good, x: e.from[0], y: e.from[1], to: e.to, t: 0 });
    if (e.to === "hero") {
      pluck(h.load.length);
      if (e.good === "fish") play("splash");
      if (h.load.length >= R.cap(W)) {
        float(t("full!"), h.x, h.y - 2, C.gold, 18);
        play("full");
      }
    } else if (Math.hypot(e.from[0] - h.x, e.from[1] - h.y) < 1.4) pluck(8, 0.08);
  } else if (e.is === "sold") {
    const [x, y] = R.seatAt(R.shopOf(s), e.seat);
    float(plus(e.coins), x, y - 1.2, C.gold, 20);
    if (seen(x, y)) cash(e.coins);
  } else if (e.is === "coins") {
    cash(4);
  } else if (e.is === "pay") {
    const [x, y] = W.spots[e.sign];
    if (Math.random() < 0.6) floats.push({ x: h.x, y: h.y - 0.8, t: 0, w: "coin", c: `${x},${y}`, s: 0 });
    pluck(((s.paid[e.sign] ?? 0) / (W.c.signs.find((q) => q.id === e.sign)!.price || 12)) * 20, 0.1);
  } else if (e.is === "done") paid(W.c.signs.find((q) => q.id === e.sign)!);
  else if (e.is === "knock") {
    play("knock");
    play("roar");
    shake = 0.5;
    float(t("ouch!"), h.x, h.y - 1.8, "#ff9d86", 22);
    navigator.vibrate?.(60);
  } else if (e.is === "boo") {
    const b = s.bears.find((b) => b.id === e.bear)!;
    M.glad = 0.9;
    play("boo");
    float(t("BOO!"), h.x, h.y - 1.9, "#fff", 28);
    float(plus(e.coins), b.x, b.y - 1.6, C.gold, 20);
  } else if (e.is === "eat") {
    const q = s.houses.find((q) => q.id === e.house)!;
    if (seen(q.mx, q.my)) {
      play("eat");
      float(t("munch"), q.mx, q.my - 1.2, "#ffd9b5", 16);
    }
  } else if (e.is === "dusk" || e.is === "dawn") play(e.is);
};
const paid = (q: R.Sign) => {
  const [x, y] = W.spots[q.id];
  play("done");
  M.born[q.id] = time;
  for (const o of R.signsNow(W)) M.born[o.id] ??= time + 0.6;
  const other = q.or && W.spots[q.or];
  if (other)
    bits.burst((other[0] + 0.5) * A.U, (other[1] + 0.5) * A.U, 16, [C.snow, C.snowD, C.cream], 120, 260, 5, 0.7);
  if (q.land) M.fresh.push({ land: q.land, x, y, t: 0 });
  bits.burst((x + 0.5) * A.U, y * A.U, 22, [C.gold, "#ff8fa8", "#8fe0ff", "#fff"], 190, 260, 5, 0.9, 1);
  float(t(q.name), x + 0.5, y - 1.3, "#fff", 19);
  M.glad = 0.8;
  keepDay();
  if (q.last) won();
};
const won = () => {
  const { id } = W.c;
  took = W.s.t;
  const n = R.starsFor(W.c, took);
  save.done[id] = Math.max(save.done[id] ?? 0, n);
  markWon(save, id);
  save.best[id] = Math.min(save.best[id] ?? 1e9, Math.floor(took));
  days.drop(save, id);
  store();
  mode = "end";
  endT = 0;
  stick = null;
  hint = "";
  /* and families move in, one after another */
  W.s.houses.forEach((q) => {
    if (q.kind === "home") M.born[q.id] = time + 1.6 + Number(q.id.slice(4)) * 0.28;
  });
  /* it is evening when the lantern is lit, and nobody is afraid any more */
  W.s.t = R.DAY + R.DUSK * 0.86;
  W.s.bears = [];
  W.s.things = [];
  morning = R.begin(W.c);
  morning.s.t = 5;
  dawnM = memo();
  dawnM.empty = true;
  only();
  play("won");
};
const endCard = () => {
  const c = W.c,
    n = R.starsFor(c, took),
    next = maps[maps.indexOf(c) + 1];
  /* the pause card has buttons with the same names */
  $("card").innerHTML = "";
  $("end").innerHTML =
    `<div class="st big">${starRow(n)}</div><h2>${t("Where the forest was")}</h2><p>${t("A village in {time}.", { time: mmss(took) })} ${n < 3 ? `${t("The next star is for {time}.", { time: mmss(c.par[n === 2 ? 0 : 1]) })}${c.tip ? ` ${t(c.tip)}` : ""}` : t("Nobody could have planned it much better.")}</p>${next ? `<button class="go" id="nx">${t("Next: {name}", { name: t(next.name) })}</button>` : `<button class="go" id="ag">${t("Once more")}</button>`}<div class="two"><button id="mo">${t("This morning")}</button>${next ? `<button id="ag">${t("Again")}</button>` : ""}<button id="lv">${t("Maps")}</button></div>`;
  only("end");
  if (next) $("nx").onclick = () => start(next.id);
  $("ag").onclick = () => start(c.id, true);
  $("lv").onclick = menu;
  $("mo").onclick = () => {
    play("tap");
    wipeTo = wipeTo ? 0 : 1;
    $("mo").textContent = wipeTo ? t("Now") : t("This morning");
  };
  settle($("end"));
};

/* ---------- menus ---------- */
const open = (i: number) => !i || !!save.done[maps[i - 1].id] || !!save.done[maps[i].id];
const menu = () => {
  keepDay();
  mode = "menu";
  only("menu");
  const got = maps.reduce((a, m) => a + Math.min(3, save.done[m.id] ?? 0), 0),
    day = save.day && maps.find((m) => m.id === save.day!.map),
    now = day ?? maps.find((m, i) => open(i) && !save.done[m.id]) ?? maps[0];
  /* somebody who had done all of them before there were more */
  const old = OLD.find((n) => maps.every((m, i) => i < n === !!save.done[m.id]));
  $("total").innerHTML =
    `${t("<b>{n}</b> of {all} stars", { n: got, all: maps.length * 3 })}${old ? `<br><b>${t("{n} new maps are waiting!", { n: maps.length - old })}</b>` : ""}`;
  $("go").textContent = day ? t("Go on: {name}", { name: t(day.name) }) : t("Play: {name}", { name: t(now.name) });
  $("go").onclick = () => start(now.id);
  $("maps").innerHTML = maps
    .map((m, i) => {
      const at = days.of(save, m.id)?.kept.t;
      return `<button data-id="${m.id}" ${open(i) ? "" : "disabled"}><canvas width="184" height="184"></canvas><h2>${t(m.name)}</h2><p>${open(i) ? t(m.text) : t("First build the village before this one.")}${at !== undefined ? ` <strong>${t("Go on at {time}.", { time: mmss(at) })}</strong>` : ""}</p><span class="st">${starRow(save.done[m.id] ?? 0)}${save.best[m.id] ? `<i>${figures(mmss(save.best[m.id]))}</i>` : ""}</span></button>`;
    })
    .join("");
  tellUpdated(save, $("maps"));
  $("maps")
    .querySelectorAll("button")
    .forEach((b, i) => {
      small(b.querySelector("canvas")!, maps[i], !!save.done[maps[i].id]);
      b.onclick = () => start(maps[i].id);
    });
};
/** So many maps there were at first, and later. */
const OLD = [4, 10];
/** A map as a small picture: forest, or the village. */
const small = (c: HTMLCanvasElement, m: R.Chart, village: boolean) => {
  const w = R.begin(m);
  const o = memo();
  o.empty = true;
  if (village) {
    const all = R.finished(m);
    w.s.done = all.s.done;
    w.s.houses = all.s.houses;
    o.glow = 1;
  }
  w.s.t = village ? R.DAY + R.DUSK * 0.6 : 5;
  const k = 184 / Math.min(w.w, w.h) / 1;
  draw(c.getContext("2d")!, w, { x: w.w / 2, y: w.h / 2, k, w: 184, h: 184, dpr: 1 }, o, 1);
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const pause = () => {
  if (mode !== "play" || W.s.over) return;
  keepDay();
  mode = "pause";
  stick = null;
  keys.clear();
  const c = W.c,
    makes = R.GOODS.filter(
      (k) =>
        k === "log" ||
        (k === "fish"
          ? W.s.holes.length
          : c.signs.some((q) => q.build && R.MAKES[q.build]?.to === k) ||
            W.s.houses.some((q) => R.MAKES[q.kind]?.to === k)),
    );
  card(
    `<h2>${t(c.name)}</h2><p>${t("Three stars: a village in {three}. Two: in {two}.", { three: mmss(c.par[0]), two: mmss(c.par[1]) })}</p>${asked(c, W)}<p><b>${t("What people pay")}</b></p><ul class="goods" aria-label="${t("What people pay")}">${makes.map((k) => `<li><canvas width="72" height="60" data-k="${k}"></canvas>${figures(R.PRICE[k])}</li>`).join("")}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Maps")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  for (const q of $("card").querySelectorAll<HTMLCanvasElement>("canvas[data-k]")) {
    const p = q.getContext("2d")!;
    p.setTransform(2.3, 0, 0, 2.3, 36, 32);
    A.good(p, q.dataset.k as R.Good, 0, 0);
  }
  icons();
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(c.id, true);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const AD = [
  {
    cap: "Only 1% can carry wood!",
    then: "WHYYY??",
    load: Array(26).fill("log") as R.Good[],
    to: [
      [7.5, 9.5],
      [8.5, 9.5],
    ],
  },
  {
    cap: "SO EASY! Watch me!",
    then: "FREE LUNCH!!",
    load: Array(22).fill("fish") as R.Good[],
    to: [
      [4.5, 7.5],
      [8.5, 7.5],
    ],
  },
];
const adScene = () => {
  const a = AD[adStep];
  setUp(R.begin(stage, 3));
  W.s.t = R.DAY + R.DUSK + 1;
  W.s.hero.x = 2.6;
  W.s.hero.y = 9.5;
  W.s.hero.load = [...a.load];
  W.s.bears = [{ id: 1, x: 8.7, y: a.to[1][1], vx: 0, vy: 0, mood: "prowl", t: 9, ate: 0, den: 0, path: [], goal: "" }];
  M.face.b1 = { f: -1, back: false };
  adT = 0;
  $("cap").textContent = t(a.cap);
  lookAt(6, 8.5, 1);
};
const startAd = () => {
  mode = "ad";
  adStep = 0;
  adScene();
  only("ad");
};
const adWalk = (): [number, number] => {
  const a = AD[adStep],
    h = W.s.hero;
  if (adT >= 100) {
    /* the bear has all the time in the world */
    h.dizzy = 1;
    Object.assign(W.s.bears[0], { mood: "eat", t: 1 });
  }
  if (adT < 1 || adT >= 100 || !h.load.length) return [0, 0];
  const [x, y] = Math.abs(h.y - a.to[0][1]) > 0.15 ? [a.to[0][0], a.to[0][1]] : a.to[1],
    d = Math.hypot(x - h.x, y - h.y);
  /* straight into the bear, of course */
  if (d < 1.15) W.s.bears[0].t = 0;
  return [((x - h.x) / (d || 1)) * 0.62, ((y - h.y) / (d || 1)) * 0.62];
};
const adTick = (dt: number) => {
  adT += dt;
  if (!W.s.hero.load.length && $("cap").textContent !== t(AD[adStep].then)) {
    $("cap").textContent = t(AD[adStep].then);
    adT = 100;
  }
  if (adT > 102.6) {
    adStep++;
    if (AD[adStep]) adScene();
    else yourTurn();
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "pause";
  stick = null;
  hint = "";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Drag to walk, stand next to a tree to chop it, carry the wood to the road and sell it. The rest of the forest is waiting.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Maps")}</button></div>`,
  );
  $("st").onclick = () => start(maps[0].id);
  $("lv").onclick = () => {
    mode = "menu";
    menu();
  };
};

/* ---------- input ---------- */
const REACH = 46;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || stick) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  cv.setPointerCapture?.(e.pointerId);
});
addEventListener("pointermove", (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x,
    dy = e.clientY - stick.y;
  const d = Math.hypot(dx, dy),
    far = REACH * 1.25;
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
  if (stick && e.pointerId === stick.id) stick = null;
};
addEventListener("pointerup", let_go);
addEventListener("pointercancel", let_go);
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
    if (mode === "play") pause();
    else if (mode === "pause" && W.c.id !== "ad") resume();
    else if (mode === "end") menu();
    return;
  }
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
    if (d < 7) return [0, 0];
    const v = Math.min(1, (d - 4) / (REACH - 12));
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
addEventListener("resize", () => {
  size();
  lookAt(W.s.hero.x, W.s.hero.y, 1);
});
addEventListener("pagehide", keepDay);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    keepDay();
    pause();
  }
});

/* ---------- a word at the right moment ---------- */
/** Standing at forest that can't be chopped: why not, and the sign that opens it. */
const closed = () => (shut && shutT >= 0.7 ? R.whyShut(W, shut) : null);
/** He came to chop: no full back, nothing to pay or to sell, and he goes nowhere. */
const atForest = (dt: number) => {
  const { s } = W,
    h = s.hero,
    busy =
      h.load.length >= R.cap(W) ||
      h.dizzy > 0 ||
      Math.hypot(h.vx, h.vy) > 0.6 ||
      s.houses.some((q) => R.near(q, h.x, h.y)) ||
      R.signsNow(W).some((q) => R.onSign(W, q.id, h.x, h.y)),
    at = mode === "play" && going && !busy ? R.shutAt(W) : "";
  shutT = at && at === shut ? shutT + dt : 0;
  shut = at;
};
const say = (): string => {
  if (mode !== "play") return "";
  const { s } = W,
    i = maps.indexOf(W.c),
    h = s.hero,
    room = R.cap(W);
  if (!i && !s.done.length) {
    if (R.signsNow(W).some((q) => s.coins >= q.price - (s.paid[q.id] ?? 0)))
      return t("Stand still on the glowing sign to pay for it.");
    if (h.load.length >= room) return t("Your back is full. Carry it to the counter at the road.");
    if (R.near(R.shopOf(s), h.x, h.y) && (h.load.length || s.plate)) return t("Stand still, and people buy.");
    if (closed()) return closed()!.word;
    if (s.t < 45) return h.load.length ? t("Fill your back.") : t("Drag to walk. Next to a tree you chop by yourself.");
    return "";
  }
  if (i > 1 || s.t > R.ROUND) {
    const q = R.signsNow(W).find((q) => R.asks(q) && R.onSign(W, q.id, h.x, h.y)),
      want = q && R.asks(q)![0];
    if (want && !h.load.includes(want))
      return want === "plank"
        ? t("This sign wants planks. The saw makes them.")
        : t("This sign wants logs, not coins.");
    const at = s.houses.find((q) => R.near(q, h.x, h.y));
    if (W.c.sledge && at?.kind === "shop" && !s.plate && !R.sledgeAt(W))
      return t("Only the sledge comes here. At dusk it buys all that lies on the counter.");
    if (at?.eats && !at.has.fish && !h.load.includes("fish")) return t("Nobody works hungry. Bring fish here.");
    if (at?.kind === "float" && !at.has.log && !h.load.includes("log")) return t("Logs from here swim to the mill.");
    if (at?.kind === "mill" && !at.has.log && !at.out && !h.load.includes("log"))
      return t("The mill makes planks of logs.");
    if (R.snowedIn(W) && R.near(R.shopOf(s), h.x, h.y)) return t("Nobody comes while the snow lies on the road.");
    return closed()?.word ?? "";
  }
  const u = s.t % R.ROUND,
    wild = s.dens.some((d) => !d.shut && R.openAt(W, d.x, d.y));
  if (wild && u > R.DAY - 12 && u < R.DAY + R.DUSK)
    return s.houses.some((q) => q.kind === "fire" && q.has.log > 1)
      ? t("The fire will burn. Bears stay out of its light.")
      : t("Bears come at night. Put logs on the fire: they stay out of its light.");
  if (s.bears.some((b) => b.mood === "prowl"))
    return h.load.length
      ? t("The bear wants what is on your back. Into the light!")
      : t("Empty hands? Run at the bear and it runs away.");
  return closed()?.word ?? "";
};

/* ---------- drawing ---------- */
const over = (g: CanvasRenderingContext2D) => {
  const U = A.U,
    h = W.s.hero;
  for (const f of flies) {
    const u = f.t / 0.26,
      top = h.load.reduce((a, k) => a + A.HIGH[k] * 0.86, 0),
      [x, y] = f.to === "hero" ? [h.x, h.y - (20 + top) / U] : f.to;
    A.good(g, f.good, mix(f.x, x, u) * U, (mix(f.y, y, u) - Math.sin(u * Math.PI) * 0.8) * U, 0.95, u * 2.6);
  }
};
const say_so = (g: CanvasRenderingContext2D) => {
  const U = A.U;
  if (mode === "play") {
    /* what the nearest sign is for */
    const h = W.s.hero,
      q = R.signsNow(W)
        .map((q) => ({ q, d: Math.hypot(W.spots[q.id][0] + 0.5 - h.x, W.spots[q.id][1] + 0.5 - h.y) }))
        .sort((a, b) => a.d - b.d)[0];
    if (q && q.d < 1.9) {
      const [x, y] = W.spots[q.q.id],
        name = t(q.q.name),
        size = Math.max(16, (15 * U) / V.k);
      g.font = `800 ${size}px 'Baloo 2'`;
      const wide = (g.measureText(name).width / 2 + 8) / U,
        half = V.w / 2 / V.k;
      words(g, name, clamp(x + 0.5, V.x - half + wide, V.x + half - wide) * U, (y + 1.55) * U, size, "#fff", 5);
      const other = W.c.signs.find((o) => o.id === q.q.or);
      if (other) {
        const small = size * 0.86,
          or = t("or {name}", { name: t(other.name) });
        g.font = `800 ${small}px 'Baloo 2'`;
        const w2 = (g.measureText(or).width / 2 + 8) / U;
        words(
          g,
          or,
          clamp(x + 0.5, V.x - half + w2, V.x + half - w2) * U,
          (y + 1.55) * U + size * 1.05,
          small,
          "#ffd9e2",
          5,
        );
      }
      g.globalAlpha = 1;
    }
  }
  for (const f of floats) {
    if (f.w === "coin") {
      const [x, y] = f.c.split(",").map(Number),
        u = Math.min(1, f.t / 0.3);
      if (u < 1) A.coin(g, mix(f.x, x + 0.5, u) * U, (mix(f.y, y + 0.5, u) - Math.sin(u * Math.PI)) * U, 6);
      continue;
    }
    g.globalAlpha = clamp((1.5 - f.t) * 3, 0, 1);
    const k = Math.min(1, f.t * 7);
    words(g, f.w, f.x * U, (f.y - f.t * 0.7) * U, f.s * (0.6 + 0.4 * k), f.c, 5);
    g.globalAlpha = 1;
  }
};
/** Something that matters and can't be seen: a small bubble at the edge. */
const edge = (x: number, y: number, c: string, icon: (x: number, y: number) => void) => {
  const X = (x - V.x) * V.k,
    Y = (y - V.y) * V.k,
    w = V.w / 2 - 30,
    top = V.h / 2 - 84,
    low = V.h / 2 - (hint ? 100 : 40);
  if (Math.abs(X) < w + 12 && Y > -top - 6 && Y < low + 12) return;
  const k = Math.min(w / Math.abs(X || 1), Y < 0 ? top / -Y : low / (Y || 1)),
    px = V.w / 2 + X * k,
    py = V.h / 2 + Y * k,
    a = Math.atan2(Y, X);
  g.save();
  g.translate(px, py);
  g.rotate(a);
  g.beginPath();
  g.moveTo(26, 0);
  g.lineTo(13, -9);
  g.lineTo(13, 9);
  g.closePath();
  done(g, c, 2);
  g.restore();
  oval(g, px, py, 17);
  done(g, c, 2.4);
  icon(px, py);
};
const paint = () => {
  const jolt = still ? 0 : shake * 7;
  V.x += (Math.sin(time * 71) * jolt) / V.k;
  draw(g, W, V, M, time, (g) => {
    over(g);
    bits.draw(g, 0);
  });
  g.setTransform(
    (V.k * V.dpr) / A.U,
    0,
    0,
    (V.k * V.dpr) / A.U,
    (V.w / 2 - V.x * V.k) * V.dpr,
    (V.h / 2 - V.y * V.k) * V.dpr,
  );
  say_so(g);
  if (morning && wipe > 0.001) {
    g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    g.save();
    g.beginPath();
    g.rect(0, 0, V.w * wipe, V.h);
    g.clip();
    draw(g, morning, V, dawnM, time);
    g.restore();
    if (wipe < 0.999) {
      g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
      line(g, [V.w * wipe, 0, V.w * wipe, V.h], C.cream, 5);
    }
  }
  V.x -= (Math.sin(time * 71) * jolt) / V.k;
  g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  g.fillStyle = "rgba(255,255,255,.8)";
  for (const f of flakes) {
    const x = (((f.x * V.w - V.x * V.k * 0.9 + Math.sin(time + f.y * 9) * 14) % V.w) + V.w) % V.w,
      y = (((f.y * V.h + time * 42 * f.v - V.y * V.k * 0.9) % V.h) + V.h) % V.h;
    oval(g, x, y, 1.1 + f.v);
    g.fill();
  }
  if (mode === "play") {
    const { s } = W;
    for (const b of s.bears)
      if (b.mood !== "home")
        edge(b.x, b.y - 0.5, "#ff9d86", (x, y) => {
          g.fillStyle = C.ink;
          oval(g, x, y + 3, 6, 5);
          g.fill();
          for (const i of [-1, 0, 1]) {
            oval(g, x + i * 6, y - 5 + Math.abs(i) * 2, 2.4, 3);
            g.fill();
          }
        });
    const can = R.signsNow(W)
      .filter((q) => !R.asks(q) && s.coins >= q.price - (s.paid[q.id] ?? 0))
      .sort(
        (a, b) =>
          Math.hypot(W.spots[a.id][0] - s.hero.x, W.spots[a.id][1] - s.hero.y) -
          Math.hypot(W.spots[b.id][0] - s.hero.x, W.spots[b.id][1] - s.hero.y),
      )[0];
    const call = M.call && W.c.signs.find((q) => q.id === M.call);
    if (call)
      edge(W.spots[call.id][0] + 0.5, W.spots[call.id][1] + 0.5, C.cream, (x, y) => {
        g.save();
        g.translate(x, y);
        g.scale(0.62, 0.62);
        A.icon(g, iconOf(call), 0, 0);
        g.restore();
      });
    if (can && can !== call)
      edge(W.spots[can.id][0] + 0.5, W.spots[can.id][1] + 0.5, C.cream, (x, y) => A.coin(g, x, y, 8));
  }
  const st = mode === "ad" && adT > 0.6 && adT < 50 ? { x: V.w / 2, y: V.h * 0.8, dx: 34, dy: 0 } : stick;
  if (st && (mode === "play" || mode === "ad")) {
    g.globalAlpha = 0.55;
    oval(g, st.x, st.y, REACH + 6);
    g.strokeStyle = "#fff";
    g.lineWidth = 4;
    g.stroke();
    oval(g, st.x + st.dx, st.y + st.dy, 20);
    g.fillStyle = "#fff";
    g.fill();
    g.globalAlpha = 1;
  }
};
const hud = () => {
  const s = W.s;
  shown = Math.abs(s.coins - shown) < 1 ? s.coins : mix(shown, s.coins, 0.25);
  const put = (id: string, v: string) => {
    const e = $(id);
    if (e.textContent !== v) e.textContent = v;
  };
  put("coins", figures(Math.round(shown)));
  put("clock", figures(mmss(s.t)));
  const u = s.t % R.ROUND,
    dark = u >= R.DAY + R.DUSK,
    part = dark ? (u - R.DAY - R.DUSK) / R.NIGHT : u / (R.DAY + R.DUSK);
  $("day").classList.toggle("dark", dark);
  $("day")
    .querySelector(".part")!
    .setAttribute("stroke-dasharray", `${((1 - part) * 56.55).toFixed(1)} 60`);
  $("disc").setAttribute("d", dark ? "M15 7.500a5 5 0 1 0 2 7 5.500 5.500 0 0 1-2-7z" : "M12 8a4 4 0 1 0 .01 0z");
};

/* ---------- loop ---------- */
const moves = (dt: number) => {
  const { s } = W,
    h = s.hero;
  for (const [id, b, k] of [
    ["hero", h, 1],
    ...s.helpers.map((q) => [q.id, q, 1]),
    ...s.bears.map((b) => ["b" + b.id, b, 0.8]),
  ] as [string, { vx: number; vy: number }, number][]) {
    const v = Math.hypot(b.vx, b.vy);
    if (v < 0.3) {
      M.walk[id] = 0;
      continue;
    }
    M.walk[id] = (M.walk[id] || 0.01) + v * dt * 3.9 * k;
    const f = (M.face[id] ??= { f: 1, back: false });
    if (Math.abs(b.vx) > 0.5) f.f = b.vx > 0 ? 1 : -1;
    f.back = b.vy < -0.6 && -b.vy > Math.abs(b.vx) * 0.9;
  }
  /* the pile sways behind what the feet do */
  const pull = clamp(-h.vx * 0.42, -2, 2);
  M.swayV += ((pull - M.sway) * 70 - M.swayV * 7) * dt;
  M.sway = clamp(M.sway + M.swayV * dt, -3.2, 3.2);
  since += Math.hypot(h.vx, h.vy) * dt;
  if (since > 0.62) {
    since = 0;
    M.prints.push({ x: h.x + (M.prints.length % 2 ? 0.12 : -0.12), y: h.y + 0.12, t: 0 });
    if (mode === "play") play("step");
  }
};
const tick = (dt: number) => {
  if (mode !== "pause") time += dt;
  if (mode === "play" || mode === "ad") {
    if (mode === "ad" || Math.hypot(...wish())) going = true;
    acc = going ? Math.min(acc + dt, 0.25) : 0;
    while (acc >= R.DT) {
      acc -= R.DT;
      R.step(W, ...(mode === "ad" ? adWalk() : wish()));
      const all = W.s.events.splice(0);
      for (const e of all) happened(e);
      if (mode !== "play" && mode !== "ad") break;
    }
  }
  if (mode === "ad") adTick(dt);
  if (mode !== "pause" && mode !== "menu") {
    moves(mode === "end" ? 0 : dt);
    M.swing = Math.max(0, M.swing - dt * 3.4);
    M.glad = mode === "end" ? 1 : Math.max(0, M.glad - dt);
    shake = Math.max(0, shake - dt * 1.6);
    for (const k in M.shake) if ((M.shake[k] -= dt) <= 0) delete M.shake[k];
    for (const f of M.fresh) f.t += dt;
    M.fresh = M.fresh.filter((f) => f.t < 6);
    for (const p of M.prints) p.t += dt;
    M.prints = M.prints.filter((p) => p.t < 9);
    for (const f of flies) f.t += dt;
    flies = flies.filter((f) => f.t < 0.26);
    for (const f of floats) f.t += dt;
    floats = floats.filter((f) => f.t < 1.5);
  }
  if (mode === "play") {
    const h = W.s.hero;
    lookAt(h.x + h.vx * 0.22, h.y - 0.4 + h.vy * 0.22, 1 - Math.exp(-dt * 5));
    hud();
  }
  if (mode === "end") {
    const was = endT;
    endT += dt;
    const last = W.spots[W.c.signs.find((q) => q.last)!.id],
      /* first the whole screen, then what the card leaves free */
      card = $("end"),
      side = V.h < 540 && V.w > 640,
      cw = card.hidden || !side ? 0 : card.offsetWidth + 14,
      ch = card.hidden || side ? 0 : card.offsetHeight + 14,
      far = Math.min((V.w - cw) / (W.w + 0.4), (V.h - ch) / (W.h + 0.6)),
      u = clamp((endT - 1.6) / 2.6, 0, 1),
      e = u * u * (3 - 2 * u),
      soft = 1 - Math.exp(-dt * 6);
    M.glow = clamp((endT - 0.5) / 1.1, 0, 1);
    V.k = endT < 4.3 ? mix(near(), Math.min(near(), far), e) : mix(V.k, Math.min(near(), far), soft);
    V.x = mix(V.x, mix(last[0] + 0.5, W.w / 2 + cw / 2 / V.k, e), soft);
    V.y = mix(V.y, mix(last[1] - 0.6, W.h / 2 + ch / 2 / V.k, e), soft);
    if (was < 4.4 && endT >= 4.4) wipe = wipeTo = 1;
    if (was < 6.2 && endT >= 6.2) wipeTo = 0;
    if (was < 7.4 && endT >= 7.4) endCard();
    if (endT > 1.4 && Math.random() < dt * 2.4 && !still)
      bits.burst(
        (2 + Math.random() * (W.w - 4)) * A.U,
        (1 + Math.random() * W.h * 0.7) * A.U,
        26,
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
    wipe = wipeTo > wipe ? Math.min(wipeTo, wipe + dt * 1.1) : Math.max(wipeTo, wipe - dt * 1.1);
  }
  air.on = mode !== "pause" && !document.hidden;
  air.night = mode === "menu" ? 0 : R.nightOf(W.s.t);
  if (mode !== "pause") atForest(dt);
  hint = say();
  /* it only blinks while the words are there */
  M.call = hint && hint === closed()?.word ? closed()!.sign?.id : undefined;
  const e = $("say");
  if (e.textContent !== hint) e.textContent = hint;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") {
    if (mode !== "pause") bits.draw(sink, dt);
    paint();
  }
  if (mode === "play" && Math.floor(time / 8) !== Math.floor((time - dt) / 8)) keepDay();
};
/* the particles move here, and are drawn between the things and the night */
const sink = document.createElement("canvas").getContext("2d")!;
const boot = async () => {
  save = saved("glade", save);
  if (save.day && !maps.some((m) => m.id === save.day!.map)) save.day = null;
  await fonts();
  size();
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "pause" && W.c.id !== "ad") resume();
    else if (mode === "play" && !W.s.over) pause();
    else menu();
    return true;
  },
  glade: {
    get world() {
      return W;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    view: V,
    draw,
    memo: () => M,
    start,
    menu,
    tick,
    maps,
    rules: R,
  },
});
boot();
