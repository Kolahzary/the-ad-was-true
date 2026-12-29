// A cake shop in the morning: a waltz on a small organ, plates, and a till.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.17,
  step: 0.23,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      root = [48, 53, 55, 48, 57, 50, 55, 55, 48, 53, 52, 57, 50, 55, 48, 43][bar],
      minor = [57, 50, 52].includes(root);
    if (s === 0) tone(midi(root - 12), 0.4, "triangle", 0.34);
    if (s === 2 || s === 4) for (const n of [12, minor ? 15 : 16, 19]) tone(midi(root + n), 0.16, "triangle", 0.07);
    if (s === 2 || s === 4) hiss(0.04, 0.03, 6000, 1);
    const tune = [
      [76, -1, 79, -1, 76, -1],
      [77, -1, -1, 72, 74, 77],
      [79, -1, 77, -1, 74, -1],
      [76, -1, -1, -1, -1, -1],
      [72, -1, 76, -1, 81, -1],
      [77, -1, -1, 76, 74, -1],
      [71, -1, 74, -1, 79, -1],
      [74, -1, -1, -1, -1, -1],
    ][bar % 8][s];
    if (tune > 0 && Math.floor(i / 96) % 3 !== 2) tone(midi(tune), 0.3, "sine", 0.11);
  },
});
export { wake };
/** A slice lands: each one a step higher. */
export const slice = (n: number) => tone(midi(67 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n)]), 0.14, "sine", 0.15);
/** row: the how-manieth cake with this plate. */
export const sell = (row: number) => {
  const r = 72 + (row - 1) * 3;
  run([r, r + 4, r + 7, r + 12], 0.06, 0.32, 0.15, "sine");
  hiss(0.12, 0.13, 4800, 1, 7000);
};
const SOUND = {
  lift: () => tone(540, 0.06, "triangle", 0.12, 680),
  put: () => {
    tone(1250, 0.12, "sine", 0.08, 1180);
    hiss(0.05, 0.22, 700, 1);
  },
  back: () => tone(560, 0.1, "triangle", 0.12, 400),
  open: () => {
    tone(1900, 0.6, "sine", 0.09, 1890);
    tone(2850, 0.4, "sine", 0.05, 2840, 0.05);
  },
  cat: () => {
    tone(560, 0.14, "sawtooth", 0.045, 820);
    tone(820, 0.24, "sawtooth", 0.045, 480, 0.13);
  },
  nibble: () => {
    for (const i of [0, 1, 2]) tone(1650 + i * 130, 0.05, "square", 0.03, 1350, i * 0.07);
    hiss(0.05, 0.1, 5200, 1);
  },
  full: () => run([88, 91, 86], 0.08, 0.12, 0.08, "square"),
  over: () => tone(480, 0.03, "sine", 0.05, 520),
  won: () => run([72, 76, 79, 84, 83, 84, 88], 0.11, 0.42, 0.17, "sine"),
  lost: () => run([64, 62, 59, 55], 0.17, 0.4, 0.17),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 50)) SOUND[w]();
};
