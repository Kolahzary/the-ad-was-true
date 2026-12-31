---
name: find-ads
description: Search the web for misleading mobile game ads that people wish were real games, keep the list of ideas, and collect the names of games for the Telegram bot. Use it when ideas run out or to check a name somebody sent.
---

# Find ads worth building

**The bar:** the ad shows a game, the real game is something else, and somebody says they would like to play what the ad showed. You read at least one page
that says so. It has to work for us: browser, one finger, offline, small, with levels that a simulated player can prove fair.

1. Read issue 35, "Which ad game next?", and all issues with the label `new game` or a title that begins with "New game": `gh issue list --state all --limit 200`. Nothing twice.
2. Look in different places: forums, reviews in the app stores, blogs, news, rulings of advertising watchdogs, other languages. A site that refuses automatic
   readers is left alone.
3. **An issue** like number 19: what you do in the game, what makes it fair and fun, then "Where this comes from" with links and the dates you looked, how strong it is
   (honestly), and "Done when ...". Own words, at most one short quote. Never the name of the person who wrote it.
4. Keep issue 35 in order: how much people want it, and how good a game it would be. Nothing new is a normal result. Don't lower the bar.

## Names for the bot

`telegram/ads.json` lets the bot answer the name of a game with ours. A name goes in only with a public page that names the game and says what its ad showed.
"Seen in ads for X", nothing worse. Links only, no pictures or logos. The names stay out of our games, their titles and the app.
Show new names to the owner before they go online.
