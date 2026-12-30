// What players do in Telegram, from the first tap to the end: the chat with the real Worker and the real pages, in the pretend Telegram
// of pretend.mjs. Part of `pnpm browser`. Alone, after a build:
//   node telegram/flows.mjs                  all of them on both screens
//   node telegram/flows.mjs progress wish    only those whose name begins like this. PICTURES=out/look keeps pictures
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { make as makeDevices } from "../devices/here.mjs";
import { DIST, tiles } from "../tools/lib.mjs";
import { BOT, SITE, telegram } from "./pretend.mjs";

const DEVICES = "https://devices.test",
  files = (path) => {
    const f = join(DIST, path);
    return f.startsWith(DIST) && existsSync(f) ? readFileSync(f) : null;
  },
  /** The pages ask the Worker for linked devices at its real address. Here it gets one that only the tests know. */
  toDevices = (path) => {
    const body = files(path);
    return body && /^(settings\.html|lib\/devices\.js)$/.test(path)
      ? `${body}`.replace(/const AT = "[^"]*"/, () => `const AT = "${DEVICES}"`)
      : body;
  };
const until = async (t, what, f, tries = 90) => {
    for (let i = 0; i < tries; i++) {
      if (await Promise.resolve(f()).catch(() => false)) return true;
      await new Promise((ok) => setTimeout(ok, 100));
    }
    t.check(false, what);
    return false;
  },
  /** Plays a level of Pull the pin to its end, with the game's own help. */
  win = async (t, w, id = "the-door") => {
    await until(t, "Pull the pin doesn't open", () => w.page.evaluate(() => !!window.pin?.ORDER));
    if (await w.page.isVisible("#skip")) await w.page.click("#skip");
    await w.page.evaluate((id) => pin.go(id), id);
    await w.page.evaluate(() => {
      const { pins, level } = pin.sim;
      for (const id of level.solution) {
        const key = `${pins.filter((p) => !p.pulled).findIndex((p) => p.id === id) + 1}`;
        window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        for (let n = 0; n < 50 && pin.mode === "play"; n++) pin.tick(0.1);
      }
      for (let n = 0; n < 200 && pin.mode === "play"; n++) pin.tick(0.1);
    });
    await until(t, `${id} is not won`, async () => (await stars(w)) !== "{}" && (await stars(w)).includes(id));
  },
  stars = (w, game = "pullpin") =>
    w.page.evaluate((k) => JSON.stringify(JSON.parse(localStorage[k] ?? "{}").done ?? {}), game),
  count = (w) => w.page.locator("#pin").textContent();

export const flows = {
  /** 1. Somebody new, up to the star that is still there the next day. */
  "a new player": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size);
    await phone.link(`https://t.me/${BOT}?start`);
    t.check(ann.said() && !ann.said().includes("Ann"), "the first words are", ann.said());
    let w = await phone.tap("Play");
    await w.page.waitForSelector("#pin", { state: "attached" });
    await t.look(w, "start");
    await w.page.click(`ul a[href="pull-the-pin/index.html"]`);
    await w.page.waitForSelector("#skip:visible");
    await w.page.click("#skip");
    await win(t, w);
    const won = await stars(w);
    await t.look(w, "won");
    await w.close();
    w = await phone.tap("Play");
    await until(t, "the star is gone after closing the window", async () => (await stars(w)) === won);
    t.check(await w.page.isVisible("#last"), "the start page doesn't offer to carry on");
    await w.close();
    /* a new phone with the same account */
    const other = await ann.phone(t.phones, t.size);
    w = await other.window();
    await until(t, "a new phone doesn't have the star", async () => (await stars(w)) === won);
  },
  /** 2. The lists, the surprise, and the name from an ad. */
  "the lists": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      list = tiles();
    await ann.write("/games");
    const kinds = [...ann.said().matchAll(/^\/(\w+)$/gm)].map((m) => m[1]);
    t.check(kinds.length > 2, "/games names no kinds:", ann.said());
    const surprise = await phone.tap("Surprise me");
    await until(t, "Surprise me opens no game", () =>
      /\/[a-z-]+\/index\.html$/.test(surprise.page.url().split("#")[0]),
    );
    await surprise.close();
    await ann.write(`/${kinds[0]}`);
    const [first] = ann.buttons(),
      game = await phone.tap(first.text);
    t.check(
      list.some((g) => g.title === first.text && game.page.url().includes(`/${g.game}/`)),
      first.text,
      "opens",
      game.page.url(),
    );
    await game.page.waitForSelector("#skip:visible, .go:visible, canvas");
    await game.close();
    await ann.write("homescapes");
    t.check(ann.said().startsWith("Ads for Homescapes"), "a name from an ad gives", ann.said());
    const like = await phone.tap(ann.buttons()[0].text);
    t.check(like && !like.page.url().endsWith("ad-was-true/"), "the game like the ad opens", like?.page.url());
  },
  /** 3. Links that somebody was sent. */
  links: async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      w = await phone.link(`https://t.me/${BOT}?startapp=save-the-dog`);
    await until(t, "a link to a game doesn't open it", () => w.page.url().includes("/save-the-dog/"));
    await w.page.waitForSelector("#skip:visible");
    await w.back();
    await until(t, "Back out of a game from a link doesn't lead to the start page", () =>
      /ad-was-true\/(index\.html)?$/.test(w.page.url().split(/[?#]/)[0]),
    );
    await until(
      t,
      "the start page keeps Telegram's Back button",
      () => !w.asked("web_app_setup_back_button").is_visible,
    );
    await w.back();
    t.check(w.page.isClosed(), "Back on the start page doesn't close the window");
    await phone.link(`https://t.me/${BOT}?start=save-the-dog`);
    const g = tiles().find((q) => q.game === "save-the-dog");
    t.check(ann.said().startsWith(g.title), "a link to the bot with a game says", ann.said());
    const again = await phone.tap("Play");
    t.check(again.page.url().includes("/save-the-dog/"), "and Play opens", again.page.url());
  },
  /** 4. Progress from the website, on a phone where the game was never opened and on one where it was. #292 */
  "progress from the website": async (t) => {
    const web = await t.browser.newContext({ viewport: t.size, serviceWorkers: "block" });
    await web.route(`${SITE}**`, (r) => {
      const path = new URL(r.request().url()).pathname.slice(new URL(SITE).pathname.length) || "index.html",
        body = files(path);
      return body ? r.fulfill({ body, contentType: t.type(path) }) : r.fulfill({ status: 404 });
    });
    const site = await web.newPage();
    await site.goto(`${SITE}settings.html`);
    await site.evaluate(() => (localStorage.pullpin = '{"done":{"the-door":3,"the-floor":2},"seen":true}'));
    await site.reload();
    await site.click("#copy");
    await site.waitForSelector("#mine:visible");
    const code = await site.inputValue("#mine");
    await web.close();
    t.check(code.startsWith("ADTRUE"), "the code is", code.slice(0, 20));
    for (const before of [false, true]) {
      const ann = t.tg.person(),
        phone = await ann.phone(t.phones, t.size);
      if (before) {
        const w = await phone.window(`${SITE}pull-the-pin/index.html`);
        await w.page.waitForSelector("#skip:visible");
        await w.page.click("#skip");
        await w.close();
      }
      /* somebody sends the code itself: the bot can't load it, and says where */
      await ann.write(code);
      t.check(/paste/i.test(ann.said()), "a code in the chat gives", ann.said());
      await ann.write("/progress");
      let w = await phone.tap("Paste my progress");
      await until(t, "Paste my progress doesn't open Settings", () => w.page.url().includes("settings.html"));
      await w.page.fill("#code", code);
      await w.page.click("#load");
      await w.page.waitForSelector("#both:visible, #yes:visible");
      if (!before) await t.look(w, "paste");
      await w.page.click((await w.page.isVisible("#both")) ? "#both" : "#yes");
      await until(t, "the code is not loaded", async () => (await stars(w)).includes("the-floor"));
      await w.close();
      w = await phone.window(`${SITE}pull-the-pin/index.html`);
      await until(t, `the game doesn't know the progress, ${before ? "opened" : "never opened"} before`, () =>
        w.page.evaluate(() => pin.save.done["the-floor"] === 2 && pin.save.done["the-door"] === 3),
      );
      await w.close();
      const other = await ann.phone(t.phones, t.size);
      w = await other.window();
      await until(t, "the account doesn't have the progress", async () => (await stars(w)).includes("the-floor"));
      await other.close();
      await phone.close();
    }
  },
  /** 5. Progress from an old app that can't copy it: first the new app, then the code. */
  "progress from an old app": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size);
    await ann.write("/progress");
    const names = ann.buttons().map((b) => b.text);
    t.check(
      names.indexOf("Get the newest app") === 0 && names.includes("Paste my progress"),
      "/progress offers",
      names.join(),
    );
    t.check(/too old/.test(ann.said()) && /Don't uninstall/.test(ann.said()), "/progress says", ann.said());
    await phone.tap("Get the newest app");
    t.check(phone.links.at(-1)?.endsWith("/releases/latest"), "the newest app is at", phone.links.at(-1));
  },
  /** 6. Linked with the website and the app: a win on each side arrives on the others, also while a game is open. #304 */
  linking: async (t) => {
    const w = await makeDevices({ site: new URL(SITE).origin }),
      devices = async (context) => {
        await context.route(`${DEVICES}/**`, async (r) => {
          const a = await w.ask(r.request().postData(), { origin: new URL(SITE).origin });
          await r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body: await a.text() });
        });
      },
      ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      web = await t.browser.newContext({ viewport: t.size, serviceWorkers: "block" });
    t.tg.files = toDevices;
    await devices(phone.context);
    await web.route(`${SITE}**`, (r) => {
      const path = new URL(r.request().url()).pathname.slice(new URL(SITE).pathname.length) || "index.html",
        body = toDevices(path);
      return body ? r.fulfill({ body, contentType: t.type(path) }) : r.fulfill({ status: 404 });
    });
    await devices(web);
    /* the website first: it makes the link */
    const site = await web.newPage(),
      here = { page: site };
    await site.goto(`${SITE}settings.html`);
    await site.evaluate(() => (localStorage.pullpin = '{"done":{"the-door":3},"seen":true}'));
    await site.click("#begin");
    await until(t, "no link code", async () => (await site.inputValue("#link")).startsWith("ADLINK"));
    const code = await site.inputValue("#link");
    let s = await phone.window(`${SITE}settings.html`);
    await s.page.fill("#other", code);
    await s.page.click("#join");
    await s.page.click("#yes");
    await until(t, "Telegram doesn't get what the website has", async () => (await stars(s)).includes("the-door"));
    await t.look(s, "linked");
    await s.close();
    /* a win in Telegram, while the website lies open on the start page */
    await site.goto(SITE);
    const game = await phone.window(`${SITE}pull-the-pin/index.html`);
    await win(t, game, "the-floor");
    /* the window is put away, and somebody goes to the website */
    await game.small();
    await until(
      t,
      "the website doesn't hear of a win in Telegram",
      async () => {
        await site.waitForTimeout(2100);
        await site.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
        return (await stars(here)).includes("the-floor");
      },
      5,
    );
    await game.close();
    /* and the other way round, while the game is open in Telegram */
    const open = await phone.window(`${SITE}pull-the-pin/index.html`);
    await open.page.waitForFunction(() => window.pin);
    await site.evaluate(() => (localStorage.sheep = '{"done":{"b2":2}}'));
    await site.goto(SITE);
    await until(t, "the website doesn't send its win", () => site.evaluate(() => /b2/.test(localStorage["in-step"])));
    await open.back();
    await until(t, "Telegram doesn't hear of a win on the website", async () => {
      await open.large();
      return (await stars(open, "sheep")).includes("b2");
    });
    await open.close();
    /* stopping everywhere leaves everybody their stars */
    s = await phone.window(`${SITE}settings.html`);
    await s.page.waitForSelector("#linked:visible");
    await s.page.click("#end");
    await s.page.click("#yes");
    await until(t, "the copy online stays", () => !w.rows("entries").length);
    t.check((await stars(s)).includes("the-door"), "stopping took the stars");
    await site.goto(`${SITE}settings.html`);
    await until(t, "the website doesn't hear that it is over", () => site.evaluate(() => !localStorage["in-step"]));
    await web.close();
  },
  /** 7. Wishes: more levels, a new game, a word nobody knows, and the fourth of a day. */
  "a wish": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      { game, title, kind } = tiles().find((g) => g.game === "dig-to-the-fish");
    await ann.write("/wish");
    await phone.tap("More levels");
    await phone.tap(kind[0].toUpperCase() + kind.slice(1));
    await phone.tap(title);
    t.check(ann.said().startsWith("Noted"), "a wish for more levels gives", ann.said());
    await ann.write("/wish");
    await phone.tap("A new game");
    await ann.write("one where I tidy up a lighthouse");
    t.check(ann.said().startsWith("Noted"), "a wish for a new game gives", ann.said());
    await ann.write("blorptide saga");
    await phone.tap("Note it as a wish");
    t.check(ann.said().startsWith("Noted"), "an unknown word gives", ann.said());
    await ann.write("/wish a game with owls and lanterns");
    await phone.tap("Note it as a wish");
    t.check(/three wishes/.test(ann.said()), "the fourth wish of a day gives", ann.said());
    const all = t.tg.wishes().map((w) => `${w.kind} ${w.wish}`);
    t.check(
      all.join("|") === `more ${game}|new one where I tidy up a lighthouse|new blorptide saga`,
      "noted are",
      all.join("|"),
    );
  },
  /** 8. Sharing: the card, and the plain link when there is none. */
  sharing: async (t) => {
    const ann = t.tg.person(),
      open = async (how) => {
        const phone = await ann.phone(t.phones, { ...t.size, ...how }),
          w = await phone.window();
        await w.page.evaluate(() => (localStorage.lastGame = '{"game":"pull-the-pin","at":""}'));
        await w.page.reload();
        await w.page.click("#share");
        return w;
      };
    let w = await open({});
    await until(t, "no card is shared", () => w.shared.length === 1);
    const card = w.shared[0];
    t.check(
      card?.reply_markup.inline_keyboard[0][0].url === `https://t.me/${BOT}?startapp=pull-the-pin`,
      "the card leads to",
      card,
    );
    t.check(!w.links.length, "a card and a link as well");
    w = await open({ version: 7 });
    await until(t, "an old Telegram shares no link", () => w.links.at(-1)?.includes("/share/url?url="));
    /* the bot is down */
    const { BOT_TOKEN: token } = t.tg.env;
    delete t.tg.env.BOT_TOKEN;
    w = await open({});
    await until(t, "without the bot no link is shared", () => w.links.at(-1)?.includes("/share/url?url="));
    t.tg.env.BOT_TOKEN = token;
  },
  /** 9. The icon on the home screen, only where it works. */
  "an icon": async (t) => {
    const ann = t.tg.person();
    for (const [icon, there] of [
      ["missed", true],
      ["added", false],
      ["unsupported", false],
    ]) {
      const phone = await ann.phone(t.phones, { ...t.size, icon }),
        w = await phone.window();
      await w.page.evaluate(() => (localStorage.lastGame = '{"game":"pull-the-pin","at":""}'));
      await w.page.reload();
      await w.page.waitForSelector("#more:visible");
      await w.page.waitForTimeout(300);
      t.check(
        (await w.page.isVisible("#icon")) === there,
        `Telegram says "${icon}", and the icon is`,
        there ? "missing" : "offered",
      );
      if (there) {
        await w.page.click("#icon");
        await until(t, "the icon is still offered once it is there", async () => !(await w.page.isVisible("#icon")));
      }
      await phone.close();
    }
  },
  /** The storage in the account is slow, full, or doesn't answer: the games go on, and nothing is lost on the phone. */
  "a bad account": async (t) => {
    for (const mood of ["slow", "full", "silent"]) {
      const ann = t.tg.person(),
        phone = await ann.phone(t.phones, t.size);
      ann.mood = mood;
      let w = await phone.window(`${SITE}pull-the-pin/index.html`);
      await win(t, w);
      const won = await stars(w);
      await w.close();
      w = await phone.window(`${SITE}pull-the-pin/index.html`);
      await until(t, `with an account that is ${mood} the star is gone`, async () => (await stars(w)) === won);
      await w.close();
      ann.mood = "ok";
      w = await phone.window();
      await until(t, `after it was ${mood} the account never gets the star`, () => ann.account.has("save"));
      await phone.close();
    }
  },
};
/** 11. Every game once in the window: a long drag doesn't close it, and Back leads out. */
const inWindow = (games) => async (t) => {
  const ann = t.tg.person(),
    phone = await ann.phone(t.phones, t.size);
  for (const g of games) {
    const w = await phone.link(`https://t.me/${BOT}?startapp=${g}`);
    if (!(await until(t, `${g} doesn't open`, () => w.page.url().includes(`/${g}/`)))) continue;
    await w.page.waitForSelector("#skip:visible, .go:visible, #next, canvas");
    await until(t, `a drag closes ${g}`, () => w.asked("web_app_setup_swipe_behavior")?.allow_vertical_swipe === false);
    if (await w.page.isVisible("#skip")) await w.page.click("#skip");
    let n = 0;
    for (; n < 4 && /\/[a-z-]+\/index\.html/.test(w.page.url().slice(SITE.length - 1)); n++) {
      await w.back();
      await w.page.waitForTimeout(350);
    }
    t.check(n < 4, "Back doesn't lead out of", g);
    await w.close();
  }
};
{
  const all = tiles().map((g) => g.game);
  /* four at a time, so that no part is long */
  for (let i = 0; i < 4; i++)
    flows[`every game ${i + 1}`] = Object.assign(inWindow(all.filter((_, k) => k % 4 === i)), { once: true });
}

const TYPES = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  jpg: "image/jpeg",
  png: "image/png",
  json: "application/json",
  svg: "image/svg+xml",
  webmanifest: "application/manifest+json",
};
/** One flow on one screen. Gives back what is wrong. phones: the browser on the phones, if it is another one, see phone.mjs. */
export const flow = async (browser, name, [width, height], pictures, phones = browser) => {
  const tg = telegram({ files }),
    wrong = [],
    t = {
      tg,
      browser,
      phones,
      size: { width, height },
      check: (yes, ...words) => {
        if (!yes) wrong.push(words.map((w) => (typeof w === "string" ? w : JSON.stringify(w))).join(" "));
      },
      type: (path) => TYPES[path.split(".").pop()] ?? "text/html",
      look: async (w, step) => {
        const wide = await w.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        t.check(wide <= 0, step, `is ${wide} px wider than the screen`);
        if (pictures)
          await w.page.screenshot({
            path: join(pictures, `${width}-telegram-${name.replaceAll(" ", "-")}-${step}.png`),
          });
      },
    };
  try {
    await flows[name](t);
  } catch (e) {
    wrong.push(
      e.stack
        .split("\n")
        .slice(0, process.env.LONG ? 9 : 1)
        .join("\n"),
    );
  }
  for (const c of tg.phones) await c.close().catch(() => {});
  tg.end();
  return [...wrong, ...new Set(tg.problems)];
};

if (process.argv[1] === import.meta.filename) {
  const want = process.argv.slice(2),
    sizes = (process.env.SIZES ?? "360x640 412x915").split(" ").map((s) => s.split("x").map(Number)),
    { PICTURES: pictures } = process.env,
    jobs = sizes.flatMap((size, i) =>
      Object.keys(flows)
        .filter((n) => (!want.length || want.some((w) => n.startsWith(w))) && !(flows[n].once && i))
        .map((n) => [n, size]),
    ),
    began = Date.now();
  if (pictures) mkdirSync(pictures, { recursive: true });
  let bad = 0;
  const work = async () => {
    for (let job; (job = jobs.shift());) {
      const browser = await chromium.launch(),
        at = Date.now(),
        wrong = await flow(browser, ...job, pictures);
      await browser.close();
      bad += wrong.length;
      for (const w of wrong) console.log("BAD", job[0], job[1].join("x"), w);
      if (process.env.LONG) console.log(job[0], job[1].join("x"), `${((Date.now() - at) / 1000).toFixed(1)} s`);
    }
  };
  await Promise.all([1, 2].map(work));
  console.log(bad ? `${bad} problems` : "all flows are fine", `${Math.round((Date.now() - began) / 1000)} s`);
  process.exitCode = bad ? 1 : 0;
}
