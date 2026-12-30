// What the pages do with results, with the real Worker and a real table (results/here.mjs), and no browser: nothing while it is switched off, only what
// the README says, once each, also with a second tab, without internet and after deleting. Part of shared/test.mjs.
import { make } from "../results/here.mjs";
import { SAID, results } from "./results.js";
import { collect } from "./progress.js";

const WHERE = ["telegram", "2026-12-30", ""],
  storage = (s = {}) =>
    Object.defineProperties(s, {
      setItem: { value: (k, v) => void (s[k] = `${v}`), enumerable: false },
      removeItem: { value: (k) => delete s[k], enumerable: false },
    }),
  done = (levels, more) => JSON.stringify({ done: levels, seen: true, ...more }),
  /* prettier-ignore */
  LEVELS = {
    pins: { save: "pins", changed: ["old"], levels: [["one", "v1"], ["two", "v2"], ["old", "v3"], ["was", "v4"]] },
    path: { save: "path", changed: [], levels: [["snow", "s1"]] },
    "picnic-panic": { save: "picnicTables", changed: [], levels: [["cake", "c1"], ["fork", "f1"]] },
  };

export const testResults = async (ok) => {
  const world = async () => {
    const w = await make({ levels: JSON.stringify(LEVELS) }),
      sent = [],
      net = { down: false, status: 0, lost: false, at: Date.now() };
    const ask = async (q) => {
      sent.push(JSON.parse(JSON.stringify(q)));
      if (net.down) throw new Error("no internet");
      if (net.status) return { ok: false, status: net.status };
      const { ok, status } = await w.ask(q);
      if (net.lost) throw new Error("the answer got lost");
      return { ok, status };
    };
    const page = (store) => {
      const r = results(
        store,
        LEVELS,
        ask,
        WHERE,
        () => store[SAID] !== "no",
        () => net.at,
      );
      /* as saved.ts does it */
      return { ...r, save: (key, text) => (r.saving(key, store[key], text), store.setItem(key, text)) };
    };
    return { w, sent, net, page, kinds: () => w.rows().map((r) => `${r.game}/${r.level} ${r.what} ${r.stars} ${r.try}`).sort() }; // prettier-ignore
  };
  const is = (got, want, ...t) => ok(JSON.stringify(got) === JSON.stringify(want), ...t, "gives", got, "not", want);

  /* ---------- switched off: nothing ---------- */
  {
    const { sent, page } = await world(),
      store = storage({ pins: done({ one: 3 }), [SAID]: "no" }),
      before = JSON.stringify(store),
      p = page(store);
    p.tried("pins", "two");
    p.lost();
    p.saving("pins", store.pins, done({ one: 3, two: 1 }));
    await p.flush();
    await page(store).flush();
    ok(!sent.length && JSON.stringify(store) === before, "switched off it sends or remembers something", store);
  }
  /* somebody new, who has only looked around: no number, nothing to send */
  {
    const { sent, page } = await world(),
      store = storage();
    await page(store).flush();
    ok(!sent.length && !store["level-results-kept"].includes("who"), "makes a number for nothing", store);
  }

  /* ---------- what is there at the first time, without touching the switch ---------- */
  {
    const { w, sent, net, page, kinds } = await world(),
      store = storage({
        /* won on another version of the level: twice we know it from the save, once from the list of what changed before 1.15 */
        pins: done({ one: 3, two: 1, old: 2, was: 1, gone: 3 }, { as: { two: "v2", was: "v0" } }),
        path: JSON.stringify({ stars: { snow: 2 } }),
        picnicBest: "6",
        lastGame: '{"game":"pins","at":""}',
      }),
      p = page(store);
    await p.flush();
    is(kinds(), ["path/snow had 2 0", "picnic-panic/cake had 2 0", "pins/one had 3 0", "pins/two had 1 0"], "the yes");
    const { who } = w.rows()[0];
    ok(/^[0-9a-f]{32}$/.test(who) && w.rows().every((r) => r.who === who), "the number is", who);
    ok(Object.keys(sent[0]).join() === "do,who,all" && sent[0].all.every((r) => r.length === 10), "sends", sent[0]);
    ok(
      w.rows().every((r) => r.place === "telegram" && r.games === "2026-12-30" && r.app === ""),
      "the place",
      w.rows(),
    );
    /* codes, linked devices and the account never get any of it */
    ok(!JSON.stringify(collect(store)).includes(who) && !(SAID in collect(store)), "travels with the progress");
    await page(store).flush();
    ok(sent.length === 1, "sends the old stars again with the next page", sent);

    /* ---------- a level: begun, lost, begun, solved, better ---------- */
    w.db.exec("DELETE FROM results");
    p.tried("path", "snow");
    p.lost();
    ok(!JSON.parse(store["level-results-kept"]).q.length, "tells of a level that was solved long ago");
    p.save("path", JSON.stringify({ stars: { snow: 3 } }));
    const q = page(store);
    store.pins = done({ one: 3 });
    store["level-results-kept"] = JSON.stringify({ ...JSON.parse(store["level-results-kept"]), t: {} });
    q.tried("pins", "two");
    net.at += 5000;
    q.lost();
    q.lost();
    q.tried("pins", "two");
    /* half a level, and then the game is opened again */
    const again = page(store);
    again.tried("pins", "two");
    again.save("pins", done({ one: 3, two: 1 }));
    again.save("pins", done({ one: 3, two: 1 }, { last: "x" }));
    await again.flush();
    is(
      kinds(),
      ["path/snow solved 3 1", "pins/two begun 0 1", "pins/two lost 0 1", "pins/two solved 1 3"],
      "a level played",
    );
    const at = (what) => w.rows().find((r) => r.what === what && r.level === "two").at;
    ok(at("lost") - at("begun") === 5, "the time between begun and lost", at("lost") - at("begun"));
    /* solved with the same stars says nothing new, more stars do */
    again.tried("pins", "two");
    again.lost();
    again.save("pins", done({ one: 3, two: 1 }));
    again.tried("pins", "two");
    again.save("pins", done({ one: 3, two: 2 }));
    await again.flush();
    ok(w.rows().length === 5 && kinds().includes("pins/two solved 2 5"), "better later", kinds());
    /* what every player has a different one of, and what nobody knows */
    for (const id of ["today", undefined, "constructor"]) again.tried("pins", id);
    again.tried("nope", "one");
    again.lost();
    again.save("nope", done({ one: 3 }));
    again.save("pins", "{");
    ok(!JSON.parse(store["level-results-kept"]).q.length, "tells of levels that don't exist");
  }

  /* ---------- the same win once: another tab with an old save, a reload, a lost answer, two at the same time ---------- */
  {
    const { w, net, page, kinds } = await world(),
      store = storage(),
      a = page(store);
    await a.begin();
    const b = page(store);
    a.tried("pins", "one");
    b.tried("pins", "one");
    a.save("pins", done({ one: 2 }));
    /* the other tab saves over it with what it had, and wins the same level */
    b.save("pins", done({}));
    b.save("pins", done({ one: 2 }));
    page(store);
    net.lost = true;
    await a.flush();
    ok(JSON.parse(store["level-results-kept"]).q.length, "forgets what may not have arrived");
    net.lost = false;
    await Promise.all([a.flush(), b.flush(), page(store).flush()]);
    is(kinds(), ["pins/one begun 0 1", "pins/one solved 2 2"], "the same win");
    ok(w.rows().length === 2 && !JSON.parse(store["level-results-kept"]).q.length, "still waiting", store);
    /* something new while the letter is on its way */
    a.tried("pins", "two");
    const way = a.flush();
    a.lost();
    await way;
    await a.flush();
    ok(kinds().includes("pins/two lost 0 1"), "loses what came while it was sending", kinds());
  }

  /* ---------- no internet ---------- */
  {
    const { net, sent, page, kinds } = await world(),
      store = storage(),
      p = page(store);
    await p.begin();
    net.down = true;
    p.tried("pins", "one");
    await p.flush();
    net.at += 2 * 864e5;
    p.tried("pins", "two");
    await p.flush();
    net.at += 1.5 * 864e5;
    net.down = false;
    for (net.status of [429, 503, 507]) await p.flush();
    net.status = 0;
    await page(store).flush();
    is(kinds(), ["pins/two begun 0 1"], "after three and a half days");
    /* what the Worker will never take is not sent for ever */
    p.lost();
    net.status = 400;
    await p.flush();
    const n = sent.length;
    await p.flush();
    ok(sent.length === n, "sends again what can't be taken");
  }

  /* ---------- off, on again, deleted ---------- */
  {
    const { w, sent, net, page, kinds } = await world(),
      store = storage({ pins: done({ one: 1 }) }),
      p = page(store),
      number = () => JSON.parse(store["level-results-kept"] ?? "null")?.who;
    await p.begin();
    const mine = number();
    p.tried("pins", "two");
    /* the switch, perhaps in another tab */
    store.setItem(SAID, "no");
    const n = sent.length;
    await p.flush();
    p.tried("pins", "two");
    p.lost();
    p.save("pins", done({ one: 1, two: 3 }));
    await page(store).flush();
    ok(sent.length === n, "sends something after it was switched off", sent.slice(n));
    await p.begin();
    is(kinds(), ["pins/one had 1 0", "pins/two had 3 0"], "on again");
    ok(number() === mine, "another number, though nothing was deleted");
    await w.ask({ do: "add", who: "c3".repeat(16), all: [[0, "pins", "one", "v1", "begun", 0, 1, ...WHERE]] });

    net.down = true;
    const says = await p.forget().then(
      () => "fine",
      () => "no",
    );
    ok(says === "no" && store[SAID] === "no" && number() === mine, "deleting without internet says", says);
    net.down = false;
    /* something is still on its way when they delete */
    await p.begin();
    p.tried("path", "snow");
    const way = p.flush();
    await p.forget();
    await way;
    ok(w.rows().length === 1 && w.rows()[0].who === "c3".repeat(16), "after deleting there is", w.rows());
    ok(store[SAID] === "no" && !number(), "after deleting the device keeps", store);
    await p.forget();
    await p.begin();
    ok(number() && number() !== mine, "the same number after deleting");
    is(kinds().slice(1), ["pins/one had 1 0", "pins/two had 3 0"], "a new yes after deleting");
  }

  /* ---------- a level that changed, a lot at once, a broken storage ---------- */
  {
    const { w, sent, page, kinds } = await world(),
      store = storage(),
      p = page(store);
    await p.begin();
    p.tried("pins", "one");
    p.tried("pins", "one");
    const kept = JSON.parse(store["level-results-kept"]);
    kept.t["pins/one"][0] = "v0";
    store.setItem("level-results-kept", JSON.stringify(kept));
    p.tried("pins", "one");
    p.save("pins", done({ one: 3 }));
    await p.flush();
    ok(kinds().includes("pins/one solved 3 1"), "counts the tries at what the level was before", kinds());
    const { who } = kept,
      q = Array.from({ length: 450 }, (_, i) => [Date.now(), "pins", "two", "v2", "lost", 0, i + 1, ...WHERE]);
    store.setItem("level-results-kept", JSON.stringify({ who, t: {}, q, had: 1 }));
    sent.length = 0;
    await p.flush();
    ok(sent[0].all.length === 200, "sends at once", sent[0].all.length);
    await p.flush();
    await p.flush();
    ok(w.rows().filter((r) => r.level === "two").length === 450, "a lot at once is not all there");
    for (const odd of ["", "7", "[]", "{", "null"]) {
      store.setItem("level-results-kept", odd);
      const r = page(store);
      r.tried("pins", "one");
      r.save("pins", done({ one: 1 }));
      await r.flush();
    }
  }
};
