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
  both,
  clash,
  count,
  didIt,
  linkOf,
  nameOf,
  NOT_NOW,
  says,
  seen,
  shortOf,
  testOf,
  two,
  whyGone,
  cap,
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
const toolOf = (t: number): Tool => (c.tests[t].k === "trait" ? c.tests[t].trait! : (c.tests[t].k as Tool));
const toolIcon = (t: number) => icon(toolOf(t), (e) => tool(e, toolOf(t)));
const outIcon = (t: number, out: string) => {
  const q = c.tests[t];
  if (q.k === "walk" || q.k === "saw") return toolIcon(t);
  return out
    .split("+")
    .map((x) => icon(`${q.trait ?? "word"} ${x}`, (e) => sign(e, q.trait ?? "word", x)))
    .join("");
};
/** What one knows about the two, on cards behind the tests. They cost nothing. */
const links = () => c.hand?.links ?? [];
const linkAt = (t: number) => links()[t - c.tests.length];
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
const isGroup = (t: number) => t >= 0 && t < c.tests.length && (c.tests[t].k === "walk" || c.tests[t].k === "saw");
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
  return l.length ? `<em>${l.length > 1 ? `${l.map((x) => linkOf(x)[0]).join(", ")}.` : linkOf(l[0])[1]}</em>` : "";
};
const liars = () =>
  c.lies === "one"
    ? "Exactly one of them lies."
    : c.lies === "first"
      ? `Whoever ${c.hand!.verbs[0]} lies, all the others don't.`
      : c.hand
        ? "Both of the two lie, all the others don't."
        : "Whoever did it lies, the others don't.";
/** What stands in the box when nothing is chosen: the case, or what everybody says. */
const plain = () => {
  if (c.says) {
    const l = c.who
      .map((_, i) => (c.says![i] ? `<i><b>${nameOf(c, i)}:</b> ${says(c, i, c.says![i]!)}</i>` : ""))
      .join("");
    say(`${l}<em>${liars()}</em>`, true);
  } else if (c.tries && !left())
    say(
      c.hand
        ? `<span>No tries left. Tap who ${c.hand.verbs[0]}, and then who ${c.hand.verbs[1]}.</span>${known()}`
        : `<span>No tries left. Tap whoever it was.</span>`,
    );
  else say(`<span>${c.before}</span>${known()}`);
};
const strip = () => {
  $("tests").innerHTML = c.tests
    .map((_, t) => {
      const no = R.wont(c, s, t),
        l = s.log.filter((x) => x.t === t).pop(),
        [name] = testOf(c, t);
      return `<button data-t="${t}" aria-label="${name}${l ? `: ${shortOf(c, t, l.out)}` : ""}" class="${t === test ? "on" : ""} ${l ? "done" : no && no !== "tries" ? "gone" : no ? "off" : ""}${tip === t ? " tip" : ""}">${l ? outIcon(t, l.out) : toolIcon(t)}${c.hand && c.tests[t].k !== "word" ? `<u class="n${c.tests[t].on ?? 2}">${c.tests[t].on ?? 2}</u>` : ""}<span>${name}${l ? `<b>${shortOf(c, t, l.out)}</b>` : ""}</span></button>`;
    })
    .join("");
  links().forEach((l, i) => {
    const t = c.tests.length + i;
    $("tests").insertAdjacentHTML(
      "beforeend",
      `<button data-t="${t}" class="link${t === test ? " on" : ""}">${linkIcon(l)}<span>${linkOf(l)[0]}</span></button>`,
    );
  });
  $("tests").dataset.n = `${c.tests.length + links().length}`;
  show("tests", c.tests.length + links().length > 0);
  $("tries").innerHTML = `<i>Tries</i><b>${left()}</b>`;
  $("tries").className = left() ? "" : "no";
  const n = R.bits(pick).length,
    need = c.pair || c.hand ? 2 : 1,
    main = $("do") as HTMLButtonElement,
    sit = $("sit") as HTMLButtonElement,
    one = n === 1 ? R.bits(pick)[0] : -1;
  sit.disabled = busy() || !n;
  sit.textContent = n && !(R.folk(pick) & ~bench) ? "Stand up" : "Sit down";
  main.classList.toggle("blame", test < 0);
  if (test >= 0) {
    const q = c.tests[test];
    main.disabled = !q || busy() || !!R.wont(c, s, test) || (q.k === "walk" && !a) || (q.k === "saw" && (!a || !b));
    main.textContent = "Try it";
  } else {
    main.disabled = busy() || n !== need;
    main.textContent = c.hand
      ? n === 2
        ? `${two(c, pick).join(", then ")}!`
        : `Who ${c.hand.verbs[R.part(pick, 1) ? 1 : 0]}?`
      : c.pair
        ? "It was these two!"
        : one >= 0
          ? c.who[one] === "you"
            ? "It was me!"
            : c.say
              ? c.say.replace("NAME", nameOf(c, one))
              : `It was ${nameOf(c, one)}!`
          : "Who was it?";
  }
  /* a longer text pushes the people up a little */
  const tall = $("panel").offsetHeight;
  if (mode === "play" && tall > high) {
    high = tall;
    $("say").style.minHeight = `${$("say").offsetHeight}px`;
    size(!still);
  }
  $("sub").textContent = `Case ${cases.indexOf(c) + 1} of ${cases.length}`;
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
  $("name").textContent = c.name;
  begin();
  /* where people talk, the box is full of that: what happened comes first, on a card */
  if (c.says || c === cases[OLD]) intro();
  between.played(`${list.label(id)}, ${c.name}`, id);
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
    `<h2>${c.name}</h2><p>${c.before}</p>${c.says ? "" : `<p class="n">First tap who took it, then who hid it. The 1 or 2 on a test says whom it is about, and the blue card what the two have in common.</p>`}<button class="go" id="on">${c.says ? "I'm listening" : "All right"}</button>`,
    true,
  );
  $("on").onclick = resume;
};
const chooseTest = (t: number) => {
  if (mode !== "play" || busy()) return;
  play("tap");
  const again = test === t;
  quiet();
  if (again) {
    plain();
    strip();
    return;
  }
  test = t;
  const link = linkAt(t);
  if (link) {
    say(`<b>${linkOf(link)[0]}</b><span>${linkOf(link)[1]}</span><em>This is sure, and looking costs no try.</em>`);
    strip();
    return;
  }
  const also = !R.wont(c, s, t) ? [alsoOf(c, t), aboutWhom(c, t)].filter(Boolean).join(" ") : "";
  const [name, what] = testOf(c, t),
    no = R.wont(c, s, t),
    l = s.log.filter((x) => x.t === t),
    gone = no === "gone" || no === "late";
  if (l.length && isGroup(t)) {
    /* what it showed so far */
    const told = l
      .map((x) =>
        c.tests[t].k === "walk"
          ? `${both(c, x.a)} behind the house: ${shortOf(c, t, x.out)}.`
          : `${both(c, x.a)} left, ${both(c, x.b)} right: ${shortOf(c, t, x.out)}.`,
      )
      .join("<br>");
    say(`<b>${name}</b><span>${told}</span>${no ? "" : `<em>${what}</em>`}`);
  } else
    say(
      `<b>${name}</b><span>${l.length ? seen(c, t, l[0].out) : gone ? `${NOT_NOW[no]}${whyGone(c, s, t)}` : what}</span>${!l.length && !gone && (also || alsoOf(c, t)) ? `<em>${also || alsoOf(c, t)}</em>` : ""}`,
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
      `<b>${c.who[i] === "you" ? "You" : nameOf(c, i)}, ${VILLAGE[c.who[i]].job}</b><span>${about(c, i)}</span>${q ? `<em>“${says(c, i, q)}”</em>` : ""}`,
    );
  } else plain();
  strip();
};
const NOISE = (t: number): Sound => {
  const k = toolOf(t);
  return ["hands", "smell", "voice", "walk", "saw"].includes(k) ? (k as Sound) : "other";
};
const tryIt = () => {
  if (mode !== "play" || busy() || !c.tests[test] || R.wont(c, s, test)) return;
  const t = test,
    n = R.tryIt(c, s, t, a, b, turn, sol, tends()),
    l = n.log[n.log.length - 1];
  film = { t, a, b, out: l.out, u: 0 };
  say(`<b>${testOf(c, t)[0]}</b><span>…</span>`);
  after = () => {
    s = n;
    quiet();
    const rain = left() && c.tests.some((q, i) => q.until === s.log.length && !s.log.some((x) => x.t === i)),
      late = c.tests.find((q, i) => q.until === s.log.length && !s.log.some((x) => x.t === i));
    say(
      `<b>${testOf(c, t)[0]}</b><span>${seen(c, t, l.out)}</span><em>${rain ? (late!.until === 1 ? "And now it rains. The prints are gone." : "And the child goes to bed.") : left() ? `${count(left())} left.` : c.hand ? "That was the last try. Who were the two?" : "That was the last try. Who was it?"}</em>`,
    );
    play("seen");
    strip();
  };
  strip();
  play(NOISE(t));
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
  say(`<b>${c.hand ? two(c, blamed).join(", then ") : both(c, blamed)}?</b><span>…</span>`);
  play("drum");
  after = () => {
    did = r.did;
    if (r.right) won();
    else lost(!!r.was, open);
  };
  wait = still ? 0 : 0.8;
};
const itWas = (m: number) =>
  c.hand ? `${didIt(c, m, true)}!` : c.say && !c.pair ? c.say.replace("NAME", both(c, m)) : `It was ${named(m)}!`;
const named = (m: number) => (c.hand ? two(c, m).join(" → ") : c.who[R.bits(m)[0]] === "you" ? "you" : both(c, m));
const lost = (was: boolean, open: number[]) => {
  wrong++;
  play("lost");
  between.lost();
  say(`<b>${itWas(did)}</b>`);
  const l = open.filter((m) => m !== blamed).map((m) => named(m)),
    or = l.length > 3 ? `${l.slice(0, 2).join(", ")} or ${l.length - 2} more` : l.join(" or "),
    text = was
      ? `<p>It could have been ${named(blamed)}, but just as well <b>${or}</b>.</p><p class="n">A guess is always wrong here. Only proof counts, and it can be proved every time.</p>`
      : `<p>${clash(c, s, blamed)}</p>${l.length > 1 ? `<p class="n">And it could have been ${or}.</p>` : ""}`;
  after = () => {
    card(
      `<h2>${itWas(did)}</h2>${text}<button class="go" id="ag">Try again</button><div class="two"><button id="lv">All cases</button></div>`,
      true,
    );
    $("ag").onclick = again;
    $("lv").onclick = menu;
    settle($("card"));
    size(!still);
  };
  wait = still ? 0 : 1.5;
};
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
  say(`<b>${itWas(did)}</b><span>And you can prove it.</span>`);
  const i = cases.indexOf(c),
    next = cases.slice(i + 1).find((x) => !save.done[x.id]) ?? cases[i + 1];
  after = () => {
    card(
      `<div class="st big">${starRow(stars)}</div><h2>${c.who[R.bits(did)[0]] === "you" ? "It was you!" : c.pair || c.hand ? "It was them!" : itWas(did)}</h2><p>${told()}</p>${stars < 3 ? `<p class="n">${wrong ? `${wrong === 1 ? "One wrong verdict" : `${wrong} wrong verdicts`}${helped ? " and a hint" : ""}` : "A hint"} on the way. At the first go it is three stars.</p>` : ""}${next ? "" : `<p>${cases.every((x) => save.done[x.id]) ? "That was the last case. The village has a judge, and the judge has a village." : "That was the last case. Some others are still waiting."}</p>`}<button class="go" id="nx">${next ? "Next case" : "All cases"}</button><div class="two"><button id="ag">Again</button>${next ? `<button id="lv">All cases</button>` : ""}</div>`,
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
const told = () => {
  if (c.hand) {
    const [x, y] = two(c, did);
    return c.after.replace("NAME", cap(x)).replace("OTHER", y);
  }
  const n = c.who[R.bits(did)[0]] === "you" ? "You" : both(c, did),
    t = c.after.replace("NAME", n);
  return n === "You" ? t.replace("You was", "You were") : t;
};
/** The next good step, or the word that one can't know it any more. */
const hint = () => {
  if (mode !== "play" || busy()) return;
  if (R.guilty(sol.all, s.open).length < 2) {
    play("hint");
    quiet();
    plain();
    say(
      `<span>You know enough! It can only be one ${c.pair || c.hand ? "pair" : "of them"}: look at everybody again.</span>`,
    );
    strip();
    return;
  }
  const w = sol.ways(s);
  if (!w.length) {
    play("no");
    quiet();
    say(
      `<span>With what is left nobody can be sure any more. A new start costs nothing: the pause button, then “From the start”.</span>`,
    );
    strip();
    return;
  }
  if (!helped && !warned) {
    warned = true;
    play("tap");
    quiet();
    say(
      `<span>The light bulb shows a good next test. It costs a star.</span><em>Tap it once more if you want it.</em>`,
    );
    strip();
    return;
  }
  /* the simplest: as few people as possible to send about */
  const [t, x, y] = [...w].sort((p, q) => R.bits(p[1] | p[2]).length - R.bits(q[1] | q[2]).length)[0];
  helped = true;
  quiet();
  chooseTest(t);
  play("hint");
  a = x;
  b = y;
  tip = t;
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
    $("total").insertAdjacentHTML("afterbegin", `${cases.length - OLD} new cases are waiting!<br>`);
  tellUpdated(save, $("chapters"));
};
const rules = () => {
  const l = [
    "Look at people and tests as long as you like. Only “Try it” costs a try.",
    "It is somebody else each time. A guess is always wrong, but it can always be proved.",
    "“Sit down” sends somebody to the bench. That is only a note for yourself.",
  ];
  if (c.pair) l.push("Two people did it together.");
  if (c.hand)
    l.push(
      `Two people: one ${c.hand.verbs[0]}, the other ${c.hand.verbs[1]}. Tap them in this order. The 1 or 2 on a test says whom it is about.`,
    );
  if (c.lies === "one") l.push("Exactly one of them lies. That needn't be the one who did it.");
  if (c.lies === "did" && !c.hand) l.push("Whoever did it lies. All the others tell the truth.");
  if (c.hand && c.lies && c.lies !== "one") l.push(liars());
  return l.map((t) => `<li>${t}</li>`).join("");
};
/** Also in the middle of a test: it stands still until one goes on. */
const pause = () => {
  if (mode !== "play") return;
  mode = "pause";
  card(
    `<h2>${c.name}</h2><p>${c.before}</p><ul>${rules()}</ul><button class="go" id="on">Go on</button><div class="two"><button id="ag">From the start</button><button id="lv">All cases</button><button data-all>All games</button></div>`,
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
  $("cap").textContent = "Only 1% can JUDGE this!";
};
const adTick = (dt: number) => {
  adT += dt;
  const [x, y] = v.spots[1];
  if (adStep === 0) {
    const e = Math.min(1, Math.max(0, (adT - 1.2) / 0.9)),
      k = e * e * (3 - 2 * e);
    finger = adT > 1 ? [view.w * 0.5 + (x - view.w * 0.5) * k, view.h + 20 + (y - 30 * v.k - view.h - 20) * k] : null;
    if (adT > 1.2) $("cap").textContent = "HE looks guilty! EASY!";
    if (adT > 2.8) {
      adStep = 1;
      adT = 0;
      finger = null;
      did = 1;
      play("honk");
      $("cap").textContent = "WROOONG! Honk!";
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
    `<h2>Your turn</h2><p>This is the real game, not a video of one. You are the new judge, and nobody here wins by looking for a guilty face. Find the one clever test, and prove it.</p><button class="go" id="st">Sit down under the tree</button><div class="two"><button id="lv">All cases</button></div>`,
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
