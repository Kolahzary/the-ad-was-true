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
    "pull-the-pin": { save: "pullpin", changed: [], levels: [["door", "d1"], ["dam", "d2"]] },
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
  /* ---------- hearts ---------- */
  {
    const { w, sent, net, page } = await world(),
      likes = () => w.rows("likes").map((r) => `${r.game} ${r.heart} ${r.place} ${r.lang}`).join(), // prettier-ignore
      heart = (all) => void (store["liked-games"] = JSON.stringify(all)),
      store = storage({ [SAID]: "no" });
    heart({ pins: 1, town: -1 });
    await page(store).flush();
    ok(!sent.length, "switched off it tells of hearts", sent);
    /* without internet, or before the Worker knows hearts: later */
    store[SAID] = "yes";
    net.down = true;
    await page(store).flush();
    net.down = false;
    net.status = 400;
    await page(store).flush();
    ok(!w.rows("likes").length, "hearts arrived without internet");
    net.status = 0;
    await page(store).flush();
    ok(likes() === "pins 1 telegram en,town -1 telegram en", "the hearts that arrive are", likes());
    const n = sent.length;
    await page(store).flush();
    ok(sent.length === n, "tells of the same hearts twice", sent.at(-1));
    heart({ pins: -1, odd: 7 });
    await page(store).flush();
    ok(likes() === "pins -1 telegram en", "after changing their mind the hearts are", likes());
    await page(store).forget();
    ok(!w.rows("likes").length, "deleting leaves hearts", likes());
    ok(store["liked-games"], "deleting what was sent takes the hearts from the start page");
    /* switched on again: with a new number, and with the hearts that are there */
    await page(store).begin();
    ok(likes() === "pins -1 telegram en", "switched on again the hearts are", likes());
    ok(!Object.keys(collect(store)).length, "hearts travel in a progress code", collect(store));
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

  /* ---------- how a level was played: one that was lost and one for each number of stars ---------- */
  {
    const { w, sent, net, page } = await world(),
      store = storage(),
      way = (id, stars, tries = 1) => `try=${id}&pulls=a.12&end=90&stars=${stars}&tries=${tries}&hints=0&rules=0123abc`,
      kept = () => w.rows("ways").map((r) => `${r.level} ${r.stars}`).sort(); // prettier-ignore
    let p = page(store);
    p.way("pull-the-pin", "door", way("door", 3));
    p.tried("pull-the-pin", "door");
    p.way("pull-the-pin", "dam", way("dam", 3));
    p.way("pins", "one", way("door", 3));
    ok(!JSON.parse(store["level-results-kept"]).w.length, "tells of another level than the one that is played");
    p.way("pull-the-pin", "door", way("door", 0));
    p.tried("pull-the-pin", "door");
    p.way("pull-the-pin", "door", way("door", 0, 2));
    p.way("pull-the-pin", "door", way("door", 2, 2));
    /* no internet: it waits, also on the next page */
    net.down = true;
    await p.flush();
    net.down = false;
    p = page(store);
    p.tried("pull-the-pin", "door");
    p.way("pull-the-pin", "door", way("door", 2, 3));
    p.way("pull-the-pin", "door", way("door", 3, 3));
    await p.flush();
    is(kept(), ["door 0", "door 2", "door 3"], "played five times");
    is([...w.rows("ways")].map((r) => /tries=(\d+)/.exec(r.way)[1]).sort(), ["1", "2", "3"], "the first of each");
    ok(w.rows("ways")[0].who === w.rows()[0].who, "another number than the results", w.rows("ways"));
    const n = sent.length;
    p.way("pull-the-pin", "door", way("door", 3, 4));
    await p.flush();
    ok(sent.length === n, "sends the same stars again", sent.slice(n));
    /* a level that has changed is another one */
    const s = JSON.parse(store["level-results-kept"]);
    s.t["pull-the-pin/door"][0] = "d0";
    store.setItem("level-results-kept", JSON.stringify(s));
    p.tried("pull-the-pin", "door");
    p.way("pull-the-pin", "door", way("door", 3, 5));
    ok(JSON.parse(store["level-results-kept"]).w.length === 1, "a changed level says nothing new");
    /* off: nothing, not even what waits. And all of it can be deleted */
    store.setItem(SAID, "no");
    const m = sent.length;
    p.way("pull-the-pin", "door", way("door", 1, 6));
    await p.flush();
    ok(sent.length === m, "switched off it sends how a level was played", sent.slice(m));
    await p.forget();
    ok(!w.rows("ways").length, "after deleting there is", kept());
    /* many: eight in one go */
    store.setItem(SAID, "yes");
    const many = Array.from({ length: 20 }, (_, i) => [net.at, "pull-the-pin", "dam", "d2", way("dam", 3, i + 1)]);
    store.setItem("level-results-kept", JSON.stringify({ who: "e".repeat(32), t: {}, q: [], w: many, had: 1 }));
    sent.length = 0;
    await page(store).flush();
    is(
      sent.map((q) => q.all.length),
      [8, 8, 4],
      "twenty at once",
    );
    /* somebody who comes from the version before, which knew nothing of it */
    store.setItem("level-results-kept", JSON.stringify({ who: "f".repeat(32), t: { "pull-the-pin/door": ["d1", 3, 3, 0] }, q: [], had: 1 })); // prettier-ignore
    const old = page(store);
    old.tried("pull-the-pin", "door");
    old.way("pull-the-pin", "door", way("door", 3, 4));
    await old.flush();
    ok(
      w.rows("ways").some((r) => r.who === "f".repeat(32)),
      "nothing from somebody who was there before",
      kept(),
    );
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
