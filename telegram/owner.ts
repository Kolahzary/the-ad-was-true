// For us only: reads what people have noted, gets their files, and tells them when a wish is there. notes.mjs asks it.
// Whoever asks has to show our own secret (LOOK). It gives out only files of notes, and never the bot's token or somebody's number.
import { games, talk, type Env } from "./chat.ts";
import { caller } from "./connect.ts";
import { look } from "./news.ts";
import { blocked, fileOf, forget, list, mark, notes, told, waiting } from "./notes.ts";
import { same } from "./sums.ts";
import { load } from "./voice.ts";

/** So many people in one go: a Worker may only ask 50 things of others. notes.mjs goes on until nobody is left. */
const ONCE = 20;
type Asked = {
  do?: unknown;
  all?: unknown;
  ids?: unknown;
  topic?: unknown;
  text?: unknown;
  game?: unknown;
  send?: unknown;
};

export const owner = async (request: Request, env: Env): Promise<Response> => {
  const { BOT_TOKEN: token, WISHES: db, LOOK: secret } = env,
    no = (status: number, problem: string) => Response.json({ problem }, { status });
  if (!secret || secret.length < 32 || !same(request.headers.get("authorization") ?? "", `Bearer ${secret}`))
    return new Response(null, { status: 404 });
  if (request.method !== "POST" || !db || !token) return no(503, "There is no table or no token.");
  let q: Asked;
  try {
    q = (await request.json()) as Asked;
  } catch {
    return no(400, "That is no JSON.");
  }
  const ids = Array.isArray(q.ids) ? q.ids.filter((n) => Number.isSafeInteger(n) && n > 0).slice(0, 500) : [],
    text = typeof q.text === "string" ? q.text.trim() : "";
  if (q.do === "list") return Response.json({ notes: await list(db, !q.all) });
  if (q.do === "news") return Response.json(await look(env, q.send === true));
  if (!ids.length) return no(400, "Which ones?");
  if (q.do === "seen") {
    await mark(db, ids, typeof q.topic === "string" ? q.topic : null);
    return Response.json({ seen: ids.length });
  }
  if (q.do === "forget") return Response.json({ gone: await forget(db, ids[0]) });
  if (q.do === "file") {
    const part = await fileOf(db, ids[0]),
      f = part?.file && (await load(part.file, env, fetch));
    if (!f) return no(404, "There is no such file.");
    return new Response(f.got.body, { headers: { "content-type": "application/octet-stream", "x-end": f.end } });
  }
  if (q.do !== "tell" && q.do !== "ask") return no(400, "I don't know that one.");
  /* tell: a wish is there or something is repaired. ask: a question about a report, and what they answer belongs to it */
  const asking = q.do === "ask",
    g = q.game ? (await games(env.SITE)).find((g) => g.game === q.game) : undefined;
  if (!text || text.length > 1000) return no(400, "What should it say?");
  if (q.game && !g) return no(400, "There is no such game on the website.");
  if (asking && ids.length > 1) return no(400, "Only about one.");
  const { say, open } = talk(env),
    message = say(
      text,
      asking
        ? [[{ text: "Stop messages", callback_data: "stop" }]]
        : [[open("Play", g?.game), { text: "Stop messages", callback_data: "stop" }]],
      g && !asking ? `${env.SITE}${g.game}/index.html` : "",
    ),
    all = await waiting(db, ids, 500);
  if (q.send !== true) return Response.json({ message, people: all.length });
  const call = caller(token, fetch),
    out = { sent: 0, blocked: 0, left: 0, problem: "" };
  for (const who of all.slice(0, ONCE)) {
    /* first noted, then sent: when something goes wrong in between, one message is missing. The other way round somebody would get two */
    if (!asking && !(await told(db, ids, who))) continue;
    try {
      await call("sendMessage", { chat_id: who, ...message });
      if (asking) await notes(db, who).asks("back", `${ids[0]}`);
      out.sent++;
    } catch (e) {
      const why = (e as Error).message.replaceAll(token, "");
      if (/blocked by the user|user is deactivated|chat not found/i.test(why)) {
        await blocked(db, who);
        out.blocked++;
        continue;
      }
      /* Telegram has said no, so nothing went out. No answer at all may mean that it did */
      if (!asking && /refuses/.test(why)) await told(db, ids, who, false);
      out.problem = why;
      break;
    }
  }
  out.left = (await waiting(db, ids, 500)).length;
  return Response.json(out);
};
