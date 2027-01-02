// Who hears about new levels, when, and never twice: with a website that changes, and weeks that pass in a moment.
import { tiles } from "../tools/lib.mjs";
import { HERE, SITE, telegram } from "./pretend.mjs";
import worker from "./worker.ts";

let bad = 0;
const check = (yes, ...t) => {
    if (!yes) (bad++, console.log("BAD", ...t));
  },
  list = tiles(),
  LOOK = "l00k".repeat(10),
  DAY = 86400e3,
  /** Noon on a day that is nobody's business. */
  START = Date.parse("2027-02-01T12:00:00Z"),
  /** What the website has: { game: { level: version } } */
  site = (all) =>
    JSON.stringify(
      Object.fromEntries(Object.entries(all).map(([g, l]) => [g, { save: g, changed: [], levels: Object.entries(l) }])),
    ),
  FIRST = {
    "pull-the-pin": { a: "1", b: "1" },
    "save-the-dog": { a: "1" },
    "king-on-the-wall": { a: "1", b: "1", c: "1" },
  },
  /** A new Telegram, and a website. now(all): it changes. */
  world = async (name, f) => {
    let live = site(FIRST),
      games = list;
    const tg = telegram({
      files: (path) =>
        path === "lib/levels.json" ? live : path === "previews/games.json" ? JSON.stringify(games) : null,
      limits: { LOOK },
    });
    const w = {
      tg,
      now: (all) => (live = typeof all === "string" ? all : site(all)),
      games: (some) => (games = some),
      /** What a page inside Telegram asks. */
      page: async (who, what, some, body = {}) => {
        const r = await worker.fetch(
          new Request(`${HERE}news`, {
            method: "POST",
            body: JSON.stringify({ data: await who.signed(), do: what, games: some, ...body }),
          }),
          tg.env,
        );
        check(r.headers.get("access-control-allow-origin") === new URL(SITE).origin, name, "a page can't read it");
        return r.status === 200 ? (await r.json()).on : r.status;
      },
      look: async (send) => {
        const r = await worker.fetch(
          new Request(`${HERE}look`, {
            method: "POST",
            headers: { authorization: `Bearer ${LOOK}` },
            body: JSON.stringify({ do: "news", send }),
          }),
          tg.env,
        );
        return r.json();
      },
      rows: () => tg.table.all("SELECT * FROM news ORDER BY who"),
      /** News that have been agreed to before, so that nothing waits. */
      begin: async () => {
        await tg.quarter(START);
        tg.table.db.exec("UPDATE rounds SET news = '[1]'");
      },
    };
    try {
      await f(w, tg.person());
    } catch (e) {
      check(false, name, e.stack.split("\n").slice(0, 4).join("\n"));
    }
    for (const p of new Set(tg.problems)) check(false, name, "Telegram refuses:", p);
    tg.end();
  },
  got = (who) => who.chat.filter((m) => m.bot && /^There is something new/.test(m.text)),
  MORE = { ...FIRST, "pull-the-pin": { a: "1", b: "2", c: "1", d: "1" }, "dig-to-the-fish": { a: "1" } };

await world("the switch", async ({ tg, page, rows }, ann) => {
  const bob = tg.person("Bob");
  check((await page(ann, "is", ["pull-the-pin"])) === false && !rows().length, "is alone switches it on");
  check((await page(ann, "on", ["pull-the-pin", "no-such-game", 7, "__proto__", "toString"])) === true, "on");
  const [row] = rows();
  check(rows().length === 1 && row.who === ann.id && row.games === '["pull-the-pin"]', "kept", rows());
  check(
    Object.keys(row).join() === "who,day,games,round,done" && !/Ann/.test(JSON.stringify(row)),
    "too much is kept",
    row,
  );
  check((await page(ann, "is", ["save-the-dog", "pull-the-pin"])) === true, "is, afterwards");
  check(rows()[0].games === '["pull-the-pin","save-the-dog"]', "a game that began later", rows());
  check((await page(ann, "is")) === true && rows()[0].games.length > 20, "is without games loses some");
  check((await page(bob, "is")) === false, "Bob has Ann's");
  check((await page(ann, "off")) === false && !rows().length, "off leaves", rows());
  check((await page(ann, "all")) === 400, "another word");
  check((await page(ann, "on", [], { data: "user=%7B%7D&hash=00" })) === 403, "false data");
  check((await page(ann, "on", [], { data: await ann.signed({ old: 90000 }) })) === 403, "old data");
  check((await page(ann, "on", "pull-the-pin")) === true && rows()[0].games === "[]", "no list");
  delete tg.env.WISHES;
  check((await page(ann, "is")) === 503, "without a table");
});
await world("in the chat", async ({ tg, rows, page }, ann) => {
  await ann.write("/start news");
  check(/^Shall I write to you/.test(ann.said()) && !rows().length, "asks", ann.said());
  await ann.tap("Yes, please!");
  check(/^Good!/.test(ann.said()) && ann.last().edited && rows().length === 1, "yes", ann.said());
  const play = ann.buttons().find((b) => b.text === "Play");
  check(play?.web_app.url === `${SITE}?tgWebAppStartParam=news`, "the page doesn't hear of it", play);
  await ann.tap("Switch it off");
  check(/^All right/.test(ann.said()) && !rows().length, "off", ann.said());
  await ann.tap("Switch it on again");
  check(rows().length === 1, "on again");
  /* "Stop messages" under anything we send ends this too, and switching it on ends that */
  await ann.press({ text: "Stop messages", callback_data: "stop" });
  check(!rows().length && tg.table.all("SELECT * FROM silent").length === 1, "Stop leaves it on");
  await page(ann, "on", []);
  check(rows().length === 1 && !tg.table.all("SELECT * FROM silent").length, "on and silent at once");
  tg.env.WISHES = undefined;
  await ann.write("/start news");
  await ann.tap("Yes, please!");
  check(/doesn't work just now/.test(ann.said()), "without a table", ann.said());
});

await world("from the first day on", async ({ tg, now, page, look, games }, ann) => {
  const [bob, cleo] = ["Bob", "Cleo"].map((n) => tg.person(n));
  await page(ann, "on", ["pull-the-pin"]);
  await page(bob, "on", ["save-the-dog"]);
  await tg.quarter(START);
  check(!got(ann).length && (await look()).state === "done", "what there is on the first day is news");
  now(MORE);
  await tg.quarter(START + 6 * DAY);
  check((await look()).state === "done", "looks again within a week");
  await tg.quarter(START + 7 * DAY - 6 * 3600e3 + 13 * 3600e3);
  check((await look()).state === "done", "at night");
  await tg.quarter(START + 7 * DAY);
  await tg.quarter(START + 7 * DAY + 9e5);
  let l = await look();
  check(l.state === "waits" && l.people === 2 && !got(ann).length, "the first one doesn't wait for us", l);
  check(
    /Pull the pin: 2 new levels, 1 level has changed\nDig to the fish: a new game/.test(l.message.text),
    "we see",
    l,
  );
  l = await look(true);
  check(l.state === "going" && !got(ann).length, "after our yes", l);
  await page(cleo, "on", ["pull-the-pin"]);
  /* the week counts from the clock of today here, so the next one is looked for from there */
  const later = Date.parse(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`);
  await tg.quarter(later);
  await tg.quarter(later);
  check(got(ann).length === 1 && got(bob).length === 1, "sent", got(ann).length, got(bob).length);
  check(!got(cleo).length, "somebody who came later hears about old things");
  check(
    got(ann)[0].text ===
      "There is something new!\n\nPull the pin: 2 new levels, 1 level has changed\nDig to the fish: a new game",
    "Ann reads",
    got(ann)[0].text,
  );
  check(got(bob)[0].text === "There is something new!\n\nDig to the fish: a new game", "Bob reads", got(bob)[0].text);
  check(
    ann
      .buttons()
      .map((b) => b.text)
      .join() === "Pull the pin,Dig to the fish,No more news",
    "under it",
    ann.buttons(),
  );
  check(ann.buttons()[0].web_app.url === `${SITE}pull-the-pin/index.html`, "opens", ann.buttons()[0]);
  check((await look()).state === "done", "it goes on for ever");
  /* the next one needs no yes, comes a week later, and only for whom there is something */
  now({ ...MORE, "save-the-dog": { a: "1", b: "1" } });
  await tg.quarter(later + 6 * DAY);
  check(got(bob).length === 1, "twice in a week");
  await tg.quarter(later + 8 * DAY);
  await tg.quarter(later + 8 * DAY + 9e5);
  check(
    got(bob).length === 2 && got(ann).length === 1 && !got(cleo).length,
    "the second",
    got(ann).length,
    got(bob).length,
  );
  check(/Save the dog: 1 new level$/.test(bob.said()), "one level", bob.said());
  await bob.tap("No more news");
  check(!tg.table.all(`SELECT * FROM news WHERE who = ${bob.id}`).length, "No more news leaves an entry");
  /* nothing new, half a website, or none: silence, and nothing of it is news when it is back */
  for (const bad of [undefined, "", "[]", "{}", "<html>", site({ "pull-the-pin": { a: "1" } })]) {
    now(bad ?? site({ ...MORE, "save-the-dog": { a: "1", b: "1" } }));
    await tg.quarter(later + 30 * DAY);
  }
  now({ ...MORE, "save-the-dog": { a: "1", b: "1" } });
  await tg.quarter(later + 40 * DAY);
  check(got(ann).length === 1 && !got(cleo).length, "a website that was away is news");
  /* the list of the games is not there yet: it waits, and nothing is lost */
  now({ ...MORE, "pull-the-pin": { ...MORE["pull-the-pin"], z: "1" } });
  games([]);
  await tg.quarter(later + 41 * DAY);
  check(got(ann).length === 1, "without names");
  games(list);
  await tg.quarter(later + 41 * DAY + 9e5);
  check(got(ann).length === 2 && got(cleo).length === 1, "with names again", got(ann).length, got(cleo).length);
});

await world("many, and things that go wrong", async ({ tg, now, begin, page, rows, look }) => {
  await begin();
  const all = Array.from({ length: 30 }, (_, i) => tg.person(`P${i}`)),
    send = tg.methods.sendMessage;
  for (const p of all) await page(p, "on", ["pull-the-pin"]);
  now(MORE);
  /* one has blocked the bot. Another gets a "not now" from Telegram, and for a third nobody answers */
  let calm = false,
    lost = false;
  tg.methods.sendMessage = (q) => {
    if (q.chat_id === all[3].id) throw tg.refused("Forbidden: bot was blocked by the user", 403);
    if (q.chat_id === all[7].id && !calm) throw tg.refused("Too Many Requests: retry after 5", 429);
    if (q.chat_id === all[20].id && !lost) {
      lost = true;
      send(q);
      throw new Error("the line is dead");
    }
    return send(q);
  };
  await tg.quarter(START + 8 * DAY);
  const first = all.filter((p) => got(p).length).length;
  check(first === 6, "stops when Telegram says not now", first);
  calm = true;
  for (let i = 1; i < 8; i++) {
    await tg.quarter(START + 8 * DAY + i * 9e5);
    const n = all.filter((p) => got(p).length).length;
    check(n <= first + 12 * i, "more than 12 in one go", n);
  }
  check(
    all.every((p, i) => got(p).length === (i === 3 ? 0 : 1)),
    "each once",
    all.map((p) => got(p).length).join(""),
  );
  check(rows().length === 29 && !rows().some((r) => r.who === all[3].id), "who blocks the bot stays", rows().length);
  check((await look()).state === "done", "it ends");
  tg.problems.splice(0);
});
/* a second run comes in between, just before the first one writes something down */
for (const moment of ["INSERT INTO rounds", "UPDATE news SET round"])
  await world(`two at once, ${moment}`, async ({ tg, now, begin, page }, ann) => {
    await begin();
    await page(ann, "on", ["pull-the-pin"]);
    now(MORE);
    const real = tg.env.WISHES;
    let between = 0;
    tg.env.WISHES = {
      batch: (all) => real.batch(all),
      prepare: (sql) => {
        if (!sql.trim().startsWith(moment)) return real.prepare(sql);
        return {
          bind: (...v) => ({
            first: async () => {
              if (!between++) await tg.quarter(START + 8 * DAY);
              return real
                .prepare(sql)
                .bind(...v)
                .first();
            },
          }),
        };
      },
    };
    await tg.quarter(START + 8 * DAY);
    check(between > 1, "nothing came in between");
    check(got(ann).length === 1, moment, "gets", got(ann).length);
    const rounds = tg.table.all("SELECT * FROM rounds").length;
    check(rounds === 2, moment, "rounds", rounds);
  });
/** What the page of this person says about finished games. */
const DONE = (done) => ({ done }),
  text = (who) => got(who).at(-1)?.text.split("\n").slice(2).join("\n");
await world("finished", async ({ tg, now, begin, page, rows }, ann) => {
  const [bob, cleo, dan, eve, fay, gil] = ["Bob", "Cleo", "Dan", "Eve", "Fay", "Gil"].map((n) => tg.person(n));
  await begin();
  await page(ann, "on", ["save-the-dog", "pull-the-pin"], DONE({ "pull-the-pin": 2 }));
  await page(bob, "on", ["pull-the-pin"]);
  check((await page(cleo, "is", ["pull-the-pin"], DONE({ "pull-the-pin": 2 }))) === false, "is switches it on");
  await page(dan, "on", ["pull-the-pin"], DONE({ "pull-the-pin": 2 }));
  await dan.write("/start");
  await dan.press({ text: "Stop messages", callback_data: "stop" });
  /* wins all of the new ones before the letter comes, and another one only begins them */
  await page(eve, "on", ["pull-the-pin"], DONE({ "pull-the-pin": 2 }));
  await page(fay, "on", ["pull-the-pin"], DONE({ "pull-the-pin": 2 }));
  /* an older page says nothing about it */
  await page(gil, "on", ["pull-the-pin"]);
  check(rows().length === 5 && !rows().some((r) => [cleo.id, dan.id].includes(r.who)), "kept of a no", rows());
  now({ ...FIRST, "pull-the-pin": { a: "1", b: "1", c: "1", d: "1" }, "save-the-dog": { a: "1", b: "1" } });
  await page(eve, "is", ["pull-the-pin"], DONE({ "pull-the-pin": 4 }));
  await page(fay, "is", ["pull-the-pin"], DONE({ "pull-the-pin": 0 }));
  await tg.quarter(START + 8 * DAY);
  check(
    text(ann) === "You had finished Pull the pin. It has 2 new levels for you!\nSave the dog: 1 new level",
    "who had finished reads",
    text(ann),
  );
  check(ann.buttons()[0].web_app.url === `${SITE}pull-the-pin/index.html`, "opens first", ann.buttons()[0]);
  for (const p of [bob, fay, gil]) check(text(p) === "Pull the pin: 2 new levels", p.name, "reads", text(p));
  check(!got(cleo).length && !got(dan).length, "writes to somebody who said no");
  check(!got(eve).length, "tells somebody what they have finished already", text(eve));
  await page(ann, "off");
  check(!rows().some((r) => r.who === ann.id), "off leaves something");
});
await world("it grows twice, and two devices", async ({ tg, now, begin, page, rows }, ann) => {
  const bob = tg.person("Bob"),
    kept = () => rows()[0].done;
  await begin();
  await page(ann, "on", ["pull-the-pin"], DONE({ "pull-the-pin": 2 }));
  /* the second device is behind: it knows the game, but not that it is finished */
  await page(ann, "is", ["pull-the-pin"]);
  await page(ann, "is", ["pull-the-pin"], DONE({ "pull-the-pin": 1, "no-such-game": 3, "save-the-dog": "x" }));
  check(kept() === '{"pull-the-pin":2}', "another device takes it away", kept());
  for (const odd of ["x", 7, [3], null, { "pull-the-pin": -1 }, { "pull-the-pin": 1.5 }, { constructor: 2 }])
    await page(ann, "is", [], DONE(odd));
  check(kept() === '{"pull-the-pin":2}', "nonsense is kept", kept());
  const pins = (n) => Object.fromEntries([..."abcdefgh"].slice(0, n).map((l) => [l, "1"]));
  now({ ...FIRST, "pull-the-pin": pins(4) });
  await page(bob, "on", ["pull-the-pin"], DONE({ "pull-the-pin": 4 }));
  await tg.quarter(START + 8 * DAY);
  check(/It has 2 new levels/.test(text(ann)) && !got(bob).length, "the first time", text(ann), text(bob));
  now({ ...FIRST, "pull-the-pin": pins(7) });
  await tg.quarter(START + 16 * DAY);
  await tg.quarter(START + 16 * DAY + 9e5);
  check(got(ann).length === 2 && /It has 5 new levels/.test(text(ann)), "both sets wait for Ann", text(ann));
  check(got(bob).length === 1 && /It has 3 new levels/.test(text(bob)), "for Bob only the newest", text(bob));
  /* nothing came, only a level has changed */
  now({ ...FIRST, "pull-the-pin": { ...pins(7), a: "2" } });
  await tg.quarter(START + 24 * DAY);
  await tg.quarter(START + 24 * DAY + 9e5);
  check(text(ann) === "Pull the pin: 1 level has changed", "a change is told as new levels", text(ann));
});
await world("a lot is new", async ({ tg, now, begin, page }, ann) => {
  await begin();
  await page(ann, "on", []);
  now(Object.fromEntries(list.map((g) => [g.game, { a: "9", n: "1" }])));
  await tg.quarter(START + 8 * DAY);
  const [m] = got(ann);
  check(/And \d+ more games$/.test(m?.text) && m.text.length < 700, "a long message", m?.text);
  check(
    ann.buttons().some((b) => b.text === "All games") && ann.buttons().length === 10,
    "buttons",
    ann.buttons().length,
  );
});

console.log(bad ? `${bad} problems` : "news are fine");
process.exitCode = bad ? 1 : 0;
