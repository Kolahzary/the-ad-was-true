// What is new on the website since the bot wrote about it last. The bot compares two copies of lib/levels.json (tools/results.mjs): the one
// it kept, and the one that is live now. So nobody writes down by hand what is new, and nothing is told that can't be played yet.

const plain = (x) => !!x && typeof x === "object" && !Array.isArray(x),
  /** { game: { id: version } }, only what looks like it. */
  read = (all) =>
    Object.fromEntries(
      Object.entries(plain(all) ? all : {}).flatMap(([game, it]) => {
        const levels = (Array.isArray(it?.levels) ? it.levels : []).filter(
          (l) => Array.isArray(l) && l.length === 2 && l.every((x) => typeof x === "string" && x),
        );
        return levels.length ? [[game, Object.fromEntries(levels)]] : [];
      }),
    );

/** before: what the last call gave as `next`, or nothing the first time. now: levels.json as it is live.
 *  news: [{ game, isNew, more, changed }], the games with something new and how many levels. The first time nothing is new.
 *  next: to be kept for the next call. What is missing now stays in it, so half a file, or a game that is away for a day, is no news later. */
export const fresh = (before, now) => {
  const live = read(now),
    first = !plain(before) || !Object.keys(before).length,
    was = first ? {} : before,
    news = [],
    next = { ...was };
  for (const [game, levels] of Object.entries(live)) {
    const old = Object.hasOwn(was, game) && plain(was[game]) ? was[game] : null,
      ids = Object.keys(levels),
      more = ids.filter((id) => !old || !Object.hasOwn(old, id)).length,
      changed = ids.length - more - ids.filter((id) => old && Object.hasOwn(old, id) && old[id] === levels[id]).length;
    if (!first && (more || changed)) news.push({ game, isNew: !old, more, changed });
    next[game] = { ...old, ...levels };
  }
  return { news, next };
};
