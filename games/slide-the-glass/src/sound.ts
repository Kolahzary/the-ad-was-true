// A quiet bar: brushes, a bass, a vibraphone, and glasses that ring.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
let beat = 0;
const { wake, tone, hiss, run } = makeSound({
  volume: 0.2,
  step: () => (beat++ % 2 ? 0.17 : 0.25),
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      root = [48, 45, 50, 43, 52, 45, 50, 43, 53, 54, 48, 45, 50, 43, 48, 43][bar];
    if (s % 2 === 0) tone(midi(root - 12 + [0, 4, 7, 9][s / 2]), 0.3, "triangle", 0.3);
    hiss(0.09, s % 4 === 2 ? 0.1 : 0.045, 5200, 0.6, 3800);
    if (s === 7) hiss(0.04, 0.06, 6500, 1);
    const tune = [
      [-1, 16, -1, 14, 12, -1, -1, 9],
      [-1, -1, -1, 7, -1, 9, 12, -1],
      [16, -1, 14, -1, 12, -1, 9, -1],
      [-1, -1, 11, -1, -1, -1, -1, -1],
    ][bar % 4][s];
    if (tune >= 0 && bar < 12) tone(midi(60 + tune), 0.7, "sine", 0.1);
    if (bar >= 12 && s === 3) for (const n of [4, 7, 11]) tone(midi(root + 12 + n), 0.5, "sine", 0.05);
  },
});
export { wake };
export const clink = (v: number, k = 1) => {
  if (!once("clink", 35)) return;
  const l = Math.min(1, v / 110),
    f = 2300 - k * 130 + Math.random() * 160;
  tone(f, 0.35, "sine", 0.05 + l * 0.12, f * 0.995);
  tone(f * 1.51, 0.18, "sine", 0.02 + l * 0.05, f * 1.5);
  hiss(0.02, 0.05 + l * 0.12, 4200, 1);
};
export const rail = (v: number) => {
  if (once("rail", 40)) tone(680, 0.22, "triangle", 0.03 + Math.min(1, v / 120) * 0.1, 655);
};
export const slide = (v: number) => {
  if (once("slide", 70)) hiss(0.11, Math.min(0.055, v / 2600), 900 + v * 5, 1.4, 800 + v * 4);
};
export const merge = (k: number, row: number) => {
  const n = 60 + k * 2 + Math.min(row, 9) * 3;
  run([n, n + 4, n + 7, ...(row > 1 ? [n + 12] : [])], 0.05, 0.34, 0.17, "sine");
  hiss(0.2, 0.1, 1800, 1, 3600);
};
/** The ring that goes out from two big ones: a deep, soft knock on the wood under the bright notes. */
export const boom = (k: number) => {
  if (!once("boom", 45)) return;
  tone(150 - k * 9, 0.28, "sine", 0.3, 52);
  hiss(0.12, 0.12, 700, 0.8, 260);
};
const SOUND = {
  push: () => hiss(0.16, 0.18, 500, 1, 1500),
  pull: () => tone(240, 0.04, "sine", 0.05, 260),
  serve: () => run([72, 76, 79, 84], 0.07, 0.3, 0.17, "sine"),
  gulp: () => {
    for (let i = 0; i < 3; i++) tone(210 - i * 25, 0.08, "sine", 0.16, 120, i * 0.13);
  },
  smash: () => {
    hiss(0.35, 0.5, 3600, 0.7, 1800);
    for (const [i, f] of [3100, 4200, 2700, 3600].entries()) tone(f, 0.12, "sine", 0.07, f * 0.9, i * 0.05);
  },
  fall: () => tone(700, 0.4, "sine", 0.12, 140),
  meow: () => {
    tone(520, 0.16, "sawtooth", 0.06, 860);
    tone(860, 0.3, "sawtooth", 0.06, 430, 0.15);
  },
  pin: () => {
    tone(320, 0.12, "triangle", 0.2, 240);
    hiss(0.05, 0.2, 1500, 1);
  },
  lean: () => {
    tone(90, 0.6, "sawtooth", 0.05, 70);
    hiss(0.5, 0.06, 400, 3, 300);
  },
  won: () => run([60, 64, 67, 72, 71, 72, 76, 79], 0.1, 0.4, 0.18, "sine"),
  lost: () => run([60, 58, 55, 51], 0.16, 0.4, 0.17),
  tap: () => tone(520, 0.05, "triangle", 0.12, 640),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 60)) SOUND[w]();
};
