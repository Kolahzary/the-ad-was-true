// Every case has exactly one answer, everything that is needed can be found, every wrong answer is explained, and the cases of a year.
import { ABOUT, CASES, KEPT, NAME, NOTHING } from "./src/cases.ts";
import { against, all, answers, left, matches, same, todo } from "./src/logic.ts";
import { daily } from "./src/daily.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  if (bad < 40) console.log("BAD", ...what);
};
const check = (c, tag) => {
  const k = all(c),
    l = left(c, k);
  ok(l.length === 1 && same(l[0], c.answer), tag, "answers left", JSON.stringify(l));
  for (const a of answers(c)) {
    const w = against(c, k, a);
    ok(same(a, c.answer) ? !w : w?.why, tag, "nothing speaks against", JSON.stringify(a));
  }
  ok(left(c, new Set()).length > 1, tag, "solved without looking");
  for (const g of c.gaps)
    ok(c.line.includes(`{${g.id}}`) && g.options.some((o) => o.id === c.answer[g.id]), tag, "gap", g.id);
  /* somebody who does what is still to do gets to know everything */
  const known = new Set();
  for (let n = 0; n < 99; n++) {
    const t = todo(c, known);
    if (!t.length) break;
    known.add(t[0]);
  }
  ok(known.size === k.size, tag, "not everything can be found", known.size, k.size);
};
const long = (t, n, ...what) => ok(t.length <= n, "too long", t.length, ...what, t);
ok(CASES.length === 8 && KEPT.length === 7, "eight rooms");
for (const c of CASES) {
  check(c, c.id);
  const ids = c.things.map((t) => t.id);
  ok(new Set(ids).size === ids.length, c.id, "names twice");
  for (const t of c.things) {
    ok(!t.in || ids.includes(t.in), c.id, t.id, "lies in nothing");
    ok(!t.no === !t.why, c.id, t.id, "no reason");
    long(t.look, 172, c.id, t.id);
  }
  for (const p of c.people)
    for (const s of p.says) {
      ok(!s.no === !s.why, c.id, p.who, "no reason");
      ok(!s.lie === !s.then && (!s.lie || ids.includes(s.lie)), c.id, p.who, "a lie that nothing shows");
      /* what is true fits the answer */
      ok(!matches(s.no, c.answer), c.id, p.who, "speaks against the answer");
      long(s.text, 118, c.id, p.who);
    }
  /* in the first seven rooms exactly one isn't honest, and that thing shows it */
  if (c.keep) ok(c.people.flatMap((p) => p.says).filter((s) => s.lie).length === 1, c.id, "how many lies");
  for (const [k, t] of Object.entries(c.asks)) {
    const [a, b] = k.split(">");
    ok(ids.includes(a) && c.people.some((p) => p.who === b), c.id, "asks for nothing", k);
    ok(!c.people.find((p) => p.who === b)?.says.some((s) => s.lie === a), c.id, "said twice", k);
    long(t, 118, c.id, k);
  }
  /* whoever only looks, or only listens, can't know it */
  const looks = new Set(ids),
    talk = new Set([...all(c)].filter((k) => k.includes(":")));
  ok(left(c, talk).length > 1, c.id, "listening is enough");
  console.log(
    c.id,
    answers(c).length,
    "answers, only looking leaves",
    left(c, looks).length,
    ", only listening",
    left(c, talk).length,
  );
}
/* the last case needs something from every other room */
const last = CASES[7];
for (const q of KEPT) {
  const k = all(last);
  k.delete(q.id);
  ok(left(last, k).length > 1, "the attic can be solved without", q.id);
}
for (const w of Object.keys(NAME)) ok(NOTHING[w].length > 1 && ABOUT[w], w);
/* the cases of a year */
const seen = new Set();
for (let d = 20815; d < 20815 + 366; d++) {
  const c = daily(d);
  check(c, "day " + d);
  ok(JSON.stringify(daily(d)) === JSON.stringify(c), "the same case for everybody", d);
  /* nearly every word counts */
  let spare = 0;
  for (const x of all(c)) {
    if (c.things.some((t) => t.id === x && !t.no)) continue;
    const k = all(c);
    k.delete(x);
    if (left(c, k).length < 2) spare++;
  }
  ok(spare < 3, "day", d, "too much is said");
  for (const p of c.people) for (const s of p.says) long(s.text, 118, "day", d);
  seen.add(JSON.stringify([c.answer, c.people.map((p) => p.says[0].text)]));
}
ok(seen.size > 340, "days alike", seen.size);
console.log(
  `8 cases with one answer each, the last one needs all seven others; ${seen.size} different cases in 366 days`,
);
if (bad) {
  console.log(bad, "problems");
  process.exit(1);
}
