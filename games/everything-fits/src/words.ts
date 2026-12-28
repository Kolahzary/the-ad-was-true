// What the people say, and the names of the rooms.
import type { Flat, Kind, Wish } from "./rules.ts";

export const NAME: Record<Kind, string> = {
  hall: "hall",
  living: "living room",
  kitchen: "kitchen",
  bath: "bathroom",
  bed: "bedroom",
  kid: "baby's room",
  work: "study",
  store: "cupboard",
  music: "music room",
  rug: "carpet",
  cot: "bed",
  sofa: "sofa",
  telly: "television",
  desk: "desk",
  wardrobe: "wardrobe",
  piano: "piano",
  plant: "palm",
  table: "table",
  basket: "cat's basket",
};
export const WHO: Record<string, string> = {
  Rosa: "Grandma Rosa",
  Iris: "Iris, the night nurse",
  Milo: "Milo, the baby",
  Emil: "Emil, who writes books",
  Bo: "Bo, the drummer",
};
const of = (f: Flat, i: number) => {
  const p = f.pieces[i];
  return p.who && f.pieces[i].kind !== "music"
    ? `${p.who}'s room`
    : p.kind === "music"
      ? "the drums"
      : `the ${NAME[p.kind]}`;
};
export const sayWish = (f: Flat, w: Wish): string => {
  const p = f.pieces[w.a],
    thing = `The ${NAME[p.kind]}`,
    room = p.who ? "My room" : thing;
  switch (w.is) {
    case "pipe":
      return `${thing} needs a tap in the floor.`;
    case "window":
      return `${room} needs a window.`;
    case "sun":
      return p.who
        ? "I want a window to the sun, at the bottom."
        : `${thing} belongs at a window to the sun, at the bottom.`;
    case "quiet":
      return "The street is loud. No wall of mine on the left, please.";
    case "street":
      return "I want a window to the street, on the left.";
    case "near":
      return p.who ? `Wall to wall with ${of(f, w.b)}, please.` : `${thing} belongs next to ${of(f, w.b)}.`;
    case "far":
      return p.who ? `Not wall to wall with ${of(f, w.b)}!` : `${thing} must not touch ${of(f, w.b)}.`;
  }
};
/** Why nobody gets there. */
export const lostText = (f: Flat, on: Int8Array, l: number[]): string => {
  const room = f.pieces.some((p) => p.kind === "rug") ? "the carpet" : "a hall or a living room",
    first = f.pieces[on[f.door >> 2]];
  if (l.length === f.pieces.length) return `The front door opens into the ${NAME[first.kind]}. It needs ${room}.`;
  const p = f.pieces[l[0]];
  if (p.kind === "rug") return "The carpet has to begin at the door.";
  if (p.kind === "hall" || p.kind === "living")
    return `Nobody can get into the ${NAME[p.kind]}: it needs another hall or living room beside it.`;
  return `Nobody can get ${room === "the carpet" ? "to" : "into"} the ${NAME[p.kind]}: it doesn't touch ${room}.`;
};
