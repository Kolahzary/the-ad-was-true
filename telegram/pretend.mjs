// A pretend Telegram for the tests: a chat with the bot, accounts with their storage, and phones whose windows open the real pages.
// The Worker is the real one, with a real local table. It refuses what Telegram refuses, with the same words. When the real one refuses
// something that this one lets through, the rule is added here first, and then the bug is repaired.
//   const tg = telegram({ files });            files(path): the page or file of the website, or null
//   const ann = tg.person("Ann");
//   await ann.write("/games");                 what the bot says is in ann.said(), its buttons in ann.buttons()
//   const phone = await ann.phone(browser);    a device. The same person can have several
//   const page = await phone.tap("Play");      a tap on a button: a page of the browser, or null when the answer is in the chat
//   tg.problems                                everything that Telegram would have refused, and taps without an answer
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { bytes, hex, hmac } from "./sums.ts";
import worker, { secretOf } from "./worker.ts";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"),
  setting = (name) => new RegExp(`"${name}": "([^"]+)"`).exec(read("wrangler.jsonc"))[1];
export const SITE = setting("SITE"),
  BOT = setting("BOT"),
  HERE = setting("HERE");

/* ---------- what Telegram refuses ---------- */
class Refused extends Error {
  constructor(words, code = 400) {
    super(
      `${{ 400: "Bad Request", 403: "Forbidden", 404: "Not Found", 429: "Too Many Requests" }[code]}${words ? `: ${words}` : ""}`,
    );
    this.code = code;
  }
}
const size = (s) => new TextEncoder().encode(s).length,
  KINDS = ["url", "callback_data", "web_app", "login_url", "switch_inline_query", "copy_text"],
  link = (s) => {
    try {
      const u = new URL(s);
      return /^(https?|tg):$/.test(u.protocol) && (u.protocol === "tg:" || u.hostname.includes("."));
    } catch {
      return false;
    }
  };
/** where: "chat" with the bot itself, or "inline" for a card that somebody sends on: there no page can be opened directly. */
export const markup = (m, where = "chat") => {
  if (m === undefined) return;
  if (m?.force_reply) {
    const hint = m.input_field_placeholder;
    if (hint !== undefined && !(hint.length >= 1 && hint.length <= 64))
      throw new Refused("input field placeholder is too long");
    return;
  }
  if (!Array.isArray(m?.inline_keyboard) || !m.inline_keyboard.every(Array.isArray))
    throw new Refused("object expected as reply markup");
  const all = m.inline_keyboard.flat();
  if (all.length > 100) throw new Refused("reply markup is too long");
  if (m.inline_keyboard.some((r) => r.length > 8)) throw new Refused("BUTTON_ROW_TOO_LONG");
  for (const b of all) {
    if (typeof b.text !== "string" || !b.text.trim())
      throw new Refused("inline keyboard button text must be non-empty");
    const has = KINDS.filter((k) => k in b);
    if (has.length !== 1 || Object.keys(b).length !== 2)
      throw new Refused("Text buttons are unallowed in the inline keyboard");
    if ("callback_data" in b && !(size(b.callback_data) >= 1 && size(b.callback_data) <= 64))
      throw new Refused("BUTTON_DATA_INVALID");
    if ("url" in b && !link(b.url))
      throw new Refused(`inline keyboard button URL '${b.url}' is invalid: Wrong HTTP URL`);
    if ("web_app" in b) {
      if (where !== "chat") throw new Refused("BUTTON_TYPE_INVALID");
      if (!link(b.web_app?.url) || !b.web_app.url.startsWith("https://"))
        throw new Refused(
          `inline keyboard button Web App URL '${b.web_app?.url}' is invalid: Only HTTPS links are allowed`,
        );
    }
  }
};
/** Formatting as Telegram reads it: only the tags it knows, all of them closed. */
const HTML = /^(b|strong|i|em|u|ins|s|strike|del|a|code|pre|tg-spoiler|blockquote|span|tg-emoji)$/;
const formatted = (text, mode) => {
  if (mode === undefined) return text;
  if (mode !== "HTML") throw new Refused("unsupported parse_mode: this pretend Telegram only reads HTML");
  const open = [];
  for (const [, end, tag] of text.matchAll(/<(\/?)([a-z-]*)[^>]*>?/gi)) {
    if (!HTML.test(tag)) throw new Refused(`can't parse entities: Unsupported start tag "${tag}"`);
    if (!end) open.push(tag);
    else if (open.pop() !== tag) throw new Refused("can't parse entities: Unmatched end tag");
  }
  if (open.length)
    throw new Refused(`can't parse entities: Can't find end tag corresponding to start tag "${open.pop()}"`);
  return text.replace(/<[^>]*>/g, "");
};
const words = ({ text, parse_mode: mode, link_preview_options: above }) => {
  if (typeof text !== "string" || !text.trim()) throw new Refused("message text is empty");
  const plain = formatted(text, mode);
  if (plain.length > 4096) throw new Refused("message is too long");
  if (above?.url && !link(above.url)) throw new Refused("WEBPAGE_URL_INVALID");
  return plain;
};

/** What Telegram would say to a text with buttons, or nothing when it takes it. */
export const refusal = (q, where) => {
  try {
    words(q);
    markup(q.reply_markup, where);
  } catch (e) {
    if (!(e instanceof Refused)) throw e;
    return e.message;
  }
};

/* ---------- the internet of this process ---------- */
/* The Worker asks for things with fetch, as at Cloudflare. Each pretend Telegram has a token of its own, so many can be used at once */
const world = new Map(),
  outside = globalThis.fetch;
export const internet = async (url, o) => {
  const [, whose, path] = /^https:\/\/api\.telegram\.org\/file\/bot([^/]+)\/(.+)$/.exec(`${url}`) ?? [];
  if (whose) {
    const kept = [...(world.get(whose)?.sent.values() ?? [])].find((f) => f.path === path);
    return kept ? new Response(kept.body) : new Response(null, { status: 404 });
  }
  const [, token, method] = /^https:\/\/api\.telegram\.org\/bot([^/]+)\/(\w+)$/.exec(`${url}`) ?? [];
  if (token) {
    const tg = world.get(token);
    if (!tg) return Response.json({ ok: false, error_code: 401, description: "Unauthorized" }, { status: 401 });
    return tg.asked(method, JSON.parse(o?.body || "{}"));
  }
  if (`${url}`.startsWith(SITE)) {
    /* the Worker doesn't say for whom it asks. Some of these Telegrams have no website, and the others all have the same */
    let body = null;
    for (const tg of world.values()) body ??= tg.files(`${url}`.slice(SITE.length));
    return body ? new Response(body) : new Response(null, { status: 404 });
  }
  return outside(url, o);
};
globalThis.fetch = internet;
/** Cloudflare's table, as far as the Worker uses it. */
export const table = () => {
  const db = new DatabaseSync(":memory:"),
    statement = (sql, values = []) => ({
      bind: (...v) => statement(sql, v),
      first: async () => db.prepare(sql).get(...values) ?? null,
      now: () => ({ results: db.prepare(sql).all(...values) }),
    });
  db.exec(read("table.sql"));
  return {
    prepare: (sql) => statement(sql),
    batch: async (all) => {
      db.exec("BEGIN");
      try {
        const out = all.map((s) => s.now());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    all: (sql, ...values) => db.prepare(sql).all(...values),
    db,
  };
};

/** From which version Telegram knows what a page asks for. Everything else has always been there. */
const SINCE = {
  web_app_trigger_haptic_feedback: 6.1,
  web_app_invoke_custom_method: 6.9,
  web_app_request_write_access: 6.9,
  web_app_setup_swipe_behavior: 7.7,
  web_app_check_home_screen: 8,
  web_app_add_to_home_screen: 8,
  web_app_send_prepared_message: 8,
  web_app_request_safe_area: 8,
  web_app_request_content_safe_area: 8,
  web_app_ready: 0,
  web_app_expand: 0,
  web_app_close: 0,
  web_app_setup_back_button: 0,
  web_app_open_link: 0,
  web_app_open_tg_link: 0,
};
const FILES = { photo: "jpg", video: "mp4", animation: "mp4", document: "png", voice: "oga", sticker: "webp" };
let count = 0;
export const telegram = ({ files, limits = {} }) => {
  const token = `${123456 + ++count}:${"aB3-_".repeat(7)}`,
    problems = [],
    people = new Map(),
    cards = new Map(),
    taps = new Map(),
    /* what people have sent: pictures, videos, voice messages */
    sent = new Map(),
    set = {},
    WISHES = table(),
    env = { BOT_TOKEN: token, SITE, BOT, HERE, WISHES, LANGS: setting("LANGS"), ...limits };
  let number = 0;
  const personOf = (id) => {
    const p = people.get(id);
    if (!p) throw new Refused("chat not found");
    if (p.blocked) throw new Refused("bot was blocked by the user", 403);
    return p;
  };
  const language = (l) => {
    if (!/^([a-z]{2})?$/.test(l)) throw new Refused("LANGUAGE_CODE_INVALID");
  };
  /** The methods of https://core.telegram.org/bots/api that the bot uses. */
  const METHODS = {
    sendMessage: (q) => {
      const p = personOf(q.chat_id),
        text = words(q);
      markup(q.reply_markup);
      const to = q.reply_parameters;
      if (to && !p.chat.some((m) => m.message_id === to.message_id) && !to.allow_sending_without_reply)
        throw new Refused("message to be replied not found");
      const m = {
        message_id: ++number,
        bot: true,
        text,
        reply_markup: q.reply_markup,
        above: q.link_preview_options?.url,
        reply_to: p.chat.find((o) => o.message_id === to?.message_id),
      };
      p.chat.push(m);
      return m;
    },
    editMessageText: (q) => {
      const p = personOf(q.chat_id),
        m = p.chat.find((o) => o.message_id === q.message_id),
        text = words(q);
      markup(q.reply_markup);
      if (!m) throw new Refused("message to edit not found");
      if (!m.bot) throw new Refused("message can't be edited");
      if (m.text === text && JSON.stringify(m.reply_markup) === JSON.stringify(q.reply_markup))
        throw new Refused(
          "message is not modified: specified new message content and reply markup are exactly the same as a current content and reply markup of the message",
        );
      return Object.assign(m, { text, reply_markup: q.reply_markup, above: q.link_preview_options?.url, edited: true });
    },
    sendChatAction: (q) => {
      personOf(q.chat_id);
      if (!/^(typing|upload_photo|record_voice)$/.test(q.action))
        throw new Refused("wrong parameter action in request");
      return true;
    },
    getFile: ({ file_id: id }) => {
      const f = sent.get(id);
      if (!f) throw new Refused("wrong file_id or the file is temporarily unavailable");
      if (f.body.length > 20 * 1024 * 1024) throw new Refused("file is too big");
      return { file_id: id, file_size: f.body.length, file_path: f.path };
    },
    answerCallbackQuery: (q) => {
      const tap = taps.get(q.callback_query_id);
      if (!tap || tap.answered)
        throw new Refused("query is too old and response timeout expired or query ID is invalid");
      if ((q.text ?? "").length > 200) throw new Refused("MESSAGE_TOO_LONG");
      tap.answered = true;
      return true;
    },
    savePreparedInlineMessage: (q) => {
      if (!people.has(q.user_id)) throw new Refused("USER_ID_INVALID");
      const { result: r } = q;
      if (r?.type !== "article" || !r.id || size(r.id) > 64 || !r.title) throw new Refused("RESULT_TYPE_INVALID");
      const text = words({
        text: r.input_message_content?.message_text,
        link_preview_options: r.input_message_content?.link_preview_options,
      });
      markup(r.reply_markup, "inline");
      if (!(q.allow_user_chats || q.allow_bot_chats || q.allow_group_chats || q.allow_channel_chats))
        throw new Refused("PEER_TYPES_INVALID");
      const id = `card${++number}`;
      cards.set(id, { who: q.user_id, text, title: r.title, reply_markup: r.reply_markup });
      return { id, expiration_date: Math.floor(Date.now() / 1000) + 600 };
    },
    setMyCommands: ({ commands, language_code: l = "" }) => {
      language(l);
      if (commands.length > 100) throw new Refused("BOT_COMMANDS_TOO_MUCH");
      for (const c of commands) {
        if (!/^[a-z0-9_]{1,32}$/.test(c.command)) throw new Refused("BOT_COMMAND_INVALID");
        if (!(c.description.length >= 1 && c.description.length <= 256))
          throw new Refused("BOT_COMMAND_DESCRIPTION_INVALID");
      }
      set[`commands${l}`] = commands;
      return true;
    },
    getMyCommands: ({ language_code: l = "" }) => set[`commands${l}`] ?? [],
    setMyDescription: ({ description = "", language_code: l = "" }) => {
      language(l);
      if (description.length > 512) throw new Refused("BOT_DESCRIPTION_TOO_LONG");
      set[`description${l}`] = description;
      return true;
    },
    getMyDescription: ({ language_code: l = "" }) => ({ description: set[`description${l}`] ?? set.description ?? "" }),
    setMyShortDescription: ({ short_description: s = "", language_code: l = "" }) => {
      language(l);
      if (s.length > 120) throw new Refused("BOT_SHORT_DESCRIPTION_TOO_LONG");
      set[`short${l}`] = s;
      return true;
    },
    getMyShortDescription: ({ language_code: l = "" }) => ({ short_description: set[`short${l}`] ?? set.short ?? "" }),
    setMySettings: (q) => Object.assign(set, q) && true,
    getMe: () => ({
      id: Number(token.split(":")[0]),
      is_bot: true,
      username: BOT,
      can_join_groups: set.can_join_groups ?? true,
    }),
    setChatMenuButton: ({ menu_button: b, chat_id: who }) => {
      if (b.type === "web_app") markup({ inline_keyboard: [[{ text: b.text, web_app: b.web_app }]] });
      if (who) personOf(who).menu = b;
      else set.menu = b;
      return true;
    },
    getChatMenuButton: () => set.menu ?? { type: "commands" },
    setWebhook: (q) => {
      if (!`${q.url}`.startsWith("https://"))
        throw new Refused("bad webhook: An HTTPS URL must be provided for webhook");
      if (!/^[\w-]{1,256}$/.test(q.secret_token ?? "x"))
        throw new Refused("secret token contains unallowed characters");
      set.hook = q;
      return true;
    },
    getWebhookInfo: () => ({ url: "", pending_update_count: 0, ...set.hook }),
  };
  /** What the bot asks for, on its own or as the answer to an update. */
  const ask = (method, q) => {
    if (!METHODS[method]) throw new Refused("", 404);
    return METHODS[method](q);
  };
  /** Sends the bot what somebody did, and does what it answers. */
  const update = async (what) => {
    const waits = [],
      r = await worker.fetch(
        new Request(HERE, {
          method: "POST",
          headers: { "x-telegram-bot-api-secret-token": await secretOf(token) },
          body: JSON.stringify({ update_id: ++number, ...what }),
        }),
        env,
        { waitUntil: (p) => waits.push(p) },
      ),
      text = await r.text();
    await Promise.all(waits);
    if (!r.ok) problems.push(`the bot answers with ${r.status}, so Telegram sends it again and again`);
    if (!text) return null;
    const { method, ...q } = JSON.parse(text);
    try {
      return ask(method, q);
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      problems.push(`${method}: ${e.message}. The text was: ${`${q.text}`.slice(0, 60)}`);
      return null;
    }
  };

  const person = (name = "Ann", { blocked = false, stranger = false, language: code = "en" } = {}) => {
    const id = 7000000000 + ++number,
      from = { id, is_bot: false, first_name: name, username: `${name.toLowerCase()}_x`, language_code: code },
      chat = [],
      /* the storage that Telegram gives every bot for every player */
      account = new Map(),
      last = () => chat.findLast((m) => m.bot),
      seen = (m) =>
        m && {
          message_id: m.message_id,
          date: Math.floor(Date.now() / 1000),
          chat: { id, type: "private", first_name: name },
          from: m.bot ? { id: 1, is_bot: true, first_name: "bot", username: BOT } : from,
          ...(m.text ? { text: m.text } : {}),
          ...m.more,
          ...(m.reply_to ? { reply_to_message: { ...seen({ ...m.reply_to, reply_to: undefined }) } } : {}),
        };
    const me = {
      id,
      name,
      chat,
      account,
      blocked,
      /** ok, slow, full (nothing new can be kept) or silent (no answer at all). */
      mood: "ok",
      /** Something that happens before the storage answers. */
      before: null,
      last,
      said: () => last()?.text ?? "",
      buttons: () => last()?.reply_markup?.inline_keyboard?.flat() ?? [],
      /** answering: to the bot's last message. Telegram does that by itself when the bot has asked for it. more: a photo and so on. */
      write: async (text, { answering = !!last()?.reply_markup?.force_reply, ...more } = {}) => {
        const m = { message_id: ++number, bot: false, text, more, reply_to: answering ? last() : undefined };
        chat.push(m);
        await update({ message: seen(m) });
        return me.said();
      },
      /** A picture and so on: photo, video, animation, document, voice, sticker. body: what is in the file. together: the same for several that are
          sent at once. */
      send: async (what, { words = "", body = `a ${what}`, together, seconds = 5, bytes: size_, mime } = {}) => {
        const file_id = `${what}_${++number}`,
          file = { file_id, file_unique_id: `u${number}`, file_size: size_ ?? body.length };
        sent.set(file_id, { body: new TextEncoder().encode(body), path: `${what}s/file_${number}.${FILES[what]}` });
        if (/video|animation|voice/.test(what)) file.duration = seconds;
        if (what === "document") file.mime_type = mime ?? "image/png";
        const m = {
          message_id: ++number,
          bot: false,
          more: {
            [what]: what === "photo" ? [{ ...file, file_id: "small", file_size: 9 }, file] : file,
            /* a GIF comes as both */
            ...(what === "animation" ? { document: { ...file, mime_type: "video/mp4" } } : {}),
            ...(words ? { caption: words } : {}),
            ...(together ? { media_group_id: together } : {}),
          },
        };
        chat.push(m);
        await update({ message: seen(m) });
        return me.said();
      },
      /** A tap on a button by its words. */
      tap: (words) => {
        const b = me.buttons().find((b) => b.text === words);
        if (!b?.callback_data) throw new Error(`no button "${words}" under: ${me.said()}`);
        return me.press(b);
      },
      /** A tap on a button that is no link. The bot has to take the waiting sign off it, once. */
      press: async (button, m = last()) => {
        const query = `tap${++number}`,
          tap = { answered: false };
        taps.set(query, tap);
        await update({
          callback_query: { id: query, from, chat_instance: "1", data: button.callback_data, message: seen(m) },
        });
        if (!tap.answered) problems.push(`the button "${button.text}" goes on waiting: the tap has no answer`);
        return me.said();
      },
      /** What Telegram tells a page, signed as its documentation says. old: seconds ago. */
      signed: async ({ old = 0, start = "" } = {}) => {
        const all = {
            query_id: "AAH",
            user: JSON.stringify({
              id,
              first_name: name,
              language_code: code,
              ...(stranger ? {} : { allows_write_to_pm: true }),
            }),
            auth_date: `${Math.floor(Date.now() / 1000) - old}`,
            ...(start ? { start_param: start } : {}),
          },
          lines = Object.entries(all).map(([k, v]) => `${k}=${v}`);
        return `${new URLSearchParams({ ...all, hash: hex(await hmac(await hmac(bytes("WebAppData"), token), lines.sort().join("\n"))) })}`;
      },
      phone: (browser, how) => phone(me, browser, how),
    };
    people.set(id, me);
    return me;
  };

  /** One question of a page to the storage, with Telegram's limits. */
  const storage = (p, method, { keys = [], key, value }) => {
    const wrong = (k) => !/^[\w-]{1,128}$/.test(k);
    if (method === "getStorageKeys") return { result: [...p.account.keys()] };
    if (method === "saveStorageValue") {
      if (wrong(key)) return { error: "KEY_INVALID" };
      if (typeof value !== "string" || value.length > 4096) return { error: "VALUE_INVALID" };
      if (p.mood === "full" || (!p.account.has(key) && p.account.size >= 1024)) return { error: "KEYS_TOO_MUCH" };
      p.account.set(key, value);
      return { result: true };
    }
    if (keys.some(wrong)) return { error: "KEY_INVALID" };
    if (method === "getStorageValues")
      return { result: Object.fromEntries(keys.map((k) => [k, p.account.get(k) ?? ""])) };
    if (method === "deleteStorageValues") {
      for (const k of keys) p.account.delete(k);
      return { result: true };
    }
    return { error: "METHOD_INVALID" };
  };
  /** Makes a page of the browser one that is open in Telegram. icon: what Telegram says about the icon on the home screen, null for no answer. */
  const dress = async (page, p, { version = 9.6, icon = "missed", gone = () => {} } = {}) => {
    const events = [],
      /* to the page, if it is still there */
      tell = (type, data = null) =>
        page.evaluate(([t, d]) => window.Telegram?.WebView.receiveEvent(t, d), [type, data]).catch(() => {}),
      ANSWERS = {
        web_app_request_safe_area: () => tell("safe_area_changed", { top: 0, bottom: 0, left: 0, right: 0 }),
        web_app_request_content_safe_area: () =>
          tell("content_safe_area_changed", { top: 0, bottom: 0, left: 0, right: 0 }),
        web_app_check_home_screen: () => icon && tell("home_screen_checked", { status: icon }),
        web_app_add_to_home_screen: () => tell("home_screen_added"),
        web_app_send_prepared_message: ({ id }) => {
          const card = cards.get(id);
          if (!card || card.who !== p.id) {
            problems.push(`shares a card that isn't there: ${id}`);
            return tell("prepared_message_failed", { error: "MESSAGE_EXPIRED" });
          }
          win.shared.push(card);
          return tell("prepared_message_sent");
        },
        web_app_open_tg_link: ({ path_full: path }) => {
          if (!`${path}`.startsWith("/")) problems.push(`a link in Telegram that is none: ${path}`);
          win.links.push(`https://t.me${path}`);
        },
        web_app_open_link: ({ url }) => {
          if (!/^https?:\/\//.test(url)) problems.push(`a link that is none: ${url}`);
          win.links.push(url);
        },
        web_app_invoke_custom_method: async ({ req_id, method, params }) => {
          await p.before?.(method, params);
          if (p.mood === "silent") return;
          if (p.mood === "slow") await new Promise((ok) => setTimeout(ok, 1500));
          return tell("custom_method_invoked", { req_id, ...storage(p, method, params) });
        },
        web_app_request_write_access: () =>
          tell("write_access_requested", { status: p.mood === "no" ? "cancelled" : "allowed" }),
        web_app_close: () => win.close(),
      },
      win = {
        page,
        events,
        shared: [],
        links: [],
        tell,
        /** The last thing the page asked for of this kind. */
        asked: (type) => events.findLast((e) => e.type === type)?.data,
        /** Telegram's own Back button. On a page that has none it closes the window. */
        back: async () => {
          if (win.asked("web_app_setup_back_button")?.is_visible) return tell("back_button_pressed");
          await win.close();
        },
        small: () => tell("visibility_changed", { is_visible: false }),
        large: () => tell("visibility_changed", { is_visible: true }),
        covered: (top, bottom) => tell("safe_area_changed", { top, bottom, left: 0, right: 0 }),
        /** Telegram makes a window small before it closes it, and the page has a moment. */
        close: async () => {
          await win.small();
          await page.waitForTimeout(300);
          gone(win);
          await page.close();
        },
      };
    await page.exposeFunction("toTelegram", (type, text) => {
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return void problems.push(`${type} with something that is no JSON: ${text}`);
      }
      events.push({ type, data });
      if (!(type in SINCE)) return void problems.push(`Telegram doesn't know ${type}`);
      /* an old one says nothing at all */
      if (version >= SINCE[type]) void ANSWERS[type]?.(data);
    });
    /* before any page of the website runs, as in the apps */
    await page.addInitScript(() => {
      window.TelegramWebviewProxy = { postEvent: (type, data) => window.toTelegram(type, data) };
    });
    return win;
  };
  /** A device with Telegram in it. What a page keeps stays on it until forget(). */
  const phone = async (
    p,
    browser,
    { width = 360, height = 640, version = 9.6, icon = "missed", platform = "android", context: more = {} } = {},
  ) => {
    const context = await browser.newContext({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        serviceWorkers: "block",
        ...more,
      }),
      open = new Set();
    tg.phones.push(context);
    /* nothing gets out: the website from here, the bot's Worker from here, and everything else is a problem */
    await context.route("**/*", async (r) => {
      const url = r.request().url();
      if (url.startsWith(SITE)) {
        const path = decodeURIComponent(new URL(url).pathname.slice(new URL(SITE).pathname.length)),
          body = tg.files(path === "" || path.endsWith("/") ? `${path}index.html` : path);
        return body
          ? r.fulfill({ body, contentType: TYPES[/\.\w+$/.exec(path || "index.html")?.[0]] ?? "text/html" })
          : (problems.push(`missing: ${url}`), r.fulfill({ status: 404 }));
      }
      if (url.startsWith(HERE)) {
        const a = await worker.fetch(
          new Request(url, { method: r.request().method(), body: r.request().postData() }),
          env,
        );
        return r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body: await a.text() });
      }
      if (/^(data|blob):/.test(url)) return r.continue();
      problems.push(`loads from elsewhere: ${url}`);
      return r.abort();
    });
    /** One window. go: the address from a button, or none for the menu button. start: what stood behind ?startapp= */
    const window_ = async (address = SITE, start = "") => {
      const page = await context.newPage(),
        win = await dress(page, p, { version, icon, gone: (q) => open.delete(q) });
      open.add(win);
      /* an emulator (phone.mjs) draws without a graphics chip: there a game takes a while to start. Else as long as the visits of tools/browser.mjs */
      page.setDefaultTimeout(browser.engine ? 60000 : 40000);
      page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
      const url = new URL(address);
      if (start) url.searchParams.set("tgWebAppStartParam", start);
      url.hash = `${new URLSearchParams({
        tgWebAppData: await p.signed({ start }),
        tgWebAppVersion: `${version}`,
        tgWebAppPlatform: platform,
        tgWebAppThemeParams: '{"bg_color":"#ffffff"}',
      })}`;
      await page.goto(`${url}`);
      return win;
    };
    const device = {
      context,
      open,
      window: window_,
      /** A tap on a button of the bot, by its words. Gives a window, or null when the answer is in the chat. */
      tap: async (text, m = p.last()) => {
        const b = m?.reply_markup?.inline_keyboard?.flat().find((q) => q.text === text);
        if (!b) throw new Error(`no button "${text}" under: ${m?.text}`);
        if (b.web_app) return window_(b.web_app.url);
        if (b.callback_data) return void (await p.press(b, m));
        return device.link(b.url);
      },
      /** Somebody opens a link, from a chat or a website. */
      link: async (url) => {
        const { hostname, pathname, searchParams } = new URL(url);
        if (hostname !== "t.me" || pathname !== `/${BOT}`) return void device.links.push(url);
        if (searchParams.has("startapp")) return window_(SITE, searchParams.get("startapp"));
        await p.write(`/start ${searchParams.get("start") ?? ""}`.trim(), { answering: false });
        return null;
      },
      links: [],
      close: () => context.close(),
    };
    return device;
  };

  const tg = {
    token,
    env,
    problems,
    files,
    cards,
    sent,
    methods: METHODS,
    /** What a method of Telegram throws. */
    refused: (words, code) => new Refused(words, code),
    everybody: () => [...people.values()],
    set,
    /** What was opened, to close it at the end. */
    phones: [],
    person,
    dress,
    /** What is noted, one line each: the kind, the game, and what people wrote or sent. */
    notes: () =>
      WISHES.all("SELECT id, kind, game FROM notes ORDER BY id").map((n) =>
        [
          n.kind,
          n.game,
          ...WISHES.all(`SELECT what, words FROM parts WHERE note = ${n.id} ORDER BY message, id`).map((p) =>
            [p.what !== "text" && `[${p.what}]`, p.words].filter(Boolean).join(" "),
          ),
        ]
          .filter(Boolean)
          .join(" | "),
      ),
    table: WISHES,
    /** The cron job of the Worker. */
    quarter: (at = Date.now()) => worker.scheduled({ scheduledTime: at }, env),
    asked: async (method, q) => {
      try {
        return Response.json({ ok: true, result: ask(method, q) });
      } catch (e) {
        if (!(e instanceof Refused)) throw e;
        problems.push(`${method}: ${e.message}`);
        return Response.json({ ok: false, error_code: e.code, description: e.message }, { status: e.code });
      }
    },
    end: () => world.delete(token),
  };
  world.set(token, tg);
  return tg;
};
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
