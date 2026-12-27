// The rules, without drawing: what each gun is good at, and simulated players (bot.js) on the levels.
// node test.mjs              the checks
// node test.mjs table [n]    how often each player wins each level, and with which gun, for balancing
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
process.chdir(import.meta.dirname);
const PLAYERS = ["poor", "casual", "good"],
  LEVELS = 14,
  [what, count = "40", only] = process.argv.slice(2);

/* the page keeps its rules between two headings; everything else needs a browser */
const page = readFileSync("index.html", "utf8"),
  from = page.indexOf("/* ================= rules"),
  to = page.indexOf("/* ================= sound");
if (from < 0 || to < from) throw new Error("the rules part of index.html was not found");
const w = createContext({ Math });
w.window = w;
runInContext(
  `{const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;${page.slice(from, to)}
window.army={get G(){return G},V:{},TUNE,PERKS,step,newRun,makeLevel,setFx:f=>{const o=fx;fx=f;return o}}}`,
  w,
);
runInContext(readFileSync("bot.js", "utf8"), w);
const { army, BOT } = w;

/* every level with the perks a player would have by then: the same players every time */
const rate = (lv, kind, n) => {
  let q,
    wins = 0;
  const guns = {},
    rnd = () => (q = (q * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    q = lv * 100003 + i * 7 + 13;
    for (let k = 0; k < 5; k++) rnd();
    const perks = {};
    for (let j = 1; j < lv; j++) {
      const open = army.PERKS.filter((p) => (perks[p.id] || 0) < p.max),
        p = open[(rnd() * open.length) | 0];
      if (p) perks[p.id] = (perks[p.id] || 0) + 1;
    }
    const r = BOT(kind, lv, perks, ((rnd() * 1e9) | 0) + 1),
      g = (guns[r.w + 1 + (r.kind ? ["m", "l"][r.kind - 3] : "")] ??= [0, 0]);
    g[1]++;
    if (r.over === "win") {
      wins++;
      g[0]++;
    }
  }
  return { share: wins / n, guns };
};
if (only) {
  process.send([+only, PLAYERS.map((k) => rate(+only, k, +count))]);
  process.disconnect();
} else {
  const levels = Array.from({ length: LEVELS }, (_, i) => i + 1),
    rows = {},
    left = [...levels].reverse(),
    n = what === "table" ? count : "40";
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let lv; (lv = left.shift());)
        await new Promise((done, fail) =>
          fork("test.mjs", ["one", n, String(lv)])
            .on("message", ([l, r]) => {
              rows[l] = r;
            })
            .on("exit", (c) => (c ? fail(new Error(`level ${lv} crashed`)) : done())),
        );
    }),
  );
  if (what === "table")
    for (const lv of levels)
      console.log(
        String(lv).padStart(2),
        PLAYERS.map(
          (k, i) =>
            `${k} ${String(Math.round(rows[lv][i].share * 100)).padStart(3)}% ${Object.entries(rows[lv][i].guns)
              .map(([g, [a, b]]) => `${g}: ${a}/${b}`)
              .join(", ")}`,
        ).join("  |  "),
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
    console.log("army-and-gates:", bad ? "FAILED" : "the guns and levels are right");
    process.exitCode = bad ? 1 : 0;
  }
}
