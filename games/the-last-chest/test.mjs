// The rules one by one, old and broken saves, and simulated players on every night: two different plans win, also with a clumsy hand, and the
// lazy ones lose. node count.mjs NIGHT tries many more plans on one night, for finding the numbers in src/levels.ts.
import { fork } from "node:child_process";
import { chapters, levels } from "./src/levels.ts";
import { HANDS, play } from "./src/players.ts";
import * as R from "./src/rules.ts";
import { loadSave } from "./src/save.ts";

/** Each place is a letter, as in src/levels.ts, with b crossbows, c catapult, n net, d drummer. +l: more of them when all places are taken,
    +f: before the next place. */
const NIGHTS = {
  first: { win: ["Ab Bb Db +l", "Db Ab Bb +l"], lose: ["-", "Ab +l nofetch", "Ab +l"] },
  stone: { win: ["Ac Bb Cb Dc +l", "Cc Ab Bb Dc +l"], lose: ["Ab Bb Cb Db +l", "Ab Bb Cb Db +l nofetch", "Cc +l"] },
  hurry: { win: ["Cc Bb Ab Dc +l", "Db Ac Bb Cc +l"], lose: ["Ac Bc Cc Dc +l", "Ac +l", "Bb +l"] },
  thin: { win: ["Ac Db +f", "Dc Ab +f"], lose: ["Ab Bb Db +l", "Bb Ac +f", "Ab Bb +f"] },
  snail: { win: ["Hc Gb Ib Fc Eb +l", "Ec Fb Gb Hb Ib +l"], lose: ["Gb Eb Fb Hb Ib +l", "Ib Eb Fb Gb Hb +l", "Hb +l"] },
  shield: { win: ["Ec Fb Gb Hb Ib +l", "Fc Hb Gb Ib Ec +l"], lose: ["Ib Hb Gb Fb Eb +l", "Hb +l", "Ec +l"] },
  net: { win: ["Hb Gb Fn Ib Eb +l", "Hc In Gb Fb Eb +l"], lose: ["Hb Gb Ib Fb Eb +l", "En Fn Gn Hn In +l", "Hb +l"] },
  ladder: {
    win: ["Hc Gb Ib Fc Eb +l", "Hb Gc Fc Ib Eb +l"],
    lose: ["Gb Hb Ib Fb Eb +l", "Gc Ec Fc Hc Ic +l", "Gb +l"],
  },
  fork: { win: ["Oc Kb Lb Mb Nb +l", "Kb Lc Mb Nc Ob +l"], lose: ["Kc Lc Mc Nc Oc +l", "Oc +l", "Kb Lb +l"] },
  sly: { win: ["Mc Kc Ob Nb Lb +l", "Nc Lc Mb Ob Kb +l"], lose: ["Kb Lb Mb Nb Ob +l", "Lc Nc Ob Mb Kb +f", "Kc +l"] },
  drum: { win: ["Mc Nc Od Kb Lb +l", "Mb Nb Od Kb Lb +l"], lose: ["Kd Mb Nb Lb Ob +l", "Kb Lb Mb Nb Ob +l", "Kb +l"] },
  dawn: { win: ["Kc Lc Od Mb Nb +l", "Mc Kc Ob Nb Lb +l"], lose: ["Kb Lb Mb Nb Ob +l", "Oc +l", "Kb Lb +l"] },
};
const on = (id) => levels.find((l) => l.id === id),
  LETTERS = { bridge: "ABCD", snail: "EFGHI", fork: "KLMNO" },
  KINDS = { b: "bow", c: "cat", n: "net", d: "drum" },
  plan = (l, text) => {
    const words = text.split(" "),
      all = l.id === "thin" || l.id === "first" ? "ABD" : LETTERS[l.where];
    return {
      list: words.filter((w) => KINDS[w[1]] && all.includes(w[0])).map((w) => [all.indexOf(w[0]), KINDS[w[1]]]),
      more: words.includes("+f") ? "first" : words.includes("+l") ? "last" : undefined,
      fetch: !words.includes("nofetch"),
    };
  };
if (process.send)
  process.on("message", (job) => {
    const l = on(job.id),
      g = play(l, plan(l, job.text), HANDS[job.hand], job.seed * 11 + 2);
    process.send({ ...job, won: g.over === "won", why: g.why, stars: R.stars(g), sec: g.t });
  });
else {
  let bad = 0;
  const ok = (c, ...t) => {
    if (!c) {
      bad++;
      console.log("FAIL", ...t);
    }
  };
  const go = (g, sec) => {
    const all = [];
    for (let i = 0; i < Math.round(sec / R.DT) && !g.over; i++) {
      R.step(g);
      all.push(...g.ev);
      g.ev.length = 0;
    }
    return all;
  };
  /** A night on which nobody comes unless a test puts him there. */
  const quiet = (id, more) =>
    R.start({ ...on(id), men: 400, from: 0.05, speed: 0, faster: 0, runs: [], ladder: [], rush: [], ...more });

  /* ---------- paying ---------- */
  {
    const g = quiet("first", { purse: 60 }),
      [o] = R.offers(g, g.posts[0]);
    g.hero.x = o.at[0];
    g.hero.z = o.at[1];
    go(g, 5);
    ok(g.posts[0].kind === "bow" && g.purse === 35, "whoever stands on a price pays it", g.purse, g.posts[0].kind);
    const [m] = R.offers(g, g.posts[0]);
    g.hero.x = m.at[0];
    g.hero.z = m.at[1];
    go(g, 2);
    ok(g.posts[0].rank === 1 && g.posts[0].paid === 35, "a part of the price stays paid", g.posts[0].paid);
    g.purse = 200;
    go(g, 3);
    ok(g.posts[0].rank === 2 && g.purse === 200 - (m.price - 35), "the rest of it", g.purse);
    go(g, 1);
    ok(!R.offers(g, g.posts[0]).length, "a third payment");
    const walks = quiet("first", { purse: 60 });
    walks.hero.x = o.at[0] - 1.2;
    walks.hero.z = o.at[1];
    walks.go = { x: 0.3, z: 0 };
    go(walks, 0.6);
    ok(walks.purse === 60, "somebody pays while he walks over a price");
  }
  {
    /* another wish at the same place: what is paid comes back */
    const g = quiet("stone", { purse: 30 }),
      [bow, cat] = R.offers(g, g.posts[0]);
    [g.hero.x, g.hero.z] = bow.at;
    go(g, 2);
    ok(g.posts[0].paid === 30 && !g.purse, "he pays what he has", g.posts[0].paid);
    g.purse = 20;
    [g.hero.x, g.hero.z] = cat.at;
    go(g, 3);
    ok(g.posts[0].kind === "cat" && g.purse === 50 - cat.price, "gold is lost when he changes his mind", g.purse);
  }
  /* ---------- helpers ---------- */
  const helper = (g, q, kind, rank = 1) => Object.assign(g.posts[q], { kind, rank, way: 0 });
  {
    const near = { men: 500, from: 0.75, speed: 0.6, chest: 1e6 },
      far = (k, rank) => {
        const g = quiet("stone", near);
        g.hero.x = 7;
        g.hero.z = -12;
        g.hero.down = 99;
        helper(g, 1, k, rank);
        go(g, 15);
        return g.hit;
      };
    ok(far("bow", 2) > far("bow") * 1.4, "five crossbows are not better than three", far("bow", 2), far("bow"));
    ok(far("cat", 2) > far("cat") * 1.2, "a heavier stone hits no more", far("cat", 2), far("cat"));
  }
  {
    /* the net holds them, hits nobody, and nobody for ever */
    const g = quiet("net", { men: 300, from: 0.5, speed: 1 });
    g.hero.down = 999;
    helper(g, 0, "net");
    const said = go(g, 7),
      n = said.find((e) => e.k === "netted");
    ok(n?.n > 8 && !g.hit, "a net holds them and hits nobody", n?.n, g.hit);
    const free = quiet("net", { men: 300, from: 0.5, speed: 1 });
    free.hero.down = 999;
    go(free, 7);
    const way = (q) => q.lane.reduce((n, l) => n + l[0].s, 0);
    ok(way(free) > way(g) + 5, "a net holds nobody up", way(free), way(g));
    const five = quiet("net", { men: 300, from: 0.5, speed: 1, chest: 1e6 });
    five.hero.down = 9999;
    for (const q of [0, 1, 2, 3, 4]) helper(five, q, "net", 2);
    go(five, 90);
    ok(five.chest < 1e6 - 5, "with enough nets nobody ever gets there", five.chest);
  }
  {
    /* the drum: faster beside it, not far away */
    const g = quiet("drum");
    helper(g, 4, "drum");
    ok(R.beat(g, g.posts[4].x + 1, g.posts[4].z) > 1.4, "nobody shoots faster beside the drum");
    ok(R.beat(g, g.posts[0].x, 6) === 1, "one hears the drum everywhere");
    helper(g, 3, "drum");
    const one = R.beat(g, 0, -8);
    g.posts[3].kind = null;
    ok(one === R.beat(g, 0, -8), "two drums count twice");
  }
  /* ---------- thieves ---------- */
  {
    const m = { shield: true, x: 0, z: 0, a: 0 };
    ok(R.shut(m, 0, 5) && !R.shut(m, 5, 0) && !R.shut(m, 0, -5), "a shield stops only what comes from in front");
    ok(!R.shut({ ...m, shield: false }, 0, 5), "a shield that isn't there");
    const g = quiet("shield", { men: 300, from: 0.35 }),
      n = g.lane.flat().filter((m) => m.shield).length / g.lane.flat().length;
    ok(n > 0.4 && n < 0.6, "every second one has a shield", n);
  }
  {
    const g = quiet("ladder", { men: 300, ladder: [[1, 6]] });
    g.hero.down = 999;
    const said = go(g, 3);
    ok(said.some((e) => e.k === "ladder") && g.path.some((m) => m.k === 3), "nobody comes over the ladder");
    go(g, 20);
    ok(g.took.ladder > 0 && !g.took.fast, "nobody who came over the ladder takes anything", g.took.ladder);
  }
  {
    /* they take the side with fewer neighbours */
    const g = quiet("sly", { men: 900, speed: 1.5 });
    g.hero.down = 999;
    ok(R.shunned(g) === -1, "they shun a side on which nobody stands");
    helper(g, 0, "bow");
    ok(R.shunned(g) === 0, "they go where somebody stands");
    helper(g, 1, "bow", 2);
    ok(R.shunned(g) === 1, "two of them count as one");
    ok(R.shunned(quiet("fork")) === -1, "they are sly on another night");
  }
  {
    /* gold from the chest: taken, dropped, and back where it belongs */
    const g = quiet("first", { men: 300, from: 0.98, speed: 1 });
    go(g, 3);
    ok(g.chest < 100 && g.path.some((m) => m.loot), "nobody takes anything out of the chest", g.chest);
    const was = g.chest,
      m = g.path.find((m) => m.k === 2);
    g.coins.push({ x: g.hero.x, z: g.hero.z, t: 1, under: 0, id: 1e6, n: m.loot, chest: true });
    const purse = g.purse;
    R.step(g);
    ok(g.chest >= was && g.purse === purse, "gold from the chest goes into his purse", g.purse);
    /* many throw him out, and one of them is a pickpocket */
    const all = quiet("first", { men: 300, from: 0.6, purse: 100 }),
      o = all.lane[3][0];
    all.hero.x = o.x;
    all.hero.z = o.z;
    const said = go(all, 0.2);
    ok(said.some((e) => e.k === "caught") && all.purse === 90, "nobody throws him out of the crowd", all.purse);
    go(all, 2);
    ok(R.edge(all.r, all.hero.x, all.hero.z) > 0, "he is thrown onto the road");
  }
  /* ---------- places ---------- */
  for (const l of levels) {
    const r = R.ROADS[l.where];
    for (const p of l.places)
      for (const at of [p.at, p.by]) ok(R.edge(r, ...at) > 0.35, l.id, "has a place on the road", at, R.edge(r, ...at));
    ok(R.edge(r, ...l.hero) > 0.2, l.id, "begins on the road", R.edge(r, ...l.hero));
    ok(
      l.kinds.every((k) => l.price[k] > 0) && l.kinds.some((k) => l.price[k] <= l.purse),
      l.id,
      "begins with too little gold for anybody",
    );
    ok(l.hint.length < 75 && l.name.length < 26, l.id, "says too much");
  }
  ok(chapters.flatMap((c) => c.levels).length === levels.length, "a night is in no chapter");
  ok(new Set(levels.map((l) => l.id)).size === levels.length, "two nights with one id");

  /* ---------- saves ---------- */
  ok(loadSave(undefined).seen === false && loadSave("nonsense").seen === false, "a broken save");
  ok(loadSave('{"done":{"first":3,"stone":7,"x":"2"},"later":1}').done.first === 3, "stars are lost");
  ok(!loadSave('{"done":{"stone":7}}').done.stone, "seven stars");
  ok(loadSave('{"done":{},"later":1}').later === 1, "what a newer version saved is thrown away");
  ok(loadSave('{"done":{"first":1}}').seen, "whoever has won a night sees the ad again");

  /* ---------- every night, with simulated players ---------- */
  ok(Object.keys(NIGHTS).join() === levels.map((l) => l.id).join(), "a night without plans");
  const todo = [];
  for (const [id, { win, lose }] of Object.entries(NIGHTS))
    for (const [want, list] of [
      ["win", win],
      ["lose", lose],
    ])
      for (const text of list)
        for (const hand of ["usual", "clumsy"]) for (const seed of [0, 1]) todo.push({ id, text, hand, seed, want });
  /* somebody who is here for the first time, on the first night */
  for (let seed = 0; seed < 10; seed++)
    todo.push({ id: "first", text: NIGHTS.first.win[seed % 2], hand: "new", seed, want: "new" });
  const all = await new Promise((done) => {
    const out = [],
      n = todo.length;
    for (let i = 0; i < 4; i++) {
      const c = fork(import.meta.filename),
        give = () => (todo.length ? c.send(todo.shift()) : c.kill());
      c.on("message", (m) => {
        out.push(m);
        give();
        if (out.length === n) done(out);
      });
      c.on("error", (e) => ok(false, e.message));
      c.on("exit", (code) => code && (ok(false, "a player stopped", code), done(out)));
      give();
    }
  });
  const table = process.argv[2] === "table",
    tries = (id, text, want) => all.filter((o) => o.id === id && o.text === text && o.want === want);
  for (const [id, { win, lose }] of Object.entries(NIGHTS)) {
    for (const [want, list] of [
      ["win", win],
      ["lose", lose],
    ])
      for (const text of list) {
        const o = tries(id, text, want),
          n = o.filter((t) => t.won).length;
        if (table)
          console.log(
            id.padEnd(8),
            want.padEnd(5),
            text.padEnd(26),
            `${n} of ${o.length}`,
            o.map((t) => t.stars || t.why).join(" "),
          );
        ok(want === "win" ? n >= 3 : n <= 1, id, `"${text}" wins ${n} of ${o.length}, and should ${want}`);
      }
    const won = all.filter((o) => o.id === id && o.want === "win" && o.won);
    ok(
      won.some((o) => o.stars === 3),
      id,
      "has a star that nobody gets",
    );
    ok(
      won.every((o) => o.sec < 140),
      id,
      "takes too long",
    );
  }
  const fresh = all.filter((o) => o.want === "new");
  ok(
    fresh.filter((o) => o.won).length >= 9,
    "the first night is too hard for somebody new",
    fresh.filter((o) => o.won).length,
  );
  console.log(bad ? `${bad} wrong` : `the last chest: ok, ${all.length} nights played`);
  process.exit(bad ? 1 : 0);
}
