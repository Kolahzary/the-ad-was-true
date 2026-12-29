// How the fields were found: meadows between hedges, gates, and somebody in most of them. The page doesn't need it,
// the test does. The fields themselves are in fields.ts, because sort() with chance in it differs between browsers.
import { H, solve, W, type Field, type Found, type Gate } from "./rules.ts";
export const random = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export interface Plan {
  rooms: number;
  gates: number;
  falls?: number;
  foxes?: number;
  hens?: number;
  dogs?: number;
  bones?: number;
  ram?: boolean;
  black?: boolean;
  clover: number;
}
export const make = (seed: number, plan: Plan): Field | null => {
  const r = random(seed),
    int = (n: number) => Math.floor(r() * n);
  /* cut the land into meadows, the biggest first */
  const l = [{ x: 0, y: 0, w: W, h: H }];
  while (l.length < plan.rooms) {
    l.sort((a, b) => b.w * b.h - a.w * a.h + (r() - 0.5) * 6);
    const a = l.shift()!,
      tall = a.h > a.w || (a.h === a.w && r() < 0.5),
      n = tall ? a.h : a.w;
    if (n < 4) return null;
    const c = 2 + int(n - 3);
    if (tall) l.push({ ...a, h: c }, { ...a, y: a.y + c, h: a.h - c });
    else l.push({ ...a, w: c }, { ...a, x: a.x + c, w: a.w - c });
  }
  const land = Array(W * H).fill(0);
  l.forEach((a, i) => {
    for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) land[y * W + x] = i;
  });
  /* where two meadows meet */
  const meet = new Map<string, [number, number, 0 | 1][]>();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (const d of [0, 1] as const) {
        const u = d ? x : x + 1,
          v = d ? y + 1 : y;
        if (u >= W || v >= H) continue;
        const a = land[y * W + x],
          b = land[v * W + u];
        if (a !== b) {
          const k = `${Math.min(a, b)},${Math.max(a, b)}`;
          meet.set(k, [...(meet.get(k) ?? []), [x, y, d]]);
        }
      }
  const pairs = [...meet.keys()].map((k) => ({ k, o: r() })).sort((a, b) => a.o - b.o),
    root = l.map((_, i) => i),
    find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i]))),
    use: string[] = [];
  for (const { k } of pairs) {
    const [a, b] = k.split(",").map(Number);
    if (find(a) !== find(b)) ((root[find(a)] = find(b)), use.push(k));
  }
  for (const { k } of pairs) if (use.length < plan.gates + (plan.ram ? 1 : 0) && !use.includes(k)) use.push(k);
  const total = plan.gates + (plan.ram ? 1 : 0);
  if (use.length !== total) return null;
  const gates: Gate[] = use.map((k) => {
    const o = meet.get(k)!,
      q = o.length > 2 ? o.slice(1, -1) : o,
      [x, y, d] = q[int(q.length)];
    return { x, y, d, kind: "g" as const };
  });
  for (let i = 0; i < gates.length; i++)
    for (let j = 0; j < i; j++)
      if (
        Math.hypot(
          gates[i].x + (gates[i].d ? 0.5 : 1) - gates[j].x - (gates[j].d ? 0.5 : 1),
          gates[i].y + (gates[i].d ? 1 : 0.5) - gates[j].y - (gates[j].d ? 1 : 0.5),
        ) < 1.4
      )
        return null;
  if (plan.ram) gates[gates.length - 1].kind = "w";
  for (let i = 0; i < (plan.falls ?? 0); i++) gates[i].kind = "f";
  gates.sort((a, b) => a.y * 20 + a.x + (a.d ? 10 : 0) - b.y * 20 - b.x - (b.d ? 10 : 0));
  const barn = (H - 1) * W + 1 + int(W - 2),
    left = l.map((_, i) => i).filter((i) => i !== land[barn]),
    room = () => (left.length ? left.splice(int(left.length), 1)[0] : -1),
    taken = new Set<number>([barn]),
    spot = (i: number) => {
      const a = l[i],
        o: number[] = [];
      for (let y = a.y; y < a.y + a.h; y++)
        for (let x = a.x; x < a.x + a.w; x++) if (!taken.has(y * W + x)) o.push(y * W + x);
      /* rather in the middle than in a corner */
      o.sort(
        (p, q) =>
          Math.hypot((p % W) + 0.5 - a.x - a.w / 2, Math.floor(p / W) + 0.5 - a.y - a.h / 2) -
          Math.hypot((q % W) + 0.5 - a.x - a.w / 2, Math.floor(q / W) + 0.5 - a.y - a.h / 2),
      );
      const t = o[int(Math.min(o.length, 3))];
      for (const n of [t, t + 1, t - 1]) taken.add(n);
      return t;
    };
  const f: Field = {
    land: land.map((i) => String.fromCharCode(97 + i)).join(""),
    gates,
    barn,
    sheep: 0,
    foxes: [],
    hens: [],
    dogs: [],
    bones: [],
    clover: [],
  };
  /* the herd rather far from the barn */
  const top = left.sort((a, b) => l[a].y - l[b].y || a - b)[int(Math.min(3, left.length))];
  left.splice(left.indexOf(top), 1);
  f.sheep = spot(top);
  for (let i = 0; i < (plan.foxes ?? 0); i++) {
    const q = room();
    if (q < 0) return null;
    f.foxes.push(spot(q));
  }
  if (plan.black) {
    const q = room();
    if (q < 0) return null;
    f.black = spot(q);
  }
  for (const [n, to] of [
    [plan.dogs ?? 0, f.dogs],
    [plan.hens ?? 0, f.hens],
    [plan.bones ?? 0, f.bones],
  ] as const)
    for (let i = 0; i < n; i++) {
      const q = room();
      if (q < 0) return null;
      to.push(spot(q));
    }
  if (plan.ram) {
    const w = gates.find((g) => g.kind === "w")!,
      t = w.y * W + w.x,
      sides = [land[t], land[w.d ? t + W : t + 1]],
      q = left.filter((i) => !sides.includes(i));
    if (!q.length) return null;
    const i = q[int(q.length)];
    left.splice(left.indexOf(i), 1);
    f.ram = spot(i);
  }
  /* clover where nobody lives, each patch greener than the others */
  const green = [1, 2, 3, 4].slice(0, plan.clover);
  for (let i = green.length; i-- > 1;) {
    const j = int(i + 1);
    [green[i], green[j]] = [green[j], green[i]];
  }
  const start = plan.black ? 1 : 0;
  if (plan.black) f.clover.push([f.black!, 3]);
  /* never next to the barn: there nobody would look at it */
  const free = [...left];
  for (let i = start; i < plan.clover; i++) {
    if (!free.length) return null;
    const q = free.splice(int(free.length), 1)[0];
    f.clover.push([spot(q), plan.black ? [0, 1, 2, 4][i] : green[i]]);
  }
  return f;
};
const without = (f: Field, change: Partial<Field>) => solve({ ...f, ...change });
/** Is this one worth playing? Everything in it has to matter. */
export const judge = (f: Field, luck: number, long: number): Found | null => {
  const s = solve(f);
  if (!s.best) return null;
  if (s.best.length < long) return null;
  if (s.luck > luck) return null;
  if (s.states > 2500) return null;
  const same = (q: Found) => !!q.best && Math.abs(q.luck - s.luck) < 0.02 && q.best.length === s.best!.length;
  for (const k of ["foxes", "hens", "dogs", "bones"] as const)
    for (let i = 0; i < f[k].length; i++) if (same(without(f, { [k]: f[k].filter((_, j) => j !== i) }))) return null;
  if (f.ram !== undefined && same(without(f, { ram: undefined }))) return null;
  if (
    f.gates.some((g) => g.kind === "f") &&
    same(without(f, { gates: f.gates.map((g) => (g.kind === "f" ? { ...g, kind: "g" } : g)) }))
  )
    return null;
  for (const k of ["p", "q"])
    if (
      f.gates.some((g) => g.kind === k) &&
      same(without(f, { gates: f.gates.map((g) => (g.kind === k ? { ...g, kind: "g" } : g)) }))
    )
      return null;
  /* the greenest patches may lie, but the grass has to matter somewhere */
  if (f.clover.length > 1 && same(without(f, { clover: f.clover.filter((q) => q[0] === f.black) }))) return null;
  return solve(f, 4000, true).close ? null : s;
};
export const PLANS: Record<string, { plan: Plan; luck: number; long: number }[]> = {
  a: [
    { plan: { rooms: 5, gates: 5, foxes: 1, clover: 0 }, luck: 0.6, long: 2 },
    { plan: { rooms: 6, gates: 6, foxes: 1, clover: 1 }, luck: 0.4, long: 3 },
  ],
  b: [
    { plan: { rooms: 6, gates: 5, foxes: 1, hens: 1, clover: 1 }, luck: 0.4, long: 3 },
    { plan: { rooms: 7, gates: 7, foxes: 1, hens: 1, clover: 1 }, luck: 0.3, long: 4 },
    { plan: { rooms: 8, gates: 8, foxes: 2, hens: 1, clover: 2 }, luck: 0.15, long: 5 },
  ],
  c: [
    { plan: { rooms: 6, gates: 5, foxes: 1, dogs: 1, clover: 1 }, luck: 0.4, long: 3 },
    { plan: { rooms: 7, gates: 7, foxes: 1, dogs: 1, bones: 1, clover: 1 }, luck: 0.3, long: 4 },
    { plan: { rooms: 9, gates: 8, foxes: 2, dogs: 1, hens: 1, clover: 2 }, luck: 0.12, long: 5 },
  ],
  d: [
    { plan: { rooms: 7, gates: 5, foxes: 1, ram: true, clover: 1 }, luck: 0.4, long: 3 },
    { plan: { rooms: 8, gates: 7, foxes: 1, ram: true, hens: 1, clover: 1 }, luck: 0.25, long: 4 },
    { plan: { rooms: 9, gates: 8, foxes: 2, ram: true, dogs: 1, clover: 2 }, luck: 0.12, long: 5 },
  ],
  e: [
    { plan: { rooms: 6, gates: 5, falls: 1, foxes: 1, clover: 2 }, luck: 0.3, long: 3 },
    { plan: { rooms: 7, gates: 7, falls: 2, foxes: 1, hens: 1, clover: 2 }, luck: 0.2, long: 4 },
    { plan: { rooms: 8, gates: 8, falls: 3, foxes: 2, dogs: 1, clover: 2 }, luck: 0.1, long: 5 },
  ],
  f: [
    { plan: { rooms: 7, gates: 6, foxes: 1, black: true, clover: 2 }, luck: 0.3, long: 3 },
    { plan: { rooms: 8, gates: 7, falls: 1, foxes: 1, hens: 1, black: true, clover: 2 }, luck: 0.15, long: 5 },
    { plan: { rooms: 9, gates: 8, falls: 1, foxes: 2, dogs: 1, black: true, clover: 2 }, luck: 0.1, long: 5 },
  ],
};
