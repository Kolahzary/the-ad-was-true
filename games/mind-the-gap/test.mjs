// The rules one by one, old and broken saves, and simulated players on every level: who draws and merges with a plan wins, also with a hand
// that trembles, and who doesn't think loses. node strain.mjs prints how near it is, for finding the numbers in src/levels.ts.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ANSWERS, LATER } from "./src/answers.ts";
import { Crowd, GAP, GOAL, HALF, stakes } from "./src/crowd.ts";
import { AD, chapters, levels } from "./src/levels.ts";
import { HANDS, LAZY, both, builder, funnel, line, play, shaky } from "./src/players.ts";
import * as R from "./src/rules.ts";
import { loadSave } from "./src/save.ts";
let bad = 0;
const ok = (c, ...t) => {
  if (!c) {
    bad++;
    console.log("FAIL", ...t);
  }
};
const on = (id) => levels.find((l) => l.id === id),
  go = (g, sec) => {
    const all = [];
    for (let i = 0; i < Math.round(sec / R.DT) && !g.over; i++) {
      R.step(g);
      all.push(...g.ev);
      g.ev.length = 0;
    }
    return all;
  },
  far = (l) => l.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);

/* ---------- walls ---------- */
{
  const way = line([-6, -6], [6, -6]),
    all = stakes(way);
  ok(Math.abs(all.used - 12) < GAP * 2, "12 metres of wall need so much wood:", all.used);
  ok(
    all.list.every(
      (p, i) => !i || Math.abs(Math.hypot(p[0] - all.list[i - 1][0], p[1] - all.list[i - 1][1]) - GAP) < 0.01,
    ),
    "stakes stand unevenly",
  );
  const short = stakes(way, 5);
  ok(short.used <= 5 && far(short.list) > 4, "a wall longer than the wood", short.used);
  const wet = stakes(line([0, -10], [0, 0]), 1e9, { from: -7, to: -4.5, slow: 0.4 });
  ok(wet.list.every(([, z]) => z <= -7 || z >= -4.5) && wet.list.length > 12, "stakes in the stream");
  ok(wet.used < 8, "stakes that don't stand cost wood", wet.used);
}
/** A small crowd that nobody shoots at. */
const quiet = { ...on("gap"), n: 200, from: -8, speed: 1, start: [], strong: 24 };
{
  const shut = R.begin({ ...quiet, strong: 1e9 }, LAZY["shut it"]);
  go(shut, 15);
  ok(shut.s.angry && shut.s.through === 0, "somebody walks through a wall that holds", shut.s.through);
  const breaks = R.begin(quiet, LAZY["shut it"]);
  go(breaks, 60);
  ok(breaks.over === "lost" && breaks.why === "shut", "a shut way ends", breaks.over, breaks.why);
  const gap = R.begin(quiet, funnel(3));
  go(gap, 6);
  ok(!gap.s.angry, "a way with a gap makes them angry");
  go(gap, 60);
  ok(gap.over === "lost" && gap.why !== "shut", "nobody comes through the gap", gap.over, gap.why);
}
{
  /* side by side they are there sooner than through a gap, and the stream holds them up */
  const time = (walls, more) => {
      const s = new Crowd(
        { ...quiet, n: 500, ...more },
        walls.map((w) => stakes(w).list),
      );
      while (s.through < 450 && s.t < 100) s.step();
      return s.t;
    },
    free = time([]);
  ok(time(funnel(1.6)) > free * 1.5, "a gap holds nobody up", time(funnel(1.6)), free);
  ok(time([], { stream: { from: -7, to: -4.5, slow: 0.4 } }) > free + 1.5, "the stream slows nobody down", free);
  const rock = R.begin({ ...quiet, rocks: [{ x: 0, z: -4, r: 2 }] }, []);
  for (let i = 0; i < 300 && !rock.over; i++) {
    R.step(rock);
    for (let k = 0; k < rock.s.n; k++)
      if (rock.s.on[k] && Math.hypot(rock.s.x[k], rock.s.z[k] + 4) < 1.9) {
        ok(false, "somebody stands in a rock");
        i = 999;
        break;
      }
  }
  const two = R.begin(on("two"), []);
  ok(
    [...two.s.x].every((x) => Math.abs(x) > 2.4),
    "two crowds are one",
  );
  ok(
    [...two.s.x].every((x, i) => Math.abs(x) < HALF(two.s.z[i]) + 0.5),
    "somebody stands in the hedge",
  );
}
/* ---------- fires and ponds ---------- */
{
  const pit = { x: 0, z: -5, r: 1.3, takes: 5 },
    l = { ...quiet, embers: [pit] },
    /* everybody through one narrow gap, right over the fire */
    lead = both([-9, -9], [-1, -6.4]),
    g = R.begin(l, lead);
  go(g, 12);
  const [{ took }] = g.embers;
  ok(took > 12 && took <= 12 * pit.takes + 1, "a fire takes more than it can", took);
  ok(g.coins === took * R.COIN && g.hit === took, "nobody pays for whoever the fire takes", g.coins);
  const short = R.begin({ ...l, embers: [{ ...pit, lasts: 9 }] }, lead),
    said = go(short, 20);
  ok(short.embers[0].took === 9 && !R.burning(short, 0), "a fire burns on for ever", short.embers[0].took);
  ok(said.filter((e) => e.k === "out").length === 1, "nobody hears that it is out");
  /* above the fire a pond: whoever comes out of it doesn't burn */
  const wet = R.begin({ ...l, ponds: [{ x: 0, z: -9, r: 3 }] }, lead);
  go(wet, 12);
  let dry = 0;
  for (let i = 0; i < wet.s.n; i++) if (!wet.s.on[i] && !wet.s.wet[i]) dry++;
  ok(wet.embers[0].took < took && wet.s.wet.some(Boolean), "wet ones burn as well", wet.embers[0].took, took);
  ok(dry >= wet.embers[0].took, "a wet one has burnt", dry, wet.embers[0].took);
  const over = stakes(line([-6, -5], [6, -5]), 1e9, undefined, R.holes(l));
  ok(
    over.list.every(([x, z]) => Math.hypot(x - pit.x, z - pit.z) >= pit.r) && over.used < 10.5,
    "a stake stands in the fire, or costs wood there",
    over.used,
  );
  /* a hammer needs four turns */
  const big = R.begin({ ...l, n: 1, from: -5, speed: 0, men: [["hammer", 0, 1, 1]] }, []);
  big.s.x[0] = 0;
  big.s.z[0] = -5;
  go(big, 0.5);
  ok(big.hp[0] > 0 && big.hp[0] < 8 && big.s.on[0], "a hammer in the fire", big.hp[0]);
  /* and the card after a loss knows why */
  ok(R.begin(l, []).why === "" && play(on("warm"), funnel(3), HANDS.mixed).g.why === "cold", "past the fire");
  ok(play(on("socks"), [ANSWERS.socks.round[1]], HANDS["card only"]).g.why === "wet", "through the pond");
}
/* ---------- special men ---------- */
{
  const l = { ...quiet, n: 60, men: [["quick", 30, 60, 1]] },
    g = R.begin(l, []);
  go(g, 4);
  const mid = (a, b) => [...g.s.z].slice(a, b).reduce((q, z) => q + z, 0) / (b - a);
  ok(mid(30, 60) > mid(0, 30), "the quick ones are not quicker");
}
{
  const l = { ...quiet, n: 1, from: -6, men: [["hammer", 0, 1, 1]] },
    wall = both([-9, -9], [-0.4, -3]),
    plain = R.begin({ ...l, men: [] }, LAZY.tiny),
    g = R.begin(l, LAZY.tiny);
  plain.s.x[0] = g.s.x[0] = 0;
  go(plain, 30);
  go(g, 30);
  ok(!plain.s.broken && g.s.broken > 0, "a hammer breaks what is in its way", plain.s.broken, g.s.broken);
  ok(R.begin(l, wall).hp[0] === 8, "a hammer falls at once");
}
{
  /* a shield stops what comes from ahead, and nothing from the side; an archer with stars shoots through it */
  const l = { ...quiet, n: 1, from: -4, speed: 0, men: [["shield", 0, 1, 1]] },
    hit = (q, rank) => {
      const g = R.begin({ ...l, start: [["archer", q, rank]] }, []);
      go(g, 4);
      return g.hit;
    };
  ok(hit(2, 1) === 0, "an arrow goes through a shield");
  ok(hit(2, 2) === 1 && hit(2, 3) === 1, "stars don't help against shields");
  const wide = R.begin({ ...l, start: [["archer", 0, 1]] }, []);
  wide.s.x[0] = 3.5;
  wide.s.z[0] = 0;
  ok(!R.covered(wide, 0, 0) && R.covered(wide, 4, 0), "a shield covers the side");
}
/* ---------- the squares ---------- */
{
  const g = R.begin({ ...on("gap"), closed: [5] }, funnel(3)),
    kinds = () => g.on.map((u) => (u ? u.kind[0] + u.rank : ".")).join(" ");
  ok(kinds() === ". a1 a1 a1 . . . . . .", "who stands there at first", kinds());
  ok(!R.buy(g, "archer"), "an archer without coins");
  g.coins = 1e6;
  ok(R.move(g, 1, 0) && kinds() === "a1 . a1 a1 . . . . . .", "to a free square", kinds());
  ok(!R.move(g, 0, 5) && !R.buy(g, "archer", 5), "a closed square takes somebody");
  ok(R.move(g, 0, 2) && kinds() === ". . a2 a1 . . . . . .", "two become one", kinds());
  ok(R.move(g, 3, 2) && kinds() === ". . a1 a2 . . . . . .", "two that don't fit change places", kinds());
  ok(R.buy(g, "archer", 2) && kinds() === ". . a2 a2 . . . . . .", "bought onto somebody", kinds());
  ok(!R.buy(g, "archer", 2) && !R.buy(g, "drummer", 2), "bought onto somebody he doesn't fit");
  ok(R.merge(g, 2, 3) && kinds() === ". . . a3 . . . . . .", "up to three stars", kinds());
  for (let i = 0; i < 8; i++) R.buy(g, "drummer");
  ok(!kinds().split(" ").slice(0, 5).includes("."), "a full field", kinds());
  const n = g.on.filter(Boolean).length;
  ok(R.buy(g, "archer") && g.on.filter(Boolean).length === n, "a pair makes room", kinds());
  const full = R.begin({ ...on("gap"), start: Array.from({ length: 10 }, (_, q) => ["archer", q, 3]) }, []);
  full.coins = 1e6;
  ok(!R.buy(full, "archer") && full.coins === 1e6, "somebody is bought and stands nowhere");
  const before = R.price(g, "archer");
  g.on[0] = null;
  R.buy(g, "archer", 0);
  ok(R.price(g, "archer") === before + 15, "archers get dearer");
}
{
  const shots = (start) => {
    const g = R.begin({ ...on("gap"), speed: 0, from: -6, start }, []);
    return go(g, 20).filter((e) => e.k === "shot" && e.q === 2).length;
  };
  ok(
    shots([
      ["archer", 2],
      ["drummer", 7],
    ]) >
      shots([["archer", 2]]) * 1.9,
    "a drum makes nobody faster",
  );
  ok(
    shots([
      ["archer", 2],
      ["drummer", 9],
    ]) === shots([["archer", 2]]),
    "a drum is heard too far away",
  );
}
{
  const g = R.begin({ ...on("later") }, ANSWERS.later.small);
  ok(!R.wall(g, line([-3, -8], [3, -8])), "a wall out of nothing");
  g.coins = 120;
  ok(R.chop(g) && g.coins === 0 && g.wood === 10, "wood for coins", g.wood);
  const posts = g.s.posts.length;
  ok(
    R.wall(g, line([-2, -8], [2, -8])) && g.s.posts.length > posts + 7 && Math.abs(g.wood - 6) < 0.6,
    "a wall in the fight",
    g.wood,
  );
  ok(!R.wall(g, line([-9, -7.5], [9, -7.5])) || g.wood >= 0, "more wood than there is", g.wood);
  go(g, 1);
  ok(!g.s.posts.some((p) => !p.up), "the new wall falls at once");
}
ok(
  [20, 19, 10, 9, 1].map((gate) => R.starsOf({ over: "won", gate })).join() === "3,2,2,1,1" &&
    R.starsOf({ over: "lost", gate: 0 }) === 0,
  "stars",
);

/* ---------- saves ---------- */
for (const text of [undefined, "", "{", "null", "7", "[]", '{"done":[1,2]}', '{"done":{"gap":9,"twigs":"3"}}'])
  ok(!Object.keys(loadSave(text).done).length && loadSave(text).seen === false, "a broken save", text);
ok(
  JSON.stringify(loadSave('{"done":{"gap":3,"twigs":0},"new":1}')) === '{"done":{"gap":3},"new":1,"seen":true}',
  "an old save",
);

/* ---------- the levels ---------- */
ok(levels.length >= 12 && new Set(levels.map((l) => l.id)).size === levels.length, "the number of levels");
ok(
  chapters
    .flatMap((c) => c.levels)
    .map((l) => l.id)
    .join() === levels.map((l) => l.id).join(),
  "the chapters",
);
for (const l of levels) {
  ok(l.hint.length > 20 && l.hint.length < 110, l.id, "hint", l.hint.length);
  ok(
    l.start.every(([, q]) => !l.closed?.includes(q)),
    l.id,
    "somebody stands on a closed square",
  );
  ok(l.cards.includes("archer") && l.cards.length < 5, l.id, "cards");
  ok(l.n <= 1500, l.id, "more people than a slow phone can bear");
}
{
  const ad = R.begin(AD, [line([-7.6, -4.5], [7.6, -4.5])]);
  go(ad, 30);
  ok(ad.over === "lost" && ad.why === "shut" && ad.s.t < 9, "the fake ad ends", ad.over, ad.s.t);
}
{
  const once = play(on("rocks"), ANSWERS.rocks.short, HANDS.mixed).g,
    twice = play(on("rocks"), ANSWERS.rocks.short, HANDS.mixed).g;
  ok(once.s.t === twice.s.t && once.hit === twice.hit && once.coins === twice.coins, "the same wall ends differently");
}
const faster = (l, k) => ({ ...l, speed: l.speed * k }),
  plan = "2 by the drum";
for (const l of levels) {
  const at = levels.indexOf(l),
    walls = Object.values(ANSWERS[l.id]),
    later = Object.values(LATER[l.id] ?? {}).at(-1),
    hand = later ? builder(later, HANDS[plan]) : HANDS[plan],
    end = (lev, w, h) => play(lev, w, h),
    won = (lev, w, h) => end(lev, w, h).g.over === "won",
    good = end(l, walls[0], hand);
  ok(good.g.over === "won" && R.starsOf(good.g) === 3, l.id, "the plan ends", good.g.over, good.g.why, good.g.gate);
  ok(good.g.hit + good.g.s.through === l.n, l.id, "somebody is still out there", l.n - good.g.hit - good.g.s.through);
  ok(good.idle < 6, l.id, "nothing to do for", good.idle);
  ok(good.g.s.t > 25 && good.g.s.t < 100, l.id, "takes", good.g.s.t);
  /* nobody draws like a machine */
  ok(won(faster(l, 1.07), walls[0], hand), l.id, "the plan wins only just");
  for (const seed of [1, 2, 3]) ok(won(l, shaky(walls[0], 0.7, seed), hand), l.id, "a hand that trembles loses", seed);
  /* there is another way too */
  ok(walls.length > 1 || later, l.id, "has only one answer");
  ok(
    walls.slice(1).some((w) => won(l, w, hand)),
    l.id,
    "only one wall wins",
  );
  /* nobody wins without a thought */
  ok(!won(l, walls[0], HANDS.never), l.id, "is won without buying");
  ok(!won(l, walls[0], HANDS["for the dragon"]), l.id, "is won by saving for the dragon");
  if (l.id !== "later") ok(!won(l, LAZY["shut it"], hand), l.id, "a shut way wins");
  if (!at) continue;
  if (!later) ok(!won(l, [], hand), l.id, "is won without a wall");
  ok(!won(l, walls[0], HANDS["no merging"]), l.id, "is won without merging");
  ok(!won(l, walls[0], HANDS["at once"]), l.id, "is won by merging whatever fits");
}
/* what a level is about has to matter */
{
  const w = (id) => Object.values(ANSWERS[id])[0],
    won = (l, walls, hand) => play(l, walls, HANDS[hand] ?? hand).g.over === "won",
    drum = faster(on("drum"), 1.12);
  ok(
    won(drum, w("drum"), plan) && !won(drum, w("drum"), "in the middle"),
    "drum: it doesn't matter who stands beside it",
  );
  const shields = faster(on("shields"), 1.1);
  ok(won(shields, w("shields"), plan) && !won(shields, w("shields"), "card only"), "shields: stars don't matter");
  ok(won({ ...shields, men: [] }, w("shields"), "card only"), "shields: they are no trouble");
  const ford = faster(on("ford"), 0.95);
  ok(
    !won(ford, funnel(3), plan) && won({ ...ford, stream: undefined }, funnel(3), plan),
    "ford: a wall holds in the stream",
  );
  ok(!won({ ...on("rocks"), rocks: [] }, w("rocks"), plan), "rocks: they don't matter");
  const build = Object.values(LATER.later).at(-1),
    later = faster(on("later"), 1.08);
  ok(
    won(later, w("later"), builder(build, HANDS[plan])) && !won(later, w("later"), plan),
    "later: wood for coins doesn't matter",
  );
  const six = { ...on("six"), closed: [] };
  ok(
    !won(on("six"), w("six"), "no merging") && won(six, w("six"), "no merging"),
    "six: the rocks on the squares don't matter",
  );
}

/* the fires: the walls that everybody knows by now don't do any more */
{
  const fires = levels.filter((l) => l.embers),
    edge = (z) => HALF(z) + 0.8,
    FIXED = {
      "funnel 3 m": funnel(3),
      "one from the left": [line([-edge(-4), -4], [3.2, -4])],
      "one from the right": [line([edge(-4), -4], [-3.2, -4])],
      "left, then right": [line([-edge(-7), -7], [edge(-7) - 2.6, -7]), line([edge(-3), -3], [-edge(-3) + 2.6, -3])],
      "right, then left": [line([edge(-7), -7], [-edge(-7) + 2.6, -7]), line([-edge(-3), -3], [edge(-3) - 2.6, -3])],
      "right, then left, closer": [line([edge(-6), -6], [-3, -6]), line([-edge(-3.4), -3.4], [3, -3.4])],
      "left, then right, closer": [line([-edge(-6), -6], [3, -6]), line([edge(-3.4), -3.4], [-3, -3.4])],
    };
  ok(fires.length === 12, "the levels with a fire", fires.length);
  for (const [name, walls] of Object.entries(FIXED)) {
    const won = fires.filter((l) => play(l, walls, HANDS["card only"]).g.over === "won").map((l) => l.id);
    ok(won.length <= fires.length / 3, "always the same walls,", name, "win", won.join(" "));
  }
  for (const l of fires) {
    const w = Object.values(ANSWERS[l.id])[0],
      later = LATER[l.id] && Object.values(LATER[l.id]).at(-1);
    ok(play({ ...l, embers: undefined }, w, HANDS[plan]).g.over === "lost", l.id, "is won without its fire");
    /* somebody who only taps the archer can do it too, with the right walls */
    if (!later) ok(play(l, w, HANDS["card only"]).g.over === "won", l.id, "asks for more than the right walls");
  }
  ok(
    play(on("dry"), Object.values(ANSWERS.dry)[0], HANDS[plan]).g.embers[1].took === 0,
    "dry: the fire behind the ford burns wet ones",
  );
  ok(
    Object.values(ANSWERS.burnt).every((w) => play(on("burnt"), w, HANDS["card only"]).g.over === "lost") &&
      play(on("burnt"), Object.values(ANSWERS.burnt)[0], builder(Object.values(LATER.burnt)[0], HANDS["card only"])).g
        .over === "won",
    "burnt: wood for coins doesn't matter",
  );
}

/* ---------- what the page loads ---------- */
{
  const dir = join(import.meta.dirname, "pictures"),
    size = readdirSync(dir).reduce((a, f) => a + statSync(join(dir, f)).size, 0);
  ok(size < 950e3, "the pictures are", size);
  ok(GOAL > 0 && GOAL < R.SQUARES[0].z, "they are past the archers behind the archers");
}
console.log(bad ? `${bad} failed` : "Mind the gap: all good");
process.exit(bad ? 1 : 0);
