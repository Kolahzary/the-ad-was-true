// Puts the rules, the nights and the drawing into one page: dist/the-last-chest/index.html, with its pictures beside it.
import { cpSync } from "node:fs";
import { join } from "node:path";
import { DIST, game } from "../../tools/lib.mjs";
await game("the-last-chest");
cpSync(join(import.meta.dirname, "pictures"), join(DIST, "the-last-chest"), { recursive: true });
