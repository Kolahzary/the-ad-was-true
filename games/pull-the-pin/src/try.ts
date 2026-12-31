// One try at a level, written as a link that plays it again: which pins, at which step of the physics, and how it ended.
// Nobody but the player sends it anywhere. No page needed, so the tests use it too, and the Worker that takes tries (tries/worker.ts).
import type { PinLevel, PinSim } from "../../../vendor/actual-gameplay/sim/pinpull";
import { STEP } from "../../../vendor/actual-gameplay/sim/sk";

export interface Try {
  level: string;
  pulls: { id: string; at: number }[];
  /** The step at which it was decided. */
  end: number;
  /** 0 if it was lost. */
  stars: number;
  tries: number;
  hints: number;
  /** Made with these rules and levels, see build.mjs. With others it may end differently. */
  rules: string;
}
/** Not a pin: with a heap of coins he can take what is there and go. */
export const TAKE = "take";
const PAGE = "https://kolahzary.github.io/the-ad-was-true/pull-the-pin/";

/** How many steps the physics has done. */
export const stepOf = (sim: PinSim) => Math.round(sim.elapsed / STEP);

/** The try itself: what is sent, and what stands after # in its link. */
export const packed = (t: Try) =>
  `try=${t.level}&pulls=${t.pulls.map((p) => `${p.id}.${p.at}`).join("_")}&end=${t.end}&stars=${t.stars}&tries=${t.tries}&hints=${t.hints}&rules=${t.rules}`;
export const linkOf = (t: Try) => `${PAGE}#${packed(t)}`;

/** The try in the part of a link after #, or null. Anybody can write such a link, so nothing in it is taken on trust. */
export const readTry = (hash: string, levels: Record<string, PinLevel>): Try | null => {
  const q = new URLSearchParams(hash.replace(/^#/, "")),
    level = q.get("try") ?? "",
    num = (key: string, most: number) => {
      const v = q.get(key) ?? "";
      return /^\d{1,8}$/.test(v) && +v <= most ? +v : NaN;
    };
  if (!Object.keys(levels).includes(level)) return null;
  const pulls = (q.get("pulls") ?? "").split("_").map((p) => {
    const [, id = "", at = ""] = /^(\w{1,8})\.(\d{1,8})$/.exec(p) ?? [];
    return { id, at: at ? +at : NaN };
  });
  const t = {
    level,
    pulls,
    end: num("end", 99999999),
    stars: num("stars", 3),
    tries: num("tries", 9999),
    hints: num("hints", 99),
    rules: q.get("rules") ?? "",
  };
  const ok =
    pulls.every(
      (p, i) =>
        (levels[level].pins.some((q) => q.id === p.id) ||
          (p.id === TAKE && "heaps" in levels[level] && i === pulls.length - 1)) &&
        p.at >= (pulls[i - 1]?.at ?? 0),
    ) &&
    new Set(pulls.map((p) => p.id)).size === pulls.length &&
    t.end >= pulls[pulls.length - 1].at &&
    [t.stars, t.tries, t.hints].every((n) => n >= 0) &&
    /^[0-9a-f]{7}$/.test(t.rules);
  return ok ? t : null;
};

/** Pulls what is due before the next step. */
export const follow = (sim: PinSim, t: Try) => {
  for (const p of t.pulls) if (p.at === stepOf(sim) && !sim.pulled.includes(p.id)) sim.pull(p.id);
};

/** Whether the pins came out in the order of the stored solution. Pins on one rope count as the same one. */
export const sameWay = (t: Try, level: PinLevel) => {
  const rope = (id: string) => level.pins.find((p) => p.id === id)?.group ?? id;
  return (
    t.pulls
      .filter((p) => p.id !== TAKE)
      .map((p) => rope(p.id))
      .join() === (level.solution ?? []).map(rope).join()
  );
};

/** The same for people: a title and a text. name: as the game shows it. why: how it was lost. */
export const wordsOf = (t: Try, level: PinLevel, name: string, why: string) => ({
  title: `Pull the pin ${name}: ${t.stars ? "how I got there" : "I'm stuck"}`,
  text: [
    `Watch it: ${linkOf(t)}`,
    "",
    `Pins: ${t.pulls.map((p) => p.id).join(", ")}${sameWay(t, level) ? " (the known way)" : ""}`,
    `End: ${t.stars ? `got there, ${t.stars} of 3 stars` : why}`,
    `Tries: ${t.tries}, hints: ${t.hints}`,
  ].join("\n"),
});
