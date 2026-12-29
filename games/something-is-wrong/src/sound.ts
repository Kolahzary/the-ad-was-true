// An old music box in a house at night, a clock that ticks, and a cold breath when something is found.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: 0.5,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 8;
    /* the clock */
    hiss(0.02, 0.07, i % 2 ? 2600 : 3300, 6);
    if (Math.floor(i / 64) % 3 === 2) return;
    const root = [45, 45, 41, 40, 45, 38, 40, 45][bar];
    if (s === 0) tone(midi(root), 2.6, "sine", 0.24);
    if (s === 4) tone(midi(root + 7), 1.6, "sine", 0.12);
    const tune = [
      [76, -1, 72, -1, 69, -1, 71, -1],
      [72, -1, -1, -1, 76, -1, -1, -1],
      [77, -1, 72, -1, 69, -1, 72, -1],
      [71, -1, -1, -1, -1, -1, 68, -1],
      [69, -1, 72, -1, 76, -1, 81, -1],
      [80, -1, 77, -1, 74, -1, -1, -1],
      [71, -1, 74, -1, 68, -1, 71, -1],
      [69, -1, -1, -1, -1, -1, -1, -1],
    ][bar][s];
    if (tune > 0) {
      tone(midi(tune + 12), 0.9, "sine", 0.1);
      tone(midi(tune + 24), 0.3, "sine", 0.03);
    }
  },
});
export { wake };
const SOUND = {
  found: () => {
    run([57, 64, 68, 72], 0.07, 0.8, 0.13, "sine");
    hiss(0.9, 0.12, 500, 2, 1800);
  },
  slip: () => {
    tone(150, 0.25, "triangle", 0.22, 90);
    hiss(0.08, 0.1, 400, 1);
  },
  hint: () => run([76, 83], 0.12, 0.5, 0.11, "sine"),
  walk: () => {
    tone(190, 0.5, "sawtooth", 0.03, 260);
    hiss(0.25, 0.08, 800, 1, 400);
    tone(90, 0.12, "sine", 0.2, 60, 0.4);
  },
  /* a page is turned */
  turn: () => hiss(0.12, 0.12, 2400, 1.2, 1200),
  won: () => run([69, 72, 76, 81, 80, 81], 0.13, 0.7, 0.15, "sine"),
  lost: () => {
    run([64, 63, 57, 45], 0.24, 0.9, 0.16, "sine");
    hiss(1.4, 0.12, 900, 1, 150);
  },
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 50)) SOUND[w]();
};
