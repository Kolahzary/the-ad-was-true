// Looks ahead from any position, for the hint button: the best final number still possible, and the room to enter next.
import {
  MOVE,
  WIN,
  execute,
  options,
  out,
  toppled,
  type TowerLevel,
  type TowerState,
} from "../../../vendor/actual-gameplay/sim/tower";

export const ahead = (level: TowerLevel, from: TowerState): { best: number; next: number } => {
  const seen = new Map<string, { best: number; next: number }>();
  const look = (s: TowerState): { best: number; next: number } => {
    const id = s.mask + ":" + s.power + (level.falls ? ":" + s.keys + ":" + s.turn : ""),
      known = seen.get(id);
    if (known) return known;
    let best = -1,
      next = -1;
    for (const room of options(level, s)) {
      const r = execute(level, s.power, s.keys, s.turn, room),
        power = out.power,
        keys = out.keys;
      const end =
        r === WIN
          ? power
          : r === MOVE
            ? look({ power, keys, mask: toppled(level, s.mask | (1 << room)), turn: s.turn + 1 }).best
            : -1;
      if (end > best) {
        best = end;
        next = room;
      }
    }
    const v = { best, next };
    seen.set(id, v);
    return v;
  };
  return look(from);
};
