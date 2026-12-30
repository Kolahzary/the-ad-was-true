// The hat goes back: fifteen more scenes. He has to get in again, and in the last chapter a letter is missing.
import { bobble, box, C, curve, done, line, mix, oval, poly, rod, spot, words as text } from "./art.ts";
import type { G } from "./art.ts";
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
  take,
  to,
  usual,
  wait,
  walk,
} from "./stage.ts";
import type { Script, Stage } from "./stage.ts";
import { creep, inCanoe, lamp, off, open, other, rowsOff, says, sea, stool, through } from "./moves.ts";
import type { Scene } from "./moves.ts";
/** Something lands next to somebody, who has something to say about it. */
function* gives(S: Stage, what: string, x: number, y: number, line: string, sec = 2): Script {
  yield* take(S, what);
  const p = let_go(S);
  S.cue("whoosh");
  yield* arc(p, x, y, 40, 0.6);
  S.say(line);
  yield* wait(sec);
  gone(S, p);
}

/* ---------- 26 the name in the hat ---------- */
const name: Scene = {
  id: "hat",
  name: "A strange hat",
  letters: "SILENT",
  intro: "The next morning. There is a name in the hat. Very, very small.",
  won: "Off he goes!",
  start: (S) => {
    S.hero.x = 84;
    add(S, "HAT", 236, 196, { keep: true });
  },
  back: (g, _S, t) => {
    P.room(g, "#ffe2a0", "#f7d58c", "#a8744a", "#bd875a");
    P.window_(g, 70, 128, 62, 58);
    g.fillStyle = "#8fd0f5";
    g.fillRect(39, 99, 62, 58);
    oval(g, 86, 114, 9);
    done(g, "#fff3c0", 0);
    line(g, [70, 99, 70, 157], C.ink, 2.4);
    P.door(g, 322, 1, "wood", 250, 112, "#8fd0f5");
    for (const x of [204, 268]) rod(g, [x, 212, x, 248], C.wood, 5);
    box(g, 190, 204, 92, 10, 3);
    done(g, C.wood);
    lamp(g, 236, 84 + Math.sin(t) * 0.6);
  },
  words: {
    *LENS(S) {
      yield* take(S, "LENS");
      yield* walk(S.hero, 206);
      S.hero.pose = "carry";
      mood(S.hero, "wow");
      S.say("“Property of… the prison director.”");
      yield* wait(2.2);
      S.cue("ouch");
      mood(S.hero, "dizzy", "up");
      S.hero.hold = undefined;
      S.say("That hat. Of all the hats in the world.");
      yield* wait(2);
      S.props = S.props.filter((p) => p.what !== "HAT");
      S.hero.look = "hatted";
      S.cue("pop", S.hero.x, 160);
      mood(S.hero, "sly", "stand");
      S.say("It has to go back. So he has to get in again.");
      yield* wait(2);
      yield* through(S, 322);
    },
    LIST: says("LIST", "Milk, bread, take back the hat."),
    *LISTEN(S) {
      yield* walk(S.hero, 206);
      mood(S.hero, "wow", "reach");
      yield* to(S.hero, { rot: 0.2 }, 0.3);
      S.say("He listens to the hat. Hats don't talk.");
      yield* wait(1.9);
      S.hero.rot = 0;
    },
    *SILENT(S) {
      S.say("Very, very quietly. Nobody else is at home.");
      yield* creep(S, 130);
      yield* wait(0.8);
    },
  },
  stuck: () => ["The letters are tiny. Something should make them bigger.", "LENS"],
  ways: [["LENS"]],
};
/* ---------- 27 the ferry ---------- */
const ferry: Scene = {
  id: "ferry",
  name: "The ferry",
  letters: "NOTICE",
  intro: "The prison is over there. The ferryman is seasick. In the harbour.",
  won: "Cast off!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 62, y: 196 });
    S.v.edge = 126;
    S.v.boatx = 234;
    S.others.ferry = other("seasick", 252, { y: 236, pose: "sit", mood: "dizzy" });
  },
  rest: (S) => {
    const f = S.others.ferry;
    Object.assign(f, { look: S.did.well ? "ferryman" : "seasick", face: -1, hold: undefined });
    mood(f, S.did.well ? "happy" : "dizzy", "sit");
  },
  back: (g, _S, t) => {
    P.sky(g, "#6fb6ea", "#ffe9c0", 230);
    P.clouds(g, t, 100, "rgba(255,255,255,.85)", 8);
    /* the prison, far away */
    curve(g, "M-60 0C-40 -20 50 -22 66 0Z", 296, 216, "#7f9a78");
    box(g, 268, 164, 54, 38, 1);
    done(g, "#8d7fb8");
    for (const x of [262, 312]) {
      box(g, x, 150, 16, 52, 1);
      done(g, "#7d74a8");
      poly(g, [x - 3, 151, x + 8, 138, x + 19, 151]);
      done(g, C.redD);
    }
    P.water(g, 212, t * 0.7, "#5ab4f0", false);
  },
  front: (g, S, t) => {
    const x = S.v.boatx;
    P.boat(g, x, 234, t);
    P.water(g, 244, t);
    P.bricks(g, "#9a94b4", "#8f89aa", -4, 208, 126, P.LOW - 208);
    line(g, [122, 208, 122, P.LOW], C.ink, 3);
    box(g, -8, 196, 138, 14, 2);
    done(g, C.wood);
    box(g, 14, 178, 14, 19, 3);
    done(g, "#4c4a68");
  },
  words: {
    *TONIC(S) {
      const f = S.others.ferry;
      if (S.did.well) {
        yield* take(S, "TONIC");
        S.say("“One spoon a day,” it says on the bottle.");
        yield* wait(1.8);
        return;
      }
      yield* take(S, "TONIC");
      const p = let_go(S);
      yield* arc(p, 240, 200, 50, 0.7);
      gone(S, p, false);
      f.hold = "TONIC";
      S.cue("bite", 240, 200);
      yield* wait(0.7);
      f.hold = undefined;
      f.look = "ferryman";
      S.did.well = true;
      S.cue("gift", 252, 180);
      mood(f, "happy", "sit");
      S.say("“Ahh! Much better. And now: the fare, please.”");
      yield* wait(2.2);
    },
    *COIN(S) {
      const f = S.others.ferry;
      yield* take(S, "COIN");
      const p = let_go(S);
      yield* arc(p, 240, 204, 50, 0.7, 9);
      S.cue("tick", 240, 204);
      if (!S.did.well) {
        S.say("“Keep it. I'm not going anywhere. Oh dear.”");
        yield* wait(1.3);
        yield* arc(p, 84, 160, 40, 0.6, -9);
        gone(S, p, false);
        yield* wait(0.7);
        return;
      }
      gone(S, p, false);
      mood(f, "happy", "up");
      S.say("“All aboard!”");
      S.cue("talk");
      yield* wait(0.8);
      yield* walk(S.hero, 112);
      yield* arc(S.hero, 206, 236, 40, 0.6);
      mood(S.hero, "happy", "sit");
      S.cue("splash", 206, 240);
      S.hero.face = f.face = 1;
      f.pose = "row";
      S.cue("row");
      yield* both(to(S.hero, { x: 446 }, 2.4, drop), to(f, { x: 492 }, 2.4, drop), to(S.v, { boatx: 474 }, 2.4, drop));
      S.out = true;
    },
    *ICE(S) {
      const f = S.others.ferry;
      yield* gives(
        S,
        "ICE",
        252,
        176,
        S.did.well ? "“Thanks, I'm fine now.”" : "On the forehead. A little less green. Not enough.",
      );
      f.pose = "sit";
    },
    *CONE(S) {
      const f = S.others.ferry;
      if (S.did.well) {
        yield* usual(S, "CONE");
        return;
      }
      yield* take(S, "CONE");
      mood(f, "wow");
      S.say("“Ice cream? Please. Take it away.” Even greener.");
      yield* wait(2.2);
    },
    NOTICE: says("NOTICE", "“Ferry to prison. Return trips: ask inside.”"),
  },
  stuck: (S) =>
    S.did.well
      ? ["He is well again, and wants his money. One will do.", "COIN"]
      : ["The poor man is green. Something from the chemist's?", "TONIC"],
  ways: [["TONIC", "COIN"]],
};
/* ---------- 28 the lighthouse ---------- */
const light: Scene = {
  id: "lighthouse",
  name: "The lighthouse",
  letters: "CANDLE",
  intro: "Night. Rocks everywhere. And the lighthouse is dark.",
  won: "Land!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 84, y: 234, pose: "sit" });
    S.v.boat = 1;
    S.others.keeper = other("keeper", 270, { y: 128, size: 0.8, pose: "sleep", mood: "asleep" });
  },
  rest: (S) => {
    S.hero.pose = "sit";
    const k = S.others.keeper;
    if (S.did.awake) mood(k, "wow", "stand");
    else mood(k, "asleep", "sleep");
  },
  back: (g, S, t) => {
    P.night(g, 220);
    P.water(g, 214, t * 0.7, "#2f5a9c", false);
    curve(g, "M-62 0C-56 -24 -30 -30 0 -30C34 -30 50 -22 60 0Z", 286, 250, "#5a5470");
    /* the tower with its stripes */
    poly(g, [250, 128, 322, 128, 332, 226, 240, 226]);
    done(g, "#fff6ec", 3);
    poly(g, [247, 152, 325, 152, 327, 174, 245, 174]);
    done(g, C.redD, 0);
    poly(g, [243, 196, 329, 196, 331, 216, 241, 216]);
    done(g, C.redD, 0);
    box(g, 276, 200, 20, 27, [10, 10, 0, 0]);
    done(g, "#4c4a68");
    box(g, 288, 82, 32, 46, 2);
    done(g, S.v.light ? "#fff0a0" : "#2b2a5e");
    line(g, [304, 82, 304, 128], C.ink, 2);
    poly(g, [282, 84, 304, 62, 326, 84]);
    done(g, C.redD);
    if (S.v.light) {
      g.fillStyle = "rgba(255,240,150,.34)";
      g.beginPath();
      g.moveTo(304, 104);
      g.lineTo(mix(300, -40, S.v.light), 70);
      g.lineTo(mix(300, -40, S.v.light), 230);
      g.fill();
    }
  },
  front: (g, S, t) => {
    /* the railing is in front of the keeper */
    line(g, [240, 112, 330, 112], C.ink, 3);
    for (let i = 0; i < 7; i++) line(g, [242 + i * 14.5, 112, 242 + i * 14.5, 128], C.ink, 2.4);
    box(g, 236, 126, 98, 7, 2);
    done(g, "#4c4a68");
    inCanoe(g, S, t);
    P.water(g, 246, t, "#24477f");
  },
  words: {
    *CAN(S) {
      const k = S.others.keeper;
      yield* take(S, "CAN");
      const p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 262, 88, 60, 0.7, 9);
      S.cue("clank", 262, 88);
      yield* arc(p, 206, 252, 30, 0.6, -6);
      S.cue("splash", 206, 246);
      gone(S, p, false);
      if (S.did.awake) {
        S.say("“I'm awake! I'm awake!”");
        yield* wait(1.5);
        return;
      }
      S.did.awake = true;
      mood(k, "wow", "up");
      S.cue("huh", 270, 50);
      S.say("“Who? What? Why is it dark? My lamp is broken!”");
      yield* wait(2.3);
    },
    *CANDLE(S) {
      const k = S.others.keeper;
      yield* take(S, "CANDLE");
      if (!S.did.awake) {
        mood(S.hero, "happy", "sit");
        S.hero.hold = "CANDLE";
        yield* wait(0.6);
        S.cue("whoosh");
        S.say("The wind blows it out. It belongs up there, in the lamp.");
        yield* wait(2.2);
        return;
      }
      const p = let_go(S);
      S.hero.pose = "sit";
      S.cue("whoosh");
      yield* arc(p, 262, 100, 60, 0.8);
      gone(S, p, false);
      k.hold = "CANDLE";
      mood(k, "happy", "carry");
      yield* wait(0.5);
      k.hold = undefined;
      const q = add(S, "CANDLE", 304, 106, { s: 0.8, back: true });
      S.cue("lit", 304, 100);
      yield* to(S.v, { light: 1 }, 0.7);
      S.say("One small candle, one very big light.");
      mood(S.hero, "happy", "sit");
      yield* wait(1.5);
      yield* rowsOff(S);
      gone(S, q, false);
    },
    LAND: says("LAND", "Land! It must be somewhere. It is dark."),
    *LAD(S) {
      const b = other("lad", 420, { y: 238, pose: "row", mood: "happy" });
      S.others.guest = b;
      S.cue("row");
      const p = add(S, "CANOE", 420, 240, { s: 0.85 });
      yield* both(to(b, { x: 190 }, 1.2), to(p, { x: 190 }, 1.2));
      S.say("“Lost again, sir?”");
      yield* wait(1.6);
      b.face = 1;
      yield* both(to(b, { x: 430 }, 1.2), to(p, { x: 430 }, 1.2));
      delete S.others.guest;
    },
    *DANCE(S) {
      S.say("Never dance in a canoe.");
      mood(S.hero, "happy", "hop");
      yield* wait(0.8);
      mood(S.hero, "wow", "fall");
      for (let i = 0; i < 4; i++) yield* to(S.hero, { rot: i % 2 ? -0.25 : 0.25 }, 0.2);
      S.hero.rot = 0;
      S.cue("splash", 100, 240);
      yield* wait(0.5);
    },
  },
  stuck: (S) =>
    S.did.awake
      ? ["He is awake, but his lamp is broken. A small light would do.", "CANDLE"]
      : ["The man up there is asleep. Something loud would wake him.", "CAN"],
  ways: [["CAN", "CANDLE"]],
};
/* ---------- 29 wanted ---------- */
const goesIn = function* (S: Stage): Script {
  yield* walk(S.hero, 288);
  yield* through(S, 318);
};
const beard: Scene = {
  id: "wanted",
  name: "Wanted",
  letters: "BEARD",
  intro: "The prison gate. The guard has a poster, and compares every face.",
  won: "He's in!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 60 });
    S.others.guard = other("guard", 246);
  },
  rest: (S) => {
    Object.assign(S.others.guard, { x: 246, face: -1, hold: undefined, hide: false });
    mood(S.others.guard, "fine", "stand");
  },
  back: (g) => {
    P.sky(g, "#8a7fc0", "#ffc9a0", 250);
    P.bricks(g, "#8d7fb8", "#8274ad", 0, 62, 360, 188);
    line(g, [0, 62, 360, 62], C.ink, 3);
    P.ground(g, "#4b6a5c", "#7fae6a");
    P.door(g, 318, 1, "gate", 250, 118, "#54487e");
    /* his own face on the wall */
    g.save();
    g.translate(162, 142);
    g.rotate(-0.04);
    box(g, -34, -50, 68, 100, 2);
    done(g, C.cream);
    text(g, "WANTED", 0, -34, 15, C.ink, 0);
    oval(g, 0, 11, 15, 14.5);
    done(g, C.skin, 2.4);
    for (const x of [-4, 6]) (oval(g, x, 10, 2), done(g, C.ink, 0));
    line(g, [-3, 18, 2, 19, 7, 17], C.ink, 2);
    box(g, -11, -22, 22, 17, 2);
    done(g, "#3a3152", 2);
    box(g, -19, -6, 38, 5, 2);
    done(g, "#3a3152", 2);
    text(g, "50", 0, 43, 16, C.redD, 0);
    g.restore();
  },
  words: {
    *BEARD(S) {
      const c = S.others.guard;
      yield* take(S, "BEARD", 0.5);
      S.hero.hold = undefined;
      S.hero.wear = "BEARD";
      S.cue("pop", S.hero.x, 200);
      mood(S.hero, "sly");
      yield* wait(0.5);
      yield* walk(S.hero, 200, 80);
      mood(c, "wow");
      S.say("The guard looks at him. At the poster. At him.");
      yield* wait(2.2);
      mood(c, "happy", "reach");
      S.say("“The one on the poster has no beard. In you go, sir.”");
      S.cue("talk");
      yield* wait(2);
      yield* goesIn(S);
    },
    *BEAR(S) {
      const c = S.others.guard,
        p = add(S, "BEAR", -50, 250, { s: 1.5 });
      S.cue("roar");
      mood(S.hero, "wow", "up");
      yield* to(p, { x: 158 }, 1.2, even);
      S.cue("huh", c.x, 160);
      mood(c, "wow", "up");
      S.say("The guard remembers that he has a dentist's appointment.");
      yield* wait(1.3);
      yield* walk(c, 430, 230);
      c.hide = true;
      yield* wait(0.4);
      S.say("The bear holds the gate open for him.");
      mood(S.hero, "happy", "stand");
      yield* to(p, { x: 226 }, 0.6, even);
      yield* goesIn(S);
    },
    *READ(S) {
      yield* walk(S.hero, 122);
      mood(S.hero, "wow", "reach");
      S.say("“50 for whoever finds him.” He had hoped for more.");
      yield* wait(2.4);
    },
    *RED(S) {
      S.hero.tint = "#ff5c49";
      mood(S.hero, "sad");
      S.others.guard.mood = "sly";
      S.say("“You look a bit red. Something to hide?”");
      S.cue("talk");
      yield* wait(2.1);
    },
    *BREAD(S) {
      const c = S.others.guard;
      yield* take(S, "BREAD");
      yield* walk(S.hero, 206);
      S.hero.hold = undefined;
      c.hold = "BREAD";
      mood(c, "happy", "carry");
      S.cue("bite", 232, 205);
      S.say("“Oh, thanks! You remind me of somebody.”");
      yield* wait(2.2);
    },
  },
  stuck: () => ["The guard only knows the face on the poster. So: another face.", "BEARD"],
  ways: [["BEARD"], ["BEAR"]],
};
/* ---------- 30 the magpie ---------- */
const magpie = (g: G, x: number, y: number, face: number, t: number, flies: boolean) => {
  const s = flies ? Math.sin(t * 18) * 9 : 0;
  g.save();
  g.translate(x, y + (flies ? 0 : Math.sin(t * 2.5)));
  g.scale(face, 1);
  if (!flies) for (const q of [-2, 4]) line(g, [q, -2, q + 1, 4], C.ink, 2.4);
  curve(g, "M-10 -8L-34 2L-30 6L-6 0Z", 0, 0, "#2f4f8a");
  oval(g, 0, -8, 13, 9, -0.2);
  done(g, "#fff");
  curve(g, `M-8 -12C0 ${-16 - s * 2} -10 ${-10 - s * 2.4} -18 ${-4 - s * 2}C-14 2 -4 0 0 -5Z`, 0, 0, "#2b2440", 2);
  oval(g, 11, -18, 8, 7.5);
  done(g, "#2b2440", 2);
  poly(g, [17, -20, 28, -16, 17, -14]);
  done(g, "#4c4a68", 1.6);
  oval(g, 13, -19, 2);
  done(g, "#fff", 0);
  g.restore();
};
function* hatBack(S: Stage): Script {
  const p = S.props.find((q) => q.what === "HAT");
  if (!p) return;
  mood(S.hero, "wow", "up");
  yield* both(walk(S.hero, 214, 170), arc(p, 214, 176, 30, 0.9, 6.28));
  gone(S, p, false);
  S.hero.look = "hatted";
  S.cue("pop", 214, 170);
  mood(S.hero, "happy", "up");
}
const swaps = (what: string) =>
  function* (S: Stage): Script {
    yield* take(S, what);
    yield* walk(S.hero, 104);
    const p = let_go(S);
    yield* arc(p, 150, 242, 30, 0.6, 7);
    S.cue("tick", 150, 240);
    S.cue("get", 150, 240);
    mood(S.hero, "sly");
    yield* wait(0.6);
    S.v.flies = 1;
    S.cue("whoosh");
    yield* to(S.v, { mx: 166, my: 240 }, 0.9);
    S.v.flies = 0;
    S.say("“Mine!” It shines much more than any hat.");
    S.cue("beast");
    yield* wait(1.2);
    yield* both(
      hatBack(S),
      (function* () {
        S.v.flies = 1;
        gone(S, p, false);
        yield* to(S.v, { mx: -60, my: 60 }, 1.1, even);
      })(),
    );
    S.say("A fair swap. Both think they won.");
    yield* wait(1.4);
    yield* off(S);
  };
const marble: Scene = {
  id: "magpie",
  name: "The magpie",
  letters: "MARBLE",
  intro: "Where's the hat? Up there. Magpies take whatever shines.",
  won: "He has it back!",
  start: (S) => {
    S.hero.x = 58;
    Object.assign(S.v, { mx: 212, my: 134 });
    add(S, "HAT", 268, 112, { keep: true });
  },
  rest: (S) => {
    Object.assign(S.v, { mx: 212, my: 134, flies: 0, sway: 0 });
  },
  back: (g, S, t) => {
    P.sky(g, "#7fc0f0", "#e8f4d8");
    P.clouds(g, t, 90, "rgba(255,255,255,.9)", 6);
    P.bricks(g, "#8d7fb8", "#8274ad", 0, 172, 360, 78);
    line(g, [0, 172, 360, 172], C.ink, 3);
    P.ground(g, "#5f8a56", "#8fc87a");
    g.save();
    g.translate(268, 250);
    g.rotate(Math.sin(t * 26) * 0.03 * (S.v.sway ?? 0));
    curve(g, "M-16 0C-8 -30 -10 -70 -12 -110H12C10 -70 12 -30 20 0Z", 0, 0, C.wood);
    rod(g, [-8, -96, -40, -112, -78, -114], C.wood, 6);
    for (const [x, y, r] of [
      [-34, -166, 30],
      [36, -160, 32],
      [0, -184, 36],
      [52, -128, 24],
      [6, -148, 30],
    ]) {
      oval(g, x, y, r, r * 0.86);
      done(g, x > 20 ? "#5fa64f" : C.green);
    }
    curve(g, "M-26 -4C-24 14 24 14 26 -4C12 2 -12 2 -26 -4Z", 0, -116, C.woodL);
    g.restore();
  },
  front: (g, S, t) => magpie(g, S.v.mx, S.v.my, S.v.flies && S.v.mx < 170 ? -1 : -1, t, !!S.v.flies),
  words: {
    MARBLE: swaps("MARBLE"),
    AMBER: swaps("AMBER"),
    *BEAR(S) {
      const p = add(S, "BEAR", -50, 250, { s: 1.5, back: true });
      mood(S.hero, "wow", "up");
      S.cue("beast");
      yield* to(p, { x: 232 }, 1.6, even);
      S.say("Bears know how to deal with trees.");
      mood(S.hero, "happy", "stand");
      for (let i = 0; i < 3; i++) {
        S.v.sway = 1;
        S.shake = 6;
        S.cue("thud", 256, 200);
        yield* wait(0.35);
      }
      S.v.sway = 0;
      S.v.flies = 1;
      yield* both(hatBack(S), to(S.v, { mx: -60, my: 40 }, 1.2, even));
      S.say("It even holds the hat out to him. Nearly politely.");
      yield* wait(1.5);
      yield* off(S);
    },
    *RAM(S) {
      yield* take(S, "RAM", 0.4);
      const p = let_go(S);
      yield* arc(p, 120, 250, 14, 0.3);
      S.cue("beast");
      yield* to(p, { x: 236 }, 0.6, drop);
      S.shake = 9;
      S.v.sway = 1;
      S.cue("thud", 252, 225);
      yield* wait(0.3);
      S.v.sway = 0;
      S.say("The tree doesn't mind. The ram has to sit down.");
      yield* to(p, { rot: -0.3 }, 0.4);
      yield* wait(1.7);
      gone(S, p);
    },
    *ARM(S) {
      yield* take(S, "ARM", 0.4);
      yield* walk(S.hero, 206);
      mood(S.hero, "angry", "up");
      for (let i = 0; i < 3; i++) {
        S.cue("hop");
        yield* arc(S.hero, 206, 250, 18, 0.35);
      }
      S.say("One arm longer. One metre too short.");
      yield* wait(1.4);
    },
    *BAR(S) {
      yield* take(S, "BAR");
      S.cue("get", 90, 200);
      S.say("The paper shines! The magpie looks. It's only paper.");
      yield* wait(1.2);
      S.cue("bite", S.hero.x + 14, 198);
      mood(S.hero, "happy");
      yield* wait(1.1);
    },
    *MEAL(S) {
      yield* usual(S, "MEAL");
      S.say("The magpie has eaten already.");
      yield* wait(1.2);
    },
  },
  stuck: () => ["It might swap the hat. For something small that shines more.", "MARBLE"],
  ways: [["MARBLE"], ["AMBER"], ["BEAR"]],
};
/* ---------- 31 the troll ---------- */
const RIDDLES: [string, string, string, string][] = [
  ["PIANO", "It has many keys,", "but opens no door.", "It isn't a keyring. One can play on it."],
  ["COIN", "It has a head and a tail,", "but no body.", "Heads or tails? One throws it."],
  ["PAINT", "It is a coat,", "and it goes on wet.", "A coat for walls and doors. Mind your sleeves."],
];
const asked = (S: Stage) => RIDDLES.findIndex(([w]) => !S.did[w]);
const answers = (word: string) =>
  function* (S: Stage): Script {
    const t = S.others.troll,
      n = asked(S),
      right = RIDDLES[n]?.[0] === word;
    if (word === "PIANO") {
      const p = add(S, "PIANO", 144, -40, { back: true });
      mood(S.hero, "wow", "up");
      yield* to(p, { y: 250 }, 0.55, bounce);
      S.shake = 9;
      S.cue("thud", 144, 250);
      yield* wait(0.4);
    } else yield* take(S, word);
    if (!right) {
      mood(t, "sly", "folded");
      S.say(S.did[word] ? "“We had that one already.”" : "“Wrong! Hm. That's a good answer to another riddle.”");
      S.cue("talk");
      yield* wait(2);
      return;
    }
    mood(t, "angry", "up");
    S.cue("yay");
    S.did[word] = true;
    S.say(
      ["“Right! That was the easy one.”", "“Right again! Who told you?”", "“Three! Nobody has ever got to three!”"][n],
    );
    mood(S.hero, "happy", word === "PIANO" ? "up" : "carry");
    yield* wait(1.9);
    if (n < 2) return;
    S.hero.hold = undefined;
    S.say("He cries a little. Then he holds the door open.");
    mood(t, "sad", "reach");
    S.cue("creak");
    yield* open(S);
    yield* wait(1);
    yield* walk(t, 214, 80);
    t.face = 1;
    yield* through(S, 316);
  };
const troll: Scene = {
  id: "troll",
  name: "Three riddles",
  letters: "CAPTION",
  intro: "Wrong door. A troll! And he only lets clever people past.",
  won: "Three out of three!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 62 });
    S.others.troll = other("troll", 236);
  },
  rest: (S) => mood(S.others.troll, "fine", "stand"),
  back: (g, S) => {
    P.room(g, "#6f7f8a", "#66757f", "#4c4a58", "#5f5c6e");
    for (const [x, y] of [
      [24, 120],
      [330, 96],
      [120, 226],
    ])
      (oval(g, x, y, 15, 5), done(g, "#6fa45c", 0));
    P.door(g, 316, S.v.door ?? 0, "wood", 250, 112);
    P.barrel(g, 20, 250);
  },
  front: (g, S) => {
    const n = asked(S);
    if (n < 0 || S.v.door) return;
    /* what he asks stays there until somebody knows it */
    box(g, 152, 82, 196, 56, 14);
    done(g, "#fff", 3);
    poly(g, [226, 136, 236, 153, 246, 136]);
    done(g, "#fff", 3);
    g.fillStyle = "#fff";
    g.fillRect(224, 130, 26, 7);
    text(g, RIDDLES[n][1], 250, 106, 16, C.ink, 0);
    text(g, RIDDLES[n][2], 250, 126, 16, C.ink, 0);
    for (let i = 0; i < 3; i++) {
      oval(g, 166 + i * 13, 82, 5.5);
      done(g, i < n ? C.gold : "#d9ccf5", 2);
    }
  },
  words: {
    PIANO: answers("PIANO"),
    COIN: answers("COIN"),
    PAINT: answers("PAINT"),
    *COAT(S) {
      yield* take(S, "COAT");
      S.say(asked(S) === 2 ? "“That is the question. I want the answer.”" : "“Very nice. Not my colour.”");
      mood(S.others.troll, "sly", "folded");
      S.cue("talk");
      yield* wait(2.1);
    },
    *CAT(S) {
      yield* take(S, "CAT", 0.4);
      const p = let_go(S);
      yield* arc(p, 130, 250, 14, 0.3);
      S.cue("beast");
      mood(S.others.troll, "wow", "up");
      S.say("“Iiih! A cat!” Even trolls have a weak spot.");
      yield* wait(1.9);
      yield* to(p, { x: -50 }, 0.9, even);
      gone(S, p, false);
    },
  },
  stuck: (S) => [RIDDLES[Math.max(0, asked(S))][3], RIDDLES[Math.max(0, asked(S))][0]],
  ways: [["PIANO", "COIN", "PAINT"]],
};
/* ---------- 32 the stage ---------- */
const curtain: Scene = {
  id: "stage",
  name: "On the stage",
  letters: "CURTAIN",
  intro: "Wrong door. A stage! And everybody is looking at him.",
  won: "What a show!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 118 });
  },
  rest: (S) => {
    S.v.flee = S.v.clap = 0;
  },
  back: (g, _S, t) => {
    P.room(g, "#5a3a5c", "#523454", "#8a5a3c", "#a8744a");
    /* a painted wood behind him */
    box(g, 60, 70, 240, 180, 0);
    done(g, "#bfe0f0", 3);
    for (const x of [92, 268]) {
      rod(g, [x, 210, x, 248], C.woodD, 6);
      oval(g, x, 180, 30, 38);
      done(g, C.green);
    }
    curve(g, "M0 0C40 -26 110 -26 150 0Z", 106, 249, "#a9cf8a", 2.4);
    g.fillStyle = "rgba(255,244,190,.34)";
    g.beginPath();
    g.moveTo(170, -40);
    g.lineTo(200, -40);
    g.lineTo(196, 250);
    g.lineTo(56, 250);
    g.fill();
    void t;
  },
  front: (g, S, t) => {
    const k = S.v.curtain ?? 0,
      w = mix(44, 188, k);
    for (const s of [0, 1]) {
      const x = s ? 360 - w : 0;
      g.fillStyle = C.redD;
      g.fillRect(x, P.TOP, w, 250 - P.TOP);
      for (let i = 1; i < 5; i++) line(g, [x + (w * i) / 5, P.TOP, x + (w * i) / 5, 246], "#8f2320", 3);
      line(g, [s ? x : w, P.TOP, s ? x : w, 250], C.ink, 3);
    }
    box(g, -10, 44, 380, 26, 0);
    done(g, "#a82c28", 3);
    for (let i = 0; i < 9; i++) (oval(g, 20 + i * 40, 70, 20, 9), done(g, i % 2 ? C.redD : "#a82c28", 2));
    /* the first row, from behind */
    const gone = S.v.flee ?? 0;
    for (let i = 0; i < 8; i++) {
      const x = 22 + i * 45 + (i % 2 ? 1 : -1) * gone * 420,
        y = 285 - (S.v.clap ? Math.abs(Math.sin(t * 9 + i)) * 7 : 0) - Math.sin(gone * 9 + i) * gone * 6;
      box(g, x - 17, y + 8, 34, 60, 10);
      done(g, ["#4b62b4", "#7fa35c", "#4b62b4", "#c04a8a"][i % 4]);
      oval(g, x, y, 15, 14.5);
      done(g, C.skin);
      if (i % 4 === 3) (oval(g, x, y - 14, 6), done(g, C.ink, 0));
      else (curve(g, "M-15 -2C-16 -18 16 -18 15 -2Z", x, y, i % 2 ? "#6b4128" : "#34478f"), 0);
    }
  },
  words: {
    *CURTAIN(S) {
      S.cue("steps");
      S.say("Down it comes. That's how one ends a show.");
      mood(S.hero, "happy", "up");
      yield* to(S.v, { curtain: 1 }, 1.5);
      S.hero.hide = true;
      S.v.clap = 1;
      S.cue("yay");
      S.say("“Bravo!” And he is already out at the back.");
      yield* wait(2.2);
      S.out = true;
    },
    *RAT(S) {
      yield* take(S, "RAT", 0.5);
      const p = let_go(S);
      yield* arc(p, 170, 250, 14, 0.3);
      S.cue("beast");
      yield* to(p, { x: 200, y: 262 }, 0.6, even);
      S.cue("squeak");
      S.say("“A RAT!” Four seconds, and the hall is empty.");
      mood(S.hero, "wow", "up");
      yield* to(S.v, { flee: 1 }, 1.5, drop);
      yield* wait(0.9);
      S.say("The rat takes a bow.");
      yield* wait(1.4);
      yield* off(S);
    },
    *CAT(S) {
      yield* take(S, "CAT", 0.4);
      const p = let_go(S);
      yield* arc(p, 170, 250, 14, 0.3);
      S.cue("beast");
      S.v.clap = 1;
      S.cue("yay");
      S.say("Applause! For the cat.");
      mood(S.hero, "sad", "shrug");
      yield* wait(1.9);
      S.v.clap = 0;
      yield* to(p, { x: 410 }, 1.2, even);
      gone(S, p, false);
    },
    *AUNT(S) {
      yield* guest(S, "aunt", 184);
      mood(S.others.guest, "happy", "up");
      S.say("“That's my nephew! Louder, dear, they can't hear you!”");
      S.cue("talk");
      mood(S.hero, "wow", "shrug");
      yield* wait(2.2);
      yield* leave(S);
    },
    *ART(S) {
      yield* take(S, "ART");
      S.say("“Is that art?” “I think so.” Careful applause.");
      S.v.clap = 1;
      yield* wait(2.1);
      S.v.clap = 0;
    },
  },
  stuck: () => ["The show needs an end. What comes down when it's over?", "CURTAIN"],
  ways: [["CURTAIN"], ["RAT"]],
};
/* ---------- 33 the lion ---------- */
const lion = (g: G, S: Stage, x: number, y: number, t: number) => {
  const well = S.v.well ?? 0,
    s = Math.sin(t * 2.4);
  g.save();
  g.translate(x, y);
  g.scale(-1, 1);
  line(g, [-34, -12, -50, -20, -54, -38 + s * 4], C.ink, 6);
  oval(g, -54, -41 + s * 4, 6, 8);
  done(g, "#a8622a");
  curve(g, "M-36 0C-46 -34 -20 -52 2 -48C18 -44 20 -20 18 0Z", 0, 0, "#f0b04a");
  for (const q of [-26, 6]) (box(g, q, -9, 22, 10, 5), done(g, "#f0b04a"));
  /* the paw it holds up */
  if (!well) {
    line(g, [14, -26, 38, -30 + s], C.ink, 15);
    line(g, [14, -26, 38, -30 + s], "#f0b04a", 10);
    oval(g, 42, -31 + s, 10, 9);
    done(g, "#f7c873");
    if (!S.v.pulled) {
      rod(g, [45, -36 + s, 60, -52 + s], C.greenD, 3.4);
      line(g, [40, -44 + s, 36, -49 + s], C.red, 2.4);
      line(g, [52, -30 + s, 58, -29 + s], C.red, 2.4);
    }
  }
  g.translate(8, -62 + s * 0.6);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    oval(g, Math.cos(a) * 21, Math.sin(a) * 20, 10);
    done(g, "#c9742e", 2);
  }
  oval(g, 0, 0, 21, 20);
  done(g, "#f7c873", 0);
  for (const q of [-13, 14]) (oval(g, q, -17, 5), done(g, "#f0b04a", 2));
  oval(g, 1, 1, 18, 17);
  done(g, "#f7c873");
  for (const q of [-5, 9])
    if (well) line(g, [q - 3, -2, q, -5, q + 3, -2], C.ink, 2.4);
    else {
      oval(g, q, -3, 2.4);
      done(g, C.ink, 0);
      line(g, [q - 4, q < 0 ? -9 : -12, q + 4, q < 0 ? -12 : -9], C.ink, 2);
    }
  poly(g, [-1, 3, 7, 3, 3, 8]);
  done(g, C.ink, 0);
  if (well) curve(g, "M-5 10C0 16 7 16 11 10Z", 0, 0, "#8f2b3a", 1.8);
  else line(g, [-3, 14, 3, 11, 9, 14], C.ink, 2.2);
  g.restore();
};
const slipper: Scene = {
  id: "lion",
  name: "The lion",
  letters: "SLIPPER",
  intro: "Wrong door. A lion! But it only holds up its paw. There's a thorn in it.",
  won: "A friend for life!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 56 });
  },
  rest: (S) => {
    S.v.well = S.v.pulled = 0;
  },
  back: (g, S, t) => {
    P.room(g, "#c9a978", "#bf9f6e", "#a8844a", "#c9a45e");
    for (const x of [30, 62, 94]) rod(g, [x, P.TOP, x, 90], C.iron, 3.4);
    P.door(g, 324, S.v.door ?? 0, "iron", 250, 112);
    for (let i = 0; i < 16; i++) {
      const x = spot(i, 21) * 340 + 6;
      line(g, [x, 254 + spot(i, 22) * 20, x + 14, 251 + spot(i, 23) * 22], "#e8cf8a", 3);
    }
    lion(g, S, 232, 250, t);
  },
  words: {
    *PLIERS(S) {
      yield* take(S, "PLIERS");
      yield* creep(S, 158);
      S.hero.pose = "reach";
      S.say("Hold still. This won't… well, it will.");
      yield* wait(1.4);
      for (let i = 0; i < 3; i++) yield* to(S.hero, { x: i % 2 ? 158 : 152 }, 0.14);
      S.cue("pop", 176, 200);
      S.v.pulled = 1;
      yield* to(S.hero, { x: 138 }, 0.2);
      S.hero.hold = undefined;
      S.cue("roar");
      S.shake = 9;
      mood(S.hero, "wow", "up");
      yield* wait(1);
      S.v.well = 1;
      S.cue("love", 224, 160);
      S.say("It purrs. It sounds like a tractor.");
      mood(S.hero, "happy", "stand");
      yield* wait(1.7);
      S.cue("creak");
      yield* open(S);
      yield* through(S, 324);
    },
    *SLIPPER(S) {
      yield* take(S, "SLIPPER");
      const p = let_go(S);
      yield* arc(p, 196, 214, 40, 0.6, 4);
      S.cue("bite", 200, 205);
      yield* wait(0.8);
      S.cue("bite", 200, 205);
      yield* wait(0.5);
      yield* arc(p, 92, 244, 40, 0.6, -6);
      S.say("It brings the slipper back. What is left of it.");
      yield* wait(1.8);
      gone(S, p);
    },
    PIE: (S) => gives(S, "PIE", 204, 206, "It licks once. It can't enjoy it, with that paw.", 2.1),
    *LIP(S) {
      yield* take(S, "LIP", 0.4);
      yield* creep(S, 158);
      S.hero.hold = undefined;
      S.cue("kiss", 182, 200);
      mood(S.hero, "love");
      S.say("A kiss for the paw. It helps a little. The thorn stays.");
      yield* wait(2.1);
    },
    *PIPER(S) {
      yield* guest(S, "piper", 112, -60);
      S.others.guest.face = 1;
      mood(S.others.guest, "sing", "carry");
      S.cue("sing", 112, 170);
      S.say("The piper plays. The lion cries even more.");
      yield* wait(2.2);
      yield* leave(S, -60);
    },
  },
  stuck: () => ["That thorn has to come out. Fingers are too thick for it.", "PLIERS"],
  ways: [["PLIERS"]],
};
/* ---------- 34 the seesaw ---------- */
const whales: Scene = {
  id: "seesaw",
  name: "The seesaw",
  letters: "WHALES",
  intro: "The door is up there. And here is a seesaw. He gets on and waits.",
  won: "Up he goes!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 92, y: 241 });
    S.v.tilt = 0;
  },
  rest: (S) => {
    S.v.tilt = 0;
  },
  back: (g, S) => {
    P.room(g, "#8d7fb8", "#8274ad", "#5b4f86", "#6d609b");
    /* the way on, high up */
    P.door(g, 322, S.v.door ?? 0, "wood", 130, 74);
    box(g, 262, 130, 110, 14, 2);
    done(g, C.wood);
    for (const x of [276, 340]) (poly(g, [x, 144, x + 16, 144, x, 164]), done(g, C.woodD));
    poly(g, [148, 250, 172, 222, 196, 250]);
    done(g, C.blue);
    g.save();
    g.translate(172, 224);
    g.rotate(mix(-0.24, 0.24, S.v.tilt));
    box(g, -98, -5, 196, 10, 4);
    done(g, C.gold);
    for (const x of [-76, 76]) rod(g, [x, -5, x, -17], C.iron, 3.4);
    g.restore();
  },
  words: {
    *WHALE(S) {
      const p = add(S, "WHALE", 252, -90, { s: 1.35 });
      mood(S.hero, "wow", "up");
      S.cue("whoosh");
      yield* to(p, { y: 214 }, 0.7, drop);
      S.shake = 15;
      S.cue("thud", 252, 230);
      S.cue("boing", 92, 240);
      S.hero.pose = "fall";
      S.say("A whale is exactly heavy enough.");
      yield* both(to(S.v, { tilt: 1 }, 0.18), to(p, { y: 250 }, 0.18), arc(S.hero, 288, 130, 118, 1.2, Math.PI * 2));
      S.hero.rot = 0;
      S.cue("land", 288, 130);
      mood(S.hero, "happy", "kneel");
      yield* wait(1.1);
      S.cue("creak");
      yield* open(S, 0.4);
      yield* through(S, 322);
    },
    *SEAL(S) {
      const p = add(S, "SEAL", 250, -40, { flip: true });
      yield* to(p, { y: 204 }, 0.6, drop);
      S.cue("land", 250, 210);
      S.hero.pose = "fall";
      yield* both(to(S.v, { tilt: 0.55 }, 0.2), to(p, { y: 228 }, 0.2), arc(S.hero, 92, 230, 34, 0.7));
      mood(S.hero, "wow", "hop");
      S.say("Half a metre. And the seal wants to do it again.");
      yield* wait(2);
      yield* both(to(S.v, { tilt: 0 }, 0.4), to(S.hero, { y: 241 }, 0.4), arc(p, 330, 250, 20, 0.5));
      yield* to(p, { x: 410 }, 0.5, even);
      gone(S, p, false);
    },
    *SAW(S) {
      yield* take(S, "SAW");
      S.say("Half a seesaw is only a see. Or a saw. He puts it away.");
      yield* wait(2.3);
    },
  },
  stuck: () => ["Something should land on the other end. Something REALLY heavy.", "WHALE"],
  ways: [["WHALE"]],
};
/* ---------- 35 the yard ---------- */
const snowman: Scene = {
  id: "july",
  name: "The yard in July",
  letters: "SNOWMAN",
  intro: "The yard, in July. The guard asks everything on two legs for its name.",
  won: "Past him!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 56 });
    S.others.guard = other("guard", 212);
  },
  rest: (S) => {
    Object.assign(S.others.guard, { x: 212, face: -1 });
    mood(S.others.guard, S.did.snow ? "sad" : "fine", S.did.snow ? "folded" : "stand");
    S.v.snow = S.did.snow ? 1 : 0;
  },
  back: (g, S, t) => {
    const k = S.v.snow ?? 0;
    P.sky(g, k > 0.5 ? "#8fa4c0" : "#5ab0ea", k > 0.5 ? "#dfe8f2" : "#ffe9b0");
    if (k < 0.5) (oval(g, 74, 88, 22), done(g, "#ffe27a", 0));
    P.bricks(g, "#b09ac4", "#a68fbb", 0, 128, 360, 122);
    line(g, [0, 128, 360, 128], C.ink, 3);
    P.ground(g, k ? "#dfe8f4" : "#c9a978", k ? "#fff" : "#dcc094");
    P.door(g, 318, S.v.door ?? 0, "iron", 250, 104);
    if (k) {
      g.globalAlpha = k;
      box(g, -6, 121, 372, 10, 5);
      done(g, "#fff", 2);
      box(g, 278, 136, 80, 8, 4);
      done(g, "#fff", 2);
      g.globalAlpha = 1;
    } else for (const x of [20, 140, 250]) curve(g, "M0 0L-4 -12M2 0L4 -14M4 0L12 -9", x, 249, null, 3, C.greenD);
    void t;
  },
  front: (g, S, t) => {
    const k = S.v.snow ?? 0;
    if (!k) return;
    g.fillStyle = "#fff";
    for (let i = 0; i < 70 * k; i++) {
      const y = ((spot(i, 31) * 720 + t * (44 + spot(i, 32) * 40)) % 720) - 420,
        x = spot(i, 33) * 380 - 10 + Math.sin(t + i) * 9;
      oval(g, x, y, 1.6 + spot(i, 34) * 2);
      g.fill();
    }
  },
  words: {
    *SNOW(S) {
      yield* take(S, "SNOW", 0.4);
      if (S.did.snow) {
        const p = let_go(S);
        yield* arc(p, 206, 190, 40, 0.5);
        S.cue("puff", 206, 190);
        gone(S, p, false);
        mood(S.others.guard, "angry", "up");
        S.say("“Who was that?!” Nobody was that.");
        yield* wait(1.8);
        return;
      }
      S.hero.hold = undefined;
      mood(S.hero, "wow", "up");
      S.cue("whoosh");
      yield* to(S.v, { snow: 1 }, 1);
      S.did.snow = true;
      mood(S.others.guard, "sad", "folded");
      S.say("Snow in July. The guard has only his thin jacket.");
      yield* wait(2.1);
    },
    *SNOWMAN(S) {
      const c = S.others.guard,
        h = S.hero,
        p = add(S, "SNOWMAN", h.x, h.y, { s: 1.15 });
      S.cue("pop", h.x, 200);
      if (!S.did.snow) {
        mood(c, "wow");
        S.say("A snowman in July. For eleven seconds.");
        yield* wait(1);
        S.cue("drip", h.x, 230);
        yield* both(to(p, { alpha: 0.2, y: 262 }, 1.3), wait(1.3));
        S.cue("splash", h.x, 246);
        gone(S, p, false);
        mood(h, "sad", "shrug");
        yield* wait(0.9);
        return;
      }
      /* he is inside, and the hat is still on */
      h.hide = true;
      const hat = add(S, "HAT", h.x, h.y - 74);
      const glide = (x: number) => both(to(p, { x }, 0.9), to(hat, { x }, 0.9));
      yield* wait(0.5);
      S.cue("step");
      yield* glide(136);
      S.cue("huh", c.x, 160);
      mood(c, "wow", "stand");
      S.say("“Was that snowman over there just now?”");
      yield* wait(1.9);
      c.face = 1;
      mood(c, "sad", "folded");
      S.cue("step");
      yield* both(to(p, { x: 262, y: 256 }, 1.5), to(hat, { x: 262, y: h.y - 68 }, 1.5));
      c.face = 1;
      S.say("“Nice hat,” says the guard. “My boss has one like that.”");
      yield* wait(2.3);
      yield* open(S, 0.4);
      yield* both(to(p, { x: 318, y: 250 }, 0.7), to(hat, { x: 318, y: h.y - 74 }, 0.7));
      S.cue("shut");
      gone(S, p, false);
      gone(S, hat, false);
      yield* wait(0.4);
      S.out = true;
    },
    *SWAN(S) {
      yield* take(S, "SWAN", 0.4);
      const p = let_go(S);
      yield* arc(p, 104, 250, 14, 0.3);
      S.cue("beast");
      S.say("“Name?” The swan walks on. Nobody asks a swan twice.");
      yield* to(p, { x: 420 }, 2.4, even);
      gone(S, p, false);
    },
    *MAN(S) {
      yield* guest(S, "man", 116, -60);
      S.others.guest.face = 1;
      S.say("“Name?” “Smith.” “In you go.” So easy, with papers.");
      S.cue("talk");
      yield* wait(2.1);
      yield* leave(S);
    },
  },
  stuck: (S) =>
    S.did.snow
      ? ["He needs to stand around without anybody asking. In the snow.", "SNOWMAN"]
      : ["It's too hot for a good disguise. If only it were winter.", "SNOW"],
  ways: [["SNOW", "SNOWMAN"]],
};
/* ---------- 36 the king's door: from here on a letter is missing ---------- */
/** The missing letter, like the ones on the wheel. */
const tile = (g: G, c: string, x: number, y: number, r = 15) => {
  oval(g, x, y, r);
  done(g, C.cream, 3);
  text(g, c, x, y + r * 0.42, r * 1.25, C.ink, 0);
};
/** It flies to him, and from now on it can be spelled with. */
function* wins(S: Stage, x: number, y: number, line: string): Script {
  Object.assign(S.v, { fly: 1, lx: x, ly: y });
  S.cue("get", x, y);
  yield* arc2(S, S.hero.x + 8, S.hero.y - 96, 0.8);
  S.did.letter = true;
  mood(S.hero, "happy", "up");
  S.cue("gift", S.v.lx, S.v.ly);
  S.say(line);
  yield* wait(2);
  S.v.fly = 0;
}
function* arc2(S: Stage, x: number, y: number, sec: number): Script {
  const o = { x: S.v.lx, y: S.v.ly };
  yield* both(
    arc(o, x, y, 40, sec),
    (function* () {
      for (let t = 0; t < sec;) {
        t += yield;
        Object.assign(S.v, { lx: o.x, ly: o.y });
      }
    })(),
  );
}
const crown: Scene = {
  id: "crown",
  name: "Kings only",
  letters: "CORNW",
  late: "Something on the wheel is missing. The crow has it.",
  intro: "“Kings only,” says the guard. And look: the crow has stolen a letter!",
  won: "Your Majesty!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 58 });
    S.others.guard = other("guard", 262, { pose: "folded" });
  },
  rest: (S) => mood(S.others.guard, "fine", "folded"),
  back: (g, S, t) => {
    P.room(g, "#a03a4c", "#963345", "#5b3a4a", "#7a4a5c");
    box(g, 96, 252, 230, 12, 0);
    done(g, C.gold, 0);
    P.door(g, 322, S.v.door ?? 0, "wood", 250, 124);
    curve(g, "M-12 6L-14 -8L-6 -2L0 -12L6 -2L14 -8L12 6Z", 322, 116, C.gold);
    rod(g, [146, 248, 146, 156], C.gold, 4);
    rod(g, [124, 156, 168, 156], C.gold, 4);
    crowOn(g, 146, 144, t);
    if (!S.did.letter && !S.v.fly) tile(g, "W", 166, 141);
  },
  front: (g, S) => {
    if (S.v.fly) tile(g, "W", S.v.lx, S.v.ly);
  },
  words: {
    *CORN(S) {
      yield* take(S, "CORN");
      const p = let_go(S);
      yield* arc(p, 158, 140, 40, 0.6);
      S.cue("bite", 160, 140);
      if (S.did.letter) {
        S.say("“Caw.” It is full. It takes it anyway.");
        yield* wait(1.7);
        gone(S, p, false);
        return;
      }
      yield* wins(S, 166, 141, "Corn for a letter! Now he has a W.");
      gone(S, p, false);
    },
    *CROWN(S) {
      const c = S.others.guard,
        h = S.hero;
      yield* take(S, "CROWN", 0.6);
      h.hold = undefined;
      h.look = "hero";
      h.wear = "CROWN";
      S.cue("pop", h.x, 170);
      mood(h, "happy", "stand");
      yield* wait(0.5);
      yield* walk(h, 206, 70);
      mood(c, "wow", "kneel");
      S.say("“Your Majesty! Nobody told us you were coming!”");
      S.cue("talk");
      yield* wait(2.1);
      S.cue("creak");
      yield* open(S);
      yield* through(S, 322);
    },
    *CROW(S) {
      yield* take(S, "CROW", 0.4);
      const p = let_go(S);
      yield* to(p, { x: 118, y: 148 }, 0.5);
      p.y = 148;
      S.cue("beast");
      S.say("Now there are two. They talk about him.");
      yield* wait(2.1);
      yield* to(p, { x: -40, y: 40 }, 0.8);
      gone(S, p, false);
    },
    *COW(S) {
      yield* take(S, "COW", 0.4);
      const p = let_go(S);
      yield* arc(p, 150, 250, 14, 0.3);
      S.cue("beast");
      mood(S.others.guard, "sly", "folded");
      S.say("“Is that a king?” Moo. “I didn't think so.”");
      yield* wait(2.1);
      p.flip = true;
      yield* to(p, { x: -60 }, 1.2, even);
      gone(S, p, false);
    },
  },
  stuck: (S) =>
    S.did.letter
      ? ["Only kings. How does one know that somebody is a king?", "CROWN"]
      : ["The crow won't give the letter back for nothing. It looks hungry.", "CORN"],
  ways: [["CORN", "CROWN"]],
};
const crowOn = (g: G, x: number, y: number, t: number) => {
  const s = Math.sin(t * 2.2);
  for (const q of [-3, 4]) line(g, [x + q, y + 4, x + q, y + 11], C.ink, 2.6);
  curve(g, "M-26 10C-20 -2 -12 -16 4 -18C14 -18 16 -4 8 4C-2 10 -14 8 -26 10Z", x, y, "#3a3458");
  oval(g, x + 7, y - 18 + s, 9);
  done(g, "#3a3458");
  poly(g, [x + 14, y - 21 + s, x + 27, y - 14 + s, x + 13, y - 13 + s]);
  done(g, "#f0a83a", 1.8);
  oval(g, x + 9, y - 20 + s, 2);
  done(g, "#fff", 0);
};
/* ---------- 37 the thick wall ---------- */
const shovel: Scene = {
  id: "wall2",
  name: "The thick wall",
  letters: "SHOVEL",
  intro: "No door at all this time. Only a wall, three metres thick.",
  won: "Just like that!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 70 });
  },
  rest: (S) => {
    S.v.dug = 0;
  },
  back: (g, S) => {
    P.room(g, "#6f7f8a", "#66757f", "#7a6248", "#96795a");
    P.bricks(g, "#8d88a8", "#827d9c", 214, P.TOP, 146, 250 - P.TOP);
    line(g, [214, P.TOP, 214, 250], C.ink, 3);
    for (const [x, y] of [
      [240, 90],
      [306, 132],
      [250, 200],
    ])
      line(g, [x, y, x + 8, y + 9, x + 4, y + 18, x + 12, y + 28], "rgba(35,18,59,.35)", 2.4);
    lamp(g, 110, 66);
    const k = S.v.dug ?? 0;
    if (k) {
      oval(g, 128, 254, 28 * k, 8 * k);
      done(g, "#3a2a1e");
      curve(g, "M-22 0C-18 -24 18 -24 24 0Z", 168, 253, "#96795a");
    }
  },
  words: {
    *HOLE(S) {
      yield* take(S, "HOLE");
      yield* walk(S.hero, 196);
      S.hero.pose = "reach";
      const p = let_go(S, { back: true });
      yield* to(p, { x: 262, y: 212, s: 1.7 }, 0.4);
      S.cue("pop", 262, 212);
      S.say("He puts the hole on the wall. It holds.");
      mood(S.hero, "wow", "reach");
      yield* wait(1.9);
      mood(S.hero, "happy", "up");
      yield* both(arc(S.hero, 262, 236, 26, 0.6), to(S.hero, { size: 0.7 }, 0.6));
      S.hero.hide = true;
      S.cue("land");
      yield* wait(0.5);
      S.say("And he takes it with him. One never knows.");
      yield* to(p, { s: 0.1 }, 0.4);
      gone(S, p);
      yield* wait(1.5);
      S.out = true;
    },
    *SHOVEL(S) {
      const h = S.hero;
      yield* take(S, "SHOVEL");
      yield* walk(h, 104);
      for (let i = 0; i < 5; i++) {
        h.pose = i % 2 ? "carry" : "kneel";
        S.cue("dig", 128, 250);
        yield* to(S.v, { dug: (i + 1) / 5 }, 0.24);
      }
      yield* arc(h, 128, 300, 20, 0.4);
      h.hide = true;
      S.say("He digs. Left. No, right. All night long.");
      yield* to(S.v, { dim: 1 }, 0.5);
      yield* wait(1.6);
      yield* to(S.v, { dim: 0 }, 0.5);
      h.hide = false;
      h.hold = undefined;
      mood(h, "dizzy", "up");
      yield* arc(h, 104, 250, 60, 0.6);
      S.cue("land", 104, 250);
      S.say("And comes out exactly where he began.");
      yield* wait(2);
    },
    *HOSE(S) {
      yield* take(S, "HOSE");
      S.cue("splash", 206, 190);
      S.say("Now it is a clean wall. Still three metres thick.");
      yield* wait(2.1);
    },
    *SHOE(S) {
      yield* take(S, "SHOE");
      yield* walk(S.hero, 190);
      S.cue("thud", 212, 230);
      S.shake = 4;
      mood(S.hero, "dizzy", "hop");
      S.say("He kicks the wall. The shoe is fine. The toe isn't.");
      yield* wait(2.1);
    },
    *VOLE(S) {
      yield* take(S, "VOLE", 0.4);
      const p = let_go(S);
      yield* arc(p, 118, 250, 14, 0.3);
      S.cue("beast");
      yield* to(p, { x: 212 }, 0.9, even);
      gone(S, p);
      S.say("It knows a way through. It's four centimetres wide.");
      yield* wait(2.1);
    },
  },
  stuck: () => ["Digging takes all night. What if he already had what one digs?", "HOLE"],
  ways: [["HOLE"]],
};
/* ---------- 38 old friends ---------- */
const blanket: Scene = {
  id: "bruno",
  name: "Old friends",
  letters: "BLANKET",
  intro: "Bruno! He is so happy to see him. So happy, and so LOUD.",
  won: "Good night, Bruno!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 58 });
    S.dogs.dog = { x: 176, y: FLOOR, face: -1, pose: "bark", t: 0 };
    S.others.guard = other("guard", 262, { y: 134, size: 0.8, pose: "sleep", mood: "asleep" });
  },
  rest: (S) => {
    Object.assign(S.dogs.dog, { x: 176, y: FLOOR, face: -1, pose: "bark" });
    mood(S.others.guard, "asleep", "sleep");
  },
  back: (g, S) => {
    P.night(g);
    P.bricks(g, "#6a5a9c", "#61528f", 0, 60, 360, 190);
    line(g, [0, 60, 360, 60], C.ink, 3);
    P.ground(g, "#4b6a5c", "#7fae6a");
    P.door(g, 322, S.v.door ?? 0, "iron", 250, 104);
    curve(g, "M-26 0V-30L0 -50L26 -30V0Z", 112, 250, C.redD);
    curve(g, "M-12 0V-14C-12 -30 12 -30 12 -14V0Z", 112, 250, C.ink, 0);
    text(g, "BRUNO", 112, 214, 11, "#fff", 0);
    /* the guard sleeps at the window, still */
    box(g, 228, 72, 66, 64, 2);
    done(g, "#ffe9a8", 3);
  },
  front: (g) => {
    box(g, 222, 118, 78, 26, 2);
    done(g, "#7d74a8", 3);
  },
  words: {
    *BLANKET(S) {
      const d = S.dogs.dog;
      yield* take(S, "BLANKET");
      yield* walk(S.hero, 128);
      const p = let_go(S);
      yield* arc(p, 172, 236, 30, 0.5);
      p.s = 1.25;
      d.pose = "sleep";
      S.cue("snore", 176, 210);
      S.say("Bruno turns around three times. Then he snores.");
      mood(S.hero, "love", "kneel");
      yield* wait(2.2);
      yield* creep(S, 268);
      yield* open(S, 0.8);
      yield* through(S, 322);
    },
    *BELT(S) {
      const d = S.dogs.dog;
      yield* take(S, "BELT");
      d.pose = "run";
      S.cue("bark", d.x, 210);
      S.say("Bruno thinks that means a walk. WALK! WALK! WALK!");
      for (let i = 0; i < 4; i++) {
        d.face = i % 2 ? 1 : -1;
        yield* to(d, { x: i % 2 ? 176 : 118 }, 0.45, even);
      }
      d.pose = "bark";
      yield* wait(0.6);
    },
    *KALE(S) {
      const d = S.dogs.dog;
      yield* take(S, "KALE");
      const p = let_go(S);
      yield* arc(p, 142, 244, 30, 0.5);
      d.pose = "sit";
      S.say("He smells it. He has never been so disappointed.");
      yield* wait(2.2);
      gone(S, p);
      d.pose = "bark";
    },
    *TABLE(S) {
      const d = S.dogs.dog,
        p = add(S, "TABLE", 176, -40);
      yield* to(p, { y: 250 }, 0.55, bounce);
      S.cue("thud", 176, 250);
      d.pose = "sit";
      S.say("He sits down and waits for dinner. LOUDLY.");
      yield* wait(1);
      d.pose = "bark";
      S.cue("bark", 160, 205);
      yield* wait(1.1);
      gone(S, p);
    },
    *BEAK(S) {
      yield* usual(S, "BEAK");
      S.say("Bruno knows him anyway. Dogs use the nose.");
      yield* wait(1.4);
    },
    *TEA(S) {
      yield* gives(S, "TEA", 146, 242, "Bruno prefers coffee. That would be worse.", 2.1);
    },
  },
  stuck: () => ["He's far too excited to sleep. Something soft and warm, maybe?", "BLANKET"],
  ways: [["BLANKET"]],
};
/* ---------- 39 letter soup ---------- */
const soup: Scene = {
  id: "lettersoup",
  name: "Letter soup",
  letters: "LADLEB",
  late: "One place on the wheel is empty. That letter swims in the soup.",
  intro: "“Nobody goes through here before dinner!” says the cook. It's letter soup.",
  won: "Dinner time!",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 54 });
    S.others.cook = other("cook", 236, { pose: "folded", mood: "angry" });
  },
  rest: (S) => {
    Object.assign(S.others.cook, { x: 236, face: -1 });
    mood(S.others.cook, "angry", "folded");
  },
  back: (g, S, t) => {
    P.room(g, "#f0dcae", "#e6d09e", "#a8744a", "#bd875a");
    line(g, [40, 96, 220, 96], C.ink, 4);
    for (const [x, c] of [
      [70, C.redD],
      [104, "#4c4a68"],
      [204, C.gold],
    ] as const)
      (line(g, [x, 96, x, 108], C.ink, 2.4), oval(g, x, 119, 12), done(g, c));
    P.door(g, 318, S.v.door ?? 0, "wood");
    stool(g, 20, 18);
    /* the pot, with the soup in it */
    box(g, 118, 232, 74, 18, 2);
    done(g, "#6d5a6e");
    for (const x of [130, 150, 170]) curve(g, "M0 0C-5 -6 0 -9 2 -14C6 -8 9 -4 6 0Z", x, 247, "#ff8a3a", 1.6);
    curve(g, "M-38 -46H38V-8C38 4 -38 4 -38 -8Z", 155, 232, "#6d6a92");
    oval(g, 155, 186, 38, 9);
    done(g, "#ff9d3c");
    ["A", "E", "S", "O"].forEach((c, i) => {
      const a = t * 0.5 + i * 1.57;
      text(g, c, 155 + Math.cos(a) * 24, 189 + Math.sin(a) * 4, 11, C.cream, 2.4);
    });
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.4 + i / 3) % 1;
      oval(g, 155 + Math.sin(t * 2 + i) * 9, 174 - q * 36, 4 + q * 8);
      g.fillStyle = `rgba(255,255,255,${0.7 * (1 - q)})`;
      g.fill();
    }
    if (!S.did.letter && !S.v.fly) tile(g, "B", 155 + Math.sin(t * 0.8) * 9, 180 + Math.sin(t * 2.2) * 2, 13);
  },
  front: (g, S) => {
    if (S.v.fly) tile(g, "B", S.v.lx, S.v.ly);
  },
  words: {
    *LADLE(S) {
      yield* take(S, "LADLE");
      yield* walk(S.hero, 100);
      S.hero.pose = "reach";
      S.cue("splash", 150, 186);
      yield* wait(0.6);
      if (S.did.letter) {
        S.say("Only vowels left. They taste of nothing.");
        yield* wait(1.8);
        return;
      }
      yield* wins(S, 155, 178, "Got it! A B, still warm.");
    },
    *BELL(S) {
      const c = S.others.cook;
      yield* take(S, "BELL");
      S.cue("bell", S.hero.x + 24, 200);
      S.shake = 4;
      S.say("DING DONG! Dinner!");
      yield* wait(1.3);
      mood(c, "wow", "up");
      S.say("“Already? The plates! THE PLATES!”");
      S.cue("talk");
      yield* wait(1.5);
      S.hero.hold = undefined;
      yield* walk(c, 440, 200);
      c.hide = true;
      mood(S.hero, "happy");
      S.cue("creak");
      yield* open(S);
      yield* through(S, 318);
    },
    *BED(S) {
      yield* usual(S, "BED");
      S.say("“This is a kitchen, not a hotel!”");
      mood(S.others.cook, "angry", "up");
      yield* wait(1.4);
    },
    *LABEL(S) {
      yield* take(S, "LABEL");
      S.say("“May contain traces of letters.”");
      yield* wait(1.9);
    },
  },
  stuck: (S) =>
    S.did.letter
      ? ["Everybody would run if it were dinner time. How do they hear it?", "BELL"]
      : ["One letter still swims in the soup. It's too hot for fingers.", "LADLE"],
  ways: [["LADLE", "BELL"]],
};
/* ---------- 40 the director ---------- */
const desk: Scene = {
  id: "director",
  name: "The director",
  letters: "STONEH",
  late: "One place on the wheel is empty. The director will notice which.",
  intro: "The director. He wears a very silly hat. “Well? Explain yourself.”",
  won: "The right hat!",
  done: "Home again, and this time by the front door. He hangs up his hat. His own.",
  start: (S) => {
    Object.assign(S.hero, { look: "hatted", x: 74 });
    S.others.boss = other("director", 246, { mood: "angry", y: 228 });
  },
  rest: (S) => {
    const b = S.others.boss;
    b.hold = undefined;
    mood(b, "angry", "stand");
  },
  back: (g) => {
    P.room(g, "#7f6a5a", "#766252", "#7a3a3c", "#94484a");
    P.window_(g, 60, 112, 60, 60);
    box(g, 126, 78, 60, 74, 2);
    done(g, C.gold, 3);
    box(g, 132, 84, 48, 62, 1);
    done(g, "#d9ccf5", 2);
    oval(g, 156, 118, 12);
    done(g, C.skin, 2);
    line(g, [148, 122, 156, 124, 164, 122], "#e6e4ef", 5);
    box(g, 146, 92, 20, 16, 2);
    done(g, "#3a3152", 2);
    box(g, 138, 106, 36, 5, 2);
    done(g, "#3a3152", 2);
    for (let r = 0; r < 3; r++) {
      box(g, 290, 86 + r * 34, 74, 7, 1);
      done(g, C.wood);
      for (let i = 0; i < 6; i++) {
        box(g, 294 + i * 11, 62 + r * 34 + spot(i, r) * 6, 10, 24 - spot(i, r) * 6, 1);
        done(g, ["#c93a35", "#5aa0e8", "#6fb85c", "#e2a03a"][(i + r) % 4], 1.8);
      }
    }
  },
  front: (g, S) => {
    box(g, 186, 206, 124, 46, 3);
    done(g, C.wood, 3);
    box(g, 178, 200, 140, 10, 3);
    done(g, C.woodL, 3);
    box(g, 226, 216, 44, 15, 2);
    done(g, C.gold, 2);
    text(g, "BOSS", 248, 228, 12, C.ink, 0);
    if (S.v.fly) tile(g, "H", S.v.lx, S.v.ly);
    if (S.v.bob) {
      g.save();
      g.translate(S.v.bx, S.v.by);
      g.rotate(S.v.bob * 6.28);
      bobble(g);
      g.restore();
    }
  },
  words: {
    *NOTE(S) {
      const b = S.others.boss;
      yield* take(S, "NOTE");
      yield* walk(S.hero, 150);
      S.hero.hold = undefined;
      S.cue("scratch");
      b.hold = "NOTE";
      b.pose = "carry";
      yield* wait(0.6);
      if (S.did.letter) {
        S.say("“I have read it. Now I want to hear it.”");
        yield* wait(2);
        return;
      }
      S.say("“‘I am an onest man.’ Onest? There's a letter missing!”");
      S.cue("talk");
      yield* wait(2.8);
      mood(b, "sly");
      b.hold = undefined;
      yield* wins(S, 232, 176, "He can't stand that. He gives him an H.");
    },
    *HONEST(S) {
      const b = S.others.boss,
        h = S.hero;
      mood(h, "sad", "kneel");
      S.say("“It was the wrong hat, sir. I never wanted yours.”");
      S.cue("talk");
      yield* wait(2.7);
      mood(b, "wow", "stand");
      S.say("“…I've been wearing this thing for weeks, you know.”");
      S.cue("talk");
      yield* wait(2.7);
      /* both at once */
      h.pose = "up";
      h.look = "hero";
      b.look = "bare";
      const p = add(S, "HAT", h.x, 176),
        q = { x: 246, y: 173 };
      Object.assign(S.v, { bob: 0.01, bx: q.x, by: q.y });
      S.cue("whoosh");
      yield* both(
        arc(p, 246, 156, 70, 0.9, 6.28),
        arc(q, h.x, 195, 24, 0.9),
        to(S.v, { bob: 1 }, 0.9),
        (function* () {
          for (let t = 0; t < 0.9;) {
            t += yield;
            Object.assign(S.v, { bx: q.x, by: q.y });
          }
        })(),
      );
      S.v.bob = 0;
      gone(S, p, false);
      b.look = "boss";
      h.look = "own";
      S.cue("yay");
      S.cue("gift", h.x, 170);
      mood(b, "happy", "up");
      mood(h, "happy", "up");
      S.say("It fits! It has never been so warm around the ears.");
      yield* wait(2.4);
      S.say("“And use the front door this time.”");
      mood(b, "happy", "reach");
      yield* wait(1.9);
      yield* off(S, -60);
    },
    STONE: (S) => gives(S, "STONE", 214, 190, "“A paperweight. How thoughtful. Go on.”", 2.1),
    *NOSE(S) {
      yield* usual(S, "NOSE");
      S.say("“Very funny.” He says it without laughing.");
      yield* wait(1.6);
    },
    SHOE: (S) => gives(S, "SHOE", 214, 188, "“One shoe. Is that a bribe? I'd need two.”", 2.1),
    *HEN(S) {
      yield* take(S, "HEN", 0.4);
      const p = let_go(S);
      yield* arc(p, 206, 202, 50, 0.6);
      S.cue("beast");
      S.say("It sits down on the files. The director lets it.");
      yield* wait(2);
      yield* arc(p, 150, 250, 20, 0.4);
      p.flip = true;
      yield* to(p, { x: -40 }, 1.2, even);
      gone(S, p, false);
    },
  },
  stuck: (S) =>
    S.did.letter
      ? ["No more tricks. What does he have to be, just once?", "HONEST"]
      : ["Speaking is hard. Maybe he should write it down for him.", "NOTE"],
  ways: [["NOTE", "HONEST"]],
};
export const more: { title: string; blurb: string; levels: Scene[] }[] = [
  {
    title: "The hat goes back",
    blurb: "There is a name in it. It isn't his.",
    levels: [name, ferry, light, beard, marble],
  },
  {
    title: "Wrong doors",
    blurb: "He only wants to bring something back.",
    levels: [troll, curtain, slipper, whales, snowman],
  },
  {
    title: "One letter is missing",
    blurb: "First find it, then spell with it.",
    levels: [crown, shovel, blanket, soup, desk],
  },
];
