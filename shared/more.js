// How many new levels wait for somebody who had finished a game before it got more. The games say it above their stars (updated.ts), the
// start page on its tile.

/** done: what the save has for the levels won. order: all levels as they are played. sets: how many came at once, see tools/faces.mjs.
 *  0 for who is in the middle, or has won one of the new ones. */
export const waiting = (done, order, sets) => {
  const has = (id) => !!done?.[id],
    next = order.findIndex((id) => !has(id)),
    begins = sets.slice(0, -1).map((_, i) => sets.slice(0, i + 1).reduce((a, b) => a + b));
  return begins.includes(next) && !order.slice(next).some(has) ? order.length - next : 0;
};

/** How many levels the game had when this player finished it: all of them, or all but the newest sets. 0: they have gone on with newer ones since.
 *  undefined: never finished. */
export const finishedAt = (done, order, sets) => {
  const next = order.findIndex((id) => !done?.[id]);
  if (order.length && next < 0) return order.length;
  const n = waiting(done, order, sets);
  return n ? order.length - n : sets.length > 1 && next >= sets[0] ? 0 : undefined;
};

/** The levels won in one game. entry: what lib/levels.json has for it. */
export const wonIn = (store, game, { save, levels }) => {
  let kept;
  try {
    kept = JSON.parse(store[save] || "null");
  } catch {
    /* a save that can't be read */
  }
  const won = kept?.done ?? kept?.stars;
  /* the first picnic is older than the other tables, and its win is kept under a name of its own */
  return game === "picnic-panic" && store.picnicBest > 0 ? { ...won, [levels[0][0]]: 1 } : won;
};
