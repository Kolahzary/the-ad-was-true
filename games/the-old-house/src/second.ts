// The second letter: this time nothing disappears. Every morning something is there that nobody has brought.
import type { Case, Who } from "./logic.ts";
import { NAME } from "./names.ts";
const some = (...l: Who[]) => l.map((id) => ({ id, name: NAME[id] })),
  who = (...l: Who[]) => ({ id: "who", options: some(...l) });
export const LETTER2 =
  "Dear detective, please come again! This time nothing disappears. This time too much is there: every morning something turns up, old, wrapped in newspaper, and nobody has brought it. Now they all look at Uncle Anton. He has packed his suitcase, and at six the bus goes. I've told everybody not to tidy up. Quickly!";
export const SECOND: Case[] = [
  {
    id: "b1",
    room: "bath",
    title: "A guest in the bath",
    intro: "Since last night a snowman has been sitting in the bathtub. He looks very pleased. Nobody has invited him.",
    line: "{who} built the snowman {how}.",
    gaps: [
      who("pip", "barn", "cora", "linus"),
      {
        id: "how",
        options: [
          { id: "supper", name: "before supper" },
          { id: "evening", name: "between supper and midnight" },
          { id: "night", name: "after midnight" },
        ],
      },
    ],
    answer: { who: "cora", how: "night" },
    things: [
      {
        id: "snowman",
        name: "The snowman",
        x: 152,
        y: 122,
        look: "His hat sits perfectly straight, right under the lamp. There's no chair in here, and no ladder.",
        no: [{ who: ["pip"] }],
        why: "The snowman's hat sits right under the lamp, and there's no chair. Pip wouldn't even reach his nose.",
      },
      {
        id: "carrot",
        in: "snowman",
        name: "His nose",
        x: 238,
        y: 122,
        look: "A carrot from the kitchen. Somebody has polished it.",
      },
      {
        id: "sill",
        name: "The window",
        x: 306,
        y: 72,
        look: "Outside, the snow on the little roof has been scraped off, as far as an arm can reach. The window only opens a hand's breadth.",
        no: [{ who: ["barn"] }],
        why: "The snow was fetched through the window, and that only opens a hand's breadth. Barnaby's arm would get stuck.",
      },
      {
        id: "duck",
        name: "A rubber duck",
        x: 214,
        y: 262,
        look: "On its belly it says “Barnaby”. There's still foam from last night on its head.",
      },
      {
        id: "cold",
        name: "The thermometer",
        x: 50,
        y: 70,
        look: "Two degrees. Nobody has heated in here since the burst pipe. The snowman says thank you.",
      },
    ],
    people: [
      {
        who: "cora",
        x: 44,
        says: [
          { text: "Such a polite gentleman! He never interrupts me when I sing." },
          { text: "I don't go out into the snow, darling. Not one step. My silk would faint." },
        ],
      },
      {
        who: "pip",
        x: 262,
        says: [
          {
            text: "At supper Linus fell asleep with his nose in the pudding. We put a blanket over him, and he sat there until breakfast.",
            no: [{ who: ["linus"], how: ["evening", "night"] }],
            why: "Linus fell asleep at supper, with his nose in the pudding, and sat there until breakfast.",
          },
          { text: "I'd have given him ears." },
        ],
      },
      {
        who: "barn",
        x: 322,
        says: [
          { text: "I only wanted to brush my teeth, and there he sat. We both got a fright." },
          {
            text: "Last night? I wasn't in here at all. Far too cold for a bath!",
            lie: "duck",
            then: "All right, the duck and I had a bath. From supper until midnight. And there was nobody in the tub but us!",
            now: {
              no: [{ how: ["supper", "evening"] }],
              why: "Barnaby was sitting in the tub himself until midnight, with his duck. There was no snowman in it.",
            },
          },
        ],
      },
    ],
    asks: {
      "carrot>barn": "One of mine! I count them. In the evening. To fall asleep.",
      "carrot>pip": "I would have eaten it.",
      "snowman>cora": "The hat suits him. It suits everybody who stands up straight.",
      "sill>cora": "Do shut it, darling, he likes it, but I'm freezing!",
      "cold>barn": "Two degrees! Now you know why I need so much foam.",
      "duck>pip": "She's called Admiral.",
    },
    end: [
      "It was Coralie. “I've wanted a snowman all my life,” she says. “But it's so terribly cold where they live! So I let the winter come in. One armful after the other.”",
      "“And at the door there was a parcel, in old newspaper, with a scarf in it. For him! Isn't it Anton's?” Anton shakes his head. He's folding shirts into his suitcase.",
    ],
    keep: {
      id: "scarf",
      name: "The long scarf",
      look: "Thick wool, and as long as a corridor. Linus sneezes for an hour when he only sees wool, and Coralie wears nothing but silk.",
      no: [{ whom: ["linus", "cora"] }],
      why: "There's a wool scarf with the others. Linus sneezes when he only sees wool, and Coralie wears nothing but silk.",
    },
  },
  {
    id: "b2",
    room: "workshop",
    title: "One loud note",
    intro:
      "On Monday night somebody blew a trumpet. Only once, but so loudly that a clock fell off the wall in Linus's workshop.",
    line: "{who} blew the trumpet at {how}.",
    gaps: [
      who("barn", "tilda", "pip", "anton"),
      {
        id: "how",
        options: [
          { id: "ten", name: "ten o'clock" },
          { id: "eleven", name: "eleven o'clock" },
          { id: "twelve", name: "midnight" },
          { id: "one", name: "one o'clock" },
        ],
      },
    ],
    answer: { who: "barn", how: "eleven" },
    things: [
      {
        id: "fallen",
        name: "The clock on the floor",
        x: 183,
        y: 262,
        look: "It fell off the wall when the trumpet sounded, and stopped at once. It shows twelve o'clock.",
        no: [{ how: ["ten"] }],
        why: "The clock stopped when the trumpet sounded, and it shows twelve. Not even in here is a clock two hours wrong.",
      },
      {
        id: "bigclock",
        name: "The clock on the wall",
        x: 176,
        y: 60,
        look: "Linus sets all his other clocks by this one. It's ten past eleven, it says.",
      },
      {
        id: "tower",
        name: "The church tower",
        x: 290,
        y: 66,
        look: "Through the window you can see the church in the village. Its clock says ten past ten, and the bells are always right.",
      },
      {
        id: "trumpet",
        name: "The trumpet",
        x: 92,
        y: 130,
        look: "Old, but as shiny as new. In the big opening there's a dent, and a surprised moth.",
      },
      {
        id: "cuckoo",
        name: "The cuckoo clock",
        x: 60,
        y: 56,
        look: "The cuckoo has a tiny scarf round its beak. A sign says: “Hoarse. Please don't wind up.”",
      },
    ],
    people: [
      {
        who: "linus",
        x: 44,
        says: [
          { text: "I sleep with cotton wool in my ears. Forty clocks, you understand." },
          {
            text: "Every clock in this room is right, to the second!",
            lie: "tower",
            then: "Hm. An hour fast. All of them, since Sunday! Please say it quietly, they don't know yet.",
            now: {
              no: [{ how: ["ten", "twelve", "one"] }],
              with: ["fallen"],
              why: "Linus's clocks are an hour fast. When the one on the wall fell down at twelve, it was really eleven.",
            },
          },
        ],
      },
      {
        who: "barn",
        x: 136,
        says: [
          {
            text: "When the church struck midnight, I was in bed. And there I stayed, ask my pillow!",
            no: [{ who: ["barn"], how: ["twelve", "one"] }],
            why: "When the church struck midnight, Barnaby was in bed, and there he stayed.",
          },
          { text: "A trumpet? I'm more of a soup man." },
        ],
      },
      {
        who: "tilda",
        x: 230,
        says: [
          {
            text: "When the church struck eleven, Pip and I were making cocoa. We both nearly dropped our cups!",
            no: [{ who: ["tilda", "pip"], how: ["eleven"] }],
            why: "When the church struck eleven, Tilda and Pip were making cocoa together.",
          },
          { text: "It was a B flat, dear. A very flat one." },
        ],
      },
      {
        who: "anton",
        x: 320,
        says: [
          {
            text: "When the church struck eleven, I was shovelling snow on the roof. Down in the village somebody waved.",
            no: [{ who: ["anton"], how: ["eleven"] }],
            why: "When the church struck eleven, Anton was up on the roof with a shovel. The village saw him.",
          },
          { text: "I'd better not say anything else. They're all looking at me already." },
        ],
      },
    ],
    asks: {
      "trumpet>barn": "Nice thing. Lots of room inside. For air, I mean.",
      "trumpet>anton": "I always wanted one. But I haven't touched it.",
      "trumpet>linus": "Is that what it was? I dreamt of a cow.",
      "fallen>linus": "My poor Tuesday clock! And that on a Monday.",
      "cuckoo>linus": "He called at half past four, although nobody had asked him.",
      "bigclock>tilda": "Is it that late? Then I've missed my tea. Or I haven't.",
      "tower>anton": "I know that bell. She was already right when I was small.",
    },
    end: [
      "It was Barnaby. “It lay in the food lift, between the soup plates, wrapped in old newspaper,” he says. “I only blew very gently. That WAS gently, for me!”",
      "“And then the clock fell down, and I was in bed faster than ever in my life. I thought it was Anton's.” “No,” says Anton. “I haven't got anything as beautiful as that.”",
    ],
    keep: {
      id: "receipt2",
      name: "The receipt",
      look: "It was inside the trumpet: “One trumpet, paid in full. Thank you!” So nobody has stolen it.",
      no: [{ what: ["stolen"] }],
      why: "The receipt was still in the trumpet: “Paid in full.” These things aren't stolen.",
    },
  },
  {
    id: "b3",
    room: "kitchen",
    title: "Round feet",
    intro:
      "On Tuesday night three things fell down in the kitchen. Since then there are footprints on the floor, as round as plums. Who has feet like that?",
    line: "First fell {a}, then {b}, and last {c}. And the one with the round feet was {who}.",
    apart: true,
    gaps: [
      ...["a", "b", "c"].map((id) => ({
        id,
        options: [
          { id: "flour", name: "the flour" },
          { id: "milk", name: "the milk" },
          { id: "plate", name: "the plate" },
        ],
      })),
      who("tilda", "pip", "linus", "barn"),
    ],
    answer: { a: "plate", b: "milk", c: "flour", who: "tilda" },
    things: [
      {
        id: "flour",
        name: "The flour",
        x: 118,
        y: 262,
        look: "A whole sack of it. Round prints lead through it, left, right, left, right, with very long steps.",
      },
      {
        id: "milk",
        name: "The milk",
        x: 252,
        y: 266,
        look: "A puddle. The flour lies on top of it, in little dry hills.",
        no: [
          { a: ["flour"], b: ["milk"] },
          { a: ["flour"], c: ["milk"] },
          { b: ["flour"], c: ["milk"] },
        ],
        why: "The flour lies on top of the milk. So the milk was on the floor first.",
      },
      {
        id: "shards",
        name: "The bread bin",
        x: 300,
        y: 122,
        look: "No bread in it, but a plate. In eleven pieces, with a tea towel over them, like a bed.",
      },
      {
        id: "handlamp",
        name: "The kitchen lamp",
        x: 160,
        y: 42,
        look: "Right up there on the shade there's a print in flour: a hand, small and round.",
        no: [{ who: ["linus", "barn"] }],
        why: "The hand on the lamp is small and round. Barnaby's or Linus's would be twice as big.",
      },
      {
        id: "button",
        name: "Button, the cat",
        x: 96,
        y: 118,
        look: "A white nose, white paws, and a face that says: I've seen everything, and it costs one fish.",
      },
    ],
    people: [
      {
        who: "barn",
        x: 46,
        says: [
          {
            text: "When I went to bed, my kitchen was in perfect order. Not a thing had fallen down!",
            lie: "shards",
            then: "The plate was me. I put it to bed in the bread bin. But then I mopped, and the floor was clean and dry!",
            now: {
              no: [{ a: ["milk", "flour"] }],
              why: "Barnaby dropped the plate himself, and afterwards the floor was still clean and dry. So the plate was first.",
            },
          },
          { text: "Flour is for cakes. Not for walking on." },
        ],
      },
      {
        who: "mina",
        x: 190,
        says: [
          {
            text: "Pip had a bad dream and slept in my bed. Right across it! I lay awake on the edge all night.",
            no: [{ who: ["pip"] }],
            why: "Pip slept right across Mina's bed, and she lay awake beside it all night.",
          },
          { text: "Leave Anton alone. He has got feet like planks, not like plums." },
        ],
      },
      {
        who: "tilda",
        x: 316,
        says: [
          {
            text: "I'm the smallest grown-up in this house, dear. Nobody ever tells me what's on top of the cupboards.",
          },
          { text: "Biscuits, by the way. From the year of the great storm." },
        ],
      },
    ],
    asks: {
      "handlamp>barn": "I don't wave at my lamp. Well, not every day.",
      "handlamp>tilda": "What a pretty little hand!",
      "flour>mina": "I once had a goat with feet like that. No. Smaller.",
      "flour>tilda": "Very long steps! It must have been somebody very elegant.",
      "milk>barn": "That was for the rice pudding!",
      "button>mina": "Button says nothing. Not without a fish.",
      "button>tilda": "We've come to an agreement, that cat and I.",
      "shards>mina": "That was the ugly one. I'm not crying.",
    },
    end: [
      "It was Tilda. On stilts! “They were leaning beside the food lift, in newspaper,” she says. “At my age one doesn't get an offer like that every day.”",
      "“First I greeted the milk, then the flour, and then the lamp held on to me.” She is quiet for a moment. “From up there one sees everything, dear. You should all be a bit nicer to Anton.”",
    ],
    keep: {
      id: "stilts",
      name: "The stilts",
      look: "The varnish is old and cracked, but without one scratch. Before Tilda nobody ever used them.",
      no: [{ what: ["market"] }],
      why: "The stilts are old, but nobody had ever used them. Nobody buys new things for the flea market.",
    },
  },
  {
    id: "b4",
    room: "winter",
    title: "One track in the snow",
    intro:
      "On Wednesday it snowed all day. The next morning there was one single track in front of the house. It leads from the pond to the door, and not back.",
    line: "It was {who}, who left the house {how}.",
    gaps: [
      { id: "who", options: [...some("linus", "barn", "anton"), { id: "else", name: "Somebody from the village" }] },
      {
        id: "how",
        options: [
          { id: "before", name: "before nine, and was back before nine" },
          { id: "over", name: "before nine, and came back later" },
          { id: "after", name: "only after nine" },
        ],
      },
    ],
    answer: { who: "linus", how: "over" },
    things: [
      {
        id: "track",
        name: "The track",
        x: 180,
        y: 208,
        look: "Clear and deep, from the pond to the front door. In every step there's a zigzag. No track leads to the pond.",
        no: [{ how: ["after"] }],
        why: "Whoever left the house after nine would have made a track TO the pond as well. There is none.",
      },
      {
        id: "ruler",
        name: "Pip's snow ruler",
        x: 146,
        y: 150,
        look: "A note is tied to it: “Wednesday. It stopped at NINE. Nineteen centimetres!!!” Since then not a flake has fallen.",
        no: [{ how: ["before"] }],
        why: "It snowed until nine. Steps from before nine would be covered up, but this track is clear and deep.",
      },
      {
        id: "boots",
        name: "The garden boots",
        x: 222,
        y: 178,
        look: "They stand at the door for everybody. Still wet, and under the soles there's a zigzag.",
        no: [{ who: ["else"] }],
        why: "The boots that made the track stand at our door. Nobody walks home to the village in socks.",
      },
      {
        id: "pond2",
        name: "The pond",
        x: 86,
        y: 196,
        look: "Swept clear, and full of thin lines, loops and eights. In between there are large round dents. Many.",
      },
      {
        id: "sill2",
        name: "The lit window",
        x: 202,
        y: 102,
        look: "On the window sill: a hot-water bottle, an empty cup, and Grandma's glasses. From there you can see the pond.",
      },
    ],
    people: [
      {
        who: "pip",
        x: 28,
        says: [
          {
            text: "Uncle Anton read to me on Wednesday, from eight until ten. The whole pirate book, with all the voices!",
            no: [{ who: ["anton"] }],
            why: "Anton was reading to Pip from eight until ten. He was in the house when the snow stopped.",
          },
          { text: "It's a stranger! Or a ghost, who only walks in one direction." },
        ],
      },
      {
        who: "mina",
        x: 262,
        says: [
          { text: "They say that it was Anton. They say that about everything now." },
          {
            text: "On Wednesday I went to bed at eight, and I didn't see a thing.",
            lie: "sill2",
            then: "Fine, I watched. Somebody was on the pond, as thin as a rake, and fell over every minute. Lovely!",
            now: {
              no: [{ who: ["barn"] }],
              why: "Mina saw somebody on the pond, as thin as a rake. Nobody has ever said that about Barnaby.",
            },
          },
        ],
      },
      {
        who: "linus",
        x: 322,
        says: [
          { text: "Ice? I don't know anything about ice. I'm a clock person." },
          { text: "No, thank you, I'd rather stand. I've been standing since Thursday. It's healthy." },
        ],
      },
    ],
    asks: {
      "pond2>linus": "Those eights are very well done. The dents, hm, are from something else.",
      "pond2>pip": "The dents are as big as a bottom!",
      "track>pip": "I've got stars under my boots. That's a zigzag. So it wasn't me!",
      "boots>mina": "Everybody wears those. They were our father's.",
      "boots>linus": "Wet? It must be the weather.",
      "ruler>pip": "I got up five times to look. For science.",
      "ruler>linus": "Nine o'clock sharp? By whose clock?",
    },
    end: [
      "It was Linus. “There was a parcel in the wardrobe, with skates in it,” he says. “I only wanted to know whether I still can. I can't.”",
      "“When I went, it was still snowing, and it covered my steps. When I came back, it had stopped.” “And I heard them say that it was me,” says Anton, and looks for his second shoe.",
    ],
    keep: {
      id: "skates",
      name: "The skates",
      look: "They are huge. Linus wore three pairs of socks in them. Mina, Tilda, Pip and Coralie could sleep in them.",
      no: [{ whom: ["mina", "tilda", "pip", "cora"] }],
      why: "The skates are huge. Mina, Tilda, Pip and Coralie could sleep in them, but not skate.",
    },
  },
  {
    id: "b5",
    room: "music",
    title: "The midnight band",
    intro:
      "On Thursday at midnight there was music in here. Piano, drum and mouth organ, all at once, and each of them played another song.",
    line: "{p} played the piano, {d} the drum, and {m} the mouth organ.",
    apart: true,
    gaps: ["p", "d", "m"].map((id) => ({ id, options: some("barn", "linus", "pip", "tilda") })),
    answer: { p: "linus", d: "pip", m: "barn" },
    things: [
      {
        id: "piano",
        name: "The piano",
        x: 110,
        y: 148,
        look: "The stool stands a long way back. Somebody with short legs wouldn't reach the pedals from there.",
        no: [{ p: ["pip", "tilda"] }],
        why: "The piano stool stands a long way back. Pip and Tilda wouldn't reach the pedals from there.",
      },
      {
        id: "drum",
        name: "The drum",
        x: 256,
        y: 132,
        look: "Behind it stands a chair with four cushions on it. Whoever sat there wanted to be bigger.",
        no: [{ d: ["barn", "linus"] }],
        why: "There are four cushions on the drummer's chair. Barnaby and Linus would have hit the ceiling with their heads.",
      },
      {
        id: "organ",
        name: "The mouth organ",
        x: 122,
        y: 262,
        look: "There are crumbs of nut cake in every hole. Somebody ate first, and then played.",
      },
      {
        id: "cards",
        name: "A pack of cards",
        x: 250,
        y: 262,
        look: "It has never been opened. The price is still on it.",
      },
    ],
    people: [
      {
        who: "barn",
        x: 58,
        says: [
          { text: "Music? At midnight? Who does a thing like that?" },
          {
            text: "Linus and I were playing cards. Until one in the morning!",
            lie: "cards",
            then: "Oh. Then we were here. But I wasn't at the piano! With these fingers I always hit three keys at once.",
            now: {
              no: [{ p: ["barn"] }],
              why: "Barnaby wasn't at the piano. With his fingers he always hits three keys at once.",
            },
          },
        ],
      },
      {
        who: "tilda",
        x: 190,
        says: [
          {
            text: "One single nut, dear, and I swell up like a balloon. And do I look like a balloon?",
            no: [{ m: ["tilda"] }],
            with: ["organ"],
            why: "There are nut crumbs in the mouth organ, and Tilda swells up from a single nut.",
          },
          { text: "It sounded like three tins falling down the stairs. I clapped anyway." },
        ],
      },
      {
        who: "linus",
        x: 314,
        says: [
          {
            text: "I was playing cards with Barnaby. All night. He won.",
            lie: "cards",
            then: "Well. We were practising. Until the drummer fell asleep, and I carried the drummer to bed. In yellow boots!",
            now: {
              no: [{ d: ["tilda"] }],
              why: "Linus carried the drummer to bed, in yellow boots. Those are Pip's, and Tilda would have complained.",
            },
          },
          { text: "Pip? Still asleep. Children need that. After, hm, a day." },
        ],
      },
    ],
    asks: {
      "piano>linus": "It has all its notes again. We used every one of them.",
      "piano>barn": "I only dust it. With my sleeve.",
      "drum>barn": "Four cushions! And I was looking for mine all night.",
      "drum>tilda": "It was the best of the three. It was at least in time with itself.",
      "organ>barn": "Nut cake? Hm. Who in this house eats nut cake?",
      "organ>linus": "Where that comes from? It was just lying there. In newspaper.",
    },
    end: [
      "It was all three of them! Linus at the piano, Pip on the drum, and Barnaby with the mouth organ, which had been lying in the wood basket, wrapped in newspaper.",
      "“It's for Anton,” says Barnaby. “We thought: if he hears how nice it is here, he'll stay.” They look at each other. “We should practise a bit more.”",
    ],
    keep: {
      id: "organ2",
      name: "The mouth organ",
      look: "The newspaper around it is thirty-six years old. Bruno, the old cook, had already been living by the sea for four years then.",
      no: [{ who: ["bruno"] }],
      why: "The mouth organ was wrapped up thirty-six years ago. Bruno had already moved to the sea then.",
    },
  },
  {
    id: "b6",
    room: "dressing",
    title: "Eighty-eight snowflakes",
    intro:
      "On Friday night somebody cut Coralie's sheet music into eighty-eight paper snowflakes. Tilda was asleep in the armchair, and woke up just in time.",
    line: "{who} cut the snowflakes and left through {how}.",
    gaps: [
      who("linus", "pip", "anton", "barn"),
      {
        id: "how",
        options: [
          { id: "left", name: "the left door" },
          { id: "right", name: "the right door" },
          { id: "window", name: "the window" },
        ],
      },
    ],
    answer: { who: "pip", how: "right" },
    things: [
      {
        id: "leftdoor",
        name: "The left door",
        x: 40,
        y: 140,
        look: "It can only be opened with the bolt, and the bolt is right at the top. Pip can't reach it, not even with a jump.",
        no: [{ who: ["pip"], how: ["left"] }],
        why: "The bolt of the left door is right at the top. Pip can't reach it.",
      },
      {
        id: "rightdoor",
        name: "the right door",
        x: 322,
        y: 168,
        look: "It leads to the nursery and was made for children. Every grown-up has to crawl through it.",
        no: [{ who: ["linus", "anton", "barn"], how: ["right"] }],
        with: ["tilda:1"],
        why: "Whoever it was walked out with their head held high. Through the right door every grown-up has to crawl.",
      },
      {
        id: "mirror",
        name: "The mirror",
        x: 180,
        y: 112,
        look: "Tilda's armchair stands right in front of it, with its back to the room. From there you only see what's in the mirror.",
      },
      {
        id: "frost",
        name: "The little window",
        x: 106,
        y: 82,
        look: "Ice flowers, thick and beautiful, right across the frame. It's frozen shut.",
        no: [{ how: ["window"] }],
        why: "There are ice flowers right across the window. It's frozen shut.",
      },
      {
        id: "scissors",
        name: "The scissors",
        x: 256,
        y: 134,
        look: "They only cut in the left hand. Of the whole family only Anton, Linus and Pip can do that.",
        no: [{ who: ["barn"] }],
        why: "The scissors only cut in the left hand. Barnaby does everything with the right one.",
      },
      {
        id: "flakes",
        name: "The snowflakes",
        x: 252,
        y: 36,
        look: "Every one is different. On this one you can still read: “slowly, and with great feeling”.",
      },
    ],
    people: [
      {
        who: "linus",
        x: 96,
        says: [
          { text: "I was in bed at nine. On my stomach, since Wednesday." },
          { text: "With the left hand? Of course. All clever people do that." },
        ],
      },
      {
        who: "tilda",
        x: 180,
        says: [
          {
            text: "I sat in the armchair, opened my eyes, and saw somebody go out through the left door!",
            lie: "mirror",
            then: "In the mirror? Oh dear. Then left was right! It was the other door.",
            now: {
              no: [{ how: ["left"] }],
              why: "Tilda only saw it in the mirror, where left and right change places. So it was the right door.",
            },
          },
          {
            text: "Out it went with its head held high, like a prince. And without a beard! I would have noticed a beard.",
            no: [{ who: ["anton"] }],
            why: "Tilda saw somebody without a beard. So it wasn't Anton.",
          },
        ],
      },
      {
        who: "pip",
        x: 264,
        says: [
          { text: "I'm not allowed to use the big scissors. Everybody knows that." },
          { text: "There are eighty-eight! I mean, roughly. If you count them. Which I haven't." },
        ],
      },
    ],
    asks: {
      "scissors>linus": "For the left hand! Where did you get those? I've been looking for some all my life.",
      "scissors>pip": "They cut really well. They look like it, I mean.",
      "flakes>pip": "The one with the hole in the middle is the best. That was the hardest. Probably.",
      "flakes>tilda": "Pretty! But don't tell Coralie that I said so.",
      "rightdoor>linus": "I tried it once. Barnaby had to pull.",
      "leftdoor>pip": "In two years I'll reach it.",
      "frost>tilda": "Jack Frost, dear. He can't knit, but he can draw.",
    },
    end: [
      "It was Pip. “The scissors lay on the stairs, wrapped in newspaper,” says Pip. “And normal ones never work for me! With these it went all by itself. Eighty-eight times.”",
      "Coralie takes down the one with the great feeling. “It was a boring song, darling,” she says. “It's much better like this.” And she hangs it up again.",
    ],
    keep: {
      id: "scissors2",
      name: "The scissors",
      look: "They only cut in the left hand. Only Anton, Linus and Pip can do anything with them.",
      no: [{ whom: ["mina", "barn", "cora", "tilda"] }],
      why: "The scissors are for the left hand. Mina, Barnaby, Coralie and Tilda can't do anything with them.",
    },
  },
  {
    id: "b7",
    room: "glass",
    title: "Seven lemons",
    intro:
      "Grandma's lemon tree has never had a single lemon. This morning there are seven on it. In February! Somebody has tied them on.",
    line: "{who} tied on the lemons {how}.",
    gaps: [
      who("anton", "linus", "pip", "barn"),
      {
        id: "how",
        options: [
          { id: "ten", name: "before ten" },
          { id: "between", name: "between ten and eleven" },
          { id: "eleven", name: "after eleven" },
        ],
      },
    ],
    answer: { who: "anton", how: "eleven" },
    things: [
      {
        id: "lemons",
        name: "The lemon tree",
        x: 138,
        y: 130,
        look: "Seven lemons, on seven bows. One still has a sticker on it.",
      },
      {
        id: "bow",
        in: "lemons",
        name: "A bow",
        x: 214,
        y: 104,
        look: "All the bows are tied the wrong way round. That's what happens when somebody ties with the left hand.",
        no: [{ who: ["barn"] }],
        why: "The bows were tied with the left hand. Barnaby does everything with the right one.",
      },
      {
        id: "top",
        in: "lemons",
        name: "The seventh lemon",
        x: 214,
        y: 36,
        look: "Right at the top, under the glass. There's no ladder far and wide, and even Linus would need one.",
        no: [{ who: ["pip", "linus"] }],
        why: "The seventh lemon hangs right under the glass roof. Without a ladder neither Pip nor Linus gets up there.",
      },
      {
        id: "can",
        name: "The watering can",
        x: 272,
        y: 262,
        look: "Dry as dust. A snail has moved in for the winter and shut the door behind it.",
      },
      {
        id: "net",
        name: "A little net",
        x: 100,
        y: 262,
        look: "Empty. The label says: “Lemons from the south. Seven for the price of six!”",
      },
    ],
    people: [
      {
        who: "cora",
        x: 48,
        says: [
          {
            text: "Last night I sang to the tree, from nine until eleven. And there wasn't one lemon on it. A tragedy!",
          },
          { text: "Linus? I didn't see him. But when I sing, I close my eyes, darling." },
        ],
      },
      {
        who: "anton",
        x: 222,
        says: [
          { text: "A tree like that, and never a lemon. That's sad. For the tree, I mean." },
          { text: "Mina looks every morning whether there's one on it. Every single morning." },
        ],
      },
      {
        who: "linus",
        x: 322,
        says: [
          {
            text: "At ten I watered the tree, as I do every evening. And all seven lemons were on it already!",
            lie: "can",
            then: "All right. I forgot to water it, and I wasn't here at all. I was asleep, with my nose in the pudding.",
            now: {
              no: [{ how: ["ten", "between"] }],
              why: "Linus wasn't here at all. So Coralie is right, and until eleven there wasn't one lemon on the tree.",
            },
          },
          { text: "It's a wonder of nature. Or of string." },
        ],
      },
    ],
    asks: {
      "lemons>anton": "Seven! Mina will be so pleased. I suppose.",
      "lemons>cora": "It was my singing! I knew it!",
      "bow>anton": "Bows are difficult. Mine always look in the wrong direction. I've heard.",
      "bow>linus": "That's exactly how I do it. But I didn't!",
      "top>cora": "I'd need wings, darling.",
      "net>anton": "The seventh was free.",
      "net>linus": "I can't stand lemons. They look at one like that.",
    },
    end: [
      "It was Anton. “So that Mina has something,” he murmurs, “when I'm gone.” The string is from a kite that was lying on the stairs. “I always wanted one like that,” he says.",
      "Mina stands in the door. She must have heard it all. She says nothing, counts the lemons, and blows her nose for a very long time.",
    ],
    keep: {
      id: "kite",
      name: "The kite",
      look: "It's wrapped in the newspaper of a second of February. So was the trumpet. And the stilts. Always another year, and always that day.",
      no: [{ what: ["xmas"] }],
      why: "Every parcel is wrapped in the newspaper of a second of February. That's not Christmas.",
    },
  },
  {
    id: "b8",
    room: "cellar",
    title: "Water on the stairs",
    intro:
      "A week ago, on Sunday evening, a pipe burst and the cellar filled up. Now it's dry again, and behind the shelf a little room stands open. It's empty.",
    line: "The parcels left the cellar {how}, at {when}.",
    gaps: [
      {
        id: "how",
        options: [
          { id: "stairs", name: "up the stairs" },
          { id: "lift", name: "in the food lift" },
          { id: "coal", name: "through the coal flap" },
        ],
      },
      {
        id: "when",
        options: [
          { id: "eight", name: "eight o'clock" },
          { id: "nine", name: "nine o'clock" },
          { id: "ten", name: "ten o'clock" },
          { id: "eleven", name: "eleven o'clock" },
        ],
      },
    ],
    answer: { how: "lift", when: "nine" },
    things: [
      {
        id: "chalk",
        name: "The cellar stairs",
        x: 58,
        y: 176,
        look: "Pip has written on the steps with chalk: “After 1 hour. After 2 hours. After 3 hours.” Every hour the water stood one step higher.",
      },
      {
        id: "galoshes",
        name: "The galoshes",
        x: 128,
        y: 262,
        look: "Whoever carried the parcels wore these. They were in the water exactly as deep as two steps are high.",
      },
      {
        id: "nook",
        name: "The little room",
        x: 160,
        y: 124,
        look: "In the dust there are sixty clean squares, big ones and small ones. Something stood here, for a very long time.",
      },
      {
        id: "potpipe",
        name: "The pipe",
        x: 208,
        y: 32,
        look: "Barnaby's biggest soup pot is hanging on it. And exactly there it's bent and broken.",
      },
      {
        id: "flap",
        name: "The coal flap",
        x: 320,
        y: 70,
        look: "Through the crack you can see the snow on it. It has been lying there since January, and nobody has touched it.",
        no: [{ how: ["coal"] }],
        why: "The snow has been lying on the coal flap since January. Nothing went out there.",
      },
      {
        id: "lift",
        name: "The food lift",
        x: 254,
        y: 124,
        look: "It goes from the cellar right up to the attic, and stops on every floor. The rope is still damp.",
      },
    ],
    people: [
      {
        who: "mina",
        x: 196,
        says: [
          { text: "The little room? My father kept his potatoes in there. And his cigars, because of my mother." },
          { text: "With this knee I don't carry anything up the stairs, dear. Not one single parcel." },
        ],
      },
      {
        who: "tilda",
        x: 262,
        says: [
          {
            text: "On Sunday I sat at the top of the cellar stairs all evening and knitted. Nobody came past me with so much as a potato.",
            no: [{ how: ["stairs"] }],
            why: "Tilda sat at the top of the stairs all evening. Nobody came past her.",
          },
          { text: "I only heard it rumble in the wall. I thought it was Barnaby's stomach." },
        ],
      },
      {
        who: "barn",
        x: 326,
        says: [
          {
            text: "That pipe burst all by itself. In the middle of the night, I should think.",
            lie: "potpipe",
            then: "I only hung up my pot! It said crack, and then it said psssh. The bells were just striking seven.",
            now: {
              no: [{ when: ["eight", "ten", "eleven"] }],
              with: ["chalk", "galoshes"],
              why: "The pipe burst at seven, and every hour the water rose by one step. It stood two steps high at nine.",
            },
          },
          { text: "I bailed it out with the same pot. So we're even, the pipe and I." },
        ],
      },
    ],
    asks: {
      "nook>mina": "Sixty? Are you sure? You count very well.",
      "nook>tilda": "Fifty years I've been in this house, and I never knew about that room.",
      "nook>barn": "I always thought there was only a shelf there. With jam.",
      "galoshes>mina": "Those are everybody's. They were wet? Well, well.",
      "galoshes>barn": "They don't fit me. Hardly anything does.",
      "lift>barn": "Don't talk to me about that lift.",
      "lift>mina": "It rumbles a bit. One has to pull slowly.",
      "chalk>tilda": "Pip was thrilled. A sea, in our own house!",
    },
    end: [
      "In the food lift, at nine o'clock! Somebody saved sixty parcels from the water, sent them up, and has been hiding them all over the house ever since. In the wrong places.",
      "“Who?” asks Barnaby. Nobody answers. Mina looks at her slippers. “It wasn't me,” says Anton quietly. “But I know what you're thinking.”",
    ],
    keep: {
      id: "scrap",
      name: "A scrap of newspaper",
      look: "It was left in the little room, and it's fifty-seven years old. Then Barnaby and Linus weren't born yet, and neither Coralie nor Tilda lived here.",
      no: [{ who: ["barn", "linus", "cora", "tilda"] }],
      why: "Some of the parcels are fifty-seven years old. Then Barnaby and Linus weren't born yet, and Tilda and Coralie weren't here.",
    },
  },
  {
    id: "b9",
    room: "hall",
    title: "It was me!",
    intro:
      "Anton's bus ticket is gone, and at six the bus leaves. Who has hidden it? “It was me!” say four of them, all at the same time.",
    line: "{who} hid the ticket {how}.",
    gaps: [
      who("barn", "cora", "pip", "tilda", "anton"),
      {
        id: "how",
        options: [
          { id: "clock", name: "in the tall clock" },
          { id: "stand", name: "in the umbrella stand" },
          { id: "rug", name: "under the rug" },
          { id: "coat", name: "in a coat pocket" },
          { id: "hat", name: "in Anton's hat" },
        ],
      },
    ],
    answer: { who: "anton", how: "hat" },
    things: [
      {
        id: "clock",
        name: "The tall clock",
        x: 190,
        y: 122,
        look: "Behind the little door there's only the pendulum. And a mouse, who would like to be left alone.",
        no: [{ how: ["clock"] }],
        why: "In the clock there's only a mouse, and she hasn't got a ticket either.",
      },
      {
        id: "stand",
        name: "The umbrella stand",
        x: 76,
        y: 256,
        look: "Full of melted snow, right up to the edge. Paper would be porridge by now, and there's no porridge in it.",
        no: [{ how: ["stand"] }],
        why: "The umbrella stand is full of melted snow. A ticket would be porridge by now.",
      },
      {
        id: "rugedge",
        name: "The rug",
        x: 174,
        y: 286,
        look: "Under it there's dust, a hairpin, and the comb that Linus has been looking for since Christmas. Nothing else.",
        no: [{ how: ["rug"] }],
        why: "Under the rug there's only dust, a hairpin and a comb.",
      },
      {
        id: "coats",
        name: "The coats",
        x: 116,
        y: 84,
        look: "Five coats, eleven pockets: four handkerchiefs, a mousetrap, half a biscuit. No ticket.",
        no: [{ how: ["coat"] }],
        why: "Eleven coat pockets, and no ticket in any of them.",
      },
      {
        id: "hat",
        name: "The suitcase",
        x: 283,
        y: 258,
        look: "All packed, with Anton's hat on top. “Please don't touch that,” says Anton. “It has just been brushed.”",
      },
    ],
    people: [
      {
        who: "barn",
        x: 38,
        says: [
          {
            text: "It was me! I put the ticket into the clock!",
            lie: "clock",
            then: "Not there? Then I've no idea where it is. But I would have done it!",
            now: {
              no: [{ who: ["barn"] }],
              why: "Barnaby has no idea where the ticket is. He'd only have liked to do it.",
            },
          },
        ],
      },
      {
        who: "cora",
        x: 112,
        says: [
          {
            text: "Nonsense, darling, it was me. It's in the umbrella stand, right at the bottom.",
            lie: "stand",
            then: "Water? Oh. Then I must have dreamt it. But it was a beautiful dream.",
            now: { no: [{ who: ["cora"] }], why: "Coralie only dreamt that she hid the ticket." },
          },
        ],
      },
      {
        who: "pip",
        x: 172,
        says: [
          {
            text: "No, me! It's under the rug!",
            lie: "rugedge",
            then: "It's not? Then somebody has hidden it better than me. That's not fair.",
            now: { no: [{ who: ["pip"] }], why: "Pip doesn't know either who hid the ticket so well." },
          },
        ],
      },
      {
        who: "tilda",
        x: 230,
        says: [
          {
            text: "Don't listen to them, dear. I put it into a coat pocket.",
            lie: "coats",
            then: "Eleven pockets, and not in one of them? Then I'm afraid I was only trying to be nice.",
            now: { no: [{ who: ["tilda"] }], why: "Tilda didn't hide the ticket. She was only trying to be nice." },
          },
        ],
      },
      {
        who: "anton",
        x: 332,
        says: [
          { text: "My ticket is gone. What a pity. I've looked nearly everywhere." },
          { text: "Without a ticket one can't leave. That's just how it is with buses." },
        ],
      },
    ],
    asks: {
      "hat>anton": "It's a very sensitive hat.",
      "hat>pip": "He's holding on to it the whole time!",
      "hat>barn": "I'd like to unpack that suitcase again. All of it.",
      "clock>anton": "I wind it up every evening. Somebody else will have to do that now.",
      "coats>anton": "The long one is mine. You can look, there's nothing in it.",
      "rugedge>tilda": "My hairpin! I've been looking for that since autumn.",
    },
    end: [
      "It was Anton himself. The ticket is in his hat. “I don't want to leave at all,” he says into his beard. “But since the parcels came, you've been looking at me like that. I thought you'd like me to go.”",
      "Nobody says anything. Then Pip takes hold of his sleeve, very tightly. “First,” says Pip, “the detective has to finish.”",
    ],
    keep: {
      id: "ticket2",
      name: "The ticket",
      look: "Anton has written “Thank you for the winter” on the back, all smudged, as always with his left hand. The numbers on the parcels are neat and clean.",
      no: [{ who: ["anton"] }],
      why: "Anton smudges everything he writes with his left hand. The numbers on the parcels are neat and clean.",
    },
  },
  {
    id: "b10",
    room: "round",
    title: "Before the bus comes",
    intro:
      "Half past five. Now all the parcels lie in one heap, in front of the merry-go-round. Who has kept them all these years? What are they? And for whom?",
    line: "{who} has kept {what} for {whom}.",
    gaps: [
      {
        id: "who",
        options: [
          { id: "tilda", name: "Tilda", note: "Mina's best friend. Came for a weekend, fifty years ago." },
          { id: "bruno", name: "Bruno", note: "The old cook. Moved to the sea forty years ago." },
          { id: "barn", name: "Barnaby", note: "Mina's son. Born in this house, fifty-five years ago." },
          { id: "mina", name: "Grandma Mina", note: "It's her house. She has lived here all her life." },
          { id: "cora", name: "Coralie", note: "Barnaby's wife. Moved in with a piano, thirty years ago." },
          {
            id: "anton",
            name: "Anton",
            note: "Mina's brother. Was away for sixty years, and has been back since autumn.",
          },
          { id: "linus", name: "Linus", note: "Mina's nephew. Forty-five, or an hour more." },
        ],
      },
      {
        id: "what",
        options: [
          { id: "market", name: "old things for the flea market" },
          { id: "xmas", name: "Christmas presents" },
          { id: "stolen", name: "stolen things" },
          { id: "birthday", name: "birthday presents" },
          { id: "wedding", name: "wedding presents" },
        ],
      },
      { id: "whom", options: some("pip", "tilda", "linus", "anton", "cora", "mina", "barn") },
    ],
    answer: { who: "mina", what: "birthday", whom: "anton" },
    things: [
      {
        id: "pile",
        name: "The parcels",
        x: 292,
        y: 126,
        look: "On every one there's a number, from 1 to 60. The higher the number, the newer the newspaper: one parcel for every year.",
        no: [{ what: ["wedding"] }],
        why: "The parcels are numbered from 1 to 60, one for every year. Nobody has that many weddings.",
      },
      {
        id: "case",
        name: "The suitcase",
        x: 236,
        y: 264,
        look: "Not very big, for a whole life. On top lies a paper snowflake.",
      },
      {
        id: "passport",
        name: "Anton's passport",
        x: 106,
        y: 275,
        look: "The picture is good. Ink has run over the birthday: “2nd of Fe…”",
      },
      {
        id: "snowbus",
        name: "The window",
        x: 62,
        y: 66,
        look: "Far down in the valley two lights are crawling through the snow. The bus!",
      },
    ],
    people: [
      { who: "barn", x: 30, says: [{ text: "I never said that it was Anton. I only thought it very loudly." }] },
      { who: "cora", x: 82, says: [{ text: "We only looked at him, darling. Oh. That's the worst way, isn't it?" }] },
      { who: "linus", x: 130, says: [{ text: "Hurry up! My clocks say that the bus has already left." }] },
      {
        who: "mina",
        x: 180,
        says: [{ text: "I'm not saying anything. First somebody has to ask the right question." }],
      },
      { who: "anton", x: 230, says: [{ text: "It was a lovely winter. I'll get my coat now." }] },
      { who: "tilda", x: 282, says: [{ text: "I've known Mina for fifty years. She has never gone red before." }] },
      { who: "pip", x: 330, says: [{ text: "Don't go, Uncle Anton! It isn't solved yet!" }] },
    ],
    asks: {
      "pile>mina": "Sixty. Yes. It adds up.",
      "pile>anton": "Sixty years. That's exactly how long I was away. Funny.",
      "scarf>anton": "At last one that goes all the way round! Whose is it?",
      "scarf>mina": "It was a cold winter, that first one.",
      "skates>anton": "They would fit me. Hardly anything ever fits me.",
      "skates>mina": "Some people have feet that one doesn't forget.",
      "receipt2>mina": "It was the loudest one they had.",
      "stilts>mina": "He was always up in some tree. I mean: one is. As a child.",
      "scissors2>mina": "Do you know how hard it is to find those?",
      "kite>anton": "The second of February. That used to be a day, once.",
      "kite>mina": "Tomorrow is the second of February.",
      "scrap>mina": "I was young then. And very stubborn.",
      "organ2>mina": "He whistles so nicely. I thought he might like something with more notes.",
      "ticket2>mina": "“For the winter”! As if it were over!",
      "passport>anton": "Oh, that. I haven't had a birthday for sixty years.",
      "passport>mina": "Give that to me. He won't need it.",
      "case>pip": "I put the snowflake in. So that he doesn't forget us.",
    },
    end: [
      "“Me,” says Mina. “When you were gone, your birthday came, and I bought you a scarf. I didn't know where to send it. The year after I bought a trumpet. And so it went on. Sixty times.”",
      "“I haven't had a birthday for sixty years,” says Anton. “Now you've got them all at once,” says Mina. He begins to unwrap, and blows the trumpet. Very gently. Somewhere a clock falls down.",
      "At six the bus hoots. The driver gets a lemon, and drives away alone. The suitcase is under the bed, empty. And the letter that brought you here? On the back there's a boot print with a star in it. One size bigger than last time.",
    ],
  },
];
