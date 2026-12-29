// A house in one short line, so that hundreds of them fit into the page.
import type { Plan, Tool } from "./rules.ts";
const LETTER: Record<string, Tool> = { b: "bucket", w: "wrench", l: "blanket", h: "hammer", p: "pliers", d: "bone" };
/** One letter for a room: every two things that can be there together have a bit each. */
const BITS = ["hole", "leak", "pipe", "drain", "candle", "smoke", "window", "snow"] as const;
export const pack = (p: Plan) => {
  const n = p.w * p.h,
    room = (r: number) => {
      const v =
        BITS.reduce((a, k, i) => a + (p[k][r] ? 1 << i : 0), 0) * 3 + (p.live[r] === "hot" ? 2 : p.live[r] ? 1 : 0);
      return `${v.toString(36).padStart(2, "0")}${p.fire[r] || (p.water[r] ? 4 + p.water[r] : 0)}`;
    };
  return [
    `${p.w}${p.tools
      .map((t) => {
        const k = Object.keys(LETTER).find((l) => LETTER[l] === t.kind)!;
        return t.full ? k.toUpperCase() : k;
      })
      .join("")}`,
    Array.from({ length: n }, (_, r) => room(r)).join(""),
    [p.baby, p.dog, p.cat, ...(p.piano < 0 ? [] : [p.piano])].map((r) => (r < 0 ? "-" : r.toString(36))).join(""),
    p.neighbour.map((v) => v.room.toString(36) + v.at).join(""),
  ].join(".");
};
export const unpack = (code: string, id: string, name: string): Plan => {
  const [a, rooms, who, nb] = code.split("."),
    n = rooms.length / 3,
    v = Array.from({ length: n }, (_, r) => parseInt(rooms.slice(r * 3, r * 3 + 2), 36)),
    f = Array.from({ length: n }, (_, r) => +rooms[r * 3 + 2]),
    bit = (k: (typeof BITS)[number]) => v.map((x) => !!((Math.floor(x / 3) >> BITS.indexOf(k)) & 1)),
    whom = [...who].map((c) => (c === "-" ? -1 : parseInt(c, 36)));
  return {
    id,
    name,
    w: +a[0],
    h: n / +a[0],
    hole: bit("hole"),
    leak: bit("leak"),
    pipe: bit("pipe"),
    drain: bit("drain"),
    candle: bit("candle"),
    smoke: bit("smoke"),
    window: bit("window"),
    snow: bit("snow"),
    live: v.map((x) => (["", "on", "hot"] as const)[x % 3]),
    fire: f.map((x) => (x < 5 ? x : 0)),
    water: f.map((x) => (x > 4 ? x - 4 : 0)),
    baby: whom[0],
    dog: whom[1],
    cat: whom[2],
    piano: whom[3] ?? -1,
    neighbour: Array.from({ length: nb.length / 2 }, (_, i) => ({ room: parseInt(nb[i * 2], 36), at: +nb[i * 2 + 1] })),
    tools: [...a.slice(1)].map((c) => ({
      kind: LETTER[c.toLowerCase()],
      uses: 1,
      ...(c.toLowerCase() === "b" ? { full: c === "B" } : {}),
    })),
  };
};
/** The same house in a mirror. */
export const mirror = (p: Plan): Plan => {
  const m = (r: number) => (r < 0 ? r : Math.floor(r / p.w) * p.w + p.w - 1 - (r % p.w)),
    q = structuredClone(p);
  for (const k of [...BITS, "live", "fire", "water"] as const) (q[k] as unknown[]) = p[k].map((_, r) => p[k][m(r)]);
  return {
    ...q,
    baby: m(p.baby),
    dog: m(p.dog),
    cat: m(p.cat),
    piano: m(p.piano),
    neighbour: p.neighbour.map((v) => ({ ...v, room: m(v.room) })),
  };
};
