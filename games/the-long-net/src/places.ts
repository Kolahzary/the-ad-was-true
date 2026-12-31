// Where everything stands, in metres: x along the river, z away from it, y up. The river falls over the edge on the left.
export interface Spot {
  x: number;
  z: number;
}
export type V3 = [number, number, number];
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** The water lies this high. */
export const W = -0.5;
/** The two posts of the net. */
export const LEFT: Spot = { x: -5, z: 0.35 },
  RIGHT: Spot = { x: 1, z: 0.35 };
/** Before the ice is open the river ends here, afterwards at the far bank. */
export const ICE = -8.2,
  FAR = -16.6;
/** Where somebody can walk: a, b along the river, c, d away from it. */
export const YARD = { a: -6.6, b: 7.05, c: 0.75, d: 10.6 },
  KITCHEN = { a: -6.6, b: 7.05, c: 11.6, d: 20.5 },
  GRILL = { a: -6.6, b: 7.05, c: 21.5, d: 29 };
/** The gates in the two fences behind each other. */
export const GATE: Spot = { x: 3.4, z: 11.1 },
  LAST: Spot = { x: -0.4, z: 21 };

/** The fish that were caught, and the two counters with the money beside them. */
export const PILE: Spot = { x: 3.6, z: 1.55 },
  COUNTER: Spot = { x: 6.55, z: 4.5 },
  MONEY: Spot = { x: 6.25, z: 8.3 },
  POT: Spot = { x: -1.6, z: 16 },
  TABLE: Spot = { x: 1.5, z: 17.2 },
  COUNTER2: Spot = { x: 6.55, z: 14.6 },
  MONEY2: Spot = { x: 6.25, z: 18.6 },
  FIRE: Spot = { x: -0.4, z: 25.4 };

/** One piece of fish and one note are this high. */
export const HI = 0.15,
  NOTE = 0.115,
  BOWL = 0.2;
export const pileAt = (i: number): V3 => [
  PILE.x - 0.76 + (i % 3) * 0.76,
  0.05 + Math.floor(i / 6) * HI,
  PILE.z - 0.4 + (Math.floor(i / 3) % 2) * 0.8,
];
export const benchAt = (i: number): V3 => [
  7.72 + (i % 2) * 0.46,
  0.85 + Math.floor(i / 10) * HI,
  3 + (Math.floor(i / 2) % 5) * 0.75,
];
export const bench2At = (i: number): V3 => [
  7.72 + (i % 2) * 0.46,
  0.85 + Math.floor(i / 10) * BOWL,
  13.1 + (Math.floor(i / 2) % 5) * 0.75,
];
const notes =
  (p: Spot) =>
  (i: number): V3 => [
    p.x - 0.3 + (i % 2) * 0.6,
    0.05 + Math.floor(i / 6) * NOTE,
    p.z - 0.4 + (Math.floor(i / 2) % 3) * 0.4,
  ];
export const moneyAt = notes(MONEY),
  money2At = notes(MONEY2);
export const tableAt = (i: number): V3 => [
  TABLE.x - 0.62 + (i % 3) * 0.62,
  0.72 + Math.floor(i / 6) * BOWL,
  TABLE.z - 0.3 + (Math.floor(i / 3) % 2) * 0.6,
];
/** The belt goes round the corner, from the fish to the counter. k from 0 to 1. */
export const beltAt = (k: number): V3 => {
  const j = 1 - k;
  return [j * j * 3.6 + 2 * j * k * 3.9 + k * k * 7.4, 0.24, j * j * 2.5 + 2 * j * k * 4.7 + k * k * 4.5];
};
