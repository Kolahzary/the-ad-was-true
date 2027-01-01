# 524, the small purse: rules and count (1 January 2027). Nothing in the repo, nothing drawn.

## Rules (free of any place)
- 4 to 6 people, 2 or 3 rooms with two beds, 4 to 6 nights. The whole calendar is known. No luck.
- Evening: ONE move (swap two, or one into a free bed); repair what is broken, cheap (2, holds one night) or good (4, holds all week); each one earns or learns tomorrow.
- Night: hot, rain or cold. Who lies in a room where the thing against it is broken sleeps badly, unless they don't mind. Next to somebody who snores, too.
- Day: who slept badly neither earns nor learns. Food costs money every day. Who has learnt the trade earns more afterwards, and has to have learnt it before they go.
- Lost: too many bad nights, purse empty, or somebody goes without a trade.

## Counted
- Solver against trying everything: 60 of 60 tiny weeks and 150 of 150 with handyman and late arrival the same.
- Random weeks are no good: one habit (think of tonight, learn late) wins about three of four. What was needed: money tight (food costs nearly what comes in), the same weather for some days, good = twice cheap, learning that pays afterwards.
- 274 different sets of needed skills in random small weeks, BUT many of those weeks look alike. So weeks have to be built around one idea that one can see.
- Twelve built ideas, all exist as weeks in which the idea matters. In how many of (up to) 12 weeks each it can't be done without moving / repairing: 1 100/0, 2 0/100, 3 100/75, 4 100/25, 5 33/100, 6 0/100, 7 0/100, 8 0/100, 9 100/0 (5 weeks), 10 100/75, 11 100/8, 12 100/100 (1 week).
- Week 3 (two snore) against week 10 (who goes leaves a bed): other thought. 6 invest first, 7 suffer one night for the good repair, 4 move before the rain.
- No habit out of 60 wins at least half of the weeks in more than 4 of the 12 ideas.
- Solved in the head from the text alone, first try: 3, 6 and 10 yes, 7 no.

## Weak
- Weeks 1 and 2 are easy for habits (fine as beginning). 9 has 5 good weeks, 12 only one: both need more work.
- In most ideas EITHER moving OR repairing matters; both at once in 3, 10 and 12. More mixed ones would be better.
- It is a lot of arithmetic. The page has to show at once: who would sleep badly tonight, and what is in the purse tomorrow. Without that it is a spreadsheet.
- Nobody has played it. Whether it is fun is not known.

## Places: first glance, and the joke of the ad
- Fortress with cells (the ad's own): a house cut open, red faces, a queue at the only toilet, all bang their spoons. Joke: the cheap fan turns three times and falls on the floor, next to it the good one with a price nobody can pay. They go home through the gate. Nearest to the ad; a prison may read badly for some.
- Old ship, cut open: the same picture, cabins instead of cells, a queue at the only toilet, steam from the engine, water through a porthole. Joke: chewing gum in the porthole, it holds till morning. People come and go in the harbours, and the calendar is the map: both are in the rules already. My favourite.
- Snowed-in hut: cosy, but cold instead of heat, and we have snow three times already (Keep them warm, The winter clearing, The little hotel's frost). Joke: a sock in the hole in the wall. Weakest.

## Second count, 1 January 15:00: weeks that need both (`node twelve.mjs PART 3 MS both`, results both-*.json, print with quiz2.mjs)
- Six ideas again (6, 7, 8, 9, 11, 12), now with 4 people in 2 rooms, somebody to move and something to pay for. Kept only if it can't be won without moving AND not without repairing.
- Weeks that no habit wins: 6 203, 7 105, 8 402, 9 26, 11 592, 12 307. So the weak ones (9 and 12) are repaired, and the weeks are smaller to read.
- Solved in the head from the text alone, first try, then played by the rules (mine.mjs, mine1.mjs): 3, 6, 10, both-7, both-9 yes; 7 and both-12 no. 5 of 7.
- Why both-12 went wrong: I overlooked that C lies next to the one who snores. So the page HAS to show who would sleep badly tonight while one plans. That is the first thing to build.
- Nice thought found in both-12: whoever would sleep badly anyway may as well do the mending.
