// Simulated confectioners play every day. A thoughtful one always sells out, one who doesn't look soon has a full counter.
const { chapters, days } = await import("./src/days.ts"),
  { todayOf } = await import("./src/today.ts"),
  R = await import("./src/rules.ts"),
  P = await import("./src/players.ts");
let bad = 0;
const ok = (c, ...t) => {
    if (c) return;
    bad++;
    console.log("FAIL", ...t);
  },
  plate = (...q) => [0, 1, 2, 3, 4, 5].map((k) => q.filter((n) => n === k).length),
  day = (rows, orders, there = []) => ({
    id: "t",
    name: "",
    rows,
    orders,
    there,
    kinds: [0, 1, 2],
    seed: 5,
    mixed: 0.5,
    par: [1, 2],
  }),
  whole = (k) => ({ is: "whole", k }),
  /** Put this plate at that place. */
  put = (d, p, at) => {
    const s = R.begin(d);
    s.hand[0] = p;
    return { s, steps: R.put(d, s, 0, at) };
  },
  slices = (s) => s.cells.reduce((a, p) => (p ? a.map((n, k) => n + p[k]) : a), [0, 0, 0, 0, 0, 0]);

/* ---------- the rule ---------- */
{
  /* slices go where most of their kind are */
  const { s } = put(day(["..."], [whole(5)], [[1, plate(0, 0, 0, 1)]]), plate(0, 1, 1), 0);
  ok(s.cells[1][0] === 4 && s.cells[0][1] === 3 && !s.cells[0][0] && !s.cells[1][1], "the rule", s.cells);
}
{
  /* with equal numbers they come to the new plate */
  const { s } = put(day(["..."], [whole(5)], [[1, plate(0, 2)]]), plate(0, 1), 0);
  ok(s.cells[0][0] === 2 && s.cells[1][2] === 1, "equal numbers", s.cells);
}
{
  /* six of a kind are sold, an empty plate goes, corners don't touch */
  const { s, steps } = put(
    day(
      ["...", "..."],
      [whole(0), whole(1)],
      [
        [1, plate(0, 0, 0)],
        [5, plate(0, 0)],
      ],
    ),
    plate(0, 0, 0),
    0,
  );
  ok(steps.some((q) => q.is === "sell" && q.order === 0) && s.done[0] && !s.over, "no sale");
  ok(!s.cells[0] && !s.cells[1] && s.cells[5]?.[0] === 2, "corners touch", s.cells);
}
{
  /* the glass opens after a sale next to it, not after one further away */
  const { s } = put(day([".c", "..", "c."], [whole(0), whole(1)], [[2, plate(0, 0, 0)]]), plate(0, 0, 0), 0);
  ok(s.covers.length === 1 && s.covers[0] === 4, "glass", s.covers);
}
{
  /* the cat gets up after its number of plates, and nobody can use its place before */
  const d = day(["2...."], [whole(5)]),
    s = R.begin(d);
  ok(!R.put(d, s, 0, 0), "a plate on the cat");
  R.put(d, s, 0, 4);
  ok(!R.isFree(d, s, 0), "the cat is too early");
  R.put(d, s, 0, 2);
  ok(R.isFree(d, s, 0), "the cat stays");
}
ok(R.fits({ is: "half", k: 0, l: 1 }, plate(0, 0, 1, 1, 1, 1)), "four and two are no half and half");
ok(!R.fits({ is: "half", k: 0, l: 1 }, plate(0, 1, 1, 1, 1, 1)), "one and five are a half and half");
ok(R.fits({ is: "small", k: 0 }, plate(0, 0, 0, 0)) && !R.fits({ is: "small", k: 0 }, plate(0, 0, 0, 0, 1)), "small");

/* ---------- nothing gets lost, whatever somebody does ---------- */
for (const d of days)
  for (let i = 1; i <= 6; i++) {
    const s = R.begin(d),
      head = P.blind(i);
    while (!s.over && s.used < 150) {
      const m = head(d, s),
        had = slices(s),
        same = R.copy(s),
        steps = (had.forEach((_, k) => (had[k] += s.hand[m[0]][k])), R.put(d, s, ...m)),
        sold = steps.filter((q) => q.is === "sell").reduce((a, q) => a.map((n, k) => n + q.what[k]), slices(s));
      ok(`${sold}` === `${had}`, d.id, "slices got lost", had, sold);
      ok(
        s.cells.every((p) => !p || (R.total(p) > 0 && R.total(p) <= R.FULL)),
        d.id,
        "a plate with too much",
      );
      ok(s.hand.length === R.HAND && steps.length < 60, d.id, "hand or steps", steps.length);
      R.put(d, same, ...m);
      ok(JSON.stringify(same) === JSON.stringify(s), d.id, "not the same twice");
      if (bad) break;
    }
  }

/* ---------- every day ---------- */
ok(chapters.length === 6 && days.length === 36 && new Set(days.map((d) => d.id)).size === 36, "the days");
const rate = (d, who, n) => {
    let won = 0;
    for (let i = 1; i <= n; i++) won += P.play(d, who(i), 120).over === "done";
    return won / n;
  },
  easy = [],
  hard = [],
  luck = [];
days.forEach((d, i) => {
  const runs = [1, 2, 3, 4, 5, 6].map((q) => P.play(d, P.good(q), 90)),
    fewest = Math.min(...runs.map((s) => s.used));
  ok(
    runs.every((s) => s.over === "done"),
    d.id,
    d.name,
    "can't be done by somebody who looks",
  );
  if (fewest > d.par[0])
    ok((P.best(d, 24, 70)?.length ?? 99) <= d.par[0], d.id, "three stars out of reach", fewest, d.par);
  ok(d.par[0] < d.par[1], d.id, "stars");
  ok(
    d.orders.every((o) => o.is === "any" || (d.kinds.includes(o.k) && (o.is !== "half" || d.kinds.includes(o.l)))),
    d.id,
    "a cake that nobody bakes",
  );
  const h = rate(d, P.hasty, 24);
  (i < 6 ? easy : i > 29 ? hard : []).push(h);
  luck.push(rate(d, P.blind, 12));
});
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
ok(Math.min(...easy) >= 0.9, "the first week is too hard", easy);
ok(mean(hard) < 0.6, "the last week is too easy", hard);
ok(mean(luck.slice(6)) < 0.45, "luck is enough", mean(luck));

/* ---------- a new counter every morning ---------- */
const seen = new Set();
for (let n = 20815; n < 20815 + 60; n++) {
  const d = todayOf(n);
  ok(JSON.stringify(d) === JSON.stringify(todayOf(n)), n, "not the same for everyone");
  ok(P.play(d, P.good(1), 80).over === "done", n, "can't be done");
  seen.add(JSON.stringify([d.rows, d.orders]));
}
ok(seen.size === 60, "the same day twice");

console.log(
  bad
    ? `${bad} FAILED`
    : `ok: ${days.length} days, who looks sells out on all of them, hasty ${Math.round(mean(easy) * 100)} % in the first and ${Math.round(mean(hard) * 100)} % in the last week, by luck ${Math.round(mean(luck) * 100)} %, 60 mornings`,
);
process.exit(bad ? 1 : 0);
