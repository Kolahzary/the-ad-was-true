// The Worker with a real SQLite table, without Cloudflare: what it takes, what it refuses, and who sees the list.
// Needs the levels of both games, and builds a game that has none yet.
import { build } from "../games/pull-the-pin/node_modules/esbuild/lib/main.js";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
for (const game of ["pull-the-pin", "save-the-dog"]) {
  const cwd = new URL(`../games/${game}`, import.meta.url).pathname;
  if (!existsSync(`${cwd}/src/levels.gen.json`))
    execFileSync(process.execPath, ["build.mjs"], { cwd, env: { ...process.env, PWD: cwd } });
}
const out = await build({
  entryPoints: [new URL("worker.ts", import.meta.url).pathname],
  bundle: true,
  format: "esm",
  minify: true,
  write: false,
});
const code = out.outputFiles[0].text,
  { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const dog = JSON.parse(read("../games/save-the-dog/src/levels.gen.json"));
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
  for (const no of [
    "",
    "hello",
    good.replace(id, "nowhere"),
    good.replace("stars=3", "stars=9"),
    "x".repeat(601),
    `${good}${" ".repeat(600)}`,
  ]) {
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
/* Save the dog: a line, and whether it felt like cheating */
{
  const w = make(),
    moat = (more = {}) => {
      const t = {
        dog: "moat",
        lines: "0.18000.8800.19000.13000.24000.8800",
        end: 700,
        stars: 3,
        tries: 1,
        hint: 0,
        cheap: 1,
        ...more,
      };
      return new URLSearchParams({ ...t, rules: dog.marks.moat }).toString();
    };
  check((await w.send(moat())).status === 200, "refuses a line");
  await w.send(`${moat()}&name=me`);
  check(w.rows().length === 1 && w.rows()[0].try === moat(), "kept", w.rows());
  check((await w.send(moat({ stars: 0, cheap: 0, tries: 4 }))).status === 200, "refuses somebody who is stuck");
  for (const no of [
    { dog: "nowhere" },
    { dog: "constructor" },
    { lines: "" },
    { lines: "0" },
    { lines: "0.18000" },
    { lines: "5.18000.8800" },
    { lines: "0.18000.8800_40.99999.8800" },
    { lines: "0.18000.8800_40.18000.8800_30.18000.8800" },
    { lines: `0${".18000.8800".repeat(401)}` },
    { lines: "0.-18000.8800" },
    { lines: "0.18000.<b>" },
    { end: "x" },
    { stars: 4 },
  ]) {
    const { status } = await w.send(moat(no));
    check(status === 400 || status === 413, "takes", JSON.stringify(no).slice(0, 60), status);
  }
  check(w.rows().length === 2, "kept something that is not a line");
  const long = moat({ lines: `0${".18000.8800".repeat(300)}` });
  check((await w.send(long)).status === 200, "refuses a long line of", long.length);
  await w.send(one(right, 20, 3));
  const html = await (await w.list("open: sesame")).text();
  check(
    html.includes("2-4 Moat") && html.includes("<b>felt like cheating</b>"),
    "the list doesn't say what felt like cheating",
  );
  check(html.includes("1 stuck, 2 got there, 2 of them say it felt like cheating"), "the list counts lines wrong");
  check(html.indexOf("Save the dog") < html.indexOf("Pull the pin"), "the list has only one game");
  check(html.includes(`save-the-dog/#${moat().replaceAll("&", "&#38;")}`), "no link to watch a line");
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
