// A field as a short word: the meadows, the gates, and who stands where.
import { H, W, type Field, type Kind } from "./rules.ts";
const n2 = (n: number) => n.toString(36).padStart(2, "0"),
  many = (l: number[]) => l.map(n2).join(""),
  pairs = (t: string) => t.match(/../g)?.map((q) => parseInt(q, 36)) ?? [];
export const pack = (f: Field) => {
  const land = [...new Set(f.land)].map((c) => {
      const a = f.land.indexOf(c),
        b = f.land.lastIndexOf(c);
      return [a % W, Math.floor(a / W), (b % W) + 1, Math.floor(b / W) + 1].map((q) => q.toString(36)).join("");
    }),
    gates = f.gates.map((g) => n2(g.y * W + g.x) + (g.d ? g.kind.toUpperCase() : g.kind));
  return [
    land.join(""),
    gates.join(""),
    n2(f.barn) + n2(f.sheep),
    many(f.foxes),
    many(f.hens),
    many(f.dogs),
    many(f.bones),
    f.ram === undefined ? "" : n2(f.ram),
    f.black === undefined ? "" : n2(f.black),
    f.clover.map(([t, g]) => n2(t) + g).join(""),
  ].join(".");
};
export const unpack = (code: string): Field => {
  const [land, gates, at, foxes, hens, dogs, bones, ram, black, clover] = code.split("."),
    l = Array<string>(W * H).fill("a");
  (land.match(/..../g) ?? []).forEach((q, i) => {
    const [x, y, u, v] = [...q].map((c) => parseInt(c, 36));
    for (let b = y; b < v; b++) for (let a = x; a < u; a++) l[b * W + a] = String.fromCharCode(97 + i);
  });
  const [barn, sheep] = pairs(at);
  return {
    land: l.join(""),
    gates: (gates.match(/.../g) ?? []).map((q) => {
      const t = parseInt(q.slice(0, 2), 36);
      return { x: t % W, y: Math.floor(t / W), d: q[2] < "a" ? 1 : 0, kind: q[2].toLowerCase() as Kind };
    }),
    barn,
    sheep,
    foxes: pairs(foxes),
    hens: pairs(hens),
    dogs: pairs(dogs),
    bones: pairs(bones),
    ...(ram ? { ram: parseInt(ram, 36) } : {}),
    ...(black ? { black: parseInt(black, 36) } : {}),
    clover: (clover.match(/.../g) ?? []).map((q) => [parseInt(q.slice(0, 2), 36), +q[2]] as [number, number]),
  };
};
