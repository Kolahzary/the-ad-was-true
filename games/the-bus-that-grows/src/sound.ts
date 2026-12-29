// A tune for driving on a sunny morning, and the sounds of a bus and a town.
import { makeSound, midi, once } from "../../../shared/kit";
/** The game keeps it up to date. night: 0 in the morning, 1 when the last lamp goes on. */
export const mood = { on: true, night: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.22,
  step: () => (mood.night > 0.82 ? 0.135 : 0.155),
  on: () => mood.on,
  note: (bar, tone, hiss) => {
    const i = bar % 16,
      part = Math.floor(bar / 16) % 8,
      root = [48, 48, 53, 48, 57, 53, 55, 55][part],
      minor = root === 57;
    if (i % 8 === 0) tone(midi(root - 12), 0.24, "triangle", 0.3);
    if (i % 8 === 4) tone(midi(root - 5), 0.2, "triangle", 0.24);
    if (i % 4 === 2) for (const q of [0, minor ? 3 : 4, 7]) tone(midi(root + 12 + q), 0.09, "triangle", 0.07);
    const tune = [
      [16, -1, 19, -1, 24, -1, 19, 21, -1, 19, 16, -1, 12, -1, -1, -1],
      [16, -1, 19, -1, 24, -1, 26, 28, -1, 26, 24, -1, 19, -1, -1, -1],
      [21, -1, 24, -1, 21, 19, -1, 17, -1, -1, 19, 21, 24, -1, -1, -1],
      [19, -1, 16, -1, 12, 14, 16, -1, 19, -1, -1, -1, -1, -1, -1, -1],
    ][part % 4][i];
    if (tune >= 0 && part !== 7) tone(midi(48 + tune), 0.17, "square", 0.035);
    if (i % 4 === 0) hiss(0.03, 0.1, 5200, 2);
    if (i % 16 === 12) hiss(0.07, 0.12, 2400, 1);
  },
});
export { wake };
const SOUND: Record<string, () => void> = {
  on: () => tone(420, 0.1, "sine", 0.2, 760),
  off: () => run([76, 83], 0.07, 0.22, 0.2),
  bump: () => {
    tone(120, 0.24, "sine", 0.5, 40);
    hiss(0.16, 0.45, 500, 0.8, 160);
  },
  cake: () => {
    hiss(0.2, 0.4, 700, 1.5, 200);
    run([67, 63, 60], 0.13, 0.25, 0.18);
  },
  scrape: () => {
    if (once("scrape", 220)) hiss(0.22, 0.16, 2300, 3, 1700);
  },
  bell: () => {
    for (let i = 0; i < 7; i++) tone(i % 2 ? 880 : 1040, 0.16, "triangle", 0.17, i % 2 ? 870 : 1030, i * 0.2);
  },
  band: () => {
    for (let i = 0; i < 6; i++) hiss(0.06, 0.28, 900, 1, 700, i * 0.17);
    run([60, 64, 67, 72], 0.17, 0.2, 0.14, "square");
  },
  quack: () => {
    for (const w of [0, 0.2, 0.5]) tone(420, 0.11, "sawtooth", 0.12, 250, w);
  },
  train: () => {
    for (const f of [311, 392]) tone(f, 0.8, "triangle", 0.14, f * 0.99);
    for (let i = 0; i < 10; i++) hiss(0.09, 0.2, 400, 1, 300, 0.6 + i * 0.32);
  },
  sea: () => {
    for (const w of [0, 0.9, 1.8]) hiss(0.8, 0.22, 700, 0.7, 260, w);
  },
  horn: () => {
    for (const f of [147, 185]) tone(f, 0.7, "sawtooth", 0.09, f * 0.98);
  },
  whistle: () => {
    for (const w of [0, 0.3, 0.6]) tone(2350, w > 0.5 ? 0.6 : 0.2, "square", 0.06, 2280, w);
  },
  saw: () => {
    hiss(0.05, 0.3, 3200, 2, 2600);
    hiss(0.05, 0.25, 2200, 2, 1800, 0.09);
  },
  gone: () => run([76, 72, 67, 64], 0.09, 0.3, 0.17),
  honk: () => {
    if (once("honk", 500)) for (const f of [349, 440]) tone(f, 0.2, "square", 0.05, f);
  },
  full: () => {
    if (once("full", 700)) run([55, 52], 0.12, 0.2, 0.15);
  },
  grow: () => {
    tone(140, 0.5, "sawtooth", 0.1, 520);
    run([60, 64, 67, 72, 76, 79], 0.07, 0.35, 0.18);
  },
  coins: () => run([79, 84, 88], 0.07, 0.3, 0.17),
  brake: () => {
    if (once("brake", 600)) hiss(0.25, 0.08, 3000, 5, 2000);
  },
  tick: () => tone(1300, 0.03, "square", 0.07, 1000),
  done: () => run([60, 64, 67, 72, 71, 72, 76, 79, 84], 0.1, 0.38, 0.2),
  dark: () => run([64, 63, 59, 55, 52], 0.2, 0.5, 0.18, "sine"),
  arrive: () => run([72, 76], 0.1, 0.2, 0.15),
};
export const play = (n: string) => SOUND[n]?.();
