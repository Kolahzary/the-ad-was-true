// The rules are right, and simulated players show that every night can be won and that looking after people matters.
// node test.mjs          everything, on up to four cores
// node test.mjs table    how often each kind of player wins each night, for balancing
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
process.chdir(import.meta.dirname);
const [, , share, of, lib, only] = process.argv;
if (lib === undefined) {
  const file = `./node_modules/.cache/town-${process.pid}.mjs`,
    n = Math.max(1, Math.min(4, availableParallelism() >> 1)),
    rows = [];
  mkdirSync("node_modules/.cache", { recursive: true });
  await build({
    stdin: {
      contents: `export * from "./src/rules"; export * from "./src/levels"; export * from "./src/players"; export * from "./src/words";`,
      resolveDir: ".",
    },
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: file,
  });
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
  if (failed || share === "table")
    console.log(
      rows
        .sort()
        .map((r) => r.slice(3))
        .join("\n"),
    );
  console.log(
    failed ? "freezing-town: FAILED" : "freezing-town: 12 nights are right, and looking after people wins them",
  );
  process.exit(failed ? 1 : 0);
}
const K = await import(lib),
  {
    HZ,
    HEAT,
    COST,
    CAP,
    READY,
    SITE,
    FIRE,
    levels,
    chapters,
    night,
    Town,
    playNight,
    silly,
    coldAt,
    reach,
    turn,
    random,
    morning,
  } = K;
let bad = 0;
const say = (n, t) => console.log(String(n).padStart(2, "0") + " " + t),
  fail = (n, ...t) => {
    bad++;
    say(n, "BAD " + t.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
  };
const ok = (n, yes, ...t) => {
  if (!yes) fail(n, ...t);
};
const near = (a, b) => Math.abs(a - b) < 1e-6;
const plain = (over = {}) => ({
  id: "x",
  name: "x",
  people: 4,
  need: 1,
  stars: [4, 3],
  wood: 10,
  heat: 60,
  cold: 10,
  storms: [],
  dawn: 100,
  ...over,
});
const run = (g, seconds, each) => {
  for (let i = 0; i < seconds * HZ && !g.outcome; i++) {
    g.tick();
    each?.(g);
  }
  return g;
};
const print = (g) =>
  JSON.stringify([
    g.ticks,
    g.heat,
    g.stock,
    g.crew,
    g.trees,
    g.outcome,
    g.pads.map((p) => p.level),
    g.people.map((p) => [p.x, p.y, p.warm, p.state]),
  ]);

/* ---------- the rules, one by one ---------- */
const rules = [
  [
    "the fire burns down, and wood brings it back up",
    (n) => {
      const g = new Town(plain());
      run(g, 5);
      ok(n, g.heat < 60 && g.heat > 40, "heat after 5 s", g.heat);
      const h = g.heat;
      ok(n, g.feed() && near(g.heat, h + HEAT.wood) && g.stock.wood === 9, "one log", g.heat, g.stock);
      while (g.feed());
      ok(n, g.heat <= CAP && g.stock.wood > 0, "a full fire takes no more", g.heat, g.stock);
      const e = new Town(plain({ wood: 0 }));
      ok(n, !e.feed() && e.events.some((x) => x.e === "empty"), "nothing to burn");
      const c = new Town(plain({ coal: 1, heat: 20 }));
      c.feed();
      ok(n, c.stock.coal === 0 && near(c.heat, 20 + HEAT.coal), "coal goes first");
    },
  ],
  [
    "a colder night and a smaller fire both make the warm circle smaller",
    (n) => {
      for (let h = 5; h < 100; h += 5)
        for (let c = 10; c < 42; c += 4)
          ok(n, reach(h, c) > reach(h, c + 4) && reach(h + 5, c) > reach(h, c), "reach", h, c);
      ok(n, reach(0, 10) === 0, "a dead fire warms nobody");
    },
  ],
  [
    "storms come when the sky says so",
    (n) => {
      const l = plain({ storms: [{ at: 20, len: 10, cold: 30 }] }),
        g = new Town(l),
        seen = [];
      run(g, 40, () => {
        for (const e of g.events)
          if (e.e === "warn" || e.e === "storm") seen.push([e.e, e.on ?? null, Math.round(g.time)]);
        g.events.length = 0;
      });
      ok(
        n,
        JSON.stringify(seen) ===
          JSON.stringify([
            ["warn", null, 10],
            ["storm", true, 20],
            ["storm", false, 30],
          ]),
        "seen",
        seen,
      );
      ok(n, coldAt(l, 19) === 10 && coldAt(l, 25) === 30 && coldAt(l, 31) === 10, "cold");
    },
  ],
  [
    "people fetch wood, and come home for the bell",
    (n) => {
      const g = new Town(plain({ wood: 0, heat: 90 }));
      ok(n, g.send("wood", 1) && !g.send("coal", 1), "wood yes, coal without a mine no");
      run(g, 30);
      ok(n, g.stock.wood >= 2, "wood after 30 s", g.stock);
      for (let i = 0; i < 9; i++) g.send("wood", 1);
      ok(n, g.crew.wood === 4, "never more than there are people", g.crew);
      run(g, 6);
      ok(
        n,
        g.people.some((p) => p.state === "out" || p.state === "work"),
        "out",
      );
      g.bell();
      run(g, 12);
      ok(
        n,
        g.people.every((p) => p.state === "rest"),
        "home",
        g.people.map((p) => p.state),
      );
    },
  ],
  [
    "freezing, fetching and thawing",
    (n) => {
      const g = new Town(plain({ heat: 95, wood: 50, cold: 20 })),
        p = g.people[0],
        hot = () => {
          if (g.heat < 80) g.feed();
        };
      p.x = 80;
      p.y = 150;
      p.warm = 0.001;
      p.state = "work";
      p.job = "wood";
      p.t = 5;
      g.crew.wood = 1;
      run(g, 1, hot);
      ok(n, p.state === "frozen", "frozen", p.state);
      g.crew.wood = 0;
      ok(n, g.help(0) && !g.help(0), "one helper, not two");
      run(g, 16, hot);
      ok(n, p.state === "rest" && p.warm > 0.3, "thawed", p.state, p.warm);
      const q = new Town(plain({ heat: 95, wood: 50, cold: 20 })),
        r = q.people[0];
      r.x = 80;
      r.y = 150;
      r.warm = 0.001;
      r.state = "work";
      r.job = "wood";
      r.t = 5;
      q.crew.wood = 1;
      run(q, 1);
      q.crew.wood = 0;
      run(q, 16);
      ok(n, r.state === "frozen", "still waiting after 17 s");
      run(q, 4);
      ok(n, r.state === "lost" && q.alive === 3 && q.lostOut === 1, "lost after 20 s", r.state);
    },
  ],
  [
    "the gate",
    (n) => {
      const l = plain({ guests: [{ at: 5, n: 2, warm: 0.5 }] }),
        a = run(new Town(l), 6),
        b = run(new Town(l), 6),
        c = run(new Town(l), 25);
      ok(n, a.gate?.n === 2 && a.answer(true) && a.alive === 6 && a.gate === null, "let in");
      ok(n, b.answer(false) && b.alive === 4 && b.sent === 2, "sent away");
      ok(n, c.gate === null && c.sent === 2, "they do not wait for ever");
    },
  ],
  [
    "building",
    (n) => {
      const g = new Town(
          plain({
            wood: COST.house + COST.stove + COST.furnace,
            houses: 1,
            stoves: true,
            bigger: 1,
            people: 12,
            heat: 60,
          }),
        ),
        cap = g.cap;
      ok(
        n,
        [0, 1, 2].every((i) => g.build(i)) && g.stock.wood === 0 && !g.build(0),
        "three things, all the wood",
        g.stock,
      );
      ok(n, g.cap > cap && g.stoveAt("wood") && g.warmAt(g.pads[1]), "they work");
      const cold = (houses) => {
        const t = new Town(plain({ people: 3, wood: 10, heat: 0.01, cold: 30, houses, need: 0 }));
        if (houses) t.build(0);
        run(t, 12);
        return Math.min(...t.people.map((p) => p.warm));
      };
      ok(n, cold(1) > cold(0) + 0.3, "a house keeps people warm without a fire", cold(1), cold(0));
    },
  ],
  [
    "every trip takes a tree",
    (n) => {
      const g = new Town(plain({ trees: 3, wood: 60, heat: 90, dawn: 200 }));
      for (let i = 0; i < 4; i++) g.send("wood", 1);
      let fed = 0;
      run(g, 100, () => {
        if (g.heat < 80 && g.feed()) fed++;
      });
      ok(n, g.trees <= 0 && g.stock.wood + fed <= 60 + 6 * 2, "wood", g.stock.wood + fed, g.trees);
    },
  ],
  [
    "the bell button tells the truth about who still gets home",
    (n) => {
      let comfy = 0,
        lost = 0,
        lived = 0;
      for (const l of levels)
        for (const s of l.storms)
          for (const off of [-K.RING, -1, 1, 3, 5]) {
            const g = new Town(l, 2),
              rnd = random(9);
            while (!g.outcome && g.time < s.at + off) {
              if (g.ticks % 45 === 0) turn(g, "careful", rnd);
              if (g.home && g.time > s.at - K.WARN) g.bell();
              g.tick();
            }
            if (g.outcome) continue;
            if (g.home) g.bell();
            const said = g.away.map((p) => [p.id, g.arrives(p)]),
              o = g.odds,
              froze = new Set(),
              until = g.time + 14,
              heat = g.heat;
            ok(n, o.out === said.length && o.lost === said.filter(([, w]) => w <= 0).length, "counts", o);
            if (off === -K.RING) ok(n, o.lost === 0, l.id, "the bell in the forecast comes too late", s, o);
            g.bell();
            while (!g.outcome && g.time < until) {
              g.heat = heat;
              /* it speaks of the fire as it is now */ g.tick();
              for (const p of g.people) if (p.state === "frozen" && p.outside) froze.add(p.id);
            }
            for (const [id, w] of said)
              if (w >= K.CLOSE) {
                comfy++;
                ok(n, !froze.has(id), l.id, "said they get home, but they froze", s.at, off, w);
              } else if (w <= 0) {
                lost++;
                if (!froze.has(id)) lived++;
              }
          }
      ok(
        n,
        comfy > 300 && lost > 100 && lived <= lost * 0.15,
        "comfortable",
        comfy,
        "lost",
        lost,
        "of those lived",
        lived,
      );
    },
  ],
  [
    "the end: enough people at dawn, or too few",
    (n) => {
      const a = run(new Town(plain({ dawn: 5 })), 9);
      ok(n, a.outcome?.won && a.stars === 3, "dawn", a.outcome);
      const b = run(new Town(plain({ heat: 0, wood: 0, cold: 40, need: 3 })), 99);
      ok(n, b.outcome && !b.outcome.won, "cold", b.outcome);
      /* all the wood at once and nobody sent out: ice at dawn, and the card says so */
      const c = run(new Town(levels[0]), 200, (g) => g.feed()),
        said = (g) => morning(g.outcome.saved, g.people.length - g.outcome.saved, g.outcome.ice);
      ok(n, c.outcome?.won && c.outcome.ice > 0 && /solid ice/.test(said(c)), "ice at dawn", c.outcome, said(c));
      ok(n, a.outcome.ice === 0 && said(a) === "All 4 made it to the morning.", "nobody froze", said(a));
      ok(n, /^3 people made it. 1 did not. But 1 of them was solid ice/.test(morning(3, 1, 1)), morning(3, 1, 1));
    },
  ],
  [
    "the fake ad is lost, and the same night can be won",
    (n) => {
      const g = new Town(levels[0], 1);
      while (!g.outcome) {
        silly(g, g.time);
        g.tick();
      }
      ok(n, !g.outcome.won && g.time < 60, "ad", g.outcome, g.time);
      ok(n, playNight(levels[0], "careful", 1).outcome.won, "won for real");
    },
  ],
  [
    "what a night uses is explained first, one thing at a time",
    (n) => {
      const known = new Set(),
        ids = new Set();
      levels.forEach((l, i) => {
        const f = l.fresh ?? [];
        ok(n, f.length <= (i ? 1 : 3), l.id, "explains too much");
        f.forEach((x) => known.add(x));
        for (const [has, name] of [
          [l.guests, "gate"],
          [l.houses, "house"],
          [l.mine, "coal"],
          [l.stoves, "stove"],
          [l.bigger, "furnace"],
          [l.trees, "trees"],
        ])
          ok(n, !has || known.has(name), l.id, "uses", name);
        ids.add(l.id);
      });
      ok(
        n,
        ids.size === 12 && chapters.length === 3 && chapters.every((c) => c.levels.length === 4),
        "12 nights in 3 chapters",
      );
    },
  ],
];
const sound = (n, l) => {
  // a night that makes sense, whoever wrote it
  const all = l.people + (l.guests ?? []).reduce((a, g) => a + g.n, 0);
  ok(n, l.dawn >= 60 && l.dawn <= 185, l.id, "takes", l.dawn, "s");
  ok(
    n,
    l.need <= all && l.stars[0] <= all && l.stars[0] > l.stars[1] && l.stars[1] >= l.need,
    l.id,
    "stars",
    l.need,
    l.stars,
    all,
  );
  l.storms.forEach((s, i) =>
    ok(
      n,
      s.at >= 15 &&
        s.at + s.len < l.dawn &&
        s.cold > l.cold &&
        s.cold < 55 &&
        (!i || s.at >= l.storms[i - 1].at + l.storms[i - 1].len + 10),
      l.id,
      "storm",
      i,
      s,
    ),
  );
  for (const g of l.guests ?? []) ok(n, g.at + 15 < l.dawn, l.id, "late guests");
};
const same = (n, l) => {
  // the same night and taps end the same, however the picture is drawn
  const a = playNight(l, "careful", 3),
    b = playNight(l, "careful", 3);
  ok(n, print(a) === print(b), l.id, "played twice, two endings");
  const first = new Town(l, 5),
    rnd = random(9);
  while (!first.outcome) {
    if (first.ticks % 60 === 0) turn(first, "careful", rnd);
    first.tick();
  }
  for (const fps of [30, 60, 144]) {
    const g = new Town(l, 5),
      again = random(9);
    let t = 0;
    while (!g.outcome && t < 400) {
      /* every whole second the same decision */ if (g.ticks % 60 === 0) turn(g, "careful", again);
      const to = g.ticks + 60;
      while (g.ticks < to && !g.outcome) {
        const step = Math.min(1 / fps, (to - g.ticks) / HZ);
        g.advance(step);
        t += step;
      }
    }
    ok(
      n,
      g.outcome?.won === first.outcome.won && g.outcome.saved === first.outcome.saved && g.ticks === first.ticks,
      l.id,
      "at",
      fps,
      "frames a second",
      g.outcome,
      first.outcome,
    );
  }
};
const wins = (l, kind, runs, lag) => {
  let won = 0,
    stars = 0;
  for (let i = 1; i <= runs; i++) {
    const g = playNight(l, kind, i, undefined, lag);
    if (g.outcome.won) {
      won++;
      stars += g.stars;
    }
  }
  return { won: won / runs, stars: stars / runs };
};

const tasks = [];
if (only === "table") {
  const kinds = [...K.KINDS, "nobuild", "alone"],
    row = (l) =>
      l.id.padEnd(14) +
      kinds
        .map((k) => {
          const w = wins(l, k, 40);
          return `${k} ${String(Math.round(w.won * 100)).padStart(3)}% ${w.stars.toFixed(1)}`.padEnd(18);
        })
        .join("");
  levels.forEach((l) => tasks.push((n) => say(n, row(l))));
  for (const q of [1, 2, 3, 5, 8, 12, 20, 35, 50, 80]) tasks.push((n) => say(n, row(night(q))));
} else {
  tasks.push((n) => {
    for (const [what, f] of rules) {
      const was = bad;
      f(n);
      if (bad > was) say(n, "    in: " + what);
    }
  });
  levels.forEach((l, i) =>
    tasks.push((n) => {
      sound(n, l);
      same(n, l);
      const N = 16,
        w = Object.fromEntries(
          ["careful", "slow", "stoker", "greedy", "random", "late"].map((k) => [k, wins(l, k, N)]),
        ),
        idle = wins(l, "idle", 2),
        show = Object.entries(w)
          .map(([k, v]) => `${k} ${v.won.toFixed(2)}`)
          .join(", ");
      ok(n, w.careful.won >= 0.8, l.id, "a careful player should win", show);
      ok(n, w.slow.won >= 0.5, l.id, "a slow player should win more often than not", show);
      ok(n, idle.won === 0, l.id, "doing nothing should lose");
      if (i >= 2)
        for (const k of ["stoker", "greedy", "random"])
          ok(n, w[k].won <= 0.35 && w.careful.won - w[k].won >= 0.5, l.id, k, "should lose far more often", show);
      if (i)
        ok(
          n,
          w.careful.stars > w.random.stars + 0.3,
          l.id,
          "care should bring more stars than tapping anything",
          w.careful,
          w.random,
        );
      if (l.guests && l.need > l.people)
        ok(n, wins(l, "alone", 3).won === 0, l.id, "nobody let in should not be enough");
    }),
  );
  /* one mistake costs people, but not the night: the bell four seconds late */
  tasks.push((n) => {
    const list = levels.map((l) => [wins(l, "late", 6), wins(l, "careful", 6)]),
      sum = (k, i) => list.reduce((a, x) => a + x[i][k], 0) / list.length;
    ok(n, sum("won", 0) >= 0.55, "a late bell should usually be forgiven", sum("won", 0));
    ok(n, sum("stars", 0) < sum("stars", 1) - 0.1, "but it should cost stars", sum("stars", 0), sum("stars", 1));
  });
  /* from chapter 1 into chapter 2 it gets harder step by step: no wall, and no holiday either */
  for (const id of ["knock-knock", "four-walls", "black-gold"])
    tasks.push((n) => {
      const l = levels.find((x) => x.id === id),
        [three, four, five, eight] = [3, 4, 5, 8].map((lag) => wins(l, "late", 40, lag)),
        show = `3 s ${three.won}, 4 s ${four.won}, 5 s ${five.won}, 8 s ${eight.won}`;
      ok(
        n,
        four.won >= 0.85 && three.won >= 0.9 && (three.won + four.won + five.won) / 3 >= 0.7,
        id,
        "a late bell should be forgiven",
        show,
      );
      ok(n, five.won < three.won && five.stars < 2.4 && eight.won <= 0.3, id, "but not a very late one", show);
    });
  tasks.push((n) => {
    const worst = levels.slice(0, 8).map((l) => Math.max(...l.storms.map((s) => s.cold)));
    ok(
      n,
      worst.every((c, i) => !i || (c >= worst[i - 1] && c <= worst[i - 1] + 4)),
      "the worst storm of each night should be a bit colder than the one before",
      worst,
    );
  });
  levels.slice(6).forEach((l) =>
    tasks.push((n) => {
      const w = wins(l, "late", 16);
      ok(n, w.stars <= 2.8, l.id, "a late bell should still cost stars in the later nights", w);
    }),
  );
  tasks.push((n) => {
    for (let q = 1; q <= 60; q++) if (q % 6 === 0) sound(n, night(q));
  });
  for (const q of [1, 2, 4, 7, 11, 16, 25, 50, 200])
    tasks.push((n) => {
      const l = night(q);
      sound(n, l);
      ok(n, JSON.stringify(l) === JSON.stringify(night(q)), l.id, "made twice, two nights");
      const c = wins(l, "careful", 8),
        s = wins(l, "slow", 8),
        g = wins(l, "greedy", 4),
        k = wins(l, "stoker", 4),
        i = wins(l, "idle", 1);
      ok(
        n,
        c.won >= 0.75 && s.won >= 0.5 && g.won <= 0.5 && k.won <= 0.5 && i.won === 0,
        l.id,
        "careful",
        c,
        "slow",
        s,
        "greedy",
        g,
        "stoker",
        k,
      );
    });
}
tasks.forEach((f, i) => {
  if (i % +of === +share) f(i + 1);
});
process.exit(bad ? 1 : 0);
