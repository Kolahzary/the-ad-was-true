// What makes this game the Turkish one: its scenes, its save, its fake ad and its keyboard.
import { be } from "../../spell-your-way-out/src/version.ts";
import { chapters } from "./scenes.ts";
import "./words.ts";
/** An English keyboard has only one of the two. */
const NEAR = ["Iİ", "SŞ", "GĞ", "OÖ", "UÜ", "CÇ"];
be({
  save: "spelltr",
  chapters,
  /* İ and ı are two letters here: i becomes İ, ı becomes I. Where only the near letter lies on the wheel, that one is meant */
  key: (typed, wheel) => {
    const letter = typed.toLocaleUpperCase("tr"),
      near = NEAR.find((pair) => pair.includes(letter))?.replace(letter, "");
    return near && !wheel.includes(letter) && wheel.includes(near) ? near : letter;
  },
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
