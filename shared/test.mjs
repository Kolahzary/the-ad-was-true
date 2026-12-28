// What lies between the games: the way back to the start page, the game to carry on with, and the sound switch. No browser needed: between.js runs in a small stand-in for one.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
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
const GAMES = readdirSync(join(ROOT, "games")),
  hand = ["picnic-panic"],
  page = (g) => read(hand.includes(g) ? `games/${g}/index.html` : `games/${g}/src/page.html`),
  all = (g) =>
    hand.includes(g)
      ? page(g)
      : page(g) + read(`games/${g}/src/main.${existsSync(join(ROOT, `games/${g}/src/main.ts`)) ? "ts" : "js"}`);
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

/* ---------- the way back ---------- */
for (const g of GAMES) {
  ok(page(g).includes('src="../../shared/between.js"'), g, "does not load between.js");
  ok(
    /window\.goBack ?=|goBack: \(\) =>|\(window as any\)\.goBack =/.test(all(g)),
    g,
    "has no goBack for the phone's Back button",
  );
  /* in the menu and on the pause card; three games have no pause, one has no menu */
  const n = all(g).split("data-all").length - 1,
    want = ["pull-the-pin", "number-tower", "save-the-dog", "picnic-panic"].includes(g) ? 1 : 2;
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
  const { tiles } = await import("../tools/lib.mjs"),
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
  ok(
    tiles().length === GAMES.length && tiles().every((t) => t.title && t.text),
    "a tile without a title or text",
    tiles(),
  );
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
const start = (stored) => {
  const html = read("site/index.html"),
    el = () => ({
      textContent: "",
      hidden: false,
      on: {},
      addEventListener(n, f) {
        this.on[n] = f;
      },
    }),
    ids = {},
    id = (n) => (ids[n] ??= el()),
    card = { ...el(), parts: { img: el(), h2: el(), b: el() }, querySelector: (q) => card.parts[q] };
  ids.last = card;
  ids.note = { ...el(), dataset: { note: html.match(/id="note" data-note="(\d+)"/)[1] } };
  const on = {};
  const tiles = [
    ...html.matchAll(/<a class="game" href="([^"]+)"[\s\S]*?src="([^"]+)"[\s\S]*?<h2>([^<]+)<[\s\S]*?<b id="(\w+)">/g),
  ].map(([, href, src, name, b]) => {
    const t = {
      href,
      marked: false,
      getAttribute: () => href,
      closest: () => t,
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
    location: { host: "a.b", pathname: "/index.html" },
    addEventListener: (n, f) => {
      (on[n] ??= []).push(f);
    },
    innerWidth: 360,
    innerHeight: 640,
    document: { getElementById: id, querySelectorAll: () => tiles, querySelector: () => null },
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
    "pull-the-pin/index.html | pictures/pull-the-pin.jpg | Pull the pin | 1-3 Tea time, 5 of 90 stars",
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
  /* played version 1.7: one note, gone once it is read */
  const old = JSON.parse(JSON.stringify(JSON.parse(read("shared/saves.json")).saves)),
    p = start(
      Object.fromEntries(Object.entries(old).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)])),
    );
  ok(p.note() && !p.marked().length, "a player from 1.7 gets no note, or marks", p.marked());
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
  source = (g) =>
    all(g) +
    ["ts", "js"]
      .map((e) => `games/${g}/src/sound.${e}`)
      .filter((f) => existsSync(join(ROOT, f)))
      .map(read)
      .join("");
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

if (bad) process.exit(1);
console.log(
  `between the games: ${GAMES.length} games have a way back, the start page knows the last one, and one sound switch does for all`,
);
