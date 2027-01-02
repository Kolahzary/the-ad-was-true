// A rolling tune for a rolling machine, and everything that crumbles, rattles and rings.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: 0.15,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      root = [43, 43, 46, 48, 43, 43, 50, 48][bar % 8];
    if (s % 2 === 0) tone(midi(root + (s === 4 ? 7 : s === 6 ? 10 : 0)), 0.12, "triangle", 0.19);
    if (s === 2 || s === 6) hiss(0.03, 0.06, 4200, 3);
    if (s === 4) hiss(0.05, 0.07, 1500, 1.5);
    const tune = [
      [67, 0, 0, 70, 0, 72, 0, 0],
      [74, 0, 72, 0, 70, 0, 67, 0],
      [70, 0, 0, 74, 0, 77, 0, 0],
      [76, 0, 72, 0, 0, 0, 0, 0],
      [67, 0, 0, 70, 0, 72, 0, 74],
      [79, 0, 77, 0, 74, 0, 72, 0],
      [74, 0, 0, 78, 0, 81, 0, 0],
      [79, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 79, 0, 77, 79, 0, 0],
      [0, 0, 74, 0, 72, 74, 0, 0],
      [0, 0, 77, 0, 74, 77, 0, 0],
      [76, 0, 74, 0, 72, 0, 70, 0],
      [0, 0, 79, 0, 77, 79, 0, 82],
      [81, 0, 79, 0, 77, 0, 74, 0],
      [72, 0, 74, 0, 78, 0, 81, 0],
      [79, 0, 0, 0, 67, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.13, "square", 0.03);
  },
});
export { wake };
const SOUND = {
  crumble: () => hiss(0.07, 0.16, 500 + Math.random() * 500, 1.1, 260),
  ore: () => {
    hiss(0.05, 0.14, 2200, 3);
    tone(900 + Math.random() * 300, 0.07, "triangle", 0.09);
  },
  gem: () => run([84, 88, 91], 0.05, 0.16, 0.09, "triangle"),
  sell: () => {
    hiss(0.04, 0.12, 900, 2);
    tone(700 + Math.random() * 200, 0.04, "square", 0.025);
  },
  hard: () => {
    tone(240, 0.05, "square", 0.05, 200);
    hiss(0.05, 0.12, 3600, 5);
  },
  splash: () => hiss(0.16, 0.2, 1100, 0.9, 500),
  slide: () => hiss(0.12, 0.06, 1700, 0.8, 900),
  buy: () => run([67, 74, 79], 0.06, 0.16, 0.09, "square"),
  no: () => {
    tone(190, 0.08, "square", 0.05, 160);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  low: () => run([76, 71], 0.1, 0.12, 0.07, "square"),
  dark: () => run([60, 57, 52, 45], 0.14, 0.3, 0.1, "triangle"),
  find: () => run([72, 76, 79, 84], 0.09, 0.26, 0.1, "triangle"),
  won: () => run([55, 62, 67, 71, 74, 79, 83], 0.08, 0.32, 0.1, "square"),
  light: () => run([72, 79, 84, 88], 0.05, 0.22, 0.08, "triangle"),
  fuse: () => hiss(0.5, 0.12, 5200, 4, 3000),
  bang: () => {
    hiss(0.7, 0.9, 700, 0.6, 70);
    tone(90, 0.5, "sine", 0.5, 32);
    tone(140, 0.16, "square", 0.12, 40);
  },
  tick: () => tone(1500, 0.03, "square", 0.05, 900),
  full: () => run([74, 69], 0.07, 0.1, 0.06, "triangle"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound, gap = 60) => {
  if (once(w, gap)) SOUND[w]();
};
