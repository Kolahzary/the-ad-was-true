// Plays every word in every state a scene can be in, without a page.
import assert from "node:assert/strict";
import { levels, chapters } from "./src/scenes.ts";
import { begin, goal, perform, starsFor } from "./src/play.ts";
import { fits, makes, OTHER, THINGS } from "./src/things.ts";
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
let states = 0,
  plays = 0;
for (const scene of levels) {
  const all = makes(scene.letters);
  assert(all.length >= 4, `${scene.id} has only ${all.length} things`);
  for (const w of all) assert(THINGS[w].say.length > 2 && THINGS[w].say.length < 62, `${w}: no line, or a long one`);
  for (const w in scene.words) assert(fits(w, scene.letters) && THINGS[w], `${scene.id}: ${w} can't be spelled`);
  assert(scene.intro.length < 78, `${scene.id}: long beginning`);
  /* every state that words can lead to */
  const seen = new Map([["", []]]),
    after = new Map(),
    todo = [""];
  while (todo.length) {
    const key = todo.shift(),
      order = seen.get(key);
    states++;
    for (const w of Object.keys(THINGS).filter((w) => fits(w, scene.letters))) {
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
      assert(line.length < 82 && THINGS[word] && fits(word, scene.letters), `${scene.id}: bad thought`);
      path.push(word);
      at = after.get(`${at}>${word}`);
    }
  }
  for (const way of scene.ways) {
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
  assert(levels.some((s) => fits(w, s.letters)) || t.same, `${w} is never used`);
  assert(!t.same || THINGS[t.same], w);
}
for (const w of OTHER) assert(/^[A-Z]+$/.test(w), w);
assert(chapters.length === 5 && levels.length === 25 && new Set(levels.map((s) => s.id)).size === 25);
assert(starsFor(1, 4) === 1 && starsFor(2, 4) === 2 && starsFor(4, 4) === 3 && starsFor(15, 30) === 2);
if (process.argv[2] === "table")
  for (const [a, b, s, o] of words) console.log(a.padEnd(10), b.padEnd(9), s.toFixed(1), o ? "OUT" : "");
console.log(
  `ok: 25 scenes, ${states} states, ${plays} words played, the longest takes ${longest[0].toFixed(1)} s (${longest[1]})`,
);
