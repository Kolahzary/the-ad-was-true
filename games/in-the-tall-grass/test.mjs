// Tries everything: every night can be done with everybody home, also when somebody comes back, and nobody comes along for nothing.
import { nights } from "./src/nights.ts";
import { after, allHome, begin, gateOpen, lit, mapOf, moves, sees, solve } from "./src/rules.ts";
import { chapters } from "./src/story.ts";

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
const ways = [];
ok(
  nights.length === chapters.length * 4 && chapters.every((c) => c.nights.length === 4),
  "nights and stories don't match",
  nights.length,
);
ok(new Set(nights.map((n) => n.id)).size === nights.length, "the same name twice");
ok(new Set(nights.map((n) => n.rows.join())).size === nights.length, "the same map twice");
for (const [i, q] of nights.entries()) {
  const m = mapOf({ ...q, name: "" }),
    a = solve(m, 900000);
  ok(
    q.rows.length === 9 && q.rows.every((r) => r.length === 7) && q.rows.join("").split("H").length === 2,
    q.id,
    "a crooked map",
  );
  ok(a.all && allHome(walk(m, a.all)), q.id, "not everybody gets home");
  if (!a.all) continue;
  ways.push(`${a.all.length}${a.any.length < a.all.length ? `(${a.any.length})` : ""}`);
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
  /* who was left behind two nights before stands there too */
  if (i >= 2 && nights[i - 2].with.length && q.id !== "f4") {
    ok(q.ghost, q.id, "has no place for who comes back");
    if (!q.ghost) continue;
    const e = solve(mapOf({ ...q, name: "", strange: [...q.strange, { kind: "hollow", at: q.ghost }] }), 900000);
    ok(e.all, q.id, "can't be done with a guest");
  }
}
if (bad) process.exit(1);
console.log(
  `all good: ${nights.length} nights, steps with everybody (and the short way that leaves somebody): ${ways.join(", ")}`,
);
