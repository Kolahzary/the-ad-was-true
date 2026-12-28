// Simulated porters work every night: a careful one gets everybody to sleep, a hasty one loses guests.
const { NIGHTS, BUILDS, longNight } = await import("./src/nights.ts"),
  R = await import("./src/rules.ts"),
  P = await import("./src/players.ts");
let bad = 0;
const ok = (c, ...t) => {
    if (c) return;
    bad++;
    console.log("FAIL", ...t);
  },
  all = BUILDS.map((b) => b.id);

/* ---------- the house ---------- */
const guest = (who, needs, more) => ({ who, at: 0.1, needs, ...more }),
  night = (plans, more) => ({ id: "t", name: "", text: "", dirty: 0, plans, after: "", ...more });
/** Go through a row of taps, and answer the question at the desk with room n. */
const work = (n, s, taps, sec = 60, room = 0) => {
  const seen = [];
  for (const t of taps) R.go(s, t, true);
  for (let i = 0; i < sec * 30 && !s.over; i++) {
    if (s.asks >= 0) R.give(s, room);
    R.step(s, n);
    seen.push(...s.events.splice(0));
  }
  return seen;
};
{
  const n = night([guest("tourist", [["towel", 1]])]),
    s = R.begin(n);
  work(n, s, [], 4);
  ok(s.guests[0].is === "desk", "nobody at the desk");
  const e = work(n, s, ["desk", "towel", "room0"], 25);
  ok(e.some((q) => q.is === "serve" && q.need === "towel") && s.over === "done" && s.coins > 0, "no towel", s.over);
  ok(R.starsFor(s) === 3 && !s.porter.hold.length, "no three stars for a good night");
}
{
  /* time stands still while a room is chosen, and only a made and empty one can be given */
  const n = night([guest("tourist", []), guest("granny", [])], { dirty: 1 }),
    s = R.begin(n);
  work(n, s, [], 4);
  R.go(s, "desk");
  for (let i = 0; i < 90 && s.asks < 0; i++) R.step(s, n);
  R.later(s);
  for (let i = 0; i < 60; i++) R.step(s, n);
  ok(s.asks < 0 && s.guests[0].is === "desk", "asks again at once");
  R.go(s, "desk");
  for (let i = 0; i < 90 && s.asks < 0; i++) R.step(s, n);
  const t = s.t;
  R.step(s, n);
  ok(s.asks >= 0 && s.t === t, "time runs while one chooses");
  ok(!R.give(s, 1) && R.give(s, 3), "gives a room that isn't made");
  work(n, s, [], 2, 3);
  ok(s.guests[1].is === "desk" || s.asks >= 0 || s.guests[1].room !== 3, "two in one room");
}
{
  /* the wrong room makes people sad, and the sad wait less long */
  const at = (who, rooms, builds = []) => {
    const n = night(rooms.map((q) => guest(q[0], []))),
      s = R.begin(n, builds);
    rooms.forEach(([, r], i) => {
      s.asks = i;
      R.give(s, r);
    });
    return s.guests[who].sad;
  };
  ok(at(0, [["granny", 2]]) && !at(0, [["granny", 1]]), "granny and the stairs");
  ok(at(0, [["star", 0]]) && !at(0, [["star", 3]]), "the film star and the view");
  ok(at(0, [["star", 3]], ["attic"]) && !at(0, [["star", 5]], ["attic"]), "with an attic the top is the attic");
  ok(
    at(0, [
      ["quiet", 0],
      ["music", 1],
    ]) &&
      at(1, [
        ["music", 0],
        ["quiet", 2],
      ]),
    "nobody hears the trumpet",
  );
  ok(
    !at(0, [
      ["quiet", 0],
      ["music", 3],
    ]) &&
      !at(
        0,
        [
          ["quiet", 0],
          ["music", 1],
        ],
        ["wool"],
      ),
    "hears it too far away",
  );
}
{
  /* a bed is made with one set of sheets and one free hand */
  const n = night([guest("tourist", [], { at: 500 })], { dirty: 1 }),
    s = R.begin(n);
  work(n, s, ["sheets", "room1", "dirty"], 25);
  ok(s.rooms[1].bed === "clean" && !s.porter.hold.length, "the bed isn't made", s.rooms[1].bed, s.porter.hold.join());
  const q = R.begin(n, ["chute"]);
  work(n, q, ["sheets", "room1"], 20);
  ok(q.rooms[1].bed === "clean" && !q.porter.hold.length, "the chute does nothing");
}
{
  /* two hands, three with a tray, and what isn't needed can go back */
  const n = night([guest("tourist", [], { at: 500 })]),
    s = R.begin(n);
  const e = work(n, s, ["towel", "towel", "sheets"], 12);
  ok(s.porter.hold.join() === "towel,towel" && e.some((q) => q.is === "hands"), "carries", s.porter.hold.join());
  work(n, s, ["towel", "towel"], 8);
  const left = s.porter.hold.length;
  ok(left < 3, "more than two hands");
  const q = R.begin(n, ["trolley"]);
  work(n, q, ["towel", "towel", "sheets"], 12);
  ok(q.porter.hold.length === 3, "no tray");
  const c = R.begin(n);
  work(n, c, ["tea", "tea", "tea"], 30);
  ok(c.porter.hold.length <= 2 && c.pots.tea.ready + c.porter.hold.length >= 2, "the kettle makes two cups");
}
{
  /* no light, no stove: and nobody waits there for ever */
  const n = night([guest("tourist", [], { at: 500 })], { dark: [1] }),
    s = R.begin(n);
  work(n, s, ["tea"], 20);
  ok(s.dark && !s.plan.length && !s.porter.hold.length, "waits at a cold stove");
  work(n, s, ["fuse", "tea"], 25);
  ok(!s.dark && s.porter.hold[0] === "tea", "no light after the fuse");
}
{
  /* water comes through the ceiling, and the mop stops it */
  const n = night([guest("tourist", [["flood", 1]]), guest("hurry", [])]),
    s = R.begin(n);
  s.asks = 0;
  R.give(s, 2);
  s.asks = 1;
  R.give(s, 0);
  const e = work(n, s, [], 45);
  ok(e.filter((q) => q.is === "wish" && q.need === "flood").length === 2, "the ceiling holds");
  work(n, s, ["mop", "room2", "room0"], 30);
  ok(!s.rooms[2].wet && !s.rooms[0].wet, "still wet");
}
{
  /* forgotten twice: out. Three gone: over. */
  const n = night([guest("hurry", []), guest("star", []), guest("quiet", []), guest("granny", [])]),
    s = R.begin(n),
    e = work(n, s, [], 200);
  ok(s.over === "lost" && s.left === R.LOST && R.starsFor(s) === 0, "nobody leaves", s.over, s.left);
  ok(e.filter((q) => q.is === "forgot").length >= 6, "leaves at the first mistake");
}
/* ---------- the week ---------- */
for (const n of NIGHTS)
  for (const attic of [false, true]) {
    /* never more guests than beds, counting those who go early */
    const plans = n.plans.filter((p) => attic || !p.attic);
    let beds = attic ? 6 : 4,
      out = plans.filter((p) => p.leaves !== undefined).length;
    ok(plans.length <= beds + out, n.id, "has no bed for everybody", plans.length, beds, out);
    ok(
      plans.every((p, i) => !i || p.at >= plans[i - 1].at),
      n.id,
      "guests are out of order",
    );
    for (const p of plans)
      ok(
        p.needs.every((q, i) => q[0] !== "case" || !i),
        n.id,
        "a case is not the first wish",
      );
  }
/** What a porter does with the money: whatever they like best, as long as it lasts. */
const week = (head, order, seed) => {
  let purse = 0;
  const built = [],
    got = [];
  for (const n of NIGHTS) {
    let s,
      tries = 0;
    do s = P.play(n, built, { ...head, seed: seed * 7919 + tries * 104729 + n.plans.length }, undefined, tries).s;
    while (s.over !== "done" && ++tries < 9);
    got.push({ id: n.id, tries, stars: R.starsFor(s), t: s.t, coins: s.coins, forgot: s.forgot });
    purse += s.coins;
    for (const id of order) {
      const b = BUILDS.find((q) => q.id === id);
      if (!built.includes(id) && b.price <= purse) {
        built.push(id);
        purse -= b.price;
      }
    }
  }
  return { got, built };
};
let r = 11;
const luck = () => (r = (r * 48271) % 2147483647) / 2147483647,
  mix = () => {
    const a = [...all],
      o = [];
    while (a.length) o.push(a.splice(Math.floor(luck() * a.length), 1)[0]);
    return o;
  },
  sum = {},
  WEEKS = 40;
for (const [name, head] of Object.entries({ good: P.GOOD, slow: P.SLOW, plain: P.PLAIN, blind: P.BLIND })) {
  const by = Object.fromEntries(NIGHTS.map((n) => [n.id, { first: 0, three: 0, t: 0, stuck: 0 }]));
  for (let i = 1; i <= WEEKS; i++)
    for (const q of week(head, mix(), i).got) {
      by[q.id].first += (q.tries === 0) / WEEKS;
      by[q.id].three += (q.stars === 3) / WEEKS;
      by[q.id].t += q.t / WEEKS;
      by[q.id].stuck += q.tries >= 9;
    }
  sum[name] = by;
  for (const n of NIGHTS) ok(!by[n.id].stuck, name, "never gets through", n.id);
  if (process.argv[2])
    console.log(
      name.padEnd(6),
      NIGHTS.map(
        (n) =>
          `${n.id} ${(by[n.id].first * 100).toFixed(0)}% 3*${(by[n.id].three * 100).toFixed(0)}% ${by[n.id].t.toFixed(0)}s`,
      ).join(" | "),
    );
}
for (const n of NIGHTS) {
  ok(sum.good[n.id].first >= 0.9, n.id, "is a wall for a careful porter", sum.good[n.id].first);
  ok(sum.good[n.id].three > 0.1, n.id, "has a third star that nobody gets", sum.good[n.id].three);
  ok(sum.good[n.id].t > 80 && sum.good[n.id].t < 330, n.id, "takes", sum.good[n.id].t);
}
for (const id of ["mon", "tue", "wed"])
  ok(sum.blind[id].first >= 0.85, id, "is too hard for the beginning", sum.blind[id].first);
ok(
  sum.blind.sun.first < 0.9 && sum.blind.sun.three < 0.15,
  "Sunday is no work",
  sum.blind.sun.first,
  sum.blind.sun.three,
);
for (const id of ["thu", "fri", "sat", "sun"])
  ok(sum.good[id].three > sum.blind[id].three + 0.1, id, "gives the third star to everybody", sum.blind[id].three);

/* ---------- the long night ---------- */
const served = (head, b) => {
  const a = [];
  for (let i = 1; i <= 16; i++) {
    const s = P.play(longNight(i * 77), b, { ...head, seed: i }).s;
    ok(s.over === "lost", "a long night that ends by itself", s.over);
    a.push(s.served);
  }
  return a.sort((x, y) => x - y)[8];
};
const good = served(P.GOOD, all),
  blind = served(P.BLIND, all);
ok(good > blind * 1.3 && good >= 12, "the long night doesn't tell good from bad", good, blind);
ok(JSON.stringify(longNight(5)) === JSON.stringify(longNight(5)), "the same number makes another night");

if (bad) process.exit(1);
console.log(
  `the-little-hotel ok: ${NIGHTS.length} nights, first try good ${NIGHTS.map((n) => Math.round(sum.good[n.id].first * 100)).join("/")}, hasty ${NIGHTS.map((n) => Math.round(sum.blind[n.id].first * 100)).join("/")} %, long night ${good} against ${blind} guests`,
);
