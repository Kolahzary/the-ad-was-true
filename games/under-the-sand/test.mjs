// Simulated players try every place: one who thinks along, one who gives everybody one job, and one who does everything alone.
// node test.mjs   shares the places and days out over at most 4 processes, or as many as SHARES says
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
const [share, shares] = process.argv.slice(2).map(Number);
if (!shares) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    told = [],
    codes = await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise((done) =>
            fork(import.meta.filename, [String(i), String(n)])
              .on("message", (m) => told.push(m))
              .on("exit", (c) => done(c ?? 1)),
          ),
      ),
    ),
    days = told.flatMap((m) => m.days),
    line = told.flatMap((m) => m.line).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
  let fine = codes.every((c) => c === 0);
  if (new Set(days).size !== 30 || days.length !== 30) {
    fine = false;
    console.log("FAIL days repeat, or are missing");
  }
  if (line.length !== 32) {
    fine = false;
    console.log("FAIL not every place was tried", line.length);
  }
  console.log(fine ? `all good: ${line.join(", ")} seconds, and 30 days` : "not good");
  process.exit(fine ? 0 : 1);
}
let turn = 0;
/** Is this one ours? */
const mine = () => turn++ % shares === share;
const R = await import("./src/rules.ts"),
  { maps } = await import("./src/maps.ts"),
  { BEST, clever, guard, play, player } = await import("./src/players.ts"),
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
/* whatever is built first, there is enough for everything that stands open, and enough people for a rock.
   Gates can be opened at any time, but each one without stones costs somebody who stands there */
const anyOrder = (c) => {
  const f = R.begin(c),
    seen = new Set();
  f.sand.fill(0);
  ok(f.places.length === c.sites.length, c.id, "something can't be reached to build it");
  const gates = c.sites.filter((s) => s.what === "gate"),
    stay = gates.filter((s) => !s.stone).length;
  const go = (done) => {
    const key = [...done].sort().join("");
    if (seen.has(key)) return;
    seen.add(key);
    for (const p of f.places) p.done = done.has(p.site.id);
    const d = R.flood(f, R.cellAt(f, f.you.x, f.you.y)),
      near = (i) => d[i] >= 0 || R.around(f, i).some((k) => d[k] >= 0),
      open = f.places.filter((p) => !p.done && d[p.spot] >= 0),
      sum = (k) => f.places.filter((p) => p.done || open.includes(p)).reduce((a, p) => a + (p.site[k] ?? 0), 0),
      stock = (what, n) => f.blocks.filter((b) => b.what === what && near(b.c)).length * n,
      up = 1 + f.men.filter((m) => m.folk.good !== "sniff" && (m.folk.in ? done.has(m.folk.in) : near(m.c))).length;
    ok(stock("log", R.TRUNK) >= sum("plank"), c.id, key, "not enough wood");
    ok(stock("stone", R.ROCK) >= sum("stone"), c.id, key, "not enough stones");
    if (sum("plank")) ok(near(f.saw.c), c.id, key, "the saw is on the other side");
    ok(up > stay, c.id, key, "too few people for the plates");
    ok(!open.length || open.some((p) => (p.site.folk ?? 0) <= up - stay), c.id, key, "too few people for the rock");
    if (!open.length)
      for (const m of f.men) ok(m.folk.in ? done.has(m.folk.in) : near(m.c), c.id, m.folk.name, "is shut in");
    for (const p of open) if ((p.site.folk ?? 0) <= up - stay) go(new Set([...done, p.site.id]));
  };
  go(new Set(gates.map((s) => s.id)));
  ok(new Set(c.people.map((p) => p.name)).size === c.people.length, c.id, "somebody is there twice");
};
const line = [],
  OLD = 10,
  GATES = 22;
maps.slice(OLD, GATES).forEach((c, i) => {
  if (!mine()) return;
  anyOrder(c);
  const good = play(c, "good", c.time),
    once = play(c, "once", c.time),
    alone = play(c, "alone", c.time),
    stars = (w) => (w.over === "won" ? R.starsFor(c, c.time - w.t) : 0);
  ok(stars(good) === 3, c.id, "three stars are too hard", good.t, c.time);
  ok(c.left[0] > c.left[1] && c.left[1] > 0, c.id, "strange stars", c.left);
  ok(stars(once) < 3, c.id, "the job with the star is enough", once.t, c.time);
  if (i > 1) ok(stars(alone) < 2, c.id, "can be done alone", alone.t, c.time);
  line.push(`${c.id} ${Math.round(good.t)} of ${c.time}`);
});
/* the gates: whoever thinks gets three stars, and one thing done by habit is not enough for them */
maps.slice(GATES).forEach((c) => {
  if (!mine()) return;
  anyOrder(c);
  const stars = (w) => (w.over === "won" ? R.starsFor(c, c.time - w.t) : 0),
    try_ = (way, who) => stars(play(c, way, c.time, who)),
    first = guard("first"),
    good = play(c, "good", c.time, BEST[c.id] && (() => BEST[c.id]));
  ok(stars(good) === 3, c.id, "three stars are too hard", good.t, c.time);
  ok(c.left[0] > c.left[1] && c.left[1] > 0, c.id, "strange stars", c.left);
  ok(Math.max(try_("good", first), try_("good", guard())) > 0, c.id, "only one plan works before the storm");
  for (const who of [undefined, first, guard()]) ok(try_("once", who) < 3, c.id, "the job with the star is enough");
  ok(try_("alone") < 2, c.id, "can be done alone");
  /* who stands there matters. Not in the first one, which only shows the gate, and not where the question is stones or somebody */
  if (c.sites.some((s) => s.what === "gate") && !["m23", "m31"].includes(c.id))
    ok(try_("good", first) < 3, c.id, "whoever is found first can stand on the plate, and it is still three stars");
  /* a gate is there for something: with nobody on a plate and no stones it does not go */
  if (c.sites.some((s) => s.what === "gate" && !s.stone)) ok(!try_("good"), c.id, "goes without anybody on a plate");
  line.push(`${c.id} ${Math.round(good.t)} of ${c.time}`);
});
/* you can build a door, a well or a tower from every side you can walk to: standing there is enough, and not through a wall */
{
  let sides = 0,
    things = 0;
  for (const c of maps)
    for (const { id, what } of c.sites) {
      if (["gate", "rock", "bridge", "ladder"].includes(what)) continue;
      things++;
      const fresh = () => {
          const w = R.begin(c);
          w.sand.fill(0);
          for (const q of w.places) if (q.site.id !== id) q.done = true;
          return [w, w.places.find((q) => q.site.id === id)];
        },
        [w, p] = fresh(),
        d = R.flood(w, p.spot),
        good = p.site.plank ? "plank" : "stone";
      for (let i = 0; i < d.length; i++) {
        /* beside it, or at a corner that one can look around */
        const at = (q) => [q % w.w, Math.floor(q / w.w)],
          beside = p.cells.some((q) => Math.abs(at(q)[0] - at(i)[0]) + Math.abs(at(q)[1] - at(i)[1]) === 1);
        if (d[i] < 0 || !beside) continue;
        sides++;
        for (const load of [true, false]) {
          const [w, p] = fresh();
          [w.you.x, w.you.y] = R.mid(w, i);
          if (load) w.you.load[good] = 1;
          else p.has[good] = 1;
          for (let k = 0; k < 15; k++) R.step(w, 0, 0);
          ok(
            load ? p.has[good] === 1 : p.t > 0 || p.fixed > 0,
            c.id,
            id,
            what,
            load ? "takes nothing" : "is not built",
            "from",
            at(i),
          );
        }
      }
    }
  ok(things > 20 && sides > things * 2, "this looked at too little:", things, sides);
  if (share === 0) console.log(`${things} doors, wells and towers, ${sides} sides`);
}
/* a rock: one too few and it stays, enough and it is gone after a while, and whoever pushed is free again */
{
  const c = maps[OLD],
    w = R.begin(c),
    p = w.places.find((p) => p.site.folk);
  w.sand.fill(0);
  const l = w.men.slice(0, p.site.folk - 1);
  for (const m of l) {
    m.state = "up";
    [m.x, m.y] = R.mid(w, p.spot);
  }
  [w.you.x, w.you.y] = R.mid(w, p.spot);
  l.slice(1).forEach((m) => R.give(w, m.id, "build"));
  for (let i = 0; i < 300; i++) R.step(w, 0, 0);
  ok(!p.done && p.push === p.site.folk - 1, "a rock moves for too few", p.push);
  R.give(w, l[0].id, "build");
  for (let i = 0; i < 300; i++) R.step(w, 0, 0);
  ok(p.done && l.every((m) => m.goal?.at !== p.site.id), "a rock stays", p.push);
}
/* a gate: open while somebody is on the plate, not a moment longer, except for who is still in it */
{
  const c = maps[GATES],
    w = R.begin(c),
    g = w.places.find((p) => p.site.what === "gate"),
    wait = (n) => {
      for (let i = 0; i < n * 30; i++) R.step(w, 0, 0);
    },
    put = (m, cell) => ([m.x, m.y] = R.mid(w, cell)),
    [a, b] = w.men;
  w.sand.fill(0);
  for (const m of [a, b]) {
    m.state = "up";
    put(m, g.spot + 2);
  }
  R.give(w, a.id, "dig");
  wait(0.5);
  ok(!g.open && R.solid(w, g.cells[0]), "a gate is open by itself");
  R.post(w, a.id, "G");
  wait(3);
  ok(g.open && !R.solid(w, g.cells[0]) && R.onPost(w, "G") === a, "a gate stays shut for who stands on the plate");
  R.post(w, b.id, "G");
  /* the first one stays until the second one is there: the gate never shuts in between */
  let shut = 0;
  put(b, g.spot + 3);
  b.goal = null;
  wait(0.1);
  ok(R.onPost(w, "G") === b && a.job === "stand", "the first one leaves before the second one comes", a.job);
  for (let i = 0; i < 90; i++) {
    R.step(w, 0, 0);
    shut += !g.open;
  }
  ok(a.job === "dig" && !shut, "two stand on one plate, or the gate shuts in between", a.job, shut);
  /* changed the mind on the way: who stands there stays, and the other one does what they did */
  R.give(w, b.id, "chop");
  R.post(w, a.id, "G");
  wait(3);
  R.post(w, b.id, "G");
  put(b, g.spot + 4);
  R.post(w, a.id, "G");
  ok(R.onPost(w, "G") === a && b.job === "chop" && !a.until, "the mind can't be changed on the way", b.job, a.until);
  /* the new one is told something else on the way: who stands there stays */
  R.post(w, b.id, "G");
  R.give(w, b.id, "saw");
  wait(0.5);
  ok(R.onPost(w, "G") === a && g.open, "nobody stands there any more", a.job, a.until);
  /* nobody at all: also nobody who only waits */
  R.post(w, b.id, "G");
  R.post(w, null, "G");
  ok(a.job !== "stand" && b.job !== "stand", "somebody stays though nobody should");
  R.post(w, b.id, "G");
  wait(3);
  put(w.you, g.cells[0]);
  /* one step, as in a real game: nobody gets there without walking */
  R.step(w, 0, 0);
  R.post(w, null, "G");
  wait(1);
  ok(g.open, "a gate shuts on somebody");
  put(w.you, g.spot + 3);
  wait(1);
  ok(!g.open, "a gate stays open for nobody");
  put(w.you, g.spot);
  wait(0.2);
  ok(g.open, "you can't stand on a plate");
  /* whoever lets a gate go stays outside, also when somebody stands in the gateway: otherwise everybody could be shut in */
  for (const who of ["you", "somebody"]) {
    const s = R.begin(maps.find((m) => m.id === "m24")),
      q = s.places.find((p) => p.site.what === "gate"),
      [a, b] = s.men.filter((m) => m.folk.good !== "sniff"),
      go = (secs, dx = 0, dy = 0) => {
        for (let i = 0; i < secs * 30; i++) R.step(s, dx, dy);
      };
    /* there is sand only behind the gate, so a shovel wants to go in */
    const line = Math.min(...q.cells.map((c) => Math.floor(c / s.w)));
    s.sand.forEach((_, c) => (s.sand[c] = c < line * s.w ? s.sand[c] : 0));
    a.state = b.state = "up";
    put(a, q.spot);
    R.give(s, a.id, "dig");
    R.post(s, a.id, q.site.id);
    const door = q.cells[q.cells.length - 1],
      place = (m) => ([m.x, m.y] = R.mid(s, door));
    put(b, q.spot);
    place(who === "you" ? s.you : b);
    if (who === "you") put(b, q.spot + s.w * 3);
    go(0.3);
    ok(q.open, who, "in the gateway, and it is shut");
    R.post(s, null, q.site.id);
    go(6);
    ok(Math.floor(a.y) > line, "past", who, "in the gateway everybody gets in, and nobody is left outside", a.y, line);
    if (who === "you") {
      /* you can still go in yourself, and out again */
      go(2, 0, -1);
      ok(s.you.y < line, "you can't leave the gateway", s.you.y, line);
      ok(!q.open, "the gate is open for nobody");
    }
  }
  /* and with enough stones it stays open, and whoever stood there goes back to work */
  const s = R.begin(maps.find((m) => m.id === "m25")),
    p = s.places.find((p) => p.site.stone);
  s.sand.fill(0);
  s.men[0].state = "up";
  R.give(s, s.men[0].id, "saw");
  R.post(s, s.men[0].id, p.site.id);
  p.has.stone = p.site.stone;
  R.step(s, 0, 0);
  ok(p.done && s.men[0].job === "saw", "a plate full of stones still wants somebody", p.done, s.men[0].job);
}
maps.slice(0, OLD).forEach((c, i) => {
  if (!mine()) return;
  stock(c);
  anyOrder(c);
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
  if (!mine()) continue;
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
  if (!mine()) continue;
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
    const gates = w.places.filter((p) => p.site.what === "gate" && !p.done);
    if (gates.length && rnd(200) === 0) {
      const l = [null, ...w.men.filter((m) => m.state === "up")];
      R.post(w, l[rnd(l.length)]?.id ?? null, gates[rnd(gates.length)].site.id);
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
  /* and whatever was told to whom at the gates, somebody who thinks still gets everybody out */
  if (c.sites.some((s) => s.what === "gate") && w.over !== "won") {
    w.over = "";
    w.c = { ...c, time: 1200 };
    for (const p of w.places) if (p.site.what === "gate") R.post(w, null, p.site.id);
    const q = player("good", guard());
    while (!w.over) {
      R.step(w, ...q(w));
      w.events.length = 0;
    }
    ok(w.over === "won", c.id, "somebody is shut in for good", R.missing(w));
  }
}
/* thirty mornings */
const days = [];
for (let d = 20815; d < 20845; d++) {
  if (!mine()) continue;
  const c = { ...todayOf(d), id: `day ${d}` };
  stock(c);
  const w = play(c, "once", 600);
  ok(w.over === "won" && R.starsFor(c, c.time - w.t) === 3, c.id, "is too hard", w.t, c.time);
  days.push(c.rows.join());
}
if (bad) console.log(`${bad} failures`);
process.send({ days, line }, () => process.exit(bad ? 1 : 0));
