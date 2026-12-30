// What people wish for and say is broken: the whole chat in the pretend Telegram, what is kept of it, and what we do with it.
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { tiles } from "../tools/lib.mjs";
import { whereOf } from "./chat.ts";
import { clean } from "./notes.ts";
import { HERE, SITE, telegram } from "./pretend.mjs";
import worker from "./worker.ts";

let bad = 0;
const check = (yes, ...t) => {
    if (!yes) (bad++, console.log("BAD", ...t));
  },
  list = tiles(),
  LOOK = "l00k".repeat(10),
  /** A new Telegram with nobody in it. Afterwards nothing may be left that Telegram would have refused. */
  world = async (name, f, more = {}) => {
    const tg = telegram({ files: () => JSON.stringify(list), limits: { LOOK, ...more } });
    try {
      await f(tg, tg.person());
    } catch (e) {
      check(false, name, e.stack.split("\n").slice(0, 4).join("\n"));
    }
    for (const p of new Set(tg.problems)) check(false, name, "Telegram refuses:", p);
    /* every answer has a button, and no words name a command */
    for (const m of tg.everybody().flatMap((p) => p.chat.filter((m) => m.bot))) {
      check(m.reply_markup?.inline_keyboard?.flat().length, name, "an answer without a button:", m.text);
      check(!/(^|\s)\/[a-z]/.test(m.text), name, "names a command:", m.text);
      check(m.text.length < 700 || /Copy my progress/.test(m.text), name, "a long answer:", m.text);
    }
    tg.end();
  },
  has = (ann, ...all) => {
    const there = ann.buttons().map((b) => b.text);
    return all.every((b) => there.includes(b));
  },
  same = (tg, name, ...all) => check(tg.notes().join("\n") === all.join("\n"), name, "noted are", tg.notes());

/* ---------- wishes ---------- */
await world("a picture as a wish", async (tg, ann) => {
  await ann.write("/start");
  await ann.tap("Make a wish");
  check(/^Show me the ad!/.test(ann.said()), "asks", ann.said());
  await ann.send("photo", { words: "this one please" });
  check(ann.said() === "Would you like to play this one?" && ann.last().reply_to, "a picture gives", ann.said());
  same(tg, "before the tap");
  await ann.tap("Yes, please!");
  check(ann.last().edited && /^Noted! I'll write to you/.test(ann.said()), "a wish gives", ann.said());
  check(has(ann, "Play something now", "No need"), "under it", ann.buttons());
  same(tg, "a picture", "new | [photo] this one please");
  const [row] = tg.table.all("SELECT * FROM notes"),
    [part] = tg.table.all("SELECT * FROM parts");
  check(row.who === ann.id && !row.quiet && !row.told && /^\d{4}-\d\d-\d\d$/.test(row.day), "kept", row);
  check(/^photo_/.test(part.file), "the largest picture is not the one that is kept", part);
  check(!/Ann|ann_x/.test(JSON.stringify([row, part])), "a name is kept");
  await ann.tap("No need");
  check(tg.table.all("SELECT quiet FROM notes")[0].quiet === 1 && /noted all the same/.test(ann.said()), "No need");
});
await world("everything that can be sent", async (tg, ann) => {
  for (const what of ["photo", "video", "animation", "document"]) {
    const p = tg.person();
    await p.send(what);
    check(p.said() === "What is this?", what, "without a question gives", p.said());
    await p.tap("An ad I'd like to play");
    check(/^Noted!/.test(p.said()), what, p.said());
  }
  same(tg, "all kinds", "new | [photo]", "new | [video]", "new | [video]", "new | [file]");
  for (const [what, how, words] of [
    ["sticker", {}, /words, pictures, videos/],
    ["document", { mime: "application/pdf" }, /words, pictures, videos/],
    ["video", { bytes: 25_000_000 }, /too large/],
    ["voice", { seconds: 61 }, /one minute/],
  ])
    check(words.test(await ann.send(what, how)) && has(ann, "Make a wish"), what, "gives", ann.said());
  check(tg.notes().length === 4 && !tg.table.all("SELECT * FROM parts WHERE note IS NULL").length, "kept something");
});
await world("several pictures at once", async (tg, ann) => {
  await ann.write("/wish");
  const before = ann.chat.length;
  await Promise.all([1, 2, 3].map((n) => ann.send("photo", { together: "9", words: n === 1 ? "all three" : "" })));
  check(ann.chat.length === before + 4, "three pictures at once get", ann.chat.length - before - 3, "answers");
  await ann.tap("Yes, please!");
  same(tg, "three at once", "new | [photo] all three | [photo] | [photo]");
  /* one that comes late belongs to the same wish */
  await ann.send("photo", { together: "9" });
  same(tg, "a late one", "new | [photo] all three | [photo] | [photo] | [photo]");
  /* we see them in the order they were sent, whichever came first */
  tg.table.db.exec("UPDATE parts SET id = 100 - id");
  const r = await worker.fetch(
    new Request(`${HERE}look`, {
      method: "POST",
      headers: { authorization: `Bearer ${LOOK}` },
      body: '{"do":"list"}',
    }),
    tg.env,
  );
  check((await r.json()).notes[0].parts[0].words === "all three", "the order of the pictures");
});
await world("a few words and links", async (tg, ann) => {
  await ann.write("/wish");
  await ann.write("https://youtu.be/abc a game with owls");
  await ann.tap("Yes, please!");
  await ann.write("blorptide saga");
  check(/^I don't know that one/.test(ann.said()), "a word that nobody knows gives", ann.said());
  await ann.tap("A game I'd like to play");
  await ann.write("/wish one with <b>trains</b>");
  await ann.tap("Yes, please!");
  const all = ["new | https://youtu.be/abc a game with owls", "new | blorptide saga", "new | one with <b>trains</b>"];
  same(tg, "words", ...all);
  await ann.write("/wish a fourth");
  await ann.tap("Yes, please!");
  check(/three wishes for today/.test(ann.said()), "the fourth gives", ann.said());
  same(tg, "after the fourth", ...all);
  /* a report is something else, and possible all the same */
  await ann.write("/bug it froze");
  same(tg, "a report after three wishes", ...all, "bug | it froze");
});
await world("no", async (tg, ann) => {
  await ann.write("/wish");
  await ann.write("nothing really");
  await ann.tap("No");
  check(/forgotten/.test(ann.said()) && !tg.table.all("SELECT * FROM parts").length, "No keeps it", ann.said());
  await ann.write("hello");
  const old = ann.last();
  await ann.tap("Neither");
  check(!tg.table.all("SELECT * FROM parts").length, "Neither keeps it");
  /* the old button, once more */
  await ann.press({ text: "old", callback_data: old.reply_markup.inline_keyboard[0][0].callback_data ?? "new:m1" });
  await ann.press({ text: "old", callback_data: "new:m1" });
  check(/send it once more/i.test(ann.said()), "a button of something forgotten gives", ann.said());
  same(tg, "nothing");
});
await world("names of games", async (tg, ann) => {
  await ann.write("pull the pin");
  check(/^Pull the pin/.test(ann.said()) && has(ann, "Play", "More levels, please", "Share"), "ours", ann.said());
  await ann.tap("More levels, please");
  check(/^Noted: more levels for Pull the pin!/.test(ann.said()) && !ann.last().edited, "more levels", ann.said());
  await ann.write("homescapes");
  check(/^Ads for Homescapes/.test(ann.said()) && has(ann, "Make a wish"), "somebody else's", ann.said());
  await ann.write("/wish");
  await ann.write("save the dog");
  check(/^We have that one already!/.test(ann.said()), "a wish for one that is there", ann.said());
  await ann.write("/wish");
  await ann.write("Homescapes but with cats");
  await ann.tap("I mean another game: note it");
  same(tg, "names", "more | pull-the-pin", "new | Homescapes but with cats");
});
await world("more levels", async (tg, ann) => {
  const g = list.find((q) => q.game === "dig-to-the-fish");
  await ann.write("/wish");
  await ann.tap("More levels for a game");
  await ann.tap(g.kind[0].toUpperCase() + g.kind.slice(1));
  await ann.tap("Back");
  await ann.tap(g.kind[0].toUpperCase() + g.kind.slice(1));
  await ann.tap(g.title);
  check(ann.last().edited && ann.chat.filter((m) => m.bot).length === 1, "the list stays in the chat");
  same(tg, "more levels", "more | dig-to-the-fish");
  /* once more is the same wish, also from a link and at the same moment */
  await Promise.all([1, 2, 3].map(() => ann.write("/start more-dig-to-the-fish")));
  same(tg, "the same wish again", "more | dig-to-the-fish");
  check(/^Noted: more levels/.test(ann.said()), "again gives", ann.said());
  await ann.write("/start more-nowhere");
  check(/^Open them all/.test(ann.said()), "a game that is gone", ann.said());
  await ann.write("/start wish");
  check(/^Show me the ad!/.test(ann.said()), "the link for a wish", ann.said());
  for (const h of list) {
    const p = tg.person();
    await p.write(`/start more-${h.game}`);
    check(p.said().startsWith(`Noted: more levels for ${h.title}!`), h.game, p.said());
  }
});
await world("many at the same moment", async (tg, ann) => {
  for (const g of list.slice(0, 8)) ann.write(`/start more-${g.game}`);
  await until(() => ann.chat.filter((m) => m.bot).length === 8);
  check(tg.notes().length === 3, "eight wishes at once are", tg.notes().length);
});
await world("a page asks", async (tg, ann) => {
  const wish = async (body) => {
    const r = await worker.fetch(new Request(`${HERE}wish`, { method: "POST", body: JSON.stringify(body) }), tg.env);
    check(r.headers.get("access-control-allow-origin") === new URL(SITE).origin, "the page can't read it");
    return [r.status, (await r.json()).is];
  };
  const data = await ann.signed(),
    ask = async (game, d = data) => (await wish({ data: d, game })).join(" ");
  check((await ask("pull-the-pin")) === "200 noted" && (await ask("pull-the-pin")) === "200 noted", "one tap");
  check((await ask("nowhere")) === "404 ", "a game that isn't there");
  check((await ask("pull-the-pin", data.replace(`${ann.id}`, "5"))) === "403 ", "somebody else's name");
  await ask("save-the-dog");
  await ask("save-the-king");
  check((await ask("the-old-house")) === "200 enough", "a fourth");
  same(tg, "from a page", "more | pull-the-pin", "more | save-the-dog", "more | save-the-king");
  tg.env.WISHES = undefined;
  check((await ask("pull-the-pin")) === "503 down", "without a table");
});

/* ---------- something is broken ---------- */
await world("a report from a game", async (tg, ann) => {
  await ann.write("/start bug-pull-the-pin_the-door_w20261231");
  check(/^What went wrong in Pull the pin\?/.test(ann.said()), "asks", ann.said());
  await ann.send("photo", { words: "the pin is stuck" });
  check(/^Thank you! I'll write to you when it's repaired/.test(ann.said()), "a report gives", ann.said());
  check(has(ann, "Play", "No need"), "under it", ann.buttons());
  const [n] = tg.table.all("SELECT game, level, place, version FROM notes");
  check(Object.values(n).join() === "pull-the-pin,the-door,w,20261231", "where", n);
  /* more within ten minutes belongs to it */
  await ann.write("it happens each time");
  check(/added/.test(ann.said()), "more gives", ann.said());
  await ann.send("video");
  same(tg, "a report", "bug | pull-the-pin | [photo] the pin is stuck | it happens each time | [video]");
  await ann.tap("It's something else");
  await ann.tap("An ad I'd like to play");
  same(tg, "apart", "bug | pull-the-pin | [photo] the pin is stuck | it happens each time", "new | [video]");
  await ann.write("hello again");
  check(/^I don't know that one/.test(ann.said()), "the report is still open", ann.said());
});
await world("a report later on", async (tg, ann) => {
  await ann.write("/start");
  await ann.tap("Something is broken?");
  check(/^What went wrong\?/.test(ann.said()), "asks", ann.said());
  await ann.write("save the dog has no sound");
  same(tg, "the game's name in it", "bug | save-the-dog | save the dog has no sound");
  tg.table.db.exec("UPDATE talks SET at = at - 700");
  await ann.write("hello");
  check(/^I don't know that one/.test(ann.said()), "after ten minutes", ann.said());
  await ann.tap("Something is broken");
  check(/Which game is it/.test(ann.said()) && ann.last().edited, "a report without a game", ann.said());
  await ann.write("gears at the gate");
  same(tg, "with more", "bug | save-the-dog | save the dog has no sound", "bug | hello | gears at the gate");
  await ann.write("/start bug");
  await ann.tap("Nothing, all is well");
  await ann.write("homescapes");
  check(/^Ads for Homescapes/.test(ann.said()), "after all is well", ann.said());
  await ann.write("/bug");
  await ann.write("/start");
  await ann.write("hello");
  check(/^I don't know that one/.test(ann.said()), "after /start the old question is still open", ann.said());
  await ann.write("/start bug-nowhere_x_w1");
  check(/^What went wrong\?/.test(ann.said()), "a game that isn't there", ann.said());
  for (let i = 0; i < 10; i++) await ann.write(`/bug number ${i}`);
  check(/ten for today/.test(ann.said()) && tg.notes().length === 10, "the eleventh", ann.said(), tg.notes().length);
});
for (const [code, want] of [
  ["pull-the-pin_the-door_w20261231", "pull-the-pin the-door w 20261231"],
  ["pull-the-pin_8-1_a1-18", "pull-the-pin 8-1 a 1-18"],
  ["pull-the-pin__t20261231", "pull-the-pin  t 20261231"],
  ["pull-the-pin", "pull-the-pin   "],
  ["Pull/..", "   "],
  ["", "   "],
]) {
  const { game = "", level = "", place = "", version = "" } = whereOf(code);
  check([game, level, place, version].join(" ") === want, "the code", code, "gives", whereOf(code));
}

/* ---------- voice messages ---------- */
{
  let words = "",
    asked = [];
  const AI = {
    run: async (model, what) => {
      asked.push([model, what]);
      if (words instanceof Error) throw words;
      return { text: words };
    },
  };
  await world(
    "a voice message",
    async (tg, ann) => {
      words = "  Seviye beşte\nköpek düşüyor ";
      await ann.write("/start bug-save-the-dog_s1_t20261231");
      await ann.send("voice", { body: "\u0001 sound \u00ff".repeat(9000) });
      check(ann.said() === "I heard: “Seviye beşte köpek düşüyor”", "a voice message gives", ann.said());
      check(
        Buffer.from(asked[0][1].audio, "base64").toString() === "\u0001 sound \u00ff".repeat(9000) &&
          asked[0][0] === "@cf/openai/whisper-large-v3-turbo",
        "the model gets something else",
      );
      same(tg, "at once", "bug | save-the-dog | [voice] Seviye beşte köpek düşüyor");
      await ann.tap("That's it");
      check(/^Thank you! I'll write/.test(ann.said()) && has(ann, "No need"), "That's it", ann.said());
      words = "completely wrong";
      await ann.send("voice");
      await ann.tap("Not quite");
      same(tg, "not quite", "bug | save-the-dog | [voice] Seviye beşte köpek düşüyor | [voice]");
      await ann.write("the dog falls");
      same(tg, "in words", "bug | save-the-dog | [voice] Seviye beşte köpek düşüyor | [voice] | the dog falls");
      /* it can't be written down: noted all the same */
      for (const w of [new Error("4006: out of neurons"), "", undefined]) {
        words = w;
        await ann.write("/bug");
        await ann.send("voice");
        check(/^Thank you!/.test(ann.said()), "a voice that nobody understands gives", ann.said());
      }
      check(tg.notes().filter((n) => n === "bug | [voice]").length === 3, "noted are", tg.notes());
      /* as a wish, and as the name of a game */
      const bob = tg.person("Bob");
      words = "A game with owls.";
      await bob.write("/wish");
      await bob.send("voice");
      check(/^I heard: “A game with owls\.”\n\nWould you like/.test(bob.said()), "a wish gives", bob.said());
      await bob.tap("Yes, please!");
      check(tg.notes().at(-1) === "new | [voice] A game with owls.", "noted is", tg.notes().at(-1));
      words = "Pull the pin.";
      await bob.send("voice");
      check(/^I heard: “Pull the pin\.”\n\nPull the pin\n/.test(bob.said()), "a name gives", bob.said());
      check(!tg.table.all("SELECT * FROM parts WHERE note IS NULL").length, "kept a voice that asked for a game");
      words = "Something";
      await bob.send("voice");
      check(/^I heard: “Something”\n\nWhat is it\?/.test(bob.said()), "anything else gives", bob.said());
    },
    { AI },
  );
}

/* ---------- what is kept ---------- */
await world("the days after", async (tg, ann) => {
  const { db } = tg.table;
  await ann.write("one that nobody decides about");
  const asked = ann.last();
  await ann.write("/wish owls");
  await ann.tap("Yes, please!");
  await ann.write("/bug frozen");
  db.exec("UPDATE parts SET day = date(day, '-200 days'); UPDATE notes SET day = date(day, '-200 days'), seen = day");
  db.exec("UPDATE talks SET at = at - 8 * 86400");
  await tg.quarter();
  same(tg, "after 200 days", "new | owls", "bug | frozen");
  check(tg.table.all("SELECT * FROM parts").length === 3, "something is deleted by itself");
  await ann.write("hello again");
  check(/^What is it\?|^I don't know/.test(ann.said()), "an old question still counts", ann.said());
  await ann.press(asked.reply_markup.inline_keyboard.flat()[0], asked);
  same(tg, "a late yes", "new | owls", "bug | frozen", "new | one that nobody decides about");
});
await world("everybody together", async (tg, ann) => {
  tg.table.db.exec(
    `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 300)
      INSERT INTO notes (day, kind, who, game) SELECT date('now'), 'more', i, 'pull-the-pin' FROM n`,
  );
  await ann.write("/start more-pull-the-pin");
  check(/notebook is full/.test(ann.said()) && tg.notes().length === 300, "the 301st", ann.said());
});
await world("a lot from one person", async (tg, ann) => {
  for (let i = 0; i < 61; i++) await ann.write(`word ${i}x`);
  check(/a lot for one day/.test(ann.said()), "the 61st message", ann.said());
  await ann.write("/games");
  check(has(ann, "Surprise me"), "and then nothing else works", ann.said());
});
for (const [what, table] of [
  ["no table", () => undefined],
  ["a broken table", () => ({ prepare: over, batch: over })],
])
  await world(what, async (tg, ann) => {
    tg.env.WISHES = table();
    for (const text of ["/wish", "/wish owls", "/bug", "/start wish", "/start bug", "/start more-pull-the-pin"]) {
      await ann.write(text);
      check(/can't note anything just now/.test(ann.said()), text, "with", what, "gives", ann.said());
    }
    await ann.write("hello");
    check(/^I don't know that one yet/.test(ann.said()), "a word with", what, "gives", ann.said());
    await ann.send("photo");
    check(/can't note anything just now/.test(ann.said()), what, "gives", ann.said());
    for (const text of ["/start", "/games", "Homescapes", "/progress"]) {
      await ann.write(text);
      check(!/can't note/.test(ann.said()), text, "with", what, "gives", ann.said());
    }
    await tg.quarter();
  });
function over() {
  throw new Error("over the limit");
}
check(clean("  a\n\tb\u202e\u200b c\ud800 ") === "a b c", "clean", clean("  a\n\tb\u202e\u200b c\ud800 "));
{
  /* the wishes from before come along, once */
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"),
    db = new DatabaseSync(":memory:");
  db.exec(
    `CREATE TABLE wishes (id INTEGER PRIMARY KEY, day TEXT, kind TEXT, wish TEXT, seen TEXT, topic TEXT);
    INSERT INTO wishes VALUES (1, '2026-12-30', 'more', 'save-the-king', '2026-12-31', NULL), (2, '2026-12-30', 'new', 'trains', NULL, NULL)`,
  );
  for (const f of ["table.sql", "move.sql", "table.sql", "move.sql"]) db.exec(read(f));
  /* one in the new bot, and one more in the old one, which had the same number */
  db.exec("INSERT INTO notes (day, kind, who, game) VALUES ('2026-12-31', 'more', 5, 'save-the-dog')");
  db.exec("INSERT INTO wishes VALUES (3, '2026-12-31', 'new', 'owls', NULL, NULL)");
  db.exec(read("move.sql"));
  const all = JSON.stringify([
    db.prepare("SELECT id, kind, game, who, seen FROM notes").all(),
    db.prepare("SELECT words, note FROM parts").all(),
  ]);
  check(
    all ===
      '[[{"id":1,"kind":"more","game":"save-the-king","who":null,"seen":"2026-12-31"},{"id":2,"kind":"new","game":null,"who":null,"seen":null},{"id":3,"kind":"more","game":"save-the-dog","who":5,"seen":null},{"id":4,"kind":"new","game":null,"who":null,"seen":null}],[{"words":"trains","note":2},{"words":"owls","note":4}]]',
    "the old wishes",
    all,
  );
}

/* ---------- for us ---------- */
await world("looking and telling", async (tg, ann) => {
  const folder = mkdtempSync(join(tmpdir(), "look-")),
    server = createServer(async (q, r) => {
      const parts = [];
      for await (const p of q) parts.push(p);
      const a = await worker.fetch(
        new Request(`${HERE}${q.url.slice(1)}`, { method: "POST", headers: q.headers, body: Buffer.concat(parts) }),
        tg.env,
      );
      said += await a.clone().text();
      r.writeHead(a.status, Object.fromEntries(a.headers));
      r.end(Buffer.from(await a.arrayBuffer()));
    });
  let said = "";
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  writeFileSync(join(folder, "look"), `${LOOK}\n`);
  const us = (...args) =>
      new Promise((ok) =>
        execFile(
          process.execPath,
          [new URL("notes.mjs", import.meta.url).pathname, ...args],
          {
            env: {
              ...process.env,
              BOT_AT: `http://127.0.0.1:${server.address().port}/`,
              LOOK_FILE: join(folder, "look"),
            },
          },
          (_, out, err) => ok(out + err),
        ),
      ),
    look = async (secret, body = '{"do":"list"}') =>
      (
        await worker.fetch(
          new Request(`${HERE}look`, { method: "POST", headers: { authorization: `Bearer ${secret}` }, body }),
          tg.env,
        )
      ).status,
    bob = tg.person("Bob"),
    cleo = tg.person("Cleo"),
    dan = tg.person("Dan");
  try {
    check((await look(LOOK)) === 200 && (await look(LOOK, "{")) === 400, "with the secret");
    for (const no of ["", "x", LOOK.slice(1), `${LOOK}0`, "undefined"])
      check((await look(no)) === 404, "looks with", no);
    tg.env.LOOK = "short";
    check((await look("short")) === 404, "takes a secret that can be guessed");
    tg.env.LOOK = undefined;
    check((await look("undefined")) === 404 && (await look("")) === 404, "looks without a secret at the Worker");
    tg.env.LOOK = LOOK;
    for (const p of [ann, bob, cleo, dan]) await p.write("/start more-pull-the-pin");
    await bob.tap("No need");
    dan.blocked = true;
    await ann.write("/wish");
    await ann.send("photo", { words: "owls", body: "a picture of owls" });
    await ann.tap("Yes, please!");
    await ann.write("/start bug-pull-the-pin_the-door_a1-18");
    await ann.write("frozen");
    let out = await us();
    check(/more levels {2}pull-the-pin {2}4 \(4,3,2,1\)/.test(out), "the list says", out);
    check(/5 .*new game/.test(out) && /\[photo 1\] owls/.test(out), "the list says", out);
    check(/6 .*BROKEN {2}pull-the-pin the-door app 1-18\n {3}frozen/.test(out), "the list says", out);
    out = await us("file", "1", folder);
    check(readFileSync(out.trim(), "utf8") === "a picture of owls" && out.trim().endsWith(".jpg"), "the file", out);
    /* only files of notes */
    await cleo.send("photo");
    check(/no such file/.test(await us("file", "3", folder)), "gives out what is no note");
    const tell = ["tell", "1,2,3,4", "pull-the-pin", "Your wish is here! 15 new levels in Pull the pin."],
      before = () => [ann, bob, cleo, dan].map((p) => p.chat.filter((m) => m.bot).length).join();
    let was = before();
    out = await us(...tell);
    check(/To 3 people\. Nothing is sent yet/.test(out) && before() === was, "only shown", out);
    out = await us(...tell, "--send");
    check(/sent 2, blocked 1, left 0/.test(out), "sent", out);
    check(ann.said().startsWith("Your wish is here!") && has(ann, "Play", "Stop these messages"), "Ann", ann.said());
    check(ann.last().above === `${SITE}pull-the-pin/index.html`, "the picture", ann.last().above);
    check(!/Your wish is here/.test(bob.said()) && /Your wish/.test(cleo.said()), "Bob said No need", bob.said());
    /* never twice, also when two of us send at the same moment */
    for (const p of [ann, cleo]) await p.write("/start more-the-old-house");
    const both = JSON.stringify({ do: "tell", ids: [7, 8], text: "Both at once.", send: true });
    await Promise.all([1, 2, 3].map(() => look(LOOK, both)));
    check(ann.chat.filter((m) => m.text === "Both at once.").length === 1, "three of us at once send more than one");
    tg.table.db.exec("DELETE FROM notes WHERE id > 6");
    was = before();
    out = await us(...tell, "--send");
    check(/sent 0, blocked 0, left 0/.test(out) && before() === was, "twice", out);
    /* after it is there one may wish for more again */
    await cleo.write("/start more-pull-the-pin");
    check(tg.notes().filter((n) => n === "more | pull-the-pin").length === 5, "a new wish", tg.notes());
    /* Stop, and back again */
    tg.table.db.exec("UPDATE notes SET told = NULL");
    ann.chat.push(ann.chat.findLast((m) => /^Your wish/.test(m.text)));
    await ann.tap("Stop these messages");
    out = await us("tell", "5", "pull-the-pin", "Here it is.");
    check(/To 0 people/.test(out), "after Stop", out);
    await ann.write("/bug again");
    check(/asked me not to write/.test(ann.said()), "a report after Stop gives", ann.said());
    await ann.tap("Write to me again");
    check(/To 1 people/.test(await us("tell", "5", "pull-the-pin", "Here it is.")), "after Write to me again");
    /* Telegram is down in between: those who were not told are told later */
    const { sendMessage } = tg.methods;
    tg.methods.sendMessage = () => {
      throw tg.refused("retry after 5", 429);
    };
    out = await us("tell", "5", "pull-the-pin", "Here it is.", "--send");
    check(
      /Too Many Requests/.test(out) && !tg.table.all("SELECT told FROM notes WHERE id = 5")[0].told,
      "too many",
      out,
    );
    tg.problems.length = 0;
    tg.methods.sendMessage = sendMessage;
    check(/sent 1/.test(await us("tell", "5", "pull-the-pin", "Here it is.", "--send")), "and later");
    /* a question about a report */
    out = await us("ask", "6", "Which phone is it?", "--send");
    check(ann.said() === "Which phone is it?" && /sent 1/.test(out), "a question", ann.said(), out);
    tg.table.db.exec("UPDATE talks SET at = at - 86400 * 3");
    await ann.write("an old one");
    check(tg.notes()[5] === "bug | pull-the-pin | frozen | an old one", "the answer", tg.notes());
    await us("seen", "1,2,3,4,5,6", "a game with owls");
    out = await us();
    check(!/owls/.test(out) && !/frozen/.test(out), "after they are seen", out);
    out = await us("all");
    check(/owls/.test(out) && /seen 20/.test(out), "all", out);
    check(/nothing new|What should|Which ones/i.test(await us("tell", "x", "pull-the-pin", "x")), "no numbers");
    check(/no such game/.test(await us("tell", "1", "nowhere", "x")), "a game that isn't there");
    /* somebody asks us to delete everything */
    await us("forget", "6");
    check(!tg.table.all(`SELECT * FROM notes WHERE who = ${ann.id}`).length, "Ann's notes stay");
    check(!tg.table.all(`SELECT * FROM parts WHERE who = ${ann.id}`).length, "Ann's words stay");
    check(tg.table.all(`SELECT * FROM notes WHERE who = ${cleo.id}`).length === 2, "Cleo's are gone too");
    check(!said.includes(tg.token) && !said.includes(`${ann.id}`), "tells the token or somebody's number");
  } finally {
    server.close();
    rmSync(folder, { recursive: true });
  }
});

async function until(f) {
  for (let i = 0; i < 200 && !f(); i++) await new Promise((ok) => setTimeout(ok, 10));
}
console.log(bad ? `${bad} problems` : "wishes and reports are fine");
process.exitCode = bad ? 1 : 0;
