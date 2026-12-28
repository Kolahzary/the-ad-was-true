// A small hotel at night: a double bass, brushes, a piano far away, and a bell on the desk.
import { makeSound, midi, once } from "../../../shared/kit";
/** hurry: how much is going on, 0 to 1. */
export const air = { on: true, hurry: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.19,
  step: () => 0.24 - air.hurry * 0.07,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      root = [45, 45, 50, 50, 52, 52, 45, 43, 41, 41, 48, 48, 50, 52, 45, 40][bar];
    if (s % 2 === 0) tone(midi(root - 12 + [0, 7, 12, 10][s / 2]), 0.32, "triangle", 0.3);
    if (s % 2 || air.hurry > 0.5) hiss(0.05, 0.045, 6200, 0.8);
    if (s === 4) hiss(0.1, 0.09, 2400, 0.7, 1500);
    const tune = [
      [12, -1, -1, 15, -1, 19, -1, -1],
      [-1, -1, 17, -1, 15, -1, 12, -1],
      [-1, 10, -1, 12, -1, -1, -1, -1],
      [-1, -1, -1, -1, 7, -1, 10, -1],
    ][bar % 4][s];
    if (tune >= 0 && bar % 8 < 6) tone(midi(57 + tune), 0.5, "sine", 0.1);
    if (s === 3) for (const n of [12, 15, 19]) tone(midi(root + n), 0.22, "sine", 0.045);
  },
});
export { wake };
const SOUND = {
  bell: () => {
    for (const [i, w] of [0, 0.16].entries()) {
      tone(2090 - i * 60, 0.7, "sine", 0.16, 2080, w);
      tone(4180, 0.3, "sine", 0.05, 4170, w);
    }
  },
  want: () => run([76, 72], 0.09, 0.18, 0.13, "sine"),
  take: () => tone(420, 0.07, "triangle", 0.16, 620),
  put: () => tone(560, 0.08, "triangle", 0.13, 360),
  cook: () => {
    hiss(0.25, 0.14, 2400, 1, 5200);
    tone(150, 0.08, "square", 0.04, 90);
  },
  ready: () => tone(1500, 0.5, "sine", 0.08, 2300),
  serve: () => run([72, 76, 81], 0.06, 0.25, 0.16, "sine"),
  coin: () => run([88, 93], 0.05, 0.16, 0.09, "square"),
  bed: () => hiss(0.4, 0.16, 900, 0.8, 2600),
  mop: () => {
    for (let i = 0; i < 4; i++) hiss(0.2, 0.15, 700, 1.2, 1700, i * 0.32);
  },
  water: () => hiss(0.8, 0.16, 1700, 0.8, 800),
  cross: () => run([57, 53], 0.13, 0.22, 0.2, "sawtooth"),
  left: () => {
    run([60, 56, 53, 48], 0.12, 0.25, 0.16);
    hiss(0.12, 0.4, 300, 0.8, 120, 0.42);
  },
  sleep: () => run([72, 67, 64], 0.16, 0.45, 0.08, "sine"),
  dark: () => {
    tone(320, 0.7, "sawtooth", 0.12, 40);
    hiss(0.15, 0.3, 3000, 0.8);
  },
  light: () => run([55, 62, 67, 74], 0.05, 0.3, 0.14, "triangle"),
  key: () => {
    hiss(0.05, 0.12, 5200, 3);
    run([79, 84], 0.07, 0.2, 0.13, "sine");
  },
  no: () => tone(170, 0.14, "square", 0.07, 130),
  tap: () => tone(700, 0.04, "triangle", 0.1, 820),
  build: () => {
    for (let i = 0; i < 3; i++) hiss(0.05, 0.3, 1100, 1.5, 800, i * 0.13);
    run([67, 72, 76, 79], 0.08, 0.3, 0.15, "sine");
  },
  won: () => run([57, 60, 64, 69, 67, 69, 72, 76], 0.11, 0.42, 0.17, "sine"),
  lost: () => run([60, 58, 55, 51], 0.17, 0.4, 0.17),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 70)) SOUND[w]();
};
export const trumpet = () => {
  if (once("trumpet", 1500)) run([69, 69, 74, 73, 69, 65], 0.13, 0.17, 0.05, "sawtooth");
};
export const baby = () => {
  if (once("baby", 1700))
    for (let i = 0; i < 2; i++) {
      tone(620, 0.2, "sawtooth", 0.035, 900, i * 0.5);
      tone(900, 0.25, "sawtooth", 0.035, 560, i * 0.5 + 0.2);
    }
};
