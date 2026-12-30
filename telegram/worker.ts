// Answers what people write to the Telegram bot. A Cloudflare Worker that keeps nothing but wishes, see README.md in this folder.
//   POST /        one message or one tap, sent on by Telegram. The answer to Telegram is what the bot says
//   POST /share   { data, game } from a page inside Telegram: makes a card of that game, which the player then sends to somebody
import ads from "./ads.json" with { type: "json" };
import { caller, parts, repair, status } from "./connect.ts";
import { bytes, hex, hmac } from "./sums.ts";
import { clean, fits, LONGEST, note, tidy, type Kind, type Table } from "./wishes.ts";

//   GET  /status  whether Telegram and the Worker are connected, without anything secret
// Every fifteen minutes it looks whether the bot is set up at Telegram as connect.ts says, and puts right what isn't.
export interface Env {
  /** The bot's token from @BotFather. Without one the bot is deaf. */
  BOT_TOKEN?: string;
  /** Where the games are, with a slash at the end. */
  SITE: string;
  /** The bot's username, for links to it. */
  BOT: string;
  /** The Worker's own address, with a slash at the end. */
  HERE: string;
  /** Where wishes are noted. Without it the bot says that it can't. */
  WISHES?: Table;
}
export interface Game {
  game: string;
  /** puzzles, action, ...: also the command that lists them. */
  kind?: string;
  title: string;
  text: string;
}
type Button = { text: string } & ({ web_app: { url: string } } | { url: string } | { callback_data: string });

const /* every letter is compared, so the time it takes says nothing about how many were right */
  same = (given: string, right: string) => {
    let wrong = given.length ^ right.length;
    for (let i = 0; i < right.length; i++) wrong |= right.charCodeAt(i) ^ given.charCodeAt(i);
    return wrong === 0;
  };
/** What Telegram has to show with every message: made from the token, so there is no second secret to keep. */
export const secretOf = async (token: string) => hex(await hmac(bytes(token), "webhook"));
const fromTelegram = async (request: Request, env: Env) => {
  if (!env.BOT_TOKEN) return false;
  return same(request.headers.get("x-telegram-bot-api-secret-token") ?? "", await secretOf(env.BOT_TOKEN));
};
/** Who has the page open, or 0. Telegram signs what it tells a page: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app */
const playerOf = async (data: string, token: string) => {
  const told = new URLSearchParams(data),
    hash = told.get("hash") ?? "";
  told.delete("hash");
  const lines = [...told].map(([k, v]) => `${k}=${v}`).sort();
  if (!same(hash, hex(await hmac(await hmac(bytes("WebAppData"), token), lines.join("\n"))))) return 0;
  /* somebody may have copied it from an old window */
  if (!(Date.now() / 1000 - Number(told.get("auth_date")) < 86400)) return 0;
  try {
    const { id } = JSON.parse(told.get("user") ?? "") as { id?: unknown };
    return typeof id === "number" ? id : 0;
  } catch {
    return 0;
  }
};

/** The games on the website as it is now, or none if it doesn't answer. tools/site.mjs writes the list. */
const games = async (site: string): Promise<Game[]> => {
  try {
    const answer = await fetch(`${site}previews/games.json`, {
        signal: AbortSignal.timeout(5000),
        /* Cloudflare's own: ask the website once in five minutes at most */
        cf: { cacheEverything: true, cacheTtl: 300 },
      } as RequestInit),
      list = answer.ok ? await answer.json() : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/** Two names next to each other where both fit on a small phone. */
export const rows = (buttons: Button[]) => {
  const out: Button[][] = [];
  for (const b of buttons) {
    const last = out.at(-1);
    if (last?.length === 1 && last[0].text.length <= 18 && b.text.length <= 18) last.push(b);
    else out.push([b]);
  }
  return out;
};

/** "King's Choice!" and "kings choice" are the same: small letters and figures, with one space between words. */
const plain = (s: string) =>
    s
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f'’®™]/g, "")
      .replaceAll("&", " and ")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim(),
  /** How many letters are wrong, missing or too many. */
  slips = (a: string, b: string) => {
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++)
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row = next;
    }
    return row[b.length];
  };
/** The name that somebody means, or nothing. Rather nothing than a wrong one: it says something about somebody's game. */
export const meant = (text: string, names: string[]) => {
  const said = plain(text),
    /* "whiteout survival game" */
    tight = said.replace(/ (game|ad|ads|app)$/, "").replaceAll(" ", "");
  if (said.length < 3 || said.length > 100) return;
  /* what stands before the colon is a name too: Z Route: Redemption */
  const all = names.flatMap((name) => [...new Set([name, name.split(":")[0]])].map((n) => ({ name, n: plain(n) }))),
    only = (some: typeof all) => {
      const found = [...new Set(some.map((s) => s.name))];
      return found.length === 1 ? found[0] : undefined;
    },
    /* "the ad for homescapes": the longest name in it */
    inside = all.filter(({ n }) => ` ${said} `.includes(` ${n} `)).sort((a, b) => b.n.length - a.n.length);
  return (
    all.find(({ n }) => n.replaceAll(" ", "") === tight)?.name ??
    inside[0]?.name ??
    (tight.length >= 5 ? only(all.filter(({ n }) => n.replaceAll(" ", "").startsWith(tight))) : undefined) ??
    only(
      all.filter(({ n }) => {
        const right = n.replaceAll(" ", "");
        return slips(tight, right) <= (right.length >= 10 ? 2 : right.length >= 6 ? 1 : 0);
      }),
    )
  );
};
const month = (seen: string) =>
  new Date(`${seen}-01T00:00:00Z`).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" });

const linkTo = (bot: string, game: string) => `https://t.me/${bot}?startapp=${game}`;
/** A card with the picture, a word about the game and a Play button. The player chooses who gets it, the bot only learns which game. */
const share = async (request: Request, env: Env) => {
  const reply = (status: number, body: object = {}) =>
    Response.json(body, { status, headers: { "access-control-allow-origin": new URL(env.SITE).origin } });
  if (!env.BOT_TOKEN) return reply(503);
  let data: unknown, game: unknown;
  try {
    const text = await request.text();
    if (text.length < 10000) ({ data, game } = JSON.parse(text) as { data?: unknown; game?: unknown });
  } catch {
    /* the same as nothing */
  }
  const user = typeof data === "string" && (await playerOf(data, env.BOT_TOKEN));
  if (!user) return reply(403);
  const g = (await games(env.SITE)).find((g) => g.game === game);
  if (!g) return reply(404);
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
            reply_markup: { inline_keyboard: [[{ text: "Play", url: linkTo(env.BOT, g.game) }]] },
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

/** What the bot can say: words with buttons under them. */
const talk = ({ SITE: site, BOT: bot }: Env) => {
  const open = (words: string, game = "") => ({
      text: words,
      web_app: { url: game ? `${site}${game}/index.html` : site },
    }),
    /* the picture that any shared link to this page has */
    say = (words: string, keyboard: Button[][], picture = "") => ({
      text: words,
      reply_markup: { inline_keyboard: keyboard },
      link_preview_options: picture
        ? { url: picture, prefer_large_media: true, show_above_text: true }
        : { is_disabled: true },
    });
  const pickOne = (g: Game) =>
    say(
      `${g.title}\n${g.text}`,
      [
        [open("Play", g.game)],
        [
          {
            text: "Share",
            url: `https://t.me/share/url?url=${encodeURIComponent(linkTo(bot, g.game))}&text=${encodeURIComponent(g.title)}`,
          },
          open("All games"),
        ],
      ],
      `${site}${g.game}/index.html`,
    );
  return { open, say, pickOne };
};
/** The progress code, sent to the bot. A long one arrives in pieces. */
const isCode = (text: string) => /ADTRUE\d+-/.test(text) || /^[\w-]{200,}\.?$/.test(text.trim());

/** What somebody's words are the name of: a game of ours, or somebody else's with an ad that looked like ours. */
const known = (text: string, list: Game[]) => {
  const own = meant(
      text,
      list.map((g) => g.title),
    ),
    name = own ?? meant(text, [...new Set(ads.map((a) => a.name))]);
  return {
    own: own && list.find((g) => g.title === own),
    name,
    seen: ads.flatMap((a) => {
      const g = a.name === name && list.find((g) => g.game === a.game);
      return g ? [{ ...a, title: g.title }] : [];
    }),
  };
};
type Known = ReturnType<typeof known>;
const seenLike = ({ name, seen }: Known, env: Env) => {
  const { open, say } = talk(env);
  return say(
    seen.length > 1
      ? `Ads for ${name} have shown games like these.\n\nThese are our own games. They have nothing to do with the makers of ${name}.`
      : `Ads for ${name} have shown a game like this one.\n\nThis is our own game. It has nothing to do with the makers of ${name}.`,
    /* each game with its source, never the source of another one next to it */
    seen.flatMap((a) => rows([open(a.title, a.game), { text: `Source, ${month(a.seen)}`, url: a.source }])),
  );
};

/* ---------- wishes ---------- */
/* Whoever wishes for something has read one of these first. */
const KEPT =
    "We who make these games read the wishes. We keep the day and your wish, not your name, your number or this chat. Against floods there is also a mark for you: deleted after the day, and gone from backups a week later.",
  KEPT_SHORT = "We read it and keep the day and your words, not your name.",
  /* the answer to this one is a wish: Telegram sends the question along with it */
  ASK = "Which game would you like?",
  WISH: Button = { text: "Make a wish", callback_data: "wish" },
  NOT_NOW = "The list of games is not answering just now. Please try again later.";
const ask = () => ({
  text: `${ASK} Write its name if you saw it in an ad, or say in a few words what one does in it.\n\n${KEPT}`,
  reply_markup: { force_reply: true, input_field_placeholder: "A new game" },
});
const choices = (env: Env) =>
  talk(env).say(`What do you wish for?\n\n${KEPT}`, [
    [
      { text: "More levels", callback_data: "levels" },
      { text: "A new game", callback_data: "new" },
    ],
  ]);
/** Notes it and says so. Only a wish that is noted takes the place of the question, so that one can try again with the others. */
const keep = async (env: Env, who: number, kind: Kind, wish: string, title = "") => {
  const { open, say } = talk(env),
    noted = await note(env.WISHES, who, kind, wish);
  return {
    noted: noted === "noted",
    ...say(
      {
        noted: `Noted, thank you${title && `: more levels for ${title}`}. We can't make everything, but we do read it.`,
        enough: "You had three wishes today, that is all I can take. Come back tomorrow for more.",
        full: "So many wishes today that my notebook is full. Please try again tomorrow.",
        down: "I can't note wishes just now. Please try again later.",
      }[noted],
      [[open("All games")]],
    ),
  };
};
const tooLong = (env: Env) =>
  talk(env).say(
    `I can only note up to ${LONGEST} characters, and there have to be words in it. Please try once more.`,
    [[{ text: "Try again", callback_data: "new" }]],
  );
/** Somebody wrote a wish: the answer to the bot's question, or after /wish. */
const wished = async (text: string, env: Env, who: number, told: boolean) => {
  const wish = clean(text);
  if (!fits(wish)) return tooLong(env);
  const { say, pickOne } = talk(env),
    found = known(wish, await games(env.SITE)),
    /* the wish itself is in the message that this one answers */
    other = (words: string): Button[] => [{ text: words, callback_data: "note" }];
  if (found.own || found.seen.length) {
    const have = found.own ? pickOne(found.own) : seenLike(found, env);
    return {
      ...have,
      text: `${found.own ? "We have that one already.\n\n" : ""}${have.text}\n\nOr did you mean something else? ${KEPT_SHORT}`,
      reply_markup: { inline_keyboard: [...have.reply_markup.inline_keyboard, other("Something else: note my wish")] },
    };
  }
  if (told) {
    const { noted, ...said } = await keep(env, who, "new", wish);
    /* nobody should have to write it twice */
    if (!noted) said.reply_markup.inline_keyboard.unshift(other("Try again"));
    return said;
  }
  return say(`Shall I note this as a wish for a new game? ${KEPT_SHORT}`, [other("Note it as a wish")]);
};
/** Somebody tapped a button that is not a link. edit: whether the answer takes the place of the message with the button. */
const tapped = async (data: string, env: Env, who: number, words: string) => {
  const { say } = talk(env),
    [what, which = ""] = data.split(":"),
    put = (body: object, edit = true) => ({ edit, body });
  if (what === "wish") return put(choices(env), false);
  if (what === "new") return put(ask(), false);
  if (what === "levels" || what === "kind" || what === "more") {
    const list = await games(env.SITE),
      back: Button[] = [{ text: "Back", callback_data: "levels" }],
      kinds = [...new Set(list.map((g) => g.kind ?? ""))],
      pick = (some: Game[], more: Button[][] = []) =>
        say(`Which game should get more levels?\n\n${KEPT}`, [
          ...rows(some.map((g) => ({ text: g.title, callback_data: `more:${g.game}` }))),
          ...more,
        ]);
    if (!list.length) return put(say(NOT_NOW, []), false);
    if (what === "more") {
      const g = list.find((g) => g.game === which);
      if (!g) return put(say("That game is not there any more.", [back]), false);
      const { noted, ...said } = await keep(env, who, "more", g.game, g.title);
      return put(said, noted);
    }
    const some = list.filter((g) => g.kind === which);
    if (what === "kind" && some.length) return put(pick(some, [back]));
    if (kinds.includes("")) return put(pick(list));
    return put(
      say(
        `Which kind of game should get more levels?\n\n${KEPT}`,
        rows(kinds.map((k) => ({ text: k[0].toUpperCase() + k.slice(1), callback_data: `kind:${k}` }))),
      ),
    );
  }
  if (what === "note") {
    const wish = clean(words.replace(/^\/wish(@\w+)?(?=\s|$)/i, ""));
    /* the message with the wish is deleted, or too old for Telegram */
    if (!wish) return put(ask(), false);
    if (!fits(wish) || isCode(wish)) return put(tooLong(env), false);
    const { noted, ...said } = await keep(env, who, "new", wish);
    return put(said, noted);
  }
};

const answer = async (text: string, env: Env, who: number, wishing: boolean) => {
  const { SITE: site } = env,
    { open, say, pickOne } = talk(env),
    [, command, what] = /^\/([a-z]+)(?:@\w+)?(?:\s+(\S+))?/i.exec(text) ?? [];
  if (command === "start") {
    /* t.me/<bot>?start=pull-the-pin */
    const g = what && (await games(site)).find((g) => g.game === what);
    if (g) return pickOne(g);
    return say(
      /* the picture above it already says what this is */
      "Open them all below, or send /games to pick one here.\n\nYou saw an ad? Send me the name of its game.",
      [[open("Play")], [WISH]],
      site,
    );
  }
  /* the settings page with the box for the code. Telegram puts its own words behind a #, so the page is named in front of it */
  const paste = { text: "Paste my progress", web_app: { url: `${site}?tgWebAppStartParam=progress` } },
    newest = { text: "Get the newest app", url: "https://github.com/Kolahzary/the-ad-was-true/releases/latest" };
  if (command === "progress")
    return say(
      `Bring your stars from the app or the website.

First, open Settings in the app. Is there no "Copy my progress"? Then your app is too old: get the newest one below and install it over the old one. Your progress stays. Don't uninstall the old app, that deletes your progress.
(An old app may say "Newest" there. That is only about the games.)

Then:
1. In Settings, in the app or on the website, tap "Copy my progress".
2. Come back here, tap "Paste my progress" below and paste it.
3. Tap "Load this code". If it asks, take "Keep the best of both".`,
      [[newest], [paste]],
    );
  if (command === "app")
    return say(
      `The app is for Android 8 or newer. No ads, and it works offline.

1. Tap the button and download the file that ends in .apk.
2. Open it. If Android asks, allow your browser to install apps.
3. Tap Install or Update.

You have the app already? Install the new one over it and your progress stays. Don't uninstall the old one first, that deletes your progress.

There is no app for the iPhone, but all the games open right here.`,
      [[newest], [open("Play here")]],
    );
  if (isCode(text))
    return say("That is your progress. I can't load it from a message: tap the button and paste it there.", [[paste]]);
  if (command === "ads")
    return say(
      "Send me the name of a game whose ad you saw, like Homescapes or Gold and Goblins. I look for a game of ours that you can really play like that.",
      [[open("All games")], [WISH]],
    );
  if (command?.toLowerCase() === "wish") {
    const words = text.replace(/^\S+/, "").trim();
    return words ? wished(words, env, who, false) : choices(env);
  }
  if (wishing && !text.startsWith("/")) return wished(text, env, who, true);
  /* no command: the name of a game, somebody else's or one of ours */
  if (!text.startsWith("/")) {
    const found = known(text, await games(site));
    if (found.own) return pickOne(found.own);
    if (found.seen.length) {
      const said = seenLike(found, env);
      said.reply_markup.inline_keyboard.push([WISH]);
      return said;
    }
    if (found.name) return say("The list is not answering just now. All the games are here:", [[open("All games")]]);
    /* never noted by itself: only with a tap */
    if (fits(clean(text)))
      return say(
        `I don't know that one. Shall I note it as a wish? ${KEPT_SHORT}\n\nOr take one of these:\n/games to pick a game\n/progress to bring your stars\n/app for the Android app`,
        [[{ text: "Note it as a wish", callback_data: "note" }], [open("All games")]],
      );
  }
  /* too many for one list: first what kind. The kinds come with the games, so a new one needs nothing here */
  const list = command ? await games(site) : [],
    pick = (some: Game[]) => say("Pick a game, it opens right here.", rows(some.map((g) => open(g.title, g.game))));
  if (command === "games") {
    if (!list.length) return say("The list is not answering just now. All the games are here:", [[open("All games")]]);
    const kinds = [...new Set(list.map((g) => g.kind))];
    if (kinds.some((k) => !k)) return pick(list);
    const about = kinds.map((k) => {
      const names = list.filter((g) => g.kind === k).map((g) => g.title);
      return `/${k}\n${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
    });
    return say(`What would you like? Tap one:\n\n${about.join("\n\n")}`, [
      /* the start page picks one, another each time */
      [{ text: "Surprise me", web_app: { url: `${site}?tgWebAppStartParam=surprise` } }, open("All games")],
      [WISH],
    ]);
  }
  const some = list.filter((g) => g.kind && g.kind === command?.toLowerCase());
  if (some.length) return pick(some);
  return say(
    "I don't know that one yet. Send me the name of a game whose ad you saw, or one of these:\n\n/games to pick a game\n/progress to bring your stars from the app or the website\n/app for the Android app\n/wish for a new game or more levels",
    [[open("All games")], [WISH]],
  );
};

interface Message {
  message_id?: unknown;
  text?: unknown;
  from?: { id?: unknown; is_bot?: unknown };
  chat?: { id?: unknown; type?: unknown };
  reply_to_message?: Message;
}
interface Tap {
  id?: unknown;
  data?: unknown;
  from?: { id?: unknown };
  message?: Message;
}
const done = (status = 200) => new Response(null, { status }),
  mine = async (env: Env) => parts(env.SITE, env.HERE, env.BOT_TOKEN ? await secretOf(env.BOT_TOKEN) : "");
/* anybody can open the status page, so Telegram is asked once a minute at most */
let last: { at: number; is: ReturnType<typeof status> } | undefined;
export default {
  async fetch(request: Request, env: Env, later?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && pathname === "/share") return share(request, env);
    if (request.method === "GET" && pathname === "/status") {
      if (!last || Date.now() - last.at > 60000)
        last = { at: Date.now(), is: status(env.BOT_TOKEN, await mine(env), fetch) };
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
      chat = message?.chat,
      reply = message?.reply_to_message;
    /* a button that opens a page inside Telegram only works in a chat with the bot itself */
    if (!message || chat?.type !== "private") return done();
    if (tap) {
      /* takes the waiting sign off the button. Whether it arrives changes nothing */
      if (typeof tap.id === "string" && env.BOT_TOKEN) {
        const off = caller(env.BOT_TOKEN, fetch)("answerCallbackQuery", { callback_query_id: tap.id }).catch(() => {});
        later?.waitUntil(off);
      }
      if (typeof tap.data !== "string" || typeof tap.from?.id !== "number") return done();
      const did = await tapped(tap.data, env, tap.from.id, typeof reply?.text === "string" ? reply.text : "");
      if (!did) return done();
      return Response.json({
        method: did.edit ? "editMessageText" : "sendMessage",
        chat_id: chat.id,
        ...(did.edit ? { message_id: message.message_id } : {}),
        ...did.body,
      });
    }
    if (typeof message.text !== "string") return done();
    const wishing =
        reply?.from?.is_bot === true && typeof reply.text === "string" && reply.text.startsWith(ASK) && !!message.from,
      said = await answer(message.text, env, Number(message.from?.id ?? 0), wishing),
      /* "note it" finds the words in the message that this one answers */
      about = JSON.stringify(said.reply_markup).includes('"callback_data":"note"');
    return Response.json({
      method: "sendMessage",
      chat_id: chat.id,
      ...(about ? { reply_parameters: { message_id: message.message_id, allow_sending_without_reply: true } } : {}),
      ...said,
    });
  },
  async scheduled(_: unknown, env: Env) {
    /* one that fails doesn't stop the other. Both are tried again in fifteen minutes */
    await Promise.allSettled([
      env.BOT_TOKEN && repair(env.BOT_TOKEN, await mine(env), fetch),
      env.WISHES && tidy(env.WISHES),
    ]);
  },
};
