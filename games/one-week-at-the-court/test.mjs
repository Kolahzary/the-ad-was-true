// Walks through every way a week can go, and checks that nothing in it is a guess.
import * as W from "./src/week.ts";
import { DAYS, ENDS, LOOKS, ROOMS, beats as B, lesson } from "./src/story.ts";
import {
  ABOUT,
  SAYS,
  SERVANTS,
  TOPICS,
  bridged,
  claim,
  could,
  drawAbroad,
  finishFar,
  proved,
  worlds,
} from "./src/abroad.ts";
import { FAR_ENDS, FAR_LOOKS, farBeats as F, farLesson, farNotes, sure } from "./src/river.ts";
import * as far from "./far.mjs";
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
  is(asked("coat", ["0.laundry", "0.kitchen"], colours), "missed", "The picture gallery, Monday", "yellow");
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
/* ========== the week across the river ========== */
const river = { believer: 0, thinker: 0, planner: 0 };
{
  const G = F.filter((b) => b.kind === "choice"),
    all = Array.from({ length: 300 }, (_, i) => drawAbroad(i * 7919 + 1)),
    where = F.filter((b) => b.kind === "rooms").flatMap((b) => b.rooms.map((r) => `${b.day}.${r}`));
  /* ---------- what is true, and who lies ---------- */
  for (const a of all) {
    ok(a.liar !== a.next, "the same liar twice", a);
    ok(a.slip !== a.is.plan, "the Baron says something wrong about himself", a);
    for (const t of Object.keys(TOPICS))
      ok(a.is[t] !== a.lie[t] && TOPICS[t].includes(a.lie[t]), "a lie that is true", t, a);
  }
  for (const t of Object.keys(TOPICS))
    ok(new Set(all.map((a) => a.is[t])).size === TOPICS[t].length, t, "is not always drawn");
  ok(new Set(all.map((a) => a.liar + a.next)).size === 12, "not everybody lies");
  ok(
    where.every((k) => SAYS[k] && FAR_LOOKS[k]) && Object.keys(SAYS).every((k) => where.includes(k)),
    "rooms and words don't match",
  );
  /* one always lies, the others never do, and nothing but the thing itself is different */
  for (const a of all)
    for (const k of where) {
      const [who, t] = SAYS[k],
        lies = who === (+k[0] < 3 ? a.liar : a.next);
      ok((claim(a, k) === a.is[t]) !== lies, k, "is not said as it should be");
      const b = {
          ...a,
          is: { ...a.is, [t]: claim(a, k) },
          liar: SERVANTS.find((s) => s !== who),
          next: SERVANTS.findLast((s) => s !== who),
        },
        told = (a) => JSON.stringify([FAR_LOOKS[k].says({ a }), FAR_LOOKS[k].note({ a })]);
      ok(told(a) === told(b), k, "sounds different from a liar");
      for (const v of TOPICS[t])
        if (v !== a.is[t])
          ok(
            told({ ...b, is: { ...b.is, [t]: v } }) !== told(b) || v === claim(a, k),
            k,
            "says the same whatever is true",
          );
    }
  /* ---------- the choices ---------- */
  for (const b of G) {
    ok(b.clues.length, b.id, "has no clue");
    for (const c of b.clues)
      ok(SAYS[c] ? +c[0] <= b.day : F.some((q) => q.id === c), b.id, "has a clue that is nowhere", c);
    for (const a of all.slice(0, 60))
      for (const flags of [[], ["fooled"], ["fooled", "signed"], ["traitor"], ["slip", "fooled"]]) {
        const s = { ...far.setOut(3), a, flags, q: 9, g: 9 },
          o = b.options(s),
          t = ABOUT[b.id];
        ok(new Set(o.map((q) => q.id)).size === o.length && o.length > 1, b.id, "has the same answer twice");
        for (const q of o) {
          ok(q.text.length < 62 && q.says.length, b.id, q.id, "says nothing or too much", q.text.length);
          for (const l of [...q.says, ...b.ask(s)])
            ok(l.t.length > 2 && l.t.length < 150 && !/undefined|\[object/.test(l.t), "a line", l.t);
        }
        if (t) {
          const top = o.filter((q) => W.worth(q) === Math.max(...o.map(W.worth)));
          ok(
            top.length === 1 && top[0].id === a.is[t],
            b.id,
            "is best with",
            top.map((q) => q.id),
            "and true is",
            a.is[t],
          );
        }
        ok(b.id === "wish" || b.missed(s).length > 20, b.id, "has nothing to say at the end");
      }
  }
  for (const b of F.filter((b) => b.kind === "scene"))
    for (const a of all.slice(0, 40))
      for (const flags of [[], ["fooled"], ["fooled", "signed"]])
        for (const l of b.lines({ ...far.setOut(3), a, flags }))
          ok(l.t.length > 2 && l.t.length < 150 && !/undefined/.test(l.t), "a line", l.t);
  for (const [k, q] of Object.entries(FAR_LOOKS)) {
    ok(q.door.length < 58, k, "is described at too much length");
    for (const a of all.slice(0, 40))
      for (const l of q.says({ a })) ok(l.t.length > 2 && l.t.length < 150, "a line", l.t.length, l.t);
  }
  /* ---------- whole weeks ---------- */
  const seen = {},
    cards = {},
    quoted = {};
  for (let i = 0; i < 900; i++) {
    const seed = i * 7919 + 1,
      { s, did, end } = far.week(seed, [far.blind, far.believer, far.thinker][i % 3]);
    seen[end] = (seen[end] ?? 0) + 1;
    ok(FAR_ENDS[end], "no such end", end);
    ok(did.every((m) => /^[a-z0-9+]{1,12}$/.test(m)) && did.length < 60, "a move that can't be saved", did);
    ok(
      JSON.stringify(W.again(F, seed, did, 9, far.setOut(seed)).s) === JSON.stringify(s),
      "a saved week goes on differently",
      i,
    );
    ok(FAR_ENDS[end].stars < 3 || bridged(s), "three stars without the bridge", end);
    ok(FAR_ENDS[end].stars > 2 || W.worst(s), "a bad end and nobody's fault", i, end);
    ok(
      farNotes(s).every(([, t]) => t.length < 130),
      "a long note",
    );
    /* the truth always fits to what one knows, and a tick never says something wrong */
    let now = far.setOut(seed);
    for (let n = 0; n <= did.length; n++) {
      if (n) now = W.move(F, now, did[n - 1]);
      const at = now,
        b = F[at.at],
        a = at.a;
      ok(
        worlds(at, true).some((w) => w.liar === a.liar) && worlds(at, false).some((w) => w.liar === a.next),
        "the liar can't be who it is",
        i,
        n,
      );
      for (const k of at.seen) ok(proved(at, k) !== !(claim(a, k) === a.is[SAYS[k][1]]), "a wrong tick", k, i);
      if (b?.kind !== "choice" || at.end) continue;
      if (ABOUT[b.id]) ok(could(at, ABOUT[b.id]).includes(a.is[ABOUT[b.id]]), "the truth is ruled out", b.id, i);
      if (did[n] === undefined || b.id === "wish") continue;
      const l = farLesson(b, at);
      cards[l.how] = (cards[l.how] ?? 0) + 1;
      ok(l.t.length > 20 && l.t.length < 330 && !/undefined/.test(l.t), "a lesson of", l.t.length, l.t);
      /* a clue one walked past is quoted word for word: if it is a lie, the card says so, and only then */
      if (l.how === "missed") {
        const [k, lie] = ["nursery", "coach", "lamps", "bakery", "study"]
          .flatMap((r) => [0, 1, 2, 3, 4, 5, 6].map((d) => `${d}.${r}`))
          .filter((k) => SAYS[k] && !at.seen.includes(k) && l.t.startsWith(`${ROOMS[k.slice(2)]}, ${DAYS[+k[0]]}.`))
          .map((k) => [k, claim(a, k) !== a.is[SAYS[k][1]]])[0];
        quoted[lie] = (quoted[lie] ?? 0) + 1;
        ok(/it's a lie/.test(l.t) === lie, "a lie is quoted as the truth, or the other way round", k, l.t);
        const other = lie && !!ABOUT[b.id] && ABOUT[b.id] !== SAYS[k][1];
        ok(/whom to believe/.test(l.t) === other, "a lie about something else, and nobody says why it helps", k, l.t);
      }
      ok(
        (l.how === "notebook") === (b.clues.some((c) => SAYS[c]) && sure(b, at)),
        "the card is wrong about the notebook",
        b.id,
        i,
      );
    }
    const w = W.worst(s);
    if (!w) continue;
    const day = F.find((b) => b.id === w.id).day,
      q = W.again(F, seed, did, day, far.setOut(seed));
    ok(q && F[q.s.at].day === day && q.did.length < did.length && !q.s.end, "can't go back to the morning", i, w.id);
  }
  for (let i = 0; i < 600; i++) seen[far.week(i, far.blind).end] ??= 1;
  ok(
    Object.keys(FAR_ENDS).every((e) => seen[e] || e === "bridge" || e === "stay"),
    "an end nobody gets to",
    seen,
  );
  ok(cards.notebook > 300 && cards.missed > 300 && cards.guess > 50, "the cards", cards);
  ok(quoted.true > 50 && quoted.false > 200, "the clues one walked past", quoted);
  /* two who say the same can't both be lying, and one who was caught is good for the opposite */
  {
    const a = {
        ...all[0],
        is: { ...all[0].is, greet: "boy", game: "hard" },
        lie: { ...all[0].lie, greet: "king", game: "let" },
        liar: "olga",
      },
      s = { ...far.setOut(3), a };
    ok(could({ ...s, seen: ["0.nursery", "0.lamps"] }, "greet").length === 2, "one against one proves nothing");
    const known = { ...s, a: { ...a, liar: "dot" }, seen: ["0.nursery", "0.lamps"] };
    ok(`${could(known, "greet")}` === "boy", "two who agree are right");
    const caught = { ...s, seen: ["0.nursery", "1.nursery"], log: [{ id: "greet", pick: "king", lost: 2 }] };
    ok(
      proved(caught, "0.nursery") === false && proved(caught, "1.nursery") === null,
      "only what has come out is ticked off",
    );
    ok(`${could(caught, "game")}` === "hard" && worlds(caught, true).length === 1, "a liar is as good as a friend");
  }
  /* ---------- does it pay to think? ---------- */
  const three = (n, p) => { const e = far.many(n, p); return (e.stay ?? 0) + (e.bridge ?? 0); }; // prettier-ignore
  for (const [n, p] of Object.entries({
    blind: far.blind,
    first: far.place(0),
    second: far.place(1),
    third: far.place(2),
    last: far.place(-1),
    careful: far.careful,
  }))
    ok(three(700, p) < 1.5, "without thinking to the bridge:", n, three(700, p));
  river.believer = three(700, far.believer);
  river.thinker = three(500, far.thinker);
  river.planner = three(60, far.planner);
  ok(river.believer < 12, "believing everybody is enough", river);
  ok(river.thinker > 35, "thinking is not enough", river);
  ok(river.planner > 85, "even whoever thinks about where to go doesn't get there", river);
  ok(finishFar({ ...far.setOut(1), q: 9, g: 9, flags: ["fooled"] }) === "frogs", "half a treaty");
}
if (bad) process.exit(1);
console.log(
  `one-week-at-the-court ok: ${choices.length} choices, ${rooms.length} rooms to look into, ${IDS.length} ends. Blind to the throne: ${over(3, null).seat * 2}%, looking around: ${Math.round(sharp.seat + sharp.inn)}%. Across the river: believing everybody ${Math.round(river.believer)}%, thinking ${Math.round(river.thinker)}%, also about where to go ${Math.round(river.planner)}%`,
);
