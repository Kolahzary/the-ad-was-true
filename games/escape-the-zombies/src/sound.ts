// A sneaking bass at night, shoes, groans and one very loud alarm clock.
import { makeSound, midi, once } from "../../../shared/kit";
/** How close the closest zombie is, 0 to 1, and whether the clock rings. The game keeps them up to date. */
export const mood = { near: 0, ring: false };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.24,
  step: () => 0.2 - 0.05 * mood.near,
  note: (bar, tone, hiss) => {
    const i = bar % 16,
      root = [40, 40, 43, 38][(bar >> 4) % 4];
    /* plucked bass on tiptoe */
    const bass = [0, -1, -1, 7, -1, -1, 10, -1, 12, -1, 10, -1, 7, -1, 6, -1][i];
    if (bass >= 0) tone(midi(root + bass), 0.16, "triangle", 0.5, midi(root + bass) * 0.99);
    if (i % 4 === 2) hiss(0.03, 0.12, 6500, 2, 6000);
    if (i === 4 || i === 12) hiss(0.05, 0.16, 1700, 1.4, 900);
    /* a little tune that never quite dares */
    const tune = bar & 64 ? [12, -1, -1, 15, -1, 14, -1, -1, 10, -1, -1, 7, -1, -1, -1, -1] : [],
      n = tune[i] ?? -1;
    if (n >= 0 && bar & 16) tone(midi(root + 24 + n), 0.22, "sine", 0.17);
    if (mood.ring && i % 2 === 0) tone(1900 + (i % 4) * 150, 0.09, "square", 0.05);
  },
});
export { wake };
const SOUND: Record<string, () => void> = {
  step: () => {
    hiss(0.05, 0.16, 900 + Math.random() * 300, 1.4, 500);
    tone(150, 0.05, "sine", 0.12, 90);
  },
  shuffle: () => {
    if (once("shuffle", 90)) hiss(0.13, 0.1, 420, 0.9, 260);
  },
  wall: () => {
    if (once("wall", 180)) tone(130, 0.08, "square", 0.05, 90);
  },
  take: () => run([76, 83], 0.06, 0.14, 0.22, "sine"),
  open: () => {
    tone(900, 0.04, "square", 0.08, 500);
    tone(420, 0.06, "square", 0.08, 700, 0.07);
    hiss(0.18, 0.16, 700, 1, 1600, 0.12);
  },
  slide: () => {
    if (!once("slide", 120)) return;
    hiss(0.2, 0.14, 1200, 1.1, 2600);
    tone(660, 0.07, "sine", 0.1, 880, 0.05);
  },
  smash: () => {
    hiss(0.16, 0.5, 900, 0.8, 300);
    tone(190, 0.14, "square", 0.14, 70);
  },
  hit: () => {
    tone(320, 0.12, "square", 0.16, 90);
    hiss(0.1, 0.35, 1500, 0.9, 500);
    tone(midi(50), 0.35, "sawtooth", 0.09, midi(38), 0.1);
  },
  fall: () => tone(620, 0.55, "sine", 0.22, 90),
  push: () => hiss(0.2, 0.3, 260, 1.2, 380),
  plug: () => {
    tone(120, 0.25, "sine", 0.4, 45);
    hiss(0.2, 0.35, 500, 0.8, 150);
  },
  wake: () => tone(midi(43), 0.5, "sawtooth", 0.13, midi(50)),
  groan: () => {
    if (once("groan", 2500)) tone(midi(38 + Math.random() * 5), 0.6, "sawtooth", 0.06, midi(36));
  },
  ring: () => {
    for (let i = 0; i < 9; i++) tone(i % 2 ? 2100 : 1750, 0.05, "square", 0.09, undefined, i * 0.055);
  },
  join: () => run([64, 69, 73, 76], 0.07, 0.16, 0.2),
  back: () => tone(520, 0.08, "sine", 0.14, 300),
  bitten: () => {
    hiss(0.14, 0.5, 2600, 1.2, 900);
    tone(midi(57), 0.7, "sawtooth", 0.14, midi(36), 0.05);
    [55, 54, 53, 48].forEach((n, i) => tone(midi(n), 0.26, "triangle", 0.2, midi(n), 0.4 + i * 0.16));
  },
  out: () => run([64, 67, 71, 76, 79, 76, 83], 0.085, 0.24, 0.23),
};
export const play = (n: string) => SOUND[n]?.();
