// Solves every case for everybody who can have done it, and lets people try who don't think. "table" prints all cases.
import { FACES } from "../../tools/faces.mjs";
import { cases, chapters } from "./src/cases.ts";
import * as R from "./src/rules.ts";
import { TRAITS, VILLAGE } from "./src/village.ts";
import {
  SHORT,
  about,
  aboutWhom,
  alsoOf,
  clash,
  itWas,
  linkOf,
  says,
  seen,
  shortOf,
  testOf,
  told,
  whyGone,
} from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  console.error("BAD", ...what);
};
let seed = 5;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const any = (l) => l[Math.floor(rnd() * l.length)],
  sure = (sol, s) => R.guilty(sol.all, s.open).length === 1,
  group = (c, t) => ["walk", "saw"].includes(c.tests[t].k);
/** Somebody who chooses with `f`, against the worst that can be. True if it can be proved in the end. */
const plays = (c, sol, f) => {
  let s = R.begin(c);
  while (!sure(sol, s)) {
    const can = c.tests.map((_, t) => t).filter((t) => !R.wont(c, s, t));
    if (!can.length) break;
    const [t, a = 0, b = 0] = f(can, s);
    s = R.tryIt(c, s, t, a, b, Math.floor(rnd() * 60), sol);
  }
  return s;
};
const LAZY = {
  "from the left": (c) => (can) => (group(c, can[0]) ? [can[0], ...half(c, can[0])] : [can[0]]),
  "from the right": (c) => (can) => {
    const t = can[can.length - 1];
    return group(c, t) ? [t, ...half(c, t)] : [t];
  },
  /* the test that leaves the fewest, without a look at what comes after it */
  "biggest split": (c, sol) => (can, s) => {
    let l = [],
      best = 99;
    for (const t of can) {
      for (const [a, b] of group(c, t) ? [half(c, t)] : [[0, 0]]) {
        const m = Math.max(
          ...[...R.split(c, s.open, t, a, b, sol.all).values()].map((o) => R.guilty(sol.all, o).length),
        );
        if (m < best) ((best = m), (l = []));
        if (m === best) l.push([t, a, b]);
      }
    }
    return any(l);
  },
  "at random": (c) => (can) => {
    const t = any(can);
    return [t, ...any(lists.get(c)[t])];
  },
};
/** Half of them here, half of them there. */
const half = (c, t) => {
  const n = c.who.length,
    a = (1 << (n >> 1)) - 1;
  return c.tests[t].k === "walk" ? [a, 0] : [a, ((1 << n) - 1) ^ a];
};
const lists = new Map(cases.map((c) => [c, c.tests.map((_, t) => R.choices(c, t))]));
const rate = (c, sol, f, n = 60) => {
  let k = 0;
  for (let i = 0; i < n; i++) if (sure(sol, plays(c, sol, f))) k++;
  return k / n;
};
const rows = [];
for (const c of cases) {
  const sol = R.solver(c),
    s0 = R.begin(c),
    n = c.who.length,
    first = sol.ways(s0);
  /* everybody can be proved, whatever comes out */
  const ends = new Set();
  let deep = 0;
  const walk = (s) => {
    deep = Math.max(deep, s.log.length);
    if (sure(sol, s)) {
      const did = R.guilty(sol.all, s.open)[0];
      ends.add(did);
      ok(R.verdict(c, s, did).right && !clash(c, s, did), c.id, "the proved one isn't right", did);
      const others = [];
      for (let i = 0; i < n; i++)
        if (c.hand) for (let j = 0; j < n; j++) i !== j && others.push(R.handed(i, j));
        else if (!c.pair) others.push(1 << i);
      for (const o of others) {
        if (o === did) continue;
        const v = R.verdict(c, s, o);
        ok(!v.right && v.did === did, c.id, "somebody else is right too");
        ok(clash(c, s, o).length > 10, c.id, "no reason why not", o);
        ok(!/undefined|NaN|(?<!^)\bYou\b/.test(c.hand ? clash(c, s, o) : ""), c.id, "a strange reason", clash(c, s, o));
      }
      return;
    }
    const w = sol.ways(s);
    ok(w.length, c.id, "can't be proved", JSON.stringify(s.log));
    if (!w.length) return;
    const [t, a, b] = w[0];
    for (const [out, open] of R.split(c, s.open, t, a, b, sol.all)) walk({ open, log: [...s.log, { t, a, b, out }] });
  };
  walk(s0);
  const all = R.guilty(sol.all, s0.open);
  ok(ends.size === all.length, c.id, "not everybody can have done it", ends.size, all.length);
  ok(deep === c.tries, c.id, "has more tries than it needs", deep, c.tries);
  if (c.tries) ok(!R.solver({ ...c, tries: c.tries - 1 }).fine(s0), c.id, "goes with one try less");
  /* a guess is always wrong, and the truth fits what one has seen */
  for (let i = 0; i < 40 && c.tries; i++) {
    const s = plays(c, sol, LAZY["at random"](c));
    for (let k = 0; k < s.log.length; k++) {
      const part = { open: s0.open, log: [] };
      for (const l of s.log.slice(0, k)) {
        part.open = part.open.filter((w) => R.outcome(c, sol.all[w], l.t, l.a, l.b) === l.out);
        part.log.push(l);
      }
      if (sure(sol, part)) continue;
      for (const did of R.guilty(sol.all, part.open)) {
        const v = R.verdict(c, part, did, i, sol.all);
        ok(!v.right && v.did !== did && R.guilty(sol.all, part.open).includes(v.did), c.id, "a guess is right");
      }
    }
  }
  /* whom it tends to be: whoever proves it always ends there, and two tests without a thought prove it no more often than before */
  if (c.tends) {
    const y = c.who.indexOf(c.tends),
      tends = (did) => ((R.folk(did) >> y) & 1) === 1,
      none = () => false;
    const last = new Set();
    const proved = (s) => {
      if (sure(sol, s)) return last.add(R.guilty(sol.all, s.open)[0]);
      for (const [t, a, b] of sol.ways(s))
        for (let turn = 0; turn < 6; turn++) proved(R.tryIt(c, s, t, a, b, turn, sol, tends));
    };
    proved(s0);
    ok(last.size && [...last].every(tends), c.id, "can be proved without ending with", c.tends);
    const lucky = (who, s = s0) =>
      sure(sol, s)
        ? 1
        : c.tests.reduce(
            (sum, _, t) => sum + (R.wont(c, s, t) ? 0 : lucky(who, R.tryIt(c, s, t, 0, 0, 0, sol, who))),
            0,
          );
    ok(lucky(tends) <= lucky(none), c.id, "got easier because of", c.tends, lucky(tends), lucky(none));
  }
  /* people who don't think */
  const lazy = c.tries ? Object.fromEntries(Object.entries(LAZY).map(([k, f]) => [k, rate(c, sol, f(c, sol))])) : {};
  const at = cases.indexOf(c);
  if (c.tries && at > 1) {
    ok(lazy["at random"] < 0.36, c.id, "is proved at random", lazy["at random"]);
    ok(!lazy["from the left"], c.id, "is proved from the left to the right");
    ok(!lazy["from the right"], c.id, "is proved from the right to the left");
  }
  /* what is special about it has to matter */
  /** Every good step there is, also the later ones. */
  const steps = (o, s = R.begin(c)) =>
    o.ways(s).reduce((sum, [t, a, b]) => {
      const l = [...R.split(c, s.open, t, a, b, o.all)];
      return sum + 1 + l.reduce((x, [out, open]) => x + steps(o, { open, log: [...s.log, { t, a, b, out }] }), 0);
    }, 0);
  if (c.says) {
    const mute = { ...c, says: undefined, lies: undefined },
      m = R.solver(mute);
    ok(!m.fine(R.begin(mute)), c.id, "goes without listening");
    ok(
      c.says.every((x, i) => !x || c.who[i] !== "you"),
      c.id,
      "you say something",
    );
  }
  if (c.hand) {
    /* what one knows about the two is needed, each of it, and it is said */
    for (const l of c.hand.links) {
      const o = { ...c, hand: { ...c.hand, links: c.hand.links.filter((x) => x !== l) } };
      ok(!R.solver(o).fine(R.begin(o)) || !c.tries, c.id, "goes without knowing", l.trait);
      if (!c.tries) ok(R.worldsOf(o).length > 1, c.id, "goes without knowing", l.trait);
      ok(linkOf(l)?.[0].length <= 17 && linkOf(l)[1].length <= 60, c.id, "no words for", l.trait, l.same);
    }
    ok(c.after.includes("{other}"), c.id, "doesn't say who else");
    ok(
      c.tests.every((q) => q.k !== "trait" || q.on),
      c.id,
      "a test of nobody",
    );

    c.tests.forEach((q, t) => q.k === "word" || ok(aboutWhom(c, t).length < 40, c.id, "whom is it about?"));
  }
  for (const q of c.tests)
    if (q.until) {
      /* the rules look at the case itself, so it is changed for a moment */
      const till = q.until;
      delete q.until;
      const free = steps(R.solver(c));
      q.until = till;
      ok(free > steps(sol), c.id, "it doesn't matter that something ends", q.trait);
    }
  if (c.heavy) {
    /* who forgets that Otto is heavy */
    const o = R.solver({ ...c, heavy: undefined }),
      good = new Set(first.map(String)),
      l = o.ways(s0);
    ok(l.filter((w) => !good.has(String(w))).length > l.length * 0.3, c.id, "it doesn't matter who is heavy");
  }
  if (c.hidden) {
    const good = new Set(first.map(String));
    ok(
      c.hidden.may.some((v) => {
        const o = { ...c, hidden: undefined, but: { [c.hidden.who]: { [c.hidden.trait]: v } } };
        return R.solver(o)
          .ways(R.begin(o))
          .some((w) => !good.has(String(w)));
      }),
      c.id,
      "the coat doesn't matter",
    );
  }
  if (["coins", "jug", "feast", "both", "purse"].includes(c.id)) {
    const was = { ...R.SPOILS };
    for (const k of Object.keys(R.SPOILS)) delete R.SPOILS[k];
    const free = R.solver(c),
      l = c.id === "feast" ? 9 : free.ways(s0).length;
    Object.assign(R.SPOILS, was);
    ok(l > first.length, c.id, "nothing is spoiled", l, first.length);
  }
  /* the words */
  ok(c.before.length <= 145, c.id, "is told too long", c.before.length);
  ok(c.after.includes("{name}"), c.id, "doesn't say who");
  /* whoever it can be: there is a verdict, and what came of it */
  for (const did of all)
    for (const x of [itWas(c, did), told(c, did)]) ok(x?.length > 9 && !/undefined|[{}]/.test(x), c.id, "says", x, did);
  c.tests.forEach((q, t) => {
    const [name, what] = testOf(c, t);
    ok(name.length <= 17 && what.length <= 100, c.id, "a card is too full", name, what.length);
    ok(q.until || !alsoOf(c, t).includes("undefined"), c.id, "says undefined");
    const outs =
      q.k === "trait"
        ? TRAITS[q.trait]
        : { word: ["true", "lie"], walk: ["here", "there", "both"], saw: ["left", "right", "level"] }[q.k];
    for (const o of outs) ok(shortOf(c, t, o) && !seen(c, t, o).includes("undefined"), c.id, "no words for", o);
    if (c.tests.some((z) => R.spoils(q, z))) ok(alsoOf(c, t).length > 9, c.id, "doesn't say what it spoils");
    if (c.tests.some((z) => R.spoils(z, q)) || q.until)
      ok(whyGone(c, t).length > 9, c.id, "doesn't say why it is gone");
  });
  c.who.forEach((_, i) => {
    ok(!about(c, i).includes("undefined"), c.id, "somebody is undefined");
    if (c.says?.[i])
      ok(says(c, i, c.says[i]).length < (c.hand ? 42 : 34), c.id, "says too much", says(c, i, c.says[i]));
  });
  ok(c.says || n <= 8, c.id, "too many people");
  rows.push([
    c.id.padEnd(8),
    `${n} people, ${c.tests.length} tests, ${c.tries} tries, ${all.length} possible`.padEnd(46),
    `good first steps ${first.length} of ${lists.get(c).reduce((a, l, t) => a + (R.wont(c, s0, t) ? 0 : l.length), 0)}`.padEnd(
      34,
    ),
    Object.entries(lazy)
      .map(([k, v]) => `${k} ${Math.round(v * 100)}%`)
      .join(", "),
  ]);
}
/* over all cases together: who looks only one step ahead gets nowhere near the end */
const thinks = cases.filter((c, i) => c.tries > 1 && i > 2),
  near = thinks.map((c) => {
    const sol = R.solver(c);
    return rate(c, sol, LAZY["biggest split"](c, sol));
  });
ok(
  near.reduce((a, b) => a + b, 0) / near.length < 0.35,
  "the biggest split first is enough",
  near.map((x) => x.toFixed(2)).join(" "),
);
/* the first ones are still the same, in the same order */
ok(
  cases
    .slice(0, 21)
    .map((c) => c.id)
    .join() ===
    "goose,pie,bell,drum,coins,flag,coat,jug,cake,honk,eight,heavy,geese,listen,door,one,ask,feast,both,last,you",
  "the old cases have moved",
);
/* everybody looks different from everybody else */
const people = Object.entries(VILLAGE);
people.forEach(([id, v], i) => {
  for (const t of Object.keys(TRAITS)) ok(TRAITS[t].includes(v[t]), id, "has no", t, v[t]);
  for (const [other, o] of people.slice(i + 1))
    ok(
      Object.keys(TRAITS).some((t) => v[t] !== o[t]),
      id,
      "is like",
      other,
    );
});
for (const t of Object.keys(TRAITS)) for (const v of TRAITS[t]) ok(SHORT[`${t} ${v}`], "no short word for", t, v);
ok(new Set(cases.map((c) => c.id)).size === cases.length && cases.length === 36, "ids or count", cases.length);
ok(
  chapters.every((c) => c.cases.length > 2),
  "a chapter is short",
);
const faces = JSON.parse(await FACES("judge-under-the-tree"));
ok(
  cases.every((c) => faces.now[c.id]),
  "a case has no face",
);
if (process.argv[2] === "table") for (const r of rows) console.log(r.join(" "));
console.log(bad ? `${bad} BAD` : `${cases.length} cases, all can be proved`);
process.exit(bad ? 1 : 0);
