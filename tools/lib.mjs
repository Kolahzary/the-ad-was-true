// Shared by every build: where pages go, and the files they would otherwise fetch from the internet.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
export const ROOT = join(import.meta.dirname, ".."),
  DIST = join(ROOT, "dist");
const pkg = (name, file) => join(ROOT, "node_modules", name, file);
const FONTS = {
  "Luckiest Guy": ["luckiest-guy", 400],
  "Baloo 2": ["baloo-2", 600, 800],
  "Bowlby One": ["bowlby-one", 400],
  "Lilita One": ["lilita-one", 400],
  Nunito: ["nunito", 700, 800, 900],
};

/** Writes dist/<name>/index.html, with the font and Three.js links pointing at our own copies in dist/lib. */
export const put = (name, html) => {
  const up = name ? "../" : "",
    page = html
      .replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]*/g, `${up}lib/fonts.css`)
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/g, `${up}lib/three.min.js`)
      .replace(/"(?:\.\.\/)+shared\/between\.js"/g, `"${up}lib/between.js"`);
  const outside = page.match(/<(?:script|link|img)[^>]*(?:src|href)="https?:[^"]*"/);
  if (outside) throw new Error(`${name || "start page"} still loads something from the internet: ${outside[0]}`);
  if (!page.includes(`src="${up}lib/between.js"`))
    throw new Error(`${name || "start page"} does not load shared/between.js`);
  mkdirSync(join(DIST, name), { recursive: true });
  writeFileSync(join(DIST, name, "index.html"), page);
  console.log(name || "start page", Math.round(page.length / 1024) + " KB");
};

/** Empties dist and fills dist/lib: Three.js, shared/between.js, the fonts and all licence texts. */
export const lib = () => {
  const L = join(DIST, "lib");
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(L, { recursive: true });
  if (JSON.parse(readFileSync(pkg("three", "package.json"))).version !== "0.160.0")
    throw new Error("the games need Three.js 0.160.0, later versions have no three.min.js");
  cpSync(pkg("three", "build/three.min.js"), join(L, "three.min.js"));
  cpSync(join(ROOT, "shared/between.js"), join(L, "between.js"));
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
      "Three.js: 3D drawing of Army and gates, Hold the path and King on the wall",
      readFileSync(pkg("three", "LICENSE"), "utf8"),
    ],
    ...Object.entries(FONTS).map(([f, [id]]) => [
      `${f}: font`,
      readFileSync(pkg(`@fontsource/${id}`, "LICENSE"), "utf8"),
    ]),
  ];
  const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  writeFileSync(
    join(DIST, "credits.html"),
    readFileSync(join(ROOT, "site/credits.html"), "utf8")
      .replace("<!--LICENCES-->", () =>
        parts.map(([t, b]) => `<details><summary>${esc(t)}</summary><pre>${esc(b.trim())}</pre></details>`).join("\n"),
      )
      .replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]*/, "lib/fonts.css"),
  );
};
