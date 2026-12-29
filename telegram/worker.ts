// Answers what people write to the Telegram bot. A Cloudflare Worker that keeps nothing, see README.md in this folder.
//   POST /   one message, sent on by Telegram. The answer to Telegram is what the bot says, so nothing is sent from here
export interface Env {
  /** The bot's token from @BotFather. Without one the bot is deaf. */
  BOT_TOKEN?: string;
  /** Where the games are, with a slash at the end. */
  SITE: string;
}
export interface Game {
  game: string;
  title: string;
  text: string;
}
interface Button {
  text: string;
  web_app: { url: string };
}

/** What Telegram has to show with every message: made from the token, so there is no second secret to keep. */
export const secretOf = async (token: string) => {
  const bytes = (s: string) => new TextEncoder().encode(s),
    key = await crypto.subtle.importKey("raw", bytes(token), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    sum = new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes("webhook")));
  return [...sum].map((b) => b.toString(16).padStart(2, "0")).join("");
};
const fromTelegram = async (request: Request, env: Env) => {
  if (!env.BOT_TOKEN) return false;
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "",
    right = await secretOf(env.BOT_TOKEN);
  /* every letter is compared, so the time it takes says nothing about how many were right */
  let wrong = given.length ^ right.length;
  for (let i = 0; i < right.length; i++) wrong |= right.charCodeAt(i) ^ given.charCodeAt(i);
  return wrong === 0;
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

const answer = async (text: string, site: string) => {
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
  if (command === "start") {
    /* t.me/<bot>?start=pull-the-pin */
    const g = what && (await games(site)).find((g) => g.game === what);
    if (g)
      return say(`${g.title}\n${g.text}`, [[open("Play", g.game)], [open("All games")]], `${site}${g.game}/index.html`);
    return say(
      "You know the ads. These are the games from them, for real.\n\nOpen them all below, or send /games to pick one here.",
      [[open("Play")]],
      site,
    );
  }
  if (command === "games") {
    const list = await games(site);
    return list.length
      ? say("Pick a game, it opens right here.", rows(list.map((g) => open(g.title, g.game))))
      : say("The list is not answering just now. All the games are here:", [[open("All games")]]);
  }
  return say("I only know the games. Send /games to pick one.", [[open("All games")]]);
};

const done = (status = 200) => new Response(null, { status });
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST" || new URL(request.url).pathname !== "/") return done(404);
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
      ...(await answer(message.text, env.SITE)),
    });
  },
};
