// Every sea: it can be won, without a bite, and with the pearl, also by somebody slow. And the rules one by one.
import { bot, steer } from "./src/bot.ts";
import { daily } from "./src/daily.ts";
import { DAYS } from "./src/days.ts";
import { CHAPTERS } from "./src/seas.ts";
import * as S from "./src/sea.ts";
import { play, think, WAYS } from "./thinker.mjs";
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
// node test.mjs   shares the seas out over at most 4 processes, or as many as SHARES says
const [share, shares] = process.argv.slice(2).map(Number);
if (!shares) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    codes = await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise((done) => fork(import.meta.filename, [String(i), String(n)]).on("exit", (c) => done(c ?? 1))),
      ),
    );
  process.exit(codes.some((c) => c !== 0) ? 1 : 0);
}
let turn = 0;
/** Is this one ours? */
const mine = () => turn++ % shares === share;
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
{
  /* the turtle: under her nobody sees you, and she takes you along, even against the stream */
  const map = ["............", "............", "T....B.b...t", "............", "............"],
    s = tank(map, { hunters: { A: 5, B: 4 } });
  s.x = 0.7;
  s.y = 2.6;
  s.safe = 0;
  is(pull(s, 0, 0, 7).filter((t) => t !== "tired").length, 0, "nobody sees you under the turtle");
  is(s.x > 9, true, "she takes you along");
  const b = big(tank(map, { hunters: { A: 5, B: 5 } }), 4);
  b.x = 0.7;
  b.y = 2.6;
  b.safe = 0;
  is(pull(b, 0, 0, 5).includes("bitehunter"), true, "size 4 is too big for that");
  for (const under of [true, false]) {
    const u = tank(["<<<<<<<<<<<<", "<<<<<<<<<<<<", "T<<<<<<<<<<t", "<<<<<<<<<<<<", "<<<<<<<<<<<<"]);
    if (!under) u.fish = u.fish.filter((f) => f.kind !== "turtle");
    u.x = 0.6;
    u.y = 2.5;
    pull(u, 0, 0, 5);
    is(u.x > 5, under, "against the stream");
  }
}

{
  /* two turtles meet again and again, however long their ways are */
  const p = CHAPTERS.flatMap((c) => c.seas).filter((q) => q.map.join("").includes("U"));
  is(p.map((q) => q.id).join(), "d5", "the seas with two turtles");
  const s = S.begin(p[0], 1),
    two = s.fish.filter((f) => f.kind === "turtle");
  let last = 0,
    longest = 0;
  s.safe = 1e9;
  while (s.time < 300 && !s.over) {
    s.safe = 1e9;
    S.step(s, 0, 0, 1 / 30);
    if (Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y) <= 3) last = s.time;
    longest = Math.max(longest, s.time - last);
  }
  is(
    s.time >= 300 && longest <= 20,
    true,
    `the two turtles are apart for ${longest.toFixed(1)} s, after ${s.time.toFixed(0)} s`,
  );
}

{
  /* the octopus: nobody sees you in his ink, at any size, for a while, and then he needs a rest */
  const map = ["............", "............", "o@...B.....b", "............", "............"];
  for (const size of [1, 4]) {
    const s = big(tank(map, { hunters: { A: 6, B: 5 } }), size),
      b = s.fish.find((f) => f.kind === "hunter" && !f.boss);
    s.safe = 0;
    b.a = Math.PI;
    b.ends = [b.ends[0], b.ends[0]];
    is(pull(s, 0, 0, 0.1).includes("inkoctopus"), true, `size ${size} gives him a fright`);
    s.x = 1;
    is(pull(s, 0, 0, S.INK - 1.2).includes("seenhunter"), false, `nobody sees size ${size} in the ink`);
    is(s.hidden, true, "hidden in the ink");
    b.a = Math.PI;
    const l = pull(s, 0, 0, 3);
    is(l.includes("seenhunter"), true, "and when it is gone they do");
    is(l.includes("inkoctopus"), false, "he needs a rest");
  }
  const far = tank(map);
  far.x = 6;
  is(pull(far, 0, 0, 2).includes("inkoctopus"), false, "nobody near, no fright");
  /* the stream takes the cloud along, and a rock stops it */
  const r = tank([">>>>>>>>#...", "@o>>>>>>#...", ">>>>>>>>#..."]);
  r.y = 1.5;
  pull(r, 0, 0, 0.1);
  const from = r.ink[0].x;
  pull(r, 0, 0, 1);
  is(r.ink[0].x - from > 2.5, true, "the ink goes with the stream");
  pull(r, 0, 0, 3);
  is(r.ink[0].x < 7.5, true, "and not into the rock");
  /* somebody was after you before it got dark, and comes to look: whoever waits there is bitten, and it is told that it was in the ink */
  for (const away of [0, 1]) {
    const s = big(
        tank(["............", "............", "...@o...B...", "............", "............"], {
          hunters: { A: 6, B: 5 },
        }),
        1,
      ),
      b = s.fish.find((f) => f.kind === "hunter" && !f.boss),
      bites = [];
    Object.assign(b, { a: Math.PI, ends: [b.ends[0], b.ends[0]], mood: "hunt", t: 7, tx: s.x, ty: s.y });
    s.safe = 0;
    for (let n = 0; n < 60; n++)
      S.step(s, away ? -0.4 : 0, away ? -1 : 0, 0.05, (k) => k.t === "bite" && bites.push(k.dark));
    is(
      bites.join(),
      away ? "" : "sought",
      away ? "whoever swims on isn't bitten" : "whoever waits in the ink is bitten there",
    );
  }
  /* somebody on their round knows nothing of you, and bumps into you all the same */
  {
    const s = big(
        tank(["............", "............", "...@o...B...", "............", "............"], {
          hunters: { A: 6, B: 5 },
        }),
        1,
      ),
      b = s.fish.find((f) => f.kind === "hunter" && !f.boss),
      bites = [];
    Object.assign(b, {
      a: 0,
      ends: [
        [1.5, 2.5],
        [1.5, 2.5],
      ],
      leg: 0,
    });
    s.safe = 0;
    for (let n = 0; n < 100; n++) S.step(s, 0, 0, 0.05, (k) => k.t === "bite" && bites.push(k.dark));
    is(bites[0], "met", "somebody on their round bumps into you");
  }
  /* what stings, stings in the dark too */
  const j = tank(["@.o..j......"]);
  j.safe = 0;
  is(pull(j, 1, 0, 2.5).includes("stingjelly"), true, "a jellyfish in the ink");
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
  shape = (p, wide = 16) => {
    const all = p.map.join("");
    if (p.map.some((r) => r.length !== wide)) no(p.name, "is not", wide, "wide");
    if (/[^#k<>^v@*0-5fjxoZA-Da-dTtUu.]/.test(all)) no(p.name, "has a strange letter");
    for (const c of ["@", "*"]) is(all.split(c).length, 2, `${p.name}: number of ${c}`);
    for (const c of "TU") is(all.includes(c), all.includes(c.toLowerCase()), `${p.name}: both ends for ${c}`);
    for (const c of Object.keys(p.hunters))
      if (!all.includes(c) || !all.includes(c.toLowerCase())) no(p.name, "has no round for", c);
    /* there is enough to eat without counting on shrimp that come back */
    const worth = { 0: 1, 1: 2, 2: 4, 3: 7, 4: 12, 5: 20, f: 4 };
    const teeth = Object.values(p.hunters).filter((n) => n < p.hunters.A),
      food = [...all].reduce((n, c) => n + (worth[c] ?? 0), 0) + teeth.reduce((n, k) => n + worth[k], 0),
      need = S.NEED.slice(1, p.hunters.A + 1).reduce((a, b) => a + b, 0);
    if (food < need * 1.08) no(p.name, "has food for", food, "of", need);
  },
  every = CHAPTERS.flatMap((c) => c.seas),
  seas = every.slice(0, 15),
  told = [];
is(every.length, 35, "seas");
is(new Set(every.map((p) => p.id)).size, 35, "ids");
for (const p of seas) {
  shape(p);
  if (!mine()) continue;
  /* somebody whose hand is a quarter of a second late */
  let won = 0;
  for (let i = 0; i < 6; i++) won += swim(p, 20 + i, 1, 0, 0.25).over === "won";
  if (won < 3) no(p.name, "is won only", won, "times of 6 by somebody slow");
  told.push(`${p.id} ${won}`);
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
/* the later ones: somebody who hides wins, somebody who only swims at the nearest food mostly doesn't */
const blind = () => {
    let t = 0,
      g = null;
    const q = [];
    return (s) => {
      if ((t -= 1 / 30) <= 0 || !g || g.mood === "gone") {
        t = 0.3;
        const from = S.flow(s, s.x, s.y, S.R[s.size]),
          way = (f) => {
            const n = from[Math.round(f.y * 2) * (s.w * 2 + 1) + Math.round(f.x * 2)];
            return n < 0 ? 1e9 : f.boss ? -1 : n;
          };
        g = s.fish
          .filter((f) => f.mood !== "gone" && S.can(s, f) && way(f) < 1e9)
          .reduce((a, f) => (!a || way(f) < way(a) ? f : a), null);
      }
      let d = [0, 0];
      if (g) {
        const near = Math.hypot(g.x - s.x, g.y - s.y) < 2.5 && S.sees(s, s.x, s.y, g.x, g.y),
          to = near ? [g.x, g.y] : (S.down(s, S.flow(s, g.x, g.y, S.R[s.size]), s.x, s.y) ?? [s.x, s.y]),
          l = Math.hypot(to[0] - s.x, to[1] - s.y) || 1;
        d = [(to[0] - s.x) / l, (to[1] - s.y) / l];
      }
      q.push(d);
      return q.length > 7 ? q.shift() : [0, 0];
    };
  },
  hid = [];
for (const p of every.slice(15)) {
  shape(p, p.map[0].length);
  if (!mine()) continue;
  let won = 0,
    whole = false,
    pearl = false,
    l = 0;
  for (let i = 0; i < 18 && !(i > 5 && whole && pearl); i++) {
    const s = play(
      p,
      20 + i * 13,
      think(0.25, { way: WAYS[p.id], nohide: i % 3 === 2, nopearl: whole && !pearl ? false : i % 4 === 3 }),
    );
    if (s.over !== "won") continue;
    if (i < 6) won++;
    whole ||= !s.bites;
    pearl ||= s.pearl.got;
  }
  if (won < 4) no(p.name, "is won only", won, "times of 6 by somebody who hides");
  if (!whole) no(p.name, "is never won without a bite");
  if (!pearl) no(p.name, "is never won with the pearl");
  for (let i = 0; i < 12; i++) l += play(p, 7 + i * 13, blind()).over === "won";
  if (l > 3) no(p.name, "is won", l, "times of 12 by somebody who never looks");
  if (play(p, 5, () => [0, 0]).over === "won") no(p.name, "is won by doing nothing");
  hid.push(`${p.id} ${won} and ${l}`);
}
console.log(`later seas, somebody who hides (of 6) and who never looks (of 12): ${hid.join(", ")}`);
/* and the seas of the day */
if (new Set(DAYS).size !== DAYS.length || DAYS.length < 366) no("days", DAYS.length);
for (const d of DAYS) shape(daily(d));
let days = 0;
for (let i = 3; i < DAYS.length; i += 40) {
  if (!mine()) continue;
  const p = daily(DAYS[i]);
  let won = 0;
  for (let k = 0; k < 6 && won < 2; k++) won += swim(p, 7 + k, 1, 0, 0.12).over === "won";
  if (won < 2) no("day", DAYS[i], "is too hard");
  days++;
}
console.log(`somebody slow (of 6): ${told.join(", ")}; ${days} seas of the day swum`);
if (bad) process.exit(1);
