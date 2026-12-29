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
  name: string;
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
  /** Something to read. */
  paper?: string[];
  /** It blows, once from the left and once from the right. */
  fan?: boolean;
}
export interface Customer {
  name: string;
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

/* ---------- the faces that come more than once ---------- */
const NOOR: Look = { skin: 3, hair: "#2c1d1c", coat: "#e8743c", lashes: true, rings: true },
  RUNA: Look = { skin: 0, hair: "#d9632c", coat: "#2f6f8f", lashes: true, freckles: true },
  JOSEF: Look = { skin: 1, hair: "#5a3a24", coat: "#f4f1ea", tie: "#d8323f", old: true },
  ELLA: Look = { skin: 1, hair: "#3a2a4a", coat: "#c94f7c", lashes: true, freckles: true },
  LEO: Look = { skin: 2, hair: "#3b2618", coat: "#3f9ad0" };

const bell: Customer = {
  name: "Mrs. Bell",
  look: { skin: 0, hair: "#cfd0dc", coat: "#7d5a9c", glasses: true, old: true, lashes: true },
  hair: dry({ fringe: 4, left: 4, right: 4 }),
  says: "Just a little off, please. I can't read my newspaper any more.",
  things: [{ icon: "news", name: "The newspaper", say: "It must be good news today. I can only see the first line." }],
  asks: [],
  scenes: [
    {
      place: "home",
      when: "The next morning",
      day: {},
      wishes: [
        eyes("It is still in front of my eyes. What does it say here?"),
        ends(["fringe"], 1.2, 9, "A little, I said! Now my forehead is cold.", ""),
        keeps(SIDES, "And what did the sides do to you? They were fine!"),
      ],
      glad: "Every word! Somebody has built all the games from the ads. Imagine that.",
    },
  ],
  goal: { fringe: 3.1 },
  think: "Only the fringe is in the way. Let it end above the eyes.",
};
const tom: Customer = {
  name: "Tom",
  look: { skin: 1, hair: "#a8642c", coat: "#4f9a57", freckles: true },
  hair: dry({ fringe: 1.6, left: 3, right: 7 }),
  says: "I started it myself. Can you make it the same on both sides?",
  things: [
    { icon: "snips", name: "Nail scissors", say: "Those are my mum's. She doesn't know yet." },
    { icon: "flake", name: "Out of the window", say: "It has been snowing all week. And I have lost my hat." },
  ],
  asks: [],
  scenes: [
    {
      place: "snow",
      when: "On the way home",
      day: {},
      wishes: [
        ends(SIDES, 2.5, 99, "The same on both sides, yes. And both ears are freezing!", ""),
        even("One side is still longer. I can feel it when I walk."),
        keeps(["fringe"], "Why the fringe? That was the only part I did well!"),
      ],
      glad: "The same on both sides, and my ears are warm. Mum will never know.",
    },
  ],
  goal: { right: 4.1 },
  think: "Hair doesn't get longer. So the long side has to go up to where the short one ends.",
};
const noor: Customer = {
  name: "Noor",
  look: NOOR,
  hair: curls({ fringe: 1.4, left: 5.2, right: 5.2 }),
  says: "New earrings, and nobody can see them! Curls all round my face, but not in front of the earrings.",
  things: [
    {
      icon: "box",
      name: "A little box",
      say: "From my grandmother. They hang just below my ears, there, behind the curls.",
    },
  ],
  asks: [],
  scenes: [
    {
      place: "party",
      when: "In the evening",
      day: {},
      wishes: [
        ends(
          SIDES,
          2.3,
          4.4,
          "They jumped up when they were dry! Half as long. Where are my curls?",
          "Lovely curls. But where are my earrings?",
        ),
        keeps(["fringe"], "The ones on my forehead were just right!"),
      ],
      glad: "Everybody asked about the earrings. And then who did my hair.",
    },
  ],
  goal: { left: 6.8, right: 6.8 },
  think:
    "Curls can only be cut wet, and when they dry they are half as long. So cut them much lower than you want them.",
};
const leo: Customer = {
  name: "Leo",
  look: LEO,
  hair: dry({ fringe: 2.6, left: 2, right: 2 }),
  says: "I'm fast! But yesterday I swam into the wall. I couldn't see it.",
  things: [
    { icon: "goggles", name: "Goggles", say: "Nothing wrong with them. It's the hair." },
    {
      icon: "paper",
      name: "A sheet of paper",
      say: "I'm in lane three.",
      paper: ["The big race", "TOMORROW", "at nine, in the pool"],
    },
  ],
  asks: [
    ["Is it in your eyes now?", "Now? No, now I can see you. Only in the water."],
    ["Shall I take it all off?", "No! Mum wants to see a fringe. At least a bit of one."],
    ["Are you nervous?", "Me? No. Yes."],
  ],
  scenes: [
    {
      place: "pool",
      when: "Tomorrow at nine, in the water",
      day: { wet: true },
      wishes: [
        eyes("Wet hair hangs a finger lower! Where is the wall? Ow."),
        ends(["fringe"], 1.1, 9, "I won. But Mum asks where my fringe is.", ""),
        keeps(SIDES, "I won. But why did the sides have to go?"),
      ],
      glad: "First! And I saw the wall. I saw everything!",
    },
  ],
  goal: { fringe: 2 },
  think: "What does his hair do in the water? Wet it and look. Then cut what hangs in front of his eyes.",
};
const pia: Customer = {
  name: "Pia",
  look: { skin: 2, hair: "#241a22", coat: "#2d3a5c", lashes: true, parrot: true },
  hair: dry({ fringe: 4.4, left: 6.4, right: 6.4 }),
  says: "I'm the pirate tonight, and I have lost my eyepatch! Can you do one with hair? Only one, I have to find the gold.",
  things: [
    { icon: "map", name: "A map", say: "Of the stage. I need one eye for that. It doesn't matter which one." },
    {
      icon: "seeds",
      name: "Sunflower seeds",
      say: "For Admiral. He pulls at everything that hangs down to him. Ow! See?",
    },
  ],
  asks: [
    ["Does he sit there all the time?", "Admiral? Always on this shoulder. He never goes to the other one."],
    ["How long may the rest be?", "Long! Pirates don't go to the barber. On Admiral's side it can't be, sadly."],
    ["Are there real pirates in it?", "Only me. The others are cheese merchants."],
  ],
  scenes: [
    {
      place: "stage",
      when: "Tonight, on the stage",
      day: {},
      wishes: [
        (h) => (eyeShut(h, -1) || eyeShut(h, 1) ? null : "Two eyes! Everybody could see that I'm not a pirate."),
        (h) => (eyeShut(h, -1) && eyeShut(h, 1) ? "No eye free! I walked into the ship and off the stage." : null),
        ends(
          ["right"],
          1.9,
          4.7,
          "Admiral had nothing to hold on to. He fell into the orchestra.",
          "Admiral pulled at my hair in the middle of my song. Ow!",
        ),
        keeps(["left"], "The other side could have stayed long. Now I'm half a pirate."),
      ],
      glad: "One eye for the gold, and Admiral sat still. They clapped for ever!",
    },
  ],
  goal: { fringe: 3, part: [5, 50], right: 4.8 },
  think: "Cut only half of the fringe. And look at who sits on her shoulder, on which side.",
};

const rosa: Customer = {
  name: "Rosa",
  look: { skin: 1, hair: "#7a3b2a", coat: "#d9a23c", lashes: true },
  hair: dry({ fringe: 4.6, left: 7, right: 7 }),
  says: "My fringe is in my eyes all day. But don't cut anything! I've been growing it for two years.",
  things: [
    {
      icon: "photo",
      name: "A photo",
      say: "Me, two years ago. Never again.",
      photo: { hair: dry({ fringe: 0.8, left: 7, right: 7 }) },
    },
  ],
  asks: [["Not even the tips?", "Not a millimetre."]],
  scenes: [
    {
      place: "home",
      when: "Back at work",
      day: {},
      wishes: [
        keeps(["fringe", "left", "right"], "You have cut something. Two years! Not a millimetre, I said.", 0.05),
        eyes("Nothing is shorter, thank you. But I still can't see anything."),
      ],
      glad: "All of it is still there, and I can see! Why did nobody think of that?",
    },
  ],
  goal: { comb: { fringe: "left" } },
  think: "Put the scissors down. Wet hair stays where the comb puts it.",
};
const anton: Customer = {
  name: "Anton",
  look: { skin: 0, hair: "#8a5a2c", coat: "#39406b", freckles: true },
  hair: dry({ fringe: 3.8, left: 5.4, right: 5.4 }),
  says: "Just like in this photo, please. Ida loves that photo.",
  things: [
    {
      icon: "photo",
      name: "The photo",
      say: "That was the day we met. Isn't it nice?",
      photo: { hair: dry({ fringe: 2, left: 3.4, right: 3.4 }) },
    },
    { icon: "rings", name: "Two rings", say: "Careful! They have to stay in the box a little longer." },
  ],
  asks: [
    ["When do you need it?", "For the wedding, in three weeks. I can't come again before that, I'm at sea."],
    ["Does your hair grow fast?", "Like everybody's. A finger in three weeks."],
    ["Who is Ida?", "She plays the tuba. You would like her."],
  ],
  scenes: [
    {
      place: "church",
      when: "Three weeks later",
      day: { grown: 1 },
      wishes: [
        ends(
          ["fringe"],
          1.2,
          2.7,
          "In the photo there is a fringe. Where is it?",
          "It was like the photo, three weeks ago! Now it's in my eyes, and I put the ring on the wrong finger.",
        ),
        ends(
          SIDES,
          2.6,
          4.2,
          "In the photo I have hair over my ears. She noticed.",
          "Three weeks ago it was like the photo. It has grown!",
        ),
      ],
      glad: "She looked at me, and at the photo, and said yes.",
    },
  ],
  goal: { fringe: 2, left: 3.4, right: 3.4 },
  think: "It has to be like the photo on the day of the wedding, not today. Until then it grows by a finger.",
};
const nils: Customer = {
  name: "Nils",
  look: { skin: 0, hair: "#e0b34c", coat: "#3c3c46", old: false },
  hair: dry({ fringe: 3.4, left: 8.4, right: 8.4 }),
  says: "I need a photo for my passport, right after this. But I'm in a band. Leave it as long as you can!",
  things: [
    {
      icon: "paper",
      name: "From the passport office",
      say: "They sent me home twice already.",
      paper: ["Passport photos", "Both eyes free.", "Both ears free.", "No hats."],
    },
    { icon: "pick", name: "A guitar pick", say: "Lead guitar. The hair does half of the work." },
  ],
  asks: [
    ["The fringe too?", "I don't care about the fringe. The sides are the band."],
    ["What is the band called?", "Both Ears Free. No, really."],
  ],
  scenes: [
    {
      place: "office",
      when: "An hour later",
      day: {},
      wishes: [
        eyes('"Both eyes free," the lady said. "Next, please."'),
        ears('"Both ears free," the lady said. "Next, please."'),
        ends(SIDES, 6.8, 99, "The passport is fine. But the band asked who I am.", ""),
      ],
      glad: "Eyes, ears, stamp! And tonight I just shake my head, and it's all back.",
    },
  ],
  goal: { fringe: 3, comb: { left: "back", right: "back" } },
  think: "An ear can be free without a cut. Where do you put your hair when it is in the way?",
};
const lina: Customer = {
  name: "Lina",
  look: { skin: 3, hair: "#4a2c2a", coat: "#5a9a8a", lashes: true, freckles: true },
  hair: dry({ fringe: 1.6, left: 9.6, right: 9.6 }),
  says: "Down to my shoulders, please. And could I keep what falls?",
  things: [
    {
      icon: "paper",
      name: "A letter",
      say: "I haven't told anybody yet.",
      paper: [
        "Thank you!",
        "We make wigs for sick",
        "children. We need pieces",
        "of at least 4 fingers,",
        "all in one piece.",
      ],
    },
  ],
  asks: [
    ["Then the shoulders won't do.", "No? Then take more. It grows again, that's the good thing about mine."],
    ["How short may it be?", "Short is fine. But keep my ears covered, it's winter."],
    ["Shall I cut it in small steps?", "I don't think that's a good idea. Read the letter."],
  ],
  scenes: [
    {
      place: "snow",
      when: "On the way to the post office",
      day: {},
      wishes: [
        pieces(4, "They wrote back: the pieces are too short, they need 4 fingers in one piece. Now it's all cut."),
        ends(SIDES, 3.9, 99, "The pieces are perfect. But my ears are so cold!", ""),
        keeps(["fringe"], "Did that have to go too? They can't use it, it's too short."),
      ],
      glad: "Two whole plaits of it! Somebody will have long hair for her birthday.",
    },
  ],
  goal: { left: 5.8, right: 5.8 },
  think:
    "One cut on each side, and the piece that falls has to be 4 fingers long. The scissors tell you how much falls.",
};
const olsen: Customer = {
  name: "Mr. Olsen",
  look: { skin: 1, hair: "#e4e2ea", coat: "#6a5a4a", old: true, moustache: true },
  hair: dry({ fringe: 3.6, left: 5, right: 5 }),
  says: "As always, please.",
  things: [
    { icon: "bowler", name: "His hat", say: "A good hat." },
    {
      icon: "wallet",
      name: "His wallet",
      say: "Hm? Oh, that. That's from the wedding of my daughter.",
      photo: { hair: dry({ fringe: 3.4, left: 2.3, right: 2.3 }), way: { fringe: "right" } },
    },
  ],
  asks: [
    ["How is always?", "Well. As always."],
    ["Who cut it the last time?", "Your father. He never asked."],
    ["Is it for something special?", "No, no. It's Tuesday."],
  ],
  scenes: [
    {
      place: "home",
      when: "At home",
      day: {},
      wishes: [
        parted('Hm. My wife looked up and said: "Who are you?" It used to lie to one side.'),
        ends(SIDES, 1.2, 3.2, "Hm. A bit short at the sides, isn't it?", "Hm. It still hangs over my ears."),
      ],
      glad: "As always. Thank you.",
    },
  ],
  goal: { left: 3.3, right: 3.3, comb: { fringe: "right" } },
  think:
    "He won't tell you, but he carries a photo. If the fringe has to lie to one side, don't cut it: short hair doesn't stay there.",
};

const HAT = { hat: "#e8b23c" };
const ella: Customer = {
  name: "Ella",
  look: { ...ELLA, ...HAT },
  hair: dry({ fringe: 4, left: 7, right: 7 }),
  says: "With our hats on nobody must know which of us is which. But Mum has to know at home, or she sends the wrong one to bed.",
  things: [
    {
      icon: "photo",
      name: "Her sister at school",
      say: "That's Emma with her hat on. We have the same one.",
      photo: { look: { ...ELLA, ...HAT }, hair: dry({ left: 5, right: 5 }), hat: true },
    },
    {
      icon: "photo",
      name: "Her sister at home",
      say: "That's Emma without her hat. She has no fringe at all.",
      photo: { look: ELLA, hair: dry({ left: 5, right: 5 }) },
    },
    { icon: "hat", name: "Her hat", say: "It comes down to my eyebrows. What is above them, nobody sees at school." },
  ],
  asks: [
    ["Which of you is older?", "Me. Four minutes."],
    ["What will you do with it?", "Emma does maths for both, and I do sports for both."],
    ["May your fringe go?", "All of it? Then even Mum can't tell us apart."],
  ],
  scenes: [
    {
      place: "school",
      when: "At school, with her hat on",
      day: {},
      hat: true,
      wishes: [
        (h) =>
          h.way.fringe === "down" && of(h, "fringe").some((l) => seen(h.kind, l.long, h.wet) > 1.95)
            ? '"Emma has no fringe," said the teacher. It came out from under the hat!'
            : null,
        ends(
          SIDES,
          4.3,
          5.7,
          '"Emma\'s hair is longer," said the teacher.',
          '"Emma\'s hair is shorter," said the teacher.',
        ),
      ],
      glad: '"Good morning, Emma," said the teacher.',
    },
    {
      place: "home",
      when: "At home, without it",
      day: {},
      wishes: [
        (h) =>
          h.way.fringe === "back" || of(h, "fringe").reduce((a, l) => a + seen(h.kind, l.long, h.wet), 0) / 9 < 0.6
            ? "No fringe, like Emma. And Mum sent me to bed for her."
            : null,
      ],
      glad: '"Ella, wash your hands," said Mum. She always knows!',
    },
  ],
  goal: { fringe: 2, left: 6, right: 6 },
  think: "Under the hat there is room for something that Emma doesn't have.",
};
const runa: Customer = {
  name: "Runa",
  look: RUNA,
  hair: dry({ fringe: 1.5, left: 8, right: 8 }),
  says: "I keep the lighthouse, and I can't see the ships for hair! But please, please leave me as much of it as you can.",
  things: [
    {
      icon: "vane",
      name: "Out of the window",
      say: "The wind? It has come from the same side for thirty years. Out there and in here, when the door is open.",
    },
    {
      icon: "photo",
      name: "A postcard",
      say: "Me at work. You can see the problem. Or no, I can't.",
      photo: { hair: dry({ fringe: 1.5, left: 8, right: 8 }), wind: 0.5 },
    },
  ],
  asks: [
    ["Can I comb it behind your ears?", "I've tried. The wind has it out again before I'm up the stairs."],
    ["Could we cut one side only?", "One side? If that is enough! Who sees me, up there?"],
    ["Is it lonely?", "I have a radio and eleven gulls."],
  ],
  scenes: [
    {
      place: "lighthouse",
      when: "In the evening, at the top",
      day: { wind: 1 },
      wishes: [
        ends(
          ["left"],
          1.5,
          3.3,
          "I see everything. But you could have left me more on that side, I did ask!",
          "The wind blows it right across my face. Is that a ship, or my hair?",
        ),
        keeps(["right"], "I see everything. But that side always blew away from my face! It could have stayed."),
        keeps(["fringe"], "I see everything. But the fringe never did any harm."),
      ],
      glad: "Four ships and a whale! And on the other side it still blows like a flag.",
    },
  ],
  goal: { left: 3.4 },
  think:
    "The wind always comes from the same side. Which half of her hair does it blow into her face, and which half away?",
};
const ravi: Customer = {
  name: "Ravi",
  look: { skin: 3, hair: "#1f1618", coat: "#f0ead8", moustache: false },
  hair: curls({ fringe: 4, left: 3.4, right: 3.4 }),
  says: "When I come on, everybody must see my eyes. In act two nobody may know me. And I can't go to the barber in between!",
  things: [
    {
      icon: "paper",
      name: "The play",
      say: "I'm the one who comes back.",
      paper: ["ACT ONE", "Sunshine. He comes home.", "ACT TWO", "Heavy rain. A stranger", "stands at the door."],
    },
    { icon: "can", name: "A watering can", say: "That's for act two. They have six men on the roof." },
  ],
  asks: [
    ["Is it real water?", "Buckets of it! I'm soaked in the first minute."],
    ["When does nobody know you?", "When they can't see my eyes. That's how it is in the theatre."],
    ["Do they know you at the end?", "I'm not telling you how it ends."],
  ],
  scenes: [
    {
      place: "sun",
      when: "Act one, sunshine",
      day: {},
      wishes: [
        eyes('"Is he asleep?" somebody asked in the first row. Nobody saw my eyes.'),
        keeps(SIDES, "My poor sides! They had nothing to do with it."),
      ],
      glad: '"What eyes he has!" somebody whispered in the first row.',
    },
    {
      place: "rain",
      when: "Act two, heavy rain",
      day: { wet: true },
      wishes: [
        (h) =>
          eyeShut(h, -1) && eyeShut(h, 1)
            ? null
            : '"That\'s him, he only got wet!" somebody shouted. And the play was over.',
      ],
      glad: "Nobody knew who the stranger was. Not even the one with the bucket!",
    },
  ],
  goal: { fringe: 4.1 },
  think:
    "Curls are twice as long in the rain. One length can be above his eyes when it is dry, and in front of them when it is wet.",
};
const josef: Customer = {
  name: "Josef",
  look: JOSEF,
  hair: { kind: "straight", fringe: 2.4, left: 2.8, right: 2.8, beard: 5.6 },
  says: "The beard! It hangs in the soup. Take it all off, I say!",
  things: [
    {
      icon: "bowl",
      name: "Soup of the day",
      say: "It must not hang lower than my tie. Then it's my beard, and not the soup's.",
    },
    {
      icon: "paper",
      name: "From the school",
      say: "Oh. I promised them. I've been the king every year.",
      paper: [
        "Dear Josef,",
        "you will be our king again,",
        "in three weeks!",
        "Your beard must cover the tie.",
        "Kings don't wear ties.",
      ],
    },
    {
      icon: "photo",
      name: "Our wedding",
      say: "My wife had just given me the tie. The beard wasn't in front of it yet!",
      photo: { hair: dry({ fringe: 1.4, left: 1.8, right: 1.8, beard: 0.6 }) },
    },
  ],
  asks: [
    ["All of it? Are you sure?", "Yes! No. Wait. Is it that time of the year again?"],
    ["Can you take the tie off?", "This tie? Never. I have worn it since the wedding."],
    ["What kind of soup is it?", "Pea. It used to be."],
  ],
  scenes: [
    {
      place: "kitchen",
      when: "Today, in the kitchen",
      day: {},
      wishes: [ends(["beard"], 0, 2.95, "", "It hung in the soup again. Pea soup with beard, who wants that?")],
      glad: "The soup is clear. The guests are happy.",
    },
    {
      place: "stage",
      when: "Three weeks later, at the school",
      day: { grown: 1 },
      wishes: [
        ends(["beard"], 2.65, 99, '"The king has a tie!" shouted a boy in the first row. The beard was too short.', ""),
      ],
      glad: "Long live the king! And nobody saw the tie.",
    },
  ],
  goal: { beard: 3.3 },
  think: "Today it may end at the tie, and in three weeks it has to cover it. It grows a finger until then.",
};
const greta: Customer = {
  name: "The mayor",
  look: { skin: 1, hair: "#9a8f98", coat: "#7a2438", old: true, chain: true },
  hair: { kind: "straight", left: 8, right: 8, beard: 5.4 },
  says: "I'm getting a statue! It is finished already. When it is unveiled, I have to look like it.",
  things: [
    {
      icon: "photo",
      name: "The statue",
      say: "Isn't it just like me? A bit thinner, perhaps.",
      photo: { hair: dry({ left: 5.6, right: 5.6, beard: 2.9 }), stone: true },
    },
    {
      icon: "paper",
      name: "The invitation",
      say: "The whole town is coming.",
      paper: ["The mayor's fountain", "The statue is unveiled", "IN THREE WEEKS.", "Then the water goes on!"],
    },
  ],
  asks: [
    ["Where will you stand?", "In the middle, next to me. The other me. That's where the water comes down."],
    ["Won't you get wet?", "Soaked! A mayor isn't made of sugar."],
    ["Can you come again before that?", "In these three weeks? I have eleven speeches to give."],
  ],
  scenes: [
    {
      place: "fountain",
      when: "Three weeks later, in the fountain",
      day: { wet: true, grown: 1 },
      wishes: [
        ends(
          SIDES,
          4.8,
          6.4,
          '"The statue has more hair," said the town.',
          '"That isn\'t the mayor," said the town. "He is much hairier!" Three weeks, and wet.',
        ),
        ends(
          ["beard"],
          2.1,
          3.7,
          '"The statue has a longer beard," said the town.',
          '"Whose beard is that?" said the town. Three weeks, and wet.',
        ),
      ],
      glad: "They unveiled me, and nobody knew where to clap. Two mayors!",
    },
  ],
  goal: { left: 4.6, right: 4.6, beard: 1.9 },
  think: "Two things make it longer until then: three weeks, and the water. Each is worth one finger.",
};

/* ---------- the day before the feast: three people, one cup of tea ---------- */
const FORECAST: Thing = {
  icon: "paper",
  name: "On the wall",
  say: "The feast is outside, on the square, whatever the weather. It always is.",
  paper: ["The village feast", "TOMORROW, outside.", "The weather: rain,", "from morning till night."],
};
const feast = (wishes: Wish[], glad: string): Scene[] => [
  { place: "feast", when: "The next day, at the feast", day: { wet: true }, wishes, glad },
];
const runa2: Customer = {
  name: "Runa",
  look: RUNA,
  hair: { kind: "straight", fringe: 4.4, left: 4.4, right: 9 },
  says: "I have a day off! Tomorrow I dance, and this time I want to see who with.",
  things: [FORECAST, { icon: "shoes", name: "Dancing shoes", say: "They are waterproof. I work at sea." }],
  asks: [["How short may the fringe be?", "Above my eyes. But I'd like to keep one."]],
  scenes: feast(
    [
      eyes("In the rain it hung over my eyes. I danced with a lamp post."),
      ends(["fringe"], 1, 9, "I saw everybody. And everybody saw that I have no fringe.", ""),
      keeps(SIDES, "The sides were for the wind. Why did you cut them?"),
    ],
    "I danced with everybody, and I know who they were!",
  ),
  goal: { fringe: 2 },
  think: "It will rain all day. What matters is where the hair ends when it is wet.",
};
const noor2: Customer = {
  name: "Noor",
  look: NOOR,
  hair: curls({ fringe: 1.3, left: 4.8, right: 4.8 }),
  says: "As the last time, please. Everybody must see my earrings at the feast!",
  things: [FORECAST, { icon: "box", name: "The little box", say: "They like rain. They are gold." }],
  asks: [["Curls get shorter when they dry.", "I know! But who says that they will be dry?"]],
  scenes: feast(
    [
      ends(
        SIDES,
        2.3,
        4.4,
        "I can feel the rain on my ears. That is really short!",
        "It rained, and they never dried. Nobody saw the earrings!",
      ),
    ],
    "They shone like two little lamps in the rain!",
  ),
  goal: { left: 3.5, right: 3.5 },
  think: "It will rain all day, so her curls will never dry. Cut them wet, where they have to end when they are wet.",
};
const josef2: Customer = {
  name: "Josef",
  look: { ...JOSEF, tie: "#2f7fd0" },
  hair: { kind: "straight", fringe: 2.4, left: 2.8, right: 2.8, beard: 4.4 },
  says: "The play is over, long live the king! Look, a new tie. This one everybody should see tomorrow, all of it.",
  things: [
    FORECAST,
    { icon: "bowl", name: "A big pot", say: "Soup for two hundred. It gets more by itself in the rain." },
  ],
  asks: [["All off, then?", "No, no. A cook without a beard, who would eat that?"]],
  scenes: feast(
    [
      ends(
        ["beard"],
        0.55,
        2.05,
        "Everybody saw the tie. Nobody knew who was wearing it.",
        "The wet beard hung over my new tie. My wife was not pleased.",
      ),
    ],
    '"What a tie!" said everybody. My wife said nothing. But she smiled.',
  ),
  goal: { beard: 1.4 },
  think: "It will rain all day. A wet beard hangs a finger lower.",
};

/* ---------- what lasts, and what doesn't ---------- */
const emil: Customer = {
  name: "Emil",
  look: { skin: 2, hair: "#5b3a22", coat: "#e06a4a", stud: true },
  hair: dry({ fringe: 3.6, left: 5.4, right: 5.4 }),
  says: "I have a star in my ear! Tonight everybody has to see it. And on Sunday Grandma mustn't!",
  things: [
    {
      icon: "box",
      name: "A little box",
      say: "The star is in my left ear, there, under the hair. Only that one. Friday was my brave day.",
    },
    {
      icon: "paper",
      name: "From Grandma",
      say: "She sees everything. But she doesn't look under hair.",
      paper: ["Dear Emil,", "lunch is on SUNDAY.", "First the bath,", "then the soup.", "And I want to see your eyes!"],
    },
  ],
  asks: [
    ["Can't you take it out on Sunday?", "Not for six weeks, they said. Or it grows shut."],
    ["Can you comb your own hair?", "Me? I only wash it. Then it does what it wants."],
  ],
  scenes: [
    {
      place: "party",
      when: "Tonight",
      day: {},
      wishes: [
        (h) =>
          h.way.left !== "back" && of(h, "left").some((l) => seen(h.kind, l.long, h.wet) > 3)
            ? "Nobody saw my star! It was under my hair all evening."
            : null,
        eyes("They saw my star. But I didn't see them, with all that in my eyes."),
      ],
      glad: '"Is that a STAR?" they all said. Yes. It is a star.',
    },
    {
      place: "kitchen",
      when: "On Sunday, after the bath",
      day: { washed: true },
      wishes: [
        ends(
          ["left"],
          4.2,
          99,
          '"What is that in your ear?" said Grandma. Hair that is off can\'t come back down.',
          "",
        ),
        ends(["right"], 4.2, 99, '"Why is it short on one side?" said Grandma. And then she looked very closely.', ""),
        eyes('The bath took out what you had combed. "I can\'t see your eyes," said Grandma, and lifted all my hair.'),
        ends(["fringe"], 0.9, 9, '"Who took your fringe?" said Grandma. And then she looked very closely.', ""),
      ],
      glad: '"What nice hair you have," said Grandma. She got me more soup.',
    },
  ],
  goal: { fringe: 3.1, comb: { left: "back" } },
  think:
    "A bath undoes what the comb did, but not what the scissors did. Which of the two is for his ear, and which for his eyes?",
};
const carla: Customer = {
  name: "Carla",
  look: { skin: 2, hair: "#6b2f2a", coat: "#3f8f7a", lashes: true },
  hair: curls({ fringe: 1.4, left: 5, right: 5 }),
  says: "This is the best haircut I ever had. Exactly the same again, please!",
  things: [
    {
      icon: "photo",
      name: "The holiday photo",
      say: "Me, on the second day. The other twelve looked the same.",
      photo: { hair: { kind: "curly", fringe: 2.8, left: 6.6, right: 6.6 }, wet: true },
    },
    { icon: "shoes", name: "New shoes", say: "For the ball on Saturday. Indoors! I have had enough weather." },
  ],
  asks: [
    [
      "Isn't it shorter than that already?",
      "No, no, it has grown a lot since then! It only looks shorter. Why does it look shorter?",
    ],
    ["Where was that?", "In the mountains. Or behind them. We never saw them."],
  ],
  scenes: [
    {
      place: "party",
      when: "On Saturday, at the ball",
      day: {},
      wishes: [
        ends(
          SIDES,
          2.5,
          4.1,
          "In the photo it was soaked. Now it is dry and jumps up. It is much shorter than it was then!",
          "That isn't my haircut. In the photo it was raining, and wet curls hang twice as low!",
        ),
        keeps(["fringe"], "The fringe is still the one from the holiday! Or it was."),
      ],
      glad: "That's it, that's the one! It only looked different in the rain.",
    },
  ],
  goal: { left: 6.6, right: 6.6 },
  think: "It is raining in her photo. Wet her hair too, and then compare.",
};
const vera: Customer = {
  name: "Vera",
  look: { skin: 1, hair: "#5d6a8c", coat: "#2c3a6b", old: true, bare: true },
  hair: dry({ fringe: 4.2, left: 4.6, right: 4.6 }),
  says: "The comet comes tonight! My right eye must be free, with the eyebrow. And nobody may see my left eyebrow.",
  things: [
    {
      icon: "candle",
      name: "A candle",
      say: "I fell asleep over my star maps. That was my left eyebrow. It will grow again.",
    },
    {
      icon: "paper",
      name: "Her notebook",
      say: "It only comes every seventy-six years. I can't come back for the next one.",
      paper: [
        "The comet: 21:14",
        "Right eye: telescope.",
        "The ring goes round the",
        "eye and the eyebrow.",
        "Left eye: shut.",
      ],
    },
    {
      icon: "stairs",
      name: "A drawing",
      say: "My nephew drew my last haircut. It had a step in it. He gave me a banister. No steps, please!",
    },
  ],
  asks: [
    ["Your left eye will be covered too.", "That one is shut anyway. One eye for the stars, one for sleeping."],
    ["Shall I comb it to one side?", "The roof is open at night, and it is damp. It never stays."],
  ],
  scenes: [
    {
      place: "roof",
      when: "Tonight, 21:14, on the roof",
      day: {},
      wishes: [
        (h) =>
          of(h, "fringe").some((l) => l.x >= 20 && seen(h.kind, l.long, h.wet) > 1.9)
            ? "There was hair in the telescope. I have discovered a new black comet. It is my fringe."
            : null,
        (h) =>
          of(h, "fringe").some((l) => l.x <= -20 && seen(h.kind, l.long, h.wet) < 2.2)
            ? '"What happened to your eyebrow?" they all asked. Nobody looked at the comet.'
            : null,
        smooth("I saw the comet. And everybody saw the step in my hair. My nephew is drawing it again."),
        keeps(SIDES, "I saw the comet. But why are the sides shorter? They were never in the way."),
      ],
      glad: "It has two tails! And everybody asks who does my hair. It goes down like a comet, they say.",
    },
  ],
  goal: { slope: [3.6, 0.8] },
  think: "Long on the left, short on the right, and no step between them. That is one line, but not a level one.",
};
const olsen2: Customer = {
  name: "Mr. Olsen",
  look: olsen.look,
  hair: dry({ fringe: 3.6, left: 2.3, right: 2.3 }),
  way: { fringe: "right" },
  says: "As always, please.",
  things: [
    { icon: "bowler", name: "His hat", say: "A good hat." },
    olsen.things[1],
    { icon: "cake", name: "A cake", say: "Hm? Oh, that. It is far too big for one." },
  ],
  asks: [
    ["Weren't you here yesterday?", "Was I? Hm. Yes. So I was."],
    ["How is your wife?", "She is with our daughter. Until Sunday. It is very quiet at home. The clock is loud."],
    ["Shall we eat some of that cake?", "Well. If you have the time. I have brought two forks. By chance."],
  ],
  scenes: [
    {
      place: "home",
      when: "At home",
      day: {},
      wishes: [
        keeps(["fringe", "left", "right"], "Hm. It was as always when I came in. Now it isn't.", 0.3),
        parted("Hm. It was as always when I came in. Now it hangs in my face."),
        (_, __, all) =>
          all.asked < 2 ? "Hm. That was quick. Then I went home and ate the cake. The clock was very loud." : null,
      ],
      glad: "As always. Thank you. I'll come again tomorrow, if it has grown.",
    },
  ],
  goal: { ask: 2 },
  think: "Compare him with his photo. There is nothing to cut. So why has he come, with a cake for two?",
};
const mila: Customer = {
  name: "Mila",
  look: { skin: 0, hair: "#4a2c2a", coat: "#f2b632", lashes: true, freckles: true },
  hair: dry({ fringe: 3.8, left: 8.2, right: 8.2 }),
  says: "In three weeks I'm ten! Then I want to look like me again. Like in the photo.",
  things: [
    {
      icon: "photo",
      name: "A photo",
      say: "That's me, before I was ill.",
      photo: { hair: dry({ fringe: 2, left: 5, right: 5 }) },
    },
    {
      icon: "parcel",
      name: "A parcel",
      say: "It came in this, with the post! All of it. Somebody had two long plaits and gave them away.",
    },
    {
      icon: "paper",
      name: "An invitation",
      say: "You can come too! The lights go out for the candles.",
      paper: ["Mila is TEN!", "The party is", "in three weeks,", "in the evening."],
    },
  ],
  asks: [
    ["Does it grow?", "This one? No! It's a wig. My own is coming too, underneath. It is this long already: hardly."],
    ["May I make it wet?", "Yes, it's real hair. It just isn't mine. Well, now it is."],
  ],
  scenes: [
    {
      place: "party",
      when: "Three weeks later, at her party",
      day: {},
      wishes: [
        ends(
          SIDES,
          4.4,
          5.75,
          "It's a finger too short! Did you think it grows? It's a wig, silly.",
          "It is longer than in the photo. Grandpa asked who I am.",
        ),
        ends(
          ["fringe"],
          1.4,
          2.7,
          "The fringe is too short! Did you think it grows? It's a wig, silly.",
          "I can't see my candles!",
        ),
      ],
      glad: '"There she is," said Grandpa. And I blew them all out at once.',
    },
  ],
  goal: { fringe: 3, left: 6, right: 6 },
  think: "It came with the post. What comes in a parcel doesn't grow. So it has to be like the photo today already.",
};
const yusuf: Customer = {
  name: "Yusuf",
  look: { skin: 3, hair: "#2a2226", coat: "#5f86c9", moustache: true },
  hair: dry({ fringe: 1.7, left: 8, right: 8 }),
  says: "I make my brushes from my own hair. One long and two short ones, please! And at the end both sides the same.",
  things: [
    {
      icon: "paper",
      name: "His list",
      say: "I take the hair as it falls. I can't cut. That is why I paint.",
      paper: [
        "For my brushes, as it falls:",
        "1 long piece, 4 fingers",
        "2 short pieces, 2 fingers",
        "Both sides the same length!",
      ],
    },
    { icon: "brushes", name: "The old brushes", say: "They have painted eleven thousand clouds. Now they are tired." },
  ],
  asks: [
    ["Can't you cut a long one in two?", "Me? With scissors? Look at my moustache. No. As it falls!"],
    ["May I take it from the fringe?", "There isn't enough of it. The sides are long, take it there."],
  ],
  scenes: [
    {
      place: "studio",
      when: "In the afternoon, at his easel",
      day: {},
      wishes: [
        (_, fell) => {
          const all = [...cutsOf(fell, "left"), ...cutsOf(fell, "right")],
            long = all.filter((v) => v >= 3.4).length,
            short = all.filter((v) => v >= 1.2 && v <= 2.85).length;
          return long < 1
            ? "I have no long brush! How do I paint the sky without a long brush?"
            : short < 2
              ? long > 1
                ? "Two long ones? One long and two short, it says. And I can't cut them!"
                : "I need two short ones too, two fingers each. How do I paint the small clouds?"
              : null;
        },
        even("Three fine brushes. But one side is longer than the other. Now my head paints a slope."),
        ends(SIDES, 2.4, 99, "Three fine brushes. But that was more hair than I wanted to give.", ""),
        keeps(["fringe"], "Three fine brushes. But the fringe? I had nothing planned for that."),
      ],
      glad: "One for the sky and two for the clouds! And nobody sees where they came from.",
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
  think:
    "One side gives the long piece. The other side gives the two short ones, one after the other. How long are both sides then?",
};

/* ---------- more than one ---------- */
const TOMORROW: Thing = {
  icon: "paper",
  name: "From the school",
  say: "We always stand next to each other.",
  paper: ["The class photo", "TOMORROW at ten,", "indoors, in the gym.", "Please smile!"],
};
const mia: Customer = {
  name: "Mia",
  look: { skin: 0, hair: "#8a4b2a", coat: "#58a6d8", lashes: true, freckles: true },
  hair: dry({ fringe: 2.2, left: 6.8, right: 6.8 }),
  says: "We are best friends. In the class photo we want to look the same, Juna and I!",
  things: [
    TOMORROW,
    {
      icon: "bands",
      name: "Two bracelets",
      say: "One is hers. We made them the same, so that you can't tell them apart.",
    },
  ],
  asks: [
    ["Who shall look like whom?", "Hm. I like her sides. She likes my fringe."],
    ["Do you do everything together?", "Everything. Only maths she does alone."],
  ],
  scenes: [
    {
      place: "school",
      when: "The next morning, in the gym",
      day: {},
      both: true,
      wishes: [
        on(0, ends(SIDES, 2.8, 99, "Mia's sides are shorter than anybody wanted. Mum has already phoned.", "")),
        on(1, ends(SIDES, 2.8, 99, "Juna's sides are shorter than anybody wanted. Dry curls jump up to half!", "")),
        on(0, ends(["fringe"], 0.8, 9, "Where is Mia's fringe? That was the best thing about her.", "")),
        on(1, ends(["fringe"], 0.8, 9, "Where is Juna's fringe? Dry curls jump up to half!", "")),
        alike(["fringe"], '"Left: Mia. Right: Juna," said the photographer. The fringes aren\'t the same!'),
        alike(SIDES, '"Left: Mia. Right: Juna," said the photographer. The sides aren\'t the same!'),
      ],
      glad: '"Which of you is Mia?" said the photographer. "Both!" we said.',
    },
  ],
  goal: { left: 5.2, right: 5.2 },
  think: "Hair doesn't get longer. So for every part, whoever has less of it shows how long it will be for both.",
};
const juna: Customer = {
  name: "Juna",
  look: { skin: 3, hair: "#241a1c", coat: "#58a6d8", lashes: true },
  hair: curls({ fringe: 3.6, left: 4.2, right: 4.2 }),
  says: "The same as Mia, please. She'll be the same as me.",
  things: [TOMORROW, { icon: "bands", name: "Two bracelets", say: "This one is mine. Or this one." }],
  asks: [["What if it rains?", "In the gym? Then we have a new gym to pay for."]],
  scenes: [],
  goal: { fringe: 4.4 },
  think: "Her sides are the shorter ones, so they stay. Her fringe has to look like Mia's when it is dry.",
};
const ines: Customer = {
  name: "Captain Ines",
  look: { skin: 2, hair: "#3a2a2a", coat: "#23406b", lashes: true },
  hair: dry({ fringe: 1.5, left: 7.4, right: 7.4 }),
  says: "I take the ferry over and back again, and I have to see where I'm going. But leave me as much hair as you can!",
  things: [
    {
      icon: "photo",
      name: "A postcard",
      say: "Me, on the way out. On the way back I look the other way. The wind doesn't.",
      photo: { hair: dry({ fringe: 1.5, left: 7.4, right: 7.4 }), wind: 0.5 },
    },
    {
      icon: "paper",
      name: "Her timetable",
      say: "Every day of the year. The ferry is never late. The weather isn't, either.",
      paper: ["The ferry, tomorrow", "Out at 9: wind, dry.", "Back at 4: the same wind,", "and pouring rain."],
    },
    { icon: "fan", name: "Your fan", say: "It turns round and round. Tap it and see.", fan: true },
  ],
  asks: [
    ["Can I tie it back?", "I tried a ribbon. It is in Norway now."],
    ["Do both sides have to be the same?", "On a ship? Nothing is the same on both sides."],
  ],
  scenes: [
    {
      place: "ferry",
      when: "At nine, on the way out",
      day: { wind: 1 },
      wishes: [
        ends(
          ["left"],
          2.4,
          3.35,
          "I see everything. But on the side of the morning you could have left me more. It was dry!",
          "The wind blew it right into my eyes. We were in the harbour, and then we were in the fish shop.",
        ),
        keeps(["fringe"], "I see everything. But the fringe never did any harm."),
      ],
      glad: "Out of the harbour, past the buoy, and nobody got wet. Not yet.",
    },
    {
      place: "ferry",
      when: "At four, on the way back",
      day: { wind: -1, wet: true },
      wishes: [
        ends(
          ["right"],
          2.2,
          3.2,
          "I see everything. But that side could have been longer. I did ask!",
          "Now the wind comes from the other side, and wet hair is a finger longer. I've taken us to the wrong island.",
        ),
      ],
      glad: "Home, on time, in the rain, and with more hair than the last captain.",
    },
  ],
  goal: { left: 3.8, right: 2.8 },
  think:
    "On the way out the wind blows one side into her face, and it is dry. On the way back it is the other side, and that one is wet.",
};
const BROTHER: Look = { skin: 1, hair: "#b5622c", coat: "#4f9a57", freckles: true };
const CAKE: Thing = {
  icon: "glasses",
  name: "Grandma's glasses",
  say: "They are very old. She only sees that hair is different when it is three fingers or more.",
};
const max: Customer = {
  name: "Max",
  look: BROTHER,
  hair: dry({ fringe: 1.8, left: 6.2, right: 6.2 }),
  says: "Grandma always mixes us up, and then Ole gets my cake. Make us different! But I'm the long one.",
  things: [
    CAKE,
    { icon: "ball", name: "A football", say: "I'm in goal. Ole isn't. He just stands there and says poems." },
  ],
  asks: [
    ["Why do you want to be the long one?", "Because Ole wants to be the long one."],
    ["Would short be so bad?", "Hm. In goal it would be quite good. Don't tell Ole."],
  ],
  scenes: [
    {
      place: "home",
      when: "On Sunday, at Grandma's",
      day: {},
      both: true,
      wishes: [
        on(0, ends(SIDES, 1, 99, "Max has no hair left! Grandma gave him a hat instead of cake.", "")),
        differ(SIDES, 3, '"One for Max," said Grandma, and gave it to Ole. "And one for Max." To Ole.'),
      ],
      glad: '"One for Max, one for Ole," said Grandma. "You look so different! I never noticed."',
    },
  ],
  goal: { left: 3.3, right: 3.3 },
  think: "Both want to be the long one. Ask both why. One of them has a reason.",
};
const ole: Customer = {
  name: "Ole",
  look: { ...BROTHER, coat: "#c2a03a" },
  hair: dry({ fringe: 1.8, left: 6.4, right: 6.4 }),
  says: "Make us different, yes! But I'm the long one. Max can be the short one.",
  things: [
    CAKE,
    {
      icon: "paper",
      name: "Something to learn",
      say: "Act three is where I turn round. Then they all scream.",
      paper: ["OLE is the elf.", "Nobody may see his ears", "before act three!"],
    },
  ],
  asks: [
    [
      "Why do you want to be the long one?",
      "I'm the elf! And my ears are quite normal. If they see them they know it.",
    ],
    ["When is the play?", "Tonight! And on Sunday we go to Grandma."],
  ],
  scenes: [
    {
      place: "stage",
      when: "Tonight, in act one",
      day: {},
      wishes: [
        (h) =>
          h.way.left === "back" || h.way.right === "back" || SIDES.some((z) => of(h, z).some((l) => l.long < 5.2))
            ? '"That elf has ears like me!" a boy shouted, in act one.'
            : null,
      ],
      glad: "Nobody knew before act three. Then they all screamed.",
    },
  ],
  goal: {},
  think: "He needs his hair tonight. So he isn't the one who gets shorter.",
};
const solveig: Customer = {
  name: "Solveig",
  look: { skin: 0, hair: "#c98a3c", coat: "#d9483d", lashes: true, freckles: true },
  hair: curls({ fringe: 2.4, left: 5, right: 5 }),
  says: "Nine weeks on the ice, counting seals, and no barber anywhere! It has to be right for all of them.",
  things: [
    {
      icon: "paper",
      name: "Rules for the ice",
      say: "The last page is about bears. I skipped it.",
      paper: [
        "On the ice",
        "First day: 40 below zero.",
        "Cover your ears!",
        "Hood: it only shuts if no",
        "hair is longer than 4½.",
      ],
    },
    {
      icon: "calendar",
      name: "A calendar",
      say: "Nine weeks. Three of these, that's what the barber before you said. Three of what?",
    },
    {
      icon: "seal",
      name: "A seal",
      say: "A wooden one, for practice. One. You see, it works. But I need my eyes for it.",
    },
  ],
  asks: [
    [
      "How fast does it grow?",
      "A finger in three weeks, like everybody's. A long one. But I only ever see half of it, with these curls.",
    ],
    ["Does it get wet there?", "Wet? It is all ice. The driest place in the world."],
  ],
  scenes: [
    {
      place: "ice",
      when: "The first day",
      day: {},
      wishes: [
        ends(
          SIDES,
          2.35,
          99,
          "40 below zero, and my ears are outside! I count with one hand and hold my ears with the other.",
          "",
        ),
        ends(["fringe"], 0.3, 9, "My forehead is blue. Really blue.", ""),
      ],
      glad: "Warm ears! Two hundred and six seals, and one that was a stone.",
    },
    {
      place: "ice",
      when: "Nine weeks later, the last day",
      day: { grown: 3 },
      wishes: [
        eyes("It has grown into my eyes. Seven thousand seals. Or one, very often."),
        ends(SIDES, 0, 4.62, "", "Nine weeks! The hood doesn't shut any more, and there is snow in it."),
      ],
      glad: "Nine thousand, four hundred and twelve seals. I know them all by name.",
    },
  ],
  goal: { fringe: 1.8, left: 5.5, right: 5.5 },
  think:
    "It grows three fingers in nine weeks. Wet, that's three fingers longer. But dry curls show only half of that, so one and a half.",
};
const ROLES: Thing = {
  icon: "paper",
  name: "The programme",
  say: "Three parts in six weeks. I come to you twice. For the witch there is no time.",
  paper: [
    "TONIGHT: the prince.",
    "His hair ends at the chin.",
    "IN 3 WEEKS: the monk.",
    "Ears free, eyes free.",
    "IN 6 WEEKS: the witch.",
    "Very long hair, 7 fingers!",
    "Nobody sees her eyes.",
  ],
};
const FILIPPA: Look = { skin: 1, hair: "#30202c", coat: "#8a4fae", lashes: true };
const filippa: Customer = {
  name: "Filippa",
  look: FILIPPA,
  hair: dry({ fringe: 2.2, left: 9, right: 9 }),
  says: "Tonight I'm the prince! His hair ends at the chin. And look at the programme before you start, please.",
  things: [ROLES, { icon: "crown", name: "A crown", say: "Paper. But the king and I are the only ones who know." }],
  asks: [
    ["Where does a chin begin?", "At five, I'd say, and it ends at six. The first row isn't that exact."],
    ["Is there no wig for the witch?", "There was one. The goat ate it."],
  ],
  scenes: [
    {
      place: "stage",
      when: "Tonight: the prince",
      day: {},
      wishes: [
        ends(
          SIDES,
          4.4,
          6.55,
          '"Is that the prince or the baby?" somebody asked. It should end at the chin.',
          '"What a lovely princess!" somebody said. It should end at the chin.',
        ),
        eyes("The prince fell off his horse. He couldn't see it."),
      ],
      glad: "They threw flowers at the prince. And one shoe.",
    },
  ],
  goal: { left: 6.8, right: 6.8 },
  think: "It may be anywhere at her chin tonight. But in six weeks it has to be very long. So how much do you leave?",
};
const filippa2: Customer = {
  name: "Filippa",
  look: FILIPPA,
  hair: filippa.hair,
  says: "Three weeks! It is all still from you, only longer. Tonight I'm the monk. Then we travel, and I can't come again.",
  things: [
    ROLES,
    { icon: "candle", name: "A candle", say: "The monk carries it. I burnt the prince with it, by mistake." },
  ],
  asks: [
    ["Does the monk have short hair?", "It only says ears free. He could have it anywhere."],
    ["What does the witch look like?", "Nobody knows! All one sees is hair. Down to here, and over the eyes."],
  ],
  scenes: [
    {
      place: "church",
      when: "Tonight: the monk",
      day: {},
      wishes: [
        ears('"Brother, can you hear me?" said the abbot. Ears free, it says.'),
        eyes('"Brother, can you see me?" said the abbot. Eyes free, it says.'),
      ],
      glad: "I carried the candle through the whole church, and nothing burnt.",
    },
    {
      place: "stage",
      when: "Three weeks later: the witch",
      day: { grown: 1 },
      wishes: [
        ends(
          SIDES,
          6.7,
          99,
          "\"That's no witch, that's the monk!\" they shouted. It should be 7 fingers long. What is off is off.",
          "",
        ),
        (h) =>
          eyeShut(h, -1) && eyeShut(h, 1)
            ? null
            : '"I know those eyes, that\'s the prince!" somebody shouted. The fringe was too short.',
      ],
      glad: "They were so afraid that they forgot to clap. Then they clapped until the goat came.",
    },
  ],
  goal: { fringe: 3.25, comb: { left: "back", right: "back" } },
  think:
    "Ears can be free without scissors. And the fringe: out of her eyes tonight, and in front of them a finger later.",
};
const DAD: Look = { skin: 1, hair: "#8d8792", coat: "#4a5a3c", old: true },
  MUM: Look = { skin: 1, hair: "#b9b3c4", coat: "#a8456a", old: true, lashes: true },
  TABLE: Thing = {
    icon: "paper",
    name: "A card",
    say: "The same table. They have kept it.",
    paper: ["Thirty years!", "TONIGHT at eight.", "A table for two,", "by the window."],
  };
const dad: Customer = {
  name: "Your father",
  look: DAD,
  hair: { ...dry({ fringe: 3.6, left: 5, right: 5 }), beard: 5.8 },
  says: "I never asked anybody anything. Now I'm asking you. Make me look like on our wedding day! Don't tell your mother.",
  things: [
    TABLE,
    {
      icon: "photo",
      name: "In his pocket",
      say: "Of me? No, I don't have one of me. That's her. That's all I ever needed.",
      photo: { look: { ...MUM, hair: "#7a3a24", old: false }, hair: curls({ fringe: 1.5, left: 3.4, right: 3.4 }) },
    },
  ],
  asks: [
    ["What did you look like?", "How should I know? I was looking at her."],
    ["Who would know?", "Your mother. But I can't ask her, can I?"],
    ["Why did you never ask anybody?", "They told me anyway. You only have to be slow enough."],
  ],
  scenes: [
    {
      place: "party",
      when: "Tonight at eight, by the window",
      day: {},
      both: true,
      wishes: [
        on(
          0,
          ends(
            ["beard"],
            0.6,
            2.1,
            '"You had a beard," said your mother. "A small one. Where is it?"',
            '"Are you in there?" said your mother. The beard was much shorter then.',
          ),
        ),
        on(
          0,
          ends(
            SIDES,
            1.4,
            3,
            '"Were your ears always so big?" said your mother. "I remember more hair."',
            '"I could see your ears then," said your mother.',
          ),
        ),
        on(0, parted('"It lay to one side," said your mother. "Such a nice wave."')),
        on(
          1,
          ends(
            ["fringe"],
            0.8,
            2.3,
            '"You had curls on your forehead," said your father.',
            '"I could see your eyes then," said your father. "All day."',
          ),
        ),
        on(
          1,
          ends(
            SIDES,
            2.6,
            4.2,
            '"It was longer," said your father. "It jumps up when it dries. I remember that."',
            '"It was shorter," said your father. "I know the picture by heart."',
          ),
        ),
      ],
      glad: 'They looked at each other and said nothing at all. Then both said: "Who told you?"',
    },
  ],
  goal: { left: 3.2, right: 3.2, beard: 2.3, comb: { fringe: "left" } },
  think: "He only has a picture of her. Who has one of him? She is waiting on the bench.",
};
const mum: Customer = {
  name: "Your mother",
  look: MUM,
  hair: curls({ fringe: 3.2, left: 5.4, right: 5.4 }),
  says: "Tonight I want to look like on our wedding day. Don't tell your father! I've only got a picture of him.",
  things: [
    TABLE,
    {
      icon: "photo",
      name: "In her purse",
      say: "Look at him. He combed that for an hour. He thinks I don't know.",
      photo: {
        look: { ...DAD, hair: "#4a3424", old: false },
        hair: { ...dry({ fringe: 3.6, left: 2.2, right: 2.2 }), beard: 2.3 },
        way: { fringe: "left" },
      },
    },
  ],
  asks: [
    ["What did you look like?", "Young! Ask your father. No, don't."],
    ["He says he never asks.", "He asked once. It was raining, and I said yes."],
  ],
  scenes: [],
  goal: { fringe: 3, left: 6.8, right: 6.8 },
  think: "She only has a picture of him. He has the one of her, in his pocket.",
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
