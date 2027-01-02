// The texts of the pages in other languages: finds every English sentence, and what texts/<language>.json says for it.
//   node tools/texts.mjs                     what is missing, and what nobody needs any more
//   node tools/texts.mjs fill dig-to-the-fish   puts the missing sentences into the files, with nothing behind them yet
// shared/texts/README.md is for whoever translates.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
const ROOT = join(import.meta.dirname, ".."),
  read = (f) => readFileSync(join(ROOT, f), "utf8");
export const LANGUAGES = { tr: "Türkçe", fa: "فارسی" };

/* ---------- the English sentences ---------- */
const tidy = (s) => s.replace(/\s+/g, " ").trim(),
  /** Something to translate has a letter in it. */
  words = (s) => /\p{L}/u.test(s);
/** In code: what stands in t("..."), and the strings under these names in the files with levels. */
const inCode = (code, name, names, tell) => {
  const say = (s) => s && tell(s),
    file = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true),
    /* a choice between sentences is fine: t(last ? "The end" : "Well done") */
    strings = (n) =>
      ts.isStringLiteralLike(n)
        ? [n.text]
        : ts.isConditionalExpression(n)
          ? [...strings(n.whenTrue), ...strings(n.whenFalse)]
          : ts.isParenthesizedExpression(n)
            ? strings(n.expression)
            : ts.isBinaryExpression(n)
              ? [...strings(n.left), ...strings(n.right)]
              : ts.isArrayLiteralExpression(n)
                ? n.elements.flatMap(strings)
                : ts.isObjectLiteralExpression(n)
                  ? n.properties.flatMap((p) => strings(p.initializer ?? p))
                  : [];
  /* a time or a tile called t nearer than the real one: the page would stop there, and only TypeScript files say so by themselves */
  const isT = (d) => d.name && ts.isIdentifier(d.name) && d.name.text === "t",
    real = (d) => /^between\.text$|=>/.test(d.initializer?.getText(file) ?? ""),
    hidden = (n) => {
      for (let up = n.parent; up; up = up.parent) {
        if (up.parameters?.some(isT)) return true;
        const inside = up.statements ?? (up.initializer?.declarations ? [{ declarationList: up.initializer }] : []);
        for (const d of inside.flatMap((s) => [...(s.declarationList?.declarations ?? [])]))
          if (isT(d)) return !real(d);
      }
      return false;
    };
  const visit = (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "t" && n.arguments.length) {
      if (strings(n.arguments[0]).length && hidden(n))
        throw new Error(`${name}: t is something else at ${n.getText(file)}`);
      strings(n.arguments[0]).forEach(say);
    }
    /* a list of levels that are called something else: levelList puts the sentence together */
    if (ts.isCallExpression(n) && n.expression.getText(file) === "levelList")
      for (const p of n.arguments.flatMap((a) => (ts.isObjectLiteralExpression(a) ? [...a.properties] : [])))
        if (p.name?.getText(file) === "word")
          strings(p.initializer).forEach((w) => say(`${w} {level}, {name}, {n} stars`));
    if (
      n.initializer &&
      (ts.isPropertyAssignment(n) || ts.isVariableDeclaration(n)) &&
      names.includes(n.name.getText(file).replace(/^"|"$/g, ""))
    )
      strings(n.initializer).forEach(say);
    ts.forEachChild(n, visit);
  };
  visit(file);
};
/** In levels that are JSON: the strings under these names. */
const inData = (v, names, say) => {
  if (Array.isArray(v)) for (const x of v) inData(x, names, say);
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      if (names.includes(k) && typeof x === "string" && x) say(x);
      else inData(x, names, say);
    }
};
const INLINE = ["a", "b", "strong", "em", "i"],
  EMPTY = ["meta", "link", "input", "img", "br", "hr", "path", "circle", "rect"],
  SAID = ["aria-label", "alt", "placeholder", "title"],
  plain = (s) =>
    s
      .replaceAll("&nbsp;", "\u00a0")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&quot;", '"')
      .replaceAll("&#39;", "'")
      .replaceAll("&amp;", "&");
/** In a page: the same sentences that between.js finds there, see turn(). Gives back the scripts. */
const inPage = (html, say) => {
  const scripts = [],
    top = { tag: "", kids: [] },
    open = [top],
    rest = html.replace(/<(script|style|pre)\b[^>]*>([\s\S]*?)<\/\1>/g, (_, tag, body) => {
      if (tag === "script") scripts.push(body);
      return "";
    });
  for (const [, close, tag, says, text] of rest.matchAll(
    /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-z][\w-]*)((?:"[^"]*"|[^">])*)>|([^<]+)/gi,
  )) {
    const at = open.at(-1);
    if (text !== undefined) at.kids.push(plain(text));
    else if (!tag) continue;
    else if (close)
      open.length = Math.max(
        1,
        open.findLastIndex((e) => e.tag === tag),
      );
    else {
      /* the tile of a game in a language of its own is no English sentence, and nothing in it */
      const e = { tag, kids: [], own: at.own || (tag === "a" && /\slang="/.test(says)) };
      for (const [, k, v] of says.matchAll(/([\w-]+)="([^"]*)"/g))
        if (!e.own && SAID.includes(k) && words(v)) say(tidy(plain(v)));
      at.kids.push(e);
      if (!says.endsWith("/") && !EMPTY.includes(tag)) open.push(e);
    }
  }
  const inside = (e) => (typeof e === "string" ? e : e.kids.map(inside).join(""));
  const visit = (e) => {
    if (e.own) return;
    const own = e.kids.filter((k) => typeof k === "string" && words(k)),
      kids = e.kids.filter((k) => typeof k !== "string");
    if (own.length && kids.length && kids.every((k) => INLINE.includes(k.tag))) {
      let n = 0;
      say(tidy(e.kids.map((k) => (typeof k === "string" ? k : `<${++n}>${inside(k)}</${n}>`)).join("")));
      return;
    }
    own.forEach((s) => say(tidy(s)));
    kids.forEach(visit);
  };
  visit(top);
  return scripts;
};

/** The pages that have texts of their own: the start page and the settings together, every game, and what games share. */
const SHARED = ["texts.ts", "kit.ts", "updated.ts", "speed.ts", "ask.js", "send.ts"].map((f) => `shared/${f}`),
  SITE = ["site/index.html", "site/settings.html", "shared/progress.js", "shared/devices.js"];
/** What a game says about itself in its package.json. only: the one language it is made in. from: the game whose page it uses. */
const about = (game) => JSON.parse(read(`games/${game}/package.json`));
/** { game: language } */
export const onlyIn = () =>
  Object.fromEntries(
    readdirSync(join(ROOT, "games"))
      .map((g) => [g, about(g).only])
      .filter(([, l]) => l),
  );
export const basedOn = (game) => about(game).from ?? game;
export const PAGES = ["site", "shared", ...readdirSync(join(ROOT, "games"))];
const folder = (page) => (page === "site" || page === "shared" ? page : `games/${page}`);
/** What nearly every game says, so that it is the same everywhere: "Skip ad", "Try again". It stands with the texts that games share. */
const COMMON = JSON.parse(read("shared/texts/common.json"));
/** All English sentences of a page, in the order in which they stand there. A game leaves out what games share. */
export const english = (page) => {
  const all = new Set(),
    say = (s) => all.add(s),
    code = (text, name, names = []) => inCode(text, name, names, say),
    open = (f, names) => {
      if (f.endsWith(".html")) for (const s of inPage(read(f), say)) code(s, `${f}.js`);
      else code(read(f), f, names);
    };
  if (page === "site") SITE.forEach((f) => open(f));
  else if (page === "shared") {
    COMMON.forEach(say);
    SHARED.forEach((f) => open(f));
  } else {
    const dir = folder(basedOn(page)),
      /* "texts" in its package.json: under which names its levels say something, for each file */
      { texts = {} } = JSON.parse(read(`${dir}/package.json`));
    for (const f of [
      "page.html",
      ...readdirSync(join(ROOT, dir, "src"))
        .filter((f) => /\.(ts|js)$/.test(f))
        .sort(),
    ])
      open(`${dir}/src/${f}`, texts[f]);
    /* levels in JSON: "levels/*.json", from here or from vendor. A level in a later place counts instead of the one with the same file name */
    const levels = {};
    for (const [place, names] of Object.entries(texts))
      if (place.endsWith("/*.json"))
        for (const f of readdirSync(join(ROOT, dir, place.slice(0, -7)), { withFileTypes: true }).filter((f) =>
          f.name.endsWith(".json"),
        )) {
          const all = JSON.parse(readFileSync(join(ROOT, dir, place.slice(0, -7), f.name), "utf8"));
          levels[Array.isArray(all) ? `${place} ${f.name}` : f.name] = [all, names];
        }
    for (const [all, names] of Object.values(levels)) inData(all, names, say);
  }
  if (page !== "site" && page !== "shared") for (const s of english("shared")) all.delete(s);
  return [...all];
};

/* ---------- the other languages ---------- */
const at = (page, language) => `${folder(page)}/texts/${language}.json`;
export const has = (page, language) => existsSync(join(ROOT, at(page, language)));
export const translated = (page, language) => (has(page, language) ? JSON.parse(read(at(page, language))) : {});
/** The pages in each language, for between.js. */
export const pagesIn = () =>
  Object.fromEntries(Object.keys(LANGUAGES).map((l) => [l, PAGES.filter((p) => p !== "shared" && has(p, l))]));
/** What a page loads for a language: its own sentences and those that games share. `missing`: these stay in English. */
export const textsFor = (page, language) => {
  const all = {},
    missing = [];
  for (const p of page === "site" ? ["site"] : ["shared", page]) {
    const theirs = translated(p, language);
    for (const s of english(p))
      if (theirs[s]) all[s] = theirs[s];
      else missing.push(s);
  }
  return { all, missing };
};

if (process.argv[1] === import.meta.filename) {
  const [what, ...only] = process.argv.slice(2);
  for (const page of PAGES)
    for (const l of Object.keys(LANGUAGES)) {
      if (what === "fill" ? !only.includes(page) : !has(page, l)) continue;
      const theirs = translated(page, l),
        all = english(page),
        missing = all.filter((s) => !theirs[s]),
        old = Object.keys(theirs).filter((s) => !all.includes(s));
      console.log(
        `${page}, ${LANGUAGES[l]}: ${all.length} sentences, ${missing.length} missing, ${old.length} too many`,
      );
      if (what === "fill") {
        mkdirSync(join(ROOT, folder(page), "texts"), { recursive: true });
        /* what nobody needs any more stays at the end, somebody may want to use it for the new sentence */
        writeFileSync(
          join(ROOT, at(page, l)),
          `${JSON.stringify(Object.fromEntries([...all, ...old].map((s) => [s, theirs[s] ?? ""])), null, 2)}\n`,
        );
      } else {
        for (const s of missing) console.log("  missing:", s);
        for (const s of old) console.log("  too many:", s);
      }
    }
}
