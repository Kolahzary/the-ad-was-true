// Every level: the stored solution wins with three stars, drawn at once and drawn like a finger at any frame rate, and
// the odds shown in the game are what they were counted to be. The fake ad has to lose.
import { build } from "esbuild";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
process.chdir(import.meta.dirname);
// node test.mjs             everything, shared out over at most 4 processes; recounts the first 40 random lines of each level
// node test.mjs the-lot     one level by name, all 500 random lines recounted
// node test.mjs days         looks for new pages of the day and writes src/days.json (up to half an hour)
// node test.mjs count       counts all 500 lines of every level again and writes src/odds.json (about twenty minutes)
/* Processors round the last digit differently, and that can tip a line that only just holds: 1 of the 1800 on GitHub's x64 machines against an Arm Mac. */
const SLACK = 1;
const ALL = 500,
  FEW = 40,
  CIRCLES = 60,
  SOME = 12,
  [what, share, shares] = process.argv.slice(2);
if (!share && (!what || what === "count" || what === "days")) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    won = {},
    first = {},
    lazy = {};
  const days = [];
  const codes = await Promise.all(
    Array.from(
      { length: n },
      (_, i) =>
        new Promise((done) =>
          fork("test.mjs", [what ?? "all", String(i), String(n)])
            .on("message", ([id, few, all, circles, ...rest]) => {
              if (what === "days") {
                days.push([id, few, all, circles, ...rest]);
                return;
              }
              first[id] = few;
              won[id] = all;
              lazy[id] = circles;
            })
            .on("exit", done),
        ),
    ),
  );
  const failed = codes.some((c) => c !== 0);
  if (what === "count" && !failed) {
    const order = JSON.parse(readFileSync("src/levels.gen.json", "utf8")).chapters.flatMap((c) => c.levels),
      sorted = (o) => Object.fromEntries(order.map((id) => [id, o[id]]));
    writeFileSync("src/odds.json", JSON.stringify({ of: ALL, won: sorted(won), first: sorted(first) }, null, 1) + "\n");
    /* apart from the odds, because the game itself does not need them. One line per level */
    const rows = Object.entries(sorted(lazy)).map(([id, l]) => ` ${JSON.stringify(id)}: ${JSON.stringify(l)}`);
    writeFileSync("lazy.json", `{\n${rows.join(",\n")}\n}\n`);
  }
  /* one of each kind after the other */
  if (what === "days" && !failed) {
    const kinds = Array.from({ length: 6 }, (_, k) =>
      days
        .filter((d) => d[0] % 6 === k)
        .sort((a, b) => a[0] - b[0])
        .slice(0, 15),
    );
    writeFileSync(
      "src/days.json",
      "[\n" +
        Array.from({ length: 15 }, (_, i) => kinds.map((k) => " " + JSON.stringify(k[i])))
          .flat()
          .join(",\n") +
        "\n]\n",
    );
    console.log(kinds.map((k) => k.length).join(" "), "pages of each kind");
    process.exit(0);
  }
  console.log(
    failed
      ? "save-the-dog: FAILED"
      : what === "count"
        ? "save-the-dog: src/odds.json is new"
        : "save-the-dog: every level is right",
  );
  process.exit(failed ? 1 : 0);
}
const tmp = `node_modules/.cache/dog-${process.pid}.mjs`;
await build({
  stdin: {
    contents: `export { Sim, playOut } from "./src/rules"; export { follower, linkOf, readTry } from "./src/try"; export { randomLines, rootedArches, smallArches, smallRoofs, tinyCircles } from "./src/lines"; export { DAYS, KINDS, dressed, page } from "./src/daily"; export { Loop } from "./src/loop"; export { bulb } from "./src/bulb"; export { solutionStrokes } from "../../vendor/actual-gameplay/sim/savedog/level"; export { AD_LINE } from "./src/ad"; export { fallen, struck } from "./src/hurt";`,
    resolveDir: ".",
  },
  nodePaths: ["node_modules"],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: tmp,
});
const {
  AD_LINE,
  DAYS,
  KINDS,
  Sim,
  Loop,
  bulb,
  dressed,
  page,
  randomLines,
  rootedArches,
  smallArches,
  smallRoofs,
  solutionStrokes,
  tinyCircles,
  fallen,
  follower,
  linkOf,
  playOut,
  readTry,
  struck,
} = await import("./" + tmp);
rmSync(tmp);
const { chapters, levels, marks } = JSON.parse(readFileSync("src/levels.gen.json", "utf8")),
  odds = what === "count" || what === "days" ? null : JSON.parse(readFileSync("src/odds.json", "utf8")),
  lazy = odds && JSON.parse(readFileSync("lazy.json", "utf8"));
const vec = (line) => line.map(([x, y]) => ({ x, y }));

/* The lazy way: a tiny circle around him, or a small box or roof. In the first three chapters that is a nice first idea. After that it
 * gets rarer, and from chapter 12 on it is no way to win. [circles of 60, small roofs of 12] that may win at most, by chapter. */
const LAZY = (chapter) => (chapter <= 3 ? [CIRCLES, 12] : chapter <= 6 ? [24, 12] : chapter <= 11 ? [12, 8] : [3, 3]);
/* the pages of the day are for everybody, so a little more than in the last chapters */
const DAY = [6, 4];
/* here a snug line really is the answer: it hangs over his head and rests on him, because nothing holds on the ice */
const CLEVER = {
  staple: [4, 4],
  /* and here any ink beside him turns him round, which is what he needs: he still has to walk all the way home */
  "wrong-way": [20, 8],
};
/* These early levels ask for something else than a roof right over him: a wide one, a lid, two plugs. So a small shape must not do it either,
 * and that includes arches with one foot further out than the other. [circles of 60, small roofs of 12, small arches of 30] at most. */
const ASKS_MORE = Object.fromEntries(
  ["lid", "across-the-water", "holes-below", "moat", "two-cliffs", "two-caves", "campfire"].map((id) => [
    id,
    /* on the thin pillar a closed circle that sits on his head is an answer too */
    [id === "holes-below" ? 12 : 6, 3, 3],
  ]),
);
/* Small shapes that people sent as tries, and that won until these levels were changed (issue 194). They must lose, and so must nearly all of
 * 60 small arches drawn on into the ground. */
const SENT = {
  stilts:
    "0.18824.14863.18265.15480.17862.16458.17931.19797.18510.21540.19796.22157.20924.21838.21582.21328.22181.20435.22593.19116.22367.17309.21327.14948",
  "long-leg":
    "0.20404.15289.20826.17777.20777.19775.20365.20775.19364.22178.18912.22604.18461.22604.17401.21796.15782.19946.14457.17862.13838.16160.14319.14672.15880.13481.17224.13311.17695.14162",
  "both-sides": "0.22377.8101.22377.10504.20718.11163.18147.11312.17588.10504.17499.9739.18687.6272.19393.6570",
};
const lazily = (level, list) =>
  list.filter((strokes) => playOut({ ...level, solution: { strokes } }).outcome?.won).length;
/** [the first 12 circles, all 60, the small roofs] */
const lazyOf = (level, all = true) => {
  const list = tinyCircles(level, CIRCLES),
    some = lazily(level, list.slice(0, SOME));
  return [some, all ? some + lazily(level, list.slice(SOME)) : null, lazily(level, smallRoofs(level))];
};
const saved = (level, lines) => lines.filter((l) => playOut(level, { lines: [l] }).outcome?.won).length;

/* ---------- like in the game: a finger, and frames of any length ---------- */
const RATES = {
  30: () => 1 / 30,
  60: () => 1 / 60,
  144: () => 1 / 144,
  "120 with hiccups": (i) => (i % 37 === 0 ? 0.07 : i % 5 === 0 ? 0.021 : 1 / 120),
};
const drawn = (level, lines, wait, gaps = []) => {
  let due = 0;
  const log = [],
    sim = new Sim(level, (c) => {
      if (c.type !== "loop")
        log.push(`${sim.elapsed.toFixed(6)} ${c.type} ${c.name ?? c.clip ?? ""} ${c.x?.toFixed(4) ?? ""}`);
    }),
    loop = new Loop(sim),
    todo = [...lines];
  for (let i = 0; i < 9000 && !sim.finished; i++) {
    if (todo.length && (todo.length === lines.length ? i >= 5 : sim.elapsed >= due - 1e-9)) {
      const line = todo.shift();
      due = sim.elapsed + Math.max(0.3, gaps[lines.length - todo.length] ?? 0);
      sim.begin({ x: line[0][0], y: line[0][1] });
      for (let k = 1; k < line.length; k++) {
        const [a, b] = [line[k - 1], line[k]],
          n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5);
        for (let j = 1; j <= n; j++)
          sim.extend({ x: a[0] + ((b[0] - a[0]) * j) / n, y: a[1] + ((b[1] - a[1]) * j) / n });
      }
      sim.end();
    }
    loop.advance(wait(i));
  }
  return {
    won: !!sim.outcome?.won,
    stars: sim.outcome?.stars,
    reason: sim.outcome?.reason,
    ink: sim.inkUsed,
    log: log.join("\n"),
    end: loop.end,
    lines: sim.drawn,
  };
};

/* ---------- somebody who traces what the bulb shows, as soon as it is there ---------- */
/** The points of a line for every frame of a hand that takes `secs` for it. */
const byHand = (line, secs) => {
  const far = [0];
  for (let i = 1; i < line.length; i++)
    far.push(far[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
  return Array.from({ length: Math.round(secs * 60) + 1 }, (_, k, all = Math.round(secs * 60)) => {
    const at = (far.at(-1) * k) / all,
      i = Math.max(
        1,
        far.findIndex((f) => f >= at - 1e-9),
      ),
      part = (at - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return {
      x: line[i - 1].x + (line[i].x - line[i - 1].x) * part,
      y: line[i - 1].y + (line[i].y - line[i - 1].y) * part,
    };
  });
};
/** secs for each line, and `late` seconds before the next one is begun. */
const traced = (level, secs, late) => {
  const sim = new Sim(level),
    lines = solutionStrokes(level);
  let seen = 0;
  for (let i = 0; i < 4000 && !sim.finished; i++) {
    const { from, to } = bulb(sim, lines);
    seen = to > from ? seen + 1 : 0;
    if (seen && (!from || seen > late * 60)) {
      const [first, ...rest] = byHand(lines[from], secs);
      sim.begin(first);
      for (const p of rest) {
        sim.extend(p);
        sim.frame();
      }
      sim.end();
      seen = 0;
    } else if (sim.frozen) return "nothing to trace";
    else sim.frame();
  }
  return sim.outcome?.won ? "" : (sim.outcome?.reason ?? "no end");
};
/* in these he walks on or the boulder rolls while one draws, so the second line has to follow quickly. The bulb says so */
const QUICK = ["two-homes", "marble-run", "cork"];

/* ---------- a try that somebody sends plays again exactly, at any frame rate ---------- */
const tryOf = (level, run) => ({
  level: level.id,
  lines: run.lines,
  end: run.end,
  stars: run.won ? run.stars : 0,
  tries: 1,
  hint: false,
  cheap: true,
  rules: marks[level.id],
});
/** A line that was refused changes nothing but this, and is not sent. */
const heard = (log) => log.filter((l) => !/ haptic thud | sound strokeRejected /.test(l)).join("\n");
/** Whether it comes back from its link and ends at the same step, in the same way, with the same sounds on the way. */
const again = (level, run, wait) => {
  const t = readTry(new URL(linkOf(tryOf(level, run))).hash, levels);
  if (!t) return false;
  const log = [],
    sim = new Sim(level, (c) => {
      if (c.type !== "loop")
        log.push(`${sim.elapsed.toFixed(6)} ${c.type} ${c.name ?? c.clip ?? ""} ${c.x?.toFixed(4) ?? ""}`);
    }),
    loop = new Loop(sim, follower(sim, t));
  for (let i = 0; i < 9000 && !sim.finished; i++) loop.advance(wait(i));
  const won = !!sim.outcome?.won;
  return (
    loop.end === run.end &&
    won === run.won &&
    sim.outcome?.stars === run.stars &&
    sim.outcome?.reason === run.reason &&
    sim.inkUsed === run.ink &&
    heard(log) === heard(run.log.split("\n"))
  );
};

const ids = chapters.flatMap((c) => c.levels),
  only = levels[what] ? what : null;
let bad = 0;
const check = (ok, ...say) => {
  if (!ok) bad++;
  console.log(ok ? "ok  " : "BAD ", ...say);
};
if (what && what !== "all" && what !== "count" && what !== "days" && !only) {
  console.log("no level called", what);
  process.exit(1);
}
if (what === "count") {
  for (const [i, id] of ids.entries())
    if (i % shares === +share) {
      const lines = randomLines(levels[id], ALL),
        few = saved(levels[id], lines.slice(0, FEW));
      process.send([id, few, few + saved(levels[id], lines.slice(FEW)), lazyOf(levels[id])]);
    }
  process.exit(0);
}
/* A page of the day needs a line that wins with a shaky hand too, not too easy and not too hard, and he must not be safe without one. */
const SHAKY = [
  [0, 0, 1],
  [5, 0, 1],
  [-5, 0, 1],
  [0, 3, 1],
  [0, -3, 1],
  [0, 0, 1.04],
  [0, 0, 0.96],
].map(([dx, dy, scale]) => ({ dx, dy, scale }));
if (what === "days") {
  const wins = (l, lines) => lines.map((q, i) => [i, playOut(l, { lines: [q] })]).filter(([, s]) => s.outcome?.won);
  for (let k = 0; k < KINDS; k++)
    if ([0, 1, 2, 3, 0, 1][k] % shares === +share)
      for (let seed = 600 + k, got = 0; got < 15 && seed < 6000; seed += KINDS) {
        const l = page(seed),
          lines = randomLines(l, ALL),
          few = wins(l, lines.slice(0, FEW));
        if (few.length < 1 || few.length > 20) continue;
        if (playOut(l, { lines: [[{ x: 8, y: 540 }]] }).outcome?.won !== false) continue;
        /* the lazy way must not do it. A look at a few first, that is quicker */
        if (lazily(l, tinyCircles(l, SOME)) > 2 || lazily(l, smallRoofs(l)) > DAY[1]) continue;
        const [some, circles, roofs] = lazyOf(l);
        if (circles > DAY[0]) continue;
        const all = [...few, ...wins(l, lines.slice(FEW)).map(([i, s]) => [i + FEW, s])];
        if (all.length < 10 || all.length > 225) continue;
        const sure = all
          .sort((a, b) => a[1].inkUsed - b[1].inkUsed)
          .find(([i]) => {
            const d = dressed([seed, i]);
            /* a line that needs nearly all the ink leaves no room for two stars and one */
            return d.stars[0] < d.stars[1] && SHAKY.every((nudge) => playOut(d, { nudge }).outcome?.won);
          });
        if (!sure) continue;
        got++;
        process.send([seed, sure[0], all.length, circles, roofs, some]);
      }
  process.exit(0);
}
{
  let wrong = 0,
    n = 0,
    lazyWins = 0;
  for (const [i, day] of DAYS.entries())
    if (!only && i % shares === +share) {
      const l = dressed(day),
        o = playOut(l).outcome;
      n++;
      if (!(o?.won && o.stars === 3 && l.stars[0] < l.stars[1] && l.stars[1] < l.inkBudget)) {
        wrong++;
        console.log("    page", day[0], o);
      }
      const [some, , roofs] = lazyOf(l, false);
      if (!(
        day[3] <= DAY[0] &&
        day[4] <= DAY[1] &&
        Math.abs(roofs - day[4]) <= SLACK &&
        Math.abs(some - day[5]) <= SLACK
      )) {
        lazyWins++;
        console.log("    page", day[0], "tiny circles", day[3], "small roofs", day[4], "again", some, roofs);
      }
    }
  if (!only) check(n > 10 && !wrong, "pages of the day:", n, "checked,", wrong, "without a line that wins");
  if (!only) check(!lazyWins, "pages of the day where a tiny circle or a small roof wins too often:", lazyWins);
}
if (share === "0") {
  check(
    ids.length === 165 &&
      chapters.every((c) => c.levels.length === 5) &&
      Object.keys(levels).length === 165 &&
      new Set(chapters.map((c) => c.id)).size === 33 &&
      ids.every((id) => levels[id]?.id === id),
    "165 levels, all in a chapter",
  );
  const ad = drawn(levels[ids[0]], [AD_LINE], RATES[60]);
  check(ad.reason?.startsWith("The bees got"), "fake ad:", ad.reason ?? "SURVIVED");
  /* where there is a kennel, sitting safe in a circle until the time is up is not enough */
  const sat = tinyCircles(levels.gap, SOME).map((strokes) => playOut({ ...levels.gap, solution: { strokes } })),
    late = sat.filter((s) => s.outcome?.reason === "Dog did not get home.").length;
  check(
    late > 0 && sat.every((s) => !s.outcome?.won),
    "safe on the way, but not home:",
    late,
    "of",
    SOME,
    "lose for it",
  );
  /* with several pups, the one drawn as hurt is the one the rules name */
  let losses = 0,
    wrong = 0;
  const who = new Set();
  for (const level of ids.map((id) => levels[id]).filter((l) => l.dogs.length > 1))
    for (const line of [null, ...randomLines(level, 25)]) {
      let hit = null;
      const sim = new Sim(level, (c) => {
        if (c.type === "fx") hit ??= struck(sim.dogs, c.name, c.x, c.y);
      });
      if (line) sim.commit(line);
      for (let i = 0; i < 3000 && !sim.finished; i++) sim.frame();
      const o = sim.outcome;
      if (!o || o.won) continue;
      hit ??= fallen(sim.dogs);
      const named = sim.dogs.filter((d) => o.reason.toLowerCase().includes(d.id.toLowerCase()));
      if (named.length !== 1) continue;
      losses++;
      who.add(level.id + named[0].id);
      if (named[0] !== hit) wrong++;
    }
  check(
    losses > 20 && who.size > 2 && !wrong,
    "the pup that was hit is the one that looks it:",
    losses,
    "losses,",
    wrong,
    "wrong",
  );
  /* fire burns a hole in this line and makes two pieces of it. They must fall on; a piece with a zero-length end once got a big invisible box and jumped up */
  const sim = new Sim(levels.hearth);
  sim.commit(
    vec([
      [184, 253],
      [210, 199],
      [266, 181],
      [293, 127],
    ]),
  );
  let pieces = 0,
    up = 0;
  for (let i = 0, last = 999; i < 60; i++) {
    sim.frame();
    const top = Math.max(...sim.strokes.flatMap((s) => s.world.map((q) => q.y)));
    up = Math.max(up, top - last);
    last = top;
    pieces = Math.max(pieces, sim.strokes.length);
  }
  check(pieces === 2 && up < 5, "a burning line falls on:", pieces, "pieces, highest jump up", up.toFixed(1));
}
for (const [i, id] of ids.entries()) {
  if (only ? id !== only : i % shares !== +share) continue;
  const level = levels[id];
  const at = playOut(level).outcome,
    lines = level.solution.strokes.map((s) => s.points),
    runs = Object.values(RATES).map((f) =>
      drawn(
        level,
        lines,
        f,
        level.solution.strokes.map((s) => s.delay ?? 0),
      ),
    );
  /* a second line can land one step earlier or later, so only levels with one line must match moment for moment */
  const same = runs.every(
    (r) => r.won && r.stars === 3 && r.ink === runs[0].ink && (lines.length > 1 || r.log === runs[0].log),
  );
  /* our own levels must also forgive a hand that is 4 points off, or draws 3% too big */
  const steady =
    at?.stars === 3 &&
    (chapters.findIndex((c) => c.levels.includes(id)) < 6 ||
      [
        [4, 0, 1],
        [-4, 0, 1],
        [0, 2, 1],
        [0, -2, 1],
        [0, 0, 1.03],
        [0, 0, 0.97],
      ].filter(([dx, dy, scale]) => !playOut(level, { nudge: { dx, dy, scale } }).outcome?.won).length <= SLACK);
  const n = only ? ALL : FEW,
    recount = saved(level, randomLines(level, n)),
    claimed = only ? odds.won[id] : odds.first[id];
  check(
    at?.won && at.stars === 3 && same && steady && odds.of === ALL && Math.abs(recount - claimed) <= SLACK,
    id.padEnd(20),
    "solution",
    at?.won ? at.stars + " stars" : at?.reason,
    "| by finger",
    runs.map((r) => (r.won ? r.stars : r.reason)).join(" "),
    same ? "same at every frame rate" : "DIFFERS",
    steady ? "" : "NOT STEADY",
    `| random lines ${recount} of ${n}, counted before ${claimed}`,
  );
  if (lines.length > 1) {
    const paces = [0.4, 0.7, 1].flatMap((secs) => [0.1, 0.3, 0.6].map((late) => [secs, late])),
      lost = paces
        .filter(([secs, late]) => !QUICK.includes(id) || secs + late <= 1)
        .map(([secs, late]) => [traced(level, secs, late), `${secs} s a line, ${late} s between`])
        .filter(([why]) => why);
    check(!lost.length, id.padEnd(20), "traced as the bulb shows it", lost.map((l) => l.join(" ")).join(" | "));
  }
  /* what people send: the stored way, and shaky circles whose points are not round numbers. Some win, some don't */
  const hands = [
      runs[3],
      ...tinyCircles(level, 4).map((c) =>
        drawn(
          level,
          c.map((l) => l.points),
          RATES[144],
          c.map((l) => l.delay),
        ),
      ),
    ].filter((r) => r.lines.length && r.end),
    other = hands.filter((r) => !again(level, r, RATES[30])).length;
  check(
    hands.length > 1 && !other,
    id.padEnd(20),
    "played again from a link:",
    hands.length,
    "tries,",
    other,
    "end differently",
  );
  /* the numbers are the counted ones, and those are within the limits */
  const chapter = chapters.findIndex((c) => c.levels.includes(id)) + 1,
    [some, circles, roofs] = lazyOf(level, !!only),
    [wasSome, wasCircles, wasRoofs] = lazy[id],
    [mostCircles, mostRoofs, mostArches] = CLEVER[id] ?? ASKS_MORE[id] ?? LAZY(chapter);
  check(
    Math.abs(some - wasSome) <= SLACK &&
      Math.abs((circles ?? wasCircles) - wasCircles) <= SLACK &&
      Math.abs(roofs - wasRoofs) <= SLACK &&
      wasCircles <= mostCircles &&
      wasRoofs <= mostRoofs,
    id.padEnd(20),
    `tiny circles ${wasCircles} of ${CIRCLES}, at most ${mostCircles} | small roofs ${wasRoofs} of 12, at most ${mostRoofs}`,
    `| again ${some} of ${SOME} circles, counted before ${wasSome}, and ${roofs} roofs`,
  );
  if (mostArches !== undefined) {
    const arches = lazily(level, smallArches(level, 30));
    check(arches <= mostArches, id.padEnd(20), `small arches ${arches} of 30, at most ${mostArches}`);
  }
  /* where there are flowers, a small shape is tried there too, because covering the flower is the next lazy idea. Without the flower the stored
   * lines must lose, or it would be there for nothing, and a dot that only starts the clock must lose too */
  if (level.flowers) {
    const there = { ...level, dogs: level.flowers.map((f, n) => ({ id: `flower ${n}`, x: f.x, y: f.y + 15 })) },
      [rings, lids, arches] = [tinyCircles(there, 30), smallRoofs(there), smallArches(there, 30)].map((l) =>
        lazily(level, l),
      ),
      byHim = lazily(level, smallArches(level, 30)),
      rooted = lazily(level, rootedArches(level, 60)),
      dots = [20, 200, 380].filter((x) => playOut(level, { lines: [[{ x, y: 540 }]] }).outcome?.won).length,
      bare = playOut({ ...level, flowers: [] }).outcome,
      /* a stick as long as a finger is wide, somewhere: it must not be the road or the lid. Where a boulder can be stopped by one, that is the idea */
      sticks = [];
    for (let x = 20; x < 390; x += 12)
      for (let y = 70, k = 0; y < 480; y += 17, k++) {
        const [a, b] = [[7, 0], [0, 7], [5, 5], [5, -5]][(k + x / 4) % 4 | 0]; // prettier-ignore
        if (playOut(level, { lines: [[{ x: x - a, y: y - b }, { x: x + a, y: y + b }]] }).outcome?.won) sticks.push(`${x},${y}`); // prettier-ignore
      }
    check(id === "keep-it-open" || sticks.length <= 2, id.padEnd(20), `short sticks that win: ${sticks.length} of 775, at most 2`, sticks.slice(0, 5).join(" ")); // prettier-ignore
    check(
      rings <= 2 && lids <= 2 && arches <= 2 && byHim <= 4 && rooted <= 4 && !dots && bare?.won === false,
      id.padEnd(20),
      `at the flower: circles ${rings} of 30, roofs ${lids} of 12, arches ${arches} of 30, at most 2 | arches at him ${byHim}, into the ground ${rooted} of 60, at most 4`,
      `| only a dot: ${dots ? "WINS" : "loses"} | without the flower: ${bare?.won ? "WINS" : "loses"}`,
    );
  }
  /* a good roof, and the hole under it is still open: the bees from below come up inside */
  if (id === "buying-time") {
    const dot = { points: [[200, 540], [204, 540]] }, // prettier-ignore
      played = (first, delay) => playOut({ ...level, solution: { ...level.solution, strokes: [first, { ...level.solution.strokes[1], delay }] } }).outcome?.won, // prettier-ignore
      when = [4.9, 5.5, 6.5, 7.5],
      open = when.filter((t) => played(dot, t) !== false),
      shut = when.filter((t) => played(level.solution.strokes[0], t));
    check(!open.length && shut.length > 2, id.padEnd(20), `the same roof, hole open: wins ${open.length} of 4, hole shut: ${shut.length} of 4`); // prettier-ignore
  }
  if (SENT[id]) {
    const t = readTry(`dog=${id}&lines=${SENT[id]}&end=9000&stars=3&tries=1&hint=0&cheap=1&rules=${marks[id]}`, levels),
      sim = new Sim(level),
      loop = new Loop(sim, follower(sim, t));
    for (let i = 0; i < 9000 && !sim.finished; i++) loop.advance(1 / 60);
    const rooted = lazily(level, rootedArches(level, 60)),
      arches = lazily(level, smallArches(level, 30));
    check(
      sim.outcome?.won === false && rooted <= 2 && arches <= 1,
      id.padEnd(20),
      `the small shape somebody sent: ${sim.outcome?.won ? "WINS" : "loses"}`,
      `| arches into the ground ${rooted} of 60, at most 2 | small arches ${arches} of 30, at most 1`,
    );
  }
}
process.exit(bad ? 1 : 0);
