// What the card says in the morning, and after a night that was too cold.
import type { Town } from "./rules";
export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
/** Who made it, who did not, and whom only the sun has saved. */
export const morning = (saved: number, lost: number, ice: number) =>
  (lost ? `${many(saved, "person", "people")} made it. ${lost} did not.` : `All ${saved} made it to the morning.`) +
  (!ice
    ? ""
    : ice === saved
      ? " But they were solid ice, and the sun came just in time."
      : ` But ${many(ice, "of them was", "of them were")} solid ice, and the sun came just in time.`);
/** Why it was lost: what really happened, and only what could still have been done. */
export const why = (g: Town) => {
  const L = g.level,
    dead = g.heat <= 0,
    fuel = g.stock.wood + g.stock.coal,
    far = g.lostFar,
    out = g.lostOut;
  if (dead && fuel > 0)
    return `The fire went out with ${fuel} ${g.stock.coal ? "wood and coal" : "wood"} lying next to it. Tap Feed.`;
  if (dead && !far)
    return "The fire went out and there was nothing left to burn. Send more people out while it is calm.";
  if (far && far >= out && far >= g.lostHome)
    return L.walkers
      ? "They froze on their way to you. Light the small fire just before they get there, and keep three logs for it."
      : L.fires && L.guests && !L.strays
        ? "They froze at the gate. Light the small fire there first, then open."
        : L.fires
          ? "Nobody got to those in the snow in time. Tap them while it is calm. In a storm, light the small fire next to them."
          : "Nobody got to those in the snow in time. Tap them, and somebody goes, but not into a storm.";
  if (out > g.lostHome)
    return L.fires && !L.storms.length
      ? "The way to the wood was too cold. Light the small fire there while they work."
      : (L.colder ?? 0) < 0
        ? "Most of them were caught outside. It was still too cold for the way. Send them when it is milder."
        : L.nobell
          ? "Most of them were caught outside. It was too cold for the way. Look at the line in the sky, and ring earlier."
          : "Most of them were caught outside. Ring the bell before the storm gets there.";
  if (g.dry > 12)
    return L.nobell && L.storms.length
      ? "There was nothing left to burn. Whoever is called home for every little wind brings nothing back."
      : g.pads.some((p) => p.level > 0)
        ? "There was nothing left to burn. Keep some wood back for the fire before you build."
        : "There was nothing left to burn. Send more people out while it is calm.";
  return g.pads.some((p) => p.kind === "house" && !p.level)
    ? "The warm circle was too small for everyone. Build houses, or feed the fire before the storm."
    : `The warm circle was too small for everyone. ${L.houses ? "All houses stand, so feed" : "Feed"} the fire more often in the cold.`;
};
