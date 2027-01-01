// Simulated drivers go down every mine, each with another idea of what to buy first. All of them have to reach the door in time enough,
// nobody may get stuck, and the rules hold: what breaks what, the lamp, the crusher, water and gravel. And the mines of a year.
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { drive as steer } from "./src/bot.ts";
import { follow, MINE } from "./plans.mjs";
import { DAYS } from "./src/days.ts";
import { DEEPER } from "./src/deeper.ts";
import { dig } from "./src/ground.ts";
import { PLANS } from "./src/mines.ts";
import * as R from "./src/rules.ts";
import { stuck } from "./src/stuck.ts";
import { findOf, planOf, todayOf } from "./src/today.ts";
import { CHAPTERS, TOLD } from "./src/words.ts";

// node test.mjs   shares the mines out over at most 4 processes, or as many as SHARES says
const [share, shares] = process.argv.slice(2).map(Number);
if (!shares) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    all = await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise((done) => fork(import.meta.filename, [String(i), String(n)]).on("exit", (c) => done(c ?? 1))),
      ),
    );
  if (all.some((c) => c)) process.exit(1);
  console.log(
    `12 mines, every one with three ways to spend the money and its find brought home; 12 more, each won by a plan and by somebody without one; ${DAYS.length} mines of the day`,
  );
  process.exit(0);
}
const mine = (i) => i % shares === share;
let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  if (bad < 30) console.log("BAD", ...what);
};
/** Drives, and asks after every way home and every thing bought whether the door can still be reached. Whoever reaches it was never told "no". */
const drive = (m, w, most) => {
  const s = R.begin(m);
  let no = "";
  const ask = () => {
      if (stuck(m, s)) no ||= `${Math.round(s.time)} s, ${s.money} coins`;
      else ok(!no, m.id, "no way to the door, and then there is one", no);
    },
    r = steer(
      m,
      {
        ...w,
        on: {
          s,
          go: (x, y) => {
            const l = [];
            R.step(m, s, x, y, l);
            if (l.some((e) => e.kind === "home")) ask();
          },
          buy: (p) => {
            const yes = R.buy(m, s, p);
            if (yes) ask();
            return yes;
          },
        },
      },
      most,
    );
  ok(!r.done || !no, m.id, "no way to the door was said too early", no);
  return { ...r, no };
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
  ok(
    l.some((e) => e.kind === "dark" && e.find),
    "nobody says that the find stays there",
  );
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
{
  /* a lantern: a full lamp, once, and it isn't a load. The page hears how full the lamp was before */
  const m = small([...lines(8, R.AIR), ...lines(12, R.SOIL)]);
  m.cells[(R.YARD + 12) * R.W + 18] = R.LIGHT;
  const s = at(m, 16, { lamp: 9 }),
    l = [];
  go(m, s, 0, 1, 200, l);
  const lit = l.filter((e) => e.kind === "light");
  ok(lit.length === 1 && lit[0].had < 0.3 && lit[0].had > 0.1, "lantern", lit);
  ok(s.lamp > 25 && !s.cells.includes(R.LIGHT) && !s.load[R.LIGHT], "the lantern fills the lamp", s.lamp);
}
{
  /* along a wall of grey stone, pushed against it at a slant: only the mines from the thirteenth on let the digger slide */
  const run = (smooth) => {
    const m = small(lines(60, R.AIR), { smooth });
    for (let y = R.YARD; y < m.h; y++) m.cells.fill(R.STONE, y * R.W, y * R.W + 10);
    const s = at(m, 16, { x: 13 }),
      l = [];
    go(m, s, -1, 1, 200, l);
    ok(
      l.some((e) => e.kind === "hard" && e.what === R.STONE),
      "grey stone says nothing",
    );
    return s.y;
  };
  ok(run(true) > 30, "caught on the stone", run(true));
  /* the edge of the mine has nothing to say */
  const m = small(lines(20, R.AIR)),
    l = [];
  go(m, at(m, 20), -1, 0, 300, l);
  ok(!l.some((e) => e.kind === "hard"), "the edge talks");
}
/* ---------- the first twelve mines ---------- */
ok(PLANS.length === 24 && new Set(PLANS.map((p) => p.id)).size === 24, "twenty-four mines");
ok(CHAPTERS.flatMap((c) => c.ids).join() === PLANS.map((p) => p.id).join(), "chapters");
ok(PLANS.every((p) => TOLD[p.id]) && new Set(PLANS.map((p) => TOLD[p.id].find)).size === 24, "a find of its own");
ok(PLANS.slice(0, 12).every((p) => !p.smooth && !p.lights) && DEEPER.every((p) => p.smooth), "the old ones stay");
const times = [];
for (const [i, p] of PLANS.slice(0, 12).entries()) {
  if (!mine(i)) continue;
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
/* ---------- the twelve behind the big door ---------- */
const planned = [];
for (const [i, p] of DEEPER.entries()) {
  if (!mine(i)) continue;
  const m = dig(p);
  ok(m.cells.filter((c) => c === R.FIND).length === 1, p.id, "one find");
  ok(m.cells.filter((c) => c === R.LIGHT).length === (p.lights?.length ?? 0), p.id, "lanterns");
  /* a plan that a person has made, steered well and badly */
  for (const off of [0, 0.25]) {
    const r = follow(m, MINE[p.id], off);
    ok(r.done && r.s.time < p.par, p.id, "the plan, off by", off, r.s.time, "star", p.par, r.missing.join());
    if (!off) planned.push(Math.round(r.s.time));
  }
  /* and somebody who has no plan, only an order for the shop */
  const l = [
    ["motor", "bed", "motor", "motor", "bed"],
    ["bed", "motor", "motor", "bed", "motor"],
  ].map((order) => drive(m, { order, care: 1.3, wise: true }, 260));
  const best = Math.min(...l.map((r) => (r.done ? r.time : 999)), planned.at(-1));
  ok(
    l.some((r) => r.done),
    p.id,
    "nobody gets through without a plan",
  );
  ok(p.par > best * 1.3 && p.par < best * 2.8 + 15, p.id, "the time for the star", p.par, best);
  ok(!drive(m, { order: [], care: 1.3, wise: true }, 120).done, p.id, "works without buying");
}
if (mine(0)) {
  /* the second mine, and everything spent on blades or beds: the motor can't be paid any more, and the game knows it */
  const p = PLANS[1];
  for (const part of ["blade", "bed"]) {
    const r = drive(dig(p), { order: [part, part, "motor"], care: 1.3 }, 200);
    ok(!r.done && r.no && r.have.motor === 0, p.id, part, part, "and nobody says that the door is out of reach", r.no);
    const one = drive(dig(p), { order: [part, "motor"], care: 1.3 }, 200);
    ok(one.done, p.id, "one", part, "and then the motor is still fine");
  }
}
{
  /* behind bars: the same time under the ground brings much more with a blade */
  const m = dig(DEEPER.find((p) => p.id === "f1")),
    first = "18,24 24,24 12,24 home ",
    then = "12,38 hold-0.3,1,6 hold-0.3,-1,6 home",
    [without, blade] = [first + then, first + "+blade " + then].map((w) => follow(m, w).s);
  ok(blade.money + 180 > without.money * 1.4, "the blade doesn't pay", blade.money + 180, without.money);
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
  if (!mine((i - 3) / 70)) continue;
  const r = drive(dig(planOf(DAYS[i][0])), { order: ORDERS.blade, care: 1.3 }, 400);
  ok(r.done, "mine of the day", DAYS[i][0]);
}
console.log(`share ${share}: a good driver needs ${times.join(" ")} s, a plan ${planned.join(" ")} s`);
if (bad) {
  console.log(bad, "problems");
  process.exit(1);
}
