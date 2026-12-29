// A march for a clockwork, and everything that clicks, clonks and crunches.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { fight: false };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: () => (air.fight ? 0.15 : 0.19),
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 8,
      root = [48, 48, 53, 48, 55, 53, 50, 55][bar];
    if (s === 0 || s === 4) tone(midi(root - (s ? 5 : 0)), 0.17, "triangle", 0.2);
    if (s % 2 === 0) hiss(0.015, 0.05, s % 4 ? 3600 : 2400, 8);
    if (s === 2 || s === 6) for (const n of [0, bar === 6 ? 3 : 4, 7]) tone(midi(root + 12 + n), 0.06, "square", 0.016);
    if (air.fight && s === 7) hiss(0.05, 0.1, 300, 1);
    const tune = [
      [67, 0, 64, 0, 67, 0, 72, 0],
      [71, 0, 67, 0, 64, 0, 0, 0],
      [69, 0, 65, 0, 69, 0, 72, 0],
      [67, 0, 0, 64, 60, 0, 0, 0],
      [71, 0, 74, 0, 71, 0, 67, 0],
      [69, 0, 72, 0, 69, 0, 65, 0],
      [65, 0, 69, 0, 74, 0, 72, 0],
      [71, 0, 67, 0, 71, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.13, "triangle", 0.1);
  },
});
export { wake };
const SOUND = {
  tap: () => tone(620, 0.05, "square", 0.05),
  take: () => tone(480, 0.05, "square", 0.05, 640),
  put: () => {
    hiss(0.05, 0.25, 2200, 4);
    tone(240, 0.07, "triangle", 0.18, 180);
  },
  no: () => {
    tone(190, 0.08, "square", 0.05, 160);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  lever: () => {
    hiss(0.12, 0.3, 700, 1.5, 1500);
    tone(130, 0.18, "triangle", 0.25, 90, 0.1);
  },
  crunch: () => {
    for (let i = 0; i < 4; i++) hiss(0.07, 0.35, 900 - i * 130, 2, 400, i * 0.07);
    tone(90, 0.35, "sawtooth", 0.12, 50, 0.05);
  },
  click: () => hiss(0.015, 0.06, 3000, 7),
  arrow: () => {
    tone(330, 0.09, "triangle", 0.14, 160);
    hiss(0.14, 0.12, 2600, 1.2, 1200);
  },
  hit: () => tone(200, 0.08, "square", 0.05, 120),
  ping: () => {
    tone(1500, 0.12, "triangle", 0.09, 1300);
    tone(2250, 0.09, "sine", 0.05);
  },
  blow: () => {
    tone(110, 0.22, "sine", 0.4, 45);
    hiss(0.1, 0.3, 500, 0.9, 200);
  },
  clonk: () => {
    tone(420, 0.1, "triangle", 0.12, 380);
    hiss(0.05, 0.16, 1500, 4);
  },
  bang: () => {
    tone(80, 0.2, "sine", 0.35, 50);
    hiss(0.09, 0.2, 350, 1);
  },
  in: () => run([72, 76], 0.08, 0.12, 0.1),
  hint: () => run([76, 81], 0.09, 0.16, 0.1),
  won: () => run([60, 64, 67, 72, 76, 79], 0.1, 0.24, 0.16),
  lost: () => run([55, 52, 48, 43], 0.18, 0.3, 0.14),
};
export type Sound = keyof typeof SOUND;
export const play = (s: Sound) => {
  if (once(s, 60)) SOUND[s]();
};
