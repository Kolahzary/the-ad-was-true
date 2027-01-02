// The judge under the old tree: the finger, what is tried, the verdict, the cards and the list of cases.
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
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import { curve, type G } from "./brush";
import { cases, chapters, type Told } from "./cases";
import type { Mood } from "./people";
import * as R from "./rules";
import { layout, paint, personAt, tallOf, type Film, type View } from "./scene";
import { play, wake, type Sound } from "./sound";
import { equal, sign, tool, type Tool } from "./things";
import { VILLAGE } from "./village";
import {
  about,
  aboutWhom,
  alsoOf,
  askWho,
  both,
  clash,
  itWas,
  linkOf,
  named,
  nameOf,
  or,
  says,
  seen,
  shortOf,
  testOf,
  told,
  two,
  whyGone,
} from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause";
interface Save {
  /** Stars. */
  done: Record<string, number>;
  seen: boolean;
}
let save: Save = { done: {}, seen: false },
  c: Told = cases[0],
  sol = R.solver(c),
  s: R.State = R.begin(c),
  mode: Mode = "menu",
  time = 0,
  /** The test one looks at, and who goes where. */
  test = -1,
  a = 0,
  b = 0,
  /** Whom one has chosen. From hand to hand: the first and the second, as in World. */
  pick = 0,
  bench = 0,
  tip = -1,
  film: Film | null = null,
  did = 0,
  blamed = 0,
  right = false,
  /** Wrong verdicts in this sitting, and whether the light bulb was asked. */
  wrong = 0,
  helped = false,
  /** It has been said that this costs a star. */
  warned = false,
  turn = 0,
  after: (() => void) | null = null,
  wait = 0,
  finger: [number, number] | null = null,
  adT = 0,
  adStep = 0,
  from: string | null = null;
const store = () => keep("judge", JSON.stringify(save)),
  bits = makeBits();

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  view = { w: 1, h: 1, dpr: 1 };
let v: View = layout({ x: 0, y: 60, w: 300, h: 300 }, [74, 74]);
/** How high the panel is. */
let high = 0;
/** Where everybody is going to stand: above the card, once there is one. */
let to = v;
/** In how many rows they stand. It stays so in a case, whatever the box says. */
let rows = 0;
const size = (slide = false) => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  view.dpr = between.dots();
  view.w = innerWidth;
  view.h = innerHeight;
  cv.width = Math.round(view.w * view.dpr);
  cv.height = Math.round(view.h * view.dpr);
  const flat = innerHeight < 540 && innerWidth > innerHeight,
    left = flat ? Math.round(view.w * 0.56) : 0;
  document.body.classList.toggle("flat", flat);
  document.body.style.setProperty("--left", `${left}px`);
  if (mode === "menu") return;
  const top = px("--sat") + (flat ? 6 : mode === "ad" ? 134 : 56),
    low = flat
      ? 4
      : mode === "ad"
        ? 30
        : 8 + Math.max($("panel").offsetHeight, mode === "over" && !$("card").hidden ? $("card").offsetHeight + 8 : 0),
    wide = flat ? left : Math.min(view.w, 720);
  to = layout(
    { x: flat ? 0 : (view.w - wide) / 2, y: top, w: wide, h: view.h - top - low - px("--sab") },
    tallOf(c),
    mode === "play" || mode === "pause" ? rows : 0,
  );
  if (mode === "play") rows = to.rows;
  if (!slide || to.spots.length !== v.spots.length) v = to;
};
const glide = (a: View, b: View, u: number): View => {
  const m = (x: number, y: number) => x + (y - x) * u;
  return {
    area: b.area,
    rows: b.rows,
    k: m(a.k, b.k),
    spots: b.spots.map(([x, y], i) => [m(a.spots[i][0], x), m(a.spots[i][1], y)]),
    stump: { x: m(a.stump.x, b.stump.x), y: m(a.stump.y, b.stump.y), k: m(a.stump.k, b.stump.k) },
  };
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const icons = new Map<string, string>();
const icon = (key: string, draw: (e: G) => void) => {
  if (!icons.has(key)) {
    const k = document.createElement("canvas");
    k.width = k.height = 96;
    const e = k.getContext("2d")!;
    e.translate(48, 48);
    e.scale(2.4, 2.4);
    draw(e);
    icons.set(key, k.toDataURL());
  }
  return `<img alt="" src="${icons.get(key)}">`;
};
const toolOf = (i: number): Tool => (c.tests[i].k === "trait" ? c.tests[i].trait! : (c.tests[i].k as Tool));
const toolIcon = (i: number) => icon(toolOf(i), (e) => tool(e, toolOf(i)));
const outIcon = (i: number, out: string) => {
  const q = c.tests[i];
  if (q.k === "walk" || q.k === "saw") return toolIcon(i);
  return out
    .split("+")
    .map((x) => icon(`${q.trait ?? "word"} ${x}`, (e) => sign(e, q.trait ?? "word", x)))
    .join("");
};
/** What one knows about the two, on cards behind the tests. They cost nothing. */
const links = () => c.hand?.links ?? [];
const linkAt = (i: number) => links()[i - c.tests.length];
const linkIcon = (l: R.Link) =>
  icon(`link ${l.trait} ${l.same}`, (e) => {
    e.save();
    e.translate(-6, 0);
    e.scale(0.8, 0.8);
    sign(
      e,
      l.trait,
      { home: "hill", shoes: "small", hat: "hat", hair: "red", voice: "high", size: "tall" }[l.trait as string]!,
    );
    e.restore();
    equal(e, l.same);
  });
const tends = () => {
  const i = c.tends ? c.who.indexOf(c.tends) : -1;
  return (m: number) => i >= 0 && ((R.folk(m) >> i) & 1) === 1;
};
const isGroup = (i: number) => i >= 0 && i < c.tests.length && (c.tests[i].k === "walk" || c.tests[i].k === "saw");
const left = () => c.tries - s.log.length;
const busy = () => !!film || !!after;
let said = "";
const say = (html: string, list = false) => {
  if (said === html) return;
  $("say").innerHTML = said = html;
  $("say").classList.toggle("list", list);
  $("say").classList.toggle("long", list && !!c.hand);
};
const known = () => {
  const l = links();
  return l.length
    ? `<em>${l.length > 1 ? `${l.map((x) => linkOf(x)[0]).reduce((a, b) => t("{a}, {b}", { a, b }))}.` : linkOf(l[0])[1]}</em>`
    : "";
};
const liars = () =>
  c.lies === "one"
    ? t("Exactly one of them lies.")
    : c.lies === "first"
      ? t("Whoever took it lies, all the others don't.")
      : c.hand
        ? t("Both of the two lie, all the others don't.")
        : t("Whoever did it lies, the others don't.");
const noneLeft = () =>
  c.hand
    ? {
        hid: t("No tries left. Tap who took it, and then who hid it."),
        ate: t("No tries left. Tap who took it, and then who ate it."),
        has: t("No tries left. Tap who took it, and then who has it."),
      }[c.hand.second]
    : t("No tries left. Tap whoever it was.");
/** What stands in the box when nothing is chosen: the case, or what everybody says. */
const plain = () => {
  if (c.says) {
    const l = c.who
      .map((_, i) => (c.says![i] ? `<i><b>${nameOf(c, i)}:</b> ${says(c, i, c.says![i]!)}</i>` : ""))
      .join("");
    say(`${l}<em>${liars()}</em>`, true);
  } else say(`<span>${c.tries && !left() ? noneLeft() : t(c.before)}</span>${known()}`);
};
const strip = () => {
  $("tests").innerHTML = c.tests
    .map((_, i) => {
      const no = R.wont(c, s, i),
        l = s.log.filter((x) => x.t === i).pop(),
        [name] = testOf(c, i);
      return `<button data-t="${i}" aria-label="${name}${l ? `: ${shortOf(c, i, l.out)}` : ""}" class="${i === test ? "on" : ""} ${l ? "done" : no && no !== "tries" ? "gone" : no ? "off" : ""}${tip === i ? " tip" : ""}">${l ? outIcon(i, l.out) : toolIcon(i)}${c.hand && c.tests[i].k !== "word" ? `<u class="n${c.tests[i].on ?? 2}">${figures(c.tests[i].on ?? 2)}</u>` : ""}<span>${l ? `<b>${shortOf(c, i, l.out)}</b>` : name}</span></button>`;
    })
    .join("");
  links().forEach((l, i) => {
    const at = c.tests.length + i;
    $("tests").insertAdjacentHTML(
      "beforeend",
      `<button data-t="${at}" class="link${at === test ? " on" : ""}">${linkIcon(l)}<span>${linkOf(l)[0]}</span></button>`,
    );
  });
  $("tests").dataset.n = `${c.tests.length + links().length}`;
  show("tests", c.tests.length + links().length > 0);
  $("tries").innerHTML = `<i>${t("Tries")}</i><b>${figures(left())}</b>`;
  $("tries").className = left() ? "" : "no";
  const n = R.bits(pick).length,
    need = c.pair || c.hand ? 2 : 1,
    main = $("do") as HTMLButtonElement,
    sit = $("sit") as HTMLButtonElement,
    one = n === 1 ? R.bits(pick)[0] : -1;
  sit.disabled = busy() || !n;
  sit.textContent = n && !(R.folk(pick) & ~bench) ? t("Stand up") : t("Sit down");
  main.classList.toggle("blame", test < 0);
  if (test >= 0) {
    const q = c.tests[test];
    main.disabled = !q || busy() || !!R.wont(c, s, test) || (q.k === "walk" && !a) || (q.k === "saw" && (!a || !b));
    main.textContent = t("Try it");
  } else {
    main.disabled = busy() || n !== need;
    const [x, y] = c.hand && n === 2 ? two(c, pick) : [];
    main.textContent = c.hand
      ? n === 2
        ? t("{a}, then {b}!", { a: x, b: y })
        : askWho(c, !!R.part(pick, 1))
      : c.pair
        ? t("It was these two!")
        : one >= 0
          ? c.who[one] === "you"
            ? t("It was me!")
            : itWas(c, pick)
          : t("Who was it?");
  }
  /* a longer text pushes the people up a little */
  const tall = $("panel").offsetHeight;
  if (mode === "play" && tall > high) {
    high = tall;
    $("say").style.minHeight = `${$("say").offsetHeight}px`;
    size(!still);
  }
  $("sub").textContent = t("Case {n} of {all}", { n: cases.indexOf(c) + 1, all: cases.length });
};
const quiet = () => {
  test = tip = -1;
  a = b = pick = 0;
};

/* ---------- a case ---------- */
const begin = () => {
  sol = R.solver(c);
  s = R.begin(c);
  quiet();
  bench = did = blamed = 0;
  film = null;
  after = null;
  turn = Math.floor(Math.random() * 60);
  bits.clear();
  mode = "play";
  only("hud", "panel");
  $("say").style.minHeight = "";
  high = 1e9;
  rows = 0;
  plain();
  strip();
  /* the box keeps this height, so that nothing jumps */
  $("say").style.minHeight = `${$("say").offsetHeight}px`;
  high = $("panel").offsetHeight;
  size();
};
const again = () => {
  between.tried(c.id);
  begin();
};
const start = (id: string) => {
  wake();
  c = cases.find((x) => x.id === id)!;
  wrong = 0;
  helped = warned = false;
  from = id;
  $("name").textContent = t(c.name);
  begin();
  /* where people talk, the box is full of that: what happened comes first, on a card */
  if (c.says || c === cases[OLD]) intro();
  between.played(`${figures(list.label(id))}, ${t(c.name)}`, id);
};
const card = (html: string, low = false) => {
  const el = $("card");
  el.innerHTML = html;
  el.classList.toggle("low", low);
  show("card", true);
  el.scrollTop = 0;
  (el.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const intro = () => {
  mode = "pause";
  card(
    `<h2>${t(c.name)}</h2><p>${t(c.before)}</p>${c.says ? "" : `<p class="n">${t("First tap who took it, then who hid it. The 1 or 2 on a test says whom it is about, and the blue card what the two have in common.")}</p>`}<button class="go" id="on">${c.says ? t("I'm listening") : t("All right")}</button>`,
    true,
  );
  $("on").onclick = resume;
};
const chooseTest = (at: number) => {
  if (mode !== "play" || busy()) return;
  play("tap");
  const again = test === at;
  quiet();
  if (again) {
    plain();
    strip();
    return;
  }
  test = at;
  const link = linkAt(at);
  if (link) {
    say(
      `<b>${linkOf(link)[0]}</b><span>${linkOf(link)[1]}</span><em>${t("This is sure, and looking costs no try.")}</em>`,
    );
    strip();
    return;
  }
  const no = R.wont(c, s, at),
    also = alsoOf(c, at),
    more = no ? also : [also, aboutWhom(c, at)].filter(Boolean).join(" "),
    [name, what] = testOf(c, at),
    l = s.log.filter((x) => x.t === at),
    gone = no === "gone" || no === "late";
  if (l.length && isGroup(at)) {
    /* what it showed so far */
    const shown = l
      .map((x) =>
        c.tests[at].k === "walk"
          ? t("{names} behind the house: {what}.", { names: both(c, x.a), what: shortOf(c, at, x.out) })
          : t("{names} left, {others} right: {what}.", {
              names: both(c, x.a),
              others: both(c, x.b),
              what: shortOf(c, at, x.out),
            }),
      )
      .join("<br>");
    say(`<b>${name}</b><span>${shown}</span>${no ? "" : `<em>${what}</em>`}`);
  } else
    say(
      `<b>${name}</b><span>${l.length ? seen(c, at, l[0].out) : gone ? whyGone(c, at) : what}</span>${!l.length && !gone && more ? `<em>${more}</em>` : ""}`,
    );
  strip();
};
const choosePerson = (i: number) => {
  if (mode !== "play" || busy()) return;
  play("tap");
  const m = 1 << i;
  tip = -1;
  if (isGroup(test) && !R.wont(c, s, test)) {
    if (c.tests[test].k === "walk") a ^= m;
    else if (a & m) ((a ^= m), (b ^= m));
    else if (b & m) b ^= m;
    else a ^= m;
    strip();
    return;
  }
  test = -1;
  if (c.hand) {
    const x = R.part(pick, 1),
      y = R.part(pick, 2),
      set = (p: number, q: number) => (pick = p | (q ? R.handed(0, R.bits(q)[0]) & ~1 : 0));
    if (x === m) set(0, y);
    else if (y === m) set(x, 0);
    else if (!x) set(m, y);
    else if (!y) set(x, m);
    else set(m, 0);
  } else if (c.pair) {
    pick ^= m;
    if (R.bits(pick).length > 2) pick = m;
  } else pick = pick === m ? 0 : m;
  if (c.hand ? R.folk(pick) & m : pick) {
    const q = c.says?.[i];
    say(
      `<b>${VILLAGE[c.who[i]].job}</b><span>${about(c, i)}</span>${q ? `<em>${t("“{said}”", { said: says(c, i, q) })}</em>` : ""}`,
    );
  } else plain();
  strip();
};
const NOISE = (i: number): Sound => {
  const k = toolOf(i);
  return ["hands", "smell", "voice", "walk", "saw"].includes(k) ? (k as Sound) : "other";
};
const tryIt = () => {
  if (mode !== "play" || busy() || !c.tests[test] || R.wont(c, s, test)) return;
  const at = test,
    n = R.tryIt(c, s, at, a, b, turn, sol, tends()),
    l = n.log[n.log.length - 1];
  film = { t: at, a, b, out: l.out, u: 0 };
  say(`<b>${testOf(c, at)[0]}</b><span>…</span>`);
  after = () => {
    s = n;
    quiet();
    const late = c.tests.find((q, i) => q.until === s.log.length && !s.log.some((x) => x.t === i)),
      then = !left()
        ? c.hand
          ? t("That was the last try. Who were the two?")
          : t("That was the last try. Who was it?")
        : late
          ? late.until === 1
            ? t("And now it rains. The prints are gone.")
            : t("And the child goes to bed.")
          : left() === 1
            ? t("1 try left.")
            : t("{n} tries left.", { n: left() });
    say(`<b>${testOf(c, at)[0]}</b><span>${seen(c, at, l.out)}</span><em>${then}</em>`);
    play("seen");
    strip();
  };
  strip();
  play(NOISE(at));
};
const starsNow = () => Math.max(1, 3 - wrong - (helped ? 1 : 0));
const blame = () => {
  if (mode !== "play" || busy() || R.bits(pick).length !== (c.pair || c.hand ? 2 : 1)) return;
  const r = R.verdict(c, s, pick, turn, sol.all, tends()),
    open = R.guilty(sol.all, s.open);
  blamed = pick;
  right = r.right;
  mode = "over";
  /* now, not after the drum: whoever leaves before that has won too */
  if (r.right) {
    save.done[c.id] = Math.max(save.done[c.id] || 0, starsNow());
    markWon(save, c.id);
    store();
  }
  pick = 0;
  test = tip = -1;
  strip();
  const [x, y] = c.hand ? two(c, blamed) : [];
  say(`<b>${c.hand ? t("{a}, then {b}?", { a: x, b: y }) : t("{name}?", { name: both(c, blamed) })}</b><span>…</span>`);
  play("drum");
  after = () => {
    did = r.did;
    if (r.right) won();
    else lost(!!r.was, open);
  };
  wait = still ? 0 : 0.8;
};
const lost = (was: boolean, open: number[]) => {
  wrong++;
  play("lost");
  between.lost();
  say(`<b>${itWas(c, did)}</b>`);
  const l = open.filter((m) => m !== blamed).map((m) => named(c, m)),
    others = l.length > 3 ? t("{a}, {b} or {n} more", { a: l[0], b: l[1], n: l.length - 2 }) : l.length ? or(l) : "",
    me = !c.hand && c.who[R.bits(blamed)[0]] === "you",
    text = was
      ? `<p>${me ? t("It could have been you, but just as well <b>{others}</b>.", { others }) : t("It could have been {name}, but just as well <b>{others}</b>.", { name: named(c, blamed), others })}</p><p class="n">${t("A guess is always wrong here. Only proof counts, and it can be proved every time.")}</p>`
      : `<p>${clash(c, s, blamed)}</p>${l.length > 1 ? `<p class="n">${t("And it could have been {others}.", { others })}</p>` : ""}`;
  after = () => {
    card(
      `<h2>${itWas(c, did)}</h2>${text}<button class="go" id="ag">${t("Try again")}</button><div class="two"><button id="lv">${t("All cases")}</button></div>`,
      true,
    );
    $("ag").onclick = again;
    $("lv").onclick = menu;
    settle($("card"));
    size(!still);
  };
  wait = still ? 0 : 1.5;
};
/** Why it isn't three stars. */
const why = () =>
  !wrong
    ? t("A hint on the way. At the first go it is three stars.")
    : wrong === 1
      ? helped
        ? t("One wrong verdict and a hint on the way. At the first go it is three stars.")
        : t("One wrong verdict on the way. At the first go it is three stars.")
      : helped
        ? t("{n} wrong verdicts and a hint on the way. At the first go it is three stars.", { n: wrong })
        : t("{n} wrong verdicts on the way. At the first go it is three stars.", { n: wrong });
const won = () => {
  play("won");
  const stars = starsNow();
  for (const i of R.bits((1 << c.who.length) - 1))
    bits.burst(
      v.spots[i][0],
      v.spots[i][1] - 70 * v.k,
      12,
      ["#ffd23f", "#fff", "#e5484d", "#59b7ee", "#7fd06a"],
      190,
      260,
      4,
      1.1,
      2,
    );
  say(`<b>${itWas(c, did)}</b><span>${t("And you can prove it.")}</span>`);
  const i = cases.indexOf(c),
    next = cases.slice(i + 1).find((x) => !save.done[x.id]) ?? cases[i + 1];
  after = () => {
    card(
      `<div class="st big">${starRow(stars)}</div><h2>${c.pair || c.hand ? t("It was them!") : itWas(c, did)}</h2><p>${told(c, did)}</p>${stars < 3 ? `<p class="n">${why()}</p>` : ""}${next ? "" : `<p>${cases.every((x) => save.done[x.id]) ? t("That was the last case. The village has a judge, and the judge has a village.") : t("That was the last case. Some others are still waiting.")}</p>`}<button class="go" id="nx">${next ? t("Next case") : t("All cases")}</button><div class="two"><button id="ag">${t("Again")}</button>${next ? `<button id="lv">${t("All cases")}</button>` : ""}</div>`,
      true,
    );
    $("nx").onclick = () => (next ? start(next.id) : menu());
    $("ag").onclick = () => start(c.id);
    if (next) $("lv").onclick = menu;
    settle($("card"));
    size(!still);
  };
  wait = still ? 0 : 1.7;
};
/** The next good step, or the word that one can't know it any more. */
const hint = () => {
  if (mode !== "play" || busy()) return;
  if (R.guilty(sol.all, s.open).length < 2) {
    play("hint");
    quiet();
    plain();
    say(
      `<span>${c.pair || c.hand ? t("You know enough! It can only be one pair: look at everybody again.") : t("You know enough! It can only be one of them: look at everybody again.")}</span>`,
    );
    strip();
    return;
  }
  const w = sol.ways(s);
  if (!w.length) {
    play("no");
    quiet();
    say(
      `<span>${t("With what is left nobody can be sure any more. A new start costs nothing: the pause button, then “From the start”.")}</span>`,
    );
    strip();
    return;
  }
  if (!helped && !warned) {
    warned = true;
    play("tap");
    quiet();
    say(
      `<span>${t("The light bulb shows a good next test. It costs a star.")}</span><em>${t("Tap it once more if you want it.")}</em>`,
    );
    strip();
    return;
  }
  /* the simplest: as few people as possible to send about */
  const [at, x, y] = [...w].sort((p, q) => R.bits(p[1] | p[2]).length - R.bits(q[1] | q[2]).length)[0];
  helped = true;
  quiet();
  chooseTest(at);
  play("hint");
  a = x;
  b = y;
  tip = at;
  strip();
};
const bend = () => {
  if (mode !== "play" || busy() || !pick) return;
  play("bench");
  const m = R.folk(pick);
  bench = m & ~bench ? bench | m : bench & ~m;
  pick = 0;
  plain();
  strip();
};

/* ---------- the list ---------- */
/** So many cases there were at first. */
const OLD = 21;
const list = levelList(
  chaptersOf(chapters.map((x) => ({ ...x, levels: x.cases }))),
  Object.fromEntries(cases.map((x) => [x.id, x])),
  () => save.done,
  null,
  start,
  {
    word: "Case",
  },
);
const menu = () => {
  after = null;
  film = null;
  mode = "menu";
  only("menu");
  list.paint(from);
  /* who had solved all there were sees that there is more */
  if (cases.slice(0, OLD).every((x) => save.done[x.id]) && !cases.slice(OLD).some((x) => save.done[x.id]))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new cases are waiting!", { n: cases.length - OLD })}<br>`);
  tellUpdated(save, $("chapters"));
};
const rules = () => {
  const l = [
    t("Look at people and tests as long as you like. Only “Try it” costs a try."),
    t("It is somebody else each time. A guess is always wrong, but it can always be proved."),
    t("“Sit down” sends somebody to the bench. That is only a note for yourself."),
  ];
  if (c.pair) l.push(t("Two people did it together."));
  if (c.hand)
    l.push(
      {
        hid: t(
          "Two people: one took it, the other hid it. Tap them in this order. The 1 or 2 on a test says whom it is about.",
        ),
        ate: t(
          "Two people: one took it, the other ate it. Tap them in this order. The 1 or 2 on a test says whom it is about.",
        ),
        has: t(
          "Two people: one took it, the other has it. Tap them in this order. The 1 or 2 on a test says whom it is about.",
        ),
      }[c.hand.second],
    );
  if (c.lies === "one") l.push(t("Exactly one of them lies. That needn't be the one who did it."));
  if (c.lies === "did" && !c.hand) l.push(t("Whoever did it lies. All the others tell the truth."));
  if (c.hand && c.lies && c.lies !== "one") l.push(liars());
  return l.map((x) => `<li>${x}</li>`).join("");
};
/** Also in the middle of a test: it stands still until one goes on. */
const pause = () => {
  if (mode !== "play") return;
  mode = "pause";
  card(
    `<h2>${t(c.name)}</h2><p>${t(c.before)}</p><ul>${rules()}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("From the start")}</button><button id="lv">${t("All cases")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = again;
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const startAd = () => {
  c = cases[0];
  sol = R.solver(c);
  s = R.begin(c);
  quiet();
  bench = did = 0;
  film = null;
  after = null;
  mode = "ad";
  only("ad");
  size();
  adT = adStep = 0;
  finger = null;
  $("cap").textContent = t("Only 1% can JUDGE this!");
};
const adTick = (dt: number) => {
  adT += dt;
  const [x, y] = v.spots[1];
  if (adStep === 0) {
    const e = Math.min(1, Math.max(0, (adT - 1.2) / 0.9)),
      k = e * e * (3 - 2 * e);
    finger = adT > 1 ? [view.w * 0.5 + (x - view.w * 0.5) * k, view.h + 20 + (y - 30 * v.k - view.h - 20) * k] : null;
    if (adT > 1.2) $("cap").textContent = t("HE looks guilty! EASY!");
    if (adT > 2.8) {
      adStep = 1;
      adT = 0;
      finger = null;
      did = 1;
      play("honk");
      $("cap").textContent = t("WROOONG! Honk!");
      bits.burst(v.spots[0][0], v.spots[0][1] - 60 * v.k, 20, ["#fff", "#ffd23f"], 180, 240, 4, 1, 2);
    }
  } else if (adT > 2.6) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  after = null;
  finger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. You are the new judge, and nobody here wins by looking for a guilty face. Find the one clever test, and prove it.")}</p><button class="go" id="st">${t("Sit down under the tree")}</button><div class="two"><button id="lv">${t("All cases")}</button></div>`,
  );
  $("st").onclick = () => start(cases[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
cv.addEventListener("click", (e) => {
  wake();
  if (film) {
    if (mode !== "pause") film.u = 1;
    return;
  }
  if (mode === "over" && after) {
    wait = 0;
    return;
  }
  if (mode !== "play") return;
  const i = personAt(v, e.clientX, e.clientY);
  if (i >= 0) return choosePerson(i);
  quiet();
  plain();
  strip();
});
$("tests").onclick = (e) => {
  wake();
  const el = (e.target as HTMLElement).closest("button");
  if (el) chooseTest(+el.dataset.t!);
};
$("do").onclick = () => {
  wake();
  if (test >= 0) tryIt();
  else blame();
};
$("sit").onclick = () => {
  wake();
  bend();
};
$("hint").onclick = () => {
  wake();
  hint();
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
    else if (mode === "over") menu();
    return;
  }
  if (mode !== "play" || busy()) return;
  const n = +e.key;
  if (n >= 1 && n <= c.who.length) choosePerson(n - 1);
  else if (e.key.startsWith("Arrow") && c.tests.length + links().length) {
    const up = e.key === "ArrowRight" || e.key === "ArrowDown",
      l = c.tests.length + links().length;
    chooseTest(test < 0 ? (up ? 0 : l - 1) : (test + (up ? 1 : l - 1)) % l);
  } else if (e.key === "s") bend();
  else if (e.key === "h") hint();
  else return;
  e.preventDefault();
});
addEventListener("resize", () => {
  rows = 0;
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const mood = (i: number): Mood => {
  if (mode === "over" && !did && (R.folk(blamed) >> i) & 1) return "worried";
  if (!did) return film ? "worried" : "calm";
  const it = (R.folk(did) >> i) & 1;
  /* about whose something is: whoever gets it back is glad, and the other one who wanted it isn't */
  if (c.say && mode !== "ad") return it ? "glad" : c.who.length === 2 || (blamed >> i) & 1 ? "worried" : "calm";
  if (it) return mode === "ad" ? "glad" : "caught";
  return right || !((R.folk(blamed) >> i) & 1) ? "glad" : "worried";
};
const tick = (dt: number) => {
  const stopped = mode === "pause" && busy();
  if (!stopped) time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (film && !stopped) {
    film.u += still ? 1 : dt / 2.3;
    if (film.u >= 1) {
      film = null;
      const f = after;
      after = null;
      f?.();
    }
  } else if (after && !stopped) {
    wait -= dt;
    if (wait <= 0) {
      const f = after;
      after = null;
      f();
    }
  }
  if (v !== to) {
    v = glide(v, to, Math.min(1, dt * 9));
    if (Math.abs(v.k - to.k) < 0.004 && Math.abs(v.spots[0][1] - to.spots[0][1]) < 0.5) v = to;
  }
  g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  paint(
    g,
    view.w,
    view.h,
    { c, time, mood, bench, pick, test: mode === "play" ? test : -1, a, b, film, did, quiet: mode === "ad" },
    v,
  );
  bits.draw(g, dt);
  if (mode === "ad" && finger) {
    g.save();
    g.translate(finger[0], finger[1]);
    g.rotate(-0.35);
    g.scale(1.2, 1.2);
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
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  judge: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get c() {
      return c;
    },
    get s() {
      return s;
    },
    get busy() {
      return busy();
    },
    get did() {
      return did;
    },
    get said() {
      return $("say").textContent;
    },
    cases,
    start,
    menu,
    tick,
    hint,
    spot: (i: number) => [v.spots[i][0], v.spots[i][1] - 30 * v.k],
    ways: () => sol.ways(s),
    open: () => R.guilty(sol.all, s.open),
    R,
  },
});
save = saved("judge", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
