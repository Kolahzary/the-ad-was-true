// The third letter: nothing disappears, and nothing turns up. Every night something in the house gets well again.
import type { Case, Pattern, Who } from "./logic.ts";
import { NAME } from "./names.ts";
const some = (...l: Who[]) => l.map((id) => ({ id, name: NAME[id] })),
  who = (...l: Who[]) => ({ id: "who", options: some(...l) });
export const LETTER3 =
  "Dear detective, one more time, please! Nothing disappears, and nothing turns up. But every night something in our house gets well again: the stairs, the swing, the tap. And at the gate there's a sign now: FOR SALE. At six somebody comes to buy. Nobody asks anybody about it, and they all talk so quietly. Quickly!";
/** What Pip has written down for the raft, in kilos. */
const KILOS: [Who, number][] = [
    ["barn", 112],
    ["anton", 78],
    ["cora", 72],
    ["linus", 66],
    ["tilda", 56],
    ["mina", 51],
  ],
  HOLDS = 130,
  /** Every two for whom this is so, the one on the left first. */
  pairs = (is: (left: number, right: number) => boolean): Pattern[] =>
    KILOS.map(([a, x]) => ({ a: [a], b: KILOS.filter(([b, y]) => b !== a && is(x, y)).map(([b]) => b) })).filter(
      (p) => p.b.length,
    );
export const THIRD: Case[] = [
  {
    id: "c1",
    room: "hall",
    title: "The third stair",
    intro:
      "For ninety years the third stair has creaked. On Monday night somebody cured it. On Tuesday night somebody made it creak again.",
    line: "{who} got at the third stair {how}.",
    gaps: [
      who("pip", "barn", "cora", "linus"),
      {
        id: "how",
        options: [
          { id: "pin", name: "from above, with a hairpin" },
          { id: "hop", name: "from above, with a big hop" },
          { id: "below", name: "from below, out of the cupboard" },
        ],
      },
    ],
    answer: { who: "barn", how: "below" },
    things: [
      {
        id: "stairs3",
        name: "Flour on the stairs",
        x: 306,
        y: 132,
        look: "Pip has strewn flour, because of ghosts. One single track comes down, and it leaves out the third stair. There the flour is as smooth as snow.",
        no: [{ how: ["pin", "hop"] }],
        why: "The flour on the third stair is as smooth as snow. Nobody has touched it from above.",
      },
      {
        id: "broomcup",
        name: "The cupboard",
        x: 222,
        y: 174,
        look: "Right under the stairs. Brooms and buckets stand outside, as if somebody had needed the room. On the floor lies a bit of red wool.",
      },
      {
        id: "chess",
        name: "A game of chess",
        x: 117,
        y: 148,
        look: "A note lies beside it: “Linus against Anton, Tuesday night, in the attic. 0 to 11.” The last game ended at four.",
      },
      {
        id: "sale",
        name: "The window",
        x: 52,
        y: 72,
        look: "At the gate there's a sign. From here one only sees its back. “FOR SALE,” the postman says. And something in small letters, but there the bindweed is too thick.",
      },
    ],
    people: [
      {
        who: "barn",
        x: 170,
        says: [
          { text: "As a boy I had to be in bed at eight. I know every stair that tells on you." },
          { text: "A house that doesn't creak? One can sell that to anybody!" },
        ],
      },
      {
        who: "cora",
        x: 46,
        says: [
          {
            text: "I float down the stairs, darling. On every single one, like on a stage. I've never left one out.",
            no: [{ who: ["cora"] }],
            why: "The track leaves out the third stair. Coralie has never left one out.",
            with: ["stairs3"],
          },
          { text: "Don't say that word so loudly. Sale! Mina might hear you." },
        ],
      },
      {
        who: "pip",
        x: 274,
        says: [
          {
            text: "Stairs? I always take the banister. Nine seconds!",
            no: [{ who: ["pip"] }],
            why: "Somebody walked down the stairs. Pip always takes the banister.",
            with: ["stairs3"],
          },
          { text: "I've strewn flour. Ghosts hate that." },
        ],
      },
      {
        who: "linus",
        x: 330,
        says: [
          {
            text: "On Tuesday I went to bed at nine, and by one past nine I was asleep.",
            lie: "chess",
            then: "Hm. I lost eleven times, until four in the morning. Anton and I both heard it creak again, far below us.",
            now: {
              no: [{ who: ["linus"] }],
              why: "Linus was playing chess in the attic until four, and heard it creak from up there.",
            },
          },
          { text: "As children we all left out the third one. One never forgets that." },
        ],
      },
    ],
    asks: {
      "broomcup>barn": "That cupboard is far too small for me. I mean, it looks far too small.",
      "broomcup>pip": "I've never been in there. There's a spider, and she's got a name.",
      "sale>barn": "Psst! Nobody is to talk about it. It's Mum's house. She'll have her reasons.",
      "sale>linus": "I've seen it. I've decided not to have seen it.",
      "stairs3>barn": "Whoever that was has known this house for a long time.",
      "chess>pip": "Uncle Anton lets nobody win. Not even me.",
    },
    end: [
      "It was Barnaby, folded up in the cupboard like a deckchair. “Somebody had filled the crack with wool,” he says. “So I pulled it out again. Who buys a house that creaks? Nobody!”",
      "“So you think that Mina wants to sell it?” asks Linus. Barnaby looks up the stairs. “It's so big, and she's so old,” he says. “But nobody dares to ask her.”",
    ],
    keep: {
      id: "wooltuft",
      name: "The red wool",
      look: "It was crocheted into the crack, stitch by stitch. Coralie can't crochet, and Linus sneezes for an hour when he only sees wool.",
      no: [{ who: ["cora", "linus"] }],
      why: "The wool was crocheted into the crack. Coralie can't crochet, and Linus sneezes for an hour when he only sees wool.",
    },
  },
  {
    id: "c2",
    room: "veranda",
    title: "The green bench",
    intro:
      "In the night somebody has mended the old bench. Brown and beautiful, as it used to be. But at breakfast, at eight, it was green. Like a frog with a cold.",
    line: "{who} painted the bench {how}.",
    gaps: [
      who("barn", "cora", "tilda", "linus", "pip"),
      {
        id: "how",
        options: [
          { id: "evening", name: "last evening" },
          { id: "night", name: "in the middle of the night" },
          { id: "early", name: "shortly before breakfast" },
        ],
      },
    ],
    answer: { who: "pip", how: "early" },
    things: [
      {
        id: "bench3",
        name: "The bench",
        x: 180,
        y: 166,
        look: "Seven boards, and on three places the paint is missing. Somebody sat there, three somebodies, side by side.",
      },
      {
        id: "stripes",
        name: "The washing line",
        x: 92,
        y: 62,
        look: "Barnaby's trousers, Coralie's skirt, Linus's nightshirt. On each of them, from behind: seven green stripes.",
        no: [{ who: ["barn", "cora", "linus"] }],
        why: "Whoever painted the bench knew that it was wet, and didn't sit down. Those three all have stripes on the back.",
      },
      {
        id: "greentin",
        name: "A tin of paint",
        x: 143,
        y: 270,
        look: "“Frog green. Dries in eight hours.” Somebody has stirred it with a wooden spoon.",
        no: [{ how: ["evening"] }],
        why: "The paint dries in eight hours. Painted last evening, the bench would have been dry at breakfast.",
      },
      {
        id: "coldcup",
        name: "A cup of coffee",
        x: 276,
        y: 138,
        look: "It stands beside Tilda's own chair, where nobody else may sit. Ice cold, and with a little skin on it.",
      },
    ],
    people: [
      {
        who: "barn",
        x: 36,
        says: [
          { text: "I sat down once, and now I'm a zebra." },
          { text: "It was so beautiful, in brown. That's just the trouble." },
        ],
      },
      {
        who: "linus",
        x: 106,
        says: [
          { text: "My good nightshirt! Seven stripes. I've counted them in the mirror." },
          { text: "Who mends a bench in the middle of the night? And so well!" },
        ],
      },
      {
        who: "pip",
        x: 180,
        says: [
          { text: "I had breakfast standing up. That's healthy." },
          { text: "I think the green is great. But I bet nobody would buy it." },
        ],
      },
      {
        who: "cora",
        x: 250,
        says: [
          { text: "I look like a deckchair from behind, darling. From behind!" },
          { text: "Somebody has done that on purpose. Nobody paints like that by accident." },
        ],
      },
      {
        who: "tilda",
        x: 324,
        says: [
          {
            text: "I only came out here at eight, dear. For breakfast, like everybody.",
            lie: "coldcup",
            then: "Well, at six I sat here and looked at the bench. It was still brown! Then I peeled potatoes with Mina, until eight.",
            now: {
              no: [{ who: ["tilda"] }, { how: ["evening", "night"] }],
              why: "At six the bench was still brown, and from then on Tilda was peeling potatoes with Mina.",
            },
          },
          { text: "Green! After all that work. The work that somebody had with it, I mean." },
        ],
      },
    ],
    asks: {
      "greentin>pip": "Frog green? Never heard of it. It's for frogs, I think.",
      "greentin>barn": "That's my spoon. My good spoon!",
      "bench3>tilda": "Such a good piece of work. Whoever it was, dear, I don't know her.",
      "stripes>pip": "They look nice! Like a team.",
      "stripes>cora": "I don't want to see that. Nobody must ever see that.",
      "coldcup>pip": "That's Tilda's chair. She gets up when the birds do.",
    },
    end: [
      "It was Pip, at half past seven, with the wooden spoon. “Nobody buys a house with a bench like that,” says Pip. “I mixed it myself: green, and the rest of the mustard.”",
      "Nobody scolds. Barnaby looks at the boards. “Seven new nails,” he says. “Somebody takes a lot of trouble, so that it looks nice here.” And then they all fall silent again.",
    ],
    keep: {
      id: "nails",
      name: "A bag of nails",
      look: "The receipt says: Tuesday, eleven o'clock. At that time Pip was at school, and can prove it: fifty times “I must not whistle.”",
      no: [{ who: ["pip"] }],
      why: "The nails for the bench were bought on Tuesday at eleven. Pip was at school then, and wrote fifty times: “I must not whistle.”",
    },
  },
  {
    id: "c3",
    room: "cloak",
    title: "Four wet coats",
    intro:
      "On Wednesday at eleven at night somebody was out at the gate, in the pouring rain, and did something to the sign.",
    line: "{who} was at the gate and {how}.",
    gaps: [
      who("barn", "anton", "cora", "linus"),
      {
        id: "how",
        options: [
          { id: "paint", name: "painted the sign over" },
          { id: "turn", name: "turned the sign round" },
          { id: "pull", name: "pulled the sign out" },
        ],
      },
    ],
    answer: { who: "linus", how: "turn" },
    things: [
      {
        id: "hooks",
        name: "Four coats",
        x: 176,
        y: 96,
        look: "A name on every hook. Yellow is Barnaby's, grey is Anton's, checked is Linus's, red is Coralie's. And all four of them are wet.",
      },
      {
        id: "deadlamp",
        name: "The lamp",
        x: 38,
        y: 52,
        look: "Broken since Wednesday morning. At night you can't see your own hand in here. You take what you get hold of.",
      },
      {
        id: "saleback",
        name: "The little window",
        x: 316,
        y: 78,
        look: "The sign is standing, and there isn't a drop of paint on it. But now one can read it from the house. So it turns its back on the road.",
        no: [{ how: ["paint", "pull"] }],
        why: "The sign is still standing, and there's no paint on it. Only its back is turned to the road.",
      },
      {
        id: "wetslip",
        name: "A pair of slippers",
        x: 220,
        y: 268,
        look: "“Linus” is embroidered on them. They're soaking wet, and there's grass under the soles.",
      },
    ],
    people: [
      {
        who: "mina",
        x: 40,
        says: [
          { text: "At eleven I looked out. Somebody in Barnaby's yellow coat was standing at the gate." },
          { text: "I didn't call. One doesn't like to ask, at the moment." },
        ],
      },
      {
        who: "barn",
        x: 112,
        says: [
          {
            text: "I only fetched wood. In a grey coat, it was the last one. I couldn't close a single button!",
            no: [{ who: ["barn"] }],
            why: "Barnaby had the grey coat on. The one at the gate had the yellow one.",
            with: ["mina:0"],
          },
          { text: "Somebody had taken mine. It was still warm when I got it back." },
        ],
      },
      {
        who: "anton",
        x: 184,
        says: [
          {
            text: "I was with the merry-go-round, because of the rain. In a checked coat. Eleven pencils were in it.",
            no: [{ who: ["anton"] }],
            why: "Anton had the checked coat on, with eleven pencils in it. The one at the gate had the yellow one.",
            with: ["mina:0"],
          },
          { text: "Everybody was out that night. Nobody met anybody. Funny, that." },
        ],
      },
      {
        who: "cora",
        x: 254,
        says: [
          { text: "Where I was at eleven? That's between me and the rain, darling." },
          { text: "Yellow makes one so pale." },
        ],
      },
      {
        who: "linus",
        x: 326,
        says: [
          {
            text: "At eleven I was lying in bed with a good book. About clocks.",
            lie: "wetslip",
            then: "Hm. I needed some air. I heard Coralie in the greenhouse, singing to the lemons, so that they aren't afraid.",
            now: {
              no: [{ who: ["cora"] }],
              why: "At eleven Coralie was singing to the lemons in the greenhouse. Linus heard her there.",
            },
          },
          { text: "My own coat was gone, by the way. Anton had it. And the sleeves of the other one… Never mind." },
        ],
      },
    ],
    asks: {
      "saleback>mina": "I've seen it. I don't say anything, and nobody says anything to me.",
      "saleback>linus": "How odd. It must have been the wind. A very tidy wind.",
      "deadlamp>barn": "I've got a bulb somewhere. Anton has eleven of my twelve.",
      "hooks>linus": "In the dark all coats are black. And much too big. Some of them.",
      "hooks>cora": "The red one is mine. One can see that by the elegance.",
      "wetslip>mina": "I embroidered those for him, when he was six. They have grown with him.",
    },
    end: [
      "It was Linus, in Barnaby's coat, with the sleeves down to his knees. “Nobody can buy a house if the sign looks the wrong way,” he says. “I thought that was quite clever.”",
      "“It was,” says Anton, and gives him back eleven pencils. “But it's too late. Somebody has read it already, and they're coming at six.” On the back of the sign, on a nail, hung a little key.",
    ],
    keep: {
      id: "littlekey",
      name: "The little key",
      look: "It hung on the back of the sign. It belongs to a front door, but it fits none here: not in the house, not in the greenhouse. And merry-go-rounds have no door.",
      no: [{ which: ["house", "glass", "round"] }],
      why: "On the back of the sign hung the key to a front door, and it fits nothing here: not the house, not the greenhouse. And merry-go-rounds have no door.",
    },
  },
  {
    id: "c4",
    room: "orchard",
    title: "The swing",
    intro:
      "Since Thursday the old swing had been hanging in the apple tree again, with a brand-new rope. This morning it lies in the grass. Two people sat on it!",
    line: "On the left sat {a}, and on the right sat {b}.",
    gaps: [
      { id: "a", options: some("cora", "barn", "tilda", "linus", "anton", "mina") },
      { id: "b", options: some("cora", "barn", "tilda", "linus", "anton", "mina") },
    ],
    apart: true,
    answer: { a: "anton", b: "tilda" },
    things: [
      {
        id: "swing3",
        name: "The swing",
        x: 62,
        y: 240,
        look: "The rope is torn. Where they landed there are two dents in the grass: a deep one on the left, and a flat one on the right.",
        no: pairs((l, r) => l < r),
        why: "The deep dent is on the left. So the heavier one of the two sat there.",
        with: ["kilos"],
      },
      {
        id: "holds",
        name: "A label on the rope",
        x: 108,
        y: 108,
        look: "“Best hemp. Holds 130 kilos.” That's how much it held, then. And not one gram more.",
        no: pairs((l, r) => l + r <= HOLDS),
        why: "The rope holds 130 kilos. Together those two don't weigh more than that, and it wouldn't have torn.",
        with: ["kilos"],
      },
      {
        id: "kilos",
        name: "Pip's list",
        x: 232,
        y: 268,
        look: "“For the raft! In kilos. Barnaby 112, Anton 78, Coralie 72, Linus 66, Tilda 56, Grandma 51. Me 31.”",
      },
      {
        id: "opera",
        name: "Opera glasses",
        x: 236,
        y: 142,
        look: "They lie in the roses under Coralie's window. Somebody has dropped them, out of sheer surprise.",
      },
      {
        id: "seat",
        name: "The board",
        x: 26,
        y: 172,
        look: "Just wide enough for two. But Barnaby needs all of it for himself: he has tried.",
        no: [{ a: ["barn"] }, { b: ["barn"] }],
        why: "Barnaby needs the whole board for himself. Nobody fits beside him.",
      },
    ],
    people: [
      {
        who: "anton",
        x: 148,
        says: [
          { text: "Trees are for climbing. Swings are for… well. For other things." },
          { text: "A nice rope. It should have held more." },
        ],
      },
      {
        who: "mina",
        x: 200,
        says: [
          { text: "With me on it that rope would have held, dear. Whoever it was, I mean." },
          { text: "It hung there sixty years ago. Somebody has remembered that." },
        ],
      },
      {
        who: "cora",
        x: 278,
        says: [
          {
            text: "At midnight I was asleep, darling. With a slice of cucumber on each eye.",
            lie: "opera",
            then: "Fine! Linus and I shared the glasses. We saw two backs in the moonlight. And they were holding hands!",
            now: {
              no: [{ a: ["cora", "linus"] }, { b: ["cora", "linus"] }],
              why: "Coralie and Linus were standing at the window with the glasses. They saw the two on the swing from there.",
            },
          },
          { text: "I won't say who I think it was. I'll only say: aah!" },
        ],
      },
      {
        who: "tilda",
        x: 334,
        says: [
          { text: "Two people, at midnight? Goodness, dear. At our age one is asleep then." },
          { text: "A leaf? In my hair? That's how one wears it now." },
        ],
      },
    ],
    asks: {
      "kilos>mina": "Fifty-one? Pip has weighed me without my handbag.",
      "kilos>tilda": "One doesn't read such things out, dear.",
      "swing3>anton": "It went crack. I suppose. It must have gone crack.",
      "holds>anton": "130. Hm. I can't do sums at night.",
      "opera>tilda": "Coralie's? And which way did they look?",
      "seat>mina": "That's the old board! I thought it had long been firewood.",
    },
    end: [
      "It was Anton and Tilda. “We only wanted to see if it holds,” says Tilda. “It doesn't,” says Anton, and picks a leaf out of her hair.",
      "“Who tries out a swing at midnight?” whispers Barnaby. “Somebody who wants to sell a house,” whispers Linus. Only Coralie looks at the leaf and says nothing. For the first time in years.",
    ],
    keep: {
      id: "forA",
      name: "Under the board",
      look: "Somebody has written there, in pencil: “Mended for A. But he needn't know by whom.”",
      no: [{ who: ["anton"] }],
      why: "Under the board of the swing it says: “Mended for A. But he needn't know by whom.” So it wasn't Anton himself.",
    },
  },
  {
    id: "c5",
    room: "bath",
    title: "Sixteen steps",
    intro:
      "Last evening the tap was quiet at last. At three in the morning somebody went to the bathroom. Since then it has been dripping again.",
    line: "{who} {how}.",
    gaps: [
      who("linus", "mina", "anton", "pip", "barn"),
      {
        id: "how",
        options: [
          { id: "hammer", name: "hit the tap with a hammer" },
          { id: "pull", name: "pulled something out of the tap" },
          { id: "spanner", name: "turned the tap with a spanner" },
        ],
      },
    ],
    answer: { who: "mina", how: "pull" },
    things: [
      {
        id: "drip",
        name: "The tap",
        x: 266,
        y: 126,
        look: "Plip. Plip. There's a little hole in it, as thin as a hair, and quite empty. Not a scratch on it, and not a dent.",
        no: [{ how: ["hammer", "spanner"] }],
        why: "There isn't a scratch on the tap, and not a dent. But there's a little hole in it, and something is missing there.",
      },
      {
        id: "runner",
        name: "The carpet outside",
        x: 166,
        y: 276,
        look: "A rose every half metre. From Mina's door it's sixteen roses, from Barnaby's too, from Anton's twenty-four, and from Linus's and Pip's eight. Only the roses are worn.",
        no: [{ who: ["linus", "pip"] }],
        why: "From Linus's door and from Pip's it's only eight roses, and nobody steps in between. That never makes sixteen steps.",
        with: ["cora:0"],
      },
      {
        id: "cheese",
        name: "A piece of cheese",
        x: 182,
        y: 190,
        look: "On the edge of the bathtub. One bite is missing, as wide as a door.",
      },
      {
        id: "pail",
        name: "The bucket",
        x: 232,
        y: 258,
        look: "For the drops. It has stood here for nineteen years. Lately it has the evening off.",
      },
    ],
    people: [
      {
        who: "cora",
        x: 42,
        says: [
          {
            text: "I was at the piano, darling, and somebody walked over my ceiling. Sixteen steps here, and sixteen back.",
          },
          { text: "They sounded tired. Like a waltz without a partner." },
        ],
      },
      {
        who: "anton",
        x: 104,
        says: [
          {
            text: "My legs are long. I take two roses with every step.",
            no: [{ who: ["anton"] }],
            why: "From Anton's door it's twenty-four roses, and he takes two with every step. That makes twelve steps, not sixteen.",
            with: ["runner", "cora:0"],
          },
          { text: "At night this house used to sing. Now it only breathes." },
        ],
      },
      {
        who: "barn",
        x: 332,
        says: [
          {
            text: "At three I was snoring. Ask anybody!",
            lie: "cheese",
            then: "I was hungry! But I take two roses with every step. That makes eight, and eight back with the cheese.",
            now: {
              no: [{ who: ["barn"] }],
              why: "Barnaby takes two roses with every step. From his door that makes eight steps, not sixteen.",
              with: ["cora:0", "runner"],
            },
          },
          { text: "Somebody is making everything nice here. For whom, I wonder?" },
        ],
      },
      {
        who: "mina",
        x: 276,
        says: [
          { text: "One rose, one step, dear. My knee won't do more than that." },
          { text: "It's so quiet at night now. I lie awake and wait for the next drop." },
        ],
      },
    ],
    asks: {
      "drip>mina": "Listen. Plip. Isn't that nice? I mean, how annoying.",
      "drip>barn": "It has dripped for nineteen years. One gets fond of it.",
      "pail>mina": "I knew it when it was still a young bucket.",
      "runner>cora": "From underneath one hears everything. Every rose!",
      "cheese>mina": "That bite is from my son. I'd know it anywhere.",
      "runner>mina": "I've counted those roses every night, for forty years.",
    },
    end: [
      "It was Mina. “I can't sleep when it doesn't drip,” she says. “And besides: who buys a house that drips?” Everybody stares at her. “But it's YOU who wants to sell it!” cries Barnaby.",
      "“Me?” says Mina. “I thought it was you! Because it's so big, and I'm so old. I didn't dare to ask.” For a while one only hears the tap. “Then who put up the sign?” asks Pip. “And who mends everything?”",
    ],
    keep: {
      id: "hairpin",
      name: "The pin from the tap",
      look: "A knitting needle, filed as thin as a hair, with a tiny thread. Barnaby can't even close his own buttons with his fingers.",
      no: [{ who: ["barn"] }],
      why: "The tap was mended with a pin as thin as a hair. Barnaby can't even close his own buttons with his fingers.",
    },
  },
  {
    id: "c6",
    room: "library",
    title: "Three floors, all white",
    intro:
      "This afternoon somebody was on the phone in here, behind a shut door. Pip listened at the keyhole and wrote everything down. It sounds like a house!",
    line: "{who} was on the phone with {whom}.",
    gaps: [
      who("anton", "linus", "tilda", "mina", "cora"),
      {
        id: "whom",
        options: [
          { id: "buyer", name: "the buyer" },
          { id: "builder", name: "the builder" },
          { id: "baker", name: "the baker" },
          { id: "boss", name: "the boss of a hotel" },
        ],
      },
    ],
    answer: { who: "tilda", whom: "baker" },
    things: [
      {
        id: "keyhole3",
        name: "Pip's notebook",
        x: 160,
        y: 270,
        look: "“Yes, three floors! All white. Roses at the front. Nobody may see it before Saturday. And not one nut in it, for heaven's sake!”",
      },
      {
        id: "phone",
        name: "The telephone",
        x: 160,
        y: 176,
        look: "The phone book lies open beside it, at B. Buyers, builders, bakers, bosses: they're all on this page. That doesn't help.",
      },
      {
        id: "phone2",
        name: "The other telephone",
        x: 306,
        y: 62,
        look: "Through the little window you see it in the hall. Whoever picks it up can listen in. There's face powder on it, and a long hair.",
      },
      {
        id: "nuts",
        name: "A bag of nuts",
        x: 104,
        y: 92,
        look: "“Linus. For thinking,” it says. It's nearly empty, so he must have been thinking a lot.",
        no: [{ who: ["linus"] }],
        why: "Whoever was on the phone wants no nuts at all. Linus can't even think without them.",
        with: ["keyhole3"],
      },
    ],
    people: [
      {
        who: "pip",
        x: 224,
        says: [
          { text: "I only heard one half of it. The other half stays in the telephone." },
          { text: "Three floors, like ours! Somebody is telling them all about our house!" },
        ],
      },
      {
        who: "mina",
        x: 98,
        says: [
          {
            text: "Without nuts it isn't worth eating. My cake has forty in it.",
            no: [{ who: ["mina"] }],
            why: "Whoever was on the phone wants no nuts at all. Mina puts forty into one cake.",
            with: ["keyhole3"],
          },
          { text: "On Saturday? What is on Saturday? Nobody tells me anything." },
        ],
      },
      {
        who: "anton",
        x: 38,
        says: [
          {
            text: "I've never spoken into one of those. When I want something, I whistle.",
            no: [{ who: ["anton"] }],
            why: "Anton has never spoken into a telephone. When he wants something, he whistles.",
          },
          { text: "Saturday. Hm. That's soon." },
        ],
      },
      {
        who: "cora",
        x: 280,
        says: [
          {
            text: "I never listen in, darling. That's beneath me.",
            lie: "phone2",
            then: "Only for a moment! And I only heard the other end. It asked: ‘With marzipan, or without?’",
            now: {
              no: [{ who: ["cora"] }, { whom: ["buyer", "builder", "boss"] }],
              why: "Coralie was on the other telephone, and there somebody asked: “With marzipan, or without?” That isn't about a house.",
            },
          },
          { text: "It was a whisper. I've never whispered in my life." },
        ],
      },
      {
        who: "tilda",
        x: 334,
        says: [
          { text: "I don't like telephones, dear. They ring when I'm counting stitches." },
          { text: "One single nut, and I swell up like a balloon. You all know that." },
        ],
      },
    ],
    asks: {
      "keyhole3>tilda": "What nice handwriting the child has. You can read every word. Unfortunately.",
      "keyhole3>mina": "All white? Our house is yellow!",
      "phone>anton": "Does it bite?",
      "phone2>pip": "There are two? That's unfair! I had to use the keyhole.",
      "nuts>tilda": "Take them away, dear. I'm swelling already.",
      "nuts>mina": "Those are mine. They were for the cake.",
    },
    end: [
      "It was Tilda, and she was talking to the baker. “Three floors,” reads Pip. “All white. Roses at the front.” And then, very slowly: “It's a CAKE!”",
      "“A small one,” says Tilda. “For forty people?” asks Barnaby. Tilda counts her stitches, and then she counts them again. She has never lost count before.",
    ],
    keep: {
      id: "cakeslip",
      name: "The order",
      look: "“One cake, three floors, for forty people. Saturday at noon, one time only.” Nobody orders that for a buyer, and summer guests come more than once.",
      no: [{ what: ["sale", "summer"] }],
      why: "There's a cake for forty people, on Saturday at noon, one time only. That's not for a buyer, and not for summer guests.",
    },
  },
  {
    id: "c7",
    room: "gate",
    title: "Before the buyer comes",
    intro:
      "Half past five. They are all standing at the gate. Nobody here wants to sell this house. So who mends it every night? What for? And what is for sale?",
    line: "{who} has mended everything for {what}, and for sale is {which}.",
    gaps: [
      who("linus", "anton", "pip", "mina", "tilda", "barn", "cora"),
      {
        id: "what",
        options: [
          { id: "birthday", name: "a birthday" },
          { id: "sale", name: "a buyer" },
          { id: "wedding", name: "a wedding" },
          { id: "summer", name: "summer guests" },
        ],
      },
      {
        id: "which",
        options: [
          { id: "house", name: "this house" },
          { id: "glass", name: "the greenhouse" },
          { id: "brook", name: "the little house by the brook", note: "Tilda's. It has been empty for fifty years." },
          { id: "round", name: "the merry-go-round" },
        ],
      },
    ],
    answer: { who: "tilda", what: "wedding", which: "brook" },
    things: [
      {
        id: "salesign",
        name: "The sign",
        x: 84,
        y: 132,
        look: "It still faces the house. So now one can read the small letters behind the bindweed: “Ask in the house on the hill.” Would a house tell you to ask in itself?",
      },
      {
        id: "mendlist",
        name: "A list",
        x: 106,
        y: 277,
        look: "“Stair. Bench. Swing. Tap. Tap again. Tap AGAIN! Only when Mina is asleep: she mustn't notice a thing.”",
        no: [{ who: ["mina"] }],
        why: "The list says: “Only when Mina is asleep, she mustn't notice a thing.” So it wasn't Mina.",
      },
      {
        id: "shoes3",
        name: "A pair of shoes",
        x: 256,
        y: 281,
        look: "Anton's. They're polished! Anton has never polished a shoe in his life. In the left one there's a note: “Saturday!!!”",
      },
      {
        id: "yellowcar",
        name: "The road",
        x: 284,
        y: 104,
        look: "Far down there something yellow is winding its way up the hill. It hoots at every bend, out of sheer joy.",
      },
    ],
    people: [
      { who: "barn", x: 30, says: [{ text: "If nobody is selling, then who's coming at six?" }] },
      { who: "cora", x: 82, says: [{ text: "I've known it since the leaf, darling. But go on, go on!" }] },
      { who: "linus", x: 130, says: [{ text: "Hurry up, please. My clocks say that it's over already." }] },
      { who: "mina", x: 180, says: [{ text: "Nobody mends a tap three times for a stranger." }] },
      {
        who: "anton",
        x: 230,
        says: [
          {
            text: "Saturday? I don't know about any Saturday.",
            lie: "shoes3",
            then: "Nobody gets a year older on Saturday, if you mean that. I was only asked something. And I said yes.",
            now: {
              no: [{ what: ["birthday"] }],
              why: "“Nobody gets a year older on Saturday,” says Anton. “I was only asked something. And I said yes.”",
            },
          },
        ],
      },
      {
        who: "tilda",
        x: 282,
        says: [{ text: "Every morning the same tap! Somebody must have thought she was losing her head." }],
      },
      { who: "pip", x: 330, says: [{ text: "I know it! I know it! No, I don't." }] },
    ],
    asks: {
      "wooltuft>tilda": "A nice red, dear. I've got a sock in that colour. The other half of it.",
      "littlekey>tilda": "Oh. There it is.",
      "littlekey>mina": "I've seen that one before. A very long time ago, on a very small hook.",
      "forA>anton": "Mended for A. Hm. That could be anybody. Anybody with an A.",
      "cakeslip>barn": "From the BAKER? I'm the cook in this house!",
      "hairpin>linus": "What fine work. I couldn't have done that any better.",
      "salesign>mina": "I never read the small letters. One should, shouldn't one?",
      "mendlist>pip": "Tap, tap again, tap AGAIN! Somebody was getting angry.",
    },
    end: [
      "“Me,” says Tilda. “For fifty years I've only been visiting. On Saturday I'm marrying Anton, and then I'll stay. But nobody can get married in a house that drips!”",
      "“I mended that tap three times. I thought I was losing my head!” For a moment nobody says anything. And then they all say it at once: “It was me!” The stair, the bench, the sign, the tap.",
      "“We thought somebody wanted to sell the house!” Tilda laughs until she needs a handkerchief. “Only mine, by the brook. I won't need it any more. If you'll have me.” At six it hoots, and two young people and a dog get the key.",
      "On Saturday the cake comes: three floors, and not one nut. “But leave the third stair,” says Mina. “Otherwise I can't sleep.” And on the letter there's a boot print with a star. Two sizes bigger than the first.",
    ],
  },
];
