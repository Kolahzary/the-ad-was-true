// The fake ad: the real rules, a wall that is nearly gone, and a player who does what they always do in ads.
import { t } from "../../../shared/texts";
import { Siege } from "./rules";
import { adLevel } from "./levels";
export const adGame = () => {
  const g = new Siege(adLevel, 3);
  g.wall = 30;
  for (let i = 0; i < 40; i++) g.step();
  for (const s of g.stones) {
    s.y = s.py = 7.9;
    s.hp = s.max = 5000;
  }
  for (const f of g.foes) f.y = f.py = f.lane === 1 ? Math.min(f.y, 9.1) : f.y;
  g.events.length = 0;
  return g;
};
/** What the hand does at t seconds: where it is (x, y on the field), and whether it taps. He never buys. */
export const adHand = (g: Siege, s = g.t): { x: number; y: number; tap: boolean } => {
  const at = (x: number, y: number, on = false) => ({ x, y, tap: on });
  const stone = g.stones[0]?.y ?? 5;
  if (s < 1) return at(2 - s, 1);
  if (s < 4.2) return at(0, stone, (s * 2.2) % 1 < 0.3);
  if (s < 6) return at(1.4 * Math.sin(s * 5), -2.1);
  if (s < 7.6) return at(0, stone, (s * 3) % 1 < 0.3);
  if (s < 9.6) return at(-1.6 + 0.3 * Math.sin(s * 9), -2.1, (s * 4) % 1 < 0.3);
  return at(1.6, -3 + Math.sin(s * 14) * 0.4, (s * 5) % 1 < 0.4);
};
export const adStep = (g: Siege) => {
  const h = adHand(g),
    was = adHand(g, Math.max(0, g.t - 1 / 60));
  if (h.tap && !was.tap && h.y > 0) g.point(h.x, h.y);
  g.step();
};
export const adText = (g: Siege) =>
  t(
    g.outcome
      ? "99% fail here"
      : g.t < 2.6
        ? "Only 1% can save the king"
        : g.t < 4.4
          ? "Not the stone!"
          : g.t < 6.2
            ? "You have the coins…"
            : g.t < 7.8
              ? "Buy something!"
              : g.t < 9.8
                ? "The square! THE SQUARE!"
                : "Nooooo",
  );
