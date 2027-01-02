// Checks how gears turn, wins every level the way the bulb says, and counts what somebody gets who doesn't think.
// `node test.mjs table` prints every level.
import { advice, notYet } from "./src/bulb.ts";
import { begin, FOES, HEARTS, STEP, step } from "./src/fight.ts";
import { boardOf, chapters, gearsOf, keyOf, levels, sitting } from "./src/levels.ts";
import { allOf, board, fits, ROW, run } from "./src/rules.ts";
import { farmersIn, idle, running, trouble, whyLost } from "./src/words.ts";
import { always, fight, lazy, machines as search } from "./solver.mjs";

/* looked for once for every level, and asked for more often */
const known = new Map(),
  machines = (l) => known.get(l) ?? known.set(l, search(l)).get(l);
let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  table = process.argv[2] === "table",
  near = (a, b) => Math.abs(a - b) < 1e-6;
let seed = 7;
const random = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

/* how gears turn */
{
  const b = board(
      [".........", "........", ".........", ".c....1.", ".........", "........", "........."],
      [{ name: "bow" }],
      { small: 9, big: 3, double: 2 },
    ),
    of = (key) => run(b, gearsOf(b, key));
  ok(near(of("s5,3").speed[1], -1), "two small gears turn against each other");
  ok(near(of("b7,3").speed[1], -1 / 3), "a big gear is three times slower");
  ok(near(of("b7,3 s11,3").speed[2], 1), "what is in between doesn't matter for the speed");
  ok(near(of("d7,3 b11,3").speed[2], 1 / 9), "in by the big one, out by the little one: nine times slower");
  ok(near(of("b7,3 d11,3").speed[2], 1), "in by the little one: as quick as the crank");
  ok(near(of("b7,3 d11,3 s15,3").speed[3], -3), "and out by the big one: three times as quick");
  ok(of("s5,3 s4,2").stuck.length === 3, "three in a ring get stuck");
  ok(of("s5,3 s6,2 s6,4").stuck.length === 0, "a fork doesn't");
  ok(of("s5,3 s6,2 s5,1 s3,1 s2,2").stuck.length === 0, "six in a ring turn");
  ok(
    !fits(b, allOf(b, gearsOf(b, "b7,3")), { kind: "small", at: gearsOf(b, "s9,3")[0].at }),
    "no gear on top of another",
  );
  ok(/nothing else does\.$/.test(idle(b, of(""))), "an empty board: only the crank turns");
  ok(/nothing else does\. The gears/.test(idle(b, of("s9,3"), false)), "a gear far from the crank doesn't turn");
  ok(/^The gears have to reach/.test(idle(b, of("s5,3"))), "a gear at the crank turns, so nobody says nothing does");
  ok(!fits(b, allOf(b, []), gearsOf(b, "b2,0")[0] ?? { kind: "big", at: 0 }), "a big gear stays on the board");
  const strap = board([".........", ".c.a.a..", "........."], [], { small: 9 }),
    turns = run(strap, gearsOf(strap, "s5,1 s13,1"));
  ok(
    strap.belts.length === 1 && near(turns.speed[1], 1) && near(turns.speed[2], 1),
    "a belt turns both its wheels alike",
  );
  ok(near(turns.speed[4], -1), "and drives on from the far one");
  const far = board([".........", "........", "........", ".c.a.A..", ".........", "........", "........."], [], {
    small: 9,
  });
  ok(
    near(run(far, gearsOf(far, "s5,3 s15,3")).speed[4], -3),
    "in by the small one, out by the big one: three times as quick",
  );
  const round = run(strap, gearsOf(strap, "s5,1 s8,2 s10,2"));
  ok(round.stuck.length > 0 && /^Stuck! The belt/.test(trouble(strap, round)), "a ring with a belt in it");
  const two = board([".........", ".c....k."], [], { small: 9 }),
    row = run(two, gearsOf(two, "s5,1 s7,1 s9,1 s11,1"));
  ok(!row.stuck.length, "two cranks can help each other");
  const odd = board([".........", ".c...k.."], [], { small: 9 });
  ok(run(odd, gearsOf(odd, "s5,1 s7,1 s9,1")).stuck.length > 0, "two cranks against each other get stuck");
}
/* what happens in front of the gate */
{
  const alone = (kind, device, speed, x = 6) => {
    const f = begin([[kind, x]], [device]);
    let n = 0;
    while (!f.over && f.t < 60)
      for (const e of step(f, [device], [speed])) n += e.what === "arrow" || e.what === "blow" ? 1 : 0;
    return { ...f, n };
  };
  ok(
    alone("raider", "bow", 1).n === FOES.raider.hp && alone("raider", "bow", 1).over === "won",
    "two arrows for a raider",
  );
  ok(alone("shield", "bow", 3).over === "lost", "arrows bounce off a shield");
  ok(alone("shield", "hammer", 1).over === "lost", "a quick hammer is too weak for a shield");
  ok(alone("shield", "hammer", 1 / 3).hearts === HEARTS, "a slow one breaks it in time");
  ok(
    alone("giant", "hammer", 1 / 3).over === "lost" && alone("giant", "hammer", 1 / 9).over === "won",
    "a giant needs nine",
  );
  const door = (speed) => {
    const f = begin(
      [
        ["farmer", 3],
        ["raider", 14],
      ],
      ["door"],
    );
    while (!f.over && f.t < 60) step(f, ["door"], [f.t < 8 ? speed : speed && -speed]);
    return f;
  };
  ok(door(0).why === "farmer", "a shut door keeps the farmers out");
  ok(door(1 / 3).why === "gate", "a door that shuts again keeps the raiders out for a while");
}

ok(levels.length === 30 && chapters.every((c) => c.levels.length === 5), "six chapters with five levels");
ok(new Set(levels.map((l) => l.id)).size === 30 && new Set(levels.map((l) => l.name)).size === 30, "all different");
/* saves know the levels by their ids, and the list by their order: new ones only come after the old ones */
const OLD = "wind left rust hard both hole farmers giant quick nine uncle swap men shut last".split(" ");
ok(
  OLD.every((id, i) => levels[i].id === id),
  "the first fifteen levels are the old ones",
);
const HAND = 3.5;
for (const l of levels) {
  const b = boardOf(l),
    first = gearsOf(b, l.key),
    /* every machine after the first one, and from when on */
    parts = [l.then, l.later].filter(Boolean).map(([t, key]) => [t, gearsOf(b, key)]),
    second = parts[0]?.[1],
    a = run(b, first);
  for (const key of [l.key, l.then?.[1], l.later?.[1]].filter(Boolean))
    ok(key.split(" ").length === gearsOf(b, key).length, l.id, "the key names a peg that isn't there");
  for (const m of [first, ...parts.map((q) => q[1])]) {
    ok(
      m.every((g, i) =>
        fits(
          b,
          allOf(
            b,
            m.filter((_, k) => k !== i),
          ),
          g,
        ),
      ),
      l.id,
      "the key doesn't fit on the board",
    );
    for (const k of ["small", "big", "double"])
      ok(m.filter((g) => g.kind === k).length <= b.box[k], l.id, "the key needs more gears than there are", k);
    ok(!run(b, m).stuck.length && !run(b, m).heavy.length, l.id, "the key is stuck");
  }
  let many = 0;
  if (!second) {
    const f = fight(l, [[0, a.drive]]);
    ok(f.over === "won" && f.hearts === HEARTS, l.id, "the bulb doesn't win", f.over, f.why, f.hearts);
    ok(first.length <= l.few, l.id, "the bulb needs too many gears for the third star", first.length, l.few);
    const all = machines(l);
    many = all.length;
    ok(many > 1, l.id, "only one machine works");
    ok(Math.min(...all.map((m) => m.length)) <= l.few, l.id, "nobody can get the third star");
    /* a slow start costs nothing: the horde waits for the lever. But the machine may stand still once for a moment */
    const g = fight(l, [
      [0, a.drive],
      [4, a.drive.map(() => 0)],
      [5, a.drive],
    ]);
    ok(g.over === "won", l.id, "one second of standing still loses it");
  } else {
    /* from one machine to the next: every gear that is new takes a while, or one that only goes away */
    const all = [first, ...parts.map((q) => q[1])],
      drives = all.map((m) => run(b, m).drive),
      still = a.drive.map(() => 0),
      other = (m, o) => m.filter((g) => !o.some((q) => q.at === g.at && q.kind === g.kind)).length,
      hands = all.slice(1).map((m, i) => Math.max(other(m, all[i]), other(all[i], m))),
      at = parts.map((q) => q[0]),
      change = (at, each) =>
        fight(l, [
          [0, a.drive],
          ...at.flatMap((t, i) => [
            [t, still],
            [t + hands[i] * each, drives[i + 1]],
          ]),
        ]);
    drives.forEach((d, i) => ok(fight(l, [[0, d]]).over !== "won", l.id, "wins without a change: machine", i + 1));
    const best = Math.max(...[1.5, 2.5].map((each) => (change(at, each).over === "won" ? change(at, each).hearts : 0)));
    ok(best === HEARTS && change(at, HAND).over === "won", l.id, "a slow hand loses it", best);
    /* the old last level: see below */
    ok(
      l.id === "last" || Math.max(...all.map((m) => m.length)) <= l.few,
      l.id,
      "the bulb needs too many gears for the third star",
    );
    at.forEach((_, i) => {
      let wide = 0;
      for (let t = 1; t < 60; t++) {
        const now = at.with(i, t);
        if ((now[i - 1] ?? 0) < t && t < (now[i + 1] ?? 99)) wide += change(now, HAND).over === "won";
      }
      ok(wide >= 5, l.id, "there is no time for change", i + 1, wide);
    });
    /* whoever follows the bulb a little early or late, with a quick hand or a slow one, never loses */
    if (!OLD.includes(l.id))
      for (const t of [-2, -1, 0, 1, 2, 3])
        for (const each of [0.5, 1, 1.7, 2.6, HAND]) {
          const f = change(
            at.map((x) => x + t),
            each,
          );
          ok(f.over === "won", l.id, "the bulb's way is lost, changed", t, "s off, with", each, "s a gear:", f.why);
        }
    if (OLD.includes(l.id)) ok(!always(l), l.id, "it can be won without a change", always(l));
    else ok(!machines(l).length, l.id, "a machine wins without a change");
  }
  const anywhere = lazy(l, { touch: false }, 400, random),
    chain = lazy(l, { touch: true }, 400, random),
    lucky = lazy(l, { touch: true, stop: true }, 400, random);
  ok(anywhere.won < 0.05, l.id, "gears anywhere win", anywhere.won);
  ok(chain.won < 0.1, l.id, "all gears in a row win", chain.won);
  ok(lucky.won < 0.13, l.id, "luck wins", lucky.won);
  /* the same machine, the same end, whatever else the computer does */
  ok(near(fight(l, [[0, a.drive]]).t, fight(l, [[0, a.drive]]).t), l.id, "not the same twice");
  if (table)
    console.log(
      l.id.padEnd(8),
      `${many || "-"} machines`.padEnd(14),
      `anywhere ${(anywhere.won * 100).toFixed(1)}%`.padEnd(15),
      `chain ${(chain.won * 100).toFixed(1)}%, stuck ${(chain.stuck * 100).toFixed(0)}%`.padEnd(25),
      `until it wins ${(lucky.won * 100).toFixed(1)}%`,
    );
}
/* whoever does what the bulb says, one gear after the other, wins, whenever they ask, from the first moment at which it speaks of the next
   machine to three seconds after the one that the level names. Before that it says whom it waits for, and that is true */
{
  /** late: how long somebody waits with every change, each: seconds for a gear, all: takes all the marked ones away at once */
  const follow = (l, late, each, all) => {
    const b = boardOf(l),
      dev = l.ends.map((e) => e.name),
      f = begin(l.foes, dev),
      since = [];
    let mine = gearsOf(b, l.key),
      drive = run(b, mine).drive,
      ready = 0;
    /* ten times a second somebody looks at the bulb */
    while (!f.over && f.t < 90) {
      for (let n = 0; n < 6; n++) step(f, dev, drive);
      const a = advice(l, b, mine, f),
        idle = !a.next && !a.away.length;
      if (a.nth) since[a.nth] ??= f.t;
      if (idle || f.t < since[a.nth] + late[a.nth - 1] - 1e-6) {
        ready = 0;
        continue;
      }
      ready += STEP * 6;
      if (ready < each - 1e-6) continue;
      ready = 0;
      mine = a.next ? [...mine, a.next] : mine.filter((g) => !(all ? a.away : a.away.slice(0, 1)).includes(g));
      drive = run(b, mine).drive;
    }
    return { f, since };
  };
  for (const l of levels.filter((q) => q.then)) {
    const { since } = follow(l, [0, 0], 1, false),
      moments = [l.then, l.later].filter(Boolean).map((q) => q[0]);
    ok(since.length === moments.length + 1, l.id, "the bulb never speaks of a machine", since.length - 1);
    moments.forEach((at, i) => {
      ok(since[i + 1] <= at + 0.2, l.id, "the bulb speaks too late of change", i + 1, since[i + 1]);
      for (let late = 0; since[i + 1] + late <= at + 3; late++)
        for (const each of [0.3, 0.6, 1, 1.5, 2])
          for (const all of [false, true]) {
            const wait = [0, 0].with(i, late),
              { f } = follow(l, wait, each, all);
            ok(
              f.over === "won",
              l.id,
              "does what the bulb says and loses",
              f.why,
              `change ${i + 1}, ${late} s late, ${each} s a gear`,
            );
          }
    });
    const b = boardOf(l),
      f = begin(
        l.foes,
        l.ends.map((e) => e.name),
      ),
      mine = gearsOf(b, l.key),
      { drive } = run(b, mine),
      said = new Set();
    for (let a; !(a = advice(l, b, mine, f)).nth && !f.over;) {
      ok(!a.next && !a.away.length, l.id, "wants something else before the first change", f.t);
      said.add(notYet(l, 0, f));
      step(
        f,
        l.ends.map((e) => e.name),
        drive,
      );
    }
    ok(said.size && [...said].every((q) => /^Not yet\. First .+ (come in|go down)\. /.test(q)), l.id, "says", ...said);
    if (table)
      console.log(l.id.padEnd(8), `the bulb speaks at ${since.slice(1).map((t) => t.toFixed(1))}`, [...said].join(" "));
  }
  /* before the lever it is always about the first machine */
  for (const l of levels) {
    const b = boardOf(l),
      mine = [];
    for (let n = 0; n < 20; n++) {
      const a = advice(l, b, mine, null);
      ok(!a.nth && !a.away.length, l.id, "an empty board", a);
      if (!a.next) break;
      mine.push(a.next);
    }
    ok(keyOf(b, mine) === l.key, l.id, "the bulb builds", keyOf(b, mine));
  }
}
/* whoever has put gears of their own on the board and then does what the bulb says: nothing that turned gets stuck on the way, a machine that is
   stuck already is freed before anything else, and in the end it is the machine that wins. In front of the lever, and with the last machine of a fight */
{
  let asked = 0,
    freed = 0;
  const dead = (b, mine) => {
    const r = run(b, mine);
    return r.stuck.length > 0 || r.heavy.length > 0;
  };
  for (const l of levels)
    for (const late of l.then ? [false, true] : [false]) {
      const b = boardOf(l),
        f = late ? { t: 99, all: [] } : null,
        sorted = (list) => keyOf(b, list).split(" ").sort().join(" "),
        goal = sorted(gearsOf(b, (late && (l.later ?? l.then)?.[1]) || l.key));
      for (const many of [1, 2, 3])
        for (let n = 0; n < 60; n++) {
          let mine = late ? gearsOf(b, l.key) : [];
          const kinds = Object.keys(b.box).filter((k) => b.box[k]);
          for (let put = 0, tries = 0; put < many && tries < 200; tries++) {
            const g = { kind: kinds[Math.floor(random() * kinds.length)], at: Math.floor(random() * b.pegs.length) };
            if (mine.filter((q) => q.kind === g.kind).length >= b.box[g.kind] || !fits(b, allOf(b, mine), g)) continue;
            mine.push(g);
            put++;
          }
          const own = keyOf(b, mine);
          let was = dead(b, mine),
            steps = 0;
          if (was) freed++;
          for (let a; (a = advice(l, b, mine, f)).next || a.away.length; steps++) {
            if (steps > 60) break;
            ok(!was || !a.next, l.id, "the bulb goes on with a stuck machine", own);
            ok(!a.next || fits(b, allOf(b, mine), a.next), l.id, "the bulb's gear doesn't fit", own);
            ok(a.next || a.away.every((g) => mine.includes(g)), l.id, "the bulb takes away what isn't there", own);
            mine = a.next ? [...mine, a.next] : mine.filter((g) => g !== a.away[0]);
            const now = dead(b, mine);
            ok(was || !now, l.id, "the bulb makes the machine stuck", own);
            was = now;
          }
          asked++;
          ok(steps <= 60 && sorted(mine) === goal, l.id, "the bulb ends with", keyOf(b, mine), "after", own);
        }
    }
  ok(freed > 50, "too few of them begin stuck to say anything", freed);
  if (table) console.log(`${asked} boards with gears of one's own, ${freed} of them stuck before the bulb is asked`);
}
/* the last one of the third chapter with nine gears: two of them move */
{
  const l = levels.find((q) => q.id === "last"),
    b = boardOf(l),
    one = run(b, gearsOf(b, "s7,5 s6,4 s4,4 b2,2 s6,2 s8,2 s10,2 b14,2 s3,5")),
    two = run(b, gearsOf(b, "s6,6 s4,6 s4,4 b2,2 s6,2 s8,2 s10,2 b14,2 s3,5")),
    f = fight(l, [
      [0, one.drive],
      [9, one.drive.map(() => 0)],
      [14, two.drive],
    ]);
  ok(
    l.few === 9 && f.over === "won" && f.hearts === HEARTS,
    "the third star of the last level",
    f.over,
    f.why,
    f.hearts,
  );
}
/* a machine that was left in the middle comes back, and one that doesn't fit is no trouble */
for (const l of levels) {
  const b = boardOf(l);
  for (const key of [l.key, l.then?.[1] ?? "", l.later?.[1] ?? "", l.key.split(" ").slice(0, 2).join(" "), ""]) {
    ok(keyOf(b, sitting(b, key)) === key, l.id, "saved", key, "and got", keyOf(b, sitting(b, key)));
    ok(key.length < 100, l.id, "too long for a progress code");
  }
  const twice = l.key.split(" ")[0];
  for (const odd of [`${twice} ${twice}`, "d0,0", "nonsense", 7, null, {}, Array(30).fill(l.key).join(" ")])
    ok(!sitting(b, odd).length, l.id, "opens", odd);
}
/* no level is won by the machines of another one. Only 1-1 and 1-2 are the same board, and there the direction is the point */
{
  const still = levels.filter((l) => !l.then),
    name = (b, m) =>
      m.map((q) => `${q.kind[0]}${Math.round(b.pegs[q.at].x - 1)},${Math.round((b.pegs[q.at].y - 1) / ROW)}`).join(" ");
  for (const l of still) {
    const all = machines(l).map((m) => name(boardOf(l), m));
    for (const o of still) {
      if (o === l || [l.id, o.id].sort().join() === "left,wind") continue;
      const b = boardOf(o),
        has = Object.values(o.box).reduce((x, y) => x + y, 0),
        won = all.filter((key) => {
          const m = gearsOf(b, key);
          return (
            m.length === key.split(" ").length &&
            m.length <= has &&
            m.every((g) => m.filter((q) => q.kind === g.kind).length <= b.box[g.kind]) &&
            m.every((g, i) =>
              fits(
                b,
                allOf(
                  b,
                  m.filter((_, k) => k !== i),
                ),
                g,
              ),
            ) &&
            fight(o, [[0, run(b, m).drive]]).over === "won"
          );
        }).length;
      ok(won <= all.length / 10, `${won} of ${all.length} machines of`, l.id, "also win", o.id);
    }
  }
}
/* what is said fits what turns, also after a change in the fight */
{
  const l = levels.find((q) => q.id === "last"),
    b = boardOf(l),
    all = gearsOf(b, l.then[1]),
    says = (m) => running(l, b, run(b, m)),
    r = run(b, all);
  ok(says(all) === "It runs! And you can still move gears.", "a machine that turns everything:", says(all));
  const without = running(l, b, { ...r, ends: ["still", "good", "good"] });
  ok(/nothing moves the hammer\..*still move gears/.test(without), "a hammer without a gear:", without);
  const wrong = says(gearsOf(b, l.key));
  ok(/the bow turns the wrong way\..*still move gears/.test(wrong), "a bow that turns the wrong way:", wrong);
  ok(
    /^Stuck!/.test(says(gearsOf(b, "s7,5 s6,6 s6,4 s5,5"))),
    "three in a ring:",
    says(gearsOf(b, "s7,5 s6,6 s6,4 s5,5")),
  );
  ok(
    levels.every((l) => /farmer/.test(farmersIn(l)) === l.foes.some((q) => q[0] === "farmer")),
    "who came in isn't said",
  );
  const calm = { speed: [], stuck: [], heavy: [], ends: [], drive: [] };
  for (const l of levels) {
    const b = boardOf(l);
    if (b.ends.some((e) => e.name === "bow")) continue;
    for (const kind of new Set(l.foes.map((q) => q[0]))) {
      const w = whyLost(b, calm, { why: "gate", all: [{ kind, x: 0, hp: 1, gone: -1, in: false, wait: 0 }] });
      ok(!/arrow|bow/i.test(w), l.id, "speaks of arrows without a bow:", w);
    }
  }
}
ok(STEP === 1 / 60, "the clock");
if (bad) process.exit(1);
console.log("The gears at the gate: 30 levels");
