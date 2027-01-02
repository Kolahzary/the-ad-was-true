// Simulated porters work every night: a careful one gets everybody to sleep, a hasty one loses guests.
const { NIGHTS, WEEK, BUILDS, longNight } = await import("./src/nights.ts"),
  { MORE } = await import("./src/more.ts"),
  { SWAN } = await import("./src/swan.ts"),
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
  /* a thing taken by mistake: one tap after another, and both hands are free again. And nobody has to know whether it is wanted */
  const calm = (more) => night([guest("tourist", [], { at: 500 })], more),
    taps = (s, n, id, k) =>
      Array.from({ length: k }, () => {
        work(n, s, [id], id === "tea" || id === "milk" ? 9 : 5);
        return s.porter.hold.filter((q) => q === id).length;
      }).join("");
  for (const id of ["towel", "sheets", "tea", "milk"]) {
    const n = calm();
    ok(taps(R.begin(n), n, id, 4) === "1010", id, "nobody wants can't go back", taps(R.begin(n), n, id, 4));
    const two = R.begin(n);
    /* the kettle and the pot need their time: there he has two already */
    if (id === "tea" || id === "milk") two.porter.hold = [id, id];
    else work(n, two, [id, id], 15);
    ok(two.porter.hold.join() === `${id},${id}`, "two taps before he is there are two", two.porter.hold.join());
    ok(taps(two, n, id, 3) === "101", id, "two of them don't go back", two.porter.hold.join());
  }
  /* an unmade bed wants sheets: a second one can be taken, and then they all go back */
  for (const [builds, says] of [
    [[], "121012"],
    [["trolley"], "123210"],
  ]) {
    const n = calm({ dirty: 3 });
    ok(taps(R.begin(n, builds), n, "sheets", 6) === says, "sheets go", taps(R.begin(n, builds), n, "sheets", 6));
  }
  /* something else in the other hand */
  const n = calm({ dirty: 2 }),
    s = R.begin(n);
  work(n, s, ["mop", "sheets"], 9);
  ok(taps(s, n, "sheets", 1) === "0" && s.porter.hold.join() === "mop", "with the mop in the other hand");
  /* what everybody will want in a moment is not too much */
  const q = R.begin(n);
  q.soon = "towel";
  ok(R.wants(q, "towel") > 3 && R.wants(R.begin(n), "towel") === 0 && R.wants(q, "sheets") === 2, "who wants what");
  /* two clean sheets and no free hand: one goes back, and then the bed gets made */
  const b = R.begin(n),
    e = work(n, b, ["sheets", "sheets", "room1", "room2"], 30);
  ok(e.some((q) => q.is === "hands") && b.rooms[1].bed === "used", "two sheets, and nobody says he needs a hand");
  work(n, b, ["sheets", "room1"], 30);
  ok(b.rooms[1].bed === "clean", "the bed isn't made after one went back", b.rooms[1].bed, b.porter.hold.join());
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
/* ---------- taps as fast as one likes ---------- */
/** One guest in this room, and these taps at once. */
const quick = (who, need, room, taps, builds, sec = 30) => {
  const n = night([guest(who, [need]), guest("tourist", [], { at: 400 })]),
    s = R.begin(n, builds);
  s.asks = 0;
  R.give(s, room);
  R.step(s, n);
  if (need[0] !== "case") work(n, s, [], 10);
  return { s, e: work(n, s, taps, sec) };
};
for (const builds of [[], ["shoes"], ["shoes", "kettle", "trolley"], all])
  for (const room of [0, 1, 2, 3]) {
    /* the porter is upstairs before the guest, and waits there with the case */
    const c = quick("tourist", ["case", 0], room, ["desk", "room" + room], builds);
    ok(
      c.e.some((q) => q.is === "serve" && q.need === "case") && !c.s.porter.hold.length && !c.s.plan.length,
      "keeps the case in his hand",
      room,
      builds.join(),
    );
    /* and he doesn't go up without the milk or the tea */
    for (const need of ["milk", "tea"]) {
      const m = quick("family", [need, 0], room, [need, "room" + room], builds);
      ok(
        m.e.some((q) => q.is === "serve" && q.need === need) && !m.s.porter.hold.length,
        "goes up without the " + need,
        room,
        builds.join(),
      );
    }
  }
{
  /* he waits only for those who want it: everybody else comes first */
  const q = quick("tourist", ["towel", 0], 0, ["tea", "room1"], [], 3);
  ok(!q.s.plan.includes("tea") && !q.s.porter.hold.length, "waits at the stove for nobody");
  /* one tap for every hand, and one more takes them back */
  const taps = (builds, id) => {
    const s = R.begin(night([guest("tourist", [], { at: 400 })]), builds);
    let n = 0;
    while (!R.enough(s, id) && n < 9) (R.go(s, id, true), n++);
    return n;
  };
  ok(taps([], "towel") === 2 && taps(["trolley"], "towel") === 3, "as many towels as hands");
  ok(taps(["trolley"], "room1") === 1 && taps([], "desk") === 1 && taps([], "dirty") === 1, "twice to the same room");
}
/* ---------- the week ---------- */
for (const n of NIGHTS)
  for (const attic of [false, true]) {
    /* never more guests than beds, counting those who go early */
    const plans = n.plans.filter((p) => attic || !p.attic);
    let beds = attic ? 6 : 4,
      out = plans.filter((p) => p.leaves !== undefined).length;
    /* whoever sleeps at the Swan needs no bed, unless they come back */
    if (n.swan && n.swan.back === undefined) {
      ok(plans.length > beds + out, n.id, "doesn't need the Swan", plans.length, beds, out);
      beds += n.swan.beds;
    }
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
/* ---------- the guest book ---------- */
/** Gives these rooms, one after another, and lets time pass. */
const rooms = (n, builds, list, sec = 30) => {
  const s = R.begin(n, builds),
    seen = [];
  for (const [who, room] of list) {
    s.asks = who;
    R.give(s, room);
  }
  for (let i = 0; i < sec * 30 && !s.over; i++) {
    R.step(s, n);
    seen.push(...s.events.splice(0));
  }
  return { s, seen };
};
{
  /* a wrong room: back down to the desk, the bed is used, and it counts like being forgotten */
  const n = night([guest("granny", []), guest("tourist", [], { at: 400 })], { book: true }),
    { s, seen } = rooms(n, [], [[0, 2]], 25),
    d = seen.find((q) => q.is === "down");
  ok(d?.why === "too many stairs", "nobody comes back down", d?.why);
  ok(s.guests[0].is === "desk" && s.guests[0].hearts === 1 && s.back === 1 && !s.forgot, "not at the desk again");
  ok(s.rooms[2].bed === "used" && s.rooms[2].guest === -1, "the bed is still made");
  s.asks = 0;
  R.give(s, 3);
  for (let i = 0; i < 20 * 30; i++) R.step(s, n);
  ok(s.left === 1 && s.guests[0].hearts === 0, "stays after a second wrong room", s.left);
  /* the right one, and nights without the book */
  ok(!rooms(n, [], [[0, 1]]).s.back, "comes down from the right room");
  ok(!rooms({ ...n, book: false }, [], [[0, 2]]).s.back, "comes down without the guest book");
}
{
  /* the quiet one goes when the trumpet has moved in next door, wherever that is, and thick walls help */
  const n = night([guest("quiet", []), guest("music", []), guest("tourist", [], { at: 400 })], { book: true }),
    down = (a, b, builds) =>
      rooms(n, builds ?? [], [
        [0, a],
        [1, b],
      ]).seen.filter((q) => q.is === "down");
  ok(down(0, 1)[0]?.guest === 0 && down(0, 2)[0]?.why === "too loud", "sleeps next to a trumpet");
  ok(!down(0, 3).length && !down(0, 1, ["wool"]).length, "hears it too far away in the guest book");
}
{
  /* the case that wasn't fetched yet comes down too, and goes up again */
  const n = night([guest("star", [["case", 0]]), guest("tourist", [], { at: 400 })], { book: true }),
    { s } = rooms(n, [], [[0, 0]], 25);
  ok(!R.casesHere(s) && !s.guests[0].wishes.length, "a case for nobody");
  s.asks = 0;
  R.give(s, 3);
  for (let i = 0; i < 6; i++) R.step(s, n);
  ok(R.casesHere(s) === 1, "the case is lost");
}
{
  /* painters: no room until they are done */
  const n = night([guest("tourist", [], { at: 400 })], {
      shut: [
        [1, 5],
        [5, 9],
      ],
    }),
    s = R.begin(n);
  ok(s.rooms[1].shut === 5 && !R.free(s).some((q) => q.n === 1), "a room with wet paint is free");
  const e = work(n, s, ["room1"], 6);
  ok(R.free(s).length === 4 && e.some((q) => q.is === "open" && q.room === 1), "the paint never dries");
}
{
  /* it strikes: everybody who has a room, or every pipe on the top floor, and one hears of it before */
  const n = night([guest("tourist", []), guest("granny", [])], { strike: [{ at: 40, need: "tea", soon: "" }] }),
    { s, seen } = rooms(
      n,
      [],
      [
        [0, 2],
        [1, 0],
      ],
      39.5,
    );
  ok(!s.over && s.soon === "tea" && !seen.some((q) => q.is === "wish"), "the night is over before it strikes", s.over);
  for (let i = 0; i < 30; i++) R.step(s, n);
  ok(s.guests.every((g) => g.wishes[0]?.need === "tea" && !g.asleep) && !s.soon, "not everybody wants tea");
  const f = rooms(
    { ...n, strike: [{ at: 20, need: "flood", soon: "" }] },
    [],
    [
      [0, 2],
      [1, 0],
    ],
    21,
  ).s;
  ok(f.rooms[2].wet && f.rooms[3].wet && !f.rooms[0].wet && !f.rooms[1].wet, "the wrong pipes burst");
  ok(!R.free(f).some((q) => q.n === 3), "a wet room is free");
}
/* ---------- the inn across the street ---------- */
{
  const n = night([guest("granny", [["tea", 2]]), guest("tourist", [], { at: 1 }), guest("star", [], { at: 30 })], {
      book: true,
      swan: { beds: 1, until: 20, back: 40 },
    }),
    until = (s, t) => {
      /* time stands still while somebody is asked */
      while (s.t < t && !s.over && s.asks < 0) R.step(s, n);
    };
  {
    /* one bed, and whoever is there comes back at midnight and wants what they always wanted */
    const s = R.begin(n);
    ok(!R.send(s), "sends nobody");
    until(s, 5);
    s.asks = 0;
    ok(R.swan(s) && R.send(s) && s.asks < 0 && s.sent.join() === "0" && !R.swan(s), "the Swan takes nobody");
    s.asks = 1;
    ok(!R.send(s) && R.give(s, 2), "two in one bed at the Swan");
    until(s, 30);
    ok(s.guests[0].is === "door" && !s.left && !s.forgot && !s.coins && !s.over, "isn't asleep at the Swan", s.over);
    until(s, 46);
    ok(s.guests[0].is === "desk" && !s.guests[0].away, "doesn't come back at midnight", s.guests[0].is);
    s.asks = 0;
    R.give(s, 0);
    until(s, 60);
    ok(s.guests[0].wishes[0]?.need === "tea", "wants nothing after the Swan");
  }
  {
    /* the lamp goes out by itself, and says so once */
    const s = R.begin(n);
    until(s, 25);
    s.asks = 0;
    ok(!R.swan(s) && !R.send(s), "goes to the Swan in the dark");
    ok(s.events.filter((e) => e.is === "lamp").length === 1, "the lamp goes out more than once, or never");
  }
  {
    /* all beds taken: one can still be asked, and sent */
    const s = R.begin(n);
    for (const r of s.rooms) r.bed = "used";
    until(s, 5);
    R.go(s, "desk");
    until(s, 7);
    ok(s.asks === 0 && R.send(s), "a full house can't send anybody to the Swan");
    /* without the Swan it stays as it was */
    const o = R.begin({ ...n, swan: undefined });
    for (const r of o.rooms) r.bed = "used";
    until(o, 5);
    R.go(o, "desk");
    until(o, 7);
    ok(o.asks < 0 && !R.swan(o), "asks for a room in a full house");
  }
}
/** What a porter does with the money: whatever they like best, as long as it lasts. */
const week = (head, order, seed) => {
  let purse = 0;
  const built = [],
    got = [];
  for (const n of WEEK) {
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
  const by = Object.fromEntries(WEEK.map((n) => [n.id, { first: 0, three: 0, t: 0, stuck: 0 }]));
  for (let i = 1; i <= WEEKS; i++)
    for (const q of week(head, mix(), i).got) {
      by[q.id].first += (q.tries === 0) / WEEKS;
      by[q.id].three += (q.stars === 3) / WEEKS;
      by[q.id].t += q.t / WEEKS;
      by[q.id].stuck += q.tries >= 9;
    }
  sum[name] = by;
  for (const n of WEEK) ok(!by[n.id].stuck, name, "never gets through", n.id);
  if (process.argv[2])
    console.log(
      name.padEnd(6),
      WEEK.map(
        (n) =>
          `${n.id} ${(by[n.id].first * 100).toFixed(0)}% 3*${(by[n.id].three * 100).toFixed(0)}% ${by[n.id].t.toFixed(0)}s`,
      ).join(" | "),
    );
}
for (const n of WEEK) {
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

/* ---------- the nights with the guest book ---------- */
ok(
  NIGHTS.length === 24 && NIGHTS.slice(7).every((n) => n.book) && WEEK.every((n) => !n.book),
  "which nights have the book",
);
ok(
  NIGHTS.every((n, i) => !!n.swan === i >= 18),
  "which nights have the Swan",
);
ok(new Set(NIGHTS.map((n) => n.id)).size === NIGHTS.length, "two nights with one name");
const KITS = [["shoes", "kettle", "trolley"], all.filter((b) => b !== "attic"), all.filter((b) => b !== "wool"), all],
  run = (n, kit, head, i, lost = 0) => P.play(n, kit, { ...head, seed: i * 7919 }, undefined, lost).s,
  BOOK = { ...P.GOOD, think: 0.8, book: true },
  EACH = 10;
for (const n of [...MORE, ...SWAN]) {
  const rate = (head, f) => {
      let k = 0;
      for (const kit of KITS) for (let i = 1; i <= EACH; i++) k += f(run(n, kit, head, i));
      return k / KITS.length / EACH;
    },
    three = (s) => R.starsFor(s) === 3,
    won = (s) => s.over === "done",
    planned = rate(BOOK, three);
  ok(rate(BOOK, won) >= 0.97, n.id, "is a wall for somebody who plans");
  ok(planned >= 0.75, n.id, "has a third star that planning doesn't give", planned);
  ok(rate({ ...P.SLOW, book: true }, won) >= 0.95, n.id, "is too hurried for a slow planner");
  /* only asking whether it is right for the one at the desk, and always the first free room */
  ok(rate({ ...BOOK, book: false, now: true }, three) < planned - 0.2, n.id, "needs no book");
  ok(rate({ ...BOOK, book: false, reads: false }, three) < 0.1, n.id, "gives three stars for the first free room");
  ok(rate(P.BLIND, three) < 0.3, n.id, "gives three stars to the hasty");
  /* nothing built at all: sooner or later everybody gets through */
  for (let i = 1; i <= 6; i++) {
    let lost = 0;
    while (run(n, [], BOOK, i + lost * 31, lost).over !== "done" && ++lost < 6);
    ok(lost < 4, n.id, "never ends well without anything built", lost);
  }
  /* and nobody who does nothing. While it says that something comes, something does come */
  const s = R.begin(n);
  let empty = 0;
  for (let i = 0; i < 30 * 900 && !s.over; i++) {
    R.step(s, n);
    empty += s.soon !== "" && n.strike?.[s.struck]?.need !== s.soon;
  }
  ok(!empty, n.id, "announces what never comes");
  ok(s.over === "lost", n.id, "is won by doing nothing");
}

/* ---------- the nights with the Swan: whatever is built, one has to look who comes ---------- */
for (const n of SWAN)
  for (const kit of [[], ...KITS]) {
    const three = (head, night = n) => {
        let k = 0;
        for (let i = 1; i <= EACH; i++) k += R.starsFor(run(night, kit, head, i)) === 3;
        return k / EACH;
      },
      what = [n.id, kit.length ? kit.join(" ") : "nothing built"],
      now = { ...BOOK, book: false, now: true };
    ok(three(BOOK) >= 0.9, ...what, "has a third star that planning doesn't give", three(BOOK));
    ok(three(now) <= 0.3, ...what, "needs no book", three(now));
    ok(three(P.GOOD) <= 0.1, ...what, "is won like a night of the first week", three(P.GOOD));
    /* never anybody to the Swan, the first one and then whatever fits, the first one and then the first free room */
    ok(three(BOOK, { ...n, swan: undefined }) <= 0.1, ...what, "needs no Swan");
    ok(
      three({ ...now, away: true }) <= 0.5,
      ...what,
      "gives three stars for sending the first one",
      three({ ...now, away: true }),
    );
    ok(
      !three({ ...BOOK, book: false, reads: false, away: true }),
      ...what,
      "gives three stars for the first free room",
    );
    /* whoever plans, but sends the first one: only right where the first one is the trumpet */
    ok(
      three({ ...BOOK, away: true }) >= 0.9 === (n.id === "first"),
      ...what,
      "the first one",
      three({ ...BOOK, away: true }),
    );
  }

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
  `the-little-hotel ok: ${NIGHTS.length} nights, first try good ${WEEK.map((n) => Math.round(sum.good[n.id].first * 100)).join("/")}, hasty ${WEEK.map((n) => Math.round(sum.blind[n.id].first * 100)).join("/")} %, long night ${good} against ${blind} guests`,
);
