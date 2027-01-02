// Every hole, fire and cover does what the cards in the game say, every night can be won, and no night is won by luck.
// node test.mjs          everything
// node test.mjs table    how the simulated players do each night, for balancing
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chapters, levels } from "./src/levels.ts";
import * as P from "./src/players.ts";
import * as R from "./src/rules.ts";
process.chdir(import.meta.dirname);

/* ---------- the rules ---------- */
const house = (room, sky, items = {}, low) => ({ rooms: low ? [room, low] : [room], sky, items }),
  put = (item, at, room = 0) => ({ do: "put", item, at, room }),
  take = (at, room = 0) => ({ do: "take", at, room }),
  shut = (at, room = 0) => ({ do: "shut", at, room }),
  move = (room) => ({ do: "move", room }),
  wait = { do: "wait" },
  play = (l, ...way) => {
    const s = R.after(l, R.start(l), way);
    assert(s, `can't do ${JSON.stringify(way)}`);
    return s;
  },
  warm = (l, ...way) => play(l, ...way).rooms.map((r) => r.warm),
  cant = (l, act, ...way) => assert.equal(R.step(l, play(l, ...way), act), null, `could do ${JSON.stringify(act)}`),
  same = assert.deepEqual;
const who = "mkg";
/* the night and the holes */
same(warm(house({ who, warm: 9 }, "...f"), wait), [8]);
same(warm(house({ who, warm: 9 }, "f..."), wait), [7]);
for (const [sky, left, right] of [
  [".", 7, 7],
  ["l", 6, 7],
  ["r", 7, 6],
  ["L", 5, 7],
  ["R", 7, 5],
  ["s", 7, 7],
  ["f", 6, 6],
]) {
  same(warm(house({ left: "w", who, warm: 9 }, sky + "."), wait), [left], `left ${sky}`);
  same(warm(house({ right: "w", who, warm: 9 }, sky + "."), wait), [right], `right ${sky}`);
}
same(warm(house({ roof: true, who, warm: 9 }, "s."), wait), [5]);
same(warm(house({ roof: true, who, warm: 9 }, "L."), wait), [7]);
/* what closes them */
same(warm(house({ left: "w", who, warm: 9 }, "L.", { plank: 1 }), put("plank", "left")), [8]);
same(warm(house({ left: "w", who, warm: 9 }, "l.", { blanket: 1 }), put("blanket", "left")), [8]);
{
  const l = house({ left: "w", who, warm: 9 }, "L.", { blanket: 1 }),
    s = play(l, put("blanket", "left"));
  same([s.rooms[0].warm, s.items.blanket], [5, 1], "a storm takes the blanket down");
  const q = house({ roof: true, who, warm: 9 }, "s.", { blanket: 1, pot: 1 });
  same(play(q, put("blanket", "roof")).items.blanket, 1, "snow brings it down from the roof");
  same(warm(q, put("pot", "roof")), [8], "the pot catches the snow");
  same(play(q, put("pot", "roof")).items.tea, 1);
  same(warm({ ...q, sky: ".." }, put("pot", "roof")), [7], "no snow, no help");
}
/* fire */
const cold = { who, warm: 5, stove: true },
  fuel = { log: 1, plank: 1, chair: 1, match: 1 };
same(warm(house(cold, "......", fuel), put("log", "stove"), wait, wait, wait), [10], "a log burns for three hours");
same(warm(house(cold, "......", fuel), put("plank", "stove"), wait, wait), [8]);
same(warm(house(cold, "......", fuel), put("chair", "stove"), wait), [6]);
same(play(house(cold, "...", fuel), put("chair", "stove")).items.match, undefined, "that took the match");
cant(house(cold, ".....", fuel), put("log", "stove"), put("chair", "stove"), wait);
cant(house(cold, "...", { log: 1 }), put("log", "stove"));
cant(house(cold, "...", { log: 1, match: 1 }), put("match", "stove"));
{
  const l = house({ ...cold, left: "w", right: "w" }, "l..", { log: 1, match: 2 }),
    s = play(l, put("log", "stove"));
  same([s.rooms[0].warm, s.rooms[0].lit, s.rooms[0].fuel], [1, false, 3], "wind in the room blows the fire out");
  assert(R.step(l, s, put("match", "stove")).rooms[0].lit, "a second match lights the rest");
  assert(play({ ...l, sky: "s.." }, put("log", "stove")).rooms[0].lit, "an open window alone does not");
}
same(warm(house({ ...cold, warm: 11 }, "...", fuel), put("log", "stove")), [R.TOP], "no warmer than that");
/* tea */
{
  const l = house({ ...cold, roof: true }, "s...", { pot: 1, log: 1, match: 1 });
  same(warm(l, put("pot", "roof"), put("log", "stove"), put("tea", "stove")), [9]);
  same(play(l, put("pot", "roof"), put("log", "stove"), put("tea", "stove")).items.pot, 1, "the pot can be used again");
  cant(l, put("tea", "stove"), put("pot", "roof"));
}
/* doors */
{
  const l = house({ right: "d", who, warm: 9 }, "R..", { chair: 1, log: 1, plank: 1, table: 1, blanket: 1 });
  same(warm(l, wait), [5], "a storm pushes the door open");
  same(warm(l, wait, shut("right")), [4]);
  same(warm(l, wait, wait), [3]);
  for (const i of ["chair", "log", "plank", "table"]) same(warm(l, put(i, "right")), [8], i);
  cant(l, put("blanket", "right"));
  assert(R.fits(l, play(l, wait), "blanket", 0, "right"), "an open door is a hole");
  const w = house({ left: "w", who, warm: 9 }, "..", { chair: 1, log: 1, table: 1 });
  cant(w, put("chair", "left"));
  cant(w, put("log", "left"));
  same(warm(w, put("table", "left")), [8]);
}
/* taking down, chopping, wrapping */
{
  const l = house({ left: "w", axe: true, who, warm: 3 }, "......", { plank: 1, table: 1, blanket: 1 });
  same(play(l, put("plank", "left"), take("left")).items.plank, 1);
  cant(l, put("table", "left"), put("plank", "left"));
  cant(l, take("left"));
  same(play(l, put("table", "axe")).items, { plank: 3, blanket: 1 });
  same(play(l, wait, wait).frozen, 0, "at 0° they leave");
  const s = play(l, put("blanket", "people"), wait);
  same([s.rooms[0].warm, s.frozen], [-1, -1], "a blanket carries them below zero");
  same(play(l, put("blanket", "people"), wait, wait).frozen, 0, "but only to -3°");
  same(play(l, put("blanket", "people"), take("people")).frozen, 0);
}
/* two rooms */
{
  const l = house(
    { who: "g", warm: 4 },
    "......",
    { log: 1, match: 1, plank: 1, blanket: 1 },
    { who: "mk", warm: 4, stove: true },
  );
  same(warm(l, wait), [3, 3]);
  same(warm(l, put("log", "stove", 1)), [4, 5], "warm air goes up");
  same(warm(l, put("plank", "hatch", 1), put("log", "stove", 1)), [2, 5], "but not through a closed hatch");
  const s = play(l, move(0));
  same([s.rooms[0].who, s.rooms[1].who.length], ["", 3]);
  cant(l, move(0), put("plank", "hatch", 1));
  cant(l, put("plank", "hatch", 0));
  const cellar = house({ warm: 1 }, "....", {}, { who, warm: 9 });
  same(play(cellar, wait, wait).frozen, -1, "an empty room may freeze");
  const both = play(l, put("blanket", "people", 0), move(0));
  assert(both.rooms[1].wrapped, "the blanket comes along");
}
/* somebody knocks */
{
  const knock = (hour, brings, at = "right") => ({ hour, at, who: "miller", brings }),
    l = { ...house({ right: "d", who, warm: 9 }, "....", { chair: 1 }), knocks: [knock(1, "log")] },
    s = play(l, wait, wait);
  same(
    [s.rooms[0].warm, s.rooms[0].open.right, s.items],
    [6, true, { chair: 1, log: 1 }],
    "the door stays open behind them",
  );
  same(play(l, wait, wait, shut("right")).rooms[0].warm, 5);
  const no = play(l, put("chair", "right"), wait);
  same([no.rooms[0].warm, no.rooms[0].open.right, no.items], [7, false, {}], "nobody gets past a chair");
  same(
    play(l, put("chair", "right"), take("right")).items,
    { chair: 1, log: 1 },
    "taken away in the hour itself is early enough",
  );
  same(play(l, wait, put("chair", "right")).items, {}, "and so is putting it there");
  same(play(l, wait, wait, wait).items.log, 1, "they come once");
  const wind = { ...house({ ...cold, right: "d" }, "..R..", { log: 1, match: 1 }), knocks: [knock(2, "plank")] },
    out = play(wind, put("log", "stove"), wait, wait);
  same([out.rooms[0].lit, out.items.plank], [false, 1], "the wind comes in with them");
  const two = {
    ...house({ who: "g", warm: 9 }, "...", {}, { left: "d", right: "d", who: "mk", warm: 9 }),
    knocks: [knock(0, "tea", "left"), knock(0, "table")],
  };
  same(play(two, wait).items, { tea: 1, table: 1 }, "two at once, and always downstairs");
  same(play(two, wait).rooms[1].open, { left: true, right: true });
  same(
    R.ahead(two, R.start(two))
      .filter((e) => e.what === "came")
      .map((e) => [e.room, e.at]),
    [
      [1, "left"],
      [1, "right"],
    ],
  );
}
/* the search finds the best end: compared with trying everything in small houses */
{
  const d = P.dice(3);
  for (let i = 0; i < 90; i++) {
    const n = (k) => Math.floor(d() * k),
      l = house(
        { left: ".w"[n(2)], right: ".wd"[n(3)], roof: !n(2), stove: true, axe: !n(2), who, warm: 3 + n(5) },
        Array.from({ length: 5 }, () => ".lrsLRf"[n(7)]).join(""),
        Object.fromEntries(["plank", "log", "blanket", "pot", "table", "match"].filter(() => n(2)).map((k) => [k, 1])),
      );
    if (i >= 60 && l.rooms[0].right === "d")
      l.knocks = [0, 1].slice(n(2)).map(() => ({
        hour: n(5),
        at: "right",
        who: "miller",
        brings: ["log", "match", "plank", "tea", "blanket"][n(5)],
      }));
    let best = -99;
    const all = (s) => {
      if (s.done) {
        if (R.won(s)) best = Math.max(best, R.coldest(s));
        return;
      }
      for (const a of R.choices(l, s)) all(R.step(l, s, a));
    };
    all(R.start(l));
    const { way } = R.solve(l, R.start(l));
    assert.equal(way ? R.coldest(R.after(l, R.start(l), way)) : -99, best, `not the best end: ${JSON.stringify(l)}`);
  }
}

/* ---------- the nights ---------- */
const table = process.argv[2] === "table";
let bad = 0;
const ok = (yes, ...say) => {
  if (yes) return;
  bad++;
  console.log("BAD", ...say);
};
ok(chapters.length === 9 && chapters.every((c) => c.levels.length === 5), "not nine chapters of five nights");
/** The first thirty, from before anybody knocked. */
const OLD = 30;
/** Who had better stay outside: "night.thing". Everybody else has to be let in for three stars. */
const NOT_NOW = ["not-now.log", "both-at-once.plank", "second-knock.blanket"];
ok(new Set(levels.map((l) => l.id)).size === levels.length, "two nights with the same id");
const cards = [...readFileSync("src/main.ts", "utf8").matchAll(/^ {2}(\w+): \[\s*\(q\)/gm)].map((m) => m[1]),
  known = new Set();
/** What a player has to know to read a night. */
const needs = (l) => {
  const all = ["night"],
    any = (f) => l.rooms.some(f);
  if (any((r) => r.left === "w" || r.right === "w")) all.push("window");
  if (any((r) => r.stove)) all.push("stove");
  if (/[lr]/.test(l.sky)) all.push("wind");
  if (/[LR]/.test(l.sky)) all.push("storm");
  if (l.sky.includes("f")) all.push("frost");
  if (any((r) => r.roof)) all.push("roof");
  if (any((r) => r.axe)) all.push("axe");
  if (any((r) => /[do]/.test((r.left ?? "") + (r.right ?? "")))) all.push("door");
  if (l.items.blanket) all.push("blanket");
  if (l.items.pot) all.push("pot");
  if (l.rooms.length > 1) all.push("two", "hatch");
  if (l.knocks) all.push("knock");
  return all;
};
for (const [n, l] of levels.entries()) {
  for (const k of l.fresh ?? []) {
    ok(cards.includes(k), l.id, "explains", k, "but there is no card for it");
    ok(!known.has(k), l.id, "explains", k, "again");
    known.add(k);
  }
  for (const k of needs(l)) ok(known.has(k), l.id, "shows", k, "before it was explained");
  ok((l.fresh ?? []).length <= 2, l.id, "explains too much at once");
  ok(l.rooms.length < 3 && l.sky.length >= 4 && l.sky.length <= 9, l.id, "does not fit on the screen");
  ok(Object.keys(l.items).length <= 7, l.id, "has too many things for the shelf");
  ok(l.rooms.map((r) => r.who ?? "").join("").length === 3, l.id, "somebody is missing");
  const { way, seen } = R.solve(l, R.start(l));
  if (!way) {
    ok(false, l.id, "can't be done");
    continue;
  }
  const best = R.coldest(R.after(l, R.start(l), way));
  ok(best === l.stars[1], l.id, "three stars take", l.stars[1], "but", best, "is the most");
  ok(l.stars[0] >= 1 && l.stars[0] < l.stars[1], l.id, "has strange stars", l.stars);
  ok(seen < 40000, l.id, "takes too long to think about:", seen);
  /* nothing on the shelf is there for show */
  for (const i of Object.keys(l.items)) {
    const less = { ...l, items: { ...l.items, [i]: l.items[i] - 1 } },
      q = R.solve(less, R.start(less)).way;
    ok(!q || R.coldest(R.after(less, R.start(less), q)) < best, l.id, "does not need every", i);
  }
  /* a knock is worth thinking about: the wrong answer costs two degrees or more, and what is brought is used */
  ok(!l.knocks === n < OLD, l.id, "has a knock in an old night, or none in a new one");
  for (const k of l.knocks ?? []) {
    const low = l.rooms.at(-1),
      but = (q) => ({ ...l, knocks: l.knocks.map((o) => (o === k ? q : o)) }),
      end = (q) => {
        const { way } = R.solve(q, R.start(q));
        return way ? R.coldest(R.after(q, R.start(q), way)) : -99;
      };
    ok(low[k.at] === "d" && k.hour < l.sky.length, l.id, "has a knock where no door is");
    const let_ = P.answers(l, k, true),
      shut_ = P.answers(l, k, false),
      not = NOT_NOW.includes(`${l.id}.${k.brings}`);
    ok(
      not ? shut_ === best && let_ <= best - 2 : let_ === best && shut_ <= best - 2,
      l.id,
      k.brings,
      "let in",
      let_,
      "or not",
      shut_,
    );
    ok(not || end(but({ ...k, brings: "nothing" })) < best, l.id, "does not need the", k.brings, "that is brought");
  }
  const w = P.wanders(l, 300),
    [one, two] = [1, 2].map((deep) => {
      const s = P.hurries(l, deep);
      return R.won(s) ? R.coldest(s) : -1;
    });
  /* a night that shows something new may be easy */
  const first = !!l.fresh;
  ok(w <= (n < 2 ? 0.65 : first ? 0.5 : 0.05), l.id, "is won by trying anything:", w);
  if (n > 2) ok(two < best, l.id, "takes no thinking ahead");
  if (!first) ok(one < l.stars[0], l.id, "is too easy for this late:", one);
  if (table)
    console.log(
      `${Math.floor(n / 5) + 1}-${(n % 5) + 1} ${l.id.padEnd(14)} ${l.sky.padEnd(9)} best ${String(best).padStart(2)}°, two stars ${l.stars[0]}°, anything ${String(Math.round(w * 100)).padStart(2)}%, next hour only ${one < 0 ? "too cold" : one + "°"}, two hours ${two < 0 ? "too cold" : two + "°"}, houses ${seen}`,
    );
}
/* the first night in which the wind turns: whoever waits until it has turned and then takes the plank down gets through, also with an hour
   wasted or one hour later. Whoever leaves the plank where it is does not */
{
  const l = levels.find((l) => l.id === "it-turns"),
    hours = [...l.sky].map((_, i) => i),
    ends = (late, wasted) => wasted.flatMap((w) => [true, false].map((first) => P.reacts(l, late, w, first)));
  ok(!ends(0, [-1, ...hours]).includes(0), l.id, "is lost in the hour the wind turns:", ends(0, [-1, ...hours]).join());
  ok(!ends(1, [-1]).includes(0), l.id, "is lost an hour after the wind has turned:", ends(1, [-1]).join());
  ok(!ends(99, [-1, ...hours]).some(Boolean), l.id, "is won without taking the plank down");
  /* what the game shows then is right, and enough: after the plank and two logs nothing is done that isn't shown */
  let s = R.start(l),
    shown = 0;
  const begins = [
    { do: "put", item: "plank", room: 0, at: "right" },
    ...[1, 2].map(() => ({ do: "put", item: "log", room: 0, at: "stove" })),
  ];
  while (!s.done) {
    const a = begins[s.hour] ?? R.turned(l, s);
    shown += s.hour >= begins.length && !!a;
    s = R.step(l, s, a ?? { do: "wait" });
  }
  ok(R.won(s) && shown === 2, l.id, "is lost by doing only what is shown:", R.coldest(s), shown);
}
/* after a loss the card leads to the last hour from which the night can still be won, and a phone has the time to look for it */
{
  let lost = 0,
    far = 0,
    slow = 0;
  for (const l of levels)
    for (const deep of [1, 2]) {
      const hours = [];
      if (R.won(P.hurries(l, deep, hours))) continue;
      const t = process.cpuUsage(),
        to = R.lastGood(l, hours),
        { user } = process.cpuUsage(t);
      slow = Math.max(slow, user / 1000);
      lost++;
      far += to < hours.length - 1;
      ok(R.solve(l, hours[to]).way, l.id, "the card leads to an hour from which nobody gets through:", to);
      ok(!hours[to + 1] || !R.solve(l, hours[to + 1]).way, l.id, "the card leads further back than it has to:", to);
    }
  ok(lost > 30 && far > lost / 2, "too few losses to say anything:", lost, far);
  ok(slow < 400, "it takes long to find the last good hour:", slow.toFixed(0), "ms");
  if (process.argv[2] === "table")
    console.log(`${lost} losses, ${far} need more than one hour back, slowest ${slow.toFixed(0)} ms`);
}
/* the card says that the storm did it only where that is true: the same moves in calm hours would have kept them warm until then */
{
  const d = P.dice(11),
    says = { torn: 0, burst: 0, open: 0, fire: 0 };
  let lost = 0,
    silent = 0,
    told = 0,
    right = 0;
  for (const l of levels)
    for (let i = 0; i < 12; i++) {
      const hours = [],
        went = [];
      let s = R.start(l);
      while (!s.done) {
        const all = R.choices(l, s),
          log = [],
          a = all[Math.floor(d() * all.length)];
        hours.push(s);
        s = R.step(l, s, a, log);
        went.push({ a, log });
      }
      if (R.won(s)) continue;
      lost++;
      const to = R.lastGood(l, hours),
        storm = R.stormTook(l, hours, went, to, s),
        calm = { ...l, sky: l.sky.slice(0, hours[to].hour) + l.sky.slice(hours[to].hour).replace(/[LR]/g, ".") },
        q = R.after(
          calm,
          hours[to],
          went.slice(to).map((w) => w.a),
        ),
        blew = went
          .slice(to)
          .flatMap((w) => w.log)
          .filter((e) => e.what === "hole" && e.at !== "roof" && e.room === s.frozen),
        holes = blew.filter((e) => e.by === -3);
      if (storm) {
        says[storm.how]++;
        says.fire += storm.fire;
        if (storm.fire)
          ok(
            went.slice(to).some((w) => w.log.some((e) => e.what === "blown" && e.room === s.frozen)),
            l.id,
            "no storm blew the fire out",
          );
        if (storm.fire && q)
          ok(
            storm.warm <= q.rooms[s.frozen].warm - s.rooms[s.frozen].warm + went.length - to,
            l.id,
            "the fire wasn't worth",
            storm.warm,
          );
        if (q) {
          told++;
          right += Math.abs(q.rooms[s.frozen].warm - s.rooms[s.frozen].warm - storm.warm) <= 1;
        }
        ok(!q || q.frozen < 0, l.id, "the card blames the storm, but they would have gone without it");
        ok(
          storm.warm > 0 && (storm.fire || storm.warm <= blew.reduce((n, e) => n - e.by, 0)),
          l.id,
          "the card says what the storm didn't take:",
          storm.warm,
        );
        if (storm.how !== "open")
          ok(
            went.some((w) => w.log.some((e) => e.what === storm.how && e.room === s.frozen)),
            l.id,
            "nothing was",
            storm.how,
          );
      } else if (q && q.frozen < 0) {
        silent++;
        ok(!holes.length, l.id, "a storm came in and decided it, and nobody says so");
      }
    }
  ok(right >= told * 0.95, "the degrees are not the ones a quiet night would have kept:", right, "of", told);
  ok(Math.min(...Object.values(says)) > 0, "a sentence about the storm that nobody reads:", JSON.stringify(says));
  if (process.argv[2] === "table")
    console.log(
      `${lost} careless losses, the storm did it:`,
      says,
      "without a hole:",
      silent,
      "degrees right:",
      right,
      "of",
      told,
    );
}
/* the door that a storm pushed open stays open, and an hour later the wind comes in through it: that is the storm's work, too */
{
  const l = levels.find((l) => l.id === "two-doors"),
    hours = [],
    went = [];
  let s = R.start(l);
  while (!s.done) {
    const log = [],
      a = { do: "wait" };
    hours.push(s);
    s = R.step(l, s, a, log);
    went.push({ a, log });
  }
  const storm = R.stormTook(l, hours, went, 0, s);
  ok(storm?.how === "burst" && storm.warm === 5, "two doors, only waiting:", JSON.stringify(storm));
}
ok(cards.length === known.size, "cards that no night shows:", cards.filter((k) => !known.has(k)).join());
if (bad) {
  console.log(`keep-them-warm: ${bad} things are wrong`);
  process.exit(1);
}
console.log(`keep-them-warm: all ${levels.length} nights can be won, and none of them by luck`);
