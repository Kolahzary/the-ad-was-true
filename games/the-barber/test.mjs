// Every customer can be made happy, also with a finger that isn't exact, and not by somebody who doesn't look.
const R = await import("./src/rules.ts"),
  { chapters, levels, starsFor } = await import("./src/customers.ts");
let bad = 0;
const told = new Set(),
  ok = (c, ...t) => {
    if (c || told.has(`${t}`)) return;
    told.add(`${t}`);
    bad++;
    console.log("FAIL", ...t);
  };
const near = (a, b) => Math.abs(a - b) < 0.02;
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- the rules, one by one ---------- */
for (const kind of ["straight", "curly"])
  for (const wet of [true, false])
    for (let v = 0.4; v < 11; v += 0.3)
      ok(near(R.seen(kind, R.real(kind, v, wet), wet), v), "there and back", kind, wet, v);
{
  const line = (h, a, b, v, y = R.TOP) => R.snip(h, [R.MID + a, y + v * R.F, R.MID + b, y + v * R.F]),
    h = R.grow({ kind: "straight", fringe: 5, left: 7, right: 7, beard: 5 }),
    longest = (q, z) => Math.max(...R.of(q, z).map((l) => l.long));
  R.cut(h, line(h, -52, 52, 2));
  ok(near(longest(h, "fringe"), 3) && longest(h, "left") > 6.7, "dry straight hair is a finger longer than it looks");
  const was = longest(h, "fringe");
  R.cut(h, line(h, -52, 52, 3));
  ok(longest(h, "fringe") === was, "a cut below the hair does nothing");
  ok(
    line(h, -52, 62, 1).hits.every((q) => q.lock.zone === "fringe"),
    "a finger a bit too far doesn't cut the side",
  );
  ok(line(h, 52, 80, 3).hits.length === 6, "most of a side is all of it");
  ok(/Wet it/.test(R.comb(h, "left", "back")), "a comb needs water");
  h.wet = true;
  ok(!R.comb(h, "left", "back") && h.way.left === "back", "behind the ear");
  ok(R.onDay(h, {}).way.left === "back" && R.onDay(h, { wind: 1 }).way.left === "down", "until the wind");
  R.cut(h, line(h, -104, -50, 3));
  ok(h.way.left === "down" && /short/.test(R.comb(h, "left", "back")), "too short to stay there");
  ok(near(longest(R.onDay(h, { grown: 1 }), "left"), longest(h, "left") + 1), "it grows");
  const c = R.grow({ kind: "curly", fringe: 8, left: 8, right: 8 });
  c.wet = true;
  R.cut(c, line(c, -104, -50, 6));
  c.wet = false;
  ok(near(R.seen("curly", longest(c, "left"), false), 3), "curls dry to half");
  ok(near(R.steady([10, 100, 110, 110])[1], 105), "nearly level is level");
}

/* ---------- every customer ---------- */
/** What is wrong at the end, or "". */
const judge = (p, h, fell) => {
  for (const s of p.scenes)
    for (const w of s.wishes) {
      const t = w(R.onDay(h, s.day), fell);
      if (t) return t;
      ok(t === null, p.name, "a loss without a reason");
    }
  return "";
};
/** Follows the light bulb, missing by up to `off` points. */
const follow = (p, off, comb) => {
  const h = R.grow(p.hair),
    fell = [];
  let n = 0;
  for (; n < 12; n++) {
    const s = R.nextStep(h, p.goal),
      e = () => (rnd() * 2 - 1) * off;
    if (s.do === "done") break;
    ok(s.do !== "gone", p.name, "the hint gives up on its own way");
    if (s.do === "gone") break;
    if (s.do === "wet") h.wet = true;
    if (s.do === "comb") ok(comb && !R.comb(h, s.zone, s.way), p.name, "the comb");
    if (s.do === "cut") {
      const [a, b, c, d] = s.line,
        k = R.snip(h, [a + e(), b + e(), c + e(), d + e()]);
      ok(off || k.hits.length > 0, p.name, "the hint cuts nothing");
      fell.push(...R.cut(h, k));
    }
  }
  return { n, bad: judge(p, h, fell), h, fell };
};
const rate = (n, f) => Array.from({ length: n }, f).filter(Boolean).length / n;
const table = process.argv[2] === "table";
/** The lazy ones. Each gets a customer and gives back hair and what fell. */
const across = (h, fell, v, zones, wet) => {
  if (h.kind === "curly" || wet) h.wet = true;
  for (const z of zones)
    if (R.has(h, z)) {
      const y = (z === "beard" ? R.JAW : R.TOP) + v * R.F,
        [a, b] = { fringe: [-52, 52], left: [-104, -50], right: [50, 104], beard: [-42, 42] }[z];
      fell.push(...R.cut(h, R.snip(h, [R.MID + a, y, R.MID + b, y])));
    }
};
const LAZY = {
  nothing: () => {},
  "all off": (h, f) => across(h, f, 0.6, R.ZONES),
  "above the eyes": (h, f) => across(h, f, 2.3, ["fringe"]),
  "above the eyes, wet": (h, f) => across(h, f, 2.3, ["fringe"], true),
  "a little everywhere": (h, f) => {
    if (h.kind === "curly") h.wet = true;
    for (const z of R.ZONES) {
      const t = R.of(h, z).map((l) => R.seen(h.kind, l.long, h.wet));
      if (t.length) across(h, f, Math.max(...t) - 1, [z]);
    }
  },
  "one line across": (h, f) => across(h, f, 2.4, ["left", "fringe", "right"]),
};
/** Where that is the answer. */
const FINE = { a1: ["above the eyes", "above the eyes, wet"], a4: ["above the eyes, wet"] };
for (const l of levels) {
  let moves = 0;
  const lose = Object.fromEntries(Object.keys(LAZY).map((k) => [k, 0]));
  const odds = [];
  for (const p of l.people) {
    ok(p.says && p.think && p.scenes.length, p.name, "says nothing");
    const s = follow(p, 0, l.comb);
    moves += s.n;
    ok(!s.bad, l.id, p.name, "the way of the light bulb:", s.bad);
    const loose = rate(300, () => !follow(p, 8, l.comb).bad);
    ok(loose === 1, l.id, p.name, "a finger that misses by 8 points wins only", loose);
    for (const [k, f] of Object.entries(LAZY)) {
      const h = R.grow(p.hair),
        fell = [];
      f(h, fell);
      if (!judge(p, h, fell)) lose[k]++;
    }
    /* somebody who takes the scissors to any part, anywhere, sometimes after some water */
    odds.push(
      rate(3000, () => {
        const h = R.grow(p.hair),
          fell = [],
          n = 1 + Math.floor(rnd() * 3);
        for (let i = 0; i < n; i++) {
          if (rnd() < 0.4) h.wet = !h.wet;
          if (l.comb && h.wet && rnd() < 0.25)
            R.comb(
              h,
              ["fringe", "left", "right"][Math.floor(rnd() * 3)],
              ["left", "right", "back"][Math.floor(rnd() * 3)],
            );
          else across(h, fell, 0.6 + rnd() * 6, [R.ZONES[Math.floor(rnd() * 4)]], h.wet);
        }
        return !judge(p, h, fell);
      }),
    );
  }
  const chance = odds.reduce((a, b) => a * b, 1),
    lazy = Object.entries(lose)
      .filter(([k, v]) => v === l.people.length && !FINE[l.id]?.includes(k))
      .map(([k]) => k);
  if (table)
    console.log(
      l.id,
      l.name.padEnd(26),
      "moves",
      moves,
      "tea",
      l.tea,
      "chance",
      (chance * 100).toFixed(1),
      lazy.join(", "),
    );
  ok(moves + 1 <= l.tea && l.tea <= moves + 3, l.id, "tea for", l.tea, "moves, and it takes", moves);
  ok(!lazy.length, l.id, "a lazy way wins:", lazy.join(", "));
  ok(chance < (l.id === "a1" ? 0.25 : 0.12), l.id, "by chance", chance);
}
/* ---------- the obvious way, that forgets something ---------- */
/** Zones, where they are cut as one sees it, and whether the hair is wet then. */
const TRAPS = {
  a3: [[["left", "right"], 3.6, true]],
  a4: [[["fringe"], 2.4]],
  a5: [
    [["fringe"], 2.3],
    [["right"], 3.8],
  ],
  b1: [[["fringe"], 2.3]],
  b2: [
    [["fringe"], 2],
    [["left", "right"], 3.4],
  ],
  b3: [
    [["fringe"], 2.3],
    [["left", "right"], 2.4],
  ],
  b4: [
    [["left", "right"], 8.5],
    [["left", "right"], 5],
  ],
  b5: [
    [["fringe"], 1.9],
    [["left", "right"], 2.3],
  ],
  c1: [
    [["fringe"], 0.4],
    [["left", "right"], 5],
  ],
  c2: [[["left", "right"], 2.4]],
  c3: [[["fringe"], 2.3, true]],
  c4: [[["beard"], 0.5]],
  c5: [
    [["left", "right"], 5.6],
    [["beard"], 2.9],
  ],
};
for (const [id, cuts] of Object.entries(TRAPS)) {
  const p = levels.find((l) => l.id === id).people[0],
    h = R.grow(p.hair),
    fell = [];
  for (const [zones, v, wet] of cuts) {
    h.wet = false;
    across(h, fell, v, zones, wet);
  }
  const why = judge(p, h, fell);
  ok(why, id, "the obvious way wins");
  if (table) console.log(id, why);
}
{
  /* the feast, as if it stayed dry */
  const [runa, noor, josef] = levels.at(-1).people;
  for (const [p, z, v] of [
    [runa, ["fringe"], 2.4],
    [noor, ["left", "right"], 6.8],
    [josef, ["beard"], 1.8],
  ]) {
    const h = R.grow(p.hair),
      fell = [];
    across(h, fell, v, z);
    ok(judge(p, h, fell), "c6", p.name, "forgets the rain and wins");
  }
}
ok(new Set(levels.map((l) => l.id)).size === levels.length && chapters.length === 3, "the names of the levels");
ok(starsFor(3, 3, 0) === 3 && starsFor(3, 3, 1) === 2 && starsFor(5, 3, 0) === 2 && starsFor(9, 3, 1) === 1, "stars");
if (bad) {
  console.log(`${bad} wrong`);
  process.exit(1);
}
console.log(`${levels.length} levels: every customer can be made happy, and not without looking`);
