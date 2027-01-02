// One week at the court: the pages, the stage and the notebook. The rules are in week.ts, the words in story.ts.
// The week across the river is played on the same pages: abroad.ts and river.ts.
import { $, clamp, fonts, frames, keep, makeBits, saved, settle, show, starRow, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { SAYS, SERVANTS, drawAbroad, finishFar, proved } from "./abroad";
import { CUTS, HAIR, SKIN, bustOf } from "./people";
import type { Look } from "./people";
import { coatIcon } from "./places";
import { FAR_ENDS, FAR_LOOKS, farBeats, farLesson, farNotes } from "./river";
import { air, play, talk, wake } from "./sound";
import { WIDE, actors, scenery } from "./stage";
import type { Actor, Picture } from "./stage";
import { DAYS, ENDS, FIRST, LOOKS, NAMES, ROOMS, beats, lesson } from "./story";
import * as W from "./week";
import type { Beat, Choice, Colour, EndId, Line, Mood, Place, Room, State, Who } from "./week";

/* ---------- state ---------- */
type Mode = "menu" | "ad" | "look" | "talk" | "rooms" | "choice" | "end" | "book";
interface Save {
  /** The ends that were reached, with their stars. */
  done: Record<string, number>;
  seen: boolean;
  look: Look;
  /** The week that is on: what is true in it, and every move so far. */
  week: Week | null;
}
interface Week {
  seed: number;
  did: string[];
  /** 1: the week is spent across the river. */
  far?: number;
}

/* ---------- the two courts ---------- */
type Known = Exclude<Who, "" | "you">;
interface Court {
  beats: Beat[];
  /** The three who count, and where in the state their trust stands. */
  three: [Known, "q" | "g" | "d"][];
  begin: (seed: number) => State;
  finish: (s: State) => EndId;
  lesson: (b: Choice, s: State) => { how: "notebook" | "missed" | "told" | "guess"; t: string };
  look: (key: string) => { door: string; says: (s: State) => Line[]; note: (s: State) => string };
}
const HOME: Court = {
    beats,
    three: [
      ["queen", "q"],
      ["general", "g"],
      ["duke", "d"],
    ],
    begin: (seed) => W.begin(W.draw(seed)),
    finish: W.finish,
    lesson,
    look: (k) => ({
      door: LOOKS[k].door,
      says: (s) => LOOKS[k].says(s.f, s),
      note: (s) => LOOKS[k].note(s.f, s),
    }),
  },
  AWAY: Court = {
    beats: farBeats,
    three: [
      ["linus", "q"],
      ["hedwig", "g"],
      ["pike", "d"],
    ],
    begin: (seed) => ({ ...W.begin(W.draw(seed)), a: drawAbroad(seed), coat: "blue" }),
    finish: finishFar,
    lesson: farLesson,
    look: (k) => FAR_LOOKS[k],
  };
const ALL_ENDS = { ...ENDS, ...FAR_ENDS };
/** Where the week that is on is spent. */
let court = HOME;
const again = (c: Court, seed: number, did: string[], upTo = 9) => W.again(c.beats, seed, did, upTo, c.begin(seed));
let save: Save = { done: {}, seen: false, look: { skin: 1, hair: 1, cut: 2 }, week: null };
let S: State = W.begin(W.draw(1)),
  mode: Mode = "menu",
  before: Mode = "talk",
  time = 0,
  /** What is still to be said, and what happens then. */
  queue: Line[] = [],
  then: () => void = () => {},
  line: Line | null = null,
  since = 9,
  /** Seconds until the choices can be tapped, so that nobody chooses by accident. */
  wait = 0,
  tall = false,
  bow = 0,
  bowTo = 0,
  day = -1,
  adT = 0,
  adStep = -1;
const store = () => keep("court", JSON.stringify(save));
const bits = makeBits();
const pic: Picture = {
  place: "corridor",
  cast: [],
  says: "",
  talk: 0,
  show: "",
  since: 9,
  back: false,
  bow: 0,
  coat: "",
  sash: "red",
  look: save.look,
};
const beat = () => court.beats[S.at];

/* ---------- the stage ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let dpr = 1,
  K = 1,
  view = { x: 0, y: 0, w: 360, h: 300 };
const scene = document.createElement("canvas");
let painted = "";
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  painted = "";
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    sat = px("--sat"),
    sab = px("--sab"),
    w = innerWidth,
    h = innerHeight,
    p = $("panel").style;
  if (w > h * 1.15 && h < 620) {
    const pw = Math.min(420, w * 0.5);
    view = { x: 0, y: 0, w: w - pw, h };
    Object.assign(p, { left: `${w - pw}px`, width: `${pw}px`, top: `${sat + 54}px`, height: `${h - sat - 54}px` });
  } else {
    const ph = (tall ? clamp(h * 0.66, 400, 520) : clamp(h * 0.47, 322, 410)) + sab,
      pw = Math.min(w, 560);
    view = { x: 0, y: 0, w, h: h - ph + 18 };
    Object.assign(p, { left: `${(w - pw) / 2}px`, width: `${pw}px`, top: `${h - ph}px`, height: `${ph}px` });
  }
  const top = 58 + sat;
  K = Math.min(view.w / WIDE, (view.h - top) / 244);
  const c = $("chips").style;
  c.left = p.left;
  /* from right to left they begin at the other side, away from the button that goes on */
  c.width = css.direction === "rtl" ? p.width : "";
  c.bottom = `${sab + 12}px`;
};
const wallOf = () => {
  const key = `${pic.place}.${view.w}.${view.h}.${K}.${dpr}`;
  if (key === painted) return;
  painted = key;
  scene.width = Math.ceil(view.w * dpr);
  scene.height = Math.ceil(view.h * dpr);
  const q = scene.getContext("2d")!;
  q.setTransform(dpr * K, 0, 0, dpr * K, (view.w / 2 - (WIDE / 2) * K) * dpr, view.h * dpr);
  scenery(q, pic.place);
};
const FEEL = (n: number, who: Who): Mood =>
  who === "duke" || who === "pike"
    ? n < -1
      ? "rage"
      : n < 0
        ? "cross"
        : n < 2
          ? "sly"
          : "glad"
    : n < -1
      ? "rage"
      : n < 0
        ? "cross"
        : n < 2
          ? "calm"
          : n < 5
            ? "glad"
            : "laugh";
/** Whoever has met you is shown at the top, with the face they make when they think of you. */
const met = () =>
  court.three.filter((_, i) => (beat()?.day ?? 6) > i || (i === 0 && S.log.length > 0) || (i === 1 && S.g !== 0));
const draw = () => {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, innerWidth, innerHeight);
  wallOf();
  g.drawImage(scene, view.x, view.y, scene.width / dpr, scene.height / dpr);
  g.save();
  g.beginPath();
  g.rect(view.x, view.y, view.w, view.h);
  g.clip();
  g.translate(view.x + view.w / 2 - (WIDE / 2) * K, view.y + view.h);
  g.scale(K, K);
  actors(g, pic, time, still);
  bits.draw(g, dtNow);
  g.restore();
};
let dtNow = 0;
/* the three faces at the top are their own small pictures: drawn again only when they change */
const small = (c: HTMLCanvasElement, who: Who, mood: Mood, w = 44) => {
  c.width = c.height = w * 2.5;
  const q = c.getContext("2d")!;
  q.setTransform(2.5, 0, 0, 2.5, 0, 0);
  bustOf(q, who, w / 2, w * (who === "linus" ? 0.44 : 0.6), w / 108, {
    mood,
    t: 0.4,
    talk: 0,
    sash: S.f.sash,
    coat: S.coat,
    look: save.look,
  });
};
let facesNow = "";
const faces = () => {
  const on = mode === "talk" || mode === "rooms" || mode === "choice" ? met() : [],
    key = on.map(([w, k]) => w + FEEL(S[k], w)).join() + S.f.sash;
  if (key === facesNow) return;
  facesNow = key;
  $("faces").innerHTML = on.map(([w]) => `<canvas data-w="${w}"></canvas>`).join("");
  $("faces").hidden = !on.length;
  $("faces").setAttribute(
    "aria-label",
    `${t("Your notebook.")} ${on
      .map(([w, k]) => THINKS(S[k], w).replace(/<\/?b>/g, ""))
      .join(" ")
      .replace(/\.$/, "")}`,
  );
  on.forEach(([w, k], i) => small($("faces").children[i] as HTMLCanvasElement, w, FEEL(S[k], w)));
};
/** What the three who count think of you, as a whole sentence with their name in it. */
const THINKS = (n: number, who: Known) =>
  t(
    who === "duke" || who === "pike"
      ? n < 0
        ? "<b>{name}</b> doesn't trust you."
        : n < 2
          ? "<b>{name}</b> smiles, which means nothing."
          : "<b>{name}</b> thinks you are on his side."
      : n < -1
        ? "<b>{name}</b> has had nearly enough of you."
        : n < 0
          ? "<b>{name}</b> is not pleased with you."
          : n < 2
            ? "<b>{name}</b> has nothing against you."
            : n < 5
              ? "<b>{name}</b> likes you."
              : who === "queen"
                ? "<b>{name}</b> would share her last biscuit with you."
                : who === "linus"
                  ? "<b>{name}</b> would let you hold the crown."
                  : who === "hedwig"
                    ? "<b>{name}</b> would let you read chapter nine."
                    : "<b>{name}</b> would march through any puddle for you.",
    { name: NAMES[who] },
  );

/* ---------- talking ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "panel", "card", "ad"]) show(el, on.includes(el));
};
const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const plate = (l: Line) =>
  `${l.who && l.who !== "you" ? `<h2>${NAMES[l.who]}</h2>` : ""}<p class="${l.who ? "" : "tale"}">${esc(l.t)}</p>`;
const mouthOf = (l: Line | null) => (l && l.who ? Math.min(2.6, 0.35 + l.t.length * 0.028) : 0);
const speak = (l: Line) => {
  line = l;
  since = 0;
  if (l.who && later) {
    pic.place = later;
    pic.cast = [];
    later = "";
  }
  if (l.show !== undefined) pic.show = l.show;
  pic.says = l.who;
  if (l.who && l.who !== "you") {
    const a = pic.cast.find((a) => a.who === l.who);
    if (a) a.mood = l.mood ?? a.mood;
    else {
      if (pic.cast.length > 2) pic.cast.shift();
      pic.cast.push({ who: l.who, mood: l.mood ?? (l.who === "duke" || l.who === "pike" ? "sly" : "calm") });
    }
  }
};
const say = (lines: Line[], after: () => void, place = pic.place) => {
  queue = [...lines];
  then = after;
  mode = "talk";
  pic.place = place;
  next();
};
/** The next line, or what comes after the last one. */
const next = () => {
  const l = queue.shift();
  if (!l) {
    const f = then;
    then = () => {};
    f();
    return;
  }
  speak(l);
  const b = beat();
  /* the question stays on the page together with the answers */
  if (!queue.length && asking && b?.kind === "choice") return options(b);
  $("panel").className = "talk";
  $("panel").innerHTML =
    `${plate(l)}<button id="on" aria-label="${t("Go on")}"><svg viewBox="0 0 24 24"><path d="m6 9 6 7 6-7"/></svg></button>`;
  if (keys) $("on").focus({ preventScroll: true });
  play("page");
};
/** Where the scene moves to as soon as somebody there speaks. */
let later: Place | "" = "";
let asking = false,
  /** Whether the last input came from a keyboard: then the focus goes along. */
  keys = false;
const WAITING: Record<string, Who[]> = {
  bow: ["queen"],
  look: ["queen"],
  council: ["queen", "general"],
  thanks: ["queen", "general"],
  seal: ["queen"],
  notes: ["queen", "duke"],
  toast: ["queen", "general"],
};
const WAITING_FAR: Record<string, Who[]> = {
  greet: ["linus"],
  gift: ["linus", "hedwig"],
  game: ["linus"],
  purse: ["linus", "pike", "hedwig"],
  ear: ["linus", "hedwig"],
  bridge: ["linus", "hedwig"],
  why: ["linus"],
  plan: ["linus", "hedwig"],
  wish: ["linus", "hedwig"],
};
const clean = () => {
  pic.cast = [];
  pic.show = "";
  pic.says = "";
  pic.back = false;
  bow = bowTo = 0;
};

/* ---------- the week goes on ---------- */
const did = (m: string) => {
  const n = W.move(court.beats, S, m)!;
  save.week!.did.push(m);
  S = n;
  store();
};
const step = () => {
  if (S.end || S.at >= court.beats.length) return theEnd();
  const b = beat();
  asking = false;
  hud();
  if (b.day !== day) {
    day = b.day;
    banner();
  }
  if (b.kind === "rooms") return corridor();
  clean();
  if (b.kind === "scene") {
    pic.back = b.place === "throne" && b.day === 0;
    return say(
      b.lines(S),
      () => {
        did("+");
        step();
      },
      b.place,
    );
  }
  asking = true;
  pic.back = (b.place === "throne" && b.day === 0) || b.id === "greet";
  /* whoever is waiting for an answer is there from the start */
  pic.cast = ((S.a ? WAITING_FAR : WAITING)[b.id] ?? []).map((who) => ({
    who,
    mood: who === "duke" || who === "pike" ? "sly" : FEEL(S[court.three.find(([w]) => w === who)?.[1] ?? "q"], who),
  }));
  if (b.id === "coat" || b.id === "coat2") {
    pic.cast = [{ who: "you", mood: b.day ? "calm" : "shock" }];
    pic.coat = b.day ? S.coat : "";
  }
  say(b.ask(S), () => {}, b.place);
};
const hud = () => {
  $("day").textContent = DAYS[beat()?.day ?? 6];
  const n = S.seen.length + (heard() ? 1 : 0);
  $("count").textContent = figures(n);
  $("book").setAttribute("aria-label", t("Your notebook, {n} notes", { n }));
};
const banner = () => {
  const b = $("banner");
  b.textContent = DAYS[day];
  b.hidden = false;
  b.classList.remove("go");
  void b.offsetWidth;
  b.classList.add("go");
  play("day");
  between.played(DAYS[day]);
};
/** The morning: where do you look? */
const corridor = () => {
  const b = beat();
  if (b.kind !== "rooms") return;
  clean();
  mode = "rooms";
  pic.place = "corridor";
  pic.cast = [{ who: "you", mood: "calm" }];
  $("chips").innerHTML = "";
  const n = W.left(court.beats, S);
  $("panel").className = "rooms";
  $("panel").innerHTML =
    `<p>${n === b.visits ? esc(b.lines[0].t) : t("There's time for one more room.")}</p><div class="grid">${b.rooms
      .map((r) => {
        const was = W.been(S, `${b.day}.${r}`);
        return `<button data-room="${r}"${was ? " disabled" : ""}><b>${ROOMS[r]}</b><span>${was ? t("You were here.") : esc(court.look(`${b.day}.${r}`).door)}</span></button>`;
      })
      .join("")}</div>`;
  $("panel").scrollTop = 0;
  wait = 0.35;
  play("page");
};
const enter = (r: Room) => {
  const b = beat(),
    look = court.look(`${b.day}.${r}`),
    was = S;
  play("door");
  did(r);
  clean();
  asking = false;
  say(
    look.says(was),
    () => {
      const n = $("book");
      n.classList.remove("up");
      void n.offsetWidth;
      n.classList.add("up");
      play("note");
      step();
    },
    r,
  );
};
const options = (b: Choice) => {
  $("chips").innerHTML = "";
  mode = "choice";
  asking = false;
  const all = b.options(S),
    coats = all.every((o) => o.coat),
    one = (id: string) => SERVANTS.find((w) => w === id),
    /* one of the four: their faces, two and two, so that all of it fits on a small phone */
    four = all.some((o) => one(o.id));
  $("panel").className = coats ? "coats" : four ? "choice four" : "choice";
  $("panel").innerHTML = `${plate(line!)}<div class="${coats ? "grid" : "list"}">${all
    .map(
      (o) =>
        `<button data-pick="${o.id}">${coats ? `<canvas data-coat="${o.coat}"></canvas>` : one(o.id) ? `<canvas data-face="${o.id}"></canvas>` : ""}<span>${esc(one(o.id) ? FIRST[one(o.id)!] : o.text)}</span></button>`,
    )
    .join("")}</div>`;
  for (const c of $("panel").querySelectorAll<HTMLCanvasElement>("[data-face]"))
    small(c, c.dataset.face as Who, "calm");
  for (const c of $("panel").querySelectorAll<HTMLCanvasElement>("[data-coat]")) {
    c.width = c.height = 140;
    const q = c.getContext("2d")!;
    q.setTransform(0.86, 0, 0, 0.86, 70, 68);
    coatIcon(q, c.dataset.coat as Colour);
  }
  $("panel").scrollTop = 0;
  (document.activeElement as HTMLElement | null)?.blur();
  wait = 0.35;
  play("page");
};
const pick = (id: string) => {
  const b = beat();
  if (b?.kind !== "choice") return;
  const o = b.options(S).find((o) => o.id === id);
  if (!o) return;
  const was = S;
  did(id);
  if (o.coat) {
    clean();
    pic.coat = o.coat;
    pic.back = !b.day;
  } else if (b.then) clean();
  pic.show = "";
  if (b.id === "bow") bowTo = id === "floor" ? 1 : id === "bow" ? 0.45 : 0.12;
  if (b.id === "greet") bowTo = id === "king" ? 1 : id === "mid" ? 0.45 : 0.05;
  /* the faces change at once, before anybody says a word */
  for (const a of pic.cast) {
    const k = court.three.find(([w]) => w === a.who)?.[1],
      n = k ? S[k] - was[k] : 0;
    if (n) a.mood = n > 0 ? "glad" : "cross";
  }
  if (b.then && !o.says[0].who) pic.cast = [{ who: "you", mood: "shock" }];
  react(was);
  later = b.then ?? "";
  say(
    o.says,
    () => {
      bowTo = 0;
      step();
    },
    b.then && !o.says[0].who ? "corridor" : (b.then ?? b.place),
  );
};
const CALLED: Partial<Record<Who, string>> = {
  queen: t("The Queen"),
  general: t("The General"),
  duke: t("The Duke"),
  linus: t("The King"),
  hedwig: t("Aunt Hedwig"),
  pike: t("The Baron"),
};
/** What changed, said in words: nobody should have to guess it from a face. */
const react = (was: State) => {
  let sum = 0;
  for (const [w, k] of court.three) {
    const n = S[k] - was[k];
    if (!n) continue;
    if (k !== "d") sum += n;
    chip(
      `<canvas data-w="${w}" data-n="${n}"></canvas>${t(
        n > 1
          ? "{name} trusts you much more"
          : n > 0
            ? "{name} trusts you more"
            : n < -1
              ? "{name} trusts you much less"
              : "{name} trusts you less",
        { name: CALLED[w]! },
      )}`,
      n > 0 ? "up" : "down",
    );
  }
  play(sum > 1 ? "upup" : sum > 0 ? "up" : sum < -1 ? "downdown" : sum < 0 ? "down" : "tap");
  if (sum > 1) bits.burst(180, -190, 16, ["#ffc928", "#fff", "#f59ac0"], 170, 220, 4, 1, 1);
};
const chip = (html: string, c = "") => {
  const d = document.createElement("p");
  d.className = c;
  d.innerHTML = html;
  $("chips").append(d);
  const f = d.querySelector<HTMLCanvasElement>("canvas");
  if (f) small(f, f.dataset.w as Who, +f.dataset.n! > 0 ? "glad" : "cross", 32);
  setTimeout(() => d.remove(), 3200);
};

/* ---------- the notebook ---------- */
const heard = () => !S.a && S.at > beats.findIndex((b) => b.id === "secret");
const notes = () => {
  const by: Record<number, string[]> = {};
  for (const r of S.seen) (by[+r[0]] ??= []).push(court.look(r).note(S));
  if (heard()) (by[0] ??= []).push(t("The Queen calls the General a kettle. “That stays between us two”, she said."));
  if (W.has(S, "lie"))
    (by[1] ??= []).push(t("You told the General that the Queen couldn't do without him. She never said that."));
  if (W.has(S, "knows"))
    (by[2] ??= []).push(t("In the letter: “Sunday, at the toast. Twelve men. Wait until the light goes out.”"));
  if (W.has(S, "pretend"))
    (by[5] ??= []).push(t("The Duke believes that you will put out the big candle at the toast."));
  return Object.entries(by).sort((a, b) => +b[0] - +a[0]);
};
/** Across the river it matters who said it: the notes stand below whoever said them, and what has come out is ticked off. */
const TICK = `<svg class="yes" viewBox="0 0 24 24" role="img" aria-label="${t("It was true")}"><path d="m4 13 5 5L20 6"/></svg>`,
  CROSS = `<svg class="no" viewBox="0 0 24 24" role="img" aria-label="${t("It was not true")}"><path d="m5 5 14 14M19 5 5 19"/></svg>`;
const sayings = () => {
  const row = (k: string) => {
      const p = proved(S, k);
      return `<li>${p === null ? "" : p ? TICK : CROSS}${t("<b>{day}.</b> {note}", { day: DAYS[+k[0]], note: esc(court.look(k).note(S)) })}</li>`;
    },
    of = (w: Who) => S.seen.filter((k) => SAYS[k][0] === w);
  return (
    `<ul class="notes">${farNotes(S)
      .map(([, note]) => `<li>${esc(note)}</li>`)
      .join("")}</ul>` +
    SERVANTS.filter((w) => of(w).length)
      .map(
        (w) =>
          `<h3 class="said"><canvas data-s="${w}"></canvas>${NAMES[w]}</h3><ul class="notes">${of(w).map(row).join("")}</ul>`,
      ) // prettier-ignore
      .join("") +
    (of("").length ? `<h3>${t("With your own eyes")}</h3><ul class="notes">${of("").map(row).join("")}</ul>` : "")
  );
};
const book = () => {
  if (!["talk", "rooms", "choice"].includes(mode)) return;
  before = mode;
  mode = "book";
  const c = $("card"),
    all = notes();
  c.innerHTML = `<h2>${t("Your notebook")}</h2>${
    met().length
      ? `<ul class="who">${met()
          .map(([w, k]) => `<li><canvas data-w="${w}"></canvas><span>${THINKS(S[k], w)}</span></li>`)
          .join("")}</ul>`
      : ""
  }${
    S.a
      ? sayings()
      : all.length
        ? all
            .map(
              ([d, l]) =>
                `<h3>${DAYS[+d]}</h3><ul class="notes">${l.map((note) => `<li>${esc(note)}</li>`).join("")}</ul>`,
            )
            .join("")
        : `<p>${t("Still empty. Look around in the morning: whatever you see or hear is written down here.")}</p>`
  }<button class="go" id="shut">${t("Go on")}</button><div class="two"><button id="lv">${t("The start page")}</button><button data-all>${t("All games")}</button></div>`;
  met().forEach(([w, k], i) => small(c.querySelectorAll("canvas")[i], w, FEEL(S[k], w)));
  for (const q of c.querySelectorAll<HTMLCanvasElement>("[data-s]")) small(q, q.dataset.s as Who, "calm", 36);
  $("shut").onclick = shut;
  $("lv").onclick = menu;
  show("card", true);
  c.scrollTop = 0;
  $("shut").focus({ preventScroll: true });
  play("page");
};
const shut = () => {
  wake();
  show("card", false);
  mode = before;
};

/* ---------- how it ends ---------- */
const scenePic = (id: EndId): Partial<Picture> => ({
  place: ALL_ENDS[id].place,
  cast: ALL_ENDS[id].cast.map(([who, mood]) => ({ who, mood }) as Actor),
  dog: id === "reader" || id === "seat",
  seat: id === "seat",
  show: "",
  says: "",
  back: false,
});
/** The last week that went wrong, and the day on which it did. */
let retry: { day: number; go: () => void } | null = null;
const theEnd = () => {
  const id = court.finish(S),
    e = ALL_ENDS[id],
    w = W.worst(S),
    first = !save.done[id];
  save.done[id] = e.stars;
  between.feel?.(e.stars > 1 ? "win" : "loss");
  const seed = save.week!.seed,
    moves = save.week!.did,
    here = court,
    /* whoever has never been across the river reads here that it is open, not only on the start page */
    river = !FAR_IDS.some((i) => save.done[i]);
  save.week = null;
  store();
  mode = "end";
  clean();
  Object.assign(pic, scenePic(id));
  since = 9;
  line = null;
  $("chips").innerHTML = "";
  let why = "",
    to = -1;
  if (w) {
    const b = here.beats.find((b) => b.id === w.id) as Choice,
      /* the answers as they were on that day */
      at = again(here, seed, moves, b.day)!,
      then = whenAsked(b, moves, seed),
      o = b.options(then).find((o) => o.id === w.pick)?.text ?? w.pick,
      { how, t: known } = here.lesson(b, then);
    to = at.s.at < here.beats.length ? b.day : -1;
    why = `<div class="why"><h3>${t(e.stars === 3 ? "What could have gone better" : "What cost you the most")}</h3><p>${t("<b>{day}, you chose:</b> {answer}", { day: DAYS[b.day], answer: esc(o) })}</p><p><b>${{ told: t("You could have known:"), notebook: t("You had it in your notebook:"), missed: t("The clue you walked past:"), guess: t("Nobody could be sure of it. This is how it was:") }[how]}</b> ${esc(known)}</p></div>`;
  }
  const back = to >= 0 && e.stars < 3,
    /* after a lost week the way back comes first */
    cross = river ? `<div class="two"><button id="cross">${t("New: a week across the river")}</button></div>` : "";
  tall = true;
  size();
  $("panel").className = "end";
  $("panel").innerHTML =
    `<div class="st">${starRow(e.stars)}</div><h2>${e.name}</h2><p>${esc(e.t)}</p>${why}<button class="go" id="new">${t("A new week")}</button>${back ? "" : cross}<div class="two">${back ? `<button id="re">${t("Back to {day}", { day: DAYS[to] })}</button>` : ""}<button id="lv">${t(first ? "All ends (1 new)" : "All ends")}</button></div>${back ? cross : ""}`;
  $("panel").scrollTop = 0;
  $("new").onclick = () => fresh(here);
  if (river) $("cross").onclick = () => fresh(AWAY);
  $("lv").onclick = menu;
  /* the way back stays open as long as this page does, also after a look at all the ends */
  retry = back ? { day: to, go: () => start(seed, moves, to, here) } : null;
  if (retry) $("re").onclick = retry.go;
  $("day").textContent = t("The end");
  $("book").hidden = true;
  play(e.stars > 1 ? "good" : "bad");
  if (e.stars === 3)
    for (let i = 0; i < 4; i++)
      bits.burst(50 + i * 90, -230, 14, ["#ffc928", "#e2483d", "#fff", "#7fc4f0"], 190, 240, 4, 1.6, 2);
  /* whoever still taps through the talk would begin a new week, and the way back would be gone */
  settle($("panel"));
};
/** The week as it was when this was asked. */
const whenAsked = (b: Choice, moves: string[], seed: number): W.State => {
  for (let n = moves.length; n >= 0; n--) {
    const r = again(court, seed, moves.slice(0, n));
    if (r && court.beats[r.s.at]?.id === b.id && !r.s.end) return r.s;
  }
  return S;
};

/* ---------- pages ---------- */
const begin = () => {
  tall = false;
  only("hud", "panel");
  $("book").hidden = false;
  $("chips").innerHTML = "";
  $("banner").hidden = true;
  day = -1;
  bits.clear();
  pic.look = save.look;
  pic.sash = S.f.sash;
  pic.coat = S.coat;
  pic.dog = pic.seat = false;
  facesNow = "?";
  size();
  step();
};
const start = (seed: number, moves: string[], upTo = 9, where = HOME) => {
  wake();
  court = where;
  const r = again(court, seed, moves, upTo) ?? { s: court.begin(seed), did: [] };
  S = r.s;
  retry = null;
  save.week = court === AWAY ? { seed, did: r.did, far: 1 } : { seed, did: r.did };
  store();
  begin();
};
const fresh = (where = HOME, seed = 1 + Math.floor(Math.random() * 1e9)) => start(seed, [], 9, where);
const courtOf = (w: Week) => (w.far ? AWAY : HOME);
const goOn = () => (save.week ? start(save.week.seed, save.week.did, 9, courtOf(save.week)) : fresh());
/** The mirror: who are you? */
const mirror = (after: () => void) => {
  mode = "look";
  tall = false;
  clean();
  pic.place = "laundry";
  pic.coat = "";
  pic.dog = false;
  pic.look = save.look;
  only("panel");
  size();
  since = 9;
  const paint = () => {
    pic.cast = [{ who: "you", mood: "glad" }];
    $("panel").className = "mirror";
    $("panel").innerHTML = `<h1>${t("Who are you?")}</h1>${(
      [
        ["skin", t("Skin"), SKIN.length],
        ["cut", t("Hair"), CUTS],
        ["hair", t(save.look.cut === 5 ? "Scarf colour" : "Hair colour"), HAIR.length],
      ] as const
    )
      .map(
        ([k, what]) =>
          `<div class="row"><button data-turn="${k}.-1" aria-label="${t("{what}, the one before", { what })}"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8"/></svg></button><b>${what}</b><button data-turn="${k}.1" aria-label="${t("{what}, the next one", { what })}"><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg></button></div>`,
      )
      .join("")}<button class="go" id="me">${t("That's me")}</button>`;
    $("me").onclick = () => {
      store();
      wake();
      after();
    };
  };
  $("panel").onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-turn]");
    if (!b || mode !== "look") return;
    wake();
    const [k, n] = b.dataset.turn!.split(".") as ["skin" | "cut" | "hair", string],
      max = { skin: SKIN.length, cut: CUTS, hair: HAIR.length }[k];
    save.look = { ...save.look, [k]: (save.look[k] + +n + max) % max };
    pic.look = save.look;
    play("tap");
    paint();
    document.querySelector<HTMLElement>(`[data-turn="${b.dataset.turn}"]`)?.focus({ preventScroll: true });
  };
  paint();
};
const NEAR_IDS = Object.keys(ENDS) as EndId[],
  FAR_IDS = Object.keys(FAR_ENDS) as EndId[];
const menu = () => {
  mode = "menu";
  only("menu");
  $("banner").hidden = true;
  $("chips").innerHTML = "";
  const got = (ids: EndId[]) => ids.filter((i) => save.done[i]).length,
    near = got(NEAR_IDS),
    far = got(FAR_IDS),
    /* the river is for whoever has been through a week here */
    open = near > 0 || far > 0,
    on = save.week && again(courtOf(save.week), save.week.seed, save.week.did),
    here = save.week && courtOf(save.week);
  if (save.week && !on) save.week = null;
  $("total").innerHTML = t("<b>{n}</b> of {all} ends", {
    n: near + far,
    all: NEAR_IDS.length + FAR_IDS.length,
  });
  /* first what is on, then what is new, then once more */
  const news = open && !far,
    main: [string, () => void] = on
      ? [t("Go on, {day}", { day: DAYS[here!.beats[Math.min(on.s.at, here!.beats.length - 1)].day] }), goOn]
      : news
        ? [t("New: a week across the river"), () => fresh(AWAY)]
        : near
          ? [t("A new week at the court"), () => fresh()]
          : [t("Begin the week"), () => mirror(() => fresh())];
  $("go").textContent = main[0];
  $("go").onclick = main[1];
  const plain = (id: string, text: string, f: () => void) => {
    show(id, !!text);
    $(id).textContent = text;
    $(id).onclick = () => {
      wake();
      f();
    };
  };
  const back = !on && retry;
  plain("re2", back ? t("Back to {day}", { day: DAYS[back.day] }) : "", () => back && back.go());
  plain(
    "other",
    on
      ? here === AWAY
        ? t("Leave this week, begin one at the court")
        : t("Leave this week, begin a new one")
      : news
        ? t("A new week at the court")
        : "",
    () => fresh(),
  );
  plain(
    "far",
    open && (on || far)
      ? !on
        ? t("A new week across the river")
        : here === AWAY
          ? t("Leave this week, begin a new one")
          : t(far ? "Leave this week, cross the river" : "New: leave this week, cross the river")
      : "",
    () => fresh(AWAY),
  );
  $("farText").textContent = t(
    open
      ? "A king who is nine, his aunt, and four servants who know everything. One of the four always lies."
      : "This opens when you have lived through one week at the court.",
  );
  for (const [el, ids] of [
    ["ends", NEAR_IDS],
    ["ends2", FAR_IDS],
  ] as const) {
    $(el).innerHTML = ids
      .map((i) => {
        const e = ALL_ENDS[i],
          done = !!save.done[i];
        return `<li class="${done ? "" : "no"}"><canvas data-e="${i}"></canvas><b>${done ? e.name : "?"}</b><span class="st" role="img" aria-label="${t(e.stars > 1 ? "{n} stars" : "{n} star", { n: e.stars })}">${starRow(e.stars)}</span></li>`;
      })
      .join("");
    for (const c of $(el).querySelectorAll<HTMLCanvasElement>("canvas"))
      picture(c, c.dataset.e as EndId, !!save.done[c.dataset.e!]);
  }
};
const picture = (c: HTMLCanvasElement, id: EndId, got: boolean) => {
  c.width = 260;
  c.height = 190;
  const q = c.getContext("2d")!,
    k = 260 / WIDE;
  if (!got) return;
  q.setTransform(k, 0, 0, k, 0, 190);
  scenery(q, ALL_ENDS[id].place);
  actors(q, { ...pic, ...scenePic(id), coat: "blue", look: save.look } as Picture, 0.4, true);
};

/* ---------- the fake ad: three questions, three times the wrong answer ---------- */
const AD: { asks: string; o: [string, string]; bad: string; cap: string }[] = [
  {
    asks: t("What do you wear?"),
    o: [t("A fine coat"), t("A potato sack")],
    bad: t("A SACK?!"),
    cap: t("99% get THROWN OUT!"),
  },
  {
    asks: t("How do you greet her?"),
    o: [t("Bow"), t("Pat her on the head")],
    bad: t("MY HAIR!!"),
    cap: t("Can YOU do better??"),
  },
  {
    asks: t("Quick! Say something nice!"),
    o: [t("“You look wonderful.”"), t("“Is that your own nose?”")],
    bad: t("OUT!!!"),
    cap: t("NOOO not that one!!"),
  },
];
const startAd = () => {
  wake();
  mode = "ad";
  tall = false;
  only("ad", "panel");
  $("chips").innerHTML = "";
  $("banner").hidden = true;
  clean();
  pic.look = save.look;
  pic.coat = "";
  pic.dog = false;
  size();
  adT = 0;
  adStep = -1;
  adNext();
};
const adNext = () => {
  adStep++;
  adT = 0;
  const a = AD[adStep];
  clean();
  since = 0;
  if (!a) {
    pic.place = "kitchen";
    pic.cast = [{ who: "you", mood: "sad" }];
    $("cap").textContent = t("BACK TO THE ONIONS!!");
    $("panel").className = "talk";
    $("panel").innerHTML = `<p class="tale">${t("One pot. Four hundred onions.")}</p>`;
    $("finger").style.display = "none";
    pic.show = "onions";
    play("bad");
    return;
  }
  pic.place = "throne";
  pic.cast = [{ who: "queen", mood: adStep ? "cross" : "calm" }];
  pic.back = true;
  $("cap").textContent = a.cap;
  $("panel").className = "choice";
  $("panel").innerHTML =
    `<p class="tale">${a.asks}</p><div class="list">${a.o.map((o, i) => `<button tabindex="-1" data-ad="${i}"><span>${o}</span></button>`).join("")}</div>`;
  $("finger").style.display = "";
};
const adTick = (dt: number) => {
  adT += dt;
  const a = AD[adStep];
  if (!a) {
    if (adT > 2.6) yourTurn();
    return;
  }
  const b = [...$("panel").querySelectorAll<HTMLElement>("[data-ad]")],
    box = b.map((q) => q.getBoundingClientRect());
  if (box.length < 2) return;
  /* it hovers over the right one first */
  const at = (i: number) => [box[i].left + box[i].width * 0.72, box[i].top + box[i].height * 0.55],
    k = clamp((adT - 1.5) / 0.35, 0, 1),
    [x, y] = [0, 1].map((n) => at(0)[n] + (at(1)[n] - at(0)[n]) * k),
    f = $("finger").style;
  f.transform = `translate(${x + (k < 1 ? Math.sin(time * 4) * 6 : 0)}px, ${y + (adT > 2 && adT < 2.25 ? 0 : 10)}px)`;
  if (adT > 2.1 && !b[1].classList.contains("on")) {
    b[1].classList.add("on");
    play(adStep > 1 ? "downdown" : "down");
    speak({ who: "queen", t: a.bad, mood: "rage" });
    $("cap").textContent = a.bad;
  }
  if (adT > 3.9) adNext();
};
const yourTurn = () => {
  if (mode !== "ad") return;
  save.seen = true;
  store();
  mode = "end";
  only("card");
  clean();
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. One week at the court, and nothing in it is a guess: somebody always knows what the Queen can't stand. Look around first, then choose.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("The start page")}</button></div>`;
  $("st").onclick = () => (save.week ? goOn() : mirror(() => fresh()));
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const tapOn = () => {
  if (mode === "talk" && since > 0.12) next();
};
cv.addEventListener("click", () => {
  wake();
  tapOn();
});
$("panel").addEventListener("click", (e) => {
  wake();
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (mode === "talk") return tapOn();
  if (!b || b.disabled || wait > 0) return;
  if (mode === "rooms" && b.dataset.room) enter(b.dataset.room as Room);
  else if (mode === "choice" && b.dataset.pick) pick(b.dataset.pick);
});
addEventListener("pointerdown", () => (keys = false), true);
addEventListener("keydown", (e) => {
  keys = true;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "book") shut();
    else if (["talk", "rooms", "choice"].includes(mode)) book();
    else if (mode === "end") menu();
    return;
  }
  const on = (e.target as HTMLElement).closest?.("button");
  if ((e.key === " " || e.key === "Enter") && mode === "talk" && !on) {
    e.preventDefault();
    tapOn();
  } else if (/^[1-4]$/.test(e.key) && (mode === "rooms" || mode === "choice"))
    $("panel").querySelectorAll<HTMLElement>("[data-room],[data-pick]")[+e.key - 1]?.click();
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", menu);
button("book", book);
button("faces", book);
button("skip", yourTurn);
button("watch", startAd);
button("me2", () => mirror(menu));
addEventListener("resize", size);

/* ---------- loop ---------- */
let syllable = 0;
const tick = (dt: number) => {
  dtNow = dt;
  time += dt;
  since += dt;
  wait = Math.max(0, wait - dt);
  if (mode === "ad") adTick(dt);
  const long = mouthOf(line),
    on = since < long && mode !== "book" && mode !== "end" && !!pic.says;
  pic.talk = on ? Math.abs(Math.sin(since * 13)) : 0;
  if (on && since > syllable) {
    syllable = since + 0.11 + Math.random() * 0.07;
    talk(pic.says, line!.mood ?? "calm");
  } else if (since < 0.05) syllable = 0;
  pic.since = since;
  bow += (bowTo - bow) * Math.min(1, dt * 7);
  pic.bow = bow;
  air.on = mode !== "book" && !document.hidden;
  air.low = mode !== "menu" && mode !== "ad" && S.q < 0;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode === "menu") return;
  faces();
  draw();
};
const boot = async () => {
  save = saved("court", save);
  save.look = {
    skin: clampTo(save.look?.skin, SKIN.length, 1),
    hair: clampTo(save.look?.hair, HAIR.length, 1),
    cut: clampTo(save.look?.cut, CUTS, 2),
  };
  await fonts();
  size();
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
const clampTo = (n: unknown, max: number, other: number) =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) < max ? (n as number) : other;
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "book") shut();
    else menu();
    return true;
  },
  court: {
    get state() {
      return S;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get beat() {
      return beat();
    },
    get pic() {
      return pic;
    },
    start,
    fresh,
    river: (seed: number, moves: string[] = [], upTo = 9) => start(seed, moves, upTo, AWAY),
    menu,
    mirror,
    tick,
    get beats() {
      return court.beats;
    },
    week: W,
    says: SAYS,
    look: (key: string) => court.look(key),
  },
});
boot();
