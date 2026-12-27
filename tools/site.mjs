// Starts a fresh dist/: shared files, licences, start page and its pictures. The games add themselves after this.
import { cpSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DIST, ROOT, lib, put } from "./lib.mjs";
lib(); cpSync(join(ROOT, "site/pictures"), join(DIST, "pictures"), { recursive: true });
put("", readFileSync(join(ROOT, "site/index.html"), "utf8"));
