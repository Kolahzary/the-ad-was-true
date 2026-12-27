// What lies between the games: the way back to the start page, and the game to carry on with. No browser needed: between.js runs in a small stand-in for one.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
const ROOT = join(import.meta.dirname, ".."), read = (f) => readFileSync(join(ROOT, f), "utf8"), code = read("shared/between.js"); let bad = 0;
const ok = (yes, ...t) => { if (!yes) { bad++; console.log("BAD", ...t.map((x) => (typeof x === "string" ? x : JSON.stringify(x)))); } };
const GAMES = readdirSync(join(ROOT, "games")), hand = ["army-and-gates", "picnic-panic"], page = (g) => read(hand.includes(g) ? `games/${g}/index.html` : `games/${g}/src/page.html`), all = (g) => (hand.includes(g) ? page(g) : page(g) + read(`games/${g}/src/main.ts`));
/** A page with this in its storage. */
const open = (stored = {}, game = "x") => {
  const on = {}, w = { localStorage: stored, location: { href: `https://a.b/c/${game}/index.html`, pathname: `/c/${game}/index.html` }, addEventListener: (n, f) => { (on[n] ??= []).push(f); } }; w.window = w;
  runInContext(code, createContext(w)); return { w, between: w.between, stored, fire: (n, e) => (on[n] ?? []).forEach((f) => f(e)) };
};

/* ---------- the way back ---------- */
for (const g of GAMES) {
  ok(page(g).includes('src="../../shared/between.js"'), g, "does not load between.js"); ok(/window\.goBack ?=|goBack: \(\) =>|\(window as any\)\.goBack =/.test(all(g)), g, "has no goBack for the phone's Back button");
  /* in the menu and on the pause card; three games have no pause, one has no menu */
  const n = all(g).split("data-all").length - 1, want = ["pull-the-pin", "number-tower", "save-the-dog", "picnic-panic"].includes(g) ? 1 : 2; ok(n === want, g, "has", n, "All games buttons, not", want);
}
{ const p = open(); p.fire("click", { target: { closest: () => null } }); ok(p.w.location.href.endsWith("/x/index.html"), "any click leaves the game"); p.fire("click", { target: { closest: (q) => q === "[data-all]" } }); ok(p.w.location.href === "../index.html", "All games goes to", p.w.location.href); }

/* ---------- carry on with the game played last ---------- */
for (const g of GAMES) ok(all(g).includes("between.played("), g, "does not say that a level starts");
{
  const s = {}, p = open(s, "save-the-dog"); ok(p.between.last() === null, "a first visit has a last game"); p.between.played("2-3 The well"); ok(p.between.last().game === "save-the-dog" && p.between.last().at === "2-3 The well", "forgot the last game", s);
  open(s, "picnic-panic").between.played(); ok(p.between.last().game === "picnic-panic" && p.between.last().at === "", "kept the wrong game", s);
  for (const odd of ["", "null", "7", "{}", '{"game":7}', "{", '"x"']) ok(open({ lastGame: odd }).between.last() === null, "takes", odd, "for a game"); ok(open({ lastGame: '{"game":"x","at":{}}' }).between.last().at === "", "a strange level name");
  const shut = open(new Proxy({}, { get() { throw new Error("private"); }, set() { throw new Error("private"); } })); shut.between.played("1-1"); ok(shut.between.last() === null, "a private window");
}
/** The start page with these saves: the text on the card (null: no card) and on the tiles. The page's own script runs on a few stand-in elements. */
const start = (stored) => {
  const html = read("site/index.html"), el = () => ({ textContent: "", hidden: false }), ids = {}, id = (n) => (ids[n] ??= el()), card = { ...el(), parts: { img: el(), h2: el(), b: el() }, querySelector: (q) => card.parts[q] }; ids.last = card;
  const tiles = [...html.matchAll(/<a class="game" href="([^"]+)">.*?src="([^"]+)".*?<h2>([^<]+)<.*?<b id="(\w+)">/g)].map(([, href, src, name, b]) => ({ href, getAttribute: () => href, querySelector: (q) => ({ b: id(b), img: { getAttribute: () => src }, h2: { textContent: name } })[q] }));
  const w = { localStorage: stored, location: { host: "a.b", pathname: "/index.html" }, addEventListener() {}, document: { getElementById: id, querySelectorAll: () => tiles } }; w.window = w; createContext(w); runInContext(code, w); runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], w);
  return { tiles, card: card.hidden ? null : [card.href, card.parts.img.src, card.parts.h2.textContent, card.parts.b.textContent].join(" | ") };
};
{
  const old = { army: '{"lv":4}', pullpin: '{"done":{"a":3,"b":2}}', picnicRun: '{"wave":5}', picnicBest: "7" }, on = (game, at, more = old) => start({ ...more, lastGame: JSON.stringify({ game, at }) }).card, is = (got, want) => ok(got === want, "the card says", got, "not", want);
  ok(start({}).tiles.length === GAMES.length && GAMES.every((g) => start({}).tiles.some((t) => t.href === `${g}/index.html`)), "the start page does not list every game");
  is(start({}).card, null); is(start(old).card, null); is(on("a-game-from-later", "1-1"), null);
  is(on("pull-the-pin", "1-3 Tea time"), "pull-the-pin/index.html | pictures/pull-the-pin.jpg | Pull the pin | 1-3 Tea time, 5 of 90 stars"); is(on("pull-the-pin", "1-1 First", {}), "pull-the-pin/index.html | pictures/pull-the-pin.jpg | Pull the pin | 1-1 First");
  is(on("army-and-gates"), "army-and-gates/index.html | pictures/army-and-gates.jpg | Army and gates | You are on level 4"); is(on("army-and-gates", "", {}), "army-and-gates/index.html | pictures/army-and-gates.jpg | Army and gates | You have just started");
  is(on("picnic-panic"), "picnic-panic/index.html | pictures/picnic-panic.jpg | Picnic Panic | Wave 5 is waiting");
}

if (bad) process.exit(1); console.log(`between the games: ${GAMES.length} games have a way back, and the start page knows the last one`);
