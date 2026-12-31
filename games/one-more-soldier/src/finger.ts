// The finger, without a page, so that it can be tested.
/** So many points on the screen a resting finger may tremble. */
export const SLACK = 4;
/** A finger is never quite still. The goal hangs on it by a short loose string: only when the finger pulls the string tight
    does the goal move, so there is no jump and no trembling. */
export const hand = () => {
  let at = 0;
  return {
    down: (x: number) => {
      at = x;
    },
    /** How far the goal moves now. */
    move: (x: number) => {
      const d = x - at,
        go = Math.abs(d) <= SLACK ? 0 : d - Math.sign(d) * SLACK;
      at += go;
      return go;
    },
  };
};
/** Running or standing: the legs start when the squad is clearly on its way and stop when it hardly moves,
    and neither lasts less than a moment. */
export const legs = () => {
  let on = false,
    since = 9,
    v = 0;
  return (speed: number, dt: number) => {
    since += dt;
    /* some pictures come between two steps of the rules: take the middle */
    v += (Math.abs(speed) - v) * Math.min(1, dt * 22);
    if (since > 0.18 && (on ? v < 0.5 : v > 1.6)) {
      on = !on;
      since = 0;
    }
    return on;
  };
};
