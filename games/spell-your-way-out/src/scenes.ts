// The escape, scene by scene: what is there, and what the words do in it.
import { box, C, curve, done, line, mix, oval, poly, rod, spot, words as text } from "./art.ts";
import type { Body, G } from "./art.ts";
import * as P from "./places.ts";
import {
  add,
  arc,
  both,
  bounce,
  drop,
  even,
  FLOOR,
  gone,
  guest,
  leave,
  let_go,
  mood,
  soft,
  take,
  to,
  usual,
  wait,
  wakes,
  walk,
} from "./stage.ts";
import type { Script, Stage } from "./stage.ts";
type Do = (S: Stage) => Script;
export interface Scene {
  id: string;
  name: string;
  letters: string;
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
  /** Words that get him out, each in its order. The test tries them. */
  ways: string[][];
}
const other = (look: string, x: number, more: Partial<Body> = {}): Body => ({
  look,
  x,
  y: FLOOR,
  face: -1,
  pose: "stand",
  mood: "fine",
  t: 0,
  ...more,
});
const sleeper = (x: number, face = -1) => other("guard", x, { pose: "sleep", mood: "asleep", face });
function* off(S: Stage, x = 420): Script {
  mood(S.hero, "happy");
  yield* walk(S.hero, x, 130);
  S.hero.hide = true;
  S.out = true;
}
/** Through a door in the wall. */
function* through(S: Stage, x: number): Script {
  mood(S.hero, "happy");
  yield* walk(S.hero, x, 110);
  S.cue("shut");
  yield* to(S.hero, { size: 0.86 }, 0.25);
  S.hero.hide = true;
  S.hero.size = 1;
  yield* wait(0.3);
  S.out = true;
}
function* creep(S: Stage, x: number): Script {
  mood(S.hero, "sly");
  yield* walk(S.hero, x, 62, "sneak");
  mood(S.hero, "sly", "stand");
}
const open = (S: Stage, sec = 0.6) => to(S.v, { door: 1 }, sec);
/** Usual, but with other words. */
const says = (word: string, line: string): Do =>
  function* (S) {
    const s = usual(S, word),
      was = S.say.bind(S);
    S.say = (t, n) => was(t === "" ? t : line, n);
    yield* s;
    S.say = was;
  };
const lamp = (g: G, x: number, y: number) => {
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
const stool = (g: G, x: number, h = 20) => {
  for (const q of [-10, 10]) rod(g, [x + q * 0.7, 250 - h, x + q, 249], C.wood, 3);
  box(g, x - 15, 250 - h - 3, 30, 6, 2);
  done(g, C.wood);
};
const crack = (g: G, x: number, y: number) =>
  line(g, [x, y, x + 7, y + 9, x + 3, y + 17, x + 12, y + 28], "rgba(35,18,59,.35)", 2.4);

/* ---------- 1 the cell ---------- */
const keys: Scene = {
  id: "cell",
  name: "The cell",
  letters: "KEYS",
  intro: "He took the wrong hat by mistake. Now he sits here.",
  start: (S) => {
    S.hero.x = 110;
  },
  back: (g, S) => {
    P.room(g, "#7d74a8", "#736a9d", "#5b4f86", "#6d609b");
    P.window_(g, 60, 120, 44, 40);
    for (const q of [50, 60, 70]) rod(g, [q, 98, q, 142], C.iron, 3);
    box(g, 14, 214, 62, 9, 2);
    done(g, C.wood);
    line(g, [18, 223, 18, 249], C.ink, 4);
    line(g, [72, 223, 72, 249], C.ink, 4);
    crack(g, 170, 90);
    for (let i = 0; i < 9; i++)
      line(
        g,
        [128 + (i % 5) * 7 + (i > 4 ? 42 : 0), 150, 128 + (i % 5) * 7 + (i > 4 ? 42 : 0), 166],
        "rgba(255,255,255,.4)",
        2.4,
      );
    P.door(g, 272, S.v.door ?? 0, "bars");
  },
  words: {
    *KEY(S) {
      yield* take(S, "KEY");
      yield* walk(S.hero, 232);
      S.hero.pose = "reach";
      S.cue("lock", 262, 190);
      yield* wait(0.5);
      S.hero.hold = undefined;
      S.say("It fits!");
      S.cue("creak");
      yield* open(S);
      yield* through(S, 284);
    },
    *KEYS(S) {
      yield* take(S, "KEY");
      yield* walk(S.hero, 232);
      for (let i = 1; i < 6; i++) {
        S.hero.pose = "reach";
        S.cue(i < 5 ? "tick" : "lock", 262, 190);
        S.say(["Not this one.", "Not this one.", "That's for a bicycle.", "Not this one.", "This one!"][i - 1], 1);
        mood(S.hero, i < 5 ? "angry" : "happy");
        yield* wait(0.45);
      }
      S.hero.hold = undefined;
      S.cue("creak");
      yield* open(S);
      yield* through(S, 284);
    },
  },
  stuck: () => ["The door is locked. What opens a lock?", "KEY"],
  ways: [["KEY"], ["KEYS"]],
};
/* ---------- 2 the window ---------- */
const swap: Scene = {
  id: "window",
  name: "The window",
  letters: "SWAP",
  intro: "Next room, next problem: iron bars.",
  start: (S) => {
    S.hero.x = 80;
  },
  back: (g, S, t) => {
    P.room(g, "#7f8fb5", "#7585ab", "#54608c", "#6673a0");
    P.window_(g, 262, 155, 82, 70);
    const k = S.v.bars ?? 0;
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(232 + i * 20, 118 + k * k * 132);
      g.rotate(k * (i - 1.5) * 0.7);
      rod(g, [0, 0, 0, 74 - k * 34], C.iron, 4);
      g.restore();
    }
    curve(g, "M-13 0C-13 -20 13 -20 13 0Z", 150, 250, C.ink, 0);
    if (t % 5 < 2 && !S.v.paw) for (const q of [-4, 4]) (oval(g, 150 + q, 243, 1.7), done(g, C.gold, 0));
    crack(g, 110, 100);
  },
  words: {
    *SAW(S) {
      yield* take(S, "SAW");
      yield* walk(S.hero, 222);
      S.hero.pose = "carry";
      for (let i = 0; i < 6; i++) {
        S.cue("saw", 250, 160);
        yield* to(S.hero, { x: 222 + (i % 2 ? 0 : 7) }, 0.17);
      }
      S.hero.hold = undefined;
      S.cue("clank", 262, 240);
      yield* to(S.v, { bars: 1 }, 0.5, drop);
      S.say("Fresh air!");
      mood(S.hero, "happy", "up");
      yield* wait(0.5);
      yield* both(arc(S.hero, 262, 186, 50, 0.6), to(S.hero, { size: 0.8 }, 0.6));
      S.hero.hide = true;
      S.cue("land");
      yield* wait(0.4);
      S.out = true;
    },
    *PAW(S) {
      yield* walk(S.hero, 112);
      S.v.paw = 1;
      const p = add(S, "PAW", 150, 262);
      yield* to(p, { y: 236 }, 0.4);
      S.say("“Pleased to meet you.”");
      mood(S.hero, "happy", "reach");
      for (let i = 0; i < 4; i++) yield* to(p, { y: i % 2 ? 236 : 230 }, 0.16);
      yield* wait(0.8);
      yield* to(p, { y: 266 }, 0.3);
      gone(S, p, false);
      S.v.paw = 0;
    },
  },
  stuck: () => ["Those bars. If only he could cut them.", "SAW"],
  ways: [["SAW"]],
};
/* ---------- 3 high up ---------- */
const opera: Scene = {
  id: "high",
  name: "High up",
  letters: "OPERA",
  intro: "Out! Only a little higher than expected.",
  start: (S) => {
    Object.assign(S.hero, { x: 78, y: 108 });
    S.v.edge = 128;
    S.others.guard = sleeper(-60);
  },
  back: (g, S, t) => {
    P.night(g);
    P.clouds(g, t, 160, "rgba(140,150,220,.35)", 6);
    g.fillStyle = "#3a4488";
    for (let i = 0; i < 6; i++) g.fillRect(150 + i * 40, 226 - spot(i, 3) * 22, 32, 40);
    P.ground(g, "#4b6a5c", "#7fae6a", 250);
    P.bricks(g, "#7d74a8", "#736a9d", 0, P.TOP, 104, P.LOW - P.TOP);
    line(g, [104, P.TOP, 104, 250], C.ink, 3);
    box(g, 26, 34, 52, 74, [24, 24, 0, 0]);
    done(g, "#2b2a5e");
    box(g, -10, 108, 138, 13, 2);
    done(g, "#9a94b4");
    rod(g, [116, 107, 116, 88], C.iron, 3);
    const k = S.v.rope ?? 0;
    if (k) {
      rod(g, [116, 91, 134, 100, 134, 100 + 146 * k], C.woodL, 3.4);
      oval(g, 116, 92, 5);
      done(g, C.woodL, 2);
    }
  },
  words: {
    *ROPE(S) {
      yield* take(S, "ROPE");
      yield* walk(S.hero, 98);
      S.hero.hold = undefined;
      mood(S.hero, "fine", "reach");
      S.say("A knot, another knot…");
      S.cue("tick");
      yield* wait(0.5);
      S.cue("whoosh");
      yield* to(S.v, { rope: 1 }, 0.5, bounce);
      mood(S.hero, "happy", "climb");
      yield* to(S.hero, { x: 131 }, 0.3);
      S.cue("slide");
      yield* to(S.hero, { y: 250 }, 1.6);
      S.cue("land", 134, 250);
      yield* off(S);
    },
    *APE(S) {
      yield* take(S, "APE", 0.3);
      const p = let_go(S);
      yield* arc(p, 104, 108, 12, 0.3);
      S.cue("beast");
      yield* to(p, { x: 134 }, 0.3);
      yield* to(p, { y: 250 }, 1, even);
      S.say("For an ape this is no problem at all.");
      mood(S.hero, "sad", "shrug");
      yield* to(p, { x: 400 }, 1.7, even);
      gone(S, p, false);
      yield* wait(0.4);
    },
    *PEAR(S) {
      yield* take(S, "PEAR");
      for (let i = 0; i < 3; i++) {
        S.cue("bite", S.hero.x + 14, S.hero.y - 52);
        yield* wait(0.25);
      }
      const p = let_go(S, { s: 0.6 });
      yield* arc(p, 170, 250, 30, 1, 5);
      S.cue("tick");
      S.say("It took the core quite a while to get down.");
      mood(S.hero, "wow");
      yield* wait(1.7);
      gone(S, p);
    },
    *OAR(S) {
      yield* take(S, "OAR", 0.4);
      mood(S.hero, "happy", "row");
      S.say("Row, row… the air is too thin.");
      S.cue("whoosh");
      yield* wait(1.9);
    },
  },
  stuck: () => ["It's a long way down. He'd need something to climb down on.", "ROPE"],
  ways: [["ROPE"]],
};
/* ---------- 4 the dog ---------- */
const bone: Scene = {
  id: "dog",
  name: "The dog",
  letters: "BONEST",
  intro: "The gate is open. The dog is awake.",
  start: (S) => {
    S.hero.x = 62;
    S.dogs.dog = { x: 226, y: FLOOR, face: -1, pose: "sit", t: 0 };
  },
  rest: (S) => Object.assign(S.dogs.dog, { x: 226, y: FLOOR, face: -1, pose: "sit" }),
  back: (g, S) => {
    P.night(g);
    P.bricks(g, "#6a5a9c", "#61528f", 0, 110, 360, 140);
    line(g, [0, 110, 360, 110], C.ink, 3);
    P.ground(g, "#4b6a5c", "#7fae6a");
    P.door(g, 314, 1, "gate", 250, 118, "#8fd0f5");
    curve(g, "M-26 0V-30L0 -50L26 -30V0Z", 160, 250, C.redD);
    curve(g, "M-12 0V-14C-12 -30 12 -30 12 -14V0Z", 160, 250, C.ink, 0);
    text(g, "BRUNO", 160, 214, 11, "#fff", 0);
  },
  words: {
    *BONE(S) {
      const d = S.dogs.dog;
      yield* take(S, "BONE");
      S.hero.face = -1;
      const p = let_go(S);
      S.cue("whoosh");
      d.pose = "run";
      yield* both(arc(p, -70, 240, 70, 1, 8), to(d, { x: 110 }, 1, even));
      yield* to(d, { x: -60 }, 0.8, even);
      S.say("Fetch! And don't bring it back.");
      S.hero.face = 1;
      gone(S, p, false);
      yield* wait(0.5);
      yield* off(S);
    },
    *STONE(S) {
      const d = S.dogs.dog;
      yield* take(S, "STONE");
      const p = let_go(S);
      yield* arc(p, 150, 240, 40, 0.6, 3);
      S.cue("thud", 150, 245);
      d.pose = "run";
      yield* to(d, { x: 168 }, 0.4, even);
      yield* both(to(d, { x: 92 }, 0.7, even), to(p, { x: 72, y: 226 }, 0.7, even));
      d.pose = "sit";
      S.say("He brings it back. Again! Again!");
      S.cue("bark", d.x, 215);
      yield* wait(1.4);
      gone(S, p);
      d.face = 1;
      d.pose = "run";
      yield* to(d, { x: 226 }, 0.8, even);
    },
    *NOTE(S) {
      const d = S.dogs.dog;
      yield* take(S, "NOTE");
      yield* walk(S.hero, 160);
      S.hero.pose = "reach";
      yield* wait(0.6);
      S.cue("bite", 200, 215);
      S.hero.hold = undefined;
      d.pose = "bark";
      S.say("The dog has read it. In one bite.");
      mood(S.hero, "wow", "shrug");
      yield* wait(1.4);
    },
    *TOE(S) {
      const d = S.dogs.dog;
      yield* take(S, "TOE", 0.4);
      d.pose = "run";
      yield* to(d, { x: 92 }, 0.8, even);
      d.pose = "eat";
      S.hero.hold = undefined;
      S.say("Hee! Stop it! That tickles!");
      S.cue("laugh");
      mood(S.hero, "happy", "laugh");
      yield* wait(1.8);
      d.face = 1;
      d.pose = "run";
      yield* to(d, { x: 226 }, 0.9, even);
    },
    *NET(S) {
      const d = S.dogs.dog;
      yield* take(S, "NET");
      const p = let_go(S);
      yield* arc(p, 218, 222, 50, 0.6);
      p.s = 1.6;
      d.pose = "bark";
      S.cue("bark", d.x, 215);
      yield* wait(0.7);
      S.cue("bite", 226, 222);
      gone(S, p);
      S.say("It was a good net. For three seconds.");
      mood(S.hero, "wow", "shrug");
      yield* wait(1.5);
    },
  },
  stuck: () => ["The dog looks hungry. What does a dog love most?", "BONE"],
  ways: [["BONE"]],
};
/* ---------- 5 the wall ---------- */
const spring: Scene = {
  id: "wall",
  name: "The wall",
  letters: "SPRING",
  intro: "Only this one wall. It's quite a wall.",
  start: (S) => {
    S.hero.x = 74;
  },
  back: (g, _S, t) => {
    P.night(g);
    P.clouds(g, t, 130, "rgba(140,150,220,.35)", 6);
    P.ground(g, "#4b6a5c", "#7fae6a");
    P.bricks(g, "#8d7fb8", "#8274ad", 236, 34, 46, 216);
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.strokeRect(236, 34, 46, 216);
    box(g, 230, 26, 58, 12, 2);
    done(g, "#9a94b4");
    for (let i = 0; i < 5; i++) line(g, [234 + i * 12, 26, 238 + i * 12, 14, 242 + i * 12, 26], C.ironL, 2.4);
  },
  words: {
    *SPRING(S) {
      yield* take(S, "SPRING");
      yield* walk(S.hero, 160);
      const p = let_go(S);
      yield* to(p, { x: 194, y: 234 }, 0.25);
      p.s = 1.3;
      mood(S.hero, "sly");
      yield* wait(0.3);
      yield* arc(S.hero, 194, 222, 40, 0.4);
      S.cue("boing", 194, 230);
      S.say("Wheeee!");
      mood(S.hero, "happy", "fall");
      yield* arc(S.hero, 330, 250, 238, 1.4, Math.PI * 2);
      S.hero.rot = 0;
      S.cue("land", 330, 250);
      S.hero.pose = "kneel";
      yield* wait(0.4);
      yield* off(S);
    },
    *PIG(S) {
      yield* take(S, "PIG", 0.4);
      const p = let_go(S);
      yield* arc(p, 200, 250, 30, 0.5);
      S.cue("beast");
      yield* walk(S.hero, 176);
      mood(S.hero, "sly");
      yield* arc(S.hero, 200, 222, 26, 0.4);
      S.hero.pose = "up";
      S.say("One pig higher. Seven more pigs, and he's over.");
      yield* wait(1.9);
      yield* arc(S.hero, 170, 250, 14, 0.3);
      yield* to(p, { x: -50 }, 1.2, even);
      gone(S, p, false);
    },
    *RING(S) {
      yield* take(S, "RING", 0.4);
      yield* walk(S.hero, 196);
      mood(S.hero, "love", "kneel");
      S.say("The wall says nothing. It needs time.");
      yield* wait(2.1);
    },
    *SING(S) {
      mood(S.hero, "sing", "up");
      S.say("La la laaa!");
      S.cue("sing");
      yield* wait(1.1);
      const p = add(S, "SKATE", 380, 40);
      yield* arc(p, S.hero.x + 4, 190, 40, 0.8, -9);
      S.cue("thud", S.hero.x, 190);
      mood(S.hero, "dizzy", "hop");
      S.say("Somebody doesn't like music.");
      yield* arc(p, S.hero.x + 34, 244, 20, 0.3);
      yield* wait(1.2);
      gone(S, p);
    },
  },
  stuck: () => ["Too high to climb. But what if he could jump very, very high?", "SPRING"],
  ways: [["SPRING"]],
};
/* ---------- 6 the guard room ---------- */
const magnet: Scene = {
  id: "guard",
  name: "The guard room",
  letters: "MAGNET",
  intro: "He jumped a little too far. It's a cell again, but with company.",
  start: (S) => {
    S.hero.x = 66;
    S.others.guard = sleeper(268);
    S.v.key = 0;
  },
  back: (g, S) => {
    P.room(g, "#a08a6c", "#957f62", "#6d5a52", "#816c60");
    lamp(g, 268, 70);
    P.door(g, 334, 0, "wood", 250, 112);
    box(g, 206, 120, 22, 9, 2);
    done(g, C.wood);
    stool(g, 264, 18);
    if (!S.v.key) line(g, [217, 128, 217, 136], C.ink, 2.4);
  },
  front: (g, S) => {
    /* the bars of the cell are in front of him */
    const k = S.v.door ?? 0;
    for (let i = 0; i < 11; i++) {
      const x = 8 + i * 15,
        gate = i > 6;
      if (gate && k > 0.5) continue;
      rod(g, [x, P.TOP, x, 250], C.iron, 3.4);
    }
    rod(g, [0, 66, 162, 66], C.iron, 4);
    if (k <= 0.5) {
      box(g, 146, 164, 18, 24, 3);
      done(g, C.gold);
      oval(g, 155, 175, 3);
      done(g, C.ink, 0);
    }
    if (!S.v.key) {
      g.save();
      g.translate(217, 146);
      g.rotate(Math.PI / 2);
      g.scale(0.8, 0.8);
      keyDraw(g);
      g.restore();
    }
  },
  words: {
    *MAGNET(S) {
      yield* take(S, "MAGNET");
      yield* walk(S.hero, 112);
      S.hero.pose = "reach";
      S.cue("hum");
      yield* wait(0.5);
      S.v.key = 1;
      const k = add(S, "KEY", 217, 146, { rot: 1.57 });
      yield* to(k, { x: 142, y: 210, rot: 0 }, 0.5, drop);
      S.cue("clank", 142, 210);
      S.say("Got it! And the guard's belt is coming too…");
      yield* to(S.others.guard, { x: 246 }, 0.8);
      gone(S, k, false);
      S.hero.hold = "KEY";
      yield* wait(0.5);
      S.cue("lock", 155, 180);
      S.v.door = 1;
      yield* wait(0.4);
      S.hero.hold = undefined;
      yield* creep(S, 236);
      yield* wait(0.3);
      yield* creep(S, 300);
      yield* through(S, 334);
    },
    *GNAT(S) {
      yield* take(S, "GNAT", 0.3);
      const p = let_go(S);
      yield* to(p, { x: 230, y: 150 }, 0.7);
      yield* to(p, { x: 258, y: 200 }, 0.6);
      S.say("Eeeee… right to his nose.");
      yield* wait(0.8);
      gone(S, p, false);
      S.cue("sneeze", 255, 200);
      S.shake = 9;
      yield* wakes(S, S.others.guard, 1.6);
    },
    *TEA(S) {
      yield* take(S, "TEA");
      yield* walk(S.hero, 118);
      S.hero.pose = "reach";
      const p = let_go(S);
      yield* to(p, { x: 226, y: 240 }, 0.8);
      yield* wait(0.3);
      S.cue("bite", 240, 205);
      S.say("He drinks it in his sleep. Two sugars, please.");
      mood(S.hero, "wow", "shrug");
      yield* wait(1.8);
      gone(S, p);
    },
    *NET(S) {
      yield* take(S, "NET");
      yield* walk(S.hero, 122);
      for (let i = 0; i < 3; i++) {
        S.hero.pose = "reach";
        S.cue("whoosh");
        yield* wait(0.4);
        S.hero.pose = "carry";
        yield* wait(0.25);
      }
      S.say("One metre short. Always one metre short.");
      mood(S.hero, "sad");
      yield* wait(1.3);
    },
  },
  stuck: () => ["The key hangs over there. It's made of iron…", "MAGNET"],
  ways: [["MAGNET"]],
};
const keyDraw = (g: G) => {
  rod(g, [-4, 0, 18, 0], C.gold, 3.4);
  rod(g, [12, 0, 12, 7], C.gold, 3);
  rod(g, [18, 0, 18, 8], C.gold, 3);
  oval(g, -11, 0, 8);
  done(g, C.gold);
  oval(g, -11, 0, 3);
  done(g, C.ink, 0);
};
/* ---------- 7 the dark ---------- */
function* readsMap(S: Stage): Script {
  S.hero.hold = "MAP";
  mood(S.hero, "happy", "carry");
  S.say("The middle door! The others are cupboards.");
  yield* wait(1.4);
  S.hero.hold = undefined;
  yield* walk(S.hero, 214);
  S.cue("creak");
  yield* open(S, 0.4);
  yield* through(S, 226);
}
const palme: Scene = {
  id: "dark",
  name: "The dark",
  letters: "PALME",
  intro: "Pitch dark. Something is breathing. It's him.",
  start: (S) => {
    S.hero.x = 56;
    S.v.light = 0;
  },
  back: (g, S) => {
    P.room(g, "#7f8fb5", "#7585ab", "#54608c", "#6673a0");
    P.door(g, 142, 0, "wood", 250, 108);
    P.door(g, 226, S.v.door ?? 0, "wood", 250, 108);
    P.door(g, 310, 0, "wood", 250, 108);
  },
  front: (g, S, t) => {
    const k = S.v.light ?? 0;
    if (k < 1) {
      const r = mix(62, 420, k),
        q = g.createRadialGradient(S.hero.x + 8, S.hero.y - 40, r * 0.45, S.hero.x + 8, S.hero.y - 40, r);
      q.addColorStop(0, "rgba(12,8,34,0)");
      q.addColorStop(1, `rgba(12,8,34,${0.965 * (1 - k * 0.5)})`);
      g.fillStyle = q;
      g.fillRect(0, P.TOP, 360, P.LOW - P.TOP);
      if (k < 0.2)
        for (const [x, y, c] of [
          [170, 236, C.gold],
          [262, 130, "#ff8a70"],
          [324, 226, C.gold],
        ] as const)
          if ((t + x) % 4 > 0.25) for (const q of [-4, 4]) (oval(g, x + q, y, 2.2), done(g, c, 0));
    }
  },
  rest: (S) => {
    S.v.light = S.did.light ? 1 : 0;
  },
  words: {
    *LAMP(S) {
      yield* take(S, "LAMP");
      S.cue("lit");
      yield* to(S.v, { light: 1 }, 0.7);
      S.did.light = true;
      if (S.did.map) {
        yield* wait(0.4);
        yield* readsMap(S);
        return;
      }
      S.say("Light! And three doors that all look the same.");
      yield* wait(2);
    },
    *MAP(S) {
      yield* take(S, "MAP");
      if (S.did.light) {
        yield* readsMap(S);
        return;
      }
      S.did.map = true;
      mood(S.hero, "sad", "carry");
      S.say("Too dark to read. He puts it in his pocket.");
      yield* wait(2);
    },
    *PAL(S) {
      yield* wait(0.4);
      S.say(S.did.light ? "A pal! He can't stay." : "“Is that you?” “Is that YOU?”");
      yield* guest(S, "pal", 108);
      mood(S.others.guest, "happy", "up");
      mood(S.hero, "happy", "up");
      S.cue("talk");
      yield* wait(1.4);
      yield* leave(S);
    },
  },
  stuck: (S) =>
    S.did.light
      ? ["Three doors. Which one? If only he knew this place.", "MAP"]
      : ["He can't see his own hand. First of all he needs light.", "LAMP"],
  ways: [
    ["LAMP", "MAP"],
    ["MAP", "LAMP"],
  ],
};
/* ---------- 8 the squeaky door ---------- */
const pillow: Scene = {
  id: "squeak",
  name: "The squeaky door",
  letters: "PILLOW",
  intro: "The door squeaks. The guard sleeps right next to it.",
  start: (S) => {
    S.hero.x = 58;
    S.others.guard = sleeper(212);
  },
  back: (g, S) => {
    P.room(g, "#a08a6c", "#957f62", "#6d5a52", "#816c60");
    lamp(g, 140, 60);
    P.door(g, 304, S.v.door ?? 0, "wood");
    if (!S.out && !S.v.oil)
      for (const y of [148, 230])
        for (const q of [0, 1])
          line(g, [262 - q * 6, y - 6 - q * 3, 258 - q * 6, y, 262 - q * 6, y + 6 + q * 3], "rgba(255,255,255,.35)", 2);
    stool(g, 208, 18);
    text(g, "SSH!", 90, 130, 20, "#fff6df", 0);
  },
  words: {
    *OIL(S) {
      yield* take(S, "OIL");
      yield* creep(S, 246);
      S.hero.pose = "reach";
      for (let i = 0; i < 3; i++) {
        S.cue("drip", 272, 160 + i * 30);
        yield* wait(0.35);
      }
      S.v.oil = 1;
      S.hero.hold = undefined;
      S.say("…not a sound.");
      yield* open(S, 0.9);
      yield* creep(S, 290);
      yield* through(S, 306);
    },
    *PILLOW(S) {
      yield* take(S, "PILLOW");
      yield* creep(S, 178);
      S.hero.pose = "reach";
      yield* wait(0.4);
      const p = let_go(S, { back: true });
      yield* to(p, { x: 222, y: 204 }, 0.4);
      S.others.guard.mood = "asleep";
      S.cue("snore", 212, 190);
      S.say("Now nothing will wake him. Not even this door.");
      yield* wait(1.2);
      yield* creep(S, 254);
      S.cue("squeak");
      yield* open(S, 0.9);
      yield* wait(0.3);
      yield* through(S, 306);
    },
    *LIP(S) {
      yield* take(S, "LIP");
      yield* creep(S, 180);
      S.hero.hold = undefined;
      S.cue("kiss", 206, 196);
      mood(S.hero, "love");
      S.say("“Night, Mum,” mumbles the guard.");
      yield* wait(1.9);
    },
    *OWL(S) {
      yield* take(S, "OWL", 0.4);
      const p = let_go(S);
      yield* arc(p, 150, 120, 30, 0.6);
      S.cue("hoot");
      S.say("HOO!");
      yield* wait(0.4);
      yield* wakes(S, S.others.guard, 1.5);
      yield* to(p, { x: -40, y: 20 }, 0.7);
      gone(S, p, false);
    },
    *PLOW(S) {
      yield* take(S, "PLOW", 0.4);
      S.cue("clank");
      for (let i = 0; i < 5; i++) {
        S.shake = 5;
        S.cue("dig", S.hero.x + 24, 250);
        yield* to(S.hero, { x: S.hero.x + 11 }, 0.2);
      }
      S.say("Neat furrows. Lots of noise.");
      yield* wakes(S, S.others.guard, 1.7);
    },
  },
  stuck: () => ["Those hinges! They'd need a drop of something.", "OIL"],
  ways: [["OIL"], ["PILLOW"]],
};
/* ---------- 9 the kitchen ---------- */
const apron: Scene = {
  id: "kitchen",
  name: "The kitchen",
  letters: "APRON",
  intro: "“Only kitchen staff in here!” says the cook.",
  start: (S) => {
    S.hero.x = 58;
    S.others.cook = other("cook", 196, { pose: "folded", mood: "angry" });
  },
  rest: (S) => mood(S.others.cook, "angry", "folded"),
  back: (g, S, t) => {
    P.room(g, "#f0dcae", "#e6d09e", "#a8744a", "#bd875a");
    box(g, 118, 192, 58, 58, 3);
    done(g, "#6d5a6e");
    box(g, 126, 210, 42, 26, 3);
    done(g, "#ff8a3a");
    box(g, 126, 168, 42, 24, [2, 2, 8, 8]);
    done(g, C.ironL);
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.5 + i / 3) % 1;
      oval(g, 147 + Math.sin(t * 2 + i) * 4, 162 - q * 34, 4 + q * 7);
      g.fillStyle = `rgba(255,255,255,${0.8 * (1 - q)})`;
      g.fill();
    }
    line(g, [40, 110, 240, 110], C.ink, 4);
    for (const [x, c] of [
      [60, C.redD],
      [88, "#4c4a68"],
      [214, C.gold],
    ] as const) {
      line(g, [x, 110, x, 122], C.ink, 2.4);
      oval(g, x, 133, 12);
      done(g, c);
    }
    P.door(g, 304, S.v.door ?? 0, "wood");
  },
  words: {
    *APRON(S) {
      yield* take(S, "APRON", 0.4);
      S.hero.hold = undefined;
      S.hero.wear = "APRON";
      S.cue("pop", S.hero.x, 200);
      mood(S.hero, "happy");
      yield* wait(0.5);
      const c = S.others.cook;
      mood(c, "happy", "up");
      S.say("“There you are! You're late! Take out the rubbish!”");
      S.cue("talk");
      yield* wait(1.7);
      yield* both(walk(S.hero, 262, 90), to(c, { x: 176 }, 0.8));
      c.face = 1;
      S.cue("creak");
      yield* open(S, 0.4);
      yield* through(S, 308);
    },
    *PAN(S) {
      yield* take(S, "PAN");
      yield* walk(S.hero, 134);
      S.hero.hold = undefined;
      const c = S.others.cook;
      c.hold = "PAN";
      mood(c, "happy", "carry");
      S.say("“My pan! I've been looking for that!”");
      S.cue("talk");
      yield* wait(1.7);
      S.say("“And now out.”");
      mood(c, "angry", "folded");
      c.hold = undefined;
      yield* wait(1.1);
    },
    *OAR(S) {
      yield* take(S, "OAR");
      yield* walk(S.hero, 122);
      S.hero.hold = undefined;
      const c = S.others.cook;
      c.hold = "OAR";
      mood(c, "happy", "row");
      S.say("The cook stirs the soup with it. Much better.");
      yield* wait(2.1);
      c.hold = undefined;
    },
    *NAP(S) {
      mood(S.hero, "asleep", "sleep");
      S.cue("snore", S.hero.x, 200);
      yield* wait(0.9);
      const c = S.others.cook;
      yield* walk(c, 92, 130);
      S.cue("clank", 70, 200);
      S.say("“No sleeping in my kitchen!”");
      mood(S.hero, "wow", "hop");
      mood(c, "angry", "up");
      yield* wait(1.3);
      yield* walk(c, 196, 130);
      c.face = -1;
    },
  },
  stuck: () => ["Only kitchen staff. What does kitchen staff wear?", "APRON"],
  ways: [["APRON"]],
};
/* ---------- 10 the chase ---------- */
const soap: Scene = {
  id: "chase",
  name: "The chase",
  letters: "SOAPUM",
  intro: "Seen! Now they are both out of breath. For a moment.",
  start: (S) => {
    Object.assign(S.hero, { x: 236, face: -1 });
    S.others.guard = other("guard", 66, { face: 1, mood: "angry", pose: "laugh" });
  },
  rest: (S) =>
    Object.assign(S.others.guard, {
      x: 66,
      y: FLOOR,
      face: 1,
      mood: "angry",
      pose: "laugh",
      rot: 0,
      hold: undefined,
      hide: false,
    }),
  back: (g, S) => {
    P.room(g, "#8fae9c", "#84a391", "#5a7466", "#6d8a7a");
    for (const x of [40, 180]) {
      box(g, x, 96, 60, 44, 2);
      done(g, C.gold, 3);
      box(g, x + 6, 102, 48, 32, 1);
      done(g, x === 40 ? "#bfe8ff" : "#ffd0c0", 2);
      if (x === 40) (poly(g, [50, 132, 66, 110, 86, 132]), done(g, C.green, 1.6));
      else (oval(g, 210, 118, 9), done(g, C.redD, 1.6));
    }
    P.door(g, 326, S.v.door ?? 0, "iron", 250, 112);
  },
  words: {
    *SOAP(S) {
      const c = S.others.guard;
      yield* take(S, "SOAP");
      const p = let_go(S);
      yield* arc(p, 150, 244, 20, 0.4);
      S.cue("squish", 150, 244);
      mood(S.hero, "sly");
      yield* wait(0.3);
      c.pose = "walk";
      S.cue("step");
      yield* to(c, { x: 142 }, 0.6, even);
      S.cue("slide");
      mood(c, "wow", "fall");
      S.say("Whoooa!");
      gone(S, p);
      yield* both(to(c, { x: 326 }, 0.8, even), to(c, { rot: 1.2 }, 0.8), to(S.hero, { x: 206 }, 0.4));
      S.v.door = 1;
      c.hide = true;
      S.shake = 12;
      S.cue("thud", 326, 220);
      yield* wait(0.4);
      yield* to(S.v, { door: 0 }, 0.3);
      S.cue("shut");
      S.say("The broom cupboard. It locks by itself.");
      mood(S.hero, "happy", "up");
      yield* wait(1.3);
      yield* off(S, -60);
    },
    *SOUP(S) {
      const c = S.others.guard;
      yield* take(S, "SOUP");
      yield* walk(S.hero, 126);
      S.hero.hold = undefined;
      c.hold = "SOUP";
      mood(c, "happy", "carry");
      S.cue("bite", 84, 200);
      S.say("“Oh. Thanks.” Slurp. “Where were we?”");
      yield* wait(2);
      c.hold = undefined;
      mood(c, "angry", "walk");
      mood(S.hero, "wow");
      yield* both(walk(S.hero, 236, 170), to(c, { x: 130 }, 0.6, even));
      yield* walk(c, 66, 130);
    },
    *MOP(S) {
      const c = S.others.guard;
      yield* take(S, "MOP", 0.4);
      mood(S.hero, "happy", "row");
      S.hero.hold = "MOP";
      yield* to(S.hero, { x: 176 }, 1);
      S.cue("squish", 160, 246);
      mood(c, "fine", "stand");
      S.say("The guard waits politely until the floor is dry.");
      yield* wait(2.1);
    },
    *PUMA(S) {
      const c = S.others.guard,
        p = add(S, "PUMA", -40, 250);
      S.cue("roar");
      mood(S.hero, "wow", "up");
      mood(c, "wow", "up");
      S.say("For three seconds they are best friends.");
      yield* both(to(p, { x: 410 }, 2, even), to(c, { y: 212 }, 0.3), to(S.hero, { y: 212 }, 0.3));
      gone(S, p, false);
      yield* both(to(c, { y: 250 }, 0.2), to(S.hero, { y: 250 }, 0.2));
      yield* wait(0.5);
    },
    *SUMO(S) {
      yield* guest(S, "sumo", 150);
      S.shake = 10;
      S.cue("thud", 150, 250);
      mood(S.hero, "wow", "hop");
      S.others.guard.mood = "wow";
      S.say("A wall with a heart. But he has training at five.");
      yield* wait(2);
      yield* leave(S);
    },
  },
  stuck: () => ["The guard will run at him. If only the floor were slippery.", "SOAP"],
  ways: [["SOAP"]],
};
/* ---------- 11 the laundry ---------- */
const basket: Scene = {
  id: "laundry",
  name: "The laundry",
  letters: "BASKET",
  intro: "The washing goes out through the hatch. The dog looks after it.",
  start: (S) => {
    S.hero.x = 54;
    S.dogs.dog = { x: 176, y: FLOOR, face: -1, pose: "sit", t: 0 };
  },
  rest: (S) =>
    Object.assign(S.dogs.dog, { x: 176, y: FLOOR, face: S.did.fed ? 1 : -1, pose: S.did.fed ? "eat" : "sit" }),
  back: (g, S, t) => {
    P.room(g, "#a8c4d8", "#9db9cd", "#5f7f94", "#7495a8");
    line(g, [0, 92, 360, 78], C.ink, 2.4);
    for (const [x, c] of [
      [30, "#fff"],
      [80, "#ff9d3c"],
      [130, "#fff"],
      [184, C.blue],
    ] as const) {
      const s = Math.sin(t * 1.4 + x) * 2;
      curve(g, `M0 0H30L${30 + s} 40H${s}Z`, x, 90 - x * 0.04, c);
    }
    box(g, 222, 214, 140, 12, 5);
    done(g, "#4c4a68");
    for (let i = 0; i < 6; i++) (oval(g, 232 + i * 24, 220, 4), done(g, C.ironL, 1.6));
    for (const x of [236, 330]) rod(g, [x, 226, x, 249], C.iron, 4);
    box(g, 306, 136, 60, 78, [6, 0, 0, 0]);
    done(g, "#2b2a5e");
    for (let i = 0; i < 5; i++) line(g, [312 + i * 11, 138, 312 + i * 11, 176 + Math.sin(t * 3 + i) * 2], C.ironL, 6);
  },
  words: {
    *STEAK(S) {
      const d = S.dogs.dog;
      yield* take(S, "STEAK");
      const p = let_go(S);
      yield* arc(p, 196, 246, 60, 0.7, 6);
      S.cue("bite", 196, 240);
      d.face = 1;
      d.pose = "eat";
      yield* wait(0.5);
      gone(S, p, false);
      S.say(S.did.fed ? "A second one? He won't say no." : "The dog has other things to do now.");
      S.did.fed = true;
      yield* wait(1.6);
    },
    *BASKET(S) {
      const d = S.dogs.dog;
      yield* take(S, "BASKET", 0.5);
      S.hero.hold = undefined;
      S.hero.wear = "BASKET";
      mood(S.hero, "sly");
      if (!S.did.fed) {
        yield* creep(S, 118);
        d.pose = "bark";
        S.cue("bark", d.x, 215);
        S.say("A basket with legs. The dog wasn't born yesterday.");
        mood(S.hero, "wow", "up");
        yield* wait(1.9);
        return;
      }
      yield* creep(S, 214);
      yield* arc(S.hero, 252, 214, 24, 0.4);
      mood(S.hero, "sly", "sit");
      S.say("Just some washing.");
      S.cue("hum");
      yield* to(S.hero, { x: 350 }, 1.8, even);
      S.hero.hide = true;
      yield* wait(0.3);
      S.out = true;
    },
    *SKATE(S) {
      yield* take(S, "SKATE", 0.4);
      S.hero.hold = undefined;
      const p = add(S, "SKATE", S.hero.x, 236);
      mood(S.hero, "happy", "up");
      S.hero.y = 236;
      S.cue("slide");
      yield* both(to(S.hero, { x: 216 }, 0.9, drop), to(p, { x: 216 }, 0.9, drop));
      S.shake = 10;
      S.cue("thud", 222, 220);
      mood(S.hero, "dizzy", "flat");
      S.hero.y = 250;
      S.say("Past the dog! And into the machine.");
      yield* wait(1.4);
      gone(S, p);
      yield* walk(S.hero, 54, 160);
    },
    *BEAST(S) {
      const d = S.dogs.dog;
      d.pose = "sleep";
      yield* usual(S, "BEAST");
      S.say("The dog pretends to be asleep.");
      yield* wait(1);
    },
  },
  stuck: (S) =>
    S.did.fed
      ? ["The washing goes straight out. If only he were washing.", "BASKET"]
      : ["That dog has to think of something else. Something juicy.", "STEAK"],
  ways: [["STEAK", "BASKET"]],
};
/* ---------- 12 the dead end ---------- */
function* picks(S: Stage, what: string): Script {
  yield* take(S, what);
  if (!S.did.door) {
    S.say("It could pick a lock. There is no lock.");
    mood(S.hero, "sad", "shrug");
    yield* wait(1.8);
    return;
  }
  yield* walk(S.hero, 206);
  S.hero.pose = "reach";
  for (let i = 0; i < 3; i++) {
    S.cue("tick", 236, 190);
    yield* wait(0.3);
  }
  S.cue("lock", 236, 190);
  S.hero.hold = undefined;
  S.say("It opens. Better not to think about it.");
  yield* to(S.v, { open: 1 }, 0.6);
  yield* through(S, 262);
}
const pencil: Scene = {
  id: "deadend",
  name: "The dead end",
  letters: "PENCIL",
  intro: "The end of the corridor. A wall, freshly painted, very white.",
  start: (S) => {
    S.hero.x = 74;
  },
  rest: (S) => {
    S.v.drawn = S.did.door ? 1 : 0;
  },
  back: (g, S) => {
    P.room(g, "#8fae9c", "#84a391", "#5a7466", "#6d8a7a");
    box(g, 168, 70, 170, 180, 0);
    done(g, "#fffdf6", 3);
    const k = S.v.drawn ?? 0,
      o = S.v.open ?? 0;
    if (o > 0) {
      g.fillStyle = "#8fd0f5";
      g.fillRect(230, 130, 62, 119);
    }
    if (k > 0) {
      g.save();
      g.translate(230, 0);
      g.scale(mix(1, 0.14, o), 1);
      g.translate(-230, 0);
      if (o > 0) {
        g.fillStyle = "#fffdf6";
        g.fillRect(230, 130, 62, 119);
      }
      g.setLineDash([360 * k, 999]);
      line(g, [230, 249, 230, 131, 291, 129, 292, 249], "#5a5a6a", 3);
      g.setLineDash([]);
      if (k > 0.9) {
        oval(g, 238, 192, 4.5);
        g.strokeStyle = "#5a5a6a";
        g.lineWidth = 2.6;
        g.stroke();
        line(g, [242, 148, 281, 147, 280, 178, 243, 179, 242, 148], "#5a5a6a", 2);
      }
      g.restore();
    }
    if (S.v.line) line(g, [186, 210, 186 + 130 * S.v.line, 206], "#5a5a6a", 3);
  },
  words: {
    *PENCIL(S) {
      yield* take(S, "PENCIL");
      if (S.did.door) {
        S.say("There is a door already. One is enough.");
        yield* wait(1.6);
        return;
      }
      yield* walk(S.hero, 206);
      S.hero.pose = "reach";
      S.cue("scratch");
      yield* both(
        to(S.v, { drawn: 1 }, 1.7, even),
        (function* () {
          yield* to(S.hero, { x: 246 }, 0.9);
          yield* to(S.hero, { x: 206 }, 0.8);
        })(),
      );
      S.did.door = true;
      mood(S.hero, "happy", "shrug");
      S.say("A beautiful door. He tries it. Locked!");
      S.cue("tick", 236, 190);
      yield* wait(2);
    },
    CLIP: (S) => picks(S, "CLIP"),
    PIN: (S) => picks(S, "PIN"),
    *LINE(S) {
      yield* walk(S.hero, 190);
      S.hero.pose = "reach";
      S.cue("scratch");
      yield* both(to(S.v, { line: 1 }, 0.9), walk(S.hero, 300, 120));
      S.say("A straight line. Nobody has ever fled along a line.");
      mood(S.hero, "sad", "shrug");
      yield* wait(1.8);
      S.v.line = 0;
      S.cue("puff", 250, 208);
    },
    *LIP(S) {
      yield* take(S, "LIP", 0.4);
      S.say("He kisses the wall goodbye. It is still wet.");
      yield* walk(S.hero, 156);
      S.hero.hold = undefined;
      S.cue("kiss", 170, 200);
      mood(S.hero, "love");
      yield* wait(1.4);
    },
  },
  stuck: (S) =>
    S.did.door
      ? ["Locked. Something small and thin could open it.", "CLIP"]
      : ["No door. So somebody has to draw one.", "PENCIL"],
  ways: [
    ["PENCIL", "CLIP"],
    ["PENCIL", "PIN"],
  ],
};
/* ---------- 13 over the roofs ---------- */
const bridge: Scene = {
  id: "roofs",
  name: "Over the roofs",
  letters: "BRIDGE",
  intro: "On the roof! The next one is just too far away.",
  start: (S) => {
    Object.assign(S.hero, { x: 70, y: 200 });
    S.v.edge = 122;
  },
  back: (g, _S, t) => {
    P.night(g, 330, "#2a2a6e", "#e58a8a");
    P.clouds(g, t, 150, "rgba(255,190,190,.3)", 6);
    g.fillStyle = "#4a3f86";
    for (let i = 0; i < 8; i++) g.fillRect(i * 48, 268 - spot(i, 9) * 40, 42, 400);
    P.roofline(g, -10, 132, 200);
    P.roofline(g, 246, 130, 200);
    box(g, 18, 156, 24, 44, 1);
    done(g, "#8d5a6a");
    box(g, 14, 150, 32, 9, 2);
    done(g, "#7c3f55");
  },
  words: {
    *BRIDGE(S) {
      S.hero.hold = undefined;
      const p = add(S, "BRIDGE", 184, -60, { s: 1.62, back: true });
      mood(S.hero, "wow", "up");
      yield* to(p, { y: 208 }, 0.6, bounce);
      S.shake = 9;
      S.cue("thud", 184, 200);
      S.say("Made to measure!");
      yield* wait(0.7);
      mood(S.hero, "happy");
      yield* walk(S.hero, 116, 110);
      yield* both(walk(S.hero, 250, 110), arc(S.hero, 250, 200, 22, 1.2));
      yield* off(S);
    },
    *BIG(S) {
      S.say("One small step for a big man.");
      S.cue("grow");
      yield* to(S.hero, { size: 2.6 }, 0.7);
      mood(S.hero, "happy", "walk");
      S.shake = 6;
      yield* both(to(S.hero, { x: 296 }, 1.3), arc(S.hero, 296, 200, 26, 1.3));
      S.cue("thud", 296, 200);
      S.shake = 10;
      yield* wait(0.3);
      S.cue("shrink");
      yield* to(S.hero, { size: 1 }, 0.4);
      yield* off(S);
    },
    *BED(S) {
      const p = add(S, "BED", 104, 186);
      S.cue("thud", 104, 200);
      mood(S.hero, "sly", "reach");
      yield* wait(0.4);
      yield* both(to(p, { x: 150 }, 0.6), walk(S.hero, 92, 60));
      S.hero.y = 200;
      yield* to(p, { y: 460, rot: 1.4 }, 0.9, drop);
      S.cue("far");
      S.say("Too short. At least somebody down there has a bed now.");
      mood(S.hero, "wow", "shrug");
      yield* wait(1.9);
      gone(S, p, false);
    },
    *RIDE(S) {
      mood(S.hero, "happy", "sit");
      S.say("Giddy up! And… whoa. Whoa!");
      for (let i = 0; i < 3; i++) {
        S.cue("hop");
        yield* arc(S.hero, S.hero.x + 14, 200, 14, 0.3);
      }
      mood(S.hero, "wow", "up");
      S.cue("huh", S.hero.x, 130);
      yield* wait(1);
    },
  },
  stuck: () => ["If only there were something between the two roofs.", "BRIDGE"],
  ways: [["BRIDGE"], ["BIG"]],
};
/* ---------- 14 the tower ---------- */
const ladder: Scene = {
  id: "tower",
  name: "The tower",
  letters: "LADDER",
  intro: "Up there is a hatch. Up there.",
  start: (S) => {
    S.hero.x = 66;
  },
  back: (g, S, t) => {
    P.room(g, "#8d7fb8", "#8274ad", "#5b4f86", "#6d609b");
    oval(g, 74, 100, 34);
    done(g, "#fff6df", 4);
    for (let i = 0; i < 12; i++)
      line(
        g,
        [
          74 + Math.cos(i * 0.524) * 27,
          100 + Math.sin(i * 0.524) * 27,
          74 + Math.cos(i * 0.524) * 30,
          100 + Math.sin(i * 0.524) * 30,
        ],
        C.ink,
        2.4,
      );
    line(g, [74, 100, 74 + Math.cos(t * 0.5) * 22, 100 + Math.sin(t * 0.5) * 22], C.ink, 3);
    line(g, [74, 100, 74 + Math.cos(t * 0.04) * 14, 100 + Math.sin(t * 0.04) * 14], C.red, 4);
    box(g, 212, 92, 160, 16, 2);
    done(g, C.wood);
    for (const x of [240, 330]) rod(g, [x, 108, x, 249], C.woodD, 6);
    g.fillStyle = "#8fd0f5";
    box(g, 292, 26, 50, 66, 3);
    done(g, "#8fd0f5", 3);
  },
  words: {
    *LADDER(S) {
      yield* take(S, "LADDER", 0.5);
      yield* walk(S.hero, 172);
      S.hero.hold = undefined;
      add(S, "LADDER", 200, 250, { s: 2.12, back: true });
      S.cue("clank", 200, 170);
      yield* wait(0.4);
      yield* walk(S.hero, 198);
      S.hero.face = 1;
      mood(S.hero, "happy", "climb");
      S.cue("steps");
      yield* to(S.hero, { y: 92 }, 1.7, even);
      S.say("Up is easy, with a ladder.");
      yield* walk(S.hero, 300, 110);
      yield* through(S, 316);
    },
    *LAD(S) {
      yield* guest(S, "lad", 188);
      const l = S.others.guest;
      S.say("“Climb on, sir!”");
      yield* walk(S.hero, 164);
      yield* arc(S.hero, 188, 196, 30, 0.5);
      S.hero.pose = "up";
      mood(l, "dizzy");
      yield* wait(0.9);
      S.say("Ten centimetres short.");
      yield* wait(1.4);
      yield* arc(S.hero, 150, 250, 16, 0.4);
      yield* leave(S);
    },
    *ADDER(S) {
      yield* take(S, "ADDER", 0.4);
      const p = let_go(S);
      yield* arc(p, 150, 250, 14, 0.3);
      S.cue("beast");
      mood(S.hero, "wow", "up");
      S.say("The adder goes up the wall. Show-off.");
      yield* to(p, { x: 206 }, 0.7, even);
      yield* to(p, { y: 92, rot: -1.4 }, 1.4, even);
      p.rot = 0;
      yield* to(p, { x: 400 }, 1.1, even);
      gone(S, p, false);
    },
  },
  stuck: () => ["He has to get up there, step by step.", "LADDER"],
  ways: [["LADDER"]],
};
/* ---------- 15 the searchlight ---------- */
const beamX = (t: number) => 180 + Math.sin(t * 0.9) * 120;
const carpet: Scene = {
  id: "light",
  name: "The searchlight",
  letters: "CARPET",
  intro: "The last yard. Whatever the light finds, the guard sees.",
  start: (S) => {
    S.hero.x = 40;
    S.v.beam = 0;
    S.others.guard = other("guard", 276, { y: 106, size: 0.8 });
  },
  rest: (S) => Object.assign(S.others.guard, { mood: "fine", pose: "stand" }),
  back: (g) => {
    P.night(g);
    P.bricks(g, "#6a5a9c", "#61528f", 0, 150, 360, 100);
    line(g, [0, 150, 360, 150], C.ink, 3);
    P.ground(g, "#5a4f7c", "#776a9c");
    for (const x of [250, 302]) rod(g, [x, 122, x + (x === 250 ? -8 : 8), 249], C.wood, 5);
    rod(g, [248, 178, 304, 214], C.wood, 3);
    P.door(g, 336, 1, "gate", 250, 98, "#8fd0f5");
  },
  front: (g, S, t) => {
    box(g, 240, 102, 72, 24, 2);
    done(g, C.wood);
    poly(g, [234, 58, 276, 36, 318, 58]);
    done(g, C.redD);
    for (const x of [244, 308]) rod(g, [x, 58, x, 104], C.wood, 3);
    const x = S.v.stop ? S.v.stop : beamX(t);
    g.fillStyle = "rgba(255,240,150,.3)";
    g.beginPath();
    g.moveTo(256, 94);
    g.lineTo(x - 36, 252);
    g.lineTo(x + 36, 252);
    g.closePath();
    g.fill();
    oval(g, x, 252, 36, 7);
    g.fillStyle = "rgba(255,240,150,.45)";
    g.fill();
    box(g, 246, 84, 18, 15, 3);
    done(g, C.iron);
  },
  words: {
    *CRATE(S) {
      yield* take(S, "CRATE", 0.5);
      S.hero.hold = undefined;
      S.hero.wear = "CRATE";
      S.hero.pose = "sit";
      S.cue("thud", S.hero.x, 250);
      S.say("Just a crate.");
      yield* wait(0.7);
      for (const x of [110, 180, 250]) {
        mood(S.hero, "sly");
        yield* walk(S.hero, x, 80, "sneak");
        S.hero.pose = "sit";
        S.v.stop = x;
        S.cue("huh", 276, 34);
        yield* wait(0.8);
        S.v.stop = 0;
      }
      S.say("A crate that was over there just now. Hm.");
      yield* walk(S.hero, 338, 70, "sneak");
      S.hero.wear = undefined;
      S.hero.hide = true;
      yield* wait(0.3);
      S.out = true;
    },
    *CARPET(S) {
      yield* take(S, "CARPET");
      const p = let_go(S);
      p.s = 1.3;
      yield* to(p, { x: S.hero.x + 4, y: 246 }, 0.4);
      yield* arc(S.hero, S.hero.x + 4, 242, 16, 0.3);
      S.say("It's one of THOSE carpets!");
      S.cue("whoosh");
      mood(S.hero, "happy", "up");
      yield* wait(0.5);
      yield* both(to(p, { x: 140, y: 84 }, 1.2), to(S.hero, { x: 140, y: 80 }, 1.2));
      yield* both(to(p, { x: 430, y: -70 }, 1.6), to(S.hero, { x: 430, y: -74 }, 1.6));
      S.hero.hide = true;
      S.out = true;
    },
    *CAP(S) {
      yield* take(S, "CAP", 0.4);
      S.hero.hold = undefined;
      S.hero.wear = "CAP";
      yield* walk(S.hero, 132);
      S.v.stop = 132;
      S.others.guard.pose = "up";
      S.others.guard.mood = "happy";
      S.say("“Evening, boss!” …“Wait. My boss is taller.”");
      yield* wait(1.8);
      S.others.guard.mood = "angry";
      S.cue("huh", 276, 34);
      mood(S.hero, "wow");
      yield* walk(S.hero, 40, 190);
      S.v.stop = 0;
    },
    *CAT(S) {
      yield* take(S, "CAT", 0.4);
      const p = let_go(S);
      yield* arc(p, 90, 250, 14, 0.3);
      S.cue("beast");
      S.v.stop = 170;
      yield* to(p, { x: 170 }, 1, even);
      S.say("“Oh, a cat,” says the guard. Cats can do anything.");
      yield* wait(1.4);
      S.v.stop = 0;
      yield* to(p, { x: 400 }, 1.5, even);
      gone(S, p, false);
    },
    *CAR(S) {
      const p = add(S, "CAR", -60, 250);
      S.cue("horn");
      yield* to(p, { x: 120 }, 0.9);
      S.v.stop = 120;
      S.others.guard.mood = "angry";
      S.say("“No parking!” calls the guard.");
      yield* wait(1.6);
      p.flip = true;
      yield* to(p, { x: -80 }, 0.9);
      S.v.stop = 0;
      gone(S, p, false);
    },
  },
  stuck: () => ["Nobody looks twice at a box. Or he takes the way through the air.", "CRATE"],
  ways: [["CRATE"], ["CARPET"]],
};
/* ---------- 16 the trapdoor ---------- */
function* down(S: Stage): Script {
  yield* walk(S.hero, 196);
  S.cue("creak");
  yield* open(S, 0.5);
  mood(S.hero, "happy", "up");
  yield* arc(S.hero, 236, 262, 46, 0.6);
  S.hero.hide = true;
  S.cue("land");
  yield* wait(0.4);
  S.out = true;
}
const feather: Scene = {
  id: "trapdoor",
  name: "The trapdoor",
  letters: "FEATHER",
  intro: "The way out is a trapdoor. Somebody sits on it.",
  start: (S) => {
    S.hero.x = 56;
    S.others.guard = other("guard", 236, { pose: "sit", mood: "angry" });
  },
  rest: (S) =>
    Object.assign(S.others.guard, { x: 236, y: FLOOR, face: -1, pose: "sit", mood: "angry", hold: undefined }),
  back: (g, S) => {
    P.room(g, "#a08a6c", "#957f62", "#6d5a52", "#816c60");
    lamp(g, 130, 50);
    P.barrel(g, 330, 250);
    P.barrel(g, 300, 250);
    P.barrel(g, 316, 214);
    const k = S.v.door ?? 0;
    g.fillStyle = "#2b1f3e";
    if (k) g.fillRect(202, 250, 68, 26);
    g.save();
    g.translate(270, 251);
    g.rotate(k * 1.9);
    box(g, -68, -2, 68, 10, 2);
    done(g, C.wood);
    for (const q of [-52, -34, -16]) line(g, [q, 0, q, 7], C.woodD, 2);
    g.restore();
  },
  words: {
    *FEATHER(S) {
      const c = S.others.guard;
      yield* take(S, "FEATHER");
      yield* creep(S, 196);
      S.hero.pose = "reach";
      S.cue("itch");
      mood(c, "wow");
      yield* wait(0.5);
      mood(c, "happy", "laugh");
      S.cue("laugh");
      S.say("“Hahaha! Not the feet! NOT THE FEET!”");
      yield* wait(1.2);
      c.face = 1;
      yield* both(arc(c, 420, 250, 14, 1.4, 12.6));
      c.hide = true;
      S.cue("thud", 350, 250);
      S.hero.hold = undefined;
      yield* down(S);
    },
    *HEATER(S) {
      const c = S.others.guard;
      yield* take(S, "HEATER", 0.4);
      const p = let_go(S);
      yield* walk(S.hero, 120);
      yield* to(p, { x: 178, y: 250 }, 0.4);
      S.cue("hum");
      c.tint = "#ff8a70";
      mood(c, "sad");
      S.say("Forty degrees. Forty-five. Fifty…");
      yield* wait(1.7);
      S.say("“I need a cold drink!”");
      mood(c, "wow");
      yield* walk(c, 430, 170);
      c.hide = true;
      gone(S, p);
      yield* down(S);
    },
    *FATHER(S) {
      const c = S.others.guard;
      yield* guest(S, "father", 176, -60);
      const f = S.others.guest;
      f.face = 1;
      S.say("“There you are, Norbert! Dinner is getting cold!”");
      S.cue("talk");
      mood(f, "angry", "reach");
      mood(c, "wow", "stand");
      mood(S.hero, "wow");
      yield* wait(1.9);
      mood(c, "sad");
      S.say("“But Dad, I'm at work!”");
      yield* wait(1.2);
      yield* both(walk(f, -60, 120), walk(c, 0, 120));
      yield* walk(c, -60, 150);
      c.hide = true;
      delete S.others.guest;
      yield* down(S);
    },
    *HEART(S) {
      const c = S.others.guard;
      yield* take(S, "HEART");
      yield* walk(S.hero, 176);
      mood(S.hero, "love", "kneel");
      mood(c, "love");
      S.say("He is touched. But he stays seated.");
      yield* wait(2);
    },
    *TEA(S) {
      const c = S.others.guard;
      yield* take(S, "TEA");
      yield* walk(S.hero, 190);
      S.hero.hold = undefined;
      c.hold = "TEA";
      mood(c, "happy");
      S.cue("bite", 226, 206);
      S.say("Lovely. Now he is even more comfortable.");
      yield* wait(1.9);
    },
    *TEAR(S) {
      const c = S.others.guard;
      mood(S.hero, "sad");
      S.cue("drip", 66, 200);
      yield* wait(0.8);
      mood(c, "sad");
      S.say("Now the guard is crying too. Sitting down.");
      S.cue("drip", 226, 200);
      yield* wait(1.9);
    },
    *HAT(S) {
      yield* take(S, "HAT", 0.4);
      S.hero.hold = undefined;
      S.hero.wear = "HAT";
      mood(S.others.guard, "wow");
      S.say("“Isn't that what you're in for?”");
      mood(S.hero, "sly");
      yield* wait(2.1);
    },
  },
  stuck: () => ["He won't get up by himself. But maybe he is ticklish?", "FEATHER"],
  ways: [["FEATHER"], ["HEATER"], ["FATHER"]],
};
/* ---------- 17 the wind ---------- */
const kitens: Scene = {
  id: "wind",
  name: "The wind",
  letters: "KITENS",
  intro: "The outer wall. It ends here, and there is a lot of wind.",
  start: (S) => {
    Object.assign(S.hero, { x: 76, y: 170 });
    S.v.edge = 134;
  },
  back: (g, _S, t) => {
    P.sky(g, "#f0906e", "#ffd9a0", 300);
    P.clouds(g, t, 130, "rgba(255,255,255,.7)", 60);
    g.fillStyle = "#7a9a6a";
    g.beginPath();
    g.moveTo(0, 330);
    for (let x = 0; x <= 372; x += 12) g.lineTo(x, 292 - Math.sin(x * 0.02) * 12);
    g.lineTo(372, P.LOW);
    g.lineTo(0, P.LOW);
    g.fill();
    line(g, [150, 400, 360, 322], "#4c4a68", 4);
    line(g, [170, 408, 372, 330], "#4c4a68", 4);
    P.bricks(g, "#7d74a8", "#736a9d", -4, 182, 130, P.LOW - 182);
    line(g, [126, 182, 126, P.LOW], C.ink, 3);
    box(g, -8, 170, 142, 15, 2);
    done(g, "#9a94b4");
    for (const x of [2, 34]) (box(g, x, 146, 20, 25, 1), done(g, "#9a94b4"));
    /* a flag shows the wind */
    rod(g, [18, 146, 18, 58], C.ironL, 3);
    const s = Math.sin(t * 9) * 5;
    curve(g, `M0 0C14 ${-6 + s} 28 ${6 - s} 46 ${s}V24C28 ${30 - s} 14 ${18 + s} 0 24Z`, 20, 62, C.red);
    for (let i = 0; i < 5; i++) {
      const x = ((spot(i, 3) * 400 + t * 230) % 460) - 60;
      line(g, [x, 60 + i * 34, x + 34, 60 + i * 34], "rgba(255,255,255,.6)", 2.4);
    }
  },
  words: {
    *KITE(S) {
      yield* take(S, "KITE");
      S.hero.hold = undefined;
      const p = add(S, "KITE", S.hero.x + 20, 100, { s: 1.5 });
      mood(S.hero, "wow", "up");
      S.cue("whoosh");
      yield* to(p, { x: 118, y: 44 }, 0.7);
      S.say("Oh. OH. He is flying!");
      yield* both(to(p, { x: 170, y: 10 }, 0.9), to(S.hero, { x: 140, y: 126 }, 0.9));
      mood(S.hero, "happy", "up");
      yield* both(to(p, { x: 460, y: 20 }, 2.1), to(S.hero, { x: 430, y: 136 }, 2.1));
      S.hero.hide = true;
      S.out = true;
    },
    *SKI(S) {
      yield* take(S, "SKI", 0.4);
      S.hero.hold = undefined;
      const p = add(S, "SKI", S.hero.x + 4, 170);
      mood(S.hero, "happy", "kneel");
      S.cue("slide");
      yield* both(to(S.hero, { x: 140 }, 0.6, drop), to(p, { x: 142 }, 0.6, drop));
      mood(S.hero, "wow", "fall");
      yield* both(to(S.hero, { x: 172, y: 420 }, 0.7, drop), to(p, { x: 182, y: 430, rot: 2 }, 0.7, drop));
      S.cue("far");
      gone(S, p, false);
      yield* wait(0.7);
      S.say("One hour later he is back up.");
      mood(S.hero, "dizzy", "climb");
      S.hero.x = 140;
      S.hero.face = -1;
      yield* to(S.hero, { y: 170 }, 1.1, even);
      yield* walk(S.hero, 80, 60);
    },
    *STINK(S) {
      mood(S.hero, "sly", "shrug");
      S.cue("stink", S.hero.x, 150);
      S.say("Gone with the wind. Lucky for him.");
      yield* wait(2);
    },
    *NOTE(S) {
      yield* usual(S, "NOTE");
    },
  },
  stuck: () => ["So much wind! Something light would fly right up.", "KITE"],
  ways: [["KITE"]],
};
delete kitens.words.NOTE;
/* ---------- 18 the station ---------- */
const drawTrain = (g: G, x: number) => {
  for (const [a, c] of [
    [0, "#c93a35"],
    [-156, "#e2a03a"],
  ] as const) {
    box(g, x + a, 128, 148, 100, 5);
    done(g, c, 3);
    for (const q of [12, 100]) (box(g, x + a + q, 144, 36, 30, 3), done(g, "#bfe8ff", 2.4));
    box(g, x + a + 57, 142, 34, 84, 2);
    done(g, a ? "#c98a2a" : "#a82c28", 2.4);
    for (const q of [26, 50, 98, 122]) (oval(g, x + a + q, 236, 11), done(g, "#4c4a68"));
  }
};
const painter: Scene = {
  id: "station",
  name: "The station",
  letters: "PAINTER",
  intro: "A station! Without a ticket, and with a guard on the platform.",
  start: (S) => {
    S.hero.x = 52;
    S.others.guard = other("guard", 236);
    S.v.train = 580;
  },
  rest: (S) => {
    const c = S.others.guard;
    Object.assign(c, { x: S.did.rain ? 440 : 236, face: -1, pose: "stand", mood: "fine", hide: !!S.did.rain });
    S.v.rain = S.did.rain ? 1 : 0;
    if (S.did.paint) S.hero.tint = "#c98a5c";
  },
  back: (g, S) => {
    P.sky(g, "#7fb0e0", "#ffe0b0");
    g.fillStyle = "#8fae7a";
    g.fillRect(0, 196, 360, 40);
    g.fillStyle = "#6d6a62";
    g.fillRect(0, 230, 360, 22);
    line(g, [0, 243, 360, 243], C.ironL, 4);
    drawTrain(g, S.v.train);
    P.bricks(g, "#c98a5c", "#bd7f52", 0, 110, 92, 140);
    line(g, [92, 110, 92, 250], C.ink, 3);
    box(g, -10, 98, 150, 14, 2);
    done(g, C.redD);
    P.ground(g, "#a89a94", "#c9bcb4", 250);
    line(g, [0, 268, 360, 268], "#fff", 4);
    rod(g, [318, 249, 318, 116], "#4c4a68", 4);
    box(g, 276, 92, 84, 32, 5);
    done(g, "#3f5f9c");
    text(g, "SEASIDE", 318, 114, 18, "#fff", 0);
  },
  words: {
    *RAIN(S) {
      const c = S.others.guard;
      S.cue("rain");
      S.v.rain = 1;
      if (S.did.rain) {
        S.say("Even wetter.");
        yield* wait(1.4);
        return;
      }
      mood(c, "sad", "up");
      S.say("“In this weather? I'm not made of sugar, but…”");
      yield* wait(1.4);
      yield* walk(c, 440, 170);
      c.hide = true;
      S.did.rain = true;
      mood(S.hero, "happy");
      yield* wait(0.8);
    },
    *PAINT(S) {
      yield* take(S, "PAINT");
      S.hero.hold = undefined;
      S.cue("splash", S.hero.x, 210);
      S.hero.tint = "#c98a5c";
      S.did.paint = true;
      mood(S.hero, "sly", "stand");
      S.say("Brick colour. In front of this wall he is invisible.");
      yield* wait(2.1);
    },
    *TRAIN(S) {
      const c = S.others.guard,
        free = S.did.rain || S.did.paint;
      S.cue("whistle");
      yield* to(S.v, { train: 120 }, 1.5, soft);
      S.cue("brake");
      if (!free) {
        yield* walk(S.hero, 150);
        mood(c, "angry", "reach");
        S.say("“Your ticket, please.” He has no ticket.");
        S.cue("talk");
        mood(S.hero, "wow", "shrug");
        yield* wait(1.9);
        yield* both(to(S.v, { train: -340 }, 1.5, drop), walk(S.hero, 52, 130));
        S.v.train = 580;
        return;
      }
      if (!S.did.rain) c.face = 1;
      S.say(S.did.rain ? "Nobody on the platform. All aboard!" : "The guard only sees a wall. A wall that gets on.");
      yield* walk(S.hero, 194);
      S.hero.hide = true;
      S.cue("shut");
      yield* wait(0.6);
      S.cue("whistle");
      yield* to(S.v, { train: -340 }, 1.6, drop);
      S.out = true;
    },
    *PAINTER(S) {
      yield* guest(S, "painter", 120);
      mood(S.others.guest, "happy", "reach");
      mood(S.hero, "sly", "stand");
      S.cue("scratch");
      yield* wait(1);
      const p = add(S, "ART", 86, 178, { s: 1.2 });
      S.say("“Voilà! You, but modern.”");
      yield* wait(1.8);
      gone(S, p);
      yield* leave(S);
    },
    *PIRATE(S) {
      yield* guest(S, "pirate", 120);
      S.cue("talk");
      S.say("“This way to the sea?” “Same direction, sir.”");
      yield* wait(2);
      yield* leave(S);
    },
  },
  stuck: (S) =>
    S.did.rain || S.did.paint
      ? ["Nobody sees him now. All that's missing is a way to leave.", "TRAIN"]
      : ["The guard has to go inside. When do people go inside?", "RAIN"],
  ways: [
    ["RAIN", "TRAIN"],
    ["PAINT", "TRAIN"],
  ],
};
/* ---------- 19 the dry harbour ---------- */
function* rowsOff(S: Stage): Script {
  mood(S.hero, "happy", "row");
  S.cue("row");
  yield* to(S.hero, { x: 440 }, 2.4, drop);
  S.hero.hide = true;
  S.out = true;
}
const inCanoe = (g: G, S: Stage, t: number) => {
  if (S.v.boat && !S.hero.hide) P.boat(g, S.hero.x, S.hero.y - 4, t);
};
function* boards(S: Stage): Script {
  const p = S.props.find((q) => q.what === "CANOE");
  yield* walk(S.hero, 100);
  mood(S.hero, "happy", "up");
  yield* arc(S.hero, 196, 236, 40, 0.7);
  if (p) gone(S, p, false);
  S.v.boat = 1;
  S.cue("splash", 196, 240);
  S.say("Cast off!");
  yield* rowsOff(S);
}
const canoe: Scene = {
  id: "harbour",
  name: "The dry harbour",
  letters: "CANOE",
  intro: "The seaside! The sea has just gone out.",
  start: (S) => {
    Object.assign(S.hero, { x: 60, y: 176 });
    S.v.edge = 124;
    S.v.sea = 0;
  },
  rest: (S) => {
    S.v.sea = S.did.sea ? 1 : 0;
  },
  back: (g, S, t) => {
    P.sky(g, "#6fb6ea", "#ffe9c0", 230);
    P.clouds(g, t, 110, "rgba(255,255,255,.85)", 8);
    g.fillStyle = "#3f93d8";
    g.fillRect(0, 206, 360, 40);
    P.ground(g, "#c9a978", "#dcc094", 244);
    for (let i = 0; i < 7; i++) (oval(g, 140 + spot(i, 5) * 220, 262 + spot(i, 6) * 60, 14, 3), done(g, "#b59364", 0));
    curve(g, "M0 0L8 -5L10 -14L15 -5L24 -4L17 3L19 12L10 6L1 12L4 3Z", 300, 262, "#ff9d4a", 2);
    g.save();
    g.translate(300, 236);
    g.rotate(0.16 * (1 - (S.v.sea ?? 0)));
    curve(g, "M-34 -12H34L24 10H-24Z", 0, 0, C.blue);
    rod(g, [0, -12, 0, -60], C.wood, 3.4);
    g.restore();
  },
  front: (g, S, t) => {
    const k = S.v.sea ?? 0;
    if (k > 0) P.water(g, mix(330, 240, k), t);
    P.bricks(g, "#9a94b4", "#8f89aa", -4, 188, 120, P.LOW - 188);
    line(g, [116, 188, 116, P.LOW], C.ink, 3);
    box(g, -8, 176, 132, 14, 2);
    done(g, C.wood);
    box(g, 14, 158, 14, 19, 3);
    done(g, "#4c4a68");
    inCanoe(g, S, t);
  },
  words: {
    *OCEAN(S) {
      S.cue("rain");
      mood(S.hero, "wow", "up");
      if (S.did.sea) {
        S.say("More ocean? There is enough ocean.");
        yield* wait(1.6);
        return;
      }
      S.say("Here it comes!");
      yield* to(S.v, { sea: 1 }, 1.5);
      S.did.sea = true;
      S.cue("splash", 200, 240);
      const p = S.props.find((q) => q.what === "CANOE");
      if (p) {
        yield* to(p, { y: 240 }, 0.3);
        yield* boards(S);
        return;
      }
      S.say("A whole ocean. Now for something that floats.");
      mood(S.hero, "happy", "stand");
      yield* wait(1.8);
    },
    *CANOE(S) {
      if (S.did.canoe) {
        S.say("There is one down there already.");
        mood(S.hero, "fine", "reach");
        yield* wait(1.6);
        return;
      }
      const p = add(S, "CANOE", 196, -40, { s: 1.4, keep: true });
      mood(S.hero, "wow", "up");
      yield* to(p, { y: S.did.sea ? 240 : 252 }, 0.6, bounce);
      S.did.canoe = true;
      if (S.did.sea) {
        S.cue("splash", 196, 240);
        yield* boards(S);
        return;
      }
      S.cue("thud", 196, 250);
      S.shake = 7;
      S.say("A fine canoe. In a fine desert.");
      mood(S.hero, "sad", "shrug");
      yield* wait(2);
    },
  },
  stuck: (S) =>
    S.did.sea
      ? ["Water, all the way home. Only he can't swim.", "CANOE"]
      : ["A harbour with no water in it. Where did it go?", "OCEAN"],
  ways: [
    ["OCEAN", "CANOE"],
    ["CANOE", "OCEAN"],
  ],
};
/* ---------- 20 the shark ---------- */
const sea = (g: G, t: number, a = "#6fb6ea", b = "#ffe9c0") => {
  P.sky(g, a, b, 220);
  P.clouds(g, t, 100, "rgba(255,255,255,.85)", 7);
  P.water(g, 214, t * 0.7, "#5ab4f0", false);
};
const fin = (g: G, x: number, y: number, face: number) => {
  g.save();
  g.translate(x, y);
  g.scale(face, 1);
  poly(g, [-14, 10, -4, -24, 6, -18, 14, 10]);
  done(g, "#7f93b8");
  g.restore();
};
const shark: Scene = {
  id: "shark",
  name: "The shark",
  letters: "SHARKM",
  intro: "Somebody has noticed that he is there.",
  start: (S) => {
    Object.assign(S.hero, { x: 92, y: 234, pose: "sit" });
    S.v.boat = 1;
    S.v.fin = 1;
  },
  rest: (S) => {
    S.hero.pose = "sit";
    S.v.fin = 1;
  },
  back: (g, _S, t) => sea(g, t),
  front: (g, S, t) => {
    inCanoe(g, S, t);
    if (S.v.fin) {
      const x = S.v.finx || 236 + Math.sin(t * 0.9) * 62;
      fin(g, x, 240 + Math.sin(t * 3) * 2, S.v.finx || Math.cos(t * 0.9) > 0 ? 1 : -1);
    }
    P.water(g, 244, t);
  },
  words: {
    *HAM(S) {
      yield* take(S, "HAM");
      const p = let_go(S);
      S.hero.pose = "sit";
      S.cue("whoosh");
      yield* arc(p, 236, 250, 90, 0.8, 8);
      gone(S, p, false);
      S.v.fin = 0;
      const k = add(S, "SHARK", 236, 290, { back: false });
      yield* to(k, { y: 216, rot: -0.5 }, 0.3);
      S.cue("bite", 256, 200);
      S.cue("splash", 236, 240);
      yield* to(k, { y: 300, rot: 0.4 }, 0.5, drop);
      gone(S, k, false);
      S.say("Full and happy. It even says goodbye.");
      yield* wait(1.2);
      yield* rowsOff(S);
    },
    *ARK(S) {
      const p = add(S, "ARK", 470, 250, { s: 2.1, flip: true });
      S.cue("horn");
      yield* to(p, { x: 200 }, 1.8);
      S.say("“One free place, between the owls and the pigs!”");
      S.cue("talk");
      yield* wait(1.6);
      mood(S.hero, "happy", "up");
      yield* arc(S.hero, 190, 200, 60, 0.7);
      S.hero.hide = true;
      S.v.boat = 0;
      yield* to(p, { x: 520 }, 2, drop);
      S.out = true;
    },
    *SHARK(S) {
      yield* take(S, "SHARK", 0.4);
      const p = let_go(S);
      S.hero.pose = "sit";
      yield* arc(p, 170, 244, 50, 0.6);
      S.cue("splash", 170, 240);
      S.v.finx = 230;
      gone(S, p, false);
      S.v.second = 1;
      S.say("Now there are two. They look into each other's eyes…");
      S.cue("love", 200, 200);
      yield* wait(2);
      S.say("…and swim off into the sunset.");
      yield* to(S.v, { finx: 460 }, 1.6, drop);
      S.v.fin = 0;
      yield* rowsOff(S);
    },
    *ARM(S) {
      S.v.finx = 170;
      yield* take(S, "ARM");
      S.say("High five!");
      S.cue("clank", 150, 200);
      mood(S.hero, "happy", "reach");
      yield* wait(1.4);
      S.say("He counts his fingers. All there.");
      mood(S.hero, "wow", "sit");
      yield* wait(1.3);
      S.v.finx = 0;
    },
    *MASK(S) {
      yield* take(S, "MASK", 0.4);
      S.hero.hold = undefined;
      S.hero.wear = "MASK";
      S.hero.pose = "sit";
      S.say("The shark doesn't care who he is. It cares how he tastes.");
      mood(S.hero, "sly");
      yield* wait(2.2);
    },
    *RAM(S) {
      yield* take(S, "RAM", 0.4);
      const p = let_go(S);
      S.hero.pose = "sit";
      yield* arc(p, 128, 226, 20, 0.3);
      S.cue("beast");
      S.say("Too heavy! The ram sees it that way too.");
      yield* wait(1);
      yield* arc(p, 196, 300, 60, 0.7);
      S.cue("splash", 196, 240);
      gone(S, p, false);
      yield* wait(1);
    },
  },
  stuck: () => ["It's hungry. Better something else than him.", "HAM"],
  ways: [["HAM"], ["ARK"], ["SHARK"]],
};
/* ---------- 21 the rocks ---------- */
const anchor: Scene = {
  id: "rocks",
  name: "The rocks",
  letters: "ANCHOR",
  intro: "The current pulls him along. Right towards the rocks.",
  start: (S) => {
    Object.assign(S.hero, { x: 100, y: 234, pose: "sit" });
    S.v.boat = 1;
    S.v.flow = 1;
  },
  rest: (S) => {
    S.hero.pose = "sit";
  },
  back: (g, _S, t) => {
    sea(g, t, "#5a7fb0", "#c9d4d8");
    curve(
      g,
      "M0 0C6 -60 22 -90 40 -120C52 -96 62 -70 66 -40C84 -70 92 -84 104 -96C112 -60 118 -30 120 0Z",
      252,
      262,
      "#5a5470",
      3,
    );
    line(g, [286, 176, 280, 214, 290, 236], "#77708e", 3);
    line(g, [350, 200, 346, 232], "#77708e", 3);
  },
  front: (g, S, t) => {
    inCanoe(g, S, t);
    P.water(g, 244, t);
    for (let i = 0; i < 6; i++) {
      const x = (spot(i, 71) * 300 + t * 130 * (S.v.flow ?? 0)) % 300;
      line(g, [x - 26, 256 + i * 12, x, 256 + i * 12], "rgba(255,255,255,.75)", 3);
    }
    for (let i = 0; i < 4; i++) (oval(g, 262 + i * 26, 250 + Math.sin(t * 5 + i) * 4, 13, 7), done(g, "#fff", 0));
    if (S.v.chain) line(g, [S.hero.x - 30, 238, S.hero.x - 44, 420], C.ink, 3);
  },
  words: {
    *ANCHOR(S) {
      yield* take(S, "ANCHOR");
      const p = let_go(S);
      S.hero.pose = "sit";
      yield* arc(p, S.hero.x - 34, 250, 30, 0.5);
      S.cue("splash", S.hero.x - 34, 244);
      S.v.chain = 1;
      yield* to(p, { y: 430 }, 0.6, drop);
      S.shake = 6;
      S.say("Holds! Now he can wait until the tide turns.");
      yield* to(S.v, { flow: 0 }, 1);
      mood(S.hero, "happy", "sit");
      yield* wait(1.2);
      S.v.chain = 0;
      S.say("There it turns.");
      S.hero.face = -1;
      mood(S.hero, "happy", "row");
      S.cue("row");
      yield* to(S.hero, { x: -80 }, 2, drop);
      S.hero.hide = true;
      S.out = true;
    },
    *OAR(S) {
      yield* take(S, "OAR", 0.4);
      mood(S.hero, "angry", "row");
      S.cue("row");
      S.say("He rows like mad. And stays exactly where he is.");
      yield* to(S.hero, { x: 88 }, 1);
      yield* to(S.hero, { x: 100 }, 1.2);
    },
    *HORN(S) {
      yield* take(S, "HORN", 0.5);
      S.cue("horn");
      S.say("TOOOT!");
      S.shake = 4;
      yield* wait(1);
      S.cue("horn");
      S.say("…toot, say the rocks. They don't get out of the way.");
      mood(S.hero, "sad");
      yield* wait(1.9);
    },
    *CAR(S) {
      const p = add(S, "CAR", 186, -40);
      yield* to(p, { y: 250 }, 0.6, drop);
      S.cue("splash", 186, 244);
      S.say("It swims. No. No, it doesn't.");
      yield* to(p, { y: 340, rot: 0.3 }, 1.6);
      gone(S, p, false);
      yield* wait(0.4);
    },
  },
  stuck: () => ["Rowing doesn't help. He has to hold on to something, down there.", "ANCHOR"],
  ways: [["ANCHOR"]],
};
/* ---------- 22 the open sea ---------- */
function* sails(S: Stage): Script {
  S.cue("whoosh");
  mood(S.hero, "happy", "sit");
  S.say("Wind in the sail, land ahead!");
  yield* both(to(S.hero, { x: 214 }, 2.4), to(S.v, { near: 1 }, 2.4));
  S.hero.hide = false;
  yield* to(S.hero, { x: 262 }, 0.6);
  S.out = true;
}
const island: Scene = {
  id: "sea",
  name: "The open sea",
  letters: "ISLAND",
  intro: "Nothing. In every direction, nothing. Not even wind in his hair.",
  start: (S) => {
    Object.assign(S.hero, { x: 96, y: 234, pose: "sit" });
    S.v.boat = 1;
    S.v.near = 0;
  },
  rest: (S) => {
    S.hero.pose = "sit";
    S.v.sail = S.did.sail ? 1 : 0;
    S.v.land = S.did.land ? 1 : 0;
  },
  back: (g, S, t) => {
    sea(g, t, "#ff9d7a", "#ffe3a0");
    oval(g, 74, 176, 24);
    done(g, "#fff3c0", 0);
    P.water(g, 214, t * 0.7, "#5a9ad0", false);
    const k = S.v.land ?? 0;
    if (k) {
      const s = k * mix(0.42, 1.5, S.v.near ?? 0);
      g.save();
      g.translate(296, 224);
      g.scale(s, s);
      curve(g, "M-80 0C-60 -34 60 -34 84 0Z", 0, 0, "#e8cf8a");
      P.palm(g, 6, -20, t);
      g.restore();
    }
  },
  front: (g, S, t) => {
    const k = S.v.sail ?? 0,
      x = S.hero.x,
      y = S.hero.y - 8 + Math.sin(t * 2) * 2;
    if (k && !S.hero.hide) {
      rod(g, [x - 14, y, x - 14, y - 104 * k], C.wood, 4);
      curve(g, `M0 0C${40 + Math.sin(t * 3) * 4} 24 44 60 38 76H0Z`, x - 12, y - 100 * k, "#fff");
      line(g, [x - 8, y - 56, x + 26, y - 56], C.red, 5);
    }
    inCanoe(g, S, t);
    P.water(g, 244, t);
  },
  words: {
    *SAIL(S) {
      yield* take(S, "SAIL");
      S.hero.hold = undefined;
      S.cue("whoosh");
      yield* to(S.v, { sail: 1 }, 0.6);
      S.did.sail = true;
      if (S.did.land) {
        yield* sails(S);
        return;
      }
      S.say("Now he is going faster. But where to?");
      S.hero.pose = "sit";
      yield* wait(2);
    },
    LAND: (S) => landing(S, "Land! Far, far away."),
    ISLAND: (S) => landing(S, "An island! Far, far away."),
    *NAIL(S) {
      yield* take(S, "NAIL", 0.4);
      S.hero.hold = undefined;
      S.hero.pose = "sit";
      S.cue("tick", S.hero.x + 16, 238);
      yield* wait(0.4);
      S.cue("splash", S.hero.x + 16, 230);
      S.say("Now there's a hole in the boat. Finger in. Quick.");
      mood(S.hero, "wow", "kneel");
      yield* wait(2.2);
    },
    *SNAIL(S) {
      const p = add(S, "SNAIL", -40, 246, { s: 1.1 });
      S.say("A snail overtakes him. It doesn't even look.");
      mood(S.hero, "sad", "sit");
      yield* to(p, { x: 420 }, 2.9, even);
      gone(S, p, false);
    },
    *SAND(S) {
      yield* take(S, "SAND", 0.4);
      S.hero.hold = undefined;
      S.hero.pose = "sit";
      mood(S.hero, "happy");
      S.say("A beach of his own. It's rather small.");
      yield* wait(2);
    },
    *LAD(S) {
      yield* wait(0.2);
      const b: Body = { ...other("lad", 420, { y: 238, pose: "row", mood: "happy" }) };
      S.others.guest = b;
      S.cue("row");
      const p = add(S, "CANOE", 420, 240, { s: 0.85 });
      yield* both(to(b, { x: 210 }, 1.3), to(p, { x: 210 }, 1.3));
      S.say("“Are you lost, sir?” “No, no. Just looking.”");
      yield* wait(2);
      b.face = 1;
      yield* both(to(b, { x: 430 }, 1.3), to(p, { x: 430 }, 1.3));
      delete S.others.guest;
    },
  },
  stuck: (S) =>
    S.did.sail
      ? ["Fine wind. If only there were somewhere to go.", "LAND"]
      : S.did.land
        ? ["Too far to row. The wind should do the work.", "SAIL"]
        : ["No wind catches a canoe like this. It needs something big and white.", "SAIL"],
  ways: [
    ["SAIL", "LAND"],
    ["SAIL", "ISLAND"],
    ["LAND", "SAIL"],
    ["ISLAND", "SAIL"],
  ],
};
function* landing(S: Stage, line: string): Script {
  mood(S.hero, "wow", "up");
  if (S.did.land) {
    S.say("There's one already. One is enough.");
    yield* wait(1.6);
    return;
  }
  S.cue("pop", 296, 200);
  yield* to(S.v, { land: 1 }, 0.7, bounce);
  S.did.land = true;
  if (S.did.sail) {
    yield* sails(S);
    return;
  }
  S.say(line);
  mood(S.hero, "happy", "sit");
  yield* wait(2);
}
/* ---------- 23 the beach ---------- */
const beach = (g: G, t: number) => {
  P.sky(g, "#5ab0ea", "#d8f0ff", 210);
  P.clouds(g, t, 100, "rgba(255,255,255,.9)", 6);
  P.water(g, 206, t * 0.7, "#3fa3d8", false);
  P.ground(g, "#e8cf8a", "#f6e3aa", 236);
  g.fillStyle = "#e8cf8a";
  g.fillRect(0, 240, 360, 14);
};
const spade: Scene = {
  id: "beach",
  name: "The island",
  letters: "SPADE",
  intro: "Sun, sand, and a big red X. He has seen films like that.",
  start: (S) => {
    S.hero.x = 74;
  },
  back: (g, S, t) => {
    beach(g, t);
    P.palm(g, 318, 246, t);
    const k = S.v.hole ?? 0;
    if (!k && !S.v.washed) {
      rod(g, [208, 246, 238, 258], C.red, 5);
      rod(g, [238, 246, 208, 258], C.red, 5);
    }
    if (k) {
      oval(g, 224, 254, 34 * k, 8 * k);
      done(g, "#6d5a42");
      curve(g, "M-20 0C-16 -20 16 -20 22 0Z", 274, 254, "#d8bd78");
    }
    if (S.v.chest) {
      const y = 262 - 30 * S.v.chest,
        o = S.v.lid ?? 0;
      box(g, 200, y - 14, 48, 26, 3);
      done(g, C.wood);
      g.save();
      g.translate(200, y - 14);
      g.rotate(-o * 1.2);
      box(g, 0, -15, 48, 16, [10, 10, 0, 0]);
      done(g, C.woodD);
      g.restore();
      box(g, 219, y - 16, 10, 11, 2);
      done(g, C.gold, 2);
    }
  },
  words: {
    *SPADE(S) {
      yield* take(S, "SPADE");
      yield* walk(S.hero, 186);
      for (let i = 0; i < 5; i++) {
        S.hero.pose = i % 2 ? "carry" : "kneel";
        S.cue("dig", 224, 250);
        yield* to(S.v, { hole: (i + 1) / 5 }, 0.28);
      }
      S.hero.hold = undefined;
      mood(S.hero, "wow", "up");
      S.cue("clank", 224, 250);
      yield* to(S.v, { chest: 1 }, 0.6);
      S.say("A treasure chest!");
      yield* wait(1);
      S.cue("creak");
      yield* to(S.v, { lid: 1 }, 0.5);
      S.cue("gift", 224, 220);
      mood(S.hero, "happy", "up");
      S.say("Full of… letters?");
      const all = [...PLANET].map((c, i) => ({ c, i }));
      S.v.fly = 0;
      yield* to(S.v, { fly: 1 }, 1.3);
      yield* wait(1.3 + all.length * 0.02);
      S.out = true;
    },
    *SEA(S) {
      mood(S.hero, "wow", "up");
      S.cue("splash", 180, 240);
      yield* to(S.v, { flood: 1 }, 0.8);
      S.v.washed = 1;
      S.say("The X is gone! No. There it is again.");
      yield* wait(0.7);
      yield* to(S.v, { flood: 0 }, 0.8);
      S.v.washed = 0;
      yield* wait(0.8);
    },
    *APE(S) {
      const p = add(S, "APE", 306, 150);
      S.cue("beast");
      yield* to(p, { y: 250 }, 0.6);
      yield* to(p, { x: 224 }, 0.7, even);
      S.say("It looks at the X. It shrugs. It has bananas.");
      yield* wait(1.6);
      yield* to(p, { x: 306 }, 0.6, even);
      yield* to(p, { y: 60 }, 0.6);
      gone(S, p, false);
    },
    *PEA(S) {
      yield* take(S, "PEA");
      yield* walk(S.hero, 190);
      const p = let_go(S);
      yield* arc(p, 224, 250, 20, 0.4);
      S.cue("tick");
      S.say("He plants it on the X. In June there will be peas.");
      yield* wait(1.9);
      gone(S, p);
    },
  },
  front: (g, S) => {
    const k = S.v.fly ?? 0;
    if (k)
      [...PLANET].forEach((c, i) => {
        const x = mix(224, 66 + i * 45, k),
          y = mix(232, 96 - Math.sin((i / 5) * Math.PI) * 26, k) - Math.sin(k * Math.PI) * 40;
        oval(g, x, y, 19 * k);
        done(g, C.cream, 3);
        text(g, c, x, y + 9 * k, 26 * k, C.ink, 0);
      });
  },
  stuck: () => ["Something is down there. His hands won't be enough.", "SPADE"],
  ways: [["SPADE"]],
};
const PLANET = "PLANET";
/* ---------- 24 the way home ---------- */
const planet: Scene = {
  id: "letters",
  name: "The way home",
  letters: PLANET,
  intro: "Six new letters. One of these words must lead home.",
  start: (S) => {
    S.hero.x = 74;
  },
  back: (g, _S, t) => {
    beach(g, t);
    P.palm(g, 320, 246, t);
    oval(g, 236, 254, 30, 6);
    done(g, "#6d5a42");
  },
  words: {
    *PLANE(S) {
      const p = add(S, "PLANE", -90, 60, { s: 1.7 });
      S.cue("engine");
      mood(S.hero, "wow", "up");
      yield* to(p, { x: 190, y: 250 }, 1.6);
      S.cue("land", 190, 250);
      S.say("He could have thought of that on day one.");
      yield* wait(1.7);
      yield* walk(S.hero, 130);
      mood(S.hero, "happy", "up");
      yield* arc(S.hero, 196, 226, 40, 0.5);
      S.hero.hide = true;
      S.cue("engine");
      yield* to(p, { x: 300 }, 0.7, drop);
      yield* to(p, { x: 520, y: -60, rot: -0.35 }, 1.3, even);
      S.out = true;
    },
    *PLANET(S) {
      const p = add(S, "PLANET", 200, -60, { s: 3 });
      S.cue("hum");
      yield* to(p, { y: 70 }, 1);
      mood(S.hero, "wow", "fall");
      S.say("A whole planet! It has its own gravity.");
      yield* to(S.hero, { y: 190, rot: 0.5 }, 0.9);
      yield* wait(1.2);
      yield* to(p, { y: -120 }, 0.7);
      yield* to(S.hero, { y: 250, rot: 0 }, 0.3, drop);
      S.cue("thud", S.hero.x, 250);
      mood(S.hero, "dizzy", "flat");
      yield* wait(0.8);
      gone(S, p, false);
    },
    *PLAN(S) {
      yield* take(S, "PLAN");
      S.say("Step one: get home. Step two is missing.");
      yield* wait(2);
    },
    *PET(S) {
      yield* take(S, "PET");
      S.say("A stone with eyes. Finally somebody to talk to.");
      mood(S.hero, "love");
      yield* wait(2);
    },
    *PLANT(S) {
      yield* take(S, "PLANT");
      S.say("The palm is jealous.");
      yield* wait(1.8);
    },
  },
  stuck: () => ["Over the sea, fast. What has wings?", "PLANE"],
  ways: [["PLANE"]],
};
/* ---------- 25 home ---------- */
function* enters(S: Stage): Script {
  S.cue("lock", 252, 190);
  yield* wait(0.4);
  S.hero.hold = undefined;
  yield* open(S);
  mood(S.hero, "happy", "up");
  S.cue("yay");
  S.say("Home! He hangs up his hat. It still isn't his.");
  yield* wait(2.4);
  yield* through(S, 274);
}
const home: Scene = {
  id: "home",
  name: "Home",
  letters: "KEYS",
  intro: "His own front door! He feels in his pockets. Oh no.",
  start: (S) => {
    S.hero.x = 92;
  },
  back: (g, S, t) => {
    P.sky(g, "#7fc0f0", "#fff0c8");
    P.clouds(g, t, 90, "rgba(255,255,255,.9)", 6);
    g.fillStyle = "#8fcf7a";
    g.beginPath();
    g.moveTo(0, 252);
    for (let x = 0; x <= 372; x += 12) g.lineTo(x, 214 - Math.sin(x * 0.018 + 1) * 14);
    g.lineTo(372, 252);
    g.fill();
    P.ground(g, "#8a7a5e", "#7fc06a");
    box(g, 186, 96, 170, 154, 2);
    done(g, "#ffe2a0", 3);
    poly(g, [168, 100, 270, 26, 372, 100]);
    done(g, C.redD, 3);
    P.door(g, 262, S.v.door ?? 0, "wood", 250, 112);
    box(g, 312, 150, 34, 38, 3);
    done(g, "#bfe8ff", 2.6);
    line(g, [329, 150, 329, 188], C.ink, 2.4);
    box(g, 30, 214, 26, 20, 4);
    done(g, C.blue);
    rod(g, [43, 234, 43, 249], C.wood, 4);
    for (const x of [130, 150, 168]) {
      line(g, [x, 249, x, 234], C.greenD, 3);
      oval(g, x, 230, 6);
      done(g, x === 150 ? C.gold : C.pink, 2);
    }
  },
  words: {
    *KEY(S) {
      yield* take(S, "KEY");
      S.say("In the end it's always the key.");
      yield* walk(S.hero, 222, 90);
      S.hero.pose = "reach";
      yield* enters(S);
    },
    *KEYS(S) {
      yield* take(S, "KEY");
      yield* walk(S.hero, 222, 90);
      for (let i = 0; i < 4; i++) {
        S.hero.pose = "reach";
        S.cue("tick", 252, 190);
        S.say(["The cell.", "The bicycle.", "The guard room.", "This one!"][i], 1);
        yield* wait(0.5);
      }
      yield* enters(S);
    },
    *SKY(S) {
      mood(S.hero, "happy", "up");
      S.say("The whole sky. All of it, and no bars.");
      S.cue("gift", 180, 80);
      yield* wait(2.3);
    },
  },
  stuck: () => ["Locked. He has been here before.", "KEY"],
  ways: [["KEY"], ["KEYS"]],
};
export const chapters: { title: string; blurb: string; levels: Scene[] }[] = [
  { title: "The cell", blurb: "The word you spell is the thing he uses.", levels: [keys, swap, opera, bone, spring] },
  {
    title: "The big house",
    blurb: "Quiet now. Some of these take two words.",
    levels: [magnet, palme, pillow, apron, soap],
  },
  {
    title: "Back doors",
    blurb: "Everything can be used for something else.",
    levels: [basket, pencil, bridge, ladder, carpet],
  },
  { title: "Gone", blurb: "As far away as possible.", levels: [feather, kitens, painter, canoe, shark] },
  { title: "The sea", blurb: "Home is behind it, somewhere.", levels: [anchor, island, spade, planet, home] },
];
export const levels = chapters.flatMap((c) => c.levels);
