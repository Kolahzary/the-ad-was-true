// Waves against the hull, now and then a few notes of a squeeze box, and the bell in the morning.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.22,
  step: 0.34,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 12,
      bar = Math.floor(i / 12) % 8,
      root = [45, 50, 43, 48, 45, 50, 52, 45][bar];
    if (s === 0) hiss(3.4, 0.16, 300, 0.5, 620);
    if (s % 3 === 0) tone(midi(root + (s % 6 ? 7 : 0)), 0.7, "triangle", 0.16);
    const tune = [
      [12, -1, 15, -1, 16, -1, 19, -1, -1, 16, -1, -1],
      [17, -1, -1, 12, -1, -1, 9, -1, -1, -1, -1, -1],
      [11, -1, 14, -1, -1, 16, -1, -1, 14, -1, -1, -1],
      [12, -1, -1, -1, -1, -1, 7, -1, -1, -1, -1, -1],
    ][bar % 4][s];
    if (tune >= 0 && bar < 6)
      for (const off of [0, 0.06]) tone(midi(57 + tune) * (1 + off / 12), 0.5, "sawtooth", 0.018);
  },
});
export { wake };
const SOUND = {
  pick: () => tone(260, 0.09, "triangle", 0.2, 340),
  put: () => {
    tone(190, 0.12, "triangle", 0.28, 130);
    hiss(0.14, 0.12, 900, 0.8, 500);
  },
  no: () => tone(170, 0.14, "triangle", 0.2, 120),
  buy: () => run([81, 88], 0.07, 0.16, 0.1),
  coin: () => run([83, 88, 83, 88], 0.11, 0.2, 0.07),
  /* in and out, in and out */
  snore: () => {
    for (const w of [0.3, 1.5]) {
      hiss(0.55, 0.3, 190, 3, 420, w);
      hiss(0.5, 0.2, 520, 1.2, 260, w + 0.62);
    }
  },
  /* chewing gum gives up */
  pop: () => {
    tone(520, 0.09, "square", 0.16, 90);
    hiss(0.5, 0.3, 1400, 0.6, 500);
  },
  undo: () => tone(420, 0.1, "triangle", 0.16, 240),
  night: () => run([69, 64, 57], 0.16, 0.6, 0.12, "sine"),
  bad: () => tone(230, 0.4, "sawtooth", 0.07, 110),
  morning: () => {
    for (const w of [0, 0.42]) {
      tone(1046, 0.8, "sine", 0.12, 1040, w);
      tone(2093, 0.4, "sine", 0.05, 2080, w);
    }
  },
  won: () => run([57, 60, 64, 69, 72, 76], 0.13, 0.45, 0.16),
  /* they all bang their spoons */
  lost: () => {
    for (let i = 0; i < 9; i++) tone(1500 + (i % 3) * 260, 0.07, "square", 0.05, 1200, i * 0.11);
    tone(150, 0.7, "triangle", 0.2, 80, 0.3);
  },
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 60)) SOUND[w]();
};
