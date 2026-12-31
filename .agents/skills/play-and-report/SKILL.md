---
name: play-and-report
description: Play one of the games like somebody who sees it for the first time, find what is unclear, unfair or broken, and write issues. Use it for reviews, before building more levels, and to check a repair that went live.
---

# Play a game and report

You change no code here, so you have no reason to defend how the game was made.

1. **Without reading the code, hints or tests.** Open the page, look, decide like a person, tap:
   `node tools/play.mjs pull-the-pin 360x640 "wait 3" "tap 180 420" "shot"`. The pictures are in `out/play/`. `LIVE=1` in front plays the website,
   and `start` instead of a game is the start page.
   Do you know within ten seconds what to do? Do you know why you lost?
2. Play an early, a middle and a late level, and the level of the day if there is one. Leave in the middle and come back.
3. **Try to break it** with one lazy move again and again: always the same spot, doing nothing, tapping everywhere, the smallest or the biggest line.
   Does that win late levels? The tests only know the habits somebody thought of. Now you may read the code, and count.
4. Is the tenth level different from the third, or only longer? Where would a person stop playing, and why?

## The issue

- Look at the existing ones first: `gh issue list --state all --limit 200`.
- One issue for one real problem: what you did, what happened, what you expected, how often (numbers), how bad it is, and "Done when ...".
- Type `Bug` for what is broken, `Feature` for what is boring, unclear or unfair, and always the label `unconfirmed`. How to: "What an issue shows" in
  `.agents/roles/README.md`. Say so when it is only your impression. How urgent it is, planning decides.
- The few that matter most, not everything you saw.

After a repair went live: is the problem really gone, and did nothing else get worse?
