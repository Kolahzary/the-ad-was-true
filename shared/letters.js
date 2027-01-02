// "Write to me when there is something new", a switch in Settings, only inside Telegram. The bot writes the messages and keeps the list, see
// telegram/README.md. This is only loaded in Settings, and while the switch is on. It has nothing to do with results.js.
import { finishedAt, wonIn } from "./more.js";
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

/** The games that somebody has finished: { game: how many levels it had then }. 0: they had, and have gone on with newer ones since. */
export const finished = (store, levels) =>
  Object.fromEntries(
    Object.entries(levels).flatMap(([game, entry]) => {
      const order = entry.levels.map(([id]) => id),
        /* an older list of levels has no sets */
        n = finishedAt(wonIn(store, game, entry), order, entry.sets ?? []);
      return n === undefined ? [] : [[game, n]];
    }),
  );

export class Old extends Error {
  name = "Old";
}

/** store: localStorage. ask({ do, games, done }) gives the bot's answer. levels() gives lib/levels.json. may() asks in Telegram whether the bot may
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
  const mine = async () => {
    const all = await levels(),
      done = finished(store, all);
    return { games: games(store, all), ...(Object.keys(done).length && { done }) };
  };
  return {
    /** Is it on? If it is, also tells which games somebody has begun or finished since. Throws if the bot can't be reached, or can't do this yet. */
    look: async () => {
      const tell = async () => told({ do: "is", ...(await mine()) });
      if (store[ON]) return tell();
      /* somebody who has it off tells nothing. On without a word here: switched on in the chat, or on another device */
      return (await told({ do: "is", games: [] })) && tell();
    },
    /** true: the bot will write. false: somebody said no in Telegram, and nothing was sent. */
    begin: async () => {
      const all = await mine();
      return (await may()) && told({ do: "on", ...all });
    },
    stop: () => told({ do: "off" }),
  };
};
