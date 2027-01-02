// Tries everything: every night can be done with everybody home, also when somebody comes back, and nobody comes along for nothing.
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { AD, AD_STEPS } from "./src/ad.ts";
import { nights } from "./src/nights.ts";
import { after, allHome, begin, gateOpen, heard, lastWay, lit, mapOf, moves, sees, solve } from "./src/rules.ts";
import { chapters } from "./src/story.ts";

// node test.mjs   shares the nights out over at most 4 processes, or as many as SHARES says
const [share, shares] = process.argv.slice(2).map(Number);
if (!shares) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    all = await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise((done) => fork(import.meta.filename, [String(i), String(n)]).on("exit", (c) => done(c ?? 1))),
      ),
    );
  if (all.some((c) => c)) process.exit(1);
  console.log(`all good: ${nights.length} nights`);
  process.exit(0);
}
let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  go = (dir) => ({ do: "go", dir }),
  wait = { do: "wait" },
  walk = (m, l) =>
    l.reduce(
      (s, v) => after(m, s, v) ?? ok(false, m.n.id, "a step that can't be done", JSON.stringify(v)) ?? s,
      begin(m),
    ),
  tiny = (rows, strange = [], helpers = []) => {
    const y = rows.findIndex((r) => r.includes("@")),
      you = [rows[y].indexOf("@"), y];
    return mapOf({ id: "tiny", name: "", rows: rows.map((r) => r.replace("@", ".")), you, strange, with: helpers });
  };

/* ---------- the rules, one by one ---------- */
{
  /* the tall one sees along a line, not into the grass, and walks to where it saw you last */
  let m = tiny([".....", ".###.", "@,..."], [{ kind: "shade", at: [4, 2] }]);
  ok(!sees(m, begin(m), 14, 10, false), "it sees through the grass");
  m = tiny(["@....", ".###.", "....."], [{ kind: "shade", at: [4, 0] }]);
  let s = after(m, begin(m), wait);
  ok(s.foes[0] === 3 && s.mind[0] === 0, "it doesn't come");
  s = after(m, s, go(2));
  ok(s.foes[0] === 2 && s.mind[0] === 0, "it forgets at once", s.foes[0]);
  /* right beside you the grass doesn't help */
  m = tiny(["@,.."], [{ kind: "shade", at: [2, 0] }]);
  s = after(m, begin(m), go(1));
  ok(s.end === "caught", "hidden right under its nose");
  /* Skree calls whoever can see it, and the box says so when nobody does */
  m = tiny(["@.,..", "....."], [{ kind: "shade", at: [4, 0] }], ["skree"]);
  s = after(m, begin(m), { do: "put", who: 0, dir: 1 });
  ok(s.foes[0] === 4 && !heard(m, s), "it comes to a song it can't see", s.foes[0]);
  m = tiny(["@....", "....."], [{ kind: "shade", at: [4, 0] }], ["skree"]);
  s = after(m, begin(m), { do: "put", who: 0, dir: 1 });
  ok(s.foes[0] === 3 && heard(m, s), "it doesn't come to a song it sees", s.foes[0]);
  /* the light keeps it out, but not from whoever stands right beside it */
  m = tiny(["...@.."], [{ kind: "shade", at: [5, 0] }], ["lumi"]);
  s = after(m, begin(m), { do: "put", who: 0, dir: 3 });
  ok(s.foes[0] === 5 && !s.end, "it walks into the light", s.foes[0]);
  s = after(m, s, go(1));
  ok(s.end === "caught" && lit(m, s, s.you), "the light protects whoever stands right beside it", s.end);
  /* light holds it, and keeps it out */
  m = tiny(["@....."], [{ kind: "shade", at: [5, 0] }], ["lumi"]);
  s = after(m, begin(m), { do: "put", who: 0, dir: 1 });
  ok(!lit(m, s, 4) && lit(m, s, 3), "the light is too large");
  for (let i = 0; i < 9; i++) s = after(m, s, wait);
  ok(s.foes[0] > 3 && !s.end, "it walks in the light", s.foes[0]);
  /* it listens to the singer from beside */
  m = tiny(["...@", ".##.", "...."], [{ kind: "shade", at: [0, 0] }], ["skree"]);
  s = after(m, begin(m), { do: "put", who: 0, dir: 3 });
  for (let i = 0; i < 4; i++) s = after(m, s, wait);
  ok(s.foes[0] === 1 && s.help[0] === 2, "it doesn't stop at the song", s.foes[0], s.help[0]);
  /* the twin: left is right, up is up */
  m = tiny(["...", "...", "...", "@.."], [{ kind: "twin", at: [2, 1] }]);
  s = after(m, begin(m), go(0));
  ok(s.foes[0] === 2, "up isn't up");
  s = after(m, s, go(1));
  ok(s.foes[0] === 1 && s.you === 7, "right isn't left", s.foes[0]);
  ok(after(m, begin(m), wait).foes[0] === 5, "it moves when you wait");
  /* the one that stands */
  m = tiny(["@....."], [{ kind: "still", at: [5, 0] }]);
  s = after(m, begin(m), go(1));
  ok(s.foes[0] === 5, "it moves while you look");
  ok(after(m, begin(m), wait).foes[0] === 4, "it stands while nobody looks");
  /* the slow one */
  m = tiny(["@......"], [{ kind: "hollow", at: [6, 0] }]);
  s = begin(m);
  const at = [];
  for (let i = 0; i < 4; i++) at.push((s = after(m, s, wait)).foes[0]);
  ok(at.join() === "6,5,5,4", "it isn't slow", at.join());
  /* the small one: in your footsteps, three turns behind, also over a stone */
  m = tiny(["@......", "......."], [{ kind: "small", at: [0, 1] }]);
  s = begin(m);
  const steps = [];
  for (let i = 0; i < 6; i++) steps.push((s = after(m, s, go(1))).foes[0]);
  ok(steps.join() === "0,0,0,1,2,3", "it isn't in your footsteps", steps.join());
  ok(after(m, after(m, after(m, s, wait), wait), wait).end === "caught", "one can stand still before it");
  m = tiny(["..o...G", "@......", "......."], [{ kind: "small", at: [0, 2] }]);
  s = begin(m);
  for (const d of [0, 1, 1, 1, 1, 1]) s = after(m, s, go(d));
  ok(s.foes[0] === 2 && gateOpen(m, s), "it is too light for a stone", s.foes[0]);
  /* Dob is in its way, too */
  m = tiny(["@......"], [{ kind: "small", at: [6, 0] }], ["dob"]);
  s = after(m, begin(m), { do: "put", who: 0, dir: 1 });
  for (let i = 0; i < 9; i++) s = after(m, s, wait);
  ok(s.foes[0] === 6 && !s.end, "it walks through Dob", s.foes[0]);
  /* stones, gates, water */
  m = tiny(["o@G.", "~~~~"], [], ["dob", "wim"]);
  s = begin(m);
  ok(!after(m, s, go(1)) && !after(m, s, go(2)), "through a gate or over water");
  s = after(m, s, { do: "put", who: 0, dir: 3 });
  ok(gateOpen(m, s) && after(m, s, go(1)), "Dob doesn't open the gate");
  s = after(m, begin(m), { do: "put", who: 1, dir: 2 });
  ok(after(m, s, go(2)), "Wim doesn't carry");
  ok(!after(m, begin(m), { do: "put", who: 1, dir: 3 }), "Wim on dry land");
  s = after(m, s, go(2));
  ok(!after(m, s, { do: "take", who: 1 }), "taken away under your own feet");
}

/* ---------- the nights ---------- */
/** How many of 200 careless players bring everybody home: any step that isn't caught at once, or, with the chance `run`, one that is nearer to the house. */
const lazy = (m, seed, run) => {
  let won = 0;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff,
    far = (s) => {
      const d = Array(m.cell.length).fill(99),
        l = [m.cell.indexOf("H")];
      d[l[0]] = 0;
      for (const c of l)
        for (const n of m.next[c])
          if (n >= 0 && d[n] === 99 && !"#G".includes(m.cell[n]) && (m.cell[n] !== "~" || s.help.includes(n))) {
            d[n] = d[c] + 1;
            l.push(n);
          }
      return d;
    };
  for (let g = 0; g < 200; g++) {
    let s = begin(m);
    for (let k = 0; k < 100 && !s.end; k++) {
      const all = moves(m, s).flatMap((v) => after(m, s, v) ?? []),
        safe = all.filter((n) => n.end !== "caught");
      let l = safe.length ? safe : all;
      if (rnd() < run) {
        const d = far(s),
          best = Math.min(...l.map((n) => d[n.you]));
        l = l.filter((n) => d[n.you] === best);
      }
      s = l[Math.floor(rnd() * l.length)];
    }
    if (allHome(s)) won++;
  }
  return won;
};
/** Follows the way for a while and then goes anywhere, only never into the arms of something. Gives back all states before it was caught. */
const strays = (m, way, seed) => {
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff,
    past = [];
  let s = begin(m);
  for (let k = 0, n = rnd() * way.length * 0.7; k < 90 && !s.end; k++) {
    past.push(s);
    if (k < n) s = after(m, s, way[k]);
    else {
      const all = moves(m, s).flatMap((v) => after(m, s, v) ?? []),
        safe = all.filter((q) => q.end !== "caught"),
        l = safe.length ? safe : all;
      s = l[Math.floor(rnd() * l.length)];
    }
  }
  return s.end === "caught" ? past : null;
};
const ways = [],
  agos = [];
ok(
  nights.length === chapters.length * 4 && chapters.every((c) => c.nights.length === 4),
  "nights and stories don't match",
  nights.length,
);
ok(new Set(nights.map((n) => n.id)).size === nights.length, "the same name twice");
ok(new Set(nights.map((n) => n.rows.join())).size === nights.length, "the same map twice");
for (const [i, q] of nights.entries()) {
  if (i % shares !== share) continue;
  const m = mapOf({ ...q, name: "" }),
    a = solve(m, 900000);
  ok(
    q.rows.length === 9 && q.rows.every((r) => r.length === 7) && q.rows.join("").split("H").length === 2,
    q.id,
    "a crooked map",
  );
  ok(a.all && allHome(walk(m, a.all)), q.id, "not everybody gets home");
  if (!a.all) continue;
  ways.push(`${i + 1}: ${a.all.length}${a.any.length < a.all.length ? `(${a.any.length})` : ""}`);
  /* caught: the card says how many steps ago there was still a way home for everybody, and that is the truth */
  for (let g = 0; g < 5; g++) {
    const past = strays(m, a.all, i * 50 + g + 1);
    if (!past) continue;
    let real = 1,
      says;
    while (!solve(m, 300000, past[past.length - real]).all) real++;
    const look = lastWay(m, past);
    while (!(says = look.next()).done);
    ok(says.value === real, q.id, "everybody could get home", real, "steps ago, it says", says.value);
    agos.push(real);
  }
  /* there is time to look: nothing catches you in the first step, whatever you do */
  ok(
    moves(m, begin(m)).every((v) => after(m, begin(m), v)?.end !== "caught"),
    q.id,
    "caught by the first step",
  );
  if (q.with.length) {
    ok(!solve(mapOf({ ...q, name: "", with: [] }), 400000).any, q.id, "nobody is needed");
    /* leaving somebody is the quick way */
    ok(a.left > 0 && a.any.length < a.all.length, q.id, "it costs nothing to bring everybody");
    if (q.with.length > 1)
      for (const h of q.with) {
        const e = solve(mapOf({ ...q, name: "", with: q.with.filter((k) => k !== h) }), 400000);
        ok(!e.all || q.with.length > 3, q.id, "nobody needs", h);
      }
  }
  for (const k in q.strange) {
    const e = solve(mapOf({ ...q, name: "", strange: q.strange.filter((_, j) => j !== +k) }), 400000);
    ok(!e.all || e.all.length < a.all.length, q.id, "nobody has to fear", q.strange[k].kind);
  }
  /* a year later: nobody gets everybody home by wandering about, or by running home, with or without a few steps aside */
  if (i >= 24)
    for (const run of [0, 0.65, 1]) {
      const n = lazy(m, i + 1, run);
      /* the first one only shows what the small one does */
      ok(n <= (i === 24 ? 40 : 12), q.id, "won by", run ? "running" : "wandering", n, "of 200");
    }
  /* who was left behind two nights before stands there too */
  if (i >= 2 && nights[i - 2].with.length && q.id !== "f4") {
    ok(q.ghost, q.id, "has no place for who comes back");
    if (!q.ghost) continue;
    const e = solve(mapOf({ ...q, name: "", strange: [...q.strange, { kind: "hollow", at: q.ghost }] }), 900000);
    ok(e.all, q.id, "can't be done with a guest");
  }
}
ok(agos.length * shares > 30 && agos.some((n) => n > 3), "too few were caught to say anything", agos.join(" "));
{
  /* in a corner from the first step on: there never was a way */
  const m = tiny(["#@#H", "####"], [{ kind: "hollow", at: [3, 0] }]),
    s = begin(m);
  ok(lastWay(m, [s, s]).next().value === null, "a way home out of a cage");
}
{
  /* the fake ad: every step can be done, he is seen on the way, and the last one is where he is caught */
  const m = mapOf(AD),
    seen = [];
  let s = begin(m);
  for (const [i, dir] of AD_STEPS.entries()) {
    const n = after(m, s, go(dir));
    ok(n && !s.end, "the fake ad: step", i + 1, s.end ? "comes after the end" : "goes nowhere");
    s = n ?? s;
    if (s.mind[0] >= 0 && !s.end) seen.push(i + 1);
  }
  ok(seen.length, "the fake ad: nobody ever sees him");
  ok(s.end === "caught", "the fake ad: he is not caught at the end");
}
if (bad) process.exit(1);
console.log(`steps with everybody (and the short way that leaves somebody): ${ways.join(", ")}`);
