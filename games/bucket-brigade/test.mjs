// Checks the water, the buckets and the barrels, wins every evening the way its tip says, and loses it with every habit.
// `node test.mjs table` prints every evening.
import { HABITS, HANDS, LAZY, plan, play, SPANS } from "./player.mjs";
import { chapters, levels } from "./src/levels.ts";
import { begin, COLS, half, placeOf, ROOF, SIDE, starsFor, STEP, step, strength } from "./src/rules.ts";
import { whyLost } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  table = process.argv[2] === "table",
  near = (a, b, d = 0.01) => Math.abs(a - b) < d;

/* ---------- the rules ---------- */
const base = { id: "t", name: "", say: "", squad: 10, pace: 1, from: 6, rows: [[4, "########"]] },
  wait = (l, x, sec) => {
    const f = begin(l),
      ev = [];
    for (let i = 0; i < Math.round(sec / STEP) && !f.over; i++) {
      f.to = x;
      ev.push(...step(f, l));
    }
    return { f, ev };
  };
{
  const { f } = wait(base, 5, 1);
  ok(near(f.cols[0][0].z, 5) && f.cols[0].length === 4, "the flames walk one step a second");
  ok(f.cols[3].length + f.cols[4].length < 8 && f.cols[7].length === 4, "the water only hits what is in front of it");
  const far = wait({ ...base, from: 20, pace: 0.1 }, 5, 5);
  ok(!far.ev.length, "the water reaches too far");
  const blue = { ...base, squad: 1, pace: 0.01, rows: [[1, "oooooooo"]] };
  ok(!wait(blue, 5, 0.9).ev.length && wait(blue, 5, 1.2).ev.length === 1, "a blue flame takes three drops");
  const lost = wait({ ...base, squad: 1, from: 1 }, 9, 9);
  ok(lost.f.over === "lost" && lost.f.why === "roof" && lost.f.roof === 0, "ten flames burn the roof");
  ok(wait({ ...base, rows: [[1, "#........"]], squad: 1, from: 1 }, 9, 9).f.roof === ROOF - 1, "one flame, one hole");
}
{
  const l = { ...base, squad: 5, from: 50, buckets: "1.3x2" },
    { f, ev } = wait(l, 8.7, 6),
    n = ev.filter((e) => e.what === "bucket").map((e) => e.n);
  ok(n.join() === "1,3,-3,6" && f.squad === 12, "the buckets bring", n, f.squad);
  ok(wait(l, 5, 6).f.squad === 5, "buckets that nobody took");
  ok(wait({ ...l, squad: 2, buckets: "x" }, 8.7, 4).f.squad === 1, "nobody is left after an empty bucket");
}
{
  const l = { ...base, from: 60, squad: 4, barrels: [{ who: "smith", need: 24 }] },
    { f, ev } = wait(l, 1.3, 3.2);
  ok(
    ev.some((e) => e.what === "helper" && e.who === "smith") && strength(f) === 6,
    "the smith makes the water stronger",
  );
  const leak = { ...l, barrels: [{ who: "smith", need: 99, leak: 10 }] },
    g = begin(leak);
  g.fill = 50;
  g.x = g.to = 5;
  for (let i = 0; i < 30; i++) step(g, leak);
  ok(near(g.fill, 40), "a barrel with a crack leaks", g.fill);
  const ice = wait({ ...l, barrels: [{ who: "snow", need: 12 }] }, 1.3, 8);
  ok(ice.f.cols[0][0].z > 57.5, "nothing moves when the penguin is out", ice.f.cols[0][0].z);
  const rain = { ...base, squad: 9, pace: 0.1, rows: [[30, "########"]], barrels: [{ who: "cloud", need: 20 }] },
    r = wait(rain, 1.3, 2).f;
  ok(
    r.cols.slice(0, COLS).every((c) => c[0].z > 11.9),
    "the cloud leaves something within reach",
  );
  const wave = wait(
    { ...l, pace: 5, rows: [[1, "########"]], from: 38, barrels: [{ who: "elephant", need: 12 }] },
    1.3,
    7,
  );
  ok(wave.ev.filter((e) => e.what === "out").length === 8, "the elephant blows over the whole street");
}
{
  const l = { ...base, bigs: [{ row: 2, hp: 50, gift: 2 }], rows: [[1, "#......#"]], squad: 10 },
    { f, ev } = wait(l, 5, 3);
  ok(ev.some((e) => e.what === "big") && strength(f) === 6, "a stove leaves its pump");
  const big = wait(l, 9, 9).f;
  ok(big.over === "lost" && big.why === "big" && big.left > 30, "a stove at the house is the end");
  const side = { ...base, rows: [[1, "#......."]], side: { rows: [[2, "####"]], pace: 0.5, from: 4 } };
  ok(near(wait(side, 5, 2).f.cols[COLS][0].z, 3), "the alley has a pace of its own");
  ok(
    wait(side, 1.3, 3).ev.some((e) => e.what === "out" && e.col >= COLS),
    "the water reaches the alley",
  );
  ok(half(4) < half(16) && placeOf(1) === "barrel" && placeOf(5) === "street" && placeOf(9) === "buckets", "places");
}

{
  const l = { ...base, from: 60, squad: 9, barrels: [{ who: "pump", need: 6, times: 3 }] },
    f = wait(l, 1.3, 3).f;
  ok(f.squad === 3 && strength(f) === 9 && f.paid?.join() === "9,3", "six stay at the pump", f.squad, strength(f));
  const few = wait({ ...l, squad: 6 }, 1.3, 3).f;
  ok(few.squad === 6 && !few.fill, "somebody has to be left for a hose", few.squad);
  const g = begin(l);
  for (let i = 0; i < 40; i++) {
    g.to = i < 18 ? 1.3 : 5;
    step(g, l);
  }
  ok(
    g.squad + Math.floor(g.fill + 1e-9) === 9 && g.squad > 3,
    "nobody gets lost on the way to the pump",
    g.squad,
    g.fill,
  );
}

/* ---------- the evenings ---------- */
/** The tip of every evening as a plan, see player.mjs, and for how many of the 12 hands and tempers it has to do. */
const WAYS = {
  street: ["", 12],
  buckets: ["k6 then k", 12],
  smith: ["b0", 9],
  stove: ["k12", 10],
  three: ["k7 b0 then k", 9],
  elephant: ["k6 b0 then k", 9],
  penguin: ["k14 b0", 9],
  leak: ["k10 b0 then k", 7],
  cloud: ["k9 b10 n6 b0", 8],
  greedy: ["b0 k15 b0", 10],
  holes: ["k9 b0 then k", 9],
  alley: ["k15", 9],
  twice: ["k12 t18 k20", 9],
  gusts: ["k9 b0 then k", 10],
  last: ["k17 b0 k30 b10 w5 b0", 9],
  pump: ["k18 b0", 10],
  goldpump: ["k22 b0", 8],
  pause: ["b0 k24", 10],
  triple: ["k28 b0", 9],
  shield: ["k14", 9],
  toomany: ["k24", 9],
  pair: ["k13 s1 s6", 9],
  clouds: ["k8 b20 n6 b0 b20 n6 b0", 9],
  quick: ["k14", 8],
  alone: ["b0 b0 b20 w5 b0", 10],
  icewall: ["k20 b0 b20 w5 b0", 9],
  final: ["k22 b0 b0 k14", 7],
};
/** What an evening is about can't be left out: so many of the 12 at most win with one of these plans, however late the finger is. */
const WITHOUT = {
  pump: [2, "k15", "k18", "k20", "k22", "k24", "k26", "k30"],
  icewall: [4, "k16 b0", "k18 b0", "k20 b0", "k22 b0", "k24 b0", "k20", "k28"],
};
/* the first three are there to look around */
const EASY = 3;
ok(new Set(levels.map((l) => l.id)).size === levels.length, "an id twice");
ok(levels.length === 27 && chapters.length === 6, "there are not twenty-seven evenings");
levels.forEach((l, i) => {
  const [way, want] = WAYS[l.id],
    won = (p, l) => play(l, p).over === "won";
  let hits = 0,
    three = 0,
    habits = 0,
    time = 0,
    most = 0;
  for (const [a, b] of SPANS)
    for (const h of HANDS) {
      const f = play(l, plan(way, a, b, h));
      if (f.over !== "won") {
        ok(whyLost(f, l).length > 40, l.id, "lost and nobody says why");
        continue;
      }
      hits++;
      three += starsFor(f) === 3;
      time = Math.max(time, f.t);
      most = Math.max(most, f.most);
    }
  ok(hits >= want, l.id, "the tip wins only", hits, "of 12, not", want);
  ok(three, l.id, "nobody gets three stars");
  ok(time < 125, l.id, "takes", time);
  const [few, ...plans] = WITHOUT[l.id] ?? [0];
  for (const p of plans)
    for (const late of [0, 2, 4, 6, 8, 10]) {
      let more = 0;
      for (const [a, b] of SPANS) for (const h of HANDS) more += play(l, plan(p, a, b, h), late).over === "won";
      ok(more <= few, l.id, "is won without its helper:", p, `${late}/30 s late,`, more, "of 12");
    }
  for (const [n, p] of Object.entries(HABITS)) {
    let n12 = 0;
    for (const [a, b] of SPANS) for (const h of HANDS) n12 += won(plan(p, a, b, h), l);
    habits += n12;
    ok(i < EASY || n12 <= 6, l.id, "is won by a habit:", n, n12, "of 12");
  }
  const lazy = Object.entries(LAZY)
    .filter(([, p]) => won(p(), l))
    .map(([n]) => n);
  /* on the first evening there is only the street */
  ok(!lazy.length || (i < EASY && lazy.every((n) => n.startsWith("always"))), l.id, "is won by", lazy);
  let swings = 0;
  for (let w = 0.3; w < 3.01; w += 0.3) for (const a of [3.2, 4]) swings += won((f) => 5 + a * Math.sin(f.t * w), l);
  ok(swings < 3, l.id, "is won by swinging to and fro,", swings, "of 20 ways");
  for (const h of ["say", "key"]) ok(l[h].length < 170, l.id, h, "is too long");
  const flames = begin(l).cols.reduce((a, c) => a + c.length, 0);
  ok(flames < 900, l.id, "has", flames, "flames, too many for a small phone");
  ok(!l.side || (!l.barrels && l.side.rows.every(([, r]) => r.length === SIDE)), l.id, "an alley and a barrel");
  if (table)
    console.log(
      `${l.id.padEnd(9)} tip ${String(hits).padStart(2)}/12, three stars ${String(three).padStart(2)}, habits ${String(habits).padStart(2)}/48, swings ${swings}/20, ${String(flames).padStart(3)} flames, ${time.toFixed(0).padStart(3)} s, squad ${most}`,
    );
});

/* ---------- what is said after a loss ---------- */
{
  /* somebody who stands on the left in the end: the card names only what is there */
  const seen = { alley: 0, nothing: 0, pump: 0, barrel: 0 };
  for (const l of levels)
    for (const from of [0, 8, 20, 40]) {
      const f = play(l, (f) => (f.t < from ? 5 : 1.3));
      if (f.over !== "lost") continue;
      const why = whyLost(f, l),
        b = l.barrels?.[f.barrel],
        there = l.side ? "alley" : !b ? "nothing" : b.who === "pump" ? "pump" : "barrel";
      if (/you were in the alley/.test(why)) ok(there === "alley", l.id, "has no alley:", why);
      if (/nothing to do/.test(why)) ok(there === "nothing", l.id, "has something on the left:", why);
      if (/drops were still missing/.test(why)) ok(there === "barrel", l.id, "has no barrel any more:", why);
      if (/barrel could wait/.test(why))
        ok(
          l.barrels?.some((q) => q.who !== "pump"),
          l.id,
          "never had a barrel:",
          why,
        );
      if (/pump could wait|waited at the pump/.test(why)) ok(there === "pump", l.id, "has no pump:", why);
      if (/in the alley,|nothing to do|could wait|waited at the pump/.test(why)) seen[there]++;
    }
  ok(Object.values(seen).every(Boolean), "not every left side was seen:", JSON.stringify(seen));
  /* the same on the right: some evenings have no buckets */
  const right = { none: 0, buckets: 0 };
  for (const l of levels) {
    const f = play(l, () => 8.7);
    if (f.over !== "lost") continue;
    const why = whyLost(f, l);
    ok(
      /at the buckets/.test(why) ? l.buckets : !l.buckets && /^.*Right of the street/.test(why),
      l.id,
      "on the right:",
      why,
    );
    right[l.buckets ? "buckets" : "none"]++;
  }
  ok(right.none && right.buckets, "not every right side was seen:", JSON.stringify(right));
}
{
  /* people who walk about: "nothing to do" counts only the seconds in which nothing was there, and not those in which they filled a barrel */
  const seen = { nothing: 0, filled: 0 };
  let n = 5;
  const dice = () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x7fffff;
  for (const l of levels.filter((l) => !l.side))
    for (let i = 0; i < 40; i++) {
      let to = 5,
        until = 0;
      const had = [],
        f = play(l, (f) => {
          had[Math.floor(f.t)] = !!l.barrels?.[f.barrel];
          if (f.t >= until) {
            to = [1.3, 1.3, 5, 8.7][Math.floor(dice() * 4)];
            until = f.t + 2 + dice() * 9;
          }
          return to;
        });
      if (f.over !== "lost") continue;
      const why = whyLost(f, l),
        there = f.been.map((p, i) => (p === "barrel" ? (had[i + 1] ?? had[i]) : null)).slice(-15),
        empty = there.filter((q) => q === false).length,
        full = there.filter((q) => q).length;
      if (/Left of the street/.test(why)) {
        seen.nothing++;
        ok(
          Math.abs(+why.match(/for (\d+) of/)[1] - empty) <= 1,
          l.id,
          "empty for",
          empty,
          "seconds, full for",
          full,
          why,
        );
        ok(empty + 1 >= full, l.id, "was mostly filled:", empty, full, why);
      } else if (/barrel could wait: [^,]*\.$/.test(why)) {
        seen.filled++;
        ok(full + 1 >= empty || empty <= 5, l.id, "was mostly empty:", empty, full, why);
      }
    }
  ok(seen.nothing > 9 && seen.filled > 9, "too few of them to say anything:", JSON.stringify(seen));
}
{
  const l = levels.find((q) => q.id === "greedy"),
    said = (p) => whyLost(play(l, p), l);
  /* here everybody is out of the barrels long before the end. The one with a crack is never full */
  ok(
    said(() => 1.3).includes("nothing to do"),
    "always at the barrels, and they are empty:",
    said(() => 1.3),
  );
  const crack = levels.find((q) => q.id === "leak"),
    there = whyLost(
      play(crack, () => 1.3),
      crack,
    );
  ok(there.includes("barrel could wait"), "always at the barrel:", there);
  ok(
    said(() => 8.7).includes("Enough is enough"),
    "always at the buckets:",
    said(() => 8.7),
  );
  const a = levels.find((q) => q.id === "alley"),
    past = whyLost({ ...play(a, () => 5), alley: 6 }, a);
  ok(past.includes("down the alley"), "nobody looks into the alley:", past);
  const alone = said(plan("", 0, 0));
  ok(alone.includes("can't hold it"), "always on the street:", alone);
  const p = levels.find((q) => q.id === "pump"),
    early = whyLost(play(p, plan("k9 b0", 1.5, 3)), p);
  ok(early.includes("came too early: you were nine"), "too early at the pump:", early);
  /* one can't be many enough for the pump of 5-2, so nobody may hear that it came too early. And the smith of 3-1 is needed, so the tip names her */
  const many = levels.find((q) => q.id === "toomany");
  let pays = 0,
    wrong = "";
  for (let k = 18; k <= 60; k += 3)
    for (const [lo, hi] of SPANS)
      for (const h of HANDS) {
        const f = play(many, plan(`k${k} b0`, lo, hi, h));
        if (f.paid && f.paid[1] * 2 > f.paid[0]) pays++;
        if (f.over !== "won" && f.paid && /too early|few buckets later/.test(whyLost(f, many)))
          wrong = whyLost(f, many);
      }
  const gone = whyLost(play(many, plan("k20 b0", 1.5, 3)), many);
  ok(!pays && !wrong && gone.includes("leave it alone"), "the pump that never pays:", pays, wrong, gone);
  const holes = levels.find((q) => q.id === "holes"),
    alone3 = ["k", "k9 then k", "k12", "k15", "k18", "k24"].filter((way) =>
      SPANS.some(([lo, hi]) => HANDS.some((h) => play(holes, plan(way, lo, hi, h)).over === "won")),
    );
  ok(!alone3.length && /smith/.test(holes.key), "3-1 without the smith:", alone3.join(), holes.key);
  const c = levels.find((q) => q.id === "clouds"),
    dry = whyLost(play(c, plan("b0", 1.5, 3)), c);
  ok(dry.includes("rained on only"), "the cloud came out for nothing:", dry);
  /* the tip of 3-3 says that the smith can sleep on, so no loss there may say the opposite. #382 */
  const g = levels.find((q) => q.id === "twice");
  let missed = 0,
    few = 0;
  for (const way of [
    "",
    "k5",
    "k8",
    "k12",
    "k12 then k",
    "k5 then k",
    "then k",
    "b0",
    "k8 b0",
    "k6 t18 k20",
    "k8 t18 k20",
  ])
    for (const [lo, hi] of SPANS)
      for (const h of HANDS) {
        const e = play(g, plan(way, lo, hi, h));
        if (e.over === "won") continue;
        const why = whyLost(e, g);
        ok(!/smith/i.test(why), "3-3 lost with", way, "says", why);
        missed += /golden bucket came by without you/.test(why);
        few += /at the golden bucket/.test(why);
        if (/golden bucket/.test(why))
          ok(e.gold && (!e.gold[1] || e.gold[0] < 12), "3-3 lost with", way, "but was there:", why);
      }
  ok(missed && few, "3-3 lost at the golden bucket: missed", missed, "times, too few", few, "times");
}
if (bad) process.exit(1);
console.log("bucket-brigade: every evening is won by its tip, and by no habit");
