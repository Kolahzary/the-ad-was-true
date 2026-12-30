-- The progress of people who keep their devices in step, locked with a key that never comes here.
CREATE TABLE IF NOT EXISTS entries (
  -- made from the link code, like the secret. Neither leads back to the code or to the key
  number TEXT PRIMARY KEY,
  -- SHA-256 of the secret that is needed to read, change or delete it
  hash TEXT NOT NULL,
  version INTEGER NOT NULL,
  data TEXT NOT NULL,
  -- of the last change
  day TEXT NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS entries_day ON entries (day);

-- How many were new on a day. Only against floods, and deleted when the day is over.
CREATE TABLE IF NOT EXISTS days (
  day TEXT PRIMARY KEY,
  n INTEGER NOT NULL
) WITHOUT ROWID;
