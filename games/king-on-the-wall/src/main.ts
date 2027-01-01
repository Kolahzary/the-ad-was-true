// The game on screen: taps, sound, messages, the fake ad and the menus. The rules are in rules.ts.
import {
  $,
  clamp,
  figures,
  fonts,
  frames,
  keep,
  kept,
  leaving,
  makeSound,
  midi,
  settle,
  show,
  t,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import { Clock, showSpeed } from "../../../shared/speed";
import { adGame, adHand, adStep, adText } from "./ad";
import { levels } from "./levels";
import { DT, FAR, LANES, Siege, type Event, type Kind, type Pad } from "./rules";
import * as W from "./world";

/* ---------- saved: stars per level, and how often a level was lost since. A newer version may have saved more: keep it ---------- */
let save: { done: Record<string, number>; tries: Record<string, number>; [more: string]: unknown } = {
  done: {},
  tries: {},
};
try {
  const s = JSON.parse(kept("kingwall") || "{}");
  save = { ...s, done: { ...s.done }, tries: { ...s.tries } };
} catch {
  /* unreadable: start over */
}
const store = () => keep("kingwall", JSON.stringify(save)),
  won = () => levels.filter((l) => save.done[l.id]).length,
  total = () => levels.reduce((a, l) => a + (save.done[l.id] ?? 0), 0),
  open = (i: number) => i <= won() + 1 || !!save.done[levels[i].id];

/* ---------- sound ---------- */
const BASS = [36, 36, 43, 41, 36, 39, 41, 43],
  TUNE = [60, 0, 63, 67, 65, 0, 63, 0, 67, 0, 70, 67, 65, 63, 0, 0],
  mood = { play: false, tense: false };
const sound = makeSound({
  volume: 0.42,
  step: 0.135,
  note: (i, tone) => {
    if (!mood.play) return;
    const k = i % 16,
      b = BASS[(i >> 4) % 8];
    if (k % 4 === 0) tone(105, 0.16, "sine", 0.42, 44);
    if (k % 8 === 4) tone(320, 0.05, "square", 0.05, 160);
    if (k % 2 === 0) tone(midi(b + (k % 4 ? 12 : 0)), 0.14, "triangle", 0.2);
    if (mood.tense) {
      if (k % 2) tone(midi(b + 24), 0.07, "square", 0.028);
    } else if (i & 32 && TUNE[k]) tone(midi(TUNE[k] + (b - 36 > 5 ? 0 : b - 36)), 0.15, "square", 0.036);
  },
});
const { tone, hiss, wake } = sound,
  last: Record<string, number> = {},
  once = (k: string, ms: number) => {
    const n = performance.now();
    if (n - (last[k] ?? -1e9) < ms) return false;
    last[k] = n;
    return true;
  },
  tune = (notes: number[], step = 0.09, type: OscillatorType = "triangle", v = 0.22) =>
    notes.forEach((n, i) => tone(midi(n), step * 2.2, type, v, midi(n), i * step));

let g = new Siege(levels[0]),
  at = 0,
  mode: "load" | "ad" | "menu" | "play" | "pause" | "end" = "load",
  endT = 0,
  news = { s: "", t: 0, bad: false },
  coach = 0,
  late = 0,
  count = 0,
  shownPurse = 0;
const say = (s: string, secs = 2.2, bad = false) => {
  news = { s, t: secs, bad };
};
/** The button for twice as fast. Every level starts at normal speed. */
const clock = new Clock(DT, [1, 2], (n, slow) => {
  showSpeed($("fast"), n);
  if (slow) say(t("Back to normal speed"), 2.6);
});
let pops = 0;
const pop = (s: string, x: number, y: number, h = 1.2) => {
  if (pops > 7) return;
  pops++;
  const e = document.createElement("div");
  e.className = "pop";
  e.textContent = s;
  const [a, b] = W.screen(x, y, h);
  e.style.left = clamp(a, 40, innerWidth - 40) + "px";
  e.style.top = b + "px";
  document.body.append(e);
  setTimeout(() => {
    e.remove();
    pops--;
  }, 900);
};

const NAME: Record<string, string> = {
  a: "Archers",
  f: "Forks",
  bow: "Bigger bow",
  spoon: "Big spoon",
  mend: "Wall mended",
};
const happen = (e: Event) => {
  if (e.e === "buy") {
    W.bump(e.pad, true);
    const [x, y] = W.SPOT[e.pad];
    W.spray(x, y, 0.3, 18, ["#fff", "#ffc42e", "#c79bff"], 4, 0.1);
    tune(e.pad === "mend" ? [55, 60, 64] : [60, 64, 67, 72], 0.06);
    const n = g.built(e.pad);
    pop(t(NAME[e.pad] ?? NAME[e.pad[0]]) + (n > 1 ? ` ${figures(n)}` : ""), x, y, 0.6);
    if (e.pad[0] === "a") W.spray(x, 0, 0.9, 10, ["#fff", "#7ed957"], 3);
    if (e.pad === "mend") for (let i = -4; i < 5; i++) W.spray(i, 0, 0.6, 3, ["#fff", "#f5e6c8"], 2);
  } else if (e.e === "no") {
    W.bump(e.pad, false);
    if (once("no", 120)) tone(170, 0.1, "square", 0.07, 120);
  } else if (e.e === "shoot") {
    if (e.kind === "bolt") {
      hiss(0.09, 0.2, 1300, 0.9, 420);
      tone(190, 0.07, "triangle", 0.12, 90);
    } else if (e.kind === "ball") {
      tone(130, 0.22, "sine", 0.24, 340);
    } else if (once("arrow", 90)) hiss(0.04, 0.05, 3600, 1.4, 1700);
  } else if (e.e === "land") {
    if (e.kind === "ball") {
      W.spray(e.x, e.y, 0.3, 26, ["#b3562e", "#ff8a5c", "#ffe2a8"], 6, 0.13);
      W.shake(0.1);
      hiss(0.2, 0.3, 380, 0.7, 90);
      tone(95, 0.16, "sine", 0.3, 45);
    } else if (e.stone) {
      W.spray(e.x, e.y - 0.5, 0.8, e.kind === "bolt" ? 6 : 2, ["#c9d0dc", "#fff"], 3, 0.07);
      if (once("clink", 90)) tone(1500 + Math.random() * 500, 0.05, "square", 0.035, 900);
    } else if (e.kind === "bolt") W.spray(e.x, e.y, 0.5, 5, ["#fff", "#ffd23a"], 3.5, 0.07);
  } else if (e.e === "die") {
    W.fall(e.kind, e.x, e.y);
    W.spray(
      e.x,
      e.y,
      0.4,
      e.kind === "boss" ? 70 : e.kind === "potato" ? 20 : 6,
      W.juice(e.kind),
      e.kind === "boss" ? 9 : 4,
      e.kind === "boss" ? 0.17 : 0.1,
    );
    if (once("squash", 45)) {
      tone(260 + Math.random() * 160, 0.09, "triangle", 0.13, 90);
      hiss(0.05, 0.09, 900, 1, 300);
    }
    if (e.pay) W.toss(e.x, e.y, e.pay > 60 ? 16 : e.pay > 15 ? 7 : 1);
    if (e.pay > 15) pop(figures(`+${e.pay}`), e.x, e.y);
    if (e.kind === "boss") {
      W.shake(0.6);
      tune([48, 55, 60, 67, 72], 0.08);
    }
    if (e.kind === "carrot") tune([76, 81, 88], 0.06, "square", 0.08);
  } else if (e.e === "boom") {
    W.spray(e.x, e.y, 0.4, 26, ["#ffd23a", "#ff5a1f", "#fff"], 7, 0.14);
    W.shake(0.15);
    hiss(0.3, 0.4, 330, 0.6, 60);
  } else if (e.e === "wall") {
    W.spray(e.x, 0.3, 0.4, 4, ["#f5e6c8", "#cdb48a"], 3, 0.09);
    if (once("wall", 170)) {
      tone(120, 0.12, "sawtooth", 0.12, 62);
      W.shake(0.12);
    }
    if (g.wall < 40 && mode === "play" && once("low", 12000)) say(t("The wall is breaking!"), 2, true);
  } else if (e.e === "crash") {
    W.spray(e.x, 0.4, 0.6, 50, ["#9aa3b5", "#f5e6c8", "#fff"], 8, 0.2);
    W.shake(0.7);
    hiss(0.5, 0.6, 240, 0.5, 50);
    tone(70, 0.4, "sawtooth", 0.25, 32);
    if (mode === "play") say(t("Right into the wall!"), 2, true);
  } else if (e.e === "smash") {
    W.spray(e.x, e.y, 0.8, 40, ["#9aa3b5", "#c9d0dc", "#6faa4c"], 6, 0.2);
    W.shake(0.25);
    hiss(0.35, 0.45, 420, 0.6, 80);
    if (e.pay) {
      pop(t("Stone broken +{n}", { n: e.pay }), e.x, e.y);
      W.toss(e.x, e.y, 5);
    }
  } else if (e.e === "pushed") {
    W.spray(e.x, e.y, 0.3, 30, ["#fff", "#58e05a"], 5, 0.13);
    tune([60, 67, 72, 79], 0.07, "square", 0.08);
    say(t("Pushed all the way back!"), 2.2);
    pop(figures(`+${e.pay}`), e.x, e.y - 1);
    W.toss(e.x, e.y, 9);
  } else if (e.e === "stone") {
    tone(58, 0.7, "sawtooth", 0.16, 50);
    W.shake(0.15);
    if (mode === "play") say(t("Stone!"), 1.5, true);
  } else if (e.e === "wave" && mode === "play") {
    const n = g.waves.length,
      big = g.waves[e.n].some((q) => q.kind === "boss");
    say(t(big ? "The big pumpkin!" : e.n === n - 1 ? "Last wave!" : "Wave {n}", { n: e.n + 1 }), 1.8, big);
    tune(big ? [43, 42, 41, 36] : [55, 55, 62], big ? 0.2 : 0.1, "sawtooth", 0.09);
  } else if (e.e === "gone") {
    if (mode === "play") say(t("The gold carrot got away"), 1.8);
  } else if (e.e === "turn") {
    const s = g.signs[e.n],
      [x, y] = W.signSpot(s);
    W.spray(x, y, 1.4, 8, ["#fff6e4", "#ffc42e"], 2.5, 0.07);
    tune(e.on ? [64, 71] : [71, 64], 0.06, "square", 0.08);
    tone(240, 0.09, "sawtooth", 0.08, 130);
  } else if (e.e === "jump") {
    if (once("jump", 80)) tone(330, 0.13, "sine", 0.12, 760);
  } else if (e.e === "call") {
    tone(180, 0.35, "sawtooth", 0.13, 95);
    pop(t(g.level.calls === "bean" ? "Beans!" : "Radishes!"), e.x, e.y, 2.6);
  } else if (e.e === "forkdie") {
    W.spray(e.x, e.y, 0.5, 10, ["#fff", "#7b3fc4"], 3.5);
    if (once("fd", 150)) tone(300, 0.18, "triangle", 0.12, 110);
  } else if (e.e === "over") {
    endT = 0;
    mood.play = false;
    if (e.won) tune([60, 64, 67, 72, 67, 72, 76, 79], 0.11);
    else {
      tune([60, 58, 55, 51, 48], 0.16, "sawtooth", 0.1);
      W.shake(0.5);
    }
  }
};

/* ---------- taps: a square is bought, anywhere else is where the king shoots. Hold and drag to keep aiming ---------- */
let finger = -1;
const cv = $("gl");
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || g.outcome) return;
  const p = W.ground(e.clientX, e.clientY),
    sign = W.signAt(g.signs, e.clientX, e.clientY, g.foes),
    pad = W.padAt(p.x, p.y);
  if (sign >= 0) {
    g.turn(sign);
    return;
  }
  if (pad) {
    if (g.buy(pad) && coach === 0) coach = 1;
    return;
  }
  if (p.y < -1.1) return;
  finger = e.pointerId;
  aim(p.x, p.y);
});
const aim = (x: number, y: number) => {
  const l = g.aim.lane;
  g.point(x, y);
  if (coach === 1) coach = 2;
  if (l !== g.aim.lane) tone(420, 0.04, "sine", 0.06, 560);
};
addEventListener("pointermove", (e) => {
  if (e.pointerId !== finger || mode !== "play") return;
  const p = W.ground(e.clientX, e.clientY);
  if (p.y > 0) g.point(p.x, p.y);
});
for (const n of ["pointerup", "pointercancel"])
  addEventListener(n, () => {
    finger = -1;
  });
const KEYS: Record<string, Pad> = {
  q: "a0",
  w: "a1",
  e: "a2",
  a: "f0",
  s: "f1",
  d: "f2",
  z: "bow",
  x: "spoon",
  c: "mend",
};
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.repeat || e.metaKey || e.ctrlKey) return;
  if (k === "escape" || k === "p") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    return;
  }
  if (mode !== "play") return;
  wake();
  if (k === "f") hurry();
  else if (k !== "" && "rty".includes(k)) g.turn("rty".indexOf(k));
  else if (KEYS[k]) {
    if (g.buy(KEYS[k]) && coach === 0) coach = 1;
  } else if ("123".includes(k)) {
    const l = +k - 1,
      f = g.foes.filter((q) => q.lane === l).sort((a, b) => a.y - b.y)[0];
    aim(f?.x ?? LANES[l], f?.y ?? 6);
  }
});
const hurry = () => {
  if (mode === "play" && !g.outcome) clock.next();
};
addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------- what the screen says ---------- */
const text = (id: string, s: string) => {
    const e = $(id) as any;
    if (e.t !== s) {
      e.t = s;
      e.textContent = s;
    }
  },
  html = (id: string, s: string) => {
    const e = $(id) as any;
    if (e.t !== s) {
      e.t = s;
      e.innerHTML = s;
    }
  },
  width = (id: string, f: number) => {
    ($(id).firstElementChild as HTMLElement).style.width = `calc((100% - 6px)*${clamp(f, 0, 1).toFixed(3)})`;
  };
const ICON: Record<Kind | "stone", string> = {
  turnip: "#b04bc2",
  radish: "#f0304f",
  cabbage: "#79c447",
  onion: "#e9a93d",
  shallot: "#cf6f9e",
  chilli: "#ff3b1a",
  potato: "#b57a3d",
  carrot: "#ffc21c",
  boss: "#ff8a1c",
  bean: "#8ee04a",
  stone: "#9aa3b5",
};
const badge = (k: Kind | "stone") =>
  k === "stone"
    ? `<svg viewBox="0 0 20 20"><rect x="2" y="4" width="16" height="13" rx="2" fill="#9aa3b5" stroke="#2a1631" stroke-width="2"/></svg>`
    : `<svg viewBox="0 0 20 20"><path d="M10 6C5 5 5 1 6 1c3 0 4 2 4 5 0-3 2-5 5-5 1 0 0 4-5 5z" fill="#2e8a35"/>${k === "bean" ? `<path d="M7 5c5-1 8 3 7 7-1 5-6 8-8 6 2-2 3-4 2-6S5 7 7 5z"` : k === "chilli" || k === "carrot" ? `<path d="M5 6h10l-5 13z"` : `<circle cx="10" cy="12" r="${k === "radish" ? 5.5 : 7}"`} fill="${ICON[k]}" stroke="#2a1631" stroke-width="2" stroke-linejoin="round"/></svg>`;
const FIRST_SIGN = "way";
const hud = (dt: number) => {
  const on = mode === "play" || mode === "pause";
  show("hud", on);
  if (mode === "ad") text("adcoins", t("{n} coins", { n: g.purse }));
  if (!on) {
    if (mode !== "ad") show("hand", false);
    return;
  }
  if (g.purse > shownPurse && once("coin", 70)) {
    tone(1150 + Math.random() * 200, 0.05, "square", 0.03, 1700);
    const c = $("coins");
    if (once("cb", 170)) {
      c.classList.remove("up");
      void c.offsetWidth;
      c.classList.add("up");
    }
  }
  shownPurse = g.purse;
  text("purse", figures(g.purse));
  width("wall", g.wall / 100);
  text("wallN", figures(Math.ceil(g.wall)));
  $("wall").classList.toggle("low", g.wall < 40);
  const n = g.waves.length,
    boss = g.foes.find((f) => f.kind === "boss");
  text("waveN", boss ? t("Big pumpkin") : t("{n} of {all}", { n: Math.max(1, g.wave + 1), all: n }));
  const left = g.coming.length + g.foes.length,
    all = Math.max(
      1,
      g.waves[Math.max(0, g.wave)].reduce((a, q) => a + (q.kind === "stone" ? 0 : q.n), 0),
    );
  width("wave", boss ? boss.hp / boss.max : g.wave < 0 ? 0 : (g.wave + 1 - Math.min(1, left / all)) / n);
  news.t -= dt;
  text("news", news.t > 0 ? news.s : "");
  $("news").className = "big" + (news.bad ? " bad" : "");
  const teach = at === 0 && !save.done.greens;
  html(
    "tip",
    mode !== "play"
      ? ""
      : teach && coach === 0 && g.wave < 1
        ? t("Tap a green square to buy archers for that lane")
        : teach && coach === 1 && g.foes.length
          ? t("Tap a lane: the king goes there and shoots")
          : !teach && g.wave < 0
            ? t(g.level.tip)
            : "",
  );
  /* where nobody is for hire the ground below the wall is empty, so the tip stands there and not on the signs it talks about */
  $("tip").style.top = g.level.shut?.length === 3 ? `${Math.round(W.screen(0, -2.3, 0)[1])}px` : "";
  /* what comes next, above each lane */
  const next = g.wave < 0 || g.rest < 4.5 ? g.next : null;
  const up = g.signs.length ? 3.9 : 5.6;
  for (const l of [0, 1, 2]) {
    const list = mode === "play" && next && !g.outcome ? next.filter((q) => q.lane === l) : [],
      e = $("w" + l);
    show("w" + l, !!list.length);
    if (!list.length) continue;
    html("w" + l, list.map((q) => `<span>${badge(q.kind)}${q.n > 1 ? figures(q.n) : ""}</span>`).join(""));
    const [x, y] = W.screen(LANES[l], FAR - up);
    e.style.left = clamp(x, 38, innerWidth - 38) + "px";
    e.style.top = Math.round(y) + "px";
  }
  const point =
    teach && mode === "play" && !g.outcome
      ? coach === 0 && g.purse >= 40
        ? [LANES[g.next?.[0]?.lane ?? 1], -2.2]
        : coach === 1 && g.foes.length
          ? [g.foes[0].x, g.foes[0].y]
          : null
      : null;
  /* the first signpost: the hand shows it as soon as somebody comes who should go the other way */
  const sign = g.signs[0];
  if (
    mode === "play" &&
    g.level.id === FIRST_SIGN &&
    !save.done[FIRST_SIGN] &&
    !g.turns &&
    !g.outcome &&
    (g.foes.some((f) => f.lane === sign.from && f.y > sign.y) || g.next?.some((q) => q.lane === sign.from))
  ) {
    const [x, y] = W.signSpot(sign);
    hand({ x, y: y + 0.9, tap: performance.now() % 900 < 300 });
  } else hand(point ? { x: point[0], y: point[1], tap: performance.now() % 900 < 300 } : null);
};
const hand = (h: { x: number; y: number; tap: boolean } | null) => {
  show("hand", !!h);
  if (!h) return;
  const [x, y] = W.screen(h.x, h.y, h.y > 0 ? 0.4 : 0),
    e = $("hand");
  e.style.transform = `translate(${x}px,${y}px)`;
  e.classList.toggle("tap", h.tap);
};

/* ---------- cards ---------- */
const star = (on: boolean) =>
    `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m24 4 6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="${on ? "#ffc42e" : "#dccfe0"}" stroke="#2a1631" stroke-width="3.500" stroke-linejoin="round"/></svg>`,
  stars = (n: number) => [0, 1, 2].map((k) => star(k < n)).join("");
const card = (h: string, on: Record<string, () => void>) => {
  finger = -1;
  $("card").innerHTML = h;
  show("modal", true);
  $("modal").scrollTop = 0;
  for (const [id, f] of Object.entries(on)) {
    const b = document.getElementById(id);
    if (b)
      b.onclick = () => {
        wake();
        f();
      };
  }
};
const soundB = () => `<button class="go alt snd" id="sound"></button>`,
  soundOn = () => {
    const b = document.getElementById("sound")!;
    const paint = () => {
      b.textContent = t(between.muted() ? "Sound is off" : "Sound is on");
      b.removeAttribute("aria-label");
    };
    b.onclick = () => {
      ($("mute") as HTMLButtonElement).click();
      paint();
    };
    paint();
  };
/** How many levels there were before the signposts came. */
const OLD = 15;
const theme = (i: number) => (i / 5) | 0;
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && g.outcome?.won) finish();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  show("ad", false);
  show("hand", false);
  mood.play = false;
  const n = total(),
    /* whoever had finished finds more */
    fresh = levels.every((l, k) => k < OLD === !!save.done[l.id]),
    i = levels.findIndex((l, k) => open(k) && !save.done[l.id]),
    go = i < 0 ? levels.length - 1 : i;
  g = new Siege(levels[go]);
  g.archers = [2, 1, 3];
  W.load(theme(go), g.signs);
  card(
    `<h1>${t("King on the wall")}</h1><p>${n ? `${fresh ? `${t("{n} new levels are waiting!", { n: levels.length - OLD })}<br>` : ""}${t("{n} of {all} stars", { n, all: levels.length * 3 })}` : t("You know this ad. This time you can buy the archers.")}</p><button class="go" id="go">${n ? t("Play level {n}", { n: go + 1 }) : t("Play it for real")}</button><div class="levels">${levels.map((l, k) => `<button data-n="${k}" class="${k === go ? "now" : ""}" ${open(k) ? "" : "disabled"} aria-label="${t("Level {level}, {name}, {n} stars", { level: k + 1, name: t(l.name), n: save.done[l.id] ?? 0 })}"><b>${figures(k + 1)}</b><em>${stars(save.done[l.id] ?? 0)}</em></button>`).join("")}</div><div class="two">${soundB()}<button class="go alt" data-all>${t("All games")}</button></div><button id="watch">${t("Watch the fake ad again")}</button>`,
    { go: () => play(go), watch: ad },
  );
  tellUpdated(save, document.querySelector(".levels")!, (_, i) => levels[i].id);
  soundOn();
  document.querySelectorAll<HTMLElement>("[data-n]").forEach(
    (b) =>
      (b.onclick = () => {
        wake();
        play(+b.dataset.n!);
      }),
  );
};
const play = (i: number) => {
  show("modal", false);
  document.querySelectorAll(".pop").forEach((e) => e.remove());
  show("ad", false);
  at = i;
  const l = levels[i];
  g = new Siege(l, (Date.now() % 100000) + 1, save.tries[l.id] ?? 0);
  W.load(theme(i), g.signs);
  mode = "play";
  clock.set(1);
  clock.left = 0;
  endT = 0;
  coach = 0;
  shownPurse = g.purse;
  mood.play = true;
  say(t(l.name), 2.6);
  between.played(t("Level {n}: {name}", { n: i + 1, name: t(l.name) }), l.id);
};
const pause = () => {
  if (mode !== "play" || g.outcome) return;
  mode = "pause";
  mood.play = false;
  card(
    `<h2>${t("Paused")}</h2><p>${t("Level {n}: {name}", { n: at + 1, name: t(g.level.name) })}</p><button class="go" id="on">${t("Keep going")}</button><div class="two"><button class="go alt" id="re">${t("Start over")}</button><button class="go alt" id="all">${t("All levels")}</button></div><div class="two">${soundB()}<button class="go alt" data-all>${t("All games")}</button></div>`,
    { on: resume, re: () => play(at), all: menu },
  );
  soundOn();
};
const resume = () => {
  show("modal", false);
  mode = "play";
  mood.play = true;
};
/** A lane that nobody came down: the signpost sends them all away. */
const empty = (i: number) => !g.harm.some((h) => h.lane === i);
/** On the later levels: what got to the wall, and where it should have gone. */
const told = () => {
  if (!g.signs.length && !g.harm.some((h) => h.by === "bean")) return "";
  const worst = [...g.harm].sort((a, b) => b.dmg - a.dmg)[0],
    can = (l: number) => g.signs.some((s) => s.from === l || s.to === l || s.off === l);
  if (g.signs.length && !g.turns) return t("You never turned the signpost. Tap it, and they go the other way.");
  if (!worst) return "";
  const forks = g.level.shut && !g.archers[worst.lane],
    bows = g.level.shut && !g.guards[worst.lane];
  if (worst.by === "bean")
    return t(
      !g.archers[worst.lane]
        ? g.signs.length && can(worst.lane)
          ? "The beans jumped over the forks. Send them where the archers are."
          : "Beans jump over forks. That lane needs archers."
        : "Beans jump over everything. The king's bolts and archers stop them.",
    );
  if (worst.by === "stone" && can(worst.lane))
    return t("Stones can't read, but whoever pushes them can. Send the pushers the other way.");
  if (g.blown > 3 && forks) return t("The chillies blew up your forks. Send them the other way.");
  if (bows && (worst.by === "cabbage" || worst.by === "potato") && can(worst.lane))
    return t(
      worst.by === "cabbage"
        ? "The cabbages came where only archers stand. Forks hold them off."
        : "The potatoes came where only archers stand. Forks hold them off.",
    );
  return "";
};
/** Says what would have helped, from what was missing. */
const advice = () => {
  const l = g.level,
    none = LANES.findIndex(
      (_, i) => !g.archers[i] && !g.guards[i] && g.has(`a${i}` as Pad) && (!g.signs.length || !empty(i)),
    ),
    more = told();
  if (more) return more;
  return g.purse > 90
    ? t("You had {n} coins left. Spend them earlier.", { n: g.purse })
    : none >= 0
      ? t(
          none === 0
            ? "The left lane had nobody in it."
            : none === 1
              ? "The middle lane had nobody in it."
              : "The right lane had nobody in it.",
        )
      : l.has.includes("f") && g.guards.every((n) => !n) && !l.shut
        ? t("Forks hold them off while the archers shoot.")
        : l.has.includes("b") && !g.bow
          ? t("The king's bow helps in every lane.")
          : l.has.includes("s") && !g.spoon
            ? t("The big spoon hits a whole crowd at once.")
            : t("Point the king at the lane that needs him most.");
};
const finish = () => {
  mode = "end";
  const id = g.level.id,
    o = g.outcome!;
  if (o.won) {
    const last = at === levels.length - 1,
      all = won() === levels.length || (last && won() === levels.length - 1 && !save.done[id]);
    save.done[id] = Math.max(save.done[id] ?? 0, o.stars);
    markWon(save, id);
    delete save.tries[id];
    store();
    card(
      `<h2>${t(last && all ? "You beat the ad!" : "The wall stands!")}</h2><div class="stars">${stars(o.stars)}</div><p>${t("Wall at {n} of 100.", { n: Math.ceil(g.wall) })}${o.stars < 3 ? ` ${t(o.stars < 2 ? "45 gives two stars, 80 gives three." : "80 gives three stars.")}` : ""}</p>${last ? "" : `<button class="go" id="next">${t("Level {n}: {name}", { n: at + 2, name: t(levels[at + 1].name) })}</button>`}<div class="two"><button class="go alt" id="re">${t("Play again")}</button><button class="go alt" id="all">${t("All levels")}</button></div>`,
      { next: () => play(at + 1), re: () => play(at), all: menu },
    );
  } else {
    between.lost();
    const n = (save.tries[id] = Math.min(6, (save.tries[id] ?? 0) + 1));
    store();
    card(
      `<h2>${t("Just like in the ad")}</h2><p>${t("They got over the wall in wave {n} of {all}.", { n: g.wave + 1, all: g.waves.length })} ${advice()}</p><p>${g.level.shut?.length === 3 ? t("They are getting tired: each of them is a little weaker next time.") : t("You start with {n} extra coins next time.", { n: n * 15 })}</p><button class="go" id="re">${t("Try again")}</button><button class="go alt" id="all">${t("All levels")}</button>`,
      { re: () => play(at), all: menu },
    );
  }
  settle($("modal"));
};

/* ---------- the opening: the fake ad, played as badly as they always are ---------- */
const ad = () => {
  show("modal", false);
  g = adGame();
  W.load(0);
  mode = "ad";
  clock.set(1);
  clock.left = 0;
  endT = 0;
  show("ad", true);
  mood.play = true;
};
$("skip").onclick = () => {
  wake();
  menu();
};
$("pause").onclick = () => {
  wake();
  pause();
};

$("fast").onclick = () => {
  wake();
  hurry();
};

/* ---------- the loop ---------- */
const tick = (dt: number) => {
  const run = mode === "play" || mode === "ad";
  if (mode === "play" && dt < 0.1) {
    count++;
    if (dt > 0.024) late++;
    if (count >= 150) {
      if (late > 60 && W.view.ratio > 0.55) W.quality(W.view.ratio * 0.8);
      count = late = 0;
    }
  }
  if (run) {
    if (g.outcome) clock.set(1);
    for (let n = clock.take(dt); n > 0; n--) {
      if (mode === "ad") adStep(g);
      else g.step();
      for (const e of g.events.splice(0)) happen(e);
    }
    mood.tense = g.wall < 40 || g.foes.some((f) => f.kind === "boss");
    if (g.outcome) {
      endT += dt;
      if (endT > (g.outcome.won ? 2 : mode === "ad" ? 2.4 : 1.6)) {
        if (mode === "ad") menu();
        else finish();
      }
    }
  }
  if (mode === "ad") {
    text("cap", adText(g));
    hand(g.outcome ? null : adHand(g));
  }
  if (mode !== "load" && mode !== "pause")
    W.draw(g, dt, run ? clamp(clock.left / DT, 0, 1) : 1, { mark: run && !g.outcome, pads: mode !== "menu" });
  hud(dt);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
(window as any).goBack = () => {
  if (mode === "play" && !g.outcome) {
    pause();
    return true;
  }
  if (mode === "pause" || mode === "end" || mode === "play") {
    menu();
    return true;
  }
  return false;
};
(window as any).wall = {
  get g() {
    return g;
  },
  get mode() {
    return mode;
  },
  get save() {
    return save;
  },
  W,
  levels,
  clock,
  play,
  menu,
  ad,
  tick,
  finish,
  pause,
};
const start = async () => {
  const sorry = (s: string) => card(`<h2>${t("Sorry")}</h2><p>${s}</p>`, {});
  if (!(window as any).THREE) return sorry(t("The 3D library could not be loaded. Check your connection and reload."));
  await fonts();
  try {
    W.init(cv as HTMLCanvasElement);
  } catch (e) {
    console.error(e);
    return sorry(t("This game needs WebGL, which this browser has turned off."));
  }
  if (total() || Object.keys(save.tries).length) menu();
  else ad();
  frames(tick);
};
start();
