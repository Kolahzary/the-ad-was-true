// Three tools, one house: the hand of the player, the steps of the house, the cards and the street.
import { dayNow, wonDay } from "../../../shared/day";
import { $, fonts, frames, keep, leaving, makeBits, saved, settle, show, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { curve, type G } from "./brush";
import { unpack } from "./code";
import { garden, house, layout, middle, roomAt, type Shown, type View } from "./house";
import { AD, chapters, houses, THE_END, type Home } from "./houses";
import * as R from "./rules";
import { play, wake, type Sound } from "./sound";
import { tool as drawTool } from "./things";
import { todayOf } from "./today";
import { CAN, LOST, NAMES, PIANO, SNOW, would } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ahead" | "rest" | "ad" | "over" | "pause";
interface Save {
  /** 1: saved, 2: saved with as few hands as possible. */
  done: Record<string, number>;
  seen: boolean;
  /** The day of the calendar that was saved last, and how many in a row. */
  today: { day: number; row: number };
}
interface Past {
  s: R.State;
  butler: number;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  home: Home = houses[0],
  p: R.Plan = home.plan,
  /** Before and after the last hand. */
  a: R.State = R.begin(p),
  s: R.State = a,
  events: R.Event[] = [],
  u = 1,
  past: Past[] = [],
  mode: Mode = "menu",
  time = 0,
  butlerAt = -1,
  mood: Shown["mood"] = "calm",
  hold: Shown["hold"] = null,
  /** The tool in the hand, -1 for none. */
  taken = -1,
  over = -1,
  /** Where the finger drags a tool. */
  drag: { id: number; x: number; y: number; x0: number; y0: number; moved: boolean } | null = null,
  /** What the house does by itself: looking ahead, or the rest after the last hand. */
  film: R.State[] = [],
  filmAt = 0,
  pause_ = 0,
  /** When something new is explained, -1 for never. */
  tellAt = -1,
  hands = 0,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  tip: { tool: number; room: number } | null = null,
  adT = 0,
  adStep = 0,
  finger: [number, number, number] | null = null;
const store = () => keep("house", JSON.stringify(save)),
  bits = makeBits(),
  isToday = () => home.id === "today";

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  screen_ = { w: 1, h: 1, dpr: 1 };
let v: View = { k: 1, W: 120, x: 0, y: 0 };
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
  const top = px("--sat") + (flat ? 4 : mode === "ad" ? 128 : 56),
    low = mode === "ad" ? 120 : $("panel").offsetHeight + 8,
    wide = Math.min(screen_.w - 8, 720);
  v = layout(p, {
    x: flat ? 4 : (screen_.w - wide) / 2,
    y: top,
    w: flat ? left - 8 : wide,
    h: screen_.h - top - (flat ? 8 : low) - px("--sab"),
  });
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const say = (w: string) => {
  if ($("say").textContent !== w) $("say").textContent = w;
};
const icon = (k: R.Tool, full: boolean, n = 112) => {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const e = c.getContext("2d")!;
  e.translate(n / 2, n / 2 + n * 0.02);
  e.scale(n / 104, n / 104);
  drawTool(e, k, full, 1);
  return c.toDataURL();
};
const icons = new Map<string, string>();
const iconOf = (k: R.Tool, full = false) => {
  const key = k + full;
  if (!icons.has(key)) icons.set(key, icon(k, full));
  return icons.get(key)!;
};
/** The three tools at the bottom. */
const hand = () => {
  const l = $("tools").children;
  p.tools.forEach((q, i) => {
    const b = l[i] as HTMLButtonElement,
      full = s.full[i],
      used = !s.uses[i],
      key = `${q.kind}${full}${used}`;
    if (b.dataset.key !== key) {
      b.dataset.key = key;
      b.innerHTML = `<img alt="" src="${iconOf(q.kind, full)}"><b>${t(NAMES[q.kind])}</b><i>${t(used ? "used up" : q.kind === "bucket" ? (full ? "full" : "empty") : "once")}</i>`;
    }
    b.setAttribute("aria-pressed", `${taken === i}`);
    b.classList.toggle("tip", tip?.tool === i);
    b.disabled = used;
  });
  ($("back") as HTMLButtonElement).disabled = !past.length;
};
const rooms = (i: number) => {
  const l: number[] = [];
  if (i >= 0) for (let r = 0; r < p.w * p.h; r++) if (R.wayOf(p, s, i, r)) l.push(r);
  return l;
};

/* ---------- a house ---------- */
/** What is new, one thing at a time. */
const FIRST: Record<string, string> = {
  a1: "Drag a tool into a room, or tap the tool and then the room.",
  a2: "The number on a fire: so many hands are left there.",
  a3: "“What then?” shows what happens if you do nothing. It costs nothing.",
  b1: "Smoke climbs one floor with every hand. The baby must not smell it.",
  c1: "Water in a room with a plug in the wall is the end. Cut the cable first.",
  d1: "Throw the bone, and the dog runs there and pulls out the plug.",
  e1: "That's the neighbour. His number says when he throws his water.",
  f1: "Smoke, water or a dog, and the cat jumps up one floor, onto the candle.",
  g1: "The piano falls through a hole in its floor, and puts out what it lands on.",
  h1: "Smoke or fire under the roof melts the snow: one lot of water comes in.",
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  home = id === "today" ? todayOf(day) : houses.find((h) => h.id === id)!;
  p = home.plan;
  a = s = R.begin(p);
  events = [];
  u = 1;
  past = [];
  hands = 0;
  film = [];
  butlerAt = -1;
  mood = "calm";
  hold = tip = null;
  taken = over = -1;
  drag = null;
  finger = null;
  bits.clear();
  pending = null;
  mode = "play";
  only("hud", "panel");
  $("name").textContent = t(home.name);
  $("sub").textContent = isToday()
    ? t("House of the day")
    : t("House {n} of {all}", { n: houses.indexOf(home) + 1, all: houses.length });
  say(t(home.before));
  tellAt = FIRST[id] ? time + 4.5 : -1;
  for (const b of $("tools").children) (b as HTMLElement).dataset.key = "";
  hand();
  size();
  between.played(
    isToday() ? t("The house of the day") : `${figures(houses.indexOf(home) + 1)}${t(", ")}${t(home.name)}`,
    home.id,
  );
};
const NOISE: Record<R.Way, Sound> = {
  scoop: "scoop",
  pour: "pour",
  close: "metal",
  drain: "metal",
  smother: "cloth",
  cover: "cloth",
  window: "smash",
  hole: "bang",
  cable: "snip",
  pipe: "bang",
  bone: "bark",
};
const listen = (l: R.Event[], w: R.Way | null) => {
  if (w) play(NOISE[w]);
  for (const e of l) {
    if (e.kind === "hiss") play("hiss");
    else if (e.kind === "dog") play("bark");
    else if (e.kind === "cat") play("meow");
    else if (e.kind === "throw") play("pour");
    else if (e.kind === "piano") play("piano");
    else if (e.kind === "fall" || e.kind === "melt") play("drip");
    else if (e.kind === "spread" || e.kind === "spark" || e.kind === "candle") play("fire");
  }
};
/** One hand of the player and the step of the house after it. */
const act = (h: R.Hand) => {
  if (mode !== "play" || s.lost) return;
  u = 1;
  past.push({ s, butler: butlerAt });
  hands++;
  a = s;
  events = [];
  if (h.tool >= 0) {
    butlerAt = h.room;
    hold = { kind: p.tools[h.tool].kind, full: s.full[h.tool] };
  }
  s = R.act(p, a, h, events);
  mood = "calm";
  u = still ? 1 : 0;
  taken = over = -1;
  tip = null;
  listen(events, h.way ?? null);
  say(h.tool < 0 ? t("You wait. The house does not.") : "");
  hand();
  if (still) landed();
};
/** The step is over. */
const landed = () => {
  if (mode === "ahead" || mode === "rest") {
    pause_ = s.lost ? 1.4 : 0.28;
    return;
  }
  if (s.lost) return lost();
  const f = R.future(p, s);
  if (f.saved) {
    film = f.all;
    filmAt = 0;
    mode = "rest";
    pause_ = 0.3;
    say(t("That's it. The rest happens by itself."));
    return;
  }
  if (!f.lost && !$("say").textContent)
    say(
      t(
        f.all[f.all.length - 1]?.smoke.includes(true)
          ? "Nothing gets worse now. But the smoke still has to get out."
          : "Nothing gets worse now. But it isn't over yet.",
      ),
    );
  if (!$("say").textContent && R.trapped(p, s) && !R.trapped(p, a) && s.fire[R.nextDoor(p, s.dog)])
    say(t("The dog is awake. But he doesn't run into the fire next door."));
  if (!$("say").textContent) say(t("Which tool, and where?"));
};
const next = () => {
  const q = film[filmAt++];
  if (q) {
    a = s;
    events = [];
    s = R.step(p, R.copy(a), events);
    listen(events, null);
    u = still ? 1 : 0;
    if (still) pause_ = 0.5;
    return;
  }
  if (mode === "ahead") return stopFilm();
  safe();
};
let keptState: Past | null = null;
/** What happens if nobody does anything. */
const ahead = () => {
  if (mode !== "play" || u < 1) return;
  drop();
  keptState = { s, butler: butlerAt };
  film = R.future(p, s).all;
  filmAt = 0;
  mode = "ahead";
  pause_ = 0.1;
  document.body.classList.add("dream");
  say(t("If nobody does anything …"));
};
const stopFilm = () => {
  if (!keptState) return;
  a = s = keptState.s;
  butlerAt = keptState.butler;
  keptState = null;
  film = [];
  events = [];
  u = 1;
  mood = "calm";
  mode = "play";
  document.body.classList.remove("dream");
  say(t("That was only a thought. Nothing has happened yet."));
  hand();
};
const back = () => {
  if (mode === "ahead") return stopFilm();
  if (!["play", "over"].includes(mode) || !past.length || u < 1) return;
  /* the card of the lost house may still be on its way */
  pending = null;
  const q = past.pop()!;
  a = s = q.s;
  butlerAt = q.butler;
  hands--;
  events = [];
  u = 1;
  mood = "calm";
  hold = tip = null;
  taken = -1;
  mode = "play";
  only("hud", "panel");
  play("back");
  say(t("One hand back."));
  hand();
};
const least = () => home.least;
const lost = () => {
  mode = "over";
  const why = s.lost!.why,
    { title, text } = LOST[why];
  mood =
    why === "zap"
      ? "zap"
      : why === "burnt" || why === "firebaby"
        ? "soot"
        : why === "flood" || why === "wetbaby"
          ? "wet"
          : "worried";
  butlerAt = s.lost!.room;
  between.lost();
  play(why === "zap" ? "zap" : why.endsWith("baby") ? "cry" : "lost");
  pause_ = 1.3;
  pending = () => {
    card(
      `<h2>${t(title)}</h2><p>${t(text)}</p><button class="go" id="bk">${t("One hand back")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("The street")}</button></div>`,
      true,
    );
    $("bk").onclick = back;
    $("ag").onclick = () => start(home.id);
    $("lv").onclick = menu;
    settle($("card"));
  };
};
let pending: (() => void) | null = null;
const won = () => {
  if (isToday()) wonDay(save.today, day);
  else {
    save.done[home.id] = Math.max(save.done[home.id] || 0, hands <= least() ? 2 : 1);
    markWon(save, home.id);
  }
  store();
};
/** After the last hand the rest happens by itself: leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "rest" || ((mode === "play" || mode === "pause") && hands && R.future(p, s).saved)) won();
};
leaving(keepWin);
const safe = () => {
  mode = "over";
  mood = "glad";
  hold = null;
  if (butlerAt < 0) butlerAt = p.w * (p.h - 1);
  play("won");
  for (let r = 0; r < p.w * p.h; r += 2) {
    const [x, y] = middle(p, v, r);
    bits.burst(x, y, 12, ["#ffd23f", "#fff", "#7fc48a", "#59b7ee"], 160, 260, 4, 0.8, 1);
  }
  won();
  const best = hands <= least(),
    more = !isToday()
      ? ""
      : save.today.row > 1
        ? t("{n} days in a row.", { n: save.today.row })
        : t("Tomorrow there is another one.");
  const i = houses.indexOf(home),
    to = houses.slice(i + 1).find((h) => !save.done[h.id]) ?? houses[i + 1],
    done = best
      ? t(
          hands === 1
            ? "<b>{n} hand.</b> It can't be done with fewer."
            : "<b>{n} hands.</b> It can't be done with fewer.",
          { n: hands },
        )
      : t("<b>{n} hands.</b> It can be done with {least}.", { n: hands, least: least() }),
    last = !isToday() && !to;
  pause_ = 1.1;
  pending = () => {
    card(
      `<h2>${t("Saved!")}</h2><p>${t(home.after)}</p><p class="n">${done} ${more}</p>${last ? `<p>${t(THE_END)}</p>` : ""}<button class="go" id="nx">${t(isToday() || last ? "The street" : "Next house")}</button><div class="two"><button id="ag">${t("Again")}</button>${isToday() || last ? "" : `<button id="lv">${t("The street")}</button>`}</div>`,
      true,
    );
    $("nx").onclick = () => (isToday() || last ? menu() : start(to.id));
    $("ag").onclick = () => start(home.id);
    if (!isToday() && !last) $("lv").onclick = menu;
    settle($("card"));
  };
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
/** The next hand of a shortest way from here. */
const hint = () => {
  if (mode !== "play" || u < 1) return;
  drop();
  const w = R.solve(p, s, 10, 30000);
  if (!w || !w.way.length) {
    say(t("From here nobody can save it any more. Go back a hand or two."));
    play("no");
    return;
  }
  const h = w.way[0];
  play("hint");
  if (h.tool < 0) {
    tip = { tool: -1, room: -1 };
    say(t("Now it is best to wait."));
  } else {
    tip = { tool: h.tool, room: h.room };
    taken = h.tool;
    say(would(p, s, h.tool, h.room));
  }
  hand();
};

/* ---------- the street ---------- */
/** Two houses ahead of the saved ones are open. */
const isOpen = (i: number) => i <= houses.filter((h) => save.done[h.id]).length + 2;
const pics = new Map<string, string>();
const pic = (h: Home) => {
  let q = pics.get(h.id);
  if (!q) {
    const c = document.createElement("canvas");
    c.width = c.height = 176;
    const e = c.getContext("2d")!,
      b = R.begin(h.plan);
    /* as it looks when all is well */
    b.fire.fill(0);
    b.water.fill(0);
    b.smoke.fill(false);
    b.leak.fill(false);
    house(
      e,
      {
        p: { ...h.plan, neighbour: [] },
        a: b,
        b,
        u: 1,
        events: [],
        butler: -1,
        hold: null,
        mood: "calm",
        can: [],
        over: -1,
        time: 1,
        signs: false,
      },
      layout(h.plan, { x: 4, y: 8, w: 168, h: 160 }),
      1,
    );
    pics.set(h.id, (q = c.toDataURL()));
  }
  return q;
};
const hang = () => {
  const l = [...document.querySelectorAll<HTMLImageElement>("#street img:not([src])")].slice(0, 2);
  for (const e of l) e.src = pic(houses.find((h) => h.id === e.dataset.pic)!);
  if (l.length && mode === "menu") requestAnimationFrame(hang);
};
const menu = () => {
  stopFilm();
  keepWin();
  pending = null;
  mode = "menu";
  only("menu");
  const n = houses.filter((h) => save.done[h.id]).length,
    to = houses.find((h, i) => !save.done[h.id] && isOpen(i)) ?? houses.find((h) => save.done[h.id] !== 2) ?? houses[0],
    d = dayNow(),
    did = save.today.day === d;
  $("total").innerHTML = t("<b>{n}</b> of {all} houses", { n, all: houses.length });
  $("go").textContent = t(!n ? "Ring the bell" : n === houses.length ? "Once more" : "Next house");
  $("go").onclick = () => start(to.id);
  $("day").textContent = did
    ? t(save.today.row > 1 ? "Saved. {n} days in a row" : "Saved. A new one tomorrow", { n: save.today.row })
    : save.today.day === d - 1 && save.today.row
      ? t(save.today.row > 1 ? "{n} days in a row so far" : "{n} day in a row so far", { n: save.today.row })
      : t("The same for everybody");
  $("street").innerHTML = chapters
    .map((c) => {
      const i = houses.indexOf(c.houses[0]),
        open = isOpen(i);
      return `<section${open ? "" : ' class="shut"'}><h2>${t(c.title)}</h2><p>${open ? t(c.blurb) : t("Not yet.")}</p><div class="row">${c.houses
        .map((h, k) => {
          const on = save.done[h.id];
          return `<button data-id="${h.id}"${isOpen(i + k) ? "" : " disabled"} class="${on ? "safe" : h === to && open ? "next" : ""}${on === 2 ? " best" : ""}" aria-label="${t(on === 2 ? "{name}, saved, with as few hands as possible" : on ? "{name}, saved" : isOpen(i + k) ? "{name}, in trouble" : "{name}, not yet", { name: t(h.name) })}">${on ? `<img alt="" data-pic="${h.id}">` : `<b><span>${figures(i + k + 1)}</span></b>`}</button>`;
        })
        .join("")}</div></section>`;
    })
    .join("");
  tellMore(save, (n) => t("{n} new houses are waiting!", { n }));
  tellUpdated(save, $("street"));
  hang();
};
const pause = () => {
  if (mode === "ahead") stopFilm();
  if (mode !== "play") return;
  keepWin();
  drop();
  mode = "pause";
  card(
    `<h2>${t(home.name)}</h2><ul>${p.tools.map((q) => `<li><img alt="" src="${iconOf(q.kind)}">${t(CAN[q.kind])}</li>`).join("")}<li>${t("Water falls one floor with every hand, smoke climbs one, and fire grows. Four big steps, and a room is lost.")}</li>${p.piano < 0 ? "" : `<li>${t(PIANO)}</li>`}${p.snow.includes(true) ? `<li>${t(SNOW)}</li>` : ""}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("The street")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(home.id);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const AD_HANDS: { tool: number; room: number; cap: string }[] = [
  { tool: 0, room: 0, cap: "An EMPTY bucket?! NOOO!" },
  { tool: 1, room: 3, cap: "A wrench?! For the JAM?" },
  { tool: 2, room: 2, cap: "Is the CHEST cold, or what?!" },
];
const startAd = () => {
  home = { ...houses[0], id: "ad", plan: unpack(AD, "a2", "") };
  p = home.plan;
  a = s = R.begin(p);
  events = [];
  u = 1;
  butlerAt = -1;
  mood = "worried";
  mode = "ad";
  only("ad");
  size();
  adT = adStep = 0;
  finger = null;
  $("cap").textContent = t("Only 1% can save the butler!");
};
const adTick = (dt: number) => {
  adT += dt;
  if (u < 1) u = Math.min(1, u + dt / 0.8);
  const w = adT - 1.4,
    n = Math.floor(w / 2.6),
    q = w - n * 2.6;
  if (w < 0) return;
  if (n >= AD_HANDS.length) {
    finger = null;
    if (w > AD_HANDS.length * 2.6 + 1.6) yourTurn();
    return;
  }
  const { tool: i, room: r, cap } = AD_HANDS[n],
    from: [number, number] = [screen_.w / 2 + (i - 1) * Math.min(110, screen_.w * 0.29), screen_.h - 60],
    [x, y] = middle(p, v, r),
    e = Math.min(1, Math.max(0, (q - 0.4) / 0.9)),
    k = e * e * (3 - 2 * e);
  finger = q < 1.6 ? [from[0] + (x - from[0]) * k, from[1] + (y - from[1]) * k, 1] : null;
  adHold = q < 1.6 && q > 0.35 ? i : -1;
  if (q > 1.5 && adStep === n) {
    adStep++;
    $("cap").textContent = t(cap);
    a = s;
    events = [];
    s = R.act(p, a, { tool: i, room: r }, events);
    butlerAt = r;
    mood = "worried";
    u = 0;
    if (s.lost) {
      mood = s.lost.why === "zap" ? "zap" : "soot";
      butlerAt = s.lost.room;
    }
  }
};
let adHold = -1;
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  /* skipped in the middle of a hand: the house of the ad is not lost, it is over */
  pending = null;
  u = 1;
  finger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Three tools, one house, and it only moves when you do something. So think as long as you like. Going back is free.")}</p><button class="go" id="st">${t("Ring the bell")}</button><div class="two"><button id="lv">${t("The street")}</button></div>`,
  );
  $("st").onclick = () => start(houses[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const drop = () => {
  drag = null;
  taken = over = -1;
  tip = null;
  if (mode === "play") hand();
};
const look = () => {
  if (taken < 0) return;
  say(over >= 0 ? would(p, s, taken, over) : t(CAN[p.tools[taken].kind]));
};
const put = (r: number) => {
  const i = taken,
    way = r >= 0 && i >= 0 ? R.wayOf(p, s, i, r) : null;
  if (!way) {
    if (r >= 0 && i >= 0) {
      say(would(p, s, i, r));
      play("no");
    }
    return false;
  }
  drag = null;
  act({ tool: i, room: r, way });
  return true;
};
$("tools").addEventListener("pointerdown", (e) => {
  wake();
  const b = (e.target as HTMLElement).closest("button");
  if (!b || mode !== "play" || u < 1 || drag || b.disabled) return;
  const i = [...$("tools").children].indexOf(b);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false };
  if (taken !== i) tip = null;
  same = taken === i;
  taken = i;
  over = -1;
  play("tap");
  look();
  hand();
});
/** The tool under the finger was in the hand already. */
let same = false;
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!drag.moved && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 10) return;
  drag.moved = true;
  const r = roomAt(p, v, drag.x, drag.y - (e.pointerType === "touch" ? 22 : 0));
  if (r !== over) {
    over = r;
    look();
  }
});
const letGo = (e: PointerEvent, lose: boolean) => {
  if (!drag || e.pointerId !== drag.id) return;
  const moved = drag.moved,
    r = over;
  drag = null;
  if (lose) return drop();
  if (moved) {
    if (!put(r)) {
      taken = over = -1;
      hand();
    }
  } else if (same) (drop(), say(t("Which tool, and where?")));
};
addEventListener("pointerup", (e) => letGo(e, false));
addEventListener("pointercancel", (e) => letGo(e, true));
/* keys press the buttons without a finger */
$("tools").addEventListener("click", (e) => {
  if (e.detail) return;
  const b = (e.target as HTMLElement).closest("button");
  if (b) pick([...$("tools").children].indexOf(b));
});
const pick = (i: number) => {
  if (mode !== "play" || u < 1 || !s.uses[i]) return;
  taken = taken === i ? -1 : i;
  over = taken < 0 ? -1 : (rooms(i)[0] ?? 0);
  look();
  hand();
};
cv.addEventListener("click", (e) => {
  wake();
  if (mode === "ahead") return stopFilm();
  if (mode === "rest" || (mode === "over" && pending)) {
    pause_ = 0;
    return;
  }
  if (mode !== "play" || u < 1) return;
  const r = roomAt(p, v, e.clientX, e.clientY);
  if (taken >= 0) put(r);
  else if (r >= 0) {
    say(t("First take a tool, then tap the room."));
    play("no");
  }
});
$("wait").onclick = () => {
  wake();
  if (mode === "play" && u >= 1) (drop(), act({ tool: -1, room: -1 }));
};
$("ahead").onclick = () => {
  wake();
  if (mode === "ahead") stopFilm();
  else ahead();
};
$("back").onclick = () => {
  wake();
  back();
};
$("hint").onclick = () => {
  wake();
  if (mode === "ahead") stopFilm();
  hint();
};
$("home").onclick = pause;
$("street").onclick = (e) => {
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
    if (mode === "ahead") stopFilm();
    else if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (mode !== "play" || u < 1) return;
  if ("123".includes(e.key)) pick(+e.key - 1);
  else if (e.key.startsWith("Arrow") && taken >= 0) {
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!,
      c = Math.min(p.w - 1, Math.max(0, (over % p.w) + x)),
      f = Math.min(p.h - 1, Math.max(0, Math.floor(over / p.w) + y));
    over = f * p.w + c;
    look();
  } else if (e.key === "Enter" && taken >= 0 && over >= 0) put(over);
  else if (e.key === "w") $("wait").click();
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
  const [x, y] = finger;
  e.save();
  e.translate(x, y);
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
const float = (k: R.Tool, full: boolean, x: number, y: number, n = 0.62) => {
  g.save();
  g.translate(x, y);
  g.scale(n, n);
  drawTool(g, k, full, time);
  g.restore();
};
const tick = (dt: number) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "play" && tellAt >= 0 && time >= tellAt) {
    tellAt = -1;
    if (!hands && taken < 0) say(t(FIRST[home.id]));
  }
  if (mode === "ad") adTick(dt);
  else if (u < 1) {
    u = Math.min(1, u + dt / (mode === "play" ? 0.62 : 0.55));
    if (u >= 1) landed();
  } else if (mode === "ahead" || mode === "rest" || pending) {
    pause_ -= dt;
    if (pause_ <= 0) {
      if (pending) {
        const f = pending;
        pending = null;
        f();
      } else next();
    }
  }
  if (mode === "ahead" && s.lost && u >= 1) {
    const why = s.lost.why;
    mood = why === "zap" ? "zap" : "worried";
  }
  g.setTransform(screen_.dpr, 0, 0, screen_.dpr, 0, 0);
  garden(g, screen_.w, screen_.h, v.y + (p.h * 100 + 5) * v.k, time, p.snow.includes(true));
  house(
    g,
    {
      p,
      a,
      b: s,
      u,
      events,
      butler: butlerAt,
      hold,
      mood,
      can: mode === "play" && u >= 1 && taken >= 0 ? (tip && tip.room >= 0 ? [tip.room] : rooms(taken)) : [],
      over,
      time,
      signs: mode === "play" || mode === "ahead" || mode === "pause",
    },
    v,
    screen_.dpr,
  );
  if (mode === "ahead") {
    g.fillStyle = "rgba(120,110,200,.2)";
    g.fillRect(0, 0, screen_.w, screen_.h);
  }
  bits.draw(g, dt);
  if (drag?.moved && taken >= 0) float(p.tools[taken].kind, s.full[taken], drag.x, drag.y - 34);
  if (mode === "ad") {
    p.tools.forEach((q, i) => {
      const x = screen_.w / 2 + (i - 1) * Math.min(110, screen_.w * 0.29),
        y = screen_.h - 62;
      g.beginPath();
      g.roundRect(x - 44, y - 44, 88, 88, 18);
      g.fillStyle = "#fff3d6";
      g.fill();
      g.strokeStyle = "#1f1630";
      g.lineWidth = 4;
      g.stroke();
      if (adHold !== i && s.uses[i]) float(q.kind, s.full[i], x, y, 0.7);
    });
    if (adHold >= 0 && finger) float(p.tools[adHold].kind, s.full[adHold], finger[0], finger[1] - 26, 0.75);
    fingerOn(g);
  }
};
Object.assign(window, {
  goBack: () => {
    if (mode === "ahead") stopFilm();
    else if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "rest") menu();
    else return false;
    return true;
  },
  house: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get home() {
      return home;
    },
    get s() {
      return s;
    },
    get busy() {
      return u < 1;
    },
    get said() {
      return $("say").textContent;
    },
    houses,
    start,
    menu,
    tick,
    todayOf,
    solve: () => R.solve(p, s, 10, 60000),
    middle: (r: number) => middle(p, v, r),
    doit: (h: R.Hand) => act(h),
    pic,
    R,
  },
});
save = saved("house", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
