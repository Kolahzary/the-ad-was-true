// What the people say, and the names of the rooms.
import { t } from "../../../shared/texts.ts";
import { WALK, type Flat, type Kind, type Wish } from "./rules.ts";

/** A room or a thing, at the beginning of a sentence and inside of one. */
const NAME: Record<Kind, { first: string; inside: string }> = {
  hall: { first: "The hall", inside: "the hall" },
  living: { first: "The living room", inside: "the living room" },
  kitchen: { first: "The kitchen", inside: "the kitchen" },
  bath: { first: "The bathroom", inside: "the bathroom" },
  bed: { first: "The bedroom", inside: "the bedroom" },
  kid: { first: "The baby's room", inside: "the baby's room" },
  work: { first: "The study", inside: "the study" },
  store: { first: "The cupboard", inside: "the cupboard" },
  music: { first: "The music room", inside: "the music room" },
  rug: { first: "The carpet", inside: "the carpet" },
  cot: { first: "The bed", inside: "the bed" },
  sofa: { first: "The sofa", inside: "the sofa" },
  telly: { first: "The television", inside: "the television" },
  desk: { first: "The desk", inside: "the desk" },
  wardrobe: { first: "The wardrobe", inside: "the wardrobe" },
  piano: { first: "The piano", inside: "the piano" },
  plant: { first: "The palm", inside: "the palm" },
  table: { first: "The table", inside: "the table" },
  basket: { first: "The cat's basket", inside: "the cat's basket" },
};
/** Who lives there: for short, in full, and their room. */
export const WHO: Record<string, { short: string; full: string; room: string }> = {
  Rosa: { short: "Rosa", full: "Grandma Rosa", room: "Rosa's room" },
  Iris: { short: "Iris", full: "Iris, the night nurse", room: "Iris's room" },
  Milo: { short: "Milo", full: "Milo, the baby", room: "Milo's room" },
  Emil: { short: "Emil", full: "Emil, who writes books", room: "Emil's room" },
  /* only ever lives with the drums, and that is what the others call it */
  Bo: { short: "Bo", full: "Bo, the drummer", room: "" },
};
/** "The kitchen", "the kitchen" */
export const first = (k: Kind) => t(NAME[k].first),
  inside = (k: Kind) => t(NAME[k].inside);
/** Somebody's room, or what it is. At the beginning of a sentence. */
export const titleOf = (f: Flat, i: number) => {
  const p = f.pieces[i];
  return p.who && p.who !== "Bo" ? t(WHO[p.who].room) : first(p.kind);
};
/** "Rosa, Iris and Emil" */
export const and = (l: string[]) =>
  l.length < 2 ? l.join("") : t("{some} and {last}", { some: l.slice(0, -1).join(t(", ")), last: l[l.length - 1] });
const of = (f: Flat, i: number) => {
  const p = f.pieces[i];
  return p.kind === "music" ? t("the drums") : p.who ? t(WHO[p.who].room) : inside(p.kind);
};
export const sayWish = (f: Flat, w: Wish): string => {
  const p = f.pieces[w.a],
    thing = first(p.kind);
  switch (w.is) {
    case "up":
      return p.who ? t("Upstairs, please. I like to look over the roofs.") : t("{thing} belongs upstairs.", { thing });
    case "down":
      return p.who === "Rosa"
        ? t("My knees don't like stairs. Downstairs, please.")
        : p.who
          ? t("When I come home I don't want to climb stairs. Downstairs, please.")
          : t("{thing} is too heavy for the stairs.", { thing });
    case "over":
      return p.who
        ? t("Over {other} it is warm. I want to live above it.", { other: of(f, w.b) })
        : t("{thing} belongs over {other}.", { thing, other: of(f, w.b) });
    case "clear":
      return p.who
        ? t("One hears everything from above. Not {other} over my head!", { other: of(f, w.b) })
        : t("Nobody wants {other} over {thing}.", { other: of(f, w.b), thing: of(f, w.a) });
    case "pipe":
      return t("{thing} needs a tap in the floor.", { thing });
    case "window":
      return p.who ? t("My room needs a window.") : t("{thing} needs a window.", { thing });
    case "sun":
      return p.who
        ? t("I want a window to the sun, at the bottom.")
        : t("{thing} belongs at a window to the sun, at the bottom.", { thing });
    case "quiet":
      return t("The street is loud. Nothing of mine in the row of squares right beside it, please.");
    case "street":
      return t("I want a window to the street, on the left.");
    case "near":
      return p.who
        ? t("Wall to wall with {other}, please.", { other: of(f, w.b) })
        : t("{thing} belongs next to {other}.", { thing, other: of(f, w.b) });
    case "far":
      return p.who
        ? t("Not wall to wall with {other}!", { other: of(f, w.b) })
        : t("{thing} must not touch {other}.", { thing, other: of(f, w.b) });
  }
};
/** A wish, and whose it is. */
export const wishOf = (f: Flat, w: Wish) => {
  const who = f.pieces[w.a].who;
  return `${who ? `${t(WHO[who].short)}: ` : ""}${sayWish(f, w)}`;
};
/** Why nobody gets there. */
export const lostText = (f: Flat, on: Int8Array, l: number[]): string => {
  const rug = f.pieces.some((p) => p.kind === "rug");
  if (l.length === f.pieces.length) {
    const room = inside(f.pieces[on[f.door >> 2]].kind);
    return rug
      ? t("The front door opens into {room}. It needs the carpet.", { room })
      : t("The front door opens into {room}. It needs a hall or a living room.", { room });
  }
  /* the stairs, when they end in a cupboard */
  const i = f.stairs?.findIndex((c) => !WALK.includes(f.pieces[on[c]].kind)) ?? -1;
  if (i >= 0) {
    const end = f.pieces[on[f.stairs![i]]],
      room = end.who && end.kind !== "music" ? t(WHO[end.who].room) : inside(end.kind);
    return rug
      ? i
        ? t("Downstairs the stairs end at {room}. They need the carpet, on both floors.", { room })
        : t("Upstairs the stairs end at {room}. They need the carpet, on both floors.", { room })
      : i
        ? t("Downstairs the stairs end in {room}. They need a hall or a living room, on both floors.", { room })
        : t("Upstairs the stairs end in {room}. They need a hall or a living room, on both floors.", { room });
  }
  const { kind } = f.pieces[l[0]],
    room = inside(kind);
  if (kind === "rug")
    return f.stairs
      ? t("Every carpet has to begin at the door or at the stairs.")
      : t("The carpet has to begin at the door.");
  if (kind === "hall" || kind === "living")
    return t("Nobody can get into {room}: it needs another hall or living room beside it.", { room });
  return rug
    ? t("Nobody can get to {room}: it doesn't touch the carpet.", { room })
    : t("Nobody can get into {room}: it doesn't touch a hall or a living room.", { room });
};
