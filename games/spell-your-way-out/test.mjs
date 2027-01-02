// Plays every word in every state a scene can be in, without a page.
import assert from "node:assert/strict";
import { levels, chapters } from "./src/scenes.ts";
import { begin, carried, goal, leadsOut, now, perform, starsFor } from "./src/play.ts";
import { AGAIN, never, react, REACTIONS } from "./src/reactions.ts";
import "./src/words.ts";
import { fits, makes, THINGS } from "./src/things.ts";
import { LOOKS } from "./src/art.ts";
const DT = 1 / 30;
let longest = [0, ""];
const words = [];
/** Runs one word from a state and gives the state after it. */
const run = (scene, order, word) => {
  const S = begin(scene);
  for (const w of order) for (const _ of steps(scene, S, w));
  let sec = 0;
  const said = [];
  for (const _ of steps(scene, S, word)) {
    sec += DT;
    if (S.text && said.at(-1) !== S.text) said.push(S.text);
    assert(sec < 14, `${scene.id} ${word} takes too long`);
    for (const b of [S.hero, ...Object.values(S.others)])
      assert(Number.isFinite(b.x + b.y + b.rotSafe), `${scene.id} ${word}: nowhere`);
    for (const p of S.props)
      assert(Number.isFinite(p.x + p.y + p.rot + p.s), `${scene.id} ${word}: ${p.what} is nowhere`);
  }
  if (sec > longest[0]) longest = [sec, `${scene.id} ${word}`];
  return { S, sec, said };
};
function* steps(scene, S, word) {
  const at = { x: S.hero.x, y: S.hero.y, face: S.hero.face },
    s = perform(scene, S, word, at);
  for (const b of [S.hero]) Object.defineProperty(b, "rotSafe", { get: () => b.rot ?? 0, configurable: true });
  while (!s.next(DT).done) {
    for (const b of Object.values(S.others))
      if (!("rotSafe" in b)) Object.defineProperty(b, "rotSafe", { get: () => b.rot ?? 0 });
    yield;
  }
  if (!S.out) {
    assert(
      Math.abs(S.hero.x - at.x) < 4 && S.hero.y === at.y && S.hero.face === at.face,
      `${scene.id} ${word}: he doesn't come back to his place`,
    );
    assert(
      !S.hero.hold && !S.hero.wear && !S.hero.hide && !S.others.guest,
      `${scene.id} ${word}: something is left over`,
    );
    assert.equal(S.hero.look, begin(scene).hero.look, `${scene.id} ${word}: he looks different`);
    assert(
      S.props.every((p) => p.keep),
      `${scene.id} ${word}: things are left over`,
    );
  }
}
const flags = (S) =>
  Object.keys(S.did)
    .filter((k) => S.did[k])
    .sort()
    .join("+");
/** All that a reaction must leave as it is: who and what is there, where, and what has been done. */
const photo = (S) => {
  const { cue: _, text: _t, textT: _s, shake: _h, ...all } = S;
  return JSON.stringify(all, (k, v) => (k === "t" ? undefined : v));
};
/** He reacts to a word that is no thing: short, with a line that fits, and then the scene is as it was. */
const reacts = (scene, S, word, times) => {
  const was = photo(S),
    name = `${scene.id} ${word}`;
  let sec = 0,
    moved = false;
  S.text = "";
  for (const s = react(S, word, times); !s.next(DT).done; sec += DT) {
    moved ||= photo(S) !== was;
    assert(sec < 2.4, `${name}: he takes too long over it`);
    assert(Math.abs(S.hero.x) < 400 && Number.isFinite(S.hero.y + (S.hero.rot ?? 0)), `${name}: nowhere`);
  }
  assert(S.text.length > 2 && S.text.length < 62, `${name}: no line, or a long one: ${S.text}`);
  assert(moved && sec > 0.9, `${name}: nothing to see`);
  assert.equal(photo(S), was, `${name}: something is different afterwards`);
  return S.text;
};
let states = 0,
  plays = 0,
  reactions = 0;
for (const scene of levels) {
  const all = makes(scene.letters);
  assert(all.length >= 4, `${scene.id} has only ${all.length} things`);
  for (const w of all) assert(THINGS[w].say.length > 2 && THINGS[w].say.length < 62, `${w}: no line, or a long one`);
  /* everything he carries here at some time */
  const bag = new Set();
  assert(scene.intro.length < 78, `${scene.id}: long beginning`);
  /* every state that words can lead to */
  const seen = new Map([["", []]]),
    after = new Map(),
    todo = [""];
  while (todo.length) {
    const key = todo.shift(),
      order = seen.get(key);
    let letters = "",
      hand = "";
    states++;
    {
      const S = begin(scene);
      for (const w of order) for (const _ of steps(scene, S, w));
      letters = now(scene, S);
      hand = carried(scene, S);
      if (hand) bag.add(hand);
      assert(
        !hand || (THINGS[hand] && !fits(hand, scene.letters) && scene.words[hand]),
        `${scene.id}: ${hand} in his hand`,
      );
      for (const w of Object.keys(REACTIONS).filter((w) => fits(w, letters))) {
        assert.equal(reacts(scene, S, w, 0), REACTIONS[w].say);
        reactions++;
      }
    }
    for (const w of Object.keys(THINGS).filter((w) => fits(w, letters) || w === hand)) {
      const { S, sec, said } = run(scene, order, w);
      plays++;
      assert(said.length || S.out, `${scene.id} ${w}: nobody says anything`);
      for (const t of said) assert(t.length < 72, `${scene.id} ${w}: too long: ${t}`);
      if (key === "") words.push([scene.id, w, sec, S.out]);
      const next = S.out ? "OUT" : flags(S);
      after.set(`${key}>${w}`, next);
      if (!S.out && !seen.has(next)) (seen.set(next, [...order, w]), todo.push(next));
    }
  }
  /* from everywhere the thought helps, and following the thoughts gets him out */
  for (const [key, order] of seen) {
    let at = key;
    const path = [...order];
    for (let i = 0; at !== "OUT"; i++) {
      assert(i < 4, `${scene.id}: the thoughts lead nowhere from ${key || "the beginning"}`);
      const S = path.length ? run(scene, path.slice(0, -1), path.at(-1)).S : begin(scene),
        [line, word] = scene.stuck(S);
      assert(
        line.length < 82 && THINGS[word] && (fits(word, now(scene, S)) || word === carried(scene, S)),
        `${scene.id}: bad thought`,
      );
      path.push(word);
      at = after.get(`${at}>${word}`);
    }
  }
  for (const w in scene.words)
    assert(THINGS[w] && (fits(w, scene.letters) || bag.has(w)), `${scene.id}: ${w} can't be used`);
  /* what he carries is never enough by itself, or a tap would do */
  if (scene.carry) {
    assert(carried(scene, begin(scene)), `${scene.id}: his hands are empty`);
    assert(after.get(`>${carried(scene, begin(scene))}`) !== "OUT", `${scene.id}: out with one tap`);
  }
  /* what he gets in one scene is what he carries in the next */
  if (scene.carry) {
    const next = levels[levels.indexOf(scene) + 1];
    for (const way of scene.ways)
      assert.equal(
        carried(scene, run(scene, way.slice(0, -1), way.at(-1)).S),
        next ? carried(next, begin(next)) : "",
        `${scene.id}: he leaves with something else`,
      );
  }
  for (const way of scene.ways) {
    /* whoever leaves while he walks out has won: that is known with the last letter, and not before */
    assert(leadsOut(scene, way), `${scene.id}: ${way.join(", ")} is not known to lead out`);
    assert(!leadsOut(scene, way.slice(0, -1)), `${scene.id}: out before ${way.at(-1)}`);
    let at = "";
    way.forEach((w, i) => {
      at = after.get(`${at}>${w}`);
      assert(
        at !== undefined && (i === way.length - 1) === (at === "OUT"),
        `${scene.id}: ${way.join(", ")} doesn't work`,
      );
    });
  }
  /* the light bulb: first the way out, then exactly what is still missing, and nothing once all is found */
  {
    const S = begin(scene),
      none = () => false;
    assert.deepEqual(goal(scene, S, false, none), scene.stuck(S), `${scene.id}: no help with the way out`);
    /* a letter is missing: whatever needs it leads to the letter first, and with the letter all is as everywhere */
    if (scene.late) {
      assert(scene.late.length < 72, `${scene.id}: long line about the letter`);
      const first = scene.stuck(S),
        need = all.filter((w) => !fits(w, now(scene, S)));
      assert(need.length && fits(first[1], now(scene, S)), `${scene.id}: the letter is good for nothing`);
      for (const w of need)
        assert.deepEqual(
          goal(scene, S, true, (q) => q !== w),
          first,
          `${scene.id}: ${w} too soon`,
        );
      for (const _ of steps(scene, S, first[1]));
      assert.equal(now(scene, S), scene.letters, `${scene.id}: the letter doesn't come`);
    } else assert.equal(now(scene, S), scene.letters);
    for (const w of all) {
      const [line, to] = goal(scene, S, true, (q) => q !== w);
      assert.equal(to, w, `${scene.id}: only ${w} is missing, and the hint is about ${to}`);
      assert(
        line.length < 82 &&
          !line
            .toUpperCase()
            .split(/[^A-Z]+/)
            .includes(w),
        `${scene.id}: bad clue for ${w}`,
      );
      assert(line.includes(`${w.length} letters`), `${scene.id}: ${w} without its length`);
    }
    const have = new Set();
    for (let to; (to = goal(scene, S, true, (q) => have.has(q))); have.add(to[1]))
      assert(!have.has(to[1]) && all.includes(to[1]), `${scene.id}: the hint is about ${to[1]} again`);
    assert.equal(have.size, all.length, `${scene.id}: the hints don't lead to everything`);
  }
  /* no word gets him out that isn't on the list, so the list is the truth */
  for (const [k, v] of after)
    if (v === "OUT")
      assert(
        scene.ways.some((q) => q.at(-1) === k.split(">")[1] || THINGS[k.split(">")[1]].same === q.at(-1)),
        `${scene.id}: ${k} is a secret way`,
      );
}
for (const [w, t] of Object.entries(THINGS)) {
  if (t.kind === "guest" && t.who) assert(LOOKS[t.who], `${w}: nobody looks like that`);
  assert(levels.some((s) => fits(w, s.letters) || s.words[w]) || t.same, `${w} is never used`);
  assert(!t.same || THINGS[t.same], w);
}
/* words that are no things: they never count, and each has an answer of its own */
/* the only two of 265 everyday words on the wheels that he had never heard of */
for (const w of ["TACO", "CENT"]) assert(REACTIONS[w], w);
for (const [w, { sort, say }] of Object.entries(REACTIONS)) {
  assert(/^[A-Z]+$/.test(w) && !THINGS[w], `${w} is a thing, or no word`);
  assert(!levels.some((s) => makes(s.letters).includes(w) || s.words[w]), `${w} counts`);
  const S = begin(levels[0]),
    lines = [0, 1, 2, 3, 4, 5].map((n) => reacts(levels[0], S, w, n));
  assert.equal(new Set(lines).size, 5, `${w} says the same too soon`);
  assert(
    lines.slice(1).every((t) => t.includes(w)),
    `${w}: the line is about something else`,
  );
  assert(AGAIN[sort].length >= 4 && say, `${w}: no kind`);
}
assert.equal(new Set(Object.values(REACTIONS).map((r) => r.say)).size, Object.keys(REACTIONS).length, "a line twice");
for (const w of "TONE SIGN PILE BEG DIE DAD REAL FAR PAIN PINT PIT RENT TIP TIRE KISS SAD TRIP HEAT".split(" "))
  assert(REACTIONS[w], `he has never heard of ${w}`);
/* words that don't exist: ten in a row, and every one gets an answer */
{
  const odd = ["SEK", "ADL", "SYK", "KES", "EKS", "YEK", "KYS", "UPQ", "QUA", "IQ"],
    lines = odd.map(never);
  for (const [i, w] of odd.entries()) {
    assert(lines[i]?.includes(`“${w}”`), `${w}: no answer`);
    assert(!/^A “[AEIOU]|^An “[^AEIOU]/.test(lines[i]), lines[i]);
    assert(
      !i || lines[i].replace(w, "") !== lines[i - 1].replace(odd[i - 1], ""),
      `${w}: the same answer twice in a row`,
    );
  }
}
/* the stars were collected with these counts */
assert.deepEqual(
  levels.slice(0, 25).map((s) => makes(s.letters).length),
  [4, 5, 7, 10, 8, 18, 9, 6, 4, 7, 11, 10, 10, 8, 22, 18, 13, 30, 7, 7, 9, 7, 6, 21, 4],
  "there are more or fewer things on a card than before",
);
assert.deepEqual(
  levels.slice(25, 40).map((s) => makes(s.letters).length),
  [13, 13, 9, 9, 9, 18, 17, 7, 7, 7, 5, 7, 14, 8, 14],
  "there are more or fewer things on a new card than before",
);
assert(chapters.length === 10 && levels.length === 50 && new Set(levels.map((s) => s.id)).size === 50);
assert.deepEqual(
  levels.filter((s) => s.late).map((s) => s.letters.at(-1)),
  ["W", "B", "H"],
);
assert(starsFor(1, 4) === 1 && starsFor(2, 4) === 2 && starsFor(4, 4) === 3 && starsFor(15, 30) === 2);
if (process.argv[2] === "table")
  for (const [a, b, s, o] of words) console.log(a.padEnd(10), b.padEnd(9), s.toFixed(1), o ? "OUT" : "");
console.log(
  `ok: ${levels.length} scenes, ${states} states, ${plays} words played, ${reactions} reactions, the longest takes ${longest[0].toFixed(1)} s (${longest[1]})`,
);
