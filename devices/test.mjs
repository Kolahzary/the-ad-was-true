// The Worker with a real SQLite table, without Cloudflare: what it takes, that nothing gets lost when two devices write at once, and
// that it keeps no more than README.md says. Part of shared/test.mjs, with what the devices do with it (shared/devices.test.mjs).
import { readFileSync } from "node:fs";
import { make } from "./here.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"),
  number = "a1".repeat(16),
  secret = "b2".repeat(32),
  data = "x".repeat(40),
  day = () => new Date().toISOString().slice(0, 10);

export const testWorker = async (check) => {
  {
    const w = await make(),
      say = async (q, more) => (await w.ask({ number, secret, ...q }, more)).json(),
      is = async (what, q, want) => {
        const got = await say(q);
        check(JSON.stringify(got) === JSON.stringify(want), what, "gives", got, "not", want);
      };
    await is("reading nothing", { do: "read", have: 0 }, { gone: true });
    await is("changing nothing", { do: "write", base: 1, data }, { gone: true });
    await is("a new entry", { do: "write", base: 0, data }, { version: 1 });
    await is("the same new entry again", { do: "write", base: 0, data: "y".repeat(40) }, { newer: true });
    await is("reading it", { do: "read", have: 0 }, { version: 1, data });
    await is("reading what one knows", { do: "read", have: 1 }, { version: 1 });
    await is("a change", { do: "write", base: 1, data: "z".repeat(40) }, { version: 2 });
    await is("a change that builds on an old one", { do: "write", base: 1, data }, { newer: true });
    await is("reading it later", { do: "read", have: 1 }, { version: 2, data: "z".repeat(40) });

    /* somebody with the number alone gets nothing, changes nothing and learns nothing */
    const wrong = { secret: "c3".repeat(32) };
    await is("reading with a wrong secret", { ...wrong, do: "read", have: 0 }, { gone: true });
    await is("changing with a wrong secret", { ...wrong, do: "write", base: 2, data }, { gone: true });
    await is("deleting with a wrong secret", { ...wrong, do: "delete" }, { gone: true });
    await is("reading what is still there", { do: "read", have: 2 }, { version: 2 });

    /* what is kept: nothing but this, and not the secret itself */
    const [row, second] = w.rows("entries");
    check(!second && Object.keys(row).join() === "number,hash,version,data,day", "keeps", row);
    check(row.day === day() && /^[0-9a-f]{64}$/.test(row.hash) && row.hash !== secret, "keeps the secret", row);

    await is("deleting", { do: "delete" }, { gone: true });
    await is("deleting again", { do: "delete" }, { gone: true });
    check(!w.rows("entries").length, "is still there");
    /* another device that was away must not bring it back */
    await is("a change after that", { do: "write", base: 2, data }, { gone: true });
    check(!w.rows("entries").length, "came back");
  }
  /* nothing else gets in */
  {
    const w = await make(),
      good = { do: "write", number, secret, base: 0, data };
    for (const no of [
      { do: "list" },
      { do: undefined },
      { number: "a1" },
      { number: `${number}0` },
      { number: number.toUpperCase() },
      { number: "%".repeat(32) },
      { number: [number] },
      { secret: "" },
      { secret: `${secret}\n` },
      { base: -1 },
      { base: 0.5 },
      { base: "0" },
      { base: undefined },
      { data: "" },
      { data: "<b>".repeat(20) },
      { data: 7 },
      { do: "read" },
    ]) {
      const { status } = await w.ask({ ...good, ...no });
      check(status === 400, "takes", JSON.stringify(no), status);
    }
    for (const body of ["", "hello", "null", "7", "[]"])
      check((await w.ask(body)).status === 400, "takes", JSON.stringify(body));
    check((await w.ask({ ...good, data: "x".repeat(100_001) })).status === 400, "takes an entry that is too long");
    check((await w.ask({ ...good, data: "x".repeat(200_000) })).status === 413, "reads something huge");
    check((await w.ask(good, { "content-length": "" })).status === 413, "takes a body of unknown length");
    check(!w.rows("entries").length, "kept something strange");
    check((await w.ask({ ...good, data: "x".repeat(100_000) })).status === 200, "refuses a long entry");

    const { fetch } = w,
      get = (path, o) => fetch(`https://d.test${path}`, o);
    for (const [path, method] of [
      ["/", "GET"],
      ["/", "DELETE"],
      ["/entries", "POST"],
    ])
      check((await get(path, { method })).status === 404, method, path, "does something");
    check((await fetch("http://d.test/", { method: "POST" })).status === 403, "answers without https");
  }
  /* from a browser only our own pages, and the app, which is no website */
  {
    const w = await make(),
      q = { do: "read", have: 0, number, secret };
    for (const [origin, want] of [
      ["https://site.test", 200],
      [null, 200],
      ["https://elsewhere.test", 403],
      ["https://site.test.elsewhere.test", 403],
      ["null", 403],
    ]) {
      const r = await w.ask(q, origin === null ? {} : { origin });
      check(r.status === want, "to", origin, "it says", r.status);
      check(r.headers.get("access-control-allow-origin") === "https://site.test", "lets another website read it");
    }
  }
  /* limits */
  {
    const one = (i) => ({ do: "write", number: i.toString(16).padStart(32, "0"), secret, base: 0, data }),
      w = await make();
    const all = [];
    for (let i = 0; i < 303; i++) all.push((await w.ask(one(i))).status);
    check(all.filter((s) => s === 200).length === 300 && all.at(-1) === 507, "new ones in a day", all.at(-1));
    check((await w.ask({ ...one(5), base: 1 })).status === 200, "a full day stops those who are here already");
    w.db.exec("UPDATE days SET day = '2020-01-01'");
    check((await w.ask(one(900))).status === 200, "still full on the next day");

    const large = await make({ size: 400_000_001 });
    check((await large.ask(one(1))).status === 507 && !large.rows("entries").length, "a full table takes new ones");
    const shut = { limit: async () => ({ success: false }) };
    const fast = await make({ env: { LIMIT: shut } });
    check((await fast.ask(one(1))).status === 429 && !fast.rows("entries").length, "no limit for asking");
    const many = await make({ env: { NEW: shut } });
    check((await many.ask(one(1))).status === 429 && !many.rows("entries").length, "no limit for new ones");
    check((await many.ask({ ...one(1), do: "read", have: 0 })).status === 200, "the limit for new ones stops reading");
    const down = await make({
        env: {
          DB: {
            prepare: () => {
              throw new Error("over the limit");
            },
          },
        },
      }),
      r = await down.ask(one(1));
    check(r.status === 503 && !(await r.text()).includes("limit"), "a broken table gives", r.status);
  }
  /* what nobody used for a year */
  {
    const w = await make();
    const old = (days) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
    for (const [i, days] of [0, 364, 367, 900].entries()) {
      await w.ask({ do: "write", number: `${i}`.repeat(32), secret, base: 0, data });
      w.db.exec(`UPDATE entries SET day = '${old(days)}' WHERE number = '${`${i}`.repeat(32)}'`);
    }
    w.db.exec(`INSERT INTO days VALUES ('${old(1)}', 9)`);
    await w.tidy();
    check(w.rows("entries").length === 2, "after a year there are still", w.rows("entries").length);
    check(w.rows("days").length === 1, "keeps the counts of old days", w.rows("days"));
  }
  /* what README.md and wrangler.jsonc promise */
  {
    const set = read("wrangler.jsonc");
    check(/"observability": \{ "enabled": false \}/.test(set), "logs are on");
    check(/"crons": \["/.test(set), "nothing is ever deleted by itself");
  }
};
