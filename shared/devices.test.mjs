// Linked devices, with the real Worker and a real table (devices/here.mjs), and no browser: two and three devices, at the same time, without
// internet, with an older version, with a wrong code. Part of shared/test.mjs.
import { make } from "../devices/here.mjs";
import { asker, devices, newLink, readLink } from "./devices.js";
import { collect, pack } from "./progress.js";

/** Storage as a browser has it. */
const storage = (s = {}) =>
  Object.defineProperties(s, {
    setItem: { value: (k, v) => void (s[k] = `${v}`), enumerable: false },
    removeItem: { value: (k) => delete s[k], enumerable: false },
  });
const done = (levels) => JSON.stringify({ done: levels, seen: true }),
  lv = (n) => JSON.stringify({ lv: n, perks: {} });

export const testDevices = async (ok) => {
  const says = async (f) =>
      Promise.resolve()
        .then(f)
        .then(
          () => "fine",
          (e) => e.message,
        ),
    has = (d, game) => JSON.stringify(JSON.parse(d.store[game] ?? "null")?.done ?? null),
    /** A Worker and devices for it. */
    world = async () => {
      const w = await make(),
        sent = [],
        net = { down: false, before: null, after: null };
      const device = (saves = {}, game = null, dead) => {
        const store = storage({ ...saves });
        /* as asker() does it, without a browser */
        const ask = async (q) => {
          sent.push(q);
          if (net.down) throw new Error("no internet");
          await net.before?.(q);
          const r = await (await w.ask(q)).json();
          net.after?.(q);
          if (r.error) throw new Error(r.error);
          return r;
        };
        return { store, ...devices(store, ask, game, dead) };
      };
      return { w, net, sent, device };
    };

  /* ---------- the code ---------- */
  {
    const code = newLink();
    ok(/^ADLINK1(-[0-9A-HJKMNP-TV-Z]{4}){7}$/.test(code), "a link code looks like", code);
    ok(new Set(Array.from({ length: 500 }, newLink)).size === 500, "the same code twice");
    const typed = "ADLINK1-0123-4567-89AB-CDEF-GHJK-1111-0000";
    for (const t of [
      typed,
      typed.toLowerCase(),
      ` ${typed.replaceAll("-", " - ")}\n`,
      typed.replace("1111-0000", "iIlL-oOoO"),
      `ADLINK1-${typed.slice(8).replaceAll("-", "")}`,
      `My games: ${typed} bye`,
      `https://a.b/settings.html#${typed}`,
    ])
      ok((await says(() => readLink(t))) === "fine" && readLink(t) === typed, "does not understand", t);
    for (const [t, part] of [
      ["", "Paste"],
      ["ADTRUE1-abc.", "not a link code"],
      [typed.replace("ADLINK1", "ADLINK2"), "newer version"],
      [typed.slice(0, -1), "not complete"],
      [typed.replace("0123", "U123"), "not complete"],
    ])
      ok(
        (await says(() => readLink(t))).includes(part),
        "a wrong link code",
        t,
        "gives",
        await says(() => readLink(t)),
      );
  }

  /* ---------- nothing leaves a device before somebody links it ---------- */
  {
    const { sent, device } = await world(),
      a = device({ pullpin: done({ a: 3 }) });
    ok(!a.linked() && !a.behind(), "is linked by itself");
    await says(a.sync);
    ok(!sent.length, "asks the Worker without a link", sent);
  }

  /* ---------- two devices, then three ---------- */
  {
    const { w, sent, device } = await world(),
      a = device({ pullpin: done({ x: 3, y: 1 }), mute: "1" }),
      b = device({ pullpin: done({ y: 2, z: 1 }), army: lv(4), mute: "0" }),
      c = device();
    const code = await a.begin();
    ok(a.linked().code === code && !a.behind(), "the first device is not linked");
    ok((await b.join(code.toLowerCase())) === code && b.linked(), "the second device is not linked");
    const all = '{"x":3,"y":2,"z":1}';
    ok(has(b, "pullpin") === all, "the second has", has(b, "pullpin"));
    ok(await a.sync(), "says that nothing changed");
    ok(has(a, "pullpin") === all && a.store.army === lv(4), "the first has", has(a, "pullpin"), a.store.army);
    ok(a.store.mute === "1" && b.store.mute === "0", "the sound switch went along");
    await c.join(code);
    ok(JSON.stringify(collect(c.store)) === JSON.stringify(collect(b.store)), "the third has", { ...c.store });

    /* what the Worker gets: never the code, and nothing it could read */
    const everything = JSON.stringify([sent, w.rows("entries")]),
      signs = code.slice(8);
    ok(!everything.includes(signs) && !everything.includes(signs.replaceAll("-", "")), "the code leaves the device");
    ok(!/ADTRUE|pullpin|done/.test(everything), "the progress leaves the device as it is");
    const writes = sent.filter((q) => q.do === "write").map((q) => q.data.slice(0, 16));
    ok(new Set(writes).size === writes.length, "the same start twice", writes);

    /* nothing new: one question, no writing */
    sent.length = 0;
    ok(!(await a.sync()) && sent.length === 1 && sent[0].do === "read", "with nothing new it asks", sent);
    /* something new here: one question too */
    a.store.army = lv(5);
    ok(a.behind(), "does not see something new");
    sent.length = 0;
    await a.sync();
    ok(sent.length === 1 && sent[0].do === "write" && !a.behind(), "with something new it asks", sent);
    await b.sync();
    ok(b.store.army === lv(5), "the news did not arrive", b.store.army);

    /* starting over on one device lasts */
    delete b.store.pullpin;
    await b.sync();
    await a.sync();
    ok(!("pullpin" in a.store), "what was deleted comes back");
  }

  /* ---------- played on both, and both write at once ---------- */
  {
    const { net, device } = await world(),
      a = device({ pullpin: done({ x: 1 }) }),
      b = device();
    await b.join(await a.begin());
    a.store.pullpin = done({ x: 1, a: 3 });
    b.store.pullpin = done({ x: 2, b: 2 });
    /* each has asked before the other one has written */
    let waiting = [];
    net.before = () =>
      waiting &&
      new Promise((go) => {
        if (waiting.push(go) < 2) return;
        waiting.forEach((f) => f());
        waiting = null;
      });
    await Promise.all([a.sync(), b.sync()]);
    net.before = null;
    await a.sync();
    await b.sync();
    const sorted = (d) => JSON.stringify(Object.entries(JSON.parse(d.store.pullpin).done).sort());
    ok(sorted(a) === '[["a",3],["b",2],["x",2]]' && sorted(a) === sorted(b), "at once gives", sorted(a), sorted(b));

    /* saved once more while the answer is on its way */
    a.store.army = lv(2);
    net.before = () => void (a.store.army = lv(3));
    await a.sync();
    net.before = null;
    ok(a.behind(), "what was saved meanwhile counts as sent");
    await a.sync();
    await b.sync();
    ok(b.store.army === lv(3), "what was saved meanwhile is lost", b.store.army);

    /* the answer to a write gets lost: it is written, but this device doesn't know */
    a.store.fins = done({ q: 1 });
    net.after = (q) => {
      if (q.do === "write") throw new Error("lost");
    };
    ok((await says(a.sync)) === "lost" && a.behind(), "a lost answer counts as sent");
    net.after = null;
    a.store.fins = done({ q: 1, r: 1 });
    await a.sync();
    await b.sync();
    ok(has(b, "fins") === '{"q":1,"r":1}' && b.store.army === lv(3), "after a lost answer", { ...b.store });
  }

  /* ---------- a game that is open ---------- */
  {
    const { device } = await world(),
      a = device({ pullpin: done({ x: 1 }) });
    const code = await a.begin();
    let may = false,
      again = 0;
    const b = device({ army: lv(3) }, { mayChange: () => may, afresh: () => again++ });
    await b.join(code);
    ok(!("pullpin" in b.store) && !again, "changes a game that is being played");
    /* but what is won in it goes out, whatever the others did meanwhile. It is not sent twice */
    ok(!b.behind() && (await a.sync()) && a.store.army === lv(3), "a game that is being played sends nothing", {
      ...a.store,
    });
    a.store.fins = done({ q: 1 });
    await a.sync();
    b.store.army = lv(4);
    ok(b.behind() && !(await b.sync()) && !b.behind(), "and the next win waits");
    ok(!("fins" in b.store) && !("pullpin" in b.store) && !again, "and then it changes the game", { ...b.store });
    await a.sync();
    ok(a.store.army === lv(4) && has(a, "fins") === '{"q":1}' && has(a, "pullpin") === '{"x":1}', "the others have", {
      ...a.store,
    });
    /* something that ends in this game stays ended: no old copy brings it back */
    b.store.picnicRun = '{"wave":3}';
    await b.sync();
    delete b.store.picnicRun;
    await b.sync();
    await a.sync();
    ok(!("picnicRun" in a.store) && !("picnicRun" in b.store), "a run that is over comes back", { ...a.store });
    may = true;
    ok(await b.sync(), "says that nothing changed");
    ok(has(b, "pullpin") === '{"x":1}' && has(b, "fins") && again === 1, "the game does not start again", again);
    /* the page is about to go: nothing more happens on it */
    ok(b.behind(), "counts as agreed before a page has read it");
  }

  /* ---------- no internet ---------- */
  {
    const { net, device } = await world(),
      a = device({ pullpin: done({ x: 1 }) }),
      b = device({ army: lv(2) });
    net.down = true;
    await says(a.begin);
    ok(!a.linked(), "is linked without internet");
    net.down = false;
    const code = await a.begin();
    net.down = true;
    const before = JSON.stringify(b.store);
    ok((await says(() => b.join(code))) !== "fine" && JSON.stringify(b.store) === before, "half a link", {
      ...b.store,
    });
    a.store.pullpin = done({ x: 3 });
    await says(a.sync);
    ok(a.linked() && a.behind() && has(a, "pullpin") === '{"x":3}', "without internet it loses something");
    ok((await says(a.end)) !== "fine" && a.linked(), "says that the copy is deleted without having asked");
    net.down = false;
    await b.join(code);
    await a.sync();
    await b.sync();
    ok(has(b, "pullpin") === '{"x":3}' && a.store.army === lv(2), "afterwards", { ...b.store });
  }

  /* ---------- a wrong code, stopping, and deleting ---------- */
  {
    const { w, device } = await world(),
      a = device({ pullpin: done({ x: 1 }) }),
      b = device({ army: lv(2) }),
      c = device();
    const code = await a.begin();
    const wrong = await says(() => b.join(newLink()));
    ok(wrong.includes("nothing online") && !b.linked() && !b.ended(), "a code of nobody gives", wrong);
    await b.join(code);
    await c.join(code);
    /* one device stops: it keeps everything, and hears nothing more */
    b.stop();
    a.store.army = lv(7);
    await a.sync();
    await says(b.sync);
    ok(b.store.army === lv(2) && has(b, "pullpin") === '{"x":1}' && !b.linked(), "a stopped device", { ...b.store });
    /* deleted: at once, and no other device brings it back */
    await a.end();
    ok(!w.rows("entries").length && !a.linked() && JSON.parse(a.store.army).lv === 7, "is not deleted");
    c.store.fins = done({ q: 1 });
    await says(c.sync);
    ok(!w.rows("entries").length, "a device that was away brings it back");
    ok(!c.linked() && c.ended() && has(c, "fins") === '{"q":1}', "the other device does not notice", { ...c.store });
    c.seen();
    ok(!c.ended(), "says it for ever");
  }

  /* ---------- stopped while the answer is on its way ---------- */
  {
    const { net, device } = await world(),
      a = device({ army: lv(2) }),
      b = device();
    await b.join(await a.begin());
    a.store.army = lv(3);
    await a.sync();
    net.before = () => b.stop();
    await says(b.sync);
    ok(b.store.army === lv(2) && !b.linked(), "changes after stopping", { ...b.store });
  }

  /* ---------- what comes back is strange: nothing changes ---------- */
  {
    const { w, sent, device } = await world(),
      a = device({ army: lv(2) }),
      code = await a.begin(),
      { number } = sent[0],
      put = (data) =>
        w.db.prepare("UPDATE entries SET data = ?, version = version + 1 WHERE number = ?").run(data, number),
      still = async (what) => {
        const before = JSON.stringify(a.store),
          said = await says(a.sync);
        ok(said !== "fine" && JSON.stringify(a.store) === before && a.linked(), what, "gives", said, { ...a.store });
      };
    put("x".repeat(80));
    await still("a damaged copy");
    /* a device with a newer version has written something that is not understood here */
    for (const saves of [{ army: '{"lv":"high"}' }, { pullpin: '{"done":{"a":"<b>"}}' }]) {
      const odd = await lockFor(code, await pack(saves));
      put(odd);
      await still("a copy that is not understood");
    }
    put(await lockFor(code, (await pack({ army: lv(9) })).replace("ADTRUE1", "ADTRUE2")));
    await still("a copy from a newer version");
    /* a game that this version doesn't know yet is kept, and handed on */
    put(await lockFor(code, await pack({ army: lv(2), tomorrow: done({ t: 2 }) })));
    a.store.fins = done({ q: 1 });
    await a.sync();
    const late = device();
    await late.join(code);
    ok(has(late, "tomorrow") === '{"t":2}' && has(late, "fins") === '{"q":1}', "a newer game", { ...late.store });
    /* never back to something older */
    w.db.exec("UPDATE entries SET version = 1");
    await still("an older copy than before");
    for (const odd of ["{", "7", "{}", '{"code":"ADLINK1-X","v":1}', `{"code":"${code}"}`]) {
      const d = device({ "in-step": odd });
      ok(!d.linked() && !d.behind() && (await says(d.sync)) !== "fine", "takes", odd, "for a link");
    }
  }

  /* ---------- the link in the Telegram account ---------- */
  {
    /* whoever keeps the link somewhere else hears that it is dead: not without internet, and not for one's own stopping */
    const { net, device } = await world(),
      heard = [],
      a = device({ army: lv(5) }, null, (c) => heard.push(c)),
      b = device({}, null, (c) => heard.push(c)),
      code = await a.begin();
    b.follow(code);
    await b.sync();
    net.down = true;
    await says(b.sync);
    net.down = false;
    ok(!heard.length && b.linked(), "without internet the link counts as dead", heard);
    await a.end();
    ok(!heard.length, "hears of its own stopping", heard);
    await says(b.sync);
    ok(heard.join() === code && !b.linked(), "nobody hears that the link is dead", heard);
  }
  {
    const { device } = await world(),
      a = device({ army: lv(5) }),
      code = await a.begin(),
      b = device();
    b.follow("");
    ok(!b.linked(), "nothing in the account");
    b.follow(code);
    await b.sync();
    ok(b.store.army === lv(5), "the account's link", { ...b.store });
    const before = b.store["in-step"];
    b.follow(code);
    ok(b.store["in-step"] === before, "the same link again starts from nothing");
    b.follow("");
    ok(!b.linked() && b.store.army === lv(5), "stopped in the account", { ...b.store });
  }

  /* ---------- how the pages ask ---------- */
  {
    const real = globalThis.fetch,
      asked = [];
    let answer = () => Response.json({ version: 2 });
    globalThis.fetch = async (...a) => (asked.push(a), answer());
    try {
      ok((await asker("https://d.test")({ do: "read" })).version === 2, "gives no answer");
      const [to, how] = asked[0];
      ok(to === "https://d.test/" && how.method === "POST" && how.credentials === "omit", "asks", to, how);
      ok(!how.headers && how.referrerPolicy === "no-referrer", "says more than it has to", how);
      ok(how.keepalive === true, "stops when the page goes");
      await asker("https://d.test")({ data: "x".repeat(70000) });
      ok(asked[1][1].keepalive === false, "a browser refuses so much");
      /* the app: its pages ask the app */
      await asker("https://d.test", "/app/step")({ do: "read", data: "a&b" });
      ok(
        asked[2].length === 1 && asked[2][0] === "/app/step?v=%7B%22do%22%3A%22read%22%2C%22data%22%3A%22a%26b%22%7D",
        asked[2],
      );
      for (const no of [
        () => Response.json({ error: "Too many at once." }, { status: 429 }),
        () => new Response("<h1>hello</h1>"),
        () => Response.json(null),
        /* an app that doesn't know this yet answers with its versions */
        () => Response.json({ built: "1.16", list: [] }),
        () => Promise.reject(new Error("no internet")),
      ]) {
        answer = no;
        const said = await says(() => asker("https://d.test")({}));
        ok(said.includes("can't be reached"), "a strange answer gives", said);
      }
    } finally {
      globalThis.fetch = real;
    }
  }
};
/* what another device with this code would send. Written here once more, so a change of how things are locked is noticed: devices
   that are linked already could not read each other any more */
const lockFor = async (code, text) => {
  const utf8 = (t) => new TextEncoder().encode(t),
    from = await crypto.subtle.importKey("raw", utf8(code), "HKDF", false, ["deriveKey"]),
    key = await crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: utf8("the-ad-was-true"), info: utf8("key") },
      from,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"],
    ),
    iv = crypto.getRandomValues(new Uint8Array(12)),
    locked = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, utf8(text));
  return Buffer.concat([iv, new Uint8Array(locked)]).toString("base64url");
};
