// The Persian scenes: every word in every state, without a page. Strict about what is easy to overlook in Persian.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOOKS } from "../spell-your-way-out/src/art.ts";
import { begin, leadsOut, now, perform } from "../spell-your-way-out/src/play.ts";
import { AGAIN, never, react, REACTIONS } from "../spell-your-way-out/src/reactions.ts";
import { film, fits, isThing, makes, THINGS as ALL } from "../spell-your-way-out/src/things.ts";
import { V } from "../spell-your-way-out/src/version.ts";
import "./src/persian.ts";
import { chapters, levels } from "./src/scenes.ts";
import { THINGS } from "./src/things.ts";
const DT = 1 / 30,
  LETTERS = new Set("آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی");
/** Words of the dictionary that these letters make too, and why he doesn't know them. Nobody has to wonder whether one was overlooked. */
const LEFT = {
  "a form of a verb":
    "نگر کن کنم کنن کنند نکن نکنم نکند مکن مکند بکن بکند بدان دانم ندان ندانم ماند نماند رسد رهد مکد نمکد نمکند نامند نامد ننامد ننام کندم نکندم نمان ننما کنان دمان مندان بکاه بهل گزن سپرد پرد پرسد رسه بگه منه کمه سمه رسمه مکس امنه نشم نلم لت غرد",
  "a word with an ending":
    "آبه کسا اسی ساکی سکی کتی ساکتی تکی تاکی تاسی کیاست نری شری نیری نیشی رینی ندم منان مدان سرده فره کمندان ناک بان پسره ام ال اش مان سرهم مانه",
  "a name, of somebody or of something":
    "رزن سیا سیتا کیا رکس کرس نرس کدکن کانن هوپر هابل اله بکا کنگ مک ماک روته ایکس یس کای آلا آله فهد نمدان ابن خامنه مهنا همر هرمس مکه منال زال",
  "nobody says it today, or only few know it":
    "رن گزر زنگر افک شف کشاف هد فس فسرده کلاب کلب بک لابه آکله بکل کهل بل له پت پرو تپ تروپ توره توپر پتر ای ست اکس اسک تیس ستا ستاک سیکات یکا سک نک رنک سکر نسر رش بدا دک بنک نبا ادک بندک نکا دن مد اد مند دمن ان نا لف لنف لن نل مخا مهن نخا نخم سمر مسکر سکر سکره مره مسک مرس مکسر کسره لان لش مل منش لاش امل اشل شلم شمن مانش مشل نال نالش نالم نشل نمال نمل شنل الن الم املش تد دخت غلا لاغ زا مسر رهم کمره سپه نشلم هام گلن پن غدر غور ورغ اخه",
  "a faith, so no joke about it": "سیک گبر ملا",
  "a rude one": "گه",
};
for (const w of Object.values(LEFT).join(" ").split(" "))
  assert(
    levels.some((s) => fits(w, s.letters)),
    `${w} is left out, but nobody can spell it`,
  );
const left = new Map(Object.entries(LEFT).flatMap(([why, all]) => all.split(" ").map((w) => [w, why])));
let longest = [0, ""],
  states = 0,
  plays = 0;
const check = (t, max, where) => {
  assert(t.length > 2 && t.length < max, `${where}: no line, or a long one (${t.length}): ${t}`);
  assert(!/[يكةىa-zA-Z0-9?,;]/.test(t), `${where}: not Persian: ${t}`);
  assert((t.match(/«/g) ?? []).length === (t.match(/»/g) ?? []).length, `${where}: a quote stays open: ${t}`);
};
/** Whether a sentence gives a word away: the word itself, also with an ending or behind a half-space, or nearly all of it. */
const tells = (t, word) =>
  t
    .split(/[^آ-ی]+/)
    .some((p) => p === word || (word.length > 2 && p.startsWith(word)) || (p.length > 3 && word.startsWith(p)));
/** Nor does what he says about a word give away one of the way out that he hasn't had. The word itself, and what is in it, is no secret. */
const secret = (scene, order, word, t) => {
  const rest = t
    .split(/[^آ-ی]+/)
    .filter((p) => p !== word)
    .join(" ");
  for (const w of scene.ways.flat())
    if (!order.includes(w) && !word.includes(w)) assert(!tells(rest, w), `${scene.id} ${word} gives ${w} away: ${t}`);
};
function* steps(scene, S, word) {
  const at = { x: S.hero.x, y: S.hero.y, face: S.hero.face },
    film = perform(scene, S, word, at);
  while (!film.next(DT).done) yield;
  if (S.out) return;
  const name = `${scene.id} ${word}`,
    fresh = begin(scene);
  assert(
    Math.abs(S.hero.x - at.x) < 4 && S.hero.y === at.y && S.hero.face === at.face,
    `${name}: not back in his place`,
  );
  assert(!S.hero.hold && !S.hero.wear && !S.hero.hide && !S.hero.tint, `${name}: something is left on him`);
  assert(!S.others.guest && !S.props.length && S.hero.look === "hero", `${name}: something is left over`);
  for (const [k, b] of Object.entries(S.others)) {
    const was = fresh.others[k];
    assert(was && Math.abs(b.x - was.x) < 4 && b.y === was.y && b.face === was.face, `${name}: ${k} is somewhere else`);
    assert(!b.hold && b.look === was.look, `${name}: ${k} still holds something, or looks different`);
  }
}
const run = (scene, order, word) => {
  const S = begin(scene),
    said = [];
  for (const w of order) for (const _ of steps(scene, S, w));
  let sec = 0;
  S.text = "";
  for (const _ of steps(scene, S, word)) {
    sec += DT;
    if (S.text && said.at(-1) !== S.text) said.push(S.text);
    assert(sec < 14, `${scene.id} ${word} takes too long`);
    for (const b of [S.hero, ...Object.values(S.others)])
      assert(Number.isFinite(b.x + b.y + (b.rot ?? 0)), `${scene.id} ${word}: nowhere`);
    for (const p of S.props) {
      assert(Number.isFinite(p.x + p.y + p.rot + p.s), `${scene.id} ${word}: ${p.what} is nowhere`);
      assert(ALL[p.what], `${scene.id} ${word}: nobody can draw ${p.what}`);
    }
  }
  if (sec > longest[0]) longest = [sec, `${scene.id} ${word}`];
  return { S, sec, said };
};
const flags = (S) =>
  Object.keys(S.did)
    .filter((k) => S.did[k])
    .sort()
    .join("+");
const lines = new Map();
for (const scene of levels) {
  const all = makes(scene.letters),
    spelled = [...scene.letters];
  assert(scene.id.startsWith("fa-"), scene.id);
  assert(all.length >= 5 && all.length <= 12, `${scene.id} has ${all.length} things`);
  assert(
    spelled.every((c) => LETTERS.has(c)),
    `${scene.id}: a letter that is written in another way`,
  );
  check(scene.intro, 78, `${scene.id} intro`);
  for (const w of scene.ways.flat())
    for (const t of [scene.intro, scene.late ?? ""]) assert(!tells(t, w), `${scene.id} says ${w} before he can: ${t}`);
  for (const t of [scene.won, scene.done, scene.late]) if (t) check(t, 72, scene.id);
  assert(scene.name.length <= 14, `${scene.id}: long name`);
  for (const w in scene.words) assert(THINGS[w] && fits(w, scene.letters), `${scene.id}: ${w} can't be spelled`);
  /* every word has a film made for this scene, none falls back to the usual one */
  for (const w of all) assert(scene.words[w], `${scene.id}: nothing of its own for ${w}`);
  const seen = new Map([["", []]]),
    after = new Map(),
    todo = [""];
  while (todo.length) {
    const key = todo.shift(),
      order = seen.get(key);
    states++;
    const S0 = begin(scene);
    for (const w of order) for (const _ of steps(scene, S0, w));
    const letters = now(scene, S0);
    for (const w of Object.keys(REACTIONS).filter((w) => fits(w, letters))) {
      const pic = (S) => JSON.stringify({ ...S, text: 0, textT: 0, shake: 0 }, (k, v) => (k === "t" ? undefined : v)),
        was = pic(S0);
      let sec = 0;
      secret(scene, order, w, REACTIONS[w].say);
      for (const s = react(S0, w, 0); !s.next(DT).done;) assert((sec += DT) < 2.6, `${scene.id} ${w}: too long`);
      assert.equal(pic(S0), was, `${scene.id} ${w}: something is different afterwards`);
    }
    for (const w of makes(letters)) {
      const { S, said } = run(scene, order, w);
      plays++;
      assert(said.length, `${scene.id} ${w}: nobody says anything`);
      for (const t of said) {
        check(t, 72, `${scene.id} ${w}`);
        secret(scene, order, w, t);
        const where = `${scene.id} ${w}`;
        assert((lines.get(t) ?? where) === where, `the same line twice: ${t}`);
        lines.set(t, where);
      }
      const next = S.out ? "OUT" : flags(S);
      after.set(`${key}>${w}`, next);
      if (!S.out && !seen.has(next)) (seen.set(next, [...order, w]), todo.push(next));
    }
  }
  /* from everywhere the thoughts lead out */
  for (const [key, order] of seen) {
    let at = key;
    const path = [...order];
    for (let i = 0; at !== "OUT"; i++) {
      assert(i < 4, `${scene.id}: the thoughts lead nowhere from ${key || "the beginning"}`);
      const S = path.length ? run(scene, path.slice(0, -1), path.at(-1)).S : begin(scene),
        [line, word] = scene.stuck(S);
      check(line, 82, `${scene.id} thought`);
      assert(!tells(line, word), `${scene.id}: the thought says the word: ${line}`);
      assert(THINGS[word] && fits(word, now(scene, S)), `${scene.id}: bad thought`);
      path.push(word);
      at = after.get(`${at}>${word}`);
    }
  }
  for (const way of scene.ways) {
    assert(leadsOut(scene, way), `${scene.id}: ${way.join(" ")} is not known to lead out`);
    assert(!leadsOut(scene, way.slice(0, -1)), `${scene.id}: out before the end of ${way.join(" ")}`);
  }
  /* no other word gets him out */
  for (const [k, v] of after)
    if (v === "OUT")
      assert(
        scene.ways.some((q) => q.at(-1) === k.split(">")[1]),
        `${scene.id}: ${k} is a secret way`,
      );
  /* spelling everything once, in the order of the list and backwards, needs the ways too: at least half of the things do not help */
  const useful = new Set(scene.ways.flat());
  assert(all.filter((w) => !useful.has(w)).length * 2 >= all.length, `${scene.id}: nearly every word helps`);
  if (scene.late) {
    const S = begin(scene);
    assert(
      all.some((w) => !fits(w, now(scene, S))),
      `${scene.id}: the letter is good for nothing`,
    );
  }
}
/* "something for his head" is said of everything he wears */
for (const [w, t] of Object.entries(THINGS))
  if (t.kind === "wear") assert(["فر", "کلاه", "ریش", "باند"].includes(w), `${w} is not for his head`);
/* things, reactions and words left out: each word is in one of them only */
for (const [w, t] of Object.entries(THINGS)) {
  check(t.say, 62, w);
  assert(
    [...w].every((c) => LETTERS.has(c)),
    `${w}: a letter that is written in another way`,
  );
  assert(!REACTIONS[w] && !left.has(w), `${w} is a thing and something else`);
  assert(
    levels.some((s) => fits(w, s.letters)),
    `${w} is never used`,
  );
  assert(t.kind !== "guest" || LOOKS[t.who], `${w}: nobody looks like that`);
  assert(!t.like || ALL[film(w)], `${w}: like what?`);
}
for (const [w, { say, sort }] of Object.entries(REACTIONS)) {
  check(say, 62, w);
  assert(
    [...w].every((c) => LETTERS.has(c)),
    `${w}: a letter that is written in another way`,
  );
  assert(!left.has(w), `${w} has a reaction and is left out`);
  assert(
    levels.some((s) => fits(w, s.letters)),
    `nobody can spell ${w}`,
  );
  assert(AGAIN[sort].length >= 4, w);
}
assert.equal(new Set(Object.values(REACTIONS).map((r) => r.say)).size, Object.keys(REACTIONS).length, "a line twice");
for (const t of Object.values(AGAIN).flat()) assert(t.includes("Q") && t.length < 62, t);
/* an alef without its hat is no mistake to be ashamed of */
assert(never("اب").includes("«آب»") && never("اه").includes("«آه»"));
{
  const odd = ["سکن", "گزن", "نمک‌", "کفا", "رسف", "شک‌", "لبک"].map((w) => w.replace("\u200c", "ا")),
    all = odd.map(never);
  for (const [i, w] of odd.entries()) {
    assert(all[i].includes(w), all[i]);
    assert(!i || all[i].replace(w, "") !== all[i - 1].replace(odd[i - 1], ""), "the same answer twice in a row");
  }
}
/* the page: its own sentences, the ad, and the keyboard of somebody who writes Arabic */
for (const [en, fa] of Object.entries(JSON.parse(readFileSync(new URL("texts/fa.json", import.meta.url))))) {
  assert(fa, `nothing for: ${en}`);
  if (en.startsWith("There is more")) check(fa.replace("{n}", "۴"), 82, en);
}
{
  const { ad, key, save, joined } = V,
    scene = levels.find((s) => s.id === ad.scene),
    S = begin(scene);
  assert(save === "spellfa" && joined);
  assert.deepEqual(
    [...ad.order].sort(),
    [...scene.letters].map((_, i) => i),
    "the wheel of the ad",
  );
  for (const [w, t] of ad.words) {
    check(t, 40, "ad");
    assert(isThing(w) && fits(w, scene.letters), `the ad can't spell ${w}`);
    for (const _ of perform(scene, S, w, { x: S.hero.x, y: S.hero.y, face: S.hero.face }));
    assert(!S.out, "the ad must not win");
  }
  assert.equal([..."كيکیآ"].map(key).join(""), "کیکیآ");
}
assert(chapters.length === 5 && levels.length === 20 && new Set(levels.map((s) => s.id)).size === 20);
if (process.argv[2] === "table")
  for (const s of levels)
    console.log(s.id, [...s.letters].join(" "), "|", makes(s.letters).join(" "), "|", s.ways.join(" / "));
console.log(
  `ok: Persian, ${levels.length} scenes, ${Object.keys(THINGS).length} things, ${Object.keys(REACTIONS).length} reactions, ${states} states, ${plays} words played, the longest takes ${longest[0].toFixed(1)} s (${longest[1]})`,
);
