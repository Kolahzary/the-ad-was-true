// The switch "Write to me when there is something new" and what the bot calls new. Part of shared/test.mjs.
import { fresh } from "./fresh.js";
import { ON, finished, games, letters } from "./letters.js";
import { collect } from "./progress.js";

const LEVELS = {
    pins: { save: "pins", changed: [], levels: [["one", "v1"], ["two", "v2"]] }, // prettier-ignore
    path: { save: "path", changed: [], levels: [["snow", "s1"]] },
    "army-and-gates": { save: "bridges", changed: [], levels: [["b1", "x"]] },
    "picnic-panic": { save: "picnicTables", changed: [], levels: [["cake", "c1"]] },
  },
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const testFresh = (ok) => {
  const copy = () => structuredClone(LEVELS),
    first = fresh(undefined, copy());
  ok(!first.news.length, "the first time something is new", first.news);
  ok(!fresh({}, copy()).news.length, "an empty copy makes everything new");
  let r = fresh(first.next, copy());
  ok(!r.news.length && same(r.next, first.next), "nothing changed, and it says", r.news);

  const more = copy();
  more.pins.levels.push(["three", "v1"], ["four", "v1"]);
  more.pins.levels[0][1] = "other";
  more.rings = { save: "rings", changed: [], levels: [["a", "1"]] };
  r = fresh(first.next, more);
  ok(
    same(r.news, [
      { game: "pins", isNew: false, more: 2, changed: 1 },
      { game: "rings", isNew: true, more: 1, changed: 0 },
    ]),
    "two more levels, one changed and a new game are",
    r.news,
  );
  ok(!fresh(r.next, more).news.length, "the same news a second time");
  /* half a file, an empty one, one that is no list at all: nothing is new, and nothing is new when it is whole again */
  for (const odd of [
    {},
    null,
    undefined,
    [],
    "x",
    { pins: more.pins },
    { pins: null },
    { pins: { levels: "x" } },
    { pins: { levels: [["one"], 5, ["two", 3]] } },
  ]) {
    // prettier-ignore
    const half = fresh(r.next, odd);
    ok(!half.news.length, "news out of", odd, half.news);
    ok(!fresh(half.next, more).news.length, "whole again after", odd, "it is all new");
  }
  /* a level that is put somewhere else in the list is the same level. Names that every object has are only names */
  const turned = structuredClone(more);
  turned.pins.levels.reverse();
  ok(!fresh(r.next, turned).news.length, "another order is news");
  const name = structuredClone(more);
  name.pins.levels.push(["constructor", "v1"]);
  ok(fresh(r.next, name).news[0]?.more === 1, "a level with an odd name is missed");
  ok(!fresh(JSON.parse(JSON.stringify(r.next)), more).news.length, "it can't be kept as text");
};

export const testLetters = async (ok) => {
  testFresh(ok);
  const store = {
    pins: '{"done":{"one":3},"seen":true}',
    path: '{"done":{},"seen":true}',
    army: '{"lv":4}',
    picnicBest: "7",
  };
  ok(same(games(store, LEVELS), ["pins", "army-and-gates", "picnic-panic"]), "has begun", games(store, LEVELS));
  ok(!games({ pins: "{", path: "null" }, LEVELS).length, "a broken save is a game somebody plays");

  ok(same(finished(store, LEVELS), { "picnic-panic": 1 }), "has finished", finished(store, LEVELS));
  const sets = { pins: { ...LEVELS.pins, sets: [1, 1] } };
  ok(same(finished(store, sets), { pins: 1 }), "had finished before it got more", finished(store, sets));
  ok(!Object.keys(finished({ pins: "{" }, sets)).length, "a broken save is a finished game");

  let asked = [],
    answer = () => Response.json({ on: true }),
    yes = true;
  const all = letters(
    store,
    async (q) => (asked.push(q), answer(q)),
    async () => LEVELS,
    async () => yes,
  );
  answer = () => Response.json({ on: false });
  ok((await all.look()) === false && !store[ON], "it is on without a word from the player");
  ok(!asked[0].games.length, "somebody who has it off tells which games they play", asked);
  yes = false;
  asked = [];
  ok((await all.begin()) === false && !asked.length && !store[ON], "a no in Telegram still goes out", asked);
  yes = true;
  answer = () => Response.json({ on: true });
  ok((await all.begin()) === true && store[ON], "a yes doesn't switch it on");
  ok(
    same(asked, [{ do: "on", games: ["pins", "army-and-gates", "picnic-panic"], done: { "picnic-panic": 1 } }]),
    "it says",
    asked,
  );
  ok(!Object.keys(collect(store)).includes(ON), "the switch travels with the progress");
  /* a game more */
  store.path = '{"done":{"snow":2}}';
  asked = [];
  await all.look();
  ok(asked[0].do === "is" && asked[0].games.includes("path"), "a game begun since is not told", asked);
  ok(asked[0].done.path === 1, "a game finished since is not told", asked);
  /* no internet, too old, an answer to something else: it stays as it was */
  for (const [what, is] of [
    ["no internet", () => { throw new TypeError("no internet"); }], // prettier-ignore
    ["403", () => new Response("{}", { status: 403 })],
    ["503", () => new Response("{}", { status: 503 })],
    ["something else", () => Response.json({})],
  ]) {
    answer = is;
    const e = await all.stop().then(() => null, (e) => e); // prettier-ignore
    ok(e && (e.name === "Old") === (what === "403") && store[ON], what, "is taken for a yes", e);
  }
  /* switched on in the chat: the bot knows no games yet */
  delete store[ON];
  asked = [];
  answer = () => Response.json({ on: true });
  ok((await all.look()) === true && store[ON], "switched on in the chat, and the page says off");
  ok(
    !asked[0].games.length && !asked[0].done && asked[1]?.games.length === 4 && asked.length === 2,
    "after a yes in the chat it says",
    asked,
  );
  /* Stop in the chat */
  answer = () => Response.json({ on: false });
  ok((await all.look()) === false && !store[ON], "switched off in the chat, and the page still says on");
};
