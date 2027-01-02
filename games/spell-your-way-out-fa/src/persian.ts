// What makes this game the Persian one: its scenes, its save, its fake ad and its keyboard.
import { be } from "../../spell-your-way-out/src/version.ts";
import { chapters } from "./scenes.ts";
import "./things.ts";
import "./words.ts";
be({
  save: "spellfa",
  chapters,
  /* the letters join: a word is shown in one piece */
  joined: true,
  /* an Arabic keyboard writes these two in another way */
  key: (typed) => ({ ي: "ی", ى: "ی", ك: "ک" })[typed] ?? typed,
  looks: {
    /* grandfather without his hat, and somebody who comes late to the queue */
    bald: { shirt: "#8a6fb0", beard: "#e6e4ef", wide: 1.2 },
    late: { shirt: "#e8b23a", tash: "#23123b" },
    /* the father of the house, a little girl, and somebody with a big hat */
    baba: { shirt: "#3f7f8c", tash: "#6b6478", wide: 1.35 },
    girl: { shirt: "#e0609a", hat: "bun", skirt: "#e0609a", size: 0.7 },
    khan: { shirt: "#5a3f2c", hat: "dark", hatC: "#3a2a20", tash: "#23123b", wide: 1.8 },
    after: { shirt: "#5f8f45", tash: "#8a5a3c", wide: 1.2 },
    you: { shirt: "#8a6fb0", hat: "old", tash: "#d8d4e4", wide: 1.2 },
  },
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
