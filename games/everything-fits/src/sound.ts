// A small guitar on a balcony, wood on wood, and a doorbell.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: 0.23,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 8;
    if (s % 2 === 0) hiss(0.02, 0.03, 5200, 4);
    if (Math.floor(i / 64) % 4 === 3) return;
    const c = [
      [50, 57, 62, 66],
      [47, 54, 62, 66],
      [52, 59, 62, 67],
      [45, 57, 61, 67],
      [50, 57, 62, 66],
      [47, 54, 62, 69],
      [52, 55, 62, 67],
      [45, 57, 61, 64],
    ][bar];
    const pick = [0, 2, 3, 1, 0, 3, 2, 1][s];
    tone(midi(c[pick]), 0.55, "triangle", pick ? 0.07 : 0.14);
    const tune = [
      [78, 0, 0, 76, 0, 74, 0, 0],
      [0, 0, 74, 0, 78, 0, 81, 0],
      [79, 0, 0, 78, 0, 76, 0, 0],
      [0, 0, 73, 0, 76, 0, 0, 0],
      [78, 0, 0, 81, 0, 86, 0, 0],
      [0, 0, 85, 0, 83, 0, 81, 0],
      [79, 0, 76, 0, 0, 0, 71, 0],
      [73, 0, 0, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune && Math.floor(i / 64) % 2) tone(midi(tune), 0.4, "sine", 0.07);
  },
});
export { wake };
const SOUND = {
  lift: () => tone(330, 0.07, "sine", 0.12, 420),
  turn: () => {
    hiss(0.05, 0.1, 1500, 2);
    tone(420, 0.06, "sine", 0.08, 520);
  },
  lay: () => {
    tone(150, 0.12, "sine", 0.34, 80);
    hiss(0.05, 0.2, 900, 1.4);
  },
  back: () => tone(260, 0.12, "triangle", 0.1, 180),
  wish: () => run([74, 81], 0.08, 0.35, 0.12, "sine"),
  no: () => run([57, 53], 0.13, 0.3, 0.13, "triangle"),
  hint: () => run([69, 76, 81], 0.07, 0.4, 0.11, "sine"),
  won: () => {
    tone(midi(83), 0.9, "sine", 0.18);
    tone(midi(79), 1.1, "sine", 0.18, undefined, 0.3);
    [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => tone(midi(n), 0.7, "triangle", 0.12, undefined, 0.75 + i * 0.09));
  },
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 50)) SOUND[w]();
};
