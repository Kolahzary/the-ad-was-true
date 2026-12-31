// A small waltz, and an engine that one hears working. Its pitch is the speed.
import { makeSound, midi, once } from "../../../shared/kit";
/** The game keeps these up to date. */
export const air = { fly: false, v: 0, burn: false };
let engine: OscillatorNode | null = null,
  hum: GainNode | null = null,
  gust: GainNode | null = null,
  ear: AudioContext | null = null;
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: 0.19,
  ready: (ac, out, noise) => {
    ear = ac;
    engine = ac.createOscillator();
    engine.type = "sawtooth";
    const soft = ac.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 420;
    hum = ac.createGain();
    hum.gain.value = 0;
    engine.connect(soft);
    soft.connect(hum);
    hum.connect(out);
    engine.start();
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    b.type = "bandpass";
    b.frequency.value = 700;
    b.Q.value = 0.5;
    gust = ac.createGain();
    gust.gain.value = 0;
    s.connect(b);
    b.connect(gust);
    gust.connect(out);
    s.start();
  },
  note: (i, tone) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 8,
      root = [53, 53, 58, 53, 60, 58, 53, 60][bar];
    if (s === 0) tone(midi(root - 12), 0.3, "triangle", 0.26);
    if (s === 2 || s === 4) for (const n of [0, 4, 7]) tone(midi(root + n), 0.1, "triangle", 0.05);
    const t = [
      [77, 0, 81, 0, 84, 0],
      [81, 0, 0, 0, 77, 0],
      [82, 0, 86, 0, 82, 0],
      [81, 0, 0, 0, 0, 0],
      [79, 0, 82, 0, 88, 0],
      [86, 0, 82, 0, 79, 0],
      [81, 0, 84, 0, 81, 0],
      [79, 0, 0, 0, 72, 0],
    ][bar][s];
    if (t) tone(midi(t), 0.26, "sine", 0.12);
  },
});
export { wake };
/** Once in every picture. */
export const listen = () => {
  if (!ear || !hum || !gust || !engine) return;
  const t = ear.currentTime;
  hum.gain.setTargetAtTime(air.fly ? (air.burn ? 0.1 : 0.035) : 0, t, 0.07);
  engine.frequency.setTargetAtTime(48 + air.v * 0.35 + (air.burn ? 22 : 0), t, 0.08);
  gust.gain.setTargetAtTime(air.fly ? Math.min(0.3, Math.max(0, air.v - 95) / 330) : 0, t, 0.1);
};
const SOUND = {
  ring: () => run([79, 84, 88], 0.06, 0.24, 0.16),
  miss: () => tone(240, 0.22, "triangle", 0.12, 170),
  wheels: () => {
    hiss(0.14, 0.22, 2600, 1.4, 1400);
    hiss(0.7, 0.12, 500, 0.7, 180, 0.08);
  },
  hop: () => tone(130, 0.18, "sine", 0.3, 70),
  stall: () => tone(520, 0.3, "square", 0.05, 380),
  empty: () => {
    for (let i = 0; i < 4; i++) hiss(0.06, 0.2 - i * 0.03, 300, 1.5, 160, i * 0.13);
  },
  crash: () => {
    hiss(0.4, 0.4, 900, 0.6, 200);
    tone(150, 0.3, "sine", 0.3, 50);
  },
  hay: () => {
    hiss(0.5, 0.35, 1800, 0.6, 500);
    for (let i = 0; i < 5; i++) tone(700 + (i % 2) * 260, 0.06, "square", 0.05, 520, 0.12 + i * 0.1);
  },
  splash: () => hiss(0.8, 0.4, 900, 0.5, 2600),
  thunder: () => {
    hiss(1.1, 0.5, 180, 0.6, 70);
    hiss(0.12, 0.3, 4200, 0.8);
  },
  honk: () => {
    for (let i = 0; i < 4; i++) tone(330 + (i % 2) * 70, 0.12, "sawtooth", 0.09, 290, i * 0.15);
  },
  post: () => {
    tone(150, 0.12, "sine", 0.26, 90);
    run([72, 76, 79], 0.07, 0.2, 0.14);
  },
  won: () => run([65, 69, 72, 77, 81, 84], 0.1, 0.3, 0.17),
};
export type Sound = keyof typeof SOUND;
export const play = (s: Sound) => {
  if (once(s, 80)) SOUND[s]();
};
