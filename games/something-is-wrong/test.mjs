// Makes thousands of rooms. Rules that only look at the finished room must find exactly what was put in, and nothing in a normal one.
const R = await import("./src/rooms.ts"),
  V = await import("./src/levels.ts"),
  T = await import("./src/things.ts"),
  P = await import("./src/later.ts"),
  { C } = await import("./src/brush.ts");
let bad = 0;
const ok = (c, ...t) => {
  if (c) return;
  bad++;
  if (bad < 20) console.log("FAIL", ...t);
};
const ids = (p) => p.wrong.map((w) => w.id).sort();
/* what isn't the answer has to be possible: no wind comes in where flames stand up straight or a lamp hangs */
let calm = 0;
const still = (p, ...where) => {
  for (const q of p.rooms) {
    const air = q.things.some((t) => t.k === "hanging" || (t.k === "candles" && !t.st.out));
    if (!air) continue;
    calm++;
    ok(
      !q.things.some((t) => t.k === "window" && t.st.open),
      "an open window beside flames or a lamp",
      q.kind,
      ...where,
    );
  }
};
/* a normal room has nothing wrong in it */
let normal = 0;
for (const k of Object.keys(R.PLANS))
  for (let s = 1; s <= 400; s++, normal++) {
    const p = R.make([k], [], s);
    ok(p, "something is wrong in a normal room", k, s);
    if (p) still(p, "normal", s);
  }
for (let s = 1; s <= 200; s++, normal++)
  ok(R.make(["living", "kitchen", "bedroom", "hall"], [], s), "something is wrong in a normal house", s);
/* whoever looks closely must be right: the bear has his back to the mirror, so there one sees no face */
{
  globalThis.Path2D ??= class {};
  const faces = (items, mirror) => {
    let n = 0;
    const g = new Proxy({}, { get: (o, k) => o[k] ?? ((..._) => void (k === "fill" && o.fillStyle === C.ink && n++)) });
    T.KINDS.dresser.draw(g, { items, mirror, lit: false, litM: false, c: "#fff" }, {}, 0);
    return n;
  };
  const none = ["", "", ""],
    bear = ["", "bear", ""];
  ok(faces(bear, none) > faces(none, none), "the bear in front of the mirror has no face");
  ok(faces(none, bear) === faces(none, none), "the bear in the mirror looks at us");
}
/* every mistake can happen somewhere, is found, is explained, and is big enough */
const all = [...R.ALONE, ...R.TOGETHER],
  met = new Set(),
  look = (p, where) => {
    still(p, where);
    for (const w of p.wrong) {
      met.add(w.id);
      ok(w.why.length > 20 && w.why.length < 125, "says too little or too much", w.id, w.why);
      ok(/^[A-Z].*[.?]$/.test(w.why) && !/undefined|NaN/.test(w.why), "a strange reason", w.id, w.why);
      ok(w.at.length > 0, "is nowhere", w.id, where);
      for (const { room, box } of w.at) {
        const [x, y, a, b] = box;
        ok(room < p.rooms.length, "is in no room", w.id, where);
        /* what counts is the part inside the picture; 1 is one point on a phone 360 wide */
        const wide = Math.min(R.W, x + a) - Math.max(0, x),
          high = Math.min(R.H, y + b) - Math.max(0, y);
        ok(wide >= 43 && high >= 43, "too small for a finger", w.id, where, wide, high);
      }
    }
  };
for (const l of V.levels)
  for (let again = 0; again < 12; again++) {
    const p = V.pictureOf(l, again);
    look(p, `${l.id} ${again}`);
    if (!again) ok(ids(p).join() === [...l.wrongs].sort().join(), "not what the level says", l.id, ids(p));
    else if (!l.open) ok(p.wrong.length === l.wrongs.length, "another number after three wrong taps", l.id, again);
    const seen = l.time ? P.findAll(p.rooms, { places: l.rooms, ...l.time }) : R.check(p.rooms);
    ok(ids({ wrong: seen }).join() === ids(p).join(), "found something else", l.id);
  }
ok(!all.some((id) => !met.has(id)), "never happens", all.filter((id) => !met.has(id)).join());
/* losing a room changes it */
for (const l of V.levels.filter((q) => !q.open)) {
  const now = [0, 1, 2, 3, 4, 5].map((a) => ids(V.pictureOf(l, a)).join());
  ok(new Set(now).size > 2, "always the same mistake", l.id, now.join(" / "));
}
/* in the last chapter it really may be nothing, and it really may be something */
const last = V.chapters[3].levels.map((l) => V.pictureOf(l).wrong.length);
ok(
  last.filter((n) => !n).length >= 3 && last.filter((n) => n).length >= 3,
  "the last chapter can be guessed",
  last.join(),
);
/* the shadow, the clocks and the cats are fair: a rule for two things needs both to be seen */
for (const l of V.levels)
  for (const w of V.pictureOf(l).wrong)
    if (w.id === "clocks") {
      const n = V.pictureOf(l).rooms.flatMap((r) =>
        r.things.filter((t) => ["clock", "pendulum", "alarm"].includes(t.k)),
      );
      ok(n.length > 1, "one clock can't be wrong", l.id);
    }
/* the same place some time later */
const SPANS = ["minute", "hour", "night", "years", ""],
  spots = new Set();
let pairs = 0;
for (const place of Object.keys(P.PLACES))
  for (const span of SPANS)
    for (const times of [2, 3]) {
      /* the garden is only seen after ten years, and only the garden */
      if ((place === "decade") !== (span === "years") || (span === "years" && times > 2)) continue;
      if (["yard", "beach"].includes(place) && span === "night") continue;
      const spec = { places: [place], span, times };
      for (const id of ["", ...P.canBe(spec)])
        for (let s = 1; s <= 25; s++, pairs++) {
          const p = P.make(spec, id ? [id] : [], s);
          ok(p, "can't be made", place, span, times, id, s);
          if (!p) continue;
          look(p, `${place} ${span} ${times} ${id} ${s}`);
          if (id) spots.add(id);
          /* most of what has changed is fine: who taps every difference is mostly wrong */
          const news = p.rooms[0].things.filter((t, j) =>
            p.rooms.some((q) => JSON.stringify([q.things[j].x, q.things[j].st]) !== JSON.stringify([t.x, t.st])),
          );
          ok(news.length >= 4, "too little has changed", place, span, times, id, s, news.length);
          /* nobody says which came first, but there is only one way to put them in order */
          if (!span) {
            const f = P.first(p.rooms);
            ok(f && f.order.join() === p.order.join(), "the order can't be told", place, times, id, s);
            ok(f.liars.length === (id ? 1 : 0), "more than one thing lies", place, times, id, s);
          }
          /* one tap, one answer: every thing that is fine says why when it is tapped */
          for (let i = 0; i < p.rooms.length; i++)
            p.rooms[i].things.forEach((t, j) => {
              const said = P.fineOf(p, i, j);
              ok(!said || (said.length > 10 && said.length < 80), "a strange excuse", t.k, said);
            });
        }
    }
ok(spots.size > 30, "too few kinds of mistakes in time", spots.size);
ok(calm > 1000, "hardly any room with candles was looked at", calm);
/* no text about a thing that has no name */
for (const [k, q] of Object.entries(T.KINDS)) ok(q.name, "has no name", k);
/* the day and the night */
const days = new Set();
for (let d = 20800; d < 21100; d++) {
  const { pic } = V.todayOf(d * 10);
  ok(pic.wrong.length === 4 && pic.rooms.length === 2, "today is odd", d);
  look(pic, `day ${d}`);
  days.add(ids(pic).join());
  if (d < 20820) ok(ids(V.todayOf(d * 10).pic).join() === ids(pic).join(), "not the same for everyone", d);
}
ok(days.size > 280, "days repeat", days.size);
const many = [0, 0, 0, 0];
for (let s = 1; s <= 40; s++)
  for (let n = 0; n < 20; n++) {
    const p = V.nightOf(s, n);
    look(p, `night ${s} ${n}`);
    many[p.wrong.length]++;
  }
ok(
  many.every((n) => n > 40),
  "the night can be guessed",
  many.join(),
);
console.log(
  bad
    ? `${bad} failures`
    : `all good: ${normal} normal rooms with nothing wrong, ${all.length} kinds of mistakes, each found by its rule, ${pairs} places seen again with ${spots.size} more kinds, ${V.levels.length} levels`,
);
process.exit(bad ? 1 : 0);
