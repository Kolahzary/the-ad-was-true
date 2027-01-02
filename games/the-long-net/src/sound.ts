// By the river: a slow accordion waltz, and only a few notes of it at night. In the big fire's evening it dances.
import { makeSound, midi, once } from "../../../shared/kit";
import type { Light } from "./days";
export const air = { on: true, light: "noon" as Light };
const night = () => air.light === "night",
  dance = () => air.light === "feast";
const { wake, tone, hiss, run } = makeSound({
  volume: 0.11,
  step: () => (night() ? 0.26 : dance() ? 0.16 : 0.2),
  on: () => air.on,
  /* the river never stops, and the waterfall is far down in it */
  ready: (ac, out, noise) => {
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    f.type = "lowpass";
    f.frequency.value = 420;
    g.gain.value = 0.035;
    s.connect(f).connect(g).connect(out);
    s.start();
  },
  note: (i, tone) => {
    const s = i % 6,
      bar = Math.floor(i / 6) % 16,
      root = (night() ? [45, 45, 41, 43] : [48, 43, 45, 41])[Math.floor(bar / 2) % 4];
    if (s === 0) tone(midi(root), 0.36, "triangle", 0.13);
    if (s === 2 || s === 4)
      for (const n of [12, 16 - (root === 45 ? 1 : 0), 19])
        tone(midi(root + n), 0.14, "triangle", night() ? 0.02 : 0.034);
    const tune = [
      [72, 0, 0, 76, 0, 79],
      [77, 0, 76, 74, 0, 0],
      [74, 0, 0, 71, 0, 74],
      [76, 0, 74, 72, 0, 0],
      [69, 0, 0, 72, 0, 76],
      [74, 0, 72, 71, 0, 0],
      [69, 0, 72, 74, 0, 77],
      [76, 0, 0, 0, 0, 0],
    ][bar % 8][s];
    if (!tune || (night() && bar % 4 > 1)) return;
    tone(midi(tune), 0.3, "sawtooth", 0.018);
    tone(midi(tune) * 1.004, 0.3, "triangle", 0.06);
  },
});
export { wake };
/** n: how many already, so that a pile sounds higher and higher. */
const SOUND = {
  dive: () => (hiss(0.5, 0.3, 1200, 0.7, 350), tone(300, 0.25, "sine", 0.14, 90)),
  close: () => (run([64, 71, 76], 0.07, 0.18, 0.12), hiss(0.6, 0.22, 700, 0.8, 1500)),
  empty: () => run([62, 57], 0.13, 0.2, 0.09),
  plop: (n: number) => tone(260 + (n % 12) * 22, 0.09, "sine", 0.15, 180),
  pick: (n: number) => tone(420 + (n % 40) * 14, 0.06, "triangle", 0.11),
  coin: (n: number) => (tone(1150 + (n % 5) * 60, 0.09, "square", 0.03), tone(1700, 0.1, "sine", 0.05, 1700, 0.04)),
  pay: (n: number) => tone(500 + (n % 60) * 9, 0.05, "triangle", 0.1),
  bowl: () => (tone(520, 0.12, "sine", 0.1, 380), tone(1040, 0.08, "sine", 0.03)),
  bought: () => run([72, 76, 79, 84], 0.09, 0.32, 0.15),
  ice: () => (hiss(1.1, 0.5, 700, 0.6, 200), tone(90, 0.7, "sawtooth", 0.14, 40)),
  bite: () => (tone(190, 0.09, "square", 0.07, 90), hiss(0.08, 0.14, 1200, 2)),
  torn: () => (hiss(0.35, 0.22, 2400, 1.5, 500), tone(330, 0.3, "sawtooth", 0.05, 110)),
  shoal: () => run([79, 84, 79, 84], 0.09, 0.14, 0.08),
  /* two cries, the second one a little lower */
  gulls: () => {
    for (const [late, high] of [
      [0, 1500],
      [0.26, 1320],
    ])
      tone(high, 0.22, "sawtooth", 0.03, high * 0.62, late);
  },
  fall: () => tone(900, 1.5, "sine", 0.14, 120),
  won: () => run([60, 64, 67, 72, 76, 79, 84], 0.09, 0.3, 0.12),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound, n = 0) => {
  if (once(w, 36)) SOUND[w](n);
};
