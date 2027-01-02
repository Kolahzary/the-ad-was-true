// The pages of the last released version, as they are in the app on people's phones: a save of today has to open there, too.
// They come out of the app itself, so nothing old has to be built. It is fetched once and kept in node_modules/.cache.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { ROOT } from "./lib.mjs";

const HOME = "https://github.com/Kolahzary/the-ad-was-true/releases",
  KEPT = join(ROOT, "node_modules/.cache/released");
/** GitHub is sometimes busy: three tries. */
const get = async (url, how) => {
  for (let n = 1; ; n++)
    try {
      const a = await fetch(url, { signal: AbortSignal.timeout(60000), ...how });
      if (a.status >= 400) throw new Error(`${a.status} for ${url}`);
      return a;
    } catch (e) {
      if (n === 3) throw e;
      await new Promise((ok) => setTimeout(ok, n * 3000));
    }
};
/** What is in a zip file, by name. An app is one. */
export const unzip = (zip) => {
  const files = new Map();
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("this is not a whole zip file");
  let at = zip.readUInt32LE(end + 16);
  for (let n = zip.readUInt16LE(end + 10); n > 0; n--) {
    const [name, more, note] = [28, 30, 32].map((i) => zip.readUInt16LE(at + i)),
      from = zip.readUInt32LE(at + 42),
      data = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28),
      packed = zip.subarray(data, data + zip.readUInt32LE(at + 20)),
      deflated = zip.readUInt16LE(at + 10) === 8;
    files.set(zip.toString("utf8", at + 46, at + 46 + name), () => (deflated ? inflateRawSync(packed) : packed));
    at += 46 + name + more + note;
  }
  return files;
};
/** { version, read(path) }: read("the-barber/index.html") is that page, or null when that version didn't have it. */
export const released = async () => {
  /* the page of the newest release sends on to the one with its number. Asking the API would be limited for everybody on GitHub's machines */
  const to = (await get(`${HOME}/latest`, { method: "HEAD", redirect: "manual" })).headers.get("location") ?? "",
    version = to.match(/\/tag\/v(\d+(?:\.\d+)+)$/)?.[1];
  if (!version) throw new Error(`no release found: ${to}`);
  const file = join(KEPT, `${version}.apk`);
  if (!existsSync(file)) {
    const a = await get(`${HOME}/download/v${version}/the-ad-was-true-${version}.apk`);
    mkdirSync(KEPT, { recursive: true });
    /* another run may be fetching it at the same time: it appears only when it is whole */
    const half = `${file}.${process.pid}`;
    writeFileSync(half, Buffer.from(await a.arrayBuffer()));
    renameSync(half, file);
  }
  let files;
  try {
    files = unzip(readFileSync(file));
  } catch (e) {
    rmSync(file, { force: true });
    throw e;
  }
  return { version, read: (path) => files.get(`assets/${path}`)?.() ?? null };
};
