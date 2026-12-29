// Players for the test, and the hand in the fake ad: each looks at a run and says where to steer.
import {
  BAND,
  EASY,
  ageOf,
  aim,
  effect,
  halves,
  move,
  newRun,
  route,
  shift,
  slideX,
  split,
  wantAt,
  type Course,
  type Item,
  type Run,
} from "./sim";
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

/* ---------- where the road forks ---------- */
const PLACES = [-2, -1, 0, 1, 2],
  middle = (age: number) => (age - 1) * BAND + 1;
/** The best place to be at the next thing on the road, by trying every way as far as one can see. ahead: how many obstacles after the
    next one count too. slack: metres one needs before one moves. */
export const best = (run: Run, far = 1e9, ahead = 99, slack = 0): number => {
  type Node = { x: number; time: number; cost: number; first: number | null };
  let nodes: Node[] = [{ x: run.x, time: run.time, cost: 0, first: null }],
    z = run.z,
    hedge = split(run.course.stretches[run.next], z),
    seen = true;
  const all = run.course.stretches;
  const step = (at: number, k: number, meet: (n: Node, x: number) => { time: number; cost: number }) => {
    const s = all[k],
      now = split(s, at),
      from = now && !hedge ? Math.max(z, s.ways!.find(([a, b]) => at >= a && at < b)![0]) : at,
      can = Math.max(0, from - z - slack) * EASY + 0.3,
      next = new Map<string, Node>();
    for (const n of nodes)
      for (const x of PLACES) {
        if (now && (!x || (hedge && x < 0 !== n.x < 0))) continue;
        const by = Math.abs(x - n.x);
        if (by > can && !(now && hedge)) continue;
        const m = meet(n, x),
          cost = n.cost + m.cost + by * 0.1,
          key = x + "," + m.time;
        if (cost < (next.get(key)?.cost ?? 1e9)) next.set(key, { x, time: m.time, cost, first: n.first ?? x });
      }
    if (next.size) nodes = [...next.values()];
    z = at;
    hedge = now;
  };
  const meetItem = (t: Item) => (n: Node, x: number) => {
    const e = effect(t, x || (t.kind === "gates" || t.kind === "flip" ? 0.5 : 0));
    return {
      time: typeof e === "number" ? shift(n.time, e) : n.time,
      cost:
        (e === "hurt" ? 100 : e === "heart" ? (run.hearts < 3 ? -60 : -1) : 0) +
        /* nobody aims at the edge of a thing */ ((
          t.kind === "gates" || t.kind === "flip" ? !x : Math.abs(Math.abs(x - t.x) - 1) < 0.3
        )
          ? 2
          : 0),
    };
  };
  for (let k = run.next; k < all.length && k <= run.next + ahead; k++) {
    const s = all[k];
    for (const t of s.items.slice(k === run.next ? run.item : 0)) {
      if (t.z - run.z > far) seen = false;
      if (seen) step(t.z, k, meetItem(t));
    }
    if (!seen) {
      /* the sign in the panel says what is wanted, also when it is still far away */
      for (const n of nodes)
        n.cost += Math.min(
          ...[s.want, s.or ?? s.want].map((w) => (ageOf(n.time) === w ? 0 : 4 + Math.abs(n.time - middle(w)))),
        );
      break;
    }
    hedge ||= split(s, s.z - 0.01);
    step(s.z, k, (n, x) => ({
      time: n.time,
      cost: (ageOf(n.time) === wantAt(s, x) ? 0 : 100) + (s.or && !x ? 2 : 0) + (n.time % BAND === 1 ? 0 : 0.3),
    }));
    hedge = false;
  }
  const top = nodes.reduce((a, b) => (b.cost < a.cost ? b : a));
  return top.first ?? run.x;
};
/** Knows the whole road and makes no mistake. */
export const planner = (): Player => {
  let key = "",
    to = 0;
  return (run) => {
    const now = run.next + "," + run.item;
    if (now !== key) {
      key = now;
      to = best(run);
    }
    return to;
  };
};
const dice = (seed: number) => {
  let n = seed * 131 + 7;
  return () => (n = (n * 48271) % 2147483647) / 2147483647;
};
/** Somebody who looks as far as the screen shows, thinks again at every thing passed, and whose finger comes late and a bit off. */
export const careful = (seed: number, { far = 42, ahead = 1, late = 0.12, off = 0.5 } = {}): Player => {
  const rnd = dice(seed),
    queue: [number, number][] = [];
  let at = -9,
    seen = "",
    to = 0;
  return (run) => {
    const now = run.next + "," + run.item;
    if (now !== seen || run.z - at > run.course.speed * 0.3) {
      at = run.z;
      seen = now;
      queue.push([
        run.z + late * run.course.speed,
        best(run, far, ahead, late * run.course.speed) + (rnd() - 0.5) * off,
      ]);
    }
    while (queue.length && queue[0][0] <= run.z) to = queue.shift()![1];
    return to;
  };
};
/** Follows the arrow over the head to the nearer of two ages, then goes to that side. Counts nothing. */
export const arrow = (seed: number): Player => {
  const rnd = dice(seed);
  let at = -9,
    to = 0;
  return (run) => {
    if (run.z - at > run.course.speed * 0.2) {
      at = run.z;
      const s = run.course.stretches[run.next],
        near = (t: number) => (s.or && Math.abs(t - middle(s.or)) < Math.abs(t - middle(s.want)) ? s.or : s.want);
      to = look(run, (t) => Math.sign(near(t) - ageOf(Math.max(0, Math.min(14, t)))), 11) + (rnd() - 0.5) * 0.9;
      if (s.or && !s.items[run.item]) to = near(run.time) === s.or ? 1.2 : -1.2;
    }
    return aim(run.course.stretches[run.next], run.z, run.x, to);
  };
};
/** Runs about without looking. */
export const wander = (seed: number): Player => {
  const rnd = dice(seed);
  let at = -99,
    to = 0;
  return (run) => {
    if (run.z - at > run.course.speed * 0.6) {
      at = run.z;
      to = [-2, 0, 2][Math.floor(rnd() * 3)];
    }
    return to;
  };
};
