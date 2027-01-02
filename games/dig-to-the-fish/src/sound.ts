// Bubbles, digging and a lazy underwater tune that hurries when the lava is close.
import { makeSound, midi, once } from "../../../shared/kit";
/** How close the lava is and how full the bowl, 0 to 1. The game keeps them up to date. */
export const danger = { near: 0, fill: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.26,
  step: () => 0.19 - 0.05 * danger.near,
  note: (bar, tone) => {
    const i = bar % 16,
      root = [48, 45, 41, 43][(bar >> 4) % 4],
      third = root === 45 ? 3 : 4;
    if (i === 0 || i === 6 || i === 10) tone(midi(root - (i === 10 ? 5 : 0)), 0.24, "sine", 0.42);
    if (i % 4 === 2) for (const n of [third, 7, 12]) tone(midi(root + 12 + n), 0.09, "triangle", 0.08);
    /* the melody bubbles: every note slides up a little */
    const tune =
        bar & 64
          ? [0, -1, 7, -1, 12, -1, 9, 7, -1, 4, -1, 7, -1, -1, 2, -1]
          : [12, -1, -1, 9, -1, 7, -1, -1, 4, -1, 7, -1, 9, -1, -1, -1],
      n = tune[i];
    if (bar & 16 && n >= 0) {
      const f = midi(60 + n);
      tone(f, 0.16, "sine", 0.18, f * 1.06);
    }
  },
});
export { wake };
const SOUND: Record<string, () => void> = {
  dig: () => {
    if (once("dig", 70)) hiss(0.07, 0.22, 500 + Math.random() * 500, 1.2, 300);
  },
  rock: () => {
    if (once("rock", 160)) tone(240, 0.05, "square", 0.06, 150);
  },
  /** One drop arrives: the fuller the bowl, the higher. */
  splash: () => {
    if (!once("splash", 55)) return;
    const f = 380 + danger.fill * 520 + Math.random() * 60;
    tone(f, 0.08, "sine", 0.13, f * 1.7);
  },
  steam: () => {
    if (once("steam", 60)) hiss(0.35, 0.22, 4800, 0.8, 2200);
  },
  /** A quack, and the door slides away. */
  door: () => {
    for (const at of [0, 0.13]) tone(560, 0.1, "sawtooth", 0.13, 330, at);
    hiss(0.4, 0.2, 900, 1, 300);
    run([72, 79], 0.09, 0.2, 0.18, "sine");
  },
  /** The sponge takes a drop, and then it is full. */
  drink: () => {
    if (once("drink", 90)) tone(250 + Math.random() * 60, 0.07, "sine", 0.14, 150);
  },
  full: () => {
    tone(150, 0.24, "sine", 0.3, 300);
    hiss(0.16, 0.16, 700, 1, 300);
  },
  star: () => run([79, 84, 91], 0.06, 0.18, 0.2, "sine"),
  win: () => run([67, 72, 76, 79, 84, 79, 88], 0.09, 0.26, 0.24),
  fried: () => {
    hiss(0.9, 0.5, 3000, 0.6, 700);
    tone(160, 0.5, "sawtooth", 0.14, 60);
    [62, 58, 55, 50].forEach((n, i) => tone(midi(n), 0.28, "triangle", 0.22, midi(n), 0.35 + i * 0.17));
  },
  dry: () => run([62, 60, 57, 53], 0.17, 0.28, 0.22),
};
export const play = (n: string) => SOUND[n]?.();
