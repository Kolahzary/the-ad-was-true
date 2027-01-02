// Small fish, big sea: eat who is smaller, get away from who is bigger, until it is the other way round.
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
import { daily } from "./daily.ts";
import { DAYS } from "./days.ts";
import { ground, sea, you } from "./draw.ts";
import { AD, CHAPTERS } from "./seas.ts";
import * as S from "./sea.ts";
import { air, play, wake } from "./sound.ts";

type Mode = "menu" | "ad" | "turn" | "play" | "pause" | "over";
interface Save {
  /** How many stars: lunch, not bitten once, the pearl. */
  done: Record<string, number>;
  whole: Record<string, number>;
  pearl: Record<string, number>;
  seen: boolean;
  today: { day: number; row: number };
}
const seas = CHAPTERS.flatMap((c) => c.seas),
  /** Those after the first fifteen. */
  later = seas.slice(15);
let save: Save = { done: {}, whole: {}, pearl: {}, seen: false, today: { day: 0, row: 0 } },
  now: S.Plan = seas[0],
  s = S.begin(now),
  mode: Mode = "menu",
  time = 0,
  owed = 0,
  /** The sea stands still until you move for the first time. */
  waits = true,
  /** Has the octopus been met in this try? */
  inked = false,
  falls = 0,
  /** What took the last heart. */
  hurtBy: "bite" | "sought" | "met" | "sting" | "net" = "bite",
  /** How often somebody has bitten in this sea. Stings and nets don't count. */
  tasted = 0,
  mouth = 0,
  grown = 0,
  jolt = 0,
  after = 0,
  told = 0,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  rocks: HTMLCanvasElement | null = null,
  scale = 40,
  drag: { id: number; ox: number; oy: number; x: number; y: number } | null = null,
  pops: { x: number; y: number; t: number; c: string }[] = [],
  adT = 0,
  adStep = -1,
  adLeg = 0,
  v = { w: 1, h: 1, dpr: 1, u: 36, x: 0, y: 0, top: 0 };
let robot: [number, number] | null = null;
const keys = new Set<string>(),
  cv = $("cv") as HTMLCanvasElement,
  drawing = fingers(cv),
  g = cv.getContext("2d")!,
  bits = makeBits(),
  store = () => keep("fish", JSON.stringify(save)),
  isToday = () => now.id === "today",
  isOpen = (i: number) => i <= seas.filter((x) => save.done[x.id]).length + 2,
  foeSize = () => now.hunters.A;

/* ---------- the screen ---------- */
/** So many pixels for a tile: the bigger you are, the more you see. */
const zoom = () => Math.sqrt(v.w * v.h) / [13.4, 13.4, 14.3, 15.6, 17.2, 18.8, 20.2][mode === "ad" ? 3 : s.size];
const aim = (): [number, number] => {
  const W = v.w / v.u,
    H = v.h / v.u,
    fit = (at: number, see: number, all: number, a: number, b: number) =>
      see > all + a + b ? (all + b - a - see) / 2 : clamp(at - see / 2, -a, all + b - see);
  return [fit(s.x + s.vx * 0.25, W, s.w, 0.5, 0.5), fit(s.y + s.vy * 0.25, H, s.h, v.top / v.u + 0.3, 0.8)];
};
const size = () => {
  const w = innerWidth,
    h = innerHeight,
    css = getComputedStyle(document.documentElement),
    sat = parseFloat(css.getPropertyValue("--sat")) || 0,
    dpr = between.dots();
  document.body.classList.toggle("flat", w > h * 1.05 && h < 540);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  v = { ...v, w, h, dpr, top: 54 + sat };
  v.u = zoom();
  [v.x, v.y] = aim();
  /* what never moves is drawn once */
  scale = Math.min(64, Math.round(v.u * dpr));
  rocks = document.createElement("canvas");
  rocks.width = (s.w + 4) * scale;
  rocks.height = (s.h + 4) * scale;
  const q = rocks.getContext("2d", { alpha: false })!;
  q.translate(2 * scale, 2 * scale);
  ground(q, s, scale);
};
const only = (...on: string[]) => {
  for (const id of ["hud", "say", "ad", "card", "menu"]) show(id, on.includes(id));
  $("card").className = "";
  cv.style.visibility = on.includes("menu") ? "hidden" : "";
};
const card = (html: string) => {
  const e = $("card");
  e.innerHTML = html;
  show("card", true);
  e.scrollTop = 0;
  (e.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const say = (what: string, long = 4) => {
  $("say").textContent = what;
  show("say", !!what);
  told = long;
};
const HEART =
  '<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>';
const hud = () => {
  $("hearts").innerHTML = Array.from({ length: Math.max(s.hearts, S.HEARTS) }, (_, i) =>
    HEART.replace("<svg", `<svg class="${i < s.hearts ? "on" : ""}"`),
  ).join("");
  $("hearts").setAttribute("aria-label", t("{n} hearts", { n: s.hearts }));
  const n = foeSize();
  $("bar").innerHTML = Array.from({ length: n }, (_, i) => {
    const k = s.size > i + 1 ? 1 : s.size === i + 1 ? s.food / S.NEED[i + 1] : 0;
    return `<u><s style="width:${Math.round(k * 100)}%"></s></u>`;
  }).join("");
  $("bar").classList.toggle("full", s.size > n);
  $("got").classList.toggle("on", !!s.pearl?.got);
};

/* ---------- a sea ---------- */
const set = (p: S.Plan, hearts = S.HEARTS) => {
  now = p;
  s = S.begin(p, 7 + Math.floor(Math.random() * 900), hearts);
  tasted = 0;
  owed = mouth = grown = jolt = after = 0;
  waits = true;
  inked = false;
  drag = null;
  pops = [];
  air.hunted = false;
  bits.clear();
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  if (id !== now.id) falls = 0;
  set(
    id === "today" ? daily(DAYS[((day % DAYS.length) + DAYS.length) % DAYS.length]) : seas.find((x) => x.id === id)!,
    falls > 1 ? S.HEARTS + 2 : S.HEARTS,
  );
  mode = "play";
  only("hud", "say");
  $("card").innerHTML = "";
  $("name").textContent = t(now.name);
  say(falls > 1 ? t("This time you have two hearts more.") : t(now.first), 6);
  size();
  hud();
  const i = seas.indexOf(now);
  between.played(isToday() ? t(now.name) : t("Sea {n}, {name}", { n: i + 1, name: t(now.name) }), now.id);
};
const at = (x: number, y: number): [number, number] => [(x - v.x) * v.u, (y - v.y) * v.u];
/** Is there one of these in this sea? */
const has = (c: string) => now.map.some((r) => r.includes(c));
const pop = (x: number, y: number, c: string) => pops.push({ x, y, t: 0, c });
const FOAM = ["#fff", "#d9f6ff", "#a8e4f5"];
const BLEH = [
  "Bleh! You taste of shrimp, and are spat out again.",
  "Spat out again. Get out of sight, behind a rock or into the kelp.",
  "You don't taste any better the third time.",
  /* the second time, where there is no kelp but an octopus */
  "Spat out again. Get out of sight, into the black ink.",
];
const note = (n: S.Note) => {
  const [x, y] = at(n.x, n.y);
  if (n.t === "eat") {
    play(n.n > 2 ? "big" : "eat");
    mouth = 1;
    bits.burst(x, y, 5 + n.n * 3, FOAM, 60 + n.n * 14, -90, v.u * 0.09, 0.7, 0);
  }
  if (n.t === "grow") {
    play("grow");
    grown = 1;
    if (mode === "play") {
      pop(n.x, n.y, t(n.n > foeSize() ? "The biggest!" : "Bigger!"));
      if (n.n === 4 && n.n <= foeSize() && later.includes(now) && /[kTU]/.test(now.map.join("")))
        say(t("Too big to hide in there now. Behind a rock still works."), 5);
      if (n.n === foeSize() + 1) say(t("Now you are bigger than {foe}. Lunch time!", { foe: t(now.foe) }), 5);
    }
  }
  if (n.t === "bite" || n.t === "sting" || n.t === "net") {
    hurtBy = n.t === "bite" && n.dark ? n.dark : n.t;
    if (n.t === "bite") tasted++;
    play(n.t === "bite" ? "bite" : "sting");
    jolt = 1;
    bits.burst(x, y, 22, [...FOAM, "#ff6fa3"], 170, -60, v.u * 0.13, 1, 0);
    if (mode === "play" && n.n > 0) {
      const w = n.who;
      say(
        t(
          n.t === "net"
            ? "The net! You are too big to slip through now."
            : hurtBy === "sought"
              ? "They came to look where they saw you last. Don't wait in there, swim on."
              : hurtBy === "met"
                ? "Nobody saw you in there, but somebody bumped into you. Don't wait in there, swim on."
                : n.t === "bite"
                  ? BLEH[tasted === 1 ? 0 : tasted === 3 ? 2 : has("o") && !has("k") ? 3 : 1]
                  : w?.kind === "spike"
                    ? "Thorns! Those are only soft from behind."
                    : w?.kind === "jelly"
                      ? "Jellyfish sting, no matter how big you are."
                      : "That was a sea urchin. Nobody eats those.",
        ),
        3.5,
      );
    }
  }
  if (n.t === "pearl") {
    play("pearl");
    pop(n.x, n.y, t("The pearl!"));
    bits.burst(x, y, 22, ["#fff", "#ffd94d", "#ffc0e0"], 150, 40, v.u * 0.11, 1.1, 1);
  }
  if (n.t === "tight" && mode === "play") say(t("Full! But it is too narrow here to grow."), 3);
  if (n.t === "seen") play("seen");
  if (n.t === "tired") play("tired");
  if (n.t === "ink") {
    play("ink");
    bits.burst(x, y, 16, ["#1c1640", "#2f2763", "#4a3f8a"], 130, -20, v.u * 0.16, 1, 0);
    if (mode === "play" && !inked)
      say(t("Dark! Nobody sees you now. But don't stay where you are, they come to look there."), 5);
    inked = true;
  }
  if (n.t === "wake") (play("shark"), mode === "play" && say(t("He is awake! Out of his sight, quickly."), 3));
  if (n.t === "won") {
    play("won");
    bits.burst(x, y, 40, ["#ffc928", "#fff", "#ff9ecb"], 260, 60, v.u * 0.15, 1.4, 1);
  }
  if (n.t === "lost") play("lost");
  if (n.t !== "seen" && n.t !== "tired" && n.t !== "ink" && mode === "play") hud();
};
const starLine = (on: boolean, what: string) =>
  `<li class="${on ? "on" : ""}"><s class="star${on ? " on" : ""}"></s>${what}</li>`;
/** The last heart is gone: what the card says, one line after the other. */
const LOST = {
  bite: [
    "Spat out for good",
    "The others say: nice try. You were almost lunch yourself.",
    "Even small fish need a break. Then on.",
    "You float home on your back, and think of a better way.",
  ],
  met: [
    "Spat out for good",
    "Nobody saw you in the dark, but somebody bumped into you. Make it dark, and then be somewhere else.",
  ],
  sought: [
    "Spat out for good",
    "They came to look where they saw you last, and you were still there. Make it dark, and then be somewhere else.",
  ],
  sting: [
    "One sting too many",
    "What stings, stings the big ones too. Keep away from it, or come from behind if only its front has thorns.",
    "Ouch. The others blow on it, and that helps a little.",
    "You float home on your back, and think of a better way.",
  ],
  net: [
    "Caught in the net once too often",
    "The small ones slip through. Since you have grown, you have to swim round it.",
    "You wriggle out in the end. Next time rather round it.",
    "You float home on your back, and think of a better way.",
  ],
};
/** And when lunch is eaten, one after the other. */
const FULL_UP = [
  "A bit salty, but good.",
  "Small fish, big belly.",
  "Nobody saw that coming, least of all the one who was lunch.",
  "And yesterday you were afraid.",
];
const ended = () => {
  mode = "over";
  drag = null;
  air.hunted = false;
  const i = seas.indexOf(now);
  show("say", false);
  if (s.over === "lost") {
    between.lost();
    falls++;
    const far = foeSize() + 1 - s.size;
    card(
      `<h2>${t(LOST[hurtBy][0])}</h2><p>${t(LOST[hurtBy][1 + (falls % (LOST[hurtBy].length - 1))])} ${far > 1 ? "" : t(far === 1 ? "And you were almost bigger than {foe}." : "And you were bigger than {foe} already!", { foe: t(now.foe) })}</p><button class="go" id="ag">${t("Again")}</button><div class="two"><button id="lv">${t("All seas")}</button></div>`,
    );
    $("ag").onclick = () => start(now.id);
    $("lv").onclick = menu;
    settle($("card"));
    return;
  }
  falls = 0;
  const whole = s.bites === 0,
    pearl = !!s.pearl?.got,
    id = now.id;
  let more = "";
  if (isToday()) {
    wonDay(save.today, day);
    more = save.today.row > 1 ? t("{n} days in a row.", { n: save.today.row }) : t("Tomorrow there is another sea.");
  } else {
    if (whole) save.whole[id] = 1;
    if (pearl) save.pearl[id] = 1;
    save.done[id] = 1 + (save.whole[id] ?? 0) + (save.pearl[id] ?? 0);
    markWon(save, id);
  }
  store();
  const to = seas.slice(i + 1).find((x) => !save.done[x.id]) ?? seas[i + 1],
    last = isToday() || !to,
    had = (k: "whole" | "pearl") => !isToday() && !!save[k][id],
    text = t(FULL_UP[(i + 4) % 4]);
  card(
    `<h2>${t("Lunch: {foe}", { foe: t(now.foe) })}</h2><p>${text} ${more}</p><ul>${starLine(true, t("You ate who wanted to eat you"))}${starLine(whole || had("whole"), t(whole ? "Not bitten or stung once" : had("whole") ? "Without a bite, on another day" : "Not without a bite. Another time?"))}${starLine(pearl || had("pearl"), t(pearl ? "You found the pearl" : had("pearl") ? "The pearl, on another day" : "The pearl is still down there"))}</ul>${!isToday() && seas.every((x) => save.done[x.id]) && i === seas.length - 1 ? `<p><b>${t("That was the last sea. You are the big one now. Be nice to the small ones.")}</b></p>` : ""}<button class="go" id="nx">${t(last ? "All seas" : "Next sea")}</button><div class="two"><button id="ag">${t("Again")}</button>${last ? "" : `<button id="lv">${t("All seas")}</button>`}</div>`,
  );
  $("nx").onclick = () => (last ? menu() : start(to.id));
  $("ag").onclick = () => start(id);
  if (!last) $("lv").onclick = menu;
  settle($("card"));
};
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && s.over === "won") ended();
};
leaving(keepWin);
const TOLD: [string, (p: S.Plan) => boolean][] = [
  ["Eat who is smaller than you: they have a light around them. Only those with teeth bite.", () => true],
  ["Who hunts you gives up when they can't see you, or after a few seconds.", () => true],
  [
    "Nobody sees you under the turtle, up to middle size. Let go, and she takes you along.",
    (p) => p.map.some((r) => /[TU]/.test(r)),
  ],
  [
    "The octopus makes it dark when you come close, and then he needs a rest. Nobody sees you in his ink, at any size. But whoever was after you comes to look where you were.",
    () => has("o"),
  ],
  ["Kelp hides you, up to middle size.", (p) => p.map.some((r) => r.includes("k"))],
  ["The stream carries small ones away.", (p) => p.map.some((r) => /[<>^v]/.test(r))],
  ["Jellyfish sting, always.", (p) => p.map.some((r) => r.includes("j"))],
  ["The ones with thorns are soft from behind.", (p) => p.map.some((r) => r.includes("f"))],
  ["Sea urchins sting, always.", (p) => p.map.some((r) => r.includes("x"))],
  ["The net lets only small ones through.", (p) => !!p.nets],
  ["Past the big sleeper: slowly.", (p) => p.map.some((r) => r.includes("Z"))],
];
const resume = () => {
  mode = "play";
  show("card", false);
  $("card").innerHTML = "";
};
const pause = () => {
  keepWin();
  if (mode !== "play") return;
  mode = "pause";
  drag = null;
  keys.clear();
  show("say", false);
  told = 0;
  card(
    `<h2>${t(now.name)}</h2><ul>${TOLD.filter(([, f]) => f(now))
      .map(([what]) => `<li>${t(what)}</li>`)
      .join(
        "",
      )}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("All seas")}</button><button data-all>${t("All games")}</button></div>`,
  );
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(now.id);
  $("lv").onclick = menu;
};
const menu = () => {
  mode = "menu";
  drag = null;
  air.hunted = false;
  only("menu");
  $("card").innerHTML = "";
  const n = seas.filter((x) => save.done[x.id]).length,
    to = seas.find((x, i) => !save.done[x.id] && isOpen(i)) ?? seas.find((x) => save.done[x.id] < 3) ?? seas[0],
    q = dayNow();
  $("total").innerHTML = t("<b>{n}</b> of {all} seas", { n, all: seas.length });
  tellMore(save, (n) => t("{n} new seas are waiting!", { n }));
  $("go").textContent = !n ? t("Play") : n === seas.length ? t("Once more") : t("Sea {n}", { n: seas.indexOf(to) + 1 });
  $("go").onclick = () => start(to.id);
  $("day").textContent =
    save.today.day === q
      ? t(save.today.row > 1 ? "Lunch is over. {n} days in a row" : "Lunch is over. A new one tomorrow", {
          n: save.today.row,
        })
      : save.today.day === q - 1 && save.today.row
        ? t(save.today.row > 1 ? "{n} days in a row so far" : "{n} day in a row so far", { n: save.today.row })
        : t("The same for everybody");
  $("weeks").innerHTML = CHAPTERS.map((c) => {
    const i = seas.indexOf(c.seas[0]),
      ok = isOpen(i);
    return `<section${ok ? "" : ' class="shut"'}><h2>${t(c.title)}</h2><p>${ok ? t(c.blurb) : t("Not yet.")}</p><div class="row">${c.seas
      .map((x, k) => {
        const on = save.done[x.id] ?? 0,
          free = isOpen(i + k),
          about = t(
            on ? "Sea {n}, {name}, {stars} of 3 stars" : free ? "Sea {n}, {name}, open" : "Sea {n}, {name}, not yet",
            { n: i + k + 1, name: t(x.name), stars: on },
          );
        return `<button data-id="${x.id}"${free ? "" : " disabled"} class="${on ? "full" : x === to && ok ? "next" : ""}" aria-label="${about}"><b>${figures(i + k + 1)}</b><span>${[1, 2, 3].map((q) => `<s class="star${on >= q ? " on" : ""}"></s>`).join("")}</span></button>`;
      })
      .join("")}</div></section>`;
  }).join("");
  tellUpdated(save, $("weeks"));
};

/* ---------- the fake ad ---------- */
const CAPS = ["Only 1% become the BIG fish!", "NOOO! Not THAT way!", "Can you do better?", "WHYYY?!"],
  WAY: [number, number][] = [
    [4.5, 6.5],
    [7.5, 5.5],
    [15, 7.5],
  ];
const startAd = () => {
  set(AD);
  mode = "ad";
  adT = 0;
  adStep = -1;
  adLeg = 0;
  only("ad");
  size();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "turn";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("You are the small pink one. Eat who is smaller, and stay away from teeth. You grow, and one day it is the other way round.")}</p><p>${t("Ads like this show other players. There are none here: you have the sea to yourself.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("All seas")}</button></div>`,
  );
  $("st").onclick = () => start(seas[0].id);
  $("lv").onclick = menu;
};
const adTick = (dt: number) => {
  adT += dt;
  const n = adT < 3.4 ? 0 : adT < 6 ? 1 : adT < 8.8 ? 2 : 3;
  if (n !== adStep) {
    adStep = n;
    $("cap").textContent = t(CAPS[n]);
    if (n === 2) (set(AD), (adLeg = 0), size());
  }
  waits = false;
  if (adT > 12) yourTurn();
};
const adSteer = (): [number, number] => {
  const w = s.bites ? null : WAY[Math.min(adLeg, WAY.length - 1)];
  if (!w) return [0, 0];
  const d = Math.hypot(w[0] - s.x, w[1] - s.y);
  if (d < 0.5) adLeg++;
  return [((w[0] - s.x) / d) * 0.95, ((w[1] - s.y) / d) * 0.95];
};

/* ---------- input ---------- */
const FULL = 44;
const pull = (): [number, number] => {
  let x = 0,
    y = 0;
  if (drag) {
    const d = Math.hypot(drag.x - drag.ox, drag.y - drag.oy);
    if (d > 5) {
      const k = Math.min(1, d / FULL) / d;
      x = (drag.x - drag.ox) * k;
      y = (drag.y - drag.oy) * k;
    }
  }
  if (robot) return robot;
  if (keys.size) {
    const k = keys.has("shift") ? 0.55 : 1;
    x = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
    y = (keys.has("arrowdown") || keys.has("s") ? 1 : 0) - (keys.has("arrowup") || keys.has("w") ? 1 : 0);
    const d = Math.hypot(x, y) || 1;
    x *= k / d;
    y *= k / d;
  }
  return [x, y];
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || drag) return;
  drag = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
});
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  /* the middle comes along, so that turning round is always near */
  const d = Math.hypot(drag.x - drag.ox, drag.y - drag.oy);
  if (d > FULL * 1.4) {
    const k = 1 - (FULL * 1.4) / d;
    drag.ox += (drag.x - drag.ox) * k;
    drag.oy += (drag.y - drag.oy) * k;
  }
});
for (const k of ["pointerup", "pointercancel"] as const)
  addEventListener(k, (e) => {
    if (drag?.id === e.pointerId) drag = null;
  });
addEventListener("blur", () => {
  drag = null;
  keys.clear();
});
$("home").onclick = pause;
$("weeks").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.id && !b.disabled) start(b.dataset.id);
};
$("today").onclick = () => start("today");
$("watch").onclick = startAd;
$("skip").onclick = yourTurn;
const MOVES = ["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d", "shift"];
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "escape") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else return;
  } else if (mode === "play" && MOVES.includes(k)) {
    wake();
    keys.add(k);
  } else return;
  e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const label = (what: string, x: number, y: number, k: number, c = "#fff") => {
  g.font = `400 ${k}px 'Luckiest Guy'`;
  g.textAlign = "center";
  g.lineJoin = "round";
  g.lineWidth = k * 0.28;
  g.strokeStyle = "#1c1630";
  g.strokeText(what, x, y);
  g.fillStyle = c;
  g.fillText(what, x, y);
};
/** Where lunch is, when it can't be seen. */
const arrow = () => {
  const f = s.fish.find((q) => q.boss);
  if (!f || s.size <= f.size || f.mood === "gone") return;
  const [x, y] = at(f.x, f.y),
    m = 30,
    top = v.top + 26;
  if (x > 0 && y > v.top && x < v.w && y < v.h) return;
  const a = clamp(x, m, v.w - m),
    b = clamp(y, top, v.h - m);
  g.save();
  g.translate(a, b);
  g.rotate(Math.atan2(y - b, x - a));
  g.beginPath();
  g.moveTo(20, 0);
  g.lineTo(-10, -15);
  g.lineTo(-4, 0);
  g.lineTo(-10, 15);
  g.closePath();
  g.lineJoin = "round";
  g.strokeStyle = "#1c1630";
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = "#ffd94d";
  g.fill();
  g.restore();
};
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  const go = mode === "ad" ? adSteer() : pull();
  if (mode === "play" && waits && (go[0] || go[1])) waits = false;
  if (((mode === "play" && !waits) || mode === "ad") && !s.over) {
    owed = Math.min(owed + dt, 0.2);
    while (owed >= 1 / 60 && !s.over) {
      owed -= 1 / 60;
      S.step(s, go[0], go[1], 1 / 60, note);
      if (s.over) after = s.over === "won" ? 1.5 : 1.3;
    }
    if (told > 0 && (told -= dt) <= 0) show("say", false);
  }
  if (s.over && mode === "play" && (after -= dt) < 0) ended();
  air.hunted = mode === "play" && s.fish.some((f) => f.mood === "hunt");
  /* the mouth opens when there is something in front of it */
  const near = s.fish.some(
    (f) => f.mood !== "gone" && S.can(s, f) && Math.hypot(f.x - s.x, f.y - s.y) < S.R[s.size] + S.R[f.size] + 0.9,
  );
  mouth += clamp((near ? 0.8 : 0) - mouth, -dt * 5, dt * 9);
  grown = Math.max(0, grown - dt * 1.2);
  jolt = Math.max(0, jolt - dt * 2.4);
  if (!seen) return;
  const to = zoom();
  v.u += (to - v.u) * Math.min(1, dt * 2.5);
  const [cx, cy] = aim(),
    k = Math.min(1, dt * 6);
  v.x += (cx - v.x) * k;
  v.y += (cy - v.y) * k;
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  if (!rocks) return;
  const shake = still ? 0 : jolt * jolt * 7;
  g.save();
  g.translate(Math.sin(time * 60) * shake, Math.cos(time * 47) * shake);
  sea(g, {
    s,
    u: v.u,
    x: v.x,
    y: v.y,
    w: v.w,
    h: v.h,
    time: still ? 1 : time,
    rocks,
    scale,
    mouth,
    grown,
    nets: (now.nets ?? []).map((n) => ({ x: S.netAt(s, n), top: n[2], foot: n[3] })),
    foe: (f) => S.danger(s, f),
    food: (f) => S.can(s, f),
    wide: S.R,
    gone: mode === "ad" && s.bites > 0,
  });
  g.restore();
  if (mode === "turn") return;
  bits.draw(g, dt);
  for (const p of pops) {
    p.t += dt;
    const [x, y] = at(p.x, p.y);
    g.globalAlpha = clamp(2.4 - p.t * 2, 0, 1);
    /* a long word keeps more room to the side */
    g.font = "400 25px 'Luckiest Guy'";
    const side = Math.max(70, g.measureText(p.c).width / 2 + 4);
    label(p.c, clamp(x, side, v.w - side), y - v.u * 0.9 - p.t * 34, 25, "#ffe27a");
    g.globalAlpha = 1;
  }
  pops = pops.filter((p) => p.t < 1.2);
  if (mode === "play") arrow();
  if (mode === "play" && waits) {
    /* a finger that shows how */
    const a = still ? 0.6 : time * 1.6,
      [x, y] = [v.w / 2, v.h * 0.8];
    ring(x, y, x + Math.cos(a) * 30, y + Math.sin(a) * 16);
  } else if (drag) ring(drag.ox, drag.oy, drag.x, drag.y);
};
const ring = (ox: number, oy: number, x: number, y: number) => {
  g.lineWidth = 3;
  g.strokeStyle = "rgba(255,255,255,.4)";
  g.beginPath();
  g.arc(ox, oy, FULL, 0, 7);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,.55)";
  g.beginPath();
  g.arc(x, y, 17, 0, 7);
  g.fill();
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "turn") menu();
    else return false;
    return true;
  },
  reef: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get s() {
      return s;
    },
    get view() {
      return v;
    },
    get waits() {
      return waits;
    },
    /** For the checks: somebody else steers. */
    set pull(p: [number, number] | null) {
      robot = p;
    },
    ids: seas.map((x) => x.id),
    start,
    menu,
    tick,
  },
});
save = { ...save, ...saved("fish", save) };
for (const k of ["done", "whole", "pearl", "today"] as const)
  if (!save[k] || typeof save[k] !== "object" || Array.isArray(save[k]))
    save[k] = (k === "today" ? { day: 0, row: 0 } : {}) as never;
fonts().then(() => {
  /* the fish next to the title */
  const c = $("you") as HTMLCanvasElement,
    q = c.getContext("2d")!;
  q.scale(2, 2);
  q.translate(66, 62);
  you(q, { t: 0.4, mouth: 0.5, mood: "calm", swim: 0.6 }, 1);
  if (save.seen) menu();
  else startAd();
  frames((dt) => tick(dt));
});
