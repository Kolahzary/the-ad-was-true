// A quiet winter tune: a plucked string, a bell, wind. And wood, a lot of wood.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true, night: 0, loud: 1 };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.17,
  step: 0.27,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 16,
      bar = Math.floor(i / 16) % 8,
      dark = air.night > 0.5,
      root = (dark ? [45, 45, 41, 43, 45, 45, 41, 40] : [48, 45, 41, 43, 48, 52, 41, 43])[bar],
      minor = [45, 40, 52].includes(root);
    if (s % 4 === 0) tone(midi(root - 12 + (s === 8 ? 7 : 0)), 0.8, "triangle", 0.26);
    const arp = [0, 7, 12, minor ? 15 : 16, 12, 7, 19, 12][(s / 2) | 0];
    if (s % 2 === 0) tone(midi(root + arp), 0.5, "triangle", dark ? 0.06 : 0.1);
    const tune = [
      [16, -1, -1, 14, 12, -1, 7, -1, 9, -1, 12, -1, 14, -1, -1, -1],
      [12, -1, -1, -1, 9, -1, 7, -1, 4, -1, -1, -1, 7, -1, -1, -1],
      [9, -1, 12, -1, 17, -1, 16, -1, 14, -1, 12, -1, 9, -1, -1, -1],
      [11, -1, -1, -1, 14, -1, -1, -1, 7, -1, -1, -1, -1, -1, -1, -1],
    ][bar % 4][s];
    if (tune >= 0 && !dark && i % 256 < 192) tone(midi(72 + tune), 0.9, "sine", 0.085);
    if (dark && s === 0) hiss(3.5, 0.05, 420, 2, 260);
  },
});
export { wake };
const SOUND = {
  chop: () => {
    hiss(0.05, 0.4, 1300, 1.2, 600);
    tone(190, 0.08, "triangle", 0.3, 110);
  },
  fell: () => {
    hiss(0.35, 0.22, 700, 0.8, 260);
    tone(120, 0.2, "triangle", 0.3, 60, 0.18);
  },
  far: () => tone(170, 0.05, "triangle", 0.06, 110),
  done: () => run([60, 64, 67, 72, 76], 0.07, 0.4, 0.17, "triangle"),
  full: () => tone(300, 0.1, "square", 0.05, 240),
  knock: () => {
    tone(150, 0.4, "sawtooth", 0.2, 60);
    hiss(0.4, 0.4, 500, 0.7, 200);
  },
  roar: () => {
    tone(95, 0.7, "sawtooth", 0.16, 60);
    tone(101, 0.7, "sawtooth", 0.12, 66);
    hiss(0.7, 0.18, 300, 2, 180);
  },
  boo: () => run([67, 72, 79, 84], 0.05, 0.25, 0.18),
  dusk: () => run([72, 67, 64, 57], 0.2, 0.6, 0.12, "sine"),
  dawn: () => run([60, 67, 72, 76, 79], 0.14, 0.6, 0.12, "sine"),
  won: () => run([60, 64, 67, 72, 71, 72, 76, 79, 84], 0.13, 0.6, 0.18, "triangle"),
  tap: () => tone(520, 0.05, "triangle", 0.12, 640),
  step: () => hiss(0.05, 0.05, 1500, 1.5, 900),
  eat: () => hiss(0.12, 0.14, 700, 2, 400),
  splash: () => {
    hiss(0.18, 0.16, 1700, 1, 700);
    tone(400, 0.12, "sine", 0.1, 760);
  },
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 70)) SOUND[w]();
};
/** Things landing on a pile: higher, the higher the pile. */
export const pluck = (n: number, v = 0.12) => {
  if (once("pluck", 45)) tone(midi(62 + Math.min(20, n)), 0.09, "triangle", v);
};
export const cash = (n = 0) => {
  if (!once("cash", 45)) return;
  tone(1500 + n * 40, 0.07, "sine", 0.09, 1900 + n * 40);
  tone(2400 + n * 40, 0.1, "sine", 0.05, 2500, 0.03);
};
