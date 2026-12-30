// Checks how the plane flies, lands every flight the way its tip shows, with a steady hand and with a slow one, and crashes with every habit.
// `node test.mjs table` prints every flight.
import { down, fly, follow, HABITS, next } from "./player.mjs";
import { chapters, levels } from "./src/levels.ts";
import { begin, groundAt, HARD, lawn, short, STALL, starsFor, STEP, step, swing } from "./src/rules.ts";
import { beyond, RULES, TITLE, whyLost } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  table = process.argv[2] === "table";

/* ---------- the rules ---------- */
const free = {
    id: "t",
    name: "",
    say: "",
    key: "",
    tip: [],
    start: { h: 1000, v: 110 },
    petrol: 20,
    land: [
      [0, -5000],
      [1e5, -5000],
    ],
    rings: [],
    runways: [],
  },
  go = (f, hand, sec) => {
    const p = begin(f),
      ev = [];
    for (let i = 0; i < Math.round(sec / STEP) && !p.over; i++) {
      p.hold = hand(p);
      ev.push(...step(p, f));
    }
    return { p, ev };
  };
{
  const steep = go(free, () => false, 5).p,
    glide = (a) => go({ ...free, petrol: 0 }, (p) => p.a < a, 9).p.v;
  ok(steep.v > 170 && steep.h < 700, "letting go makes it fall and fast", steep.v, steep.h);
  ok(glide(-0.35) > glide(-0.2) + 20 && glide(-0.2) > glide(-0.1) + 20, "a shallow way down is a slow one");
  const up = go(free, () => true, 2).p;
  ok(up.h > 1100 && up.v < 80, "holding climbs, and costs speed", up.h, up.v);
  ok(go(free, () => true, 6).ev.includes("stall"), "whoever only climbs stalls");
  const level = go(free, (p) => p.a < (1000 - p.h) / 70, 40).p;
  ok(level.v > STALL + 8 && level.v < 95 && Math.abs(level.h - 1000) < 20, "level flight", level.v, level.h);
  ok(level.petrol < 19 && level.petrol > 8, "level flight needs a little petrol", level.petrol);
  ok(go({ ...free, petrol: 0 }, () => true, 9).p.h < up.h, "without petrol nobody climbs for long");
  ok(go(free, () => false, 9).p.petrol === 20, "falling costs no petrol");
  const lost = go({ ...free, petrol: 1 }, () => true, 4);
  ok(lost.p.petrol === 0 && lost.ev.filter((e) => e === "empty").length === 1, "the tank is empty once");
  const lift = { ...free, airs: [{ from: 0, to: 9000, up: 60 }] },
    fallen = (f) => 1000 - go(f, (p) => p.a < -0.1, 5).p.h;
  ok(fallen(free) - fallen(lift) > 250, "warm air lifts", fallen(free), fallen(lift));
  const far = (along) => go({ ...free, airs: [{ from: 0, to: 9000, along }] }, (p) => p.a < -0.1, 5).p.x;
  ok(far(40) - far(-40) > 350, "wind carries");
}
{
  /* down on a runway: what one touches down with decides how much of it one needs */
  const field = (h, v, hold = (p) => p.a < -0.08) => {
    const f = {
      ...free,
      start: { h, v },
      petrol: 0,
      land: [
        [0, 0],
        [9000, 0],
      ],
      runways: [{ from: 40, to: 4000, line: 200, h: 0 }],
    };
    return go(f, hold, 20).p;
  };
  const a = field(8, 90),
    b = field(8, 160);
  ok(a.over === "landed" && b.over === "landed" && b.x - b.touch.x > (a.x - a.touch.x) * 2, "fast rolls far");
  const f = {
    ...free,
    start: { h: 160, v: 150 },
    petrol: 0,
    land: [
      [0, 0],
      [9000, 0],
    ],
    runways: [{ from: 200, to: 420, line: 300, h: 0 }],
  };
  ok(go(f, () => false, 20).p.over === "past", "too fast ends in the hay");
  ok(
    go({ ...f, runways: [{ from: 2000, to: 2100, line: 2050, h: 0 }] }, () => false, 20).p.over === "nose",
    "a field is no runway",
  );
  const lone = { from: 200, to: 420, line: 300, h: 0 };
  ok(
    lawn(f, lone) > 0 &&
      !lawn(
        {
          ...f,
          land: [
            [0, -90],
            [190, -90],
            [200, 0],
            [900, 0],
          ],
        },
        lone,
      ),
    "grass before a runway, not before a cliff",
  );
  ok(HARD > 0 && swing([10, 4, 0], 1) === 10 && swing(undefined, 1) === 0, "things that swing");
  /* a ring counts when the middle of the plane goes through */
  const ring = {
      ...free,
      rings: [
        { x: 100, h: 1000 },
        { x: 200, h: 1300 },
      ],
    },
    r = go(ring, (p) => p.a < 0, 3);
  ok(
    r.p.got.join() === "true,false" && r.p.missed.join() === "false,true",
    "one ring taken, one missed",
    r.p.got,
    r.p.missed,
  );
}

/* ---------- over the whole runway: the card says that it was behind them ---------- */
for (const f of levels) {
  const said = new Set();
  let over = 0;
  for (const high of [25, 40, 60, 90])
    for (let seed = 1; seed <= 12; seed++) {
      const line = [...f.tip, ...down(f.runways[f.pick ?? 0], 0, 0).slice(1)],
        ru = f.runways[f.pick ?? 0],
        /* the way of the tip, but the last part too high, and down only behind the end */
        late = line.map(([x, h]) => (x > ru.from - 260 ? [x, Math.max(h, ru.h) + high] : [x, h])),
        p = fly(f, follow(() => [...late.filter(([x]) => x <= ru.to), [ru.to + 1, ru.h + high], [ru.to + 200, ru.h - 90]], { seed })); // prettier-ignore
      if (p.over === "landed" || p.touch || !beyond(p, f)) continue;
      over++;
      said.add(whyLost(p, f));
    }
  ok(over > 0, f.id, "nobody flew over the whole runway");
  ok(
    [...said].every((t) => /runway was already behind you|over the runway and on/.test(t)),
    f.id,
    "says",
    [...said],
  );
}

/* ---------- the flights ---------- */
const lineOf = (f) => [...f.tip, ...down(f.runways[f.pick ?? 0], 0, 0).slice(1)],
  count = (f, hand, n) => {
    const c = [0, 0, 0, 0],
      ends = {};
    for (let s = 1; s <= n; s++) {
      const p = fly(f, hand(s));
      c[p.over === "landed" ? starsFor(p, f) : 0]++;
      ends[p.over] = (ends[p.over] ?? 0) + 1;
      if (p.over !== "landed") {
        ok(
          TITLE[p.over] && whyLost(p, f).length > 20 && !/undefined|NaN/.test(whyLost(p, f)),
          f.id,
          "says why",
          p.over,
          whyLost(p, f),
        );
      }
    }
    return { all: n, land: (n - c[0]) / n, three: c[3] / n, c, ends };
  };
ok(
  new Set(levels.map((l) => l.id)).size === levels.length && levels.length === 20,
  "twenty flights with their own ids",
);
ok(
  chapters.every((c) => c.levels.length === 4),
  "four in a chapter",
);
/** Flying straight from ring to ring and to the runway is enough only here. */
const EASY = ["field", "hill", "bridge", "late", "balloon", "brake", "eagle", "light", "ferry"];
let lazy = 0,
  tries = 0;
for (const f of levels) {
  const last = f.land[f.land.length - 1][0];
  ok(f.name && f.say && f.key && RULES(f).includes("<li>"), f.id, "has its words");
  ok(
    f.tip[0][1] === f.start.h && f.tip.every((q, i) => !i || q[0] > f.tip[i - 1][0]),
    f.id,
    "the tip begins at the plane and goes on",
  );
  for (const r of f.runways) {
    ok(r.from < r.line && r.line < r.to && r.to < last - 300, f.id, "a runway with a line on it");
    ok(r.sway || Math.abs(groundAt(f.land, (r.from + r.to) / 2) - r.h) < 1, f.id, "the runway lies on the ground");
  }
  for (const r of f.rings)
    ok(r.sway || r.h - (r.r ?? 26) > groundAt(f.land, r.x) - 8, f.id, "a ring in the ground", r.x);
  const line = lineOf(f),
    tip = count(f, (s) => follow(() => line, { seed: s }), 40),
    slow = count(f, (s) => follow(() => line, { seed: s, late: 0.3, off: 10, rest: 0.18 }), 40),
    straight = count(f, (s) => next(f, { seed: s }), 30),
    random = count(f, HABITS.random, 60);
  ok(tip.land >= 0.85 && tip.three >= 0.6, f.id, "the tip works", tip.c, tip.ends);
  ok(slow.land >= 0.4, f.id, "a slow and shaky hand can do it", slow.c, slow.ends);
  if (!EASY.includes(f.id)) ok(straight.land <= 0.15, f.id, "flying straight at things is not enough", straight.c);
  ok(random.land <= 0.06, f.id, "at random", random.c);
  for (const [name, hand] of Object.entries(HABITS)) {
    if (name === "random") continue;
    const p = fly(f, hand(1));
    tries++;
    if (p.over === "landed") lazy++;
    if (name === "nothing" || name === "hold") ok(p.over && p.over !== "landed", f.id, name, "wins");
  }
  if (table)
    console.log(
      `${f.id.padEnd(8)} tip ${tip.c.join(" ").padEnd(12)} slow ${slow.c.join(" ").padEnd(12)} straight ${straight.c.join(" ").padEnd(12)} random ${random.c.join(" ")}`,
    );
}
ok(lazy <= tries * 0.02, "even tapping wins", lazy, "of", tries);
{
  /* what every flight is about has to matter */
  const on = (id) => levels.find((l) => l.id === id),
    tip = (f, how = f) => count(how, (s) => follow(() => lineOf(f), { seed: s }), 20);
  const f = on("foot");
  const straight = (o) =>
    count(f, (s) => follow(() => lineOf({ ...f, tip: f.tip.slice(0, 3) }), { seed: s, ...o }), 20);
  ok(
    straight({}).three === 0 && straight({ late: 0.3, off: 10, rest: 0.18 }).land < 0.2,
    "foot: straight down is too fast",
  );
  ok(tip(on("warm"), { ...on("warm"), airs: [] }).land < 0.2, "warm: without the warm air");
  ok(
    count(
      on("wind"),
      (s) =>
        follow(
          () => [
            [0, 120],
            [260, 130],
            ...lineOf({
              ...on("wind"),
              tip: [
                [2200, 70],
                [2420, 14],
              ],
            }),
          ],
          { seed: s },
        ),
      20,
    ).land < 0.2,
    "wind: low all the way",
  );
  ok(tip(on("brake"), { ...on("brake"), airs: [] }).three < 0.2, "brake: without the wind");
  const s = begin(on("field"));
  s.on = 0;
  s.x = on("field").runways[0].line - 20;
  ok(
    short(s, on("field")) &&
      starsFor({ ...s, got: [true, true] }, on("field")) === 3 &&
      starsFor({ ...s, got: [true, false] }, on("field")) === 2,
    "stars",
  );
}
if (bad) {
  console.error(`${bad} things are wrong`);
  process.exit(1);
}
console.log(
  `${levels.length} flights: landed by the tip with a steady and a slow hand, lost with every habit (${lazy} of ${tries} even rhythms land)`,
);
