// Simulated runners try every bag on every track. They tap like people do: a little early, a little late, or much too late.
const R = await import("./src/rules.ts"),
  { chapters, tracks, WHO } = await import("./src/tracks.ts"),
  { todayOf } = await import("./src/today.ts"),
  Q = await import("./src/race.ts");
let bad = 0;
const ok = (c, ...t) => {
  if (c) return;
  bad++;
  if (bad < 25) console.log("FAIL", ...t);
};
const GREAT = [-0.2],
  GOOD = [-0.2, 0.25, -0.2, 0.3],
  SLOW = [0.9];
/* the numbers: every thing is the best somewhere, and nothing is good everywhere */
const kinds = Object.keys(R.SPEED).filter((k) => k !== "lift");
for (const t of R.TOOLS) {
  ok(
    kinds.some((k) => R.best(k, R.TOOLS) === t),
    t,
    "is never the best",
  );
  ok(
    kinds.some((k) => R.SPEED[k][t] < 3),
    t,
    "is good everywhere",
  );
  ok(kinds.filter((k) => R.SPEED[k][t] > 4.4).length > 1, t, "does only one job");
}
/* a change on the stripes costs nothing and pushes, anywhere else it costs time */
{
  const segs = R.layOut([
    { k: "road", n: 20 },
    { k: "river", n: 20 },
  ]);
  const at = (metre) => {
    const r = R.newRunner("shoes");
    let now = 0,
      done = false;
    while (r.done < 0 && now < 9999) {
      if (!done && r.seg * 20 + r.at >= metre) {
        R.tap(segs, r, "fins");
        done = true;
      }
      R.step(segs, r, now++);
    }
    return r.done;
  };
  ok(at(18) < at(12) - 20 && at(18) < at(21) - 10, "the stripes are no good", at(12), at(18), at(21));
  ok(at(17) === at(19), "early or late on the stripes should be the same", at(17), at(19));
  ok(at(99) < 60 * 30, "nobody may be stuck");
}
let races = 0;
const look = (t, text = t.id) => {
  const segs = R.layOut(t.pieces),
    bags = t.bag ? [t.bag] : t.shelf.length > 3 ? R.bagsOf(t.shelf) : [t.shelf],
    time = (bag, late) => {
      races++;
      const q = R.runAlone(segs, { bag, late });
      ok(q.r.done > 0, text, "does not come to the end", bag.join());
      return q.secs;
    },
    others = t.rivals.map((r) => time(r.bag, r.late)),
    first = Math.min(...others),
    wins = (late) => bags.filter((b) => time(b, late) < first).length;
  ok(
    t.rivals.length === 2 &&
      t.rivals.every((r) => Object.values(WHO).some((w) => w.name === r.name && r.bag.includes(w.loves))),
    text,
    "strange rivals",
  );
  ok(wins(GREAT) >= Math.min(2, bags.length), text, "has only one good bag", wins(GREAT));
  ok(wins(GOOD) >= 1, text, "can't be won with good hands");
  ok(!wins(SLOW), text, "is won with slow thumbs");
  const slow = Math.min(...bags.map((b) => time(b, SLOW)));
  ok(slow < 60, text, "takes too long with slow thumbs", slow);
  const best = Math.min(...bags.map((b) => time(b, GREAT)));
  ok(best > 15 && best < 45, text, "is too short or too long", best);
  /* both ways of a sign end at the same place, and both can be the right one for somebody */
  for (const s of segs)
    if (s.fork) {
      const end = (i) => {
        let q = segs[i];
        const way = q.way;
        while (
          q.next >= 0 &&
          segs[q.next].way === way &&
          q.n &&
          !(way === 0 && segs.some((o) => o.way && o.next === q.next))
        )
          q = segs[q.next];
        return q;
      };
      const a = end(s.fork.to),
        b = end(s.next);
      ok(Math.abs(a.x1 - b.x1) < 0.01, text, "the two ways don't meet", a.x1, b.x1);
      ok(a.p1 >= 0 && a.p1 <= 1 && a.p0 < a.p1, text, "the other way counts wrong");
    }
  return { segs, bags };
};
for (const t of tracks) look(t);
ok(tracks.length === 24 && chapters.length === 4, "tracks are missing");
/* the bag matters: no three things win everywhere */
{
  const won = new Map();
  for (const t of tracks.filter((q) => q.shelf?.length === 5)) {
    const segs = R.layOut(t.pieces),
      l = R.bagsOf(R.TOOLS)
        .map((b) => ({ b: b.join(), s: R.runAlone(segs, { bag: b, late: GOOD }).secs }))
        .sort((a, b) => a.s - b.s);
    won.set(l[0].b, (won.get(l[0].b) ?? 0) + 1);
  }
  ok(won.size >= 4 && Math.max(...won.values()) < 9, "one bag is right everywhere", [...won].join(" "));
}
/* whoever runs against the ghost sees the very same run again, and the others always run alike */
for (const t of [tracks[3], tracks[9], tracks[14], tracks[23]]) {
  const bag = t.bag ?? ["shoes", "fins", "umbrella"],
    race = (old) => {
      const q = Q.newRace(t, bag, old),
        brain = R.hands(q.segs, { bag, late: [0.4, -0.2, 0.1] });
      for (
        let i = 0;
        i < 9000 && (q.me.done < 0 || q.others.some((o) => o.done < 0) || (q.ghost && q.ghost.done < 0));
        i++
      ) {
        const w = brain(q.me, q.now);
        if (w) Q.take(q, w);
        Q.forward(q);
      }
      return q;
    },
    a = race(null),
    kept = Q.read(JSON.parse(JSON.stringify(Q.write({ bag, first: a.first, taps: a.taps })))),
    b = race(kept);
  ok(kept && b.ghost.done === a.me.done, t.id, "the ghost runs differently", b.ghost?.done, a.me.done);
  ok(a.others.map((o) => o.done).join() === b.others.map((o) => o.done).join(), t.id, "the others run differently");
  ok([1, 2, 3].includes(Q.place(a)), t.id, "no place");
}
for (const s of [null, "", "x", [], [9], [3, 0, 1], [1, 7, 0], [2, 0, 1, 0, -4], [2, 0, 1, 0, 1.5], { a: 1 }])
  ok(Q.read(s) === null, "reads nonsense", JSON.stringify(s));
/* the lesson on the first track stops time until the right thing is tapped: whatever somebody has in the hand, and whenever they changed, that tap must help */
{
  const t = tracks[0];
  let stops = 0;
  for (const first of t.bag)
    for (const [a, b] of [
      ["fins", "shoes"],
      ["shoes", "fins"],
    ])
      for (let i = 0; i < 700; i += 10)
        for (const gap of [5, 60, 300]) {
          const q = Q.newRace(t, t.bag);
          Q.choose(q, first);
          let stuck = false;
          while (q.me.seg < 3 && q.now < 3000 && !stuck) {
            if (q.now === i) Q.take(q, a);
            if (q.now === i + gap) Q.take(q, b);
            Q.forward(q);
            const want = Q.lesson(q);
            if (!want) continue;
            stops++;
            Q.take(q, want);
            stuck = Q.lesson(q) !== "";
          }
          ok(!stuck && q.me.seg === 3, "stuck in the lesson: starts with", first, a, "after", i, b, "after", i + gap);
        }
  ok(stops > 500, "the lesson never stops anybody", stops);
}
/* the tip of 2-5 goes with what is faster there: change for every small piece, or stay as you are */
{
  const t = tracks.find((q) => q.id === "b5"),
    segs = R.layOut(t.pieces),
    small = [...new Set(t.pieces.filter((p) => p.n === 6).map((p) => p.k))],
    secs = (bag, blind) => R.runAlone(segs, { bag, late: GOOD, blind }).secs,
    rows = R.bagsOf(t.shelf)
      .filter((b) => b.includes("fins") && b.includes("shoes"))
      .map((b) => [b.join(), secs(b), ...small.map((k) => secs(b, [k]))]);
  ok(small.join() === "river,ice,mud", "2-5 has other small pieces", small.join());
  const worth =
    rows.every(([, all, river]) => all < river - 3) &&
    rows.every(([, all, , ...rest]) => rest.every((s) => all <= s + 0.01));
  ok(
    worth === /^even a small puddle/i.test(t.text),
    "the tip of 2-5 is wrong",
    t.text,
    rows.map((r) => r.map((v) => (v.toFixed ? v.toFixed(1) : v)).join(" ")).join(" | "),
  );
}
/* a new track every day */
const seen = new Set();
for (let d = 20815; d < 20845; d++) {
  const t = todayOf(d);
  look(t, `day ${d}`);
  seen.add(JSON.stringify(t.pieces));
}
ok(seen.size === 30, "days repeat");
console.log(
  bad
    ? `${bad} failures`
    : `all good: ${tracks.length} tracks and 30 days, ${races} runs, every track can be won and nobody is stuck`,
);
process.exit(bad ? 1 : 0);
