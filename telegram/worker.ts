// Answers what people write to the Telegram bot. A Cloudflare Worker that keeps nothing, see README.md in this folder.
//   POST /        one message, sent on by Telegram. The answer to Telegram is what the bot says, so nothing is sent from here
//   POST /share   { data, game } from a page inside Telegram: makes a card of that game, which the player then sends to somebody
import ads from "./ads.json" with { type: "json" };
import { parts, repair, status } from "./connect.ts";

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
}
export interface Game {
  game: string;
  /** puzzles, action, ...: also the command that lists them. */
  kind?: string;
  title: string;
  text: string;
}
type Button = { text: string } & ({ web_app: { url: string } } | { url: string });

const bytes = (s: string) => new TextEncoder().encode(s),
  hmac = async (key: Uint8Array<ArrayBuffer>, text: string) =>
    new Uint8Array(
      await crypto.subtle.sign(
        "HMAC",
        await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
        bytes(text),
      ),
    ),
  hex = (sum: Uint8Array) => [...sum].map((b) => b.toString(16).padStart(2, "0")).join(""),
  /* every letter is compared, so the time it takes says nothing about how many were right */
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

const answer = async (text: string, { SITE: site, BOT: bot }: Env) => {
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
    }),
    [, command, what] = /^\/([a-z]+)(?:@\w+)?(?:\s+(\S+))?/i.exec(text) ?? [];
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
  if (command === "start") {
    /* t.me/<bot>?start=pull-the-pin */
    const g = what && (await games(site)).find((g) => g.game === what);
    if (g) return pickOne(g);
    return say(
      /* the picture above it already says what this is */
      "Open them all below, or send /games to pick one here.\n\nYou saw an ad? Send me the name of its game.",
      [[open("Play")]],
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
  /* the code itself, sent to the bot. A long one arrives in pieces */
  if (/ADTRUE\d+-/.test(text) || /^[\w-]{200,}\.?$/.test(text.trim()))
    return say("That is your progress. I can't load it from a message: tap the button and paste it there.", [[paste]]);
  if (command === "ads")
    return say(
      "Send me the name of a game whose ad you saw, like Homescapes or Gold and Goblins. I look for a game of ours that you can really play like that.",
      [[open("All games")]],
    );
  /* no command: the name of a game, somebody else's or one of ours */
  if (!text.startsWith("/")) {
    const list = await games(site),
      own = meant(
        text,
        list.map((g) => g.title),
      ),
      name = own ?? meant(text, [...new Set(ads.map((a) => a.name))]);
    if (own) return pickOne(list.find((g) => g.title === own)!);
    const seen = ads.flatMap((a) => {
      const g = a.name === name && list.find((g) => g.game === a.game);
      return g ? [{ ...a, title: g.title }] : [];
    });
    if (seen.length)
      return say(
        seen.length > 1
          ? `Ads for ${name} have shown games like these.\n\nThese are our own games. They have nothing to do with the makers of ${name}.`
          : `Ads for ${name} have shown a game like this one.\n\nThis is our own game. It has nothing to do with the makers of ${name}.`,
        /* each game with its source, never the source of another one next to it */
        seen.flatMap((a) => rows([open(a.title, a.game), { text: `Source, ${month(a.seen)}`, url: a.source }])),
      );
    if (name) return say("The list is not answering just now. All the games are here:", [[open("All games")]]);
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
    ]);
  }
  const some = list.filter((g) => g.kind && g.kind === command?.toLowerCase());
  if (some.length) return pick(some);
  return say(
    "I don't know that one yet. Send me the name of a game whose ad you saw, or one of these:\n\n/games to pick a game\n/progress to bring your stars from the app or the website\n/app for the Android app",
    [[open("All games")]],
  );
};

const done = (status = 200) => new Response(null, { status }),
  mine = async (env: Env) => parts(env.SITE, env.HERE, env.BOT_TOKEN ? await secretOf(env.BOT_TOKEN) : "");
/* anybody can open the status page, so Telegram is asked once a minute at most */
let last: { at: number; is: ReturnType<typeof status> } | undefined;
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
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
    let message: { text?: unknown; chat?: { id?: unknown; type?: unknown } } | undefined;
    try {
      message = ((await request.json()) as { message?: typeof message } | null)?.message;
    } catch {
      return done();
    }
    /* a button that opens a page inside Telegram only works in a chat with the bot itself */
    if (typeof message?.text !== "string" || message.chat?.type !== "private") return done();
    return Response.json({
      method: "sendMessage",
      chat_id: message.chat.id,
      ...(await answer(message.text, env)),
    });
  },
  async scheduled(_: unknown, env: Env) {
    if (env.BOT_TOKEN) await repair(env.BOT_TOKEN, await mine(env), fetch);
  },
};
