// Simulated doctors work in every town: one who looks and plans saves everybody, one who guesses loses many.
const R = await import("./src/rules.ts"),
  { BOOK, FIRST, PEOPLE, ROOF, TOWNS, strange } = await import("./src/towns.ts"),
  { LOOKS } = await import("./src/people.ts"),
  P = await import("./src/players.ts");
let bad = 0;
const ok = (c, ...t) => {
  if (c) return;
  bad++;
  console.log("FAIL", ...t);
};

/* ---------- the book ---------- */
BOOK.forEach((a, i) => {
  ok(a.signs.length === R.PARTS.length && a.signs.filter(Boolean).length === 3, a.name, "needs three signs");
  ok(a.needs[0] !== a.needs[1], a.name, "needs two herbs");
  BOOK.slice(0, i).forEach((b) => {
    ok(a.signs.filter((n, k) => n !== b.signs[k]).length >= 2, a.name, "and", b.name, "look the same");
    ok(`${[...a.needs].sort()}` !== `${[...b.needs].sort()}`, a.name, "and", b.name, "need the same cup");
  });
});
ok(LOOKS.length === PEOPLE.length, "every person needs a face");

/* ---------- the rules, one by one ---------- */
const small = {
    ...TOWNS[0],
    ills: [[1, 0]],
    houses: [
      { x: 0, y: 0, who: [0] },
      { x: 50, y: 0, who: [1, 2] },
      { x: 90, y: 0, who: [3] },
    ],
    roads: [
      [0, 1],
      [1, 2],
    ],
    rats: [0],
    later: [],
    nights: 5,
    beds: 1,
    candle: 5,
    hands: 2,
  },
  begin = (t = small) => R.begin(t, PEOPLE.length, BOOK);
{
  const s = begin(),
    p = s.patients[0];
  ok(s.patients.length === 1 && p.who === 0 && p.seen.filter(Boolean).length === 1, "who comes on the first night");
  const c = s.candle,
    part = p.seen.indexOf(false);
  ok(R.look(s, p, part) && s.candle === c - 1 && !R.look(s, p, part), "a look costs one piece, once");
  const h = [...s.herbs];
  ok(!R.give(s, p, [], BOOK), "an empty cup");
  ok(R.give(s, p, [4, 5], BOOK) && p.well && s.herbs[4] === h[4] - 1 && s.candle === c - 2, "the right cup");
  R.dawn(small, s, PEOPLE);
  ok(s.fate[0] === "safe" && s.gifts.includes("candle") && s.now === "day", "walks home");
  ok(s.rats.includes(1) && s.rats.length === 2, "rats go on to the next house");
  /* closing: one pair of hands, with rats inside two */
  ok(R.costOf(s, 2) === 1 && R.costOf(s, 1) === 2, "what closing costs");
  ok(R.close(s, 2) && !R.close(s, 1), "two pairs of hands are not three");
  R.evening(small, s, BOOK);
  ok(s.patients.length === 1 && s.patients[0].who === 1, "somebody falls ill where rats are");
  ok(s.candle === small.candle + 2 + 3, "the baker's candle ends, and what was left");
  R.dawn(small, s, PEOPLE);
  ok(!s.rats.includes(2), "no rat gets into a closed house");
  ok(s.patients[0].bad === 1 && s.dawn.worse.length === 1, "without a cup it gets worse");
  R.evening(small, s, BOOK);
  ok(s.patients.length === 2, "the next one in the same house");
  const [a, b] = s.patients;
  ok(R.give(s, a, [0, 1, 2], BOOK) && !a.well && a.bed && R.freeBeds(s) === 0, "a wrong cup in the bed");
  ok(!R.give(s, a, [4, 5], BOOK), "two cups in one night");
  ok(!R.possible(small, { ...s, night: 9 }, a, [BOOK[4], BOOK[4]]).length, "a cup that didn't help rules a page out");
  b.bad = 1;
  ok(R.whyNot(s, b, [4, 5]) === "bed", "two in one bed");
  R.dawn(small, s, PEOPLE);
  ok(s.fate[1] === "gone" && s.dawn.cart.length === 2, "the cart comes", s.dawn);
}
{
  /* three herbs can be the cup for two pages */
  const s = begin();
  ok(R.give(s, s.patients[0], [1, 4, 5], BOOK) && s.patients[0].well, "a third herb does no harm");
}
{
  /* no rats and nobody ill: over before the last night */
  const s = begin();
  R.give(s, s.patients[0], [4, 5], BOOK);
  s.rats = [];
  R.dawn(small, s, PEOPLE);
  R.evening(small, s, BOOK);
  ok(s.now === "end" && s.won && R.starsFor(small, s) === 3, "the early end");
}

/* ---------- the torn page ---------- */
{
  /* sage and ?: not mint, that is marsh fever */
  const t = {
      ...small,
      ills: [
        [12, 0],
        [4, 0],
        [1, 0],
      ],
      torn: [[12, 0]],
      houses: [{ x: 0, y: 0, who: [0, 1, 3] }],
      roads: [],
      candle: 9,
      herbs: 9,
    },
    open = (s) => R.missing(t, s, 12, BOOK).join(""),
    sick = (who) => ({
      who,
      ill: 12,
      bad: 0,
      seen: BOOK[12].signs.map(() => true),
      bed: false,
      well: false,
      wrong: [],
      cup: false,
    });
  const s = begin(t);
  s.patients = [sick(0), sick(1)];
  ok(open(s) === "2345", "no two pages have the same herbs", open(s));
  ok(
    R.give(s, s.patients[0], [0, 2, 3], BOOK) && !s.patients[0].well && open(s) === "45",
    "what didn't help is ruled out at once",
  );
  R.give(s, s.patients[1], [0, 1, 4], BOOK);
  ok(s.patients[1].well && open(s) === "4", "what helped is known", open(s));
  R.dawn(t, s, PEOPLE);
  ok(s.fate[1] === "safe" && open(s) === "4", "and still known in the morning", open(s));
  ok(
    !R.missing(
      {
        ...t,
        ills: [
          [1, 0],
          [12, 2],
        ],
      },
      begin({
        ...t,
        ills: [
          [1, 0],
          [12, 2],
        ],
      }),
      12,
      BOOK,
    ).length,
    "a page that comes later",
  );
  const u = begin(t);
  u.patients = [sick(0)];
  R.give(u, u.patients[0], [0, 2, 4], BOOK);
  ok(open(u) === "24", "a cup with two guesses that helps leaves both", open(u));
  /* not looked at everything: it could have been another page */
  const v = begin(t);
  v.patients = [{ ...sick(0), ill: 1, seen: [true, false, false, false, false, false] }];
  R.give(v, v.patients[0], [0, 2, 3], BOOK);
  ok(open(v) === "2345", "a cup for somebody who may have something else says nothing about the page", open(v));
}

/* ---------- one roof, one illness ---------- */
{
  const t = { ...small, ills: [[3, 0], [1, 0], [5, 0]], houses: [{ x: 0, y: 0, who: [0, 1, 2] }, { x: 9, y: 0, who: [3, 4] }], roads: [], rats: [0, 1], candle: 9, herbs: 9, beds: 3 }, // prettier-ignore
    on = { ...t, roof: true },
    fits = (q, s, p) => R.possible(q, s, p, BOOK).join(),
    s = begin(on);
  const [a] = s.patients;
  /* a cup that doesn't help, and nothing else is looked at */
  a.seen = BOOK[a.ill].signs.map(() => false);
  const wrong = [0, 1, 2, 3, 4, 5].filter((h) => !BOOK[a.ill].needs.includes(h)).slice(0, 3);
  R.give(s, a, wrong, BOOK);
  R.dawn(on, s, PEOPLE);
  R.evening(on, s, BOOK);
  const b = s.patients.find((p) => p.who === 1);
  ok(b && b.ill === a.ill, "two from one house have two illnesses");
  b.seen = a.seen.map(() => false);
  const part = BOOK[a.ill].signs.findIndex(Boolean);
  ok(fits(t, s, b).split(",").length === 3, "without the rule nothing is known about the second one");
  ok(!R.sees(on, s, b)[part] && R.look(s, s.patients.find((p) => p.who === 0), part) && R.sees(on, s, b)[part], "what one sees on one counts for the other"); // prettier-ignore
  ok(!R.sees(t, s, b)[part], "elsewhere it doesn't");
  ok(fits(on, s, b) === fits(on, s, s.patients.find((p) => p.who === 0)), "one house, two books"); // prettier-ignore
  R.give(s, s.patients.find((p) => p.who === 0), BOOK[a.ill].needs, BOOK); // prettier-ignore
  ok(R.houseIs(on, s, 0, BOOK).join() === `${a.ill}`, "the cup that helped one says what the house has");
  R.dawn(on, s, PEOPLE);
  ok(R.houseIs(on, s, 0, BOOK).join() === `${a.ill}` && s.fate[0] === "safe", "and it is still known in the morning");
  ok(!R.houseIs(t, s, 0, BOOK).length, "a paper on a house in a town without the rule");
}

/* ---------- the towns ---------- */
const all = [...TOWNS, ...Array.from({ length: 40 }, (_, i) => strange(i + 1))],
  rates = [];
for (const t of all) {
  const who = t.houses.flatMap((h) => h.who);
  ok(new Set(who).size === who.length && who.every((w) => PEOPLE[w]), t.id, t.seed, "somebody lives twice");
  ok(
    t.roads.every(([a, b]) => t.houses[a] && t.houses[b] && a !== b),
    t.id,
    "roads",
  );
  ok(new Set(t.rats).size === t.rats.length && t.rats.every((h) => t.houses[h]), t.id, t.seed, "rats");
  ok(
    (t.later ?? []).every(([, h]) => t.houses[h]),
    t.id,
    "later rats",
  );
  ok(t.ills.filter(([, f]) => f === 0).length >= 3, t.id, "a choice on the first night");
  const c = P.play(t, P.careful());
  /* the first towns and the strange ones; the later ones ask for a plan of the days, and that is counted below */
  const late = TOWNS.indexOf(t) >= FIRST;
  ok(c.won && R.lost(c) <= (late ? t.par[2] : t.id === "strange" ? 3 : 1), t.id, t.seed, "careful loses", R.lost(c));
  const hasty = [],
    any = [];
  for (let i = 1; i <= 20; i++) {
    hasty.push(P.play(t, P.hasty(i, 1)));
    any.push(P.play(t, P.careless(i)));
  }
  const mean = hasty.reduce((a, s) => a + (s.won ? R.lost(s) : t.par[2] + 1), 0) / hasty.length;
  rates.push([t.id, mean, R.lost(c)]);
  if (t !== TOWNS[0] && !late) {
    ok(mean > R.lost(c) + 0.7, t.id, t.seed, "guessing is as good as looking", mean);
    ok(any.filter((s) => s.won).length < 5, t.id, t.seed, "any cup will do");
  }
}
for (const t of TOWNS) {
  const s = P.play(t, P.thorough());
  ok(s.won && !R.lost(s) && R.starsFor(t, s) === 3, t.id, "three stars out of reach", R.lost(s));
}
/* the towns with a torn book: no habit saves everybody, and whatever the torn pages say, somebody who thinks can */
for (const t of TOWNS.slice(FIRST)) {
  const whole = (s) => s.won && !R.lost(s),
    lazy = [
      ...(t === TOWNS[FIRST] ? [] : Object.keys(P.HABITS)).map((h) => [h, P.habit(h)]),
      ["the same cup for all who begin alike", P.alike()],
      ["never looks", P.blind()],
    ];
  for (const [name, head] of lazy) ok(!whole(P.play(t, head)), t.id, "is saved whole by one who", name);
  let guess = 0;
  for (let i = 1; i <= 40; i++) guess += whole(P.play(t, P.hasty(i, 1)));
  ok(t === TOWNS[FIRST] || guess <= 12, t.id, "guessing saves everybody too often", guess);
  if (!t.torn) continue;
  const s = R.begin(t, PEOPLE.length, BOOK),
    needs = BOOK.map((b) => b.needs);
  s.night = t.nights;
  s.patients = [];
  const all = R.readings(t, s, BOOK);
  for (const [i, h] of t.torn) {
    ok(BOOK[i].needs.includes(h) && t.ills.some(([q]) => q === i), t.id, BOOK[i].name, "is torn, but not like that");
    ok(R.missing(t, s, i, BOOK, all).length > 1, t.id, BOOK[i].name, "is torn, but there is nothing to find out");
  }
  for (const n of all) {
    for (const [i] of t.torn) BOOK[i].needs = n[i];
    ok(
      whole(P.play(t, P.careful())) || whole(P.play(t, P.thorough())),
      t.id,
      "can't be saved whole if the pages say",
      JSON.stringify(t.torn.map(([i]) => n[i])),
    );
    needs.forEach((q, i) => (BOOK[i].needs = q));
  }
}
/* one roof, one illness: it is so in each of these towns, and a good planner who doesn't notice loses somebody */
for (const t of TOWNS) {
  ok(!!t.roof === TOWNS.indexOf(t) >= ROOF, t.id, "has the rule of the newest towns, or lacks it");
  if (!t.roof) continue;
  const s = P.play(t, P.thorough()),
    all = [...s.patients, ...(s.old ?? [])];
  for (const h of t.houses)
    ok(
      new Set(all.filter((p) => h.who.includes(p.who)).map((p) => p.ill)).size < 2,
      t.id,
      "two illnesses in one house",
    );
  const un = Math.min(
    ...[P.unaware(P.careful()), P.thorough(P.unaware(P.careful()))].map((head) => R.lost(P.play(t, head))),
  );
  ok(un > 1, t.id, "can nearly be saved by somebody who doesn't notice the rule", un);
  if (t.torn)
    ok(all.filter((p) => t.torn.some(([i]) => i === p.ill)).length > 1, t.id, "has a torn page that nobody needs");
}
/* a town won with too few stars: one of the mornings on the card still leads to one more */
{
  let tried = 0,
    dead = 0;
  for (const t of TOWNS.slice(1))
    for (let seed = 1, n = 0; seed < 40 && n < 2; seed++) {
      const mornings = [],
        head = P.hasty(seed, 2),
        s = P.play(t, { night: head.night, day: (a, q) => (mornings.push(R.copy(q)), head.day(a, q)) }),
        got = R.starsFor(t, s);
      if (!s.won || got > 2) continue;
      n++;
      tried++;
      const go = (from) => {
        const c = R.copy(from),
          best = P.thorough();
        while (c.now !== "end")
          if (c.now === "night") {
            best.night(t, c);
            R.dawn(t, c, PEOPLE);
          } else {
            best.day(t, c);
            R.evening(t, c, BOOK);
          }
        return R.starsFor(t, c) > got;
      };
      const back = R.worth(mornings.map(R.lost), t.par[got === 2 ? 0 : 1]);
      if (!back.some((k) => go(mornings[k]))) dead++;
    }
  ok(tried > 20 && dead <= 1, "going back leads nowhere", dead, "of", tried);
}
/* a lost town: the morning of the big button is the last one that still helps, and not only the most careful doctor gets through from there */
{
  let tried = 0,
    late = 0,
    others = 0;
  for (const t of [...TOWNS, strange(3), strange(8)])
    for (let seed = 1, n = 0; seed < 30 && n < 4; seed++) {
      const mornings = [],
        head = seed % 2 ? P.hasty(seed, 2) : P.careless(seed),
        s = P.play(t, { night: head.night, day: (a, q) => (mornings.push(R.copy(q)), head.day(a, q)) });
      if (s.won || !mornings.length) continue;
      n++;
      tried++;
      const before = JSON.stringify(mornings),
        k = P.lastGood(t, mornings);
      ok(JSON.stringify(mornings) === before, t.id, "looking for a morning changes it");
      ok(k >= 0 && P.goOn(t, mornings[k], P.careful()).won, t.id, seed, "no morning helps any more", k);
      ok(
        mornings.slice(k + 1).every((m) => !P.goOn(t, m, P.careful()).won),
        t.id,
        seed,
        "a later morning helps too",
      );
      if (k < mornings.length - 1) late++;
      const ways = [...Object.keys(P.HABITS).slice(2).map(P.habit), ...[1, 2, 3].map((i) => P.hasty(seed * 31 + i, 4))];
      others += ways.filter((h) => P.goOn(t, mornings[k], h).won).length / ways.length;
    }
  ok(tried > 50 && late > tried / 2, "too few lost towns to say anything", tried, late);
  ok(others > tried / 2, "only the most careful doctor gets through from there", others, "of", tried);
  if (process.argv[2] === "table") console.log("lost", tried, "last morning too late", late, "others", others);
}
ok(JSON.stringify(strange(7)) === JSON.stringify(strange(7)), "a strange town changes");

const m = (f) => (rates.reduce((a, r) => a + f(r), 0) / rates.length).toFixed(1);
console.log(
  bad
    ? `${bad} FAILED`
    : `ok: ${TOWNS.length} towns can be saved whole, ${all.length} played, careful loses ${m((r) => r[2])} people, hasty ${m((r) => r[1])}`,
);
process.exit(bad ? 1 : 0);
