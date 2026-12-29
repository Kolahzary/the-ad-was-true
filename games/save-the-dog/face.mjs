// What a level is like to play, as a short word. It changes when the level does, and then players who have already done it see that.
// Not in it: the name, the hint, the scenery, the stored way and the stars.
import { createHash } from "node:crypto";
const sorted = (v) =>
  Array.isArray(v)
    ? v.map(sorted)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, sorted(v[k])]),
        )
      : v;
/** A rule that changed how some levels are won, without a change in the levels: which ones, and a word for the rule. */
const RULES = [[(level) => level.homes, "has to get home"]];
export const faceOf = ({ id, name, hint, decor, solution, stars, ...plays }, rules = RULES) =>
  createHash("sha256")
    .update(JSON.stringify([sorted(plays), ...rules.filter(([has]) => has(plays)).map(([, word]) => word)]))
    .digest("hex")
    .slice(0, 6);
