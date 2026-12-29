// The bot without Telegram and without Cloudflare: who may talk to it, what it says, how it is connected, and that the pages do
// nothing outside Telegram. tools/browser.mjs opens the pages as Telegram does.
import { readFileSync, readdirSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { tiles } from "../tools/lib.mjs";
import { setup } from "./setup.mjs";
import worker, { rows, secretOf } from "./worker.ts";
import { cloud } from "../shared/cloud.js";
import { pack } from "../shared/progress.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
let bad = 0;
const check = (yes, ...t) => {
  if (!yes) (bad++, console.log("BAD", ...t));
};
const TOKEN = `123456:${"aB3-_".repeat(7)}`,
  SITE = /"SITE": "([^"]+)"/.exec(read("wrangler.jsonc"))[1],
  secret = await secretOf(TOKEN),
  list = tiles(),
  names = readdirSync(new URL("../games", import.meta.url));

/* ---------- the list ---------- */
check(
  list
    .map((g) => g.game)
    .sort()
    .join() === names.sort().join(),
  "the list and games/ are not the same",
);
check(
  list.every((g) => /^[\w-]{1,64}$/.test(g.game)),
  "a game's folder doesn't fit in a link to the bot",
);
check(
  list.every((g) => g.title && g.text && !/&\w+;|</.test(g.title + g.text)),
  "a title or text shows its HTML",
);
check(read("../tools/lib.mjs").includes(`"${SITE}"`), "the bot opens another website than the games are on");

/* ---------- the Worker ---------- */
/** The website as the Worker sees it. */
let website = () => Response.json(list),
  asked = [];
globalThis.fetch = async (url) => {
  asked.push(`${url}`);
  return website();
};
const post = (body, head = {}, env = { BOT_TOKEN: TOKEN, SITE }) =>
    worker.fetch(
      new Request("https://bot.test/", {
        method: "POST",
        body: typeof body === "string" ? body : JSON.stringify(body),
        headers: { "x-telegram-bot-api-secret-token": secret, ...head },
      }),
      env,
    ),
  message = (text, chat = {}) => ({
    update_id: 1,
    message: { message_id: 1, from: { id: 7, first_name: "Ann" }, chat: { id: 7, type: "private", ...chat }, text },
  }),
  says = async (text) => (await post(message(text))).json();

check(/^[\w-]{1,256}$/.test(secret) && !secret.includes(TOKEN.slice(7, 20)), "Telegram won't take the secret");
for (const [what, head, env] of [
  ["no secret", { "x-telegram-bot-api-secret-token": "" }],
  ["another secret", { "x-telegram-bot-api-secret-token": secret.replace(/^./, (c) => (c === "0" ? "1" : "0")) }],
  ["half the secret", { "x-telegram-bot-api-secret-token": secret.slice(0, 20) }],
  ["more than the secret", { "x-telegram-bot-api-secret-token": `${secret}0` }],
  ["the token itself", { "x-telegram-bot-api-secret-token": TOKEN }],
  ["no token set", { "x-telegram-bot-api-secret-token": await secretOf("undefined") }, { SITE }],
]) {
  const r = await post(message("/start"), head, env);
  check(r.status === 403 && !(await r.text()), "answers with", what, r.status);
}
for (const [path, method] of [
  ["/", "GET"],
  ["/games", "POST"],
])
  check(
    (await worker.fetch(new Request(`https://bot.test${path}`, { method }), { BOT_TOKEN: TOKEN, SITE })).status === 404,
    method,
    path,
    "does something",
  );
check(!asked.length, "asked the website for somebody who is not Telegram");

/** Every button opens a page of the website inside Telegram. */
const buttons = (a) => a.reply_markup.inline_keyboard.flat(),
  opens = (a) => buttons(a).map((b) => b.web_app.url);
{
  const a = await says("/start");
  check(a.method === "sendMessage" && a.chat_id === 7 && a.text.includes("/games"), "/start says", a);
  check(opens(a).join() === SITE && !asked.length, "/start opens", opens(a));
  check(JSON.stringify(await says("/start@some_bot")) === JSON.stringify(a), "/start with the bot's name is different");
  check(JSON.stringify(await says("/start nowhere")) === JSON.stringify(a), "a link to a game that is gone");
  check(!a.text.includes("Ann"), "the bot uses people's names");
}
{
  const a = await says("/games");
  check(opens(a).join() === list.map((g) => `${SITE}${g.game}/index.html`).join(), "/games opens", opens(a));
  check(
    buttons(a)
      .map((b) => b.text)
      .join() === list.map((g) => g.title).join(),
    "/games has other names",
  );
  check(
    a.reply_markup.inline_keyboard.every((r) => r.length === 1 || r.every((b) => b.text.length <= 18)),
    "cut off",
  );
  check(asked.at(-1) === `${SITE}previews/games.json`, "the list comes from", asked.at(-1));
  /* Telegram takes 100 buttons under a message */
  check(buttons(a).length <= 100, "more games than Telegram takes buttons");
  check(rows([]).length === 0, "no games, but a row");
}
for (const g of list) {
  const a = await says(`/start ${g.game}`);
  check(a.text === `${g.title}\n${g.text}` && opens(a)[0] === `${SITE}${g.game}/index.html`, "the link to", g.game, a);
}
for (const [what, w] of [
  ["down", () => Promise.reject(new Error("down"))],
  ["without a list", () => new Response("Not found", { status: 404 })],
  ["broken", () => new Response("<html>")],
  ["strange", () => Response.json({ games: 1 })],
]) {
  website = w;
  for (const text of ["/games", "/start pull-the-pin"])
    check(opens(await says(text)).join() === SITE, text, "with the website", what);
}
website = () => Response.json(list);
for (const text of ["hello", "/help", "/", "<b>x</b>", "/start\n\n", "x".repeat(4096)]) {
  const a = await says(text);
  check(opens(a).length === 1 && a.text.includes("/games") && a.text.length < 200, "to", text.slice(0, 20), "says", a);
}
/* nothing to say, but Telegram must not send it again */
for (const body of [
  "",
  "{",
  "null",
  "[]",
  {},
  { message: null },
  { message: {} },
  message(undefined),
  message(7),
  message("/start", { type: "group" }),
  message("/start", { type: "channel" }),
  { ...message("/start"), message: undefined, edited_message: message("/start").message },
]) {
  const r = await post(body);
  check(r.status === 200 && !(await r.text()), "answers to", JSON.stringify(body), r.status);
}
check(!/console\.|\.put\(|D1|KV/.test(read("worker.ts")), "the Worker writes something down");

/* ---------- connecting it ---------- */
{
  const calls = [];
  let main = true,
    refuse = "";
  const telegram = async (url, { body }) => {
      const method = url.split("/").at(-1);
      check(url === `https://api.telegram.org/bot${TOKEN}/${method}`, "calls", url);
      calls.push([method, JSON.parse(body)]);
      if (refuse === "down") throw new Error(`fetch failed ${url}`);
      if (method === refuse) return Response.json({ ok: false, description: "Bad Request" });
      return Response.json({
        ok: true,
        result:
          { getMe: { username: "some_bot", has_main_web_app: main }, getWebhookInfo: { url: "https://w.test/" } }[
            method
          ] ?? true,
      });
    },
    run = async (what, at, token = TOKEN) => {
      calls.length = 0;
      const said = await setup(what, at, token, telegram).then(
        (l) => l.join("\n"),
        (e) => e.message,
      );
      check(!said.includes(TOKEN.slice(7)) && !said.includes(secret), what, "shows the token or the secret");
      return { said, done: Object.fromEntries(calls) };
    };
  let { said, done } = await run("on", "https://w.test");
  check(done.setWebhook?.url === "https://w.test/", "the webhook is", done.setWebhook);
  check(
    (await post(message("/start"), { "x-telegram-bot-api-secret-token": done.setWebhook.secret_token })).ok,
    "deaf",
  );
  check(done.setWebhook.allowed_updates.join() === "message", "Telegram sends more than messages");
  check(done.setMySettings.can_join_groups === false, "can be added to groups, where the buttons don't work");
  check(done.setChatMenuButton.menu_button.web_app.url === SITE, "the button next to the text field");
  for (const { command } of done.setMyCommands.commands)
    check(!(await says(`/${command}`)).text.startsWith("I only know"), command, "is in the menu and does nothing");
  check(said.includes("t.me/some_bot?startapp=pull-the-pin"), "on says", said);
  main = false;
  ({ said, done } = await run("look"));
  check(said.includes("Main App") && Object.keys(done).join() === "getMe,getWebhookInfo", "look changes something");
  ({ done } = await run("off"));
  check(done.deleteWebhook && done.setChatMenuButton.menu_button.type === "commands", "off leaves something on");
  for (const at of [undefined, "http://w.test", "w.test", "https://w.test/path", "https://a b"])
    check(!Object.keys((await run("on", at)).done).length, "takes the address", at);
  for (const token of ["", "hello", "123456:short", `${TOKEN} x`])
    check(
      !Object.keys((await run("on", "https://w.test", token)).done).length,
      "takes a token like",
      token.slice(0, 12),
    );
  for (refuse of ["setWebhook", "down"])
    check(/refuses|not answer/.test((await run("on", "https://w.test")).said), refuse);
}

/* ---------- the pages ---------- */
/** between.js on one page, in a small stand-in for a browser. */
const open = (path, { hash = "", search = "", proxy = false, frame = false, kept = {} } = {}) => {
  const sent = [],
    on = {},
    style = {},
    w = {
      innerWidth: 360,
      innerHeight: 640,
      URL,
      URLSearchParams,
      Event: class {
        constructor(type) {
          this.type = type;
        }
      },
      document: {
        currentScript: { src: `${SITE}lib/between.js` },
        querySelector: () => null,
        querySelectorAll: () => list.map((g) => ({ getAttribute: () => `${g.game}/index.html`, href: `to ${g.game}` })),
        documentElement: {
          style: { setProperty: (k, v) => (style[k] = v), removeProperty: (k) => delete style[k] },
        },
        dispatchEvent: (e) => sent.push(`page ${e.type}`),
      },
      localStorage: {},
      sessionStorage: kept,
      location: { hash, search, pathname: new URL(SITE).pathname + path, replace: (u) => sent.push(`goes ${u}`) },
      addEventListener: (n, f) => (on[n] ??= []).push(f),
      dispatchEvent: (e) => on[e.type]?.forEach((f) => f(e)),
    };
  w.window = w;
  w.parent = frame ? { postMessage: (m) => sent.push(JSON.parse(m).eventType) } : w;
  if (proxy) w.TelegramWebviewProxy = { postEvent: (t, d) => sent.push(`${t} ${d}`) };
  const own = Object.keys(w).length;
  runInContext(read("../shared/between.js"), createContext(w));
  return {
    w,
    sent,
    style,
    kept,
    more: Object.keys(w).length - own,
    tell: (t, d) => w.Telegram.WebView.receiveEvent(t, d),
  };
};
const HASH = "#tgWebAppData=user%3Dx&tgWebAppVersion=9.6&tgWebAppPlatform=android";
/* outside Telegram, and in the browser inside Telegram, which has the same way to talk to the app but opened no bot */
for (const [what, o] of [
  ["the website", {}],
  ["a try from a link", { hash: "#try=x&pulls=p1.20" }],
  ["the browser inside Telegram", { proxy: true }],
  ["a frame on another website", { frame: true }],
  ["an address copied out of Telegram", { hash: HASH }],
  ["a link with a game, but no Telegram", { search: "?tgWebAppStartParam=pull-the-pin" }],
])
  for (const path of ["", "index.html", "pull-the-pin/index.html", "settings.html"]) {
    const p = open(path, o);
    check(!p.sent.length && p.more === 1 && !Object.keys(p.kept).length, what, path, "does something", p.sent, p.more);
  }
{
  const start = open("", { hash: HASH, proxy: true }),
    has = (p, what) => p.sent.some((s) => s.startsWith(what));
  check(has(start, "web_app_ready") && has(start, "web_app_expand"), "Telegram is not told that the page is there");
  check(has(start, 'web_app_setup_back_button {"is_visible":false}'), "Back on the start page doesn't leave");
  check(
    has(start, 'web_app_setup_swipe_behavior {"allow_vertical_swipe":true}'),
    "the start page can't be swiped away",
  );
  check(JSON.stringify(start.kept) === '{"telegram":"1"}', "keeps more than that it is Telegram", start.kept);
  const game = open("pull-the-pin/index.html", { proxy: true, kept: start.kept });
  check(has(game, 'web_app_setup_back_button {"is_visible":true}'), "a game has no Back");
  check(has(game, 'web_app_setup_swipe_behavior {"allow_vertical_swipe":false}'), "a drag closes the window");
  let paused = 0;
  game.w.goBack = () => ++paused === 1;
  game.tell("back_button_pressed", null);
  check(paused === 1 && !game.w.location.href, "Back leaves a level at once");
  game.tell("back_button_pressed", null);
  check(game.w.location.href === `${SITE}index.html`, "Back goes to", game.w.location.href);
  const settings = open("settings.html", { proxy: true, kept: start.kept });
  settings.tell("back_button_pressed");
  check(settings.w.location.href === `${SITE}index.html`, "Back from the settings goes to", settings.w.location.href);
  /* made small, and back again */
  game.tell("visibility_changed", { is_visible: false });
  check(game.w.document.hidden === true && game.sent.at(-1) === "page visibilitychange", "made small, and plays on");
  game.tell("visibility_changed", { is_visible: true });
  check(!("hidden" in game.w.document), "stays hidden");
  /* a full screen with Telegram's buttons over it */
  game.tell("safe_area_changed", { top: 40, bottom: 20, left: 0, right: 0 });
  game.tell("content_safe_area_changed", { top: 46, bottom: 0, left: 0, right: 0 });
  check(JSON.stringify(game.style) === '{"--sat":"86px","--sab":"20px"}', "covered:", game.style);
  for (const t of ["safe_area_changed", "content_safe_area_changed"]) game.tell(t, { top: 0, bottom: 0 });
  check(!Object.keys(game.style).length, "keeps room for nothing", game.style);
  check(has(open("", { hash: HASH, frame: true }), "web_app_ready"), "says nothing to Telegram in a browser");
  /* t.me/<bot>?startapp=<game> */
  const link = (g) => open("", { hash: HASH, proxy: true, search: `?tgWebAppStartParam=${g}` });
  check(link("pull-the-pin").sent.join() === "goes to pull-the-pin", "the link opens", link("pull-the-pin").sent);
  for (const g of ["nowhere", "", "https://example.com", "../x"]) check(!has(link(g), "goes"), "the link", g, "goes");
  check(link("progress").sent.join() === `goes ${SITE}settings.html#code`, "with a code to", link("progress").sent);
}

/* ---------- saved in the player's Telegram account ---------- */
{
  /** Telegram's side, with its limits. say: what it answers instead, to try what goes wrong. */
  const account = () => {
    const kept = new Map(),
      t = { kept, asked: 0, wrote: 0, say: () => undefined };
    t.does = (method, p) => {
      t.asked++;
      const other = t.say(method, p);
      if (other) return other;
      if (method === "getStorageValues")
        return { result: Object.fromEntries(p.keys.map((k) => [k, kept.get(k) ?? ""])) };
      if (method === "getStorageKeys") return { result: [...kept.keys()] };
      if (method === "deleteStorageValues") p.keys.forEach((k) => kept.delete(k));
      else if (method === "saveStorageValue") {
        if (!/^[\w-]{1,128}$/.test(p.key)) return { error: "KEY_INVALID" };
        if (p.value.length > 4096) return { error: "VALUE_INVALID" };
        (t.wrote++, kept.set(p.key, p.value));
      } else return { error: "METHOD_INVALID" };
      return { result: true };
    };
    return t;
  };
  const phone = (t, saves = {}, free = () => true) => {
    const store = Object.defineProperties(
        { ...saves },
        {
          setItem: { value: (k, v) => (store[k] = `${v}`) },
          removeItem: { value: (k) => delete store[k] },
        },
      ),
      c = cloud(
        (type, { req_id, method, params }) => {
          check(type === "web_app_invoke_custom_method", "sends", type);
          const a = t.does(method, params);
          if (a !== "nothing") setTimeout(() => c.heard({ req_id, ...a }));
        },
        store,
        free,
        50,
      );
    return {
      store,
      ...c,
      fails: () =>
        c.sync().then(
          () => false,
          () => true,
        ),
    };
  };
  const dog = (done) => JSON.stringify({ done, seen: true }),
    stars = (p) => JSON.stringify(JSON.parse(p.store.savedog ?? "{}").done);
  {
    const t = account(),
      a = phone(t, { savedog: dog({ x: 2 }), mute: "1" });
    check(a.behind() && (await a.sync()) === false && !a.behind(), "the first time");
    check(!JSON.stringify([...t.kept]).includes("mute") && t.kept.size === 2, "keeps", [...t.kept.keys()]);
    const wrote = t.wrote;
    check((await a.sync()) === false && t.wrote === wrote, "writes the same again");
    /* a new phone */
    const b = phone(t, { mute: "0" });
    check((await b.sync()) === true && stars(b) === '{"x":2}' && b.store.mute === "0", "a new phone has", b.store);
    /* one after the other, and then both without the other knowing */
    b.store.savedog = dog({ x: 3 });
    await b.sync();
    check((await a.sync()) === true && stars(a) === '{"x":3}', "the first phone has", stars(a));
    a.store.savedog = dog({ x: 3, y: 1 });
    b.store.savedog = dog({ x: 3, z: 2 });
    b.store.army = '{"lv":4}';
    await a.sync();
    await b.sync();
    await a.sync();
    for (const p of [a, b])
      check(Object.keys(JSON.parse(p.store.savedog).done).sort().join() === "x,y,z" && p.store.army, "lost", p.store);
    check(t.kept.size === 2, "leaves old parts behind", [...t.kept.keys()]);
    /* starting over in Army and gates is meant */
    a.store.army = '{"lv":1}';
    await a.sync();
    await b.sync();
    check(b.store.army === '{"lv":1}', "starting over does not last", b.store.army);
    /* asked while it is busy: once more afterwards, for what was won in between, and not once for everybody who asked */
    const before = t.asked,
      first = a.sync();
    a.store.savedog = dog({ w: 3 });
    await Promise.all([first, a.sync(), a.sync(), a.sync()]);
    check(!a.behind() && t.asked - before <= 10, "busy, and then", a.behind(), t.asked - before);
    await b.sync();
    check(stars(b) === '{"w":3}', "won while it was busy", stars(b));
  }
  {
    /* a player with far more than fits in one part */
    const t = account(),
      long = Object.fromEntries(
        Array.from({ length: 900 }, (_, i) => [
          `l${i}`,
          { n: (i * 7919) % 9973, run: [i, (i * 31) % 997, (i * 17) % 1009] },
        ]),
      ),
      a = phone(t, { fins: JSON.stringify({ done: {}, best: long }) }),
      b = phone(t);
    await a.sync();
    check(t.kept.size > 2, "it was meant to be long");
    await b.sync();
    check(b.store.fins === a.store.fins, "a long save comes back different");
    /* and back to a short one */
    a.store.fins = '{"done":{"a1":3}}';
    await a.sync();
    check(t.kept.size === 2, "leaves parts of the long one", t.kept.size);
  }
  /* a game is running: what is new must wait, or the game writes over it. The account stays as it is too */
  {
    const t = account();
    await phone(t, { savedog: dog({ x: 3 }) }).sync();
    let free = false;
    const p = phone(t, { savedog: dog({ y: 1 }) }, () => free),
      wrote = t.wrote;
    check((await p.sync()) === false && stars(p) === '{"y":1}' && t.wrote === wrote, "changes a running game");
    free = true;
    check((await p.sync()) === true && stars(p) === '{"x":3,"y":1}', "and later", stars(p));
  }
  /* whatever Telegram does, nothing here is lost */
  for (const [what, say] of [
    ["an old Telegram", () => "nothing"],
    ["no internet", () => ({ error: "NETWORK" })],
    ["full", (m) => m === "saveStorageValue" && { error: "QUOTA" }],
    ["full at the end", (m, p) => m === "saveStorageValue" && p.key === "save" && { error: "QUOTA" }],
    ["strange", () => ({ result: null })],
  ]) {
    const t = account();
    await phone(t, { savedog: dog({ x: 3 }) }).sync();
    const kept = t.kept.get("save");
    t.say = say;
    const p = phone(t, { savedog: dog({ y: 1 }) });
    await p.fails();
    check(JSON.parse(p.store.savedog).done.y === 1, what, "loses what was here", stars(p));
    check(t.kept.get("save") === kept, what, "breaks what was there");
    t.say = () => undefined;
    await p.sync();
    check(stars(p) === '{"x":3,"y":1}' && !p.behind(), what, "and afterwards", stars(p));
  }
  /* a part is gone, or somebody emptied it: this device still has everything */
  for (const gone of ["part", "all"]) {
    const t = account(),
      p = phone(t, { savedog: dog({ x: 3 }) });
    await p.sync();
    for (const k of [...t.kept.keys()]) if (gone === "all" || k !== "save") t.kept.delete(k);
    check((await p.sync()) === false && stars(p) === '{"x":3}', gone, "gone, and here too", stars(p));
    const b = phone(t);
    await b.sync();
    check(stars(b) === '{"x":3}', gone, "gone, and not written again", stars(b));
  }
  /* written by a newer version of the games: left alone */
  for (const code of [
    (await pack({ savedog: dog({ x: 3 }) })).replace("ADTRUE1", "ADTRUE2"),
    await pack({ army: '{"lv":"new"}' }),
  ]) {
    const t = account(),
      p = phone(t, { savedog: dog({ y: 1 }) });
    t.kept.set("save", '{"id":"zz","n":1}').set("zz-0", code);
    check(
      (await p.fails()) && t.kept.get("zz-0") === code && stars(p) === '{"y":1}' && !t.wrote,
      "touches a newer save",
    );
  }
  /* parts without an end from a window closed long ago, but not those that are just being written */
  {
    const t = account(),
      old = `${(Date.now() - 2 * 864e5).toString(36)}_x-0`,
      now = `${Date.now().toString(36)}_x-0`;
    t.kept.set(old, "x").set(now, "x");
    await phone(t, { savedog: dog({ x: 1 }) }).sync();
    check(!t.kept.has(old) && t.kept.has(now), "old parts", [...t.kept.keys()]);
  }
}

console.log(
  bad
    ? "telegram: FAILED"
    : `telegram: the bot knows ${list.length} games, listens only to Telegram, and the pages do nothing outside it`,
);
process.exit(bad ? 1 : 0);
