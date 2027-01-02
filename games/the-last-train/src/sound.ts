// The wheels are the drum, and somebody on board plays a slow guitar. The faster the train, the faster the song.
import { makeSound, midi, once } from "../../../shared/kit";
/** How fast the train rolls, 0 to 1.2, and how close they are, 0 to 1. The game keeps them up to date. */
export const mood = { speed: 0.6, danger: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.26,
  step: () => 0.3 - 0.11 * Math.min(1.2, mood.speed),
  note: (bar, tone, hiss) => {
    const i = bar % 16,
      part = Math.floor(bar / 16) % 8,
      root = [45, 45, 41, 43, 45, 48, 41, 40][part],
      third = [3, 3, 4, 4, 3, 4, 4, 4][part];
    /* over the joints of the rails: ta-dam, ta-dam */
    if (mood.speed > 0.05 && (i % 8 === 0 || i % 8 === 1 || i % 8 === 4 || i % 8 === 5)) {
      hiss(0.05, i % 4 ? 0.13 : 0.2, 260, 1.4, 120);
      tone(74, 0.06, "sine", 0.22, 48);
    }
    if (i === 0 || i === 6 || i === 10) tone(midi(root), 0.42, "triangle", 0.26);
    const chord = [0, third, 7, 12, 12 + third, 19],
      pick = [0, 2, 3, -1, 4, 3, 2, -1, 1, 2, 4, -1, 5, 4, 3, 2][i];
    if (pick >= 0) tone(midi(root + 12 + chord[pick]), 0.34, "triangle", i % 4 ? 0.09 : 0.13);
    if (part % 4 === 3 && i % 8 === 4) tone(midi(root + 24 + third), 0.7, "sine", 0.1);
    if (mood.danger > 0.3 && i % 4 === 2) tone(midi(root + 1), 0.12, "sawtooth", 0.06 * mood.danger, midi(root));
  },
});
export { wake };
const SOUND: Record<string, () => void> = {
  pick: () => tone(660, 0.05, "sine", 0.14, 760),
  no: () => {
    if (once("no", 180)) tone(150, 0.09, "square", 0.05, 100);
  },
  walk: () => {
    for (let i = 0; i < 4; i++) tone(160 - (i % 2) * 25, 0.05, "sine", 0.2, 80, i * 0.09);
  },
  shot: () => {
    if (!once("shot", 90)) return;
    hiss(0.09, 0.45, 1500, 0.8, 300);
    tone(180, 0.1, "square", 0.12, 60);
  },
  push: () => {
    tone(220, 0.09, "square", 0.1, 90);
    hiss(0.08, 0.25, 700, 1, 300);
  },
  climb: () => {
    if (once("climb", 350)) tone(120, 0.24, "sawtooth", 0.09, 82);
  },
  lands: () => {
    for (let i = 0; i < 3; i++) tone(150 - i * 18, 0.12, "square", 0.14, 52, i * 0.07);
    hiss(0.25, 0.35, 480, 0.8, 160);
  },
  scrape: () => {
    hiss(0.5, 0.5, 500, 0.8, 1800);
    tone(90, 0.3, "square", 0.16, 45);
  },
  bump: () => {
    tone(320, 0.12, "square", 0.16, 110);
    tone(900, 0.3, "sine", 0.08, 600, 0.1);
  },
  yawn: () => tone(330, 0.5, "sine", 0.12, 190),
  bell: () => {
    for (const q of [0, 0.16, 0.32]) tone(1180, 0.14, "triangle", 0.16, 1160, q);
  },
  whistle: () => {
    for (const f of [587, 740, 880]) {
      tone(f, 0.22, "triangle", 0.1, f * 1.02);
      tone(f, 0.7, "triangle", 0.1, f * 0.97, 0.3);
    }
  },
  brake: () => hiss(0.8, 0.22, 3400, 5, 1800),
  tree: () => {
    tone(80, 0.4, "square", 0.2, 38);
    hiss(0.35, 0.5, 600, 0.7, 200);
  },
  clear: () => run([67, 72, 76], 0.07, 0.2, 0.2),
  crack: () => {
    tone(140, 0.12, "square", 0.2, 50);
    hiss(0.14, 0.5, 900, 0.8, 250);
  },
  lost: () => {
    tone(110, 0.5, "square", 0.22, 36);
    hiss(0.6, 0.6, 420, 0.7, 120);
  },
  cut: () => {
    tone(1500, 0.07, "square", 0.14, 700);
    hiss(0.25, 0.4, 900, 0.8, 200, 0.08);
  },
  gift: () => run([67, 71, 74, 79], 0.07, 0.24, 0.22),
  hungry: () => tone(98, 0.4, "sawtooth", 0.09, 70),
  caught: () => [57, 56, 52, 48, 45].forEach((n, i) => tone(midi(n), 0.5, "triangle", 0.22, midi(n), i * 0.2)),
  sea: () => run([57, 61, 64, 69, 73, 76, 81], 0.1, 0.36, 0.24),
};
export const play = (n: string) => SOUND[n]?.();
