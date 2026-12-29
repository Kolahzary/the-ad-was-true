// A slow tune on a few plucked strings, and the small noises of a bar.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: 0.21,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      root = [50, 50, 55, 50, 57, 55, 50, 57][bar % 8];
    if (s === 0) tone(midi(root - 12), 0.5, "triangle", 0.17);
    if (s === 4) tone(midi(root - 5), 0.3, "triangle", 0.11);
    if (s === 3 || s === 6) hiss(0.03, 0.05, s === 3 ? 2600 : 4200, 9);
    const tune = [
      [74, 0, 0, 76, 0, 0, 81, 0],
      [79, 0, 76, 0, 74, 0, 0, 0],
      [71, 0, 0, 74, 0, 0, 76, 0],
      [74, 0, 0, 0, 0, 0, 69, 71],
      [73, 0, 0, 76, 0, 0, 81, 0],
      [83, 0, 81, 0, 79, 0, 76, 0],
      [78, 0, 0, 74, 0, 0, 71, 0],
      [69, 0, 0, 0, 0, 0, 0, 0],
      [86, 0, 0, 83, 0, 81, 0, 0],
      [79, 0, 81, 0, 76, 0, 0, 0],
      [83, 0, 0, 79, 0, 76, 0, 0],
      [74, 0, 76, 0, 71, 0, 0, 0],
      [73, 0, 76, 0, 81, 0, 85, 0],
      [83, 0, 0, 79, 0, 0, 76, 0],
      [78, 0, 76, 0, 74, 0, 71, 0],
      [74, 0, 0, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune) {
      tone(midi(tune), 0.34, "triangle", 0.11);
      tone(midi(tune + 12), 0.06, "square", 0.014);
    }
  },
});
export { wake };
const SOUND = {
  no: () => {
    tone(190, 0.08, "square", 0.05, 160);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  put: () => {
    tone(700, 0.05, "triangle", 0.16, 500);
    hiss(0.03, 0.16, 2400, 5);
  },
  eat: () => {
    for (let i = 0; i < 2; i++) hiss(0.06, 0.18, 900 + i * 300, 2, undefined, i * 0.09);
    run([79, 84], 0.06, 0.14, 0.07, "triangle");
  },
  full: () => run([76, 81, 86], 0.06, 0.22, 0.08, "triangle"),
  meow: () => tone(520, 0.35, "sawtooth", 0.05, 880),
  squawk: () => {
    tone(900, 0.09, "sawtooth", 0.045, 1300);
    tone(1250, 0.14, "sawtooth", 0.045, 760, 0.1);
  },
  back: () => run([72, 67], 0.05, 0.08, 0.08, "triangle"),
  lost: () => run([64, 60, 57, 52], 0.13, 0.22, 0.1, "square"),
  won: () => run([62, 69, 74, 78, 81, 86], 0.08, 0.3, 0.1, "triangle"),
  hint: () => run([76, 81], 0.07, 0.2, 0.09, "triangle"),
  ad: () => run([72, 72, 79], 0.07, 0.09, 0.07, "square"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
