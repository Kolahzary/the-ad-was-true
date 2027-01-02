// What the bulb shows: only lines that can be drawn now, and otherwise what one has to wait for. No page in here.
import { contains, polylineLength } from "../../../vendor/actual-gameplay/sim/savedog/geometry";
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";
import type { Sim } from "./rules";

export interface Shown {
  /** Lines from..to-1 can be drawn now, one right after the other. */
  from: number;
  to: number;
  /** What the first line that isn't shown is waiting for. */
  wait: "" | "ink" | "fan" | "bees";
}
/** A hand takes this long to see a line and draw it, in seconds, and needs a little more ink than the shortest way. */
const HAND = 1.5,
  SHAKY = 1.05;
export const bulb = (sim: Sim, lines: Vec[][]): Shown => {
  const from = Math.min(sim.drawn.length, lines.length);
  let left = sim.inkLeft;
  for (let to = from; to < lines.length; to++) {
    const line = lines[to],
      wait = (wait: Shown["wait"]) => ({ from, to, wait });
    left -= polylineLength(line) * SHAKY;
    if (left < 0 && sim.inkComing) return wait("ink");
    /* a lid only helps when they are all under it */
    if (to && sim.plan.lure && !sim.garden?.allIn) return wait("bees");
    /* a fan that comes and goes blows away what is drawn in it, and it only starts with the first line */
    for (const f of sim.fans)
      if (to && f.off && line.some((p) => contains(f, p))) {
        const { on, part } = sim.blowing(f);
        if (sim.frozen || on || (1 - part) * f.off < HAND) return wait("fan");
      }
  }
  return { from, to: lines.length, wait: "" };
};
