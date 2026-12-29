// A small radio on the shelf, scissors, water and a dryer.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.13,
  step: 0.24,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 12,
      bar = Math.floor(i / 12) % 8,
      root = [48, 45, 50, 43, 48, 45, 50, 43][bar],
      minor = [0, 1, 1, 0, 0, 1, 1, 0][bar];
    if (s === 0) tone(midi(root), 0.6, "triangle", 0.24);
    if (s === 6) tone(midi(root + 7), 0.5, "triangle", 0.16);
    if (s % 6 === 3) for (const n of [12, minor ? 15 : 16, 19]) tone(midi(root + n), 0.22, "sine", 0.07);
    if (s % 3 === 0) hiss(0.03, 0.04, 5200, 3);
    const tune = [
      [76, 0, 0, 79, 0, 0, 84, 0, 0, 0, 79, 0],
      [81, 0, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0],
      [77, 0, 0, 81, 0, 0, 86, 0, 0, 0, 84, 0],
      [83, 0, 0, 0, 0, 79, 0, 0, 0, 0, 0, 0],
      [84, 0, 0, 83, 0, 0, 81, 0, 0, 0, 79, 0],
      [76, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0],
      [74, 0, 0, 77, 0, 0, 81, 0, 0, 0, 77, 0],
      [79, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune && Math.floor(i / 96) % 3 !== 2) tone(midi(tune), 0.34, "sine", 0.1);
  },
});
export { wake };
const SOUND = {
  snip: () => {
    hiss(0.05, 0.3, 5200, 4, 7600);
    hiss(0.06, 0.34, 3800, 4, 6400, 0.09);
    tone(2300, 0.05, "square", 0.03, 1500, 0.09);
  },
  water: () => {
    for (let i = 0; i < 3; i++) hiss(0.16, 0.24, 2600, 0.8, 5200, i * 0.2);
  },
  dryer: () => {
    hiss(0.9, 0.2, 900, 0.7, 1500);
    tone(150, 0.9, "sawtooth", 0.03, 210);
  },
  fan: () => {
    hiss(2, 0.16, 500, 0.6, 900);
    tone(96, 2, "sawtooth", 0.02, 104);
  },
  comb: () => {
    for (let i = 0; i < 5; i++) hiss(0.025, 0.16, 2400 + i * 260, 5, 2600, i * 0.045);
  },
  no: () => tone(210, 0.18, "triangle", 0.16, 150),
  look: () => hiss(0.1, 0.14, 2400, 1.2, 1200),
  ask: () => run([67, 71], 0.09, 0.2, 0.12),
  hint: () => run([76, 83], 0.12, 0.5, 0.11, "sine"),
  bell: () => run([88, 84], 0.13, 0.6, 0.1, "sine"),
  glad: () => run([72, 76, 79], 0.08, 0.35, 0.14),
  won: () => run([67, 72, 76, 79, 84], 0.1, 0.45, 0.15),
  lost: () => run([64, 60, 57, 52], 0.17, 0.4, 0.15),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 50)) SOUND[w]();
};
