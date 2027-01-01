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
