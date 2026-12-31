---
name: daily-care
description: Look after the tests, the website and the shared code once a day, and write the owner a short report. Use it for a daily or weekly check-up, when the tests at GitHub are slow or fail now and then, and for moving repeated code into shared code.
---

# The daily look

## 1. Tests and website

- `gh run list --limit 60`: what failed in the last two days, and why? A test that sometimes fails is a bug: an issue with the run and the cause.
- How long do "Tests" and "Pages" take, and which part takes longest? More than ten minutes holds everybody up. Make it faster by sharing the work out
  better, never by testing less.
- Is the live website the newest `main`? These two say the same:
  `gh api "repos/{owner}/{repo}/deployments?environment=github-pages&per_page=1" --jq '.[0].sha'` and `git ls-remote origin main`.
- Does the start page open? `LIVE=1 node tools/play.mjs start 412x915 "wait 3" shot`. Do the Workers answer? Their addresses are in `address.txt` in their folders:
  any answer is fine, none is not.
- Is somebody waiting: pull requests with no answer, drafts nobody works on any more?

## 2. One small clean-up

Code that is the same in many games moves into `shared/` or `tools/lib.mjs`, one step a day.

- Only where it is really the same thing. Shared code has to be easier to read than the copies: no switch for every game.
- At most five games in one pull request, two for a new kind of step. Not a game somebody else works on.
- **Nobody may notice.** Pictures before and after at 360x640 and 412x915 are the same: the fake ad, the menu, a level, the card at the end.
- No test changes in the same pull request. No rules, levels, balance, saves or stars.
- No safe step left? Then none that day.

## 3. The report

Your last message to the owner, or to planning in a team. It is not kept in the repo. At most 20 short lines in plain words:

- **Waiting for you:** every open question, answered with yes or no, with its link.
- **Please try:** up to three games, each with one question.
- **New:** what went live, and what was taken back.
- **Trouble:** what failed, what was not checked.

An app version is a piece of work of its own: the skill `app-version`, with the owner's yes.
