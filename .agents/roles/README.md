# Working as a team

Optional. Alone, do every kind of work yourself and read only the skills. With several at once, give each one a role: "You are the player, read
`.agents/roles/player.md`."

| Role                     | In one line                                              | Skills                                          |
| ------------------------ | -------------------------------------------------------- | ----------------------------------------------- |
| [planning](planning.md)  | talks to the owner, sets the order, publishes with a yes | `publish`, `telegram-bot`                       |
| [player](player.md)      | plays like a newcomer and writes issues, changes no code | `play-and-report`                               |
| [improve](improve.md)    | repairs what the issues say, the worst first             | `fix-a-bug`                                     |
| [builder](builder.md)    | new levels and new games, one after the other            | `new-levels`, `new-game`, `realistic-figures`   |
| [ads](ads.md)            | looks for ads that people wish were real games           | `find-ads`                                      |
| [care](care.md)          | tests, app versions, small clean-ups, the daily report   | `daily-care`, `app-version`                     |

Only two or three? Then planning and player first, and one who does improve and builder. **The player never builds**: whoever made something is not the
one to judge it.

## What an issue shows

So that nobody has to read all of them to find the next one.

- **Type:** `Bug` is broken, `Feature` is something new or better, `Task` is everything else.
- **How urgent:** the label `urgent` (lost progress, stuck, broken for many), `high`, none, `low`. Planning sets it, everybody takes from the top.
- **`unconfirmed`:** somebody has seen it, nobody has reproduced it yet. Every finding of the player begins like this.
- **`new game`** and **`more levels`** are for the builder. **`from a player`** came through the bot.
- **Assigned to the owner** means that it waits for the owner and for nothing else: a decision, or something to look at. The last comment is the question.
  With the answer it is taken off again. Nobody else is ever assigned.

```bash
gh issue list --label high
gh issue edit 12 --add-label high --remove-label unconfirmed
gh api -X PATCH repos/{owner}/{repo}/issues/12 -f type=Bug
```

## Handing over

Everything goes through GitHub, so that nobody needs to know what another one remembers.

- **Work to do** is an issue. All of them come from the same account, so its first line says which role wrote it ("From the player"). It says enough that somebody who knows nothing about it can begin.
- **Taking it:** write "I take this" under the issue, and open the pull request as a draft at once. Look at the open drafts before you begin: never two on
  the same game or the same files.
- **A draft is not tested at GitHub**, so that its machines are free for what goes online next. Test it here, push when a piece is finished, and when all is
  done: `gh pr ready <number>`. That starts the tests. Before that, for once: `gh workflow run tests.yml --ref <branch>`.
- **Stopping in the middle:** push the branch and write into the pull request what is done, what is next, and what was not checked.
- **Finished:** the pull request says what changed, with numbers. "Please try: ..." under the issue asks the player to look at it. The issue may be
  closed by then: `gh issue list --state all --search "Please try in:comments"` finds them.
- **Needs the owner's yes:** the pull request stays open, and its last line is one question that can be answered with yes or no. Planning asks it.
- **What has to be remembered** and is no work: one open issue for each role that needs it, called "Notes of the player" and so on. Change its text, don't add
  comments. There is none? Make it.
- **Private things** (what players wrote, films of ads, results) never go through GitHub. Planning keeps them on the owner's computer and hands on only
  the point of it, in own words.

## Together

- Stay in your role. Something for another one is an issue, not a quick change on the side.
- A yes from another role is not the owner's yes.
- Only planning publishes, or the owner. `tools/publish.mjs` lets one go after the other, nobody has to reserve main.
- One computer for all: look how busy it is before long tests or rendering, and leave half of the processors free.
- Nothing left to do is a fine result. Don't invent work, stop.
