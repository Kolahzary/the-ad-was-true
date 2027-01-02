// What players do in Telegram, from the first tap to the end: the chat with the real Worker and the real pages, in the pretend Telegram
// of pretend.mjs. Part of `pnpm browser`. Alone, after a build:
//   node telegram/flows.mjs                  all of them on both screens
//   node telegram/flows.mjs progress wish    only those whose name begins like this. PICTURES=out/look keeps pictures
import "../tools/no-window.mjs";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { make as makeDevices } from "../devices/here.mjs";
import { collect, pack } from "../shared/progress.js";
import { DIST, tiles } from "../tools/lib.mjs";
import { turned, words } from "./languages.ts";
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
const until = async (t, what, f, tries = 400) => {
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
    w.page.evaluate((k) => JSON.stringify(JSON.parse(localStorage[k] ?? "{}").done ?? {}), game);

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
    const kinds = ann.buttons().flatMap((b) => /^list:(\w+)$/.exec(b.callback_data)?.[1] ?? []);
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
    /* Settings made these codes up to 1.18, and somebody may still have one */
    const code = await pack(collect({ pullpin: '{"done":{"the-door":3,"the-floor":2},"seen":true}' }));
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
      let w = await phone.tap("Open Settings");
      await until(t, "the button doesn't open Settings", () => w.page.url().includes("settings.html"));
      await w.page.fill("#other", code);
      await w.page.click("#join");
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
      names.indexOf("Get the newest app") === 0 && names.includes("Open Settings"),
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
    site.setDefaultTimeout(40000);
    await site.goto(`${SITE}settings.html`);
    await site.evaluate(() => (localStorage.pullpin = '{"done":{"the-door":3},"seen":true}'));
    await site.click("#begin");
    await until(t, "no link code", async () => (await site.inputValue("#link")).startsWith("ADLINK"));
    const code = await site.inputValue("#link");
    /* the account takes a moment to be there, and Settings says when it has kept the link. Closed before that, the next page would undo it */
    const join = async (code) => {
      const w = await phone.window(`${SITE}settings.html`);
      await w.page.waitForFunction(() => between.account);
      await w.page.fill("#other", code);
      await w.page.click("#join");
      await w.page.click("#yes");
      await until(t, "it doesn't say that it is linked", async () => /^Linked/.test(await w.page.textContent("#say")));
      return w;
    };
    let s = await join(code);
    await until(t, "Telegram doesn't get what the website has", async () => (await stars(s)).includes("the-door"));
    await t.look(s, "linked");
    await s.close();
    /* The start page marks which games are new, and that goes out too. A game that hears of it starts again, so nobody plays before
       both have the newest version */
    const settled = (page, what) =>
      until(t, `${what} is not in step`, () =>
        page.evaluate((version) => {
          const { v, saves } = JSON.parse(localStorage["in-step"]);
          return (
            v === version && /games/.test(saves.news) && ["news", "pullpin"].every((k) => saves[k] === localStorage[k])
          );
        }, w.rows("entries")[0].version),
      );
    /* a win in Telegram, while the website lies open on the start page */
    await site.goto(SITE);
    await settled(site, "the website");
    const game = await phone.window(`${SITE}pull-the-pin/index.html`);
    await settled(game.page, "the game in Telegram");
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
    await settled(open.page, "the game that is opened again");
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
    await until(t, "it doesn't say that the copy is deleted", async () =>
      /deleted/.test(await s.page.textContent("#say")),
    );
    t.check((await stars(s)).includes("the-door"), "stopping took the stars");
    await site.goto(`${SITE}settings.html`);
    await until(t, "the website doesn't hear that it is over", () => site.evaluate(() => !localStorage["in-step"]));
    await s.close();
    /* linked once more, and what the account said when Settings opened comes only now: it is too old to count */
    await site.reload();
    await site.click("#begin");
    await until(t, "no second link code", async () => (await site.inputValue("#link")).startsWith("ADLINK"));
    const asked = Promise.withResolvers();
    ann.before = async (method, { key, keys }) => {
      if (method === "getStorageValues" && keys.includes("_link")) await asked.promise;
      if (method === "saveStorageValue" && key === "_link") {
        asked.resolve();
        await site.waitForTimeout(500);
      }
    };
    s = await join(await site.inputValue("#link"));
    t.check(await s.page.isVisible("#linked"), "a late answer from the account takes the new link away");
    ann.before = null;
    await s.close();
    await web.close();
  },
  /** 7. Wishes in the chat: a picture, more levels, and the way there from the start page. */
  "a wish": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      { title, kind } = tiles().find((g) => g.game === "dig-to-the-fish");
    let w = await phone.window();
    await w.page.locator("#missing").scrollIntoViewIfNeeded();
    await t.look(w, "missing");
    await w.page.click("#missing a");
    await until(t, "Show us the ad opens no chat", () => w.links.length === 1);
    await phone.link(w.links[0]);
    t.check(ann.said().startsWith("Show me the ad!"), "Show us the ad gives", ann.said());
    await ann.send("video", { words: "this looks fun" });
    await phone.tap("Yes, please!");
    t.check(ann.said().startsWith("Noted!"), "a video gives", ann.said());
    w = await phone.tap("Play a game");
    t.check(!!w, "Play a game opens nothing");
    await ann.write("/wish");
    await phone.tap("More levels for a game");
    await phone.tap(kind[0].toUpperCase() + kind.slice(1));
    await phone.tap(title);
    t.check(ann.said().startsWith("Noted: more levels"), "a wish for more levels gives", ann.said());
    const all = t.tg.notes().join("; ");
    t.check(all === "new | [video] this looks fun; more | dig-to-the-fish", "noted are", all);
  },
  /** Whoever wins the last level wishes for more with one tap, and isn't asked again. */
  "more levels": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      wish = "#card :is(.ask, .ask-as)";
    let w = await phone.window(`${SITE}pull-the-pin/index.html`);
    await win(t, w);
    await w.page.waitForSelector("#card:visible");
    t.check(!(await w.page.locator(wish).count()), "after the first level it asks for more");
    const last = await w.page.evaluate(() => pin.ORDER.at(-1).id ?? pin.ORDER.at(-1));
    await win(t, w, last);
    await w.page.waitForSelector(`${wish}:visible`);
    await t.look(w, "last");
    await w.page.click(wish);
    await until(t, "the wish is not noted", async () => /^Noted!/.test(await w.page.textContent(wish)));
    await t.look(w, "noted");
    t.check(t.tg.notes().join() === "more | pull-the-pin", "noted are", t.tg.notes());
    /* the bot was opened by hand, so it may write already */
    t.check(!w.asked("web_app_request_write_access"), "asks for what it has");
    await win(t, w, last);
    await w.page.waitForSelector("#card:visible");
    t.check(!(await w.page.locator(wish).count()), "asks again after a wish");
    await w.close();
    /* somebody who came by a link: the bot may not write to them yet. And without the bot it says so */
    const bob = t.tg.person("Bob", { stranger: true });
    w = await (await bob.phone(t.phones, t.size)).window(`${SITE}save-the-dog/index.html`);
    const list = "#menu .ask-end button";
    await w.page.waitForSelector("#skip:visible");
    await w.page.click("#skip");
    await w.page.evaluate(() => window.goBack());
    await w.page.waitForSelector(list);
    const { BOT_TOKEN: token } = t.tg.env;
    delete t.tg.env.BOT_TOKEN;
    await w.page.click(list);
    await until(t, "without the bot it says nothing", async () => /didn't work/.test(await w.page.textContent(list)));
    t.tg.env.BOT_TOKEN = token;
    await w.page.click(list);
    await until(t, "the second time doesn't work", async () => /^Noted!/.test(await w.page.textContent(list)));
    await t.look(w, "list");
    t.check(w.asked("web_app_request_write_access") !== undefined, "doesn't ask whether the bot may write");
    t.check(t.tg.notes().at(-1) === "more | save-the-dog", "noted are", t.tg.notes());
  },
  /** Whoever has finished everything is told when there is more: one tap on the last card is the wish and the news. */
  "finished everything": async (t) => {
    const [ann, bob] = ["Ann", "Bob"].map((n) => t.tg.person(n, { stranger: true })),
      row = (who) => t.tg.table.all(`SELECT games, done FROM news WHERE who = ${who.id}`)[0],
      card = "#card :is(.ask, .ask-as, .ask-said)",
      said = (w) => w.page.textContent(card),
      noon = Date.parse("2027-02-01T12:00:00Z"),
      /* every level but the last, and then the last one is played */
      finish = async (w) => {
        const last = await w.page.evaluate(() => {
          const ids = pin.ORDER.map((l) => l.id ?? l);
          localStorage.pullpin = JSON.stringify({
            done: Object.fromEntries(ids.slice(0, -1).map((id) => [id, 1])),
            seen: true,
          });
          return ids.at(-1);
        });
        await w.page.reload();
        await win(t, w, last);
        await w.page.waitForSelector(`${card}:visible`);
        return last;
      };
    const phone = await ann.phone(t.phones, t.size);
    let w = await phone.window(`${SITE}pull-the-pin/index.html`);
    await until(t, "Pull the pin doesn't open", () => w.page.evaluate(() => !!window.pin?.ORDER));
    const last = await finish(w);
    t.check((await said(w)) === "Tell me when there are more", "the last card says", await said(w));
    t.check((await w.page.locator(card).count()) === 1, "two buttons that want nearly the same");
    await t.look(w, "asks");
    await w.page.click(card);
    await until(t, "one tap doesn't do", async () => (await said(w)) === "I'll tell you when there are more");
    await t.look(w, "will");
    t.check(w.events.filter((e) => e.type === "web_app_request_write_access").length === 1, "Telegram asks twice");
    t.check(t.tg.notes().join() === "more | pull-the-pin", "the wish is not noted", t.tg.notes());
    const n = JSON.parse(row(ann)?.done ?? "{}")["pull-the-pin"];
    t.check(n === (await w.page.evaluate(() => pin.ORDER.length)), "the bot knows", row(ann));
    /* once more: it is on, so there is nothing to tap */
    await win(t, w, last);
    await w.page.waitForSelector("#card .ask-said:visible");
    t.check(!(await w.page.locator("#card :is(.ask, .ask-as)").count()), "asks again");
    await t.look(w, "on");
    await w.close();
    /* it gets one more: as if Ann had finished it a week ago, when it had one less */
    await t.tg.quarter(noon);
    t.tg.table.db.exec(
      "UPDATE rounds SET news = '[1]', levels = json_remove(levels, '$.pull-the-pin.' || (SELECT key FROM json_each(levels, '$.pull-the-pin') LIMIT 1))",
    );
    t.tg.table.db.exec(`UPDATE news SET done = '{"pull-the-pin":${n - 1}}'`);
    await t.tg.quarter(noon + 8 * 86400e3);
    t.check(
      ann.said() === "There is something new!\n\nYou had finished Pull the pin. It has 1 new level for you!",
      "the bot writes",
      ann.said(),
    );
    const open = await phone.tap("Pull the pin");
    await open.page.waitForFunction(() => window.pin);
    await open.close();
    /* "Stop" in the chat: the next card has the button again */
    await ann.press({ text: "Stop messages", callback_data: "stop" });
    w = await phone.window(`${SITE}pull-the-pin/index.html`);
    await win(t, w, last);
    await until(t, "after Stop it still promises", async () => !(await w.page.locator("#card .ask-said").count()));
    await w.close();
    /* the same on a bad connection: the first questions are never answered, so the card only has what the page remembers */
    w = await phone.window(`${SITE}pull-the-pin/index.html`);
    let lost = 0;
    await w.page.route("**/news", (r) => (++lost < 3 ? r.abort() : r.fallback()));
    await w.page.evaluate(() => (localStorage["news-letters"] = "yes"));
    await win(t, w, last);
    await w.page.waitForSelector("#card .ask-said:visible");
    await until(
      t,
      "after Stop and two lost answers it still promises",
      async () => (await said(w)) === "Tell me when there are more",
    );
    t.check(lost === 3, "the bot is asked", lost, "times");
    await w.close();
    /* a no in Telegram is a no: only the wish is noted */
    bob.mood = "no";
    w = await (await bob.phone(t.phones, t.size)).window(`${SITE}pull-the-pin/index.html`);
    await until(t, "Pull the pin doesn't open", () => w.page.evaluate(() => !!window.pin?.ORDER));
    await finish(w);
    await w.page.click(card);
    await until(t, "after a no it says something else", async () => (await said(w)) === "Noted. I won't write to you.");
    await t.look(w, "no");
    t.check(!row(bob), "a no switches it on", row(bob));
    await w.close();
  },
  /** Chosen once in Settings: the start page, the games and the bot speak it from then on. */
  "a language": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size);
    await ann.write("/start");
    t.check(ann.said() === words("en").start, "before that it says", ann.said());
    for (const [l, game] of [
      ["fa", "Hold the path"],
      ["tr", "Pull the pin"],
      ["en", "Pull the pin"],
    ]) {
      const name =
        l === "en" ? game : JSON.parse(readFileSync(new URL(`../site/texts/${l}.json`, import.meta.url), "utf8"))[game];
      t.check(name && (l === "en" || name !== game), `${game} has no name in`, l);
      let w = await phone.window(`${SITE}settings.html`);
      await w.page.click(`#languages [lang=${l}]`);
      await until(t, `Settings is not in ${l}`, () =>
        w.page.evaluate((l) => document.documentElement.lang === l && document.readyState === "complete", l),
      );
      await until(t, `the bot doesn't hear of ${l}`, async () => {
        await ann.write("/start");
        return ann.said() === turned(words(l).start, l);
      });
      await w.close();
      w = await phone.window();
      await until(t, `the start page has no "${name}"`, async () =>
        (await w.page.evaluate(() => document.body.innerText)).includes(name),
      );
      await t.look(w, `language-${l}`);
      await w.close();
    }
  },
  /** Something is broken in a game: from the pause card into the chat, with the place, and back. */
  "a report": async (t) => {
    const ann = t.tg.person(),
      phone = await ann.phone(t.phones, t.size),
      w = await phone.window(`${SITE}dig-to-the-fish/index.html`);
    await w.page.waitForSelector("#skip:visible");
    await w.page.click("#skip");
    await until(t, "Dig to the fish has no pause", async () => {
      await w.page.evaluate(() => [...document.querySelectorAll(".go")].find((b) => b.offsetParent)?.click());
      await w.page.evaluate(() => between.level && !document.querySelector("#card .ask") && window.goBack());
      return w.page.isVisible("#card .ask");
    });
    await w.page.waitForTimeout(400);
    await t.look(w, "pause");
    await w.page.click("#card .ask");
    await until(t, "Something is broken opens no chat", () => !!w.asked("web_app_open_tg_link"));
    await phone.link(w.links[0]);
    t.check(ann.said().startsWith("What went wrong in Dig to the fish?"), "the chat says", ann.said(), w.links[0]);
    await ann.send("photo");
    t.check(ann.said().startsWith("Thank you!"), "a screenshot gives", ann.said());
    const [n] = t.tg.table.all("SELECT game, level, place, version FROM notes");
    t.check(
      n?.game === "dig-to-the-fish" && n.level === "first-dig" && n.place === "t" && /^20\d{6}$/.test(n.version),
      "it was",
      n,
    );
    const s = await phone.window(`${SITE}settings.html`);
    await s.page.locator("#bug").scrollIntoViewIfNeeded();
    await t.look(s, "settings");
    await s.page.click("#bug");
    await until(t, "Settings opens no chat", () => s.links.at(-1)?.endsWith("?start=bug"));
  },
  /** News: the switch in Settings or in the chat, new levels on the website, the bot writes, and a tap opens the game. */
  news: async (t) => {
    const [ann, bob] = ["Ann", "Bob"].map((n) => t.tg.person(n)),
      phone = await ann.phone(t.phones, t.size),
      kept = (who) => t.tg.table.all(`SELECT games FROM news WHERE who = ${who.id}`)[0]?.games,
      noon = Date.parse("2027-02-01T12:00:00Z"),
      game = await phone.window(`${SITE}pull-the-pin/index.html`);
    await win(t, game);
    await game.close();
    const w = await phone.window(`${SITE}settings.html`);
    await w.page.waitForSelector("#write:visible");
    await w.page.locator("#letters").scrollIntoViewIfNeeded();
    t.check(!(await w.page.isChecked("#write")) && !kept(ann), "it is on before anybody asked");
    await w.page.click("#write");
    await until(t, "Settings switches nothing on", () => kept(ann) === '["pull-the-pin"]');
    await t.look(w, "on");
    await w.close();
    /* in the chat, by somebody who has played too. The page then says which games */
    const his = await bob.phone(t.phones, t.size),
      first = await his.window(`${SITE}pull-the-pin/index.html`);
    await win(t, first);
    await first.close();
    await his.link("https://t.me/theadwastruebot?start=news");
    await his.tap("Yes, please!");
    t.check(kept(bob) === "[]", "yes in the chat leaves", kept(bob));
    await his.tap("Play");
    await until(t, "the page doesn't say what Bob plays", () => kept(bob) === '["pull-the-pin"]');
    /* the website of a week ago had one level less */
    await t.tg.quarter(noon);
    t.tg.table.db.exec(
      "UPDATE rounds SET news = '[1]', levels = json_remove(levels, '$.pull-the-pin.' || (SELECT key FROM json_each(levels, '$.pull-the-pin') LIMIT 1))",
    );
    await t.tg.quarter(noon + 8 * 86400e3);
    for (const p of [ann, bob])
      t.check(p.said() === "There is something new!\n\nPull the pin: 1 new level", "the bot writes", p.said());
    const open = await phone.tap("Pull the pin");
    await open.page.waitForFunction(() => window.pin);
    t.check(new URL(open.page.url()).pathname.endsWith("/pull-the-pin/index.html"), "a tap opens", open.page.url());
    await open.close();
    const off = await phone.window(`${SITE}settings.html`);
    await off.page.waitForSelector("#write:visible");
    await until(t, "Settings doesn't know that it is on", () => off.page.isChecked("#write"));
    await off.page.click("#write");
    await until(t, "off leaves an entry", () => !kept(ann));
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
