// Notes what people wish for, in a table of its own (table.sql). README.md in this folder says what is kept, and for how long.
import { bytes, hex, hmac } from "./sums.ts";

export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
}
export interface Table {
  prepare(sql: string): Statement;
  /** All of them or none. */
  batch(all: Statement[]): Promise<{ results: Record<string, unknown>[] }[]>;
}
export type Kind = "more" | "new";

export const LONGEST = 300,
  /** Wishes a day, from one person and from everybody. */
  EACH = 3,
  ALL = 300,
  /** Days that a wish stays after we went through it. */
  STAYS = 90;
const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);

/** What somebody wrote as plain text on one line, without signs that nobody sees or that turn the text around. */
export const clean = (text: string) =>
  text
    .normalize("NFC")
    .replace(/[\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]|\p{Cs}/gu, "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim();
/** Whether it can be noted: something to read, and not too long. */
export const fits = (wish: string) => /[\p{L}\p{N}]/u.test(wish) && [...wish].length <= LONGEST;

/** noted: also when it was there already. enough: this person had theirs for today. full: everybody together had. down: no table. */
export type Noted = "noted" | "enough" | "full" | "down";
const write = async (db: Table, who: number, kind: Kind, wish: string): Promise<Noted> => {
  const day = dayOf(Date.now());
  await db
    .prepare("INSERT INTO days (day, secret) VALUES (?1, ?2) ON CONFLICT (day) DO NOTHING")
    .bind(day, hex(crypto.getRandomValues(new Uint8Array(32))))
    .first();
  const kept = await db.prepare("SELECT secret FROM days WHERE day = ?1").bind(day).first<{ secret: string }>();
  if (!kept) return "down";
  const key = bytes(kept.secret),
    person = hex(await hmac(key, `${who}`)),
    /* the same wish twice is one: a second tap, or Telegram asking again */
    same = hex(await hmac(key, `${who} ${kind} ${wish}`)),
    /* one more is fine. Asked inside each statement, so two at the same time can't both be the last one */
    room = `(SELECT count(*) FROM marks WHERE person = ?1 AND wish = ?2) = 0
      AND (SELECT count(*) FROM marks WHERE person = ?1) < ${EACH}
      AND (SELECT count(*) FROM marks WHERE day = ?3) < ${ALL}`;
  const [before] = await db.batch([
    db
      .prepare(
        `SELECT (SELECT count(*) FROM marks WHERE person = ?1 AND wish = ?2) AS again,
          (SELECT count(*) FROM marks WHERE person = ?1) AS mine,
          (SELECT count(*) FROM marks WHERE day = ?3) AS everybody`,
      )
      .bind(person, same, day),
    /* the wish first: it looks at the marks, and the mark is what fills them */
    db
      .prepare(`INSERT INTO wishes (day, kind, wish) SELECT ?3, ?4, ?5 WHERE ${room}`)
      .bind(person, same, day, kind, wish),
    db.prepare(`INSERT INTO marks (person, wish, day) SELECT ?1, ?2, ?3 WHERE ${room}`).bind(person, same, day),
  ]);
  const { again, mine, everybody } = before.results[0] as Record<"again" | "mine" | "everybody", number>;
  return again ? "noted" : mine >= EACH ? "enough" : everybody >= ALL ? "full" : "noted";
};
/** Never throws and never waits long: the bot has to answer. */
export const note = async (db: Table | undefined, who: number, kind: Kind, wish: string): Promise<Noted> => {
  if (!db) return "down";
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      write(db, who, kind, wish),
      new Promise<Noted>((late) => (timer = setTimeout(() => late("down"), 5000))),
    ]);
  } catch {
    return "down";
  } finally {
    clearTimeout(timer);
  }
};

/** What has had its time goes: the marks of the days before with their secret, and wishes that we went through long ago. Their count stays. */
export const tidy = async (db: Table) => {
  const today = dayOf(Date.now()),
    old = dayOf(Date.now() - STAYS * 86400000);
  await db.batch([
    db.prepare("DELETE FROM marks WHERE day < ?1").bind(today),
    db.prepare("DELETE FROM days WHERE day < ?1").bind(today),
    db
      .prepare(
        `INSERT INTO counts (kind, topic, n)
          SELECT kind, coalesce(topic, CASE kind WHEN 'more' THEN wish ELSE 'something else' END), count(*)
          FROM wishes WHERE seen < ?1 GROUP BY 1, 2
          ON CONFLICT (kind, topic) DO UPDATE SET n = n + excluded.n`,
      )
      .bind(old),
    db.prepare("DELETE FROM wishes WHERE seen < ?1").bind(old),
  ]);
};
