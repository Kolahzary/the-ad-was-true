// A tiptoe tune for a busy butler, and everything that drips, hisses and barks.
import { makeSound, midi, once } from "../../../shared/kit";
export const air = { on: true };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.15,
  step: 0.17,
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 8,
      bar = Math.floor(i / 8) % 16,
      part = Math.floor(i / 128) % 2,
      root = [45, 45, 50, 45, 52, 50, 45, 52][bar % 8];
    if (s === 0 || s === 4) tone(midi(root - (s ? 5 : 0)), 0.16, "triangle", 0.2);
    if (s === 2 || s === 6) {
      for (const n of [0, bar % 8 === 4 || bar % 8 === 7 ? 4 : 3, 7]) tone(midi(root + 12 + n), 0.07, "square", 0.018);
      hiss(0.02, 0.05, 5200, 4);
    }
    const tune = [
      [69, 0, 0, 72, 0, 0, 71, 0],
      [69, 0, 64, 0, 0, 0, 0, 0],
      [74, 0, 0, 77, 0, 0, 76, 0],
      [74, 0, 69, 0, 0, 0, 0, 0],
      [76, 0, 80, 0, 76, 0, 71, 0],
      [74, 0, 77, 0, 74, 0, 69, 0],
      [72, 0, 71, 0, 69, 0, 68, 0],
      [69, 0, 0, 0, 0, 0, 0, 0],
      [81, 0, 80, 81, 0, 0, 76, 0],
      [72, 0, 0, 76, 0, 0, 0, 0],
      [81, 0, 80, 81, 0, 0, 77, 0],
      [74, 0, 0, 77, 0, 0, 0, 0],
      [80, 0, 76, 0, 80, 0, 83, 0],
      [81, 0, 77, 0, 74, 0, 77, 0],
      [76, 0, 72, 0, 71, 0, 68, 0],
      [69, 0, 0, 0, 57, 0, 0, 0],
    ][bar][s];
    if (tune) tone(midi(tune), 0.14, part ? "square" : "triangle", part ? 0.035 : 0.11);
  },
});
export { wake };
const SOUND = {
  tap: () => tone(620, 0.05, "square", 0.05),
  no: () => {
    tone(190, 0.08, "square", 0.05, 160);
    tone(150, 0.12, "square", 0.05, 120, 0.09);
  },
  scoop: () => {
    hiss(0.25, 0.25, 900, 1.4, 1900);
    tone(300, 0.2, "sine", 0.12, 700);
  },
  pour: () => {
    hiss(0.45, 0.35, 1500, 0.9, 500);
    tone(500, 0.3, "sine", 0.08, 180);
  },
  hiss: () => hiss(0.6, 0.3, 5200, 0.8, 2200),
  metal: () => {
    for (let i = 0; i < 3; i++)
      (hiss(0.04, 0.22, 2600 + i * 500, 6, undefined, i * 0.11),
        tone(420 + i * 90, 0.06, "triangle", 0.14, undefined, i * 0.11));
  },
  cloth: () => hiss(0.22, 0.3, 700, 0.8, 300),
  smash: () => {
    hiss(0.3, 0.45, 4200, 0.7, 1800);
    for (let i = 0; i < 5; i++) tone(1600 + ((i * 731) % 1500), 0.12, "triangle", 0.07, undefined, i * 0.05);
  },
  bang: () => {
    tone(140, 0.18, "square", 0.2, 50);
    hiss(0.2, 0.4, 500, 0.8, 200);
  },
  snip: () => {
    hiss(0.03, 0.35, 5200, 5);
    hiss(0.04, 0.35, 3400, 5, undefined, 0.07);
  },
  bark: () => {
    for (const t of [0, 0.16]) (tone(330, 0.1, "sawtooth", 0.14, 190, t), hiss(0.06, 0.12, 900, 2, undefined, t));
  },
  meow: () => tone(520, 0.35, "sawtooth", 0.06, 880),
  fire: () => hiss(0.4, 0.2, 420, 0.8, 900),
  drip: () => {
    tone(900, 0.07, "sine", 0.1, 1500);
    tone(1100, 0.07, "sine", 0.08, 1700, 0.12);
  },
  piano: () => {
    for (const [i, n] of [33, 40, 44, 45, 51, 58, 63].entries())
      tone(midi(n), 1.1, "triangle", 0.16, undefined, 0.3 + i * 0.012);
    tone(90, 0.3, "square", 0.2, 40, 0.3);
    hiss(0.25, 0.4, 400, 0.8, 150, 0.3);
  },
  back: () => run([72, 67], 0.05, 0.08, 0.08, "triangle"),
  zap: () => {
    for (let i = 0; i < 7; i++)
      (tone(90 + ((i * 53) % 60), 0.05, "sawtooth", 0.2, undefined, i * 0.05),
        hiss(0.04, 0.25, 5000, 2, undefined, i * 0.05));
  },
  cry: () => {
    for (let i = 0; i < 3; i++)
      (tone(620, 0.4, "sawtooth", 0.09, 480, i * 0.45), tone(1240, 0.4, "square", 0.03, 960, i * 0.45));
  },
  lost: () => run([64, 60, 57, 52], 0.13, 0.22, 0.1, "square"),
  won: () => run([57, 64, 69, 73, 76, 81], 0.08, 0.3, 0.1, "square"),
  hint: () => run([76, 81], 0.07, 0.2, 0.09, "triangle"),
};
export type Sound = keyof typeof SOUND;
export const play = (w: Sound) => {
  if (once(w, 60)) SOUND[w]();
};
