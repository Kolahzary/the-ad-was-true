// What the game says about a machine and about a lost fight. No page in here.
import { t } from "../../../shared/texts.ts";
import type { Device, Fight, Foe } from "./fight.ts";
import type { Level } from "./levels.ts";
import type { Board, Run } from "./rules.ts";
export const NAME: Record<Device, string> = { bow: "bow", hammer: "hammer", door: "door" };
/** What is wrong with the machine, "" if it runs. */
export const trouble = (b: Board, r: Run): string => {
  if (r.stuck.length) {
    const two = b.cranks.length > 1 && r.stuck.includes(0) && r.stuck.includes(1),
      belt = b.belts.some((l) =>
        l.every((at) => r.stuck.includes(b.cranks.length + b.rusty.findIndex((q) => q.at === at))),
      );
    return t(
      two
        ? "Stuck! The two of them turn against each other."
        : belt
          ? "Stuck! The belt turns both its wheels the same way, and your gears don't."
          : r.stuck.length === 3
            ? "Stuck! Three in a ring: each one wants to turn the other two."
            : "Stuck! {n} gears in a ring, and it doesn't work out.",
      { n: r.stuck.length },
    );
  }
  const h = r.heavy[0];
  if (h !== undefined)
    return t("The {thing} is too heavy. It needs {n}: a big gear on its axle.", {
      thing: t(NAME[b.ends[h].name]),
      n: `×${b.ends[h].heavy}`,
    });
  return "";
};
/** No ring turns. That nothing else does is said only where it is so. */
export const idle = (b: Board, r: Run, fight = true): string =>
  t(
    r.speed.slice(b.cranks.length).some((v) => v)
      ? "The gears have to reach the ring with the picture."
      : fight
        ? "The crank turns, and nothing else does."
        : "The crank turns, and nothing else does. The gears have to reach the ring with the picture.",
  );
/** In the fight, after the lever and after every change: what turns now, and that gears can be moved where that is needed. */
export const running = (l: Pick<Level, "then">, b: Board, r: Run): string => {
  const no = trouble(b, r);
  if (no) return no;
  const move = l.then ? ` ${t("You can still move gears.")}` : "",
    wrong = b.ends.findIndex((e, i) => r.ends[i] === "wrong" && e.name === "bow"),
    still = r.ends.indexOf("still");
  if (r.drive.every((v) => !v) && wrong < 0) return `${idle(b, r)}${move}`;
  if (still >= 0)
    return `${t("It runs! But nothing moves the {thing}.", { thing: t(NAME[b.ends[still].name]) })}${move}`;
  if (wrong >= 0) return `${t("It runs! But the bow turns the wrong way.")}${move}`;
  return t(l.then ? "It runs! And you can still move gears." : "It runs!");
};
/** Why they got through, for the card after a lost fight. */
export const whyLost = (b: Board, r: Run, f: Pick<Fight, "why" | "all">): string => {
  if (f.why === "farmer")
    return t("The farmers stood in front of a shut door until the horde was there. It has to go up, and soon enough.");
  if (f.why === "in")
    return t("The door stood open, and in they went. It has to go down again, or nobody may get that far.");
  if (trouble(b, r)) return t("The machine stood still in the end.");
  const at = f.all.filter((w) => w.gone < 0 && w.kind !== "farmer").sort((p, q) => p.x - q.x)[0],
    /* nobody asks about arrows where there is no bow */
    bow = b.ends.some((e) => e.name === "bow"),
    hammer = b.ends.some((e) => e.name === "hammer"),
    kills: Record<Foe, string> = {
      runner: t("The runners were too many for it. Something has to be quicker: a small gear on the axle."),
      raider: t("The raiders were too many for it. The bow has to be wound, and quickly enough."),
      shield: t(
        bow
          ? "Arrows bounce off the shields. They need the hammer with {n}, so a big gear on its axle."
          : "The shields were too strong for it. They need the hammer with {n}, so a big gear on its axle.",
        { n: "×3" },
      ),
      giant: t(
        !hammer
          ? "A giant takes twelve arrows, and there are more of them. The bow has to be quicker."
          : bow
            ? "A giant needs a blow of {n}, or twelve arrows."
            : "A giant needs a blow of {n}.",
        { n: "×9" },
      ),
      farmer: "",
    };
  return at ? kills[at.kind] : "";
};
const IN = [
  "",
  "The farmer is inside.",
  "Both farmers are inside.",
  "All three farmers are inside.",
  "All four farmers are inside.",
];
/** On the card after a win: who got in, "" where nobody wanted to. */
export const farmersIn = (l: Pick<Level, "foes">): string => {
  const n = l.foes.filter((q) => q[0] === "farmer").length;
  return IN[n] ? t(IN[n]) : "";
};
/** When nobody is left but the farmers, and the door doesn't move: what they wait for. */
export const waiting = (b: Board, r: Run, f: Pick<Fight, "all" | "at">): string => {
  const door = b.ends.findIndex((e) => e.name === "door"),
    left = f.all.filter((w) => w.gone < 0);
  return door >= 0 &&
    left.length &&
    left.every((w) => w.kind === "farmer" && w.x < 2) &&
    f.at[door] < 0.6 &&
    r.drive[door] <= 0
    ? t("Only the farmers are left, and they stand in front of a shut door. It has to go up.")
    : "";
};
