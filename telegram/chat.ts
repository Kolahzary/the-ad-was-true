// What the bot says to what people write, send and tap. What it notes is in notes.ts. Nobody needs a command: every answer has buttons.
import { keep, turned, words, type Lang } from "./languages.ts";
import type { Words } from "./words/en.ts";
import { known, type Known } from "./names.ts";
import { askNews, news, saysNews } from "./news.ts";
import { clean, fits, LONGEST, notes, type Noted, type Part, type Table, type Where } from "./notes.ts";

export interface Env {
  /** The bot's token from @BotFather. Without one the bot is deaf. */
  BOT_TOKEN?: string;
  /** Where the games are, with a slash at the end. */
  SITE: string;
  /** The bot's username, for links to it. */
  BOT: string;
  /** The Worker's own address, with a slash at the end. */
  HERE: string;
  /** Where wishes and reports are noted. Without it the bot says that it can't. */
  WISHES?: Table;
  /** What the owner has to show, see owner.ts. Without it nobody can look. */
  LOOK?: string;
  /** The languages everybody gets by themselves, with spaces between: "en tr fa". Without it only English. */
  LANGS?: string;
  /** The language of whoever the bot is talking to. Not a setting: worker.ts fills it in. */
  lang?: Lang;
  /** Cloudflare's own models: one of them writes down voice messages. Without it they are noted as they are. */
  AI?: { run(model: string, what: object): Promise<unknown> };
}
export interface Game {
  game: string;
  /** puzzles, action, ...: also the command that lists them. */
  kind?: string;
  title: string;
  text: string;
  /** The same in another language, if the game itself is translated. */
  tr?: { title: string; text: string };
  fa?: { title: string; text: string };
  /** Made in this language, and in no other: only who speaks it finds it in a list. Its link opens it for everybody. */
  only?: string;
  /** What it is called in any language, to find it. */
  names?: string[];
  /** It is still in English for whoever the bot is talking to. */
  still?: boolean;
}
export type Button = { text: string } & ({ web_app: { url: string } } | { url: string } | { callback_data: string });
/** What goes to Telegram, without the chat. */
export type Said = { text: string; reply_markup: { inline_keyboard: Button[][] }; link_preview_options: object };
export interface Message {
  message_id?: number;
  text?: unknown;
  caption?: unknown;
  media_group_id?: unknown;
  photo?: File[];
  video?: File;
  animation?: File;
  video_note?: File;
  document?: File;
  voice?: File;
  audio?: File;
  from?: { id?: unknown; is_bot?: unknown; language_code?: unknown };
  chat?: { id?: unknown; type?: unknown };
  [more: string]: unknown;
}
interface File {
  file_id: string;
  file_size?: number;
  mime_type?: string;
  duration?: number;
}

/** The list for somebody with this language: translated games come first, with their own names. */
export const inLang = (list: Game[], lang: Lang = "en"): Game[] => {
  const all = list.map((g) => {
    const mine = lang === "en" ? undefined : g[lang];
    return {
      ...g,
      ...mine,
      names: [g, g.tr, g.fa].flatMap((n) => n?.title ?? []),
      still: lang !== "en" && !mine && g.only !== lang,
    };
  });
  return [...all.filter((g) => !g.still), ...all.filter((g) => g.still)];
};
export const games = async (env: Pick<Env, "SITE" | "lang">) => inLang(await allGames(env.SITE), env.lang);
/** Without the games that are made in a language that somebody doesn't speak. */
export const listed = (list: Game[], lang: Lang = "en") => list.filter((g) => !g.only || g.only === lang);
const gamesFor = async (env: Env) => listed(await games(env), env.lang);
/** What stands on a button for a game. */
export const label = (g: Pick<Game, "title" | "still">) => (g.still ? `${g.title} · EN` : g.title);
/** The games on the website as it is now, or none if it doesn't answer. tools/site.mjs writes the list. */
export const allGames = async (site: string): Promise<Game[]> => {
  try {
    const answer = await fetch(`${site}previews/games.json`, {
        signal: AbortSignal.timeout(5000),
        /* Cloudflare's own: ask the website once in five minutes at most */
        cf: { cacheEverything: true, cacheTtl: 300 },
      } as RequestInit),
      list = answer.ok ? await answer.json() : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/** Two names next to each other where both fit on a small phone. */
export const rows = (buttons: Button[]) => {
  const out: Button[][] = [];
  for (const b of buttons) {
    const last = out.at(-1);
    if (last?.length === 1 && last[0].text.length <= 18 && b.text.length <= 18) last.push(b);
    else out.push([b]);
  }
  return out;
};
const month = (seen: string, lang: Lang = "en") =>
  new Date(`${seen}-01T00:00:00Z`).toLocaleDateString(lang === "fa" ? "fa-IR-u-ca-gregory" : lang, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const linkTo = (bot: string, game: string) => `https://t.me/${bot}?startapp=${game}`;

/** Words with buttons under them. */
export const talk = ({ SITE: site, BOT: bot, lang }: Pick<Env, "SITE" | "BOT" | "lang">) => {
  const w = words(lang),
    open = (what: string, game = ""): Button => ({
      text: what,
      web_app: { url: game ? `${site}${game}/index.html` : site },
    }),
    /* the picture that any shared link to this page has */
    say = (what: string, keyboard: Button[][], picture = ""): Said => ({
      text: turned(what, lang),
      reply_markup: { inline_keyboard: keyboard },
      link_preview_options: picture
        ? { url: picture, prefer_large_media: true, show_above_text: true }
        : { is_disabled: true },
    }),
    pickOne = (g: Game) =>
      say(
        `${g.title}\n${g.text}`,
        [
          [open(w.play, g.game)],
          [{ text: w.moreLevels, callback_data: `plus:${g.game}` }],
          [
            {
              text: w.share,
              url: `https://t.me/share/url?url=${encodeURIComponent(linkTo(bot, g.game))}&text=${encodeURIComponent(g.title)}`,
            },
            open(w.allGames),
          ],
        ],
        `${site}${g.game}/index.html`,
      );
  return {
    w,
    open,
    say,
    pickOne,
    WISH: { text: w.wish, callback_data: "wish" } as Button,
    BROKEN: { text: w.isBroken, callback_data: "broken" } as Button,
    PICK: { text: w.pick, callback_data: "games" } as Button,
  };
};
/** A new kind has no words yet. */
const kindName = (env: Env, k: string) => words(env.lang).kinds[k] ?? k[0].toUpperCase() + k.slice(1),
  someStill = (env: Env, list: Game[]) => (list.some((g) => g.still) ? `\n\n${words(env.lang).stillEnglish}` : "");

const seenLike = ({ name, seen }: Known, env: Env) => {
  const { w, open, say } = talk(env);
  return say(
    w.seenLike(name!, seen.length > 1),
    /* each game with its source, never the source of another one next to it */
    seen.flatMap((a) => rows([open(label(a), a.game), { text: w.source(month(a.seen, env.lang)), url: a.source }])),
  );
};
/** A link code, or a progress code from before 2027, sent to the bot. Whoever has it has the progress: it is never noted. A long one arrives
    in pieces. */
const isCode = (text: string) => /AD(TRUE|LINK)\d+-/i.test(text) || /^[\w-]{200,}\.?$/.test(text.trim());

/* ---------- wishes and reports ---------- */
const ask = (env: Env) => {
  const { w, say } = talk(env);
  return say(w.showAd, [[{ text: w.levelsForGame, callback_data: "levels" }]]);
};
/** Asks what is broken. where: what the page told us, if it began in a game. */
const askBroken = (env: Env, title = "") => {
  const { w, say } = talk(env);
  return say(w.wentWrong(title), [[{ text: w.allWell, callback_data: "well" }]]);
};
/** A start link and a page say where it was: bug-<game>_<level>_<w or a><version>. */
export const whereOf = (code: string): Where => {
  const [, game, level, place, version] = /^([a-z][a-z-]*)(?:_([\w-]*?)_([wta])([\d-]*))?$/.exec(code) ?? [];
  return game ? { game, level: level || undefined, place, version: version || undefined } : {};
};
const isDown = (env: Env) => {
    const { w, open, say } = talk(env);
    return say(w.down, [[open(w.allGames)]]);
  },
  unknown = (env: Env) => {
    const { w, open, say, PICK, WISH, BROKEN } = talk(env);
    return say(w.dontKnowYet, [[open(w.allGames)], [PICK], [WISH], [BROKEN]]);
  };
/** What the bot says once something is noted, or why it isn't. */
const after = async (env: Env, who: number, noted: Noted, kind: "wish" | "bug", what = "") => {
  const { w, open, say } = talk(env);
  if (noted.is !== "noted")
    return say(
      {
        enough: kind === "wish" ? w.enoughWishes : w.enoughReports,
        full: w.full,
        gone: w.lost,
        down: w.down,
      }[noted.is],
      [[open(w.allGames)]],
    );
  /* so that we write back in the same language */
  if (env.lang && env.lang !== "en") await keep(env.WISHES, who, env.lang);
  const stopped = await notes(env.WISHES, who).stopped(),
    thanks = kind === "bug" ? w.thanks : what ? w.notedMore(what) : w.noted,
    when = kind === "bug" ? w.whenRepaired : what ? w.whenLevels : w.whenGame;
  return say(`${thanks} ${stopped ? w.wontWrite : when}`, [
    [
      open(kind === "wish" ? w.playGame : w.play),
      stopped ? { text: w.writeAgain, callback_data: "wake" } : { text: w.noNeed, callback_data: `hush:${noted.id}` },
    ],
  ]);
};

/** What somebody sent that can be noted. words: also under a picture. no: why it can't. nothing: not for us. */
const HUGE = 20_000_000,
  SECONDS = 60;
const contentOf = (m: Message, w: Words): (Omit<Part, "bunch"> & { no?: undefined }) | { no: string } | undefined => {
  const caption = typeof m.caption === "string" ? clean(m.caption).slice(0, LONGEST) : "",
    one = (what: Part["what"], f: File | undefined) =>
      f && {
        message: Number(m.message_id),
        what,
        words: caption,
        file: `${f.file_id}`,
      },
    large = (f: File | undefined) => Number(f?.file_size ?? 0) > HUGE;
  if (typeof m.text === "string") return { message: Number(m.message_id), what: "text", words: clean(m.text) };
  if (Array.isArray(m.photo) && m.photo.length) return one("photo", m.photo.findLast((p) => !large(p)) ?? m.photo[0]);
  /* a GIF is a document as well, so this comes first */
  const film = m.video ?? m.animation ?? m.video_note,
    doc = m.document,
    seen = /^(image|video)\//.test(`${doc?.mime_type}`);
  if (film || (doc && seen)) {
    if (large(film ?? doc)) return { no: w.tooLarge };
    return film ? one("video", film) : one("file", doc);
  }
  if (m.voice || m.audio) {
    const v = m.voice ?? m.audio;
    if (Number(v?.duration ?? 0) > SECONDS || large(v)) return { no: w.tooLong };
    return one("voice", v);
  }
  if (["sticker", "document", "location", "venue", "contact", "poll", "dice", "story", "paid_media"].some((k) => m[k]))
    return { no: w.understand };
};

/** What the bot answers. edit: in place of the message with the button. to: as an answer to what was sent. */
export interface Answer {
  body: Said;
  edit?: boolean;
  to?: boolean;
}
/** Something that isn't a command. */
const sent = async (part: Part, env: Env, who: number, heard = ""): Promise<Answer | undefined> => {
  const { w, open, say, pickOne, WISH } = talk(env),
    book = notes(env.WISHES, who),
    asked = await book.talk(),
    /* a voice message that we understood is as good as written */
    text = part.what === "text" || !!heard,
    say_ = (words: string) => (heard ? `${w.heard(heard)}\n\n${words}` : words),
    list = text ? await games(env) : [],
    found = text ? known(part.words, list) : undefined,
    have = found?.own ? pickOne(found.own) : found?.seen.length ? seenLike(found, env) : undefined;
  if (text && !fits(part.words) && (asked.what || !have))
    return {
      body: say(w.tooManyWords(LONGEST), [[open(w.allGames)]]),
    };
  const report = asked.what === "bug" || asked.what === "add" || asked.what === "back";
  /* the name of a game, and nothing was asked */
  if (have && !asked.what) {
    have.text = say_(have.text);
    if (!found!.own) have.reply_markup.inline_keyboard.push([WISH]);
    return { body: have };
  }
  if (found?.name && !have && !report) return { body: say(w.listDownAll, [[open(w.allGames)]]) };
  const kept = await book.keep(part);
  if (kept.is === "down") return { body: text ? unknown(env) : isDown(env) };
  if (kept.is === "enough") return { body: say(w.tooMuch, [[open(w.allGames)]]) };
  if (kept.is !== "kept") return;
  /* the second of several pictures, or Telegram sending it again */
  if (!kept.first || kept.note) return;
  if (asked.what === "bug") {
    const at = JSON.parse(asked.about || "{}") as Where,
      noted = await book.note("bug", part.bunch, at.game ? at : { game: (found?.own || undefined)?.game });
    if (noted.is === "noted") {
      await book.asks("add", `${noted.id}`);
      /* it is noted already: whoever doesn't answer has told us all the same */
      if (heard) return { body: heardIt(env, heard, noted.id, part.bunch), to: true };
    }
    return { body: await after(env, who, noted, "bug"), to: true };
  }
  if (report) {
    await book.add(Number(asked.about), part.bunch);
    if (heard) return { body: heardIt(env, heard, Number(asked.about), part.bunch), to: true };
    return {
      to: true,
      body: say(w.added, [[open(w.play)], [{ text: w.somethingElse, callback_data: `other:${part.bunch}` }]]),
    };
  }
  if (asked.what === "new") {
    await book.done();
    if (have) {
      have.text = say_(found!.own ? `${turned(w.haveIt, env.lang)}\n\n${have.text}` : have.text);
      have.reply_markup.inline_keyboard.push([{ text: w.otherGame, callback_data: `new:${part.bunch}` }]);
      return { body: have };
    }
    return {
      to: true,
      body: say(say_(w.wouldLike), [
        [
          { text: w.yes, callback_data: `new:${part.bunch}` },
          { text: w.no, callback_data: `no:${part.bunch}` },
        ],
      ]),
    };
  }
  return { to: true, body: whatIsIt(env, part.bunch, !text, heard) };
};
const heardIt = (env: Env, heard: string, id: number, bunch: string) => {
  const { w, say } = talk(env);
  return say(w.heard(heard), [
    [
      { text: w.thatsIt, callback_data: `right:${id}` },
      { text: w.notQuite, callback_data: `wrong:${bunch}` },
    ],
  ]);
};
const whatIsIt = (env: Env, bunch: string, seen = true, heard = "") => {
  const { w, say } = talk(env);
  return say(heard ? `${w.heard(heard)}\n\n${w.whatIsIt}` : seen ? w.whatIsThis : w.dontKnow, [
    [{ text: seen ? w.anAd : w.aGame, callback_data: `new:${bunch}` }],
    [{ text: w.broken, callback_data: `bug:${bunch}` }],
    [{ text: w.neither, callback_data: `no:${bunch}` }],
  ]);
};

/* ---------- the lists ---------- */
const kindsOf = (list: Game[]) => [...new Set(list.map((g) => g.kind ?? ""))];
const allKinds = (env: Env, list: Game[]) => {
  const { w, open, say, WISH } = talk(env),
    kinds = kindsOf(list);
  if (!list.length) return say(w.listDown, [[open(w.allGames)]]);
  /* the website may still have a list without kinds */
  if (kinds.includes("")) return ofKind(env, list);
  const about = kinds.map((k) => {
    const names = list.filter((g) => g.kind === k).map((g) => g.title);
    return w.kindHas(
      kindName(env, k),
      names.slice(0, 3).join(env.lang === "fa" ? "، " : ", "),
      Math.max(0, names.length - 3),
    );
  });
  return say(`${w.whatLike}\n\n${about.join("\n\n")}`, [
    ...rows(kinds.map((k) => ({ text: kindName(env, k), callback_data: `list:${k}` }))),
    /* the start page picks one, another each time */
    [{ text: w.surprise, web_app: { url: `${env.SITE}?tgWebAppStartParam=surprise` } }, open(w.allGames)],
    [WISH],
  ]);
};
const ofKind = (env: Env, some: Game[], back: Button[][] = []) => {
  const { w, open, say } = talk(env);
  return say(w.pickOne + someStill(env, some), [...rows(some.map((g) => open(label(g), g.game))), ...back]);
};
/** Which game should get more levels? First the kind, then the game. */
const forMore = (env: Env, list: Game[], kind = "") => {
  const { w, say } = talk(env),
    kinds = kindsOf(list),
    pick = (some: Game[], more: Button[][] = []) =>
      say(w.whichMore, [...rows(some.map((g) => ({ text: label(g), callback_data: `more:${g.game}` }))), ...more]),
    some = kind ? list.filter((g) => g.kind === kind) : [];
  if (!list.length) return say(w.listDown, []);
  if (some.length) return pick(some, [[{ text: w.back, callback_data: "levels" }]]);
  if (kinds.includes("")) return pick(list);
  return say(w.whichKind, rows(kinds.map((k) => ({ text: kindName(env, k), callback_data: `kind:${k}` }))));
};
/** One more wish for more levels of a game. */
const wantsMore = async (env: Env, who: number, game: string) => {
  const g = (await games(env)).find((g) => g.game === game);
  if (!g) return { noted: false, body: talk(env).say(words(env.lang).gone, [[talk(env).PICK]]) };
  const noted = await notes(env.WISHES, who).note("more", "", { game });
  return { noted: noted.is === "noted", body: await after(env, who, noted, "wish", g.title) };
};

/** Somebody tapped a button that is not a link. */
export const tapped = async (data: string, env: Env, who: number): Promise<Answer | undefined> => {
  const { w, open, say, WISH, PICK } = talk(env),
    book = notes(env.WISHES, who),
    at = data.indexOf(":"),
    what = at < 0 ? data : data.slice(0, at),
    which = at < 0 ? "" : data.slice(at + 1);
  /* the second is a button from before 2027, and "note" was one too */
  if (what === "wish" || data === "new") {
    return { body: (await book.asks("new")) ? ask(env) : isDown(env) };
  }
  if (what === "note") return { body: say(w.lost, [[WISH]]) };
  if (what === "broken") {
    return { body: (await book.asks("bug")) ? askBroken(env) : isDown(env) };
  }
  if (what === "well") {
    await book.done();
    return { body: say(w.good, [[open(w.play)]]), edit: true };
  }
  if (what === "games") return { body: allKinds(env, await gamesFor(env)) };
  if (what === "list") {
    const list = await gamesFor(env),
      some = list.filter((g) => g.kind === which);
    return {
      body: some.length ? ofKind(env, some, [[{ text: w.back, callback_data: "back" }]]) : allKinds(env, list),
      edit: true,
    };
  }
  if (what === "back") return { body: allKinds(env, await gamesFor(env)), edit: true };
  if (what === "levels" || what === "kind") {
    if (what === "levels") await book.done();
    return { body: forMore(env, await gamesFor(env), which), edit: true };
  }
  if (what === "more" || what === "plus") {
    const { noted, body } = await wantsMore(env, who, which);
    /* the card of a game stays, and from a list one can try again with another one */
    return { body, edit: noted && what === "more" };
  }
  if (what === "new" || what === "bug") {
    const words = await book.words(which);
    if (isCode(words)) return { body: say(w.lost, [[WISH]]) };
    const noted = await book.note(what, which);
    if (what === "new" || noted.is !== "noted")
      return { body: await after(env, who, noted, what === "new" ? "wish" : "bug"), edit: noted.is === "noted" };
    await book.asks("add", `${noted.id}`);
    const body = await after(env, who, noted, "bug");
    return { body: { ...body, text: `${body.text}\n\n${turned(w.whichGame, env.lang)}` }, edit: true };
  }
  if (what === "right") return { body: await after(env, who, { is: "noted", id: Number(which) }, "bug"), edit: true };
  if (what === "wrong") {
    await book.unheard(which);
    return {
      body: say(w.listen, [[open(w.play)]]),
      edit: true,
    };
  }
  if (what === "no") {
    await book.drop(which);
    return { body: say(w.forgotten, [[open(w.play)], [WISH, PICK]]), edit: true };
  }
  if (what === "other") {
    await book.loose(which);
    await book.done();
    return { body: whatIsIt(env, which), edit: true };
  }
  if (what === "hush") {
    await book.hush(Number(which));
    return { body: say(w.hushed, [[open(w.play)]]), edit: true };
  }
  if (what === "news") {
    return { body: saysNews(env, await news(env, who, which === "on" ? "on" : "off")), edit: true };
  }
  if (what === "stop") {
    await Promise.all([book.silent(true), news(env, who, "off")]);
    return {
      body: say(w.stopped, [[{ text: w.writeAgain, callback_data: "wake" }]]),
    };
  }
  if (what === "wake") {
    await book.silent(false);
    return { body: say(w.awake, [[open(w.play)]]), edit: true };
  }
};

/** Somebody wrote or sent something. */
export const answer = async (
  m: Message,
  env: Env,
  who: number,
  /** Writes down a voice message. Nothing if it can't. */
  listen: (file: string) => Promise<string> = async () => "",
): Promise<Answer | undefined> => {
  const { SITE: site } = env,
    { w, open, say, pickOne, WISH, BROKEN, PICK } = talk(env),
    book = notes(env.WISHES, who),
    text = typeof m.text === "string" ? m.text : "",
    [, command, what] = /^\/([a-z]+)(?:@\w+)?(?:\s+(\S+))?/i.exec(text) ?? [],
    group = typeof m.media_group_id === "string" ? m.media_group_id : "",
    bunch = group ? `g${group}` : `m${m.message_id}`;
  /* the settings page with the box for the code. Telegram puts its own words behind a #, so the page is named in front of it */
  const paste = { text: w.settings, web_app: { url: `${site}?tgWebAppStartParam=progress` } },
    newest = { text: w.newest, url: "https://github.com/Kolahzary/the-ad-was-true/releases/latest" };
  if (text && isCode(text))
    return {
      body: say(w.isCode, [[paste]]),
    };
  if (!text.startsWith("/")) {
    const got = contentOf(m, w);
    if (!got) return;
    if (got.no !== undefined) return { body: say(got.no, [[PICK], [WISH], [BROKEN]]) };
    const heard = got.what === "voice" && got.file ? clean(await listen(got.file)).slice(0, LONGEST) : "";
    return sent({ ...got, words: [got.words, heard].filter(Boolean).join(" "), bunch }, env, who, heard);
  }
  /* a command ends what was asked before */
  await book.done();
  switch (command?.toLowerCase()) {
    case "start": {
      const list = what ? await games(env) : [],
        /* t.me/<bot>?start=pull-the-pin */
        g = list.find((g) => g.game === what),
        more = /^more-(.+)$/.exec(what ?? "")?.[1];
      if (g) return { body: pickOne(g) };
      /* from the website and the app: more-<game>, wish, bug or bug-<game>_<level>_<version> */
      if (more && list.some((g) => g.game === more)) return { body: (await wantsMore(env, who, more)).body };
      if (what === "wish") {
        return { body: (await book.asks("new")) ? ask(env) : isDown(env) };
      }
      if (what === "news") return { body: askNews(env) };
      if (what === "bug" || what?.startsWith("bug-")) {
        const at = whereOf(what.slice(4)),
          of = list.find((g) => g.game === at.game);
        return {
          body: (await book.asks("bug", of ? JSON.stringify(at) : "")) ? askBroken(env, of?.title) : isDown(env),
        };
      }
      return {
        body: say(w.start, [[open(w.play)], [PICK], [WISH], [BROKEN]], site),
      };
    }
    case "progress":
      return {
        body: say(w.progress, [[newest], [paste]]),
      };
    case "app":
      return {
        body: say(w.app, [[newest], [open(w.playHere)]]),
      };
    case "ads":
      return {
        body: say(w.ads, [[open(w.allGames)], [WISH]]),
      };
    case "wish": {
      if (!(await book.asks("new"))) return { body: isDown(env) };
      const words = clean(text.replace(/^\S+/, ""));
      return words ? sent({ message: Number(m.message_id), bunch, what: "text", words }, env, who) : { body: ask(env) };
    }
    case "bug": {
      if (!(await book.asks("bug"))) return { body: isDown(env) };
      const words = clean(text.replace(/^\S+/, ""));
      return words
        ? sent({ message: Number(m.message_id), bunch, what: "text", words }, env, who)
        : { body: askBroken(env) };
    }
    case "games":
      return { body: allKinds(env, await gamesFor(env)) };
    default: {
      const some = (await gamesFor(env)).filter((g) => g.kind && g.kind === command?.toLowerCase());
      return {
        body: some.length ? ofKind(env, some) : unknown(env),
      };
    }
  }
};
