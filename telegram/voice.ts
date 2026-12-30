// Writes down what somebody says in a voice message, with a model that runs at Cloudflare. Free for about 200 minutes a day. After that,
// or when it can't, the message is noted as it is and we listen to it ourselves.
import type { Env } from "./chat.ts";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const MODEL = "@cf/openai/whisper-large-v3-turbo";

/** A file of somebody, straight from Telegram. The address has the token in it, so it never leaves this function. */
export const load = async (file: string, env: Env, fetch: Fetch) => {
  try {
    const { result } = (await (
        await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getFile`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ file_id: file }),
          signal: AbortSignal.timeout(8000),
        })
      ).json()) as { result?: { file_path?: unknown } },
      path = result?.file_path;
    if (typeof path !== "string") return;
    const got = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${path}`, {
      signal: AbortSignal.timeout(20000),
    });
    return got.ok ? { got, end: /\.\w{1,5}$/.exec(path)?.[0] ?? "" } : undefined;
  } catch {
    return;
  }
};
const packed = (all: Uint8Array) => {
  /* the quick way of newer engines: a Worker has little time to calculate */
  const own = (all as { toBase64?: () => string }).toBase64;
  if (own) return own.call(all);
  let out = "";
  for (let i = 0; i < all.length; i += 0x8000) out += String.fromCharCode(...all.subarray(i, i + 0x8000));
  return btoa(out);
};

/** The words, in the language they were said in, or nothing. */
export const hear = async (file: string, env: Env, fetch: Fetch): Promise<string> => {
  if (!env.AI) return "";
  const got = await load(file, env, fetch);
  if (!got) return "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const audio = packed(new Uint8Array(await got.got.arrayBuffer())),
      said = (await Promise.race([
        env.AI.run(MODEL, { audio, vad_filter: true }),
        new Promise((late) => (timer = setTimeout(late, 25000))),
      ])) as { text?: unknown } | undefined;
    return typeof said?.text === "string" ? said.text : "";
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
};
