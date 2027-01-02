// Who sits down, what they say, what they don't say, and the day it is for.
import {
  alike,
  cutsOf,
  differ,
  ears,
  ends,
  even,
  eyeShut,
  eyes,
  grow,
  keeps,
  of,
  on,
  onDay,
  parted,
  pieces,
  seen,
  smooth,
  type Day,
  type Goal,
  type Grown,
  type Head,
  type Piece,
  type Way,
  type Wish,
  type Zone,
} from "./rules.ts";
import type { Look } from "./draw.ts";
import { t } from "../../../shared/texts.ts";

/** A place at the end: what is drawn behind the customer. */
export type Place =
  | "home"
  | "snow"
  | "party"
  | "pool"
  | "church"
  | "office"
  | "school"
  | "lighthouse"
  | "sun"
  | "rain"
  | "kitchen"
  | "stage"
  | "fountain"
  | "feast"
  | "roof"
  | "studio"
  | "ferry"
  | "ice";
export interface Scene {
  place: Place;
  /** When and where, over the picture. */
  when: string;
  day: Day;
  wishes: Wish[];
  /** What they say when it is right. */
  glad: string;
  /** With the hat on. */
  hat?: boolean;
  /** The first two are in the picture, side by side. */
  both?: boolean;
}
export interface Thing {
  icon: string;
  /** Stands below a photo. Of other things nobody reads it, so it is only translated there. */
  label: string;
  /** What they say when you look at it. */
  say: string;
  /** A picture of somebody: the hair as one sees it, in fingers. */
  photo?: {
    look?: Look;
    hair: Grown;
    way?: Partial<Record<Zone, Way>>;
    hat?: boolean;
    stone?: boolean;
    wind?: number;
    wet?: boolean;
  };
  /** Something to read: one text, with the lines as they stand on the paper. */
  paper?: string;
  /** It blows, once from the left and once from the right. */
  fan?: boolean;
}
export interface Customer {
  name: string;
  /** What stands below them while they wait on the bench, if that is not the name. */
  bench?: string;
  look: Look;
  hair: Grown;
  /** How it is combed when they come in. */
  way?: Partial<Record<Zone, Way>>;
  says: string;
  things: Thing[];
  asks: [string, string][];
  scenes: Scene[];
  goal: Goal;
  /** What the light bulb says first. */
  think: string;
}
export interface Level {
  id: string;
  name: string;
  /** What is new, told once. */
  text?: string;
  people: Customer[];
  /** So many moves long the tea is hot. */
  tea: number;
  comb?: boolean;
  /** Both are in the shop, and they change places as often as you like. */
  bench?: boolean;
  /** It is the same head every time, so many fingers longer. */
  back?: number;
}
/** The hair of somebody who sits down. heads: what became of those before. */
export const seat = (l: Level, i: number, heads: Head[]): Head => {
  const p = l.people[i],
    h = l.back && i ? onDay(heads[i - 1], { grown: l.back }) : grow(p.hair);
  h.wet = false;
  Object.assign(h.way, p.way);
  /* what is there now is what it may be compared with */
  for (const k of h.locks) k.was = k.long;
  return h;
};

/** Straight hair as one sees it, dry. */
const dry = (h: Omit<Grown, "kind">): Grown => ({
  kind: "straight",
  ...Object.fromEntries(Object.entries(h).map(([z, v]) => [z, (v as number) + 1])),
});
const curls = (h: Omit<Grown, "kind">): Grown => ({
  kind: "curly",
  ...Object.fromEntries(Object.entries(h).map(([z, v]) => [z, (v as number) * 2])),
});
const SIDES: Zone[] = ["left", "right"];

/** What frightens somebody, and doesn't only annoy them. One can see it in the face. */
export const ouches = new Set<string>();
const ouch = (s: string) => {
  ouches.add(s);
  return s;
};

/* ---------- the faces that come more than once ---------- */
const NOOR: Look = { skin: 3, hair: "#2c1d1c", coat: "#e8743c", lashes: true, rings: true },
  RUNA: Look = { skin: 0, hair: "#d9632c", coat: "#2f6f8f", lashes: true, freckles: true },
  JOSEF: Look = { skin: 1, hair: "#5a3a24", coat: "#f4f1ea", tie: "#d8323f", old: true },
  ELLA: Look = { skin: 1, hair: "#3a2a4a", coat: "#c94f7c", lashes: true, freckles: true },
  LEO: Look = { skin: 2, hair: "#3b2618", coat: "#3f9ad0" };

const bell: Customer = {
  name: t("Mrs. Bell"),
  look: { skin: 0, hair: "#cfd0dc", coat: "#7d5a9c", glasses: true, old: true, lashes: true },
  hair: dry({ fringe: 4, left: 4, right: 4 }),
  says: t("Just a little off, please. I can't read my newspaper any more."),
  things: [
    { icon: "news", label: "The newspaper", say: t("It must be good news today. I can only see the first line.") },
  ],
  asks: [],
  scenes: [
    {
      place: "home",
      when: t("The next morning"),
      day: {},
      wishes: [
        eyes(t("It is still in front of my eyes. What does it say here?")),
        ends(["fringe"], 1.2, 9, ouch(t("A little, I said! Now my forehead is cold.")), ""),
        keeps(SIDES, t("And what did the sides do to you? They were fine!")),
      ],
      glad: t("Every word! Somebody has built all the games from the ads. Imagine that."),
    },
  ],
  goal: { fringe: 3.1 },
  think: t("Only the fringe is in the way. Let it end above the eyes."),
};
const tom: Customer = {
  name: t("Tom"),
  look: { skin: 1, hair: "#a8642c", coat: "#4f9a57", freckles: true },
  hair: dry({ fringe: 1.6, left: 3, right: 7 }),
  says: t("I started it myself. Can you make it the same on both sides?"),
  things: [
    { icon: "snips", label: "Nail scissors", say: t("Those are my mum's. She doesn't know yet.") },
    { icon: "flake", label: "Out of the window", say: t("It has been snowing all week. And I have lost my hat.") },
  ],
  asks: [],
  scenes: [
    {
      place: "snow",
      when: t("On the way home"),
      day: {},
      wishes: [
        ends(SIDES, 2.5, 99, ouch(t("The same on both sides, yes. And both ears are freezing!")), ""),
        even(t("One side is still longer. I can feel it when I walk.")),
        keeps(["fringe"], t("Why the fringe? That was the only part I did well!")),
      ],
      glad: t("The same on both sides, and my ears are warm. Mum will never know."),
    },
  ],
  goal: { right: 4.1 },
  think: t("Hair doesn't get longer. So the long side has to go up to where the short one ends."),
};
const noor: Customer = {
  name: t("Noor"),
  look: NOOR,
  hair: curls({ fringe: 1.4, left: 5.2, right: 5.2 }),
  says: t("New earrings, and nobody can see them! Curls all round my face, but not in front of the earrings."),
  things: [
    {
      icon: "box",
      label: "A little box",
      say: t("From my grandmother. They hang just below my ears, there, behind the curls."),
    },
  ],
  asks: [],
  scenes: [
    {
      place: "party",
      when: t("In the evening"),
      day: {},
      wishes: [
        ends(
          SIDES,
          2.3,
          4.4,
          t("They jumped up when they were dry! Half as long. Where are my curls?"),
          t("Lovely curls. But where are my earrings?"),
        ),
        keeps(["fringe"], t("The ones on my forehead were just right!")),
      ],
      glad: t("Everybody asked about the earrings. And then who did my hair."),
    },
  ],
  goal: { left: 6.8, right: 6.8 },
  think: t(
    "Curls can only be cut wet, and when they dry they are half as long. So cut them much lower than you want them.",
  ),
};
const leo: Customer = {
  name: t("Leo"),
  look: LEO,
  hair: dry({ fringe: 2.6, left: 2, right: 2 }),
  says: t("I'm fast! But yesterday I swam into the wall. I couldn't see it."),
  things: [
    { icon: "goggles", label: "Goggles", say: t("Nothing wrong with them. It's the hair.") },
    {
      icon: "paper",
      label: "A sheet of paper",
      say: t("I'm in lane three."),
      paper: t("The big race\nTOMORROW\nat nine, in the pool"),
    },
  ],
  asks: [
    [t("Is it in your eyes now?"), t("Now? No, now I can see you. Only in the water.")],
    [t("Shall I take it all off?"), t("No! Mum wants to see a fringe. At least a bit of one.")],
    [t("Are you nervous?"), t("Me? No. Yes.")],
  ],
  scenes: [
    {
      place: "pool",
      when: t("Tomorrow at nine, in the water"),
      day: { wet: true },
      wishes: [
        eyes(ouch(t("Wet hair hangs a finger lower! Where is the wall? Ow."))),
        ends(["fringe"], 1.1, 9, ouch(t("I won. But Mum asks where my fringe is.")), ""),
        keeps(SIDES, t("I won. But why did the sides have to go?")),
      ],
      glad: t("First! And I saw the wall. I saw everything!"),
    },
  ],
  goal: { fringe: 2 },
  think: t("What does his hair do in the water? Wet it and look. Then cut what hangs in front of his eyes."),
};
const pia: Customer = {
  name: t("Pia"),
  look: { skin: 2, hair: "#241a22", coat: "#2d3a5c", lashes: true, parrot: true },
  hair: dry({ fringe: 4.4, left: 6.4, right: 6.4 }),
  says: t(
    "I'm the pirate tonight, and I have lost my eyepatch! Can you do one with hair? Only one, I have to find the gold.",
  ),
  things: [
    { icon: "map", label: "A map", say: t("Of the stage. I need one eye for that. It doesn't matter which one.") },
    {
      icon: "seeds",
      label: "Sunflower seeds",
      say: t("For Admiral. He pulls at everything that hangs down to him. Ow! See?"),
    },
  ],
  asks: [
    [t("Does he sit there all the time?"), t("Admiral? Always on this shoulder. He never goes to the other one.")],
    [t("How long may the rest be?"), t("Long! Pirates don't go to the barber. On Admiral's side it can't be, sadly.")],
    [t("Are there real pirates in it?"), t("Only me. The others are cheese merchants.")],
  ],
  scenes: [
    {
      place: "stage",
      when: t("Tonight, on the stage"),
      day: {},
      wishes: [
        (h) => (eyeShut(h, -1) || eyeShut(h, 1) ? null : t("Two eyes! Everybody could see that I'm not a pirate.")),
        (h) => (eyeShut(h, -1) && eyeShut(h, 1) ? t("No eye free! I walked into the ship and off the stage.") : null),
        ends(
          ["right"],
          1.9,
          4.7,
          t("Admiral had nothing to hold on to. He fell into the orchestra."),
          ouch(t("Admiral pulled at my hair in the middle of my song. Ow!")),
        ),
        keeps(["left"], t("The other side could have stayed long. Now I'm half a pirate.")),
      ],
      glad: t("One eye for the gold, and Admiral sat still. They clapped for ever!"),
    },
  ],
  goal: { fringe: 3, part: [5, 50], right: 4.8 },
  think: t("Cut only half of the fringe. And look at who sits on her shoulder, on which side."),
};

const rosa: Customer = {
  name: t("Rosa"),
  look: { skin: 1, hair: "#7a3b2a", coat: "#d9a23c", lashes: true },
  hair: dry({ fringe: 4.6, left: 7, right: 7 }),
  says: t("My fringe is in my eyes all day. But don't cut anything! I've been growing it for two years."),
  things: [
    {
      icon: "photo",
      label: t("A photo"),
      say: t("Me, two years ago. Never again."),
      photo: { hair: dry({ fringe: 0.8, left: 7, right: 7 }) },
    },
  ],
  asks: [[t("Not even the tips?"), t("Not a millimetre.")]],
  scenes: [
    {
      place: "home",
      when: t("Back at work"),
      day: {},
      wishes: [
        keeps(["fringe", "left", "right"], t("You have cut something. Two years! Not a millimetre, I said."), 0.05),
        eyes(t("Nothing is shorter, thank you. But I still can't see anything.")),
      ],
      glad: t("All of it is still there, and I can see! Why did nobody think of that?"),
    },
  ],
  goal: { comb: { fringe: "left" } },
  think: t("Put the scissors down. Wet hair stays where the comb puts it."),
};
const anton: Customer = {
  name: t("Anton"),
  look: { skin: 0, hair: "#8a5a2c", coat: "#39406b", freckles: true },
  hair: dry({ fringe: 3.8, left: 5.4, right: 5.4 }),
  says: t("Just like in this photo, please. Ida loves that photo."),
  things: [
    {
      icon: "photo",
      label: t("The photo"),
      say: t("That was the day we met. Isn't it nice?"),
      photo: { hair: dry({ fringe: 2, left: 3.4, right: 3.4 }) },
    },
    { icon: "rings", label: "Two rings", say: t("Careful! They have to stay in the box a little longer.") },
  ],
  asks: [
    [t("When do you need it?"), t("For the wedding, in three weeks. I can't come again before that, I'm at sea.")],
    [t("Does your hair grow fast?"), t("Like everybody's. A finger in three weeks.")],
    [t("Who is Ida?"), t("She plays the tuba. You would like her.")],
  ],
  scenes: [
    {
      place: "church",
      when: t("Three weeks later"),
      day: { grown: 1 },
      wishes: [
        ends(
          ["fringe"],
          1.2,
          2.7,
          t("In the photo there is a fringe. Where is it?"),
          t("It was like the photo, three weeks ago! Now it's in my eyes, and I put the ring on the wrong finger."),
        ),
        ends(
          SIDES,
          2.6,
          4.2,
          t("In the photo I have hair over my ears. She noticed."),
          t("Three weeks ago it was like the photo. It has grown!"),
        ),
      ],
      glad: t("She looked at me, and at the photo, and said yes."),
    },
  ],
  goal: { fringe: 2, left: 3.4, right: 3.4 },
  think: t("It has to be like the photo on the day of the wedding, not today. Until then it grows by a finger."),
};
const nils: Customer = {
  name: t("Nils"),
  look: { skin: 0, hair: "#e0b34c", coat: "#3c3c46", old: false },
  hair: dry({ fringe: 3.4, left: 8.4, right: 8.4 }),
  says: t("I need a photo for my passport, right after this. But I'm in a band. Leave it as long as you can!"),
  things: [
    {
      icon: "paper",
      label: "From the passport office",
      say: t("They sent me home twice already."),
      paper: t("Passport photos\nBoth eyes free.\nBoth ears free.\nNo hats."),
    },
    { icon: "pick", label: "A guitar pick", say: t("Lead guitar. The hair does half of the work.") },
  ],
  asks: [
    [t("The fringe too?"), t("I don't care about the fringe. The sides are the band.")],
    [t("What is the band called?"), t("Both Ears Free. No, really.")],
  ],
  scenes: [
    {
      place: "office",
      when: t("An hour later"),
      day: {},
      wishes: [
        eyes(t('"Both eyes free," the lady said. "Next, please."')),
        ears(t('"Both ears free," the lady said. "Next, please."')),
        ends(SIDES, 6.8, 99, t("The passport is fine. But the band asked who I am."), ""),
      ],
      glad: t("Eyes, ears, stamp! And tonight I just shake my head, and it's all back."),
    },
  ],
  goal: { fringe: 3, comb: { left: "back", right: "back" } },
  think: t("An ear can be free without a cut. Where do you put your hair when it is in the way?"),
};
const lina: Customer = {
  name: t("Lina"),
  look: { skin: 3, hair: "#4a2c2a", coat: "#5a9a8a", lashes: true, freckles: true },
  hair: dry({ fringe: 1.6, left: 9.6, right: 9.6 }),
  says: t("Down to my shoulders, please. And could I keep what falls?"),
  things: [
    {
      icon: "paper",
      label: "A letter",
      say: t("I haven't told anybody yet."),
      paper: t(
        "Thank you!\nWe make wigs for sick\nchildren. We need pieces\nof at least 4 fingers,\nall in one piece.",
      ),
    },
  ],
  asks: [
    [t("Then the shoulders won't do."), t("No? Then take more. It grows again, that's the good thing about mine.")],
    [t("How short may it be?"), t("Short is fine. But keep my ears covered, it's winter.")],
    [t("Shall I cut it in small steps?"), t("I don't think that's a good idea. Read the letter.")],
  ],
  scenes: [
    {
      place: "snow",
      when: t("On the way to the post office"),
      day: {},
      wishes: [
        pieces(4, t("They wrote back: the pieces are too short, they need 4 fingers in one piece. Now it's all cut.")),
        ends(SIDES, 3.9, 99, ouch(t("The pieces are perfect. But my ears are so cold!")), ""),
        keeps(["fringe"], t("Did that have to go too? They can't use it, it's too short.")),
      ],
      glad: t("Two whole plaits of it! Somebody will have long hair for her birthday."),
    },
  ],
  goal: { left: 5.8, right: 5.8 },
  think: t(
    "One cut on each side, and the piece that falls has to be 4 fingers long. The scissors tell you how much falls.",
  ),
};
const olsen: Customer = {
  name: t("Mr. Olsen"),
  look: { skin: 1, hair: "#e4e2ea", coat: "#6a5a4a", old: true, moustache: true },
  hair: dry({ fringe: 3.6, left: 5, right: 5 }),
  says: t("As always, please."),
  things: [
    { icon: "bowler", label: "His hat", say: t("A good hat.") },
    {
      icon: "wallet",
      label: t("His wallet"),
      say: t("Hm? Oh, that. That's from the wedding of my daughter."),
      photo: { hair: dry({ fringe: 3.4, left: 2.3, right: 2.3 }), way: { fringe: "right" } },
    },
  ],
  asks: [
    [t("How is always?"), t("Well. As always.")],
    [t("Who cut it the last time?"), t("Your father. He never asked.")],
    [t("Is it for something special?"), t("No, no. It's Tuesday.")],
  ],
  scenes: [
    {
      place: "home",
      when: t("At home"),
      day: {},
      wishes: [
        parted(t('Hm. My wife looked up and said: "Who are you?" It used to lie to one side.')),
        ends(SIDES, 1.2, 3.2, t("Hm. A bit short at the sides, isn't it?"), t("Hm. It still hangs over my ears.")),
      ],
      glad: t("As always. Thank you."),
    },
  ],
  goal: { left: 3.3, right: 3.3, comb: { fringe: "right" } },
  think: t(
    "He won't tell you, but he carries a photo. If the fringe has to lie to one side, don't cut it: short hair doesn't stay there.",
  ),
};

const HAT = { hat: "#e8b23c" };
const ella: Customer = {
  name: t("Ella"),
  look: { ...ELLA, ...HAT },
  hair: dry({ fringe: 4, left: 7, right: 7 }),
  says: t(
    "With our hats on nobody must know which of us is which. But Mum has to know at home, or she sends the wrong one to bed.",
  ),
  things: [
    {
      icon: "photo",
      label: t("Her sister at school"),
      say: t("That's Emma with her hat on. We have the same one."),
      photo: { look: { ...ELLA, ...HAT }, hair: dry({ left: 5, right: 5 }), hat: true },
    },
    {
      icon: "photo",
      label: t("Her sister at home"),
      say: t("That's Emma without her hat. She has no fringe at all."),
      photo: { look: ELLA, hair: dry({ left: 5, right: 5 }) },
    },
    {
      icon: "hat",
      label: "Her hat",
      say: t("It comes down to my eyebrows. What is above them, nobody sees at school."),
    },
  ],
  asks: [
    [t("Which of you is older?"), t("Me. Four minutes.")],
    [t("What will you do with it?"), t("Emma does maths for both, and I do sports for both.")],
    [t("May your fringe go?"), t("All of it? Then even Mum can't tell us apart.")],
  ],
  scenes: [
    {
      place: "school",
      when: t("At school, with her hat on"),
      day: {},
      hat: true,
      wishes: [
        (h) =>
          h.way.fringe === "down" && of(h, "fringe").some((l) => seen(h.kind, l.long, h.wet) > 1.95)
            ? t('"Emma has no fringe," said the teacher. It came out from under the hat!')
            : null,
        ends(
          SIDES,
          4.3,
          5.7,
          t('"Emma\'s hair is longer," said the teacher.'),
          t('"Emma\'s hair is shorter," said the teacher.'),
        ),
      ],
      glad: t('"Good morning, Emma," said the teacher.'),
    },
    {
      place: "home",
      when: t("At home, without it"),
      day: {},
      wishes: [
        (h) =>
          h.way.fringe === "back" || of(h, "fringe").reduce((a, l) => a + seen(h.kind, l.long, h.wet), 0) / 9 < 0.6
            ? ouch(t("No fringe, like Emma. And Mum sent me to bed for her."))
            : null,
      ],
      glad: t('"Ella, wash your hands," said Mum. She always knows!'),
    },
  ],
  goal: { fringe: 2, left: 6, right: 6 },
  think: t("Under the hat there is room for something that Emma doesn't have."),
};
const runa: Customer = {
  name: t("Runa"),
  look: RUNA,
  hair: dry({ fringe: 1.5, left: 8, right: 8 }),
  says: t(
    "I keep the lighthouse, and I can't see the ships for hair! But please, please leave me as much of it as you can.",
  ),
  things: [
    {
      icon: "vane",
      label: "Out of the window",
      say: t(
        "The wind? It has come from the same side for thirty years. Out there and in here, when the door is open.",
      ),
    },
    {
      icon: "photo",
      label: t("A postcard"),
      say: t("Me at work. You can see the problem. Or no, I can't."),
      photo: { hair: dry({ fringe: 1.5, left: 8, right: 8 }), wind: 0.5 },
    },
  ],
  asks: [
    [t("Can I comb it behind your ears?"), t("I've tried. The wind has it out again before I'm up the stairs.")],
    [t("Could we cut one side only?"), t("One side? If that is enough! Who sees me, up there?")],
    [t("Is it lonely?"), t("I have a radio and eleven gulls.")],
  ],
  scenes: [
    {
      place: "lighthouse",
      when: t("In the evening, at the top"),
      day: { wind: 1 },
      wishes: [
        ends(
          ["left"],
          1.5,
          3.3,
          t("I see everything. But you could have left me more on that side, I did ask!"),
          t("The wind blows it right across my face. Is that a ship, or my hair?"),
        ),
        keeps(["right"], t("I see everything. But that side always blew away from my face! It could have stayed.")),
        keeps(["fringe"], t("I see everything. But the fringe never did any harm.")),
      ],
      glad: t("Four ships and a whale! And on the other side it still blows like a flag."),
    },
  ],
  goal: { left: 3.4 },
  think: t(
    "The wind always comes from the same side. Which half of her hair does it blow into her face, and which half away?",
  ),
};
const ravi: Customer = {
  name: t("Ravi"),
  look: { skin: 3, hair: "#1f1618", coat: "#f0ead8", moustache: false },
  hair: curls({ fringe: 4, left: 3.4, right: 3.4 }),
  says: t(
    "When I come on, everybody must see my eyes. In act two nobody may know me. And I can't go to the barber in between!",
  ),
  things: [
    {
      icon: "paper",
      label: "The play",
      say: t("I'm the one who comes back."),
      paper: t("ACT ONE\nSunshine. He comes home.\nACT TWO\nHeavy rain. A stranger\nstands at the door."),
    },
    { icon: "can", label: "A watering can", say: t("That's for act two. They have six men on the roof.") },
  ],
  asks: [
    [t("Is it real water?"), t("Buckets of it! I'm soaked in the first minute.")],
    [t("When does nobody know you?"), t("When they can't see my eyes. That's how it is in the theatre.")],
    [t("Do they know you at the end?"), t("I'm not telling you how it ends.")],
  ],
  scenes: [
    {
      place: "sun",
      when: t("Act one, sunshine"),
      day: {},
      wishes: [
        eyes(t('"Is he asleep?" somebody asked in the first row. Nobody saw my eyes.')),
        keeps(SIDES, t("My poor sides! They had nothing to do with it.")),
      ],
      glad: t('"What eyes he has!" somebody whispered in the first row.'),
    },
    {
      place: "rain",
      when: t("Act two, heavy rain"),
      day: { wet: true },
      wishes: [
        (h) =>
          eyeShut(h, -1) && eyeShut(h, 1)
            ? null
            : t('"That\'s him, he only got wet!" somebody shouted. And the play was over.'),
      ],
      glad: t("Nobody knew who the stranger was. Not even the one with the bucket!"),
    },
  ],
  goal: { fringe: 4.1 },
  think: t(
    "Curls are twice as long in the rain. One length can be above his eyes when it is dry, and in front of them when it is wet.",
  ),
};
const josef: Customer = {
  name: t("Josef"),
  look: JOSEF,
  hair: { kind: "straight", fringe: 2.4, left: 2.8, right: 2.8, beard: 5.6 },
  says: t("The beard! It hangs in the soup. Take it all off, I say!"),
  things: [
    {
      icon: "bowl",
      label: "Soup of the day",
      say: t("It must not hang lower than my tie. Then it's my beard, and not the soup's."),
    },
    {
      icon: "paper",
      label: "From the school",
      say: t("Oh. I promised them. I've been the king every year."),
      paper: t(
        "Dear Josef,\nyou will be our king again,\nin three weeks!\nYour beard must cover the tie.\nKings don't wear ties.",
      ),
    },
    {
      icon: "photo",
      label: t("Our wedding"),
      say: t("My wife had just given me the tie. The beard wasn't in front of it yet!"),
      photo: { hair: dry({ fringe: 1.4, left: 1.8, right: 1.8, beard: 0.6 }) },
    },
  ],
  asks: [
    [t("All of it? Are you sure?"), t("Yes! No. Wait. Is it that time of the year again?")],
    [t("Can you take the tie off?"), t("This tie? Never. I have worn it since the wedding.")],
    [t("What kind of soup is it?"), t("Pea. It used to be.")],
  ],
  scenes: [
    {
      place: "kitchen",
      when: t("Today, in the kitchen"),
      day: {},
      wishes: [ends(["beard"], 0, 2.95, "", t("It hung in the soup again. Pea soup with beard, who wants that?"))],
      glad: t("The soup is clear. The guests are happy."),
    },
    {
      place: "stage",
      when: t("Three weeks later, at the school"),
      day: { grown: 1 },
      wishes: [
        ends(
          ["beard"],
          2.65,
          99,
          t('"The king has a tie!" shouted a boy in the first row. The beard was too short.'),
          "",
        ),
      ],
      glad: t("Long live the king! And nobody saw the tie."),
    },
  ],
  goal: { beard: 3.3 },
  think: t("Today it may end at the tie, and in three weeks it has to cover it. It grows a finger until then."),
};
const greta: Customer = {
  name: t("The mayor"),
  look: { skin: 1, hair: "#9a8f98", coat: "#7a2438", old: true, chain: true },
  hair: { kind: "straight", left: 8, right: 8, beard: 5.4 },
  says: t("I'm getting a statue! It is finished already. When it is unveiled, I have to look like it."),
  things: [
    {
      icon: "photo",
      label: t("The statue"),
      say: t("Isn't it just like me? A bit thinner, perhaps."),
      photo: { hair: dry({ left: 5.6, right: 5.6, beard: 2.9 }), stone: true },
    },
    {
      icon: "paper",
      label: "The invitation",
      say: t("The whole town is coming."),
      paper: t("The mayor's fountain\nThe statue is unveiled\nIN THREE WEEKS.\nThen the water goes on!"),
    },
  ],
  asks: [
    [t("Where will you stand?"), t("In the middle, next to me. The other me. That's where the water comes down.")],
    [t("Won't you get wet?"), t("Soaked! A mayor isn't made of sugar.")],
    [t("Can you come again before that?"), t("In these three weeks? I have eleven speeches to give.")],
  ],
  scenes: [
    {
      place: "fountain",
      when: t("Three weeks later, in the fountain"),
      day: { wet: true, grown: 1 },
      wishes: [
        ends(
          SIDES,
          4.8,
          6.4,
          t('"The statue has more hair," said the town.'),
          t('"That isn\'t the mayor," said the town. "He is much hairier!" Three weeks, and wet.'),
        ),
        ends(
          ["beard"],
          2.1,
          3.7,
          t('"The statue has a longer beard," said the town.'),
          t('"Whose beard is that?" said the town. Three weeks, and wet.'),
        ),
      ],
      glad: t("They unveiled me, and nobody knew where to clap. Two mayors!"),
    },
  ],
  goal: { left: 4.6, right: 4.6, beard: 1.9 },
  think: t("Two things make it longer until then: three weeks, and the water. Each is worth one finger."),
};

/* ---------- the day before the feast: three people, one cup of tea ---------- */
const FORECAST: Thing = {
  icon: "paper",
  label: "On the wall",
  say: t("The feast is outside, on the square, whatever the weather. It always is."),
  paper: t("The village feast\nTOMORROW, outside.\nThe weather: rain,\nfrom morning till night."),
};
const feast = (wishes: Wish[], glad: string): Scene[] => [
  { place: "feast", when: t("The next day, at the feast"), day: { wet: true }, wishes, glad },
];
const runa2: Customer = {
  name: t("Runa"),
  look: RUNA,
  hair: { kind: "straight", fringe: 4.4, left: 4.4, right: 9 },
  says: t("I have a day off! Tomorrow I dance, and this time I want to see who with."),
  things: [FORECAST, { icon: "shoes", label: "Dancing shoes", say: t("They are waterproof. I work at sea.") }],
  asks: [[t("How short may the fringe be?"), t("Above my eyes. But I'd like to keep one.")]],
  scenes: feast(
    [
      eyes(t("In the rain it hung over my eyes. I danced with a lamp post.")),
      ends(["fringe"], 1, 9, t("I saw everybody. And everybody saw that I have no fringe."), ""),
      keeps(SIDES, t("The sides were for the wind. Why did you cut them?")),
    ],
    t("I danced with everybody, and I know who they were!"),
  ),
  goal: { fringe: 2 },
  think: t("It will rain all day. What matters is where the hair ends when it is wet."),
};
const noor2: Customer = {
  name: t("Noor"),
  look: NOOR,
  hair: curls({ fringe: 1.3, left: 4.8, right: 4.8 }),
  says: t("As the last time, please. Everybody must see my earrings at the feast!"),
  things: [FORECAST, { icon: "box", label: "The little box", say: t("They like rain. They are gold.") }],
  asks: [[t("Curls get shorter when they dry."), t("I know! But who says that they will be dry?")]],
  scenes: feast(
    [
      ends(
        SIDES,
        2.3,
        4.4,
        t("I can feel the rain on my ears. That is really short!"),
        t("It rained, and they never dried. Nobody saw the earrings!"),
      ),
    ],
    t("They shone like two little lamps in the rain!"),
  ),
  goal: { left: 3.5, right: 3.5 },
  think: t(
    "It will rain all day, so her curls will never dry. Cut them wet, where they have to end when they are wet.",
  ),
};
const josef2: Customer = {
  name: t("Josef"),
  look: { ...JOSEF, tie: "#2f7fd0" },
  hair: { kind: "straight", fringe: 2.4, left: 2.8, right: 2.8, beard: 4.4 },
  says: t("The play is over, long live the king! Look, a new tie. This one everybody should see tomorrow, all of it."),
  things: [
    FORECAST,
    { icon: "bowl", label: "A big pot", say: t("Soup for two hundred. It gets more by itself in the rain.") },
  ],
  asks: [[t("All off, then?"), t("No, no. A cook without a beard, who would eat that?")]],
  scenes: feast(
    [
      ends(
        ["beard"],
        0.55,
        2.05,
        t("Everybody saw the tie. Nobody knew who was wearing it."),
        t("The wet beard hung over my new tie. My wife was not pleased."),
      ),
    ],
    t('"What a tie!" said everybody. My wife said nothing. But she smiled.'),
  ),
  goal: { beard: 1.4 },
  think: t("It will rain all day. A wet beard hangs a finger lower."),
};

/* ---------- what lasts, and what doesn't ---------- */
const emil: Customer = {
  name: t("Emil"),
  look: { skin: 2, hair: "#5b3a22", coat: "#e06a4a", stud: true },
  hair: dry({ fringe: 3.6, left: 5.4, right: 5.4 }),
  says: t("I have a star in my ear! Tonight everybody has to see it. And on Sunday Grandma mustn't!"),
  things: [
    {
      icon: "box",
      label: "A little box",
      say: t("The star is in my left ear, there, under the hair. Only that one. Friday was my brave day."),
    },
    {
      icon: "paper",
      label: "From Grandma",
      say: t("She sees everything. But she doesn't look under hair."),
      paper: t("Dear Emil,\nlunch is on SUNDAY.\nFirst the bath,\nthen the soup.\nAnd I want to see your eyes!"),
    },
  ],
  asks: [
    [t("Can't you take it out on Sunday?"), t("Not for six weeks, they said. Or it grows shut.")],
    [t("Can you comb your own hair?"), t("Me? I only wash it. Then it does what it wants.")],
  ],
  scenes: [
    {
      place: "party",
      when: t("Tonight"),
      day: {},
      wishes: [
        (h) =>
          h.way.left !== "back" && of(h, "left").some((l) => seen(h.kind, l.long, h.wet) > 3)
            ? t("Nobody saw my star! It was under my hair all evening.")
            : null,
        eyes(t("They saw my star. But I didn't see them, with all that in my eyes.")),
      ],
      glad: t('"Is that a STAR?" they all said. Yes. It is a star.'),
    },
    {
      place: "kitchen",
      when: t("On Sunday, after the bath"),
      day: { washed: true },
      wishes: [
        ends(
          ["left"],
          4.2,
          99,
          t('"What is that in your ear?" said Grandma. Hair that is off can\'t come back down.'),
          "",
        ),
        ends(
          ["right"],
          4.2,
          99,
          t('"Why is it short on one side?" said Grandma. And then she looked very closely.'),
          "",
        ),
        eyes(
          t('The bath took out what you had combed. "I can\'t see your eyes," said Grandma, and lifted all my hair.'),
        ),
        ends(["fringe"], 0.9, 9, t('"Who took your fringe?" said Grandma. And then she looked very closely.'), ""),
      ],
      glad: t('"What nice hair you have," said Grandma. She got me more soup.'),
    },
  ],
  goal: { fringe: 3.1, comb: { left: "back" } },
  think: t(
    "A bath undoes what the comb did, but not what the scissors did. Which of the two is for his ear, and which for his eyes?",
  ),
};
const carla: Customer = {
  name: t("Carla"),
  look: { skin: 2, hair: "#6b2f2a", coat: "#3f8f7a", lashes: true },
  hair: curls({ fringe: 1.4, left: 5, right: 5 }),
  says: t("This is the best haircut I ever had. Exactly the same again, please!"),
  things: [
    {
      icon: "photo",
      label: t("The holiday photo"),
      say: t("Me, on the second day. The other twelve looked the same."),
      photo: { hair: { kind: "curly", fringe: 2.8, left: 6.6, right: 6.6 }, wet: true },
    },
    { icon: "shoes", label: "New shoes", say: t("For the ball on Saturday. Indoors! I have had enough weather.") },
  ],
  asks: [
    [
      t("Isn't it shorter than that already?"),
      t("No, no, it has grown a lot since then! It only looks shorter. Why does it look shorter?"),
    ],
    [t("Where was that?"), t("In the mountains. Or behind them. We never saw them.")],
  ],
  scenes: [
    {
      place: "party",
      when: t("On Saturday, at the ball"),
      day: {},
      wishes: [
        ends(
          SIDES,
          2.5,
          4.1,
          t("In the photo it was soaked. Now it is dry and jumps up. It is much shorter than it was then!"),
          t("That isn't my haircut. In the photo it was raining, and wet curls hang twice as low!"),
        ),
        keeps(["fringe"], t("The fringe is still the one from the holiday! Or it was.")),
      ],
      glad: t("That's it, that's the one! It only looked different in the rain."),
    },
  ],
  goal: { left: 6.6, right: 6.6 },
  think: t("It is raining in her photo. Wet her hair too, and then compare."),
};
const vera: Customer = {
  name: t("Vera"),
  look: { skin: 1, hair: "#5d6a8c", coat: "#2c3a6b", old: true, bare: true },
  hair: dry({ fringe: 4.2, left: 4.6, right: 4.6 }),
  says: t("The comet comes tonight! My right eye must be free, with the eyebrow. And nobody may see my left eyebrow."),
  things: [
    {
      icon: "candle",
      label: "A candle",
      say: t("I fell asleep over my star maps. That was my left eyebrow. It will grow again."),
    },
    {
      icon: "paper",
      label: "Her notebook",
      say: t("It only comes every seventy-six years. I can't come back for the next one."),
      paper: t(
        "The comet: 21:14\nRight eye: telescope.\nThe ring goes round the\neye and the eyebrow.\nLeft eye: shut.",
      ),
    },
    {
      icon: "stairs",
      label: "A drawing",
      say: t("My nephew drew my last haircut. It had a step in it. He gave me a banister. No steps, please!"),
    },
  ],
  asks: [
    [t("Your left eye will be covered too."), t("That one is shut anyway. One eye for the stars, one for sleeping.")],
    [t("Shall I comb it to one side?"), t("The roof is open at night, and it is damp. It never stays.")],
  ],
  scenes: [
    {
      place: "roof",
      when: t("Tonight, 21:14, on the roof"),
      day: {},
      wishes: [
        (h) =>
          of(h, "fringe").some((l) => l.x >= 20 && seen(h.kind, l.long, h.wet) > 1.9)
            ? t("There was hair in the telescope. I have discovered a new black comet. It is my fringe.")
            : null,
        (h) =>
          of(h, "fringe").some((l) => l.x <= -20 && seen(h.kind, l.long, h.wet) < 2.2)
            ? t('"What happened to your eyebrow?" they all asked. Nobody looked at the comet.')
            : null,
        smooth(t("I saw the comet. And everybody saw the step in my hair. My nephew is drawing it again.")),
        keeps(SIDES, t("I saw the comet. But why are the sides shorter? They were never in the way.")),
      ],
      glad: t("It has two tails! And everybody asks who does my hair. It goes down like a comet, they say."),
    },
  ],
  goal: { slope: [3.6, 0.8] },
  think: t("Long on the left, short on the right, and no step between them. That is one line, but not a level one."),
};
const olsen2: Customer = {
  name: t("Mr. Olsen"),
  look: olsen.look,
  hair: dry({ fringe: 3.6, left: 2.3, right: 2.3 }),
  way: { fringe: "right" },
  says: t("As always, please."),
  things: [
    { icon: "bowler", label: "His hat", say: t("A good hat.") },
    olsen.things[1],
    { icon: "cake", label: "A cake", say: t("Hm? Oh, that. It is far too big for one.") },
  ],
  asks: [
    [t("Weren't you here yesterday?"), t("Was I? Hm. Yes. So I was.")],
    [t("How is your wife?"), t("She is with our daughter. Until Sunday. It is very quiet at home. The clock is loud.")],
    [t("Shall we eat some of that cake?"), t("Well. If you have the time. I have brought two forks. By chance.")],
  ],
  scenes: [
    {
      place: "home",
      when: t("At home"),
      day: {},
      wishes: [
        keeps(["fringe", "left", "right"], t("Hm. It was as always when I came in. Now it isn't."), 0.3),
        parted(t("Hm. It was as always when I came in. Now it hangs in my face.")),
        (_, __, all) =>
          all.asked < 2 ? t("Hm. That was quick. Then I went home and ate the cake. The clock was very loud.") : null,
      ],
      glad: t("As always. Thank you. I'll come again tomorrow, if it has grown."),
    },
  ],
  goal: { ask: 2 },
  think: t("Compare him with his photo. There is nothing to cut. So why has he come, with a cake for two?"),
};
const mila: Customer = {
  name: t("Mila"),
  look: { skin: 0, hair: "#4a2c2a", coat: "#f2b632", lashes: true, freckles: true },
  hair: dry({ fringe: 3.8, left: 8.2, right: 8.2 }),
  says: t("In three weeks I'm ten! Then I want to look like me again. Like in the photo."),
  things: [
    {
      icon: "photo",
      label: t("A photo"),
      say: t("That's me, before I was ill."),
      photo: { hair: dry({ fringe: 2, left: 5, right: 5 }) },
    },
    {
      icon: "parcel",
      label: "A parcel",
      say: t("It came in this, with the post! All of it. Somebody had two long plaits and gave them away."),
    },
    {
      icon: "paper",
      label: "An invitation",
      say: t("You can come too! The lights go out for the candles."),
      paper: t("Mila is TEN!\nThe party is\nin three weeks,\nin the evening."),
    },
  ],
  asks: [
    [
      t("Does it grow?"),
      t("This one? No! It's a wig. My own is coming too, underneath. It is this long already: hardly."),
    ],
    [t("May I make it wet?"), t("Yes, it's real hair. It just isn't mine. Well, now it is.")],
  ],
  scenes: [
    {
      place: "party",
      when: t("Three weeks later, at her party"),
      day: {},
      wishes: [
        ends(
          SIDES,
          4.4,
          5.75,
          t("It's a finger too short! Did you think it grows? It's a wig, silly."),
          t("It is longer than in the photo. Grandpa asked who I am."),
        ),
        ends(
          ["fringe"],
          1.4,
          2.7,
          t("The fringe is too short! Did you think it grows? It's a wig, silly."),
          t("I can't see my candles!"),
        ),
      ],
      glad: t('"There she is," said Grandpa. And I blew them all out at once.'),
    },
  ],
  goal: { fringe: 3, left: 6, right: 6 },
  think: t("It came with the post. What comes in a parcel doesn't grow. So it has to be like the photo today already."),
};
const yusuf: Customer = {
  name: t("Yusuf"),
  look: { skin: 3, hair: "#2a2226", coat: "#5f86c9", moustache: true },
  hair: dry({ fringe: 1.7, left: 8, right: 8 }),
  says: t(
    "I make my brushes from my own hair. One long and two short ones, please! And at the end both sides the same.",
  ),
  things: [
    {
      icon: "paper",
      label: "His list",
      say: t("I take the hair as it falls. I can't cut. That is why I paint."),
      paper: t(
        "For my brushes, as it falls:\n1 long piece, 4 fingers\n2 short pieces, 2 fingers\nBoth sides the same length!",
      ),
    },
    {
      icon: "brushes",
      label: "The old brushes",
      say: t("They have painted eleven thousand clouds. Now they are tired."),
    },
  ],
  asks: [
    [t("Can't you cut a long one in two?"), t("Me? With scissors? Look at my moustache. No. As it falls!")],
    [t("May I take it from the fringe?"), t("There isn't enough of it. The sides are long, take it there.")],
  ],
  scenes: [
    {
      place: "studio",
      when: t("In the afternoon, at his easel"),
      day: {},
      wishes: [
        (_, fell) => {
          const all = [...cutsOf(fell, "left"), ...cutsOf(fell, "right")],
            long = all.filter((v) => v >= 3.4).length,
            short = all.filter((v) => v >= 1.2 && v <= 2.85).length;
          return long < 1
            ? t("I have no long brush! How do I paint the sky without a long brush?")
            : short < 2
              ? long > 1
                ? t("Two long ones? One long and two short, it says. And I can't cut them!")
                : t("I need two short ones too, two fingers each. How do I paint the small clouds?")
              : null;
        },
        even(t("Three fine brushes. But one side is longer than the other. Now my head paints a slope.")),
        ends(SIDES, 2.4, 99, t("Three fine brushes. But that was more hair than I wanted to give."), ""),
        keeps(["fringe"], t("Three fine brushes. But the fringe? I had nothing planned for that.")),
      ],
      glad: t("One for the sky and two for the clouds! And nobody sees where they came from."),
    },
  ],
  goal: {
    cuts: [
      ["left", 5],
      ["right", 7],
      ["right", 5],
    ],
    over: (fell) => cutsOf(fell, "left").some((v) => v < 3.4) || cutsOf(fell, "right").some((v) => v > 2.85),
  },
  think: t(
    "One side gives the long piece. The other side gives the two short ones, one after the other. How long are both sides then?",
  ),
};

/* ---------- more than one ---------- */
const TOMORROW: Thing = {
  icon: "paper",
  label: "From the school",
  say: t("We always stand next to each other."),
  paper: t("The class photo\nTOMORROW at ten,\nindoors, in the gym.\nPlease smile!"),
};
const mia: Customer = {
  name: t("Mia"),
  look: { skin: 0, hair: "#8a4b2a", coat: "#58a6d8", lashes: true, freckles: true },
  hair: dry({ fringe: 2.2, left: 6.8, right: 6.8 }),
  says: t("We are best friends. In the class photo we want to look the same, Juna and I!"),
  things: [
    TOMORROW,
    {
      icon: "bands",
      label: "Two bracelets",
      say: t("One is hers. We made them the same, so that you can't tell them apart."),
    },
  ],
  asks: [
    [t("Who shall look like whom?"), t("Hm. I like her sides. She likes my fringe.")],
    [t("Do you do everything together?"), t("Everything. Only maths she does alone.")],
  ],
  scenes: [
    {
      place: "school",
      when: t("The next morning, in the gym"),
      day: {},
      both: true,
      wishes: [
        on(
          0,
          ends(SIDES, 2.8, 99, ouch(t("Mia's sides are shorter than anybody wanted. Mum has already phoned.")), ""),
        ),
        on(1, ends(SIDES, 2.8, 99, t("Juna's sides are shorter than anybody wanted. Dry curls jump up to half!"), "")),
        on(0, ends(["fringe"], 0.8, 9, t("Where is Mia's fringe? That was the best thing about her."), "")),
        on(1, ends(["fringe"], 0.8, 9, t("Where is Juna's fringe? Dry curls jump up to half!"), "")),
        alike(["fringe"], t('"Left: Mia. Right: Juna," said the photographer. The fringes aren\'t the same!')),
        alike(SIDES, t('"Left: Mia. Right: Juna," said the photographer. The sides aren\'t the same!')),
      ],
      glad: t('"Which of you is Mia?" said the photographer. "Both!" we said.'),
    },
  ],
  goal: { left: 5.2, right: 5.2 },
  think: t("Hair doesn't get longer. So for every part, whoever has less of it shows how long it will be for both."),
};
const juna: Customer = {
  name: t("Juna"),
  look: { skin: 3, hair: "#241a1c", coat: "#58a6d8", lashes: true },
  hair: curls({ fringe: 3.6, left: 4.2, right: 4.2 }),
  says: t("The same as Mia, please. She'll be the same as me."),
  things: [TOMORROW, { icon: "bands", label: "Two bracelets", say: t("This one is mine. Or this one.") }],
  asks: [[t("What if it rains?"), t("In the gym? Then we have a new gym to pay for.")]],
  scenes: [],
  goal: { fringe: 4.4 },
  think: t("Her sides are the shorter ones, so they stay. Her fringe has to look like Mia's when it is dry."),
};
const ines: Customer = {
  name: t("Captain Ines"),
  look: { skin: 2, hair: "#3a2a2a", coat: "#23406b", lashes: true },
  hair: dry({ fringe: 1.5, left: 7.4, right: 7.4 }),
  says: t(
    "I take the ferry over and back again, and I have to see where I'm going. But leave me as much hair as you can!",
  ),
  things: [
    {
      icon: "photo",
      label: t("A postcard"),
      say: t("Me, on the way out. On the way back I look the other way. The wind doesn't."),
      photo: { hair: dry({ fringe: 1.5, left: 7.4, right: 7.4 }), wind: 0.5 },
    },
    {
      icon: "paper",
      label: "Her timetable",
      say: t("Every day of the year. The ferry is never late. The weather isn't, either."),
      paper: t("The ferry, tomorrow\nOut at 9: wind, dry.\nBack at 4: the same wind,\nand pouring rain."),
    },
    { icon: "fan", label: "Your fan", say: t("It turns round and round. Tap it and see."), fan: true },
  ],
  asks: [
    [t("Can I tie it back?"), t("I tried a ribbon. It is in Norway now.")],
    [t("Do both sides have to be the same?"), t("On a ship? Nothing is the same on both sides.")],
  ],
  scenes: [
    {
      place: "ferry",
      when: t("At nine, on the way out"),
      day: { wind: 1 },
      wishes: [
        ends(
          ["left"],
          2.4,
          3.35,
          t("I see everything. But on the side of the morning you could have left me more. It was dry!"),
          t("The wind blew it right into my eyes. We were in the harbour, and then we were in the fish shop."),
        ),
        keeps(["fringe"], t("I see everything. But the fringe never did any harm.")),
      ],
      glad: t("Out of the harbour, past the buoy, and nobody got wet. Not yet."),
    },
    {
      place: "ferry",
      when: t("At four, on the way back"),
      day: { wind: -1, wet: true },
      wishes: [
        ends(
          ["right"],
          2.2,
          3.2,
          t("I see everything. But that side could have been longer. I did ask!"),
          t(
            "Now the wind comes from the other side, and wet hair is a finger longer. I've taken us to the wrong island.",
          ),
        ),
      ],
      glad: t("Home, on time, in the rain, and with more hair than the last captain."),
    },
  ],
  goal: { left: 3.8, right: 2.8 },
  think: t(
    "On the way out the wind blows one side into her face, and it is dry. On the way back it is the other side, and that one is wet.",
  ),
};
const BROTHER: Look = { skin: 1, hair: "#b5622c", coat: "#4f9a57", freckles: true };
const CAKE: Thing = {
  icon: "glasses",
  label: "Grandma's glasses",
  say: t("They are very old. She only sees that hair is different when it is three fingers or more."),
};
const max: Customer = {
  name: t("Max"),
  look: BROTHER,
  hair: dry({ fringe: 1.8, left: 6.2, right: 6.2 }),
  says: t("Grandma always mixes us up, and then Ole gets my cake. Make us different! But I'm the long one."),
  things: [
    CAKE,
    { icon: "ball", label: "A football", say: t("I'm in goal. Ole isn't. He just stands there and says poems.") },
  ],
  asks: [
    [t("Why do you want to be the long one?"), t("Because Ole wants to be the long one.")],
    [t("Would short be so bad?"), t("Hm. In goal it would be quite good. Don't tell Ole.")],
  ],
  scenes: [
    {
      place: "home",
      when: t("On Sunday, at Grandma's"),
      day: {},
      both: true,
      wishes: [
        on(0, ends(SIDES, 1, 99, t("Max has no hair left! Grandma gave him a hat instead of cake."), "")),
        differ(SIDES, 3, t('"One for Max," said Grandma, and gave it to Ole. "And one for Max." To Ole.')),
      ],
      glad: t('"One for Max, one for Ole," said Grandma. "You look so different! I never noticed."'),
    },
  ],
  goal: { left: 3.3, right: 3.3 },
  think: t("Both want to be the long one. Ask both why. One of them has a reason."),
};
const ole: Customer = {
  name: t("Ole"),
  look: { ...BROTHER, coat: "#c2a03a" },
  hair: dry({ fringe: 1.8, left: 6.4, right: 6.4 }),
  says: t("Make us different, yes! But I'm the long one. Max can be the short one."),
  things: [
    CAKE,
    {
      icon: "paper",
      label: "Something to learn",
      say: t("Act three is where I turn round. Then they all scream."),
      paper: t("OLE is the elf.\nNobody may see his ears\nbefore act three!"),
    },
  ],
  asks: [
    [
      t("Why do you want to be the long one?"),
      t("I'm the elf! And my ears are quite normal. If they see them they know it."),
    ],
    [t("When is the play?"), t("Tonight! And on Sunday we go to Grandma.")],
  ],
  scenes: [
    {
      place: "stage",
      when: t("Tonight, in act one"),
      day: {},
      wishes: [
        (h) =>
          h.way.left === "back" || h.way.right === "back" || SIDES.some((z) => of(h, z).some((l) => l.long < 5.2))
            ? t('"That elf has ears like me!" a boy shouted, in act one.')
            : null,
      ],
      glad: t("Nobody knew before act three. Then they all screamed."),
    },
  ],
  goal: {},
  think: t("He needs his hair tonight. So he isn't the one who gets shorter."),
};
const solveig: Customer = {
  name: t("Solveig"),
  look: { skin: 0, hair: "#c98a3c", coat: "#d9483d", lashes: true, freckles: true },
  hair: curls({ fringe: 2.4, left: 5, right: 5 }),
  says: t("Nine weeks on the ice, counting seals, and no barber anywhere! It has to be right for all of them."),
  things: [
    {
      icon: "paper",
      label: "Rules for the ice",
      say: t("The last page is about bears. I skipped it."),
      paper: t(
        "On the ice\nFirst day: 40 below zero.\nCover your ears!\nHood: it only shuts if no\nhair is longer than 4½.",
      ),
    },
    {
      icon: "calendar",
      label: "A calendar",
      say: t("Nine weeks. Three of these, that's what the barber before you said. Three of what?"),
    },
    {
      icon: "seal",
      label: "A seal",
      say: t("A wooden one, for practice. One. You see, it works. But I need my eyes for it."),
    },
  ],
  asks: [
    [
      t("How fast does it grow?"),
      t("A finger in three weeks, like everybody's. A long one. But I only ever see half of it, with these curls."),
    ],
    [t("Does it get wet there?"), t("Wet? It is all ice. The driest place in the world.")],
  ],
  scenes: [
    {
      place: "ice",
      when: t("The first day"),
      day: {},
      wishes: [
        ends(
          SIDES,
          2.35,
          99,
          t("40 below zero, and my ears are outside! I count with one hand and hold my ears with the other."),
          "",
        ),
        ends(["fringe"], 0.3, 9, t("My forehead is blue. Really blue."), ""),
      ],
      glad: t("Warm ears! Two hundred and six seals, and one that was a stone."),
    },
    {
      place: "ice",
      when: t("Nine weeks later, the last day"),
      day: { grown: 3 },
      wishes: [
        eyes(t("It has grown into my eyes. Seven thousand seals. Or one, very often.")),
        ends(SIDES, 0, 4.62, "", t("Nine weeks! The hood doesn't shut any more, and there is snow in it.")),
      ],
      glad: t("Nine thousand, four hundred and twelve seals. I know them all by name."),
    },
  ],
  goal: { fringe: 1.8, left: 5.5, right: 5.5 },
  think: t(
    "It grows three fingers in nine weeks. Wet, that's three fingers longer. But dry curls show only half of that, so one and a half.",
  ),
};
const ROLES: Thing = {
  icon: "paper",
  label: "The programme",
  say: t("Three parts in six weeks. I come to you twice. For the witch there is no time."),
  paper: t(
    "TONIGHT: the prince.\nHis hair ends at the chin.\nIN 3 WEEKS: the monk.\nEars free, eyes free.\nIN 6 WEEKS: the witch.\nVery long hair, 7 fingers!\nNobody sees her eyes.",
  ),
};
const FILIPPA: Look = { skin: 1, hair: "#30202c", coat: "#8a4fae", lashes: true };
const filippa: Customer = {
  name: t("Filippa"),
  look: FILIPPA,
  hair: dry({ fringe: 2.2, left: 9, right: 9 }),
  says: t("Tonight I'm the prince! His hair ends at the chin. And look at the programme before you start, please."),
  things: [ROLES, { icon: "crown", label: "A crown", say: t("Paper. But the king and I are the only ones who know.") }],
  asks: [
    [t("Where does a chin begin?"), t("At five, I'd say, and it ends at six. The first row isn't that exact.")],
    [t("Is there no wig for the witch?"), t("There was one. The goat ate it.")],
  ],
  scenes: [
    {
      place: "stage",
      when: t("Tonight: the prince"),
      day: {},
      wishes: [
        ends(
          SIDES,
          4.4,
          6.55,
          t('"Is that the prince or the baby?" somebody asked. It should end at the chin.'),
          t('"What a lovely princess!" somebody said. It should end at the chin.'),
        ),
        eyes(t("The prince fell off his horse. He couldn't see it.")),
      ],
      glad: t("They threw flowers at the prince. And one shoe."),
    },
  ],
  goal: { left: 6.8, right: 6.8 },
  think: t(
    "It may be anywhere at her chin tonight. But in six weeks it has to be very long. So how much do you leave?",
  ),
};
const filippa2: Customer = {
  name: t("Filippa"),
  look: FILIPPA,
  hair: filippa.hair,
  says: t(
    "Three weeks! It is all still from you, only longer. Tonight I'm the monk. Then we travel, and I can't come again.",
  ),
  things: [
    ROLES,
    { icon: "candle", label: "A candle", say: t("The monk carries it. I burnt the prince with it, by mistake.") },
  ],
  asks: [
    [t("Does the monk have short hair?"), t("It only says ears free. He could have it anywhere.")],
    [t("What does the witch look like?"), t("Nobody knows! All one sees is hair. Down to here, and over the eyes.")],
  ],
  scenes: [
    {
      place: "church",
      when: t("Tonight: the monk"),
      day: {},
      wishes: [
        ears(t('"Brother, can you hear me?" said the abbot. Ears free, it says.')),
        eyes(t('"Brother, can you see me?" said the abbot. Eyes free, it says.')),
      ],
      glad: t("I carried the candle through the whole church, and nothing burnt."),
    },
    {
      place: "stage",
      when: t("Three weeks later: the witch"),
      day: { grown: 1 },
      wishes: [
        ends(
          SIDES,
          6.7,
          99,
          t("\"That's no witch, that's the monk!\" they shouted. It should be 7 fingers long. What is off is off."),
          "",
        ),
        (h) =>
          eyeShut(h, -1) && eyeShut(h, 1)
            ? null
            : t('"I know those eyes, that\'s the prince!" somebody shouted. The fringe was too short.'),
      ],
      glad: t("They were so afraid that they forgot to clap. Then they clapped until the goat came."),
    },
  ],
  goal: { fringe: 3.25, comb: { left: "back", right: "back" } },
  think: t(
    "Ears can be free without scissors. And the fringe: out of her eyes tonight, and in front of them a finger later.",
  ),
};
const DAD: Look = { skin: 1, hair: "#8d8792", coat: "#4a5a3c", old: true },
  MUM: Look = { skin: 1, hair: "#b9b3c4", coat: "#a8456a", old: true, lashes: true },
  TABLE: Thing = {
    icon: "paper",
    label: "A card",
    say: t("The same table. They have kept it."),
    paper: t("Thirty years!\nTONIGHT at eight.\nA table for two,\nby the window."),
  };
const dad: Customer = {
  name: t("Your father"),
  bench: t("Father"),
  look: DAD,
  hair: { ...dry({ fringe: 3.6, left: 5, right: 5 }), beard: 5.8 },
  says: t(
    "I never asked anybody anything. Now I'm asking you. Make me look like on our wedding day! Don't tell your mother.",
  ),
  things: [
    TABLE,
    {
      icon: "photo",
      label: t("In his pocket"),
      say: t("Of me? No, I don't have one of me. That's her. That's all I ever needed."),
      photo: { look: { ...MUM, hair: "#7a3a24", old: false }, hair: curls({ fringe: 1.5, left: 3.4, right: 3.4 }) },
    },
  ],
  asks: [
    [t("What did you look like?"), t("How should I know? I was looking at her.")],
    [t("Who would know?"), t("Your mother. But I can't ask her, can I?")],
    [t("Why did you never ask anybody?"), t("They told me anyway. You only have to be slow enough.")],
  ],
  scenes: [
    {
      place: "party",
      when: t("Tonight at eight, by the window"),
      day: {},
      both: true,
      wishes: [
        on(
          0,
          ends(
            ["beard"],
            0.6,
            2.1,
            t('"You had a beard," said your mother. "A small one. Where is it?"'),
            t('"Are you in there?" said your mother. The beard was much shorter then.'),
          ),
        ),
        on(
          0,
          ends(
            SIDES,
            1.4,
            3,
            t('"Were your ears always so big?" said your mother. "I remember more hair."'),
            t('"I could see your ears then," said your mother.'),
          ),
        ),
        on(0, parted(t('"It lay to one side," said your mother. "Such a nice wave."'))),
        on(
          1,
          ends(
            ["fringe"],
            0.8,
            2.3,
            t('"You had curls on your forehead," said your father.'),
            t('"I could see your eyes then," said your father. "All day."'),
          ),
        ),
        on(
          1,
          ends(
            SIDES,
            2.6,
            4.2,
            t('"It was longer," said your father. "It jumps up when it dries. I remember that."'),
            t('"It was shorter," said your father. "I know the picture by heart."'),
          ),
        ),
      ],
      glad: t('They looked at each other and said nothing at all. Then both said: "Who told you?"'),
    },
  ],
  goal: { left: 3.2, right: 3.2, beard: 2.3, comb: { fringe: "left" } },
  think: t("He only has a picture of her. Who has one of him? She is waiting on the bench."),
};
const mum: Customer = {
  name: t("Your mother"),
  bench: t("Mother"),
  look: MUM,
  hair: curls({ fringe: 3.2, left: 5.4, right: 5.4 }),
  says: t("Tonight I want to look like on our wedding day. Don't tell your father! I've only got a picture of him."),
  things: [
    TABLE,
    {
      icon: "photo",
      label: t("In her purse"),
      say: t("Look at him. He combed that for an hour. He thinks I don't know."),
      photo: {
        look: { ...DAD, hair: "#4a3424", old: false },
        hair: { ...dry({ fringe: 3.6, left: 2.2, right: 2.2 }), beard: 2.3 },
        way: { fringe: "left" },
      },
    },
  ],
  asks: [
    [t("What did you look like?"), t("Young! Ask your father. No, don't.")],
    [t("He says he never asks."), t("He asked once. It was raining, and I said yes.")],
  ],
  scenes: [],
  goal: { fringe: 3, left: 6.8, right: 6.8 },
  think: t("She only has a picture of him. He has the one of her, in his pocket."),
};

export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  {
    title: "Just a little off",
    blurb: "Hair that is off is off. So look first.",
    levels: [
      {
        id: "a1",
        name: "The newspaper",
        text: "Draw a line with the scissors. When you lift your finger, it is cut.",
        people: [bell],
        tea: 3,
      },
      {
        id: "a2",
        name: "Half done",
        text: "Tap the things on the shelf. Looking costs nothing.",
        people: [tom],
        tea: 3,
      },
      {
        id: "a3",
        name: "The earrings",
        text: "Dry curls jump away from the scissors. Use the water first.",
        people: [noor],
        tea: 5,
      },
      {
        id: "a4",
        name: "Lane three",
        text: "You can ask now. Everything but looking cools the tea.",
        people: [leo],
        tea: 4,
      },
      { id: "a5", name: "The pirate", people: [pia], tea: 4 },
    ],
  },
  {
    title: "Look before you cut",
    blurb: "People say half of what they want. The other half is in their pockets.",
    levels: [
      {
        id: "b1",
        name: "Not a millimetre",
        text: "A comb! Take it, and pull the hair where it should lie.",
        people: [rosa],
        tea: 4,
        comb: true,
      },
      { id: "b2", name: "Like in the photo", people: [anton], tea: 6, comb: true },
      { id: "b3", name: "Both ears free", people: [nils], tea: 6, comb: true },
      { id: "b4", name: "What falls", people: [lina], tea: 4, comb: true },
      { id: "b5", name: "As always", people: [olsen], tea: 6, comb: true },
    ],
  },
  {
    title: "Two days, one head",
    blurb: "It isn't enough that it is right today.",
    levels: [
      { id: "c1", name: "The hat trick", people: [ella], tea: 5, comb: true },
      { id: "c2", name: "The lighthouse", people: [runa], tea: 3, comb: true },
      { id: "c3", name: "Act two", people: [ravi], tea: 4, comb: true },
      { id: "c4", name: "Soup and crown", people: [josef], tea: 3, comb: true },
      { id: "c5", name: "The other mayor", people: [greta], tea: 5, comb: true },
      {
        id: "c6",
        name: "The day before the feast",
        text: "Three people, and one cup of tea for all of them.",
        people: [runa2, noor2, josef2],
        tea: 8,
        comb: true,
      },
    ],
  },
  {
    title: "What stays, and what doesn't",
    blurb: "The comb, the rain, the calendar: not all of them do what you think.",
    levels: [
      { id: "d1", name: "Not on Sunday", people: [emil], tea: 5, comb: true },
      { id: "d2", name: "The holiday photo", people: [carla], tea: 4, comb: true },
      {
        id: "d3",
        name: "The comet",
        text: "The comb stays in the drawer today. But who says that a line has to be level?",
        people: [vera],
        tea: 3,
      },
      { id: "d4", name: "Wednesday", people: [olsen2], tea: 4, comb: true },
      { id: "d5", name: "Ten years old", people: [mila], tea: 5, comb: true },
      { id: "d6", name: "Three brushes", people: [yusuf], tea: 5, comb: true },
    ],
  },
  {
    title: "More than one",
    blurb: "Two heads, two ways, two visits. Only all of it together is right.",
    levels: [
      {
        id: "e1",
        name: "Best friends",
        text: "Tap whoever is waiting, and they change places. As often as you like, it costs nothing.",
        people: [mia, juna],
        tea: 6,
        comb: true,
        bench: true,
      },
      { id: "e2", name: "There and back", people: [ines], tea: 4, comb: true },
      { id: "e3", name: "One for Max, one for Ole", people: [max, ole], tea: 5, comb: true, bench: true },
      { id: "e4", name: "Nine weeks of ice", people: [solveig], tea: 6, comb: true },
      {
        id: "e5",
        name: "The prince, the monk, the witch",
        text: "She comes twice. What you leave today is what you find in three weeks.",
        people: [filippa, filippa2],
        tea: 8,
        comb: true,
        back: 1,
      },
      { id: "e6", name: "A table by the window", people: [dad, mum], tea: 11, comb: true, bench: true },
    ],
  },
];
export const levels: Level[] = chapters.flatMap((c) => c.levels);
/** Three stars while the tea is hot, two while it is warm. A hint costs one. */
export const starsFor = (spent: number, tea: number, hints: number) =>
  Math.max(1, (spent <= tea ? 3 : spent <= tea + 3 ? 2 : 1) - (hints ? 1 : 0));
/** One picture at the end: whose, which, and what is wrong in it. */
export interface Shot {
  who: number;
  s: Scene;
  bad: string | null;
}
/** What becomes of it, of everybody or of only one. asked: how many questions each was asked. */
export const filmOf = (l: Level, heads: Head[], fell: Piece[][], asked: number[], only?: number): Shot[] =>
  l.people.flatMap((p, who) =>
    only !== undefined && only !== who
      ? []
      : p.scenes.map((s) => {
          const day = heads.map((h) => onDay(h, s.day)),
            all = { heads: day, fell, asked: asked[who] };
          let bad: string | null = null;
          for (const w of s.wishes) bad ??= w(day[who], fell[who], all);
          return { who, s, bad };
        }),
  );
