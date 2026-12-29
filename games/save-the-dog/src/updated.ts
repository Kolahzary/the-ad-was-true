// Which levels have changed since a player did them.
import before from "./before.json";
/** `as`: what each level was like when he was saved there, see face.mjs. Wins from before version 1.15 have none: then the level was as in
 * `before.json`, which is version 1.14 and never changes again. */
export interface Wins {
  done: Record<string, number>;
  as?: Record<string, string>;
}
export const updated = (save: Wins, faces: Record<string, string>, id: string): boolean => {
  const was = save.as?.[id] ?? (before as Record<string, string>)[id];
  return !!save.done[id] && !!was && was !== faces[id];
};
