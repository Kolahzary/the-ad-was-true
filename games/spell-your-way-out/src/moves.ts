// What the scenes have in common: ways to leave, somebody who sleeps, a lamp, a boat.
import { box, C, done, line, poly, rod } from "./art.ts";
import type { Body, G } from "./art.ts";
import * as P from "./places.ts";
import { drop, FLOOR, mood, to, usual, wait, walk } from "./stage.ts";
import type { Script, Stage } from "./stage.ts";
export type Do = (S: Stage) => Script;
export interface Scene {
  id: string;
  name: string;
  letters: string;
  /** The last of the letters isn't there at first: he has it from `did.letter` on. This is said when somebody taps on the empty place. */
  late?: string;
  /** What he still has from the scene before, as long as he has it. A tap uses it, like a word without letters. */
  carry?: (S: Stage) => string;
  /** Over the card when it is done. He's out, if nothing is said. */
  won?: string;
  /** Said on the card, at the end of a story. */
  done?: string;
  /** Told when the scene begins. */
  intro: string;
  start: (S: Stage) => void;
  /** After every word that didn't get him out: what stays. */
  rest?: (S: Stage) => void;
  back: (g: G, S: Stage, t: number) => void;
  front?: (g: G, S: Stage, t: number) => void;
  words: Record<string, Do>;
  /** What he thinks when he is stuck, and which word would help now. */
  stuck: (S: Stage) => [string, string];
  /** When it is hardly a question of trying: he thinks of it after the first thing that didn't help. */
  soon?: (S: Stage) => boolean;
  /** Words that get him out, each in its order. The test tries them. */
  ways: string[][];
}
export const other = (look: string, x: number, more: Partial<Body> = {}): Body => ({
  look,
  x,
  y: FLOOR,
  face: -1,
  pose: "stand",
  mood: "fine",
  t: 0,
  ...more,
});
export const sleeper = (x: number, face = -1) => other("guard", x, { pose: "sleep", mood: "asleep", face });
export function* off(S: Stage, x = 420): Script {
  mood(S.hero, "happy");
  yield* walk(S.hero, x, 130);
  S.hero.hide = true;
  S.out = true;
}
/** Through a door in the wall. */
export function* through(S: Stage, x: number): Script {
  mood(S.hero, "happy");
  yield* walk(S.hero, x, 110);
  S.cue("shut");
  yield* to(S.hero, { size: 0.86 }, 0.25);
  S.hero.hide = true;
  S.hero.size = 1;
  yield* wait(0.3);
  S.out = true;
}
export function* creep(S: Stage, x: number): Script {
  mood(S.hero, "sly");
  yield* walk(S.hero, x, 62, "sneak");
  mood(S.hero, "sly", "stand");
}
export const open = (S: Stage, sec = 0.6) => to(S.v, { door: 1 }, sec);
/** Usual, but with other words. */
export const says = (word: string, line: string): Do =>
  function* (S) {
    const s = usual(S, word),
      was = S.say.bind(S);
    S.say = (t, n) => was(t === "" ? t : line, n);
    yield* s;
    S.say = was;
  };
export const lamp = (g: G, x: number, y: number) => {
  line(g, [x, y - 400, x, y], C.ink, 2.4);
  poly(g, [x - 16, y + 16, x - 8, y, x + 8, y, x + 16, y + 16]);
  done(g, C.gold);
  g.fillStyle = "rgba(255,224,122,.12)";
  g.beginPath();
  g.moveTo(x - 16, y + 16);
  g.lineTo(x - 90, 250);
  g.lineTo(x + 90, 250);
  g.lineTo(x + 16, y + 16);
  g.fill();
};
export const stool = (g: G, x: number, h = 20) => {
  for (const q of [-10, 10]) rod(g, [x + q * 0.7, 250 - h, x + q, 249], C.wood, 3);
  box(g, x - 15, 250 - h - 3, 30, 6, 2);
  done(g, C.wood);
};
export const crack = (g: G, x: number, y: number) =>
  line(g, [x, y, x + 7, y + 9, x + 3, y + 17, x + 12, y + 28], "rgba(35,18,59,.35)", 2.4);

export function* rowsOff(S: Stage): Script {
  mood(S.hero, "happy", "row");
  S.cue("row");
  yield* to(S.hero, { x: 440 }, 2.4, drop);
  S.hero.hide = true;
  S.out = true;
}
export const inCanoe = (g: G, S: Stage, t: number) => {
  if (S.v.boat && !S.hero.hide) P.boat(g, S.hero.x, S.hero.y - 4, t);
};
export const sea = (g: G, t: number, a = "#6fb6ea", b = "#ffe9c0") => {
  P.sky(g, a, b, 220);
  P.clouds(g, t, 100, "rgba(255,255,255,.85)", 7);
  P.water(g, 214, t * 0.7, "#5ab4f0", false);
};
