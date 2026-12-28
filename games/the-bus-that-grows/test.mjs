// Simulated drivers steer through every day, without a page: with thought it can be done, by taking whoever is nearest it can't.
import assert from "node:assert/strict";
import { chapters, levels } from "./src/days.ts";
import * as D from "./src/drivers.ts";
import * as R from "./src/rules.ts";

/* ---------- the towns and days are well made ---------- */
assert.equal(new Set(levels.map((d) => d.id)).size, levels.length, "every day has its own id");
for (const d of levels) {
  const w = d.town[0].length;
  assert(
    d.town.every((r) => r.length === w && /^[.#T~m=xA-H]+$/.test(r)),
    `${d.id}: a crooked town`,
  );
  assert(d.three < d.two && d.two < d.dark, `${d.id}: stars out of order`);
  const ids = R.stops(d).map((s) => s.id);
  assert(d.fares.length <= 30, `${d.id}: too many people`);
  d.fares.forEach((f, i) => {
    assert(ids.includes(f.to), `${d.id}: there is no ${f.to}`);
    for (const g of d.fares.slice(0, i))
      assert(Math.hypot(f.cell[0] - g.cell[0], f.cell[1] - g.cell[1]) > 1.4, `${d.id}: two stand at ${f.cell}`);
    for (const h of d.shut ?? [])
      assert(!h.cells.some((c) => c[0] === f.cell[0] && c[1] === f.cell[1]), `${d.id}: somebody stands in the way`);
  });
  for (const h of d.shut ?? [])
    for (const c of h.cells) assert(R.isRoad(R.at(d, ...c)), `${d.id}: ${h.what} not on a street`);
  for (const c of d.cars ?? [])
    for (let i = 0; i < c.length; i++)
      assert(
        c[i][0] === c[(i + 1) % c.length][0] || c[i][1] === c[(i + 1) % c.length][1],
        `${d.id}: a car cuts across`,
      );
  for (const c of R.start(d).cars)
    for (let i = 0; i < R.long(c.way); i += 10)
      assert(
        R.isRoad(
          R.at(
            d,
            ...R.along(c.way, i)
              .slice(0, 2)
              .map((v) => Math.floor(v / R.CELL)),
          ),
        ),
        `${d.id}: a car in a house`,
      );
  /* what can be earned is enough for every growth but maybe the last */
  const all = d.fares.reduce((a, f) => a + R.PAYS[f.who ?? "one"], 0);
  for (const [n, ups] of d.grow) {
    assert(n < all, `${d.id}: nobody can pay ${n}`);
    assert(ups.length > 1 && new Set(ups).size === ups.length, `${d.id}: no choice`);
  }
  assert(Math.max(...d.fares.map((f) => R.SIZE[f.who ?? "one"])) <= 3, `${d.id}: somebody fits into no bus`);
}

/* ---------- small rules ---------- */
{
  const d = levels[0],
    s = R.start(d);
  for (let i = 0; i < 600; i++) R.step(d, s, { a: 0, power: 0 });
  assert.equal(R.riders(s).length, 0, "nobody gets on far away");
  /* against a wall, for long, from every side: never into it */
  for (let k = 0; k < 24; k++) {
    const q = R.start(d);
    q.has.push("wagon", "wagon", "wagon");
    for (let i = 0; i < 1500; i++) {
      R.step(d, q, { a: (k / 24) * 6.283 + Math.floor(i / 400) * 2, power: 1 });
      q.choice = null;
      assert(R.isRoad(R.at(d, Math.floor(q.x / R.CELL), Math.floor(q.y / R.CELL))), `in the wall, ${k}`);
      assert(Number.isFinite(q.x + q.y + q.a + q.v), "nowhere");
    }
  }
}
{
  /* the cat waits while the dog is in the bus */
  const s = R.start(levels.find((d) => d.id === "catdog")),
    cat = s.people.find((p) => p.who === "cat"),
    dog = s.people.find((p) => p.who === "dog");
  dog.is = "on";
  assert(!R.friends(s, cat), "cat and dog in one bus");
  dog.is = "there";
  assert(R.friends(s, cat), "the dog is gone");
}

/* ---------- every day, four times ---------- */
const table = process.argv[2] === "table";
for (const [n, c] of chapters.entries())
  for (const [i, d] of c.levels.entries()) {
    const T = D.survey(d),
      run = (brain, hand) => {
        /* on after dark, to see how long it would have taken */
        const { s, ups } = D.drive({ ...T, day: { ...d, dark: 390 } }, brain, hand);
        assert.equal(s.over, "done", `${d.id}: somebody is stuck`);
        return { t: s.t, sad: s.people.filter((p) => p.sad).length, bumps: s.bumps, stars: R.stars(d, s), ups };
      },
      best = run(D.clever, D.good),
      think = run(D.clever, D.loose),
      some = run(D.sane, D.loose),
      near = run(D.hasty, D.loose),
      name = `${n + 1}-${i + 1} ${d.id}`,
      first = Math.min(think.t, some.t);
    if (table)
      console.log(
        name.padEnd(15),
        `dark ${d.dark}`,
        ...Object.entries({ best, think, some, near }).map(
          ([k, r]) => `${k} ${r.t.toFixed(0)}${r.sad ? ` sad ${r.sad}` : ""}${r.bumps ? ` bumps ${r.bumps}` : ""}`,
        ),
        think.ups.join(" "),
      );
    if (!table) assert(best.t < d.three && !best.sad, `${name}: three stars must be possible, ${best.t.toFixed(0)}`);
    assert(first * 1.25 < d.dark, `${name}: too hard with a loose hand, ${first.toFixed(0)} of ${d.dark}`);
    if (n > 1)
      assert(near.t > d.dark, `${name}: whoever takes the nearest gets home too, ${near.t.toFixed(0)} of ${d.dark}`);
  }
console.log(`The bus that grows: ${levels.length} days driven by four drivers`);
