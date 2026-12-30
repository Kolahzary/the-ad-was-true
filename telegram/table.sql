-- What people wish for. No name, no number, no chat.
CREATE TABLE IF NOT EXISTS wishes (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  -- more: more levels, and wish is the game's folder. new: a new game, and wish is what somebody wrote
  kind TEXT NOT NULL CHECK (kind IN ('more', 'new')),
  wish TEXT NOT NULL CHECK (length(wish) BETWEEN 1 AND 300),
  -- filled in by us: the day we went through it, and what it counts as, in our own words
  seen TEXT,
  topic TEXT
);
CREATE INDEX IF NOT EXISTS wishes_seen ON wishes (seen);

-- What stays of the wishes that are deleted.
CREATE TABLE IF NOT EXISTS counts (
  kind TEXT NOT NULL,
  topic TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (kind, topic)
) WITHOUT ROWID;

-- Only against floods, and deleted when the day is over: a random secret for the day, and marks that are made with it.
CREATE TABLE IF NOT EXISTS days (
  day TEXT PRIMARY KEY,
  secret TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS marks (
  person TEXT NOT NULL,
  wish TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (person, wish)
) WITHOUT ROWID;
