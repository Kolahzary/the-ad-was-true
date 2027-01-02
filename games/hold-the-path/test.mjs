// Checks the maps and lets simulated players play them, one process per map so it stays quick.
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { load, play, player } from "./bots.mjs";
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
  ok(
    S.MAPS.slice(5, 10)
      .map((m) => `${m.id} ${m.forts.length} ${m.sites.length} ${m.par}`)
      .join() === "blossom 3 13 450,autumn 2 13 430,stone 3 9 460,night 2 13 410,storm 2 14 450",
    "the second five islands have changed",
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
      if (S.MAPS[m].iron) ok(s.type !== "cannon", `${id}: a cannon is for sale and no gate minds it`);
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
    /* an iron gate: its cart is for sale in time, and has a way to go */
    if (S.MAPS[m].iron)
      for (const f of g.forts)
        ok(
          g.sites.filter((s) => s.type === "cart" && s.after === f.i && s.s < f.s - 8).length === 1,
          `${id}: no powder cart for fort ${f.i}`,
        );
    for (const f of S.MAPS[m].iron ? [] : g.forts)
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
  /* orcs without gold: what lies about on the way to a fort is all there is */
  {
    const g = new S.Sim(map("shore")),
      heaps = () => g.coins.reduce((a, c) => a + c.v, 0),
      [first, second] = S.MAPS[map("shore")].poor;
    ok(heaps() === first * 10, `poor orcs: ${heaps()} coins lie about at the start`);
    for (let i = 0; i < 20; i++) g.hurt(g.foe("grunt", 20), 1e5);
    ok(heaps() === first * 10, "poor orcs: one that falls leaves coins");
    g.coins.length = 0;
    g.hitFort(g.forts[0], 1e5);
    /* the fort itself leaves some too */
    ok(
      g.front === 1 && g.coins.filter((c) => c.v === 10 && c.y > g.forts[0].y).length >= second,
      "poor orcs: no new gold",
    );
  }
  /* and who has spent it on the wrong things is offered a new start, long before the end. Who still wins is not */
  {
    const offer = (seed, how) => {
      const g = new S.Sim(map("shore"), 0, seed),
        steer = player(S, g, "slow", seed, how);
      let out = 0,
        first = 0;
      while (!g.over && g.t < 1100 && !(first && how === undefined)) {
        steer();
        g.step();
        if (g.broke >= 4) out ||= g.t;
        if (g.dry >= S.DRY) first ||= g.t;
      }
      return [g.over, first && Math.round(first - out)];
    };
    const [, after] = offer(3);
    ok(after > 0 && after < 150, `poor orcs: out of gold, and a new start is offered after ${after} s`);
    const [end, early] = offer(4, { first: ["barracks", "cannon"] });
    ok(end === "win" && !early, `poor orcs: a good plan ends with ${end}, and a new start is offered: ${early}`);
  }
  /* the iron gate and its cart */
  {
    const start = () => {
      const g = new S.Sim(map("rust"));
      g.raid.cd = 1e9;
      g.wave.cd = 1e9;
      pay(
        g,
        g.sites.find((s) => s.type === "cart"),
      );
      g.units.length = 0;
      return g;
    };
    let g = start();
    const from = g.cart.s;
    g.hitFort(g.forts[0], 1e5);
    ok(!g.front && g.forts[0].hp === g.forts[0].max, "iron gate: swords or a cannon break it");
    g.hero.x = g.cart.x + 5;
    for (let i = 0; i < 120; i++) g.step();
    ok(g.cart.s === from, "iron gate: the cart rolls alone");
    /* an orc in front stops it, and breaks it in the end */
    const beside = () => Object.assign(g.hero, { x: g.cart.x + 1, y: g.cart.y, hp: g.hero.max });
    const orc = g.foe("brute", from + 1);
    orc.hp = 1e5;
    beside();
    g.step();
    ok(g.cart.stop && g.cart.s === from, "iron gate: it rolls through an orc");
    g.hero.x = g.cart.x + 6;
    for (let i = 0; i < 60 * 90 && g.cart; i++) g.step();
    ok(!g.cart && g.lost === 1 && !g.front, "iron gate: orcs can't break the cart");
    ok(
      g.sites.some((s) => s.type === "cart" && s.open && s.left === 150),
      "iron gate: no new cart for sale",
    );
    g = start();
    for (let i = 0; i < 60 * 60 && g.cart; i++) {
      g.units = g.units.filter((u) => u.mine);
      beside();
      g.step();
    }
    ok(g.front === 1 && !g.lost, "iron gate: the cart does not open it");
    ok(
      g.sites.filter((s) => s.type === "cart" && s.open).length === 1,
      "iron gate: the cart for the next gate is not for sale",
    );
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
  /* the islands where gold runs out, and those with an iron gate, have one thing one has to know */
  const good = {
      shore: { first: ["barracks", "cannon"] },
      rust: { cart: "army" },
      dusk: { cart: "army", first: ["barracks", "cart"] },
    }[d.id],
    wrong = {
      shore: [["spends on whatever there is", {}]],
      rust: [
        ["never buys the cart", {}],
        ["pushes it alone at once", { cart: "alone" }],
      ],
      dusk: [
        ["does not save for the cart", { cart: "army" }],
        ["pushes it alone at once", { cart: "alone", first: good?.first }],
      ],
    }[d.id];
  for (const [what, how] of wrong ?? []) {
    const won = [1, 2, 3, 4, 5, 6, 7].filter((seed) => play(S, m, "thinker", { seed, how }).over === "win").length;
    ok(won < 4, `${d.id}: who ${what} wins ${won} of 7`);
  }
  for (const seed of [1, 2, 3, 4, 5]) {
    const g = play(S, m, "thinker", { seed, how: good });
    if (g.over === "win") times.push(Math.round(g.t));
    for (const bad of [
      "idle",
      "fighter",
      "hoarder",
      ...(m > 4 ? ["onlysoldiers"] : []),
      ...(d.id === "night" ? ["oneside"] : []),
    ])
      ok(
        play(S, m, bad, { seed, max: good ? 1100 : 700 }).over === "lose",
        `${d.id}: ${bad} does not lose (seed ${seed})`,
      );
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
