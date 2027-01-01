// What makes this game the Persian one: its scenes, its save, its fake ad and its keyboard.
import { be } from "../../spell-your-way-out/src/version.ts";
import { chapters } from "./scenes.ts";
import "./things.ts";
import "./words.ts";
be({
  save: "spell-fa",
  chapters,
  /* the letters join: a word is shown in one piece */
  joined: true,
  /* an Arabic keyboard writes these two in another way */
  key: (typed) => ({ ي: "ی", ى: "ی", ك: "ک" })[typed] ?? typed,
  /* the hand stops one letter too early, and then takes the wrong one */
  ad: {
    scene: "fa-bakery",
    order: [0, 4, 3, 2, 1],
    title: "۹۹٪ نمی‌تونن بنویسن «سنگک»",
    words: [
      ["سنگ", "نه! سنگـــک!!"],
      ["سنگر", "کاف! آخرش کافه!!"],
    ],
    end: "همون‌جا بود دیگه!!",
  },
});
