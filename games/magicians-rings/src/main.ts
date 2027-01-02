// The magician's rings: a finger turns a ring, a bead knocks, a ring comes off. Here are the finger, the cards and the acts.
import { dayNow, wonDay } from "../../../shared/day";
import { $, TAU, clamp, fonts, frames, keep, makeBits, saved, settle, show, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import * as R from "./rules";
import {
  angle,
  curtain,
  glove,
  layout,
  paintOf,
  people,
  PAINT,
  spot,
  tangle,
  type Fly,
  type Mark,
  type Shown,
  type View,
} from "./scene";
import { AD, chapters, shows, THE_END, todayOf, type Show } from "./shows";
import { chime, play, wake } from "./sound";
import { bumped, fallen, holding, name, notYet, tiedTo, turnsOf } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  today: { day: number; row: number };
}
/** One turn: a ring, and how everything stood before it. */
interface Past {
  ring: number;
  s: number[];
  off: number[];
}
interface Drag {
  ring: number;
  /** Other rings the finger may have meant, until it moves. */
  maybe: number[];
  id: number;
  x: number;
  y: number;
  /** The angle of the finger, and how far it has turned in notches since the ring was taken. */
  w: number;
  sum: number;
  from: number;
  moved: boolean;
  /** The other ring on the ribbon, or -1, and where it stands. Not cut off at a whole round, like `from`. */
  mate: number;
  along: number;
  /** Something was said since the ring was taken. */
  said: boolean;
  /** Where it already knocked, so that it is said once. */
  hit: string;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  now: Show = shows[0],
  table = R.tableOf(now.t),
  s: number[] = now.t.start.slice(),
  /** Where the rings are drawn: they follow in a moment. */
  look: number[] = s.slice(),
  past: Past[] = [],
  off: number[] = [],
  flies: Fly[] = [],
  shake: number[] = [],
  loose: Shown["loose"] = [],
  way = 1,
  drag: Drag | null = null,
  touched = -1,
  marks: Mark[] = [],
  knock: Shown["knock"] = null,
  tip: Shown["tip"] = null,
  helped = false,
  mood: Shown["mood"] = "calm",
  moodT = 0,
  mode: Mode = "menu",
  time = 0,
  wait = 0,
  pending: (() => void) | null = null,
  adT = 0,
  adStep = -1,
  finger: [number, number] | null = null,
  key = 0,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0;
const store = () => keep("rings", JSON.stringify(save)),
  bits = makeBits(),
  isToday = () => now.id === "today",
  mod = (a: number) => ((a % R.N) + R.N) % R.N;

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  back_ = document.createElement("canvas"),
  screen_ = { w: 1, h: 1, dpr: 1 };
let v: View;
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    sat = px("--sat"),
    sab = px("--sab"),
    w = innerWidth,
    h = innerHeight,
    flat = h < 540 && w > h,
    body = document.body;
  screen_.dpr = between.dots();
  screen_.w = w;
  screen_.h = h;
  cv.width = back_.width = Math.round(w * screen_.dpr);
  cv.height = back_.height = Math.round(h * screen_.dpr);
  body.classList.toggle("flat", flat);
  const left = flat ? Math.round(w * 0.6) : 0;
  body.style.setProperty("--left", `${left}px`);
  let floor: number;
  if (flat) {
    floor = h - 34;
    v = layout(
      now.t,
      { x: 6, y: sat + 4, w: left - 10, h: h - sat - 12 },
      { x: left + 4, y: h - sab - 88, w: w - left - 12, h: 84 },
    );
  } else {
    const low = clamp(h * 0.125, 66, 104),
      top = sat + (mode === "ad" ? 124 : 56),
      line = mode === "ad" ? 6 : 74,
      wide = Math.min(w, 620);
    floor = h - sab - line - low * 0.36;
    body.style.setProperty("--line", `${Math.round(sab + 8)}px`);
    v = layout(
      now.t,
      { x: 8, y: top + 4, w: w - 16, h: h - top - low - line - sab - 10 },
      { x: (w - wide) / 2 + 4, y: h - sab - line - low, w: wide - 8, h: low },
    );
  }
  const b = back_.getContext("2d")!;
  b.setTransform(screen_.dpr, 0, 0, screen_.dpr, 0, 0);
  curtain(b, w, h, floor);
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const say = (w: string) => {
  if ($("say").textContent !== w) $("say").textContent = w;
};
const count = () => {
  const [three, two] = R.parOf(now.least),
    n = past.length;
  ($("back") as HTMLButtonElement).disabled = !n;
  const left = helped || n > three ? (n > two ? 1 : 2) : 3;
  /* the stars are a picture and come in afterwards: figures in a value are changed for other languages */
  $("sub").innerHTML = t(left > 1 ? "{turns}, {stars} up to {n}" : "{turns}, {stars}", {
    turns: turnsOf(n),
    n: left > 2 ? three : two,
  }).replace("{stars}", () => stars(left));
};

/* ---------- a tangle ---------- */
const open = (x: Show) => {
  now = x;
  table = R.tableOf(x.t);
  past = [];
  off = [];
  helped = false;
  pending = null;
  finger = null;
  drag = null;
  key = 0;
  bits.clear();
  set(x.t.start.slice());
  look = s.slice();
  shake = s.map(() => 0);
  mood = "calm";
};
const set = (x: number[]) => {
  s = x;
  flies = [];
  loose = [];
  tip = knock = null;
  touched = -1;
  marks = [];
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  open(id === "today" ? todayOf(day) : shows.find((x) => x.id === id)!);
  mode = "play";
  only("hud", "panel");
  $("name").textContent = now.name;
  say(now.say);
  count();
  size();
  between.played(isToday() ? t("The tangle of the day") : `${figures(shows.indexOf(now) + 1)}, ${now.name}`, now.id);
};
/** The places where something lies on ring i: which are open, and which hold it. */
const see = (i: number) => {
  touched = i;
  if (i < 0 || s[i] === R.GONE) {
    marks = [];
    return;
  }
  const hold = R.holders(table, s, i);
  marks = table.at[i].filter((p) => p.under && s[p.o] !== R.GONE).map((p) => ({ c: p.c, open: !hold.includes(p.c) }));
};
const gone = (l: number[], from: number[]) => {
  for (const i of l) {
    off.push(i);
    flies.push({ i, a: from[i], t: 0 });
    look[i] = R.GONE;
    const q = now.t.rings[i],
      [x, y] = spot(v, q.x, q.y),
      p = paintOf(now.t, i);
    for (let n = 0; n < 8; n++)
      bits.burst(
        x + Math.cos((n / 8) * TAU) * q.r * v.k,
        y + Math.sin((n / 8) * TAU) * q.r * v.k,
        3,
        [p.c, p.light, "#fff"],
        90,
        200,
        3.5,
        0.7,
        1,
      );
    chime(off.length - 1);
  }
  mood = "glad";
  moodT = 1.2;
};
/** Was the ribbon loose before these rings came off? */
const freed = (c: R.Tie, l: number[]) => [c.i, c.j].some((i) => s[i] === R.GONE && !l.includes(i));
const bump = (b: R.Bump, i: number) => {
  play("knock");
  knock = { x: b.c.x, y: b.c.y, t: 0 };
  const me = b.c.i === i || b.c.j === i ? i : R.mateOf(table, s, i),
    other = b.c.i === me ? b.c.j : b.c.i;
  shake[other] = 1;
  if (drag) drag.said = true;
  if (mode === "play") say(bumped(now.t, table, i, b));
};
/** One step of the ring in the hand. False if it can't, or if it has come off. */
const step = (i: number, by: 1 | -1): boolean => {
  const q = R.nudge(table, s, i, by);
  if (!q) return false;
  way = by;
  play("tick");
  tip = null;
  if (q.length) {
    const from = look.slice();
    from[i] = s[i] === R.GONE ? look[i] : s[i];
    gone(q, from);
    /* a ribbon is loose as soon as one of its rings is off; both at once, or one after the other */
    const fell = (now.t.ties ?? []).filter((c) => (q.includes(c.i) || q.includes(c.j)) && !freed(c, q));
    for (const c of fell) loose.push({ q: c, t: 0 });
    if (fell.length) play("silk");
    if (drag) drag.said = true;
    if (mode === "play") say(fallen(now.t, q, s, fell.length > 0));
  }
  see(i);
  return s[i] !== R.GONE;
};
/** Two rings on one ribbon are one turn. */
const begin = (i: number) => {
  const was = past.at(-1)?.ring ?? -1;
  if (was < 0 || R.handOf(table, was) !== R.handOf(table, i)) past.push({ ring: i, s: s.slice(), off: off.slice() });
};
/** The turn has opened a place, but the ring there is still held by others: that is worth a word. */
const opened = (p: Past): string => {
  const mine = R.handOf(table, p.ring);
  for (let i = 0; i < s.length; i++) {
    if (s[i] === R.GONE || p.off.length !== off.length) continue;
    const before = R.holders(table, p.s, i),
      after = R.holders(table, s, i);
    if (before.some((c) => !after.includes(c) && [c.i, c.j].some((k) => R.handOf(table, k) === mine)))
      return notYet(
        now.t,
        i,
        after.map((c) => c.top),
      );
  }
  return "";
};
/** The ring is let go: back where it began is no turn. */
const end = (said: boolean) => {
  const p = past.at(-1);
  const back = !p || p.s.every((a, i) => a === s[i]);
  if (p && back) past.pop();
  if (mode !== "play") return;
  count();
  if (!said) say((!back && p && opened(p)) || now.say);
  if (s.every((a) => a === R.GONE)) won();
};
const undo = () => {
  if (mode !== "play" || drag || !past.length) return;
  const p = past.pop()!;
  set(p.s);
  off = p.off;
  look = look.map((a, i) => (s[i] === R.GONE ? R.GONE : a === R.GONE ? s[i] : near(a, s[i])));
  play("back");
  say(t("One turn back."));
  count();
};
/** The same notch as b, but on the short way from a. */
const near = (a: number, b: number) => {
  let d = mod(a - b);
  if (d > R.N / 2) d -= R.N;
  return b + d;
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
const STAR = "m12 2 3 6.500 7 .9-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.9z",
  stars = (n: number, big = "") =>
    `<span class="st${big}">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? "on" : ""}"><path d="${STAR}"/></svg>`).join("")}</span>`;
const won = () => {
  const n = past.length,
    got = R.starsFor(now.least, n, helped),
    [three] = R.parOf(now.least);
  mode = "over";
  mood = "glad";
  moodT = 1e9;
  drag = null;
  see(-1);
  say(t("Free! Every single one."));
  wait = still ? 0.6 : 1.5;
  let more = "";
  if (isToday()) {
    wonDay(save.today, day);
    more = ` ${save.today.row > 1 ? t("{n} days in a row.", { n: save.today.row }) : t("Tomorrow there is another one.")}`;
  } else {
    save.done[now.id] = Math.max(save.done[now.id] || 0, got);
    markWon(save, now.id);
  }
  store();
  const i = shows.indexOf(now),
    to = shows.slice(i + 1).find((x) => !save.done[x.id]) ?? shows[i + 1],
    last = isToday() || !to,
    ended = !isToday() && last && shows.every((x) => save.done[x.id]),
    why =
      got === 3
        ? n <= now.least
          ? t("Nobody can do it in fewer.")
          : ""
        : helped && n <= three
          ? t("The rabbit helped, so it is two stars.")
          : t("Three stars need {n} or fewer.", { n: three });
  pending = () => {
    play("won");
    card(
      `${stars(got, " big")}<h2>${t(ended ? "The curtain goes up!" : "They are apart!")}</h2><p>${ended ? THE_END : now.after}</p><p class="n"><b>${turnsOf(n)}.</b> ${why}${more}</p><button class="go" id="nx">${t(last ? "The programme" : "Next tangle")}</button><div class="two"><button id="ag">${t("Again")}</button>${last ? "" : `<button id="lv">${t("The programme")}</button>`}</div>`,
      true,
    );
    $("nx").onclick = () => (last ? menu() : start(to.id));
    $("ag").onclick = () => start(now.id);
    if (!last) $("lv").onclick = menu;
    settle($("card"));
  };
};
const hint = () => {
  if (mode !== "play" || drag) return;
  const w = R.solve(table, s, past.at(-1)?.ring ?? -1);
  if (!w?.turns.length) return;
  const q = w.turns[0];
  const mate = R.mateOf(table, s, q.ring);
  tip = { ring: q.ring, to: s[q.ring] + R.legOf(table, s, q.ring, q.to) };
  helped = true;
  see(-1);
  play("hint");
  say(
    [
      t("The {ring} ring, until its gap is there.", { ring: name(now.t, q.ring) }),
      mate < 0 ? "" : t("The {ring} one comes along.", { ring: name(now.t, mate) }),
      t("(With help: two stars.)"),
    ]
      .filter(Boolean)
      .join(" "),
  );
  count();
};

/* ---------- the programme ---------- */
/** Two tangles ahead of the finished ones are open. */
const isOpen = (i: number) => i <= shows.filter((x) => save.done[x.id]).length + 2;
const menu = () => {
  pending = null;
  drag = null;
  mode = "menu";
  only("menu");
  const n = shows.reduce((a, x) => a + (save.done[x.id] || 0), 0),
    all = shows.every((x) => save.done[x.id]),
    to = shows.find((x, i) => !save.done[x.id] && isOpen(i)) ?? shows.find((x) => save.done[x.id] !== 3) ?? shows[0],
    q = dayNow();
  $("total").innerHTML = t("<b>{n}</b> of {all} stars", { n, all: shows.length * 3 });
  $("go").textContent = !n
    ? t("Play")
    : all
      ? t("Once more")
      : t("Play {n}: {name}", { n: shows.indexOf(to) + 1, name: to.name });
  $("go").onclick = () => start(to.id);
  $("day").textContent =
    save.today.day === q
      ? save.today.row > 1
        ? t("All apart. {n} days in a row", { n: save.today.row })
        : t("All apart. A new one tomorrow")
      : save.today.day === q - 1 && save.today.row
        ? t(save.today.row > 1 ? "{n} days in a row so far" : "{n} day in a row so far", { n: save.today.row })
        : t("The same for everybody");
  $("acts").innerHTML = chapters
    .map((c) => {
      const i = shows.indexOf(c.shows[0]),
        ok = isOpen(i);
      return `<section${ok ? "" : ' class="shut"'}><h2>${c.title}</h2><p>${ok ? c.blurb : t("Not yet.")}</p><div class="row">${c.shows
        .map((x, k) => {
          const on = save.done[x.id] || 0,
            free = isOpen(i + k),
            p = PAINT[(i + k) % PAINT.length];
          return `<button data-id="${x.id}"${free ? "" : " disabled"} class="${x === to && ok ? "next" : ""}" aria-label="${t(on ? "{name}, {n} of 3 stars" : free ? "{name}, open" : "{name}, not yet", { name: x.name, n: on })}"><svg class="ring" viewBox="0 0 60 60"><path d="M36 6.700A24 24 0 1 1 24 6.700" stroke="#1b1430" stroke-width="12"/><path d="M36.700 7A24 24 0 1 1 23.300 7" stroke="${free ? p.c : "#8d86a6"}" stroke-width="8"/></svg><b>${figures(i + k + 1)}</b>${stars(on)}</button>`;
        })
        .join("")}</div></section>`;
    })
    .join("");
  tellMore(save, (n) => t("{n} new shows are waiting!", { n }));
  tellUpdated(save, $("acts"));
};
const pause = () => {
  if (mode !== "play") return;
  drag = null;
  mode = "pause";
  const beads = now.t.rings.some((r) => r.beads.length),
    nails = now.t.rings.some((r) => r.nail),
    [three, two] = R.parOf(now.least);
  card(
    `<h2>${now.name}</h2><ul>${[
      t(
        "<b>A ring comes off</b> when at every place where another one lies on top of it there is a gap. Its own or the other's, but all at the same time.",
      ),
      beads ? t("<b>A bead</b> gets past another ring only at that ring's gap.") : "",
      nails ? t("<b>The iron ring</b> is nailed to the wall. It can't turn, but it comes off like the others.") : "",
      now.t.ties
        ? t(
            now.t.ties.some((q) => q.way < 0)
              ? "<b>A ribbon</b> ties two rings together. Turn one, and the other turns too, the other way round if the ribbon is crossed. When one of them is off, the ribbon falls. The two count as one ring."
              : "<b>A ribbon</b> ties two rings together. Turn one, and the other turns too. When one of them is off, the ribbon falls. The two count as one ring.",
          )
        : "",
      t("<b>Touch a ring</b> to see what lies on it. The same ring again is still the same turn, and back is free."),
      t("<b>Three stars</b> up to {turns}, two up to {n}.", { turns: turnsOf(three), n: two }),
    ]
      .filter(Boolean)
      .map((l) => `<li>${l}</li>`)
      .join(
        "",
      )}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("The acts")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(now.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the finger ---------- */
/** How far a point is from a ring, and at which angle. */
const away = (i: number, x: number, y: number): [number, number] => {
  const r = now.t.rings[i],
    [cx, cy] = spot(v, r.x, r.y);
  return [Math.abs(Math.hypot(x - cx, y - cy) - r.r * v.k), Math.atan2(y - cy, x - cx)];
};
const near_ = (x: number, y: number) =>
  s
    .map((a, i) => ({ i, d: a === R.GONE ? 1e9 : away(i, x, y)[0] }))
    .filter((q) => q.d < 30)
    .sort((a, b) => a.d - b.d);
const take = (x: number, y: number, id: number) => {
  const l = near_(x, y);
  if (!l.length) {
    see(-1);
    return;
  }
  const i = l[0].i;
  drag = {
    ring: i,
    maybe: l.filter((q) => q.d < l[0].d + 14).map((q) => q.i),
    id,
    x,
    y,
    w: 0,
    sum: 0,
    from: 0,
    moved: false,
    mate: -1,
    along: 0,
    said: false,
    hit: "",
  };
  tip = null;
  see(i);
};
/** Somebody pulls at a ring that can't turn. */
const stays = (i: number) => {
  play("nail");
  shake[i] = 0.6;
  if (mode === "play")
    say(
      now.t.rings[i].nail
        ? t("Nailed to the wall. The iron ring can't turn.")
        : tiedTo(now.t, i, R.mateOf(table, s, i)),
    );
};
/** The finger has moved a little: now it is clear which of two rings it follows. */
const choose = (d: Drag, x: number, y: number) => {
  const m = Math.atan2(y - d.y, x - d.x);
  let best = 1e9;
  for (const i of d.maybe) {
    const [far, w] = away(i, d.x, d.y),
      cost = far + 34 * (1 - Math.abs(Math.sin(m - w))) + (R.stuck(table, s, i) ? 14 : 0);
    if (cost < best) {
      best = cost;
      d.ring = i;
    }
  }
  d.moved = true;
  d.w = away(d.ring, d.x, d.y)[1];
  d.from = s[d.ring];
  look[d.ring] = near(look[d.ring], s[d.ring]);
  d.mate = R.mateOf(table, s, d.ring);
  if (d.mate >= 0) look[d.mate] = d.along = s[d.mate];
  see(d.ring);
  if (R.stuck(table, s, d.ring)) stays(d.ring);
  else begin(d.ring);
};
const pull = (x: number, y: number) => {
  const d = drag;
  if (!d) return;
  if (!d.moved) {
    if (Math.hypot(x - d.x, y - d.y) < 7) return;
    choose(d, x, y);
  }
  const i = d.ring;
  if (R.stuck(table, s, i)) return;
  const r = now.t.rings[i],
    [cx, cy] = spot(v, r.x, r.y);
  /* close to the middle the angle jumps */
  if (Math.hypot(x - cx, y - cy) < r.r * v.k * 0.25) return;
  const w = Math.atan2(y - cy, x - cx);
  let q = w - d.w;
  q -= Math.round(q / TAU) * TAU;
  d.w = w;
  d.sum += (q / TAU) * R.N;
  let at = d.from,
    guard = 60;
  while (Math.abs(d.sum) > 0.5 && guard--) {
    const by = d.sum > 0 ? 1 : -1;
    if (!step(i, by)) break;
    at += by;
    if (d.mate >= 0) d.along += by * table.way[i];
    /* one of the two is off: the ribbon has fallen, and this one goes on alone */
    if (d.mate >= 0 && s[d.mate] === R.GONE) d.mate = -1;
    d.sum -= by;
    d.hit = "";
  }
  d.from = at;
  if (s[i] === R.GONE) {
    drag = null;
    end(true);
    return;
  }
  /* something in the way: the ring gives a little, and that is all */
  const by = d.sum > 0 ? 1 : -1,
    b = d.sum ? R.bumps(table, s, i, by) : [];
  if (b.length) {
    const most = 0.3;
    if (Math.abs(d.sum) > most) {
      if (Math.abs(d.sum) > 0.42 && d.hit !== `${by}`) {
        d.hit = `${by}`;
        bump(b[0], i);
      }
      d.sum = by * most;
    }
  }
  look[i] = at + d.sum;
  if (d.mate >= 0) look[d.mate] = d.along + d.sum * table.way[i];
};
/** What there is to say about a ring that is only touched. */
const told = (i: number) => {
  const m = R.mateOf(table, s, i);
  return `${holding(now.t, s, i, marks)}${m < 0 ? "" : ` ${tiedTo(now.t, now.t.rings[i].nail ? m : i, now.t.rings[i].nail ? i : m)}`}`;
};
const letGo = () => {
  const d = drag;
  if (!d) return;
  drag = null;
  if (!d.moved) {
    if (mode === "play") say(told(d.ring));
    return;
  }
  if (!R.stuck(table, s, d.ring)) end(d.said);
};
cv.addEventListener("pointerdown", (q) => {
  wake();
  if (mode === "over" && pending) {
    wait = 0;
    return;
  }
  if (mode !== "play" || drag) return;
  take(q.clientX, q.clientY, q.pointerId);
  if (drag)
    try {
      cv.setPointerCapture(q.pointerId);
    } catch {
      /* a pointer that is gone already */
    }
});
cv.addEventListener("pointermove", (q) => {
  if (mode === "play" && drag && q.pointerId === drag.id)
    for (const e of q.getCoalescedEvents?.() ?? [q]) pull(e.clientX, e.clientY);
});
for (const e of ["pointerup", "pointercancel"] as const)
  cv.addEventListener(e, (q) => {
    if (mode === "play" && drag && q.pointerId === drag.id) letGo();
  });
$("back").onclick = () => {
  wake();
  undo();
};
$("hint").onclick = () => {
  wake();
  hint();
};
$("home").onclick = pause;
$("acts").onclick = (q) => {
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
  if (mode !== "play" || drag) return;
  const by =
    q.key === "ArrowRight" || q.key === "ArrowDown" ? 1 : q.key === "ArrowLeft" || q.key === "ArrowUp" ? -1 : 0;
  if ("12345".includes(q.key)) {
    const i = +q.key - 1;
    if (i < s.length && s[i] !== R.GONE) {
      key = i;
      see(i);
      say(told(i));
    }
  } else if (by) {
    if (s[key] === R.GONE) key = s.findIndex((a, i) => a !== R.GONE && !R.stuck(table, s, i));
    if (key < 0) return;
    if (R.stuck(table, s, key)) {
      stays(key);
      return;
    }
    begin(key);
    const was = s[key],
      b = R.bumps(table, s, key, by),
      n = off.length;
    look[key] = near(look[key], was);
    if (b.length) bump(b[0], key);
    else step(key, by);
    end(b.length > 0 || n !== off.length);
  } else if (q.key === "z" || q.key === "Backspace") undo();
  else if (q.key === "h") hint();
  else return;
  q.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- the fake ad ---------- */
const startAd = () => {
  mode = "ad";
  open(AD.show);
  only("ad");
  size();
  adT = 0;
  adStep = -1;
  $("cap").textContent = AD.caps[0];
};
/** Each pull goes on until something knocks, and then a little longer. */
const PULL = 2.5;
const adTick = (dt: number) => {
  adT += dt;
  const w = adT - 1.3,
    n = Math.floor(w / PULL),
    q = w - n * PULL;
  if (w < 0) return;
  if (n >= AD.pulls.length) {
    if (drag) letGo();
    finger = null;
    mood = "sorry";
    moodT = 1e9;
    if (adStep < n) {
      adStep = n;
      $("cap").textContent = AD.caps[AD.caps.length - 1];
      play("lost");
      shake = shake.map(() => 1);
    }
    if (w > AD.pulls.length * PULL + 2.4) yourTurn();
    return;
  }
  const [ring, notch, by] = AD.pulls[n],
    r = now.t.rings[ring],
    [cx, cy] = spot(v, r.x, r.y),
    a = angle(v, notch + by * clamp((q - 0.8) / 1.2, 0, 1)),
    x = cx + Math.cos(a) * r.r * v.k,
    y = cy + Math.sin(a) * r.r * v.k,
    k = clamp(q / 0.6, 0, 1),
    e = k * k * (3 - 2 * k);
  finger = [screen_.w * 0.75 + (x - screen_.w * 0.75) * e, screen_.h + 40 + (y - screen_.h - 40) * e];
  if (adStep < n && q > 0.7) {
    adStep = n;
    $("cap").textContent = AD.caps[Math.min(AD.caps.length - 2, n + 1)];
    play("ad");
    take(x, y, -1);
    if (drag) {
      drag.maybe = [ring];
      drag.ring = ring;
    }
  } else if (adStep === n && q < 2.1) pull(x, y);
  else if (drag) letGo();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = null;
  drag = null;
  pending = null;
  mood = "calm";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Every ring has one gap. Turn them until the gaps are where the rings cross, and they come apart. No clock, and back is free.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("The programme")}</button></div>`,
  );
  $("st").onclick = () => start(shows[0].id);
  $("lv").onclick = menu;
};

/* ---------- a picture ---------- */
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (mode !== "pause") {
    shake = shake.map((x) => Math.max(0, x - dt * 3));
    if (knock) knock.t += dt;
    for (const f of flies) f.t += still ? 9 : dt;
    flies = flies.filter((f) => f.t < 0.85);
    for (const f of loose) f.t += still ? 9 : dt;
    loose = loose.filter((f) => f.t < 0.8);
    if (moodT > 0) {
      moodT -= dt;
      if (moodT <= 0) mood = "calm";
    }
    look = look.map((a, i) => {
      if (s[i] === R.GONE) return R.GONE;
      if (drag?.moved && (drag.ring === i || drag.mate === i)) return a;
      const to = s[i],
        from = near(a, to),
        next = from + (to - from) * Math.min(1, dt * 18);
      return Math.abs(next - to) < 0.004 ? to : next;
    });
    if (pending) {
      wait -= dt;
      if (wait <= 0) {
        const f = pending;
        pending = null;
        f();
      }
    }
  }
  if (!seen) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(back_, 0, 0);
  g.setTransform(screen_.dpr, 0, 0, screen_.dpr, 0, 0);
  const shown: Shown = {
    t: now.t,
    at: look,
    shake,
    flies,
    off,
    held: touched,
    marks,
    knock,
    tip,
    loose,
    way,
    time: still ? 1 : time,
    mood,
  };
  tangle(g, v, shown);
  people(g, v, shown);
  bits.draw(g, dt);
  if (mode === "ad" && finger) glove(g, finger[0], finger[1]);
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  rings: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get show() {
      return now;
    },
    get s() {
      return s;
    },
    get turns() {
      return past.length;
    },
    get said() {
      return $("say").textContent;
    },
    get view() {
      return v;
    },
    get table() {
      return table;
    },
    shows,
    start,
    menu,
    tick,
    todayOf,
    rules: R,
    way: () => R.solve(table, s, past.at(-1)?.ring ?? -1),
    leg: (ring: number, to: number[]) => R.legOf(table, s, ring, to),
    /** Where on the screen the point of a ring is, `notch` round from the right. */
    on: (i: number, notch: number) => {
      const r = now.t.rings[i],
        [x, y] = spot(v, r.x, r.y),
        a = angle(v, notch);
      return [x + Math.cos(a) * r.r * v.k, y + Math.sin(a) * r.r * v.k];
    },
  },
});
save = saved("rings", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames((dt) => tick(dt));
});
