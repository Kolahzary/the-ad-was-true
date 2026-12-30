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

{
  /* the grey gate counts the herd as one, and stays up until its last sheep is through: "somebody quick can slip in with them" */
  const f = plain({
      black: W + 6,
      gates: [
        { x: 4, y: 3, d: 1, kind: "f" },
        { x: 4, y: 7, d: 1, kind: "g" },
      ],
      clover: [[W * 5 + 4, 0]],
    }),
    s = after(f, 1);
  is(after(f, 1, 0).home, true, "the black sheep slips through with the herd");
  is(s.open[0], 0, "the grey gate is still shut before that");
  /* alone it goes first, and then the gate is down for the others */
  const t = after(
    {
      ...f,
      sheep: W * 5 + 4,
      clover: [
        [W * 5 + 1, 0],
        [W * 5 + 4, 9],
      ],
    },
    0,
  );
  is(t.open[0], 2, "behind the black sheep alone it falls");
}
{
  /* two gates on one rope, one above and one below the herd */
  const f = plain({
      sheep: W * 5 + 4,
      clover: [[W + 1, 2]],
      gates: [
        { x: 4, y: 3, d: 1, kind: "p" },
        { x: 4, y: 7, d: 1, kind: "p" },
      ],
    }),
    s = after(f, 0);
  is([s.open, herd(s)], [[1, 0], W + 1], "a gate on a rope opens like any other");
  const t = R.tap(f, s, 1);
  is([t.open, t.home], [[0, 1], false], "when one opens, the other falls shut");
  is(R.canTap(f, t, 0), true, "and can be opened again");
  is(R.tap(f, t, 0).open, [1, 0], "as often as one likes");
  is(R.solve(f).best, [1], "straight to the barn");
  is(R.solve(f, 4000, false, s).best, null, "once up there, no way home");
}

/* ---------- the fields ---------- */
const all = CHAPTERS.flatMap((c) => c.fields),
  luck = [];
if (all.length !== 45 || new Set(all.map((x) => x.name)).size !== 45 || new Set(all.map((x) => x.id)).size !== 45)
  no("forty-five fields with forty-five names");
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
const roped = (f) => f.gates.some((g) => g.kind === "p" || g.kind === "q"),
  /* what the first six chapters kept apart */
  STRANGE = [
    (f) => f.dogs.length > 0,
    (f) => f.ram !== undefined,
    (f) => f.gates.some((g) => g.kind === "f"),
    (f) => f.black !== undefined,
    (f) => f.hens.length > 0,
  ],
  /** How often somebody gets home who opens any gate, but none that gets somebody caught at once. */
  careful = (f, taps) => {
    const all = new Map(),
      look = (s) => {
        const k = `${R.key(s)}|${s.hens}|${s.bones}`;
        let o = all.get(k);
        if (!o) {
          all.set(k, (o = { home: s.home, to: [], v: +s.home }));
          if (!s.home)
            f.gates.forEach((_, i) => {
              if (!R.canTap(f, s, i)) return;
              const t = R.tap(f, s, i);
              if (!t.caught) o.to.push(look(t));
            });
        }
        return o;
      },
      first = look(R.begin(f));
    for (let n = 0; n < taps; n++) {
      const l = [...all.values()],
        v = l.map((o) => (o.to.length ? o.to.reduce((a, q) => a + q.v, 0) / o.to.length : o.v));
      l.forEach((o, i) => (o.v = v[i]));
    }
    return first.v;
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
        roped(f),
        !roped(f) && STRANGE.filter((q) => q(f)).length > 1,
        roped(f) && STRANGE.some((q) => q(f)),
      ][n]
    )
      no(x.name, "has nothing of what its chapter is about");
    if (n > 5) {
      /* the later ones: being careful for one gate is not enough, and no rope is there for show */
      const c = careful(f, r.q.best.length * 3);
      if (c > 0.5) no(x.name, "is won by whoever only never lets anybody be caught at once", c);
      if (f.gates.length > 9) no(x.name, "has more gates than there are number keys");
      for (const k of ["p", "q"]) {
        const l = f.gates.filter((g) => g.kind === k).length;
        if (l !== 0 && l !== 2) no(x.name, "has a rope with", l, "ends");
      }
    }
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
  `${all.length} fields work out; who taps without thinking gets home ${luck.join(" ")} times in a hundred; ${DAYS.length} fields of the day`,
);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
