// Under water: a bouncy tune, and a dark one when somebody is after you.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true, hunted: false };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.13,
  step: 0.165,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      root = [45, 45, 50, 45, 52, 50, 45, 52][bar % 8];
    if (air.hunted) {
      /* a heart that beats */
      if (s === 0 || s === 1 || s === 4 || s === 5) tone(midi(root - (s % 4 ? 0 : 5)), 0.16, "triangle", 0.15);
      if (s === 2) tone(midi(root + 24 + (bar % 2 ? 1 : 0)), 0.12, "square", 0.018);
      if (s === 6) tone(midi(root + 27 + (bar % 2 ? 1 : 0)), 0.12, "square", 0.018);
      return;
    }
    if (s === 0 || s === 5) tone(midi(root), 0.24, "triangle", 0.12);
    if (s === 3) tone(midi(root + 12), 0.12, "triangle", 0.06);
    if (s % 4 === 2) hiss(0.03, 0.016, 6400, 3);
    const tune = [
      [69, 0, 72, 0, 76, 0, 72, 0],
      [74, 72, 0, 69, 0, 0, 67, 0],
      [69, 0, 74, 0, 77, 0, 74, 0],
      [76, 0, 0, 72, 0, 69, 0, 0],
      [71, 0, 76, 0, 79, 0, 76, 74],
      [72, 0, 0, 74, 0, 0, 69, 0],
      [72, 0, 69, 0, 67, 0, 64, 0],
      [69, 0, 0, 0, 0, 0, 0, 0],
    ][bar % 8][s];
    if (tune && bar < 13) tone(midi(tune), 0.17, "sine", 0.085);
  },
});
export { wake };
const SOUND = {
  eat: () => (tone(300, 0.07, "sine", 0.2, 620), hiss(0.04, 0.05, 2600, 2)),
  big: () => (
    tone(180, 0.12, "sine", 0.24, 420),
    hiss(0.07, 0.07, 1800, 2),
    tone(90, 0.12, "triangle", 0.12, 60, 0.05)
  ),
  grow: () => run([60, 64, 67, 72], 0.06, 0.16, 0.1, "triangle"),
  bite: () => (
    tone(220, 0.24, "sawtooth", 0.12, 60),
    hiss(0.2, 0.18, 600, 0.8, 200),
    tone(140, 0.14, "sine", 0.2, 520, 0.5)
  ),
  sting: () => (tone(900, 0.05, "square", 0.05, 300), tone(700, 0.08, "square", 0.05, 200, 0.06)),
  pearl: () => run([76, 81, 85, 88, 93], 0.07, 0.3, 0.07, "sine"),
  seen: () => run([70, 76], 0.09, 0.12, 0.07, "square"),
  tired: () => (hiss(0.3, 0.06, 900, 1, 300), tone(260, 0.3, "sine", 0.07, 150)),
  shark: () => (tone(60, 0.6, "sawtooth", 0.13, 95), run([46, 47, 46, 47], 0.13, 0.12, 0.1, "square")),
  ink: () => (hiss(0.45, 0.12, 500, 0.9, 160), tone(190, 0.2, "sine", 0.13, 90)),
  lost: () => run([64, 60, 57, 52], 0.16, 0.26, 0.09, "triangle"),
  won: () => (
    tone(110, 0.34, "sawtooth", 0.1, 70, 0.35),
    run([60, 64, 67, 72, 76, 79, 84], 0.08, 0.3, 0.1, "triangle")
  ),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
