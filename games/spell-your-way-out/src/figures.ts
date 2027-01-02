// How a thing sits on somebody's head or in their hands, and the small pictures of things.
import * as A from "./art.ts";
import type { Body, G } from "./art.ts";
import { film, THINGS } from "./things.ts";
import type { Stage } from "./stage.ts";
/** Things that stand on their feet are held a bit lower. */
const stands = (w: string) => ["beast", "big"].includes(THINGS[w].kind) || film(w) === "FEET";
export const thing = (g: G, w: string, x: number, y: number, t: number, s = 1, rot = 0, flip = false) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(flip ? -s : s, s);
  THINGS[w].draw(g, t);
  g.restore();
};
/** From the middle of the head: across, down, size, turn. */
const WORN: Record<string, [number, number, number, number]> = {
  NEST: [0, -16, 0.95, 0],
  HAT: [0, -18, 0.95, 0],
  CAP: [0, -12, 1, 0],
  BASKET: [0, 4, 1.15, Math.PI],
  CRATE: [0, 16, 1.5, 0],
  APRON: [0, 28, 0.85, 0],
  TIE: [1, 27, 0.6, 0],
  BEAK: [9, 5, 0.8, 0],
  MASK: [3, 0, 0.72, 0],
  BEARD: [3, 12, 0.82, 0],
  CROWN: [0, -17, 0.9, 0],
  SHAWL: [0, 20, 0.85, 0],
};
export const person = (g: G, b: Body, t: number) => {
  if (b.hide) return;
  b.t = t + (b.look === "hero" ? 0 : 1.7);
  if (b.wear && film(b.wear) === "CAPE") {
    g.save();
    g.translate(b.x - b.face * 5, b.y - 26);
    g.rotate((b.rot ?? 0) + Math.sin(t * 6) * 0.08);
    THINGS[b.wear].draw(g, t);
    g.restore();
  }
  const w = b.wear && (THINGS[b.wear].worn ?? WORN[film(b.wear)]);
  A.person(g, b, w ? (q) => thing(q, b.wear!, w[0], w[1], t, w[2], w[3]) : undefined);
  if (b.hold) {
    const [, , hx, hy] = A.hands(b),
      k = b.size ?? 1,
      low = b.pose === "sit" ? 14 : 0,
      s = THINGS[b.hold].kind === "big" ? 0.62 : 0.92;
    thing(
      g,
      b.hold,
      b.x + b.face * (hx + 5) * k,
      b.y + (hy + low - 7 + (stands(b.hold) ? 12 : 0)) * k,
      t,
      s,
      0,
      b.face < 0 && THINGS[b.hold].kind === "beast",
    );
  }
};
/** What everybody looks like who is a word, and what he does himself, as a small picture around 0, 0. */
const ACTS: Record<string, [A.Pose, A.Mood, string?]> = {
  YES: ["stand", "happy"],
  NOD: ["stand", "fine"],
  SWAP: ["up", "wow"],
  SING: ["up", "sing"],
  SPIN: ["fall", "dizzy"],
  GRIN: ["stand", "happy"],
  SIP: ["reach", "fine"],
  EAT: ["reach", "wow"],
  TAN: ["shrug", "happy", "#c98d52"],
  RED: ["stand", "angry", "#ff5c49"],
  LEAP: ["hop", "happy"],
  NAP: ["sleep", "asleep"],
  RIDE: ["sit", "happy"],
  DIG: ["kneel", "angry"],
  READ: ["sit", "fine"],
  BIG: ["up", "happy"],
  TEAR: ["stand", "sad"],
  KNIT: ["carry", "fine"],
  SIT: ["sit", "sly"],
  STINK: ["shrug", "sly"],
  SILENT: ["sneak", "sly"],
  LISTEN: ["reach", "wow"],
  DANCE: ["hop", "happy"],
  ACTION: ["fall", "sing"],
  ROW: ["row", "fine"],
  LOVE: ["stand", "love"],
  HONEST: ["kneel", "sad"],
};
export const icon = (g: G, w: string, t = 1) => {
  const d = THINGS[w],
    what = film(w),
    who = d.who ?? (what === "AGE" ? "father" : what === "FAT" ? "sumo" : undefined),
    does = ACTS[what];
  if (who || does) {
    g.save();
    const s = d.small?.s ?? 0.56;
    g.scale(s, s);
    A.person(g, {
      look: who ?? "hero",
      x: 0,
      y: d.small ? d.small.y / s : 37,
      face: 1,
      pose: does?.[0] ?? "stand",
      mood: does?.[1] ?? (what === "OPERA" ? "sing" : "happy"),
      t,
      tint: does?.[2],
      rot: what === "SWAP" ? Math.PI : 0,
    });
    g.restore();
    return;
  }
  const k: Record<string, number> = {
      LADDER: 0.5,
      ARK: 0.46,
      TREE: 0.66,
      MAPLE: 0.66,
      PINE: 0.64,
      PALM: 0.62,
      ARCH: 0.8,
      CANOE: 0.7,
      PLANE: 0.62,
      SHARK: 0.6,
      CARPET: 0.65,
      BRIDGE: 0.52,
      BED: 0.7,
      PIANO: 0.66,
      WHALE: 0.46,
      SNOWMAN: 0.62,
      TABLE: 0.66,
      TANK: 0.6,
      BEAR: 0.62,
      COW: 0.64,
      SWAN: 0.72,
      SEAL: 0.8,
    },
    tall: Record<string, number> = {
      LADDER: 38,
      ARK: 24,
      TREE: 30,
      MAPLE: 30,
      PINE: 30,
      PALM: 29,
      GATE: 23,
      ARCH: 23,
      TRAIN: 18,
      SINK: 21,
      HEATER: 18,
      BRIDGE: 12,
      CANOE: -2,
      PLANE: 15,
      PLOW: 14,
      CAR: 15,
      CART: 18,
      APE: 22,
      SHARK: 13,
      PUMA: 18,
      RAM: 18,
      HARE: 18,
      OWL: 12,
      PIANO: 15,
      WHALE: 12,
      SNOWMAN: 19,
      TABLE: 12,
      TANK: 12,
      BEAR: 13,
      COW: 13,
      SWAN: 16,
      SEAL: 13,
      SOW: 13,
      HEN: 14,
    },
    y = d.small?.y ?? tall[what] ?? (d.kind === "beast" && !["WASP", "GNAT", "BAT", "CROW"].includes(what) ? 13 : 0),
    s = d.small?.s ?? k[what] ?? (y > 20 ? 0.75 : 0.86);
  thing(g, w, 0, y * (d.small || k[what] ? 1 : s), t, s);
};
/** Everything that is on the stage, over the background. */
export const cast = (g: G, S: Stage, t: number) => {
  const prop = (p: (typeof S.props)[number]) => {
    g.globalAlpha = p.alpha;
    thing(g, p.what, p.x, p.y, t, p.s, p.rot, p.flip);
    g.globalAlpha = 1;
  };
  for (const p of S.props) if (p.back) prop(p);
  for (const d of Object.values(S.dogs)) A.dog(g, d.x, d.y, d.face, d.pose, t);
  for (const b of Object.values(S.others)) person(g, b, t);
  person(g, S.hero, t);
  for (const p of S.props) if (!p.back) prop(p);
};
