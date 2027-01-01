// Saving in the browser. A private window may refuse it: then the game goes on without. No page needed, so rules can use it too.
// Every game saves and reads only through this file: a page whose save is older than what is there now must not write over it.
const page = typeof between === "undefined" ? null : between;
export const keep = (key: string, value: string) => {
  if (page?.old) return;
  page?.saving?.(key, value);
  put(key, value);
};
/** Another window may have saved the same game since: then both belong in it, see joined() in between.js. */
const put = (key: string, mine?: string) => {
  try {
    const value = page?.joined ? page.joined(key, mine) : mine;
    if (value === undefined) localStorage.removeItem(key);
    else localStorage[key] = value;
  } catch {
    /* private mode */
  }
};
export const kept = (key: string): string | undefined => {
  page?.reads?.add(key);
  try {
    page?.had?.(key, localStorage[key]);
    return localStorage[key];
  } catch {
    return undefined;
  }
};
export const forget = (key: string) => {
  if (page?.old) return;
  put(key);
};
/** What was saved, over what a new player starts with. Whatever a newer version saved besides stays in it. */
export const saved = <T extends object>(key: string, start: T): T => {
  try {
    return { ...start, ...JSON.parse(kept(key) || "{}") };
  } catch {
    return start; // unreadable
  }
};
