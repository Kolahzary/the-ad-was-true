// Puts the rules, the levels and the drawing into one page: dist/one-more-soldier/index.html, with its pictures beside it.
import { cpSync } from "node:fs";
import { join } from "node:path";
import { DIST, game } from "../../tools/lib.mjs";
await game("one-more-soldier");
cpSync(join(import.meta.dirname, "pictures"), join(DIST, "one-more-soldier"), { recursive: true });
