// The Worker on this computer, with a real SQLite table and without Cloudflare, for the tests.
import { build } from "../games/pull-the-pin/node_modules/esbuild/lib/main.js";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

let code = null,
  copies = 0;
/** One Worker with an empty table. levels: what the website says there is, as text, or a function. site: who may ask. size: how large the table says it is. */
export const make = async ({ levels, site = "https://site.test", size = 0, env: more = {} }) => {
  code ??= (
    await build({
      entryPoints: [new URL("worker.ts", import.meta.url).pathname],
      bundle: true,
      format: "esm",
      write: false,
    })
  ).outputFiles[0].text;
  /* a copy of its own for each: a Worker remembers the levels */
  const own = `const fetch = globalThis.levelsFor[${++copies}];\n${code}`;
  let asked = 0;
  (globalThis.levelsFor ??= {})[copies] = async (url) => {
    asked++;
    const text = typeof levels === "function" ? levels(url) : levels;
    return new Response(text ?? "gone", { status: text === null ? 404 : 200 });
  };
  const all = await import(`data:text/javascript;base64,${Buffer.from(own).toString("base64")}`);
  /* Cloudflare doesn't start a Worker that gives out anything else */
  if (Object.keys(all).join() !== "default") throw new Error(`worker.ts exports ${Object.keys(all)}`);
  const w = all.default,
    db = new DatabaseSync(":memory:"),
    statement = (sql, values = []) => {
      const run = () => ({ results: db.prepare(sql).all(...values), meta: { size_after: size } });
      return { bind: (...v) => statement(sql, v), run: async () => run(), now: run };
    };
  db.exec(readFileSync(new URL("table.sql", import.meta.url), "utf8"));
  const env = {
    DB: {
      prepare: (sql) => statement(sql),
      batch: async (list) => {
        db.exec("BEGIN");
        try {
          const got = list.map((s) => s.now());
          db.exec("COMMIT");
          return got;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      },
    },
    LIMIT: { limit: async () => ({ success: true }) },
    SITE: site,
    LEVELS: "https://site.test/levels.json",
    ...more,
  };
  const fetch = (url, o) => w.fetch(new Request(url, o), env);
  return {
    db,
    fetch,
    /** How often it asked the website for the levels. */
    asked: () => asked,
    /** q: an object, or a text as it is. */
    ask: (q, head = {}) => {
      const body = typeof q === "string" ? q : JSON.stringify(q),
        headers = { "content-length": `${Buffer.byteLength(body)}`, origin: site, ...head };
      for (const k of Object.keys(headers)) if (headers[k] === null) delete headers[k];
      return fetch("https://r.test/", { method: "POST", body, headers });
    },
    rows: (table = "results") => db.prepare(`SELECT * FROM ${table}`).all(),
  };
};
