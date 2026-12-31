// Every customer can be made happy, also with a finger that isn't exact, and not by somebody who doesn't look.
const R = await import("./src/rules.ts"),
  { chapters, levels, starsFor, seat, filmOf } = await import("./src/customers.ts");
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

/* ---------- what the scissors say is what counts ---------- */
{
  const lina = levels.find((l) => l.people[0].name === "Lina"),
    said = {};
  for (const wet of [false, true])
    for (const inner of [-50, -58, -64])
      for (let v = 1; v < 11; v += 0.02) {
        const h = seat(lina, 0, []),
          fell = [[]],
          words = [];
        h.wet = wet;
        for (const side of [1, -1]) {
          const s = R.snip(h, [R.MID - 104 * side, R.TOP + v * R.F, R.MID + inner * side, R.TOP + v * R.F]);
          words.push(R.fingers(s.off));
          fell[0].push(...R.cut(h, s));
        }
        const { bad } = filmOf(lina, [h], fell, [0])[0];
        ok(words[0] === words[1], "the sides are not the same", words);
        /* the letter wants 4, and her ears covered */
        const n = parseFloat(words[0].replace("½", ".5"));
        if (/finger/.test(words[0]) && n >= 1)
          (said[n] ??= new Set()).add(/too short/.test(bad ?? "") ? "short" : "long");
      }
  for (const [n, l] of Object.entries(said))
    ok([...l].join() === (n < 4 ? "short" : "long"), "Lina:", n, "fingers are", [...l].join(" and "));
  ok(said[4] && said[3.5] && said[4.5], "nobody tried 4 fingers");
}

/* ---------- every customer ---------- */
/** Everybody who comes in a level, before anything is done. On a second visit it is the head from the first. */
const open = (l) => ({ l, heads: [], fell: l.people.map(() => []), asked: l.people.map(() => 0) }),
  sit = (t, i) => (t.heads[i] = seat(t.l, i, t.heads));
/** What is wrong at the end, or "". */
const judge = (t) => {
  t.l.people.forEach((_, i) => t.heads[i] ?? sit(t, i));
  for (const { bad, s, who } of filmOf(t.l, t.heads, t.fell, t.asked)) {
    ok(bad !== "", t.l.id, t.l.people[who].name, s.when, "a loss without a reason");
    if (bad !== null) return bad || "?";
  }
  return "";
};
/** Follows the light bulb, missing by up to `off` points. */
const follow = (l, off) => {
  const t = open(l);
  let n = 0;
  l.people.forEach((p, i) => {
    const h = sit(t, i);
    for (let k = 0; k < 12; k++) {
      const s = R.nextStep(h, p.goal, t.fell[i], t.asked[i]),
        e = () => (rnd() * 2 - 1) * off;
      if (s.do === "done") return;
      ok(s.do !== "gone", l.id, p.name, "the hint gives up on its own way");
      if (s.do === "gone") return;
      n++;
      if (s.do === "ask") {
        t.asked[i]++;
        ok(t.asked[i] <= p.asks.length, l.id, p.name, "not so many questions");
      }
      if (s.do === "wet") h.wet = !h.wet;
      if (s.do === "comb") ok(l.comb && !R.comb(h, s.zone, s.way), l.id, p.name, "the comb");
      if (s.do === "cut") {
        const [a, b, c, d] = s.line,
          q = R.snip(h, [a + e(), b + e(), c + e(), d + e()]);
        ok(off || q.hits.length > 0, l.id, p.name, "the hint cuts nothing");
        t.fell[i].push(...R.cut(h, q));
      }
    }
    ok(false, l.id, p.name, "the hint never ends");
  });
  return { n, bad: judge(t) };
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
  for (const p of l.people) {
    ok(p.says && p.think && (p.scenes.length || l.bench), p.name, "says nothing");
    ok(p.things.length <= 3, p.name, "the shelf is too short");
  }
  const s = follow(l, 0),
    moves = s.n;
  ok(!s.bad, l.id, "the way of the light bulb:", s.bad);
  const loose = rate(300, () => !follow(l, 8).bad);
  ok(loose === 1, l.id, "a finger that misses by 8 points wins only", loose);
  const lazy = Object.entries(LAZY)
    .filter(([k, f]) => {
      const t = open(l);
      l.people.forEach((_, i) => f(sit(t, i), t.fell[i]));
      return !judge(t) && !FINE[l.id]?.includes(k);
    })
    .map(([k]) => k);
  /* somebody who takes the scissors to any part, anywhere, sometimes after some water */
  const chance = rate(3000, () => {
    const t = open(l);
    l.people.forEach((p, i) => {
      const h = sit(t, i),
        n = 1 + Math.floor(rnd() * 3);
      t.asked[i] = Math.floor(rnd() * 2);
      for (let k = 0; k < n; k++) {
        if (rnd() < 0.4) h.wet = !h.wet;
        if (l.comb && h.wet && rnd() < 0.25)
          R.comb(
            h,
            ["fringe", "left", "right"][Math.floor(rnd() * 3)],
            ["left", "right", "back"][Math.floor(rnd() * 3)],
          );
        else across(h, t.fell[i], 0.6 + rnd() * 6, [R.ZONES[Math.floor(rnd() * 4)]], h.wet);
      }
    });
    return !judge(t);
  });
  if (table)
    console.log(
      l.id,
      l.name.padEnd(30),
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
/* ---------- what matters under the hair can be seen before the first cut ---------- */
{
  const p = levels.find((l) => l.id === "c4").people[0],
    ends = (g) => {
      const h = R.grow(g);
      return R.JAW + Math.max(...R.of(h, "beard").map((l) => R.seen(h.kind, l.long, false))) * R.F;
    },
    /* the tie in draw.ts: from 289 to 311 */
    shown = p.things.some((t) => t.photo && !t.photo.look && ends(t.photo.hair) < 285);
  ok(p.look.tie && ends(p.hair) > 311, "Josef's beard isn't in front of his tie any more");
  ok(shown, "nobody can see where Josef's tie ends");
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
  const t = open(levels.find((l) => l.id === id)),
    h = sit(t, 0);
  for (const [zones, v, wet] of cuts) {
    h.wet = false;
    across(h, t.fell[0], v, zones, wet);
  }
  const why = judge(t);
  ok(why, id, "the obvious way wins");
  if (table) console.log(id, why);
}
/* ---------- the same for the later ones, where one also combs, asks, and has two in the shop ---------- */
{
  const SIDES = ["left", "right"],
    /** v: where one cuts, as one sees it. */
    cut = (zones, v, wet) => (t, i) => {
      t.heads[i].wet = !!wet;
      across(t.heads[i], t.fell[i], v, zones, wet);
    },
    comb = (z, way) => (t, i) => {
      t.heads[i].wet = true;
      R.comb(t.heads[i], z, way);
    },
    ask = (t, i) => t.asked[i]++,
    wrong = {
      "d1 all of it with the comb": [[comb("left", "back"), comb("fringe", "right")]],
      "d1 all of it with the scissors": [[cut(["fringe"], 2.2), cut(["left"], 2.6)]],
      "d2 leaves it, it is shorter than in the photo": [[]],
      "d2 half of what the photo shows": [[cut(SIDES, 3.3, true)]],
      "d3 half of the fringe, with a step": [
        [(t) => t.fell[0].push(...R.cut(t.heads[0], R.snip(t.heads[0], [R.MID, 130, 232, 130])))],
      ],
      "d3 level": [[cut(["fringe"], 1.6)]],
      "d4 doesn't ask": [[]],
      "d4 asks and cuts": [[ask, ask, cut(SIDES, 1.6)]],
      "d5 thinks that it grows": [[cut(["fringe"], 1), cut(SIDES, 4)]],
      "d6 a long one from each side": [[cut(SIDES, 4)]],
      "d6 the fringe for the short ones": [[cut(["left"], 4), cut(["fringe"], 0.5)]],
      "e1 at the same place while hers is wet": [[cut(SIDES, 4.2)], [cut(["fringe"], 1.6, true)]],
      "e1 only the first": [[cut(SIDES, 4.2)], []],
      "e2 both sides the same": [[cut(SIDES, 2.8)]],
      "e2 the rain on both sides": [[cut(SIDES, 1.8)]],
      "e2 one side only": [[cut(["left"], 2.8)]],
      "e3 the wrong one": [[], [cut(SIDES, 2.3)]],
      "e3 a little": [[cut(SIDES, 4)], []],
      "e4 nine weeks forgotten": [[cut(["fringe"], 4.8, true), cut(SIDES, 9, true)]],
      "e4 three fingers less, as one sees it": [[cut(["fringe"], 0.8, true), cut(SIDES, 3, true)]],
      "e5 scissors for the ears": [[cut(SIDES, 5.8)], [cut(SIDES, 2.6), cut(["fringe"], 2.3)]],
      "e5 the prince a bit too short": [
        [cut(SIDES, 4.6)],
        [cut(["fringe"], 2.3), comb("left", "back"), comb("right", "back")],
      ],
      "e5 the fringe very short": [
        [cut(SIDES, 5.8)],
        [cut(["fringe"], 1.4), comb("left", "back"), comb("right", "back")],
      ],
      "e6 him like her": [
        [cut(SIDES, 3.4), cut(["fringe"], 1.5)],
        [cut(["fringe"], 3, true), cut(SIDES, 6.8, true)],
      ],
      "e6 her as the photo looks, but wet": [
        [cut(SIDES, 2.2), cut(["beard"], 1.3), comb("fringe", "left")],
        [cut(["fringe"], 1.5, true), cut(SIDES, 3.4, true)],
      ],
    };
  for (const [name, people] of Object.entries(wrong)) {
    const t = open(levels.find((l) => l.id === name.slice(0, 2)));
    people.forEach((all, i) => {
      sit(t, i);
      for (const f of all) f(t, i);
    });
    const why = judge(t);
    ok(why, name, "wins");
    if (table) console.log(name, "->", why);
  }
  /* what isn't the light bulb's way and still right */
  const right = {
    "d6 the other way round": [[cut(["right"], 4), cut(["left"], 6), cut(["left"], 4)]],
    "e5 the fringe combed, not cut": [
      [cut(SIDES, 5.8)],
      [comb("left", "back"), comb("right", "back"), comb("fringe", "right")],
    ],
    "e3 a little off Ole too": [[cut(SIDES, 2)], [cut(SIDES, 5.6)]],
  };
  for (const [name, people] of Object.entries(right)) {
    const t = open(levels.find((l) => l.id === name.slice(0, 2)));
    people.forEach((all, i) => {
      sit(t, i);
      for (const f of all) f(t, i);
    });
    ok(!judge(t), name, "loses:", judge(t));
  }
}
{
  /* the feast, as if it stayed dry */
  const l = levels.find((q) => q.id === "c6");
  [
    [["fringe"], 2.4],
    [["left", "right"], 6.8],
    [["beard"], 1.8],
  ].forEach(([z, v], i) => {
    const t = open({ ...l, people: [l.people[i]] });
    across(sit(t, 0), t.fell[0], v, z);
    ok(judge(t), "c6", l.people[i].name, "forgets the rain and wins");
  });
}
ok(new Set(levels.map((l) => l.id)).size === levels.length && chapters.length === 5, "the names of the levels");
ok(starsFor(3, 3, 0) === 3 && starsFor(3, 3, 1) === 2 && starsFor(5, 3, 0) === 2 && starsFor(9, 3, 1) === 1, "stars");
if (bad) {
  console.log(`${bad} wrong`);
  process.exit(1);
}
console.log(`${levels.length} levels: every customer can be made happy, and not without looking`);
