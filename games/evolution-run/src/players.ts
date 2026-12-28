// Players for the test, and the hand in the fake ad: each looks at a run and says where to steer.
import { ageOf, halves, move, newRun, route, slideX, type Course, type Run } from "./sim";
export type Player = (run: Run) => number;

export const play = (course: Course, player: Player): Run => {
  const run = newRun(course);
  while (!run.over) move(run, 1 / 60, player(run));
  return run;
};

/** Works out the whole part at its start. */
export const thinker = (): Player => {
  let at = -1,
    xs: number[] = [];
  return (run) => {
    const s = run.course.stretches[run.next];
    if (at !== run.next) {
      at = run.next;
      xs = route(s, run.time, run.x) ?? [];
    }
    const t = s.items[run.item];
    return t ? xs[run.item] || (t.kind === "gates" || t.kind === "flip" ? 0.5 : 0) : run.x;
  };
};

/** Scores five places on the road by what is coming in the next metres. dir: 1 wants blue, -1 orange, 0 nothing. */
const look = (run: Run, dir: (time: number) => number, ahead: number) => {
  const s = run.course.stretches[run.next];
  let best = run.x,
    top = -1e9;
  for (const x of [-2, -1, 0, 1, 2]) {
    let score = -Math.abs(x - run.x) * 0.15;
    for (let k = run.item; k < s.items.length; k++) {
      const t = s.items[k],
        far = t.z - run.z;
      if (far > ahead) break;
      const w = 1 / (1 + far / 6),
        near = Math.abs(x - t.x) < 0.95,
        want = dir(run.time);
      if (t.kind === "time") {
        if (near) score += w * (want ? want * t.d : -1);
      } else if (t.kind === "ball" || t.kind === "meteor") {
        if (Math.abs(x - t.x) < 1.4) score -= 6 * w;
      } else if (t.kind === "heart") {
        if (near) score += 2 * w;
      } else {
        const d =
            t.kind === "slide" ? (Math.abs(x - slideX(t, run.z)) < 1.35 ? t.d : 0) : halves(t, run.z)[x < 0 ? 0 : 1],
          now = run.time + d,
          off = Math.sign(want) * d;
        score += w * (dir(now) === 0 ? 5 : want ? off / 2 : -Math.abs(d) / 2);
      }
    }
    if (score > top) {
      top = score;
      best = x;
    }
  }
  return best;
};
/** Always forward, like the ad. */
export const greedy = (): Player => (run) => look(run, () => 1, 14);
/** Someone who follows the arrow over the head: looks a little ahead, decides five times a second and steers a bit off. */
export const casual = (seed: number): Player => {
  let at = -9,
    to = 0,
    n = seed * 131 + 7;
  const rnd = () => {
    n = (n * 48271) % 2147483647;
    return n / 2147483647;
  };
  return (run) => {
    if (run.z - at > run.course.speed * 0.2) {
      at = run.z;
      const want = run.course.stretches[run.next].want;
      to = look(run, (t) => Math.sign(want - ageOf(Math.max(0, Math.min(14, t)))), 11) + (rnd() - 0.5) * 0.9;
    }
    return to;
  };
};
