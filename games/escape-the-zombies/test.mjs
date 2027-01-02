// The rules do what the cards in the game say, every floor has a way out, and no floor is won without thinking.
// node test.mjs          everything
// node test.mjs table    how the simulated players do on each floor, for balancing
// node test.mjs days     only the floors of the day, and how they are spread
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { pack, unpack } from "./src/code.ts";
import { DAYS } from "./src/days.ts";
import { chapters, levels } from "./src/levels.ts";
import { chart, doomed, gropes, lively, LONG, matters, SHORT } from "./src/make.ts";
import { bitten, dice, hurries, plans, wanders } from "./src/players.ts";
import * as R from "./src/rules.ts";
import { todayOf, weekday } from "./src/today.ts";

/* ---------- a year of floors of the day, a few at a time ---------- */
/** What a weekday has to have on it, Monday first. */
const ABOUT = [/a[^]*b|b[^]*a/, /m/, /#/, /o/, /f/, /1/, /r/];
/** What is wrong with the floor of one day. */
const wrongWith = (day) => {
  const l = todayOf(day),
    f = R.read(l.map),
    c = chart(f, 3500),
    way = R.solve(f),
    out = [],
    no = (yes, ...t) => yes || out.push(`day ${day}: ${t.join(" ")}`);
  if (!c || !way) return [`day ${day}: has no way out`];
  no(way.length === l.par - 2 && way.length === c.far[0], "the shortest way is", way.length, "not", l.par - 2);
  no(way.length >= SHORT && way.length <= LONG, "takes", way.length, "steps");
  no(f.w <= 6 && f.h <= 7, "is too big");
  no(ABOUT[weekday(day)].test(l.map.join("")), "has nothing of its weekday");
  /* the lazy ways */
  const luck = Math.max(...[3, 4].map((n) => gropes(c, dice(day * 9 + n), 300)));
  no(luck <= 0.08, "tapping at random with taking back gets out", luck);
  no(!hurries(f), "is won by just walking on");
  no(!plans(f, 1, dice(1)) || !plans(f, 1, dice(2)), "is won by looking one step ahead");
  no(lively(f, way), "is mostly waiting, or up and down");
  /* nobody says so when a floor is lost already */
  no(doomed(c, 3) === 0, "can be lost for good in the first three steps");
  no(doomed(c, 5) <= 0.16, "can be lost for good too soon:", doomed(c, 5));
  /* nothing is there for show, and no door could as well be open, or a wall */
  for (const [sign, n] of matters(l.map, way.length)) no(n > 1, "does not need", sign);
  return out;
};
if (!isMainThread) {
  const { part, of } = workerData;
  parentPort.postMessage(DAYS.flatMap((_, day) => (day % of === part ? wrongWith(day) : [])));
  process.exit();
}
const OF = 4,
  year = Promise.all(
    Array.from(
      { length: OF },
      (_, part) =>
        new Promise((done, fail) => {
          const w = new Worker(new URL(import.meta.url), { workerData: { part, of: OF } });
          w.once("message", done);
          w.once("error", fail);
        }),
    ),
  );
let bad = 0;
const ok = (yes, ...t) => {
  if (!yes) {
    bad++;
    console.log("BAD", ...t);
  }
};
const [RIGHT, DOWN, LEFT, _UP, WAIT, WIND] = [0, 1, 2, 3, 4, 5];
/** Does these moves on a small floor and gives back where that ends. */
const after = (map, ...moves) => {
  const f = R.read(map);
  let s = f.start;
  const log = [];
  for (const m of moves) s = s && R.step(f, s, m, log);
  return Object.assign(s ?? {}, { possible: !!s, log: log.map((e) => e.what).join(" ") });
};

/* ---------- the rules, one small room each ---------- */
{
  const open = ["+-+-+-+-+-+", "|@       z|", "+ + + + + +", "|        E|", "+-+-+-+-+-+"];
  ok(after(open, WAIT).zombies[0].at === 3, "a zombie does not come closer");
  ok(after(open, WAIT, WAIT, WAIT, WAIT).over === "bitten", "a zombie does not bite");
  ok(after(open, RIGHT).zombies[0].at === 3 && after(open, RIGHT, RIGHT).over === "bitten", "walks through a zombie");
  ok(!after(open, LEFT).possible, "walks out of the building");
  ok(after(open, DOWN, RIGHT, RIGHT).over === "bitten", "slips past under a zombie");
  const wall = ["+-+-+-+-+-+", "|@    |  z|", "+ + + + + +", "|        E|", "+-+-+-+-+-+"];
  ok(after(wall, WAIT, WAIT, WAIT, WAIT).zombies[0].at === 3, "a zombie walks around a wall");
  ok(after(wall, DOWN, WAIT).zombies[0].at === 8, "a wall does not leave the other way open");
}
{
  const m = ["+-+-+-+-+", "|@ a  AE|", "+-+-+-+-+"];
  ok(
    after(m, RIGHT, RIGHT, RIGHT, RIGHT).log === "take open",
    "a key does not open its door",
    after(m, RIGHT, RIGHT, RIGHT, RIGHT).log,
  );
  ok(after(m, RIGHT, RIGHT, RIGHT, RIGHT).over === "out", "the way out is not the way out");
  ok(!after(["+-+-+-+-+", "|@ b  AE|", "+-+-+-+-+"], RIGHT, RIGHT, RIGHT).possible, "the wrong key fits");
  ok(
    !after(["+-+-+-+-+", "|@    AE|", "+-+-+-+-+"], RIGHT, RIGHT, RIGHT).possible,
    "a locked door opens without a key",
  );
  ok(
    after(["+-+-+-+-+", "|@ m  =E|", "+-+-+-+-+"], RIGHT, RIGHT, RIGHT, RIGHT).over === "out",
    "a mop does not break planks",
  );
}
{
  const s = after(["+-+-+-+-+-+", "|@ a m b E|", "+-+-+-+-+-+"], RIGHT, RIGHT, RIGHT);
  ok(s.hand.join() === "b" && s.items.get(2) === "a" && s.items.get(3) === "mop", "one hand holds more than one thing");
  const back = after(["+-+-+-+-+-+", "|@ a m b E|", "+-+-+-+-+-+"], RIGHT, RIGHT, LEFT);
  ok(back.hand.join() === "mop" && back.items.get(2) === "a", "what was put down can't be left alone");
}
{
  const m = ["+-+-+-+-+-+", "|@ m     z|", "+-+-+-+-+-+"],
    s = after(m, RIGHT, WAIT);
  ok(s.zombies[0].at === 2 && !s.over, "the zombie should stand right next to her");
  const hit = after(["+-+-+-+-+-+", "|@ m   z  |", "+-+-+-+-+-+"], RIGHT, RIGHT);
  ok(
    hit.log.includes("hit") && hit.zombies[0].at === -1 && !hit.hand.length && !hit.over,
    "the mop does not work, or does not break",
  );
}
{
  const push = ["+-+-+-+-+-+", "|@ #     E|", "+-+-+-+-+-+"];
  ok(after(push, RIGHT, RIGHT).boxes.has(3), "a cabinet can't be pushed");
  ok(!after(push, RIGHT, RIGHT, RIGHT).possible, "a cabinet goes onto the stairs");
  ok(!after(["+-+-+-+-+-+", "|@ # #   E|", "+-+-+-+-+-+"], RIGHT).possible, "two cabinets at once");
  ok(!after(["+-+-+-+-+-+", "|@ # a   E|", "+-+-+-+-+-+"], RIGHT).possible, "a cabinet hides a key");
  const plug = after(["+-+-+-+-+-+", "|@ # O   E|", "+-+-+-+-+-+"], RIGHT, RIGHT, RIGHT, RIGHT);
  ok(plug.over === "out" && plug.log === "plug", "a cabinet does not fill a hole");
  ok(!after(["+-+-+-+-+-+", "|@ O     E|", "+-+-+-+-+-+"], RIGHT).possible, "she walks into a hole");
  const fall = after(["+-+-+-+-+-+", "|@   O z E|", "+-+-+-+-+-+"], WAIT);
  ok(fall.zombies[0].at === -1 && fall.holes.has(2), "a zombie does not fall into a hole");
}
{
  ok(
    after(["+-+-+-+-+-+-+", "|@         r|", "+-+-+-+-+-+-+"], WAIT).zombies[0].at === 3,
    "a jogger does not take two steps",
  );
  const nap = ["+-+-+-+-+-+", "|@     s  |", "+ + + + + +", "|        E|", "+-+-+-+-+-+"];
  ok(!after(nap, RIGHT, WAIT, WAIT).zombies[0].awake, "he wakes up from far away");
  ok(
    after(nap, RIGHT, RIGHT).zombies[0].awake && after(nap, RIGHT, RIGHT).zombies[0].at === 3,
    "he sleeps on, or bites at once",
  );
  const ring = ["+-+-+-+-+-+-+", "|@ o   s   z|", "+ + + + + + +", "|          E|", "+-+-+-+-+-+-+"],
    s = after(ring, RIGHT, WIND);
  ok(
    s.zombies.every((z) => z.awake) && s.clock.at === 1 && s.clock.left === R.RING && !s.hand.length,
    "the clock wakes nobody",
  );
  let q = s;
  const f = R.read(ring);
  q = R.step(f, q, LEFT);
  q = R.step(f, q, DOWN);
  ok(!q.over && q.zombies.some((z) => z.at === 1), "they want her more than the clock");
  for (let i = 0; q.clock; i++) {
    ok(i < R.RING, "the clock never stops");
    q = R.step(f, q, WAIT);
  }
  ok(q.over || R.step(f, q, WAIT).zombies.some((z) => z.at !== 1), "they stay with a clock that is silent");
}
{
  const m = ["+-+-+-+-+-+", "|@   f   E|", "+-+-+-+-+-+"],
    s = after(m, RIGHT);
  ok(s.joined && after(m, RIGHT, RIGHT).friend === 1, "Tim does not follow");
  ok(after(m, RIGHT, RIGHT, RIGHT, RIGHT).over === "out", "they can't leave together");
  ok(!after(["+-+-+-+", "|@ E f|", "+-+-+-+"], RIGHT).possible, "she leaves without Tim");
  const two = after(["+-+-+-+-+-+", "|f @ a b E|", "+ + + + + +", "|         |", "+-+-+-+-+-+"], WAIT, RIGHT, RIGHT);
  ok(two.hand.join() === "a,b", "two people have two hands", two.hand);
  const bitten = after(["+-+-+-+-+-+", "|z   f @ E|", "+-+-+-+-+-+"], WAIT, WAIT);
  ok(bitten.over === "friend", "nobody bites Tim", bitten.over);
}

{
  /* a sliding door: 1 on an edge is the door, 1 on a square its mat, and Z R S T F H stand on such a mat */
  ok(
    after(["+-+-+-+-+", "|@ 11  E|", "+-+-+-+-+"], RIGHT, RIGHT).possible,
    "it does not open for who stands on its mat",
  );
  ok(!after(["+-+-+-+-+-+", "|@1  1   E|", "+-+-+-+-+-+"], RIGHT).possible, "a sliding door opens for nobody");
  ok(after(["+-+-+-+-+-+", "|@1  S   E|", "+-+-+-+-+-+"], RIGHT).possible, "somebody asleep is too light for the mat");
  ok(after(["+-+-+-+-+-+", "|@1  Z|  E|", "+-+-+-+-+-+"], RIGHT).possible, "a zombie is too light for the mat");
  ok(after(["+-+-+-+-+-+", "|@1  H   E|", "+-+-+-+-+-+"], RIGHT).possible, "a cabinet is too light for the mat");
  ok(!after(["+-+-+-+-+-+", "|@1  H 1 E|", "+-+-+-+-+-+"], RIGHT).possible, "one of two mats is enough");
  ok(!after(["+-+-+-+-+-+", "|@2  H 2 E|", "+-+-+-+-+-+"], RIGHT).possible, "the wrong mat opens a door");
  ok(
    after(["+-+-+-+-+-+", "|@1  z|1 E|", "+-+-+-+-+-+"], WAIT).zombies[0].at === 1,
    "he does not come up to a shut door",
  );
  ok(
    after(["+-+-+-+-+-+", "|@1  z|1 E|", "+-+-+-+-+-+"], WAIT, WAIT, WAIT).over === null,
    "he comes through a shut door",
  );
  ok(after(["+-+-+-+-+-+", "|@1z   H E|", "+-+-+-+-+-+"], WAIT).over === "bitten", "an open door is not open for him");
  /* alone it shuts behind the one who leaves the mat, with Tim behind her it stays open, for him too */
  const two = ["+-+-+-+-+-+-+", "|f @ 1  1  E|", "+-+-+-+-+-+-+"],
    one = two.map((l) => l.replace("f", " "));
  ok(!after(one, RIGHT, RIGHT, RIGHT).possible, "the door stays open without anybody");
  ok(after(two, WAIT, RIGHT, RIGHT, RIGHT, RIGHT).over === "out", "the door shuts between her and Tim");
}

/* ---------- the list of days ---------- */
{
  ok(DAYS.length === 364, "days", DAYS.length);
  ok(todayOf(20819).name === "Not without Tim", "1 January 2027 is a Friday, and has", todayOf(20819).name);
  ok(todayOf(5).id === "today" && todayOf(5).map.join() === todayOf(369).map.join(), "after a year it begins again");
  const seen = new Map();
  for (const [day, code] of DAYS.entries()) {
    const { map, way } = unpack(code);
    ok(pack(map, way) === code, "day", day, "is another one after packing");
    ok(map.every((l) => l.length === map[0].length) && /@/.test(map) && /E/.test(map), "day", day, "is broken");
    /* the same floor, or the same in a mirror */
    const turned = [map, map.map((l) => [...l].reverse().join("")), [...map].reverse()];
    turned.push(turned[1].toReversed());
    for (const m of turned) ok(!seen.has(m.join()), "day", day, "is day", seen.get(m.join()), "again");
    seen.set(map.join(), day);
    /* what is new on it is explained, to somebody who begins here */
    const fresh = todayOf(day).fresh;
    for (const [k, sign] of Object.entries({ sleeper: "s", runner: "r", mat: "1", tim: "f", clock: "o", hole: "O" }))
      ok(fresh.includes(k) === map.join("").includes(sign), "day", day, k, "and the card");
  }
}

/* ---------- the floors ---------- */
const deep = (f) => {
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14]) {
    let won = 0;
    for (let i = 0; i < 4; i++) if (plans(f, k, dice(i + 1))) won++;
    if (won > 2) return k;
  }
  return 99;
};
const table = process.argv[2] === "table";
ok(new Set(levels.map((l) => l.id)).size === levels.length, "two floors with one id");
ok(levels.length === 45 && chapters.every((c) => c.levels.length === 5), "45 floors, five in a chapter");
const met = new Set(),
  agos = [];
for (const [n, l] of process.argv[2] === "days" ? [] : levels.entries()) {
  const w = l.map[0].length;
  ok(l.map.length % 2 && w % 2 && l.map.every((r) => r.length === w), l.id, "the map is not straight");
  const f = R.read(l.map);
  ok(f.w <= 7 && f.h <= 9 && f.start.me >= 0 && f.exit >= 0, l.id, "too big, or somebody is missing");
  /* everything on the map was explained on a card, here or before */
  for (const k of l.fresh ?? []) met.add(k);
  const text = l.map.join("").replace(/[+|-]/g, " "),
    need = {
      zombie: /[zrstZRST]/,
      key: /[abc]/,
      mop: /[m=]/,
      cabinet: /[#H]/,
      hole: /O/,
      runner: /[rtRT]/,
      sleeper: /[stST]/,
      clock: /o/,
      tim: /[fF]/,
      mat: /[12ZRSTFH]/,
    };
  for (const [k, r] of Object.entries(need))
    ok(!r.test(text) || met.has(k), l.id, "shows", k, "without a word about it");
  /* the way out, also from the phone's point of view: the hint looks for it while the game runs */
  const q = R.search(f, f.start),
    way = q.run();
  ok(way, l.id, "has no way out");
  if (!way) continue;
  ok(q.seen() < 120000, l.id, "takes the hint too long:", q.seen());
  ok(
    l.par >= way.length + 1 && l.par <= way.length * 1.25 + 1,
    l.id,
    "three stars at",
    l.par,
    "the shortest way is",
    way.length,
  );
  /* nobody and nothing is there for show: without it the way is another one */
  const idle = [];
  l.map.forEach((r, y) => {
    if (y % 2)
      for (let x = 1; x < w; x += 2)
        if ("zrst#OambcofZRSTFH".includes(r[x])) {
          const bare = "ZRSTFH".includes(r[x]) ? "1" : " ",
            less = l.map.map((o, i) => (i === y ? o.slice(0, x) + bare + o.slice(x + 1) : o)),
            g = R.read(less),
            v = R.solve(g, g.start, 120000);
          if (v && v.length === way.length && !(v.length < 9)) idle.push(r[x]);
        }
  });
  ok(!idle.length, l.id, "does not need", idle.join(" "));
  /* a sliding door that is always shut or always open would make another floor of it */
  if (f.slides.size) {
    const wall = R.solve(
        { ...f, slides: new Map(), walls: new Set([...f.walls, ...f.slides.keys()]) },
        f.start,
        120000,
      ),
      gone = R.solve({ ...f, slides: new Map() }, f.start, 120000);
    ok(!wall || !gone, l.id, "can do without its sliding door");
    ok(gone?.length !== way.length, l.id, "is the same with the sliding door open");
  }
  let lucky = 0;
  const TRIES = 200;
  for (let i = 0; i < TRIES; i++) if (wanders(f, dice(i + 7), way.length * 3)) lucky++;
  const quick = hurries(f);
  /* bitten: the card says how many steps ago there was still a way out, and that is the truth */
  for (let i = 0; i < 3; i++) {
    const end = bitten(f, dice(i * 50 + n));
    if (!end) continue;
    const { past } = end;
    let real = 1;
    while (!R.solve(f, past[past.length - real])) real++;
    const look = R.lastWay(f, past);
    let says = "more";
    while (says === "more") says = look.run(150);
    ok(
      says === real && R.lastWay(f, past).run() === real,
      l.id,
      "there was a way out",
      real,
      "steps ago, it says",
      says,
    );
    agos.push(real);
  }
  if (table) {
    const calm = R.copy(f.start);
    calm.zombies = [];
    console.log(
      `${Math.floor(n / 5) + 1}-${(n % 5) + 1} ${l.id.padEnd(18)} way ${way.length}, alone ${R.solve(f, calm)?.length}, par ${l.par}, positions ${q.seen()}, wandering ${((lucky / TRIES) * 100).toFixed(0)}%, hurrying ${quick ? "wins" : "loses"}, thinks ahead ${deep(f)}`,
    );
  }
  if (n > 1) ok(!quick, l.id, "is won by just walking on");
  ok(lucky / TRIES <= (n < 5 ? 0.75 : 0.45), l.id, "is won by wandering about:", lucky / TRIES);
}
if (process.argv[2] !== "days")
  ok(agos.length > 90 && agos.filter((n) => n > 1).length > 20, "too few were bitten to say anything", agos.join(" "));
for (const t of (await year).flat()) ok(false, t);
if (table || process.argv[2] === "days")
  for (const d of [0, 1, 2, 3, 4, 5, 6]) {
    const ways = DAYS.flatMap((_, i) => (weekday(i) === d ? [todayOf(i).par - 2] : []));
    console.log(
      todayOf(d + 4).name.padEnd(16),
      [12, 13, 14, 15, 16, 17, 18].map((n) => `${n}: ${ways.filter((w) => w === n).length}`).join("  "),
    );
  }
console.log(
  bad
    ? `escape-the-zombies: ${bad} things are wrong`
    : `escape-the-zombies: all ${levels.length} floors and ${DAYS.length} days have a way out, and nobody finds it without thinking`,
);
process.exitCode = bad ? 1 : 0;
