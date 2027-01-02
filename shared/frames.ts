/** The loop of a game: once for every picture, with the seconds since the one before. */
export const frames = (tick: (dt: number) => void) => {
  let prev = 0;
  const frame = (now: number) => {
    /* never backwards: the clock of a test can do that, and then a size below zero would end the loop for good */
    const dt = Math.max(0, Math.min(0.1, (now - prev) / 1000 || 0));
    prev = now;
    tick(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
