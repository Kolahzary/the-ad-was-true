// Everything on the line does what the cards in the game say, and every journey can be done with everybody on board, but not by luck.
// node test.mjs          everything
// node test.mjs table    who gets how far, for balancing
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { chapters, levels } from "./src/journeys.ts";
import * as P from "./src/players.ts";
import * as R from "./src/rules.ts";
process.chdir(import.meta.dirname);
/* the journeys are shared out over at most 4 processes, or as many as SHARES says; the table comes from one */
const table = process.argv[2] === "table",
  [share, shares] = table ? [0, 1] : process.argv.slice(2).map(Number);
if (!shares) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    codes = await Promise.all(
      Array.from(
        { length: n },
        (_, i) => new Promise((done) => fork(import.meta.filename, [`${i}`, `${n}`]).on("exit", (c) => done(c ?? 1))),
      ),
    );
  if (codes.some(Boolean)) process.exit(1);
  console.log(
    `the-last-train: all ${levels.length} journeys can be done with everybody on board, in more than one way`,
  );
  process.exit(0);
}

/* ---------- the rules ---------- */
const trip = (more = {}) => ({
    id: "t",
    name: "",
    long: 500,
    wagons: [
      ["gun", "beds"],
      ["workshop", "kitchen"],
    ],
    crew: [
      ["ida", 0, 0],
      ["bo", 2, 1],
      ["mika", 1, 0],
    ],
    coal: 100,
    food: 20,
    gap: 40,
    chase: 0.5,
    line: [],
    ...more,
  }),
  roll = (j, sec, s = R.start(j), log = []) => {
    for (let i = 0; i < sec * 10; i++) R.step(j, s, 0.1, log);
    return Object.assign(s, { log });
  },
  far = (more, sec = 30) => roll(trip(more), sec).x,
  put = (j, set) => Object.assign(R.start(j), set),
  one = (id, wagon, deck) => ({ crew: [[id, wagon, deck]] }),
  same = assert.deepEqual;
/* the fire */
{
  const none = far(one("bo", 2, 1)),
    single = far(one("bo", 0, 0)),
    ida = far(one("ida", 0, 0)),
    two = far({ crew: [["ida", 0, 0], ["bo", 0, 0]] }); // prettier-ignore
  assert(none < single && single < ida && ida < two, "more work at the fire, more speed");
  assert(roll(trip({ coal: 1 }), 30).x < ida * 0.75, "without coal the train creeps");
  assert(far({ wagons: Array(3).fill(["gun", "beds"]), ...one("ida", 0, 0) }) < ida, "a long train is slower");
  const deep = { line: [{ what: "snow", at: 0, long: 400 }] };
  assert(roll(trip(deep), 30).coal < roll(trip(), 30).coal - 5, "snow takes more coal");
  const up = { line: [{ what: "hill", at: 0, long: 400 }] };
  assert(far(up) < ida * 0.75, "a hill is slow");
  assert(far({ ...up, crew: [["ida", 0, 0], ["bo", 0, 0]] }) > far(up) * 1.5, "but not with two"); // prettier-ignore
}
/* food, sleep and work */
{
  const eats = { ...one("bo", 1, 1), crew: [["ida", 0, 0], ["nell", 1, 1]] }, // prettier-ignore
    s = roll(trip(eats), 28);
  assert(Math.abs(s.food - 18) < 0.2, "a meal lasts one person for 28 seconds");
  assert(roll(trip(one("bo", 2, 1)), 20).food > 22, "the cook makes more than one eats");
  assert(roll(trip({ ...one("bo", 2, 1), wagons: [["gun", "beds"], ["garden", "beds"]] }), 25).food > 20, "a garden grows food"); // prettier-ignore
  /* a garden feeds too few, and every bit of it is eaten at once: that the food is gone is said once, and again only after a real meal */
  const poor = trip({ food: 1, wagons: [["garden", "garden"], ["kitchen", "beds"]], crew: ["ida", "nell", "mika", "tor", "sam"].map((id, i) => [id, 1 + (i >> 2), i >> 2 ? 1 : i % 2]) }), // prettier-ignore
    low = R.start(poor),
    log = [],
    said = () => log.filter((e) => e.what === "hungry").length;
  roll(poor, 60, low, log);
  same(said(), 1, "that nothing is left to eat is said with every spoonful");
  low.food = 5;
  roll(poor, 60, low, log);
  same(said(), 2, "after a real meal it is said again");
  const tired = (more, sec = 20) => roll(trip({ ...one("nell", 2, 0), ...more }), sec).people[0].energy;
  assert(tired({ food: 0 }) < tired() - 0.05, "hungry people get tired faster");
  assert(tired(one("bo", 2, 0)) < tired(), "Nell doesn't get tired quickly");
  /* to bed alone, and back to work */
  const j = trip(one("ida", 0, 0)),
    n = roll(j, 54);
  same(R.kind(n, n.people[0]), "beds", "worn out people go to bed alone");
  const late = roll(j, 30, n);
  same(R.kind(late, late.people[0]), "engine", "and come back rested");
  assert(late.people[0].energy > 0.6);
  const floor = roll(trip({ ...one("ida", 0, 0), wagons: [["gun", "kitchen"]] }), 62);
  assert(floor.people[0].out && floor.log.some((e) => e.what === "asleep"), "without a bed they drop where they stand");
}
/* rooms */
{
  const j = trip({ crew: [["ida", 0, 0], ["bo", 0, 0], ["nell", 0, 0], ["mika", 1, 0]] }), // prettier-ignore
    s = R.start(j);
  assert(!R.send(s, "mika", 0, 0), "three fit in a room");
  assert(!R.send(s, "mika", 1, 0), "already there");
  assert(!R.send(s, "mika", 3, 0) && !R.send(s, "sam", 1, 1), "no such wagon, no such person");
  assert(R.send(s, "ida", 2, 0) && s.people[0].walk > R.WALK, "a longer way takes longer");
  assert(R.crew(s, "workshop") === 0, "nobody works while they walk");
  roll(j, 2, s);
  assert(R.crew(s, "workshop") === 1);
}
/* those behind, the gun, the door */
{
  const on = (crew, sec = 10) => {
    const j = trip({ crew }),
      s = put(j, { on: 10 });
    roll(j, sec, s);
    return s;
  };
  const idle = on([["nell", 0, 0]]),
    gun = on([["mika", 1, 0]]),
    slow = on([["bo", 1, 0]]),
    door = on([["bo", 2, 0]]),
    broom = on([["nell", 2, 0]]);
  same(idle.on, 10);
  assert(gun.on < slow.on && slow.on < door.on && door.on < 10, "the gun is better than a broom, and Mika than Bo");
  assert(broom.on < door.on, "Nell is good with the broom");
  assert(idle.wagons[2].hp < 20 && idle.wagons[1].hp === 100, "they break the last wagon");
  assert(door.people[0].energy < gun.people[0].energy, "fighting is hard work");
  const lost = on([["nell", 2, 0], ["ida", 0, 0]], 20); // prettier-ignore
  same([lost.wagons.length, lost.left, lost.cut, lost.on], [2, ["nell"], 1, 0], "a broken wagon takes everybody in it");
  assert(roll(trip({ gap: 0, chase: 1, ...one("nell", 1, 1) }), 10).on > 4, "a slow train is boarded");
  assert(roll(trip({ gap: 0, chase: 0.86, ...one("ida", 0, 0) }), 10).on < 3, "a faster one hardly");
}
/* a horde ahead */
{
  const j = (crew) => trip({ crew, line: [{ what: "horde", at: 20, n: 12 }] }),
    s = roll(j([["ida", 0, 0]]), 40); // prettier-ignore
  assert(
    s.log.some((e) => e.what === "grab" && e.n === 12),
    "all of them jump on",
  );
  const g = roll(j([["ida", 0, 0], ["mika", 1, 0]]), 40), // prettier-ignore
    left = g.log.find((e) => e.what === "grab")?.n ?? 0;
  assert(left > 0 && left < 7, "one at the gun gets more than half of them");
  const t = roll(j([["ida", 0, 0], ["mika", 1, 0], ["pia", 1, 0]]), 40); // prettier-ignore
  assert(!t.log.some((e) => e.what === "grab"), "two get them all");
}
/* a tunnel */
{
  const j = trip({ crew: [["ida", 0, 0], ["mika", 1, 0]], line: [{ what: "tunnel", at: 2, long: 10 }] }), // prettier-ignore
    s = put(j, { on: 9 });
  roll(j, 6, s);
  same(s.on, 0, "it sweeps them off");
  assert(s.log.some((e) => e.what === "bump") && s.people[1].out, "and whoever is on the roof");
  const w = roll(trip({ crew: [["ida", 0, 0], ["mika", 1, 1]], line: j.line }), 6); // prettier-ignore
  assert(!w.log.some((e) => e.what === "bump"));
}
/* a tree */
{
  const j = (crew) => trip({ crew, line: [{ what: "tree", at: 3, work: 15 }] }),
    time = (crew) =>
      roll(j(crew), 60).log.length &&
      (() => {
        const s = R.start(j(crew)), log = []; // prettier-ignore
        while (!log.some((e) => e.what === "clear") && s.t < 90) R.step(j(crew), s, 0.1, log);
        return s.t;
      })();
  assert(time([["bo", 0, 0], ["nell", 0, 0], ["tor", 0, 0]]) < time([["bo", 0, 0]]) * 0.6, "more people, sooner gone"); // prettier-ignore
  const s = roll(j([["bo", 2, 1]]), 60); // prettier-ignore
  assert(s.x < 4 && s.tree > 14, "nobody there, and it stays");
}
/* a weak bridge */
{
  const line = [{ what: "bridge", at: 3, long: 8, holds: 2 }],
    three = Array(3).fill(["gun", "beds"]);
  assert(roll(trip({ line }), 15).wagons[1].hp === 100, "two wagons are fine");
  assert(roll(trip({ line, wagons: three, ...one("ida", 0, 0) }), 12).wagons[1].hp < 50, "three are not");
  const j = trip({ line, wagons: three, ...one("ida", 1, 1) });
  assert(roll(j, 40).wagons[1].hp > 90, "but slowly they get over");
}
/* whoever is sent to bed before a weak bridge, a tunnel or somebody who waits stays there until it is over, and only then goes back to work */
for (const j of levels)
  for (const b of j.line.filter(
    (q, i) =>
      q.what === "bridge" ||
      q.what === "tunnel" ||
      /* behind a bridge the train is slow already */
      (q.what === "waits" && j.line[i - 1]?.what !== "bridge"),
  ))
    for (const energy of [0.1, 0.3, 0.5, 0.7, 0.8, 0.88])
      for (const before of [6, 2.5]) {
        const s = R.start(j),
          log = [],
          say = `${j.id}, ${b.what} at ${b.at}, ${energy} awake, left ${before} before it`,
          room = (k) => s.wagons.flatMap((w, n) => w.rooms.flatMap((r, d) => (r === k ? [[n, d]] : [])))[0];
        while (s.wagons.length - 1 <= (b.holds ?? 0) || !room("gun") || !room("beds"))
          s.wagons.push({ hp: 100, rooms: ["gun", "beds"] });
        const from = room(b.what === "tunnel" ? "gun" : "engine"),
          there = () => s.people.filter((p) => p.wagon === from[0] && p.deck === from[1]).length;
        Object.assign(s, { next: j.line.indexOf(b), x: b.at - before, speed: 0.85, coal: 40, food: 15 });
        s.people = s.people.slice(0, 2);
        for (const p of s.people) Object.assign(p, { wagon: from[0], deck: from[1], post: [...from], energy });
        for (const p of s.people) assert(R.send(s, p.id, ...room("beds")));
        /* once everybody has jumped on, the fire may burn again */
        const done = () => s.x >= b.at + b.long || (b.what === "waits" && s.x >= b.at && !s.waits.length);
        while (!s.over && !done()) {
          s.gap = R.FAR; // the horde behind is not what this is about, and no crowd above either
          s.top = 0;
          R.step(j, s, 0.1, log);
          assert(there() === 0 || done(), `${say}: somebody goes back too early`);
        }
        assert(!log.some((e) => e.what === "missed"), `${say}: too fast`);
        assert(!log.some((e) => e.what === "bump" || e.what === "crack"), say);
        assert(
          s.wagons.every((w) => w.hp === 100),
          `${say}: the train is damaged`,
        );
        for (let i = 0; i < 300 && !there(); i++) R.step(j, s, 0.1, log);
        assert(there() > 0, `${say}: nobody goes back to work after it`);
      }
/* only alone they don't: who is sent there goes, and a bridge that is strong enough stops nobody */
{
  const three = Array(3).fill(["gun", "beds"]),
    cross = (holds, by) => {
      const j = trip({ line: [{ what: "bridge", at: 3, long: 12, holds }], wagons: three, ...one("ida", 1, 1) }),
        s = put(j, { x: 1, speed: 0.3 });
      Object.assign(s.people[0], { post: [0, 0], energy: 0.9 });
      if (by) R.send(s, "ida", 0, 0);
      return roll(j, 12, s);
    };
  same(R.kind(cross(2), cross(2).people[0]), "beds");
  same(R.kind(cross(3), cross(3).people[0]), "engine", "a strong bridge");
  const sent = cross(2, true);
  same(R.kind(sent, sent.people[0]), "engine", "sent by hand");
  assert(sent.wagons[1].hp < 100, "and then it still breaks");
}
/* somebody waits by the line */
{
  const line = [{ what: "waits", at: 5, long: 6, ids: ["nell", "tor"] }],
    ids = (s) => s.people.map((p) => p.id),
    what = (s, k) => s.log.filter((e) => e.what === k).map((e) => e.id);
  const fast = roll(trip({ line, ...one("ida", 0, 0) }), 30);
  same([ids(fast), fast.left, what(fast, "missed")], [["ida"], ["nell", "tor"], ["nell", "tor"]], "too fast for them");
  same(R.stars(Object.assign(fast, { over: "sea" })), 1, "and that costs the second star");
  same(
    [R.canReach(R.start(trip({ line }))), R.canReach(fast), R.canReach(put(trip({ line }), { cut: 1 }))],
    [3, 1, 2],
    "the most stars that are left",
  );
  const slow = roll(trip({ line, ...one("ida", 1, 1) }), 40);
  same([ids(slow), slow.left, slow.waits], [["ida", "nell", "tor"], [], []], "a slow train takes them along");
  assert(
    slow.people.slice(1).every((p) => p.wagon === 2),
    "in the last wagon",
  );
  const at = (n) => slow.log.filter((e) => e.what === "aboard").length && roll(trip({ line, ...one("ida", 1, 1) }), n);
  assert(at(19).people.length < 3 && at(19).waits.length > 0, "one after the other");
  /* a tree holds the train long enough, with everybody at the fire */
  const tree = roll(
    trip({
      line: [
        { ...line[0], long: 7 },
        { what: "tree", at: 7, work: 15 },
      ],
      ...one("ida", 0, 0),
    }),
    40,
  );
  same(tree.left, [], "nobody has to brake beside a tree");
  /* whoever jumps on where they hang on the train has to fight */
  const j = trip({ line, ...one("ida", 1, 1) }),
    s = put(j, { on: 5, x: 4.9 });
  roll(j, 4, s);
  same(R.doing(s, s.people[1]), "fight");
  /* no place, no jump */
  const full = trip({ line, wagons: [["gun"]], crew: [["ida", 1, 0], ["bo", 1, 0], ["mika", 1, 0]] }); // prettier-ignore
  same(roll(full, 40).left, ["nell", "tor"]);
  /* whoever goes back to the train as it was finds them there again */
  const there = put(j, { waits: ["nell"] }),
    c = R.copy(there);
  c.waits.pop();
  same(there.waits, ["nell"]);
}
/* a crowd above the line */
{
  const line = [{ what: "above", at: 12, n: 20 }],
    under = (crew, more = {}) => {
      const j = trip({ crew, line, ...more }),
        s = R.start(j),
        log = [];
      while (!log.some((e) => e.what === "lands") && s.t < 90) R.step(j, s, 0.1, log);
      return [log.find((e) => e.what === "lands").n, s, j];
    },
    [none] = under([["bo", 2, 1]]), // prettier-ignore
    [single] = under([["bo", 0, 0]]), // prettier-ignore
    [two] = under([["bo", 0, 0], ["tor", 0, 0]]), // prettier-ignore
    [three] = under([["bo", 0, 0], ["tor", 0, 0], ["ida", 0, 0]]); // prettier-ignore
  same(none, 20, "a train that creeps gets them all");
  assert(
    single > 10 && two < single * 0.6 && three < two && three > 0,
    `faster, and fewer land: ${[single, two, three]}`,
  );
  /* those at the fire push and don't stoke, and the gun doesn't help */
  const [, s, j] = under([["ida", 0, 0], ["mika", 1, 0], ["nell", 1, 1]]), // prettier-ignore
    top = s.top;
  same([R.doing(s, s.people[0]), R.crew(s, "engine"), s.on], ["fight", 0, 0]);
  const shots = roll(j, 4, R.copy(s)).log.filter((e) => e.what === "shot").length;
  same(shots, 0, "nobody shoots at their own engine");
  const alone = roll(j, 6, R.copy(s)),
    helped = R.copy(s);
  R.send(helped, "nell", 0, 0);
  roll(j, 6, helped);
  assert(helped.top < alone.top && alone.top < top, "with Nell it goes faster");
  assert(alone.wagons[0].hp < 100 && alone.wagons[1].hp === 100, "they break the engine and nothing else");
  /* a tunnel sweeps them off, a station too, and a broken engine is the end */
  const dark = trip({ line: [{ what: "tunnel", at: 1, long: 10 }], ...one("ida", 1, 1) }),
    swept = roll(dark, 6, put(dark, { top: 5 }));
  same([swept.top, swept.log.filter((e) => e.what === "swept").map((e) => e.n)], [0, [5]]);
  const calm = trip({ line: [{ what: "station", at: 1, name: "X", gifts: [{ give: "repair" }] }] });
  same(roll(calm, 5, put(calm, { top: 3 })).top, 0);
  const end = roll(trip(one("nell", 1, 1)), 20, put(trip(one("nell", 1, 1)), { top: 20 }));
  same([end.over, end.log.filter((e) => e.what === "engine").length], ["caught", 1]);
}
/* leaving a wagon, stations */
{
  const j = trip(),
    s = put(j, { on: 8 });
  assert(!R.uncouple(s), "not while somebody is in there");
  R.send(s, "bo", 1, 1);
  const gap = s.gap;
  assert(R.uncouple(s));
  same([s.wagons.length, s.on, s.left.length, s.cut, s.people.length], [2, 0, 0, 1, 3]);
  assert(s.gap > gap || s.gap === R.FAR, "they stop for the wagon");
  const gifts = [
      { give: "coal", n: 9 },
      { give: "food", n: 5 },
      { give: "person", id: "sam" },
      { give: "wagon", rooms: ["garden", "beds"] },
      { give: "repair" },
    ],
    k = trip({ line: [{ what: "station", at: 2, name: "X", gifts }] }),
    at = put(k, { on: 4 });
  roll(k, 10, at);
  assert(at.station && at.on === 0 && at.x < 2.2, "the train stops, and it is safe there");
  const got = gifts.map((_, i) => {
    const c = R.copy(at);
    c.wagons[1].hp = 40;
    assert(R.choose(c, i) && !c.station);
    return c;
  });
  same([got[0].coal - at.coal, Math.round(got[1].food - at.food)], [9, 5]);
  same([got[2].people.length, R.kind(got[2], got[2].people[3])], [4, "beds"]);
  same([got[3].wagons.length, got[4].wagons[1].hp], [4, 100]);
  assert(!R.choose(R.copy(at), 7), "no such thing");
  const alone = R.copy(at);
  alone.wagons.length = 1;
  alone.people.forEach((p) => Object.assign(p, { wagon: 0, deck: 0 }));
  assert(!R.choose(alone, 2), "no place for one more");
}
/* the end */
same(R.stars(put(trip(), { over: "sea" })), 3);
same(R.stars(put(trip(), { over: "sea", cut: 1 })), 2);
same(R.stars(put(trip(), { over: "sea", cut: 1, left: ["bo"] })), 1);
same(R.stars(put(trip(), { over: "caught" })), 0);

/* ---------- the journeys ---------- */
let bad = 0;
const ok = (yes, ...say) => {
  if (yes) return;
  bad++;
  console.log("BAD", ...say);
};
ok(chapters.length === 10 && chapters.every((c) => c.levels.length === 3), "not ten chapters of three journeys");
/* the first twelve were there before: their stars are saved under these names */
const OLD = 12;
same(
  levels.slice(0, OLD).map((l) => l.id),
  "last roofs stop tunnel tree bridge snow sleepers gorge harbour light sea".split(" "),
);
same(
  createHash("sha1")
    .update(JSON.stringify(levels.slice(0, OLD)))
    .digest("hex")
    .slice(0, 12),
  "f9160c05e032",
  "an old journey is not as it was",
);
/* and so were the twelve back along the line */
same(
  levels.slice(OLD, 24).map((l) => l.id),
  "wave alone lane dam broom hungry foot nobeds deep fast family all".split(" "),
);
same(
  createHash("sha1")
    .update(JSON.stringify(levels.slice(OLD, 24)))
    .digest("hex")
    .slice(0, 12),
  "27a152e8995e",
  "a journey back along the line is not as it was",
);
ok(new Set(levels.map((l) => l.id)).size === levels.length, "two journeys with the same id");
const main = readFileSync("src/main.ts", "utf8"),
  cards = [...main.slice(main.indexOf("const NEW"), main.indexOf("/* ---------- journeys and cards")).matchAll(/^ {2}(\w+): \[/gm)].map((m) => m[1]), // prettier-ignore
  known = new Set();
/** What a player has to know for a journey. */
const needs = (j) => {
  const rooms = j.wagons.flat(),
    gifts = j.line.flatMap((q) => q.gifts ?? []);
  return [
    "fire",
    ...rooms.filter((k) => ["gun", "kitchen", "workshop", "garden"].includes(k)),
    ...gifts.flatMap((f) => (f.give === "wagon" ? f.rooms.filter((k) => k === "garden") : [])),
    ...j.line.flatMap((q) => ({ horde: ["gun", "door"] })[q.what] ?? [q.what]),
  ];
};
/* whoever prefers the gun has nothing to eat on the last part of "An empty pot": over 1,000 times was it said there */
if (!share)
  for (const slow of [1.6, 4]) {
    const log = [];
    P.ride(
      levels.find((j) => j.id === "hungry"),
      { ...P.FIGHTER, slow },
      log,
    );
    same(log.filter((e) => e.what === "hungry").length, 1, "how often An empty pot says that nothing is left to eat");
  }
const STYLES = [P.RUNNER, P.FIGHTER, { ...P.RUNNER, gap: 16 }];
for (const [n, j] of levels.entries()) {
  for (const k of j.fresh ?? []) {
    ok(cards.includes(k), j.id, "explains", k, "but there is no card for it");
    ok(!known.has(k), j.id, "explains", k, "again");
    known.add(k);
  }
  for (const k of needs(j)) ok(known.has(k), j.id, "shows", k, "before it was explained");
  ok((j.fresh ?? []).length <= 3, j.id, "explains too much at once");
  ok(
    j.line.every((q, i) => !i || q.at > j.line[i - 1].at),
    j.id,
    "has a line in the wrong order",
  );
  ok(
    j.line.every((q) => q.at + (q.long ?? 0) < j.long),
    j.id,
    "goes on after the end",
  );
  ok(
    j.wagons.length + j.line.filter((q) => q.gifts?.some((f) => f.give === "wagon")).length <= 4,
    j.id,
    "gets too long",
  );
  const ids = [
    ...j.crew.map((c) => c[0]),
    ...j.line.flatMap((q) => q.gifts ?? []).flatMap((f) => (f.give === "person" ? [f.id] : [])),
  ];
  ok(new Set(ids).size === ids.length, j.id, "has somebody twice:", ids);
  if (n % shares !== share) continue;
  const all = j.line
      .filter((q) => q.what === "station")
      .reduce((a, q) => a.flatMap((p) => q.gifts.map((_, i) => [...p, i])), [[]]),
    rides = all.map((p) => STYLES.map((y) => R.stars(P.ride(j, y, [], p)))),
    calm = all.flatMap((p) => STYLES.map((y) => R.stars(P.ride(j, { ...y, slow: 4 }, [], p)))),
    part = (a, f) => a.filter(f).length / a.length,
    best = rides.map((r) => Math.max(...r));
  /* one speed alone goes up and down by luck, so two ways for each of three speeds, on average */
  const whole = [
    rides.flat(),
    ...[1.4, 1.8].map((slow) => all.flatMap((p) => STYLES.map((y) => R.stars(P.ride(j, { ...y, slow }, [], p))))),
  ].map((r) => r.filter((r) => r === 3).length);
  ok(
    whole.reduce((a, b) => a + b) >= 2 * whole.length,
    j.id,
    "can't be done with everybody and the whole train in two ways:",
    whole,
  );
  ok(
    part(calm, (r) => r > 0) >= 0.4,
    j.id,
    "is too hard for somebody who takes their time:",
    part(calm, (r) => r > 0),
  );
  if (all.length > 5) ok(Math.min(...best) < 3, j.id, "makes no difference what you choose");
  const lazy = R.stars(P.lazy(j)),
    any = part(
      Array.from({ length: 40 }, (_, i) => R.stars(P.random(j, i + 1))),
      (r) => r > 1,
    );
  ok(lazy < 2, j.id, "brings everybody home without sending anybody anywhere");
  if (n > 1) ok(any <= 0.15, j.id, "is won by sending anybody anywhere:", any);
  if (n >= OLD) {
    /* every new one has somebody to pick up, and none is won by an arrangement that is never touched again */
    ok(
      j.line.some((q) => q.what === "waits"),
      j.id,
      "has nobody by the line",
    );
    ok(j.tip, j.id, "says nothing at the start");
    const fire = all.map((p) => R.stars(P.fixed(j, ["engine"], p))),
      d = P.dice(n + 3),
      still = Array.from({ length: 150 }, () => {
        const rooms = Array.from(
          { length: 6 },
          () => ["engine", "kitchen", "gun", "beds", "workshop"][Math.floor(d() * 4.999)],
        );
        return R.stars(P.fixed(j, rooms, all[Math.floor(d() * all.length * 0.999)]));
      });
    ok(Math.max(...fire) < 2, j.id, "is won with everybody at the fire:", fire.join(""));
    /* where a crowd stands above the line, whoever drives well but doesn't care about it gets home with three stars less than half of the time */
    if (j.line.some((q) => q.what === "above")) {
      const blind = all.flatMap((p) => STYLES.map((y) => R.stars(P.ride(j, { ...y, noabove: true }, [], p))));
      ok(
        part(blind, (r) => r === 3) <= 0.45,
        j.id,
        "makes no difference to whoever forgets the footbridges:",
        part(blind, (r) => r === 3),
      );
    }
    ok(
      part(still, (r) => r > 1) <= 0.06,
      j.id,
      "is won by never touching anybody again:",
      part(still, (r) => r > 1),
    );
  }
  if (table)
    console.log(
      `${Math.floor(n / 3) + 1}-${(n % 3) + 1} ${j.id.padEnd(9)} best for each choice ${best.join("")}, taking their time ${Math.round(part(calm, (r) => r > 0) * 100)}% arrive and ${Math.round(part(calm, (r) => r > 1) * 100)}% with everybody, nobody sent ${lazy}, anywhere ${Math.round(any * 100)}%`,
    );
}
ok(cards.length === known.size, "cards that no journey shows:", cards.filter((k) => !known.has(k)).join());
if (bad) {
  console.log(`the-last-train: ${bad} things are wrong`);
  process.exit(1);
}
