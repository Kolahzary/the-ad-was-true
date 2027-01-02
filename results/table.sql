-- How levels went, from the devices where it is not switched off. One row for each result.
CREATE TABLE IF NOT EXISTS results (
  -- a random number that the device made only for this
  who TEXT NOT NULL,
  -- seconds since 1970
  at INTEGER NOT NULL,
  game TEXT NOT NULL,
  level TEXT NOT NULL,
  -- what the level was like, see tools/faces.mjs
  version TEXT NOT NULL,
  -- begun, lost, solved, or had: the stars were there before anything was sent, so nobody knows when, and after how many tries
  what TEXT NOT NULL,
  -- 1 to 3, or 0 if it isn't solved
  stars INTEGER NOT NULL,
  -- the how manieth try it was, 0 for had
  try INTEGER NOT NULL,
  -- web, telegram or app
  place TEXT NOT NULL,
  -- version of the games: the day of the build, in the app a number like 1.18
  games TEXT NOT NULL,
  -- version of the app, which may have newer games. Empty anywhere else
  app TEXT NOT NULL,
  -- the language of the games: en, tr or fa. Empty: from a version that did not say it yet
  lang TEXT NOT NULL DEFAULT '',
  -- the same result sent twice is one row. It also finds all rows of one number quickly
  PRIMARY KEY (who, game, level, version, what, try)
) WITHOUT ROWID;

-- How levels of Pull the pin and Save the dog were played. A few of each level, for each number of stars and lost ones.
CREATE TABLE IF NOT EXISTS ways (
  game TEXT NOT NULL,
  level TEXT NOT NULL,
  version TEXT NOT NULL,
  -- 1 to 3, or 0 if it was lost
  stars INTEGER NOT NULL,
  -- the same number as above
  who TEXT NOT NULL,
  -- as try.ts of the game writes it: which pins or lines and when, how it ended, tries and hints
  way TEXT NOT NULL,
  -- a device gives one of each. It also counts quickly how many there are
  PRIMARY KEY (game, level, version, stars, who)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ways_who ON ways (who);

-- What somebody thinks of a game, one row for each device and game, as it is now. Taking it back deletes the row.
CREATE TABLE IF NOT EXISTS likes (
  -- the same number as above
  who TEXT NOT NULL,
  game TEXT NOT NULL,
  -- 1: a heart, -1: "Not for me"
  heart INTEGER NOT NULL,
  -- seconds since 1970, when it came
  at INTEGER NOT NULL,
  -- web, telegram or app
  place TEXT NOT NULL,
  lang TEXT NOT NULL,
  PRIMARY KEY (who, game)
) WITHOUT ROWID;

-- How many came on a day, from everybody. Only against floods, and deleted when the day is over.
CREATE TABLE IF NOT EXISTS days (
  day TEXT PRIMARY KEY,
  n INTEGER NOT NULL
) WITHOUT ROWID;
