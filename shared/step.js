// Brings what is saved here and a copy somewhere else to the same. cloud.js does it with the player's Telegram account, devices.js with
// the copy that linked devices share. No page needed.
import { collect, weave } from "./progress.js";

export const same = (a, b) => {
  const k = Object.keys({ ...a, ...b });
  return k.every((x) => a[x] === b[x]);
};

/** place: where the copy is.
      once()              what this device and the copy last had in common
      agree(saves)        from now on it is this
      read()              { saves, ... }, or null if there is nothing. Throws for what a newer version wrote: that is left alone
      write(saves, there) puts it in place of what read() gave. An error with `newer` says that another device was quicker
    game: only in a game, which reads its save once, when it opens.
      { mayChange(here, want), afresh() }: may it start again now, and do it. */
export const step = (place, store, game = null) => {
  let busy = null,
    next = null,
    over = false;
  const run = async (tries = 4) => {
    /* this page is about to go, and what it knows is old */
    if (over) return true;
    const there = await place.read(),
      here = collect(store),
      want = there ? weave(place.once(), here, there.saves) : here,
      changed = !same(want, here);
    if (changed) {
      if (game && !game.mayChange(here, want)) return false;
      for (const k of Object.keys(here)) if (!(k in want)) store.removeItem(k);
      for (const [k, v] of Object.entries(want)) if (here[k] !== v) store.setItem(k, v);
      /* The game still has the old save in its memory. Until a page has read the new one, the copy doesn't change and nothing
         counts as "both had this": should the old one be saved once more, it can't look like the newer one */
      if (game) {
        over = true;
        game.afresh();
        return true;
      }
    }
    if (there ? !same(want, there.saves) : Object.keys(want).length)
      try {
        await place.write(want, there);
      } catch (e) {
        if (!e.newer || tries < 2) throw e;
        return (await run(tries - 1)) || changed;
      }
    place.agree(want);
    return changed;
  };
  const start = () => (busy = run().finally(() => (busy = null)));
  return {
    /** Brings both to the same. True if something here has changed. */
    sync: () => {
      if (!busy) return start();
      /* the one that is running may have looked before the last thing was saved: once more after it, however many ask */
      return (next ??= busy
        .catch(() => {})
        .then(() => {
          next = null;
          return start();
        }));
    },
    /** Something was saved here that the copy doesn't have yet. */
    behind: () => !same(place.once(), collect(store)),
  };
};
