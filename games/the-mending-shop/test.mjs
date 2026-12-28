// Looks into every box: do the cracks fit, is there exactly one way, are all pieces large enough for a finger? And two years of mornings.
import { boxOf, leastThumb } from "./src/boxes.ts";
import { right, under, ways } from "./src/glass.ts";
import { edgeFar, effort, within } from "./src/shards.ts";
import { chapters, DAILY, things } from "./src/things.ts";
import { todayOf } from "./src/today.ts";
import { fits, meets, far, run, teethOf, waysOf, works } from "./src/wheels.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  console.error("BAD", ...what);
};
const size = (l) =>
  Math.abs(l.reduce((s, [x, y], i) => s + x * l[(i + 1) % l.length][1] - y * l[(i + 1) % l.length][0], 0) / 2);

const dish = (t, { shards, spare, turns }) => {
  const whole = shards.filter((_, i) => i !== spare),
    parts = 1 + Math.max(...whole.map((s) => s.of));
  ok(whole.length === t.job.n + (t.job.too ? t.job.too.n : 0) || t.job.too, t.id, "pieces are missing", whole.length);
  ok(turns.length === shards.length && (t.job.turns || turns.every((q) => q === 0)), t.id, "wrong turns");
  ok(spare < 0 === !t.job.spare, t.id, "the wrong piece too many");
  shards.forEach((s, i) => {
    ok(s.thumb >= leastThumb(shards.length) - 0.001, t.id, "a piece is too small", i, s.thumb);
    ok(within(s.line, ...s.at), t.id, "the middle is outside", i);
    ok(size(s.line) > 0.05, t.id, "a crumb", i);
    if (i === spare) return;
    ok(s.next.length > 0, t.id, "a piece that touches nothing", i);
    for (const o of s.next) {
      const b = shards[o.who];
      ok(b.of === s.of, t.id, "a crack between two things");
      ok(
        b.next.some((q) => q.who === i),
        t.id,
        "a crack with one side",
        i,
        o.who,
      );
      ok(
        o.crack.length > 1 && o.crack.every(([x, y]) => edgeFar(s.line, x, y) < 0.02 && edgeFar(b.line, x, y) < 0.02),
        t.id,
        "a crack beside the pieces",
        i,
        o.who,
      );
    }
  });
  /* everything of one thing hangs together */
  for (let d = 0; d < parts; d++) {
    const mine = whole.filter((s) => s.of === d).map((s) => shards.indexOf(s)),
      seen = new Set([mine[0]]);
    for (const i of seen) for (const o of shards[i].next) seen.add(o.who);
    ok(seen.size === mine.length, t.id, "two halves that don't touch");
  }
};
const glass = (t, { window: q }) => {
  ok(q.panes.length === t.job.panes + (t.job.spare ? 1 : 0), t.id, "panes are missing", q.panes.length);
  ok(right(q, q.key), t.id, "the way doesn't work");
  ok(ways(q, 3).length === 1, t.id, "not exactly one way");
  ok(q.key.filter((k) => !k).length === (t.job.spare ? 1 : 0), t.id, "too many panes stay outside");
  ok(
    !right(
      q,
      q.key.map(() => null),
    ),
    t.id,
    "nothing to do",
  );
  q.key.forEach((k, i) => ok(!k || under(q, i, k), t.id, "a pane beside the window", i));
  ok(!t.job.turns ? q.key.every((k) => !k || k.turn === 0) : true, t.id, "a turn that can't be done");
};
const engine = (t, { machine: m }) => {
  ok(works(m, m.key), t.id, "it doesn't run");
  ok(
    !works(
      m,
      m.box.map(() => -1),
    ),
    t.id,
    "it runs without help",
  );
  ok(waysOf(m, 3).length === 1, t.id, "not exactly one way");
  ok(m.key.filter((k) => k < 0).length === (t.job.spare ? 1 : 0), t.id, "wheels left over");
  ok(m.ends.length === (t.job.also ? 2 : 1), t.id, "the wrong number of ends");
  /* one after another, in any order, they can be put in */
  const at = m.box.map(() => -1);
  m.key.forEach((p, i) => {
    if (p < 0) return;
    ok(fits(m, at, i, p), t.id, "the wheel doesn't fit", i);
    at[i] = p;
  });
  const teeth = teethOf(m, m.key),
    v = run(m, teeth);
  ok(v && m.ends.every((e) => v[e]), t.id, "the end stands still");
  /* wheels that touch turn against each other */
  for (let a = 0; a < teeth.length; a++)
    for (let b = 0; b < a; b++)
      if (teeth[a] && teeth[b] && v[a] && meets(far(m.pins[a], m.pins[b]), teeth[a], teeth[b]))
        ok(v[a] * v[b] < 0 && Math.abs(v[a] * teeth[a] + v[b] * teeth[b]) < 1e-6, t.id, "the wrong speed", a, b);
};
const look = (t) => {
  const b = boxOf(t.job, t.seed);
  ({ dish, glass, engine })[b.kind](t, b);
  ok(JSON.stringify(b) === JSON.stringify(boxOf(t.job, t.seed)), t.id, "not always the same");
};

ok(things.length === 36 && new Set(things.map((t) => t.id)).size === 36, "36 things, all different");
ok(chapters.length === 6 && chapters.every((c) => c.things.length === 6), "six chapters of six");
let most = 0;
for (const t of things) {
  effort.n = 0;
  look(t);
  most = Math.max(most, effort.n / 2);
  ok(t.before.length <= 110 && t.after.length <= 130, t.id, "too much text", t.before.length, t.after.length);
}
ok(most < 12, "a box takes too long to pack", most);
for (const d of DAILY) ok(d.before.length <= 110 && d.after.length <= 130, d.who, "too much text");
const kinds = {},
  first = Math.floor(Date.UTC(2026, 11, 28) / 864e5);
for (let d = first; d < first + 728; d++) {
  const t = todayOf(d);
  kinds[t.job.kind] = (kinds[t.job.kind] ?? 0) + 1;
  if ((d - first) % 7 === 0 || d < first + 40) look({ ...t, id: `day ${d}` });
  else boxOf(t.job, t.seed);
}
console.log(`${things.length} things, ${JSON.stringify(kinds)} days, at most ${most} tries for a box`);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
