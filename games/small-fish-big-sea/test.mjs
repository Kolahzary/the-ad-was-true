// Every sea: it can be won, without a bite, and with the pearl, also by somebody slow. And the rules one by one.
import { bot, steer } from "./src/bot.ts";
import { daily } from "./src/daily.ts";
import { DAYS } from "./src/days.ts";
import { CHAPTERS } from "./src/seas.ts";
import * as S from "./src/sea.ts";
let bad = 0;
const no = (...a) => (bad++, console.error("  ", ...a)),
  is = (a, b, what) => a !== b && no(what, "is", a, "not", b),
  /** A small sea of our own, with a boss far away behind a wall. */
  tank = (map, o = {}) => {
    const w = map[0].length;
    return S.begin({
      id: "t",
      name: "",
      foe: "",
      first: "",
      hunters: { A: 5, B: 3 },
      ...o,
      map: [...map, "#".repeat(w), "A" + ".".repeat(w - 2) + "a", ".".repeat(w), "#".repeat(w)],
    });
  },
  /** Pulls for some seconds, and says what happened. */
  pull = (s, x, y, secs) => {
    const l = [];
    for (let i = 0; i < secs * 60; i++) S.step(s, x, y, 1 / 60, (n) => l.push(n.t + (n.who ? n.who.kind : "")));
    return l;
  },
  big = (s, n) => ((s.size = n), s);
{
  const s = tank(["............", "@...0...1...", "............"]);
  is(pull(s, 1, 0, 1.3).join(), "eatbug", "the shrimp");
  is(pull(s, 1, 0, 1.4).join(), "", "somebody as big as you");
  const b = big(tank(["@.....1....."]), 2);
  is(pull(b, 1, 0, 5).includes("eatfish"), true, "somebody smaller");
}
{
  const s = tank(["@..", "...", "..."]);
  s.safe = 0;
  s.food = 6;
  pull(s, 0, 0, 0.1);
  is(s.size, 1, "nobody grows without a way to lunch");
}
{
  /* a gap of one tile: size 2 comes through, size 3 does not, however hard it pulls */
  const gap = ["......#.....", "@...........", "......#....."];
  for (const [n, through] of [
    [1, true],
    [2, true],
    [3, false],
    [5, false],
  ]) {
    const s = big(tank(gap), n);
    s.y = 1.5;
    s.x = 2.5;
    pull(s, 1, 0.02, 3);
    is(s.x > 7, through, `size ${n} behind the gap`);
  }
}
{
  /* teeth: seen, bitten, spat out, and then left alone for a moment */
  const s = tank(["............", "@.....B....b", "............"]);
  s.safe = 0;
  s.fish.find((f) => f.size === 3 && f.kind === "hunter").a = Math.PI;
  const l = pull(s, 0, 0, 4);
  is(l.includes("seenhunter") && l.includes("bitehunter"), true, "the hunter bites");
  is(s.hearts, 2, "one heart for one bite");
  const w = tank(["......#.....", "@.....#B...b", "......#....."]);
  w.safe = 0;
  is(pull(w, 0, 0, 3).length, 0, "nobody sees through a rock");
  const k = tank(["............", "@.....B....b", "............"]);
  k.cells[1] = "k" + k.cells[1].slice(1);
  k.safe = 0;
  is(pull(k, 0, 0, 2).includes("seenhunter"), false, "nobody sees into the kelp");
}
{
  /* the sleeper: slowly is fine, quickly is not */
  for (const [v, wakes] of [
    [0.5, false],
    [1, true],
  ]) {
    const s = tank(["..............", "@.....Z.......", "..............", "..............", ".............."]);
    s.y = 4.4;
    is(pull(s, v, 0, 3.4 / v).includes("wakeshark"), wakes, `at speed ${v} he wakes`);
  }
}
{
  /* thorns in front, soft behind */
  for (const [a, ends] of [
    [Math.PI, "stingspike"],
    [0, "eatspike"],
  ]) {
    const s = big(tank(["............", "@.....f.....", "............"]), 3),
      f = s.fish.find((q) => q.kind === "spike");
    s.safe = 0;
    s.x = f.x - 1.6;
    f.a = a;
    f.vx = 0;
    f.t = 9;
    const l = [];
    for (let i = 0; i < 40 && !l.length; i++)
      ((f.a = a), S.step(s, 1, 0, 1 / 60, (n) => l.push(n.t + (n.who?.kind ?? ""))));
    is(l[0], ends, "the one with thorns");
  }
}
{
  const net = { nets: [[3, 3.01, 0, 3, 5]] };
  is(
    pull(tank(["............", "@...........", "............"], net), 1, 0, 2.6).length,
    0,
    "small ones slip through the net",
  );
  const s = big(tank(["............", "@...........", "............"], net), 3);
  s.safe = 0;
  is(pull(s, 1, 0, 1.5).includes("net"), true, "big ones don't");
}

/* ---------- the seas ---------- */
const swim = (p, seed, care, pearl, slow, most = 170) => {
    const s = S.begin(p, seed),
      b = bot(care, pearl, slow);
    while (!s.over && s.time < most) {
      const [x, y] = s.time ? steer(b, s, 1 / 30) : [0.2, 0];
      S.step(s, x, y, 1 / 30);
    }
    return s;
  },
  shape = (p) => {
    const all = p.map.join("");
    if (p.map.some((r) => r.length !== 16)) no(p.name, "is not 16 wide");
    if (/[^#k<>^v@*0-5fjxZA-Da-d.]/.test(all)) no(p.name, "has a strange letter");
    for (const c of ["@", "*"]) is(all.split(c).length, 2, `${p.name}: number of ${c}`);
    for (const c of Object.keys(p.hunters))
      if (!all.includes(c) || !all.includes(c.toLowerCase())) no(p.name, "has no round for", c);
    /* there is enough to eat without counting on shrimp that come back */
    const worth = { 0: 1, 1: 2, 2: 4, 3: 7, 4: 12, 5: 20, f: 4 };
    const food = [...all].reduce((n, c) => n + (worth[c] ?? 0), 0),
      need = S.NEED.slice(1, p.hunters.A + 1).reduce((a, b) => a + b, 0);
    if (food < need * 1.08) no(p.name, "has food for", food, "of", need);
  },
  seas = CHAPTERS.flatMap((c) => c.seas),
  told = [];
is(seas.length, 15, "seas");
is(new Set(seas.map((p) => p.id)).size, 15, "ids");
for (const p of seas) {
  shape(p);
  /* somebody whose hand is a quarter of a second late */
  let won = 0;
  for (let i = 0; i < 6; i++) won += swim(p, 20 + i, 1, 0, 0.25).over === "won";
  if (won < 3) no(p.name, "is won only", won, "times of 6 by somebody slow");
  told.push(won);
  /* all three stars, in one go or in several */
  let whole = false,
    pearl = false;
  for (let i = 0; i < 60 && !(whole && pearl); i++) {
    const s = swim(p, 50 + i, 1, pearl ? 0 : i % 4, (i % 3) * 0.1);
    if (s.over !== "won") continue;
    whole ||= !s.bites;
    pearl ||= s.pearl.got;
  }
  if (!whole) no(p.name, "is never won without a bite");
  if (!pearl) no(p.name, "is never won with the pearl");
}
/* and the seas of the day */
if (new Set(DAYS).size !== DAYS.length || DAYS.length < 366) no("days", DAYS.length);
for (const d of DAYS) shape(daily(d));
let days = 0;
for (let i = 3; i < DAYS.length; i += 40) {
  const p = daily(DAYS[i]);
  let won = 0;
  for (let k = 0; k < 6 && won < 2; k++) won += swim(p, 7 + k, 1, 0, 0.12).over === "won";
  if (won < 2) no("day", DAYS[i], "is too hard");
  days++;
}
console.log(`15 seas: somebody slow wins ${told.join(" ")} times of 6; ${DAYS.length} seas of the day, ${days} swum`);
if (bad) process.exit(1);
