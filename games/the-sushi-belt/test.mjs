// Serves every evening to its end, and lets others try who only look at the next plate. The rules one by one, and the evenings of a year.
import { pack, swap, unpack } from "./src/code.ts";
import { CODES, DAYS } from "./src/codes.ts";
import { nights, todayOf } from "./src/evenings.ts";
import { luck } from "./src/make.ts";
import {
  begin,
  full,
  isFish,
  isRed,
  lost,
  put,
  ROUND,
  sits,
  solve,
  total,
  wayFrom,
  won,
  wrongFor,
} from "./src/rules.ts";
import { DAILY } from "./src/weeks.ts";

let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* everybody can be fed, the hint finds the way, and nothing is left over */
const serve = (e, id) => {
  const w = wayFrom(e, begin(e));
  ok(w, id, "can't work out");
  if (!w) return;
  let s = begin(e);
  for (const r of w) {
    ok(!lost(e, s), id, "lost on the way");
    s = put(e, s, r);
  }
  ok(won(e, s), id, "not everybody is full");
  ok(
    w.length === e.rows.flat().length && w.length === e.guests.reduce((n, g) => n + total(g), 0),
    id,
    "plates and wishes are not the same number",
  );
};
ok(
  nights.length === 45 &&
    new Set(nights.map((n) => n.id)).size === 45 &&
    new Set(nights.map((n) => n.name)).size === 45,
  "forty-five evenings, all different",
);
const careful = [];
for (const n of nights) {
  const e = n.e,
    a = solve(e, begin(e), 20000);
  serve(e, n.id);
  ok(e.guests[0].kind !== "polite", n.id, "the first guest has nobody to wait for");
  ok(
    e.trays >= 2 && e.trays <= 3 && e.rows.length <= 5 && Math.max(...e.rows.map((r) => r.length)) <= 5,
    n.id,
    "too much for the screen",
  );
  ok(a && a.states <= 9000, n.id, "too much to think about for the hint", a?.states);
  const c = luck(e, 300, true),
    any = luck(e, 300, false);
  careful.push(c);
  /* from the second week on it isn't enough to look at the next plate only, and never to tap anything */
  if (nights.indexOf(n) >= 5) ok(c < 0.75, n.id, "too easy", c);
  if (nights.indexOf(n) >= 10) ok(c < 0.35 && any < 0.2, n.id, "too easy", c, any);
  /* and in the last three weeks not to empty one row after the other, or to take one of each in turn */
  if (nights.indexOf(n) >= 30) {
    const l = e.rows.map((_, i) => i),
      back = l.slice().reverse(),
      long = Math.max(...e.rows.map((x) => x.length));
    for (const o of [l, back]) {
      const down = o.flatMap((i) => e.rows[i].map(() => i)),
        turns = Array.from({ length: long }, (_, k) => o.filter((i) => e.rows[i].length > k)).flat();
      for (const w of [down, turns])
        ok(
          !won(
            e,
            w.reduce((s, i) => put(e, s, i) ?? s, begin(e)),
          ),
          n.id,
          "works without a look at it",
          w.join(""),
        );
    }
  }
  ok(
    !e.guests[0].waits && e.guests.every((g, i) => g.kind !== "parrot" || e.guests[i].seat > e.guests[0].seat),
    n.id,
    "the parrot has nobody to listen to",
  );
}
/* every week has its guest */
for (const [c, kind] of [
  ["b", "polite"],
  ["c", "child"],
  ["d", "pair"],
  ["e", "cat"],
  ["g", "parrot"],
])
  for (const n of nights.filter((x) => x.id[0] === c))
    ok(
      n.e.guests.some((g) => g.kind === kind),
      n.id,
      "no",
      kind,
    );
for (const n of nights.filter((x) => x.id[0] === "h"))
  ok(
    n.e.guests.some((g) => g.waits),
    n.id,
    "nobody waits for a stool",
  );
for (const n of nights)
  for (const w of n.cast ?? [])
    ok(
      n.e.guests.some((g) =>
        w === "count" || w === "lady" || w === "butler" ? g.kind === "polite" : g.kind === "child",
      ),
      n.id,
      w,
      "is not there",
    );
for (const n of [...nights, ...DAILY])
  ok(
    n.name.length <= 24 && n.before.length <= 80 && n.after.length <= 100,
    n.name,
    "too much text",
    n.before.length,
    n.after.length,
  );

/* the rules, one by one */
const one = (who, rows) => unpack(`3 ${who} ${rows}`),
  eaten = (e, taps) => taps.reduce((s, r) => put(e, s, r), begin(e)).ate.map((a) => a.join());
ok(same(eaten(one("Pst", "ts"), [0, 0]), ["salmon,tuna"]), "tuna waits on the belt until the salmon is eaten");
ok(same(eaten(one("PssWe", "ess"), [0]), ["", ""]), "the polite one doesn't begin");
ok(same(eaten(one("PssWe", "ess"), [0, 0]), ["salmon", "egg"]), "and eats when the other has begun");
ok(same(eaten(one("C2Pt", "too"), [0]), ["tuna", ""]), "a child takes what is red");
ok(same(eaten(one("T2Pe", "ees"), [0, 0]), ["egg,egg", ""]), "twins want the same again");
ok(same(eaten(one("T2Ps", "ese"), [0, 0]), ["egg", "salmon"]), "and nothing else in between");
ok(same(eaten(one("K2Pe", "ehl"), [0, 0]), ["shrimp", "egg"]), "a cat takes fish only");
ok(same(eaten(one("PsE1", "ts"), [0, 0]), ["salmon", ""]), "a parrot takes nothing that nobody has eaten next to him");
ok(same(eaten(one("PseE2", "sses"), [0, 0]), ["salmon", "salmon"]), "but the same again");
ok(same(eaten(one("PseE2", "sesee"), [0, 0, 0, 0]), ["salmon,egg", "egg"]), "and only what was eaten last");
ok(same(eaten(one("PsE1E1", "sss"), [0, 0, 0]), ["salmon", "salmon", "salmon"]), "one parrot repeats another");
ok(same(eaten(one("Ps+Pt", "tst"), [0]), ["", ""]), "who waits for a stool eats nothing");
ok(same(eaten(one("Ps+Pt", "tst"), [0, 0]), ["salmon", "tuna"]), "until the one before is full");
ok(same(eaten(one("Ps+PtE2", "sst"), [0, 0]), ["salmon", "", "salmon"]), "a parrot remembers who has gone");
ok(same(eaten(one("Ps+PtE2", "stst"), [0, 0, 0]), ["salmon", "tuna", ""]), "and hears the new one");
ok(same(eaten(one("Ps+PtteWee", "see"), [0, 0]), ["salmon", "", ""]), "somebody polite waits for the new one again");
ok(
  same(eaten(one("PseWe+Pt", "set"), [0, 0]), ["salmon,egg", "", ""]),
  "and nobody sits down before that one has eaten",
);
{
  const e = one("Pss", "eoree.ss");
  let s = begin(e);
  for (let i = 0; i < 3; i++) s = put(e, s, 0);
  ok(lost(e, s) && put(e, s, 1) === null, "a full belt is the end");
  ok(wayFrom(e, put(e, put(e, begin(e), 0), 0)) === null, "and the hint knows it before");
}
/* whatever somebody taps: no plate is lost and none appears, nobody eats what they don't want, and the same tap does the same */
let seed = 11;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const n of nights)
  for (let g = 0; g < 40; g++) {
    const e = n.e;
    let s = begin(e);
    for (let k = 0; k < 40; k++) {
      const row = Math.floor(r() * e.rows.length),
        before = JSON.stringify(s),
        steps = [],
        q = put(e, s, row, steps);
      ok(before === JSON.stringify(s), n.id, "a tap changes the past");
      if (!q) {
        if (!s.on.includes(null) || s.gone.every((x, i) => x === e.rows[i].length)) break;
        continue;
      }
      ok(same(q, put(e, s, row)), n.id, "not always the same");
      ok(
        steps.filter((x) => x.kind === "put").length === 1 && steps.length < ROUND * (e.trays + 2),
        n.id,
        "the belt turns for too long",
        steps.length,
      );
      const out = q.gone.reduce((a, b) => a + b, 0);
      ok(out === q.on.filter(Boolean).length + q.ate.flat().length, n.id, "a plate is lost");
      ok(
        !q.on.includes(null) || q.on.some((d, t) => !d && (q.at + (t * ROUND) / e.trays) % ROUND === 0),
        n.id,
        "no free tray at the kitchen",
      );
      e.guests.forEach((x, i) => {
        const a = q.ate[i];
        ok(a.length <= total(x) && full(x, a) === (a.length === total(x)), n.id, "too much eaten");
        if (x.kind === "plain" || x.kind === "polite")
          ok(
            a.every((d, j) => d === x.want[j]),
            n.id,
            "not what was ordered",
          );
        if (x.kind === "child") ok(a.every(isRed), n.id, "not red");
        if (x.kind === "cat") ok(a.every(isFish), n.id, "no fish");
        ok(!a.length || sits(e, s, i) || sits(e, q, i), n.id, "eats without a stool");
        if (x.kind === "parrot" && a.length > s.ate[i].length)
          ok(
            e.guests.some((y, j) => y.seat < x.seat && q.ate[j].includes(a[a.length - 1])),
            n.id,
            "the parrot has made something up",
          );
        if (x.kind === "pair") ok(a.length < 2 || a[0] === a[1], n.id, "not the same");
      });
      s = q;
    }
  }
/* after a loss: so many plates back, and it works out again. One less, and it doesn't */
for (const n of nights) {
  const e = n.e;
  let many = 0;
  for (let g = 0; g < 12; g++) {
    const past = [];
    let s = begin(e);
    while (!won(e, s) && !lost(e, s)) {
      const q = put(e, s, Math.floor(r() * e.rows.length));
      if (!q) continue;
      past.push(s);
      s = q;
    }
    if (won(e, s)) continue;
    const k = wrongFor(e, past);
    many += k > 1;
    ok(k >= 1 && wayFrom(e, past[past.length - k]), n.id, k, "plates back, and it still can't work out");
    ok(k === 1 || !wayFrom(e, past[past.length - k + 1]), n.id, "fewer plates than", k, "are enough");
  }
  if (nights.indexOf(n) >= 30) ok(many, n.id, "one plate back is always enough");
}
/* the short lines say everything, and the mornings of a year and a half */
for (const c of [...CODES.flat(), ...DAYS]) ok(pack(unpack(c)) === c, c, "the short line is not the same evening");
ok(new Set([...CODES.flat(), ...DAYS]).size === 45 + DAYS.length, "the same evening twice");
const first = Math.floor(Date.UTC(2026, 11, 28) / 864e5);
for (let d = first; d < first + 550; d++) serve(todayOf(d).e, `day ${d}`);
for (let k = 0; k < 8; k++) serve(swap(nights[7].e, k), `swap ${k}`);
console.log(
  `45 evenings; who only looks at the next plate gets through: ${careful.map((c) => Math.round(c * 100)).join(" ")} times in a hundred; ${DAYS.length} evenings of the day`,
);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
