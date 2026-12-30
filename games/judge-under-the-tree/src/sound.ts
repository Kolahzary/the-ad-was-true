// A lazy tune for a warm afternoon, and everything that splashes, barks and honks.
import { makeSound, midi, once } from "../../../shared/kit";
const { wake, tone, hiss, run } = makeSound({
  volume: 0.13,
  step: 0.23,
  note: (i, tone, hiss) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      root = [50, 50, 55, 50, 57, 55, 50, 57, 47, 47, 55, 50, 52, 57, 50, 50][bar],
      minor = root === 47 || root === 52;
    if (s === 0) tone(midi(root - 12), 0.4, "triangle", 0.2);
    if (s === 2 || s === 4) for (const n of [0, minor ? 3 : 4, 7]) tone(midi(root + 12 + n), 0.1, "triangle", 0.03);
    if (s === 3) hiss(0.03, 0.04, 5200, 4);
    const tune = [
      [74, 0, 78, 81, 0, 78],
      [76, 0, 74, 0, 0, 0],
      [79, 0, 78, 79, 0, 83],
      [81, 0, 0, 78, 0, 0],
      [76, 0, 76, 78, 0, 79],
      [83, 0, 81, 79, 0, 0],
      [78, 0, 74, 78, 0, 81],
      [76, 0, 0, 0, 0, 0],
      [78, 0, 74, 71, 0, 74],
      [78, 0, 0, 74, 0, 0],
      [79, 0, 83, 86, 0, 83],
      [81, 0, 78, 74, 0, 0],
      [76, 0, 79, 83, 0, 79],
      [81, 0, 79, 76, 0, 73],
      [74, 0, 0, 78, 0, 0],
      [74, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.24, "sine", 0.1);
  },
});
export { wake };
const HONK = (w = 0) => {
  tone(420, 0.16, "sawtooth", 0.09, 330, w);
  tone(210, 0.16, "square", 0.05, 165, w);
};
const SOUND = {
  tap: () => tone(620, 0.05, "square", 0.05),
  no: () => {
    tone(190, 0.08, "square", 0.05, 160);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  bench: () => tone(300, 0.08, "triangle", 0.12, 180),
  hands: () => {
    hiss(0.5, 0.25, 1400, 0.8, 500, 0.3);
    for (let i = 0; i < 4; i++) tone(500 + i * 130, 0.07, "sine", 0.08, 900 + i * 200, 0.45 + i * 0.1);
  },
  smell: () => {
    for (let i = 0; i < 3; i++) hiss(0.07, 0.2, 2600, 3, 3200, i * 0.16);
    tone(260, 0.12, "square", 0.08, 160, 0.75);
    tone(280, 0.14, "square", 0.08, 150, 0.95);
  },
  voice: () => run([88, 84, 91, 86], 0.12, 0.1, 0.06, "square"),
  walk: () => {
    for (let i = 0; i < 6; i++) hiss(0.04, 0.16, 1800, 3, undefined, i * 0.1);
    HONK(0.85);
    HONK(1.1);
  },
  honk: () => HONK(),
  saw: () => {
    for (let i = 0; i < 3; i++) tone(200 + i * 50, 0.2, "sawtooth", 0.03, 260 - i * 30, i * 0.25);
    tone(110, 0.2, "sine", 0.25, 60, 0.95);
  },
  other: () => {
    for (let i = 0; i < 4; i++) hiss(0.05, 0.14, 900 + (i % 2) * 400, 2, undefined, i * 0.16);
  },
  seen: () => run([76, 81], 0.07, 0.2, 0.09, "triangle"),
  hint: () => run([76, 81, 85], 0.07, 0.2, 0.09, "triangle"),
  drum: () => {
    for (let i = 0; i < 8; i++) hiss(0.06, 0.12 + i * 0.02, 240, 1.4, undefined, i * 0.07);
  },
  lost: () => run([67, 64, 60, 55], 0.15, 0.25, 0.09, "square"),
  won: () => run([62, 66, 69, 74, 78, 81, 86], 0.08, 0.35, 0.1, "square"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
