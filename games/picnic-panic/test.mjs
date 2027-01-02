// The rules without a screen, and simulated players (bot.js) who have eight waves to get through.
// node test.mjs              the checks
// node test.mjs table [n]    how far each player gets in n picnics on the first table, for balancing. TUNE='{"grow":1.6}' tries other numbers
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { Clock } from "../../shared/speed.ts";
process.chdir(import.meta.dirname);
const KINDS = ["idle", "random", "notap", "casual", "good"],
  [what, count = "40", only] = process.argv.slice(2);

/* a stand-in for the browser's storage. The players in bot.js expect to be in the page, next to the game */
const stored = Object.defineProperty({}, "removeItem", { value: (k) => delete stored[k] });
Object.assign(globalThis, { window: globalThis, localStorage: stored });
const { G: _, ...rules } = await import("./src/rules.js"),
  live = await import("./src/rules.js"),
  picnic = {
    ...rules,
    get G() {
      return live.G;
    },
    ui: {},
  };
globalThis.picnic = picnic;
/* what changes with the table */
for (const k of ["PLATES", "WAVES", "WAYS", "AIR", "LAST", "T"]) {
  delete picnic[k];
  Object.defineProperty(picnic, k, { get: () => live[k] });
}
await import("./bot.js");
const { player } = await import("./players.js");
const { BOT } = globalThis;
Object.assign(picnic.TUNE, JSON.parse(process.env.TUNE ?? "{}"));

/* who plays on the tables after the first one, and in how many picnics */
const OTHERS = ["good", "casual", "thumb", "idle", "random", "ketchup", "popcorn", "slushie", "mustard"],
  EACH = 12,
  MORE = picnic.TABLES.slice(1).map((t) => t.id),
  /* the last three are counted more strictly: every kind of bottle, and the best kind alone must be worse, too */
  STRICT = ["brolly", "four", "stand"],
  /* somebody who plays well, but shuts no umbrella, or leaves the cake stand empty */
  WITHOUT = { brolly: "notap", stand: "low" },
  /* and somebody who taps as often, but anybody who comes along, next to one who looks for the umbrellas */
  BLIND = { brolly: ["calm", "anybody", "eye"] },
  BOTTLES = ["ketchup", "popcorn", "slushie", "mustard"];

/* the same picnics every time, each player in a process of their own */
if (what === "table-of") {
  process.send(
    OTHERS.concat(count === "sides" ? "still" : (WITHOUT[count] ?? []), BLIND[count] ?? []).map((k) => [
      k,
      Array.from({ length: EACH }, (_, i) => player(picnic, k, count, i + 1)),
    ]),
  );
  process.disconnect();
} else if (what === "one-bottle") {
  /* one ketchup with all the money on every plate in turn: how often that wins. On the last three tables every kind of bottle */
  picnic.setTable(count);
  process.send(
    (STRICT.includes(count) ? BOTTLES : ["ketchup"]).flatMap((single) =>
      picnic.PLATES.map(
        (_, plate) =>
          Array.from({ length: EACH }, (_, i) => player(picnic, "single", count, i + 1, { plate, single })).filter(
            (r) => r.win,
          ).length / EACH,
      ),
    ),
  );
  process.disconnect();
} else if (only) {
  process.send(Array.from({ length: +count }, (_, i) => BOT(only, i + 1)));
  process.disconnect();
} else {
  const played = Object.fromEntries(
    await Promise.all(
      KINDS.map(
        (k) =>
          new Promise((done, fail) => {
            let r;
            fork("test.mjs", ["one", count, k])
              .on("message", (m) => (r = m))
              .on("exit", (c) => (c ? fail(new Error(`${k} crashed`)) : done([k, r])));
          }),
      ),
    ),
  );
  const share = (k, f) => played[k].filter(f).length / played[k].length,
    wins = (k) => share(k, (r) => r.over === "win"),
    /* wave 1 is number 0 */
    through = (k) => picnic.WAVES.map((_, i) => share(k, (r) => r.over === "win" || r.w > i + 1)),
    left = (k) => {
      const won = played[k].filter((r) => r.over === "win");
      return won.reduce((a, r) => a + 10 - r.lost, 0) / (won.length || 1);
    },
    pc = (v) => `${Math.round(v * 100)}%`;
  if (what === "table")
    for (const k of KINDS)
      console.log(
        `${k.padEnd(7)} wins ${pc(wins(k)).padStart(4)} | gets through wave 1 to 8: ${through(k)
          .map((v) => pc(v).padStart(4))
          .join(" ")} | slices left ${left(k).toFixed(1)}`,
      );
  else {
    let bad = 0;
    const check = (ok, say) => {
      if (!ok) bad++;
      console.log(ok ? "ok  " : "BAD ", say);
    };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    picnic.setFx(() => {});

    /* ---------- the rules ---------- */
    picnic.newGame(null, 1);
    const G = () => picnic.G,
      towers = () => G().tw.map((t) => t && [t.type, t.lv]);
    check(
      !picnic.build("mustard", 0) && picnic.build("ketchup", 0) && G().coins === 60 && !picnic.build("ketchup", 0),
      "building costs its price, not on a full plate, and not what comes later",
    );
    check(picnic.upgrade(0) && G().coins === 10 && G().tw[0].lv === 2 && !picnic.upgrade(0), "so does an upgrade");
    G().coins = 500;
    picnic.build("ketchup", 1);
    picnic.upgrade(1);
    check(
      picnic.moveTo(1, 0) === "merge" && G().tw[0].lv === 3 && !G().tw[1],
      "two of a kind on one plate become a better one",
    );
    picnic.moveTo(0, 5);
    check(
      !G().tw[0] && G().tw[5].lv === 3 && G().tw[5].x === picnic.PLATES[5][0],
      "moving takes it to the other plate",
    );

    /* ---------- coins for the next try, only where they can help ---------- */
    const rich = (coins, lv, empty) => {
      const tw = picnic.PLATES.map((_, i) => (i || !empty ? ["ketchup", i ? 5 : lv] : null));
      picnic.newGame({ wave: 25, coins, lost: 2, perks: {}, started: true, endless: true, tw }, 1);
      return picnic.enough();
    };
    check(
      rich(0, 5) &&
        !rich(1759, 5, true) &&
        rich(1760, 5, true) &&
        !rich(399, 4) &&
        rich(400, 4) &&
        !rich(599, 3) &&
        rich(600, 3),
      "coins can't help only when the biggest bottle on every plate is paid for, also on an empty one",
    );

    /* ---------- the saved picnic ---------- */
    picnic.newGame(null, 1);
    G().coins = 5000;
    for (const i of [0, 1, 3, 4, 5]) (picnic.build("ketchup", i), picnic.upgrade(i));
    check(!stored.picnicRun, "nothing is saved before the first wave is over");
    for (let i = 0; i < 60 * 300 && G().wave < 3; i++) {
      if (G().hold) picnic.take(picnic.offer()[0].id);
      picnic.step(1 / 60);
    }
    const kept = JSON.parse(stored.picnicRun ?? "null"),
      was = [G().wave, G().coins, G().lost, towers()];
    picnic.newGame(kept, 2);
    check(
      kept?.wave === 3 && same([G().wave, G().coins, G().lost, towers()], was),
      "a finished wave is saved and comes back",
    );
    const old = JSON.parse(readFileSync("../../shared/saves.json", "utf8")).saves.picnicRun;
    picnic.newGame(old, 2);
    check(
      same(
        [G().wave, G().coins, G().lost, G().slices, towers()],
        [old.wave, old.coins, old.lost, 10 - old.lost, old.tw],
      ),
      "a picnic from version 1.7 goes on",
    );

    /* ---------- left while the treats are on the table ---------- */
    picnic.newGame({ ...kept, treats: undefined }, 3);
    picnic.startWave();
    for (let i = 0; i < 60 * 300 && !G().hold && !G().over; i++) picnic.step(1 / 60);
    const table = JSON.parse(stored.picnicRun),
      asked = () => G().treats.map((p) => p.id),
      choice = asked(),
      then = [G().wave, G().coins, G().lost, G().perks, towers()];
    check(G().hold && choice.length > 0 && same(table.treats, choice), "the treats on the table are saved");
    picnic.newGame(table, 9);
    check(
      G().hold && same(asked(), choice) && same([G().wave, G().coins, G().lost, G().perks, towers()], then),
      "and come back with the wave that was won",
    );
    const had = G().perks[choice[0]] || 0;
    picnic.take(choice[0]);
    const taken = JSON.parse(stored.picnicRun);
    check(
      !taken.treats && taken.perks[choice[0]] === had + 1,
      "one that was taken is saved, and nothing is left to choose",
    );
    picnic.newGame(taken, 9);
    check(!G().hold && G().perks[choice[0]] === had + 1, "and isn't given twice");
    picnic.newGame({ ...table, treats: ["cake", 7, null] }, 9);
    check(!G().hold, "treats that don't exist are no trouble");

    /* ---------- a long picnic: every treat is taken ---------- */
    /* over(): the wave is over, everybody was squashed */
    const over = () => {
      picnic.startWave();
      G().q = [];
      picnic.step(1 / 60);
    };
    picnic.newGame({ ...kept, wave: 9, lost: 0, endless: true, started: true, perks: {} }, 4);
    let treats = 0,
      cards = 0;
    picnic.setFx((what, list) => {
      if (what !== "perks") return;
      cards++;
      if (!list.length) cards = NaN;
    });
    for (let i = 0; i < 60; i++) {
      const w = G().wave;
      over();
      if (G().hold) {
        const l = picnic.offer();
        if (!l.length) break;
        picnic.take(l[0].id);
        treats++;
      }
      if (G().wave !== w + 1) break;
    }
    picnic.setFx(() => {});
    check(
      G().wave === 69 && treats === 16 && cards === 16,
      `16 treats, then the picnic goes on without the card: wave ${G().wave}, ${treats} treats, ${cards} cards`,
    );
    /* who was stuck there has the save from before that wave */
    const all = { ...G().perks };
    picnic.newGame({ ...kept, wave: 33, lost: 0, endless: true, started: true, perks: all }, 4);
    over();
    const stuck = JSON.parse(stored.picnicRun).wave;
    over();
    check(stuck === 34 && G().wave === 35, "a picnic that was stuck there goes on");

    /* ---------- the speed button ---------- */
    const picnicAt = (speed) => {
      const c = new Clock(1 / 60, [1, 2, 3]);
      let i = 0,
        secs = 0;
      picnic.newGame(null, 5);
      G().coins = 900;
      for (const k of [0, 1, 3, 4, 5]) picnic.build("ketchup", k);
      c.set(speed);
      while (!G().over && G().wave < 5 && secs < 900) {
        const dt = 0.008 + ((i * 7919) % 25) / 1000;
        secs += dt;
        for (let n = c.take(dt); n > 0; n--) {
          if (G().hold) picnic.take(picnic.offer()[0].id);
          if (i++ % 40 === 0 && G().bugs[0]) picnic.squash(G().bugs[0].x, G().bugs[0].y);
          picnic.step(1 / 60);
          if (G().over || G().wave >= 5) break;
        }
      }
      return { end: [i, G().wave, G().coins, G().lost, G().kills, G().soda, G().t], secs };
    };
    const at = [1, 2, 3].map(picnicAt);
    check(
      same(at[0].end, at[1].end) && same(at[0].end, at[2].end) && at[0].end[4] > 20,
      "the same moves end the same way at 1x, 2x and 3x",
    );
    check(
      Math.abs(at[0].secs / at[1].secs - 2) < 0.03 && Math.abs(at[0].secs / at[2].secs - 3) < 0.05,
      `and take a half and a third of the time: ${at.map((a) => a.secs.toFixed(0)).join(", ")} seconds`,
    );

    /* ---------- the other tables ---------- */
    const { TABLES } = picnic;
    check(
      new Set(TABLES.map((t) => t.id)).size === 11 && TABLES[0].id === "cake",
      "eleven tables, the first one first",
    );
    check(
      TABLES.map((t) => t.id).join(" ") === "cake fork wasps door sides pretzel own birthday brolly four stand",
      "and in the order in which they came",
    );
    for (const t of TABLES) {
      picnic.setTable(t.id);
      const paths = [...picnic.WAYS.flatMap((w) => [w.in, w.out]), ...picnic.AIR].filter(Boolean),
        honey = picnic.WAYS.flatMap((w) => [w.in, w.out]).filter(Boolean),
        /* a plate is an oval, 29 by 20, and a trail 25 to each side */
        free = t.plates.every(([x, y]) =>
          honey.every((w) => w.p.every(([a, b]) => Math.hypot((a - x) / (29 + 21), (b - y) / (20 + 21)) > 1)),
        ),
        inside = t.plates.every(([x, y]) => x >= 30 && x <= 390 && y >= 115 && y <= 600),
        apart = t.plates.every(([x, y], i) => t.plates.every(([a, b], k) => i === k || Math.hypot(a - x, b - y) > 60)),
        /* from the cake stand one sees further */
        near = t.plates.every(([x, y], i) =>
          paths.some((w) => w.p.some(([a, b]) => Math.hypot(a - x, b - y) < (i === t.stand ? 150 : 98))),
        );
      check(free && inside && apart && near, `${t.name}: plates lie beside the trail, on the cloth, and see something`);
      check(
        t.waves.every((w) =>
          w.every(
            ([who, , , , way]) => way === undefined || way === "turns" || (picnic.BUGS[who].fly ? t.air : t.ways)[way],
          ),
        ),
        `${t.name}: everybody has a way`,
      );
    }
    /* under an umbrella nobody gets wet, until a finger shuts it */
    picnic.setTable("brolly");
    picnic.newGame(null, 1);
    Object.assign(G(), { coins: 5000, wave: 2 });
    picnic.build("ketchup", 2);
    picnic.startWave();
    for (let i = 0; i < 60 * 6; i++) picnic.step(1 / 60);
    const he = G().bugs.find((b) => b.cover),
      whole = (b) => b.hp === b.max,
      near = (b) => Math.hypot(b.x - he.x, b.y - he.y) < picnic.BUGS.brolly.cover;
    check(
      he && whole(he) && G().bugs.filter(near).length > 1 && G().bugs.filter(near).every(whole),
      "under an umbrella nobody gets wet",
    );
    const under = G().bugs.find((b) => !b.cover && near(b) && Math.hypot(b.x - he.x, b.y - he.y) > 30);
    check(
      under && picnic.squash(under.x, under.y + 12) > 0 && he.cover && whole(under),
      "a tap on somebody under it does nothing, and doesn't shut it by accident",
    );
    picnic.step(0.2);
    check(picnic.squash(he.x, he.y - 32) > 0 && !he.cover && whole(he), "a tap on the umbrella shuts it");
    for (let i = 0; i < 60 * 3; i++) picnic.step(1 / 60);
    check(!he.cover && (G().kills > 0 || !G().bugs.every(whole)), "and then they do, and it stays shut");
    /* one of each: a second one of a kind can't be bought, but the first one can get better and be sold */
    picnic.setTable("four");
    picnic.newGame(null, 1);
    G().coins = 5000;
    check(
      picnic.build("ketchup", 0) && !picnic.build("ketchup", 1) && picnic.build("popcorn", 1) && picnic.upgrade(0),
      "one of each: no second ketchup",
    );
    picnic.sell(0);
    check(picnic.build("ketchup", 2), "but another one when the first is sold");
    /* the cake stand: further, and nobody big */
    picnic.setTable("stand");
    picnic.newGame(null, 1);
    G().coins = 5000;
    for (const i of [0, 1]) (picnic.build("ketchup", i), picnic.upgrade(i));
    picnic.build("slushie", 2);
    check(
      picnic.stat(G().tw[0]).range > picnic.stat(G().tw[1]).range * 1.5 && !picnic.upgrade(0) && picnic.upgrade(1),
      "from the cake stand one reaches further, but doesn't get bigger than 2",
    );
    /* whoever taps it up there hears why it stays small, and somebody with the best bottle hears nothing */
    const heard = [];
    picnic.setFx((what) => heard.push(what));
    picnic.upgrade(0);
    check(heard.join() === "wobble", "a tap on a full one up there says that only small ones fit");
    heard.length = 0;
    while (picnic.upgrade(1));
    heard.length = 0;
    check(!picnic.upgrade(1) && G().tw[1].lv === 5 && !heard.length, "a tap on the best bottle says nothing");
    picnic.setFx(() => {});
    const stood = JSON.stringify(towers());
    picnic.moveTo(1, 0);
    picnic.moveTo(0, 1);
    check(JSON.stringify(towers()) === stood, "a big one doesn't get up there, from no side");
    picnic.moveTo(2, 0);
    check(G().tw[0].type === "slushie" && G().tw[2].type === "ketchup", "a small one does");
    picnic.build("slushie", 3);
    check(picnic.moveTo(3, 0) === "merge" && G().tw[0].lv === 2, "two small ones become one of level 2 up there");
    (picnic.build("slushie", 4), picnic.upgrade(4));
    check(picnic.moveTo(4, 0) !== "merge" && G().tw[0].lv === 2, "but two of level 2 don't become one of level 3");
    /* on a table with a back door nobody turns round */
    picnic.setTable("door");
    picnic.newGame(null, 1);
    G().coins = 50;
    picnic.build("ketchup", 7);
    let turned = false;
    for (let i = 0; i < 60 * 90 && !G().over; i++) {
      picnic.step(1 / 60);
      turned ||= G().bugs.some((b) => b.dir < 0);
    }
    check(
      !turned && G().lost > 0 && G().by.ant > 0,
      "who has a slice leaves by the back door, and one sees who it was",
    );
    /* a picnic on another table is kept beside the first one */
    const before = stored.picnicRun;
    picnic.setTable("sides");
    picnic.newGame(null, 3);
    check(towers().filter(Boolean).length === 2, "two bottles stand there from the start");
    picnic.moveTo(4, 0);
    G().coins = 3000;
    for (const i of [1, 2, 3]) (picnic.build("ketchup", i), picnic.upgrade(i));
    for (let i = 0; i < 60 * 200 && G().wave < 3; i++) {
      if (G().hold) picnic.take(picnic.offer()[0].id);
      picnic.step(1 / 60);
    }
    const there = JSON.parse(stored.picnicTables).runs.sides,
      wasThere = [G().wave, G().coins, G().lost, towers()];
    picnic.newGame(there, 2);
    check(
      there.wave === 3 && same([G().wave, G().coins, G().lost, towers()], wasThere) && stored.picnicRun === before,
      "a picnic on another table is saved, and the one on the first table stays",
    );
    /* and won: stars are kept, the best ones too */
    const win = (lost) => {
      picnic.newGame({ ...there, wave: picnic.LAST, lost }, 2);
      picnic.startWave();
      G().q = [];
      picnic.step(1 / 60);
      return JSON.parse(stored.picnicTables);
    };
    check(
      G().over !== "win" && win(1).done.sides === 3 && win(6).done.sides === 3,
      "a worse picnic takes no stars away",
    );
    check(!("sides" in win(6).runs) && win(0).best.sides === 10, "a won one doesn't wait any more");
    stored.picnicTables = '{"done":{"a-table-from-later":2},"color":"red"}';
    win(3);
    const mixed = JSON.parse(stored.picnicTables);
    check(mixed.done["a-table-from-later"] === 2 && mixed.color === "red", "what a newer version saved stays");
    picnic.setTable("cake");

    const seen = {},
      alone = {};
    const queue = MORE.flatMap((t) => [
      ["table-of", t],
      ["one-bottle", t],
    ]);
    await Promise.all(
      [0, 1, 2, 3].map(async () => {
        for (let job; (job = queue.shift());)
          await new Promise((done, fail) =>
            fork("test.mjs", job)
              .on("message", (m) =>
                job[0] === "one-bottle" ? (alone[job[1]] = m) : (seen[job[1]] = Object.fromEntries(m)),
              )
              .on("exit", (c) => (c ? fail(new Error(`${job[1]} crashed`)) : done())),
          );
      }),
    );
    const won = (t, k) => seen[t][k].filter((r) => r.win).length / EACH,
      full = (t, k) => seen[t][k].filter((r) => r.win && r.slices >= 9).length / EACH,
      kept2 = (t, k) => seen[t][k].reduce((a, r) => a + (r.win ? r.slices : 0), 0) / EACH;
    for (const t of MORE) {
      const single = ["ketchup", "popcorn", "slushie", "mustard"].map((k) => kept2(t, k));
      console.log(
        `    ${t.padEnd(8)} ${Object.keys(seen[t])
          .map((k) => `${k} ${pc(won(t, k))}`)
          .join(", ")}`,
      );
      check(won(t, "good") >= 0.75 && won(t, "casual") > 0, `${t}: thinking wins, and any plate sometimes does`);
      check(full(t, "good") > 0, `${t}: three stars are possible`);
      check(won(t, "idle") === 0 && won(t, "random") <= 0.35, `${t}: watching and tapping anywhere don't win`);
      check(won(t, "thumb") <= 0.4 && full(t, "thumb") <= 0.1, `${t}: nor does one ketchup and a quick thumb`);
      check(
        Math.max(...alone[t]) <= 0.1,
        `${t}: nor all the money in one ${STRICT.includes(t) ? "bottle, of no kind" : "ketchup"}, on no plate: ${alone[t].map(pc).join(" ")}`,
      );
      check(Math.min(...single) < kept2(t, "good") - 1.5, `${t}: it matters which bottle`);
      if (STRICT.includes(t))
        check(Math.max(...single) < kept2(t, "good") - 1.5, `${t}: not even the best bottle does it alone`);
      if (BLIND[t]) {
        const [eye, blind] = BLIND[t].map((k) => kept2(t, k));
        check(
          blind < eye - 1.5,
          `${t}: who taps anybody keeps ${blind.toFixed(1)} slices, who looks for the umbrellas ${eye.toFixed(1)}`,
        );
        /* the card after a loss names the umbrellas to whoever left them open, and to nobody else */
        const told = (k) => seen[t][k].filter((r) => !r.win).map((r) => r.soaked),
          [open, shut] = [told("casual"), told("eye")];
        check(
          open.filter(Boolean).length > open.length / 2 &&
            shut.length > 0 &&
            !shut.includes(true) &&
            !told("thumb").includes(true),
          `${t}: the card names the umbrellas after ${open.filter(Boolean).length} of ${open.length} losses, and ${shut.filter(Boolean).length} of ${shut.length} of those who shut them`,
        );
      }
      if (WITHOUT[t])
        check(
          kept2(t, WITHOUT[t]) < kept2(t, "good") - 3,
          `${t}: whoever plays well, but without its idea, keeps ${kept2(t, WITHOUT[t]).toFixed(1)} instead of ${kept2(t, "good").toFixed(1)} slices`,
        );
    }
    check(kept2("sides", "still") < kept2("sides", "good") - 1, "sides: who moves the bottles keeps more cake");

    /* ---------- the players ---------- */
    check(
      through("good").every((v) => v === 1) && left("good") > 9,
      `a good player gets through every wave, with ${left("good").toFixed(1)} slices left`,
    );
    check(wins("casual") >= 0.9, `a casual one wins ${pc(wins("casual"))}`);
    check(wins("random") <= 0.45, `tapping anywhere wins ${pc(wins("random"))}`);
    check(wins("notap") <= 0.2, `never squashing a bug wins ${pc(wins("notap"))}`);
    check(wins("idle") === 0, `one ketchup and watching wins ${pc(wins("idle"))}`);
    console.log("picnic-panic:", bad ? "FAILED" : "the rules and waves are right");
    process.exitCode = bad ? 1 : 0;
  }
}
