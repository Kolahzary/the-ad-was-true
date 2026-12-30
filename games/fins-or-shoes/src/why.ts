// After a race that wasn't won: what cost the most time. The same run once more, looked at piece by piece.
import type { Race } from "./race.ts";
import { HZ, SPEED, bagsOf, best, newRunner, planStalls, speedOf, step, tap, type Tool } from "./rules.ts";

const THE: Record<Tool, string> = {
  shoes: "The shoes",
  fins: "The fins",
  pick: "The pick",
  umbrella: "The umbrella",
  tray: "The tray",
};
export interface Lost {
  secs: number;
  says: string;
}
export const lost = (q: Race): Lost[] => {
  const { segs, track } = q,
    from = planStalls(segs),
    r = newRunner(q.first, q.bag),
    out: Lost[] = [];
  let wrong = 0,
    i = 0;
  for (let now = 0; r.done < 0 && now < 60 * 240; now++) {
    for (; q.taps[i]?.[0] === now; i++) tap(segs, r, q.taps[i][1]);
    const s = segs[r.seg],
      had = [...r.bag];
    wrong += Math.max(0, 1 - speedOf(segs, r) / SPEED[s.k][best(s.k, had)]) / HZ;
    step(segs, r, now);
    if (r.done >= 0 || r.seg === s.i) continue;
    /* over an edge: was there something better to hold? */
    const p = from(s.i, had),
      after = s.stall && !had.includes(s.stall) ? had.map((t) => (t === p.hold ? s.stall! : t)) : had,
      secs = from(r.seg, r.bag).secs - from(p.to, after).secs;
    if (r.left?.seg === s.i)
      out.push({ secs, says: `${THE[p.hold]} would have been the better thing to leave at the stall.` });
    else if (s.fork)
      out.push({
        secs,
        says:
          r.seg === s.fork.to
            ? "The way of the sign was the slower one."
            : `${THE[s.fork.tool]} at the sign would have been quicker.`,
      });
  }
  out.push({ secs: wrong, says: `With the wrong thing in your hand you lost ${wrong.toFixed(1)} s.` });
  if (track.shelf)
    out.push({
      secs: from(0, q.bag).secs - Math.min(...bagsOf(track.shelf, track.fits).map((b) => from(0, b).secs)),
      says: "Another bag is faster here.",
    });
  return out.sort((a, b) => b.secs - a.secs);
};
/** One sentence, or nothing if it was only bad luck by a hair. */
export const why = (q: Race) => {
  const [worst] = lost(q);
  return worst.secs > 0.7 ? worst.says : "Very close!";
};
