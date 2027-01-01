// Simulated confectioners play every day. A thoughtful one always sells out, one who doesn't look soon has a full counter.
import { FACES } from "../../tools/faces.mjs";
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
  slices = (s) =>
    [...s.cells, ...Object.values(s.under)].reduce((a, p) => (p ? a.map((n, k) => n + p[k]) : a), [0, 0, 0, 0, 0, 0]);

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

{
  /* a mouse takes one slice of its cake from every plate that touches it, and goes when it is full */
  const there = [
      [0, plate(0, 0, 1)],
      [2, plate(0, 2, 2)],
      [6, plate(0, 0)],
    ],
    d = { ...day(["...", ".m.", "..."], [whole(1)], there), mice: [[4, 0, 3]] },
    s = R.begin(d);
  ok(!R.isFree(d, s, 4), "a plate on the mouse");
  s.hand[0] = plate(0, 0, 0);
  R.put(d, s, 0, 7);
  ok(s.cells[7][0] === 4 && s.mice[4].n === 2, "the mouse eats after the slices have moved", s.cells, s.mice);
  ok(s.cells[0][0] === 2 && s.cells[2][0] === 1, "the mouse eats round the corner");
  s.hand[0] = plate(0, 0, 0);
  const steps = R.put(d, s, 0, 3);
  ok(steps.filter((q) => q.is === "eat").length === 2, "two plates, two slices", steps);
  ok(R.isFree(d, s, 4) && steps.some((q) => q.is === "mouse"), "a full mouse stays");
}
{
  /* what it leaves can be just what somebody wants */
  const d = { ...day(["m.."], [{ is: "small", k: 1 }, whole(2)]), mice: [[0, 0, 9]] },
    { s } = put(d, plate(0, 1, 1, 1, 1), 1);
  ok(s.done[0] && !s.cells[1], "four alone after the mouse", s.cells);
}
{
  /* under the glass nothing moves, and then it takes part */
  const d = day(
      ["...", ".c."],
      [whole(0), whole(1)],
      [
        [4, plate(1, 1, 1, 1, 1)],
        [0, plate(0, 0, 0)],
      ],
    ),
    s = R.begin(d);
  ok(!s.cells[4] && s.under[4][1] === 5, "under the glass");
  s.hand[0] = plate(1);
  R.put(d, s, 0, 3);
  ok(s.cells[3][1] === 1 && s.under[4], "through the glass");
  s.hand[0] = plate(0, 0, 0);
  R.put(d, s, 0, 1);
  ok(s.over === "done" && !Object.keys(s.under).length, "the glass opens, and the last slice joins", s);
}
{
  /* nobody bakes it any more, and too little of it is left */
  const d = { ...day(["m....."], [whole(5)], [[1, plate(5, 5, 5, 5, 5, 5, 1).map((n, k) => (k === 5 ? 5 : n))]]) },
    s = R.begin({ ...d, mice: [[0, 1, 3]] });
  R.put(d, s, 0, 4);
  ok(s.over === "gone" && R.gone(d, s) === 5, "five caramel are not enough", s.over);
}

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
      for (const q of steps) if (q.is === "eat") sold[q.k]++;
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
ok(chapters.length === 9 && days.length === 51 && new Set(days.map((d) => d.id)).size === 51, "the days");
ok(new Set(days.map((d) => d.name)).size === 51, "two days with one name");
ok(
  chapters
    .slice(6)
    .flatMap((c) => c.levels)
    .every((d) => d.mice || d.there),
  "a new day with nothing new",
);
/* whoever did the first 36 days is not told that they have changed */
{
  const { now, changed } = JSON.parse(await FACES("whole-cakes-only"));
  ok(!changed.length && Object.keys(now).length === 51, "days that say Updated", changed);
}
const rate = (d, who, n) => {
    let won = 0;
    for (let i = 1; i <= n; i++) won += P.play(d, who(i), 120).over === "done";
    return won / n;
  },
  easy = [],
  hard = [],
  fresh = [],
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
    d.orders.every(
      (o) =>
        o.is === "any" ||
        [o.k, ...(o.is === "half" ? [o.l] : [])].every((k) => d.kinds.includes(k) || R.gone(d, R.begin(d)) < 0),
    ),
    d.id,
    "a cake that nobody bakes",
  );
  const h = rate(d, P.hasty, 24);
  (i < 6 ? easy : i < 30 ? [] : i < 36 ? hard : fresh).push(h);
  luck.push(rate(d, P.blind, 12));
});
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
ok(Math.min(...easy) >= 0.9, "the first week is too hard", easy);
ok(mean(hard) < 0.6, "the last week is too easy", hard);
ok(mean(fresh.slice(5)) < 0.3, "the new weeks are too easy", fresh);
ok(mean(luck.slice(6)) < 0.45, "luck is enough", mean(luck));

/* ---------- a new counter every morning ---------- */
const seen = new Set(),
  loose = [],
  gift = [],
  never = [];
for (let n = 20815; n < 20815 + 60; n++) {
  const d = todayOf(n);
  ok(JSON.stringify(d) === JSON.stringify(todayOf(n)), n, "not the same for everyone");
  ok(P.play(d, P.good(1), 80).over === "done", n, "can't be done");
  seen.add(JSON.stringify([d.rows, d.orders]));
  /* three stars mean about the same every morning: twelve others try it too */
  const others = Array.from({ length: 12 }, (_, i) => P.play(d, P.good(100 + i), 80)).filter((s) => s.over === "done"),
    q = d.par[0] / Math.min(...others.map((s) => s.used));
  ok(d.par[0] < d.par[1], n, "strange limits", d.par);
  if (q > 1.3) loose.push(q);
  if (q > 1.5) gift.push(q);
  /* more than a fifth fewer than any of them needed */
  if (q < 0.8) never.push(q);
}
ok(loose.length <= 9 && gift.length <= 5, "three stars for hardly anything", loose, gift.length);
ok(never.length <= 2, "three stars out of reach", never);
ok(seen.size === 60, "the same day twice");

console.log(
  bad
    ? `${bad} FAILED`
    : `ok: ${days.length} days, who looks sells out on all of them, hasty ${Math.round(mean(easy) * 100)} % in the first and ${Math.round(mean(hard) * 100)} % in the last week, ${Math.round(mean(fresh) * 100)} % in the new ones, by luck ${Math.round(mean(luck) * 100)} %, 60 mornings`,
);
process.exit(bad ? 1 : 0);
