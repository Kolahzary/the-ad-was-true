// Quiet nights at sea: fingers, the week on the screen, cards and the menu. The rules are in rules.ts, the weeks in weeks.ts, the drawing in ship.ts.
import {
  $,
  chaptersOf,
  clamp,
  figures,
  fonts,
  frames,
  keep,
  levelList,
  saved,
  settle,
  show,
  starRow,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import * as R from "./rules";
import { HOT, NOISE, WET } from "./rules";
import type { Now, Past, Week } from "./rules";
import * as S from "./ship";
import { air, play, wake } from "./sound";
import { chapters, weeks } from "./weeks";

/* ---------- state ---------- */
type Mode = "ad" | "menu" | "plan" | "night" | "day" | "over" | "pause";
/** The name of the save. It is in the saves of everybody who plays, so it stays. */
const KEY = "ship";
let save: {
  done: Record<string, number>;
  as?: Record<string, string>;
  /** Has seen the fake ad. */
  seen?: boolean;
  /** Weeks that somebody left in the middle: every evening so far as a word. The one played last stands at the end. */
  left?: Record<string, string>;
} = { done: {} };
let week: Week = weeks[0],
  now: Now = R.begin(week),
  mode: Mode = "menu",
  /** The mode that goes on after a pause. */
  paused: Mode = "plan",
  /** The bed of everybody: cabin * 2, and 1 more for the one on the right. Tonight's plan, and how the evening began. */
  beds: number[] = [],
  before: number[] = [],
  /** The evenings that are over, to go back to. */
  past: Past[] = [],
  /** What is mended tonight: for this night, and for the whole week. As bits. */
  cheap = 0,
  good = 0,
  /** Who has other work tomorrow than earning. As bits. */
  jobs = 0,
  why: number[] = [],
  lie: [number, number][] = [],
  held: { p: number; x: number; y: number; dx: number; dy: number; sx: number; sy: number; id: number } | null = null,
  picked = -1,
  T = 0,
  fast = 1,
  time = 0,
  /** Hearts that are gone on the screen: a night takes them one by one. */
  paid = 0,
  /** Said by a tap, until something changes. */
  note = "",
  /** Many words, and what is said when there is no room for them. */
  less = ["", ""],
  moved = false,
  /** What everybody brings home this morning. */
  gets: number[] | null = null;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const cabinsOf = (b: number[]) => b.map((x) => x >> 1),
  nameOf = (p: number) => t(S.CREW[week.people[p].who].name),
  look = () => {
    why = week.people.map((_, p) => R.wakes(week, now.d, cabinsOf(beds), now.whole | cheap | good, p));
  },
  /** Who of these mends by hand, as bits. */
  menders = (these: number) => week.people.reduce((x, p, i) => (p.hand ? x | (these & (1 << i)) : x), 0),
  /** The other work that really gets done: nobody mends by hand as long as nothing is chosen for it. */
  doing = (c = cheap) => (c ? jobs : jobs & ~menders(jobs)),
  /** How it is tomorrow, if nothing changes. */
  then = () => R.sleep(week, now, cabinsOf(beds), cheap, good, doing());

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
let v: S.View;
/** As high as the panel was when the ship was fitted above it. */
let fitted = 0;
const size = () => {
  const dots = Math.min(between.dots(), 2.5),
    [w, h] = [innerWidth, innerHeight].map((n) => Math.floor(n * dots));
  /* setting it wipes the picture, so only when it is another size */
  if (cv.width !== w || cv.height !== h) [cv.width, cv.height] = [w, h];
  /* in the ad the words stand above and the two offers below */
  const show = week === SHOW,
    high = show ? 112 : $("days").getBoundingClientRect().bottom || 104,
    low = show ? 156 : $("panel").offsetHeight || 122;
  v = S.fit(week.beds.length, innerWidth, innerHeight, high + 4, low, dots);
  fitted = low;
};
/** Many words get smaller, so that the panel doesn't grow over the ship, but never too small to read: then the shorter ones are said, and the
    signs on the beds and in the calendar say the rest. When even that isn't enough, the ship makes room. */
const fitWords = () => {
  const e = $("say"),
    low = () => $("panel").offsetHeight;
  e.style.fontSize = "";
  if (!low()) return;
  const style = getComputedStyle(e),
    room = parseFloat(style.minHeight),
    full = parseFloat(style.fontSize),
    over = () => e.offsetHeight > room + 0.5,
    shrink = () => {
      for (let n = full; over() && n > 14;) e.style.fontSize = `${(n -= 0.5)}px`;
    };
  shrink();
  if (over() && note && note === less[0]) {
    e.textContent = less[1];
    e.style.fontSize = "";
    shrink();
  }
  if (fitted && low() !== fitted) size();
};
/** Who can't sleep tonight, in whole sentences. */
const LINES: Record<number, [string, string, string]> = {
  [HOT]: ["{name} is too hot.", "{a} and {b} are too hot.", "{n} people are too hot."],
  [WET]: ["{name} gets wet.", "{a} and {b} get wet.", "{n} people get wet."],
  [NOISE]: [
    "{name} can't sleep: {loud} snores.",
    "{a} and {b} can't sleep: {loud} snores.",
    "{n} people can't sleep: {loud} snores.",
  ],
};
/** Who snores in the cabin of this one. */
const loud = (p: number) =>
  week.people.findIndex((one, q) => one.snores && q !== p && !R.gone(week, q, now.d) && beds[q] >> 1 === beds[p] >> 1);
/** What this day brings, in sentences: who comes, who goes, what breaks. */
const news = (d: number) =>
  [
    ...week.people.flatMap((p, i) => [
      ...(d && p.comes === d ? [t("{name} comes aboard.", { name: nameOf(i) })] : []),
      ...(p.leaves === d ? [t("{name} goes ashore.", { name: nameOf(i) })] : []),
    ]),
    ...week.people.flatMap((p, i) =>
      p.need && R.exam(week, i) === d ? [t("{name} has an exam.", { name: nameOf(i) })] : [],
    ),
    ...week.faults.flatMap((f) =>
      d && f.from === d ? [t(f.kind === HOT ? "A fan breaks." : "A porthole breaks.")] : [],
    ),
  ].join(" ");
/** Who lies in this bed tonight, or -1. */
const inBed = (bed: number, from = beds) => from.findIndex((b, p) => b === bed && !R.gone(week, p, now.d));
/** For whom this bed is kept, or -1. */
const keptFor = (bed: number) => beds.findIndex((b, p) => b === bed && now.d < (week.people[p].comes ?? 0));
const itIsKept = (p: number) =>
  t("This bed is kept: {name} comes on {day}.", { name: nameOf(p), day: t(DAYS[week.people[p].comes!]) });
const tonight = () => {
  const awake = why.flatMap((k, p) => (k === NOISE ? [loud(p)] : [])),
    /* two who snore keep different people awake: a sentence for each */
    reasons: [number, number][] = [
      [HOT, -1],
      [WET, -1],
      ...[...new Set(awake)].map((q): [number, number] => [NOISE, q]),
    ];
  const lines = reasons.flatMap(([kind, by]) => {
    const [one, two, more] = LINES[kind],
      who = why.flatMap((k, p) => (k === kind && (by < 0 || loud(p) === by) ? [nameOf(p)] : []));
    if (!who.length) return [];
    return [
      t(who.length === 1 ? one : who.length === 2 ? two : more, {
        name: who[0],
        a: who[0],
        b: who[1] ?? "",
        n: who.length,
        loud: by < 0 ? "" : nameOf(by),
      }),
    ];
  });
  for (const [p, n] of then().left.entries())
    /* said as soon as it is too late, so that nobody has to count */
    if (n > R.exam(week, p) - now.d - 1 && !R.away(week, p, now.d))
      lines.push(
        t(
          R.choice(week)
            ? now.left[p] > R.exam(week, p) - now.d
              ? "{name} can't learn enough for the exam any more."
              : "If {name} doesn't learn tomorrow, the exam is lost."
            : now.left[p] > R.exam(week, p) - now.d
              ? "There are too few good nights left for {name}'s exam."
              : "Then there are too few good nights left for {name}'s exam.",
          { name: nameOf(p) },
        ),
      );
  if (then().over === "poor") lines.push(t("No money left for the soup."));
  if (lines.length) return lines.join(" ");
  /* one evening before it has to be: whoever waits for that passes the exam, but then the coins are missing in the end */
  const late = R.choice(week)
    ? now.left.findIndex(
        (n, p) => n && !((jobs >> p) & 1) && n === R.exam(week, p) - now.d - 1 && R.able(week, now).includes(p),
      )
    : -1;
  return [
    t("Everybody will sleep well tonight."),
    late < 0
      ? ""
      : t("The longer {name} waits with learning, the later the {n} coins a day come.", {
          name: nameOf(late),
          n: R.wage(week, late, 0),
        }),
  ]
    .filter(Boolean)
    .join(" ");
};
/** What the coins are for. Said once without being asked, on the first evening with a purse. */
const wages = () => t("Whoever sleeps well earns a coin, and the soup costs {n} a day.", { n: week.mend!.soup }),
  living = () => (week === weeks.find((w) => w.mend) ? ` ${wages()}` : "");
const paint = () => {
  const risk = mode === "plan" ? why.filter(Boolean).length : 0,
    left = week.bad + 1 - paid;
  $("hearts").innerHTML = Array.from(
    { length: week.bad + 1 },
    (_, i) => `<span class="${i >= left ? "gone" : i >= left - risk ? "risk" : ""}">${S.ICON.heart}</span>`,
  ).join("");
  $("hearts").setAttribute("aria-label", t("{n} of {all} hearts left", { n: Math.max(0, left), all: week.bad + 1 }));
  $("days").innerHTML =
    week.nights
      .map(
        (n, i) =>
          `<button class="${i === now.d ? "now" : i < now.d ? "past" : ""}"><b>${t(S.SHORT[i])}</b><span>${S.nightIcons(n)}</span><i>${S.dayIcons(week, i)}</i></button>`,
      )
      .join("") +
    `<button aria-label="${t("The harbour")}"><span class="end">${S.ICON.anchor}</span><i>${S.dayIcons(week, week.nights.length)}</i></button>`;
  $("say").textContent =
    mode === "night" || mode === "day"
      ? note
      : note || (moved || now.d || past.length ? tonight() : `${tonight()} ${t(week.first ?? "")}${living()}`);
  ($("sleep") as HTMLButtonElement).disabled = mode !== "plan";
  $("undo").style.visibility = mode === "plan" && (past.length || changed()) ? "" : "hidden";
  shop();
  fitWords();
};
/** What is broken: upstairs, in the middle, below. */
const FANS = ["Fan upstairs", "Fan in the middle", "Fan below"],
  PORTHOLES = ["Porthole upstairs", "Porthole in the middle", "Porthole below"];
/** The purse, and both prices for everything that is broken and matters tonight. */
const shop = () => {
  show("purse", !!week.mend);
  show("shop", !!week.mend);
  document.body.classList.toggle("money", !!week.mend);
  document.body.classList.toggle("tall", !!week.mend && week.beds.length > 2);
  if (!week.mend) return;
  const later = mode === "plan" ? then().purse : Math.max(0, now.purse),
    has = mode === "plan" ? now.purse - R.price(week, cheap, good, doing()) : later,
    on = R.broken(week, now),
    some = week.faults.flatMap((_, i) => ((on >> i) & 1 ? [i] : [])),
    /* one thing costs nothing: the one that is chosen, or any as long as none is */
    byHand = (i: number) => menders(jobs) && (!cheap || (cheap & -cheap) === 1 << i);
  $("purse").innerHTML =
    `${S.ICON.coin}<b>${figures(has)}</b>${mode === "plan" ? `<span>→</span><b class="${later < 0 ? "none" : ""}">${figures(Math.max(0, later))}</b>` : ""}`;
  $("purse").setAttribute(
    "aria-label",
    mode === "plan"
      ? t("{n} coins now, {m} tomorrow after the soup", { n: has, m: Math.max(0, later) })
      : t("{n} coins", { n: has }),
  );
  const others = R.able(week, now).filter((p) => some.length || !week.people[p].hand);
  document.body.classList.toggle("crowded", some.length > 1 && others.length > 0);
  document.body.classList.toggle("packed", some.length > 1 && others.length > 1);
  $("shop").innerHTML =
    some
      .map((i) => {
        const { kind, cabin } = week.faults[i],
          fan = kind === HOT,
          one = (what: number, price: number, name: string, holds: string, best: number) => {
            const is = (what >> i) & 1,
              [c, b] = best ? [cheap & ~(1 << i), good | (1 << i)] : [cheap | (1 << i), good & ~(1 << i)],
              free = is || R.price(week, c, b, doing(c)) <= now.purse;
            return `<button data-i="${i}" data-good="${best}" aria-pressed="${!!is}" class="${is ? "on" : free ? "" : "dear"}"${mode === "plan" ? "" : " disabled"}><b>${name}<i>${S.ICON.coin}${figures(price)}</i></b>${holds}</button>`;
          };
        return `<div><h3>${t((fan ? FANS : PORTHOLES)[cabin && (cabin === week.beds.length - 1 ? 2 : 1)])}</h3><div>${one(cheap, byHand(i) ? 0 : week.mend!.cheap, t(fan ? "String" : "Gum"), t("tonight"), 0)}${one(good, week.mend!.good, t("New"), t("all week"), 1)}</div></div>`;
      })
      .join("") || `<p>${t("Nothing to mend tonight.")}</p>`;
  for (const p of others) {
    const is = (jobs >> p) & 1,
      { hand } = week.people[p];
    $("shop").innerHTML +=
      `<div class="work"><h3>${nameOf(p)}</h3><div><button data-p="${p}" aria-pressed="${!!is}" class="${is ? "on" : ""}"${mode === "plan" ? "" : " disabled"}><b>${t(hand ? "Mend" : "Learn")}<i>${hand ? S.ICON.wrench : S.ICON.book}</i></b>${t("no coin")}</button></div></div>`;
  }
};
/** Other work tomorrow, or earning after all. */
const work = (p: number) => {
  if (mode !== "plan") return;
  jobs ^= 1 << p;
  note = "";
  moved = true;
  const on = (jobs >> p) & 1;
  if (week.people[p].hand) {
    const open = R.broken(week, now) & ~good;
    /* with one thing to mend there is nothing to ask. Without the hands there may not be enough coins for it any more */
    if (on && !cheap && R.count(open) === 1) cheap = open;
    else if (!on && R.price(week, cheap, good, doing()) > now.purse) cheap = 0;
  }
  play(on ? "buy" : "undo");
  look();
  if (on && week.people[p].hand && !cheap) note = t("What should {name} mend? Tap gum or string.", { name: nameOf(p) });
  paint();
};
const buy = (i: number, best: boolean) => {
  if (mode !== "plan") return;
  const bit = 1 << i,
    had = best ? good & bit : cheap & bit,
    c = cheap & ~bit,
    b = good & ~bit,
    [nc, nb] = had ? [c, b] : best ? [c, b | bit] : [c | bit, b];
  note = "";
  moved = true;
  if (R.price(week, nc, nb, doing(nc)) > now.purse) {
    /* what is bought already can go back, and that is how */
    note =
      (nc | nb) & ~bit
        ? t("Not enough for both. Tap the first one again to give it back.")
        : `${t("There isn't enough money for that.")} ${tonight()}`;
    less = [note, t("There isn't enough money for that.")];
    play("no");
  } else {
    /* nothing left for the hands */
    if (cheap && !nc) jobs = doing(0);
    [cheap, good] = [nc, nb];
    play(had ? "undo" : "buy");
  }
  look();
  paint();
};
const only = (...ids: string[]) => {
  for (const id of ["menu", "card", "ad"]) show(id, ids.includes(id));
  const ship = mode !== "menu" && mode !== "ad" && week !== SHOW;
  for (const id of ["hud", "days", "panel"]) show(id, ship);
};
const changed = () => !!(cheap | good | jobs) || beds.some((b, p) => b !== before[p]);

/* ---------- evenings ---------- */
const evening = (b: number[]) => {
  beds = b.slice();
  before = b.slice();
  mode = "plan";
  T = 0;
  paid = now.bad;
  note = "";
  held = null;
  picked = -1;
  cheap = good = jobs = 0;
  look();
  if (now.d && news(now.d)) less = [(note = `${news(now.d)} ${tonight()}`), tonight()];
  paint();
};
/** Keeps the evenings that are over, so that somebody can go on there another time. */
const remember = (on = true) => {
  const { [week.id]: had, ...left } = save.left ?? {},
    text = on ? past.map((e) => e.did).join(".") : "";
  if (text) left[week.id] = text;
  else if (!had) return;
  save.left = left;
  keep(KEY, JSON.stringify(save));
};
/** Goes on where it was left, or begins on Monday. */
const start = (id: string, anew = false) => {
  week = weeks.find((w) => w.id === id) ?? weeks[0];
  const kept = (!anew && save.left?.[week.id] && R.again(week, save.left[week.id])) || null;
  now = kept?.now ?? R.begin(week);
  past = kept?.past ?? [];
  moved = false;
  if (!kept) remember(false);
  const b = kept?.beds ?? R.firstBeds(week);
  lie = b.map((x) => S.bedAt(x));
  mode = "plan";
  only();
  evening(b);
  if (kept) {
    note = `${t("You go on where you stopped.")} ${tonight()}`;
    paint();
  }
  size();
  /* the ship is there in the same moment as the words */
  tick(0);
  between.played(t(week.name), week.id);
};
const back = (i: number) => {
  const to = past[i];
  past = past.slice(0, i);
  now = to.now;
  remember();
  mode = "plan";
  only();
  evening(to.beds);
  size();
};
/** Puts somebody into a bed; whoever lies there gets theirs. */
const put = (p: number, bed: number) => {
  if (keptFor(bed) >= 0) {
    note = `${itIsKept(keptFor(bed))} ${tonight()}`;
    play("no");
    return paint();
  }
  const swap = (from: number[]) => {
      const b = from.slice(),
        other = inBed(bed, b);
      if (other >= 0) b[other] = b[p];
      b[p] = bed;
      return b;
    },
    last = beds;
  let next = swap(beds);
  note = "";
  /* one change an evening, also within a cabin, or it looks as if there were no such rule */
  const other = inBed(next[p], before),
    once = next.every((b, q) => b === before[q] || q === p || q === other) || next.every((b, q) => b === before[q]);
  if (!once || !R.may(week, now, cabinsOf(next))) {
    /* the newest counts, and the others are back in their own beds */
    next = swap(before);
    const home = next.flatMap((b, q) => (b === before[q] && last[q] !== b ? [nameOf(q)] : []));
    note = t(
      home.length === 1
        ? "Only one change an evening, so {a} goes back."
        : "Only one change an evening, so {a} and {b} go back.",
      { a: home[0] ?? "", b: home[1] ?? "" },
    );
  }
  beds = next;
  moved = true;
  play("put");
  look();
  /* and who can't sleep like this */
  if (note) note += ` ${tonight()}`;
  paint();
};
const undo = () => {
  if (mode !== "plan") return;
  play("undo");
  if (changed()) evening(before);
  else if (past.length) back(past.length - 1);
};
const night = () => {
  if (mode !== "plan") return;
  past.push({ now, beds: before.slice(), did: R.word(beds, cheap, good, R.choice(week) ? doing() : null) });
  note = why.some(Boolean) ? tonight() : t("A quiet night.");
  mode = "night";
  T = 0;
  fast = 1;
  held = null;
  picked = -1;
  /* the last night decides it: whoever leaves before the card keeps the stars */
  const end = then();
  if (end.over === "won") {
    save.done[week.id] = Math.max(save.done[week.id] ?? 0, R.starsFor(week, end.bad));
    markWon(save, week.id);
    keep(KEY, JSON.stringify(save));
  }
  remember(!end.over);
  play("night");
  if (week.people.some((p, i) => p.snores && !R.gone(week, i, now.d))) play("snore");
  paint();
};
const morning = () => {
  const was = now,
    ill = why.reduce((x, k, p) => (k ? x | (1 << p) : x), 0),
    did = doing();
  gets = week.mend
    ? week.people.map((_, p) => ((did >> p) & 1 ? (week.people[p].hand ? -2 : -1) : R.wage(week, p, was.left[p])))
    : null;
  now = { ...then(), d: now.d };
  cheap = good = jobs = 0;
  paid = now.bad;
  mode = "day";
  T = 0;
  play("morning");
  const late = why.flatMap((k, p) => (k ? [nameOf(p)] : []));
  note = t(
    late.length === 0
      ? "Everybody is up and at work."
      : late.length === 1
        ? "{name} sleeps in. The night was a bad one."
        : late.length === 2
          ? "{name} and {b} sleep in. The night was a bad one."
          : "{n} people sleep in. The night was a bad one.",
    { name: late[0] ?? "", b: late[1] ?? "", n: late.length },
  );
  if (week.mend) {
    const n = R.earned(week, now.d, ill, did, was.left);
    note = t(n === 1 ? "1 coin earned, and {m} for the soup." : "{n} coins earned, and {m} for the soup.", {
      n,
      m: week.mend.soup,
    });
    for (const [p, n] of now.left.entries())
      if (was.left[p] && !n && R.choice(week))
        note += ` ${t("{name} has learned enough, and earns {n} from now on.", { name: nameOf(p), n: R.wage(week, p, 0) })}`;
    play("coin");
  }
  for (const [p, { leaves }] of week.people.entries())
    if (leaves === now.d + 1) note += ` ${t("{name} goes ashore.", { name: nameOf(p) })}`;
  paint();
};
const next = () => {
  if (now.over) return finish();
  now = { ...now, d: now.d + 1 };
  evening(beds);
  size();
};

/* ---------- the fake ad ---------- */
/** The same ship, but somebody plays who only ever buys gum. */
const SHOW: Week = {
  id: "ad",
  name: "",
  beds: [2, 2],
  people: ["henrik", "amara", "gregor", "nila"].map((who) => ({ who, minds: 0 })),
  start: [0, 0, 1, 1],
  faults: [{ cabin: 1, kind: WET }],
  nights: [WET],
  bad: 9,
};
/** What it says at first, when the gum is in, and when it is out again. The second time all of them are awake. */
const AD: [string, string, string, number[]][] = [
  ["Only 1% can stop the water!", "SO SMART!!", "WHYYY??", [0, 0, WET, WET]],
  ["More gum!! Now it holds!", "TOLD YOU!!", "NOBODY SLEEPS!!", [NOISE, NOISE, WET, WET]],
];
let adT = 0,
  adStep = 0;
const startAd = () => {
  mode = "ad";
  week = SHOW;
  now = R.begin(week);
  beds = R.firstBeds(week);
  lie = beds.map((b) => S.bedAt(b));
  adT = adStep = 0;
  $("cap").textContent = t(AD[0][0]);
  only("ad");
  size();
};
const adTick = (dt: number) => {
  const was = adT;
  adT += dt;
  const [first, then, end, awake] = AD[adStep],
    /* the finger taps, the bubble bursts, it is over */
    [TAP, POP, END] = [1.9, 4.7, 7],
    passed = (at: number) => was < at && adT >= at,
    gum = adT >= TAP && adT < POP;
  $("cap").textContent = t(adT < TAP ? first : gum ? then : end);
  if (passed(TAP)) play("buy");
  if (passed(POP)) play("pop");
  if (passed(POP + 0.4)) play(adStep ? "lost" : "bad");
  S.drawAd(
    g,
    v,
    {
      w: week,
      d: 0,
      mode: gum && adT > TAP + 0.5 ? "night" : "plan",
      T: clamp(adT - TAP - 0.5, 0, 1.2),
      why: gum ? [0, 0, 0, 0] : adT < TAP ? AD[0][3] : awake,
      left: [0, 0, 0, 0],
      cheap: gum ? 1 : 0,
      whole: 0,
      gets: null,
      lie,
      held: null,
      aim: -1,
      picked: -1,
    },
    time,
    {
      go: adT < TAP + 0.5 ? clamp((adT - 0.6) / 1, 0, 1) : -1,
      press: Math.abs(adT - TAP) < 0.18,
      gum: gum ? clamp((adT - TAP - 0.8) / 2, 0, 1) : 0,
      burst: adT >= POP ? adT - POP : -1,
    },
  );
  if (adT < END) return;
  adT = 0;
  if (++adStep >= AD.length) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  keep(KEY, JSON.stringify(save));
  why = AD[1][3];
  mode = "over";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. The calendar knows the weather of the whole week: who sleeps where, so that everybody is rested in the harbour?")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Weeks")}</button></div>`,
  );
  $("st").onclick = () => start(weeks[0].id);
  $("lv").onclick = menu;
};

/* ---------- cards and the menu ---------- */
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(weeks.map((w) => [w.id, w])),
  () => save.done,
  null,
  (id) => start(id),
  { word: "Week" },
);
const menu = () => {
  mode = "menu";
  if (week === SHOW) week = weeks[0];
  only("menu");
  list.paint(week.id);
  /* a week that isn't over comes first */
  const on = Object.keys(save.left ?? {}).findLast((id) => {
    const w = weeks.find((w) => w.id === id);
    return w && R.again(w, save.left![id]);
  });
  if (on) {
    $("go").textContent = t("Go on with {level}", { level: list.label(on) });
    $("go").onclick = () => start(on);
  }
  tellUpdated(save, $("chapters"));
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
};
/** The last evening from which the week could still end with so few bad nights. */
const turning = (most: number) => past.findLastIndex((q) => R.fewest(week, q.now, most) !== null);
/** The coins that are enough on that evening, if more were spent: with less the week could still be saved, or go better. */
const enough = (one: Past) => {
  const was = R.done(week, one),
    spent = R.price(week, was.cheap, was.good, was.jobs),
    first = R.solve(R.remaining(week, one.now), week.bad - one.now.bad)?.plan[0],
    n = first ? R.price(week, first.cheap, first.good, first.jobs) : spent;
  /* with other hands at work it isn't only a question of coins */
  return n < spent && menders(first?.jobs ?? 0) === menders(was.jobs) ? n : null;
};
/** What was missing on that evening, unless less was enough, and the new one before it that took the coins. */
const reasons = (i: number, most: number, less: boolean) => {
  const miss = week.mend && !less && R.missed(week, past[i], most),
    other = R.choice(week) && !less && !miss && R.instead(week, past[i], most),
    dear = week.mend && R.dear(week, past.slice(0, i)),
    fan = (fault: number) => week.faults[fault].kind === HOT;
  return [
    miss
      ? ` ${t(miss.good ? (fan(miss.fault) ? "A new fan for {n} coins would have helped." : "A new porthole for {n} coins would have helped.") : fan(miss.fault) ? "String for {n} coins would have helped." : "Gum for {n} coins would have helped.", { n: miss.good ? week.mend!.good : week.mend!.cheap })}`
      : "",
    other
      ? ` ${t(week.people[other.p].hand ? (other.to ? "It would have helped to let {name} mend something." : "It would have helped to let {name} earn a coin.") : other.to ? "It would have helped to let {name} learn." : "It would have helped to let {name} earn a coin.", { name: nameOf(other.p) })}`
      : "",
    dear
      ? `<br>${t(fan(dear.fault) ? "The new fan on {day} was too expensive: those coins were missing later." : "The new porthole on {day} was too expensive: those coins were missing later.", { day: t(DAYS[dear.d]) })}`
      : "",
  ].join("");
};
const finish = () => {
  mode = "over";
  const won = now.over === "won",
    bad = now.bad,
    got = won ? R.starsFor(week, bad) : 0,
    i = turning(won ? bad - 1 : week.bad),
    day = i < 0 ? "" : t(DAYS[past[i].now.d]),
    n = i < 0 ? null : enough(past[i]),
    reason = i < 0 ? "" : reasons(i, won ? bad - 1 : week.bad, n !== null),
    tired = now.left.findIndex((n, p) => n && R.exam(week, p) <= now.d + 1),
    passed = week.people
      .flatMap((p, i) => (won && p.need ? [`${t("{name} passed the exam!", { name: nameOf(i) })}<br>`] : []))
      .join(""),
    after = won && weeks[weeks.indexOf(week) + 1];
  if (won) play("won");
  else {
    between.lost();
    play("lost");
  }
  const text = won
      ? `${passed}${t(bad === 0 ? "Not one bad night. Everybody walks ashore wide awake." : bad === 1 ? "Only one heart lost. Everybody walks ashore." : "{n} hearts lost, but everybody walks ashore.", { n: bad })}${got === 3 && bad ? `<br>${t("It can't be done with fewer: that is the best there is.")}` : ""}${i < 0 ? "" : `<br>${t(n === null ? "On {day} evening a better week was still possible." : n ? "On {day} evening a better week was still possible, with only {n} of your coins." : "On {day} evening a better week was still possible, without buying anything.", { day, n: n ?? 0 })}${reason}`}`
      : `${t(now.over === "failed" ? (R.choice(week) ? "{name} hasn't learned enough, and fails the exam." : "{name} falls asleep over the exam paper.") : now.over === "poor" ? "The purse is empty, and so is the pot. They all bang their spoons at once!" : "They all bang their spoons at once: nobody can sleep on this ship!", { name: tired < 0 ? "" : nameOf(tired) })}<br>${t(n === null ? "On {day} evening everything could still be saved." : n ? "On {day} evening everything could still be saved, with only {n} of your coins." : "On {day} evening everything could still be saved, without buying anything.", { day, n: n ?? 0 })}${reason}`,
    again = `<button id="ag">${t("Start over")}</button>`,
    all = `<button id="lv">${t("Weeks")}</button>`,
    on = `id="nx">${t("Next week")}</button>`;
  card(
    `${won ? `<div class="st big">${starRow(got)}</div>` : ""}<h2>${t(won ? "The harbour!" : now.over === "failed" ? (R.choice(week) ? "Not enough learned" : "Too tired") : now.over === "poor" ? "No soup" : "Too many bad nights")}</h2><p>${text}</p>${i >= 0 ? `<button class="go" id="bk">${t("Back to {day} evening", { day })}</button>${after ? `<div class="two"><button ${on}${all}</div><div class="two">${again}</div>` : `<div class="two">${again}${all}</div>`}` : after ? `<button class="go" ${on}<div class="two">${again}${all}</div>` : `<button class="go" id="lv">${t("Weeks")}</button><div class="two">${again}</div>`}`,
  );
  if (i >= 0) $("bk").onclick = () => back(i);
  if (after) $("nx").onclick = () => start(after.id);
  $("ag").onclick = () => start(week.id, true);
  $("lv").onclick = menu;
  settle($("card"));
};
const pause = () => {
  if (mode === "ad" || mode === "menu" || mode === "over" || mode === "pause") return;
  paused = mode;
  mode = "pause";
  held = null;
  card(
    `<h2>${t(week.name)}</h2><p>${t(
      week.beds.reduce((a, b) => a + b, 0) > week.people.length
        ? "Every evening two people can change beds, or one goes into a free one. Everybody who sleeps badly costs a heart."
        : "Every evening two people can change beds. Everybody who sleeps badly costs a heart.",
    )}${week.faults.some((f) => week.people.some((p) => p.minds & f.kind)) ? ` ${t("The green signs say what somebody doesn't mind.")}` : ""}${week.people.some((p) => p.need) ? ` ${t(R.choice(week) ? "Whoever has an exam has to learn before it. The book says for how many days. Learning brings no coin, but after it every day brings more." : "Whoever has an exam needs enough good nights before it. The book says how many.")}` : ""}${week.people.map((p, i) => (p.hand ? ` ${t("{name} can mend one thing each evening, but then brings no coin the next day.", { name: nameOf(i) })}` : "")).join("")}${week.mend ? ` ${wages()}` : ""}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Weeks")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(week.id, true);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = paused;
  paint();
};

/* ---------- fingers ---------- */
/** A bed on the page, for the tests too. */
const at = (bed: number): [number, number] => {
  const [x, y] = S.bedAt(bed);
  return [v.x + x * v.k, v.y + (y - 46) * v.k];
};
const from = (e: PointerEvent): [number, number] => [(e.clientX - v.x) / v.k, (e.clientY - v.y) / v.k];
const bedUnder = (x: number, y: number) => {
  for (let b = 0; b < week.beds.length * 2; b++) {
    const [bx, by] = S.bedAt(b);
    if (Math.abs(x - bx) < 66 && y > by - 112 && y < by + 24) return b;
  }
  return -1;
};
const far = () => !!held && Math.hypot(held.x - held.sx, held.y - held.sy) > 12;
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "night" || mode === "day") {
    fast = 3;
    return;
  }
  if (mode !== "plan" || held) return;
  const [x, y] = from(e),
    fault = week.faults.findIndex((_, i) => {
      const [fx, fy] = S.faultAt(week, i);
      return Math.hypot(x - fx, y - fy) < 30;
    });
  if (fault >= 0) {
    const fan = week.faults[fault].kind === HOT,
      whole = ((now.whole | good) >> fault) & 1,
      from = week.faults[fault].from ?? 0,
      matters = (R.broken(week, now) >> fault) & 1,
      stuck = (cheap >> fault) & 1;
    note = t(
      now.d < from
        ? fan
          ? "The fan still runs. It breaks on {day}."
          : "The porthole is still tight. It breaks on {day}."
        : whole
          ? fan
            ? "The new fan. It runs the whole week."
            : "The new porthole. It is tight the whole week."
          : week.mend
            ? fan
              ? stuck
                ? "The string holds till morning."
                : matters
                  ? "The fan is broken, and tonight it is hot."
                  : "The fan is broken. That only matters on a hot night."
              : stuck
                ? "The gum holds till morning."
                : matters
                  ? "The porthole leaks, and tonight it rains."
                  : "The porthole leaks. That only matters on a rainy night."
            : fan
              ? "The fan stands still, and there is no money for a new one."
              : "The porthole leaks, and there is no money for a new one.",
      { day: t(DAYS[from]) },
    );
    /* the shop shows the prices only on the evening when it matters, and whoever plans has to know them before */
    if (week.mend && !whole && !stuck)
      note += ` ${t(fan ? "String costs {n} coins, a new one {m}." : "Gum costs {n} coins, a new one {m}.", { n: week.mend.cheap, m: week.mend.good })}`;
    play("no");
    paint();
    return;
  }
  const bed = bedUnder(x, y),
    p = inBed(bed);
  if (bed < 0 || p < 0) {
    picked = -1;
    if (bed >= 0 && keptFor(bed) >= 0) {
      note = itIsKept(keptFor(bed));
      paint();
    }
    return;
  }
  const [bx, by] = S.bedAt(bed);
  held = { p, x, y, sx: x, sy: y, dx: bx - x, dy: by - y, id: e.pointerId };
  cv.setPointerCapture?.(e.pointerId);
  play("pick");
});
cv.addEventListener("pointermove", (e) => {
  if (held?.id === e.pointerId) [held.x, held.y] = from(e);
});
cv.addEventListener("pointerup", (e) => {
  if (held?.id !== e.pointerId) return;
  [held.x, held.y] = from(e);
  const { p, x, y, dx, dy } = held,
    dragged = far(),
    bed = bedUnder(x, y);
  held = null;
  if (mode !== "plan") return;
  if (!dragged) {
    /* a tap only says who it is: whoever wants to get to know them all taps one after the other */
    picked = picked === p ? -1 : p;
    const { who, leaves, need, cold, hand } = week.people[p];
    /* who they are can be seen on the bed, too. What else they have to do, or can do, is only said here */
    const more =
      picked < 0
        ? []
        : [
            cold ? t("{name} has a cold: this week he snores too, and no noise wakes him.", { name: nameOf(p) }) : "",
            /* one sees it after moving them, but nobody should have to try */
            week.people[p].snores && !cold && week.people.filter((one) => one.snores).length > 1
              ? t("{name} sleeps on when others snore.", { name: nameOf(p) })
              : "",
            hand ? t("Can mend one thing each evening, but then brings no coin.") : "",
            leaves === undefined ? "" : t("Goes ashore on {day}.", { day: t(DAYS[leaves]) }),
            now.left[p]
              ? t(
                  R.choice(week)
                    ? now.left[p] === 1
                      ? "Has to learn for one more day before the exam."
                      : "Has to learn for {n} more days before the exam."
                    : now.left[p] === 1
                      ? "Needs one more good night before the exam."
                      : "Needs {n} more good nights before the exam.",
                  { n: now.left[p] },
                )
              : need
                ? t(R.choice(week) ? "Has learned enough for the exam." : "Slept enough for the exam.")
                : "",
          ].filter(Boolean);
    note = picked < 0 ? "" : [t(S.CREW[who].is), ...more].join(" ");
    if (more.length) less = [note, more.join(" ")];
    return paint();
  }
  picked = -1;
  lie[p] = [x + dx, y + dy];
  if (bed >= 0 && bed !== beds[p]) put(p, bed);
});
cv.addEventListener("pointercancel", () => {
  held = null;
});
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (mode === "pause") resume();
  else if (mode === "over") menu();
  else pause();
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
/** A tap on a day says what its night brings. */
$("days").onclick = (e) => {
  const day = (e.target as Element).closest("button"),
    i = day ? [...$("days").children].indexOf(day) : -1;
  if (i < 0 || mode !== "plan") return;
  wake();
  const night = week.nights[i];
  note =
    i === week.nights.length
      ? t("The harbour. Everybody goes ashore here.")
      : night === 0
        ? t("A calm night: nobody minds.")
        : [
            night & HOT ? t("A hot night: too hot where the fan is broken.") : "",
            night & WET ? t("A rainy night: wet where the porthole leaks.") : "",
          ]
            .filter(Boolean)
            .join(" ");
  if (news(i)) note = `${news(i)} ${note}`;
  paint();
};
$("shop").onclick = (e) => {
  const b = (e.target as Element).closest("button");
  if (!b) return;
  wake();
  if (b.dataset.p) work(+b.dataset.p);
  else buy(+b.dataset.i!, b.dataset.good === "1");
};
button("home", pause);
button("undo", undo);
button("purse", () => {
  if (mode !== "plan") return;
  note = wages();
  paint();
});
/** Whoever taps through the night on this button goes on for a moment, and would send the next evening away unseen. It waits until there was no
    tap for 0.8 s, but never longer than 2.5 s. */
let hasty = 0,
  dawn = 0;
addEventListener(
  "pointerdown",
  (e) => {
    const at = performance.now(),
      { left, right, top, bottom } = $("sleep").getBoundingClientRect();
    /* a button that is off hears nothing, so the page listens */
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) return;
    if (mode === "night" || mode === "day") hasty = dawn = at + 800;
    else if (mode === "plan" && at < hasty) hasty = Math.min(at + 800, dawn + 2500);
  },
  true,
);
button("sleep", () => {
  if (performance.now() >= hasty) night();
});
button("skip", yourTurn);
button("watch", startAd);
addEventListener("resize", () => mode !== "menu" && size());

/* ---------- loop ---------- */
/** The hearts that a bad night costs fly up, one after the other. */
const flying = () => {
  const bad = why.flatMap((k, p) => (k ? [p] : [])),
    spots = [...$("hearts").children].map((h) => h.getBoundingClientRect()),
    left = week.bad + 1 - now.bad;
  for (const [i, p] of bad.entries()) {
    const q = clamp((T - 0.9 - i * 0.35) / 0.7, 0, 1),
      to = spots[left - 1 - i];
    if (q >= 1 && paid < now.bad + i + 1) {
      paid = now.bad + i + 1;
      play("bad");
      paint();
    }
    if (q <= 0 || q >= 1 || !to) continue;
    const e = q * q * (3 - 2 * q),
      x = v.x + lie[p][0] * v.k,
      y = v.y + (lie[p][1] - 80) * v.k;
    g.setTransform(v.dots, 0, 0, v.dots, 0, 0);
    S.heart(g, x + (to.x + to.width / 2 - x) * e, y + (to.y + to.height / 2 - y) * e, 34 - 6 * e);
  }
};
const tick = (dt: number) => {
  time += dt;
  air.on = mode !== "pause" && !document.hidden;
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode === "menu") return;
  if (mode === "ad") return adTick(dt);
  for (const [p, b] of beds.entries()) {
    const to = S.bedAt(b),
      q = still ? 1 : 1 - Math.exp(-dt * 14);
    lie[p] = [lie[p][0] + (to[0] - lie[p][0]) * q, lie[p][1] + (to[1] - lie[p][1]) * q];
  }
  if (mode === "night" || mode === "day") {
    T += dt * fast;
    /* never shorter than the last heart needs */
    const bad = why.filter(Boolean).length;
    if (mode === "night" && T > Math.max(S.NIGHT, bad ? 1.9 + bad * 0.35 : 0)) morning();
    else if (mode === "day" && T > S.MORNING) next();
  }
  /* under the last card they stand on deck */
  const shown = mode === "pause" ? paused : mode === "over" ? "day" : mode;
  S.draw(
    g,
    v,
    {
      w: week,
      d: now.d,
      mode: shown === "night" || shown === "day" ? shown : "plan",
      T: mode === "over" ? 1.2 : T,
      why,
      left: now.left,
      cheap: cheap | good,
      whole: now.whole | good,
      gets: shown === "day" ? gets : null,
      lie,
      held: held && far() ? { p: held.p, x: held.x + held.dx, y: held.y + held.dy } : null,
      aim: held && far() ? bedUnder(held.x, held.y) : -1,
      picked,
    },
    time,
  );
  if (mode === "night") flying();
};
const boot = async () => {
  save = saved(KEY, save);
  if (!save.left || typeof save.left !== "object") delete save.left;
  await Promise.all([fonts(), S.loadPictures()]);
  /* whoever has played before has seen it, or doesn't need it */
  if (save.seen || save.left || Object.keys(save.done ?? {}).length) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "pause") resume();
    else if (mode === "over") menu();
    else pause();
    return true;
  },
  ship: {
    get state() {
      return now;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get week() {
      return week;
    },
    get beds() {
      return beds;
    },
    get why() {
      return why;
    },
    get shop() {
      return [cheap, good, jobs];
    },
    buy,
    work,
    get busy() {
      return mode === "night" || mode === "day";
    },
    start,
    menu,
    tick,
    at,
    put,
    sleep: night,
    weeks,
    rules: R,
  },
});
boot();
