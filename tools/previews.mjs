// The pictures that WhatsApp, Slack and others show under a link: site/previews/<game>.jpg and start.jpg, 1200x630.
// Made from the tiles on the start page. Run it after adding a game or changing a tile, and commit the result:
//   pnpm build && node tools/previews.mjs
// previews-made.json says what they were made from, so shared/test.mjs notices when a tile has changed since.
import "./no-window.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { DIST, ROOT, madeFrom, tiles } from "./lib.mjs";
import { onlyIn } from "./texts.mjs";

const out = join(ROOT, "site/previews"),
  all = tiles(),
  site = pathToFileURL(DIST);
const STYLE = `<link rel="stylesheet" href="${site}/lib/fonts.css"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;display:grid;grid-template-columns:570px 630px;background:#ffc928;color:#23123b;font:800 34px/1.25 "Baloo 2";overflow:hidden}
  div{align-self:center;display:flex;flex-direction:column;justify-content:center;padding:0 44px 0 56px}
  h1{font:400 104px/.92 "Luckiest Guy";text-wrap:balance}
  p{margin-top:26px;text-wrap:pretty}
  span{font:400 34px/1 "Luckiest Guy";background:#23123b;color:#ffc928;border-radius:14px;padding:14px 18px 8px;align-self:start;margin-bottom:34px}
  img{display:block;width:100%;height:100%;object-fit:cover}
  main{border-left:12px solid #23123b;height:630px}
  .all{display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:8px;background:#23123b}.all img{min-height:0}
</style>`;
/* the name of a game that is made in one language ("only") needs the letters of that language. All others stay as they are */
const only = onlyIn(),
  letters = (game) => (only[game] ? `<link rel="stylesheet" href="${site}/lib/languages/${only[game]}/look.css">` : "");
const picture = (game) => `<img src="${site}/pictures/${game}.jpg">`;

mkdirSync(out, { recursive: true });
const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" })),
  page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const make = async (name, html) => {
  await page.goto(`${site}/credits.html`);
  await page.setContent(STYLE + html);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  /* a long name gets smaller until everything fits */
  await page.evaluate(() => {
    const box = document.querySelector("div"),
      name = document.querySelector("h1"),
      over = () => box.scrollHeight > 570 || name.scrollWidth > name.clientWidth;
    for (let size = 104; size > 50 && over(); size -= 2) name.style.fontSize = `${size}px`;
  });
  await page.screenshot({ path: join(out, `${name}.jpg`), type: "jpeg", quality: 84 });
};
for (const t of all)
  await make(
    t.game,
    `${letters(t.game)}<div><span>The ad was true</span><h1 dir="auto">${t.title}</h1><p dir="auto">${t.text}</p></div><main>${picture(t.game)}</main>`,
  );
await make(
  "start",
  `<div><h1>The ad was true</h1><p>You know the ads. These are the games from them, for real.</p></div><main class="all">${all
    .slice(0, 9)
    .map((t) => picture(t.game))
    .join("")}</main>`,
);
await browser.close();
writeFileSync(join(import.meta.dirname, "previews-made.json"), `${JSON.stringify(madeFrom(), null, 2)}\n`);
console.log(`${all.length + 1} previews`);
