// A tune on tiptoe, and the voices of the family: everybody has their own pitch.
import { makeSound, midi, once } from "../../../shared/kit";
import type { Figure } from "./people.ts";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.14,
  step: 0.19,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      walk = [
        [45, 48, 52, 48],
        [45, 48, 51, 50],
        [41, 45, 48, 45],
        [40, 44, 47, 50],
      ][Math.floor(bar / 1) % 4];
    if (s % 2 === 0) tone(midi(walk[s / 2]), 0.16, "triangle", 0.17);
    if (s === 3 || s === 7) hiss(0.03, 0.035, 5200, 4);
    if (s === 6 && bar % 4 === 3) hiss(0.06, 0.04, 2400, 2);
    const tune = [
      [0, 0, 69, 0, 0, 72, 0, 0],
      [76, 0, 75, 0, 0, 0, 0, 0],
      [0, 0, 72, 0, 0, 69, 0, 0],
      [68, 0, 71, 0, 0, 0, 0, 0],
      [0, 0, 69, 0, 0, 72, 0, 76],
      [0, 0, 81, 0, 80, 0, 0, 0],
      [77, 0, 76, 0, 0, 72, 0, 0],
      [71, 0, 68, 0, 64, 0, 0, 0],
    ][bar % 8][s];
    if (tune && bar < 12) tone(midi(tune), 0.13, bar < 8 ? "sine" : "triangle", 0.07);
  },
});
export { wake };
const PITCH: Record<Figure, number> = {
  mina: 76,
  tilda: 73,
  pip: 82,
  cora: 78,
  linus: 62,
  barn: 55,
  anton: 60,
  cat: 88,
};
/** A few syllables without words. */
export const mumble = (w: Figure, long: number) => {
  const n = Math.min(9, 3 + Math.round(long / 16));
  for (let i = 0; i < n; i++)
    tone(
      midi(PITCH[w] + [0, 3, -2, 5, 0, -3, 2, 4, -4][(i * 5 + long) % 9]),
      0.07,
      "triangle",
      0.055,
      midi(PITCH[w] - 1),
      i * 0.095,
    );
};
const SOUND = {
  look: () => run([76, 81], 0.07, 0.14, 0.08, "triangle"),
  pick: () => tone(620, 0.05, "triangle", 0.08),
  caught: () => run([64, 70, 76], 0.06, 0.2, 0.1, "square"),
  no: () => run([57, 52], 0.12, 0.2, 0.08, "triangle"),
  hm: () => run([60, 62], 0.12, 0.14, 0.06, "triangle"),
  page: () => hiss(0.12, 0.09, 2600, 0.8, 1200),
  won: () => run([57, 64, 69, 72, 76, 81], 0.09, 0.32, 0.1, "triangle"),
  merge: () => run([72, 79, 84], 0.05, 0.12, 0.09, "square"),
  creak: () => tone(180, 0.5, "sawtooth", 0.025, 260),
  waltz: () => run([69, 76, 76, 67, 74, 74, 65, 72, 72, 64, 71, 76, 81], 0.2, 0.34, 0.09, "sine"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
