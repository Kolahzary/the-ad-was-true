// The Worker with a real SQLite table, without Cloudflare: what it takes, what it refuses, and who sees the list.
// Needs the levels: run it after games/pull-the-pin was built.
import { build } from "../games/pull-the-pin/node_modules/esbuild/lib/main.js";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const out = await build({
  entryPoints: [new URL("worker.ts", import.meta.url).pathname],
  bundle: true,
  format: "esm",
  minify: true,
  write: false,
});
const code = out.outputFiles[0].text,
  { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const { chapters, levels, rules } = JSON.parse(read("../games/pull-the-pin/src/levels.gen.json"));

const make = (more = {}) => {
  const db = new DatabaseSync(":memory:"),
    statement = (sql, values = []) => ({
      bind: (...v) => statement(sql, v),
      run: async () => db.prepare(sql).run(...values),
      first: async () => db.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...values) }),
    }),
    keys = [];
  db.exec(read("table.sql"));
  const env = {
    DB: { prepare: (sql) => statement(sql) },
    LIMIT: { limit: async ({ key }) => ({ success: keys.push(key) <= 5000 }) },
    LIST_PASSWORD: "open: sesame",
    ...more,
  };
  const ask = (path, o = {}) => worker.fetch(new Request(`https://tries.test${path}`, o), env);
  return {
    db,
    env,
    ask,
    send: (body, head = {}) =>
      ask("/", { method: "POST", body, headers: { "content-length": `${Buffer.byteLength(body)}`, ...head } }),
    list: (password) => ask("/list", { headers: { authorization: `Basic ${btoa(`me:${password}`)}` } }),
    rows: () => db.prepare("SELECT * FROM tries").all(),
  };
};
let bad = 0;
const check = (yes, ...t) => {
  if (!yes) (bad++, console.log("BAD", ...t));
};
const id = chapters[0].levels[0],
  level = levels[id],
  right = level.solution[0],
  wrong = level.pins.find((p) => p.id !== right).id,
  one = (pin, at, stars) =>
    `try=${id}&pulls=${pin}.${at}&end=${at + 300}&stars=${stars}&tries=2&hints=0&rules=${rules}`;

{
  const w = make(),
    good = one(right, 20, 3),
    r = await w.send(good);
  check(r.status === 200 && r.headers.get("access-control-allow-origin") === "*", "a good try gives", r.status);
  await w.send(good);
  await w.send(`${good}&name=<script>alert(1)</script>&more=x`);
  const [row, second] = w.rows();
  check(!second, "the same try is there twice");
  check(row.try === good, "kept", row.try);
  check(Object.keys(row).join() === "id,day,try" && /^\d{4}-\d\d-\d\d$/.test(row.day), "keeps more than day and try");
  for (const no of ["", "hello", good.replace(id, "nowhere"), good.replace("stars=3", "stars=9"), "x".repeat(601)]) {
    const { status } = await w.send(no);
    check(status === 400 || status === 413, "takes", no.slice(0, 40), status);
  }
  check(w.rows().length === 1, "kept something that is not a try");
  check((await w.ask("/", { method: "POST", body: good })).status === 413, "takes a body of unknown length");
  for (const [path, method] of [
    ["/list", "POST"],
    ["/other", "GET"],
    ["/", "DELETE"],
  ])
    check((await w.ask(path, { method })).status === 404, method, path, "does something");

  const open = await worker.fetch(new Request("http://tries.test/list"), w.env);
  check(open.status === 308 && open.headers.get("location") === "https://tries.test/list", "answers without https");

  /* the list: only with the password */
  await w.send(one(wrong, 30, 0));
  await w.send(one(wrong, 40, 1));
  for (const p of ["", "sesame", "open: sesam", "open: sesame "])
    check((await w.list(p)).status === 401, "the list opens with", JSON.stringify(p));
  check((await w.ask("/list")).status === 401, "the list opens without a password");
  const all = await w.list("open: sesame"),
    html = await all.text();
  check(all.status === 200 && !all.headers.has("access-control-allow-origin"), "the list gives", all.status);
  check(html.includes(`1-1 ${level.name}`), "the list has no name for the level");
  check(html.includes("1 stuck, 2 got there, 1 of them another way than ours"), "the list counts wrong");
  check(html.split(">Watch</a>").length === 4, "not every try can be watched");
}
for (const LIST_PASSWORD of [undefined, ""])
  check((await make({ LIST_PASSWORD }).list("")).status === 401, "without a password set, the list is open");
{
  const w = make({ LIMIT: { limit: async () => ({ success: false }) } });
  check((await w.send(one(right, 20, 3))).status === 429 && !w.rows().length, "no limit for sending");
  check((await w.list("open: sesame")).status === 429, "no limit for guessing the password");
}
{
  const w = make();
  for (let i = 0; i < 1005; i++) await w.send(one(right, i, 3));
  check(w.rows().length === 1000, "takes", w.rows().length, "in one day");
  w.db.exec("UPDATE tries SET day = '2020-01-01'");
  check((await w.send(one(right, 5000, 3))).status === 200, "still full on the next day");
  check((await (await w.list("open: sesame")).text()).includes("The newest 500"), "lists too many");
}
{
  const w = make({
      DB: {
        prepare: () => {
          throw new Error("over the limit");
        },
      },
    }),
    r = await w.send(one(right, 20, 3));
  check(r.status === 503 && !(await r.text()).includes("limit"), "a full database gives", r.status);
}
console.log(
  bad
    ? "tries: FAILED"
    : `tries: takes only real tries, and shows them only to us (${Math.round(code.length / 1024)} KB)`,
);
process.exit(bad ? 1 : 0);
