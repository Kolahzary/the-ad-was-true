// The same progress on every device that somebody has linked: the website, the app and Telegram. No account. The link code is all there
// is: from it every device makes the key that locks the progress, the number of the entry online, and the secret that opens the entry.
// The Worker in devices/ gets the number, the secret and what is locked, never the code or the key. Until somebody links something,
// nothing leaves the device. The settings page has all this built in, like progress.js.
import { collect, pack, t, unpack } from "./progress.js";
import { step } from "./step.js";
export { begun, merge } from "./progress.js";

/* { code, v, saves, at }: the link, and what this device and the copy last had in common. With a dash, so collect() leaves it out */
export const LINK = "in-step";
const /* the copy was deleted, and nobody has read about it here yet */
  ENDED = "in-step-ended",
  /* no I, L, O and U: easy to mix up */
  SIGNS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ",
  LONG = 28;
const utf8 = (t) => new TextEncoder().encode(t),
  hexed = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(""),
  toText = (bytes) =>
    btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", ""),
  toBytes = (t) => Uint8Array.from(atob(t.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

/** ADLINK1- and 28 signs, 140 random bits. */
export const newLink = () => {
  const signs = [...crypto.getRandomValues(new Uint8Array(LONG))].map((b) => SIGNS[b & 31]).join("");
  return `ADLINK1-${signs.match(/.{4}/g).join("-")}`;
};
/** The code in what somebody pasted or typed, written properly. An error is for the player. */
export const readLink = (text) => {
  const tidy = `${text}`.replace(/\s+/g, "").toUpperCase(),
    [, version, rest] = tidy.match(/ADLINK(\d+)-((?:-?[0-9A-Z]){0,28})/) ?? [];
  if (!tidy) throw new Error(t("Paste a link code first."));
  if (!version) throw new Error(t("That is not a link code. They start with ADLINK."));
  if (version !== "1") throw new Error(t("This code comes from a newer version. Update first, then link."));
  const signs = rest.replaceAll("-", "").replaceAll("O", "0").replace(/[IL]/g, "1");
  if (signs.length !== LONG || [...signs].some((s) => !SIGNS.includes(s)))
    throw new Error(t("This link code is not complete. Copy all of it."));
  return `ADLINK1-${signs.match(/.{4}/g).join("-")}`;
};

const opened = new Map();
/** Three things from the code that say nothing about each other. */
const partsOf = (code) => {
  if (!opened.has(code))
    opened.set(
      code,
      (async () => {
        const from = await crypto.subtle.importKey("raw", utf8(code), "HKDF", false, ["deriveBits", "deriveKey"]),
          how = (info) => ({ name: "HKDF", hash: "SHA-256", salt: utf8("the-ad-was-true"), info: utf8(info) }),
          bits = async (info, n) => hexed(new Uint8Array(await crypto.subtle.deriveBits(how(info), from, n)));
        return {
          number: await bits("number", 128),
          secret: await bits("secret", 256),
          key: await crypto.subtle.deriveKey(how("key"), from, { name: "AES-GCM", length: 256 }, false, [
            "encrypt",
            "decrypt",
          ]),
        };
      })(),
    );
  return opened.get(code);
};
const lock = async (key, text) => {
  const iv = crypto.getRandomValues(new Uint8Array(12)),
    locked = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, utf8(text))),
    all = new Uint8Array(12 + locked.length);
  all.set(iv);
  all.set(locked, 12);
  return toText(all);
};
const unlock = async (key, data) => {
  const all = toBytes(data);
  return new TextDecoder().decode(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.subarray(0, 12) }, key, all.subarray(12)),
  );
};

const AWAY = () => t("The copy online can't be reached now. Try again later.");
/** Asks the Worker, and gives what it says. Its answers are in devices/worker.ts. In the app no page goes online: there the app asks,
    and only this one address, see Step.java. */
export const asker =
  (at, app = "") =>
  async (q) => {
    const body = JSON.stringify(q);
    let said = null;
    try {
      const r = app
        ? await fetch(`${app}?v=${encodeURIComponent(body)}`)
        : await fetch(`${at}/`, {
            method: "POST",
            body,
            credentials: "omit",
            referrerPolicy: "no-referrer",
            /* also when the page is just being left. Browsers allow that only for little */
            keepalive: body.length < 60000,
            signal: AbortSignal.timeout(15000),
          });
      said = await r.json();
    } catch {
      /* no internet */
    }
    if (!said || !(said.gone === true || said.newer === true || Number.isSafeInteger(said.version)))
      throw new Error(AWAY());
    return said;
  };

/* where the Worker is, from devices/address.txt. Empty: there is none yet, and Settings says nothing about all this */
const AT = "/*DEVICES_AT*/";
export const asks =
  AT && globalThis.location ? asker(AT, location.host === "appassets.androidplatform.net" ? "/app/step" : "") : null;

const failed = (what, more) => Object.assign(new Error(what), more);
/** store: localStorage. ask: from asker(). game: see step.js. dead: hears the code of a link whose copy was deleted elsewhere. */
export const devices = (store, ask, game = null, dead = () => {}) => {
  const state = () => {
    try {
      const s = JSON.parse(store[LINK] ?? "null");
      return s && s.code === readLink(s.code) && Number.isSafeInteger(s.v) ? s : null;
    } catch {
      return null;
    }
  };
  const keep = (s) => store.setItem(LINK, JSON.stringify(s)),
    stop = () => store.removeItem(LINK),
    call = async (code, q) => {
      const { number, secret } = await partsOf(code);
      return ask({ ...q, number, secret });
    },
    /* the entry as it is now, or null if it is still the version that this device has */
    look = async (code, have) => {
      const r = await call(code, { do: "read", have });
      if (r.gone) throw failed(t("There is nothing online for this link code."), { gone: true });
      if (r.data === undefined && r.version === have) return null;
      /* never back to an older one */
      if (typeof r.data !== "string" || r.version < have) throw new Error(AWAY());
      let text;
      try {
        text = await unlock((await partsOf(code)).key, r.data);
      } catch {
        throw new Error(t("The copy online is damaged. Nothing was changed."));
      }
      /* checked like a code from outside */
      return { v: r.version, saves: (await unpack(text)).saves };
    };
  /* which link this is about: it may be stopped, or be another one, while the answer is on its way */
  let code = "",
    v = 0,
    beaten = false;
  const still = () => {
      if (state()?.code !== code) throw new Error(t("This device is no longer linked."));
    },
    place = {
      once: () => state()?.saves ?? {},
      /* part: this device doesn't have all of the newer version, so it must be read once more: the old number stays */
      agree: (saves, part) => {
        const s = state();
        if (s?.code === code) keep(part ? { ...s, saves } : { code, v, saves, at: Date.now() });
      },
      read: async () => {
        const s = state();
        if (!s) throw new Error(t("This device is not linked."));
        ({ code, v } = s);
        const known = { saves: s.saves };
        /* something new here: write at once. Should another device have been quicker, the Worker says so, and then we read */
        if (v && !beaten && inner.behind()) return known;
        beaten = false;
        const there = await look(code, v);
        still();
        if (!there) return known;
        ({ v } = there);
        return there;
      },
      write: async (saves) => {
        const { key } = await partsOf(code),
          r = await call(code, { do: "write", base: v, data: await lock(key, await pack(saves)) });
        if (r.gone) throw failed(t("The copy online was deleted."), { gone: true });
        if (r.newer) {
          beaten = true;
          throw failed(t("Another device was quicker."), { newer: true });
        }
        v = r.version;
      },
    };
  const inner = step(place, store, game);
  return {
    /** { code, at }, or null. */
    linked: state,
    /** Whether the copy was deleted elsewhere since somebody last looked. */
    ended: () => !!store[ENDED],
    seen: () => store.removeItem(ENDED),
    /** The first device: a new code, with everything from here. */
    begin: async () => {
      const mine = newLink(),
        saves = collect(store),
        { key } = await partsOf(mine),
        r = await call(mine, { do: "write", base: 0, data: await lock(key, await pack(saves)) });
      if (r.version !== 1) throw new Error(AWAY());
      keep({ code: mine, v: 1, saves, at: Date.now() });
      store.removeItem(ENDED);
      return mine;
    },
    /** Another device: both get the best of both. Nothing changes here before the copy was found and read. */
    join: async (text) => {
      const other = readLink(text);
      await look(other, 0);
      keep({ code: other, v: 0, saves: {} });
      store.removeItem(ENDED);
      /* linked in any case: if this doesn't get through, the next page does it */
      await inner.sync().catch(() => {});
      return other;
    },
    /** The code from the player's Telegram account, or "": there it counts for all their devices. */
    follow: (other) => {
      if ((state()?.code ?? "") === other) return;
      if (other) keep({ code: readLink(other), v: 0, saves: {} });
      else stop();
    },
    /** This device goes on by itself. The copy stays for the others. */
    stop,
    /** No copy online any more, and no device linked. Each keeps what it has. */
    end: async () => {
      const s = state();
      if (s) await call(s.code, { do: "delete" });
      stop();
    },
    sync: () =>
      inner.sync().catch((e) => {
        if (e.gone && state()?.code === code) {
          stop();
          store.setItem(ENDED, "1");
          dead(code);
        }
        throw e;
      }),
    behind: () => !!state() && inner.behind(),
  };
};
