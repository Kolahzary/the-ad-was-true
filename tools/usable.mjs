// Looks for what makes a page hard to use: letters too pale to read, buttons without a name for people who can't see them, a wrong language.
//   pnpm build && node tools/usable.mjs            every page, in English
//   node tools/usable.mjs start save-the-dog       only these. "start", "settings" and "credits" are the pages that are no game
//   IN=fa node tools/usable.mjs                    in another language
//   ALL=out/usable.json node tools/usable.mjs      also writes down every single place, and what nobody but a person can judge
// It opens a page, skips the pretend ad, starts a level and pauses it, and looks each time. It doesn't see what is drawn on a canvas, only what stands over it.
import "./no-window.mjs";
import { chromium } from "playwright-core";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import http from "node:http";
import { availableParallelism } from "node:os";
import { dirname, extname, join } from "node:path";
import { createRequire } from "node:module";
import { DIST, ROOT } from "./lib.mjs";

const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8"),
  GAMES = readdirSync(join(ROOT, "games")),
  OTHERS = { start: "index.html", settings: "settings.html", credits: "credits.html" },
  only = process.argv.slice(2),
  names = only.length ? only : [...Object.keys(OTHERS), ...GAMES],
  language = process.env.IN ?? "en",
  file = (name) => OTHERS[name] ?? `${name}/index.html`;
for (const n of names)
  if (!existsSync(join(DIST, file(n)))) throw new Error(`dist/${file(n)} is missing: run pnpm build first`);

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};
const server = http.createServer((q, a) => {
  const path = join(DIST, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!path.startsWith(DIST) || !extname(path) || !existsSync(path)) return a.writeHead(404).end();
  a.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const origin = `http://127.0.0.1:${server.address().port}`,
  args = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  browser = await chromium.launch({ args }).catch(() => chromium.launch({ args, channel: "chrome" }));

if (process.env.ALL) mkdirSync(dirname(process.env.ALL), { recursive: true });
const found = [],
  unsure = [],
  seen = [],
  stuck = [];
/** What is wrong on the page as it is now. Cards that are still coming in are first put where they will stand. */
const look = async (page, name, moment) => {
  const r = await page.evaluate(async () => {
    for (const a of document.getAnimations())
      try {
        a.finish();
      } catch {
        /* one that never ends stays as it is */
      }
    return await axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
      /* region wants every word inside a header, a main part or a footer: that says nothing about a game */
      rules: { "target-size": { enabled: true }, region: { enabled: false } },
      resultTypes: ["violations", "incomplete"],
    });
  });
  seen.push(`${name} ${moment}`);
  for (const [list, to] of [
    [r.violations, found],
    [r.incomplete, unsure],
  ])
    for (const v of list)
      for (const n of v.nodes)
        to.push({
          page: name,
          moment,
          rule: v.id,
          impact: n.impact ?? v.impact,
          help: v.help,
          where: n.target.join(" "),
          html: n.html.slice(0, 200),
          why: [...n.any, ...n.all, ...n.none].map((c) => c.message).join("; "),
          data: n.any[0]?.data ?? null,
        });
};
const visit = async (name) => {
  const start = performance.now();
  const context = await browser.newContext({
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    try {
      localStorage["level-results"] = "no";
    } catch {}
    /* few pictures a second, and the next one only when the browser is through with the last: nobody watches, and drawing in 3D without a
       graphics card takes the whole computer. The same as in browser.mjs */
    let n = 0;
    const waiting = new Map(),
      real = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => {
      const i = ++n;
      waiting.set(
        i,
        setTimeout(() => real(() => waiting.delete(i) && f(performance.now())), 300),
      );
      return i;
    };
    window.cancelAnimationFrame = (i) => {
      clearTimeout(waiting.get(i));
      waiting.delete(i);
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  let moment = "opened";
  try {
    await page.goto(`${origin}/${file(name)}?language=${language}`);
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.waitForTimeout(1200);
    await page.evaluate(AXE);
    await look(page, name, moment);
    if (!OTHERS[name]) {
      if (await page.locator("#skip").isVisible()) {
        moment = "after the ad";
        await page.click("#skip");
        await page.waitForTimeout(900);
        await look(page, name, moment);
      }
      moment = "in a level";
      if (name === "picnic-panic") {
        /* no menu here: the first wave comes when something is built, as in browser.mjs */
        await page.waitForFunction(() => window.picnic);
        if (await page.locator("#pGo").isVisible()) await page.click("#pGo");
        await page.evaluate(() => picnic.build("ketchup", picnic.G.tw.indexOf(null)));
        if (await page.locator("#next").isVisible()) await page.click("#next");
      }
      await page.waitForFunction(
        (g) => {
          if (JSON.parse(localStorage.lastGame ?? "null")?.game === g) return true;
          [...document.querySelectorAll(".go")].find((b) => b.offsetParent && !b.dataset.all)?.click();
          return false;
        },
        name,
        { polling: 400 },
      );
      await page.waitForTimeout(800);
      await look(page, name, moment);
      moment = "paused";
      if (await page.evaluate(() => window.goBack?.())) {
        await page.waitForTimeout(600);
        await look(page, name, moment);
      } else stuck.push(`${name}: Back doesn't pause`);
    }
  } catch (e) {
    stuck.push(`${name}, ${moment}: ${e.message.split("\n")[0]}`);
    if (process.env.ALL)
      await page.screenshot({ path: join(dirname(process.env.ALL), `stuck-${name}-${language}.png`) }).catch(() => {});
  }
  await context.close();
  if (process.env.TIMES) console.log(`${Math.round((performance.now() - start) / 100) / 10} s ${name}`);
};
const queue = [...names];
try {
  await Promise.all(
    Array.from(
      { length: Math.max(1, Math.min(+(process.env.AT_ONCE ?? 6), availableParallelism() >> 1)) },
      async () => {
        while (queue.length) await visit(queue.shift());
      },
    ),
  );
} finally {
  await browser.close();
  server.close();
}

const rules = Map.groupBy(found, (f) => f.rule);
for (const [rule, all] of [...rules].sort((a, b) => b[1].length - a[1].length)) {
  const pages = new Set(all.map((f) => f.page));
  console.log(`${rule} (${all[0].impact}): ${all.length} places on ${pages.size} pages. ${all[0].help}`);
}
console.log(
  `${seen.length} looks at ${names.length} pages in ${language}: ${found.length} places, ${unsure.length} that only a person can judge`,
);
for (const s of stuck) console.log("not looked at:", s);
if (process.env.ALL) {
  writeFileSync(process.env.ALL, JSON.stringify({ found, unsure, seen, stuck }, null, 1));
}
if (found.length || stuck.length) process.exitCode = 1;
