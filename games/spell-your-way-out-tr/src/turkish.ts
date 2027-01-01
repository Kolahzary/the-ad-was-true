// What makes this game the Turkish one: its scenes, its save, its fake ad and its keyboard.
import { be } from "../../spell-your-way-out/src/version.ts";
import { chapters } from "./scenes.ts";
import "./words.ts";
be({
  save: "spell-tr",
  chapters,
  /* İ and ı are two letters here: i becomes İ, ı becomes I */
  key: (typed) => typed.toLocaleUpperCase("tr"),
  /* the hand finds the honey and the clay, and never the fish */
  ad: {
    scene: "tr-ayakkabi",
    order: [3, 0, 4, 2, 1],
    title: "%99'u BALIK yazamıyor",
    words: [
      ["BAL", "Ona BALIK lazım!!"],
      ["KIL", "BEŞ harf! BEŞ!!"],
    ],
    end: "GÖZÜNÜN ÖNÜNDEYDİ!!",
  },
});
