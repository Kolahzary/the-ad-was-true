// The same rules hold for everybody, nobody is moved ahead, and simulated players show that every slide is fair and that leaving it pays.
// node test.mjs          everything
// node test.mjs table    times, jumps and splashes on each slide, for balancing
// node test.mjs cuts     looks for the good jumps of every slide again, and writes them and the star times into src/slides.ts
import { build } from "esbuild";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
process.chdir(import.meta.dirname);
mkdirSync("node_modules/.cache", { recursive: true });
const out = "./node_modules/.cache/slide.mjs";
await build({
  stdin: {
    contents: ["slide", "slides", "race", "players", "save"].map((f) => `export * from "./src/${f}";`).join(""),
    resolveDir: import.meta.dirname,
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: out,
  logLevel: "silent",
});
const G = await import(out + "?" + Date.now());
const mode = process.argv[2],
  slides = G.slides.map((plan) => G.lay(plan)),
  median = (a) => a.sort((x, y) => x - y)[a.length >> 1];
/** A whole race. `each` sees every step. */
const race = (sl, fingers, { swap = false, each, max = 150 } = {}) => {
  const g = G.newRace(sl, fingers.length, swap),
    log = [];
  while (g.time < max && g.riders.some((r) => r.mode !== "done")) {
    const was = each && g.riders.map((r) => ({ ...r }));
    G.step(
      g,
      fingers.map((f, i) => f(g, i)),
    );
    each?.(g, was);
    for (const e of g.events) log.push({ ...e, s: g.riders[e.who].s });
  }
  return { ends: g.riders.map((r) => (r.mode === "done" ? r.end : Infinity)), log };
};
const alone = (sl, skill, n = 9) => {
    const all = Array.from({ length: n }, (_, i) => race(sl, [G.computer(skill, G.seeded(i * 7919 + 3))])),
      count = (what) => all.reduce((a, q) => a + q.log.filter((e) => e.what === what).length, 0) / n;
    return { time: median(all.map((q) => q.ends[0])), jumps: count("leave"), splashes: count("splash") };
  },
  without = (sl) => ({ ...sl, plan: { ...sl.plan, cuts: [] } });

if (mode === "cuts") {
  let text = readFileSync("src/slides.ts", "utf8");
  slides.forEach((sl) => {
    const cuts = G.findCuts(sl).map(({ s, side, to }) => ({ s, side, to })),
      { time } = alone({ ...sl, plan: { ...sl.plan, cuts } }, G.HARD, 25);
    /* everything between the id of this slide and the end of it */
    text = text.replace(new RegExp(`id: "${sl.plan.id}"[\\s\\S]*?\\n  \\},`), (t) =>
      t
        .replace(/star: [\d.]+/, `star: ${Math.round(time * 1.08)}`)
        .replace(/ {4}cuts: \[[\s\S]*?\],(?=\n {2}\},)/, `    cuts: ${JSON.stringify(cuts)},`),
    );
  });
  writeFileSync("src/slides.ts", text);
  console.log("written, now run prettier on src/slides.ts");
  process.exit();
}
if (mode === "table") {
  for (const sl of slides) {
    const say = (skill, on = sl) => {
      const { time, jumps, splashes } = alone(on, skill, 25);
      return `${time.toFixed(1)} s, ${jumps.toFixed(1)} jumps, ${splashes.toFixed(1)} splashes`;
    };
    console.log(`${sl.plan.id.padEnd(7)} ${sl.length} m, star ${sl.plan.star} s | never leaves: ${say(G.HARD, without(sl))}
        good: ${say(G.HARD)} | easy: ${say(G.EASY)} | new: ${say({ ...G.NEW, dare: 1 })}`);
  }
  process.exit();
}

/* ---------- the finger ---------- */
{
  const g = G.newRace(slides[0], 1),
    r = g.riders[0];
  for (let i = 0; i < 90; i++) G.step(g, [[0, 0]]);
  const u = r.u;
  for (let i = 0; i < 30; i++) G.step(g, [[i < 20 ? 0.05 : 0, 0]]);
  assert(r.u > u + 0.5, "the ring does not follow the finger");
  /* a quick drag to the rim stays on the slide */
  {
    const h = structuredClone(g),
      q = h.riders[0];
    for (let i = 0; i < 60; i++) G.step(h, [[i < 6 ? (G.spotAt(h.slide, q.s).w + 0.4 - r.u) / 6 : 0, 0]]);
    assert.equal(q.mode, "slide", "a quick drag to the side swings over the rim");
  }
  /* it takes a finger that keeps pulling */
  for (let i = 0; i < 60 && r.mode === "slide"; i++) G.step(g, [[0.12, 0]]);
  assert.equal(r.mode, "air", "a finger can't pull over the rim");
  const first = G.guess(g.slide, r, g.time),
    side = (p) => Math.cos(r.view) * (p.x - first.x) + Math.sin(r.view) * (p.z - first.z),
    ahead = (p) => Math.sin(r.view) * (p.x - first.x) - Math.cos(r.view) * (p.z - first.z);
  for (const [drag, moved] of [
    [[0.1, 0], side],
    [[0, 0.1], ahead],
  ])
    for (const sign of [1, -1]) {
      const h = structuredClone(g);
      for (let i = 0; i < 12; i++) G.step(h, [drag.map((d) => d * sign)]);
      const to = G.guess(h.slide, h.riders[0], h.time);
      assert(
        moved(to) * sign > 1,
        `a finger that drags ${drag.map((d) => d * sign)} does not move the landing place that way`,
      );
    }
}

/* ---------- where the ring is drawn is where one comes down, unless the finger moves ---------- */
for (const sl of slides)
  for (const cut of sl.plan.cuts) {
    const g = G.newRace(sl, 1),
      r = g.riders[0];
    r.s = cut.s;
    r.v = 16;
    Object.assign(r, G.place(sl, r.s, 0));
    G.leave(sl, r, cut.side);
    const said = G.guess(sl, r, g.time);
    let i = 0;
    while (r.mode === "air" && i++ < 600 && !g.events.some((e) => e.what === "pad")) G.step(g, [[0, 0]]);
    const { x, z } = said;
    /* landing puts it on the middle line of the ring, a hand's breadth away */
    assert(
      Math.hypot(r.x - x, r.z - z) < 1.5,
      `${sl.plan.id} ${cut.s}: lands ${Math.hypot(r.x - x, r.z - z)} m from the green ring`,
    );
  }

/* ---------- nobody is helped ---------- */
for (const sl of slides) {
  const { id } = sl.plan;
  /* the two can swap places and everything else stays the same */
  const pair = (seed) => [G.computer(G.HARD, G.seeded(seed)), G.computer(G.EASY, G.seeded(seed + 1))],
    a = race(sl, pair(5)),
    b = race(sl, pair(5).reverse(), { swap: true });
  assert.deepEqual(a.ends, b.ends.reverse(), `${id}: it matters who is the first player`);
  /* where the other one is changes nothing: right in front, far ahead, far behind or not there at all */
  const at = (s) => {
    /* without ducks and jets: the first one there takes them, for everybody to see */
    const g = G.newRace({ ...sl, things: [] }, s ? 2 : 1),
      way = [];
    [150, ...(s ? [s] : [])].forEach((from, i) =>
      Object.assign(g.riders[i], G.place(sl, from, 0), { s: from, v: 12, u: 0, to: 0 }),
    );
    for (let i = 0; i < 240 && !g.events.some((e) => e.what === "bump"); i++) {
      G.step(
        g,
        g.riders.map((_, k) => [k ? 0 : Math.sin(i / 30) * 0.02, 0]),
      );
      way.push(g.riders[0].s);
    }
    return way;
  };
  const free = at(0);
  for (const s of [20, 142, 157, sl.length - 90]) {
    const way = at(s);
    assert(way.length > 60, `${id}: they met too early to say anything`);
    assert.deepEqual(
      way.slice(0, -1),
      free.slice(0, way.length - 1),
      `${id}: somebody is helped or slowed down by a lead`,
    );
  }
  /* the computer has a finger like everybody: as fast as a person's, and nothing else */
  const quick = G.computer(G.HARD, G.seeded(9));
  let left = [0, 0];
  race(
    sl,
    [
      (g, i) => {
        const d = quick(g, i);
        assert(Math.hypot(...d) * 60 < 14, `${id}: the computer drags ${Math.hypot(...d) * 60} metres a second`);
        return d;
      },
      G.computer(G.EASY, G.seeded(10)),
    ],
    {
      each: (g, was) =>
        g.riders.forEach((r, i) => {
          const w = was[i];
          if (w.mode === "slide" && r.mode === "slide")
            assert(r.s - w.s < 0.8 && r.s - w.s > -1.1, `${id}: moved ${r.s - w.s} m along the slide in one step`);
          if (w.mode === "slide" && r.mode === "air") left[i] = w.s;
          /* after a splash one is back where one left, or on the other side of the gap one fell into */
          if (w.mode === "splash" && r.mode === "slide") {
            let to = left[i];
            while (G.spotAt(sl, to).gap || G.spotAt(sl, to + 1).gap) to++;
            assert(r.s < to + 2.5, `${id}: the balloons put somebody ${r.s - left[i]} m further down`);
          }
          if (w.mode !== "splash" && r.mode !== "splash")
            assert(Math.hypot(r.x - w.x, r.y - w.y, r.z - w.z) < 2.4, `${id}: jumped ${w.mode} to ${r.mode}`);
          if (r.mode === "air") assert(r.top - r.y <= G.HIGH + 0.4, `${id}: a fall of ${r.top - r.y} m goes on`);
        }),
    },
  );
}

/* ---------- the slides ---------- */
const kinds = new Set(),
  total = [0, 0];
for (const sl of slides) {
  const { id, cuts, star } = sl.plan;
  sl.spots.forEach((p, i) => {
    assert(!i || p.y < sl.spots[i - 1].y + 0.001, `${id} goes up at ${i / 2}`);
    for (let j = i + 40; j < sl.spots.length; j += 2) {
      const q = sl.spots[j];
      if (Math.hypot(p.x - q.x, p.z - q.z) < p.w + q.w)
        assert(p.y - q.y > 4.5, `${id}: no room for a head between ${i / 2} and ${j / 2}`);
    }
  });
  /* each has something that no other has in this mix */
  const what = [
    sl.plan.place,
    !!sl.plan.bare,
    !!sl.plan.wind,
    !!sl.plan.grip,
    sl.pads.length,
    sl.spots.some((p) => p.gap),
    sl.length,
  ];
  assert(!kinds.has(`${what}`), `${id} is like another slide`);
  kinds.add(`${what}`);
  assert(cuts.length >= 2, `${id} has only ${cuts.length} good jumps`);
  for (const c of cuts) {
    const good = G.tryCut(sl, c, G.HARD, 6),
      fresh = G.tryCut(sl, c, G.NEW, 10);
    assert(
      good.sure >= 0.8 && good.saves > 0.4,
      `${id}: the jump at ${c.s} is no longer good, run: node test.mjs cuts`,
    );
    assert(fresh.sure >= 0.6, `${id}: somebody new lands only ${fresh.sure * 100}% at ${c.s}`);
  }
  /* somebody who never touches the screen gets there too, so nobody can be stuck */
  const idle = race(sl, [G.nobody]).ends[0],
    good = alone(sl, G.HARD),
    line = alone(without(sl), G.HARD),
    easy = alone(sl, G.EASY);
  assert(idle < 80, `${id}: takes ${idle} s without steering`);
  assert(good.time > 20 && good.time < 46, `${id}: a race of ${good.time} s`);
  assert(idle > good.time * 1.15, `${id}: steering does not matter`);
  assert(
    good.time <= star && good.splashes < 0.5,
    `${id}: the third star at ${star} s is out of reach, ${good.time} s`,
  );
  if (id !== "gaps") {
    assert(line.time > star, `${id}: the third star at ${star} s needs no jump, ${line.time} s`);
    assert(line.time - good.time > 1.5, `${id}: leaving the slide saves only ${line.time - good.time} s`);
  }
  total[0] += easy.time;
  total[1] += good.time;
}

assert(total[0] > total[1] + 15, `the easy computer needs ${total[0]} s for all slides, the good one ${total[1]} s`);

/* ---------- two who drive into each other ---------- */
{
  const sl = slides[0],
    g = G.newRace(sl, 2),
    [a, b] = g.riders;
  for (let i = 0; i < 100; i++)
    G.step(g, [
      [0, 0],
      [0, 0],
    ]);
  Object.assign(a, { s: 40, u: -1, to: -1, du: 0, v: 14, safe: 0 });
  Object.assign(b, { s: 40, u: 1, to: 1, du: 0, v: 14, safe: 0 });
  let hit = false;
  for (let i = 0; i < 40; i++) {
    G.step(g, [
      [0.08, 0],
      [0, 0],
    ]);
    hit ||= g.events.some((e) => e.what === "bump");
  }
  assert(hit, "two rings go through each other");
  assert(b.mode === "air" || b.u > 1.3, "a bump does not move the other one");
}

/* ---------- saving ---------- */
{
  const put = (v) => (globalThis.localStorage = { getItem: () => v, setItem: (_, t) => (put.last = t), twoslide: v });
  const fresh = { done: {}, best: {}, wins: [0, 0], two: true, seen: false };
  for (const v of [
    null,
    "",
    "{",
    "null",
    "7",
    '"x"',
    "[]",
    "[1]",
    '{"done":3,"wins":"a","best":[1]}',
    '{"wins":[-1,"4"],"done":{"garden":9}}',
  ]) {
    put(v);
    const { done, best, wins, two, seen } = G.load();
    assert.deepEqual({ done, best, wins, two, seen }, fresh, `a broken save: ${v}`);
  }
  put('{"done":{"garden":2},"best":{"garden":31.5},"wins":[3,4],"two":false,"seen":true,"later":{"a":1}}');
  const s = G.load();
  assert.deepEqual([s.done.garden, s.best.garden, s.wins, s.two, s.seen], [2, 31.5, [3, 4], false, true]);
  assert.deepEqual(s.later, { a: 1 }, "what a newer version saved is lost");
  put('{"done":{"garden":2}}');
  assert.equal(G.load().two, false, "somebody with stars, which one only gets alone, comes back to two players");
}
console.log(`two-down-the-slide: the same rules for both, ${slides.length} fair slides, and every jump lands`);
