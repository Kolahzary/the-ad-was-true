// Simulated doctors work in every town: one who looks and plans saves everybody, one who guesses loses many.
const R = await import("./src/rules.ts"),
  { BOOK, PEOPLE, TOWNS, strange } = await import("./src/towns.ts"),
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
  ok(c.won && R.lost(c) <= (t.id === "strange" ? 3 : 1), t.id, t.seed, "careful loses", R.lost(c));
  const hasty = [],
    any = [];
  for (let i = 1; i <= 20; i++) {
    hasty.push(P.play(t, P.hasty(i, 1)));
    any.push(P.play(t, P.careless(i)));
  }
  const mean = hasty.reduce((a, s) => a + (s.won ? R.lost(s) : t.par[2] + 1), 0) / hasty.length;
  rates.push([t.id, mean, R.lost(c)]);
  if (t !== TOWNS[0]) {
    ok(mean > R.lost(c) + 0.7, t.id, t.seed, "guessing is as good as looking", mean);
    ok(any.filter((s) => s.won).length < 5, t.id, t.seed, "any cup will do");
  }
}
for (const t of TOWNS) {
  const s = P.play(t, P.thorough());
  ok(s.won && !R.lost(s) && R.starsFor(t, s) === 3, t.id, "three stars out of reach", R.lost(s));
}
ok(JSON.stringify(strange(7)) === JSON.stringify(strange(7)), "a strange town changes");

const m = (f) => (rates.reduce((a, r) => a + f(r), 0) / rates.length).toFixed(1);
console.log(
  bad
    ? `${bad} FAILED`
    : `ok: ${TOWNS.length} towns can be saved whole, ${all.length} played, careful loses ${m((r) => r[2])} people, hasty ${m((r) => r[1])}`,
);
process.exit(bad ? 1 : 0);
