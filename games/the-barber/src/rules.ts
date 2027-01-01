// The hair: every lock has a length that only gets shorter, and what one sees of it depends on water, curls, comb and wind.
// Lengths are in fingers. No page needed.
import { t } from "../../../shared/texts.ts";

export type Zone = "fringe" | "left" | "right" | "beard";
/** How a zone is combed. "back" is over the head for the fringe, and behind the ear for a side. */
export type Way = "down" | "left" | "right" | "back";
export type Kind = "straight" | "curly";
export interface Lock {
  zone: Zone;
  /** Where it grows, from the middle of the face. */
  x: number;
  /** The true length, as it hangs when it is wet. */
  long: number;
  /** The same when the customer came in. */
  was: number;
  cut: boolean;
  /** How the end slopes after a cut that wasn't level. Only for the picture. */
  lean?: number;
}
export interface Head {
  kind: Kind;
  locks: Lock[];
  way: Record<Zone, Way>;
  wet: boolean;
}
/** One finger on the picture, the line where hair begins, and the middle of the face. */
export const F = 25,
  TOP = 100,
  MID = 180,
  /** A beard begins below the mouth. */
  JAW = TOP + 5.6 * F;
/** Places in a face, in fingers below the hairline. */
export const AT = { brows: 2, eyes: 3, nose: 4, mouth: 5, chin: 6, collar: 8 };
const XS: Record<Zone, number[]> = {
  fringe: [-44, -33, -22, -11, 0, 11, 22, 33, 44],
  left: [-90, -83, -76, -69, -62, -55],
  right: [55, 62, 69, 76, 83, 90],
  beard: [-33, -22, -11, 0, 11, 22, 33],
};
export const ZONES = Object.keys(XS) as Zone[];

/** What one sees of a lock: wet hair hangs as long as it is, straight hair loses a finger when it dries, curls lose half. */
export const seen = (kind: Kind, long: number, wet: boolean) =>
  wet ? long : kind === "curly" ? long / 2 : long >= 2.5 ? long - 1 : long * 0.6;
/** The other way round: how long a lock is that ends there. */
export const real = (kind: Kind, v: number, wet: boolean) =>
  wet ? v : kind === "curly" ? v * 2 : v >= 1.5 ? v + 1 : v / 0.6;

export interface Grown {
  kind: Kind;
  fringe?: number;
  left?: number;
  right?: number;
  beard?: number;
}
/** A new head of hair. The lengths are the true ones. */
export const grow = (h: Grown): Head => ({
  kind: h.kind,
  wet: false,
  way: { fringe: "down", left: "down", right: "down", beard: "down" },
  locks: ZONES.flatMap((zone) =>
    h[zone] === undefined
      ? []
      : XS[zone].map((x, i) => {
          /* not everything is the same length on a head that nobody has cut for a while */
          const long = Math.max(0.6, h[zone]! - ((i * 7) % 3) * 0.12 - (zone === "beard" ? Math.abs(x) * 0.02 : 0));
          return { zone, x, long, was: long, cut: false };
        }),
  ),
});
export const copy = (h: Head): Head => ({ ...h, way: { ...h.way }, locks: h.locks.map((l) => ({ ...l })) });
export const of = (h: Head, z: Zone) => h.locks.filter((l) => l.zone === z);
export const has = (h: Head, z: Zone) => h.locks.some((l) => l.zone === z);

/** The point of a lock that is s fingers from its root, from the middle of the face. blow: -1 to 1, the wind to the left or right. */
export const point = (l: Lock, s: number, way: Way, blow = 0): [number, number] => {
  const side = Math.sign(l.x);
  if (blow && l.zone !== "beard") {
    const a = blow * 1.0;
    return [l.x + Math.sin(a) * s * F, TOP + Math.cos(a) * s * F];
  }
  if (l.zone === "beard") return [l.x * (1 - 0.05 * s) + blow * s * 12, JAW + s * F];
  if (l.zone === "fringe") {
    if (way === "back") return [l.x * (1 - 0.1 * s), TOP - s * F];
    if (way === "down") return [l.x * (1 + 0.03 * s), TOP + s * F];
    const d = way === "left" ? -1 : 1,
      far = Math.abs(d * 64 - l.x) / F,
      u = Math.min(1, s / far);
    return [l.x + d * F * Math.min(s, far), TOP + 34 * u * u + Math.max(0, s - far) * F];
  }
  if (way === "back") {
    /* close to the head, round the ear, and down */
    const o = Math.abs(l.x) - 55;
    return [side * (50 + o * 0.25 + Math.min(1, s / 4.5) * (o * 0.55 + 8)), TOP + s * F];
  }
  return [l.x + side * Math.min(s, 4) * 2, TOP + s * F];
};

export interface Snip {
  /** The locks it goes through, and how much of each is left to see. */
  hits: { lock: Lock; at: number }[];
  /** The longest piece that falls, in fingers. */
  off: number;
  /** How steep the line is, down to the right. */
  lean: number;
}
type Line = [number, number, number, number];
/** A line that is nearly level becomes level, and a little longer at both ends than the finger drew it. */
export const steady = ([x1, y1, x2, y2]: Line): Line => {
  if (x1 > x2) [x1, y1, x2, y2] = [x2, y2, x1, y1];
  const w = Math.hypot(x2 - x1, y2 - y1) || 1;
  if (Math.abs(y2 - y1) < 0.22 * w) y1 = y2 = (y1 + y2) / 2;
  const dx = ((x2 - x1) / w) * 9,
    dy = ((y2 - y1) / w) * 9;
  return [x1 - dx, y1 - dy, x2 + dx, y2 + dy];
};
/** The shortest anybody cuts: there is a head below it. */
export const LEAST = 0.4;
/** What a line of the scissors would cut now. The line is on the picture. */
export const snip = (h: Head, line: Line): Snip => {
  const [x1, y1, x2, y2] = steady(line),
    all: Snip["hits"] = [];
  for (const lock of h.locks) {
    const way = h.way[lock.zone];
    if (lock.zone === "fringe" && way === "back") continue;
    const v = seen(h.kind, lock.long, h.wet);
    let [px, py] = point(lock, 0, way);
    for (let s = 0.1; s <= v + 1e-6; s += 0.1) {
      const [qx, qy] = point(lock, s, way),
        /* where this bit of the lock crosses the line */
        d = (qx - px) * (y2 - y1) - (qy - py) * (x2 - x1),
        ax = x1 - (px + MID),
        ay = y1 - py,
        t = d ? (ax * (y2 - y1) - ay * (x2 - x1)) / d : -1,
        u = d ? (ax * (qy - py) - ay * (qx - px)) / d : -1;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        all.push({ lock, at: Math.max(LEAST, s - 0.1 + 0.1 * t) });
        break;
      }
      [px, py] = [qx, qy];
    }
  }
  /* a finger that goes a little too far doesn't cut into the next part of the hair, and most of a side is the whole side */
  const hits: Snip["hits"] = [];
  for (const z of ZONES) {
    const mine = all.filter((q) => q.lock.zone === z);
    if (z === "left" || z === "right") {
      if (mine.length < 4) continue;
      const mean = mine.reduce((a, q) => a + q.at, 0) / mine.length,
        level = Math.abs(y1 - y2) < 1;
      hits.push(
        ...of(h, z).flatMap((lock) => {
          const q = mine.find((m) => m.lock === lock);
          return q ? [q] : level && seen(h.kind, lock.long, h.wet) > mean ? [{ lock, at: mean }] : [];
        }),
      );
    } else if (mine.length >= 3) hits.push(...mine);
  }
  return {
    hits,
    off: hits.reduce((a, q) => Math.max(a, q.lock.long - real(h.kind, q.at, h.wet)), 0),
    lean: Math.max(-1.5, Math.min(1.5, (y2 - y1) / Math.max(1, x2 - x1))),
  };
};
/** Pieces that fell: from where, and how long each was. */
export interface Piece {
  zone: Zone;
  x: number;
  long: number;
}
/** Too short to stay where the comb puts it. */
export const HOLDS = { fringe: 2.5, side: 4.6 };
const holds = (h: Head, z: Zone) => {
  const all = of(h, z).map((l) => l.long);
  return all.reduce((a, b) => a + b, 0) / all.length >= (z === "fringe" ? HOLDS.fringe : HOLDS.side);
};
export const cut = (h: Head, s: Snip): Piece[] => {
  const fell = s.hits.map(({ lock, at }) => {
    const long = Math.min(lock.long, real(h.kind, at, h.wet)),
      off = lock.long - long;
    lock.long = long;
    lock.cut = true;
    lock.lean = s.lean;
    return { zone: lock.zone, x: lock.x, long: off };
  });
  for (const z of ZONES) if (h.way[z] !== "down" && !holds(h, z)) h.way[z] = "down";
  return fell;
};
/** Combs a zone. The answer is why it didn't work, or "". */
export const comb = (h: Head, z: Zone, way: Way) => {
  if (z === "beard") return t("The beard is combed. It hangs down, as beards do.");
  if (!h.wet)
    return h.kind === "curly"
      ? t("The comb gets stuck in dry curls.")
      : t("Dry hair falls back at once. Wet it first, then comb.");
  if (h.kind === "curly") return t("It lies nicely. But curls jump back as soon as they are dry.");
  if (way !== "down" && !holds(h, z))
    return z === "fringe" ? t("That is too short to stay there.") : t("That is too short to stay behind the ear.");
  h.way[z] = way;
  return "";
};

/* ---------- the day it is for ---------- */
export interface Day {
  wet?: boolean;
  /** Fingers that it has grown until then: one in three weeks. */
  grown?: number;
  wind?: -1 | 1;
  /** Washed and dry again: what the comb did is gone. */
  washed?: boolean;
}
/** The same hair on that day. A comb holds until water, wind, or some weeks later. */
export const onDay = (h: Head, d: Day): Head => {
  const q = copy(h);
  q.wet = !!d.wet;
  if (d.grown) for (const l of q.locks) l.long += d.grown;
  if (d.wet || d.grown || d.wind || d.washed || h.kind === "curly")
    q.way = { fringe: "down", left: "down", right: "down", beard: "down" };
  return q;
};

/* ---------- what a customer wants ---------- */
/** Everybody who came, for wishes about more than one head. */
export interface All {
  /** Their hair on that day. */
  heads: Head[];
  fell: Piece[][];
  /** How many questions this one was asked. */
  asked: number;
}
/** Says what is wrong, or nothing. h: the hair on that day. */
export type Wish = (h: Head, fell: Piece[], all: All) => string | null;
const tips = (h: Head, z: Zone) => of(h, z).map((l) => seen(h.kind, l.long, h.wet));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
/** Where a zone ends, between two places in the face. */
export const ends =
  (zones: Zone[], min: number, max: number, short: string, long: string): Wish =>
  (h) => {
    for (const z of zones) {
      const t = tips(h, z);
      if (Math.max(...t) > max) return long;
      if (mean(t) < min || t.filter((v) => v < min - 0.15).length > 1) return short;
    }
    return null;
  };
/** Hair in front of an eye: anything of the fringe that hangs so low there. */
export const LID = 2.7;
export const eyeShut = (h: Head, side: -1 | 1) =>
  h.way.fringe === "down" &&
  of(h, "fringe").some((l) => l.x * side > 5 && l.x * side < 40 && seen(h.kind, l.long, h.wet) > LID);
export const eyes =
  (why: string): Wish =>
  (h) =>
    eyeShut(h, -1) || eyeShut(h, 1) ? why : null;
/** An ear is seen when the hair is short there or combed behind it. */
export const ears =
  (why: string): Wish =>
  (h) =>
    (["left", "right"] as const).some((z) => h.way[z] !== "back" && Math.max(...tips(h, z)) > 3) ? why : null;
/** Nothing cut there, or hardly anything. */
export const keeps =
  (zones: Zone[], why: string, most = 0.5): Wish =>
  (_, fell) =>
    zones.some((z) => fell.filter((p) => p.zone === z).reduce((a, p) => Math.max(a, p.long), 0) > most) ? why : null;
/** Both sides end at the same height. */
export const even =
  (why: string): Wish =>
  (h) =>
    Math.abs(mean(tips(h, "left")) - mean(tips(h, "right"))) > 0.8 ? why : null;
/** What the scissors say about a piece, in halves: first while they are open, then after the cut. */
export const fingers = (off: number, cut = false) => {
  const half = Math.round(off * 2) / 2,
    n = `${half}`.replace(".5", t("½"));
  if (off < 0.35) return t(cut ? "Snip. Hardly anything off, and nothing brings it back." : "Hardly anything");
  if (off < 0.75) return t(cut ? "Snip. Half a finger off, and nothing brings it back." : "Half a finger");
  if (half === 1) return t(cut ? "Snip. {n} finger off, and nothing brings it back." : "{n} finger", { n });
  return t(cut ? "Snip. {n} fingers off, and nothing brings it back." : "{n} fingers", { n });
};
/** Pieces of this length from both sides, each in one go. What the scissors call 4 fingers is 4 fingers: they measure the longest lock and
    round it to halves, and the others are up to a quarter shorter. */
export const pieces =
  (long: number, why: string): Wish =>
  (_, fell) =>
    (["left", "right"] as const).some((z) => {
      const all = fell.filter((p) => p.zone === z && p.long > long - 0.5);
      return new Set(all.map((p) => p.x)).size < 5 || !all.some((p) => p.long >= long - 0.25);
    })
      ? why
      : null;
/** The fringe lies to one side. */
export const parted =
  (why: string): Wish =>
  (h) =>
    h.way.fringe === "left" || h.way.fringe === "right" ? null : why;

/** The wish of somebody else in the picture. */
export const on =
  (who: number, w: Wish): Wish =>
  (_, __, all) =>
    w(all.heads[who], all.fell[who], all);
/** How far the first two are apart, in what one sees. */
const apart = (all: All, z: Zone) => Math.abs(mean(tips(all.heads[0], z)) - mean(tips(all.heads[1], z)));
/** The first two look the same there. */
export const alike =
  (zones: Zone[], why: string): Wish =>
  (_, __, all) =>
    zones.some((z) => apart(all, z) > 0.8) ? why : null;
/** The first two are at least so many fingers apart there. */
export const differ =
  (zones: Zone[], least: number, why: string): Wish =>
  (_, __, all) =>
    zones.some((z) => apart(all, z) < least) ? why : null;
/** No steps between one lock and the next. */
export const smooth =
  (why: string): Wish =>
  (h) => {
    const t = tips(h, "fringe");
    return t.some((v, i) => i && Math.abs(v - t[i - 1]) > 0.9) ? why : null;
  };
/** How long the pieces are that fell from one zone, one after the other. */
export const cutsOf = (fell: Piece[], z: Zone) => {
  const mine = fell.filter((p) => p.zone === z),
    inner = Math.min(...mine.map((p) => Math.abs(p.x)));
  return mine.filter((p) => Math.abs(p.x) === inner && p.long > 0.3).map((p) => p.long);
};

/* ---------- a way that works, for the light bulb and the test ---------- */
export interface Goal {
  /** True lengths. What isn't named stays. */
  fringe?: number;
  left?: number;
  right?: number;
  beard?: number;
  /** Only this part of the fringe, from and to. */
  part?: [number, number];
  comb?: Partial<Record<Zone, Way>>;
  /** A fringe that isn't level: what one sees of it, dry, at the outer lock on the left and on the right. */
  slope?: [number, number];
  /** Cuts that have to come one after the other, instead of the lengths above. */
  cuts?: [Zone, number][];
  /** So many questions belong to it. */
  ask?: number;
  /** It can't be done any more, for a reason that the lengths don't show. */
  over?: (fell: Piece[]) => boolean;
}
export type Step =
  | { do: "wet" }
  | { do: "cut"; line: Line; zone: Zone }
  | { do: "comb"; zone: Zone; way: Way }
  | { do: "ask" }
  | { do: "done" }
  | { do: "gone" };
const SPAN: Record<Zone, [number, number]> = {
  fringe: [-52, 52],
  left: [-104, -50],
  right: [50, 104],
  beard: [-42, 42],
};
export const nextStep = (h: Head, g: Goal, fell: Piece[] = [], asked = 0): Step => {
  const inPart = (l: Lock) => l.zone !== "fringe" || !g.part || (l.x >= g.part[0] && l.x <= g.part[1]),
    lean = (x: number) => g.slope![0] + ((g.slope![1] - g.slope![0]) * (x + 44)) / 88,
    all: [Zone, number][] = g.cuts ?? ZONES.flatMap((z) => (g[z] === undefined ? [] : [[z, g[z]!]])),
    last = (z: Zone) => all.filter((q) => q[0] === z).at(-1)?.[1];
  if (g.over?.(fell)) return { do: "gone" };
  for (const z of ZONES) {
    const want = last(z);
    /* a zone that has to stay must still be as long as it was; next to a part a finger may slip */
    if (
      of(h, z).some(
        (l) =>
          l.long <
            (z === "fringe" && g.slope
              ? Math.min(l.was, real(h.kind, lean(l.x), false)) - 1.1
              : want !== undefined && inPart(l)
                ? Math.min(l.was, want) - 0.7
                : l.was - 0.5) &&
          !(z === "fringe" && g.part && !inPart(l) && Math.min(...g.part.map((q) => Math.abs(q - l.x))) < 18),
      )
    )
      return { do: "gone" };
  }
  if (g.slope && of(h, "fringe").some((l) => l.long > real(h.kind, lean(l.x), false) + 0.55)) {
    if (h.wet) return { do: "wet" };
    return { do: "cut", line: [MID - 52, TOP + lean(-52) * F, MID + 52, TOP + lean(52) * F], zone: "fringe" };
  }
  for (const [z, want] of all) {
    if (!of(h, z).some((l) => inPart(l) && l.long > want + 0.55)) continue;
    if (h.kind === "curly" && !h.wet) return { do: "wet" };
    const y = (z === "beard" ? JAW : TOP) + seen(h.kind, want, h.wet) * F,
      [a, b] = z === "fringe" && g.part ? [g.part[0] - 4, g.part[1] + 4] : SPAN[z];
    return { do: "cut", line: [MID + a, y, MID + b, y], zone: z };
  }
  for (const [z, way] of Object.entries(g.comb ?? {}) as [Zone, Way][])
    if (h.way[z] !== way && !(z === "fringe" && way !== "back" && /left|right/.test(h.way[z])))
      return h.wet ? { do: "comb", zone: z, way } : { do: "wet" };
  if (g.ask && asked < g.ask) return { do: "ask" };
  return { do: "done" };
};
