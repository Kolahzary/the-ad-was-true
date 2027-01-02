// What several Persian scenes do, and what their rooms and lanes have in common.
import { box, C, done, line, oval, poly } from "../../spell-your-way-out/src/art.ts";
import type { Body, G } from "../../spell-your-way-out/src/art.ts";
import type { Do } from "../../spell-your-way-out/src/moves.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import { add, bounce, gone, let_go, mood, take, to, wait, walk } from "../../spell-your-way-out/src/stage.ts";
import type { Prop, Script, Stage } from "../../spell-your-way-out/src/stage.ts";
/* ---------- what several scenes do ---------- */
/** He holds it, and somebody says something about it. */
export const shows = (word: string, line: string, sec = 2, feels: Body["mood"] = "fine"): Do =>
  function* (S) {
    yield* take(S, word, 0.5);
    S.hero.mood = feels;
    S.say(line);
    yield* wait(sec);
    if (S.hero.hold) gone(S, let_go(S));
  };
/** He walks over and gives it away. */
export function* gives(S: Stage, word: string, x: number, who: Body, line: string, sec = 2): Script {
  yield* take(S, word, 0.5);
  yield* walk(S.hero, x);
  S.hero.pose = "reach";
  yield* wait(0.3);
  who.hold = S.hero.hold;
  S.hero.hold = undefined;
  mood(who, "happy", "carry");
  S.hero.pose = "stand";
  S.cue("pop", who.x, who.y - 50);
  S.say(line);
  yield* wait(sec);
  who.hold = undefined;
}
/** It falls from above and stands there. */
export function* lands(S: Stage, word: string, x: number, line: string, sec = 2, more: Partial<Prop> = {}): Script {
  const p = add(S, word, x, -30, { back: true, ...more });
  mood(S.hero, "wow", "up");
  yield* to(p, { y: S.hero.y }, 0.55, bounce);
  S.shake = 8;
  S.cue("thud", x, S.hero.y);
  mood(S.hero, "fine", "stand");
  S.say(line);
  yield* wait(sec);
  gone(S, p);
}
export const sunny = (g: G, t: number) => {
  P.sky(g, "#58b4ee", "#ffe9c4");
  P.clouds(g, t, 96, "rgba(255,255,255,.8)", 6);
};
/** A wall of yellow bricks, as in the old lanes. */
export const lane = (g: G, top: number) => {
  P.bricks(g, "#dcb583", "#d2a972", 0, top, 360, 250 - top);
  box(g, -6, top - 6, 372, 10, 2);
  done(g, "#b98a55");
};
/** The window in the morning. */
export const morning = (g: G, x: number, y: number, w: number, h: number) => {
  box(g, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 3);
  done(g, "#8d88a8");
  box(g, x - w / 2, y - h / 2, w, h, 0);
  done(g, "#a9dcf8", 0);
  oval(g, x + w * 0.22, y - h * 0.14, 9);
  done(g, C.gold, 0);
  for (const [a, b] of [
    [-20, 12],
    [-10, 8],
    [0, 13],
  ]) {
    oval(g, x + a, y + b, 9);
    done(g, "#fff", 0);
  }
};
export const carpet = (g: G, x: number, w: number) => {
  poly(g, [x, 256, x + w, 256, x + w + 16, 276, x - 16, 276]);
  done(g, "#a8323c");
  poly(g, [x + 6, 259, x + w - 6, 259, x + w + 5, 273, x - 5, 273]);
  done(g, "#a8323c", 0);
  line(g, [x + 4, 260, x + w - 4, 260, x + w + 4, 272, x - 4, 272, x + 4, 260], C.gold, 1.6);
  for (let i = 0; i < 5; i++) {
    const a = x + ((i + 0.5) * w) / 5;
    poly(g, [a - 8, 266, a, 262, a + 8, 266, a, 270]);
    done(g, i % 2 ? C.cream : "#2f5a8c", 0);
  }
};
