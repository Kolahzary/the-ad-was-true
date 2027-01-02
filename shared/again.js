// Stars that stand in a save twice. The plague doctor up to version 1.20 throws away the stars of towns it doesn't know as soon as it saves, and
// an app on a phone can be older than the website it is linked with. But what it doesn't know outside of `done` it leaves alone. So a win in a
// newer town also stands beside that, as "won-kin-3": true. The stars are in the name, because where two devices differ, an older version just
// takes one of two values, but always keeps all names. No page needed.
const NAME = /^won-(.+)-([1-3])$/;

/** `done` of a save, with every star that only stands beside it. */
export const again = (save) => {
  const done = { ...save?.done };
  for (const [k, yes] of Object.entries(save ?? {})) {
    const [, id, n] = (yes === true && NAME.exec(k)) || [];
    if (id && !(done[id] >= +n)) done[id] = +n;
  }
  return done;
};
/** Call it with a win, before the save is stored. */
export const twice = (save, id, stars) => void (save[`won-${id}-${stars}`] = true);
