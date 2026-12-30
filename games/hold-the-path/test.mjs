// Checks the maps and lets simulated players play them, one process per map so it stays quick.
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { load, play } from "./bots.mjs";
const S = await load(),
  fail = [],
  ok = (c, m) => c || fail.push(m);
if (process.argv[2] === undefined) {
  /* saves name these islands, and each opens the next: new ones only go to the end */
  ok(
    S.MAPS.slice(0, 5)
      .map((m) => `${m.id} ${m.forts.length} ${m.sites.length} ${m.par}`)
      .join() === "snow 2 8 300,meadow 3 11 390,desert 3 12 450,swamp 3 13 460,lava 3 15 550",
    "the first five islands have changed",
  );
  /* whoever only looks pays nothing: at the start and after a knock-out he stands beside the castle, off every pad */
  for (let m = 0; m < S.MAPS.length; m++) {
    const g = new S.Sim(m),
      off = (when) => {
        const { x, y } = g.hero;
        for (const s of g.sites) ok(Math.hypot(s.x - x, s.y - y) > 2, `${S.MAPS[m].id}: ${when} he stands on a pad`);
        ok(Math.abs(x - g.base.x) > 2.2, `${S.MAPS[m].id}: ${when} he stands behind the castle`);
      };
    off("at the start");
    g.hero.y += 9;
    g.hurt(g.hero, 1e5);
    while (g.heroDown || g.hero.dead) g.step();
    off("after a knock-out");
  }
  for (let m = 0; m < S.MAPS.length; m++) {
    const g = new S.Sim(m),
      id = S.MAPS[m].id;
    for (const s of g.sites) {
      if (s.type === "bridge") continue;
      ok(
        g.ways.every((p) => S.onto(p, s.x, s.y).d > 2.2 && S.onto(p, s.bx, s.by).d > 2.1),
        `${id}: pad ${s.i} stands on the path`,
      );
      ok(Math.abs(s.bx) < 8 && s.y > 0, `${id}: pad ${s.i} is off the island`);
      for (const q of g.sites)
        ok(
          q.i <= s.i || q.type === "bridge" || Math.hypot(q.x - s.x, q.y - s.y) > 2.4,
          `${id}: pads ${s.i} and ${q.i} are too close`,
        );
    }
    for (const f of g.forts)
      ok(
        f.roll ||
          g.sites.some(
            (s) =>
              s.type === "cannon" &&
              s.after !== f.i + 1 &&
              (g.ways.length > 1 || s.after <= f.i) &&
              Math.hypot(s.bx - f.x, s.by - f.y) < S.SIEGE,
          ),
        `${id}: no cannon can reach fort ${f.i}`,
      );
    ok(
      g.sites.some((s) => s.open && s.left <= g.purse),
      `${id}: nothing to buy at the start`,
    );
  }
  const a = play(S, 1, "thinker", { seed: 5, max: 120 }),
    b = play(S, 1, "thinker", { seed: 5, max: 120 });
  ok(
    a.purse === b.purse && a.kills === b.kills && a.hero.x === b.hero.x,
    "the same game played twice ends differently",
  );
  const map = (id) => S.MAPS.findIndex((m) => m.id === id),
    pay = (g, s) => {
      g.purse += s.left;
      g.hero.x = s.x;
      g.hero.y = s.y;
      for (let i = 0; i < 1200 && !s.level; i++) g.step();
    };
  /* room for one: the other pad goes, and coins already paid there come back */
  {
    const g = new S.Sim(map("stone")),
      a = g.sites.find((s) => s.or >= 0),
      b = g.sites[a.or];
    b.left -= 20;
    const before = g.purse;
    pay(g, a);
    ok(b.gone && !b.open && g.purse === before + 20, "narrow rocks: the other pad stays, or its coins are lost");
  }
  /* the river: nobody crosses before the bridge is done, the orcs finish it themselves, and paying makes it sooner */
  {
    const g = new S.Sim(map("autumn")),
      bridge = g.sites.at(-1);
    let dry = true;
    while (!g.river.open && !g.over && g.t < 400) {
      /* raids must not end it early */ g.base.hp = g.base.max;
      g.move = { x: 0, y: 1 };
      g.step();
      if (
        g.hero.y > g.river.y ||
        g.units.some((u) => (u.mine ? u.s > g.river.s : u.s > g.river.s && u.s < g.river.s + 5))
      )
        dry = false;
    }
    ok(dry, "broken bridge: somebody crossed the river");
    ok(g.river.open && g.t > 100 && g.t < 200, `broken bridge: the orcs are done after ${Math.round(g.t)} s`);
    const f = new S.Sim(map("autumn"));
    pay(f, f.sites[bridge.i]);
    ok(f.river.open && f.t < 20, "broken bridge: paying does not finish it");
  }
  /* forts on wheels: they come closer, and soldiers in front hold them back */
  {
    const g = new S.Sim(map("storm")),
      from = g.forts[0].s;
    for (let i = 0; i < 60 * 30; i++) g.step();
    ok(g.forts[0].s < from - 2, "forts on wheels: it does not roll");
    ok(g.forts[1].s > 70, "forts on wheels: the second one starts too early");
  }
  /* two ways: orcs come down both */
  for (const id of ["blossom", "night"]) {
    const g = new S.Sim(map(id)),
      seen = new Set();
    while (g.t < 40 && !g.over) {
      g.step();
      for (const u of g.units) if (!u.mine) seen.add(u.way);
    }
    ok(seen.size === 2, `${id}: orcs come down one way only`);
  }
  const ad = new S.Sim(0, 0, 3, true),
    pad = ad.sites[1];
  while (!ad.over && ad.t < 60) {
    ad.move = { x: Math.max(-1, Math.min(1, pad.x - ad.hero.x)), y: Math.max(-1, Math.min(1, pad.y - ad.hero.y)) };
    ad.step();
  }
  ok(ad.over === "lose", "the fake ad is not lost");
  ok(ad.sites[1].left === 150, `the pad in the fake ad ends at ${ad.sites[1].left}, not 150`);
  /* the long maps first, a few at a time */
  const codes = [],
    todo = S.MAPS.map((_, m) => m),
    next = async () => {
      while (todo.length)
        codes.push(await new Promise((r) => fork(import.meta.filename, [String(todo.pop())]).on("exit", r)));
    };
  await Promise.all([...Array(Math.max(2, Math.min(5, availableParallelism())))].map(next));
  ok(
    codes.every((c) => c === 0),
    "a map failed",
  );
} else {
  const m = +process.argv[2],
    d = S.MAPS[m],
    times = [];
  /* one unlucky game is allowed: a rounding difference on another processor is enough to change how a game goes */
  for (const seed of [1, 2, 3, 4, 5]) {
    const g = play(S, m, "thinker", { seed });
    if (g.over === "win") times.push(Math.round(g.t));
    for (const bad of [
      "idle",
      "fighter",
      "hoarder",
      ...(m > 4 ? ["onlysoldiers"] : []),
      ...(d.id === "night" ? ["oneside"] : []),
    ])
      ok(play(S, m, bad, { seed, max: 700 }).over === "lose", `${d.id}: ${bad} does not lose (seed ${seed})`);
  }
  const middle = times.sort((a, b) => a - b)[times.length >> 1];
  ok(times.length >= 4, `${d.id}: the sensible player wins only ${times.length} of 5`);
  ok(middle > 120 && middle < 720, `${d.id}: usually takes ${middle} s`);
  console.log(
    `${d.id}: won in ${times.join(", ")} s; standing still, only fighting, and only mines and walls all lose${m > 4 ? ", and so do only soldiers" : ""}`,
  );
}
if (fail.length) {
  console.error([...new Set(fail)].join("\n"));
  process.exit(1);
}
if (process.argv[2] === undefined) console.log(`Hold the path: ${S.MAPS.length} maps fine`);
