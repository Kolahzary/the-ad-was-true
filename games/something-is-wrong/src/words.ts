// Small helpers for sentences.
export { figures, t } from "../../../shared/texts.ts";

/** "the cup" at the beginning of a sentence: "The cup". Every language has its own capitals. */
export const big = (s: string) =>
  s.charAt(0).toLocaleUpperCase(typeof document === "undefined" ? "en" : document.documentElement.lang || "en") +
  s.slice(1);
