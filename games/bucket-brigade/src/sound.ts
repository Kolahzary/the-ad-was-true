// A village band in the evening, and water that is heard as long as it runs.
import { makeSound, midi, once } from "../../../shared/kit";
/** run: there is a fight, water: 0 to 1. The game keeps them up to date. */
export const air = { run: false, water: 0 };
let flow: GainNode | null = null,
  ear: AudioContext | null = null;
const { wake, tone, hiss, run } = makeSound({
  volume: 0.17,
  step: () => (air.run ? 0.155 : 0.2),
  ready: (ac, out, noise) => {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    b.type = "bandpass";
    b.frequency.value = 1500;
    b.Q.value = 0.6;
    flow = ac.createGain();
    flow.gain.value = 0;
    s.connect(b);
    b.connect(flow);
    flow.connect(out);
    s.start();
    ear = ac;
  },
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 8,
      root = [50, 50, 55, 50, 57, 55, 50, 57][bar];
    if (s === 0 || s === 4) tone(midi(root - 12 + (s ? 7 : 0)), 0.2, "triangle", 0.26);
    if (s === 2 || s === 6) for (const n of [0, 4, 7]) tone(midi(root + 12 + n), 0.07, "square", 0.018);
    if (air.run && s % 2 === 0) hiss(0.03, s % 4 ? 0.05 : 0.09, s % 4 ? 5200 : 240, 2);
    const tune = [
      [74, 0, 78, 0, 81, 0, 78, 74],
      [76, 0, 74, 0, 69, 0, 0, 0],
      [79, 0, 83, 0, 79, 0, 76, 0],
      [78, 0, 74, 0, 74, 0, 0, 0],
      [73, 0, 76, 0, 79, 0, 76, 73],
      [79, 0, 78, 0, 76, 0, 74, 0],
      [78, 0, 81, 0, 78, 0, 74, 0],
      [76, 0, 73, 0, 69, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.15, "triangle", 0.1);
  },
});
export { wake };
/** Once in every picture: the water gets louder and softer. */
export const water = () => {
  if (flow && ear) flow.gain.setTargetAtTime(air.water * 0.16, ear.currentTime, 0.06);
};
const SOUND = {
  tap: () => tone(620, 0.05, "square", 0.05),
  out: () => hiss(0.09, 0.09, 3600, 1.2, 1800),
  through: () => {
    tone(330, 0.2, "sawtooth", 0.09, 140);
    hiss(0.2, 0.25, 700, 1, 300);
  },
  bucket: () => run([76, 81], 0.05, 0.12, 0.13),
  gold: () => run([72, 76, 79, 84, 88], 0.06, 0.24, 0.16),
  bad: () => {
    tone(220, 0.14, "square", 0.08, 150);
    tone(160, 0.2, "square", 0.08, 90, 0.12);
  },
  helper: () => run([67, 71, 74, 79, 83], 0.08, 0.3, 0.17),
  wave: () => {
    tone(196, 0.45, "sawtooth", 0.1, 392);
    hiss(0.6, 0.3, 500, 0.7, 2000, 0.15);
  },
  ice: () => run([96, 93, 98, 91], 0.07, 0.5, 0.08, "sine"),
  rain: () => hiss(1.4, 0.35, 2400, 0.5, 1700),
  step: () => tone(70, 0.13, "sine", 0.3, 45),
  big: () => {
    tone(120, 0.5, "sine", 0.4, 40);
    hiss(0.6, 0.4, 1600, 0.6, 300);
    run([67, 72, 76], 0.09, 0.3, 0.14);
  },
  won: () => run([62, 66, 69, 74, 78, 81], 0.1, 0.28, 0.17),
  lost: () => run([57, 54, 50, 45], 0.18, 0.32, 0.15),
};
export type Sound = keyof typeof SOUND;
export const play = (s: Sound) => {
  if (once(s, s === "out" ? 45 : 60)) SOUND[s]();
};
