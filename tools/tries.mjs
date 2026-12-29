// What a game has to know to send tries, see tries/README.md.
import { createHash } from "node:crypto";
import { readFileSync as read } from "node:fs";
const at = (f) => new URL(`../tries/${f}`, import.meta.url);
/** Where the Worker of tries/ runs. Without an address no game has a button to send a try. */
export const sendTo = process.env.TRIES_AT ?? read(at("address.txt"), "utf8").trim();
/** That Worker only takes tries at levels it was put online with: this many chapters of a game. */
export const sends = (game) => JSON.parse(read(at("knows.json"), "utf8"))[game];
/** Changes with everything that decides how a level ends: a try somebody sent says which rules it was made with. */
export const markOf = (what, planck, files) => {
  const mark = createHash("sha256").update(JSON.stringify(what)).update(planck);
  for (const f of files) mark.update(read(f));
  return mark.digest("hex").slice(0, 7);
};
