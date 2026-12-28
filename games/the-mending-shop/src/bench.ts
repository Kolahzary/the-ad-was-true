// What the three kinds of work have in common.
import type { G } from "./brush.ts";
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Hooks {
  play: (w: "lift" | "turn" | "lay" | "click" | "clink" | "gear" | "no" | "back" | "hint") => void;
  say: (w: string) => void;
  /** Everything is mended. */
  done: () => void;
  spark: (x: number, y: number) => void;
}
export interface Bench {
  place: (a: Area, dpr: number) => void;
  /** True if there was something under the finger. */
  down: (x: number, y: number, touch: boolean) => boolean;
  move: (x: number, y: number) => void;
  /** `lose`: the finger was taken away by something else. */
  up: (lose: boolean) => void;
  draw: (g: G, dt: number, time: number) => void;
  hint: () => void;
  /** The middle of everything that can be taken. */
  items: () => [number, number][];
  /** Seconds since it is done, -1 before. */
  end: () => number;
  /** For the tests: the next hand that leads to the end, as a drag or a tap. */
  next: () => { taps: number; from: [number, number]; to: [number, number] } | null;
}
export const ease = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
/** Quarter turns. */
export const quarter = (x: number, y: number, n: number): [number, number] => {
  const k = ((n % 4) + 4) % 4;
  return k === 0 ? [x, y] : k === 1 ? [-y, x] : k === 2 ? [-x, -y] : [y, -x];
};
