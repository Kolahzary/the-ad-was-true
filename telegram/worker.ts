// The Telegram bot. Telegram sends what people write and tap to this Worker, and the answer goes back in the reply. README.md says how
// to put it online. What it says is in chat.ts, what it notes in notes.ts, how it understands voice messages in voice.ts.
import { answer, games, linkTo, tapped, type Answer, type Env, type Message } from "./chat.ts";
import { button, caller, parts, repair, status } from "./connect.ts";
import { keep, kept, langOf, ours, words } from "./languages.ts";
import { news, round } from "./news.ts";
import { notes, works } from "./notes.ts";
import { owner } from "./owner.ts";
import { bytes, hex, hmac, same } from "./sums.ts";
import { hear } from "./voice.ts";

interface Tap {
  id?: unknown;
  data?: unknown;
  from?: { id?: unknown; language_code?: unknown };
  message?: Message;
}
/** What Telegram has to show with every message: made from the token, so there is no second secret to keep. */
export const secretOf = async (token: string) => hex(await hmac(bytes(token), "webhook"));
const fromTelegram = async (request: Request, env: Env) => {
  if (!env.BOT_TOKEN) return false;
  return same(request.headers.get("x-telegram-bot-api-secret-token") ?? "", await secretOf(env.BOT_TOKEN));
};
/** Who has the page open and in which language their Telegram is, or nothing. Telegram signs what it tells a page: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app */
const playerOf = async (data: string, token: string) => {
  const told = new URLSearchParams(data),
    hash = told.get("hash") ?? "";
  told.delete("hash");
  const lines = [...told].map(([k, v]) => `${k}=${v}`).sort();
  if (!same(hash, hex(await hmac(await hmac(bytes("WebAppData"), token), lines.join("\n"))))) return;
  /* somebody may have copied it from an old window */
  if (!(Date.now() / 1000 - Number(told.get("auth_date")) < 86400)) return;
  try {
    const { id, language_code: code } = JSON.parse(told.get("user") ?? "") as { id?: unknown; language_code?: unknown };
    return typeof id === "number" && id ? { id, code } : undefined;
  } catch {
    return;
  }
};
/** The bot as it is for this person: in their language. code: what their Telegram has. */
const envFor = async (env: Env, who: number, code: unknown): Promise<Env> => {
  const row = await kept(env.WISHES, who);
  return { ...env, lang: langOf(env.LANGS, row?.chosen && row.lang, code) };
};
/** The button next to the text field in this chat. */
const setButton = (env: Env, who: number) =>
  caller(env.BOT_TOKEN!, fetch)("setChatMenuButton", {
    chat_id: who,
    menu_button: button(env.SITE, words(env.lang).play),
  }).catch(() => {});

/** What a page inside Telegram sends, and who has it open. */
const asked = async (request: Request, env: Env) => {
  const reply = (status: number, body: object = {}) =>
    Response.json(body, { status, headers: { "access-control-allow-origin": new URL(env.SITE).origin } });
  if (!env.BOT_TOKEN) return { no: reply(503) };
  let q = null as {
    data?: unknown;
    game?: unknown;
    games?: unknown;
    done?: unknown;
    do?: unknown;
    lang?: unknown;
  } | null;
  try {
    const text = await request.text();
    if (text.length < 10000) q = JSON.parse(text) as typeof q;
  } catch {
    /* the same as nothing */
  }
  const user = typeof q?.data === "string" && (await playerOf(q.data, env.BOT_TOKEN));
  return user ? { q: q!, user: user.id, env: await envFor(env, user.id, user.code), reply } : { no: reply(403) };
};
/** The same when it is about one game. */
const fromPage = async (request: Request, world: Env) => {
  const { no, q, user, env, reply } = await asked(request, world);
  if (no) return { no };
  const { game } = q;
  const g = (await games(env)).find((g) => g.game === game);
  return g ? { g, user, env, reply } : { no: reply(404) };
};
/** One tap in a game: more levels, please. The page says what came of it. */
const wish = async (request: Request, world: Env) => {
  const { no, g, user, env, reply } = await fromPage(request, world);
  if (no) return no;
  /* so that we write back in the same language */
  if (env.lang !== "en") await keep(env.WISHES, user, env.lang!);
  const { is } = await notes(env.WISHES, user).note("more", "", { game: g.game });
  return reply(is === "down" ? 503 : 200, { is });
};
/** The switch in Settings: news about the games, please. */
const switched = async (request: Request, world: Env) => {
  const { no, q, user, env, reply } = await asked(request, world);
  if (no) return no;
  if (q.do !== "on" && q.do !== "off" && q.do !== "is") return reply(400);
  const on = await news(env, user, q.do, q.games, q.done);
  return on === undefined ? reply(503) : reply(200, { on });
};
/** Somebody has chosen a language in Settings: from now on the bot speaks it too. */
const chose = async (request: Request, world: Env) => {
  const { no, q, user, env, reply } = await asked(request, world);
  if (no) return no;
  const lang = ours(q.lang);
  if (!lang) return reply(400);
  if (!(await keep(env.WISHES, user, lang, true))) return reply(503);
  await setButton({ ...env, lang }, user);
  return reply(200, { lang });
};
/** A card with the picture, a word about the game and a Play button. The player chooses who gets it, the bot only learns which game. */
const share = async (request: Request, world: Env) => {
  const { no, g, user, env, reply } = await fromPage(request, world);
  if (no) return no;
  try {
    const made = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/savePreparedInlineMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          user_id: user,
          result: {
            /* a photo's card is shown and then not sent, so this is a text with the page's picture above it, like after /start <game> */
            type: "article",
            id: g.game,
            title: g.title,
            input_message_content: {
              /* the preview already says what the game is */
              message_text: g.title,
              link_preview_options: {
                url: `${env.SITE}${g.game}/index.html`,
                prefer_large_media: true,
                show_above_text: true,
              },
            },
            reply_markup: { inline_keyboard: [[{ text: words(env.lang).play, url: linkTo(env.BOT, g.game) }]] },
          },
          allow_user_chats: true,
          allow_group_chats: true,
          allow_channel_chats: true,
        }),
      }),
      { result } = (await made.json()) as { result?: { id?: unknown } };
    return typeof result?.id === "string" ? reply(200, { id: result.id }) : reply(502);
  } catch {
    /* the error has the address in it, and that has the token */
    return reply(502);
  }
};

const done = (status = 200) => new Response(null, { status }),
  mine = async (env: Env) => parts(env.SITE, env.HERE, env.BOT_TOKEN ? await secretOf(env.BOT_TOKEN) : "", env.LANGS);
/** The answer goes back in the reply, so the bot doesn't have to ask Telegram for anything. */
const speak = (said: Answer | undefined, about: Message) =>
  said
    ? Response.json({
        method: said.edit ? "editMessageText" : "sendMessage",
        chat_id: about.chat?.id,
        ...(said.edit && { message_id: about.message_id }),
        ...(said.to && { reply_parameters: { message_id: about.message_id, allow_sending_without_reply: true } }),
        ...said.body,
      })
    : done();
/* anybody can open the status page, so Telegram is asked once a minute at most */
let last: { at: number; is: Promise<object> } | undefined;
export default {
  async fetch(request: Request, env: Env, later?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && pathname === "/share") return share(request, env);
    if (request.method === "POST" && pathname === "/wish") return wish(request, env);
    if (request.method === "POST" && pathname === "/news") return switched(request, env);
    if (request.method === "POST" && pathname === "/lang") return chose(request, env);
    if (pathname === "/look") return owner(request, env);
    if (request.method === "GET" && pathname === "/status") {
      if (!last || Date.now() - last.at > 60000)
        last = {
          at: Date.now(),
          // oxlint-disable-next-line unicorn/no-await-in-promise-methods -- status() needs what mine() gives
          is: Promise.all([status(env.BOT_TOKEN, await mine(env), fetch), works(env.WISHES)]).then(([s, notebook]) => ({
            ...s,
            notebook,
            voice: !!env.AI,
          })),
        };
      return Response.json(await last.is);
    }
    if (request.method !== "POST" || pathname !== "/") return done(404);
    if (!(await fromTelegram(request, env))) return done(403);
    /* what we don't understand is fine too: otherwise Telegram sends it again and again */
    let update: { message?: Message; callback_query?: Tap } | null;
    try {
      update = (await request.json()) as typeof update;
    } catch {
      return done();
    }
    const tap = update?.callback_query,
      message = tap ? tap.message : update?.message,
      chat = message?.chat;
    /* a button that opens a page inside Telegram only works in a chat with the bot itself */
    if (!message || chat?.type !== "private") return done();
    if (tap) {
      /* takes the waiting sign off the button. Whether it arrives changes nothing */
      if (typeof tap.id === "string" && env.BOT_TOKEN) {
        const off = caller(env.BOT_TOKEN, fetch)("answerCallbackQuery", { callback_query_id: tap.id }).catch(() => {});
        later?.waitUntil(off);
      }
      if (typeof tap.data !== "string" || typeof tap.from?.id !== "number") return done();
      return speak(
        await tapped(tap.data, await envFor(env, tap.from.id, tap.from.language_code), tap.from.id),
        message,
      );
    }
    if (typeof message.from?.id !== "number") return done();
    const who = message.from.id,
      begins = /^\/start\b(?:.*language-([a-z]{2})$)?/.exec(`${message.text}`),
      /* t.me/<bot>?start=language-fa: also before that language is live, to read it */
      wanted = ours(begins?.[1]);
    if (wanted) await keep(env.WISHES, who, wanted, true);
    const theirs = await envFor(env, who, message.from.language_code);
    if (begins && (wanted || theirs.lang !== "en")) later?.waitUntil(setButton(theirs, who));
    /* understanding a voice message takes a few seconds: until then the chat says that the bot is writing */
    const listen = (file: string) => {
      later?.waitUntil(
        caller(env.BOT_TOKEN!, fetch)("sendChatAction", { chat_id: chat.id, action: "typing" }).catch(() => {}),
      );
      return hear(file, env, fetch);
    };
    return speak(await answer(message, theirs, who, listen), message);
  },
  async scheduled(when: { scheduledTime?: number } | undefined, env: Env) {
    /* one that fails doesn't stop the other. Both are tried again in fifteen minutes */
    if (env.BOT_TOKEN) await repair(env.BOT_TOKEN, await mine(env), fetch).catch(() => {});
    await round(env, when?.scheduledTime ?? Date.now()).catch(() => {});
  },
};
