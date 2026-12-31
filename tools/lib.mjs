// Shared by every build: where pages go, and the files they would otherwise fetch from the internet.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { withAddress } from "./devices.mjs";
import { FACES } from "./faces.mjs";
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

/** The games as the start page lists them. */
export const tiles = () =>
  [
    ...readFileSync(join(ROOT, "site/index.html"), "utf8").matchAll(
      /<a class="game" href="([^"/]+)\/index\.html"\s+data-kind="([a-z]+)"[\s\S]*?<h2>([^<]+)<\/h2>\s*<p>([^<]+)<\/p>/g,
    ),
  ].map(([, game, kind, title, text]) => ({ game, kind, title, text: text.trim().replace(/\s+/g, " ") }));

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
};

/** Builds a game: src/main and all it needs go as one script into its src/page.html, and the styles that most games share
    (shared/page.css) go where a page has SHARED in its own. `licences` is for a page that shows some. */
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
  const page = readFileSync(join(dir, "src/page.html"), "utf8")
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
  /* all but the first two only inside Telegram, on linked devices and for the results, between.js asks for them there */
  for (const f of [
    "ask.js",
    "between.js",
    "cloud.js",
    "devices.js",
    "letters.js",
    "progress.js",
    "results.js",
    "step.js",
  ])
    writeFileSync(join(L, f), withAddress(f));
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
      "Three.js: 3D drawing of Army and gates, Hold the path, King on the wall, Evolution run and One more soldier",
      readFileSync(pkg("three", "LICENSE"), "utf8"),
    ],
    ...Object.entries(FONTS).map(([f, [id]]) => [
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
