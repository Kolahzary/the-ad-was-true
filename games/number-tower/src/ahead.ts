// Looks ahead from any position, for the hint button: the best final number still possible, and the room to enter next.
import {
  MOVE,
  WIN,
  enter,
  execute,
  options,
  out,
  startState,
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
/** After these rooms he can't win any more: so many of them he has to take back until he can. 0 if he still can. */
export const tooLate = (level: TowerLevel, rooms: number[]) => {
  /* the tower before each room. Once it is lost it stays lost, so the middle says on which side to look on */
  const before = [startState(level)];
  for (const i of rooms) {
    const r = enter(level, before[before.length - 1], i, false);
    if (r.result !== "move") break;
    before.push(r.state);
  }
  let good = -1,
    bad = before.length;
  for (let k = bad - 1; bad - good > 1; k = (good + bad) >> 1)
    if (ahead(level, before[k]).best >= 0) good = k;
    else bad = k;
  return rooms.length - Math.max(0, good);
};
