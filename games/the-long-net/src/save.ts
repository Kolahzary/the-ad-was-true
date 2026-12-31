// Best stars per day, whether the fake ad has been shown, and a day that somebody left in the middle. Whatever is stored, the game must still open.
import { keep, kept } from "../../../shared/saved.ts";
import type { Kept } from "./camp.ts";
import type { Thing } from "./days.ts";
export interface Save {
  /** Stars, 1 to 3. */
  done: Record<string, number>;
  seen: boolean;
  now: Kept | null;
  as?: Record<string, string>;
}
const THINGS: Thing[] = ["net", "mate", "ice", "kitchen", "belt", "cook", "fins", "fire", "rope", "grill"];
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);
const day = (v: any): Kept | null => {
  if (!v || typeof v !== "object" || typeof v.id !== "string" || !Array.isArray(v.own)) return null;
  const [t, cash, fish, soup] = [v.t, v.cash, v.fish, v.soup].map(num);
  if (t === null || cash === null || fish === null || soup === null) return null;
  return { id: v.id, t, cash, fish, soup, own: THINGS.filter((w) => v.own.includes(w)) };
};
export const loadSave = (text: string | undefined): Save => {
  let raw: any = null;
  try {
    raw = JSON.parse(text || "{}");
  } catch {
    /* unreadable */
  }
  if (!raw || typeof raw !== "object") raw = {};
  const done: Save["done"] = {};
  if (raw.done && typeof raw.done === "object" && !Array.isArray(raw.done))
    for (const [k, v] of Object.entries(raw.done)) if (v === 1 || v === 2 || v === 3) done[k] = v;
  /* what a newer version saved besides stays in it */
  return { ...raw, done, seen: raw.seen === true || Object.keys(done).length > 0, now: day(raw.now) };
};
export const load = () => loadSave(kept("longnet"));
export const store = (save: Save) => keep("longnet", JSON.stringify(save));
