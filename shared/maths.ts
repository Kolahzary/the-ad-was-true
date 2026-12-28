// Small sums. Without a page, so the rules of a game can use them in a test too.
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
export const hyp = Math.hypot;
