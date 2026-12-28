// Walks through every way a week can go, and checks that nothing in it is a guess.
import * as W from "./src/week.ts";
import { ENDS, LOOKS, beats as B } from "./src/story.ts";
import { attentive, ends, over, wise } from "./walk.mjs";
let bad = 0;
const ok = (c, ...t) => {
  if (!c) {
    bad++;
    console.log("FAIL", ...t);
  }
};
const at = (id) => B.findIndex((b) => b.id === id),
  choices = B.filter((b) => b.kind === "choice"),
  rooms = B.filter((b) => b.kind === "rooms").flatMap((b) => b.rooms.map((r) => `${b.day}.${r}`));

/* ---------- what is true ---------- */
const facts = Array.from({ length: 400 }, (_, i) => W.draw(i * 7919 + 1)),
  values = (k) => [...new Set(facts.map((f) => f[k]))];
for (const f of facts) {
  ok(new Set([f.loves, f.hates, f.sash]).size === 3, "two people share a colour", f);
  ok(f.proud !== f.lost, "proud of the lost battle", f);
}
for (const [k, n] of Object.entries({
  loves: 4,
  hates: 4,
  sash: 4,
  bow: 2,
  ear: 2,
  proud: 3,
  lost: 3,
  cup: 2,
  letter: 2,
  spy: 2,
  thief: 3,
  watched: 2,
  door: 3,
  toast: 3,
}))
  ok(values(k).length === n, k, "is always", values(k));
ok(JSON.stringify(W.draw(5)) === JSON.stringify(W.draw(5)), "the same week is not the same");

/* ---------- never a guess: whatever changes the best answer could be seen before, in a room that says so ---------- */
const flags = [
    [],
    ["lie"],
    ["mocked"],
    ["pretend"],
    ["pretend", "believed"],
    ["pretend", "believed", "foiled"],
    ["traitor"],
    ["believed"],
  ],
  state = (f, extra) => ({ ...W.begin(f), seen: ["2.kitchen"], q: 3, g: 3, ...extra }),
  tops = (b, s) => {
    const o = b.options(s),
      top = Math.max(...o.map(W.worth));
    return o
      .filter((q) => W.worth(q) === top)
      .map((q) => q.id)
      .join();
  };
let tied = 0;
for (const b of choices) {
  const i = B.indexOf(b);
  ok(b.clues.length, b.id, "has no clue");
  for (const c of b.clues) {
    if (/^\d/.test(c))
      ok(
        rooms.includes(c) && B.findIndex((q) => q.kind === "rooms" && q.day === +c[0]) < i,
        b.id,
        "has its clue too late",
        c,
      );
    else ok(at(c) >= 0 && at(c) <= i, b.id, "has a clue that is nowhere", c);
  }
  for (const f of facts.slice(0, 60))
    for (const fl of flags) {
      if (b.when && !b.when(state(f, { flags: fl }))) continue;
      const mine = tops(b, state(f, { flags: fl }));
      for (const k of Object.keys(f))
        for (const v of values(k)) {
          const h = { ...f, [k]: v };
          if (v === f[k] || new Set([h.loves, h.hates, h.sash]).size < 3 || h.proud === h.lost) continue;
          if (tops(b, state(h, { flags: fl })) === mine) continue;
          tied++;
          /* the rooms of this choice have to look different, too, and all that say it in the notebook say it there */
          const tells = b.clues.filter((c) => LOOKS[c] && LOOKS[c].note(f, state(f)) !== LOOKS[c].note(h, state(h)));
          ok(tells.length, b.id, "depends on", k, "and nobody says it");
          for (const c of tells)
            ok(
              JSON.stringify(LOOKS[c].says(f, state(f))) !== JSON.stringify(LOOKS[c].says(h, state(h))),
              c,
              "looks the same with another",
              k,
            );
          ok(b.missed(state(f, { flags: fl })), b.id, "has nothing to say at the end");
        }
    }
}
ok(tied > 2000, "hardly anything depends on what is true", tied);

/* ---------- every way through a week ---------- */
const N = 5,
  IDS = Object.keys(ENDS);
for (let i = 0; i < N; i++) {
  const e = ends(W.draw(i * 31 + 2));
  ok(
    IDS.every((k) => e[k] > 0),
    "an end can't be reached in week",
    i,
    e,
  );
  ok(e.seat + e.inn < 0.006, "blind choices get to the throne", i, e.seat + e.inn);
  ok(e.scullery + e.goats + e.dungeon + e.duke > 0.55, "blind choices end too well", i, e);
}
const sharp = over(N, attentive),
  all = over(N, wise);
ok(sharp.seat + sharp.inn > 30, "looking around is not enough", sharp);
ok(
  (sharp.scullery ?? 0) + (sharp.goats ?? 0) + (sharp.dungeon ?? 0) < 3,
  "whoever looks around is still thrown out",
  sharp,
);
ok(all.seat + all.inn > 70, "even the best answers don't get there", all);

/* ---------- people remember, and a week can be saved and gone back to ---------- */
const play = (seed, choose) => {
  const f = W.draw(seed),
    did = [];
  let s = W.begin(f);
  while (s.at < B.length && !s.end) {
    const b = B[s.at],
      m = b.kind === "scene" ? "+" : choose(b, s);
    const n = W.move(B, s, m);
    if (!n) return ok(false, "stuck at", b.id, m);
    did.push(m);
    s = n;
  }
  return { s, did };
};
const r = W.dice(99),
  any = (a) => a[Math.floor(r() * a.length)],
  loose = (b, s) =>
    b.kind === "rooms" ? any(b.rooms.filter((q) => !W.been(s, `${b.day}.${q}`))) : any(b.options(s)).id;
for (let i = 0; i < 1500; i++) {
  const { s, did } = play(i, loose),
    has = (id) => s.log.some((l) => l.id === id),
    e = W.finish(s);
  ok(ENDS[e], "no such end", e);
  ok(!W.has(s, "lie") || has("thanks") || s.at < at("thanks"), "the lie is forgotten", i);
  ok(!W.has(s, "mocked") || has("notes") || s.at < at("notes"), "the joke is forgotten", i);
  ok(ENDS[e].stars === 3 || W.worst(s), "a bad end and nobody's fault", i, e);
  ok(
    s.log.every((l) => l.lost >= 0),
    "better than the best",
    s.log,
  );
  ok(did.length < 60 && did.every((m) => /^[a-z+]{1,12}$/.test(m)), "a move that can't be saved", did);
  const back = W.again(B, i, did);
  ok(JSON.stringify(back.s) === JSON.stringify(s), "a saved week goes on differently", i);
  const w = W.worst(s);
  if (!w) continue;
  const day = B[at(w.id)].day,
    q = W.again(B, i, did, day);
  ok(q && B[q.s.at].day === day && q.did.length < did.length && !q.s.end, "can't go back to the morning", i, w.id);
}
ok(W.again(B, 3, ["+", "cellar"]) === null, "a room that is not there");
ok(W.move(B, W.begin(W.draw(1)), "gallery") === null, "a room before the time");

/* ---------- the words ---------- */
ok(rooms.every((q) => LOOKS[q]) && Object.keys(LOOKS).every((q) => rooms.includes(q)), "rooms and looks don't match");
for (const [k, q] of Object.entries(LOOKS)) ok(q.door.length < 58, k, "is described at too much length", q.door.length);
for (const f of facts.slice(0, 80))
  for (const fl of flags) {
    const s = state(f, { flags: fl }),
      lines = [
        ...B.flatMap((b) =>
          b.kind === "scene"
            ? b.lines(s)
            : b.kind === "choice"
              ? [...b.ask(s), ...b.options(s).flatMap((o) => o.says)]
              : b.lines,
        ),
        ...Object.values(LOOKS).flatMap((q) => q.says(f, s)),
      ];
    for (const l of lines) ok(l.t.length > 2 && l.t.length < 150 && !/undefined|\[object/.test(l.t), "a line", l.t);
    for (const b of choices)
      for (const o of b.options(s))
        ok(
          o.text.length < 76 && o.says.length && o.says.every((l) => l.t),
          b.id,
          o.id,
          "says nothing or too much",
          o.text.length,
        );
  }
if (bad) process.exit(1);
console.log(
  `one-week-at-the-court ok: ${choices.length} choices, ${rooms.length} rooms to look into, ${IDS.length} ends. Blind to the throne: ${over(3, null).seat * 2}%, looking around: ${Math.round(sharp.seat + sharp.inn)}%`,
);
