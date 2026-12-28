// The house of the day: the same for everybody.
import { mirror, unpack } from "./code.ts";
import { DAYS } from "./codes.ts";
import type { Home } from "./houses.ts";
import { DAILY } from "./street.ts";
export const todayOf = (day: number): Home => {
  const n = DAYS.length,
    d = ((day % (2 * n)) + 2 * n) % (2 * n),
    [code, least] = DAYS[d % n],
    told = DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length],
    p = unpack(code, `d${d}`, told.name);
  return { ...told, id: "today", least, plan: d < n ? p : mirror(p) };
};
