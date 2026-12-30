// What is kept in the browser.
import { keep, saved } from "../../../shared/saved.ts";
const KEY = "twoslide";
export interface Save {
  /** Against the computer: stars per slide, and the best time in seconds. */
  done: Record<string, number>;
  best: Record<string, number>;
  /** Two players: races won, first Ilse's, then Otto's. */
  wins: [number, number];
  two: boolean;
  /** Has seen the fake ad. */
  seen: boolean;
}
const num = (v: unknown, max: number) => typeof v === "number" && isFinite(v) && v > 0 && v <= max,
  only = (o: unknown, max: number) =>
    Object.fromEntries(
      Object.entries(o && typeof o === "object" && !Array.isArray(o) ? o : {}).filter(([, v]) => num(v, max)),
    ) as Record<string, number>;
/** Whatever is broken in it counts as not there. */
export const load = (): Save => {
  const s = saved<any>(KEY, {}),
    w = Array.isArray(s.wins) ? s.wins : [];
  const done = only(s.done, 3);
  return {
    ...s,
    done,
    best: only(s.best, 600),
    wins: [num(w[0], 1e6) ? Math.floor(w[0]) : 0, num(w[1], 1e6) ? Math.floor(w[1]) : 0],
    /* stars are for racing alone */
    two: typeof s.two === "boolean" ? s.two : !Object.keys(done).length,
    seen: !!s.seen,
  };
};
export const store = (s: Save) => keep(KEY, JSON.stringify(s));
