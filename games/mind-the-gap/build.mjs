// Puts the rules, the levels and the drawing into one page: dist/mind-the-gap/index.html, with its pictures beside it.
import { cpSync } from "node:fs";
import { join } from "node:path";
import { DIST, game } from "../../tools/lib.mjs";
await game("mind-the-gap");
cpSync(join(import.meta.dirname, "pictures"), join(DIST, "mind-the-gap"), { recursive: true });
