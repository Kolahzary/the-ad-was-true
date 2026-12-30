// Writes to those who asked for it when there is something new: at most once a week, about the games they play and about new ones.
// What is new comes from the website itself (shared/fresh.js), so nobody writes it down by hand. The very first message waits until
// the owner has seen it: notes.mjs news.
import { fresh, type Fresh } from "../shared/fresh.js";
import { games, rows, talk, type Env, type Game, type Said } from "./chat.ts";
import { caller } from "./connect.ts";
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

/** Switches it on or off for one person, or says whether it is on. Undefined: there is no table, or it is full.
 *  begun: the games they play. With "is" new ones are only added for somebody who has it on. */
export const news = async (
  env: Env,
  who: number,
  wants: "on" | "off" | "is",
  begun: unknown = [],
): Promise<boolean | undefined> => {
  const db = env.WISHES;
  if (!db) return;
  try {
    if (wants === "off") {
      await db.prepare("DELETE FROM news WHERE who = ?1").bind(who).first();
      return false;
    }
    const row = await db.prepare("SELECT games FROM news WHERE who = ?1").bind(who).first<{ games: string }>();
    if (!row && wants === "is") return false;
    const before = row ? (JSON.parse(row.games) as string[]) : [],
      told = Array.isArray(begun) ? begun.slice(0, 60).filter((g) => typeof g === "string" && !before.includes(g)) : [],
      there = told.length ? ((await levels(env.SITE)) ?? {}) : {},
      all = JSON.stringify([...before, ...new Set(told.filter((g: string) => Object.hasOwn(there, g)))]);
    if (row) {
      if (all !== row.games) await db.prepare("UPDATE news SET games = ?2 WHERE who = ?1").bind(who, all).first();
      return true;
    }
    /* what was new before they asked is no news for them. And whoever wanted no messages has changed their mind */
    const [made] = await db.batch([
      db
        .prepare(
          `INSERT INTO news (who, day, games, round)
            SELECT ?1, ?2, ?3, (SELECT coalesce(max(id), 0) FROM rounds WHERE state != 'waits')
            WHERE (SELECT count(*) FROM news) < ${MOST}
            ON CONFLICT (who) DO UPDATE SET games = ?3 RETURNING who`,
        )
        .bind(who, new Date().toISOString().slice(0, 10), all),
      db.prepare("DELETE FROM silent WHERE who = ?1").bind(who),
    ]);
    return made.results.length ? true : undefined;
  } catch {
    return;
  }
};

/** What the chat says. on: whether it is switched on now. */
export const askNews = (env: Env): Said =>
  talk(env).say(
    "Shall I write to you when there is something new? New levels in the games you play, and new games. Once a week at most.",
    [
      [
        { text: "Yes, please!", callback_data: "news:on" },
        { text: "No", callback_data: "news:off" },
      ],
    ],
  );
export const saysNews = (env: Env, on: boolean | undefined): Said => {
  const { say, open } = talk(env);
  if (on === undefined) return say("That doesn't work just now. Please try again later.", [[open("Play")]]);
  return on
    ? say("Good! I'll write to you when there is something new.", [
        /* the page then tells which games these are, see shared/between.js */
        [
          { text: "Play", web_app: { url: `${env.SITE}?tgWebAppStartParam=news` } },
          { text: "Switch it off", callback_data: "news:off" },
        ],
      ])
    : say("All right, no news from me.", [[open("Play"), { text: "Switch it on again", callback_data: "news:on" }]]);
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** The message for somebody who plays these games, or undefined when there is nothing for them. None at all: we don't know, so everything. */
export const letter = (env: Env, all: Fresh[], list: Game[], plays: string[]): Said | undefined => {
  const { say, open } = talk(env),
    /* only what can be opened now */
    there = all.flatMap((f) => {
      const g = list.find((g) => g.game === f.game);
      return g ? [{ ...f, title: g.title }] : [];
    }),
    old = there.filter((f) => !f.isNew && (!plays.length || plays.includes(f.game))),
    made = there.filter((f) => f.isNew),
    some = [...old, ...made].slice(0, NAMES),
    rest = old.length + made.length - some.length;
  if (!some.length) return;
  const lines = some.map((f) =>
    f.isNew
      ? `${f.title}: a new game`
      : `${f.title}: ${[
          f.more && count(f.more, "new level", "new levels"),
          f.changed && `${count(f.changed, "level has", "levels have")} changed`,
        ]
          .filter(Boolean)
          .join(", ")}`,
  );
  return say(
    `There is something new!\n\n${lines.join("\n")}${rest ? `\nAnd ${count(rest, "more game", "more games")}` : ""}`,
    [
      ...rows(some.map((f) => open(f.title, f.game))),
      ...(rest ? [[open("All games")]] : []),
      [{ text: "No more news", callback_data: "news:off" }],
    ],
  );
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
  const list = await games(env.SITE);
  if (!list.length) return;
  const all = JSON.parse(last.news) as Fresh[],
    call = caller(token, fetch),
    [{ results: people }] = await db.batch([
      db.prepare(`SELECT who, games FROM news WHERE round < ?1 ORDER BY who LIMIT ${ONCE}`).bind(last.id),
    ]);
  for (const p of people as { who: number; games: string }[]) {
    /* first noted, then sent, as in owner.ts: rather no message than two */
    const mine = await db
      .prepare("UPDATE news SET round = ?1 WHERE who = ?2 AND round < ?1 RETURNING who")
      .bind(last.id, p.who)
      .first();
    const text = mine && letter(env, all, list, JSON.parse(p.games) as string[]);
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
    message: last && letter(env, JSON.parse(last.news) as Fresh[], await games(env.SITE), []),
  };
};
