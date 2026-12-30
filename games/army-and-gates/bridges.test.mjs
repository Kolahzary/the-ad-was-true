// The twelve bridges with a railing: can they be won, does thinking pay, and is the endless road still the same?
import { createHash } from "node:crypto";
import { FIRE, best, cost, costly, parts, ways } from "./src/bridges.js";
import { BRIDGES, CHAPTERS } from "./src/levels.js";
import { makeLevel } from "./src/rules.js";
import { BLIND, LAZY, cross, lazily } from "./walker.mjs";

let failed = 0;
/* BRIDGE=id,id: only these; ALL=1: say everything */
const ONLY = process.env.BRIDGE?.split(",");
const check = (ok, ...say) => {
  if (!ok) failed++;
  if (!ok || process.env.ALL) console.log(ok ? "ok  " : "BAD ", ...say);
};
/* in people's saves: only ever add to the end */
const IDS = "behind order asmany crate feed minus both gun bill saws chain bigend".split(" ");
check(
  IDS.every((id, i) => BRIDGES[i]?.id === id),
  "the ids or their order have changed",
);
check(CHAPTERS.reduce((s, c) => s + c[1], 0) === BRIDGES.length, "the chapters don't add up to all bridges");
/* the endless road: the first sixty levels are what they were before there were railings */
const road = createHash("sha256");
for (let lv = 1; lv <= 60; lv++) road.update(JSON.stringify(makeLevel(lv)));
check(road.digest("hex").slice(0, 16) === "64d0f3410ec0b4ca", "a level of the endless road has changed");

for (const b of BRIDGES.filter((q) => !ONLY || ONLY.includes(q.id))) {
  const ps = parts(b),
    start = { n: b.n, w: 0 },
    [way, end] = best(ps, start),
    [one, two, three] = b.need,
    all = ways(ps, start),
    say = (s) => `${b.name}: ${s}`;
  check(one < two && two < three && b.lv <= 10, say("the door is written wrongly"));
  const steady = [1, 2, 3, 4].map((seed) => cross(b, way, { seed }));
  check(
    steady.every((r) => r.n >= three),
    say(`the best way brings ${steady.map((r) => r.n)}, three stars take ${three}`),
  );
  check(
    steady.every((r) => r.n > end.n * 0.8 && r.n < end.n * 1.45),
    say(`the signs promise ${end.n} at the door, in the game it is ${steady.map((r) => r.n)}`),
  );
  const late = [1, 2, 3, 4].map((seed) => cross(b, way, { seed, slow: 0.4, shaky: 0.8 }));
  check(
    late.every((r) => r.won),
    say(`a slow and shaky finger on the best way brings ${late.map((r) => r.n)}, not ${one}`),
  );
  for (const [name, choose] of Object.entries(LAZY)) {
    const n = Math.max(...[1, 2].map((seed) => cross(b, lazily(b, choose), { seed }).n));
    check(n < one, say(`${name} opens the door with ${n}`));
  }
  for (const [name, blind] of Object.entries(BLIND)) check(!cross(b, [], { blind }).won, say(`${name} opens the door`));
  /* at random */
  const ends = all.map(([w]) => cross(b, w).n),
    share = (k) => ends.filter((n) => n >= k).length / ends.length;
  check(
    share(one) <= 0.3 && share(three) <= 0.13,
    say(`${share(one)} of all ways open the door, ${share(three)} bring three stars`),
  );
  /* swinging along without looking is luck: no better than choosing at random */
  const lucky = [...Array(24).keys()].filter(
    (k) => cross(b, [], { blind: (t) => 2.5 * Math.sin(t * (0.5 + k * 0.08)) }).won,
  );
  check(lucky.length <= 24 * share(one) + 3, say(`swinging opens the door at ${lucky.length} of 24 speeds`));
  /* whoever changes what the card marks gets there, from every way */
  let most = 0;
  for (const [w] of all) {
    const now = [...w];
    let tries = 1,
      r = cross(b, now);
    for (; !r.won && tries < 12; tries++) {
      const k = costly(b, r.walked, r.end);
      if (k === null) break;
      now[k] = 1 - now[k];
      r = cross(b, now);
    }
    most = Math.max(most, tries);
    check(r.won, say(`from ${w.join("")} the marks on the card lead nowhere: ${now.join("")} brings ${r.n}`));
  }
  if (process.env.ALL)
    console.log(
      `     ${b.id.padEnd(8)} best ${way.join("")} ${steady.map((r) => r.n)} late ${late.map((r) => r.n)} need ${b.need} | all ways ${share(one).toFixed(2)} ${share(two).toFixed(2)} ${share(three).toFixed(2)} | at most ${most} tries | swinging ${lucky.length}/24 | ${steady[0].t.toFixed(0)} s`,
    );
}
/* whoever shoots the crowd away and then walks into the gate while it is still red hears that, and not that every side was right */
if (!ONLY) {
  const b = BRIDGES.find((q) => q.id === "both"),
    [way] = best(parts(b), { n: b.n, w: 0 }),
    r = cross(b, way, { into: 4 }),
    most = cost(b, r.walked, r.end);
  check(most?.part === 4 && most.red > 20, `walking into the red gate of ${b.name}: the card would say`, most, r);
  check(cost(b, ...((r) => [r.walked, r.end])(cross(b, way))) === null, `the best way over ${b.name} gets a reproach`);
}
check(FIRE.length === 3, "a gun without a number");
console.log("bridges with a railing:", failed ? "FAILED" : `all ${BRIDGES.length} can be won, and only by choosing`);
process.exitCode = failed ? 1 : 0;
