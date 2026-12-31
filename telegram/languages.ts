// Which language somebody gets. What the bot says in each of them is in words/.
import { soon, type Table } from "./notes.ts";
import { en, type Words } from "./words/en.ts";
import { fa } from "./words/fa.ts";
import { tr } from "./words/tr.ts";

export type Lang = "en" | "tr" | "fa";
const ALL: Record<Lang, Words> = { en, tr, fa };
export const LANGS = Object.keys(ALL) as Lang[];
/** "tr-TR" is Turkish. Undefined: not one of ours. */
export const ours = (code: unknown) => LANGS.find((l) => l === `${code}`.toLowerCase().split(/[-_]/)[0]);
/** The languages that everybody gets by themselves. The others only show for somebody who chose them. */
export const live = (langs = "en") => langs.split(" ").flatMap((l) => ours(l) ?? []);
export const words = (lang: Lang = "en") => ALL[lang];
/** What somebody chose counts everywhere, otherwise the language of their Telegram if it is live. */
export const langOf = (langs: string | undefined, chosen: unknown, theirs: unknown): Lang =>
  ours(chosen) ?? live(langs).find((l) => l === ours(theirs)) ?? "en";

/** What a page or a chat says next to a name in Latin letters: Persian lines begin on the right all the same, whatever they begin with. */
export const turned = (text: string, lang: Lang = "en") => (lang === "fa" ? text.replace(/^(?=.)/gm, "\u200f") : text);

/** The language of one person: what is kept, or nothing. Never throws, without it the bot speaks as Telegram does. */
export const kept = (db: Table | undefined, who: number) =>
  soon(
    async () =>
      (await db?.prepare("SELECT lang, chosen FROM langs WHERE who = ?1").bind(who).first<{
        lang: string;
        chosen: number;
      }>()) ?? undefined,
    undefined,
  );
/** Keeps it, so that a message days later is in the same language. chosen: in the Settings, and then nothing else changes it. */
export const keep = (db: Table | undefined, who: number, lang: Lang, chosen = false) =>
  soon(async () => {
    if (!db) return false;
    await db
      .prepare(
        `INSERT INTO langs (who, lang, chosen) VALUES (?1, ?2, ?3)
          ON CONFLICT (who) DO UPDATE SET lang = ?2, chosen = ?3 WHERE ?3 = 1 OR chosen = 0`,
      )
      .bind(who, lang, chosen ? 1 : 0)
      .first();
    return true;
  }, false);
