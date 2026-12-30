// What the bot says to what people write, send and tap. What it notes is in notes.ts. Nobody needs a command: every answer has buttons.
import { known, type Known } from "./names.ts";
import { askNews, news, saysNews } from "./news.ts";
import {
  clean,
  fits,
  LONGEST,
  notes,
  REPORTS,
  WISHES,
  type Noted,
  type Part,
  type Table,
  type Where,
} from "./notes.ts";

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
  /** Cloudflare's own models: one of them writes down voice messages. Without it they are noted as they are. */
  AI?: { run(model: string, what: object): Promise<unknown> };
}
export interface Game {
  game: string;
  /** puzzles, action, ...: also the command that lists them. */
  kind?: string;
  title: string;
  text: string;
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
  from?: { id?: unknown; is_bot?: unknown };
  chat?: { id?: unknown; type?: unknown };
  [more: string]: unknown;
}
interface File {
  file_id: string;
  file_size?: number;
  mime_type?: string;
  duration?: number;
}

/** The games on the website as it is now, or none if it doesn't answer. tools/site.mjs writes the list. */
export const games = async (site: string): Promise<Game[]> => {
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
const month = (seen: string) =>
  new Date(`${seen}-01T00:00:00Z`).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" });
export const linkTo = (bot: string, game: string) => `https://t.me/${bot}?startapp=${game}`;

/** Words with buttons under them. */
export const talk = ({ SITE: site, BOT: bot }: Pick<Env, "SITE" | "BOT">) => {
  const open = (words: string, game = ""): Button => ({
      text: words,
      web_app: { url: game ? `${site}${game}/index.html` : site },
    }),
    /* the picture that any shared link to this page has */
    say = (words: string, keyboard: Button[][], picture = ""): Said => ({
      text: words,
      reply_markup: { inline_keyboard: keyboard },
      link_preview_options: picture
        ? { url: picture, prefer_large_media: true, show_above_text: true }
        : { is_disabled: true },
    }),
    pickOne = (g: Game) =>
      say(
        `${g.title}\n${g.text}`,
        [
          [open("Play", g.game)],
          [{ text: "More levels, please", callback_data: `plus:${g.game}` }],
          [
            {
              text: "Share",
              url: `https://t.me/share/url?url=${encodeURIComponent(linkTo(bot, g.game))}&text=${encodeURIComponent(g.title)}`,
            },
            open("All games"),
          ],
        ],
        `${site}${g.game}/index.html`,
      );
  return { open, say, pickOne };
};
const WISH: Button = { text: "Make a wish", callback_data: "wish" },
  BROKEN: Button = { text: "Something is broken?", callback_data: "broken" },
  PICK: Button = { text: "Pick a game", callback_data: "games" },
  capital = (s: string) => s[0].toUpperCase() + s.slice(1);

const seenLike = ({ name, seen }: Known, env: Env) => {
  const { open, say } = talk(env);
  return say(
    seen.length > 1
      ? `Ads for ${name} have shown games like these.\n\nThese are our own games. They have nothing to do with the makers of ${name}.`
      : `Ads for ${name} have shown a game like this one.\n\nThis is our own game. It has nothing to do with the makers of ${name}.`,
    /* each game with its source, never the source of another one next to it */
    seen.flatMap((a) => rows([open(a.title, a.game), { text: `Source, ${month(a.seen)}`, url: a.source }])),
  );
};
/** The progress code, sent to the bot. A long one arrives in pieces. */
const isCode = (text: string) => /ADTRUE\d+-/.test(text) || /^[\w-]{200,}\.?$/.test(text.trim());

/* ---------- wishes and reports ---------- */
const SHOW = "Show me the ad! A picture, a video, its name, or a few words.",
  ask = (env: Env) => talk(env).say(SHOW, [[{ text: "More levels for a game", callback_data: "levels" }]]);
/** Asks what is broken. where: what the page told us, if it began in a game. */
export const askBroken = (env: Env, title = "") =>
  talk(env).say(`What went wrong${title && ` in ${title}`}? A screenshot, a voice message or a few words.`, [
    [{ text: "Nothing, all is well", callback_data: "well" }],
  ]);
export const askWish = ask;
/** A start link and a page say where it was: bug-<game>_<level>_<w or a><version>. */
export const whereOf = (code: string): Where => {
  const [, game, level, place, version] = /^([a-z][a-z-]*)(?:_([\w-]*?)_([wta])([\d-]*))?$/.exec(code) ?? [];
  return game ? { game, level: level || undefined, place, version: version || undefined } : {};
};
const DOWN = "I can't note anything just now. Please try again later.",
  LOST = "I don't have that one any more. Please send it once more.";
const isDown = (env: Env) => talk(env).say(DOWN, [[talk(env).open("All games")]]),
  unknown = (env: Env) =>
    talk(env).say("I don't know that one yet. What would you like?", [
      [talk(env).open("All games")],
      [PICK],
      [WISH],
      [BROKEN],
    ]);
/** What the bot says once something is noted, or why it isn't. */
const after = async (env: Env, who: number, noted: Noted, kind: "wish" | "bug", what = "") => {
  const { open, say } = talk(env);
  if (noted.is !== "noted")
    return say(
      {
        enough:
          kind === "wish"
            ? `That's ${WISHES === 3 ? "three" : WISHES} wishes for today. Come back tomorrow with more!`
            : `That's ${REPORTS === 10 ? "ten" : REPORTS} for today, thank you! Come back tomorrow if there is more.`,
        full: "So many messages today that my notebook is full. Please try again tomorrow.",
        gone: LOST,
        down: DOWN,
      }[noted.is],
      [[open("All games")]],
    );
  const stopped = await notes(env.WISHES, who).stopped(),
    thanks = kind === "wish" ? `Noted${what && `: more levels for ${what}`}!` : "Thank you!",
    when = kind === "bug" ? "it's repaired" : what ? "they're there" : "it's there";
  return say(
    stopped ? `${thanks} You asked me not to write to you, so I won't.` : `${thanks} I'll write to you when ${when}.`,
    [
      [
        open(kind === "wish" ? "Play a game" : "Play"),
        stopped
          ? { text: "Write to me again", callback_data: "wake" }
          : { text: "No need", callback_data: `hush:${noted.id}` },
      ],
    ],
  );
};

/** What somebody sent that can be noted. words: also under a picture. no: why it can't. nothing: not for us. */
const HUGE = 20_000_000,
  SECONDS = 60;
const contentOf = (m: Message): (Omit<Part, "bunch"> & { no?: undefined }) | { no: string } | undefined => {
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
    if (large(film ?? doc)) return { no: "That one is too large for me. Send a shorter one, or a screenshot." };
    return film ? one("video", film) : one("file", doc);
  }
  if (m.voice || m.audio) {
    const v = m.voice ?? m.audio;
    if (Number(v?.duration ?? 0) > SECONDS || large(v))
      return { no: "That is a long one! Please tell me in one minute, or in a few words." };
    return one("voice", v);
  }
  if (["sticker", "document", "location", "venue", "contact", "poll", "dice", "story", "paid_media"].some((k) => m[k]))
    return { no: "I understand words, pictures, videos and voice messages." };
};

/** What the bot answers. edit: in place of the message with the button. to: as an answer to what was sent. */
export interface Answer {
  body: Said;
  edit?: boolean;
  to?: boolean;
}
/** Something that isn't a command. */
const sent = async (part: Part, env: Env, who: number, heard = ""): Promise<Answer | undefined> => {
  const { open, say, pickOne } = talk(env),
    book = notes(env.WISHES, who),
    asked = await book.talk(),
    /* a voice message that we understood is as good as written */
    text = part.what === "text" || !!heard,
    say_ = (words: string) => (heard ? `I heard: “${heard}”\n\n${words}` : words),
    list = text ? await games(env.SITE) : [],
    found = text ? known(part.words, list) : undefined,
    have = found?.own ? pickOne(found.own) : found?.seen.length ? seenLike(found, env) : undefined;
  if (text && !fits(part.words) && (asked.what || !have))
    return {
      body: say(`I can read up to ${LONGEST} characters, and there have to be words in it. Please try once more.`, [
        [open("All games")],
      ]),
    };
  const report = asked.what === "bug" || asked.what === "add" || asked.what === "back";
  /* the name of a game, and nothing was asked */
  if (have && !asked.what) {
    have.text = say_(have.text);
    if (!found!.own) have.reply_markup.inline_keyboard.push([WISH]);
    return { body: have };
  }
  if (found?.name && !have && !report)
    return { body: say("The list is not answering just now. All the games are here:", [[open("All games")]]) };
  const kept = await book.keep(part);
  if (kept.is === "down") return { body: text ? unknown(env) : isDown(env) };
  if (kept.is === "enough")
    return { body: say("That's a lot for one day! Come back tomorrow.", [[open("All games")]]) };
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
      body: say("Thanks, I've added that.", [
        [open("Play")],
        [{ text: "It's something else", callback_data: `other:${part.bunch}` }],
      ]),
    };
  }
  if (asked.what === "new") {
    await book.done();
    if (have) {
      have.text = say_(found!.own ? `We have that one already!\n\n${have.text}` : have.text);
      have.reply_markup.inline_keyboard.push([
        { text: "I mean another game: note it", callback_data: `new:${part.bunch}` },
      ]);
      return { body: have };
    }
    return {
      to: true,
      body: say(say_("Would you like to play this one?"), [
        [
          { text: "Yes, please!", callback_data: `new:${part.bunch}` },
          { text: "No", callback_data: `no:${part.bunch}` },
        ],
      ]),
    };
  }
  return { to: true, body: whatIsIt(env, part.bunch, !text, heard) };
};
const heardIt = (env: Env, heard: string, id: number, bunch: string) =>
  talk(env).say(`I heard: “${heard}”`, [
    [
      { text: "That's it", callback_data: `right:${id}` },
      { text: "Not quite", callback_data: `wrong:${bunch}` },
    ],
  ]);
const whatIsIt = (env: Env, bunch: string, seen = true, heard = "") =>
  talk(env).say(
    heard ? `I heard: “${heard}”\n\nWhat is it?` : seen ? "What is this?" : "I don't know that one. What is it?",
    [
      [{ text: seen ? "An ad I'd like to play" : "A game I'd like to play", callback_data: `new:${bunch}` }],
      [{ text: "Something is broken", callback_data: `bug:${bunch}` }],
      [{ text: "Neither", callback_data: `no:${bunch}` }],
    ],
  );

/* ---------- the lists ---------- */
const NOT_NOW = "The list of games is not answering just now. Please try again later.";
const kindsOf = (list: Game[]) => [...new Set(list.map((g) => g.kind ?? ""))];
const allKinds = (env: Env, list: Game[]) => {
  const { open, say } = talk(env),
    kinds = kindsOf(list);
  if (!list.length) return say(NOT_NOW, [[open("All games")]]);
  /* the website may still have a list without kinds */
  if (kinds.includes("")) return ofKind(env, list);
  const about = kinds.map((k) => {
    const names = list.filter((g) => g.kind === k).map((g) => g.title);
    return `${capital(k)}: ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
  });
  return say(`What would you like?\n\n${about.join("\n\n")}`, [
    ...rows(kinds.map((k) => ({ text: capital(k), callback_data: `list:${k}` }))),
    /* the start page picks one, another each time */
    [{ text: "Surprise me", web_app: { url: `${env.SITE}?tgWebAppStartParam=surprise` } }, open("All games")],
    [WISH],
  ]);
};
const ofKind = (env: Env, some: Game[], back: Button[][] = []) => {
  const { open, say } = talk(env);
  return say("Pick a game, it opens right here.", [...rows(some.map((g) => open(g.title, g.game))), ...back]);
};
/** Which game should get more levels? First the kind, then the game. */
const forMore = (env: Env, list: Game[], kind = "") => {
  const { say } = talk(env),
    kinds = kindsOf(list),
    pick = (some: Game[], more: Button[][] = []) =>
      say("Which game should get more levels?", [
        ...rows(some.map((g) => ({ text: g.title, callback_data: `more:${g.game}` }))),
        ...more,
      ]),
    some = kind ? list.filter((g) => g.kind === kind) : [];
  if (!list.length) return say(NOT_NOW, []);
  if (some.length) return pick(some, [[{ text: "Back", callback_data: "levels" }]]);
  if (kinds.includes("")) return pick(list);
  return say(
    "Which kind of game should get more levels?",
    rows(kinds.map((k) => ({ text: capital(k), callback_data: `kind:${k}` }))),
  );
};
/** One more wish for more levels of a game. */
const wantsMore = async (env: Env, who: number, game: string) => {
  const g = (await games(env.SITE)).find((g) => g.game === game);
  if (!g) return { noted: false, body: talk(env).say("That game is not there any more.", [[PICK]]) };
  const noted = await notes(env.WISHES, who).note("more", "", { game });
  return { noted: noted.is === "noted", body: await after(env, who, noted, "wish", g.title) };
};

/** Somebody tapped a button that is not a link. */
export const tapped = async (data: string, env: Env, who: number): Promise<Answer | undefined> => {
  const { open, say } = talk(env),
    book = notes(env.WISHES, who),
    at = data.indexOf(":"),
    what = at < 0 ? data : data.slice(0, at),
    which = at < 0 ? "" : data.slice(at + 1);
  /* the second is a button from before 2027, and "note" was one too */
  if (what === "wish" || data === "new") {
    return { body: (await book.asks("new")) ? ask(env) : isDown(env) };
  }
  if (what === "note") return { body: say(LOST, [[WISH]]) };
  if (what === "broken") {
    return { body: (await book.asks("bug")) ? askBroken(env) : isDown(env) };
  }
  if (what === "well") {
    await book.done();
    return { body: say("Good to hear!", [[open("Play")]]), edit: true };
  }
  if (what === "games") return { body: allKinds(env, await games(env.SITE)) };
  if (what === "list") {
    const list = await games(env.SITE),
      some = list.filter((g) => g.kind === which);
    return {
      body: some.length ? ofKind(env, some, [[{ text: "Back", callback_data: "back" }]]) : allKinds(env, list),
      edit: true,
    };
  }
  if (what === "back") return { body: allKinds(env, await games(env.SITE)), edit: true };
  if (what === "levels" || what === "kind") {
    if (what === "levels") await book.done();
    return { body: forMore(env, await games(env.SITE), which), edit: true };
  }
  if (what === "more" || what === "plus") {
    const { noted, body } = await wantsMore(env, who, which);
    /* the card of a game stays, and from a list one can try again with another one */
    return { body, edit: noted && what === "more" };
  }
  if (what === "new" || what === "bug") {
    const words = await book.words(which);
    if (isCode(words)) return { body: say(LOST, [[WISH]]) };
    const noted = await book.note(what, which);
    if (what === "new" || noted.is !== "noted")
      return { body: await after(env, who, noted, what === "new" ? "wish" : "bug"), edit: noted.is === "noted" };
    await book.asks("add", `${noted.id}`);
    const body = await after(env, who, noted, "bug");
    return { body: { ...body, text: `${body.text}\n\nWhich game is it? A few more words help.` }, edit: true };
  }
  if (what === "right") return { body: await after(env, who, { is: "noted", id: Number(which) }, "bug"), edit: true };
  if (what === "wrong") {
    await book.unheard(which);
    return {
      body: say("Then I'll listen to it instead. You can also write it in a few words.", [[open("Play")]]),
      edit: true,
    };
  }
  if (what === "no") {
    await book.drop(which);
    return { body: say("All right, I've forgotten it.", [[open("Play")], [WISH, PICK]]), edit: true };
  }
  if (what === "other") {
    await book.loose(which);
    await book.done();
    return { body: whatIsIt(env, which), edit: true };
  }
  if (what === "hush") {
    await book.hush(Number(which));
    return { body: say("Fine, I won't write about this one. It is noted all the same.", [[open("Play")]]), edit: true };
  }
  if (what === "news") {
    return { body: saysNews(env, await news(env, who, which === "on" ? "on" : "off")), edit: true };
  }
  if (what === "stop") {
    await Promise.all([book.silent(true), news(env, who, "off")]);
    return {
      body: say("I won't write to you by myself any more. You can still write to me.", [
        [{ text: "Write to me again", callback_data: "wake" }],
      ]),
    };
  }
  if (what === "wake") {
    await book.silent(false);
    return { body: say("Good, I'll write to you again when a wish is there.", [[open("Play")]]), edit: true };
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
    { open, say, pickOne } = talk(env),
    book = notes(env.WISHES, who),
    text = typeof m.text === "string" ? m.text : "",
    [, command, what] = /^\/([a-z]+)(?:@\w+)?(?:\s+(\S+))?/i.exec(text) ?? [],
    group = typeof m.media_group_id === "string" ? m.media_group_id : "",
    bunch = group ? `g${group}` : `m${m.message_id}`;
  /* the settings page with the box for the code. Telegram puts its own words behind a #, so the page is named in front of it */
  const paste = { text: "Paste my progress", web_app: { url: `${site}?tgWebAppStartParam=progress` } },
    newest = { text: "Get the newest app", url: "https://github.com/Kolahzary/the-ad-was-true/releases/latest" };
  if (text && isCode(text))
    return {
      body: say("That is your progress. I can't load it from a message: tap the button and paste it there.", [[paste]]),
    };
  if (!text.startsWith("/")) {
    const got = contentOf(m);
    if (!got) return;
    if (got.no !== undefined) return { body: say(got.no, [[PICK], [WISH], [BROKEN]]) };
    const heard = got.what === "voice" && got.file ? clean(await listen(got.file)).slice(0, LONGEST) : "";
    return sent({ ...got, words: [got.words, heard].filter(Boolean).join(" "), bunch }, env, who, heard);
  }
  /* a command ends what was asked before */
  await book.done();
  switch (command?.toLowerCase()) {
    case "start": {
      const list = what ? await games(site) : [],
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
        body: say(
          /* the picture above it already says what this is */
          "Open them all below.\n\nYou saw an ad for a game you'd love to play? Send it to me: a picture, a video or its name.",
          [[open("Play")], [PICK], [WISH], [BROKEN]],
          site,
        ),
      };
    }
    case "progress":
      return {
        body: say(
          `Bring your stars from the app or the website.

First, open Settings in the app. Is there no "Copy my progress"? Then your app is too old: get the newest one below and install it over the old one. Your progress stays. Don't uninstall the old app, that deletes your progress.
(An old app may say "Newest" there. That is only about the games.)

Then:
1. In Settings, in the app or on the website, tap "Copy my progress".
2. Come back here, tap "Paste my progress" below and paste it.
3. Tap "Load this code". If it asks, take "Keep the best of both".`,
          [[newest], [paste]],
        ),
      };
    case "app":
      return {
        body: say(
          `The app is for Android 8 or newer. No ads, and it works offline.

1. Tap the button and download the file that ends in .apk.
2. Open it. If Android asks, allow your browser to install apps.
3. Tap Install or Update.

You have the app already? Install the new one over it and your progress stays. Don't uninstall the old one first, that deletes your progress.

There is no app for the iPhone, but all the games open right here.`,
          [[newest], [open("Play here")]],
        ),
      };
    case "ads":
      return {
        body: say(
          "Send me the name of a game whose ad you saw, like Homescapes or Gold and Goblins. I look for a game of ours that you can really play like that.",
          [[open("All games")], [WISH]],
        ),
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
      return { body: allKinds(env, await games(site)) };
    default: {
      const some = (await games(site)).filter((g) => g.kind && g.kind === command?.toLowerCase());
      return {
        body: some.length ? ofKind(env, some) : unknown(env),
      };
    }
  }
};
