// Every case has exactly one answer, everything that is needed can be found, every wrong answer is explained, and the cases of a year.
import { CASES, FIRST, LETTERS, kept } from "./src/cases.ts";
import { ABOUT, faces, NAME, NOTHING } from "./src/names.ts";
import { SECOND } from "./src/second.ts";
import { THIRD } from "./src/third.ts";
import { against, all, answers, left, matches, same, todo } from "./src/logic.ts";
import { daily } from "./src/daily.ts";
import { TALL } from "./src/people.ts";
import { place } from "./src/rooms.ts";
import { art } from "./src/things.ts";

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
  /* a picture next to one name only would give the answer away */
  for (const g of c.gaps) ok(faces(g.options).size !== 1, tag, "only one name has a picture", ...faces(g.options));
  /* somebody who does what is still to do gets to know everything */
  const known = new Set();
  for (let n = 0; n < 99; n++) {
    const t = todo(c, known);
    if (!t.length) break;
    known.add(t[0]);
  }
  ok(known.size === k.size, tag, "not everything can be found", known.size, k.size);
};
/** A sentence with the names in its gaps, as somebody reads it. */
const full = (s, of = {}) => s.replace(/\{(\w+)\}/g, (all, k) => of[k] ?? all);
const long = (t, n, ...what) => ok(t.length <= n, "too long", t.length, ...what, t);
ok(FIRST.length === 8 && kept(FIRST).length === 7, "eight rooms");
ok(SECOND.length === 10 && kept(SECOND).length === 9, "ten more rooms");
ok(THIRD.length === 7 && kept(THIRD).length === 6, "seven more rooms");
/* what somebody has solved stays solved: the ids and their order never change */
ok(
  CASES.map((c) => c.id).join() === "a1,a2,a3,a4,a5,a6,a7,a8,b1,b2,b3,b4,b5,b6,b7,b8,b9,b10,c1,c2,c3,c4,c5,c6,c7",
  "ids",
);
for (const c of CASES) {
  check(c, c.id);
  const ids = c.things.map((t) => t.id);
  ok(new Set(ids).size === ids.length, c.id, "names twice");
  ok(place(c.room), c.id, "no such room", c.room);
  for (const t of c.things) {
    ok(art(t.art ?? t.id), c.id, t.id, "has no picture");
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
      if (s.then) long(s.then, 118, c.id, p.who, "then");
      /* what somebody says after being caught is true, and has a reason */
      if (s.now) ok(s.lie && s.now.why && !matches(s.now.no, c.answer), c.id, p.who, "now");
      for (const k of [...(s.with ?? []), ...(s.now?.with ?? [])])
        ok(all(c).has(k), c.id, p.who, "goes with nothing", k);
    }
  for (const t of c.things) for (const k of t.with ?? []) ok(all(c).has(k), c.id, t.id, "goes with nothing", k);
  /* in the first seven rooms exactly one isn't honest, and that thing shows it */
  if (c.keep && FIRST.includes(c))
    ok(c.people.flatMap((p) => p.says).filter((s) => s.lie).length === 1, c.id, "how many lies");
  for (const [k, t] of Object.entries(c.asks)) {
    const [a, b] = k.split(">");
    ok(ids.includes(a) && c.people.some((p) => p.who === b), c.id, "asks for nothing", k);
    ok(!c.people.find((p) => p.who === b)?.says.some((s) => s.lie === a), c.id, "said twice", k);
    long(t, 118, c.id, k);
  }
  /* nobody stands in front of a thing: a tap on its middle would only make them talk. What lies on the floor in front of them is fine */
  for (const t of c.things)
    for (const p of c.people)
      ok(
        t.x < 0 || t.y > 235 || t.y <= 286 - TALL[p.who] - 14 || Math.abs(t.x - p.x) >= 30,
        c.id,
        p.who,
        "stands in front of",
        t.id,
      );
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
/* the last case of a letter needs something from every other room of it */
for (const l of LETTERS)
  for (const q of kept(l)) {
    const last = l[l.length - 1],
      k = all(last);
    k.delete(q.id);
    ok(left(last, k).length > 1, last.id, "can be solved without", q.id);
  }
/* from the second letter on: whoever is caught says something that is needed, and whoever lies isn't always the one who did it */
const innocent = { b: 0, c: 0 };
for (const c of [...SECOND.slice(0, 9), ...THIRD]) {
  const lies = c.people.flatMap((p) => p.says.filter((s) => s.lie).map((s) => ({ who: p.who, ...s })));
  ok(lies.length, c.id, "nobody to catch");
  for (const s of lies) {
    const k = all(c);
    k.delete(`${s.lie}>${s.who}`);
    ok(left(c, k).length > 1, c.id, "can be solved without catching", s.who);
    if (!Object.values(c.answer).includes(s.who)) innocent[c.id[0]]++;
  }
  /* an answer by chance is hardly ever right */
  ok(answers(c).length >= 12, c.id, "too few answers");
}
ok(innocent.b > 8 && innocent.c > 5, "whoever lies did it", innocent);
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
  for (const p of c.people)
    for (const s of p.says) {
      long(full(s.text, s.of), 118, "day", d);
      ok(!/[{}]/.test(full(s.text, s.of)), "day", d, "a gap is empty", s.text);
    }
  for (const s of [c.intro, ...c.end]) ok(!/[{}]/.test(full(s, c.of)), "day", d, "a gap is empty", s);
  seen.add(JSON.stringify([c.answer, c.people.map((p) => full(p.says[0].text, p.says[0].of))]));
}
ok(seen.size > 340, "days alike", seen.size);
console.log(
  `${CASES.length} cases with one answer each, the last one of a letter needs all the others; ${seen.size} different cases in 366 days`,
);
if (bad) {
  console.log(bad, "problems");
  process.exit(1);
}
