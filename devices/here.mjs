// The Worker on this computer, with a real SQLite table and without Cloudflare, for the tests.
import { build } from "../games/pull-the-pin/node_modules/esbuild/lib/main.js";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

let code = null;
const worker = async () => {
  code ??= (
    await build({
      entryPoints: [new URL("worker.ts", import.meta.url).pathname],
      bundle: true,
      format: "esm",
      write: false,
    })
  ).outputFiles[0].text;
  const all = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
  /* Cloudflare doesn't start a Worker that gives out anything else */
  if (Object.keys(all).join() !== "default") throw new Error(`worker.ts exports ${Object.keys(all)}`);
  return all.default;
};

/** One Worker with an empty table. site: who may ask, size: how large the table says it is, env: anything else instead. */
export const make = async ({ site = "https://site.test", size = 0, env: more = {} } = {}) => {
  const db = new DatabaseSync(":memory:"),
    w = await worker(),
    statement = (sql, values = []) => {
      const all = () => ({ results: db.prepare(sql).all(...values), meta: { size_after: size } });
      return {
        bind: (...v) => statement(sql, v),
        run: async () => all(),
        first: async () => db.prepare(sql).get(...values) ?? null,
        now: all,
      };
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
      NEW: { limit: async () => ({ success: true }) },
      SITE: site,
      ...more,
    },
    fetch = (url, o) => w.fetch(new Request(url, o), env);
  return {
    db,
    fetch,
    /** q: an object, or a text as it is. */
    ask: (q, head = {}) => {
      const body = typeof q === "string" ? q : JSON.stringify(q),
        headers = { "content-length": `${Buffer.byteLength(body)}`, ...head };
      if (!headers["content-length"]) delete headers["content-length"];
      return fetch("https://d.test/", { method: "POST", body, headers });
    },
    rows: (table) => db.prepare(`SELECT * FROM ${table}`).all(),
    tidy: () => w.scheduled(null, env),
  };
};
