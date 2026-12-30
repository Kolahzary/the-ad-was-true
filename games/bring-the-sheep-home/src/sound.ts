// A slow evening tune, bleating, barking, and gates.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.13,
  step: 0.21,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      root = [48, 53, 48, 55, 48, 53, 55, 48][bar % 8];
    if (s === 0) tone(midi(root), 0.5, "triangle", 0.12);
    if (s === 2 || s === 4) tone(midi(root + (s === 2 ? 7 : 16)), 0.22, "triangle", 0.05);
    if (s === 3 && bar % 4 === 3) hiss(0.05, 0.02, 5200, 3);
    const tune = [
      [67, 0, 0, 64, 0, 67],
      [69, 0, 0, 65, 0, 0],
      [67, 0, 0, 72, 0, 67],
      [62, 0, 0, 0, 0, 0],
      [64, 0, 0, 67, 0, 72],
      [69, 0, 72, 69, 0, 65],
      [67, 0, 65, 62, 0, 59],
      [60, 0, 0, 0, 0, 0],
    ][bar % 8][s];
    if (tune && bar < 12) tone(midi(tune), 0.36, "sine", 0.08);
  },
});
export { wake };
const baa = (at: number, low: number, w = 0) => {
  for (let i = 0; i < 6; i++)
    tone(
      low * (1 + (i % 2) * 0.09),
      0.075,
      "sawtooth",
      at * (i < 5 ? 1 : 0.5),
      low * (1 + (i % 2) * 0.05),
      w + i * 0.058,
    );
};
const SOUND = {
  open: () => (tone(190, 0.16, "sawtooth", 0.03, 320), tone(320, 0.06, "triangle", 0.12, 200, 0.12)),
  baa: () => baa(0.035, 360 + Math.random() * 120),
  eat: () => (hiss(0.05, 0.05, 2400, 2), hiss(0.05, 0.05, 2100, 2, 1800, 0.13), hiss(0.05, 0.05, 2500, 2, 2000, 0.27)),
  shut: () => (tone(110, 0.16, "square", 0.08, 70), hiss(0.08, 0.12, 900, 1)),
  crash: () => (
    hiss(0.25, 0.2, 700, 0.7, 260),
    tone(90, 0.2, "square", 0.09, 45),
    hiss(0.09, 0.12, 1800, 1, 700, 0.09)
  ),
  hens: () => run([79, 84, 79, 86, 79, 84, 88], 0.07, 0.05, 0.06, "square"),
  held: () => (tone(300, 0.09, "sawtooth", 0.11, 160), tone(310, 0.1, "sawtooth", 0.12, 150, 0.17)),
  bone: () => run([60, 64, 67], 0.08, 0.1, 0.07, "triangle"),
  caught: () => (baa(0.05, 520), run([62, 58, 53], 0.17, 0.26, 0.09, "triangle")),
  back: () => run([64, 60], 0.06, 0.08, 0.07, "triangle"),
  tap: () => tone(520, 0.05, "triangle", 0.07, 440),
  no: () => tone(170, 0.08, "triangle", 0.1, 130),
  home: () => (run([60, 64, 67, 72, 76, 79], 0.1, 0.34, 0.1, "triangle"), baa(0.03, 420, 0.7), baa(0.03, 500, 1.05)),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 70)) SOUND[w]();
};
