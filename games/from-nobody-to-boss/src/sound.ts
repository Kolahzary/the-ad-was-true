// A tune that strolls up a hill, and everything that jingles on the way.
import { makeSound, midi, once } from "../../../shared/kit";
const { wake, tone, hiss, run } = makeSound({
  volume: 0.14,
  step: 0.2,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      root = [48, 48, 53, 48, 50, 55, 48, 55, 57, 53, 48, 50, 53, 55, 48, 43][bar],
      minor = [2, 4, 9].includes((root - 48 + 24) % 12);
    if (s === 0) tone(midi(root - 12), 0.24, "triangle", 0.2);
    if (s === 4) tone(midi(root - 5), 0.2, "triangle", 0.14);
    if (s === 2 || s === 6) {
      for (const n of [0, minor ? 3 : 4, 7]) tone(midi(root + 12 + n), 0.08, "square", 0.016);
      hiss(0.02, 0.05, 4800, 4);
    }
    const tune = [
      [67, 0, 72, 0, 76, 0, 74, 72],
      [67, 0, 0, 0, 64, 0, 67, 0],
      [69, 0, 72, 0, 77, 0, 76, 74],
      [72, 0, 0, 0, 0, 0, 0, 0],
      [74, 0, 77, 0, 81, 0, 79, 77],
      [74, 0, 71, 0, 67, 0, 0, 0],
      [76, 0, 74, 72, 67, 0, 72, 0],
      [74, 0, 0, 0, 0, 0, 67, 0],
      [76, 0, 0, 76, 72, 0, 69, 0],
      [77, 0, 0, 77, 72, 0, 69, 0],
      [79, 0, 76, 0, 72, 0, 67, 0],
      [74, 0, 0, 0, 69, 0, 0, 0],
      [81, 0, 79, 77, 72, 0, 77, 0],
      [79, 0, 77, 74, 71, 0, 74, 0],
      [72, 0, 0, 0, 67, 0, 64, 0],
      [0, 0, 67, 0, 69, 0, 71, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.17, "triangle", 0.1);
  },
});
export { wake };
const SOUND = {
  tap: () => tone(620, 0.05, "square", 0.05),
  go: () => {
    for (let i = 0; i < 3; i++) hiss(0.05, 0.16, 900 + (i % 2) * 400, 2, undefined, i * 0.13);
  },
  no: () => {
    tone(190, 0.08, "square", 0.05, 160);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  coins: () => {
    for (let i = 0; i < 4; i++) tone(1500 + (i % 2) * 500, 0.09, "triangle", 0.09, undefined, i * 0.07);
  },
  up: () => run([67, 72, 76, 79], 0.07, 0.22, 0.09, "square"),
  dress: () => {
    hiss(0.2, 0.25, 900, 0.9, 2400);
    run([72, 79], 0.1, 0.2, 0.1, "triangle");
  },
  take: () => run([69, 74], 0.06, 0.12, 0.1, "triangle"),
  mud: () => {
    for (let i = 0; i < 3; i++) (hiss(0.13, 0.35, 320, 1, 140, i * 0.16), tone(170, 0.1, "sine", 0.14, 70, i * 0.16));
  },
  wash: () => {
    hiss(0.6, 0.25, 1500, 0.8, 700);
    for (let i = 0; i < 4; i++) tone(700 + i * 160, 0.07, "sine", 0.08, 1200 + i * 200, i * 0.11);
  },
  heart: () => run([72, 76, 79, 84], 0.12, 0.4, 0.1, "sine"),
  rival: () => run([55, 58, 61], 0.08, 0.16, 0.08, "square"),
  night: () => run([72, 67, 64, 60], 0.22, 0.5, 0.08, "sine"),
  morning: () => {
    run([67, 72, 76], 0.09, 0.2, 0.09, "triangle");
    for (let i = 0; i < 3; i++) tone(2100, 0.07, "sine", 0.05, 2900, 0.4 + i * 0.12);
  },
  back: () => run([72, 67], 0.05, 0.08, 0.08, "triangle"),
  hint: () => run([76, 81], 0.07, 0.2, 0.09, "triangle"),
  lost: () => run([67, 64, 60, 55], 0.15, 0.25, 0.09, "square"),
  won: () => run([60, 64, 67, 72, 76, 79, 84], 0.08, 0.35, 0.1, "square"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
