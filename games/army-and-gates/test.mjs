// The rules, without drawing: what each gun is good at, and simulated players (bot.js) on the levels.
// node test.mjs              the checks
// node test.mjs table [n]    how often each player wins each level, and with which gun, for balancing
import { fork } from "node:child_process";
import * as rules from "./src/rules.js";
process.chdir(import.meta.dirname);
const PLAYERS = ["poor", "casual", "good"],
  LEVELS = 14,
  /* far out, where the levels go on for ever */
  FAR = [15, 18, 22, 25, 26, 28, 33, 36, 40, 45, 50, 55, 60],
  /* past the measured ones: these three were walls once */
  BEYOND = [62, 65, 72],
  /* here one still chooses perks, and crowds already grow with the squad */
  choiceOf = (perk) => (perk === "nade" ? [14, 17, 20, 23, 26, 27] : [16, 20, 27]),
  STILL = { left: () => -2.7, middle: () => 0, right: () => 2.7, "left and right": (t) => 2.5 * Math.sin(t * 0.8) },
  [what, count = "40", only] = process.argv.slice(2);

/* the players in bot.js expect to be in the page, next to the game */
const { TUNE, PERKS, step, newRun, makeLevel, setFx } = rules,
  army = {
    get G() {
      return rules.G;
    },
    V: {},
    TUNE,
    PERKS,
    step,
    newRun,
    makeLevel,
    setFx,
  };
Object.assign(globalThis, { window: globalThis, army });
await import("./bot.js");

/* every level with the perks a player would have by then: the same players every time */
const player = (lv, i, without) => {
  let q = lv * 100003 + i * 7 + 13;
  const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647,
    perks = {};
  for (let k = 0; k < 5; k++) rnd();
  for (let j = 1; j < lv; j++) {
    const open = army.PERKS.filter((p) => p.id !== without && (perks[p.id] || 0) < p.max),
      p = open[(rnd() * open.length) | 0];
    if (p) perks[p.id] = (perks[p.id] || 0) + 1;
  }
  return { perks, luck: ((rnd() * 1e9) | 0) + 1 };
};
/* a finger that looks at nothing */
const blind = (lv, x, n) => {
  let wins = 0;
  for (let i = 0; i < n; i++) {
    army.newRun(lv, player(lv, i).perks);
    const G = army.G;
    for (let k = 0; k < 60 * 200 && !G.over; k++) {
      if (k % 6 === 0) G.tx = x(G.t) + Math.sin(i * 37 + k) * 0.1;
      army.step(1 / 60);
    }
    if (G.over === "win") wins++;
  }
  return wins / n;
};
const rate = (lv, kind, n) => {
  let wins = 0;
  const guns = {};
  for (let i = 0; i < n; i++) {
    const { perks, luck } = player(lv, i),
      r = BOT(kind, lv, perks, luck),
      g = (guns[r.w + 1 + (r.kind ? ["m", "l"][r.kind - 3] : "")] ??= [0, 0]);
    g[1]++;
    if (r.over === "win") {
      wins++;
      g[0]++;
    }
  }
  return { share: wins / n, guns };
};
/* the same squads without a perk, and with all of it for nothing: [won, middle of the survivors] of each */
const gift = (lv, { id, max }, n) =>
  [0, max].map((g) => {
    const left = [];
    for (let i = 0; i < n; i++) {
      const { perks, luck } = player(lv, i, id),
        r = BOT("good", lv, { ...perks, [id]: g }, luck);
      if (r.over === "win") left.push(r.n);
    }
    return [left.length, left.sort((a, b) => a - b)[left.length >> 1] ?? 1];
  });
if (what === "perk") {
  const perk = PERKS.find((p) => p.id === only);
  process.send(choiceOf(only).map((lv) => gift(lv, perk, +count)));
  process.disconnect();
} else if (only) {
  process.send([
    +only,
    PLAYERS.map((k) => rate(+only, k, +count)),
    FAR.includes(+only) ? Object.values(STILL).map((x) => blind(+only, x, +count)) : null,
  ]);
  process.disconnect();
} else {
  const levels = Array.from({ length: LEVELS }, (_, i) => i + 1),
    rows = {},
    still = {},
    gifts = {},
    left = [...BEYOND, ...FAR, ...levels, ...(what === "table" ? [] : PERKS.map((p) => p.id))].reverse(),
    gifted = (job) => typeof job === "string",
    n = (lv) => (what === "table" ? count : lv > LEVELS ? "16" : "40");
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let lv; (lv = left.shift());)
        await new Promise((done, fail) =>
          fork("test.mjs", gifted(lv) ? ["perk", "8", lv] : ["one", n(lv), String(lv)])
            .on("message", (m) => {
              if (gifted(lv)) return (gifts[lv] = m);
              const [l, r, blind] = m;
              rows[l] = r;
              still[l] = blind;
            })
            .on("exit", (c) => (c ? fail(new Error(`level ${lv} crashed`)) : done())),
        );
    }),
  );
  if (what === "table")
    for (const lv of [...levels, ...FAR])
      console.log(
        String(lv).padStart(2),
        PLAYERS.map(
          (k, i) =>
            `${k} ${String(Math.round(rows[lv][i].share * 100)).padStart(3)}% ${Object.entries(rows[lv][i].guns)
              .map(([g, [a, b]]) => `${g}: ${a}/${b}`)
              .join(", ")}`,
        ).join("  |  "),
        still[lv]
          ? ` |  never looks: ${Object.keys(STILL).map((k, i) => `${k} ${Math.round(still[lv][i] * 100)}%`)}`
          : "",
      );
  else {
    let bad = 0;
    const check = (ok, say) => {
      if (!ok) bad++;
      console.log(ok ? "ok  " : "BAD ", say);
    };
    /* gun 3 is the minigun, 4 the laser; star is the second one of the same kind.
       seconds until a gun has done its work on a standing target. gap: distance between enemies in a line; heat: how warm the minigun starts */
    const time = (gun, enemies, heat = 0, n = 40, star = 0) => {
      army.newRun(5);
      const G = army.G;
      Object.assign(G, { n, w: 3 + star, kind: gun, heat, hot: 1, rows: [], ents: [], bossDone: true });
      G.en = enemies.map((e, i) => ({
        id: i + 1,
        x: 0,
        r: 0.27,
        pow: 1,
        kind: 0,
        ph: 0,
        off: 0,
        max: e.hp,
        sp: -6.5,
        ...e,
      }));
      while (G.en.length && G.t < 60) {
        G.x = G.tx = 0;
        army.step(1 / 60);
      }
      return G.t;
    };
    const line = Array.from({ length: 10 }, (_, i) => ({ y: 8 + i * 0.6, hp: 60, r: 1.7 })),
      one = [{ y: 8, hp: 600, r: 1.7 }],
      small = [{ y: 8, hp: 120, r: 1.7 }],
      weak = Array.from({ length: 40 }, (_, i) => ({ y: 8 + i * 0.6, hp: 1, r: 1.7 }));
    const laser = [time(4, line), time(4, one)],
      cold = [time(3, line), time(3, one)],
      warm = [time(3, small, 1), time(3, small)],
      f = (v) => v.toFixed(1) + " s";
    check(
      laser[0] < laser[1] * 0.75,
      `laser: ten in a line fall in ${f(laser[0])}, one with the same strength takes ${f(laser[1])}`,
    );
    check(
      Math.abs(cold[0] - cold[1]) < cold[1] * 0.25,
      `minigun: a line gives it no advantage, ${f(cold[0])} against ${f(cold[1])}`,
    );
    check(laser[0] < cold[0] * 0.7, "laser beats the minigun on a line");
    const easy = [time(4, weak, 0, 300), time(3, weak, 1, 300)];
    check(
      easy[0] < easy[1] * 1.1,
      `laser: no worse than a warm minigun on a weak crowd, ${f(easy[0])} against ${f(easy[1])}`,
    );
    check(warm[0] < warm[1] * 0.85, `minigun: warm it needs ${f(warm[0])} for a small target, from cold ${f(warm[1])}`);
    army.newRun(5);
    Object.assign(army.G, { w: 3, kind: 3, heat: 1, rows: [], bossDone: true });
    for (let i = 0; i < 60 * 3; i++) army.step(1 / 60);
    check(army.G.heat === 0, "minigun: cools down with nothing to hit");
    check(
      [3, 4].every((g) => time(g, one, 0, 40, 1) < time(g, one) * 0.9),
      "a star makes both of them stronger",
    );
    /* a crate at the twin rifle: open it, then steer left or right */
    const crate = (w, n, x) => {
      army.newRun(5);
      const G = army.G;
      Object.assign(G, {
        n,
        w,
        rows: [],
        en: [],
        bossDone: true,
        ents: [{ k: "crate", id: 900, gun: true, men: 1, x: 1.8, y: 20, hp: 20, max: 20, acc: 0 }],
      });
      return (until) => {
        for (let i = 0; i < 60 * 12 && !until(G); i++) {
          G.tx = x(G);
          army.step(1 / 60);
        }
        return G;
      };
    };
    const picks = [-1, 1].map((side) => {
      let kind = 0;
      const G = crate(2, 60, (G) => {
        const p = G.ents.find((e) => e.k === "pick" && e.s === side);
        if (p) kind = p.kind;
        return p ? side * 1.6 : 1.8;
      })((G) => G.w > 2);
      return [G.w, G.kind === kind, kind];
    });
    check(
      picks.every(([w, same]) => w === 3 && same) && picks[0][2] !== picks[1][2] && picks[0][2] + picks[1][2] === 7,
      "the crate offers minigun and laser, and you get the one you steer into",
    );
    const missed = crate(1, 1, () => -2)((G) => G.ents.some((e) => e.late)),
      late = missed.ents.find((e) => e.late),
      opened = crate(1, 1, (G) => {
        const l = G.ents.find((e) => e.late);
        return l ? l.x : -2;
      })((G) => G.w > 1);
    check(
      late && late.gun && opened.w === 2,
      "a missed gun comes back in a smaller crate, and even one soldier can open it",
    );
    const all = levels.flatMap((lv) => rows[lv]),
      mean = (i) => levels.reduce((s, lv) => s + rows[lv][i].share, 0) / LEVELS;
    const good = mean(2),
      poor = mean(0),
      armed = ["m", "l"]
        .map((k) =>
          all.reduce(
            ([a, b], r) =>
              Object.entries(r.guns)
                .filter(([g]) => g.endsWith(k))
                .reduce(([a, b], [, [c, d]]) => [a + c, b + d], [a, b]),
            [0, 0],
          ),
        )
        .map(([a, b]) => a / b);
    check(good > 0.75 && good < 0.97, `a good player wins ${Math.round(good * 100)}% of first tries`);
    check(poor > 0.5 && poor < good - 0.08, `a poor one ${Math.round(poor * 100)}%`);
    check(
      all.every((r) => r.share > 0.25),
      "no level is a wall",
    );
    check(
      armed.every((a) => a > 0.75),
      `who ends with the minigun wins ${Math.round(armed[0] * 100)}%, with the laser ${Math.round(armed[1] * 100)}%`,
    );
    for (const lv of FAR) {
      const [poor, , good] = rows[lv].map((r) => r.share),
        most = Math.max(...still[lv]),
        pc = (v) => Math.round(v * 100) + "%";
      check(
        most <= 1 / 3 && good >= 0.75,
        `level ${lv}: a good player wins ${pc(good)}, a poor one ${pc(poor)}, a finger that looks at nothing at most ${pc(most)}`,
      );
    }
    for (const lv of BEYOND)
      check(
        rows[lv][2].share >= 0.75,
        `level ${lv} is no wall: a good player wins ${Math.round(rows[lv][2].share * 100)}%`,
      );
    /* a perk is a reward, so nobody may be worse off with it */
    for (const { id, name, max } of PERKS) {
      const [without, all] = [0, 1].map((k) => gifts[id].reduce((s, g) => s + g[k][0], 0)),
        more = Math.exp(gifts[id].reduce((s, [a, b]) => s + Math.log(b[1] / a[1]), 0) / gifts[id].length);
      check(
        all >= without - 1 && more > (id === "nade" ? 1 : 0.85),
        `${name}: ${max} of them for nothing win ${all} instead of ${without} of ${8 * gifts[id].length}, survivors x${more.toFixed(2)}`,
      );
    }
    const far = [0, 2].map((i) => FAR.reduce((s, lv) => s + rows[lv][i].share, 0) / FAR.length);
    check(far[0] < far[1] - 0.15, `far out a poor player wins ${far[0].toFixed(2)}, a good one ${far[1].toFixed(2)}`);
    console.log("army-and-gates:", bad ? "FAILED" : "the guns and levels are right");
    process.exitCode = bad ? 1 : 0;
  }
}
