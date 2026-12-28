// The voice of the game: the shared sound, and a slow tune that is quieter behind a card and quicker in the last wave.
import { makeSound, midi } from "../../../shared/kit";
import { ui } from "./effects.js";
import { G, LAST } from "./rules.js";
const CHORDS = [
  [48, 64, 67, 72],
  [45, 64, 69, 72],
  [41, 65, 69, 72],
  [43, 62, 67, 71],
];
export const { wake, tone, hiss } = makeSound({
  loud: 0.55,
  volume: 0.5,
  step: () => (G && G.active && G.wave >= LAST ? 0.17 : 0.2),
  note: (bar, tone) => {
    const c = CHORDS[(bar >> 3) % 4],
      i = bar % 8,
      quiet = ui.modal ? 0.4 : 1;
    if (i % 4 == 0) tone(midi(c[0]), 0.28, "triangle", 0.3 * quiet);
    if (i == 3 || i == 6) tone(midi(c[0] + 7), 0.16, "triangle", 0.16 * quiet);
    const m = [1, 3, 2, 3, 1, 2, 3, 2][(i + ((bar >> 5) & 1) * 3) % 8];
    if (i != 4 || bar & 8) tone(midi(c[m] + 12), 0.17, "sine", 0.11 * quiet);
  },
});
