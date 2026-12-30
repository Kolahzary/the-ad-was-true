// The rules hold, and simulated players show that every level can be won, that none wins itself, and that both aiming and buying matter.
// node test.mjs          everything, shared out over at most four processes
// node test.mjs table    how often each kind of player wins each level, for balancing
// node test.mjs sweep    the same with everything a little weaker and tougher
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
process.chdir(import.meta.dirname);
const [, , share, of, lib, how] = process.argv,
  WHO = ["good", "casual", "poor", "aims", "buys", "archers", "still", "idle"];
if (lib === undefined) {
  const file = `./node_modules/.cache/wall-${process.pid}.mjs`,
    n = Math.max(1, Math.min(4, availableParallelism() >> 1)),
    rows = [];
  mkdirSync("node_modules/.cache", { recursive: true });
  await build({ entryPoints: ["src/all.ts"], bundle: true, format: "esm", platform: "node", outfile: file });
  const codes = await Promise.all(
    Array.from(
      { length: n },
      (_, i) =>
        new Promise((done) => {
          let text = "";
          const p = spawn(process.execPath, ["test.mjs", String(i), String(n), file, share ?? ""], {
            stdio: ["ignore", "pipe", "inherit"],
            timeout: 240000,
          });
          p.stdout.on("data", (b) => {
            text += b;
          });
          p.on("close", (c) => {
            rows.push(...text.split("\n").filter(Boolean));
            done(c);
          });
        }),
    ),
  );
  rmSync(file);
  const failed = codes.some((c) => c !== 0);
  if (failed || share) console.log(rows.sort().join("\n"));
  console.log(
    failed
      ? "king-on-the-wall: FAILED"
      : "king-on-the-wall: 30 levels can be won, and it takes aiming, buying and turning the signs",
  );
  process.exit(failed ? 1 : 0);
}
const { levels, play, hand, act, random, DT, Clock, Siege, adGame, adStep, LANES, PADS, CRASH, STONE } = await import(
  lib
);
let bad = 0;
const fail = (...t) => {
  bad++;
  console.log("BAD " + t.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
};
const wins = (l, who, n, tries = 0) => {
  let w = 0;
  for (let i = 1; i <= n; i++) {
    const g = play(l, who, i * 17, tries);
    if (!g.outcome) fail(l.id, who, i * 17, "never ends");
    if (g.outcome?.won) w++;
  }
  return w;
};
const lazy = (l, seed, eye = 2) => {
  const g = new Siege(l, seed * 13),
    rnd = random(seed * 7 + 3);
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = eye * (0.7 + rnd() * 0.6);
      const p = ["bow", "spoon"].find((p) => g.price(p)),
        f = g.foes.filter((f) => f.kind !== "carrot").sort((a, b) => a.y - b.y)[0];
      if (p && g.price(p) <= g.purse) g.buy(p);
      if (f) g.point(f.x, f.y);
    }
    g.step();
    g.events.length = 0;
  }
  return g.outcome?.stars ?? 0;
};
/** Always the cheapest thing, whatever it is, and always the nearest one: by somebody quick, somebody slow, and somebody slow who taps beside it */
const cheapest = (l, seed, [eye, off]) => {
  const g = new Siege(l, seed * 13),
    rnd = random(seed * 7 + 3);
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = eye * (0.7 + rnd() * 0.6);
      const p = PADS.filter((p) => p !== "mend" && g.price(p)).sort((a, b) => g.price(a) - g.price(b))[0],
        f = g.foes.filter((f) => f.kind !== "carrot").sort((a, b) => a.y - b.y)[0];
      if (g.wall < 60 && g.price("mend") && g.price("mend") <= g.purse) g.buy("mend");
      if (p && g.price(p) <= g.purse) g.buy(p);
      if (f) g.point(f.x + (rnd() - 0.5) * 2 * off, f.y + (rnd() - 0.5) * 2 * off);
    }
    g.step();
    g.events.length = 0;
  }
  return g.outcome?.stars ?? 0;
};
/** Buys what is on a list, one after the other, and aims at the lane in danger. The lanes are those of the level's text */
const listed = (l, seed, list) => {
  const g = new Siege(l, seed * 13),
    rnd = random(seed * 7 + 3),
    todo = list.split(" ").map((p) => (g.flipped && /\d/.test(p) ? p[0] + (2 - +p[1]) : p));
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = 1.2 * (0.7 + rnd() * 0.6);
      while (todo.length && g.price(todo[0]) <= g.purse) g.buy(todo.shift());
      act(g, "aims", rnd);
    }
    g.step();
    g.events.length = 0;
  }
  return !!g.outcome?.won;
};
if (how === "table") {
  levels.forEach((l, n) => {
    if (n % of !== +share) return;
    const N = 24,
      out = WHO.map((w) => {
        const g = Array.from({ length: N }, (_, i) => play(l, w, i + 1)),
          won = g.filter((q) => q.outcome?.won),
          avg = (f, a = g) => (a.length ? Math.round(a.reduce((s, q) => s + f(q), 0) / a.length) : "-");
        return (
          `${w} ${String(Math.round((won.length / N) * 100)).padStart(3)}%` +
          (w === "good" || w === "casual"
            ? ` (${avg((q) => q.outcome?.stars ?? 0, won)} stars, wall ${avg((q) => q.wall)}, ${avg((q) => q.t)} s)`
            : "")
        );
      });
    console.log(`${String(n + 1).padStart(2, "0")} ${l.id.padEnd(8)} ${out.join("  ")}`);
  });
  process.exit(0);
}
if (how === "sweep") {
  /* the same levels made tougher, to find where each kind of player starts to lose */
  levels.forEach((l, n) => {
    if (n % of !== +share) return;
    console.log(
      `${String(n + 1).padStart(2, "0")} ${l.id.padEnd(8)} ` +
        [0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5]
          .map(
            (k) =>
              `x${k} ` +
              ["good", "casual", "poor"]
                .map((w) =>
                  String(
                    Math.round((wins({ ...l, tough: l.tough * k, boss: (l.boss ?? 1) * k }, w, 8) / 8) * 100),
                  ).padStart(3),
                )
                .join("/"),
          )
          .join("  "),
    );
  });
  process.exit(0);
}

if (+share === 0) {
  /* the levels: every wave can be read, everything new is explained first, and nothing is asked that cannot be bought */
  if (levels.length !== 30 || new Set(levels.map((l) => l.id)).size !== 30) fail("levels", levels.length);
  const seen = new Set(["turnip"]);
  let had = "";
  for (const l of levels) {
    const g = new Siege(l),
      now = new Set(g.waves.flat().map((q) => q.kind)),
      fresh = [...now].filter((k) => !seen.has(k));
    if (fresh.length > 1) fail(l.id, "brings too much at once", fresh);
    fresh.forEach((k) => seen.add(k));
    if (!l.tip) fail(l.id, "has no tip");
    if (l.shut?.length !== 3 && [...had].some((c) => !l.has.includes(c))) fail(l.id, "takes something away");
    if (l.shut?.length !== 3) had = l.has;
    if (l.shut?.length !== 3 && !PADS.some((p) => g.price(p) && g.price(p) <= g.purse))
      fail(l.id, "nothing to buy at the start");
  }
  /* twice as fast is only the clock: the same moves at the same moments end the same way, however uneven the frames are */
  for (const l of [levels[0], levels[7], levels[14], levels[17]])
    for (const speed of [1, 2]) {
      const g = new Siege(l, 17),
        c = new Clock(DT, [1, 2]),
        own = random(17 * 31 + 5),
        shake = random(speed);
      let wait = 0.8,
        secs = 0;
      c.set(speed);
      while (!g.outcome && secs < 700) {
        const dt = 0.008 + shake() * 0.025;
        secs += dt;
        for (let n = c.take(dt); n > 0 && !g.outcome; n--) {
          wait -= DT;
          if (wait <= 0) {
            wait = 0.45 * (0.7 + own() * 0.6);
            act(g, "good", own, l.habit);
          }
          g.step();
          g.events.length = 0;
        }
      }
      const a = play(l, "good", 17),
        end = (g) => JSON.stringify([g.outcome, g.wall, g.purse, g.t]);
      if (end(a) !== end(g)) fail(l.id, `${speed}x ends in another way`, end(a), end(g));
      if (Math.abs(secs * speed - g.t) > 0.2) fail(l.id, `${speed}x takes`, secs, "seconds for", g.t);
    }
  /* a small field of our own */
  const field = (waves, extra = {}) =>
      new Siege({
        id: "t",
        name: "t",
        tip: "",
        purse: 1000,
        lanes: [0, 1, 2],
        has: "fbsm",
        tough: 1,
        fixed: true,
        first: 0.01,
        waves,
        ...extra,
      }),
    run = (g, until, max = 60) => {
      const all = [];
      while (!until(g, all) && g.t < max && !g.outcome) {
        g.step();
        all.push(...g.events.splice(0));
      }
      return all;
    },
    has = (all, e) => all.some((q) => q.e === e),
    quiet = (g) => {
      g.aim.lane = 0;
      g.aim.y = 1;
    };
  {
    const g = field(["1s 1t8@0.3"]);
    quiet(g);
    const ev = run(g, (_, a) => has(a, "crash"));
    if (!has(ev, "crash") || Math.abs(100 - g.wall - CRASH) > 0.01)
      fail("a stone nobody stops must cost", CRASH, "of wall, not", 100 - g.wall);
  }
  {
    const g = field(["1s 1t4@0.3"]);
    quiet(g);
    g.buy("f1");
    g.buy("f1");
    g.buy("f1");
    const ev = run(g, (_, a) => has(a, "pushed"));
    if (!has(ev, "pushed")) fail("four guards must push a stone back past four turnips");
  }
  {
    const g = field(["1s 1t8@0.3"]);
    g.buy("a1");
    quiet(g);
    run(g, (q) => q.stones[0]?.y < 7);
    const f = g.foes.filter((q) => q.lane === 1);
    if (!f.length || f.some((q) => q.hp < q.max)) fail("arrows must not go through a stone");
    if (!(g.stones[0].hp < STONE)) fail("arrows must hit the stone");
  }
  {
    const g = field(["1s 1t8@0.3"]);
    quiet(g);
    run(g, (q) => q.foes.length > 3 && q.stones[0]?.y < 11);
    const f = g.foes[0];
    g.point(f.x, f.y);
    if (!g.aim.foe) fail("a tap on a turnip must aim at it");
    const n = g.kills;
    run(g, (q) => q.kills > n, g.t + 5);
    if (g.kills <= n) fail("the king must be able to shoot over a stone");
    g.point(0, g.stones[0].y);
    if (!g.aim.stone) fail("a tap on a stone must aim at it");
  }
  {
    const g = field(["0t1"]);
    g.purse = 39;
    if (g.buy("a0") || g.purse !== 39) fail("bought without the money");
    g.purse = 40;
    if (!g.buy("a0") || g.purse !== 0 || g.archers[0] !== 1) fail("buying archers");
    if (g.price("mend")) fail("a whole wall needs no mending");
    g.wall = 50;
    g.purse = 25;
    if (!g.buy("mend") || g.wall !== 70 || g.price("mend") !== 35) fail("mending");
  }
  {
    const g = field(["0o1"]);
    quiet(g);
    run(g, (_, a) => a.some((e) => e.e === "die" && e.kind === "onion"));
    if (g.foes.filter((f) => f.kind === "shallot").length !== 2) fail("an onion must leave two small ones");
  }
  /* signposts: who can read goes over, stones and the big pumpkin don't, unless he has learned it */
  {
    const signs = [[0, 1, 8]];
    for (const on of [false, true]) {
      const g = field(["0t8 0s@2 0B@3"], { signs, boss: 0.1 });
      g.aim.lane = 2;
      if (on) g.turn(0);
      run(g, (q) => q.foes.length > 8 && q.foes.every((f) => f.y < 7 && f.to === null));
      const t = g.foes.filter((f) => f.kind === "turnip");
      if (!t.length || t.some((f) => f.lane !== (on ? 1 : 0)))
        fail("the signpost is", on, "and the turnips went elsewhere");
      if (t.some((f) => Math.abs(f.x - (on ? 0 : -3.2)) > 1.2)) fail("the turnips don't walk in their lane", on);
      if (g.foes.some((f) => f.kind === "boss" && f.lane !== 0)) fail("the big pumpkin can't read");
    }
    const g = field(["0B1"], { signs, boss: 0.1, reads: true });
    g.aim.lane = 2;
    g.turn(0);
    run(g, (q) => q.foes.some((f) => f.kind === "boss" && f.y < 7));
    if (g.foes.find((f) => f.kind === "boss")?.lane !== 1) fail("here the big pumpkin can read");
    const k = field(["0t1 1t1"], { signs: [[1, 0, 8, 2]] });
    run(k, (q) => q.foes.length > 1 && q.foes.every((f) => f.y < 6));
    if (k.foes.some((f) => f.lane === 1)) fail("at a fork in the road nobody walks straight on");
  }
  /* a stone whose pushers have been sent away stands still and falls apart, for no coins */
  {
    const g = field(["0s 0t8@0.5"], { signs: [[0, 1, 8]] });
    g.aim.lane = 2;
    run(g, (q) => q.stones[0]?.y < 7.9);
    g.turn(0);
    const ev = run(g, (_, a) => has(a, "smash") || has(a, "crash"));
    if (!has(ev, "smash") || has(ev, "crash") || ev.find((e) => e.e === "smash").pay)
      fail("a stone nobody pushes must fall apart");
  }
  /* beans jump over forks and stones, and arrows stop them */
  {
    const g = field(["0b4"]);
    g.aim.lane = 2;
    for (let i = 0; i < 3; i++) g.buy("f0");
    const ev = run(g, (q) => q.wall < 100);
    if (!has(ev, "jump") || g.wall >= 100 || g.forks.some((f) => f.hp < f.max))
      fail("beans must jump over the forks to the wall");
    if (g.harm[0]?.by !== "bean" || g.harm[0].lane !== 0) fail("the card must know who it was", g.harm);
    const a = field(["0b4"]);
    a.aim.lane = 2;
    for (let i = 0; i < 3; i++) a.buy("a0");
    run(a, (q) => q.outcome);
    if (!a.outcome?.won || a.wall < 100) fail("archers must stop beans", a.wall);
    const s = field(["0s 0t4@0.5 0b4@1"]);
    s.aim.lane = 2;
    run(s, (q) => q.foes.some((f) => f.kind === "bean" && q.stones[0] && f.y < q.stones[0].y - 1));
    if (!s.foes.some((f) => f.kind === "bean" && s.stones[0] && f.y < s.stones[0].y - 1))
      fail("beans must jump over a stone");
  }
  /* where nobody is for hire no square is sold, on either side, and defeats make the others weaker */
  for (const l of levels.filter((l) => l.shut))
    for (let s = 1; s < 5; s++) {
      const g = new Siege(l, s),
        side = (n) => (g.flipped ? 2 - n : n);
      for (const n of l.shut)
        if (g.price(`a${side(n)}`) || g.price(`f${side(n)}`)) fail(l.id, "sells helpers in lane", n);
      for (const p of new Set(l.gift ?? []))
        if (g.built(p[0] + side(+p[1])) !== l.gift.filter((q) => q === p).length) fail(l.id, "has not got its", p);
      if (l.shut.length === 3 && !(new Siege(l, s, 6).tired < 0.8)) fail(l.id, "defeats don't help");
    }
  {
    const g = field(["0g1"]);
    g.aim.lane = 2;
    const ev = run(g, (_, a) => has(a, "gone"));
    if (!has(ev, "gone") || g.earned || g.wall < 100) fail("a gold carrot must come, laugh and leave");
  }
  /* the ad is lost quickly, with coins in the purse and nothing bought */
  {
    const g = adGame(),
      n = g.purse;
    let bought = false;
    while (!g.outcome && g.t < 40) {
      adStep(g);
      if (g.events.splice(0).some((e) => e.e === "buy")) bought = true;
    }
    if (g.outcome?.won !== false || bought || g.purse < n || g.t < 8 || g.t > 20)
      fail("the fake ad", g.outcome, g.t, g.purse);
  }
  /* the same taps give the same game */
  {
    const print = (g) => JSON.stringify([g.tick, g.wall, g.purse, g.kills, g.foes, g.forks, g.king]),
      a = play(levels[13], "casual", 5),
      b = play(levels[13], "casual", 5);
    if (print(a) !== print(b)) fail("the same game played twice ends differently");
  }
}
/** Turns the signs once at the start and leaves them: which ones is a number, one bit each. Then the bow, a mended wall, and always the
 *  nearest one, quick and exact or slow and beside it. */
const leftAlone = (l, seed, which, [eye, off]) => {
  const g = new Siege(l, seed * 13),
    rnd = random(seed * 7 + 3);
  g.signs.forEach((_, n) => (which >> n) & 1 && g.turn(n));
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = eye * (0.7 + rnd() * 0.6);
      const p = ["bow", "spoon"].find((p) => g.price(p)),
        f = g.foes.filter((f) => f.kind !== "carrot").sort((a, b) => a.y - b.y)[0];
      if (g.wall < 60 && g.price("mend") && g.price("mend") <= g.purse) g.buy("mend");
      if (p && g.price(p) <= g.purse) g.buy(p);
      if (f) g.point(f.x + (rnd() - 0.5) * 2 * off, f.y + (rnd() - 0.5) * 2 * off);
    }
    g.step();
    g.events.length = 0;
  }
  return !!g.outcome?.won;
};
/** The levels with signposts and beans. The two who do as the tip says win; whoever leaves the signs alone, turns them all on for good or
 *  turns them every few seconds doesn't, nor who buys nearly only forks against beans or taps anywhere. All look a little less often
 *  than on the old levels, tap a moment late and a little beside it. On the first one the sign may stay turned: it teaches it. In "read" any
 *  turning sends some pushers away from their stone, so it wins now and then, but less often than the tip. */
const later = (l, n) => {
  const N = 12,
    h = l.habit ?? {},
    got = {},
    all = [1, 1, 1],
    one = [1, 1, 1];
  for (const [a, b] of l.signs ?? []) {
    one[a] = 0.3;
    one[b] = 1.6;
  }
  const count = (who, habit = h) => {
    let w = 0;
    for (let i = 1; i <= N; i++) if (hand(l, who, i * 17, habit).outcome?.won) w++;
    return w;
  };
  const need = (name, w, lo, hi) => {
    got[name] = w;
    if (w < lo || w > hi) fail(`${n + 1} ${l.id}: ${name} wins ${w}, should be ${lo} to ${hi}`);
  };
  need("good", count("good"), 9, N);
  need("casual", count("casual"), 6, N);
  if (l.signs) {
    const two = (sign, lanes) => count("good", { ...h, sign, lanes }) + count("casual", { ...h, sign, lanes });
    need("never", two("never", all), 0, 6);
    if (l.id !== "way") need("always", two("always", one), 0, 17);
    if (l.id !== "way") need("swing", two("swing", h.lanes), 0, l.id === "read" ? 16 : 12);
  }
  /* the last level asks again and again who belongs where; in the others one way of turning them may do now and then, best in "read" */
  if (l.signs && l.id !== "way") {
    let most = 0;
    for (let which = 1; which < 1 << l.signs.length; which++) {
      let w = 0;
      for (let i = 1; i <= 3 * N; i++)
        if (
          leftAlone(
            l,
            i,
            which,
            [
              [0.8, 0],
              [1.4, 0.4],
              [2.6, 0.8],
            ][i % 3],
          )
        )
          w++;
      most = Math.max(most, w);
    }
    need("signs turned once", most, 0, l.id === "reader" ? 6 : l.id === "read" ? 21 : 15);
  }
  if (l.id === "gold") need("no gold", count("good", { ...h, gold: false }), 0, 3);
  if (["beans", "salad", "over", "purse"].includes(l.id)) need("only forks", count("good", { ...h, forks: 9 }), 0, 4);
  /* only the bow, then only the spoon, and always the nearest one, by somebody quick and somebody slow: hardly ever two stars */
  if (l.shut?.length !== 3) {
    let two = 0;
    for (let i = 1; i <= N; i++) for (const eye of [0.8, 2]) if (lazy(l, i, eye) >= 2) two++;
    need("only bow and spoon", two, 0, 3);
    let three = 0;
    for (let i = 1; i <= 2 * N; i++)
      if (
        cheapest(
          l,
          i,
          [
            [1, 0],
            [2, 0],
            [3, 1],
          ][i % 3],
        ) === 3
      )
        three++;
    need("always the cheapest", three, 0, l.id === "purse" ? 3 : 6);
  }
  /* one purse: beans come in one lane only, and it matters who stands where */
  if (l.id === "purse") {
    if (l.waves.some((w) => /[12]b/.test(w)) || l.waves.some((w) => /0[^b]/.test(w)))
      fail(l.id, "beans and only beans belong in the one lane");
    const list = (name, text, lo, hi) => {
      let w = 0;
      for (let i = 1; i <= N; i++) if (listed(l, i, text)) w++;
      need(name, w, lo, hi);
    };
    list("the lanes first", "a0 f1 f2 bow bow spoon a0 f1 f2", 9, N);
    list("the king first", "bow bow bow spoon a0 f1 f2", 9, N);
    list("the wrong helpers", "bow bow bow spoon f0 a1 a2 f0", 0, 3);
    list("nothing in the lanes", "bow bow bow spoon spoon", 0, 3);
  }
  const poor = wins(l, "poor", N);
  need("poor", poor, 0, 10);
  need("idle", wins(l, "idle", 1), 0, 0);
  need("still", wins(l, "still", N), 0, 5);
  need("buys", wins(l, "buys", N), 0, 2);
  need("aims", wins(l, "aims", N), 0, 5);
  if (got.good + got.casual <= poor * 1.6) fail(`${n + 1} ${l.id}: playing well hardly matters`, got);
  let odd = 0;
  for (let s = 1; s < 4; s++)
    play(l, "casual", s, 0, (g) => {
      for (const f of g.foes)
        if (
          !(f.y >= 0 && f.y < 16) ||
          !(Math.abs(f.x) < 4.6) ||
          !(f.hp <= f.max) ||
          (f.to === null && Math.abs(f.x - LANES[f.lane]) > 1.4)
        )
          odd++;
      if (!(g.wall >= 0 && g.wall <= 100) || g.purse < 0 || g.forks.length > 12 || !Number.isFinite(g.king.x)) odd++;
    });
  if (odd) fail(l.id, "impossible numbers", odd);
  console.log(`${n + 1} ${l.id} ${JSON.stringify(got)}`);
};
/* ---------- simulated players. The numbers leave room: `table` shows the real rates, well inside them ---------- */
levels.forEach((l, n) => {
  if (n % of !== +share) return;
  if (n >= 15) return later(l, n);
  const N = 12,
    late = n >= 3,
    got = {};
  const need = (who, lo, hi, tries = 0) => {
    const w = wins(l, who, N, tries);
    got[who + (tries ? "+" : "")] = w;
    if (w < lo || w > hi)
      fail(
        `${n + 1} ${l.id}: ${who}${tries ? " after a few defeats" : ""} wins ${w} of ${N}, should be ${lo} to ${hi}`,
      );
  };
  need("good", 8, N);
  need("casual", 5, N);
  need("poor", n < 3 ? 5 : 0, late ? 10 : N);
  need("poor", 1, N, 6);
  need("idle", 0, 0);
  need("still", 0, 3);
  need("buys", 0, 2);
  need("aims", 0, n ? 2 : 9);
  if (late) need("archers", 0, 3);
  if (late && got.good + got.casual <= got.poor * 2) fail(`${n + 1} ${l.id}: playing well hardly matters`, got);
  /* the lazy way: only the king's bow, then only the spoon, and always the nearest one. On these two levels it is still good */
  if (l.has.includes("b")) {
    let three = 0;
    for (let i = 1; i <= N; i++) if (lazy(l, i) === 3) three++;
    got.lazy = three;
    if (three > N / 3 && !["cabbage", "twins"].includes(l.id))
      fail(`${n + 1} ${l.id}: only the bow and the spoon gets three stars in ${three} of ${N}`);
  }
  let hp = 0;
  for (let s = 1; s < 5; s++)
    play(l, "casual", s, 0, (g) => {
      for (const f of g.foes) if (!(f.y >= 0 && f.y < 16) || !(f.hp <= f.max)) hp++;
      if (!(g.wall >= 0 && g.wall <= 100) || g.purse < 0 || g.forks.length > 12 || !Number.isFinite(g.king.x)) hp++;
    });
  if (hp) fail(l.id, "impossible numbers", hp);
  console.log(`${String(n + 1).padStart(2, "0")} ${l.id} ${JSON.stringify(got)}`);
});
process.exit(bad ? 1 : 0);
