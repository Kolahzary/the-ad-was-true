// The sushi belt: a tap sends a plate onto the belt. Here are the steps between two taps, the cards and the weeks.
import { dayNow, wonDay } from "../../../shared/day";
import { $, fonts, frames, keep, leaving, makeBits, saved, settle, show, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { bar, kitchenFor, layout, rowAt, rowUnder, seatOf, track, whoOf, type Shown, type View } from "./bar";
import { curve, type G } from "./brush";
import { NAME, RIM } from "./dishes";
import { chapters, nights, todayOf, type Night } from "./evenings";
import * as R from "./rules";
import { play, wake } from "./sound";
import { THE_END } from "./weeks";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause";
interface Save {
  /** 1: everybody is full, 2: without ever going back. */
  done: Record<string, number>;
  seen: boolean;
  today: { day: number; row: number };
}
interface Fly {
  dish: R.Dish;
  from: [number, number];
  to: () => [number, number];
  t: number;
  long: number;
  small: boolean;
  end: () => void;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  night: Night = nights[0],
  e: R.Evening = night.e,
  /** How it is, and how it looks at this moment. */
  s: R.State = R.begin(e),
  d: R.State = s,
  steps: R.Step[] = [],
  turn = 0,
  hold = 0,
  flies: Fly[] = [],
  past: R.State[] = [],
  /** A row that was tapped while the belt still turned. */
  after = -1,
  mode: Mode = "menu",
  time = 0,
  bite: number[] = [],
  slide: number[] = [],
  busy = 0,
  mood: Shown["mood"] = "calm",
  tip = -1,
  wentBack = false,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  wait = 0,
  pending: (() => void) | null = null,
  adT = 0,
  adStep = 0,
  adWay: number[] = [],
  finger: [number, number] | null = null,
  who = whoOf(e, "a1");
const store = () => keep("belt", JSON.stringify(save)),
  bits = makeBits(),
  isToday = () => night.id === "today",
  moving = () => steps.length > 0 || flies.length > 0;

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  screen_ = { w: 1, h: 1, dpr: 1 };
let v: View;
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  screen_.dpr = between.dots();
  screen_.w = innerWidth;
  screen_.h = innerHeight;
  cv.width = Math.round(screen_.w * screen_.dpr);
  cv.height = Math.round(screen_.h * screen_.dpr);
  const flat = innerHeight < 540 && innerWidth > innerHeight,
    left = flat ? Math.round(screen_.w * (screen_.w < 600 ? 0.56 : 0.59)) : 0,
    { w, h } = screen_,
    sat = px("--sat"),
    sab = px("--sab"),
    body = document.body;
  body.classList.toggle("flat", flat);
  body.style.setProperty("--left", `${left}px`);
  if (mode === "menu") return;
  if (flat) {
    const top = sat + (mode === "ad" ? 150 : 180);
    v = layout(
      e,
      { x: 0, y: sat, w: left - 4, h: h - sat - 4 },
      { x: left + 6, y: top, w: w - left - 10, h: h - top - 6 - sab },
    );
  } else {
    const wide = Math.min(w, 620),
      top = sat + (mode === "ad" ? 118 : 54),
      kitchen = Math.min(kitchenFor(e, w, h), (h - top) * 0.4),
      line = mode === "ad" ? 12 : 64;
    body.style.setProperty("--line", `${Math.round(kitchen + sab + 14)}px`);
    v = layout(
      e,
      { x: 0, y: top, w, h: h - top - kitchen - line - sab - 10 },
      { x: (w - wide) / 2, y: h - kitchen - sab - 4, w: wide, h: kitchen },
    );
  }
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const say = (w: string) => {
  if ($("say").textContent !== w) $("say").textContent = w;
};
const buttons = () => {
  ($("back") as HTMLButtonElement).disabled = !past.length;
};

/* ---------- an evening ---------- */
/** What is new, one thing at a time. */
const FIRST: Record<string, string> = {
  a1: "Tap a row. Its front plate jumps onto the belt.",
  a2: "What nobody wants stays on its tray. No free tray is the end.",
  a3: "The big one in a bubble is wanted now, the small ones later.",
  b1: "The pause sign: eats only when the guest before has had more.",
  c1: "A child takes every red plate: tuna and roe.",
  d1: "The twins take any plate that comes, and then the same again.",
  e1: "The cat takes any fish: salmon, tuna, shrimp and eel.",
  g1: "The parrot wants only what was eaten last on the stool before him.",
  h1: "Whoever is full gets up. Then the one in the yellow line sits down.",
};
const RULE: Record<R.Kind, string> = {
  plain: "Eats what is in the bubble, in that order. The big one is next.",
  polite: "Never first: eats only when the guest before has had more.",
  child: "Takes every red plate that comes by, tuna and roe.",
  pair: "Take any plate that comes, and then only the very same again.",
  cat: "Takes any fish that comes by: salmon, tuna, shrimp, eel.",
  parrot: "Takes only what was eaten last on the stool before him.",
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  night = id === "today" ? todayOf(day) : nights.find((n) => n.id === id)!;
  open(night.e, id === "today" ? `day${day}` : id);
  mode = "play";
  only("hud", "panel");
  $("name").textContent = t(night.name);
  $("sub").textContent = isToday()
    ? t("Evening of the day")
    : t("Evening {n} of {all}", { n: nights.indexOf(night) + 1, all: nights.length });
  say(t(FIRST[id] ?? night.before));
  buttons();
  size();
  between.played(
    isToday() ? t("The evening of the day") : `${figures(nights.indexOf(night) + 1)}${t(", ")}${t(night.name)}`,
    night.id,
  );
};
const open = (x: R.Evening, id: string) => {
  e = x;
  who = whoOf(e, id, id === "ad" ? [] : night.cast);
  past = [];
  wentBack = false;
  bits.clear();
  pending = null;
  finger = null;
  set(R.begin(e));
};
/** Shows a state at once. */
const set = (x: R.State) => {
  s = x;
  d = R.copy(x);
  steps = [];
  flies = [];
  after = tip = -1;
  turn = hold = 0;
  mood = "calm";
  bite = e.guests.map(() => 9);
  slide = e.rows.map(() => 0);
};
const trayAt = (t: number): [number, number] => {
  const [x, y] = track(v, (R.placeOf(e, d, t) + turn) / R.ROUND);
  return [x, y - 6 * v.k];
};
const tap = (row: number) => {
  if ((mode !== "play" && mode !== "ad") || row < 0 || pending) return;
  if (moving()) {
    after = row;
    return;
  }
  const out: R.Step[] = [],
    q = R.put(e, s, row, out);
  if (!q) {
    if (mode === "play") play("no");
    return;
  }
  past.push(s);
  s = q;
  steps = out;
  tip = -1;
  busy = 0.5;
  buttons();
  if (mode === "play") say("");
  if (still) finish();
};
/** Everything at once, for those who don't want things to move. */
const finish = () => {
  d = R.copy(s);
  for (const f of flies) f.t = f.long;
  steps = [];
  flies = [];
  turn = 0;
  settled();
};
const step = () => {
  const x = steps.shift();
  if (!x) return;
  if (x.kind === "turn") {
    d.at = (d.at + 1) % R.ROUND;
  } else if (x.kind === "put") {
    const [px, py] = rowAt(v, x.row, 0);
    d.gone[x.row]++;
    slide[x.row] = 1;
    hold = 0.24;
    play("put");
    flies.push({
      dish: x.dish,
      from: [px, py],
      to: () => trayAt(x.tray),
      t: 0,
      long: 0.24,
      small: false,
      end: () => (d.on[x.tray] = x.dish),
    });
  } else {
    const from = trayAt(x.tray),
      i = x.guest;
    d.on[x.tray] = null;
    hold = 0.1;
    flies.push({
      dish: x.dish,
      from,
      to: () => seatOf(e, v, i),
      t: 0,
      long: 0.26,
      small: true,
      end: () => {
        d.ate[i].push(x.dish);
        bite[i] = 0;
        const ready = R.full(e.guests[i], d.ate[i]),
          [a, b] = seatOf(e, v, i);
        play(ready ? "full" : who[i] === "cat" ? "meow" : who[i] === "parrot" ? "squawk" : "eat");
        bits.burst(a, b, ready ? 12 : 5, [RIM[x.dish], "#fff", "#ffd23f"], ready ? 120 : 70, 240, 3, 0.6, 1);
      },
    });
  }
};
const settled = () => {
  d = R.copy(s);
  if (mode === "ad") return;
  if (R.won(e, s)) return won();
  if (R.lost(e, s)) return lost();
  if (after >= 0) {
    const r = after;
    after = -1;
    tap(r);
    return;
  }
  const on = s.on.filter(Boolean).length;
  if (!$("say").textContent)
    say(
      t(
        on === e.trays - 1
          ? "Only one tray is free now."
          : on
            ? "Nobody wants that yet. It stays on the belt."
            : "Which row next?",
      ),
    );
};
const back = (n = 1) => {
  if ((mode !== "play" && mode !== "over") || !past.length) return;
  pending = null;
  /* a tap on Back while the belt turns takes that plate back as well */
  set(past.splice(-n)[0]);
  wentBack = true;
  mode = "play";
  only("hud", "panel");
  play("back");
  say(t(n > 1 ? "{n} plates back. From here it can still work out." : "One plate back.", { n }));
  buttons();
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  c.classList.toggle("rules", html.includes("<ul>"));
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
/** Who is still hungry, when the kitchen has nothing left. */
const waiting = () => {
  const i = e.guests.findIndex((x, n) => R.sits(e, s, n) && !R.full(x, s.ate[n])),
    x = e.guests[i],
    ate = s.ate[i];
  return x.kind === "cat"
    ? t("No plate is left to send, and the cat still waits for a fish.")
    : x.kind === "child"
      ? t("No plate is left to send, and the child still waits for something red.")
      : x.kind === "pair"
        ? ate.length % 2
          ? t("No plate is left to send, and the twins still wait for one more plate of {dish}.", {
              dish: t(NAME[ate[ate.length - 1]]),
            })
          : t("No plate is left to send, and the twins still wait for two of the same.")
        : x.kind === "parrot"
          ? t("No plate is left to send, and the parrot still waits for what was eaten next to him.")
          : t("No plate is left to send, and somebody still waits for {dish}.", { dish: t(NAME[x.want[ate.length]]) });
};
const lost = () => {
  const empty = s.on.includes(null);
  mode = "over";
  say(t("Nobody wants any of these."));
  mood = "sad";
  play("lost");
  between.lost();
  wait = 0.9;
  pending = () => {
    const n = R.wrongFor(e, past),
      /* with the very first plate: then a new start is the same, and nothing was taken back */
      all = n === past.length;
    card(
      `<h2>${t(empty ? "The kitchen is empty" : "The belt is full")}</h2><p>${empty ? waiting() : t("Every tray is taken, and nobody wants what is on them. Now it goes round and round.")}</p>${n > 1 ? `<p>${t(all ? "It could no longer work out after the very first plate." : "{n} plates ago it could still work out.", { n })}</p>` : ""}<button class="go" id="${all ? "ag" : "bk"}">${t(all ? "Start again" : n === 1 ? "One plate back" : "{n} plates back", { n })}</button><div class="two">${all ? "" : `<button id="ag">${t("Start again")}</button>`}<button id="lv">${t("The weeks")}</button></div>`,
      true,
    );
    if (!all) $("bk").onclick = () => back(n);
    $("ag").onclick = () => start(night.id);
    $("lv").onclick = menu;
    settle($("card"));
  };
};
const keepIt = () => {
  if (isToday()) wonDay(save.today, day);
  else {
    save.done[night.id] = Math.max(save.done[night.id] || 0, wentBack ? 1 : 2);
    markWon(save, night.id);
  }
  store();
};
/** The last plate may still be on its way, or be the next one: leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode !== "play" && mode !== "pause") return;
  if (R.won(e, (after >= 0 && R.put(e, s, after)) || s)) keepIt();
};
leaving(keepWin);
const won = () => {
  mode = "over";
  say(t("Not one plate is left!"));
  mood = "glad";
  play("won");
  for (let i = 0; i < e.guests.length; i++) {
    const [x, y] = seatOf(e, v, i);
    bits.burst(x, y, 14, ["#ffd23f", "#fff", "#7fc48a", "#ff8a7a"], 170, 260, 4, 0.9, 1);
  }
  keepIt();
  let more = wentBack ? "" : ` ${t("And you never had to take a plate back!")}`;
  if (isToday())
    more += ` ${t(save.today.row > 1 ? "{n} days in a row." : "Tomorrow there is another one.", { n: save.today.row })}`;
  const i = nights.indexOf(night),
    to = nights.slice(i + 1).find((n) => !save.done[n.id]) ?? nights[i + 1],
    last = isToday() || !to,
    ended = !isToday() && nights.every((n) => save.done[n.id]);
  wait = 1.5;
  pending = () => {
    card(
      `<h2>${t("Everybody is full!")}</h2><p>${t(night.after)}</p><p class="n"><b>${t("The belt is empty.")}</b>${more}</p>${ended ? `<p>${t(THE_END)}</p>` : ""}<button class="go" id="nx">${t(last ? "The weeks" : "Next evening")}</button><div class="two"><button id="ag">${t("Again")}</button>${last ? "" : `<button id="lv">${t("The weeks")}</button>`}</div>`,
      true,
    );
    $("nx").onclick = () => (last ? menu() : start(to.id));
    $("ag").onclick = () => start(night.id);
    if (!last) $("lv").onclick = menu;
    settle($("card"));
  };
};
const hint = () => {
  if (mode !== "play" || moving()) return;
  const w = R.wayFrom(e, s);
  if (!w) {
    const n = R.wrongFor(e, past);
    say(
      t(
        n === 1
          ? "It can't work out from here. Take one plate back."
          : n === past.length
            ? "It can't work out from here. Take all {n} plates back."
            : "It can't work out from here. Take {n} plates back.",
        { n },
      ),
    );
    play("no");
    return;
  }
  tip = w[0];
  play("hint");
  say(t("Now the {dish}, from row {n}.", { dish: t(NAME[e.rows[tip][s.gone[tip]]]), n: tip + 1 }));
};

/* ---------- the weeks ---------- */
/** Two evenings ahead of the finished ones are open. */
const isOpen = (i: number) => i <= nights.filter((n) => save.done[n.id]).length + 2;
const menu = () => {
  keepWin();
  pending = null;
  mode = "menu";
  only("menu");
  const n = nights.filter((x) => save.done[x.id]).length,
    to = nights.find((x, i) => !save.done[x.id] && isOpen(i)) ?? nights.find((x) => save.done[x.id] !== 2) ?? nights[0],
    q = dayNow();
  $("total").innerHTML = t("<b>{n}</b> of {all} evenings", { n, all: nights.length });
  $("go").textContent = t(!n ? "Open the bar" : n === nights.length ? "Once more" : "Next evening");
  $("go").onclick = () => start(to.id);
  $("day").textContent =
    save.today.day === q
      ? t(save.today.row > 1 ? "Everybody is full. {n} days in a row" : "Everybody is full. A new one tomorrow", {
          n: save.today.row,
        })
      : save.today.day === q - 1 && save.today.row
        ? t(save.today.row > 1 ? "{n} days in a row so far" : "{n} day in a row so far", { n: save.today.row })
        : t("The same for everybody");
  $("weeks").innerHTML = chapters
    .map((c) => {
      const i = nights.indexOf(c.nights[0]),
        ok = isOpen(i);
      return `<section${ok ? "" : ' class="shut"'}><h2>${t(c.title)}</h2><p>${ok ? t(c.blurb) : t("Not yet.")}</p><div class="row">${c.nights
        .map((x, k) => {
          const on = save.done[x.id];
          return `<button data-id="${x.id}"${isOpen(i + k) ? "" : " disabled"} class="${on ? "full" : x === to && ok ? "next" : ""}${on === 2 ? " best" : ""}" aria-label="${t(on === 2 ? "{name}, everybody full, no plate taken back" : on ? "{name}, everybody full" : isOpen(i + k) ? "{name}, open" : "{name}, not yet", { name: t(x.name) })}"><b>${on ? '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>' : figures(i + k + 1)}</b></button>`;
        })
        .join("")}</div></section>`;
    })
    .join("");
  tellMore(save, (n) => t("{n} new evenings are waiting!", { n }));
  tellUpdated(save, $("weeks"));
};
const pause = () => {
  if (mode !== "play") return;
  keepWin();
  mode = "pause";
  const kinds = [...new Set(e.guests.map((x) => x.kind))],
    told: Record<R.Kind, string> = {
      plain: "<b>Most guests</b> eat what is in the bubble, in that order. The big one is next.",
      polite: "<b>With the pause sign:</b> eats only when the guest before has had more plates, or is full.",
      child: "<b>A child</b> takes every red plate, tuna and roe, until it is full.",
      pair: "<b>The twins</b> take any plate that comes, and then only the same again.",
      cat: "<b>The cat</b> takes any fish: salmon, tuna, shrimp and eel. Until he is full.",
      parrot: "<b>The parrot</b> takes only what was eaten last on the stool before him.",
    };
  card(
    `<h2>${t(night.name)}</h2><ul>${kinds.map((k) => `<li>${t(told[k])}</li>`).join("")}${e.guests.some((x) => x.waits) ? `<li>${t("<b>In the yellow line</b> somebody waits for the stool, until the one who sits there is full.")}</li>` : ""}<li>${t("A plate that nobody wants stays on its tray. The belt has {n}.", { n: e.trays })}</li></ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("The weeks")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(night.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const CAPS = [
  "Only 1% can feed them ALL!",
  "He wants the EGG? Give him FISH!",
  "MORE PLATES!!!",
  "WHY is nobody EATING?!",
];
/** The shortest way to fill the belt with plates that nobody wants. */
const worst = (x: R.Evening): number[] => {
  let l: { q: R.State; way: number[] }[] = [{ q: R.begin(x), way: [] }];
  while (l.length) {
    const next: typeof l = [];
    for (const { q, way } of l)
      for (let r = 0; r < x.rows.length; r++) {
        const n = R.put(x, q, r);
        if (!n) continue;
        if (R.lost(x, n)) return [...way, r];
        next.push({ q: n, way: [...way, r] });
      }
    l = next.slice(0, 400);
  }
  return [0];
};
const startAd = () => {
  night = nights[1];
  mode = "ad";
  open(night.e, "ad");
  adWay = worst(e);
  only("ad");
  size();
  adT = adStep = 0;
  $("cap").textContent = t(CAPS[0]);
};
const adTick = (dt: number) => {
  adT += dt;
  const w = adT - 1.6,
    n = Math.floor(w / 2.7),
    q = w - n * 2.7;
  if (w < 0) return;
  if (n >= adWay.length) {
    finger = null;
    mood = "sad";
    /* however few plates it took */
    $("cap").textContent = t(CAPS[CAPS.length - 1]);
    if (w > adWay.length * 2.7 + 1.8) yourTurn();
    return;
  }
  const [x, y] = rowAt(v, adWay[n], 0),
    k = Math.min(1, q / 0.7),
    u = k * k * (3 - 2 * k);
  finger =
    q < 1.3 ? [screen_.w * 0.7 + (x - screen_.w * 0.7) * u, screen_.h + 40 + (y + 6 - screen_.h - 40) * u] : null;
  if (q > 0.85 && adStep === n) {
    adStep++;
    $("cap").textContent = t(CAPS[Math.min(CAPS.length - 2, adStep)]);
    play("ad");
    tap(adWay[n]);
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = null;
  pending = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. A tap puts a plate on the belt, and somebody eats it, or nobody does. There is no clock, and taking a plate back is free.")}</p><button class="go" id="st">${t("Open the bar")}</button><div class="two"><button id="lv">${t("The weeks")}</button></div>`,
  );
  $("st").onclick = () => start(nights[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
cv.addEventListener("click", (q) => {
  wake();
  if (mode === "over" && pending) {
    wait = 0;
    return;
  }
  if (mode !== "play") return;
  const r = rowUnder(e, v, q.clientX, q.clientY);
  if (r >= 0) return tap(r);
  for (let i = 0; i < e.guests.length; i++) {
    const [x, y] = seatOf(e, v, i);
    if (e.guests[i + 1]?.waits && R.sits(e, s, i + 1)) continue;
    if (Math.hypot(q.clientX - x, q.clientY - y) < Math.max(26, v.head * 1.2)) return say(t(RULE[e.guests[i].kind]));
  }
});
$("back").onclick = () => {
  /* it lies under the card, and a pale card lets the tap through */
  if (!$("card").hidden && $("card").style.pointerEvents === "none") return;
  wake();
  back();
};
$("hint").onclick = () => {
  wake();
  hint();
};
$("home").onclick = pause;
$("weeks").onclick = (q) => {
  const b = (q.target as HTMLElement).closest("button");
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
addEventListener("keydown", (q) => {
  if (q.ctrlKey || q.metaKey || q.altKey) return;
  if (q.key === "Escape") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (mode !== "play") return;
  if ("12345".includes(q.key)) tap(+q.key - 1 < e.rows.length ? +q.key - 1 : -1);
  else if (q.key === "z" || q.key === "Backspace") back();
  else if (q.key === "h") hint();
  else return;
  q.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const fingerOn = (x: G) => {
  if (!finger) return;
  x.save();
  x.translate(finger[0], finger[1]);
  x.rotate(-0.35);
  x.scale(1.2, 1.2);
  curve(
    x,
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
    0,
    0,
    "#fff",
    3,
  );
  x.restore();
};
/** Steps of the belt in a second. A second tap makes it hurry. */
const SPEED = 42;
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  busy = Math.max(0, busy - dt);
  bite = bite.map((b) => b + dt);
  slide = slide.map((x) => Math.max(0, x - dt * 5));
  if (mode !== "pause") {
    const was = moving(),
      fast = after >= 0 ? 4 : 1;
    let left = dt * fast;
    for (const f of flies) f.t += left;
    for (const f of flies.filter((x) => x.t >= x.long)) f.end();
    flies = flies.filter((x) => x.t < x.long);
    while (left > 0 && steps.length) {
      if (hold > 0) {
        const h = Math.min(hold, left);
        hold -= h;
        left -= h;
        continue;
      }
      if (steps[0].kind !== "turn") {
        step();
        continue;
      }
      const need = (1 - turn) / SPEED;
      if (left < need) {
        turn += left * SPEED;
        left = 0;
      } else {
        left -= need;
        turn = 0;
        step();
      }
    }
    if (was && !moving() && hold <= 0) settled();
    else if (was && !moving()) ((hold = 0), settled());
    if (pending) {
      wait -= dt;
      if (wait <= 0) {
        const f = pending;
        pending = null;
        f();
      }
    }
    /* the empty belt goes round once everybody is full */
    if (mode === "over" && mood === "glad" && !still) {
      turn += dt * 26;
      while (turn >= 1) {
        turn--;
        d.at = (d.at + 1) % R.ROUND;
      }
    }
  }
  if (!seen) return;
  g.setTransform(screen_.dpr, 0, 0, screen_.dpr, 0, 0);
  bar(
    g,
    {
      e,
      s: d,
      who,
      turn,
      time: still ? 1 : time,
      fly: flies.map((f) => {
        const k = f.t / f.long,
          [x, y] = f.to();
        return {
          dish: f.dish,
          x: f.from[0] + (x - f.from[0]) * k,
          y: f.from[1] + (y - f.from[1]) * k - Math.sin(k * Math.PI) * 26,
          k: v.k * (f.small ? 1 - k * 0.5 : 1),
        };
      }),
      bite,
      busy,
      mood,
      tip,
      slide,
    },
    v,
    screen_.w,
    screen_.h,
    screen_.dpr,
  );
  bits.draw(g, dt);
  if (mode === "ad") fingerOn(g);
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  belt: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get night() {
      return night;
    },
    get s() {
      return s;
    },
    get e() {
      return e;
    },
    get busy() {
      return moving();
    },
    get said() {
      return $("say").textContent;
    },
    get view() {
      return v;
    },
    nights,
    start,
    menu,
    tick,
    tap,
    todayOf,
    way: () => R.wayFrom(e, s),
    worst: () => worst(e),
    rowAt: (r: number) => rowAt(v, r, 0),
  },
});
save = saved("belt", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames((dt) => tick(dt));
});
