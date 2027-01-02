// Plays every week in all the ways there are: a good one brings everybody to the harbour, and the easy habits don't get three stars.
const { weeks, chapters } = await import("./src/weeks.ts"),
  R = await import("./src/rules.ts"),
  { weave } = await import("../../shared/progress.js"),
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
  const went = ship({ people: [one(0, { leaves: 1 }), one(), one(), one()], start: [0, 0, 1, 1], nights: [0, 0] });
  ok(!R.may(went, R.begin(went), [0, 0, 0, 1]), "three in two beds, as long as all are aboard");
  ok(R.may(went, { ...R.begin(went), d: 1 }, [0, 0, 0, 1]), "the bed of somebody who is ashore isn't free");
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
  const learns = ship({
      people: [one(0, { need: 2 }), one()],
      start: [0, 1],
      faults: [{ cabin: 0, kind: HOT }],
      nights: [0, HOT, 0],
    }),
    two = R.sleep(learns, R.sleep(learns, R.begin(learns), [0, 1]), [0, 1]);
  ok(two.left.join() === "1,0", "a bad night taught somebody something:", two.left);
  ok(R.sleep(learns, two, [0, 1]).over === "won", "two good nights of three aren't enough for the exam");
  const fails = ship({ ...learns, people: [one(0, { need: 2, leaves: 2 }), one()] });
  ok(R.sleep(fails, { ...two }, [0, 1]).over === "failed", "the exam is forgotten when somebody goes ashore");
  ok(
    R.solve(late, 9) === null && R.solve({ ...late, nights: [0, 0] }, 9)?.bad === 0,
    "learnt two days' work in one day",
  );
}

/* ---------- every week, in every way ---------- */
/** Everything one evening allows: who lies where, and what is bought. The first is to do nothing. */
const evenings = (w, s) =>
  R.shops(w, s).flatMap(([cheap, good, jobs]) =>
    R.moves(w, s.d, s.at).map((at, i) => ({
      at,
      cheap,
      good,
      jobs,
      moved: i > 0,
      price: R.price(w, cheap, good, jobs),
      ill: R.count(R.badly(w, s.d, at, s.whole | cheap | good)),
    })),
  );
/** All ways to go on from here: how often each number of hearts, when every evening that `choose` leaves is equally likely. What is lost is left out. */
const ways = (w, s, choose = (all) => all) => {
  let now = new Map([["", { s, share: 1 }]]);
  for (let d = s.d; d < w.nights.length; d++) {
    const next = new Map();
    for (const { s, share } of now.values()) {
      const all = choose(evenings(w, s), s, w);
      for (const e of all) {
        const to = R.sleep(w, s, e.at, e.cheap, e.good, e.jobs);
        if (to.over && to.over !== "won") continue;
        const key = `${to.at} ${to.bad} ${to.purse} ${to.whole} ${to.left}`,
          place = next.get(key) ?? { s: to, share: 0 };
        place.share += share / all.length;
        next.set(key, place);
      }
    }
    now = next;
  }
  const out = new Map();
  for (const { s, share } of now.values()) out.set(s.bad, (out.get(s.bad) ?? 0) + share);
  return out;
};
const least = (m) => (m.size ? Math.min(...m.keys()) : null),
  share = (m, f) => [...m].reduce((a, [n, s]) => (f(n) ? a + s : a), 0);
const fewest = (all, f) => {
  const min = Math.min(...all.map(f));
  return all.filter((e) => f(e) === min);
};
/** What helps most tonight, for as little money as that takes, and nobody is moved for nothing. */
const tonight = (all) =>
  fewest(
    fewest(
      fewest(all, (e) => e.ill),
      (e) => e.price,
    ),
    (e) => (e.moved ? 1 : 0),
  );
const other = (w, s, who) => w.people.reduce((x, p, i) => (who(p, i, s) ? x | (1 << i) : x), 0),
  learners = (w, s) => other(w, s, (p, i) => s.left[i]),
  hands = (w, s) => other(w, s, (p) => p.hand),
  /** As many as possible of these do their other work tomorrow. */
  most = (all, who) => fewest(all, (e) => -R.count(e.jobs & who)),
  none = (all, who) => fewest(all, (e) => R.count(e.jobs & who));
const HABITS = {
  "never moves": (all) => all.filter((e) => !e.moved),
  "only thinks of tonight": tonight,
  "always cheap": (all) => tonight(all.filter((e) => !e.good)),
  "always good": (all) => tonight(all.filter((e) => !e.cheap)),
  "never buys": (all) => tonight(all.filter((e) => !e.cheap && !e.good)),
  guesses: (all) => all,
  "learns first": (all, s, w) => tonight(most(all, learners(w, s))),
  /* earns until every night that is left is needed for the exam */
  "learns last": (all, s, w) => {
    const late = other(w, s, (p, i) => s.left[i] && s.left[i] >= R.exam(w, i) - s.d);
    return tonight(none(most(all, late), learners(w, s) & ~late));
  },
  "always by hand": (all, s, w) => tonight(most(all, hands(w, s))),
  "never by hand": (all, s, w) => tonight(none(all, hands(w, s))),
};
/** Without somebody who learns, or who mends, these are the same as thinking only of tonight. */
const WORK = { "learns first": "need", "learns last": "need", "always by hand": "hand", "never by hand": "hand" };

/* ---------- the count against trying everything ---------- */
{
  let seed = 7;
  const dice = (n) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return Math.floor((seed / 0x80000000) * n);
  };
  let won = 0,
    not = 0,
    passed = 0,
    failed = 0,
    chosen = 0;
  for (let i = 0; i < 1000; i++) {
    /* first money, then learning, then both with the choice between them, and somebody who can mend by hand */
    const learn = i >= 400 && i < 600,
      both = i >= 600,
      people = Array.from({ length: 2 + dice(3) }, (_, p) =>
        one(dice(16), {
          snores: !dice(4),
          ...(learn || (both && !p) ? { need: dice(4), leaves: dice(3) ? undefined : 1 + dice(3) } : {}),
          ...(learn ? {} : { earn: 1 + dice(2) }),
          ...(both && p === 1 ? { hand: !!dice(3), ...(dice(3) ? {} : { comes: 1 }) } : {}),
          ...(both && p === 2 && dice(2) ? { need: 1 } : {}),
        }),
      ),
      w = ship({
        beds: [2, 2, 2].slice(0, people.length > 3 || dice(2) ? 2 + (dice(3) ? 0 : 1) : 2),
        people,
        start: people.map((_, p) => p >> 1),
        faults: Array.from({ length: 1 + dice(3) }, () => ({
          cabin: dice(2),
          kind: dice(2) ? HOT : WET,
          from: dice(3),
        })),
        nights: Array.from({ length: 3 }, () => dice(4)),
        bad: dice(2),
        mend:
          both || (!learn && dice(4))
            ? {
                purse: dice(7),
                soup: people.length + dice(3) - (both ? 1 : 0),
                cheap: 2,
                good: 4,
                raise: both ? dice(3) : 0,
              }
            : undefined,
      }),
      real = least(ways(w, R.begin(w))),
      said = R.solve(w)?.bad ?? null;
    if (learn) real === null ? failed++ : passed++;
    if (both && real !== null) {
      /* does the choice matter in these weeks at all? */
      const never = least(ways(w, R.begin(w), (all) => all.filter((e) => !e.jobs)));
      if (never !== real) chosen++;
      const plan = R.solve(w).plan;
      let s = R.begin(w);
      for (const e of plan) s = R.sleep(w, s, e.at, e.cheap, e.good, e.jobs);
      ok(s.over === "won" && s.bad === real, "a week by chance", i, "the plan ends with", s.over, s.bad, "not", real);
      ok(s.purse === plan.at(-1).purse, "a week by chance", i, "the plan has", plan.at(-1).purse, "coins not", s.purse);
    }
    if (real === null) not++;
    else won++;
    ok(real === said, "a week by chance", i, "says", said, "but trying everything", real, JSON.stringify(w));
  }
  ok(won > 80 && not > 80, "the weeks by chance are all alike:", won, not);
  ok(passed > 40 && failed > 40, "the exams by chance are all alike:", passed, failed);
  ok(chosen > 60, "other work hardly ever matters in the weeks by chance:", chosen);
}

/** Habits that may bring somebody to the harbour, but never with three stars. That is for the weeks in which something is new: nobody
    should lose because they haven't seen yet that the calendar matters. */
const EASY = {
  turns: ["only thinks of tonight"],
  snores: ["only thinks of tonight"],
  gum: ["only thinks of tonight", "always cheap"],
};
/** Without money these are the same as thinking only of tonight. */
const SHOPPING = ["always cheap", "always good", "never buys"];
let worked = 0,
  missing = 0,
  expensive = 0;
const rows = [],
  wins = Object.fromEntries(Object.keys(HABITS).map((k) => [k, 0]));
ok(new Set(weeks.map((w) => w.id)).size === weeks.length, "two weeks with one id");
ok(chapters.flatMap((c) => c.levels).length === weeks.length, "a week that is in no chapter");
for (const w of weeks) {
  const all = ways(w, R.begin(w)),
    best = R.solve(w);
  ok(
    w.start.every((c) => w.start.filter((x) => x === c).length <= w.beds[c]),
    w.id,
    "more people than beds",
  );
  ok(w.people.filter((p) => p.hand).length < 2, w.id, "two who mend by hand: the page can only ask one of them");
  ok(best && best.bad === least(all), w.id, "the count says", best?.bad, "and trying everything", least(all));
  if (!best) continue;
  /* nobody should lose the whole week on its first evening, long before they can see why */
  const first = evenings(w, R.begin(w)).map((e) => R.sleep(w, R.begin(w), e.at, e.cheap, e.good, e.jobs)),
    gone = first.filter((s) => s.over || R.fewest(w, s) === null).length;
  ok(gone <= first.length / 3, w.id, "is lost after", gone, "of", first.length, "first evenings");
  /* the plan, played by the rules, is as good as it says; and from every evening of it the page finds the same */
  let s = R.begin(w);
  for (const e of best.plan) {
    ok(R.fewest(w, s) === best.bad, w.id, "on evening", s.d, "the page counts", R.fewest(w, s));
    ok(R.may(w, s, e.at), w.id, "a plan that isn't allowed on evening", s.d);
    ok(
      R.shops(w, s).some(([c, g, j]) => c === e.cheap && g === e.good && j === e.jobs),
      w.id,
      "a plan that can't be paid on evening",
      s.d,
    );
    s = R.sleep(w, s, e.at, e.cheap, e.good, e.jobs);
    ok(s.purse === e.purse, w.id, "evening", s.d, "the plan has", e.purse, "coins and the rules", s.purse);
  }
  ok(s.over === "won" && s.bad === best.bad && R.starsFor(w, s.bad) === 3, w.id, "the plan ends with", s.bad);
  const row = { week: w.id, nights: w.nights.length, people: w.people.length, best: best.bad, allowed: w.bad };
  for (const [habit, choose] of Object.entries(HABITS)) {
    if (!w.mend && SHOPPING.includes(habit)) continue;
    if (WORK[habit] && !(R.choice(w) && w.people.some((p) => p[WORK[habit]]))) continue;
    const m = ways(w, R.begin(w), choose),
      won = share(m, () => true),
      three = share(m, (n) => n <= best.bad);
    wins[habit] += won;
    row[habit] = `${Math.round(won * 1000) / 10}% (${Math.round(three * 1000) / 10}%)`;
    ok(three < 0.05, w.id, "whoever", habit, "has three stars:", three);
    if (EASY[w.id]?.includes(habit)) ok(won > 0.999, w.id, "is for beginners, but whoever", habit, "wins", won);
    else ok(won < 0.34, w.id, "whoever", habit, "wins", won);
  }
  rows.push(row);
  /* an evening that is lost: wherever one is, what the page says is what trying everything says */
  let seed = 3;
  const dice = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 60; i++) {
    let s = R.begin(w),
      beds = R.firstBeds(w);
    const past = [];
    while (!s.over) {
      const real = least(ways(w, s)),
        said = R.fewest(w, s);
      ok(said === real, w.id, "evening", s.d, "with", s.bad, "hearts lost: says", said, "but", real);
      const e = evenings(w, s);
      const { at, cheap, good, jobs } = e[Math.floor(dice() * e.length)];
      /* the card at the end: what was missing that evening, and whether a new one cost too much. Only the cabin counts here */
      const p = {
          now: s,
          beds,
          did: R.word(
            at.map((c) => c * 2),
            cheap,
            good,
            R.choice(w) ? jobs : null,
          ),
        },
        ends = (c, g) => {
          const to = R.sleep(w, s, at, c, g, jobs);
          return !to.over ? least(ways(w, to)) : to.over === "won" ? to.bad : null;
        },
        was = ends(cheap, good),
        miss = w.mend && R.missed(w, p),
        bits = w.faults.map((_, f) => 1 << f);
      if (w.mend) {
        const could = R.shops(w, s).filter(
          ([c, g, j]) =>
            j === jobs &&
            bits.some(
              (b) =>
                !(good & b) &&
                ((!(cheap & b) && c === (cheap | b) && g === good) || (c === (cheap & ~b) && g === (good | b))),
            ) &&
            ends(c, g) !== null,
        );
        ok(!!miss === could.length > 0, w.id, "evening", s.d, "what was missing:", miss, "but", could);
        if (miss) {
          const b = 1 << miss.fault;
          ok(
            could.some(([c, g]) => (miss.good ? g === (good | b) : c === (cheap | b))) &&
              (!miss.good || could.every(([, g]) => g !== good)),
            w.id,
            "evening",
            s.d,
            "something cheaper, or something else, would have helped:",
            miss,
            could,
          );
          if (was === null) missing++;
        }
        const swap = (c, g, j) => {
            const to = R.sleep(w, s, at, c, g, j);
            return !to.over ? least(ways(w, to)) : to.over === "won" ? to.bad : null;
          },
          turned = R.able(w, s).filter((one) =>
            R.shops(w, s).some(
              ([c, g, j]) =>
                (c === cheap || (!cheap && w.people[one].hand && R.count(c) === 1)) &&
                g === good &&
                j === (jobs ^ (1 << one)) &&
                swap(c, good, j) !== null,
            ),
          ),
          other = R.instead(w, p);
        ok((other?.p ?? -1) === (turned[0] ?? -1), w.id, "evening", s.d, "other work:", other, "but", turned);
        if (other) {
          ok(other.to === !(jobs & (1 << other.p)), w.id, "evening", s.d, "other work the wrong way round");
          if (was === null) worked++;
        }
        const too = bits.findIndex((b) => good & b && (ends(cheap | b, good & ~b) ?? 99) < (was ?? 99)),
          says = R.dear(w, [p]);
        ok((says?.fault ?? -1) === too, w.id, "evening", s.d, "too expensive:", says, "but", too);
        if (too >= 0) expensive++;
      }
      past.push(p);
      s = R.sleep(w, s, at, cheap, good, jobs);
    }
    /* of several evenings it is the first */
    ok(
      (R.dear(w, past)?.d ?? -1) === past.findIndex((p) => R.dear(w, [p])),
      w.id,
      "the first new one that was too expensive",
    );
  }
}
ok(worked > 3, "hardly any week is lost because of other work:", worked);
ok(missing > 20 && expensive > 20, "hardly any week ends because of coins:", missing, expensive);
/* what somebody left in the middle of one of the first weeks goes on there, whatever is new in later ones */
for (const [id, text, hearts, purse, at] of [
  ["turns", "321000.312000.321000", 2, 0, "1100"],
  ["snores", "032100.042100", 2, 0, "0210"],
  ["past", "245100.245100", 0, 0, "1220"],
  ["gum", "021300.023140.203102", 2, 0, "1010"],
  ["sweat", "021310.023100", 2, 0, "0110"],
  ["changes", "540210.530200", 2, 1, "2101"],
  ["comes", "425100.415200", 2, 0, "2021"],
  ["exam", "0425300.0125300", 1, 0, "00121"],
]) {
  const now = R.again(
    weeks.find((w) => w.id === id),
    text,
  )?.now;
  ok(
    now?.bad === hearts && now.purse === purse && now.at.join("") === at,
    id,
    "goes on otherwise than it was left:",
    now,
  );
}
/* a week that was left in the middle goes on as it was, and a word that doesn't fit begins on Monday */
{
  let seed = 11,
    kept = 0;
  const dice = (n) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return Math.floor((seed / 0x80000000) * n);
  };
  /** As the page does it: two change beds, or one takes a free one. Whoever isn't aboard keeps the number of theirs. */
  const bedsAfter = (w, d, was, at) => {
    const beds = was.slice(),
      [p, q] = at.flatMap((c, i) => (c === was[i] >> 1 ? [] : [i]));
    if (q !== undefined) [beds[p], beds[q]] = [was[q], was[p]];
    else if (p !== undefined)
      beds[p] = [0, 1].map((side) => at[p] * 2 + side).find((b) => !was.some((x, i) => x === b && !R.away(w, i, d)));
    return beds;
  };
  /* and weeks by chance, in which people come and go and things break later */
  const any = Array.from({ length: 60 }, (_, i) =>
    ship({
      id: `by chance ${i}`,
      beds: [2, 2, 2],
      people: [
        one(dice(16), { snores: true, comes: dice(3) }),
        one(dice(16), { leaves: 1 + dice(3) }),
        one(dice(16), { need: dice(4) }),
        one(dice(16), dice(2) ? { leaves: 2, need: dice(3) } : {}),
      ],
      start: [0, 1, 1, 2],
      faults: [
        { cabin: dice(3), kind: HOT, from: dice(4) },
        { cabin: dice(3), kind: WET },
      ],
      nights: [1, 2, 3, 1].map((n) => n & dice(4)),
      bad: 4,
    }),
  );
  for (const w of [...weeks, ...any]) {
    for (let i = 0; i < 200; i++) {
      let s = R.begin(w),
        lie = R.firstBeds(w);
      const words = [];
      for (;;) {
        const e = evenings(w, s);
        const { at, cheap, good, jobs } = e[dice(e.length)],
          to = R.sleep(w, s, at, cheap, good, jobs);
        lie = bedsAfter(w, s.d, lie, at);
        words.push(R.word(lie, cheap, good, R.choice(w) ? jobs : null));
        const text = words.join("."),
          back = R.again(w, text);
        ok(text.length < 100, w.id, "is too long to be kept:", text.length);
        if (to.over) {
          ok(back === null, w.id, "goes on after its end:", text);
          break;
        }
        ok(JSON.stringify(back?.now) === JSON.stringify(to), w.id, "goes on otherwise:", text);
        ok(back?.beds.join() === lie.join() && back.past.length === words.length, w.id, "other beds:", text);
        s = to;
        kept++;
      }
    }
    for (const text of ["", ".", "x", "0", "000000", "0123", "9876zz", "-1-1", "01230", "constructor", 7, null, {}])
      ok(R.again(w, text) === null, w.id, "goes on with", JSON.stringify(text));
  }
  ok(kept > 300, "too few weeks were left in the middle:", kept);
}
/* two linked devices: a week that is over on one of them doesn't come back from the other, and no evening is lost */
{
  const two = (was, mine, other) => {
    const save = (left) => ({ ship: JSON.stringify({ done: {}, left }) });
    return JSON.stringify(JSON.parse(weave(save(was), save(mine), save(other)).ship).left);
  };
  for (const [what, was, mine, other, want] of [
    ["over here, another one there", { a: "1" }, {}, { a: "1", b: "2" }, { b: "2" }],
    ["over there, another one here", { a: "1" }, { a: "1", b: "2" }, {}, { b: "2" }],
    ["over here, gone on there", { a: "1" }, { b: "2" }, { a: "1.3" }, { a: "1.3", b: "2" }],
    ["gone on on both", { a: "1" }, { a: "1.2" }, { a: "1.3" }, { a: "1.2" }],
    ["the last one here stays last", {}, { a: "1" }, { a: "3", b: "2" }, { b: "2", a: "1" }],
  ])
    ok(two(was, mine, other) === JSON.stringify(want), what, "gives", two(was, mine, other));
}
/* of all twelve weeks no habit wins more than a third. As long as there are fewer, four at most */
for (const [habit, n] of Object.entries(wins))
  ok(n <= Math.max(4, weeks.length / 3), "whoever", habit, "wins", n, "weeks of", weeks.length);
if (table) console.table(rows);
if (bad) process.exit(1);
console.log(`quiet-nights: ${weeks.length} weeks, all good`);
