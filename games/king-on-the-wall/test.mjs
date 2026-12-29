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
    failed ? "king-on-the-wall: FAILED" : "king-on-the-wall: 15 levels can be won, and it takes aiming and buying",
  );
  process.exit(failed ? 1 : 0);
}
const { levels, play, act, random, DT, Clock, Siege, adGame, adStep, PADS, CRASH, STONE } = await import(lib);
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
const lazy = (l, seed) => {
  const g = new Siege(l, seed * 13),
    rnd = random(seed * 7 + 3);
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = 2 * (0.7 + rnd() * 0.6);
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
  if (levels.length !== 15 || new Set(levels.map((l) => l.id)).size !== 15) fail("levels", levels.length);
  const seen = new Set(["turnip"]);
  let had = "";
  for (const l of levels) {
    const g = new Siege(l),
      now = new Set(g.waves.flat().map((q) => q.kind)),
      fresh = [...now].filter((k) => !seen.has(k));
    if (fresh.length > 1) fail(l.id, "brings too much at once", fresh);
    fresh.forEach((k) => seen.add(k));
    if (!l.tip) fail(l.id, "has no tip");
    if ([...had].some((c) => !l.has.includes(c))) fail(l.id, "takes something away");
    had = l.has;
    if (!PADS.some((p) => g.price(p) && g.price(p) <= g.purse)) fail(l.id, "nothing to buy at the start");
  }
  /* twice as fast is only the clock: the same moves at the same moments end the same way, however uneven the frames are */
  for (const l of [levels[0], levels[7], levels[14]])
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
            act(g, "good", own);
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
/* ---------- simulated players. The numbers leave room: `table` shows the real rates, well inside them ---------- */
levels.forEach((l, n) => {
  if (n % of !== +share) return;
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
