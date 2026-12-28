// Simulated players walk through every map, and the rules one by one.
import { faults } from "./src/check.ts";
import { maps, stage } from "./src/maps.ts";
import { good, play, poor } from "./src/players.ts";
import * as R from "./src/rules.ts";
let bad = 0;
const ok = (c, ...t) => {
  if (!c) {
    bad++;
    console.log("FAIL", ...t);
  }
};
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const run = (w, s, x = 0, y = 0) => {
  const all = [];
  for (let i = 0; i < s / R.DT; i++) {
    R.step(w, x, y);
    all.push(...w.s.events.splice(0));
  }
  return all;
};

/* ---------- the maps are drawn right ---------- */
for (const c of [...maps, stage]) for (const f of faults(c)) ok(false, c.id, f);
ok(maps.length === 4 && new Set(maps.map((m) => m.id)).size === 4, "four maps");

/* ---------- the rules ---------- */
{
  const w = R.begin(maps[0], 1),
    { s } = w,
    tree = s.trees.find((t) => R.openAt(w, t.x, t.y));
  Object.assign(s.hero, { x: tree.x + 0.5, y: tree.y - 0.4 });
  ok(run(w, 6).some((e) => e.is === "fell") && s.hero.load.length >= 3, "no wood from a tree", s.hero.load);
  s.hero.load = Array(12).fill("log");
  run(w, 3);
  ok(s.hero.load.length === 12, "takes more than fits");
  const shop = R.shopOf(s);
  Object.assign(s.hero, { x: shop.mx, y: shop.my });
  const sold = run(w, 12);
  ok(sold.some((e) => e.is === "sold") && s.coins >= 9 && !s.hero.load.length, "nobody buys", s.coins, s.hero.load);
  ok(s.coins + s.plate === s.earned, "coins get lost");
  const q = R.signsNow(w)[0],
    [x, y] = w.spots[q.id];
  s.coins = q.price + 5;
  Object.assign(s.hero, { x: x + 0.5, y: y + 0.5, load: [] });
  run(w, 4);
  ok(s.done.includes(q.id) && s.coins === 5, "a sign doesn't take the money right", s.done, s.coins);
}
const bearDay = (load, fire) => {
  const w = R.begin(maps[0], 1),
    { s } = w;
  s.t = R.DAY + R.DUSK + 1;
  s.trees = [];
  Object.assign(s.hero, { x: 11.5, y: 6.4, load: Array(load).fill("log") });
  s.houses.find((q) => q.kind === "fire").has.log = fire;
  s.bears.push({ id: 1, x: 7.5, y: 6.4, vx: 0, vy: 0, mood: "prowl", t: 0, ate: 0, den: 1, path: [], goal: "" });
  return { w, all: run(w, 6) };
};
{
  const full = bearDay(8, 0),
    empty = bearDay(0, 0),
    safe = bearDay(8, 6);
  ok(full.all.some((e) => e.is === "knock") && !full.w.s.over, "a bear leaves a full back alone");
  ok(full.all.filter((e) => e.is === "knock").length === 1, "a bear comes back again and again");
  ok(full.w.s.things.length + full.w.s.hero.load.length >= 5, "a bear takes everything", full.w.s.things.length);
  ok(!empty.all.some((e) => e.is === "knock"), "a bear hurts somebody with empty hands");
  ok(!safe.all.some((e) => e.is === "knock") && safe.w.s.hero.load.length === 8, "a bear walks into the light");
  Object.assign(empty.w.s.hero, { x: 6.5, y: 6.5, load: [] });
  empty.w.s.bears = [{ id: 2, x: 6, y: 6.5, vx: 0, vy: 0, mood: "prowl", t: 0, ate: 0, den: 1, path: [], goal: "" }];
  ok(run(empty.w, 1).some((e) => e.is === "boo") && empty.w.s.coins > 0, "nobody can chase a bear away");
}
{
  /* a fence keeps them out */
  const c = maps[0],
    count = (done) => {
      const w = R.begin(c, 1);
      const k = R.keep(w);
      const v = R.begin(c, 1, { ...k, t: R.DAY + R.DUSK - 1, done });
      run(v, 6);
      return v.s.bears.length;
    };
  ok(
    count(["1", "5"]) === 2 && count(["1", "5", "7"]) === 1,
    "a fence is no use",
    count(["1", "5"]),
    count(["1", "5", "7"]),
  );
}

/* ---------- the forest never shuts anybody in ---------- */
{
  /** Walks to the counter by the free cells. False: there is no way, or he doesn't get there. */
  const home = (w) => {
    const h = w.s.hero,
      shop = R.shopOf(w.s);
    for (let i = 0; i < 60 / R.DT; i++) {
      if (R.near(shop, h.x, h.y)) return true;
      const c = R.way(w, h.x, h.y, (c) => R.near(shop, (c % w.w) + 0.5, Math.floor(c / w.w) + 0.5))[0];
      if (c === undefined) return false;
      const x = (c % w.w) + 0.5 - h.x,
        y = Math.floor(c / w.w) + 0.5 - h.y,
        /* first to the middle of the lane, then along it */
        side = Math.abs(x) > Math.abs(y) ? [0, y] : [x, 0],
        d = Math.hypot(...side) > 0.12 ? side : [x, y],
        l = Math.hypot(...d);
      R.step(w, d[0] / l, d[1] / l);
      w.s.events.length = 0;
    }
    return false;
  };
  for (const c of maps) {
    let tried = 0,
      shut = 0,
      after = 0;
    const base = R.begin(c, 1);
    for (const [n, t] of base.s.trees.entries()) {
      if (!R.openAt(base, t.x, t.y)) continue;
      for (const [x, y] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        /* from a free place next to this tree straight into the forest, until the back is full */
        const w = R.begin(c, n + 1),
          h = w.s.hero;
        Object.assign(h, { x: t.x - x + 0.5, y: t.y - y + 0.5 });
        if (R.solidAt(w, h.x, h.y) || !R.canLeave(w)) continue;
        for (let i = 0; i < 40 / R.DT && h.load.length < R.cap(w); i++) R.step(w, x, y);
        if (h.load.length < R.cap(w)) continue;
        tried++;
        run(w, 30);
        const v = R.begin(c, 1, JSON.parse(JSON.stringify(R.keep(w))));
        if (!home(w)) shut++;
        if (!home(v)) after++;
      }
    }
    ok(tried > 5, c.id, "nobody walks into the forest", tried);
    ok(!shut, c.id, "shuts in", shut, "of", tried, "with a full back");
    ok(!after, c.id, "shuts in", after, "of", tried, "after a break");
  }
}

/* ---------- a day that is kept goes on where it was ---------- */
for (const c of maps) {
  const w = play(c, good(), 5, 200),
    k = JSON.parse(JSON.stringify(R.keep(w))),
    v = R.begin(c, 1, k);
  ok(JSON.stringify(R.keep(v)) === JSON.stringify(k), c.id, "is not the same after a break");
  ok(v.s.helpers.length === w.s.helpers.length && v.s.houses.length === w.s.houses.length, c.id, "lost somebody");
  const odd = R.begin(c, 1, { ...k, done: [...k.done, "?", "L"], load: ["gold", "log"] });
  ok(!odd.s.over && odd.s.hero.load.length === 1, c.id, "takes anything from a save");
}

/* ---------- every map, by everybody ---------- */
/** The best orders of paying a search has found, and bad ones. */
const PLANS = {
  first: ["6142893L75", "357164982L"],
  deep: ["4K7XL5RAM8U3B19PVNWQG6I2JCE", "AXWVURQPNM"],
  stream: ["61B8M5A437KLJ9EG2CI", "2K341MB5EG86IJL7C9A"],
  road: ["2I1M4K5E736B8LG9CA", "8236IMCEA5GBLK7941"],
};
const words = [];
for (const c of maps) {
  const time = (h, seeds) => {
    const all = seeds.map((i) => {
      const w = play(c, h, i, 3600);
      ok(w.s.over, c.id, "can't be finished", h.plan ?? "", "seed", i, w.s.done.join(""));
      for (const q of c.signs) if (q.build) ok(w.s.done.includes(q.id), c.id, "ends without", q.name);
      return w.s.t;
    });
    return all.reduce((a, b) => a + b, 0) / all.length;
  };
  const [best, worst] = PLANS[c.id],
    a = time(good(best), [1, 2, 3]),
    b = time(good(), [4, 5]),
    d = time(good(worst), [1, 2]),
    e = time(poor, [6, 7]);
  ok(a < c.par[0] * 0.97, c.id, "three stars are out of reach", mmss(a), mmss(c.par[0]));
  ok(b < c.par[1] && b > c.par[0] * 0.85, c.id, "two stars are too far, or three come by themselves", mmss(b));
  ok(d > a * 1.15, c.id, "the plan doesn't matter", mmss(a), mmss(d));
  words.push(`${c.id} ${mmss(a)} to ${mmss(Math.max(d, e))}`);
}
{
  const a = play(maps[1], good(), 9, 150),
    b = play(maps[1], good(), 9, 150);
  ok(JSON.stringify(a.s) === JSON.stringify(b.s), "the same steps make another day");
}
if (bad) process.exit(1);
console.log(`the-winter-clearing ok: ${words.join(", ")}`);
