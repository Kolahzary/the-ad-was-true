// A slow caravan tune with a hand drum. And sand, wood and hammers.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true, storm: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.17,
  step: 0.2,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 16,
      bar = Math.floor(i / 16) % 8,
      root = [50, 50, 55, 50, 51, 48, 55, 50][bar];
    if (s === 0 || s === 6 || s === 10) tone(118, 0.16, "sine", 0.3, 62);
    if (s === 4 || s === 12 || s === 14) hiss(0.05, 0.1, 2300, 2, 1500);
    if (s % 8 === 0) tone(midi(root - 12), 1.5, "triangle", 0.2);
    if (s % 4 === 2)
      tone(midi(root + [7, 12, 7, 16][(s - 2) / 4] - (root === 51 && s === 14 ? 0 : 0)), 0.3, "triangle", 0.06);
    const tune = [
      [74, -1, 75, 78, -1, 79, -1, 81, -1, 79, 78, -1, 75, -1, 74, -1],
      [-1, -1, 74, -1, 75, -1, 74, 72, 74, -1, -1, -1, -1, -1, -1, -1],
      [79, -1, 81, 82, -1, 81, -1, 79, -1, 81, 79, -1, 78, -1, 75, -1],
      [78, -1, -1, 75, 74, -1, -1, -1, 74, -1, -1, -1, -1, -1, -1, -1],
      [75, -1, 79, -1, 82, -1, 81, 79, -1, 78, 79, -1, 75, -1, -1, -1],
      [72, -1, 75, -1, 79, -1, 78, 75, -1, 74, 75, -1, 72, -1, -1, -1],
      [79, -1, 78, 79, 81, -1, 79, -1, 78, -1, 75, -1, 74, -1, 72, -1],
      [74, -1, -1, 75, 74, -1, -1, -1, 74, -1, -1, -1, -1, -1, -1, -1],
    ][bar][s];
    if (tune > 0 && i % 384 < 256) tone(midi(tune), 0.42, "sine", 0.1);
    if (air.storm > 0.05 && s % 8 === 0) hiss(1.9, 0.22 * air.storm, 500, 1.2, 900);
  },
});
export { wake };
const SOUND = {
  sand: () => hiss(0.16, 0.13, 3200, 0.8, 1500),
  dig: () => hiss(0.12, 0.2, 1500, 1.2, 700),
  chop: () => {
    hiss(0.05, 0.36, 1300, 1.2, 600);
    tone(190, 0.08, "triangle", 0.28, 110);
  },
  rock: () => {
    hiss(0.04, 0.3, 3600, 2, 2200);
    tone(820, 0.07, "square", 0.05, 610);
  },
  far: () => tone(170, 0.05, "triangle", 0.05, 110),
  saw: () => {
    hiss(0.22, 0.12, 2600, 3, 3400);
    tone(midi(74), 0.08, "triangle", 0.1);
  },
  nail: () => {
    tone(1250, 0.05, "square", 0.05, 900);
    hiss(0.03, 0.2, 2500, 2);
  },
  built: () => run([62, 66, 69, 74, 78], 0.07, 0.4, 0.17, "triangle"),
  found: () => run([69, 74, 78, 81, 86], 0.08, 0.42, 0.18, "triangle"),
  hey: () => run([76, 81], 0.09, 0.14, 0.08, "triangle"),
  bark: () => run([57, 60], 0.09, 0.07, 0.16, "square"),
  full: () => tone(300, 0.1, "square", 0.05, 240),
  won: () => run([62, 66, 69, 74, 73, 74, 78, 81, 86], 0.13, 0.6, 0.18, "triangle"),
  storm: () => {
    hiss(2.6, 0.5, 500, 0.7, 1400);
    run([62, 58, 55, 50], 0.24, 0.5, 0.14);
  },
  /* stakes go into the ground, and come out of it */
  open: () => {
    hiss(0.3, 0.22, 700, 1.4, 260);
    tone(180, 0.22, "triangle", 0.16, 90);
  },
  shut: () => {
    hiss(0.2, 0.2, 400, 1.4, 900);
    tone(110, 0.16, "triangle", 0.2, 170);
  },
  tap: () => tone(520, 0.05, "triangle", 0.12, 640),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 70)) SOUND[w]();
};
/** Things landing on a pile: higher, the higher the pile. */
export const pluck = (n: number, v = 0.12) => {
  if (once("pluck", 45)) tone(midi(62 + Math.min(20, n)), 0.09, "triangle", v);
};
