// "Write to me when there is something new", a switch in Settings, only inside Telegram. The bot writes the messages and keeps the list, see
// telegram/README.md. This is only loaded in Settings, and while the switch is on. It has nothing to do with results.js.
import { begun } from "./progress.js";

/** Remembers that it was on last time, so that a page of somebody who has it off never asks. What counts is what the bot says. */
export const ON = "news-letters",
  /* what these games save under other names than their levels, see tools/results.mjs */
  ALSO = { "army-and-gates": ["army"], "picnic-panic": ["picnicRun", "picnicBest"] };

/** Which of these games somebody has begun. levels: lib/levels.json */
export const games = (store, levels) =>
  Object.entries(levels)
    .filter(([game, { save }]) =>
      [save, ...(ALSO[game] ?? [])].some((k) => {
        try {
          return begun({ [k]: store[k] ?? "null" }, [k]);
        } catch {
          /* a save that can't be read */
          return false;
        }
      }),
    )
    .map(([game]) => game);

export class Old extends Error {
  name = "Old";
}

/** store: localStorage. ask({ do, games }) gives the bot's answer. levels() gives lib/levels.json. may() asks in Telegram whether the bot may
 *  write, and says yes or no. */
export const letters = (store, ask, levels, may) => {
  const told = async (what) => {
    const r = await ask(what);
    if (r.status === 403) throw new Old("opened too long ago");
    if (!r.ok) throw new Error(`the bot says ${r.status}`);
    const { on } = await r.json();
    if (typeof on !== "boolean") throw new Error("no answer to this question");
    try {
      if (on) store[ON] = "yes";
      else delete store[ON];
    } catch {
      /* a full storage: the bot knows it anyway */
    }
    return on;
  };
  return {
    /** Is it on? If it is, also tells which games somebody has begun since. Throws if the bot can't be reached, or can't do this yet. */
    look: async () => {
      const mine = async () => told({ do: "is", games: games(store, await levels()) });
      if (store[ON]) return mine();
      /* somebody who has it off tells nothing. On without a word here: switched on in the chat, or on another device */
      return (await told({ do: "is", games: [] })) && mine();
    },
    /** true: the bot will write. false: somebody said no in Telegram, and nothing was sent. */
    begin: async () => {
      const mine = games(store, await levels());
      return (await may()) && told({ do: "on", games: mine });
    },
    stop: () => told({ do: "off" }),
  };
};
