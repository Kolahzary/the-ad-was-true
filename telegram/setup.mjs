// Connects the bot in Telegram with the Worker by hand, or takes it off again. The Worker does it by itself too. See README.md in this folder.
//   node telegram/setup.mjs on https://<the Worker's address>
//   node telegram/setup.mjs look
//   node telegram/setup.mjs off
// Asks for the bot's token without showing it. It goes to Telegram and nowhere else, and is not kept.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { caller, parts } from "./connect.ts";
import { secretOf } from "./worker.ts";

const site = () => /"SITE": "([^"]+)"/.exec(readFileSync(new URL("wrangler.jsonc", import.meta.url), "utf8"))[1];

/** what: on, look or off. Gives back what to tell the person, line by line. */
export const setup = async (what, at, token, fetch = globalThis.fetch) => {
  /* checked first, because an address that can't be read ends up in error messages */
  if (!/^\d+:[\w-]{30,}$/.test(token)) throw new Error("That is not a token. @BotFather gives it, like 123456:ABC...");
  const call = caller(token, fetch);
  if (what === "off") {
    await call("deleteWebhook", { drop_pending_updates: true });
    await call("setChatMenuButton", { menu_button: { type: "commands" } });
    return [
      "The bot is off: it answers nobody, and the button next to the text field no longer opens the games.",
      "The Worker switches it on again within fifteen minutes, unless you take its token away: see README.md, Later.",
    ];
  }
  if (what === "on") {
    if (!/^https:\/\/[^/\s]+\/?$/.test(at ?? ""))
      throw new Error("Give the Worker's address, like https://name.workers.dev");
    for (const { set, want } of parts(site(), at.replace(/\/?$/, "/"), await secretOf(token)))
      await call(set, set === "setWebhook" ? { ...want, drop_pending_updates: true } : want);
  }
  const me = await call("getMe"),
    hook = await call("getWebhookInfo"),
    /* long ago is not interesting, and an error before the last message that worked stays there for ever */
    failed = hook.last_error_message && Date.now() / 1000 - hook.last_error_date < 3600;
  return [
    hook.url ? `The bot is on: https://t.me/${me.username}, answered by ${hook.url}` : "The bot is off.",
    failed && `In the last hour Telegram could not reach the Worker: ${hook.last_error_message}`,
    me.has_main_web_app
      ? `A link that opens one game: https://t.me/${me.username}?startapp=pull-the-pin`
      : "Links that open one game don't work yet: the Main App is missing, see README.md, step 6.",
  ].filter(Boolean);
};

if (process.argv[1] === import.meta.filename) {
  const [what, at] = process.argv.slice(2);
  try {
    if (!["on", "look", "off"].includes(what)) throw new Error("Say on, look or off. See telegram/README.md");
    process.stdout.write("The bot's token (you won't see it): ");
    const token = execFileSync("bash", ["-c", 'read -rs t; printf %s "$t"'], {
      stdio: ["inherit", "pipe", "inherit"],
      encoding: "utf8",
    }).trim();
    console.log();
    for (const line of await setup(what, at, token)) console.log(line);
  } catch (e) {
    console.log(e.message);
    process.exitCode = 1;
  }
}
