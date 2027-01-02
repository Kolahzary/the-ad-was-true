// How the bot has to be set up at Telegram. The Worker looks after it by itself, setup.mjs does it by hand.
import { live, words, type Lang } from "./languages.ts";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
type Now = Record<string, unknown>;
interface Part {
  get: string;
  /** What it is asked with. */
  of?: Now;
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

/** What Telegram sends on: what people write, and taps on buttons that are not links. */
const UPDATES = ["message", "callback_query"],
  lines = (all: unknown) =>
    Array.isArray(all) ? all.map((c) => `${c?.command} ${c?.description}`).join("\n") : "nothing";

/** An old error stays there for ever, also when everything works again. */
const lately = (hook: Now) => Date.now() / 1000 - Number(hook.last_error_date ?? 0) < 3600;

/** The menu and the texts around the chat. Without a language: for everybody whose language we don't have. */
const texts = (lang: Lang): Part[] => {
  const w = words(lang),
    of = lang === "en" ? {} : { language_code: lang },
    commands = Object.entries(w.menu).map(([command, description]) => ({ command, description }));
  return [
    {
      get: "getMyCommands",
      set: "setMyCommands",
      of,
      want: { commands, ...of },
      right: (now) => lines(now) === lines(commands),
    },
    {
      get: "getMyDescription",
      set: "setMyDescription",
      of,
      want: { description: w.about, ...of },
      right: (now) => now.description === w.about,
    },
    {
      get: "getMyShortDescription",
      set: "setMyShortDescription",
      of,
      want: { short_description: w.short, ...of },
      right: (now) => now.short_description === w.short,
    },
  ];
};
/**
 * The button next to the text field. Telegram for Android draws a text that begins with a Persian letter outside of this button, and phones get
 * the repair late or never. An invisible left-to-right mark in front keeps it inside, and it looks the same. Other buttons don't need it.
 */
export const button = (site: string, text: string) => ({
  type: "web_app",
  text: text.replace(/^(?=\p{Script=Arabic})/u, "\u200e"),
  web_app: { url: site },
});

/** Everything that has to be right, and how to see whether it is. The connection comes last: with it the bot begins to answer. */
export const parts = (site: string, here: string, secret: string, langs?: string): Part[] => [
  ...texts("en"),
  ...live(langs)
    .filter((l) => l !== "en")
    .flatMap(texts),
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
    want: { menu_button: button(site, words().play) },
    right: (now) => now.text === words().play && (now.web_app as Now | undefined)?.url === site,
  },
  {
    get: "getWebhookInfo",
    set: "setWebhook",
    want: { url: here, secret_token: secret, allowed_updates: UPDATES },
    /* 403 is our own answer to a wrong secret: the token has changed since. And the Worker's number may have changed, see put() */
    right: (now) =>
      now.url === here &&
      [...((now.allowed_updates as string[] | undefined) ?? [])].sort().join() === [...UPDATES].sort().join() &&
      !(lately(now) && /\b403\b|resolve host|connect/i.test(String(now.last_error_message))),
  },
];

/** Sets one part. Telegram sometimes can't find the Worker's address by its name: then it gets the number that the name stands for. */
export const put = async (token: string, { set, want }: Pick<Part, "set" | "want">, fetch: Fetch) => {
  const call = caller(token, fetch);
  try {
    await call(set, want);
  } catch (e) {
    if (set !== "setWebhook" || !/resolve host/i.test((e as Error).message)) throw e;
    const { hostname } = new URL(String(want.url));
    let found: { Answer?: { type: number; data: string }[] };
    try {
      found = await (
        await fetch(`https://dns.google/resolve?name=${hostname}&type=A`, { signal: AbortSignal.timeout(10000) })
      ).json();
    } catch {
      throw e;
    }
    const ip = found.Answer?.find((a) => a.type === 1)?.data;
    if (!ip) throw e;
    await call(set, { ...want, ip_address: ip });
  }
};

/** Looks at every part and sets only what is wrong. One that fails doesn't keep the others from being looked at. */
export const repair = async (token: string, all: Part[], fetch: Fetch) => {
  const call = caller(token, fetch),
    out: { set: string; ok: boolean; did: boolean; now: Now; problem: string }[] = [];
  for (const part of all) {
    const one = { set: part.set, ok: false, did: false, now: {} as Now, problem: "" };
    out.push(one);
    try {
      one.now = await call(part.get, part.of);
      one.ok = part.right(one.now);
      if (one.ok) continue;
      await put(token, part, fetch);
      one.ok = one.did = true;
    } catch (e) {
      /* it is tried again next time */
      one.problem = (e as Error).message.replaceAll(token, "");
    }
  }
  return out;
};

/** For the status page: what anybody may know. Looking also repairs, so the page can say why something can't be repaired. */
export const status = async (token: string | undefined, all: Part[], fetch: Fetch) => {
  if (!token) return { connected: false, menu: false, waiting: 0, problem: "The Worker has no token." };
  const found = await repair(token, all, fetch),
    hook = found.find((f) => f.set === "setWebhook")!,
    refused = found.map((f) => f.problem).filter(Boolean);
  return {
    connected: hook.ok,
    menu: found.every((f) => f.ok || f === hook),
    waiting: Number(hook.now.pending_update_count ?? 0),
    problem:
      refused.join(" ") ||
      (lately(hook.now) ? `In the last hour: ${String(hook.now.last_error_message).replaceAll(token, "")}` : ""),
  };
};
