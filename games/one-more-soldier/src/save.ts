// Best stars per level, and whether the fake ad has been shown. Whatever is stored, the game must still open.
import { keep, kept } from "../../../shared/saved.ts";
export interface Save {
  /** Stars, 1 to 3. */
  done: Record<string, number>;
  seen: boolean;
  as?: Record<string, string>;
}
export const loadSave = (text: string | undefined): Save => {
  let raw: any = null;
  try {
    raw = JSON.parse(text ?? "{}");
  } catch {
    /* unreadable */
  }
  if (!raw || typeof raw !== "object") raw = {};
  const done: Save["done"] = {};
  if (raw.done && typeof raw.done === "object" && !Array.isArray(raw.done))
    for (const [k, v] of Object.entries(raw.done)) if (v === 1 || v === 2 || v === 3) done[k] = v;
  /* what a newer version saved besides stays in it */
  return { ...raw, done, seen: raw.seen === true || Object.keys(done).length > 0 };
};
export const load = () => loadSave(kept("squad"));
export const store = (save: Save) => keep("squad", JSON.stringify(save));
