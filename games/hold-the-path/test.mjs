// Checks the maps and lets simulated players play them, one process per map so it stays quick.
import { fork } from "node:child_process";
import { load, play } from "./bots.mjs";
const S = await load(),
  fail = [],
  ok = (c, m) => c || fail.push(m);
if (process.argv[2] === undefined) {
  for (let m = 0; m < S.MAPS.length; m++) {
    const g = new S.Sim(m),
      id = S.MAPS[m].id;
    for (const s of g.sites) {
      ok(
        S.onto(g.path, s.x, s.y).d > 2.2 && S.onto(g.path, s.bx, s.by).d > 2.1,
        `${id}: pad ${s.i} stands on the path`,
      );
      ok(Math.abs(s.bx) < 8 && s.y > 0, `${id}: pad ${s.i} is off the island`);
      for (const q of g.sites)
        ok(q.i <= s.i || Math.hypot(q.x - s.x, q.y - s.y) > 2.4, `${id}: pads ${s.i} and ${q.i} are too close`);
    }
    for (const f of g.forts)
      ok(
        g.sites.some((s) => s.type === "cannon" && s.after <= f.i && Math.hypot(s.bx - f.x, s.by - f.y) < S.SIEGE),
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
  const ad = new S.Sim(0, 0, 3, true),
    pad = ad.sites[1];
  while (!ad.over && ad.t < 60) {
    ad.move = { x: Math.max(-1, Math.min(1, pad.x - ad.hero.x)), y: Math.max(-1, Math.min(1, pad.y - ad.hero.y)) };
    ad.step();
  }
  ok(ad.over === "lose", "the fake ad is not lost");
  ok(ad.sites[1].left === 150, `the pad in the fake ad ends at ${ad.sites[1].left}, not 150`);
  const codes = await Promise.all(
    S.MAPS.map((_, m) => new Promise((r) => fork(import.meta.filename, [String(m)]).on("exit", r))),
  );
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
    for (const bad of ["idle", "fighter", "hoarder"])
      ok(play(S, m, bad, { seed, max: 700 }).over === "lose", `${d.id}: ${bad} does not lose (seed ${seed})`);
  }
  const middle = times.sort((a, b) => a - b)[times.length >> 1];
  ok(times.length >= 4, `${d.id}: the sensible player wins only ${times.length} of 5`);
  ok(middle > 120 && middle < 720, `${d.id}: usually takes ${middle} s`);
  console.log(
    `${d.id}: won in ${times.join(", ")} s; standing still, only fighting, and only mines and walls all lose`,
  );
}
if (fail.length) {
  console.error([...new Set(fail)].join("\n"));
  process.exit(1);
}
if (process.argv[2] === undefined) console.log(`Hold the path: ${S.MAPS.length} maps fine`);
