// Something is wrong in the tall grass: the nights on the screen, the finger, the text box. The rules are in rules.ts.
import { $, clamp, fonts, frames, keep, leaving, saved, settle, show, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import { nights } from "./nights";
import {
  after,
  allHome,
  begin,
  gateOpen,
  heard,
  lastWay,
  lit,
  mapOf,
  solve,
  type Helper,
  type Map as Wood,
  type Move,
  type Night,
  type State,
} from "./rules";
import { draw, type Scene } from "./scene";
import { air, play, wake } from "./sound";
import { sprite } from "./sprites";
import { BACK, CAN, NAME, THE_END, THE_LAST, WHISPER, chapters, leftText } from "./story";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause" | "caught" | "morning";
interface Save {
  /** 1: you got home. 2: everybody did. */
  done: Record<string, number>;
  /** Who was left behind in which night. */
  left: Record<string, string>;
  seen: boolean;
  /** No flicker and no slipping picture. */
  calm: boolean;
}
let save: Save = { done: {}, left: {}, seen: false, calm: false };
const levels = nights.map((n, i) => ({ ...n, ...chapters[i >> 2].nights[i % 4], chapter: i >> 2 }));
type Level = (typeof levels)[number];
/** Who is left behind comes back two nights later. */
const LATER = 2;
let level: Level = levels[0],
  m: Wood = mapOf(level),
  s: State = begin(m),
  from: State = s,
  past: State[] = [],
  /** How much of the last step is over, 1: all of it. */
  gone = 1,
  way: Move[] = [],
  target = -1,
  /** The creature that is about to be put down. */
  armed = -1,
  haunt: { night: string; who: Helper } | null = null,
  /** Looks for the last step from which everybody could still get home. `ago`: so many steps ago that was, 0 if nobody knows. */
  looking: ReturnType<typeof lastWay> | null = null,
  ago = 0,
  /** What the box says before that, after "Show me". */
  stuck = "",
  mode: Mode = "menu",
  time = 0,
  walked = 0,
  endAt = -1,
  slip = 0,
  undone = 0,
  /** The step at which the box said something last. */
  spoke = 0,
  slipT = 5,
  won = 0,
  adT = 0,
  adN = 0;
/** So many nights there were at first. */
const OLD = 24;
/** How wrong the picture and the tune are, chapter by chapter. A year later it begins quietly again. */
const ODD = [0, 1, 2, 3, 4, 5, 2, 3, 4];
const store = () => keep("grass", JSON.stringify(save)),
  calm = () => save.calm || still,
  STEP = 0.15;

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  view = { w: 1, h: 1, dpr: 1, k: 48, x: 0, y: 0 };
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  view.dpr = Math.min(between.dots(), 3);
  view.w = innerWidth;
  view.h = innerHeight;
  cv.width = Math.round(view.w * view.dpr);
  cv.height = Math.round(view.h * view.dpr);
  const flat = innerHeight < 540 && innerWidth > innerHeight;
  document.body.classList.toggle("flat", flat);
  const top = flat ? px("--sat") + 2 : 54 + px("--sat"),
    low = flat ? px("--sab") + 2 : $("panel").offsetHeight + 8 + px("--sab"),
    room = view.h - top - (mode === "ad" ? 40 : low),
    most = Math.min(room / m.h, (flat ? view.w * 0.56 : view.w - 6) / m.w, 84);
  /* a whole number of dots for every dot of the drawing */
  view.k = (Math.max(2, Math.floor((most * view.dpr) / 16)) * 16) / view.dpr;
  view.x = flat ? 8 + (view.w * 0.56 - 8 - view.k * m.w) / 2 : (view.w - view.k * m.w) / 2;
  view.y = top + (room - view.k * m.h) / 2;
  document.body.style.setProperty("--left", `${Math.round(view.x + view.k * m.w + 12)}px`);
};
const scene = (): Scene => ({
  m,
  s,
  from,
  t: clamp(gone, 0, 1),
  time: calm() ? 1 : time,
  mood: level.chapter,
  glow: mode === "play" ? spots().map((q) => q.c) : [],
  target: mode === "play" && way.length ? target : -1,
  hollow: m.n.strange.map((_, i) => (haunt && i === m.n.strange.length - 1 ? haunt.who : "wim")),
  walk: walked,
  slip,
  calm: calm(),
  won,
});

/* ---------- the text box ---------- */
let words = "",
  shown = 0;
const say = (w: string) => {
  if (w === words) return;
  words = w;
  shown = calm() ? w.length : 0;
  $("say").textContent = w.slice(0, shown);
  $("full").textContent = w;
};
const type = (dt: number) => {
  if (shown >= words.length) return;
  const was = Math.floor(shown);
  shown = Math.min(words.length, shown + dt * 55);
  if (Math.floor(shown) !== was) {
    $("say").textContent = words.slice(0, Math.floor(shown));
    if (Math.floor(shown / 3) !== Math.floor(was / 3)) play("type");
  }
};

/* ---------- the creatures below ---------- */
const face = (h: Helper | "home") => {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  c.getContext("2d")!.drawImage(sprite(h), 0, 0);
  return c.toDataURL();
};
const bar = () => {
  $("with").innerHTML = m.n.with
    .map((h, i) => {
      const p = s.help[i],
        text = p === -1 ? t("put down") : p === -2 ? t("gone") : t("fetch");
      return `<button data-i="${i}" class="${p === -1 ? "" : p === -2 ? "gone" : "out"}${armed === i ? " on" : ""}"${p === -2 ? " disabled" : ""} aria-label="${NAME[h]}: ${text}"><img alt="" src="${face(h)}"><b>${NAME[h]}</b><i>${text}</i></button>`;
    })
    .join("");
  ($("undo") as HTMLButtonElement).disabled = !past.length;
};
/** Where the creature in the hand can go. */
const spots = () =>
  armed < 0
    ? []
    : [0, 1, 2, 3].flatMap((dir) => {
        const v: Move = { do: "put", who: armed, dir };
        return after(m, s, v) ? [{ c: m.next[s.you][dir], v }] : [];
      });

/* ---------- what happens ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const count = () => levels.filter((l) => save.done[l.id] === 2).length;
/** The night with somebody in it who was left behind two nights before. */
const nightOf = (l: Level): { n: Night; haunt: typeof haunt } => {
  const old = levels[levels.indexOf(l) - LATER],
    who = old && save.done[old.id] === 1 ? (save.left[old.id]?.split(" ")[0] as Helper) : undefined;
  if (!old || !who || !(who in NAME) || !l.ghost) return { n: l, haunt: null };
  return { n: { ...l, strange: [...l.strange, { kind: "hollow", at: l.ghost }] }, haunt: { night: old.id, who } };
};
const start = (id: string) => {
  wake();
  level = levels.find((l) => l.id === id)!;
  const q = nightOf(level);
  haunt = q.haunt;
  m = mapOf(q.n);
  s = from = begin(m);
  past = [];
  way = [];
  looking = null;
  gone = 1;
  spoke = 0;
  armed = target = endAt = -1;
  won = 0;
  air.wrong = ODD[level.chapter];
  mode = "play";
  only("hud", "panel");
  $("name").textContent = level.name;
  $("sub").textContent = t("Night {n}", { n: levels.indexOf(level) + 1 });
  words = "";
  say(
    haunt
      ? t("{name} is back. It has no eyes now. It takes one step while you take two.", { name: NAME[haunt.who] })
      : level.before,
  );
  bar();
  size();
  between.played(t("Night {n}, {name}", { n: levels.indexOf(level) + 1, name: level.name }), level.id);
};
/** Steps ago, in words, and whom the way home was for. */
const wasWay = () =>
  m.n.with.length
    ? ago > 1
      ? t("{n} steps ago there was still a way home for everybody.", { n: ago })
      : t("One step ago there was still a way home for everybody.")
    : ago > 1
      ? t("{n} steps ago there was still a way home.", { n: ago })
      : t("One step ago there was still a way home.");
/** A little of the search in every picture. */
const look = () => {
  if (!looking) return;
  const t0 = performance.now();
  let a = looking.next();
  while (!a.done && performance.now() - t0 < 12) a = looking.next();
  if (!a.done) return;
  looking = null;
  ago = a.value ?? 0;
  if (!s.end) say(`${stuck} ${ago ? wasWay() : t("Take some steps back.")}`);
};
const act = (v: Move) => {
  const n = after(m, s, v);
  if (!n) return false;
  looking = null;
  const was = gateOpen(m, s),
    saw = s.mind.filter((q) => q >= 0).length;
  past.push(s);
  if (past.length > 400) past.shift();
  from = s;
  s = n;
  gone = 0;
  armed = -1;
  play(v.do === "put" ? "put" : v.do === "take" ? "take" : "step");
  if (gateOpen(m, s) !== was) play("gate");
  if (s.mind.filter((q) => q >= 0).length > saw) {
    play("see");
    way = [];
  }
  /* somebody was walked over */
  s.help.forEach((h, i) => {
    if (h === -2 && from.help[i] !== -2) {
      play("no");
      way = [];
      say(t("{name} is gone. Something walked over it.", { name: NAME[m.n.with[i]] }));
    }
  });
  /* it sings, and nobody comes: not the song counts, but whether they can see who sings */
  const deaf = v.do === "put" && m.n.with[v.who] === "skree" && !s.end && !heard(m, s);
  /* who comes back has taken the first word */
  if (haunt && level.chapter > 5 && past.length === 1) {
    say(level.before);
    spoke = past.length;
  } else if (deaf) {
    say(t("Skree sings, but no tall one can see it here. They come only when they see it."));
    spoke = past.length;
  } else if (v.do === "put" && level.chapter < 4 && !past.some((q) => q.help[v.who] !== -1)) {
    say(CAN[m.n.with[v.who]]);
    spoke = past.length;
  } else if (past.length > spoke + 9 && !s.end) {
    /* the night has something to say, too */
    spoke = past.length;
    const l = WHISPER[level.chapter];
    say(l[(levels.indexOf(level) + (past.length >> 2)) % l.length]);
  }
  if (s.end) {
    way = [];
    endAt = time + (s.end === "home" ? 0.5 : 0.35);
    ago = 0;
    if (s.end === "caught") looking = lastWay(m, past);
  }
  bar();
  return true;
};
const undo = (steps = 1) => {
  if (!past.length || (mode !== "play" && mode !== "caught")) return;
  wake();
  looking = null;
  past.length -= Math.min(steps, past.length) - 1;
  const back = past.pop()!;
  spoke = Math.min(spoke, past.length);
  s = from = back;
  gone = 1;
  way = [];
  armed = endAt = -1;
  mode = "play";
  show("card", false);
  only("hud", "panel");
  play("back");
  say(BACK[undone++ % BACK.length]);
  bar();
};
const WHY: Record<string, string> = {
  shade: t("It saw you in the open. In the tall grass it only finds you when it is right beside you."),
  twin: t("You met yourself. When you go left it goes right, up and down are the same."),
  still: t("You looked away. It only moves behind your back."),
  hollow: t("It is slow, but it always knows where you are. One step for two of yours."),
  small: t("It took your hand. It goes where you were three turns ago, so don't stay, and don't turn round into it."),
};
const caught = () => {
  mode = "caught";
  play("lost");
  between.lost();
  const i = s.foes.indexOf(s.you),
    kind = m.n.strange[i]?.kind ?? "shade";
  card(
    `<h2>${t("It has you")}</h2><p>${WHY[kind]}${lit(m, s, s.you) ? ` ${t("The light doesn't help against somebody right beside you.")}` : ""}${ago > 1 ? ` ${wasWay()}` : ""}</p>${ago > 1 ? `<button class="go" id="far">${t("{n} steps back", { n: ago })}</button><div class="two many"><button id="bk">${t("One step back")}</button>` : `<button class="go" id="bk">${t("One step back")}</button><div class="two">`}<button id="ag">${t("The whole night again")}</button><button id="lv">${t("Nights")}</button></div>`,
    true,
  );
  const back = ago;
  if (back > 1) $("far").onclick = () => undo(back);
  $("bk").onclick = () => undo();
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
  settle($("card"));
};
const morning = () => {
  mode = "morning";
  const all = allHome(s),
    before = save.done[level.id] ?? 0,
    lost = m.n.with.filter((_, i) => s.help[i] !== -1),
    i = levels.indexOf(level),
    next = levels[i + 1];
  let extra = "";
  if (all) {
    save.done[level.id] = 2;
    markWon(save, level.id);
    delete save.left[level.id];
    if (haunt) {
      save.done[haunt.night] = 2;
      markWon(save, haunt.night);
      delete save.left[haunt.night];
      extra = `<p>${t("<b>{name} followed you home.</b> It has its eyes again, and it is hungry.", { name: NAME[haunt.who] })}</p>`;
    }
  } else if (before < 2) {
    save.done[level.id] = 1;
    markWon(save, level.id);
    save.left[level.id] = lost.join(" ");
  }
  store();
  play(all ? "won" : "half");
  /* the first story ends with its last night, the second one with the very last */
  const whole = (l: Level[]) => l.every((q) => save.done[q.id] === 2),
    ends = next ? i === OLD - 1 && whole(levels.slice(0, OLD)) : whole(levels),
    text = all ? (ends ? (next ? THE_END : THE_LAST) : level.after) : leftText(lost);
  card(
    `<div class="moon">${m.n.with
      .map((h, k) => {
        const name = NAME[h],
          here = s.help[k] === -1;
        return `<img alt="${here ? name : t("{name}, left behind", { name })}" class="${here ? "" : "gone"}" src="${face(h)}">`;
      })
      .join(
        "",
      )}</div><h2>${all ? (m.n.with.length ? t("Everybody is home") : t("Home")) : t("You are home")}</h2><p>${text}</p>${extra}${all ? "" : `<p>${before === 2 ? t("But you know that there is a way.") : levels[i + LATER] ? t("There is a way to bring everybody home.") : t("Go back for it. There is a way.")}</p>`}${next ? `<button class="go" id="nx">${t("Next night")}</button>` : ""}<div class="two"><button id="ag">${all ? t("Again") : t("Go back out")}</button><button id="lv">${t("Nights")}</button></div>`,
    true,
  );
  if (next) $("nx").onclick = () => start(next.id);
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
  settle($("card"));
};
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && s.end === "home") morning();
};
leaving(keepWin);
/* ---------- menus ---------- */
/** Two nights ahead of the ones that are done are open. */
const isOpen = (i: number) => i <= levels.filter((l) => save.done[l.id]).length + 1;
const paint = () => {
  const n = count(),
    next =
      levels.find((l, i) => !save.done[l.id] && isOpen(i)) ?? levels.find((l) => save.done[l.id] !== 2) ?? levels[0];
  $("total").innerHTML = t("<b>{n}</b> of {all} nights", { n, all: levels.length });
  /* somebody who had come to the end of the first story */
  if (levels.slice(0, OLD).every((l) => save.done[l.id]) && !levels.slice(OLD).some((l) => save.done[l.id]))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new nights are waiting!", { n: levels.length - OLD })}<br>`);
  $("go").textContent = levels.some((l) => save.done[l.id])
    ? t("Night {n}", { n: levels.indexOf(next) + 1 })
    : t("Play");
  $("go").onclick = () => start(next.id);
  $("chapters").innerHTML = chapters
    .map(
      (c, k) =>
        `<section${isOpen(k * 4) ? "" : ' class="shut"'}><h2>${c.title}</h2><p>${isOpen(k * 4) ? c.blurb : t("Not yet.")}</p><div class="tiles">${levels
          .filter((l) => l.chapter === k)
          .map((l) => {
            const i = levels.indexOf(l),
              d = save.done[l.id],
              which = { n: i + 1, name: l.name },
              how =
                d === 2
                  ? t("Night {n}, {name}, everybody is home", which)
                  : d
                    ? t("Night {n}, {name}, somebody was left behind", which)
                    : t("Night {n}, {name}, not done", which),
              left = (save.left[l.id] ?? "").split(" "),
              who = l.with
                .map(
                  (h) => `<img alt="" class="${d === 2 || (d && !left.includes(h)) ? "" : "gone"}" src="${face(h)}">`,
                )
                .join("");
            return `<button data-id="${l.id}"${isOpen(i) ? "" : " disabled"} class="${d === 2 ? "full" : d ? "half" : ""}" aria-label="${how}"><b>${figures(i + 1)}</b><span>${isOpen(i) ? who || `<img alt="" class="${d ? "" : "gone"}" src="${face("home")}">` : ""}</span></button>`;
          })
          .join("")}</div></section>`,
    )
    .join("");
  tellUpdated(save, $("chapters"));
};
$("chapters").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b && !b.disabled) start(b.dataset.id!);
};
const menu = () => {
  mode = "menu";
  only("menu");
  paint();
  const out = levels.filter((l) => save.done[l.id] === 1).length;
  $("out").textContent = out
    ? out === 1
      ? t("Somebody is still out there, from one night.")
      : t("Somebody is still out there, from {n} nights.", { n: out })
    : t("A night counts when everybody is home.");
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
/** The rules of a night in few words, for the pause card. */
const SHORT: Record<Helper, string> = {
    lumi: t("Nobody walks in its light. Whoever stands right beside you still reaches you."),
    dob: t("Heavy, and in everybody's way."),
    skree: t("The tall ones go to it when they can see it, and listen."),
    wim: t("Carries you over water."),
  },
  KIND: Record<string, string> = {
    shade: t("The tall ones see along lines, and go where they saw you."),
    twin: t("The other one mirrors you: left is right."),
    still: t("The ones that stand move behind your back."),
    hollow: t("The slow one takes one step for two of yours."),
    small: t("The small one goes where you were three turns ago. It is heavy enough for a stone."),
  };
const flicker = () => (save.calm ? t("Flicker off") : t("Flicker on"));
const pause = () => {
  keepWin();
  if (mode !== "play") return;
  mode = "pause";
  way = [];
  const kinds = [...new Set(m.n.strange.map((q) => q.kind))];
  card(
    `<h2>${level.name}</h2><ul>${m.n.with.map((h) => `<li><img alt="" src="${face(h)}">${SHORT[h]}</li>`).join("")}${kinds.map((k) => `<li>${KIND[k]}</li>`).join("")}${m.stones.length ? `<li>${t("Something heavy on a stone opens all gates.")}</li>` : ""}</ul><button class="go" id="on">${t("Go on")}</button><div class="two many"><button id="ag">${t("Start again")}</button><button id="hp">${t("Show me")}</button><button id="fl" aria-pressed="${!save.calm}">${flicker()}</button><button id="lv">${t("Nights")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
  $("hp").onclick = help;
  $("fl").onclick = () => {
    save.calm = !save.calm;
    store();
    $("fl").textContent = flicker();
    $("fl").setAttribute("aria-pressed", `${!save.calm}`);
  };
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};
/** The next three steps of a way that brings everybody home, from here. */
const help = () => {
  resume();
  const a = solve(m, 300000, s);
  if (!a.all) {
    stuck = a.any ? t("From here somebody has to stay.") : t("From here nobody gets home.");
    looking = lastWay(m, past);
    play("no");
    return;
  }
  way = a.all.slice(0, 3);
  target = -1;
  say(t("Your feet know the way for three steps."));
};

/* ---------- the fake ad ---------- */
const AD_TEXT = [
  t("Catch them ALL!!"),
  t("So CUTE!!!"),
  t("Only 1% stay in the grass!"),
  t("WHY does he go THERE?!"),
  t("IT CAUGHT YOU!!!"),
];
const startAd = () => {
  mode = "ad";
  level = levels[0];
  haunt = null;
  m = mapOf(AD);
  s = from = begin(m);
  past = [];
  way = [];
  gone = 1;
  armed = endAt = -1;
  won = 0;
  air.wrong = 0;
  only("ad");
  size();
  adT = 0;
  adN = 0;
  $("cap").textContent = AD_TEXT[0];
};
const AD: Night = {
  id: "ad",
  name: "",
  rows: ["##.#...", "#..,,.#", "...,,..", ".#.....", "....#..", ",,....#", ",,.#...", "#......", "##...##"],
  you: [3, 8],
  with: [],
  strange: [{ kind: "shade", at: [5, 0] }],
};
const adTick = (dt: number) => {
  adT += dt;
  const dirs = [0, 3, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0];
  if (adT > 1.2 && !s.end && gone >= 1 && adN < dirs.length && adT > 1.2 + adN * 0.62) {
    const n = after(m, s, { do: "go", dir: dirs[adN] });
    adN++;
    if (n) {
      from = s;
      s = n;
      gone = 0;
      play("step");
      if (s.mind[0] >= 0) play("see");
    }
  }
  const w = s.end ? 4 : s.mind[0] >= 0 ? 3 : adT < 1.6 ? 0 : adT < 3.4 ? 1 : 2;
  if ($("cap").textContent !== AD_TEXT[w]) {
    $("cap").textContent = AD_TEXT[w];
    if (w === 4) {
      play("lost");
      endAt = adT + 2.6;
    }
  }
  if ((s.end && adT > endAt) || adT > 14) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Tap where you want to go. Everything out there moves only when you do, and you can always take a step back.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`,
  );
  $("st").onclick = () => start(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
/** The way over free squares, as steps. Nobody out there is asked. */
const path = (to: number, beside = false): Move[] | null => {
  const open = gateOpen(m, s),
    came = new Map<number, [number, number]>([[s.you, [-1, -1]]]),
    line = [s.you],
    can = (c: number) =>
      c >= 0 &&
      m.cell[c] !== "#" &&
      (m.cell[c] !== "G" || open) &&
      (m.cell[c] !== "~" || s.help[m.n.with.indexOf("wim")] === c) &&
      !s.foes.includes(c) &&
      (m.cell[c] !== "H" || c === to) &&
      !s.help.some((h, i) => h === c && m.n.with[i] !== "wim");
  for (const c of line) {
    if (beside ? m.next[c].includes(to) || c === to : c === to) {
      const out: Move[] = [];
      for (let q = c; q !== s.you; q = came.get(q)![0]) out.unshift({ do: "go", dir: came.get(q)![1] });
      return out;
    }
    m.next[c].forEach((n, dir) => {
      if (!came.has(n) && can(n)) {
        came.set(n, [c, dir]);
        line.push(n);
      }
    });
  }
  return null;
};
const arm = (i: number) => {
  if (mode !== "play" || gone < 0.6) return;
  wake();
  way = [];
  const h = s.help[i];
  if (h === -1) {
    armed = armed === i ? -1 : i;
    if (armed >= 0 && !spots().length) {
      armed = -1;
      play("no");
      say(
        m.n.with[i] === "wim" ? t("Wim only goes into water, right beside you.") : t("There is no room for it here."),
      );
    }
  } else if (h >= 0) fetch(i);
  bar();
};
/** Go there and take it. */
const fetch = (i: number) => {
  const p = path(s.help[i], true);
  if (!p) {
    play("no");
    return say(t("You can't get to {name} from here.", { name: NAME[m.n.with[i]] }));
  }
  way = [...p, { do: "take", who: i }];
  target = s.help[i];
};
const tap = (c: number) => {
  if (mode !== "play" || s.end) return;
  way = [];
  if (armed >= 0) {
    const q = spots().find((o) => o.c === c);
    armed = -1;
    bar();
    if (q) act(q.v);
    return;
  }
  const i = s.help.indexOf(c);
  if (i >= 0 && !(m.n.with[i] === "wim" && !m.next[s.you].includes(c) && c !== s.you)) {
    /* on Wim one can also walk: a tap on it from beside goes over, the button takes it back */
    if (m.n.with[i] !== "wim") return fetch(i);
  }
  if (c === s.you) {
    act({ do: "wait" });
    return;
  }
  const p = path(c);
  if (!p) {
    play("no");
    const k = m.cell[c];
    return say(
      k === "G"
        ? t("The gate is shut. Something heavy has to be on a stone.")
        : k === "~"
          ? t("It is deep. You don't want to know how deep.")
          : k === "#"
            ? t("Only trees. Mostly.")
            : t("There is no way there."),
    );
  }
  way = p;
  target = c;
};
let down: { x: number; y: number; id: number } | null = null;
cv.addEventListener("pointerdown", (e) => {
  wake();
  down = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
cv.addEventListener("pointerup", (e) => {
  if (!down || down.id !== e.pointerId) return;
  const dx = e.clientX - down.x,
    dy = e.clientY - down.y,
    x = Math.floor((down.x - view.x) / view.k),
    y = Math.floor((down.y - view.y) / view.k);
  down = null;
  if (mode !== "play") return;
  if (Math.hypot(dx, dy) > 24) {
    way = [];
    armed = -1;
    way = [{ do: "go", dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0 }];
    target = -1;
    bar();
    return;
  }
  if (x >= 0 && y >= 0 && x < m.w && y < m.h) tap(y * m.w + x);
});
cv.addEventListener("pointercancel", () => (down = null));
$("with").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b) arm(+b.dataset.i!);
};
$("undo").onclick = () => undo();
$("wait").onclick = () => {
  if (mode !== "play" || gone < 0.6) return;
  wake();
  way = [];
  act({ do: "wait" });
};
$("home").onclick = pause;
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
    else if (mode === "over" || mode === "morning" || mode === "caught") menu();
    return;
  }
  if (e.key === "z" || e.key === "Backspace") return undo();
  if (mode !== "play") return;
  const dir = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key);
  if (dir >= 0) {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    if (armed >= 0) {
      const q = spots().find((o) => o.v.do === "put" && o.v.dir === dir);
      if (q) act(q.v);
      return;
    }
    if (way.length < 2) way.push({ do: "go", dir });
    target = -1;
  } else if (/^[1-4]$/.test(e.key) && +e.key <= m.n.with.length) arm(+e.key - 1);
  else if (e.key === " " && !(e.target as HTMLElement).closest?.("button")) {
    e.preventDefault();
    if (gone >= 0.6) act({ do: "wait" });
  }
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

const tick = (dt: number) => {
  time += dt;
  if (mode === "menu") return;
  gone += dt / STEP;
  if (gone < 1) walked += dt / STEP;
  type(dt);
  if (mode === "ad") adTick(dt);
  if (mode === "play") {
    look();
    /* the card waits for the answer, but not for long */
    if (s.end && time >= endAt + (looking ? 2 : 0) && gone >= 1) (s.end === "home" ? morning : caught)();
    else if (!s.end && gone >= 1 && way.length) {
      const v = way.shift()!;
      if (!act(v)) {
        way = [];
        play("no");
      }
    }
  }
  if (mode === "morning") won = Math.min(0.5, won + dt * 0.8);
  /* now and then the picture slips, more often from chapter to chapter */
  slipT -= dt;
  if (slipT < 0) {
    slip = slip ? 0 : level.chapter ? Math.floor(time * 100) : 0;
    slipT = slip ? 0.09 : 9 - ODD[level.chapter] * 1.3 + (Math.floor(time * 10) % 5);
  }
  draw(g, view, scene());
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "morning" || mode === "caught") menu();
    else return false;
    return true;
  },
  grass: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get m() {
      return m;
    },
    get s() {
      return s;
    },
    get busy() {
      return gone < 1 || way.length > 0 || endAt >= 0;
    },
    get said() {
      return words;
    },
    get haunt() {
      return haunt;
    },
    levels,
    start,
    menu,
    tick,
    act,
    tap,
    undo,
    solve: (most?: number) => solve(m, most, s),
    /** The middle of a square on the screen. */
    xy: (c: number) => [view.x + ((c % m.w) + 0.5) * view.k, view.y + (Math.floor(c / m.w) + 0.5) * view.k],
  },
});
save = saved("grass", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.left || typeof save.left !== "object") save.left = {};
for (const k in save.left) if (typeof save.left[k] !== "string") delete save.left[k];
save.calm = !!save.calm;
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
