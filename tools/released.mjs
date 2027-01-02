// The pages of the last released version, as they are in the app on people's phones: a save of today has to open there, too.
// They come out of the app itself, so nothing old has to be built. It is fetched once and kept in node_modules/.cache.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { ROOT } from "./lib.mjs";

const HOME = "https://github.com/Kolahzary/the-ad-was-true/releases",
  KEPT = join(ROOT, "node_modules/.cache/released");
/** The answer and all that is in it. GitHub is sometimes busy, and a line can be slow: as long as something arrives it may take its time. Only
 *  when nothing came for `quiet` ms it is tried again, from where it stopped, and given up after three such times without anything new. */
export const get = async (url, how = {}, { quiet = 30000, pause = 3000 } = {}) => {
  let parts = [],
    had = 0;
  for (let n = 1; ; n++) {
    const before = had,
      stop = new AbortController();
    let timer;
    const alive = () => {
      clearTimeout(timer);
      timer = setTimeout(() => stop.abort(new Error(`nothing came for ${quiet / 1000} s from ${url}`)), quiet);
    };
    try {
      alive();
      const a = await fetch(url, {
        ...how,
        signal: stop.signal,
        headers: { ...how.headers, ...(had && { range: `bytes=${had}-` }) },
      });
      if (a.status >= 400) throw new Error(`${a.status} for ${url}`);
      /* whoever can't go on in the middle sends all of it again */
      if (had && a.status !== 206) {
        parts = [];
        had = 0;
      }
      for await (const part of a.body ?? []) {
        alive();
        parts.push(part);
        had += part.length;
      }
      return { headers: a.headers, body: Buffer.concat(parts) };
    } catch (e) {
      if (had > before) n = 0;
      if (n === 3) throw e;
      await new Promise((ok) => setTimeout(ok, Math.max(1, n) * pause));
    } finally {
      clearTimeout(timer);
    }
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
    const { body } = await get(`${HOME}/download/v${version}/the-ad-was-true-${version}.apk`);
    mkdirSync(KEPT, { recursive: true });
    /* another run may be fetching it at the same time: it appears only when it is whole */
    const half = `${file}.${process.pid}`;
    writeFileSync(half, body);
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
