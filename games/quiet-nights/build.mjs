// Puts the rules, the weeks and the drawing into one page: dist/quiet-nights/index.html, with its pictures beside it.
import { cpSync } from "node:fs";
import { join } from "node:path";
import { DIST, game } from "../../tools/lib.mjs";
await game("quiet-nights");
cpSync(join(import.meta.dirname, "pictures"), join(DIST, "quiet-nights"), { recursive: true });
