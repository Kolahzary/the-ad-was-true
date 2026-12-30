// A sneaky little tune on plucked strings, and a sound for everything that can go wrong.
import { makeSound, midi, once } from "../../../shared/kit";
/** sneak: tiptoe, 0 or 1. The game keeps it up to date. */
export const mood = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.24,
  step: 0.17,
  on: () => mood.on,
  note: (bar, tone, hiss) => {
    const i = bar % 16,
      part = Math.floor(bar / 16) % 8,
      root = [45, 45, 50, 45, 52, 50, 45, 52][part],
      walk = [0, -1, -1, -1, 7, -1, -1, -1, 6, -1, -1, -1, 5, -1, 3, -1][i];
    if (walk >= 0) tone(midi(root + walk), 0.2, "triangle", 0.26);
    const tune = [
      [-1, -1, 12, -1, 15, -1, 12, -1, -1, -1, 18, -1, 17, -1, 15, -1],
      [-1, -1, 12, -1, 15, -1, 19, -1, 18, 17, 15, -1, -1, -1, -1, -1],
    ][part % 2][i];
    if (tune >= 0) tone(midi(root + 12 + tune), 0.12, "triangle", 0.13);
    if (i % 8 === 4) hiss(0.03, 0.12, 3200, 2);
    if (part === 7 && i > 11) tone(midi(root + 24 + i), 0.08, "triangle", 0.1);
  },
});
export { wake };
const steps = (n: number, gap = 0.13) => {
  for (let i = 0; i < n; i++) tone(170 - (i % 2) * 30, 0.05, "sine", 0.16, 80, i * gap);
};
const SOUND: Record<string, () => void> = {
  letter: () => {},
  no: () => {
    if (once("no", 180)) tone(150, 0.1, "square", 0.05, 100);
  },
  nope: () => run([55, 52], 0.12, 0.2, 0.16),
  found: () => run([72, 76, 79], 0.06, 0.18, 0.18),
  all: () => run([67, 72, 76, 79, 84], 0.08, 0.3, 0.2),
  think: () => run([64, 67], 0.14, 0.3, 0.12, "sine"),
  out: () => run([60, 64, 67, 72, 71, 72, 76], 0.1, 0.34, 0.2),
  get: () => {
    tone(420, 0.12, "sine", 0.18, 900);
    hiss(0.08, 0.12, 2400, 2);
  },
  pop: () => tone(300, 0.09, "sine", 0.24, 800),
  puff: () => hiss(0.16, 0.22, 900, 0.8, 300),
  huh: () => run([67, 74], 0.09, 0.18, 0.18, "square"),
  snore: () => {
    tone(70, 0.7, "sawtooth", 0.07, 95);
    hiss(0.6, 0.09, 500, 2, 900, 0.8);
  },
  bite: () => hiss(0.07, 0.4, 1700, 1.2, 600),
  beast: () => {
    tone(420, 0.09, "square", 0.07, 260);
    tone(360, 0.12, "square", 0.07, 500, 0.12);
  },
  thud: () => {
    tone(110, 0.24, "sine", 0.5, 38);
    hiss(0.12, 0.4, 300, 0.8, 120);
  },
  horn: () => {
    for (const f of [233, 294]) tone(f, 0.55, "sawtooth", 0.09, f * 0.99);
  },
  clank: () => {
    for (const f of [820, 1240, 1930]) tone(f, 0.28, "square", 0.05, f * 0.98);
    hiss(0.05, 0.4, 2600, 1);
  },
  splash: () => {
    hiss(0.4, 0.45, 900, 0.7, 2400);
    tone(300, 0.2, "sine", 0.12, 90);
  },
  honk: () => tone(250, 0.22, "square", 0.1, 190),
  beep: () => tone([523, 659, 784, 440][Math.floor(Math.random() * 4)], 0.07, "square", 0.06),
  itch: () => {
    for (let i = 0; i < 5; i++) hiss(0.05, 0.2, 2600, 2, 1800, i * 0.09);
  },
  squish: () => {
    hiss(0.1, 0.3, 600, 2, 200);
    tone(210, 0.1, "sine", 0.15, 90);
  },
  rain: () => hiss(1.9, 0.3, 2600, 0.5, 1900),
  whoosh: () => hiss(0.35, 0.3, 500, 0.9, 2200),
  tick: () => tone(1500, 0.03, "square", 0.08, 1100),
  hop: () => tone(260, 0.12, "sine", 0.18, 520),
  land: () => {
    tone(140, 0.12, "sine", 0.35, 60);
    hiss(0.08, 0.2, 400, 1, 200);
  },
  dig: () => hiss(0.13, 0.4, 800, 0.8, 300),
  bell: () => {
    for (const [f, w] of [
      [659, 0],
      [523, 0.45],
      [659, 0.9],
    ])
      for (const q of [1, 2.4]) tone(f * q, 0.7, "sine", 0.18 / q, f * q * 0.995, w);
  },
  drip: () => tone(900, 0.09, "sine", 0.2, 1500),
  grow: () => tone(120, 0.6, "sawtooth", 0.1, 480),
  shrink: () => tone(480, 0.4, "sawtooth", 0.08, 140),
  stink: () => tone(110, 0.5, "sawtooth", 0.12, 62),
  step: () => steps(5),
  steps: () => steps(12),
  roar: () => {
    tone(140, 0.7, "sawtooth", 0.2, 60);
    hiss(0.6, 0.3, 500, 0.8, 200);
  },
  opera: () => {
    for (let i = 0; i < 14; i++) tone(698 + (i % 2) * 36, 0.13, "triangle", 0.18, 698 + ((i + 1) % 2) * 36, i * 0.11);
    for (let i = 0; i < 14; i++) tone(349 + (i % 2) * 18, 0.13, "sawtooth", 0.05, 349, i * 0.11);
  },
  sing: () => [67, 71, 74, 79].forEach((n, i) => tone(midi(n), 0.3, "triangle", 0.18, midi(n) * 1.02, i * 0.25)),
  yay: () => run([67, 72, 76, 79], 0.07, 0.3, 0.2),
  talk: () => {
    for (let i = 0; i < 5; i++) tone(190 + ((i * 53) % 90), 0.07, "triangle", 0.14, 170, i * 0.1);
  },
  shut: () => {
    tone(130, 0.12, "square", 0.14, 60);
    hiss(0.07, 0.35, 500, 1, 200);
  },
  lock: () => {
    tone(1400, 0.03, "square", 0.1, 900);
    tone(700, 0.07, "square", 0.12, 400, 0.09);
  },
  creak: () => tone(210, 0.5, "sawtooth", 0.05, 330),
  squeak: () => tone(900, 0.8, "sawtooth", 0.07, 1500),
  saw: () => hiss(0.15, 0.4, 2200, 1.6, 1500),
  slide: () => tone(900, 0.5, "sine", 0.14, 250),
  sneeze: () => {
    tone(300, 0.3, "sine", 0.16, 620);
    hiss(0.3, 0.6, 1800, 0.7, 600, 0.35);
  },
  hum: () => tone(98, 1.1, "sawtooth", 0.06, 110),
  kiss: () => tone(700, 0.12, "sine", 0.2, 1500),
  hoot: () => {
    tone(392, 0.25, "sine", 0.24, 370);
    tone(392, 0.5, "sine", 0.24, 330, 0.36);
  },
  laugh: () => {
    for (let i = 0; i < 7; i++) tone(330 - i * 14, 0.08, "triangle", 0.18, 260, i * 0.13);
  },
  boing: () => {
    tone(140, 0.5, "triangle", 0.3, 620);
    tone(180, 0.4, "square", 0.05, 700, 0.05);
  },
  bark: () => {
    for (const w of [0, 0.22]) {
      tone(330, 0.1, "sawtooth", 0.14, 150, w);
      hiss(0.06, 0.2, 900, 1, 400, w);
    }
  },
  scratch: () => {
    for (let i = 0; i < 8; i++) hiss(0.12, 0.13, 3400, 3, 2700, i * 0.2);
  },
  gift: () => run([72, 76, 79, 84, 88], 0.08, 0.4, 0.18),
  engine: () => tone(90, 1.8, "sawtooth", 0.12, 210),
  row: () => {
    for (let i = 0; i < 4; i++) hiss(0.3, 0.22, 700, 0.8, 1500, i * 0.5);
  },
  love: () => run([72, 76, 81], 0.14, 0.4, 0.16, "sine"),
  lit: () => run([64, 71, 76], 0.05, 0.4, 0.16, "sine"),
  far: () => tone(240, 0.12, "sine", 0.12, 80, 0.2),
  whistle: () => {
    for (const f of [740, 880]) tone(f, 0.7, "triangle", 0.12, f * 0.98);
  },
  brake: () => hiss(0.7, 0.18, 3400, 5, 1800),
  ouch: () => tone(500, 0.16, "square", 0.08, 850),
};
export const play = (n: string) => SOUND[n]?.();
/** Every letter of a word is one step higher. */
export const pluck = (i: number) =>
  tone(midi(64 + [0, 3, 5, 7, 10, 12, 15, 17][Math.min(7, i)]), 0.16, "triangle", 0.2);
