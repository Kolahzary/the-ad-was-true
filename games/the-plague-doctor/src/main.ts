// The plague doctor: the night with the patients, the morning, the day on the map, and the menus. The rules are in rules.ts.
import { $, clamp, fonts, frames, keep, makeBits, saved, settle, show, starRow } from "../../../shared/kit";
import { again, twice } from "../../../shared/again";
import { unfinished } from "../../../shared/unfinished";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import * as I from "./icons";
import * as P from "./people";
import { lastGood } from "./players";
import * as R from "./rules";
import type { Patient, State, Town } from "./rules";
import * as V from "./scenes";
import { air, play, wake } from "./sound";
import { BOOK, PEOPLE, TOWNS, strange } from "./towns";

/* ---------- state ---------- */
type Mode = "menu" | "ad" | "night" | "dawn" | "day" | "end" | "pause";
/** A town that isn't finished: which one, and everything the doctor did. */
interface Game {
  town: string;
  n: number;
  did: string[];
}
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** Strange towns helped, and the number of the next one. */
  strange: { won: number; n: number };
  /** The town the doctor is in. Those in the middle of other towns stand beside it: shared/unfinished.ts. */
  game: Game | null;
}
/** A town that the app 1.20 doesn't know: it had seventeen. This number stays, also when more towns come. */
const isNew = (id: string) => TOWNS.findIndex((t) => t.id === id) >= 17;
const games = unfinished<Game>(
  "game",
  (q) => [q.town, q],
  (_, q) => q as Game,
  (id) => id === "strange" || TOWNS.some((t) => t.id === id),
  (id) => isNew(id),
);
let save: Save = { done: {}, seen: false, strange: { won: 0, n: 1 }, game: null },
  town: Town = TOWNS[0],
  no = 0,
  S: State = R.begin(town, PEOPLE.length, BOOK),
  did: string[] = [],
  mode: Mode = "menu",
  was: Mode = "night",
  time = 0,
  who = -1,
  cup: number[] = [],
  /** A cup on its way: 0 to 1 it comes, then what it did. */
  serving: { t: number; good: boolean; tint: string; who: number; p: Patient } | null = null,
  flash = -1,
  flashT = 0,
  picked = -1,
  sure = false,
  /** Tapped while somebody was still drinking: the next one. */
  then = -1,
  /** Why the cart had to come: one word for everybody who was taken away. */
  whys: R.Why[] = [],
  sceneT = 0;
const bits = makeBits();
const store = () => {
  if (S.now === "end" || !did.length) games.drop(save, town.id);
  else games.hold(save, { town: town.id, n: no, did });
  keep("doctor", JSON.stringify(save));
};
const patient = () => S.patients.find((p) => p.who === who);
/** Everything the doctor does is a short word, so that a town can be saved and gone back to. */
const does = (a: string, on = S) => {
  const [w, x, y] = a.split(" "),
    p = on.patients.find((q) => q.who === +x);
  if (w === "look" && p) return R.look(on, p, +y);
  if (w === "give" && p) return R.give(on, p, [...(y ?? "")].map(Number), BOOK);
  if (w === "dawn" && on.now === "night") {
    if (on === S) whys.push(...on.patients.filter((q) => q.bad > 0 && !q.well).map((q) => R.whyLost(on, q)));
    return (R.dawn(town, on, PEOPLE), true);
  }
  if (w === "close") return R.close(on, +x);
  if (w === "pick") return R.pick(on, +x);
  if (w === "evening" && on.now === "day") return (R.evening(town, on, BOOK), true);
  return false;
};
const act = (a: string) => {
  if (!does(a)) return false;
  did.push(a);
  store();
  return true;
};
const replay = (list: string[]) => {
  S = R.begin(town, PEOPLE.length, BOOK);
  did = [];
  whys = [];
  for (const a of list) if (does(a)) did.push(a);
};

/** What it was like after the first n things. */
const stateAt = (n: number) => {
  const s = R.begin(town, PEOPLE.length, BOOK);
  for (const a of did.slice(0, n)) does(a, s);
  return s;
};

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  floor = document.createElement("canvas");
let dpr = 1,
  W = 360,
  H = 640,
  flat = false,
  /** The patient: middle, lap, size. */
  px = 180,
  py = 400,
  pk = 1,
  at: V.Place[] = [],
  mk = 1;
/** Left head, tongue, hands; right eyes, chest, belly. And where the line to the body ends. */
const SPOTS: [number, number, number][] = [
  [-1, 0, 0],
  [1, 0, 0],
  [-1, 1, 0],
  [1, 1, 0],
  [-1, 2, 0],
  [1, 2, 0],
];
const BODY: [number, number][] = [
  [-20, -200],
  [15, -178],
  [-3, -150],
  [16, -86],
  [-30, 4],
  [10, -30],
];
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  flat = H < 520 && W > H;
  document.body.classList.toggle("flat", flat);
  if (mode === "night" || (mode === "pause" && was === "night")) placeNight();
  if (mode === "day" || (mode === "pause" && was === "day")) placeDay();
};
const placeNight = () => {
  /* many pages on a small screen: everything a little lower, so that no word is covered */
  const small = document.body.classList,
    room = () => $("desk").getBoundingClientRect().top - $("top").getBoundingClientRect().bottom,
    more = () => (flat ? $("desk").scrollHeight - $("desk").clientHeight : 0);
  small.remove("tight", "tighter", "tightest");
  if (flat ? more() > 0 : room() < 172) small.add("tight");
  if (flat ? more() > 0 : room() < 160) small.add("tighter");
  /* then the hint takes the place of what the patient says: the sign stays marked */
  if (!flat && room() < 120 && $("say").textContent) small.add("tightest");
  const top = $("top").getBoundingClientRect().bottom,
    desk = $("desk").getBoundingClientRect(),
    right = flat ? desk.left : W,
    bottom = flat ? H : desk.top,
    high = bottom - top;
  px = right / 2;
  pk = clamp((high - 4) / 246, 0.5, 1.5);
  py = bottom + 14 * pk;
  const dx = Math.min(right / 2 - 40, 108 * pk + 46),
    step = Math.min((high - 4) / 3, 96);
  SPOTS.forEach(([side, row], i) => {
    const b = $("parts").children[i] as HTMLElement;
    b.style.left = `${px + side * dx}px`;
    b.style.top = `${bottom - high / 2 + (row - 1) * step}px`;
  });
};
const placeDay = () => {
  const top = $("hud").getBoundingClientRect().bottom + 8,
    plan = $("plan").getBoundingClientRect(),
    right = flat ? plan.left : W,
    bottom = flat ? H : plan.top;
  mk = clamp(Math.min(right / 330, (bottom - top) / 330), 0.62, 1.5);
  const mx = 40 * mk,
    y0 = top + 60 * mk,
    y1 = bottom - 40 * mk;
  at = town.houses.map((h) => ({ x: mx + (h.x / 100) * (right - 2 * mx), y: y0 + ((h.y - 12) / 70) * (y1 - y0) }));
  floor.width = cv.width;
  floor.height = cv.height;
  const q = floor.getContext("2d")!;
  q.setTransform(dpr, 0, 0, dpr, 0, 0);
  V.townFloor(q, W, H, town, at, mk);
  at.forEach((p, i) => {
    const b = $("houses").children[i] as HTMLElement;
    if (!b) return;
    b.style.left = `${p.x}px`;
    b.style.top = `${p.y - 12 * mk}px`;
    b.style.width = `${68 * mk}px`;
    b.style.height = `${88 * mk}px`;
  });
};

/* ---------- the night ---------- */
const img = (id: string, draw: (g: any) => void, alt = "") => `<img src="${I.url(id, draw)}" alt="${alt}">`;
const signImg = (part: number, n: number) => img(`s${part}${n}`, (q) => I.sign(q, part, n));
const herbImg = (n: number) => img(`h${n}`, (q) => I.herb(q, n));
const faceImg = (w: number, mood: P.Mood) => img(`f${w}${mood}`, (q) => P.face(q, w, 24, 27, 19, mood, 0.4));
const lang = () => document.documentElement.lang,
  big = (s: string) => s.charAt(0).toLocaleUpperCase(lang()) + s.slice(1),
  lower = (n: number) => t(PEOPLE[n].name),
  Name = (n: number) => big(lower(n)),
  Herb = (h: number) => t(I.HERB_NAMES[h]),
  herb = (h: number) => Herb(h).toLocaleLowerCase(lang());
const open = () => S.patients.filter((p) => !p.cup && !p.well);
const list = (names: string[]) =>
  names.length < 2
    ? names.join("")
    : t("{list} and {last}", { list: names.slice(0, -1).join(t(", ")), last: names.at(-1)! });
/** The herb that can still be read on a torn page. */
const tornHerb = (i: number) => town.torn!.find(([q]) => q === i)![1];
const either = (herbs: number[]) => {
  const n = herbs.map(herb);
  return n.length < 2 ? n.join("") : t("{list} or {last}", { list: n.slice(0, -1).join(t(", ")), last: n.at(-1)! });
};
/** The page that was tapped last. */
let asked = -1;
const choose = (w: number) => {
  who = w;
  asked = -1;
  cup = [];
  sure = false;
  paintNight();
};
const WHY: Record<string, string> = {
  well: "Already well",
  cup: "One cup a night",
  empty: "Choose herbs first",
  candle: "The candle is out",
  herbs: "Not enough herbs",
  bed: "No bed is free",
};
/** On a small screen not all the sick fit into the row: how many more there are behind its end. In Persian the row begins at the right. */
const beyond = () => {
  const row = $("row"),
    more = $("more"),
    a = row.firstElementChild?.getBoundingClientRect(),
    z = row.lastElementChild?.getBoundingClientRect();
  show(
    "more",
    !!a && !!z && Math.max(z.right - a.left, a.right - z.left) > $("line").clientWidth - $("candle").offsetWidth - 6,
  );
  const { left, right } = row.getBoundingClientRect(),
    rtl = document.documentElement.dir === "rtl",
    n = [...row.children].filter((b) => {
      const r = b.getBoundingClientRect();
      return rtl ? r.right - r.width * 0.6 < left : r.left + r.width * 0.6 > right;
    }).length;
  more.textContent = n ? `${rtl ? "\u200e" : ""}${figures(`+${n}`)}` : "";
  more.setAttribute("aria-label", t("{n} more", { n }));
};
const paintNight = () => {
  const p = patient(),
    max = town.candle + S.gifts.filter((q) => q === "candle").length * 2 + 3;
  $("name").textContent = t(town.name);
  $("sub").textContent = t("Night {n} of {all}, {free} of {beds} beds free", {
    n: S.night + 1,
    all: town.nights,
    free: R.freeBeds(S),
    beds: S.beds,
  });
  $("candle").innerHTML =
    `<b>${figures(S.candle)}</b><span><i style="width:${Math.min(100, (S.candle / max) * 100)}%"></i></span>`;
  $("candle").setAttribute("aria-label", t("{n} pieces of candle left", { n: S.candle }));
  $("row").innerHTML = open()
    .map(
      (q) =>
        `<button data-w="${q.who}" class="${q.who === who ? "on" : ""}" aria-label="${q.bad ? t("{name}, needs a bed", { name: Name(q.who) }) : Name(q.who)}">${faceImg(q.who, "ill")}${q.bad ? `<u>${img("bed", I.bed)}</u>` : ""}</button>`,
    )
    .join("");
  beyond();
  /* whoever's turn it is can be seen */
  const on = $("row").querySelector(".on")?.getBoundingClientRect(),
    box = $("row").getBoundingClientRect();
  if (on && on.right > box.right) $("row").scrollLeft += on.right - box.right;
  else if (on && on.left < box.left) $("row").scrollLeft -= box.left - on.left;
  show("parts", !!p && !serving);
  if (p) {
    const ill = BOOK[p.ill],
      known = R.sees(town, S, p),
      with_ = R.mates(town, S, p).slice(1),
      first = p.seen.findIndex((v, i) => v && ill.signs[i]);
    $("who").innerHTML =
      `${t("<b>{name}</b> “{words}”", { name: Name(who), words: t(I.SAYS[first][ill.signs[first] - 1]) })}<em class="${p.bad ? "bad" : ""}">${with_.length ? `${t("Lives with {name}.", { name: lower(with_[0].who) })} ` : town.roof ? `${t("Nobody else from this house is ill.")} ` : ""}${t(p.bad ? (p.bed ? "In bed" : "Needs a bed") : with_.length ? "No bed needed" : "Can go home with the right cup")}</em>`;
    I.WORDS.forEach((w, i) => {
      const b = $("parts").children[i] as HTMLElement,
        n = ill.signs[i],
        seen = known[i];
      b.className = seen ? (n ? "sign" : "none") : "";
      b.innerHTML = `${signImg(i, seen ? n : 0)}<span>${t(seen ? (n ? w[n] : "fine") : w[0])}</span>${seen ? "" : "<u>?</u>"}`;
      b.setAttribute(
        "aria-label",
        seen
          ? t(n ? "{place}: {sign}" : "{place}: nothing", { place: t(w[0]), sign: t(w[n]) })
          : t("Look at the {place}", { place: t(w[0]) }),
      );
      (b as HTMLButtonElement).disabled = seen || S.candle < 1;
    });
  } else
    $("who").innerHTML = S.patients.length
      ? `<b>${t("Everybody had a cup.")}</b><em>${t("Let the night end.")}</em>`
      : `<b>${t("Nobody is ill tonight.")}</b><em>${t("Sleep well.")}</em>`;
  const all = R.readings(town, S, BOOK),
    fit = p ? R.possible(town, S, p, BOOK, all) : [];
  $("book").innerHTML = town.ills
    .filter(([, from]) => from <= S.night)
    .map(([i, from]) => {
      const q = BOOK[i],
        ok = fit.includes(i),
        open = R.missing(town, S, i, BOOK, all),
        /* a torn page shows what can still be read, and what was found out */
        needs = open.length > 1 ? [tornHerb(i), -1] : q.needs,
        signs = q.signs
          .map((n, part) => {
            if (!n) return "";
            const seen = p && R.sees(town, S, p)[part],
              has = p && BOOK[p.ill].signs[part] === n;
            return `<s class="${seen ? (has ? "yes" : "no") : ""}">${signImg(part, n)}</s>`;
          })
          .join("");
      const said = t(q.hard ? "{name}: {signs}. Helps: {herbs}. Needs a bed" : "{name}: {signs}. Helps: {herbs}", {
        name: t(q.name),
        signs: q.signs
          .map((n, k) => (n ? t("{place} {sign}", { place: t(I.WORDS[k][0]), sign: t(I.WORDS[k][n]) }) : ""))
          .filter(Boolean)
          .join(t(", ")),
        herbs:
          open.length > 1
            ? t("{herb} and one that is torn off: {others}", { herb: Herb(needs[0]), others: either(open) })
            : list(q.needs.map(Herb)),
      });
      return `<button data-i="${i}" class="${p && !ok ? "out" : ""}${p && fit.length === 1 && ok ? " it" : ""}" aria-label="${said}"><b>${t(q.name)}${from === S.night && from > 0 ? ` <mark>${t("new")}</mark>` : ""}</b><span>${signs}<i></i>${needs.map((h) => (h < 0 ? `<em>?</em>` : herbImg(h))).join("")}${q.hard ? `<u>${img("bed", I.bed)}</u>` : ""}</span></button>`;
    })
    .join("");
  $("book").classList.toggle("many", town.ills.filter(([, f]) => f <= S.night).length > 6);
  /* the page this is about: the only one that fits, or the one whose herb is in the cup */
  const about = fit.length === 1 ? fit[0] : (fit.find((i) => asked === i) ?? -1),
    maybe = about < 0 ? [] : R.missing(town, S, about, BOOK, all),
    ask = maybe.length > 1 ? maybe : [];
  $("herbs").innerHTML = R.HERBS.map(
    (_, h) =>
      `<button data-h="${h}" class="${cup.includes(h) ? "on" : ""}${ask.includes(h) ? " ask" : ""}" ${S.herbs[h] ? "" : "disabled"} aria-pressed="${cup.includes(h)}" aria-label="${t("{herb}, {n} left", { herb: Herb(h), n: S.herbs[h] })}">${herbImg(h)}<b>${figures(S.herbs[h])}</b></button>`,
  ).join("");
  const why = p ? R.whyNot(S, p, cup) : "end",
    give = $("give") as HTMLButtonElement;
  if (!p || S.candle < R.BREW) {
    give.textContent = t("Let the night end");
    give.disabled = false;
    give.dataset.end = "1";
  } else {
    give.textContent = t(why ? (WHY[why] ?? "") : p.bad && !p.bed ? "Cup and a bed" : "Give the cup");
    give.disabled = !!why;
    delete give.dataset.end;
  }
  show("moon", !!p && S.candle >= R.BREW);
  $("moon").classList.toggle("on", sure);
  $("say").textContent = hint(p, fit, about, ask);
  placeNight();
};
/** Only in the first town, and only until it is clear. */
const hint = (p: Patient | undefined, fit: number[], about: number, ask: number[]) => {
  if (sure)
    return t(
      open().length === 1
        ? "One is still without a cup. Tap the moon again to end the night."
        : "{n} are still without a cup. Tap the moon again to end the night.",
      { n: open().length },
    );
  if (!p || serving) return "";
  if (ask.length) {
    const both = { herb: Herb(tornHerb(about)), others: either(ask) };
    if (ask.length < 3) return t("{herb} and {others}: one cup can hold all three.", both);
    if (town.id !== "hill" || S.night) return t("{herb} and {others}. A cup has room for two of them.", both);
    return t(
      "Torn off! {herb}, and what else? No two pages have the same two herbs, so it is {others}. Try two in one cup.",
      both,
    );
  }
  if (town.id === "kin") {
    const with_ = R.mates(town, S, p).slice(1);
    if (with_.length)
      return fit.length === 1
        ? t("The same roof as {name}, so the same illness. You know the page already.", { name: lower(with_[0].who) })
        : t("The same roof as {name}, so the same illness. What you saw there is marked here too.", {
            name: lower(with_[0].who),
          });
    return S.night ? "" : t("One roof, one illness: in this town everybody in a house has the same.");
  }
  if (town.id === "mill" && S.night < 2) {
    if (S.night && p.seen.filter(Boolean).length > 1) return "";
    if (cup.length && !R.whyNot(S, p, cup)) return S.night ? "" : t("Now give the cup.");
    if (fit.length === 1) return t("Only one page still fits. Tap it: these are the herbs.");
    return S.night ? "" : t("Tap a place on the body to look at it. Every look costs a piece of the candle.");
  }
  if (town.id === "market" && S.night === 0 && fit.length === 2)
    return t("Two pages left? A cup holds up to three herbs, sometimes that is enough for both.");
  return "";
};
const look = (part: number) => {
  const p = patient();
  if (!p || serving || mode !== "night" || R.sees(town, S, p)[part]) return;
  if (!act(`look ${who} ${part}`)) return play("no");
  const n = BOOK[p.ill].signs[part];
  flash = part;
  flashT = 0;
  sure = false;
  play(
    n
      ? (
          ["hot", "cold", "sign", "sign", "sign", "sign", "rattle", "whistle", "sign", "cold", "drum", "growl"] as const
        )[part * 2 + n - 1]
      : "look",
  );
  paintNight();
};
const TINTS = ["#a8c8b4", "#55c47e", "#ff9a1f", "#fbf3ea", "#4a8a34", "#5a3a9c"];
const give = () => {
  const p = patient();
  if ($("give").dataset.end) return endNight();
  if (!p || serving || mode !== "night") return;
  const herbs = [...cup].sort().join("");
  if (!act(`give ${who} ${herbs}`)) return play("no");
  serving = { t: 0, good: p.well, tint: TINTS[cup[0]], who, p };
  play("brew");
  paintNight();
};
const endNight = () => {
  if (mode !== "night" || serving) return;
  if (!act("dawn")) return;
  sure = false;
  dawn();
};

/* ---------- morning ---------- */
const GIFTS: Record<string, string> = {
  candle: "<b>{name}</b> brings candle ends: two more pieces every night.",
  hands: "<b>{name}</b> helps by day: one more pair of hands.",
  herbs: "<b>{name}</b> works in the garden: one more of every herb each day.",
  bed: "<b>{name}</b> builds a bed for you.",
  cat: "<b>{name}</b> lends you the cat: rats leave for one pair of hands.",
};
const pages = (...on: string[]) => {
  for (const id of ["menu", "hud", "night", "plan", "houses", "ad", "card"]) show(id, on.includes(id));
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const faces = (who: number[], mood: P.Mood) =>
  `<span class="faces">${who.map((w) => faceImg(w, mood)).join("")}</span>`;
const dawn = () => {
  if (S.now === "end") return end();
  mode = "dawn";
  sceneT = 0;
  air.day = true;
  play(S.dawn.cart.length > S.dawn.home.length ? "lost" : "dawn");
  pages();
  const { home, cart, worse } = S.dawn,
    lines: string[] = [];
  if (home.length)
    lines.push(
      `${faces(home, "glad")}${t(home.length > 1 ? "<b>{names}</b> are well and walk home." : "<b>{names}</b> is well and walks home.", { names: big(list(home.map(lower))) })}`,
    );
  for (const w of home) if (PEOPLE[w].gift) lines.push(`<i>★</i> ${t(GIFTS[PEOPLE[w].gift], { name: Name(w) })}`);
  if (worse.length)
    lines.push(
      `${faces(worse, "ill")}${t(worse.length > 1 ? "<b>{names}</b> feel worse and need a bed tonight, or the cart comes." : "<b>{names}</b> feels worse and needs a bed tonight, or the cart comes.", { names: big(list(worse.map(lower))) })}`,
    );
  if (cart.length)
    lines.push(
      `${faces(cart, "sad")}${t("The cart takes <b>{names}</b> to the next town.", { names: list(cart.map(lower)) })}`,
    );
  /* what was found out about the torn pages tonight */
  const before = stateAt(marks().at(-2) ?? 0);
  for (const [i] of town.torn ?? [])
    if (R.missing(town, S, i, BOOK).length === 1 && R.missing(town, before, i, BOOK).length > 1)
      lines.push(
        `<i>★</i> ${t("You write it into the book: <b>{illness}</b> needs {herbs}.", { illness: t(BOOK[i].name), herbs: list(BOOK[i].needs.map(herb)) })}`,
      );
  if (!lines.length) lines.push(t("A quiet night. Nobody came."));
  for (const h of S.dawn.came ?? [])
    lines.push(
      t("New rats have come from outside. They live in the house of <b>{name}</b> now.", {
        name: lower(town.houses[h].who[0]),
      }),
    );
  card(
    `<h2>${t("Morning")}</h2>${lines.map((l) => `<p>${l}</p>`).join("")}<button class="go" id="mp">${t("Go through the town")}</button>`,
    true,
  );
  $("mp").onclick = () => {
    wake();
    toDay();
  };
};

/* ---------- the day ---------- */
const toDay = () => {
  mode = "day";
  air.day = true;
  picked = -1;
  pages("hud", "plan", "houses");
  $("houses").innerHTML = town.houses.map((_, i) => `<button data-n="${i}"></button>`).join("");
  write();
  paintDay();
};
/** Whoever lives here and does something for the doctor once they are well. */
const HELPS: Record<string, string> = {
  candle: "{name} (brings candle ends once well)",
  hands: "{name} (helps by day once well)",
  herbs: "{name} (brings herbs once well)",
  bed: "{name} (builds a bed once well)",
  cat: "{name} (lends a cat once well)",
};
/** How somebody is, for those who listen. */
const FATES: Record<string, string> = { safe: "{name} (safe)", gone: "{name} (gone)", ill: "{name} (ill)" };
const helper = (h: number) => {
  const all = town.houses[h].who,
    w = all.find((q) => PEOPLE[q].gift && S.fate[q] !== "safe" && S.fate[q] !== "gone");
  if (w === undefined) return "";
  return list([t(HELPS[PEOPLE[w].gift], { name: Name(w) }), ...all.filter((q) => q !== w).map(lower)]);
};
/** What one knows about a house where one roof means one illness. */
const about = (h: number) => {
  const is = R.houseIs(town, S, h, BOOK);
  if (!is.length) return "";
  if (is.length > 1) return `${t("It is one of {n} pages in this house.", { n: is.length })} `;
  const open = R.missing(town, S, is[0], BOOK),
    q = BOOK[is[0]],
    herbs = list(open.length > 1 ? [herb(tornHerb(is[0])), "?"] : q.needs.map(herb));
  return `${t(q.hard ? "{illness} is in this house: {herbs}, and a bed." : "{illness} is in this house: {herbs}.", { illness: t(q.name), herbs })} `;
};
let papers: (V.Paper | undefined)[] = [];
/** On the map every house one knows something about has a paper: two herbs, or a question mark for what is still open. */
const write = () => {
  const all = R.readings(town, S, BOOK);
  papers = town.houses.map((_, h) => {
    const is = R.houseIs(town, S, h, BOOK, all);
    if (!is.length) return undefined;
    if (is.length > 1) return { herbs: [-1], bed: false };
    const torn = R.missing(town, S, is[0], BOOK, all).length > 1;
    return { herbs: torn ? [tornHerb(is[0]), -1] : BOOK[is[0]].needs, bed: !!BOOK[is[0]].hard };
  });
};
const paintDay = () => {
  $("name").textContent = t(town.name);
  $("sub").textContent = t("Day {n} of {all}", { n: S.night + 1, all: town.nights });
  const falls = R.falls(town, S);
  $("soon").innerHTML = falls.length
    ? `${faces(falls, "shock")}${t(falls.length === 1 ? "<b>Tonight one falls ill.</b> Rats live there." : "<b>Tonight {n} fall ill.</b> Rats live there.", { n: falls.length })}`
    : t(S.rats.length ? "<b>Nobody falls ill tonight.</b> But the rats go on." : "<b>No rats in the town.</b>");
  $("hands").innerHTML =
    `${img("hand", I.hand).repeat(S.hands)}<span>${t(S.hands > 1 ? "{n} pairs of hands left" : S.hands ? "1 pair of hands left" : "No hands left today", { n: S.hands })}</span>`;
  $("hands").classList.toggle("none", !S.hands);
  const h = picked,
    b = $("shut") as HTMLButtonElement;
  if (h < 0) {
    b.textContent = t("Tap a house");
    b.disabled = true;
  } else {
    const rats = S.rats.includes(h),
      cost = R.costOf(S, h);
    b.innerHTML = S.shut.includes(h)
      ? t("No rat gets in here")
      : `${t(rats ? "Drive the rats out" : "Close the holes")} ${img("hand", I.hand).repeat(cost)}`;
    b.disabled = S.shut.includes(h) || S.hands < cost;
  }
  $("garden").innerHTML = R.HERBS.map(
    (_, i) =>
      `<button data-h="${i}" ${S.hands && S.herbs[i] < R.MOST ? "" : "disabled"} aria-label="${t("Pick two {herb}, you have {n}", { herb: Herb(i), n: S.herbs[i] })}">${herbImg(i)}<b>${figures(S.herbs[i])}</b><u>${figures("+2")}</u></button>`,
  ).join("");
  [...$("houses").children].forEach((c, i) => {
    const names = list(
      town.houses[i].who.map((w) => (S.fate[w] === "ok" ? lower(w) : t(FATES[S.fate[w]], { name: lower(w) }))),
    );
    /* a house that is closed has no rats */
    c.setAttribute(
      "aria-label",
      `${t(
        S.rats.includes(i)
          ? "House of {names}, with rats"
          : S.shut.includes(i)
            ? "House of {names}, closed"
            : "House of {names}",
        { names },
      )}${about(i) ? `. ${about(i)}` : ""}`,
    );
  });
  $("tip").textContent =
    town.id === "mill" && S.night === 1
      ? t(
          "Rats bring the illness. The arrows show where they go tonight. Tap a house to close its holes, or pick herbs.",
        )
      : h >= 0
        ? about(h) + (helper(h) || big(list(town.houses[h].who.map(lower))))
        : town.id === "kin" && S.night === 1
          ? t("The paper on a house says what helps there. In a house without one you would have to look again.")
          : "";
  placeDay();
};
const toNight = () => {
  if (!act("evening")) return;
  if (S.now === "end") return end();
  startNight();
};
const startNight = () => {
  mode = "night";
  air.day = false;
  serving = null;
  pages("hud", "night");
  play("dusk");
  const o = open();
  /* the worst first */
  choose((o.find((p) => p.bad) ?? o[0])?.who ?? -1);
};

/* ---------- the end ---------- */
/** Where every night and every day began: how many things had been done until then. */
const marks = () => did.map((a, i) => (a === "dawn" || a === "evening" ? i + 1 : 0)).filter(Boolean);
const end = () => {
  mode = "end";
  sceneT = 0;
  air.day = true;
  pages();
  const gone = R.lost(S),
    got = R.starsFor(town, S);
  if (S.won) {
    play("won");
    if (town.id === "strange") {
      save.strange = { won: save.strange.won + 1, n: save.strange.n + 1 };
      between.feel?.("win");
    } else {
      save.done[town.id] = Math.max(save.done[town.id] ?? 0, got);
      /* an app up to 1.20 forgets the stars of newer towns */
      if (isNew(town.id)) twice(save, town.id, got);
      markWon(save, town.id);
    }
    store();
    /* a strange town is none of these, and another one comes after it */
    const i = TOWNS.indexOf(town),
      next = i < 0 ? undefined : TOWNS[i + 1];
    const says = [
      t(S.night < town.nights ? "No rats, nobody ill." : "The ship with the doctors from the city is here."),
      gone
        ? t(gone === 1 ? "One had to leave for the next town." : "{n} had to leave for the next town.", { n: gone })
        : t("Nobody had to leave."),
      gone && got && town.id !== "strange"
        ? t(got === 2 ? "For three stars nobody has to." : "For two stars at most {n} may.", { n: town.par[1] })
        : "",
      gone ? t("Why: {reasons}.", { reasons: because() }) : "",
    ];
    card(
      `${town.id === "strange" ? "" : `<div class="st big">${starRow(got)}</div>`}<h2>${t(gone ? "The town is through" : "The whole town is well")}</h2><p>${says.filter(Boolean).join(" ")}</p><button class="go" id="nx">${t(next ? "Next town" : "A strange town")}</button><div class="two"><button id="ag">${t(gone ? "Again" : "Play again")}</button><button id="lv">${t("Towns")}</button></div>${gone ? backs(false, got < 3 && town.id !== "strange" ? town.par[got === 2 ? 0 : 1] : -1) : ""}`,
      true,
    );
    $("nx").onclick = () => (next ? start(next.id) : start("strange"));
  } else {
    play("lost");
    between.lost();
    keepGame();
    card(
      `<h2>${t("Too many had to leave")}</h2><p>${t("{n} people are in the next town now: {reasons}. It began earlier than tonight. Go back and do it differently.", { n: gone, reasons: because() })}</p>${backs(true)}<div class="two"><button id="ag">${t("From the first night")}</button><button id="lv">${t("Towns")}</button></div>`,
      true,
    );
  }
  $("ag").onclick = () => start(town.id, true);
  $("lv").onclick = menu;
  wireBacks();
  settle($("card"));
};
/** A lost town is kept, so that one can go back in it later too. */
const keepGame = () => {
  games.hold(save, { town: town.id, n: no, did });
  keep("doctor", JSON.stringify(save));
};
const LOST: Record<R.Why, [string, string]> = {
  cup: ["{n} had a cup that didn't help", "{n} had cups that didn't help"],
  bed: ["{n} found no bed", "{n} found no bed"],
  candle: ["{n} came when the candle was out", "{n} came when the candle was out"],
  none: ["{n} got no cup", "{n} got no cup"],
};
/** Of those who had to leave: how many for which reason, the last night of each. */
const because = () => {
  const n = (Object.keys(LOST) as R.Why[]).map((k) => [k, whys.filter((w) => w === k).length] as const),
    said = n.filter(([, c]) => c).sort((a, b) => b[1] - a[1]);
  return said.map(([k, n]) => t(LOST[k][n > 1 ? 1 : 0], { n })).join(t(", "));
};
const backs = (big = false, most = -1) => {
  /* the last days and nights, not the one that has just begun */
  const all = marks()
      .map((m) => ({ m, day: did[m - 1] === "dawn", n: did.slice(0, m).filter((a) => a === "dawn").length + 1 }))
      .filter((q) => q.day && q.n <= town.nights),
    old = all.filter((q) => q.m < did.length),
    at = () => old.map((q) => stateAt(q.m)),
    /* after a lost town the last morning that still helps, and the one before it */
    last = big ? Math.max(0, lastGood(town, at())) : 0,
    good = big ? [last - 1, last].filter((k) => old[k]) : most < 0 ? [] : R.worth(at().map(R.lost), most),
    two = good.length ? good.map((k) => old[k]) : old.slice(-2);
  const html = two.map(
    (q, i) =>
      `<button data-back="${q.m}" class="${big && i === two.length - 1 ? "go" : ""}">${t("Back to the morning of day {n}", { n: q.n })}</button>`,
  );
  if (!html.length) return "";
  return big
    ? html.reverse().join("").replace("</button><button", '</button><div class="two"><button') +
        (html.length > 1 ? "</div>" : "")
    : `<div class="two">${html.join("")}</div>`;
};
const wireBacks = () => {
  for (const b of document.querySelectorAll<HTMLElement>("[data-back]"))
    b.onclick = () => {
      wake();
      /* in the middle of the town again */
      if (between.level) between.level.won = false;
      replay(did.slice(0, +b.dataset.back!));
      store();
      resume();
    };
};
/** Go on wherever the rules are. */
const resume = () => {
  serving = null;
  if (S.now === "end") end();
  else if (S.now === "day") toDay();
  else startNight();
};
const start = (id: string, fresh = false) => {
  wake();
  const old = games.of(save, id);
  no = id === "strange" ? save.strange.n : 0;
  town = id === "strange" ? strange(no) : TOWNS.find((q) => q.id === id)!;
  const goesOn = !fresh && old && old.n === no;
  replay(goesOn ? old.did : []);
  between.played(id === "strange" ? t("Strange town {n}", { n: no }) : t(town.name), goesOn ? undefined : town.id);
  if (S.now === "end" && !S.won) return end();
  resume();
};

/* ---------- pause and menu ---------- */
const pause = () => {
  if (mode !== "night" && mode !== "day") return;
  was = mode;
  mode = "pause";
  const from =
      marks()
        .filter((m) => m < did.length)
        .at(-1) ?? 0,
    night = S.now === "night";
  card(
    `<h2>${t(town.name)}</h2><p>${t(night ? "Look, find the page that fits, and give its two herbs. Every look and every cup costs a piece of the candle, and what is left of it, up to three, burns on tomorrow. Whoever gets no right cup is worse the next night, and then the cart comes." : "Every house with rats sends somebody to you tonight. Rats go on to the next house, unless it is closed.")}${town.roof ? ` ${t("One roof, one illness: everybody in a house has the same.")}` : ""}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="bk" ${did.length ? "" : "disabled"}>${t(night ? "This night again" : "This day again")}</button><button id="lv">${t("Towns")}</button></div>${backs()}<div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = unpause;
  $("lv").onclick = menu;
  $("bk").onclick = () => {
    wake();
    replay(did.slice(0, from));
    store();
    resume();
  };
  wireBacks();
};
const unpause = () => {
  wake();
  show("card", false);
  mode = was;
};
const menu = () => {
  mode = "menu";
  serving = null;
  air.day = false;
  pages("menu");
  /* only the towns there are here: the save may know newer ones */
  const got = TOWNS.reduce((a, q) => a + (save.done[q.id] ?? 0), 0),
    G = games.last(save),
    next = TOWNS.find((q) => !save.done[q.id]) ?? TOWNS[TOWNS.length - 1],
    name = (id: string) => t(id === "strange" ? "The strange town" : TOWNS.find((q) => q.id === id)!.name),
    dayOf = (q: Game) => Math.min(q.did.filter((a) => a === "dawn").length + 1, 9),
    begun = (id: string) => {
      const q = games.of(save, id);
      return q ? ` <strong>${t("Go on: day {n}.", { n: dayOf(q) })}</strong>` : "";
    };
  $("total").innerHTML = t("<b>{n}</b> of {all} stars", { n: got, all: TOWNS.length * 3 });
  $("go").textContent = t(G ? "Go on" : got ? "Next town" : "Play");
  $("go").onclick = () => start(G ? G.town : next.id);
  /* whoever was through before there were more sees that there are */
  tellMore(save, (n) => t("{n} new towns are waiting!", { n }));
  $("where").textContent = G ? t("{town}, day {n}", { town: big(name(G.town)), n: dayOf(G) }) : "";
  $("towns").innerHTML =
    TOWNS.map((q, i) => {
      const shut = i > 0 && !save.done[TOWNS[i - 1].id] && !save.done[q.id];
      return `<button data-t="${q.id}" ${shut ? "disabled" : ""}><b>${t(q.name)}</b><span>${t(q.text)} ${t("{n} nights.", { n: q.nights })}${begun(q.id)}</span><i class="st">${starRow(save.done[q.id] ?? 0)}</i></button>`;
    }).join("") +
    `<button data-t="strange" class="more" ${save.done.market ? "" : "disabled"}><b>${t("A strange town")}</b><span>${t(save.done.market ? (save.strange.won ? "You have helped {n} so far. Every one is different." : "Always a new one, with other people, streets and pages.") : "Comes after the market town.", { n: save.strange.won })}${begun("strange")}</span></button>`;
  tellUpdated(save, $("towns"), (b) => b.dataset.t ?? "");
};

/* ---------- the fake ad ---------- */
const AD: { says: string; signs: number[]; mood: P.Mood }[] = [
  { says: "99% can't cure him!", signs: [0, 0, 0, 0, 1, 0], mood: "ill" },
  { says: "Is it... SOUP?", signs: [1, 0, 0, 0, 1, 0], mood: "shock" },
  { says: "MORE SOUP!", signs: [1, 0, 1, 0, 1, 1], mood: "shock" },
  { says: "Oops", signs: [2, 2, 1, 2, 2, 1], mood: "shock" },
];
let adT = 0,
  adStep = 0;
const startAd = () => {
  mode = "ad";
  adT = adStep = 0;
  pages("ad");
  $("cap").textContent = t(AD[0].says);
};
const yourTurn = () => {
  save.seen = true;
  keep("doctor", JSON.stringify(save));
  mode = "end";
  sceneT = 0;
  pages();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Look first: every illness has its signs, and the book knows two herbs for each. Then see who walks home in the morning.")}</p><button class="go" id="nx">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Towns")}</button></div>`,
    true,
  );
  $("nx").onclick = () => start("mill");
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const wire = (id: string, f: (b: HTMLElement) => void) => {
  $(id).addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b || b.disabled) return;
    wake();
    f(b);
  });
};
wire("row", (b) => {
  if (serving) then = +b.dataset.w!;
  else choose(+b.dataset.w!);
});
$("row").onscroll = beyond;
$("more").onclick = () =>
  $("row").scrollBy({ left: document.documentElement.dir === "rtl" ? -150 : 150, behavior: "smooth" });
wire("book", (b) => {
  const p = patient();
  if (!p || serving) return;
  asked = +b.dataset.i!;
  const open = R.missing(town, S, asked, BOOK),
    /* with two herbs left both of them go in, with more one has to choose */
    needs = open.length > 2 ? [tornHerb(asked)] : open.length > 1 ? [tornHerb(asked), ...open] : BOOK[asked].needs,
    both = [...new Set([...cup, ...needs])];
  /* the same page again empties the cup, a second page joins if there is room */
  cup = needs.every((h) => cup.includes(h)) ? [] : both.length <= R.CUP ? both : [...needs];
  play("herb");
  paintNight();
});
wire("herbs", (b) => {
  if (!patient() || serving) return;
  const h = +b.dataset.h!;
  if (cup.includes(h)) cup = cup.filter((q) => q !== h);
  else if (cup.length < R.CUP) cup.push(h);
  else return play("no");
  play("herb");
  paintNight();
});
wire("give", give);
wire("moon", () => {
  if (serving) return;
  if (!sure) {
    sure = true;
    paintNight();
  } else endNight();
});
wire("houses", (b) => {
  picked = +b.dataset.n!;
  play(S.rats.includes(picked) ? "rats" : "look");
  paintDay();
});
wire("shut", () => {
  const rats = S.rats.includes(picked);
  if (picked < 0 || !act(`close ${picked}`)) return play("no");
  play("nail");
  if (rats) play("rats");
  bits.burst(at[picked].x, at[picked].y - 20, 14, ["#c98a4a", "#ffe28a", "#fff"], 150, 300, 4, 0.6, 0);
  paintDay();
});
wire("garden", (b) => {
  if (act(`pick ${b.dataset.h}`)) play("herb");
  paintDay();
});
wire("evening", toNight);
wire("home", pause);
wire("skip", yourTurn);
wire("watch", startAd);
wire("towns", (b) => start(b.dataset.t!));
/* the body itself can be tapped too */
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "night" || serving) return;
  const x = (e.clientX - px) / pk,
    y = (e.clientY - py) / pk;
  let best = -1,
    low = 34;
  BODY.forEach(([a, b], i) => {
    const d = Math.min(Math.hypot(a - x, b - y), i === 4 ? Math.hypot(-a - x, b - y) : 1e9);
    if (d < low) {
      low = d;
      best = i;
    }
  });
  if (best >= 0) look(best);
});
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.ctrlKey || e.metaKey) return;
  if (mode === "night" || mode === "day") pause();
  else if (mode === "pause") unpause();
  else if (mode === "end" || mode === "dawn") menu();
});
addEventListener("resize", () => (size(), mode === "night" && beyond()));

/* ---------- drawing ---------- */
const drawNight = (dt: number) => {
  const p = serving ? serving.p : patient(),
    w = flat ? $("desk").getBoundingClientRect().left : W;
  V.room(g, W, H, py, clamp(S.candle / town.candle, 0, 1), time);
  if (!p) return;
  const ill = BOOK[p.ill],
    done = serving && serving.t > 0.75,
    good = !!done && serving!.good;
  g.save();
  g.translate(w / 2, py);
  g.scale(pk, pk);
  if (p.bed && (!serving || done)) V.pillow(g);
  P.patient(g, p.who, {
    signs: ill.signs.map((n, i) => (p.seen[i] && !good ? n : 0)),
    mood: serving ? (done ? (good ? "glad" : "shock") : "ah") : "ill",
    time,
  });
  if (p.bed && (!serving || done)) V.blanket(g);
  if (serving && serving.t < 0.95) V.serve(g, clamp(serving.t / 0.5, 0, 1), serving.tint);
  g.restore();
  if (!serving) {
    /* lines from the places to the body */
    SPOTS.forEach(([side], i) => {
      const b = ($("parts").children[i] as HTMLElement).getBoundingClientRect(),
        x0 = side < 0 ? b.right - 4 : b.left + 4,
        y0 = b.top + 19,
        x1 = w / 2 + BODY[i][0] * pk,
        y1 = py + BODY[i][1] * pk,
        on = p.seen[i];
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.strokeStyle = on ? "rgba(255,214,90,.9)" : "rgba(255,243,214,.55)";
      g.lineWidth = 2.4;
      g.setLineDash(on ? [] : [3, 6]);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(x1, y1, on ? 4.5 : 3.5, 0, 7);
      g.fillStyle = on ? "#ffd65a" : "#fff3d6";
      g.fill();
    });
    if (flash >= 0) {
      flashT += dt;
      const u = flashT / 0.5;
      if (u > 1) flash = -1;
      else {
        g.beginPath();
        g.arc(w / 2 + BODY[flash][0] * pk, py + BODY[flash][1] * pk, 10 + u * 46, 0, 7);
        g.strokeStyle = `rgba(255,235,150,${1 - u})`;
        g.lineWidth = 5;
        g.stroke();
      }
    }
  } else if (done)
    V.words(
      g,
      t(good ? "That's the one!" : "That didn't help"),
      w / 2,
      Math.max(py - 246 * pk, 130),
      25,
      good ? "#a6e3a0" : "#ff9d94",
      7,
    );
};
const tickNight = (dt: number) => {
  if (!serving) return;
  const t0 = serving.t;
  serving.t += dt;
  if (t0 < 0.75 && serving.t >= 0.75) {
    play(serving.good ? "well" : "wrong");
    if (serving.good) bits.burst(px, py - 130 * pk, 18, ["#a6e3a0", "#ffd65a", "#fff"], 190, 220, 5, 0.9, 3);
  }
  if (serving.t > (serving.good ? 1.9 : 2.2)) {
    serving = null;
    const o = open();
    choose((o.find((p) => p.who === then) ?? o.find((p) => p.bad) ?? o[0])?.who ?? -1);
    then = -1;
  }
};
const drawAd = (dt: number) => {
  adT += dt;
  const { signs, mood } = AD[adStep],
    k = Math.min(H / 430, W / 250);
  V.room(g, W, H, H * 0.78, 1, time);
  g.save();
  const up = adStep === 3 ? Math.max(0, adT - 0.9) ** 2 * 220 : 0;
  g.translate(W / 2 + Math.sin(adT * 6) * (up ? 14 : 0), H * 0.8 - up);
  g.scale(k, k);
  P.patient(g, 9, { signs, mood, time });
  if (adStep < 3 && adT > 0.9) V.serve(g, clamp((adT - 0.9) / 0.6, 0, 1), ["#ff9a1f", "#e5484d", "#6fc24e"][adStep]);
  g.restore();
  P.doctor(g, 62, H * 0.98, Math.min(1.2, k), time, 1);
  if (adStep < 3 && adT > 2.3) {
    adStep++;
    adT = 0;
    play("wrong");
    $("cap").textContent = t(AD[adStep].says);
  } else if (adStep === 3 && adT > 2.9) yourTurn();
};
const tick = (dt: number) => {
  time += dt;
  sceneT += dt;
  air.on = mode !== "pause" && !document.hidden;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode === "menu") return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const m = mode === "pause" ? was : mode;
  if (m === "ad") drawAd(dt);
  else if (m === "night") {
    if (mode !== "pause") tickNight(dt);
    if (mode === "night" || mode === "pause") drawNight(dt);
  } else if (m === "day") {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(floor, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    V.town(g, town, S, at, mk, time, picked, papers);
  } else {
    const c = $("card").getBoundingClientRect(),
      y = flat ? H * 0.72 : clamp(c.top - 44, 120, H * 0.6);
    const all = m === "end" && S.won;
    V.morning(
      g,
      W,
      H,
      y,
      sceneT,
      all ? S.fate.map((f, i) => (f === "safe" ? i : -1)).filter((i) => i >= 0) : m === "dawn" ? S.dawn.home : [],
      m === "dawn" || (m === "end" && !S.won) ? S.dawn.cart : [],
      all,
    );
  }
  bits.draw(g, dt);
};

/* ---------- start ---------- */
/** A save from somewhere else, or half of one, must not stop the game. */
const tidy = (q: Save): Save => {
  const num = (v: unknown) => (Number.isFinite(v) && (v as number) > 0 ? Math.round(v as number) : 0),
    s = (q.strange && typeof q.strange === "object" ? q.strange : {}) as Save["strange"],
    begun = (v: unknown): Game | null => {
      const G = v as Game | null;
      return G &&
        typeof G === "object" &&
        Array.isArray(G.did) &&
        G.did.every((a) => typeof a === "string") &&
        (G.town === "strange" || TOWNS.some((t) => t.id === G.town))
        ? { town: G.town, n: num(G.n), did: G.did }
        : null;
    };
  return {
    ...Object.fromEntries(
      Object.entries(q).filter(([k, v]) => !k.startsWith("game-") || begun(v)?.town === k.slice(5)),
    ),
    done: Object.fromEntries(
      /* a town that nobody knows here comes from a newer version, and its stars stay. Those that an older one threw away come back */
      Object.entries(again({ ...q, done: q.done && typeof q.done === "object" ? q.done : {} }))
        .filter(([, v]) => num(v))
        .map(([k, v]) => [k, Math.min(3, num(v))]),
    ),
    seen: !!q.seen,
    strange: { won: num(s.won), n: Math.max(1, num(s.n)) },
    game: begun(q.game),
  };
};
const boot = async () => {
  const was = saved("doctor", save);
  save = tidy(was);
  /* stars that an older app threw away are back, and every star of a newer town stands twice. At once, so that the start page and other devices
     know it, too */
  const before = JSON.stringify(save);
  for (const [id, n] of Object.entries(save.done)) if (isNew(id)) twice(save, id, n);
  if (JSON.stringify(save) !== before || Object.keys(save.done).some((id) => !was.done?.[id]))
    keep("doctor", JSON.stringify(save));
  const odd = games.of(save, "strange");
  if (odd) save.strange.n = Math.max(1, odd.n);
  $("parts").innerHTML = I.WORDS.map(() => "<button></button>").join("");
  [...$("parts").children].forEach((b, i) => ((b as HTMLElement).onclick = () => (wake(), look(i))));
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
    if (mode === "pause") unpause();
    else if (mode === "night" || mode === "day") pause();
    else menu();
    return true;
  },
  doctor: {
    get state() {
      return S;
    },
    get mode() {
      return mode;
    },
    get town() {
      return town;
    },
    get save() {
      return save;
    },
    get who() {
      return who;
    },
    get busy() {
      return !!serving;
    },
    start,
    menu,
    tick,
    choose,
  },
});
void boot();
