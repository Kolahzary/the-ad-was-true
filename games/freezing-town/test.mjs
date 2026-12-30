// The rules are right, and simulated players show that every night can be won and that looking after people matters.
// node test.mjs          everything, on up to four cores
// node test.mjs table    how often each kind of player wins each night, for balancing
import { build } from "esbuild";
import { mkdirSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import { begin, parts, through } from "../../tools/parts.mjs";
process.chdir(import.meta.dirname);
const [, , share, of, lib, only] = process.argv;
if (lib === undefined) {
  const file = `./node_modules/.cache/town-${process.pid}.mjs`,
    n = Math.max(1, Math.min(4, availableParallelism() >> 1));
  mkdirSync("node_modules/.cache", { recursive: true });
  await build({
    stdin: {
      contents: `export * from "./src/rules"; export * from "./src/levels"; export * from "./src/players"; export * from "./src/scouts"; export * from "./src/words";`,
      resolveDir: ".",
    },
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: file,
  });
  const { rows, faults, failed } = await parts(n, [file, share ?? ""]);
  rmSync(file);
  if (failed || share === "table")
    console.log(
      rows
        .sort()
        .map((r) => r.slice(3))
        .join("\n"),
    );
  if (faults.length) console.log(faults.join("\n"));
  console.log(
    failed ? "freezing-town: FAILED" : "freezing-town: 24 nights are right, and looking after people wins them",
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
    why,
    scoutNight,
    LOGS,
    BURN,
    EMBERS,
    OLD,
  } = K,
  first = levels.slice(0, OLD),
  later = levels.slice(OLD);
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
    "a small fire thaws who lies next to it, and they stay until they are warm enough to walk",
    (n) => {
      const l = plain({
          heat: 90,
          wood: 60,
          cold: 33,
          fires: [{ x: 360, y: 285 }],
          strays: [{ at: 2, x: 372, y: 300 }],
        }),
        warm = (g) => g.heat < 80 && g.feed(),
        g = run(new Town(l), 3, warm),
        p = g.people[4],
        had = g.stock.wood;
      ok(n, g.alive === 5 && p.state === "frozen" && p.coming, "somebody lies in the snow", g.people.length);
      ok(n, g.light(0) && g.stock.wood === had - LOGS && !g.light(0), "three logs, and it takes no more yet", g.stock);
      run(g, 4, warm);
      const x = p.x;
      ok(n, p.state === "rest" && p.x === x && p.warm < 0.7, "thawed, and still at the small fire", p.state, p.warm);
      run(g, 14, warm);
      ok(n, !p.coming && p.state === "rest" && Math.hypot(p.x - FIRE.x, p.y - FIRE.y) < 130, "home", p.x, p.y, p.state);
      const o = run(new Town(l), 3, warm);
      run(o, 20, warm);
      ok(n, o.people[4].state === "lost" && o.lostFar === 1, "nobody came and nothing burned", o.people[4].state);
      const f = new Town(l);
      f.light(0);
      run(f, BURN - EMBERS - 1, warm);
      ok(n, !f.light(0), "still burning well");
      run(f, 2, warm);
      ok(n, f.light(0) && f.fires[0].left > BURN, "one can add before it is out", f.fires[0].left);
    },
  ],
  [
    "whoever comes on foot needs a light in a storm, and none on a calm night",
    (n) => {
      const night = (cold, lit) => {
        const g = new Town(
          plain({
            heat: 90,
            wood: 90,
            cold,
            fires: [{ x: 360, y: 285 }],
            walkers: [{ at: 1, n: 3, x: 440, y: 280, warm: 0.6 }],
          }),
        );
        return run(g, 20, () => {
          if (g.heat < 85) g.feed();
          if (lit) g.light(0);
        });
      };
      const there = (g) => g.people.slice(4).filter((p) => p.state === "rest" && !p.coming).length;
      ok(n, night(12, false).people.length === 7 && there(night(12, false)) === 3, "calm", there(night(12, false)));
      ok(n, there(night(38, false)) === 0 && there(night(38, true)) === 3, "storm", there(night(38, true)));
    },
  ],
  [
    "a night that gets colder, and one that gets milder",
    (n) => {
      const l = plain({ cold: 10, colder: 20, dawn: 100 }),
        m = plain({ cold: 30, colder: -20, dawn: 100 });
      ok(n, coldAt(l, 0) === 10 && near(coldAt(l, 50), 20) && near(coldAt(l, 100), 30), "colder", coldAt(l, 50));
      ok(n, coldAt(m, 0) === 30 && near(coldAt(m, 50), 20) && near(coldAt(m, 100), 10), "milder", coldAt(m, 50));
    },
  ],
  [
    "the card after a loss says what happened, and only what can still be done",
    (n) => {
      const lose = (l, each) => {
        const g = run(new Town(l), 400, each);
        ok(n, g.outcome && !g.outcome.won, l.id, "should be lost", g.outcome);
        return why(g);
      };
      const all = plain({
          people: 12,
          need: 11,
          wood: 30,
          heat: 60,
          storms: [{ at: 20, len: 40, cold: 42 }],
          houses: 1,
        }),
        some = (g) => g.heat < 45 && g.feed();
      ok(n, /Build houses/.test(lose(all, some)), "a free place", lose(all, some));
      const built = (g) => {
        g.build(0);
        some(g);
      };
      ok(n, /All houses stand/.test(lose(all, built)), "all houses stand", lose(all, built));
      const broke = lose({ ...all, wood: 10, heat: 60 }, (g) => (g.build(0), g.heat < 30 && g.feed()));
      ok(n, /nothing left to burn/.test(broke), "all the wood in a house", broke);
      const at = (id) => levels.find((l) => l.id === id),
        feed = (g) => g.heat < 80 && g.feed();
      ok(n, /in the snow/.test(lose({ ...at("somebody-out-there"), wood: 99 }, feed)), "nobody fetched them");
      ok(n, /on their way/.test(lose({ ...at("on-foot"), wood: 99 }, feed)), "no light on the road");
      const gate = lose({ ...at("gate-in-the-storm"), wood: 99 }, (g) => (feed(g), g.gate && g.answer(true)));
      ok(n, /at the gate/.test(gate), "no light at the gate", gate);
      const habit = (id) => why(playNight(at(id), "careful", 1));
      ok(n, /every little wind/.test(habit("little-winds")), "rang for every wind", habit("little-winds"));
      ok(n, /when it is milder/.test(habit("milder")), "sent them too early", habit("milder"));
      for (const l of levels) {
        const said = l.tip?.match(/([A-Z][a-z]+) people must see the sun/)?.[1].toLowerCase();
        if (said)
          ok(n, "zero one two three four five six seven eight nine ten".split(" ")[l.need] === said, l.id, l.tip);
      }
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
            if (off === -K.RING && !l.nobell)
              ok(n, o.lost === 0, l.id, "the bell in the forecast comes too late", s, o);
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
          [l.strays, "stray"],
          [l.fires, "fire"],
          [l.walkers, "walk"],
          [l.nobell, "nobell"],
        ])
          ok(n, !has || known.has(name), l.id, "uses", name);
        ids.add(l.id);
      });
      ok(
        n,
        ids.size === 24 && chapters.length === 6 && chapters.every((c) => c.levels.length === 4) && OLD === 12,
        "24 nights in 6 chapters",
      );
    },
  ],
];
const sound = (n, l) => {
  // a night that makes sense, whoever wrote it
  const all = [...(l.guests ?? []), ...(l.walkers ?? [])].reduce((a, g) => a + g.n, l.people) + (l.strays ?? []).length;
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
  /* a finger has to be able to choose between a small fire and whoever lies next to it */
  for (const f of l.fires ?? [])
    for (const q of l.strays ?? []) ok(n, Math.hypot(f.x - q.x, (f.y - q.y) * 0.8) >= 32, l.id, "too close", f, q);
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
const scouts = (l, kind, runs) => {
  let won = 0,
    stars = 0;
  for (let i = 1; i <= runs; i++) {
    const g = scoutNight(new Town(l, i), kind, i);
    if (g.outcome.won) {
      won++;
      stars += g.stars;
    }
  }
  return { won: won / runs, stars: stars / runs };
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
        .join("") +
      (later.includes(l) ? ["scout", "tired", "nofire", "nohelp", "ringer"] : [])
        .map((k) => {
          const w = scouts(l, k, 40);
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
  first.forEach((l, i) =>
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
  /* the later nights: whoever looks at what is going on wins them, also with a slow hand; no habit does */
  later.forEach((l) =>
    tasks.push((n) => {
      sound(n, l);
      same(n, l);
      const good = scouts(l, "scout", 12),
        tired = scouts(l, "tired", 12),
        bad4 = Object.fromEntries(["stoker", "greedy", "random"].map((k) => [k, wins(l, k, 12).won]));
      ok(n, good.won >= 0.8 && good.stars >= 2.2, l.id, "a good look should win", good);
      ok(n, tired.won >= 0.6, l.id, "a slow one too, more often than not", tired);
      ok(n, wins(l, "idle", 2).won === 0, l.id, "doing nothing should lose");
      for (const [k, w] of Object.entries(bad4)) ok(n, w <= 0.4, l.id, k, "should lose", w);
      /* what a night is about has to matter */
      if (l.fires) {
        const dark = scouts(l, "nofire", 12);
        ok(n, dark.stars <= good.stars - 0.9, l.id, "without the small fires it should be much worse", dark, good);
      }
      if (l.nobell) {
        const old = wins(l, "careful", 12);
        ok(n, old.won <= 0.35, l.id, "the old habit with the bell should not do", old);
      }
      if (l.strays && !l.fires) ok(n, scouts(l, "nohelp", 6).won === 0, l.id, "somebody has to fetch them");
    }),
  );
  /* one mistake costs people, but not the night: the bell four seconds late */
  tasks.push((n) => {
    const list = first.map((l) => [wins(l, "late", 6), wins(l, "careful", 6)]),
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
  first.slice(6).forEach((l) =>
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
const name = (i) => `task ${i + 1}`;
begin(tasks.map((_, i) => name(i)).filter((_, i) => i % +of === +share));
tasks.forEach((f, i) => {
  if (i % +of !== +share) return;
  f(i + 1);
  through(name(i));
});
process.exit(bad ? 1 : 0);
