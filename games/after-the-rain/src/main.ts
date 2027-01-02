// After the rain: the finger, the postman's round, what the neighbours say, the cards, the list of streets and the fake ad. Who lives where is
// decided in rules.ts, the picture is in street.ts.
import {
  $,
  chaptersOf,
  fonts,
  frames,
  keep,
  levelList,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { dayNow, wonDay } from "../../../shared/day";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { type G } from "./brush";
import { streetOf } from "./days";
import { chapters, levels, type Level } from "./levels";
import { BACK, bust, postman, type Mood } from "./people";
import * as R from "./rules";
import { play, rainy, wake } from "./sound";
import * as S from "./street";
import { big, jokerText, movedText, nameOf, sentence } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "walk" | "over" | "pause" | "ad";
interface Save {
  /** Stars. */
  done: Record<string, number>;
  seen: boolean;
  /** The street of the day that was won last, and how many days in a row. */
  today: { day: number; row: number };
}
interface Drag {
  who: number;
  id: number;
  x: number;
  y: number;
  /** Where the finger came down, and whether it has moved since. */
  x0: number;
  y0: number;
  moved: boolean;
  was: boolean;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  level: R.Street = levels[0],
  r: R.Round = R.begin(level),
  mode: Mode = "menu",
  time = 0,
  day = 0,
  /** The parcel that was tapped, by person. */
  pick = -1,
  drag: Drag | null = null,
  grey = new Set<number>(),
  tips = new Set<number>(),
  helped = false,
  warned = false,
  /** What the light bulb said last: a second tap does it. */
  hinted: R.Thought | null = null,
  /** The sentence a wrong door had against it. */
  against = -1,
  /** What is seen: every parcel glides to its place, every door opens slowly. */
  seenAt: number[] = [],
  pos: [number, number][] = [],
  doors: { open: number; to: number; who: number; mood: Mood; has: boolean }[] = [],
  walk: { stops: Stop[]; n: number; x: number; y: number; t: number; rings: boolean; then: () => void } | null = null,
  wet = 0,
  bow = 0,
  hurry = 1,
  after: (() => void) | null = null,
  wait = 0,
  from: string | null = null,
  adT = 0,
  finger: [number, number] | null = null;
interface Stop {
  door: number;
  who: number;
  right: boolean;
}
const bits = makeBits(),
  store = () => keep("rain", JSON.stringify(save)),
  isToday = () => level.id === "today",
  nameNow = () => (isToday() ? t("Street of the day") : t((level as Level).name));

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  layer = () => document.createElement("canvas");
const sky = layer(),
  town = layer(),
  ground = layer();
let v: S.View = S.layout(level, 300, 300, 60),
  dpr = 1,
  drawn = "";
const size = () => {
  const px = (n: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0,
    flat = innerHeight < 540 && innerWidth > innerHeight;
  document.body.classList.toggle("flat", flat);
  if (mode === "menu") return;
  dpr = between.dots();
  const w = flat ? Math.round(innerWidth * 0.56) : innerWidth,
    /* at the end everybody stands in the open doors, above the card */
    end = mode === "over" && !$("card").hidden,
    h = flat
      ? innerHeight
      : innerHeight - (end ? Math.min($("card").offsetHeight - 8, innerHeight * 0.62) : $("says").offsetHeight) + 14;
  const key = [w, h, dpr, level.id, day].join();
  if (key === drawn) return;
  drawn = key;
  v = S.layout(level, w, h, px("--sat") + (mode === "ad" ? 128 : flat ? 52 : 66), flat ? 4 : 18);
  /* the phone was turned while he was on his way */
  const to = walk?.stops[walk.n];
  if (walk && to) [walk.x, walk.y] = [walk.rings ? feet(to.door)[0] : Math.min(walk.x, w), feet(to.door)[1]];
  for (const c of [cv, sky, town, ground]) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  cv.style.width = `${w}px`;
  cv.style.height = `${h}px`;
  document.body.style.setProperty("--street", `${w}px`);
  document.body.style.setProperty("--ground", `${v.ground}px`);
  document.body.style.setProperty("--bottom", `${h}px`);
  const on = (c: HTMLCanvasElement, f: (e: G) => void) => {
    const e = c.getContext("2d")!;
    e.setTransform(dpr, 0, 0, dpr, 0, 0);
    f(e);
  };
  on(sky, (e) => S.paintSky(e, v));
  on(town, (e) => S.paintHouses(e, level, v));
  on(ground, (e) => S.stones(e, v));
  pos = level.who.map((_, i) => home(i));
};
/** Where a parcel lies when nobody holds it. */
const home = (i: number): [number, number] => {
  const d = seenAt.indexOf(i);
  if (d < 0) return v.bag[i];
  const b = v.doors[d];
  return [b.x + b.w / 2, b.y + b.h - small(d) * 0.44];
};
/** In front of a door a parcel is no wider than the door. */
const small = (d: number) => Math.min(v.parcel * 0.92, v.doors[d].w * 1.02, v.doors[d].h * 0.62);
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "says", "ring", "bubble"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const faces = new Map<string, string>();
const face = (w: R.Name) => {
  /* nobody can read who it was */
  if (w === "?") return '<i class="gone"></i>';
  if (!faces.has(w)) {
    const k = document.createElement("canvas");
    k.width = k.height = 120;
    const e = k.getContext("2d")!;
    e.fillStyle = BACK[w];
    e.fillRect(0, 0, 120, 120);
    e.translate(60, 70);
    e.scale(2.15, 2.15);
    bust(e, w);
    faces.set(w, k.toDataURL());
  }
  return `<img alt="" src="${faces.get(w)}">`;
};
/** The colour by its name: a code like #d9b6ef inside a sentence would get the figures of the language. */
for (const [w, c] of Object.entries(BACK)) document.documentElement.style.setProperty(`--of-${w}`, c);
const bold = (n: string, w: R.Name) =>
  w === "?" ? `<b class="wash" role="img" aria-label="${n}"></b>` : `<b style="--c:var(--of-${w})">${n}</b>`;
/** What the light bulb says, or what a wrong door had against it. What is special on this street stays above it all the time. */
let word = "";
const rule = () => (level.moved ? movedText(level.moved, bold) : level.joker ? jokerText(level, bold) : "");
const list = () => {
  for (const [el, text] of [
    ["rule", rule()],
    ["note", word],
  ]) {
    /* only when it changes: otherwise it is read aloud again */
    if ($(el).innerHTML !== text) $(el).innerHTML = text;
    show(el, !!text);
  }
  const many = level.clues.length + (rule() ? 1 : 0) > 5;
  $("says").classList.toggle("many", many);
  $("says").classList.toggle("both", many && !!rule() && !!word);
  $("list").innerHTML = level.clues
    .map(
      (c, i) =>
        `<button data-i="${i}" aria-pressed="${grey.has(i)}" class="${c.old ? "old" : ""}${grey.has(i) ? " grey" : ""}${tips.has(i) ? " tip" : ""}${against === i ? " against" : ""}"><span class="face">${face(c.by)}</span><span class="what">${c.old ? `<i>${t("Last week")}</i>` : level.joker === c.by ? `<i class="j">${t("Joker")}</i>` : ""}${sentence(c, bold)}</span></button>`,
    )
    .join("");
  const wrong = Array.from({ length: R.WET }, (_, i) => `<i class="${i < r.wrong ? "on" : ""}"></i>`).join("");
  $("drops").innerHTML = wrong;
  $("drops").setAttribute("aria-label", t("Wrong doors: {n} of {all}", { n: r.wrong, all: R.WET }));
};
/** On a phone held sideways the sentences may be longer than the screen. */
const showMarked = () => {
  $("says").scrollTop = 0;
  for (const el of [...$("list").querySelectorAll(".tip, .against")].reverse()) el.scrollIntoView({ block: "nearest" });
};
const paintUi = () => {
  list();
  show("ring", mode === "play" && R.full(r));
  size();
};

/* ---------- a street ---------- */
const fresh = () => {
  r = R.begin(level);
  seenAt = [...r.at];
  doors = level.homes.map(() => ({ open: 0, to: 0, who: -1, mood: "calm", has: false }));
  pos = level.who.map((_, i) => v.bag[i] ?? [0, 0]);
  grey = new Set();
  tips = new Set();
  pick = against = -1;
  drag = walk = null;
  helped = warned = false;
  hinted = null;
  word = "";
  after = null;
  finger = null;
  bow = 0;
  hurry = 1;
  bits.clear();
};
/** What is new on a street that nobody has done yet, until the first parcel lies at a door. */
const newHere = () =>
  save.done[level.id]
    ? ""
    : level.id === "three"
      ? t("Put a parcel in front of every door: drag it, or tap the parcel and then the door.")
      : level.id === "next" || level.id === "stairs"
        ? t("Next door is always the door right beside it, on the same floor.")
        : level.id === "empty"
          ? t("One home is empty: nobody gets a parcel there.")
          : "";
const begin = () => {
  fresh();
  word = newHere();
  mode = "play";
  only("hud", "says");
  $("name").textContent = nameNow();
  drawn = "";
  paintUi();
  $("says").scrollTop = 0;
};
const start = (id: string, on?: number) => {
  wake();
  if (mode === "menu" || !day) day = on ?? dayNow();
  const l = id === "today" ? streetOf(day) : (levels.find((x) => x.id === id) ?? levels[0]);
  level = l;
  from = id;
  begin();
  between.played(isToday() ? nameNow() : `${menuList.label(id)} ${nameNow()}`, id);
};
const again = () => {
  between.tried(level.id);
  begin();
};
/** A parcel somewhere else: the light bulb's word is used up. */
const moved = () => {
  word = "";
  tips.clear();
  hinted = null;
  against = -1;
  seenAt = [...r.at];
  paintUi();
};
const set = (who: number, door: number) => {
  pick = -1;
  if (!R.put(r, who, door)) return false;
  play(door < 0 ? "lift" : "put");
  moved();
  return true;
};

/* ---------- the postman's round ---------- */
const ring = (then: (out: R.Ring) => void) => {
  const out = R.ring(r),
    stops: Stop[] = out.right.map((d) => ({ door: d, who: r.at[d], right: true }));
  if (out.door !== undefined) stops.push({ door: out.door, who: out.lives!, right: false });
  const [x, y] = feet(stops[0].door);
  walk = { stops, n: 0, x: x > v.w / 2 ? v.w + 30 : -30, y, t: 0, rings: false, then: () => then(out) };
  hurry = 1;
  return out;
};
/** Where he stands at a door. */
const feet = (d: number): [number, number] => {
  const b = v.doors[d];
  return [b.x + b.w * 0.5 + (v.flat ? b.w * 1.05 : b.w * 0.62), v.flat && d < level.cols ? b.y + b.h : v.ground + 9];
};
const ringNow = () => {
  if (mode !== "play" || !R.full(r)) return;
  wake();
  pick = -1;
  drag = null;
  word = "";
  tips.clear();
  hinted = null;
  against = -1;
  mode = "walk";
  const out = ring(arrived);
  /* now, not with the card: whoever leaves before that has won too */
  if (r.over === "won") {
    const stars = R.starsOf(r, helped);
    if (isToday()) wonDay(save.today, day);
    else {
      save.done[level.id] = Math.max(save.done[level.id] ?? 0, stars);
      markWon(save, level.id);
    }
    save.seen = true;
    store();
  } else if (r.over === "lost") between.lost();
  void out;
  show("ring", false);
  list();
};
const bubble = (html: string, d: number) => {
  const b = v.doors[d],
    el = $("bubble");
  el.innerHTML = html;
  show("bubble", true);
  const w = el.offsetWidth,
    x = Math.max(6, Math.min(v.w - w - 6, b.x + b.w / 2 - w / 2));
  el.style.left = `${x}px`;
  el.style.top = `${Math.max(56, b.y - el.offsetHeight - 12)}px`;
  el.style.setProperty("--tail", `${b.x + b.w / 2 - x}px`);
};
const opened = (s: Stop) => {
  const d = doors[s.door];
  Object.assign(d, { to: 1, who: s.who, mood: s.right ? "glad" : "cross", has: s.right });
  if (s.right) {
    seenAt[s.door] = -1;
    play("right");
    const b = v.doors[s.door];
    bits.burst(b.x + b.w / 2, b.y + b.h * 0.3, 9, ["#ffd23f", "#fff", "#ff8fc0"], 110, 200, 3, 0.8, 3);
    return;
  }
  play("wrong");
  wet = r.wrong;
  rainy(mode === "ad" ? 1 : r.wrong / R.WET);
  if (r.wrong > 1) play("thunder");
  const who = s.who >= 0 ? nameOf(level.who[s.who]) : "";
  bubble(
    s.who < 0
      ? t("Nobody lives here.")
      : mode === "ad"
        ? t("Who are YOU?!")
        : t("Not mine! I am {who}.", { who: bold(who, level.who[s.who]) }),
    s.door,
  );
  const top = $("drops").children[r.wrong - 1];
  top?.classList.add("on");
};
const stroll = (dt: number) => {
  const w = walk!;
  dt *= hurry;
  const s = w.stops[w.n],
    [x, y] = s ? feet(s.door) : [w.x, w.y];
  if (s && !w.rings) {
    if (Math.abs(w.y - y) > 1) {
      /* to the other floor: out on one side, in again */
      w.x += dt * v.w * 1.5;
      if (w.x > v.w + 30) ((w.x = -30), (w.y = y));
      return;
    }
    const go = dt * Math.max(190, v.w * 0.62),
      left = x - w.x;
    if (Math.abs(left) > go && !still) {
      w.x += Math.sign(left) * go;
      if ((w.t += dt) > 0.2) ((w.t = 0), play("step"));
      return;
    }
    w.x = x;
    w.rings = true;
    w.t = 0;
    play("bell");
    return;
  }
  w.t += dt;
  if (s && w.t > 0.42 && !doors[s.door].to) opened(s);
  if (w.t < (s?.right ? 0.85 : 1.9)) return;
  w.rings = false;
  w.t = 0;
  if (++w.n < w.stops.length) return;
  walk = null;
  w.then();
};
const arrived = (out: R.Ring) => {
  show("bubble", false);
  if (r.over === "won") return won();
  if (out.door !== undefined) {
    against = out.clue ?? -1;
    if (r.over === "lost") return lost(out);
    /* the door stays open, and who lives there has the right parcel now */
    const d = doors[out.door];
    if (out.lives! >= 0) Object.assign(d, { mood: "glad", has: true });
    else d.to = 0;
  }
  mode = "play";
  seenAt = r.at.map((w, d) => (r.open[d] ? -1 : w));
  word =
    against < 0
      ? t("One wrong door.")
      : level.clues[against].by === level.joker
        ? t("One wrong door. The joker said this, so it must not be true:")
        : out.jokes
          ? t("One wrong door. Whoever said this jokes, the way you had it, so it must not be true:")
          : t("One wrong door. This is what did not fit:");
  paintUi();
  showMarked();
};

/* ---------- the end ---------- */
const card = (html: string, low = true) => {
  const el = $("card");
  el.innerHTML = html;
  el.classList.toggle("low", low);
  show("card", true);
  el.scrollTop = 0;
  (el.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const won = () => {
  mode = "over";
  play("won");
  wet = 0;
  rainy(0);
  for (const b of v.doors)
    bits.burst(b.x + b.w / 2, b.y, 12, ["#ffd23f", "#fff", "#e5484d", "#59b7ee", "#7fd06a"], 190, 260, 4, 1.2, 2);
  const stars = R.starsOf(r, helped),
    i = levels.findIndex((x) => x.id === level.id),
    next = isToday() ? undefined : (levels.slice(i + 1).find((x) => !save.done[x.id]) ?? levels[i + 1]),
    joker = level.joker === "one" ? R.joked(level) : undefined,
    row = save.today.row,
    ended = !next && !isToday() && levels.every((x) => save.done[x.id]);
  const why =
    r.wrong && helped
      ? t("A wrong door and a hint cost stars.")
      : r.wrong
        ? t("A wrong door costs a star.")
        : helped
          ? t("A hint costs one star.")
          : "";
  after = () => {
    card(
      `<div class="st big">${starRow(stars)}</div><h2>${t("All delivered!")}</h2><p>${joker ? t("The joker was {who}.", { who: bold(nameOf(joker), joker) }) : ended ? t("That was the last street. Everybody has their post, and you know them all.") : isToday() ? (row > 1 ? t("{n} days in a row. Tomorrow there is another street.", { n: row }) : t("Tomorrow there is another street.")) : t("Every parcel is at the right door.")}</p>${why ? `<p class="n">${why}</p>` : ""}<button class="go" id="nx">${next ? t("Next street") : t("All streets")}</button><div class="two"><button id="ag">${t("Again")}</button>${next ? `<button id="lv">${t("All streets")}</button>` : ""}</div>`,
    );
    $("nx").onclick = () => (next ? start(next.id) : menu());
    $("ag").onclick = () => start(level.id);
    if (next) $("lv").onclick = menu;
    settle($("card"));
    size();
  };
  wait = still ? 0.2 : 1.7;
};
const lost = (out: R.Ring) => {
  mode = "over";
  play("lost");
  const c = out.clue === undefined ? null : level.clues[out.clue],
    tip = isToday() ? "" : t((level as Level).tip);
  list();
  after = () => {
    card(
      `<h2>${t("It pours again")}</h2><p>${t("Two wrong doors, and the ink runs once more.")}</p>${c ? `<p class="n">${c.by === level.joker ? t("The joker said this, so it must not be true:") : out.jokes ? t("Whoever said this jokes, the way you had it, so it must not be true:") : t("This did not fit:")}</p><div class="quote"><span class="face">${face(c.by)}</span><span>${c.old ? `<i>${t("Last week")}</i>` : ""}${sentence(c, bold)}</span></div>` : ""}${tip ? `<p class="n"><b>${t("Tip:")}</b> ${tip}</p>` : ""}<button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="lv">${t("All streets")}</button></div>`,
    );
    $("ag").onclick = () => {
      wake();
      again();
    };
    $("lv").onclick = menu;
    settle($("card"));
    size();
  };
  wait = still ? 0.2 : 1.1;
};
/** Something that is wrong, or the sentences for the next step. */
const hint = () => {
  if (mode !== "play") return;
  tips.clear();
  const truth = R.truth(level);
  if (hinted) {
    /* asked again: it goes there by itself */
    const h = hinted;
    play("hint");
    R.put(r, h.who, h.door);
    hinted = null;
    seenAt = [...r.at].map((w, d) => (r.open[d] ? -1 : w));
    word = t("{who} lives here.", { who: big(nameOf(level.who[h.who])) });
    paintUi();
    return;
  }
  if (!helped && !warned) {
    warned = true;
    play("tap");
    word = t("The light bulb shows the next step. It costs one star. Tap it again if you want it.");
    paintUi();
    return;
  }
  const bad = level.who.findIndex((_, i) => {
    const d = R.doorOf(r, i);
    return d >= 0 && d !== truth[i];
  });
  helped = true;
  play("hint");
  if (bad >= 0) {
    pick = bad;
    word = t("This parcel is at the wrong door: {who}.", { who: bold(nameOf(level.who[bad]), level.who[bad]) });
    paintUi();
    return;
  }
  const h = R.think(
    level,
    level.who.map((_, i) => R.doorOf(r, i)),
  );
  if (!h) {
    word = t("Everything is right. Ring the bells!");
  } else {
    hinted = h;
    h.clues.forEach((i) => tips.add(i));
    const who = bold(nameOf(level.who[h.who]), level.who[h.who]);
    word = !h.clues.length
      ? t("Only one door is left for {who}.", { who })
      : h.clues.length === 1
        ? t("This one sentence shows where {who} lives.", { who })
        : t("Hold these {n} sentences together: they show where {who} lives.", { n: h.clues.length, who });
  }
  paintUi();
  showMarked();
};

/* ---------- the list ---------- */
const menuList = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, { name: l.name }])),
  () => save.done,
  null,
  start,
  { word: "Street" },
);
const menu = () => {
  after = null;
  walk = drag = null;
  mode = "menu";
  rainy(0);
  only("menu");
  menuList.paint(from);
  const now = dayNow(),
    { day: last, row } = save.today;
  $("day").textContent =
    last === now
      ? row > 1
        ? t("Delivered. {n} days in a row", { n: row })
        : t("Delivered. A new one tomorrow")
      : last === now - 1 && row
        ? row > 1
          ? t("{n} days in a row so far", { n: row })
          : t("One day in a row so far")
        : t("The same for everybody");
  tellMore(save, (n) => t("{n} new streets are waiting!", { n }));
  tellUpdated(save, $("chapters"));
};
const rules = () => {
  const l = [
    t("Put a parcel in front of every door: drag it, or tap the parcel and then the door."),
    t("Next door is always the door right beside it, on the same floor."),
    t("There is exactly one answer, and you never have to guess."),
  ];
  if (level.homes.length > level.who.length) l.push(t("One home is empty: nobody gets a parcel there."));
  if (level.moved)
    l.push(
      t("The yellow notes are from last week, before somebody moved. Doors, cats and flowers stayed where they are."),
    );
  if (typeof level.joker === "object")
    l.push(t("Who jokes depends on the home. Whoever lives there always says the opposite. All the others are right."));
  else if (level.joker) l.push(t("Everything the joker says is the opposite of the truth. All the others are right."));
  if (level.clues.some((c) => Object.values(c).includes("?")))
    l.push(
      t("The rain has washed off a name. It was one of the others on this street, and the sentence still counts."),
    );
  return l.map((x) => `<li>${x}</li>`).join("");
};
let paused: Mode = "play";
const pause = () => {
  if (mode !== "play" && mode !== "walk") return;
  paused = mode;
  drag = null;
  mode = "pause";
  card(
    `<h2>${nameNow()}</h2><ul>${rules()}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("All streets")}</button><button data-all>${t("All games")}</button></div>`,
    false,
  );
  $("on").onclick = resume;
  $("ag").onclick = again;
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = paused;
};

/* ---------- the fake ad ---------- */
/** Each parcel to a door that can't be the right one. */
const WRONG = [
  [0, 0],
  [2, 2],
  [1, 1],
];
const startAd = () => {
  level = levels[0];
  mode = "ad";
  fresh();
  wet = 0;
  only("ad", "says");
  drawn = "";
  list();
  size();
  adT = 0;
  $("cap").textContent = t("Only 1% can deliver THIS!");
};
const adTick = (dt: number) => {
  adT += dt;
  if (walk) return;
  const n = Math.floor((adT - 0.9) / 1.15),
    u = (adT - 0.9) / 1.15 - n;
  if (n < 0) return;
  if (n < WRONG.length) {
    const [who, d] = WRONG[n],
      b = v.doors[d],
      a = v.bag[who],
      to: [number, number] = [b.x + b.w / 2, b.y + b.h * 0.7],
      k = Math.max(0, Math.min(1, (u - 0.2) / 0.6)),
      e = k * k * (3 - 2 * k);
    finger = [a[0] + (to[0] - a[0]) * e, a[1] + (to[1] - a[1]) * e];
    if (k > 0 && k < 1) pos[who] = [finger[0], finger[1] - 14];
    if (k === 1 && R.doorOf(r, who) !== d) {
      R.put(r, who, d);
      seenAt = [...r.at];
      play("put");
      $("cap").textContent = n ? t("Looks good to ME!") : t("Who needs to READ?");
    }
    return;
  }
  finger = null;
  if (R.full(r) && !r.wrong) {
    ring(() => {
      show("bubble", false);
      yourTurn();
    });
    return;
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  after = null;
  walk = null;
  finger = null;
  only();
  rainy(0);
  wet = 0;
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. The rain took the addresses off the parcels, but the neighbours know who lives where. Read what they say, look at the houses, and every parcel finds its door.")}</p><button class="go" id="st">${t("Go and read")}</button><div class="two"><button id="lv">${t("All streets")}</button></div>`,
  );
  $("st").onclick = () => start(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- the finger ---------- */
const parcelAt = (x: number, y: number) => {
  let best = -1,
    near = 1e9;
  level.who.forEach((_, i) => {
    const d = R.doorOf(r, i);
    if (d >= 0 && r.open[d]) return;
    const [a, b] = home(i),
      q = (d < 0 ? v.parcel : small(d)) / 2 + 7,
      far = Math.max(Math.abs(x - a), Math.abs(y - b));
    if (far < q && far < near) ((near = far), (best = i));
  });
  return best;
};
/** All of a home counts, not only its door. */
const homeAt = (x: number, y: number) => {
  let best = -1;
  v.homes.forEach((b, d) => {
    if (x >= b.x && x < b.x + b.w && y < b.y + b.h + 8 && (v.flat && d >= level.cols ? y >= b.y + 8 : true) && best < 0)
      best = d;
  });
  return best;
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "walk" || mode === "ad") hurry = mode === "walk" ? 3 : 1;
  if (mode === "over" && after) wait = 0;
  if (mode !== "play" || drag) return;
  const x = e.clientX,
    y = e.clientY,
    i = parcelAt(x, y),
    d = homeAt(x, y);
  /* a parcel in the hand, and a tap on a door: also where another one lies already */
  if (pick >= 0 && pick !== i && d >= 0) {
    if (r.open[d]) play("no");
    else set(pick, d);
    return;
  }
  if (i < 0) {
    if (pick >= 0 && y > v.ground) {
      if (!set(pick, -1)) pick = -1;
    } else pick = -1;
    return;
  }
  drag = { who: i, id: e.pointerId, x, y, x0: x, y0: y, moved: false, was: pick === i };
  pick = i;
  play("lift");
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* it is gone already */
  }
});
addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 9) drag.moved = true;
});
const letGo = (e: PointerEvent) => {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag;
  drag = null;
  if (mode !== "play") return;
  if (!d.moved) {
    /* a second tap lets go of it */
    if (d.was) pick = -1;
    return;
  }
  pick = -1;
  if (e.type === "pointercancel") return;
  const at = homeAt(d.x, d.y - 14);
  if (at >= 0 && r.open[at]) play("no");
  else set(d.who, d.y - 14 > v.ground ? -1 : at);
};
addEventListener("pointerup", letGo);
addEventListener("pointercancel", letGo);
cv.addEventListener("contextmenu", (e) => e.preventDefault());
$("list").onclick = (e) => {
  wake();
  const b = (e.target as HTMLElement).closest("button");
  if (!b || mode !== "play") return;
  const i = +b.dataset.i!;
  if (grey.has(i)) grey.delete(i);
  else grey.add(i);
  play("grey");
  b.classList.toggle("grey", grey.has(i));
  b.setAttribute("aria-pressed", `${grey.has(i)}`);
};
$("ring").onclick = ringNow;
$("hint").onclick = () => {
  wake();
  hint();
};
$("home").onclick = pause;
$("today").onclick = () => start("today");
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
/* keys: a number takes a parcel, the next number is the door, 0 the bag */
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (!back()) return;
  } else if (mode !== "play") return;
  else if (/^\d$/.test(e.key)) {
    const n = +e.key - 1;
    if (pick >= 0) {
      if (n < level.homes.length) set(pick, n);
    } else if (n >= 0 && n < level.who.length && !(r.open[R.doorOf(r, n)] ?? false)) pick = n;
  } else if (e.key === "h") hint();
  else if (e.key === "r") ringNow();
  else return;
  e.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});
const back = () => {
  if (mode === "play" || mode === "walk") pause();
  else if (mode === "pause") resume();
  else if (mode === "over" || mode === "ad") menu();
  else return false;
  return true;
};

/* ---------- a picture ---------- */
const inDoor = (d: number) => {
  const o = doors[d],
    b = v.doors[d];
  if (o.who < 0) return undefined;
  return () => {
    const k = b.w / 46,
      w = level.who[o.who];
    g.save();
    g.translate(b.w / 2, b.h * 0.44 + (o.mood === "glad" && !still ? -Math.abs(Math.sin(time * 5 + d)) * 3 : 0));
    g.scale(k, k);
    bust(g, w, o.mood, Math.sin(time * 1.3 + d * 2) > 0.97);
    g.restore();
    if (o.has) {
      g.save();
      g.translate(b.w / 2, b.h * 0.86);
      S.parcel(g, w, b.w * 0.56);
      g.restore();
    }
  };
};
const draw = (dt: number) => {
  const full = (c: HTMLCanvasElement) => g.drawImage(c, 0, 0, v.w, v.h);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  full(sky);
  if (mode === "over" && r.over === "won") bow = Math.min(1, bow + dt * (still ? 9 : 0.9));
  if (bow > 0) S.rainbow(g, v, bow);
  full(town);
  const aim = drag?.moved ? homeAt(drag.x, drag.y - 14) : -1;
  level.homes.forEach((h, d) => {
    const o = doors[d];
    o.open += (o.to - o.open) * Math.min(1, dt * 10);
    if (d === aim && !r.open[d]) {
      const b = v.homes[d];
      g.fillStyle = "rgba(255,240,170,.34)";
      g.fillRect(b.x, b.y, b.w, b.h);
    }
    S.homeThings(g, h, d, v, still ? 0 : time, o.open < 0.01 ? 0 : o.open, inDoor(d));
  });
  const drawParcel = (i: number) => {
    const d = seenAt.indexOf(i),
      held = drag?.moved && drag.who === i,
      to: [number, number] = held ? [drag!.x, drag!.y - 14] : home(i),
      q = held ? 1 : Math.min(1, dt * 16);
    pos[i] = [pos[i][0] + (to[0] - pos[i][0]) * q, pos[i][1] + (to[1] - pos[i][1]) * q];
    const up = pick === i ? 5 + (still ? 0 : Math.sin(time * 6) * 1.5) : 0;
    g.save();
    g.translate(pos[i][0], pos[i][1] - up);
    if (pick === i) {
      g.shadowColor = "#fff6b0";
      g.shadowBlur = 18 * dpr;
    }
    S.parcel(g, level.who[i], held || d < 0 ? v.parcel : small(d), up);
    g.restore();
  };
  const lies = level.who
    .map((_, i) => i)
    .filter(
      (i) =>
        !(
          doors.some((o) => o.who === i && o.has && o.to) ||
          (r.open[R.doorOf(r, i)] && seenAt.indexOf(i) < 0 && !walk)
        ),
    );
  for (const i of lies) if (seenAt.includes(i) && !(drag?.who === i && drag.moved)) drawParcel(i);
  const man = () => {
    if (!walk) return;
    const k = Math.min(1.15, v.doors[0].h / 62);
    g.save();
    g.translate(walk.x, walk.y);
    g.scale(walk.rings || !walk.stops[walk.n] || feet(walk.stops[walk.n].door)[0] >= walk.x ? k : -k, k);
    if (walk.rings) g.scale(-1, 1);
    postman(g, time * hurry, !walk.rings, walk.rings && walk.t < 0.5);
    g.restore();
  };
  const above = walk && walk.y < v.ground;
  if (above) man();
  if (v.flat) S.gallery(g, v, level.cols);
  S.mirror(g, v, cv, dpr, time, still);
  full(ground);
  if (!above) man();
  for (const i of lies) if (!seenAt.includes(i) && !(drag?.who === i && drag.moved)) drawParcel(i);
  wet +=
    ((mode === "over" && r.over === "won" ? 0 : mode === "ad" && r.wrong ? R.WET : r.wrong) - wet) *
    Math.min(1, dt * 2);
  S.rain(g, v, wet < 0.03 ? 0 : wet / R.WET, still ? 0.4 : time);
  if (drag?.moved) drawParcel(drag.who);
  bits.draw(g, dt);
  if (mode === "ad" && finger) {
    g.save();
    g.translate(finger[0], finger[1]);
    g.rotate(-0.35);
    g.scale(1.2, 1.2);
    hand(g);
    g.restore();
  }
};
const hand = (e: G) => {
  const p = new Path2D(
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
  );
  e.fillStyle = "#fff";
  e.fill(p);
  e.strokeStyle = "#231a33";
  e.lineWidth = 3;
  e.lineJoin = "round";
  e.stroke(p);
};
const tick = (dt: number) => {
  if (mode === "pause") return;
  time += dt;
  if (mode === "ad") adTick(dt);
  if (walk) stroll(dt);
  else if (after && (wait -= dt) <= 0) {
    const f = after;
    after = null;
    f();
  }
};
/** With nothing going on, a third of the pictures is enough: it saves the battery. */
let skipped = 0;
const quiet = () => mode === "pause" || (mode === "play" && !drag && !walk && wet === r.wrong);
const clock = { own: false };
frames((dt) => {
  if (mode === "menu" || clock.own || document.hidden) return;
  tick(dt);
  skipped += dt;
  const glides = pos.some((p, i) => {
    const q = home(i);
    return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.5;
  });
  if (Math.abs(wet - r.wrong) < 0.02) wet = r.wrong;
  if (quiet() && !glides && skipped < 0.045) return;
  draw(mode === "pause" ? 0 : skipped);
  skipped = 0;
});
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => back(),
  rain: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get r() {
      return r;
    },
    get level() {
      return level;
    },
    get pick() {
      return pick;
    },
    get walking() {
      return !!walk;
    },
    levels,
    clock,
    R,
    start,
    menu,
    hint,
    tick,
    draw,
    /** The street of another day, to look at it. */
    onDay: (d: number) => {
      menu();
      start("today", d);
    },
    /** Where a parcel lies, and the middle of a door. */
    parcel: (i: number) => home(i),
    door: (d: number) => [v.doors[d].x + v.doors[d].w / 2, v.doors[d].y + v.doors[d].h / 2],
  },
});
save = saved("rain", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
void fonts().then(() => {
  if (save.seen) menu();
  else startAd();
});
