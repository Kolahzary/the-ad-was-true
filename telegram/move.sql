-- Once, after table.sql: takes the wishes from before 2027 along. Doing it again changes nothing, and the old tables stay as they are.
INSERT OR IGNORE INTO notes (id, day, kind, game, seen, topic)
  SELECT id, day, kind, CASE kind WHEN 'more' THEN wish END, seen, topic FROM wishes;
INSERT INTO parts (day, bunch, what, words, note)
  SELECT day, 'old' || id, 'text', wish, id FROM wishes
  WHERE kind = 'new' AND NOT EXISTS (SELECT 1 FROM parts WHERE bunch = 'old' || wishes.id);
