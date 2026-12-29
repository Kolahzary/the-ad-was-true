// Simulated drivers steer through every day, without a page: with thought it can be done, by taking whoever is nearest it can't.
import assert from "node:assert/strict";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { chapters, levels } from "./src/days.ts";
import * as D from "./src/drivers.ts";
import * as R from "./src/rules.ts";

/* ---------- the towns and days are well made ---------- */
assert.equal(new Set(levels.map((d) => d.id)).size, levels.length, "every day has its own id");
for (const d of levels) {
  const w = d.town[0].length;
  assert(
    d.town.every((r) => r.length === w && /^[.#T~m=xsnwA-H]+$/.test(r)),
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
  /* nobody waits, gets off or is given a longer bus where the way itself may change */
  const tricky = d.town.flatMap((r, y) => [...r].flatMap((c, x) => ("sn".includes(c) ? [[x, y]] : [])));
  for (const [x, y] of d.ferry?.ends ?? [])
    for (let i = 0; i < d.ferry.w * d.ferry.h; i++) tricky.push([x + (i % d.ferry.w), y + Math.floor(i / d.ferry.w)]);
  for (const p of [...R.start(d).people, ...R.stops(d)])
    for (const [x, y] of tricky)
      assert(
        Math.hypot(p.x - (x + 0.5) * R.CELL, p.y - (y + 0.5) * R.CELL) > R.REACH + 30,
        `${d.id}: a place too near to a gate, the tide or the ferry`,
      );
  for (const f of d.fares)
    for (const id of [...(f.via ?? []), ...(f.then ? [f.then.to] : [])])
      assert(ids.includes(id) && id !== f.to, `${d.id}: ${id} makes no sense for ${f.cell}`);
  /* what can be earned is enough for every growth but maybe the last */
  const all = d.fares.reduce((a, f) => a + R.PAYS[f.who ?? "one"] * (f.then ? 2 : 1), 0);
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

/** An empty day in one of the towns, with only what is needed. */
const plain = (id, more) => {
  const d = levels.find((d) => d.id === id);
  return { ...d, dark: 999, fares: [], grow: [], shut: undefined, ferry: undefined, ...more };
};
const press = (d, s, a, sec, power = 1) => {
  const log = [];
  for (let i = 0; i < sec * 60; i++) R.step(d, s, { a, power }, log);
  return log;
};
const UP = -Math.PI / 2;
{
  /* somebody buys bread, comes out again and wants to go on */
  const d = plain("bread", { start: [6, 6.6, 0], fares: [{ cell: [7, 5], to: "A", then: { to: "G", stay: 5 } }] }),
    s = R.start(d),
    p = s.people[0];
  p.is = "on";
  press(d, s, 0, 0.5, 0);
  assert(p.is === "later" && p.to === "G" && s.coins === 1, "nobody goes shopping");
  press(d, s, 0, 6, 0);
  assert(p.is === "on" && !s.over, "nobody comes out of the bakery again");
  press(d, s, 0, 1.2);
  press(d, s, 0, 2, 0);
  assert(p.is === "there" && s.coins === 2 && s.over === "done", "the second ride doesn't end");
}
{
  /* a tourist only gets off after having seen everything, and driving past is enough */
  const d = plain("sights", { start: [3, 6.6, 0], fares: [{ cell: [9, 2], to: "A", via: ["G"] }] }),
    s = R.start(d),
    p = s.people[0];
  p.is = "on";
  press(d, s, 0, 1, 0);
  assert(p.is === "on", "a tourist gets off too early");
  const log = press(d, s, 0, 2.7);
  assert(log.some((h) => h.what === "saw") && !p.via.length && p.is === "on", "nothing seen from the window");
  for (let i = 0; i < 600 && s.x > 5.5 * R.CELL; i++) R.step(d, s, { a: Math.atan2(395 - s.y, 300 - s.x), power: 1 });
  press(d, s, Math.PI, 1, 0);
  assert.equal(p.is, "there", "a tourist who has seen it all stays on");
}
{
  /* the bride waits for the last guest, but not for those of the other wedding */
  const s = R.start(levels.find((d) => d.id === "wedding")),
    bride = s.people.find((p) => p.who === "bride");
  assert(!R.friends(s, bride), "the bride is early");
  for (const p of s.people) if (p !== bride && p.to === bride.to) p.is = "there";
  assert(R.friends(s, bride), "the bride waits for ever");
}
{
  /* an upper deck stays in front of the gate, without one it goes through */
  for (const has of [["roof"], ["wagon"]]) {
    const d = plain("gate", { start: [13, 7.4, UP], has, fares: [{ cell: [1, 1], to: "B" }] }),
      s = R.start(d);
    assert.equal(R.at(d, 13, 8), "n");
    const log = press(d, s, -UP, 3);
    assert.equal(s.y > 9 * R.CELL, has[0] === "wagon", `${has} at the gate`);
    assert.equal(
      log.some((h) => h.what === "tall"),
      has[0] === "roof",
      "nobody says why",
    );
  }
}
{
  /* the ferry comes, takes a short bus over and refuses a long one, and doesn't leave with half a bus */
  const ferry = levels.find((d) => d.id === "ferry").ferry,
    day = (has, at) =>
      plain("ferry", { start: [15, 7.2, -UP], has, ferry: { ...ferry, at }, fares: [{ cell: [1, 1], to: "B" }] });
  for (const at of [0, 1]) {
    const d = day(["wagon"], at),
      s = R.start(d);
    if (at) press(d, s, 0, ferry.sail + 0.5, 0);
    assert.equal(s.boat.k, 0, "the ferry doesn't come");
    press(d, s, -UP, 3);
    press(d, s, -UP, ferry.sail + 1, 0);
    assert(s.boat.k === 1 && s.y > 13 * R.CELL, "the ferry doesn't sail");
    press(d, s, -UP, 3);
    assert(s.y > 17 * R.CELL && R.isRoad(R.at(d, Math.floor(s.x / 60), Math.floor(s.y / 60))), "nobody gets off");
  }
  const d = day(["wagon", "wagon"], 0),
    s = R.start(d),
    log = press(d, s, -UP, 4);
  assert(s.boat.k === 0 && s.y < 8 * R.CELL && log.some((h) => h.what === "long"), "a long bus on the ferry");
  const half = R.start(day(["wagon"], 0));
  press(d, half, -UP, 0.35);
  press(d, half, -UP, 5, 0);
  assert(half.boat.k === 0, "it leaves with half a bus");
}
{
  /* the sea waits for a bus that is still on the sand */
  const day = levels.find((d) => d.id === "tide"),
    [tide] = day.shut,
    d = plain("tide", { start: [10, 10, UP], shut: [tide], fares: [{ cell: [1, 15], to: "B" }] }),
    s = R.start(d);
  press(d, s, UP, tide.from + 5, 0);
  assert.equal(s.holes[0].is, "soon", "the sea takes the bus");
  press(d, s, UP, 3);
  assert(s.holes[0].is === "shut" && s.y < 8 * R.CELL, "the sea doesn't come");
}
{
  /* giving back: only what leaves everybody a seat, and the bus is shorter afterwards */
  const d = levels.find((d) => d.id === "borrowed"),
    s = R.start(d);
  assert.equal(s.back.length, 1 + R.count(s, "wagon"));
  assert.deepEqual(R.choices(d, s, 14), ["engine"], "somebody loses a seat");
  s.choice = R.choices(d, s, 0);
  s.giving = true;
  R.choose(s, "wagon");
  assert(s.back.length === 3 && R.seats(s) === 11 && !s.giving && s.grown === 1, "nothing goes back");
}

/* ---------- every day, four times ---------- */
const table = process.argv[2] === "table",
  drive = (part, of) => {
    const lines = [];
    for (const [n, c] of chapters.entries())
      for (const [i, d] of c.levels.entries()) {
        if (levels.indexOf(d) % of !== part) continue;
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
          lines.push([
            levels.indexOf(d),
            [
              name.padEnd(15),
              `dark ${d.dark}`,
              ...Object.entries({ best, think, some, near }).map(
                ([k, r]) =>
                  `${k} ${r.t.toFixed(0)}${r.sad ? ` sad ${r.sad}` : ""}${r.bumps ? ` bumps ${r.bumps}` : ""}`,
              ),
              think.ups.join(" "),
            ].join(" "),
          ]);
        if (!table)
          assert(best.t < d.three && !best.sad, `${name}: three stars must be possible, ${best.t.toFixed(0)}`);
        assert(first * 1.25 < d.dark, `${name}: too hard with a loose hand, ${first.toFixed(0)} of ${d.dark}`);
        if (n > 1)
          assert(
            near.t > d.dark,
            `${name}: whoever takes the nearest gets home too, ${near.t.toFixed(0)} of ${d.dark}`,
          );
        if (n > 4)
          for (const [what, brain] of Object.entries({
            fill: D.fill,
            single: D.single,
            any: D.any(5),
            any2: D.any(77),
          })) {
            const { s } = D.drive(T, brain, D.loose);
            assert(s.over === "dark", `${name}: ${what} gets home too, ${s.t.toFixed(0)} of ${d.dark}`);
          }
      }
    return lines;
  };
/* the days have nothing to do with each other, so four of them are driven at a time */
if (isMainThread) {
  const of = Math.min(4, availableParallelism()),
    parts = await Promise.all(
      Array.from(
        { length: of },
        (_, part) =>
          new Promise((done, fail) => {
            const w = new Worker(new URL(import.meta.url), { workerData: { part, of }, argv: process.argv.slice(2) });
            let lines = null;
            w.on("message", (m) => (lines = m));
            w.on("error", fail);
            w.on("exit", () => (lines ? done(lines) : fail(Error(`part ${part} said nothing`))));
          }),
      ),
    );
  for (const [, line] of parts.flat().sort((a, b) => a[0] - b[0])) console.log(line);
  console.log(`The bus that grows: ${levels.length} days driven by four drivers`);
} else parentPort.postMessage(drive(workerData.part, workerData.of));
