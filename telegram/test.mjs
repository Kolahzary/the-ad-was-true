// The bot without Telegram and without Cloudflare: who may talk to it, what it says, how it is connected, and that the pages do
// nothing outside Telegram. tools/browser.mjs opens the pages as Telegram does.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { tiles } from "../tools/lib.mjs";
import { parts, status } from "./connect.ts";
import { online } from "./online.mjs";
import { HERE, internet, refusal, table, telegram } from "./pretend.mjs";
import { setup } from "./setup.mjs";
import worker, { rows, secretOf } from "./worker.ts";
import { clean, note, tidy } from "./wishes.ts";
import { cloud } from "../shared/cloud.js";
import { collect, pack } from "../shared/progress.js";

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
const BOT = /"BOT": "([^"]+)"/.exec(read("wrangler.jsonc"))[1],
  post = async (body, head = {}, env = { BOT_TOKEN: TOKEN, SITE, BOT }) => {
    const r = await worker.fetch(
        new Request("https://bot.test/", {
          method: "POST",
          body: typeof body === "string" ? body : JSON.stringify(body),
          headers: { "x-telegram-bot-api-secret-token": secret, ...head },
        }),
        env,
      ),
      said = JSON.parse((r.ok && (await r.clone().text())) || "null"),
      no = said && refusal(said);
    check(!no, "Telegram refuses this answer:", no, said?.text);
    return r;
  },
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
  opens = (a) =>
    buttons(a)
      .filter((b) => b.web_app)
      .map((b) => b.web_app.url);
{
  const a = await says("/start");
  check(a.method === "sendMessage" && a.chat_id === 7 && a.text.includes("/games"), "/start says", a);
  check(opens(a).join() === SITE && !asked.length, "/start opens", opens(a));
  check(JSON.stringify(await says("/start@some_bot")) === JSON.stringify(a), "/start with the bot's name is different");
  check(JSON.stringify(await says("/start nowhere")) === JSON.stringify(a), "a link to a game that is gone");
  check(!a.text.includes("Ann"), "the bot uses people's names");
}
{
  /* first what kind, then the games of that kind */
  const a = await says("/games"),
    kinds = [...a.text.matchAll(/^\/(\w+)$/gm)].map((m) => m[1]);
  check(kinds.length > 2 && kinds.length < 8 && a.text.length < 700, "/games says", a.text);
  check(
    !["start", "games", "progress", "app", "help", "ads", "wish"].some((k) => kinds.includes(k)),
    "a kind has the name of a command",
    kinds,
  );
  check(opens(a).join() === `${SITE}?tgWebAppStartParam=surprise,${SITE}`, "/games opens", opens(a));
  check(asked.at(-1) === `${SITE}previews/games.json`, "the list comes from", asked.at(-1));
  const found = [];
  for (const k of kinds) {
    const some = await says(`/${k}`);
    check(
      some.reply_markup.inline_keyboard.length <= 12,
      k,
      "is a long list",
      some.reply_markup.inline_keyboard.length,
    );
    check(
      some.reply_markup.inline_keyboard.every((r) => r.length === 1 || r.every((b) => b.text.length <= 18)),
      "cut off",
    );
    check(JSON.stringify(await says(`/${k.toUpperCase()}@some_bot`)) === JSON.stringify(some), k, "written otherwise");
    found.push(...buttons(some).map((b) => [b.text, b.web_app.url].join(" ")));
  }
  check(
    found.sort().join() ===
      list
        .map((g) => `${g.title} ${SITE}${g.game}/index.html`)
        .sort()
        .join(),
    "a game is missing or twice",
    found.length,
  );
  /* the website may still have the list without kinds */
  website = () => Response.json(list.map(({ kind, ...g }) => g));
  check(opens(await says("/games")).length === list.length, "a list without kinds");
  website = () => Response.json(list);
  check(rows([]).length === 0, "no games, but a row");
}
for (const g of list) {
  const a = await says(`/start ${g.game}`);
  check(a.text === `${g.title}\n${g.text}` && opens(a)[0] === `${SITE}${g.game}/index.html`, "the link to", g.game, a);
  const to = new URL(buttons(a).find((b) => b.text === "Share").url).searchParams;
  check(to.get("url") === `https://t.me/${BOT}?startapp=${g.game}` && to.get("text") === g.title, "shares", `${to}`);
}
/* the name of a game whose ad somebody saw */
{
  const ads = JSON.parse(read("ads.json")),
    names = [...new Set(ads.map((a) => a.name))],
    to = async (text) => {
      const a = await says(text);
      return a.text.startsWith("Ads for ") ? /^Ads for (.+?) have shown/.exec(a.text)[1] : a.text.split("\n")[0];
    };
  for (const a of ads) {
    const what = `${a.name}, ${a.game}`;
    check(Object.keys(a).join() === "name,game,seen,source", what, "has", Object.keys(a));
    check(
      list.some((g) => g.game === a.game),
      what,
      "is no game of ours",
    );
    check(/^20[12]\d-(0[1-9]|1[0-2])$/.test(a.seen) && a.seen <= new Date().toISOString().slice(0, 7), what, a.seen);
    check(/^https:\/\/[^\s?#]+(\?see-all=reviews)?$/.test(a.source), what, "comes from", a.source);
  }
  check(new Set(ads.map((a) => `${a.name} ${a.game}`)).size === ads.length, "a line is there twice");
  for (const name of names) {
    const mine = ads.filter((a) => a.name === name),
      a = await says(name);
    for (const text of [name, name.toUpperCase(), name.split(":")[0], `the ad of ${name}!`, name.replaceAll(" ", "")])
      check((await to(text)) === name, text, "gives", await to(text));
    check(opens(a).join() === mine.map((m) => `${SITE}${m.game}/index.html`).join(), name, "opens", opens(a));
    for (const m of mine)
      check(
        buttons(a).some((b) => b.url === m.source),
        name,
        "doesn't show the source",
      );
    const order = buttons(a).map((b) => b.url ?? b.web_app?.url);
    check(
      mine.every((m) => order[order.indexOf(`${SITE}${m.game}/index.html`) + 1] === m.source),
      name,
      "has a source at the wrong game",
    );
    check(
      a.reply_markup.inline_keyboard.every((r) => !r[1] || r[0].web_app),
      name,
      "starts a row with a source",
    );
    /* it speaks about somebody's game: only what was seen, and that ours is not theirs */
    check(!/fake|scam|stol|mislead|lie/i.test(a.text) && a.text.includes("nothing to do with"), name, "says", a.text);
  }
  for (const g of list) check((await to(g.title)) === g.title, g.title, "gives", await to(g.title));
  for (const [text, name] of [
    ["homescape", "Homescapes"],
    ["Home scapes", "Homescapes"],
    ["gold & goblins", "Gold and Goblins"],
    ["kings choice", "King's Choice"],
    ["whiteout", "Whiteout Survival"],
    ["White out survival game", "Whiteout Survival"],
    ["what is the game in the fishdom ad?", "Fishdom"],
    ["save teh dog", "Save the dog"],
    ["z route", "Z Route: Redemption"],
    ["zroute", "Z Route: Redemption"],
    ["last war", "Last War: Survival"],
  ])
    check((await to(text)) === name, text, "gives", await to(text));
  /* rather nothing than a wrong name */
  for (const text of [
    "candy crush",
    "king",
    "merge",
    "home",
    "last day on earth",
    "survival",
    "game of thrones",
    "ad",
    "ok",
  ])
    check((await to(text)).startsWith("I don't know"), text, "gives", await to(text));
  website = () => Promise.reject(new Error("down"));
  check(opens(await says("Homescapes")).join() === SITE, "a name while the website is down");
  website = () => Response.json(list);
}
/* bringing progress along, and the app that older ones need for it */
{
  const p = await says("/progress"),
    app = await says("/app"),
    newest = "https://github.com/Kolahzary/the-ad-was-true/releases/latest",
    settings = readFileSync(new URL("../site/settings.html", import.meta.url), "utf8");
  /* the words on the buttons have to be the ones that people see there */
  for (const words of ["Copy my progress", "Load this code", "Keep the best of both"])
    check(p.text.includes(`"${words}"`) && settings.includes(`>${words}<`), "the steps and the page differ in", words);
  check(opens(p).join() === `${SITE}?tgWebAppStartParam=progress`, "/progress opens", opens(p));
  for (const a of [p, app]) {
    check(
      buttons(a).some((b) => b.url === newest),
      "no way to the newest app",
    );
    check(
      /over (it|the old one)/.test(a.text) && /Don't uninstall/.test(a.text),
      "somebody may lose everything",
      a.text,
    );
  }
  check(p.text.indexOf("too old") < p.text.indexOf("1. "), "the update has to come before the steps");
  check(
    app.text.includes("Android 8") && read("../tools/android/release-notes.md").includes("Android 8"),
    "which phones",
  );
  const code = await pack({ savedog: '{"done":{"x":3}}' });
  for (const t of [code, `my games ${code}`, "aB3-_".repeat(60), `${"aB3-_".repeat(60)}.`])
    check((await says(t)).text.startsWith("That is your progress") && opens(await says(t))[0] === opens(p)[0], "to", t);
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
for (const text of ["hello", "/help", "/", "<b>x</b>", "/start\n\n", "x ".repeat(2048)]) {
  const a = await says(text);
  check(opens(a).length === 1 && a.text.includes("/games") && a.text.length < 300, "to", text.slice(0, 20), "says", a);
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
/* only wishes.ts writes, and only wishes */
for (const f of ["worker.ts", "connect.ts", "sums.ts"])
  check(!/console\.|\.put\(|D1|KV|\.prepare\(|\.batch\(/.test(read(f)), f, "writes something down");
check(!/console\.|fetch\(/.test(read("wishes.ts")), "a wish goes somewhere else");
check(/"observability": \{ "enabled": false \}/.test(read("wrangler.jsonc")), "logs are on");

/* ---------- wishes ---------- */
{
  const PERSON = 7012345678,
    taken = [],
    before = globalThis.fetch;
  let WISHES = table();
  globalThis.fetch = async (url, o) => {
    if (!`${url}`.startsWith("https://api.telegram.org/")) return before(url);
    taken.push([`${url}`.split("/").at(-1), JSON.parse(o.body)]);
    return Response.json({ ok: true, result: true });
  };
  const env = () => ({ BOT_TOKEN: TOKEN, SITE, BOT, WISHES }),
    from = (id) => ({ id, is_bot: false, first_name: "Ann", username: "ann_b" }),
    chat = (id) => ({ id, type: "private", first_name: "Ann" }),
    json = async (r) => JSON.parse((await r.text()) || "null"),
    /** Somebody writes, perhaps as the answer to a message of the bot. */
    write = async (text, { to, id = PERSON } = {}) =>
      json(
        await post(
          {
            message: {
              message_id: 41,
              from: from(id),
              chat: chat(id),
              text,
              ...(to && { reply_to_message: { message_id: 40, from: { id: 1, is_bot: true }, text: to.text } }),
            },
          },
          {},
          env(),
        ),
      ),
    /** Somebody taps: what the message with the button answers is `about`. */
    tap = async (data, { about, id = PERSON, type = "private", message } = {}) =>
      json(
        await post(
          {
            callback_query: {
              id: "tap1",
              from: from(id),
              data,
              message: message ?? {
                message_id: 42,
                from: { id: 1, is_bot: true },
                chat: { ...chat(id), type },
                text: "x",
                ...(about && { reply_to_message: { message_id: 41, from: from(id), text: about } }),
              },
            },
          },
          {},
          env(),
        ),
      ),
    data = (a) =>
      buttons(a)
        .map((b) => b.callback_data)
        .filter(Boolean),
    wishes = () => WISHES.all("SELECT kind, wish FROM wishes ORDER BY id").map((w) => `${w.kind} ${w.wish}`),
    tells = (a) => /not your name/.test(a.text) && /the day and your (wish|words)/.test(a.text);

  /* the way to it, from everywhere */
  for (const text of ["/start", "/games", "/ads", "/help", "Homescapes"])
    check(data(await write(text)).join() === "wish", "no wish under", text);
  const choice = await write("/wish");
  check(tells(choice) && data(choice).join() === "levels,new", "/wish says", choice);
  check(JSON.stringify(await write("/Wish@some_bot")) === JSON.stringify(choice), "/wish written otherwise");
  let a = await tap("wish");
  check(a.method === "sendMessage" && a.text === choice.text && !("message_id" in a), "the button gives", a);
  check(taken.at(-1)?.join() === ["answerCallbackQuery", { callback_query_id: "tap1" }].join(), "the button waits on");

  /* more levels: only taps */
  a = await tap("levels");
  check(a.method === "editMessageText" && a.message_id === 42 && a.chat_id === PERSON && tells(a), "the kinds", a);
  const found = [];
  for (const k of data(a)) {
    const some = await tap(k);
    check(tells(some) && some.reply_markup.inline_keyboard.length <= 13, k, "gives", some);
    check(data(some).at(-1) === "levels", k, "has no way back");
    found.push(...data(some).slice(0, -1));
    check(
      some.reply_markup.inline_keyboard.every((r) => r.length === 1 || r.every((b) => b.text.length <= 18)),
      k,
      "is cut off",
    );
  }
  check(
    found.sort().join() ===
      list
        .map((g) => `more:${g.game}`)
        .sort()
        .join(),
    "a game is missing or twice",
  );
  check(
    [...found, ...data(a)].every((d) => Buffer.byteLength(d) <= 64),
    "too long for a button",
  );
  check(!wishes().length, "noted before the last tap");
  a = await tap("more:pull-the-pin");
  check(a.method === "editMessageText" && /^Noted, thank you: more levels for Pull the pin/.test(a.text), "noted", a);
  /* a second tap, or Telegram sending it again: thank you, but one wish */
  await Promise.all([tap("more:pull-the-pin"), tap("more:pull-the-pin")]);
  check(wishes().join() === "more pull-the-pin", "kept", wishes());

  /* a new game: the answer to the question */
  const question = await tap("new");
  check(question.method === "sendMessage" && question.reply_markup.force_reply && tells(question), "asks", question);
  a = await write("  A game\nwith\t<b>trains</b>\u202e\u0000 ", { to: question });
  check(a.method === "sendMessage" && a.text.startsWith("Noted") && !a.parse_mode, "noted", a);
  check(wishes().at(-1) === "new A game with <b>trains</b>", "kept", wishes());
  /* a command stays a command, and the progress code is no wish */
  check((await write("/games", { to: question })).text.startsWith("What would you like"), "a command as an answer");
  check((await write("aB3-_".repeat(60), { to: question })).text.startsWith("That is your progress"), "a code");
  /* the same words of somebody else, not of the bot, are no question */
  const quoted = await json(
    await post(
      {
        message: {
          message_id: 1,
          from: from(PERSON),
          chat: chat(PERSON),
          text: "flying",
          reply_to_message: { from: from(PERSON), text: question.text },
        },
      },
      {},
      env(),
    ),
  );
  check(quoted.text.startsWith("I don't know"), "noted without the question", quoted);
  check(wishes().length === 2, "kept", wishes());

  /* a name we have a game for gets the game first. Nothing is noted */
  for (const [text, game, words] of [
    ["Homescapes", JSON.parse(read("ads.json")).find((x) => x.name === "Homescapes").game, "Ads for Homescapes"],
    ["save the dog", "save-the-dog", "We have that one already"],
  ])
    for (const got of [await write(text, { to: question }), await write(`/wish ${text}`)]) {
      check(opens(got).includes(`${SITE}${game}/index.html`) && got.text.startsWith(words), text, "gives", got);
      check(tells(got) && /something else\?/.test(got.text) && data(got).join() === "note", text, "asks", got.text);
      check(got.reply_parameters?.message_id === 41, text, "forgets the words", got);
    }
  check(wishes().length === 2, "noted a name that we have");
  a = await tap("note", { about: "/wish Homescapes but with cats" });
  check(a.method === "editMessageText" && wishes().at(-1) === "new Homescapes but with cats", "kept", wishes());

  /* three a day, and what was not noted leaves the button there */
  for (const got of [
    await tap("more:save-the-dog"),
    await tap("note", { about: "more" }),
    await write("one more", { to: question }),
  ])
    check(got.method === "sendMessage" && /three wishes/.test(got.text), "a fourth wish", got);
  check((await tap("more:pull-the-pin")).text.startsWith("Noted"), "the same again, after three");
  check(wishes().length === 3, "kept a fourth", wishes());
  check((await tap("more:save-the-dog", { id: 8 })).text.startsWith("Noted"), "somebody else, after my three");

  /* what the bot doesn't know: it offers, and only a tap notes it */
  WISHES = table();
  for (const text of ["hello", "/wish hello"]) {
    a = await write(text);
    check(tells(a) && /note (it|this) as a wish/.test(a.text) && data(a).join() === "note", text, "says", a);
    check(a.reply_parameters?.message_id === 41 && a.reply_parameters.allow_sending_without_reply, text, "forgets");
  }
  check(!wishes().length && !WISHES.all("SELECT * FROM marks").length, "noted by itself");
  await tap("note", { about: "hello" });
  check(wishes().join() === "new hello", "kept", wishes());
  /* no words, too many, or the message is gone */
  for (const text of ["\u{1f600}", "...", "x".repeat(301), "aB3-_".repeat(60)]) {
    a = await tap("note", { about: text });
    check(a.method === "sendMessage" && data(a).join() === "new", text.slice(0, 9), "is noted", a);
  }
  for (const text of ["\u{1f600}", "x ".repeat(400)])
    check(!data(await write(text)).includes("note"), text.slice(0, 9), "is offered");
  check(/up to 300/.test((await write("x ".repeat(400), { to: question })).text), "too long, as an answer");
  check((await tap("note")).reply_markup.force_reply, "without the words it doesn't ask again");
  a = await tap("note", { message: { message_id: 42, date: 0, chat: chat(PERSON) } });
  check(a.reply_markup.force_reply, "a message too old for Telegram", a);
  check(wishes().length === 1, "kept", wishes());
  await tap("note", { about: "\u{1f600}".repeat(299) + "x" });
  check(wishes().length === 2, "300 characters are too long");
  for (const [text, right] of [
    ["a\r\n\u2028b\u0007c", "a b c"],
    ["\ud800x\u200f\u2066y\ufeff", "xy"],
    ["\u0645\u06cc\u200c\u062e", "\u0645\u06cc\u200c\u062e"],
    ["e\u0301", "\u00e9"],
  ])
    check(clean(text) === right, JSON.stringify(text), "becomes", JSON.stringify(clean(text)));

  /* a button that is gone, a strange one, and other places */
  check(/not there any more/.test((await tap("more:nowhere")).text), "a game that is gone");
  check(
    data(await tap("kind:nowhere")).every((d) => d.startsWith("kind:")),
    "a kind that is gone",
  );
  for (const got of [
    await tap("strange"),
    await tap(""),
    await tap(7),
    await tap("more:pull-the-pin", { type: "group" }),
    await tap("more:pull-the-pin", { message: {} }),
    await tap("more:pull-the-pin", { id: "7" }),
  ])
    check(got === null, "answers to a strange tap", got);
  check(wishes().length === 2, "kept", wishes());
  website = () => Promise.reject(new Error("down"));
  for (const d of ["levels", "kind:puzzles", "more:pull-the-pin"])
    check(/not answering/.test((await tap(d)).text), d, "while the website is down");
  website = () => Response.json(list.map(({ kind, ...g }) => g));
  check(data(await tap("levels")).length === list.length, "a list without kinds");
  website = () => Response.json(list);
  check(
    (await post({ callback_query: {} }, { "x-telegram-bot-api-secret-token": "x" }, env())).status === 403,
    "a tap",
  );

  /* what is kept: nothing about the person */
  {
    const names = WISHES.all("SELECT name FROM sqlite_master WHERE type = 'table'").map((t) => t.name),
      all = JSON.stringify(names.map((n) => WISHES.all(`SELECT * FROM ${n}`)));
    check(names.sort().join() === "counts,days,marks,wishes", "the tables", names);
    check(!all.includes(`${PERSON}`) && !/ann|tap1/i.test(all), "a person is in the table");
    check(
      Object.keys(WISHES.all("SELECT * FROM wishes")[0]).join() === "id,day,kind,wish,seen,topic" &&
        WISHES.all("SELECT * FROM wishes").every((w) => /^\d{4}-\d\d-\d\d$/.test(w.day) && !w.seen && !w.topic),
      "a wish has more than its day, kind and words",
    );
    check(/^[0-9a-f]{64}$/.test(WISHES.all("SELECT secret FROM days")[0].secret), "the secret of the day");
  }

  /* everybody together: 300 a day, also when they all come at once */
  WISHES = table();
  const many = await Promise.all(Array.from({ length: 310 }, (_, i) => note(WISHES, i + 1, "new", `wish ${i}`)));
  check(many.filter((n) => n === "noted").length === 300 && many.at(-1) === "full", "takes", many.length);
  check(wishes().length === 300 && WISHES.all("SELECT * FROM marks").length === 300, "kept", wishes().length);
  check(/notebook is full/.test((await write("trains", { to: question })).text), "a full day says nothing");
  WISHES = table();
  const mine = await Promise.all(Array.from({ length: 9 }, (_, i) => note(WISHES, 5, "new", `wish ${i}`)));
  check(mine.filter((n) => n === "noted").length === 3 && wishes().length === 3, "nine at once", mine);

  /* the next day: secret and marks go, with a new secret there are new marks */
  const person = () => WISHES.all("SELECT DISTINCT person FROM marks").map((m) => m.person),
    [old] = person();
  await tidy(WISHES);
  check(person().join() === old, "tidied away today's marks");
  WISHES.db.exec("UPDATE marks SET day = '2020-01-01'; UPDATE days SET day = '2020-01-01'");
  await worker.scheduled({}, { SITE, BOT, WISHES });
  check(!person().length && !WISHES.all("SELECT * FROM days").length, "yesterday's marks stay");
  check((await note(WISHES, 5, "new", "wish 1")) === "noted" && person()[0] !== old, "the mark is the same every day");
  check(wishes().length === 4, "wishes that nobody went through are gone", wishes());

  /* 90 days after we went through them only a count is left */
  const ago = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  WISHES = table();
  const put = WISHES.db.prepare("INSERT INTO wishes (day, kind, wish, seen, topic) VALUES (?, ?, ?, ?, ?)");
  for (const [kind, wish, seen, topic] of [
    ["more", "pull-the-pin", ago(91), null],
    ["more", "pull-the-pin", ago(200), null],
    ["more", "save-the-dog", ago(89), null],
    ["new", "choo choo", ago(91), "trains"],
    ["new", "my secret", ago(91), null],
    ["new", "very old, nobody read it", null, null],
  ])
    put.run(ago(300), kind, wish, seen, topic);
  await tidy(WISHES);
  await tidy(WISHES);
  put.run(ago(300), "new", "tschu tschu", ago(91), "trains");
  await tidy(WISHES);
  check(wishes().join() === "more save-the-dog,new very old, nobody read it", "left", wishes());
  check(
    WISHES.all("SELECT * FROM counts ORDER BY kind, topic")
      .map((c) => `${c.kind} ${c.topic} ${c.n}`)
      .join() === "more pull-the-pin 2,new something else 1,new trains 2",
    "the counts",
    WISHES.all("SELECT * FROM counts"),
  );

  /* no table, an empty database, one that is down: it says so, and everything else works */
  const broken = () => {
      throw new Error("over the limit");
    },
    empty = table();
  empty.db.exec("DROP TABLE marks");
  for (WISHES of [undefined, empty, { prepare: broken, batch: broken }]) {
    a = await tap("more:pull-the-pin");
    check(a.method === "sendMessage" && /can't note wishes just now/.test(a.text), "a table that is down", a);
    a = await write("trains", { to: question });
    check(/can't note/.test(a.text) && data(a).join() === "note" && a.reply_parameters, "has to be written twice", a);
    for (const text of ["/start", "/games", "/wish", "Homescapes", "hello"])
      check(!/can't note/.test((await write(text)).text), text, "without a table");
    await worker.scheduled({}, { SITE, BOT, WISHES });
  }
  check(empty.all("SELECT * FROM wishes").length === 0, "a wish without its mark");
  globalThis.fetch = before;
}

/* ---------- a card to share ---------- */
{
  const enc = (s) => new TextEncoder().encode(s),
    hmac = async (key, s) =>
      new Uint8Array(
        await crypto.subtle.sign(
          "HMAC",
          await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
          enc(s),
        ),
      ),
    /** What Telegram gives a page, signed as its documentation says. */
    signed = async (over = {}, token = TOKEN) => {
      const all = {
          query_id: "AAH",
          user: '{"id":77,"first_name":"Ann & Bo=b","language_code":"en"}',
          auth_date: `${Math.floor(Date.now() / 1000)}`,
          signature: "x_-",
          ...over,
        },
        lines = Object.entries(all)
          .map(([k, v]) => `${k}=${v}`)
          .sort()
          .join("\n"),
        hash = Buffer.from(await hmac(await hmac(enc("WebAppData"), token), lines)).toString("hex");
      return `${new URLSearchParams({ ...all, hash })}`;
    },
    good = await signed();
  let calls = [],
    telegram = () => Response.json({ ok: true, result: { id: "card1", expiration_date: 1 } });
  const before = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    if (!`${url}`.startsWith("https://api.telegram.org/")) return before(url);
    calls.push([`${url}`, JSON.parse(o.body)]);
    return telegram();
  };
  const ask = async (body, env = { BOT_TOKEN: TOKEN, SITE, BOT }) => {
    calls = [];
    const r = await worker.fetch(
        new Request("https://bot.test/share", {
          method: "POST",
          body: typeof body === "string" ? body : JSON.stringify(body),
        }),
        env,
      ),
      text = await r.text();
    check(r.headers.get("access-control-allow-origin") === new URL(SITE).origin, "the page can't read", r.status);
    check(!text.includes(TOKEN.slice(7)), "shows the token");
    return [r.status, text];
  };
  for (const g of list) {
    const [status, text] = await ask({ data: good, game: g.game }),
      [url, sent] = calls[0] ?? [];
    check(status === 200 && text === '{"id":"card1"}', "a card of", g.game, status, text);
    check(
      url === `https://api.telegram.org/bot${TOKEN}/savePreparedInlineMessage` && sent.user_id === 77,
      "asks",
      sent,
    );
    const { result } = sent;
    check(result.reply_markup.inline_keyboard[0][0].url === `https://t.me/${BOT}?startapp=${g.game}`, "Play goes to");
    const { message_text: words, link_preview_options: above } = result.input_message_content;
    check(result.type === "article" && result.title === g.title, "Telegram shows a photo's card but doesn't send it");
    check(above.url === `${SITE}${g.game}/index.html` && above.prefer_large_media, "the picture of", above.url);
    check(existsSync(new URL(`../site/previews/${g.game}.jpg`, import.meta.url)), "no picture for", g.game);
    check(words === g.title, "says", words);
    check(!JSON.stringify(sent).includes("Ann"), "a name is in the card");
  }
  for (const [what, body] of [
    ["nothing", ""],
    ["no JSON", "{"],
    ["null", "null"],
    ["no data", { game: "save-the-dog" }],
    ["data that is no text", { data: 7, game: "save-the-dog" }],
    ["another person", { data: good.replace("77", "78"), game: "save-the-dog" }],
    ["another bot", { data: await signed({}, `1${TOKEN}`), game: "save-the-dog" }],
    ["no signature", { data: good.replace(/&hash=.*/, ""), game: "save-the-dog" }],
    [
      "yesterday's",
      { data: await signed({ auth_date: `${Math.floor(Date.now() / 1000) - 90000}` }), game: "save-the-dog" },
    ],
    ["no date", { data: await signed({ auth_date: "x" }), game: "save-the-dog" }],
    ["nobody", { data: await signed({ user: "{}" }), game: "save-the-dog" }],
    ["far too much", { data: `${good}&x=${"x".repeat(10000)}`, game: "save-the-dog" }],
  ]) {
    const [status] = await ask(body);
    check(status === 403 && !calls.length, "makes a card for", what, status);
  }
  for (const game of ["nowhere", "../x", 7, undefined])
    check((await ask({ data: good, game }))[0] === 404 && !calls.length, "makes a card of", game);
  check((await ask({ data: good, game: "save-the-dog" }, { SITE, BOT }))[0] === 503, "without a token");
  for (telegram of [
    () => Response.json({ ok: false, description: "Bad Request" }),
    () => new Response("<html>"),
    () => Promise.reject(new Error(`fetch failed https://api.telegram.org/bot${TOKEN}/`)),
  ])
    check((await ask({ data: good, game: "save-the-dog" }))[0] === 502, "Telegram makes no card, and");
  globalThis.fetch = before;
}

/* ---------- the way online ---------- */
{
  const fine = { connected: true, menu: true, waiting: 0, problem: "" },
    /** A world in which everything is right, but for what is given. */
    go = async (how = {}, only = false) => {
      let now = "old";
      const did = [],
        said = [],
        w = {
          git: (what) => (what === "status" ? (how.changes ?? "") : what === "rev-parse" ? "abcdef1234" : ""),
          run: (...a) => did.push(a.join(" ")),
          wrangler: (what, ...a) => {
            if (what === "deployments")
              return `\n${JSON.stringify({ versions: [{ version_id: now, percentage: 100 }] })}\n`;
            did.push([what, ...a].join(" "));
            now = what === "deploy" ? "new" : a[0];
            return "";
          },
          json: async (url) =>
            url.includes("check-runs")
              ? { check_runs: [{ conclusion: how.tests ?? "success" }] }
              : ((now === "new" ? how.status : how.after) ?? fine),
          phone: async () => (did.push("phone"), how.phone ?? []),
          wait: async () => {},
          say: (t) => said.push(t),
          ...how.w,
        };
      const ok = await online(w, { only });
      return { ok, now, did: did.join("|"), said: said.join(" ") };
    };
  const all = await go();
  check(all.ok && all.now === "new" && !all.did.includes("rollback"), "all is fine, and", all);
  check(/build.*test\.mjs.*phone.*deploy/.test(all.did), "the order is", all.did);
  const dry = await go({}, true);
  check(dry.ok && dry.now === "old" && dry.did.includes("phone") && !dry.did.includes("deploy"), "a try", dry);
  for (const [what, how] of [
    ["changes that are not committed", { changes: " M telegram/worker.ts" }],
    ["another commit than main", { w: { git: (what, which) => (what === "rev-parse" ? which : "") } }],
    ["red tests", { tests: "failure" }],
    ["tests that still run", { tests: null, w: { json: async () => ({ check_runs: [{ conclusion: null }] }) } }],
    ["no tests at all", { w: { json: async () => ({ check_runs: [] }) } }],
    ["a flow that breaks on the phone", { phone: ["a new player: the star is gone"] }],
    ["no phone", { w: { phone: async () => Promise.reject(new Error("The emulator doesn't start")) } }],
  ]) {
    const r = await go(how);
    check(!r.ok && r.now === "old" && !r.did.includes("deploy") && r.said.startsWith("Nothing went"), what, "and", r);
  }
  for (const [what, status, words] of [
    ["not connected", { ...fine, connected: false }, "not connected"],
    ["a wrong menu", { ...fine, menu: false }, "menu"],
    ["a problem", { ...fine, problem: "Telegram refuses setMyCommands: x" }, "refuses setMyCommands"],
  ]) {
    const r = await go({ status });
    check(
      !r.ok && r.now === "old" && /deploy.*rollback old --yes/.test(r.did),
      what,
      "doesn't bring the old one back",
      r,
    );
    check(r.said.includes(words) && r.said.includes("back and fine"), what, "says", r.said);
  }
  const both = await go({ status: { ...fine, connected: false }, after: { ...fine, connected: false } });
  check(!both.ok && both.said.includes("still not fine"), "both are broken, and it says", both.said);
}

/* ---------- the pretend Telegram is as strict as the real one ---------- */
{
  const buttons = (...all) => ({ text: "x", reply_markup: { inline_keyboard: [all] } }),
    open = { text: "Play", web_app: { url: SITE } };
  for (const [what, words, q, where] of [
    ["no words", "message text is empty", { text: " \n" }],
    ["too many words", "message is too long", { text: "x".repeat(4097) }],
    ["a tag that isn't closed", "can't parse entities", { text: "<b>x", parse_mode: "HTML" }],
    ["a tag it doesn't know", "can't parse entities", { text: "<h1>x</h1>", parse_mode: "HTML" }],
    ["65 bytes in a button", "BUTTON_DATA_INVALID", buttons({ text: "a", callback_data: "é".repeat(33) })],
    [
      "a page without https",
      "Only HTTPS links are allowed",
      buttons({ text: "a", web_app: { url: "http://a.test/" } }),
    ],
    ["a link that is none", "Wrong HTTP URL", buttons({ text: "a", url: "a b" })],
    ["a button without words", "button text must be non-empty", buttons({ text: " ", callback_data: "a" })],
    ["a button that does nothing", "Text buttons are unallowed", buttons({ text: "a" })],
    ["a button that does two things", "Text buttons are unallowed", buttons({ ...open, callback_data: "a" })],
    ["nine buttons in a row", "BUTTON_ROW_TOO_LONG", buttons(...Array(9).fill(open))],
    ["a page from a card somebody was sent", "BUTTON_TYPE_INVALID", buttons(open), "inline"],
  ])
    check(refusal(q, where)?.includes(words), "Telegram takes", what, refusal(q, where));
  check(
    !refusal({ text: "x".repeat(4096), ...buttons(open, { text: "a", callback_data: "x".repeat(64) }) }),
    "too strict",
  );
  check(!refusal({ text: "<b>x</b> & <i>y</i>", parse_mode: "HTML" }), "too strict with tags");

  const before = globalThis.fetch;
  globalThis.fetch = internet;
  const tg = telegram({ files: () => JSON.stringify(list) }),
    ann = tg.person(),
    bob = tg.person("Bob"),
    call = async (method, q) => (await tg.asked(method, q)).json(),
    says = async (method, q) => (await call(method, q)).description ?? "fine";
  await ann.write("/wish");
  await ann.press(ann.buttons().find((b) => b.text === "More levels"));
  check(!tg.problems.length && ann.last().edited, "a tap on More levels:", tg.problems);
  const m = ann.last();
  for (const [what, words, method, q] of [
    [
      "the same words again",
      "message is not modified",
      "editMessageText",
      { chat_id: ann.id, message_id: m.message_id, text: m.text, reply_markup: m.reply_markup },
    ],
    [
      "a message of somebody else",
      "message to edit not found",
      "editMessageText",
      { chat_id: bob.id, message_id: m.message_id, text: "x" },
    ],
    [
      "what Ann wrote",
      "message can't be edited",
      "editMessageText",
      { chat_id: ann.id, message_id: ann.chat[0].message_id, text: "x" },
    ],
    ["nobody", "chat not found", "sendMessage", { chat_id: 5, text: "x" }],
    ["a tap that is no tap", "query is too old", "answerCallbackQuery", { callback_query_id: "x" }],
    ["a method that isn't there", "Not Found", "sendMesage", {}],
  ])
    check((await says(method, q)).includes(words), "Telegram takes", what, await says(method, q));
  bob.blocked = true;
  check(
    (await says("sendMessage", { chat_id: bob.id, text: "x" })) === "Forbidden: bot was blocked by the user",
    "blocked",
  );
  tg.problems.length = 0;
  /* a bot that says nothing to a tap: the button goes on waiting */
  await ann.press({ text: "A tap", callback_data: "nothing" });
  check(!tg.problems.length, "every tap has an answer", tg.problems);
  /* the Worker sets everything up at this Telegram by itself, and is then content */
  await tg.quarter();
  const is = await status(tg.token, parts(SITE, HERE, await secretOf(tg.token)), globalThis.fetch);
  check(is.connected && is.menu && !is.problem && tg.set.menu.text === "Play", "sets up", is, tg.problems);
  tg.end();
  globalThis.fetch = before;
}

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
  check(
    done.setWebhook.allowed_updates.join() === "message,callback_query",
    "Telegram sends more than messages and taps, or less",
  );
  check(done.setMySettings.can_join_groups === false, "can be added to groups, where the buttons don't work");
  check(done.setChatMenuButton.menu_button.web_app.url === SITE, "the button next to the text field");
  for (const { command } of done.setMyCommands.commands)
    check(!(await says(`/${command}`)).text.startsWith("I don't know"), command, "is in the menu and does nothing");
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

/* ---------- the Worker connects itself ---------- */
{
  const HERE = JSON.parse(/"HERE": ("[^"]+")/.exec(read("wrangler.jsonc"))[1]),
    env = { BOT_TOKEN: TOKEN, SITE, BOT, HERE },
    before = globalThis.fetch,
    /* a small Telegram that keeps what it is told */
    fresh = () => ({
      getMyCommands: [],
      getMyDescription: {},
      getMyShortDescription: {},
      getMe: {},
      getChatMenuButton: {},
      getWebhookInfo: {},
    });
  let has = fresh(),
    refuse = "",
    /* Telegram can't find the Worker by its name */
    lost = false,
    number = {
      Status: 0,
      Answer: [
        { type: 5, data: "x.test." },
        { type: 1, data: "192.0.2.7" },
      ],
    },
    sets = [];
  globalThis.fetch = async (url, { body } = {}) => {
    if (url === `https://dns.google/resolve?name=${new URL(HERE).hostname}&type=A`) return Response.json(number);
    const method = url.split("/").at(-1),
      told = JSON.parse(body);
    check(url === `https://api.telegram.org/bot${TOKEN}/${method}`, "calls", url);
    if (refuse === "down") throw new Error(`fetch failed ${url}`);
    if (method === refuse) return Response.json({ ok: false, description: `Bad Request ${TOKEN}` });
    if (method.startsWith("get")) return Response.json({ ok: true, result: has[method] });
    sets.push(method);
    if (method === "setMyCommands") has.getMyCommands = told.commands;
    if (method === "setMyDescription") has.getMyDescription = told;
    if (method === "setMyShortDescription") has.getMyShortDescription = told;
    if (method === "setMySettings") has.getMe = told;
    if (method === "setChatMenuButton") has.getChatMenuButton = told.menu_button;
    if (method === "setWebhook") {
      if (lost && !told.ip_address)
        return Response.json({
          ok: false,
          description: "Bad Request: bad webhook: Failed to resolve host: Temporary failure",
        });
      check(!told.ip_address || (lost && told.ip_address === "192.0.2.7"), "the number", told.ip_address);
      check(told.secret_token === secret, "the wrong secret");
      check(!told.drop_pending_updates, "throws away what people wrote in the meantime");
      has.getWebhookInfo = { url: told.url, allowed_updates: told.allowed_updates, pending_update_count: 0 };
    }
    return Response.json({ ok: true, result: true });
  };
  const run = async (e = env) => {
      sets = [];
      await worker.scheduled({}, e);
      return sets.join();
    },
    all = parts(SITE, HERE, secret),
    look = () => status(TOKEN, all, globalThis.fetch);
  check((await run()).split(",").length === 6, "sets", sets);
  check((await run()) === "", "sets again what is right", sets);
  let is = await look();
  check(is.connected && is.menu && is.waiting === 0 && !is.problem, "the status is", is);
  has.getMyCommands = has.getMyCommands.slice(1);
  check((await run()) === "setMyCommands", "a missing command", sets);
  /* a bot from before the wishes gets no taps. The order says nothing */
  has.getWebhookInfo.allowed_updates = ["message"];
  check((await run()) === "setWebhook", "a bot that gets no taps", sets);
  has.getWebhookInfo.allowed_updates = ["callback_query", "message"];
  check((await run()) === "", "the same in another order", sets);
  has.getWebhookInfo.url = "";
  check((await run()) === "setWebhook", "a lost connection", sets);
  /* an old error at Telegram is told for an hour. A wrong secret or address can be put right from here, a slow Worker can't */
  const now = Math.floor(Date.now() / 1000),
    error = (message, date) =>
      Object.assign(has.getWebhookInfo, { last_error_message: message, last_error_date: date });
  for (const e of ["Wrong response from the webhook: 403 Forbidden", "Failed to resolve host", "Connection refused"]) {
    error(e, now - 60);
    check((await run()) === "setWebhook", e, sets);
  }
  error("Read timeout expired", now - 60);
  is = await look();
  check(is.connected && is.problem.includes("timeout") && (await run()) === "", "a slow Worker", is, sets);
  error("Wrong response from the webhook: 403 Forbidden", now - 7200);
  check((await look()).connected && !(await look()).problem && (await run()) === "", "an old error", sets);
  /* Telegram can't find the address: it gets the number, by hand too. Without a number the page says why */
  lost = true;
  has = fresh();
  /* first by its name, then by its number */
  check((await run()).endsWith("setWebhook,setWebhook") && sets.length === 7, "a name that Telegram can't find", sets);
  check((await look()).connected && (await run()) === "", "connected by its number", sets);
  has = fresh();
  await setup("on", HERE, TOKEN);
  check(has.getWebhookInfo.url === HERE, "by hand, a name that Telegram can't find");
  number = { Status: 2 };
  has = fresh();
  is = await look();
  check(!is.connected && is.menu && is.problem.includes("resolve host"), "no number", is);
  lost = false;
  /* one that fails doesn't stop the rest */
  has = fresh();
  refuse = "setMyDescription";
  check((await run()).split(",").length === 5 && sets.includes("setWebhook"), "one is refused", sets);
  is = await look();
  check(is.connected && !is.menu && is.problem.includes("setMyDescription"), "refused, and the page says", is);
  for (refuse of ["down", "getMe", "getWebhookInfo"]) {
    is = JSON.stringify(await look());
    await run();
    check(!is.includes(TOKEN) && !is.includes(TOKEN.slice(7)) && /refuses|not answer/.test(is), refuse, "tells", is);
  }
  refuse = "";
  await run();
  check((await run({ ...env, BOT_TOKEN: undefined })) === "", "without a token");
  check(/no token/.test((await status(undefined, all, globalThis.fetch)).problem), "the status without a token");
  /* the page: nothing secret, and Telegram isn't asked for everybody who opens it */
  let asks = 0;
  const telegram = globalThis.fetch;
  globalThis.fetch = (...a) => (asks++, telegram(...a));
  const open = () => worker.fetch(new Request(`${HERE}status`), env),
    page = await (await open()).text();
  await Promise.all([open(), open(), open()]);
  check(asks === 6, "Telegram was asked", asks);
  check(JSON.parse(page).connected && !page.includes(secret) && !page.includes(TOKEN.slice(7)), "the page says", page);
  check(/"crons": \["\*\/15 /.test(read("wrangler.jsonc")), "nothing starts it");
  check(read("../shared/between.js").includes(`${HERE}share`), "the pages use another address");
  globalThis.fetch = before;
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
  check(
    JSON.stringify(start.kept) === '{"telegram":"9.6","telegramData":"user=x"}',
    "until the window closes it keeps",
    start.kept,
  );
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
  for (let i = 0; i < 20; i++)
    check(/^goes to [a-z-]+$/.test(link("surprise").sent.join()), "the surprise is", link("surprise").sent);
  /* an icon on the phone: offered only where Telegram can, and not again after it was asked for */
  for (const [status, before, after] of [
    ["missed", true, true],
    ["unknown", true, false],
    ["added", false, false],
    ["unsupported", false, false],
  ]) {
    const p = open("", { hash: HASH, proxy: true });
    check(has(p, "web_app_check_home_screen"), "doesn't ask for the icon");
    p.tell("home_screen_checked", { status });
    check(!!p.w.between.icon === before, "the icon when it is", status);
    p.w.between.icon?.();
    check(has(p, "web_app_add_to_home_screen") === before && !!p.w.between.icon === after, status, "and then");
    p.tell("home_screen_added", null);
    check(!p.w.between.icon, "offers an icon that is there");
  }
  /* a card, and a plain link where that doesn't work */
  const card = async (version, answer) => {
      const p = open("", { hash: HASH.replace("9.6", version), proxy: true });
      p.asked = [];
      p.w.AbortSignal = AbortSignal;
      p.w.fetch = async (url, o) => (p.asked.push([url, JSON.parse(o.body)]), answer());
      await p.w.between.share("save-the-dog", "Save the dog");
      return p;
    },
    plain =
      'web_app_open_tg_link {"path_full":"/share/url?url=https%3A%2F%2Ft.me%2Ftheadwastruebot%3Fstartapp%3Dsave-the-dog&text=Save%20the%20dog"}';
  check(plain.includes(encodeURIComponent(`https://t.me/${BOT}?`)), "the page has another bot");
  const ok = await card("8.0", () => Response.json({ id: "card1" }));
  check(has(ok, 'web_app_send_prepared_message {"id":"card1"}') && !has(ok, "web_app_open_tg_link"), "card", ok.sent);
  check(ok.asked[0][0].endsWith("/share") && ok.asked[0][1].data === "user=x", "asks the bot", ok.asked);
  ok.tell("prepared_message_failed", { error: "USER_DECLINED" });
  check(!has(ok, "web_app_open_tg_link"), "asks again after a no");
  ok.tell("prepared_message_failed", { error: "MESSAGE_EXPIRED" });
  check(ok.sent.at(-1) === plain, "after a card that failed", ok.sent.at(-1));
  for (const [version, answer] of [
    ["7.10", () => Response.json({ id: "card1" })],
    ["9.6", () => Response.json({}, { status: 403 })],
    ["9.6", () => Promise.reject(new Error("no internet"))],
    ["9.6", () => new Response("<html>")],
  ])
    check((await card(version, answer)).sent.at(-1) === plain, "without a card, version", version);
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
  /** game: in a game, see cloud.js. Otherwise the start page */
  const phone = (t, saves = {}, game = null) => {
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
        game,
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
  const all = collect(
    Object.fromEntries(
      Object.entries(JSON.parse(read("../shared/saves.json")).saves).map(([k, v]) => [
        k,
        typeof v === "string" ? v : JSON.stringify(v),
      ]),
    ),
  );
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
  /* the link of devices.js: a dead one goes out of the account, and never takes a newer one along */
  {
    const t = account(),
      a = phone(t),
      b = phone(t),
      at = () => t.kept.get("_link") ?? "";
    await a.keepLink("one");
    check((await b.link()) === "one", "the other phone has the link", await b.link());
    await b.forget("two");
    check(at() === "one", "forgets a link that is another one");
    await b.forget("one");
    check(!t.kept.has("_link") && (await a.link()) === "", "keeps a dead link", at());
    await b.forget("one");
    check(at() === "", "forgets it twice");
    /* a new link while the dead one is being taken out */
    await a.keepLink("old");
    await Promise.all([a.forget("old"), a.keepLink("new")]);
    check(at() === "new", "the new link went away with the dead one", at());
    /* no answer: it stays, and the next thing still gets its turn */
    t.say = () => ({ error: "x" });
    const failed = await a.forget("new").then(
      () => false,
      () => true,
    );
    t.say = () => undefined;
    check(failed && at() === "new", "without an answer", at());
    await a.keepLink("");
    check(!t.kept.has("_link"), "stuck after an error");
  }
  /* a game is running: what is new must wait, or the game writes over it. What was won in it goes to the account all the same, once */
  {
    const t = account();
    await phone(t, { savedog: dog({ x: 3 }) }).sync();
    let free = false,
      again = 0;
    const p = phone(t, { savedog: dog({ y: 1 }) }, { mayChange: () => free, afresh: () => again++ }),
      wrote = t.wrote;
    check((await p.sync()) === false && stars(p) === '{"y":1}' && !again, "changes a running game");
    const b = phone(t),
      once = t.wrote;
    await b.sync();
    check(once > wrote && stars(b) === '{"x":3,"y":1}', "a running game keeps its win to itself", stars(b));
    check((await p.sync()) === false && t.wrote === once, "and writes it again and again");
    free = true;
    check((await p.sync()) === true && stars(p) === '{"x":3,"y":1}' && again === 1, "and later", stars(p), again);
  }
  /* The game starts again to read what has arrived, but its old save is written once more just before, by a tap in the last moment.
     old: what the game knew. mine: what it writes. last: what this device and the account had in common */
  for (const [what, old, mine, last] of [
    ["a new device, Skip ad", undefined, dog({}), {}],
    ["an older save", dog({ x: 1 }), dog({ x: 1 }), { savedog: dog({ x: 1 }) }],
    ["an older save, a level won", dog({ x: 1 }), dog({ x: 1, z: 2 }), { savedog: dog({ x: 1 }) }],
  ]) {
    const t = account();
    await phone(t, { savedog: dog({ x: 3, y: 2 }) }).sync();
    const p = phone(
        t,
        { ...(old && { savedog: old }), "cloud-once": JSON.stringify(last) },
        { mayChange: () => true, afresh: () => (p.store.savedog = mine) },
      ),
      wrote = t.wrote;
    await p.sync();
    await p.sync();
    check(t.wrote === wrote, what, "changes the account from a page that knows only the old save");
    /* the next page, and another device */
    await phone(t, p.store).sync();
    const b = phone(t);
    await b.sync();
    const has = JSON.parse(stars(b));
    check(has.x === 3 && has.y === 2 && (!mine.includes("z") || has.z === 2), what, "and the account has", stars(b));
  }
  /* starting again must come to an end */
  {
    const t = account();
    await phone(t, all).sync();
    let store = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.replace(/:\d/, ":1")])),
      times = 0;
    for (let go = true; go && times < 9;) {
      go = false;
      const p = phone(t, store, { mayChange: () => true, afresh: () => ((go = true), times++) });
      await p.sync();
      store = p.store;
    }
    check(times === 1, "a game starts again", times, "times");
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
