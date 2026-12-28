// Every field: it works out, not by luck, everything in it matters, and a slightly faster fox changes nothing.
import { AD, CHAPTERS, DAYS } from "./src/fields.ts";
import { judge } from "./src/make.ts";
import { pack, unpack } from "./src/pack.ts";
import * as R from "./src/rules.ts";
let bad = 0;
const no = (...a) => (bad++, console.error("  ", ...a)),
  is = (a, b, what) =>
    JSON.stringify(a) !== JSON.stringify(b) && no(what, "is", JSON.stringify(a), "not", JSON.stringify(b));

/* a small land of our own: three meadows in a row, the barn at the foot of the last one */
const W = R.W,
  plain = (o) => ({
    land: [..."abc"].map((c) => c.repeat(W * 4)).join(""),
    gates: [
      { x: 4, y: 3, d: 1, kind: "g" },
      { x: 4, y: 7, d: 1, kind: "g" },
    ],
    barn: 11 * W + 4,
    sheep: W + 4,
    foxes: [],
    hens: [],
    dogs: [],
    bones: [],
    clover: [],
    ...o,
  }),
  after = (f, ...taps) => taps.reduce((s, i) => R.tap(f, s, i), R.begin(f)),
  herd = (s) => s.way.at(-1),
  who = (s, w) => s.beasts.find((b) => b.who === w);
{
  const f = plain({});
  is(R.tick(f, R.begin(f)), false, "nobody runs before a gate is open");
  is(herd(after(f, 0)), f.sheep, "without clover and barn the sheep stay");
  is(after(f, 0, 1).home, true, "the way to the barn");
}
{
  const f = plain({
    clover: [
      [W * 5 + 1, 1],
      [W * 6 + 7, 3],
    ],
  });
  is(herd(after(f, 0)), W * 6 + 7, "the greenest clover");
  is(after(f, 0, 1).home, true, "the barn is better than clover");
  is(herd(after({ ...f, sheep: W * 5 + 1 }, 1)) === R.BARN, true, "from the clover to the barn");
}
{
  const f = plain({ foxes: [W * 5 + 4] });
  is(!!after(f, 0).caught, true, "the fox gets the sheep");
  is(!!after(f, 1).caught, false, "the fox stays when nobody can be reached");
  is(!!after(plain({ foxes: [W * 5 + 4], hens: [W * 6 + 4] }), 1).caught, false, "hens are nearer");
  is(
    who(after(plain({ foxes: [W * 5 + 4], hens: [W * 6 + 4] }), 1), "fox").done,
    "hens",
    "the fox is in the hen house",
  );
  is(who(after(plain({ foxes: [W * 5 + 4], dogs: [W * 9 + 4] }), 1), "fox").done, "held", "the dog watches the fox");
  is(
    who(after(plain({ foxes: [W * 5 + 4], dogs: [W * 9 + 4], bones: [W * 9 + 5] }), 1), "dog").done,
    "bone",
    "a bone is nearer",
  );
  is(after(plain({ foxes: [W * 5 + 4], dogs: [W * 9 + 4] }), 1, 0).home, true, "past a fox that is watched");
}
{
  const f = plain({
    ram: W * 5 + 4,
    gates: [
      { x: 4, y: 3, d: 1, kind: "w" },
      { x: 4, y: 7, d: 1, kind: "g" },
    ],
  });
  is(R.canTap(f, R.begin(f), 0), false, "nobody opens the rotten fence");
  /* the ram stands at the fence already, so he runs at once */
  const s = R.begin(f);
  while (R.tick(f, s));
  is(s.open[0], 1, "the ram opens it");
}
{
  const f = plain({
      clover: [[W * 5 + 4, 1]],
      gates: [
        { x: 4, y: 3, d: 1, kind: "f" },
        { x: 4, y: 7, d: 1, kind: "g" },
      ],
    }),
    s = after(f, 0);
  is([s.open[0], herd(s)], [2, W * 5 + 4], "falls shut behind the herd");
  is(R.canTap(f, s, 0), false, "and stays shut");
}
{
  const f = plain({
      black: W * 9 + 1,
      clover: [
        [W * 9 + 1, 3],
        [W * 5 + 2, 0],
      ],
    }),
    s = after(f, 1);
  is(who(s, "black").at, W * 5 + 2, "the black sheep likes it dry");
  is(after(f, 1, 0).home, true, "and comes home behind the others");
}

/* ---------- the fields ---------- */
const all = CHAPTERS.flatMap((c) => c.fields),
  luck = [];
if (all.length !== 30 || new Set(all.map((x) => x.name)).size !== 30 || new Set(all.map((x) => x.id)).size !== 30)
  no("thirty fields with thirty names");
const look = (code, name, most) => {
  const f = unpack(code);
  if (pack(f) !== code) no(name, "is written in another way than it is read");
  const s = R.begin(f);
  if (R.tick(f, s)) no(name, "somebody runs before a gate is open");
  /* no gate so near to another that a finger gets the wrong one */
  const at = (g) => [g.x + (g.d ? 0.5 : 1), g.y + (g.d ? 1 : 0.5)];
  f.gates.forEach((a, i) =>
    f.gates
      .slice(i + 1)
      .forEach((b) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]) < 1.4 && no(name, "two gates too near")),
  );
  const q = judge(f, most, 2);
  if (!q) return (no(name, "has no way home, is too easy, not clear, or something in it doesn't matter"), null);
  let t = R.begin(f);
  for (const i of q.best) t = R.tap(f, t, i);
  if (!t.home) no(name, "the way that was found doesn't lead home");
  return { f, q };
};
CHAPTERS.forEach((c, n) =>
  c.fields.forEach((x) => {
    const r = look(x.code, x.name, 0.6);
    if (!r) return;
    luck.push(Math.round(r.q.luck * 100));
    const { f } = r;
    if (
      ![
        f.foxes.length,
        f.hens.length,
        f.dogs.length,
        f.ram !== undefined,
        f.gates.some((g) => g.kind === "f"),
        f.black !== undefined,
      ][n]
    )
      no(x.name, "has nothing of what its chapter is about");
  }),
);
/* the field of the ad: two gates that go wrong at once */
{
  const f = unpack(AD),
    s = R.begin(f);
  if (f.gates.filter((_, i) => R.canTap(f, s, i) && R.tap(f, s, i).caught).length < 2)
    no("the ad needs two wrong gates");
}
if (DAYS.length < 366 || new Set(DAYS).size !== DAYS.length) no("a different field for every day of a year");
DAYS.forEach((d, i) => {
  const f = unpack(d),
    q = R.solve(f, 9000, true);
  if (!q.best || q.best.length < 4 || q.luck > 0.3 || q.close) no("day", i, q.best?.length, q.luck, q.close);
});
console.log(
  `30 fields work out; who taps without thinking gets home ${luck.join(" ")} times in a hundred; ${DAYS.length} fields of the day`,
);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
