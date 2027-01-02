// The Worker with a real SQLite table, without Cloudflare: what it takes and refuses, that nothing counts twice, that it keeps no more
// than README.md says, and that it deletes and never gives anything out. Part of shared/test.mjs, with what the pages do (shared/results.test.mjs).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { make } from "./here.mjs";
import { show } from "./show.mjs";
import { ways } from "./ways.mjs";
import { allLevels } from "../tools/results.mjs";

const W = ["web", "2026-12-30", ""],
  read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"),
  who = "a1".repeat(16),
  other = "b2".repeat(16),
  LEVELS = {
    pins: { save: "pins", changed: [], levels: [["one", "v1"], ["two", "v2"]] }, // prettier-ignore
    town: { save: "town", changed: [], levels: [["one", "w1"]] },
  },
  levels = JSON.stringify(LEVELS),
  one = [0, "pins", "one", "v1", "solved", 2, 4, "web", "2026-12-30", ""],
  now = () => Math.floor(Date.now() / 1000);

export const testWorker = async (check) => {
  {
    const w = await make({ levels }),
      add = async (all, from = who) => (await w.ask({ do: "add", who: from, all })).status;
    check((await add([one])) === 200, "refuses a result");
    const [row] = w.rows();
    check(Object.keys(row).join() === "who,at,game,level,version,what,stars,try,place,games,app,lang", "keeps", row);
    check(
      row.who === who && row.level === "one" && row.what === "solved" && row.stars === 2 && row.try === 4,
      "keeps",
      row,
    );
    check(Math.abs(row.at - now()) < 5, "the time is", row.at);
    /* the answer got lost, and the page sends it once more, a minute later */
    await add([[60, ...one.slice(1)]]);
    check(w.rows().length === 1 && w.rows()[0].at === row.at, "the same result counts twice", w.rows());
    await add([
      [30, "pins", "two", "v2", "begun", 0, 1, ...W],
      [20, "pins", "two", "v2", "lost", 0, 1, ...W],
      [10, "pins", "two", "v2", "solved", 1, 2, ...W],
      [5, "pins", "two", "v2", "solved", 3, 5, ...W],
      [0, "town", "one", "w1", "had", 3, 0, ...W],
    ]);
    await add([one], other);
    check(w.rows().length === 7, "of 7 results it keeps", w.rows().length);
    const [begun, lost] = ["begun", "lost"].map((k) => w.rows().find((r) => r.what === k));
    check(lost.at - begun.at === 10, "forgets how long ago it was", begun, lost);
    check(w.rows("days")[0].n >= 7, "does not count what comes on a day");

    /* levels nobody knows, or as they were before: the others in the same letter count */
    await add([
      [0, "pins", "three", "v1", "begun", 0, 1, ...W],
      [0, "pins", "one", "v0", "begun", 0, 1, ...W],
      [0, "nope", "one", "v1", "begun", 0, 1, ...W],
      [0, "pins", "one", "v1", "begun", 0, 1, ...W],
    ]);
    check(w.rows().length === 8, "takes levels that are not there", w.rows());
    check(
      (await add([[0, "nope", "one", "v1", "begun", 0, 1, ...W]])) === 200,
      "a level from another version is a fault",
    );

    /* deleting: everything with this number, and nothing else */
    const r = await w.ask({ do: "delete", who });
    check(r.status === 200 && (await r.text()) === '{"deleted":true}', "deleting says", r.status);
    check(w.rows().length === 1 && w.rows()[0].who === other, "after deleting there is", w.rows());
    check((await w.ask({ do: "delete", who })).status === 200, "deleting twice is a fault");
    check(!read("worker.ts").match(/SELECT[^`"]*\bFROM results/), "the Worker reads results");
  }
  /* the language: older versions don't say it, and a newer one next to them does */
  {
    const w = await make({ levels }),
      r = await w.ask({
        do: "add",
        who,
        all: [
          [0, "town", "one", "w1", "begun", 0, 1, ...W, "fa"],
          [0, "town", "one", "w1", "lost", 0, 1, ...W],
        ],
      });
    check(r.status === 200, "refuses a language");
    check(
      w
        .rows()
        .map((r) => `${r.what} ${r.lang}`)
        .sort()
        .join() === "begun fa,lost ",
      "the languages are",
      w.rows(),
    );
    check(
      show(
        [
          { ...w.rows()[0], lang: "tr" },
          { ...w.rows()[0], who: other, lang: "tr" },
          { ...w.rows()[0], who: "c", lang: "fa" },
        ],
        LEVELS,
      ).includes("  languages: tr 2, fa 1"),
      "shows no languages",
    );
    /* the table that is online gets the same column as a new one */
    w.db.exec("ALTER TABLE results DROP COLUMN lang");
    w.db.exec(read("language.sql"));
    check(
      w.rows().every((r) => r.lang === ""),
      "an old table",
      w.rows()[0],
    );
    await w.ask({ do: "add", who: other, all: [[...one, "tr"]] });
    check(
      w.rows().some((r) => r.lang === "tr"),
      "an old table doesn't take the language",
      w.rows(),
    );
  }
  /* nothing else gets in, and nothing at all comes out */
  {
    const w = await make({ levels }),
      good = { do: "add", who, all: [one] },
      but = (i, v) => ({ all: [one.map((x, k) => (k === i ? v : x))] });
    for (const no of [
      { do: "list" },
      { do: "read" },
      { do: undefined },
      { who: "a1" },
      { who: `${who}0` },
      { who: who.toUpperCase() },
      { who: "%".repeat(32) },
      { who: undefined },
      { do: "delete", who: "" },
      { do: "delete", who: "%" },
      { all: [] },
      { all: "x" },
      { all: [one, null] },
      { all: [[...one, "more"]] },
      { all: [[...one, ""]] },
      { all: [[...one, "FA"]] },
      { all: [[...one, 7]] },
      { all: [[...one, null]] },
      { all: [[...one, "tr", "more"]] },
      { all: Array(201).fill(one) },
      but(0, -1),
      but(0, 1e9),
      but(0, "0"),
      but(1, 7),
      but(2, "x".repeat(60)),
      but(3, null),
      but(4, "won"),
      but(4, "begun"),
      but(4, "had"),
      but(5, 0),
      but(5, 4),
      but(5, 1.5),
      but(6, 0),
      but(6, "4"),
      but(7, "tv"),
      but(7, undefined),
      but(8, ""),
      but(8, "Pixel 9 (de)"),
      but(8, "2026-12-30T10:11"),
      but(9, "1.18"),
      but(7, "app"),
    ]) {
      const { status } = await w.ask({ ...good, ...no });
      check(status === 400, "takes", JSON.stringify(no).slice(0, 90), status);
    }
    for (const body of ["", "hello", "null", "7", "[]"])
      check((await w.ask(body)).status === 400, "takes", JSON.stringify(body));
    check((await w.ask("x".repeat(40_001))).status === 413, "reads something huge");
    check((await w.ask(good, { "content-length": null })).status === 413, "takes a body of unknown length");
    for (const origin of ["https://elsewhere.test", "https://site.test.elsewhere.test", "null", null])
      check((await w.ask(good, { origin })).status === 403, "takes something from", origin);
    for (const [path, method] of [
      ["/", "GET"],
      ["/", "DELETE"],
      ["/results", "POST"],
      [`/?who=${who}`, "GET"],
    ])
      check((await w.fetch(`https://r.test${path}`, { method })).status === 404, method, path, "does something");
    check((await w.fetch("http://r.test/", { method: "POST" })).status === 403, "answers without https");
    check(!w.rows().length && !w.asked(), "kept something strange, or asked the website for it", w.rows());
    const r = await w.ask(good);
    check(r.headers.get("access-control-allow-origin") === "https://site.test", "lets another website read it");
    check((await r.text()) === '{"taken":1}', "says more than it has to");
    w.db.exec("DELETE FROM results");
    /* the app is no website, so it names none. It can only speak for itself */
    const inApp = [...one.slice(0, 7), "app", "1.19", "1.18"],
      from = (all) => w.ask({ do: "add", who, all }, { origin: null });
    check((await from([inApp, one])).status === 403, "takes something from the website without its name");
    check((await from([inApp])).status === 200 && w.rows().length === 1, "takes nothing from the app", w.rows());
    check((await w.ask({ do: "delete", who }, { origin: null })).status === 200, "the app can't delete");
    check(!w.rows().length, "after deleting from the app there is", w.rows());
  }
  /* hearts: the last word counts, taking back leaves nothing, and deleting takes them along */
  {
    const w = await make({ levels }),
      say = async (all, from = who, head) => (await w.ask({ do: "likes", who: from, all }, head)).status,
      now_ = () => w.rows("likes").map((r) => `${r.who.slice(0, 2)} ${r.game} ${r.heart} ${r.place} ${r.lang}`).join(); // prettier-ignore
    check((await say([["pins", 1, "web", "en"], ["town", -1, "web", "fa"]])) === 200, "refuses a heart"); // prettier-ignore
    await say([["pins", -1, "telegram", "tr"]], other);
    check(now_() === "a1 pins 1 web en,a1 town -1 web fa,b2 pins -1 telegram tr", "the hearts are", now_());
    check(Math.abs(w.rows("likes")[0].at - now()) < 5, "a heart came at", w.rows("likes")[0].at);
    await say([["pins", -1, "web", "en"], ["town", 0, "web", "en"]]); // prettier-ignore
    check(now_() === "a1 pins -1 web en,b2 pins -1 telegram tr", "after changing their mind", now_());
    /* One week at the court has no levels, and can be liked all the same */
    check((await say([["one-week-at-the-court", 1, "web", "en"]])) === 200 && !w.asked(), "a game without levels");
    for (const no of [
      [],
      ["pins"],
      ["pins", 2, "web", "en"],
      ["pins", "1", "web", "en"],
      ["pins", 1, "tv", "en"],
      ["pins", 1, "web", "EN"],
      ["pins", 1, "web", null],
      ["pins", 1, "web", "en", 1],
      ["../pins", 1, "web", "en"],
      ["Pins", 1, "web", "en"],
      ["x".repeat(41), 1, "web", "en"],
      [7, 1, "web", "en"],
    ])
      check((await say([no])) === 400, "takes the heart", JSON.stringify(no));
    check((await say(Array(101).fill(["pins", 1, "web", "en"]))) === 400, "takes 101 hearts at once");
    check((await say([["pins", 1, "web", "en"]], who, { origin: null })) === 403, "a heart from nowhere");
    check((await say([["pins", 1, "app", "en"]], who, { origin: null })) === 200, "takes no heart from the app");
    check(!read("worker.ts").match(/SELECT[^`"]*\bFROM likes/), "the Worker reads hearts");
    const text = show([], LEVELS, { likes: w.rows("likes") }).join("\n");
    check(
      text.includes("pins                         1     1") &&
        text.includes("a1a1a1, played 0 games, web, en") &&
        text.includes("hearts: one-week-at-the-court, pins"),
      "shows the hearts as",
      text,
    );
    check((await w.ask({ do: "delete", who })).status === 200, "deleting hearts");
    check(now_() === "b2 pins -1 telegram tr", "after deleting there are the hearts", now_());
    w.db.exec("UPDATE days SET n = 25000");
    check((await say([["town", 1, "web", "en"]])) === 507 && !now_().includes("town"), "no limit a day for hearts");
  }
  /* new levels need nothing here */
  {
    let list = levels;
    const w = await make({ levels: () => list }),
      say = async (id) => (await w.ask({ do: "add", who, all: [[0, "pins", id, "v1", "begun", 0, 1, ...W]] })).status,
      { now: real } = Date;
    try {
      await say("one");
      await say("one");
      check(w.asked() === 1, "asks for the levels every time", w.asked());
      list = levels.replace('"two"', '"new"').replace('"v2"', '"v1"');
      await say("new");
      check(w.asked() === 1 && w.rows().length === 1, "somebody can make it ask the website all the time");
      Date.now = () => real() + 301_000;
      await say("new");
      check(w.asked() === 2 && w.rows().length === 2, "a new level is not known after five minutes", w.rows());
      list = null;
      Date.now = () => real() + 2 * 3600_000;
      check((await say("one")) === 200, "forgets the levels when the website is away");
      const lost = await make({ levels: null });
      check((await lost.ask({ do: "add", who, all: [one] })).status === 503, "takes anything without a list");
      check((await lost.ask({ do: "delete", who })).status === 200, "can't delete without the list of levels");
    } finally {
      Date.now = real;
    }
  }
  /* limits */
  {
    const w = await make({ levels });
    w.db.exec(`INSERT INTO days VALUES ('${new Date().toISOString().slice(0, 10)}', 24999)`);
    check((await w.ask({ do: "add", who, all: [one] })).status === 200, "full too early");
    check(
      (await w.ask({ do: "add", who: other, all: [one] })).status === 507 && w.rows().length === 1,
      "no limit for a day",
    );
    w.db.exec("UPDATE days SET day = '2020-01-01'");
    check((await w.ask({ do: "add", who: other, all: [one] })).status === 200, "still full on the next day");
    const large = await make({ levels, size: 300_000_001 });
    check((await large.ask({ do: "add", who, all: [one] })).status === 507, "a full table takes more");
    check((await large.ask({ do: "delete", who })).status === 200, "a full table deletes nothing");
    const fast = await make({ levels, env: { LIMIT: { limit: async () => ({ success: false }) } } });
    check((await fast.ask({ do: "add", who, all: [one] })).status === 429, "no limit for asking");
    const down = await make({
        levels,
        env: {
          DB: {
            prepare: () => {
              throw new Error("over the limit");
            },
          },
        },
      }),
      r = await down.ask({ do: "add", who, all: [one] });
    check(r.status === 503 && !(await r.text()).includes("limit"), "a broken table gives", r.status);
  }
  /* ---------- how a level was played: only what a game writes, a few of each, and deleted with the rest ---------- */
  {
    /* the levels as the games have them come from a build. A fresh copy of the repo has none yet */
    for (const game of ["pull-the-pin", "save-the-dog"]) {
      const cwd = new URL(`../games/${game}`, import.meta.url).pathname;
      if (!existsSync(`${cwd}/src/levels.gen.json`))
        execFileSync(process.execPath, ["build.mjs"], { cwd, env: { ...process.env, PWD: cwd } });
    }
    const versions = await allLevels(),
      real = JSON.stringify(versions),
      v = (game, id) => versions[game].levels.find(([k]) => k === id)[1],
      gen = JSON.parse(read("../games/pull-the-pin/src/levels.gen.json")).levels["the-door"],
      ours = gen.solution.map((id, i) => `${id}.${i * 200 + 12}`).join("_"),
      door = (stars, pulls = ours, tries = 1) =>
        `try=the-door&pulls=${pulls}&end=900&stars=${stars}&tries=${tries}&hints=0&rules=0123abc`,
      dog = `dog=first-line&lines=0.100.200.110.210_60.5.5.6.6&end=700&stars=2&tries=3&hint=0&cheap=0&rules=0123abc`,
      pin = (text) => ["pull-the-pin", "the-door", v("pull-the-pin", "the-door"), text],
      w = await make({ levels: real }),
      send = async (all, from = who) => (await w.ask({ do: "ways", who: from, all })).status,
      kept = () => w.rows("ways").map((r) => `${r.level} ${r.stars}`);
    const [firstDog] = versions["save-the-dog"].levels[0],
      aDog = ["save-the-dog", firstDog, v("save-the-dog", firstDog), dog.replace("first-line", firstDog)];
    check((await send([pin(door(3)), pin(door(0)), aDog])) === 200 && kept().length === 3, "of three ways", kept());
    check(
      Object.keys(w.rows("ways")[0]).join() === "game,level,version,stars,who,way" && !w.rows().length,
      "keeps",
      w.rows("ways"),
    );
    await send([pin(door(3)), pin(door(3, "b.1"))]);
    check(kept().length === 3, "one device gives the same stars twice", kept());
    for (const [what, all] of [
      ["another game", [["king-on-the-wall", "greens", "x", door(3)]]],
      ["another level", [["pull-the-pin", "the-floor", v("pull-the-pin", "the-floor"), door(3)]]],
      ["four stars", [pin(door(4))]],
      ["no pins", [pin(door(3, ""))]],
      ["words", [pin(`${door(3)}&say=hello`)]],
      ["words in a pin", [pin(door(3, "hello world.1"))]],
      ["something long", [pin(door(3, Array(400).fill("a.12345678").join("_")))]],
      ["a line of one number", [[...aDog.slice(0, 3), aDog[3].replace("0.100.200.110.210", "0.1")]]],
      ["a dog in Pull the pin", [pin(aDog[3])]],
      ["nine at once", Array(9).fill(pin(door(3)))],
      ["something else", [[...pin(door(3)), 1]]],
      ["nothing", []],
    ])
      check((await send(all, other)) === 400, "takes", what);
    check((await send([["pull-the-pin", "the-door", "old", door(3)]], other)) === 200, "an older level is a fault");
    check(kept().length === 3, "takes something strange", kept());
    /* what a pattern has to look at for long, it must not */
    const began = performance.now();
    await send([pin(door(3, `${"a.1_".repeat(990)}!`))], other);
    await send([[...aDog.slice(0, 3), `dog=${firstDog}&lines=${"1.1.1_".repeat(660)}!`]], other);
    check(performance.now() - began < 500, "looks at a strange way for", performance.now() - began);

    /* ten of each are enough. The others still get in */
    for (let i = 0; i < 14; i++) await send([pin(door(1)), pin(door(3))], `${i}`.padStart(32, "c"));
    check(kept().filter((k) => k === "the-door 1").length === 10, "of 14 with one star it keeps", kept());
    check(kept().filter((k) => k === "the-door 3").length === 10, "of 15 with three stars it keeps", kept());
    check((await send([pin(door(2))], other)) === 200 && kept().includes("the-door 2"), "is full for two stars too");

    const text = (await ways(w.rows("ways"), versions)).join("\n");
    check(text.includes("(the-door)") && text.includes(", our way, tries 1  https://"), "ways.mjs says", text);
    check(!text.includes("made them up"), "ways.mjs doubts a real one", text);
    const [strange] = w.rows("ways").filter((r) => r.level === "the-door");
    const doubt = (await ways([{ ...strange, way: door(3, "nopin.5") }], versions)).join("\n");
    check(doubt.includes("1 could not be played") && !doubt.includes("https"), "ways.mjs believes", doubt);
    await w.ask({ do: "delete", who });
    check(!w.rows("ways").some((r) => r.who === who) && kept().length === 20, "deleting leaves", kept().length);

    const today = await make({ levels: real });
    today.db.exec(`INSERT INTO days VALUES ('${new Date().toISOString().slice(0, 10)}', 25000)`);
    const no = await today.ask({ do: "ways", who, all: [pin(door(3))] });
    check(no.status === 507 && !today.rows("ways").length, "a full day takes ways", no.status);
  }
  /* results stay, however old they are. Only the counts of earlier days go */
  {
    const w = await make({ levels });
    w.db.exec(
      `INSERT INTO results VALUES ('old', ${now() - 900 * 86400}, 'pins', 'one', 'v1', 'begun', 0, 1, 'web', '2026-12-30', '', ''); INSERT INTO days VALUES ('2020-01-01', 1)`,
    );
    await w.ask({ do: "add", who, all: [one] });
    check(w.rows().length === 2 && w.rows("days").length === 1, "a day later there is", w.rows(), w.rows("days"));
  }
  /* what README.md and wrangler.jsonc promise */
  {
    const set = read("wrangler.jsonc");
    check(/"observability": \{ "enabled": false \}/.test(set), "logs are on");
    check(!set.includes("crons"), "something is deleted by itself");
    /* a table of its own: with the numbers of another one here, the two could be brought together */
    const id = (f) => read(f).match(/"database_id": "([^"]+)"/)[1];
    for (const f of ["../devices/wrangler.jsonc", "../telegram/wrangler.jsonc", "../tries/wrangler.jsonc"])
      check(id("wrangler.jsonc") !== id(f), "shares its table with", f);
  }
  /* what show.mjs makes of it */
  {
    const T = 1_800_000_000,
      rows = [],
      add = (p, at, level, what, stars, n) =>
        rows.push({ who: `p${p}`, at: T + at, game: "pins", level, version: level === "one" ? "v1" : "v2", what, stars, try: n, place: p < 5 ? "app" : "web", games: p < 3 ? "1.19" : "2027-01-01", app: p < 5 ? "1.18" : "" }); // prettier-ignore
    /* forty people: all solve the first one, on the 1st, 2nd, 3rd ... try, ten of them with three stars; ten go on, and two of those come back */
    for (let p = 0; p < 40; p++) {
      add(p, 0, "one", "begun", 0, 1);
      add(p, 60, "one", "solved", p < 10 ? 3 : 1, 1 + (p % 5));
      if (p < 10) add(p, 120, "two", "begun", 0, 1);
      if (p < 2) add(p, 90000, "two", "lost", 0, 1);
    }
    /* one had it before, and got better later: their tries say nothing */
    add(40, 0, "one", "had", 1, 0);
    add(40, 50, "one", "solved", 3, 99);
    rows.push({
      who: "p1",
      at: T,
      game: "town",
      level: "one",
      version: "old",
      what: "begun",
      stars: 0,
      try: 1,
      place: "app",
      games: "1.18",
      app: "1.18",
    });
    const text = show(rows, LEVELS, { now: T + 30 * 86400 }).join("\n"),
      has = (t) => check(text.replace(/ +/g, " ").includes(t), "show.mjs doesn't say", t, text);
    has("41 people");
    has("1 one 41 41 100% 27% 3\n");
    has("2 two 10 0 0% - - too few to say");
    has("76% of those who solved 1 (one) never tried 2 (two)");
    has("pins: 41 people, also town 2%");
    has("town: 1 person, too few to say");
    has("(1 results are about older levels)");
    has("Of 41 who came for the first time more than a week ago, 2 came back on another day (5%)");
    has("2 pins, level 2 (two), lost");
    const soon = show(rows, LEVELS, { now: T + 86400 }).join("\n");
    for (const t of [
      "Devices in the last 7 days: 41",
      "  website: 36\n    36 built on",
      "  app: 5\n    3 games 1.19, app 1.18\n",
    ])
      check(soon.includes(t), "show.mjs doesn't say", t, soon);
    check(!text.includes("The table has"), "makes up how large the table is");
    const large = (size) => show(rows, LEVELS, { size }).join("\n");
    check(large(12_000_000).includes("The table has 12 of 300 MB.\n"), "show.mjs doesn't say how large the table is");
    check(large(300_000_001).includes("IT IS FULL"), "show.mjs doesn't say that the table is full");
    check(read("worker.ts").includes("FULL = 300_000_000"), "worker.ts and show.mjs don't mean the same by full");
    check(text.includes("Devices in the last 7 days: 0"), "counts devices of last month");
    check(!/p\d/.test(text), "show.mjs prints numbers of people");
  }
};
