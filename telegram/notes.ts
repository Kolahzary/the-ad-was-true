// Notes what people wish for and what they say is broken, in tables of its own (table.sql). README.md in this folder says what is kept.
export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
}
export interface Table {
  prepare(sql: string): Statement;
  /** All of them or none. */
  batch(all: Statement[]): Promise<{ results: Record<string, unknown>[] }[]>;
}
export type Kind = "more" | "new" | "bug";
/** One message that may become a note, or a piece of one. */
export interface Part {
  message: number;
  /** Several pictures sent at once have the same. */
  bunch: string;
  what: "text" | "photo" | "video" | "file" | "voice";
  words: string;
  file?: string;
}
/** Where something is broken, as far as the page knows. */
export interface Where {
  game?: string;
  level?: string;
  place?: string;
  version?: string;
}

export const LONGEST = 1000,
  /** A day, from one person: wishes, reports, and messages that may become one. And notes from everybody. */
  WISHES = 3,
  REPORTS = 10,
  PARTS = 60,
  ALL = 300;
const /** So long the bot remembers what it has asked, and so long something more belongs to the same note. In seconds. */
  ASKED = 86400,
  MORE = 600,
  /** So long somebody may take to answer a question of ours about a report. */
  BACK = 7 * 86400,
  dayOf = (at: number) => new Date(at).toISOString().slice(0, 10),
  today = () => dayOf(Date.now()),
  now = () => Math.floor(Date.now() / 1000);

/** What somebody wrote as plain text on one line, without signs that nobody sees or that turn the text around. */
export const clean = (text: string) =>
  text
    .normalize("NFC")
    .replace(/[\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]|\p{Cs}/gu, "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim();
/** Whether it can be noted: something to read, and not too long. */
export const fits = (words: string) => /[\p{L}\p{N}]/u.test(words) && [...words].length <= LONGEST;

/** Never throws and never waits long: the bot has to answer. */
export const soon = async <T>(what: () => Promise<T>, otherwise: T): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([what(), new Promise<T>((late) => (timer = setTimeout(() => late(otherwise), 5000)))]);
  } catch {
    return otherwise;
  } finally {
    clearTimeout(timer);
  }
};

/** noted: also when it was there already. enough: this person had theirs for today. full: everybody together had. gone: nothing to note
    any more. down: no table. */
export type Noted = { is: "noted"; id: number } | { is: "enough" | "full" | "gone" | "down" };

/** What the bot has asked this person last. */
export interface Talk {
  what: "new" | "bug" | "add" | "back" | "";
  about: string;
}
const QUIET: Talk = { what: "", about: "" };

export const notes = (db: Table | undefined, who: number) => {
  const ask = <T>(f: (db: Table) => Promise<T>, otherwise: T) =>
    db && who ? soon(() => f(db), otherwise) : Promise.resolve(otherwise);
  return {
    /** The bot has asked something, and the next message is the answer. */
    asks: (what: "new" | "bug" | "add" | "back", about = "") =>
      ask(async (db) => {
        await db
          .prepare(
            "INSERT INTO talks (who, at, what, about) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (who) DO UPDATE SET at = ?2, what = ?3, about = ?4",
          )
          .bind(who, now(), what, about)
          .first();
        return true;
      }, false),
    talk: () =>
      ask(async (db) => {
        const t = await db
          .prepare("SELECT at, what, about FROM talks WHERE who = ?1")
          .bind(who)
          .first<Talk & { at: number }>();
        return t && now() - t.at < ({ add: MORE, back: BACK }[t.what as string] ?? ASKED)
          ? { what: t.what, about: t.about }
          : QUIET;
      }, QUIET),
    /** Nothing is asked any more. */
    done: () =>
      ask(async (db) => {
        await db.prepare("DELETE FROM talks WHERE who = ?1").bind(who).first();
        return true;
      }, false),

    /** Keeps a message until somebody says what it is. first: false for the second picture of several, which needs no answer of its own.
        note: the bunch is a note already. */
    keep: (p: Part) =>
      ask<{ is: "kept"; first: boolean; note: number } | { is: "enough" | "down" }>(
        async (db) => {
          const [, row] = await db.batch([
            /* in one statement, so that two pictures at the same moment can't both be the first */
            db
              .prepare(
                `INSERT INTO parts (day, who, message, bunch, what, words, file, note)
                  SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, (SELECT note FROM parts WHERE who = ?2 AND bunch = ?4 AND note IS NOT NULL LIMIT 1)
                  WHERE (SELECT count(*) FROM parts WHERE who = ?2 AND day = ?1) < ${PARTS}
                  ON CONFLICT (who, message) DO NOTHING`,
              )
              .bind(today(), who, p.message, p.bunch, p.what, p.words, p.file ?? null),
            db
              .prepare(
                `SELECT note, id = (SELECT min(id) FROM parts WHERE who = ?1 AND bunch = ?3) AS first
                  FROM parts WHERE who = ?1 AND message = ?2`,
              )
              .bind(who, p.message, p.bunch),
          ]);
          const kept = row.results[0] as { note: number | null; first: number } | undefined;
          return kept ? { is: "kept", first: !!kept.first, note: kept.note ?? 0 } : { is: "enough" };
        },
        { is: "down" },
      ),
    /** The words of what was sent together. */
    words: (bunch: string) =>
      ask(async (db) => {
        const r = await db
          .prepare(
            "SELECT group_concat(words, ' ') AS words FROM (SELECT words FROM parts WHERE who = ?1 AND bunch = ?2 AND words != '' ORDER BY message)",
          )
          .bind(who, bunch)
          .first<{ words: string | null }>();
        return r?.words ?? "";
      }, ""),

    /** Makes a note of what was sent together. For more levels there is nothing sent, only the game. */
    note: (kind: Kind, bunch: string, at: Where = {}) =>
      ask<Noted>(
        async (db) => {
          const day = today(),
            some = kind === "bug" ? "kind = 'bug'" : "kind != 'bug'",
            most = kind === "bug" ? REPORTS : WISHES,
            /* the same once more: a second tap, or Telegram asking again */
            same =
              kind === "more"
                ? db
                    .prepare(
                      "SELECT id FROM notes WHERE who = ?1 AND kind = 'more' AND game = ?2 AND told IS NULL ORDER BY id DESC LIMIT 1",
                    )
                    .bind(who, at.game ?? "")
                : db
                    .prepare("SELECT note AS id FROM parts WHERE who = ?1 AND bunch = ?2 AND note IS NOT NULL LIMIT 1")
                    .bind(who, bunch),
            before = await same.first<{ id: number }>();
          if (before) return { is: "noted", id: before.id };
          const there =
              kind === "more"
                ? "NOT EXISTS (SELECT 1 FROM notes WHERE who = ?2 AND kind = 'more' AND game = ?4 AND told IS NULL AND ?8 = ?8)"
                : "EXISTS (SELECT 1 FROM parts WHERE who = ?2 AND bunch = ?8 AND note IS NULL)",
            values = [day, who, kind, at.game ?? null, at.level ?? null, at.place ?? null, at.version ?? null, bunch],
            [count, made] = await db.batch([
              db
                .prepare(
                  `SELECT (SELECT count(*) FROM notes WHERE who = ?2 AND day = ?1 AND ${some}) AS mine,
                    (SELECT count(*) FROM notes WHERE day = ?1) AS everybody`,
                )
                .bind(day, who),
              /* the limits are asked inside the statement: two at the same moment can't both be the last one */
              db
                .prepare(
                  `INSERT INTO notes (day, who, kind, game, level, place, version) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
                    WHERE (SELECT count(*) FROM notes WHERE who = ?2 AND day = ?1 AND ${some}) < ${most}
                      AND (SELECT count(*) FROM notes WHERE day = ?1) < ${ALL} AND ${there} RETURNING id`,
                )
                .bind(...values),
              ...(kind === "more"
                ? []
                : [
                    db
                      .prepare(
                        "UPDATE parts SET note = last_insert_rowid() WHERE who = ?1 AND bunch = ?2 AND note IS NULL AND changes() > 0",
                      )
                      .bind(who, bunch),
                  ]),
            ]),
            id = made.results[0]?.id as number | undefined;
          if (id) return { is: "noted", id };
          const { mine, everybody } = count.results[0] as Record<"mine" | "everybody", number>;
          if (mine >= most) return { is: "enough" };
          if (everybody >= ALL) return { is: "full" };
          /* somebody else's tap was quicker, or the person has said "Neither" */
          const other = await same.first<{ id: number }>();
          return other ? { is: "noted", id: other.id } : { is: "gone" };
        },
        { is: "down" },
      ),
    /** Something more for a note that is there. We have to look at that one again. */
    add: (id: number, bunch: string) =>
      ask(async (db) => {
        await db.batch([
          db
            .prepare(
              "UPDATE parts SET note = ?1 WHERE who = ?2 AND bunch = ?3 AND note IS NULL AND EXISTS (SELECT 1 FROM notes WHERE id = ?1 AND who = ?2)",
            )
            .bind(id, who, bunch),
          db.prepare("UPDATE notes SET seen = NULL WHERE id = ?1 AND who = ?2").bind(id, who),
        ]);
        return true;
      }, false),
    /** It was something else after all: takes it out of that note, unless it is all that the note has. */
    loose: (bunch: string) =>
      ask(async (db) => {
        await db
          .prepare(
            `UPDATE parts SET note = NULL WHERE who = ?1 AND bunch = ?2
              AND EXISTS (SELECT 1 FROM parts o WHERE o.note = parts.note AND o.bunch != ?2)`,
          )
          .bind(who, bunch)
          .first();
        return true;
      }, false),
    /** Whether this person wants no messages. */
    stopped: () =>
      ask(async (db) => !!(await db.prepare("SELECT 1 AS yes FROM silent WHERE who = ?1").bind(who).first()), false),
    /** We wrote a voice message down wrongly: only the voice counts. */
    unheard: (bunch: string) =>
      ask(async (db) => {
        await db
          .prepare("UPDATE parts SET words = '' WHERE who = ?1 AND bunch = ?2 AND what = 'voice'")
          .bind(who, bunch)
          .first();
        return true;
      }, false),
    /** "Neither": what was sent goes at once. */
    drop: (bunch: string) =>
      ask(async (db) => {
        await db.prepare("DELETE FROM parts WHERE who = ?1 AND bunch = ?2 AND note IS NULL").bind(who, bunch).first();
        return true;
      }, false),
    /** No message about this one. */
    hush: (id: number) =>
      ask(async (db) => {
        await db.prepare("UPDATE notes SET quiet = 1 WHERE id = ?1 AND who = ?2").bind(id, who).first();
        return true;
      }, false),
    /** No message ever, or again. */
    silent: (yes: boolean, why = "stop") =>
      ask(async (db) => {
        await (
          yes
            ? db
                .prepare("INSERT INTO silent (who, day, why) VALUES (?1, ?2, ?3) ON CONFLICT (who) DO NOTHING")
                .bind(who, today(), why)
            : db.prepare("DELETE FROM silent WHERE who = ?1").bind(who)
        ).first();
        return true;
      }, false),
  };
};

/** Whether the tables answer. For the status page. */
export const works = (db: Table | undefined) =>
  db
    ? soon(async () => {
        await db.batch(
          ["notes", "parts", "talks", "silent", "news", "rounds", "langs"].map((t) =>
            db.prepare(`SELECT 1 FROM ${t} LIMIT 1`),
          ),
        );
        return true;
      }, false)
    : Promise.resolve(false);

/* ---------- for us, see owner.ts ---------- */
/** Notes with all that belongs to them. new_: only those that nobody went through. */
export const list = async (db: Table, new_: boolean) =>
  (
    await db.batch([
      db.prepare(
        `SELECT n.id, n.day, n.kind, n.game, n.level, n.place, n.version, n.quiet, n.seen, n.topic, n.told, n.who IS NOT NULL AS known,
          (SELECT json_group_array(json_object('id', p.id, 'what', p.what, 'words', p.words, 'file', p.file IS NOT NULL))
            FROM (SELECT * FROM parts WHERE note = n.id ORDER BY message, id) p) AS parts
          FROM notes n ${new_ ? "WHERE n.seen IS NULL" : ""} ORDER BY n.id DESC LIMIT 500`,
      ),
    ])
  )[0].results.map((r) => ({ ...r, parts: JSON.parse(`${r.parts}`) as object[] }) as Record<string, unknown>);
/** Telegram's name for a file, only if it belongs to a note. */
export const fileOf = (db: Table, part: number) =>
  db.prepare("SELECT file, what FROM parts WHERE id = ?1 AND note IS NOT NULL").bind(part).first<{
    file: string | null;
    what: string;
  }>();
export const mark = async (db: Table, ids: number[], topic: string | null) => {
  await db.batch(
    ids.map((id) =>
      db.prepare("UPDATE notes SET seen = ?2, topic = coalesce(?3, topic) WHERE id = ?1").bind(id, today(), topic),
    ),
  );
};
const WAITS =
  "told IS NULL AND quiet = 0 AND who IS NOT NULL AND NOT EXISTS (SELECT 1 FROM silent s WHERE s.who = notes.who)";
/** The people who wait to hear about these notes, each once. */
export const waiting = async (db: Table, ids: number[], most: number) =>
  (
    await db.batch([
      db
        .prepare(
          `SELECT DISTINCT who FROM notes WHERE id IN (SELECT value FROM json_each(?1)) AND ${WAITS} ORDER BY who LIMIT ?2`,
        )
        .bind(JSON.stringify(ids), most),
    ])
  )[0].results.map((r) => r.who as number);
/** In which language we last wrote with these people. Whoever isn't in it gets English. */
export const tongues = async (db: Table, who: number[]) =>
  (
    await db.batch([
      db
        .prepare("SELECT who, lang, chosen FROM langs WHERE who IN (SELECT value FROM json_each(?1))")
        .bind(JSON.stringify(who)),
    ])
  )[0].results as { who: number; lang: string; chosen: number }[];
/** Says that this person is told, before the message goes out: rather no message than two. False: somebody else has just done it. */
export const told = async (db: Table, ids: number[], who: number, yes = true) => {
  const [r] = await db.batch([
    db
      .prepare(
        `UPDATE notes SET told = ?3 WHERE who = ?2 AND id IN (SELECT value FROM json_each(?1)) AND ${yes ? "told IS NULL" : "told = ?4"} RETURNING id`,
      )
      .bind(...[JSON.stringify(ids), who, yes ? today() : null, ...(yes ? [] : [today()])]),
  ]);
  return r.results.length > 0;
};

/** Somebody has blocked the bot. */
export const blocked = (db: Table, who: number) => notes(db, who).silent(true, "blocked");
/** For whoever asks us to: all that we have from the person of this note. */
export const forget = async (db: Table, id: number) => {
  const [, , , , gone] = await db.batch([
    db.prepare("DELETE FROM parts WHERE note = ?1 OR who = (SELECT who FROM notes WHERE id = ?1)").bind(id),
    db.prepare("DELETE FROM talks WHERE who = (SELECT who FROM notes WHERE id = ?1)").bind(id),
    db.prepare("DELETE FROM langs WHERE who = (SELECT who FROM notes WHERE id = ?1)").bind(id),
    db.prepare("DELETE FROM news WHERE who = (SELECT who FROM notes WHERE id = ?1)").bind(id),
    db.prepare("DELETE FROM notes WHERE id = ?1 OR who = (SELECT who FROM notes WHERE id = ?1) RETURNING id").bind(id),
  ]);
  return gone.results.length;
};
