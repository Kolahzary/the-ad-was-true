// Saving in the browser. A private window may refuse it: then the game goes on without. No page needed, so rules can use it too.
export const keep = (key: string, value: string) => {
  try {
    localStorage[key] = value;
  } catch {
    /* private mode */
  }
};
export const kept = (key: string): string | undefined => {
  try {
    return localStorage[key];
  } catch {
    return undefined;
  }
};
export const forget = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* private mode */
  }
};
/** What was saved, over what a new player starts with. Whatever a newer version saved besides stays in it. */
export const saved = <T extends object>(key: string, start: T): T => {
  try {
    return { ...start, ...JSON.parse(kept(key) || "{}") };
  } catch {
    return start; // unreadable
  }
};
