// The rules without a screen, and simulated players (bot.js) who have eight waves to get through.
// node test.mjs              the checks
// node test.mjs table [n]    how far each player gets in n picnics, for balancing. TUNE='{"grow":1.6}' tries other numbers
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
await import("./bot.js");
const { BOT } = globalThis;
Object.assign(picnic.TUNE, JSON.parse(process.env.TUNE ?? "{}"));

/* the same picnics every time, each player in a process of their own */
if (only) {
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
