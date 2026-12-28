// All sound is made here, nothing is loaded.
import { makeSound, midi } from "../../../shared/kit";
export const snd = { tense: 0, playing: false };
/* a small marching band: drums always, the melody when things are calm, a low growl when the castle is in trouble */
const BASS = [38, 38, 41, 36, 38, 38, 43, 45],
  TUNE = [62, 0, 65, 69, 0, 69, 67, 65, 64, 0, 67, 71, 0, 72, 71, 67];
export const { wake, tone, hiss, run, mute, muted } = makeSound({
  volume: 0.5,
  on: () => snd.playing,
  step: () => (snd.tense ? 0.118 : 0.132),
  note: (bar, tone, hiss) => {
    const i = bar % 16,
      b = BASS[(bar >> 4) % 8];
    if (i % 8 === 0) tone(110, 0.18, "sine", 0.5, 42);
    if (i % 8 === 4 || i === 14) hiss(0.08, 0.22, 1500, 0.8, 900);
    if (i % 4 === 2) hiss(0.03, 0.09, 6500, 2);
    if (i % 4 === 0 || i === 6) tone(midi(b), 0.2, "sawtooth", 0.09);
    if (snd.tense) {
      if (i % 2 === 0) tone(midi(b + 12), 0.09, "square", 0.04);
    } else if (bar & 64 && TUNE[i]) tone(midi(TUNE[i] + b - 38), 0.17, "square", 0.045);
  },
});
const last: Record<string, number> = {};
/** False if this was asked for less than ms ago. */
export const once = (k: string, ms: number) => {
  const n = performance.now();
  if (n - (last[k] || 0) < ms) return false;
  last[k] = n;
  return true;
};
export const tune = (notes: number[], step = 0.09, type: OscillatorType = "triangle", v = 0.24) =>
  run(notes, step, step * 2.2, v, type);
