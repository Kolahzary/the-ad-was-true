// After a race that wasn't won: what cost the most time. The same run once more, looked at piece by piece.
import { t } from "../../../shared/texts.ts";
import type { Race } from "./race.ts";
import { HZ, SPEED, bagsOf, best, newRunner, planStalls, speedOf, step, tap, type Tool } from "./rules.ts";

/** What should have stayed at the stall. */
const STALL: Record<Tool, string> = {
  shoes: "The shoes would have been the better thing to leave at the stall.",
  fins: "The fins would have been the better thing to leave at the stall.",
  pick: "The pick would have been the better thing to leave at the stall.",
  umbrella: "The umbrella would have been the better thing to leave at the stall.",
  tray: "The tray would have been the better thing to leave at the stall.",
};
/** What should have been in the hand at the sign. */
const SIGN: Record<Tool, string> = {
  shoes: "The shoes at the sign would have been quicker.",
  fins: "The fins at the sign would have been quicker.",
  pick: "The pick at the sign would have been quicker.",
  umbrella: "The umbrella at the sign would have been quicker.",
  tray: "The tray at the sign would have been quicker.",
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
    if (r.left?.seg === s.i) out.push({ secs, says: t(STALL[p.hold]) });
    else if (s.fork)
      out.push({
        secs,
        says: r.seg === s.fork.to ? t("The way of the sign was the slower one.") : t(SIGN[s.fork.tool]),
      });
  }
  out.push({
    secs: wrong,
    says: t("With the wrong thing in your hand you lost {n} s.", { n: wrong.toFixed(1).replace(".", t(".")) }),
  });
  if (track.shelf)
    out.push({
      secs: from(0, q.bag).secs - Math.min(...bagsOf(track.shelf, track.fits).map((b) => from(0, b).secs)),
      says: t("Another bag is faster here."),
    });
  return out.sort((a, b) => b.secs - a.secs);
};
/** One sentence, or nothing if it was only bad luck by a hair. */
export const why = (q: Race) => {
  const [worst] = lost(q);
  return worst.secs > 0.7 ? worst.says : t("Very close!");
};
