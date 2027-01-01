// Wins every day twice, quickly and with the good deed, and lets people play who don't look ahead. "table" prints all days.
import { FACES } from "../../tools/faces.mjs";
import { moody } from "./src/make.ts";
import {
  SLEEP,
  TOP,
  begin,
  once,
  canSleep,
  isBoss,
  later,
  moves,
  road,
  sleep,
  solve,
  step,
  trip,
  walk,
} from "./src/rules.ts";
import { pack, unpack } from "./src/code.ts";
import { DAYS } from "./src/days.ts";
import { idle, LAZY, lazy, luck, UPWARD } from "./src/judge.ts";
import { todayOf, weekday } from "./src/today.ts";
import { AD, chapters, days } from "./src/towns.ts";
import { AGAIN, PLACES, about, bed, journey, lossOf, wont } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  console.error("BAD", ...what);
};
const pc = (x) => `${(x * 100).toFixed(1)}%`,
  table = [];
ok(
  days.length === 27 && new Set(days.map((d) => d.id)).size === 27 && new Set(days.map((d) => d.name)).size === 27,
  "twenty-seven days",
);
ok(
  chapters.every((c) => c.days.length === 3),
  "three in every chapter",
);
days.forEach((d, n) => {
  const w = d.town,
    s = begin(w),
    quick = solve(w, s, false),
    kind = solve(w, s, true);
  ok(w.deals.length === 9 && w.deals[TOP]?.id === "top", d.id, "no big house");
  ok(
    d.name.length <= 26 && d.before.length <= 96 && d.after.length <= 90,
    d.id,
    "too much text",
    d.name.length,
    d.before.length,
    d.after.length,
  );
  for (const [i, x] of w.deals.entries()) {
    if (!x) continue;
    ok(PLACES[x.id], d.id, "no name for", x.id);
    ok(about(x).length <= 62, d.id, "too much text", about(x));
    const r = trip(w, s, i);
    ok((r.no ? wont(w, i, r.no) : journey(x, r)).length > 5, d.id, "nothing to say", x.id, r.no);
  }
  ok(quick && kind, d.id, "it can't be won");
  if (!quick || !kind) return;
  for (const [a, heart] of [
    [quick, false],
    [kind, true],
  ]) {
    let q = s;
    for (const i of a.way) {
      const r = i === SLEEP ? { no: canSleep(w, q) ? "" : "awake", s: sleep(w, q) } : trip(w, q, i),
        before = JSON.stringify(q);
      ok(!r.no, d.id, "stuck at", i, r.no);
      ok(JSON.stringify(q) === before, d.id, "a step changes the past");
      q = r.s;
    }
    ok(isBoss(q) && (q.heart || !heart) && q.t <= w.dusk && q.level >= w.deals[TOP].lv, d.id, "not up there");
  }
  const l = luck(w),
    who = Object.entries(LAZY).map(([k, f]) => [k, lazy(w, f)]);
  if (w.nights)
    for (const [k, f] of Object.entries({ ...LAZY, upward: UPWARD }))
      for (const early of [0, 2, 4, 6])
        for (const top of [false, true])
          who.push([`${k}, in bed ${early} h early${top ? ", up as soon as possible" : ""}`, lazy(w, f, early, top)]);
  const boss = who.filter(([, r]) => isBoss(r.s)).map(([k]) => k),
    hearts = who.filter(([, r]) => isBoss(r.s) && r.s.heart).map(([k]) => k);
  for (const [k, r] of who) {
    if (isBoss(r.s)) continue;
    const t = lossOf(w, r.s, r.way);
    ok(t[1].length > 20 && t[1].length < 210 && !/undefined|NaN/.test(t[1]), d.id, k, "says", t[1]);
  }
  table.push([
    d.id,
    d.name,
    `${w.nights ? `${w.nights + 1} x ` : ""}${w.dusk - w.dawn}`,
    `${quick.way.length}/${kind.way.length}`,
    pc(l[0]),
    pc(l[1]),
    boss.join(", "),
  ]);
  if (n < 1) return;
  ok(!boss.length, d.id, "lazy people get up there:", boss);
  ok(!hearts.length, d.id, "lazy people do it with a heart:", hearts);
  /* the first day of its kind may be easier */
  const first = n === 1 || n === 15;
  ok(l[0] < (n === 15 ? 0.2 : 0.18) && l[1] < 0.09, d.id, "too easy by chance", l);
  if (!first) ok(l[0] < 0.12 && l[1] < 0.05, d.id, "too easy by chance", l);
  /* whatever is special about the day has to matter: without it somebody without a plan gets there more often, or sooner */
  if (w.nights) {
    ok(quick.way.includes(SLEEP) && kind.way.includes(SLEEP), d.id, "one day is enough");
    ok(!solve(w, sleep(w, s), false), d.id, "whoever stays in bed gets up there all the same");
    for (const x of w.deals)
      if (x && x.id !== "top" && !once(x)) ok(AGAIN[x.id], d.id, "nothing to say the second time", x.id);
  } else ok(!moves(w, s).includes(SLEEP) && !canSleep(w, s), d.id, "somebody goes to bed");
  for (const why of idle(w, l, kind, quick)) ok(false, d.id, why);
});
/* a year of days of the day: what the days of the list have to be, and a little more */
{
  ok(DAYS.length === 364, "a year has", DAYS.length, "days");
  ok(todayOf(20819).name === "Friday with Mia", "1 January 2027 is a Friday, and has", todayOf(20819).name);
  ok(JSON.stringify(todayOf(5).town) === JSON.stringify(todayOf(369).town), "after a year it begins again");
  /* what every one of that weekday has, Monday first */
  const ABOUT = [
      ["cobbler", "dance"],
      ["post", "sailor", "baker"],
      [],
      ["tailor", "dinner"],
      ["cart", "piano"],
      ["florist", "band"],
      [],
    ],
    seen = new Map(),
    chances = [];
  for (let n = 0; n < 7; n++) {
    const { name, before } = todayOf(n);
    ok(name.length <= 26 && before.length <= 96, "day", n, "too much text", name.length, before.length);
    for (const k of [n, n + 7]) ok(todayOf(k).after.length <= 90, "day", k, "too much text", todayOf(k).after);
  }
  for (const [n, word] of DAYS.entries()) {
    const w = unpack(word),
      say = (yes, ...what) => ok(yes, "day", n, ...what),
      s = begin(w),
      ids = w.deals.map((d) => d?.id),
      places = ids.join();
    say(pack(w) === word, "is another one after packing");
    say(w.deals.length === 9 && ids[TOP] === "top" && !w.nights, "no big house, or a night");
    say(!seen.has(places), "has the same places as day", seen.get(places));
    seen.set(places, n);
    say(new Set(ids.filter(Boolean)).size === ids.filter(Boolean).length, "has a place twice", places);
    say(
      ABOUT[weekday(n)].every((id) => ids.includes(id)),
      "is not about its weekday",
      places,
    );
    say(!!w.rival === (weekday(n) === 2), "Victor has the wrong day");
    say(w.deals.some((d) => d?.from || d?.till) === (weekday(n) === 6), "the hours are on the wrong day");
    for (const [i, x] of w.deals.entries()) {
      if (!x) continue;
      const r = trip(w, s, i);
      say(about(x).length <= 62, "too much text", about(x));
      say((r.no ? wont(w, i, r.no) : journey(x, r)).length > 5, "nothing to say", x.id, r.no);
    }
    const quick = solve(w, s, false),
      kind = solve(w, s, true);
    say(quick && kind, "can't be won");
    if (!quick || !kind) continue;
    for (const [{ way }, heart] of [
      [quick, false],
      [kind, true],
    ]) {
      const end = way.reduce((q, i) => (say(!trip(w, q, i).no, "stuck at", i), trip(w, q, i).s), s);
      say(isBoss(end) && end.t <= w.dusk && end.level >= w.deals[TOP].lv && (end.heart || !heart), "not up there");
    }
    /* as long as one in the middle of the list */
    say(quick.way.length >= 4 && kind.way.length >= 5 && kind.way.length <= 8, "too short or too long", kind.way);
    for (const [k, f] of Object.entries({ ...LAZY, upward: UPWARD })) {
      const r = lazy(w, f);
      if (!isBoss(r.s)) {
        const text = lossOf(w, r.s, r.way)[1];
        say(text.length > 20 && text.length < 210 && !/undefined|NaN/.test(text), k, "says", text);
        /* it names only who is there today, and says so when Victor was at the shop first */
        for (const [id, { name }] of Object.entries(PLACES))
          say(ids.includes(id) || !text.includes(name.replace(/^The /, "the ")), k, "blames", name, "who isn't there");
        const shop = w.deals.findIndex(
          (d) => d?.dress && text.includes(`you need ${d.dress === "coat" ? "a coat" : "shoes"}`),
        );
        if (shop >= 0 && trip(w, r.s, shop).no === "gone")
          say(/Victor was quicker/.test(text), k, "doesn't say who was at the shop first", text);
      }
      say(!isBoss(r.s), "lazy people get up there:", k);
    }
    say(moody(w) <= 0.03, "people who change their habit get up there", moody(w));
    const l = luck(w);
    chances.push(l[0]);
    say(l[0] <= 0.08 && l[1] <= 0.035, "too easy by chance", l);
    say(l[0] >= 0.005, "hardly anybody finds a way", l);
    for (const why of idle(w, l, kind, quick)) say(false, why);
  }
  chances.sort((a, b) => a - b);
  if (process.argv.includes("table"))
    console.log("a year, by chance", [0, 91, 182, 273, 363].map((i) => pc(chances[i])).join(" "));
}
/* the rules, one by one */
{
  const w = {
      stairs: [[0, 5]],
      start: 0,
      dawn: 6,
      dusk: 20,
      coins: 0,
      deals: [
        { id: "post", t: 0, give: "letter" },
        { id: "crates", t: 2, coins: 4, hands: true },
        { id: "baker", t: 0, give: "bread" },
        { id: "tailor", t: 1, pay: 4, dress: "coat" },
        { id: "pigs", t: 1, coins: 1, hands: true, dirty: true },
        { id: "bath", t: 1, wash: true, till: 12 },
        { id: "dinner", t: 1, wear: "coat", up: 2, from: 18 },
        { id: "cart", t: 1, friend: true },
        { id: "top", t: 0, lv: 3 },
      ],
    },
    s = begin(w),
    go = (...l) => l.reduce((q, i) => (ok(!trip(w, q, i).no, "rules", l, i, trip(w, q, i).no), trip(w, q, i).s), s);
  ok(walk(w, 0, 5) === 1 && walk(w, 0, 6) === 2 && walk(w, 0, 8) === 4 && walk(w, 8, 0) === 4, "stairs are shorter");
  ok(road(w, 0, 4).join() === "5,4", "the way over the stairs", road(w, 0, 4));
  ok(trip(w, go(0), 1).no === "hands" && trip(w, go(0), 2).no === "hands", "two hands");
  ok(!trip(w, go(7, 0), 2).no && trip(w, go(7, 0), 1).no === "hands", "four hands");
  ok(trip(w, s, 3).no === "coins" && trip(w, s, 8).no === "level" && trip(w, s, 6).no === "wear", "not yet");
  const c = go(1, 3);
  ok(c.coat === "clean" && c.coins === 0 && c.t === 6 + 1 + 2 + 2 + 1, "a coat", c.t);
  ok(trip(w, c, 6).wait === 3 && trip(w, c, 6).s.t === 19, "waiting for the evening", trip(w, c, 6).wait);
  const d = go(1, 3, 4);
  ok(d.coat === "dirty" && trip(w, d, 6).no === "dirty" && trip(w, d, 5).no === "shut", "a dirty coat");
  ok(trip(w, go(1), 1).no === "done", "only once");
  /* Victor: he takes what he wants in that order, and what somebody else had first he leaves out */
  const v = { ...w, rival: { at: 2, wants: [1, 4] } },
    q = later(v, begin(v), 3);
  ok(q.gone === 1 << 1 && q.rat === 1, "he carries the crates", q);
  const e = trip(v, begin(v), 1);
  ok(!e.no, "whoever is there at the same hour is first");
  ok(later(v, e.s, 0).gone === 0 && e.s.rat !== 1, "and he goes on", e.s.rat);
  ok(later(v, begin(v), 9).gone === (1 << 1) + (1 << 4), "one after the other", later(v, begin(v), 9));
}
/* the night: clothes, coins, things and people stay, places open again, and Victor wakes up where he is */
{
  const w = {
      stairs: [],
      start: 0,
      dawn: 6,
      dusk: 14,
      nights: 1,
      coins: 4,
      rival: { at: 5, wants: [5, 4] },
      deals: [
        { id: "tailor", t: 1, pay: 4, dress: "coat" },
        { id: "pigs", t: 1, coins: 3, hands: true, dirty: true },
        { id: "post", t: 0, give: "letter" },
        { id: "lady", t: 0, heart: true },
        { id: "school", t: 1, up: 1 },
        { id: "library", t: 1, up: 1 },
        null,
        null,
        { id: "top", t: 0, lv: 1 },
      ],
    },
    go = (...l) => l.reduce((q, i) => step(w, q, i), begin(w)),
    a = go(0, 1, 2, SLEEP);
  ok(a.day === 1 && a.t === 6 && a.at === 2, "in the morning", a.day, a.t, a.at);
  ok(a.coins === 3 && a.coat === "dirty" && a.held.join() === "letter", "what stays", a);
  ok(trip(w, a, 0).no === "done" && !trip(w, a, 4).no && trip(w, a, 1).no === "hands", "what is open again");
  ok(go(3, SLEEP).heart && trip(w, go(3, SLEEP), 3).no === "done", "the heart stays, and once is enough");
  ok(a.rat === 4 && a.gone === 0 && a.next === 0, "Victor in the morning", a.rat, a.gone, a.next);
  ok(!canSleep(w, a) && !moves(w, a).includes(SLEEP), "two days, one night");
  const v = { ...w, rival: { at: 6, wants: [8] } };
  ok(
    sleep(v, begin(v)).gone === 1 << TOP && !canSleep(v, later(v, begin(v), 4)),
    "who sleeps while Victor sits down has lost",
  );
  ok(bed(w, begin(w)).includes("8 hours") && bed(w, go(0, 1, 2)).includes("4 hours"), "to bed", bed(w, go(0, 1, 2)));
  const [title, text] = lossOf(w, { ...go(1, SLEEP, 1), level: 0, coins: 0 }, [1, SLEEP, 1]);
  ok(text.includes("1 of the 16 hours"), "two days of walking", title, text);
}
/* what the advert does */
{
  const at = (id) => AD.deals.findIndex((d) => d?.id === id);
  let s = begin(AD);
  for (const id of ["tailor", "pigs"]) (ok(!trip(AD, s, at(id)).no, "the ad", id), (s = trip(AD, s, at(id)).s));
  ok(trip(AD, s, at("dinner")).no === "dirty", "he is not thrown out");
}
{
  const { now, changed } = JSON.parse(await FACES("from-nobody-to-boss"));
  ok(!changed.length && Object.keys(now).length === 27, "faces", changed);
}
if (process.argv.includes("table"))
  for (const r of table)
    console.log(r[0], r[1].padEnd(26), `${r[2]} h`, r[3], r[4].padStart(6), r[5].padStart(6), r[6]);
console.log(
  `${days.length} days, by chance ${table
    .slice(1)
    .map((r) => r[4])
    .join(" ")}`,
);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
