// Inside Telegram: everything saved is also kept in the player's own Telegram account, in the storage that Telegram gives every bot
// for every player. So it is there on their other devices, and nothing of it comes to us. Loaded by between.js, and only there.
// https://core.telegram.org/bots/webapps#cloudstorage: a value has at most 4096 characters, so the code from progress.js is cut into
// parts. Each time they get new names, and "save" says last which ones count: closing the window halfway breaks nothing.
import { begun, collect, pack, unpack, weave } from "./progress.js";
export { begun };

const HEAD = "save",
  PART = 4000,
  DAY = 864e5,
  /* what this device and the account last had in common. With a dash, so collect() and the codes leave it out */
  ONCE = "cloud-once";
const names = ({ id, n }) => Array.from({ length: n }, (_, i) => `${id}-${i}`),
  same = (a, b) => {
    const k = Object.keys({ ...a, ...b });
    return k.every((x) => a[x] === b[x]);
  };

/** send: gives Telegram a message. game: only in a game, which reads its save once, when it opens.
    { mayChange(here, want), afresh() }: may it start again now, and do it. */
export const cloud = (send, store, game = null, patience = 15000) => {
  const waiting = new Map();
  let count = 0;
  const call = (method, params) =>
    new Promise((yes, no) => {
      const req_id = `cloud${++count}`,
        /* an old Telegram doesn't know this and says nothing */
        late = setTimeout(() => heard({ req_id, error: "no answer" }), patience);
      waiting.set(req_id, ({ result, error }) => {
        clearTimeout(late);
        if (error) no(new Error(error));
        else yes(result);
      });
      send("web_app_invoke_custom_method", { req_id, method, params });
    });
  /** Telegram's answer, the event custom_method_invoked. */
  const heard = (data) => {
    const f = waiting.get(data?.req_id);
    waiting.delete(data?.req_id);
    f?.(data);
  };
  const values = async (keys) => {
    const got = await call("getStorageValues", { keys });
    /* "nothing there" and "no idea" must not be mixed up: the first one is written over */
    if (!got || keys.some((k) => typeof got[k] !== "string")) throw new Error("strange answer");
    return got;
  };

  /** { id, n, saves }, or null if there is nothing. Throws for what a newer version wrote: that is left alone. */
  const read = async () => {
    for (let i = 0; i < 2; i++) {
      const text = (await values([HEAD]))[HEAD];
      if (!text) return null;
      const head = JSON.parse(text),
        keys = names(head),
        got = await values(keys);
      if (keys.length && keys.every((k) => got[k]))
        return { ...head, saves: (await unpack(keys.map((k) => got[k]).join(""))).saves };
      /* another device has just replaced it: look again */
    }
    return null;
  };
  const write = async (saves, old) => {
    const code = await pack(saves),
      head = {
        id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        n: Math.ceil(code.length / PART),
      };
    await Promise.all(
      names(head).map((key, i) => call("saveStorageValue", { key, value: code.slice(i * PART, (i + 1) * PART) })),
    );
    await call("saveStorageValue", { key: HEAD, value: JSON.stringify(head) });
    /* what it replaces, and what a closed window left behind long ago */
    const all = await call("getStorageKeys", {}),
      gone = all.filter(
        (k) => k !== HEAD && (k.startsWith(`${old?.id}-`) || parseInt(k.split("_")[0], 36) < Date.now() - DAY),
      );
    if (gone.length) await call("deleteStorageValues", { keys: gone.filter((k) => !k.startsWith(`${head.id}-`)) });
  };
  const once = () => {
    try {
      return JSON.parse(store[ONCE] ?? "{}");
    } catch {
      return {};
    }
  };

  let busy = null,
    next = null,
    over = false;
  const run = async () => {
    /* this page is about to go, and what it knows is old */
    if (over) return true;
    const there = await read(),
      here = collect(store),
      want = there ? weave(once(), here, there.saves) : here,
      changed = !same(want, here);
    if (changed) {
      if (game && !game.mayChange(here, want)) return false;
      for (const k of Object.keys(here)) if (!(k in want)) store.removeItem(k);
      for (const [k, v] of Object.entries(want)) if (here[k] !== v) store.setItem(k, v);
      /* The game still has the old save in its memory. Until a page has read the new one, the account doesn't change and nothing
         counts as "both had this": should the old one be saved once more, it can't look like the newer one */
      if (game) {
        over = true;
        game.afresh();
        return true;
      }
    }
    if (there ? !same(want, there.saves) : Object.keys(want).length) await write(want, there);
    store.setItem(ONCE, JSON.stringify(want));
    return changed;
  };
  return {
    heard,
    /** Brings both to the same. True if something here has changed. */
    sync: () => {
      if (!busy) return (busy = run().finally(() => (busy = null)));
      /* the one that is running may have looked before the last thing was saved: once more after it, however many ask */
      return (next ??= busy
        .catch(() => {})
        .then(() => {
          next = null;
          return (busy = run().finally(() => (busy = null)));
        }));
    },
    /** Something was saved here that the account doesn't have yet. */
    behind: () => !same(once(), collect(store)),
  };
};
