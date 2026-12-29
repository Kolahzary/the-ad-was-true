// Takes the tries people send, and lists them for us. A Cloudflare Worker with one table, see README.md in this folder.
//   POST /      a try, as in the link after #. The website sends it from the game
//   GET  /      the same for the app, whose pages can't go online: it opens this page in the browser, with the try after #
//   GET  /list  every try with a link that plays it again. Needs the password
import { linkOf, packed, readTry, sameWay } from "../games/pull-the-pin/src/try";
import * as dog from "../games/save-the-dog/src/try";
import data from "../games/pull-the-pin/src/levels.gen.json";
import dogData from "../games/save-the-dog/src/levels.gen.json";
import type { PinLevel } from "../vendor/actual-gameplay/sim/pinpull";

interface Statement {
  bind(...values: unknown[]): Statement;
  run(): Promise<unknown>;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
}
export interface Env {
  DB: { prepare(sql: string): Statement };
  LIMIT: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** The password of the list. Without one nobody gets in. */
  LIST_PASSWORD?: string;
}
const { chapters, levels } = data as unknown as {
  chapters: { levels: string[] }[];
  levels: Record<string, PinLevel>;
};
const dogs = dogData as unknown as { chapters: { levels: string[] }[]; levels: Record<string, { name: string }> };
/** Written anew from what was understood, or null: nothing else gets in. A pin's try is about 150 letters, a dog's 300. */
const understood = (s: string) => {
  if (s.startsWith("dog=")) {
    const t = dog.readTry(s, dogs.levels);
    return t && dog.packed(t);
  }
  const t = s.length <= 600 ? readTry(s, levels) : null;
  return t && packed(t);
};
const LONGEST = 4000,
  /** So that nobody can fill the table overnight. */
  A_DAY = 1000,
  LISTED = 500;

const HEAD = {
  "strict-transport-security": "max-age=31536000",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-robots-tag": "noindex",
};
/* any page may send: what counts is what is in it */
const say = (status: number, text: string) =>
  new Response(text, {
    status,
    headers: { ...HEAD, "content-type": "text/plain;charset=utf-8", "access-control-allow-origin": "*" },
  });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (title: string, body: string, script = "") => {
  const nonce = crypto.randomUUID();
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
body{font:17px/1.45 system-ui,sans-serif;max-width:760px;margin:auto;padding:24px 16px;background:#fff6df;color:#23123b}
h1{font-size:26px;margin:0 0 12px}h2{font-size:23px;margin:36px 0 0}h3{font-size:19px;margin:24px 0 4px}
pre{background:#fffdf5;padding:12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px}
button{font:inherit;font-weight:800;min-height:56px;width:100%;border:0;border-radius:16px;background:#ffc928;color:inherit}
button:disabled{opacity:.6}ul{padding:0;list-style:none}li{padding:6px 0;border-top:1px solid #e3d1a5}a{color:#432a63}
</style>${body}${script ? `<script nonce="${nonce}">${script}</script>` : ""}</html>`,
    {
      headers: {
        ...HEAD,
        "content-type": "text/html;charset=utf-8",
        "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      },
    },
  );
};

/* ---------- a try comes in ---------- */
const take = async (request: Request, env: Env) => {
  const long = Number(request.headers.get("content-length") ?? NaN);
  if (!(long <= LONGEST)) return say(413, "That is not a try.");
  const t = understood(await request.text());
  if (!t) return say(400, "That is not a try.");
  const day = new Date().toISOString().slice(0, 10);
  /* the numbers only go up, so the one a thousand back says whether today is full, without counting */
  const back = await env.DB.prepare("SELECT day FROM tries WHERE id = (SELECT max(id) FROM tries) - ?")
    .bind(A_DAY - 1)
    .first<{ day: string }>();
  if (back?.day === day) return say(429, "Too many for today.");
  /* the same one twice is one */
  await env.DB.prepare("INSERT INTO tries (day, try) VALUES (?, ?) ON CONFLICT (try) DO NOTHING").bind(day, t).run();
  return say(200, "Thanks, it arrived.");
};

/* ---------- the page for the app ---------- */
const forApp = () =>
  page(
    "Send a try",
    `<h1>Send this try</h1><p>We can then watch how you did it, and make the level better. This is all of it. We also note the day.</p><pre id="what"></pre><button id="go">Send</button><p id="say" role="status"></p>`,
    `const t=location.hash.slice(1),$=(i)=>document.getElementById(i);
$("what").textContent=t.split("&").map((p)=>p.replace("=",": ")).join("\\n");
if(!t){$("go").disabled=true;$("say").textContent="There is no try in this link."}
$("go").onclick=async()=>{$("go").disabled=true;$("say").textContent="Sending";
try{const r=await fetch("/",{method:"POST",body:t});$("say").textContent=await r.text()+(r.ok?" You can close this page.":"");if(!r.ok)$("go").disabled=false}
catch{$("say").textContent="It did not get through. Try again.";$("go").disabled=false}}`,
  );

/* ---------- the list ---------- */
const allowed = async (request: Request, env: Env) => {
  if (!env.LIST_PASSWORD) return false;
  let given = "";
  try {
    given = atob((request.headers.get("authorization") ?? "").replace(/^Basic /, "")).replace(/^[^:]*:/, "");
  } catch {
    /* not a password */
  }
  /* two sums always take the same time to compare */
  const [a, b] = await Promise.all(
    [given, env.LIST_PASSWORD].map(
      async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))),
    ),
  );
  return a.reduce((d, x, i) => d | (x ^ b[i]), 0) === 0;
};
interface Row {
  day: string;
  try: string;
}
/** Every level of a game that somebody sent something for: a line about all of them, and then one for each. */
const byLevel = <T extends { level: string; stars: number }>(
  title: string,
  game: { chapters: { levels: string[] }[]; levels: Record<string, { name: string }> },
  /* a level may have gone since */
  all: { day: string; t: T }[],
  about: (won: T[], level: string) => string,
  line: (t: T) => string,
  link: (t: T) => string,
) => {
  const body = game.chapters
    .flatMap((c, i) => c.levels.map((id, j) => ({ id, name: `${i + 1}-${j + 1} ${game.levels[id].name}` })))
    .map(({ id, name }) => {
      const here = all.filter((x) => x.t.level === id),
        won = here.filter((x) => x.t.stars).map((x) => x.t);
      if (!here.length) return "";
      return `<h3>${esc(name)}</h3><p>${here.length - won.length} stuck, ${won.length} got there${about(won, id)}</p><ul>${here
        .map(
          ({ day, t }) =>
            `<li>${esc(day)}: ${t.stars ? `${t.stars} stars` : "stuck"}${line(t)} <a href="${esc(link(t))}">Watch</a></li>`,
        )
        .join("")}</ul>`;
    })
    .join("");
  return body && `<h2>${title}</h2>${body}`;
};
const list = async (env: Env) => {
  const { results } = await env.DB.prepare("SELECT day, try FROM tries ORDER BY id DESC LIMIT ?")
      .bind(LISTED)
      .all<Row>(),
    read = <T>(understand: (s: string) => T | null) =>
      results.flatMap((r) => {
        const t = understand(r.try);
        return t ? [{ day: r.day, t }] : [];
      });
  const body =
    byLevel(
      "Save the dog",
      dogs,
      read((s) => dog.readTry(s, dogs.levels)),
      (won) => `, ${won.filter((t) => t.cheap).length} of them say it felt like cheating`,
      (t) =>
        `${t.cheap ? ", <b>felt like cheating</b>" : ""}, tries ${t.tries}${t.hint ? ", with a hint" : ""}, lines ${t.lines.length}`,
      dog.linkOf,
    ) +
    byLevel(
      "Pull the pin",
      { chapters, levels: levels as unknown as Record<string, { name: string }> },
      read((s) => readTry(s, levels)),
      (won, id) => `, ${won.filter((t) => !sameWay(t, levels[id])).length} of them another way than ours`,
      (t) =>
        `${!t.stars || sameWay(t, levels[t.level]) ? "" : ", <b>another way</b>"}, tries ${t.tries}, hints ${t.hints}, pins ${esc(t.pulls.map((p) => p.id).join(" "))}`,
      linkOf,
    );
  return page(
    "Tries people sent",
    `<h1>Tries people sent</h1><p>${results.length === LISTED ? `The newest ${LISTED}` : results.length}, by level.</p>${body}`,
  );
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url),
      { pathname } = url,
      what = `${request.method} ${pathname}`;
    /* the password must not travel in the open. Only on this computer there is no https */
    if (url.protocol === "http:" && url.hostname !== "127.0.0.1") {
      url.protocol = "https:";
      return new Response(null, { status: 308, headers: { ...HEAD, location: url.href } });
    }
    if (what === "GET /") return forApp();
    if (what !== "POST /" && what !== "GET /list") return say(404, "Nothing here.");
    /* the address is only used to slow down whoever sends too much. It is not kept */
    const { success } = await env.LIMIT.limit({ key: `${what} ${request.headers.get("cf-connecting-ip")}` });
    if (!success) return say(429, "Too many at once. Try again in a minute.");
    try {
      if (what === "POST /") return await take(request, env);
      if (await allowed(request, env)) return await list(env);
    } catch {
      return say(503, "It did not get through. Try again later.");
    }
    const no = say(401, "This list has a password.");
    no.headers.set("www-authenticate", 'Basic realm="Tries", charset="UTF-8"');
    return no;
  },
};
