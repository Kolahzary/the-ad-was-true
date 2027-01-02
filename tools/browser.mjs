// Opens the start page and every game in a real browser, on a small and a normal phone, and starts a level in each.
// Fails on any page error, on a missing file, and on anything loaded from another website.
//   pnpm build && pnpm browser                 everything
//   pnpm browser save-the-dog picnic-panic     only these games
//   VISIT="small fires" pnpm browser freezing-town   only the visits with these words in their name. TIMES=1 shows the names
//   PICTURES=out/look pnpm browser             also keeps a picture of every step
//   SIZES=800x1180 pnpm browser                another screen, here a tablet
// Uses the browser Playwright knows (pnpm exec playwright-core install --only-shell chromium), or else the Chrome on this computer.
import "./no-window.mjs";
import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import http from "node:http";
import { availableParallelism } from "node:os";
import { extname, join } from "node:path";
import { LEVELS, SETS, facesOf } from "./faces.mjs";
import { DIST, ROOT } from "./lib.mjs";
import { released } from "./released.mjs";
import { spoken } from "./spoken.mjs";
import { onlyIn } from "./texts.mjs";
import { flow, flows } from "../telegram/flows.mjs";
import { telegram } from "../telegram/pretend.mjs";
import { make } from "../devices/here.mjs";
import { make as takesResults } from "../results/here.mjs";
import { collect, pack, unpack } from "../shared/progress.js";

const SIZES = (process.env.SIZES ?? "360x640 412x915").split(" ").map((s) => s.split("x").map(Number));
const ALL = readdirSync(join(ROOT, "games")),
  only = process.argv.slice(2),
  games = only.length ? only : ALL;
for (const g of games)
  if (!existsSync(join(DIST, g, "index.html"))) throw new Error(`dist/${g} is missing: run pnpm build first`);
const saves = JSON.parse(readFileSync(join(ROOT, "shared/saves.json"), "utf8"));
const stored = Object.fromEntries(
  Object.entries(saves.saves).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]),
);
/* drawn with Three.js: without a graphics card that is slow, so these get very few frames */
const slow = (g) => readFileSync(join(DIST, g, "index.html"), "utf8").includes("lib/three.min.js");
/* PART=1/4 to 4/4 on four machines are together the same as without it: every fourth visit, of the heavy ones and of the light ones */
const [part, parts] =
  /^([1-9])\/([1-9])$/
    .exec(process.env.PART ?? "1/1")
    ?.slice(1)
    .map(Number) ?? [];
if (!(part <= parts)) throw new Error(`PART is something like 1/3, not ${process.env.PART}`);
const mine = (list) => list.filter((_, i) => i % parts === part - 1);
const pictures = process.env.PICTURES;
if (pictures) mkdirSync(pictures, { recursive: true });

/* ---------- the website, under a folder like the real one ---------- */
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
};
const SITE = "/the-ad-was-true/";
/* the copy for offline is tried on its own, on a website that can go away or change */
let gone = false,
  other = {};
/* the pages of the last released version, beside the website: they see the same saves. Fetched when a visit asks for them */
const RELEASED = "/released/";
let older = null;
const lastVersion = () => (older ??= released());
const answer = async (req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  if (pathname.startsWith(RELEASED)) {
    const was = (await lastVersion()).read(decodeURIComponent(pathname.slice(RELEASED.length)));
    if (!was) return void res.writeHead(404).end();
    return void res.writeHead(200, { "content-type": TYPES[extname(pathname)] ?? "application/octet-stream" }).end(was);
  }
  const file = join(DIST, decodeURIComponent(pathname.slice(SITE.length)), pathname.endsWith("/") ? "index.html" : "");
  /* Chrome asks every server for this one by itself, outside the folder that is ours */
  if (pathname === "/favicon.ico") return void res.writeHead(204).end();
  if (!pathname.startsWith(SITE) || !file.startsWith(DIST) || !existsSync(file)) return void res.writeHead(404).end();
  res
    .writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" })
    .end(readFileSync(file));
};
const server = http.createServer(answer);
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const origin = `http://127.0.0.1:${server.address().port}`,
  home = origin + SITE + "index.html";

/* ---------- the browser ---------- */
const launch = (args) => chromium.launch({ args }).catch(() => chromium.launch({ args, channel: "chrome" }));
const bad = [];

const none = () => false,
  /** The bot, asked whether it writes when there is something new. Only pages inside the pretend Telegram may do that. */
  NEWS = "https://the-ad-was-true-bot.sasuke.workers.dev/news",
  dressed = new WeakSet();
/** One visitor with their own storage. go(page, check, look) does the visit. may(request): it may leave the website. */
const wanted = process.env.VISIT ?? "";
let left = 0;
const visit = async (browser, name, [width, height], few, go, may = none) => {
  if (!name.includes(wanted)) return void left++;
  const start = performance.now(),
    who = `${name} ${width}x${height}`,
    say = (...t) => bad.push(`${who}: ${t.join(" ")}`);
  const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    }),
    page = await context.newPage();
  page.setDefaultTimeout(40000);
  /* fewer frames than a phone, or the test spends all its time drawing. The games have to cope with that anyway */
  /* few: true for a 3D game, or the time between two frames. With many clicks on cards 300 ms is not enough on two slow processors: frames
     pile up, and a click waits for all of them. That is also why a 3D game gets its next frame only when the browser is through with the one
     before, like on a phone: on a slow processor a timer alone asks for more and more of them */
  await page.addInitScript(
    ([pause, turn]) => {
      let n = 0;
      const waiting = new Map(),
        real = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => {
        const i = ++n,
          go = () => {
            if (waiting.delete(i)) f(performance.now());
          };
        waiting.set(
          i,
          setTimeout(() => (turn ? real(go) : go()), pause),
        );
        return i;
      };
      window.cancelAnimationFrame = (i) => {
        clearTimeout(waiting.get(i));
        waiting.delete(i);
      };
    },
    [few === true ? 300 : few || 50, !!few],
  );
  page.on("pageerror", (e) => say("page error:", e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.location().url !== NEWS && !(may !== none && m.text().includes("ERR_FAILED")))
      say("console:", m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url() !== NEWS) say("missing file:", r.url());
  });
  page.on("request", (r) => {
    if (!few && !go.unseen && r.url().endsWith("/lib/three.min.js"))
      say("draws a 3D game, so it has to be one of the few heavy visits, or unseen:", page.url());
    if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url()) && !may(r))
      if (r.url() !== NEWS || !dressed.has(context)) say("loads from elsewhere:", r.url());
  });
  const check = (yes, ...t) => {
    if (!yes) say(...t);
  };
  const look = async (step) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(wide <= 0, step, "is", wide, "px wider than the screen");
    /* for whoever hears the page: a card without a title is only "dialog" to them */
    const nameless = await page.evaluate(() =>
      [...document.querySelectorAll('[role="dialog"]')]
        .filter((c) => c.offsetParent || c.getClientRects().length)
        .filter((c) => {
          const title = document.getElementById(c.getAttribute("aria-labelledby"));
          return !(c.getAttribute("aria-label") || (c.contains(title) && title.textContent.trim()));
        })
        .map((c) => c.textContent.trim().replace(/\s+/g, " ").slice(0, 60)),
    );
    /* the released pages are as they are, and the cards of 1.20 had none. Today's have one, also in the visits that open both */
    const old = new URL(page.url()).pathname.startsWith(RELEASED);
    check(old || !nameless.length, step, "has a card without a title:", nameless.join(" | "));
    if (pictures) await page.screenshot({ path: join(pictures, `${width}-${name.replaceAll(" ", "-")}-${step}.png`) });
  };
  try {
    await go(page, check, look);
  } catch (e) {
    say(e.message.split("\n")[0]);
    if (pictures)
      await page
        .screenshot({ path: join(pictures, `${width}-${name.replaceAll(" ", "-")}-stuck.png`) })
        .catch(() => {});
  }
  await context.close();
  if (process.env.TIMES) console.log(`${Math.round((performance.now() - start) / 100) / 10} s ${who}`);
};

/* ---------- what to do in every game ---------- */
/* these three save nothing before the first level or wave is over */
const LATER = ["army-and-gates", "king-on-the-wall", "picnic-panic"];
/** What a game saved, without what one started level may change. */
const progress = (page, game) =>
  page.evaluate((k) => {
    const { tries, last, map, night, coins, ...rest } = JSON.parse(localStorage[k] ?? "null") ?? {};
    return JSON.stringify(rest);
  }, saves.keys[game]);
const last = (page) => page.evaluate(() => JSON.parse(localStorage.lastGame ?? "null")?.game);
/** Press the big button until a level runs: "Your turn", a menu, and cards that explain something new all have one. */
const play = async (page, game) => {
  if (game === "picnic-panic") {
    /* no menu here: the first wave comes when something is built, later ones wait for the button */
    await page.waitForFunction(() => window.picnic);
    if (await page.locator("#pGo").isVisible()) await page.click("#pGo");
    await page.evaluate(() => {
      const i = picnic.G.tw.indexOf(null);
      picnic.build("ketchup", i);
    });
    if (await page.locator("#next").isVisible()) await page.click("#next");
  }
  await page.waitForFunction(
    (g) => {
      if (JSON.parse(localStorage.lastGame ?? "null")?.game === g) return true;
      [...document.querySelectorAll(".go")].find((b) => b.offsetParent && !b.dataset.all)?.click();
      return false;
    },
    game,
    { polling: 300 },
  );
  await page.evaluate(() => document.getElementById("ok")?.click());
  await page.waitForTimeout(500);
};
/** The way to tell us that something is broken: on the pause card or at the end of the list, with the game in it. See shared/ask.js. */
const asks = async (page, game, check) => {
  /* the list is a page of its own there */
  const apart = game === "evolution-run" && (await page.isVisible("#list"));
  if (apart) await page.click("#list");
  await soon(page, check, "there is no way to say that something is broken", () =>
    page.evaluate(
      (game) =>
        [...document.querySelectorAll('a[href*="start=bug-"]')].some(
          (a) =>
            a.offsetParent && a.offsetHeight >= 44 && new RegExp(`start=bug-${game}_[\\w-]*_w\\d{8}$`).test(a.href),
        ),
      game,
    ),
  );
  /* wishes for more levels stand at the end of the list, only in games that have levels */
  if (await page.locator("#chapters:visible").count())
    check(await page.isVisible(`a[href$="start=more-${game}"]`), "the list has no wish for more levels");
  if (apart) await page.click("#back");
};
/** "More levels, please!" stands on the card after a win, not on the one of a morning in the middle of the town, also not after a way back. */
const wishAtTheEnd = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-plague-doctor/index.html`);
  await page.waitForFunction(() => window.doctor?.mode);
  const { save, levels } = (await (await fetch(`${origin}${SITE}lib/levels.json`)).json())["the-plague-doctor"],
    ids = levels.map(([id]) => id);
  await page.evaluate(
    ([key, ids]) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          ...JSON.parse(localStorage.getItem(key)),
          done: Object.fromEntries(ids.map((k) => [k, 1])),
        }),
      ),
    [save, ids],
  );
  await page.reload();
  await page.waitForFunction(() => window.doctor?.mode);
  await page.evaluate((id) => doctor.start(id, true), ids.at(-1));
  /* a finger that does something, as everybody's does */
  await page.mouse.click(3, 3);
  const until = (mode) =>
      page.evaluate((mode) => {
        const give = document.getElementById("give");
        for (let n = 0; n < 300 && doctor.mode !== mode; n++) {
          if (doctor.mode === "night") (give.dataset.end ? give : document.getElementById("moon")).click();
          else if (doctor.mode === "day") document.getElementById("evening").click();
          doctor.tick(0.1);
        }
        return doctor.mode;
      }, mode),
    wish = () => page.locator('#card a[href*="start=more-"]').count();
  check((await until("dawn")) === "dawn", "no morning comes");
  await page.waitForTimeout(200);
  check(!(await wish()), "a morning asks for more levels");
  await look("morning");
  await page.click("#card .go");
  await page.evaluate(() => {
    if (doctor.mode === "day") document.getElementById("evening").click();
    /* in the morning the ship is here */
    doctor.state.night = doctor.town.nights - 1;
  });
  check((await until("end")) === "end" && (await page.evaluate(() => doctor.state.won)), "the town is not won");
  await page.waitForTimeout(200);
  check((await wish()) === 1, "the card after the last town has no wish for more levels");
  await look("won");
  const back = page.locator("#card [data-back]").first();
  if (!(await back.count())) return check(false, "the card has no way back");
  await back.click();
  check((await until("dawn")) === "dawn", "no morning comes after a way back");
  await page.waitForTimeout(200);
  check(!(await wish()), "after a way back a morning asks for more levels");
};
/** "Back to" a station stands on the card only where the way from there can still bring one more star. */
const backToAStation = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-last-train/index.html`);
  await page.waitForFunction(() => window.train?.levels);
  for (const [name, before, after, there] of [
    ["everybody is here", 0, 0, false],
    ["left behind after the station", 0, 1, true],
    ["left behind before the station", 1, 0, false],
    ["before and after", 1, 1, false],
  ]) {
    const station = await page.evaluate(
      ([before, after]) => {
        const leave = () => train.state.left.push(train.state.people.pop().id),
          at = train.levels.find((l) => l.line.some((t) => t.what === "station"));
        train.go(at.id);
        /* what is new on this journey */
        for (let n = 0; n < 9 && train.mode === "info"; n++) document.querySelector("#card .go").click();
        train.state.waits = [];
        if (before) leave();
        train.state.x = at.line.find((t) => t.what === "station").at - 1;
        for (let n = 0; n < 400 && train.mode !== "station"; n++) {
          train.state.speed = 5;
          train.tick(0.05);
        }
        const was = train.mode;
        document.querySelector("#card .gift")?.click();
        if (after) leave();
        train.state.over = "sea";
        for (let n = 0; n < 100 && train.mode !== "over"; n++) train.tick(0.05);
        return [was, train.mode, train.state.left.length].join();
      },
      [before, after],
    );
    check(station === `station,over,${before + after}`, name, "didn't get that far:", station);
    check((await page.locator("#bk").count()) === +there, `${name}: a way back is ${there ? "missing" : "offered"}`);
    await look(name);
  }
};
/** Save the dog: however the last line ends, whoever uses up the pot is told so. */
const emptyPot = async (page, check, look) => {
  await page.goto(`${origin}${SITE}save-the-dog/index.html`);
  await page.waitForFunction(() => window.dogs?.mode);
  const [empty, silent] = await page.evaluate(() => {
    let seed = 7;
    const any = (a, b) => a + (b - a) * ((seed = (seed * 48271) % 2147483647) / 2147483647),
      cv = document.getElementById("cv"),
      tip = document.getElementById("tip"),
      send = (kind, clientX, clientY) =>
        cv.dispatchEvent(new PointerEvent(`pointer${kind}`, { clientX, clientY, pointerId: 1, bubbles: true }));
    let empty = 0,
      silent = 0;
    for (let n = 0; n < 200; n++) {
      dogs.go(dogs.ORDER[n % 40]);
      tip.textContent = "";
      let x = any(0.2, 0.8) * innerWidth,
        y = any(0.3, 0.7) * innerHeight;
      send("down", x, y);
      for (let k = 0; k < 400 && dogs.sim.inkLeft >= 0.01; k++) {
        x = Math.min(innerWidth * 0.9, Math.max(innerWidth * 0.1, x + any(-40, 40)));
        y = Math.min(innerHeight * 0.75, Math.max(innerHeight * 0.25, y + any(-40, 40)));
        send("move", x, y);
      }
      if (dogs.sim.inkLeft < 0.01) {
        empty++;
        if (!/mpty/.test(tip.textContent)) silent++;
      }
      send("up", x, y);
    }
    return [empty, silent];
  });
  check(empty > 100, "only", empty, "lines used up the pot");
  check(!silent, silent, "of", empty, "lines used up the pot and nobody said so");
  await look("empty");
};
/** Hold the path: whoever lost without a barracks is told to build one, and only they. */
const noBarracks = async (page, check, look) => {
  await page.goto(`${origin}${SITE}hold-the-path/index.html`);
  await page.waitForFunction(() => window.hold?.g);
  for (const built of [false, true]) {
    await page.evaluate((built) => {
      hold.play(0);
      hold.skipIntro();
      if (built) hold.g.sites.find((s) => s.open && !s.level).type = "barracks";
      if (built) hold.g.sites.find((s) => s.type === "barracks").level = 1;
      hold.g.over = "lose";
    }, built);
    await page.waitForSelector("#re:visible");
    const says = await page.textContent("#card");
    check(says.includes("There was no barracks") === !built, built ? "with one" : "without one", "the card says", says);
    await look(built ? "with a barracks" : "without a barracks");
  }
};
/** Hold the path: the islands without gold and with iron gates say what is different there, and a card says what was missing. */
const ironGate = async (page, check, look) => {
  await page.goto(`${origin}${SITE}hold-the-path/index.html`);
  await page.waitForFunction(() => window.hold?.g);
  /* somebody had finished all ten */
  await page.evaluate((ids) => {
    localStorage.holdpath = JSON.stringify({ stars: Object.fromEntries(ids.map((id) => [id, 3])), tries: {}, map: 9 });
  }, "snow meadow desert swamp lava blossom autumn stone night storm".split(" "));
  await page.reload();
  await page.waitForFunction(() => window.hold?.mode === "ad" || window.hold?.mode === "menu");
  await page.evaluate(() => hold.menu());
  const total = await page.textContent("#total");
  check(total.includes("3 new islands are waiting!"), "the menu says", total);
  check((await page.textContent("#go")).includes("Poor orcs"), "the first new island is not offered");
  check(await page.locator('[data-m="10"]').isEnabled(), "the first new island is closed");
  await look("menu");
  await page.locator('[data-m="10"]').scrollIntoViewIfNeeded();
  await look("tiles");
  const start = (i) =>
      page.evaluate((i) => {
        hold.play(i);
        hold.skipIntro();
        hold.g.raid.cd = hold.g.wave.cd = 1e9;
      }, i),
    /* time passes in steps of the game, and what happened is told at once */
    pass = (s) =>
      page.evaluate((s) => {
        for (let i = 0; i < s * 60; i++) hold.g.step();
      }, s),
    shows = (id, what) =>
      page
        .waitForFunction(([id, what]) => document.getElementById(id).textContent.includes(what), [id, what], {
          timeout: 15000,
        })
        .catch(async () => check(false, id, "says", await page.textContent(`#${id}`), "and not", what)),
    lose = async (what, set) => {
      await page.evaluate(set);
      await page.evaluate(() => (hold.g.over = "lose"));
      await page.waitForSelector("#re:visible");
      const says = await page.textContent("#card");
      check(says.includes(what), "the card says", says, "and not", what);
    };
  const barracks = () => (hold.g.sites.find((s) => s.type === "barracks").level = 1);
  await start(10);
  await shows("tip", "These orcs carry no gold");
  await look("poor orcs");
  await page.evaluate(() => {
    hold.g.coins.length = 0;
    hold.g.purse = 0;
  });
  await pass(5);
  await shows("news", "All the gold is used up");
  /* nothing to pay for since long ago: a way to start over stands on the page, free of everything else */
  const anew = page.locator("#anew");
  check(!(await anew.isVisible()), "a new start is offered at once");
  /* the last second in steps of the game: a busy computer draws so few pictures that it would take long */
  await page.evaluate(() => (hold.g.dry = 129));
  await pass(1.5);
  await anew.waitFor({ timeout: 15000 });
  await look("start over");
  const clear = await page.evaluate(() => {
    const r = document.getElementById("anew").getBoundingClientRect(),
      over = ["news", "pause", "coins", "fort", "tip"].filter((id) => {
        const q = document.getElementById(id).getBoundingClientRect();
        return q.width && q.height && q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom;
      });
    return { over, high: r.height, out: r.left < 0 || r.right > innerWidth };
  });
  check(!clear.over.length && clear.high >= 44 && !clear.out, "the button to start over:", JSON.stringify(clear));
  await anew.tap();
  await page.waitForFunction(() => hold.g.t < 5 && !hold.g.dry && hold.g.coins.length > 20);
  check(!(await anew.isVisible()), "after a new start it is still offered");
  await start(10);
  await page.evaluate(() => {
    hold.g.coins.length = 0;
    hold.g.purse = 0;
  });
  await pass(5);
  await lose("Barracks and cannons first", barracks);
  await look("no gold left");
  await start(11);
  await shows("tip", "Only powder opens an iron gate");
  await shows("fortN", "Iron gate");
  await page.evaluate(() => {
    const { g } = hold,
      s = g.sites.find((s) => s.type === "cart");
    Object.assign(g.hero, { x: s.x, y: s.y });
    g.purse = 150;
  });
  await page.waitForFunction(() => hold.g.cart, null, { timeout: 15000 });
  await shows("tip", "Walk beside the powder cart to push it");
  await look("cart");
  const from = await page.evaluate(() => {
    const { g } = hold;
    g.units = [];
    Object.assign(g.hero, { x: g.cart.x + 0.9, y: g.cart.y + 0.9 });
    return g.cart.s;
  });
  await page.waitForFunction((from) => hold.g.cart.s > from + 0.2, from, { timeout: 15000 });
  await look("pushing");
  await page.evaluate(() => {
    hold.g.foe("brute", hold.g.cart.s + 1).hp = 1e6;
    hold.g.hero.hp = 1e6;
  });
  await shows("tip", "Orcs are in the way of the cart");
  await look("in the way");
  await page.evaluate(() => (hold.g.cart.hp = 0));
  await shows("news", "The cart blew up too early!");
  await lose("push it behind them", barracks);
  await look("blown up");
  await start(11);
  await lose("Pay for it, and push it", barracks);
  /* all the way to the gate */
  await start(11);
  await page.evaluate(() => {
    const { g } = hold,
      s = g.sites.find((s) => s.type === "cart");
    Object.assign(g.hero, { x: s.x, y: s.y });
    g.purse = 150;
    while (!g.cart) g.step();
    g.cart.s = g.forts[0].s - 4.5;
    g.step();
    Object.assign(g.hero, { x: g.cart.x + 1, y: g.cart.y + 0.5 });
  });
  await page.waitForTimeout(700);
  await look("gate");
  await page.evaluate(() => {
    const { g } = hold;
    while (g.cart && g.t < 200) {
      g.units = [];
      Object.assign(g.hero, { x: g.cart.x + 1, y: g.cart.y });
      g.step();
    }
  });
  check(await page.evaluate(() => hold.g.front === 1), "the cart does not open the gate");
  await shows("news", "Fort destroyed!");
  await look("open");
  await start(12);
  await shows("tip", "Save enough for the cart");
  await lose("save for the cart", barracks);
  await look("last powder");
  /* only the last island ends the game */
  for (const [i, title] of [
    [9, "The path is yours"],
    [10, "The path is yours"],
    [11, "The path is yours"],
    [12, "You beat the ad!"],
  ]) {
    await start(i);
    await page.evaluate(() => (hold.g.over = "win"));
    await page.waitForSelector("#re:visible");
    check((await page.textContent("#card")).includes(title), "island", i + 1, "ends without", title);
  }
  await page.evaluate(() => hold.menu());
  check(!(await page.textContent("#total")).includes("waiting"), "islands wait although the last one is won");
  check((await page.textContent("#go")).includes("The last powder"), "the island played last is not offered again");
  /* a version with ten islands looks the number up in its own list, and had no menu with a bigger one */
  const kept = await page.evaluate(() => JSON.parse(localStorage.holdpath).map);
  check(kept <= 9, "an older version would not find island", kept + 1);
};
/** Whole cakes only: also after Today's counter the card says how many plates are enough for one more star. */
const fewerPlates = async (page, check, look) => {
  await page.goto(`${origin}${SITE}whole-cakes-only/index.html`);
  await page.waitForFunction(() => window.cakes?.mode);
  for (const [n, says] of [
    [2, "For two stars at most"],
    [1, "For three stars at most"],
    [0, "It hardly goes with fewer."],
  ]) {
    const par = await page.evaluate((n) => {
      cakes.start("today", true);
      const [a, b] = cakes.day.par;
      cakes.state.used = [a, b, b + 1][n];
      cakes.state.over = "done";
      for (let k = 0; k < 60 && !document.querySelector("#card:not([hidden]) #ag"); k++) cakes.tick(0.1);
      return [a, b][n - 1] ?? "";
    }, n);
    const card = await page.textContent("#card");
    check(card.includes(says) && card.includes(`${par}`), `"${says} ${par}" is missing:`, card);
    await look(`today ${3 - n}`);
  }
};
/** All games is in the menu or on the pause card, wherever Back leads. Then the start page has to know this game. */
const leave = async (page, game, check, look) => {
  for (let i = 0; i < 2 && !(await page.locator("[data-all]:visible").count()); i++) {
    check(await page.evaluate(() => window.goBack()), "Back does nothing in a level");
    await page.waitForTimeout(600);
  }
  await look("back");
  await asks(page, game, check);
  const before = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  await page.locator("[data-all]:visible").first().click();
  await page.waitForURL(home);
  check((await page.evaluate(() => JSON.stringify({ ...localStorage }))) === before, "leaving changed what was saved");
  check(
    (await page.getAttribute("#last", "href")) === `${game}/index.html` && (await page.isVisible("#last")),
    "the start page does not offer to carry on",
  );
};

const first = (game) => async (page, check, look) => {
  await page.goto(home);
  check(!(await page.isVisible("#last")), "a first visit has something to carry on with");
  await page.click(`ul a[href="${game}/index.html"]`);
  if (game !== "picnic-panic") {
    await page.waitForSelector("#skip:visible");
    await page.waitForTimeout(700);
    await look("ad");
    check(!(await last(page)), "the fake ad counts as played");
    await page.click("#skip");
  }
  await play(page, game);
  /* a few touches, as somebody trying it out */
  const { width, height } = page.viewportSize();
  for (const [x, y] of [
    [0.5, 0.6],
    [0.3, 0.45],
    [0.7, 0.75],
  ])
    await page.touchscreen.tap(width * x, height * y);
  await page.waitForTimeout(600);
  await look("level");
  if (await page.evaluate(() => !document.querySelector("[data-all]")?.offsetParent))
    await leave(page, game, check, look);
  check(
    LATER.includes(game) || (await page.evaluate((k) => k in localStorage, saves.keys[game])),
    "saved nothing as",
    saves.keys[game],
  );
};

const again = (game) => async (page, check, look) => {
  await page.goto(home);
  await page.evaluate((s) => Object.assign(localStorage, s), stored);
  await page.reload();
  const tile = page.locator(`ul a[href="${game}/index.html"]`),
    id = await tile.locator("b").getAttribute("id");
  check(
    (await tile.locator("b").textContent()) === saves.tiles[id],
    "the start page says",
    await tile.locator("b").textContent(),
    "not",
    saves.tiles[id],
  );
  await tile.click();
  await page.waitForSelector("[data-all]:visible");
  check(!(await page.isVisible("#skip")), "the ad again, for somebody who has played before");
  const total = page.locator("#total");
  if (await total.count()) {
    /* a game that is made in one language ("only") says the same in it, whatever the start page speaks */
    const [n, all] = saves.tiles[id].match(/\d+/g) ?? [],
      want = onlyIn()[game]
        ? await page.evaluate(
            (v) => {
              const e = document.createElement("template");
              e.innerHTML = between.text("<b>{n}</b> of {all} stars", v);
              return e.content.textContent;
            },
            { n, all },
          )
        : saves.tiles[id];
    check((await total.textContent()) === want, "the menu says", await total.textContent(), "not", want);
  }
  /* muted in one game before there was one switch for all: quiet everywhere */
  check(await page.evaluate(() => localStorage.mute === "1"), "forgot that sound was off");
  await look("menu");
  const before = JSON.parse(await progress(page, game));
  await play(page, game);
  await leave(page, game, check, look);
  check(
    (await page.locator(`#${id}`).textContent()) === saves.tiles[id],
    "starting a level changed the progress to",
    await page.locator(`#${id}`).textContent(),
  );
  /* and nothing that was saved may be gone */
  const after = JSON.parse(await progress(page, game));
  for (const [k, v] of Object.entries(before))
    check(
      k === "known" ? v.every((x) => after.known.includes(x)) : JSON.stringify(after[k]) === JSON.stringify(v),
      k,
      "was",
      JSON.stringify(v),
      "and is now",
      JSON.stringify(after[k]),
    );
};

/** A progress code from earlier, in the box for linking: half of it, all of it, and changing your mind. */
const move = async (page, check, look) => {
  const now = () => page.evaluate(() => JSON.stringify(Object.entries({ ...localStorage }).sort())),
    says = () => page.locator("#say").textContent();
  const before = await now();
  const code = await pack(collect(await page.evaluate(() => ({ ...localStorage }))));
  await page.evaluate(() => {
    localStorage.army = '{"lv":2}';
    delete localStorage.kingwall;
  });
  const little = await now();
  await page.fill("#other", code.slice(0, 60));
  await page.click("#join");
  await page.waitForFunction(() => document.getElementById("say").textContent.includes("missing"));
  check((await now()) === little, "half a code changed something");
  await page.fill("#other", code);
  await page.click("#join");
  await page.waitForSelector("#ask:visible");
  await look("replace");
  check((await now()) === little, "replaced the progress before asking");
  await page.click("#no");
  check((await now()) === little, "replaced the progress after a no");
  await page.click("#join");
  await page.click("#yes");
  check((await now()) === before, "the code brought back", await now(), "not", before, await says());
  await page.click("#undo");
  check((await now()) === little, "undo gave", await now());
  /* the best of both: the code has more in army, and now this device has more in another game */
  await page.evaluate((c) => {
    localStorage.gears = '{"done":{"wind":1,"hill":3}}';
    document.getElementById("other").value = c;
  }, code);
  await page.click("#join");
  await page.click("#both");
  const got = await page.evaluate(() => [JSON.parse(localStorage.army).lv, JSON.parse(localStorage.gears).done]);
  check(got[0] === 6 && got[1].wind === 3 && got[1].hill === 3, "the best of both is", JSON.stringify(got));
  await page.click("#join");
  await page.waitForFunction(() => document.getElementById("say").textContent.includes("Paste"));
  await page.fill("#other", code);
  await page.click("#join");
  await page.click("#yes");
  check((await now()) === before, "replaced by", await now());
};

/** Where the page sends tries, see tries/. Only there, and only what is written on the card. */
const toWorker = (r) => r.method() === "POST" && r.url() === `${sendTo}/`,
  sendTo = JSON.parse(readFileSync(join(ROOT, "games/pull-the-pin/src/levels.gen.json"), "utf8")).sendTo;
/** Pull the pin: win, look at what would be sent, send it, and watch exactly that from its link. Then get stuck. */
const sendTry = async (page, check, look) => {
  const url = `${origin}${SITE}pull-the-pin/index.html`,
    saved = () => page.evaluate(() => localStorage.pullpin),
    card = (text) => page.waitForFunction((t) => document.getElementById("card").textContent.includes(t), text),
    lose = async () => {
      await page.evaluate(() => {
        const { level } = pin.sim,
          wrong = level.pins.find((p) => !level.solution.includes(p.id));
        const { OX, OY, S, roof } = pin.view(),
          { x, y } = pin.sim.pins.find((p) => p.id === wrong.id).knob;
        const at = { clientX: OX + x * S, clientY: OY + (roof + 21 - y) * S, bubbles: true };
        document.getElementById("cv").dispatchEvent(new PointerEvent("pointerdown", at));
      });
      await page.waitForSelector("#hn:visible");
    };
  check(sendTo, "tries/address.txt is empty, so nobody can send a try");
  /* the Worker, first broken */
  const came = [];
  let up = false;
  await page.route(`${sendTo}/`, (r) => {
    came.push(r.request().postData());
    return up
      ? r.fulfill({ body: "Thanks, it arrived.", headers: { "access-control-allow-origin": "*" } })
      : r.abort("failed");
  });
  await page.goto(url);
  await page.click("#skip");
  await page.click("#st");
  await page.keyboard.press(
    await page.evaluate(() => `${pin.sim.pins.findIndex((p) => p.id === pin.sim.level.solution[0]) + 1}`),
  );
  await page.waitForSelector("#send:visible");
  await look("won");
  await page.click("#send");
  await look("send");
  const text = await page.locator("#what").textContent(),
    link = /https:\S+/.exec(text)[0];
  check(!came.length, "sent something before anybody tapped Send");
  const foot = await page.locator("#bk").boundingBox();
  check(foot.y + foot.height <= page.viewportSize().height, "Back is below the screen");
  await page.click("#ok");
  await card("It did not get through");
  up = true;
  await page.click("#ok");
  await card("Thanks, it arrived");
  await look("sent");
  check(came.length === 2 && came.every((c) => c === link.split("#")[1]), "sent", came.join(" and "), "not", link);
  await page.click("#bk");
  await page.waitForSelector("#nx:visible");
  check(!(await page.locator("#send").count()), "offers to send the same try again");
  const before = await saved();
  await page.goto("about:blank");
  await page.goto(url + new URL(link).hash);
  await page.waitForFunction(() => pin.mode === "show");
  await look("watch");
  await card("Play it yourself");
  await card("Got there");
  await look("watched");
  check(!(await page.locator("#card").textContent()).includes("differently"), "the try ended differently when watched");
  check((await saved()) === before, "watching changed what was saved");
  await page.click("#me");
  for (let i = 1; i <= 3; i++) {
    await lose();
    check((await page.locator("#send").count()) === (i === 3 ? 1 : 0), "asks for the try after losing", i, "times");
    if (i < 3) await page.click("#ag");
  }
  await look("stuck");
  await page.click("#send");
  check((await page.locator("#what").textContent()).includes("Tries: 3, hints: 0"), "counts the tries wrong");
  await look("send-stuck");
};

/** The page draws nothing and lets no time pass by itself, only tick() does. Otherwise a slow computer lets more of it pass between two taps. */
const byHand = (page) => page.addInitScript(() => (window.requestAnimationFrame = () => 1));

/** Pull the pin: the light bulb goes along with another order that wins too, and restart blinks once nothing can get him there. */
const wayOut = async (page, check, look) => {
  await byHand(page);
  await page.goto(`${origin}${SITE}pull-the-pin/index.html`);
  await page.click("#skip");
  await page.click("#st");
  const open = (id) => page.evaluate((id) => pin.go(id), id),
    tap = async (id) =>
      page.keyboard.press(
        await page.evaluate((id) => `${pin.sim.pins.filter((p) => !p.pulled).findIndex((p) => p.id === id) + 1}`, id),
      ),
    /* the clock of the game is turned by hand */
    wait = (s) =>
      page.evaluate((s) => {
        for (; s > 0 && pin.mode === "play"; s -= 0.1) pin.tick(0.1);
      }, s),
    tip = () => page.locator("#tip").textContent(),
    blinks = () => page.locator("#again.now").count();
  for (const [id, way] of [
    ["two-birds", ["p1", "p3", "p2"]],
    ["the-works", ["p2", "a1", "p4", "p3"]],
  ]) {
    await open(id);
    for (const p of way.slice(0, -1)) {
      await tap(p);
      await wait(5);
    }
    check(!(await blinks()), id, "says it is over when it is not");
    await page.click("#hint");
    check((await tip()).includes("Ringed"), id, "calls a good pull wrong:", await tip());
    await look(id);
    await tap(way.at(-1));
    await wait(15);
    check(await page.evaluate(() => pin.sim.outcome?.won), id, "is not won in the other order");
  }
  await open("doorstop");
  await tap("p3");
  await wait(4);
  check(await blinks(), "nothing says that he is stuck for good:", await tip());
  await look("stuck");
  await page.click("#again");
  check(!(await blinks()), "restart still blinks after a restart");
  /* the right three pins, the last one while the rock still rolls: no word about another order, in the line below and on the card */
  for (const [pause, words, where] of [
    [0.6, "The right pins, but too soon", "#tip"],
    [2, "Those were the right pins, but too soon", "#card"],
  ]) {
    await open("doorstop");
    const way = await page.evaluate(() => pin.sim.level.solution);
    for (const [i, p] of way.entries()) {
      await wait(i === way.length - 1 ? pause : 3);
      await tap(p);
    }
    await wait(12);
    const said = await page.locator(where).textContent();
    check(said.includes(words) && !/another pin|right order exists/.test(said), "after the right pins too soon:", said);
    await look(where === "#tip" ? "too-soon-stuck" : "too-soon");
  }
};

/** Pull the pin, the heaps of coins: whoever had finished it finds more, a finger pulls, the coins are counted, and he can go with fewer. */
const heaps = (part) => async (page, check, look) => {
  await byHand(page);
  await page.goto(`${origin}${SITE}pull-the-pin/index.html`);
  await page.waitForFunction(() => window.pin?.sim);
  /* finished before there were coins */
  await page.evaluate(() => {
    const done = Object.fromEntries(pin.ORDER.slice(0, 60).map((id) => [id, 2]));
    localStorage.pullpin = JSON.stringify({ done, last: pin.ORDER[59], seen: true });
  });
  await page.reload();
  await page.waitForSelector("#menu:visible");
  const total = await page.locator("#total").textContent();
  check(/^15 new levels are waiting, full of gold!.*120 of 225/.test(total), "the list says", total);
  const open = (id) => page.evaluate((id) => pin.go(id), id),
    /* only the last moment of it is drawn */
    wait = (s) =>
      page.evaluate((s) => {
        for (let i = 0; i < (s - 0.2) * 60 && !pin.sim.finished; i++) pin.sim.frame();
        for (let i = 0; i < (pin.sim.finished ? 30 : 2) && pin.mode === "play"; i++) pin.tick(0.1);
      }, s),
    /* a real tap on the ring of a pin */
    tap = async (id) => {
      const [x, y] = await page.evaluate((id) => {
        const { OX, OY, S, roof } = pin.view(),
          { x, y } = pin.sim.pins.find((p) => p.id === id).knob;
        return [OX + Math.min(390, Math.max(12, x)) * S, OY + (roof + 21 - y) * S];
      }, id);
      await page.mouse.click(x, y);
      check(await page.evaluate((id) => pin.sim.pulled.includes(id), id), "a tap does not pull", id);
    },
    card = () => page.locator("#card").textContent(),
    stars = (id) => page.evaluate((id) => JSON.parse(localStorage.pullpin).done[id], id);
  for (const id of await page.evaluate(() => pin.ORDER.slice(60)).then((ids) => ids.filter((_, i) => i % 3 === part))) {
    await open(id);
    await wait(0.5);
    if (["above", "price", "spark", "on-ice", "weight", "tower"].includes(id)) await look(id);
    for (const p of await page.evaluate(() => pin.sim.level.solution)) {
      await wait(1);
      await tap(p);
      await wait(6);
    }
    await wait(25);
    check((await stars(id)) === 3, id, "has", await stars(id), "stars:", await card());
    if (id === "above") await look("won");
    check(/\d+ of \d+ coins\./.test(await card()), id, "does not say how many coins:", await card());
  }
  if (part) return;
  /* the wrong one first: what melted them */
  await open("price");
  await tap("p3");
  await wait(20);
  check(/cooked|melted too many coins/.test(await card()), "after a wrong pull:", await card());
  await look("lost");
  /* too quick: a part of it goes down the drain, and he may go with the rest */
  await open("cork");
  await wait(0.8);
  await tap("p2");
  await wait(0.3);
  await tap("p1");
  await wait(20);
  check(await page.locator("#take").isVisible(), "he can't go with fewer coins");
  await look("take");
  await page.click("#take");
  await wait(5);
  check((await page.evaluate(() => pin.sim.outcome?.stars)) < 3, "with fewer coins it is still three stars");
  check(/Got there|Nicely done/.test(await card()), "with fewer coins the card says", await card());
};

/** Three tools: the card of a lost house waits a moment. Whoever goes back or skips the ad by then must not see it any more. */
const oldCard = async (page, check) => {
  await page.goto(`${origin}${SITE}three-tools/index.html`);
  await page.waitForSelector("#skip:visible");
  /* the clock of the game is turned by hand, so every moment is tried in no time */
  const { ad, back } = await page.evaluate(() => {
    const el = (id) => document.getElementById(id),
      card = () => el("card").getClientRects().length > 0,
      wait = (t) => {
        for (; t > 0; t -= 0.1) house.tick(Math.min(t, 0.1));
      },
      ad = [],
      back = [];
    for (let t = 0.2; t < 11; t += 0.2) {
      house.menu();
      el("watch").click();
      wait(t);
      el("skip").click();
      wait(4);
      if (!el("st") || !card()) ad.push(t.toFixed(1));
    }
    /* the house with the wet cable: some first hand loses it at once */
    const { R, houses } = house,
      h = houses.find((h) => R.hands(h.plan, R.begin(h.plan)).some((x) => R.act(h.plan, R.begin(h.plan), x).lost)),
      bad = R.hands(h.plan, R.begin(h.plan)).find((x) => R.act(h.plan, R.begin(h.plan), x).lost);
    for (let t = 0; t < 1.25; t += 0.1) {
      house.start(h.id);
      house.doit(bad);
      while (house.busy) house.tick(0.05);
      wait(t);
      el("back").click();
      wait(4);
      if (house.mode !== "play" || house.s.lost || card()) back.push(t.toFixed(1));
    }
    return { ad, back };
  });
  check(!ad.length, "another card than Your turn after skipping the ad at", ad.join(", "), "s");
  check(!back.length, "the card of a lost house after Back,", back.join(", "), "s after losing");
};

/** Under the sand: the row of faces, before and after somebody has a job. Nothing may stick out of a face. */
const faces = async (page, check, look) => {
  await page.goto(`${origin}${SITE}under-the-sand/index.html`);
  await page.waitForSelector("#skip:visible");
  await page.click("#skip");
  for (const map of [0, 4]) {
    const seen = await page.evaluate((map) => {
      const l = [],
        out = () => {
          for (const b of document.querySelectorAll("#crew button")) {
            const a = b.getBoundingClientRect();
            for (const c of b.querySelectorAll("canvas")) {
              const q = c.getBoundingClientRect();
              if (!q.width) continue;
              if (q.left < a.left - 4 || q.right > a.right + 4 || q.top < a.top - 4 || q.bottom > a.bottom + 4)
                l.push(`${Math.round(q.width)}x${Math.round(q.height)}`);
            }
          }
          return [...document.querySelectorAll("#crew button canvas")].filter((c) => c.getClientRects().length).length;
        };
      sand.start(sand.maps[map].id);
      const men = sand.world.men.filter((m) => m.folk.good !== "sniff");
      for (const m of men) Object.assign(m, { state: "up", job: null });
      sand.tick(0.02);
      const none = out();
      men[0].job = "dig";
      sand.tick(0.02);
      return { men: men.length, none, one: out(), big: l.join(", ") };
    }, map);
    await look(`map ${map + 1}`);
    check(!seen.big, "a picture sticks out of a face on map", map + 1, seen.big);
    check(
      seen.none === seen.men && seen.one === seen.men + 1,
      "pictures of jobs on map",
      map + 1,
      JSON.stringify(seen),
    );
  }
};

/** Under the sand: everything lies at the bridge and nobody builds. After a while the line says so, and not when somebody has the job. */
const nobodyBuilds = async (page, check, look) => {
  await page.addInitScript(() => {
    localStorage.sand = JSON.stringify({ done: {}, best: {}, seen: true, today: { day: 0, stars: 0, row: 0 } });
  });
  await page.goto(`${origin}${SITE}under-the-sand/index.html`);
  await page.waitForSelector("#go:visible");
  /** Everything for the first bridge is there but so many pieces. Gives back what the line says after these seconds. */
  const after = (secs, missing, who) =>
    page.evaluate(
      ([secs, missing, who]) => {
        sand.start(sand.maps[0].id);
        const { world: w, rules: r } = sand,
          p = w.places.find((p) => p.site.plank);
        w.sand.fill(0);
        p.has.plank = p.site.plank - missing;
        if (who !== "alone")
          for (const m of w.men) {
            Object.assign(m, { state: "up", x: w.you.x + 1, y: w.you.y });
            r.give(w, m.id, null);
          }
        if (who === "build") r.give(w, w.men[0].id, "build");
        /* the clock begins with the first step */
        sand.walk(0.2, 0);
        sand.tick(0.05);
        sand.walk(0, 0);
        for (let n = 0; n < secs * 20; n++) sand.tick(0.05);
        return { said: document.getElementById("say").textContent, built: p.fixed, done: p.done };
      },
      [secs, missing, who],
    );
  const SAYS = /^All is there for the bridge\. (Build it|Stand next to it)/;
  let now = await after(8, 0, "asleep");
  check(SAYS.test(now.said) && /the job Build/.test(now.said) && !now.built, "nobody builds", JSON.stringify(now));
  await look("nobody builds");
  now = await after(8, 0, "alone");
  check(SAYS.test(now.said) && !/job/.test(now.said), "alone, nobody builds", JSON.stringify(now));
  now = await after(2, 0, "asleep");
  check(!SAYS.test(now.said), "it can't wait two seconds", JSON.stringify(now));
  now = await after(8, 1, "asleep");
  check(!SAYS.test(now.said), "one plank is missing", JSON.stringify(now));
  now = await after(8, 0, "build");
  check(!SAYS.test(now.said) && (now.built || now.done), "somebody builds", JSON.stringify(now));
};
/** Under the sand: who stands on a plate is asked and answered with the finger, and the tap that opens a card presses nothing on it. */
const plates = async (page, check, look) => {
  await page.addInitScript(() => {
    localStorage.sand = JSON.stringify({ done: {}, best: {}, seen: true, today: { day: 0, stars: 0, row: 0 } });
  });
  await page.goto(`${origin}${SITE}under-the-sand/index.html`);
  await page.waitForSelector("#go:visible");
  /* everybody is out of the sand, and stands near the first plate */
  const begin = (id, x, y) =>
      page.evaluate(
        ([id, x, y]) => {
          sand.start(id);
          const { world: w, rules: r } = sand,
            g = w.places.find((p) => p.site.what === "gate");
          w.sand.fill(0);
          const c = g ? r.mid(w, g.spot) : [w.you.x, w.you.y];
          [w.you.x, w.you.y] = [c[0] + x, c[1] + y];
          w.men
            .filter((m) => m.state === "sand")
            .forEach((m, i) => {
              Object.assign(m, { state: "up", x: c[0] + x - 1 - (i % 3), y: c[1] + y + 1 });
              if (m.folk.good !== "sniff") r.give(w, m.id, m.folk.good);
            });
          for (let i = 0; i < 9; i++) sand.tick(0.01);
        },
        [id, x, y],
      ),
    /* where something of the world is on the screen */
    spot = (f) =>
      page.evaluate((f) => {
        const [x, y] = new Function("w", "r", `return ${f}`)(sand.world, sand.rules),
          v = sand.view;
        return [v.w / 2 + (x - v.x) * v.k, v.h / 2 + (y - v.y) * v.k];
      }, f),
    state = () =>
      page.evaluate(() => {
        const w = sand.world,
          g = w.places.find((p) => p.site.what === "gate");
        return { mode: sand.mode, open: g?.open, on: g && sand.rules.onPost(w, g.site.id)?.folk.name };
      }),
    run = (n) =>
      page.evaluate((n) => {
        /* the clock begins with the first step */
        sand.walk(0.4, 0);
        sand.tick(0.05);
        sand.walk(0, 0);
        for (let i = 0; i < n; i++) sand.tick(0.05);
      }, n);
  for (const y of [0, 1, 2]) {
    await begin("m12", 0, 0);
    await page.evaluate((y) => {
      const m = sand.world.men.find((m) => m.state === "up");
      [m.x, m.y] = [sand.world.you.x + 1, sand.world.you.y + y];
    }, y);
    const jobs = () => page.evaluate(() => sand.world.men.map((m) => m.job).join()),
      before = await jobs();
    await page.touchscreen.tap(...(await spot("(({ x, y }) => [x, y - 0.6])(w.men.find((m) => m.state === 'up'))")));
    await page.waitForTimeout(120);
    check((await state()).mode === "ask", "a tap on somebody", y, "below opens nothing that stays");
    check((await jobs()) === before, "the tap that opens the card gives a job", before, await jobs());
  }
  /* somebody new, and before the answer another face is tapped */
  await begin("m12", 0, 0);
  const fresh = await page.evaluate(() => {
    const l = sand.world.men.filter((m) => m.state === "up").slice(0, 2);
    l[0].job = null;
    sand.tick(0.01);
    return l.map((m) => m.id);
  });
  for (const id of fresh) await page.locator(`#crew [data-id="${id}"]`).tap();
  check(
    await page.evaluate((id) => !!sand.world.men.find((m) => m.id === id).job, fresh[0]),
    "somebody new stands there without a job when another face is tapped first",
  );
  await begin("m23", 2, 1.5);
  check(!(await state()).open, "a gate is open by itself");
  await look("a plate");
  const plate = "r.mid(w, w.places.find((p) => p.site.what === 'gate').spot)";
  await page.touchscreen.tap(...(await spot(plate)));
  await page.waitForTimeout(120);
  check(
    (await page.textContent("#ask h2")) === "Who stands here?",
    "the card of a plate says",
    await page.textContent("#ask"),
  );
  await look("who stands here");
  const who = page.locator("#ask .folk button:not([disabled])").first(),
    name = await who.locator("b").textContent();
  await who.tap();
  await run(70);
  const now = await state();
  check(
    now.mode === "play" && now.open && now.on === name,
    name,
    "was sent to the plate, and now",
    JSON.stringify(now),
  );
  await look("the gate is open");
  /* and nobody again */
  await page.touchscreen.tap(...(await spot(`(([x, y]) => [x + 0.75, y + 0.1])(${plate})`)));
  await page.waitForTimeout(120);
  if (await page.locator('#ask [data-p=""]').count()) await page.locator('#ask [data-p=""]').tap();
  else await page.locator("#ask [data-j]").first().tap();
  await run(40);
  check((await state()).on === undefined, "nobody should stand there any more", JSON.stringify(await state()));
  check(!(await state()).open, "the gate stays open for nobody");
  /* nine people and two plates on one card */
  await begin("m32", 1, 1);
  await page.evaluate(() => sand.tick(0.01));
  for (const [what, tap] of [
    ["a plate", async () => page.touchscreen.tap(...(await spot(plate)))],
    ["somebody", () => page.locator("#crew button").first().tap()],
  ]) {
    await tap();
    await page.waitForTimeout(120);
    const out = await page.evaluate(() => {
      const a = document.getElementById("ask").getBoundingClientRect();
      return [...document.querySelectorAll("#ask button, #ask b, #ask h2, #ask p")].filter((e) => {
        const q = e.getBoundingClientRect();
        return q.left < a.left || q.right > a.right || q.bottom > a.bottom || a.top < 0;
      }).length;
    });
    check(!out, "on the last place the card of", what, "is too small for", out);
    await look(`the card of ${what}`);
    await page.keyboard.press("Escape");
  }
};

/** Everything fits in this flat: the ad once more, after every home in which somebody was in the middle, plays to its end. */
const adAfterHome = async (page, check, look) => {
  await page.goto(`${origin}${SITE}everything-fits/index.html`);
  await page.waitForSelector("#skip:visible");
  await page.click("#skip");
  const stuck = await page.evaluate(async () => {
    const wrong = {},
      frames = async (n) => {
        for (; n--;) await new Promise(requestAnimationFrame);
      };
    let id = "";
    addEventListener("error", (e) => {
      ((wrong[id] ??= e.message), e.preventDefault(), e.stopImmediatePropagation());
    });
    for (const h of flat.homes) {
      id = h.id;
      flat.start(id);
      h.keys[0].slice(0, -1).forEach((s, i) => flat.put(i, s));
      await frames(2);
      flat.menu();
      document.getElementById("watch").click();
      /* drawn by the page itself, and the time goes faster */
      for (let i = 0; i < 12 && flat.mode === "ad"; i++) {
        await frames(1);
        try {
          for (let k = 0; k < 20; k++) if (flat.mode === "ad") flat.tick(0.1);
        } catch (e) {
          wrong[id] ??= e.message;
          break;
        }
      }
      if (flat.mode === "ad") wrong[id] ??= "the ad has no end";
      await frames(1);
    }
    return Object.entries(wrong).map((q) => q.join(": "));
  });
  check(!stuck.length, "the ad stops after", stuck.length, "homes:", stuck.slice(0, 3).join(", "));
  await page.evaluate(() => flat.menu());
  await page.click("#watch");
  await page.waitForTimeout(2600);
  await look("the ad after a home");
};

/** The bus that grows: who wants to sit upstairs waits for an upper deck, a piano for a wagon, and the card says so before one chooses. */
const specialWishes = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-bus-that-grows/index.html`);
  await page.evaluate(() => {
    const done = Object.fromEntries(bus.levels.slice(0, 32).map((l) => [l.id, 2]));
    localStorage.bus = JSON.stringify({ done, seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.bus?.mode === "menu");
  const list = await page.textContent("#menu");
  check(/8 new days are waiting/.test(list), "who had finished doesn't read that eight days are waiting");
  await look("eight more days");
  /* time in the game only goes on when the visit says so, and the bus stands where somebody waits */
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 1;
    window.stand = (who, has = []) => {
      bus.drive();
      const s = bus.state,
        p = s.people.find((p) => p.who === who && p.is === "wait");
      for (const g of has) if (!s.has.includes(g)) ((s.choice = [g]), bus.rules.choose(s, g));
      [s.x, s.y, s.v, s.rest] = [...p.door, 0, 0];
      for (const b of s.back) [b.x, b.y] = p.door;
      for (let i = 0; i < 20 && p.is === "wait"; i++) bus.tick(0.05);
      return { is: p.is, says: document.getElementById("say").textContent };
    };
  });
  for (const [id, who, wrong, right, says] of [
    ["view", "view", "wagon", "roof", /upper deck/],
    ["tuner", "piano", "roof", "wagon", /wagon of its own/],
  ]) {
    await page.evaluate((id) => bus.go(id), id);
    const no = await page.evaluate(([who, g]) => stand(who, [g]), [who, wrong]);
    check(no.is === "wait", `${who} gets on with`, wrong);
    check(says.test(no.says), `${who} doesn't say why, but`, no.says);
    await look(`${who}, without`);
    const yes = await page.evaluate(([who, g]) => stand(who, [g]), [who, right]);
    check(yes.is === "on", `${who} doesn't get on with`, right);
    await look(`${who}, with`);
    /* the card where the bus grows says who still waits for what */
    await page.evaluate(
      ([a, b]) => {
        bus.state.choice = [a, b];
        for (let i = 0; i < 40 && bus.mode === "play"; i++) bus.tick(0.05);
      },
      [wrong, right],
    );
    const cards = await page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll("[data-up]")].map((b) => [b.dataset.up, !!b.querySelector("em")]),
      ),
    );
    check(cards[right] && !cards[wrong], "the cards ask for", JSON.stringify(cards));
    await look(`${who}, the card`);
  }
  /* the line of the day is on the map too, when a bridge is shut */
  await page.evaluate(() => (bus.go("midday"), bus.tick(0.05)));
  await look("two bridges");
};
/** The bus that grows: after a lost day the card speaks of the upper deck only to whoever had none for those who were left. */
const rightAdvice = async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}the-bus-that-grows/index.html`);
  await page.waitForFunction(() => window.bus?.levels);
  /* the day is over with these parts on the bus, and the first of this kind is still waiting. Every sentence the day can say */
  const says = (id, has, who) =>
    page.evaluate(
      ([id, has, who]) => {
        const all = new Set(),
          real = Math.random;
        for (const luck of [0.1, 0.35, 0.6, 0.85]) {
          Math.random = () => luck;
          bus.go(id);
          if (bus.mode === "plan") bus.drive();
          const s = bus.state,
            left = s.people.find((p) => p.who === who);
          s.has = [...has];
          for (const p of s.people) p.is = p === left ? "wait" : "there";
          s.over = "dark";
          bus.tell([{ what: "dark", x: 0, y: 0 }]);
          for (let i = 0; i < 40 && bus.mode === "play"; i++) bus.tick(0.1);
          all.add(document.querySelector("#card p").textContent);
        }
        Math.random = real;
        return [...all];
      },
      [id, has, who],
    );
  for (const [id, early] of [
    ["view", "How early do you want it?"],
    ["giveback", "before the upper deck goes back"],
  ]) {
    const had = await says(id, ["roof", "wagon"], "one"),
      kept = await says(id, ["roof", "wagon"], "view"),
      none = await says(id, ["wagon"], "view");
    for (const t of [...had, ...kept])
      check(/has to walk home/.test(t) && !t.includes(early), `${id}, with the upper deck, the card says:`, t);
    check(none.length === 1 && none[0].includes(early), `${id}, without one, the card says:`, none.join(" | "));
    await look(`${id}, no upper deck`);
  }
  const wagon = "Keep one wagon for as long as the piano is waiting.";
  check(
    (await says("giveback", ["roof"], "piano")).every((t) => t.includes(wagon)),
    "nobody speaks of the wagon",
  );
  check(!(await says("giveback", ["roof", "wagon"], "one")).some((t) => t.includes(wagon)), "the piano is long there");
};
/** Spell your way out: the way on is in sight on every card, however many things the scene has, and an arrow shows that there are more. */
const wayOnInSight = (game) => async (page, check, look) => {
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.evaluate(() => (localStorage.spell ??= JSON.stringify({ done: {}, known: [], seen: true })));
  await page.reload();
  await page.waitForFunction(() => window.spell?.levels);
  const ids = await page.evaluate(() => spell.levels.map((l) => l.id)),
    seen = () =>
      page.evaluate(async () => {
        const c = document.getElementById("card");
        /* "More levels, please!" comes after the win and makes the card higher, and the arrow follows with the next picture */
        for (let i = 0; i < 2; i++) await new Promise((ok) => requestAnimationFrame(ok));
        /* it is where it comes to rest, and its buttons are no longer pale: they can't be tapped for a moment after a win */
        for (const a of c.getAnimations()) a.finish();
        c.style.pointerEvents = "";
        const r = c.getBoundingClientRect(),
          foot = c.querySelector(".foot"),
          inSight = (b) => {
            const q = b.getBoundingClientRect(),
              top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
            return q.top >= r.top && q.bottom <= Math.min(r.bottom, innerHeight) && (top === b || b.contains(top));
          };
        return {
          hidden: [...c.querySelectorAll("button")].filter((b) => !inSight(b)).map((b) => b.textContent),
          slides: c.scrollHeight - c.clientHeight,
          arrow: !!foot?.classList.contains("more"),
          /* the lines of one word, all at one height and inside their frame */
          broken: [...c.querySelectorAll("li.no")].filter((li) => {
            const u = [...li.querySelectorAll("u")].map((u) => u.getBoundingClientRect()),
              q = li.getBoundingClientRect();
            return (
              !u.length || u.some((v) => v.top !== u[0].top || v.width < 2.5 || v.left < q.left || v.right > q.right)
            );
          }).length,
          things: c.querySelectorAll(".things li").length,
          /* how much of them one sees between the sentence and the buttons */
          room: Math.round(
            (foot ?? c.querySelector(".go, .two")).getBoundingClientRect().top -
              c.querySelector(".things").getBoundingClientRect().top,
          ),
        };
      });
  const won = (id, all) =>
    page.evaluate(
      ([id, all]) => {
        spell.go(id);
        const words = spell.makes(spell.scene.letters);
        for (const key of [...words[0], "Enter"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
        /* whatever he does with it, he is out afterwards */
        spell.stage.out = true;
        spell.save.known = (all ? words : words.slice(0, 1)).map((w) => `${id}.${w}`);
        for (let n = 0; n < 2000 && spell.mode === "play"; n++) spell.tick(0.05);
      },
      [id, all],
    );
  let most = ["", 0];
  for (const all of [false, true])
    for (const id of ids) {
      await won(id, all);
      const s = await seen();
      check(!s.hidden.length, `${id}, ${all ? "all" : "one"} found, not in sight:`, s.hidden.join(", "));
      check(s.arrow === s.slides > 8, `${id}: ${s.slides} px more to see, and ${s.arrow ? "an" : "no"} arrow`);
      check(!s.broken, `${id}: ${s.broken} words whose lines are not in one row`);
      check(s.slides <= 8 || s.room >= 70, `${id}: only ${s.room} px are left for the things`);
      if (!all && s.things > most[1]) most = [id, s.things];
    }
  await won(most[0], false);
  await page.waitForTimeout(400);
  await look(`won, ${most[1]} things`);
  /* to the very end: the last thing stands free above the buttons, and the arrow is gone */
  await page.evaluate(() => (document.getElementById("card").scrollTop = 1e5));
  await page.waitForTimeout(100);
  const end = await page.evaluate(() => {
    const li = [...document.querySelectorAll("#card .things li")].at(-1).getBoundingClientRect(),
      foot = document.querySelector("#card .foot");
    return { free: foot.getBoundingClientRect().top - li.bottom, arrow: foot.classList.contains("more") };
  });
  check(end.free >= 0 && !end.arrow, "at the end of the card:", JSON.stringify(end));
  await look("won, the last things");
  await page.evaluate((id) => (spell.go(id), document.getElementById("count").click()), most[0]);
  const list = await seen();
  check(!list.hidden.length, "on the list of things, not in sight:", list.hidden.join(", "));
  check(list.slides <= 8 || list.room >= 70, `on the list of things only ${list.room} px are left for them`);
  await look("the list of things");
};
/** Two down the slide, the second set: an old save hears that there is more, a finger on one side takes the way on that side, and three
 *  sparklers burn at the start. That they go out below a blue sign is in the test of the game. */
const twoWays = async (page, check, look) => {
  const game = `${origin}${SITE}two-down-the-slide/index.html`,
    { width, height } = page.viewportSize();
  await page.goto(game);
  const old = Object.fromEntries(
    (await page.evaluate(() => slide2.slides.slice(0, 10).map((p) => p.id))).map((id) => [id, 2]),
  );
  await page.evaluate(
    (done) =>
      (localStorage.twoslide = JSON.stringify({ done, best: { garden: 31.5 }, wins: [3, 1], two: false, seen: true })),
    old,
  );
  await page.reload();
  const total = await page.locator("#total").innerText();
  check(total.includes("10 new slides are waiting!") && total.includes("20 of 60"), "the old save says", total);
  await look("list");
  for (const side of [1, -1]) {
    await page.evaluate(() => slide2.menu());
    await page.click('[data-id="fork"]');
    const x = width / 2,
      y = height * 0.75;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForFunction(() => slide2.mode === "count");
    await page.evaluate(() => {
      while (slide2.mode === "count") slide2.run(0.5);
      /* alone on the slide, a little before it parts */
      const { slide, riders } = slide2.g;
      riders[1].s = slide.length - 20;
      Object.assign(riders[0], { s: slide.forks[0].at - 30, v: 8, u: 0, to: 0 });
    });
    if (side > 0) await look("board");
    await page.mouse.move(x + side * width * 0.2, y, { steps: 4 });
    await page.waitForFunction((side) => slide2.g.riders[0].to * side > 0.5, side);
    const on = await page.evaluate(() => {
      const { slide, riders } = slide2.g,
        [f] = slide.forks;
      for (let i = 0; i < 400 && riders[0].s < f.at; i++) slide2.tick(1 / 60, true);
      return { short: riders[0].s >= f.from && riders[0].s <= f.to, side: f.side, mode: riders[0].mode };
    });
    check(on.mode === "slide" && on.short === (side === on.side), "a finger to the side", side, "took", on);
    await page.mouse.up();
  }
  /* three sparklers burn, and there is a blue sign to look at */
  const fire = await page.evaluate(() => {
    slide2.start("sparks");
    slide2.bots();
    const { slide, riders } = slide2.g,
      r = riders[0],
      c = slide.plan.also.find((q) => q.s < 300),
      first = r.fire;
    Object.assign(r, { s: c.s - 12, v: 16, u: 0, to: 0 });
    return { first, n: slide.plan.also.length };
  });
  check(fire.first === 3 && fire.n > 0, "the sparklers at the start", fire);
  await look("blue sign");
};

/** Two down the slide: it waits for two fingers, each moves only its own ring, and the one opposite sits the other way round. */
const twoFingers = async (page, check, look) => {
  await page.goto(`${origin}${SITE}two-down-the-slide/index.html`);
  await page.click("#skip");
  await page.click("#pick2");
  await page.click("#go");
  const { width, height } = page.viewportSize(),
    client = await page.context().newCDPSession(page),
    a = { x: width / 2, y: height * 0.82, id: 1 },
    b = { x: width / 2, y: height * 0.18, id: 2 },
    touch = (type, touchPoints) => client.send("Input.dispatchTouchEvent", { type, touchPoints }),
    now = () => page.evaluate(() => ({ mode: slide2.mode, to: slide2.g.riders.map((r) => r.to) }));
  await look("ready");
  await touch("touchStart", [a]);
  await page.waitForTimeout(400);
  check((await now()).mode === "ready", "one finger is enough for a race of two");
  await touch("touchStart", [a, b]);
  await page.waitForFunction(() => slide2.mode === "count");
  await page.evaluate(() => {
    while (slide2.mode === "count") slide2.run(0.5);
  });
  const before = await now();
  /* a finger counts from the next frame on, and on a busy computer that takes a while */
  const moved = (i) =>
    page
      .waitForFunction(([i, from]) => Math.abs(slide2.g.riders[i].to - from) > 0.2, [i, before.to[i]])
      .catch(() => {});
  await touch("touchMove", [a, { ...b, x: b.x + 30 }]);
  await moved(1);
  const one = await now();
  check(one.to[0] === before.to[0], "the finger at the top moves the ring at the bottom");
  /* to the right on the glass is to the left for somebody who sits opposite */
  check(one.to[1] < before.to[1] - 0.2, "the finger at the top moves its ring by", one.to[1] - before.to[1]);
  await touch("touchMove", [
    { ...a, x: a.x + 30 },
    { ...b, x: b.x + 30 },
  ]);
  await moved(0);
  const both = await now();
  check(both.to[0] > before.to[0] + 0.2, "the finger at the bottom moves its ring by", both.to[0] - before.to[0]);
  await look("race");
  await touch("touchEnd", []);
  /* both may still be steering, and the buttons lie between their fingers. The page itself notes in the same moment whether they sleep:
     on a busy computer they are awake again before anybody has asked from outside */
  await page.evaluate(() => {
    const after = document.getElementById("after");
    new MutationObserver((_, o) => {
      if (!after.offsetHeight) return;
      window.atFirst = getComputedStyle(after).pointerEvents;
      o.disconnect();
    }).observe(document, { subtree: true, attributes: true, childList: true });
    slide2.bots();
    for (let i = 0; i < 20 && slide2.mode === "race"; i++) slide2.run(5);
  });
  await page.waitForSelector("#after:visible");
  const atFirst = await page.evaluate(() => window.atFirst);
  check(atFirst === "none", "the buttons between the two take a tap at once:", atFirst);
  await page.waitForFunction(() => getComputedStyle(document.getElementById("after")).pointerEvents !== "none");
  const wins = await page.evaluate(() => JSON.parse(localStorage.twoslide).wins);
  check(wins[0] + wins[1] === 1, "races won after one race:", wins);
  await look("end");
  /* side by side nothing lies across the two of them */
  await page.setViewportSize({ width: 640, height: 360 });
  await page.evaluate(() => slide2.ready(0));
  const line = await page.locator("#line").boundingBox();
  check(line.y + line.height < 60, "side by side the line of the race lies at", line.y);
  await look("side by side");
  /* Back pauses a race, before it there is only the menu */
  await page.evaluate(() => slide2.bots());
  await restsInPause(page, check, () => slide2.stats().frame);
};

/** Quiet nights at sea: a finger that takes somebody from one bed to another. */
const overBeds = async (page) => {
  const client = await page.context().newCDPSession(page),
    touch = (type, ...touchPoints) => client.send("Input.dispatchTouchEvent", { type, touchPoints });
  return async (from, to) => {
    const [a, b] = await page.evaluate((beds) => beds.map((n) => ship.at(n)).map(([x, y]) => ({ x, y })), [from, to]);
    await touch("touchStart", a);
    await touch("touchMove", { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    await touch("touchMove", b);
    await touch("touchEnd");
  };
};
/** The fake ad says everything it has to say, up to its joke, and then it is the player's turn. */
const adToItsEnd = (game, it, says) => async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.waitForFunction((it) => window[it]?.mode === "ad", it);
  const play = (until) =>
      page.evaluate(
        ([it, until]) => {
          const all = [],
            cap = document.getElementById("cap");
          for (let n = 0; n < 1200 && window[it].mode === "ad" && all.at(-1) !== until; n++) {
            if (all.at(-1) !== cap.textContent) all.push(cap.textContent);
            window[it].tick(0.025);
          }
          return { all, mode: window[it].mode };
        },
        [it, until],
      ),
    joke = await play(says.at(-1));
  await look("the joke");
  check(joke.all.join(" | ") === says.join(" | "), "the fake ad says", joke.all.join(" | "));
  const end = await play("");
  check(end.mode !== "ad" && end.all.length <= 1, "after its joke it goes on:", end.mode, end.all.join(" | "));
};
/** Quiet nights at sea, in the menu. Somebody new sees the fake ad before. */
const toShip = async (page) => {
  await page.goto(`${origin}${SITE}quiet-nights/index.html`);
  await page.waitForFunction(() => window.ship?.mode === "ad" || !document.getElementById("menu").hidden);
  if (await page.evaluate(() => ship.mode === "ad")) {
    await page.click("#skip");
    await page.click("#lv");
  }
  await page.waitForFunction(() => window.ship.mode === "menu" && !document.getElementById("menu").hidden);
};
/** Quiet nights at sea: every bed between the calendar and the words below, and every button large enough for a finger. Says what is wrong. */
const shipFits = (page) =>
  page.evaluate(() => {
    const high = document.getElementById("days").getBoundingClientRect().bottom,
      low = document.getElementById("panel").getBoundingClientRect().top,
      k = (ship.at(1)[0] - ship.at(0)[0]) / 216,
      out = ship.week.beds.flatMap((_, c) => {
        const y = ship.at(c * 2)[1];
        return y - 56 * k < high - 1 || y + 74 * k > low + 1 || k < 0.95 ? [`cabin ${c}, ${k} as large`] : [];
      });
    for (const b of document.querySelectorAll("#shop button:not([hidden])")) {
      const r = b.getBoundingClientRect();
      if (r.height < 44 || r.width < 44 || b.scrollWidth > b.clientWidth + 1) out.push(`${b.textContent} too small`);
    }
    /* a name in two lines pushes its buttons down, and two names may not run into each other */
    const tops = new Set(
      [...document.querySelectorAll("#shop button")].map((b) => Math.round(b.getBoundingClientRect().top)),
    );
    if (tops.size > 1) out.push(`the buttons stand at ${[...tops]}`);
    const names = [...document.querySelectorAll("#shop h3")].map((h) => {
      const r = document.createRange();
      r.selectNodeContents(h);
      return r.getBoundingClientRect();
    });
    if (
      names.some(
        (r, i) =>
          r.left < 0 ||
          r.right > innerWidth ||
          names.slice(0, i).some((q) => r.left < q.right + 3 && q.left < r.right + 3),
      )
    )
      out.push("the names in the shop run into each other");
    /* and the words can be read */
    const say = document.getElementById("say"),
      px = parseFloat(getComputedStyle(say).fontSize);
    if (px < 14) out.push(`${px} px: ${say.textContent}`);
    return out.join("; ");
  });
/** Quiet nights at sea: Alfons snores, and two beds are free in three cabins. Then the first week with money, once won and once without soup. */
const gumAndNoise = async (page, check, look) => {
  await toShip(page);
  const now = () =>
      page.evaluate(() => ({
        beds: ship.beds.join(""),
        mode: ship.mode,
        ill: ship.why.filter(Boolean).length,
        bad: ship.state.bad,
        say: document.getElementById("say").textContent,
        purse: document.getElementById("purse").textContent,
        card: document.getElementById("card").hidden ? "" : document.querySelector("#card h2").textContent,
      })),
    begin = async (id) => {
      await page.evaluate((id) => ship.start(id), id);
      await page.waitForFunction(() => ship.mode === "plan");
    },
    move = await overBeds(page),
    buy = (i, good) => page.click(`#shop [data-i="${i}"][data-good="${good}"]`),
    goodNight = async () => {
      await page.click("#sleep");
      await page.evaluate(() => {
        for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
      });
    },
    fits = () => shipFits(page);
  await begin("snores");
  check(!(await fits()), "three cabins don't fit:", await fits());
  let s = await now();
  check(s.ill === 1 && s.say.startsWith("Gregor can't sleep: Alfons snores."), "the noise:", s.say);
  check(!s.purse && !(await page.isVisible("#shop")), "a week without money has a purse");
  await look("Alfons snores");
  await move(2, 4);
  check((await now()).ill === 0, "after Alfons moved away:", (await now()).say);
  await goodNight();
  await move(0, 5);
  check((await now()).say === "Henrik can't sleep: Alfons snores.", "Henrik beside Alfons:", (await now()).say);
  /* whoever has just moved can move on: that is still one change */
  await move(5, 2);
  check((await now()).ill === 0, "Henrik beside Gregor:", (await now()).say);
  await goodNight();
  s = await now();
  check(s.say === "Amara is too hot.", "on the first hot evening:", s.say);
  await move(1, 3);
  await goodNight();
  await goodNight();
  s = await now();
  check(s.bad === 0 && s.card === "The harbour!", "three evenings, three changes:", JSON.stringify(s));
  check((await page.evaluate(() => ship.save.done.snores)) === 3, "stars after no bad night");
  await look("the next week");
  await page.click("#nx");
  await page.waitForFunction(() => ship.mode === "plan" && ship.week.id === "past");
  /* like a river with one small boat: nobody may wake up on the way */
  s = await now();
  check(s.ill === 0 && s.say.includes("only the lowest cabin is dry"), "past Alfons begins with", s.say);
  await move(0, 4);
  check((await now()).say === "Henrik can't sleep: Alfons snores.", "straight down:", (await now()).say);
  await page.click("#undo");
  await move(0, 2);
  await goodNight();
  await move(1, 5);
  await look("past Alfons");
  await goodNight();
  await move(2, 4);
  s = await now();
  check(s.ill === 0, "in the rain:", s.say);
  await goodNight();
  await goodNight();
  s = await now();
  check(s.bad === 0 && s.card === "The harbour!", "past Alfons in three evenings:", JSON.stringify(s));
  await look("past Alfons is done");
  await page.click("#nx");
  await page.waitForFunction(() => ship.mode === "plan" && ship.week.id === "gum");
  check(!(await fits()), "the money week doesn't fit:", await fits());
  s = await now();
  check(s.purse === "5→4" && s.ill === 2, "begins with", JSON.stringify(s));
  await look("gum or a new one");
  check(
    await page.evaluate(() => {
      const purse = document.getElementById("purse"),
        r = purse.getBoundingClientRect();
      return [...purse.children].every((e) => {
        const q = e.getBoundingClientRect();
        return q.left >= r.left && q.right <= r.right && q.top >= r.top && q.bottom <= r.bottom;
      });
    }),
    "the purse is too small for what is in it",
  );
  await page.click("#purse");
  check((await now()).say.startsWith("Whoever sleeps well earns a coin"), "the purse says", (await now()).say);
  await buy(2, 1);
  check((await now()).purse === "1→2", "a new porthole costs:", (await now()).purse);
  await buy(2, 1);
  check((await now()).purse === "5→4", "given back:", (await now()).purse);
  await move(0, 2);
  await buy(2, 0);
  s = await now();
  check(s.ill === 0 && s.purse === "3→4", "one change and one piece of gum:", JSON.stringify(s));
  await look("one piece of gum");
  await goodNight();
  s = await now();
  check(s.purse === "4→4" && s.say === "Nila gets wet.", "the gum is gone in the morning:", JSON.stringify(s));
  await move(1, 3);
  await goodNight();
  s = await now();
  check(s.purse === "5→4" && s.ill === 2, "on the first hot evening:", JSON.stringify(s));
  await buy(0, 1);
  check((await now()).ill === 0, "one new fan for everybody:", (await now()).say);
  for (let i = 0; i < 3; i++) await goodNight();
  s = await now();
  check(s.bad === 0 && s.card === "The harbour!", "gum once and one new fan:", JSON.stringify(s));
  check((await page.evaluate(() => ship.save.done.gum)) === 3, "stars for the money week");

  /* a new porthole first: too little is left for a fan. The card names an evening and how much was enough */
  await begin("gum");
  await buy(2, 1);
  await goodNight();
  await goodNight();
  await buy(1, 1);
  s = await now();
  check(
    s.say === "There isn't enough money for that. Henrik and Amara are too hot.",
    "a fan without money:",
    JSON.stringify(s),
  );
  check(!(await fits()), "the ship under a refused fan:", await fits());
  await look("no money for a fan");
  for (let i = 0; i < 5 && (await now()).mode === "plan"; i++) await goodNight();
  s = await now();
  check(s.card === "Too many bad nights", "a new porthole first:", JSON.stringify(s));
  await page.waitForSelector("#bk");
  check((await page.textContent("#bk")) === "Back to Wednesday evening", "goes", await page.textContent("#bk"));
  await look("a new porthole first");

  /* a new porthole, string once, and then a hot night with two coins in the purse: both reasons are on the card */
  await begin("gum");
  await buy(2, 1);
  await goodNight();
  await goodNight();
  await buy(1, 0);
  for (let i = 0; i < 5 && (await now()).mode === "plan"; i++) await goodNight();
  await page.waitForSelector("#bk");
  check(
    (await page.textContent("#card p")).endsWith(
      "On Thursday evening everything could still be saved. String for 2 coins would have helped." +
        "The new porthole on Monday was too expensive: those coins were missing later.",
    ),
    "string that was missing:",
    await page.textContent("#card p"),
  );
  await look("string would have helped");

  /* gum and then a new porthole, and nobody has moved: the card says how little was enough */
  await begin("gum");
  await buy(2, 0);
  await goodNight();
  await buy(2, 1);
  for (let i = 0; i < 5 && (await now()).mode === "plan"; i++) await goodNight();
  await page.waitForSelector("#bk");
  check(
    (await page.textContent("#card p")).endsWith(
      "On Tuesday evening everything could still be saved, without buying anything.",
    ),
    "gum and a new porthole:",
    await page.textContent("#card p"),
  );
  await look("nothing to buy was enough");

  /* not enough for everybody: one of them sweats on Monday, and the two coins are for the rain */
  const text = () => page.textContent("#card p");
  await begin("sweat");
  check(!(await fits()), "the week with two coins doesn't fit:", await fits());
  s = await now();
  check(s.purse.startsWith("2→") && s.ill === 2, "two coins, and two are too hot:", JSON.stringify(s));
  await look("only two coins");
  await move(0, 2);
  check((await now()).ill === 1, "after one change:", (await now()).say);
  await goodNight();
  await move(1, 3);
  await buy(2, 0);
  s = await now();
  check(s.ill === 0 && s.purse === "0→1", "the gum on Tuesday:", JSON.stringify(s));
  for (let i = 0; i < 3; i++) await goodNight();
  check((await now()).card === "The harbour!" && (await now()).bad === 1, "one heart:", JSON.stringify(await now()));
  check((await text()).includes("It can't be done with fewer"), "three stars with a heart less:", await text());
  check((await page.evaluate(() => ship.save.done.sweat)) === 3, "stars with the one heart it costs");
  await look("the best there is");
  /* string on Monday, and everybody sleeps: in the rain nothing is left for gum */
  await begin("sweat");
  await buy(0, 0);
  check((await now()).ill === 0, "string for the fan:", (await now()).say);
  await goodNight();
  await move(0, 2);
  await goodNight();
  await move(1, 3);
  for (let i = 0; i < 2; i++) await goodNight();
  s = await now();
  check(s.card === "The harbour!" && s.bad === 2, "string on Monday:", JSON.stringify(s));
  check(
    (await text()).endsWith("On Monday evening a better week was still possible, without buying anything."),
    "string on Monday says",
    await text(),
  );
  await look("string on Monday");

  /* other weather every night: Alfons and Gregor change places, and string or gum is for the nights in which that isn't enough */
  await begin("changes");
  check(!(await fits()), "three cabins and the shop don't fit:", await fits());
  await look("other weather every night");
  await buy(0, 0);
  check((await now()).ill === 0, "string on the hot Monday:", (await now()).say);
  await goodNight();
  check(!(await fits()), "three cabins and two portholes don't fit:", await fits());
  /* the longest sentence there is, and the panel stays as high as the ship was fitted to */
  const high = () => page.evaluate(() => document.getElementById("panel").offsetHeight),
    was = await high();
  await move(4, 1);
  await buy(2, 1);
  s = await now();
  check(
    s.say === "There isn't enough money for that. Gregor gets wet. Henrik can't sleep: Alfons snores.",
    "no money for a new porthole:",
    s.say,
  );
  check((await high()) === was, "the panel grows with its words:", was, await high());
  await look("the longest sentence");
  /* and with the soup, which nobody can pay any more */
  await buy(1, 0);
  s = await now();
  check(s.say.endsWith("No money left for the soup."), "no money for the soup:", s.say);
  check((await high()) === was, "the panel grows with the soup:", was, await high());
  check(!(await fits()), "the ship under the longest words:", await fits());
  await look("no soup either");
  await buy(2, 1);
  s = await now();
  check(s.say === "Not enough for both. Tap the first one again to give it back.", "no money for both:", s.say);
  await page.click("#undo");
  await move(4, 3);
  await buy(2, 0);
  s = await now();
  check(s.ill === 0, "gum on the wet Tuesday:", JSON.stringify(s));
  await look("gum on Tuesday");
  await goodNight();
  await move(0, 5);
  check((await now()).ill === 0, "Gregor under the fan:", (await now()).say);
  await goodNight();
  await move(0, 5);
  await buy(2, 0);
  await goodNight();
  await move(0, 5);
  await goodNight();
  s = await now();
  check(s.bad === 0 && s.card === "The harbour!", "a change every evening:", JSON.stringify(s));
  await look("other weather is done");
  /* gum and string for everybody, and nobody has moved: the coins of Tuesday would have been for the new fan */
  await begin("gum");
  for (const i of [2, 2, 1, 1]) {
    await buy(i, 0);
    await goodNight();
  }
  await goodNight();
  s = await now();
  check(s.card === "The harbour!" && s.bad === 2, "only gum and string:", JSON.stringify(s));
  check(
    (await text()).endsWith("On Tuesday evening a better week was still possible, without buying anything."),
    "only gum and string says",
    await text(),
  );
};
/** What the visits of Quiet nights at sea do again and again. */
const atSea = async (page) => {
  await toShip(page);
  const move = await overBeds(page);
  return {
    move,
    begin: (id, anew) => page.evaluate(([id, anew]) => ship.start(id, anew), [id, anew]),
    now: () =>
      page.evaluate(() => ({
        beds: ship.beds.join(""),
        d: ship.state.d,
        ill: ship.why.filter(Boolean).length,
        bad: ship.state.bad,
        purse: ship.state.purse,
        left: ship.state.left.join(""),
        say: document.getElementById("say").textContent,
        card: document.getElementById("card").hidden ? "" : document.querySelector("#card h2").textContent,
      })),
    tapOn: async (who) =>
      page.touchscreen.tap(
        ...(await page.evaluate((who) => ship.at(ship.beds[ship.week.people.findIndex((p) => p.who === who)]), who)),
      ),
    goodNight: async () => {
      await page.click("#sleep");
      await page.evaluate(() => {
        for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
      });
    },
  };
};
/** Quiet nights at sea: Amara learns on the right day, too early, and never. */
const earnOrLearn = async (page, check, look) => {
  const { move, begin, now, tapOn, goodNight } = await atSea(page),
    fits = async (when) => check(!(await shipFits(page)), when, "the ship doesn't fit:", await shipFits(page)),
    work = () => page.click("#shop [data-p]"),
    gum = (i) => page.click(`#shop [data-i="${i}"][data-good="0"]`),
    purse = () => page.textContent("#purse"),
    says = async (when, words) => check((await now()).say.includes(words), when, "says", (await now()).say);
  await begin("learn");
  await says("Monday", "Amara has to learn for a day before Thursday. Then she earns 2 coins a day.");
  await fits("on Monday");
  await look("earn or learn");
  check((await purse()) === "1→2", "the purse if all four earn:", await purse());
  await work();
  check((await purse()) === "1→1", "the purse if Amara learns:", await purse());
  check((await page.getAttribute("#shop [data-p]", "aria-pressed")) === "true", "nobody sees that Amara learns");
  await page.click("#undo");
  check((await purse()) === "1→2", "the arrow doesn't take it back:", await purse());
  await tapOn("amara");
  await says("a tap on Amara", "Has to learn for one more day before the exam.");
  await fits("with Amara's description");
  await move(2, 0);
  await goodNight();
  await move(3, 1);
  await tapOn("nila");
  await gum(2);
  await says(
    "Tuesday, before she learns",
    "Everybody will sleep well tonight. The longer Amara waits with learning, the later the 2 coins a day come.",
  );
  await fits("on Tuesday, before she learns");
  await look("Tuesday, a day later is too late for the purse");
  await work();
  check(!(await now()).say.includes("The longer"), "Amara learns, and the page still says", (await now()).say);
  await fits("on Tuesday");
  await look("Tuesday, gum and a book");
  check((await now()).ill === 0 && (await purse()) === "0→0", "Tuesday:", JSON.stringify(await now()), await purse());
  await page.click("#sleep");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.mode !== "day"; n++) ship.tick(0.05);
    for (let n = 0; n < 24; n++) ship.tick(0.05);
  });
  await says("the morning after learning", "Amara has learned enough, and earns 2 from now on.");
  await look("the morning after learning");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
  });
  check(
    (await now()).left === "0000" && !(await page.isVisible("#shop [data-p]")),
    "Amara still has to learn:",
    JSON.stringify(await now()),
  );
  check((await purse()) === "0→2", "with her raise:", await purse());
  await tapOn("amara");
  await says("a tap on Amara afterwards", "Has learned enough for the exam.");
  /* left here and come back: also what she has learned */
  const was = await now();
  await page.reload();
  await page.waitForFunction(() => window.ship?.mode === "menu");
  const again = await overBeds(page);
  await begin("learn");
  check(
    (await now()).beds === was.beds && (await now()).left === "0000" && (await now()).purse === 0,
    "goes on with",
    JSON.stringify(await now()),
  );
  await goodNight();
  await again(3, 0);
  await goodNight();
  await again(2, 1);
  await gum(0);
  await goodNight();
  let s = await now();
  check(s.card === "The harbour!" && s.bad === 0, "earn first, then learn:", JSON.stringify(s));
  check((await page.textContent("#card p")).startsWith("Amara passed the exam!"), "nobody says that Amara passed");
  /* at once: then there is no coin for the gum on Tuesday, and the card says what would have been better */
  await begin("learn", true);
  await again(2, 0);
  await work();
  await goodNight();
  await again(3, 1);
  check(
    (await now()).ill === 2 && (await page.locator("#shop .dear").count()) > 0,
    "learned at once:",
    JSON.stringify(await now()),
  );
  await goodNight();
  /* two are wet and one learns: a single coin */
  await begin("learn", true);
  await goodNight();
  await work();
  await page.click("#sleep");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.mode !== "day"; n++) ship.tick(0.05);
    for (let n = 0; n < 24; n++) ship.tick(0.05);
  });
  await says("a morning with one coin", "1 coin earned, and 3 for the soup.");
  /* never */
  await begin("learn", true);
  await again(2, 0);
  await goodNight();
  await again(3, 1);
  await gum(2);
  await goodNight();
  await says("the last evening for it", "If Amara doesn't learn tomorrow, the exam is lost.");
  await fits("on the last evening for it");
  await look("the last evening for it");
  await goodNight();
  s = await now();
  const text = await page.textContent("#card p");
  check(s.card === "Not enough learned", "never learned:", JSON.stringify(s));
  check(text.startsWith("Amara hasn't learned enough, and fails the exam."), "never learned, and the card says", text);
  check(text.includes("It would have helped to let Amara learn."), "never learned, and the card says", text);
  await look("never learned");
  await page.click("#bk");
  await work();
  check(!(await now()).say.includes("the exam is lost"), "back on Wednesday, she learns:", (await now()).say);
  await page.click("#home");
  await look("the rules with learning");
};
/** Taps around in the cabin with the first broken thing of this kind until the ship says these words. Gives what it said last. */
const tapBroken = async (page, kind, words) => {
  const spot = await page.evaluate((kind) => {
    const { week } = ship,
      i = week.faults.findIndex((f) => f.kind === kind),
      /* the fan hangs on the left, the porthole on the right, and both where the cabin has only one of them */
      [a, b] = [ship.at(week.faults[i].cabin * 2), ship.at(week.faults[i].cabin * 2 + 1)],
      out = [];
    for (let x = a[0]; x < b[0]; x += 12) for (let y = a[1] - 80; y < a[1]; y += 12) out.push([x, y]);
    return out;
  }, kind);
  let found = "";
  for (const [x, y] of spot) {
    await page.touchscreen.tap(x, y);
    if ((found = await page.textContent("#say")).endsWith(words)) break;
  }
  return found;
};
/** Quiet nights at sea: Nila mends with her own hands, once without having to choose and once with two things to choose from. */
const withHerHands = async (page, check, look) => {
  const { move, begin, now, tapOn, goodNight } = await atSea(page),
    fits = async (when) => check(!(await shipFits(page)), when, "the ship doesn't fit:", await shipFits(page)),
    mend = () => page.click("#shop [data-p]"),
    shop = () => page.evaluate(() => ship.shop.join()),
    prices = () =>
      page.evaluate(() => [...document.querySelectorAll('#shop [data-good="0"] i')].map((e) => e.textContent).join()),
    purse = () => page.textContent("#purse"),
    says = async (when, words) => check((await now()).say.includes(words), when, "says", (await now()).say);
  await begin("hands");
  await says("Monday", "Nila can mend one thing each evening, but then she brings no coin.");
  check((await page.locator("#shop [data-p]").count()) === 0, "nothing to mend, and Nila is asked");
  await fits("on Monday");
  await look("with her own hands");
  await tapOn("nila");
  await says("a tap on Nila", "Can mend one thing each evening, but then brings no coin.");
  await fits("with Nila's description");
  await move(2, 4);
  await goodNight();
  await move(3, 5);
  check((await now()).ill === 1, "Gregor lies in the rain:", JSON.stringify(await now()));
  await look("Nila could mend it");
  await mend();
  check((await shop()) === "4,0,16" && (await prices()) === "0", "one thing to mend:", await shop(), await prices());
  check((await now()).ill === 0 && (await purse()) === "3→2", "she mends the porthole:", await purse());
  await fits("on Tuesday");
  await look("Nila mends the porthole");
  /* it costs nothing tonight, so no price is named */
  let said = await tapBroken(page, 2, "The gum holds till morning.");
  check(said === "The gum holds till morning.", "a tap on the gum says", said);
  /* and back again: three coins would be enough for gum, too */
  await mend();
  check((await shop()) === "4,0,0" && (await purse()) === "1→1", "without her hands:", await shop(), await purse());
  await page.click('#shop [data-i="2"][data-good="0"]');
  check((await shop()) === "0,0,0" && (await purse()) === "3→2", "without the gum:", await shop(), await purse());
  await mend();
  await page.click('#shop [data-i="2"][data-good="0"]');
  check((await shop()) === "0,0,0", "nothing is left to mend, and her hands stay busy:", await shop());
  await mend();
  await page.click("#sleep");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.mode !== "day"; n++) ship.tick(0.05);
    for (let n = 0; n < 24; n++) ship.tick(0.05);
  });
  await says("the morning after", "4 coins earned, and 5 for the soup.");
  await look("the morning after mending");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
  });
  await move(0, 2);
  await goodNight();
  await move(0, 2);
  await mend();
  await says("two things to mend", "What should Nila mend? Tap gum or string.");
  check(
    (await prices()) === "0,0" && (await purse()) === "2→0",
    "before one is chosen:",
    await prices(),
    await purse(),
  );
  await fits("with two things to mend");
  await look("what should Nila mend");
  await page.click('#shop [data-i="0"][data-good="0"]');
  check((await shop()) === "1,0,16" && (await prices()) === "0,2", "the string by hand:", await shop(), await prices());
  said = await tapBroken(page, 1, "The string holds till morning.");
  check(said === "The string holds till morning.", "a tap on the string says", said);
  check((await now()).ill === 0 && (await purse()) === "2→1", "Thursday:", JSON.stringify(await now()), await purse());
  await goodNight();
  /* left here and come back */
  await page.reload();
  await page.waitForFunction(() => window.ship?.mode === "menu");
  const again = await overBeds(page);
  await begin("hands");
  check((await now()).d === 4 && (await now()).purse === 1, "goes on with", JSON.stringify(await now()));
  await again(0, 2);
  await goodNight();
  let s = await now();
  check(s.card === "The harbour!" && s.bad === 0, "with her own hands:", JSON.stringify(s));
  /* nobody mends anything, and nobody moves: the card says what her hands could have done */
  await begin("hands", true);
  await again(2, 4);
  await goodNight();
  await again(3, 5);
  await page.click("#home");
  await fits("under the rules");
  const rules = await page.textContent("#card p");
  check(
    rules.includes("Nila can mend one thing each evening, but then brings no coin the next day."),
    "the rules say",
    rules,
  );
  await look("the rules with a mender");
};
/** Quiet nights at sea: the last week, with everything in it. Once the good way, and once with six buttons beside each other. */
const everythingAtOnce = async (page, check, look) => {
  const { move, begin, now, goodNight } = await atSea(page),
    fits = async (when) => check(!(await shipFits(page)), when, "the ship doesn't fit:", await shipFits(page)),
    other = (who) =>
      page.evaluate(
        (who) => document.querySelector(`#shop [data-p="${ship.week.people.findIndex((p) => p.who === who)}"]`).click(),
        who,
      ),
    gum = (i) => page.click(`#shop [data-i="${i}"][data-good="0"]`),
    purse = () => page.textContent("#purse"),
    evening = async (day, coins) => {
      const s = await now();
      check(s.ill === 0 && (await purse()) === coins, day, "with the best way:", JSON.stringify(s), await purse());
      await fits(day);
      await look(day);
      await goodNight();
    };
  await begin("everything");
  await fits("on Monday");
  await look("everything at once");
  await other("nila");
  await other("amara");
  await evening("Monday", "3→1");
  await fits("on Tuesday");
  await move(2, 1);
  await other("nila");
  await evening("Tuesday", "1→2");
  await move(4, 2);
  await other("nila");
  await gum(0);
  await evening("Wednesday", "2→3");
  await move(3, 5);
  await evening("Thursday", "3→4");
  await move(3, 5);
  await gum(0);
  await evening("Friday", "2→1");
  let s = await now();
  check(s.card === "The harbour!" && s.bad === 0, "everything at once:", JSON.stringify(s));
  const text = await page.textContent("#card p");
  check(text.startsWith("Amara passed the exam!"), "the last card says", text);
  await look("the last card");
  check(!(await page.locator("#card #nx").count()), "there is a next week after the last one");
  /* Amara hasn't learned by the time the rain comes: that is the fullest page there is */
  await begin("everything", true);
  await gum(1);
  await goodNight();
  await move(2, 1);
  await other("nila");
  await goodNight();
  s = await now();
  check(
    (await page.locator("#shop button").count()) === 6,
    "on a wet Wednesday there are",
    await page.locator("#shop button").count(),
    "buttons",
    JSON.stringify(s),
  );
  await fits("with six buttons");
  await look("six buttons");
  await other("nila");
  await other("amara");
  await fits("with six buttons and both at work");
  await look("six buttons and both at work");
};
/** Quiet nights at sea: what somebody has to know is said before they need it, and whoever taps through a night doesn't send the next evening away. */
const toldInTime = async (page, check, look) => {
  const { begin, now } = await atSea(page),
    fits = async (when) => check(!(await shipFits(page)), when, "the ship doesn't fit:", await shipFits(page)),
    says = async (when, words) => check((await now()).say.includes(words), when, "says", (await now()).say);
  await begin("snores");
  await says("the second week", "Tap somebody to see what they are like.");
  await fits("in the second week");
  await begin("past");
  await look("Nila sleeps through the noise");
  await begin("gum");
  await says("the first evening with a purse", "Whoever sleeps well earns a coin, and the soup costs 3 a day.");
  await says("the first evening with a purse", "Gum holds till morning, a new one all week.");
  await fits("with the first purse");
  await look("the first purse");
  for (const [kind, words] of [
    [1, "The fan is broken. That only matters on a hot night. String costs 2 coins, a new one 4."],
    [2, "The porthole leaks, and tonight it rains. Gum costs 2 coins, a new one 4."],
  ]) {
    const found = await tapBroken(page, kind, words);
    check(found.endsWith(words), "a tap on what is broken says", found, "and not", words);
  }
  await fits("with the prices");
  await look("the prices");
  /* five times a second on the same button, through the whole night and on */
  await begin("turns", true);
  const button = await page.locator("#sleep").boundingBox(),
    tap = () => page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
  await tap();
  check(await page.evaluate(() => ship.busy), "one tap doesn't begin the night");
  for (let n = 0; n < 60 && (await page.evaluate(() => ship.busy)); n++) {
    await tap();
    await page.evaluate(() => ship.tick(0.3));
  }
  for (let n = 0; n < 5; n++) {
    await page.waitForTimeout(150);
    await tap();
  }
  check(
    (await now()).d === 1 && !(await page.evaluate(() => ship.busy)),
    "tapped through the next evening, too:",
    JSON.stringify(await now()),
  );
  await page.waitForTimeout(900);
  await tap();
  check(await page.evaluate(() => ship.busy), "after a short rest the button still doesn't listen");
};
/** Quiet nights at sea: Gregor has a cold and snores as well. Once with both of them beside somebody else, and then the good way. */
const twoWhoSnore = async (page, check, look) => {
  const { move, begin, now, tapOn, goodNight } = await atSea(page),
    fits = async (when) => check(!(await shipFits(page)), when, "the ship doesn't fit:", await shipFits(page));
  await begin("cold");
  await fits("on Monday");
  check(
    (await now()).say === "Everybody will sleep well tonight. Gregor has a cold and snores, and Alfons comes tomorrow.",
    "Monday evening says",
    (await now()).say,
  );
  await look("Gregor has a cold");
  await tapOn("gregor");
  check(
    (await now()).say.endsWith("Gregor has a cold: this week he snores too, and no noise wakes him."),
    "a tap on Gregor says",
    (await now()).say,
  );
  await fits("with Gregor's description");
  await look("what Gregor has");
  await move(5, 3);
  await goodNight();
  await tapOn("alfons");
  check((await now()).say.includes("Alfons sleeps on when others snore."), "a tap on Alfons says", (await now()).say);
  await fits("with Alfons' description");
  await tapOn("alfons");
  await move(4, 1);
  check(
    (await now()).say === "Henrik can't sleep: Alfons snores. Amara can't sleep: Gregor snores.",
    "with two who snore in two cabins:",
    (await now()).say,
  );
  await look("two cabins awake");
  await begin("cold", true);
  for (const [evening, from, to] of [
    ["Monday", 0, 3],
    ["Tuesday", 4, 1],
    ["Wednesday", 5, 0],
    ["Thursday", 5, 3],
  ]) {
    await move(from, to);
    const s = await now();
    check(s.ill === 0 && !s.card, evening, "with the best change:", JSON.stringify(s));
    await fits(evening);
    if (evening === "Wednesday") await look("both snore together");
    await goodNight();
  }
  const s = await now();
  check(s.card === "The harbour!" && s.bad === 0, "two who snore:", JSON.stringify(s));
  check((await page.evaluate(() => ship.save.done.cold)) === 3, "stars after no bad night");
};
/** Quiet nights at sea: Alfons comes on Tuesday and his bed is kept, Amara goes ashore and hers is free. Then an exam, once after too little sleep. */
const comingAndGoing = async (page, check, look) => {
  const open = () => toShip(page),
    begin = (id, anew) => page.evaluate(([id, anew]) => ship.start(id, anew), [id, anew]),
    now = () =>
      page.evaluate(() => ({
        beds: ship.beds.join(""),
        d: ship.state.d,
        ill: ship.why.filter(Boolean).length,
        bad: ship.state.bad,
        say: document.getElementById("say").textContent,
        card: document.getElementById("card").hidden ? "" : document.querySelector("#card h2").textContent,
      })),
    tap = (x, y) => page.touchscreen.tap(x, y),
    goodNight = async () => {
      await page.click("#sleep");
      await page.evaluate(() => {
        for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
      });
    },
    says = async (what, words) => {
      const { say } = await now();
      check(say.startsWith(words), what, "says", say);
    };
  await open();
  let move = await overBeds(page),
    s;
  const fits = async (when) => check(!(await shipFits(page)), when, "the ship doesn't fit:", await shipFits(page));
  await begin("comes");
  await fits("on Monday");
  const signs = await page.evaluate(() =>
    [...document.querySelectorAll("#days button")].map((b) => b.querySelectorAll("i svg").length).join(""),
  );
  check(signs === "02100", "signs in the calendar:", signs);
  await look("Alfons comes tomorrow");
  /* what is kept, what still holds, and what tomorrow brings */
  await move(0, 4);
  check((await now()).beds === "4051", "a kept bed was taken:", (await now()).beds);
  await says("a kept bed", "This bed is kept: Alfons comes on Tuesday.");
  await move(4, 2);
  check((await now()).beds === "4051", "somebody who isn't aboard was moved:", (await now()).beds);
  const [x, y] = await page.evaluate(() => {
    const [a, b] = [ship.at(4), ship.at(5)];
    /* the porthole hangs between the beds, 208 and 276 - 207 points from the corner of the ship */
    return [a[0] + ((b[0] - a[0]) * (208 - 73)) / 216, a[1] - ((b[0] - a[0]) * (230 - 207)) / 216];
  });
  await tap(x, y);
  await says("the porthole", "The porthole is still tight. It breaks on Tuesday.");
  await page.click("#days button:nth-child(2)");
  await says("Tuesday", "Alfons comes aboard. A porthole breaks. A rainy night");
  await page.click("#days button:nth-child(3)");
  await says("Wednesday", "Amara goes ashore. A hot night");
  await move(0, 5);
  await goodNight();
  /* where there is no room for the news, the trouble alone is said */
  s = (await now()).say;
  check(
    /^(Alfons comes aboard\. A porthole breaks\. )?Alfons gets wet\. Amara can't sleep: Alfons snores\.$/.test(s),
    "Tuesday evening says",
    s,
  );
  await fits("on Tuesday");
  await look("Alfons is there");
  await move(4, 1);
  check((await now()).ill === 0, "with Alfons upstairs:", (await now()).say);
  await goodNight();
  await says("Wednesday evening", "Amara goes ashore. Henrik is too hot.");
  /* her bed is free: Nila takes it. That is one bed for two people in what is kept, and the week still goes on */
  await move(0, 5);
  check((await now()).beds === "1554", "into the bed of somebody who is ashore:", JSON.stringify(await now()));
  await goodNight();
  const was = await now();
  await open();
  move = await overBeds(page);
  await begin("comes");
  check((await now()).beds === was.beds && (await now()).d === 3, "goes on with", JSON.stringify(await now()));
  await page.click("#undo");
  check((await now()).beds === "1504", "back on Wednesday:", JSON.stringify(await now()));
  await move(4, 2);
  await goodNight();
  await goodNight();
  s = await now();
  check(s.card === "The harbour!" && s.bad === 0, "one comes, one goes:", JSON.stringify(s));
  check(!(await page.textContent("#card p")).includes("exam"), "an exam in a week without one");
  await look("one came, one went");
  /* an exam: too little sleep first, and the page says so before the night */
  await page.click("#nx");
  check(!(await shipFits(page)), "the ship with an exam doesn't fit:", await shipFits(page));
  await look("an exam");
  await goodNight();
  await move(5, 1);
  check(
    (await now()).say === "Gregor gets wet. Then there are too few good nights left for Gregor's exam.",
    "before a night that is too much:",
    (await now()).say,
  );
  await fits("before a night that is too much");
  await look("too little sleep");
  await goodNight();
  await fits("with an exam on Wednesday");
  s = (await now()).say;
  check(s.endsWith("There are too few good nights left for Gregor's exam."), "when it is lost already:", s);
  await look("Wednesday with an exam");
  await tap(...(await page.evaluate(() => ship.at(ship.beds[ship.week.people.findIndex((p) => p.who === "gregor")]))));
  /* when the words need more room the ship is measured anew, and its picture stays until the next one is drawn */
  const painted = await page.evaluate(() => {
    const cv = document.getElementById("cv"),
      small = new OffscreenCanvas(1, 1).getContext("2d");
    ship.tick(0.05);
    window.dispatchEvent(new Event("resize"));
    small.drawImage(cv, cv.width / 2, cv.height / 2, 1, 1, 0, 0, 1, 1);
    return small.getImageData(0, 0, 1, 1).data[3];
  });
  check(painted === 255, "the ship is wiped away when the words need more room");
  await fits("with Gregor's description");
  await look("Gregor's description");
  await goodNight();
  s = await now();
  check(s.card === "Too tired", "after too few good nights:", JSON.stringify(s));
  const text = await page.textContent("#card p");
  check(
    text === "Gregor falls asleep over the exam paper.On Tuesday evening everything could still be saved.",
    "after too few good nights it says",
    text,
  );
  await look("failed");
  await page.click("#ag");
  await move(4, 3);
  await goodNight();
  await move(3, 1);
  check((await now()).ill === 1 && !(await now()).say.includes("exam"), "only Nila gets wet:", (await now()).say);
  await goodNight();
  await move(0, 5);
  /* the morning before he leaves: nothing above his head may reach behind the calendar */
  await page.click("#sleep");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.mode !== "day"; n++) ship.tick(0.05);
    for (let n = 0; n < 20; n++) ship.tick(0.05);
  });
  await look("the morning before the exam");
  await page.evaluate(() => {
    for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
  });
  await says("Thursday evening", "Gregor goes ashore. Gregor has an exam.");
  await move(5, 1);
  await goodNight();
  s = await now();
  check(s.card === "The harbour!" && s.bad === 1, "the exam is passed:", JSON.stringify(s));
  check((await page.textContent("#card p")).startsWith("Gregor passed the exam!"), "nobody says that Gregor passed");
  check((await page.evaluate(() => ship.save.done.exam)) === 3, "the best week there is has fewer than three stars");
  await look("passed");
};
/** Quiet nights at sea: somebody leaves in the middle of a week, twice, and goes on where they stopped, also back over a night. */
const weekLeft = async (page, check, look) => {
  const open = () => toShip(page),
    now = () =>
      page.evaluate(() => ({
        week: ship.week.id,
        beds: ship.beds.join(""),
        d: ship.state.d,
        bad: ship.state.bad,
        purse: ship.state.purse,
        whole: ship.state.whole,
      })),
    say = () => page.textContent("#say"),
    goodNight = async () => {
      await page.click("#sleep");
      await page.evaluate(() => {
        for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
      });
    },
    left = () => page.evaluate(() => JSON.parse(localStorage.ship ?? "{}").left ?? {});
  await open();
  check((await page.textContent("#go")) === "Play", "a new one is asked to", await page.textContent("#go"));
  /* the first week is won, so the fourth is open */
  await page.evaluate(() => (localStorage.ship = JSON.stringify({ done: { turns: 1 } })));
  await open();
  await page.click('#chapters [data-id="gum"]');
  check(!Object.keys(await left()).length, "a week that has only begun is kept");
  /* one wet night, then a new porthole */
  await page.evaluate(() => ship.put(0, 2));
  await goodNight();
  await page.click('#shop [data-i="2"][data-good="1"]');
  await goodNight();
  const was = await now();
  check(was.d === 2 && was.bad > 0 && was.whole === 4, "after two nights:", JSON.stringify(was));
  await open();
  check((await page.textContent("#go")) === "Go on with 2-1", "the menu says", await page.textContent("#go"));
  await look("menu");
  await page.click("#go");
  check(JSON.stringify(await now()) === JSON.stringify(was), "goes on with", JSON.stringify(await now()));
  check((await say()).startsWith("You go on where you stopped."), "says", await say());
  await look("goes on");
  /* back over a night, and that is kept, too */
  await page.click("#undo");
  check((await now()).d === 1 && (await now()).whole === 0, "back over a night:", JSON.stringify(await now()));
  await open();
  await page.click('#chapters [data-id="gum"]');
  check((await now()).d === 1, "after going back it goes on on evening", (await now()).d);
  /* another week in between leaves this one alone */
  await page.evaluate(() => ship.start("turns"));
  await goodNight();
  check(Object.keys(await left()).join() === "gum,turns", "two weeks are kept:", Object.keys(await left()).join());
  await open();
  check((await page.textContent("#go")) === "Go on with 1-1", "the last one first:", await page.textContent("#go"));
  /* begun anew */
  await page.click("#go");
  await page.click("#home");
  await page.click("#ag");
  check((await now()).d === 0 && !(await left()).turns, "begun anew it is on evening", (await now()).d);
  /* to the end: nothing to go on with */
  for (let i = 0; i < 9 && (await page.evaluate(() => ship.mode)) === "plan"; i++) await goodNight();
  check((await page.evaluate(() => ship.mode)) === "over" && !(await left()).turns, "a week that is over is kept");
  /* what can't be read, or doesn't fit this week any more, begins on Monday */
  for (const text of ["zzzz", "012300.99", 7]) {
    await page.evaluate((v) => (localStorage.ship = JSON.stringify({ done: {}, left: { turns: v } })), text);
    await open();
    check((await page.textContent("#go")) === "Play", "with", text, "the menu says", await page.textContent("#go"));
    await page.click("#go");
    check((await now()).d === 0, "with", text, "it begins on evening", (await now()).d);
  }
};
/** Quiet nights at sea: a week with a finger. Thinking only of tonight costs a heart, the card knows the evening it began, and from there it is
    done without one. A ship with three cabins fits too. */
const aWeekAtSea = async (page, check, look) => {
  /* the ad to its end: two nights with gum, and then it is the player's turn */
  await page.goto(`${origin}${SITE}quiet-nights/index.html`);
  await page.waitForFunction(() => window.ship?.mode === "ad");
  const cap = () => page.textContent("#cap"),
    on = (seconds) =>
      page.evaluate((n) => {
        for (let i = 0; i < n * 20; i++) ship.tick(0.05);
      }, seconds);
  check((await cap()) === "Only 1% can stop the water!", "the ad begins with", await cap());
  /* until the words change, not for so many seconds: a slow computer draws in between */
  const until = async (words) => {
    for (let i = 0; i < 80 && (await cap()) !== words; i++) await on(0.1);
    check((await cap()) === words, "the ad says", await cap(), "and not", words);
  };
  await until("SO SMART!!");
  await on(1.6);
  await look("ad, the bubble grows");
  await until("WHYYY??");
  await look("ad, it bursts");
  for (let i = 0; i < 40 && (await page.evaluate(() => ship.mode)) === "ad"; i++) await on(0.5);
  check((await page.textContent("#card h2")) === "Your turn", "after the ad:", await page.textContent("#card"));
  await look("your turn");
  await page.click("#lv");
  await page.reload();
  await page.waitForFunction(() => window.ship?.mode === "menu");
  await page.click("#go");
  await page.waitForFunction(() => window.ship?.mode === "plan");
  const drag = await overBeds(page),
    now = () =>
      page.evaluate(() => ({
        beds: ship.beds.join(""),
        bad: ship.state.bad,
        d: ship.state.d,
        mode: ship.mode,
        ill: ship.why.filter(Boolean).length,
        say: document.getElementById("say").textContent,
        hearts: document.querySelectorAll("#hearts span:not(.gone)").length,
      })),
    goodNight = async () => {
      await page.click("#sleep");
      await page.evaluate(() => {
        for (let n = 0; n < 400 && ship.busy; n++) ship.tick(0.05);
      });
    },
    /* every bed lies between the calendar and the words below */
    fits = () =>
      page.evaluate(() => {
        const high = document.getElementById("days").getBoundingClientRect().bottom,
          low = document.getElementById("panel").getBoundingClientRect().top,
          k = (ship.at(1)[0] - ship.at(0)[0]) / 216;
        return ship.week.beds.flatMap((_, c) => {
          const y = ship.at(c * 2)[1];
          return y - 56 * k < high - 1 || y + 74 * k > low + 1 || k < 0.95 ? [`cabin ${c}, ${k} as large`] : [];
        });
      });
  check(!(await fits()).length, "two cabins don't fit:", await fits());
  check(
    (await now()).ill === 1 && (await now()).say.startsWith("Henrik is too hot."),
    "begins with",
    (await now()).say,
  );
  await look("the first evening");
  await drag(1, 2);
  let s = await now();
  check(s.beds === "0123" && s.ill === 0, "after dragging Henrik to Nila:", s.beds, s.say);
  /* the second change of an evening takes the first one back, and says who goes back and who can't sleep like this */
  await drag(0, 3);
  s = await now();
  check(
    s.beds === "3210" &&
      s.say === "Only one change an evening, so Nila and Henrik go back. Henrik and Amara are too hot.",
    "a second change in one evening:",
    s.beds,
    s.say,
  );
  await look("a second change");
  await page.click("#undo");
  check((await now()).beds === "0213", "taken back:", (await now()).beds);
  /* also within one cabin: there is never more than one change */
  await drag(0, 1);
  await drag(2, 3);
  check((await now()).beds === "0312", "a change upstairs and then one downstairs:", (await now()).beds);
  await page.click("#undo");
  await page.click("#days button:nth-child(2)");
  check((await now()).say === "A calm night: nobody minds.", "a tap on Tuesday says", (await now()).say);
  /* whoever taps one after the other to get to know them moves nobody */
  for (const [bed, who] of [
    [1, "Henrik"],
    [2, "Nila"],
    [0, "Gregor"],
  ]) {
    await page.touchscreen.tap(...(await page.evaluate((b) => ship.at(b), bed)));
    check((await now()).say.startsWith(who), "a tap on", who, "says", (await now()).say);
  }
  check((await now()).beds === "0213", "after three taps:", (await now()).beds);
  await drag(1, 2);
  await goodNight();
  await goodNight();
  await drag(0, 2);
  check((await now()).ill === 1, "on a rainy evening after a lazy one everybody sleeps");
  await goodNight();
  s = await now();
  check(s.bad === 1 && s.hearts === 2 && s.d === 3, "after one bad night:", JSON.stringify(s));
  await goodNight();
  await drag(0, 2);
  await goodNight();
  await page.waitForSelector("#card .go:visible");
  check(
    (await page.textContent("#card p")).includes("On Tuesday evening"),
    "the card:",
    await page.textContent("#card"),
  );
  check((await page.evaluate(() => ship.save.done.turns)) === 2, "stars after one bad night");
  await look("the harbour");
  await page.waitForFunction(() => document.getElementById("card").style.pointerEvents !== "none");
  await page.click("#bk");
  s = await now();
  check(s.d === 1 && s.bad === 0 && s.hearts === 3, "back on Tuesday:", JSON.stringify(s));
  for (const [from, to] of [
    [0, 2],
    [1, 3],
    [0, 2],
    [1, 3],
  ]) {
    await drag(from, to);
    check((await now()).ill === 0, "a clean week, but on evening", (await now()).d, (await now()).say);
    await goodNight();
  }
  await page.waitForSelector("#card .go:visible");
  check((await page.evaluate(() => JSON.parse(localStorage.ship).done.turns)) === 3, "a week without a bad night");
  /* three cabins, as later weeks will have them: as large as two, and the deck comes in the morning */
  await page.evaluate(() => {
    const two = ship.weeks[0];
    ship.weeks.push({
      ...two,
      id: "tall",
      beds: [2, 2, 2],
      people: [...two.people, ...two.people.slice(1, 3)],
      start: [0, 1, 0, 1, 2, 2],
    });
    ship.start("tall");
  });
  check(!(await fits()).length, "three cabins don't fit:", await fits());
  await look("three cabins");
  await drag(5, 1);
  check((await now()).beds.endsWith("41") || (await now()).beds.includes("5"), "the lowest cabin:", (await now()).beds);
  await page.click("#sleep");
  await page.evaluate(() => {
    while (ship.mode !== "day") ship.tick(0.05);
    for (let n = 0; n < 20; n++) ship.tick(0.05);
  });
  await look("three cabins in the morning");
};

/** Everything fits in this flat: a half-furnished home is as it was after the list and after a reload, and empty when one wants it so. */
const halfAHome = async (page, check, look) => {
  const home = `${origin}${SITE}everything-fits/index.html`,
    state = () =>
      page.evaluate(() =>
        JSON.stringify([flat.spots.map((s) => s && [s.turn % 4, s.x, s.y]), flat.turns.map((t) => t % 4)]),
      ),
    empty = () => page.evaluate(() => flat.spots.every((s) => !s)),
    begin = (id) => page.evaluate((id) => flat.start(id), id);
  await page.goto(home);
  await page.waitForSelector("#skip:visible");
  /* an old save, from before homes were kept */
  await page.evaluate(() =>
    localStorage.setItem("flat", JSON.stringify({ done: { a1: 1 }, seen: true, today: { day: 0, row: 0 } })),
  );
  await page.reload();
  await page.waitForSelector("#go:visible");
  for (const id of ["a4", "g1", "today"]) {
    await begin(id);
    check(await empty(), id, "doesn't begin empty");
    await page.evaluate(() => {
      const { keys, pieces } = flat.f;
      for (let i = 0; i < pieces.length / 2; i++) flat.put(i, keys[0][i]);
    });
    const was = await state();
    await page.click("#home");
    await page.click("#lv");
    await begin("a2");
    await page.evaluate(() => flat.menu());
    await begin(id);
    check((await state()) === was, id, "is another one after the list:", await state(), "and not", was);
    await page.reload();
    await page.waitForSelector("#go:visible");
    await begin(id);
    check((await state()) === was, id, "is another one after a reload:", await state(), "and not", was);
    await page.waitForTimeout(300);
    await look(`half a home ${id}`);
    /* emptied, it stays empty */
    await page.click("#home");
    await page.click("#ag");
    check(await empty(), id, "can't be emptied");
    await page.evaluate(() => flat.menu());
    await begin(id);
    check(await empty(), id, "was emptied and is full again");
  }
  /* finished, it begins empty */
  await begin("a2");
  await page.evaluate(() => flat.f.keys[0].forEach((s, i) => flat.put(i, s)));
  check((await page.evaluate(() => flat.mode)) === "party", "a full home is not won");
  await page.evaluate(() => flat.menu());
  await begin("a2");
  check(await empty(), "a finished home doesn't begin empty");
  /* yesterday's home says nothing about today's, and goes */
  const left = await page.evaluate(() => {
    flat.start("today");
    flat.put(0, flat.f.keys[0][0]);
    const now = Object.keys(flat.save.left ?? {}).find((k) => k.startsWith("today-")),
      yesterday = `today-${now?.slice(6) - 1}`;
    flat.save.left = { [yesterday]: flat.save.left?.[now] };
    flat.start("today");
    return { empty: flat.spots.every((s) => !s), keys: Object.keys(flat.save.left) };
  });
  check(left.empty && !left.keys.length, "yesterday's home is still there", JSON.stringify(left));
};
/** Everything fits in this flat: a face says whose room it is, while it waits, when it is turned and when it lies in the house. */
const whoseRoom = async (page, check, look) => {
  await page.goto(`${origin}${SITE}everything-fits/index.html`);
  await page.waitForSelector("#skip:visible");
  await page.click("#skip");
  for (const id of ["c3", "c5", "f3", "f5", "h5", "i5", "today"]) {
    const seen = await page.evaluate((id) => {
      const COLOR = {
          Rosa: [255, 159, 182],
          Iris: [143, 211, 234],
          Milo: [255, 226, 138],
          Emil: [168, 217, 154],
          Bo: [245, 143, 134],
        },
        cv = document.getElementById("cv"),
        g = cv.getContext("2d"),
        l = [],
        faces = (when) => {
          for (let i = 0; i < 60; i++) flat.tick(1 / 20);
          const dpr = cv.width / innerWidth;
          flat.f.pieces.forEach((p, i) => {
            if (!p.who) return;
            const a = flat.face?.(i);
            if (!a) return l.push(`no face for ${p.who} ${when}`);
            /* the colour of whoever it is, between the head and the frame */
            const r = Math.floor(15 * a.s * dpr),
              x = Math.round(a.x * dpr),
              y = Math.round(a.y * dpr),
              dots = g.getImageData(x - r, y - r, r * 2 + 1, r * 2 + 1).data;
            let n = 0;
            for (let v = -r; v <= r; v++)
              for (let u = -r; u <= r; u++) {
                const at = ((v + r) * (r * 2 + 1) + u + r) * 4;
                if (Math.hypot(u, v) <= r && COLOR[p.who].every((c, k) => Math.abs(c - dots[at + k]) < 12)) n++;
              }
            if (n < r * 1.5) l.push(`${p.who} ${when}: ${n} dots`);
            if (a.s * 20 < 11) l.push(`${p.who} ${when} is tiny`);
          });
        };
      flat.start(id);
      const who = flat.f.pieces.filter((p) => p.who).length;
      faces("waiting");
      flat.turns.forEach((_, i) => flat.turns[i]++);
      faces("turned");
      /* all but the hall, so that nobody moves in yet */
      flat.f.keys[0].forEach((s, i) => i && flat.put(i, s));
      faces("in the house");
      return { who, bad: l.join("; ") };
    }, id);
    await look(`home ${id}`);
    check(id === "today" || seen.who > 2, "nobody lives in home", id);
    check(!seen.bad, "whose room is it in home", id, seen.bad);
  }
};

/** Dig to the fish: somebody who had finished it finds more levels. A finger fills the bowl of a duck, its door opens, and the wrong
 * duck is named after a loss. */
const ducks = async (page, check, look) => {
  const old = JSON.parse(readFileSync(join(ROOT, "tools/faces-before.json"), "utf8"))["dig-to-the-fish"];
  await page.addInitScript(
    (ids) => {
      if (!localStorage.getItem("digfish"))
        localStorage.setItem(
          "digfish",
          JSON.stringify({ done: Object.fromEntries(ids.map((id) => [id, 3])), known: ["lava"], seen: true }),
        );
    },
    Object.keys(old).slice(0, 27),
  );
  await page.goto(`${origin}${SITE}dig-to-the-fish/index.html`);
  await page.waitForSelector("#go:visible");
  const said = `${await page.locator("#total").textContent()} ${await page.locator("#go").textContent()}`;
  check(said.includes("81 of 147") && said.includes("7-1"), "the old save says", said);
  await look("more levels");
  await page.click("#go");
  await page.click("#ok");
  const pass = (seconds) =>
      page.evaluate((n) => {
        for (let i = 0; i < n * 20 && digfish.mode === "play"; i++) digfish.tick(1 / 20);
      }, seconds),
    dig = async (...line) => {
      const { S, OX, OY } = await page.evaluate(() => digfish.view()),
        at = ([x, y]) => [OX + x * S, OY + y * S];
      await page.mouse.move(...at(line[0]));
      await page.mouse.down();
      for (const p of line.slice(1)) await page.mouse.move(...at(p), { steps: 4 });
      await page.mouse.up();
      await pass(2);
    };
  /* after a menu the picture is there with the next frame. On a busy computer the finger was first, and the line was lost: #560 */
  await page.waitForSelector("#cv:visible");
  await dig([92, 112], [92, 204]);
  check(await page.evaluate(() => digfish.game.open[0] >= 0), "the duck floats, and its door is shut");
  await look("an open door");
  await dig([116, 204], [170, 220], [236, 300], [240, 428]);
  await pass(20);
  await page.waitForSelector("#nx:visible");
  check((await page.evaluate(() => digfish.save.done["the-duck"])) > 0, "the first level with a duck is not kept");
  await page.evaluate(() => digfish.go("which-duck"));
  await dig([130, 104], [118, 166]);
  await pass(20);
  await page.waitForSelector("#card:visible");
  const lost = await page.locator("#card").textContent();
  check(lost.includes("The violet duck let the lava out"), "the wrong duck, and the card says", lost);
  await look("the wrong duck");
};
/** What he carries from scene to scene: a tap uses it, it is no find, the bulb points at it, and it covers no letter. */
const carries = async (page, check, look) => {
  const button = page.locator("#carry"),
    idle = () => page.waitForFunction(() => !spell.busy || spell.stage.out),
    finds = () => page.locator("#count").textContent(),
    word = async (w) => {
      await page.keyboard.type(w.toLowerCase());
      await page.keyboard.press("Enter");
      await idle();
    };
  await page.goto(`${origin}${SITE}spell-your-way-out/index.html`);
  await page.evaluate(() => (localStorage.spell = JSON.stringify({ done: { home: 1 }, known: [], seen: true })));
  await page.reload();
  await page.waitForFunction(() => window.spell);
  /* the scenes that were there before have nothing of it */
  await page.evaluate(() => spell.go("cell"));
  check(!(await button.isVisible()), "he carries something in a scene without it");
  const scenes = await page.evaluate(() => spell.levels.filter((l) => l.carry).map((l) => l.id));
  check(scenes.length === 9, scenes.length, "scenes in which he carries something");
  for (const id of scenes) {
    await page.evaluate((id) => spell.go(id), id);
    /* the letters move to their places first */
    await page.waitForTimeout(350);
    const near = await page.evaluate(() => {
      const r = document.getElementById("carry").getBoundingClientRect(),
        gap = (q) => Math.max(r.left - q.right, q.left - r.right, r.top - q.bottom, q.top - r.bottom);
      return {
        size: Math.min(r.width, r.height),
        gap: Math.min(
          ...[...document.querySelectorAll("#wheel button, #mix")].map((b) => gap(b.getBoundingClientRect())),
        ),
        out: r.right > innerWidth || r.bottom > innerHeight,
      };
    });
    check(
      near.size >= 44 && near.gap >= 2 && !near.out,
      `${id}: the button is small or in the way`,
      JSON.stringify(near),
    );
  }
  await page.evaluate(() => spell.go("cow"));
  await page.waitForTimeout(300);
  check((await button.getAttribute("aria-label")).includes("PRESENT"), "the button doesn't say what it is");
  await look("carries");
  const before = await finds();
  await button.tap();
  await idle();
  check((await finds()) === before, "what he carries counts as a find");
  check(!(await page.evaluate(() => spell.stage.out)), "out with one tap");
  await word("CLOVER");
  check((await finds()) !== before, "a word doesn't count");
  /* the bulb: first a thought, then the button, and never letters that aren't there */
  for (let n = 0; n < 5; n++) await page.locator("#hint").tap();
  check(await button.evaluate((b) => b.classList.contains("ready")), "the bulb doesn't point at what he carries");
  check(!(await page.locator("#word .ghost").count()), "letters to spell for something that he only needs to tap");
  await look("bulb and what he carries");
  await button.tap();
  /* the swap: from then on the frame shows what he got, while he still walks */
  await page.waitForFunction(() => document.getElementById("carry").ariaLabel.includes("COW") || spell.mode === "over");
  check(await page.evaluate(() => spell.mode === "play"), "the frame shows the old thing until the end");
  await look("swapped");
  await page.waitForFunction(() => spell.mode === "over");
  const save = await page.evaluate(() => JSON.parse(localStorage.spell));
  check(save.done.cow === 1 && save.known.join() === "cow.CLOVER", "the save:", JSON.stringify(save));
  /* out of his hands, and the button is gone */
  await page.evaluate(() => spell.go("stone"));
  await word("POT");
  await button.tap();
  await idle();
  check(!(await button.isVisible()), "the stone is in the pot, and he still carries it");
  /* the last word is one he has just used: he thinks of it after the first thing that doesn't help */
  await page.evaluate(() => spell.go("mother"));
  await word("PRESENT");
  const thought = () => page.locator("#say").textContent();
  check(!(await thought()).includes("he knows it already"), "he thinks of it too soon");
  await word("PET");
  check((await thought()).includes("he knows it already"), "after one word that doesn't help he says", await thought());
  await look("he knows the word");
};
/** The start page: a game that is made in Turkish stands among the others for whoever plays in Turkish, and for everybody else at the very end. */
const madeInTurkish = async (page, check, look) => {
  const game = "slide-the-glass",
    lists = () =>
      page.evaluate(
        (game) =>
          [...document.querySelectorAll("ul:has(a.game)")].map((u) => {
            const a = u.querySelector(`a[href^="${game}/"]`);
            return [
              u.previousElementSibling.textContent.trim(),
              a && (a.querySelector(".english")?.textContent ?? "no sign"),
            ];
          }),
        game,
      );
  await page.route(`${origin}${SITE}`, async (r) => {
    const answer = await r.fetch();
    await r.fulfill({
      response: answer,
      body: (await answer.text()).replace(`href="${game}/index.html"`, (href) => `${href} lang="tr"`),
    });
  });
  await page.route(/\/lib\/between\.js$/, async (r) => {
    const answer = await r.fetch();
    await r.fulfill({ response: answer, body: (await answer.text()).replace("ONLY = {", `ONLY = {"${game}":"tr",`) });
  });
  for (const [language, sign, title] of [
    ["en", "TR", "In other languages"],
    ["fa", "TR", JSON.parse(readFileSync("site/texts/fa.json"))["In other languages"]],
    ["tr", "no sign"],
  ]) {
    await page.goto(`${origin}${SITE}`);
    await page.evaluate((l) => (localStorage.language = JSON.stringify(l)), language);
    await page.reload();
    await page.waitForFunction((l) => between.languages.now === l && document.querySelector("#kept, #note"), language);
    const all = await lists(),
      [head, is] = all.find(([, a]) => a) ?? [];
    check(is === sign, language, "the sign on the Turkish game is", is);
    if (title)
      check(all.at(-1)[1] && head === title, language, "the Turkish game is not at the end:", JSON.stringify(all));
    else check(all[0][1], "in Turkish the Turkish game is not among the others:", JSON.stringify(all));
    /* also on the Persian page: otherwise the full stop stands before the last word */
    const runs = await page.evaluate(
      (game) =>
        ["h2", "p"].map((q) => getComputedStyle(document.querySelector(`a.game[href^="${game}/"] ${q}`)).direction),
      game,
    );
    check(
      runs.every((d) => d === "ltr"),
      language,
      "the Turkish tile runs",
      runs.join(),
    );
    if (title) await page.locator(`a[href^="${game}/"]`).scrollIntoViewIfNeeded();
    await look(`made in Turkish ${language}`);
  }
};
/** The start page in any language: the tile of a game that is made in Persian reads from right to left, in letters that are bold. Its stars are in
 *  the language of the page. */
const madeInPersian = async (page, check, look) => {
  const game = "spell-your-way-out-fa";
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}`);
    await page.evaluate((l) => {
      localStorage.language = JSON.stringify(l);
      localStorage.spellfa = JSON.stringify({ done: { "fa-home": 3, "fa-shoes": 2 }, known: [], seen: true });
      localStorage.lastGame = JSON.stringify({ game: "spell-your-way-out-fa", at: "۱-۳ بفرما!", in: "fa" });
    }, language);
    await page.reload();
    await page.waitForFunction((l) => between.languages.now === l && document.querySelector("#kept, #note"), language);
    const is = await page.evaluate((game) => {
      const a = document.querySelector(`a.game[href^="${game}/"]`),
        of = (q, el = a) => getComputedStyle(el.querySelector(q)),
        title = (s) => (/Luckiest/.test(s.fontFamily) ? "the font of the page" : s.fontWeight);
      return {
        text: [of("h2").direction, of("p").direction],
        stars: of("b").direction,
        page: getComputedStyle(document.body).direction,
        got: a.querySelector("b").textContent,
        titles: [title(of("h2")), title(of("h2", document.getElementById("last")))],
      };
    }, game);
    check(
      is.text.every((d) => d === "rtl"),
      language,
      "the Persian tile runs",
      is.text.join(),
    );
    check(is.got && is.stars === is.page, language, "the stars run", is.stars, "and the page", is.page, is.got);
    const font = language === "fa" ? "the font of the page" : "800";
    check(
      is.titles.every((t) => t === font),
      language,
      "the Persian titles have",
      is.titles.join(),
    );
    await look(`made in Persian, card ${language}`);
    await page.locator(`a.game[href^="${game}/"]`).scrollIntoViewIfNeeded();
    await look(`made in Persian ${language}`);
  }
};

/** Dig to the fish: somebody who had finished all forty finds more. The water fills a sponge and runs on over it, and a sponge that
 * is full too early is named. */
const sponges = async (page, check, look) => {
  await page.goto(`${origin}${SITE}dig-to-the-fish/index.html`);
  await page.waitForFunction(() => window.digfish);
  await page.evaluate(() => {
    const done = Object.fromEntries(digfish.levels.slice(0, 40).map((l) => [l.id, 3]));
    localStorage.digfish = JSON.stringify({ done, known: ["lava", "duck"], seen: true });
  });
  await page.reload();
  await page.waitForSelector("#go:visible");
  const said = `${await page.locator("#total").textContent()} ${await page.locator("#go").textContent()}`;
  check(said.includes("120 of 147") && said.includes("10-1"), "after all forty levels it says", said);
  await page.click("#go");
  await page.waitForSelector("#ok:visible");
  check((await page.locator("#card").textContent()).includes("A sponge in a gap"), "nobody says what a sponge is");
  await look("what a sponge is");
  await page.click("#ok");
  const pass = (seconds) =>
      page.evaluate((n) => {
        for (let i = 0; i < n * 20 && digfish.mode === "play"; i++) digfish.tick(1 / 20);
      }, seconds),
    dig = async (...line) => {
      const { S, OX, OY } = await page.evaluate(() => digfish.view()),
        at = ([x, y]) => [OX + x * S, OY + y * S];
      await page.mouse.move(...at(line[0]));
      await page.mouse.down();
      for (const p of line.slice(1)) await page.mouse.move(...at(p), { steps: 4 });
      await page.mouse.up();
      await pass(2);
    };
  await page.waitForSelector("#cv:visible");
  await dig([70, 100], [64, 206]);
  await pass(4);
  check(await page.evaluate(() => digfish.game.full[0] >= 0), "the water ran over the sponge, and it is not full");
  await look("a full sponge");
  await dig([322, 226], [334, 300], [326, 380], [284, 434]);
  await pass(20);
  await page.waitForSelector("#nx:visible");
  check(
    (await page.evaluate(() => digfish.save.done.thirsty)) === 3,
    "the first level with a sponge is not three stars",
  );
  await page.evaluate(() => digfish.go("fire-first"));
  await page.waitForSelector("#cv:visible");
  await dig([78, 106], [78, 222]);
  await dig([90, 212], [230, 212]);
  await dig([280, 106], [244, 222]);
  let tip = "";
  for (let i = 0; i < 40 && !tip.includes("sponge is full"); i++) {
    await pass(0.5);
    tip = await page.locator("#tip").textContent();
  }
  check(tip.includes("The sponge is full, and too little can still get to the duck"), "the sponge was full too early, and it says", tip); // prettier-ignore
  await look("full too early");
  /* straight down past the sponge: a gulp comes, then it is shut, and there is no earth to blame */
  for (const [language, words] of [
    ["en", "nothing gets past it any more. Dig another way."],
    ["tr", "Başka bir yol kaz."],
    ["fa", "یه راه دیگه باز کن."],
  ]) {
    await page.evaluate((l) => localStorage.setItem("language", JSON.stringify(l)), language);
    await page.reload();
    await page.waitForFunction(() => window.digfish);
    await page.evaluate(() => digfish.go("the-short-way"));
    await page.waitForSelector("#cv:visible");
    await dig([110, 112], [108, 232], [118, 430]);
    tip = "";
    for (let i = 0; i < 40 && !tip.includes(words); i++) {
      await pass(0.5);
      tip = await page.locator("#tip").textContent();
    }
    check(tip.includes(words), language, "the way is dug and the sponge is full, and it says", tip);
    await look(`the short way is shut ${language}`);
  }
  /* the same, dug only as far as the sponge. And a level that is lost, before anybody has dug below the door that stays shut */
  await page.evaluate(() => localStorage.setItem("language", JSON.stringify("en")));
  await page.reload();
  await page.waitForFunction(() => window.digfish);
  for (const [id, words, ...lines] of [
    [
      "the-short-way",
      "nothing gets past it any more. Dig another way.",
      [
        [110, 112],
        [108, 218],
      ],
    ],
    [
      "all-together",
      "Too little is left to lift the violet duck, and the door stays shut. Start over.",
      [
        [280, 100],
        [300, 160],
        [316, 226],
      ],
      [
        [324, 138],
        [322, 224],
      ],
    ],
  ]) {
    await page.evaluate((id) => digfish.go(id), id);
    await page.waitForSelector("#cv:visible");
    for (const n of lines) {
      await dig(...n);
      await pass(4);
    }
    const all = [];
    for (let i = 0; i < 60 && !all.at(-1)?.includes(words); i++) {
      await pass(0.5);
      const now = await page.locator("#tip").textContent();
      if (now && now !== all.at(-1)) all.push(now);
    }
    check(all.at(-1)?.includes(words), id, "should say", words, "and says", all.join(" / "));
    const wrong = all.filter((s) => !s.includes(words) && /still earth|another way/.test(s));
    check(!wrong.length, id, "sends somebody on digging for nothing:", wrong.join(" / "));
    await look(`${id} says it in time`);
  }
};
/** Save the king: the card blames red only where there is red, and a green match that lowers the water before a bomb falls is named. */
const greenFirst = async (page, check, look) => {
  const GREEN = "The green match let the water sink below the white line, and only then did the bomb fall out.",
    RED = "You also matched red, and red feeds the fire.";
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}save-the-king/index.html`);
    await page.waitForFunction(() => window.king);
    await page.evaluate((l) => {
      localStorage.language = JSON.stringify(l);
      localStorage.saveking = JSON.stringify({ done: {}, tries: {}, known: king.NEW, seen: true });
    }, language);
    await page.reload();
    await page.waitForFunction(() => window.king);
    const words = language === "en" ? {} : JSON.parse(readFileSync(`games/save-the-king/texts/${language}.json`)),
      says = (k) => words[k] ?? k,
      card = () => page.evaluate(() => (king.mode === "over" ? document.querySelector("#card p")?.textContent : ""));
    /* three times blue, and then the fire */
    const blue = await page.evaluate(() => {
      king.go("fire-and-water");
      const g = king.game;
      let n = 0;
      for (let k = 0; k < 60 && n < 4; k++) {
        for (let i = 0; i < 400 && g.phase !== "idle"; i++) king.tick(1 / 60);
        Object.assign(g.danger, { fire: 0.3, water: 0.1 });
        find: for (let a = 0; a < 42; a++)
          for (const b of [a + 1, a + 7])
            if (
              b < 42 &&
              (b !== a + 1 || b % 7) &&
              g.look({ a, b }).shares.some((q) => q.c === "blue") &&
              g.swap(a, b)
            ) {
              n++;
              break find;
            }
        king.tick(1 / 60);
      }
      for (let i = 0; i < 400 && g.phase !== "idle"; i++) king.tick(1 / 60);
      g.away.fire = 0;
      g.danger.fire = 0.9999;
      for (let i = 0; i < 1200 && king.mode !== "over"; i++) king.tick(1 / 60);
      return {
        n,
        red: king.levels.find((l) => l.id === "fire-and-water").colours.includes("red"),
        cause: g.outcome?.cause,
      };
    });
    check(
      blue.n === 4 && !blue.red && blue.cause === "fire",
      language,
      "the fire didn't come after the blue:",
      JSON.stringify(blue),
    );
    const first = await card();
    check(first && !first.includes(says(RED)), language, "there is no red, and the card says", first);
    /* a bomb one step above the bottom, the water just past the line, and three green ones under it */
    const spots = await page.evaluate(() => {
      king.go("wet-powder");
      const g = king.game;
      [g.cells[22], g.cells[29]] = [g.cells[29], g.cells[22]];
      for (const [i, c] of [
        [28, "blue"],
        [30, "purple"],
        [31, "blue"],
        [35, "green"],
        [36, "green"],
        [37, "yellow"],
        [38, "green"],
        [39, "purple"],
      ])
        g.cells[i].c = c;
      g.danger.water = 0.58;
      king.tick(1 / 60);
      return { from: king.spot(37), to: king.spot(38), fuse: g.fuse, out: g.falling({ a: 37, b: 38 }, "bomb").out };
    });
    check(spots.fuse === "wet" && spots.out === 1, language, "the bomb isn't ready:", JSON.stringify(spots));
    await page.waitForTimeout(50);
    await look(`green is crossed out ${language}`);
    await page.mouse.move(spots.from.x, spots.from.y);
    await page.mouse.down();
    await page.mouse.move(spots.to.x, spots.to.y, { steps: 4 });
    await page.mouse.up();
    await page.evaluate(() => {
      for (let i = 0; i < 1200 && king.mode !== "over"; i++) king.tick(1 / 60);
    });
    const then = await card();
    check(then.includes(says(GREEN)), language, "after the green match the card says", then);
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => Number.isFinite(a.effect.getComputedTiming().endTime) && a.finish()),
    );
    await look(`the bomb after green ${language}`);
  }
};
/** Save the king: somebody who had finished it finds more levels. A finger brings the crown down and it lands on his head, and a bomb at
 * the bottom ends the level and says why. */
const luggage = async (page, check, look) => {
  await page.goto(`${origin}${SITE}save-the-king/index.html`);
  await page.waitForFunction(() => window.king);
  await page.evaluate(() => {
    const done = Object.fromEntries(king.levels.slice(0, 40).map((l) => [l.id, 3]));
    localStorage.saveking = JSON.stringify({ done, tries: {}, known: ["still"], seen: true });
  });
  await page.reload();
  await page.waitForSelector("#go:visible");
  const said = `${await page.locator("#total").textContent()} ${await page.locator("#go").textContent()}`;
  check(
    said.includes("120 of 195") && said.includes("9-1") && said.includes("fifteen new levels"),
    "the old save says",
    said,
  );
  await look("more levels");
  await page.click("#go");
  await look("the crown on a card");
  await page.click("#ok");
  /* one move by finger, chosen by what it does to the thing or the bomb */
  const move = async (kind) => {
    const m = await page.evaluate((k) => {
      for (let i = 0; i < 400 && king.game.phase !== "idle"; i++) king.tick(1 / 60);
      if (king.game.outcome || king.mode !== "play") return null;
      const g = king.game,
        all = [];
      for (let a = 0; a < 42; a++)
        for (const b of [a + 1, a + 7]) {
          if (b > 41 || (b === a + 1 && b % 7 === 0) || !Object.keys(g.preview({ a, b })).length) continue;
          if (g.cells[a].kind === "jester" || g.cells[b].kind === "jester") continue;
          all.push({ a, b, rows: g.falling({ a, b }, k).rows });
        }
      all.sort((p, q) => q.rows - p.rows);
      return all[0] && { from: king.spot(all[0].a), to: king.spot(all[0].b) };
    }, kind);
    if (!m) return false;
    await page.mouse.move(m.from.x, m.from.y);
    await page.mouse.down();
    await page.mouse.move(m.to.x, m.to.y, { steps: 4 });
    await page.mouse.up();
    await page.evaluate(() => {
      for (let i = 0; i < 400; i++) king.tick(1 / 60);
    });
    return true;
  };
  for (let i = 0; i < 12 && (await page.evaluate(() => king.game.step)) === 0; i++) if (!(await move("thing"))) break;
  check((await page.evaluate(() => king.game.step)) === 1, "the crown does not come down");
  await look("the crown is back");
  await page.evaluate(() => {
    king.save.known.push("bomb");
    king.go("mind-the-bomb");
  });
  for (let i = 0; i < 12 && (await move("bomb")); i++);
  await page.waitForSelector("#card:visible");
  const lost = await page.locator("#card").textContent();
  check(lost.includes("The bomb fell out at the bottom"), "the card after the bomb says", lost);
  await look("the bomb");
};
/** Save the king: somebody who had finished all 55 finds the cellars where everything runs down. A finger leads the water onto the fire, and
 * after a loss the way the lava took stays in sight above the card. */
const downhill = async (page, check, look) => {
  await page.goto(`${origin}${SITE}save-the-king/index.html`);
  await page.waitForFunction(() => window.king);
  await page.evaluate(() => {
    const done = Object.fromEntries(king.levels.map((l) => [l.id, 3]));
    localStorage.saveking = JSON.stringify({ done, tries: {}, known: ["still"], seen: true });
  });
  await page.reload();
  await page.waitForSelector("#go:visible");
  const said = `${await page.locator("#total").textContent()} ${await page.locator("#go").textContent()}`;
  check(
    said.includes("165 of 195") && said.includes("12-1") && said.includes("ten levels"),
    "with all 55 levels it says",
    said,
  );
  await look("two more cellars");
  await page.click("#go");
  await look("what is new");
  await page.click("#ok");
  await page.waitForSelector("#cv:visible");
  const settle = () =>
      page.evaluate(() => {
        for (let i = 0; i < 160; i++) king.tick(1 / 60);
      }),
    moves = async (all) => {
      for (const [a, b] of all) {
        const [p, q] = await page.evaluate(([a, b]) => [king.spot(a), king.spot(b)], [a, b]);
        await page.mouse.move(p.x, p.y);
        await page.mouse.down();
        await page.mouse.move(q.x, q.y, { steps: 4 });
        await page.mouse.up();
        await settle();
      }
      await settle();
      await page.waitForSelector("#card:visible");
      return page.locator("#card").textContent();
    };
  const won = await moves(await page.evaluate(() => king.dug[0].way));
  check(won.includes("The king is free") && won.includes("three stars"), "the way out of 12-1 ends with", won);
  check((await page.evaluate(() => JSON.parse(localStorage.saveking).done["dig-first"])) === 3, "12-1 isn't kept");
  await page.evaluate(() => {
    king.save.known.push("hotkey");
    king.go("dig-hot");
  });
  const lost = await moves([
    [2, 9],
    [17, 24],
  ]);
  check(lost.includes("The lava found a way down to him"), "lava runs onto him, and the card says", lost);
  await look("the way it took");
  /* it slides in */
  await page.evaluate(() =>
    Promise.all(
      document
        .querySelector("#card")
        .getAnimations()
        .map((a) => a.finished),
    ),
  );
  const over = await page.evaluate(() => {
    const { top, left } = document.querySelector("#card").getBoundingClientRect(),
      { x, y } = king.spot(41);
    return top < y && left < x;
  });
  check(!over, "the card lies over the way the lava took");
};
/** Save the king: what runs out under the board has the colour it has on the board, and a room shows what came last. Only lava thaws a key. */
const lastOneIn = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.saveking = JSON.stringify({ done: {}, tries: {}, known: ["still", "hotkey"], seen: true });
  });
  await page.goto(`${origin}${SITE}save-the-king/index.html`);
  await page.waitForFunction(() => window.king?.mode === "menu");
  /* plays the moves, and after every sixtieth of a second compares the picture with the board */
  const play = (way, own) =>
    page.evaluate(
      ([way, own]) => {
        king.go("dig-last");
        document.querySelector("#card:not([hidden]) #ok")?.click();
        if (own) king.pit.begin(own);
        const wrong = new Set(),
          order = [];
        for (const [a, b] of way) {
          king.pit.swap(a, b);
          for (let i = 0; i < 260; i++) {
            king.pit.advance(1 / 60);
            const { rooms, out } = king.pit.seen,
              { wet } = king.pit.pit;
            out.forEach(
              (q, col) => q && q !== wet[35 + col] && wrong.add(`${q} runs out under ${wet[35 + col]} in ${col}`),
            );
            rooms.forEach((r, n) => {
              if (r.what === "ice" && r.freed && r.fill !== "lava") wrong.add(`the ice melts under ${r.fill}`);
              if (r.what === "fire" && r.freed && r.fill !== "water") wrong.add(`the fire goes out under ${r.fill}`);
              const now = `${n} ${r.fill}`;
              if (r.fill && order.findLast((o) => o[0] === `${n}`) !== now) order.push(now);
            });
          }
        }
        const { over } = king.pit.pit;
        king.tick(0.001);
        return {
          over,
          wrong: [...wrong],
          order: order.join(", "),
          freed: king.pit.seen.rooms.map((r) => r.freed).join(),
        };
      },
      [way, own],
    );
  const way = await page.evaluate(() => king.dug.find((l) => l.id === "dig-last").way),
    q = await play(way);
  check(
    q.over === "won" && q.freed === "true,true,false" && !q.wrong.length,
    "13-5 the bulb's way:",
    JSON.stringify(q),
  );
  check(/1 water.*1 lava$/.test(q.order), "13-5: the lava that came last isn't in the ice room:", q.order);
  await look("lava under lava");
  /* the other way round: first lava on a fire, then the water */
  const f = await play(
    [
      [4, 5],
      [18, 19],
    ],
    {
      id: "own",
      name: "",
      dug: ["..bbgbr", "..gyryg", "..rrgrb", "..ygbyg", "..gbygr", "..ybgrb"],
      tanks: [
        { stuff: "lava", from: 0, to: 0, opens: 1 },
        { stuff: "water", from: 1, to: 1, opens: 2 },
      ],
      rooms: [
        { w: 2, what: "fire" },
        { w: 5, what: "king" },
      ],
      moves: 8,
      stars: [2, 3],
      way: [],
    },
  );
  check(
    f.over === "won" && f.order === "0 lava, 0 water" && f.freed === "true,false" && !f.wrong.length,
    "first lava on a fire, then water:",
    JSON.stringify(f),
  );
  await look("water after lava");
};
/** Everything fits in this flat: somebody who had lit the whole street finds more homes. Stairs that end in a bedroom say so, a finger fills
 * both floors, and everybody finds the way up. */
const twoFloors = async (page, check, look) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("flat"))
      localStorage.setItem(
        "flat",
        JSON.stringify({
          done: Object.fromEntries([..."abcdef"].flatMap((h) => [1, 2, 3, 4, 5].map((n) => [h + n, 1]))),
          seen: true,
          today: { day: 0, row: 0 },
        }),
      );
  });
  await page.goto(`${origin}${SITE}everything-fits/index.html`);
  await page.waitForSelector("#go:visible");
  const total = await page.locator("#total").textContent();
  check(total.includes("15 new homes are waiting!") && total.includes("30 of 45"), "the old save says", total);
  await look("new homes");
  await page.click("#go");
  await page.waitForSelector("#cv:visible");
  check((await page.evaluate(() => flat.f.id)) === "g1", "Go on doesn't lead to the first new home");
  const settle = () =>
      page.evaluate(() => {
        for (let i = 0; i < 40; i++) flat.tick(1 / 20);
      }),
    /* a tap turns a piece, and a finger pulls it to its place by its first square */
    bring = async (i) => {
      const grip = () =>
        page.evaluate((i) => {
          let l = flat.f.pieces[i].shape;
          for (let n = 0; n < flat.turns[i] % 4; n++) {
            const h = Math.max(...l.map((q) => q[1]));
            l = l.map(([x, y]) => [h - y, x]);
          }
          const [x, y, k] = flat.at(i),
            to = flat.f.keys[0][i],
            [X, Y, K] = flat.at(i, to),
            dx = l[0][0] + 0.5 - (Math.max(...l.map((q) => q[0])) + 1) / 2,
            dy = l[0][1] + 0.5 - (Math.max(...l.map((q) => q[1])) + 1) / 2;
          return { x: x + dx * k, y: y + dy * k, X: X + dx * K, Y: Y + dy * K, right: flat.turns[i] % 4 === to.turn };
        }, i);
      let a = await grip();
      for (let n = 0; n < 3 && !a.right; n++) {
        await page.mouse.click(a.x, a.y);
        await settle();
        a = await grip();
      }
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(a.x, a.y - 14, { steps: 2 });
      await page.mouse.move(a.X + 4, a.Y - 4, { steps: 4 });
      await page.mouse.up();
      await settle();
    };
  await settle();
  await look("two floors");
  const n = await page.evaluate(() => flat.f.pieces.length);
  for (let i = 0; i < n; i++) {
    await bring(i);
    check(await page.evaluate((i) => !!flat.spots[i], i), "a finger can't bring piece", i);
  }
  check((await page.evaluate(() => flat.save.done.g1)) === 1, "both floors are full, and the home isn't lit");
  await settle();
  await look("everybody upstairs");
  /* the hall and the bedroom upstairs, the wrong way round: the bedroom lies on the stairs */
  const says = await page.evaluate(() => {
    flat.start("g1");
    const put = (l) => l.forEach(([i, turn, x, y]) => flat.trial(i, { turn, x, y }));
    put([
      [0, 0, 0, 0],
      [2, 0, 1, 0],
      [1, 2, 1, 3],
      [3, 0, 0, 4],
      [4, 1, 0, 3],
    ]);
    return [flat.said, flat.save.done.g1, flat.mode];
  });
  check(says[0].includes("the stairs end in the bedroom") && says[2] === "play", "a bedroom on the stairs:", ...says);
  await settle();
  await look("bedroom on the stairs");
};

/** Number tower: the sign of a wooden floor never lies over a number, in all towers and in 60 days of new ones, on any screen. */
const signs = async (page, check) => {
  await page.goto(`${origin}${SITE}number-tower/index.html`);
  await page.waitForSelector("#skip:visible");
  await page.click("#skip");
  for (const [width, height] of [
    [360, 640],
    [390, 700],
    [412, 915],
    [800, 360],
  ]) {
    await page.setViewportSize({ width, height });
    const { covered, count } = await page.evaluate(() => {
      const c = document.getElementById("cv").getContext("2d"),
        write = c.fillText,
        covered = [];
      let texts = [],
        count = 0;
      c.fillText = (s, x, y) => {
        const m = c.measureText(s),
          at = c.getTransform(),
          max = s.startsWith("max "),
          l = c.textAlign === "center" ? x - m.width / 2 : x;
        /* the board is a little larger than the words on it */
        texts.push({
          s,
          max,
          l: at.a * (l - (max ? 6 : 0)) + at.e,
          r: at.a * (l + m.width + (max ? 6 : 0)) + at.e,
          t: at.d * (y - (max ? 13 : m.actualBoundingBoxAscent)) + at.f,
          b: at.d * (y + (max ? 4 : m.actualBoundingBoxDescent)) + at.f,
        });
        write.call(c, s, x, y);
      };
      const Then = Date;
      let ahead = 0;
      window.Date = class extends Then {
        constructor(...a) {
          super(...(a.length ? a : [Then.now() + ahead * 864e5]));
        }
      };
      const all = [...tower.ORDER.map((id) => () => tower.go(id)), ...Array(60).keys()];
      all.forEach((x, n) => {
        if (typeof x === "number") {
          ahead = x;
          tower.goDay();
        } else x();
        tower.tick(0.01);
        texts = [];
        tower.tick(0.01);
        for (const a of texts.filter((q) => q.max)) {
          count++;
          for (const b of texts)
            if (/\d/.test(b.s) && a !== b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1)
              covered.push(
                `${n < tower.ORDER.length ? `tower ${n + 1}` : `day ${n - tower.ORDER.length}`}: ${a.s} over ${b.s}`,
              );
        }
      });
      delete c.fillText;
      window.Date = Then;
      return { covered, count };
    });
    check(count > 60, "found only", count, "signs");
    check(!covered.length, `at ${width}x${height}`, covered.length, "signs cover a number:", covered.join(", "));
  }
};

/** The plague doctor: more towns after the old ones, a page with a piece torn off, no word covered when the book is full, and why people had to leave. */
const tornBook = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-plague-doctor/index.html`);
  await page.waitForFunction(() => window.doctor?.mode);
  const open = async (more) => {
      await page.evaluate((m) => {
        const done = { mill: 3, market: 3, harbour: 2, castle: 3 };
        localStorage.setItem("doctor", JSON.stringify({ done, seen: true, ...m }));
      }, more);
      await page.reload();
      await page.waitForFunction(() => window.doctor?.mode === "menu");
    },
    text = (id) => page.textContent(`#${id}`);
  await open({});
  const total = await text("total"),
    more = await page.textContent("#total .more");
  check(total.endsWith("11 of 72 stars") && more === "20 new towns are waiting!", "the menu says", total, more);
  await look("new towns");
  await page.click("#go");
  check((await page.evaluate(() => doctor.town.id)) === "hill", "the next town isn't the first new one");
  /* whoever has the page with the piece torn off: look until only that page is left */
  const who = await page.evaluate(() => doctor.state.patients.find((p) => p.ill === 8).who);
  await page.click(`#row [data-w="${who}"]`);
  for (let i = 1; i <= 6 && !(await page.$("#book .it")); i++) {
    const b = page.locator(`#parts button:nth-child(${i})`);
    if (await b.isEnabled()) await b.click();
  }
  check((await text("say")).startsWith("Torn off! Elderberry"), "the torn page isn't explained:", await text("say"));
  const marked = () =>
    page.evaluate(() => [...document.querySelectorAll("#herbs .ask")].map((b) => b.dataset.h).join());
  check((await marked()) === "0,2,3", "marked are the herbs", await marked());
  await page.click("#book .it");
  check((await page.locator("#herbs .on").count()) === 1, "a torn page puts more than one herb into the cup");
  await look("torn page");
  await page.click('#herbs [data-h="0"]');
  await page.click('#herbs [data-h="3"]');
  await page.click("#give");
  await page.waitForFunction(() => !doctor.busy);
  await page.evaluate(() => {
    for (let i = 0; i < 80 && doctor.busy; i++) doctor.tick(0.1);
  });
  /* a wrong cup, but now it is known */
  while ((await page.evaluate(() => doctor.mode)) === "night") {
    if (await page.evaluate(() => !!document.getElementById("give").dataset.end)) await page.click("#give");
    else for (let i = 0; i < 2; i++) await page.click("#moon");
  }
  check(
    (await text("card")).includes("Attic itch needs marigold and elderberry"),
    "the morning says",
    await text("card"),
  );
  /* eight pages, and everybody says something: every word can still be read */
  for (const [town, nights] of [
    ["castle", 3],
    ["home", 2],
  ]) {
    await open({ game: { town, n: 0, did: Array(nights).fill(["dawn", "evening"]).flat() } });
    await page.click("#go");
    const ill = await page.evaluate(() => doctor.state.patients.map((p) => p.who));
    check(ill.length > 1 && (await page.locator("#book button").count()) === 8, town, "has too little to look at");
    for (const w of ill) {
      await page.evaluate((q) => doctor.choose(q), w);
      const covered = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect(),
          top = box(document.getElementById("top")).bottom,
          desk = box(document.getElementById("desk")),
          low = document.body.classList.contains("flat") ? innerHeight : desk.top;
        return [...document.querySelectorAll("#parts button")]
          .filter((b, i, all) => {
            const word = box(b.querySelector("span")),
              under = all[i + 2] && box(all[i + 2].querySelector("img")).top;
            return (
              word.left < 0 ||
              word.right > innerWidth ||
              word.bottom > low + 2 ||
              word.bottom > under + 3 ||
              box(b.querySelector("img")).top < top - 3
            );
          })
          .map((b) => b.textContent);
      });
      check(!covered.length, town, "covers the words", covered.join());
    }
    await look(`eight pages in ${town}`);
  }
  /* nobody gets a cup: the card says so */
  await open({ game: { town: "nobed", n: 0, did: Array(5).fill(["dawn", "evening"]).flat() } });
  await page.click("#go");
  check(/\d+ got no cup|\d+ found no bed/.test(await text("card")), "a lost town isn't explained:", await text("card"));
  await look("a lost town");
};

/** Keep them warm: after a loss the card says what the storm did, where it was the storm. */
const stormCard = async (page, check, look) => {
  const put = (item, at, room = 0) => ({ do: "put", item, at, room });
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}keep-them-warm/index.html`);
    await page.evaluate((l) => localStorage.setItem("language", JSON.stringify(l)), language);
    await page.reload();
    await page.waitForFunction(() => window.warm?.levels);
    if (await page.isVisible("#skip")) await page.click("#skip");
    for (const [id, way, says] of [
      [
        "long-storm",
        [put("log", "stove")],
        "The storm pushed the door open. The storm blew the fire out, too. That cost 6°.",
      ],
      [
        "last-minute",
        [put("plank", "stove", 1), put("blanket", "left")],
        "The storm tore the blanket down. That cost 3°.",
      ],
      ["frost", [put("table", "axe")], "Nobody had closed the side the storm came from. That cost 3°."],
    ]) {
      const card = await page.evaluate(
        ([id, way]) => {
          warm.save.known = [...warm.NEW];
          warm.go(id);
          for (const a of way) warm.act(a);
          const lost = warm.state.frozen >= 0;
          warm.over();
          return lost && document.querySelector("#card p").textContent;
        },
        [id, way],
      );
      check(card, id, "isn't lost by these moves");
      if (language === "en") check(card.includes(says), id, "the card says", card);
      const fits = await page.evaluate(() => {
        const c = document.getElementById("card");
        return c.scrollHeight <= c.clientHeight + 1 && c.getBoundingClientRect().right <= innerWidth;
      });
      check(fits, language, id, "the card is cut off");
      await page.waitForFunction(() => !document.getElementById("card").style.pointerEvents);
      await look(`storm ${id} ${language}`);
    }
  }
};
/** The plague doctor: where one roof means one illness, what was seen on one counts for the other, the house gets a paper, and no house or paper
 *  covers a face. */
const oneRoof = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-plague-doctor/index.html`);
  await page.waitForFunction(() => window.doctor?.mode);
  const { levels } = (await (await fetch(`${origin}${SITE}lib/levels.json`)).json())["the-plague-doctor"],
    old = levels.slice(0, 17).map(([id]) => id),
    text = (id) => page.textContent(`#${id}`);
  await page.evaluate((ids) => {
    localStorage.setItem("doctor", JSON.stringify({ done: Object.fromEntries(ids.map((k) => [k, 3])), seen: true }));
  }, old);
  await page.reload();
  await page.waitForFunction(() => window.doctor?.mode === "menu");
  check((await page.textContent("#total .more")) === "7 new towns are waiting!", "the menu says", await text("total"));
  await page.click("#go");
  check((await page.evaluate(() => doctor.town.id)) === "kin", "the next town isn't the first new one");
  check((await text("say")).startsWith("One roof, one illness"), "the rule isn't told:", await text("say"));
  /* somebody leaves in the middle: it is offered again, and an older version, which looks up the town under "game", finds none there */
  await page.click("#parts button:not(:disabled)");
  await page.reload();
  await page.waitForFunction(() => window.doctor?.mode === "menu");
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("doctor")));
  check(!kept.game && kept["late-kin"]?.did.length === 1, "the begun town is kept as", kept.game, kept["late-kin"]);
  check((await text("go")) === "Go on", "the button says", await text("go"));
  await page.click("#go");
  check((await page.evaluate(() => doctor.town.id)) === "kin", "another town goes on");
  if (await page.$("#on:visible")) await page.click("#on");
  /* look at the first one until the page is known, and no cup for anybody */
  while (!(await page.$("#book .it"))) await page.click("#parts button:not(:disabled)");
  const house = await page.evaluate(() => {
      const who = doctor.state.patients[0].who;
      return doctor.town.houses.findIndex((h) => h.who.includes(who));
    }),
    seen = await page.evaluate(() => doctor.state.patients[0].seen.filter((v) => v).length);
  while ((await page.evaluate(() => doctor.mode)) === "night") {
    if (await page.evaluate(() => !!document.getElementById("give").dataset.end)) await page.click("#give");
    else for (let i = 0; i < 2; i++) await page.click("#moon");
  }
  await page.click("#mp");
  await page.click(`#houses button:nth-child(${house + 1})`);
  check(/ is in this house: \w+ and \w+/.test(await text("tip")), "the house says", await text("tip"));
  await look("the paper");
  await page.click("#evening");
  const mate = await page.evaluate((h) => {
    const p = doctor.state.patients.find((q) => doctor.town.houses[h].who.includes(q.who) && !q.bad);
    if (p) doctor.choose(p.who);
    return p?.who;
  }, house);
  check(mate !== undefined, "nobody else from that house is ill");
  check((await text("who")).includes("Lives with "), "by the bed stands", await text("who"));
  check((await text("say")).includes("You know the page already"), "the second one says", await text("say"));
  check(!!(await page.$("#book .it")), "the page isn't marked for the second one");
  check((await page.locator("#parts button:disabled").count()) >= seen, "one has to look twice at the same thing");
  await look("the second one");
  /* somebody whose house has nobody else who is ill hears that, too */
  const single = await page.evaluate(() => {
    const home = (w) => doctor.town.houses.findIndex((h) => h.who.includes(w)),
      all = doctor.state.patients,
      p = all.find((q) => !q.well && !all.some((r) => r !== q && home(r.who) === home(q.who)));
    return p && (doctor.choose(p.who), document.getElementById("who").textContent);
  });
  check(!single || single.includes("Nobody else from this house is ill"), "somebody alone, by the bed stands", single);
  check(single, "nobody is the only one from a house");
  await look("nobody else from this house");
  await page.evaluate((w) => doctor.choose(w), mate);
  /* the cup for the second one, without a look */
  await page.click("#book .it");
  await page.click("#give");
  await page.waitForFunction(() => !doctor.busy);
  check(
    await page.evaluate((w) => doctor.state.patients.find((p) => p.who === w).well, mate),
    "the cup for the second one doesn't help",
  );
  /* more of the sick than fit into the row: a number says how many, a tap shows them, and whoever's turn it is can be seen */
  await page.evaluate(() => {
    doctor.start("wedding", true);
    const s = doctor.state,
      all = doctor.town.houses.flatMap((h) => h.who);
    while (s.patients.length < 9)
      s.patients.push({
        ...structuredClone(s.patients[0]),
        who: all.find((w) => !s.patients.some((p) => p.who === w)),
      });
    doctor.choose(s.patients[0].who);
  });
  const row = () =>
    page.evaluate(() => {
      const r = document.getElementById("row"),
        box = r.getBoundingClientRect(),
        on = r.querySelector(".on").getBoundingClientRect(),
        m = document.getElementById("more");
      return {
        hidden: [...r.children].filter((b) => b.getBoundingClientRect().left + 27 > box.right).length,
        says: m.textContent,
        on: on.left >= box.left - 1 && on.right <= box.right + 1,
        end: r.scrollLeft + r.clientWidth >= r.scrollWidth - 1,
      };
    });
  const many = await row();
  check(
    many.hidden > 0 && many.says === `+${many.hidden}` && many.on,
    "nine are ill, and the row",
    JSON.stringify(many),
  );
  await look("nine are ill");
  for (let i = 0; i < 4 && (await row()).says; i++) {
    await page.click("#more");
    await page.waitForTimeout(500);
  }
  const end = await row();
  check(end.end && !end.says, "tapping the number doesn't lead to the end", JSON.stringify(end));
  await page.evaluate(() => doctor.choose(doctor.state.patients.at(-1).who));
  check((await row()).on, "the last one is chosen and out of sight");
  await look("the last of nine");
  /* the later maps, as full as they get */
  for (const id of levels.slice(17).map(([k]) => k)) {
    await page.evaluate((k) => doctor.start(k, true), id);
    for (let i = 0; i < 400 && (await page.evaluate(() => doctor.mode)) !== "day"; i++)
      await page.evaluate(() => {
        const give = document.getElementById("give");
        if (doctor.mode === "night") (give.dataset.end ? give : document.getElementById("moon")).click();
        else document.getElementById("mp")?.click();
        doctor.tick(0.1);
      });
    const hit = await page.evaluate(() => {
      const all = [...document.querySelectorAll("#houses button")].map((b) => b.getBoundingClientRect()),
        k = all[0].width / 68;
      return all.flatMap((a, i) => {
        const x = a.left + a.width / 2,
          y = a.top + a.height / 2 + 12 * k,
          n = doctor.town.houses[i].who.length,
          row = [x - n * 12.5 * k, y + 11 * k, x + n * 12.5 * k, y + 35 * k];
        if (row[0] < 0 || row[2] > innerWidth || x < 43 * k) return [`${i} leaves the map`];
        return all
          .map((b, j) => {
            const u = b.left + b.width / 2,
              v = b.top + b.height / 2 + 12 * k,
              /* with the widest paper: two herbs and a bed */
              c = [u - 42 * k, v - 66 * k, u + 38 * k, v + 10 * k];
            return j !== i && row[0] < c[2] && row[2] > c[0] && row[1] < c[3] && row[3] > c[1] ? `${j} on ${i}` : "";
          })
          .filter(Boolean);
      });
    });
    check(!hit.length, `in ${id} a house covers faces:`, hit.join());
    await look(`map of ${id}`);
  }
};

/** Keep them warm: after a lost night one tap leads to the last hour from which it can still be won, from the card and after the bulb. */
const lastGoodHour = async (page, check, look) => {
  await page.goto(`${origin}${SITE}keep-them-warm/index.html`);
  await page.waitForFunction(() => window.warm?.levels);
  await page.click("#skip");
  /* does nothing until they are gone, or until one hour before that */
  const waits = (id, less) =>
      page.evaluate(
        ([id, less]) => {
          warm.save.known = [...warm.NEW];
          const on = (n) => {
            warm.go(id);
            let i = 0;
            for (; i < n && !warm.state.done; i++) warm.act({ do: "wait" });
            return i;
          };
          const all = on(99);
          if (less) on(all - 1);
          else warm.over();
          return all;
        },
        [id, less],
      ),
    winnable = () =>
      page.evaluate(() => {
        warm.hint();
        for (let i = 0; i < 4000 && document.getElementById("tip").textContent === "Thinking…"; i++) warm.tick(0.02);
        return warm.way.length > 0;
      });
  let far = 0;
  for (const id of await page.evaluate(() => warm.levels.filter((_, i) => i % 5 === 4).map((l) => l.id))) {
    const all = await waits(id, false),
      says = await page.textContent("#bk");
    await page.waitForFunction(() => !document.getElementById("card").style.pointerEvents);
    if (says !== "One hour back" && !far++) await look("the card");
    await page.click("#bk");
    const hour = await page.evaluate(() => warm.state.hour);
    check((says === "One hour back") === (hour === all - 1), id, `"${says}" leads to hour`, hour, "of", all);
    check(await winnable(), id, `nobody gets through after "${says}"`);
    /* the same with the bulb, one hour before the end */
    await waits(id, true);
    if (await winnable()) continue;
    const tip = await page.textContent("#tip");
    check(/Undo goes back there/.test(tip), id, "the bulb says", tip);
    if (far === 1) await look("the bulb");
    await page.click("#back");
    check(await winnable(), id, "Undo after the bulb leads to an hour from which nobody gets through");
    /* without the bulb it is one hour, as always */
    const before = await page.evaluate(() => (warm.act({ do: "wait" }), warm.act({ do: "wait" }), warm.state.hour));
    await page.click("#back");
    check((await page.evaluate(() => warm.state.hour)) === before - 1, id, "Undo is no longer one hour");
  }
  check(far > 1, "too few nights to say anything", far);
};
/** Keep them warm 1-4: when the wind has turned, the page says to take the plank down, a tap does it, and only then. */
const windTurns = async (page, check, look) => {
  await page.goto(`${origin}${SITE}keep-them-warm/index.html`);
  await page.waitForFunction(() => window.warm?.mode);
  await page.evaluate(() => {
    localStorage.setItem(
      "warm",
      JSON.stringify({ done: {}, known: ["night", "window", "stove", "wind", "take"], seen: true }),
    );
  });
  await page.reload();
  await page.waitForFunction(() => window.warm?.mode === "menu");
  await page.evaluate(() => warm.go("it-turns"));
  await page.waitForSelector("#cv:visible");
  const tip = () => page.textContent("#tip"),
    tap = async (at) => {
      const [x, y] = await page.evaluate((q) => warm.at(0, q), at);
      await page.mouse.click(x, y);
      await page.evaluate(() => {
        for (let i = 0; i < 30; i++) warm.tick(0.1);
      });
    },
    put = async (item, at) => {
      const before = await page.evaluate(() => [warm.state.hour, warm.mode]);
      await page.click(`#shelf [data-item="${item}"]`);
      const picked = await tip();
      await tap(at);
      const after = await page.evaluate((at) => {
        const [x, y] = warm.at(0, at),
          { id, tagName } = document.elementFromPoint(x, y) ?? {};
        return [
          warm.state.hour,
          warm.mode,
          tagName,
          id,
          x,
          y,
          innerWidth,
          innerHeight,
          visualViewport.scale,
          document.hidden,
        ];
      }, at);
      check(
        after[0] === before[0] + 1,
        `the ${item} isn't put up at ${at}:`,
        JSON.stringify({ before, picked, after }),
      );
    };
  await put("plank", "right");
  await put("log", "stove");
  await put("log", "stove");
  check(!(await tip()).includes("has turned"), "it says so before the wind has turned:", await tip());
  await page.click("#wait");
  check((await tip()).includes("The wind has turned"), "nobody says that the wind has turned:", await tip());
  await page.evaluate(() => {
    for (let i = 0; i < 30; i++) warm.tick(0.1);
  });
  await look("the wind has turned");
  await tap("right");
  check((await tip()).includes("where the wind comes in"), "nobody says where the plank goes now:", await tip());
  await look("the plank is down");
  await put("plank", "left");
  check(!(await tip()).includes("wind"), "it still says something about the wind:", await tip());
  const open = await page.evaluate(() => JSON.stringify(warm.state.rooms[0].on));
  check(open === '{"left":"plank"}', "the plank hangs at", open);
  await page.click("#wait");
  await page.click("#wait");
  await page.waitForFunction(() => (warm.tick(0.1), warm.mode === "over"));
  check((await page.evaluate(() => warm.save.done["it-turns"])) >= 1, "that isn't enough to win");
  await look("morning");
};

/** Keep them warm: more nights after the old ones, a neighbour comes in through a free door and not past a chair, and a phone on its side has room. */
const neighbours = async (page, check, look) => {
  await page.goto(`${origin}${SITE}keep-them-warm/index.html`);
  await page.waitForFunction(() => window.warm?.mode);
  const open = async (stars) => {
      await page.evaluate((n) => {
        const done = Object.fromEntries(warm.levels.slice(0, 30).map((l) => [l.id, n])),
          known = "night window stove wind take roof blanket pot storm door hatch two axe frost".split(" ");
        localStorage.setItem("warm", JSON.stringify({ done, known, seen: true }));
      }, stars);
      await page.reload();
      await page.waitForFunction(() => window.warm?.mode === "menu");
    },
    text = (id) => page.textContent(`#${id}`),
    tap = async (item, at) => {
      await page.click(`#shelf [data-item="${item}"]`);
      const [x, y] = await page.evaluate((q) => warm.at(warm.state.rooms.length - 1, q), at);
      await page.mouse.click(x, y);
    },
    state = () =>
      page.evaluate(() => {
        for (let i = 0; i < 40; i++) warm.tick(0.1);
        const s = warm.state;
        return `${s.hour} ${s.rooms.map((r) => r.warm)} ${s.rooms.at(-1).open.right} ${JSON.stringify(s.items)}`;
      }),
    same = async (want, say) => {
      const got = await state();
      check(got === want, say, got, "not", want);
    };
  await open(2);
  check((await text("total")) === "15 new nights are waiting!60 of 135 stars", "the menu says", await text("total"));
  await look("new nights");
  await page.click("#go");
  check((await text("name")).startsWith("7-1"), "the next night isn't the first new one:", await text("name"));
  check((await text("card")).includes("The neighbours come"), "nobody says what a knock is");
  await page.click("#ok");
  await page.click("#wait");
  await page.click("#wait");
  await same('2 2 false {"match":1,"plank":1}', "before the knock");
  await look("a knock");
  await tap("plank", "stove");
  check((await text("tip")).startsWith("The miller brought a log"), "a guest isn't greeted:", await text("tip"));
  await same('3 3 true {"log":1}', "the miller came in");
  /* the same with something in front of the door */
  await page.evaluate(() => warm.back());
  await tap("plank", "right");
  check((await text("tip")).startsWith("Nobody opens the door"), "a guest who can't get in:", await text("tip"));
  await same('3 1 false {"match":1}', "nobody gets past a plank");
  /* nobody opened for the only match: the card after the loss says so */
  await page.evaluate(() => {
    const put = (item, at) => ({ do: "put", item, room: 0, at });
    warm.go("no-match");
    for (const a of [put("blanket", "left"), put("plank", "right")]) warm.act(a);
    while (!warm.state.done) warm.act({ do: "wait" });
    for (let i = 0; i < 60 && warm.mode === "play"; i++) warm.tick(0.1);
  });
  check(
    (await text("card")).includes("The postman knocked at 12 o'clock with a match, and nobody opened."),
    "the card after a loss says",
    await text("card"),
  );
  await look("nobody opened");
  /* the hours say who comes */
  await page.evaluate(() => warm.go("whole-street"));
  await page.click("#hours div:nth-child(6)");
  check(
    (await text("tip")).includes("the smith comes to the right door with a plank"),
    "2 o'clock:",
    await text("tip"),
  );
  await look("four neighbours");
  /* on its side: the house beside the rest, every place as wide as a thumb and nothing over it */
  const size = page.viewportSize();
  for (const [width, height] of [
    [740, 360],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    const got = await page.evaluate(() => {
      window.dispatchEvent(new Event("resize"));
      const box = (id) => document.getElementById(id).getBoundingClientRect(),
        low = warm.at(1, "left"),
        up = warm.at(0, "people"),
        edge = Math.min(...["hud", "hours", "bar"].map((id) => box(id).left));
      return {
        room: low[1] - up[1],
        beside: warm.at(1, "right")[0] + 20 < edge,
        apart: box("hours").bottom < box("bar").top && box("hud").bottom <= box("hours").top + 1,
        inside: box("bar").bottom <= innerHeight && up[1] > 0 && low[1] < innerHeight,
      };
    });
    check(got.room > 85 && got.beside && got.apart && got.inside, `at ${width}x${height}`, JSON.stringify(got));
    if (width === 740) await look("on its side");
  }
  await page.setViewportSize(size);
};

/** Number tower: somebody who had finished it sees that there is more, snowmen melt on the screen too, and a closed wall is called a wall. */
const snowmen = async (page, check, look) => {
  await page.goto(`${origin}${SITE}number-tower/index.html`);
  await page.waitForFunction(() => window.tower?.mode);
  await page.evaluate(() => {
    const done = Object.fromEntries(tower.ORDER.slice(0, 32).map((id) => [id, 3]));
    const known = "red walk wall times minus halve mirror key lock limit grower".split(" ");
    localStorage.setItem("numtower", JSON.stringify({ done, seen: true, known, day: "", dayStars: 0 }));
  });
  await page.reload();
  await page.waitForFunction(() => window.tower?.mode === "menu");
  const total = await page.textContent("#total"),
    go = await page.textContent("#go");
  check(total === "25 new towers are waiting!96 of 171 stars" && go === "Play 5-1", "the menu says", total, go);
  await look("new towers");
  const tap = async (i) => {
      const s = await page.evaluate((n) => tower.spot(n), i);
      await page.mouse.click(s.x + 9, s.y + 7);
      await page.evaluate(() => {
        for (let n = 0; n < 300 && (tower.sim.busy || n < 2); n++) tower.tick(0.05);
      });
    },
    card = (text) =>
      page
        .waitForFunction((t) => document.getElementById("card").textContent.includes(t), text)
        .then(
          () => true,
          () => false,
        );
  await page.click("#go");
  check(await card("Snowmen melt"), "the first snowman isn't explained");
  await page.click("#ok");
  /* one room too soon, back, and then the right way */
  await tap(1);
  await tap(0);
  await page.evaluate(() => tower.undo());
  await page.evaluate(() => tower.undo());
  for (const i of await page.evaluate(() => tower.level.solution)) await tap(i);
  check(await card("No order does better"), "5-1 is not won by its own best order");
  check((await page.evaluate(() => tower.save.done["first-snow"])) === 3, "5-1 has no stars");
  /* one room too many, and the snowman before the boss has hardly anything left */
  await page.evaluate(() => tower.go("snowy-guard"));
  for (const i of [1, 0, 2, 4, 5, 3, 6, 7]) await tap(i);
  check(await card("The snowman only gave him 8"), "a snowman who came too late isn't blamed");
  await look("melted");
  /* a closed floor between the room he stands in and the one above */
  await page.evaluate(() => tower.go("take-your-time"));
  for (const i of [0, 2, 4]) await tap(i);
  const [tip, been] = await page.evaluate(() => [document.getElementById("tip").textContent, tower.hist.join()]);
  check(tip.includes("There is a wall in between") && been === "0,2", "at a closed floor it says", tip, been);
};

/** Number tower: lost some rooms after the real mistake. The card and the hint say how many rooms ago he could still win, and the button goes there. */
const lostRoomsAgo = async (page, check, look) => {
  await page.addInitScript(() => {
    const known = "red walk wall times minus halve mirror key lock limit grower melter falls".split(" ");
    localStorage.numtower = JSON.stringify({ done: {}, seen: true, known, day: "", dayStars: 0 });
  });
  await page.goto(`${origin}${SITE}number-tower/index.html`);
  await page.waitForFunction(() => window.tower?.mode === "menu");
  /** Enters rooms of a tower until he falls, always the first or the last he survives, in the towers from this one on. */
  const fall = (from, late) =>
    page.evaluate(
      async ([from, late]) => {
        const rest = () => {
          for (let n = 0; n < 400 && (tower.sim.busy || n < 2); n++) tower.tick(0.05);
        };
        for (const id of tower.ORDER.slice(from, from + 12))
          for (const way of [1, -1]) {
            tower.go(id);
            if (tower.mode === "info") document.getElementById("ok").click();
            for (let k = 0; k < 20 && tower.mode === "play"; k++) {
              const rooms = tower.level.rooms.map((_, i) => i);
              if (way < 0) rooms.reverse();
              if (!rooms.some((i) => tower.level.rooms[i] && tower.tap(i))) break;
              rest();
            }
            for (let n = 0; n < 60 && tower.mode === "play"; n++) tower.tick(0.05);
            const far = document.getElementById("u1");
            if (tower.mode === "over" && !tower.sim.outcome?.won && !!far === late)
              return { id, hist: tower.hist.length, card: document.getElementById("card").textContent };
          }
        return null;
      },
      [from, late],
    );
  const lost = await fall(8, true);
  check(lost, "nobody lost a tower some rooms after the mistake");
  if (!lost) return;
  const n = +/He could still win (\d+) rooms ago/.exec(lost.card)?.[1];
  check(n > 1 && lost.card.includes(`${n} rooms back`), `${lost.id}: the card says`, lost.card);
  await page.waitForTimeout(900);
  await look("lost some rooms ago");
  /* one room back: still lost, and the hint says so */
  await page.click("#u1");
  await page.evaluate(() => tower.hint());
  const tip = await page.textContent("#tip");
  check(/^He can't win from here/.test(tip), "one room back, and the hint says", tip);
  check(n === 2 || tip.includes(`${n - 1} rooms ago he still could`), "one room back, and the hint says", tip);
  await look("the hint");
  /* and all the way: there it has a room for him */
  await page.evaluate((n) => {
    for (let k = 1; k < n; k++) tower.undo();
    tower.hint();
  }, n);
  check(/^Go to the ringed room/.test(await page.textContent("#tip")), "the rooms taken back don't help");
  const now = await fall(0, false);
  check(now && /Take it back/.test(now.card) && !/rooms ago/.test(now.card), "only the last room", now?.card);
};

/** Number tower: somebody who had done all 47 sees that there are more. A tower that is empty falls on the next one, a room taken back stands
 * it up again, one goes up it and through the hole, and the card says what lay under it. */
const fallingTowers = async (page, check, look) => {
  await page.goto(`${origin}${SITE}number-tower/index.html`);
  await page.waitForFunction(() => window.tower?.mode);
  await page.evaluate(() => {
    const done = Object.fromEntries(tower.ORDER.slice(0, 47).map((id) => [id, 3]));
    const known = Object.keys(tower.NEW).filter((k) => k !== "falls");
    localStorage.setItem("numtower", JSON.stringify({ done, seen: true, known, day: "", dayStars: 0 }));
  });
  await page.reload();
  await page.waitForFunction(() => window.tower?.mode === "menu");
  const total = await page.textContent("#total"),
    first = await page.textContent("#go");
  check(total === "10 new towers are waiting!141 of 171 stars" && first === "Play 7-1", "the menu says", total, first);
  const tap = async (i) => {
      const s = await page.evaluate((n) => tower.spot(n), i);
      await page.mouse.click(s.x + 9, s.y + 7);
      await page.evaluate(() => {
        for (let n = 0; n < 400 && (tower.sim.busy || n < 2); n++) tower.tick(0.05);
      });
    },
    lies = () => page.evaluate(() => [...tower.fallen].join() + "/" + [...tower.flat].join()),
    card = (text) =>
      page
        .waitForFunction((t) => document.getElementById("card").textContent.includes(t), text)
        .then(
          () => true,
          () => false,
        );
  await page.click("#go");
  check(await card("An empty tower tips onto the next one"), "falling towers aren't explained");
  await look("what is new");
  await page.click("#ok");
  await page.waitForSelector("#cv:visible");
  await tap(0);
  await tap(3);
  check(
    (await page.textContent("#tip")).includes("He climbs up from below"),
    "upstairs, before downstairs, it says nothing",
  );
  for (const i of [1, 2]) await tap(i);
  check((await lies()) === "0/3", "the first tower lies", await lies());
  await page.click("#undo");
  check((await lies()) === "/", "after one step back it still lies", await lies());
  await tap(2);
  await look("it fell");
  await tap(5);
  check(await card("No order does better"), "7-1 isn't won through the hole");
  for (const id of ["domino", "the-giant"]) {
    await page.evaluate((id) => tower.go(id), id);
    for (const i of await page.evaluate(() => tower.level.solution)) await tap(i);
    check(await card("No order does better"), id, "isn't won by its own best order");
  }
  await page.evaluate(() => tower.go("under-the-rubble"));
  for (const i of [0, 2, 3, 5, 8]) await tap(i);
  check(await card("The key lies under the rubble"), "the card doesn't say where the key is");
  await look("under the rubble");
};

/** Save the dog: draw an arch around him with a finger, say that it felt like cheating, send it, and watch exactly that. */
const sendLine = async (page, check, look) => {
  const data = JSON.parse(readFileSync(join(ROOT, "games/save-the-dog/src/levels.gen.json"), "utf8"));
  /* until the Worker online knows the game, players see no button. See tries/README.md */
  const known = data.sends > 0,
    card = (text) => page.waitForFunction((t) => document.getElementById("card").textContent.includes(t), text),
    came = [];
  await page.route(`${sendTo}/`, (r) => {
    came.push(r.request().postData());
    return r.fulfill({ body: "Thanks, it arrived.", headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto(`${origin}${SITE}save-the-dog/index.html`);
  await page.click("#skip");
  await page.evaluate(() => dogs.go("first-shield"));
  /* the paper is there with the first frame, and frames are slow here */
  await page.waitForSelector("#cv:visible");
  const arch = async () => {
    const at = await page.evaluate(() => {
      const { OX, OY, S, roof } = dogs.view();
      return Array.from({ length: 24 }, (_, i) => {
        const a = Math.PI * (1.2 - (1.32 * i) / 23);
        return [OX + (201 + 27 * Math.cos(a)) * S, OY + (roof - (90 + 34 * Math.sin(a))) * S];
      });
    });
    await page.mouse.move(...at[0]);
    await page.mouse.down();
    for (const p of at) await page.mouse.move(...p);
    await page.mouse.up();
  };
  await arch();
  await page.waitForSelector("#fast:visible");
  await page.click("#fast");
  await page.waitForSelector("#lv:visible", { timeout: 30000 });
  const won = await page.evaluate(() => dogs.sim.outcome.won);
  await look(won ? "won" : "lost");
  check((await page.locator("#send").count()) === (known && won ? 1 : 0), "the button is there, or not, by mistake");
  const link = await page.evaluate(() => dogs.link());
  if (known && won) {
    await page.click("#send");
    const text = () => page.locator("#what").textContent();
    check(!(await text()).includes("cheating"), "says that it felt like cheating before anybody did");
    await page.click(".tick");
    check((await text()).includes("It felt like cheating"), "doesn't say that it felt like cheating");
    await look("send");
    check(!came.length, "sent something before anybody tapped Send");
    const foot = await page.locator("#bk").boundingBox();
    check(foot.y + foot.height <= page.viewportSize().height, "Back is below the screen");
    const shown = /https:\S+/.exec(await text())[0];
    await page.click("#ok");
    await card("Thanks, it arrived");
    await look("sent");
    check(came.length === 1 && came[0] === shown.split("#")[1], "sent", came.join(" and "), "not", shown);
    await page.click("#bk");
    await page.waitForSelector("#nx:visible");
    check(!(await page.locator("#send").count()), "offers to send the same line again");
  }
  const before = await page.evaluate(() => localStorage.savedog);
  await page.goto("about:blank");
  await page.goto(`${origin}${SITE}save-the-dog/index.html${new URL(link).hash}`);
  await page.waitForFunction(() => dogs.mode === "show");
  await page.waitForSelector("#fast:visible");
  await look("watch");
  await page.click("#fast");
  await card("Play it yourself");
  await look("watched");
  check(
    !(await page.locator("#card").textContent()).includes("differently"),
    "the line ended differently when watched",
  );
  check((await page.evaluate(() => localStorage.savedog)) === before, "watching changed what was saved");
  await page.click("#me");
  check(await page.evaluate(() => dogs.mode === "play" && dogs.sim.frozen), "can't play it after watching");
};

/** Save the dog, with a save from before a level changed: its tile says so, and stops when he is saved there again. */
const changedLevel = async (page, check, look) => {
  await page.goto(`${origin}${SITE}save-the-dog/index.html`);
  await page.evaluate(() => {
    localStorage.savedog = JSON.stringify({
      seen: true,
      done: Object.fromEntries(dogs.ORDER.slice(0, 10).map((id) => [id, 2])),
    });
  });
  await page.reload();
  const badge = (id) => page.locator(`.tiles [data-id="${id}"] .updated`).count(),
    both = async () => [await badge("moat"), await badge("lid"), await badge("first-shield")].join();
  await page.waitForSelector("#menu:visible");
  check((await both()) === "1,1,0", "badges on Moat, Lid and the first level, which didn't change:", await both());
  check(await page.isVisible(".updated-key"), "doesn't say what the badge means");
  check(!(await page.evaluate(() => JSON.parse(localStorage.savedog).as)), "changed the save before anybody played");
  await look("badges");
  await page.evaluate(() => dogs.go("moat"));
  await page.waitForSelector("#cv:visible");
  const at = await page.evaluate(() => {
    const { OX, OY, S, roof } = dogs.view();
    return dogs.levels.moat.solution.strokes[0].points.map(([x, y]) => [OX + x * S, OY + (roof - y) * S]);
  });
  await page.mouse.move(...at[0]);
  await page.mouse.down();
  for (const p of at) await page.mouse.move(...p, { steps: 4 });
  await page.mouse.up();
  await page.waitForSelector("#fast:visible");
  await page.click("#fast");
  await page.waitForSelector("#nx:visible", { timeout: 30000 });
  await page.click("#lv");
  await page.waitForSelector("#menu:visible");
  check((await both()) === "0,1,0", "after winning Moat the badges are", await both());
  await page.reload();
  await page.waitForSelector("#menu:visible");
  check((await both()) === "0,1,0", "the next time the badges are", await both());
};

/** The sushi belt: "Back" lies under the card at the end, and a tap through the pale card must not take the last plate back. */
const backUnderTheCard = async (page, check, look) => {
  await page.addInitScript(() => {
    localStorage.belt = JSON.stringify({ done: {}, seen: true });
  });
  await page.goto(`${origin}${SITE}the-sushi-belt/index.html`);
  await page.waitForFunction(() => window.belt?.mode === "menu");
  const now = await page.evaluate(() => {
    belt.start(belt.nights[0].id);
    for (let n = 0; n < 4000 && belt.mode === "play"; n++) {
      if (!belt.busy) belt.tap(belt.way()[0]);
      belt.tick(0.05);
    }
    const won = belt.mode === "over",
      card = document.getElementById("card"),
      back = document.getElementById("back"),
      { left, top, width, height } = back.getBoundingClientRect();
    for (let n = 0; n < 200 && card.hidden; n++) belt.tick(0.05);
    const pale = !card.hidden && card.style.pointerEvents === "none",
      under = document.elementFromPoint(left + width / 2, top + height / 2);
    (under?.closest("button") ?? under)?.click();
    return { won, pale, mode: belt.mode, card: !card.hidden, said: belt.said };
  });
  await look("a tap on Back through the card");
  check(now.won && now.pale, "the card at the end is not there, or not pale", JSON.stringify(now));
  check(now.card && now.mode === "over", "a tap through the pale card takes a plate back", JSON.stringify(now));
};
/** The sushi belt: after a loss, one tap leads back to where it can still work out, and the bulb says how many plates that is. */
const stepsBack = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-sushi-belt/index.html`);
  await page.click("#skip");
  /* rows until the belt is full, as somebody taps who doesn't think ahead */
  const tap = (row) =>
      page.evaluate((r) => {
        belt.tap(r - 1);
        for (let i = 0; belt.busy && i < 200; i++) belt.tick(0.2, false);
      }, row),
    lose = async (id, rows) => {
      await page.evaluate((i) => belt.start(i), id);
      for (const r of rows) await tap(r);
    },
    works = () => page.evaluate(() => !!belt.way()),
    said = () => page.locator("#say").textContent();
  for (const [id, rows, n] of [
    ["i3", [3, 4, 1, 2, 1, 3, 1, 2, 4, 2, 3], "all"],
    ["i3", [1, 1, 2, 3, 2, 2, 3, 3, 1, 4, 4], 4],
  ]) {
    await lose(id, rows.slice(0, -1));
    check(!(await works()), id, "can still work out before the last plate");
    await page.click("#hint");
    const want = n === "all" ? `all ${rows.length - 1} plates` : `${n - 1} plates`;
    check((await said()).includes(`Take ${want} back`), "the bulb says", await said(), "and not", want);
    await tap(rows.at(-1));
    await page.waitForSelector("#card .go:visible");
    await look(`lost ${n}`);
    const text = await page.locator("#card .go").textContent();
    check(text === (n === "all" ? "Start again" : `${n} plates back`), "the card offers", text);
    await page.click("#card .go");
    check(await works(), "one tap on the card, and it still can't work out");
    check(
      (await page.evaluate(() => belt.s.gone.reduce((a, b) => a + b, 0))) === (n === "all" ? 0 : rows.length - n),
      "went back too far, or not far enough",
    );
  }
};

/** The gears at the gate: gears dragged from the box onto the board, named as in its levels. */
const lay = async (page, key) => {
  for (const q of await page.evaluate((k) => gears.spots(k), key)) {
    const s = await page.locator(`#slots [data-kind=${q.kind}]`).boundingBox();
    await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
    await page.mouse.down();
    await page.mouse.move(q.x, q.y, { steps: 3 });
    await page.mouse.up();
  }
};
/** A gear put on the board in the middle of the fight: what is said has to fit what turns then. */
const inTheFight = async (page, check, look) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  await page.evaluate(() => gears.start("both"));
  const says = () => page.locator("#say").textContent();
  /* before the fight, too: what the lever said stands as long as it is true, and no longer */
  const own = await says(),
    short = "The gears have to reach the ring with the picture.";
  await lay(page, "s7,5");
  check((await says()) === own, "nobody has pulled yet, and it says", await says());
  await page.click("#lever");
  check((await says()) === short, "one gear turns with the crank, and it says", await says());
  await lay(page, "s6,4");
  check((await says()) === short, "still too few, and it says", await says());
  await lay(page, "b8,2 s12,2 s14,2");
  check((await says()) === own, "the machine is ready, and it still says", await says());
  await look("ready");
  await page.click("#lever");
  check((await says()).includes("nothing moves the hammer"), "a hammer without a gear, and it says", await says());
  await lay(page, "b2,2");
  check(await page.evaluate(() => gears.mode === "fight" && gears.run.ends[0] === "good"), "the hammer doesn't turn");
  check((await says()) === "It runs!", "the hammer turns, and it still says", await says());
  await look("changed");
};
/** The bulb after a gear of one's own: it has that one taken away first and never puts one where the machine gets stuck. */
const noJam = async (page, check, look) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  await page.evaluate(() => gears.start("rust"));
  await lay(page, "s5,3");
  check((await page.evaluate(() => gears.mine.length)) === 1, "the gear doesn't lie next to the crank");
  const says = () => page.locator("#say").textContent();
  await page.click("#hint");
  check((await says()) === "Take the marked one away first.", "the bulb says", await says());
  await look("first-away");
  await lay(page, "s4,2");
  check(!(await says()).startsWith("Take the marked one"), "nothing is marked any more, and it says", await says());
  check(await page.evaluate(() => gears.run.stuck.length === 3), "three in a ring turn");
  await page.click("#hint");
  check((await says()) === "Take the marked one away first.", "stuck, and the bulb says", await says());
};
/** The mending shop: a piece let go over the edge of the table is pushed back. If it fits where it lands, it clicks at once. */
const backFromTheEdge = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-mending-shop/index.html`);
  await page.waitForFunction(() => window.mend?.mode);
  const found = await page.evaluate(() => {
    const heaps = () => new Set(mend.bench.groups()).size,
      drag = (k, x, y) => {
        const [a, b] = mend.bench.items()[k];
        mend.bench.down(a, b, false);
        mend.bench.move(x, y);
        mend.bench.up(false);
      },
      out = [];
    for (const [x, y] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      /* which two belong together: one is brought to the other, and then it all begins anew */
      mend.start("a1");
      const first = mend.bench.next(),
        j = mend.bench.items().findIndex((q) => Math.hypot(q[0] - first.from[0], q[1] - first.from[1]) < 1);
      drag(j, ...first.to);
      const i = mend.bench.groups().findIndex((g, k, l) => k !== j && g === l[j]);
      mend.start("a1");
      const at = mend.bench.items(),
        all = heaps(),
        /* from the one to where the other fits */
        gap = [0, 1].map((k) => mend.bench.next().to[k] - at[i][k]);
      if (i < 0 || Math.hypot(at[j][0] - first.from[0], at[j][1] - first.from[1]) > 1) continue;
      /* where it lies when it is pushed back from this side */
      drag(j, at[j][0] + x * 900, at[j][1] + y * 900);
      const edge = mend.bench.items()[j];
      drag(j, ...at[j]);
      /* its neighbour goes where the two would fit, and then it is let go 60 pixels too far outside */
      const want = [edge[0] - gap[0], edge[1] - gap[1]];
      drag(i, ...want);
      const now = mend.bench.items()[i];
      if (heaps() !== all || Math.hypot(now[0] - want[0], now[1] - want[1]) > 1) continue;
      drag(j, edge[0] + x * 60, edge[1] + y * 60);
      out.push([x, y, all - heaps()]);
    }
    return out;
  });
  check(found.length > 0, "no side of the table could be tried");
  for (const [x, y, clicks] of found) check(clicks > 0, "pushed back from", x, y, "it fits and doesn't click");
  await look("back");
};
/** The bulb, and then a machine of one's own: the bulb's sentence stays while it is the one that stands there, and nothing else does. */
const ownWay = async (page, check, look) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  await page.evaluate(() => gears.start("wind"));
  const says = () => page.locator("#say").textContent(),
    own = await says(),
    bulb = "A small gear would do well here.";
  await page.click("#hint");
  check((await says()) === bulb, "the bulb says", await says());
  await lay(page, "s4,2");
  check((await says()) === bulb, "one gear somewhere else, and it says", await says());
  await page.evaluate(() => gears.start("wind", true));
  await page.click("#hint");
  await page.click("#lever");
  check(
    (await says()).startsWith("The crank turns, and nothing else does."),
    "an empty board, and it says",
    await says(),
  );
  await lay(page, "s4,2");
  check(
    (await says()) === "The gears have to reach the ring with the picture.",
    "one gear turns with the crank, and it says",
    await says(),
  );
  await lay(page, "s6,2 s8,2 s10,2");
  check((await says()) === own, "the machine is ready, and it still says", await says());
  await look("own-way");
};
/** A gear that can't sit where it is let go: the game says why. Beside the board nobody has to say anything. */
const noPlace = async (page, check, look) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  await page.evaluate(() => gears.start("swap"));
  const put = async (kind, x, y) => {
    const s = await page.locator(`#slots [data-kind=${kind}]`).boundingBox();
    await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 3 });
    await page.mouse.up();
    return page.locator("#say").textContent();
  };
  for (const [kind, peg, why] of [
    ["big", 1, "too close to the edge"],
    ["big", 22, "the stone is in the way"],
    ["small", 56, "another gear is in the way"],
  ]) {
    const says = await put(kind, ...(await page.evaluate((i) => gears.at(i), peg)));
    check(says === `It doesn't fit there: ${why}.`, kind, "on peg", peg, "and it says", says);
  }
  await look("no-place");
  /* in the middle of three pegs, at the edge, where none is right under the finger */
  const middle = await page.evaluate(() => {
    const at = (i) => gears.at(i),
      far = (i) => Math.hypot(at(i)[0] - (at(0)[0] + at(1)[0]) / 2, at(i)[1] - at(0)[1]),
      third = Array.from({ length: 20 }, (_, i) => i + 2).sort((a, b) => far(a) - far(b))[0];
    return [0, 1].map((k) => (at(0)[k] + at(1)[k] + at(third)[k]) / 3);
  });
  const says = await put("big", ...middle);
  check(says === "It doesn't fit there: too close to the edge.", "between three pegs it says", says);
  check((await page.evaluate(() => gears.mine.length)) === 0, "a gear that doesn't fit stays");
  await page.evaluate(() => gears.start("swap"));
  const before = await page.locator("#say").textContent(),
    box = await page.locator("#slots").boundingBox();
  check((await put("big", box.x + box.width / 2, box.y + 4)) === before, "a gear put back into the box is scolded");
};
/** Two levels end in the jump on the motorbike: when the card is there, the wheels are down. */
const lands = async (page, check, look) => {
  await page.goto(`${origin}${SITE}evolution-run/index.html`);
  await page.waitForFunction(() => globalThis.evo?.levels);
  for (const level of [13, 16]) {
    const [over, high, top] = await page.evaluate((level) => {
      evo.play(level);
      evo.help();
      evo.jump(Math.max(...evo.run.course.stretches.map((s) => s.z)) - 12);
      let top = 0;
      for (let i = 0; i < 400 && evo.mode !== "end"; i++) {
        evo.step(0.05);
        top = Math.max(top, evo.high);
      }
      return [evo.run.over, evo.high, top];
    }, level);
    check(over === "won" && top > 1, `level ${level + 1} has no jump at its end:`, over, top);
    check(high === 0, `level ${level + 1}: Og hangs in the air behind the card, as high as`, high);
  }
  await look("landed");
};
/** An obstacle met in the wrong age is over, too, but its dot at the top gets a cross and isn't green. */
const crossed = async (page, check, look) => {
  await page.goto(`${origin}${SITE}evolution-run/index.html`);
  await page.waitForFunction(() => globalThis.evo?.levels);
  const dots = () =>
    page.evaluate(() => [...document.querySelectorAll("#pips i")].map((p) => p.className || "-").join());
  for (const level of [0, 18]) {
    /* somebody who never steers */
    const [right, met] = await page.evaluate((level) => {
      evo.play(level);
      evo.still();
      const met = [];
      while (met.length < 2 && !evo.run.over) {
        const { next, course } = evo.run;
        evo.jump(course.stretches[next].z - 0.5);
        const { hearts } = evo.run;
        for (let i = 0; i < 20 && evo.run.next === next; i++) evo.step(0.05, 0.05);
        met.push(evo.run.hearts < hearts ? "wrong" : "on");
      }
      return [evo.run.next, met];
    }, level);
    const now = await dots();
    check(
      met.length > 0 && now.startsWith(met.join()),
      `level ${level + 1}, after ${right}:`,
      now,
      "and not",
      met.join(),
    );
    check(met.includes("wrong"), `level ${level + 1}: nothing was missed, so this looked at nothing`, met.join());
    await look(`level ${level + 1}`);
  }
  /* and the next try begins without one */
  await page.evaluate(() => evo.play(0));
  check(!(await dots()).includes("wrong"), "the next try begins with", await dots());
};
/** The bulb in the first level rings the move the hand is showing. */
const sameMove = async (page, check, look) => {
  await page.goto(`${origin}${SITE}save-the-king/index.html`);
  await page.waitForFunction(() => window.king);
  /* somebody who knows the cards that explain the signs, so that the board is there at once */
  await page.evaluate(
    () => (localStorage.saveking = JSON.stringify({ done: {}, tries: {}, known: king.NEW, seen: true })),
  );
  await page.reload();
  await page.waitForFunction(() => window.king);
  for (let i = 0; i < 6; i++) {
    const [shown, rings] = await page.evaluate(() => {
      king.go(king.levels[0].id);
      for (let k = 0; k < 400 && king.game.phase !== "idle"; k++) king.tick(1 / 60);
      king.hint();
      king.tick(1 / 60);
      return [king.shown, king.ring].map((m) => m && [m.a, m.b].join());
    });
    check(!!shown && shown === rings, "the hand shows", shown, "and the bulb rings", rings);
  }
  await look("rings");
};
/** Somebody who had done the first fifteen levels sees that there are more, and a belt drives what hangs on its far wheel. */
const twoBelts = async (page, check, look) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  await page.evaluate(() => {
    const done = Object.fromEntries(gears.levels.slice(0, 15).map((l) => [l.id, 2]));
    localStorage.gears = JSON.stringify({ done, seen: true });
  });
  await page.reload();
  await page.waitForSelector("#menu:visible");
  const total = await page.locator("#total").textContent();
  check(/^15 new levels are waiting!.*30 of 90/.test(total), "the list says", total);
  await page.click("#go");
  check((await page.evaluate(() => gears.level.id)) === "belt", "Play doesn't go to the first new level");
  await page.evaluate(() => gears.start("belts"));
  await lay(page, "s4,6 s6,6");
  await page.click("#lever");
  const ends = () => page.evaluate(() => gears.run.ends.join());
  check((await ends()) === "good,still", "the left belt drives", await ends());
  await look("belts");
};
/** The bulb in the fight: while the runners come it doesn't take the quick hammer away, and says why. */
const notYet = async (page, check, look) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  await page.evaluate(() => gears.start("swap"));
  await lay(page, await page.evaluate(() => gears.level.key));
  await page.click("#lever");
  const until = (t) =>
      page.evaluate((t) => {
        while (gears.mode === "fight" && gears.fight.t < t) gears.tick(1 / 30);
        return gears.mode;
      }, t),
    says = () => page.locator("#say").textContent();
  check((await until(13)) === "fight", "the quick hammer loses");
  await page.click("#hint");
  check((await says()) === "Not yet. First the runners have to go down. Then ask me again.", "it says", await says());
  await look("asked early");
  await until(16.2);
  await page.click("#hint");
  check((await says()) === "Take the marked one away first.", "after the last runner it says", await says());
  await look("and now");
};
/** Half a machine: there again after the list of levels, after a reload, and after a fight in which it was changed. */
const halfMachine = async (page, check) => {
  await page.goto(`${origin}${SITE}gears-at-the-gate/index.html`);
  await page.click("#skip");
  const start = (id) => page.evaluate((i) => gears.start(i), id),
    has = () => page.evaluate(() => gears.mine.length),
    levels = async () => {
      await page.click("#home");
      await page.click("#lv");
      await page.waitForSelector("#menu:visible");
    };
  await start("wind");
  await lay(page, "s5,3 s7,3");
  check((await has()) === 2, "two gears on the board are", await has());
  await levels();
  await start("both");
  check((await has()) === 0, "another level begins with", await has(), "gears");
  await lay(page, "s7,5 s6,4 b8,2 s12,2 s14,2");
  await page.click("#lever");
  await lay(page, "b2,2");
  check((await page.evaluate(() => gears.mode)) === "fight" && (await has()) === 6, "no gear put down in the fight");
  await page.reload();
  await page.waitForSelector("#menu:visible");
  await start("both");
  check((await has()) === 5, "after a fight that was left there are", await has(), "gears and not 5");
  await start("wind");
  check((await has()) === 2, "after a reload there are", await has(), "gears and not 2");
  await page.click("#home");
  await page.click("#ag");
  check((await has()) === 0, "Empty the board leaves", await has());
  await levels();
  await start("wind");
  check((await has()) === 0, "an emptied board comes back with", await has());
};

/** Freezing town: nobody sees who is in a house, so above it stands how warm the coldest of them is, but only when somebody gets cold. */
const coldHouse = async (page, check, look) => {
  await page.goto(`${origin}${SITE}freezing-town/index.html`);
  await page.waitForFunction(() => window.town?.mode);
  /* the clock belongs to the visit, or the night goes on while it looks */
  await stopTime(page);
  /* two people in the first house, one of them that warm, and what the picture shows above its roof */
  const shown = (warm) =>
    page.evaluate((warm) => {
      const g = town.game,
        h = g.pads.findIndex((p) => p.kind === "house");
      g.pads[h].level = 1;
      g.heat = 20;
      for (const p of g.people) p.warm = 1;
      if (warm !== null)
        for (const [i, w] of [
          [0, 0.9],
          [1, warm],
        ])
          Object.assign(g.people[i], {
            state: "rest",
            job: null,
            spot: -1,
            house: h,
            warm: w,
            x: g.pads[h].x,
            y: g.pads[h].y,
          });
      town.tick(0);
      const q = town.onScreen(g.pads[h]),
        cv = document.getElementById("cv"),
        k = cv.width / innerWidth,
        box = cv.getContext("2d").getImageData((q.x - 24) * k, (q.y - 90) * k, 48 * k, 50 * k).data,
        count = { yellow: 0, blue: 0 };
      for (let i = 0; i < box.length; i += 4) {
        const is = (r, g, b) => Math.abs(box[i] - r) + Math.abs(box[i + 1] - g) + Math.abs(box[i + 2] - b) < 12;
        if (is(255, 210, 60)) count.yellow++;
        if (is(89, 183, 255)) count.blue++;
      }
      return count;
    }, warm);
  await page.evaluate(() => town.go({ ...town.levels.find((l) => l.id === "the-long-one"), fresh: [] }));
  const empty = await shown(null),
    warm = await shown(0.8),
    chilly = await shown(0.4),
    low = await shown(0.2);
  check(empty.yellow + empty.blue < 5, "a bar above an empty house", JSON.stringify(empty));
  check(warm.yellow + warm.blue < 5, "a bar above a house where everybody is warm", JSON.stringify(warm));
  check(
    chilly.yellow > 20 && chilly.blue < 5,
    "nobody sees that somebody in the house gets cold",
    JSON.stringify(chilly),
  );
  check(
    low.blue > 12 && low.yellow < 5,
    "nobody sees that somebody in the house is about to freeze",
    JSON.stringify(low),
  );
  await look("cold in the house");
};
/** Freezing town: several who freeze in one house lie side by side, each with a ring, and a tap sends help to the one that was meant. */
const sideBySide = async (page, check, look) => {
  await page.goto(`${origin}${SITE}freezing-town/index.html`);
  await page.waitForFunction(() => window.town?.mode);
  await stopTime(page);
  await page.evaluate(() => town.go({ ...town.levels.find((l) => l.id === "the-long-one"), fresh: [] }));
  const where = () =>
    page.evaluate(() => {
      town.tick(0);
      return town.game.people
        .filter((p) => p.state === "frozen")
        .map((p) => ({ id: p.id, help: p.with, ...town.onScreen((town.lying ?? ((q) => q))(p)) }));
    });
  for (const h of await page.evaluate(() => town.game.pads.flatMap((p, i) => (p.kind === "house" ? [i] : [])))) {
    await page.evaluate((h) => {
      const g = town.game;
      g.pads[h].level = 1;
      g.heat = 20;
      /* nobody has to work, so that there is always somebody who can help */
      g.crew.wood = g.crew.coal = 0;
      for (const p of g.people)
        Object.assign(p, { state: "rest", job: null, load: null, warm: 1, with: -1, x: 200, y: 200, house: -1, spot: -1, t: 0 }); // prettier-ignore
      town.tick(0);
      for (const p of g.people.slice(0, 4))
        Object.assign(p, { state: "frozen", warm: 0, x: g.pads[h].x, y: g.pads[h].y });
    }, h);
    const lie = await where(),
      x = lie.map((p) => p.x).sort((a, b) => a - b),
      wide = page.viewportSize().width;
    check(lie.length === 4, "not four of them", lie.length);
    check(
      x.every((v, i) => v > 8 && v < wide - 8 && (!i || v - x[i - 1] >= 24)),
      `house ${h}: four who froze there look like fewer`,
      JSON.stringify(x),
    );
    if (h === 1) await look("side by side");
    /* from the last to the first, so that it can't be the order that decides */
    for (const p of lie.slice(1).reverse()) {
      await page.mouse.click(p.x, p.y - 30);
      const now = await where();
      check(now.find((q) => q.id === p.id).help >= 0, `house ${h}: nobody goes to the one that was tapped`, p.id);
      check(
        now.every((q) => q.x === lie.find((l) => l.id === q.id).x),
        `house ${h}: the others move over`,
      );
    }
    if (h === 1) await look("three are helped");
  }
};
/** Freezing town: somebody who had finished it finds more nights and keeps the endless ones. A tap lights a small fire, and only the one that was meant. */
const smallFires = async (page, check, look) => {
  await page.addInitScript(() => {
    const ids =
      "first-night read-the-sky frozen-stiff knock-knock four-walls black-gold warm-hands bigger-fire last-trees the-long-one full-house the-big-one";
    if (!localStorage.getItem("freezetown"))
      localStorage.setItem(
        "freezetown",
        JSON.stringify({
          done: Object.fromEntries(ids.split(" ").map((i) => [i, 2])),
          night: 3,
          known: [],
          seen: true,
        }),
      );
  });
  await page.goto(`${origin}${SITE}freezing-town/index.html`);
  await page.waitForSelector("#total:visible");
  const total = await page.locator("#total").textContent();
  check(total.includes("12 new nights are waiting!") && total.includes("24 of 72"), "the old save says", total);
  check((await page.locator("#go").textContent()) === "Play 4-1", "Play doesn't go on with 4-1");
  check((await page.locator("#more").textContent()) === "Play night 15", "the endless nights begin somewhere else");
  check(await page.isEnabled("#more"), "the endless nights are closed again");
  await look("new nights");
  await page.evaluate(() => town.go(town.levels.find((l) => l.id === "three-logs")));
  await page.click("#ok");
  const to = (sec) =>
      page.evaluate((sec) => {
        while (town.game.time < sec && !town.game.outcome) {
          if (town.game.heat < 80) town.game.feed();
          town.game.advance(1 / 30);
        }
        town.tick(1 / 30);
      }, sec),
    tap = async (p, up) => {
      const q = await page.evaluate((p) => town.onScreen(p), p);
      await page.mouse.click(q.x, q.y - up);
    },
    now = () =>
      page.evaluate(() => ({
        lit: town.game.fires.map((f) => f.left > 0),
        ice: town.game.people.filter((p) => p.state === "frozen").map((p) => [p.x, p.y, p.with]),
        wood: town.game.stock.wood,
      }));
  await to(21);
  /* the bell moves, and page.click would wait until it stops while the night goes on */
  const bell = await page.locator("#bell").boundingBox();
  await page.mouse.click(bell.x + bell.width / 2, bell.y + bell.height / 2);
  await to(34.5);
  const was = await now();
  check(was.ice.length === 1 && was.ice[0][2] < 0, "nobody lies in the snow", JSON.stringify(was));
  await look("in the snow");
  const fires = await page.evaluate(() => town.game.fires.map((f) => ({ x: f.x, y: f.y })));
  await tap(fires[0], 6);
  const lit = await now();
  check(lit.lit[0] && !lit.lit[1] && lit.wood === was.wood - 3, "a tap on the stones", JSON.stringify(lit));
  check(lit.ice[0][2] < 0, "and somebody went out into the storm as well");
  await to(39);
  check((await now()).ice.length === 0, "the small fire thaws nobody");
  await look("small fire");
  /* the next ones get no light, and nobody goes to fetch them */
  await page.evaluate(() => town.go({ ...town.levels.find((l) => l.id === "on-foot"), fresh: [], wood: 90 }));
  await to(200);
  await page.evaluate(() => {
    for (let i = 0; i < 90; i++) town.tick(1 / 30);
  });
  await page.waitForSelector("#ag:visible");
  const says = await page.locator("#card").textContent();
  check(says.includes("They froze on their way to you"), "no light on the road, and it says", says);
  await look("no light");
};

/** Army and gates, its bridges with a railing: somebody on level 6 finds them, loses one, wins it, and the endless road stays. */
const railings = async (page, check, look) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("army")) localStorage.setItem("army", '{"lv":6,"perks":{"squad":2},"best":5,"tries":1}');
  });
  await page.goto(`${origin}${SITE}army-and-gates/index.html`);
  await page.waitForSelector("#bridges:visible");
  check((await page.locator("#modal .go").first().textContent()) === "Continue", "the first button isn't Continue");
  check(
    (await page.locator("#bridges").textContent()).includes("New: twelve bridges"),
    "nothing says that there is more",
  );
  await look("title");
  await page.click("#bridges");
  check((await page.locator("[data-b]:enabled").count()) === 2, "not two bridges are open");
  await look("list");
  /* from the start to the door, always on the sides that are asked for */
  const walk = async (sides) => {
    await page.evaluate((sides) => {
      const { G } = army;
      for (let i = 0; i < 60 * 90 && !G.over; i++) {
        G.tx = sides[G.walked.length] ? 1.8 : -1.8;
        army.step(1 / 60);
      }
    }, sides);
    await page.waitForSelector("#again:visible");
    return page.locator("#modal").textContent();
  };
  await page.click('[data-b="0"]');
  check((await page.locator(".map li").count()) === 3, "the map doesn't show three railings");
  await look("map");
  check(await page.evaluate(() => window.goBack()), "Back on the card before a bridge leaves the game");
  await page.click('[data-b="0"]');
  await page.click("#walk");
  await page.waitForSelector("#sign:visible");
  await look("sign");
  await page.evaluate(() => window.goBack());
  await page.waitForSelector("#re:visible");
  check((await page.locator(".map li").count()) === 3, "no map while it is paused");
  await look("paused");
  await page.click("#go");
  const lost = await walk([0, 0, 0]);
  check(lost.includes("The door opens for") || lost.includes("the door opens for"), "after a loss it says", lost);
  check((await page.locator(".map .cost").count()) === 1, "nothing is marked after a loss");
  await look("lost");
  await page.click("#again");
  const won = await walk([1, 1, 0]);
  check(
    won.includes("The door is open") && won.includes("Nobody could have chosen better"),
    "after the best way it says",
    won,
  );
  await look("won");
  await page.click("#on");
  check((await page.locator("#modal h2").textContent()) === "Before or after", "Next bridge isn't the second one");
  await page.click("#more");
  check((await page.locator("#bridgeSum").textContent()) === "3 of 36 stars", "the list has other stars");
  /* starting the endless road over takes nothing away here, and nothing of the bridges is in its save */
  check(
    (await page.evaluate(() => localStorage.army)) === '{"lv":6,"perks":{"squad":2},"best":5,"tries":1}',
    "a bridge changed the endless road",
  );
  await page.reload();
  await page.click("#zero");
  await page.click("#zero");
  await page.waitForTimeout(400);
  const kept = await page.evaluate(() => [
    JSON.parse(localStorage.bridges).done.behind,
    JSON.parse(localStorage.army).lv,
  ]);
  check(kept.join() === "3,1", "after starting over there is", kept.join());
  await page.goto(`${origin}${SITE}index.html`);
  check(
    (await page.locator("#army").textContent()).trim() === "You are on level 1, 3 of 36 stars",
    "the start page says",
    await page.locator("#army").textContent(),
  );
  /* two things at once: the map marks where one stood, and a gate one walked into while it was red is named */
  const both = async (step) => {
    await page.evaluate(() => {
      const done = Object.fromEntries("behind order asmany crate feed minus".split(" ").map((id) => [id, 3]));
      localStorage.bridges = JSON.stringify({ done });
      localStorage.army = '{"lv":6,"perks":{},"best":5,"tries":1}';
    });
    await page.goto(`${origin}${SITE}army-and-gates/index.html`);
    await page.click("#bridges");
    await page.click('[data-b="6"]');
    await page.click("#walk");
    await page.evaluate((step) => {
      const { G } = army;
      for (let i = 0; i < 60 * 90 && !G.over; i++) {
        const part = G.walked.length,
          foes = G.en.some((e) => !e.dead && e.y < 26 && e.y > -1),
          crate = G.ents.some((e) => e.k === "crate" && !e.used && e.y > 0);
        /* the best way over it, or always at the gate. In the end over to the gate while it is still red */
        G.tx = part === 3 ? 1.8 : part % 2 || part === 2 || step === "gate" || !(foes || crate) ? -1.8 : 1.8;
        army.step(1 / 60);
      }
    }, step);
    await page.waitForSelector("#again:visible");
    await look(`both ${step}`);
    return page.evaluate(() => ({
      says: document.getElementById("modal").textContent,
      /* from the start to the door: which of the two is marked */
      on: [...document.querySelectorAll("#modal .map li")]
        .reverse()
        .map((li) => [...li.querySelectorAll(".on")].map((e) => e.className[0]).join("")),
      cost: [...document.querySelectorAll("#modal .map li")].reverse().findIndex((li) => li.matches(".cost")),
    }));
  };
  const gate = await both("gate");
  check(gate.on[0] === "a", "only the gate on the left, and the map marks", JSON.stringify(gate));
  const red = await both("both");
  check(red.on[0] === "ab" && red.on[4] === "ab", "both one after the other, and the map marks", JSON.stringify(red));
  check(
    /The gate was still at \u2212\d+/.test(red.says) && red.cost === 4,
    "after the red gate the card says",
    JSON.stringify(red),
  );
};
/** Slide the glass: somebody who had finished it finds more bars. A cherry makes a glass better, a loss says who still waits, and the best long evening stays however one leaves. */
const moreBars = async (page, check, look) => {
  await page.addInitScript(() => {
    const ids =
      "first two sides four three puddle cloth both slick stripes cat shaker corner gate twocats hatch bend back wide zigzag lean sway swaycat swell storm party shake crowd wedding last";
    if (!localStorage.getItem("bar"))
      localStorage.setItem(
        "bar",
        JSON.stringify({ done: Object.fromEntries(ids.split(" ").map((i) => [i, 2])), seen: true, best: 0 }),
      );
  });
  await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
  await page.waitForSelector("#go:visible");
  const total = await page.locator("#total").textContent();
  check(total.includes("25 new bars are waiting!") && total.includes("60 of 165"), "the old save says", total);
  check((await page.locator("#go").textContent()) === "Play 7-1", "Play doesn't go on with 7-1");
  await look("new bars");
  await page.click("#go");
  /* the bar is there one frame after the tap: on a busy computer the first push would hit nothing */
  await page.waitForSelector("#cv:visible");
  const settle = () =>
      page.evaluate(() => {
        for (let i = 0; i < 400 && bar.busy; i++) bar.tick(1 / 30);
      }),
    /* a finger that pulls back and lets go */
    push = async (a, p) => {
      const [d, w, h] = await page.evaluate((p) => [p * bar.full() + 10, innerWidth, innerHeight], p),
        x = w / 2,
        y = h * 0.6;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - Math.sin(a) * d, y + Math.cos(a) * d, { steps: 4 });
      await page.mouse.up();
      await settle();
    },
    card = async () => {
      await page.evaluate(() => {
        for (let i = 0; i < 70; i++) bar.tick(1 / 30);
      });
      await page.waitForSelector("#ag:visible");
      return page.locator("#card").textContent();
    };
  await push(0, 0.8);
  check((await page.evaluate(() => bar.state.got[0])) === 1, "a cherry on the lemonade serves nobody");
  await look("cherry");
  await push(-0.33, 0.62);
  await push(-0.329, 0.6);
  check((await card()).includes("Nothing broken"), "7-1 isn't won");
  await page.click("#nx");
  /* all of them softly to the front: nothing breaks, and nobody has a drink */
  for (let i = 0; i < 9 && !(await page.evaluate(() => bar.state.over)); i++) await push(0, 0.2);
  const says = await card();
  check(/guest .* is still waiting for/.test(says), "after a loss it says", says);
  await look("still waiting");
  await page.click("#lv");
  /* the long evening: two served, and then each way out */
  const best = () => page.evaluate(() => JSON.parse(localStorage.bar).best),
    serve = async (n) => {
      await page.waitForSelector("#long:visible");
      await page.click("#long");
      await page.evaluate((n) => {
        for (let i = 0; i < n; i++) {
          const s = bar.state,
            { guests } = bar.bar,
            [x, y] = [guests[0].x, guests[0].y - 13];
          s.glasses.push({ id: ++s.ids, k: guests[0].want[s.got[0]], x, y, vx: 0, vy: 1 });
          s.moving = true;
          for (let k = 0; k < 90; k++) bar.tick(1 / 30);
        }
      }, n);
    };
  const out = {
    "Start over": async () => {
      await page.click("#home");
      await page.click("#ag");
      await page.click("#home");
      await page.click("#lv");
    },
    Bars: async () => {
      await page.click("#home");
      await page.click("#lv");
    },
    "a reload": () => page.reload(),
    "All games": async () => {
      await page.click("#home");
      await page.click("#card [data-all]");
      await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
    },
  };
  let n = 0;
  for (const [way, leave] of Object.entries(out)) {
    await serve(++n);
    await leave();
    check((await best()) === n, `${way} forgets the best evening`, await best(), "instead of", n);
    await page.waitForSelector("#long:visible");
    check((await page.locator("#long").textContent()).includes(`Best: ${n} served`), `the start page after ${way}`);
  }
};

/** Slide the glass, no glasses left, and the drink somebody waits for stands on the bar: was it there in time, or did it come with the last glass? */
const inTime = async (page, check, look) => {
  const both = [
    "Begin with that while a few glasses are left.",
    "One stands on the bar, but it only came with the last glass.",
  ];
  for (const language of ["en", "tr", "fa"]) {
    const words = language === "en" ? {} : JSON.parse(readFileSync(`games/slide-the-glass/texts/${language}.json`));
    for (const there of [true, false]) {
      await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
      await page.waitForFunction(() => window.bar);
      await page.evaluate((l) => {
        localStorage.language = JSON.stringify(l);
        localStorage.bar = JSON.stringify({ done: {}, seen: true, best: 0 });
      }, language);
      await page.reload();
      await page.waitForFunction(() => window.bar?.mode === "menu");
      await page.evaluate((there) => {
        bar.start("cat");
        const { state, rules } = bar,
          i = bar.bar.guests.findIndex((_, i) => rules.wantOf(bar.bar, state, i)),
          k = rules.wantOf(bar.bar, state, i),
          last = bar.bar.glasses.length - 1;
        /* one glass left. Either the drink stands beside where it starts, or the last glass is that drink itself */
        state.glasses = there ? [{ id: 900, k, x: bar.bar.start.x + 30, y: bar.bar.start.y + 30, vx: 0, vy: 0 }] : [];
        state.pushed = last;
        bar.bar.glasses[last] = there ? 1 : k;
      }, there);
      /* as softly as it goes, so that the last glass stays on the bar */
      for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowDown");
      await page.keyboard.press(" ");
      await page.evaluate(() => {
        for (let i = 0; i < 900 && bar.mode !== "over"; i++) bar.tick(1 / 30);
      });
      await page.waitForSelector("#ag:visible", { timeout: 5000 });
      const says = await page.locator("#card p").first().textContent(),
        [yes, no] = (there ? both : [...both].reverse()).map((w) => words[w] ?? w);
      check(says.includes(yes) && !says.includes(no), `${language}, ${there ? "there before" : "just come"}:`, says);
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0))));
      await look(`${language} ${there ? "before" : "last"}`);
    }
  }
};
/** Slide the glass: after a win the sign beside the bar says as many glasses as the card. */
const signAndCard = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    window.written = [];
    const { fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...at) {
      written.push(String(text));
      return fillText.call(this, text, ...at);
    };
  });
  await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
  await page.waitForFunction(() => window.bar?.levels);
  const [sign, before] = await page.evaluate(() => {
    const q = bar.levels.find((l) => l.spare > 2),
      read = () => {
        written.length = 0;
        bar.tick(0.01);
        return written.filter((w) => / left$/.test(w)).join();
      };
    bar.start(q.id);
    bar.state.pushed = q.glasses.length - 2;
    const before = read();
    bar.state.over = "done";
    return [read(), before];
  });
  check(before === "1 left", "with two glasses, one of them in front, the sign says", before);
  check(sign === "2 left", "after the win with two glasses it says", sign);
  await page.evaluate(() => {
    for (let i = 0; i < 200 && bar.mode === "play"; i++) bar.tick(0.05);
  });
  const card = await page.locator("#card p").first().textContent();
  check(card.includes("you had 2"), "the card says", card);
  await look("won");
};
/** Evolution run: who misses the last age and still gets there reads "You did it!", and not what was needed. */
const neededNoMore = async (page, check, look) => {
  await page.goto(`${origin}${SITE}evolution-run/index.html`);
  await page.waitForFunction(() => globalThis.evo?.levels);
  const [over, missed, goal, said] = await page.evaluate(() => {
    evo.play(evo.levels.findIndex((_, i) => (evo.play(i), !evo.run.course.stretches.some((s) => s.boss || s.or))));
    evo.still();
    const { run } = evo,
      { stretches } = run.course,
      last = stretches[stretches.length - 1];
    Object.assign(run, {
      next: stretches.length - 1,
      item: last.items.length,
      z: last.z - 0.5,
      hearts: 3,
      time: last.want ? 0 : 99,
    });
    for (let i = 0; i < 40 && !run.over; i++) evo.step(0.05, 0.05);
    return [
      run.over,
      3 - run.hearts,
      document.getElementById("goal").textContent,
      document.getElementById("say").textContent,
    ];
  });
  check(
    over === "won" && missed === 1,
    "the last age was not missed and the run won, so this looked at nothing",
    over,
    missed,
  );
  check(goal === "You did it!" && !said, "the panel says", goal, "and below it stands", said);
  await look("did it");
};
/** Two down the slide: two have not both put a finger down, one goes back, and the other one's tap opens nothing on the list. */
const lateFinger = async (page, check, look) => {
  await page.goto(`${origin}${SITE}two-down-the-slide/index.html`);
  await page.click("#skip");
  await page.click("#pick2");
  await page.evaluate(() => slide2.ready(0));
  await page.waitForSelector("#pause:visible");
  const at = await page.evaluate(() => {
    window.goBack();
    const r = document.querySelector("#menu a, #menu .all")?.getBoundingClientRect();
    return r && [r.x + r.width / 2, r.y + r.height / 2];
  });
  check(at, "there is no way to all games on the list");
  await page.mouse.click(...at);
  await page.waitForTimeout(300);
  if (!page.url().includes("two-down-the-slide")) return check(false, "the tap went to", page.url());
  await look("list");
  /* and a moment later it does what it says */
  await page.waitForFunction(() => !document.querySelector("#menu").style.pointerEvents);
  await page.click("#go");
  check((await page.evaluate(() => slide2.mode)) === "ready", "the list takes no taps any more");
};
/** Slide the glass, the long evening: its card says why the bar closed, whether the glasses fell or the guests went home. */
const eveningEnds = async (page, check, look) => {
  await page.addInitScript(() => localStorage.setItem("bar", JSON.stringify({ done: {}, seen: true, best: 3 })));
  await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
  await page.waitForFunction(() => window.bar?.mode === "menu");
  /* every push the same: far too hard, or so softly that nobody gets a drink */
  const evening = async (power) => {
    const how = await page.evaluate((power) => {
      bar.start("evening");
      for (let i = 0; i < 200 && !bar.state.over; i++) {
        bar.rules.push(bar.bar, bar.state, i % 2 ? 0.25 : -0.25, power);
        for (let k = 0; k < 400 && bar.busy; k++) bar.tick(1 / 30);
      }
      const { over, broken, left } = bar.state;
      for (let i = 0; i < 90; i++) bar.tick(1 / 30);
      return { over, broken, left };
    }, power);
    await page.waitForSelector("#ag:visible");
    await page.waitForTimeout(900);
    return { ...how, says: await page.locator("#card").textContent() };
  };
  const hard = await evening(1);
  check(hard.broken > hard.left && /glasses on the floor/.test(hard.says), "glasses fell, and the card says", hard);
  await look("glasses fell");
  await page.click("#ag");
  const soft = await evening(0.3);
  check(soft.left > soft.broken && /guests went home thirsty/.test(soft.says), "guests left, and the card says", soft);
  await look("guests left");
  /* several can leave after one push: the card counts as the crosses at the top do */
  for (const [broken, left, want] of [
    [0, 3, "Three guests went home thirsty. Look at the rings"],
    [0, 4, "4 guests went home thirsty. Look at the rings"],
    [0, 5, "5 guests went home thirsty. Look at the rings"],
    [1, 2, "Glasses on the floor: 1. Guests who went home thirsty: 2. Look at the rings"],
    [1, 4, "Glasses on the floor: 1. Guests who went home thirsty: 4. Look at the rings"],
    [2, 1, "Two glasses on the floor, and one guest went home thirsty."],
    [2, 2, "Glasses on the floor: 2. Guests who went home thirsty: 2."],
    [2, 3, "Glasses on the floor: 2. Guests who went home thirsty: 3. Look at the rings"],
    [3, 2, "Glasses on the floor: 3. Guests who went home thirsty: 2."],
    [3, 1, "Glasses on the floor: 3. Guests who went home thirsty: 1."],
    [3, 0, "Three glasses on the floor."],
    [4, 0, "4 glasses on the floor."],
  ]) {
    await page.evaluate(
      ([broken, left]) => {
        bar.start("evening");
        Object.assign(bar.state, { broken, left, over: "broken" });
        for (let i = 0; i < 90; i++) bar.tick(1 / 30);
      },
      [broken, left],
    );
    await page.waitForSelector("#ag:visible");
    const says = await page.locator("#card").textContent();
    check(says.includes(want), broken, "glasses and", left, "guests, and the card says", says);
  }
};

/** Slide the glass, full tables: somebody with all 45 bars finds ten more, and two lemonades that meet push away what stands around them. */
const fullTables = async (page, check, look) => {
  await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
  await page.waitForFunction(() => window.bar);
  await page.evaluate(() => {
    const done = Object.fromEntries(bar.levels.slice(0, 45).map((l) => [l.id, 2]));
    localStorage.setItem("bar", JSON.stringify({ done, seen: true, best: 4 }));
  });
  await page.reload();
  await page.waitForSelector("#go:visible");
  const total = await page.locator("#total").textContent();
  check(total.includes("10 new bars are waiting!") && total.includes("90 of 165"), "with 45 bars it says", total);
  check((await page.locator("#go").textContent()) === "Play 10-1", "Play doesn't go on with 10-1");
  await page.click("#go");
  await page.waitForSelector("#cv:visible");
  await look("full table");
  await page.evaluate(() => {
    const e = bar.state.events,
      add = e.push;
    window.rings = 0;
    e.push = (...all) => {
      window.rings += all.filter((q) => q.is === "ring").length;
      return add.apply(e, all);
    };
  });
  const [d, w, h] = await page.evaluate(() => [0.95 * bar.full() + 10, innerWidth, innerHeight]);
  await page.mouse.move(w / 2, h * 0.6);
  await page.mouse.down();
  await page.mouse.move(w / 2, h * 0.6 + d, { steps: 4 });
  await page.mouse.up();
  await page.evaluate(() => {
    for (let i = 0; i < 600 && bar.busy; i++) bar.tick(1 / 30);
  });
  check((await page.evaluate(() => window.rings)) > 2, "a hard push into the full table, and hardly a ring goes out");
};

/** Slide the glass, full tables: one push that throws many down costs two at most, and the card after a loss knows a long row. */
const onTheHouse = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.setItem("bar", JSON.stringify({ done: {}, seen: true, best: 0 }));
  });
  await page.goto(`${origin}${SITE}slide-the-glass/index.html`);
  await page.waitForFunction(() => window.bar?.mode === "menu");
  /* a first push that throws down three or more */
  const fell = await page.evaluate(() => {
    const { rules: R, levels } = bar,
      b = levels.find((l) => l.id === "wall");
    for (let a = -0.6; a < 0.6; a += 0.02)
      for (let p = 0.6; p <= 1; p += 0.05) {
        const s = R.begin(b);
        R.push(b, s, a, p);
        R.settle(b, s);
        const n = s.events.filter((e) => e.is === "break" && e.k !== R.CHERRY).length;
        if (n < 3) continue;
        bar.start(b.id);
        R.push(bar.bar, bar.state, a, p);
        return n;
      }
  });
  check(fell > 2, "no first push throws down three");
  const free = await page.evaluate(() => {
    let words = 0;
    const { fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...at) {
      if (text === "on the house!") words++;
      return fillText.call(this, text, ...at);
    };
    for (let i = 0; i < 2000 && words < 6; i++) bar.tick(1 / 60);
    return words;
  });
  check(free, "nobody says that the third one is on the house");
  await look("on the house");
  const now = await page.evaluate(() => {
    for (let i = 0; i < 2000 && bar.busy; i++) bar.tick(1 / 60);
    return [bar.state.broken, bar.mode, document.querySelectorAll("#lives .off").length];
  });
  check(now.join() === "2,play,2", `after a push that threw down ${fell}:`, now.join());
  await page.evaluate(() => goBack());
  check((await page.locator("#card").textContent()).includes("never costs more than two"), "the pause doesn't say it");
  await look("the pause");
  await page.evaluate(() => {
    goBack();
    for (let n = 0; n < 40 && bar.mode === "play"; n++) {
      bar.rules.push(bar.bar, bar.state, n * 0.13 - 0.5, 1);
      for (let i = 0; i < 2000 && (bar.busy || (bar.state.over && bar.mode === "play")); i++) bar.tick(1 / 60);
    }
  });
  check((await page.locator("#card h2").textContent()) === "The bar is closed", "careless pushes don't close it");
  await look("closed");
};

/** Fins or shoes?: somebody who had finished it finds more tracks. The tray stays at the first stall and the pick comes along, a small
 * bag holds two things, a stall that takes the wrong thing is named after the race, and on a low screen the button covers nothing. */
const swapStalls = async (page, check, look) => {
  await page.addInitScript(() => {
    /* time only goes on when the visit says so */
    window.requestAnimationFrame = () => 1;
    const done = Object.fromEntries([..."abcd"].flatMap((c) => [1, 2, 3, 4, 5, 6].map((i) => [c + i, 2])));
    if (!localStorage.getItem("fins"))
      localStorage.setItem("fins", JSON.stringify({ done, seen: true, best: {}, today: { day: 0, stars: 0, row: 0 } }));
  });
  await page.goto(`${origin}${SITE}fins-or-shoes/index.html`);
  await page.waitForSelector("#go:visible");
  const total = await page.locator("#total").textContent();
  check(total.includes("12 new tracks are waiting!") && total.includes("48 of 108"), "the old save says", total);
  check((await page.locator("#go").textContent()) === "Play 5-1", "Play doesn't go on with 5-1");
  await look("new tracks");
  /* goes on until the stripes at the end of the next piece, or until the card is there */
  const on = () =>
      page.evaluate(() => {
        const from = fins.race.now ? fins.race.me.seg : -1;
        for (let i = 0; i < 9000 && fins.mode !== "over"; i++) {
          fins.tick(1 / 60);
          const { me, segs } = fins.race,
            s = segs[me.seg];
          if (fins.mode === "play" && me.seg !== from && s.next >= 0 && s.n - me.at < Math.min(2, s.n * 0.4)) return;
        }
      }),
    tap = (t) => page.tap(`#things [data-t=${t}]`),
    bag = () => page.evaluate(() => fins.race.me.bag.join());
  await page.click("#go");
  await page.click("#off");
  for (const t of ["tray", "shoes", "tray"]) {
    await on();
    await tap(t);
  }
  check((await page.locator("#things .stays").getAttribute("data-t")) === "tray", "nothing says what stays there");
  await look("stall");
  await on();
  check((await bag()) === "shoes,umbrella,pick", "after the stall the bag is", await bag());
  check((await page.locator("#things [data-t=pick]").count()) === 1, "no button for the pick");
  for (const t of ["shoes", "umbrella", "pick", "shoes"]) {
    await tap(t);
    await on();
  }
  await page.waitForSelector("#nx:visible");
  check((await page.evaluate(() => fins.save.done.e1)) === 3, "5-1 isn't won");
  /* two things in the bag. The shoes stay at the first stall, and that was wrong */
  await page.evaluate(() => fins.start("e6"));
  check((await page.locator("#off").textContent()) === "Pack 2 more", "the small bag wants more");
  for (const t of ["fins", "shoes", "tray"]) await page.click(`#shelf [data-t=${t}]`);
  check((await page.evaluate(() => fins.bag.join())) === "shoes,tray", "the small bag holds more than two");
  await page.click("#off");
  await on();
  await tap("shoes");
  for (let i = 0; i < 12 && (await page.evaluate(() => fins.mode)) !== "over"; i++) {
    await on();
    if ((await page.evaluate(() => fins.mode)) === "over") break;
    /* always the right thing for the next piece, and no thought for the stall */
    const t = await page.evaluate(() => {
      const { me, segs } = fins.race,
        best = { road: "shoes", down: "tray", ice: "tray", river: "fins", mud: "fins" }[segs[segs[me.seg].next].k];
      return segs[me.seg].stall && !me.bag.includes(segs[me.seg].stall) ? "shoes" : best;
    });
    if ((await bag()).includes(t)) await tap(t);
  }
  const says = await page.locator("#card").textContent();
  check(says.includes("the better thing to leave at the stall"), "after the wrong swap the card says", says);
  await look("wrong swap");
  /* always the right thing, but each time a second after the stripes: that is the reason, and not a wrong thing */
  await page.evaluate(() => fins.start("a4"));
  await page.click("#off");
  for (let i = 0; i < 40; i++) {
    const t = await page.evaluate(() => {
      const from = fins.race.me.seg;
      for (let n = 0, past = 0; n < 9000 && fins.mode !== "over"; n++) {
        fins.tick(1 / 60);
        const { me, segs } = fins.race;
        past = me.seg === from ? 0 : past + 1;
        if (past === 60)
          return { road: "shoes", down: "shoes", river: "fins", mud: "fins", gap: "umbrella", wind: "umbrella" }[
            segs[me.seg].k
          ];
      }
      return "";
    });
    if (!t) break;
    await tap(t);
  }
  const late = await page.locator("#card").textContent();
  check(
    /Changing before or after the stripes cost you \d\.\d s\./.test(late),
    "after changing late the card says",
    late,
  );
  await look("beside the stripes");
  /* all five things can be seen before one packs, also with the bars of a browser around the page */
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width, height: 560 });
  const covered = await page.evaluate(() =>
    fins.tracks
      .map((t) => t.id)
      .filter((id) => {
        fins.start(id);
        const { top } = document.getElementById("off").getBoundingClientRect();
        return [...document.querySelectorAll("#shelf button")].some((b) => b.getBoundingClientRect().bottom > top);
      })
      .join(" "),
  );
  check(!covered, "the button covers things on", covered);
  await look("low screen");
  await page.setViewportSize({ width, height });
};

/** The short runway: whoever lets go lands in the hay or worse and is told why, and a finger that follows the tip gets three stars. */
const shortRunway = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-short-runway/index.html`);
  await page.click("#skip");
  await page.evaluate(() => runway.start("foot"));
  await look("before the flight");
  /* the clock belongs to the test, so that a slow computer flies the same way */
  await page.evaluate(() => {
    runway.clock.own = true;
    window.on = (sec) => {
      for (let i = 0; i < Math.round(sec / 0.025) && runway.mode === "run"; i++) runway.tick(0.025);
      return { ...runway.plane, mode: runway.mode };
    };
  });
  const { width, height } = page.viewportSize(),
    down = () => page.mouse.down(),
    up = () => page.mouse.up();
  await page.mouse.move(width * 0.6, height * 0.55);
  await down();
  await up();
  let now = await page.evaluate(() => on(30));
  check(now.over && now.over !== "landed", "letting go lands the plane", now.over);
  await page.evaluate(() => (runway.clock.own = false));
  await page.waitForSelector("#ag:visible");
  const says = await page.locator("#card").textContent();
  check(/Too steep|Too slow|touched down|in the way/.test(says), "it says why", says);
  await look("not landed");
  /* the whole flight along the tip, the finger goes down and up at the right place */
  await page.click("#ag");
  await page.evaluate(() => (runway.clock.own = true));
  await page.mouse.move(width * 0.6, height * 0.55);
  await down();
  let held = true;
  for (let i = 0; i < 400; i++) {
    const want = await page.evaluate(() => {
      const p = on(0.05),
        f = runway.flight,
        r = f.runways[0],
        line = [
          ...f.tip,
          [r.from - 20, r.h + 14],
          [r.from + 10, r.h + 6],
          [r.from + 40, r.h - 60],
          [r.to + 900, r.h - 60],
        ],
        at = (x) => {
          const k = Math.max(
              1,
              line.findIndex((q) => q[0] >= x),
            ),
            [a, b] = [line[k - 1], line[k]];
          return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
        },
        x = p.x + p.v * 0.2,
        slope = (at(x + 30) - at(x - 10)) / 40;
      if (p.mode !== "run") return null;
      return p.a - 0.03 < Math.atan(slope) + Math.max(-0.5, Math.min(0.5, (at(p.x + p.v * 0.1) - p.h) / 70));
    });
    if (want === null) break;
    if (want !== held) {
      held = want;
      await (want ? down() : up());
    }
  }
  await up();
  await page.evaluate(() => (runway.clock.own = false));
  await page.waitForSelector("#nx:visible");
  now = await page.evaluate(() => [runway.save.done.foot, runway.plane.over]);
  check(now[0] === 3, "along the tip, stars", ...now);
  await look("landed");
  await page.click("#nx");
  check(await page.evaluate(() => runway.flight.id === "late" && runway.mode === "ready"), "the next flight waits");
};
/** The short runway: down on the grass just before the runway, and before the strip with the post. The card says so, in every language. */
const beforeTheRunway = async (page, check, look) => {
  const ORANGE = "You came down before the runway. It begins at the orange flag. Stay up a little longer.",
    YELLOW = "You came down before the strip. It begins at the yellow flag. Stay up a little longer.";
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}the-short-runway/index.html`);
    await page.evaluate((l) => {
      localStorage.language = JSON.stringify(l);
      localStorage.runway = JSON.stringify({ done: {}, seen: true });
    }, language);
    await page.reload();
    await page.waitForFunction(() => window.runway && document.fonts.status === "loaded");
    const words = language === "en" ? {} : JSON.parse(readFileSync(`games/the-short-runway/texts/${language}.json`)),
      { width, height } = page.viewportSize();
    for (const [id, says] of [
      ["foot", ORANGE],
      ["sack", YELLOW],
      /* in the tunnel, and behind the barn */
      ["station", YELLOW],
      ["barn", ORANGE],
    ]) {
      await page.evaluate((id) => {
        runway.clock.own = true;
        runway.start(id);
      }, id);
      await page.mouse.click(width * 0.6, height * 0.55);
      await page.evaluate(() => {
        const r = runway.flight.runways[0];
        Object.assign(runway.plane, { x: r.from - 56, h: r.h + 1, v: 100, a: -0.1 });
        for (let i = 0; i < 400 && runway.mode === "run"; i++) runway.tick(0.025);
        runway.clock.own = false;
      });
      await page.waitForSelector("#ag:visible");
      const card = await page.$eval("#card", (c) => [c.querySelector("h2").textContent, c.querySelector("p:not(.legend)").textContent]); // prettier-ignore
      check(card[0] === (words["Too early"] ?? "Too early"), language, id, "the card is called", card[0]);
      check(card[1] === (words[says] ?? says), language, id, "the card says", card[1]);
      await look(`${id} ${language}`);
    }
  }
};
/** A pause is a still picture. Drawing it again and again empties the battery, and on a slow phone the buttons wait for it. */
const restsInPause = async (page, check, drawn) => {
  check(await page.evaluate(() => window.goBack()), "Back does not pause");
  /* counted in frames, not in seconds: a slow computer needs longer for the one picture that belongs to the pause */
  const frames = (n) =>
    page.evaluate(async (n) => {
      for (let i = 0; i < n; i++) await new Promise((next) => requestAnimationFrame(next));
    }, n);
  /* a screen turned just before may be told late, and that is worth one more picture. But it has to come to rest */
  let before = -1,
    more = 1;
  for (let i = 0; i < 8 && more; i++) {
    before = await page.evaluate(drawn);
    await frames(4);
    more = (await page.evaluate(drawn)) - before;
  }
  check(before > 0 && more === 0, "draws on while it is paused, pictures in four frames:", more);
  /* turning the phone wipes the picture, so then it is needed once more */
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width: height, height: width });
  /* as long as every other wait: the page hears of it only when the browser gets to draw */
  for (let i = 0; i < 200 && (await page.evaluate(drawn)) === before; i++) await page.waitForTimeout(200);
  check((await page.evaluate(drawn)) > before, "the picture is gone after turning the phone in a pause");
  await page.setViewportSize({ width, height });
};
/** In Telegram, somebody drags over the picture and the phone's Back comes in between, as with a swipe from the edge, or the window is made
    small. Whatever the fingers still do in that moment, nobody lands in the list. `start` begins a level, `mode` says where the game is, `run` is its word for playing. Every
    way of doing it only in one game: the others have the same few lines. */
const backWhileDragging = (game, start, mode, run, all) => async (page, check, look) => {
  await inAccount(page);
  await page.clock.install();
  await page.addInitScript((key) => (localStorage[key] ??= JSON.stringify({ done: {}, seen: true })), saves.keys[game]);
  await page.goto(`${origin}${SITE}${game}/index.html#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  await page.waitForSelector("#menu:visible [data-all], #menu:visible");
  await page.waitForFunction(
    () => window.goBack && window.squad?.loaded !== false && document.fonts.status === "loaded",
  );
  const on = (ms) => page.clock.runFor(ms),
    now = () => page.evaluate(mode),
    tell = (type, data) => page.evaluate(([t, d]) => Telegram.WebView.receiveEvent(t, d), [type, data]),
    { width, height } = page.viewportSize(),
    /* where the buttons of the pause are, and the middle */
    places = async () => [
      /* the card slides in by the clock on the wall */
      (await page.$eval("#card", (c) =>
        Promise.all(
          c
            .getAnimations({ subtree: true })
            .filter((a) => a.effect.getTiming().iterations !== Infinity)
            .map((a) => a.finished),
        ).then(() => {}),
      ),
      [width / 2, height / 2]),
      ...(
        await page.$$eval("#card button", (l) =>
          l.map((b) => {
            const r = b.getBoundingClientRect();
            return [r.x + r.width / 2, r.y + r.height / 2];
          }),
        )
      ).reverse(),
    ];
  await stopTime(page);
  const going = async () => {
      for (let i = 0; i < 100 && (await now()) !== run; i++) await on(100);
      return (await now()) === run;
    },
    begin = async () => {
      await page.evaluate(start);
      await going();
      await on(300);
    };
  await begin();
  const ways = {
    back: () => tell("back_button_pressed"),
    "a small window": async () => {
      await tell("visibility_changed", { is_visible: false });
      await tell("visibility_changed", { is_visible: true });
    },
  };
  const kinds = all
    ? Object.keys(ways).flatMap((name) =>
        [false, true].flatMap((still) => [
          [name, still, 150, 0],
          [name, still, 300, 54],
        ]),
      )
    : [
        ["back", false, 150, 0],
        ["back", true, 300, 0],
      ];
  for (const [name, still, wait, far] of kinds) {
    const what = `${name}${still ? ", the finger still there" : ""}, ${wait} ms later ${far ? `a drag of ${far}` : "a tap"}`;
    if ((await now()) !== run) await begin();
    await page.mouse.move(width / 2, height * 0.6);
    await page.mouse.down();
    for (let i = 1; i < 6; i++) {
      await page.mouse.move(width / 2 + i * 8, height * 0.6 - i * 4);
      await on(50);
    }
    if (!still) await page.mouse.up();
    await ways[name]();
    check((await now()) === "pause", "no pause after", what);
    if (still) {
      /* goes on drawing for a while, and looks at the picture, not at the card */
      for (let i = 1; i < 12; i++) {
        await page.mouse.move(width / 2 + 40 - i * 6, height * 0.6 - 20);
        await on(100);
      }
      await page.mouse.up();
    }
    for (const [x, y] of await places()) {
      await on(wait);
      await page.mouse.move(x, y);
      await page.mouse.down();
      if (far) await page.mouse.move(x + far, y, { steps: 3 });
      await on(40);
      await page.mouse.up();
      const at = await now();
      if (at === "pause") continue;
      check(false, `${what} ends in "${at}"`);
      break;
    }
    if (name === "back" && !still && !far && wait === 150) await look("back while drawing");
    /* quiet again: one tap goes on */
    if ((await now()) === "pause") {
      await on(2600);
      await page.click("#card .go");
      check(await going(), "one tap doesn't go on after", what);
    }
  }
  const go = async () => (await places()).at(-1);
  /* Back while nobody touches anything brings a card that takes the first tap */
  if ((await now()) !== run) await begin();
  await on(1500);
  await tell("back_button_pressed");
  await on(50);
  await page.mouse.click(...(await go()));
  check((await now()) !== "pause", "Back in a quiet moment brings a card that takes no tap");
  if (!all) return;
  await going();
  /* and so does one that somebody asked for, also right after drawing. Back twice goes on, as before */
  await page.mouse.move(width / 2, height * 0.6);
  await page.mouse.down();
  await page.mouse.move(width / 2 + 40, height * 0.6, { steps: 3 });
  await page.mouse.up();
  await on(100);
  await page.click("#home");
  await on(50);
  await page.mouse.click(...(await go()));
  check((await now()) === run, "the button for a pause brings a card that takes no tap:", await now());
  await on(1500);
  await tell("back_button_pressed");
  await tell("back_button_pressed");
  check((await now()) === run, "Back twice doesn't go on:", await now());
};
const STEERED = {
  "the-long-net": [() => longnet.start("rope"), () => longnet.mode, "run", true],
  "small-fish-big-sea": [() => reef.start(reef.ids[0]), () => reef.mode, "play"],
  "the-bus-that-grows": [() => (bus.go(bus.levels[0].id), bus.mode === "plan" && bus.drive()), () => bus.mode, "play"],
  "the-winter-clearing": [() => glade.start(glade.maps[0].id), () => glade.mode, "play"],
  "two-down-the-slide": [() => (slide2.start(), slide2.bots()), () => slide2.mode, "race"],
  "drive-the-digger": [() => digger.start(digger.plans[0].id), () => digger.mode, "play"],
  /* after a pause everything waits for the finger */
  "one-more-soldier": [() => squad.start("road"), () => squad.mode.replace("run", "ready"), "ready"],
  "under-the-sand": [() => sand.start(sand.maps[0].id), () => sand.mode, "play"],
  "the-last-chest": [() => chest.start("first"), () => chest.mode, "play"],
};
/** The long net: a finger swims the net round the fish, carries and sells them, and a day that was left in the middle goes on later. */
/** The second winter at the long net: each new thing is announced, said and drawn, and both big fires have the right words. */
const secondWinter = async (page, check, look) => {
  await page.addInitScript(() => (localStorage.longnet ??= JSON.stringify({ done: { last: 3 }, seen: true })));
  await page.goto(`${origin}${SITE}the-long-net/index.html`);
  await page.waitForFunction(() => window.longnet?.loaded !== false && longnet.mode === "menu");
  check(
    (await page.$$eval("#chapters [data-id], #chapters button", (l) => l.length)) >= 20,
    "the list has less than twenty days",
  );
  await page.evaluate(() => (longnet.clock.own = true));
  const hint = () => page.textContent("#hint"),
    /** Starts a day, lies a net out to the far side, and lets a moment pass. `put` changes the river. */
    out = (id, put = "") =>
      page.evaluate(
        ([id, put]) => {
          longnet.start(id);
          const c = longnet.camp;
          for (let i = 0; i < 240; i++) longnet.tick(1 / 30);
          c.net.mode = "out";
          c.net.away = true;
          c.net.pts = [[-5, 0.35], [-6, -3], [-6, -6], [-5, -9], [-2, -9.4], [1, -9], [3, -6], [3, -3]].map(([x, z]) => ({ x, z })); // prettier-ignore
          Object.assign(c.you, { x: 3.4, z: -2.6, vx: 0, vz: 0 });
          new Function("c", put)(c);
          for (let i = 0; i < 8; i++) longnet.tick(1 / 30);
          for (let i = 0; i < 3; i++) longnet.draw(0.1);
        },
        [id, put],
      ),
    shut = () =>
      page.evaluate(() => {
        Object.assign(longnet.camp.you, { x: 1.4, z: -0.8 });
        longnet.tick(1 / 30);
        longnet.draw(0.05);
        return document.getElementById("note").textContent;
      });
  await page.evaluate(() => {
    longnet.start("gulls");
    for (let i = 0; i < 40; i++) longnet.tick(1 / 30);
  });
  check(/Gulls/.test(await page.textContent("#note")), "nobody says that the gulls come");
  await out("gulls");
  check(/gulls/.test(await hint()), "no word about the gulls in the water:", await hint());
  await look("gulls");
  await out(
    "little",
    "for (const f of c.shoal) if (f.small) Object.assign(f, { x: -1, z: -6, home: { x: -1, z: -6 } });",
  );
  check(/little ones/.test(await hint()), "no word about the little ones:", await hint());
  await look("little ones");
  check(/took the room/.test(await shut()), "nobody says what the little ones did");
  await out("jelly", "c.jelly.forEach((j, i) => Object.assign(j, { x: i % 3, z: -6 }));");
  check(/jellyfish/.test(await hint()), "no word about the jellyfish:", await hint());
  await look("jellyfish");
  check(/jellyfish/.test(await shut()), "nobody says what the jellyfish did");
  await out("old", "Object.assign(c.shoal.find((f) => f.old), { x: -2, z: -5.5 });");
  check(/old one is out there/.test(await hint()), "no word about the old one:", await hint());
  await look("the old one");
  check(/old one/.test(await shut()), "the old one is in the net, and nobody is glad");
  for (const [id, words, next] of [
    ["last", /last gate is open/, true],
    ["great", /Two winters/, false],
  ]) {
    await page.evaluate((id) => {
      longnet.start(id);
      longnet.camp.won = true;
      for (let i = 0; i < 600 && !document.querySelector("#card:not([hidden]) #nx"); i++) longnet.tick(1 / 30);
    }, id);
    const card = await page.textContent("#card");
    check(words.test(card), `${id} ends with`, card);
    check(/Next day/.test(card) === next, `${id}: the way to the next day`);
  }
  await look("the second fire");
};
const theLongNet = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-long-net/index.html`);
  await page.click("#skip");
  await page.click("#st");
  await page.waitForFunction(() => longnet.mode === "run");
  /* the clock belongs to the visit, so that a slow computer plays the same way */
  await page.evaluate(() => (longnet.clock.own = true));
  const { width, height } = page.viewportSize(),
    x = width / 2,
    y = height * 0.66,
    on = (sec) =>
      page.evaluate((sec) => {
        for (let i = 0; i < Math.round(sec * 60) && longnet.mode === "run"; i++) longnet.tick(1 / 60);
        const { camp, goal, mode } = longnet;
        return { mode, x: camp.you.x, z: camp.you.z, net: camp.net.mode, hauls: camp.hauls, goal };
      }, sec),
    /* the camera looks from a corner */
    drag = async (s, to) => {
      const a = to[0] - s.x,
        b = to[1] - s.z,
        right = 0.8 * a + 0.6 * b,
        up = (0.6 * a - 0.8 * b) * 0.783,
        far = Math.hypot(right, up);
      await page.mouse.move(x + (far > 0.25 ? (right / far) * 40 : 0), y - (far > 0.25 ? (up / far) * 40 : 0));
    };
  /* who has never walked is told how, also after a tap that did nothing */
  const hint = () => page.textContent("#hint:visible");
  check(/drag/.test(await hint()), "the first day begins without a word about dragging:", await hint());
  await look("how to walk");
  await on(14);
  check(/drag/.test(await hint()), "nobody has walked, and the word about dragging is gone:", await hint());
  await page.mouse.move(x, y);
  await page.mouse.down();
  let s = await on(1.5);
  check(s.net === "idle" && s.hauls === 0, "a finger that rests swims away");
  await page.mouse.move(x - 40, y);
  await on(0.4);
  check(!/drag/.test(await hint()), "the word about dragging stays after the first steps");
  await page.mouse.up();
  await on(1);
  await page.mouse.click(x, y);
  await on(0.1);
  check(/drag/.test(await hint()), "a tap does nothing, and nobody says why:", await hint());
  await on(5);
  check(!/drag/.test(await hint()), "the word about dragging never goes");
  await page.mouse.move(x, y);
  await page.mouse.down();
  const round = [
    [-6.6, -4],
    [-3, -6.4],
    [1.4, -4.6],
  ];
  let leg = 0,
    seen = false;
  for (let i = 0; i < 900 && s.mode === "run"; i++) {
    if (s.net !== "out") leg = 0;
    else if (leg < 3 && Math.hypot(round[leg][0] - s.x, round[leg][1] - s.z) < 1) leg++;
    const to = s.net === "out" && leg < 3 ? round[leg] : s.goal && [s.goal.x, s.goal.z];
    if (to) await drag(s, to);
    if (leg === 2 && !seen) {
      seen = true;
      await page.evaluate(() => {
        for (let i = 0; i < 40; i++) longnet.draw(0.05, i === 39);
      });
      await look("round the fish");
    }
    s = await on(0.12);
  }
  await page.mouse.up();
  check(s.mode === "over", "the finger can't feed everybody on the first day", s);
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) longnet.tick(0.1);
  });
  await page.waitForSelector("#nx:visible");
  check((await page.evaluate(() => JSON.parse(localStorage.longnet).done.first)) > 0, "the first day is not won");
  await look("everybody has eaten");
  /* a day in the middle: what was sold, paid and bought is still there after the page was closed */
  await page.evaluate(() => {
    longnet.begin("gate", { id: "gate", t: 30, cash: 70, fish: 21, soup: 30, own: ["net", "mate", "ice", "kitchen"] });
    for (let i = 0; i < 240; i++) longnet.tick(1 / 60);
  });
  await page.click("#home");
  await page.reload();
  await page.waitForSelector("#go:visible");
  await page.click("#go");
  await page.waitForFunction(() => longnet.mode === "run");
  const kept = await page.evaluate(() => {
    const { day, fish, cash, own, t } = longnet.camp;
    return { id: day.id, fish: fish.left, cash: cash.n, own: [...own].join(), t };
  });
  check(
    kept.id === "gate" && kept.fish <= 21 && kept.cash === 70 && kept.own === "net,mate,ice,kitchen" && kept.t >= 30,
    "the day in the middle comes back as",
    JSON.stringify(kept),
  );
  /* the numbers of the day are there at once, not only with the next picture */
  const first = await page.evaluate(() => {
    longnet.start("rope");
    return ["nfish", "time", "hint"].map((id) => document.getElementById(id).textContent);
  });
  check(first[0] === "90" && first[1] === "0:00" && first[2], "a new day begins with", ...first);
  /* the card at the end names the time for one star more: 45 seconds for three, 80 for two */
  for (const [t, tip] of [
    [60, "Three stars: be done after 0:45."],
    [100, "Two stars: be done after 1:20."],
  ]) {
    const said = await page.evaluate((t) => {
      longnet.begin("first", { id: "first", t, cash: 0, fish: 0, soup: 0, own: [] });
      for (let i = 0; i < 40; i++) longnet.tick(0.1);
      return document.querySelector("#card .tip")?.textContent;
    }, t);
    check(said === tip, `after ${t} seconds the card says`, said);
  }
  await page.evaluate(() =>
    longnet.begin("gate", { id: "gate", t: 30, cash: 70, fish: 21, soup: 30, own: ["net", "mate", "ice", "kitchen"] }),
  );
  await page.waitForTimeout(400);
  await look("back in the kitchen");
  await restsInPause(page, check, () => longnet.info().frame);
  const arrow = await page.locator("#card [data-all] svg").boundingBox();
  check(arrow.height < 30, "the arrow on the pause card is as high as", arrow.height);
};
/** One more soldier: the pause card doesn't praise the red plates, and the card after a fire says how many the fire took. */
const fireAndRed = async (page, check, look) => {
  const EVERY = "<b>Right:</b> every plate is a soldier more.",
    RED = "<b>Right:</b> every plate is a soldier more, only the red ones take some away.",
    FIRE = "The fire took {n} of your soldiers. Lead the pot to where you needn't be, and step aside before it lands.";
  /* the card fades in: for the picture it is there at once */
  const there = () =>
    page.evaluate(() =>
      document.getAnimations().forEach((a) => Number.isFinite(a.effect.getComputedTiming().endTime) && a.finish()),
    );
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}one-more-soldier/index.html`);
    await page.evaluate((l) => {
      localStorage.language = JSON.stringify(l);
      localStorage.squad = JSON.stringify({ done: {}, seen: true });
    }, language);
    await page.reload();
    await page.waitForFunction(() => window.squad && squad.loaded !== false);
    const words = language === "en" ? {} : JSON.parse(readFileSync(`games/one-more-soldier/texts/${language}.json`)),
      { width, height } = page.viewportSize(),
      begin = async (id) => {
        await page.evaluate((id) => {
          squad.clock.own = true;
          squad.start(id);
        }, id);
        await page.mouse.move(width / 2, height * 0.7);
        await page.mouse.down();
        await page.mouse.up();
      };
    for (const [id, line] of [
      ["road", EVERY],
      ["red", RED],
    ]) {
      await begin(id);
      await page.keyboard.press("Escape");
      const first = await page.evaluate(() => document.querySelector("#card li")?.innerHTML);
      check(first === (words[line] ?? line), language, id, "the pause card says", first);
      await there();
      await look(`pause ${id} ${language}`);
    }
    /* the fire has taken more than ever stood there together, and then somebody of the horde gets the last one */
    await begin("ring");
    const n = await page.evaluate(() => {
      const s = squad.run;
      Object.assign(s, { burnt: 20, most: 15, n: 1 });
      s.runners.push({ x: s.x, z: 0, hp: 1e9, f: 0, quick: false });
      for (let n = 0; n < 1800 && (!s.over || document.getElementById("card").hidden); n++) {
        for (const u of s.runners) u.x = s.x;
        squad.tick(1 / 60 + 1e-9);
      }
      return s.burnt;
    });
    await page.waitForSelector("#card h2");
    const says = await page.evaluate(() => document.querySelector("#card p")?.textContent);
    check(
      says === (words[FIRE] ?? FIRE).replace("{n}", n.toLocaleString(language)),
      language,
      "the card after the fire says",
      says,
    );
    await there();
    await look(`after the fire ${language}`);
  }
};
/** One more soldier 1-1: in the middle it says that one has to follow the nearest ones, and so does the card for somebody who stood still there. */
const followNearest = async (page, check, look) => {
  const TIP = "Shots fly straight ahead: go where they are nearest.",
    CARD = "Most of them walked past your shots. Those fly straight ahead: in the middle, follow whoever is nearest.";
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}one-more-soldier/index.html`);
    await page.evaluate((l) => {
      localStorage.language = JSON.stringify(l);
      localStorage.squad = JSON.stringify({ done: {}, seen: true });
    }, language);
    await page.reload();
    await page.waitForFunction(() => window.squad && squad.loaded !== false);
    const words = language === "en" ? {} : JSON.parse(readFileSync(`games/one-more-soldier/texts/${language}.json`)),
      play = (until, x) =>
        page.evaluate(
          ([until, x]) => {
            for (let n = 0; n < 9000 && squad.mode === "run" && squad.run.t < until; n++) {
              squad.run.to = x;
              squad.tick(1 / 60 + 1e-9);
            }
            squad.draw(0.016);
            return document.getElementById("hint").hidden ? "" : document.getElementById("hint").textContent;
          },
          [until, x],
        );
    await page.evaluate(() => {
      squad.clock.own = true;
      squad.start("road");
    });
    const { width, height } = page.viewportSize();
    await page.mouse.move(width / 2, height * 0.7);
    await page.mouse.down();
    await page.mouse.up();
    await play(14, 9);
    const tip = await play(16, 0.5);
    check(tip === (words[TIP] ?? TIP), language, "in the middle it says", tip);
    await look(`in the middle ${language}`);
    const box = await page.locator("#hint").boundingBox();
    check(box && box.x >= 0 && box.x + box.width <= width, language, "the sentence is cut off", JSON.stringify(box));
    check((await play(24, 0.5)) === "", language, "the sentence never goes away");
    /* the whole road takes long, once is enough */
    if (language !== "en") {
      check(words[CARD], language, "the card after standing still isn't translated");
      continue;
    }
    await play(999, 0.5);
    await page.evaluate(() => {
      for (let n = 0; n < 900 && !document.querySelector("#card:not([hidden])"); n++) squad.tick(1 / 60);
    });
    const card = await page.textContent("#card p");
    check(card === CARD, "after standing still the card says", card);
    await look(`stood still ${language}`);
  }
};
/** One more soldier: a finger that trembles moves nobody, whoever stays at the belt is run over and told why, and with a plan the same finger wins. */
const oneMoreSoldier = async (page, check, look) => {
  const { planner } = await import("../games/one-more-soldier/src/players.ts");
  await page.goto(`${origin}${SITE}one-more-soldier/index.html`);
  await page.click("#skip");
  await page.click("#st");
  await page.waitForFunction(() => squad.mode === "ready");
  /* the clock belongs to the visit, so that a slow computer plays the same way */
  await page.evaluate(() => (squad.clock.own = true));
  const { width, height } = page.viewportSize(),
    y = height * 0.7,
    on = (sec) =>
      page.evaluate((sec) => {
        for (let i = 0; i < Math.round(sec * 60) && squad.mode === "run"; i++) squad.tick(1 / 60 + 1e-9);
        return squad.run;
      }, sec),
    seen = () => page.evaluate(() => squad.draw(0.016));
  let x = width / 2;
  const slide = async (far) => {
    x = Math.max(-400, Math.min(width + 400, x + (far / 10.4) * Math.min(width, height * 0.62)));
    await page.mouse.move(x, y);
  };
  await page.mouse.move(x, y);
  await page.mouse.down();
  let s = await on(0.2);
  const from = s.x;
  for (const d of [2, -2, 3, -1, 0, 3, -3]) {
    await page.mouse.move(x + d, y);
    s = await on(0.1);
  }
  check(s.x === from, "a finger that trembles moves the squad from", from, "to", s.x);
  await slide(8);
  s = await on(3);
  check(s.x > 3 && s.n > 3, "a slide to the right brings no soldiers", s.x, s.n);
  await seen();
  await look("at the belt");
  s = await on(200);
  check(s.over === "lost", "the belt alone wins");
  await page.mouse.up();
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) squad.tick(0.1);
  });
  const says = await page.locator("#card").textContent();
  check(says.includes("you stood at the belt"), "it says why", says);
  await look("run over");
  await page.click("#ag");
  await page.evaluate(() => squad.draw(0.016));
  x = width / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const hand = planner({ full: 60 });
  s = await on(0.05);
  for (let i = 0; i < 700 && !s.over; i++) {
    /* a slack string lies between finger and squad, so very small ways are left out */
    const far = hand(s) - s.to;
    if (Math.abs(far) > 0.15) await slide(far);
    if (i === 160) {
      await seen();
      await look("in the middle");
    }
    s = await on(0.2);
  }
  await page.mouse.up();
  check(s.over === "won", "a finger with a plan is", s.over, s.why, "after", s.t, "seconds with", s.n);
  check((await page.evaluate(() => squad.save.done.road)) >= 2, "the win is not saved at once");
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) squad.tick(0.1);
    squad.draw(0.016);
  });
  await page.waitForSelector("#nx:visible");
  await look("won");
  await page.click("#nx");
  check(await page.evaluate(() => squad.run.l.id === "wood" && squad.mode === "ready"), "the next road waits");
};
/** One more soldier with pots of pitch: who had finished sees that there is more, who stays in the ring burns and reads why, and a finger that leads
 * the ring and stands behind the fire wins. */
const burningPitch = async (page, check, look) => {
  const { PLANS, careful, planner } = await import("../games/one-more-soldier/src/players.ts"),
    { aimed } = await import("../games/one-more-soldier/src/rules.ts");
  await page.goto(`${origin}${SITE}one-more-soldier/index.html`);
  await page.evaluate(() => {
    const done = Object.fromEntries(squad.levels.slice(0, 14).map((l) => [l.id, 2]));
    localStorage.squad = JSON.stringify({ done, seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => squad.mode === "menu" && squad.loaded);
  const head = await page.textContent("#total");
  check(/12 new roads are waiting/.test(head) && /28 of 78/.test(head), "who had finished reads", head);
  check(/5-1/.test(await page.textContent("#go")), "and plays on with", await page.textContent("#go"));
  await look("more roads");
  const { width, height } = page.viewportSize(),
    y = height * 0.7,
    on = (sec) =>
      page.evaluate((sec) => {
        for (let i = 0; i < Math.round(sec * 60) && squad.mode === "run"; i++) squad.tick(1 / 60 + 1e-9);
        return squad.run;
      }, sec),
    slide = async (far) => {
      x += (far / 10.4) * Math.min(width, height * 0.62);
      await page.mouse.move(x, y);
    };
  let x = width / 2;
  await page.click("#go");
  await page.waitForFunction(() => squad.mode === "ready");
  await page.evaluate(() => (squad.clock.own = true));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await on(0.1);
  await slide(8);
  let s = await on(8);
  check(aimed(s) < 2.5 && s.x > 3, "the ring is there", aimed(s), s.x);
  await page.evaluate(() => squad.draw(0.016));
  await look("the ring");
  /* the pot flies, and the squad steps aside: a ring stays where it comes down, until it is there */
  for (let i = 0; i < 40 && !s.pots.some((p) => s.t < p.at); i++) s = await on(0.1);
  const pot = s.pots.at(-1),
    rings = () => page.evaluate(() => (squad.draw(0.016), squad.rings()));
  check(pot && s.t < pot.at, "no pot flies at", s.t);
  await slide(-4);
  s = await on(1);
  const [follows, lies] = await rings();
  check(
    follows === null && lies === pot.x && Math.abs(s.x - lies) > 2,
    "while the pot flies to",
    pot.x,
    "the rings are at",
    follows,
    lies,
    "and the squad at",
    s.x,
  );
  await look("the pot flies");
  s = await on(pot.at - s.t + 0.1);
  check((await rings())[1] === null, "the ring is still there when it burns");
  await look("it burns");
  await slide(4);
  s = await on(60);
  await page.mouse.up();
  check(s.over === "lost" && s.why === "pitch", "who stays is", s.over, s.why, s.t);
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) squad.tick(0.1);
  });
  const says = await page.textContent("#card");
  check(/stood in the fire/.test(says), "it says why", says);
  await look("burnt");
  await page.evaluate(() => {
    squad.start("behind");
    squad.draw(0.016);
  });
  x = width / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const hand = careful(planner(PLANS[3]));
  let shown = false;
  s = await on(0.05);
  for (let i = 0; i < 700 && !s.over; i++) {
    const far = hand(s) - s.to;
    if (Math.abs(far) > 0.15) await slide(far);
    if (!shown && s.t > 25) {
      shown = true;
      await page.evaluate(() => squad.draw(0.016));
      await look("behind the fire");
    }
    s = await on(0.2);
  }
  await page.mouse.up();
  check(s.over === "won", "a finger behind the fire is", s.over, s.why, "after", s.t, "seconds with", s.n);
  check((await page.evaluate(() => squad.save.done.behind)) >= 1, "the win is not saved");
};
/** The last chest: a finger that steers hires neighbours, fetches the gold and holds the first night. Somebody who does nothing loses it and reads
 * why. Every night begins, and a price is paid only by whoever stands still on it. */
const theLastChest = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-last-chest/index.html`);
  await page.waitForFunction(() => window.chest?.loaded);
  await page.click("#skip");
  await page.click("#st");
  await page.waitForFunction(() => chest.mode === "play");
  await page.evaluate(() => (chest.clock.own = true));
  const { width, height } = page.viewportSize(),
    X = width / 2,
    Y = height * 0.75,
    on = (sec) =>
      page.evaluate((sec) => {
        for (let i = 0; i < Math.round(sec * 30) && chest.mode === "play"; i++) chest.tick(1 / 30 + 1e-9);
      }, sec),
    after = () =>
      page.evaluate(() => {
        for (let i = 0; i < 30; i++) chest.tick(0.1);
        chest.draw(0.016);
      }),
    seen = async (what) => {
      await page.evaluate(() => {
        for (let i = 0; i < 4; i++) chest.draw(0.3);
      });
      await look(what);
    };
  let down = false;
  /* the finger pulls him there; near enough, it lets go */
  const pull = async (x, z) => {
    const far = Math.hypot(x, z);
    if (far < 0.2) {
      if (down) await page.mouse.up();
      down = false;
      return;
    }
    if (!down) {
      await page.mouse.move(X, Y);
      await page.mouse.down();
      down = true;
    }
    const k = Math.min(45, Math.max(14, far * 34));
    await page.mouse.move(X + (x / far) * k, Y + (z / far) * k * 0.81);
  };
  await seen("the first night");
  let g;
  for (let i = 0; i < 1200; i++) {
    g = await page.evaluate(() => {
      const { g, offers } = chest,
        { hero } = g,
        far = (o) => Math.hypot(o.x - hero.x, o.z - hero.z),
        crowd = g.lane.flat(),
        buy = g.posts
          .flatMap((p) => offers(g, p).map((o) => ({ x: o.at[0], z: o.at[1], price: o.price, more: !!p.kind })))
          .filter((o) => !g.posts.some((p) => !p.kind) || !o.more)
          .sort((a, b) => far(a) - far(b))[0],
        gold = g.coins
          .filter((c) => g.phase !== "fight" || crowd.every((m) => Math.hypot(m.x - c.x, m.z - c.z) > 1.1))
          .sort((a, b) => far(a) - far(b))[0],
        close = crowd.find((m) => far(m) < 1),
        to = close
          ? { x: 2 * hero.x - close.x, z: 2 * hero.z - close.z }
          : buy && g.purse >= buy.price
            ? buy
            : gold && (g.coins.length > 5 || g.phase !== "fight")
              ? gold
              : { x: hero.x, z: hero.z };
      return {
        over: g.over,
        why: g.why,
        t: g.t,
        hired: g.posts.filter((p) => p.kind).length,
        x: to.x - hero.x,
        z: to.z - hero.z,
      };
    });
    if (g.over) break;
    await pull(g.x, g.z);
    await on(0.2);
    if (i === 150) await seen("neighbours");
  }
  if (down) await page.mouse.up();
  check(g.over === "won" && g.hired === 3, "a finger with a plan is", g.over, g.why, "after", g.t, "with", g.hired);
  check((await page.evaluate(() => chest.save.done.first)) >= 1, "the win is not saved at once");
  await after();
  await page.waitForSelector("#nx:visible");
  await look("the chest is safe");
  await page.click("#nx");
  check((await page.evaluate(() => `${chest.mode} ${chest.g.l.id}`)) === "play stone", "the next night doesn't begin");
  /* nobody does anything */
  await page.evaluate(() => chest.start("first"));
  await on(150);
  await after();
  const says = await page.textContent("#card");
  check(/empty/.test(says) && /still gold in your purse/.test(says), "after a lazy night it says", says);
  await look("the chest is empty");
  await page.click("#ag");
  check((await page.evaluate(() => chest.mode)) === "play", "the same night again");
  /* arrow keys steer as well */
  const x = await page.evaluate(() => chest.g.hero.x);
  await page.keyboard.down("ArrowLeft");
  await on(0.3);
  await page.keyboard.up("ArrowLeft");
  check((await page.evaluate(() => chest.g.hero.x)) < x - 0.3, "the arrow key moves nobody");
  await page.keyboard.press("Escape");
  check((await page.evaluate(() => chest.mode)) === "pause", "Escape doesn't stop the night");
  await look("a break");
  await page.click("#on");
  /* every night, with its village and its neighbours */
  for (const id of await page.evaluate(() => chest.levels.map((l) => l.id))) {
    await page.evaluate((id) => {
      chest.start(id);
      const { g } = chest;
      g.posts.forEach((p, i) => i % 2 || Object.assign(p, { kind: g.l.kinds[(i / 2) % g.l.kinds.length], rank: 1 }));
      for (let i = 0; i < 20 * 30 && chest.mode === "play"; i++) chest.tick(1 / 30 + 1e-9);
    }, id);
    await seen(id);
  }
};
/** Mind the gap: a finger shuts the way and reads why that was wrong, takes the wall back and draws two with a gap. Then it taps cards, drags
 * one fighter onto another and wins. A wall drawn in the middle of the fight costs the wood that was bought. */
const mindTheGap = async (page, check, look) => {
  const { ANSWERS } = await import("../games/mind-the-gap/src/answers.ts");
  await page.goto(`${origin}${SITE}mind-the-gap/index.html`);
  await page.click("#skip");
  await page.click("#st");
  await page.waitForFunction(() => gap.mode === "draw");
  await page.evaluate(() => {
    gap.clock.own = true;
    gap.draw(0.016);
  });
  const { width } = page.viewportSize(),
    at = (x, z) => page.evaluate(([x, z]) => gap.seen(x, 0, z), [x, z]),
    /* one line over the screen; a narrow phone ends before the hedge does */
    drag = async (points) => {
      const way = [];
      for (const [x, z] of points) way.push(await at(x, z));
      for (const p of way) p.x = Math.max(4, Math.min(width - 4, p.x));
      await page.mouse.move(way[0].x, way[0].y);
      await page.mouse.down();
      for (const p of way.slice(1)) await page.mouse.move(p.x, p.y, { steps: 6 });
      await page.mouse.up();
    },
    on = (sec) =>
      page.evaluate((sec) => {
        for (let i = 0; i < Math.round(sec * 30) && gap.mode === "fight"; i++) gap.tick(1 / 30 + 1e-9);
        const { g } = gap;
        return { over: g.over, why: g.why, coins: g.coins, wood: g.wood, posts: g.s.posts.length, t: g.s.t, on: g.on };
      }, sec),
    after = () =>
      page.evaluate(() => {
        for (let i = 0; i < 30; i++) gap.tick(0.1);
        gap.draw(0.016);
      }),
    seen = () => page.evaluate(() => gap.draw(0.016)),
    corners = (l) => l.filter((_, i) => i % 5 === 0 || i === l.length - 1);
  check(await page.isDisabled("#fight"), "a fight without any wall");
  await drag([
    [-7.4, -7.5],
    [7.4, -7.5],
  ]);
  await seen();
  await look("shut");
  await page.click("#fight");
  let g = await on(100);
  check(g.over === "lost" && g.why === "shut", "a shut way ends", g.over, g.why);
  await after();
  const says = await page.locator("#card").textContent();
  check(says.includes("takes an axe"), "it says why", says);
  await look("overrun");
  await page.click("#nw");
  check(await page.evaluate(() => gap.lines.length === 1), "the wall is still there to look at");
  await page.click("#undo");
  check(await page.evaluate(() => gap.lines.length === 0 && gap.left === 46), "the wood comes back");
  for (const l of ANSWERS.gap["funnel 3 m"]) await drag(corners(l));
  check(await page.evaluate(() => gap.lines.length === 2), "two walls");
  await seen();
  await look("a gap");
  await page.click("#fight");
  let merged = 0,
    s = await on(0.1);
  for (let i = 0; i < 260 && !s.over; i++) {
    const pair = s.on.findIndex((u) => u?.kind === "archer" && u.rank === 1);
    if (merged < 2 && s.on.filter((u) => u?.kind === "archer" && u.rank === 1).length > 5) {
      /* by hand: the first one onto the last one */
      const to = s.on.findLastIndex((u) => u?.kind === "archer" && u.rank === 1),
        where = (q) => page.evaluate((q) => gap.SQUARES[q], q),
        [a, b] = [await where(pair), await where(to)];
      await drag([
        [a.x, a.z],
        [b.x, b.z],
      ]);
      s = await on(0.03);
      check(s.on[to]?.rank === 2 && !s.on[pair], "one dragged onto another gives", JSON.stringify(s.on));
      merged++;
      continue;
    }
    const card = page.locator('.c[data-k="archer"]');
    if (!(await card.evaluate((c) => c.classList.contains("no")))) await card.click();
    if (i === 30) {
      await seen();
      await look("the fight");
    }
    s = await on(0.5);
  }
  check(merged === 2 && s.over === "won", "a finger with a plan is", s.over, s.why, "after", s.t);
  check((await page.evaluate(() => gap.save.done.gap)) >= 2, "the win is not saved at once");
  await after();
  await page.waitForSelector("#nx:visible");
  await look("won");
  await page.click("#nx");
  check(await page.evaluate(() => gap.mode === "draw" && gap.g.l.id === "twigs" && !gap.lines.length), "next level");
  /* wood in the middle of the fight */
  await page.evaluate(() => gap.start("later"));
  for (const l of ANSWERS.later.small) await drag(corners(l));
  await page.click("#fight");
  g = await on(0.1);
  for (let i = 0; i < 60 && g.coins < 120; i++) {
    if (g.on.filter(Boolean).length < 5) await page.evaluate(() => document.querySelector(".c:not(.no)")?.click());
    g = await on(0.5);
  }
  await page.locator('.c[data-k="wood"]').click();
  g = await on(0.05);
  check(g.wood === 10, "bought wood", g.wood);
  const { posts } = g;
  await drag([
    [-1.6, -1.2],
    [-1.4, 0.4],
    [-1.4, 1.2],
  ]);
  g = await on(0.05);
  check(g.posts > posts + 3 && g.wood < 8.5 && g.wood > 6, "a wall in the fight", g.posts - posts, g.wood);
  await seen();
  await look("new wood");
  await page.keyboard.press("Escape");
  check(await page.evaluate(() => gap.mode === "pause"), "a break in the fight");
  await look("a break");
  await page.click("#on");
  check(await page.evaluate(() => gap.mode === "fight"), "and on");
};
/** Mind the gap: somebody who had done all 14 levels sees that there are more. A funnel in the middle misses the fire, and the card says so; one wall
 * that leads there wins. Whoever comes out of the pond is wet and doesn't burn, and "New walls" in a break keeps what is drawn. */
const firesAndPonds = async (page, check, look) => {
  const { ANSWERS } = await import("../games/mind-the-gap/src/answers.ts");
  const { funnel } = await import("../games/mind-the-gap/src/players.ts");
  await page.goto(`${origin}${SITE}mind-the-gap/index.html`);
  await page.waitForFunction(() => window.gap);
  await page.evaluate(() => {
    const done = Object.fromEntries(gap.levels.slice(0, 14).map((l) => [l.id, 3]));
    localStorage.gap = JSON.stringify({ done, seen: true });
  });
  await page.reload();
  await page.waitForSelector("#total:visible");
  const total = await page.textContent("#total"),
    first = await page.textContent("#go");
  check(total === "12 new levels are waiting!42 of 78 stars" && first === "Play 4-1", "the menu says", total, first);
  await look("more levels");
  await page.click("#go");
  await page.waitForFunction(() => gap.mode === "draw");
  const { width } = page.viewportSize(),
    seen = () => page.evaluate(() => gap.draw(0.016)),
    draw = async (walls) => {
      for (const l of walls) {
        const way = await page.evaluate((l) => l.map(([x, z]) => gap.seen(x, 0, z)), l.filter((_, i) => i % 5 === 0 || i === l.length - 1)); // prettier-ignore
        for (const p of way) p.x = Math.max(4, Math.min(width - 4, p.x));
        await page.mouse.move(way[0].x, way[0].y);
        await page.mouse.down();
        for (const p of way.slice(1)) await page.mouse.move(p.x, p.y, { steps: 4 });
        await page.mouse.up();
      }
    },
    /* the archer card as soon as there are coins for it, up to that second */
    fight = async (sec) => {
      for (;;) {
        const s = await page.evaluate(() => {
          for (let i = 0; i < 15 && gap.mode === "fight"; i++) gap.tick(1 / 30 + 1e-9);
          return { ...gap.g, s: 0, t: gap.g.s.t, wet: gap.g.s.wet.reduce((a, b) => a + b, 0) };
        });
        if (s.over || s.t >= sec) return s;
        const card = page.locator('.c[data-k="archer"]');
        if (!(await card.evaluate((c) => c.classList.contains("no")))) await card.click();
      }
    },
    card = async () => {
      await page.evaluate(() => {
        for (let i = 0; i < 30; i++) gap.tick(0.1);
        gap.draw(0.016);
      });
      return page.textContent("#card");
    };
  await page.evaluate(() => (gap.clock.own = true));
  await seen();
  const [box, squares] = await page.evaluate(() => [document.getElementById("say").getBoundingClientRect().top, gap.seen(0, 0, 6.2).y]); // prettier-ignore
  check(width > 600 || box > squares - 1, "the hint lies on the squares", box, squares);
  await look("a fire");
  await draw(funnel(3));
  await page.click("#fight");
  let s = await fight(100);
  check(s.over === "lost" && s.why === "cold", "past the fire", s.over, s.why);
  const says = await card();
  check(says.includes("went past the fire"), "it says why", says);
  await page.click("#nw");
  while (await page.isEnabled("#undo")) await page.click("#undo");
  await draw(ANSWERS.warm.low);
  await page.click("#fight");
  s = await fight(16);
  check(s.embers[0].took > 50, "the fire takes only", s.embers[0].took);
  await seen();
  await look("through the fire");
  s = await fight(100);
  check(s.over === "won", "one good wall is", s.over, s.why);
  await card();
  await page.click("#nx");
  check(await page.evaluate(() => gap.g.l.id === "corner" && !gap.lines.length), "next level");
  await page.evaluate(() => gap.start("socks"));
  await draw(ANSWERS.socks.round);
  await seen();
  await look("a pond");
  await page.click("#fight");
  s = await fight(17);
  check(s.wet > 0 && s.embers[0].took > 5, "wet and burnt", s.wet, s.embers[0].took);
  await seen();
  await look("wet");
  await page.keyboard.press("Escape");
  await page.click("#ag");
  check(await page.evaluate(() => gap.mode === "draw" && gap.lines.length === 2), "the walls are gone after a break");
};
/** The short runway: somebody who had finished it finds more flights. One stops on the way, may stand there as long as one likes, crashes after
 * the start, reads why, and goes on from the stop with a full tank. */
const postOnTheWay = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-short-runway/index.html`);
  await page.waitForFunction(() => window.runway);
  await page.evaluate(() => {
    const done = Object.fromEntries(runway.levels.slice(0, 20).map((l) => [l.id, 3]));
    localStorage.runway = JSON.stringify({ done, seen: true });
  });
  await page.reload();
  await page.waitForSelector("#go:visible");
  const menu = await page.locator("#menu").textContent();
  check(/6-1/.test(await page.locator("#go").textContent()) && menu.includes("60 of 96"), "more flights after the last one", menu.slice(0, 200)); // prettier-ignore
  await page.click("#go");
  check(await page.evaluate(() => runway.flight.id === "sack" && runway.mode === "ready"), "the first new flight");
  const { width, height } = page.viewportSize(),
    down = () => page.mouse.down(),
    up = () => page.mouse.up();
  await page.evaluate(() => {
    runway.clock.own = true;
    window.on = (sec, until) => {
      for (let i = 0; i < Math.round(sec / 0.025) && runway.mode === "run" && !until?.(runway.plane); i++)
        runway.tick(0.025);
      return { ...runway.plane, mode: runway.mode };
    };
    /* low over the grass and onto the strip */
    Object.assign(runway.plane, { x: 940, h: 12, v: 100, a: -0.08 });
  });
  await page.mouse.move(width * 0.6, height * 0.55);
  await down();
  await up();
  let p = await page.evaluate(() => on(9));
  check(p.had[0] && !p.over && p.v === 0 && p.petrol === 8, "it stands at the stop with a full tank", p);
  await page.waitForFunction(() => document.getElementById("say").textContent.includes("The post is in"));
  await look("the post is in");
  const stood = p.x;
  await page.click("#home");
  await page.waitForSelector("#card:visible");
  await page.click("#on");
  check(await page.evaluate(() => runway.mode === "run" && on(1).v === 0), "after a pause it still stands");
  /* a new touch starts it, but whoever lets go for good comes down again */
  await down();
  p = await page.evaluate(() => on(5, (q) => q.on < 0 && q.x > 1345));
  await up();
  check(p.on < 0 && p.h > 3, "a new touch, and it flies", p);
  p = await page.evaluate(() => on(12));
  check(p.over && p.over !== "landed" && p.x > stood + 60, "it comes down again", p.over, p.x);
  await page.evaluate(() => (runway.clock.own = false));
  await page.waitForSelector("#fs:visible");
  const says = await page.locator("#card").textContent();
  check(says.includes("Down again right after the start"), "it says why", says);
  await look("down again too soon");
  await page.evaluate(() => (runway.clock.own = true));
  await page.click("#fs");
  p = await page.evaluate(() => on(2));
  check(p.x === stood && p.petrol === 8 && p.had[0] && !p.over && p.v === 0, "on from the stop", p);
  await page.evaluate(() => runway.menu());
};
/** Bucket brigade: a finger that slides to the barrel and stays there loses, and the card says why. */
const tooLong = async (page, check, look) => {
  await byHand(page);
  await page.goto(`${origin}${SITE}bucket-brigade/index.html`);
  await page.click("#skip");
  await page.evaluate(() => brigade.start("greedy"));
  const to = (x) => page.evaluate((x) => brigade.at(x), x);
  await page.mouse.move(...(await to(5)));
  await page.mouse.down();
  await page.mouse.move(...(await to(1.3)), { steps: 4 });
  check(await page.evaluate(() => brigade.mode === "run"), "a touch doesn't begin the evening");
  /* time goes by quicker for this one */
  await page.evaluate(() => {
    for (let i = 0; i < 60; i++) brigade.tick(0.1);
  });
  const now = await page.evaluate(() => ({
    at: brigade.placeOf(brigade.fire.x),
    out: "smith" in brigade.fire.helpers,
  }));
  check(now.at === "barrel" && now.out, "the finger is at the barrel, and", JSON.stringify(now));
  await look("at the barrel");
  await page.evaluate(() => {
    for (let i = 0; i < 900 && brigade.mode === "run"; i++) brigade.tick(0.1);
    /* until the card is there */
    for (let i = 0; i < 50; i++) brigade.tick(0.1);
  });
  await page.mouse.up();
  await page.waitForSelector("#ag:visible");
  const says = await page.locator("#card").textContent();
  /* the smith is out, so the barrel is empty: it isn't to blame */
  check(says.includes("there was nothing to do"), "too long where the barrel was, and it says", says);
  await look("too long");
};
/** Bucket brigade: a finger that goes to the pump at once. Nobody gets on with too few, and too early is said after the loss. */
const tooEarly = async (page, check, look) => {
  await byHand(page);
  /* somebody who had finished the first fifteen */
  await page.addInitScript(() => {
    const ids =
      "street buckets smith stove three elephant penguin leak cloud greedy holes alley twice gusts last".split(" ");
    if (!localStorage.getItem("buckets"))
      localStorage.setItem("buckets", JSON.stringify({ done: Object.fromEntries(ids.map((i) => [i, 2])), seen: true }));
  });
  await page.goto(`${origin}${SITE}bucket-brigade/index.html`);
  await page.waitForSelector("#total:visible");
  const total = await page.locator("#total").textContent();
  check(total.includes("12 new evenings are waiting!") && total.includes("30 of 81"), "the old save says", total);
  check((await page.locator("#go").textContent()) === "Play 4-1", "Play doesn't go on with 4-1");
  await look("new evenings");
  await page.click("#go");
  const to = (x) => page.evaluate((x) => brigade.at(x), x),
    run = (sec) =>
      page.evaluate((n) => {
        for (let i = 0; i < n && brigade.mode === "run"; i++) brigade.tick(0.1);
      }, sec * 10);
  await page.mouse.move(...(await to(5)));
  await page.mouse.down();
  await page.mouse.move(...(await to(1.3)), { steps: 4 });
  await run(2);
  check(await page.evaluate(() => brigade.fire.squad === 5), "somebody got on the pump with too few");
  check((await page.locator("#say").textContent()).includes("You are only five"), "too few, and nobody says so");
  await look("too few");
  await page.mouse.move(...(await to(8.7)), { steps: 4 });
  await page.evaluate(() => {
    for (let i = 0; i < 400 && brigade.fire.squad < 9; i++) brigade.tick(0.1);
  });
  await page.mouse.move(...(await to(1.3)), { steps: 4 });
  await run(3);
  const now = await page.evaluate(() => ({ squad: brigade.fire.squad, power: brigade.fire.power }));
  check(now.squad === 2 && now.power === 2, "seven of nine at the handles, and", JSON.stringify(now));
  await look("at the pump");
  await page.mouse.move(...(await to(5)), { steps: 4 });
  await run(200);
  /* until the card is there */
  await page.evaluate(() => {
    for (let i = 0; i < 50; i++) brigade.tick(0.1);
  });
  await page.mouse.up();
  await page.waitForSelector("#ag:visible");
  const says = await page.locator("#card").textContent();
  check(says.includes("The pump came too early: you were nine"), "too early at the pump, and it says", says);
  await look("too early");
};

/** King on the wall: a tap on a signpost turns it, a shot at somebody who walks past it doesn't. */
const signpost = async (page, check, look) => {
  await page.goto(`${origin}${SITE}king-on-the-wall/index.html`);
  await page.waitForFunction(() => window.wall?.levels);
  /* somebody walks in the lane beside the sign, a little above it, and the rest of the game waits */
  const { sign, foe } = await page.evaluate(() => {
    wall.play(wall.levels.findIndex((l) => l.id === "way"));
    const { g, W } = wall,
      s = g.signs[0],
      near = () => g.foes.find((f) => f.lane === s.from && f.y < s.y + 1.2 && f.y > s.y + 0.3);
    while (!near() && g.t < 60) g.step();
    const f = near();
    g.foes = [f];
    f.x = W.signSpot(s)[0] + (f.x < W.signSpot(s)[0] ? -0.75 : 0.75);
    g.step = () => {};
    return { sign: W.screen(...W.signSpot(s), 1.1), foe: W.screen(f.x, f.y, 0.4) };
  });
  const turns = () => page.evaluate(() => wall.g.turns),
    apart = Math.hypot(sign[0] - foe[0], sign[1] - foe[1]);
  check(apart > 17 && Math.abs(sign[0] - foe[0]) < 31 && Math.abs(sign[1] - foe[1]) < 36, "not beside the sign", apart);
  await page.mouse.click(...foe);
  check((await turns()) === 0, "a shot turned the sign");
  await page.mouse.click(sign[0] + 9, sign[1] - 9);
  check((await turns()) === 1, "a tap on the sign turned it", await turns(), "times");
  await look("signpost");
  /* the tip at the start stands beside the signs and the first bubbles, not on them */
  for (const id of ["door", "chain", "reader"]) {
    const under = await page.evaluate(async (id) => {
      wall.play(wall.levels.findIndex((l) => l.id === id));
      /* the tip finds its place when the game draws, and that takes a busy computer as long as it takes */
      for (let i = 0; i < 6; i++) await new Promise((ok) => requestAnimationFrame(ok));
      const box = (e) => e.getBoundingClientRect(),
        t = box(document.getElementById("tip")),
        on = (x, y) => x > t.left - 10 && x < t.right + 10 && y > t.top - 10 && y < t.bottom + 10,
        squares = ["bow", "mend"].map((p) => wall.W.screen(...wall.W.SPOT[p], 0)),
        names = wall.g.signs.map((s) => wall.W.screen(...wall.W.signSpot(s), 1.1));
      const bubbles = [0, 1, 2]
        .map((l) => document.getElementById("w" + l))
        .filter((e) => !e.hidden)
        .map((e) => [box(e).left + box(e).width / 2, box(e).bottom]);
      return !t.width || [...squares, ...names, ...bubbles].some((q) => on(...q));
    }, id);
    check(!under, "the tip covers a sign, a bubble or a square, or isn't there, in", id);
  }
  await look("tip below the wall");
};
/** From nobody to boss: who learns before they work has no shoes for the dance, and the card says so. One step back is free. */
const noShoes = async (page, check, look) => {
  await page.goto(`${origin}${SITE}from-nobody-to-boss/index.html`);
  await page.click("#skip");
  await page.evaluate(() => boss.start("a2"));
  const at = (id) => page.evaluate((id) => boss.day.town.deals.findIndex((d) => d?.id === id), id),
    go = async (id) => {
      const [x, y] = await page.evaluate((i) => boss.middle(i), await at(id));
      await page.mouse.click(x, y);
      check(await page.locator("#do").isEnabled(), "one can't go to", id);
      await page.click("#do");
      await page.evaluate(() => {
        while (boss.busy) boss.tick(0.1);
      });
    };
  await go("crates");
  await look("a place");
  await go("school");
  await go("lady");
  await page.waitForSelector("#bk:visible");
  const says = await page.locator("#card").textContent();
  check(says.includes("For the dance you need shoes"), "no shoes, and it says", says);
  await look("no shoes");
  await page.click("#bk");
  const now = await page.evaluate(() => ({ mode: boss.mode, level: boss.s.level, heart: boss.s.heart }));
  check(now.mode === "play" && now.level === 3 && !now.heart, "one step back is", JSON.stringify(now));
};

/** The little hotel: what was taken by mistake goes back with taps on the same shelf, and the sentence on top knows when both hands are full. */
const handsFreeAgain = async (page, check, look) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("hotel"))
      localStorage.setItem(
        "hotel",
        JSON.stringify({ done: { mon: 1 }, best: {}, builds: [], tries: {}, know: ["desk"], seen: true, long: 0 }),
      );
  });
  await page.goto(`${origin}${SITE}the-little-hotel/index.html`);
  await page.waitForSelector("#go:visible");
  await page.click("#go");
  /* no guest comes meanwhile. And the house takes taps once it is drawn for the first time */
  await page.evaluate(() => {
    for (const q of hotel.state.guests) q.plan = { ...q.plan, at: 999 };
    hotel.tick(0.05);
  });
  const tap = async (id) => {
      const [x, y] = await page.evaluate((id) => hotel.at(id), id);
      await page.mouse.click(x, y);
      return page.evaluate(() => {
        for (let i = 0; i < 400 && (hotel.state.plan.length || hotel.state.porter.busy > 0); i++) hotel.tick(0.05);
        hotel.tick(0.05);
        return hotel.state.porter.hold.join();
      });
    },
    says = () => page.textContent("#say");
  check(
    (await page.evaluate(() => hotel.state.rooms.filter((r) => r.bed === "used").length)) === 2,
    "not two unmade beds",
  );
  const towels = [await tap("towel"), await tap("towel"), await tap("towel")].join(" | ");
  check(towels === "towel |  | towel", "a towel nobody wants, tap by tap:", towels);
  await tap("towel");
  const sheets = [await tap("sheets"), await tap("sheets")].join(" | ");
  check(sheets === "sheets | sheets,sheets", "sheets, tap by tap:", sheets);
  check((await says()).includes("free hand for the old sheets"), "with two clean sheets it says", await says());
  await look("two sheets");
  check((await tap("sheets")) === "sheets", "no sheets go back");
  await tap("room1");
  check((await page.evaluate(() => hotel.state.rooms[1].bed)) === "clean", "the bed isn't made");
  /* somebody has a heavy case, and he has a towel and the mop */
  await tap("dirty");
  await tap("mop");
  await page.evaluate(() => {
    const q = hotel.state.guests[0],
      r = hotel.state.rooms[0];
    Object.assign(q, { is: "in", room: r.n, floor: r.floor, x: r.x });
    r.guest = q.id;
    q.wishes.push({ need: "case", left: 300, all: 300 });
  });
  const both = await tap("towel");
  check(both === "mop,towel", "with the mop and a towel he has", both);
  check((await says()).startsWith("Your hands are full."), "with full hands it says", await says());
  await look("full hands");
  await tap("towel");
  check((await says()).includes("Tap the desk to take it"), "with a free hand it says", await says());
};

/** The little hotel: a long night with a new best, and then each way out. */
const longNight = async (page, check, look) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("hotel"))
      localStorage.setItem(
        "hotel",
        JSON.stringify({ done: { sun: 1 }, best: {}, builds: [], tries: {}, know: [], seen: true, long: 0 }),
      );
  });
  const url = `${origin}${SITE}the-little-hotel/index.html`;
  await page.goto(url);
  const best = () => page.evaluate(() => JSON.parse(localStorage.hotel).long),
    /* n guests who had everything they wanted get up early, one after the other */
    sleep = async (n) => {
      await page.waitForSelector("#long:visible");
      await page.click("#long");
      const got = await page.evaluate((n) => {
        const s = hotel.state,
          r = s.rooms[0];
        for (let i = 0; i < n; i++) {
          const q = s.guests[i];
          Object.assign(q, { is: "in", room: r.n, floor: r.floor, x: r.x, next: q.plan.needs.length, t: 999 });
          q.wishes.length = 0;
          r.guest = q.id;
          hotel.tick(1 / 20);
        }
        return s.served;
      }, n);
      check(got === n, got, "happy guests instead of", n);
    },
    out = {
      "Start over": async () => {
        await page.click("#home");
        await page.click("#ag");
        await page.click("#home");
        await page.click("#lv");
      },
      Nights: async () => {
        await page.click("#home");
        await page.click("#lv");
      },
      "a reload": () => page.reload(),
      "All games": async () => {
        await page.click("#home");
        await page.click("#card [data-all]");
        await page.goto(url);
      },
    };
  let n = 0;
  for (const [way, leave] of Object.entries(out)) {
    await sleep(++n);
    await leave();
    check((await best()) === n, `${way} forgets the best long night`, await best(), "instead of", n);
    await page.waitForSelector("#long:visible");
    const says = await page.locator("#long").textContent();
    check(says.includes(`Best: ${n} happy guests`), `after ${way} the tile says`, says);
  }
  /* to the end: the card still knows the best from before, and a worse night changes nothing */
  for (const [guests, words] of [
    [n + 1, `A new best. Before it was ${n}.`],
    [1, `Your best long night: ${n + 1}.`],
  ]) {
    await sleep(guests);
    await page.evaluate(() => {
      hotel.state.over = "lost";
      for (let i = 0; i < 60; i++) hotel.tick(1 / 20);
    });
    await page.waitForSelector("#card #lv:visible");
    const says = await page.locator("#card").textContent();
    check(says.includes(words), "at the end the card says", says);
    check((await best()) === n + 1, "at the end the best is", await best());
    if (guests > 1) await look("a new best");
    await page.click("#lv");
  }
};

/** The little hotel: who had finished all 18 nights finds more, sends somebody to the inn across the street, and hears it when they send nobody. */
const acrossTheStreet = async (page, check, look) => {
  const old = [
    "mon",
    "tue",
    "wed",
    "thu",
    "fri",
    "sat",
    "sun",
    "book",
    "low",
    "coach",
    "train",
    "paint",
    "tea",
    "band",
  ];
  old.push("three", "frost", "xmas", "eve");
  const done = Object.fromEntries(old.map((id, i) => [id, 1 + (i % 3)]));
  await page.addInitScript((done) => {
    if (!localStorage.getItem("hotel"))
      localStorage.setItem(
        "hotel",
        JSON.stringify({ done, best: { mon: 20 }, builds: ["sofa"], tries: {}, know: ["desk"], seen: true, long: 9 }),
      );
  }, done);
  await page.goto(`${origin}${SITE}the-little-hotel/index.html`);
  await page.waitForSelector("#go:visible");
  check((await page.textContent("#go")) === "Play The Swan", "after 18 nights it says", await page.textContent("#go"));
  check((await page.locator("#inn button:disabled").count()) === 5, "not the first of six is open");
  const tap = async (id) => {
      const [x, y] = await page.evaluate((id) => hotel.at(id), id);
      await page.mouse.click(x, y);
    },
    /* the bell rings, the porter goes to the desk and asks */
    greet = async () => {
      const asks = await page.evaluate(() => {
        for (let i = 0; i < 400 && !hotel.state.guests.some((q) => q.is === "desk"); i++) hotel.tick(0.2);
        /* whoever is next in the queue is asked at once. Then a tap on the desk would mean: not now */
        for (let i = 0; i < 100 && hotel.state.asks < 0 && hotel.state.plan.includes("desk"); i++) hotel.tick(0.2);
        return hotel.state.asks >= 0;
      });
      if (!asks) await tap("desk");
      await page.evaluate(() => {
        for (let i = 0; i < 100 && hotel.state.asks < 0; i++) hotel.tick(0.2);
        /* and reads who it is */
        for (let i = 0; i < 6; i++) hotel.tick(0.2);
      });
      return page.evaluate(() => hotel.state.guests[hotel.state.asks]?.who);
    },
    /* nobody wants anything tonight: this is only about the rooms */
    open = async () => {
      await page.waitForSelector("#on:visible");
      await page.evaluate(() => {
        for (const q of hotel.state.guests) q.plan = { ...q.plan, needs: [] };
      });
      await page.click("#on");
    },
    end = async () => {
      await page.evaluate(() => {
        for (let i = 0; i < 1500 && hotel.mode === "play"; i++) hotel.tick(0.2);
      });
      await page.waitForSelector("#card .st.big:visible");
      return page.locator("#card").textContent();
    };
  await page.click("#go");
  const book = await page.locator("#card .book").textContent();
  check(/film star.*lamp of the Swan goes out.*Granny.*Granny/.test(book), "the book says", book);
  await look("the book with the Swan");
  await open();
  /* two quick taps on the hall, where the sign will be: the first one asks, and the second one must not send anybody away */
  const sign = await page.evaluate(() => hotel.at("swan"));
  await greet();
  await page.keyboard.press("Escape");
  await page.mouse.click(...sign);
  await page.evaluate(() => {
    for (let i = 0; i < 20 && hotel.state.asks < 0; i++) hotel.tick(0.05);
  });
  await page.mouse.click(...sign);
  check(
    await page.evaluate(() => hotel.state.asks >= 0 && !hotel.state.sent.length),
    "a double tap on the hall sends the guest to the Swan",
  );
  await look("the sign of the Swan, just coming");
  await page.keyboard.press("Escape");
  for (const [who, to] of [
    ["tourist", "room2"],
    ["granny", "swan"],
    ["star", "room3"],
    ["granny", "room0"],
    ["granny", "room1"],
  ]) {
    const is = await greet();
    check(is === who, is, "stands at the desk instead of", who);
    if (to === "swan") await look("which room, or the Swan");
    await tap(to);
    check((await page.evaluate(() => hotel.state.asks)) < 0, "a tap on", to, "does nothing");
  }
  const well = await end();
  check(well.includes("Everybody in the right room"), "one at the Swan, and the card says", well);
  const now = await page.evaluate(() => JSON.parse(localStorage.hotel));
  check(now.done.swan === 3, "stars for the Swan:", now.done.swan);
  check(
    old.every((id) => now.done[id] === done[id]) && now.best.mon === 20 && now.long === 9,
    "an old night has changed",
    JSON.stringify(now.done),
  );
  /* nobody to the Swan: the last one has no bed, and the card says why */
  await page.click("#ag");
  await open();
  for (const to of ["room2", "room0", "room3", "room1"]) {
    await greet();
    await tap(to);
  }
  const badly = await end();
  check(badly.includes("nobody slept at the Swan"), "nobody at the Swan, and the card says", badly);
  await look("nobody at the Swan");
  /* the right one is at the Swan and a right room is free, but the porter lets the film star stand there: that isn't the Swan's fault */
  await page.click("#ag");
  await open();
  for (const to of ["room2", "swan"]) {
    await greet();
    await tap(to);
  }
  await page.evaluate(() => {
    for (let i = 0; i < 900 && !hotel.state.forgot; i++) hotel.tick(0.2);
  });
  for (const to of ["room3", "room0", "room1"]) {
    await greet();
    await tap(to);
  }
  const slow = await end();
  check(!/right room|Swan\b(?! has softer)/.test(slow), "too slow at the desk, and the card says", slow);
};

/** Back, the pause button and Escape in the middle of a walk or a test: everything stands still, nothing is lost, and then it ends as it would have. */
const backInTheMiddle = async (page, check, look) => {
  const middle = async (name, begin, state) => {
    const it = (f) => page.evaluate(`(() => { const it = window.${name}; ${f} })()`),
      now = () => it(`return JSON.stringify(${state})`),
      end = () => it("for (let i = 0; i < 400 && it.busy; i++) it.tick(0.05); return it.busy");
    /* how it ends when nobody presses anything */
    await begin();
    await end();
    const whole = await now();
    for (const [how, press] of [
      ["back", () => page.evaluate(() => window.goBack())],
      ["the pause button", () => page.click("#home")],
      ["Escape", () => page.keyboard.press("Escape")],
    ]) {
      await begin();
      await it("it.tick(0.2)");
      check(await it("return it.busy"), name, "nothing moves before", how);
      const before = await now();
      await press();
      check((await it("return it.mode")) === "pause", name, how, "in the middle leads to", await it("return it.mode"));
      if ((await it("return it.mode")) !== "pause") continue;
      check(await page.locator("#card #on").isVisible(), name, how, "shows no card");
      if (how === "back") await look(`${name} back in the middle`);
      await it("for (let i = 0; i < 200; i++) it.tick(0.05)");
      check((await it("return it.busy")) && (await now()) === before, name, how, "does not stand still");
      await page.click("#on");
      check((await it("return it.mode")) === "play", name, "does not go on after", how);
      check(!(await end()), name, "never ends after", how);
      check((await now()) === whole, name, "after", how, "it ends with", await now(), "instead of", whole);
      /* and a new start from the card leaves nothing behind */
      await begin();
      await it("it.tick(0.2)");
      await press();
      await page.click("#ag");
      check(!(await it("return it.busy")) && (await it("return it.mode")) === "play", name, "a new start is not clean");
    }
  };
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    Math.random = () => 0.4;
  });
  if (games.includes("from-nobody-to-boss")) {
    await page.goto(`${origin}${SITE}from-nobody-to-boss/index.html`);
    await page.click("#skip");
    const walk = async (id) => {
      const [x, y] = await page.evaluate((id) => boss.middle(boss.day.town.deals.findIndex((d) => d?.id === id)), id);
      await page.mouse.click(x, y);
      await page.click("#do");
    };
    await middle("boss", async () => (await page.evaluate(() => boss.start("a2")), await walk("crates")), "it.s");
    /* and at night */
    await middle(
      "boss",
      async () => {
        await page.evaluate(() => boss.start("f1"));
        await walk("lady");
        await page.evaluate(() => {
          for (let i = 0; i < 400 && boss.busy; i++) boss.tick(0.05);
        });
        await page.click("#do");
        /* a second tap at once is not a yes */
        await page.waitForTimeout(550);
        await page.click("#do");
      },
      "it.s",
    );
  }
  if (games.includes("judge-under-the-tree")) {
    await page.goto(`${origin}${SITE}judge-under-the-tree/index.html`);
    await page.click("#skip");
    await middle(
      "judge",
      async () => {
        await page.evaluate(() => judge.start("goose"));
        await page.click('#tests [data-t="1"]');
        await page.click("#do");
      },
      "[it.s, it.said]",
    );
  }
};
/** The judge under the old tree: a guess is wrong, whoever one takes, and the right test proves it. */
const noGuess = async (page, check, look) => {
  await page.goto(`${origin}${SITE}judge-under-the-tree/index.html`);
  await page.click("#skip");
  await page.click("#st");
  const tap = async (i) => page.mouse.click(...(await page.evaluate((i) => judge.spot(i), i))),
    done = () =>
      page.evaluate(() => {
        while (judge.busy) judge.tick(0.1);
      });
  for (const i of [0, 1]) {
    await tap(i);
    await page.click("#do");
    await done();
    const says = await page.locator("#card").textContent();
    check(says.includes("A guess is always wrong"), "a guess, and it says", says);
    if (!i) await look("a guess");
    await page.click("#ag");
  }
  await page.click('#tests [data-t="1"]');
  await look("a test");
  await page.click("#do");
  await done();
  const [did] = await page.evaluate(() => judge.open());
  await tap(did - 1);
  await page.click("#do");
  await done();
  await page.waitForSelector("#nx:visible");
  const now = await page.evaluate(() => judge.save.done.goose);
  check(now === 1, "proved after two guesses, stars", now);
  await look("proved");
};

/** The judge under the old tree: no bubble lies on a name, in any case, whatever one taps. Watches what the game draws. */
const namesToRead = async (page, check, look) => {
  const wide = page.viewportSize().width > 400,
    sizes = wide
      ? [
          [412, 915],
          [390, 844],
          [430, 932],
          [412, 785],
          [600, 800],
        ]
      : [
          [360, 640],
          [360, 780],
          [390, 664],
          [320, 568],
          [640, 360],
        ];
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype,
      { fillText, roundRect } = proto,
      on = (g, x, y, w, h) => {
        const m = g.getTransform();
        return [m.a * x + m.e, m.d * y + m.f, m.a * (x + w) + m.e, m.d * (y + h) + m.f].map(
          (z) => (z * innerWidth) / g.canvas.width,
        );
      };
    window.seen = { names: [], over: 0, hit: [] };
    /* a name is what is written in the size of a name, a bubble the box in the size of a bubble */
    proto.fillText = function (t, x, y) {
      if (this.canvas.id === "cv" && this.font.includes("14.5px")) {
        const m = this.measureText(t),
          up = m.actualBoundingBoxAscent;
        seen.names.push([t, ...on(this, x - m.width / 2, y - up, m.width, up + m.actualBoundingBoxDescent)]);
      }
      return fillText.call(this, t, x, y);
    };
    proto.roundRect = function (x, y, w, h, r) {
      if (this.canvas.id === "cv" && w === 34 && h === 32) {
        const b = on(this, x - 1, y - 1, w + 2, h + 2);
        seen.over++;
        for (const [name, l, t, r, u] of seen.names)
          if (l < b[2] && r > b[0] && t < b[3] && u > b[1]) seen.hit.push(name);
      }
      return roundRect.call(this, x, y, w, h, r);
    };
  });
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    /* from the beginning, or this browser keeps the zoom of the size before */
    await page.goto(`${origin}${SITE}judge-under-the-tree/index.html`);
    await page.waitForFunction(() => window.judge?.mode);
    check((await page.evaluate(() => innerWidth)) === width, "the page is not as wide as the screen", width);
    const { hit, over, short } = await page.evaluate(() => {
      const cv = document.getElementById("cv"),
        hit = new Set(),
        short = [];
      let over = 0;
      for (const c of judge.cases) {
        judge.start(c.id);
        document.getElementById("on")?.click();
        const see = (when) => {
            /* until everybody stands still */
            for (let i = 0; i < 3; i++) judge.tick(1);
            Object.assign(seen, { names: [], over: 0, hit: [] });
            judge.tick(0);
            over += seen.over;
            if (seen.names.length !== c.who.length) short.push(c.id);
            for (const name of seen.hit) hit.add(`${c.id}, ${name}, ${when}`);
          },
          tap = (i) => {
            const [clientX, clientY] = judge.spot(i);
            cv.dispatchEvent(new MouseEvent("click", { clientX, clientY, bubbles: true }));
          },
          everybody = (when) =>
            c.who.forEach((_, i) => {
              tap(i);
              see(when);
            });
        see("at the start");
        everybody("people");
        for (const t of [...document.querySelectorAll("#tests [data-t]")].map((e) => e.dataset.t)) {
          document.querySelector(`#tests [data-t="${t}"]`).click();
          see(`test ${t}`);
          if (["walk", "saw"].includes(c.tests[t]?.k)) everybody(`test ${t}`);
        }
      }
      return { hit: [...hit], over, short };
    });
    const at = `at ${width}x${height}`;
    check(!hit.length, hit.length, "times a bubble lies on a name", at, hit.slice(0, 4).join(" | "));
    check(!short.length, "not everybody has a name", at, short.slice(0, 4).join(" "));
    check(over > 1400, "too few bubbles to say anything", at, over);
    /* a guess, and over the heads stands who it was. The card takes no tap at first */
    for (const id of ["alike", "pillow"]) {
      const now = await page.evaluate((id) => {
        judge.start(id);
        document.getElementById("on")?.click();
        for (const i of [0, 1]) {
          const [clientX, clientY] = judge.spot(i);
          document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY, bubbles: true }));
        }
        document.getElementById("do").click();
        while (judge.busy) judge.tick(0.1);
        for (let i = 0; i < 3; i++) judge.tick(1);
        Object.assign(seen, { names: [], over: 0, hit: [] });
        judge.tick(0);
        return [judge.mode, seen.over, ...seen.hit];
      }, id);
      check(now.join() === "over,2", id, "at the end", at, now.join());
      await page.waitForFunction(() => !document.getElementById("card").style.pointerEvents);
    }
  }
  await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
  await page.reload();
  await page.waitForFunction(() => window.judge?.mode);
  for (const id of ["feast", "door"]) {
    await page.evaluate((id) => {
      judge.start(id);
      document.getElementById("on")?.click();
      judge.tick(1);
    }, id);
    await look(id);
  }
};

/** The judge under the old tree: more cases after the old ones, two people in the right order, and people who stay in their row. */
const handToHand = async (page, check, look) => {
  await page.goto(`${origin}${SITE}judge-under-the-tree/index.html`);
  await page.waitForFunction(() => window.judge?.mode);
  await page.evaluate(() => {
    const done = Object.fromEntries(judge.cases.slice(0, 21).map((c) => [c.id, 2]));
    localStorage.setItem("judge", JSON.stringify({ done, seen: true }));
  });
  await page.reload();
  await page.waitForFunction(() => window.judge?.mode === "menu");
  const text = (id) => page.textContent(`#${id}`),
    tap = async (name) => page.mouse.click(...(await page.evaluate((n) => judge.spot(judge.c.who.indexOf(n)), name))),
    done = () =>
      page.evaluate(() => {
        while (judge.busy) judge.tick(0.1);
      });
  check((await text("total")) === "15 new cases are waiting!42 of 108 stars", "the menu says", await text("total"));
  await look("new cases");
  await page.click("#go");
  check((await text("card")).includes("First tap who took it"), "nobody says how two are named");
  await look("two of them");
  await page.click("#on");
  /* what the two have in common costs nothing */
  await page.click("#tests .link");
  check((await text("say")).includes("The two live in the same place."), "the blue card says", await text("say"));
  check(await page.isDisabled("#do"), "the blue card can be tried");
  await page.click('#tests [data-t="1"]');
  await page.click("#do");
  await done();
  /* two who can't have been it, and why */
  await tap("greta");
  await tap("mira");
  check((await text("do")) === "Greta, then Mira!", "the button says", await text("do"));
  await page.click("#do");
  await done();
  check((await text("card")).includes("That doesn't fit Greta and Mira."), "the card says", await text("card"));
  await look("not these two");
  await page.click("#ag");
  /* the right way, with what the page itself knows, first the wrong way round */
  for (const swap of [true, false]) {
    await page.click('#tests [data-t="1"]');
    await page.click("#do");
    await done();
    const deep = await page.evaluate(() => judge.s.log[0].out === "deep");
    await page.click(`#tests [data-t="${deep ? 2 : 0}"]`);
    await page.click("#do");
    await done();
    const two = await page.evaluate(() => {
      const [did] = judge.open();
      return [1, 2].map((on) => judge.c.who[judge.R.bits(judge.R.part(did, on))[0]]);
    });
    for (const n of swap ? [two[1], two[0]] : two) await tap(n);
    await page.click("#do");
    await done();
    if (swap) {
      check(
        (await text("card")).includes("it would have been"),
        "the wrong way round, and it says",
        await text("card"),
      );
      await page.click("#ag");
    }
  }
  await page.waitForSelector("#nx:visible");
  check((await page.evaluate(() => judge.save.done.hand)) === 1, "two wrong verdicts, stars");
  await look("both found");
  /* eight people at a feast: no test moves anybody to the other row */
  await page.evaluate(() => judge.start("feast"));
  const spots = () => page.evaluate(() => judge.c.who.map((_, i) => judge.spot(i))),
    before = await spots();
  for (let t = 0; t < 5; t++) {
    await page.click(`#tests [data-t="${t}"]`);
    await page.evaluate(() => {
      for (let i = 0; i < 30; i++) judge.tick(0.1);
    });
    const far = Math.max(...(await spots()).map(([x, y], i) => Math.hypot(x - before[i][0], y - before[i][1])));
    check(far < 40, "at the feast somebody walks", Math.round(far), "for test", t);
  }
};

/** After the rain: two parcels change places, and the postman hears whose door it is. The sentence that did not fit is marked, and the next round
 * is right. Then the light bulb, two wrong doors, and the street of the day. */
/** After the rain, the newest streets: a washed-off name is a blot that can be read aloud, and on a joking day a wrong door says so. */
const washedOff = async (page, check, look) => {
  await page.goto(`${origin}${SITE}after-the-rain/index.html`);
  await page.waitForFunction(() => window.rain);
  await page.evaluate(() => (rain.clock.own = true));
  const open = (id) =>
    page.evaluate((id) => {
      rain.start(id);
      for (let i = 0; i < 60; i++) rain.tick(0.05);
      rain.draw(0.016);
      return {
        rule: document.getElementById("rule").textContent,
        blots: [...document.querySelectorAll("#list b.wash")].map((b) => `${b.ariaLabel} ${b.offsetWidth > 30}`),
        faces: document.querySelectorAll("#list .gone").length,
        over: document.querySelector("#list").getBoundingClientRect().bottom - innerHeight,
      };
    }, id);
  let s = await open("half");
  check(s.blots.join() === "Somebody true" && !s.faces && !s.rule, "a washed-off name", JSON.stringify(s));
  await look("half a line");
  s = await open("unsigned");
  check(s.faces === 2 && !s.blots.length, "two sentences nobody signed", JSON.stringify(s));
  for (const id of ["reddoor", "cats", "lamps", "flowers", "letter"]) {
    s = await open(id);
    check(/^Today everybody .* opposite of the truth\.$/.test(s.rule), `${id}: who jokes today`, s.rule);
    check(s.over <= 1, `${id}: the last sentence is below the screen`, s.over);
  }
  await look("the longest street");
  /* wrong on purpose until somebody behind a red door is quoted: then the page says that they joke */
  const said = await page.evaluate(() => {
    const seen = new Set();
    for (const plan of rain.R.plans(4, 4)) {
      rain.start("reddoor");
      const { R, r, level } = rain,
        lives = (w) => level.homes[plan[level.who.indexOf(w)]].door;
      if (plan.join() === R.truth(level).join()) continue;
      plan.forEach((d, i) => R.put(r, i, d));
      document.getElementById("ring").hidden = false;
      document.getElementById("ring").click();
      for (let i = 0; i < 4000 && rain.mode !== "play"; i++) rain.tick(0.05);
      const k = [...document.querySelectorAll("#list button")].findIndex((b) => b.classList.contains("against"));
      seen.add(`${lives(level.clues[k].by) === "red"} ${/jokes/.test(document.getElementById("note").textContent)}`);
    }
    return [...seen].sort().join(", ");
  });
  check(said === "false false, true true", "a red door and the word about jokes don't go together:", said);
};
const wrongDoor = async (page, check, look) => {
  const size = page.viewportSize();
  await page.goto(`${origin}${SITE}after-the-rain/index.html`);
  await page.click("#skip");
  await page.click(".go:visible");
  check((await page.textContent("#note")).startsWith("Put a parcel"), "the first street doesn't say what to do");
  await page.evaluate(() => (rain.clock.own = true));
  const on = (ok) =>
      page.evaluate((ok) => {
        for (let i = 0; i < 4000 && !new Function(`return ${ok}`)(); i++) rain.tick(0.05);
        rain.draw(0.016);
        return !!new Function(`return ${ok}`)();
      }, ok),
    now = () =>
      page.evaluate(() => ({ at: [...rain.r.at], wrong: rain.r.wrong, over: rain.r.over, open: [...rain.r.open] })),
    truth = () => page.evaluate(() => rain.R.truth(rain.level)),
    /* one by a drag, the next by two taps */
    put = async (i, d) => {
      const [a, b] = await page.evaluate(([i, d]) => [rain.parcel(i), rain.door(d)], [i, d]);
      if (i % 2) {
        await page.mouse.click(...a);
        await page.mouse.click(...b);
        return;
      }
      await page.mouse.move(...a);
      await page.mouse.down();
      await page.mouse.move(...b, { steps: 4 });
      await page.mouse.up();
    },
    card = 'rain.mode === "over" && !document.getElementById("card").hidden';
  await page.evaluate(() => rain.start("middle"));
  const t = await truth();
  check(!(await page.isVisible("#ring")), "the bells can be rung with parcels in the bag");
  const left = t.indexOf(1),
    right = t.indexOf(3),
    wrong = t.map((d, i) => (i === left ? 3 : i === right ? 1 : d));
  for (const [i, d] of wrong.entries()) await put(i, d);
  check(
    (await now()).at.every((w, d) => wrong[w] === d),
    "parcels put at",
    (await now()).at,
    "and not",
    wrong,
  );
  await page.click("#ring");
  check(await on('!document.getElementById("bubble").hidden && rain.r.wrong'), "nobody says that it is wrong");
  await look("a wrong door");
  await on('rain.mode === "play"');
  let s = await now();
  check(s.wrong === 1 && s.open[1] && s.at[1] === left, "after a wrong door", JSON.stringify(s));
  check((await page.locator("#list .against").count()) === 1, "no sentence is marked");
  await look("did not fit");
  await put(right, 3);
  await page.click("#ring");
  check(await on(card), "no card at the end");
  check((await page.evaluate(() => rain.save.done.middle)) === 2, "a wrong door costs no star");
  await look("delivered");
  /* the light bulb: says what it costs, shows the sentences, puts the parcel there */
  await page.click("#nx");
  const id = await page.evaluate(() => rain.level.id);
  check(id === "apart", "the next street is", id);
  await page.click("#hint");
  check(!(await page.locator("#list .tip").count()), "a hint before one knows the price");
  await page.click("#hint");
  check((await page.locator("#list .tip").count()) > 0, "no sentence in the hint");
  await look("a hint");
  await page.click("#hint");
  s = await now();
  const good = await truth();
  check(s.at.filter((w) => w >= 0).length === 1 && s.at.every((w, d) => w < 0 || good[w] === d), "the hint puts", s.at);
  /* everybody one door on, twice: it rains again, and the card says what did not fit */
  for (const n of [1, 2]) {
    await page.evaluate(() => {
      const { R, r, level } = rain,
        to = R.truth(level),
        rest = level.who.map((_, i) => i).filter((i) => !r.open[R.doorOf(r, i)]);
      rest.forEach((i, k) => R.put(r, i, to[rest[(k + 1) % rest.length]]));
      document.getElementById("ring").click();
    });
    await on(n === 1 ? 'rain.mode === "play"' : card);
  }
  check((await now()).over === "lost", "two wrong doors, and it is", (await now()).over);
  check(await page.isVisible("#card .quote"), "the card doesn't say what did not fit");
  await look("lost");
  await page.click("#card .go");
  s = await now();
  check(s.at.every((w) => w < 0) && !s.wrong, "again, with", JSON.stringify(s));
  /* on the longest street the yellow rule can be read all the time, also after a wrong door and with the light bulb */
  const ruled = async (when) => {
    const [text, there, hidden] = await page.evaluate(() => {
      const rule = document.getElementById("rule"),
        box = rule.getBoundingClientRect(),
        says = document.getElementById("says");
      return [
        rule.textContent,
        !rule.hidden && box.top >= says.getBoundingClientRect().top && box.bottom <= innerHeight,
        says.scrollHeight - says.clientHeight,
      ];
    });
    check(text.length > 20 && there, "the rule of the street can't be read", when, text);
    check(hidden <= 0 || size.width > size.height, when, hidden, "px of the sentences are below the edge");
  };
  await page.evaluate(() => rain.start("last"));
  await ruled("at the start");
  const off = await page.evaluate(() => {
    /* held sideways it is narrower than the page */
    const cv = document.getElementById("cv"),
      was = cv.style.width;
    cv.style.width = "100px";
    document.documentElement.dir = "rtl";
    const { left } = cv.getBoundingClientRect();
    document.documentElement.dir = "ltr";
    cv.style.width = was;
    return left;
  });
  check(off === 0, "from right to left the street is", off, "px away from the finger");
  await page.click("#hint");
  await ruled("with the price of a hint");
  await page.click("#hint");
  check((await page.locator("#list .tip").count()) > 0, "no sentence in the hint on the longest street");
  check(
    await page.evaluate(() => {
      const b = document.querySelector("#note b");
      return !/\d/.test(b.outerHTML) && getComputedStyle(b).backgroundColor !== "rgba(0, 0, 0, 0)";
    }),
    "a name in the hint has no colour, or a figure in its style, which other languages write differently",
  );
  await ruled("with a hint");
  await page.evaluate(() => {
    const { R, r, level } = rain,
      to = R.truth(level);
    to.forEach((_, i) => R.put(r, i, to[(i + 1) % to.length]));
    document.getElementById("ring").click();
  });
  await on('rain.mode === "play"');
  check((await page.locator("#list .against").count()) === 1, "no sentence is marked on the longest street");
  await ruled("after a wrong door");
  await look("the rule stays");
  await page.evaluate(() => rain.menu());
  await page.click("#today");
  await page.evaluate(() => {
    rain.R.truth(rain.level).forEach((d, i) => rain.R.put(rain.r, i, d));
    document.getElementById("ring").click();
  });
  await on(card);
  const today = await page.evaluate(() => rain.save.today);
  check(today.row === 1 && today.day > 20000, "the street of the day counts", JSON.stringify(today));
};

/** The magician's rings: with a finger along the ring, from a notch where no other ring is near. */
const turnRing = async (page, ring, by) => {
  const way = await page.evaluate(
    ([ring, by]) => {
      const at = rings.show.t.cross.flatMap((c) => (c.i === ring ? [c.pi] : c.j === ring ? [c.pj] : [])),
        far = (m) => Math.min(...at.map((q) => Math.min((m - q + 24) % 24, (q - m + 24) % 24))),
        from = [...Array(24).keys()].sort((a, b) => far(b) - far(a))[0],
        n = Math.max(6, Math.abs(by) * 3);
      return Array.from({ length: n + 1 }, (_, k) => rings.on(ring, from + (by * k) / n));
    },
    [ring, by],
  );
  await page.mouse.move(...way[0]);
  await page.mouse.down();
  for (const p of way.slice(1)) await page.mouse.move(...p);
  await page.mouse.up();
};
/** The magician's rings: a bead knocks and it says why, a turn is taken back, and with the rabbit's way everything comes off. */
const ringsApart = async (page, check, look) => {
  await page.goto(`${origin}${SITE}magicians-rings/index.html`);
  await page.click("#skip");
  await page.click("#lv");
  const drag = (ring, by) => turnRing(page, ring, by);
  await page.evaluate(() => rings.start("parcel"));
  await page.waitForSelector("#cv:visible");
  await drag(0, 3);
  let now = await page.evaluate(() => [rings.turns, rings.said]);
  check(now[0] === 0 && now[1].startsWith("Knock!"), "a bead in the way, and it says", ...now);
  await look("a knock");
  await drag(0, -2);
  now = await page.evaluate(() => [rings.turns, `${rings.s}`]);
  check(now[0] === 1, "one ring turned, turns", ...now);
  await page.click("#back");
  now = await page.evaluate(() => [rings.turns, `${rings.s}` === `${rings.show.t.start}`]);
  check(now[0] === 0 && now[1], "a turn back", ...now);
  for (let k = 0; k < 30; k++) {
    const to = await page.evaluate(() => {
      const w = rings.mode === "play" && rings.way()?.turns[0];
      return w ? [w.ring, rings.leg(w.ring, w.to)] : null;
    });
    if (!to) break;
    await drag(...to);
  }
  await page.waitForSelector("#nx:visible");
  now = await page.evaluate(() => rings.save.done.parcel);
  check(now === 3, "apart in the fewest turns, stars", now);
  await look("apart");
  /* a ribbon: both turn, a ring tied to iron doesn't, and when one of two is off the other one goes on alone */
  const solve = async () => {
    for (let k = 0; k < 40; k++) {
      const to = await page.evaluate(() => {
        const w = rings.mode === "play" && rings.way()?.turns[0];
        return w ? [w.ring, rings.leg(w.ring, w.to)] : null;
      });
      if (!to) break;
      await drag(...to);
    }
    await page.waitForSelector("#nx:visible");
  };
  await page.evaluate(() => rings.start("mirror"));
  await drag(0, -2);
  now = await page.evaluate(() => [rings.turns, ...rings.s.map((a, i) => (a - rings.show.t.start[i] + 24) % 24)]);
  check(`${now}` === "1,22,2,0", "a crossed ribbon turns the other ring the other way", ...now);
  await drag(1, -2);
  now = await page.evaluate(() => [rings.turns, `${rings.s}` === `${rings.show.t.start}`]);
  check(now[0] === 0 && now[1], "back again with the other ring of the two", ...now);
  await page.evaluate(() => rings.start("anchor"));
  await drag(0, 3);
  now = await page.evaluate(() => [rings.turns, rings.said]);
  check(now[0] === 0 && now[1].includes("tied to the iron ring"), "tied to iron, and it says", ...now);
  await look("tied to iron");
  await solve();
  now = await page.evaluate(() => rings.save.done.anchor);
  check(now === 3, "the anchor in the fewest turns, stars", now);
  /* the tangle of the day belongs to the day on which it was begun */
  await page.evaluate(() => {
    rings.start("today");
    const Day = Date;
    window.day = Math.floor(Date.UTC(new Day().getFullYear(), new Day().getMonth(), new Day().getDate()) / 864e5);
    window.Date = class extends Day {
      constructor(...a) {
        if (a.length) super(...a);
        else super(Day.now() + 864e5);
      }
    };
  });
  await solve();
  now = await page.evaluate(() => [rings.save.today.day - window.day, rings.save.today.row]);
  check(now[0] === 0, "won after midnight, it counts for the day before", ...now);
};

/** One week at the court: whoever taps through the talk goes on tapping when the end comes. It stays, and so does the way back. */
const tappedThrough = async (page, check, look) => {
  /* the time belongs to the visit: on a busy computer more than 0.8 s can lie between two taps, and then the card may take one */
  await page.clock.install();
  await page.goto(`${origin}${SITE}one-week-at-the-court/index.html`);
  await page.waitForFunction(() => window.court?.mode);
  await stopTime(page);
  /* the worst answers, for both weeks */
  for (const far of [false, true]) {
    await page.evaluate((far) => {
      far ? court.river(3) : court.fresh(undefined, 3);
      for (let n = 0; n < 600 && court.mode !== "end"; n++) {
        court.tick(0.5);
        const b = court.beat,
          tap = (s) => document.querySelector(s).click();
        if (court.mode === "talk") tap("#on");
        else if (court.mode === "rooms") tap("[data-room]:not(:disabled)");
        else if (court.mode === "choice")
          tap(
            `[data-pick="${b.options(court.state).reduce((x, y) => (court.week.worth(y) < court.week.worth(x) ? y : x)).id}"]`,
          );
      }
    }, far);
    const now = () => page.evaluate(() => [court.mode, document.querySelector("#panel h2")?.textContent]),
      end = await now(),
      box = await page.locator("#new").boundingBox();
    check(end[0] === "end", "the week doesn't end but is", ...end);
    for (let n = 0; n < 5; n++) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.clock.runFor(150);
    }
    const then = await now();
    check(`${then}` === `${end}`, `five more taps on "${end[1]}" lead to`, ...then);
    if (`${then}` !== `${end}`) continue;
    check(await page.isVisible("#re"), "there is no way back on the card");
    /* after the first week one reads that there is a second one, and no longer when one has been there */
    check((await page.locator("#cross").count()) === (far ? 0 : 1), "the river is called new", far);
    await look(`end ${far ? "across the river" : "at the court"}`);
    /* and a moment later it takes a tap */
    await page.clock.runFor(900);
    await page.click(far ? "#new" : "#cross");
    check((await now())[0] !== "end", "the card never takes a tap");
    check(!!(await page.evaluate(() => court.save.week.far)), "the button leads to the other week");
  }
};
/** One week at the court, across the river: the card at the end quotes a clue one walked past. If it was a lie, it says so. */
const quotesALie = async (page, check, look) => {
  await page.goto(`${origin}${SITE}one-week-at-the-court/index.html`);
  await page.waitForFunction(() => window.court?.mode);
  const moves =
    "+ nursery coach boy frog + coach nursery hard pirates + coach lamps mid mid + study bakery left chapel + study coach tree crown slip bakery nursery silas + nursery boy ink +";
  await page.evaluate((m) => court.river(20209289, m.split(" ")), moves);
  for (let n = 0; n < 40 && !(await page.isVisible("#panel .why")); n++) {
    await page.evaluate(() => court.tick(0.5));
    if (await page.isVisible("#on")) await page.click("#on");
  }
  const why = await page.textContent("#panel .why");
  check(why.includes("The clue you walked past"), "the card says", why);
  check(
    why.includes(
      "That's what Silas says, and it's a lie. Beside your other notes you would have caught it, and known whom to believe.",
    ),
    "a lie is quoted as if it were true:",
    why,
  );
  await look("a lie");
};
/** One week at the court: the week across the river, from an old save to the bridge, and a way back after a lost one. */
const acrossTheRiver = async (page, check, look) => {
  await page.goto(`${origin}${SITE}one-week-at-the-court/index.html`);
  await page.waitForFunction(() => window.court?.mode);
  await page.evaluate(() => {
    const old = { done: { spoons: 2 }, seen: true, look: { skin: 1, hair: 1, cut: 2 }, week: null };
    localStorage.setItem("court", JSON.stringify(old));
  });
  await page.reload();
  await page.waitForFunction(() => window.court?.mode === "menu");
  const text = (id) => page.textContent(`#${id}`),
    /* taps on until a choice (or the end) comes, and always takes the best answer. `other`: another answer for one of them */
    on = async (until, other = {}) => {
      for (let n = 0; n < 220; n++) {
        const to = await page.evaluate((other) => {
          court.tick(0.5);
          const b = court.beat;
          if (court.mode === "talk") return ["#on"];
          if (court.mode === "rooms")
            return [`[data-room="${b.rooms.findLast((r) => !court.state.seen.includes(`${b.day}.${r}`))}"]`, b.id];
          if (court.mode !== "choice") return null;
          const o = b.options(court.state),
            best = o.reduce((x, y) => (court.week.worth(y) > court.week.worth(x) ? y : x)).id;
          return [`[data-pick="${other[b.id] ?? best}"]`, b.id];
        }, other);
        if (!to || to[1] === until) return;
        await page.click(to[0]);
      }
    };
  check((await text("total")) === "1 of 18 ends", "the menu says", await text("total"));
  check((await text("go")).startsWith("New: "), "whoever has played before doesn't see that there is more");
  await look("a new week");
  await page.click("#go");
  await on("who");
  await look("which of the four");
  await on("thu");
  await page.click("#book");
  const ticks = await page.evaluate(() => {
    const a = court.state.a,
      no = [...document.querySelectorAll("#card .no")].length,
      heard = court.state.seen.filter((k) => court.says[k][0]),
      lies = heard.filter((k) => court.says[k][0] === a.liar).length;
    return [no === lies, document.querySelectorAll("#card .yes").length + no === heard.length];
  });
  check(ticks[0] && ticks[1], "the notebook ticks off the wrong things", ...ticks);
  await look("notebook");
  /* closed in the middle of it: it goes on there, and across the river */
  const before = await page.evaluate(() => JSON.stringify(court.state));
  await page.reload();
  await page.waitForFunction(() => window.court?.mode === "menu");
  check((await text("go")) === "Go on, Thursday", "after a reload the button says", await text("go"));
  await page.click("#go");
  check((await page.evaluate(() => JSON.stringify(court.state))) === before, "the week goes on differently");
  await on("");
  let now = await page.evaluate(() => court.save.done);
  check(now.bridge === 3 && now.spoons === 2, "with the best answers it ends with", JSON.stringify(now));
  await look("the bridge");
  /* lost by a wrong name: the card says who it was, and the way back is also there after a look at the ends */
  await page.click("#new");
  const liar = await page.evaluate(() => court.state.a.next);
  await on("", { tell: "mid" });
  now = await text("panel");
  check(/Saturday, you chose:/.test(now), "the card says", now);
  check(now.toLowerCase().includes(`it was ${liar}`), "the card doesn't say who it was:", now);
  await look("lost");
  await page.click("#lv");
  check((await text("re2")) === "Back to Saturday", "no way back in the menu:", await text("re2"));
  await page.click("#re2");
  now = await page.evaluate(() => [court.beat.day, !!court.state.a, court.mode]);
  check(now[0] === 5 && now[1], "back on Saturday is", ...now);
  /* the old week is still the old one */
  await page.evaluate(() => {
    const week = { seed: 7, did: ["+", "gallery", "kitchen"] };
    localStorage.setItem("court", JSON.stringify({ ...court.save, week }));
  });
  await page.reload();
  await page.waitForFunction(() => window.court?.mode === "menu");
  await page.click("#go");
  now = await page.evaluate(() => [court.beat.id, !!court.state.a]);
  check(now[0] === "coat" && !now[1], "a week from before goes on at", ...now);
};

/** The plague doctor: the big button after a lost town goes back to a morning from which it can still be saved, the small one a day earlier. */
const townStillToSave = async (page, check, look) => {
  const { goOn, careful } = await import("../games/the-plague-doctor/src/players.ts"),
    { TOWNS } = await import("../games/the-plague-doctor/src/towns.ts");
  await page.goto(`${origin}${SITE}the-plague-doctor/index.html`);
  await page.waitForFunction(() => window.doctor?.mode);
  let far = 0;
  for (const t of TOWNS.filter((_, i) => i % 4 === 2)) {
    /* gives nobody a cup and never goes out */
    const ends = await page.evaluate((id) => {
      doctor.start(id, true);
      const give = document.getElementById("give");
      for (let n = 0; n < 6000 && doctor.mode !== "end"; n++) {
        if (doctor.mode === "night") (give.dataset.end ? give : document.getElementById("moon")).click();
        else if (doctor.mode === "dawn") document.getElementById("mp").click();
        else if (doctor.mode === "day") document.getElementById("evening").click();
        doctor.tick(0.1);
      }
      return [doctor.mode, doctor.state.won, doctor.state.night];
    }, t.id);
    check(ends[0] === "end" && !ends[1], t.id, "is not lost", ...ends);
    await page.waitForFunction(() => !document.getElementById("card").style.pointerEvents);
    const days = await page.$$eval("#card [data-back]", (l) =>
      l.map((b) => [+b.textContent.match(/\d+/)[0], b.classList.contains("go")]),
    );
    check(
      days[0][1] && days.slice(1).every(([d, big]) => !big && d === days[0][0] - 1),
      t.id,
      "offers",
      days.join(" "),
    );
    if (days[0][0] < ends[2] && !far++) await look("the card");
    await page.click("#card [data-back].go");
    const s = await page.evaluate(() => doctor.state);
    check(s.now === "day" && goOn(t, s, careful()).won, t.id, "can't be saved any more from day", days[0][0]);
  }
  check(far > 1, "too few towns to say anything", far);
};
/** The plague doctor: after a strange town comes another strange one, and after a town of the list the next of the list. */
const nextTown = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-plague-doctor/index.html`);
  await page.waitForFunction(() => window.doctor?.mode);
  for (const [id, says, then] of [
    ["strange", "A strange town", "strange"],
    ["mill", "Next town", "market"],
  ]) {
    await page.evaluate((id) => {
      doctor.start(id, true);
      /* the last night: in the morning the ship is here */
      doctor.state.night = doctor.town.nights - 1;
      const give = document.getElementById("give");
      for (let n = 0; n < 300 && doctor.mode !== "end"; n++) {
        if (doctor.mode === "night") (give.dataset.end ? give : document.getElementById("moon")).click();
        doctor.tick(0.1);
      }
    }, id);
    check((await page.evaluate(() => [doctor.mode, doctor.state.won])).join() === "end,true", id, "is not won");
    check((await page.textContent("#nx")) === says, `after ${id} the button says`, await page.textContent("#nx"));
    await look(`after ${id}`);
    await page.click("#nx");
    check(
      (await page.evaluate(() => doctor.town.id)) === then,
      `after ${id} comes`,
      await page.evaluate(() => doctor.town.id),
    );
  }
};

/** The longest names of levels, each in the game it belongs to, and how a page opens it. */
const LONG_NAMES = {
  "one-more-soldier": () => squad.start("firstring"),
  "save-the-king": () => king.go("send-in-the-jester"),
  "the-short-runway": () => runway.start("light"),
};
/** The name of a level stands whole at the top, smaller if it has to be, and as big as ever where there is room. */
const wholeNames = (game) => async (page, check, look) => {
  const { width, height } = page.viewportSize(),
    name = () =>
      page.evaluate(() => {
        const el = document.getElementById("name");
        return [el.textContent, el.clientWidth - el.scrollWidth, parseFloat(getComputedStyle(el).fontSize)];
      });
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.click("#skip");
  await page.evaluate(LONG_NAMES[game]);
  await page.waitForSelector("#name:visible");
  await page.waitForTimeout(300);
  const [text, room, px] = await name();
  check(text.length > 15, "not the long name", text);
  check(room >= 0, "the name is cut off by", -room, "px:", text);
  check(px >= 11, "the name is written too small:", px, text);
  await look("long name");
  await page.setViewportSize({ width: 700, height });
  await page.waitForTimeout(300);
  const wide = await name();
  check(wide[2] >= px && wide[2] >= 15, "stays small where there is room:", wide[2], text);
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(300);
  check((await name())[1] >= 0, "cut off after turning the phone back:", text);
  /* some games write the same words in every picture: that must not measure the page each time */
  const measured = await page.evaluate(async () => {
    const el = document.getElementById("name"),
      { get } = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
    let n = 0;
    Object.defineProperty(el, "scrollWidth", { get: () => (n++, get.call(el)), configurable: true });
    for (let i = 0; i < 20; i++) {
      el.textContent = `${el.textContent}`;
      await new Promise((r) => setTimeout(r));
    }
    return n;
  });
  check(measured < 2, "the same name is measured again and again:", measured);
};
/** From nobody to boss: two days in a row. The night takes a second tap, what one has is still there in the morning, and it can be taken back. */
const overnight = async (page, check, look) => {
  await page.goto(`${origin}${SITE}from-nobody-to-boss/index.html`);
  await page.click("#skip");
  await page.evaluate(() => boss.start("f1"));
  const state = () =>
      page.evaluate(() => {
        while (boss.busy) boss.tick(0.1);
        const { day, t, at, level, heart } = boss.s;
        return { day, t, at, level, heart, mode: boss.mode };
      }),
    go = async (id) => {
      const [x, y] = await page.evaluate((id) => boss.middle(boss.day.town.deals.findIndex((d) => d?.id === id)), id);
      await page.mouse.click(x, y);
      check(await page.locator("#do").isEnabled(), "one can't go to", id);
      await page.click("#do");
      return state();
    };
  await go("lady");
  const evening = await go("library");
  /* a double tap is no yes either */
  const sleeps = async () => {
    await page.click("#do");
    await page.waitForTimeout(550);
    await page.click("#do");
  };
  await page.dblclick("#do");
  check((await state()).day === 0, "one tap is enough to sleep, or two at once");
  await look("to bed");
  await page.waitForTimeout(550);
  await page.click("#do");
  const morning = await state();
  check(
    morning.day === 1 && morning.t === 6 && morning.at === evening.at && morning.level === 3 && morning.heart,
    "in the morning it is",
    JSON.stringify(morning),
  );
  await look("morning");
  await page.click("#back");
  check((await state()).t === evening.t, "the night can't be taken back");
  await sleeps();
  await state();
  await go("crates");
  await go("school");
  await go("top");
  await page.waitForSelector("#nx:visible");
  check((await page.locator("#card h2").textContent()).includes("heart"), "two days don't make a boss");
  await look("a boss after two days");

  /* in the evening: beside a place that is shut until tomorrow the button says "Sleep", and asks first, like always */
  const done = () =>
      page.evaluate(() => {
        while (boss.busy) boss.tick(0.1);
      }),
    tap = async (id) => {
      const [x, y] = await page.evaluate((id) => boss.middle(boss.day.town.deals.findIndex((d) => d?.id === id)), id);
      await page.mouse.click(x, y);
    },
    button = () => page.locator("#do").textContent(),
    level = () => page.locator("#strip div").first().textContent();
  await page.evaluate(() => boss.start("h3"));
  await tap("library");
  await page.click("#do");
  await done();
  await tap("library");
  const said = await page.evaluate(() => boss.said);
  check(said.includes("Tomorrow is another day."), "the library is open again, or nobody says when:", said);
  check((await button()) === "Sleep" && (await page.locator("#do").isEnabled()), "beside it stands", await button());
  await look("shut until tomorrow");
  await page.click("#do");
  check((await button()) === "Good night!" && !(await page.evaluate(() => boss.busy)), "sleeps without asking");
  await page.waitForTimeout(550);
  await page.click("#do");
  await done();
  check((await page.evaluate(() => boss.s.day)) === 1, "the second tap doesn't sleep");
  /* the cat is there only once, but too late for it today is not too late tomorrow */
  await page.evaluate(() => boss.start("i3"));
  for (const id of ["chimney", "cart"]) {
    await tap(id);
    await page.click("#do");
    await done();
  }
  await tap("kitten");
  const cat = await page.evaluate(() => boss.said);
  check(cat.includes("Tomorrow is another day.") && (await button()) === "Sleep", "too late for the cat:", cat);
  /* nobody is at level 6 of 4 */
  await page.evaluate(() => boss.start("c2"));
  for (const [id, says] of [
    ["library", "3 of 4"],
    ["chimney", "3 of 4"],
    ["school", "6"],
  ]) {
    await tap(id);
    await page.click("#do");
    await done();
    check((await level()) === `Level${says}`, "after", id, "the strip says", await level());
  }
  await look("higher than the chair");

  /* leaving on the last walk keeps the win */
  await page.evaluate(() => {
    localStorage.removeItem("boss");
    boss.start("a1");
    const { way } = boss.solve(false);
    for (const i of way) {
      while (boss.busy) boss.tick(0.1);
      boss.act(i);
    }
  });
  check(await page.evaluate(() => boss.busy && boss.mode === "play"), "is there already");
  await page.reload();
  check(await page.evaluate(() => boss.save.done.a1 > 0), "leaving on the last walk loses the win");
};

/** Somebody who has done every level, and two have changed since: those two say so, where one can see it. */
const badges = (game) => async (page, check, look) => {
  const { save } = LEVELS[game],
    now = await facesOf(game),
    /* the first picnic keeps no stars */
    ids = Object.keys(now).slice(game === "picnic-panic" ? 1 : 0),
    all = (v) => Object.fromEntries(ids.map((id) => [id, v(id)])),
    done = all(() => 1),
    old = [ids[0], ids[3] ?? ids[1]],
    as = all((id) => (old.includes(id) ? "older" : now[id]));
  await page.goto(home);
  await page.evaluate(
    ([k, v]) => (localStorage[k] = v),
    [save, JSON.stringify({ [game === "hold-the-path" ? "stars" : "done"]: done, seen: true, as })],
  );
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.waitForTimeout(700);
  if (game === "evolution-run") await page.click("#list");
  if (game === "picnic-panic") {
    await page.evaluate(() => window.goBack());
    await page.click("#pTables");
  }
  await page.waitForSelector(".updated-key:visible");
  if (game === "the-old-house") {
    check(
      (await page.locator("#letters .updated").count()) === 1,
      "the closed letter doesn't say that something changed",
    );
    await page.click("#letters button");
  }
  check((await page.locator(".updated-key").count()) === 1, "says more than once what the badge means");
  /* a folded chapter says it on its title, and unfolded one sees the level */
  for (const chapter of await page
    .locator("details:not([open])")
    .filter({ has: page.locator("button > .updated") })
    .all()) {
    const title = chapter.locator("summary");
    check(await title.locator(".updated").isVisible(), "a folded chapter doesn't say that something changed");
    await chapter.evaluate((e) => (e.dataset.unfold = "yes"));
  }
  while (await page.locator("details[data-unfold]:not([open])").count())
    await page.locator("details[data-unfold]:not([open]) summary").first().click();
  const seen = await page.evaluate(() =>
    [...document.querySelectorAll("button > .updated")]
      .filter((e) => e.offsetParent)
      .map((e) => {
        e.scrollIntoView({ block: "center" });
        const r = e.getBoundingClientRect(),
          b = e.parentElement.getBoundingClientRect();
        let cut = r.left < 0 || r.right > innerWidth;
        for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
          const c = p.getBoundingClientRect();
          if (getComputedStyle(p).overflowY !== "visible" && (r.top < c.top - 1 || r.bottom > c.bottom + 1)) cut = true;
          if (getComputedStyle(p).overflowX !== "visible" && (r.left < c.left - 1 || r.right > c.right + 1)) cut = true;
        }
        return { cut, off: Math.abs(r.left + r.width / 2 - b.left - b.width / 2) > 3, high: Math.round(r.height) };
      }),
  );
  check(seen.length === 2, seen.length, "badges for two changed levels");
  check(!seen.some((s) => s.cut), "a badge is cut off");
  check(!seen.some((s) => s.off || s.high > 24), "a badge is not where it should be:", JSON.stringify(seen));
  await look("badges");
};

/** What the game keeps when these tables are won: the first one under a name of its own, and of the others the slices, too. */
const picnicsWon = ([, ...ids]) => {
  const all = (n) => Object.fromEntries(ids.map((id) => [id, n]));
  return [
    ["picnicBest", "4"],
    ["picnicTables", JSON.stringify({ done: all(1), best: all(4) })],
  ];
};
/** Somebody had finished this game, and then it got more levels: it says so above the stars until the first of them is won. */
const saysMore = (game) => async (page, check, look) => {
  const { save, sets, levels } = JSON.parse(readFileSync(join(DIST, "lib/levels.json"), "utf8"))[game],
    ids = levels.map(([id]) => id),
    WORDS = { 3: "three", 5: "five", 10: "ten", 12: "twelve", 15: "fifteen", 30: "thirty" },
    /* what the menu says to somebody who has won the first n */
    menu = async (n) => {
      await page.goto(home);
      await page.evaluate(
        (all) => {
          for (const [k, v] of all) localStorage[k] = v;
        },
        game === "picnic-panic"
          ? picnicsWon(ids.slice(0, n))
          : [
              [
                save,
                JSON.stringify({
                  [game === "hold-the-path" ? "stars" : "done"]: Object.fromEntries(
                    ids.slice(0, n).map((id) => [id, 1]),
                  ),
                  seen: true,
                }),
              ],
            ],
      );
      await page.goto(`${origin}${SITE}${game}/index.html`);
      await page.waitForTimeout(700);
      return (await page.evaluate(() => (document.getElementById("menu") ?? document.body).innerText))
        .replace(/\s+/g, " ")
        .toLowerCase();
    },
    /* Persian writes its figures in another way */
    latin = (text) => text.replace(/[۰-۹]/g, (c) => "۰۱۲۳۴۵۶۷۸۹".indexOf(c)),
    /* in figures or in a word, "yeni" is Turkish for new, "تازه" Persian. The king has a sentence of his own for every set */
    says = (text, n) =>
      game === "save-the-king"
        ? /more cellars/.test(text)
        : [n, WORDS[n]].some((w) => w && new RegExp(`(^|\\D)${w} (new|more|yeni|صحنه‌ی تازه) `).test(latin(text)));
  let had = 0;
  for (const n of sets.slice(0, -1)) {
    had += n;
    const text = await menu(had);
    check(
      says(text, ids.length - had),
      `after the first ${had} it doesn't say that ${ids.length - had} are new:`,
      text.slice(0, 150),
    );
  }
  await look("more");
  const text = await menu(had + 1);
  check(
    !says(text, ids.length - had) && !/are waiting!/.test(text),
    "it still says so after the first new one:",
    text.slice(0, 150),
  );
};

/** The start page: a heart brings a game up and "Not for me" to the end, the next time the page opens. Nobody is asked about a game they never played. */
const hearts = async (page, check, look) => {
  const open = async (saves, language = "en") => {
      await page.goto(home);
      await page.evaluate(
        ([saves, language]) => {
          localStorage.clear();
          localStorage.language = JSON.stringify(language);
          for (const [k, v] of Object.entries(saves)) localStorage[k] = JSON.stringify(v);
        },
        [saves, language],
      );
      await page.goto(home);
    },
    /* the lists that are to be seen, each with its games */
    lists = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("ul")]
          .filter((ul) => ul.offsetHeight)
          .map((ul) => [...ul.querySelectorAll("a.game")].map((a) => a.getAttribute("href").split("/")[0])),
      ),
    button = (game, n) => page.locator(`.mine [data-like="${n}"][data-game="${game}"]`),
    pressed = async (game, n) => (await button(game, n).getAttribute("aria-pressed")) === "true",
    done = { done: { a: 3 } },
    PLAYED = { army: { lv: 4 }, pullpin: done, savedog: done, picnicTables: { done: { cake: 2 } } };
  await open({});
  const was = await lists();
  check(!(await page.locator("[data-like]:visible").count()), "somebody new is asked what they like");
  check(was.flat().length === ALL.length, "the start page has", was.flat().length, "games");

  /* the game played last is asked about under its card, until there is an answer */
  await open({ lastGame: { game: "the-barber", at: "1-1" } });
  await page.locator('#more [data-like="1"]').click();
  check(
    (await page.textContent("#said")).includes("top") &&
      (await page.getAttribute('#more [data-like="1"]', "aria-pressed")) === "true",
    "a heart under the card says nothing",
  );
  await page.locator('#more [data-like="1"]').click();
  check((await page.textContent("#said")).includes("old place"), "a heart taken back says nothing");
  await page.locator('#more [data-like="1"]').click();
  check((await lists()).join() === was.join(), "a tile jumps away under the finger");
  await look("hearts asked");
  await page.goto(home);
  check(!(await page.isVisible('#more [data-like="1"]')), "asks about the same game again");
  check((await lists())[0].join() === "the-barber", "one heart gives the list", (await lists())[0]);

  for (const language of ["en", "tr", "fa"]) {
    await open(PLAYED, language);
    const before = await lists();
    check((await page.locator(".mine").count()) === 4, language, "hearts on", await page.locator(".mine").count());
    const inside = await page.evaluate(() =>
      [...document.querySelectorAll(".mine button")].every((b) => {
        const r = b.getBoundingClientRect(),
          tile = b.closest("li").getBoundingClientRect(),
          over = [...b.closest("li").querySelectorAll("b, .english, .new, .waits")].some((e) => {
            const o = document.createRange();
            o.selectNodeContents(e);
            return [...o.getClientRects()].some(
              (q) => q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top,
            );
          });
        return r.left > tile.left && r.right < tile.right && r.bottom < tile.bottom && r.width >= 42 && !over;
      }),
    );
    check(inside, language, "a heart lies outside its tile, or on a text");
    /* whoever wants to play taps the middle of a tile */
    const middle = await page.evaluate(() =>
      [...document.querySelectorAll("li:has(.mine) a.game")]
        .filter((a) => {
          a.scrollIntoView({ block: "center" });
          const r = a.getBoundingClientRect(),
            hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return hit?.closest("a") !== a;
        })
        .map((a) => a.getAttribute("href")),
    );
    check(!middle.length, language, "a tap in the middle opens no game", middle);
    await button("save-the-dog", 1).click();
    await button("picnic-panic", 1).click();
    await button("army-and-gates", -1).click();
    await button("pull-the-pin", 1).click();
    /* changing one's mind */
    await button("pull-the-pin", -1).click();
    check(!(await pressed("pull-the-pin", 1)) && (await pressed("pull-the-pin", -1)), language, "both are pressed");
    await button("pull-the-pin", -1).click();
    check((await lists()).join() === before.join(), language, "the tiles move at once");
    await page.goto(home);
    const now = await lists(),
      home_ = before.find((l) => l.includes("army-and-gates"));
    check(now[0].join() === "save-the-dog,picnic-panic", language, "the hearts are", now[0]);
    check(
      now.find((l) => l.includes("army-and-gates")).join() ===
        [...home_.filter((g) => !["army-and-gates", "save-the-dog"].includes(g)), "army-and-gates"].join(),
      language,
      "not for me is not at the end",
    );
    check(now.flat().length === before.flat().length, language, "a game is gone");
    check(
      !(await page.locator(".own:visible").allTextContents()).some((x) => x === "Not from an ad"),
      language,
      "a title without a game",
    );
    await look(`hearts ${language}`);
    await page.evaluate(() => scrollTo(0, document.querySelector('[href^="army-and-gates"]').offsetParent.offsetTop));
    /* taken back: everything as it was */
    for (const [game, n] of [["save-the-dog", 1], ["picnic-panic", 1], ["army-and-gates", -1]]) await button(game, n).click(); // prettier-ignore
    await page.goto(home);
    check((await lists()).join("|") === before.join("|"), language, "after taking all back the order is another one");
  }
};

/** The start page: a game somebody likes can be sent to a friend, with the phone's own menu or, on a computer, as a copied link. */
const sends = async (page, check, look) => {
  const WEB = "https://kolahzary.github.io/the-ad-was-true/";
  await page.addInitScript(() => {
    window.sent = [];
    const { how = "menu" } = sessionStorage,
      give = (name, value) => Object.defineProperty(navigator, name, { configurable: true, value }),
      coarse = matchMedia;
    window.matchMedia = (q) =>
      q === "(pointer: coarse)" ? { matches: !["computer", "no copying"].includes(how) } : coarse.call(window, q);
    give(
      "clipboard",
      how === "nothing"
        ? undefined
        : {
            writeText: async (text) => {
              sent.push(text);
              if (how === "no copying") throw new DOMException("", "NotAllowedError");
            },
          },
    );
    give(
      "share",
      how === "nothing"
        ? undefined
        : async (what) => {
            sent.push(what);
            if (how === "cancelled") throw new DOMException("", "AbortError");
            if (how === "broken") throw new DOMException("", "NotAllowedError");
          },
    );
  });
  const open = async (how, liked, language = "en") => {
      await page.goto(home);
      await page.evaluate(
        ([how, liked, language]) => {
          localStorage.clear();
          sessionStorage.how = how;
          localStorage.language = JSON.stringify(language);
          localStorage.savedog = localStorage.pullpin = '{"done":{"a":3}}';
          localStorage.lastGame = '{"game":"the-barber","at":"1-1"}';
          localStorage["liked-games"] = JSON.stringify(liked);
        },
        [how, liked, language],
      );
      await page.goto(home);
    },
    sent = () => page.evaluate(() => window.sent.splice(0)),
    tile = (game, what) => page.locator(`li:has(a[href="${game}/index.html"]) .mine ${what}`),
    SEND = "#says [data-send]",
    said = () => page.textContent("#said");

  /* right after a heart, and only then */
  await open("menu", {});
  check(!(await page.locator("[data-send]:visible").count()), "a game nobody has liked yet can be sent");
  await tile("save-the-dog", '[data-like="-1"]').click();
  check(!(await page.isVisible(SEND)), "a game that is not for them can be sent");
  await tile("save-the-dog", '[data-like="1"]').click();
  await look("sending asked");
  /* five places in the dark bar: its corners and its words */
  const caught = () =>
    page.evaluate(() => {
      const b = document.getElementById("says").getBoundingClientRect(),
        w = document.getElementById("said").getBoundingClientRect();
      return [
        [b.left + 14, b.top + 14],
        [b.right - 14, b.top + 14],
        [b.left + 14, b.bottom - 14],
        [b.right - 14, b.bottom - 14],
        [w.left + w.width / 2, w.top + w.height / 2],
      ].filter(([x, y]) => document.elementFromPoint(x, y)?.closest("#says")).length;
    });
  check((await caught()) === 5, "a tap beside the button opens the game below:", await caught());
  const bar = await page.locator("#says").boundingBox();
  await page.mouse.click(bar.x + 14, bar.y + bar.height - 14);
  check(page.url().endsWith(`${SITE}index.html`) && (await page.isVisible(SEND)), "a tap beside the button leads to", page.url()); // prettier-ignore
  await page.click(SEND);
  let got = await sent();
  check(got[0]?.url === `${WEB}save-the-dog/` && got[0].title === "Save the dog", "sent after a heart:", got);
  check(!(await said()) && !(await page.isVisible(SEND)), "the question stays after sending:", await said());
  /* the game played last, as in Telegram */
  await page.click("#share");
  got = await sent();
  check(got[0]?.url === `${WEB}the-barber/`, "sent from the card:", got);

  for (const language of ["en", "tr", "fa"]) {
    await open("menu", { "save-the-dog": 1 }, language);
    const button = tile("save-the-dog", "[data-send]"),
      no = tile("save-the-dog", '[data-like="-1"]');
    check((await button.isVisible()) && !(await no.isVisible()), language, "no button on the tile of a liked game");
    check(!(await tile("pull-the-pin", "[data-send]").count()), language, "a game without a heart has the button, too");
    const box = await button.boundingBox(),
      around = await page.locator('li:has(a[href="save-the-dog/index.html"])').boundingBox();
    check(
      box.width >= 42 && box.x > around.x && box.x + box.width < around.x + around.width,
      language,
      "the button is too small, or outside its tile",
    );
    await look(`sending ${language}`);
    await button.click();
    got = await sent();
    check(got.length === 1 && got[0].url === `${WEB}save-the-dog/`, language, "sent from the tile:", got);
    /* the heart taken back */
    await tile("save-the-dog", '[data-like="1"]').click();
    await tile("save-the-dog", '[data-like="1"]').click();
    const [out, asks] = [await page.locator(SEND).boundingBox(), await page.locator("#says").boundingBox()];
    check(out && out.x >= asks.x && out.x + out.width <= asks.x + asks.width, language, "the question is too wide");
    await look(`sending asked ${language}`);
    await tile("save-the-dog", '[data-like="1"]').click();
    check(!(await button.isVisible()) && (await no.isVisible()), language, "without its heart it can still be sent");
  }

  await open("cancelled", { "save-the-dog": 1 });
  await tile("save-the-dog", "[data-send]").click();
  check((await sent()).length === 1 && !(await said()), "somebody changed their mind, and it says", await said());
  for (const how of ["computer", "broken"]) {
    await open(how, { "save-the-dog": 1 });
    await tile("save-the-dog", "[data-send]").click();
    check((await sent()).at(-1) === `${WEB}save-the-dog/`, how, "the link is not copied");
    check((await said()).includes("copied"), how, "it doesn't say that the link is copied:", await said());
    check((await caught()) === 0, how, "words alone catch the taps meant for the games:", await caught());
  }
  await look("sending copied");
  /* not even that: the address stays long enough to be taken by hand */
  await open("no copying", { "save-the-dog": 1 });
  await tile("save-the-dog", "[data-send]").click();
  check((await said()) === `${WEB}save-the-dog/`, "nothing could be copied, and it says", await said());
  await page.waitForTimeout(3500);
  const line = await page.locator("#said").boundingBox();
  await page.mouse.click(line.x + 40, line.y + line.height / 2, { clickCount: 3 });
  check((await page.evaluate(() => String(getSelection()).trim())) === `${WEB}save-the-dog/`, "the address can't be selected"); // prettier-ignore
  await look("sending by hand");
  await open("nothing", { "save-the-dog": 1 });
  check(!(await page.locator("[data-send]:visible, #share:visible").count()), "a button that can do nothing");
  check(await tile("save-the-dog", '[data-like="-1"]').isVisible(), 'without sending there is no "Not for me"');
};

/** The start page: the pictures on the screen come, and those a little below. The others come when somebody gets near them, and nothing jumps. */
const nearPictures = async (page, check, look) => {
  const asked = new Set(),
    held = [];
  let hold = false;
  await page.route(/\/pictures\/[^/]+\.jpg$/, async (r) => {
    asked.add(r.request().url());
    if (hold) await new Promise((go) => held.push(go));
    /* given up in the meantime: nobody waits for it */
    await r.continue().catch(() => {});
  });
  const state = () =>
      page.evaluate(() => {
        const all = [...document.querySelectorAll(".pic img")].map((img) => {
          const { top, bottom } = img.getBoundingClientRect();
          return {
            game: img.closest("a").getAttribute("href").split("/")[0],
            here: img.complete && img.naturalWidth > 0,
            wanted: img.hasAttribute("src"),
            seen: bottom > 0 && top < innerHeight,
            /* more than two screens away. One is what the page looks ahead */
            far: bottom < -2 * innerHeight || top > 3 * innerHeight,
          };
        });
        return {
          all,
          high: document.documentElement.scrollHeight,
          missing: all.filter((i) => i.seen && !i.here).map((i) => i.game),
          early: all.filter((i) => i.far && i.wanted).map((i) => i.game),
        };
      }),
    filled = (what) =>
      soon(page, check, what, async () => {
        const { all, missing } = await state();
        return all.some((i) => i.seen) && !missing.length;
      }),
    slide = (part) => page.evaluate((part) => scrollTo(0, document.documentElement.scrollHeight * part), part);
  await page.goto(home);
  await filled("the pictures on the first screen are not there");
  await page.waitForTimeout(1500);
  const first = await state();
  check(first.all.length === ALL.length, "the start page has", first.all.length, "pictures");
  check(!first.early.length, "asks at once for pictures far below:", first.early.join(", "));
  check(asked.size < ALL.length / 2, "asks at once for", asked.size, "pictures");
  await look("near");

  /* on a slow line, quickly to the end: what they slid past does not hold up what they look at */
  hold = true;
  for (let i = 1; i <= 10; i++) {
    await slide(i / 10);
    await page.waitForTimeout(100);
  }
  await soon(page, check, "pictures somebody slid past are still on their way", async () =>
    (await state()).all.every((i) => i.here || !i.far || !i.wanted),
  );
  const empty = await state();
  check(empty.missing.length, "the test holds no picture back");
  check(empty.high === first.high, "the page is", empty.high, "px high, and was", first.high);
  await look("near, empty");
  hold = false;
  for (const go of held) go();
  await filled("the pictures at the end don't come");
  /* and back up, screen by screen: all of them come, and nothing moves for it */
  for (let i = 20; i >= 0; i--) {
    await slide(i / 20);
    await filled(`the pictures don't come on the way up, at ${i}`);
  }
  const { high, all } = await state();
  check(
    all.every((i) => i.here),
    "never came:",
    all
      .filter((i) => !i.here)
      .map((i) => i.game)
      .join(", "),
  );
  check(high === first.high, "the page is", high, "px high with all pictures, and was", first.high);

  /* with a mouse, a picture that arrives between pressing and letting go doesn't swallow the click */
  const spot = await page.evaluate(() => {
    const img = [...document.querySelectorAll(".pic img")].find((img) => {
      const { top, bottom } = img.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    });
    window.late = img;
    window.clicked = "";
    addEventListener(
      "click",
      (e) => {
        window.clicked = e.target.closest?.("a.game")?.getAttribute("href") ?? "something else";
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      { capture: true, once: true },
    );
    img.removeAttribute("src");
    const { left, top, width, height } = img.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2, href: img.closest("a").getAttribute("href") };
  });
  await page.mouse.move(spot.x, spot.y);
  await page.mouse.down();
  await page.evaluate(() => (window.late.src = window.late.dataset.src));
  await page.waitForTimeout(100);
  await page.mouse.up();
  const clicked = await page.evaluate(() => window.clicked);
  check(clicked === spot.href, "a click while the picture arrives opens", clicked || "nothing", "and not", spot.href);

  /* the card at the top has the picture of a game from far below */
  const last = first.all.at(-1).game;
  await page.evaluate((game) => (localStorage.lastGame = JSON.stringify({ game, at: "1-1" })), last);
  await page.goto(home);
  await soon(page, check, "the card at the top has no picture", () =>
    page.evaluate((game) => {
      const img = document.querySelector("#last img");
      return img.src.endsWith(`/pictures/${game}.jpg`) && img.naturalWidth > 0;
    }, last),
  );
};
/** The start page in a browser that got no update since 2022: it doesn't know ":has(" in a script, and stops there. */
const olderBrowser = async (page, check, look) => {
  const { save, levels } = JSON.parse(readFileSync(join(DIST, "lib/levels.json"), "utf8"))["the-little-hotel"];
  await page.addInitScript(
    ([save, id]) => {
      for (const of of [Document.prototype, Element.prototype])
        for (const name of ["querySelector", "querySelectorAll", "matches", "closest"]) {
          const real = of[name];
          if (real)
            of[name] = function (q) {
              if (String(q).includes(":has(")) throw new DOMException(`'${q}' is not a valid selector.`, "SyntaxError");
              return real.call(this, q);
            };
        }
      localStorage[save] = JSON.stringify({ done: { [id]: 2 } });
      localStorage.lastGame = JSON.stringify({ game: "the-little-hotel", at: "1-1" });
    },
    [save, levels[0][0]],
  );
  await page.goto(home);
  const { last, stars, mine, away, lists } = await page.evaluate(() => {
    const own = [...document.querySelectorAll("h2.own")],
      seen = (e) => !!e?.getClientRects().length;
    return {
      last: seen(document.getElementById("last")),
      stars: [...document.querySelectorAll("a.game")].filter((a) => /\d+ of \d+ star/.test(a.parentElement.textContent))
        .length,
      mine: document.querySelectorAll(".mine [data-like]").length,
      away: own.at(-1)?.textContent,
      lists: own.at(-1)?.nextElementSibling?.querySelectorAll("a.game").length,
    };
  });
  check(last, "no card to carry on");
  check(stars > 0, "no stars on any tile");
  check(mine > 0, "no hearts on the tile of a game that was played");
  check(away === "In other languages" && lists > 0, "the games in other languages are not at the end:", away, lists);
  await look("older");
};
/** The start page: a sign on the tile of a game that somebody had finished and that got more since. */
const moreOnTiles = async (page, check, look) => {
  const all = JSON.parse(readFileSync(join(DIST, "lib/levels.json"), "utf8")),
    FINISHED = [
      "the-little-hotel",
      "hold-the-path",
      "something-is-wrong",
      "number-tower",
      "save-the-king",
      "picnic-panic",
    ],
    /* the first n levels won, each with one star */
    won = (game, n) => {
      const ids = all[game].levels.slice(0, n).map(([id]) => id);
      if (game === "picnic-panic") return picnicsWon(ids);
      const k = game === "hold-the-path" ? "stars" : "done";
      return [[all[game].save, JSON.stringify({ [k]: Object.fromEntries(ids.map((id) => [id, 1])) })]];
    },
    before = (game) => all[game].sets.slice(0, -1).reduce((a, b) => a + b),
    open = async (saves, language = "en") => {
      await page.goto(home);
      await page.evaluate(
        ([saves, language]) => {
          localStorage.clear();
          localStorage.language = JSON.stringify(language);
          for (const [k, v] of saves) localStorage[k] = v;
        },
        [saves, language],
      );
      await page.goto(home);
    },
    signs = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("a.game .waits")].map((e) => {
          const r = e.getBoundingClientRect(),
            pic = e.parentElement.getBoundingClientRect();
          return {
            game: e.closest("a").getAttribute("href").split("/")[0],
            says: e.textContent,
            inside: r.left >= pic.left && r.right <= pic.right && r.top >= pic.top,
            high: Math.round(r.height),
          };
        }),
      );
  await open([]);
  await page.waitForTimeout(600);
  check(!(await signs()).length, "a new player sees new levels");
  const old = FINISHED.flatMap((g) => won(g, before(g)));
  for (const language of ["en", "tr", "fa"]) {
    await open(old, language);
    await page.waitForSelector(".waits");
    const seen = await signs();
    check(
      seen
        .map((s) => s.game)
        .sort()
        .join() === [...FINISHED].sort().join(),
      language,
      "the signs are on",
      seen.map((s) => s.game).join(),
    );
    check(
      seen.every((s) => s.inside && s.high < 40),
      language,
      "a sign doesn't fit:",
      JSON.stringify(seen.filter((s) => !s.inside || s.high >= 40)),
    );
    if (language === "en") {
      const hotel = seen.find((s) => s.game === "the-little-hotel");
      check(hotel?.says === `${all["the-little-hotel"].sets.at(-1)} new nights`, "the hotel's sign says", hotel?.says);
    }
    await page.locator('a.game[href^="the-little-hotel"]').scrollIntoViewIfNeeded();
    await look(`more ${language}`);
  }
  /* one left out, one of the new ones won, and a save that can't be read */
  const [first, second, third, ...rest] = FINISHED;
  await open([
    ...won(first, before(first) - 1),
    ...won(second, before(second) + 1),
    [all[third].save, "{"],
    ...rest.flatMap((g) => won(g, before(g))),
  ]);
  await page.waitForSelector(".waits");
  check(
    (await signs())
      .map((s) => s.game)
      .sort()
      .join() === rest.sort().join(),
    "signs for who has something to play:",
    JSON.stringify(await signs()),
  );
  /* what another device brought: the page hears of it with "pageshow", see between.js */
  await page.evaluate(
    ([k, v]) => {
      localStorage[k] = v;
      dispatchEvent(new Event("pageshow"));
    },
    won(first, before(first))[0],
  );
  await page.waitForSelector(`a.game[href^="${first}"] .waits`);
  await page.evaluate(
    ([k, v]) => {
      localStorage[k] = v;
      dispatchEvent(new Event("pageshow"));
    },
    won(first, before(first) + 1)[0],
  );
  await page.waitForSelector(`a.game[href^="${first}"] .waits`, { state: "detached" });
};

const cards = "https://the-ad-was-true-bot.sasuke.workers.dev/share";
/** This page is open in the pretend Telegram, for somebody with an account of their own. */
const pretend = telegram({ files: () => null }),
  inAccount = async (page, how) => {
    const p = pretend.person(),
      w = await pretend.dress(page, p, how),
      bot = { on: false, status: 200, asked: [] };
    dressed.add(page.context());
    await page.context().route(NEWS, (r) => {
      if (!bot.status) return r.abort();
      const { data, ...what } = JSON.parse(r.request().postData());
      bot.asked.push(what);
      if (what.do !== "is" && bot.status === 200) bot.on = what.do === "on";
      return r.fulfill({
        status: bot.status,
        headers: { "access-control-allow-origin": origin },
        json: bot.status === 200 ? { on: bot.on } : {},
      });
    });
    return { p, w, account: p.account, bot };
  };
/** The old house: who had finished both letters finds a third one. Played with taps: everything can be reached, the last room opens last, and nothing
 *  that was solved before changes. */
const thirdLetter = async (page, check, look) => {
  const old = Object.fromEntries(
    ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9"].map(
      (id, i) => [id, 1 + (i % 2)],
    ),
  );
  await page.addInitScript((done) => {
    if (!localStorage.getItem("attic"))
      localStorage.setItem("attic", JSON.stringify({ done, seen: true, today: { day: 5, row: 2 } }));
  }, old);
  await page.goto(`${origin}${SITE}the-old-house/index.html`);
  await page.waitForSelector("#go:visible");
  check(
    (await page.textContent('#letters [data-letter="2"]')).includes("When the bus has left") &&
      (await page.locator('#letters [data-letter="2"]:disabled').count()) === 1,
    "the third letter is there before the second one is over",
  );
  const solve = async (id) => {
    await page.waitForFunction((id) => attic.mode === "play" && attic.c.id === id, id);
    for (let n = 0; n < 40; n++) {
      const now = await page.evaluate(() => {
        const q = attic.todo[0],
          [thing, who] = q?.split(">") ?? [];
        return q && { q, thing: who && thing, to: attic.at(who ?? q.split(":")[0]) };
      });
      if (!now) break;
      if (now.thing) await page.click(`#bag [data-id="${now.thing}"]`);
      await page.mouse.click(...now.to);
      check(await page.evaluate((q) => attic.known.includes(q), now.q), id, "a tap doesn't find", now.q);
    }
    check((await page.evaluate(() => attic.left)) === 1, id, "has not exactly one answer left");
    await page.click("#say");
    for (const [gap, is] of Object.entries(await page.evaluate(() => attic.c.answer))) {
      await page.click(`#card [data-gap="${gap}"]`);
      await page.click(`#card [data-pick="${is}"]`);
    }
    if (id === "c7") await look("the last answer");
    await page.click("#ok");
    await page.waitForSelector("#nx:visible");
  };
  const on = async (until) => {
    for (let n = 0; n < 6 && !(await page.textContent("#nx")).startsWith(until); n++) await page.click("#nx");
    check(
      (await page.textContent("#nx")) === until,
      "the end says",
      await page.textContent("#nx"),
      "instead of",
      until,
    );
  };
  await page.click("#go");
  await solve("b10");
  await on("A third letter!");
  await page.click("#nx");
  check((await page.locator("#card .letter").textContent()).includes("FOR SALE"), "another letter");
  await look("the third letter");
  await page.click("#st");
  for (const id of ["c1", "c2", "c3", "c4", "c5", "c6"]) {
    await solve(id);
    if (id === "c5") {
      await on("The next room");
      await page.click("#mn");
      check((await page.locator('#house [data-id="c7"]:disabled').count()) === 1, "the gate is open too early");
      await look("the house with the gate");
      await page.click('#house [data-id="c6"]');
      continue;
    }
    await on("The next room");
    await page.click("#nx");
  }
  await solve("c7");
  await on("The house");
  await look("the end");
  await page.click("#nx");
  check((await page.textContent("#total")) === "25 of 25 rooms", "the menu says", await page.textContent("#total"));
  check((await page.textContent("#hour")).startsWith("The little house is sold"), "the hour says", await page.textContent("#hour")); // prettier-ignore
  const now = await page.evaluate(() => JSON.parse(localStorage.attic));
  check(
    Object.entries(old).every(([id, n]) => now.done[id] === n) && now.today.day === 5 && now.today.row === 2,
    "an old room has changed",
    JSON.stringify(now),
  );
  check(
    ["c1", "c2", "c3", "c4", "c5", "c6", "c7"].every((id) => now.done[id] === 2),
    "stars",
    JSON.stringify(now.done),
  );
};
/** Settings, inside Telegram: the bot writes when there is something new, only for whoever switches it on and says yes in Telegram. What the bot
 *  says counts, also when it was told in the chat to stop. Outside Telegram there is a link to it. */
const newsSwitch = async (page, check, look) => {
  await page.goto(`${origin}${SITE}settings.html`);
  await page.waitForSelector("#lettersOut:visible");
  check(await page.locator("#lettersIn").isHidden(), "a switch where nobody can write");
  check((await page.getAttribute("#lettersOut a", "href")) === "https://t.me/theadwastruebot?start=news", "the link");
  await page.locator("#letters").scrollIntoViewIfNeeded();
  await look("website");

  const { w: tg, bot } = await inAccount(page);
  await page.evaluate((s) => Object.assign(localStorage, s), { pullpin: '{"done":{"the-door":3}}' });
  await page.goto(`${origin}${SITE}index.html#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  await page.waitForTimeout(500);
  check(!bot.asked.length, "asks the bot although it is off");
  await page.goto(`${origin}${SITE}settings.html`);
  await page.waitForSelector("#lettersIn:visible");
  check(!(await page.isChecked("#write")), "it is on without a word from the player");
  await page.locator("#letters").scrollIntoViewIfNeeded();
  await look("off");
  const say = (words) => page.waitForFunction((w) => document.getElementById("say").textContent.startsWith(w), words);
  await page.click("#write");
  for (let i = 0; i < 60 && !tg.events.some((e) => e.type === "web_app_request_write_access"); i++)
    await page.waitForTimeout(50);
  check(bot.asked.every((q) => q.do === "is") || bot.on, "the bot is told before Telegram has asked");
  await tg.tell("write_access_requested", { status: "allowed" });
  await say("On.");
  check(JSON.stringify(bot.asked.at(-1)) === '{"do":"on","games":["pull-the-pin"]}', "it says", bot.asked.at(-1));
  await look("on");
  /* the next window: once, with the games begun since */
  bot.asked = [];
  await page.evaluate(() => {
    sessionStorage.removeItem("lettersLooked");
    localStorage.digfish = '{"done":{"first-dig":3}}';
  });
  await page.goto(home);
  for (let i = 0; i < 60 && !bot.asked.length; i++) await page.waitForTimeout(100);
  check(bot.asked[0]?.do === "is" && bot.asked[0].games.join() === "dig-to-the-fish,pull-the-pin", "later it says", JSON.stringify(bot.asked)); // prettier-ignore
  await page.goto(`${origin}${SITE}pull-the-pin/index.html`);
  await page.waitForTimeout(500);
  check(bot.asked.length === 1, "asks the bot on every page");
  /* no internet: it stays on */
  await page.goto(`${origin}${SITE}settings.html`);
  await page.waitForSelector("#write:checked");
  bot.status = 0;
  await page.click("#write");
  await say("That did not work");
  check(await page.isChecked("#write"), "without internet it says that it is off");
  /* the window was open for too long */
  bot.status = 403;
  await page.click("#write");
  await say("Close the games in Telegram");
  check(await page.isChecked("#write"), "with an old window it says that it is off");
  bot.status = 200;
  await page.click("#write");
  await say("Off.");
  check(!bot.on && !(await page.isChecked("#write")), "it can't be switched off");
  /* told in the chat to write, on another device: the bot knows */
  bot.on = true;
  await page.reload();
  await page.waitForSelector("#write:checked");
  /* switched on in the chat, on a phone that knows nothing of it. The button there opens the start page */
  await page.evaluate(() => (localStorage.removeItem("news-letters"), sessionStorage.removeItem("lettersLooked")));
  bot.asked = [];
  await page.goto(`${origin}${SITE}?tgWebAppStartParam=news#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  for (let i = 0; i < 60 && bot.asked.length < 2; i++) await page.waitForTimeout(100);
  check(bot.asked[0]?.games.length === 0 && bot.asked[1]?.games.length === 2, "after a yes in the chat it says", JSON.stringify(bot.asked)); // prettier-ignore
  check(await page.locator("a.game").first().isVisible(), "the button in the chat doesn't open the start page");
  await page.goto(`${origin}${SITE}settings.html`);
  /* a bot that can't do this yet */
  bot.status = 503;
  await page.reload();
  await page.waitForTimeout(700);
  check(await page.locator("#letters").isHidden(), "a switch that can do nothing");
};
/** Opened by the bot in telegram/: a link to one game, Telegram's own Back button, its window made small, and a link to another website. */
const inTelegram = async (page, check, look) => {
  /* the account outlives the phone */
  const { w: tg, p } = await inAccount(page, { icon: null });
  pretend.cards.set("card1", { who: p.id });

  const until = async (what, f) => {
    for (let i = 0; i < 60; i++) {
      if (await f()) return;
      await page.waitForTimeout(100);
    }
    check(false, what);
  };
  const { tell } = tg,
    told = async (type) => tg.asked(type),
    game = `${origin}${SITE}pull-the-pin/index.html`;
  await page.goto(`${origin}${SITE}?tgWebAppStartParam=pull-the-pin#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  await page.waitForURL(game);
  await page.waitForSelector("#skip:visible");
  check((await told("web_app_setup_swipe_behavior")).allow_vertical_swipe === false, "a drag closes the window");
  check((await told("web_app_setup_back_button")).is_visible, "a game has no Back button");
  await page.click("#skip");
  await play(page, "pull-the-pin");
  /* the phone trembles at a win and otherwise at a loss, once, and not at all while the sound is off */
  const trembles = () =>
      tg.events.filter((e) => e.type === "web_app_trigger_haptic_feedback").map((e) => Object.values(e.data).join(" ")),
    ends = async (won) => {
      const before = trembles().length;
      await page.evaluate(() => pin.go("the-door"));
      await page.evaluate((won) => (pin.sim.outcome = { won, stars: 3, reason: "lava" }), won);
      await until("no card at the end", () => page.isVisible("#card"));
      await page.waitForTimeout(100);
      return trembles().slice(before).join();
    };
  check(!trembles().length, "trembles before anything is won");
  const felt = [await ends(true), await ends(false)];
  await page.evaluate(() => between.mute(true));
  felt.push(await ends(true));
  await page.evaluate(() => between.mute(false));
  check(
    felt.join("|") === "notification success|notification warning|",
    "a win, a loss and a quiet win feel like",
    felt,
  );
  await tell("visibility_changed", { is_visible: false });
  check(await page.evaluate(() => document.hidden), "goes on while the window is small");
  await tell("visibility_changed", { is_visible: true });
  check(!(await page.evaluate(() => document.hidden)), "does not go on afterwards");
  await tell("safe_area_changed", { top: 40, bottom: 20 });
  check((await page.evaluate(() => pin.view().OY)) >= 102, "the game is under Telegram's buttons");
  await look("covered");
  await tell("back_button_pressed");
  check(page.url() === game && (await page.evaluate(() => pin.mode)) === "menu", "Back does not go to the menu first");
  await tell("back_button_pressed");
  await page.waitForURL(home);
  check((await told("web_app_setup_back_button")).is_visible === false, "Back does not leave from the start page");
  check(await page.isVisible("#last"), "the start page does not offer to carry on");
  /* sent to somebody as a card that the bot makes, and an icon on the phone */
  check(!(await page.isVisible("#icon")), "offers an icon before Telegram says that it can");
  await tell("home_screen_checked", { status: "missed" });
  await look("more");
  await page.route(cards, (r) => r.fulfill({ json: { id: "card1" }, headers: { "access-control-allow-origin": "*" } }));
  await page.click("#share");
  await until("no card to share", async () => (await told("web_app_send_prepared_message"))?.id === "card1");
  await page.click("#icon");
  check(tg.events.at(-1).type === "web_app_add_to_home_screen", "asks for no icon");
  await tell("home_screen_added");
  check(!(await page.isVisible("#icon")), "still offers the icon");
  await page.click("footer a[href='credits.html']");
  await page.waitForSelector("details");
  await page.click("a[href^='https://github.com']");
  check(
    !!(await told("web_app_open_link"))?.url && page.url().endsWith("credits.html"),
    "another website opens inside",
  );
  /* saved in the account: won something, window made small, and a new phone has it */
  await page.evaluate(() => {
    localStorage.pullpin = '{"done":{"the-door":3},"seen":true}';
  });
  await tell("visibility_changed", { is_visible: false });
  /* this device notes it only after the account has it */
  await until("the account does not get it", () =>
    page.evaluate(() => /the-door\W+3/.test(localStorage["cloud-once"])),
  );
  const newPhone = () => page.evaluate(() => localStorage.clear());
  await newPhone();
  await page.goto(home);
  await until("a new phone knows nothing on the start page", async () =>
    (await page.locator("#pin").textContent()).startsWith("3 of"),
  );
  await newPhone();
  await page.goto(game);
  await until("a new phone knows nothing in the game", () =>
    page.evaluate(() => document.getElementById("total")?.textContent.startsWith("3 of")).catch(() => false),
  );
  /* another game each time */
  await page.goto(`${origin}${SITE}?tgWebAppStartParam=surprise`);
  await page.waitForURL(/the-ad-was-true\/[a-z-]+\/index\.html$/);
  /* with a code from the website */
  await page.goto(`${origin}${SITE}?tgWebAppStartParam=progress#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  await page.waitForURL(/settings\.html#code$/);
  await page.waitForSelector("#other:visible");
  check(
    await page.evaluate(() => document.getElementById("other").getBoundingClientRect().bottom <= innerHeight),
    "the box for the code is not on the screen",
  );
  await look("settings");
};

/** In Telegram, the account has more than this device and answers late. Whenever somebody taps, and whatever is saved in that moment,
    they get what is in the account, and it stays there. */
const lateAccount = async (page, check) => {
  const { p, account: cloud } = await inAccount(page),
    game = `${origin}${SITE}pull-the-pin/index.html`,
    more = '{"done":{"the-door":3,"the-floor":2,"the-dam":3},"seen":true}',
    less = '{"done":{"the-door":1},"seen":true}',
    /* what happens while the game waits for the account */
    ready = () => page.waitForSelector("#skip:visible, [data-all]:visible");
  let early = false;
  p.mood = "silent";
  p.before = async (method, { keys }) => {
    /* the question for what is saved, not the one for the link of the devices, which is asked at the same time */
    if (p.mood === "silent" || method !== "getStorageValues" || keys[0] !== "save" || page.url() !== game) return;
    await ready().catch(() => {});
    if (early) {
      early = false;
      await page.click("#skip");
    }
  };

  await page.addInitScript(() => {
    /* the worst moment for a tap: everything has just arrived, and the page has not started again yet */
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = function (k, v) {
      setItem.call(this, k, v);
      if (k !== "pullpin" || !sessionStorage.tapThen) return;
      delete sessionStorage.tapThen;
      Promise.resolve().then(() => {
        if (document.getElementById("skip").offsetParent) document.getElementById("skip").click();
        else pin.go(pin.ORDER[0]);
        sessionStorage.tapped = "1";
      });
    };
  });
  const has = (text) => Object.keys(JSON.parse(text ?? "{}").done ?? {}).length,
    inThere = async () => {
      const { id, n } = JSON.parse(cloud.get("save"));
      return has((await unpack(Array.from({ length: n }, (_, i) => cloud.get(`${id}-${i}`)).join(""))).saves.pullpin);
    },
    three = () =>
      page.waitForFunction(() => Object.keys(window.pin?.save.done ?? {}).length === 3, null, { timeout: 9000 });
  await page.goto(`${origin}${SITE}credits.html#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  for (const [what, here, when] of [
    ["Skip ad before it arrives", null, "early"],
    ["Skip ad as it arrives", null, "late"],
    ["a level started as it arrives", less, "late"],
  ]) {
    /* while the next try is prepared, nothing may arrive */
    p.mood = "silent";
    cloud.clear();
    cloud.set("save", '{"id":"a_1","n":1}').set("a_1-0", await pack({ pullpin: more }));
    await page.goto(`${origin}${SITE}credits.html`);
    await page.evaluate(
      ([here, late]) => {
        localStorage.clear();
        delete sessionStorage.tapped;
        if (here) Object.assign(localStorage, { pullpin: here, "cloud-once": JSON.stringify({ pullpin: here }) });
        if (late) sessionStorage.tapThen = "1";
      },
      [here, when === "late"],
    );
    early = when === "early";
    p.mood = "ok";
    await page.goto(game);
    await three().catch(() => check(false, what, "and the game does not show what is in the account"));
    check(!early && (when === "early" || (await page.evaluate(() => !!sessionStorage.tapped))), what, "did not happen");
    await page.goto(home);
    await page
      .waitForFunction(() => /the-dam/.test(localStorage["cloud-once"]), null, { timeout: 9000 })
      .catch(() => {});
    check(has(await page.evaluate(() => localStorage.pullpin)) === 3, what, "and this device has lost it");
    check((await inThere()) === 3, what, "and the account has lost it");
  }
};

/* ---------- linked devices ---------- */
/* the Worker runs right here, with an empty table for every visit. Until it is online the pages don't know an address: they get this one */
const TOGETHER = "https://devices.test/",
  toDevices = (r) => r.url() === TOGETHER;
const together = async () => {
  const w = await make({ site: origin }),
    asked = [];
  return {
    w,
    asked,
    /** A context whose pages know the Worker. app: as in the Android app, where the app itself asks it. */
    join: async (context) => {
      const known = (f) =>
        readFileSync(join(DIST, f), "utf8").replace(
          /const AT = "[^"]*"/,
          () => `const AT = "${TOGETHER.slice(0, -1)}"`,
        );
      await context.route(/\/lib\/devices\.js$/, (r) =>
        r.fulfill({ contentType: "text/javascript", body: known("lib/devices.js") }),
      );
      await context.route(/\/settings\.html$/, (r) =>
        r.fulfill({ contentType: "text/html", body: known("settings.html") }),
      );
      await context.route(TOGETHER, async (r) => {
        const body = r.request().postData();
        asked.push(JSON.parse(body).do);
        const a = await w.ask(body, { origin });
        await r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body: await a.text() });
      });
      const answered = async (r) => {
        const { pathname, searchParams } = new URL(r.request().url()),
          file = pathname.slice(1);
        if (file === "app/step") {
          asked.push("app");
          return r.fulfill({
            contentType: "application/json",
            body: await (await w.ask(searchParams.get("v"))).text(),
          });
        }
        if (file.startsWith("app/"))
          return r.fulfill({ json: { built: "1.18", playing: "1.18", auto: true, list: [] } });
        const body = /^(settings\.html|lib\/devices\.js)$/.test(file) ? known(file) : readFileSync(join(DIST, file));
        await r.fulfill({
          contentType: TYPES[extname(file)],
          body,
          headers: { "content-security-policy": "connect-src 'self'" },
        });
      };
      await context.route(`${APP}**`, answered);
    },
  };
};
const APP = "https://appassets.androidplatform.net/";
const stars = (page, game = "pullpin") =>
  page.evaluate((g) => JSON.stringify(JSON.parse(localStorage[g] ?? "null")?.done ?? null), game);
/** Something that comes true soon, or a complaint. */
const soon = async (page, check, what, f) => {
  for (let i = 0; i < 80; i++) {
    if (await f().catch(() => false)) return;
    await page.waitForTimeout(100);
  }
  check(false, what);
};
const said = (page, text) =>
  page.waitForFunction((t) => document.getElementById("say").textContent.startsWith(t), text, { timeout: 9000 });

/** Two browsers and the app: linked with the code, played here and there, a game open in another tab, and stopped everywhere. */
const inStep = async (page, check, look) => {
  const { w, asked, join: known } = await together(),
    here = page.context(),
    there = await here.browser().newContext({ viewport: page.viewportSize(), isMobile: true, serviceWorkers: "block" });
  await known(here);
  await known(there);
  const other = await there.newPage(),
    settings = `${origin}${SITE}settings.html`,
    game = `${origin}${SITE}pull-the-pin/index.html`,
    broken = (e) => check(false, "page error on the other device:", e.message);
  other.on("pageerror", broken);
  other.setDefaultTimeout(40000);
  /* the same town and the same map begun on both: further in the town on the first one, further on the map on the other one */
  const first = JSON.parse(readFileSync(join(ROOT, "shared/saves.json"), "utf8")).saves.glade.day,
    begin = (p, did, t) =>
      p.evaluate(
        ([did, day]) => {
          localStorage.doctor = JSON.stringify({ done: {}, seen: true, game: { town: "mill", n: 0, did } });
          localStorage.glade = JSON.stringify({ done: {}, best: {}, seen: true, day });
        },
        [did, { ...first, kept: { ...first.kept, t } }],
      ),
    further = async (p, who) => {
      const [did, t] = await p.evaluate(() => [
        JSON.parse(localStorage.doctor).game.did.length,
        JSON.parse(localStorage.glade).day.kept.t,
      ]);
      check(did === 3 && t === 77, `${who} goes on in the town after`, did, "steps and on the map after", t, "seconds");
    };
  try {
    await page.goto(home);
    await begin(page, ["dawn", "evening", "dawn"], 14);
    await page.evaluate(() => (localStorage.pullpin = '{"done":{"the-door":3},"seen":true}'));
    await page.goto(settings);
    await page.waitForSelector("#begin:visible");
    await look("alone");
    await page.click("summary");
    await look("what is kept");
    check(!asked.length, "asks the Worker before anybody has linked anything:", asked.join());
    await page.click("#begin");
    await said(page, "Linked");
    const code = await page.inputValue("#link");
    check(/^ADLINK1(-\w{4}){7}$/.test(code), "the link code is", code);
    check(await page.isVisible("#qr svg"), "no picture for a camera");
    await page.locator("#linkBox").scrollIntoViewIfNeeded();
    await look("link code");

    /* the other one has something of its own, and opens the link from the picture */
    await other.goto(home);
    await other.evaluate(() => {
      localStorage.pullpin = '{"done":{"the-door":1,"the-floor":2},"seen":true}';
      localStorage.kingwall = '{"done":{"greens":3}}';
    });
    await begin(other, ["dawn"], 77);
    await other.goto(`${settings}#${code}`);
    await other.waitForSelector("#ask:visible");
    check(!other.url().includes("ADLINK"), "the code stays in the address");
    check((await stars(other)) === '{"the-door":1,"the-floor":2}', "linked before a yes");
    await other.click("#no");
    check(!(await other.evaluate(() => localStorage["in-step"])), "linked after a no");
    await other.click("#join");
    await other.click("#yes");
    await said(other, "Linked");
    check((await stars(other)) === '{"the-door":3,"the-floor":2}', "the other one has", await stars(other));
    await further(other, "the device that took the code");

    /* here it arrives on the start page, and a game that lies open in another tab starts again with it */
    const tab = await here.newPage();
    await tab.goto(game);
    await tab.waitForFunction(() => window.pin);
    await soon(tab, check, "a game does not get the news when it opens", async () =>
      tab.evaluate(() => pin.save.done["the-floor"] === 2),
    );
    await other.evaluate(
      () => (localStorage.pullpin = '{"done":{"the-door":3,"the-floor":2,"the-dam":1},"seen":true}'),
    );
    await other.goto(home);
    await soon(other, check, "a win is not sent from the start page", () =>
      other.evaluate(() => /the-dam/.test(JSON.parse(localStorage["in-step"]).saves.pullpin)),
    );
    await page.goto(home);
    await soon(page, check, "the start page does not show the news", async () =>
      (await page.locator("#pin").textContent()).startsWith("6 of"),
    );
    await soon(tab, check, "a game in another tab keeps its old save", () =>
      tab.evaluate(() => pin.save.done["the-dam"] === 1),
    );
    await tab.close();
    await further(page, "the device that made the code");

    /* in a game: a win goes out when the window is put away */
    await page.goto(game);
    await page.waitForFunction(() => window.pin);
    await soon(page, check, "the game was not in step", () => page.evaluate(() => pin.save.done["the-dam"] === 1));
    await page.mouse.click(5, 5);
    /* meanwhile somebody plays elsewhere: the open game doesn't change, and its win goes out all the same */
    await other.evaluate(() => (localStorage.sheep = '{"done":{"b2":2}}'));
    await other.goto(home);
    await soon(other, check, "the other one does not send its win", () =>
      other.evaluate(() => /b2/.test(JSON.parse(localStorage["in-step"]).saves.sheep)),
    );
    await page.evaluate(() => {
      localStorage.pullpin = '{"done":{"the-door":3,"the-floor":3,"the-dam":1},"seen":true}';
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await soon(page, check, "a win does not go out when the window is put away", () =>
      page.evaluate(() => /the-floor\W+3/.test(JSON.parse(localStorage["in-step"]).saves.pullpin)),
    );
    check((await stars(page, "sheep")) === "null", "a game that is being played changes");
    /* a window that was open all the time has it as soon as somebody comes back to it */
    await other.waitForTimeout(2100);
    /* also when the clock was set back by a second in the meantime */
    await other.evaluate(() => {
      const { now } = Date;
      Date.now = () => now() - 1000;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await soon(other, check, "a window that was left open does not get the win", async () =>
      (await stars(other)).includes('"the-floor":3'),
    );

    /* the app: the code pasted, with spaces and in small letters */
    const app = await there.newPage();
    app.on("pageerror", broken);
    app.on("console", (m) => m.type() === "error" && check(false, "the app says", m.text()));
    await app.goto(`${APP}settings.html`);
    await app.waitForSelector("#begin:visible");
    await app.fill("#other", ` ${code.toLowerCase()} `);
    await app.click("#join");
    await app.waitForSelector("#ask:visible");
    await app.click("#yes");
    await said(app, "Linked");
    check((await stars(app)) === '{"the-door":3,"the-floor":3,"the-dam":1}', "the app has", await stars(app));
    await app.evaluate(() => (localStorage.fins = '{"done":{"a1":3}}'));
    await app.goto(`${APP}index.html`);
    await soon(app, check, "the app does not send a win", () =>
      app.evaluate(() => /a1/.test(JSON.parse(localStorage["in-step"]).saves.fins)),
    );
    check(asked.filter((a) => a === "app").length >= 3, "the app went online by itself:", asked.join());

    /* one stops, and later everything */
    await page.goto(settings);
    await page.waitForSelector("#linked:visible");
    await soon(page, check, "Settings does not say when", async () =>
      (await page.locator("#state").textContent()).includes("Last in step today"),
    );
    check((await stars(page, "fins")) === '{"a1":3}', "from the app came", await stars(page, "fins"));
    await look("linked");
    await app.goto(`${APP}settings.html`);
    await app.click("#stop");
    await app.click("#yes");
    await said(app, "Stopped");
    check(w.rows("entries").length === 1, "stopping one device deletes the copy");
    await page.click("#end");
    await look("stop everywhere");
    await page.click("#yes");
    await said(page, "The copy online is deleted");
    check(!w.rows("entries").length, "the copy is still there");
    await other.evaluate(() => (localStorage.kingwall = '{"done":{"greens":2}}'));
    await other.goto(settings);
    await soon(other, check, "the other one does not hear that it is over", async () =>
      (await other.locator("#about").textContent()).includes("no longer linked"),
    );
    check((await stars(other)) !== "null" && !w.rows("entries").length, "it brings the copy back, or lost something");
  } finally {
    await there.close();
  }
};

/** The plague doctor on the website, linked with the app as it was released last. Up to 1.20 that app throws the stars of newer towns away as soon as it
 *  saves, and joins two saves in its own way. Both play, and all stars stay on the website. */
const olderApp = async (page, check, look) => {
  const { version, read } = await lastVersion(),
    { w, join: known } = await together(),
    there = await page.context().browser().newContext({ viewport: page.viewportSize(), serviceWorkers: "block" });
  await known(page.context());
  await there.route(`${APP}**`, async (r) => {
    const { pathname, searchParams } = new URL(r.request().url()),
      file = pathname.slice(1);
    if (file === "app/step")
      return r.fulfill({ contentType: "application/json", body: await (await w.ask(searchParams.get("v"))).text() });
    if (file.startsWith("app/")) return r.fulfill({ json: { built: version, playing: version, auto: true, list: [] } });
    const was = read(file);
    /* like the app: nothing goes online but through it */
    return was
      ? r.fulfill({
          contentType: TYPES[extname(file)],
          body: was,
          headers: { "content-security-policy": "connect-src 'self'" },
        })
      : r.fulfill({ status: 404 });
  });
  const app = await there.newPage(),
    /* what was really won */
    all = { mill: 2 },
    wins = async (p, place, id) => {
      await p.goto(`${place}the-plague-doctor/index.html`);
      await p.waitForFunction(() => window.doctor?.mode);
      /* news from the other one starts the game again as long as nobody has touched it: first it has to be there */
      await p.waitForLoadState("networkidle");
      await p.waitForFunction(() => window.doctor?.mode);
      const [mode, n] = await p.evaluate((id) => {
        doctor.start(id, true);
        /* the last night, and nobody gets a cup any more */
        doctor.state.night = doctor.town.nights - 1;
        const give = document.getElementById("give");
        for (let i = 0; i < 2000 && doctor.mode === "night"; i++) {
          (give.dataset.end ? give : document.getElementById("moon")).click();
          doctor.tick(0.1);
        }
        return [doctor.mode, doctor.save.done[id]];
      }, id);
      check(mode === "end" && n, `${id} isn't won, but in the`, mode);
      all[id] = n;
    },
    /* the start page brings both together */
    meets = async (p, place, ...ids) => {
      await p.goto(`${place}index.html`);
      for (const id of ids)
        await soon(p, check, `${place} doesn't hear of ${id}`, () =>
          p.evaluate((id) => JSON.parse(localStorage["in-step"]).saves.doctor.includes(id), id),
        );
    },
    site = `${origin}${SITE}`;
  app.on("pageerror", (e) => check(false, `page error in version ${version}:`, e.message));
  app.setDefaultTimeout(40000);
  for (const p of [page, app]) await p.addInitScript(() => (localStorage["level-results"] = "no"));
  try {
    await page.goto(home);
    await page.evaluate(() => (localStorage.doctor = '{"done":{"mill":2},"seen":true}'));
    await wins(page, site, "kin");
    await page.goto(`${site}settings.html`);
    await page.click("#begin");
    await said(page, "Linked");
    const code = await page.inputValue("#link");
    await app.goto(`${APP}settings.html`);
    await app.fill("#other", code);
    await app.click("#join");
    await app.click("#yes");
    await said(app, "Linked");
    check(/won-kin-3/.test(await app.evaluate(() => localStorage.doctor)), "the app doesn't get the new town");
    /* only the app plays: the website takes its copy as it is */
    await wins(app, APP, "market");
    await look("the app");
    const inApp = await app.evaluate(() => localStorage.doctor);
    await meets(app, APP, "market");
    await meets(page, site, "market");
    const first = JSON.parse(await stars(page, "doctor"));
    check(
      first.kin === all.kin && first.market === all.market,
      `version ${version} saved ${inApp}, and the website has`,
      JSON.stringify(first),
    );
    /* both play, and the app is the one that joins them */
    await wins(page, site, "stub");
    await wins(app, APP, "harbour");
    await meets(page, site, "stub");
    await meets(app, APP, "stub", "harbour");
    await wins(app, APP, "castle");
    await meets(app, APP, "castle");
    await meets(page, site, "castle");
    const last = JSON.parse(await stars(page, "doctor"));
    check(
      Object.keys(all).length === 6 && Object.entries(all).every(([id, n]) => last[id] === n),
      "after both have played, the website has",
      JSON.stringify(last),
    );
    await page.goto(`${site}the-plague-doctor/index.html`);
    await page.waitForFunction(() => window.doctor?.mode === "menu");
    check(
      (await page.textContent("#total")).endsWith(`${Object.values(all).reduce((a, b) => a + b)} of 72 stars`),
      "the menu says",
      await page.textContent("#total"),
    );
    await look("the website");
  } finally {
    await there.close();
  }
};

/** Devices are linked, and somebody is in the middle of a level. Neither another window with the same game nor news from another device throws
 *  them out of it, and what was won on both sides is there in the end. In the list the game then starts again with it. The gears save in the
 *  middle of a level, the code is the same for every game. */
const notCutOff = async (page, check, look) => {
  const { join: known } = await together(),
    here = page.context(),
    there = await here.browser().newContext({ viewport: page.viewportSize(), isMobile: true, serviceWorkers: "block" }),
    game = `${origin}${SITE}gears-at-the-gate/index.html`,
    save = (p) => p.evaluate(() => JSON.parse(localStorage.gears)),
    begun = async (p, nth) => {
      await p.goto(game);
      await p.waitForSelector("#menu:visible");
      /* the module for the linked devices is there, and a finger has touched the game */
      await soon(p, check, "the linked devices are not asked", () =>
        p.evaluate(() => performance.getEntriesByName(new URL("../lib/devices.js", location.href).href).length > 0),
      );
      await p.waitForTimeout(300);
      await p.evaluate(() => dispatchEvent(new PointerEvent("pointerdown")));
      await p.evaluate((nth) => {
        window.same = true;
        gears.start(gears.levels[nth].id);
      }, nth);
    },
    /* one gear more, or the board empty: either way the game saves */
    on = (p) =>
      p.evaluate(() => {
        if (gears.mine.length > 1) gears.start(gears.level.id, true);
        gears.hint();
      }),
    win = (p) =>
      p.evaluate(() => {
        gears.mine = gears.spots(gears.level.key).map(({ kind, at }) => ({ kind, at }));
        gears.tick(0.01);
        gears.pull();
        for (let n = 0; n < 9000 && gears.mode !== "over"; n++) gears.tick(0.05);
        return gears.level.id;
      }),
    /* is it still the page on which the level began, and not its list? */
    same = (p) => p.evaluate(() => !!window.same && gears.mode !== "menu").catch(() => false);
  await known(here);
  await known(there);
  const other = await there.newPage();
  other.on("pageerror", (e) => check(false, "page error on the other device:", e.message));
  other.setDefaultTimeout(40000);
  try {
    await page.goto(home);
    await page.evaluate(() => (localStorage.gears = '{"done":{"wind":1},"seen":true}'));
    const code = await page.evaluate(async () => {
      const { asks, devices } = await import(new URL("lib/devices.js", location.href).href);
      return devices(localStorage, asks).begin();
    });
    /* the same game in two windows, and somebody plays in both */
    await begun(page, 2);
    const second = await here.newPage();
    second.on("pageerror", (e) => check(false, "page error in the other window:", e.message));
    await begun(second, 3);
    for (let i = 0; i < 3; i++) {
      await on(second);
      await page.waitForTimeout(300);
      await on(page);
      await page.waitForTimeout(300);
    }
    check(await same(page), "a level in the middle is cut off by another window");
    check(await same(second), "and the one in the other window too");
    /* the other window wins. Here it goes on, and saves: the win stays */
    const theirs = await win(second);
    check((await save(second)).done[theirs] > 0, "no win in the other window");
    await on(page);
    check((await save(page)).done[theirs] > 0, "an old save is written over the other window's win");
    await second.close();

    /* news from another device comes in through the start page in another window */
    await other.goto(home);
    await other.evaluate(async (code) => {
      const { asks, devices } = await import(new URL("lib/devices.js", location.href).href),
        all = devices(localStorage, asks);
      await all.join(code);
      const s = JSON.parse(localStorage.gears);
      s.done.far = 2;
      localStorage.gears = JSON.stringify(s);
      await all.sync();
    }, code);
    const start = await here.newPage();
    await start.goto(home);
    await soon(start, check, "the news does not come in", async () => (await save(start)).done.far === 2);
    await page.waitForTimeout(600);
    check(await same(page), "a level in the middle is cut off by news from another device");
    await on(page);
    await start.close();
    await look("the level goes on");

    /* this one is won too. Then everything is there, also in the list, which has read all of it */
    const mine = await win(page),
      all = await save(page);
    check(
      ["wind", theirs, mine, "far"].every((l) => all.done[l] > 0) && !all.left?.[mine],
      "in the end this is saved:",
      JSON.stringify(all),
    );
    await page.evaluate(() => gears.menu());
    await soon(page, check, "the list does not know what was won elsewhere", () =>
      page.evaluate((l) => !window.same && l.every((q) => gears.save.done[q] > 0), ["far", theirs, mine]),
    );
    await look("the list afterwards");
  } finally {
    await there.close();
  }
};
/** In Telegram the link lies in the account: linked once, another phone with the same account has it too, and stopping counts for both. */
const inStepInTelegram = async (page, check, look) => {
  const { w, join: known } = await together(),
    { account } = await inAccount(page);
  await known(page.context());

  const settings = `${origin}${SITE}settings.html`,
    linked = () => page.evaluate(() => !!localStorage["in-step"]),
    newPhone = () => page.evaluate(() => localStorage.clear());
  await page.goto(`${settings}#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  await page.evaluate(() => (localStorage.pullpin = '{"done":{"the-door":3},"seen":true}'));
  await page.waitForFunction(() => window.between?.account);
  await page.click("#begin");
  await said(page, "Linked");
  const code = await page.inputValue("#link");
  check(account.get("_link") === code, "the account has the link", account.get("_link"));
  await look("telegram linked");
  /* the sweeping after a save, long after: the link stays */
  await page.evaluate(() => (localStorage.pullpin = '{"done":{"the-door":3,"the-floor":2},"seen":true}'));
  await page.goto(home);
  await soon(page, check, "a win is not sent", () =>
    page.evaluate(() => /the-floor/.test(localStorage["cloud-once"] + "") && /the-floor/.test(localStorage["in-step"])),
  );
  check(account.get("_link") === code, "saving sweeps the link away");
  /* a new phone on which somebody is quicker than the account: no second link */
  await newPhone();
  await page.goto(settings);
  await page.waitForFunction(() => window.between?.account);
  await page.evaluate(() => document.getElementById("begin").click());
  await said(page, "Linked");
  check(account.get("_link") === code && w.rows("entries").length === 1, "a second link in the same account");
  /* a new phone, straight into a game */
  await newPhone();
  await page.goto(`${origin}${SITE}pull-the-pin/index.html`);
  await soon(page, check, "a new phone with the same account is not linked", linked);
  /* it starts again with the stars from the account: going on before that would run into it */
  await soon(page, check, "a new phone with the same account does not get the stars", () =>
    page.evaluate(() => pin.save.done["the-floor"] === 2),
  );
  await page.goto(settings);
  await page.waitForSelector("#linked:visible");
  await page.click("#stop");
  await page.click("#yes");
  await said(page, "Stopped");
  check(!account.has("_link") && w.rows("entries").length === 1, "stopping in Telegram leaves", account.get("_link"));
  /* the other phone still thinks that it is linked */
  await page.evaluate((c) => (localStorage["in-step"] = JSON.stringify({ code: c, v: 1, saves: {} })), code);
  await page.goto(home);
  await soon(page, check, "the other phone goes on", async () => !(await linked()));

  /* the copy is deleted elsewhere, on the website: the account must not hold on to a link that leads nowhere */
  const again = async (what) => {
      await page.goto(settings);
      await page.waitForFunction(() => window.between?.account);
      await page.click("#begin");
      await said(page, "Linked");
      const now = await page.inputValue("#link");
      check((await linked()) && (await page.isVisible("#linkBox")), what, "it says Linked, and is not");
      check(account.get("_link") === now && w.rows("entries").length === 1, what, "the account has another link");
      return now;
    },
    deleted = () => w.db.exec("DELETE FROM entries");
  deleted();
  const first = await again("stopped before:");
  deleted();
  await page.goto(home);
  await soon(page, check, "a dead link stays in the account", async () => !account.has("_link") && !(await linked()));
  const second = await again("deleted elsewhere:");
  check(second !== first, "the dead link is used again");
  await page.goto(settings);
  await page.waitForSelector("#linked:visible");
  check(account.get("_link") === second, "the new link does not last");

  /* Settings opened first, and somebody is quicker than the account */
  deleted();
  await newPhone();
  await page.goto(settings);
  await page.waitForFunction(() => window.between?.account);
  await page.evaluate(() => document.getElementById("begin").click());
  await said(page, "Linked");
  const third = await page.inputValue("#link");
  check((await linked()) && third !== second, "it says Linked with a dead link");
  await page.waitForTimeout(500);
  check(account.get("_link") === third, "the new link went away with the dead one", account.get("_link"));

  /* another phone has a new link already: hearing that the old one is dead leaves the new one alone */
  await page.evaluate((c) => (localStorage["in-step"] = JSON.stringify({ code: c, v: 1, saves: {} })), second);
  await page.goto(home);
  await soon(page, check, "the new link is not taken from the account", () =>
    page.evaluate((c) => JSON.parse(localStorage["in-step"]).code === c, third),
  );
  check(account.get("_link") === third, "a dead link takes the new one along");

  /* no internet is not the same as deleted: nothing is thrown away, and nothing is promised */
  const away = (r) => r.fulfill({ headers: { "access-control-allow-origin": origin }, json: { error: "x" } });
  await page.context().route(TOGETHER, away);
  await newPhone();
  await page.goto(settings);
  await page.waitForFunction(() => window.between?.account);
  await page.evaluate(() => document.getElementById("begin").click());
  await said(page, "The copy online can't be reached");
  await page.goto(home);
  await page.waitForTimeout(500);
  check(account.get("_link") === third, "without internet the link goes out of the account");
  await page.context().unroute(TOGETHER, away);
  await page.goto(settings);
  await page.waitForSelector("#linked:visible");
  check((await page.inputValue("#link")) === third, "afterwards it has another link");
};

/* ---------- how levels went ---------- */
/* here too the Worker runs right here, but behind a real address: what a page sends while it is being left, Playwright does not see */
const listening = new Set(),
  toResults = (r) => listening.has(new URL(r.url()).origin);
/* person: a page sends nothing in a browser that a program drives, like this one, unless the browser hides it */
const telling = async (context, person = true) => {
  if (person)
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  const w = await takesResults({ site: origin, levels: readFileSync(join(DIST, "lib/levels.json"), "utf8") }),
    came = [],
    site = http.createServer(async (req, res) => {
      let body = "";
      for await (const part of req) body += part;
      came.push(JSON.parse(body));
      const a = await w.ask(body, { origin: req.headers.origin ?? null });
      res.writeHead(a.status, Object.fromEntries(a.headers)).end(await a.text());
    });
  await new Promise((ready) => site.listen(0, "127.0.0.1", ready));
  const at = `http://127.0.0.1:${site.address().port}`;
  listening.add(at);
  context.on("close", () => {
    site.closeAllConnections();
    site.close();
  });
  await context.route(/\/lib\/between\.js$/, (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body: readFileSync(join(DIST, "lib/between.js"), "utf8").replace(
        /AT = "[^"]*",(\s+\/\* the day of the build)/,
        `AT = "${at}",$1`,
      ),
    }),
  );
  return {
    w,
    came,
    /** The app: it answers its pages itself, and asks for them. version: of the app, or none for one that can't do that. games: it plays these. */
    app: async (version, games = "1.18") => {
      if (version)
        await context.addInitScript((v) => {
          const name = `${navigator.userAgent} the-ad-was-true/${v}`;
          Object.defineProperty(Navigator.prototype, "userAgent", { get: () => name });
        }, version);
      const wrong = [];
      await context.route(`${APP}**`, async (r) => {
        const { pathname, searchParams } = new URL(r.request().url()),
          file = pathname.slice(1);
        if (file === "app/results" && version) {
          const q = searchParams.get("v"),
            a = await w.ask(q, { origin: null });
          came.push(JSON.parse(q));
          return r.fulfill({
            contentType: "application/json",
            body: a.status === 200 ? await a.text() : JSON.stringify({ error: "no answer", status: a.status }),
          });
        }
        if (file === "app/results") wrong.push(file);
        if (file.startsWith("app/"))
          return r.fulfill({ json: { built: version || "1.17", playing: games, auto: true, list: [] } });
        if (file === "lib/between.js") return r.fallback();
        return r.fulfill({
          contentType: TYPES[extname(file)],
          body: readFileSync(join(DIST, file)),
          headers: { "content-security-policy": "connect-src 'self'" },
        });
      });
      return wrong;
    },
    kinds: () =>
      w
        .rows()
        .map((q) => `${q.game}/${q.level} ${q.what} ${q.stars} ${q.try}`)
        .sort(),
  };
};
/** Wins the first level of Pull the pin with the keyboard. */
const firstPins = async (page, at = `${origin}${SITE}`) => {
  await page.goto(`${at}pull-the-pin/index.html`);
  await page.waitForFunction(() => window.pin);
  if (await page.isVisible("#skip")) await page.click("#skip");
  else await page.evaluate(() => document.querySelector("#chapters button").click());
  if (await page.isVisible("#st")) await page.click("#st");
  await page.keyboard.press(
    await page.evaluate(() => `${pin.sim.pins.findIndex((p) => p.id === pin.sim.level.solution[0]) + 1}`),
  );
  await page.waitForSelector("#nx:visible");
};
/** The switch: on by itself, a level won, off, everything deleted, on again. */
const howItWent = async (page, check, look) => {
  const { w, came, kinds, app: inOldApp } = await telling(page.context()),
    settings = `${origin}${SITE}settings.html`,
    state = async () => {
      await page.waitForSelector("#help:visible");
      return JSON.stringify([
        await page.isChecked("#results"),
        await page.isVisible("#helpOn"),
        await page.isVisible("#helpOff"),
        await page.isVisible("#forget"),
      ]);
    },
    is = async (want, ...t) => check((await state()) === want, ...t, await state());
  /* somebody new looks around: nothing to send, and no number yet */
  await page.goto(home);
  await page.goto(settings);
  await is("[true,true,false,false]", "for somebody new the switch is");
  check(!came.length, "sends something before anybody has played", JSON.stringify(came));

  /* stars that are there already go out once */
  await page.evaluate(() => (localStorage.kingwall = '{"done":{"greens":3,"radish":2,"forks":1}}'));
  await page.evaluate(() => delete localStorage["level-results-kept"]);
  await page.goto(home);
  const old = ["greens had 3 0", "radish had 2 0", "forks had 1 0"].map((t) => `king-on-the-wall/${t}`).sort();
  await soon(page, check, "the stars that are there don't arrive", async () => kinds().length === 3);
  check(kinds().join() === old.join(), "of the old stars there is", kinds().join());
  await page.goto(settings);
  await page.locator("#help").scrollIntoViewIfNeeded();
  await is("[true,true,false,true]", "after sending the switch is");
  await page.click("#help summary");
  await page.locator("#help").evaluate((e) => e.scrollIntoView());
  await look("on");

  /* a level, twice: what goes out when the game is left */
  w.db.exec("DELETE FROM results");
  came.length = 0;
  await firstPins(page);
  await page.click("#ag");
  await page.goto(home);
  await soon(page, check, "a level played is not told", async () => kinds().length === 2);
  check(
    /^pull-the-pin\/the-door begun 0 1,pull-the-pin\/the-door solved [123] 1$/.test(kinds().join()),
    "a level played is",
    kinds().join(),
  );
  const [row] = w.rows();
  check(
    row.place === "web" && /^\d{4}-\d\d-\d\d$/.test(row.games) && row.app === "" && row.lang === "en",
    "played at",
    row.place,
    row.games,
  );
  for (const q of came)
    check(
      Object.keys(q).join() === "do,who,all" && q.all.every((a) => a.length === (q.do === "ways" ? 4 : 11)),
      "sends",
      JSON.stringify(q),
    );
  /* and how it was played: as "Send us this try" would send it */
  await soon(page, check, "how it was played does not arrive", async () => w.rows("ways").length === 1);
  const [played] = w.rows("ways");
  check(/^try=the-door&pulls=\w+\.\d+&end=/.test(played?.way), "it was played", JSON.stringify(played));

  /* off: not one request, also after a reload, in another game and with new stars. What was sent can still be deleted */
  await page.goto(settings);
  await page.click("#results");
  await said(page, "Off");
  await is("[false,false,true,true]", "switched off it is");
  await look("off");
  const n = came.length,
    silent = async (when) => {
      await page.reload();
      await firstPins(page);
      await page.goto(home);
      await page.goto(settings);
      await page.waitForTimeout(300);
      check(came.length === n, "sends something", when, JSON.stringify(came.slice(n)));
    };
  await silent("after it was switched off");
  await page.click("#forget");
  await page.waitForSelector("#ask:visible");
  await look("delete");
  await page.click("#no");
  check(w.rows().length === 2, "deleted after a no");
  await page.click("#forget");
  await page.click("#yes");
  await said(page, "Deleted");
  check(!w.rows().length && !w.rows("ways").length, "after deleting there is", w.rows().length);
  await is("[false,false,true,false]", "after deleting the switch is");
  check((await stars(page, "kingwall")).includes("greens"), "deleting takes the progress along");
  came.length = n;
  await silent("after deleting");

  /* deleting straight away switches it off too. On again says so when it can't, and stays off */
  const shut = (r) => r.abort("failed");
  await page.context().route(/levels\.json$/, shut);
  await page.click("#results");
  await said(page, "That did not work");
  await is("[false,false,true,false]", "without internet it is");
  await page.context().unroute(/levels\.json$/, shut);
  await page.click("#results");
  await said(page, "Thank you");
  await soon(page, check, "switched on it sends nothing", async () => kinds().length > 3);
  await is("[true,true,false,true]", "switched on again it is");
  await page.click("#forget");
  await page.click("#yes");
  await said(page, "Deleted");
  check(!w.rows().length, "deleting while it is on leaves", w.rows().length);
  await is("[false,false,true,false]", "deleted while it was on, the switch is");

  /* the app as it was can't go online, also when it has the new games: it has no switch and sends nothing */
  const app = await page.context().newPage(),
    before = came.length;
  const wrong = await inOldApp();
  await app.goto(`${APP}settings.html`);
  await app.waitForSelector("#versions:visible");
  check(!(await app.isVisible("#help")), "the switch is in the app");
  await app.evaluate(() => (localStorage.kingwall = '{"done":{"greens":3}}'));
  await firstPins(app, APP);
  await app.goto(`${APP}index.html`);
  await app.waitForTimeout(300);
  check(came.length === before && !wrong.length, "the app sends something");
  check(await app.evaluate(() => !localStorage["level-results-kept"]), "the app remembers something");
  await app.close();
};
/** The app after an update from one without the switch: it is on, the stars are still there and arrive once. Then a level, off, and all deleted. */
const howItWentInTheApp = async (page, check, look) => {
  const { w, came, kinds, app } = await telling(page.context()),
    settings = `${APP}settings.html`;
  await app("1.18", "1.19");
  /* the pages before the update did not know of any of this */
  await page.goto(`${APP}lib/levels.json`);
  await page.evaluate(() => (localStorage.kingwall = '{"done":{"greens":3,"radish":2}}'));
  await page.goto(`${APP}index.html?language=fa`);
  await soon(page, check, "the old stars don't arrive", async () => kinds().length === 2);
  check(kinds().join() === "king-on-the-wall/greens had 3 0,king-on-the-wall/radish had 2 0", "arrives as", kinds());
  await firstPins(page, APP);
  await page.goto(`${APP}index.html`);
  await soon(page, check, "a level played is not told", async () => kinds().length === 4);
  check(
    w.rows().every((r) => r.place === "app" && r.games === "1.19" && r.app === "1.18" && r.lang === "fa"),
    "played at",
    w.rows()[0],
  );
  /* the rest of the visit reads English */
  await page.evaluate(() => (localStorage.language = '"en"'));
  /* how it was played goes out right after the results */
  const ways = () => came.filter((q) => q.do === "ways").length;
  await soon(page, check, "how it was played is not told", async () => ways() === 1);
  const n = came.length;
  await page.goto(`${APP}index.html`);
  await page.goto(settings);
  await page.waitForSelector("#help:visible");
  await page.waitForTimeout(300);
  check(came.length === n, "the same once more:", JSON.stringify(came.slice(n)));
  check(await page.isChecked("#results"), "after the update the switch is off");
  check(
    (await stars(page, "kingwall")) === '{"greens":3,"radish":2}',
    "the progress is",
    await stars(page, "kingwall"),
  );
  await page.click("#help summary");
  await page.locator("#help").evaluate((e) => e.scrollIntoView());
  await look("on");
  /* no internet: nothing is deleted, and it says so */
  const shut = (r) => r.fulfill({ json: { error: "no answer" } });
  await page.context().route(/app\/results/, shut);
  await page.click("#forget");
  await page.click("#yes");
  await said(page, "That did not work");
  check(w.rows().length === 4, "without internet there is", w.rows().length);
  await page.context().unroute(/app\/results/, shut);
  await page.click("#forget");
  await page.click("#yes");
  await said(page, "Deleted");
  check(!w.rows().length, "after deleting there is", w.rows().length);
  check(!(await page.isChecked("#results")), "after deleting it is on");
  const after = came.length;
  await firstPins(page, APP);
  await page.goto(settings);
  await page.waitForTimeout(300);
  check(came.length === after, "sends something while it is off", JSON.stringify(came.slice(after)));
};
/** In Telegram: nothing while it is off, the account never gets the number, and it goes out when the window is put away. */
/** Our own browsers are no players: nothing goes out and nothing is remembered, with the switch on. */
const nobodyPlays = async (page, check) => {
  const { came } = await telling(page.context(), false);
  await page.goto(home);
  await page.evaluate(() => (localStorage.kingwall = '{"done":{"greens":3}}'));
  await page.goto(home);
  await firstPins(page);
  await page.goto(home);
  await page.goto(`${origin}${SITE}settings.html`);
  await page.waitForSelector("#help:visible");
  check(await page.isChecked("#results"), "the switch is off");
  await page.waitForTimeout(500);
  check(!came.length, "a program that plays sends", JSON.stringify(came));
  check(await page.evaluate(() => !localStorage["level-results-kept"]), "a program that plays is remembered");
};
const howItWentInTelegram = async (page, check) => {
  const { w, came, kinds } = await telling(page.context()),
    { account } = await inAccount(page);

  const data = "user%3D4711777%26hash%3Dabc";
  await page.goto(`${origin}${SITE}index.html#tgWebAppData=${data}&tgWebAppVersion=9.6`);
  await page.goto(`${origin}${SITE}settings.html`);
  await page.click("#results");
  await said(page, "Off");
  const n = came.length;
  await firstPins(page);
  await page.goto(home);
  check(!n && !came.length, "sends something while it is off");
  await page.goto(`${origin}${SITE}settings.html`);
  await page.click("#results");
  await said(page, "Thank you");
  await soon(page, check, "switched on it sends nothing", async () => kinds().length === 1);
  await page.goto(`${origin}${SITE}pull-the-pin/index.html`);
  await page.waitForFunction(() => window.pin);
  await page.evaluate(() => document.querySelectorAll("#chapters button")[1].click());
  await page.waitForFunction(() => /the-floor/.test(localStorage["level-results-kept"]));
  await page.evaluate(() => Telegram.WebView.receiveEvent("visibility_changed", { is_visible: false }));
  await soon(page, check, "putting the window away sends nothing", async () => kinds().length === 2);
  check(
    w.rows().every((r) => r.place === "telegram"),
    "played at",
    w.rows()[0]?.place,
  );
  const { who } = w.rows()[0],
    letters = JSON.stringify(came);
  check(!letters.includes("4711777") && !letters.includes("hash"), "Telegram's data goes out", letters);
  await soon(page, check, "the account has nothing", async () => account.has("save"));
  const saves = await unpack(
    [...account]
      .filter(([k]) => k.startsWith(JSON.parse(account.get("save")).id))
      .map(([, v]) => v)
      .join(""),
  );
  check(!JSON.stringify([...account, saves]).includes(who), "the account has the number");
};
/** In every game: a level that begins, that is lost and that is won arrives as what it is. */
const told = (game) => async (page, check) => {
  const { w, kinds } = await telling(page.context()),
    { save, levels } = JSON.parse(readFileSync(join(DIST, "lib/levels.json"), "utf8"))[game];
  await page.goto(`${origin}${SITE}${game}/index.html`);
  /* not with a finger: on a slow computer the fake ad may be over before it gets there */
  if (game !== "picnic-panic") await page.evaluate(() => document.getElementById("skip").click());
  await play(page, game);
  /* the endless road has no levels: here the first bridge */
  if (game === "army-and-gates") await page.evaluate((id) => between.played("", id), levels[0][0]);
  const waiting = () =>
    page.evaluate(() => JSON.parse(localStorage["level-results-kept"] ?? '{"q":[]}').q.map((q) => q.slice(1, 7)));
  await soon(page, check, "does not say which level begins", async () => (await waiting()).length > 0);
  const [[, id, , what, , n]] = await waiting();
  check(what === "begun" && n === 1 && levels.some(([k]) => k === id), "begins with", id, what, n);
  check((await waiting()).length === 1, "one start is told as", JSON.stringify(await waiting()));
  await page.evaluate(
    ([key, id, slices]) => {
      between.lost();
      const text = slices ? "9" : JSON.stringify({ [key === "holdpath" ? "stars" : "done"]: { [id]: 1 } });
      between.saving(slices ? "picnicBest" : key, text);
    },
    [save, id, game === "picnic-panic"],
  );
  await page.goto(home);
  await soon(page, check, "does not send it when it is left", async () => kinds().length === 3);
  check(new Set(w.rows().map((r) => `${r.game}/${r.level}`)).size === 1, "arrives as", kinds().join());
};

/** The winter clearing: the price of every sign can be read when the sign turns up, no tree stands before it. On all maps, both signs of a pair. */
const signPrices = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-winter-clearing/index.html`);
  await page.waitForFunction(() => window.glade?.draw);
  const seen = await page.evaluate(() => {
    const { rules: R, draw, maps, memo } = glade,
      out = { signs: 0, bad: [] },
      g = document.createElement("canvas").getContext("2d");
    g.canvas.width = g.canvas.height = 400;
    let ops = [];
    /* what is written and which pictures are put over it, in the order in which it happens */
    const { drawImage, fillText } = g,
      note = (what, x0, y0, x1, y1, text) => {
        const m = g.getTransform(),
          a = m.transformPoint({ x: x0, y: y0 }),
          b = m.transformPoint({ x: x1, y: y1 });
        ops.push({ what, text, x0: a.x, y0: a.y, x1: b.x, y1: b.y });
      };
    g.drawImage = (i, x, y, w, h) => {
      if (h) note("picture", x, y, x + w, y + h);
      drawImage.call(g, i, x, y, w ?? i.width, h ?? i.height);
    };
    g.fillText = (t, x, y) => {
      const w = g.measureText(t).width / 2;
      note("text", x - w, y - 11, x + w, y, `${t}`);
      fillText.call(g, t, x, y);
    };
    for (const c of maps) {
      const told = new Set();
      for (const turn of [0, 1]) {
        const done = [];
        for (;;) {
          const w = R.begin(c, 1, { ...R.keep(R.begin(c, 1)), done }),
            now = R.signsNow(w);
          for (const q of now) {
            if (told.has(q.id)) continue;
            told.add(q.id);
            const [x, y] = w.spots[q.id],
              price = `${R.asks(q)?.[1] ?? q.price}`;
            ops = [];
            draw(
              g,
              w,
              { x: x + 0.5, y: y + 0.5, k: 44, w: 400, h: 400, dpr: 1 },
              { ...memo(), fresh: [], born: {}, prints: [] },
              1,
            );
            const at = ops.findIndex((o) => o.what === "text" && o.text === price && Math.abs((o.x0 + o.x1) / 2 - 200) < 40 && Math.abs(o.y1 - 200) < 40), // prettier-ignore
              p = ops[at],
              over = p && ops.slice(at).some((o) => o.what === "picture" && o.x0 + 8 < p.x1 && o.x1 - 8 > p.x0 && o.y0 + 4 < p.y1 && o.y1 > p.y0); // prettier-ignore
            out.signs++;
            if (!p || over) out.bad.push(`${c.name}: ${q.name}${p ? "" : " has no price"}`);
          }
          /* of a pair one the first time, the other the second time */
          const next = now.find((q) => !q.last && (!q.or || q.id < q.or === !turn)) ?? now.find((q) => !q.last);
          if (!next) break;
          done.push(next.id);
        }
      }
    }
    return out;
  });
  check(seen.signs > 100, "only", seen.signs, "signs were looked at");
  check(!seen.bad.length, seen.bad.length, "of", seen.signs, "prices are behind a tree:", seen.bad.join(", "));
  await page.evaluate(() => (document.getElementById("skip")?.click(), glade.start("first")));
  await page.waitForTimeout(400);
  await look("first map");
};
/** The winter clearing: in the pause one reads on every map what the big lantern still waits for, and it gets less. */
const lanternWaits = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-winter-clearing/index.html`);
  await page.waitForFunction(() => window.glade?.draw);
  for (const i of [3, 0]) {
    await page.evaluate((i) => glade.start(glade.maps[i].id, true), i);
    const list = async () => {
        await page.click("#home");
        /* it slides in */
        await page.evaluate(() =>
          Promise.all(
            document
              .getElementById("card")
              .getAnimations()
              .map((a) => a.finished),
          ),
        );
        check(
          (await page.textContent("#card")).includes("The big lantern still waits for"),
          i,
          "the pause says nothing",
        );
        const all = await page.locator("#card .asks li").allTextContents();
        /* the prices under it are not what is missing */
        check((await page.textContent("#card")).includes("What people pay"), i, "the prices have no name");
        /* nothing is cut off at the side */
        check(await page.evaluate(() => document.getElementById("card").scrollWidth <= innerWidth), i, "too wide");
        return all;
      },
      first = await list(),
      wanted = await page.evaluate(() => glade.world.c.signs.find((q) => q.last).after.length);
    check(first.length === wanted + 1, i, "waits for", first);
    await look(`map ${i + 1}`);
    await page.click("#on");
    /* all of it but one thing */
    await page.evaluate(() => {
      const { world: w, rules: R } = glade;
      w.s.done.push(
        ...R.missing(w)
          .slice(1)
          .map((q) => q.id),
      );
    });
    const then = await list();
    check(then.length === 2 && then[0] === first[0], i, "when one thing is missing it says", then);
    await look(`map ${i + 1} later`);
    await page.click("#on");
  }
};
/** The winter clearing, the last three maps: logs swim to the mill, whoever is hungry says so, and the sledge buys at dusk. */
const lastMaps = async (page, check, look) => {
  await page.goto(`${origin}${SITE}the-winter-clearing/index.html`);
  await page.waitForFunction(() => window.glade?.draw);
  /* whoever had done all ten reads that there are more */
  await page.evaluate(() => {
    for (const m of glade.maps.slice(0, 10)) glade.save.done[m.id] = 1;
    document.getElementById("skip")?.click();
    glade.menu();
  });
  const total = await page.textContent("#total");
  check(total.includes("3 new maps are waiting"), "after ten maps the menu says", total);
  await look("the menu");
  await page.evaluate(() => {
    for (const m of glade.maps) glade.save.done[m.id] = 1;
  });
  const begin = async (id) => {
      await page.evaluate((id) => glade.start(id, true), id);
      check((await page.textContent("#card")).includes("The big lantern asks for"), id, "begins without a word");
      await page.click("#on");
      /* time stands still until somebody walks */
      await page.keyboard.press("ArrowDown", { delay: 200 });
    },
    /* he stands there, and so many seconds go by */
    wait = (x, y, s) =>
      page.evaluate(
        ([x, y, s]) => {
          Object.assign(glade.world.s.hero, { x, y, vx: 0, vy: 0 });
          for (let i = 0; i < s * 20; i++) glade.tick(0.05);
        },
        [x, y, s],
      ),
    /* with the money for it, or what it asks for */
    pay = async (...ids) => {
      for (const id of ids) {
        const [x, y] = await page.evaluate((id) => {
          const { world: w } = glade,
            goods = w.c.signs.find((q) => q.id === id).goods;
          w.s.coins = 2000;
          w.s.hero.load = goods ? Array(12).fill(goods[0]) : [];
          return w.spots[id];
        }, id);
        await wait(x + 0.5, y + 0.5, 6);
        check(await page.evaluate((id) => glade.world.s.done.includes(id), id), "nobody can pay for", id);
      }
    },
    word = (text) =>
      page
        .waitForFunction((t) => document.getElementById("say").textContent.includes(t), text, { timeout: 5000 })
        .catch(() => check(false, "it doesn't say", text));
  await begin("float");
  await pay("2", "6", "8");
  check(
    await page.evaluate(() => !glade.rules.signsNow(glade.world).some((q) => q.id === "4")),
    "both slides to be had",
  );
  const slide = await page.evaluate(() => {
    const { s } = glade.world,
      q = s.houses.find((q) => q.kind === "float");
    s.hero.load = Array(8).fill("log");
    return [q.mx, q.my];
  });
  await wait(...slide, 3);
  const swim = await page.evaluate(() => glade.world.s.river.length);
  check(swim > 3, "only", swim, "logs swim");
  await page.waitForTimeout(300);
  await look("logs swim");
  const mill = await page.evaluate(() => {
    const q = glade.world.s.houses.find((q) => q.kind === "mill");
    return [q.mx, q.my];
  });
  await wait(mill[0], mill[1] + 2, 25);
  await wait(...mill, 4);
  const planks = await page.evaluate(() => glade.world.s.hero.load.filter((g) => g === "plank").length);
  check(planks === 8, "the mill made", planks, "planks of 8 logs");
  await page.waitForTimeout(300);
  await look("the mill");

  await begin("hungry");
  await pay("1");
  const hut = await page.evaluate(() => {
    const q = glade.world.s.houses.find((q) => q.id === "1");
    q.has.fish = 0;
    return [q.mx, q.my];
  });
  await wait(...hut, 0.2);
  await word("Nobody works hungry");
  await look("hungry");

  await begin("sledge");
  const shop = await page.evaluate(() => {
    const q = glade.world.s.houses.find((q) => q.kind === "shop");
    q.has.log = 20;
    return [q.mx, q.my];
  });
  await wait(...shop, 1);
  await word("Only the sledge comes here");
  await wait(...shop, 20);
  check(await page.evaluate(() => !glade.world.s.earned), "somebody buys by day");
  await page.evaluate(() => (glade.world.s.t = glade.rules.DAY - 1));
  await wait(...shop, 1.6);
  await page.waitForTimeout(300);
  await look("the sledge");
  await wait(...shop, 5);
  const got = await page.evaluate(() => glade.world.s.coins);
  check(got === 60, "the sledge paid", got, "for 20 logs");
};
/** The winter clearing and The plague doctor: whoever looks at another map or town still has the day they were in the middle of, on every one. */
const keptDays = async (page, check, look) => {
  const saved = (key) => page.evaluate((k) => JSON.parse(localStorage[k]), key),
    leave = async (list) => {
      await page.evaluate(() => goBack());
      await page.click("#lv");
      await page.waitForSelector(`${list} button`);
    };
  await page.goto(`${origin}${SITE}the-winter-clearing/index.html`);
  await page.waitForFunction(() => window.glade?.draw);
  await page.evaluate(() => {
    const { rules: R, maps } = glade,
      done = Object.fromEntries(maps.map((m) => [m.id, 1])),
      kept = { ...R.keep(R.begin(maps[1], 1)), t: 300, coins: 40, earned: 210 };
    /* as a version before this one wrote it. The page that is left must not save over it */
    addEventListener("pagehide", (e) => e.stopImmediatePropagation(), true);
    localStorage.setItem("glade", JSON.stringify({ done, best: {}, seen: true, day: { map: maps[1].id, kept } }));
  });
  await page.reload();
  await page.waitForFunction(() => window.glade?.mode === "menu");
  const [, second, , , fifth] = await page.evaluate(() => glade.maps.map((m) => m.id)),
    map = (id) => page.click(`#maps [data-id="${id}"]`);
  /* the fifth one shows a card first, and there one goes back */
  await map(fifth);
  await page.click("#lv");
  check((await page.textContent("#go")).startsWith("Go on"), "a look at another map takes the day:", await page.textContent("#go")); // prettier-ignore
  await map(fifth);
  await page.click("#on");
  await page.evaluate(() => Object.assign(glade.world.s, { t: 125, earned: 25, coins: 25 }));
  await leave("#maps");
  check((await page.locator("#maps strong").count()) === 2, "the list doesn't show both days");
  await page.locator("#maps strong").last().scrollIntoViewIfNeeded();
  await look("two days");
  await page.reload();
  await page.waitForFunction(() => window.glade?.mode === "menu");
  for (const [id, coins] of [
    [second, 40],
    [fifth, 25],
  ]) {
    await map(id);
    const now = await page.evaluate(() => glade.world.s.coins);
    check(now === coins, id, "goes on with", now, "coins, not", coins);
    await leave("#maps");
  }
  /* begun anew: only this one */
  await map(second);
  await page.evaluate(() => goBack());
  await page.click("#ag");
  await page.waitForTimeout(100);
  await leave("#maps");
  const left = await saved("glade");
  check(left.day?.map === fifth && !Object.keys(left).some((k) => k.startsWith("day-")), "begun anew leaves", Object.keys(left).join(), left.day?.map); // prettier-ignore

  await page.goto(`${origin}${SITE}the-plague-doctor/index.html`);
  await page.waitForFunction(() => window.doctor?.mode);
  await page.evaluate(() => {
    const done = { mill: 3, market: 3, harbour: 2, castle: 3 };
    localStorage.setItem(
      "doctor",
      JSON.stringify({ done, seen: true, game: { town: "market", n: 0, did: ["dawn", "evening", "dawn", "evening"] } }),
    );
  });
  await page.reload();
  await page.waitForFunction(() => window.doctor?.mode === "menu");
  for (const town of ["mill", "strange"]) {
    await page.click(`#towns [data-t="${town}"]`);
    await page.click("#parts button:not(:disabled)");
    await leave("#towns");
  }
  check((await page.locator("#towns strong").count()) === 3, "the list doesn't show three towns");
  await page.locator("#towns strong").first().scrollIntoViewIfNeeded();
  await look("three towns");
  await page.reload();
  await page.waitForFunction(() => window.doctor?.mode === "menu");
  await page.click('#towns [data-t="market"]');
  const night = await page.evaluate(() => doctor.state.night);
  check(night === 2, "the market town goes on after", night, "nights, not 2");
  await leave("#towns");
  /* the ad once more takes nothing either */
  await page.click("#watch");
  await page.click("#skip");
  await page.click("#lv");
  check((await page.locator("#towns strong").count()) === 3, "the ad takes a town");
  /* a town with the name of another one comes from a damaged save: it is not begun */
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.doctor);
    localStorage.doctor = JSON.stringify({ ...s, "game-castle": { town: "market", n: 0, did: ["dawn"] } });
  });
  await page.reload();
  await page.waitForFunction(() => window.doctor?.mode === "menu");
  check((await page.locator("#towns strong").count()) === 3, "a town goes on with what was done in another one");
};
/** Hold the path: whom one steers can be seen at the start and after a knock-out, and the word about dragging stays until somebody drags. */
const whoAmI = async (page, check, look) => {
  await page.goto(`${origin}${SITE}hold-the-path/index.html`);
  await page.waitForFunction(() => window.hold?.mode === "ad" || window.hold?.mode === "menu", null, {
    timeout: 60000,
  });
  const hidden = () =>
    page.evaluate(() => {
      const { g, W } = hold,
        { x, y } = g.hero,
        ray = new THREE.Raycaster(),
        bad = [];
      for (const [dx, h] of [
        [0, 0.15],
        [-0.3, 0.6],
        [0.3, 0.6],
        [0, 1.2],
      ]) {
        // prettier-ignore
        const { cam, castle } = W.inside(),
          p = new THREE.Vector3(x + dx, h, -y);
        ray.far = p.distanceTo(cam.position);
        ray.set(cam.position, p.sub(cam.position).normalize());
        castle.updateMatrixWorld();
        if (ray.intersectObject(castle).length) bad.push(`castle at ${h}`);
        const [a, b] = W.screen(x + dx, y, h);
        if (a < 0 || a > innerWidth || b < 0 || b > innerHeight) bad.push("outside");
        const top = document.elementsFromPoint(a, b).find((e) => e.closest("button, #tip, #news"));
        if (top && (top.id !== "tip" || top.textContent)) bad.push(`behind ${top.id}`);
      }
      return bad.join();
    });
  /* the camera moves with the pictures: on a busy computer the next one can take longer than any fixed time */
  const drawn = () => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
  for (let i = 0; i < 13; i++) {
    await page.evaluate((i) => {
      hold.play(i);
      hold.skipIntro();
      /* the camera is there at once */
      hold.W.view.x = hold.g.hero.x * 0.75;
      hold.W.view.y = Math.max(4.5, hold.g.hero.y + 2.2);
    }, i);
    await page.waitForTimeout(250);
    await drawn();
    const first = await hidden();
    check(!first, "island", i + 1, "begins with the figure hidden:", first);
    if (!i) await look("start");
    await page.evaluate(() => {
      const { g } = hold;
      g.hero.x = 0;
      g.hero.y = 12;
      g.hurt(g.hero, 1e4);
      for (let t = 0; t < 5; t += 1 / 60) g.step(1 / 60);
    });
    await page.waitForTimeout(900);
    check(!(await page.evaluate(() => hold.g.heroDown)), "he does not come back");
    await drawn();
    const back = await hidden();
    check(!back, "island", i + 1, "after a knock-out the figure is hidden:", back);
  }
  /* the first island: taps on a pad change nothing, a pull does */
  await page.evaluate(() => (hold.play(0), hold.skipIntro()));
  const says = () => page.evaluate(() => document.body.innerText);
  await page.waitForTimeout(300);
  for (let i = 0; i < 5; i++) {
    const [x, y] = await page.evaluate(() => {
      const s = hold.g.sites.find((s) => s.open);
      return hold.W.screen(s.x, s.y, 0);
    });
    await page.mouse.click(x, y);
  }
  await page.evaluate(() => (hold.g.t = 30));
  await page.waitForTimeout(3000);
  check((await says()).includes("Drag anywhere to run"), "after taps on a pad nothing says how to run");
  const { width, height } = page.viewportSize();
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.mouse.move(width / 2 + 60, height / 2, { steps: 4 });
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(300);
  check(!(await says()).includes("Drag anywhere to run"), "it still says how to run");
};
/** Evolution run: whoever stays in a lane sees the coins that lie in it, for long enough to get out of the way. */
const ownLane = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    /* a quarter of the dots is enough to count with, and a lot faster without a graphics card */
    Object.defineProperty(window, "devicePixelRatio", { value: 1 });
    localStorage.setItem("evorun", JSON.stringify({ seen: true }));
  });
  await page.goto(`${origin}${SITE}evolution-run/index.html`);
  await page.waitForFunction(() => window.evo?.mode === "menu");
  const hidden = [];
  let coins = 0;
  for (const level of [18, 26]) {
    const seen = await page.evaluate((level) => {
      evo.play(level);
      evo.still();
      /* until the camera is behind him */
      evo.look(1);
      const { run } = evo,
        found = [];
      run.course.stretches.slice(0, 5).forEach((s, k) => {
        /* the first two coins of a part that lie in the middle lane, with nothing but road before them */
        for (const t of s.items.filter((q) => q.kind === "time" && Math.abs(q.x) < 0.6).slice(0, 2)) {
          const from = k ? run.course.stretches[k - 1].z : 0;
          let secs = 0,
            all = 0;
          for (const far of [12, 9, 6, 3]) {
            if (t.z - far <= from + 5) continue;
            all += 3 / run.course.speed;
            Object.assign(run, { x: 0, z: t.z - far, next: k, item: s.items.findIndex((q) => q.z > t.z - far) });
            evo.look();
            if (evo.shown(t) >= 0.5) secs += 3 / run.course.speed;
          }
          if (all) found.push([k, Math.round(t.z), +secs.toFixed(2), +all.toFixed(2)]);
        }
      });
      return found;
    }, level);
    coins += seen.length;
    hidden.push(...seen.filter((q) => q[2] < q[3]).map((q) => `${level + 1}: ${q.join(" ")}`));
    await look(`level ${level + 1}`);
  }
  check(
    coins > 12 && !hidden.length,
    `${hidden.length} of ${coins} coins straight ahead can't be seen all the time (part, place, seconds seen, seconds in all):`,
    hidden.join(", "),
  );
};

/** A list with so many chapters that it folds: name and stars stand apart, on a bar that one sees, and a tap opens it. */
const foldedList = (game) => async (page, check, look) => {
  for (const language of ["en", "tr", "fa"]) {
    await page.goto(`${origin}${SITE}${game}/index.html?language=${language}`);
    /* the first time there is the ad, and a level after it */
    await page.waitForSelector("#skip:visible, #chapters:visible");
    if (await page.locator("#skip").isVisible()) {
      await page.click("#skip");
      await page.click(".go:visible");
      await page.evaluate(() => goBack());
      if (!(await page.locator("#chapters").isVisible())) await page.evaluate(() => goBack());
    }
    await page.waitForSelector("#chapters summary:visible");
    const bars = await page.evaluate(() => {
      const round = (e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return r.getBoundingClientRect();
      };
      return [...document.querySelectorAll("#chapters summary")].map((bar) => {
        const name = round(bar.querySelector("h2")),
          stars = round(bar.querySelector("span"));
        return {
          says: bar.innerText.replace(/\s+/g, " "),
          gap: Math.round(Math.max(stars.left - name.right, name.left - stars.right)),
          lines: Math.round(stars.height / parseFloat(getComputedStyle(bar.querySelector("span")).fontSize) / 1.3),
          high: bar.offsetHeight,
          seen: getComputedStyle(bar.parentElement).backgroundColor !== "rgba(0, 0, 0, 0)",
        };
      });
    });
    check(bars.length > 12, language, "folds only", bars.length, "chapters");
    for (const b of bars)
      check(b.gap >= 8 && b.lines === 1 && b.high >= 44 && b.seen, language, "a folded chapter:", JSON.stringify(b));
    await look(language);
    const last = page.locator("#chapters details").last();
    check(!(await last.locator(".tiles").isVisible()), language, "the last chapter is open already");
    await last.locator("summary").click();
    check(await last.locator(".tiles").isVisible(), language, "a tap doesn't open the last chapter");
    await look(`${language}, open`);
  }
};

/** Picnic Panic: a tap on a bug over a bottle is for the bug, a tap on the bottle alone makes it better, and it can always be dragged. */
const bugFirst = async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}picnic-panic/index.html`);
  await page.waitForFunction(() => window.picnic);
  if (await page.locator("#pGo").isVisible()) await page.click("#pGo");
  const begin = (gap) =>
      page.evaluate((gap) => {
        picnic.newGame();
        const { G } = picnic;
        G.coins = 500;
        picnic.build("ketchup", 3);
        picnic.startWave();
        for (let i = 0; i < 400 && !G.bugs.length; i++) picnic.step(0.05);
        G.coins = 500;
        G.thumbCd = 0;
        const [x, y] = picnic.PLATES[3],
          b = G.bugs[0];
        G.bugs.splice(1);
        Object.assign(b, { x: x + gap, y: y - 22, hp: 900, max: 900 });
        return picnic.at(x + (gap < 60 ? gap : 0), y - (gap < 60 ? 22 : 5));
      }, gap),
    now = () =>
      page.evaluate(() => {
        const { G } = picnic;
        return { lv: G.tw.map((t) => t?.lv ?? 0).join(""), coins: G.coins, hit: G.bugs[0].hp < 900 };
      });
  await page.touchscreen.tap(...(await begin(14)));
  await page.evaluate(() => picnic.draw(0));
  await look("on a bug");
  let q = await now();
  check(q.hit && q.coins === 500 && /^0*10*$/.test(q.lv), "a tap on a bug over a bottle:", JSON.stringify(q));
  await page.touchscreen.tap(...(await begin(200)));
  q = await now();
  check(!q.hit && q.coins < 500 && q.lv.includes("2"), "a tap on a bottle alone:", JSON.stringify(q));
  /* dragged away from under the bug */
  const from = await begin(14),
    to = await page.evaluate(() => picnic.at(...picnic.PLATES[picnic.G.tw.indexOf(null)]));
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
  q = await now();
  check(
    q.lv.replaceAll("0", "") === "1" && q.lv[3] === "0",
    "a bottle dragged away from under a bug:",
    JSON.stringify(q),
  );
};

/** Picnic Panic, the last three tables: a finger shuts an umbrella, a second bottle of a kind stays on its card, and only a small one gets up on the cake stand. */
const lastTables = async (page, check, look) => {
  await page.goto(`${origin}${SITE}picnic-panic/index.html`);
  await page.waitForFunction(() => window.picnic);
  /* whoever had won the eight old tables reads that there are more; whoever has won one of the new ones knows it */
  for (const [won, says] of [
    [1, "Ten new tables!"],
    [8, "Three new tables!"],
    [9, "Which table?"],
  ]) {
    await page.evaluate((won) => {
      const ids = picnic.TABLES.slice(1, won).map((t) => t.id);
      localStorage.picnicBest = "6";
      localStorage.picnicTables = JSON.stringify({ best: Object.fromEntries(ids.map((id) => [id, 6])) });
    }, won);
    await page.reload();
    await page.waitForFunction(() => window.picnic);
    const title = await page.locator("#modal h2").textContent();
    check(title === says, `after ${won} tables it says`, title);
    if (won === 8) await look("three are new");
  }
  const sit = (id) =>
      page.evaluate((id) => {
        picnic.sit(id);
        document.getElementById("modal").hidden = true;
        picnic.G.coins = 900;
      }, id),
    plate = (i) => page.evaluate((i) => picnic.at(...picnic.PLATES[i]), i),
    stands = () => page.evaluate(() => picnic.G.tw.map((t) => (t ? t.type[0] + t.lv : "-")).join(" ")),
    drag = async (from, to) => {
      await page.mouse.move(...from);
      await page.mouse.down();
      await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
      await page.mouse.move(...to, { steps: 4 });
      await page.mouse.up();
    },
    card = async (k) => {
      const r = await page.locator(`[data-k="${k}"]`).boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };

  /* one with an umbrella stands still on the trail, and somebody walks beside him */
  await sit("brolly");
  const tip = await page.evaluate(() => {
    const { G } = picnic;
    G.wave = 2;
    picnic.startWave();
    for (let i = 0; i < 900 && !G.bugs.some((b) => b.cover && b.d > 200); i++) picnic.step(1 / 60);
    const b = G.bugs.find((b) => b.cover && b.d > 200);
    for (const q of G.bugs) q.sp = 0;
    G.q = [];
    G.thumbCd = 0;
    picnic.ui.banner = null;
    return picnic.at(b.x, b.y - 34);
  });
  await page.waitForTimeout(300);
  await look("umbrella open");
  const open = () => page.evaluate(() => picnic.G.bugs.filter((b) => b.cover).length),
    before = await open();
  await page.touchscreen.tap(...tip);
  check((await open()) === before - 1, "a tap on an umbrella shuts", before - (await open()));
  await page.waitForTimeout(300);
  await look("umbrella shut");
  /* an umbrella over a bottle that could get better: the tap is for the umbrella */
  const both = await page.evaluate(() => {
    const { G } = picnic,
      b = G.bugs.find((b) => !b.cover && b.type === "brolly"),
      [x, y] = picnic.PLATES[5];
    picnic.build("ketchup", 5);
    G.thumbCd = 0;
    b.cover = true;
    /* he stands still, half behind the plate */
    b.hp = b.max = 900;
    G.bugs = [b];
    Object.defineProperties(b, { x: { get: () => x + 26, set() {} }, y: { get: () => y + 2, set() {} } });
    return { at: picnic.at(x + 26, y - 34), coins: G.coins };
  });
  await page.touchscreen.tap(...both.at);
  const after = await page.evaluate(() => [picnic.G.bugs[0].cover, picnic.G.tw[5].lv, picnic.G.coins].join());
  check(after === `false,1,${both.coins}`, "a tap on an umbrella over a bottle:", after, both.coins);
  /* lost with every umbrella open, and lost with all of them shut: only the first card talks about them */
  for (const shut of [false, true]) {
    await sit("brolly");
    const card = await page.evaluate((shut) => {
      picnic.newGame({
        wave: shut ? 6 : 3,
        coins: 0,
        lost: 7,
        perks: {},
        started: true,
        tw: picnic.PLATES.map((_, i) => i < 2 && ["ketchup", 1]),
      });
      const { G } = picnic;
      picnic.startWave();
      for (let i = 0; i < 9000 && !G.over; i++) {
        if (shut) for (const b of G.bugs) b.cover = false;
        picnic.step(1 / 60);
      }
      return G.over;
    }, shut);
    await page.waitForSelector("#eMain");
    const text = await page.locator("#modal p").first().textContent();
    check(card && text.includes("ran off the umbrellas") !== shut, shut ? "umbrellas shut:" : "umbrellas open:", text);
    await page.waitForTimeout(400);
    await look(shut ? "lost, umbrellas shut" : "lost, umbrellas open");
  }

  await sit("four");
  await drag(await card("ketchup"), await plate(0));
  await drag(await card("ketchup"), await plate(1));
  check((await stands()) === "k1 - - - - -", "one of each, and there stand", await stands());
  await page.waitForTimeout(200);
  const word = await page.locator('[data-k="ketchup"] b').textContent();
  check(word === "1 of 1", "the card of a bottle that stands there says", word);
  await look("one of each");

  /* the wasps ate the cake: whoever has no ketchup on the cake stand is told to put one there */
  for (const up of ["", "popcorn", "ketchup"]) {
    await sit("stand");
    const text = await page.evaluate((up) => {
      const tw = picnic.PLATES.map((_, i) => (i === 0 && up ? [up, 1] : null));
      picnic.newGame({ wave: 3, coins: 0, lost: 7, perks: {}, started: true, tw });
      const { G } = picnic;
      picnic.startWave();
      G.by = { ant: 1, wasp: 8 };
      G.over = "lose";
      picnic.FX.lose();
      return G.over;
    }, up);
    await page.waitForSelector("#eMain");
    const says = await page.locator("#modal p").first().textContent();
    check(
      text &&
        says.includes("The wasps took 8 slices: a ketchup on the cake stand reaches them.") === (up !== "ketchup"),
      `the wasps, and on the cake stand ${up || "nobody"}:`,
      says,
    );
    await page.waitForTimeout(400);
    if (!up) await look("lost to the wasps");
  }

  await sit("stand");
  await drag(await card("ketchup"), await plate(0));
  await page.touchscreen.tap(...(await plate(0)));
  await page.touchscreen.tap(...(await plate(0)));
  check((await stands()) === "k2 - - - - - -", "on the cake stand after two taps:", await stands());
  await drag(await plate(0), await plate(1));
  await page.touchscreen.tap(...(await plate(1)));
  await drag(await plate(1), await plate(0));
  check((await stands()) === "- k3 - - - - -", "a big one on the cake stand:", await stands());
  await page.waitForTimeout(300);
  await look("too big");
};

/** Picnic Panic: whoever goes on squashing when a card comes by itself presses nothing on it, and one tap later on works at once. */
const squashingOn = async (page, check, look) => {
  await page.clock.install();
  await page.goto(`${origin}${SITE}picnic-panic/index.html`);
  await page.waitForFunction(() => window.picnic);
  await stopTime(page);
  const card = () =>
      page.evaluate(() =>
        document.getElementById("modal").hidden ? "" : document.querySelector("#modal h2").textContent,
      ),
    /* the fifth wave is kept, and then: the cake is gone, or the last bug of a wave or of the picnic */
    begin = (what) =>
      page.evaluate((what) => {
        if (!document.getElementById("modal").hidden) picnic.sit(picnic.T.id);
        const wave = what === "win" ? picnic.WAVES.length : 5;
        picnic.newGame({ wave, coins: 200, lost: 2, perks: {}, started: true, tw: picnic.PLATES.map(() => null) });
        const { G } = picnic;
        picnic.startWave();
        if (what === "lose") {
          G.over = "lose";
          picnic.FX.lose();
        } else {
          G.q = [];
          picnic.step(1 / 60);
        }
        return [G.over, G.hold, localStorage.picnicRun].join();
      }, what);
  for (const what of ["lose", "treat", "win"]) {
    const buttons = what === "treat" ? ".perk" : ".go";
    let n = 0;
    for (let i = 0; i <= n; i++) {
      const kept = await begin(what);
      for (let k = 0; k < 200 && !(await card()); k++) await page.clock.runFor(20);
      /* the card grows in the computer's own time, and the buttons are only in their places after that */
      await page.evaluate(() => {
        for (const a of document.getAnimations()) if (a.effect.getComputedTiming().endTime < Infinity) a.finish();
      });
      const title = await card(),
        spots = await page.evaluate(
          (which) =>
            [...document.querySelectorAll(`#modal ${which}`)].map((b) => {
              const r = b.getBoundingClientRect();
              return [r.x + r.width / 2, r.y + r.height / 2];
            }),
          buttons,
        ),
        run = () => page.evaluate(() => [picnic.G.over, picnic.G.hold, localStorage.picnicRun].join());
      n = spots.length - 1;
      check(title && n > 0, what, "brings no card with buttons");
      /* once every 0.4 s, always on the same spot */
      for (let t = 0; t < 1500; t += 400) {
        await page.touchscreen.tap(...spots[i]);
        await page.clock.runFor(400);
      }
      check(
        (await card()) === title && (await run()) === kept,
        `${what}, button ${i + 1}:`,
        "pressed while one is still squashing",
      );
      if (!i) await look(`${what}, still squashing`);
      await page.clock.runFor(900);
      if (!i) await look(`${what}, the card`);
      check((await card()) === title, `${what}: the card went away by itself`);
      await page.touchscreen.tap(...spots[i]);
      await page.clock.runFor(50);
      check((await card()) !== title, `${what}, button ${i + 1}: does nothing afterwards`);
    }
  }
};

/** Picnic Panic: whoever has the biggest bottles on every plate is not offered coins for the next try, because they can't help. */
const richEnough = async (page, check, look) => {
  const lose = async (lv, coins, empty) => {
    await page.goto(`${origin}${SITE}picnic-panic/index.html`);
    await page.waitForFunction(() => window.picnic);
    await page.evaluate(
      ([lv, coins, empty]) => {
        const tw = picnic.PLATES.map((_, i) =>
          i < empty ? null : [["ketchup", "popcorn", "slushie", "mustard"][i % 4], lv],
        );
        picnic.newGame({ wave: 25, coins, lost: 2, perks: {}, started: true, endless: true, tw });
        picnic.G.over = "lose";
        picnic.FX.lose();
      },
      [lv, coins, empty],
    );
    await page.waitForSelector("#eMain");
    await page.evaluate(() =>
      Promise.all(
        document
          .getElementById("modal")
          .getAnimations({ subtree: true })
          .map((a) => a.finished),
      ),
    );
    await look(`bottles at ${lv}, ${coins} coins, ${empty} empty`);
    return [await page.textContent("#eMain"), await page.textContent("#modal")];
  };
  for (const [lv, coins, empty, button, words] of [
    [5, 19737, 0, "Retry wave 25", "Drag a bottle down to sell it"],
    [5, 19737, 1, "Retry wave 25", "One plate is still empty."],
    [5, 19737, 2, "Retry wave 25", "2 plates are still empty."],
    [4, 100, 0, "Retry wave 25 with +1000 coins", ""],
  ]) {
    const [b, w] = await lose(lv, coins, empty);
    check(
      b === button && w.includes(words) && w.includes("more wouldn't help") === !!words,
      `bottles at ${lv}, ${coins} coins, ${empty} empty:`,
      b,
      w,
    );
  }
  /* and it goes on with what was there */
  await page.click("#eMain");
  check((await page.evaluate(() => picnic.G.coins)) === 1100, "the coins that were promised don't come");
};

/** Save the dog: "The ink pot is empty" can be read: it stays while the finger still moves, and when it lets go. */
const inkPot = async (page, check, look) => {
  await page.goto(`${origin}${SITE}save-the-dog/index.html`);
  await page.click("#skip");
  const tip = () => page.evaluate(() => document.getElementById("tip").textContent),
    DRAG = "Slide down here to throw the line away";
  for (const [id, words] of [
    ["roof-then-floor", "Empty for now. More ink is on its way."],
    ["first-shield", "The ink pot is empty."],
  ]) {
    await page.evaluate((id) => dogs.go(id), id);
    await page.waitForSelector("#cv:visible");
    const at = await page.evaluate(() => {
      const { OX, OY, S, roof } = dogs.view();
      return Array.from({ length: 60 }, (_, i) => [OX + (i % 2 ? 300 : 90) * S, OY + (roof - 420 - i) * S]);
    });
    await page.mouse.move(...at[0]);
    await page.mouse.down();
    await page.mouse.move(at[0][0] + 20, at[0][1]);
    check((await tip()) === DRAG, id, "while one draws it says", await tip());
    let n = 1;
    while (n < 50 && (await page.evaluate(() => dogs.sim.inkLeft)) > 0) await page.mouse.move(...at[n++], { steps: 3 });
    const empty = await tip();
    await page.mouse.move(...at[n], { steps: 3 });
    check(
      empty === words && (await tip()) === words,
      id,
      "the pot is empty, and it says",
      empty,
      "and then",
      await tip(),
    );
    await look(`empty ${id}`);
    await page.mouse.up();
    check((await tip()) === words, id, "the finger lets go, and it says", await tip());
    await page.waitForFunction((words) => document.getElementById("tip").textContent !== words, words);
  }
};
/** Save the dog: the bulb shows a line only when it can be drawn, says what one waits for, and whoever traces it at once wins. */
const bulbWaits = async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}save-the-dog/index.html`);
  await page.waitForFunction(() => window.dogs?.sim);
  const said = () => page.locator("#tip").textContent(),
    /* where the first green line runs on the screen, in steps of a sixtieth of a second */
    green = () =>
      page.evaluate(() => {
        const { OX, OY, S, roof } = dogs.view(),
          lines = dogs.green();
        return [lines.length, (lines[0] ?? []).map((p) => [OX + p.x * S, OY + (roof - p.y) * S])];
      }),
    tick = (n) =>
      page.evaluate((n) => {
        while (n--) dogs.tick(1 / 60);
      }, n);
  for (const [id, first, words] of [
    ["two-homes", 2, ""],
    ["second-door", 1, "Wait for more ink."],
    ["between-gusts", 1, "Wait until the fan rests."],
    ["three-drops", 1, "Wait for more ink."],
    ["dinner-time", 1, "Wait until they are all at the flower."],
    ["over-the-flowers", 1, "Wait until they are all at the flower."],
  ]) {
    await page.evaluate((id) => dogs.go(id), id);
    await tick(1);
    await page.click("#hint");
    await tick(1);
    const [n] = await green();
    check(n === first, id, "shows", n, "lines at first, not", first);
    check(
      (await said()).startsWith(n > 1 ? "Trace the green lines, one right" : "Trace the green line."),
      id,
      await said(),
    );
    await look(id);
    const heard = new Set();
    for (let i = 0; i < 200 && !(await page.evaluate(() => dogs.sim.finished)); i++) {
      const [, line] = await green();
      if (!line.length) {
        const was = heard.size;
        heard.add(await said());
        if (words && heard.size > was && !was) await look(`${id}, waits`);
        await tick(6);
        continue;
      }
      if (heard.size && !heard.has("now")) {
        heard.add("now");
        check((await said()) === "Now! Trace the green line.", id, "when the line is there:", await said());
        await look(`${id}, now`);
      }
      await page.mouse.move(...line[0]);
      await page.mouse.down();
      for (let k = 1; k < line.length; k++)
        for (let q = 1; q <= 6; q++) {
          await page.mouse.move(...[0, 1].map((o) => line[k - 1][o] + ((line[k][o] - line[k - 1][o]) * q) / 6));
          await tick(Math.ceil(30 / (line.length - 1) / 6));
        }
      await page.mouse.up();
      await tick(6);
    }
    check(!words || heard.has(words), id, "never says", words, [...heard].join(" | "));
    check(await page.evaluate(() => dogs.sim.outcome?.won), id, "is lost by tracing the bulb's lines");
  }
};

/** Save the dog: a loss with flowers says what was wrong with them: he was in the way, the flower was empty, or nobody could get to it. */
const flowerLosses = async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}save-the-dog/index.html`);
  await page.waitForFunction(() => window.dogs?.sim);
  const DOT = [
      [10, 560],
      [30, 560],
    ],
    HOLE = [
      [184, 172],
      [240, 172],
    ],
    ROOF = [
      [140, 170],
      [140, 214],
      [284, 214],
      [284, 172],
    ],
    lid = (x) => [
      [x - 54, 222],
      [x + 54, 222],
    ];
  /* what was drawn: one line, or a second one so many seconds after the first */
  for (const [what, id, lines, says] of [
    ["in the way", "sweet-tooth", [DOT], "He was in their way to the flower"],
    ["the small crowd shut in", "not-for-all", [lid(348)], "The flower was empty"],
    ["shut by the boulder", "keep-it-open", [DOT], "They had no way to the flower"],
    ["no lid", "dinner-time", [DOT], "The flower was empty"],
    ["the lid too early", "dinner-time", [DOT, [[50, 192], [174, 192], 1.5]], "They had no way to the flower"],
    /* he walks on, down into the pit with the flower */
    ["no bridge", "over-the-flowers", [DOT], "He walked down to the flower, and they were there"],
    /* a long straight roof: both its ends are far from him, and it was over him all the same */
    ["a long roof without feet", "buying-time", [HOLE, [[106, 214], [318, 214], 5.5]], "They found a gap. Close every side"], // prettier-ignore
    /* a good roof with feet, and the bees from below come up inside it. One without feet keeps nobody out, and he is in their way */
    ["a roof over the open hole", "buying-time", [DOT, [...ROOF, 5.5]], "They found a gap. Close every side"],
    ["no feet, and the hole open", "buying-time", [DOT, [[140, 214], [284, 214], 5.5]], "He was in their way to the flower"], // prettier-ignore
    /* the hole is shut, and that is no roof */
    ["only the hole", "buying-time", [HOLE], "The flower was empty"],
    /* here the first line counts, and it really fell in */
    ["a line in the water", "a-present", [DOT], "Your line fell in the water"],
    /* a road that slips off falls past him, where nobody may draw: that was never a roof */
    ["a road too short", "boulder-lid", [[[86, 262], [150, 232]]], "Your line fell in the water"], // prettier-ignore
    /* the flower is empty and the hole shut: then it was the roof. A flat one lies on their heads and never kept anybody out */
    ["a roof without feet", "buying-time", [HOLE, [[150, 212], [274, 212], 5.5]], "They found a gap. Close every side"],
  ]) {
    await page.evaluate((id) => dogs.go(id), id);
    await page.evaluate(() => dogs.tick(1 / 60));
    await page.evaluate((lines) => {
      for (const line of lines) {
        const [a, ...more] = line.filter(Array.isArray),
          late = line.find(Number.isFinite) ?? 0;
        for (let i = 0; i < late * 60; i++) dogs.tick(1 / 60);
        dogs.sim.begin({ x: a[0], y: a[1] });
        for (const [x, y] of more) dogs.sim.extend({ x, y });
        dogs.sim.end();
      }
      for (let i = 0; i < 2400 && document.getElementById("card").hidden !== false; i++) dogs.tick(1 / 60);
    }, lines);
    const card = await page.locator("#card").textContent();
    check(card.includes(says), `${what}: the card says`, card);
    await look(what);
  }
  /* with a finger: the roof a moment too early. The pot runs dry in the middle of the line */
  await page.evaluate(() => dogs.go("buying-time"));
  await page.evaluate(() => dogs.tick(1 / 60));
  const stroke = async (...line) => {
    const at = await page.evaluate((line) => {
      const { OX, OY, S, roof } = dogs.view();
      return line.map(([x, y]) => [OX + x * S, OY + (roof - y) * S]);
    }, line);
    await page.mouse.move(...at[0]);
    await page.mouse.down();
    for (const p of at.slice(1)) await page.mouse.move(...p, { steps: 8 });
    await page.mouse.up();
  };
  await stroke(...HOLE);
  await page.evaluate(() => {
    for (let i = 0; i < 120; i++) dogs.tick(1 / 60);
  });
  await stroke(...ROOF);
  await page.evaluate(() => {
    for (let i = 0; i < 2400 && document.getElementById("card").hidden !== false; i++) dogs.tick(1 / 60);
  });
  const early = await page.locator("#card").textContent();
  check(early.includes("The pot was empty before your line was done"), "the roof too early: the card says", early);
  await look("the roof too early");
};

/** A finger pushes a piece a little bit to the side: it stays in its row, and doesn't jump to where it would be seen best. */
const PUSHED = {
  "gears-at-the-gate": () => {
    const off = [],
      cv = document.getElementById("cv"),
      to = (type, clientX, clientY) =>
        cv.dispatchEvent(
          new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "touch", clientX, clientY }),
        );
    for (const { id, key } of gears.levels.slice(0, 6))
      for (const { kind, at } of (gears.start(id, true), gears.spots(key))) {
        gears.mine = [{ kind, at }];
        const [x, y] = gears.at(at);
        to("pointerdown", x, y);
        to("pointermove", x + 10, y);
        to("pointerup", x + 10, y);
        if (gears.mine[0]?.at !== at) off.push(`${id}: ${kind} from ${at} to ${gears.mine[0]?.at}`);
      }
    return off;
  },
  "everything-fits": () => {
    const off = [],
      cv = document.getElementById("cv"),
      to = (type, clientX, clientY) =>
        cv.dispatchEvent(
          new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "touch", clientX, clientY }),
        );
    cv.setPointerCapture = () => {};
    for (const { id } of flat.homes.slice(0, 6)) {
      flat.start(id);
      const { f } = flat;
      f.keys[0].forEach((s, i) => {
        flat.trial(i, s);
        for (let n = 0; n < 40; n++) flat.tick(0.05);
        const [x, y, k] = flat.at(i),
          was = JSON.stringify(flat.spots[i]);
        /* a square that is in it, next to the middle */
        let at = null;
        for (let v = -2; v <= 2 && !at; v += 0.5)
          for (let u = -2; u <= 2 && !at; u += 0.5) {
            to("pointerdown", x + u * k, y + v * k);
            to("pointermove", x + u * k + 10, y + v * k);
            if (!flat.spots[i]) at = [x + u * k + 10, y + v * k];
            else to("pointercancel", x, y);
          }
        to("pointerup", ...at);
        if (JSON.stringify(flat.spots[i]) !== was) off.push(`${id}: ${was} to ${JSON.stringify(flat.spots[i])}`);
        flat.put(i, null);
      });
    }
    return off;
  },
  "the-mending-shop": () => {
    const off = [],
      seen = {};
    for (const { id } of mend.things) {
      mend.start(id);
      const { bench } = mend,
        kind = bench.spots ? "glass" : bench.at ? "engine" : "";
      if (!kind || (seen[kind] = (seen[kind] ?? 0) + 1) > 3) continue;
      const lie = () => JSON.stringify(bench.spots?.() ?? bench.at());
      for (let n = 0; n < 60; n++) {
        const q = bench.next();
        if (!q) break;
        const was = lie();
        bench.down(...q.from, false);
        if (!q.taps) bench.move(...q.to);
        bench.up(false);
        if (bench.end() >= 0) break;
        for (let i = 0; i < 20; i++) mend.tick(0.05);
        const now = lie();
        if (q.taps || was === now) continue;
        bench.down(...q.to, true);
        bench.move(q.to[0] + 10, q.to[1]);
        bench.up(false);
        if (lie() !== now) off.push(`${id}: ${now} to ${lie()}`);
        for (let i = 0; i < 20; i++) mend.tick(0.05);
      }
    }
    if (!seen.glass || !seen.engine) off.push(`not tried: ${JSON.stringify(seen)}`);
    return off;
  },
};
const pushedAside = (game) => async (page, check, look) => {
  const key = saves.keys[game],
    name = { "gears-at-the-gate": "gears", "everything-fits": "flat", "the-mending-shop": "mend" }[game];
  await page.addInitScript((key) => {
    window.requestAnimationFrame = () => 1;
    localStorage[key] = JSON.stringify({ done: {}, seen: true });
  }, key);
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.waitForFunction((name) => window[name]?.mode === "menu", name, { polling: 50 });
  const off = await page.evaluate(PUSHED[game]);
  check(
    !off.length,
    `${off.length} pieces lie somewhere else after a little push to the side`,
    off.slice(0, 4).join("; "),
  );
  await look("pushed");
};

/** Drive the digger: when the lamp goes out the find lies somewhere else, and the mark, the words and the card at the door know it. */
const whereItLies = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.digger = JSON.stringify({ done: {}, finds: {}, best: {}, seen: true });
  });
  await page.goto(`${origin}${SITE}drive-the-digger/index.html`);
  await page.waitForFunction(() => window.digger?.mode === "menu");
  /* on the bed or not, and then no light any more */
  const dark = (id, find) =>
      page.evaluate(
        ([id, find]) => {
          digger.start(id);
          const { s, m } = digger,
            wide = s.cells.length / m.h,
            at = s.cells.indexOf(12);
          if (find) s.cells[at] = 0;
          Object.assign(s, { mode: "down", find, x: wide / 2, y: m.h * 0.3, lamp: 0.001 });
          for (let i = 0; i < 20 && s.mode === "down"; i++) digger.tick(0.02);
          const bar = document.getElementById("deep").getBoundingClientRect(),
            it = document.getElementById("it");
          return {
            mode: s.mode,
            seen: !it.hidden,
            row: Math.round((parseFloat(it.style.top) / 100) * m.h),
            lies: find ? Math.floor(s.y) : Math.floor(at / wide),
            tall: bar.height > 0,
            said: document.getElementById("say").textContent,
          };
        },
        [id, find],
      ),
    ids = await page.evaluate(() => digger.plans.map((p) => p.id));
  for (const id of ids) {
    const q = await dark(id, 1);
    check(q.mode === "dark" && q.seen && q.tall && q.row === q.lies, id, "the find lies elsewhere:", JSON.stringify(q));
    check(q.said.includes("The find stays here"), id, "says", q.said);
    if (id === ids[0] || id === ids[12]) await look(`${id}, dark`);
  }
  const q = await dark(ids[3], 0);
  check(q.row === q.lies && q.said.includes("the load is gone"), "without the find on the bed:", JSON.stringify(q));
  /* through the door with the find on the bed */
  await page.evaluate((id) => {
    digger.start(id);
    digger.s.cells[digger.s.cells.indexOf(12)] = 0;
    digger.s.find = 1;
  }, ids[0]);
  await page.evaluate(`(${DAILY["drive-the-digger"]})()`);
  await page.evaluate(() => {
    for (let i = 0; i < 200 && digger.mode === "play"; i++) digger.tick(0.05);
  });
  const said = await page.locator("#card .got").textContent();
  check(said.includes("The find has to go up to the crusher first"), "the card at the door says", said);
  await look("the door");
};

/** Drive the digger: the mines with powder. Somebody lights a barrel with a finger and gets away, or doesn't, or blows up the gems around it. */
const powderBarrels = async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}drive-the-digger/index.html`);
  await page.waitForFunction(() => window.digger?.plans);
  await page.evaluate(() => {
    const ids = digger.plans.slice(0, 24).map((p) => p.id),
      all = (n) => Object.fromEntries(ids.map((id) => [id, n]));
    localStorage.digger = JSON.stringify({ done: all(2), finds: all(1), best: {}, seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.digger?.mode === "menu");
  const total = await page.innerText("#total");
  check(/^6 new mines are waiting!\s+72 of 90 stars$/.test(total), "the menu says", total);
  await look("new mines");
  /* a shaft down to just above the first barrel, and the digger in it with some gold */
  const above = (id) =>
      page.evaluate((id) => {
        digger.start(id);
        const { s, m } = digger,
          i = s.cells.indexOf(14),
          [x, y] = [i % 36, Math.floor(i / 36)];
        for (let b = 12; b < y - 8; b++) s.cells.fill(0, b * 36 + x - 3, b * 36 + x + 4);
        Object.assign(s, { x: x + 0.5, y: y - 10, a: Math.PI / 2, mode: "down", lamp: m.lamp });
        /* the motor for the clay above it */
        s.have.motor = 1;
        s.load[6] = 20;
        digger.tick(0.02);
      }, id),
    ticks = (n) =>
      page.evaluate((n) => {
        for (let i = 0; i < n; i++) digger.tick(1 / 60);
      }, n),
    now = () =>
      page.evaluate(() => ({
        mode: digger.s.mode,
        burning: digger.s.fuses.length,
        left: digger.s.cells.filter((c) => c === 14).length,
        said: document.getElementById("say").textContent,
      })),
    { width, height } = page.viewportSize(),
    /* pushes down until it burns, and then up, or not */
    light = async (away) => {
      await page.mouse.move(width / 2, height * 0.6);
      await page.mouse.down();
      await page.mouse.move(width / 2, height * 0.6 + 90, { steps: 3 });
      for (let n = 0; n < 60 && !(await now()).burning; n++) await ticks(6);
      const lit = await now();
      if (away) await page.mouse.move(width / 2, height * 0.6 - 90, { steps: 3 });
      await ticks(60);
      await look(away ? "it burns, and away" : "it burns, and nobody goes");
      for (let n = 0; n < 80 && (await now()).burning; n++) await ticks(6);
      await page.mouse.up();
      return [lit, await now()];
    };
  await above("i1");
  const [lit, hole] = await light(true);
  check(lit.burning === 1 && lit.said.includes("It burns! Away from it"), "a burning barrel says", JSON.stringify(lit));
  check(hole.mode !== "dark" && !hole.left && hole.said === "Bang! Now there is a way.", "away:", JSON.stringify(hole));
  await look("the way through grey stone");
  await above("i1");
  const [, near] = await light(false);
  check(near.mode === "dark" && near.said.startsWith("You were too near!"), "too near:", JSON.stringify(near));
  await look("too near");
  /* the first of a whole row: the others go off after it, and the words about it stay */
  await above("j1");
  const [, row] = await light(false);
  check(!row.left && row.said.startsWith("You were too near!"), "too near to a row:", JSON.stringify(row));
  /* the same from a safe place: the picture goes along with the bangs, and the digger stays in it */
  await above("j1");
  const seen = await page.evaluate(() => {
    const { s, view: v } = digger,
      barrels = () => [...s.cells].flatMap((c, i) => (c === 14 ? [Math.floor(i / 36)] : [])),
      inside = (y, room) => y > v.y + room && y < v.y + (v.h * v.dpr) / v.px - room;
    let before = barrels(),
      lost = 0,
      shown = 0;
    const all = before.length;
    s.fuses.push({ i: s.cells.indexOf(14), t: 0.5 });
    for (let n = 0; n < 480; n++) {
      digger.tick(1 / 60);
      const left = barrels();
      for (const y of before.filter((y) => !left.includes(y))) if (inside(y, 0)) shown++;
      before = left;
      if (!inside(s.y, 5)) lost++;
    }
    return { all, shown, lost, left: before.length, mode: s.mode, back: inside(s.y, 4) };
  });
  check(!seen.left && !seen.lost && seen.back && seen.mode === "down", "a row goes off:", JSON.stringify(seen));
  check(seen.shown >= 7, "most of the bangs are out of the picture:", JSON.stringify(seen));
  await above("i2");
  const [, gems] = await light(true);
  check(/^Bang! Gold and gems for \d+ coins went up with it/.test(gems.said), "the gems:", JSON.stringify(gems));
  for (const id of ["i3", "j1", "j2", "j3"]) {
    await above(id);
    await look(`mine ${id}`);
  }
  /* what the pause says about it, and only here */
  for (const [id, says] of [
    ["i1", true],
    ["a1", false],
  ]) {
    await page.evaluate((id) => digger.start(id), id);
    await page.click("#home");
    check((await page.textContent("#card")).includes("powder barrel") === says, id, "the pause about powder");
    if (says) await look("pause");
  }
  /* the last mine ends the story */
  await page.evaluate(() => {
    const done = Object.fromEntries(digger.plans.slice(0, 29).map((p) => [p.id, 1]));
    localStorage.digger = JSON.stringify({ done, finds: {}, best: {}, seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.digger?.mode === "menu");
  await page.evaluate(() => digger.start("j3"));
  await page.evaluate(`(${DAILY["drive-the-digger"]})()`);
  await page.evaluate(() => {
    for (let i = 0; i < 200 && digger.mode === "play"; i++) digger.tick(0.05);
  });
  check((await page.textContent("#card")).includes("Thirty doors"), "the end:", await page.textContent("#card"));
  await look("the end");
};

/** Drive the digger: everything spent on blades, and the rest of the mine doesn't pay for the motor. The game says so once, and lets go. */
const noWayDown = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.digger = JSON.stringify({ done: { a1: 1 }, finds: {}, best: {}, seen: true });
  });
  await page.goto(`${origin}${SITE}drive-the-digger/index.html`);
  await page.waitForFunction(() => window.digger?.mode === "menu");
  const title = () => page.evaluate(() => document.querySelector("#card:not([hidden]) h2")?.textContent ?? ""),
    ticks = () => page.evaluate(() => [...Array(30)].forEach(() => digger.tick(0.05))),
    /* the card takes taps again */
    ready = () => page.waitForFunction(() => document.activeElement?.id === "ag", null, { polling: 50 }),
    /* all the soil above the clay is dug up and sold */
    begin = (money) =>
      page.evaluate((money) => {
        digger.start(digger.plans[1].id);
        const { s, m } = digger,
          wide = s.cells.length / m.h;
        for (let i = 12 * wide; i < 36 * wide; i++) if (s.cells[i] !== 4 && s.cells[i] !== 12) s.cells[i] = 0;
        s.money = money;
        digger.tick(0.05);
      }, money);
  await begin(260 + 900 + 13);
  await ticks();
  check((await title()) === "", "it is said before anything is bought:", await title());
  await page.click("#b-blade");
  await ticks();
  check((await title()) === "", "one blade is fine:", await title());
  await page.click("#b-blade");
  await ticks();
  check((await title()) === "Not enough left", "after the second blade:", await title());
  check(await page.evaluate(() => document.getElementById("say").hidden), "a tip lies on the card");
  await ready();
  await look("not enough left");
  /* who stays is left alone */
  await page.click("#on");
  await page.evaluate(() => {
    const s = digger.s;
    for (let n = 0; n < 2; n++) {
      Object.assign(s, { mode: "down", y: 12 });
      s.cells.fill(0, 11 * 36, 16 * 36);
      s.a = -Math.PI / 2;
      s.v = 9;
      for (let i = 0; i < 40; i++) {
        if (s.mode === "down") s.y -= 0.1;
        digger.tick(0.05);
      }
    }
  });
  check((await page.evaluate(() => digger.s.mode)) === "home", "the digger didn't come home");
  check((await title()) === "", "it is said twice");
  /* and with the motor first nothing is said */
  await begin(320 + 13);
  await page.click("#b-motor");
  await ticks();
  check((await title()) === "", "after the motor:", await title());
  /* a new try is a new mine */
  await begin(260 + 900 + 13);
  for (let i = 0; i < 2; i++) await page.click("#b-blade");
  await ticks();
  await ready();
  await page.click("#ag");
  check(
    await page.evaluate(() => digger.mode === "play" && digger.s.money === 0 && digger.s.have.blade === 0),
    "Start again doesn't start again",
  );
};

/** Bring the sheep home: gates tapped while everybody runs open one after the other, and the black sheep can be seen slipping through. */
const tapAhead = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.setItem("sheep", JSON.stringify({ done: { a1: 2 }, seen: true, today: { day: 0, row: 0 } }));
  });
  await page.goto(`${origin}${SITE}bring-the-sheep-home/index.html`);
  await page.waitForSelector("#today:visible");
  const start = (id) => page.evaluate((id) => (herd.start(id), herd.tick(0.02)), id),
    tap = async (...gates) => {
      for (const i of gates) await page.touchscreen.tap(...(await page.evaluate((i) => herd.gate(i), i)));
      return page.evaluate(() => (herd.tick(0.02), herd.queue.join()));
    },
    said = () => page.locator("#say").textContent();
  await start("b3");
  check((await tap(2, 3, 4, 6)) === "3,4,6", "three gates tapped during one run, and these wait:", await tap());
  check((await said()).includes("One after the other"), "a waiting gate says", await said());
  await look("three wait");
  check((await tap(4)) === "3,6", "a second tap doesn't take a gate back, these wait:", await tap());
  await page.click("#back");
  const now = await page.evaluate(() => [herd.queue.length, herd.s.open.some(Boolean), herd.running]);
  check(now.join() === "0,false,false", "one step back leaves", now.join());
  await tap(2, 3, 4);
  await start("b3");
  check((await tap()) === "", "starting again leaves gates waiting");
  await tap(2);
  await page.keyboard.press("4");
  check((await tap()) === "3", "the key 4 lets another gate wait:", await tap());
  await tap(4, 6);
  const home = await page.evaluate(() => {
    for (let n = 0; n < 400 && herd.mode === "play"; n++) herd.tick(0.05);
    return [herd.s.home, herd.s.open.map((q, i) => (q ? i : "")).join("")];
  });
  check(home[0], "tapped ahead in the right order, and nobody is home. Open:", home[1]);
  /* the black sheep and the herd have to get through the same grey gate */
  await start("f4");
  check((await said()).includes("slip in with them"), "before field 29 it says", await said());
  const seen = await page.evaluate(() => {
    const tap = (i) => {
      const [clientX, clientY] = herd.gate(i);
      document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
    };
    while (herd.f.gates[herd.best()[0]].kind !== "f") {
      tap(herd.best()[0]);
      for (let n = 0; n < 900 && herd.running; n++) herd.tick(0.1);
    }
    const last = herd.best()[0];
    tap(last);
    /* until the black sheep is in the open gate, or past it */
    const black = herd.s.beasts.find((b) => b.who === "black"),
      from = black.at;
    for (let n = 0; n < 900 && herd.running && black.at === from; n++) herd.tick(0.02);
    return [herd.s.open[last], herd.f.gates[last].kind];
  });
  check(seen.join() === "1,f", "while the black sheep slips through, the grey gate is", seen.join());
  await look("slips through");
};

/* ---------- the place of the day, begun before midnight and won after it ---------- */
/** How each game is won here: with the rules' own words where that is quick, without waiting for the pictures. */
/** Small fish, big sea: the card after a loss says what it was, and how big one was. */
const whatItWas = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.fish = JSON.stringify({ done: {}, whole: {}, pearl: {}, seen: true });
  });
  await page.goto(`${origin}${SITE}small-fish-big-sea/index.html`);
  await page.waitForFunction(() => window.reef?.mode === "menu", null, { polling: 50 });
  /* with one heart left, right at whatever it is */
  const lose = (by, bigger) =>
    page.evaluate(
      ([by, bigger]) => {
        for (const id of reef.ids) {
          reef.start(id);
          /* the sea stands still until one moves */
          reef.pull = [0.1, 0];
          const { s } = reef,
            foe = s.plan.hunters.A;
          for (let n = 0; n < 400 && s.hearts && !s.over; n++) {
            const f = s.fish.find((f) => f.kind === (by === "bite" ? "hunter" : "jelly")),
              net = s.plan.nets?.[0];
            if (by === "net" ? !net : !f) break;
            Object.assign(s, { hearts: 1, safe: 0, size: by === "bite" ? 1 : foe + bigger });
            if (by === "net") Object.assign(s, { x: net[0] + (n % 40) / 4, y: (net[2] + net[3]) / 2 });
            else Object.assign(s, { x: f.x, y: f.y });
            reef.tick(0.02);
          }
          if (s.over !== "lost") continue;
          for (let n = 0; n < 200 && document.getElementById("card").hidden; n++) reef.tick(0.05);
          return document.getElementById("card").textContent;
        }
        return "never lost";
      },
      [by, bigger],
    );
  for (const [by, bigger, title, size] of [
    ["bite", 0, "Spat out for good", ""],
    ["sting", 0, "One sting too many", "almost bigger than"],
    ["sting", 1, "One sting too many", "already!"],
    ["net", 1, "Caught in the net", "already!"],
  ]) {
    const says = await lose(by, bigger);
    check(says.includes(title), `lost by a ${by}, and the card says`, says);
    check(says.includes(size), `${bigger ? "bigger than" : "as big as"} the big one, and the card says`, says);
    await look(`lost by a ${by} ${bigger}`);
  }
  /* a sting first, which is no bite, and then five bites, each with the sentence that is for it */
  const after = await page.evaluate(() => {
    const id = reef.ids.find((id) => {
        reef.start(id);
        const kinds = reef.s.fish.map((f) => f.kind);
        return kinds.includes("hunter") && kinds.includes("jelly");
      }),
      says = [];
    for (const kind of ["jelly", "hunter", "hunter", "hunter", "hunter", "hunter"]) {
      const { s } = reef,
        before = s.bites;
      for (let n = 0; n < 400 && s.bites === before; n++) {
        const f = s.fish.find((f) => f.kind === kind);
        reef.pull = [0.1, 0];
        Object.assign(s, { hearts: 9, safe: 0, size: 1, x: f.x, y: f.y });
        reef.tick(0.02);
      }
      says.push(document.getElementById("say").textContent);
    }
    return [id, ...says];
  });
  check(
    after[2]?.startsWith("Bleh!") &&
      [3, 5, 6].every((n) => after[n].startsWith("Spat out again.")) &&
      after[4].endsWith("the third time."),
    "a sting and five bites say",
    JSON.stringify(after),
  );
  /* beside the hearts there is little room for a name */
  const cut = await page.evaluate(() =>
    reef.ids.filter((id) => {
      reef.start(id);
      const { scrollWidth, clientWidth } = document.getElementById("name");
      return !clientWidth || scrollWidth > clientWidth;
    }),
  );
  check(!cut.length, "the name at the top is cut off in", cut.join());
};
/** Small fish, big sea: somebody who had finished it finds more seas, and the octopus makes it dark. */
const blackInk = async (page, check, look) => {
  await page.goto(`${origin}${SITE}small-fish-big-sea/index.html`);
  await page.waitForFunction(() => window.reef?.mode);
  await page.evaluate(() => {
    const done = Object.fromEntries(reef.ids.slice(0, 25).map((id) => [id, 2]));
    localStorage.fish = JSON.stringify({ done, whole: {}, pearl: {}, seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.reef?.mode === "menu");
  const total = await page.textContent("#total");
  check(total === "10 new seas are waiting!25 of 35 seas", "the menu says", total);
  check((await page.textContent("#go")) === "Sea 26", "the next sea isn't the first new one");
  await look("new seas");
  await page.click("#go");
  const met = await page.evaluate(() => {
    const { s } = reef,
      o = s.fish.find((f) => f.kind === "octopus");
    /* nobody else near, and then right beside him */
    Object.assign(s, { x: o.x - 1, y: o.y, safe: 0 });
    reef.pull = [0.01, 0];
    for (let n = 0; n < 12; n++) reef.tick(0.05);
    return { ink: s.ink.length, hidden: s.hidden, says: document.getElementById("say").textContent };
  });
  check(met.ink === 1 && met.hidden && met.says.startsWith("Dark!"), "beside the octopus", JSON.stringify(met));
  await look("in the ink");
  const rules = await page.evaluate(() => (goBack(), document.getElementById("card").textContent));
  check(rules.includes("Nobody sees you in his ink"), "the rules say nothing about the octopus", rules);
  /* the card comes in from above */
  const still = () => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect.getTiming().iterations === Infinity)); // prettier-ignore
  await still();
  const fits = () =>
    page.evaluate(() => {
      const c = document.getElementById("card"),
        b = c.getBoundingClientRect();
      return b.top >= 0 && b.bottom <= innerHeight && c.scrollWidth <= c.clientWidth;
    });
  check(await fits(), "the rules leave the screen");
  await look("the rules with an octopus");
  /* somebody was after you before it got dark. Whoever waits in the ink is bitten there, and hears why, also on the card at the end */
  for (const [hearts, mood] of [
    [3, "hunt"],
    [1, "hunt"],
    [3, "calm"],
    [1, "calm"],
  ]) {
    const sought = mood === "hunt";
    const bitten = await page.evaluate(
      ([hearts, mood]) => {
        reef.start(reef.ids[25]);
        const { s } = reef,
          o = s.fish.find((f) => f.kind === "octopus"),
          h = s.fish.find((f) => f.kind === "hunter");
        Object.assign(s, { x: o.x, y: o.y, safe: 0, hearts });
        reef.pull = [0.01, 0];
        reef.tick(0.05);
        Object.assign(h, { x: o.x + 1.6, y: o.y, a: Math.PI, mood, t: 7, tx: o.x, ty: o.y });
        /* on a round that leads through the cloud */
        if (mood === "calm")
          h.ends = [
            [o.x, o.y],
            [o.x, o.y],
          ];
        for (let n = 0; n < 60 && s.hearts === hearts; n++) reef.tick(0.05);
        const says = document.getElementById("say").textContent;
        for (let n = 0; n < 80 && s.over; n++) reef.tick(0.05);
        return { left: s.hearts, ink: s.ink.length, says, card: document.getElementById("card").textContent };
      },
      [hearts, mood],
    );
    check(bitten.left === hearts - 1 && bitten.ink, "nobody comes into the ink", JSON.stringify(bitten));
    check(
      hearts > 1
        ? bitten.says.startsWith(sought ? "They came to look where they saw you last." : "Nobody saw you in there, but")
        : bitten.card.includes(sought ? "and you were still there" : "but somebody bumped into you"),
      "bitten in the ink, and it says",
      JSON.stringify(bitten),
    );
    if (hearts === 1) await still();
    check(hearts > 1 || (await fits()), "the card at the end leaves the screen");
    await look(`${hearts > 1 ? "bitten" : "lost"} in the ink${sought ? "" : " by chance"}`);
  }
  /* every new sea, as it begins */
  for (const i of [26, 27, 28, 29, 30, 31, 32, 33, 34]) {
    await page.evaluate((i) => {
      reef.start(reef.ids[i]);
      reef.pull = [0.01, 0];
      for (let n = 0; n < 4; n++) reef.tick(0.05);
    }, i);
    await look(`sea ${i + 1}`);
  }
};
/** Bring the sheep home: "the last field" is said once, and the pause card says who wants the driest clover. */
const lastField = async (page, check, look) => {
  await page.goto(`${origin}${SITE}bring-the-sheep-home/index.html`);
  await page.waitForFunction(() => window.herd?.mode);
  const win = (open) =>
    page.evaluate((open) => {
      herd.save.done = Object.fromEntries(herd.ids.slice(open).map((id) => [id, 1]));
      herd.start(herd.ids[0]);
      for (const i of herd.best()) {
        herd.open(i);
        for (let n = 0; n < 900 && herd.running; n++) herd.tick(0.1);
      }
      for (let n = 0; n < 60; n++) herd.tick(0.1);
      return document.getElementById("card").textContent;
    }, open);
  const last = await win(1);
  check(last.includes("That was the last field"), "the last field is won, and nobody says so", last);
  const again = await win(0);
  check(again.includes("Everybody is home"), "won once more, and there is no card", again);
  check(
    !again.includes("That was the last field"),
    "all were won before, and it says again that this was the last one",
  );
  await look("won once more");
  const rules = await page.evaluate(() => {
    herd.start(herd.ids.find((id) => (herd.start(id), herd.f.black !== undefined)));
    goBack();
    return document.getElementById("card").textContent;
  });
  check(rules.includes("The black sheep wants"), "nobody says who wants the driest clover", rules);
  await look("the rules with a black sheep");
};
const DAILY = {
  "bring-the-sheep-home": () => {
    for (const i of herd.best()) {
      const [clientX, clientY] = herd.gate(i);
      document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
      for (let n = 0; n < 900 && herd.running; n++) herd.tick(0.1);
    }
  },
  "drive-the-digger": () => {
    const s = digger.s,
      door = s.cells.indexOf(11),
      wide = s.cells.length / digger.m.h;
    s.mode = "down";
    s.cells.fill(0, 0, door - (door % wide));
    s.x = (door % wide) + 1;
    s.y = Math.floor(door / wide) - 2;
    dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    for (let n = 0; n < 200 && s.mode !== "done"; n++) digger.tick(0.05);
  },
  "escape-the-zombies": () => {
    if (zombies.mode === "info") document.getElementById("ok").click();
    zombies.hint();
    for (let n = 0; n < 900 && !zombies.way.length; n++) zombies.tick(0.001);
    for (const m of [...zombies.way]) zombies.act(m);
  },
  "everything-fits": () => flat.f.keys[0].forEach((s, i) => flat.put(i, s)),
  "fins-or-shoes": () => {
    for (const b of document.querySelectorAll("#shelf button")) if (document.getElementById("off").disabled) b.click();
    document.getElementById("off").click();
    for (let n = 0; n < 900 && fins.mode !== "over"; n++) fins.tick(0.5);
  },
  "from-nobody-to-boss": () => {
    for (const i of boss.solve(true).way) {
      boss.act(i);
      for (let n = 0; boss.busy && n < 900; n++) boss.tick(0.05);
    }
  },
  "small-fish-big-sea": () => {
    const s = reef.s,
      boss = s.fish.find((f) => f.boss);
    s.size = 6;
    boss.x = s.x;
    boss.y = s.y;
    reef.pull = [0.01, 0];
  },
  "something-is-wrong": () => {
    for (let n = 0; n < 20; n++) wrong.tick(0.1);
    /* one wrong thing is enough here, the first that is in this room */
    const f = wrong.pic.wrong.find((q) => q.at.some((p) => p.room === wrong.at)),
      [x, y, w, h] = f.at.find((p) => p.room === wrong.at).box,
      [a, b] = wrong.xy(x + w / 2, y + h / 2);
    wrong.pic.wrong.splice(0, 99, f);
    document.getElementById("cv").dispatchEvent(new PointerEvent("pointerdown", { clientX: a, clientY: b }));
  },
  "the-mending-shop": () => {
    for (let n = 0; n < 400 && mend.mode === "play"; n++) {
      const q = mend.bench.next();
      if (q) {
        for (let t = 0; t < Math.max(1, q.taps); t++) {
          mend.bench.down(...q.from, false);
          if (!q.taps) mend.bench.move(...q.to);
          mend.bench.up(false);
        }
      }
      mend.tick(0.3);
    }
  },
  "the-old-house": () => {
    const press = (id) => {
      const [clientX, clientY] = attic.at(id);
      document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
      attic.tick(1);
    };
    for (let n = 0; n < 40 && attic.todo.length; n++) press(attic.todo[0].split(":")[0]);
    document.getElementById("say").click();
    for (const [gap, is] of Object.entries(attic.c.answer)) {
      document.querySelector(`#card [data-gap="${gap}"]`).click();
      document.querySelector(`#card [data-pick="${is}"]`).click();
    }
    document.getElementById("ok").click();
  },
  "the-sushi-belt": () => {
    for (const r of belt.way()) {
      belt.tap(r);
      for (let n = 0; belt.busy && n < 300; n++) belt.tick(0.2, false);
    }
  },
  "three-tools": () => {
    for (const h of house.solve().way) {
      house.doit(h);
      for (let n = 0; house.busy && n < 100; n++) house.tick(0.1);
    }
  },
  "under-the-sand": () => {
    sand.world.over = "won";
    sand.world.events.push({ is: "won" });
    sand.walk(0, 1);
  },
  "whole-cakes-only": () => {
    cakes.state.over = "done";
  },
};
/** What each of them is called in the page. */
const HANDLE = {
  "bring-the-sheep-home": "herd",
  "drive-the-digger": "digger",
  "escape-the-zombies": "zombies",
  "everything-fits": "flat",
  "fins-or-shoes": "fins",
  "from-nobody-to-boss": "boss",
  "small-fish-big-sea": "reef",
  "something-is-wrong": "wrong",
  "the-mending-shop": "mend",
  "the-old-house": "attic",
  "the-sushi-belt": "belt",
  "three-tools": "house",
  "under-the-sand": "sand",
  "whole-cakes-only": "cakes",
};
/** Escape the zombies: the floor of the day, left in the middle, is as it was on coming back. Somebody who finished everything long ago. */
const floorOfTheDay = async (page, check, look) => {
  const old = { done: { first: 3, second: 1 }, known: ["zombie", "bite"], seen: true };
  await page.addInitScript((old) => {
    if (!localStorage.zombies) localStorage.zombies = JSON.stringify(old);
  }, old);
  const open = async () => {
      await page.goto(`${origin}${SITE}escape-the-zombies/index.html`);
      await page.waitForSelector("#today:visible");
    },
    line = () => page.locator("#day").textContent(),
    saved = () => page.evaluate(() => JSON.parse(localStorage.zombies)),
    /* everything that makes a position */
    stand = () =>
      page.evaluate(() => {
        const { me, hand, friend, zombies: z, items, boxes, steps } = zombies.state;
        return JSON.stringify([zombies.day, me, hand, friend, z, [...items], [...boxes], steps]);
      });
  await open();
  check((await line()) === "A hard one, the same for everybody", "before the first one the button says", await line());
  await look("the button");
  await page.click("#today");
  /* what is on it and was never met is explained first */
  const fresh = await page.locator("#card .new").count();
  if (fresh) {
    await look("what is new on it");
    await page.click("#ok");
  }
  check((await page.textContent("#name")) === "Floor of the day", "it is called", await page.textContent("#name"));
  await page.waitForTimeout(400);
  await look("the floor");
  const before = await stand();
  await page.evaluate(() => {
    zombies.hint();
    for (let n = 0; n < 900 && !zombies.way.length; n++) zombies.tick(0.001);
    for (const m of zombies.way.slice(0, 5)) zombies.act(m);
  });
  const middle = await stand();
  check(middle !== before, "five steps lead nowhere");
  /* away, as when the phone closes the page */
  await open();
  check((await line()) === "Go on where you were", "left in the middle, the button says", await line());
  await page.click("#today");
  check((await stand()) === middle, "back again it is", await stand(), "not", middle);
  check((await page.evaluate(() => zombies.mode)) === "play", "the cards come a second time");
  /* every step back is still there, and starting over forgets them */
  await page.click("#back");
  check((await page.evaluate(() => zombies.state.steps)) === 4, "a step back after coming back");
  await page.click("#again");
  check((await stand()) === before, "starting over begins at", await stand());
  check((await saved()).half === undefined, "starting over keeps the old steps");
  await page.evaluate(DAILY["escape-the-zombies"]);
  await page.waitForSelector("#card .st.big:visible");
  const card = await page.locator("#card").textContent();
  check(/Out of there.*Tomorrow there is another floor/.test(card), "won, and the card says", card);
  check(!(await page.locator("#nx").count()), "after it comes a next floor");
  await look("won");
  await page.click("#lv");
  check((await line()) === "Out of there. A new one tomorrow", "won, the button says", await line());
  const now = await saved();
  check(now.today.stars > 0 && (await page.locator("#day .st").count()) === 1, "its stars are kept", now.today.stars);
  await look("its stars on the button");
  check(now.today.row === 1 && now.half === undefined, "saved", JSON.stringify(now));
  check(JSON.stringify(now.done) === JSON.stringify(old.done), "it changes the stars", JSON.stringify(now.done));
};
/** Escape the zombies: bitten long after the real mistake. The card says how long ago there was a way out, and its button goes there. */
const lostLongAgo = async (page, check, look) => {
  const { levels } = await import("../games/escape-the-zombies/src/levels.ts"),
    { bitten, dice } = await import("../games/escape-the-zombies/src/players.ts"),
    R = await import("../games/escape-the-zombies/src/rules.ts"),
    ends = levels.slice(5, 20).flatMap((l, i) => {
      const end = bitten(R.read(l.map), dice(i));
      return end ? [{ id: l.id, ...end, ago: R.lastWay(R.read(l.map), end.past).run() }] : [];
    }),
    late = ends.find((e) => e.ago > 2),
    now = ends.find((e) => e.ago === 1);
  await page.addInitScript(() => {
    localStorage.zombies = JSON.stringify({ done: {}, known: [], seen: true });
  });
  await page.goto(`${origin}${SITE}escape-the-zombies/index.html`);
  await page.waitForFunction(() => zombies.mode === "menu");
  const lose = async ({ id, did }) => {
    await page.evaluate(
      ({ id, did }) => {
        zombies.go(id);
        if (zombies.mode === "info") document.getElementById("ok").click();
        for (const m of did) zombies.act(m);
      },
      { id, did },
    );
    await inPictures(page, "#bk");
    return page.textContent("#card");
  };
  let card = await lose(late);
  check(
    card.includes(`${late.ago} steps ago there was still a way out.`) && !/one too many/.test(card),
    `${late.id}: lost ${late.ago} steps ago, and the card says`,
    card,
  );
  check((await page.textContent("#bk")) === `${late.ago} steps back`, "the button says", await page.textContent("#bk"));
  await look("lost long ago");
  /* the card doesn't take a tap in its first moment */
  await page.waitForFunction(() => !document.querySelector("#card button:disabled"));
  await page.waitForTimeout(900);
  await page.click("#bk");
  const there = await page.evaluate(() => {
    const { steps, over } = zombies.state;
    zombies.hint();
    for (let n = 0; n < 900 && !zombies.way.length; n++) zombies.tick(0.001);
    return { steps, over, way: zombies.way.length };
  });
  check(
    there.steps === late.did.length - late.ago && !there.over && there.way > 0,
    "the button leads to",
    JSON.stringify(there),
  );
  await look("the way from there");
  card = await lose(now);
  check(
    /One step back/.test(card) && !/steps ago/.test(card),
    `${now.id}: only the last step was wrong, and the card says`,
    card,
  );
};
/** The tall grass: caught long after the real mistake. The card and "Show me" say how long ago everybody could still get home, and the button goes there. */
const lostInTheGrass = async (page, check, look) => {
  const { nights } = await import("../games/in-the-tall-grass/src/nights.ts"),
    R = await import("../games/in-the-tall-grass/src/rules.ts");
  /** Follows the way for half of it and then goes anywhere, only never into the arms of something. */
  const strays = (q, seed) => {
    const m = R.mapOf({ ...q, name: "" }),
      way = R.solve(m).all,
      past = [],
      did = [],
      rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    let s = R.begin(m);
    while (!s.end && did.length < 60) {
      const all = R.moves(m, s).filter((v) => R.after(m, s, v)),
        safe = all.filter((v) => R.after(m, s, v).end !== "caught"),
        l = safe.length ? safe : all,
        v = did.length < way.length / 2 ? way[did.length] : l[Math.floor(rnd() * l.length)];
      past.push(s);
      did.push(v);
      s = R.after(m, s, v);
    }
    if (s.end !== "caught") return [];
    const it = R.lastWay(m, past);
    let a = it.next();
    while (!a.done) a = it.next();
    return [{ id: q.id, did, ago: a.value, friends: q.with.length > 0 }];
  };
  const ends = nights.flatMap((q, i) =>
      i < 24 || !q.with.length ? [1, 2, 3].flatMap((k) => strays(q, i * 9 + k)) : [],
    ),
    late = [ends.find((e) => e.ago > 3 && e.friends), ends.find((e) => e.ago > 1 && !e.friends)].filter(Boolean);
  check(late.length === 2, "nobody was lost long ago, with friends or alone", late.length);
  await page.addInitScript(() => {
    localStorage.grass = JSON.stringify({ done: {}, left: {}, seen: true });
  });
  await page.goto(`${origin}${SITE}in-the-tall-grass/index.html`);
  await page.waitForFunction(() => window.grass?.levels);
  const walk = ({ id, did }) =>
    page.evaluate(
      ({ id, did }) => {
        grass.start(id);
        for (const v of did) grass.act(v);
      },
      { id, did },
    );
  for (const e of late) {
    const who = e.friends ? "with friends" : "alone",
      home = `ago there was still a way home${e.friends ? " for everybody" : ""}.`;
    await walk(e);
    await inPictures(page, "#card #ag");
    const card = await page.textContent("#card");
    check(card.includes(`${e.ago} steps ${home}`), `${e.id}: lost ${e.ago} steps ago, and the card says`, card);
    await look(`caught, lost ${who}`);
    /* the card doesn't take a tap in its first moment */
    await page.waitForTimeout(900);
    await page.click("#far");
    const open = await page.evaluate(() => ({ end: grass.s.end, all: !!grass.solve(300000).all }));
    check(!open.end && open.all, `${e.id}: the button leads to`, JSON.stringify(open));
    /* the same before it is over: one step before the end, and the question is asked */
    await walk({ ...e, did: e.did.slice(0, -1) });
    await page.waitForFunction(() => !grass.busy);
    await page.click("#home");
    await page.click("#hp");
    const now = `${e.ago > 2 ? `${e.ago - 1} steps` : "One step"} ${home}`;
    await page.waitForFunction((w) => grass.said.includes(w), now, { timeout: 6000 }).catch(() => {});
    const said = await page.evaluate(() => grass.said);
    check(said.includes(now), `${e.id}: Show me says`, said);
    await page.waitForTimeout(2500);
    await look(`show me, lost ${who}`);
  }
};
/** The floor of the day with the most that a newcomer has never met: all of it stands on the card, and the button under it. */
const muchThatIsNew = async (page, check, look) => {
  await page.addInitScript(() => {
    localStorage.zombies = JSON.stringify({ done: {}, known: [], seen: true });
  });
  const open = () => page.goto(`${origin}${SITE}escape-the-zombies/index.html`);
  await open();
  const day = await page.evaluate(() => {
    const first = 364 * 57,
      much = (d) => zombies.todayOf(d).fresh.length;
    return Array.from({ length: 364 }, (_, i) => first + i).reduce((a, b) => (much(b) > much(a) ? b : a));
  });
  /* noon of that day, wherever this runs */
  await page.clock.setFixedTime(new Date(1970, 0, 1 + day, 12));
  await open();
  await page.click("#today");
  check((await page.locator("#card .new").count()) > 4, "the fullest card has little on it");
  const over = await page.evaluate(() => {
    const c = document.getElementById("card");
    return [
      c.scrollHeight - c.clientHeight,
      document.getElementById("ok").getBoundingClientRect().bottom - innerHeight,
    ];
  });
  check(over[0] <= 0 && over[1] < 0, "the card with the most on it is too long by", over.join(" and "));
  await look("the most that is new");
};
/** From nobody to boss: the day of the day, left in the middle, is as it was on coming back. Somebody who has played for long. */
const dayOfTheDay = async (page, check, look) => {
  const old = { done: { a1: 2, a2: 1 }, seen: true };
  await page.addInitScript((old) => {
    if (!localStorage.boss) localStorage.boss = JSON.stringify(old);
  }, old);
  const open = async () => {
      await page.goto(`${origin}${SITE}from-nobody-to-boss/index.html`);
      await page.waitForSelector("#today:visible");
    },
    line = () => page.locator("#day").textContent(),
    saved = () => page.evaluate(() => JSON.parse(localStorage.boss)),
    stand = () => page.evaluate(() => JSON.stringify([boss.date, boss.s])),
    /* walks there and waits until the walk is over */
    walk = (to) =>
      page.evaluate((to) => {
        for (const i of to) {
          boss.act(i);
          for (let n = 0; boss.busy && n < 900; n++) boss.tick(0.05);
        }
      }, to);
  await open();
  check((await line()) === "The same for everybody", "before the first one the button says", await line());
  await look("the button");
  await page.click("#today");
  check(
    (await page.textContent("#sub")) === "Hill of the day",
    "under the name it says",
    await page.textContent("#sub"),
  );
  await page.waitForTimeout(300);
  await look("the day");
  const before = await stand(),
    way = await page.evaluate(() => boss.solve(true).way);
  await walk(way.slice(0, 2));
  const middle = await stand();
  check(middle !== before, "two places lead nowhere");
  /* on the way to the third one the phone closes the page: that walk counts */
  await page.evaluate((i) => boss.act(i), way[2]);
  await open();
  check((await line()) === "Go on where you were", "left in the middle, the button says", await line());
  await page.click("#today");
  check(
    (await page.evaluate(() => boss.s.done.toString(2).replaceAll("0", "").length)) === 3,
    "back again",
    await stand(),
  );
  await page.click("#back");
  check((await stand()) === middle, "one step back it is", await stand(), "not", middle);
  /* a new morning forgets it, and "Back" can still fetch it */
  await page.click("#home");
  await page.click("#ag");
  check((await stand()) === before, "a new morning begins at", await stand());
  check((await saved()).half === undefined, "a new morning keeps the old steps");
  await page.click("#back");
  check((await stand()) === middle && (await saved()).half?.did.length === 2, "the day from before", await stand());
  await walk(way.slice(2));
  await page.evaluate(() => boss.tick(3));
  await page.waitForSelector("#card #nx:visible");
  const card = await page.locator("#card").textContent();
  check(/A boss with a heart.*Tomorrow there is another one/.test(card), "won, and the card says", card);
  await look("won");
  await page.click("#nx");
  check((await line()) === "You're the boss. A new one tomorrow", "won, the button says", await line());
  const now = await saved();
  check(now.today.row === 1 && now.today.stars === 2 && now.half === undefined, "saved", JSON.stringify(now));
  check(
    JSON.stringify(now.done) === JSON.stringify(old.done),
    "it changes the days of the list",
    JSON.stringify(now.done),
  );
};
/** Begun at 23:58 with a row of four days, won at 00:07: it counts for the day it belongs to, and the new day is still to be played. */
const overMidnight = (game) => async (page, check, look) => {
  const at = (h, m) => new Date(2027, 0, h > 12 ? 4 : 5, h, m),
    day = Date.UTC(2027, 0, 4) / 864e5,
    key = saves.keys[game];
  await page.clock.setFixedTime(at(23, 58));
  /* time in the game only goes on when the visit says so */
  await page.addInitScript(
    ([key, today]) => {
      window.requestAnimationFrame = () => 1;
      /* on a slow computer the card at the end goes on waiting for a while after it is gone. Then it must hold no click */
      const later = window.setTimeout;
      window.setTimeout = (f, ms, ...more) => later(f, ms === 40 ? 5000 : ms, ...more);
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ done: {}, seen: true, today }));
    },
    [key, { day: day - 1, row: 4, stars: 3, used: 30 }],
  );
  const win = async () => {
    await page.evaluate(DAILY[game]);
    await page.evaluate((name) => {
      const it = window[name];
      for (let n = 0; n < 80 && it.mode !== "menu"; n++) it.tick(0.1);
    }, HANDLE[game]);
    await look("won");
    await page.evaluate((name) => window[name].menu(), HANDLE[game]);
  };
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.waitForSelector("#today:visible");
  const line = () => page.locator("#today").textContent(),
    saved = () => page.evaluate((k) => JSON.parse(localStorage[k]).today, key);
  check(/4 days in a row/.test(await line()), "before midnight the button says", await line());
  await page.click("#today");
  await page.clock.setFixedTime(at(0, 7));
  await win();
  const now = await saved();
  check(now.day === day, "won after midnight, it counts for", now.day - day, "days later");
  check(now.row === 5, "the row of 4 days is now", now.row);
  check(/^\D*5 days in a row/.test(await line()), "after midnight the button says", await line());
  await look("the new day");
  /* and it can be, with another place */
  await page.click("#today");
  await win();
  const then = await saved();
  check(then.day === day + 1 && then.row === 6, "the new day, won as well, gives", JSON.stringify(then));
};

/* ---------- won, and gone before the card is there ---------- */
/** Each game with such a moment: what it is called in the page, how it gets to the moment after the last move, which level is played,
    and how many seconds the card may take from there. */
const JUST_WON = {
  /* the last gates tapped ahead, and everybody runs */
  "bring-the-sheep-home": [
    "herd",
    (it) => {
      for (const i of it.best()) {
        const [clientX, clientY] = it.gate(i);
        document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
      }
    },
    4,
    30,
  ],
  "dig-to-the-fish": ["digfish", (it) => (it.game.outcome = { won: true, stars: 3, fish: 0 })],
  "drive-the-digger": ["digger", DAILY["drive-the-digger"]],
  "escape-the-zombies": ["zombies", (it) => (it.state.over = "out")],
  "fins-or-shoes": [
    "fins",
    () => {
      for (const b of document.querySelectorAll("#shelf button"))
        if (document.getElementById("off").disabled) b.click();
      document.getElementById("off").click();
      for (let n = 0; n < 9000 && !(fins.race.me.done > 0); n++) fins.tick(0.05);
    },
    /* on the first track everything waits for a finger */
    1,
  ],
  "freezing-town": ["town", (it) => (it.game.outcome = { won: true, saved: it.game.people.length, ice: 0 })],
  /* the last walk to the big house */
  "from-nobody-to-boss": [
    "boss",
    (it) => {
      for (const i of it.solve().way) {
        for (let n = 0; it.busy && n < 900; n++) it.tick(0.05);
        it.act(i);
      }
    },
    0,
    20,
  ],
  "hold-the-path": ["hold", (it) => (it.g.over = "win")],
  "in-the-tall-grass": [
    "grass",
    (it) => {
      for (const v of it.solve().all) {
        for (let n = 0; it.busy && n < 90; n++) it.tick(0.05);
        it.act(v);
      }
    },
  ],
  /* the proof, one thing tried after the other, and then the drum */
  "judge-under-the-tree": [
    "judge",
    (it) => {
      document.querySelector('#tests [data-t="1"]').click();
      document.getElementById("do").click();
      while (it.busy) it.tick(0.1);
      const [clientX, clientY] = it.spot(Math.log2(it.open()[0]));
      document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
      document.getElementById("do").click();
    },
  ],
  "keep-them-warm": ["warm", (it) => (it.state.done = true)],
  "king-on-the-wall": ["wall", (it) => (it.g.outcome = { won: true, stars: 3 })],
  "number-tower": ["tower", (it) => (it.sim.outcome = { won: true, stars: 3 })],
  "pull-the-pin": ["pin", (it) => (it.sim.outcome = { won: true, stars: 3 })],
  "quiet-nights": [
    "ship",
    (it) => {
      it.put(2, 2);
      /* until the last night has begun */
      for (let n = 0; n < 2000 && !(it.busy && it.state.d === 4); n++) it.mode === "plan" ? it.sleep() : it.tick(0.05);
    },
    0,
    /* that night and the morning on deck */
    8,
  ],
  "save-the-dog": ["dogs", (it) => (it.sim.outcome = { won: true, stars: 3 })],
  "save-the-king": ["king", (it) => (it.game.outcome = { won: true })],
  "slide-the-glass": ["bar", (it) => (it.state.over = "done")],
  "small-fish-big-sea": [
    "reef",
    (it) => {
      /* big enough, and lunch is right in front of the mouth */
      const s = it.s,
        boss = s.fish.find((f) => f.boss);
      s.size = 6;
      boss.x = s.x;
      boss.y = s.y;
      it.pull = [0.01, 0];
      for (let n = 0; n < 90 && !s.over; n++) it.tick(0.05);
    },
  ],
  "something-is-wrong": ["wrong", DAILY["something-is-wrong"]],
  /* the last letter, and he begins to walk */
  "spell-your-way-out": [
    "spell",
    (it) => {
      for (const w of it.scene.ways[0]) {
        for (let n = 0; it.busy && n < 900; n++) it.tick(0.05);
        for (const key of [...w, "Enter"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
      }
    },
    0,
    20,
  ],
  "spell-your-way-out-tr": [
    "spell",
    (it) => {
      for (const w of it.scene.ways[0]) {
        for (let n = 0; it.busy && n < 900; n++) it.tick(0.05);
        for (const key of [...w, "Enter"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
      }
    },
    0,
    20,
  ],
  "spell-your-way-out-fa": [
    "spell",
    (it) => {
      for (const w of it.scene.ways[0]) {
        for (let n = 0; it.busy && n < 900; n++) it.tick(0.05);
        for (const key of [...w, "Enter"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
      }
    },
    0,
    20,
  ],
  /* the scissors are put down, and the day comes that it was for */
  "the-barber": [
    "barber",
    (it) => {
      const wait = () => {
        for (let n = 0; !it.free && n < 90; n++) it.tick(0.05);
      };
      for (let n = 0; n < 30 && it.step.do !== "done"; n++) {
        wait();
        const { do: what, line } = it.step;
        if (what === "wet") document.getElementById("water").click();
        else {
          const [x1, y1, x2, y2] = line;
          for (const [is, x, y] of [
            ["down", x1, y1],
            ["move", x2, y2],
            ["up", x2, y2],
          ]) {
            const [clientX, clientY] = it.xy(x, y);
            document
              .getElementById("cv")
              .dispatchEvent(new PointerEvent(`pointer${is}`, { clientX, clientY, pointerId: 1 }));
          }
        }
      }
      wait();
      document.getElementById("done").click();
    },
    0,
    30,
  ],
  "the-bus-that-grows": [
    "bus",
    (it) => {
      it.drive();
      const s = it.state,
        [last] = s.people,
        at = it.rules.stops(it.day).find((q) => q.id === last.to);
      for (const p of s.people) p.is = "there";
      last.is = "on";
      s.x = at.x;
      s.y = at.y;
      for (let n = 0; n < 9 && !s.over; n++) it.tick(0.05);
    },
  ],
  "the-last-train": ["train", (it) => (it.state.over = "sea")],
  "the-little-hotel": ["hotel", (it) => (it.state.over = "done")],
  "the-mending-shop": ["mend", DAILY["the-mending-shop"]],
  "the-sushi-belt": [
    "belt",
    (it) => {
      for (const r of it.way()) {
        for (let n = 0; it.busy && n < 900; n++) it.tick(0.05, false);
        it.tap(r);
      }
    },
    0,
    9,
  ],
  "three-tools": [
    "house",
    (it) => {
      for (const h of it.solve().way) {
        for (let n = 0; it.busy && n < 90; n++) it.tick(0.05);
        it.doit(h);
      }
    },
    0,
    20,
  ],
  "the-long-net": [
    "longnet",
    async (it) => {
      while (it.mode !== "run") await new Promise((later) => setTimeout(later, 20));
      it.camp.won = true;
      it.tick(0.05);
    },
  ],
  "two-down-the-slide": [
    "slide2",
    (it) => {
      it.bots();
      for (let n = 0; n < 9000 && it.g.riders[0].mode !== "done"; n++) it.tick(0.05, true);
    },
  ],
  "whole-cakes-only": ["cakes", (it) => (it.state.over = "done")],
};
const goneBeforeTheCard = (game) => async (page, check, look) => {
  const [name, win, nth = 0, secs = 4] = JUST_WON[game],
    key = saves.keys[game],
    url = `${origin}${SITE}${game}/index.html`,
    tick = (secs) =>
      page.evaluate(
        ([name, secs]) => {
          for (let n = 0; n < secs * 20; n++) window[name].tick?.(0.05);
        },
        [name, secs],
      ),
    stars = () =>
      page.evaluate((key) => {
        const s = JSON.parse(localStorage[key] ?? "{}");
        return Object.values({ ...s.done, ...s.stars }).filter((n) => n > 0).length;
      }, key);
  /* time in the game only goes on when the visit says so */
  await page.addInitScript((key) => {
    window.requestAnimationFrame = () => 1;
    localStorage[key] ??= JSON.stringify({ done: {}, stars: {}, tries: {}, seen: true });
  }, key);
  const ways = {
    "the back button": async () => {
      /* some games have the card in a moment, and stay */
      await page.evaluate(() => window.goBack());
      await tick(4);
    },
    "a reload": () => page.reload(),
    "putting it away": () =>
      page.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
      }),
  };
  for (const [way, leave] of Object.entries(ways)) {
    await page.goto(url);
    await page.waitForFunction((name) => window[name] && window.goBack, name);
    await page.waitForSelector("[data-all]:visible, #skip:visible");
    await page.evaluate((key) => localStorage.removeItem(key), key);
    await page.reload();
    await page.waitForSelector("[data-all]:visible, #skip:visible");
    await page.evaluate(
      ([name, nth]) => {
        const it = window[name],
          all = it.levels ?? it.tracks ?? it.plans ?? it.things ?? it.nights ?? it.days ?? it.houses ?? it.cases,
          id = (it.ORDER ?? it.ids)?.[nth] ?? all?.[nth]?.id;
        (it.start ?? it.go ?? it.play)(name === "wall" || name === "hold" ? nth : name === "town" ? all[nth] : id);
        /* a word about something new comes first */
        document.querySelector("#card:not([hidden]) .go")?.click();
      },
      [name, nth],
    );
    /* two games also tell how it was played */
    await page.evaluate(() => {
      sessionStorage.told = "";
      between.way = (id, text) => (sessionStorage.told = text);
    });
    await page.evaluate(`(${win})(window.${name})`);
    check(!(await page.isVisible("#card, #modal")), "the card is there at once");
    await leave();
    check((await stars()) === 1, `${way} right after the win: levels won`, await stars());
    if (game === "pull-the-pin" || game === "save-the-dog") {
      const told = await page.evaluate(() => sessionStorage.told);
      check(/&tries=1&/.test(told), `${way} right after a win at the first try tells`, told);
    }
    if (way !== "putting it away") continue;
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await tick(secs);
    await look("back again");
    check(await page.isVisible("#card:visible, #modal:visible, #after:visible"), "back again there is no card");
  }
};

/* ---------- something is wrong here: all of it was found, and then somebody looks for more ---------- */
const nothingElse = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.wrong = JSON.stringify({ done: {}, seen: true });
  });
  await page.goto(`${origin}${SITE}something-is-wrong/index.html`);
  await page.waitForSelector("[data-all]:visible");
  /* a room where nobody says how many things are wrong, a room where nothing is, and the long night */
  for (const [id, want] of [
    ["d2", "You had found it all. Nothing else was wrong."],
    ["d4", "Nothing was wrong here. Nothing at all."],
    ["night", "You had found it all. Nothing else was wrong."],
  ]) {
    const [mode, said, found] = await page.evaluate((id) => {
      const tap = (x, y) => {
          const [clientX, clientY] = wrong.xy(x, y);
          document.getElementById("cv").dispatchEvent(new PointerEvent("pointerdown", { clientX, clientY }));
        },
        wait = (n) => {
          for (let i = 0; i < n * 10; i++) wrong.tick(0.1);
        };
      wrong.menu();
      wrong.start(id);
      wait(2);
      /* in the long night the first room may be one where nothing is wrong */
      for (let n = 0; id === "night" && n < 30 && !wrong.pic.wrong.length; n++) {
        wrong.menu();
        wrong.start(id);
        wait(2);
      }
      const boxes = wrong.pic.wrong.flatMap((f) => f.at.filter((q) => q.room === wrong.at).map((q) => q.box)),
        free = (x, y) => boxes.every(([a, b, w, h]) => x < a - 15 || x > a + w + 15 || y < b - 15 || y > b + h + 15),
        spots = [];
      for (let x = 20; x < 340; x += 30) for (let y = 20; y < 300; y += 30) if (free(x, y)) spots.push([x, y]);
      let found = 0;
      for (let n = 0; n < 9 && wrong.left.length; n++) {
        const [x, y, w, h] = wrong.left[0].at.find((q) => q.room === wrong.at).box;
        tap(x + w / 2, y + h / 2);
        found++;
      }
      for (const [x, y] of spots.slice(0, 3)) tap(x, y);
      wait(1.5);
      return [wrong.mode, document.getElementById("say").textContent, found];
    }, id);
    check(mode === "shown" && said === want, id, "after", found, "found and three wrong taps:", mode, said);
    await look(id);
  }
};

/* ---------- the last train: back at a station ---------- */
const backAtTheStation = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.train ??= JSON.stringify({ done: {}, known: [], seen: true });
  });
  await page.goto(`${origin}${SITE}the-last-train/index.html`);
  await page.waitForSelector("[data-all]:visible");
  const arrive = () =>
      page.evaluate(() => {
        const l = train.levels.find((l) => l.line.some((q) => q.what === "station")),
          i = l.line.findIndex((q) => q.what === "station");
        train.go(l.id);
        document.querySelector("#card:not([hidden]) .go")?.click();
        Object.assign(train.state, { x: l.line[i].at - 3, next: i });
        for (let n = 0; n < 900 && train.mode === "play"; n++) train.tick(0.05);
      }),
    now = () => page.evaluate(() => [train.mode, JSON.stringify(train.state)]);
  for (const [how, press] of [
    ["the back button", () => page.evaluate(() => window.goBack())],
    ["Escape", () => page.keyboard.press("Escape")],
  ]) {
    await arrive();
    const [mode, before] = await now();
    check(mode === "station", "the train is not at a station but in", mode);
    await press();
    const [then, after] = await now();
    check(then === "station" && after === before && (await page.isVisible("#card .gift")), how, "leads to", then);
    if (how === "Escape") await look("at the station");
    /* and it goes on from there */
    await page.click("#card .gift");
    check((await now())[0] === "play", "after", how, "the train does not go on");
  }
};

/** The last train: that nothing is left to eat is said once, and not before the warning that came just before it can be read. */
const nothingLeftToEat = async (page, check, look) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.train ??= JSON.stringify({ done: {}, known: [], seen: true });
  });
  await page.goto(`${origin}${SITE}the-last-train/index.html`);
  await page.waitForFunction(() => window.train?.levels);
  const said = await page.evaluate(() => {
    train.go("hungry");
    for (let n = 0; n < 9 && train.mode === "info"; n++) document.querySelector("#card .go").click();
    const { state: s, level } = train,
      i = level.line.findIndex((q) => q.what === "waits");
    /* fast, with somebody at the fire, just before the first who waits; a garden and the last crumbs */
    s.wagons[2].rooms = ["garden", "garden"];
    Object.assign(s, { x: level.line[i].at - 2.5, next: i, gap: 45, speed: 1, food: 0.15 });
    const all = [];
    let now = "";
    for (let n = 0; n < 600 && train.mode === "play" && !s.over; n++) {
      s.gap = 45;
      train.tick(0.05);
      const t = document.getElementById("tip").textContent;
      if (t !== now) all.push([n * 0.05, (now = t)]);
    }
    return all.filter(([, t]) => t);
  });
  const food = said.filter(([, t]) => t.startsWith("Nothing left to eat")),
    i = said.findIndex(([, t]) => t.includes("waiting there!"));
  check(food.length === 1, "that nothing is left to eat is said", food.length, "times:", JSON.stringify(said));
  check(i >= 0, "nobody says that somebody waits by the line:", JSON.stringify(said));
  check(
    i >= 0 && said[i + 1]?.[0] - said[i][0] >= 2.9,
    "the warning about somebody by the line is gone too soon:",
    JSON.stringify(said),
  );
  await look("nothing left to eat");
};

/** The last train: somebody who had finished it finds more, and a crowd on a footbridge lands on the engine, more of them on a slow train. */
const underTheFootbridge = async (page, check, look) => {
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  await page.goto(`${origin}${SITE}the-last-train/index.html`);
  await page.waitForFunction(() => window.train?.levels);
  await page.evaluate(() => {
    const ids = train.levels.slice(0, 24).map((l) => l.id),
      known = "fire kitchen hill gun door station workshop tunnel tree garden bridge cut waits snow".split(" ");
    localStorage.train = JSON.stringify({ done: Object.fromEntries(ids.map((id) => [id, 3])), known, seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.train?.mode === "menu");
  const total = await page.innerText("#total");
  check(/^6 new journeys are waiting!\s+72 of 90 stars$/.test(total), "the menu says", total);
  await look("new journeys");
  await page.evaluate(() => train.go("crowd"));
  check((await page.textContent("#card")).includes("A footbridge with a crowd"), "nobody explains the footbridge");
  await look("the card about it");
  await page.click("#card .go");
  /* up to the next footbridge with so many at the fire, until they have landed. The others stand on both floors behind: only three fit on one */
  const under = (id, stokers, hp = 100, coal = 30) =>
    page.evaluate(
      ([id, stokers, hp, coal]) => {
        train.go(id);
        const { state: s, level } = train,
          i = level.line.findIndex((q) => q.what === "above");
        Object.assign(s, { x: level.line[i].at - 4, next: i, gap: 40, coal });
        s.people.forEach((p, n) => Object.assign(p, n < stokers ? { wagon: 0, deck: 0 } : { wagon: 1, deck: n % 2 }));
        for (let n = 0; n < 600 && !s.top && !s.over; n++) train.tick(0.05);
        const top = s.top;
        /* not before: somebody may be mending it on the way */
        s.wagons[0].hp = hp;
        for (let n = 0; n < 14; n++) train.tick(0.05);
        return [top, document.getElementById("tip").textContent];
      },
      [id, stokers, hp, coal],
    );
  const [many, alone] = await under("crowd", 0);
  check(many === 12 && alone.includes("nobody is there"), "a train that creeps gets", many, alone);
  await look("all of them");
  const [few, says] = await under("crowd", 3);
  check(few > 0 && few < 4 && says.includes("landed on the engine"), "with three at the fire", few, says);
  await look("a few of them");
  /* a broken engine says why, and on a weak bridge it doesn't ask for speed */
  for (const [id, coal, why, hands = 0] of [
    ["crowd", 30, "The faster you go under a footbridge"],
    ["trunk", 0, "There was no coal left"],
    ["double", 30, "On a weak bridge you can't be fast"],
    /* somebody was there to push, and it was too late all the same */
    ["double", 30, "On a weak bridge you can't be fast", 1],
  ]) {
    await under(id, hands, hands ? 1.5 : 6, coal);
    const over = await page.evaluate(() => {
      for (let n = 0; n < 200 && train.mode !== "over"; n++) train.tick(0.05);
      return train.mode === "over";
    });
    check(over, id, hands, "at the engine, and it holds");
    const card = await page.textContent("#card");
    check(card.includes("They got the train") && card.includes(why), id, "says", card);
    check(card.includes("nobody pushed them off") === !hands, id, hands, "at the engine, and the card says", card);
    await look(`a broken engine, ${id}${hands ? ", too late" : ""}`);
  }
  for (const id of ["brake", "trunk", "double", "ends", "street"]) {
    await page.evaluate((id) => (train.go(id), train.tick(0.05)), id);
    await look(`journey ${id}`);
  }
};

/** For visits that are about cards and taps only: a 3D game draws nothing, unless somebody wants the pictures. Without a graphics card, as on
    GitHub's machines, drawing took most of their time. Other visits look at what each game draws. */
const unseen = (go) =>
  Object.assign(
    async (page, ...more) => {
      if (!pictures)
        await page.addInitScript(() => {
          for (const c of [window.WebGLRenderingContext, window.WebGL2RenderingContext])
            for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"])
              if (c?.prototype[k]) c.prototype[k] = () => {};
        });
      return go(page, ...more);
    },
    { unseen: true },
  );
/* ---------- today's save in the last released version ---------- */
/** How the newest level begins where the menu has no button for it. */
const NEWEST = {
  "army-and-gates": () => {
    document.getElementById("bridges").click();
    [...document.querySelectorAll("[data-b]")].at(-1).click();
  },
  "everything-fits": (id) => flat.start(id),
  "evolution-run": (id) => evo.play(+id),
  "hold-the-path": (_, n) => hold.play(n),
  "king-on-the-wall": (id) => wall.play(wall.levels.findIndex((l) => l.id === id)),
  "picnic-panic": (id) => picnic.sit(id),
  "the-plague-doctor": (id) => doctor.start(id),
};
/** What is kept of a level somebody is in the middle of: where the save has the name of the level, and what it takes to get it in there. The ways in
    `left` are old ones under the name of the newest level. */
const HALF_WAY = {
  "everything-fits": ["left", () => flat.put(0, flat.f.keys[0][0])],
  "gears-at-the-gate": ["left"],
  "in-the-tall-grass": ["left"],
  "the-long-net": [
    "now",
    () => {
      for (let i = 0; i < 300; i++) longnet.tick(1 / 60);
    },
  ],
  "the-plague-doctor": [
    "game",
    () => {
      /* the first night, and nobody gets a cup */
      const give = document.getElementById("give");
      for (let i = 0; i < 2000 && doctor.mode === "night"; i++) {
        (give.dataset.end ? give : document.getElementById("moon")).click();
        doctor.tick(0.1);
      }
    },
  ],
  "the-winter-clearing": [
    "day",
    () => {
      /* a day on which nothing was earned yet isn't kept */
      document.querySelector("#card:not([hidden]) .go")?.click();
      glade.world.s.earned = 1;
      for (let i = 0; i < 180; i++) glade.tick(0.05);
    },
  ],
};
/** The app on a phone can be older than the website it is linked with. So somebody who has done everything there is today begins the newest level, and
    opens the same save in the app as it was released last: its menu comes up, one can play, and back on the website nothing is gone. */
const olderVersion = (game) => async (page, check, look) => {
  const { version, read } = await lastVersion();
  /* a new game: nobody has an older one */
  if (!read(`${game}/index.html`)) return;
  const { save, levels } = JSON.parse(readFileSync(join(DIST, "lib/levels.json"), "utf8"))[game] ?? { levels: [] },
    ids = levels.map(([id]) => id),
    key = saves.keys[game],
    full = { [key]: structuredClone(saves.saves[key]) };
  if (save) full[save] ??= { done: {} };
  const old = full[save ?? key];
  /* the tables of the picnic only know their best wave */
  const where = game === "picnic-panic" ? "best" : "stars" in old ? "stars" : "done";
  old[where] = { ...old[where], ...Object.fromEntries(ids.map((id) => [id, where === "best" ? 9 : 3])) };
  const [half, middle] = HALF_WAY[game] ?? [];
  if (half === "left") old.left = { [ids.at(-1)]: Object.values(old.left)[0] };
  await page.addInitScript((full) => {
    localStorage["level-results"] = "no";
    for (const [k, v] of Object.entries(full)) localStorage[k] ??= JSON.stringify(v);
  }, full);
  const today = `${origin}${SITE}${game}/index.html`,
    open = async (url) => {
      await page.goto(url);
      await page.waitForFunction(() => window.goBack);
      await page.waitForFunction(() => [...document.querySelectorAll("button, a")].some((b) => b.checkVisibility()));
    },
    /* what is done, in whatever way the game writes it */
    has = () =>
      page.evaluate(
        ([k, names]) => {
          const s = JSON.parse(localStorage[k]);
          return Object.fromEntries(names.filter((n) => s[n]).map((n) => [n, { ...s[n] }]));
        },
        [save ?? key, ["done", "stars", where]],
      ),
    /* a few taps, so that something is begun and kept */
    taps = async () => {
      const { width, height } = page.viewportSize();
      for (const [x, y] of [[0.5, 0.5], [0.3, 0.6], [0.7, 0.45]]) await page.mouse.click(width * x, height * y); // prettier-ignore
    };
  /** Begins the newest level of a version and leaves in the middle of it. Leaving the page is the last moment to keep something. */
  const begins = async (ids) => {
    if (!ids.length) await taps();
    else if (NEWEST[game]) await page.evaluate(`(${NEWEST[game]})(${JSON.stringify(ids.at(-1))}, ${ids.length - 1})`);
    else await page.evaluate((id) => document.querySelector(`#menu [data-id="${CSS.escape(id)}"]`).click(), ids.at(-1));
    if (middle) await page.evaluate(middle);
    else await taps();
    await page.evaluate(() => dispatchEvent(new Event("pagehide")));
  };
  await open(today);
  await begins(ids);
  const before = await has();
  if (half) {
    /* or beside it, under a name of its own: "late-kin" */
    const kept = await page.evaluate(
      ([k, half, id]) =>
        Object.entries(JSON.parse(localStorage[k])).some(
          ([n, v]) => n.endsWith(`-${id}`) || (n === half && JSON.stringify(v).includes(`"${id}"`)),
        ),
      [key, half, ids.at(-1)],
    );
    check(kept, "the newest level is not half done in the save, so this looks at nothing");
  }
  await open(`${origin}${RELEASED}${game}/index.html`);
  check((await page.evaluate(() => document.body.innerText.trim().length)) > 20, `version ${version} shows nothing`);
  await look("older");
  /* it saves now, too: what it doesn't know has to stay */
  await begins((JSON.parse(read("lib/levels.json"))[game]?.levels ?? []).map(([id]) => id));
  await open(today);
  const after = await has(),
    lost = Object.entries(before).flatMap(([k, v]) => Object.keys(v).filter((id) => !(after[k]?.[id] >= v[id])));
  await look("back");
  check(!lost.length, `after version ${version} these are not done any more:`, lost.join(" "));
  /* and today's page is an old one some day: a level it doesn't know stays done, too. Some games count theirs */
  const later = ids.every((id) => /^\d+$/.test(id)) ? `${ids.length + 500}` : "zz-later";
  await page.evaluate(
    ([k, where, later, n]) => {
      const s = JSON.parse(localStorage[k]);
      s[where] = { ...s[where], [later]: n };
      localStorage[k] = JSON.stringify(s);
    },
    [save ?? key, where, later, where === "best" ? 9 : 3],
  );
  await open(today);
  await begins(ids);
  check((await has())[where]?.[later], `a level from a newer version, ${later}, is not done any more`);
};
/* ---------- the card after a loss, and somebody who is still tapping ---------- */
/** How each game is lost at once: what it is called in the page, which level, the key that lets it begin, and what is done to it. */
const JUST_LOST = {
  "bucket-brigade": ["brigade", 0, "ArrowLeft", (it) => Object.assign(it.fire, { over: "lost", why: "roof" })],
  "freezing-town": ["town", 0, "", (it) => (it.game.outcome = { won: false, saved: 0, ice: 0 })],
  "mind-the-gap": ["gap", 0, "", (it) => Object.assign(it.g, { over: "lost", why: "broken" })],
  "the-last-chest": ["chest", 0, "ArrowUp", (it) => Object.assign(it.g, { over: "lost", why: "chest" })],
  "one-more-soldier": ["squad", 0, " ", (it) => Object.assign(it.run, { over: "lost", why: "red" })],
  "the-short-runway": ["runway", 1, "ArrowUp", (it) => Object.assign(it.plane, { over: "hit" })],
  /* won, not lost: the finger that steers is still on the glass */
  "the-long-net": ["longnet", 0, "", (it) => (it.camp.won = true)],
  "two-down-the-slide": [
    "slide2",
    0,
    "",
    (it) => {
      it.bots();
      for (let n = 0; n < 9000 && it.g.riders[0].mode !== "done"; n++) it.tick(0.05, true);
    },
  ],
};
/** And how four of them are won at once. */
const WON = {
  "bucket-brigade": (it) => (it.fire.over = "won"),
  "mind-the-gap": (it) => (it.g.over = "won"),
  "the-last-chest": (it) => (it.g.over = "won"),
  "one-more-soldier": (it) => (it.run.over = "won"),
  "the-short-runway": (it) => Object.assign(it.plane, { over: "landed", on: it.flight.runways.length - 1 }),
};
/** The page's time stands still and goes on only when the visit says so, or a busy computer decides how late a tap comes. */
const stopTime = async (page) => {
  const stop = async () => page.clock.pauseAt((await page.evaluate(() => Date.now())) + 2000);
  /* when the computer took longer than those two seconds, the moment is past. But the clock stands still by then, so the second time it can't be */
  await stop().catch((e) => {
    if (!/to the past/.test(e.message)) throw e;
    return stop();
  });
};
/** Waits until it is there, for so many drawn pictures. A game's own time goes on by at most a tenth of a second with each of them, so a card that
    comes after 2.5 seconds needs 25, and a busy computer may take half a minute for those. */
const inPictures = async (page, selector, most = 80) => {
  const there = await page.evaluate(
    async ([selector, most]) => {
      for (let i = 0; i < most; i++) {
        if (document.querySelector(selector)?.checkVisibility({ visibilityProperty: true })) return true;
        await new Promise((ok) => requestAnimationFrame(ok));
      }
      return false;
    },
    [selector, most],
  );
  if (!there) throw new Error(`${selector} isn't there after ${most} pictures`);
};
/** Lets the page's time go on in small steps until the card is up. */
const untilCard = async (page) => {
  for (let n = 0; n < 200 && !(await page.isVisible("#card .go")); n++) await page.clock.runFor(20);
};
const OVER = /^(over|end)$/;
const tappingOn = (game, won) => async (page, check, look) => {
  const { ANSWERS } = await import("../games/mind-the-gap/src/answers.ts");
  const [name, nth, key, lose] = JUST_LOST[game],
    ways = game === "the-short-runway" && !won ? ["a tap", "the space bar", "the space bar, held"] : ["a tap"],
    mode = () => page.evaluate((name) => window[name].mode, name),
    up = async () => (await page.isVisible("#card .go")) && OVER.test(await mode());
  await page.clock.install();
  await page.addInitScript(
    (key) => (localStorage[key] ??= JSON.stringify({ done: {}, stars: {}, tries: {}, known: [], seen: true })),
    saves.keys[game],
  );
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.waitForSelector("[data-all]:visible");
  await page.waitForFunction((name) => window[name].loaded !== false, name);
  await stopTime(page);
  for (const how of ways) {
    await page.evaluate(
      ([name, nth, walls]) => {
        const it = window[name];
        (it.start ?? it.go)(name === "town" ? it.levels[nth] : (it.levels ?? it.days ?? it.slides)[nth].id);
        /* a word about something new comes first */
        document.querySelector("#card:not([hidden]) .go")?.click();
        if (name === "gap") {
          it.lines.push(...walls);
          it.fight();
        }
      },
      [name, nth, ANSWERS.gap["funnel 3 m"]],
    );
    if (key) await page.keyboard.press(key);
    await page.evaluate(`(${won ?? lose})(window.${name})`);
    const held = how.endsWith("held"),
      /* somebody goes on tapping, three times in a second, on one button after the other */
      go = async (secs) => {
        const at = await page.evaluate(() =>
          [...document.querySelectorAll("#card button")].map((b) => {
            const r = b.getBoundingClientRect();
            return [r.x + r.width / 2, r.y + r.height / 2];
          }),
        );
        for (let t = 0; t < secs * 3 && (await up()); t++) {
          if (how === "a tap") await page.mouse.click(...at[t % at.length]);
          else if (!held) await page.keyboard.press(" ");
          for (let n = 0; n < 11; n++) {
            if (held) await page.keyboard.down(" ");
            await page.clock.runFor(30);
          }
        }
      };
    if (held) await page.keyboard.down(" ");
    await untilCard(page);
    await go(1.7);
    check(await up(), how, "takes the card away while somebody is still tapping");
    if (how === "a tap") await look("while tapping");
    if (held) {
      /* longer than the card waits at most */
      await go(2);
      await page.keyboard.up(" ");
      check(await up(), "the space bar takes the card away when it was held for long");
    }
    /* whoever has stopped finds it as always */
    await page.clock.runFor(900);
    check(await up(), "the card is gone by itself");
    if (how === "a tap") await look("and after it");
    if (how === "a tap") await page.click("#card .go");
    else await page.keyboard.press(" ");
    await page.clock.runFor(50);
    check(!OVER.test(await mode()), "the card's first button does nothing after", how);
    await page.evaluate((name) => window[name].menu?.(), name);
  }
};
/* ---------- the card at the end, and somebody who is still tapping ---------- */
/** How they end, in the page or with the visit's own hands, and with which level. */
const JUST_OVER = {
  ...JUST_WON,
  "evolution-run": ["evo", (it) => it.end("won")],
  "everything-fits": ["flat", DAILY["everything-fits"]],
  "under-the-sand": ["sand", DAILY["under-the-sand"]],
  /* every parcel at the right door, and the bells rung */
  "after-the-rain": [
    "rain",
    (it) => {
      it.R.truth(it.level).forEach((d, i) => it.R.put(it.r, i, d));
      it.tick(0.05);
      document.getElementById("ring").hidden = false;
      document.getElementById("ring").click();
      for (let n = 0; n < 900 && it.mode !== "over"; n++) it.tick(0.05);
    },
  ],
  "gears-at-the-gate": [
    "gears",
    (it) => {
      it.mine = it.spots(it.level.key).map(({ kind, at }) => ({ kind, at }));
      it.tick(0.01);
      it.pull();
      for (let n = 0; n < 9000 && it.mode !== "over"; n++) it.tick(0.05);
    },
  ],
  /* its figures have to be there first, and the visit holds the time */
  "the-long-net": [
    "longnet",
    async (page) => {
      const begun = () => page.evaluate(() => longnet.mode === "run");
      for (let n = 0; n < 400 && !(await begun()); n++) await page.clock.runFor(50);
      await page.evaluate(() => (longnet.camp.won = true));
    },
  ],
  /* a verdict without a proof */
  "judge-under-the-tree": [
    "judge",
    (it) => {
      const [clientX, clientY] = it.spot(0);
      document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
      document.getElementById("do").click();
    },
  ],
  "magicians-rings": [
    "rings",
    async (page) => {
      for (let k = 0; k < 30; k++) {
        const to = await page.evaluate(() => {
          const w = rings.mode === "play" && rings.way()?.turns[0];
          return w ? [w.ring, rings.leg(w.ring, w.to)] : null;
        });
        if (!to) break;
        await turnRing(page, ...to);
      }
    },
  ],
  /* nobody gets a cup, night after night */
  "the-plague-doctor": [
    "doctor",
    (it) => {
      for (let n = 0; n < 300 && it.mode !== "end"; n++) {
        const give = document.getElementById("give");
        if (it.mode === "night") (give.dataset.end ? give : document.getElementById("moon")).click();
        else if (it.mode === "day") document.getElementById("evening").click();
        else document.querySelector("#card:not([hidden]) .go")?.click();
        it.tick(0.1);
      }
    },
    "mill",
  ],
  "the-old-house": ["attic", DAILY["the-old-house"], "today"],
  /* the village is paid. Time stands still there until somebody walks */
  "the-winter-clearing": [
    "glade",
    async (page) => {
      await page.keyboard.down("ArrowRight");
      await page.clock.runFor(300);
      await page.evaluate(() =>
        glade.world.s.events.push({ is: "done", sign: glade.world.c.signs.find((q) => q.last).id }),
      );
      await page.clock.runFor(300);
      await page.keyboard.up("ArrowRight");
    },
  ],
};
/** And how they end badly, where the list of losses above doesn't have them. */
const ALSO_LOST = {
  "evolution-run": ["evo", (it) => it.end("lost")],
  /* the storm is here before anybody was found */
  "under-the-sand": [
    "sand",
    (it) => {
      it.world.t = it.world.c.time - 0.01;
      it.walk(0, 1);
    },
  ],
  "pull-the-pin": ["pin", (it) => (it.sim.outcome = { won: false, reason: "The treasure melted." }), "price"],
  /* always into the room with the strongest */
  "number-tower": [
    "tower",
    (it) => {
      const most = (i) => Math.max(0, ...(it.level.rooms[i]?.things ?? []).map((q) => q.power ?? q.n ?? 0)),
        rooms = it.level.rooms.map((_, i) => i).sort((a, b) => most(b) - most(a));
      for (let n = 0; n < 2000 && !it.sim.outcome; n++) {
        if (!it.sim.busy) rooms.some((i) => it.tap(i));
        it.tick(0.05);
      }
    },
  ],
  "quiet-nights": [
    "ship",
    (it) => {
      for (let n = 0; n < 2000 && it.mode !== "over"; n++) it.mode === "plan" ? it.sleep() : it.tick(0.05);
    },
  ],
  "save-the-dog": ["dogs", (it) => (it.sim.outcome = { won: false, reason: "" })],
  "save-the-king": ["king", (it) => (it.game.outcome = { won: false, cause: "fire" })],
  /* one step, or there is none to take back */
  "escape-the-zombies": [
    "zombies",
    (it) => {
      it.act([0, 1, 2, 3].find((m) => !it.blocked(m)));
      for (let n = 0; n < 40; n++) it.tick(0.05);
      it.state.over = "bitten";
    },
  ],
  "slide-the-glass": ["bar", (it) => (it.state.over = "empty")],
  "hold-the-path": ["hold", (it) => (it.g.over = "lose")],
  "the-little-hotel": ["hotel", (it) => (it.state.over = "lost")],
  "the-bus-that-grows": [
    "bus",
    (it) => {
      it.drive();
      it.state.t = it.day.dark;
      for (let n = 0; n < 9 && !it.state.over; n++) it.tick(0.05);
    },
  ],
};
const CARDS = "#card, #modal, #end, #after";
const stillTapping = (game, list) => async (page, check, look) => {
  const [name, end, nth = 0] = list[game],
    /* the card that is up: what it is called, and where its buttons are */
    card = () =>
      page.evaluate((cards) => {
        const c = [...document.querySelectorAll(cards)].find((c) => c.offsetHeight && c.querySelector("button"));
        return c
          ? {
              says: c.querySelector("h1, h2")?.textContent ?? "?",
              at: [...c.querySelectorAll("button")]
                .map((b) => b.getBoundingClientRect())
                .filter((r) => r.height && r.bottom < innerHeight)
                .map((r) => [r.x + r.width / 2, r.y + r.height / 2]),
            }
          : null;
      }, CARDS);
  await page.clock.install();
  await page.addInitScript(
    (key) => (localStorage[key] ??= JSON.stringify({ done: {}, stars: {}, tries: {}, known: [], seen: true })),
    saves.keys[game],
  );
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.waitForFunction((name) => window[name] && window.goBack, name);
  await page.waitForSelector("[data-all]:visible, #skip:visible");
  await stopTime(page);
  await page.evaluate(
    ([name, nth]) => {
      const it = window[name],
        all =
          it.levels ??
          it.tracks ??
          it.plans ??
          it.things ??
          it.nights ??
          it.days ??
          it.houses ??
          it.cases ??
          it.shows ??
          it.maps ??
          it.homes,
        id =
          typeof nth === "string"
            ? nth
            : ((it.ORDER ?? it.ids)?.[nth] ?? all?.[nth]?.id ?? document.querySelector("#menu [data-id]")?.dataset.id);
      (it.start ?? it.go ?? it.play)(["wall", "hold", "evo"].includes(name) ? nth : name === "town" ? all[nth] : id);
      /* a word about something new comes first */
      document.querySelector("#card:not([hidden]) .go")?.click();
    },
    [name, nth],
  );
  if (/^async/.test(`${end}`)) await end(page);
  else await page.evaluate(`(${end})(window.${name})`);
  let now = await card();
  for (let n = 0; n < 1200 && !now; n++) {
    await page.clock.runFor(50);
    now = await card();
  }
  /* some cards slide in, and they do so in real time. The page's own time has to stand still meanwhile, or nobody has tapped for too long */
  for (let n = 0; n < 100 && now && !now.at.length; n++) {
    await new Promise((done) => setTimeout(done, 50));
    now = await card();
  }
  check(now, "no card comes at the end");
  if (!now) return;
  const { says } = now;
  check(now.at.length, "nobody can reach a button of", says);
  if (!now.at.length) return;
  /* three taps in a second, on one button after the other */
  for (let t = 0; t < 5; t++) {
    await page.mouse.click(...now.at[t % now.at.length]);
    await page.clock.runFor(330);
    const then = await card();
    if (then?.says === says) {
      now = then;
      continue;
    }
    check(false, `"${says}" is gone after tap ${t + 1}, while somebody is still tapping`);
    return;
  }
  /* "More levels, please!" comes onto the card later than the rest, and looks as if it waited, too */
  await page.evaluate((cards) => {
    const c = [...document.querySelectorAll(cards)].find((c) => c.offsetHeight && c.querySelector("button"));
    c.querySelector(".go").after(
      Object.assign(document.createElement("button"), { id: "later", textContent: "Later" }),
    );
  }, CARDS);
  await page.clock.runFor(60);
  check(
    (await page.evaluate(() => later.style.opacity)) === "0.45",
    "a button that comes later looks as if one could tap it",
  );
  await page.evaluate(() => later.remove());
  await look("while tapping");
  /* whoever has stopped finds it as always */
  await page.clock.runFor(900);
  await page.click(`:is(${CARDS}):visible .go:visible`);
  await page.clock.runFor(400);
  check((await card())?.says !== says, `the first button of "${says}" does nothing`);
};
/** From nobody to boss: a tap on Back goes one step back also when the card comes just then, and a day that was thrown away can be fetched. */
const backAndTheCard = async (page, check, look) => {
  await page.clock.install();
  await page.addInitScript(() => (localStorage.boss ??= JSON.stringify({ done: {}, seen: true })));
  await page.goto(`${origin}${SITE}from-nobody-to-boss/index.html`);
  await page.waitForSelector("[data-all]:visible");
  await stopTime(page);
  const state = () => page.evaluate(() => [boss.mode, JSON.stringify(boss.s)]),
    /* two steps, and with the second one the day is lost */
    lose = () =>
      page.evaluate(() => {
        boss.start("a2");
        const step = () => {
          boss.act(boss.R.moves(boss.day.town, boss.s)[0]);
          for (let n = 0; n < 900 && boss.busy; n++) boss.tick(0.05);
        };
        step();
        boss.s.gone |= 1 << boss.R.TOP;
        const s = JSON.stringify(boss.s);
        step();
        return s;
      });
  await page.evaluate(() => boss.start("a2"));
  const { x, y, width, height } = await page.locator("#back").boundingBox(),
    tap = () => page.mouse.click(x + width / 2, y + height / 2);
  for (const [when, late] of [
    ["before the card", -1],
    ["as the card comes", 0],
    ["0.4 s after the card", 400],
    ["0.7 s after the card", 700],
  ]) {
    const before = await lose();
    if (late < 0) await page.clock.runFor(300);
    else await untilCard(page);
    if (late > 0) await page.clock.runFor(late);
    await tap();
    await page.clock.runFor(20);
    const [mode, s] = await state();
    check(mode === "play" && s === before, "Back", when, "leads to", mode, s);
  }
  /* and later "A new morning" lies there: the day can be fetched */
  const before = await lose();
  await untilCard(page);
  await page.clock.runFor(1000);
  await look("the card");
  await page.click("#card #ag");
  await page.clock.runFor(20);
  const [, fresh] = await state();
  check(fresh !== before && (await page.isEnabled("#back")), "a new morning can't be taken back");
  await look("a new morning");
  await page.click("#back");
  check((await state())[1] === before, "Back after a new morning gives", (await state())[1], "not", before);
  /* the same from the pause, and a day of one step leaves nothing behind */
  await page.evaluate(() => {
    boss.start("a2");
    boss.act(boss.R.moves(boss.day.town, boss.s)[0]);
    for (let n = 0; n < 900 && boss.busy; n++) boss.tick(0.05);
  });
  await page.click("#home");
  await page.click("#card #ag");
  check(await page.isDisabled("#back"), "a day of one step can be fetched");
};

/** Army and gates: nobody who is still tapping after a level, and no double tap, starts the whole road over or takes a reward unread. */
const noQuickErase = async (page, check, look) => {
  const old = { lv: 15, perks: { squad: 2, medic: 1 }, best: 14, tries: 1 },
    kept = () => page.evaluate(() => JSON.parse(localStorage.army)),
    same = (s) => s.lv === old.lv && JSON.stringify(s.perks) === JSON.stringify(old.perks),
    middle = async (id) => {
      const r = await page.locator(id).boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    },
    /* taps at one place, every so many milliseconds */
    tapping = async ([x, y], every, secs) => {
      for (let t = 0; t < secs * 1000; t += every) {
        await page.mouse.click(x, y);
        await page.clock.runFor(every);
      }
    },
    /* level 15 from its start, with the old save: without loading the page again, which takes long */
    begin = () =>
      page.evaluate((old) => {
        localStorage.army = JSON.stringify(old);
        army.save = old;
        army.play();
      }, old),
    /* one soldier alone on the road, until the game itself says that it is over */
    lose = async () => {
      await begin();
      await page.evaluate(() => {
        for (let i = 0; i < 60 * 200 && !army.G.over; i++) {
          if (army.G.n > 1) army.G.n = 1;
          army.step(1 / 60);
        }
      });
      check((await page.evaluate(() => army.G.over)) === "lose", "one soldier alone doesn't lose level 15");
      for (let n = 0; n < 40 && !(await page.isVisible("#zero")); n++) await page.clock.runFor(50);
      check(await page.isVisible("#zero"), "no card after the loss");
    };
  await page.clock.install();
  /* without a graphics card one picture of the bridge takes long, and nobody looks at them here */
  await page.addInitScript(() => {
    window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 2000);
  });
  await page.addInitScript((old) => (localStorage.army ??= JSON.stringify(old)), old);
  await page.goto(`${origin}${SITE}army-and-gates/index.html`);
  await page.waitForSelector("#pl:visible");
  await stopTime(page);
  /* the card has been there for long, and then a double tap */
  const twice = async (where) => {
    await page.clock.runFor(3000);
    await tapping(await middle("#zero"), 150, 0.3);
    check(same(await kept()), "a double tap", where, "leaves", JSON.stringify(await kept()));
    check((await page.locator("#zero").textContent()) === "Tap again to erase progress", "nothing asks", where);
  };
  await twice("at the start");
  await begin();
  await page.evaluate(() => army.pause());
  await twice("in the pause");
  await lose();
  await look("lost");
  await page.mouse.click(...(await middle("#again")));
  check(await page.isVisible("#again"), "the first tap as the card comes presses its first button");
  for (const every of [150, 300, 600, 1000]) {
    await lose();
    await tapping(await middle("#zero"), every, 6);
    check(same(await kept()), "tapping on every", every, "ms leaves", JSON.stringify(await kept()));
  }
  await lose();
  await twice("after a loss");
  await look("asked");
  /* whoever means it waits a moment */
  await page.clock.runFor(1600);
  await look("may erase");
  await page.mouse.click(...(await middle("#zero")));
  const fresh = await kept();
  check(fresh.lv === 1 && !Object.keys(fresh.perks).length, "a slow second tap leaves", JSON.stringify(fresh));
  /* the card after a win: no reward before it was read */
  await begin();
  await page.evaluate(() => {
    const { G } = army;
    G.en = [];
    G.ents = [];
    G.d = G.L.len;
    for (let i = 0; i < 3000 && !G.over; i++) {
      if (G.boss) G.boss.hp = 0;
      army.step(1 / 60);
    }
  });
  for (let n = 0; n < 60 && !(await page.isVisible("#modal .perk")); n++) await page.clock.runFor(50);
  const gift = await page.locator("#modal .perk").first().boundingBox();
  await tapping([gift.x + 60, gift.y + 30], 300, 1.5);
  check((await kept()).gifts?.length === 3, "somebody tapping on took a reward:", JSON.stringify(await kept()));
  await page.clock.runFor(900);
  await page.click("#modal .perk");
  check(!(await kept()).gifts, "a reward can't be taken after a moment");
};
/** Army and gates, Picnic Panic: left on the card with the rewards, and the same choice is there again. One is given, and only once. */
const rewardKept = (game) => async (page, check, look) => {
  const army = game === "army-and-gates",
    kept = () =>
      page.evaluate((army) => {
        const s = JSON.parse(localStorage[army ? "army" : "picnicRun"] ?? "{}");
        return { at: s.lv ?? s.wave, coins: s.coins, perks: s.perks, open: s.gifts ?? s.treats };
      }, army),
    choice = () => page.locator("#modal .perk").evaluateAll((all) => all.map((b) => b.id.replace(/^p(erk)?-/, ""))),
    sum = (perks) => Object.values(perks).reduce((a, b) => a + b, 0),
    open = async () => {
      await page.goto(`${origin}${SITE}${game}/index.html`);
      await page.waitForSelector("#modal button:visible");
      /* "Welcome back" */
      if (await page.locator("#pl").isVisible()) await page.click("#pl");
      await page.waitForSelector("#modal .perk:visible");
    },
    win = () =>
      page.evaluate((isArmy) => {
        if (isArmy) {
          /* to the end of the bridge, and the boss falls over */
          const { G } = army;
          G.en = [];
          G.ents = [];
          G.d = G.L.len;
          for (let i = 0; i < 3000 && !G.over; i++) {
            if (G.boss) G.boss.hp = 0;
            army.step(1 / 60);
          }
        } else {
          /* the wave has come, and nobody is left of it */
          picnic.startWave();
          picnic.G.q = [];
          picnic.G.bugs = [];
          picnic.step(0.01);
        }
      }, army);
  /* without a graphics card one picture of the bridge takes long, and nobody looks at them here */
  if (army)
    await page.addInitScript(() => {
      window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 400);
    });
  await page.addInitScript(() => {
    localStorage.army ??= '{"lv":3,"perks":{"squad":1},"best":2,"tries":1}';
    localStorage.picnicRun ??= JSON.stringify({
      ...{ wave: 5, coins: 872, lost: 2, soda: 40, kills: 60, saved: 1, perks: { thumb: 1 }, endless: false },
      ...{ started: true, upgraded: true, merged: true, tw: [["ketchup", 3], ...Array(10).fill(null)] },
    });
  });
  await page.goto(`${origin}${SITE}${game}/index.html`);
  await page.click(army ? "#pl" : "#pGo");
  const before = await kept();
  check(!before.open, "an old save has something to choose", before.open);
  await win();
  /* the very moment of the win counts already */
  const at = await kept();
  check(at.at === before.at + 1 && at.open?.length === 3, "won, and saved is", JSON.stringify(at));
  await page.waitForSelector("#modal .perk:visible");
  check((await choice()).join() === at.open.join(), "the card offers", (await choice()).join(), "not", at.open.join());
  for (const again of army ? [1] : [1, 2]) {
    await open();
    check((await choice()).join() === at.open.join(), "coming back", again, "offers", (await choice()).join());
    check(JSON.stringify(await kept()) === JSON.stringify(at), "coming back changes", JSON.stringify(await kept()));
  }
  await look("the same choice");
  await page.locator("#modal .perk").nth(1).click();
  const after = await kept();
  check(
    !after.open && after.at === at.at && after.coins === at.coins && sum(after.perks) === sum(before.perks) + 1,
    "one taken, and saved is",
    JSON.stringify(after),
  );
  check((after.perks[at.open[1]] ?? 0) === (before.perks[at.open[1]] ?? 0) + 1, "another one than", at.open[1]);
  await page.reload();
  await page.waitForSelector("#modal button:visible");
  await page.click(army ? "#pl" : "#pGo");
  check(!(await page.locator("#modal").isVisible()), "there is something to choose again");
  check(JSON.stringify(await kept()) === JSON.stringify(after), "a reload changes", JSON.stringify(await kept()));
};
/** The same inside Telegram: the phone trembles once for a level won, not again when its card is there again. A wave of the picnic is no win yet. */
const rewardFelt = (game) => async (page, check, look) => {
  const { w: tg } = await inAccount(page, { icon: null });
  await page.goto(`${origin}${SITE}index.html#tgWebAppData=user%3Dx&tgWebAppVersion=9.6`);
  await rewardKept(game)(page, check, look);
  const felt = tg.events
    .filter((e) => e.type === "web_app_trigger_haptic_feedback" && e.data.type === "notification")
    .map((e) => e.data.notification_type);
  check(
    felt.join() === (game === "army-and-gates" ? "success" : ""),
    "a win and its card twice feel like",
    felt.join(),
  );
};

/* ---------- all of it, a few at a time ---------- */
const jobs = [];
for (const g of games)
  jobs.push({
    run: (b) => visit(b, `last release ${g}`, SIZES[0], slow(g), slow(g) ? unseen(olderVersion(g)) : olderVersion(g)),
  });
for (const size of SIZES) {
  for (const g of games) {
    const few = slow(g);
    jobs.push(
      { few, run: (b) => visit(b, `${g} first`, size, few, first(g)) },
      { few, run: (b) => visit(b, `${g} again`, size, few, again(g)) },
    );
    if (LEVELS[g]) jobs.push({ few, run: (b) => visit(b, `${g} badges`, size, few, badges(g)) });
    if (SETS[g]?.length > 1 && size === SIZES[0])
      jobs.push({ few, run: (b) => visit(b, `${g} says more`, size, few, saysMore(g)) });
    if (g !== "one-week-at-the-court" && size === SIZES[0])
      jobs.push({ few, run: (b) => visit(b, `${g} told`, size, few, told(g), toResults) });
  }
  if (games.includes("pull-the-pin")) jobs.push({ run: (b) => visit(b, "send a try", size, false, sendTry, toWorker) });
  if (games.includes("pull-the-pin"))
    for (const k of [0, 1, 2]) jobs.push({ run: (b) => visit(b, `coins ${k + 1}`, size, false, heaps(k)) });
  if (games.includes("pull-the-pin")) jobs.push({ run: (b) => visit(b, "way out", size, false, wayOut) });
  if (games.includes("pull-the-pin")) {
    jobs.push({ run: (b) => visit(b, "news switch", size, false, newsSwitch, (r) => r.url() === NEWS) });
    jobs.push({ run: (b) => visit(b, "in Telegram", size, false, unseen(inTelegram), (r) => r.url() === cards) });
  }
  if (games.includes("pull-the-pin"))
    jobs.push(
      { run: (b) => visit(b, "in step", size, false, inStep, toDevices) },
      { run: (b) => visit(b, "in step in Telegram", size, false, inStepInTelegram, toDevices) },
    );
  if (games.includes("pull-the-pin"))
    jobs.push({ run: (b) => visit(b, "how it went", size, false, howItWent, toResults) });
  jobs.push({
    run: (b) => visit(b, "how it went in the app", size, false, howItWentInTheApp, (r) => r.url().startsWith(APP)),
  });
  if (games.includes("pull-the-pin") && size === SIZES[0])
    jobs.push(
      { run: (b) => visit(b, "how it went in Telegram", size, false, howItWentInTelegram, toResults) },
      { run: (b) => visit(b, "nobody plays", size, false, nobodyPlays, toResults) },
    );
  /* whole flows, from the chat with the bot into the games and back */
  if (games.includes("pull-the-pin"))
    for (const name of Object.keys(flows))
      if (!flows[name].once || size === SIZES[0])
        jobs.push({
          run: async (b) => {
            for (const words of await flow(b, name, size, pictures))
              bad.push(`Telegram, ${name} ${size.join("x")}: ${words}`);
          },
        });
  if (games.includes("pull-the-pin") && size === SIZES[0])
    jobs.push({ run: (b) => visit(b, "late account", size, false, lateAccount) });
  if (games.includes("gears-at-the-gate"))
    jobs.push({ run: (b) => visit(b, "not cut off", size, false, notCutOff, toDevices) });
  if (games.includes("gears-at-the-gate"))
    jobs.push(
      { run: (b) => visit(b, "in the fight", size, false, inTheFight) },
      { run: (b) => visit(b, "no place", size, false, noPlace) },
      { run: (b) => visit(b, "half a machine", size, false, halfMachine) },
      { run: (b) => visit(b, "not yet", size, false, notYet) },
      { run: (b) => visit(b, "no jam", size, false, noJam) },
      { run: (b) => visit(b, "own way", size, false, ownWay) },
      { run: (b) => visit(b, "two belts", size, false, twoBelts) },
    );
  if (games.includes("the-old-house")) jobs.push({ run: (b) => visit(b, "third letter", size, false, thirdLetter) });
  if (games.includes("freezing-town"))
    jobs.push(
      { run: (b) => visit(b, "small fires", size, false, smallFires) },
      { run: (b) => visit(b, "cold house", size, false, coldHouse) },
      { run: (b) => visit(b, "side by side", size, false, sideBySide) },
    );
  if (games.includes("army-and-gates"))
    jobs.push({ few: true, run: (b) => visit(b, "railings", size, 1500, railings) });
  if (games.includes("the-little-hotel")) {
    jobs.push({ run: (b) => visit(b, "long night", size, false, longNight) });
    jobs.push({ run: (b) => visit(b, "across the street", size, false, acrossTheStreet) });
    jobs.push({ run: (b) => visit(b, "hands free again", size, false, handsFreeAgain) });
  }
  for (const [game, it, ...says] of [
    [
      "in-the-tall-grass",
      "grass",
      "Catch them ALL!!",
      "So CUTE!!!",
      "Only 1% stay in the grass!",
      "WHY does he go THERE?!",
      "IT CAUGHT YOU!!!",
    ],
    [
      "slide-the-glass",
      "bar",
      "Only 1% can serve a drink!",
      "TOO HARD!!",
      "SO EASY! Watch me!",
      "THE CAT!!",
      "Now for real!!",
      "WHYYY??",
    ],
    [
      "the-sushi-belt",
      "belt",
      "Only 1% can feed them ALL!",
      "He wants the EGG? Give him FISH!",
      "MORE PLATES!!!",
      "WHY is nobody EATING?!",
    ],
  ])
    if (games.includes(game))
      jobs.push({ run: (b) => visit(b, `ad to its end, ${game}`, size, false, adToItsEnd(game, it, says)) });
  if (games.includes("slide-the-glass")) jobs.push({ run: (b) => visit(b, "more bars", size, false, moreBars) });
  if (games.includes("slide-the-glass")) jobs.push({ run: (b) => visit(b, "sign and card", size, false, signAndCard) });
  if (games.includes("evolution-run"))
    jobs.push({ few: true, run: (b) => visit(b, "needed no more", size, true, neededNoMore) });
  if (games.includes("two-down-the-slide"))
    jobs.push({ few: true, run: (b) => visit(b, "late finger", size, true, lateFinger) });
  if (games.includes("slide-the-glass")) jobs.push({ run: (b) => visit(b, "in time", size, false, inTime) });
  if (games.includes("slide-the-glass")) jobs.push({ run: (b) => visit(b, "evening ends", size, false, eveningEnds) });
  if (games.includes("slide-the-glass")) jobs.push({ run: (b) => visit(b, "full tables", size, false, fullTables) });
  if (games.includes("slide-the-glass")) jobs.push({ run: (b) => visit(b, "on the house", size, false, onTheHouse) });
  if (games.includes("fins-or-shoes")) jobs.push({ run: (b) => visit(b, "swap stalls", size, false, swapStalls) });
  if (games.includes("bucket-brigade")) {
    jobs.push({ run: (b) => visit(b, "too long", size, false, tooLong) });
    jobs.push({ run: (b) => visit(b, "too early", size, false, tooEarly) });
  }
  if (games.includes("from-nobody-to-boss")) jobs.push({ run: (b) => visit(b, "no shoes", size, false, noShoes) });
  if (games.includes("from-nobody-to-boss")) jobs.push({ run: (b) => visit(b, "overnight", size, false, overnight) });
  if (games.includes("from-nobody-to-boss") || games.includes("judge-under-the-tree"))
    jobs.push({ run: (b) => visit(b, "back in the middle", size, false, backInTheMiddle) });
  if (games.includes("king-on-the-wall"))
    jobs.push({ run: (b) => visit(b, "signpost", size, false, unseen(signpost)) });
  for (const g of games)
    if (LONG_NAMES[g]) jobs.push({ run: (b) => visit(b, `long name ${g}`, size, false, unseen(wholeNames(g))) });
  for (const g of games) {
    if (JUST_LOST[g]) jobs.push({ run: (b) => visit(b, `tapping on ${g}`, size, false, unseen(tappingOn(g))) });
    if (WON[g]) jobs.push({ run: (b) => visit(b, `tapping on, won ${g}`, size, false, unseen(tappingOn(g, WON[g]))) });
  }
  for (const g of games) {
    if (JUST_OVER[g])
      jobs.push({ run: (b) => visit(b, `still tapping ${g}`, size, false, unseen(stillTapping(g, JUST_OVER))) });
    if (ALSO_LOST[g])
      jobs.push({ run: (b) => visit(b, `still tapping, lost ${g}`, size, false, unseen(stillTapping(g, ALSO_LOST))) });
  }
  if (games.includes("from-nobody-to-boss"))
    jobs.push({ run: (b) => visit(b, "back and the card", size, false, backAndTheCard) });
  if (games.includes("something-is-wrong"))
    jobs.push({ run: (b) => visit(b, "nothing else was wrong", size, false, nothingElse) });
  if (games.includes("the-last-train"))
    jobs.push({ run: (b) => visit(b, "back at the station", size, false, backAtTheStation) });
  if (games.includes("the-last-train"))
    jobs.push({ run: (b) => visit(b, "under the footbridge", size, false, underTheFootbridge) });
  if (games.includes("the-last-train"))
    jobs.push({ run: (b) => visit(b, "nothing left to eat", size, false, nothingLeftToEat) });
  for (const g of games)
    if (JUST_WON[g])
      jobs.push({ run: (b) => visit(b, `won and gone ${g}`, size, false, unseen(goneBeforeTheCard(g))) });
  for (const g of games)
    if (DAILY[g]) jobs.push({ run: (b) => visit(b, `over midnight ${g}`, size, false, overMidnight(g)) });
  if (games.includes("escape-the-zombies"))
    jobs.push(
      { run: (b) => visit(b, "floor of the day", size, false, floorOfTheDay) },
      { run: (b) => visit(b, "lost long ago", size, false, lostLongAgo) },
      { run: (b) => visit(b, "much that is new", size, false, muchThatIsNew) },
    );
  if (games.includes("in-the-tall-grass"))
    jobs.push({ run: (b) => visit(b, "lost in the grass", size, false, lostInTheGrass) });
  if (games.includes("from-nobody-to-boss"))
    jobs.push({ run: (b) => visit(b, "day of the day", size, false, dayOfTheDay) });
  if (games.includes("after-the-rain")) jobs.push({ run: (b) => visit(b, "wrong door", size, false, wrongDoor) });
  if (games.includes("after-the-rain")) jobs.push({ run: (b) => visit(b, "washed off", size, false, washedOff) });
  if (games.includes("magicians-rings")) jobs.push({ run: (b) => visit(b, "rings apart", size, false, ringsApart) });
  if (games.includes("the-short-runway")) {
    jobs.push({ run: (b) => visit(b, "short runway", size, false, shortRunway) });
    jobs.push({ run: (b) => visit(b, "before the runway", size, false, beforeTheRunway) });
    jobs.push({ run: (b) => visit(b, "post on the way", size, false, postOnTheWay) });
  }
  if (games.includes("the-bus-that-grows"))
    jobs.push(
      { run: (b) => visit(b, "special wishes", size, false, specialWishes) },
      { run: (b) => visit(b, "right advice", size, false, rightAdvice) },
    );
  if (games.includes("the-long-net"))
    jobs.push({ run: (b) => visit(b, "the long net", size, false, unseen(theLongNet)) });
  if (games.includes("the-long-net"))
    jobs.push({ run: (b) => visit(b, "second winter", size, false, unseen(secondWinter)) });
  for (const [g, how] of Object.entries(STEERED))
    if (games.includes(g))
      jobs.push({ run: (b) => visit(b, `back while drawing ${g}`, size, false, unseen(backWhileDragging(g, ...how))) });
  if (games.includes("one-more-soldier"))
    jobs.push(
      { few: true, run: (b) => visit(b, "three places", size, true, oneMoreSoldier) },
      { few: true, run: (b) => visit(b, "burning pitch", size, true, burningPitch) },
      { few: true, run: (b) => visit(b, "follow the nearest", size, true, followNearest) },
      { few: true, run: (b) => visit(b, "fire and red plates", size, true, unseen(fireAndRed)) },
    );
  if (games.includes("the-last-chest"))
    jobs.push({ few: true, run: (b) => visit(b, "a night at the chest", size, true, theLastChest) });
  if (games.includes("mind-the-gap"))
    jobs.push(
      { few: true, run: (b) => visit(b, "walls and a gap", size, true, mindTheGap) },
      { few: true, run: (b) => visit(b, "fires and ponds", size, true, firesAndPonds) },
    );
  if (games.includes("judge-under-the-tree")) {
    jobs.push({ run: (b) => visit(b, "no guess", size, false, noGuess) });
    jobs.push({ run: (b) => visit(b, "hand to hand", size, false, handToHand) });
    jobs.push({ run: (b) => visit(b, "names to read", size, false, namesToRead) });
  }
  if (games.includes("the-mending-shop"))
    jobs.push({ run: (b) => visit(b, "back from the edge", size, false, backFromTheEdge) });
  if (games.includes("one-week-at-the-court")) {
    jobs.push({ run: (b) => visit(b, "across the river", size, false, acrossTheRiver) });
    jobs.push({ run: (b) => visit(b, "tapped through", size, false, tappedThrough) });
    jobs.push({ run: (b) => visit(b, "quotes a lie", size, false, quotesALie) });
  }
  if (games.includes("the-plague-doctor"))
    jobs.push(
      { run: (b) => visit(b, "next town", size, false, nextTown) },
      { run: (b) => visit(b, "town still to save", size, false, townStillToSave) },
    );
  if (games.includes("the-plague-doctor"))
    jobs.push({ run: (b) => visit(b, "wish at the end", size, false, wishAtTheEnd) });
  if (games.includes("the-last-train"))
    jobs.push({ run: (b) => visit(b, "back to a station", size, false, backToAStation) });
  if (games.includes("save-the-dog")) jobs.push({ run: (b) => visit(b, "empty pot", size, false, emptyPot) });
  if (games.includes("hold-the-path"))
    jobs.push({ run: (b) => visit(b, "no barracks", size, false, unseen(noBarracks)) });
  if (games.includes("hold-the-path")) jobs.push({ run: (b) => visit(b, "iron gate", size, false, unseen(ironGate)) });
  if (games.includes("whole-cakes-only")) jobs.push({ run: (b) => visit(b, "fewer plates", size, false, fewerPlates) });
  if (games.includes("the-winter-clearing"))
    jobs.push({ run: (b) => visit(b, "sign prices", size, false, signPrices) });
  if (games.includes("the-winter-clearing")) jobs.push({ run: (b) => visit(b, "last maps", size, false, lastMaps) });
  if (games.includes("the-winter-clearing"))
    jobs.push({ run: (b) => visit(b, "what is missing", size, false, lanternWaits) });
  if (games.includes("the-winter-clearing") && games.includes("the-plague-doctor"))
    jobs.push({ run: (b) => visit(b, "kept days", size, false, keptDays) });
  if (games.includes("hold-the-path")) jobs.push({ run: (b) => visit(b, "who am I", size, false, unseen(whoAmI)) });
  if (games.includes("evolution-run"))
    jobs.push(
      { few: true, run: (b) => visit(b, "own lane", size, true, ownLane) },
      { run: (b) => visit(b, "lands", size, false, unseen(lands)) },
      { run: (b) => visit(b, "crossed", size, false, unseen(crossed)) },
    );
  for (const g of ["save-the-dog", "pull-the-pin"].filter((g) => games.includes(g)))
    jobs.push({ run: (b) => visit(b, `folded list ${g}`, size, false, foldedList(g)) });
  if (games.includes("picnic-panic")) jobs.push({ run: (b) => visit(b, "bug first", size, false, bugFirst) });
  if (games.includes("picnic-panic")) jobs.push({ run: (b) => visit(b, "squashing on", size, false, squashingOn) });
  if (games.includes("picnic-panic")) jobs.push({ run: (b) => visit(b, "rich enough", size, false, richEnough) });
  if (games.includes("picnic-panic")) jobs.push({ run: (b) => visit(b, "last tables", size, false, lastTables) });
  if (games.includes("drive-the-digger"))
    jobs.push(
      { run: (b) => visit(b, "where it lies", size, false, whereItLies) },
      { run: (b) => visit(b, "no way down", size, false, noWayDown) },
      { run: (b) => visit(b, "powder barrels", size, false, powderBarrels) },
    );
  for (const g of Object.keys(PUSHED))
    if (games.includes(g)) jobs.push({ run: (b) => visit(b, `pushed aside ${g}`, size, false, pushedAside(g)) });
  if (games.includes("army-and-gates"))
    jobs.push({ few: true, run: (b) => visit(b, "no quick erase", size, 50, noQuickErase) });
  for (const g of ["army-and-gates", "picnic-panic"])
    if (games.includes(g)) jobs.push({ run: (b) => visit(b, `reward kept ${g}`, size, false, unseen(rewardKept(g))) });
  for (const g of ["army-and-gates", "picnic-panic"])
    if (games.includes(g) && size === SIZES[0])
      jobs.push({ run: (b) => visit(b, `reward felt ${g}`, size, false, unseen(rewardFelt(g))) });
  if (games.includes("small-fish-big-sea")) jobs.push({ run: (b) => visit(b, "what it was", size, false, whatItWas) });
  if (games.includes("small-fish-big-sea")) jobs.push({ run: (b) => visit(b, "black ink", size, false, blackInk) });
  if (games.includes("bring-the-sheep-home")) jobs.push({ run: (b) => visit(b, "last field", size, false, lastField) });
  if (games.includes("bring-the-sheep-home")) jobs.push({ run: (b) => visit(b, "tap ahead", size, false, tapAhead) });
  if (games.includes("the-sushi-belt")) jobs.push({ run: (b) => visit(b, "steps back", size, false, stepsBack) });
  if (games.includes("the-sushi-belt"))
    jobs.push({ run: (b) => visit(b, "back under the card", size, false, backUnderTheCard) });
  if (games.includes("three-tools")) jobs.push({ run: (b) => visit(b, "an old card", size, false, oldCard) });
  if (games.includes("under-the-sand"))
    jobs.push(
      { run: (b) => visit(b, "faces", size, false, faces) },
      { run: (b) => visit(b, "nobody builds", size, false, nobodyBuilds) },
      { run: (b) => visit(b, "plates", size, false, plates) },
    );
  if (games.includes("everything-fits"))
    jobs.push({ run: (b) => visit(b, "ad after a home", size, false, adAfterHome) });
  if (games.includes("two-down-the-slide"))
    jobs.push(
      { few: true, run: (b) => visit(b, "two fingers", size, true, twoFingers) },
      { few: true, run: (b) => visit(b, "two ways", size, true, twoWays) },
    );
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "a week at sea", size, false, aWeekAtSea) });
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "gum and noise", size, false, gumAndNoise) });
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "told in time", size, false, toldInTime) });
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "earn or learn", size, false, earnOrLearn) });
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "with her hands", size, false, withHerHands) });
  if (games.includes("quiet-nights"))
    jobs.push({ run: (b) => visit(b, "everything at once", size, false, everythingAtOnce) });
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "two who snore", size, false, twoWhoSnore) });
  if (games.includes("quiet-nights")) jobs.push({ run: (b) => visit(b, "week left", size, false, weekLeft) });
  if (games.includes("quiet-nights"))
    jobs.push({ run: (b) => visit(b, "coming and going", size, false, comingAndGoing) });
  if (games.includes("everything-fits")) jobs.push({ run: (b) => visit(b, "whose room", size, false, whoseRoom) });
  if (games.includes("everything-fits")) jobs.push({ run: (b) => visit(b, "half a home", size, false, halfAHome) });
  if (games.includes("everything-fits")) jobs.push({ run: (b) => visit(b, "two floors", size, false, twoFloors) });
  if (games.includes("the-little-hotel"))
    jobs.push(
      { run: (b) => visit(b, "more on tiles", size, false, moreOnTiles) },
      { run: (b) => visit(b, "hearts", size, false, hearts) },
      { run: (b) => visit(b, "sending", size, false, sends) },
      { run: (b) => visit(b, "older browser", size, false, olderBrowser) },
      { run: (b) => visit(b, "near pictures", size, false, nearPictures) },
    );
  if (games.includes("save-the-king")) jobs.push({ run: (b) => visit(b, "luggage", size, false, luggage) });
  if (games.includes("save-the-king")) jobs.push({ run: (b) => visit(b, "green first", size, false, greenFirst) });
  if (games.includes("spell-your-way-out"))
    jobs.push({ run: (b) => visit(b, "made in Turkish", size, false, madeInTurkish) });
  for (const g of ["spell-your-way-out", "spell-your-way-out-tr", "spell-your-way-out-fa"])
    if (games.includes(g)) jobs.push({ run: (b) => visit(b, `way on in sight ${g}`, size, false, wayOnInSight(g)) });
  if (games.includes("spell-your-way-out-fa"))
    jobs.push({ run: (b) => visit(b, "made in Persian", size, false, madeInPersian) });
  if (games.includes("save-the-king")) jobs.push({ run: (b) => visit(b, "same move", size, false, sameMove) });
  if (games.includes("spell-your-way-out"))
    jobs.push({ run: (b) => visit(b, "what he carries", size, false, carries) });
  if (games.includes("save-the-king")) jobs.push({ run: (b) => visit(b, "last one in", size, false, lastOneIn) });
  if (games.includes("save-the-king")) jobs.push({ run: (b) => visit(b, "downhill", size, false, downhill) });
  if (games.includes("dig-to-the-fish")) jobs.push({ run: (b) => visit(b, "ducks", size, false, ducks) });
  if (games.includes("dig-to-the-fish")) jobs.push({ run: (b) => visit(b, "sponges", size, false, sponges) });
  if (size === SIZES[0])
    for (const [name, go] of spoken(games, origin + SITE))
      jobs.push({ run: (b) => visit(b, name, size, false, unseen(go)) });
  if (games.includes("number-tower") && size === SIZES[0])
    jobs.push({ run: (b) => visit(b, "signs", size, false, signs) });
  if (games.includes("the-plague-doctor")) jobs.push({ run: (b) => visit(b, "torn book", size, false, tornBook) });
  if (games.includes("the-plague-doctor")) jobs.push({ run: (b) => visit(b, "one roof", size, false, oneRoof) });
  if (games.includes("the-plague-doctor") && size === SIZES[0])
    jobs.push({ run: (b) => visit(b, "an older app, linked", size, false, olderApp, toDevices) });
  if (games.includes("keep-them-warm")) jobs.push({ run: (b) => visit(b, "neighbours", size, false, neighbours) });
  if (games.includes("keep-them-warm")) jobs.push({ run: (b) => visit(b, "wind turns", size, false, windTurns) });
  if (games.includes("keep-them-warm"))
    jobs.push({ run: (b) => visit(b, "last good hour", size, false, lastGoodHour) });
  if (games.includes("keep-them-warm")) jobs.push({ run: (b) => visit(b, "storm card", size, false, stormCard) });
  if (games.includes("number-tower")) jobs.push({ run: (b) => visit(b, "snowmen", size, false, snowmen) });
  if (games.includes("number-tower")) jobs.push({ run: (b) => visit(b, "lost rooms ago", size, false, lostRoomsAgo) });
  if (games.includes("number-tower")) jobs.push({ run: (b) => visit(b, "falling towers", size, false, fallingTowers) });

  if (games.includes("save-the-dog"))
    jobs.push(
      { run: (b) => visit(b, "send a line", size, false, sendLine, toWorker) },
      { run: (b) => visit(b, "changed level", size, false, changedLevel) },
      { run: (b) => visit(b, "bulb waits", size, false, bulbWaits) },
      { run: (b) => visit(b, "flower losses", size, false, flowerLosses) },
      { run: (b) => visit(b, "ink pot", size, false, inkPot) },
    );
  if (!only.length)
    for (const [name, data] of [
      ["start first", {}],
      ["start again", stored],
    ])
      jobs.push({
        run: (b) =>
          visit(b, name, size, false, async (page, check, look) => {
            await page.goto(home);
            await page.evaluate((s) => Object.assign(localStorage, s), data);
            await page.reload();
            await look("page");
            check((await page.locator("ul a.game").count()) === ALL.length, "does not list every game");
            check(!(await page.isVisible("#more")), "has the buttons that only work inside Telegram");
            check(
              await page.evaluate(() =>
                [...document.images].every((i) => !i.currentSrc || (i.complete && i.naturalWidth)),
              ),
              "a picture is broken",
            );
            await page.click("#settings");
            await page.waitForSelector("#begin:visible");
            await look("settings");
            if (name === "start again") await move(page, check, look);
            await page.click(".back");
            await page.click("footer a[href='credits.html']");
            await page.waitForSelector("details");
            await look("credits");
          }),
      });
}
/** One visit with internet, then none, then a new version of the website. */
const offline = async (browser) => {
  const say = (...t) => bad.push(`offline: ${t.join(" ")}`),
    waiting = new Set(),
    site = http.createServer((req, res) => {
      /* gone: the connection breaks. slow: no answer at all, as on a bad train line */
      if (gone === "slow") return void waiting.add(res);
      if (gone) return void req.socket.destroy();
      const file = new URL(req.url, "http://x").pathname.slice(SITE.length);
      if (file in other) return void res.writeHead(200, other[file].head).end(other[file].body);
      answer(req, res);
    });
  await new Promise((ready) => site.listen(0, "127.0.0.1", ready));
  const start = `http://127.0.0.1:${site.address().port}${SITE}`,
    context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }),
    page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on("pageerror", (e) => say("page error:", e.message));
  const kept = () => page.evaluate(async () => (await (await caches.open("the-ad-was-true")).keys()).length);
  try {
    /* somebody follows a link straight into one game */
    await page.goto(`${start}number-tower/index.html`);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const files = await kept();
    gone = true;
    await page.goto(start);
    if ((await page.locator("ul a.game").count()) !== ALL.length) say("the start page misses games");
    await page.waitForSelector("#offline:visible");
    /* each one comes when somebody gets near it */
    const missing = await page.evaluate(async () => {
      const left = [];
      for (const img of document.querySelectorAll(".pic img")) {
        img.scrollIntoView({ block: "center" });
        for (let i = 0; i < 100 && !(img.complete && img.naturalWidth); i++)
          await new Promise((ok) => setTimeout(ok, 50));
        if (!img.naturalWidth) left.push(img.dataset.src);
      }
      return left;
    });
    if (missing.length) say("the start page misses pictures:", missing.join(", "));
    if (!(await page.evaluate(async () => (await document.fonts.load('20px "Luckiest Guy"')).length)))
      say("the font is missing");
    for (const g of [...ALL.map((g) => `${g}/`), "settings.html", "credits.html"]) {
      await page.goto(start + g);
      if (!(await page.evaluate(() => !!window.between && !!document.querySelector("button, details"))))
        say(g, "does not open");
    }
    gone = "slow";
    await page.goto(`${start}save-the-dog/index.html`);
    await page.waitForSelector("#skip:visible");
    for (const r of waiting) r.destroy();
    /* a new version: seen at once, and kept for the next time without internet */
    gone = false;
    const html = readFileSync(join(DIST, "index.html"), "utf8").replace("<title>", "<title>New: "),
      sum = (t) => createHash("sha256").update(t).digest("hex"),
      worker = readFileSync(join(DIST, "sw.js"), "utf8");
    other = {
      "index.html": { head: { "content-type": "text/html" }, body: html },
      "sw.js": { head: { "content-type": "text/javascript" }, body: worker },
    };
    /* first the page without its list, as when the two do not arrive together */
    await page.goto(`${start}index.html`);
    if (!(await page.title()).startsWith("New: ")) say("an old version, with internet");
    other["sw.js"].body = worker.replace(/("index.html": ")\w+/, `$1${sum(html)}`);
    await page.goto(`${start}index.html`);
    const arrived = () =>
      page.evaluate(
        async (h) => (await (await caches.open("the-ad-was-true")).keys()).some((r) => r.url.endsWith(h)),
        sum(html),
      );
    /* the new list has arrived when its files are here and the old ones are gone */
    for (let i = 0; i < 50 && !((await arrived()) && (await kept()) === files); i++) await page.waitForTimeout(200);
    if (!(await arrived()) || (await kept()) !== files) say("keeps", await kept(), "files, not", files, "new ones");
    gone = true;
    await page.goto(`${start}index.html`);
    if (!(await page.title()).startsWith("New: ")) say("the old version, without internet");
    /* a language is kept from the moment somebody uses it, and only that one */
    gone = false;
    await page.goto(`${start}dig-to-the-fish/index.html?language=fa`);
    const spoken = () =>
      page.evaluate(async () =>
        (await (await caches.open("the-ad-was-true")).keys())
          .map((r) => /languages\/(\w+)/.exec(r.url)?.[1])
          .filter(Boolean),
      );
    for (let i = 0; i < 50 && !(await spoken()).length; i++) await page.waitForTimeout(200);
    await page.waitForTimeout(500);
    gone = true;
    await page.goto(`${start}dig-to-the-fish/index.html`);
    if ((await page.evaluate(() => document.documentElement.lang)) !== "fa")
      say("the language is gone, without internet");
    if (
      !(await page.evaluate(async () =>
        (await document.fonts.load('800 20px "Luckiest Guy"', "گچ")).every((f) => f.status === "loaded"),
      ))
    )
      say("the letters of the language are missing");
    if ((await spoken()).some((l) => l !== "fa")) say("keeps languages that nobody uses:", (await spoken()).join());
  } catch (e) {
    say(e.message.split("\n")[0]);
  }
  await context.close();
  site.closeAllConnections();
  site.close();
};
if (!only.length) jobs.push({ run: offline });
const began = performance.now();
const work = async (list) => {
  const browser = await launch(list === heavy ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : []);
  for (let job; (job = list.shift());) await job.run(browser);
  await browser.close();
};
/* a browser draws everything in one process, so everyone who works here gets their own */
const heavy = mine(jobs.filter((j) => j.few)),
  light = mine(jobs.filter((j) => !j.few)),
  many = heavy.length + light.length;
const some = Math.max(2, Math.min(6, Math.floor(availableParallelism() / 2)));
await Promise.all([...Array(some).fill(heavy), ...Array(some + 1).fill(light)].map(work));
server.close();
for (const words of new Set(pretend.problems)) bad.push(`in Telegram: ${words}`);
if (wanted && left === many) bad.push(`no visit has "${wanted}" in its name`);
if (bad.length) {
  console.log(bad.map((b) => `BAD ${b}`).join("\n"));
  process.exit(1);
}
console.log(
  `browser: ${many - left}${parts > 1 ? ` of ${jobs.length}` : ""} visits without an error, ${Math.round((performance.now() - began) / 1000)} s`,
);
