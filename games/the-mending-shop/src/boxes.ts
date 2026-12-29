// Turns a job into what lies on the table: the pieces, the panes or the wheels. The same number always gives the same box.
import { makeLight, makeWindow, type Window } from "./glass.ts";
import { random, smash, type Shard } from "./shards.ts";
import type { Dish, Job } from "./things.ts";
import { makeMachine, makeRiddle, type Machine } from "./wheels.ts";

export type Box =
  | {
      kind: "dish";
      shards: Shard[];
      /** Which piece belongs to nothing here, -1 for none. */ spare: number;
      /** Quarter turns at the start. */ turns: number[];
    }
  | { kind: "glass"; window: Window }
  | { kind: "engine"; machine: Machine };
/** So large has to be the circle that fits into a piece. The more pieces, the smaller. */
export const leastThumb = (n: number) => (n < 6 ? 0.25 : n < 8 ? 0.205 : n < 9 ? 0.19 : 0.18);
const dishBox = (d: Dish, seed: number): Box => {
  const shards = smash(d.shape, d.n, seed, leastThumb(d.n));
  let spare = -1;
  if (d.too) {
    const n = shards.length;
    for (const s of smash(d.too.shape, d.too.n, seed + 500, leastThumb(d.too.n), 1))
      shards.push({ ...s, next: s.next.map((q) => ({ ...q, who: q.who + n })) });
  }
  if (d.spare) {
    /* one piece out of something else */
    const other = smash(d.spare.shape, d.n, seed + 900, leastThumb(d.n), 1);
    spare = shards.length;
    const s = other[Math.floor(random(seed)() * other.length)];
    shards.push({ ...s, next: [] });
    if (d.spare.paint === d.paint) shards[spare].rim = s.next.map((o) => o.crack);
  }
  const r = random(seed + 77);
  let turns = shards.map(() => (d.turns ? Math.floor(r() * 4) : 0));
  if (d.turns && turns.filter((t) => t).length < shards.length / 2)
    turns = turns.map((t) => t || 1 + Math.floor(r() * 3));
  return { kind: "dish", shards, spare, turns };
};
export const boxOf = (job: Job, seed: number): Box =>
  job.kind === "dish"
    ? dishBox(job, seed)
    : job.kind === "glass"
      ? { kind: "glass", window: job.how || job.picture ? makeLight(job, seed)! : makeWindow(job, seed) }
      : { kind: "engine", machine: job.traps ? makeRiddle(job, seed)! : makeMachine(job, seed) };
