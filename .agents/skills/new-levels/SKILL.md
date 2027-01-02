---
name: new-levels
description: Make a set of new levels for a game that already exists. Use it when a game is good but too short, or when players or the owner ask for more levels.
---

# A set of new levels

Only for games that are clear, fair and fun but over too soon. More levels don't help a boring game.

1. **Play all levels there are** and list the ideas they use. Then one line for each new level: its one new idea or new mix, and what the player has to
   see or decide. "The same with bigger numbers" is not an idea.
2. **Draft twice as many as you need**, keep the best 10 to 15. Throw away what is alike, what only works by luck, and what is only long.
3. **The order:** start a little easier than the last old level, one new thing at a time, a rest after a hard one, the best one last.
4. **Every level that stays**
   - can be won in a way a person would find, that fits the hint and forgives a sloppy finger;
   - is not won by lazy play: nothing, always the same, everything at once, at random, and the known trick of this game;
   - says after a loss why it was lost;
   - was played by you in the real page and looked at in 360x640 and 412x915.
5. **Old levels stay as they are**, with ids, order, stars and the level of the day. Test it with an old save. Who had finished the game must see that there is more.
6. **Counts and texts** everywhere: README, start page, `shared/saves.json`, tests, and `SETS` in `tools/faces.mjs`: put the number of new levels behind the others there, or nothing builds. Then
   the start page says by itself "6 new nights" to whoever had finished the game. In the game `tellMore` says it, see `shared/updated.ts`.
7. A new rule for the set is fine if it is one, small and easy to see. If it changes old levels, ask the owner.
8. New levels in Pull the pin or Save the dog: the Worker in `tries/` has to know them, see `tries/README.md`. Putting it online needs a yes.

Finished? Pull request. Alone: go on with the skill `publish`. In a team: planning publishes.

Let the test prove points 4 and 5 with simulated players, as the other games do: a good one wins, a casual one mostly, lazy ones don't.
