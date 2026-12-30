// A small band behind the curtain, and rings that sound like bells.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.14,
  step: 0.2,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      root = [48, 48, 53, 48, 45, 50, 55, 55, 48, 52, 53, 53, 50, 55, 48, 48][bar],
      minor = root === 45 || root === 50 || root === 52;
    if (s === 0) tone(midi(root), 0.34, "triangle", 0.2);
    if (s === 2 || s === 4) {
      tone(midi(root + 12 + (minor ? 3 : 4)), 0.1, "triangle", 0.07);
      tone(midi(root + 19), 0.1, "triangle", 0.06);
      hiss(0.025, 0.03, 5200, 8);
    }
    const tune = [
      [76, 0, 79, 0, 84, 0],
      [83, 0, 0, 0, 79, 0],
      [81, 0, 77, 0, 72, 0],
      [79, 0, 0, 0, 0, 0],
      [72, 0, 76, 0, 81, 0],
      [79, 0, 77, 0, 74, 0],
      [71, 0, 74, 0, 77, 0],
      [76, 0, 74, 0, 0, 0],
      [76, 0, 79, 0, 84, 0],
      [86, 0, 83, 0, 79, 0],
      [81, 0, 84, 0, 81, 0],
      [77, 0, 0, 0, 0, 0],
      [74, 0, 77, 0, 81, 0],
      [79, 0, 77, 0, 71, 0],
      [72, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.3, "sine", 0.13);
  },
});
export { wake };
const bell = (n: number, w = 0) => {
  tone(midi(n), 1.1, "sine", 0.16, midi(n), w);
  tone(midi(n) * 2.76, 0.5, "sine", 0.05, midi(n) * 2.76, w);
  tone(midi(n) * 5.4, 0.2, "sine", 0.025, midi(n) * 5.4, w);
};
const SOUND = {
  tick: () => hiss(0.018, 0.09, 3400, 6),
  knock: () => {
    tone(420, 0.07, "triangle", 0.2, 260);
    hiss(0.05, 0.16, 1500, 3);
  },
  nail: () => tone(240, 0.12, "square", 0.05, 200),
  off: () => {},
  silk: () => hiss(0.32, 0.1, 2600, 1.2),
  won: () => [72, 76, 79, 84, 88].forEach((n, i) => bell(n, i * 0.1)),
  back: () => run([72, 67], 0.05, 0.08, 0.08, "triangle"),
  hint: () => run([76, 81], 0.07, 0.2, 0.09, "triangle"),
  ad: () => run([72, 72, 79], 0.07, 0.09, 0.07, "square"),
  lost: () => run([64, 60, 57, 52], 0.13, 0.22, 0.1, "square"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, w === "tick" ? 25 : 60)) SOUND[w]();
};
/** Each ring that comes off has its own note. */
export const chime = (n: number) => bell([72, 76, 79, 84, 88][n % 5]);
