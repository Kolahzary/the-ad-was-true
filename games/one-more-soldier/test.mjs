// The rules one by one, a finger that trembles, old and broken saves, and simulated players on every road.
// node test.mjs          everything
// node test.mjs table    how the players do on every road, for finding hp and need in src/levels.ts
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CUTS } from "./src/cuts.ts";
import { hand, legs } from "./src/finger.ts";
import { AD, chapters, levels } from "./src/levels.ts";
import { LAZY, PLANS, careful, mow, planner, play } from "./src/players.ts";
import * as R from "./src/rules.ts";
let bad = 0;
const ok = (c, ...t) => {
  if (!c) {
    bad++;
    console.log("FAIL", ...t);
  }
};
const on = (id) => levels.find((l) => l.id === id);

/* ---------- the rules ---------- */
const plain = {
  ...on("road"),
  squad: 10,
  tanks: [],
  horde: [
    { rows: 1, hp: 1e6 },
    { big: 1e9, boss: true },
  ],
  from: -30,
};
/** Goes on for so many seconds and gives back all that happened. */
const go = (s, sec, x) => {
  const all = [];
  for (let i = 0; i < Math.round(sec * 60) && !s.over; i++) {
    if (x !== undefined) s.to = x;
    s.ev.length = 0;
    R.step(s);
    all.push(...s.ev);
  }
  return all;
};
const at = (l, x) => Object.assign(R.begin(l), { x, to: x }),
  what = (ev, e) => ev.filter((q) => q.e === e);
{
  const l = { ...plain, plates: "1.5b", every: 1 };
  ok([0, 1, 2, 3, 4].map((i) => R.plate(l, i)).join() === "1,0,5,-2,1", "plates");
  ok(R.plate({ ...l, last: 2 }, 2) === 0, "a belt that is empty");
  const s = at(l, R.BELTX);
  go(s, 4.1);
  ok(s.n === 10 + 1 + 5 - 2 && s.lost === 2, "what the belt brings", s.n);
  const m = at(l, R.MID);
  go(m, 4.1);
  ok(m.n === 10 && m.passed === 4, "the plates go by without anybody there", m.n, m.passed);
  const r = at({ ...l, plates: "i", squad: 3 }, R.BELTX);
  go(r, 2);
  ok(r.over === "lost" && r.why === "red" && /red plates/i.test(R.why(r)), "a red plate can take the last one");
}
{
  const s = at({ ...plain, tanks: [{ need: 30, kind: "strong", more: 100 }] }, R.TANKX),
    ev = go(s, 3);
  ok(what(ev, "hero").length === 1 && s.power === 2 && s.n === 11, "a strong hero", s.power, s.n);
  const m = at({ ...plain, plates: "1", every: 1, tanks: [{ need: 1, kind: "mechanic" }] }, R.TANKX);
  go(m, 2);
  ok(Math.abs(m.every - 0.55) < 1e-9, "the mechanic makes the belt faster", m.every);
  const d = at({ ...plain, plates: "c", every: 1, tanks: [{ need: 1, kind: "medic" }] }, R.TANKX);
  go(d, 2.5);
  d.x = d.to = R.BELTX;
  go(d, 0.6);
  const low = d.n;
  go(d, 6, R.MID);
  ok(d.n > low && d.n <= 11, "the doctor brings back only who was lost", low, d.n);
}
{
  /* a barrel takes everybody around it, but not those further away */
  const l = {
      ...plain,
      from: -8,
      horde: [
        { rows: 5, hp: 500 },
        { barrel: 50, at: 0.5, hp: 3 },
        { rows: 5, hp: 500 },
        { gap: 40 },
        { big: 1e6, boss: true },
      ],
    },
    s = at(l, 0.5),
    all = () => s.cols.reduce((a, c) => a + c.length, 0),
    before = all();
  s.cols[5] = s.cols[5].filter((u) => u.z0 < s.barrels[0].z0);
  s.cols[4] = s.cols[4].filter((u) => u.z0 < s.barrels[0].z0);
  s.cols[6] = s.cols[6].filter((u) => u.z0 < s.barrels[0].z0);
  const ev = go(s, 2);
  ok(what(ev, "blast").length === 1 && !s.barrels.length, "the barrel goes up");
  ok(all() < before * 0.7 && s.cols[0].length > 3 && s.cols[10].length > 3, "a barrel reaches", before, all());
}
{
  const t = at({ ...plain, from: -8, tanks: [{ need: 1, kind: "thrower", more: 100 }] }, R.TANKX);
  go(t, 1);
  const ev = go(t, 6, R.MID);
  ok(what(ev, "throw").length >= 2 && what(ev, "blast").length >= 2, "the thrower throws in the middle");
  ok(!what(go(t, 5, R.BELTX), "throw").length, "and nowhere else");
}
{
  const l = {
      ...plain,
      from: -9,
      horde: [
        { big: 40, at: -0.5, gun: "through", more: 60 },
        { big: 40, at: 1.6, gun: "fan", more: 60 },
        { gap: 60 },
        { big: 1e6, boss: true },
      ],
    },
    s = at(l, -0.5),
    ev = go(s, 3);
  ok(
    s.gun === "through" && what(ev, "dropped").length === 1 && !s.bigs.some((b) => b.gun),
    "only one of two guns",
    s.gun,
  );
}
{
  const l = { ...plain, wood: 5, from: -11 },
    s = at(l, R.MID),
    ev = go(s, 4);
  ok(what(ev, "wood").length && !what(ev, "hit").length, "shots stop at the barricade");
  ok(
    R.nearest(s) < R.WOOD - 0.5 && what(go(s, 2), "woodgone").length === 1,
    "the horde stops too, and the wood breaks",
  );
  const far = (h) => {
    const s = at({ ...plain, from: -12, horde: [{ gap: 1 }, ...h, { gap: 30 }, { big: 1e9, boss: true }] }, R.TANKX);
    go(s, 2);
    return s.adv;
  };
  ok(Math.abs(far([{ big: 1e6, drum: true }]) / far([]) - 3) < 0.05, "a drummer makes them faster");
  const w = {
    ...plain,
    wind: [
      [4, -0.2],
      [4, 0.2],
    ],
  };
  ok(R.windAt(w, 3) === -0.2 && R.windAt(w, 7) === 0.2 && Math.abs(R.windAt(w, 4.5)) < 0.01, "the wind turns");
  ok(
    R.starsOf({ over: "won", n: 5, l: { stars: [5, 9] } }) === 2 &&
      R.starsOf({ over: "lost", n: 50, l: { stars: [5, 9] } }) === 0,
    "stars",
  );
}
{
  /* a pot falls where the squad was when it was thrown, burns for a while, and takes whoever stands there */
  const l = { ...plain, plates: ".", pots: [3, 40] },
    s = at(l, -2),
    ev = go(s, 3.1);
  ok(what(ev, "pot").length === 1 && s.pots[0].x === -2 && !what(ev, "burnt").length, "the pot is thrown at the squad");
  go(s, 1, R.BELTX);
  ok(what(go(s, 5), "burnt").length === 0 && s.n === 10, "whoever has left doesn't burn", s.n);
  ok(what(go(s, 1, -1), "burnt").length >= 2 && s.n < 10, "whoever goes into the fire does", s.n);
  ok(!what(go(s, 1, -2 + R.WIDE + 0.1), "burnt").length, "beside it is beside it");
  go(s, 4);
  ok(!s.pots.length && !what(go(s, 1, -2), "burnt").length, "it burns down");
  const c = at({ ...plain, pots: [3], squad: 4 }, R.MID);
  go(c, 20);
  ok(c.over === "lost" && c.why === "pitch" && /fire/.test(R.why(c)), "the fire can take all of them", c.why);
  const near = {
      ...plain,
      pots: [1],
      plates: ".",
      from: -7,
      squad: 12,
      rate: 0,
      horde: [{ rows: 2, hp: 1e6 }, { gap: 90 }, { big: 1, boss: true }],
    },
    f = at(near, 1.45);
  const lost = (x) => {
    const s = at(near, 1.45);
    go(s, 1.1);
    const ev = go(s, 9, x);
    return [what(ev, "ash").length, what(ev, "bite").length];
  };
  ok(f.n === 12 && lost(R.BELTX)[0] >= 14 && lost(R.BELTX)[1] <= 8, "they burn on their way through", lost(R.BELTX));
  ok(lost(-2.2)[1] > lost(R.BELTX)[1], "standing away from it helps as much", lost(-2.2));
  const k = at(
      {
        ...plain,
        pots: [1, 9, 12],
        from: -8,
        horde: [{ big: 60, at: 0.5, cat: true }, { gap: 60 }, { big: 1e9, boss: true }],
      },
      0.5,
    ),
    thrown = what(go(k, 14), "pot").length;
  ok(thrown === 1 && R.aimed(k) === Infinity, "no catapult, no pots", thrown);
}
{
  /* everything is the same at every try */
  const run = () => JSON.stringify(play(planner(), on("last")));
  ok(run() === run(), "two runs with the same hand differ");
}

/* ---------- the finger ---------- */
{
  const per = 10.4 / 393;
  for (const px of [1, 2, 3, 4])
    for (const f of [(t) => Math.sin(t * 75), (t) => Math.sin(t * 38), (t) => (Math.sin(t * 5503) * 43758.5) % 1]) {
      const s = at(plain, R.MID),
        h = hand(),
        walk = legs();
      h.down(200);
      let moved = 0,
        steps = 0;
      for (let i = 0; i < 180; i++) {
        s.to += h.move(200 + f(i / 60) * px) * per;
        const x = s.x;
        R.step(s);
        s.ev.length = 0;
        moved += Math.abs(s.x - x);
        steps += walk((s.x - x) * 60, 1 / 60) ? 1 : 0;
      }
      ok(
        moved / per < 0.01 && !steps,
        `a finger that trembles by ${px} moves them by`,
        (moved / per).toFixed(1),
        steps,
      );
    }
  const h = hand();
  h.down(100);
  ok(h.move(103) === 0 && h.move(110) === 6 && h.move(108) === 0 && h.move(130) === 20, "the string");
  for (const [a, b] of [
    [R.TANKX, R.BELTX],
    [R.BELTX, R.TANKX],
  ]) {
    const s = at(plain, a);
    let t = 0;
    while (Math.abs(s.x - b) > 0.05 && t < 200) {
      go(s, 1 / 60, b);
      t++;
    }
    ok(t < 45, "from one side to the other takes", t / 60);
  }
}

/* ---------- saves ---------- */
{
  /* the page's own storage, as far as the save needs it */
  globalThis.localStorage = {};
  globalThis.between = { reads: new Set() };
  const { loadSave } = await import("./src/save.ts");
  for (const t of [undefined, "", "{", "null", "7", "[]", '{"done":[1]}', '{"done":{"road":9,"wood":"3"}}'])
    ok(JSON.stringify(loadSave(t).done) === "{}" && loadSave(t).seen === false, "a broken save", t);
  const s = loadSave('{"done":{"road":3,"later":1},"later":{"a":1}}');
  ok(s.done.road === 3 && s.done.later === 1 && s.seen && s.later.a === 1, "what a newer version saved is lost", s);
}

/* ---------- pictures ---------- */
{
  const dir = join(import.meta.dirname, "pictures"),
    files = readdirSync(dir);
  ok(
    Object.keys(CUTS).every((k) => files.includes(`${k}.webp`)) && files.includes("sand.webp"),
    "a sheet is missing",
    files,
  );
  ok(files.reduce((a, f) => a + statSync(join(dir, f)).size, 0) < 1.3e6, "the pictures are too heavy");
  ok(
    readFileSync(join(import.meta.dirname, "build.mjs"), "utf8").includes('"pictures"'),
    "the pictures are not built in",
  );
}

/* ---------- the roads ---------- */
ok(levels.length >= 12 && new Set(levels.map((l) => l.id)).size === levels.length, "roads");
ok(
  chapters
    .flatMap((c) => c.levels)
    .map((l) => l?.id)
    .join() === levels.map((l) => l.id).join(),
  "a road is missing in the list, or in another order",
);
{
  const s = play(() => R.TANKX, AD);
  ok(s.over === "lost" && s.t > 6 && s.t < 12, "the fake ad ends after", s.t);
}
/** What a road is about: without an eye for it nearly every plan has to fail. */
const ABOUT = {
    windring: 12,
    firstring: 4,
    redring: 4,
    gold: 18,
    quick: 8,
    thrower: 4,
    red: 4,
    wind: 4,
    mechanic: 4,
    last: 4,
  },
  BLIND = {
    windring: "wind",
    firstring: "tank",
    redring: "red",
    gold: "gold",
    quick: "quick",
    thrower: "tank",
    red: "red",
    wind: "wind",
    mechanic: "tank",
    last: "red",
  };
/** On the roads with pots: so many plans may win that only step out of the fire, and don't lead the ring. */
const ASIDE = { goldring: 0, woodring: 8, behind: 0, redring: 10 };
/** One single slide: so long on the belt, then one spot for good. */
const once = (l) => {
  let won = 0;
  for (let at = 16; at <= 56; at += 2)
    for (let x = -1.6; x < 2.8; x += 0.25) if (play((s) => (s.t < at ? R.BELTX : x), l).over === "won") won++;
  return won;
};
for (const l of levels) {
  ok(l.hint.length > 20 && l.hint.length < 110 && l.stars[0] < l.stars[1], l.id, "hint or stars");
  const side = l.id === "guns" ? -1 : 1,
    hand = (h) => (l.pots ? careful(h) : h),
    plans = (how, more) =>
      PLANS.map((p) => play(hand(planner({ side, ...p, ...more })), l, how)).filter((s) => s.over === "won"),
    good = plans(),
    slow = plans({ late: 0.45, off: 0.3 }),
    lazy = Object.entries(LAZY).filter(([, h]) => play(h, l).over !== "lost"),
    blind = BLIND[l.id] ? plans({}, { blind: BLIND[l.id] }).length : null,
    left = good.map((s) => s.n).sort((a, b) => a - b);
  if (process.argv[2] === "table")
    console.log(
      l.id.padEnd(9),
      `plans ${good.length} of ${PLANS.length}, slow ${slow.length}, left ${left[0]} to ${left.at(-1)}, stars at ${l.stars}, blind ${blind ?? "-"}`,
    );
  ok(good.length >= PLANS.length * 0.7, l.id, "is too hard: plans that win", good.length);
  ok(slow.length >= PLANS.length * 0.5, l.id, "is too hard for a slow hand", slow.length);
  ok(!lazy.length, l.id, "is won without a thought:", lazy.map((q) => q[0]).join());
  ok(
    good.some((s) => R.starsOf(s) >= 2),
    l.id,
    "nobody gets two stars",
  );
  ok(
    plans({}, { full: 99 }).some((s) => R.starsOf(s) === 3),
    l.id,
    "nobody gets three stars",
  );
  if (l.pots) {
    const wins = (f) => PLANS.filter((p) => play(f(planner(p)), l).over === "won").length,
      no = wins((h) => h),
      aside = wins((h) => careful(h, false)),
      single = once(l);
    if (process.argv[2] === "table")
      console.log("         ", `no eye for the fire ${no}, only aside ${aside}, one slide ${single}`);
    ok(!no, l.id, "the fire doesn't matter, plans that win without an eye for it:", no);
    ok(aside <= (ASIDE[l.id] ?? PLANS.length), l.id, "it doesn't matter where the ring goes", aside);
    ok(!single, l.id, "one slide is enough", single);
  }
  if (blind !== null) ok(blind <= ABOUT[l.id], l.id, "its own idea doesn't matter, plans that win without:", blind);
  for (const s of Object.values(LAZY).map((h) => play(h, l)))
    ok(R.why(s).length > 30 && R.why(s).length < 190 && !/undefined|NaN/.test(R.why(s)), l.id, "says", R.why(s));
}
{
  /* the wrong one of two guns */
  const n = PLANS.map((p) => play(planner({ ...p, side: 1 }), on("guns"))).filter((s) => s.over === "won").length;
  ok(n <= 4, "guns: it doesn't matter which one", n);
}
{
  /* beginners on the first road: soldiers until the horde is near, then the middle until it is farther away. Whoever stands still there
     is told so after the loss, and whoever follows the nearest ones isn't */
  const told = (mid) => {
    let n = 0;
    for (const near of [-12, -10, -8])
      for (const far of [-13, -15, -17]) {
        let out = false;
        const s = play((s) => {
          const z = R.nearest(s);
          out = z > near || (out && z >= far);
          return out ? mid(s) : R.BELTX;
        }, on("road"));
        if (s.over === "lost" && /straight ahead/.test(R.why(s))) n++;
      }
    return n;
  };
  ok(
    told(() => R.MID) === 9,
    "nobody tells all who stand still in the middle what is wrong",
    told(() => R.MID),
  );
  ok(told(mow) === 0, "whoever follows the nearest ones is told to do so", told(mow));
}
{
  /* the card names who took the soldiers: the fire only if it did, and the quick ones only if they came that far */
  let fire = 0;
  for (const l of levels)
    for (const h of [...Object.values(LAZY), mow, ...PLANS.map((p) => planner(p))]) {
      const s = play(h, l, { late: 0.5, off: 0.3 }),
        says = R.why(s);
      if (s.over !== "lost") continue;
      if (/quick ones/.test(says)) ok(s.caught >= 2, l.id, "blames quick ones who never came", s.caught);
      if (/The fire took/.test(says)) (fire++, ok(s.burnt >= 5, l.id, "blames a fire that took", s.burnt));
      if (s.burnt >= s.most && !["pitch", "red", "barrel"].includes(s.why))
        ok(/fire/.test(says), l.id, "the fire took", s.burnt, "of", s.most, "and the card says", says);
    }
  ok(fire >= 20, "hardly anybody is told about the fire", fire);
  /* beginners who stay a while here and a while there, always the same ones */
  let seed = 1;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    wrong = [];
  for (let k = 0; k < 200; k++) {
    const stays = Array.from({ length: 30 }, () => [
      next() * 6 + 1,
      [R.TANKX, R.MID, R.BELTX, 0, 1.5][(next() * 5) | 0],
    ]);
    const s = play((s) => {
      let t = s.t;
      for (const [d, x] of stays) {
        if (t < d) return x;
        t -= d;
      }
      return R.MID;
    }, on("twenty"));
    if (/quick ones/.test(R.why(s)) && s.caught < 2) wrong.push(k);
  }
  ok(!wrong.length, "twenty: quick ones are blamed who never came,", wrong.length, "times");
}
if (bad) {
  console.error(`${bad} things are wrong`);
  process.exit(1);
}
console.log(
  `${levels.length} roads: ${PLANS.length} plans win them, ${Object.keys(LAZY).length} lazy players never do, and a finger that trembles moves nobody`,
);
