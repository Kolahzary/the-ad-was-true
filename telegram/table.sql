-- What people tell the bot: wishes and reports. See "What is kept" in README.md.
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  -- more: more levels for a game. new: a new game. bug: something is broken
  kind TEXT NOT NULL CHECK (kind IN ('more', 'new', 'bug')),
  -- the person's number at Telegram, to write back. Empty for wishes from before 2027
  who INTEGER,
  -- the game's folder. Empty for a new game, and for a report that was not begun in a game
  game TEXT,
  -- of a report that was begun in a game: the level, w for website, t for Telegram or a for app, and the version
  level TEXT,
  place TEXT,
  version TEXT,
  -- 1: "No need", this one gets no message
  quiet INTEGER NOT NULL DEFAULT 0,
  -- filled in by us: the day we went through it, what it is about in our own words, and the day the person was told
  seen TEXT,
  topic TEXT,
  told TEXT,
  -- its number in the table from before 2027, see move.sql
  old INTEGER UNIQUE
);
CREATE INDEX IF NOT EXISTS notes_who ON notes (who, day);
CREATE INDEX IF NOT EXISTS notes_day ON notes (day);

-- What a note is made of: words, and Telegram's name for a picture, a video or a voice message, never the file itself.
-- Without a note: somebody has sent it and not said yet what it is.
CREATE TABLE IF NOT EXISTS parts (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  who INTEGER,
  -- the number of the message, and what belongs together: several pictures sent at once
  message INTEGER,
  bunch TEXT NOT NULL,
  -- text, photo, video, file or voice
  what TEXT NOT NULL,
  words TEXT NOT NULL DEFAULT '',
  file TEXT,
  note INTEGER,
  UNIQUE (who, message)
);
CREATE INDEX IF NOT EXISTS parts_bunch ON parts (who, bunch);
CREATE INDEX IF NOT EXISTS parts_note ON parts (note);

-- What the bot has just asked somebody, so that it understands the answer. It counts for a day.
CREATE TABLE IF NOT EXISTS talks (
  who INTEGER PRIMARY KEY,
  -- seconds since 1970
  at INTEGER NOT NULL,
  -- new or bug: it waits for the first message. add: more may follow for the note in about
  what TEXT NOT NULL,
  about TEXT NOT NULL DEFAULT ''
);

-- Whoever tapped "Stop" or has blocked the bot. The bot never writes to them first.
CREATE TABLE IF NOT EXISTS silent (
  who INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  why TEXT NOT NULL
);

-- Who wants to hear about new levels and games. Nothing else is kept of them, and nothing here leads to the results of the levels.
CREATE TABLE IF NOT EXISTS news (
  who INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  -- the games they play, as JSON. []: not known
  games TEXT NOT NULL DEFAULT '[]',
  -- the last one of rounds that they got
  round INTEGER NOT NULL DEFAULT 0,
  -- the games they have finished and how many levels each had then, as JSON. A table from before gets it by hand, see README.md
  done TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS news_round ON news (round);

-- What was new, at most once a week.
CREATE TABLE IF NOT EXISTS rounds (
  id INTEGER PRIMARY KEY,
  -- seconds since 1970
  at INTEGER NOT NULL,
  -- waits: for the owner, only the very first. going: it is being sent. done
  state TEXT NOT NULL,
  -- all levels that there were, for the next time, and what was new. See shared/fresh.js
  levels TEXT NOT NULL,
  news TEXT NOT NULL
);

-- In which language the bot writes to somebody: what they chose in the Settings of the games, or what their Telegram had when they
-- wished for something or asked for news. Without a row: English, or what their Telegram says.
CREATE TABLE IF NOT EXISTS langs (
  who INTEGER PRIMARY KEY,
  lang TEXT NOT NULL,
  chosen INTEGER NOT NULL DEFAULT 0
);
