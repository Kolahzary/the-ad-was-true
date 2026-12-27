// What lies between the games: the way back to the start page. No browser needed: between.js runs in a small stand-in for one.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
const ROOT = join(import.meta.dirname, ".."), read = (f) => readFileSync(join(ROOT, f), "utf8"), code = read("shared/between.js"); let bad = 0;
const ok = (yes, ...t) => { if (!yes) { bad++; console.log("BAD", ...t.map((x) => (typeof x === "string" ? x : JSON.stringify(x)))); } };
const GAMES = readdirSync(join(ROOT, "games")), hand = ["army-and-gates", "picnic-panic"], page = (g) => read(hand.includes(g) ? `games/${g}/index.html` : `games/${g}/src/page.html`), all = (g) => (hand.includes(g) ? page(g) : page(g) + read(`games/${g}/src/main.ts`));
/** A page with this in its storage. */
const open = (stored = {}, game = "x") => {
  const on = {}, w = { localStorage: stored, location: { href: `https://a.b/c/${game}/index.html` }, addEventListener: (n, f) => { (on[n] ??= []).push(f); } }; w.window = w;
  runInContext(code, createContext(w)); return { w, between: w.between, stored, fire: (n, e) => (on[n] ?? []).forEach((f) => f(e)) };
};

/* ---------- the way back ---------- */
for (const g of GAMES) {
  ok(page(g).includes('src="../../shared/between.js"'), g, "does not load between.js"); ok(/window\.goBack ?=|goBack: \(\) =>|\(window as any\)\.goBack =/.test(all(g)), g, "has no goBack for the phone's Back button");
  /* in the menu and on the pause card; three games have no pause, one has no menu */
  const n = all(g).split("data-all").length - 1, want = ["pull-the-pin", "number-tower", "save-the-dog", "picnic-panic"].includes(g) ? 1 : 2; ok(n === want, g, "has", n, "All games buttons, not", want);
}
{ const p = open(); p.fire("click", { target: { closest: () => null } }); ok(p.w.location.href.endsWith("/x/index.html"), "any click leaves the game"); p.fire("click", { target: { closest: (q) => q === "[data-all]" } }); ok(p.w.location.href === "../index.html", "All games goes to", p.w.location.href); }

if (bad) process.exit(1); console.log(`between the games: ${GAMES.length} games have a way back`);
