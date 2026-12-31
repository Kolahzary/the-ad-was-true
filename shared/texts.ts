// Every sentence a player reads goes through t(). The English one stands in the code, the others in texts/<language>.json of the game, next
// to the English one. No page needed, so rules can use it too: without one everything is in English. See shared/texts/README.md.
type Values = Record<string, string | number>;
const page = typeof between === "undefined" ? null : between;
/** t("{n} of {all} stars", { n: 3, all: 9 }). Always a whole sentence, never pieces of one: the words stand in another order elsewhere. */
export const t = (english: string, values: Values = {}): string =>
  page?.text?.(english, values) ?? english.replace(/\{(\w+)\}/g, (all, k) => `${values[k] ?? all}`);
/** A number, or a level like 2-3, that stands by itself, in the figures of the language. */
export const figures = (v: string | number): string => page?.figures?.(v) ?? `${v}`;
/** A percentage in the language: 8.3%, %8,3. */
export const percent = (v: number | string): string => t("{n}%", { n: `${v}`.replace(".", t(".")) });
