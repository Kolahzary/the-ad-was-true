// What lies between the games: the way back to the start page, the game to carry on with, and the sound switch. No browser needed: between.js runs in a small stand-in for one.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { FACES, LEVELS, SETS, counted, faceOf } from "../tools/faces.mjs";
import { lock } from "../tools/lock.mjs";
import { result } from "../tools/patience.mjs";
import { begin, parts, through } from "../tools/parts.mjs";
import { get } from "../tools/released.mjs";
import { basedOn } from "../tools/texts.mjs";
import { frames } from "./frames.ts";
import { Clock } from "./speed.ts";
/* one of the eight that want to publish at the same moment, further down */
if (process.argv[4] === "lock") {
  const got = await lock("pull request 3", { cwd: process.argv[2], every: 0.1, patience: 0.5, say: () => {} }).take();
  console.log(got ? "got it" : "waits");
  process.exit(0);
}
/* the three parts of the test about slow computers further down: one hangs, one is ended by somebody, one is slow but goes on */
if (process.argv[4] === "part") {
  const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const part = process.argv[2];
  begin([`${part} first`, `${part} second`]);
  if (part === "2") wait(6000);
  through(`${part} first`);
  if (part === "0") wait(600000);
  if (part === "1") process.kill(process.pid, "SIGKILL");
  wait(6000);
  console.log("slow, and through");
  process.exit(0);
}
/* and one that is through while nobody listens. It ends as soon as somebody does */
if (process.argv[4] === "heard") {
  const dir = process.argv[5];
  begin(["all of it"]);
  through("all of it");
  await new Promise((sent) => process.send({}, sent));
  writeFileSync(join(dir, "through"), "");
  while (!existsSync(join(dir, "listens"))) await new Promise((on) => setTimeout(on, 20));
  process.exit(0);
}
const ROOT = join(import.meta.dirname, ".."),
  read = (f) => readFileSync(join(ROOT, f), "utf8"),
  code = read("shared/between.js");
let bad = 0;
const ok = (yes, ...t) => {
  if (!yes) {
    bad++;
    console.log("BAD", ...t.map((x) => (typeof x === "string" ? x : JSON.stringify(x))));
  }
};
/* ---------- a test shared out over several processes: runs along with everything else here, and is looked at in the end ---------- */
const slow = parts(3, ["part"], { file: import.meta.filename, quiet: 10 });
/* whoever waits is busy for longer than a part may be silent. The part had said that it is through, and is not stopped for that */
{
  const dir = mkdtempSync(join(tmpdir(), "heard-")),
    heard = parts(1, ["heard", dir], { file: import.meta.filename, quiet: 1 }),
    from = Date.now();
  while (!existsSync(join(dir, "through")) || Date.now() - from < 1200)
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  writeFileSync(join(dir, "listens"), "");
  const { faults, failed } = await heard;
  ok(!failed && !faults.length, "a part that was through is stopped, because nobody listened", faults);
  rmSync(dir, { recursive: true });
}
/* ---------- the speed button ---------- */
{
  const said = [],
    c = new Clock(1 / 60, [1, 2, 3], (n, slow) => said.push([n, slow])),
    steps = (secs, dt) => {
      let n = 0;
      for (let t = 0; t < secs - 1e-9; t += dt) n += c.take(dt);
      return n;
    };
  const about = (n, want) => Math.abs(n - want) <= 2;
  ok(about(steps(10, 1 / 60), 600) && c.speed === 1, "normal speed is not normal");
  c.next();
  ok(about(steps(10, 1 / 60), 1200) && c.speed === 2, "2x is not twice as fast");
  c.next();
  ok(about(steps(10, 1 / 30), 1800) && c.speed === 3, "3x is not three times as fast", c.speed);
  c.next();
  ok(c.speed === 1, "the button doesn't go round");
  ok(JSON.stringify(said) === "[[2,false],[3,false],[1,false]]", "says the wrong speed", said);
  c.set(2);
  steps(1, 0.08);
  ok(c.speed === 2, "one slow second is enough to end it");
  steps(3, 0.08);
  ok(c.speed === 1 && said.at(-1)[1] === true, "a phone that can't keep up stays at 2x");
  steps(5, 0.08);
  ok(c.speed === 1 && said.length === 5, "says it again and again", said);
}

const GAMES = readdirSync(join(ROOT, "games")),
  page = (g) => read(`games/${basedOn(g)}/src/page.html`),
  /* main and sound are .ts or .js */
  script = (g, name) =>
    ["ts", "js"]
      .map((e) => `games/${g}/src/${name}.${e}`)
      .filter((f) => existsSync(join(ROOT, f)))
      .map(read)
      .join(""),
  /* what the page does stands in main, or in game where several games share one page */
  scripts = (g) => script(g, "main") + script(basedOn(g), "game"),
  all = (g) => page(g) + scripts(g);
/** A page with this in its storage. */
const open = (stored = {}, game = "x", [wide, high] = [360, 640]) => {
  const on = {},
    view = { content: "" },
    w = {
      innerWidth: wide,
      innerHeight: high,
      devicePixelRatio: 2,
      visualViewport: { scale: 1 },
      document: { querySelector: (q) => (q === 'meta[name="viewport"]' ? view : null) },
      localStorage: stored,
      location: { href: `https://a.b/c/${game}/index.html`, pathname: `/c/${game}/index.html` },
      addEventListener: (n, f) => {
        (on[n] ??= []).push(f);
      },
    };
  w.window = w;
  runInContext(code, createContext(w));
  return { w, view, between: w.between, stored, fire: (n, e) => (on[n] ?? []).forEach((f) => f(e)) };
};

/** Nobody can lose in these: they can only be solved, or left. */
const NEVER_LOST = [
  "bring-the-sheep-home",
  "drive-the-digger",
  "everything-fits",
  "fins-or-shoes",
  "magicians-rings",
  "spell-your-way-out",
  "spell-your-way-out-tr",
  "spell-your-way-out-fa",
  "the-long-net",
  "the-mending-shop",
  "the-old-house",
  "the-winter-clearing",
  "two-down-the-slide",
];

/* ---------- the way back ---------- */
for (const g of GAMES) {
  ok(page(g).includes('src="../../shared/between.js"'), g, "does not load between.js");
  ok(
    /window\.goBack ?=|goBack: \(\) =>|\(window as any\)\.goBack =/.test(all(g)),
    g,
    "has no goBack for the phone's Back button",
  );
  /* a pause card that stays in the page has buttons with the same names as the card at the end, and gets their taps */
  if (all(g).includes('$("end").innerHTML'))
    ok(all(g).includes('$("card").innerHTML = ""'), g, "leaves the buttons of the pause card in the page");
  /* in the menu and on the pause card; four games have no pause */
  const n = all(g).split("data-all").length - 1,
    want = ["pull-the-pin", "number-tower", "save-the-dog", "evolution-run"].includes(g) ? 1 : 2;
  ok(n === want, g, "has", n, "All games buttons, not", want);
}
{
  const p = open();
  p.fire("click", { target: { closest: () => null } });
  ok(p.w.location.href.endsWith("/x/index.html"), "any click leaves the game");
  p.fire("click", { target: { closest: (q) => q === "[data-all]" } });
  ok(p.w.location.href === "../index.html", "All games goes to", p.w.location.href);
}

/* ---------- a tablet draws everything larger, a phone and a page that already grew stay as they are ---------- */
{
  const scale = (p) => +(p.view.content.match(/initial-scale=([\d.]+)/)?.[1] ?? 1);
  for (const phone of [
    [360, 640],
    [412, 915],
    [915, 412],
  ])
    ok(open({}, "x", phone).view.content === "", "a phone is scaled:", phone);
  const p = open({}, "x", [800, 1180]);
  ok(scale(p) === 1.33 && p.between.dots() === 2, "a tablet is drawn at", p.view.content);
  /* the browser follows: fewer points, each of them larger, also after turning the tablet */
  Object.assign(p.w, { innerWidth: 887, innerHeight: 601, visualViewport: { scale: 1.33 } });
  p.fire("resize");
  ok(scale(p) === 1.33 && Math.abs(p.between.dots() - 2.66) < 0.001, "after turning", p.view.content, p.between.dots());
  /* half the screen next to another app is a phone again */
  Object.assign(p.w, { innerWidth: 300, innerHeight: 601 });
  p.fire("resize");
  ok(scale(p) === 1, "in half a screen", p.view.content);
}

/* ---------- the picture under a shared link ---------- */
{
  const { madeFrom, tiles } = await import("../tools/lib.mjs"),
    made = JSON.parse(readFileSync(join(ROOT, "tools/previews-made.json"), "utf8")),
    size = (f) => {
      /* width and height are in the frame header of a JPEG */
      const b = readFileSync(join(ROOT, f));
      for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2))
        if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5), b.length];
    };
  for (const name of ["start", ...GAMES]) {
    const [w, h, bytes] = size(`site/previews/${name}.jpg`);
    /* WhatsApp leaves out pictures over 300 KB */
    ok(w === 1200 && h === 630 && bytes < 300000, name, "has a preview of", w, h, bytes);
  }
  for (const [name, is] of Object.entries(madeFrom()))
    ok(made[name] === is, name, "has a preview with older words or an older picture: node tools/previews.mjs");
  ok(
    tiles().length === GAMES.length && tiles().every((t) => t.title && t.text),
    "a tile without a title or text",
    tiles(),
  );
  /* on no start page two games have the same name: a game made in one language stands beside the translated name of another */
  for (const l of ["en", "tr", "fa"]) {
    const texts = l === "en" ? {} : JSON.parse(read(`site/texts/${l}.json`)),
      names = tiles().map((t) => (t.only ? t.title : (texts[t.title] ?? t.title)));
    ok(
      new Set(names).size === names.length,
      l,
      "two games are called",
      names.filter((n, i) => names.indexOf(n) < i),
    );
  }
}

/* ---------- the copy for offline: on the website, never in the app ---------- */
for (const [src, want] of [
  ["https://kolahzary.github.io/the-ad-was-true/lib/between.js", "https://kolahzary.github.io/the-ad-was-true/sw.js"],
  ["https://appassets.androidplatform.net/lib/between.js", ""],
  ["file:///games/lib/between.js", ""],
]) {
  let asked = "";
  const load = [],
    w = {
      URL,
      URLSearchParams,
      innerWidth: 360,
      innerHeight: 640,
      localStorage: {},
      location: new URL("../x/index.html", src),
      document: { querySelector: () => null, currentScript: { src } },
      navigator: { serviceWorker: { register: async (u) => void (asked = u.href) } },
      addEventListener: (n, f) => n === "load" && load.push(f),
    };
  w.window = w;
  runInContext(code, createContext(w));
  ok(!asked, "the page waits for the copy");
  load.forEach((f) => f());
  ok(asked === want, src, "asks for", asked);
}

/* ---------- progress as a code ---------- */
{
  const { collect, describe, pack, replace, unpack } = await import("./progress.js"),
    old = JSON.parse(read("shared/saves.json")),
    all = Object.fromEntries(
      Object.entries(old.saves).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]),
    ),
    /* storage as a browser has it */
    storage = (s, room = Infinity) => {
      const set = (k, v) => {
        if (Object.keys(s).length >= room && !(k in s)) throw new Error("full");
        s[k] = v;
      };
      return Object.defineProperties(s, {
        setItem: { value: set },
        removeItem: { value: (k) => delete s[k] },
      });
    },
    silent = (s) => Object.fromEntries(Object.entries(s).filter(([k]) => !/mute$/i.test(k)));
  const saves = collect(storage({ ...all })),
    code = await pack(saves);
  ok(JSON.stringify(saves) === JSON.stringify(silent(all)), "the code leaves something out", Object.keys(saves));
  for (const g of GAMES) ok(old.keys[g] in saves, g, "is not in the code");
  ok(/^ADTRUE1-[\w-]+\.$/.test(code), "the code looks like", code);
  /* sent through a chat, it may come back with words around it and broken into lines */
  for (const c of [code, `My games: ${code} bye`, code.replace(/(.{40})/g, "$1\n")])
    ok(JSON.stringify((await unpack(c)).saves) === JSON.stringify(saves), "came back different");
  ok(describe(saves) === "249 stars, level 6 in Army and gates, wave 5 in Picnic Panic", "says", describe(saves));
  ok(describe({}) === "nothing yet", "nothing is", describe({}));

  const says = async (c) =>
    unpack(c).then(
      () => "fine",
      (e) => e.message,
    );
  const wrong = async (c, part) => ok((await says(c)).includes(part), "a wrong code gives", await says(c), "not", part);
  await wrong("", "Paste");
  await wrong("hello", "not a progress code");
  await wrong(code.slice(0, -20), "end of the code");
  await wrong(code.replace("ADTRUE1", "ADTRUE2"), "newer version");
  for (const i of [20, 100, code.length - 5]) {
    const c = code[i] === "x" ? "y" : "x";
    await wrong(code.slice(0, i) + c + code.slice(i + 1), "damaged");
  }
  /* whole, but made by hand: nothing a game could trip over gets in */
  for (const [k, v] of [
    ["army", "{"],
    ["army", '"x"'],
    ["army", '{"lv":"6"}'],
    ["army", '{"lv":-1}'],
    ["savedog", '{"done":{"a":"3"}}'],
    ["savedog", '{"done":{},"day":7}'],
    ["saveking", '{"done":{},"known":{}}'],
    ["pullpin", '{"done":{},"last":"<img src=x>"}'],
    ["picnicRun", '{"wave":3}'],
    ["picnicRun", all.picnicRun.replace("popcorn", "cheese")],
    ["picnicTables", '{"done":{},"runs":{"fork":{"wave":3}}}'],
    ["picnicTables", `{"done":{},"runs":{"fork":${all.picnicRun.replace("popcorn", "cheese")}}}`],
    ["lastGame", '{"game":"../../x"}'],
    ["mute", "1"],
    ["a b", "1"],
    ["dig", '{"x":"<b>"}'],
  ])
    await wrong(await pack({ [k]: v }), "can't read");
  /* the other tables of Picnic Panic have fewer plates */
  const tables = `{"done":{"fork":2},"best":{"fork":7},"at":"door","runs":{"door":${all.picnicRun.replace(", null, null, null]", "]").replace(",null,null,null]", "]")}}}`;
  ok((await says(await pack({ picnicTables: tables }))) === "fine", "refuses a picnic on another table");
  /* a game that this version does not have yet */
  ok((await says(await pack({ tomorrow: '{"done":{"a":3}}' }))) === "fine", "refuses a newer game");

  const mine = storage({ army: '{"lv":2}', kingwall: '{"done":{"greens":1}}', mute: "0", other: "x" }),
    before = JSON.stringify(mine),
    was = replace(mine, { army: '{"lv":9}' });
  ok(JSON.stringify(mine) === '{"mute":"0","other":"x","army":"{\\"lv\\":9}"}', "loading leaves", JSON.stringify(mine));
  replace(mine, was);
  ok(
    JSON.stringify(Object.entries(mine).sort()) === JSON.stringify(Object.entries(JSON.parse(before)).sort()),
    "undo gives",
    JSON.stringify(mine),
  );
  const full = storage({ army: '{"lv":2}' }, 3);
  let failed = false;
  try {
    replace(full, saves);
  } catch {
    failed = true;
  }
  ok(failed && full.army === '{"lv":2}', "a full storage loses what was there", JSON.stringify(full));
}

/* ---------- levels that aren't over, one for each ---------- */
{
  const { unfinished } = await import("./unfinished.ts"),
    { collect } = await import("./progress.js"),
    days = unfinished(
      "day",
      (d) => [d.map, d.kept],
      (map, kept) => ({ map, kept }),
      (id) => id !== "gone",
    ),
    at = (map, t) => ({ map, kept: { t } }),
    s = { done: { a: 3 }, day: at("a", 1), "day-gone": { t: 9 }, days: 7 },
    is = (what, day, others) => {
      const got = Object.keys(s).filter((k) => k.startsWith("day-") && k !== "day-gone");
      ok(JSON.stringify(s.day) === JSON.stringify(day) && got.join() === others, what, s);
    };
  days.hold(s, at("b", 2));
  is("another level is begun", at("b", 2), "day-a");
  ok(days.of(s, "a").kept.t === 1 && days.of(s, "b").kept.t === 2 && !days.of(s, "c"), "the days are", s);
  days.hold(s, at("c", 3));
  days.hold(s, at("a", 4));
  is("the first one goes on", at("a", 4), "day-b,day-c");
  ok(days.all(s).join() === "b,c,a", "in the order in which they were left:", days.all(s));
  days.drop(s, "b");
  is("one of the others is begun anew", at("a", 4), "day-c");
  days.drop(s, "a");
  is("the one in front is won", at("c", 3), "");
  days.drop(s, "c");
  is("all are won", null, "");
  ok(s["day-gone"].t === 9 && s.days === 7 && s.done.a === 3, "touches what it doesn't know", s);
  /* an older version went on with a day that stands beside as well: its own is the newer one */
  Object.assign(s, { day: at("a", 8), "day-a": { t: 5 } });
  ok(days.of(s, "a").kept.t === 8 && days.all(s).join() === "a", "the older day of two", s);

  /* a level that an older version can't know never stands under the name that it reads, and is still the one to go on with */
  {
    const towns = unfinished(
        "day",
        (d) => [d.map, d.kept],
        (map, kept) => ({ map, kept }),
        (id) => id.length === 1,
        (id) => id > "m",
      ),
      q = { done: {}, day: null },
      has = (what, day, others, last) => {
        const got = Object.keys(q).filter((k) => k.includes("-"));
        ok(JSON.stringify(q.day) === JSON.stringify(day) && got.join() === others, what, q);
        ok(JSON.stringify(towns.last(q)) === JSON.stringify(last), what, "and the last one is", towns.last(q));
      };
    towns.hold(q, at("a", 1));
    has("an old level", at("a", 1), "", at("a", 1));
    towns.hold(q, at("x", 2));
    has("a newer one after it", null, "day-a,late-x", at("x", 2));
    towns.hold(q, at("x", 3));
    ok(towns.of(q, "x").kept.t === 3 && towns.of(q, "a").kept.t === 1 && !towns.of(q, "y"), "the two are", q);
    towns.hold(q, at("b", 4));
    has("an old one after that", at("b", 4), "day-a,late-x", at("b", 4));
    towns.drop(q, "b");
    has("the newer one is the last again", null, "day-a,late-x", at("x", 3));
    towns.drop(q, "x");
    has("the newer one is won", at("a", 1), "", at("a", 1));
    towns.drop(q, "a");
    has("none is left", null, "", null);
  }

  /* they go along to another device, and nothing broken comes in */
  const saves = JSON.parse(read("shared/saves.json")).saves,
    goes = (k, more) => k in collect({ [k]: JSON.stringify({ ...saves[k], ...more }) });
  ok(goes("glade", { "day-road": saves.glade.day.kept }), "a day on another map stays behind");
  ok(goes("doctor", { "game-mill": saves.doctor.game }), "another town stays behind");
  ok(goes("doctor", { "late-kin": { ...saves.doctor.game, town: "kin" } }), "a newer town stays behind");
  for (const [k, more] of [
    ["glade", { "day-road": { t: 3 } }],
    ["glade", { "day-road": null }],
    ["doctor", { "game-mill": { town: "mill", did: "dawn" } }],
    ["doctor", { "late-kin": { town: "kin", did: "dawn" } }],
    ["zombies", { half: { day: 20816, did: 312 } }],
    ["zombies", { half: { did: "0312" } }],
    ["boss", { half: { day: 20816, did: 13 } }],
    ["boss", { half: { did: "13" } }],
  ])
    ok(!goes(k, more), "takes a broken one", more);
}

/* ---------- played in two places ---------- */
{
  const { begun, both, collect, weave } = await import("./progress.js"),
    is = (key, a, b, want) => {
      const got = JSON.parse(both({ [key]: JSON.stringify(a) }, { [key]: JSON.stringify(b) })[key]);
      for (const [k, v] of Object.entries(want))
        ok(
          JSON.stringify(got[k]) === JSON.stringify(v),
          key,
          k,
          "is",
          JSON.stringify(got[k]),
          "not",
          JSON.stringify(v),
        );
      ok(Object.keys(collect({ [key]: JSON.stringify(got) })).length === 1, key, "can't be read any more", got);
    },
    today = (day, row, more) => ({ done: {}, today: { day, row, ...more } });
  /* every game: the best of a save and itself is itself, and a new player's empty save takes nothing away */
  const all = collect(
    Object.fromEntries(
      Object.entries(JSON.parse(read("shared/saves.json")).saves).map(([k, v]) => [
        k,
        typeof v === "string" ? v : JSON.stringify(v),
      ]),
    ),
  );
  ok(JSON.stringify(both(all, all)) === JSON.stringify(all), "the best of twice the same is different");
  /* something is won in every save of a game here, and in none of a new player's */
  for (const k of Object.keys(all))
    ok(begun(all, [k]) === !["news", "lastGame"].includes(k), k, "counts as", begun(all, [k]) ? "begun" : "empty");
  for (const v of [
    '{"done":{},"seen":true,"tries":{"a":4}}',
    '{"stars":{},"map":0}',
    '{"lv":1,"tries":2}',
    "0",
    "null",
  ])
    ok(!begun({ a: v }, ["a", "b"]), v, "counts as begun");
  for (const [k, v] of Object.entries(all)) {
    const save = JSON.parse(v);
    if (!save.done) continue;
    for (const [a, b] of [
      [v, '{"done":{}}'],
      ['{"done":{}}', v],
    ]) {
      const got = JSON.parse(both({ [k]: a }, { [k]: b })[k]);
      for (const part of Object.keys(save))
        ok(JSON.stringify(got[part]) === JSON.stringify(save[part]), k, "lost", part, got[part]);
    }
  }
  is("savedog", { done: { a: 3, b: 1 } }, { done: { b: 2, c: 1 } }, { done: { b: 2, c: 1, a: 3 } });
  is(
    "savedog",
    { done: {}, day: { n: 3, stars: 1, run: 1 } },
    { done: {}, day: { n: 4, stars: 1, run: 1 } },
    { day: { n: 4, stars: 1, run: 1 } },
  );
  is(
    "army",
    { lv: 6, perks: { squad: 2 }, best: 5 },
    { lv: 4, perks: { medic: 9 }, best: 8 },
    { lv: 6, perks: { squad: 2 }, best: 8 },
  );
  is("bridges", { done: { behind: 1, order: 3 } }, { done: { behind: 2 } }, { done: { behind: 2, order: 3 } });
  is("holdpath", { stars: { snow: 1 }, map: 1 }, { stars: { snow: 3 }, map: 0 }, { stars: { snow: 3 }, map: 1 });
  is(
    "numtower",
    { done: {}, day: "2026-12-20", dayStars: 3 },
    { done: {}, day: "2026-12-21", dayStars: 1 },
    { day: "2026-12-21", dayStars: 1 },
  );
  /* more coins and slices, but less time */
  is("hotel", { done: {}, best: { mon: 20 } }, { done: {}, best: { mon: 30 } }, { best: { mon: 30 } });
  is("bar", { done: {}, best: 12 }, { done: {}, best: 9 }, { best: 12 });
  is(
    "glade",
    { done: {}, best: { a: 301, b: 90 } },
    { done: {}, best: { a: 200, b: 99 } },
    { best: { a: 200, b: 90 } },
  );
  is("digger", { done: {}, best: { a: 58 } }, { done: {}, best: { a: 70 } }, { best: { a: 58 } });
  is(
    "fins",
    { done: {}, best: { a: { n: 90, run: [1] } } },
    { done: {}, best: { a: { n: 80, run: [2] } } },
    { best: { a: { n: 80, run: [2] } } },
  );
  /* what was bought never costs more than what the nights brought */
  is(
    "hotel",
    { done: {}, best: {}, builds: ["sofa"], know: ["a"] },
    { done: {}, best: {}, builds: ["lamp", "bath"], know: ["b"] },
    { builds: ["lamp", "bath"], know: ["a", "b"] },
  );
  is("cakes", today(9, 2, { used: 3 }), today(8, 7, { used: 1 }), { today: { day: 9, row: 2, used: 3 } });
  /* a floor of the day left in the middle: the newer day, and of the same day the one that got further, or the one from here */
  const half = (day, did) => ({ done: {}, half: { day, did, hint: false } });
  is("zombies", half(8, "0123"), half(9, "4"), { half: { day: 9, did: "4", hint: false } });
  is("zombies", half(9, "01"), half(9, "0123"), { half: { day: 9, did: "0123", hint: false } });
  is("zombies", half(9, "01"), half(9, "45"), { half: { day: 9, did: "01", hint: false } });
  is("zombies", { done: { first: 2 } }, half(9, "01"), {
    done: { first: 2 },
    half: { day: 9, did: "01", hint: false },
  });
  is("zombies", today(9, 2), today(8, 7), { today: { day: 9, row: 2 } });
  /* a hill of the day left in the middle: the same */
  {
    const half = (day, did) => ({ done: {}, half: { day, did } });
    is("boss", half(8, "0123"), half(9, "4"), { half: { day: 9, did: "4" } });
    is("boss", half(9, "01"), half(9, "0123"), { half: { day: 9, did: "0123" } });
    is("boss", half(9, "0123"), half(9, "45"), { half: { day: 9, did: "0123" } });
    is("boss", half(9, "01"), half(9, "45"), { half: { day: 9, did: "01" } });
    is("boss", half(9, "01"), half(8, "0123"), { half: { day: 9, did: "01" } });
    is("boss", { done: { a1: 2 } }, half(9, "01"), { done: { a1: 2 }, half: { day: 9, did: "01" } });
    is("boss", today(9, 2, { stars: 1 }), today(9, 2, { stars: 2 }), { today: { day: 9, row: 2, stars: 2 } });
  }
  is("court", { done: {}, week: null }, { done: {}, week: { seed: 7, did: ["+"] } }, { week: { seed: 7, did: ["+"] } });
  /* a day or a town that is begun on each: the one here stays in front, the one from there stands beside it */
  const { day } = JSON.parse(all.glade),
    { game } = JSON.parse(all.doctor),
    on = (map, t) => ({ map, kept: { ...day.kept, t } }),
    visit = (town, n = 0, did = ["dawn"]) => ({ town, n, did }),
    doctor = (more) => ({ done: {}, strange: { won: 0, n: 1 }, game: null, ...more }),
    stands = (key, a, b, want) => {
      const got = JSON.parse(both({ [key]: JSON.stringify(a) }, { [key]: JSON.stringify(b) })[key]),
        only = Object.fromEntries(Object.entries(got).filter(([k]) => /^(day|game|late)(-|$)/.test(k)));
      is(key, a, b, want);
      ok(Object.keys(only).join() === Object.keys(want).join(), key, "has", only, "not", want);
    };
  stands(
    "glade",
    { done: {}, day: on("road", 1) },
    { done: {}, day: on("stream", 2), "day-hill": on("", 3).kept },
    { day: on("road", 1), "day-hill": on("", 3).kept, "day-stream": on("", 2).kept },
  );
  stands("glade", { done: {}, day: null }, { done: {}, day: on("stream", 2) }, { day: on("stream", 2) });
  stands("doctor", doctor({ game }), doctor({ game: visit("mill") }), { game, "game-mill": visit("mill") });
  /* the same one on both: the one here, and only once */
  stands("doctor", doctor({ game }), doctor({ game: { ...game, did: [] } }), { game });
  /* the same one begun on both: the further one stays, whichever device asks. An evening is further than many looks on the first day */
  const looks = ["look-1", "look-2", "look-3"],
    early = visit("mill", 0, looks),
    late = visit("mill", 0, ["look-1", "dawn", "evening"]),
    last = doctor({ game: visit("harbour") }),
    hour = (...t) => t.map((t) => on("road", t));
  for (const turn of [(a, b) => [a, b], (a, b) => [b, a]]) {
    stands("glade", ...turn(...hour(14, 77).map((day) => ({ done: {}, day }))), { day: on("road", 77) });
    stands("doctor", ...turn(doctor({ game: early }), doctor({ game: late })), { game: late });
    stands("doctor", ...turn(doctor({ game: early }), doctor({ game: visit("mill", 0, looks.slice(1)) })), {
      game: early,
    });
    /* beside another one on both */
    stands("doctor", ...turn({ ...last, "game-mill": early }, { ...last, "game-mill": late }), {
      game: last.game,
      "game-mill": late,
    });
    /* there is only one week at the court, whoever it is about */
    const weeks = [["a"], ["b", "c"]].map((did, seed) => ({ done: {}, week: { seed, did } }));
    is("court", ...turn(...weeks), { week: weeks[1].week });
  }
  /* in front on one of them, beside on the other: what this device plays stays in front */
  stands("doctor", { ...last, "game-mill": early }, doctor({ game: late }), { game: last.game, "game-mill": late });
  stands("doctor", doctor({ game: early }), { ...last, "game-mill": late }, { game: late, "game-harbour": last.game });
  stands(
    "glade",
    { done: {}, day: on("road", 14) },
    { done: {}, day: on("hill", 5), "day-road": on("", 77).kept },
    {
      day: on("road", 77),
      "day-hill": on("", 5).kept,
    },
  );
  stands(
    "doctor",
    doctor({ game, "game-mill": visit("mill", 0, ["dawn", "evening"]) }),
    doctor({ game: visit("mill"), "game-harbour": visit("harbour") }),
    { game, "game-mill": visit("mill", 0, ["dawn", "evening"]) },
  );
  /* a newer town never comes to the front: an older version would not find it. The further one stays there as well, and won is won */
  const kin = (...did) => visit("kin", 0, did);
  for (const turn of [(a, b) => [a, b], (a, b) => [b, a]]) {
    stands("doctor", ...turn(doctor({}), doctor({ "late-kin": kin("dawn") })), { game: null, "late-kin": kin("dawn") });
    stands("doctor", ...turn(doctor({ game }), doctor({ "late-kin": kin("dawn") })), { game, "late-kin": kin("dawn") });
    stands("doctor", ...turn(doctor({ "late-kin": kin("dawn") }), doctor({ "late-kin": kin("dawn", "evening") })), {
      game: null,
      "late-kin": kin("dawn", "evening"),
    });
    {
      const once = JSON.stringify(doctor({ "late-kin": kin("dawn") })),
        won = JSON.stringify(doctor({ done: { kin: 2 } })),
        on = JSON.stringify(doctor({ done: { mill: 1 }, "late-kin": kin("dawn") })),
        [a, b] = turn(won, on),
        got = JSON.parse(weave({ doctor: once }, { doctor: a }, { doctor: b }).doctor);
      ok(!("late-kin" in got) && got.done.kin === 2 && got.game === null, "a newer town that was won is back", got);
    }
  }
  /* an app up to 1.20 throws the stars of newer towns away. They stand a second time beside `done`, and come back from there: with what that
     app has changed, whoever asks, and the most stars of two */
  {
    const { again, twice } = await import("./again.js"),
      won = doctor({ done: { mill: 2, kin: 3 }, "won-kin-3": true }),
      after = doctor({ done: { mill: 3 }, "won-kin-3": true }),
      less = doctor({ done: { kin: 1, stub: 2 }, "won-kin-1": true, "won-stub-2": true }),
      go = (...a) => JSON.parse(weave(...a.map((v) => ({ doctor: JSON.stringify(v) }))).doctor).done;
    for (const got of [go(won, won, after), go(won, after, won)])
      ok(got.kin === 3 && got.mill === 3, "the stars of a newer town are gone", got);
    for (const got of [go({}, after, less), go({}, less, after)])
      ok(got.kin === 3 && got.stub === 2 && got.mill === 3, "two devices together have", got);
    const q = { done: { kin: 1 } };
    twice(q, "the-last-one", 2);
    twice(q, "kin", 3);
    ok(JSON.stringify(again(q)) === '{"kin":3,"the-last-one":2}' && q.done.kin === 1, "the stars are", again(q));
    for (const q of [
      null,
      undefined,
      {},
      { done: null },
      { "won-kin-3": "yes" },
      { "won-kin-7": true },
      { "won-": true },
    ])
      ok(JSON.stringify(again(q)) === "{}", "stars out of nothing", q);
    ok(collect({ doctor: JSON.stringify(won) }).doctor, "a win that stands twice stays behind");
  }
  /* damaged here, one town under the name of another: the good one from there */
  for (const there of [{ game: visit("mill") }, { game, "game-mill": visit("mill") }])
    stands("doctor", doctor({ game, "game-mill": visit("market") }), doctor(there), {
      game,
      "game-mill": visit("mill"),
    });
  stands("doctor", doctor({ game }), doctor({ "game-mill": visit("market") }), { game });
  /* without a number it is an old one */
  stands("doctor", doctor({ game: { town: "strange", did: ["dawn"] } }), doctor({ game }), { game });
  /* a strange town that was helped on the other device is over, the next one is not */
  const far = (n, more) => doctor({ strange: { won: n - 1, n }, ...more });
  stands("doctor", far(2, { game, "game-strange": visit("strange", 2) }), far(5, { game: visit("strange", 5) }), {
    game,
    "game-strange": visit("strange", 5),
  });
  stands("doctor", far(5, { game }), far(2, { game: visit("strange", 2) }), { game });
  stands("doctor", far(2, { game: visit("strange", 2) }), far(5, {}), { game: null });
  stands("doctor", far(2, { game: visit("strange", 2), "game-mill": visit("mill") }), far(5, {}), {
    game: visit("mill"),
  });
  stands("doctor", far(2, { game }), far(5, { game: visit("strange", 5) }), {
    game,
    "game-strange": visit("strange", 5),
  });
  is("news", { note: 1, games: ["a"] }, { note: 3, games: ["b"] }, { note: 3, games: ["a", "b"] });
  ok(both({ picnicBest: "7" }, { picnicBest: "9" }).picnicBest === "9", "fewer slices");
  ok(both({ lastGame: '{"game":"a"}' }, { lastGame: '{"game":"b"}' }).lastGame === '{"game":"a"}', "another last game");
  const wave = (n) => all.picnicRun.replace('"wave":5', `"wave":${n}`);
  for (const [a, b] of [
    [3, 8],
    [8, 3],
  ])
    ok(both({ picnicRun: wave(a) }, { picnicRun: wave(b) }).picnicRun === wave(8), "the shorter picnic");
  /* a game nobody here knows yet */
  is("tomorrow", { done: { a: 1 }, x: 1 }, { done: { a: 2 }, y: 2 }, { done: { a: 2 }, x: 1, y: 2 });

  is(
    "tomorrow",
    { done: 3, known: 1, best: "x" },
    { done: { a: 2 }, known: ["b"], best: 4 },
    { done: 3, known: 1, best: "x" },
  );

  /* since the last time both had the same: changed or deleted on one side only */
  const lv = (n) => `{"lv":${n},"perks":{}}`,
    w = (...a) => JSON.stringify(weave(...a));
  ok(
    w({ army: lv(9) }, { army: lv(1) }, { army: lv(9) }) === `${JSON.stringify({ army: lv(1) })}`,
    "starting over does not last",
  );
  ok(w({ army: lv(1) }, { army: lv(1) }, { army: lv(2) }) === JSON.stringify({ army: lv(2) }), "news from there");
  ok(w({ picnicRun: wave(5) }, {}, { picnicRun: wave(5) }) === "{}", "a picnic that is over comes back");
  ok(w({ picnicRun: wave(5) }, { picnicRun: wave(5) }, {}) === "{}", "a picnic that ended there goes on here");
  /* taken back or begun anew on one device, and on the other only something else has changed: the older and further one doesn't come back */
  for (const [key, one, back] of [
    ["doctor", { game: late }, { game: early }],
    ["glade", { day: on("road", 77) }, { day: on("road", 3) }],
    ["court", { week: { seed: 1, did: ["a", "b"] } }, { week: { seed: 2, did: [] } }],
  ]) {
    const [once, mine, other] = [
      { done: {}, ...one },
      { done: {}, ...back },
      { done: { a: 3 }, ...one },
    ].map((v) => ({ [key]: JSON.stringify(v) }));
    for (const got of [weave(once, mine, other), weave(once, other, mine)]) {
      const v = JSON.parse(got[key]),
        [field] = Object.keys(one);
      ok(v.done.a === 3, key, "forgets the star from the other device");
      ok(JSON.stringify(v[field]) === JSON.stringify(back[field]), key, "what was taken back is there again", v);
    }
  }
  /* brought to its end on one device, and on the other something else has changed: it is over on both. Only gone without a star is not
     enough, the app up to 1.19 forgets a day when somebody looks at another map */
  for (const [key, one, id, beside] of [
    ["doctor", { game: late }, "mill", { "game-mill": late }],
    ["glade", { day: on("road", 77) }, "road", { "day-road": on("", 77).kept }],
  ]) {
    const [field] = Object.keys(one),
      go = (...a) => JSON.parse(weave(...a.map((v) => ({ [key]: JSON.stringify(v) })))[key]),
      there = (v) => JSON.stringify([v[field], v[`${field}-${id}`]]),
      none = { done: {}, [field]: null },
      star = { done: { a: 3 } };
    for (const was of [one, { [field]: null, ...beside }])
      for (const turn of [(a, b) => [a, b], (a, b) => [b, a]]) {
        const over = go({ done: {}, ...was }, ...turn({ done: { [id]: 2 }, [field]: null }, { ...star, ...was })),
          looked = go({ done: {}, ...was }, ...turn(none, { ...star, ...was })),
          on2 = go(
            { done: {}, ...was },
            ...turn({ done: { [id]: 2 }, [field]: null }, { ...star, ...none, ...one, x: 1 }),
          );
        ok(
          there(over) === "[null,null]" && over.done.a === 3 && over.done[id] === 2,
          key,
          "what is over comes back",
          over,
        );
        ok(
          there(looked).includes(key === "glade" ? '"t":77' : "evening"),
          key,
          "is lost by looking at another one",
          looked,
        );
        ok(there(on2) === "[null,null]", key, "what is over comes back to the front", on2);
      }
    /* begun once more since then on the other one: that stays */
    const again = { ...star, [field]: key === "glade" ? on("road", 9) : early },
      kept = go({ done: {}, ...one }, { done: { [id]: 2 }, [field]: null }, again);
    ok(JSON.stringify(kept[field]) === JSON.stringify(again[field]), key, "what was begun once more is gone", kept);
  }
  ok(
    w({}, { army: lv(2) }, { army: lv(3) }).includes('\\"lv\\":3'),
    "both new",
    w({}, { army: lv(2) }, { army: lv(3) }),
  );
}

/* ---------- linked devices ---------- */
await (await import("../devices/test.mjs")).testWorker(ok);
await (await import("./devices.test.mjs")).testDevices(ok);

/* ---------- how levels went ---------- */
await (await import("../results/test.mjs")).testWorker(ok);
await (await import("./results.test.mjs")).testResults(ok);
await (await import("./letters.test.mjs")).testLetters(ok);
/* ---------- the other languages ---------- */
await (await import("./texts.test.mjs")).testTexts(ok);
{
  const { TOP, allLevels } = await import("../tools/results.mjs"),
    levels = await allLevels();
  for (const g of GAMES.filter((g) => g !== "one-week-at-the-court")) {
    ok(levels[g]?.levels.length > 7, g, "has no levels in tools/results.mjs");
    const code = readdirSync(join(ROOT, "games", basedOn(g), "src"))
      .filter((f) => /\.(ts|js)$/.test(f))
      .map((f) => read(`games/${basedOn(g)}/src/${f}`))
      .join("\n");
    ok(
      /between\.tried\(|between\.played\([^;]*, [^;]*\b(id|q)\b[^;]*\);|between\.played\([^;]*, i\);/.test(code),
      g,
      "never says which level begins",
    );
    ok(code.includes("between.lost()") || NEVER_LOST.includes(g), g, "never says that a level is lost");
  }
  for (const g of Object.keys(TOP)) ok(levels[g], g, "in TOP is no game");
}
{
  /* the link for another device as a QR code. This one was read with another program, together with 200 others */
  const { qr } = await import("./qr.js"),
    { createHash } = await import("node:crypto"),
    m = qr("https://kolahzary.github.io/the-ad-was-true/settings.html#ADLINK1-0123-4567-89AB-CDEF-GHJK-MNPQ-RSTV"),
    sum = createHash("sha256")
      .update(m.map((r) => r.join("")).join())
      .digest("hex")
      .slice(0, 16);
  /* the app asks the same address as the pages, and nothing else */
  for (const what of ["devices", "results"]) {
    const [, app] = read("tools/android/res/values/values.xml").match(new RegExp(`name="${what}"[^>]*>([^<]*)<`)) ?? [];
    ok(app === read(`${what}/address.txt`).trim(), `the app and ${what}/address.txt say`, app);
  }
  ok(m.length === 37 && sum === "2c9b9cf58a90c7cb", "the QR code has changed", sum);
}

/* ---------- carry on with the game played last ---------- */
for (const g of GAMES) ok(all(g).includes("between.played("), g, "does not say that a level starts");
{
  const s = {},
    p = open(s, "save-the-dog");
  ok(p.between.last() === null, "a first visit has a last game");
  p.between.played("2-3 The well");
  ok(p.between.last().game === "save-the-dog" && p.between.last().at === "2-3 The well", "forgot the last game", s);
  open(s, "picnic-panic").between.played();
  ok(p.between.last().game === "picnic-panic" && p.between.last().at === "", "kept the wrong game", s);
  for (const odd of ["", "null", "7", "{}", '{"game":7}', "{", '"x"'])
    ok(open({ lastGame: odd }).between.last() === null, "takes", odd, "for a game");
  ok(open({ lastGame: '{"game":"x","at":{}}' }).between.last().at === "", "a strange level name");
  /* the level's name is a finished sentence in the language it was played in: in another one it is left out */
  {
    const at = (last, now, have = true, only) => {
      const { between } = open({ lastGame: JSON.stringify({ game: "x", ...last }) });
      between.languages.now = now;
      between.languages.of = () => only ?? (have ? now : "en");
      return between.last().at;
    };
    for (const [last, now, want, have, only] of [
      [{ at: "1-1 Ground floor", in: "en" }, "en", true],
      [{ at: "1-1 Ground floor", in: "en" }, "tr", false],
      [{ at: "1-1 Ground floor", in: "en" }, "fa", false],
      /* a game that isn't there in Turkish speaks English there */
      [{ at: "1-1 Ground floor", in: "en" }, "tr", true, false],
      [{ at: "1-1 Zemin kat", in: "tr" }, "tr", true],
      [{ at: "1-1 Zemin kat", in: "tr" }, "en", false],
      /* a game that is made in Turkish always speaks it */
      [{ at: "1-1 Zemin kat", in: "tr" }, "en", true, true, "tr"],
      [{ at: "طبقه‌ی همکف ۱-۱", in: "fa" }, "tr", false],
      /* saves from before say nothing about it */
      [{ at: "1-1 Ground floor" }, "en", true],
      [{ at: "1-1 Ground floor" }, "fa", false],
      [{ at: "طبقه‌ی همکف ۱-۱" }, "en", false],
    ])
      ok(
        at(last, now, have, only) === (want ? last.at : ""),
        last,
        "on a page in",
        now,
        "gives",
        at(last, now, have, only),
      );
  }
  const shut = open(
    new Proxy(
      {},
      {
        get() {
          throw new Error("private");
        },
        set() {
          throw new Error("private");
        },
      },
    ),
  );
  shut.between.played("1-1");
  ok(shut.between.last() === null, "a private window");
}
/** The start page with these saves: the text on the card (null: no card) and on the tiles. The page's own script runs on a few stand-in elements. */
const start = (stored, { host = "a.b", navigator = {} } = {}) => {
  const html = read("site/index.html"),
    el = () => ({
      textContent: "",
      hidden: false,
      on: {},
      addEventListener(n, f) {
        this.on[n] = f;
      },
    }),
    list = () => ({
      children: [],
      classList: { toggle() {} },
      append() {},
      before() {},
      replaceChildren() {},
    }),
    ids = {},
    id = (n) => (ids[n] ??= el()),
    card = {
      ...el(),
      parts: { img: el(), h2: el(), b: el() },
      querySelector: (q) => card.parts[q],
      getAttribute: () => card.href,
    };
  ids.last = card;
  ids.note = { ...el(), dataset: { note: html.match(/id="note" data-note="(\d+)"/)[1] } };
  const on = {};
  const all = list();
  const tiles = [
    ...html.matchAll(/<a class="game" href="([^"]+)"[\s\S]*?src="([^"]+)"[\s\S]*?<h2>([^<]+)<[\s\S]*?<b id="(\w+)">/g),
  ].map(([, href, src, name, b]) => {
    const t = {
      href,
      marked: false,
      getAttribute: () => href,
      closest: (q) => ({ "a.game": t, ul: all })[q] ?? null,
      querySelector: (q) => ({ b: id(b), img: { getAttribute: () => src }, h2: { textContent: name }, ".pic": pic })[q],
    };
    const pic = {
      querySelector: () => (t.marked ? { remove: () => (t.marked = false) } : null),
      insertAdjacentHTML: () => (t.marked = true),
    };
    return t;
  });
  const w = {
    localStorage: stored,
    location: { host, pathname: "/index.html" },
    navigator,
    addEventListener: (n, f) => {
      (on[n] ??= []).push(f);
    },
    innerWidth: 360,
    innerHeight: 640,
    /* when the pictures come is looked at in a browser, too: "near pictures" */
    IntersectionObserver: class {},
    document: {
      getElementById: id,
      /* the order of the tiles and the hearts on them are looked at in a browser, see "hearts" in tools/browser.mjs */
      querySelectorAll: (q) => ({ "img[data-src]": [], "[data-like]": [], "#more [data-like]": [], "#more button": [], ".mine [data-send]": [] })[q] ?? tiles, // prettier-ignore
      querySelector: () => null,
      createElement: () => list(),
    },
  };
  w.window = w;
  createContext(w);
  runInContext(code, w);
  runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], w);
  return {
    tiles,
    fire: (n, e = {}) => (on[n] ?? []).forEach((f) => f(e)),
    marked: () => tiles.filter((t) => t.marked).map((t) => t.href.split("/")[0]),
    note: () => !ids.note.hidden,
    sends: !ids.share.hidden,
    read: () => ids.noted.on.click(),
    card: card.hidden
      ? null
      : [card.href, card.parts.img.src, card.parts.h2.textContent, card.parts.b.textContent].join(" | "),
  };
};
{
  const old = { army: '{"lv":4}', pullpin: '{"done":{"a":3,"b":2}}', picnicRun: '{"wave":5}', picnicBest: "7" },
    on = (game, at, more = old) => start({ ...more, lastGame: JSON.stringify({ game, at }) }).card,
    is = (got, want) => ok(got === want, "the card says", got, "not", want);
  ok(
    start({}).tiles.length === GAMES.length &&
      GAMES.every((g) => start({}).tiles.some((t) => t.href === `${g}/index.html`)),
    "the start page does not list every game",
  );
  is(start({}).card, null);
  is(start(old).card, null);
  is(on("a-game-from-later", "1-1"), null);
  is(
    on("pull-the-pin", "1-3 Tea time"),
    "pull-the-pin/index.html | pictures/pull-the-pin.jpg | Pull the pin | 1-3 Tea time, 5 of 225 stars",
  );
  is(
    on("pull-the-pin", "1-1 First", {}),
    "pull-the-pin/index.html | pictures/pull-the-pin.jpg | Pull the pin | 1-1 First",
  );
  is(
    on("army-and-gates"),
    "army-and-gates/index.html | pictures/army-and-gates.jpg | Army and gates | You are on level 4",
  );
  is(
    on("army-and-gates", "", {}),
    "army-and-gates/index.html | pictures/army-and-gates.jpg | Army and gates | You have just started",
  );
  is(on("picnic-panic"), "picnic-panic/index.html | pictures/picnic-panic.jpg | Picnic Panic | Wave 5 is waiting");
  /* the game on the card can be sent where there is a way to do it, and not in the app, which knows none yet */
  const last = { ...old, lastGame: '{"game":"pull-the-pin","at":""}' },
    sends = (navigator, host) => start(last, { navigator, host }).sends;
  ok(sends({ share() {} }) && sends({ clipboard: {} }), "the website can't send a game");
  ok(!sends({}), "a button to send that does nothing");
  ok(!sends({ clipboard: {} }, "appassets.androidplatform.net"), "the app has a button to send");
  const picnic = (more) => on("picnic-panic", "", { picnicBest: "7", ...more })?.split(" | ")[3];
  is(picnic({}), "2 of 33 stars");
  is(picnic({ picnicTables: '{"done":{"fork":3},"runs":{},"at":"wasps"}' }), "5 of 33 stars");
  is(picnic({ picnicTables: '{"done":{"fork":3},"runs":{"wasps":{"wave":4}},"at":"wasps"}' }), "Wave 4 is waiting");
}

/* ---------- what is new ---------- */
{
  const none = (p, who) => ok(!p.note() && !p.marked().length, who, "sees a note or a mark", p.marked());
  /* never been here, on this page or straight in a game: nothing is new, today and tomorrow */
  const first = {};
  none(start(first), "a first visitor");
  open(first, "save-the-dog").between.played("1-1");
  none(start(first), "someone on their second visit");
  const straight = {};
  open(straight, "save-the-dog").between.played("1-1");
  none(start(straight), "someone who came straight to a game");
  const looked = {},
    only = open(looked, "save-the-dog");
  looked.savedog = "{}";
  only.fire("pagehide");
  none(start(looked), "someone who only saw a game's ad");
  /* played version 1.7: one note, gone once it is read, and marks only on the games that came later */
  const LATER = [
      "dig-to-the-fish",
      "escape-the-zombies",
      "keep-them-warm",
      "the-last-train",
      "spell-your-way-out",
      "spell-your-way-out-tr",
      "spell-your-way-out-fa",
      "the-bus-that-grows",
      "one-week-at-the-court",
      "slide-the-glass",
      "the-winter-clearing",
      "the-little-hotel",
      "whole-cakes-only",
      "the-plague-doctor",
      "something-is-wrong",
      "fins-or-shoes",
      "under-the-sand",
      "everything-fits",
      "in-the-tall-grass",
      "the-mending-shop",
      "three-tools",
      "the-sushi-belt",
      "drive-the-digger",
      "the-old-house",
      "bring-the-sheep-home",
      "evolution-run",
      "small-fish-big-sea",
      "the-barber",
      "gears-at-the-gate",
      "bucket-brigade",
      "from-nobody-to-boss",
      "judge-under-the-tree",
      "magicians-rings",
      "the-short-runway",
      "one-more-soldier",
      "mind-the-gap",
      "after-the-rain",
      "the-long-net",
      "two-down-the-slide",
      "quiet-nights",
      "the-last-chest",
    ],
    {
      digfish: _,
      zombies: __,
      warm: ___,
      train: ____,
      spell: _____,
      spelltr: _spelltr,
      bus: ______,
      court: _______,
      bar: ________,
      glade: _________,
      hotel: __________,
      cakes: ___________,
      doctor: ____________,
      wrong: _____________,
      fins: ______________,
      sand: _______________,
      flat: ________________,
      grass: _________________,
      mend: __________________,
      house: ___________________,
      belt: ____________________,
      digger: _____________________,
      attic: ______________________,
      sheep: _______________________,
      evorun: ________________________,
      fish: _________________________,
      barber: __________________________,
      gears: ___________________________,
      buckets: ____________________________,
      boss: _____________________________,
      judge: ______________________________,
      rings: _______________________________,
      runway: ________________________________,
      squad: _________________________________,
      gap: __________________________________,
      rain: ___________________________________,
      longnet: ____________________________________,
      twoslide: _____________________________________,
      ship: _______________________________________________,
      chest: ________________________________________________,
      spellfa: ______________________________________,
      ...old
    } = JSON.parse(read("shared/saves.json")).saves,
    p = start(
      Object.fromEntries(Object.entries(old).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)])),
    );
  ok(p.note() && p.marked().join() === LATER.join(), "a player from 1.7 gets no note, or the marks", p.marked());
  p.read();
  ok(!p.note(), "the note stays after it was read");
  /* a game they have not seen: marked until it is opened from here or a level was played */
  const known = GAMES.filter((g) => g !== "number-tower"),
    since = () => ({ army: "{}", news: JSON.stringify({ note: 99, games: known }) });
  ok(start(since()).marked().join() === "number-tower", "a new game is not marked");
  const tapped = since(),
    page = start(tapped);
  page.fire("click", { target: page.tiles.find((t) => t.href.startsWith("number-tower")) });
  page.fire("pageshow");
  none(page, "someone who opened the new game");
  const played = since();
  open(played, "number-tower").between.played("1-1");
  none(start(played), "someone who played the new game");
  /* the list from a newer version, and one that is broken */
  none(
    start({ news: JSON.stringify({ note: 99, games: [...GAMES, "a-game-from-later"] }) }),
    "someone back from a newer version",
  );
  for (const news of ["{", "7", "[]", '{"games":3}', "null"]) start({ army: "{}", news }).marked();
}

/* ---------- one sound switch ---------- */
const OLD = [
    "armyMute",
    "pinMute",
    "towerMute",
    "holdMute",
    "dogMute",
    "kingMute",
    "freezeMute",
    "wallMute",
    "picnicMute",
  ],
  /* a game may also play with the sounds of another one: then that one's switch is looked at */
  lent = (g) => all(g).match(/from "\.\.\/\.\.\/([a-z-]+)\/src\/sound(?:\.ts)?"/)?.[1],
  source = (g) => all(g) + script(lent(g) ?? basedOn(g), "sound");
for (const g of GAMES) {
  const s = source(g),
    kit = s.includes("makeSound(");
  ok(kit || (s.includes("between.muted()") && s.includes("between.mute(")), g, "has a sound switch of its own");
  ok(!/[a-z]Mute\b/.test(s), g, "still uses its old sound switch");
}
ok(
  /between\.muted\(\)/.test(read("shared/kit.ts")) && /between\.mute\(/.test(read("shared/kit.ts")),
  "kit.ts has a sound switch of its own",
);
{
  const quiet = (s) => open(s).between.muted(),
    same = (s, v) => ["mute", ...OLD].every((k) => s[k] === v);
  let s = {};
  ok(!quiet(s) && !Object.keys(s).length, "a first visit is quiet, or saved something", s);
  open(s).between.mute(true);
  ok(quiet(s) && same(s, "1"), "muting one game does not mute all", s);
  open(s).between.mute(false);
  ok(!quiet(s) && same(s, "0"), "sound does not come back everywhere", s);
  /* what was chosen before there was one switch: off anywhere is off */
  for (const k of OLD) {
    s = { [k]: "1", [OLD.find((q) => q !== k)]: "0" };
    ok(quiet(s) && same(s, "1"), k, "was muted and is not any more", s);
  }
  s = { dogMute: "0" };
  ok(!quiet(s) && same(s, "0"), "sound was on and is off", s);
  /* back to an older version, change it there, and return */
  for (const [was, now] of [
    ["1", "0"],
    ["0", "1"],
  ]) {
    s = {};
    open(s).between.mute(was === "1");
    s.wallMute = now;
    ok(quiet(s) === (now === "1") && same(s, now), "a change in an older version is forgotten", s);
  }
  ok(
    !quiet(
      new Proxy(
        {},
        {
          get() {
            throw new Error("private");
          },
        },
      ),
    ),
    "a private window",
  );
}

/* ---------- the same game in two windows ---------- */
{
  const { merge } = await import("./progress.js"),
    both = (key, ...saves) => {
      const text = merge(key, ...saves.map((s) => s && JSON.stringify(s)));
      return text === undefined ? "nothing" : JSON.stringify(JSON.parse(text));
    },
    day = (id, t) => ({ id, t, cash: 5, fish: 9, soup: 0, own: [] });
  for (const [what, got, want] of [
    [
      "a win in each",
      both("longnet", { done: { a: 1 } }, { done: { a: 1, b: 2 } }, { done: { a: 3, c: 1 } }),
      { done: { a: 3, c: 1, b: 2 } },
    ],
    [
      "a day that goes on here, and a win there",
      both(
        "longnet",
        { done: {}, now: day("x", 6) },
        { done: {}, now: day("x", 12) },
        { done: { y: 1 }, now: day("x", 6) },
      ),
      { done: { y: 1 }, now: day("x", 12) },
    ],
    [
      "a day that is over here, and still in the other one's copy",
      both(
        "longnet",
        { done: {}, now: day("x", 6) },
        { done: { x: 3 }, now: null },
        { done: { y: 1 }, now: day("x", 6) },
      ),
      { done: { y: 1, x: 3 }, now: null },
    ],
    [
      "over here, and another one goes on there",
      both("longnet", { done: {}, now: day("x", 6) }, { done: { x: 3 }, now: null }, { done: {}, now: day("z", 9) }),
      { done: { x: 3 }, now: day("z", 9) },
    ],
    ["a run that is over here", both("picnicRun", { wave: 3 }, undefined, { wave: 3 }), "nothing"],
    [
      "nothing was there before",
      both("sheep", undefined, { done: { a: 1 } }, { done: { b: 2 } }),
      { done: { b: 2, a: 1 } },
    ],
  ])
    ok(got === (want === "nothing" ? want : JSON.stringify(want)), "two windows,", what, "gives", got);
  ok(merge("sheep", "{}", '{"done":{}}', "{damaged") === '{"done":{}}', "a damaged save of the other window counts");
}

/* ---------- the browser's Back brings an old page back ---------- */
for (const [what, more, persisted, game, want] of [
  ["saved elsewhere", { army: "{}" }, true, true, 1],
  ["nothing saved since", {}, true, true, 0],
  ["a fresh page", { army: "{}" }, false, true, 0],
  ["the start page", { army: "{}" }, true, false, 0],
]) {
  const p = open({ pullpin: "{}" });
  let n = 0;
  p.w.location.reload = () => n++;
  if (game) p.w.goBack = () => false;
  p.fire("pagehide", {});
  Object.assign(p.stored, more);
  p.fire("pageshow", { persisted });
  ok(n === want, "page brought back,", what, "reloads", n);
}

/* ---------- the place of the day, and the row of days ---------- */
{
  const { dayNow, wonDay } = await import("./day.ts"),
    now = dayNow(),
    d = new Date(),
    after = (day, row, won) => {
      const t = { day, row, stars: 2 };
      return `${wonDay(t, won)} ${t.day - now} ${t.row} ${t.stars}`;
    };
  ok(
    new Date(now * 864e5)
      .toISOString()
      .startsWith([d.getFullYear(), `${d.getMonth() + 1}`.padStart(2, 0), `${d.getDate()}`.padStart(2, 0)].join("-")),
    "today is",
    now,
  );
  for (const [what, is, want] of [
    ["the day after", after(now - 1, 4, now), "first 0 5 2"],
    ["the same day again", after(now, 4, now), "again 0 4 2"],
    ["after a day without", after(now - 2, 4, now), "first 0 1 2"],
    ["the very first", after(0, 0, now), "first 0 1 2"],
    ["yesterday's, won after midnight", after(now - 2, 4, now - 1), "first -1 5 2"],
    ["yesterday's, when today is done already", after(now, 4, now - 1), "late 0 4 2"],
    ["after a clock that was wrong", after(now + 300, 9, now), "first 0 1 2"],
    ["the day after, in a damaged save without a row", after(now - 1, undefined, now), "first 0 1 2"],
  ])
    ok(is === want, what, is, "not", want);
  /* whoever asks the clock at the moment of the win gives yesterday's place to today */
  for (const g of readdirSync(new URL("../games", import.meta.url))) {
    ok(
      !/save\.today = \{ day: (?!0)/.test(scripts(g)),
      g,
      "notes the day of a win by itself, without wonDay() of shared/day.ts",
    );
    ok(!/wonDay\([^)]*dayNow/.test(code), g, "asks for the day when it is won, not when it is opened");
  }
}

/* ---------- "Updated" on a level that plays differently since somebody did it ---------- */
{
  globalThis.FACES = { now: { a: "1", b: "2", c: "3" }, changed: ["a"] };
  const { markWon, updated } = await import("./updated.ts"),
    s = { done: { a: 3, b: 1 } };
  ok(updated(s, "a") && !updated(s, "b") && !updated(s, "c"), "a win from before 1.15 gets the wrong badge");
  markWon(s, "a");
  ok(!updated(s, "a") && s.as.a === "1" && s.done.a === 3, "the badge stays after winning again", s);
  s.as.b = "older";
  ok(updated(s, "b") && !updated({ done: {}, as: { b: "older" } }, "b"), "a level that changed since it was won");
  ok(updated({ stars: { a: 1 } }, "a") && !updated(s, "gone"), "wins called stars, or a level that is gone");
  markWon(s, "gone");
  ok(!("gone" in s.as), "remembers a level that nobody knows");
  delete globalThis.FACES;

  const level = { id: "x", name: "One", tip: "Go!", deep: [{ name: "a", w: 2, h: 1 }] },
    how = { but: ["tip"], rules: [[(l) => l.home, "new rule"]] },
    face = faceOf(level, how);
  ok(
    face === faceOf({ ...level, id: "y", name: "Two", tip: "?", deep: [{ h: 1, w: 2, name: "b" }] }, how) &&
      face !== faceOf({ ...level, deep: [{ name: "a", w: 3, h: 1 }] }, how) &&
      faceOf({ ...level, home: 1 }, how) !== faceOf({ ...level, home: 1 }, { but: ["tip"] }),
    "words make a level new, or a change doesn't",
  );
  const told = [];
  for (const g of GAMES) {
    const code = scripts(g) + script(g, "rules");
    if (!LEVELS[g]) {
      ok(["army-and-gates", "one-week-at-the-court"].includes(g), g, "is missing in LEVELS in tools/faces.mjs");
      continue;
    }
    ok(code.includes("tellUpdated(") && code.includes("markWon("), g, "doesn't show or remember what changed");
    const { now, changed } = JSON.parse(await FACES(g)),
      few = new Set(Object.values(now)).size;
    ok(Object.keys(now).length > 3 && few >= Object.keys(now).length - 1, g, "has levels that all look the same");
    if (changed.length) told.push(`${changed.length} in ${g}`);
  }
  for (const g of GAMES)
    ok(
      SETS[g] || g === "one-week-at-the-court",
      g,
      "is missing in SETS in tools/faces.mjs: how many levels came at once",
    );
  console.log(`levels that say "Updated" to those who did them before 1.15: ${told.join(", ") || "none"}`);
}

/* ---------- new levels in a game that somebody had finished ---------- */
{
  const { finishedAt, waiting } = await import("./more.js"),
    order = ["a", "b", "c", "d", "e", "f"],
    n = (won, sets = [2, 1, 3]) => waiting(Object.fromEntries([...won].map((id) => [id, 1])), order, sets);
  ok(n("") === 0 && waiting(undefined, order, [2, 4]) === 0, "a new player hears of new levels");
  ok(
    n("a") === 0 && n("abcd") === 0 && n("abcdef") === 0,
    "somebody in the middle, or through with all, hears of them",
  );
  ok(n("abc") === 3, "the newest set isn't counted", n("abc"));
  ok(n("ab") === 4, "two sets since somebody was here don't count together", n("ab"));
  ok(n("abd") === 0 && n("abce") === 0, "it still says so when one of the new ones is won");
  ok(n("b") === 0 && n("ac") === 0, "it says so to somebody who left one out");
  ok(n("abcdef", [6]) === 0 && n("ab", [6]) === 0, "a game with one set has new levels");
  ok(waiting({ a: 0, b: 2 }, order, [2, 4]) === 0, "a level with nothing behind it counts as won");
  const at = (won, sets = [2, 1, 3]) => finishedAt(Object.fromEntries([...won].map((id) => [id, 1])), order, sets);
  ok(at("abcdef") === 6 && at("abcdef", [6]) === 6, "all won, and it is not finished", at("abcdef"));
  ok(at("abc") === 3 && at("ab") === 2, "finished before it got more", at("abc"), at("ab"));
  ok(at("abd") === 0 && at("abcd") === 0 && at("abe") === 0, "gone on with the new ones", at("abd"), at("abcd"));
  ok([at(""), at("a"), at("b"), at("ac"), at("ab", [6]), finishedAt(undefined, order, [6])].every((n) => n === undefined), "never finished"); // prettier-ignore
  let said = "";
  try {
    counted("a-game", 7, [2, 4]);
  } catch (e) {
    said = e.message;
  }
  ok(/a-game has 7 levels.*speaks of 6 \(2 \+ 4\)/.test(said), "nobody hears that SETS was forgotten", said);
  counted("a-game", 6, [2, 4]);
}

{
  /* publishing waits as long as GitHub still works on the tests, tools/patience.mjs: [what the check says, is there a run] look after look */
  const waits = async (...looks) => {
    let i = 0;
    const at = () => {
      const look = looks[Math.min(i, looks.length - 1)];
      if (look === "away") throw new Error("GitHub is away");
      return look;
    };
    const now = result({ tests: () => at()[0], running: () => at()[1], pause: async () => void i++ });
    return [await now.catch((e) => e.message), i];
  };
  const late = Array.from({ length: 300 }, () => ["missing", true]);
  const [won, looks] = await waits(...late, ["success", false]);
  ok(won === "success" && looks === 300, "publishing gives up while the tests wait for machines:", won, looks);
  ok((await waits(...late, ["failure", false]))[0] === "failure", "red tests are not seen after a long wait");
  ok((await waits(["success", false]))[1] === 0, "it waits although the tests are green");
  const [none, after] = await waits(["missing", false]);
  ok(none !== "success" && after === 40, "without a run it waits", after, "looks:", none);
  const [never, all] = await waits(["missing", true]);
  ok(never !== "success" && all === 720, "a run that never ends holds the lock for", all, "looks:", never);
  /* GitHub or the internet away for a moment: go on. Away for longer: say so */
  const away = (n) => Array(n).fill("away");
  const [back] = await waits(["missing", true], ...away(4), ["missing", true], ...away(4), ["success", false]);
  ok(back === "success", "publishing gives up when GitHub is away for a moment:", back);
  const [gone, tried] = await waits(["missing", true], ...away(5), ["success", false]);
  ok(gone === "GitHub is away" && tried === 5, "GitHub is away, and publishing waits on:", gone, tried);
  const [, dull] = await waits(...Array(20).fill(["missing", false]), "away", ["missing", false]);
  ok(dull === 41, "a question that failed counts as a look without a run:", dull);
}

{
  /* only one publishes at a time, tools/lock.mjs: two computers and a GitHub of our own, in folders. Seconds instead of minutes */
  const dir = mkdtempSync(join(tmpdir(), "lock-")),
    git = (where, ...a) => {
      const r = spawnSync("git", a, { cwd: join(dir, where), encoding: "utf8" });
      ok(r.status === 0, "git", a, "doesn't work here", r.stderr);
      return r.stdout.trim();
    },
    said = [],
    at = (where, what, more) =>
      lock(what, {
        cwd: join(dir, where),
        renew: 0,
        stale: 1,
        every: 0.1,
        /* nobody here gives up because the computer is slow: a hundred little git programs take as long as they take */
        patience: 300,
        say: (t) => said.push(t),
        ...more,
      }),
    change = (where, name) => {
      git(where, "commit", "-q", "--allow-empty", "-m", name);
      return git(where, "rev-parse", "HEAD");
    },
    main = () => git("github", "rev-parse", "main"),
    later = (ms) => new Promise((go) => setTimeout(go, ms));
  try {
    for (const d of ["github", "a", "b"]) mkdirSync(join(dir, d));
    git("github", "init", "-q", "--bare", "-b", "main");
    for (const d of ["a", "b"]) {
      git(d, "init", "-q", "-b", "main");
      git(d, "config", "user.name", "Somebody");
      git(d, "config", "user.email", "somebody@example.com");
      git(d, "remote", "add", "origin", join(dir, "github"));
    }
    const first = change("a", "first");
    git("a", "push", "-q", "origin", "main");
    git("b", "pull", "-q", "origin", "main");
    const a = at("a", "pull request 1"),
      b = at("b", "pull request 2");
    ok(a.who() === "" && !a.keep(), "nobody has it at first", a.who());
    /* both want it: one gets it, the other waits and says for whom */
    await a.take();
    let turn = "a";
    const waiting = b.take().then((yes) => (yes && (turn = "b"), yes));
    for (let i = 0; i < 15; i++) {
      await later(100);
      ok(a.keep(), "who renews it keeps it");
    }
    ok(turn === "a", "two have the lock at once");
    ok(/^pull request 1, since /.test(b.who()), "doesn't say who has it", b.who());
    ok(said.length === 1 && /^waiting for pull request 1, since /.test(said[0]), "says once for whom it waits", said);
    const second = change("a", "second");
    ok(a.push(second, "main") && main() === second, "who has the lock can push");
    a.free();
    ok((await waiting) && turn === "b", "the next one gets its turn");
    /* b is switched off now, so a takes over after a while. When b wakes up it must not push any more */
    git("b", "pull", "-q", "origin", "main");
    const third = change("b", "third");
    ok(await a.take(), "a lock that nobody renews can be taken over");
    ok(!b.push(third, "main") && main() === second, "who lost the lock has pushed");
    ok(!b.keep(), "who lost the lock still thinks it is there");
    b.free();
    ok(/^pull request 1,/.test(b.who()), "who lost the lock has taken it away from the other", b.who());
    /* main refuses: that is no lost lock, and has to be said */
    git("a", "checkout", "-q", "-b", "old", first);
    const beside = change("a", "beside");
    let refused = "";
    try {
      a.push(beside, "main");
    } catch (e) {
      refused = String(e.stderr);
    }
    ok(/rejected/.test(refused) && main() === second, "a push that main refuses isn't said", refused);
    ok(a.keep(), "and the lock is still there");
    a.free();
    ok(a.who() === "" && !git("github", "for-each-ref", "refs/heads/publishing-lock"), "the lock stays behind");
    /* eight at the same moment, each a process of its own */
    const tries = await Promise.all(
      Array.from({ length: 8 }, (_, i) => {
        const p = spawn(process.execPath, [import.meta.filename, join(dir, "ab"[i % 2]), "", "lock"]);
        let out = "";
        p.stdout.on("data", (t) => (out += t));
        return new Promise((go) => p.on("close", () => go(out.trim())));
      }),
    );
    ok(tries.filter((t) => t === "got it").length === 1, "of eight at the same moment one gets it", tries);
    ok(tries.filter((t) => t === "waits").length === 7, "and the others wait", tries);
    ok(
      !(await at("a", "pull request 4", { remote: join(dir, "nowhere") })
        .take()
        .catch(() => false)),
      "no GitHub, no lock",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

{
  /* the check of commits in tools/hooks, in a small repo of its own and with words of its own. macOS has other tools than Linux, and with them
     it once let everything through */
  const dir = mkdtempSync(join(tmpdir(), "commit-check-")),
    list = join(dir, ".config/the-ad-was-true"),
    env = { ...process.env, HOME: dir, GIT_CONFIG_NOSYSTEM: "1" };
  for (const k of Object.keys(env)) if (/^(GIT_(?!CONFIG_NOSYSTEM)|XDG_)/.test(k)) delete env[k];
  const git = (...a) => {
      const r = spawnSync("git", a, { cwd: dir, env, encoding: "utf8" });
      ok(r.status === 0, "git", a, "doesn't work here", r.stderr);
    },
    commit = (message) => {
      writeFileSync(join(dir, "message"), message + "\n");
      const r = spawnSync("bash", [join(ROOT, "tools/hooks/commit-msg"), "message"], {
        cwd: dir,
        env,
        encoding: "utf8",
      });
      return r.status === 0 ? "goes" : (/refused: (.*) breaks/.exec(r.stderr)?.[1] ?? r.stderr);
    },
    is = (message, want, when) =>
      ok(commit(message) === want, "the check of commits,", when, commit(message), "and not", want);
  try {
    git("init", "-q", "-b", "start");
    git("config", "user.name", "Somebody");
    git("config", "user.email", "somebody@example.com");
    is("fix: The turnip waits", "goes", "without a list of words:");
    is("fix: The door\n\nCo-authored-by: Somebody", "the message", "a second author:");
    mkdirSync(list, { recursive: true });
    writeFileSync(join(list, "words"), "turnip\n\nparsnip\n");
    is("fix: The door waits", "goes", "nothing wrong:");
    is("fix: The Turnip waits", "the message", "the first word:");
    is("fix: The parsnip waits", "the message", "the last word:");
    git("config", "user.name", "Turnip");
    is("fix: The door waits", "the author", "a word in the name:");
    git("config", "user.name", "Somebody");
    git("checkout", "-q", "-b", "turnip-door");
    is("fix: The door waits", "the branch name", "a word in the branch:");
    git("checkout", "-q", "-b", "door");
    writeFileSync(join(dir, "door.txt"), "one turnip\n");
    git("add", "door.txt");
    is("fix: The door waits", "an added line", "a word in a file:");
    git("rm", "-q", "--cached", "door.txt");
    writeFileSync(join(dir, "turnip.txt"), "one door\n");
    git("add", "turnip.txt");
    is("fix: The door waits", "a file name", "a word in a file's name:");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

{
  const { rows, faults, failed } = await slow;
  ok(rows.join() === "slow, and through", "a part that is only slow has to go on to its end", rows);
  ok(failed && faults.length === 2, "a part that hangs and one that was ended both fail the test", faults);
  ok(/part 1 of 3 was stopped.*Missing: 0 second$/.test(faults[0]), "doesn't say which part hangs", faults);
  ok(/part 2 of 3 was ended by SIGKILL.*Missing: 1 second$/.test(faults[1]), "doesn't say who was ended", faults);
}
/* a browser without a window waits for no window server, see tools/no-window.mjs */
{
  const all = spawnSync("git", ["ls-files", "*.mjs"], { cwd: ROOT, encoding: "utf8" })
      .stdout.split("\n")
      .filter(Boolean),
    start = all.filter(
      (f) => existsSync(join(ROOT, f)) && /^import .*"playwright-core"/m.test(read(f)) && /\.launch\w*\(/.test(read(f)),
    );
  ok(start.length > 4, "finds only these that start a browser:", start);
  for (const f of start)
    ok(/^import ".*\/no-window\.mjs";/m.test(read(f)), f, "starts a browser without loading tools/no-window.mjs");
}
/* a frame is never longer than a tenth of a second, and never goes backwards, also when the clock does */
{
  const asked = [],
    got = [];
  globalThis.requestAnimationFrame = (f) => asked.push(f);
  frames((dt) => got.push(+dt.toFixed(3)));
  for (const now of [5000, 5016, 4200, 4216, 9000]) asked.pop()(now);
  delete globalThis.requestAnimationFrame;
  ok(got.join() === "0.1,0.016,0,0.016,0.1" && asked.length === 1, "the frames were as long as", got);
}
/* the last released app over a slow line: it may take longer than the patience as long as something arrives, and goes on in the middle */
{
  const app = Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 251)),
    asked = [],
    server = createServer(async (q, a) => {
      const from = +(/bytes=(\d+)-/.exec(q.headers.range ?? "")?.[1] ?? 0),
        dripping = async (to) => {
          for (let i = from; i < to; i += 100) {
            a.write(app.subarray(i, Math.min(i + 100, to)));
            await new Promise((ok) => setTimeout(ok, 250));
          }
        };
      asked.push(`${q.url} ${from}`);
      a.on("error", () => {});
      if (q.url === "/silent") return;
      a.writeHead(from ? 206 : 200, { "content-length": app.length - from });
      if (q.url === "/slow" || asked.filter((k) => k.startsWith(q.url)).length > 1) {
        await dripping(app.length);
        a.end();
      } else if (q.url === "/breaks") {
        await dripping(300);
        a.destroy();
        /* from here on nothing comes any more, but the line stays open */
      } else await dripping(400);
    });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const fetched = (path) =>
    get(`http://127.0.0.1:${server.address().port}${path}`, {}, { quiet: 2000, pause: 10 }).then(
      ({ body }) => body.equals(app),
      (e) => e.message,
    );
  const [slowly, breaks, stops, silent] = await Promise.all(["/slow", "/breaks", "/stops", "/silent"].map(fetched)),
    times = (path) => asked.filter((k) => k.startsWith(path)).join();
  ok(
    slowly === true && times("/slow") === "/slow 0",
    "slow, but all the time something arrives:",
    slowly,
    times("/slow"),
  );
  ok(breaks === true && times("/breaks") === "/breaks 0,/breaks 300", "the line breaks:", breaks, times("/breaks"));
  ok(stops === true && times("/stops") === "/stops 0,/stops 400", "nothing comes any more:", stops, times("/stops"));
  ok(/^nothing came for 2 s/.test(silent) && asked.filter((k) => k === "/silent 0").length === 3, "never an answer:", silent); // prettier-ignore
  server.closeAllConnections();
  server.close();
}
if (bad) process.exit(1);
console.log(
  `between the games: ${GAMES.length} games have a way back, the start page knows the last one, and one sound switch does for all`,
);
