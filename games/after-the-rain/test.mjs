// Tries every way to hand out the parcels on every street, lets people play who don't think, and a year of streets of the day. "table" prints
// how far they get.
import { FACES } from "../../tools/faces.mjs";
import { streetOf } from "./src/days.ts";
import { chapters, levels } from "./src/levels.ts";
import { dice, shuffled } from "./src/make.ts";
import * as R from "./src/rules.ts";
import { jokerText, movedText, sentence } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  console.error("BAD", ...what);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  by = (s, homes) => R.plans(s.who.length, homes ?? s.homes.length),
  rnd = dice(11);

/* ---------- the words, one by one ---------- */
{
  /* red cat | blue | red lamp | green, and nobody at the last door */
  const s = {
      id: "x",
      cols: 4,
      homes: [
        { door: "red", has: ["cat"] },
        { door: "blue", has: [] },
        { door: "red", has: ["lamp"] },
        { door: "green", has: [] },
      ],
      who: ["baker", "sailor", "granny"],
      clues: [],
    },
    p = [0, 1, 2],
    yes = (c, want = true) => {
      ok(R.holds(s, p, c) === want, "says", sentence(c), want);
      ok(R.holds(s, p, { ...c, not: true }) !== want, "turned round", sentence({ ...c, not: true }));
    };
  yes({ by: "baker", k: "look", look: "red" });
  yes({ by: "baker", k: "look", look: "lamp" }, false);
  yes({ by: "sailor", k: "near", look: "lamp" });
  yes({ by: "baker", k: "near", look: "cat" }, false);
  yes({ by: "sailor", k: "theirs", of: "baker", look: "cat" });
  yes({ by: "baker", k: "next", to: "sailor" });
  yes({ by: "baker", k: "next", to: "granny" }, false);
  yes({ by: "granny", k: "empty" });
  yes({ by: "sailor", k: "empty" }, false);
  yes({ by: "baker", k: "end" });
  yes({ by: "granny", k: "end" }, false);
  yes({ by: "baker", k: "left", of: "granny" });
  yes({ by: "granny", k: "right", of: "baker" });
  yes({ by: "sailor", k: "between", a: "granny", b: "baker" });
  yes({ by: "baker", k: "between", a: "granny", b: "sailor" }, false);
  yes({ by: "baker", k: "apart", of: "granny" });
  yes({ by: "baker", k: "apart", of: "sailor" }, false);
  yes({ by: "baker", k: "same", as: "granny" });
  yes({ by: "baker", k: "same", as: "sailor" }, false);
  const f = { ...s, cols: 2 },
    flat = (c, want = true) => ok(R.holds(f, p, c) === want, "two floors", sentence(c), want);
  flat({ by: "baker", k: "above", of: "granny" });
  flat({ by: "granny", k: "below", of: "baker" });
  flat({ by: "sailor", k: "above", of: "granny" }, false);
  flat({ by: "sailor", k: "next", to: "granny" }, false);
  flat({ by: "baker", k: "floor", of: "sailor" });
  flat({ by: "baker", k: "up" });
  flat({ by: "granny", k: "down" });
  flat({ by: "sailor", k: "end" });
  ok(same(R.before({ ...s, moved: { swap: ["baker", "granny"] } }, p), [2, 1, 0]), "swapped back");
  ok(same(R.before({ ...s, moved: { round: true } }, p), [3, 0, 1]), "one door back");
  /* the same words from last week */
  ok(
    R.holds({ ...s, moved: { swap: ["baker", "granny"] } }, p, { by: "baker", old: true, k: "look", look: "lamp" }),
    "old",
  );
}

/* ---------- washed-off names, and homes that make jokers ---------- */
{
  const s = {
      cols: 4,
      homes: ["red", "blue", "red", "green"].map((door, i) => ({ door, has: i === 3 ? ["cat"] : [] })),
      who: ["baker", "granny", "sailor"],
      clues: [],
    },
    p = [0, 1, 3],
    says = (c, want, x = s) => ok(R.can(x, p, c) === want, want ? "can be:" : "can't be:", JSON.stringify(c)),
    red = { ...s, joker: { at: "red" } };
  says({ by: "baker", k: "next", to: "?" }, true);
  says({ by: "sailor", k: "next", to: "?" }, false);
  says({ by: "sailor", k: "same", as: "?" }, false);
  says({ by: "?", k: "look", look: "cat" }, true);
  says({ by: "?", k: "near", look: "cat" }, false);
  says({ by: "?", k: "next", to: "granny" }, true);
  says({ by: "?", k: "next", to: "sailor" }, false);
  /* nobody lives between themselves and somebody */
  says({ by: "?", k: "between", a: "baker", b: "granny" }, false);
  says({ by: "baker", k: "look", look: "red" }, false, red);
  says({ by: "baker", not: true, k: "look", look: "red" }, true, red);
  says({ by: "granny", k: "theirs", of: "baker", look: "red" }, true, red);
  says({ by: "baker", k: "end" }, false, red);
  ok(R.fits({ ...red, clues: [{ by: "sailor", k: "end" }] }, p), "a truth on a joking day");
  ok(/red door/.test(jokerText(red)), "the rule of the red doors");
  for (const at of ["cat", "flowers", "lamp", "umbrella"])
    ok(/^Today everybody with .* opposite/.test(jokerText({ ...s, joker: { at } })), "the rule of", at);
  ok(sentence({ by: "?", k: "next", to: "?" }) === "Somebody lives next door to me.", "a washed-off name read aloud");
}

/* ---------- the streets ---------- */
/** Somebody who plays by `plan`: gets the round, gives everybody a door. What a wrong door told them they know. */
const plays = (s, plan) => {
  const r = R.begin(s);
  while (!r.over) {
    const p = plan(r);
    for (const i of p.keys()) R.put(r, i, -1);
    p.forEach((d, i) => R.put(r, i, d));
    if (!R.full(r)) return { ...r, over: "stuck" };
    R.ring(r);
  }
  return r;
};
/** Every plan that fits what the open doors have shown. */
const open = (r) => by(r.s).filter((p) => p.every((d, i) => (r.open[d] ? r.at[d] === i : !r.open[r.at.indexOf(i)])));
const any = (l) => l[Math.floor(rnd() * l.length)];
/** Takes what one sentence alone says, and never holds two together. */
const alone = (s) => {
  const can = s.who.map(() => s.homes.map(() => true));
  for (const c of s.clues) {
    const l = by(s).filter((p) => R.fits(s, p, [c]));
    s.who.forEach((_, i) => s.homes.forEach((_, d) => (can[i][d] &&= l.some((p) => p[i] === d))));
  }
  return can;
};
const LAZY = {
  guess: () => (r) => any(open(r)),
  "as they lie": () => (r) => open(r)[0],
  "one at a time": (s) => {
    const can = alone(s);
    return (r) => {
      const l = open(r),
        most = (p) => p.filter((d, i) => can[i][d]).length,
        top = Math.max(...l.map(most));
      return any(l.filter((p) => most(p) === top));
    };
  },
};
const rate = (s, f, n = 300) => {
  const plan = f(s),
    l = Array.from({ length: n }, () => plays(s, plan));
  return {
    won: l.filter((r) => r.over === "won").length / n,
    three: l.filter((r) => r.over === "won" && !r.wrong).length / n,
  };
};
const check = (s, name) => {
  const all = R.answers(s),
    t = all[0];
  ok(all.length === 1, name, "has", all.length, "answers");
  if (all.length !== 1) return;
  s.clues.forEach((c, i) => {
    const less = { ...s, clues: s.clues.filter((_, k) => k !== i) },
      /* who the joker is counts as an answer too */
      left = R.answers(less).reduce((n, p) => n + (s.joker === "one" ? R.jokersOf(less, p).length : 1), 0);
    ok(left > 1, name, "says too much:", sentence(c));
  });
  const steps = R.thoughts(s);
  ok(steps.length === s.who.length, name, "can't be thought through");
  ok(
    steps.every((x) => t[x.who] === x.door),
    name,
    "a step to the wrong door",
  );
  if (typeof s.joker === "string") ok(R.jokersOf(s, t).length === 1, name, "more than one could be the joker");
  if (typeof s.joker === "object") {
    /* two who joke at least, not all of them, and never a sentence without a name under it */
    const at = s.who.filter((w, i) => [s.homes[t[i]].door, ...s.homes[t[i]].has].includes(s.joker.at)),
      say = new Set(s.clues.map((c) => c.by));
    ok(at.filter((w) => say.has(w)).length >= 2 && at.length < s.who.length, name, "who jokes", at);
    ok(!say.has("?"), name, "nobody can know whether that one jokes");
  }
  /* a name that is washed off is not guessed: with any name that fits, everybody lives where they do */
  s.clues.forEach((c, i) => {
    if (!Object.values(c).includes("?")) return;
    const whole = R.readings(s, c);
    ok(whole.length > 1 && whole.every((x) => !Object.values(x).includes("?")), name, "the names for", sentence(c));
    ok(
      whole.every((x) => R.answers({ ...s, clues: s.clues.with(i, x) }).every((p) => same(p, t))),
      name,
      "another name, another answer",
      sentence(c),
    );
  });
  for (const c of s.clues) {
    const x = sentence(c);
    ok(/^[A-Z]/.test(x) && x.endsWith(".") && !/[{}\u0001]|undefined/.test(x), name, "says", x);
    ok(
      [c.by, c.of, c.to, c.as, c.a, c.b].every((w) => !w || w === "?" || s.who.includes(w)),
      name,
      "speaks of a stranger",
    );
  }
  ok(!/undefined|[{}\u0001]/.test(jokerText(s) + (s.moved ? movedText(s.moved) : "")), name, "rule");
  ok(
    s.homes.every((h) => h.has.length < 3),
    name,
    "too much at one door",
  );
};
const table = process.argv.includes("table");
ok(levels.length === 31 && chapters.length === 7, "how many streets");
/* the first ones stay as they were: nothing washed off, no home that makes jokers */
ok(
  levels.slice(0, 21).every((l) => typeof l.joker !== "object" && !JSON.stringify(l.clues).includes('"?"')),
  "an old street has something of the new ones",
);
ok(new Set(levels.map((l) => l.id)).size === levels.length, "two with the same id");
for (const [n, l] of levels.entries()) {
  check(l, l.id);
  ok(l.name.length <= 14, l.id, "the name is too long");
  /* who reads and thinks gets three stars, with the sentences of the light bulb */
  const known = R.thoughts(l),
    good = plays(l, () => l.who.map((_, i) => known.find((x) => x.who === i).door));
  ok(good.over === "won" && R.starsOf(good, false) === 3, l.id, "thinking");
  const lazy = Object.fromEntries(Object.entries(LAZY).map(([k, f]) => [k, rate(l, f)])),
    most = l.who.length < 5 ? 0.4 : 0.15;
  if (table)
    console.log(
      l.id.padEnd(8),
      `${l.who.length} of ${l.homes.length}`,
      `${l.clues.length} said`,
      `steps ${known.map((x) => x.clues.length).join("")}`,
      ...Object.entries(lazy).map(([k, q]) => `| ${k} ${Math.round(q.won * 100)}% ***${Math.round(q.three * 100)}%`),
    );
  if (n) {
    ok(lazy.guess.won < most, l.id, "guessing wins", lazy.guess.won);
    ok(lazy.guess.three < 0.1, l.id, "guessing gets three stars", lazy.guess.three);
    ok(lazy["as they lie"].won === 0, l.id, "won without looking");
    /* the first streets may be learned like that */
    if (n > 3) ok(lazy["one at a time"].three < 0.6, l.id, "never two sentences together", lazy["one at a time"].three);
    ok(
      known.some((x) => x.clues.length > 1),
      l.id,
      "no two sentences together",
    );
  }
  /* what a street is about has to matter */
  const other = { ...l, moved: undefined, joker: undefined, clues: l.clues.map(({ old: _, ...c }) => c) };
  if (l.moved || l.joker) ok(!R.answers(other).some((p) => same(p, R.truth(l))), l.id, "the rule doesn't matter");
}

/* ---------- a round ---------- */
{
  const s = levels.find((l) => l.id === "middle"),
    t = R.truth(s),
    r = R.begin(s);
  ok(!R.ring(r).right.length && !r.wrong, "rings with parcels in the bag");
  ok(R.put(r, 0, 2) && R.put(r, 1, 2) && r.at[2] === 1 && R.doorOf(r, 0) === -1, "back into the bag");
  ok(R.put(r, 0, 3) && R.put(r, 0, 2) && r.at[3] === 1, "two change places");
  ok(!R.put(r, 0, 2), "the same door again");
  t.forEach((d, i) => R.put(r, i, d));
  const [a, b] = [r.at[1], r.at[3]];
  R.put(r, a, 3);
  const out = R.ring(r);
  ok(same(out.right, [0]) && out.door === 1 && out.had === b && out.lives === a, "the first wrong door", out);
  ok(
    r.open[1] && r.at[1] === a && R.doorOf(r, b) === -1 && r.wrong === 1 && !r.over,
    "who opened has the right parcel",
  );
  ok(out.clue !== undefined, "no sentence against it");
  ok(!R.put(r, b, 1) && !R.put(r, a, 3), "a door that is open stays as it is");
  R.put(r, b, 3);
  R.ring(r);
  ok(r.over === "won" && R.starsOf(r, false) === 2 && R.starsOf(r, true) === 1, "stars");
}
/* every wrong plan has a sentence against it, and with an unknown joker it never says who that is */
for (const l of levels) {
  const t = R.truth(l);
  for (const p of shuffled(by(l), rnd).slice(0, 120)) {
    if (same(p, t)) continue;
    const r = R.begin(l);
    p.forEach((d, i) => R.put(r, i, d));
    const out = R.ring(r);
    ok(r.wrong === 1, l.id, "a wrong plan is right");
    if (l.joker === "one")
      ok(out.clue === undefined || l.clues[out.clue].by !== R.joked(l), l.id, "tells who the joker is");
    else ok(out.clue !== undefined, l.id, "a wrong plan without a reason");
  }
}

/* ---------- the street of the day ---------- */
{
  const t0 = performance.now(),
    from = 20819,
    year = Array.from({ length: 364 }, (_, i) => streetOf(from + i)),
    ms = (performance.now() - t0) / 364;
  ok(ms < 120, "a street of the day takes", ms, "ms");
  year.forEach((s, i) => check(s, `day ${from + i}`));
  ok(new Set(year.map((s) => JSON.stringify(s))).size === 364, "two days alike");
  ok(same(streetOf(from), streetOf(from)), "not the same for everybody");
  ok(
    year.every((s, i) => i < 7 || !!s.joker === !!year[i - 7].joker),
    "another kind than a week before",
  );
}

/* "Updated" on the tiles looks at the streets */
ok(!FACES || levels.every((l) => l.tip && l.name), "names and tips");
if (bad) process.exit(1);
console.log("after the rain:", levels.length, "streets and a year of days, all with one answer");
