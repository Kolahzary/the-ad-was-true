-- Once, for a table from before the games had languages: wrangler d1 execute results --remote --file language.sql
ALTER TABLE results ADD COLUMN lang TEXT NOT NULL DEFAULT '';
