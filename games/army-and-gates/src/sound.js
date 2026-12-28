// The voice of the game: the shared sound, and a march that hurries for a boss and rests while the game is paused.
import { makeSound, midi } from "../../../shared/kit";
import { G } from "./rules.js";
import { V } from "./scene.js";
export const { wake, tone, hiss } = makeSound({
  volume: 0.42,
  on: () => V.mode != "paused",
  step: () => (G && G.boss ? 0.108 : 0.122),
  note: (bar, tone, hiss) => {
    const i = bar % 16,
      root = [45, 45, 41, 43][(bar >> 4) % 4],
      q = V.mode == "play" ? 1 : 0.5;
    if (i % 4 == 0) tone(120, 0.14, "sine", 0.5 * q, 45);
    if (i % 8 == 4) hiss(0.1, 0.3 * q, 1900, 0.8, 1200);
    if (i % 2 == 1) hiss(0.03, 0.12 * q, 7000, 2);
    if ([0, 3, 6, 8, 11, 14].includes(i)) tone(midi(root), 0.15, "sawtooth", 0.11 * q);
    if (bar & 32 && [0, 2, 5, 7, 10, 12].includes(i))
      tone(
        midi(root + [24, 27, 31, 34, 31, 27][[0, 2, 5, 7, 10, 12].indexOf(i)]),
        0.13,
        "square",
        0.045 * q,
        midi(root + 24),
      );
  },
});
