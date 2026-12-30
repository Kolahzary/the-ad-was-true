-- After table.sql: takes the wishes from before 2027 along, each once. The old tables stay as they are, so the bot from before still works.
-- Run it before the deploy, and once more after it: somebody may have made a wish in between.
INSERT INTO notes (day, kind, game, seen, topic, old)
  SELECT day, kind, CASE kind WHEN 'more' THEN wish END, seen, topic, id FROM wishes
  WHERE id NOT IN (SELECT old FROM notes WHERE old IS NOT NULL);
INSERT INTO parts (day, bunch, what, words, note)
  SELECT n.day, 'old' || w.id, 'text', w.wish, n.id FROM wishes w JOIN notes n ON n.old = w.id
  WHERE w.kind = 'new' AND NOT EXISTS (SELECT 1 FROM parts p WHERE p.note = n.id);
