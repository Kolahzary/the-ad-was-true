// A lute by candlelight, and a small pipe by day.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true, day: false };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.18,
  step: () => (air.day ? 0.2 : 0.29),
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 12,
      bar = Math.floor(i / 12) % 8;
    if (air.day) {
      const root = [55, 53, 55, 50, 55, 53, 48, 55][bar];
      if (s % 6 === 0) (tone(midi(root - 12), 0.3, "triangle", 0.28), tone(midi(root + 7), 0.2, "triangle", 0.08));
      if (s % 6 === 3) hiss(0.05, 0.06, 2600, 1);
      const m = [
        [79, -1, 81, 83, -1, 79, 86, -1, 83, 79, -1, -1],
        [77, -1, 81, 84, -1, 81, 77, -1, 76, 74, -1, -1],
        [79, 81, 83, 86, -1, 83, 81, -1, 79, 74, -1, -1],
        [78, -1, 81, 74, -1, 78, 81, -1, -1, -1, -1, -1],
      ][bar % 4][s];
      if (m > 0) tone(midi(m), 0.17, "sine", 0.1);
      return;
    }
    const root = [45, 45, 50, 45, 41, 43, 40, 45][bar],
      minor = [45, 50, 40].includes(root) && bar !== 6;
    if (s % 6 === 0) tone(midi(root), 0.9, "triangle", 0.22);
    const a = [0, 7, 12, minor ? 15 : 16, 12, 7][s % 6];
    if (s % 2 === 0) tone(midi(root + 12 + a), 0.5, "triangle", 0.08);
    const m = [
      [81, -1, -1, 84, -1, 83, 81, -1, -1, 76, -1, -1],
      [77, -1, -1, 81, -1, 79, 76, -1, -1, -1, -1, -1],
      [74, -1, 76, 77, -1, -1, 81, -1, 79, 77, -1, -1],
      [76, -1, -1, 80, -1, -1, 83, -1, -1, -1, -1, -1],
    ][bar % 4][s];
    if (m > 0 && i % 192 < 144) tone(midi(m), 0.6, "sine", 0.07);
  },
});
export { wake };
const SOUND = {
  look: () => tone(660, 0.12, "sine", 0.14, 990),
  sign: () => run([72, 79], 0.07, 0.2, 0.13, "sine"),
  hot: () => hiss(0.4, 0.2, 5200, 1, 2600),
  cold: () => {
    for (let i = 0; i < 6; i++) tone(2100, 0.03, "square", 0.03, 1800, i * 0.055);
  },
  rattle: () => {
    for (let i = 0; i < 5; i++) hiss(0.05, 0.3, 900 + (i % 2) * 500, 3, 700, i * 0.07);
  },
  whistle: () => tone(1300, 0.4, "sine", 0.1, 2100),
  drum: () => {
    tone(140, 0.25, "sine", 0.4, 70);
    tone(140, 0.25, "sine", 0.3, 70, 0.18);
  },
  growl: () => tone(90, 0.5, "sawtooth", 0.12, 55),
  herb: () => {
    hiss(0.07, 0.2, 3400, 1);
    tone(520, 0.07, "triangle", 0.1, 620);
  },
  brew: () => {
    for (let i = 0; i < 5; i++) tone(240 + i * 40, 0.1, "sine", 0.12, 420 + i * 40, i * 0.08);
  },
  well: () => run([67, 71, 74, 79], 0.08, 0.35, 0.16, "sine"),
  wrong: () => run([58, 57, 52], 0.13, 0.3, 0.15, "triangle"),
  no: () => tone(240, 0.12, "triangle", 0.15, 190),
  nail: () => {
    for (const w of [0, 0.16, 0.32]) (hiss(0.04, 0.4, 1900, 1.4, 900, w), tone(260, 0.06, "triangle", 0.2, 180, w));
  },
  rats: () => {
    for (let i = 0; i < 4; i++) tone(1500 + i * 170, 0.06, "square", 0.03, 2100, i * 0.08);
  },
  dawn: () => run([60, 67, 72, 76, 79], 0.14, 0.6, 0.14, "sine"),
  dusk: () => run([69, 64, 60, 57], 0.16, 0.6, 0.12, "triangle"),
  won: () => run([67, 71, 74, 79, 78, 79, 83, 86], 0.12, 0.45, 0.16, "triangle"),
  lost: () => run([62, 58, 55, 50], 0.22, 0.5, 0.16),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 60)) SOUND[w]();
};
