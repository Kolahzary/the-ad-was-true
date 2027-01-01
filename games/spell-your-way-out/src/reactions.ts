// Words that are words, but nothing one can hold. He reacts to them for a second or two, and then all is as it was before.
import { arc, to, wait } from "./stage.ts";
import type { Script, Stage } from "./stage.ts";
import type { Mood, Pose } from "./art.ts";

/** does: he acts it out. feels: how he is or looks. where: places, weather, light and time. little: half a sentence.
    people: somebody he looks for. talk: he knows about it, but it isn't here. */
export type Sort = "does" | "feels" | "where" | "little" | "people" | "talk";
type Move = (S: Stage) => Script;

/* ---------- what he does ---------- */
/** Stands in a way for a while. */
const pose = (p: Pose, m: Mood, sec: number, cue = ""): Move =>
  function* (S) {
    S.hero.pose = p;
    S.hero.mood = m;
    if (cue) S.cue(cue);
    yield* wait(sec);
  };
/** Leans over, forwards or backwards, and comes up again. */
const tilt = (rot: number, m: Mood, cue = ""): Move =>
  function* (S) {
    const h = S.hero;
    h.pose = "stand";
    h.mood = m;
    if (cue) S.cue(cue);
    yield* to(h, { rot }, 0.25);
    yield* wait(0.8);
    yield* to(h, { rot: 0 }, 0.25);
  };
/** Changes colour. */
const colour = (tint: string, p: Pose, m: Mood, cue = ""): Move =>
  function* (S) {
    S.hero.tint = tint;
    yield* pose(p, m, 1.4, cue)(S);
  };
/** Lies on the floor where he stood, his head in front of him or behind him. In a boat there is only room to sink down. */
const lie = (S: Stage, front: boolean): Pose => {
  const h = S.hero,
    d = front ? h.face : -h.face;
  h.rot = 0;
  if (S.v.boat) return "sleep";
  /* lying he reaches from 30 to 104 behind his place */
  h.x -= d * 67;
  h.face = -d;
  return "flat";
};
const MOVES: Record<string, Move> = {
  wait: pose("folded", "fine", 1.4, "dots"),
  think: pose("folded", "sly", 1.4),
  shrug: pose("shrug", "sly", 1.3),
  down: pose("kneel", "wow", 1.3),
  beg: pose("kneel", "sad", 1.4),
  sneak: pose("sneak", "sly", 1.4),
  run: pose("walk", "happy", 1.3, "step"),
  cheer: pose("up", "happy", 1.3, "yay"),
  sad: pose("shrug", "sad", 1.4),
  love: pose("stand", "love", 1.4, "kiss"),
  laugh: pose("laugh", "happy", 1.3, "laugh"),
  sing: pose("up", "sing", 1.4, "sing"),
  sleep: pose("sleep", "asleep", 1.5, "snore"),
  sit: pose("sit", "fine", 1.3),
  reach: pose("reach", "fine", 1.3),
  grab: pose("climb", "angry", 1.3),
  still: pose("reach", "wow", 1.5),
  up: tilt(-0.2, "wow"),
  lean: tilt(0.32, "fine"),
  listen: tilt(0.14, "wow"),
  bow: tilt(0.8, "happy"),
  wind: tilt(-0.28, "wow", "whoosh"),
  ill: colour("#a9c97a", "stand", "dizzy"),
  pale: colour("#f1eef8", "stand", "wow"),
  *nod(S) {
    const h = S.hero;
    h.pose = "stand";
    h.mood = "happy";
    for (let i = 0; i < 3; i++) {
      yield* to(h, { rot: 0.15 }, 0.16);
      yield* to(h, { rot: 0 }, 0.16);
    }
    yield* wait(0.4);
  },
  *shake(S) {
    const h = S.hero,
      d = h.face;
    h.pose = "stand";
    h.mood = "angry";
    for (let i = 0; i < 6; i++) {
      h.face = i % 2 ? d : -d;
      yield* wait(0.15);
    }
    yield* wait(0.4);
  },
  *look(S) {
    const h = S.hero,
      d = h.face;
    h.pose = "stand";
    h.mood = "wow";
    yield* wait(0.35);
    h.face = -d;
    yield* wait(0.55);
    h.face = d;
    yield* wait(0.5);
  },
  *spin(S) {
    S.cue("whoosh");
    S.hero.pose = "up";
    S.hero.mood = "wow";
    for (let i = 0; i < 8; i++) {
      S.hero.face = -S.hero.face;
      yield* wait(0.1);
    }
    yield* pose("shrug", "dizzy", 0.6)(S);
  },
  *hop(S) {
    const h = S.hero;
    h.pose = "up";
    h.mood = "happy";
    for (let i = 0; i < 2; i++) {
      S.cue("hop");
      yield* arc(h, h.x, h.y, 22, 0.4);
      S.cue("land", h.x, h.y);
    }
    yield* pose("stand", "happy", 0.4)(S);
  },
  *trip(S) {
    const h = S.hero;
    h.mood = "wow";
    h.pose = "fall";
    const { x, face } = h;
    yield* to(h, { rot: 0.9 }, 0.22);
    S.cue("thud", x, h.y);
    S.shake = 5;
    yield* pose(lie(S, true), "dizzy", 0.9)(S);
    Object.assign(h, { x, face });
    yield* pose("kneel", "sad", 0.3)(S);
  },
  *faint(S) {
    const h = S.hero;
    h.mood = "dizzy";
    h.pose = "up";
    const { x, face } = h;
    yield* to(h, { rot: -0.3 }, 0.4);
    S.cue("land", x, h.y);
    yield* pose(lie(S, false), "dizzy", 0.9)(S);
    Object.assign(h, { x, face });
    yield* pose("up", "happy", 0.4)(S);
  },
  *ouch(S) {
    S.cue("ouch");
    yield* pose("hop", "dizzy", 1.2)(S);
  },
  *cry(S) {
    const h = S.hero;
    h.pose = "stand";
    h.mood = "sad";
    for (let i = 0; i < 2; i++) {
      S.cue("drip", h.x + h.face * 10, h.y - 50);
      yield* wait(0.65);
    }
  },
  *angry(S) {
    const h = S.hero;
    h.mood = "angry";
    for (let i = 0; i < 3; i++) {
      h.pose = i % 2 ? "folded" : "hop";
      S.cue("land", h.x, h.y);
      yield* wait(0.4);
    }
  },
  *knock(S) {
    const h = S.hero;
    h.pose = "reach";
    h.mood = "fine";
    for (let i = 0; i < 3; i++) {
      S.cue("tick");
      yield* to(h, { rot: 0.07 }, 0.1);
      yield* to(h, { rot: 0 }, 0.12);
    }
    yield* wait(0.6);
  },
  *bang(S) {
    S.cue("thud", S.hero.x + S.hero.face * 26, S.hero.y - 40);
    S.shake = 7;
    yield* pose("up", "wow", 1.2)(S);
  },
  *late(S) {
    S.hero.pose = "carry";
    S.hero.mood = "wow";
    for (let i = 0; i < 4; i++) {
      S.cue("tick");
      yield* wait(0.25);
    }
    yield* pose("hop", "wow", 0.5)(S);
  },
  *cold(S) {
    const h = S.hero;
    h.tint = "#9cc4f0";
    h.pose = "folded";
    h.mood = "sad";
    for (let i = 0; i < 9; i++) yield* to(h, { rot: i % 2 ? 0.05 : -0.05 }, 0.14);
    h.rot = 0;
  },
  *hot(S) {
    S.hero.tint = "#ff8a5c";
    S.hero.pose = "shrug";
    S.hero.mood = "dizzy";
    yield* to(S.v, { glow: 1 }, 0.4);
    yield* wait(0.7);
    yield* to(S.v, { glow: 0 }, 0.4);
  },
  *dark(S) {
    S.hero.pose = "stand";
    S.hero.mood = "wow";
    yield* to(S.v, { dim: 1 }, 0.4);
    yield* wait(0.7);
    yield* to(S.v, { dim: 0 }, 0.4);
  },
  /** Somebody who is here feels meant. Nobody here? Then he looks for them. */
  *meet(S) {
    const h = S.hero,
      b = Object.values(S.others).find((q) => !q.hide && q.x > 10 && q.x < 350);
    if (!b) {
      yield* MOVES.look(S);
      return;
    }
    h.face = b.x > h.x ? 1 : -1;
    h.pose = "reach";
    h.mood = "happy";
    yield* wait(0.4);
    S.cue("huh", b.x, b.y - 80);
    b.mood = "wow";
    yield* wait(1);
  },
};
export interface Reaction {
  sort: Sort;
  move: string;
  say: string;
}
/** The words of the language that is played, and what he says when one comes again. */
export const REACTIONS: Record<string, Reaction> = {};
export const AGAIN = {} as Record<Sort, string[]>;
type Says = (word: string) => string;
let NEVER: Says | Says[] = [];
let nevers = 0;
/** What he says to a word that doesn't exist: always something, and never the same twice in a row. */
export const never: Says = (word) => (typeof NEVER === "function" ? NEVER : NEVER[nevers++ % NEVER.length])(word);
/** Every language brings its words: a line for each, with the word, one of the MOVES and what he says. In `again` Q is the word. `unknown` is
    what he says to a word that doesn't exist: some sentences in turn, or one function that looks at the word and answers. */
export const answers = (words: Record<Sort, string>, again: Record<Sort, string[]>, unknown: Says | Says[]) => {
  for (const [sort, rows] of Object.entries(words))
    for (const row of rows.trim().split("\n").filter(Boolean)) {
      const [word, move, ...say] = row.trim().split(" ");
      if (!MOVES[move]) throw new Error(`${word}: there is no move ${move}`);
      REACTIONS[word] = { sort: sort as Sort, move, say: say.join(" ") };
    }
  Object.assign(AGAIN, again);
  NEVER = unknown;
};

/** He reacts to a word. `times` is how often this word has been spelled here before. Nothing on the stage is different afterwards. */
export function* react(S: Stage, word: string, times = 0): Script {
  const { sort, move, say } = REACTIONS[word],
    more = AGAIN[sort],
    people = [S.hero, ...Object.values(S.others)].map((b) => [b, { ...b }] as const),
    v = { ...S.v },
    line = times ? more[(times - 1) % more.length].replaceAll("Q", word) : say;
  S.say(line, Math.max(2.6, 1.4 + line.length * 0.055));
  yield* MOVES[move](S);
  for (const [b, was] of people) {
    for (const k of Object.keys(b)) if (!(k in was)) delete (b as unknown as Record<string, unknown>)[k];
    /* the clock of a body goes on */
    Object.assign(b, was, { t: b.t });
  }
  for (const k of Object.keys(S.v)) if (!(k in v)) delete S.v[k];
  Object.assign(S.v, v);
}
