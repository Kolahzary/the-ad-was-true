// What the card says in the morning, and after a night that was too cold.
import { t } from "../../../shared/texts";
import type { Town } from "./rules";
/** Who made it, who did not, and whom only the sun has saved. */
export const morning = (saved: number, lost: number, ice: number) =>
  (lost
    ? t(saved === 1 ? "{n} person made it. {lost} did not." : "{n} people made it. {lost} did not.", { n: saved, lost })
    : t("All {n} made it to the morning.", { n: saved })) +
  (!ice
    ? ""
    : ` ${
        ice === saved
          ? t("But they were solid ice, and the sun came just in time.")
          : t(
              ice === 1
                ? "But {n} of them was solid ice, and the sun came just in time."
                : "But {n} of them were solid ice, and the sun came just in time.",
              { n: ice },
            )
      }`);
/** Why it was lost: what really happened, and only what could still have been done. */
export const why = (g: Town) => {
  const L = g.level,
    dead = g.heat <= 0,
    fuel = g.stock.wood + g.stock.coal,
    far = g.lostFar,
    out = g.lostOut;
  if (dead && fuel > 0)
    return t(
      g.stock.coal
        ? "The fire went out with {n} wood and coal lying next to it. Tap Feed."
        : "The fire went out with {n} wood lying next to it. Tap Feed.",
      { n: fuel },
    );
  if (dead && !far)
    return t("The fire went out and there was nothing left to burn. Send more people out while it is calm.");
  if (far && far >= out && far >= g.lostHome)
    return t(
      L.walkers
        ? "They froze on their way to you. Light the small fire just before they get there, and keep three logs for it."
        : L.fires && L.guests && !L.strays
          ? "They froze at the gate. Light the small fire there first, then open."
          : L.fires
            ? "Nobody got to those in the snow in time. Tap them while it is calm. In a storm, light the small fire next to them."
            : "Nobody got to those in the snow in time. Tap them, and somebody goes, but not into a storm.",
    );
  if (out > g.lostHome)
    return t(
      L.fires && !L.storms.length
        ? "The way to the wood was too cold. Light the small fire there while they work."
        : (L.colder ?? 0) < 0
          ? "Most of them were caught outside. It was still too cold for the way. Send them when it is milder."
          : L.nobell
            ? "Most of them were caught outside. It was too cold for the way. Look at the line in the sky, and ring earlier."
            : "Most of them were caught outside. Ring the bell before the storm gets there.",
    );
  if (g.dry > 12)
    return t(
      L.nobell && L.storms.length
        ? "There was nothing left to burn. Whoever is called home for every little wind brings nothing back."
        : g.pads.some((p) => p.level > 0)
          ? "There was nothing left to burn. Keep some wood back for the fire before you build."
          : "There was nothing left to burn. Send more people out while it is calm.",
    );
  return t(
    g.pads.some((p) => p.kind === "house" && !p.level)
      ? "The warm circle was too small for everyone. Build houses, or feed the fire before the storm."
      : L.houses
        ? "The warm circle was too small for everyone. All houses stand, so feed the fire more often in the cold."
        : "The warm circle was too small for everyone. Feed the fire more often in the cold.",
  );
};
