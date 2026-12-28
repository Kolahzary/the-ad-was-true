// Simulated players try every place: one who thinks along, one who gives everybody one job, and one who does everything alone.
const R = await import("./src/rules.ts"),
  { maps } = await import("./src/maps.ts"),
  { clever, play, player } = await import("./src/players.ts"),
  { todayOf } = await import("./src/today.ts");
let bad = 0;
const ok = (c, ...t) => {
  if (c) return;
  bad++;
  if (bad < 25) console.log("FAIL", ...t);
};
/* what lies on this side of everything that has to be built is enough for it: nobody can get stuck */
const stock = (c) => {
  const W = R.begin(c),
    free = R.begin(c);
  free.sand.fill(0);
  let plank = 0,
    stone = 0;
  ok(W.places.length === c.sites.length, c.id, "something can't be reached to build it");
  for (const p of free.places) {
    const d = R.flood(free, R.cellAt(free, free.you.x, free.you.y)),
      near = (i) => d[i] >= 0 || R.around(free, i).some((k) => d[k] >= 0),
      l = free.blocks.filter((b) => near(b.c));
    plank += p.site.plank ?? 0;
    stone += p.site.stone ?? 0;
    ok(d[p.spot] >= 0, c.id, p.site.id, "nobody can stand there");
    ok(l.filter((b) => b.what === "log").length * R.TRUNK >= plank, c.id, p.site.id, "not enough wood on this side");
    ok(l.filter((b) => b.what === "stone").length * R.ROCK >= stone, c.id, p.site.id, "not enough stones on this side");
    if (p.site.plank) ok(near(free.saw.c), c.id, p.site.id, "the saw is on the other side");
    p.done = true;
  }
  const d = R.flood(free, R.cellAt(free, free.you.x, free.you.y));
  for (const m of free.men)
    ok(m.folk.in || R.around(free, m.c).some((k) => d[k] >= 0), c.id, m.folk.name, "can't be reached");
  ok(new Set(c.people.map((p) => p.name)).size === c.people.length, c.id, "somebody is there twice");
};
const line = [];
maps.forEach((c, i) => {
  stock(c);
  const good = play(c, "good", 600),
    once = play(c, "once", 600),
    alone = play(c, "alone", 600),
    best = Math.min(good.t, once.t);
  ok(good.over === "won" && once.over === "won", c.id, "is never won");
  ok(best < c.time * 0.75, c.id, "leaves too little time", best, c.time);
  ok(R.starsFor(c, c.time - best) === 3, c.id, "three stars are too hard", best, c.time);
  ok(c.left[0] > c.left[1] && c.left[1] > 0, c.id, "strange stars", c.left);
  if (i > 1) ok(alone.t > c.time, c.id, "can be done alone", alone.t, c.time);
  line.push(`${c.id} ${Math.round(best)} of ${c.time}`);
});
/* who does what is worth a thought */
for (const c of maps.slice(4, 6)) {
  const { w } = clever(c, 600),
    once = play(c, "once", 600);
  ok(w.t < once.t * 0.9, c.id, "thinking doesn't help", w.t, once.t);
}
/* the same steps give the same day */
{
  const a = play(maps[4], "good", 600),
    b = play(maps[4], "good", 600);
  ok(a.t === b.t && a.you.x === b.you.x, "the same steps don't give the same day");
}
/* nothing gets lost: what was chopped is somewhere, whatever people are told */
for (const c of maps) {
  const w = R.begin({ ...c, time: 300 }),
    p = player("once"),
    all = w.blocks.reduce((a, b) => a + b.left, 0);
  let luck = 7;
  const rnd = (n) => (luck = (luck * 48271) % 2147483647) % n;
  while (!w.over) {
    R.step(w, ...p(w));
    w.events.length = 0;
    if (rnd(60) === 0) {
      const l = w.men.filter((m) => m.state === "up");
      if (l.length) R.give(w, l[rnd(l.length)].id, R.JOBS[rnd(5)]);
    }
    if (rnd(400) === 0) R.putDown(w);
    if (rnd(300) === 0) w.first = w.places[rnd(w.places.length)].site.id;
  }
  const now =
    w.blocks.reduce((a, b) => a + b.left, 0) +
    [...w.piles.values(), w.you.load, ...w.men.map((m) => m.load), ...w.places.map((p) => p.has)].reduce(
      (a, l) => a + R.sum(l),
      0,
    ) +
    (w.saw ? w.saw.log + w.saw.plank : 0);
  ok(now === all, c.id, "something got lost", all, now);
  ok(
    w.places.every((p) => p.has.plank <= (p.site.plank ?? 0) && p.has.stone <= (p.site.stone ?? 0)),
    c.id,
    "too much was brought",
  );
  for (const m of w.men)
    ok(m.state !== "up" || !R.solid(w, R.cellAt(w, m.x, m.y)), c.id, m.folk.name, "stands in a wall");
}
/* thirty mornings */
const seen = new Set();
for (let d = 20815; d < 20845; d++) {
  const c = { ...todayOf(d), id: `day ${d}` };
  stock(c);
  const w = play(c, "once", 600);
  ok(w.over === "won" && R.starsFor(c, c.time - w.t) === 3, c.id, "is too hard", w.t, c.time);
  seen.add(c.rows.join());
}
ok(seen.size === 30, "days repeat");
console.log(bad ? `${bad} failures` : `all good: ${line.join(", ")} seconds, and 30 days`);
process.exit(bad ? 1 : 0);
