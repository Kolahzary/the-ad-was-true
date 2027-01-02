// Something for Mother: ten scenes, one after the other. What he got in one he still carries in the next, and a tap uses it.
import { bobble, box, C, curve, done, line, oval, poly, rod, spot, words as text } from "./art.ts";
import type { Body, G } from "./art.ts";
import * as P from "./places.ts";
import { add, arc, both, bounce, drop, even, FLOOR, gone, let_go, mood, take, to, usual, wait, walk } from "./stage.ts";
import type { Prop, Script, Stage } from "./stage.ts";
import { lamp, off, open, other, says, through } from "./moves.ts";
import type { Scene } from "./moves.ts";

/* ---------- what these scenes have in common ---------- */
/** A thing that stays on the stage: there is one of it, and it is put where it belongs. */
const put = (S: Stage, what: string, x: number, y = FLOOR, more: Partial<Prop> = {}) => {
  const p = the(S, what) ?? add(S, what, x, y, { keep: true });
  return Object.assign(p, { x, y, s: 1, rot: 0, alpha: 1, flip: false, back: false, ...more });
};
const the = (S: Stage, what: string) => S.props.find((p) => p.keep && p.what === what)!;
const lose = (S: Stage, what: string) => {
  S.props = S.props.filter((p) => !(p.keep && p.what === what));
};
function* tells(
  S: Stage,
  b: Body,
  said: string,
  sec = 2.1,
  m: Body["mood"] = "fine",
  pose: Body["pose"] = "stand",
): Script {
  mood(b, m, pose);
  S.cue("talk", b.x, b.y - 80);
  S.say(said);
  yield* wait(sec);
}
/** He leaves with what he has now, and it walks or is carried ahead of him. */
function* leads(S: Stage, p: Prop): Script {
  p.flip = false;
  yield* both(to(p, { x: 480 }, 3, even), off(S));
}
const country = (g: G, t: number, hill = "#a9d47a") => {
  P.sky(g, "#7cc4f2", "#e9f6e4");
  P.clouds(g, t, 96, "rgba(255,255,255,.9)", 7);
  for (const [x, r] of [
    [60, 120],
    [300, 150],
  ]) {
    oval(g, x, 268, r, 62);
    done(g, hill, 2.4);
  }
  P.ground(g, "#8cc665", "#a9dc7c");
};
const bush = (g: G, x: number, y = 250) => {
  for (const [a, b, r] of [
    [-14, -9, 13],
    [14, -9, 13],
    [0, -17, 16],
  ]) {
    oval(g, x + a, y + b, r);
    done(g, C.green, 2.2);
  }
};
const house = (g: G, x: number, w: number, h: number, wall: string, roof: string, y = 250) => {
  box(g, x, y - h, w, h, 0);
  done(g, wall);
  poly(g, [x - 9, y - h, x + w / 2, y - h - 42, x + w + 9, y - h]);
  done(g, roof);
  box(g, x + w / 2 - 11, y - h + 14, 22, 24, 2);
  done(g, "#ffe9a8", 2);
  line(g, [x + w / 2, y - h + 14, x + w / 2, y - h + 38], C.ink, 2);
};
const fence = (g: G, a: number, b: number, y = 250) => {
  for (let x = a; x <= b; x += 24) rod(g, [x, y, x, y - 32], C.wood, 5);
  for (const q of [-25, -12]) rod(g, [a - 5, y + q, b + 5, y + q], C.woodL, 3.4);
};
const tree = (g: G, x: number, s = 1, c = "#5b9e50") => {
  rod(g, [x, 250, x, 250 - 90 * s], C.brown, 11 * s);
  for (const [a, b, r] of [
    [-20, -100, 26],
    [20, -102, 27],
    [0, -130, 30],
  ]) {
    oval(g, x + a * s, 250 + b * s, r * s);
    done(g, c);
  }
};

/* ---------- 41 the birthday ---------- */
const birthday: Scene = {
  id: "birthday",
  name: "The birthday",
  letters: "PRESENT",
  intro: "It is Mother's birthday. Today! And he has nothing for her.",
  won: "Off to Mother!",
  start: (S) => {
    Object.assign(S.hero, { x: 92, look: "own" });
  },
  back: (g, _S, t) => {
    P.room(g, "#bfe3e0", "#acd6d3", "#a8744a", "#bd875a");
    P.door(g, 318, 1, "wood", 250, 112, "#8fd0f5");
    /* today is marked */
    box(g, 142, 92, 66, 72, 4);
    done(g, "#fff");
    box(g, 142, 92, 66, 17, [4, 4, 0, 0]);
    done(g, C.red);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = "#cfc3ea";
      g.fillRect(151 + (i % 4) * 13, 117 + Math.floor(i / 4) * 15, 8, 8);
    }
    curve(g, "M0 9C-15 -3 -9 -13 0 -5C9 -13 15 -3 0 9Z", 181, 137 + Math.sin(t * 4), C.red, 2.2);
    /* his bed */
    box(g, 6, 214, 66, 22, 4);
    done(g, C.blue);
    box(g, 8, 205, 24, 14, 5);
    done(g, "#fff");
    rod(g, [7, 196, 7, 249], C.wood, 5);
    rod(g, [72, 226, 72, 249], C.wood, 5);
    lamp(g, 236, 76 + Math.sin(t) * 0.6);
  },
  words: {
    *PRESENT(S) {
      yield* take(S, "PRESENT");
      mood(S.hero, "wow");
      S.say("A present! What's in it?");
      yield* wait(1.5);
      yield* to(S.hero, { rot: 0.16 }, 0.2);
      S.cue("tick");
      yield* to(S.hero, { rot: -0.16 }, 0.2);
      S.cue("tick");
      yield* to(S.hero, { rot: 0 }, 0.2);
      S.say("He shakes it. It doesn't say. It will be lovely.");
      mood(S.hero, "happy");
      yield* wait(2.1);
      yield* walk(S.hero, 296, 120);
      yield* through(S, 318);
    },
    *SERPENT(S) {
      yield* take(S, "SERPENT", 0.5);
      const p = let_go(S);
      yield* arc(p, 176, FLOOR, 20, 0.4);
      S.cue("beast");
      mood(S.hero, "wow", "up");
      S.say("The same seven letters! But Mother hates snakes.");
      yield* wait(1.7);
      yield* to(p, { x: 420 }, 1.5, even);
      gone(S, p, false);
    },
    PEN: says("PEN", "“Dear Mother”, he writes. Then the pen is empty."),
    PET: says("PET", "He won't give Doug away. Not even to Mother."),
    NEST: says("NEST", "A nest for Mother? She has enough to do."),
  },
  stuck: () => ["One doesn't go to a birthday with empty hands. What is missing?", "PRESENT"],
  ways: [["PRESENT"]],
};

/* ---------- 42 the cow ---------- */
const cow: Scene = {
  id: "cow",
  name: "The cow",
  letters: "CLOVER",
  carry: () => "PRESENT",
  intro: "“That's a nice present,” says the farmer. “I'd give my cow for it!”",
  won: "The best swap ever!",
  start: (S) => {
    S.hero.x = 84;
    S.hero.look = "own";
    S.others.farmer = other("farmer", 306);
    cow.rest!(S);
  },
  rest: (S) => {
    Object.assign(S.others.farmer, { x: 306, face: -1, hold: undefined });
    mood(S.others.farmer, "fine", "stand");
    put(S, "PRESENT", 46, 232);
    put(S, "COW", 206, S.did.up ? FLOOR : FLOOR + 8, { flip: true });
  },
  back: (g, S, t) => {
    country(g, t);
    fence(g, 246, 360);
    bush(g, 18);
    if (!S.did.up)
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.4 + i / 2) % 1;
        g.globalAlpha = 1 - k;
        text(g, "z", 186 + k * 10, 212 - k * 30, 14 + k * 9, "#fff", 3);
        g.globalAlpha = 1;
      }
  },
  /* lying she has no legs */
  front: (g, S) => {
    if (S.did.up || S.out) return;
    for (const x of [176, 190, 204, 218, 232]) line(g, [x, 262, x + 3, 250, x + 7, 262], C.greenD, 3);
  },
  words: {
    *CLOVER(S) {
      yield* take(S, "CLOVER");
      const p = the(S, "COW");
      yield* walk(S.hero, 142);
      S.hero.pose = "reach";
      S.say(S.did.up ? "She'd never say no to clover." : "One ear goes up. Then the other. Then the whole cow.");
      S.cue("huh", p.x, 200);
      yield* to(p, { y: FLOOR }, 0.5);
      yield* wait(0.7);
      for (let i = 0; i < 3; i++) {
        S.cue("bite", 168, 206);
        yield* wait(0.25);
      }
      S.hero.hold = undefined;
      S.cue("beast");
      S.did.up = true;
      mood(S.hero, "happy", "stand");
      yield* wait(1);
    },
    *PRESENT(S) {
      const b = S.others.farmer,
        p = the(S, "COW");
      lose(S, "PRESENT");
      yield* take(S, "PRESENT", 0.4);
      if (!S.did.up) {
        yield* walk(S.hero, 150);
        S.hero.pose = "carry";
        yield* tells(S, b, "“It's a deal! Take her along. If she gets up.”", 2, "happy");
        S.hero.pose = "climb";
        mood(S.hero, "angry");
        S.hero.hold = undefined;
        S.say("He pulls. He pushes. The cow sleeps on.");
        for (let i = 0; i < 4; i++) {
          S.cue("land", p.x, FLOOR);
          yield* to(p, { x: 206 + (i % 2 ? 0 : 3) }, 0.3);
        }
        yield* wait(0.9);
        return;
      }
      S.hero.y -= 1;
      yield* walk(S.hero, 262, 120);
      S.hero.y = FLOOR;
      S.hero.hold = undefined;
      S.hero.pose = "stand";
      b.hold = "PRESENT";
      S.cue("gift", 290, 200);
      yield* tells(S, b, "“For me! Nobody gives me anything. She is yours!”", 2.1, "happy", "carry");
      mood(S.hero, "happy", "stand");
      S.has = "COW";
      S.say("A whole cow! Mother will be so surprised.");
      yield* walk(S.hero, 176, 150);
      yield* wait(0.7);
      b.hide = false;
      yield* leads(S, p);
    },
    *LOVE(S) {
      mood(S.hero, "love", "stand");
      S.say(S.did.up ? "He loves the cow. She loves clover." : "He loves the cow. She is asleep.");
      S.cue("love", S.hero.x, 160);
      yield* wait(2);
    },
    CORE: says("CORE", "An apple core. Even a cow has her pride."),
  },
  stuck: (S) =>
    S.did.up
      ? ["Now she stands. What was it that the farmer wanted?", "PRESENT"]
      : ["She won't get up for nothing. What does a cow dream of?", "CLOVER"],
  ways: [["CLOVER", "PRESENT"]],
};

/* ---------- 43 over the wall ---------- */
const moon: Scene = {
  id: "moon",
  name: "Over the wall",
  letters: "DOMINO",
  carry: () => "COW",
  intro: "It gets dark, and there is a wall. Too high for him. And for a cow?",
  won: "Hey diddle diddle!",
  start: (S) => {
    S.hero.x = 96;
    S.hero.look = "own";
    moon.rest!(S);
  },
  rest: (S) => {
    put(S, "COW", 40);
    if (S.did.moon) put(S, "MOON", 244, 124, { s: 1.5, back: true });
  },
  back: (g) => {
    P.sky(g, "#1d2660", "#6a6cc0");
    g.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 44; i++) g.fillRect(spot(i, 1) * 360, 210 - spot(i, 2) * 480, 1.8, 1.8);
    P.ground(g, "#4d7f58", "#5f9768");
    bush(g, 330);
  },
  front: (g) => {
    /* behind it, whoever has jumped is gone */
    P.bricks(g, "#8d7fb8", "#7d6fa8", 218, 158, 52, 92);
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.strokeRect(218, 158, 52, 92);
    box(g, 211, 148, 66, 13, 3);
    done(g, "#a79bd0");
  },
  words: {
    *MOON(S) {
      yield* take(S, "MOON");
      if (S.did.moon) {
        S.say("A second moon? People would talk.");
        mood(S.hero, "sly");
        yield* wait(1.8);
        return;
      }
      S.say("Up with it, where it belongs.");
      yield* wait(0.7);
      const p = let_go(S, { back: true });
      S.hero.pose = "up";
      S.cue("whoosh");
      yield* both(arc(p, 244, 124, 90, 1), to(p, { s: 1.5 }, 1));
      S.cue("lit", 244, 124);
      S.did.moon = true;
      mood(S.hero, "happy", "stand");
      S.say("It stands just over the wall. The cow looks up.");
      yield* wait(1.9);
    },
    *COW(S) {
      const p = the(S, "COW"),
        h = S.hero;
      if (!S.did.moon) {
        h.pose = "reach";
        S.say("“Jump!” says he. She looks at the wall.");
        yield* to(p, { x: 176 }, 1.2, even);
        yield* wait(0.9);
        S.cue("beast");
        S.say("Moo. Not over just anything.");
        mood(h, "sad", "shrug");
        yield* wait(1.9);
        p.flip = true;
        yield* to(p, { x: 40 }, 1, even);
        return;
      }
      S.say("The moon! She has heard about this.");
      mood(h, "wow", "stand");
      S.cue("huh", p.x, 200);
      yield* wait(1.5);
      yield* walk(h, 48, 120);
      h.face = 1;
      mood(h, "wow", "sit");
      h.y = FLOOR - 26;
      S.cue("hop");
      yield* both(to(p, { x: 124 }, 0.8, drop), to(h, { x: 124 }, 0.8, drop));
      S.cue("whoosh");
      S.say("Hey diddle diddle!");
      mood(h, "happy", "sit");
      yield* both(arc(p, 372, FLOOR, 176, 1.5, 0.3), arc(h, 372, FLOOR - 26, 176, 1.5, 0.3));
      S.cue("thud", 340, 240);
      S.shake = 8;
      h.hide = true;
      yield* wait(0.8);
      S.out = true;
    },
    *MOO(S) {
      yield* take(S, "MOO");
      S.say("“Moo!” says he. “Moo,” says she. It was the wrong one.");
      S.cue("beast");
      yield* wait(2.1);
    },
    *DOMINO(S) {
      yield* take(S, "DOMINO");
      const p = let_go(S);
      yield* arc(p, 144, 230, 10, 0.3);
      S.say("He sets it up. He gives it a push.");
      yield* wait(1);
      S.cue("tick");
      yield* to(p, { rot: 1.57, y: 240, x: 156 }, 0.3, drop);
      S.say("That was short. One would need a second one.");
      mood(S.hero, "sad", "shrug");
      yield* wait(1.7);
    },
  },
  stuck: (S) =>
    S.did.moon
      ? ["There it is. And everybody knows who jumps over it.", "COW"]
      : ["A cow doesn't jump over a wall. There is something else she jumps over.", "MOON"],
  ways: [["MOON", "COW"]],
};

/* ---------- 44 no milk ---------- */
const milk: Scene = {
  id: "milk",
  name: "No milk, no deal",
  letters: "PAILST",
  carry: () => "COW",
  intro: "She has a pig to swap. “But first I want to see milk,” she says.",
  won: "A pig! Even better.",
  start: (S) => {
    S.hero.x = 72;
    S.hero.look = "own";
    S.others.wife = other("woman", 250);
    milk.rest!(S);
  },
  rest: (S) => {
    Object.assign(S.others.wife, { x: 250, face: -1, hold: undefined });
    mood(S.others.wife, "fine", "stand");
    S.v.milk = 0;
    put(S, "COW", 152, FLOOR, { flip: false });
    put(S, "PIG", 318, FLOOR, { flip: true });
    if (S.did.pail) put(S, "PAIL", 142, 240, { s: 0.7 });
  },
  back: (g, _S, t) => {
    country(g, t, "#9ccb72");
    box(g, 236, 120, 140, 130, 0);
    done(g, C.redD);
    poly(g, [226, 122, 306, 66, 386, 122]);
    done(g, "#7c3f55");
    box(g, 276, 166, 64, 84, 0);
    done(g, "#5e2f42");
    for (const q of [0, 64]) line(g, [276 + q, 166, 340 - q, 250], C.cream, 4);
    fence(g, 292, 372);
  },
  front: (g, S, t) => {
    if (S.v.milk)
      for (const x of [138, 145]) line(g, [x, 231, x, 231 + S.v.milk * (9 + Math.sin(t * 20) * 2)], "#fff", 2.6);
  },
  words: {
    *PAIL(S) {
      yield* take(S, "PAIL");
      if (S.did.pail) {
        S.say("One pail is enough. She has only one cow.");
        yield* wait(1.9);
        return;
      }
      yield* walk(S.hero, 104);
      const p = let_go(S);
      yield* both(arc(p, 142, 240, 8, 0.4), to(p, { s: 0.7 }, 0.4));
      S.cue("clank", 142, 236);
      S.did.pail = true;
      S.say("The pail is under the cow. The cow looks the other way.");
      yield* wait(2);
    },
    *COW(S) {
      const h = S.hero,
        b = S.others.wife,
        p = the(S, "COW");
      yield* walk(h, 112);
      mood(h, "sly", "kneel");
      S.say("He has never done this before. Neither has she.");
      S.v.milk = 1;
      for (let i = 0; i < 6; i++) {
        S.cue("drip", 142, 240);
        yield* wait(0.32);
      }
      S.v.milk = 0;
      if (!S.did.pail) {
        S.cue("squish", 142, 250);
        mood(h, "sad", "kneel");
        yield* tells(S, b, "“I see milk. On my grass.”", 2, "angry", "folded");
        return;
      }
      const q = the(S, "PAIL");
      mood(h, "happy", "up");
      S.cue("yay");
      yield* to(q, { x: 222 }, 0.5);
      yield* tells(S, b, "“Warm milk! Take the pig. And mind your fingers.”", 2.2, "happy", "up");
      const pig = the(S, "PIG");
      yield* arc(pig, 206, FLOOR, 60, 0.6);
      S.cue("land", 206, FLOOR);
      S.has = "PIG";
      S.say("A cow is big. A pig fits through Mother's door.");
      p.flip = false;
      b.face = 1;
      yield* walk(h, 168, 120);
      yield* wait(0.9);
      yield* leads(S, pig);
    },
    *SALT(S) {
      yield* take(S, "SALT");
      yield* walk(S.hero, 108);
      S.hero.pose = "reach";
      S.cue("bite", 130, 220);
      S.say("Cows love salt. Now she's thirsty, too.");
      yield* wait(2.1);
    },
    TAIL: says("TAIL", "A tail. The cow counts. She still has hers."),
    LIST: says("LIST", "Milk, bread, eggs. Milk comes first."),
  },
  stuck: (S) =>
    S.did.pail
      ? ["It stands where it should. Now it's her turn, and his.", "COW"]
      : ["There is milk in the cow. It needs something to land in.", "PAIL"],
  ways: [["PAIL", "COW"]],
};

/* ---------- 45 when pigs fly ---------- */
const wings: Scene = {
  id: "pigs",
  name: "When pigs fly",
  letters: "WINGS",
  carry: () => "PIG",
  intro: "“Let you through?” says the guard. “When pigs fly!”",
  won: "He did say so!",
  start: (S) => {
    S.hero.x = 72;
    S.hero.look = "own";
    S.others.guard = other("guard", 224);
    wings.rest!(S);
  },
  rest: (S) => {
    Object.assign(S.others.guard, { x: 224, face: -1, hold: undefined });
    mood(S.others.guard, "fine", "folded");
    put(S, "PIG", 126);
    if (S.did.wings) put(S, "WINGS", 124, 219, { s: 0.8 });
  },
  back: (g, S, t) => {
    P.sky(g, "#8fc9f0", "#fdf0d0");
    P.clouds(g, t, 90, "rgba(255,255,255,.9)", 8);
    P.bricks(g, "#a394c8", "#9385bb", 196, 84, 170, 166);
    line(g, [196, 250, 196, 84, 366, 84], C.ink, 3);
    for (let x = 196; x < 366; x += 34) {
      box(g, x, 66, 20, 19, 1);
      done(g, "#a394c8");
    }
    P.ground(g, "#c9b184", "#dcc79c");
    P.door(g, 302, S.v.door ?? 0, "gate", 250, 118, "#bfe8b0");
    bush(g, 16);
  },
  words: {
    *WINGS(S) {
      if (S.did.wings) {
        yield* take(S, "WINGS");
        S.say("A pig with four wings? That would be showing off.");
        yield* wait(2);
        return;
      }
      yield* says("WINGS", "He flaps. He stays. Much too small for him.")(S);
      S.hero.wear = undefined;
      const p = add(S, "WINGS", S.hero.x, 210, { keep: true });
      yield* both(arc(p, 124, 219, 30, 0.5), to(p, { s: 0.8 }, 0.5));
      S.did.wings = true;
      S.cue("pop", 124, 216);
      S.say("But they fit somebody.");
      yield* wait(1.3);
    },
    *PIG(S) {
      const h = S.hero,
        b = S.others.guard,
        p = the(S, "PIG"),
        w = the(S, "WINGS");
      yield* walk(h, 92);
      mood(h, "angry", "reach");
      if (!w) {
        S.say("“Fly!” He throws the pig up.");
        S.cue("whoosh");
        yield* wait(0.5);
        yield* arc(p, 126, FLOOR, 74, 0.9);
        S.cue("thud", 126, FLOOR);
        S.shake = 7;
        yield* tells(S, b, "“That was a pig that falls,” says the guard.", 2.1, "sly", "folded");
        return;
      }
      S.say("The pig looks back. It flaps. Once. Twice.");
      for (let i = 0; i < 2; i++) {
        S.cue("whoosh");
        yield* both(arc(p, 126, FLOOR, 12, 0.45), arc(w, 124, 219, 12, 0.45));
      }
      mood(h, "wow", "up");
      S.cue("lit", 126, 180);
      yield* both(to(p, { x: 226, y: 118 }, 1.4), to(w, { x: 224, y: 87 }, 1.4));
      mood(b, "wow", "up");
      S.say("“Oink,” says the pig, from above.");
      yield* wait(1.5);
      yield* tells(S, b, "“I said it. I did say it.”", 1.5, "sad", "shrug");
      S.cue("creak");
      yield* open(S);
      yield* both(to(p, { x: 420, y: 60 }, 2, even), to(w, { x: 418, y: 29 }, 2, even), through(S, 302));
    },
    WIG: says("WIG", "“Nice hair,” says the guard. “Still no.”"),
    *SING(S) {
      S.say("La la la! “That won't help,” says the guard.");
      S.cue("sing", S.hero.x, 190);
      mood(S.hero, "sing", "up");
      mood(S.others.guard, "dizzy", "up");
      yield* wait(2.1);
    },
    *SWING(S) {
      const p = add(S, "SWING", 126, 150, { back: true });
      p.s = 1.3;
      S.say("The pig on a swing! It goes up. It comes back.");
      S.cue("squeak");
      yield* both(arc(the(S, "PIG"), 150, 232, 26, 0.8), to(p, { rot: -0.5 }, 0.8));
      yield* both(arc(the(S, "PIG"), 126, FLOOR, 12, 0.8), to(p, { rot: 0.1 }, 0.8));
      yield* wait(0.7);
    },
  },
  stuck: (S) =>
    S.did.wings
      ? ["Too small for him. Who else is here?", "PIG"]
      : ["Well then: when pigs fly. What does one need for that?", "WINGS"],
  ways: [["WINGS", "PIG"]],
};

/* ---------- 46 a sad pig ---------- */
const mud: Scene = {
  id: "mud",
  name: "A sad pig",
  letters: "MUSTARD",
  carry: () => "PIG",
  intro: "The market. He washed the pig for it. Now nobody wants such a sad pig.",
  won: "One happy pig!",
  start: (S) => {
    S.hero.x = 64;
    S.hero.look = "own";
    S.others.seller = other("seller", 262);
    mud.rest!(S);
  },
  rest: (S) => {
    Object.assign(S.others.seller, { x: 262, face: -1, hold: undefined });
    mood(S.others.seller, "fine", "stand");
    put(S, "PIG", 118);
    if (S.did.mud) put(S, "MUD", 182, 256, { s: 1.5, back: true });
  },
  back: (g, _S, t) => {
    P.sky(g, "#8fd0f5", "#fff0cf");
    P.clouds(g, t, 84, "rgba(255,255,255,.9)", 8);
    house(g, 22, 80, 84, "#f4d9a8", "#b8643c");
    house(g, 118, 70, 66, "#cfe3c8", "#5f7fb4");
    P.ground(g, "#d8c39a", "#e8d7b4");
    for (const x of [226, 352]) rod(g, [x, 250, x, 128], C.wood, 5);
    for (let i = 0; i < 6; i++) {
      poly(g, [216 + i * 25, 108, 241 + i * 25, 108, 241 + i * 25, 138, 228.5 + i * 25, 146, 216 + i * 25, 138]);
      done(g, i % 2 ? "#fff" : C.red, 2.2);
    }
  },
  front: (g, S, t) => {
    box(g, 286, 210, 70, 40, 2);
    done(g, C.wood);
    line(g, [286, 222, 356, 222], C.woodD, 2.4);
    if (!S.v.sold) {
      g.save();
      g.translate(322, 211);
      g.scale(-0.9, 0.9);
      henAt(g, t);
      g.restore();
    }
    /* a tear, as long as it is clean */
    const p = the(S, "PIG");
    if (p && !S.did.mud && !S.v.sold) {
      oval(g, p.x + 24, p.y - 20 + ((t * 9) % 12), 2.2, 3.2);
      done(g, C.water, 1.2);
    }
  },
  words: {
    *MUD(S) {
      yield* take(S, "MUD");
      if (S.did.mud) {
        S.say("More mud? Well. One can never have too much.");
        yield* wait(1.9);
        return;
      }
      const p = let_go(S, { back: true });
      yield* both(arc(p, 182, 256, 26, 0.5), to(p, { s: 1.5 }, 0.5));
      S.cue("squish", 182, 250);
      S.did.mud = true;
      S.say("Splotch. The pig looks at it. It looks at him.");
      yield* wait(1.9);
    },
    *PIG(S) {
      const h = S.hero,
        b = S.others.seller,
        p = the(S, "PIG");
      if (!S.did.mud) {
        h.pose = "reach";
        yield* to(p, { x: 196 }, 0.8, even);
        yield* tells(S, b, "“So clean. So pink. So sad. No, thank you.”", 2.2, "sad", "folded");
        p.flip = true;
        yield* to(p, { x: 118 }, 0.8, even);
        return;
      }
      S.say("It doesn't need to be told twice.");
      yield* arc(p, 182, FLOOR, 46, 0.6);
      S.cue("squish", 182, 250);
      S.cue("dig", 182, 250);
      for (let i = 0; i < 4; i++) {
        p.flip = !p.flip;
        S.cue("dig", 182, 250);
        yield* arc(p, 182, FLOOR, 14, 0.3);
      }
      S.v.dirt = 1;
      mood(h, "happy", "up");
      yield* tells(S, b, "“Now that is a pig! I'll give you my best hen.”", 2.2, "happy", "up");
      S.v.sold = 1;
      S.cue("beast");
      const q = add(S, "HEN", 322, 211, { flip: true });
      yield* arc(q, 222, FLOOR, 50, 0.6);
      S.has = "HEN";
      S.say("A hen! She is lighter, and she lays eggs.");
      yield* walk(h, 176, 120);
      yield* wait(0.8);
      yield* leads(S, q);
    },
    *MUSTARD(S) {
      yield* take(S, "MUSTARD");
      S.say("Mustard. One doesn't show that to a pig!");
      mood(S.hero, "wow");
      yield* to(the(S, "PIG"), { x: 84 }, 0.3);
      yield* wait(1.9);
    },
    *RAM(S) {
      yield* usual(S, "RAM");
    },
    *DRUM(S) {
      yield* take(S, "DRUM");
      S.cue("thud", S.hero.x, 200);
      S.shake = 4;
      S.say("Boom! Everybody looks. At him, not at the pig.");
      S.others.seller.mood = "wow";
      yield* wait(2.1);
    },
  },
  stuck: (S) =>
    S.did.mud ? ["Look how it looks at that! Let it go.", "PIG"] : ["Clean and sad. What makes a pig happy?", "MUD"],
  ways: [["MUD", "PIG"]],
};
const henAt = (g: G, t: number) => {
  curve(
    g,
    "M-19 -24C-12 -16 -4 -20 4 -26C12 -32 18 -24 14 -14C10 -3 -8 -3 -14 -9C-18 -13 -20 -18 -19 -24Z",
    0,
    6,
    "#fff",
  );
  curve(g, "M6 -28C4 -35 10 -35 10 -31C12 -36 17 -33 14 -28Z", 0, 6, C.red, 1.8);
  poly(g, [16, -18, 23, -15, 16, -12]);
  done(g, C.gold, 1.6);
  oval(g, 11, -17, Math.sin(t * 2) > 0.96 ? 0.4 : 1.6);
  done(g, C.ink, 0);
};

/* ---------- 47 the toll ---------- */
const egg = (g: G, x: number, y: number, gold: boolean) => {
  oval(g, x, y, 7.5, 9.5);
  done(g, gold ? C.gold : "#fff");
  if (!gold) return;
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    line(g, [x + Math.cos(a) * 14, y + Math.sin(a) * 15, x + Math.cos(a) * 20, y + Math.sin(a) * 21], "#fff3b0", 2.6);
  }
};
const toll: Scene = {
  id: "toll",
  name: "The toll",
  letters: "GOLDEN",
  carry: () => "HEN",
  intro: "A bridge, and a man with a sign: “Toll: one golden egg.” He means it.",
  won: "And he even got change!",
  start: (S) => {
    S.hero.x = 64;
    S.hero.look = "own";
    S.others.toll = other("toll", 218);
    toll.rest!(S);
  },
  rest: (S) => {
    Object.assign(S.others.toll, { x: 218, face: -1, hold: undefined });
    mood(S.others.toll, "fine", "stand");
    S.v.egg = 0;
    put(S, "HEN", 116);
  },
  back: (g, _S, t) => {
    country(g, t, "#a3d080");
    /* the river and the bridge over it */
    g.fillStyle = "#5ab4f0";
    g.fillRect(262, 250, 110, 380);
    for (let i = 0; i < 6; i++)
      line(g, [272 + ((t * 9 + i * 31) % 70), 300 + i * 26, 290 + ((t * 9 + i * 31) % 70), 300 + i * 26], "#fff9", 2.4);
    line(g, [262, 250, 262, 620], C.ink, 3);
    box(g, 250, 246, 126, 13, 3);
    done(g, C.wood);
    for (let x = 268; x < 372; x += 18) line(g, [x, 248, x, 257], C.woodD, 2.2);
    for (const x of [276, 316, 356]) rod(g, [x, 246, x, 212], C.wood, 4);
    rod(g, [268, 214, 372, 214], C.woodL, 4);
    rod(g, [172, 250, 172, 170], C.wood, 4);
    box(g, 142, 128, 60, 46, 4);
    done(g, C.cream);
    text(g, "TOLL", 172, 146, 15, C.ink, 0);
    egg(g, 172, 160, false);
    oval(g, 172, 160, 5.5, 7.5);
    done(g, C.gold, 1.6);
  },
  front: (g, S, t) => {
    const up = S.v.door ?? 0;
    g.save();
    g.translate(246, 206);
    g.rotate(-1.2 * up);
    for (let i = 0; i < 5; i++) {
      box(g, i * 16, -4, 16, 8, 1);
      done(g, i % 2 ? "#fff" : C.red, 1.8);
    }
    g.restore();
    rod(g, [246, 250, 246, 202], C.iron, 5);
    const p = the(S, "HEN");
    if (S.did.gold && p)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + t * 0.7,
          k = 24 + Math.sin(t * 5 + i) * 3;
        oval(g, p.x + Math.cos(a) * k, p.y - 18 + Math.sin(a) * k * 0.8, 2.6);
        done(g, C.gold, 1);
      }
    if (S.v.egg) egg(g, S.v.eggx, S.v.eggy, S.v.egg === 2);
  },
  words: {
    *GOLDEN(S) {
      const h = S.hero,
        p = the(S, "HEN");
      if (S.did.gold) {
        S.say("She shines already. More would be bad taste.");
        mood(h, "sly", "shrug");
        yield* wait(1.9);
        return;
      }
      h.tint = C.gold;
      mood(h, "wow", "up");
      S.cue("lit", h.x, 200);
      S.say("He shines. Golden! Golden… what?");
      yield* wait(1.8);
      h.tint = undefined;
      S.cue("gift", p.x, 230);
      S.did.gold = true;
      mood(h, "fine", "stand");
      S.say("It jumps over to the hen. She feels something coming.");
      yield* wait(2.1);
    },
    *HEN(S) {
      const h = S.hero,
        b = S.others.toll,
        p = the(S, "HEN");
      h.pose = "reach";
      S.say("“Please,” says he. The hen thinks. She sits down.");
      yield* to(p, { y: FLOOR + 3 }, 0.3);
      yield* wait(1.2);
      Object.assign(S.v, { egg: S.did.gold ? 2 : 1, eggx: p.x - 2, eggy: 242 });
      S.cue("pop", p.x, 240);
      yield* both(arc(p, 92, FLOOR, 20, 0.4), wait(0.4));
      yield* to(S.v, { eggx: 196 }, 0.7);
      if (!S.did.gold) {
        yield* tells(S, b, "“An egg. A white one. Can you read?”", 2.2, "sly", "folded");
        mood(b, "happy", "stand");
        S.v.egg = 0;
        S.cue("bite", 218, 196);
        S.say("He eats it all the same.");
        yield* wait(1.4);
        return;
      }
      mood(h, "wow", "up");
      S.cue("gift", 196, 230);
      yield* tells(S, b, "“Golden! And the hen is for me, too?”", 1.9, "love", "up");
      yield* to(p, { x: 190 }, 0.6, even);
      S.say("“Wait, you get change.” It is a stone. A heavy one.");
      const q = add(S, "STONE", 226, 200);
      yield* arc(q, 150, 238, 40, 0.6);
      S.cue("thud", 150, 246);
      S.shake = 6;
      yield* wait(1.6);
      gone(S, q, false);
      h.hold = S.has = "STONE";
      h.pose = "carry";
      S.cue("creak");
      yield* open(S);
      mood(h, "happy");
      yield* walk(h, 420, 105);
      h.hide = true;
      S.out = true;
    },
    *GOLD(S) {
      yield* take(S, "GOLD");
      yield* walk(S.hero, 176);
      S.hero.pose = "reach";
      const b = S.others.toll;
      S.cue("bite", 214, 196);
      yield* tells(S, b, "“Chocolate,” says the man. “Good chocolate. And the toll?”", 2.3, "happy");
    },
    *LOG(S) {
      yield* take(S, "LOG");
      S.say("A bridge of his own? The man shakes his head. Toll, too.");
      S.others.toll.face = 1;
      yield* wait(0.4);
      S.others.toll.face = -1;
      mood(S.others.toll, "angry", "folded");
      yield* wait(1.9);
    },
  },
  stuck: (S) =>
    S.did.gold
      ? ["Who of the two here could lay something?", "HEN"]
      : ["Any egg won't do. It says how it has to be.", "GOLDEN"],
  ways: [["GOLDEN", "HEN"]],
};

/* ---------- 48 stone soup ---------- */
const soup: Scene = {
  id: "stone",
  name: "Stone soup",
  letters: "CARROTP",
  carry: (S) => (S.did.stone ? "" : "STONE"),
  intro: "A hungry village. “We have nothing,” they say. He has a stone.",
  won: "The best stone soup ever!",
  start: (S) => {
    S.hero.x = 72;
    S.hero.look = "own";
    S.others.a = other("woman", 262);
    S.others.b = other("father", 306);
    S.others.c = other("lad", 340);
    soup.rest!(S);
  },
  rest: (S) => {
    const near = S.did.stone ? 30 : 0;
    for (const [k, x] of [
      ["a", 262],
      ["b", 306],
      ["c", 340],
    ] as [string, number][]) {
      Object.assign(S.others[k], { x: x - near, face: -1, hold: undefined });
      mood(S.others[k], S.did.stone ? "wow" : "sad", "stand");
    }
    if (S.did.stone) lose(S, "STONE");
    else put(S, "STONE", 38, 238);
    if (S.did.pot) put(S, "POT", 158, 216, { s: 1.5 });
  },
  back: (g, _S, t) => {
    P.sky(g, "#a9b7d8", "#f4e3c8");
    P.clouds(g, t, 84, "rgba(255,255,255,.7)", 6);
    house(g, 8, 84, 92, "#e2c9a0", "#8a5a6a");
    house(g, 176, 76, 76, "#d3c3b8", "#6a6a92");
    house(g, 270, 92, 98, "#dcc59c", "#8a5a6a");
    P.ground(g, "#b9a98a", "#cdbf9f");
  },
  front: (g, S, t) => {
    if (!S.did.pot) return;
    for (const q of [-14, 0, 14])
      curve(g, "M0 0C-7 -5 -3 -12 0 -17C4 -12 7 -5 0 0Z", 158 + q, 250, q ? "#ff8c32" : C.gold, 1.8);
    line(g, [136, 250, 180, 246], C.woodD, 6);
    line(g, [136, 246, 180, 250], C.brown, 6);
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.5 + i / 3) % 1;
      g.globalAlpha = (1 - k) * 0.7;
      oval(g, 148 + i * 10 + Math.sin(k * 6 + i) * 4, 188 - k * 40, 5 + k * 6);
      done(g, "#fff", 0);
      g.globalAlpha = 1;
    }
  },
  words: {
    *POT(S) {
      yield* take(S, "POT");
      if (S.did.pot) {
        S.say("A second pot of nothing? One is enough.");
        yield* wait(1.9);
        return;
      }
      yield* walk(S.hero, 120);
      const p = let_go(S);
      yield* both(arc(p, 158, 216, 20, 0.5), to(p, { s: 1.5 }, 0.5));
      S.did.pot = true;
      S.cue("clank", 158, 220);
      S.say("A pot, some water, a fire. “And what goes in?” they ask.");
      for (const k of ["a", "b", "c"]) S.others[k].mood = "fine";
      yield* wait(2.2);
    },
    *STONE(S) {
      const h = S.hero;
      lose(S, "STONE");
      yield* take(S, "STONE", 0.4);
      if (!S.did.pot) {
        S.say("He holds it out. They look at it. They aren't that hungry.");
        yield* wait(2.3);
        return;
      }
      yield* walk(h, 116);
      const p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 158, 206, 54, 0.6);
      S.cue("splash", 158, 196);
      gone(S, p, false);
      S.did.stone = true;
      mood(h, "sly", "stand");
      S.say("“Stone soup,” he says. “It only needs a little something.”");
      for (const k of ["a", "b", "c"]) {
        S.others[k].mood = "wow";
        yield* walk(S.others[k], S.others[k].x - 30, 120);
      }
      yield* wait(1.7);
    },
    *CARROT(S) {
      const { a, b, c } = S.others,
        h = S.hero;
      if (!S.did.stone) {
        yield* take(S, "CARROT");
        S.say(
          S.did.pot
            ? "One carrot in a lot of water. Nobody comes closer."
            : "One carrot for four people. It would end in tears.",
        );
        yield* wait(2.2);
        return;
      }
      yield* take(S, "CARROT", 0.5);
      yield* walk(h, 116);
      const p = let_go(S);
      yield* arc(p, 158, 200, 50, 0.5, 3);
      gone(S, p, false);
      S.cue("splash", 158, 196);
      yield* tells(S, a, "“Oh! I think I still have an onion…”", 1.5, "happy");
      yield* tells(S, b, "“And I have potatoes.” Suddenly everybody has something.", 2.1, "happy", "up");
      for (const q of [a, b, c, h]) {
        mood(q, "happy", "reach");
        S.cue("bite", q.x - 10, 200);
        yield* wait(0.25);
      }
      S.cue("yay");
      S.say("“And you get a cake!” The stone stays in the pot.");
      const q = add(S, "CAKE", b.x, 190);
      yield* arc(q, 138, 212, 50, 0.6);
      gone(S, q, false);
      h.hold = S.has = "CAKE";
      mood(h, "love", "carry");
      S.cue("gift", h.x, 190);
      yield* wait(1.3);
      yield* walk(h, 420, 130);
      h.hide = true;
      S.out = true;
    },
    PARROT: says("PARROT", "“Hungry! Hungry!” It has learned that here."),
    CARP: says("CARP", "A fish! It jumps away. Nobody was quick enough."),
  },
  stuck: (S) =>
    !S.did.pot
      ? ["They all sit there with nothing. Soup begins with something to cook it in.", "POT"]
      : !S.did.stone
        ? ["The water is hot. He has only one thing to put in.", "STONE"]
        : ["It only needs a little something. Something orange, perhaps.", "CARROT"],
  ways: [["POT", "STONE", "CARROT"]],
};

/* ---------- 49 the wood ---------- */
const wood: Scene = {
  id: "wood",
  name: "The wood",
  letters: "FLOWER",
  carry: () => "CAKE",
  intro: "The short way to Mother goes through the wood. Somebody lives there.",
  won: "Not so bad, the wolf!",
  start: (S) => {
    S.hero.x = 84;
    S.hero.look = "own";
    wood.rest!(S);
  },
  rest: (S) => {
    put(S, "CAKE", 44, 232);
    put(S, "WOLF", 232, FLOOR, { s: 1.5, flip: true });
    if (S.did.flower) put(S, "FLOWER", 208, 190, { rot: -0.5, s: 0.8 });
  },
  back: (g) => {
    P.sky(g, "#4f8f78", "#b7dcae");
    for (const [x, s] of [
      [64, 0.8],
      [172, 0.86],
      [306, 0.8],
    ])
      tree(g, x, s, "#4a8a5a");
    P.ground(g, "#6d9c58", "#82b36a");
    tree(g, 8, 1.3);
    tree(g, 352, 1.35);
    for (const x of [128, 284])
      (rod(g, [x, 250, x, 240], C.cream, 4), curve(g, "M-9 0C-8 -10 8 -10 9 0Z", x, 240, C.red, 2));
  },
  words: {
    *FLOWER(S) {
      const p = the(S, "WOLF");
      yield* take(S, "FLOWER");
      if (S.did.flower) {
        S.say("A second one! The wolf goes red. One can't see it.");
        yield* wait(2);
        return;
      }
      yield* walk(S.hero, 164);
      S.hero.pose = "reach";
      S.cue("huh", p.x, 190);
      S.say("“For me?” says the wolf. “Nobody ever…”");
      yield* wait(2.1);
      S.hero.hold = undefined;
      put(S, "FLOWER", 208, 190, { rot: -0.5, s: 0.8 });
      S.did.flower = true;
      S.cue("love", p.x, 190);
      mood(S.hero, "happy", "stand");
      S.say("It wipes its eyes. It is still a bit hungry, though.");
      yield* wait(2.1);
    },
    *CAKE(S) {
      const h = S.hero,
        p = the(S, "WOLF");
      lose(S, "CAKE");
      yield* take(S, "CAKE", 0.4);
      if (!S.did.flower) {
        yield* walk(h, 142);
        h.pose = "carry";
        mood(h, "wow");
        S.cue("roar", p.x, 200);
        S.say("“Cake,” says the wolf. “They always come with cake.”");
        yield* wait(2.1);
        S.say("“Nobody ever brings me something that smells nice.”");
        mood(h, "sad", "carry");
        yield* wait(2.3);
        return;
      }
      yield* walk(h, 166);
      h.hold = undefined;
      mood(h, "happy", "sit");
      const q = add(S, "CAKE", 196, 238);
      S.say("They sit down together. A piece for you, a piece for me.");
      for (let i = 0; i < 6; i++) {
        S.cue("bite", i % 2 ? 180 : 212, 214);
        yield* to(q, { s: 1 - (i + 1) * 0.12 }, 0.3);
      }
      gone(S, q);
      const r = add(S, "PLATE", 196, 236);
      S.cue("huh", 196, 220);
      mood(h, "wow", "sit");
      S.say("Oh. That was the cake for Mother.");
      yield* wait(1.9);
      gone(S, r, false);
      h.hold = S.has = "PLATE";
      h.pose = "stand";
      S.say("The wolf waves with the flower.");
      yield* walk(h, 420, 110);
      h.hide = true;
      S.out = true;
    },
    *WOLF(S) {
      yield* take(S, "WOLF", 0.5);
      const p = let_go(S);
      yield* arc(p, 130, FLOOR, 14, 0.35);
      S.cue("roar", 150, 210);
      mood(S.hero, "wow", "up");
      S.say("Now there are two! They say hello. One goes home.");
      yield* wait(2);
      p.flip = true;
      yield* to(p, { x: -50 }, 1, even);
      gone(S, p, false);
    },
    OWL: says("OWL", "Hoo? Him. It has seen everything, and says nothing."),
  },
  stuck: (S) =>
    S.did.flower
      ? ["A friend with an empty stomach. And he has something for that.", "CAKE"]
      : ["Everybody brings food. Nobody ever brought the wolf something pretty.", "FLOWER"],
  ways: [["FLOWER", "CAKE"]],
};

/* ---------- 50 mother ---------- */
const mum: Scene = {
  id: "mother",
  name: "Mother",
  letters: "PRESENT",
  carry: () => "PLATE",
  intro: "Here he is. With an empty plate. The same letters as this morning.",
  won: "Happy birthday!",
  done: "All she wanted was that he comes.",
  start: (S) => {
    S.hero.x = 92;
    S.hero.look = "own";
    S.others.mum = other("mum", 264);
    mum.rest!(S);
  },
  rest: (S) => {
    Object.assign(S.others.mum, { x: 264, face: -1, hold: undefined });
    mood(S.others.mum, "fine", "stand");
    put(S, "PLATE", 50, 231);
    if (S.did.empty) put(S, "PRESENT", 200, 192, { s: 0.8 });
  },
  back: (g, S, t) => {
    P.room(g, "#f7cfd8", "#f2c1cc", "#a8744a", "#bd875a");
    P.window_(g, 60, 118, 62, 58);
    g.fillStyle = "#ffcf9a";
    g.fillRect(29, 89, 62, 58);
    oval(g, 74, 134, 10);
    done(g, "#fff3c0", 0);
    line(g, [60, 89, 60, 147], C.ink, 2.4);
    /* paper flags for the day */
    line(g, [0, 52, 90, 72, 180, 76, 270, 72, 360, 52], C.ink, 2);
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 40,
        y = 76 - Math.abs(x - 180) * Math.abs(x - 180) * 0.00074 + Math.sin(t * 2 + i) * 0.8;
      poly(g, [x - 10, y, x + 10, y, x, y + 20]);
      done(g, [C.red, C.gold, C.blue, C.green][i % 4], 2);
    }
    /* a picture of him, with his hat */
    box(g, 282, 106, 44, 52, 3);
    done(g, C.gold);
    box(g, 288, 112, 32, 40, 1);
    done(g, "#cfe8ff", 2);
    oval(g, 304, 138, 8);
    done(g, C.skin, 2);
    g.save();
    g.translate(304, 136);
    g.scale(0.62, 0.62);
    bobble(g);
    g.restore();
    for (const x of [166, 232]) rod(g, [x, 212, x, 249], C.wood, 5);
    box(g, 156, 204, 88, 10, 3);
    done(g, C.wood);
    if (S.v.warm) {
      g.fillStyle = `rgba(255,206,110,${0.25 * S.v.warm})`;
      g.fillRect(0, P.TOP, 360, 1040);
    }
  },
  words: {
    *PRESENT(S) {
      const h = S.hero,
        m = S.others.mum;
      if (!S.did.empty) {
        yield* take(S, "PRESENT");
        yield* walk(h, 144);
        const p = let_go(S);
        yield* both(arc(p, 200, 192, 26, 0.5), to(p, { s: 0.8 }, 0.5));
        m.pose = "reach";
        S.cue("gift", 200, 180);
        S.say("She opens it. She looks in. She looks again.");
        yield* wait(1.9);
        mood(h, "sad", "shrug");
        S.did.empty = true;
        yield* tells(S, m, "“Nothing in it. But what do I want with things?”", 2.2, "happy");
        yield* tells(S, m, "“I'd rather have somebody who is… what's the word?”", 2.3, "fine", "shrug");
        return;
      }
      mood(h, "wow", "stand");
      S.say("He needs no box for it. He is here. He is PRESENT.");
      S.cue("lit", h.x, 180);
      yield* wait(2.2);
      yield* to(S.v, { warm: 1 }, 0.5);
      yield* both(walk(h, 262, 120), walk(m, 290, 40));
      m.face = -1;
      mood(h, "love", "reach");
      mood(m, "love", "reach");
      S.cue("love", 276, 170);
      S.say("That was the one thing she had wished for.");
      yield* wait(2.1);
      S.cue("bell");
      lose(S, "PRESENT");
      const p = add(S, "CAKE", 200, 120);
      yield* to(p, { y: 187 }, 0.5, bounce);
      S.say("And she has a cake. It was only the plate that was missing.");
      S.cue("yay");
      mood(h, "happy", "up");
      mood(m, "happy", "up");
      lose(S, "PLATE");
      S.has = "";
      yield* wait(2.5);
      S.out = true;
    },
    *PLATE(S) {
      const m = S.others.mum;
      lose(S, "PLATE");
      yield* take(S, "PLATE", 0.4);
      mood(S.hero, "sad", "carry");
      S.say("“There was a cake on it,” he says. “And before that, a cow.”");
      yield* wait(2.3);
      yield* tells(S, m, "“A clean plate! You have never done that before.”", 2.1, "happy");
    },
    *SERPENT(S) {
      yield* take(S, "SERPENT", 0.5);
      const p = let_go(S);
      yield* arc(p, 170, FLOOR, 20, 0.4);
      S.cue("beast");
      S.say("Mother is on the lamp. He didn't know she could do that.");
      const m = S.others.mum;
      mood(m, "wow", "up");
      yield* arc(m, 236, 176, 60, 0.4);
      yield* wait(1.4);
      yield* to(p, { x: -60 }, 1, even);
      gone(S, p, false);
      yield* arc(m, 264, FLOOR, 20, 0.4);
    },
    PET: says("PET", "“Is that Doug? He has grown,” says Mother."),
  },
  stuck: (S) =>
    S.did.empty
      ? ["Somebody who is here. There is a word for that, and he knows it already.", "PRESENT"]
      : ["A birthday, and he comes with an empty plate. It began so well this morning.", "PRESENT"],
  /* the word that helps is one he has just used */
  soon: (S) => S.did.empty,
  ways: [["PRESENT", "PRESENT"]],
};
export const mother: { title: string; blurb: string; levels: Scene[] }[] = [
  {
    title: "Something for Mother",
    blurb: "What he gets, he keeps. A tap uses it.",
    levels: [birthday, cow, moon, milk, wings],
  },
  {
    title: "Swapped",
    blurb: "Every swap is the best one so far.",
    levels: [mud, toll, soup, wood, mum],
  },
];
