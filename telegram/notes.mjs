// For us: what people have told the bot. The secret stands in the file that LOOK_FILE names, or in ~/.config/the-ad-was-true/look.
//   node telegram/notes.mjs                                    what nobody went through yet. "all": everything
//   node telegram/notes.mjs file 12 folder                     the picture, video or voice message of part 12
//   node telegram/notes.mjs seen 3,8 "a game with trains"      we went through them, and what they are about in our own words
//   node telegram/notes.mjs tell 3,8 pull-the-pin "Your wish is here! 15 new levels in Pull the pin."
//   node telegram/notes.mjs ask 9 "Which phone is it?"         a question about a report. The answer is added to it
//   node telegram/notes.mjs news                               what the bot writes next to those who want news. The first one waits for --send
//   node telegram/notes.mjs forget 9                           all from the person of note 9, when they ask for it
//   ... tell 3,8 pull-the-pin "Your wish is here!" --tr "Dileğin geldi!" --fa "آرزوت رسید!"    the same for whoever reads Turkish or Persian
// tell and ask only show the message and to how many people it would go. With --send at the end it goes out.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2),
  send = args.at(-1) === "--send" && !!args.pop(),
  texts = Object.fromEntries(
    ["tr", "fa"].flatMap((l) => {
      const at = args.indexOf(`--${l}`);
      return at < 0 ? [] : [[l, args.splice(at, 2)[1]]];
    }),
  ),
  [what = "list", which = "", ...more] = args,
  HERE =
    process.env.BOT_AT ?? /"HERE": "([^"]+)"/.exec(readFileSync(new URL("wrangler.jsonc", import.meta.url), "utf8"))[1],
  secret = readFileSync(process.env.LOOK_FILE ?? join(homedir(), ".config/the-ad-was-true/look"), "utf8").trim(),
  ids = which.split(",").map(Number).filter(Boolean),
  ask = (q) =>
    fetch(`${HERE}look`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      body: JSON.stringify(q),
    }),
  json = async (q) => {
    const r = await ask(q),
      a = await r.json().catch(() => ({ problem: `The bot answers with ${r.status}.` }));
    if (!r.ok) throw new Error(a.problem);
    return a;
  };
try {
  if (what === "list" || what === "all") {
    const { notes } = await json({ do: "list", all: what === "all" }),
      votes = {};
    for (const n of notes) if (n.kind === "more") (votes[n.game] ??= []).push(n.id);
    for (const [game, all] of Object.entries(votes).sort((a, b) => b[1].length - a[1].length))
      console.log(`more levels  ${game}  ${all.length} (${all.join(",")})`);
    for (const n of notes.filter((n) => n.kind !== "more").reverse()) {
      const at = [n.game, n.level, { w: "website", t: "Telegram", a: "app" }[n.place], n.version].filter(Boolean),
        about = [n.topic, n.seen && `seen ${n.seen}`, n.told && `told ${n.told}`, !n.known && "nobody to tell"];
      console.log(`\n${n.id}  ${n.day}  ${n.kind === "bug" ? "BROKEN" : "new game"}  ${at.join(" ")}`);
      if (about.some(Boolean)) console.log(`   (${about.filter(Boolean).join(", ")})`);
      for (const p of n.parts) console.log(`   ${p.file ? `[${p.what} ${p.id}] ` : ""}${p.words}`);
    }
    if (!notes.length) console.log("Nothing new.");
  } else if (what === "news") {
    const { state, people, message, others } = await json({ do: "news", send });
    console.log(`${state}, ${people} people\n\n${message?.text ?? "Nothing new yet."}`);
    for (const m of Object.values(others)) if (m) console.log(`\n${m.text}`);
  } else if (what === "file") {
    const r = await ask({ do: "file", ids });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).problem);
    const to = join(more[0] ?? ".", `${ids[0]}${r.headers.get("x-end") ?? ""}`);
    writeFileSync(to, Buffer.from(await r.arrayBuffer()));
    console.log(to);
  } else if (what === "tell" || what === "ask") {
    const [text, game] = what === "tell" ? [more[1], more[0]] : [more[0]],
      q = { do: what, ids, text, texts, game };
    if (!send) {
      const { message, others, people, langs, missing } = await json(q);
      for (const m of [message, ...Object.values(others)]) {
        console.log(`${m.text}\n`);
        for (const row of m.reply_markup.inline_keyboard) console.log(row.map((b) => `[${b.text}]`).join(" "));
        console.log();
      }
      const each = Object.entries(langs).map(([l, n]) => `${l} ${n}`);
      console.log(
        `To ${people} people${each.length > 1 || others.tr || others.fa ? ` (${each.join(", ")})` : ""}. Nothing is sent yet: add --send.`,
      );
      if (missing.length)
        console.log(`Not everybody reads that: it also needs ${missing.map((l) => `--${l}`).join(", ")}.`);
    } else
      for (;;) {
        const a = await json({ ...q, send: true });
        console.log(`sent ${a.sent}, blocked ${a.blocked}, left ${what === "ask" ? 0 : a.left}`);
        if (a.problem) throw new Error(a.problem);
        if (what === "ask" || !a.left || !(a.sent + a.blocked)) break;
      }
  } else console.log(await json({ do: what, ids, topic: more[0] }));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
