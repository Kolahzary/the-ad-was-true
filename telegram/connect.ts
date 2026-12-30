// How the bot has to be set up at Telegram. The Worker looks after it by itself, setup.mjs does it by hand.
type Fetch = (url: string, init: RequestInit) => Promise<Response>;
type Now = Record<string, unknown>;
interface Part {
  get: string;
  set: string;
  want: Now;
  right: (now: Now) => boolean;
}

/** One question to Telegram. No error says the address, because the token is in it. */
export const caller =
  (token: string, fetch: Fetch) =>
  async (method: string, body: Now = {}) => {
    let answer: { ok?: boolean; description?: string; result?: unknown };
    try {
      answer = await (
        await fetch(`https://api.telegram.org/bot${token}/${method}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(10000),
        })
      ).json();
    } catch {
      throw new Error(`Telegram did not answer to ${method}.`);
    }
    if (!answer.ok) throw new Error(`Telegram refuses ${method}: ${answer.description}`);
    return answer.result as Now;
  };

const COMMANDS = [
    { command: "games", description: "Pick a game" },
    { command: "ads", description: "You saw an ad? Find a game like it" },
    { command: "progress", description: "Bring your stars from the app or the website" },
    { command: "app", description: "The app for Android" },
    { command: "start", description: "What this is" },
  ],
  ABOUT = "You know the ads. These are the games from them, for real.",
  SHORT = "The games from the ads, for real.",
  lines = (all: unknown) =>
    Array.isArray(all) ? all.map((c) => `${c?.command} ${c?.description}`).join("\n") : "nothing";

/** An old error stays there for ever, also when everything works again. */
const lately = (hook: Now) => Date.now() / 1000 - Number(hook.last_error_date ?? 0) < 3600;

/** Everything that has to be right, and how to see whether it is. The connection comes last: with it the bot begins to answer. */
export const parts = (site: string, here: string, secret: string): Part[] => [
  {
    get: "getMyCommands",
    set: "setMyCommands",
    want: { commands: COMMANDS },
    right: (now) => lines(now) === lines(COMMANDS),
  },
  {
    get: "getMyDescription",
    set: "setMyDescription",
    want: { description: ABOUT },
    right: (now) => now.description === ABOUT,
  },
  {
    get: "getMyShortDescription",
    set: "setMyShortDescription",
    want: { short_description: SHORT },
    right: (now) => now.short_description === SHORT,
  },
  /* the buttons only work in a chat with the bot itself */
  {
    get: "getMe",
    set: "setMySettings",
    want: { can_join_groups: false },
    right: (now) => now.can_join_groups === false,
  },
  {
    get: "getChatMenuButton",
    set: "setChatMenuButton",
    want: { menu_button: { type: "web_app", text: "Play", web_app: { url: site } } },
    right: (now) => now.text === "Play" && (now.web_app as Now | undefined)?.url === site,
  },
  {
    get: "getWebhookInfo",
    set: "setWebhook",
    want: { url: here, secret_token: secret, allowed_updates: ["message"] },
    /* 403 is our own answer to a wrong secret: the token has changed since */
    right: (now) =>
      now.url === here &&
      String(now.allowed_updates) === "message" &&
      !(lately(now) && /\b403\b/.test(String(now.last_error_message))),
  },
];

/** Looks at every part and sets only what is wrong. One that fails doesn't keep the others from being looked at. */
export const repair = async (token: string, all: Part[], fetch: Fetch) => {
  const call = caller(token, fetch),
    done: string[] = [];
  for (const { get, set, want, right } of all)
    try {
      if (right(await call(get))) continue;
      await call(set, want);
      done.push(set);
    } catch {
      /* it is tried again next time */
    }
  return done;
};

/** For the status page: what anybody may know. */
export const status = async (token: string | undefined, all: Part[], fetch: Fetch) => {
  if (!token) return { connected: false, menu: false, waiting: 0, problem: "The Worker has no token." };
  try {
    const call = caller(token, fetch),
      now = await Promise.all(all.map(({ get }) => call(get))),
      ok = all.map(({ right }, i) => right(now[i])),
      hook = now[all.findIndex((p) => p.set === "setWebhook")];
    return {
      connected: ok[all.findIndex((p) => p.set === "setWebhook")],
      menu: all.every((p, i) => ok[i] || p.set === "setWebhook"),
      waiting: Number(hook.pending_update_count ?? 0),
      problem: lately(hook) ? `In the last hour: ${String(hook.last_error_message).replaceAll(token, "")}` : "",
    };
  } catch (e) {
    return { connected: false, menu: false, waiting: 0, problem: (e as Error).message.replaceAll(token, "") };
  }
};
