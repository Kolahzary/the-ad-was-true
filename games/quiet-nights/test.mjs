// Plays every week in all the ways there are: a good one brings everybody to the harbour, and the easy habits don't get three stars.
const { weeks, chapters } = await import("./src/weeks.ts"),
  R = await import("./src/rules.ts"),
  { HOT, WET, NOISE } = R;
let bad = 0;
const ok = (c, ...t) => {
  if (c) return;
  bad++;
  console.log("FAIL", ...t);
};
const table = process.argv[2] === "table";

/* ---------- the night ---------- */
const one = (minds = 0, more = {}) => ({ who: "", minds, ...more }),
  ship = (more) => ({
    id: "t",
    name: "",
    beds: [2, 2],
    people: [],
    start: [],
    faults: [],
    nights: [0],
    bad: 9,
    ...more,
  });
{
  const w = ship({
    people: [one(HOT), one(), one(WET), one()],
    start: [0, 0, 1, 1],
    faults: [
      { cabin: 0, kind: HOT },
      { cabin: 1, kind: WET, from: 1 },
    ],
    nights: [HOT | WET, HOT | WET, 0],
  });
  ok(R.badly(w, 0, w.start, 0) === 0b10, "the heat wakes the wrong ones", R.badly(w, 0, w.start, 0));
  ok(R.badly(w, 1, w.start, 0) === 0b1010, "a porthole that breaks on the second day", R.badly(w, 1, w.start, 0));
  ok(R.badly(w, 1, w.start, 0b11) === 0 && R.badly(w, 2, w.start, 0) === 0, "mended, or a calm night, and still awake");
  ok(R.wakes(w, 1, w.start, 0, 1) === HOT && R.wakes(w, 1, w.start, 0, 3) === WET, "awake, but for the wrong reason");
}
{
  const w = ship({
    people: [one(NOISE, { snores: true }), one(), one(NOISE), one(0, { comes: 1 })],
    start: [0, 0, 1, 1],
    nights: [0, 0],
  });
  ok(R.badly(w, 0, [0, 0, 1, 1], 0) === 0b10, "beside somebody who snores");
  ok(R.badly(w, 1, [0, 1, 0, 1], 0) === 0, "whoever sleeps through noise is awake beside somebody who snores");
  ok(R.badly(w, 0, [0, 1, 1, 0], 0) === 0, "somebody who isn't aboard yet is awake");
  /* two change beds, and the one who comes tomorrow keeps their bed free */
  ok(R.moves(w, 0, w.start).length === 3, "moves on the first evening", R.moves(w, 0, w.start).length);
  ok(R.moves(w, 1, w.start).length === 5, "moves on the second evening", R.moves(w, 1, w.start).length);
  const free = ship({ people: [one(), one(), one()], start: [0, 0, 1] });
  ok(R.may(free, R.begin(free), [0, 1, 1]), "nobody may go into a free bed");
  ok(!R.may(free, R.begin(free), [1, 1, 1]), "three in two beds");
  ok(!R.may(w, { ...R.begin(w), d: 1 }, [1, 1, 0, 0]), "two moves in one evening");
}
{
  /* money and learning come with later weeks, but the count knows them already */
  const mend = { purse: 2, soup: 2, cheap: 2, good: 4, raise: 1 },
    hot = {
      people: [one(0, { earn: 1 }), one(0, { earn: 1 })],
      beds: [2],
      start: [0, 0],
      faults: [{ cabin: 0, kind: HOT }],
    };
  ok(R.solve(ship({ ...hot, nights: [HOT] }), 9).bad === 2, "somebody mended without money");
  ok(R.solve(ship({ ...hot, nights: [HOT], mend }), 9)?.bad === 0, "nobody mended with the money for it");
  ok(R.solve(ship({ ...hot, nights: [HOT], mend: { ...mend, purse: 1 } }), 9) === null, "soup without money");
  const late = ship({ people: [one(0, { need: 2 })], beds: [2], start: [0], nights: [0] });
  ok(
    R.solve(late, 9) === null && R.solve({ ...late, nights: [0, 0] }, 9)?.bad === 0,
    "learnt two days' work in one day",
  );
}

/* ---------- every week, in every way ---------- */
/** All ways to go on from here: how often each number of bad nights, when every evening's moves are equally likely. choose: only some moves. */
const ways = (w, s, choose = (all) => all) => {
  let now = new Map([[s.at.join(), { s, by: new Map([[s.bad, 1]]) }]]);
  for (let d = s.d; d < w.nights.length; d++) {
    const next = new Map();
    for (const { s, by } of now.values()) {
      const all = choose(R.moves(w, d, s.at), d, s);
      for (const at of all) {
        const more = R.sleep(w, { ...s, bad: 0 }, at),
          to = next.get(at.join()) ?? { s: more, by: new Map() };
        next.set(at.join(), to);
        for (const [n, share] of by) to.by.set(n + more.bad, (to.by.get(n + more.bad) ?? 0) + share / all.length);
      }
    }
    now = next;
  }
  const out = new Map();
  for (const { by } of now.values()) for (const [n, share] of by) out.set(n, (out.get(n) ?? 0) + share);
  return out;
};
const least = (m) => Math.min(...m.keys()),
  most = (m) => Math.max(...m.keys()),
  share = (m, f) => [...m].reduce((a, [n, s]) => (f(n) ? a + s : a), 0);
const ill = (w, d, at) => R.count(R.badly(w, d, at, 0));
const HABITS = {
  "never moves": (all) => [all[0]],
  /* only what helps now, and nobody is moved for nothing */
  "only thinks of tonight": (all, d, s, w) => {
    const best = Math.min(...all.map((at) => ill(w, d, at)));
    return ill(w, d, all[0]) === best ? [all[0]] : all.filter((at) => ill(w, d, at) === best);
  },
  guesses: (all) => all,
};
/** What the habits may come to, where they may come to something: the first week lets everybody through who looks at tonight. */
const EASY = { turns: ["only thinks of tonight"] };
const rows = [];
ok(new Set(weeks.map((w) => w.id)).size === weeks.length, "two weeks with one id");
ok(chapters.flatMap((c) => c.weeks ?? c.levels).length === weeks.length, "a week that is in no chapter");
for (const w of weeks) {
  const all = ways(w, R.begin(w)),
    best = R.solve(w);
  ok(
    w.start.every((c) => w.start.filter((x) => x === c).length <= w.beds[c]),
    w.id,
    "more people than beds",
  );
  ok(best && best.bad === least(all), w.id, "the count says", best?.bad, "and trying everything", least(all));
  if (!best) continue;
  /* the plan, played by the rules, is as good as it says; and from every evening of it the page finds the same */
  let s = R.begin(w);
  for (const e of best.plan) {
    ok(R.fewest(w, s) === best.bad, w.id, "on evening", s.d, "the page counts", R.fewest(w, s));
    ok(R.may(w, s, e.at), w.id, "a plan that isn't allowed on evening", s.d);
    s = R.sleep(w, s, e.at);
  }
  ok(s.over === "won" && s.bad === best.bad && R.starsFor(w, s.bad) === 3, w.id, "the plan ends with", s.bad);
  const row = { week: w.id, nights: w.nights.length, people: w.people.length, best: best.bad, allowed: w.bad };
  for (const [habit, choose] of Object.entries(HABITS)) {
    const m = ways(w, R.begin(w), (all, d, s) => choose(all, d, s, w)),
      wins = share(m, (n) => n <= w.bad),
      three = share(m, (n) => n <= best.bad);
    row[habit] = `${Math.round(wins * 100)}% (${Math.round(three * 1000) / 10}%)`;
    if (EASY[w.id]?.includes(habit))
      ok(wins === 1 && three === 0, w.id, habit, "wins", wins, "with three stars", three);
    else ok(wins < 0.34 && three < 0.05, w.id, "whoever", habit, "wins", wins, "with three stars", three);
  }
  rows.push(row);
  /* an evening that is lost: wherever one is, what the page says is what trying everything says */
  let seed = 3;
  const dice = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 60; i++) {
    let s = R.begin(w);
    while (!s.over) {
      const real = least(ways(w, s)),
        said = R.fewest(w, s);
      ok(
        said === (real > w.bad ? null : real),
        w.id,
        "evening",
        s.d,
        "with",
        s.bad,
        "bad ones: says",
        said,
        "but",
        real,
      );
      const m = R.moves(w, s.d, s.at);
      s = R.sleep(w, s, m[Math.floor(dice() * m.length)]);
    }
  }
}
ok(most(ways(weeks[0], R.begin(weeks[0]))) > weeks[0].bad, "the first week can't be lost");
if (table) console.table(rows);
if (bad) process.exit(1);
console.log(`quiet-nights: ${weeks.length} week, all good`);
