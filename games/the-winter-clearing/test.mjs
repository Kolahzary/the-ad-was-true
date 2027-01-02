// Simulated players walk through every map, and the rules one by one.
import { faults } from "./src/check.ts";
import { maps, stage } from "./src/maps.ts";
import { last } from "./src/last.ts";
import { more } from "./src/more.ts";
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

/* ---------- the list in the pause: what the big lantern still waits for ---------- */
for (const c of maps) {
  const w = R.begin(c, 1),
    last = c.signs.find((q) => q.last),
    ids = () => R.missing(w).map((q) => q.id),
    all = ids();
  ok([...all].sort().join("") === [...last.after].sort().join(""), c.id, "at first something is not on the list", all);
  for (const id of all) {
    ok(ids().includes(id), c.id, id, "is not on the list any more, but nobody has it");
    /* of a pair, every second time the other one */
    const other = c.signs.find((q) => q.id === id).or;
    w.s.done.push(other ?? id);
    ok(!ids().includes(id), c.id, id, "is there and still on the list");
  }
  /* and then the lantern can be paid for, as soon as somebody can get to it */
  for (const q of c.signs) if (q.land && !w.s.done.includes(q.id)) w.s.done.push(q.id);
  const v = R.begin(c, 1, JSON.parse(JSON.stringify(R.keep(w))));
  ok(
    !R.missing(v).length && R.signsNow(v).some((q) => q.last),
    c.id,
    "nothing is missing, but the lantern doesn't come",
  );
}

/* ---------- the maps are drawn right ---------- */
for (const c of [...maps, stage]) for (const f of faults(c)) ok(false, c.id, f);
const old = maps.slice(0, 4);
ok(maps.length === 13 && new Set(maps.map((m) => m.id)).size === 13, "thirteen maps");
ok(old.map((m) => m.id).join() === "first,stream,road,deep", "the first four maps are not where they were");
ok(
  old.every((m) => !m.tip && !m.signs.some((q) => q.or || q.goods || q.road)),
  "an old map has a new rule",
);
ok(
  more.every((m) => m.tip) && maps.slice(4, 10).every((m, i) => m === more[i]),
  "the later maps are not where they were",
);
ok(
  more.map((m) => m.id).join() === "three,river,hands,snowed,ice,trades",
  "the six later maps are not where they were",
);
ok(last.every((m) => m.tip) && maps.slice(10).every((m, i) => m === last[i]), "the new maps come last");
ok(
  maps
    .slice(0, 10)
    .every(
      (m) => !m.sledge && !m.hungry && !m.rows.some((r) => / .*l/.test(r)) && !m.signs.some((q) => q.build === "float"),
    ),
  "one of the ten maps has a rule of the last three",
);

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
/* the river carries logs to the mill, also over a break */
{
  const c = last.find((m) => m.id === "float"),
    w = R.begin(c, 1),
    { s } = w,
    mill = s.houses.find((q) => q.kind === "mill");
  s.done.push("2", "6", "8");
  const slide = R.houseAt("8", "float", ...w.spots["8"]);
  s.houses.push(slide);
  slide.has.log = 6;
  run(w, 3);
  ok(s.river.length + slide.has.log === 6 && s.river.length > 2, "logs don't swim", s.river.length, slide.has.log);
  const again = R.begin(c, 1, JSON.parse(JSON.stringify(R.keep(w)))),
    logs = (w) => w.s.houses.reduce((n, q) => n + q.has.log, 0) + w.s.river.length;
  ok(logs(again) === 6, "logs in the river are lost over a break", logs(again));
  run(w, 40);
  ok(!s.river.length && mill.out + mill.has.plank === 6, "the mill makes no planks", s.river.length, mill.out);
  slide.has.log = 12;
  mill.out = 16;
  for (let i = 0; i < 6; i++) {
    run(w, 20);
    slide.has.log = 12;
  }
  ok(mill.has.log + s.river.length <= R.PIER, "the river runs over", mill.has.log, s.river.length);
}
/* nobody works hungry */
{
  const c = last.find((m) => m.id === "hungry"),
    w = R.begin(c, 1),
    { s } = w;
  s.coins = 40;
  const [x, y] = w.spots["1"];
  Object.assign(s.hero, { x: x + 0.5, y: y + 0.5, load: [] });
  run(w, 4);
  const hut = s.houses.find((q) => q.id === "1"),
    made = () => hut.out + hut.has.log;
  Object.assign(s.hero, { x: 3, y: 5 });
  run(w, 150);
  const n = made();
  ok(hut.eats && n > 3 && !hut.has.fish, "two fish are no welcome", n, hut.has.fish);
  hut.out = 0;
  run(w, 60);
  ok(!hut.out, "somebody works hungry", hut.out);
  hut.has.fish = 1;
  run(w, 40);
  ok(hut.out > 0, "fish doesn't help", hut.out);
  const again = R.begin(c, 1, JSON.parse(JSON.stringify(R.keep(w))));
  ok(again.s.houses.find((q) => q.id === "1").eats, "after a break nobody is hungry any more");
  /* a break whenever a log comes: no meal more and no meal less than without */
  const meals = (breaks) => {
    let v = R.begin(c, 1, JSON.parse(JSON.stringify(R.keep(w)))),
      logs = 0;
    const at = () => v.s.houses.find((q) => q.id === "1");
    at().has.fish = 3;
    at().out = 0;
    for (let i = 0; i < 30 * 400; i++) {
      R.step(v, 0, 0);
      if (!at().out) continue;
      if (breaks) v = R.begin(c, 1, JSON.parse(JSON.stringify(R.keep(v))));
      logs += at().out;
      at().out = 0;
    }
    return logs + " logs, " + at().has.fish + " fish left";
  };
  s.helpers[0].fed = 0;
  ok(meals(false) === meals(true), "a break makes a meal longer or shorter", meals(false), meals(true));
}
/* the sledge comes at dusk and buys everything, and nobody else comes */
{
  const c = last.find((m) => m.id === "sledge"),
    w = R.begin(c, 1),
    { s } = w,
    shop = R.shopOf(s);
  Object.assign(s.hero, { x: 3, y: 10, load: [] });
  shop.has.log = 30;
  shop.has.plank = 10;
  run(w, R.DAY - 5);
  ok(!s.earned && shop.has.log === 30 && s.guests.every((q) => !q), "somebody buys by day", s.earned);
  run(w, R.DUSK);
  ok(
    s.earned === 30 * R.PRICE.log + 10 * R.PRICE.plank && s.plate === s.earned,
    "the sledge doesn't buy all",
    s.earned,
  );
  ok(R.takes(shop, "log") && R.sledgeAt(w) === 1, "the sledge left early");
  run(w, 20);
  ok(!R.sledgeAt(w), "the sledge never leaves");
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

/* ---------- signs in pairs, signs that want goods, and snow on the road ---------- */
{
  const c = more.find((m) => m.id === "three"),
    w = R.begin(c, 1),
    { s } = w,
    on = (id) => {
      const [x, y] = w.spots[id];
      Object.assign(s.hero, { x: x + 0.5, y: y + 0.5, load: [] });
    },
    there = (id) => R.signsNow(w).some((q) => q.id === id);
  ok(there("6") && there("8"), "a pair doesn't stand there");
  s.coins = 20;
  on("6");
  run(w, 3);
  ok(s.paid["6"] === 20 && !s.coins, "a pair takes no money", s.paid);
  s.coins = 120;
  on("8");
  run(w, 6);
  ok(s.done.join("") === "8" && !there("6"), "both of a pair can be had", s.done);
  ok(s.coins === 50, "the money for the other sign is gone", s.coins);
  const k = JSON.parse(JSON.stringify(R.keep(w)));
  ok(!R.signsNow(R.begin(c, 1, k)).some((q) => q.id === "6"), "the other sign is back after a break");
  ok(R.begin(c, 1, { ...k, done: ["8", "6"] }).s.done.join("") === "8", "a save can have both of a pair");
}
{
  const w = R.begin(
      more.find((m) => m.id === "snowed"),
      1,
    ),
    { s } = w,
    shop = R.shopOf(s);
  Object.assign(s.hero, { x: shop.mx, y: shop.my, load: Array(8).fill("log") });
  run(w, 30);
  ok(R.snowedIn(w) && !s.guests.some(Boolean) && !s.earned, "somebody comes through the snow");
  const [x, y] = w.spots["2"];
  Object.assign(s.hero, { x: x + 0.5, y: y + 0.5, load: Array(8).fill("log") });
  run(w, 3);
  Object.assign(s.hero, { load: Array(8).fill("log") });
  run(w, 3);
  ok(s.done.join("") === "2" && s.paid["2"] === 12, "a sign doesn't take logs right", s.done, s.paid);
  const [X, Y] = w.spots["1"];
  Object.assign(s.hero, { x: X + 0.5, y: Y + 0.5, load: Array(16).fill("plank") });
  run(w, 4);
  Object.assign(s.hero, { x: shop.mx, y: shop.my, load: [] });
  run(w, 30);
  ok(!R.snowedIn(w) && s.earned > 0, "nobody comes on the free road", s.done, s.earned);
}

/* ---------- closed forest says that it is closed ---------- */
for (const c of maps) {
  const w = R.begin(c, 1),
    { hero, trees } = w.s,
    wood = (x, y) => {
      const l = w.land[y]?.[x] ?? "#";
      return !"=~".includes(l) && !R.openAt(w, x, y) && !R.wet(w, x, y);
    },
    /** Every free place where only closed forest is next to him, pressed against it. */
    look = () => {
      const lands = new Set();
      let silent = 0,
        wrong = 0;
      for (let y = 0; y < w.h; y++)
        for (let x = 0; x < w.w; x++) {
          if (w.solid[y * w.w + x]) continue;
          for (const [i, j] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            Object.assign(hero, { x: x + 0.5 + i * 0.22, y: y + 0.5 + j * 0.22 });
            const tree = trees.some(
                (t) => R.openAt(w, t.x, t.y) && Math.hypot(t.x + 0.5 - hero.x, t.y + 0.5 - hero.y) < 1.32,
              ),
              l = R.shutAt(w);
            if (tree && l) wrong++;
            if (!tree && wood(x + i, y + j)) {
              if (!l) silent++;
              else lands.add(l);
            }
          }
        }
      return { lands, silent, wrong };
    },
    first = look();
  ok(!first.silent, c.id, "closed forest says nothing at", first.silent, "places");
  ok(!first.wrong, c.id, "says a tree can't be chopped that can", first.wrong);
  ok(first.lands.has("#"), c.id, "has no forest that stays");
  for (const l of first.lands) {
    const { word, sign } = R.whyShut(w, l),
      q = c.signs.find((q) => q.land === l);
    ok(word.length > 20 && word.length < 90, c.id, "has no words for", l, word);
    ok(!sign === !R.signsNow(w).includes(q), c.id, "points to a sign that isn't there", l);
    ok(!sign || word.includes(sign.name), c.id, "doesn't name the sign", l);
  }
  /* once it is paid for, it is no closed forest any more */
  const all = R.finished(c);
  w.s.done.push(...all.s.done);
  const after = look();
  ok(
    [...after.lands].every((l) => l === "#" || R.whyShut(w, l).sign === null),
    c.id,
    "still asks for a paid sign",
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
    const base = R.begin(c, 1),
      few = base.s.trees.filter((t) => R.openAt(base, t.x, t.y)).length < 4;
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
    ok(tried > (c.tip ? 0 : 5) || few, c.id, "nobody walks into the forest", tried);
    ok(!shut, c.id, "shuts in", shut, "of", tried, "with a full back");
    ok(!after, c.id, "shuts in", after, "of", tried, "after a break");
  }
}

/* ---------- a day that is kept goes on where it was ---------- */
for (const c of maps) {
  const w = play(c, good(), 5, 200),
    k = JSON.parse(JSON.stringify(R.keep(w))),
    v = R.begin(c, 1, k),
    /* the goods people know, in any order */
    same = (k) => JSON.stringify({ ...k, seen: [...k.seen].sort() });
  ok(same(R.keep(v)) === same(k), c.id, "is not the same after a break");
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
for (const c of old) {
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
/** On the later maps the order matters. A calm person with a plan gets three stars, whoever pays for what is cheapest or nearest doesn't. */
const LATER = {
  /* the plan, and the same with the other sign of the pair, or a bad order where there is no pair */
  three: ["2815L", "2615L"],
  river: ["126E8L"],
  hands: ["21536L"],
  snowed: ["342518L"],
  ice: ["613274L", "513274L"],
  trades: ["1362EG7L", "13652EG8L"],
  float: ["26578L", "26547L"],
  hungry: ["526317L", "14235L"],
  sledge: ["7261L", "78365124L"],
};
for (const c of [...more, ...last]) {
  const calm = { aims: true, slow: 1, full: 0.8 },
    seeds = [11, 12, 13, 14, 15, 16],
    time = (h) => {
      const all = seeds.map((i) => {
        const w = play(c, h, i, 2400);
        ok(w.s.over, c.id, "can't be finished", h.plan ?? "", "seed", i, w.s.done.join(""));
        for (const q of c.signs) if (q.or) ok(!w.s.done.includes(q.id) || !w.s.done.includes(q.or), c.id, "has both");
        return w.s.t;
      });
      return (
        all
          .sort((a, b) => a - b)
          .slice(1, -1)
          .reduce((a, b) => a + b, 0) /
        (all.length - 2)
      );
    },
    [plan, twin] = LATER[c.id],
    a = time({ ...good(plan), ...calm }),
    b = time({ ...good(), ...calm }),
    d = time({ ...good(), ...calm, nearest: true }),
    e = time({ ...good([...c.signs.find((q) => q.last).after].join("") + "L"), ...calm }),
    all = [...c.signs].reverse().map((q) => q.id);
  ok(a < c.par[0], c.id, "three stars are out of reach for a calm person", mmss(a), mmss(c.par[0]));
  ok(b > c.par[0] * 1.03, c.id, "the cheapest sign is always right", mmss(b), mmss(c.par[0]));
  ok(d > c.par[0] * 1.03, c.id, "the nearest sign is always right", mmss(d), mmss(c.par[0]));
  ok(e > a * 1.05, c.id, "nothing is worth its price but what the lantern asks for", mmss(e), mmss(a));
  if (twin)
    ok(
      time({ ...good(twin), ...calm }) > a * 1.1,
      c.id,
      c.signs.some((q) => q.or) ? "it doesn't matter which of the pair one takes" : "the order doesn't matter",
    );
  /* any order gets there, also the oddest one */
  ok(play(c, { ...good(all.join("")), aims: true }, 3, 3600).s.over, c.id, "gets stuck when paid for backwards");
  words.push(`${c.id} ${mmss(a)} to ${mmss(Math.max(b, d, e))}`);
}
{
  const a = play(maps[1], good(), 9, 150),
    b = play(maps[1], good(), 9, 150);
  ok(JSON.stringify(a.s) === JSON.stringify(b.s), "the same steps make another day");
}
if (bad) process.exit(1);
console.log(`the-winter-clearing ok: ${words.join(", ")}`);
