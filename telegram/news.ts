// Writes to those who asked for it when there is something new: at most once a week, about the games they play and about new ones.
// What is new comes from the website itself (shared/fresh.js), so nobody writes it down by hand. The very first message waits until
// the owner has seen it: notes.mjs news.
import { fresh, type Fresh } from "../shared/fresh.js";
import { allGames, games, inLang, label, listed, rows, talk, type Env, type Game, type Said } from "./chat.ts";
import { caller } from "./connect.ts";
import { keep, langOf, live } from "./languages.ts";
import { blocked, type Table } from "./notes.ts";

const WEEK = 7 * 86400,
  /** So many people in one go, every fifteen minutes. On the free plan a Worker may ask its table 50 things each time. */
  ONCE = 12,
  /** More than these can't be told in a week. */
  MOST = 5000,
  /** A message names so many games. The rest is one tap away. */
  NAMES = 8,
  /** Nobody wants to be woken up for it: only at these hours (UTC). */
  FROM = 8,
  TO = 18;

/** lib/levels.json of the website as it is now, or nothing. */
const levels = async (site: string): Promise<Record<string, unknown> | undefined> => {
  try {
    const answer = await fetch(`${site}lib/levels.json`, {
        signal: AbortSignal.timeout(5000),
        cf: { cacheEverything: true, cacheTtl: 300 },
      } as RequestInit),
      all: unknown = answer.ok ? await answer.json() : undefined;
    return all && typeof all === "object" && !Array.isArray(all) ? (all as Record<string, unknown>) : undefined;
  } catch {
    return;
  }
};

/** What the page says about finished games, joined with what is there: { game: how many levels it had then }. 0 takes one away: they play the newer
 *  levels already. Another device that is behind says less, and takes nothing away. */
const joined = (before: Record<string, number>, says: unknown, there: object) => {
  const all = { ...before };
  if (says && typeof says === "object")
    for (const [game, n] of Object.entries(says).slice(0, 60)) {
      if (!Object.hasOwn(there, game) || !Number.isInteger(n) || n < 0 || n > 9999) continue;
      if (n) all[game] = Math.max(n as number, all[game] ?? 0);
      else delete all[game];
    }
  return all;
};

/** Switches it on or off for one person, or says whether it is on. Undefined: there is no table, or it is full.
 *  begun: the games they play, done: those they have finished. With "is" new ones are only added for somebody who has it on. */
export const news = async (
  env: Env,
  who: number,
  wants: "on" | "off" | "is",
  begun: unknown = [],
  done?: unknown,
): Promise<boolean | undefined> => {
  const db = env.WISHES;
  if (!db) return;
  try {
    if (wants === "off") {
      await db.prepare("DELETE FROM news WHERE who = ?1").bind(who).first();
      return false;
    }
    const row = await db
      .prepare("SELECT games, done FROM news WHERE who = ?1")
      .bind(who)
      .first<{ games: string; done: string }>();
    if (!row && wants === "is") return false;
    const before = row ? (JSON.parse(row.games) as string[]) : [],
      told = Array.isArray(begun) ? begun.slice(0, 60).filter((g) => typeof g === "string" && !before.includes(g)) : [],
      there = told.length || done ? ((await levels(env.SITE)) ?? {}) : {},
      all = JSON.stringify([...before, ...new Set(told.filter((g: string) => Object.hasOwn(there, g)))]),
      had = JSON.stringify(joined(row ? (JSON.parse(row.done) as Record<string, number>) : {}, done, there));
    if (row) {
      if (all !== row.games || had !== row.done)
        await db.prepare("UPDATE news SET games = ?2, done = ?3 WHERE who = ?1").bind(who, all, had).first();
      return true;
    }
    /* a letter comes days later: then it is in the same language */
    if (env.lang && env.lang !== "en") await keep(db, who, env.lang);
    /* what was new before they asked is no news for them. And whoever wanted no messages has changed their mind */
    const [made] = await db.batch([
      db
        .prepare(
          `INSERT INTO news (who, day, games, done, round)
            SELECT ?1, ?2, ?3, ?4, (SELECT coalesce(max(id), 0) FROM rounds WHERE state != 'waits')
            WHERE (SELECT count(*) FROM news) < ${MOST}
            ON CONFLICT (who) DO UPDATE SET games = ?3, done = ?4 RETURNING who`,
        )
        .bind(who, new Date().toISOString().slice(0, 10), all, had),
      db.prepare("DELETE FROM silent WHERE who = ?1").bind(who),
    ]);
    return made.results.length ? true : undefined;
  } catch {
    return;
  }
};

/** What the chat says. on: whether it is switched on now. */
export const askNews = (env: Env): Said => {
  const { w, say } = talk(env);
  return say(w.askNews, [
    [
      { text: w.yes, callback_data: "news:on" },
      { text: w.no, callback_data: "news:off" },
    ],
  ]);
};
export const saysNews = (env: Env, on: boolean | undefined): Said => {
  const { w, say, open } = talk(env);
  if (on === undefined) return say(w.notNow, [[open(w.play)]]);
  return on
    ? say(w.newsIsOn, [
        /* the page then tells which games these are, see shared/between.js */
        [
          { text: w.play, web_app: { url: `${env.SITE}?tgWebAppStartParam=news` } },
          { text: w.newsOff, callback_data: "news:off" },
        ],
      ])
    : say(w.newsIsOff, [[open(w.play), { text: w.newsOn, callback_data: "news:on" }]]);
};

/** The message for somebody who plays these games, or undefined when there is nothing for them. None at all: we don't know, so everything.
 *  had: the games they had finished, with so many levels. now: how many each has. */
export const letter = (
  env: Env,
  all: Fresh[],
  list: Game[],
  plays: string[],
  had: Record<string, number> = {},
  now: Record<string, number> = {},
): Said | undefined => {
  const { w, say, open } = talk(env),
    /* only what can be opened now */
    there = all.flatMap((f) => {
      const g = list.find((g) => g.game === f.game);
      if (!g) return [];
      /* whoever has finished the newest ones as well hears only of what has changed */
      const n = had[f.game] ?? 0,
        waits = n && f.more ? Math.max(0, (now[f.game] ?? 0) - n) : 0,
        more = n && !waits ? 0 : f.more;
      return more || f.changed ? [{ ...f, more, waits, title: g.title, still: g.still }] : [];
    }),
    theirs = there.filter((f) => !f.isNew && (!plays.length || plays.includes(f.game) || f.waits)),
    /* what somebody had finished stands first */
    old = [...theirs.filter((f) => f.waits), ...theirs.filter((f) => !f.waits)],
    made = there.filter((f) => f.isNew),
    some = [...old, ...made].slice(0, NAMES),
    rest = old.length + made.length - some.length;
  if (!some.length) return;
  const lines = some.map((f) =>
    f.isNew ? w.newGame(f.title) : f.waits ? w.hadFinished(f.title, f.waits) : w.newIn(f.title, f.more, f.changed),
  );
  return say(`${w.somethingNew}\n\n${lines.join("\n")}${rest ? `\n${w.andMore(rest)}` : ""}`, [
    ...rows(some.map((f) => open(label(f), f.game))),
    ...(rest ? [[open(w.allGames)]] : []),
    [{ text: w.noNews, callback_data: "news:off" }],
  ]);
};

interface Round {
  id: number;
  at: number;
  state: "done" | "waits" | "going";
  levels: string;
  news: string;
}
const latest = (db: Table) =>
  db.prepare("SELECT id, at, state, levels, news FROM rounds ORDER BY id DESC LIMIT 1").bind().first<Round>();

/** Every fifteen minutes: looks for something new once a week, and sends it on, a few people at a time. at: now, in milliseconds. */
export const round = async (env: Env, at: number) => {
  const { WISHES: db, BOT_TOKEN: token } = env,
    hour = new Date(at).getUTCHours(),
    secs = Math.floor(at / 1000);
  if (!db || !token || hour < FROM || hour >= TO) return;
  let last = await latest(db);
  if (last?.state === "waits" || (last?.state === "done" && secs - last.at < WEEK)) return;
  if (last?.state !== "going") {
    const live = await levels(env.SITE);
    if (!live) return;
    const { news: found, next } = fresh(last ? JSON.parse(last.levels) : undefined, live);
    if (last && !found.length) return;
    /* the first one is only what there is today. The first with news waits for the owner */
    const seen = last && (await db.prepare("SELECT 1 AS yes FROM rounds WHERE news != '[]' LIMIT 1").bind().first());
    await db
      .prepare(
        `INSERT INTO rounds (at, state, levels, news) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT coalesce(max(id), 0) FROM rounds) = ?5`,
      )
      .bind(secs, !last ? "done" : seen ? "going" : "waits", JSON.stringify(next), JSON.stringify(found), last?.id ?? 0)
      .first();
    last = await latest(db);
    if (last?.state !== "going") return;
  }
  const list = await allGames(env.SITE);
  if (!list.length) return;
  const all = JSON.parse(last.news) as Fresh[],
    now = Object.fromEntries(
      Object.entries(JSON.parse(last.levels) as Record<string, object>).map(([g, l]) => [g, Object.keys(l).length]),
    ),
    call = caller(token, fetch),
    [{ results: people }] = await db.batch([
      db
        .prepare(
          `SELECT n.who, n.games, n.done, l.lang, l.chosen FROM news n LEFT JOIN langs l ON l.who = n.who
          WHERE n.round < ?1 ORDER BY n.who LIMIT ${ONCE}`,
        )
        .bind(last.id),
    ]);
  for (const p of people as {
    who: number;
    games: string;
    done: string;
    lang: string | null;
    chosen: number | null;
  }[]) {
    /* first noted, then sent, as in owner.ts: rather no message than two */
    const mine = await db
      .prepare("UPDATE news SET round = ?1 WHERE who = ?2 AND round < ?1 RETURNING who")
      .bind(last.id, p.who)
      .first();
    const lang = langOf(env.LANGS, p.chosen && p.lang, p.lang),
      text =
        mine &&
        letter(
          { ...env, lang },
          all,
          listed(inLang(list, lang), lang),
          JSON.parse(p.games) as string[],
          JSON.parse(p.done) as Record<string, number>,
          now,
        );
    if (!text) continue;
    try {
      await call("sendMessage", { chat_id: p.who, ...text });
    } catch (e) {
      const why = (e as Error).message;
      if (/blocked by the user|user is deactivated|chat not found/i.test(why)) {
        await news(env, p.who, "off");
        await blocked(db, p.who);
        continue;
      }
      /* Telegram has said no, so nothing went out: once more in fifteen minutes */
      if (/refuses/.test(why))
        await db
          .prepare("UPDATE news SET round = ?1 WHERE who = ?2")
          .bind(last.id - 1, p.who)
          .first();
      return;
    }
  }
  if (people.length < ONCE) await db.prepare("UPDATE rounds SET state = 'done' WHERE id = ?1").bind(last.id).first();
};

/** For us: what waits or went out last, as somebody would get it who plays everything. go: the first one may go out. */
export const look = async (env: Env, go: boolean) => {
  const db = env.WISHES!,
    last = await latest(db),
    [{ results }] = await db.batch([db.prepare("SELECT count(*) AS n FROM news")]);
  if (go && last?.state === "waits")
    /* the week begins now, and not when it was found */
    await db
      .prepare("UPDATE rounds SET state = 'going', at = ?2 WHERE id = ?1 AND state = 'waits'")
      .bind(last.id, Math.floor(Date.now() / 1000))
      .first();
  return {
    state: go && last?.state === "waits" ? "going" : (last?.state ?? "nothing yet"),
    people: results[0].n,
    message: last && letter(env, JSON.parse(last.news) as Fresh[], await games(env), []),
    /* the same in the other languages that are live, for us to read */
    others: Object.fromEntries(
      last
        ? await Promise.all(
            live(env.LANGS)
              .filter((lang) => lang !== "en")
              .map(async (lang) => {
                const e = { ...env, lang };
                return [lang, letter(e, JSON.parse(last.news) as Fresh[], await games(e), [])];
              }),
          )
        : [],
    ),
  };
};
