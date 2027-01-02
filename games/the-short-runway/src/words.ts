// Why it went wrong, in a sentence or two. Only what the flight itself shows.
import { t } from "../../../shared/texts.ts";
import { edge, groundAt, HARD, LONG, STALL, swing, tank, type Flight, type Plane } from "./rules.ts";
export const TITLE: Record<string, string> = {
  hit: "That was solid",
  water: "Wet feet",
  nose: "Nose first",
  past: "Into the hay",
  bump: "Too hard",
  storm: "Into the thunder",
  geese: "Honk!",
  gone: "And away",
  forgot: "And the post?",
};
const PAST =
  "You are past the strip, and the sack is still standing there. Go down earlier, touch down where the strip begins, and stop.";
/** How far before a runway is still shortly before it. */
const NEAR = 100;
/** The runway it came down before: on flat ground, no harder than wheels can take, with nothing but that ground ahead. Who is in the
    barn or the tunnel already has nothing more in the way. */
export const early = (p: Plane, f: Flight) =>
  p.on < 0 &&
  (p.over === "hit" || p.over === "nose") &&
  !p.stalled &&
  p.h < groundAt(f.land, p.x + LONG * 0.6) &&
  -p.v * Math.sin(p.a) <= HARD
    ? f.runways.find(
        (r, i) =>
          !r.sway &&
          !p.had[i] &&
          p.x < r.from &&
          r.from - p.x < NEAR &&
          /* not up against the rock that the runway lies on */
          p.h > r.h - 14 &&
          [[p.x, groundAt(f.land, p.x)], ...f.land].every(([x, h]) => x < p.x || x > r.from || Math.abs(h - r.h) < 3) &&
          ![
            ...(f.blocks ?? []),
            ...(f.rocks ?? []).map(({ low }) => ({ from: low[0][0], to: low[low.length - 1][0] })),
          ].some((b) => b.from > p.x && b.from < r.from),
      )
    : undefined;
/** Whether it came down on flat ground, with nothing that it flew into: no slope, no wall and no rock right ahead. */
export const field = (p: Plane, f: Flight) =>
  p.on < 0 &&
  p.over === "hit" &&
  p.h < groundAt(f.land, p.x + LONG * 0.6) &&
  Math.abs(groundAt(f.land, p.x + LONG) - groundAt(f.land, p.x)) < 3 &&
  ![...(f.blocks ?? []), ...(f.rocks ?? []).map(({ low }) => ({ from: low[0][0], to: low[low.length - 1][0] }))].some(
    (b) => b.from > p.x - LONG && b.from < p.x + LONG * 1.5,
  );
/** Whether it came down, or up against something, behind the last runway. */
export const beyond = (p: Plane, f: Flight) =>
  p.on < 0 && f.runways.every((r) => p.x + LONG > r.to + swing(r.sway, p.t));
/** The strip it flew over although the post still waits there, wherever it came down behind it. */
export const passed = (p: Plane, f: Flight) =>
  p.on < 0 && p.over !== "bump"
    ? f.runways.find((r, i) => r.stop !== undefined && !r.pump && !p.had[i] && p.x + LONG > r.to + swing(r.sway, p.t))
    : undefined;
/** Up against a bridge that opens and shuts. */
const bridge = (p: Plane, f: Flight) =>
  p.over === "hit" && !!f.blocks?.some((b) => b.sway && Math.abs(p.x - (b.from + b.to) / 2) < 60);
/** Down on a meadow, as gently as on a runway, and there is still one ahead. */
const meadow = (p: Plane, f: Flight) =>
  field(p, f) && !bridge(p, f) && !p.stalled && -p.v * Math.sin(p.a) <= HARD && !beyond(p, f) && !passed(p, f);
/** What the card is called. A stop has no hay at its end. */
export const title = (p: Plane, f: Flight) =>
  p.over === "past" && f.runways[p.on]?.stop !== undefined
    ? t("Over the end")
    : early(p, f) || meadow(p, f)
      ? t("Too early")
      : /* fast down, but on the screen it looks nearly flat */
        t(TITLE[p.over === "nose" && p.a > -0.35 ? "hit" : p.over!]);
export const whyLost = (p: Plane, f: Flight): string => {
  const strip = passed(p, f);
  if (strip)
    return t(
      p.touch && p.touch.x > strip.from - 60
        ? "The wheels touched the strip, but you hopped over its end, and the sack is still standing there. Touch down earlier, and hold for a moment just before the ground."
        : PAST,
    );
  if (beyond(p, f) && p.over !== "gone") {
    const last = Math.max(...f.runways.map((r) => r.from));
    return t(
      p.touch && p.touch.x > last - 60
        ? "The wheels touched the runway, but you hopped over its end. Touch down earlier, and hold for a moment just before the ground."
        : "The runway was already behind you: you came too high, or too late. Let go earlier, and be low before it begins.",
    );
  }
  const slow = p.v < STALL * 1.3,
    dry = tank(f) > 0 && p.petrol <= 0,
    soon = early(p, f);
  if (soon)
    return t(
      dry
        ? "The petrol was gone. Without it, only a shallow way down goes far."
        : soon.stop === undefined
          ? "You came down before the runway. It begins at the orange flag. Stay up a little longer."
          : "You came down before the strip. It begins at the yellow flag. Stay up a little longer.",
    );
  const r = p.on >= 0 ? f.runways[p.on] : null,
    /* just off a stop, over flat ground, and down on it: not up against a bridge */
    left =
      p.on < 0 &&
      p.h < groundAt(f.land, p.x + LONG * 0.6) &&
      (p.over === "hit" || p.over === "nose") &&
      f.runways.some(
        (q, i) =>
          p.had[i] && !edge(f, q) && p.x > q.from && p.x < q.to + 450 && groundAt(f.land, p.x + LONG) < q.h + 12,
      );
  if (p.over === "forgot") return t(PAST);
  if (p.over === "past" && r!.stop !== undefined && p.had[p.on])
    return t(
      "The strip ended before the plane was fast enough to fly. Stop earlier: what is left of the strip is your run-up.",
    );
  if (left && !dry)
    return t(
      p.stalled
        ? "Too steep after the start: below {stall} the nose falls by itself. Let go for a moment once the wheels are off, then climb gently."
        : "Down again right after the start. Short touches keep the plane up until there is some room under the wheels.",
      { stall: STALL },
    );
  switch (p.over) {
    case "past": {
      const late = p.touch!.in > (r!.to - r!.from) * 0.3;
      return t(
        p.touch!.v > 118
          ? "You touched down at {v}. That needs a longer runway than this one. Come down earlier, and fly the last bit low and flat."
          : late
            ? "{v} was slow enough, but you touched down late: a good part of the runway was already behind you."
            : "You touched down at {v}, and there was a little too little runway for it. Flat over the ground the plane gets slower.",
        { v: Math.round(p.touch!.v) },
      );
    }
    case "bump":
      return t("The wheels came down too hard. Hold for a moment just before the ground.");
    case "storm":
      return t("The cloud is lower than it looks. Go down before it begins.");
    case "geese":
      return t("You flew into the geese. They are fine, and very angry.");
    case "gone":
      return t(
        "You flew over the runway and on. Let go earlier, and be low before it begins. The hens are still waving.",
      );
    case "water":
      return t(
        p.stalled || slow
          ? "Too slow: below {stall} the nose falls by itself."
          : dry
            ? "The petrol was gone before the runway came."
            : p.touch
              ? "The ship was somewhere else when you got there."
              : "Too low over the water. Coming up again takes longer than you think.",
        { stall: STALL },
      );
    default:
      if (bridge(p, f))
        return t("The bridge was in the way just then. Low and fast is earlier, high and slow is later.");
      return t(
        p.stalled
          ? "Too slow: below {stall} the nose falls by itself, and then nothing helps but height."
          : p.over === "nose"
            ? dry
              ? "The petrol was gone. Without it, only a shallow way down goes far."
              : "Too steep, too low. A fast plane needs room to come up again."
            : field(p, f)
              ? dry
                ? "The petrol was gone. Without it, only a shallow way down goes far."
                : "You came down where there is no runway. Stay up a little longer."
              : dry
                ? "The petrol was gone, and what was in the way was higher than you."
                : "There was something in the way. The map shows what comes next.",
        { stall: STALL },
      );
  }
};
export const RULES = (f: Flight) =>
  `<ul>${[
    t("Hold: the nose goes up. Let go: it sinks."),
    t("Steep down makes fast, up makes slow. Below {stall} the nose falls by itself.", { stall: STALL }),
    f.runways.some((r) => r.stop !== undefined)
      ? t("At a stop on the way: stand still, then hold again to start.")
      : "",
    t(
      f.petrol
        ? "Petrol is only used while you climb or fly level."
        : tank(f)
          ? "The tank is empty until you have stopped. You can still pull the nose up."
          : "The tank is empty. You can still pull the nose up.",
    ),
    t("Stars: for landing, for all the rings, and for stopping before the white line."),
  ]
    .filter(Boolean)
    .map((l) => `<li>${l}</li>`)
    .join("")}</ul>`;
