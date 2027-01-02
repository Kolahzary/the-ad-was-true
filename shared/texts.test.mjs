// The other languages: no sentence missing or left over, the same places for numbers in each, and what the letters need. See texts/README.md.
import { LANGUAGES, PAGES, english, has, onlyIn, translated } from "../tools/texts.mjs";

export const testTexts = async (ok) => {
  const places = (s) => (s.match(/\{\w+\}|<\/?\w+>/g) ?? []).sort().join(" "),
    /* names, codes and keys that nobody translates */
    LATIN = /\b(A|D|ADTRUE|ADLINK|QR|MIT|WebGL|Actual Gameplay|Alex Hedtke|Planck\.js)\b|<\/?\w+>|\{\w+\}/g,
    NOT = {
      /* letters and figures of another alphabet that look nearly the same, and Latin ones */
      fa: [
        [/[0-9]/, "has English figures"],
        [/[يكى٠-٩]/, "has Arabic letters or figures"],
        [/[A-Za-z]/, "has Latin letters"],
        [/[,;?%]/, "has an English sign, not ، ؛ ؟ or ٪"],
        [/ة|هٔ/, "has ه with a sign above: ه‌ی is what we write"],
        [/(^|[\s«\ufffc])ن?می [^\s]/, "has a space after می, not a half-space"],
        [/ \u200c|\u200c |\u200c$/, "has a half-space next to a space"],
      ],
      tr: [[/[âîû]?[ìíÌÍ]|i̇/, "has an i that is none"]],
    };
  /* one English sentence for two things. "The stream" carries a fish away in Small fish, big sea, and is a small river in The winter clearing.
     "Level {n}" is what one plays, and how strong a bottle is in Picnic Panic.
     "{n} more" are people who wait for The plague doctor, and trees and stones to cut in Under the sand */
  const TWO_THINGS = ["The stream", "Level {n}", "{n} more"];
  for (const l of Object.keys(LANGUAGES)) {
    const everywhere = new Map();
    for (const page of PAGES) {
      if (!has(page, l)) continue;
      const theirs = translated(page, l),
        all = english(page),
        who = `${page}, ${l}:`;
      for (const s of all) ok(theirs[s], who, "nothing for", s);
      for (const [s, said] of Object.entries(theirs)) {
        ok(all.includes(s), who, "nobody says any more", s);
        ok(places(s) === places(said), who, "other places for numbers or other tags in", said);
        /* a sign of its own in their place: without one, what stood on both sides of them would become one word */
        for (const [sign, what] of NOT[l]) ok(!sign.test(said.replace(LATIN, "\ufffc")), who, what, said);
        /* "%1" alone is only a number there. Of the people it is "%1'i" */
        if (l === "tr" && /^(Only )?\d+% (?!more|faster|online)/.test(s))
          ok(/%\d+'/.test(said), who, "one percent of whom?", said);
        ok(said === ", " || said === "، " || said === said.trim(), who, "has a space at an end:", said);
        /* one English sentence is one sentence in every language, wherever it stands */
        /* but a game that is made in one language ("only") has a name and words of its own */
        if (onlyIn()[page] || TWO_THINGS.includes(s)) continue;
        ok((everywhere.get(s) ?? said) === said, who, "says", said, "and elsewhere", everywhere.get(s));
        everywhere.set(s, said);
      }
    }
    ok(everywhere.size > 0, "no texts at all in", l);
  }
  /* without a page everything is in English, with the numbers in their places */
  const { figures, t } = await import("./texts.ts");
  ok(
    t("{n} of {all} stars", { n: 3, all: 9 }) === "3 of 9 stars" && figures("2-3") === "2-3",
    "English is not English",
  );
};
