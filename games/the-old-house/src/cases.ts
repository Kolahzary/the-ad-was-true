// The house on the hill, room by room: what there is to see, what they say, and what really happened.
import type { Case, Kept, Who } from "./logic.ts";
export const NAME: Record<Who, string> = {
  mina: "Grandma Mina",
  barn: "Barnaby",
  cora: "Coralie",
  linus: "Linus",
  pip: "Pip",
  tilda: "Tilda",
};
export const ABOUT: Record<Who, string> = {
  mina: "It's her house. She thinks she has begun to forget things.",
  barn: "Mina's son. Cooks, sings and is very tall.",
  cora: "Barnaby's wife. Plays the piano, and everything else too.",
  linus: "Mina's nephew. Collects clocks and loses pencils.",
  pip: "Nine years old, and always where nobody looks.",
  tilda: "Mina's best friend. Knits, and hears more than she says.",
};
/** When somebody has nothing to say about a thing. */
export const NOTHING: Record<Who, string[]> = {
  mina: ["I don't remember anything about that. That's just it.", "Oh, is that ours? How nice."],
  barn: ["Can you eat it? No? Then I don't know it.", "Not my department. Ask me about soup."],
  cora: ["Darling, I'm an artist. I don't look at such things.", "No idea. But what a lovely colour!"],
  linus: ["Interesting. But I can't tell you anything about it.", "Hm. Hm! No."],
  pip: ["Wasn't me. This time.", "Can I have it?"],
  tilda: ["I haven't got my good glasses on, dear.", "Don't ask me. I'm counting stitches."],
};
const who = (...l: Who[]) => ({ id: "who", options: l.map((id) => ({ id, name: NAME[id] })) });
export const LETTER =
  "Dear detective, things disappear in our house, and Grandma believes that she is losing her head. At six a taxi comes to take her away for good. Please find out what is really going on here. Quickly!";
export const CASES: Case[] = [
  {
    id: "a1",
    room: "kitchen",
    title: "Half a cake",
    intro:
      "Last night Grandma baked a nut cake. This morning there is only half of it. She thinks she has forgotten how to bake whole ones.",
    line: "{who} cut the cake with {how}.",
    gaps: [
      { id: "who", options: [...who("pip", "barn", "tilda").options, { id: "cat", name: "Button, the cat" }] },
      {
        id: "how",
        options: [
          { id: "spoon", name: "a spoon" },
          { id: "teeth", name: "their teeth" },
          { id: "knife", name: "the big knife" },
        ],
      },
    ],
    answer: { who: "barn", how: "knife" },
    things: [
      {
        id: "cake",
        name: "Half a cake",
        x: 214,
        y: 150,
        look: "Half a nut cake. One cut, as straight as a ruler, and not a crumb beside it.",
        no: [{ how: ["spoon", "teeth"] }],
        why: "The cut is as straight as a ruler. No spoon and no teeth can do that.",
      },
      {
        id: "knife",
        name: "The big knife",
        x: 118,
        y: 44,
        look: "It hangs on the top hook, right under the ceiling, and it's still wet. No chair and no ladder anywhere.",
        no: [{ who: ["pip", "tilda", "cat"], how: ["knife"] }],
        why: "The big knife hangs right under the ceiling, and there is no chair. Only somebody tall gets it down.",
      },
      {
        id: "ring",
        name: "A round spot",
        x: 290,
        y: 134,
        look: "A clean round spot in the flour. The big tray always stands here.",
      },
      {
        id: "bowl",
        name: "The cat's bowl",
        x: 134,
        y: 262,
        look: "Full to the top. Button only eats fish, and only when somebody is watching.",
        no: [{ who: ["cat"] }],
        why: "Button only eats fish. The bowl is full, and so is the cat.",
      },
    ],
    people: [
      {
        who: "barn",
        x: 66,
        says: [
          { text: "Poor cake! I was in bed early, and I sleep like a stone." },
          {
            text: "The big knife? I haven't touched it for days.",
            lie: "knife",
            then: "Still wet? Oh. Well. I like my knives clean. And, hm, wet.",
          },
        ],
      },
      {
        who: "pip",
        x: 196,
        says: [
          { text: "If it had been me, there wouldn't be half a cake left." },
          { text: "I can't even reach the second shelf!" },
        ],
      },
      {
        who: "tilda",
        x: 300,
        says: [
          { text: "One nut, and I swell up like a balloon." },
          { text: "I heard steps on the stairs at night. Heavy ones, and slow, like somebody with a tray." },
        ],
      },
    ],
    asks: {
      "ring>barn": "The tray? It's upstairs. I mean, it's away. Is that the time?",
      "ring>pip": "The big tray? It's bigger than me!",
      "cake>pip": "Can I have the other half?",
      "cake>tilda": "Take it away, dear. I'm swelling already.",
      "bowl>pip": "Button is too posh for cake.",
    },
    end: [
      "Barnaby did it. He cut the cake and carried one half upstairs, on the big tray. He hasn't eaten a crumb of it!",
      "“There was a note under my door,” he whispers. “Somebody up there loves nut cake more than anything. I'm the only one who knows. Please don't tell the others!”",
    ],
    keep: {
      id: "plate",
      name: "The empty plate",
      look: "Barnaby's plate came back from the attic, licked clean. Whoever is up there loves nut cake.",
      no: [{ who: ["bruno"] }],
      why: "Whoever is up there loves nut cake. Bruno's nose turns red from a single nut.",
    },
  },
  {
    id: "a2",
    room: "hall",
    title: "The clock stands still",
    intro:
      "The tall clock has ticked for ninety years. Since last night it's silent. Grandma thinks she has forgotten to wind it up.",
    line: "At ten past ten, {who} {how}.",
    gaps: [
      who("cora", "barn", "linus", "pip"),
      {
        id: "how",
        options: [
          { id: "key", name: "hid the winding key" },
          { id: "wheel", name: "took out a little wheel" },
          { id: "stick", name: "jammed the pendulum" },
        ],
      },
    ],
    answer: { who: "linus", how: "wheel" },
    things: [
      {
        id: "clock",
        name: "The tall clock",
        x: 180,
        y: 122,
        look: "It stopped at ten past ten last night. The little door is open. The pendulum swings nicely when you push it.",
        no: [{ how: ["stick"] }],
        why: "The pendulum still swings nicely. Nobody has jammed it.",
      },
      {
        id: "gears",
        in: "clock",
        name: "The wheels of the clock",
        x: 232,
        y: 92,
        look: "Between the big wheels there is a gap, as small as a button. One little wheel is missing.",
        no: [{ how: ["key", "stick"] }],
        why: "There is a gap between the wheels: a little wheel is missing. That's why the clock stands still.",
      },
      {
        id: "windkey",
        name: "The winding key",
        x: 290,
        y: 74,
        look: "It hangs on its nail, as it has for ninety years.",
        no: [{ how: ["key"] }],
        why: "The winding key hangs on its nail. Nobody has hidden it.",
      },
      {
        id: "screw",
        name: "A tiny screw",
        x: 118,
        y: 262,
        look: "It lies on the floor, as small as a grain of rice. Only fine fingers can turn that out.",
        no: [{ who: ["barn"], how: ["wheel"] }],
        why: "The screw is as small as a grain of rice. Barnaby can't even close his buttons with his fingers.",
      },
      {
        id: "pad",
        name: "A notepad",
        x: 114,
        y: 152,
        look: "Linus's handwriting: “Ten o'clock. The hall is empty. Good.”",
      },
      {
        id: "stand",
        name: "The umbrella stand",
        x: 337,
        y: 204,
        look: "Three walking sticks. The big striped umbrella isn't there. Strange, it hasn't rained for weeks.",
      },
    ],
    people: [
      {
        who: "linus",
        x: 60,
        says: [
          { text: "Nobody loves that clock more than I do." },
          {
            text: "I went to bed at nine, and I didn't get up again.",
            lie: "pad",
            then: "My notepad! Well. Perhaps I was in the hall for a moment. To say good night to the clock.",
          },
        ],
      },
      {
        who: "cora",
        x: 186,
        says: [
          {
            text: "Pip was afraid of noises. I sat at Pip's bed from nine to eleven, holding hands.",
            no: [{ who: ["cora", "pip"] }],
            why: "At ten past ten, Coralie was sitting at Pip's bed. So neither of them was in the hall.",
          },
          { text: "My Barnaby can't even close his own buttons, with those fingers." },
        ],
      },
      {
        who: "pip",
        x: 290,
        says: [
          { text: "At night somebody walks over my ceiling. Really!" },
          { text: "And above my ceiling there's only the attic." },
        ],
      },
    ],
    asks: {
      "screw>linus": "My little screwdriver is in my pocket. I mean: which screwdriver?",
      "gears>linus": "A gap? Where? Oh, there. Well, well. Terrible.",
      "stand>pip": "The striped umbrella? It's as big as a tent. Now it's gone.",
      "stand>cora": "Oh no, not the umbrella as well!",
      "clock>cora": "It's so quiet that I can hear my own hat.",
    },
    end: [
      "Linus did it, with his smallest screwdriver. “It hurt me more than the clock,” he says.",
      "“But there was a note in my slipper, and it was so polite! In letters as small as ants. And below it said: Over eighty, and still no glasses! Nobody else knows about it, so please keep it to yourself.”",
    ],
    keep: {
      id: "note",
      name: "The note to Linus",
      look: "Letters as small as ants, and below: “Over eighty, and still no glasses!” So whoever is up there has very good eyes.",
      no: [{ who: ["hugo"] }],
      why: "Whoever is up there writes letters as small as ants, without glasses. Hugo couldn't even find his glasses without his glasses.",
    },
  },
  {
    id: "a3",
    room: "music",
    title: "The silent note",
    intro: "When Grandma plays her waltz, one note doesn't sound any more. She thinks it's her ears.",
    line: "{who} took the string out of the piano {how}.",
    gaps: [
      who("linus", "tilda", "cora", "pip"),
      {
        id: "how",
        options: [
          { id: "before", name: "before supper" },
          { id: "during", name: "during supper" },
          { id: "after", name: "after supper" },
        ],
      },
    ],
    answer: { who: "cora", how: "after" },
    things: [
      {
        id: "piano",
        name: "The piano",
        x: 110,
        y: 148,
        look: "The lid is open. Where the string for the high A should be, there's only air. Taken out very neatly.",
      },
      {
        id: "book",
        in: "piano",
        name: "The practice book",
        x: 150,
        y: 88,
        look: "Coralie's writing: “Yesterday, until six o'clock: the waltz, with Pip. Every note was there!” Supper is at six.",
        no: [{ how: ["before"] }],
        why: "At six o'clock, just before supper, every note was still there. The practice book says so.",
      },
      {
        id: "ticket",
        name: "A car park ticket",
        x: 248,
        y: 258,
        look: "From the village: yesterday, from seven to eleven in the evening. On the back it says: “Linus, dentist.”",
        no: [{ who: ["linus"], how: ["after"] }],
        why: "After supper Linus was in the village until eleven, at the dentist's.",
      },
      {
        id: "pliers",
        name: "The flower pot",
        x: 256,
        y: 132,
        look: "A fern, and next to it a pair of pliers. They haven't got any roots.",
      },
    ],
    people: [
      {
        who: "cora",
        x: 56,
        says: [
          {
            text: "The piano? I haven't opened it for a week.",
            lie: "book",
            then: "Yesterday? Oh, THAT yesterday! Yes, it was in perfect health then. Poor thing.",
          },
          { text: "Supper was wonderful. I sang the whole time." },
        ],
      },
      {
        who: "tilda",
        x: 190,
        says: [
          {
            text: "At supper we all sat at the table, from six to seven. Nobody got up. Nobody could, Coralie was singing.",
            no: [{ how: ["during"] }],
            why: "During supper everybody sat at the table, and nobody got up.",
          },
          {
            text: "Then Pip and I played cards, until we both fell asleep in the armchair.",
            no: [{ who: ["tilda", "pip"], how: ["after"] }],
            why: "After supper Tilda and Pip played cards, until both of them fell asleep in the armchair.",
          },
        ],
      },
      {
        who: "linus",
        x: 314,
        says: [
          { text: "My tooth! I can't think of strings today." },
          { text: "But at night somebody whistles. The waltz, quite perfectly. It comes through the ceiling." },
        ],
      },
    ],
    asks: {
      "pliers>cora": "The fern is mine. The pliers are, let me think, for the fern.",
      "pliers>tilda": "Coralie waters them every morning. I haven't said anything.",
      "ticket>linus": "Four hours! And then it was the wrong tooth.",
      "piano>linus": "The high A! Poor waltz. It needs that one all the time.",
      "piano>tilda": "I don't play, dear. I only fall asleep to it.",
    },
    end: [
      "It was Coralie, with the pliers from the flower pot, while the others played cards or sat at the dentist's.",
      "“Somebody up there whistled the waltz so beautifully that I had to cry,” she says. “Every note was right! And then a note came through the crack, asking for a single string. How could I say no? But sh! I'm the only one who knows.”",
    ],
    keep: {
      id: "waltz",
      name: "The waltz",
      look: "Whoever is up there whistles it from beginning to end, and every note is right.",
      no: [{ who: ["greta"] }],
      why: "Whoever is up there whistles the waltz without a wrong note. Greta never got one right.",
    },
  },
  {
    id: "a4",
    room: "garden",
    title: "The washing line",
    intro:
      "The sheets lie on the grass, and the washing line is gone. Grandma thinks she has hung up her washing on nothing at all.",
    line: "{who} took the washing line, and now it's {how}.",
    gaps: [
      who("mina", "pip", "linus", "barn"),
      {
        id: "how",
        options: [
          { id: "well", name: "down in the well" },
          { id: "tree", name: "up in the apple tree" },
          { id: "pond", name: "in the pond" },
        ],
      },
    ],
    answer: { who: "pip", how: "tree" },
    things: [
      {
        id: "sheets",
        name: "The sheets",
        x: 218,
        y: 196,
        look: "Still wet, but folded, and with a daisy on top. Whoever took the line was sorry about it.",
      },
      {
        id: "prints",
        name: "Boot prints",
        x: 128,
        y: 252,
        look: "Small ones, with a star in every step. Beside them, Linus's and Barnaby's shoes would look like boats.",
        no: [{ who: ["linus", "barn"] }],
        why: "The boot prints are small. Next to them, Barnaby's and Linus's shoes would look like boats.",
      },
      {
        id: "well",
        name: "The well",
        x: 312,
        y: 128,
        look: "A heavy lid, and a cobweb right across it. Nobody has opened it for weeks.",
        no: [{ how: ["well"] }],
        why: "There's a cobweb right across the lid of the well. Nobody has opened it for weeks.",
      },
      {
        id: "pond",
        name: "The pond",
        x: 322,
        y: 262,
        look: "Covered with duckweed from one end to the other, without a single hole.",
        no: [{ how: ["pond"] }],
        why: "The duckweed on the pond hasn't got a single hole. Nothing was thrown in there.",
      },
      {
        id: "tree",
        name: "The apple tree",
        x: 80,
        y: 88,
        look: "The moss is scraped off right up to the highest branch. Somebody has climbed up there.",
      },
    ],
    people: [
      {
        who: "pip",
        x: 178,
        says: [
          {
            text: "I've been in my room since breakfast. Reading. A very thick book.",
            lie: "prints",
            then: "Stars? Oh. THOSE stars. Well, there was one page about gardens.",
          },
          { text: "Lots of people have boots." },
        ],
      },
      {
        who: "mina",
        x: 44,
        says: [
          {
            text: "With this knee I can't even climb onto a chair.",
            no: [{ who: ["mina"], how: ["tree"] }],
            why: "Somebody climbed the apple tree. With her knee, Mina can't even climb onto a chair.",
          },
          { text: "First the cake, then the clock, and now this. At six the taxi comes, and that's that." },
        ],
      },
      {
        who: "barn",
        x: 266,
        says: [
          { text: "I was in the kitchen. Smell my hands: onions." },
          { text: "The trees and I have an agreement. I don't climb them, and they don't break." },
        ],
      },
    ],
    asks: {
      "tree>pip": "It's the best tree in the world. I mean, it looks like it. From below.",
      "tree>barn": "The top apples are gone. All of them. And not one has fallen down!",
      "sheets>mina": "I would have folded them the other way round. That wasn't me!",
      "sheets>pip": "The daisy is nice. Whoever it was is probably a good person.",
    },
    end: [
      "Pip did it. Up the tree with the line, and from the highest branch over to the little attic window!",
      "“There was a note in my boot,” says Pip. “And at night somebody walks over the line, high up in the air, just to pick an apple! Like on a street! I'm the only one who has seen it. Don't tell, or I'll get into trouble.”",
    ],
    keep: {
      id: "line",
      name: "The washing line",
      look: "It runs from the attic window to the apple tree. Whoever is up there walks over it at night, and isn't the least bit dizzy.",
      no: [{ who: ["edda"] }],
      why: "Whoever is up there walks over a rope, high up in the air. Edda got dizzy on a footstool.",
    },
  },
  {
    id: "a5",
    room: "nursery",
    title: "Six tin horses",
    intro: "Grandma's six tin horses are gone from the toy chest. She thinks she gave them away, and forgot to whom.",
    line: "{who} carried the horses away in {how}.",
    gaps: [
      who("cora", "pip", "linus", "tilda"),
      {
        id: "how",
        options: [
          { id: "bag", name: "the knitting bag" },
          { id: "hatbox", name: "the hat box" },
          { id: "toolbox", name: "the tool box" },
        ],
      },
    ],
    answer: { who: "tilda", how: "bag" },
    things: [
      {
        id: "chest",
        name: "The toy chest",
        x: 166,
        y: 174,
        look: "Six clean spots in the dust, each with four little hooves. On the lock hangs a thread of red wool.",
        no: [{ who: ["cora"] }],
        why: "On the chest hangs a thread of red wool. Coralie wears silk, and nothing but silk.",
      },
      {
        id: "cap",
        name: "Pip's red cap",
        x: 216,
        y: 82,
        look: "Red wool, but every stitch is there. The thread doesn't come from this one.",
        no: [{ who: ["pip"] }],
        why: "Pip's red cap is whole. The thread on the chest comes from somebody else.",
      },
      {
        id: "hatbox",
        name: "Coralie's hat box",
        x: 66,
        y: 60,
        look: "Full of hats, right up to the lid. Not even a mouse would fit in.",
        no: [{ how: ["hatbox"] }],
        why: "The hat box is full of hats, right up to the lid. No horse fits in there.",
      },
      {
        id: "toolbox",
        name: "The tool box",
        x: 306,
        y: 96,
        look: "The dust on it is as thick as a carpet. Nobody has opened it for years.",
        no: [{ how: ["toolbox"] }],
        why: "The dust on the tool box is as thick as a carpet. Nobody has opened it for years.",
      },
      {
        id: "wool",
        name: "A ball of red wool",
        x: 122,
        y: 260,
        look: "The thread runs out of the door, up the stairs to the attic, and all the way back again.",
      },
      {
        id: "sock",
        name: "A sock",
        x: 78,
        y: 142,
        look: "Nearly finished, and as long as your arm. Who has feet like that?",
      },
    ],
    people: [
      {
        who: "tilda",
        x: 42,
        says: [
          { text: "Horses? I only know about sheep, dear. Because of the wool." },
          {
            text: "I haven't left this chair since breakfast.",
            lie: "wool",
            then: "Up the stairs? What an adventurous ball of wool! It must have pulled me along.",
          },
        ],
      },
      {
        who: "cora",
        x: 248,
        says: [
          { text: "Wool scratches, darling. I wear silk, and nothing but silk." },
          { text: "Tilda knits day and night. And nobody ever gets anything!" },
        ],
      },
      {
        who: "pip",
        x: 318,
        says: [
          {
            text: "If Linus only sees wool, he sneezes for an hour. And he hasn't sneezed all day!",
            no: [{ who: ["linus"] }],
            why: "Linus sneezes for an hour when he only sees wool, and he hasn't sneezed all day.",
          },
          { text: "I'm too big for tin horses. Nearly." },
        ],
      },
    ],
    asks: {
      "sock>tilda": "That's for nobody. Nobody has very long feet.",
      "sock>pip": "I could sleep in that!",
      "sock>cora": "Somebody will have to be sewn to that sock.",
      "chest>tilda": "Red wool? There's a lot of that about at the moment.",
      "chest>pip": "They had names! The one with three legs is called Speedy.",
      "hatbox>cora": "Eleven hats. It's a very small collection.",
    },
    end: [
      "It was Tilda. The horses went up the stairs in the knitting bag, well hidden under the wool.",
      "“A note was pinned to my knitting,” she says. “And through the crack of the door I saw two feet. What feet! Somebody up there is as long as a ladder, with holes in both socks. So I'm knitting. But it's a secret, dear. Only I know it.”",
    ],
    keep: {
      id: "socks",
      name: "The long sock",
      look: "Tilda knits it for somebody who is as long as a ladder.",
      no: [{ who: ["dorian"] }],
      why: "Whoever is up there is as long as a ladder. Dorian fitted into his own hat box.",
    },
  },
  {
    id: "a6",
    room: "library",
    title: "The hole in the picture",
    intro:
      "The family picture shows a summer party, sixty years ago. Somebody has been cut out of it, and nobody ever talks about that.",
    line: "{who} cut somebody out of the picture {how}.",
    gaps: [
      who("tilda", "linus", "mina", "barn"),
      {
        id: "how",
        options: [
          { id: "night", name: "last night" },
          { id: "year", name: "last year" },
          { id: "long", name: "sixty years ago" },
        ],
      },
    ],
    answer: { who: "mina", how: "long" },
    things: [
      {
        id: "picture",
        name: "The family picture",
        x: 180,
        y: 78,
        look: "Young Mina in the garden, and next to her a hole in the shape of a person. The edge of the hole is as yellow as the old paper.",
        no: [{ how: ["night"] }],
        why: "The edge of the hole is as yellow as the old paper. That doesn't happen in one night.",
      },
      {
        id: "hand",
        in: "picture",
        name: "A hand",
        x: 262,
        y: 84,
        look: "A hand is left, on Mina's shoulder. It's a left hand, with ink on the fingers. It belongs to nobody.",
      },
      {
        id: "paper",
        in: "picture",
        name: "Behind the picture",
        x: 98,
        y: 84,
        look: "Somebody has stuck a newspaper over the hole from behind. The newspaper is sixty years old.",
        no: [{ how: ["night", "year"] }],
        why: "The hole was closed from behind with a newspaper. It's sixty years old, so the hole is as well.",
      },
      {
        id: "wedding",
        name: "A small photo",
        x: 326,
        y: 70,
        look: "“Tilda's first day in this house.” The date below it is fifty years old.",
        no: [{ who: ["tilda"], how: ["long"] }],
        why: "Sixty years ago Tilda wasn't here yet. She came to this house ten years later.",
      },
    ],
    people: [
      {
        who: "mina",
        x: 62,
        says: [
          {
            text: "There was nobody. I think a tree stood there.",
            lie: "hand",
            then: "Trees don't have hands, do they. No. It wasn't a tree.",
          },
          { text: "I forget so much lately. But some things I'd like to forget, and can't." },
        ],
      },
      {
        who: "linus",
        x: 186,
        says: [
          {
            text: "Sixty years ago? I'm forty-five. I wasn't even a plan.",
            no: [{ who: ["linus"], how: ["long"] }],
            why: "Sixty years ago Linus wasn't born yet.",
          },
          { text: "I once asked about it. Mina cooked three days of cabbage soup." },
        ],
      },
      {
        who: "barn",
        x: 304,
        says: [
          {
            text: "When I was a small boy, the hole was there already. I always thought it was a ghost.",
            no: [{ who: ["barn"] }],
            why: "The hole was there already when Barnaby was a small boy.",
          },
          { text: "Mum looks at the picture every evening. When she thinks that nobody sees it." },
        ],
      },
    ],
    asks: {
      "picture>mina": "It was a lovely party. Until it wasn't.",
      "paper>mina": "I read that newspaper sixty years ago. And then I took the glue.",
      "hand>linus": "Ink on the left hand. That's what happens when you write with the left one.",
      "hand>barn": "The hand of a ghost! I knew it!",
      "wedding>mina": "Tilda came for a weekend. That was fifty years ago.",
    },
    end: [
      "“So that I haven't forgotten,” says Mina quietly. “Yes, it was me. We were young, and we quarrelled about a broken toy, our mother's old merry-go-round. I said: I never want to see you again! And I took the scissors.”",
      "“The next morning the bed was empty. I've been sorry for sixty years.” She strokes the hand in the picture. “Always the left one. Always ink on it.”",
    ],
    keep: {
      id: "ink",
      name: "The left hand",
      look: "The hand in the picture is a left hand, full of ink. And the notes from the attic are smudged, as always happens when you write with the left hand.",
      no: [{ who: ["clara"] }],
      why: "The notes from the attic are smudged: written with the left hand. Clara did everything with her right one.",
    },
  },
  {
    id: "a7",
    room: "dining",
    title: "Twelve lights",
    intro: "Last night all twelve bulbs disappeared from the big lamp. Grandma thinks she has forgotten to buy any.",
    line: "{who} got into the dining room through {how}.",
    gaps: [
      { id: "who", options: [...who("barn", "linus", "cora").options, { id: "else", name: "Somebody else" }] },
      {
        id: "how",
        options: [
          { id: "door", name: "the door" },
          { id: "lift", name: "the food lift" },
          { id: "window", name: "the window" },
        ],
      },
    ],
    answer: { who: "else", how: "lift" },
    things: [
      {
        id: "lamp",
        name: "The big lamp",
        x: 180,
        y: 46,
        look: "Twelve empty sockets. The lamp hangs high, so it was somebody long, or somebody on the table.",
      },
      {
        id: "print",
        name: "The tablecloth",
        x: 126,
        y: 172,
        look: "In the middle there's the print of a sock. Knitted, and twice as long as Coralie's foot.",
        no: [{ who: ["cora"] }],
        why: "The print on the tablecloth is twice as long as Coralie's foot.",
      },
      {
        id: "web",
        name: "The window",
        x: 292,
        y: 82,
        look: "A cobweb hangs across the whole window, with a spider in the middle. She looks as if she had been sitting there all week.",
        no: [{ how: ["window"] }],
        why: "A cobweb hangs across the whole window. Nobody came in there.",
      },
      {
        id: "lift",
        name: "The food lift",
        x: 66,
        y: 98,
        look: "A little lift for soup and roasts. It goes from the kitchen right up to the attic. Somebody has just oiled the rope.",
      },
      { id: "receipt", name: "A receipt", x: 254, y: 258, look: "“Twelve bulbs, paid on Monday, by Mina.”" },
    ],
    people: [
      {
        who: "barn",
        x: 56,
        says: [
          {
            text: "I locked the door at ten and slept on the key. In the morning it was still locked.",
            no: [{ how: ["door"] }],
            why: "The door was locked all night, and Barnaby slept on the key.",
          },
          {
            text: "When I was ten I got stuck in the food lift. And since then I haven't become thinner.",
            no: [{ who: ["barn"], how: ["lift"] }],
            why: "Barnaby got stuck in the food lift when he was ten. Today he wouldn't even fit in with one leg.",
          },
        ],
      },
      {
        who: "mina",
        x: 190,
        says: [
          {
            text: "There are no bulbs because I forgot to buy them. I forget everything now.",
            lie: "receipt",
            then: "On Monday? By me? Then I did buy them! I haven't forgotten a thing!",
          },
          { text: "So who takes my bulbs? And my cake? And my line?" },
        ],
      },
      {
        who: "cora",
        x: 312,
        says: [
          {
            text: "Linus snored from ten to seven, without a break. I counted it. It was in four-four time.",
            no: [{ who: ["linus"] }],
            why: "Linus snored all night without a break. Coralie heard every bar.",
          },
          { text: "Tiny feet like mine don't get you onto a table, darling." },
        ],
      },
    ],
    asks: {
      "print>cora": "Red wool? How awful. Not mine!",
      "lift>barn": "The cook had to butter me to get me out.",
      "lift>mina": "It hasn't been used for years. And who would send soup to the attic?",
      "lamp>barn": "I can't even see my soup any more. That's cruel.",
      "web>cora": "Leave her, she's the only one here who works.",
    },
    end: [
      "It was none of them. Somebody else lives in this house! Somebody so thin that the food lift is wide enough, with a very long red sock on each foot.",
      "And now the others all look at the floor. “Well,” says Barnaby. “Well,” says Coralie. “It could be,” says Linus, “that I know something.” “What? You TOO?” says everybody.",
    ],
    keep: {
      id: "oil",
      name: "The food lift",
      look: "Whoever is up there fits into it. So it must be somebody very thin.",
      no: [{ who: ["fritz"] }],
      why: "Whoever is up there fits into the food lift. Fritz was as wide as a wardrobe.",
    },
  },
  {
    id: "a8",
    room: "attic",
    title: "Before the taxi comes",
    intro:
      "Half past five. They are all standing in front of the little attic door, and behind it somebody is humming. Who is it? What is being built in there? And for whom?",
    line: "In the attic {who} is building {how} for {whom}.",
    gaps: [
      {
        id: "who",
        options: [
          { id: "bruno", name: "Bruno", note: "The cook. Long and thin. From a single nut his nose turns red." },
          { id: "clara", name: "Clara", note: "Paints. Long, thin and brave. Does everything with her right hand." },
          { id: "dorian", name: "Dorian", note: "The magician. So small that he fits into his own hat box." },
          {
            id: "anton",
            name: "Anton",
            note: "Mina's brother. Long as a day without bread, and always up in some tree.",
          },
          { id: "edda", name: "Edda", note: "Long and thin, eats everything. Gets dizzy on a footstool." },
          { id: "fritz", name: "Fritz", note: "The gardener. Whistles like a bird, and is as wide as a wardrobe." },
          { id: "greta", name: "Greta", note: "Long, thin and merry. Whistles all day, and never one right note." },
          { id: "hugo", name: "Hugo", note: "The clockmaker. Can't find his glasses without his glasses." },
        ],
      },
      {
        id: "how",
        options: [
          { id: "radio", name: "a radio" },
          { id: "plane", name: "a flying machine" },
          { id: "round", name: "a merry-go-round" },
          { id: "clock", name: "a clock" },
        ],
      },
      {
        id: "whom",
        options: [
          { id: "pip", name: "Pip" },
          { id: "mina", name: "Mina" },
          { id: "museum", name: "the museum" },
        ],
      },
    ],
    answer: { who: "anton", how: "round", whom: "mina" },
    things: [
      {
        id: "guests",
        name: "The old guest book",
        x: 56,
        y: 122,
        look: "The summer sixty years ago. Eight people lived here then: Anton, Bruno, Clara, Dorian, Edda, Fritz, Greta and Hugo. Something is written about each of them.",
      },
      {
        id: "keyhole",
        name: "The keyhole",
        x: 190,
        y: 92,
        look: "Little lights go round and round in there, and always come back again. Above them is something with stripes.",
        no: [{ how: ["plane", "radio"] }],
        why: "Through the keyhole you can see it go round and round. It isn't going to fly away, and a radio doesn't do that either.",
      },
      {
        id: "list",
        name: "A list under the door",
        x: 186,
        y: 168,
        look: "“Wheel, string, line, six horses, twelve lights, umbrella: all there! Must be ready tomorrow, for the big 80.”",
        no: [{ how: ["radio", "clock"] }, { whom: ["pip", "museum"] }],
        why: "The list says: six horses, and “ready tomorrow, for the big 80”. Nobody puts horses into a clock. And Pip isn't 80.",
      },
      {
        id: "calendar",
        name: "The calendar",
        x: 306,
        y: 82,
        look: "Tomorrow has a heart around it. “Mina is 80!”",
        no: [{ whom: ["pip", "museum"] }],
        why: "The list says “for the big 80”, and tomorrow Mina is 80.",
      },
    ],
    people: [
      { who: "barn", x: 34, says: [{ text: "I'm the only one who knew about it." }] },
      { who: "cora", x: 92, says: [{ text: "Nonsense, darling. I'm the only one who knew." }] },
      { who: "linus", x: 150, says: [{ text: "Excuse me, but I was the only one." }] },
      { who: "tilda", x: 208, says: [{ text: "You all talk far too loudly. I was the only one." }] },
      { who: "pip", x: 264, says: [{ text: "I knew it best. I've seen everything!" }] },
      { who: "mina", x: 324, says: [{ text: "That humming. That's our waltz. Nobody else knows it, only…" }] },
    ],
    asks: {
      "plate>mina": "Nut cake. There was somebody who once ate a whole one. Alone.",
      "line>mina": "Over a rope! Who does a thing like that? I used to know somebody.",
      "ink>mina": "Always ink. Even on the butter.",
      "guests>mina": "That summer the house was full. One of them never came back for breakfast.",
      "list>barn": "So that's what the umbrella was for!",
      "keyhole>pip": "Let me see! Let me see!",
      "calendar>mina": "Eighty. I didn't want a party. What for?",
    },
    end: [
      "The little door opens. A very long, very thin old man comes out, with ink on his left hand. “Hello, Mina,” says Anton. “Sixty years ago I broke our merry-go-round. I've come to bring it back. I didn't want to knock before it was ready.”",
      "Six tin horses trot under a striped umbrella, twelve lights shine, and the waltz has all its notes. “I haven't forgotten a thing!” cries Mina. “You have all been stealing like magpies!” Then she hugs them, one after the other, and Anton longest of all.",
      "At six the taxi hoots. The driver gets nut cake, the other half, and drives away alone. And the letter that brought you here? On the back there is a boot print, with a star in it.",
    ],
  },
];
/** What the seven rooms before bring along to the attic. */
export const KEPT: Kept[] = CASES.flatMap((c) => (c.keep ? [c.keep] : []));
/** The last case has all of it on the table from the beginning. */
const last = CASES[CASES.length - 1];
last.things.push(...KEPT.map((k) => ({ ...k, x: -99, y: -99 })));
