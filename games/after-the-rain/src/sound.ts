// A slow tune for wet streets, bells at the doors, and the rain itself.
import { makeSound, midi, once } from "../../../shared/kit";
let pour: GainNode | null = null,
  much = 0,
  clock: AudioContext | null = null;
const { wake, tone, hiss, run } = makeSound({
  volume: 0.14,
  step: 0.3,
  ready: (ac, out, noise) => {
    const s = ac.createBufferSource(),
      low = ac.createBiquadFilter();
    clock = ac;
    pour = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    low.type = "lowpass";
    low.frequency.value = 2400;
    pour.gain.value = much * 0.1;
    s.connect(low);
    low.connect(pour);
    pour.connect(out);
    s.start();
  },
  note: (i, tone) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      root = [53, 50, 46, 48, 53, 50, 55, 48, 46, 48, 45, 50, 46, 48, 53, 53][bar],
      minor = root === 50 || root === 45 || root === 55;
    if (s === 0) tone(midi(root - 12), 1.1, "sine", 0.2);
    if (s === 2 || s === 4)
      for (const n of [0, minor ? 3 : 4, 7]) tone(midi(root + 12 + n), 0.5, "triangle", 0.03, undefined, s * 0.004);
    const tune = [
      [77, 0, 81, 0, 84, 0],
      [82, 0, 81, 77, 0, 0],
      [74, 0, 77, 0, 82, 0],
      [79, 0, 0, 0, 76, 0],
      [77, 0, 81, 0, 84, 86],
      [84, 0, 81, 0, 77, 0],
      [79, 0, 82, 81, 79, 0],
      [76, 0, 0, 0, 0, 0],
      [74, 0, 77, 0, 82, 0],
      [84, 0, 82, 79, 0, 76],
      [81, 0, 0, 76, 0, 0],
      [77, 0, 74, 0, 0, 0],
      [82, 0, 81, 79, 0, 77],
      [76, 0, 79, 0, 82, 0],
      [81, 0, 77, 0, 0, 0],
      [77, 0, 0, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.9, "sine", 0.085);
  },
});
export { wake };
/** How hard it rains, 0 to 1. */
export const rainy = (to: number) => {
  if (to === much) return;
  much = to;
  if (pour && clock) pour.gain.setTargetAtTime(to * 0.1, clock.currentTime, 0.5);
};
const SOUND = {
  tap: () => tone(700, 0.05, "sine", 0.12, 900),
  grey: () => hiss(0.09, 0.1, 3200, 2, 2000),
  lift: () => {
    hiss(0.07, 0.1, 900, 1.2);
    tone(330, 0.07, "triangle", 0.1, 420);
  },
  put: () => {
    tone(150, 0.1, "triangle", 0.32, 90);
    hiss(0.06, 0.14, 500, 1);
  },
  step: () => hiss(0.04, 0.09, 1500, 2.4, 900),
  bell: () => {
    tone(midi(88), 0.5, "sine", 0.14);
    tone(midi(84), 0.8, "sine", 0.14, undefined, 0.17);
  },
  right: () => run([77, 81, 84], 0.07, 0.3, 0.09),
  wrong: () => {
    tone(220, 0.18, "square", 0.05, 190);
    tone(175, 0.3, "square", 0.05, 140, 0.17);
  },
  thunder: () => {
    hiss(1.6, 0.5, 130, 0.6, 50);
    hiss(0.3, 0.16, 700, 0.5, 200);
  },
  no: () => tone(180, 0.1, "square", 0.04, 150),
  hint: () => run([77, 82, 86], 0.08, 0.3, 0.1),
  lost: () => run([69, 65, 62, 57], 0.2, 0.4, 0.09),
  won: () => run([65, 69, 72, 77, 81, 84, 89], 0.1, 0.5, 0.1),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
