// How long publishing waits for the tests. Used by publish.mjs, and a file of its own so that shared/test.mjs can try it without GitHub.

/**
 * Waits until the check `tests` has a result, and says it. As long as GitHub has a run of these tests waiting or working, it goes on: with many
 * branches at once that can take an hour. Only when there is no run and no result for `quiet` looks, or after `most`, it gives up.
 *   tests()    the result, or a word for "not yet"
 *   running()  is there a run that is not over?
 *   pause()    the time between two looks
 */
export const result = async ({ tests, running, pause, quiet = 40, most = 720 }) => {
  for (let i = 0, still = 0; ; i++) {
    const on = running(),
      /* asked after the run: one that has just ended has its result by now */
      now = tests();
    if (!["missing", "queued", "in_progress", "waiting", "pending"].includes(now)) return now;
    still = on ? 0 : still + 1;
    if (still > quiet) return "GitHub doesn't run them";
    if (i >= most) return "not done after three hours";
    await pause();
  }
};
