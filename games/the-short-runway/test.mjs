// Checks how the plane flies, lands every flight the way its tip shows, with a steady hand and with a slow one, and crashes with every habit.
// `node test.mjs table` prints every flight.
import { down, fly, follow, HABITS, legs, next, starts, tipped } from "./player.mjs";
import { chapters, levels } from "./src/levels.ts";
import {
  begin,
  canStart,
  edge,
  goal,
  groundAt,
  HARD,
  lawn,
  LIFT,
  LONG,
  short,
  STALL,
  starsFor,
  STEP,
  step,
  swing,
  tank,
} from "./src/rules.ts";
import { beyond, RULES, title, TITLE, whyLost } from "./src/words.ts";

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

/* ---------- a stop on the way ---------- */
{
  const f = {
      ...free,
      start: { h: 8, v: 95 },
      petrol: 1,
      land: [
        [0, 0],
        [9000, 0],
      ],
      runways: [
        { from: 30, to: 430, line: 430, h: 0, stop: 5 },
        { from: 2000, to: 8000, line: 7900, h: 0 },
      ],
    },
    land = (p) => p.a < -0.06,
    stood = (g, sec = 8) => go(g, (p) => (p.on < 0 ? land(p) : false), sec).p;
  const p = stood(f);
  ok(p.had[0] && !p.over && p.v === 0 && p.petrol === 5 && tank(f) === 5, "it stands, with a full tank", p);
  ok(stood(f, 60).x === p.x && !stood(f, 60).over, "and may stand as long as it likes");
  /* the finger that held it over the grass doesn't start it again */
  ok(go(f, (p) => p.on >= 0 || land(p), 12).p.v === 0, "only a new touch starts the engine");
  const off = go(f, (p) => (p.on < 0 ? (p.had[0] ? p.a < 0.1 : land(p)) : p.had[0] && p.ready), 9);
  ok(off.ev.includes("up") && off.p.h > 5 && off.p.petrol < 4, "a new touch does, and it flies", off.p);
  const late = structuredClone(f);
  late.runways[0].to = late.runways[0].line = p.x + 40;
  const roll = go(late, (p) => (p.on < 0 ? land(p) : p.ready), 12).p;
  ok(roll.over === "past" && /run-up/.test(whyLost(roll, late)) && title(roll, late) === "Over the end", "too late a stop leaves no room", roll.over); // prettier-ignore
  ok(canStart(p, f) && !canStart(stood(late), late), "from the first one it can start again, from the second it can't");
  /* over an edge it goes without the speed */
  const cliff = { ...late, land: [[0, 0], [late.runways[0].to + 3, 0], [late.runways[0].to + 5, -400], [9000, -400]] }; // prettier-ignore
  ok(edge(cliff, cliff.runways[0]) && !edge(late, late.runways[0]), "an edge is an edge");
  const fall = go(cliff, (p) => (p.on < 0 ? !p.had[0] && land(p) : p.ready), 9.5);
  ok(fall.ev.includes("up") && fall.p.h < -5, "over the edge it falls", fall.p.h);
  ok(canStart(stood(cliff), cliff), "and there is always room to fall");
  /* a wind from the front carries it at once */
  const wind = { ...f, airs: [{ from: -500, to: 9000, along: -45, top: 120 }] },
    run = (g) => {
      let a = 0;
      fly(g, (q) => (q.on < 0 ? land(q) : q.ready), (q, ev) => { if (ev.includes("stop")) a = q.x; if (ev.includes("up") && !(a < 0)) a -= q.x + 1e4; }); // prettier-ignore
      return -a - 1e4;
    };
  ok(run(wind) < run(f) / 3 && run(f) > 40 && LIFT > STALL, "against the wind it needs less strip", run(wind), run(f));
  const past = { ...f, start: { h: 60, v: 100 }, runways: [{ ...f.runways[0], from: 10, to: 60, line: 60 }, { from: 300, to: 8000, line: 7900, h: 0 }] }; // prettier-ignore
  const none = go(past, land, 30).p;
  ok(none.over === "forgot" && /sack/.test(whyLost(none, past)), "without the post it doesn't count", none.over);
  /* whoever flies past the sack is told at once, and not at the end of a flight that can't be won any more */
  const high = { ...past, start: { h: 400, v: 100 } },
    over = go(high, () => false, 30).p;
  ok(over.over === "forgot" && over.h > 20 && over.x < 260 && /past the strip/.test(whyLost(over, high)), "past it in the air", over.over, over.x); // prettier-ignore
  const pump = { ...past, runways: [{ ...past.runways[0], pump: true }, past.runways[1]] };
  ok(go(pump, land, 30).p.over === "landed", "a pump may be left out");
}

/* ---------- over the whole runway: the card says that it was behind them ---------- */
for (const f of levels) {
  const said = new Set();
  let over = 0;
  for (const high of [25, 40, 60, 90])
    for (let seed = 1; seed <= 12; seed++) {
      const ru = goal(f),
        way = legs(f),
        stops = f.runways.filter((r) => r.stop !== undefined && !r.pump).length,
        begun = stops ? Math.max(...f.runways.filter((r) => r !== ru).map((r) => r.from + (r.sway?.[0] ?? 0))) : -1,
        line = [...f.tip.filter(([x]) => x > begun), ...down(ru, 0, 0).slice(1)],
        /* the way of the tip, but the last part too high, and down only behind the end */
        late = line.map(([x, h]) => (x > ru.from - 260 ? [x, Math.max(h, ru.h) + high] : [x, h])),
        over1 = [...late.filter(([x]) => x <= ru.to), [ru.to + 1, ru.h + high], [ru.to + 200, ru.h - 90]],
        p = fly(
          f,
          starts(
            f,
            follow((p) => (p.had.filter(Boolean).length < stops ? way(p) : over1), { seed }),
          ),
        );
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

/* ---------- down on the grass just before a runway: the card says that it was too early, and only then ---------- */
{
  /* comes down on `f` from one step above the ground, so far before the runway, with the nose so far down */
  const drop = (f, r, far, a, more = {}) => {
      const p = Object.assign(begin(f), { x: r.from - far - 6, h: r.h + 1, v: 100, a, ...more });
      for (let i = 0; i < 2400 && !p.over; i++) step(p, f);
      return p;
    },
    says = (p, f) => `${title(p, f)}: ${whyLost(p, f)}`,
    foot = levels.find((l) => l.id === "foot"),
    sack = levels.find((l) => l.id === "sack");
  for (const far of [45, 70, 90])
    for (const a of [-0.1, -0.3, -0.5]) {
      const one = drop(foot, goal(foot), far, a),
        two = drop(sack, sack.runways[0], far, a);
      ok(/^Too early: You came down before the runway/.test(says(one, foot)), "before the runway", far, a, says(one, foot)); // prettier-ignore
      ok(/^Too early: You came down before the strip/.test(says(two, sack)), "before the strip", far, a, says(two, sack)); // prettier-ignore
    }
  /* in the tunnel and in the barn, too: what one is in already is not in the way */
  for (const id of ["station", "barn"])
    for (const far of [45, 70, 90]) {
      const f = levels.find((l) => l.id === id),
        p = drop(f, f.runways[0], far, -0.1);
      ok(/^Too early: You came down before the/.test(says(p, f)), id, far, says(p, f));
    }
  /* fast down, but nearly flat on the screen: that is not "Nose first" */
  for (const [a, name] of [
    [-0.18, TITLE.hit],
    [-0.3, TITLE.hit],
    [-0.4, TITLE.nose],
    [-0.8, TITLE.nose],
  ]) {
    const p = { ...begin(foot), on: -1, x: goal(foot).from - 400, h: 0, v: 130, a, over: "nose" };
    ok(title(p, foot) === name, "down at", a, "is called", title(p, foot));
  }
  /* harder than wheels can take, far away, without petrol, too slow, or something really in the way: as before */
  const hard = drop(foot, goal(foot), 60, -0.58, { v: 160 }),
    far = drop(foot, goal(foot), 160, -0.3),
    dry = drop(foot, goal(foot), 60, -0.3, { petrol: 0 }),
    slow = drop(foot, goal(foot), 60, -0.3, { v: 50, stalled: true }),
    wall = { ...foot, blocks: [{ kind: "barn", from: goal(foot).from - 40, to: goal(foot).from - 20, low: 10, high: 60 }] }, // prettier-ignore
    /* right into its wall */
    barn = drop(wall, goal(foot), 60, 0, { h: goal(foot).h + 20 });
  ok(/Too steep, too low/.test(whyLost(hard, foot)), "too hard before the runway", says(hard, foot));
  ok(!/came down before/.test(whyLost(far, foot)), "far before the runway", says(far, foot));
  ok(/petrol was gone/.test(whyLost(dry, foot)), "no petrol before the runway", says(dry, foot));
  ok(/Too slow/.test(whyLost(slow, foot)), "too slow before the runway", says(slow, foot));
  ok(/something in the way/.test(whyLost(barn, wall)), "a barn before the runway", says(barn, wall));
  const field = drop(foot, goal(foot), 160, -0.1);
  ok(/where there is no runway/.test(whyLost(field, foot)), "in the field", says(field, foot));
  /* gently on a meadow is too early. Hard is hard, and behind the last runway it was too late */
  ok(title(field, foot) === "Too early", "gently in the field", says(field, foot));
  ok(
    title({ ...field, a: -0.8, v: 120 }, foot) === TITLE.hit,
    "hard in the field",
    title({ ...field, a: -0.8, v: 120 }, foot),
  );
  ok(
    title({ ...field, stalled: true }, foot) === TITLE.hit,
    "fell on the field",
    title({ ...field, stalled: true }, foot),
  );
  /* all along every flight: what is said to be in the way is there, and where only flat ground is, nothing is said to be */
  let soft = 0;
  for (const f of levels) {
    const solid = [
        ...(f.blocks ?? []).map((b) => [b.from, b.to]),
        ...(f.rocks ?? []).map(({ low }) => [low[0][0], low[low.length - 1][0]]),
      ],
      end = Math.max(...f.land.map(([x]) => x));
    for (let x = 20; x < end; x += 61)
      for (const [up, a] of [
        [1, -0.2],
        [20, -0.2],
        [1, -0.06],
      ]) {
        const p = Object.assign(begin(f), { x, h: groundAt(f.land, x) + up, v: 100, a });
        for (let i = 0; i < 2400 && !p.over; i++) step(p, f);
        if (p.over !== "hit") continue;
        const words = whyLost(p, f),
          flat = Math.abs(groundAt(f.land, p.x + LONG) - groundAt(f.land, p.x)) < 3,
          there = solid.some(([from, to]) => p.x + LONG * 1.5 > from && p.x - LONG < to);
        if (/in the way\./.test(words)) ok(there || !flat, f.id, p.x, "nothing is in the way", words);
        if (/where there is no runway/.test(words)) ok(flat && p.on < 0, f.id, p.x, "not in the field", words);
        const early = title(p, f) === "Too early";
        if (early) soft++;
        ok(early === /where there is no runway|came down before|short touches/i.test(words) || /petrol/.test(words), f.id, p.x, "called", title(p, f), "but says", words); // prettier-ignore
      }
  }
  ok(soft > 50, "looked at too few gentle ones:", soft);
}

/* ---------- over a strip where the post waits: the card says so, wherever the plane comes down behind it ---------- */
for (const f of levels) {
  const r = f.runways.find((q) => q.stop !== undefined && !q.pump),
    said = {};
  if (!r) continue;
  for (const high of [15, 30, 50, 80])
    for (let seed = 1; seed <= 12; seed++) {
      const line = [
          ...f.tip
            .filter(([x]) => x < r.from - 30)
            .map(([x, h]) => [x, x > r.from - 260 ? Math.max(h, r.h) + high : h]),
          [r.from, r.h + high],
          [r.to + (r.sway?.[0] ?? 0) + 1, r.h + high],
          [r.to + (r.sway?.[0] ?? 0) + 60, r.h - 200],
        ],
        p = fly(
          f,
          starts(
            f,
            follow(() => line, { seed }),
          ),
        ),
        behind = p.x > r.to + swing(r.sway, p.t);
      if (p.on < 0 && !p.touch && behind && !p.had[f.runways.indexOf(r)]) said[whyLost(p, f)] = p.over;
    }
  ok(Object.keys(said).length === 1 && /past the strip/.test(Object.keys(said)[0]), f.id, "over the strip", said);
}
{
  /* up against the bridge that opens, soon after a start: it's the bridge, not the fingers */
  const f = levels.find((l) => l.id === "lock"),
    b = f.blocks[0],
    said = {};
  let hit = 0;
  for (let at = 0; at < b.sway[1]; at++)
    for (let seed = 1; seed <= 5; seed++) {
      const g = structuredClone(f);
      g.runways[0].leave = [at, b.sway[1]];
      const p = fly(g, tipped(g, { seed }));
      if (p.over !== "hit" || p.h < groundAt(f.land, p.x + 7) || Math.abs(p.x - (b.from + b.to) / 2) > 60) continue;
      hit++;
      said[whyLost(p, f)] = 1;
    }
  ok(hit > 10 && Object.keys(said).every((t) => /The bridge was in the way/.test(t)), "at the bridge", hit, said);
}

/* ---------- the flights ---------- */
const lineOf = (f) => [...f.tip, ...down(goal(f), 0, 0).slice(1)],
  count = (f, hand, n) => {
    const c = [0, 0, 0, 0],
      ends = {};
    for (let s = 1; s <= n; s++) {
      const p = fly(f, hand(s));
      c[p.over === "landed" ? starsFor(p, f) : 0]++;
      ends[p.over] = (ends[p.over] ?? 0) + 1;
      /* over is null when somebody still stands at a stop after a minute and a half */
      if (p.over && p.over !== "landed") {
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
ok(new Set(levels.map((l) => l.id)).size === levels.length && levels.length === 32, "32 flights with their own ids");
ok(
  chapters.every((c) => c.levels.length === 4),
  "four in a chapter",
);
/** Flying straight from ring to ring and to the runway is enough only here. */
const EASY = ["field", "hill", "bridge", "late", "balloon", "brake", "eagle", "light", "ferry"],
  /** Here it lands, but not with all the stars. */
  HALF = ["wall", "edge", "against", "both", "thrift"];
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
    ok(
      r.from < r.line && (r.stop === undefined ? r.line < r.to : r.line === r.to) && r.to < last - 300,
      f.id,
      "a runway with a line on it",
    );
    ok(r.sway || Math.abs(groundAt(f.land, (r.from + r.to) / 2) - r.h) < 1, f.id, "the runway lies on the ground");
  }
  for (const r of f.rings)
    ok(r.sway || r.h - (r.r ?? 26) > groundAt(f.land, r.x) - 8, f.id, "a ring in the ground", r.x);
  for (const [x, h] of f.tip) ok(h >= groundAt(f.land, x) || h >= (f.sea ?? 1e9), f.id, "the tip goes underground", x);
  const tip = count(f, (s) => tipped(f, { seed: s }), 40),
    slow = count(f, (s) => tipped(f, { seed: s, late: 0.3, off: 10, rest: 0.18 }), 40),
    straight = count(f, (s) => next(f, { seed: s }), 30),
    random = count(f, HABITS.random, 60);
  ok(tip.land >= 0.85 && tip.three >= 0.6, f.id, "the tip works", tip.c, tip.ends);
  ok(slow.land >= 0.4, f.id, "a slow and shaky hand can do it", slow.c, slow.ends);
  if (HALF.includes(f.id)) ok(straight.three <= 0.2, f.id, "flying straight at things gets all the stars", straight.c);
  else if (f.id !== "sack" && !EASY.includes(f.id))
    ok(straight.land <= 0.15, f.id, "flying straight at things is not enough", straight.c);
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
  /* where one may wait, one has to: starting at once is wrong */
  for (const id of ["lock", "weather", "ride", "round"]) {
    const f = on(id),
      rush = count(f, (s) => starts(f, follow(legs(f), { seed: s }), { wait: false }), 20);
    ok(rush.land <= 0.1, id, "starting at once wins", rush.c);
  }
  ok(tip(on("thrift"), { ...on("thrift"), airs: [] }).land < 0.2, "thrift: without the warm air");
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
