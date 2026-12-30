// A small minuet for a harpsichord that has seen better days, and a voice for everybody.
import { makeSound, midi, once } from "../../../shared/kit";
import type { Mood, Who } from "./week.ts";
/** low: when things go badly the music gets smaller. */
export const air = { on: true, low: false };
const TUNE = [
  [74, -1, 67, 69, 71, 72],
  [74, -1, 67, -1, 67, -1],
  [76, -1, 72, 74, 76, 78],
  [79, -1, 67, -1, 67, -1],
  [72, -1, 74, 72, 71, 69],
  [71, -1, 72, 71, 69, 67],
  [66, -1, 67, 69, 71, 67],
  [69, -1, -1, -1, -1, -1],
  [79, -1, 76, 78, 79, 76],
  [78, -1, 74, 76, 78, 74],
  [76, -1, 73, 74, 76, 73],
  [74, -1, -1, 69, 66, 62],
  [72, -1, 67, 66, 67, -1],
  [76, -1, 67, 66, 67, -1],
  [74, -1, 72, -1, 71, -1],
  [69, 71, 72, 69, 66, 67],
];
const BASS = [55, 59, 60, 59, 57, 55, 62, 50, 60, 59, 57, 50, 52, 48, 50, 50];
const { wake, tone, hiss, run } = makeSound({
  volume: 0.2,
  step: 0.21,
  on: () => air.on,
  note: (i, tone) => {
    const bar = Math.floor(i / 6) % 32,
      k = i % 6,
      down = air.low ? -3 : 0;
    /* every second time around it takes a rest and only the left hand plays */
    const n = bar < 24 ? TUNE[bar % 16][k] : -1;
    if (n >= 0) {
      tone(midi(n + down), 0.32, "triangle", 0.17);
      tone(midi(n + 12 + down), 0.12, "square", 0.022);
    }
    if (k % 2 === 0) {
      const b = BASS[bar % 16] - 12 + (k ? 12 : 0);
      tone(midi(b + down), 0.26, "triangle", k ? 0.08 : 0.17);
    }
  },
});
export { wake };
const PITCH: Partial<Record<Who, [number, OscillatorType]>> = {
  queen: [330, "triangle"],
  linus: [470, "triangle"],
  hedwig: [300, "square"],
  pike: [120, "sawtooth"],
  olga: [215, "triangle"],
  silas: [140, "square"],
  wick: [185, "triangle"],
  dot: [370, "square"],
  general: [120, "sawtooth"],
  duke: [205, "sine"],
  marta: [240, "triangle"],
  tilda: [300, "triangle"],
  jory: [185, "triangle"],
  fennel: [160, "triangle"],
  pim: [430, "triangle"],
};
/** One syllable. */
export const talk = (who: Who, mood: Mood) => {
  const p = PITCH[who];
  if (!p) return;
  const k = (mood === "rage" ? 1.35 : mood === "sad" || mood === "tired" ? 0.85 : 1) * (0.9 + Math.random() * 0.25);
  tone(p[0] * k, 0.07, p[1], p[1] === "sawtooth" ? 0.05 : 0.1, p[0] * k * 0.85);
};
const SOUND = {
  page: () => hiss(0.09, 0.16, 2600, 1.2, 1400),
  tap: () => tone(520, 0.05, "triangle", 0.12, 640),
  door: () => {
    tone(150, 0.12, "sine", 0.25, 80);
    hiss(0.28, 0.12, 420, 3, 900, 0.08);
  },
  note: () => run([72, 79], 0.07, 0.18, 0.14),
  up: () => run([67, 72, 76], 0.07, 0.24, 0.17),
  upup: () => run([67, 72, 76, 79, 84], 0.07, 0.3, 0.18),
  down: () => run([62, 57], 0.13, 0.3, 0.17),
  downdown: () => {
    run([60, 55, 51], 0.12, 0.36, 0.18, "sawtooth");
    hiss(0.3, 0.25, 300, 0.8, 120);
  },
  day: () => {
    for (const f of [523, 659, 784]) tone(f, 1.1, "sine", 0.09, f);
    tone(262, 1.2, "triangle", 0.1);
  },
  good: () => run([67, 71, 74, 79, 78, 79, 83], 0.1, 0.4, 0.2),
  bad: () => run([62, 61, 60, 59, 55], 0.17, 0.4, 0.17),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 60)) SOUND[w]();
};
