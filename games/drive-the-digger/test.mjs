// Simulated drivers go down every mine, each with another idea of what to buy first. All of them have to reach the door in time enough,
// nobody may get stuck, and the rules hold: what breaks what, the lamp, the crusher, water and gravel. And the mines of a year.
import { readFileSync } from "node:fs";
import { drive } from "./src/bot.ts";
import { DAYS } from "./src/days.ts";
import { dig } from "./src/ground.ts";
import { PLANS } from "./src/mines.ts";
import * as R from "./src/rules.ts";
import { findOf, planOf, todayOf } from "./src/today.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  if (bad < 30) console.log("BAD", ...what);
};
const ORDERS = {
  motor: ["motor", "bed", "motor", "blade", "motor", "bed", "blade", "bed", "blade"],
  blade: ["blade", "motor", "bed", "motor", "blade", "bed", "motor", "bed", "blade"],
  bed: ["bed", "motor", "bed", "motor", "blade", "motor", "bed", "blade", "blade"],
};
/* ---------- a small mine for the rules ---------- */
const small = (rows, more = {}) => {
  const h = R.YARD + rows.length + 3,
    cells = new Uint8Array(R.W * h);
  rows.forEach((k, y) => cells.fill(k, (R.YARD + y) * R.W, (R.YARD + y + 1) * R.W));
  cells.fill(R.STONE, (h - 3) * R.W);
  return {
    id: "t",
    name: "t",
    h,
    lamp: 30,
    cells,
    price: { blade: [1, 2, 3], bed: [1, 2, 3], motor: [1, 2, 3] },
    par: 99,
    ...more,
  };
};
const go = (m, s, dx, dy, n, out) => {
  for (let i = 0; i < n; i++) R.step(m, s, dx, dy, out);
};
const at = (m, y, more = {}) => Object.assign(R.begin(m), { y, mode: "down", ...more });
const lines = (n, k) => Array(n).fill(k);
{
  /* what breaks what */
  for (const [kind, need] of [
    [R.SOIL, 0],
    [R.CLAY, 1],
    [R.ROCK, 2],
    [R.STONE, 9],
  ])
    for (const motor of [0, 1, 2, 3]) {
      const m = small([...lines(8, R.AIR), ...lines(12, kind)]),
        s = at(m, 16, { have: { blade: 0, bed: 3, motor } });
      go(m, s, 0, 1, 400);
      ok(s.y > 22 === motor >= need, "kind", kind, "motor", motor, "gets to", s.y);
    }
  /* a wider blade has more to break with the same motor. The shop says so before anybody pays */
  const deep = [0, 1, 2, 3].map((blade) => {
    const m = small([...lines(8, R.AIR), ...lines(60, R.SOIL)]),
      s = at(m, 16, { have: { blade, bed: 3, motor: 0 } });
    go(m, s, 0, 1, 300);
    return s.y;
  });
  ok(
    deep.every((y, i) => !i || y < deep[i - 1]),
    "a wider blade is slower",
    deep.join(),
  );
  const shop = readFileSync(new URL("src/page.html", import.meta.url), "utf8").split('id="shop"')[1];
  ok(/>Blade<\/span><em>wider, slower</.test(shop), "the shop doesn't say what the blade does");
  /* the load: not more than the bed, the best stays, the crusher pays for it */
  const m = small([...lines(6, R.GOLD), ...lines(30, R.SOIL)]),
    s = R.begin(m);
  go(m, s, 0, 1, 1500);
  ok(R.loaded(s) === R.BED[0], "bed", R.loaded(s));
  ok(s.load[R.GOLD] > 0 && s.load[R.SOIL] < R.loaded(s), "the best stays");
  const gold = s.load[R.GOLD],
    before = R.worth(s);
  const paid = [],
    had = s.money;
  go(m, s, 0, -1, 500, paid);
  ok(
    s.mode === "home" &&
      R.loaded(s) === 0 &&
      s.money - had === paid.reduce((a, e) => a + (e.kind === "sell" ? R.KIND[e.what].worth : 0), 0) &&
      s.money - had >= before &&
      before >= gold * R.KIND[R.GOLD].worth,
    "paid",
    s.money,
    before,
  );
  ok(s.lamp === m.lamp, "a new lamp");
  /* time stands still in the yard */
  const t = s.time;
  go(m, s, 0, 0, 600);
  ok(s.time === t && s.lamp === m.lamp, "time in the yard");
  /* buying only in the yard, and only with the money for it */
  s.money = 3;
  ok(
    R.buy(m, s, "motor") && R.buy(m, s, "motor") && !R.buy(m, s, "motor") && s.money === 0 && s.have.motor === 2,
    "buy",
  );
  s.money = 99;
  s.mode = "down";
  ok(!R.buy(m, s, "motor"), "no shop in the mine");
  /* the lamp */
  const d = at(m, 20, { lamp: 0.5 });
  d.load[R.SOIL] = 30;
  d.money = 7;
  d.find = 1;
  const l = [];
  go(m, d, 0, 0, 40, l);
  ok(d.mode === "dark" && R.loaded(d) === 0 && d.money === 7 && d.find === 0 && d.cells.includes(R.FIND), "dark");
  go(m, d, 0, 1, 150, l);
  ok(l.some((e) => e.kind === "home") && d.lamp > 29, "wound up");
  /* water: only with a load */
  const w = small([...lines(8, R.AIR), ...lines(8, R.WATER), ...lines(10, R.AIR)]);
  for (const n of [0, 300]) {
    const q = at(w, 16, { have: { blade: 0, bed: 3, motor: 0 } });
    q.load[R.SOIL] = n;
    go(w, q, 0, 1, 500);
    ok(q.y > 28 === n > 0, "water with", n, q.y);
    ok(n - q.load[R.SOIL] === q.cells.filter((c) => c === R.FILL).length, "every cell of the way was on the bed");
  }
  const q = at(w, 16);
  q.load[R.GOLD] = 50;
  go(w, q, 0, 1, 300);
  ok(q.load[R.GOLD] === 50, "gold isn't thrown into the water");
  /* gravel falls, none gets lost, and it never falls on the digger */
  const v = small([...lines(4, R.GRAVEL), ...lines(20, R.AIR)]),
    z = at(v, 30);
  const n = v.cells.filter((c) => c === R.GRAVEL).length;
  go(v, z, 0, 0, 3000);
  ok(z.cells.filter((c) => c === R.GRAVEL).length === n, "gravel is lost");
  ok(!z.cells.subarray(R.YARD * R.W, (R.YARD + 6) * R.W).includes(R.GRAVEL), "gravel hangs in the air");
}
/* ---------- the twelve mines ---------- */
ok(PLANS.length === 12 && new Set(PLANS.map((p) => p.id)).size === 12, "twelve mines");
const times = [];
for (const p of PLANS) {
  const m = dig(p);
  ok(m.cells.filter((c) => c === R.FIND).length === 1, p.id, "one find");
  ok(
    dig(p).cells.every((c, i) => c === m.cells[i]),
    p.id,
    "the same every time",
  );
  const l = Object.entries(ORDERS).map(([name, order]) => {
    const r = drive(dig(p), { order, care: 1.3 }, 600);
    ok(r.done, p.id, "not with", name, "first");
    return r.time;
  });
  const best = Math.min(...l);
  times.push(Math.round(best));
  ok(p.par > best * 1.4 && p.par < best * 2.6 + 15, p.id, "the time for the star", p.par, best);
  /* the find comes home, and then the door */
  const home = Object.values(ORDERS).some((order) => {
    const r = drive(dig(p), { order, care: 1.3, find: true }, 700);
    return r.done && r.find;
  });
  ok(home, p.id, "the find can't be brought home");
  /* it doesn't work without buying anything */
  if (p.id !== "a1") ok(!drive(dig(p), { order: [], care: 1.3 }, 120).done, p.id, "works without buying");
}
/* ---------- the mines of the day ---------- */
ok(DAYS.length >= 200 && new Set(DAYS.map((d) => d[0])).size === DAYS.length, "days", DAYS.length);
for (let d = 20815; d < 20815 + 366; d++) {
  const p = todayOf(d),
    m = dig(p);
  ok(p.name && p.par >= 60 && p.par <= 480 && m.cells.includes(R.DOOR) && m.cells.includes(R.FIND), "day", d);
  ok(findOf(d) >= 0 && findOf(d) < 12, "find of the day");
}
for (let i = 3; i < DAYS.length; i += 70) {
  const r = drive(dig(planOf(DAYS[i][0])), { order: ORDERS.blade, care: 1.3 }, 400);
  ok(r.done, "mine of the day", DAYS[i][0]);
}
console.log(
  `12 mines, every one with three ways to spend the money and its find brought home; a good driver needs ${times.join(" ")} s; ${DAYS.length} mines of the day`,
);
if (bad) {
  console.log(bad, "problems");
  process.exit(1);
}
