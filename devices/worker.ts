// Keeps the progress of people who play on more than one device, see README.md in this folder. A Cloudflare Worker with one table.
// What it gets is locked on the device (shared/devices.js), so it can only store it, hand it out again and delete it.
//   POST /  { do: "read" | "write" | "delete", number, secret, ... }, always answered with JSON
//     read    have: the version the device knows      { version, data }, or only { version } if it is still that one
//     write   base: the version it builds on, data    { version }, or { newer: true }. base 0 makes a new entry
//     delete                                          { gone: true }
//   { gone: true }: there is no such entry, or no longer. All of these are 200, anything else has { error }.

interface Result<T> {
  results: T[];
  meta?: { size_after?: number };
}
interface Statement {
  bind(...values: unknown[]): Statement;
  run<T>(): Promise<Result<T>>;
  first<T>(): Promise<T | null>;
}
interface Limit {
  limit(o: { key: string }): Promise<{ success: boolean }>;
}
export interface Env {
  DB: {
    prepare(sql: string): Statement;
    /** All of them or none. */
    batch(all: Statement[]): Promise<Result<Record<string, unknown>>[]>;
  };
  LIMIT: Limit;
  /** For new entries. */
  NEW: Limit;
  /** Where our pages are. */
  SITE: string;
}

/** Letters in an entry. All 40 games finished are about 30 000. */
const LONGEST = 100_000,
  /** New entries a day, from everybody together. */
  A_DAY = 300,
  /** No new ones when the table is this large. The free plan ends at 500 MB, and those who are here already need room. */
  FULL = 400_000_000,
  /** Days that an entry stays without a change. */
  STAYS = 365;
const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);

const HEAD = {
  "content-type": "application/json",
  "strict-transport-security": "max-age=31536000",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-robots-tag": "noindex",
};
const hashOf = async (secret: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

interface Asked {
  do: "read" | "write" | "delete";
  number: string;
  secret: string;
  have?: number;
  base?: number;
  data?: string;
}
const count = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
/** What was asked, or null if it doesn't look exactly like something of ours. */
const understood = (text: string): Asked | null => {
  let q: Partial<Asked> | null;
  try {
    q = JSON.parse(text);
  } catch {
    return null;
  }
  if (!q || typeof q !== "object") return null;
  if (typeof q.number !== "string" || !/^[0-9a-f]{32}$/.test(q.number)) return null;
  if (typeof q.secret !== "string" || !/^[0-9a-f]{64}$/.test(q.secret)) return null;
  const fine =
    q.do === "read"
      ? count(q.have)
      : q.do === "write"
        ? count(q.base) && typeof q.data === "string" && /^[\w-]{20,}$/.test(q.data) && q.data.length <= LONGEST
        : q.do === "delete";
  return fine ? (q as Asked) : null;
};

const act = async (q: Asked, { DB, NEW }: Env, who: string): Promise<[number, object]> => {
  const hash = await hashOf(q.secret),
    day = dayOf(Date.now()),
    entry = () =>
      DB.prepare("SELECT version, data FROM entries WHERE number = ?1 AND hash = ?2")
        .bind(q.number, hash)
        .first<{ version: number; data: string }>(),
    /* nothing was written: because of a newer one, or because there is none at all */
    why = async () => ((await entry()) ? { newer: true } : { gone: true });
  if (q.do === "delete") {
    await DB.prepare("DELETE FROM entries WHERE number = ?1 AND hash = ?2").bind(q.number, hash).run();
    return [200, { gone: true }];
  }
  if (q.do === "read") {
    const there = await entry();
    return [200, !there ? { gone: true } : there.version === q.have ? { version: there.version } : there];
  }
  if (q.base) {
    const { results } = await DB.prepare(
      `UPDATE entries SET version = version + 1, data = ?1, day = ?2
        WHERE number = ?3 AND hash = ?4 AND version = ?5 RETURNING version`,
    )
      .bind(q.data, day, q.number, hash, q.base)
      .run<{ version: number }>();
    return [200, results[0] ?? (await why())];
  }
  if (!(await NEW.limit({ key: who })).success) return [429, { error: "Too many at once." }];
  const { meta } = await DB.prepare("SELECT 1").run();
  if ((meta?.size_after ?? 0) > FULL) return [507, { error: "Full." }];
  /* counted first, and the count is asked inside the statement: two at the same time can't both be the last one */
  const made = await DB.batch([
    DB.prepare(
      `INSERT INTO days (day, n) SELECT ?1, 1 WHERE NOT EXISTS (SELECT 1 FROM entries WHERE number = ?2)
        ON CONFLICT (day) DO UPDATE SET n = n + 1`,
    ).bind(day, q.number),
    DB.prepare(
      `INSERT INTO entries (number, hash, version, data, day) SELECT ?1, ?2, 1, ?3, ?4
        WHERE (SELECT n FROM days WHERE day = ?4) <= ${A_DAY}
        ON CONFLICT (number) DO NOTHING RETURNING version`,
    ).bind(q.number, hash, q.data, day),
  ]);
  if (made[1].results[0]) return [200, made[1].results[0]];
  const no = await why();
  return "newer" in no ? [200, no] : [507, { error: "Full for today." }];
};

/** What nobody used for a year goes, and the counts of the days before. */
const tidy = async ({ DB }: Env) => {
  await DB.batch([
    DB.prepare("DELETE FROM entries WHERE day < ?1").bind(dayOf(Date.now() - STAYS * 86400000)),
    DB.prepare("DELETE FROM days WHERE day < ?1").bind(dayOf(Date.now())),
  ]);
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url),
      from = request.headers.get("origin"),
      say = (status: number, what: object) =>
        new Response(JSON.stringify(what), {
          status,
          headers: { ...HEAD, "access-control-allow-origin": env.SITE, vary: "origin" },
        });
    /* the secret must not travel in the open. Only on this computer there is no https */
    if (url.protocol === "http:" && url.hostname !== "127.0.0.1") return say(403, { error: "Only with https." });
    if (request.method !== "POST" || url.pathname !== "/") return say(404, { error: "Nothing here." });
    /* a browser always says which website asks. The app is no website and says nothing */
    if (from !== null && from !== env.SITE) return say(403, { error: "Not from here." });
    /* the address is only used to slow down whoever asks too much. It is not kept */
    const who = `${request.headers.get("cf-connecting-ip")}`;
    try {
      if (!(await env.LIMIT.limit({ key: who })).success) return say(429, { error: "Too many at once." });
      const long = Number(request.headers.get("content-length") ?? NaN);
      if (!(long <= LONGEST + 1000)) return say(413, { error: "Too long." });
      const q = understood(await request.text());
      if (!q) return say(400, { error: "Not understood." });
      return say(...(await act(q, env, who)));
    } catch {
      return say(503, { error: "Try again later." });
    }
  },
  async scheduled(_: unknown, env: Env): Promise<void> {
    await tidy(env);
  },
};
