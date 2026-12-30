// Where the Workers for linked devices and for results are, for the pages that ask them. See devices/README.md and results/README.md.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { resultsAt } from "./results.mjs";
const ROOT = join(import.meta.dirname, "..");
export const devicesAt = process.env.DEVICES_AT ?? readFileSync(join(ROOT, "devices/address.txt"), "utf8").trim();
/** A file from shared/, with these addresses in it, and the day of the build. */
export const withAddress = (file) =>
  readFileSync(join(ROOT, "shared", file), "utf8")
    .replace("/*DEVICES_AT*/", () => devicesAt)
    .replace("/*RESULTS_AT*/", () => resultsAt)
    .replaceAll("/*BUILT*/", () => new Date().toISOString().slice(0, 10));
