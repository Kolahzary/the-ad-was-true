// Walks through every way a week can go, and checks that nothing in it is a guess.
import * as W from "./src/week.ts";
import { ENDS, LOOKS, ROOMS, beats as B, lesson } from "./src/story.ts";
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

/* ---------- the end card only says "you had it in your notebook" to somebody who could have known ---------- */
{
  const asked = (id, seen, more, extra) => {
      const f = { ...facts[0], ...more };
      return lesson(B[at(id)], { ...state(f, extra), seen });
    },
    colours = { loves: "yellow", hates: "red", sash: "blue" },
    is = (l, how, ...words) => ok(l.how === how && words.every((w) => l.t.includes(w)), "the end card says", l, "not", how, words); // prettier-ignore
  is(asked("coat", ["0.laundry", "0.kitchen"], colours), "missed", "The gallery, Monday", "yellow");
  ok(!asked("coat", ["0.laundry"], colours).t.includes("red"), "the laundry was not walked past");
  is(asked("coat", ["0.gallery"], colours), "notebook", "yellow");
  ok(!asked("coat", ["0.gallery"], colours).t.includes("red"), "nobody was in the laundry");
  is(asked("coat", ["0.kitchen"], colours), "missed", "gallery", "laundry");
  is(asked("battle", ["1.gallery"], { proud: "hill", lost: "puddle" }), "missed", "The stables, Tuesday", "Goose Hill");
  is(asked("battle", ["1.stables"], { proud: "hill", lost: "puddle" }), "notebook", "Goose Hill");
  is(asked("seal", ["4.garden", "4.laundry"], { thief: "general" }), "notebook", "only buttons", "only jam");
  is(asked("seal", ["4.garden", "4.kitchen"], { thief: "general" }), "missed", "The stables, Friday");
  is(asked("seal", ["4.garden"], { thief: "magpie" }), "notebook", "crown");
  is(asked("council", ["2.kitchen"]), "notebook", "400 candles");
  is(asked("letter", ["1.laundry"], { letter: "test" }), "notebook", "The letter was hers");
  is(asked("candle", ["5.stables"], { door: "roses" }, { flags: ["traitor"] }), "notebook", "rose gate");
  is(asked("council", ["2.garden"]), "missed", "400 candles");
  is(asked("kettle", []), "told");
  /* somebody who looks into any two rooms, compares the notes with thousands of other weeks, and takes what is best on average */
  const worlds = Array.from({ length: 600 }, (_, i) => W.draw(i * 104729 + 13)),
    known = new Map(),
    count = { weeks: 0, notebook: 0, missed: 0, told: 0 },
    careful = (b, s) => {
      if (b.kind === "rooms") return loose(b, s);
      const mine = b.clues.filter((c) => LOOKS[c] && s.seen.includes(c)),
        notes = mine.map((c) => LOOKS[c].note(s.f, s)),
        here = b.options(s).map((o) => o.id),
        /* the same notes and the same standing at court: the same answer */
        k = JSON.stringify([b.id, notes, here, s.q, s.g, s.d, s.flags]);
      if (!known.has(k)) {
        const sum = Object.fromEntries(here.map((id) => [id, 0]));
        for (const f of worlds)
          if (mine.every((c, n) => LOOKS[c].note(f, s) === notes[n]))
            for (const o of b.options({ ...s, f })) sum[o.id] += W.worth(o);
        known.set(k, here.reduce((a, c) => (sum[c] > sum[a] ? c : a))); // prettier-ignore
      }
      return known.get(k);
    };
  for (let i = 0; i < 1000; i++) {
    const { s, did } = play(i * 17 + 5, careful);
    count.weeks++;
    const w = W.worst(s);
    if (!w) continue;
    const b = B[at(w.id)];
    let n = did.length;
    while (B[W.again(B, i * 17 + 5, did.slice(0, n)).s.at] !== b) n--;
    const then = W.again(B, i * 17 + 5, did.slice(0, n)).s,
      l = lesson(b, then);
    count[l.how]++;
    ok(l.how !== "notebook", "careful, and still blamed", b.id, then.seen, l.t);
    ok(l.t.length > 20 && l.t.length < 330, "a lesson of", l.t.length, l.t);
    if (l.how === "missed")
      for (const c of then.seen)
        ok(!l.t.includes(`${ROOMS[c.slice(2)]}, ${["Mon", "Tues", "Wednes", "Thurs", "Fri", "Satur", "Sun"][+c[0]]}day.`), "was in", c, "and is told it was walked past"); // prettier-ignore
  }
  ok(count.missed > 300, "careful players hardly miss anything", count);
  if (process.argv[2] === "lessons") console.log(count);
}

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
/* whoever comes back with a clue hears it in other words: nothing is said or written down twice in a week, and it still says the same */
{
  let back = 0;
  const told = (c, f, s) => LOOKS[c].says(f, s).map((l) => l.t);
  for (const f of facts.slice(0, 40))
    for (let i = 0; i < 40; i++) {
      /* two rooms a day, and all the rest of the week in between */
      const seen = [];
      for (const b of B.filter((b) => b.kind === "rooms"))
        for (let n = 0; n < b.visits; n++) seen.push(any(b.rooms.map((q) => `${b.day}.${q}`).filter((q) => !seen.includes(q)))); // prettier-ignore
      const said = new Map(),
        notes = new Set();
      seen.forEach((c, n) => {
        const s = state(f, { seen: seen.slice(0, n) }),
          whole = state(f, { seen });
        for (const t of told(c, f, s)) {
          ok(!said.has(t), c, "says what was said in", said.get(t), t);
          said.set(t, c);
          ok(t.length > 2 && t.length < 150, "a line", t);
        }
        ok(!notes.has(LOOKS[c].note(f, whole)), c, "is in the notebook twice", LOOKS[c].note(f, whole));
        notes.add(LOOKS[c].note(f, whole));
        for (const [k, rooms] of [
          ["letter", ["1.laundry", "2.laundry"]],
          ["toast", ["2.stables", "3.garden", "5.kitchen", "6.kitchen"]],
        ]) {
          // prettier-ignore
          if (!rooms.includes(c) || !rooms.some((r) => s.seen.includes(r))) continue;
          back++;
          for (const v of values(k).filter((v) => v !== f[k])) {
            ok(
              LOOKS[c].note({ ...f, [k]: v }, whole) !== LOOKS[c].note(f, whole),
              c,
              "no longer says anything about",
              k,
            );
            ok(told(c, { ...f, [k]: v }, s).join() !== told(c, f, s).join(), c, "no longer tells anything about", k);
          }
        }
      });
    }
  ok(back > 300, "nobody ever comes back", back);
}
if (bad) process.exit(1);
console.log(
  `one-week-at-the-court ok: ${choices.length} choices, ${rooms.length} rooms to look into, ${IDS.length} ends. Blind to the throne: ${over(3, null).seat * 2}%, looking around: ${Math.round(sharp.seat + sharp.inn)}%`,
);
