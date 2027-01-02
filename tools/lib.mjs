// Shared by every build: where pages go, and the files they would otherwise fetch from the internet.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { withAddress } from "./devices.mjs";
import { FACES } from "./faces.mjs";
import { LANGUAGES, has, basedOn, onlyIn, pagesIn, textsFor } from "./texts.mjs";
export const ROOT = join(import.meta.dirname, ".."),
  DIST = join(ROOT, "dist");
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const pkg = (name, file) => join(ROOT, "node_modules", name, file);
const FONTS = {
  "Luckiest Guy": ["luckiest-guy", 400],
  "Baloo 2": ["baloo-2", 600, 800],
  "Bowlby One": ["bowlby-one", 400],
  "Lilita One": ["lilita-one", 400],
  Nunito: ["nunito", 700, 800, 900],
};

/** The games as the start page lists them. only: the one language a game is made in. */
export const tiles = () => {
  const only = onlyIn();
  return [
    ...readFileSync(join(ROOT, "site/index.html"), "utf8").matchAll(
      /<a class="game" href="([^"/]+)\/index\.html"\s+data-kind="([a-z]+)"[\s\S]*?<h2>([^<]+)<\/h2>\s*<p>([^<]+)<\/p>/g,
    ),
  ].map(([, game, kind, title, text]) => ({
    game,
    kind,
    title,
    text: text.trim().replace(/\s+/g, " "),
    ...(only[game] && { only: only[game] }),
  }));
};

/** What every preview picture shows, as a short word: the tile's name, sentence and picture. The start page's has the first nine pictures. */
export const madeFrom = () => {
  const all = tiles(),
    short = (...parts) => {
      const h = createHash("sha256");
      for (const p of parts) h.update(p).update("\0");
      return h.digest("hex").slice(0, 12);
    },
    picture = (t) => readFileSync(join(ROOT, "site/pictures", `${t.game}.jpg`));
  return Object.fromEntries([
    ["start", short(...all.slice(0, 9).map(picture))],
    ...all.map((t) => [t.game, short(t.title, t.text, picture(t))]),
  ]);
};

/** What WhatsApp, Slack and others show under a link. They only take whole addresses; the pages themselves never load these. */
const SITE = "https://kolahzary.github.io/the-ad-was-true/";
const preview = (name) => {
  const t = name
    ? tiles().find((q) => q.game === name)
    : { title: "The ad was true", text: "You know the ads. These are the games from them, for real." };
  if (!t) throw new Error(`${name} has no tile on the start page`);
  if (!existsSync(join(ROOT, "site/previews", `${name || "start"}.jpg`)))
    throw new Error(`${name || "the start page"} has no preview picture: node tools/previews.mjs makes it`);
  const tags = {
    "og:type": "website",
    "og:site_name": "The ad was true",
    "og:title": t.title,
    "og:description": t.text,
    "og:url": SITE + (name && `${name}/`),
    "og:image": `${SITE}previews/${name || "start"}.jpg`,
    "og:image:width": 1200,
    "og:image:height": 630,
  };
  const quoted = (v) => String(v).replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  return `${Object.entries(tags)
    .map(([k, v]) => `<meta property="${k}" content="${quoted(v)}" />`)
    .join("\n")}\n<meta name="twitter:card" content="summary_large_image" />\n`;
};

/** Writes dist/<name>/index.html, with the font and Three.js links pointing at our own copies in dist/lib. */
export const put = (name, html) => {
  const up = name ? "../" : "",
    page = html
      .replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]*/g, `${up}lib/fonts.css`)
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/g, `${up}lib/three.min.js`)
      .replace(/"(?:\.\.\/)+shared\/between\.js"/g, `"${up}lib/between.js"`)
      .replace("</head>", () => `${preview(name)}</head>`);
  const outside = page.match(/<(?:script|link|img)[^>]*(?:src|href)="https?:[^"]*"/);
  if (outside) throw new Error(`${name || "start page"} still loads something from the internet: ${outside[0]}`);
  if (!page.includes(`src="${up}lib/between.js"`))
    throw new Error(`${name || "start page"} does not load shared/between.js`);
  mkdirSync(join(DIST, name), { recursive: true });
  writeFileSync(join(DIST, name, "index.html"), page);
  console.log(name || "start page", Math.round(page.length / 1024) + " KB");
  if (name) speak(name);
};

/* Letters that our fonts don't have, in the same names, so that no page and no canvas has to ask for another font. Luckiest Guy and the other
   two for titles have neither ş nor ı: there the whole word comes from Baloo 2, or it would look torn. */
const TITLES = ["Luckiest Guy", "Bowlby One", "Lilita One"].map((f) => [f, 400, 800]),
  TEXT = [600, 800].map((w) => ["Baloo 2", w, w]),
  LATIN = "U+0-FF,U+131,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212",
  MORE = "U+100-130,U+132-17F",
  ARABIC = "U+60C-6FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFC";
/* Persian, and the only place that says with which fonts: [name, package, weights in it, size in %]. Everything takes as much height in a line as
   before (`lines`, in hundredths of the size of the letters), so that other letters never move a page up or down */
const PERSIAN = {
    titles: ["Lalezar", "lalezar", [400], 112],
    text: ["Vazirmatn", "vazirmatn", [700, 900], 100],
    lines: [108, 63],
  },
  persian = ([, id, weights, size], faces) => [
    /* light ones from its first weight, heavy ones from its last */
    faces.map(([family, w]) => [family, w, w < 800 ? weights[0] : weights.at(-1)]),
    id,
    "arabic",
    ARABIC,
    `size-adjust:${size}%;ascent-override:${((PERSIAN.lines[0] * 100) / size).toFixed(1)}%;descent-override:${((PERSIAN.lines[1] * 100) / size).toFixed(1)}%;line-gap-override:0%;`,
  ];
const LETTERS = {
  tr: [
    [TITLES, "baloo-2", "latin", LATIN],
    [[...TITLES, ...TEXT], "baloo-2", "latin-ext", MORE],
    [[700, 800, 900].map((w) => ["Nunito", w, w]), "nunito", "latin-ext", MORE],
  ],
  fa: [
    persian(PERSIAN.titles, TITLES),
    persian(PERSIAN.text, [...TEXT, ["Nunito", 700], ["Nunito", 800], ["Nunito", 900]]),
  ],
};
/** dist/lib/languages/<language>/look.css with its fonts: what pages in that language need besides their own styles. */
const looks = () => {
  for (const [l, all] of Object.entries(LETTERS)) {
    const to = join(DIST, "lib/languages", l);
    mkdirSync(to, { recursive: true });
    let css = "";
    for (const [faces, id, part, range, more = ""] of all)
      for (const [family, w, from] of faces) {
        const file = `${id}-${part}-${from}-normal.woff2`;
        cpSync(pkg(`@fontsource/${id}`, `files/${file}`), join(to, file));
        css += `@font-face{font-family:"${family}";font-weight:${w};font-display:swap;src:url(${file}) format("woff2");${more}unicode-range:${range}}\n`;
      }
    writeFileSync(join(to, "look.css"), css + readFileSync(join(ROOT, `shared/texts/${l}.css`), "utf8"));
  }
};
/** What a page says in the other languages: dist/lib/languages/<language>/<page>.js. */
const speak = (page) => {
  for (const [l, name] of Object.entries(LANGUAGES)) {
    if (!has(page, l)) continue;
    const { all, missing } = textsFor(page, l),
      to = join(DIST, "lib/languages", l);
    mkdirSync(to, { recursive: true });
    writeFileSync(join(to, `${page}.js`), `between.texts("${l}",${JSON.stringify(all)});\n`);
    const n = Object.keys(all).length;
    console.log(
      `  ${name}: ${missing.length ? `${missing.length} of ${n + missing.length} sentences are missing` : `all ${n} sentences`}`,
    );
  }
};

/** Builds a game: src/main and all it needs go as one script into its src/page.html, and the styles that most games share
    (shared/page.css) go where a page has SHARED in its own. A game made from another one ("from" in its package.json) has that one's page. `licences` is for a page that shows some. */
export const game = async (name, licences = "") => {
  const dir = join(ROOT, "games", name),
    /* every game brings its own esbuild */
    { build } = createRequire(join(dir, "package.json"))("esbuild");
  const out = await build({
    absWorkingDir: dir,
    entryPoints: ["./src/main"],
    bundle: true,
    define: { FACES: await FACES(name) },
    minify: true,
    format: "iife",
    target: "es2020",
    write: false,
    legalComments: "none",
  });
  const page = readFileSync(join(ROOT, "games", basedOn(name), "src/page.html"), "utf8")
    .replace("/*SHARED*/", () => readFileSync(join(ROOT, "shared/page.css"), "utf8"))
    .replace("/*LICENCES*/", () => esc(licences))
    .replace("/*SCRIPT*/", () => out.outputFiles[0].text.replaceAll("</script", "<\\/script"));
  put(name, page);
};

/** Empties dist and fills dist/lib: Three.js, what the pages share, the fonts and all licence texts. */
export const lib = () => {
  const L = join(DIST, "lib");
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(L, { recursive: true });
  if (JSON.parse(readFileSync(pkg("three", "package.json"))).version !== "0.160.0")
    throw new Error("the games need Three.js 0.160.0, later versions have no three.min.js");
  cpSync(pkg("three", "build/three.min.js"), join(L, "three.min.js"));
  /* more.js is for the start page. The others but ask.js and between.js only inside Telegram, on linked devices and for the results: between.js asks for
     them there */
  for (const f of [
    "again.js",
    "ask.js",
    "between.js",
    "cloud.js",
    "devices.js",
    "letters.js",
    "more.js",
    "progress.js",
    "results.js",
    "step.js",
  ])
    writeFileSync(
      join(L, f),
      withAddress(f)
        .replace("{/*LANGUAGES*/}", () => JSON.stringify(pagesIn()))
        .replace("{/*ONLY*/}", () => JSON.stringify(onlyIn())),
    );
  looks();
  speak("site");
  let css = "";
  for (const [family, [id, ...weights]] of Object.entries(FONTS))
    for (const w of weights) {
      const file = `${id}-latin-${w}-normal.woff2`;
      cpSync(pkg(`@fontsource/${id}`, `files/${file}`), join(L, file));
      css += `@font-face{font-family:"${family}";font-weight:${w};font-display:swap;src:url(${file}) format("woff2")}\n`;
    }
  writeFileSync(join(L, "fonts.css"), css);
  const planck = createRequire(join(ROOT, "games/pull-the-pin/package.json")).resolve("planck"),
    own = readFileSync(join(ROOT, "LICENSE"), "utf8");
  const parts = [
    ["The ad was true", own],
    [
      "Actual Gameplay: rules and levels of Pull the pin, Number tower and Save the dog",
      readFileSync(join(ROOT, "vendor/actual-gameplay/LICENSE"), "utf8"),
    ],
    [
      "Planck.js: physics of Pull the pin and Save the dog",
      readFileSync(join(planck.slice(0, planck.lastIndexOf("planck/") + 7), "LICENSE.txt"), "utf8"),
    ],
    [
      "Three.js: 3D drawing of Army and gates, Hold the path, King on the wall, Evolution run, One more soldier, Mind the gap, The long net and Two down the slide",
      readFileSync(pkg("three", "LICENSE"), "utf8"),
    ],
    ...[...Object.entries(FONTS), ...[PERSIAN.titles, PERSIAN.text].map(([f, id]) => [f, [id]])].map(([f, [id]]) => [
      `${f}: font`,
      readFileSync(pkg(`@fontsource/${id}`, "LICENSE"), "utf8"),
    ]),
  ];
  writeFileSync(
    join(DIST, "credits.html"),
    readFileSync(join(ROOT, "site/credits.html"), "utf8")
      .replace("<!--LICENCES-->", () =>
        parts.map(([t, b]) => `<details><summary>${esc(t)}</summary><pre>${esc(b.trim())}</pre></details>`).join("\n"),
      )
      .replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]*/, "lib/fonts.css"),
  );
};
