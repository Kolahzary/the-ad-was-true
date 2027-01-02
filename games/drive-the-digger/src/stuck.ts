// Can the door still be reached? It counts more than anybody can ever get, so that it never says "no" too early.
import {
  AIR,
  around,
  BARREL,
  BLADE,
  BODY,
  DOOR,
  FILL,
  HOME,
  KIND,
  MOTOR,
  STONE,
  W,
  WATER,
  worth,
  type Mine,
  type State,
} from "./rules.ts";
/** Places for the middle of the digger, two in every cell. */
const WIDE = W * 2;
/** A little less than the body: whatever lies between two of the places, the digger isn't thought to be wider than it is. */
const SLIM = BODY - 0.36;
/** What a motor gets to, and every barrel that it reaches has gone off. */
const range = (m: Mine, s: State, motor: number) => {
  let cells = s.cells,
    at = ground(m, cells, motor);
  if (!cells.includes(BARREL)) return at.all;
  cells = cells.slice();
  for (let more = true; more; at = ground(m, cells, motor)) {
    more = false;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] !== BARREL || !(at.near(i) || s.fuses.some((q) => q.i === i))) continue;
      more = true;
      cells[i] = AIR;
      /* what is worth something is thought to be taken out before */
      around(m, i, (j) => {
        if (i < (m.h - 3) * W && j < (m.h - 3) * W && (cells[j] === STONE || KIND[cells[j]].hard > 1)) cells[j] = AIR;
      });
    }
    if (!more) break;
  }
  return at.all;
};
/** What a motor gets to, when time, lamp and bed don't matter: the door, and the worth of all that the blade can touch. */
const ground = (m: Mine, cells: Uint8Array, motor: number) => {
  const high = m.h * 2,
    shut = new Uint8Array(WIDE * high),
    been = new Uint8Array(WIDE * high),
    stops = (k: number) => k !== WATER && (k === STONE || KIND[k].hard > MOTOR[motor]);
  for (let i = 0; i < cells.length; i++) {
    if (!stops(cells[i])) continue;
    const x = (i % W) * 2 + 1,
      y = Math.floor(i / W) * 2 + 1;
    for (let b = Math.max(0, y - 4); b <= Math.min(high - 1, y + 4); b++)
      for (let a = Math.max(0, x - 4); a <= Math.min(WIDE - 1, x + 4); a++)
        if ((a - x) ** 2 + (b - y) ** 2 < (SLIM * 2) ** 2) shut[b * WIDE + a] = 1;
  }
  const list = [HOME[1] * 2 * WIDE + HOME[0] * 2],
    edge: number[] = [];
  been[list[0]] = 1;
  for (const i of list) {
    const x = i % WIDE,
      y = (i - x) / WIDE;
    let all = true;
    for (let b = y - 1; b <= y + 1; b++)
      for (let a = x - 1; a <= x + 1; a++) {
        const j = b * WIDE + a;
        if (a < SLIM * 2 || b < SLIM * 2 || a > WIDE - SLIM * 2 || b > high - SLIM * 2 || shut[j]) all = false;
        else if (!been[j]) {
          been[j] = 1;
          list.push(j);
        }
      }
    if (!all) edge.push(i);
  }
  const all = (blade: number) => {
    const far = Math.hypot(3, BLADE[blade] / 2) + 0.36,
      got = new Uint8Array(cells.length);
    for (const i of edge) {
      const x = (i % WIDE) / 2,
        y = Math.floor(i / WIDE) / 2;
      for (let b = Math.max(0, Math.floor(y - far)); b <= Math.min(m.h - 1, y + far); b++)
        for (let a = Math.max(0, Math.floor(x - far)); a <= Math.min(W - 1, x + far); a++)
          if ((a + 0.5 - x) ** 2 + (b + 0.5 - y) ** 2 < far * far) got[b * W + a] = 1;
    }
    let sum = 0,
      door = false;
    for (let i = 0; i < got.length; i++) {
      const k = cells[i];
      if (k === AIR || k === FILL) continue;
      if (!got[i] && !been[(Math.floor(i / W) * 2 + 1) * WIDE + (i % W) * 2 + 1]) continue;
      if (k === DOOR) door = true;
      else if (!stops(k)) sum += KIND[k].worth;
    }
    return { sum, door };
  };
  /* the blade gets to this cell */
  const near = (i: number) => {
    const x = (i % W) + 0.5,
      y = Math.floor(i / W) + 0.5;
    for (let b = -7; b <= 7; b++)
      for (let a = -7; a <= 7; a++) {
        const q = x * 2 + a,
          r = y * 2 + b;
        if (q >= 0 && q < WIDE && r >= 0 && r < high && been[r * WIDE + q] && a * a + b * b < 49) return true;
      }
    return false;
  };
  return { all, near };
};
/** Nothing that is left in the mine pays for the motor that the way to the door needs. */
export const stuck = (m: Mine, s: State) => {
  const has = s.money + worth(s);
  /* most of the time there is nothing to count */
  if (has >= (m.price.motor[s.have.motor] ?? 0)) return false;
  for (let motor = s.have.motor, paid = 0; ; paid += m.price.motor[motor++]) {
    const at = range(m, s, motor);
    /* a wider blade gets a little more, and costs something too */
    let most = 0;
    for (let blade = s.have.blade, wider = 0; blade < BLADE.length; wider += m.price.blade[blade++]) {
      const { sum, door } = at(blade),
        left = has + sum - paid - wider;
      if (left < 0) break;
      if (door) return false;
      most = Math.max(most, left);
    }
    if (motor === MOTOR.length - 1 || most < m.price.motor[motor]) return true;
  }
};
