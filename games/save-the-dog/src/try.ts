// One try at a level, written as a link that plays it again: every line, at which step of the physics it was let go, and how it ended.
// Nobody but the player sends it anywhere. No page needed, so the tests use it too, and the Worker that takes tries (tries/worker.ts).
import { STEP } from "../../../vendor/actual-gameplay/sim/sk";
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";
import type { Level, Line, Sim } from "./rules";

export interface Try {
  level: string;
  lines: Line[];
  /** The step at which it was decided. */
  end: number;
  /** 0 if it was lost. */
  stars: number;
  tries: number;
  /** Whether the green line was on the page. */
  hint: boolean;
  /** The player says that it was too easy a way. */
  cheap: boolean;
  /** Made with these rules and this level, see build.mjs. With others it may end differently. */
  rules: string;
}
const PAGE = "https://kolahzary.github.io/the-ad-was-true/save-the-dog/",
  /** More than all the ink of a level can hold. */
  POINTS = 400;

/** How many steps the physics has done. */
export const stepOf = (sim: Sim) => Math.round(sim.elapsed / STEP);

const whole = (n: number) => Math.round(n * 100);
/** The try itself: what is sent, and what stands after # in its link. A line is its step, and then x and y in hundredths. */
export const packed = (t: Try) =>
  `dog=${t.level}&lines=${t.lines.map((l) => [l.at, ...l.points.flatMap((p) => [whole(p.x), whole(p.y)])].join(".")).join("_")}&end=${t.end}&stars=${t.stars}&tries=${t.tries}&hint=${+t.hint}&cheap=${+t.cheap}&rules=${t.rules}`;
export const linkOf = (t: Try) => `${PAGE}#${packed(t)}`;

/** The try in the part of a link after #, or null. Anybody can write such a link, so nothing in it is taken on trust. */
export const readTry = (hash: string, levels: Record<string, unknown>): Try | null => {
  const q = new URLSearchParams(hash.replace(/^#/, "")),
    level = q.get("dog") ?? "",
    num = (v: string | null, most: number) => (/^\d{1,8}$/.test(v ?? "") && +v! <= most ? +v! : NaN);
  if (!Object.keys(levels).includes(level)) return null;
  const lines = (q.get("lines") ?? "").split("_").map((l) => {
    const [at, ...rest] = l.split("."),
      points: Vec[] = [];
    for (let i = 0; i < rest.length; i += 2)
      points.push({ x: num(rest[i], 40200) / 100, y: num(rest[i + 1] ?? null, 90000) / 100 });
    return { at: num(at, 99999999), points };
  });
  const t = {
    level,
    lines,
    end: num(q.get("end"), 99999999),
    stars: num(q.get("stars"), 3),
    tries: num(q.get("tries"), 9999),
    hint: q.get("hint") === "1",
    cheap: q.get("cheap") === "1",
    rules: q.get("rules") ?? "",
  };
  const ok =
    lines.every(
      (l, i) => l.at >= (lines[i - 1]?.at ?? 0) && l.points.length > 0 && l.points.every((p) => p.x >= 0 && p.y >= 0),
    ) &&
    /* time only starts with the first line */
    lines[0].at === 0 &&
    lines.reduce((a, l) => a + l.points.length, 0) <= POINTS &&
    t.end >= lines[lines.length - 1].at &&
    [t.stars, t.tries].every((n) => n >= 0) &&
    /^[0-9a-f]{7}$/.test(t.rules);
  return ok ? t : null;
};

/** Draws what is due before the next step. */
export const follower = (sim: Sim, t: Try) => {
  let next = 0;
  return () => {
    while (t.lines[next]?.at === stepOf(sim)) sim.commit(t.lines[next++].points);
  };
};

/** The same for people: a title and a text. name: as the game shows it. why: how it was lost. */
export const wordsOf = (t: Try, level: Level, name: string, ink: number, why: string) => ({
  title: `Save the dog ${name}: ${t.stars ? "how I saved him" : "I'm stuck"}`,
  text: [
    `End: ${t.stars ? `safe, ${t.stars} of 3 stars` : why}`,
    `Lines: ${t.lines.length}, ink: ${Math.round(ink)} of ${level.inkBudget}`,
    `Tries: ${t.tries}, hint: ${t.hint ? "yes" : "no"}`,
    ...(t.cheap ? ["It felt like cheating"] : []),
    "",
    `Watch it: ${linkOf(t)}`,
  ].join("\n"),
});
