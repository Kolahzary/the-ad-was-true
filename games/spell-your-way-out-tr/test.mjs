// Plays every word in every state a scene can be in, without a page, and looks at the Turkish: İ and ı, the word rule, the hints.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
/* the sentences of the page come in Turkish, as they do there */
const texts = JSON.parse(readFileSync(new URL("texts/tr.json", import.meta.url)));
globalThis.between = {
  text: (s, v = {}) => {
    assert(texts[s], `not in Turkish: ${s}`);
    return texts[s].replace(/{(\w+)}/g, (_, k) => v[k]);
  },
};
await import("./src/turkish.ts");
const { V } = await import("../spell-your-way-out/src/version.ts"),
  { levels, chapters } = await import("./src/scenes.ts"),
  { begin, goal, leadsOut, now, perform } = await import("../spell-your-way-out/src/play.ts"),
  { AGAIN, never, react, REACTIONS } = await import("../spell-your-way-out/src/reactions.ts"),
  { fits, isThing, makes, THINGS } = await import("../spell-your-way-out/src/things.ts"),
  { LOOKS } = await import("../spell-your-way-out/src/art.ts"),
  { mean, press } = await import("../spell-your-way-out/src/keys.ts"),
  { NEVER } = await import("./src/words.ts");
/* THE WORD RULE. A word counts when it stands like this in a Turkish dictionary: a noun or an adjective without an ending, a verb as a
   command (KAÇ, AL). Two letters are enough. No names, no abbreviations, no endings (KAŞI, ATLAR). What somebody can have, be or do on
   the stage is a thing. Every other word that people know gets a reaction. These stand in big dictionaries too, but hardly anybody
   knows them or they are only half a word. For them he says that he has never heard of it: */
const UNKNOWN = {
  "old, most people would have to look it up":
    "ATİ AZA BEKA İTA MAİ NEBAT AYAL TAYA LAK SÜ ATE EKE LİVA ZAİL ÖKE AKA DENİ",
  "regional, or only in one trade":
    "KAKI KEME TAB LATA YAL BALKI ALA AYLA MAS TİMÜS BET MET SAM KEKE AKI KAK ARAZ BAKI TEMEK İM AMİT ÜT İV KAM KOM OMA LOK YUN YON",
  "a sound, a letter, a note or a call, no word by itself": "ÇO TEM TE İTİ AB TAL RA LAB Tİ MÜ ŞA OCU",
  "only the beginning of an expression (aklı başında)": "AKLI EDİ",
  "a name, or a word with an ending (din, dine)": "ALİ DİNE",
  "a command that nobody gives": "KAKIŞ BAKIL IKLA AHLA YALAT HAYLA TAYLA KUY KIP OKUN",
};
const RARE = Object.values(UNKNOWN).flatMap((w) => w.split(" "));
/* every letter of the alphabet, and no other: Q, W and X don't exist, and a small i that got big in the wrong way doesn't get through */
const WORD = /^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]{2,}$/;
const DT = 1 / 30;
let longest = [0, ""];
const words = [];
/** One word on a stage, and what must hold at every moment of it. */
const play = (scene, S, word) => {
  const name = `${scene.id} ${word}`,
    at = { x: S.hero.x, y: S.hero.y, face: S.hero.face },
    look = S.hero.look,
    film = perform(scene, S, word, at),
    said = [];
  let sec = 0;
  S.text = "";
  while (!film.next(DT).done) {
    sec += DT;
    if (S.text && said.at(-1) !== S.text) said.push(S.text);
    assert(sec < 14, `${name} takes too long`);
    for (const b of [S.hero, ...Object.values(S.others)])
      assert(Number.isFinite(b.x + b.y + (b.rot ?? 0)), `${name}: nowhere`);
    for (const b of Object.values(S.others)) assert(LOOKS[b.look], `${name}: nobody looks like ${b.look}`);
    for (const b of [S.hero, ...Object.values(S.others)])
      for (const w of [b.hold, b.wear]) assert(!w || THINGS[w], `${name}: there is no ${w}`);
    for (const p of S.props) assert(Number.isFinite(p.x + p.y + p.rot + p.s), `${name}: ${p.what} is nowhere`);
  }
  if (!S.out) {
    const h = S.hero;
    assert(
      Math.abs(h.x - at.x) < 4 && h.y === at.y && h.face === at.face,
      `${name}: he doesn't come back to his place`,
    );
    assert(!h.hold && !h.wear && !h.hide && !S.others.guest, `${name}: something is left over`);
    assert.equal(h.look, look, `${name}: he looks different`);
    assert(
      S.props.every((p) => p.keep),
      `${name}: things are left over`,
    );
  }
  if (sec > longest[0]) longest = [sec, name];
  return { S, sec, said };
};
const after = (scene, order) => {
  const S = begin(scene);
  for (const w of order) play(scene, S, w);
  return S;
};
const flags = (S) =>
  Object.keys(S.did)
    .filter((k) => S.did[k])
    .sort()
    .join("+");
/** Everything on the stage except what was said last. */
const photo = (S) => {
  const { cue: _, text: _t, textT: _s, shake: _h, ...all } = S;
  return JSON.stringify(all, (k, v) => (k === "t" ? undefined : v));
};
const reacts = (scene, S, word, times) => {
  const was = photo(S),
    name = `${scene.id} ${word}`;
  let sec = 0,
    moved = false;
  S.text = "";
  for (const s = react(S, word, times); !s.next(DT).done; sec += DT) {
    moved ||= photo(S) !== was;
    assert(sec < 2.4, `${name}: he takes too long over it`);
  }
  assert(S.text.length > 2 && S.text.length < 62, `${name}: no line, or a long one: ${S.text}`);
  assert(moved && sec > 0.9, `${name}: nothing to see`);
  assert.equal(photo(S), was, `${name}: something is different afterwards`);
  return S.text;
};
/** The words of a sentence as they would be on the wheel. */
const inside = (line) => line.toLocaleUpperCase("tr").split(/[^A-ZÇĞİÖŞÜ]+/);
/** Whether a sentence has the word in it, also with an ending, where the last letter may get soft: zarı, katta, ekmeği, simidi. */
const SOFT = { K: "Ğ", Ç: "C", T: "D", P: "B" };
const has = (w, word) =>
  w.startsWith(word) || (word.length > 3 && SOFT[word.at(-1)] && w.startsWith(word.slice(0, -1) + SOFT[word.at(-1)]));
/** `but` is the word that was just spelled: ÇAYCI may say “Çaycı”, although ÇAY is in it. */
const names = (line, word, but) => inside(line).some((w) => has(w, word) && !(but && has(w, but)));
for (const [line, word, yes] of [
  ["Zarı masanın altına kaçtı.", "ZAR", true],
  ["Buzdolabı üçüncü katta.", "KAT", true],
  ["Ekmeğini bandı.", "EKMEK", true],
  ["Simidi attı.", "SİMİT", true],
  ["Nazar değdi!", "ZAR", false],
  ["Bu kadar kadın!", "KAT", false],
  ["Hala yanağını sıktı.", "HALAY", false],
])
  assert.equal(names(line, word), yes, `${line} ${word}`);
assert(
  names("Çaycı geldi.", "ÇAY") && !names("Çaycı geldi.", "ÇAY", "ÇAYCI") && names("Çaycı: “Çay!”", "ÇAY", "ÇAYCI"),
);
/** No line gives away a word that leads out and is still to be found. The last word in `known` was just spelled. */
const secret = (scene, line, known, where) => {
  for (const w of scene.ways.flat())
    assert(
      known.includes(w) || !names(line, w, known.at(-1)),
      `${where}: names ${w}, which is still to be found: ${line}`,
    );
};
/** What somebody reads is Turkish typography: no straight quotes around words, no i with two dots, no letters from elsewhere. */
const reads = (line, where) => {
  assert(
    !/\u0307|[qwxQWX]/.test(line) && line === line.normalize("NFC"),
    `${where}: a letter that Turkish doesn't have: ${line}`,
  );
  assert(!/"|\.\.\.|  |^ | $| [,.!?]/.test(line), `${where}: quotes, dots or blanks: ${line}`);
};
let states = 0,
  plays = 0,
  reactions = 0;
const spoken = new Map();
for (const scene of levels) {
  const all = makes(scene.letters),
    id = scene.id;
  assert(/^tr-[a-z]+$/.test(id) && !scene.late, id);
  assert(all.length >= 5 && all.length <= 12, `${id} has ${all.length} things`);
  assert(WORD.test(scene.letters) && scene.letters.length <= 6, `${id}: letters`);
  for (const w in scene.words) assert(isThing(w) && fits(w, scene.letters), `${id}: ${w} can't be spelled`);
  assert(scene.intro.length < 78, `${id}: long beginning`);
  for (const line of [scene.name, scene.intro, scene.won, scene.done ?? "-"]) reads(line, id);
  for (const line of [scene.name, scene.intro]) secret(scene, line, [], id);
  /* what is said about a word anywhere, on its card too, and what he says to words that are no things, the first time and later */
  for (const w of all) secret(scene, THINGS[w].say, [w], `${id} ${w}`);
  for (const w of Object.keys(REACTIONS).filter((w) => fits(w, scene.letters)))
    for (const line of [REACTIONS[w].say, ...AGAIN[REACTIONS[w].sort]]) secret(scene, line, [w], `${id} ${w}`);
  for (const say of NEVER) secret(scene, say("Q"), [], id);
  /* every state that words can lead to */
  const seen = new Map([["", []]]),
    leads = new Map(),
    todo = [""];
  while (todo.length) {
    const key = todo.shift(),
      order = seen.get(key);
    states++;
    const S = after(scene, order);
    assert.equal(now(scene, S), scene.letters);
    for (const w of Object.keys(REACTIONS).filter((w) => fits(w, scene.letters))) {
      assert.equal(reacts(scene, S, w, 0), REACTIONS[w].say);
      reactions++;
    }
    /* the thing itself, twice: the second time may be another joke, but it has to work as well */
    for (const w of all) {
      const { S, sec, said } = play(scene, after(scene, order), w);
      plays++;
      assert(said.length, `${id} ${w}: nobody says anything`);
      for (const t of said) {
        assert(t.length < 72, `${id} ${w}: too long, ${t.length}: ${t}`);
        reads(t, `${id} ${w}`);
        if (!S.out) secret(scene, t, [...order, w], `${id} ${w} after ${key || "nothing"}`);
        /* two ways out may end alike */
        if (S.out) continue;
        if (!spoken.has(t)) spoken.set(t, w);
        assert.equal(spoken.get(t), w, `${w} and ${spoken.get(t)} say the same: ${t}`);
      }
      words.push([id, key, w, sec, S.out, said]);
      const next = S.out ? "OUT" : flags(S);
      leads.set(`${key}>${w}`, next);
      if (!S.out && !seen.has(next)) (seen.set(next, [...order, w]), todo.push(next));
      if (!S.out) assert.equal(photo(S).includes("guest"), false);
    }
  }
  /* from everywhere the thought helps, without saying the word, and following the thoughts gets him out */
  for (const [key, order] of seen) {
    let at = key;
    const path = [...order];
    for (let i = 0; at !== "OUT"; i++) {
      assert(i < 3, `${id}: the thoughts lead nowhere from ${key || "the beginning"}`);
      const [line, word] = scene.stuck(after(scene, path));
      assert(line.length < 82 && all.includes(word), `${id}: bad thought, ${line.length}`);
      assert(!inside(line).includes(word), `${id}: the thought says it: ${line}`);
      secret(scene, line, path, `${id}: the thought after ${path.join(", ") || "nothing"}`);
      reads(line, id);
      path.push(word);
      at = leads.get(`${at}>${word}`);
    }
  }
  for (const way of scene.ways) {
    assert(leadsOut(scene, way), `${id}: ${way.join(", ")} is not known to lead out`);
    assert(!leadsOut(scene, way.slice(0, -1)), `${id}: out before ${way.at(-1)}`);
    let at = "";
    way.forEach((w, i) => {
      at = leads.get(`${at}>${w}`);
      assert(at !== undefined && (i === way.length - 1) === (at === "OUT"), `${id}: ${way.join(", ")} doesn't work`);
    });
  }
  /* no secret way: what gets him out is the last word of a way, and never before the words that come first in it */
  for (const [k, v] of leads) {
    const [key, w] = k.split(">");
    if (v === "OUT")
      assert(
        scene.ways.some((way) => way.at(-1) === w && (way.length === 1 || key !== "")),
        `${id}: ${k} is a secret way`,
      );
  }
  /* spelling everything once, longest words first or shortest first, doesn't break anything on the way */
  for (const order of [all, [...all].reverse()]) {
    const S = begin(scene);
    for (const w of order) if (!S.out) play(scene, S, w);
  }
  /* the light bulb: first the way out, then exactly what is still missing, and nothing once all is found */
  {
    const S = begin(scene),
      none = () => false;
    assert.deepEqual(goal(scene, S, false, none), scene.stuck(S), `${id}: no help with the way out`);
    for (const w of all) {
      const [line, to] = goal(scene, S, true, (q) => q !== w);
      assert.equal(to, w, `${id}: only ${w} is missing, and the hint is about ${to}`);
      assert(line.length < 82 && !inside(line).includes(w), `${id}: bad clue for ${w}: ${line}`);
      assert(line.includes(`${w.length} harf`), `${id}: ${w} without its length`);
    }
    const have = new Set();
    for (let to; (to = goal(scene, S, true, (q) => have.has(q))); have.add(to[1])) assert(!have.has(to[1]));
    assert.equal(have.size, all.length, `${id}: the hints don't lead to everything`);
  }
}
/* ---------- the words ---------- */
const mine = [...new Set(levels.flatMap((s) => makes(s.letters)))],
  used = (w) => levels.some((s) => fits(w, s.letters));
for (const w of [...mine, ...Object.keys(REACTIONS), ...RARE]) {
  assert(WORD.test(w), `${w}: not in Turkish letters`);
  /* small and big again is the same word: İ and ı are kept apart everywhere */
  assert.equal(w.toLocaleLowerCase("tr").toLocaleUpperCase("tr"), w);
  assert(used(w), `${w} is never used`);
}
for (const w of mine) {
  const t = THINGS[w];
  assert(t.say.length > 2 && t.say.length < 62, `${w}: no line, or a long one`);
  assert(!REACTIONS[w] && !RARE.includes(w), `${w} is there twice`);
  assert(t.kind !== "guest" || LOOKS[t.who], `${w}: nobody looks like that`);
}
for (const w of RARE) assert(!REACTIONS[w] && RARE.filter((q) => q === w).length === 1, `${w} is there twice`);
/* an English word only gets in when it is a Turkish one as well */
for (const w of ["SAIL", "TAIL", "KISS", "MAST", "BANK"]) assert.equal(isThing(w), w === "BANK", w);
for (const [w, { sort, say }] of Object.entries(REACTIONS)) {
  const S = begin(levels[0]),
    lines = [0, 1, 2, 3, 4, 5].map((n) => reacts(levels[0], S, w, n));
  for (const t of lines) reads(t, w);
  assert.equal(new Set(lines).size, 5, `${w} says the same too soon`);
  assert(
    lines.slice(1).every((t) => t.includes(w)),
    `${w}: the line is about something else`,
  );
  assert(AGAIN[sort].length >= 4 && say, `${w}: no kind`);
}
assert.equal(new Set(Object.values(REACTIONS).map((r) => r.say)).size, Object.keys(REACTIONS).length, "a line twice");
/* words he doesn't know: an answer with the word in it, and another one each time */
{
  const odd = ["ŞIKA", "IKŞ", "KIŞKA", "TİMS", "KAB", "BIL", "NARZ"],
    lines = odd.map(never);
  for (const [i, w] of odd.entries()) {
    assert(lines[i].includes(`“${w}”`) && lines[i].length < 62, `${w}: no answer`);
    assert(
      !i || lines[i].replace(w, "") !== lines[i - 1].replace(odd[i - 1], ""),
      `${w}: the same answer twice in a row`,
    );
    reads(lines[i], w);
  }
  assert(NEVER.length >= 4);
  /* more than one of a thing, and rude words, which he doesn't repeat */
  assert(!/AM|EM/.test(never("AM")) && !/AM|EM/.test(never("EM")));
}
/* İ and ı on the keyboard, and the letters that only Turkish has */
for (const [typed, letter] of ["iİ", "ıI", "II", "İİ", "şŞ", "ğĞ", "çÇ", "öÖ", "üÜ", "aA"].map((q) => [...q]))
  assert.equal(V.key(typed, letter), letter, `${typed} gives ${V.key(typed, letter)}`);
/* an English keyboard has no ı, ş, ğ, ö, ü and ç: the near letter is taken, but only where just one of the two lies on the wheel */
for (const { id, letters } of levels)
  for (const pair of ["Iİ", "SŞ", "GĞ", "OÖ", "UÜ", "CÇ"]) {
    const there = [...pair].filter((c) => letters.includes(c));
    for (const c of pair) {
      const want = there.length === 1 ? there[0] : c;
      for (const typed of [c, c.toLocaleLowerCase("tr")])
        assert.equal(V.key(typed, letters), want, `${id}: ${typed} gives ${V.key(typed, letters)}`);
    }
  }
assert.deepEqual(
  levels.filter((s) => /C/.test(s.letters) && /Ç/.test(s.letters)).map((s) => s.id),
  ["tr-kapi", "tr-ev", "tr-otobus"],
  "the scenes with C and Ç",
);
/* so every scene can be finished with English letters alone. Where both lie on the wheel, the same key again right away gives the other one,
   and a word that nobody knows is tried with the near letters. A word that is known stays what it is */
{
  const real = (w) => isThing(w) || !!REACTIONS[w],
    spell = (keys, wheel, enter = true) => {
      let path = [];
      for (const key of keys) path = press(key, path, wheel) ?? path;
      return (enter ? mean(path, wheel, real) : path).map((i) => wheel[i]).join("");
    },
    /* what is printed on an English keyboard */
    english = (w) => [...w].map((c) => "iissggoouucc"["IİSŞGĞOÖUÜCÇ".indexOf(c)] ?? c.toLowerCase()).join("");
  for (const scene of levels) {
    const { id, letters } = scene,
      both = /C/.test(letters) && /Ç/.test(letters),
      /* one way out needs no second press at all */
      plain = scene.ways.filter((way) => way.every((w) => spell(english(w), letters) === w));
    assert(plain.length, `${id} can't be finished with English letters`);
    for (const way of plain) {
      const S = begin(scene);
      for (const w of way) play(scene, S, spell(english(w), letters));
      assert(S.out, `${id}: ${way.join(", ")} in English letters doesn't lead out`);
    }
    /* and every word that has an answer can be typed, on both kinds of keyboard */
    for (const w of [...makes(letters), ...Object.keys(REACTIONS).filter((w) => fits(w, letters))]) {
      const keys = both ? [...w].map((c) => (c === "Ç" ? "cc" : english(c))).join("") : english(w);
      assert(/^[a-z]+$/.test(keys), keys);
      assert.equal(spell(keys, letters), w, `${id}: ${keys}`);
      assert.equal(spell(w.toLocaleLowerCase("tr"), letters, false), w, `${id}: ${w} on a Turkish keyboard`);
      assert(!/CÇ|ÇC/.test(w), `${w}: the second press would take a letter away`);
    }
  }
  const kapi = levels.find((s) => s.id === "tr-kapi").letters,
    ev = levels.find((s) => s.id === "tr-ev").letters;
  for (const [keys, wheel, word] of [
    ["kac", kapi, "KAÇ"],
    ["kacc", kapi, "KAÇ"],
    ["oçak", kapi, "OCAK"],
    ["cayci", ev, "ÇAYCI"],
    ["ccay", ev, "ÇAY"],
    ["aci", ev, "ACI"],
    ["acci", ev, "AÇI"],
    ["cay", ev, "CAY"],
  ])
    assert.equal(spell(keys, wheel), word, keys);
  /* before Enter one sees what the keys gave. A third press goes back, and a letter that the wheel doesn't have changes nothing */
  for (const [keys, word] of [
    ["kac", "KAC"],
    ["kacc", "KAÇ"],
    ["kaccc", "KAC"],
    ["kaaz", "KA"],
  ])
    assert.equal(spell(keys, kapi, false), word, keys);
  /* no word at all stays as it was typed */
  assert.equal(spell("cako", kapi), "CAKO");
  /* where a letter lies there twice, the second press is that letter, and not the near one */
  assert.equal(spell("ii", "SİMİT", false), "İİ");
}
assert(fits("KIL", "BALIK") && !fits("KİL", "BALIK") && fits("SİM", "SİMİT") && !fits("SIM", "SİMİT"));
/* ---------- the story ---------- */
assert(levels.length === 20 && new Set(levels.map((s) => s.id)).size === 20 && chapters.length === 4);
/* the way out isn't always the word with all letters, and half of the scenes need two words */
assert(levels.filter((s) => s.ways.some((w) => w.length > 1)).length >= 10);
assert(levels.filter((s) => !s.ways.some((w) => w.some((q) => q.length === s.letters.length))).length >= 8);
/* the fake ad: its words can be spelled, and the hand never finds the way out */
{
  const scene = levels.find((s) => s.id === V.ad.scene);
  assert.deepEqual(
    [...V.ad.order].sort(),
    [...scene.letters].map((_, i) => i),
  );
  for (const [w] of V.ad.words) assert(makes(scene.letters).includes(w) && !scene.ways.flat().includes(w), w);
  assert(V.save === "spelltr" && !V.old);
  for (const line of [V.ad.title, V.ad.end, ...V.ad.words.flat()]) assert(!/\u0307/.test(line) && line.length < 30);
}
/* every sentence of the page is for all scenes, so none of them may have a way out in it */
for (const [english, line] of Object.entries(texts)) {
  reads(line, "tr.json");
  /* this one stands on the card when he is out already */
  if (english !== "And you found every single thing.") for (const scene of levels) secret(scene, line, [], "tr.json");
}
/* stars are collected with these counts: they never change for a scene that is out */
assert.deepEqual(
  levels.map((s) => makes(s.letters).length),
  [8, 7, 7, 8, 12, 7, 9, 11, 10, 7, 7, 7, 6, 6, 9, 9, 5, 12, 5, 8],
  "there are more or fewer things on a card than before",
);
/* node test.mjs table: everything that is said. node test.mjs words list.txt: words of a dictionary that have no answer yet */
if (process.argv[2] === "table")
  for (const [a, k, b, s, o, said] of words)
    console.log(`${a} [${k}] ${b} ${s.toFixed(1)}${o ? " OUT" : ""}: ${said.join(" / ")}`);
if (process.argv[2] === "words") {
  const known = new Set();
  for (const raw of readFileSync(process.argv[3], "utf8").split("\n")) {
    const w = raw.trim();
    if (/[ .,'()-]/.test(w) || w.length < 2 || w[0] !== w[0].toLocaleLowerCase("tr")) continue;
    const big = (q) => q.toLocaleUpperCase("tr").replaceAll("Â", "A").replaceAll("Î", "İ").replaceAll("Û", "U");
    known.add(big(w));
    if (/m[ae]k$/.test(w)) known.add(big(w.slice(0, -3)));
  }
  const open = [...known].filter(
    (w) => w.length > 1 && used(w) && !mine.includes(w) && !REACTIONS[w] && !RARE.includes(w),
  );
  console.log(
    `${[...known].filter(used).length} words of the list fit, without an answer: ${open.join(" ") || "none"}`,
  );
  console.log(
    `not in the list: ${[...mine, ...Object.keys(REACTIONS)].filter((w) => !known.has(w)).join(" ") || "none"}`,
  );
}
console.log(
  `ok: ${levels.length} scenes, ${states} states, ${plays} words played, ${reactions} reactions, the longest takes ${longest[0].toFixed(1)} s (${longest[1]})`,
);
