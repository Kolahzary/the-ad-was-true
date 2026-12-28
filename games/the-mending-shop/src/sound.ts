// A music box, a clock on the wall, and clay, glass and brass.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.14,
  step: 0.27,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      part = Math.floor(i / 96) % 3;
    if (s % 3 === 0) hiss(0.015, s ? 0.03 : 0.05, s ? 2600 : 3300, 6);
    const c = [
      [53, 60, 65, 69],
      [53, 60, 65, 69],
      [50, 57, 62, 65],
      [50, 57, 62, 65],
      [46, 53, 58, 62],
      [46, 53, 58, 65],
      [48, 55, 60, 64],
      [48, 55, 58, 64],
    ][bar % 8];
    if (part < 2) {
      const n = c[[0, 1, 2, 3, 2, 1][s]] + 12;
      tone(midi(n), 0.7, "sine", s ? 0.06 : 0.1);
      tone(midi(n + 24), 0.15, "sine", 0.02);
    }
    const tune = [
      [81, 0, 0, 79, 0, 77],
      [76, 0, 77, 72, 0, 0],
      [74, 0, 0, 77, 0, 81],
      [79, 0, 0, 0, 0, 0],
      [82, 0, 81, 79, 0, 77],
      [79, 0, 0, 77, 0, 74],
      [72, 0, 76, 79, 0, 82],
      [81, 0, 0, 0, 0, 0],
      [84, 0, 0, 81, 0, 77],
      [79, 0, 81, 77, 0, 0],
      [74, 0, 0, 77, 0, 86],
      [84, 0, 0, 0, 0, 0],
      [82, 0, 81, 79, 0, 82],
      [81, 0, 79, 77, 0, 74],
      [76, 0, 0, 79, 0, 76],
      [77, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune && part) {
      tone(midi(tune), 1, "sine", 0.1);
      tone(midi(tune + 12) * 1.004, 0.4, "sine", 0.03);
    }
  },
});
export { wake };
const SOUND = {
  lift: () => {
    hiss(0.03, 0.07, 3800, 3);
    tone(1250, 0.05, "sine", 0.05, 1400);
  },
  turn: () => {
    hiss(0.05, 0.08, 1900, 2);
    tone(520, 0.05, "sine", 0.06, 640);
  },
  lay: () => {
    tone(190, 0.09, "sine", 0.2, 110);
    hiss(0.03, 0.12, 1300, 1.6);
  },
  click: () => {
    hiss(0.02, 0.4, 4200, 5);
    tone(1900, 0.05, "triangle", 0.16, 1500);
    tone(midi(84), 0.9, "sine", 0.11);
    tone(midi(91), 1.1, "sine", 0.08, undefined, 0.07);
  },
  clink: () => {
    tone(2637, 0.5, "sine", 0.09);
    tone(3951, 0.35, "sine", 0.05, undefined, 0.01);
    hiss(0.015, 0.2, 6000, 6);
  },
  gear: () => {
    for (let i = 0; i < 3; i++) hiss(0.02, 0.28, 2400 - i * 300, 7, undefined, i * 0.045);
    tone(240, 0.1, "triangle", 0.2, 170);
  },
  no: () => {
    tone(180, 0.08, "square", 0.05, 150);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  back: () => tone(300, 0.1, "triangle", 0.08, 210),
  hint: () => run([77, 81, 84], 0.07, 0.5, 0.09, "sine"),
  bell: () => {
    for (const [f, v] of [
      [1318, 0.16],
      [2640, 0.07],
      [3560, 0.04],
    ])
      (tone(f, 1.3, "sine", v), tone(f * 1.12, 1.1, "sine", v * 0.8, undefined, 0.16));
  },
  won: () =>
    [65, 69, 72, 77, 81, 84, 89].forEach((n, i) => tone(midi(n), 1.1, "sine", 0.12, undefined, 0.15 + i * 0.08)),
  strike: () => {
    for (const [n, v] of [
      [53, 0.3],
      [65, 0.16],
      [68, 0.08],
      [77, 0.06],
    ])
      tone(midi(n), 2.6, "sine", v);
  },
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 50)) SOUND[w]();
};
