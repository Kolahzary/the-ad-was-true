// Music and sounds, all made here from oscillators and noise.
import { makeSound, midi } from "../../../shared/kit.ts";
import type { Place } from "./sim";

/* a four bar loop for each world: the lowest note, the chords, and what plays the tune */
const SONGS: Record<Place, { root: number; minor: boolean; bpm: number; chords: number[]; lead: OscillatorType }> = {
  Meadow: { root: 60, minor: false, bpm: 132, chords: [0, 7, 9, 5], lead: "square" },
  Desert: { root: 62, minor: true, bpm: 126, chords: [0, 1, 0, -2], lead: "sawtooth" },
  Snow: { root: 65, minor: false, bpm: 128, chords: [0, 5, 9, 7], lead: "triangle" },
  Night: { root: 57, minor: true, bpm: 122, chords: [0, 8, 3, 10], lead: "square" },
  Volcano: { root: 59, minor: true, bpm: 144, chords: [0, 0, 8, 7], lead: "sawtooth" },
};
let song: Place | null = null,
  streak = 0;
const BASS = [0, 3, 6, 8, 11, 14];
const { wake, tone, hiss, run } = makeSound({
  loud: 0.8,
  volume: 0.6,
  step: () => 15 / SONGS[song ?? "Meadow"].bpm,
  on: () => song !== null,
  note: (n, t, h) => {
    const s = SONGS[song!],
      i = n % 16,
      bar = Math.floor(n / 16) % 4,
      chord = s.chords[bar],
      c = s.root + chord,
      third = s.minor && (chord === 0 || chord === 7) ? 3 : 4;
    if (i % 4 === 0) t(130, 0.12, "sine", 0.4, 45);
    if (i % 8 === 4) h(0.1, 0.25, 2400, 0.6);
    if (i % 2) h(0.03, 0.12, 8000, 0.8);
    if (BASS.includes(i)) t(midi(c - 24), 0.2, "triangle", 0.34);
    if (i % 2 === 0)
      t(
        midi(c + [0, third, 7, 12, 7, third, 12, 7][(i / 2 + bar) % 8]),
        0.17,
        s.lead,
        s.lead === "triangle" ? 0.12 : 0.04,
      );
  },
});
export { wake };
/** null stops it. */
export const music = (place: Place | null) => {
  song = place;
};

/** Coins of one colour in a row climb, or fall, step by step. */
export const coin = (forward: boolean) => {
  const d = forward ? 1 : -1;
  streak = Math.sign(streak) === d ? streak + d : d;
  const n = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, Math.abs(streak) - 1)],
    f = midi(forward ? 72 + n : 79 - n);
  tone(f, 0.13, "triangle", 0.3, f * (forward ? 1.5 : 0.7));
};
export const gate = (forward: boolean) => {
  streak = 0;
  tone(forward ? 300 : 900, 0.28, "sawtooth", 0.13, forward ? 1200 : 220);
  hiss(0.25, 0.3, 3000, 0.7);
};
/** Through the ring into another world. */
export const ring = () => {
  tone(240, 0.5, "sine", 0.3, 960);
  run([67, 74, 79, 86], 0.07, 0.3, 0.12, "triangle");
};
export const evolve = () => run([72, 76, 79, 84], 0.045, 0.18, 0.09, "square");
export const smash = () => {
  hiss(0.35, 1, 500, 0.5, 200);
  tone(170, 0.3, "sine", 0.6, 45);
  run([79, 84, 88], 0.06, 0.2, 0.09, "square");
};
export const ouch = () => {
  streak = 0;
  hiss(0.2, 0.9, 400, 0.6);
  tone(320, 0.4, "sawtooth", 0.2, 70);
};
export const heart = () => run([81, 85, 88], 0.07, 0.2, 0.25, "sine");
export const win = () => {
  music(null);
  run([72, 76, 79, 84, 79, 84, 88], 0.11, 0.3, 0.1, "square");
};
export const lose = () => {
  music(null);
  run([71, 68, 65, 59], 0.2, 0.34, 0.3);
};
