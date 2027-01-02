// Plays a game with a finger, step by step, and keeps pictures in out/play/. For looking at a game without writing a test.
//   node tools/play.mjs pull-the-pin 360x640 "wait 3" "tap 180 420" shot      after `pnpm build`
//   LIVE=1 node tools/play.mjs pull-the-pin 412x915 "wait 3" shot              the website instead. It never counts as a player
// "start" instead of a game is the start page.
// Steps: wait SECONDS, tap X Y, press WORDS (the button that says so), drag X Y X Y ..., back, text (what the page says), run CODE, shot.
// SLOW=6 slows the processor down six times, like a weak phone, and says how many pictures a second it drew.
import "./no-window.mjs";
import { chromium } from "playwright-core";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { DIST, ROOT } from "./lib.mjs";

const [game, size = "360x640", ...steps] = process.argv.slice(2),
  [width, height] = size.split("x").map(Number),
  out = join(ROOT, "out/play");
if (!game || !(width && height)) throw new Error('like this: node tools/play.mjs pull-the-pin 360x640 "wait 3" shot');
const folder = game === "start" ? "" : `${game}/`;
if (folder && !existsSync(join(ROOT, "games", game))) throw new Error(`there is no game ${game}`);
if (!process.env.LIVE && !existsSync(join(DIST, folder, "index.html")))
  throw new Error(`dist/${folder}index.html is missing: run pnpm build first`);
mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((q, a) => {
  const path = join(DIST, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!path.startsWith(DIST) || !extname(path) || !existsSync(path)) return a.writeHead(404).end();
  a.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const origin = process.env.LIVE
  ? "https://kolahzary.github.io/the-ad-was-true"
  : `http://127.0.0.1:${server.address().port}`;

const browser = await chromium
  .launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
  .catch(() =>
    chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }),
  );
try {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  await context.addInitScript(() => {
    try {
      localStorage["level-results"] = "no";
    } catch {}
    window.drawn = 0;
    const count = () => requestAnimationFrame(count, window.drawn++);
    count();
  });
  const page = await context.newPage(),
    finger = await context.newCDPSession(page);
  page.on("pageerror", (e) => {
    console.log("page error:", e.message);
    process.exitCode = 1;
  });
  if (process.env.SLOW) await finger.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
  await page.goto(`${origin}/${folder}index.html`);
  let shots = 0;
  const touch = (type, ...at) =>
    finger.send("Input.dispatchTouchEvent", { type, touchPoints: at.length ? [{ x: at[0], y: at[1] }] : [] });
  const DO = {
    wait: async (_, secs = 1) => {
      const before = await page.evaluate(() => window.drawn);
      await page.waitForTimeout(secs * 1000);
      if (process.env.SLOW)
        console.log(`${Math.round(((await page.evaluate(() => window.drawn)) - before) / secs)} pictures a second`);
    },
    tap: (_, x, y) => page.touchscreen.tap(x, y),
    press: (words) =>
      page.locator("button:visible, a:visible").filter({ hasText: words }).first().tap({ timeout: 5000 }),
    drag: async (_, x, y, ...rest) => {
      await touch("touchStart", x, y);
      for (let [a, b] = [x, y]; rest.length;) {
        const [c, d] = rest.splice(0, 2);
        for (let i = 1; i <= 10; i++) {
          await touch("touchMove", a + ((c - a) * i) / 10, b + ((d - b) * i) / 10);
          await page.waitForTimeout(16);
        }
        [a, b] = [c, d];
      }
      await touch("touchEnd");
    },
    back: async () => console.log("back:", await page.evaluate(() => window.goBack())),
    text: async () => console.log(await page.evaluate(() => document.body.innerText.trim())),
    run: async (code) => console.log(await page.evaluate(code)),
    shot: async () => {
      const path = join(out, `${game}-${size}-${++shots}.png`);
      await page.screenshot({ path });
      console.log(path);
    },
  };
  for (const step of steps.length ? steps : ["wait 2", "shot"]) {
    const [what, ...rest] = step.split(" ");
    if (!DO[what]) throw new Error(`no step is called ${what}. There are: ${Object.keys(DO).join(", ")}`);
    try {
      await DO[what](rest.join(" "), ...rest.map(Number));
    } catch (e) {
      throw new Error(`"${step}" did not work: ${e.message.split("\n")[0]}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
