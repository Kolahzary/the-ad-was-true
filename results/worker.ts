// Takes how levels went, from everybody who has not switched it off, see README.md in this folder. A Cloudflare Worker with one table.
// It takes results and deletes them. It never gives any out: they are read through the Cloudflare account, see show.mjs.
//   POST /  { do: "add", who, all: [[seconds ago, game, level, version, what, stars, try, place, games, app, language], ...] }
//               the language is missing in what older versions send
//           { do: "ways", who, all: [[game, level, version, how it was played], ...] }
//           { do: "likes", who, all: [[game, 1 or -1 or 0 to take it back, place, language], ...] }
//           { do: "delete", who }
//   They give { taken } and { deleted: true }, with 200. Anything else has { error }.

interface Result {
  results?: Record<string, unknown>[];
  meta?: { size_after?: number };
}
interface Statement {
  bind(...values: unknown[]): Statement;
  run(): Promise<Result>;
}
export interface Env {
  DB: {
    prepare(sql: string): Statement;
    /** All of them or none. */
    batch(all: Statement[]): Promise<Result[]>;
  };
  LIMIT: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** Where our pages are. */
  SITE: string;
  /** The address of levels.json there. */
  LEVELS: string;
}

/** Results in one go, as in shared/results.js. */
const MOST = 200,
  LONGEST = 40_000,
  /** Results a day, from everybody together. The free plan writes 100 000 rows a day, for all Workers of the account. */
  A_DAY = 25_000,
  /** No new ones when the table is this large. The free plan ends at 500 MB. */
  FULL = 300_000_000,
  /** Devices drop what is older than three days. */
  OLDEST = 4 * 86400,
  /** Ways in one go, and how long one may be, as in shared/results.js. */
  WAYS = 8,
  LONG = 4000,
  /** Hearts in one go, as in shared/results.js. */
  LIKES = 100,
  /** So many are kept of a level, for each number of stars and for lost ones. */
  ENOUGH = 10,
  /** Tries beyond this are all the same to us. */
  TRIES = 999;
const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);
const HEAD = {
  "content-type": "application/json",
  "strict-transport-security": "max-age=31536000",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-robots-tag": "noindex",
};

type Row = [
  ago: number,
  game: string,
  level: string,
  version: string,
  what: string,
  stars: number,
  attempt: number,
  place: string,
  games: string,
  app: string,
  lang?: string,
];
type Way = [game: string, level: string, version: string, way: string];
type Like = [game: string, heart: number, place: string, lang: string];
type Asked =
  | { do: "likes"; who: string; all: Like[] }
  | { do: "delete"; who: string }
  | { do: "add"; who: string; all: Row[] }
  | { do: "ways"; who: string; all: Way[] };
/** Exactly what packed() in try.ts of the two games writes. Whether it fits the level is seen when it is read, see ways.mjs. */
const WAY: Record<string, RegExp> = {
  "pull-the-pin":
    /^try=([\w-]{1,59})&pulls=\w{1,8}\.\d{1,8}(?:_\w{1,8}\.\d{1,8}){0,59}&end=\d{1,8}&stars=([0-3])&tries=\d{1,4}&hints=\d{1,2}&rules=[0-9a-f]{7}$/,
  "save-the-dog":
    /^dog=([\w-]{1,59})&lines=\d{1,8}(?:\.\d{1,5}){2,800}(?:_\d{1,8}(?:\.\d{1,5}){2,800})*&end=\d{1,8}&stars=([0-3])&tries=\d{1,4}&hint=[01]&cheap=[01]&rules=[0-9a-f]{7}$/,
};
const starsIn = ([game, level, , way]: Way) => {
  const [, id, stars] = (Object.hasOwn(WAY, game) && WAY[game].exec(way)) || [];
  return id === level ? Number(stars) : null;
};
const way = (r: unknown): r is Way =>
  Array.isArray(r) &&
  r.length === 4 &&
  r.every((t) => typeof t === "string") &&
  [r[0], r[1], r[2]].every((t) => t.length < 60) &&
  r[3].length <= LONG &&
  starsIn(r as Way) !== null;
const count = (v: unknown, most: number) => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= most;
const row = (r: unknown): r is Row => {
  if (!Array.isArray(r) || r.length < 10 || r.length > 11) return false;
  const [ago, game, level, version, what, stars, attempt, place, games, app, lang] = r;
  return (
    count(ago, OLDEST) &&
    [game, level, version].every((t) => typeof t === "string" && t.length < 60) &&
    ["web", "telegram", "app"].includes(place) &&
    [games, app].every((t) => typeof t === "string" && /^[\d.-]{0,12}$/.test(t)) &&
    games !== "" &&
    (app !== "") === (place === "app") &&
    (r.length === 10 || (typeof lang === "string" && /^[a-z]{2}$/.test(lang))) &&
    count(stars, 3) &&
    count(attempt, 1e9) &&
    (what === "begun" || what === "lost"
      ? stars === 0 && attempt > 0
      : what === "solved"
        ? stars > 0 && attempt > 0
        : what === "had" && stars > 0 && attempt === 0)
  );
};
/** Any name a game could have: the list of levels misses games without levels. */
const like = (r: unknown): r is Like =>
  Array.isArray(r) &&
  r.length === 4 &&
  typeof r[0] === "string" &&
  /^[a-z][a-z-]{2,39}$/.test(r[0]) &&
  [1, -1, 0].includes(r[1]) &&
  ["web", "telegram", "app"].includes(r[2]) &&
  typeof r[3] === "string" &&
  /^[a-z]{2}$/.test(r[3]);
/** What was asked, or null if it doesn't look exactly like something of ours. */
const understood = (text: string): Asked | null => {
  let q: { do?: unknown; who?: unknown; all?: unknown } | null;
  try {
    q = JSON.parse(text);
  } catch {
    return null;
  }
  if (!q || typeof q !== "object" || typeof q.who !== "string" || !/^[0-9a-f]{32}$/.test(q.who)) return null;
  if (q.do === "delete") return { do: "delete", who: q.who };
  if (!Array.isArray(q.all) || !q.all.length) return null;
  if (q.do === "ways" && q.all.length <= WAYS && q.all.every(way)) return { do: "ways", who: q.who, all: q.all };
  if (q.do === "likes" && q.all.length <= LIKES && q.all.every(like)) return { do: "likes", who: q.who, all: q.all };
  if (q.do === "add" && q.all.length <= MOST && q.all.every(row)) return { do: "add", who: q.who, all: q.all };
  return null;
};

/* The levels there are. The website publishes them with every change, so new levels need nothing here. Nothing about a player is in
   this question */
let known: Set<string> | null = null,
  asked = 0;
const HOUR = 3600_000,
  SOON = 300_000;
const levels = async <T extends Row | Way>(address: string, all: T[]): Promise<T[]> => {
  /* a way begins with the game, a result with the time */
  const good = () =>
      all.filter((r) =>
        known!.has(
          r
            .slice(r.length === 4 ? 0 : 1)
            .slice(0, 3)
            .join("/"),
        ),
      ),
    since = Date.now() - asked;
  if (known && (since < SOON || (since < HOUR && good().length === all.length))) return good();
  try {
    const r = await fetch(address, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`${r.status}`);
    const list = (await r.json()) as Record<string, { levels: [string, string][] }>;
    known = new Set(Object.entries(list).flatMap(([game, g]) => g.levels.map(([id, v]) => `${game}/${id}/${v}`)));
    asked = Date.now();
  } catch (e) {
    /* the old list is better than none */
    if (!known) throw e;
  }
  return good();
};

/** make: the statements that write, for the day that is passed on. They ask for the count of the day themselves. */
const write = async ({ DB }: Env, n: number, make: (day: string) => Statement[]): Promise<[number, object]> => {
  const { meta } = await DB.prepare("SELECT 1").run();
  if ((meta?.size_after ?? 0) > FULL) return [507, { error: "Full." }];
  const day = dayOf(Date.now());
  /* counted first, and the count is asked inside the statement: many at the same time can't get past the limit */
  const [today] = await DB.batch([
    DB.prepare("INSERT INTO days (day, n) VALUES (?1, ?2) ON CONFLICT (day) DO UPDATE SET n = n + ?2 RETURNING n").bind(
      day,
      n,
    ),
    ...make(day),
    /* the counts of the days before are of no use any more */
    DB.prepare("DELETE FROM days WHERE day < ?1").bind(day),
  ]);
  return (today.results?.[0]?.n as number) > A_DAY ? [507, { error: "Full for today." }] : [200, { taken: n }];
};
const add = (who: string, all: Row[], env: Env) =>
  write(env, all.length, (day) => [
    env.DB.prepare(
      `INSERT INTO results (who, at, game, level, version, what, stars, try, place, games, app, lang)
        SELECT ?1, ?2 - json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'),
          json_extract(value, '$[3]'), json_extract(value, '$[4]'), json_extract(value, '$[5]'), min(json_extract(value, '$[6]'), ${TRIES}),
          json_extract(value, '$[7]'), json_extract(value, '$[8]'), json_extract(value, '$[9]'),
          coalesce(json_extract(value, '$[10]'), '')
        FROM json_each(?3) WHERE (SELECT n FROM days WHERE day = ?4) <= ${A_DAY}
        ON CONFLICT DO NOTHING`,
    ).bind(who, Math.floor(Date.now() / 1000), JSON.stringify(all), day),
  ]);
/** One statement for each, so that each of them sees how many there are already. */
const addWays = (who: string, all: Way[], env: Env) =>
  write(env, all.length, (day) =>
    all.map((w) =>
      env.DB.prepare(
        `INSERT INTO ways (who, game, level, version, stars, way) SELECT ?1, ?2, ?3, ?4, ?5, ?6
          WHERE (SELECT n FROM days WHERE day = ?7) <= ${A_DAY}
            AND (SELECT count(*) FROM ways WHERE game = ?2 AND level = ?3 AND version = ?4 AND stars = ?5) < ${ENOUGH}
          ON CONFLICT DO NOTHING`,
      ).bind(who, w[0], w[1], w[2], starsIn(w), w[3], day),
    ),
  );
/** The last word counts. */
const addLikes = (who: string, all: Like[], env: Env) =>
  write(env, all.length, (day) => [
    env.DB.prepare(
      `INSERT INTO likes (who, game, heart, at, place, lang)
        SELECT ?1, json_extract(value, '$[0]'), json_extract(value, '$[1]'), ?2, json_extract(value, '$[2]'), json_extract(value, '$[3]')
        FROM json_each(?3) WHERE json_extract(value, '$[1]') <> 0 AND (SELECT n FROM days WHERE day = ?4) <= ${A_DAY}
        ON CONFLICT (who, game) DO UPDATE SET heart = excluded.heart, at = excluded.at, place = excluded.place, lang = excluded.lang`,
    ).bind(who, Math.floor(Date.now() / 1000), JSON.stringify(all), day),
    env.DB.prepare(
      `DELETE FROM likes WHERE who = ?1
        AND game IN (SELECT json_extract(value, '$[0]') FROM json_each(?2) WHERE json_extract(value, '$[1]') = 0)`,
    ).bind(who, JSON.stringify(all)),
  ]);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url),
      from = request.headers.get("origin"),
      say = (status: number, what: object) =>
        new Response(JSON.stringify(what), {
          status,
          headers: { ...HEAD, "access-control-allow-origin": env.SITE, vary: "origin" },
        });
    /* only on this computer there is no https */
    if (url.protocol === "http:" && url.hostname !== "127.0.0.1") return say(403, { error: "Only with https." });
    if (request.method !== "POST" || url.pathname !== "/") return say(404, { error: "Nothing here." });
    /* a browser always says which website asks. The app is no website and says nothing */
    if (from !== null && from !== env.SITE) return say(403, { error: "Not from here." });
    try {
      /* the address is only used to slow down whoever asks too much. It is not kept */
      if (!(await env.LIMIT.limit({ key: `${request.headers.get("cf-connecting-ip")}` })).success)
        return say(429, { error: "Too many at once." });
      if (!(Number(request.headers.get("content-length") ?? NaN) <= LONGEST)) return say(413, { error: "Too long." });
      const q = understood(await request.text());
      if (!q) return say(400, { error: "Not understood." });
      if (from === null && q.do === "add" && !q.all.every(([, , , , , , , place]) => place === "app"))
        return say(403, { error: "Not from here." });
      if (from === null && q.do === "likes" && !q.all.every(([, , place]) => place === "app"))
        return say(403, { error: "Not from here." });
      if (q.do === "delete") {
        await env.DB.batch(
          ["results", "ways", "likes"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE who = ?1`).bind(q.who)),
        );
        return say(200, { deleted: true });
      }
      if (q.do === "likes") return say(...(await addLikes(q.who, q.all, env)));
      if (q.do === "ways") {
        const all = await levels(env.LEVELS, q.all);
        return say(...(all.length ? await addWays(q.who, all, env) : ([200, { taken: 0 }] as [number, object])));
      }
      const all = await levels(env.LEVELS, q.all);
      return say(...(all.length ? await add(q.who, all, env) : ([200, { taken: 0 }] as [number, object])));
    } catch {
      return say(503, { error: "Try again later." });
    }
  },
};
