import { chapters } from "./scenes";
import { be } from "./version";
import "./words";
be({
  save: "spell",
  chapters,
  /* before he had to go back */
  old: 25,
  /* the hand finds everything but the rope */
  ad: {
    scene: "high",
    order: [2, 0, 3, 1, 4],
    title: "99% can't spell ROPE",
    words: [
      ["PEAR", "He needs a ROPE!!"],
      ["OPERA", "FOUR letters! FOUR!!"],
    ],
    end: "It was RIGHT THERE!!",
  },
});
