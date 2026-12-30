// A small brass band that hurries, and everything one hears on the way.
import { makeSound, midi, once } from "../../../shared/kit";
import type { Kind, Tool } from "./rules";
export const air = { on: true, fast: false };
const { wake, tone, hiss, run } = makeSound({
  volume: 0.16,
  step: () => (air.fast ? 0.135 : 0.17),
  on: () => air.on,
  note: (i, tone, hiss) => {
    const s = i % 16,
      bar = Math.floor(i / 16) % 8,
      root = [43, 43, 48, 43, 50, 48, 43, 50][bar];
    if (s % 8 === 0) tone(midi(root), 0.22, "triangle", 0.36);
    if (s % 8 === 4) tone(midi(root - 5), 0.2, "triangle", 0.32);
    if (s % 4 === 2) {
      hiss(0.04, 0.09, 5200, 1);
      for (const n of [12, 16, 19]) tone(midi(root + n), 0.08, "square", 0.028);
    }
    if (s === 12 && bar % 2) hiss(0.1, 0.1, 1700, 1);
    const tune = [
      [67, -1, 71, 74, -1, 71, 74, -1, 79, -1, -1, 78, 76, -1, 74, -1],
      [71, -1, -1, 74, 71, -1, 67, -1, 62, -1, 64, 66, 67, -1, -1, -1],
      [72, -1, 76, 79, -1, 76, 79, -1, 84, -1, -1, 83, 81, -1, 79, -1],
      [74, -1, -1, 71, 74, -1, 71, -1, 67, -1, -1, -1, 71, 72, 73, -1],
      [74, -1, 78, 81, -1, 78, 81, -1, 86, -1, 84, -1, 81, -1, 78, -1],
      [76, -1, 79, -1, 84, -1, 79, -1, 76, -1, 74, -1, 72, -1, 76, -1],
      [79, -1, 74, -1, 71, -1, 74, -1, 79, -1, 83, -1, 79, -1, 74, -1],
      [78, -1, 76, 74, -1, 72, 69, -1, 66, -1, 69, -1, 74, -1, -1, -1],
    ][bar][s];
    if (tune > 0 && Math.floor(i / 128) % 4 !== 3) tone(midi(tune), 0.15, "square", 0.045);
  },
});
export { wake };
/** A change at the right moment: a step higher for each one in a row. */
export const good = (row: number) => {
  const r = 72 + Math.min(6, row) * 2;
  run([r, r + 4, r + 7], 0.05, 0.22, 0.15, "triangle");
};
/** The first step onto new ground. */
export const enter = (k: Kind, t: Tool) => {
  if (k === "river") hiss(0.35, t === "fins" || t === "umbrella" ? 0.16 : 0.3, 900, 0.7, 350);
  else if (k === "gap" && t !== "umbrella") tone(620, 0.55, "sine", 0.14, 130);
  else if (k === "gap" || k === "lift") hiss(0.4, 0.12, 1300, 1, 2400);
  else if (k === "ice" || k === "down") hiss(0.3, 0.1, 3800, 1, 5200);
  else if (k === "mud") tone(110, 0.16, "sine", 0.24, 60);
};
const SOUND = {
  tap: () => tone(520, 0.05, "triangle", 0.13, 700),
  hop: () => {
    tone(300, 0.12, "triangle", 0.15, 210);
    hiss(0.08, 0.1, 1500, 1);
  },
  slap: () => {
    hiss(0.07, 0.4, 1800, 1);
    tone(190, 0.12, "triangle", 0.25, 90);
  },
  swap: () => {
    run([76, 83], 0.08, 0.3, 0.15, "triangle");
    hiss(0.1, 0.14, 2400, 1);
  },
  count: () => tone(midi(67), 0.14, "square", 0.08),
  go: () => tone(midi(79), 0.4, "square", 0.09),
  won: () => run([67, 71, 74, 79, 74, 79, 83], 0.1, 0.36, 0.16),
  lost: () => run([67, 66, 65, 64], 0.2, 0.35, 0.14),
};
export const play = (w: keyof typeof SOUND) => {
  if (once(w, 50)) SOUND[w]();
};
