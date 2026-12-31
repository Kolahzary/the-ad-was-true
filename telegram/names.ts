// Finds the name of a game in what somebody wrote: one of ours, or somebody else's with an ad that looked like ours (ads.json).
import ads from "./ads.json" with { type: "json" };
import type { Game } from "./chat.ts";

/** "King's Choice!" and "kings choice" are the same: small letters and figures, with one space between words. */
const plain = (s: string) =>
    s
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\p{M}'’®™]/gu, "")
      /* letters that look the same and are written with another key, and Persian figures */
      .replaceAll("ı", "i")
      .replaceAll("ي", "ی")
      .replaceAll("ك", "ک")
      .replace(/[۰-۹]/g, (d) => `${d.charCodeAt(0) - 0x6f0}`)
      .replaceAll("&", " and ")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim(),
  /** How many letters are wrong, missing or too many. */
  slips = (a: string, b: string) => {
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++)
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row = next;
    }
    return row[b.length];
  };
/** The name that somebody means, or nothing. Rather nothing than a wrong one: it says something about somebody's game. */
export const meant = (text: string, names: string[]) => {
  const said = plain(text),
    /* "whiteout survival game" */
    tight = said.replace(/ (game|ad|ads|app)$/, "").replaceAll(" ", "");
  if (said.length < 3 || said.length > 100) return;
  /* what stands before the colon is a name too: Z Route: Redemption */
  const all = names.flatMap((name) => [...new Set([name, name.split(":")[0]])].map((n) => ({ name, n: plain(n) }))),
    only = (some: typeof all) => {
      const found = [...new Set(some.map((s) => s.name))];
      return found.length === 1 ? found[0] : undefined;
    },
    /* "the ad for homescapes": the longest name in it */
    inside = all.filter(({ n }) => ` ${said} `.includes(` ${n} `)).sort((a, b) => b.n.length - a.n.length);
  return (
    all.find(({ n }) => n.replaceAll(" ", "") === tight)?.name ??
    inside[0]?.name ??
    (tight.length >= 5 ? only(all.filter(({ n }) => n.replaceAll(" ", "").startsWith(tight))) : undefined) ??
    only(
      all.filter(({ n }) => {
        const right = n.replaceAll(" ", "");
        return slips(tight, right) <= (right.length >= 10 ? 2 : right.length >= 6 ? 1 : 0);
      }),
    )
  );
};

/** What somebody's words are the name of: a game of ours, or somebody else's with an ad that looked like ours. */
export const known = (text: string, list: Game[]) => {
  const names = list.flatMap((g) => (g.names ?? [g.title]).map((name) => ({ name, g }))),
    called = meant(
      text,
      names.map((n) => n.name),
    ),
    own = names.find((n) => n.name === called)?.g,
    name = called ?? meant(text, [...new Set(ads.map((a) => a.name))]);
  return {
    own,
    name,
    seen: ads.flatMap((a) => {
      const g = a.name === name && list.find((g) => g.game === a.game);
      return g ? [{ ...a, title: g.title, still: g.still }] : [];
    }),
  };
};
export type Known = ReturnType<typeof known>;
