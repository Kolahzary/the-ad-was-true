// Fins or shoes?: the bag, the race on the screen, one finger, and the menus. The rules are in rules.ts and race.ts.
import {
  $,
  chaptersOf,
  clamp,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  still,
} from "../../../shared/kit";
import { dayNow, wonDay } from "../../../shared/day";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { C, box, curve, done, line, oval, words, type G } from "./brush";
import { choose, forward, lesson, newRace, place, read, take, write, type Race } from "./race";
import { END, HZ, SPEED, UP, onStripes, progress, type Kind, type Piece, type Tool, type Track } from "./rules";
import { air, enter, good, play, wake } from "./sound";
import { todayOf } from "./today";
import { chapters, tracks, way } from "./tracks";
import { why } from "./why";
import { dipOf, scene, spotOf, type Air, type Eye } from "./view";

/* ---------- state ---------- */
type Mode = "menu" | "bag" | "ready" | "play" | "ad" | "over" | "pause";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** The best run on every track: steps, and how it went. */
  best: Record<string, { n: number; run: number[] }>;
  /** The day of the calendar that was raced last, the place, and how many days in a row. */
  today: { day: number; stars: number; row: number };
}
let save: Save = { done: {}, seen: false, best: {}, today: { day: 0, stars: 0, row: 0 } };
let track: Track = tracks[0],
  bag: Tool[] = [],
  race: Race = newRace(tracks[0], ["shoes", "fins"]),
  mode: Mode = "menu",
  time = 0,
  /** What is left of a step. */
  rest = 0,
  count = 0,
  overAt = -1,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  eyes: Eye[] = [],
  cam = { x: 0, y: 0 },
  /** Time stands still until the finger did it: only on the very first track. */
  wait: Tool | "" = "",
  adT = 0,
  adN = 0,
  finger: [number, number, number] | null = null,
  floats: { t: number; w: string; c: string; x: number; y: number }[] = [];
const store = () => keep("fins", JSON.stringify(save));
const bits = makeBits();
const isToday = () => track.id === "today";
const ME = 14,
  FACES: Record<string, number> = { Otto: 21, Wilma: 3, Quentin: 16, Pim: 7, Greta: 23, "The Count": 27 };
const airOf = (): Air => {
  const i = isToday() ? day % 4 : chapters.findIndex((c) => c.levels.includes(track));
  return (["village", "mountain", "canyon", "storm", "fair", "coast"] as const)[Math.max(0, i)];
};
const secs = (n: number) => t("{n} s", { n: (n / HZ).toFixed(1).replace(".", t(".")) });

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let dpr = 1,
  W = 360,
  H = 430,
  M = 23,
  sat = 0,
  flat = false;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  sat = px("--sat");
  flat = innerHeight < 520 && innerWidth > innerHeight;
  document.body.classList.toggle("flat", flat);
  W = innerWidth - (flat ? 118 : 0);
  H = innerHeight - (flat ? 0 : 118 + px("--sab"));
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  M = clamp(Math.min(W / 15.5, H / 15), 21, 34);
};
/** A small canvas for a button. */
const small = (el: HTMLCanvasElement, w: number, h: number, f: (g: G) => void) => {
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
const NAME: Record<Tool, string> = { shoes: "Shoes", fins: "Fins", pick: "Pick", umbrella: "Umbrella", tray: "Tray" },
  /** Inside a sentence. */
  SMALL: Record<Tool, string> = { shoes: "shoes", fins: "fins", pick: "pick", umbrella: "umbrella", tray: "tray" };
const KINDS: Kind[] = ["road", "river", "cliff", "gap", "ice", "down", "mud", "wind"];

/* ---------- the row at the top: what comes next ---------- */
interface Next {
  k: Kind;
  tool?: Tool;
  other?: Kind;
  /** A stall at the end of it. */
  stall?: Tool;
}
const ahead = (): Next[] => {
  const out: Next[] = [];
  let i = race.me.seg;
  while (i !== END && out.length < 4) {
    const s = race.segs[i];
    out.push({ k: s.k, stall: s.stall });
    if (s.fork && s.next !== END) {
      const a = race.segs[s.fork.to];
      out.push({ k: race.segs[s.next].k, tool: s.fork.tool, other: a.k });
      i = race.segs[s.next].next;
    } else i = s.next;
  }
  return out.slice(0, 4);
};
const top = () => {
  const y = sat + 74,
    l = ahead(),
    x0 = flat ? W / 2 - 106 : innerWidth / 2 - 106;
  l.forEach((n, i) => {
    const x = x0 + 24 + i * 56,
      now = !i;
    g.save();
    g.translate(x, y);
    if (now) {
      box(g, -26, -21, 52, 42, 11);
      done(g, C.gold, 2.6);
    }
    const k = now ? 1 : i === 1 ? 1 : 0.86;
    g.scale(k, k);
    if (!now) g.globalAlpha = i === 1 ? 1 : 0.88;
    A.sign(g, n.k);
    if (n.tool) {
      /* the other way, with the thing that opens it */
      g.save();
      g.translate(0, 34);
      A.sign(g, n.other!);
      g.restore();
      oval(g, 19, 18, 13);
      done(g, "#fff", 2.4);
      g.save();
      g.translate(19, 18);
      g.scale(0.32, 0.32);
      A.thing(g, n.tool);
      g.restore();
    }
    g.restore();
    if (i < l.length - 1) curve(g, "M-3 -5L3 0L-3 5", x + 29, y, null, 3, "#fff");
  });
  l.forEach((n, i) => {
    if (!n.stall || i === l.length - 1) return;
    g.save();
    g.translate(x0 + 52 + i * 56, y + 26);
    A.booth(g, n.stall);
    g.restore();
  });
  /* how far everybody is */
  const a = 66,
    b = (flat ? W : innerWidth) - 66,
    v = sat + 42,
    at = (p: number) => a + (b - a) * p;
  line(g, [a, v, b, v], C.ink, 9);
  line(g, [a, v, b, v], "#fff", 4.5);
  const dot = (p: number, c: string, r: number) => {
    oval(g, at(p), v, r);
    done(g, c, 2.6);
  };
  if (race.ghost) {
    g.globalAlpha = 0.5;
    dot(progress(race.segs, race.ghost), "#fff", 6);
    g.globalAlpha = 1;
  }
  race.others.forEach((o, i) => dot(progress(race.segs, o), i ? "#4aa8e8" : "#6cc36a", 7));
  dot(progress(race.segs, race.me), "#ffb63d", 9);
};

/* ---------- the things under the finger ---------- */
const buttons = () => {
  $("things").innerHTML = race.me.bag
    .map(
      (it, i) =>
        `<button data-t="${it}" data-stays="${t("stays here")}" aria-label="${t("{thing}, key {n}", { thing: t(NAME[it]), n: i + 1 })}"><canvas></canvas></button>`,
    )
    .join("");
  for (const b of $("things").querySelectorAll("button"))
    small(b.querySelector("canvas")!, 84, 68, (q) => A.thing(q, b.dataset.t as Tool));
  hold();
};
const hold = () => {
  const now = race.me.next ?? race.me.tool;
  for (const b of $("things").querySelectorAll("button")) {
    b.classList.toggle("on", b.dataset.t === now);
    b.setAttribute("aria-pressed", `${b.dataset.t === now}`);
    /* a stall is next: this one will stay there */
    b.classList.toggle("stays", b.dataset.t === now && atStall());
  }
};
/** A stall stands at the end of this piece, with something that isn't in the bag. */
const atStall = () => {
  const { stall } = race.segs[race.me.seg];
  return !!stall && race.me.done < 0 && !race.me.bag.includes(stall);
};
const float = (w: string, c = "#fff") => floats.push({ t: 0, w, c, x: W * 0.3 + 20, y: H * 0.62 - 96 });
const use = (t: Tool) => {
  if (mode === "ready") {
    choose(race, t);
    play("tap");
    hold();
    return;
  }
  if (mode !== "play" || overAt >= 0) return;
  if (wait) {
    if (t !== wait) return;
    wait = "";
    finger = null;
    say("");
  }
  const r = take(race, t);
  if (r === "stripes") play("tap");
  if (r === "hop") {
    play("hop");
    bits.burst(W * 0.3, H * 0.62 - 10, 8, ["#fff", "#e6c086"], 90, 200, 4, 0.4);
  }
  slapped();
  hold();
};
const slapped = () => {
  if (race.slapped < 0) return;
  play("slap");
  float(t(race.now % 2 ? "Pardon!" : "Oops! Sorry!"), "#8ff0d6");
  race.slapped = -1;
};
const say = (s: string) => {
  $("say").textContent = s;
};

/* ---------- pages ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "things", "pack"]) show(el, on.includes(el));
  show("cv", !on.includes("menu") && !on.includes("pack"));
};
const placed = (b: Tool[], old = true) => {
  bag = b;
  const kept = old ? save.best[key()] : undefined;
  race = newRace(track, bag, kept ? read(kept.run) : null);
  const [x, y] = spotOf(race.segs, race.me);
  cam = { x, y };
  eyes = [
    { who: ME, lane: 0, r: race.me, far: 0, dip: 0, y },
    ...race.others.map((r, i) => ({ who: FACES[track.rivals[i].name] ?? 1, lane: i + 1, r, far: i, dip: 0, y })),
  ];
  if (race.ghost) eyes.push({ who: ME, lane: 0, r: race.ghost, far: 0.5, dip: 0, y, ghost: true });
  overAt = -1;
  rest = 0;
  floats = [];
  finger = null;
  wait = "";
  bits.clear();
};
/** Runs of the day are only good on that day. */
const key = () => (isToday() ? `t${day}` : track.id);
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  track = id === "today" ? todayOf(day) : tracks.find((t) => t.id === id)!;
  const old = read(save.best[key()]?.run)?.bag;
  bag =
    track.bag ??
    (track.shelf!.length <= 3
      ? [...track.shelf!]
      : old?.length === fits() && old.every((t) => track.shelf!.includes(t))
        ? old
        : []);
  packing();
};
/** What the track tells somebody who hasn't finished it yet. */
const tip = () => (track.text && !save.done[track.id] ? t(track.text) : "");
/** Its number and its name. */
const title = () => (isToday() ? t(track.name) : `${figures(list.label(track.id))} ${t(track.name)}`);
/** How many things go into the bag. */
const fits = () => track.bag?.length ?? track.fits ?? 3;
/** The whole track, and what goes into the bag. */
const packing = () => {
  mode = "bag";
  only("pack");
  $("tname").textContent = title();
  $("ttext").textContent = track.text
    ? t(track.text)
    : track.bag
      ? ""
      : t(fits() === 2 ? "Two things fit into the bag." : "Three things fit into the bag.");
  $("who").innerHTML = track.rivals
    .map((r) => `<span><canvas data-w="${FACES[r.name] ?? 1}"></canvas>${t(r.name)}</span>`)
    .join("");
  for (const c of $("who").querySelectorAll("canvas"))
    small(c, 40, 34, (q) => {
      q.translate(0, 34);
      q.scale(0.75, 0.75);
      A.runner(q, { who: +c.dataset.w!, k: "road", tool: "shoes", far: 0, time: 1, mood: "calm", wait: true });
    });
  map();
  const shelf = track.bag ?? track.shelf!;
  $("shelf").innerHTML = shelf
    .map(
      (it) =>
        `<button data-t="${it}" aria-label="${t("{thing}: {places}", {
          thing: t(NAME[it]),
          places: KINDS.filter((k) => SPEED[k][it] > 5.4)
            .map((k) => t(A.NAMES[k]))
            .join(t(", ")),
        })}"><canvas></canvas><b>${t(NAME[it])}</b><canvas></canvas></button>`,
    )
    .join("");
  for (const b of $("shelf").querySelectorAll("button")) {
    const t = b.dataset.t as Tool,
      [a, c] = b.querySelectorAll("canvas"),
      fast = KINDS.filter((k) => SPEED[k][t] > 5.4).sort((p, q) => SPEED[q][t] - SPEED[p][t]),
      so = KINDS.filter((k) => SPEED[k][t] > 4.4 && SPEED[k][t] <= 5.4);
    small(a, 66, 54, (q) => (q.scale(0.86, 0.86), A.thing(q, t)));
    small(c, 100, 46, (q) =>
      /* where it is quick, and below, smaller, where it is not bad */
      [fast, so].forEach((l, i) =>
        l.forEach((k, j) => {
          const z = i ? 0.44 : 0.62;
          q.save();
          q.translate((j - (l.length - 1) / 2) * (i ? 22 : 31), i ? 15 : -10);
          q.scale(z, z);
          if (i) q.globalAlpha = 0.6;
          A.sign(q, k);
          q.restore();
        }),
      ),
    );
  }
  /* things that can't be chosen don't look like buttons */
  $("shelf").classList.toggle("given", !!track.bag);
  packed();
  tight();
};
/** All things small and in one row if two rows don't fit above the button. */
const tight = () => {
  const p = $("pack"),
    s = $("shelf");
  s.classList.remove("row");
  if (p.scrollHeight > p.clientHeight + 1) s.classList.add("row");
};
const packed = () => {
  for (const b of $("shelf").querySelectorAll("button")) {
    const on = bag.includes(b.dataset.t as Tool);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", `${on}`);
  }
  const need = fits(),
    go = $("off") as HTMLButtonElement;
  go.disabled = bag.length !== need;
  go.textContent = go.disabled ? t("Pack {n} more", { n: need - bag.length }) : t("Start");
};
$("shelf").onclick = (e) => {
  const t = (e.target as HTMLElement).closest("button")?.dataset.t as Tool | undefined;
  if (!t || track.bag) return;
  wake();
  play("tap");
  /* one too many takes the place of the first */
  if (bag.includes(t)) bag = bag.filter((q) => q !== t);
  else bag = [...bag, t].slice(-fits());
  packed();
};
/** All pieces in a row, as wide as they are long; at a sign both ways, one above the other. */
const map = () => {
  const el = $("map") as HTMLCanvasElement,
    w = Math.min(innerWidth - 24, 536),
    chip = (n: number) => clamp(n * 0.95 + 8, 26, 54);
  type Chip = { w: number; p: Piece };
  const BOOTH = 34,
    rows: Chip[][] = [[]];
  let x = 0;
  for (const p of track.pieces) {
    const long =
      "tool" in p
        ? 34 + Math.max(...[p.main, p.other].map((l) => l.reduce((a, q) => a + chip(q.n) + 3, 0)))
        : chip(p.n) + 5 + (p.stall ? BOOTH : 0);
    if (x + long > w - 4) {
      rows.push([]);
      x = 0;
    }
    rows[rows.length - 1].push({ w: long, p });
    x += long;
  }
  const high = rows.map((r) => (r.some((q) => "tool" in q.p) ? 78 : 40)),
    h = high.reduce((a, b) => a + b + 6, 2);
  small(el, w, h, (q) => {
    q.translate(-w / 2, -h / 2);
    let y = 2;
    rows.forEach((r, i) => {
      let u = (w - r.reduce((a, c) => a + c.w, 0)) / 2;
      const mid = y + high[i] / 2,
        one = (k: Kind, a: number, b: number, v: number) => {
          q.save();
          q.beginPath();
          q.roundRect(a, v - 17, b, 34, 8);
          q.clip();
          q.translate(a + b / 2, v);
          const z = Math.max(1, b / 44);
          q.scale(z, z);
          A.sign(q, k);
          q.restore();
          box(q, a, v - 17, b, 34, 8);
          q.strokeStyle = C.ink;
          q.lineWidth = 2.6;
          q.stroke();
        };
      for (const c of r) {
        if (!("tool" in c.p)) {
          const { stall } = c.p;
          one(c.p.k, u, c.w - 5 - (stall ? BOOTH : 0), mid);
          if (stall) {
            q.save();
            q.translate(u + c.w - 5 - BOOTH / 2 + 2, mid);
            A.booth(q, stall);
            q.restore();
          }
        } else {
          const up = UP.includes(c.p.tool);
          box(q, u, mid - 38, c.w - 4, 76, 12);
          q.fillStyle = "rgba(255,255,255,.35)";
          q.fill();
          let a = u + 30;
          for (const l of c.p.main) (one(l.k, a, chip(l.n), mid + (up ? 18.5 : -18.5)), (a += chip(l.n) + 3));
          a = u + 30;
          for (const l of c.p.other) (one(l.k, a, chip(l.n), mid + (up ? -18.5 : 18.5)), (a += chip(l.n) + 3));
          oval(q, u + 15, mid + (up ? -18.5 : 18.5), 13);
          done(q, C.gold, 2.4);
          q.save();
          q.translate(u + 15, mid + (up ? -18.5 : 18.5));
          q.scale(0.33, 0.33);
          A.thing(q, c.p.tool);
          q.restore();
        }
        u += c.w;
      }
      y += high[i] + 6;
    });
  });
};
const off = () => {
  wake();
  mode = "ready";
  count = still ? 1.4 : 2.4;
  placed(bag);
  only("hud", "things");
  size();
  buttons();
  head();
  say(tip());
  between.played(isToday() ? t(track.name) : `${figures(list.label(track.id))} ${t(track.name)}`, track.id);
};
const head = () => {
  const n = place(race);
  $("name").textContent = mode === "ready" ? t(track.name) : t(n === 1 ? "1st" : n === 2 ? "2nd" : "3rd");
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(tracks.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => start(id),
  { word: "Track" },
);
/** So many there were before the stalls came. */
const OLD = 24;
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && overAt >= 0) finish();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  only("menu");
  list.paint(isToday() ? null : track.id);
  tellUpdated(save, $("chapters"));
  if (save.done.d6 && !save.done.e1)
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new tracks are waiting!", { n: tracks.length - OLD })}<br>`);
  const last = save.today,
    d = dayNow(),
    run = save.best[`t${d}`],
    time = run ? secs(run.n) : "",
    how =
      last.stars === 1
        ? t(run ? "Third in {time}" : "Third", { time })
        : last.stars === 2
          ? t(run ? "Second in {time}" : "Second", { time })
          : t(run ? "Won in {time}" : "Won", { time });
  $("today").querySelector("b")!.textContent =
    last.day === d
      ? last.row > 1
        ? t("{how}, {n} days in a row", { how, n: last.row })
        : how
      : last.day === d - 1 && last.row
        ? t(last.row === 1 ? "Yesterday is done. And today?" : "{n} days in a row. And today?", { n: last.row })
        : t("A new one every morning, the same for everyone");
};
const card = (html: string, kind = "") => {
  const c = $("card");
  c.className = kind;
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const finish = () => {
  mode = "over";
  const n = place(race),
    got = 4 - n,
    mine = Math.round(race.me.done),
    k = key(),
    old = save.best[k]?.n,
    next = tracks[tracks.indexOf(track) + 1];
  if (!old || mine < old) save.best[k] = { n: mine, run: write({ bag, first: race.first, taps: race.taps }) };
  if (isToday()) {
    const t = save.today,
      is = wonDay(t, day);
    if (is !== "late") t.stars = is === "again" ? Math.max(t.stars, got) : got;
    /* runs of the days before are of no use any more */
    for (const q of Object.keys(save.best)) if (/^t\d/.test(q) && q !== `t${t.day}`) delete save.best[q];
  } else {
    save.done[track.id] = Math.max(save.done[track.id] ?? 0, got);
    markWon(save, track.id);
  }
  store();
  play(n === 1 ? "won" : "lost");
  if (n > 1) between.feel?.("loss");
  const all = race.others
      .map((o, i) => ({ name: t(track.rivals[i].name), n: o.done, bag: track.rivals[i].bag, me: false }))
      .concat([{ name: t("You"), n: race.me.done, bag, me: true }])
      .sort((a, b) => (a.n < 0 ? 1e9 : a.n) - (b.n < 0 ? 1e9 : b.n)),
    ask = !track.bag,
    { good: changes } = race.me,
    /* whole sentences, one behind the other */
    told = [
      t(changes === 1 ? "1 good change." : "{n} good changes.", { n: changes }),
      old
        ? mine < old
          ? t("{time} faster than your best.", { time: secs(old - mine) })
          : t("Your best: {time}.", { time: secs(old) })
        : "",
      n > 1 ? why(race) : next || isToday() ? "" : t("That was the last track. Tomorrow morning there is a new one."),
    ].filter(Boolean);
  card(
    `<div class="st big">${starRow(got)}</div><h2>${t(n === 1 ? "First!" : n === 2 ? "Second" : "Third")}</h2><ol>${all
      .map(
        (q) =>
          `<li${q.me ? ' class="me"' : ""}><b>${q.name}</b><span>${q.bag.map((t) => `<canvas data-t="${t}"></canvas>`).join("")}</span><i>${q.n < 0 ? t("on the way") : secs(q.n)}</i></li>`,
      )
      .join(
        "",
      )}</ol><p>${told.join(" ")}</p>${next && got > 1 && !isToday() ? `<button class="go" id="nx">${t("Next track")}</button>` : `<button class="go" id="ag">${t("Again")}</button>`}<div class="two">${next && got > 1 && !isToday() ? `<button id="ag">${t("Again")}</button>` : ""}${ask ? `<button id="ob">${t("Other bag")}</button>` : ""}<button id="lv">${t("Tracks")}</button></div>`,
    "res",
  );
  for (const c of $("card").querySelectorAll("canvas"))
    small(c, 26, 24, (q) => (q.scale(0.36, 0.36), A.thing(q, c.dataset.t as Tool)));
  if ($("nx")) $("nx").onclick = () => start(next.id);
  $("ag").onclick = off;
  if (ask) $("ob").onclick = packing;
  $("lv").onclick = menu;
  settle($("card"));
};
let before: Mode = "play";
const pause = () => {
  if ((mode !== "play" && mode !== "ready") || overAt >= 0) return;
  before = mode;
  mode = "pause";
  card(
    `<h2>${t(track.name)}</h2><p>${t("You run by yourself. Tap the thing you want to use next. On the striped ground, just before the edge, a change costs nothing and gives you a push. Anywhere else you stumble.")}</p><p>${t("At a sign with a picture: whoever holds that thing goes the other way.")}</p>${race.segs.some((s) => s.stall) ? `<p>${t("At a stall: what is in your hand stays there, and you get what hangs there. If you have one already, you run past.")}</p>` : ""}<button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("From the start")}</button><button id="lv">${t("Tracks")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = off;
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = before;
};

/* ---------- the fake ad ---------- */
const adTrack: Track = {
  id: "ad",
  name: "",
  pieces: way("road 26 river 14 cliff 5 road 40"),
  rivals: [
    { name: "Otto", bag: ["shoes", "fins", "pick"], late: [-0.2] },
    { name: "Wilma", bag: ["shoes", "umbrella", "pick"], late: [0.2] },
  ],
};
/** When the finger taps what, and what the ad shouts. */
const AD: { at: number; tap: Tool; cap: string }[] = [
  { at: 1.6, tap: "fins", cap: "FINS! So fast!" },
  { at: 5, tap: "pick", cap: "Now the pick. Trust me." },
  { at: 8.4, tap: "fins", cap: "WHYYY??" },
];
const startAd = () => {
  mode = "ad";
  track = adTrack;
  placed(["shoes", "fins", "pick"], false);
  only("ad", "things");
  size();
  buttons();
  say("");
  adT = 0;
  adN = 0;
  $("cap").textContent = t("Only 1% can win this race!");
};
const middle = (t: Tool): [number, number] => {
  const r = $("things").querySelector(`[data-t="${t}"]`)?.getBoundingClientRect();
  return r ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0];
};
const adTick = (dt: number) => {
  adT += dt;
  const a = AD[adN];
  if (a) {
    const [x, y] = middle(a.tap),
      u = clamp((adT - a.at + 0.7) / 0.6, 0, 1);
    finger = [x + (1 - u) * 60, y + 4 + (1 - u) * 50, u >= 1 ? 1 : 0];
    if (adT >= a.at) {
      take(race, a.tap);
      race.slapped = -1;
      play("hop");
      hold();
      $("cap").textContent = t(a.cap);
      adN++;
    }
  } else if (adT > 9.4) finger = null;
  if (adT > 11.2) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = null;
  track = tracks[0];
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. You run by yourself. Tap the thing you need next, just before you need it.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("Tracks")}</button></div>`,
  );
  $("st").onclick = () => start(tracks[0].id);
  $("lv").onclick = menu;
};

/* ---------- time ---------- */
const run = () => {
  const was = race.me.seg,
    e = forward(race);
  if (race.me.seg !== was) {
    const { left } = race.me;
    if (left?.seg === was) {
      buttons();
      if (mode === "play") {
        play("swap");
        float(t("{got} for {left}!", { got: t(NAME[race.me.tool]), left: t(SMALL[left.t]) }), "#fff");
      }
    }
    enter(race.segs[race.me.seg].k, race.me.tool);
    hold();
    slapped();
  }
  if (e === "good" && mode === "play") {
    good(race.me.row);
    if (race.me.left?.seg !== was) float(race.me.row > 1 ? t("Now! x{n}", { n: race.me.row }) : t("Now!"), C.gold);
    bits.burst(W * 0.3, H * 0.62 - 20, 14, [C.gold, "#fff", "#ff8a3c"], 170, 260, 5, 0.55, 1);
  }
  if (e === "end") {
    if (mode === "play") {
      overAt = time + 1.7;
      const n = place(race);
      if (n === 1)
        for (let i = 0; i < 3; i++)
          bits.burst(
            W * (0.25 + i * 0.25),
            H * 0.3,
            26,
            ["#ffc928", "#e5484d", "#4aa8e8", "#6cc36a"],
            260,
            320,
            6,
            1.4,
            2,
          );
      float(t(n === 1 ? "FIRST!" : n === 2 ? "Second" : "Third"), C.gold);
    }
  }
};
const follow = (dt: number) => {
  const { segs } = race;
  for (const e of eyes) {
    const v = race.now && (mode === "play" || mode === "ad" || mode === "over") ? 1 : 0,
      s = segs[e.r.seg],
      [, y] = spotOf(segs, e.r);
    e.wait = !race.now;
    e.joy = e.r.done >= 0 && !e.ghost;
    if (e.r.done < 0 && v) e.far += SPEED[s.k][e.r.tool] * dt * (e.r.change ? 0.3 : 1);
    e.dip += (dipOf(segs, e.r) - e.dip) * Math.min(1, dt * 9);
    /* from the bridge to the ground, or up with the water */
    const d = y - e.y;
    e.y += Math.abs(d) > 1.2 ? Math.sign(d) * Math.min(Math.abs(d), dt * 26) : d;
  }
  const me = eyes[0],
    [x] = spotOf(segs, race.me);
  cam.x = x;
  cam.y += (me.y + me.dip * 0.5 - cam.y) * Math.min(1, dt * 7);
};
const draw = (dt: number) => {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#2a2146";
  g.fillRect(0, 0, innerWidth, innerHeight);
  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  const hot = race.me.done < 0 && onStripes(race.segs, race.me) ? race.me.seg : -1;
  scene(g, W, H, M, {
    segs: race.segs,
    eyes,
    cam,
    time,
    air: mode === "ad" ? "village" : airOf(),
    hot,
    tool: race.me.next ?? race.me.tool,
    left: race.me.left,
  });
  bits.draw(g, dt);
  for (const f of floats) {
    f.t += dt;
    g.globalAlpha = clamp(3 - f.t * 2.6, 0, 1);
    /* over the runner, but a long one never leaves the screen */
    g.font = "800 25px 'Baloo 2'";
    const half = Math.min(W / 2, g.measureText(f.w).width / 2 + 6);
    words(g, f.w, clamp(f.x, half, W - half), f.y - f.t * 34, 25 * Math.min(1, 0.4 + f.t * 6), f.c, 7);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.15);
  if (mode !== "ad") top();
  if (mode === "ready")
    words(
      g,
      count > 0.5 ? figures(Math.ceil((count - 0.5) / (still ? 0.3 : 0.633))) : t("GO!"),
      W / 2,
      H * 0.42,
      74,
      C.gold,
      14,
    );
  g.restore();
  if (finger) {
    const [x, y, d] = finger;
    g.save();
    g.translate(x, y + (1 - d) * 10);
    g.rotate(-0.35);
    g.scale(1.3, 1.3);
    curve(
      g,
      "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
      0,
      0,
      "#fff",
      3,
    );
    g.restore();
  }
};
const tick = (dt: number) => {
  time += dt;
  if (mode === "menu" || mode === "bag") return;
  air.fast = mode === "play" && progress(race.segs, race.me) > 0.75;
  if (mode === "ready") {
    const n = Math.ceil(count);
    count -= dt;
    if (Math.ceil(count) !== n && count > 0) play("count");
    if (count <= 0) {
      mode = "play";
      play("go");
      if (!wait) say(tip());
    }
  } else if (mode === "play" || mode === "ad" || (mode === "over" && race.me.done >= 0)) {
    if (!wait) {
      rest += dt * HZ;
      for (; rest >= 1; rest--) {
        run();
        /* the very first edges: time stands still until the finger did it */
        if (mode === "play" && track.id === "a1" && !save.done.a1) wait = lesson(race);
        if (wait) {
          say(t(race.me.seg ? "And back into the shoes. Tap them." : "You stand on the stripes. Now tap the fins."));
          rest = 0;
          break;
        }
      }
    } else {
      const [x, y] = middle(wait);
      finger = [x, y + 6 + Math.abs(Math.sin(time * 4)) * 8, 1];
    }
    if (mode === "ad") adTick(dt);
  }
  if (mode === "play") {
    head();
    if (overAt >= 0 && time > overAt) return finish();
    if (race.now > 260 && !wait && overAt < 0) say("");
  }
  if (mode !== "pause") follow(dt);
  draw(mode === "pause" ? 0 : dt);
};

/* ---------- input ---------- */
$("things").addEventListener("pointerdown", (e) => {
  const t = (e.target as HTMLElement).closest("button")?.dataset.t as Tool | undefined;
  wake();
  if (t) use(t);
});
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === "Escape") {
    if (mode === "play" || mode === "ready") pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "bag") menu();
    return;
  }
  if (mode !== "play" && mode !== "ready") return;
  const el = (e.target as HTMLElement).closest?.("#things button") as HTMLElement | null;
  const things = race.me.bag;
  if (things["123".indexOf(e.key)] && e.key) use(things["123".indexOf(e.key)]);
  else if (el && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    use(el.dataset.t as Tool);
  }
});
$("home").onclick = pause;
$("off").onclick = off;
$("toback").onclick = menu;
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("today").onclick = () => start("today");
$("watch").onclick = () => {
  wake();
  startAd();
};
addEventListener("resize", () => {
  size();
  if (mode === "bag") {
    map();
    tight();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
Object.assign(window, {
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "pause") resume();
    else if (mode === "play" || mode === "ready") overAt >= 0 ? menu() : pause();
    else menu();
    return true;
  },
  fins: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get race() {
      return race;
    },
    get bag() {
      return bag;
    },
    get wait() {
      return wait;
    },
    tracks,
    start,
    menu,
    tick,
  },
});
save = saved("fins", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.best || typeof save.best !== "object") save.best = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, stars: 0, row: 0 };
size();
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  size();
  frames(tick);
});
