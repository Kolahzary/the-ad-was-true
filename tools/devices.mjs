// Where the Worker for linked devices is, for the pages that ask it. See devices/README.md.
import { readFileSync } from "node:fs";
import { join } from "node:path";
const ROOT = join(import.meta.dirname, "..");
export const devicesAt = process.env.DEVICES_AT ?? readFileSync(join(ROOT, "devices/address.txt"), "utf8").trim();
/** A file from shared/, with that address in it. */
export const withAddress = (file) =>
  readFileSync(join(ROOT, "shared", file), "utf8").replace("/*DEVICES_AT*/", () => devicesAt);
