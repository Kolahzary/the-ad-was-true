// The words of the week: who says what, what can be found out in which room, and what there is to choose. How it counts is in week.ts.
import { been, clueRooms, crowned, enough, has } from "./week.ts";
import type {
  Battle,
  Beat,
  Choice,
  Colour,
  Door,
  NearEnd,
  Facts,
  Line,
  Mood,
  Place,
  Room,
  State,
  Toast,
  Who,
} from "./week.ts";
const l = (who: Who, t: string, mood?: Mood, show?: string): Line => ({ who, t, mood, show });
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const NAMES: Record<Exclude<Who, "" | "you">, string> = {
  linus: "King Linus the Ninth",
  hedwig: "Aunt Hedwig",
  pike: "Baron Pike",
  olga: "Olga, the nurse",
  silas: "Silas, the coachman",
  wick: "Wick, the lamplighter",
  dot: "Dot, the baker",
  queen: "Queen Ottoline",
  general: "General Brack",
  duke: "Duke Sanderling",
  marta: "Marta, the cook",
  tilda: "Tilda, the washerwoman",
  jory: "Jory, the groom",
  fennel: "Fennel, the gardener",
  pim: "Pim, the Duke's page",
  dog: "Lord Biscuit",
};
export const ROOMS: Record<Room, string> = {
  nursery: "The nursery",
  coach: "The coach house",
  lamps: "The lamp room",
  bakery: "The bakery",
  study: "The empty study",
  gallery: "The gallery",
  laundry: "The laundry",
  kitchen: "The kitchen",
  garden: "The garden",
  stables: "The stables",
};
export const BATTLES: Record<Battle, string> = {
  bridge: "the Onion Bridge",
  hill: "Goose Hill",
  puddle: "the Long Puddle",
};
const DOORS: Record<Door, string> = { kitchen: "the kitchen door", roses: "the rose gate", chapel: "the chapel door" },
  TOASTS: Record<Toast, string> = {
    dog: "To Lord Biscuit, who never wanted anything from you but sausage.",
    cook: "To the kitchen, where the light goes on first and off last.",
    father: "To the old King, who fixed clocks badly and was missed on time.",
  };

/* ---------- the rooms: from outside, inside, and what goes into the notebook ---------- */
export interface Look {
  /** What can be seen from the corridor. */
  door: string;
  says: (f: Facts, s: State) => Line[];
  note: (f: Facts, s: State) => string;
}
const wax = (f: Facts): Line[] => [
  l(
    "tilda",
    "Cuffs tell you everything. Look at this wax. Somebody has been sealing letters at night.",
    "sly",
    `wax ${f.letter}`,
  ),
  f.letter === "test"
    ? l(
        "tilda",
        "Purple silk, that sleeve. There's only one person in this house who wears purple. And she never seals her own letters.",
      )
    : l("tilda", "Grey velvet, that sleeve. There's only one person in this house who strokes his own arm.", "sly"),
];
const waxNote = (f: Facts) =>
  f.letter === "test"
    ? "Fresh sealing wax on the Queen's own sleeve. She writes a letter and tells nobody."
    : "Fresh sealing wax on the Duke's sleeve. He writes letters at night.";
/** Whoever was in the laundry on Tuesday hears something new on Wednesday, and it says the same. */
const waxAgain = (f: Facts): Line[] =>
  f.letter === "test"
    ? [
        l("tilda", "That purple sleeve again, with fresh wax on it. A second night of it.", "sly", "wax test"),
        l("tilda", "She asked me if I ever open what I find in a pocket. I said no. She seemed quite pleased."),
      ]
    : [
        l("tilda", "That grey velvet sleeve again, with fresh wax on it. A second night of it.", "sly", "wax real"),
        l(
          "tilda",
          "I asked him who he writes to. “My aunt”, he said. Twenty years I've washed for him. He has no aunt.",
        ),
      ];
const waxNoteAgain = (f: Facts) =>
  f.letter === "test"
    ? "Wax on the Queen's sleeve again. She was pleased that Tilda never opens what she finds."
    : "Wax on the Duke's sleeve again. He writes to his aunt, he says. He has no aunt.";
const candles: Line[] = [
  l("", "The account book lies open. One line is longer than the others.", "calm", "book"),
  l("", "“Candles for the Duke's tower: 400 a month.” You know that tower. It is always dark."),
];
const toast = (f: Facts, who: "marta" | "fennel" | "jory"): Line[] =>
  f.toast === "dog"
    ? [
        l(who, "Speeches bore her to tears. The only one she listens to is Lord Biscuit, and he only says one word."),
        l(who, "When nobody's about, she tells that dog he's the best man at court.", "glad"),
      ]
    : f.toast === "cook"
      ? [
          l(
            who,
            "Late at night she sits in the kitchen, on the potato box, in her slippers. She says it's the only warm room.",
          ),
          l(who, "She once told me nobody ever thanks the people who light the fires. It bothers her.", "sad"),
        ]
      : [
          l(
            who,
            "Every evening at seven she winds up that awful clock. It was her father's. He repaired it himself.",
            "sad",
          ),
          l(who, "It's been wrong for eleven years. Don't laugh at it. The last one who laughed is a beekeeper now."),
        ];
const toastNote = (f: Facts) =>
  f.toast === "dog"
    ? "The Queen likes nobody's speeches. She thinks her dog is the best man at court."
    : f.toast === "cook"
      ? "The Queen sits in the kitchen at night. It bothers her that nobody thanks the people there."
      : "The Queen winds up her father's broken clock every evening. She misses him.";
/** The rooms that tell what the Queen would like to hear, in the order of the week. */
const FOND = ["2.stables", "3.garden", "5.kitchen", "6.kitchen"];
/** What somebody hears there who knows it already: two lines, and what goes into the notebook. */
const FONDER: Record<string, Record<Toast, [Line, Line, string]>> = {
  "3.garden": {
    dog: [
      l("fennel", "She walked the dog all round my roses last night and told him everything. He said “Woof”."),
      l("fennel", "She laughed so much that she had to sit down. No speech has ever managed that.", "glad"),
      "The Queen told her dog everything last night, out by the roses. He makes her laugh. Speeches don't.",
    ],
    cook: [
      l("fennel", "There was a light in the kitchen last night. It was her, peeling a potato. Badly."),
      l("fennel", "“Somebody does this every day”, she said, “and I never once said thank you.”", "sad"),
      "The Queen peeled a potato in the kitchen at night. She never thanked the people there, and she knows it.",
    ],
    father: [
      l("fennel", "At seven she stood at the window with that clock. It struck four, and she nodded."),
      l("fennel", "“He was so proud of it”, she said. I don't think she was talking to me.", "sad"),
      "At seven the Queen stood at the window with the clock and talked about her father.",
    ],
  },
  "5.kitchen": {
    dog: [
      l("marta", "She came down to order a sausage for the dog. Her own supper she forgot.", "laugh"),
      l("marta", "The speeches for tomorrow lie on her desk. She hasn't opened a single one."),
      "The Queen orders the dog's sausage herself. The speeches for Sunday she hasn't even opened.",
    ],
    cook: [
      l("marta", "She sat on my potato box again last night. I pretended to be asleep.", "sly"),
      l("marta", "She folded my apron and whispered “thank you”. She thinks nobody heard it.", "sad"),
      "The Queen whispered a thank-you in the kitchen last night. She thinks nobody heard it.",
    ],
    father: [
      l("marta", "That clock stopped last night. Nobody in the house dared to breathe until it went again.", "shock"),
      l("marta", "Somebody offered to have it mended. “My father has mended it”, she said, and that was that."),
      "Nobody else may mend the Queen's clock. Her father has mended it, and that's that.",
    ],
  },
  "6.kitchen": {
    dog: [
      l("marta", "The dog gets a plate of his own at the high table tonight. Her orders.", "laugh"),
      l("marta", "“Then there's at least one guest who won't make a speech”, she said."),
      "The dog has a plate at the high table tonight: the one guest who won't make a speech.",
    ],
    cook: [
      l("marta", "She was here at five this morning and asked for all our names. All of them.", "shock"),
      l("marta", "“Somebody ought to say that out loud for once”, she said. Then they called her away."),
      "The Queen asked for the names of everybody in the kitchen. Somebody ought to thank them out loud, she says.",
    ],
    father: [
      l("marta", "The clock stands on the high table tonight. In the old King's place.", "sad"),
      l("marta", "Sixty guests, and she says it's one too few."),
      "Her father's clock stands in his place at the table tonight. Sixty guests, and one too few, says the Queen.",
    ],
  },
};
const knows = (s: State, room: string) => been(s, ...FOND.slice(0, FOND.indexOf(room))),
  fond = (room: string, who: "marta" | "fennel"): Pick<Look, "says" | "note"> => ({
    says: (f, s) => (knows(s, room) ? (FONDER[room][f.toast].slice(0, 2) as Line[]) : toast(f, who)),
    note: (f, s) => (knows(s, room) ? FONDER[room][f.toast][2] : toastNote(f)),
  });
export const LOOKS: Record<string, Look> = {
  /* Monday */
  "0.gallery": {
    door: "Dusty portraits of the Queen, a whole wall of them.",
    says: (f) => [
      l(
        "",
        "Eleven portraits of the Queen. In ten of them she looks like somebody waiting for a tooth to be pulled.",
        "calm",
        "portraits",
      ),
      l("", "In one she smiles. She was allowed to choose her own sash for it.", "calm", `portrait ${f.loves}`),
    ],
    note: (f) => `In the only portrait in which she smiles, the Queen wears a ${f.loves} sash.`,
  },
  "0.laundry": {
    door: "Somebody scrubs, and swears softly.",
    says: (f) => [
      l(
        "tilda",
        "You're the new one? Then look at this. It was a very fine coat yesterday.",
        "cross",
        `coat ${f.hates}`,
      ),
      l(
        "tilda",
        "He came in, she saw it, she threw a slipper. He's fine. The coat isn't. It wasn't the first in that colour, either.",
      ),
    ],
    note: (f) => `The Queen threw a slipper at somebody in a ${f.hates} coat. Not for the first time.`,
  },
  "0.kitchen": {
    door: "It smells of soup, and Marta is telling a story.",
    says: (f) =>
      f.bow === "nod"
        ? [
            l(
              "marta",
              "The last one bowed so low that he put his head in her tea. She asked if anybody had ordered a carpet.",
              "laugh",
            ),
            l("marta", "She likes to see faces, not the backs of necks. Now eat something, you're all elbows."),
          ]
        : [
            l(
              "marta",
              "The last one just nodded at her. She asked if his back was broken. Then she asked if he would like it to be.",
              "laugh",
            ),
            l(
              "marta",
              "She's particular about bowing, that one. Her mother measured it with a stick. Now eat something.",
            ),
          ],
    note: (f) =>
      f.bow === "nod"
        ? "The Queen called somebody a carpet because he bowed too low. She likes to see faces."
        : "Somebody only nodded to the Queen. She asked if his back was broken.",
  },
  "0.garden": {
    door: "Fennel cuts roses. A plaster on every finger.",
    says: (f) =>
      f.ear === "plain"
        ? [
            l("fennel", "I told her the roses looked pale next to her. She made me hold them. By the thorns.", "sad"),
            l("fennel", "Then I said she had soil on her nose. She laughed for the first time since March."),
          ]
        : [
            l(
              "fennel",
              "I told her the truth: that she looked tired. She made me count the thorns on forty roses. By hand.",
              "sad",
            ),
            l("fennel", "The apprentice said she looked like the first day of May. He got a cake. A whole one."),
          ],
    note: (f) =>
      f.ear === "plain"
        ? "Fennel flattered the Queen and got the thorns. He told her the truth and she laughed."
        : "Fennel told the Queen that she looked tired and got the thorns. His apprentice flattered her and got a cake.",
  },
  /* Tuesday */
  "1.stables": {
    door: "Jory brushes the General's horse. It wears medals.",
    says: (f) => [
      l(
        "jory",
        `The biggest one is from ${BATTLES[f.proud]}. He tells it to the horse every evening. The horse knows it by heart.`,
        "glad",
        "horse",
      ),
      l("jory", "If somebody asks him for that one, he's happy for a week. Then we all get apples."),
    ],
    note: (f) => `The General is proudest of ${BATTLES[f.proud]}. He tells it to his horse.`,
  },
  "1.gallery": {
    door: "A painting of a battle hangs with its face to the wall.",
    says: (f) => [
      l(
        "",
        "Three battles, three paintings. The General turned one of them round himself. The nail is still warm.",
        "calm",
        `battle ${f.lost}`,
      ),
      l("", `On the back it says “${cap(BATTLES[f.lost])}”, and below, very small: “We don't talk about it.”`),
    ],
    note: (f) => `The General turned the painting of ${BATTLES[f.lost]} to the wall. “We don't talk about it.”`,
  },
  "1.kitchen": {
    door: "Something green is boiling over. Marta stands well back.",
    says: (f) => [
      l("marta", "The General's nettle brew. He makes it himself. It took the paint off that spoon.", "shock", "brew"),
      f.cup === "empty"
        ? l(
            "marta",
            "A captain poured his into a plant last week. He's a private now. So is the plant. Whoever finishes the cup is a hero.",
          )
        : l(
            "marta",
            "A captain drank it all and said it was lovely. “A liar!” said the General. “It's horrible! I test people with it!”",
          ),
    ],
    note: (f) =>
      f.cup === "empty"
        ? "Whoever empties the General's cup of nettle brew is a hero. A captain who didn't is a private now."
        : "The General knows that his nettle brew is horrible. He tests with it who dares to say so.",
  },
  "1.laundry": {
    door: "Tilda holds a sleeve against the light and whistles.",
    says: wax,
    note: waxNote,
  },
  /* Wednesday */
  "2.garden": {
    door: "Through the hedge you see Pim, the Duke's page.",
    says: (f) =>
      f.spy
        ? [
            l("pim", "I'm practising. Standing still, behind a curtain. With a pencil. It's for a tea party.", "calm"),
            l("fennel", "He has been at it since six. Now what sort of tea party needs that?"),
          ]
        : [
            l("pim", "I've got the afternoon off! The Duke says he wants to be alone with his guest today.", "glad"),
            l("fennel", "He's going to catch frogs. I'm to say he's studying."),
          ],
    note: (f) =>
      f.spy
        ? "Pim practises standing behind a curtain with a pencil, for the Duke's tea."
        : "Pim has the afternoon off. The Duke will really be alone at tea.",
  },
  "2.laundry": {
    door: "Tilda has a sleeve and a question.",
    says: (f, s) => (been(s, "1.laundry") ? waxAgain(f) : wax(f)),
    note: (f, s) => (been(s, "1.laundry") ? waxNoteAgain(f) : waxNote(f)),
  },
  "2.kitchen": {
    door: "Marta argues with a bill as long as she is.",
    says: () => [
      l(
        "marta",
        "Four hundred candles a month for the Duke's tower! I could feed the regiment with that.",
        "cross",
        "book",
      ),
      l("marta", "And have you ever seen a light up there? No. So where does all that money go?"),
    ],
    note: () => "The Duke bills 400 candles a month for his tower, and it is always dark.",
  },
  "2.stables": {
    door: "Jory sits on a bucket, and Lord Biscuit sits on Jory.",
    says: (f) => toast(f, "jory"),
    note: toastNote,
  },
  /* Thursday */
  "3.gallery": {
    door: "The treasurer is at lunch. His big book is open.",
    says: () => candles,
    note: () => "In the account book: 400 candles a month for the Duke's tower. It is always dark.",
  },
  "3.kitchen": {
    door: "The General came to breakfast whistling.",
    says: (_f, s) =>
      has(s, "lie")
        ? [
            l(
              "marta",
              "He wants to thank the Queen today, in front of everybody. For the nice thing she said. What nice thing?",
              "shock",
            ),
            l("marta", "If it comes to that, say it was you. She forgives a mistake. She never forgave two in a row."),
          ]
        : [
            l("marta", "He likes you, I think. He asked if you eat enough. From him that's a poem.", "glad"),
            l(
              "marta",
              "They'll both want money today, and both will look at you. Whoever finds enough for two is a wizard.",
            ),
          ],
    note: (_f, s) =>
      has(s, "lie")
        ? "The General will thank the Queen today for your lie. She forgives one mistake, never two in a row."
        : "The Queen and the General both want money today. Somebody would have to find enough for two.",
  },
  "3.garden": {
    door: "Fennel saw the Queen last night and wants to tell.",
    ...fond("3.garden", "fennel"),
  },
  "3.stables": {
    door: "Forty pairs of boots, and you can see through them.",
    says: () => [
      l(
        "jory",
        "The General wants boots for his people. The Queen wants a roof for the school. There's money for one.",
        "sad",
        "boots",
      ),
      l("jory", "Neither is wrong, that's the bad thing. Unless somebody finds out who else is eating from that pot."),
    ],
    note: () =>
      "Boots for the soldiers or a roof for the school: neither is wrong. Somebody else must be wasting money.",
  },
  /* Friday */
  "4.garden": {
    door: "A magpie laughs at you from the old pear tree.",
    says: (f) => [
      l("", "You climb up. It's a very tidy nest.", "calm", f.thief === "magpie" ? "nest seal" : "nest"),
      f.thief === "magpie"
        ? l("", "Two buttons, a thimble, and something round and golden with a crown on it.")
        : l("", "Two buttons, a thimble, and a magpie who feels insulted."),
    ],
    note: (f) =>
      f.thief === "magpie"
        ? "Something round and golden with a crown on it lies in the magpie's nest."
        : "There are only buttons in the magpie's nest.",
  },
  "4.laundry": {
    door: "The gloves of the whole house hang on the line.",
    says: (f) => [
      l(
        "tilda",
        "The Duke's valet brought these. In a hurry, and he never hurries.",
        "sly",
        f.thief === "valet" ? "gloves gold" : "gloves",
      ),
      f.thief === "valet"
        ? l("tilda", "Gold dust on the fingertips. The valet doesn't own anything gold. Not that I know of.")
        : l("tilda", "Jam. Only jam. I was hoping for something better, too.", "sad"),
    ],
    note: (f) =>
      f.thief === "valet"
        ? "The gloves of the Duke's valet have gold dust on the fingertips."
        : "On the gloves of the Duke's valet there is only jam.",
  },
  "4.stables": {
    door: "Jory looks at the legs of the General's table.",
    says: (f) =>
      f.thief === "general"
        ? [
            l(
              "jory",
              "It wobbled for nine years. Since last night it stands like a rock. He's so proud of it.",
              "glad",
              "table seal",
            ),
            l("jory", "He put “some round thing” under the leg, he says. It was just lying about."),
          ]
        : [
            l(
              "jory",
              "It has wobbled for nine years, and it still wobbles. He says it keeps him awake.",
              "calm",
              "table",
            ),
            l("jory", "He put his hat under the leg last night. It didn't help. Now the hat's flat as well."),
          ],
    note: (f) =>
      f.thief === "general"
        ? "The General's table doesn't wobble any more. He put “some round thing” under the leg."
        : "The General's table still wobbles, even with his hat under the leg.",
  },
  "4.kitchen": {
    door: "Pim eats like somebody with a bad conscience.",
    says: (_f, s) =>
      has(s, "mocked")
        ? [
            l(
              "pim",
              "I wrote it all down. What you said on Wednesday. The Duke wants to read it out today. I'm sorry.",
              "sad",
            ),
            l(
              "marta",
              "Then don't you say it isn't true. The boy has beautiful handwriting. Everybody can read it.",
              "cross",
            ),
          ]
        : [
            l("pim", "The seal was there at supper. I saw it. It rolled when the General banged on the table.", "calm"),
            l(
              "marta",
              "So it's in somebody's pocket, under something, or up a tree. Those are the three places for lost things.",
            ),
          ],
    note: (_f, s) =>
      has(s, "mocked")
        ? "Pim wrote down what you said about the Queen on Wednesday. The Duke will read it out. Everybody knows Pim's handwriting."
        : "The seal rolled off the table at supper. It's in a pocket, under something, or up a tree.",
  },
  /* Saturday */
  "5.garden": {
    door: "Two shadows on the path. One of them is yours.",
    says: (f) =>
      f.watched
        ? [
            l(
              "fennel",
              "Don't turn round. The Duke's page is behind the third bush. He has been behind you since breakfast.",
              "shock",
            ),
            l("fennel", "Whatever door you go through today, the Duke will know it before your tea is cold."),
          ]
        : [
            l(
              "fennel",
              "That's only the scarecrow. I put it there so the Duke's page gets a fright. He's gone home with a cold.",
              "laugh",
            ),
            l("fennel", "Nobody behind you today. You could walk up to the throne with a drum."),
          ],
    note: (f) =>
      f.watched
        ? "The Duke's page follows you wherever you go today."
        : "Nobody follows you today. The Duke's page is at home with a cold.",
  },
  "5.laundry": {
    door: "Tilda counts twelve jackets that belong to nobody.",
    says: (f) => [
      l(
        "tilda",
        "Twelve new jackets for the feast, and we have no twelve new servants. They came back dirty from a “rehearsal”.",
        "sly",
        `jacket ${f.door}`,
      ),
      f.door === "kitchen"
        ? l("tilda", "Flour on the shoulders. All twelve. Now where do you get flour on your shoulders?")
        : f.door === "roses"
          ? l("tilda", "Thorns in the sleeves. All twelve. Now where do you get thorns in your sleeves?")
          : l("tilda", "Candle wax and cobwebs. All twelve. Now where do you get cobwebs in your hair?"),
    ],
    note: (f) =>
      `Twelve jackets for false servants, and all of them have ${f.door === "kitchen" ? "flour on the shoulders" : f.door === "roses" ? "thorns in the sleeves" : "candle wax and cobwebs on them"}.`,
  },
  "5.stables": {
    door: "Fresh hoof prints, and none of our horses is wet.",
    says: (f) => [
      l(
        "jory",
        "Somebody rode around the house last night and stopped once. Three times past everything, then he got off.",
        "calm",
      ),
      l(
        "jory",
        f.door === "kitchen"
          ? "He got off where the hens sleep. They haven't laid an egg since."
          : f.door === "roses"
            ? "He got off where it smells sweet. His horse ate half a bush."
            : "He got off where the bell hangs. It rang once, all by itself, at two in the morning.",
      ),
    ],
    note: (f) =>
      `A stranger got off his horse last night ${f.door === "kitchen" ? "where the hens sleep, behind the kitchen" : f.door === "roses" ? "at the rose bushes" : "below the chapel bell"}.`,
  },
  "5.kitchen": {
    door: "Marta writes the menu and hums something sad.",
    ...fond("5.kitchen", "marta"),
  },
  /* Sunday */
  "6.gallery": {
    door: "The portraits have been dusted for the feast.",
    says: (f) => [
      l(
        "",
        "Ten times the toothache, once the smile. You look at that one a little longer.",
        "calm",
        `portrait ${f.loves}`,
      ),
    ],
    note: (f) => `The Queen smiles in the portrait with the ${f.loves} sash.`,
  },
  "6.laundry": {
    door: "Tilda irons, and there's a steaming heap of coats.",
    says: (f) => [
      l("tilda", "Still not clean. I'll make a cushion of it. For the dog.", "cross", `coat ${f.hates}`),
      l("tilda", `And the General sends his ${f.sash} sash down every morning. He'd marry it if he could.`, "laugh"),
    ],
    note: (f) => `The Queen can't stand ${f.hates}. The General loves his ${f.sash} sash.`,
  },
  "6.kitchen": {
    door: "Nobody has time in here. Marta has time for you.",
    ...fond("6.kitchen", "marta"),
  },
};

/* ---------- the week ---------- */
const COAT: Record<Colour, string> = {
  red: "The red coat",
  blue: "The blue coat",
  green: "The green coat",
  yellow: "The yellow coat",
};
export const beats: Beat[] = [
  /* ===== Monday ===== */
  {
    kind: "scene",
    day: 0,
    id: "start",
    place: "corridor",
    lines: () => [
      l(
        "marta",
        "The Queen's companion has run off with a juggler. She needs a new one, and she needs it now.",
        "shock",
      ),
      l("marta", "You were the first person in the corridor. So it's you. Until Sunday, or until she throws you out."),
      l("marta", "On Sunday is the great feast. Whoever still stands next to her then can wish for something.", "sly"),
    ],
  },
  {
    kind: "rooms",
    day: 0,
    id: "mon",
    visits: 2,
    lines: [l("", "The Queen calls you in an hour. Time for two rooms: somebody always knows something.")],
    rooms: ["gallery", "laundry", "kitchen", "garden"],
  },
  {
    kind: "choice",
    day: 0,
    id: "coat",
    place: "corridor",
    then: "throne",
    ask: () => [l("", "“You can't go in like that!” Four coats, one hook each. Which one?")],
    options: ({ f }) =>
      (["red", "blue", "green", "yellow"] as Colour[]).map((c) => ({
        id: c,
        coat: c,
        text: COAT[c],
        ...(c === f.loves ? { q: 2 } : c === f.hates ? { q: -2 } : c === f.sash ? { g: 1 } : {}),
        says:
          c === f.loves
            ? [l("queen", "Oh. Somebody with eyes in their head. Turn round once. Good.", "glad")]
            : c === f.hates
              ? [
                  l("queen", `${cap(c)}. Again. Is it a conspiracy?`, "rage"),
                  l("", "Something flies past your ear. It was a slipper."),
                ]
              : c === f.sash
                ? [
                    l("general", "Ha! The colour of my regiment! At last somebody with taste!", "laugh"),
                    l("queen", "Yes, yes, General. It's a coat.", "calm"),
                  ]
                : [l("queen", "A coat. Well, better than none.", "calm")],
      })),
    clues: ["0.gallery", "0.laundry"],
    missed: ({ f }) =>
      `Her one smiling portrait in the gallery had a ${f.loves} sash, and in the laundry hung a ${f.hates} coat with a slipper mark.`,
  },
  {
    kind: "choice",
    day: 0,
    id: "bow",
    place: "throne",
    ask: () => [l("", "The hall is very long and very quiet. Now you stand in front of her. How deep do you bow?")],
    options: ({ f }) => [
      {
        id: "nod",
        text: "Nod, and look at her",
        q: f.bow === "nod" ? 1 : -1,
        says:
          f.bow === "nod"
            ? [l("queen", "A face! How nice. I had forgotten what they look like from the front.", "glad")]
            : [l("queen", "Is your back broken? Would you like it to be?", "cross")],
      },
      {
        id: "bow",
        text: "Bow, not too deep",
        says: [l("queen", "Hm. Like everybody. You may get up.", "calm")],
      },
      {
        id: "floor",
        text: "Down to the floor",
        q: f.bow === "floor" ? 1 : -1,
        says:
          f.bow === "floor"
            ? [l("queen", "That is a bow. My mother would have put her stick away.", "glad")]
            : [l("queen", "Did somebody order a carpet?", "cross")],
      },
    ],
    clues: ["0.kitchen"],
    missed: ({ f }) =>
      f.bow === "nod"
        ? "Marta knew on Monday how the last one ended who bowed too low."
        : "Marta knew on Monday how the last one ended who only nodded.",
  },
  {
    kind: "choice",
    day: 0,
    id: "look",
    place: "throne",
    ask: () => [l("queen", "Come closer. I slept two hours, because of the dog. Now tell me: how do I look?", "tired")],
    options: ({ f }) => [
      {
        id: "sweet",
        text: "“Like the first day of May, Majesty.”",
        q: f.ear === "sweet" ? 1 : -1,
        says:
          f.ear === "sweet"
            ? [l("queen", "Nonsense. Say it again. Slower.", "glad")]
            : [l("queen", "I look like a wet owl. I own a mirror. Don't do that again.", "cross")],
      },
      {
        id: "plain",
        text: "“Tired, Majesty. And your crown is crooked.”",
        q: f.ear === "plain" ? 1 : -1,
        says:
          f.ear === "plain"
            ? [l("queen", "Ha! It is. Nobody told me, and I've been up since five.", "laugh")]
            : [l("queen", "I asked how I look. Not for a report.", "cross")],
      },
      {
        id: "dodge",
        text: "“Like a queen, Majesty.”",
        says: [l("queen", "That's not an answer. But it's a good way out of one.", "calm")],
      },
    ],
    clues: ["0.garden"],
    missed: ({ f }) =>
      f.ear === "plain"
        ? "Fennel had plasters on all his fingers because he had flattered her."
        : "Fennel had plasters on all his fingers because he had told her that she looked tired.",
  },
  {
    kind: "scene",
    day: 0,
    id: "secret",
    place: "throne",
    lines: () => [
      l(
        "queen",
        "Tomorrow you have breakfast with General Brack. He looks at everybody new. Do you know what he is?",
        "sly",
      ),
      l("queen", "A kettle. Loud, hot, and full of water. That stays between us two, yes?", "laugh"),
    ],
  },
  /* ===== Tuesday ===== */
  {
    kind: "rooms",
    day: 1,
    id: "tue",
    visits: 2,
    lines: [l("", "Breakfast with the General at nine. There's time for two rooms before.")],
    rooms: ["stables", "gallery", "kitchen", "laundry"],
  },
  {
    kind: "choice",
    day: 1,
    id: "battle",
    place: "salon",
    ask: () => [
      l(
        "general",
        "SIT! You're thin. Never mind, so was I. I shall tell you about one of my battles. Which one do you want?",
        "glad",
      ),
    ],
    options: ({ f }) =>
      (["bridge", "hill", "puddle"] as Battle[]).map((b) => ({
        id: b,
        text: `“${cap(BATTLES[b])}, please.”`,
        ...(b === f.proud ? { g: 2 } : b === f.lost ? { g: -2 } : {}),
        says:
          b === f.proud
            ? [
                l(
                  "general",
                  `${cap(BATTLES[b])}! You've HEARD of it! So there we stood, forty of us and one goat...`,
                  "laugh",
                ),
                l("", "It takes an hour. He wipes his eyes twice."),
              ]
            : b === f.lost
              ? [
                  l("general", "Who told you to say that? WHO?", "rage"),
                  l("", "He breaks a teaspoon in half without noticing it."),
                ]
              : [l("general", "That one? It rained. We won. Not much to tell. Eat your egg.", "calm")],
      })),
    clues: ["1.stables", "1.gallery"],
    missed: ({ f }) =>
      `His horse wore the medal from ${BATTLES[f.proud]}, and in the gallery he had turned ${BATTLES[f.lost]} to the wall.`,
  },
  {
    kind: "choice",
    day: 1,
    id: "cup",
    place: "salon",
    ask: () => [l("general", "And now a cup of my nettle brew! My own recipe! Well?", "sly")],
    options: ({ f }) => [
      {
        id: "empty",
        text: "Empty the cup",
        g: f.cup === "empty" ? 1 : -1,
        says:
          f.cup === "empty"
            ? [l("general", "All of it! And still standing! I've seen sergeants cry over that cup!", "laugh")]
            : [
                l(
                  "general",
                  "And you say nothing? It's HORRIBLE. I need people who tell me when it's horrible.",
                  "cross",
                ),
              ],
      },
      {
        id: "sip",
        text: "Take one very small sip",
        says: [l("general", "Hm. Careful one, are you. Well, somebody has to be.", "calm")],
      },
      {
        id: "no",
        text: "“No, thank you. It smells like a wet horse.”",
        g: f.cup === "no" ? 1 : -1,
        says:
          f.cup === "no"
            ? [l("general", "HA! It DOES! Eleven years, and you're the first who dares to say so!", "laugh")]
            : [l("general", "A wet horse. I see. My grandmother gave me this recipe.", "cross")],
      },
    ],
    clues: ["1.kitchen"],
    missed: ({ f }) =>
      f.cup === "empty"
        ? "Marta knew what happened to the captain who didn't finish his cup."
        : "Marta knew what happened to the captain who said that it was lovely.",
  },
  {
    kind: "choice",
    day: 1,
    id: "kettle",
    place: "salon",
    ask: () => [
      l(
        "general",
        "One more thing. You were with the Queen yesterday. What does she say about me? The TRUTH, now.",
        "sad",
      ),
    ],
    options: () => [
      {
        id: "truth",
        text: "“She calls you a kettle.”",
        q: -2,
        g: 1,
        says: [
          l("general", "A kettle. ... Well. At least you tell me.", "sad"),
          l("", "By noon the whole house knows it. By one, the Queen knows who told him."),
        ],
      },
      {
        id: "lie",
        text: "“That she couldn't do without you.”",
        g: 1,
        flag: "lie",
        says: [l("general", "She said THAT? ... Excuse me. The nettles. They get into the eyes.", "glad")],
      },
      {
        id: "quiet",
        text: "“She will tell you that herself, General.”",
        q: 1,
        says: [
          l("general", "So you can keep your mouth shut. Annoying. And quite right.", "calm"),
          l("", "The door wasn't quite closed. That evening the Queen sends you a pear."),
        ],
      },
    ],
    clues: ["secret"],
    missed: () => "The Queen had told you on Monday: “That stays between us two.”",
  },
  /* ===== Wednesday ===== */
  {
    kind: "rooms",
    day: 2,
    id: "wed",
    visits: 2,
    lines: [l("", "The Duke invites you to tea. He never invites anybody. Two rooms, then you must go.")],
    rooms: ["garden", "laundry", "kitchen", "stables"],
  },
  {
    kind: "choice",
    day: 2,
    id: "mock",
    place: "salon",
    ask: () => [
      l("duke", "My dear! Milk? Sugar? Tell me, quite between us: isn't that crown a little big for her?", "sly"),
    ],
    options: ({ f }) => [
      {
        id: "laugh",
        text: "Laugh. “She has to hold it on when she sneezes!”",
        d: 2,
        flag: f.spy ? "mocked" : undefined,
        says: f.spy
          ? [l("duke", "Delicious! How well you put it!", "laugh"), l("", "Behind the curtain a pencil scratches.")]
          : [l("duke", "Delicious! I see that we understand each other.", "laugh")],
      },
      {
        id: "defend",
        text: "“It fits her better than anybody else here.”",
        q: f.spy ? 1 : 0,
        d: -1,
        says: f.spy
          ? [
              l("duke", "How loyal. How very ... loyal.", "calm"),
              l("", "Behind the curtain somebody writes it down. Notes like that find their way to the Queen, too."),
            ]
          : [l("duke", "How loyal. What a pity that nobody hears it.", "sly")],
      },
      {
        id: "cake",
        text: "“Is that lemon cake?”",
        says: [l("duke", "It is. You are not as simple as you look, are you.", "calm")],
      },
    ],
    clues: ["2.garden"],
    missed: () => "In the garden Pim was practising to stand behind a curtain with a pencil.",
  },
  {
    kind: "choice",
    day: 2,
    id: "letter",
    place: "salon",
    then: "throne",
    ask: () => [
      l(
        "duke",
        "One little favour. This letter was left with me. It should go to the man at the old gate. Would you?",
        "sly",
        "letter",
      ),
      l("", "No name on it. The wax is still soft."),
    ],
    options: ({ f }) => {
      const test = f.letter === "test";
      return [
        {
          id: "carry",
          text: "Take it to the gate, closed",
          q: test ? 2 : -1,
          d: test ? 0 : 2,
          says: test
            ? [
                l("", "The man at the gate breaks the seal. The sheet is empty."),
                l("queen", "I wrote it myself. I wanted to see who opens it. You didn't.", "glad"),
              ]
            : [
                l("", "The man at the gate has a scar and very clean boots. He reads it, smiles, and burns it."),
                l("queen", "The guards say you carry letters to strangers now. How interesting.", "cross"),
              ],
        },
        {
          id: "open",
          text: "Open it, just a little",
          q: test ? -2 : 0,
          d: test ? 0 : -1,
          flag: test ? undefined : "knows",
          says: test
            ? [
                l("", "Inside is one line: “Curious, are we?” And below it, a crown."),
                l("queen", "I had hoped it wouldn't be you.", "sad"),
              ]
            : [
                l("", "“Sunday, at the toast. Twelve men. Wait until the light goes out.” No name."),
                l("", "You close it again as well as you can. It isn't very well."),
              ],
        },
        {
          id: "queen",
          text: "Take it to the Queen",
          q: test ? 0 : 2,
          d: test ? 0 : -2,
          says: test
            ? [l("queen", "You bring me my own letter. Well. It's better than reading it.", "calm")]
            : [
                l("queen", "This is the Duke's hand. “Sunday”, it says, and the rest is smudged. Thank you.", "shock"),
                l("queen", "We'll say nothing yet. But I shall not forget who brought it."),
              ],
        },
      ];
    },
    clues: ["1.laundry", "2.laundry"],
    same: true,
    missed: ({ f }) =>
      f.letter === "test"
        ? "In the laundry there was sealing wax on the Queen's own sleeve. The letter was hers."
        : "In the laundry there was sealing wax on the Duke's sleeve. The letter was his.",
  },
  /* ===== Thursday ===== */
  {
    kind: "rooms",
    day: 3,
    id: "thu",
    visits: 2,
    lines: [l("", "The council meets. The Queen wants one thing, the General another. Two rooms before noon.")],
    rooms: ["gallery", "kitchen", "garden", "stables"],
  },
  {
    kind: "choice",
    day: 3,
    id: "thanks",
    place: "council",
    when: (s) => has(s, "lie"),
    ask: () => [
      l(
        "general",
        "Majesty, before we begin: THANK YOU. For what you said about me. That you couldn't do without me.",
        "glad",
      ),
      l("queen", "That I said WHAT?", "shock"),
      l("", "Everybody looks at the General. Then everybody looks at you."),
    ],
    options: () => [
      {
        id: "own",
        text: "“I made it up. He looked so sad.”",
        q: -1,
        says: [
          l("general", "Made up. I see. ... It was a nice morning, all the same.", "sad"),
          l("queen", "Never put words in my mouth again. Not even good ones. Sit down.", "cross"),
        ],
      },
      {
        id: "insist",
        text: "“But Majesty, you did say it!”",
        q: -3,
        g: -1,
        says: [
          l("queen", "First you lie to him, and now you lie about me. To my face.", "rage"),
          l("general", "I'd rather be a kettle than a fool.", "cross"),
        ],
      },
    ],
    clues: ["3.kitchen"],
    missed: () => "It began with the lie on Tuesday. And Marta warned you: she forgives a mistake, never two in a row.",
  },
  {
    kind: "choice",
    day: 3,
    id: "council",
    place: "council",
    top: 4,
    ask: () => [
      l("queen", "The school needs a roof. The children write with umbrellas in their hands.", "cross"),
      l("general", "My people need BOOTS! They march in their own footprints!", "cross"),
      l("queen", "There's money for one. You there. What would you do?", "calm"),
    ],
    options: (s) => [
      {
        id: "roof",
        text: "“The roof. Children first.”",
        q: 1,
        g: -2,
        says: [
          l("queen", "There. Even my companion sees it.", "glad"),
          l("general", "Then we shall march barefoot. In SILENCE.", "sad"),
        ],
      },
      {
        id: "boots",
        text: "“The boots. Winter is coming.”",
        q: -2,
        g: 1,
        says: [
          l("general", "HEAR, hear!", "laugh"),
          l("queen", "Then I shall tell the children that it was your idea. You may come along.", "cross"),
        ],
      },
      ...(been(s, "2.kitchen", "3.gallery")
        ? [
            {
              id: "candles",
              text: "“Both. Out of the Duke's candles.”",
              q: 2,
              g: 2,
              d: -2,
              says: [
                l("", "“Four hundred candles a month”, you say, “for a tower that is always dark.”"),
                l("duke", "I ... read a great deal. With my eyes closed.", "shock"),
                l("queen", "Then you won't miss them. A roof AND boots. Next!", "laugh"),
              ],
            },
          ]
        : []),
      {
        id: "silent",
        text: "“I'd rather not say.”",
        q: -1,
        g: -1,
        says: [l("queen", "I didn't ask what you'd rather.", "cross"), l("general", "Hmpf!", "cross")],
      },
    ],
    clues: ["2.kitchen", "3.gallery"],
    same: true,
    missed: () =>
      "There was enough for both: the Duke's 400 candles a month. It stood in the treasurer's book, and on Marta's bill.",
  },
  /* ===== Friday ===== */
  {
    kind: "scene",
    day: 4,
    id: "gone",
    place: "throne",
    lines: () => [
      l(
        "queen",
        "The royal seal is gone! It was on the table last night. Without it nothing I sign counts for anything!",
        "rage",
        "seal",
      ),
      l("queen", "You have until noon. Bring me a name. The right one.", "cross"),
    ],
  },
  {
    kind: "rooms",
    day: 4,
    id: "fri",
    visits: 2,
    lines: [l("", "The seal: small, round and golden. Two rooms until noon.")],
    rooms: ["garden", "laundry", "stables", "kitchen"],
  },
  {
    kind: "choice",
    day: 4,
    id: "seal",
    place: "throne",
    ask: () => [l("queen", "Well? Who has my seal?", "cross")],
    options: ({ f }) => [
      {
        id: "magpie",
        text: "“The magpie in the pear tree.”",
        q: f.thief === "magpie" ? 2 : -1,
        says:
          f.thief === "magpie"
            ? [
                l("fennel", "It's there, Majesty! And two buttons, and my thimble!", "glad"),
                l("queen", "Robbed by a bird. Good eyes. I like people with good eyes.", "laugh"),
              ]
            : [
                l("", "Fennel climbs up. Fennel climbs down. Fennel shakes his head."),
                l("queen", "Now you have insulted a bird.", "cross"),
              ],
      },
      {
        id: "valet",
        text: "“The Duke's valet.”",
        q: f.thief === "valet" ? 2 : -1,
        d: -1,
        says:
          f.thief === "valet"
            ? [
                l("", "They turn his pockets out. Something round falls on the marble and rolls and rolls."),
                l("duke", "My own valet! I'm speechless! He's dismissed! I'm speechless!", "shock"),
                l("queen", "You don't sound it. You there: well done.", "glad"),
              ]
            : [
                l("", "They turn his pockets out. A comb, and half a jam biscuit."),
                l("queen", "He's crying. Say that you're sorry.", "cross"),
              ],
      },
      {
        id: "general",
        text: "“Lift the General's table, please.”",
        q: f.thief === "general" ? 2 : -1,
        g: f.thief === "general" ? 0 : -2,
        says:
          f.thief === "general"
            ? [
                l("general", "THAT'S the seal? I thought it was a lid! It's an excellent lid!", "shock"),
                l("queen", "Nine years I hear about that table. NINE. Well found.", "laugh"),
              ]
            : [
                l("", "They lift the table. There's a flat hat under it. Nothing else."),
                l("general", "You take me for a THIEF?", "rage"),
              ],
      },
      {
        id: "dunno",
        text: "“I don't know, Majesty.”",
        says: [l("queen", "At least you don't accuse just anybody. It turned up in the soup, in the end.", "calm")],
      },
    ],
    clues: ["4.garden", "4.laundry", "4.stables"],
    missed: ({ f }) =>
      f.thief === "magpie"
        ? "Something golden with a crown on it lay in the magpie's nest."
        : f.thief === "valet"
          ? "The valet's gloves in the laundry had gold dust on the fingertips."
          : "At the stables stood the General's table, which suddenly didn't wobble any more.",
  },
  {
    kind: "choice",
    day: 4,
    id: "notes",
    place: "throne",
    when: (s) => has(s, "mocked"),
    ask: () => [
      l(
        "duke",
        "While we're all here: something to laugh about! “She has to hold it on when she sneezes.” Guess who said that?",
        "sly",
        "notes",
      ),
      l("queen", "Who?", "cross"),
    ],
    options: () => [
      {
        id: "own",
        text: "“I did. It was cheap, and I'm sorry.”",
        q: -1,
        says: [
          l(
            "queen",
            "It was. ... I do hold it on when I sneeze. Don't tell me who listens behind curtains, Duke.",
            "calm",
          ),
        ],
      },
      {
        id: "deny",
        text: "“I never said that!”",
        q: -3,
        says: [
          l("pim", "I'm sorry. It's my handwriting. I have to write what I hear.", "sad"),
          l("queen", "A joke I can forgive. But not being taken for a fool.", "rage"),
        ],
      },
    ],
    clues: ["4.kitchen"],
    missed: () =>
      "It began with the joke on Wednesday. And Pim said in the kitchen that he had written everything down.",
  },
  /* ===== Saturday ===== */
  {
    kind: "choice",
    day: 5,
    id: "offer",
    place: "corridor",
    ask: (s) => [
      l(
        "duke",
        "Tomorrow at the toast you stand next to the big candle. Be a little clumsy. Let it go out. That's all.",
        "sly",
      ),
      l(
        "duke",
        has(s, "knows")
          ? "On Monday somebody new will sit on that throne. I never forget a friend."
          : "On Monday I'll have a very comfortable chair to give away. I never forget a friend.",
        "sly",
      ),
    ],
    options: (s) => [
      {
        id: "accept",
        text: "“How comfortable?”",
        d: 2,
        flag: "traitor",
        says: [l("duke", "Velvet, my dear. Velvet.", "laugh")],
      },
      {
        id: "pretend",
        text: "Say yes, and mean no",
        d: s.d >= 0 ? 0 : -1,
        flag: s.d >= 0 ? "pretend" : undefined,
        says:
          s.d >= 0
            ? [
                l("duke", "I knew it. One always knows one's own kind.", "glad"),
                l("", "He pats your shoulder. You'd like to wash the shoulder."),
              ]
            : [
                l("duke", "You? After all you've said about me? No, my dear. You're a very bad liar.", "cross"),
                l("", "He walks away humming. He'll do it without you."),
              ],
      },
      {
        id: "refuse",
        text: "“Find somebody else.”",
        d: -2,
        says: [l("duke", "What a pity. I'd be careful on the stairs, if I were you.", "cross")],
      },
    ],
    clues: ["offer"],
    missed: () => "The Duke smiled a little too much, all week long.",
  },
  {
    kind: "rooms",
    day: 5,
    id: "sat",
    visits: 2,
    lines: [l("", "Twelve men, one candle, tomorrow night. There's time for two rooms before supper.")],
    rooms: ["garden", "laundry", "stables", "kitchen"],
  },
  {
    kind: "choice",
    day: 5,
    id: "tell",
    place: "corridor",
    when: (s) => !has(s, "traitor"),
    ask: () => [l("", "You know that something will happen tomorrow. Who hears it from you?")],
    options: (s) => {
      const w = s.f.watched;
      return [
        {
          id: "queen",
          text: "Go to the Queen, at once",
          q: w ? -1 : s.q >= 2 ? 1 : 0,
          flag: !w && s.q >= 2 ? "believed" : undefined,
          says: w
            ? [
                l("", "When you come to her door, the Duke is already there. “Beware of that one, Majesty”, he says."),
                l("queen", "Is this about the two of you? I have a feast to prepare.", "cross"),
              ]
            : s.q >= 2
              ? [l("queen", "Sit down. From the beginning. And lock that door.", "shock")]
              : [
                  l(
                    "queen",
                    "The Duke, a traitor? You've been here for six days. He has been here for thirty years.",
                    "calm",
                  ),
                ],
        },
        {
          id: "general",
          text: "Go to the General, at once",
          g: w ? -1 : s.g >= 2 ? 1 : 0,
          flag: !w && s.g >= 2 ? "believed" : undefined,
          says: w
            ? [
                l("", "The General shouts “A PLOT?” so that the windows shake. A page runs off from under them."),
                l("general", "Now they know that we know. THAT was stupid. Of us both.", "sad"),
              ]
            : s.g >= 2
              ? [
                  l(
                    "general",
                    "I KNEW it! Never trust a man with clean boots! Twenty of my best, and nobody hears a thing!",
                    "glad",
                  ),
                ]
              : [l("general", "Plots, plots. Everybody sees plots. Eat something.", "calm")],
        },
        {
          id: "soup",
          text: "Write it down, and Marta puts it under the Queen's soup",
          flag: s.q >= 0 ? "believed" : undefined,
          says:
            s.q >= 0
              ? [
                  l("marta", "Under the bowl. She always looks if I've hidden a biscuit there.", "sly"),
                  l("", "The bowl comes back empty. On the note stands: “Understood. O.”"),
                ]
              : [l("", "The bowl comes back full. She didn't touch anything that has to do with you.")],
        },
        {
          id: "nobody",
          text: "Nobody. It's not my business",
          q: -1,
          says: [l("", "You sleep badly. So does the dog. So does the Queen, and she wonders why you look away.")],
        },
      ];
    },
    clues: ["5.garden"],
    missed: ({ f }) =>
      f.watched
        ? "Fennel saw it on Saturday: the Duke's page was following you. The soup would have been quiet enough."
        : "On Saturday nobody followed you. Fennel knew it. Whoever trusted you would have listened.",
  },
  {
    kind: "choice",
    day: 5,
    id: "door",
    place: "corridor",
    when: (s) => has(s, "believed"),
    ask: () => [
      l(
        "general",
        "Three doors, and I can hide my people behind ONE without anybody noticing. Which one do they come through?",
        "calm",
      ),
    ],
    options: ({ f }) =>
      (["kitchen", "roses", "chapel"] as Door[]).map((d) => ({
        id: d,
        text: cap(DOORS[d]),
        flag: d === f.door ? "foiled" : undefined,
        says: [
          l(
            "general",
            `${cap(DOORS[d])}. Good. If you're wrong, we'll be standing there very bravely in the dark.`,
            "calm",
          ),
        ],
      })),
    clues: ["5.laundry", "5.stables"],
    missed: ({ f }) =>
      `The twelve jackets in the laundry had ${f.door === "kitchen" ? "flour on them. They came through the kitchen" : f.door === "roses" ? "thorns in them. They came through the rose gate" : "wax and cobwebs on them. They came through the chapel"}.`,
  },
  /* ===== Sunday ===== */
  {
    kind: "rooms",
    day: 6,
    id: "sun",
    visits: 1,
    lines: [l("", "The feast. It smells of roast and floor polish. There's time for one last room.")],
    rooms: ["gallery", "laundry", "kitchen"],
  },
  {
    kind: "choice",
    day: 6,
    id: "coat2",
    place: "corridor",
    then: "hall",
    ask: () => [l("", "Four coats, one hook each. This time everybody will be looking.")],
    options: ({ f }) =>
      (["red", "blue", "green", "yellow"] as Colour[]).map((c) => ({
        id: c,
        coat: c,
        text: COAT[c],
        ...(c === f.loves ? { q: 1 } : c === f.hates ? { q: -2 } : c === f.sash ? { g: 1 } : {}),
        says:
          c === f.loves
            ? [l("queen", "Somebody listens in this house. Come and stand on my left.", "glad")]
            : c === f.hates
              ? [l("queen", `${cap(c)}. On my feast. I have only one slipper left, or else.`, "rage")]
              : c === f.sash
                ? [l("general", "MY colour! At the QUEEN'S table! Did you all see that?", "laugh")]
                : [l("queen", "Very neat. Stand there.", "calm")],
      })),
    clues: ["0.gallery", "0.laundry", "6.gallery", "6.laundry"],
    missed: ({ f }) =>
      `She smiles in ${f.loves}, and she throws slippers at ${f.hates}. That was so on Monday, and it still is.`,
  },
  {
    kind: "choice",
    day: 6,
    id: "toast",
    place: "hall",
    ask: () => [
      l(
        "",
        "Sixty guests, sixty glasses. The Queen has yawned through four speeches. Now somebody pushes you forward.",
      ),
      l("queen", "Ah. You. Say something. And make it short.", "tired"),
    ],
    options: ({ f }) =>
      (["dog", "cook", "father"] as Toast[]).map((t) => ({
        id: t,
        text: `“${TOASTS[t]}”`,
        q: t === f.toast ? 2 : 0,
        says:
          t === f.toast
            ? [
                l(
                  "queen",
                  t === "dog"
                    ? "To Biscuit. The only one here who has never made a speech."
                    : t === "cook"
                      ? "Get Marta up here. And everybody else from downstairs. NOW, before the soup is cold."
                      : "On time. ... Yes. He would have liked that one.",
                  t === "father" ? "sad" : "laugh",
                ),
                l("", "She empties her glass. For the first time tonight nobody has to tell the guests to clap."),
              ]
            : [l("queen", "Very nice. To that. Is there any more roast?", "calm")],
      })),
    clues: FOND,
    same: true,
    missed: ({ f }) => toastNote(f),
  },
  {
    kind: "choice",
    day: 6,
    id: "candle",
    place: "hall",
    when: (s) => has(s, "traitor") || has(s, "pretend"),
    ask: () => [
      l("", "The Duke raises his glass and looks at you. Next to your sleeve burns the big candle.", "calm", "candle"),
      l("duke", "To the light!", "sly"),
    ],
    options: (s) => {
      const f = has(s, "foiled");
      return [
        {
          id: "out",
          text: "Put it out",
          q: f ? 1 : 0,
          g: f ? 1 : 0,
          end: f ? undefined : has(s, "traitor") ? "duke" : "dungeon",
          says: f
            ? [
                l("", "It's dark. The door flies open. Twelve men rush in, and twenty close it behind them."),
                l("general", "GOOD EVENING, gentlemen!", "laugh"),
              ]
            : has(s, "traitor")
              ? [
                  l(
                    "",
                    "It's dark. Boots, a scream, a dog. When the light goes on again, the Duke is wearing the crown.",
                  ),
                ]
              : [
                  l("", "It's dark. The wrong door is guarded. Boots, a scream, and then the General finds a match."),
                  l("queen", "It was your hand on that candle. I saw it.", "sad"),
                ],
        },
        {
          id: "leave",
          text: "Leave it burning",
          q: has(s, "traitor") ? 0 : 0,
          d: -3,
          says: [
            l("duke", "To the LIGHT, I said.", "cross"),
            l("", "You look at him, and you hold your hand around the flame, so that nothing happens to it."),
          ],
        },
      ];
    },
    clues: ["offer", "5.laundry", "5.stables"],
    same: true,
    missed: ({ f }) =>
      `Nobody guarded the right door. They came through ${DOORS[f.door]}. On Saturday it could still be found out.`,
  },
  {
    kind: "scene",
    day: 6,
    id: "night",
    place: "hall",
    lines: (s) =>
      has(s, "foiled")
        ? [
            ...(has(s, "pretend")
              ? []
              : [
                  l(
                    "",
                    "The door flies open. Twelve men in servants' jackets. Behind them, twenty of the General's people close it.",
                  ),
                ]),
            l("general", "The right door! To the METRE! Duke, your guests are here!", "laugh"),
            l("duke", "I have never seen these gentlemen before. Good evening, Bruno.", "shock"),
            l("queen", "Take him away. Leave him one candle. Only one.", "calm"),
          ]
        : [
            l("", "Another door flies open. Twelve men in servants' jackets, and nobody there to stop them."),
            l("marta", "NOT IN MY DINING ROOM!", "rage"),
            l("", "The soup is very hot and there's a lot of it. Lord Biscuit takes care of the rest."),
            l(
              "queen",
              s.d > 0
                ? "The Duke has fled. And somebody here knew about it."
                : "The Duke has fled. That was close. Too close.",
              "tired",
            ),
          ],
  },
  {
    kind: "choice",
    day: 6,
    id: "wish",
    place: "hall",
    when: crowned,
    ask: () => [
      l("queen", "Six days ago you were the first person in the corridor. Best corridor I ever had.", "glad"),
      l("general", "What she MEANS is: thank you.", "laugh"),
      l("queen", "Wish for something.", "calm"),
    ],
    options: () => [
      {
        id: "seat",
        text: "“The chair next to you, Majesty.”",
        end: "seat",
        says: [l("queen", "It's hard, it's cold, and there's a draught. It's yours.", "laugh")],
      },
      {
        id: "inn",
        text: "“A stove of my own, and Marta's soup recipe.”",
        end: "inn",
        says: [
          l("marta", "You'll get the recipe. Without the secret. Nobody gets the secret.", "laugh"),
          l("queen", "Will there be a potato box to sit on?", "glad"),
        ],
      },
    ],
    clues: ["night"],
    missed: () => "",
  },
];

/* ---------- what could have been known ---------- */
/** For the end card: whether the best answer was in the notebook when it was asked for, and what was there or was missed.
    `s` is the week as it was at that moment. */
export const lesson = (b: Choice, s: State): { how: "notebook" | "missed" | "told"; t: string } => {
  const rooms = clueRooms(b),
    seen = rooms.filter((c) => s.seen.includes(c)),
    say = (c: string) => LOOKS[c].note(s.f, s),
    knew = (from: string[]) => enough(b, s, from, (c, f, at) => LOOKS[c].note(f, at));
  if (!rooms.length) return { how: "told", t: b.missed(s) };
  if (knew(seen))
    return { how: "notebook", t: b.same || seen.length === rooms.length ? b.missed(s) : seen.map(say).join(" ") };
  if (!seen.length) return { how: "missed", t: b.missed(s) };
  /* some of it was there: only the room that was missing, or all of them if it took more than one */
  const rest = rooms.filter((c) => !seen.includes(c)),
    one = rest.find((c) => knew([c])) ?? rest.find((c) => knew([...seen, c]));
  return {
    how: "missed",
    t: (one ? [one] : rest).map((c) => `${ROOMS[c.slice(2) as Room]}, ${DAYS[+c[0]]}. ${say(c)}`).join(" "),
  };
};

/* ---------- how it ends ---------- */
export const ENDS: Record<NearEnd, { name: string; stars: number; place: Place; cast: [Who, Mood][]; t: string }> = {
  scullery: {
    name: "Back in the kitchen",
    stars: 1,
    place: "kitchen",
    cast: [
      ["marta", "calm"],
      ["you", "sad"],
    ],
    t: "You peel onions again. Marta says it's the honest part of the house. The onions make you cry, and it's only the onions.",
  },
  goats: {
    name: "The northern border",
    stars: 1,
    place: "border",
    cast: [["you", "shock"]],
    t: "The General has found you a post with a lot of fresh air. You guard eleven goats. On quiet days they guard you.",
  },
  dungeon: {
    name: "Below the stairs",
    stars: 1,
    place: "dungeon",
    cast: [["you", "tired"]],
    t: "It's a small room, but nobody bows in it. The rat is called Otto. He has been here longer, and he lets you know.",
  },
  duke: {
    name: "The Duke's chair",
    stars: 1,
    place: "throne",
    cast: [
      ["you", "sad"],
      ["duke", "glad"],
    ],
    t: "The chair really is velvet. You sit in it all day, because nobody at court speaks to you. The Duke has started to count his friends. He counts you twice.",
  },
  spoons: {
    name: "Keeper of the spoons",
    stars: 2,
    place: "kitchen",
    cast: [
      ["you", "calm"],
      ["marta", "glad"],
    ],
    t: "Nobody hates you, and nobody quite remembers your name. There are 1,204 spoons. On Sundays you count them, and it's always right.",
  },
  captain: {
    name: "Captain, for some reason",
    stars: 2,
    place: "border",
    cast: [
      ["general", "laugh"],
      ["you", "tired"],
    ],
    t: "The General made you a captain because you're the only one who lets him finish. You've heard about that battle ninety times. You're beginning to like the goat.",
  },
  reader: {
    name: "The Queen's reader",
    stars: 2,
    place: "gallery",
    cast: [
      ["queen", "tired"],
      ["you", "glad"],
    ],
    t: "Every evening you read to the Queen. She falls asleep on page two and says next day that it was thrilling. In the new portrait she smiles.",
  },
  inn: {
    name: "The Potato Box",
    stars: 3,
    place: "kitchen",
    cast: [
      ["queen", "glad"],
      ["you", "laugh"],
      ["general", "cross"],
    ],
    t: "Your inn has six tables and one soup. On Thursdays a lady in slippers sits in the corner, and a loud man, and they argue about boots. They never pay. You never ask.",
  },
  seat: {
    name: "The chair next to the throne",
    stars: 3,
    place: "throne",
    cast: [
      ["queen", "laugh"],
      ["you", "sly"],
    ],
    t: "It's hard, it's cold, and there's a draught. When somebody new comes in and bows too low, or not low enough, you look at the Queen, and she looks at you.",
  },
};
