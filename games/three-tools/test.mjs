// Saves every house, tries what happens without each of the tools, and lets somebody play who just does something. And the houses of a year of mornings.
import { mirror, pack, unpack } from "./src/code.ts";
import { CODES, DAYS } from "./src/codes.ts";
import { chapters, houses } from "./src/houses.ts";
import { luck, random } from "./src/make.ts";
import { act, begin, future, hands, solve, step, use } from "./src/rules.ts";
import { DAILY } from "./src/street.ts";
import { todayOf } from "./src/today.ts";
import { CAN, LOST, would } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const look = (h, id = h.id) => {
  const p = h.plan,
    n = p.w * p.h,
    s = begin(p),
    f = future(p, s);
  ok(
    [p.hole, p.leak, p.pipe, p.live, p.drain, p.fire, p.water, p.smoke, p.window].every((l) => l.length === n),
    id,
    "rooms are missing",
  );
  ok(p.tools.length === 3 && new Set(p.tools.map((t) => t.kind)).size === 3, id, "not three tools");
  /* it has to begin badly, and not be lost before anybody could think */
  ok(f.lost && f.all.length >= 3, id, "no trouble, or too much at once", f.all.length);
  const a = solve(p, undefined, 10, 200000);
  ok(a, id, "it can't be saved");
  if (!a) return;
  ok(a.way.length === h.least, id, "the fewest hands are wrong", a.way.length, h.least);
  let q = s;
  for (const x of a.way) {
    ok(!q.lost, id, "lost on the way");
    if (x.tool >= 0) ok(would(p, q, x.tool, x.room).length > 8, id, "nothing to say");
    q = act(p, q, x);
  }
  ok(future(p, q).saved, id, "not saved in the end");
  return a;
};

ok(
  houses.length === 30 &&
    new Set(houses.map((h) => h.id)).size === 30 &&
    new Set(houses.map((h) => h.name)).size === 30,
  "thirty houses, all different",
);
ok(
  chapters.every((c) => c.houses.length === 5),
  "five in every street",
);
const chance = [];
for (const h of houses) {
  const a = look(h),
    p = h.plan;
  /* from the second house on nobody gets through without all three tools, and hardly anybody by chance */
  if (h.id === "a1") continue;
  p.tools.forEach((t, i) =>
    ok(
      !solve({ ...p, tools: p.tools.map((x, k) => (k === i ? { ...x, uses: 0 } : x)) }, undefined, h.least + 1, 200000),
      h.id,
      "the",
      t.kind,
      "is not needed",
    ),
  );
  const l = luck(p, 400, h.least + 3);
  chance.push(l);
  ok(l < 0.06, h.id, "too easy to save by chance", l);
  ok(a.ways <= 8, h.id, "too many ways", a.ways);
}
for (const h of houses)
  ok(
    h.name.length <= 20 && h.before.length <= 84 && h.after.length <= 110,
    h.id,
    "too much text",
    h.name.length,
    h.before.length,
    h.after.length,
  );
for (const h of DAILY)
  ok(h.name.length <= 24 && h.before.length <= 84 && h.after.length <= 110, h.name, "too much text");
for (const t of [...Object.values(CAN), ...Object.values(LOST).map((l) => l[1])])
  ok(t.length <= 110, "too much text", t);

/* the short lines say everything about a house, also in a mirror */
for (const [c] of [...CODES.flat(), ...DAYS]) {
  const p = unpack(c, "x", "");
  ok(pack(p) === c, c, "the short line is not the same house");
  ok(same(mirror(mirror(p)), p), c, "a mirror in a mirror");
}

/* the rules, one by one, in a house of two floors */
{
  const p = unpack("2Bwl.5c05x05c1000.---.", "t", ""),
    s = begin(p);
  let q = step(p, begin(p));
  ok(q.water[1] === 1 && q.fire[2] === 2, "the first step");
  q = step(p, q);
  ok(q.water[1] === 1 && q.water[3] === 1, "water falls through the hole", q.water);
  use(p, s, 0, 2);
  ok(s.fire[2] === 0 && s.smoke[2] && !s.full[0], "water makes smoke out of fire");
  const t = begin(p);
  use(p, t, 2, 2);
  ok(t.fire[2] === 0 && !t.smoke[2] && !t.uses[2], "a blanket makes no smoke");
}
/* whatever somebody does: the numbers stay sensible, and the same hand always does the same */
const r = random(5);
for (const h of houses)
  for (let g = 0; g < 60; g++) {
    let s = begin(h.plan);
    for (let k = 0; k < 14 && !s.lost; k++) {
      const l = hands(h.plan, s),
        x = l[Math.floor(r() * l.length)],
        before = JSON.stringify(s),
        q = act(h.plan, s, x);
      ok(before === JSON.stringify(s), h.id, "a hand changes the past");
      ok(same(q, act(h.plan, s, x)), h.id, "not always the same");
      ok(
        q.fire.every((f) => f >= 0) && q.water.every((w) => w >= 0) && q.uses.every((u) => u >= 0),
        h.id,
        "less than nothing",
      );
      s = q;
    }
  }
/* the mornings */
const first = Math.floor(Date.UTC(2026, 11, 28) / 864e5);
for (let d = first; d < first + 365; d++) look(todayOf(d), `day ${d}`);
console.log(
  `30 houses with ${houses.map((h) => h.least).join(" ")} hands, by chance at most ${Math.max(...chance)}; ${DAYS.length} houses for the mornings, and each in a mirror`,
);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
