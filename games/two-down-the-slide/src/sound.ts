// Music and sounds, all made here from oscillators and noise.
import { makeSound, midi } from "../../../shared/kit.ts";
import type { Plan } from "./slide";

type Place = Plan["place"];
/* four bars for each place: the lowest note, the chords, minor or not, and what plays the tune */
const SONGS: Record<
  Place,
  { root: number; minor?: boolean; bpm: number; chords: number[]; lead: OscillatorType; tune: number[] }
> = {
  garden: { root: 60, bpm: 112, chords: [0, 5, 7, 0], lead: "triangle", tune: [0, 4, 7, 9, 7, 4, 2, 4] },
  sea: { root: 57, bpm: 118, chords: [0, 9, 5, 7], lead: "triangle", tune: [7, 9, 12, 9, 7, 4, 0, 4] },
  ice: { root: 64, bpm: 104, chords: [0, 4, 5, 2], lead: "sine", tune: [12, 7, 4, 7, 14, 7, 5, 7] },
  night: { root: 55, minor: true, bpm: 108, chords: [0, 8, 5, 7], lead: "square", tune: [0, 7, 10, 7, 3, 7, 12, 7] },
  candy: { root: 62, bpm: 126, chords: [0, 7, 9, 5], lead: "square", tune: [0, 7, 4, 7, 12, 7, 4, 2] },
};
let song: Place | null = null,
  water: GainNode | null = null,
  clock: AudioContext;
const { wake, tone, hiss, run } = makeSound({
  loud: 0.8,
  volume: 0.5,
  step: () => 15 / SONGS[song ?? "garden"].bpm,
  on: () => song !== null,
  ready: (ac, out, noise) => {
    /* the water under the ring: louder the faster it goes */
    const n = ac.createBufferSource(),
      f = ac.createBiquadFilter();
    clock = ac;
    water = ac.createGain();
    water.gain.value = 0;
    n.buffer = noise;
    n.loop = true;
    f.type = "bandpass";
    f.frequency.value = 1100;
    f.Q.value = 0.4;
    n.connect(f);
    f.connect(water);
    water.connect(out);
    n.start();
  },
  note: (n, t, h) => {
    /* a small steel band: offbeats, a hopping bass, and a tune with holes in it */
    const s = SONGS[song!],
      i = n % 16,
      bar = Math.floor(n / 16) % 4,
      c = s.root + s.chords[bar],
      third = s.minor ? 3 : 4;
    if (i % 8 === 0) t(120, 0.14, "sine", 0.4, 48);
    if (i % 8 === 4) h(0.09, 0.2, 2100, 0.7);
    if (i % 4 === 2) for (const k of [0, third, 7]) t(midi(c + k), 0.09, "triangle", 0.075);
    if (i % 2) h(0.025, 0.08, 7000, 0.9);
    if (i === 0 || i === 6 || i === 10) t(midi(c - 24), 0.26, "triangle", 0.34);
    if (i % 2 === 0 && (i + bar) % 6)
      t(midi(c + s.tune[(i / 2 + bar * 3) % 8] + 12), 0.2, s.lead, s.lead === "square" ? 0.03 : 0.1);
  },
});
export { wake };
/** null stops it. */
export const music = (place: Place | null) => {
  song = place;
};
/** How loud the water is, 0 to 1. */
export const flow = (v: number) => water?.gain.setTargetAtTime(v * 0.16, clock.currentTime, 0.12);

export const tick = (last: boolean) => tone(last ? 880 : 440, last ? 0.5 : 0.18, "square", 0.12, last ? 880 : 440);
export const leave = () => tone(300, 0.45, "sine", 0.22, 820);
export const land = (hard: boolean) => {
  hiss(0.3, 0.7, 900, 0.5, 350);
  tone(hard ? 150 : 220, 0.2, "sine", 0.4, 60);
};
export const splash = () => {
  hiss(0.7, 1, 700, 0.4, 220);
  tone(240, 0.4, "sine", 0.3, 60);
};
export const burst = () => {
  hiss(0.06, 1, 2600, 0.6);
  tone(900, 0.7, "sawtooth", 0.1, 130);
};
export const jet = () => hiss(0.5, 0.6, 700, 0.8, 3200);
export const quack = () => {
  tone(520, 0.12, "sawtooth", 0.16, 340);
  tone(480, 0.16, "sawtooth", 0.16, 300, 0.14);
};
export const boing = () => {
  tone(180, 0.35, "sine", 0.4, 620);
  tone(360, 0.3, "triangle", 0.12, 1100, 0.03);
};
export const bump = () => {
  tone(210, 0.16, "sine", 0.45, 90);
  hiss(0.05, 0.4, 1400, 0.6);
};
export const there = (first: boolean) => {
  hiss(0.6, 0.8, 800, 0.4, 260);
  run(first ? [72, 76, 79, 84, 88] : [67, 71, 74], 0.1, 0.3, 0.16);
};
/** Kevin moves up without moving. */
export const glitch = () => {
  tone(1400, 0.08, "square", 0.08, 300);
  tone(300, 0.1, "square", 0.08, 1700, 0.08);
};
