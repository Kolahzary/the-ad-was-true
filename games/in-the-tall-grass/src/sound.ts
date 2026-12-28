// A cute old melody on two thin voices. From chapter to chapter it goes a little more wrong.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true, wrong: 0 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.1,
  step: 0.21,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 16,
      bar = Math.floor(i / 16) % 8,
      w = air.wrong,
      /* a note that slips, always at the same places */
      off = w && (i * 7 + bar) % (23 - w * 3) === 0 ? -1 : 0;
    if (Math.floor(i / 128) % 3 === 2) {
      /* only the night */
      if (s % 8 === 0) hiss(1.6, 0.05, 700, 1, 300);
      if (s === 5 && bar % 2) tone(midi(88), 0.05, "square", 0.03);
      return;
    }
    const root = [48, 45, 41, 43, 48, 45, 38, 43][bar];
    if (s % 4 === 0) tone(midi(root + (s === 8 ? 7 : 0)) * (1 - w * 0.004), 0.3, "triangle", 0.3);
    const tune = [
      [76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 0, 0, 74, 0, 72, 0],
      [72, 0, 76, 0, 81, 0, 76, 0, 72, 0, 0, 0, 0, 0, 0, 0],
      [69, 0, 72, 0, 77, 0, 81, 0, 79, 0, 77, 0, 76, 0, 74, 0],
      [74, 0, 0, 0, 79, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [76, 0, 79, 0, 84, 0, 88, 0, 86, 0, 84, 0, 79, 0, 0, 0],
      [81, 0, 0, 84, 0, 0, 81, 0, 76, 0, 0, 0, 0, 0, 0, 0],
      [77, 0, 81, 0, 77, 0, 74, 0, 72, 0, 74, 0, 77, 0, 0, 0],
      [79, 0, 77, 0, 74, 0, 71, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune + off) * (1 - w * 0.003), 0.16 + w * 0.05, "square", 0.075);
  },
});
export { wake };
const SOUND = {
  step: () => tone(170, 0.04, "square", 0.03, 120),
  put: () => run([60, 67], 0.05, 0.09, 0.09, "square"),
  take: () => run([67, 72], 0.05, 0.09, 0.09, "square"),
  no: () => tone(110, 0.12, "square", 0.07, 80),
  see: () => {
    run([83, 82], 0.07, 0.1, 0.07, "square");
    hiss(0.3, 0.07, 900, 2, 400);
  },
  gate: () => {
    tone(90, 0.16, "square", 0.08, 60);
    hiss(0.12, 0.12, 500, 1);
  },
  type: () => tone(620, 0.02, "square", 0.02),
  back: () => tone(300, 0.1, "square", 0.05, 480),
  lost: () => {
    run([64, 63, 62, 58, 52], 0.13, 0.22, 0.1, "square");
    hiss(1.1, 0.12, 700, 1, 120);
  },
  won: () => run([72, 76, 79, 84, 79, 84, 88], 0.1, 0.2, 0.09, "square"),
  half: () => run([72, 76, 79, 78], 0.16, 0.3, 0.09, "square"),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 40)) SOUND[w]();
};
