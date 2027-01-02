// The bot in every language: that no sentence is missing or cut off, who gets which language, and that every way through the chat works in
// all of them. Whether it sounds right, only somebody who speaks the language can say.
import { tiles } from "../tools/lib.mjs";
import { en } from "./words/en.ts";
import { fa } from "./words/fa.ts";
import { tr } from "./words/tr.ts";
import { langOf, live, ours } from "./languages.ts";
import { known } from "./names.ts";
import { inLang, listed } from "./chat.ts";
import { HERE, SITE, telegram } from "./pretend.mjs";
import worker from "./worker.ts";

let bad = 0;
const check = (yes, ...t) => {
    if (!yes) (bad++, console.log("BAD", ...t));
  },
  ALL = { en, tr, fa },
  LOOK = "l00k".repeat(10),
  /* what the button next to the text field says. Only Persian has the mark in front that keeps it inside its button, see connect.ts */
  MENU = { en: "Play", tr: "Oyna", fa: "\u200eبازی کن" },
  /* two games that are translated, whatever the website has by now. One that is made in a language comes further down */
  list = tiles()
    .filter((g) => !g.only)
    .map(({ tr: _, fa: __, ...g }) => ({
      ...g,
      ...{
        "pull-the-pin": {
          tr: { title: "Pimi Çek", text: "Altını ona ulaştır." },
          fa: { title: "سنجاق رو بکش", text: "طلا رو بهش برسون." },
        },
        "save-the-dog": {
          tr: { title: "Köpeği Kurtar", text: "Arılardan koru." },
          fa: { title: "سگ رو نجات بده", text: "از زنبورها دورش نگه دار." },
        },
      }[g.game],
    }));

/* ---------- the sentences ---------- */
const PERSIAN = /[\u0600-\u06ff]/,
  /** Every sentence with its name. What needs something gets it. */
  sentences = (w) => {
    const out = {
      ...w,
      ...Object.fromEntries(Object.entries(w.kinds).map(([k, v]) => [`kind ${k}`, v])),
      ...Object.fromEntries(Object.entries(w.menu).map(([k, v]) => [`menu ${k}`, v])),
      source: w.source("X"),
      kindHas: w.kindHas("X", "Y", 0),
      "kindHas more": w.kindHas("X", "Y", 7),
      seenLike: w.seenLike("X", false),
      "seenLike several": w.seenLike("X", true),
      notedMore: w.notedMore("X"),
      wentWrong: w.wentWrong(""),
      "wentWrong in": w.wentWrong("X"),
      heard: w.heard("X"),
      tooManyWords: w.tooManyWords(1000),
      newGame: w.newGame("X"),
      "newIn more": w.newIn("X", 1, 0),
      "newIn changed": w.newIn("X", 0, 2),
      "newIn both": w.newIn("X", 3, 4),
      andMore: w.andMore(5),
    };
    delete out.kinds;
    delete out.newIn;
    delete out.menu;
    return out;
  };
const english = sentences(en);
for (const [l, w] of Object.entries(ALL)) {
  const all = sentences(w);
  check(Object.keys(all).join() === Object.keys(english).join(), l, "has other sentences, or in another order");
  for (const [name, s] of Object.entries(all)) {
    check(typeof s === "string" && (s.trim() || (l === "en" && name === "stillEnglish")), l, name, "is empty");
    check(s === s.trim() && !/ {2}|undefined|NaN/.test(s), l, name, "has a hole", s);
    if (l === "en") continue;
    check(s !== english[name] || /^kindHas/.test(name), l, name, "is still in English");
    if (l === "fa") {
      check(PERSIAN.test(s) || /^kindHas$/.test(name), "fa", name, "has no Persian letters", s);
      check(!/[يك٠-٩]/.test(s), "fa", name, "has Arabic letters or figures", s);
      check(!/[0-9]/.test(s), "fa", name, "has Latin figures", s);
      check(!/[?,;]/.test(s), "fa", name, "has Latin question marks or commas", s);
      check(!/ ها( |$)|(^|\s)(ن?می) /.test(s), "fa", name, "misses a half space", s);
    }
    /* the steps are the same: as many lines, and the same places for a name */
    check(s.split("\n").length === english[name].split("\n").length, l, name, "has more or fewer lines");
    check((s.match(/X/g) ?? []).length >= 1 === /X/.test(english[name]), l, name, "loses a name", s);
  }
  check(
    all.short.length <= 120 && all.about.length <= 512,
    l,
    "too long for Telegram",
    all.short.length,
    all.about.length,
  );
  for (const [k, v] of Object.entries(w.menu)) check(v.length <= 80, l, "a long line in the menu", k);
  for (const k of new Set(list.map((g) => g.kind))) check(w.kinds[k], l, "has no word for the kind", k);
}
/* the bot names buttons of its own: they have to be called that. Those of the page come from its own files */
check(
  [en, tr, fa].every((w) => w.progress.includes(w.settings)),
  "progress names another button",
);

/* ---------- who gets which ---------- */
check(ours("tr-TR") === "tr" && ours("FA") === "fa" && !ours("tra") && !ours(undefined) && !ours("de"), "codes");
check(live("en tr xx").join() === "en,tr" && live().join() === "en", "live");
for (const [langs, chosen, theirs, want] of [
  [undefined, undefined, "tr", "en"],
  ["en", undefined, "fa", "en"],
  ["en tr fa", undefined, "fa-IR", "fa"],
  ["en tr fa", undefined, "de", "en"],
  ["en tr fa", undefined, undefined, "en"],
  ["en tr fa", "en", "tr", "en"],
  ["en", "tr", "en", "tr"],
])
  check(langOf(langs, chosen, theirs) === want, langs, chosen, theirs, "gives", langOf(langs, chosen, theirs));
{
  const mine = inLang(list, "tr");
  check(mine.length === list.length && mine[0].title === "Pimi Çek" && !mine[0].still, "translated first", mine[0]);
  check(mine.slice(2).every((g) => g.still) && !mine[1].still, "the others are still in English");
  check(
    inLang(list).every((g, i) => g.title === list[i].title && !g.still),
    "English changes",
  );
  /* made in Turkish: in the lists of whoever speaks it, and not said to be in English there */
  const more = [...list, { game: "zil", kind: "puzzles", title: "Çal Kapıyı", text: "...", only: "tr" }],
    has = (l) => listed(inLang(more, l), l).find((g) => g.game === "zil");
  check(has("tr")?.title === "Çal Kapıyı" && !has("tr").still, "a game made in Turkish is not in the Turkish list");
  check(!has("fa") && !has("en") && !listed(inLang(more)).some((g) => g.only), "others see a game made in Turkish");
  check(
    inLang(more, "fa").some((g) => g.game === "zil"),
    "its link opens it for nobody else",
  );
  /* a name is understood in any language and spelling */
  for (const said of ["pimi cek", "PİMİ ÇEK", "Pull the pin", "سنجاق رو بکش", "سنجاق رو بكش", "سنجاق‌رو بکش"])
    for (const l of ["en", "tr", "fa"])
      check(known(said, inLang(list, l)).own?.game === "pull-the-pin", said, "is not understood in", l);
}

/* ---------- the whole chat ---------- */
const world = async (name, f, limits = {}) => {
  const levels = {
      now: { "pull-the-pin": { a: "1" }, "king-on-the-wall": { a: "1" } },
    },
    site = () =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(levels.now).map(([g, l]) => [g, { save: g, changed: [], levels: Object.entries(l) }]),
        ),
      ),
    tg = telegram({
      files: (path) => (path === "lib/levels.json" ? site() : JSON.stringify(list)),
      limits: { LOOK, LANGS: "en tr fa", ...limits },
    });
  try {
    await f(tg, levels);
  } catch (e) {
    check(false, name, e.stack.split("\n").slice(0, 4).join("\n"));
  }
  for (const p of new Set(tg.problems)) check(false, name, "Telegram refuses:", p);
  tg.end();
};
const page = async (tg, ann, what, body) => {
  const r = await worker.fetch(
    new Request(`${HERE}${what}`, { method: "POST", body: JSON.stringify({ data: await ann.signed(), ...body }) }),
    tg.env,
  );
  return { status: r.status, ...(await r.json()) };
};
/** The same person does the same in each language. Gives back all that the bot said, for the page that we read. */
export const through = async (l, tg) => {
  const w = ALL[l],
    ann = tg.person("Ann", { language: l }),
    out = [],
    did = async (what, f) => {
      await f();
      out.push({ what, text: ann.said(), buttons: ann.last().reply_markup.inline_keyboard });
    },
    data = (d) => ann.buttons().find((b) => b.callback_data?.startsWith(d)),
    tap = (d) => {
      const b = data(d);
      if (!b) throw new Error(`${l}: no button ${d} under ${ann.said()}`);
      return ann.press(b);
    };
  for (const c of ["start", "games", "puzzles", "ads", "progress", "app"]) await did(`/${c}`, () => ann.write(`/${c}`));
  await did("a game", () => ann.write("Pull the pin"));
  await did("more levels", () => tap("plus:"));
  await did("no need", () => tap("hush:"));
  await ann.write("/start");
  await did("wish", () => tap("wish"));
  await did("levels", () => tap("levels"));
  await did("kind", () => tap("kind:jobs"));
  await did("more", () => tap("more:"));
  await ann.write("/wish");
  await did("a picture", () => ann.send("photo"));
  await did("yes", () => tap("new:"));
  await did("another picture", () => ann.send("photo"));
  await did("neither", () => tap("no:"));
  await ann.write("/start");
  await did("broken", () => tap("broken"));
  await did("a report", () => ann.write("it is all black"));
  await did("more of it", () => ann.write("since yesterday"));
  await did("something else", () => tap("other:"));
  await did("a bug", () => tap("bug:"));
  await did("a game from an ad", () => ann.write("Gold and Goblins"));
  await did("no idea", () => ann.write("a thing with trains"));
  await did("a sticker", () => ann.send("sticker"));
  await did("a long voice message", () => ann.send("voice", { seconds: 90 }));
  await did("the code", () => ann.write(`ADTRUE1-${"x".repeat(200)}`));
  await did("news", () => ann.write("/start news"));
  await did("news on", () => tap("news:on"));
  await did("news off", () => tap("news:off"));
  await did("four wishes", () => ann.write("/start more-king-on-the-wall"));
  await did("a report from a game", () => ann.write("/start bug-save-the-dog_2-1_t"));
  await did("all is well", () => tap("well"));
  for (const { what, text, buttons } of out) {
    check(!/undefined|NaN|\bnull\b/.test(text), l, what, "has a hole", text);
    for (const row of buttons)
      for (const b of row) {
        check(b.text.length <= 44, l, "a long button", b.text);
        if (row.length > 1) check(b.text.length <= 24, l, "two in a row are cut off", b.text);
      }
    if (l === "en") continue;
    /* nothing of the bot's own is left in English: names of games and of apps may stay */
    const own = Object.values(english).filter((s) => s.length > 3 && !/X/.test(s));
    check(!own.some((s) => text === s || buttons.flat().some((b) => b.text === s)), l, what, "is in English", text);
    if (l === "fa")
      check(
        text.split("\n").every((line) => !line || line.startsWith("\u200f")),
        "fa",
        what,
        "a line that begins on the left",
        text,
      );
  }
  return { ann, out, w };
};
const saids = {};
for (const l of ["en", "tr", "fa"])
  await world(l, async (tg) => {
    const { ann, out, w } = await through(l, tg);
    saids[l] = out;
    const row = tg.table.all("SELECT lang, chosen FROM langs WHERE who = ?", ann.id)[0];
    check(l === "en" ? !row : row?.lang === l && !row.chosen, l, "is kept", row);
    check(l === "en" ? !ann.menu : ann.menu?.text === MENU[l], l, "the button next to the text field", ann.menu);
    check(
      !out.some((o) => o.buttons.flat().some((b) => b.text.startsWith("\u200e"))),
      l,
      "a button under a message has the mark of the one next to the text field",
    );
    const lists = out.find((o) => o.what === "/puzzles");
    check(
      l === "en" ||
        (lists.buttons.flat()[0].text === list.find((g) => g.game === "pull-the-pin")[l].title &&
          lists.text.includes(w.stillEnglish)),
      l,
      "the list",
      lists,
    );
    check(l !== "en" || !/ · EN/.test(JSON.stringify(out)), "English has a small EN");
  });
/* the same buttons lead to the same places, whatever the language */
for (const l of ["tr", "fa"])
  saids.en.forEach((o, i) => {
    const to = (x) =>
      x.buttons
        .flat()
        .map((b) => (b.callback_data ?? b.web_app?.url ?? b.url).replace(/(text=).*/, "$1").replace(/:[mg]?\d+$/, ""))
        .sort()
        .join();
    if (!/^kind$|^more$|^\/puzzles$/.test(o.what))
      check(to(o) === to(saids[l][i]), l, o.what, "has other buttons", to(saids[l][i]), to(o));
  });

await world("chosen in Settings", async (tg) => {
  const ann = tg.person("Ann", { language: "tr" });
  await ann.write("/start");
  check(ann.said() === tr.start, "Telegram in Turkish", ann.said());
  let r = await page(tg, ann, "lang", { lang: "fa" });
  check(r.status === 200 && r.lang === "fa" && ann.menu?.text === MENU.fa, "choosing gives", r, ann.menu);
  await ann.write("/start");
  check(ann.said().includes("همه‌شون"), "Persian was chosen", ann.said());
  /* what one wishes for later doesn't change what one chose */
  await ann.write("/start more-pull-the-pin");
  check(tg.table.all("SELECT lang, chosen FROM langs")[0].lang === "fa", "the choice is lost");
  r = await page(tg, ann, "lang", { lang: "en" });
  await ann.write("/start");
  check(ann.said() === en.start && ann.menu?.text === MENU.en, "back to English", ann.said(), ann.menu);
  for (const lang of ["de", "", 7, undefined])
    check((await page(tg, ann, "lang", { lang })).status === 400, "takes", lang);
  const no = await worker.fetch(new Request(`${HERE}lang`, { method: "POST", body: '{"lang":"tr"}' }), tg.env);
  check(no.status === 403, "listens to a page that isn't in Telegram", no.status);
});
await world(
  "not live yet",
  async (tg) => {
    const ann = tg.person("Ann", { language: "fa" });
    await ann.write("/start");
    check(ann.said() === en.start && !ann.menu, "Persian shows before it is live", ann.said());
    await ann.write("/wish a thing");
    check(!tg.table.all("SELECT * FROM langs").length, "keeps a language that nobody sees");
    /* the link for whoever reads it before the others */
    await ann.write("/start language-fa");
    check(ann.said().includes("همه‌شون") && ann.menu?.text === MENU.fa, "the link gives", ann.said());
    await ann.write("/games");
    check(ann.said().includes(fa.whatLike), "and then", ann.said());
    await tg.quarter();
    check(tg.set.commands && !tg.set.commandsfa, "the menu is there too early");
  },
  { LANGS: "en" },
);
await world("no table", async (tg) => {
  tg.env.WISHES = undefined;
  const ann = tg.person("Ann", { language: "tr" });
  await ann.write("/start");
  check(ann.said() === tr.start, "without a table", ann.said());
});
await world("the menu", async (tg) => {
  await tg.quarter();
  for (const l of ["tr", "fa"]) {
    check(tg.set[`commands${l}`]?.[0].description === ALL[l].menu.games, l, "the menu", tg.set[`commands${l}`]);
    check(tg.set[`description${l}`] === ALL[l].about && tg.set[`short${l}`] === ALL[l].short, l, "the texts");
  }
  check(tg.set.commands[0].description === en.menu.games && tg.set.description === en.about, "English is overwritten");
});
await world("a card to share", async (tg) => {
  const ann = tg.person("Ann", { language: "fa" }),
    r = await page(tg, ann, "share", { game: "pull-the-pin" });
  check(r.status === 200, "a card", r);
});

/* ---------- when we write first ---------- */
await world("a letter to everybody", async (tg, levels) => {
  const all = Object.fromEntries(["en", "tr", "fa"].map((l) => [l, tg.person("Ann", { language: l })]));
  for (const ann of Object.values(all))
    await page(tg, ann, "news", { do: "on", games: ["pull-the-pin", "king-on-the-wall"] });
  const START = Date.parse("2027-02-01T12:00:00Z"),
    at = (days) => worker.scheduled({ scheduledTime: START + days * 86400e3 }, tg.env);
  await at(0);
  levels.now = {
    "pull-the-pin": { a: "1", b: "1", c: "1" },
    "king-on-the-wall": { a: "2" },
    "save-the-dog": { a: "1" },
  };
  await at(8);
  const look = (send) =>
      worker
        .fetch(
          new Request(`${HERE}look`, {
            method: "POST",
            headers: { authorization: `Bearer ${LOOK}` },
            body: JSON.stringify({ do: "news", send }),
          }),
          tg.env,
        )
        .then((r) => r.json()),
    shown = await look(true);
  check(shown.others.tr?.text.includes("Pimi Çek: 2 yeni bölüm"), "we see the Turkish one", shown.others);
  await at(8.1);
  check(all.en.said().includes("2 new levels"), "in English", all.en.said());
  check(/Pimi Çek: 2 yeni bölüm[^]*1 bölüm değişti/.test(all.tr.said()), "in Turkish", all.tr.said());
  check(all.fa.said().includes("سنجاق رو بکش: ۲ مرحله‌ی جدید"), "in Persian", all.fa.said());
});
await world("a wish is there", async (tg) => {
  const all = ["en", "tr", "fa"].map((l) => tg.person("Ann", { language: l }));
  for (const ann of all) await ann.write("/start more-pull-the-pin");
  const ask = (body) =>
      worker
        .fetch(
          new Request(`${HERE}look`, {
            method: "POST",
            headers: { authorization: `Bearer ${LOOK}` },
            body: JSON.stringify({ do: "tell", ids: [1, 2, 3], game: "pull-the-pin", text: "It is there", ...body }),
          }),
          tg.env,
        )
        .then((r) => r.json()),
    shown = await ask({ texts: { tr: "Geldi" } });
  check(shown.people === 3 && shown.langs.fa === 1 && shown.missing.join() === "fa", "shows", shown);
  check(/--fa/.test((await ask({ texts: { tr: "Geldi" }, send: true })).problem), "sends without Persian");
  check(
    !all.some((ann) => /there|Geldi/.test(ann.said()) && ann.last().above === `${SITE}pull-the-pin/index.html`),
    "one got it",
  );
  const sent = await ask({ texts: { tr: "Geldi", fa: "اومد" }, send: true });
  check(sent.sent === 3 && all[1].said() === "Geldi" && all[1].buttons()[1].text === tr.stop, "sends", sent);
  check(all[0].said() === "It is there" && all[2].said().endsWith("اومد"), "each in their own", all[2].said());
  await worker.fetch(
    new Request(`${HERE}look`, {
      method: "POST",
      headers: { authorization: `Bearer ${LOOK}` },
      body: JSON.stringify({ do: "forget", ids: [2] }),
    }),
    tg.env,
  );
  check(!tg.table.all("SELECT * FROM langs WHERE who = ?", all[1].id).length, "the language is not forgotten");
});

if (bad) (console.log(`${bad} problems`), process.exit(1));
console.log("the bot speaks en, tr and fa");
