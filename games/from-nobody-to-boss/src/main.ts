// From nobody to boss: the finger, the hours of a day, the cards and the list of days.
import { $, figures, fonts, frames, keep, leaving, makeBits, saved, settle, show, still, t } from "../../../shared/kit";
import { dayNow, wonDay } from "../../../shared/day";
import { markWon, tellUpdated } from "../../../shared/updated";
import { curve, type G } from "./brush";
import { thing } from "./people";
import * as R from "./rules";
import { layout, middle, paint, placeAt, planOf, type Shown, type View, type Walker } from "./scene";
import { play, wake, type Sound } from "./sound";
import { todayOf } from "./today";
import { AD, chapters, days, THE_END, type Day } from "./towns";
import { about, AGAIN, bed, journey, lossOf, PLACES, wont } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause";
interface Save {
  /** 1: the boss, 2: the boss, and with a heart. */
  done: Record<string, number>;
  seen: boolean;
  /** The day of the day: which one was won last, how many in a row, and how well, as in done. */
  today: { day: number; row: number; stars?: number };
  /** The day of the day, left in the middle: where they went so far. */
  half?: { day: number; did: string };
}
/** One hour that can be watched. */
interface Hour {
  me: Walker;
  rat: Walker | null;
  t: number;
  gone: number;
  work: boolean;
  long: number;
  /** Fast asleep. */
  bed?: boolean;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  day: Day = days[0],
  /** Whose day of the day is open. It stays that one, also when it is won after midnight or tried again. */
  date = 0,
  w: R.Town = day.town,
  s: R.State = R.begin(w),
  past: R.State[] = [],
  went: number[] = [],
  mode: Mode = "menu",
  time = 0,
  pick = -1,
  tip = -1,
  mood: Shown["mood"] = "look",
  film: Hour[] = [],
  filmU = 0,
  /** The night, and how much of it is still there in the morning. */
  dim = 0,
  to: R.State | null = null,
  /** What comes when the last hour is over. */
  after: (() => void) | null = null,
  wait = 0,
  pending: (() => void) | null = null,
  finger: [number, number, number] | null = null,
  adT = 0,
  adStep = 0;
const store = () => keep("boss", JSON.stringify(save)),
  bits = makeBits(),
  isToday = () => day.id === "today";
/** Whoever leaves the day of the day in the middle finds it as it was. */
const keepHalf = () => {
  if (!isToday()) return;
  delete save.half;
  if (went.length && !R.isBoss(to ?? s)) save.half = { day: date, did: went.join("") };
  store();
};

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  screen_ = { w: 1, h: 1, dpr: 1 };
let v: View = { k: 1, x: 0, y: 0, h: 130, sun: { x: 0, y: 0, w: 1 } };
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  screen_.dpr = between.dots();
  screen_.w = innerWidth;
  screen_.h = innerHeight;
  cv.width = Math.round(screen_.w * screen_.dpr);
  cv.height = Math.round(screen_.h * screen_.dpr);
  const flat = innerHeight < 540 && innerWidth > innerHeight,
    left = flat ? Math.round(screen_.w * 0.58) : 0;
  document.body.classList.toggle("flat", flat);
  document.body.style.setProperty("--left", `${left}px`);
  if (mode === "menu") return;
  const top = px("--sat") + (flat ? 4 : mode === "ad" ? 128 : 54),
    low = mode === "ad" ? 14 : $("panel").offsetHeight + 8,
    wide = Math.min(screen_.w - 4, 640),
    x = flat ? 2 : (screen_.w - wide) / 2,
    room = flat ? left - 4 : wide,
    sw = Math.min(room - 44, 520);
  v = layout(
    { x, y: top + 46, w: room, h: screen_.h - top - 46 - (flat ? 6 : low) - px("--sab") },
    { x: x + (room - sw) / 2, y: top + 15, w: sw },
  );
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const icons = new Map<string, string>();
const icon = (k: Parameters<typeof thing>[1]) => {
  if (!icons.has(k)) {
    const c = document.createElement("canvas");
    c.width = c.height = 72;
    const e = c.getContext("2d")!;
    e.translate(36, 36);
    e.scale(2.5, 2.5);
    thing(e, k);
    icons.set(k, c.toDataURL());
  }
  return `<img alt="" src="${icons.get(k)}">`;
};
let said = "";
const say = (name: string, text = "", more = "") => {
  const html = `${name ? `<b>${name}</b>` : ""}${text ? `<span>${text}</span>` : ""}${more ? `<em>${more}</em>` : ""}`;
  if (said !== html) $("say").innerHTML = said = html;
};
/** Level, coins and hands, and what can be pressed. */
const strip = () => {
  const n = s.friend ? 2 : 1,
    /* whoever has more than the chair needs is not "7 of 6" */
    top = w.deals[R.TOP]!.lv!,
    has = Array.from({ length: n }, (_, i) => (s.held[i] ? icon(s.held[i]) : `<u></u>`)).join("");
  $("strip").innerHTML =
    `<div><i>${t("Level")}</i><b>${s.level > top ? figures(s.level) : t("{n}<small> of {all}</small>", { n: s.level, all: top })}</b></div><div><i>${t("Coins")}</i><b>${icon("coin")}${figures(s.coins)}</b></div><div><i>${t(n > 1 ? "Four hands" : "Hands")}</i><b>${has}</b></div><div class="${s.heart ? "" : "no"}"><i>${t("Heart")}</i><b>${icon("heart")}</b></div>`;
  ($("back") as HTMLButtonElement).disabled = !past.length && !thrown;
  const r = pick < 0 || pick === R.SLEEP ? null : R.trip(w, s, pick),
    none = R.moves(w, s).length === 1,
    bed = mode === "play" && R.canSleep(w, s) && !busy() && (!r || (!!r.no && (none || tomorrow(pick, r.no))));
  ($("do") as HTMLButtonElement).disabled = !bed && (!r || !!r.no);
  $("do").innerHTML = bed
    ? `${icon("moon")}${t(pick === R.SLEEP ? "Good night!" : "Sleep")}`
    : t(r && !r.no ? "Go!" : "Go");
  $("do").classList.toggle("bed", bed);
  /* nothing else is left today */
  $("do").classList.toggle("now", bed && none);
  const n1 = days.indexOf(day) + 1;
  $("sub").textContent = isToday()
    ? t("Hill of the day")
    : w.nights
      ? t("{n} of {all}, day {day} of {days}", { n: n1, all: days.length, day: s.day + 1, days: w.nights + 1 })
      : t("Day {n} of {all}", { n: n1, all: days.length });
};
const busy = () => film.length > 0 || !!to;

/* ---------- a day ---------- */
const ask = () => say("", t("Where to? Tap a place."));
/** The places from before, without walking there again. A day that was lost goes on one step before that. */
const goOn = (did: string) => {
  for (const c of did) {
    const i = +c,
      r = w.deals[i] && R.trip(w, s, i);
    if (!r || r.no || R.isBoss(r.s) || r.s.gone & (1 << R.TOP) || !R.moves(w, r.s).length) break;
    past.push(s);
    went.push(i);
    s = r.s;
  }
};
const start = (id: string, over = false) => {
  wake();
  /* "a new morning" stays on the same day, the list asks for the day that is now */
  if (id === "today" && (mode === "menu" || !date)) date = dayNow();
  day = id === "today" ? todayOf(date) : days.find((d) => d.id === id)!;
  w = day.town;
  s = R.begin(w);
  past = [];
  went = [];
  thrown = null;
  film = [];
  to = after = pending = null;
  pick = tip = -1;
  mood = "look";
  dim = 0;
  finger = null;
  bits.clear();
  if (isToday()) {
    if (save.half?.day === date && !over) goOn(save.half.did);
    else keepHalf();
  }
  mode = "play";
  only("hud", "panel");
  $("name").textContent = t(day.name);
  say(
    "",
    t(day.before),
    id === "a1" || (isToday() && !Object.keys(save.done).length) ? t("Tap a place to see what it is.") : "",
  );
  strip();
  size();
  if (isToday()) between.played(t("Hill of the day"));
  else between.played(`${figures(days.indexOf(day) + 1)}, ${t(day.name)}`, day.id);
};
/** A day that somebody has thrown away for a new morning: "Back" can still fetch it. */
let thrown: { s: R.State; past: R.State[]; went: number[] } | null = null;
const anew = () => {
  const q = { s: to ?? s, past, went };
  start(day.id, true);
  if (q.past.length < 2) return;
  thrown = q;
  say("", t(day.before), t("“Back” returns to the day you had."));
  strip();
};
const here = (i: number): Walker => ({ a: i, b: i, u: 0 });
/** The hours between now and then, one by one. */
const hoursOf = (i: number, r: R.Trip): Hour[] => {
  const l: Hour[] = [],
    way = [s.at, ...R.road(w, s.at, i)],
    d = w.deals[i]!;
  let q = s;
  const one = (me: Walker, work: boolean, long: number) => {
    const n = R.later(w, q, 1);
    l.push({ me, rat: w.rival ? { a: q.rat, b: n.rat, u: 0 } : null, t: q.t, gone: q.gone, work, long });
    q = n;
  };
  for (let k = 0; k < r.walk; k++) one({ a: way[k], b: way[k + 1], u: 0 }, false, 0.46);
  for (let k = 0; k < r.wait; k++) one(here(i), false, 0.3);
  q = { ...q, done: q.done | (1 << i), at: i };
  for (let k = 0; k < d.t; k++) one(here(i), true, 0.5);
  return l;
};
/** The rest of the evening, and the night. */
const nightOf = (): Hour[] => {
  const l: Hour[] = [];
  let q = s;
  const one = (long: number, bed: boolean) => {
    const n = q.t < w.dusk ? R.later(w, q, 1) : q;
    l.push({
      me: here(s.at),
      rat: w.rival ? { a: q.rat, b: n.rat, u: 0 } : null,
      t: q.t,
      gone: q.gone,
      work: false,
      long,
      bed,
    });
    q = n;
  };
  while (q.t < w.dusk) one(0.2, false);
  one(1.5, true);
  return l;
};
const goodNight = () => {
  if (mode !== "play" || busy() || !R.canSleep(w, s)) return;
  past.push(s);
  pick = tip = -1;
  film = still ? [] : nightOf();
  filmU = 0;
  to = R.sleep(w, s);
  went.push(R.SLEEP);
  after = () => {
    play("morning");
    say(
      t("Good morning!"),
      t(
        s.day === w.nights && s.day > 1
          ? "This is the last day. Every place is open again."
          : "You are where you were, and every place is open again.",
      ),
    );
    if (s.gone & (1 << R.TOP) || !R.moves(w, s).length) lost();
    strip();
  };
  say(t("Good night!"), "");
  strip();
  play("night");
};
const act = (i: number) => {
  if (mode !== "play" || busy()) return;
  if (i === R.SLEEP) return goodNight();
  const r = R.trip(w, s, i);
  if (r.no) {
    play("no");
    say(t(PLACES[w.deals[i]!.id].name), wont(w, i, r.no));
    return;
  }
  past.push(s);
  pick = tip = -1;
  film = still ? [] : hoursOf(i, r);
  filmU = 0;
  to = r.s;
  went.push(i);
  keepHalf();
  after = () => arrived(i);
  say(t(PLACES[w.deals[i]!.id].name), "");
  strip();
  play("go");
};
const NOISE = (d: R.Deal): Sound =>
  d.heart ? "heart" : d.dirty ? "mud" : d.wash ? "wash" : d.up ? "up" : d.coins ? "coins" : d.dress ? "dress" : "take";
const arrived = (i: number) => {
  const d = w.deals[i]!,
    [x, y] = middle(v, i),
    old = past[past.length - 1];
  if (i === R.TOP) return won();
  play(NOISE(d));
  if (d.heart) bits.burst(x, y, 12, ["#f0567a", "#ff9db4"], 130, -30, 5, 1, 3);
  else if (d.up) bits.burst(x, y, 16, ["#ffd23f", "#fff", "#7fd06a"], 160, 200, 4, 0.8, 1);
  else if (d.coins) bits.burst(x, y, 10, ["#ffc928", "#ffe88a"], 150, 420, 4, 0.7);
  say(
    t(PLACES[d.id].name),
    t((went.indexOf(i) < went.length - 1 && AGAIN[d.id]) || PLACES[d.id].told),
    old.coat === "clean" && s.coat === "dirty" ? t("The good coat is dirty now.") : "",
  );
  if (s.gone & (1 << R.TOP) || !R.moves(w, s).length) lost();
  strip();
};
const back = () => {
  if (!["play", "over"].includes(mode) || busy() || !(past.length || thrown)) return;
  pending = null;
  const fetched = !past.length;
  if (fetched) {
    ({ s, past, went } = thrown!);
    thrown = null;
  }
  /* a day that was lost is good again one step before */
  if (!fetched || s.gone & (1 << R.TOP) || !R.moves(w, s).length) {
    s = past.pop()!;
    went.pop();
  }
  keepHalf();
  pick = tip = -1;
  mood = "look";
  dim = 0;
  mode = "play";
  only("hud", "panel");
  play("back");
  say("", t(fetched ? "This is the day you had." : "One step back. It costs nothing."));
  strip();
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const lost = () => {
  mode = "over";
  mood = "sad";
  wait = still ? 0 : 1.5;
  play("lost");
  between.lost();
  const [title, text] = lossOf(w, s, went);
  pending = () => {
    card(
      `<h2>${title}</h2><p>${text}</p><button class="go" id="bk">${t("One step back")}</button><div class="two"><button id="ag">${t("A new morning")}</button><button id="lv">${t("All days")}</button></div>`,
      true,
    );
    settle($("card"));
    $("bk").onclick = back;
    $("ag").onclick = anew;
    $("lv").onclick = menu;
  };
};
const keepIt = (q: R.State) => {
  if (isToday()) {
    const n = q.heart ? 2 : 1,
      how = wonDay(save.today, date);
    if (how !== "late") save.today.stars = how === "first" ? n : Math.max(save.today.stars ?? 0, n);
    if (save.half?.day === date) delete save.half;
    store();
    return;
  }
  save.done[day.id] = Math.max(save.done[day.id] || 0, q.heart ? 2 : 1);
  markWon(save, day.id);
  store();
};
/** The last walk is long: leaving before the card is up must not lose the win. */
const keepWin = () => {
  if ((mode === "play" || mode === "pause") && to && R.isBoss(to)) keepIt(to);
};
leaving(keepWin);
const won = () => {
  mode = "over";
  mood = "glad";
  play("won");
  for (let i = 0; i < 9; i += 2) {
    const [x, y] = middle(v, i);
    bits.burst(x, y, 14, ["#ffd23f", "#fff", "#e5484d", "#59b7ee", "#7fd06a"], 200, 260, 4, 1.1, 2);
  }
  keepIt(s);
  const i = days.indexOf(day),
    next = isToday() ? undefined : (days.slice(i + 1).find((d) => !save.done[d.id]) ?? days[i + 1]),
    free = w.dusk - s.t,
    kind = days.every((d) => save.done[d.id] === 2),
    deed = !s.heart
      ? t("There was time for a good deed as well. Can you find it?")
      : free
        ? t(free === 1 ? "And an hour of sun left." : "And {n} hours of sun left.", { n: free })
        : t("And just before the sun went down."),
    last = isToday()
      ? save.today.day === date && save.today.row > 1
        ? t("{n} days in a row. Tomorrow there is another one.", { n: save.today.row })
        : t("Tomorrow there is another one.")
      : next
        ? ""
        : t(kind ? THE_END[1] : THE_END[0]);
  wait = still ? 0 : 1.6;
  pending = () => {
    card(
      `<h2>${t(s.heart ? "A boss with a heart" : "You're the boss!")}</h2><p>${t(day.after)}</p><p class="n">${icon("heart")}<span>${deed}</span></p>${last && `<p>${last}</p>`}<button class="go" id="nx">${t(next ? "Next day" : "All days")}</button><div class="two"><button id="ag">${t(s.heart ? "Again" : "Try for the heart")}</button>${next ? `<button id="lv">${t("All days")}</button>` : ""}</div>`,
      true,
    );
    $("nx").onclick = () => (next ? start(next.id) : menu());
    $("ag").onclick = () => start(day.id, true);
    if (next) $("lv").onclick = menu;
    settle($("card"));
  };
};
/** The next step of the best way from here. */
const hint = () => {
  if (mode !== "play" || busy()) return;
  const a = R.solve(w, s, true) ?? R.solve(w, s, false);
  if (!a || !a.way.length) {
    play("no");
    say("", t("From here nobody gets up there today. Go back a step or two."));
    return;
  }
  play("hint");
  choose(a.way[0]);
  tip = a.way[0];
};
/** What sleep is good for. */
const TOMORROW: R.No[] = ["done", "gone", "late", "shut"],
  /* what there is only once is over when it is done, but not when it was only too late for it */
  tomorrow = (i: number, no: R.No) =>
    TOMORROW.includes(no) && R.canSleep(w, s) && !(no === "done" && R.once(w.deals[i]));
const choose = (i: number) => {
  pick = i;
  tip = -1;
  if (i === R.SLEEP) {
    say(t("Sleep right here"), bed(w, s));
    strip();
    return;
  }
  const d = w.deals[i]!,
    { r } = planOf(w, s, i);
  say(
    t(PLACES[d.id].name),
    i === R.TOP ? t("The old boss gives you the chair.") : about(d),
    r.no ? `${wont(w, i, r.no)}${tomorrow(i, r.no) ? ` ${t("Tomorrow is another day.")}` : ""}` : journey(d, r),
  );
  strip();
};

/* ---------- the list ---------- */
/** So many there were at first. */
const OLD = 15;
/** Two days ahead of the won ones are open. */
const isOpen = (i: number) => i <= days.filter((d) => save.done[d.id]).length + 2;
const menu = () => {
  keepWin();
  pending = null;
  film = [];
  to = after = null;
  mode = "menu";
  only("menu");
  const n = days.filter((d) => save.done[d.id]).length,
    hearts = days.filter((d) => save.done[d.id] === 2).length,
    next = days.find((d, i) => !save.done[d.id] && isOpen(i)) ?? days.find((d) => save.done[d.id] !== 2) ?? days[0];
  const fresh = days.slice(0, OLD).every((d) => save.done[d.id]) && !days.slice(OLD).some((d) => save.done[d.id]);
  $("total").innerHTML =
    `${fresh ? `${t("<b>{n} new days are waiting!</b>", { n: days.length - OLD })}<br>` : ""}${t("<b>{n}</b> of {all} days", { n, all: days.length })}`;
  show("hearts", hearts > 0);
  $("hearts").innerHTML = `${icon("heart")}${t("{n} with a heart", { n: hearts })}`;
  $("go").textContent = t(!n ? "Get up" : n === days.length ? "Once more" : "Next day");
  $("go").onclick = () => start(next.id);
  $("days").innerHTML = chapters
    .map((c) => {
      const i = days.indexOf(c.days[0]);
      return `<section${isOpen(i) ? "" : ' class="shut"'}><h2>${t(c.title)}</h2><p>${t(isOpen(i) ? c.blurb : "Not yet.")}</p><div class="row">${c.days
        .map((d, k) => {
          const on = save.done[d.id],
            says = t(
              on === 2
                ? "Day {n}, {name}, boss with a heart"
                : on
                  ? "Day {n}, {name}, boss"
                  : isOpen(i + k)
                    ? "Day {n}, {name}, open"
                    : "Day {n}, {name}, not yet",
              { n: i + k + 1, name: t(d.name) },
            );
          return `<button data-id="${d.id}"${isOpen(i + k) ? "" : " disabled"} class="${on ? "won" : d === next ? "next" : ""}" aria-label="${says}"><b>${figures(i + k + 1)}</b><span>${t(d.name)}</span>${on ? `<i class="${on === 2 ? "" : "no"}">${icon("heart")}</i>` : ""}</button>`;
        })
        .join("")}</div></section>`;
    })
    .join("");
  const q = dayNow(),
    { day: last, row } = save.today;
  $("day").textContent =
    last === q
      ? row > 1
        ? t("You're the boss. {n} days in a row", { n: row })
        : t("You're the boss. A new one tomorrow")
      : save.half?.day === q
        ? t("Go on where you were")
        : last === q - 1 && row
          ? row > 1
            ? t("{n} days in a row so far", { n: row })
            : t("One day in a row so far")
          : t("The same for everybody");
  tellUpdated(save, $("days"));
};
/** Only what this day has. */
const rules = () => {
  const d = w.deals.filter((x) => !!x),
    l: [Parameters<typeof icon>[0], string][] = [
      [
        "level",
        t(
          !w.nights
            ? "Be level {level} at the big house before the sun is down, at {n}."
            : w.nights > 1
              ? "Be level {level} at the big house before the sun is down on the third day, at {n}."
              : "Be level {level} at the big house before the sun is down on the second day, at {n}.",
          { level: w.deals[R.TOP]!.lv!, n: w.dusk },
        ),
      ],
      ["shoes", t("One place further is one hour. Every place works once a day.")],
    ];
  if (w.nights)
    l.push([
      "moon",
      t("You sleep where you are. What you have stays yours, and in the morning every place is open again."),
    ]);
  if (d.some((x) => x.give))
    l.push([
      "letter",
      t(
        d.some((x) => x.friend)
          ? "You carry one thing. A friend carries a second one."
          : "You can carry one thing, not two.",
      ),
    ]);
  if (d.some((x) => x.hands) && d.some((x) => x.give))
    l.push(["hand", t("Places with a hand need both of yours free.")]);
  if (d.some((x) => x.dress === "coat")) l.push(["coat", t("Places with a brown splash ruin a good coat.")]);
  if (w.rival)
    l.push([
      "rival",
      t(
        w.nights
          ? "Victor goes where his numbers say, every day the same. He wakes up where he fell asleep."
          : "Victor goes where his numbers say. If you were there first, he goes on to the next.",
      ),
    ]);
  l.push(["heart", t("Somebody needs help. It brings you a heart and costs time.")]);
  return l.map(([k, text]) => `<li>${icon(k)}<span>${text}</span></li>`).join("");
};
/** Also in the middle of a walk or a night: it stands still until one goes on. */
const pause = () => {
  if (mode !== "play") return;
  keepWin();
  mode = "pause";
  card(
    `<h2>${t(day.name)}</h2><ul>${rules()}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("A new morning")}</button><button id="lv">${t("All days")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = anew;
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const adPlace = (id: string) => w.deals.findIndex((d) => d?.id === id),
  ADS = ["tailor", "pigs", "dinner"],
  ADS_SAY = ["A golden COAT! Now he is RICH!", "And now ... the PIGS?! In the COAT?!", "NOOO! They throw him OUT!"];
const startAd = () => {
  w = AD;
  s = R.begin(w);
  past = [];
  film = [];
  to = after = pending = null;
  pick = tip = -1;
  mood = "look";
  dim = 0;
  mode = "ad";
  only("ad");
  size();
  adT = adStep = 0;
  finger = null;
  $("cap").textContent = t("Only 1% go from LEVEL 1 to BOSS!");
};
const adTick = (dt: number) => {
  if (busy()) return;
  adT += dt;
  if (adStep >= ADS.length) {
    finger = null;
    if (adT > 2.6) yourTurn();
    return;
  }
  const text = t(ADS_SAY[adStep]),
    i = adPlace(ADS[adStep]),
    [x, y] = middle(v, i),
    e = Math.min(1, Math.max(0, (adT - 0.7) / 0.8)),
    k = e * e * (3 - 2 * e);
  finger = [screen_.w * 0.6 + (x - screen_.w * 0.6) * k, screen_.h + 20 + (y + 10 - screen_.h - 20) * k, 1];
  if (adT < 1.7) return;
  adStep++;
  adT = 0;
  finger = null;
  $("cap").textContent = text;
  const r = R.trip(w, s, i);
  if (r.no) {
    /* he goes there all the same, and is not let in */
    film = hoursOf(i, { ...r, walk: R.walk(w, s.at, i) }).filter((h) => !h.work);
    to = { ...s, at: i };
    after = () => {
      mood = "sad";
      play("lost");
    };
  } else {
    film = hoursOf(i, r);
    to = r.s;
    after = () => play(NOISE(w.deals[i]!));
  }
  filmU = 0;
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  pending = null;
  film = [];
  to = after = null;
  finger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. A hill, one day, and you begin as nobody. Nothing moves until you do, so think as long as you like. Going back is free.")}</p><button class="go" id="st">${t("Get up")}</button><div class="two"><button id="lv">${t("All days")}</button></div>`,
  );
  $("st").onclick = () => start(days[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
cv.addEventListener("click", (e) => {
  wake();
  if (busy()) {
    if (mode === "play") filmU = 99;
    return;
  }
  if (mode === "over" && pending) {
    wait = 0;
    return;
  }
  if (mode !== "play") return;
  const i = placeAt(v, e.clientX, e.clientY);
  if (i < 0 || !w.deals[i]) {
    pick = tip = -1;
    ask();
    strip();
    return;
  }
  if (i === pick) return act(i);
  play("tap");
  choose(i);
});
let asked = -Infinity;
$("do").onclick = (e) => {
  wake();
  /* a double tap on "Sleep" is not a yes */
  if (pick === R.SLEEP && e.timeStamp - asked < 500) return;
  /* "Sleep" also stands there beside a place that is shut for today: it asks first, like always */
  if (pick >= 0 && (pick === R.SLEEP || !$("do").classList.contains("bed"))) act(pick);
  else if (mode === "play" && !busy() && R.canSleep(w, s)) {
    asked = e.timeStamp;
    play("tap");
    choose(R.SLEEP);
  }
};
$("back").onclick = () => {
  wake();
  back();
};
$("hint").onclick = () => {
  wake();
  hint();
};
$("home").onclick = pause;
$("days").onclick = (e) => {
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
  if (mode !== "play" || busy()) return;
  if (e.key.startsWith("Arrow")) {
    const on = [...w.deals.keys(), R.SLEEP].filter((i) => (i === R.SLEEP ? R.canSleep(w, s) : w.deals[i])),
      n = on.indexOf(pick),
      up = e.key === "ArrowRight" || e.key === "ArrowUp";
    choose(on[n < 0 ? (up ? 0 : on.length - 1) : (n + (up ? 1 : on.length - 1)) % on.length]);
  } else if (e.key === "Enter" && pick >= 0 && !(e.target as HTMLElement).closest("button")) act(pick);
  else if (e.key === "z" || e.key === "Backspace") back();
  else if (e.key === "h") hint();
  else return;
  e.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const fingerOn = (e: G) => {
  if (!finger) return;
  e.save();
  e.translate(finger[0], finger[1]);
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
const tick = (dt: number) => {
  const stopped = mode === "pause" && busy();
  if (!stopped) time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (to && !stopped) {
    filmU += film.length ? dt / film[0].long : 1;
    while (film.length && filmU >= 1) {
      const h = film.shift()!;
      filmU = filmU >= 50 ? 99 : filmU - 1;
      if (film.length && film[0].gone !== h.gone) play("rival");
    }
    if (!film.length) {
      s = to;
      to = null;
      const f = after;
      after = null;
      f?.();
    }
  } else if (pending) {
    wait -= dt;
    if (wait <= 0) {
      const f = pending;
      pending = null;
      f();
    }
  }
  dim = film[0]?.bed ? Math.min(1, Math.max(0, filmU) * 2.2) : film.length ? 0 : Math.max(0, dim - dt * 1.6);
  const h = film[0],
    u = h ? Math.min(1, filmU) : 0,
    q: R.State = h ? { ...s, gone: h.gone } : s,
    abed = pick === R.SLEEP && mode === "play" && !h,
    o: Shown = {
      w,
      s: q,
      t: h ? h.t + u : s.t,
      me: h ? { ...h.me, u } : here(s.at),
      rat: w.rival ? (h ? { ...h.rat!, u } : here(s.rat)) : null,
      mood,
      pick: mode === "play" && !h && !abed ? pick : -1,
      plan: abed ? { walk: 0, wait: w.dusk - s.t, work: 0 } : null,
      dim,
      asleep: !!h?.bed,
      tip: mode === "play" ? tip : -1,
      work: !!h?.work,
      signs: mode !== "over" || !R.isBoss(s),
      time,
    };
  if (o.pick >= 0) {
    const { r, plan } = planOf(w, s, o.pick);
    o.plan = r.no && r.no !== "late" && r.no !== "shut" ? null : plan;
  }
  g.setTransform(screen_.dpr, 0, 0, screen_.dpr, 0, 0);
  paint(g, screen_.w, screen_.h, o, v);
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
  boss: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get day() {
      return day;
    },
    get s() {
      return s;
    },
    get busy() {
      return busy();
    },
    get said() {
      return $("say").textContent;
    },
    days,
    todayOf,
    get date() {
      return date;
    },
    start,
    menu,
    tick,
    act,
    solve: (heart = true) => R.solve(w, s, heart),
    /* for tools/spoken.mjs: everything that can be said */
    say: (text: string) => say("", t(text)),
    PLACES,
    AGAIN,
    lossOf,
    middle: (i: number) => middle(v, i),
    R,
  },
});
save = saved("boss", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
