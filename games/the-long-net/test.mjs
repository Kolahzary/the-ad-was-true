// The rules are right, nothing gets lost on the way, and simulated players show that every day can be won, also by somebody who only follows the arrow.
//   node test.mjs table     shows how long everybody took
import assert from "node:assert/strict";
import { availableParallelism } from "node:os";
import { begin as todo, parts, through } from "../../tools/parts.mjs";
import { AD, chapters, days } from "./src/days.ts";
import { advice, begin, here, keepOf, starsOf, step } from "./src/camp.ts";
import { GULLS, OLD, beachOf, close, inside, loopOf, spawn, swim } from "./src/river.ts";
import { careful, careless, follower, idle, play, wanderer } from "./src/player.ts";
import { loadSave } from "./src/save.ts";
import { LEFT, PILE, POT, RIGHT, TABLE, far } from "./src/places.ts";

const day = (id) => days.find((d) => d.id === id);
/** Every piece of fish that was ever caught, wherever it is now. */
const pieces = (c) =>
  c.pile.n +
  c.arms.n +
  c.mate.arms.n +
  c.belt.length * 3 +
  c.fish.bench.n +
  c.fish.given +
  c.pot.n +
  3 * (c.table.n + c.bowls.n + c.cook.arms.n + c.soup.bench.n + c.soup.given);
/** Every note that was ever paid. */
const notes = (c) => c.cash.n + c.fish.money.n + c.soup.money.n + c.spent;

/* ---------- the days ---------- */
assert.equal(days.length, 20);
assert.equal(new Set(days.map((d) => d.id)).size, 20);
days.forEach((d, i) => {
  const price = d.signs.reduce((a, [, p]) => a + p, 0),
    before = d.signs.some(([w]) => w === "kitchen") ? d.fish * 3 : d.fish * 3 + d.soup * 6;
  assert(before >= price * 1.2, `${d.id}: the people pay ${before}, the signs cost ${price}`);
  assert(!d.soup || d.has.includes("kitchen") || d.signs.some(([w]) => w === "kitchen"), `${d.id}: soup without a pot`);
  assert(d.fish <= 169 && d.soup <= 117, `${d.id}: more people than places`);
  const next = days[i + 1];
  /* the thirteenth is a year later, after a storm */
  if (next && i !== 11)
    assert.deepEqual(
      new Set(next.has),
      new Set([...d.has, ...d.signs.map(([w]) => w)]),
      `${next.id} begins with something else than ${d.id} ends with`,
    );
  for (const [x, z, r] of d.stones ?? [])
    assert(far({ x, z }, LEFT) > r + 2 && far({ x, z }, RIGHT) > r + 2, `${d.id}: a stone at a post`);
  assert(d.stars[0] < d.stars[1]);
});
assert(chapters.every((c) => c.levels.length === 4));

/* ---------- the net ---------- */
/** Swims these points and comes home. */
const net = (d, way, dt = 1 / 60) => {
  const c = begin(d);
  Object.assign(c.you, { x: LEFT.x, z: LEFT.z + 1 });
  step(c, dt, [0, 0]);
  assert.equal(c.net.mode, "out", "standing at the post takes the net");
  for (const [x, z] of [...way, [RIGHT.x, -0.8]])
    for (let i = 0; i < 1200 && c.net.mode === "out" && Math.hypot(x - c.you.x, z - c.you.z) > 0.5; i++) {
      const l = Math.hypot(x - c.you.x, z - c.you.z);
      step(c, dt, [(x - c.you.x) / l, (z - c.you.z) / l]);
      if (c.net.tight > 0.9 && x !== RIGHT.x) break;
    }
  return c;
};
const round = [
    [-6.4, -3.4],
    [-3.6, -6],
    [0.6, -5],
  ],
  straight = [[-2, -1]];
{
  const c = net(day("first"), round),
    n = c.net.n;
  assert.equal(c.net.mode, "haul", "the loop is closed");
  assert(n > 45, `a round loop catches ${n}`);
  assert(net(day("first"), straight).net.n < n / 4, "straight across catches nearly nothing");
  /* everything that was in the loop comes out as fish on the pile, one piece each */
  for (let i = 0; i < 600; i++) step(c, 1 / 60, [0, 0]);
  assert.equal(c.net.mode, "idle");
  assert.equal(pieces(c), n);
}
{
  /* the net is never longer than it is, however hard somebody pulls */
  const c = net(day("first"), [
    [-9, -7],
    [12, -7.5],
  ]);
  let l = 0;
  for (let i = 1; i < c.net.from.length; i++) l += far(c.net.from[i], c.net.from[i - 1]);
  assert(l < 17 * 1.12, `a net of 17 metres is ${l} long`);
}
{
  /* a stone in the loop: half of the fish get out. Outside it does nothing */
  const d = { ...day("first"), swim: 700 },
    rock = (x, z) => net({ ...d, stones: [[x, z, 0.7]] }, round),
    hung = rock(-2.6, -3.4),
    free = rock(6, -6);
  assert(hung.ev.length >= 0 && hung.net.hung && !free.net.hung);
  assert(hung.net.n < free.net.n * 0.7, `${hung.net.n} with a stone, ${free.net.n} without`);
}
{
  /* a seal in the loop eats a third */
  const c = begin({ ...day("seal"), stones: [] });
  c.net.mode = "out";
  c.net.pts = [{ ...LEFT }, { x: -6, z: -4 }, { x: -2, z: -6.5 }, { x: 1, z: -4 }];
  Object.assign(c.you, { x: RIGHT.x, z: -0.8 });
  Object.assign(c.seals[0], { x: -2, z: -3 });
  const all = c.shoal.filter((f) => inside(f.x, f.z, loopOf(c))).length;
  close(c);
  assert(c.net.ate > 0 && Math.abs(c.net.ate - all / 3) < 1.5, `the seal ate ${c.net.ate} of ${all}`);
  assert.equal(c.net.n, all - c.net.ate);
}
{
  /* fish in the arms go back on the pile when somebody takes the net */
  const c = begin(day("rope"));
  c.pile.n = 10;
  c.arms.n = 25;
  Object.assign(c.you, { x: LEFT.x, z: LEFT.z + 1 });
  c.net.away = true;
  step(c, 1 / 60, [0, 0]);
  assert.equal(c.arms.n, 0);
  assert.equal(pieces(c), 35);
}
{
  /* the pile has an end. What doesn't fit swims away, and the game says so */
  const c = net(day("rope"), round);
  c.pile.n = 295;
  const told = [];
  for (let i = 0; i < 400; i++) {
    step(c, 1 / 60, [0, 0]);
    told.push(...c.ev.splice(0));
  }
  assert(c.pile.n <= 300 && told.some((e) => e.e === "full" && e.n > 0));
}

/* ---------- walking ---------- */
{
  const c = begin(day("gate")),
    push = (x, z, sec) => {
      for (let i = 0; i < sec * 60; i++) step(c, 1 / 60, [x, z]);
    };
  Object.assign(c.you, { x: 3.4, z: 6 });
  push(0, 1, 3);
  assert(c.you.z < 11, "the gate is shut");
  c.own.add("kitchen");
  push(0, 1, 3);
  assert(c.you.z > 12, "the gate is open");
  push(1, 0, 3);
  push(0, -1, 3);
  assert(c.you.z > 11.2, "nobody walks through the fence");
}

/* ---------- people ---------- */
{
  /* three pieces make one happy, three notes come back, and one place gets free */
  const c = begin(day("first"));
  c.fish.bench.n = 7;
  for (let i = 0; i < 240; i++) step(c, 1 / 60, [0, 0]);
  assert.equal(c.fish.left, 38);
  assert.equal(c.fish.bench.n, 1, "a single piece waits until there are three");
  assert.equal(notes(c), 6);
}
{
  /* three pieces make a bowl, one bowl makes one happy and pays six */
  const c = begin(day("stones"));
  c.pot.n = 10;
  for (let i = 0; i < 300; i++) step(c, 1 / 60, [0, 0]);
  assert.equal(c.table.n, 3);
  assert.equal(c.pot.n, 1);
  c.soup.bench.n = 2;
  for (let i = 0; i < 240; i++) step(c, 1 / 60, [0, 0]);
  assert.equal(c.soup.left, 38);
  assert.equal(notes(c), 12);
}

{
  /* fish on the first counter never become soup: whoever still waits for soup needs another net, and the arrow says so */
  const c = begin(day("gate"), {
    id: "gate",
    t: 90,
    cash: 0,
    fish: 0,
    soup: 1,
    own: ["net", "mate", "ice", "kitchen"],
  });
  c.fish.bench.n = 12;
  c.pot.n = 1;
  assert.deepEqual([advice(c).say, advice(c).goal], ["net", LEFT]);
  c.pile.n = 2;
  assert(play(c.day, follower(), { from: c, until: c.t + 60 }).won, "two more pieces are enough for the last bowl");
}
{
  /* nobody wants fish any more, and the last bowls stand ready: fish in the arms must not keep anybody from carrying them */
  const c = begin(day("gate"), {
    id: "gate",
    t: 90,
    cash: 0,
    fish: 0,
    soup: 10,
    own: ["net", "mate", "ice", "kitchen"],
  });
  c.arms.n = 58;
  c.table.n = 10;
  assert.deepEqual([advice(c).say, advice(c).goal], ["bowls", TABLE]);
  Object.assign(c.you, { x: PILE.x, z: PILE.z + 1.5 });
  assert(play(c.day, follower(), { from: c, until: c.t + 60 }).won, "the last bowls stay on the table");
  assert.equal(pieces(c), 58 + 10 * 3, "pieces got lost");
}
{
  /* as long as the pot can use them, the table takes no fish out of anybody's arms */
  const c = begin(day("gate"), {
    id: "gate",
    t: 90,
    cash: 0,
    fish: 0,
    soup: 20,
    own: ["net", "mate", "ice", "kitchen"],
  });
  c.mate.on = false;
  c.arms.n = 12;
  c.table.n = 10;
  Object.assign(c.you, { x: TABLE.x + 1.2, z: TABLE.z });
  for (let i = 0; i < 60; i++) step(c, 1 / 60, [0, 0]);
  assert.equal(c.arms.n, 12);
  assert.equal(advice(c).say, "pot");
}
/* the number over the river says what would be inside, and it is right when the net closes */
{
  const c = begin(days[0]),
    player = careful();
  let most = 0,
    last = 0;
  while (!c.hauls && c.t < 60) {
    if (c.net.mode === "out") most = Math.max(most, (last = c.net.loop));
    step(c, 1 / 60, player(c));
  }
  assert(most > 20 && Math.abs(last - c.net.n) < 12, `it said ${last} and ${c.net.n} were caught`);
}

/* ---------- gulls, little ones, jellyfish and the old one ---------- */
/** A camp with an empty river, and the net already round the place from x -6 to 3 and out to z -9. */
const around = (id, more = {}) => {
  const c = begin({ ...day(id), swim: 0, ...more });
  Object.assign(c.you, { x: LEFT.x, z: LEFT.z + 0.9 });
  step(c, 1 / 60, [0, 0]);
  assert.equal(c.net.mode, "out");
  const edge = [[-5, 0.35], [-6, -3], [-6, -6], [-5, -9], [-2, -9.4], [1, -9], [3, -6], [3, -3]]; // prettier-ignore
  c.net.pts = edge.map(([x, z]) => ({ x, z }));
  Object.assign(c.you, { x: 2.6, z: -2.4 });
  c.net.away = true;
  return c;
};
/** So many plain fish in the middle of it. */
const fill = (c, n, more = {}) => {
  for (let i = 0; i < n; i++)
    c.shoal.push(Object.assign(spawn(c), { red: false, x: -1 + (i % 5) * 0.2, z: -5, ...more }));
  return c;
};
{
  const plain = fill(around("little", { little: [] }), 40);
  close(plain);
  assert.equal(plain.net.n, 40);
  /* each little one takes the room of another, and none of them is caught */
  const c = fill(fill(around("little", { little: [] }), 40), 12, { small: true });
  close(c);
  assert.deepEqual([c.net.n, c.net.small], [28, 12]);
  assert(!c.net.catch.some((f) => f.small));
  const many = fill(fill(around("little", { little: [] }), 5), 12, { small: true });
  close(many);
  assert.equal(many.net.n, 0);
}
{
  const c = fill(around("jelly", { jelly: 0 }), 40);
  c.jelly = [{ x: -1, z: -6, ph: 0, hit: false }];
  step(c, 1 / 60, [0, 0]);
  assert(c.jelly[0].hit, "a jellyfish in the loop doesn't light up");
  if (c.net.mode === "out") close(c);
  assert.deepEqual([c.net.n, c.net.stung], [20, 1]);
  const out = fill(around("jelly", { jelly: 0 }), 40);
  out.jelly = [{ x: 8, z: -6, ph: 0, hit: false }];
  close(out);
  assert.deepEqual([out.net.n, out.net.stung], [40, 0], "a jellyfish outside spoils something");
}
{
  /* the old one is worth as much as forty, and swims off when somebody comes near */
  const c = around("old", { old: false });
  fill(c, 1, { old: true });
  close(c);
  const before = c.caught;
  for (let i = 0; i < 240; i++) step(c, 1 / 60, [0, 0]);
  assert.equal(c.caught - before, OLD);
  assert.equal(pieces(c), c.caught);
  const d = begin({ ...day("old"), swim: 0 }),
    old = d.shoal.find((f) => f.old);
  d.net.mode = "out";
  d.net.pts = [{ ...LEFT }];
  Object.assign(d.you, { x: 0, z: -6 });
  Object.assign(old, { x: 2, z: -6 });
  for (let i = 0; i < 60; i++) swim(d, 1 / 60);
  assert(far(old, d.you) > 3.4, "the old one waits for the net");
  /* it is said why it swims off, once and not all the time */
  assert.equal(d.ev.filter((e) => e.e === "saw").length, 1, "nobody says that the old one has seen you");
}
{
  /* the gulls are there first, at the place where the shoal comes up. Then they move on */
  const c = begin(day("gulls")),
    w = c.day.gulls,
    seen = [];
  for (let i = 0; i < 60 * (w.every * 2 + 8); i++) {
    step(c, 1 / 60, [0, 0]);
    for (const e of c.ev) if (e.e === "gulls" || e.e === "shoal") seen.push([e.e, e.x, e.z, c.t]);
    c.ev.length = 0;
  }
  assert.deepEqual(
    seen.slice(0, 4).map((e) => e[0]),
    ["gulls", "shoal", "gulls", "shoal"],
  );
  for (const k of [0, 2]) {
    assert.deepEqual(seen[k].slice(1, 3), w.at[k / 2]);
    assert.deepEqual(seen[k].slice(1, 3), seen[k + 1].slice(1, 3));
    assert(Math.abs(seen[k + 1][3] - seen[k][3] - GULLS) < 0.1, "the gulls come too late");
  }
}
/* the first twelve days know nothing of all this */
for (const d of days.slice(0, 12)) {
  const c = begin(d);
  assert(!d.gulls && !d.little && !d.jelly && !d.old && !c.jelly.length && !c.shoal.some((f) => f.old || f.small));
}

/* ---------- simulated players, shared out over a few processes ---------- */
/** One day: somebody who plays well, somebody who only follows the arrow, and somebody who stands there. */
const whole = (d) => {
  const dt = 1 / 30,
    good = play(d, careful(), { dt, until: 400 }),
    slow = play(d, follower(), { dt, until: 600 }),
    none = play(d, idle(), { dt, until: 20 });
  if (process.argv.includes("table"))
    return console.log(
      [d.id, ...[good, slow].flatMap((c) => [`${Math.round(c.t)} s`, starsOf(c), `${c.hauls} nets`])].join("\t"),
    );
  assert(good.won, `${d.id}: somebody who plays well can't win it, ${good.fish.left} and ${good.soup.left} are hungry`);
  assert.equal(starsOf(good), 3, `${d.id}: playing well takes ${good.t.toFixed()} seconds, not ${d.stars[0]}`);
  /* since the thirteenth day it counts where and when one swims */
  if (days.indexOf(d) >= 12) {
    const same = play(d, careless(), { dt, until: 600 });
    assert(same.won, `${d.id}: the same half circle every time never feeds them all`);
    assert(
      starsOf(same) < 3,
      `${d.id}: the same half circle every time gets three stars, in ${same.t.toFixed()} seconds`,
    );
    /* how fast the finger is must not matter: a swimmer who is a little quicker meets other fish */
    for (const fast of [0.7, 0.8, 0.85, 0.9, 0.95, 1]) {
      const c = play(d, follower(fast), { dt, until: d.stars[0] + 1 });
      assert(
        !c.won || starsOf(c) < 3,
        `${d.id}: only the arrow gets three stars, in ${c.t.toFixed()} seconds at ${fast}`,
      );
    }
  }
  assert(slow.won, `${d.id}: whoever follows the arrow can't win it, ${advice(slow).say}`);
  assert(!none.won && none.fish.left === d.fish, `${d.id}: wins by itself`);
  for (const c of [good, slow]) {
    assert.equal(pieces(c), c.caught, `${d.id}: pieces got lost`);
    assert.equal(notes(c), (d.fish - c.fish.left) * 3 + (d.soup - c.soup.left) * 6, `${d.id}: notes got lost`);
    assert(here(c.pile) >= 0 && here(c.arms) >= 0);
  }
};
if (process.send) {
  const mine = days.filter((_, i) => i % +process.argv[3] === +process.argv[2]);
  todo(mine.map((d) => d.id));
  for (const d of mine) {
    whole(d);
    through(d.id);
  }
  process.exit(0);
}
{
  const { rows, faults, failed } = await parts(
    Math.max(1, Math.min(6, availableParallelism() >> 1)),
    process.argv.slice(2),
    { file: import.meta.filename },
  );
  for (const r of [...rows, ...faults]) console.log(r);
  if (process.argv[2] === "table") process.exit(0);
  assert(!failed && !faults.length, "a day is not right");
}
/* however fast or slowly somebody follows the arrow, it never leaves them standing there with one bowl missing */
for (const [id, fast] of [
  ["gate", 0.5],
  ["seal", 1],
]) {
  const follow = follower(fast),
    c = play(day(id), follow, { dt: 1 / 30, until: 400 });
  assert(c.won, `${id}: whoever follows the arrow at ${fast} waits for ever: ${c.soup.left} bowls are missing`);
}
/* whoever looks around on the way, and picks up more than anybody needs, gets to the end too */
for (const [id, seed] of [
  ["gate", 1],
  ["gate", 2],
  ["stones", 2],
  ["stones", 6],
]) {
  const i = days.indexOf(day(id)),
    c = play(day(id), wanderer(seed * 7919 + i, [0.72, 0.9, 1][seed % 3]), { dt: 1 / 30, until: 400 });
  assert(c.won, `${id}: with ${c.arms.n} fish in the arms nobody can carry the last ${c.soup.left} bowls`);
}
/* a slow phone plays the same game: 20, 60 and 120 pictures a second */
{
  const t = [1 / 20, 1 / 60, 1 / 120].map((dt) => play(day("hands"), careful(), { dt }).t);
  assert(Math.max(...t) < Math.min(...t) * 1.35, `takes ${t.map((v) => v.toFixed()).join(", ")} seconds`);
}

/* ---------- saving ---------- */
{
  /* a day that was left goes on: what was fed, bought and earned stays */
  const c = play(day("gate"), careful(), { until: 60 }),
    kept = JSON.parse(JSON.stringify(keepOf(c))),
    d = begin(day("gate"), kept);
  assert(c.fish.left < 80);
  assert.equal(d.fish.left, c.fish.left);
  assert.equal(d.soup.left, c.soup.left);
  assert.deepEqual([...d.own], [...c.own]);
  assert.equal(notes(d) - d.spent, notes(c) - c.spent);
  assert(Math.abs(d.t - c.t) < 1);
  assert(play(day("gate"), careful(), { from: d }).won, "it can still be won");
}
{
  /* notes that are on their way to a sign count too, whenever somebody leaves */
  const c = begin(day("last"), { id: "last", t: 9, cash: 600, fish: 90, soup: 60, own: day("last").has });
  const [s] = c.signs;
  Object.assign(c.you, { x: s.x, z: s.z });
  for (let i = 0; i < 90 && c.signs.includes(s); i++) {
    step(c, 1 / 60, [0, 0]);
    if (c.signs.includes(s)) assert.equal(keepOf(c).cash, 600, "money got lost on the way to the sign");
  }
  assert(s.left < s.price, "nobody paid");
}
for (const bad of [undefined, "", "{", "7", "null", '{"done":7}', '{"done":{"a":9},"now":{"id":4}}', '{"now":[]}'])
  assert.deepEqual(loadSave(bad), { done: {}, seen: false, now: null }, `reads ${bad}`);
{
  const s = loadSave(
    '{"done":{"first":3,"x":"3"},"later":[1],"now":{"id":"rope","t":9,"cash":4,"fish":3,"soup":0,"own":["net",7]}}',
  );
  assert.deepEqual(s.done, { first: 3 });
  assert.deepEqual(s.later, [1], "what a newer version saved stays");
  assert.deepEqual(s.now, { id: "rope", t: 9, cash: 4, fish: 3, soup: 0, own: ["net"] });
}
/* the fake ad ends over the waterfall */
{
  const c = begin(AD);
  c.ad = true;
  for (let i = 0; i < 900 && !c.fell; i++) step(c, 1 / 60, c.net.mode === "out" ? [-1, -0.2] : [-0.8, -0.6]);
  assert(c.fell, "nobody falls in the ad");
}
assert(beachOf(begin(day("first"))) === -8.2 && beachOf(begin(day("gate"))) === -16.6);
assert(far(PILE, POT) > 5);
console.log("the-long-net: the net, the kitchen and twenty days are right");
