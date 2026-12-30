// A music box in the snow, the wind outside, and a stove that crackles.
import { makeSound, midi, once } from "../../../shared/kit";
/** How hard the wind blows, 0 to 1, whether a fire burns, and how cold they have it. The game keeps them up to date. */
export const mood = { wind: 0, fire: false, cold: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.24,
  step: () => 0.27 + 0.05 * mood.cold,
  note: (bar, tone, hiss) => {
    const i = bar % 12,
      part = Math.floor(bar / 12) % 8,
      root = [57, 53, 48, 55, 57, 50, 52, 52][part],
      minor = [1, 0, 0, 0, 1, 1, 0, 0][part];
    if (i === 0) tone(midi(root - 12), 1.1, "sine", 0.34);
    if (i === 6) tone(midi(root - 5), 0.7, "sine", 0.2);
    /* the box itself */
    const chord = [0, minor ? 3 : 4, 7, 12, minor ? 15 : 16],
      tune = [3, -1, 2, 4, -1, 2, 3, -1, 1, 2, -1, -1];
    if (tune[i] >= 0) tone(midi(root + 12 + chord[(tune[i] + part) % 5]), 0.5, "sine", i % 3 ? 0.1 : 0.16);
    if (mood.wind > 0.2 && i % 4 === 0)
      hiss(1.1, 0.05 + 0.16 * mood.wind, 380 + Math.random() * 260, 2.4, 300 + Math.random() * 700);
    if (mood.fire && Math.random() < 0.4) hiss(0.02, 0.18, 2400 + Math.random() * 2500, 3, 1500, Math.random() * 0.2);
  },
});
export { wake };
const SOUND: Record<string, () => void> = {
  pick: () => tone(660, 0.05, "sine", 0.14, 760),
  no: () => {
    if (once("no", 180)) tone(150, 0.09, "square", 0.05, 100);
  },
  plank: () => {
    for (const q of [0, 0.13, 0.26]) {
      tone(240, 0.05, "square", 0.12, 120, q);
      hiss(0.04, 0.3, 1800, 1.2, 700, q);
    }
  },
  soft: () => hiss(0.22, 0.22, 700, 0.9, 1500),
  wood: () => {
    tone(170, 0.08, "square", 0.1, 90);
    hiss(0.07, 0.3, 900, 1, 400);
  },
  pot: () => run([79, 86], 0.05, 0.2, 0.16, "triangle"),
  lit: () => {
    hiss(0.22, 0.4, 3200, 1.5, 1600);
    hiss(0.5, 0.25, 420, 0.8, 900, 0.18);
  },
  tea: () => {
    hiss(0.6, 0.12, 4200, 1.4, 6000);
    run([72, 76, 79, 84], 0.07, 0.18, 0.2);
  },
  chop: () => {
    tone(130, 0.1, "square", 0.2, 60);
    hiss(0.12, 0.5, 1200, 0.8, 300);
    hiss(0.1, 0.4, 900, 0.8, 300, 0.2);
  },
  take: () => hiss(0.12, 0.25, 1400, 1.2, 600),
  walk: () => {
    for (let i = 0; i < 4; i++) tone(150 - (i % 2) * 25, 0.05, "sine", 0.2, 80, i * 0.11);
  },
  shut: () => {
    tone(110, 0.14, "square", 0.16, 60);
    hiss(0.09, 0.4, 500, 0.8, 200);
  },
  knock: () => {
    for (const q of [0, 0.16, 0.32]) {
      tone(190, 0.06, "square", 0.16, 110, q);
      hiss(0.03, 0.3, 900, 1.2, 500, q);
    }
  },
  came: () => {
    for (const q of [0, 0.14]) tone(190, 0.06, "square", 0.16, 110, q);
    hiss(0.3, 0.22, 500, 0.9, 1400, 0.3);
    [67, 72, 76].forEach((n, i) => tone(midi(n), 0.2, "triangle", 0.16, midi(n), 0.55 + i * 0.08));
  },
  hour: () => {
    tone(1300, 0.03, "square", 0.05, 1000);
    tone(1000, 0.03, "square", 0.05, 800, 0.16);
  },
  gust: () => hiss(0.7, 0.4, 500, 1.6, 1500),
  blown: () => {
    hiss(0.35, 0.35, 1800, 1, 300);
    tone(420, 0.3, "sine", 0.12, 130);
  },
  torn: () => hiss(0.3, 0.45, 900, 0.8, 3000),
  burst: () => {
    tone(90, 0.25, "square", 0.24, 45);
    hiss(0.25, 0.6, 400, 0.7, 1300);
  },
  back: () => tone(520, 0.08, "sine", 0.14, 300),
  frozen: () => [72, 71, 67, 63, 60].forEach((n, i) => tone(midi(n), 0.5, "sine", 0.2, midi(n), i * 0.2)),
  dawn: () => run([60, 64, 67, 72, 76, 79, 84], 0.1, 0.34, 0.22, "sine"),
};
export const play = (n: string) => SOUND[n]?.();
