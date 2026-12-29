// Who sits down, what they say, what they don't say, and the day it is for.
import {
  ears,
  ends,
  even,
  eyeShut,
  eyes,
  keeps,
  of,
  parted,
  pieces,
  seen,
  type Day,
  type Goal,
  type Grown,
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
  | "feast";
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
}
export interface Thing {
  icon: string;
  name: string;
  /** What they say when you look at it. */
  say: string;
  /** A picture of somebody: the hair as one sees it, in fingers. */
  photo?: { look?: Look; hair: Grown; way?: Partial<Record<Zone, Way>>; hat?: boolean; stone?: boolean; wind?: number };
  /** Something to read. */
  paper?: string[];
}
export interface Customer {
  name: string;
  look: Look;
  hair: Grown;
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
}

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
  says: "When I come on, everybody must see my eyes. In the second act nobody may know me. And I can't go to the barber in between!",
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
  ],
  asks: [
    ["All of it? Are you sure?", "Yes! No. Wait. Is it that time of the year again?"],
    ["Can you take the tie off?", "This tie? Never. My wife gave it to me."],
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
];
export const levels: Level[] = chapters.flatMap((c) => c.levels);
/** Three stars while the tea is hot, two while it is warm. A hint costs one. */
export const starsFor = (spent: number, tea: number, hints: number) =>
  Math.max(1, (spent <= tea ? 3 : spent <= tea + 3 ? 2 : 1) - (hints ? 1 : 0));
