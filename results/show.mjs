// Prints how the levels go, from what players sent. Reads what wrangler gives out, see README.md:
//   wrangler d1 execute results --remote --json --command "SELECT * FROM results; SELECT * FROM likes" > /tmp/results.json
//   node results/show.mjs /tmp/results.json [game ...]
import { readFileSync } from "node:fs";
import { TOP, allLevels } from "../tools/results.mjs";

/** Fewer people say nothing about a level. */
const FEW = 30,
  DAY = 86400,
  /** As in worker.ts: from here on it takes no more. */
  FULL = 300_000_000,
  /** Somebody who sent nothing for so long has stopped. */
  QUIET = 14 * DAY;
const share = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "-"),
  middle = (l) => (l.length ? [...l].sort((a, b) => a - b)[(l.length - 1) >> 1] : 0),
  group = (rows, by) => {
    const m = new Map();
    for (const r of rows) {
      const k = by(r);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(r);
    }
    return m;
  },
  most = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n),
  count = (l) => {
    const m = new Map();
    for (const k of l) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };

/** Hearts and "Not for me": for each game, and who likes what. A device is the beginning of its random number. */
const hearts = (likes, rows, only) => {
  const mine = only.length ? likes.filter((l) => only.includes(l.game)) : likes,
    of = (l, n) => l.filter((r) => r.heart === n),
    games = [...group(mine, (l) => l.game)].sort(
      ([a, x], [b, y]) => of(y, 1).length - of(x, 1).length || of(x, -1).length - of(y, -1).length || (a < b ? -1 : 1),
    ),
    played = group(rows, (r) => r.who),
    names = (l) =>
      l
        .map((r) => r.game)
        .sort()
        .join(", ") || "-";
  if (!mine.length) return [];
  return [
    "",
    "Hearts and not for me:",
    ...games.map(
      ([game, l]) => `  ${game.padEnd(26)}${`${of(l, 1).length}`.padStart(4)}  ${`${of(l, -1).length}`.padStart(4)}`,
    ),
    "",
    "Who likes what:",
    ...[...group(mine, (l) => l.who)].flatMap(([who, l]) => [
      `  ${who.slice(0, 6)}, played ${new Set((played.get(who) ?? []).map((r) => r.game)).size} games, ${l[0].place}, ${l[0].lang}`,
      `    hearts: ${names(of(l, 1))}`,
      `    not for me: ${names(of(l, -1))}`,
    ]),
  ];
};

/** rows as they are in the table. likes: the same of the other table. levels: from allLevels(). now: seconds since 1970. Gives lines of text. */
export const show = (rows, levels, { only = [], now = Date.now() / 1000, size = 0, likes = [] } = {}) => {
  const out = [],
    people = group(rows, (r) => r.who),
    name = (r) => `${r.game}, level ${levels[r.game]?.levels.findIndex(([id]) => id === r.level) + 1} (${r.level})`;
  out.push(`${people.size} people, ${rows.length} results. Whoever switched it off is missing.`);
  if (size)
    out.push(
      `The table has ${Math.round(size / 1e6)} of ${FULL / 1e6} MB.${size > FULL ? " IT IS FULL: nothing new is taken." : ""}`,
    );

  /* ---------- one game after the other ---------- */
  for (const [game, g] of Object.entries(levels)) {
    if (only.length && !only.includes(game)) continue;
    const mine = rows.filter((r) => r.game === game);
    if (!mine.length) continue;
    const now_ = new Map(g.levels),
      fresh = mine.filter((r) => now_.get(r.level) === r.version),
      top = TOP[game] ?? 3,
      at = group(fresh, (r) => r.level);
    out.push("", `${game}: ${new Set(mine.map((r) => r.who)).size} people`);
    if (fresh.length < mine.length) out.push(`  (${mine.length - fresh.length} results are about older levels)`);
    out.push(`  ${"level".padEnd(26)}tried  solved       all ${top} ${top === 1 ? "star " : "stars"}  tries`);
    const row = g.levels.map(([id], i) => {
      const who = [...group(at.get(id) ?? [], (r) => r.who).values()],
        /* had: solved before we were told anything. After how many tries, nobody knows */
        won = who.filter((l) => l.some((r) => r.stars > 0)),
        full = won.filter((l) => l.some((r) => r.stars >= top)),
        tries = won
          .filter((l) => !l.some((r) => r.what === "had"))
          .map((l) => Math.min(...l.filter((r) => r.what === "solved").map((r) => r.try)));
      return { id, i, tried: who.length, won: won.length, full: full.length, tries };
    });
    for (const r of row) {
      if (!r.tried) continue;
      out.push(
        `  ${`${r.i + 1} ${r.id}`.slice(0, 25).padEnd(26)}${`${r.tried}`.padStart(5)}  ${`${r.won}`.padStart(6)} ${share(r.won, r.tried).padStart(4)}  ${share(r.full, r.won).padStart(10)}  ${(r.tries.length ? `${middle(r.tries)}` : "-").padStart(5)}${r.tried < FEW ? "  too few to say" : ""}`,
      );
    }
    const drops = row
      .slice(1)
      .map((r, i) => ({ from: row[i], to: r, lost: 1 - r.tried / row[i].won }))
      .filter((d) => d.from.won >= FEW && d.lost > 0)
      .sort((a, b) => b.lost - a.lost)
      .slice(0, 3);
    for (const d of drops)
      out.push(
        `  ${Math.round(d.lost * 100)}% of those who solved ${d.from.i + 1} (${d.from.id}) never tried ${d.to.i + 1} (${d.to.id})`,
      );
  }

  out.push(...hearts(likes, rows, only));

  /* ---------- the people ---------- */
  const plays = [...people.values()].map((l) => new Set(l.map((r) => r.game))),
    by = count(plays.flatMap((s) => [...s]));
  out.push("", "Which games the same people play:");
  for (const [game, n] of most(by, Infinity)) {
    if (only.length && !only.includes(game)) continue;
    const also = count(plays.filter((s) => s.has(game)).flatMap((s) => [...s].filter((x) => x !== game)));
    out.push(
      `  ${game}: ${n} ${n === 1 ? "person" : "people"}${n < FEW ? ", too few to say" : `, also ${most(also, 3).map(([x, k]) => `${x} ${share(k, n)}`)}`}`,
    );
  }
  /* where a device played last, and with what */
  const week = [...people.values()]
      .map((l) => l.reduce((a, b) => (b.at >= a.at ? b : a)))
      .filter((r) => r.at > now - 7 * DAY),
    places = { web: "website", telegram: "Telegram", app: "app" };
  out.push("", `Devices in the last 7 days: ${week.length}`);
  for (const [place, title] of Object.entries(places)) {
    const here = week.filter((r) => r.place === place);
    if (!here.length) continue;
    out.push(`  ${title}: ${here.length}`);
    for (const [v, n] of most(
      count(here.map((r) => (r.app ? `games ${r.games}, app ${r.app}` : `built on ${r.games}`))),
      10,
    ))
      out.push(`    ${n} ${v}`);
  }
  const tongues = count(week.map((r) => r.lang).filter(Boolean));
  if (tongues.size)
    out.push(
      `  languages: ${most(tongues, Infinity)
        .map(([l, n]) => `${l} ${n}`)
        .join(", ")}`,
    );
  /* what was there before was all sent at once, on the first day */
  const days = [...people.values()].map((l) => new Set(l.map((r) => Math.floor(r.at / DAY)))),
    old = [...people.values()].map((l) => Math.min(...l.map((r) => r.at)) < now - 7 * DAY),
    since = days.filter((_, i) => old[i]);
  out.push(
    "",
    `Of ${since.length} who came for the first time more than a week ago, ${since.filter((d) => d.size > 1).length} came back on another day (${share(since.filter((d) => d.size > 1).length, since.length)}${since.length < FEW ? ", too few to say" : ""}).`,
  );
  const last = [...people.values()]
    .map((l) => l.filter((r) => r.what !== "had").sort((a, b) => a.at - b.at || a.try - b.try))
    .filter((l) => l.length && l.at(-1).at < now - QUIET)
    .map((l) => l.at(-1));
  out.push(`${last.length} have sent nothing for two weeks. The last thing they played:`);
  for (const [k, n] of most(count(last.map((r) => `${name(r)}, ${r.what}`)), 10)) out.push(`  ${n} ${k}`);
  return out;
};

if (process.argv[1] === import.meta.filename) {
  const [file, ...only] = process.argv.slice(2);
  if (!file) throw new Error("node results/show.mjs FILE [game ...], see results/README.md");
  const got = JSON.parse(readFileSync(file, "utf8")),
    all = Array.isArray(got) ? got.flatMap((q) => q.results ?? [q]) : got.results,
    likes = all.filter((r) => "heart" in r),
    rows = all.filter((r) => !("heart" in r));
  /* Cloudflare says how large the table is, wrangler on this computer doesn't */
  console.log(show(rows, await allLevels(), { only, likes, size: got[0]?.meta?.size_after }).join("\n"));
}
