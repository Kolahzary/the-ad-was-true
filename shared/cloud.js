// Inside Telegram: everything saved is also kept in the player's own Telegram account, in the storage that Telegram gives every bot
// for every player. So it is there on their other devices, and nothing of it comes to us. Loaded by between.js, and only there.
// https://core.telegram.org/bots/webapps#cloudstorage: a value has at most 4096 characters, so the code from progress.js is cut into
// parts. Each time they get new names, and "save" says last which ones count: closing the window halfway breaks nothing.
import { begun, pack, unpack } from "./progress.js";
import { step } from "./step.js";
export { begun };

const HEAD = "save",
  PART = 4000,
  DAY = 864e5,
  /* what this device and the account last had in common. With a dash, so collect() and the codes leave it out */
  ONCE = "cloud-once",
  /* The link code of devices.js. The sweeping in write(), also in older versions of this file, takes the start of a name for a time
     and deletes what is old: before this _ there is nothing, so it stays */
  LINK = "_link";
const names = ({ id, n }) => Array.from({ length: n }, (_, i) => `${id}-${i}`);

/** send: gives Telegram a message. game: see step.js. */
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

  /* one after the other: a new link must not go away with the dead one that is just being taken out */
  let turn = Promise.resolve();
  const inTurn = (f) => (turn = turn.catch(() => {}).then(f)),
    link = async () => (await values([LINK]))[LINK],
    noLink = () => call("deleteStorageValues", { keys: [LINK] });

  return {
    heard,
    /** The link code that this player's devices share, or "". See devices.js. */
    link,
    keepLink: (code) => inTurn(() => (code ? call("saveStorageValue", { key: LINK, value: code }) : noLink())),
    /** The copy for this code was deleted: it goes out of the account, unless another phone has put a new one there. */
    forget: (code) => inTurn(async () => (await link()) === code && (await noLink())),
    ...step({ once, agree: (saves) => store.setItem(ONCE, JSON.stringify(saves)), read, write }, store, game),
  };
};
