// The little hotel: the house on the screen, taps, the morning shop and the menus. The rules are in rules.ts.
import {
  $,
  clamp,
  fonts,
  frames,
  keep,
  leaving,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  still as calm,
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { C, curve, mix, words } from "./brush";
import { guest as person } from "./people";
import * as H from "./house";
import { MORE } from "./more";
import { BUILDS, NIGHTS, WEEK, longNight } from "./nights";
import { ASKS, WAKES } from "./say";
import { SWAN } from "./swan";
import * as R from "./rules";
import type { Build, Event, Need, Night, State } from "./rules";
import { air, baby, play, trumpet, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause" | "shop" | "book";
interface Save {
  done: Record<string, number>;
  /** The most coins from each night: they pay for the house. */
  best: Record<string, number>;
  builds: string[];
  /** How often a night was lost since it last went well. */
  tries: Record<string, number>;
  /** What has been explained already. */
  know: string[];
  seen: boolean;
  /** Most guests in one long night. */
  long: number;
}
let save: Save = { done: {}, best: {}, builds: [], tries: {}, know: [], seen: false, long: 0 };
let night: Night = NIGHTS[0],
  S: State = R.begin(night),
  M = H.memo(),
  mode: Mode = "menu",
  time = 0,
  acc = 0,
  overAt = -1,
  cursor = "",
  adT = 0,
  adStep = 0,
  /** The best long night before this one. */
  longWas = 0,
  finger: [number, number, number] | null = null,
  floats: { x: number; y: number; t: number; w: string; c: string; s: number }[] = [],
  shake = 0,
  /** The first one tonight who found no right room. */
  missed = -1;
const bits = makeBits();
const store = () => keep("hotel", JSON.stringify(save));
const builds = () => BUILDS.map((b) => b.id).filter((id) => save.builds.includes(id));
const money = () => {
  const got = Object.values(save.best).reduce((a, b) => a + b, 0),
    out = BUILDS.filter((b) => save.builds.includes(b.id)).reduce((a, b) => a + b.price, 0);
  return Math.max(0, got - out);
};
const stars = () => Object.values(save.done).reduce((a, b) => a + b, 0);
const long = () => night.id === "long";
/** The best long night, kept at every happy guest: whoever leaves in the middle keeps it, too. */
const best = () => {
  if (S.served <= save.long) return;
  save.long = S.served;
  store();
};

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  back = document.createElement("canvas");
let dpr = 1,
  K = 1,
  OX = 0,
  OY = 0;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = back.width = innerWidth * dpr;
  cv.height = back.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    /* on its side the buttons stand next to the house */
    flat = innerHeight < 500 && innerWidth > innerHeight,
    top = (flat ? 2 : mode === "ad" ? 60 : 54) + px("--sat"),
    low = innerHeight - px("--sab"),
    up = (S.floors - 1) * H.FLOOR + 72,
    down = H.FLOOR + 18;
  document.body.classList.toggle("flat", flat);
  K = Math.min(innerWidth / (H.WIDE + 12), (low - top) / (up + down), 1.5);
  OX = (innerWidth - H.WIDE * K) / 2;
  const room = low - top - (up + down) * K;
  OY = low - down * K - Math.min(room * 0.42, 90);
  const q = back.getContext("2d")!;
  q.setTransform(dpr, 0, 0, dpr, 0, 0);
  H.sky(q, innerWidth, innerHeight, OY, Math.max(0.8, K));
  q.fillStyle = "#3a2c4e";
  q.fillRect(0, OY, innerWidth, innerHeight - OY);
  q.fillStyle = "#5a4a72";
  q.fillRect(0, OY - 3 * K, innerWidth, 8 * K);
  q.setTransform(dpr * K, 0, 0, dpr * K, OX * dpr, OY * dpr);
  H.still(q, S);
};
const client = (x: number, y: number): [number, number] => [OX + x * K, OY + y * K];
/** What a finger at this place means. */
const hit = (cx: number, cy: number): string => {
  const x = (cx - OX) / K / 4,
    y = (cy - OY) / K,
    f = 1 - Math.ceil(y / H.FLOOR);
  if (x < -3 || x > 103 || f < 0 || f >= S.floors) return "";
  if (f === 0) {
    const q = R.spots(S)
      .filter((o) => o.floor === 0)
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    return Math.abs(q.x - x) < 10 ? q.id : "";
  }
  if (f === 1 && x > 66 && S.asks >= 0 && R.swan(S)) return "swan";
  if (f === 1) return x < 17 ? "" : x < 30.5 ? "tea" : x < 44 ? "milk" : "desk";
  return x < 17 || x > 88 ? "" : "room" + ((f - 2) * 2 + (x < 52.2 ? 0 : 1));
};

/* ---------- what happens ---------- */
/** A long word keeps more room to the side: it never leaves the picture, which is 400 wide. */
const float = (w: string, x: number, y: number, c = "#fff", s = 17) => {
  g.font = `800 ${s}px 'Baloo 2'`;
  const side = clamp(g.measureText(w).width / 2 + 4, 50, 200);
  floats.push({ x: clamp(x, side, 400 - side), y, t: 0, w, c, s });
};
const learn = (what: string) => {
  if (mode === "ad" || save.know.includes(what)) return;
  save.know.push(what);
  store();
};
const COIN = [C.gold, "#fff1b0"];
const happen = (e: Event) => {
  const q = "guest" in e ? S.guests[e.guest] : null,
    [x, y] = q ? H.place(q) : H.place(S.porter),
    feel = (m: H.Memo["mood"][number]["m"], t = 1.6) => {
      if (q) M.mood[q.id] = { m, t };
    };
  if (e.is === "bell") {
    play("bell");
    if (q && S.sent.includes(q.id)) float(t("Back again!"), x, y - 74, "#fff", 16);
  } else if (e.is === "wish") {
    if (e.need !== "case") play(e.need === "flood" ? "water" : "want");
    if (e.need === "noise" && q) (R.WHO[q.who].loud && q.who === "family" ? baby : trumpet)();
  } else if (e.is === "in") {
    learn("desk");
    play("key");
    const bad = q ? R.WHO[q.who].wishes : "";
    if (e.sad) {
      float(t("Oh no..."), x, y - 74, "#ff9a8a");
      feel("cross", 2.4);
    } else {
      float(t(bad ? "Just right!" : "Thank you!"), x, y - 74, "#b8f0a0", 15);
      feel("glad", 1.8);
    }
  } else if (e.is === "sent") {
    learn("desk");
    play("key");
    feel("glad", 4);
    float(t("To the Swan!"), x, y - 74, "#b8f0a0", 16);
  } else if (e.is === "lamp") {
    play("no");
    float(t("The lamp is out"), H.X(R.STREET.x), H.Y(1) - 62, "#fff", 16);
  } else if (e.is === "take") play("take");
  else if (e.is === "put") play("put");
  else if (e.is === "cook") play("cook");
  else if (e.is === "ready") play("ready");
  else if (e.is === "strip") play("bed");
  else if (e.is === "bed") {
    learn("bed");
    play("bed");
    bits.burst(x + 20, y - 30, 10, ["#fff", "#cfe4ff"], 70, 60, 3, 0.7, 1);
  } else if (e.is === "serve") {
    learn(e.need);
    play(e.need === "flood" ? "mop" : "serve");
    play("coin");
    feel("glad");
    float(figures(`+${e.coins}`), x, y - 70, C.gold, 20);
    bits.burst(x, y - 60, 9, COIN, 120, 260, 3.4, 0.7);
    if (e.need === "noise") float(t("Shhh!"), H.X(S.porter.x) + 26, y - 90, "#fff", 16);
  } else if (e.is === "early") {
    play("coin");
    feel("glad", 4);
    float(figures(`+${e.coins}`), x, y - 70, C.gold, 20);
  } else if (e.is === "forgot") {
    play("cross");
    feel("cross", 2.5);
    if (q?.desk) noRoom(q);
    shake = 0.5;
    float(t("Forgotten!"), x, y - 74, "#ff8a78", 19);
    learn("heart");
  } else if (e.is === "left") {
    play("left");
    shake = 1;
    float(t("I'm leaving!"), x, y - 92, "#ff8a78", 19);
  } else if (e.is === "sleep") play("sleep");
  else if (e.is === "dark") {
    play("dark");
    shake = 0.6;
  } else if (e.is === "light") {
    learn("dark");
    play("light");
  } else if (e.is === "full") {
    play("no");
    float(t("No room is ready"), x, y - 74, "#fff", 16);
  } else if (e.is === "down") {
    play("cross");
    feel("cross", 3);
    noRoom(S.guests[e.guest]);
    shake = 0.5;
    learn("room");
    float(
      t(e.why === "too loud" ? "Too loud!" : e.why === "no view" ? "No view!" : "Too many stairs!"),
      x,
      y - 74,
      "#ff8a78",
      19,
    );
  } else if (e.is === "strike") {
    play("bell");
    shake = 0.5;
  } else if (e.is === "open") {
    play("ready");
    const r = S.rooms[e.room];
    float(t("The paint is dry!"), H.X(r.x), H.Y(r.floor) - 60, "#b8f0a0", 16);
  } else if (e.is === "hands") {
    play("no");
    float(t("Hands full"), x, y - 70, "#fff", 16);
  }
};
const run = () => {
  const c = S.coins,
    l = S.left,
    a = S.asks;
  R.step(S, night);
  for (const e of S.events.splice(0)) happen(e);
  if (c !== S.coins || l !== S.left || a !== S.asks) count();
  if (mode === "play" && long()) best();
};
/** A tap on the house. */
const tap = (to: string) => {
  /* the porter himself never goes across the street */
  const id = to === "swan" && S.asks < 0 ? "desk" : to;
  if (!id || mode !== "play" || S.over) return;
  if (S.asks >= 0) {
    const n = id.startsWith("room") ? +id.slice(4) : -1;
    if (id === "swan" && R.send(S)) {
      cursor = cursor && "desk";
      for (const e of S.events.splice(0)) happen(e);
      count();
    } else if (n >= 0 && R.give(S, n)) {
      for (const e of S.events.splice(0)) happen(e);
      count();
    } else if (n < 0) {
      R.later(S);
      play("tap");
    } else {
      play("no");
      float(
        t(S.rooms[n].shut ? "Wet paint" : S.rooms[n].guest >= 0 ? "Taken" : "Not made yet"),
        H.X(S.rooms[n].x),
        H.Y(S.rooms[n].floor) - 50,
        "#fff",
        16,
      );
    }
    return;
  }
  const shut = id.startsWith("room") ? S.rooms[+id.slice(4)] : null;
  if (shut?.shut) {
    play("no");
    float(t("Wet paint"), H.X(shut.x), H.Y(shut.floor) - 50, "#fff", 16);
    return;
  }
  /* once more on the same room: no, not there. Towels and the like can be taken twice, with the tray three times. */
  if (R.enough(S, id)) {
    S.plan = S.plan.filter((q, i) => q !== id || (i === 0 && S.porter.busy > 0));
    play("put");
    return;
  }
  R.go(S, id, true);
  play("tap");
};

/* ---------- words ---------- */
const ITEM: Record<Need, (n: number) => string> = {
  towel: (n) => t("Room {n} wants a towel. Tap the blue towels in the cellar, then the room.", { n }),
  tea: (n) => t("Tea for room {n}. Tap the red kettle, wait for the cup, then tap the room.", { n }),
  milk: (n) => t("The baby is hungry. Tap the pot next to the kettle, then room {n}.", { n }),
  case: (n) => t("The case is too heavy for them. Tap the desk to take it, then room {n}.", { n }),
  flood: (n) => t("A pipe has burst! The mop is in the cellar, then quickly to room {n}.", { n }),
  noise: (n) => t("What a noise! Tap room {n} and ask for some quiet.", { n }),
};
/** What to do with full hands: the first thing in them that nobody wants goes back. */
const AWAY: Record<R.Item, string> = {
  sheets: "Your hands are full. Tap the white sheets in the cellar to put one back.",
  towel: "Your hands are full. Tap the blue towels in the cellar to put one back.",
  tea: "Your hands are full. Tap the red kettle to put a cup back.",
  milk: "Your hands are full. Tap the pot next to the kettle to put the milk back.",
  mop: "Your hands are full. Tap the blue bucket in the cellar to put the mop back.",
  dirty: "Your hands are full. Tap the washing machine in the cellar for the old sheets.",
  case: "Your hands are full. First bring what you carry.",
};
const fullHands = () => {
  const h = S.porter.hold,
    many = (i: R.Item) => h.filter((q) => q === i).length;
  return t(AWAY[h.find((i) => i === "dirty" || (i !== "case" && many(i) > R.wants(S, i))) ?? "case"]);
};
/** He can't take this, too. */
const noHand = (item: R.Item | null) => !!item && S.porter.hold.length >= R.room4(S) && !S.porter.hold.includes(item);
const hintNow = (): string => {
  if (mode !== "play" || S.over) return "";
  if (S.asks >= 0) {
    const q = S.guests[S.asks];
    if (S.book && R.free(S).every((r) => R.wrong(S, q, r.n)))
      return `${t(WAKES[q.who])} ${t(R.swan(S) ? "No room here is right. Send them to the Swan, or tap the cellar, then they wait." : "No room is right: tap anywhere else, then they wait.")}`;
    return `${t(ASKS[q.who])} ${t(R.swan(S) ? "Which room, or the Swan?" : "Which one?")}`;
  }
  const know = (q: string) => save.know.includes(q);
  if (S.dark && !know("dark")) return t("No light, and a cold stove. The fuse box is in the cellar, on the right.");
  for (const q of S.guests)
    for (const w of q.wishes)
      if (!know(w.need) && (w.need !== "case" || q.is === "in" || q.is === "up"))
        return noHand(R.WEARS[w.need]) ? fullHands() : ITEM[w.need](q.room + 1);
  const d = S.guests.some((q) => q.is === "desk");
  if (d && !know("desk") && R.free(S).length) return t("The bell! Tap the desk.");
  const u = S.rooms.find((r) => r.guest < 0 && r.bed !== "clean");
  /* an unmade bed needs a free hand, or the old sheets can't come off */
  const h = S.porter.hold,
    stuck =
      u &&
      h.length >= R.room4(S) &&
      !(h.includes("sheets") && (R.has(S, "chute") || S.rooms.some((r) => r.guest < 0 && r.bed === "bare")));
  if (stuck && h.every((i) => i === "sheets"))
    return t("You need a free hand for the old sheets. Tap the white sheets in the cellar to put one back.");
  if (stuck && !know("bed")) return fullHands();
  if (u && !know("bed"))
    return t("Room {n} isn't made. Tap the white sheets in the cellar, then the room.", { n: u.n + 1 });
  if (know("heart") && !know("heart2") && S.guests.some((q) => q.hearts === 1 && q.is !== "gone"))
    return t("Forget somebody twice, and they walk out. After three the owner sends you home.");
  const hour = S.soon && night.strike?.[S.struck];
  if (hour) return t(hour.soon);
  if (R.swan(S) && S.swan!.until - S.t < 12) return t("The lamp of the Swan goes out in a moment!");
  if (know("room") && !know("room2") && S.back)
    return t("A wrong room counts like being forgotten. Twice, and they walk out.");
  if (S.t < 7 && !long()) return t(night.text);
  return "";
};
const count = () => {
  $("lives").innerHTML = [0, 1, 2]
    .map(
      (i) =>
        `<svg viewBox="0 0 24 24" class="${i < S.left ? "off" : ""}"><path d="M12 21C-4 10 5 -1 12 7C19 -1 28 10 12 21Z"/>${i < S.left ? '<path d="M12 7l-3 4 5 3-2 6"/>' : ""}</svg>`,
    )
    .join("");
  $("lives").setAttribute("aria-label", t("{n} of 3 guests have walked out", { n: S.left }));
  $("coins").textContent = figures(S.coins);
  $("name").textContent = t(long() ? "Long night" : night.name);
  /* whoever stays at the Swan is not ours any more */
  const all = S.guests.filter((q) => q.hearts > 0 && !(q.away && S.swan?.back === undefined)).length,
    ok = S.served + S.guests.filter((q) => q.asleep).length;
  $("sub").textContent = long() ? t("{n} happy", { n: S.served }) : t("{n} of {all} happy", { n: ok, all });
};

/* ---------- drawing ---------- */
const quiet = () =>
  !S.plan.length &&
  S.porter.busy <= 0 &&
  !S.dark &&
  S.asks < 0 &&
  !S.soon &&
  S.guests.every(
    (q) =>
      q.is === "gone" || q.is === "bye" || (q.is === "in" && !q.wishes.length) || (q.is === "door" && S.t < q.plan.at),
  ) &&
  S.rooms.every((r) => r.guest >= 0 || r.bed === "clean");
const draw = (dt: number) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(back, 0, 0);
  g.setTransform(dpr * K, 0, 0, dpr * K, OX * dpr, OY * dpr);
  shake = Math.max(0, shake - dt * 3);
  if (shake && !calm) g.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 8);
  H.move(g, S, M, {
    time,
    pick: S.asks >= 0 ? R.free(S).map((r) => r.n) : null,
    sign: clamp(asked / SIGN_UP, 0, 1),
    cursor,
  });
  bits.draw(g, dt);
  for (const f of floats) {
    f.t += dt;
    g.globalAlpha = clamp(3.6 - f.t * 2.4, 0, 1);
    words(g, f.w, f.x, f.y - f.t * 16, f.s * Math.min(1, 0.5 + f.t * 6), f.c, 4.5);
    g.globalAlpha = 1;
  }
  floats = floats.filter((f) => f.t < 1.5);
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
let was: Record<string, [number, number]> = {};
const walkers = (dt: number) => {
  const one = (key: string, x: number, y: number) => {
    const o = was[key],
      d = o ? Math.hypot(x - o[0], y - o[1]) : 0;
    if (o && d > 0.05 && d < 60) {
      M.step[key] = (M.step[key] ?? 0) + d * 0.115;
      M.step[key + "m"] = 0.09;
      if (Math.abs(x - o[0]) > 0.05) M.face[key] = Math.sign(x - o[0]);
    } else M.step[key + "m"] = Math.max(0, (M.step[key + "m"] ?? 0) - dt);
    was[key] = [x, y];
  };
  one("p", ...H.place(S.porter));
  for (const q of S.guests) if (q.is !== "gone") one("g" + q.id, ...H.place(q));
  for (const q of Object.values(M.mood)) q.t -= dt;
  for (const q of S.guests) if (q.is === "in" && !(M.step[`g${q.id}m`] > 0)) M.face["g" + q.id] = 1;
};

/* ---------- pages ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad"]) show(el, on.includes(el));
};
const setUp = (n: Night, b: Build[]) => {
  night = n;
  S = R.begin(n, b, long() ? 0 : (save.tries[n.id] ?? 0));
  M = H.memo();
  was = {};
  floats = [];
  bits.clear();
  acc = shake = 0;
  overAt = missed = -1;
  cursor = "";
  finger = null;
  size();
};
const open = (i: number) => i === 0 || !!save.done[NIGHTS[i - 1].id];
const start = (id: string) => {
  wake();
  if (save.know.includes("heart")) learn("heart2");
  if (save.know.includes("room")) learn("room2");
  mode = "play";
  setUp(id === "long" ? longNight(1 + Math.floor(Math.random() * 1e9)) : NIGHTS.find((n) => n.id === id)!, builds());
  longWas = save.long;
  only("hud");
  count();
  between.played(t(night.name), night.id);
  if (night.book) book();
};
/** A small picture of somebody, for the guest book. */
const faces: Record<string, string> = {};
const face = (who: R.Who) => {
  if (faces[who]) return faces[who];
  const c = document.createElement("canvas");
  c.width = 132;
  c.height = 132;
  const q = c.getContext("2d")!;
  q.setTransform(2, 0, 0, 2, 33 * 2, 64 * 2);
  q.scale(0.92, 0.92);
  person(q, who, { mood: "calm", face: 1, step: 0, time: 0, id: 1 });
  return (faces[who] = c.toDataURL());
};
const bookList = (who: R.Guest[]) => {
  const all = [...who].sort((a, b) => a.plan.at - b.plan.at),
    late = R.swan(S) ? all.findIndex((q) => !R.before(S, q)) : -1,
    lamp = `<li class="lamp">${SIGN}<div><b>${t("The lamp of the Swan goes out")}</b><span>${t("whoever comes later is too late")}</span></div></li>`,
    back = S.swan?.back;
  return `<ul class="book">${all
    .map((q, i) => {
      const k = R.WHO[q.who],
        still = R.has(S, "wool") && (k.wish === "still" || k.loud),
        what = t(still ? "takes any room" : (k.wishes ?? (k.loud ? "loud, nobody quiet next door" : "takes any room")));
      return `${i === late ? lamp : ""}<li><img src="${face(q.who)}" alt=""><div><b>${t(k.name)}</b><span class="${H.tag(S, q.who)}">${what}</span>${q.plan.leaves === undefined ? "" : `<span>${t("leaves early, the bed is free again")}</span>`}</div></li>`;
    })
    .join(
      "",
    )}${back !== undefined && S.t < back && (R.swan(S) || S.sent.length) ? `<li class="lamp">${SIGN}<div><b>${t("Midnight")}</b><span>${t("whoever went to the Swan comes back and needs a room")}</span></div></li>` : ""}</ul>`;
};
const SIGN =
  '<svg viewBox="-16 -14 32 28" aria-hidden="true"><path d="M-9 3C-7 10 8 11 11 2C8 4 5 0 1 2C-2 3 -3 1 -2 -2C-1 -5 -1 -9 -5 -9C-8 -9 -9 -7 -9 -5C-6 -6 -5 -5 -5 -3C-6 -1 -9 0 -9 3Z"/></svg>';
/** Before a night with the guest book: who comes, and in which order. */
const book = () => {
  mode = "book";
  const first = S.swan
    ? save.done.swan
      ? ""
      : `<p>${t("Who is one too many? When they stand at the desk, tap the Swan instead of a room.")}</p>`
    : save.done.book
      ? ""
      : `<p>${t("Whoever gets a wrong room comes back down, and that counts like being forgotten.")}</p>`;
  card(
    `<h2>${t(night.name)}</h2><p>${t(night.text)}</p>${first}<h3>${t("They come in this order")}</h3>${bookList(S.guests)}<button class="go" id="on">${t("Open the door")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`,
  );
  $("on").onclick = resume;
  $("lv").onclick = menu;
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const nextOf = () => NIGHTS.find((n, i) => !save.done[n.id] && open(i));
const menu = () => {
  mode = "menu";
  only("menu");
  $("total").innerHTML = t("<b>{n}</b> of {all} stars", { n: stars(), all: NIGHTS.length * 3 });
  const n = nextOf() ?? NIGHTS[NIGHTS.length - 1];
  $("go").textContent = t("Play {name}", { name: t(n.name) });
  $("go").onclick = () => start(n.id);
  $("build").querySelector("b")!.textContent = t("{n} coins", { n: money() });
  const tile = (q: Night) => {
    const i = NIGHTS.indexOf(q);
    return `<button data-id="${q.id}" ${open(i) ? "" : "disabled"} aria-label="${t("{name}, {n} stars", { name: t(q.name), n: save.done[q.id] ?? 0 })}"><b>${t(q.name)}</b><span class="st">${starRow(save.done[q.id] ?? 0)}</span></button>`;
  };
  $("nights").innerHTML = WEEK.map(tile).join("");
  $("more").innerHTML = MORE.map(tile).join("");
  $("inn").innerHTML = SWAN.map(tile).join("");
  tellMore(save, (n) => t("{n} new nights are waiting!", { n }));
  for (const l of ["nights", "more", "inn"]) tellUpdated(save, $(l));
  const l = $("long") as HTMLButtonElement;
  l.disabled = !save.done.sun;
  l.querySelector("b")!.textContent = !save.done.sun
    ? t("Opens after Sunday")
    : save.long
      ? t("Best: {n} happy guests", { n: save.long })
      : t("How many before three walk out?");
};
const result = () => {
  if (long()) best();
  else if (S.over === "done") {
    delete save.tries[night.id];
    save.done[night.id] = Math.max(save.done[night.id] ?? 0, R.starsFor(S));
    markWon(save, night.id);
    save.best[night.id] = Math.max(save.best[night.id] ?? 0, S.coins);
  } else if (S.over === "lost") {
    save.tries[night.id] = (save.tries[night.id] ?? 0) + 1;
    between.lost();
  }
  store();
};
/** Somebody was forgotten at the desk or came back down. Was there no right room left? One that only has to be made counts as there: then the porter was slow. */
const noRoom = (g: R.Guest) => {
  if (missed < 0 && !S.rooms.some((r) => r.guest < 0 && !r.shut && !R.wrong(S, g, r.n))) missed = g.id;
};
/** On a night with the Swan: what was wrong about whom one sent. */
const swanSays = () => {
  if (!S.swan || missed < 0) return "";
  /* in English "The baby" is "the baby" in the middle of a sentence */
  const who = (id: number) => t(R.WHO[S.guests[id].who].name),
    one = who(missed),
    other = one.replace(/^The /, "the "),
    [a, b] = S.sent.map(who);
  if (!S.sent.length) return t("There were more guests than beds, and nobody slept at the Swan.");
  if (S.sent.includes(missed))
    return t("{who} came back from the Swan, and there was no right room. The book says who leaves early.", {
      who: one,
    });
  return b
    ? t("{a} and {b} slept at the Swan, and then there was no right room for {other}.", { a, b, other })
    : t("{who} slept at the Swan, and then there was no right room for {other}.", { who: a, other });
};
/** What the stars of this night are for. */
const how = (got: number) =>
  got === 3
    ? t(S.book ? "Everybody in the right room, and nobody was forgotten." : "Nobody was forgotten.")
    : got === 2
      ? t(
          S.back
            ? "Nobody walked out. For the third star, nobody may come back down."
            : "Nobody walked out. For the third star, nobody may be forgotten.",
        )
      : t(
          S.left === 1
            ? "One guest walked out. A star for keeping them all."
            : "Two guests walked out. A star for keeping them all.",
        );
const finish = () => {
  const old = longWas,
    before = money();
  result();
  mode = "over";
  if (long()) {
    const n = S.served;
    play(n > old ? "won" : "lost");
    card(
      `<h2>${t("{n} happy guests", { n })}</h2><p>${n > old ? (old ? t("A new best. Before it was {n}.", { n: old }) : t("And three who weren't. Good morning!")) : t("Your best long night: {n}.", { n: save.long })}</p><button class="go" id="ag">${t("Another long night")}</button><div class="two"><button id="hs">${t("The hotel")}</button><button id="lv">${t("Nights")}</button></div>`,
    );
  } else if (S.over === "done") {
    const got = R.starsFor(S),
      nx = NIGHTS[NIGHTS.indexOf(night) + 1],
      plus = money() - before,
      buy = BUILDS.some((b) => !save.builds.includes(b.id) && b.price <= money());
    play("won");
    card(
      `<div class="st big">${starRow(got)}</div><h2>${t(nx ? "Good morning!" : "The whole house sleeps")}</h2><p>${t(night.after)}</p><p>${how(got)}${swanSays() ? `<br>${swanSays()}` : ""}<br><b>${plus > 0 ? t("+{n} coins", { n: plus }) : t("{n} coins, no more than before", { n: S.coins })}</b></p>${buy ? `<button class="go" id="hs">${t("Build something")}</button>` : nx ? `<button class="go" id="nx">${t(nx.name)}</button>` : `<button class="go" id="lo">${t("The long night")}</button>`}<div class="two"><button id="ag">${t("Again")}</button><button id="lv">${t("Nights")}</button></div>`,
    );
    if (!buy && nx) $("nx").onclick = () => start(nx.id);
    if (!buy && !nx) $("lo").onclick = () => start("long");
  } else {
    play("lost");
    card(
      `<h2>${t("Three have left")}</h2><p>${
        swanSays()
          ? `${swanSays()}</p><p>${t("Look in the book first: of whom are there more than right rooms? One of those has to go to the Swan, before its lamp goes out.")}`
          : S.back >= 2
            ? t(
                "{n} times somebody came back down from a wrong room. The guest book shows who comes later: keep the lower rooms for Granny and the top ones for the film star. Better to let somebody wait at the desk than to give the wrong key.",
                { n: S.back },
              )
            : t(
                "The owner has to finish the night. Take two things at once, and keep in mind who has waited longest: the ring shows it. The owner will ask the guests for a little more patience.",
              )
      }</p><button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="hs">${t("The hotel")}</button><button id="lv">${t("Nights")}</button></div>`,
    );
  }
  $("ag").onclick = () => start(night.id);
  $("lv").onclick = menu;
  const h = document.getElementById("hs");
  if (h) h.onclick = shop;
  settle($("card"));
};
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && S.over === "done") finish();
};
leaving(keepWin);
const shop = () => {
  mode = "shop";
  only("card");
  setUp({ ...night, plans: [], dirty: 0 }, builds());
  const n = nextOf();
  card(
    `<h2>${t("What shall we build?")}</h2><p class="purse">${t("{n} coins", { n: money() })}</p><ul class="shop">${[
      ...BUILDS,
    ]
      .sort((a, b) => +save.builds.includes(a.id) - +save.builds.includes(b.id))
      .map((b) => {
        const mine = save.builds.includes(b.id);
        return `<li${mine ? ' class="mine"' : ""}><div><b>${t(b.name)}</b><span>${t(b.text)}</span></div>${mine ? `<i aria-label="${t("built")}">✓</i>` : `<button data-b="${b.id}" ${b.price > money() ? "disabled" : ""} aria-label="${t("Build {name} for {n} coins", { name: t(b.name), n: b.price })}">${figures(b.price)}</button>`}</li>`;
      })
      .join(
        "",
      )}</ul><button class="go" id="nx">${n ? t(n.name) : t(save.done.sun ? "The long night" : "Nights")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`,
  );
  $("nx").onclick = () => (n ? start(n.id) : save.done.sun ? start("long") : menu());
  $("lv").onclick = menu;
  for (const b of $("card").querySelectorAll<HTMLButtonElement>("[data-b]"))
    b.onclick = () => {
      wake();
      const at = $("card").scrollTop;
      if (save.builds.includes(b.dataset.b!) || BUILDS.find((q) => q.id === b.dataset.b)!.price > money()) return;
      save.builds.push(b.dataset.b!);
      store();
      play("build");
      shop();
      $("card").scrollTop = at;
    };
};
const pause = () => {
  if (mode !== "play" || S.over) return;
  mode = "pause";
  card(
    `<h2>${t(night.name)}</h2><p>${t(long() ? "Guests come faster and faster. After three have walked out it's over." : "A star for getting through the night, one if nobody walks out, one if nobody is forgotten.")}</p>${night.book ? bookList(S.guests.filter((q) => q.is === "door" || q.is === "desk")) : ""}<p>${t("Tap where you want to go, also several places in a row. Tap a place again to take it back.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Nights")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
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
const AD: { at: number; cap?: string; to?: string }[] = [
  { at: 0, cap: "Only 1% can run this hotel!" },
  { at: 0.9, to: "towel" },
  { at: 3.4, to: "room1", cap: "She wants a TOWEL!" },
  { at: 7, cap: "WHY is she angry??", to: "tea" },
  { at: 9, cap: "MORE WATER?!" },
  { at: 10.6, cap: "WHYYY??" },
];
const startAd = () => {
  mode = "ad";
  setUp(
    {
      id: "ad",
      name: "",
      text: "",
      dirty: 0,
      after: "",
      plans: (["star", "quiet", "granny"] as const).map((who) => ({ who, at: 0, needs: [] })),
    },
    ["shoes"],
  );
  S.guests.forEach((q, i) => {
    const r = S.rooms[[1, 2, 0][i]];
    Object.assign(q, { is: "in", floor: r.floor, x: r.x - 8.5, room: r.n, t: -99 });
    r.guest = q.id;
  });
  S.guests[0].wishes.push({ need: "flood", left: 60, all: 90 });
  only("ad");
  adT = adStep = 0;
};
const adTick = (dt: number) => {
  adT += dt;
  const a = AD[adStep];
  if (a && adT >= a.at) {
    adStep++;
    if (a.cap) $("cap").textContent = t(a.cap);
    if (a.to) {
      const q = R.spotOf(S, a.to);
      finger = [H.X(q.x), H.Y(q.floor) - 34, 1];
      R.go(S, a.to);
      play("tap");
    }
  }
  if (finger) finger[2] = clamp(finger[2] - dt * 1.4, 0, 1);
  const n = AD.slice(adStep).find((q) => q.to);
  if (finger && n && adT > n.at - 0.8) {
    const q = R.spotOf(S, n.to!);
    finger[0] = mix(finger[0], H.X(q.x), Math.min(1, dt * 7));
    finger[1] = mix(finger[1], H.Y(q.floor) - 34, Math.min(1, dt * 7));
  }
  M.open = time;
  if (adT > 8.2) {
    finger = null;
    for (const r of S.rooms) r.wet = Math.max(r.wet, (adT - 8.2) * 14);
    for (const q of S.guests) M.mood[q.id] = { m: "shock", t: 1 };
    M.sea = clamp((adT - 9.2) / 2.4, 0, 1);
    if (adT < 11.4) play("water");
  }
  if (adT > 12.6) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. You are the night porter, alone, with two hands. Tap where you want to go: the towels, the stove, a room. And please, for water take the mop.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Nights")}</button></div>`,
  );
  $("st").onclick = () => start(NIGHTS[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
/** How long the question has been there, and how long the sign of the Swan takes to come up: only then can it be tapped. */
let asked = 0;
const SIGN_UP = 1;
cv.addEventListener("pointerdown", (e) => {
  wake();
  cursor = "";
  const to = e.isPrimary ? hit(e.clientX, e.clientY) : "";
  /* the second of two quick taps on the desk was not meant for the sign that has just come up there: nobody comes back from the Swan */
  if (to === "swan" && asked < SIGN_UP) return;
  tap(to);
});
const DIR: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") S.asks >= 0 ? R.later(S) : pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "shop" || mode === "book") menu();
    return;
  }
  if (mode !== "play" || S.over) return;
  const d = DIR[e.key];
  if (d) {
    (document.activeElement as HTMLElement | null)?.blur();
    const from = (cursor && R.spotOf(S, cursor)) || { floor: S.porter.floor, x: S.porter.x, id: "" },
      to = [...R.spots(S), ...(S.asks >= 0 && R.swan(S) ? [R.STREET] : [])]
        .filter((q) =>
          d[0] ? q.floor === from.floor && (q.x - from.x) * d[0] > 0.5 : (q.floor - from.floor) * d[1] > 0,
        )
        .sort(
          (a, b) =>
            Math.abs(a.floor - from.floor) * 1000 +
            Math.abs(a.x - from.x) -
            Math.abs(b.floor - from.floor) * 1000 -
            Math.abs(b.x - from.x),
        )[0];
    if (to) cursor = to.id;
    else if (!cursor) cursor = "desk";
  } else if ((e.key === " " || e.key === "Enter") && cursor && !(e.target as HTMLElement).closest?.("button")) {
    wake();
    tap(cursor);
  } else return;
  e.preventDefault();
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", pause);
button("skip", yourTurn);
button("watch", startAd);
button("build", shop);
button("long", () => start("long"));
for (const id of ["nights", "more", "inn"])
  $(id).onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (b && !b.disabled) start(b.dataset.id!);
  };
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});

/* ---------- loop ---------- */
const tick = (dt: number) => {
  time += dt;
  asked = S.asks < 0 ? 0 : asked + dt;
  if (mode === "ad") adTick(dt);
  if (mode === "play" || mode === "ad" || mode === "over") {
    /* nobody wants anything: no standing about */
    acc += dt * (mode === "play" && quiet() ? 3 : 1);
    for (let i = 0; acc >= R.DT && i < 24; i++) {
      acc -= R.DT;
      run();
    }
    walkers(dt);
    if (mode === "play") {
      const n = S.guests.reduce((a, q) => a + q.wishes.length + (q.desk ? 1 : 0), 0);
      air.hurry += (clamp(n / 6, 0, 1) - air.hurry) * Math.min(1, dt);
      if (S.over) {
        if (overAt < 0) overAt = 0;
        if ((overAt += dt) > 1.7) finish();
      }
    }
  }
  air.on = mode !== "pause" && !document.hidden;
  const say = $("say"),
    text = hintNow();
  if (say.textContent !== text) say.textContent = text;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
/** A save from somewhere else, or half of one, must not stop the game. */
const tidy = (q: Save): Save => {
  const nums = (o: unknown, max: number) =>
      Object.fromEntries(
        Object.entries(o && typeof o === "object" ? (o as Record<string, unknown>) : {})
          .filter(([k, v]) => NIGHTS.some((n) => n.id === k) && Number.isFinite(v) && (v as number) > 0)
          .map(([k, v]) => [k, Math.min(max, Math.round(v as number))]),
      ),
    list = (o: unknown) => (Array.isArray(o) ? [...new Set(o.filter((s) => typeof s === "string"))] : []);
  return {
    ...q,
    done: nums(q.done, 3),
    best: nums(q.best, 999),
    tries: nums(q.tries, 9),
    builds: list(q.builds),
    know: list(q.know),
    seen: !!q.seen,
    long: Number.isFinite(q.long) ? Math.max(0, Math.round(q.long)) : 0,
  };
};
const boot = async () => {
  save = tidy(saved("hotel", save));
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
    if (mode === "pause") resume();
    else if (mode === "play" && S.asks >= 0) R.later(S);
    else if (mode === "play" && !S.over) pause();
    else {
      if (mode === "play") result();
      menu();
    }
    return true;
  },
  hotel: {
    get state() {
      return S;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get night() {
      return night;
    },
    memo: () => M,
    at: (id: string) => {
      const q = R.spotOf(S, id);
      return client(H.X(q.x), H.Y(q.floor) - 40);
    },
    start,
    menu,
    shop,
    tick,
    nights: NIGHTS,
    rules: R,
  },
});
void boot();
