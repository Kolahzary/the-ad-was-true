// The words of the week across the river: a king who is nine, his aunt, and four servants, one of whom always lies.
// What is true and who says what is in abroad.ts, how it counts is in week.ts.
import { ABOUT, SAYS, SERVANTS, claim, could, crownedFar, worlds } from "./abroad.ts";
import type { Abroad, Topic } from "./abroad.ts";
import { DAYS, NAMES, ROOMS } from "./story.ts";
import { has } from "./week.ts";
import type { Beat, Choice, FarEnd, Line, Mood, Option, Place, Room, Servant, State, Who } from "./week.ts";
const l = (who: Who, t: string, mood?: Mood, show?: string): Line => ({ who, t, mood, show });
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const first = (w: Servant) => NAMES[w].split(",")[0];
const PLACES: Record<string, string> = { mill: "the old mill", oak: "the crooked oak", chapel: "the chapel" },
  HIDES: Record<string, string> = {
    boat: "in the old rowing boat",
    tree: "up in the apple tree",
    clock: "inside the big clock on the stairs",
  },
  NOVELS: Record<string, string> = {
    pirates: "The Pirate with the Umbrella",
    ghost: "The Ghost Who Had a Cold",
    cheese: "Murder at the Cheese Fair",
  },
  GIFTS: Record<string, string> = { frog: "the frog", kite: "the kite", drum: "the drum" },
  TRICKS: Record<string, string> = { ink: "the ink", page: "the pages", clock: "the clock in the tower" };

/* ---------- the rooms: `v` is what is said there, true or not. Nothing else may give a liar away ---------- */
interface Tale {
  door: string;
  says: (v: string) => Line[];
  note: (v: string) => string;
}
const TALES: Record<string, Tale> = {
  /* Monday */
  "0.nursery": {
    door: "Olga folds very small socks with crowns on them.",
    says: (v) =>
      v === "king"
        ? [
            l(
              "olga",
              "He's nine, but he's the King. Somebody shook his hand once, like a cousin's. He didn't speak all day.",
            ),
            l("olga", "So down you go, on your knee. He counts how long people stay there.", "glad"),
          ]
        : [
            l(
              "olga",
              "All day long they kneel. He told me once that he only knows people by the tops of their heads.",
              "sad",
            ),
            l("olga", "Give him your hand, like you would to anybody. Nobody ever does."),
          ],
    note: (v) =>
      v === "king"
        ? "The King wants people to kneel. No shaking hands."
        : "The King is tired of kneeling people. Shake his hand.",
  },
  "0.lamps": {
    door: "Forty lamps, and Wick, black up to the elbows.",
    says: (v) =>
      v === "king"
        ? [
            l(
              "wick",
              "I light his way at night. He practises being a king in front of the dark window. Very strict, he is.",
            ),
            l("wick", "Whoever doesn't kneel, he says, thinks he's only a child. So kneel."),
          ]
        : [
            l("wick", "I light his way at night. Yesterday he asked me what a handshake feels like. A king!", "sad"),
            l("wick", "I showed him. Now he has soot on his sleeve and won't let them wash it."),
          ],
    note: (v) =>
      v === "king"
        ? "Whoever doesn't kneel takes the King for a child, and he minds."
        : "The King would love to shake somebody's hand.",
  },
  "0.coach": {
    door: "Silas polishes a coach that is taller than the gate.",
    says: (v) => [
      l("silas", "Three presents in your trunk? I've driven that boy since he was four. I know what he looks at."),
      v === "frog"
        ? l("silas", "I have to stop at every pond. He gets out and talks to the frogs. By name.", "glad")
        : v === "kite"
          ? l("silas", "He leans out and looks up, the whole way. For kites. Twice he nearly fell out.", "glad")
          : l("silas", "He drums on the coach door from here to the sea. With spoons. I've got dents.", "glad"),
    ],
    note: (v) =>
      v === "frog"
        ? "On every drive the King gets out at the ponds, for the frogs."
        : v === "kite"
          ? "On every drive the King looks out for kites."
          : "On every drive the King drums on the coach door.",
  },
  "0.bakery": {
    door: "Dot bakes biscuits. They have an odd shape today.",
    says: (v) => [
      v === "frog"
        ? l("dot", "They're frogs! He always wants frogs. Last week he asked for one with a birthmark.", "laugh")
        : v === "kite"
          ? l("dot", "They're kites! He always wants kites. With a tail of icing, or he sends them back.", "laugh")
          : l("dot", "They're drums! He always wants drums. He taps on each one first, and then he eats it.", "laugh"),
      l("dot", "If you've got a real one for him, you've won. I'd bet my rolling pin on it."),
    ],
    note: (v) => `The King's biscuits have to look like ${v}s, always. A real one would make him happy.`,
  },
  /* Tuesday */
  "1.nursery": {
    door: "Olga looks for a fox under the bed. A wooden one.",
    says: (v) =>
      v === "hard"
        ? [
            l("olga", "They all let him win. He knows it. He told me he'd give his crown for one real game.", "sad"),
            l("olga", "So don't be kind to him today. Beat him, if you can."),
          ]
        : [
            l("olga", "He lost once, in spring. He lay under this bed until Thursday, together with the board.", "sad"),
            l("olga", "So let him win. It costs you nothing, and we can all sleep."),
          ],
    note: (v) =>
      v === "hard"
        ? "The King knows that everybody lets him win, and he hates it. Beat him."
        : "When the King loses, he lies under the bed for days. Let him win.",
  },
  "1.bakery": {
    door: "Dot has flour on her nose and an opinion on games.",
    says: (v) =>
      v === "hard"
        ? [
            l("dot", "I let him win once. He gave me his piece of cake and said: “That's for cheaters.”", "shock"),
            l("dot", "He'd rather lose for real. I've never seen anybody want to lose so badly."),
          ]
        : [
            l("dot", "I won against him once. He was very brave about it. For about as long as an egg takes.", "sad"),
            l("dot", "His father always let him win. It's the one thing he has left of him. Do it, too."),
          ],
    note: (v) =>
      v === "hard"
        ? "Whoever lets the King win is a cheater to him. He wants a real game."
        : "The King's father always let him win. It would hurt him to lose.",
  },
  "1.coach": {
    door: "Silas reads the back of a parcel, very slowly.",
    says: (v) => [
      l(
        "silas",
        "Every month I take a parcel to the printer in town, for the Aunt. “School reports”, she says.",
        "sly",
      ),
      l("silas", `It came open once. On top it said “${NOVELS[v]}”. She writes novels! At night!`, "laugh"),
    ],
    note: (v) => `Aunt Hedwig secretly writes novels. “${NOVELS[v]}” is by her.`,
  },
  "1.study": {
    door: "Nobody is here. The ink on the desk is still wet.",
    says: (v) => [
      l(
        "",
        "The Aunt's desk. Under the school reports lies a thick pile of paper in her tidy hand.",
        "calm",
        `novel ${v}`,
      ),
      l("", `“${NOVELS[v]}. Chapter nine.” So it's Aunt Hedwig who writes it.`),
    ],
    note: (v) => `“${NOVELS[v]}” lies on Aunt Hedwig's desk, in her own hand.`,
  },
  /* Wednesday */
  "2.lamps": {
    door: "Wick has seen something from up on his ladder.",
    says: (v) =>
      v === "custom"
        ? [
            l(
              "wick",
              "The Baron hands out the guest purse today. It's been done for two hundred years, always on day three.",
            ),
            l("wick", "Whoever says no to it insults the whole house. One guest did. We don't sing about him."),
          ]
        : [
            l(
              "wick",
              "Last night the Baron sat at the Aunt's cash box. I saw it from the ladder. He filled a purse.",
              "sly",
            ),
            l("wick", "If he gives that to somebody, I'd like to be somebody else."),
          ],
    note: (v) =>
      v === "custom"
        ? "The guest purse is an old custom. Whoever refuses it insults the house."
        : "The Baron filled a purse from the Aunt's cash box last night.",
  },
  "2.bakery": {
    door: "Dot counts her change twice and shakes her head.",
    says: (v) =>
      v === "custom"
        ? [
            l("dot", "You get your purse today! Every guest does. I bake the little cakes that go with it.", "glad"),
            l("dot", "Just say thank you. My cousin's uncle was too polite to take his. The King cried.", "sad"),
          ]
        : [
            l(
              "dot",
              "The Aunt scratches a little h into all her coins. And today the Baron paid me with one!",
              "shock",
            ),
            l("dot", "He's got a whole purse full. I wouldn't touch that with my oven glove."),
          ],
    note: (v) =>
      v === "custom"
        ? "Every guest gets a purse on the third day. Just say thank you."
        : "The Baron has a whole purse of coins with the Aunt's little h on them.",
  },
  "2.coach": {
    door: "Silas is still talking about Monday.",
    says: (v) =>
      v === "king"
        ? [
            l("silas", "So that was you on Monday, in front of the little throne. I've stood there, too."),
            l("silas", "You have to go down on one knee for that boy. That's what he likes. I've always said so."),
          ]
        : [
            l("silas", "So that was you on Monday, in front of the little throne. I've stood there, too."),
            l("silas", "You have to give that boy your hand. That's what he likes. I've always said so."),
          ],
    note: (v) =>
      v === "king" ? "The King likes it when people kneel." : "The King likes it when people shake his hand.",
  },
  "2.study": {
    door: "Nobody is here. The cash box stands on the desk.",
    says: (v) =>
      v === "custom"
        ? [
            l(
              "",
              "The cash box is locked and full. Next to it lies a long list with two hundred names.",
              "calm",
              "box full",
            ),
            l("", "“The guest purse. Given on the third day, to every guest.” The last name on it is yours."),
          ]
        : [
            l(
              "",
              "The cash box is open and nearly empty. One coin is left, with a little h scratched into it.",
              "calm",
              "box empty",
            ),
            l("", "On the lid is a fresh thumbprint. It smells of fish. Only the Baron smells of fish."),
          ],
    note: (v) =>
      v === "custom"
        ? "An old list on the desk: every guest gets a purse on the third day. Your name is on it."
        : "The Aunt's cash box has been robbed. Her coins have a little h on them, and the lid smells of the Baron.",
  },
  /* Thursday */
  "3.nursery": {
    door: "Olga rolls up a very long list of rivers.",
    says: (v) => [
      l("olga", "Examination today. He knows them all, and then she looks at him, and he knows none.", "sad"),
      l(
        "olga",
        `Whisper, if you must. On her ${v} side. She hears nothing with that ear, since the cannon at New Year.`,
        "sly",
      ),
    ],
    note: (v) => `Aunt Hedwig is deaf in her ${v} ear.`,
  },
  "3.bakery": {
    door: "Dot shouts at the oven. She's practising.",
    says: (v) => [
      l("dot", "When I ask the Aunt what she wants for supper, I always have to walk round the table first."),
      l("dot", `If I say it into her ${v} ear, she says “Very well”, and then she wonders about the fish.`, "laugh"),
    ],
    note: (v) => `Whatever one says into Aunt Hedwig's ${v} ear, she doesn't hear it.`,
  },
  "3.coach": {
    door: "Silas scrapes mud off a wheel. A lot of mud.",
    says: (v) => [
      l("silas", "This country is soup with grass on it. I've lost two wheels, a trunk and a bishop.", "tired"),
      l("silas", `There's one place on the bank where a wheel never sinks: at ${PLACES[v]}. Rock, all the way down.`),
    ],
    note: (v) => `The bank is soft everywhere but at ${PLACES[v]}. There it's rock.`,
  },
  "3.study": {
    door: "Nobody is here. A map hangs over the chair to dry.",
    says: (v) => [
      l("", "An old map of the river. Everything on the bank is blue: “Mud. Mud. Deep mud. Mud.”", "calm", `map ${v}`),
      l("", `Only at ${PLACES[v]} somebody has drawn a small grey stone.`),
    ],
    note: (v) => `On the old map everything is mud. Only at ${PLACES[v]} there's rock.`,
  },
  /* Friday */
  "4.lamps": {
    door: "Wick was awake last night, as always.",
    says: (v) => [
      l(
        "wick",
        "At four I put out the lamps, and there he was, in his nightshirt, with the crown under his arm.",
        "shock",
      ),
      l(
        "wick",
        v === "boat"
          ? "He went down to the reeds and climbed into the old rowing boat. I said nothing. Nobody asked me."
          : v === "tree"
            ? "He went out and climbed up the apple tree. Quite well, too. I said nothing. Nobody asked me."
            : "He opened the big clock on the stairs and climbed in. I said nothing. Nobody asked me.",
      ),
    ],
    note: (v) => `At four in the morning the King hid ${HIDES[v]}.`,
  },
  "4.study": {
    door: "Nobody is here. The spyglass points somewhere.",
    says: (v) => [
      l(
        "",
        v === "clock"
          ? "Somebody has left the spyglass at the crack of the door. You look through it, out to the stairs."
          : "Somebody has left the spyglass at the window. You look through it.",
        "calm",
        `glass ${v}`,
      ),
      l(
        "",
        v === "boat"
          ? "The old rowing boat in the reeds. Two bare feet look out of it, and one of them wiggles."
          : v === "tree"
            ? "The apple tree. Something golden shines between the apples, and it has a nightshirt on."
            : "The big clock. A piece of nightshirt is caught in its door, and it breathes.",
      ),
    ],
    note: (v) =>
      `Through the spyglass: ${v === "boat" ? "bare feet in the old rowing boat" : v === "tree" ? "a crown and a nightshirt in the apple tree" : "a piece of nightshirt in the door of the big clock"}.`,
  },
  "4.coach": {
    door: "Silas sits on the coachman's box and looks worried.",
    says: (v) => [
      l("silas", "He asked me yesterday how far it is to the end of the world. Because of Sunday.", "sad"),
      v === "speech"
        ? l("silas", "It's the speech. Four pages! In front of everybody the words get stuck in him, he says.")
        : l("silas", "It's the crown. It was his father's. It slides over his eyes, and then they laugh, he says."),
    ],
    note: (v) =>
      v === "speech"
        ? "The King is afraid of the long speech on Sunday."
        : "The King is afraid that the big crown slides over his eyes on Sunday.",
  },
  "4.nursery": {
    door: "Olga holds an empty nightshirt hanger.",
    says: (v) =>
      v === "speech"
        ? [
            l(
              "olga",
              "All night he said the same words into his pillow. “My dear people.” And then nothing more came.",
              "sad",
            ),
            l("olga", "The crown he doesn't mind. He plays hoopla with it. It's that awful speech."),
          ]
        : [
            l(
              "olga",
              "He stood in front of the mirror last night. He nodded, and the crown fell down to his chin.",
              "sad",
            ),
            l("olga", "The speech he knows by heart, forwards and backwards. It's that awful crown."),
          ],
    note: (v) =>
      v === "speech"
        ? "It's the speech the King is afraid of. The crown he doesn't mind."
        : "It's the crown the King is afraid of. The speech he knows by heart.",
  },
  /* Saturday */
  "5.bakery": {
    door: "Dot baked for the Baron. He talked while he ate.",
    says: (v) => [
      l(
        "dot",
        "He ate six buns and was in a wonderful mood. “Tomorrow”, he said, “nobody will build anything.”",
        "shock",
      ),
      v === "ink"
        ? l("dot", "And that it's a wonderful thing, ink. That there's a sort that is gone by Monday.")
        : v === "page"
          ? l("dot", "And that nobody ever reads page seven. He has written a new one, he said. A nicer one.")
          : l("dot", "And that a treaty counts only until noon. And that a clock can be made to be late."),
    ],
    note: (v) =>
      `The Baron talked over his buns. It's about ${v === "ink" ? "ink that is gone by Monday" : v === "page" ? "a new page seven" : "the clock: it will be late"}.`,
  },
  "5.lamps": {
    door: "Wick sniffs at a bottle and holds it to the light.",
    says: (v) => [
      l("wick", "The Baron's people were about last night, without a lamp. People like that always meet me.", "sly"),
      v === "ink"
        ? l("wick", "They poured something into the big inkwell. I'd look at that ink very closely tomorrow.")
        : v === "page"
          ? l("wick", "They had paper with them, and glue. One of them was practising the Aunt's handwriting.")
          : l("wick", "They went up the clock tower with a screwdriver. The clock coughed, and then it went on."),
    ],
    note: (v) =>
      `At night the Baron's people ${v === "ink" ? "poured something into the big inkwell" : v === "page" ? "copied the Aunt's handwriting, with paper and glue" : "were up at the clock in the tower"}.`,
  },
  "5.nursery": {
    door: "Olga draws a bridge for the King's bedroom wall.",
    says: (v) => [
      l("olga", "He wants to see it when he wakes up. I've drawn it where the ground is good."),
      l("olga", `At ${PLACES[v]}, that's where the rock is. Everybody knows that who was born here.`),
    ],
    note: (v) => `The bank is rock at ${PLACES[v]}.`,
  },
  "5.coach": {
    door: "Silas shouts, and then he says sorry.",
    says: (v) => [
      l("silas", "I drove the Aunt this morning. I always forget which side of her I have to sit on.", "tired"),
      l("silas", `It's her ${v} ear that's no good. I told that ear all about my knee, for an hour.`),
    ],
    note: (v) => `It's Aunt Hedwig's ${v} ear that's no good.`,
  },
  /* Sunday */
  "6.nursery": {
    door: "Olga irons the King. Well, his collar.",
    says: (v) => [
      l("olga", "Keep still, Majesty! ... You there, listen. I heard the Baron on the stairs.", "cross"),
      l(
        "olga",
        v === "ink"
          ? "“They can sign what they like, with that ink.” That's what he said. Word for word."
          : v === "page"
            ? "“They can sign what they like, with that page in it.” That's what he said. Word for word."
            : "“They can sign what they like, so long as it's after noon.” That's what he said. Word for word.",
      ),
    ],
    note: (v) =>
      `The Baron on the stairs: they can sign what they like, ${v === "ink" ? "with that ink" : v === "page" ? "with that page in it" : "so long as it's after noon"}.`,
  },
  "6.coach": {
    door: "Silas has driven the Baron. He's still laughing.",
    says: (v) => [
      l("silas", "He forgot that a coachman has ears. He rubbed his hands all the way here.", "sly"),
      l(
        "silas",
        v === "ink"
          ? "He had a little bottle with him. “Ink for people who won't be needing it long”, he said."
          : v === "page"
            ? "He had one single page with him, and he read it out to himself. It had a lot of ferry in it."
            : "He set his own watch by the tower, and then he set it right again. An hour, he said. Just an hour.",
      ),
    ],
    note: (v) =>
      `In the coach the Baron had ${v === "ink" ? "a little bottle of odd ink with him" : v === "page" ? "one single page with him, all about ferries" : "a lot to say about the clock in the tower. An hour, he said"}.`,
  },
  "6.bakery": {
    door: "Sixty rolls, one crown of dough, and Dot, in tears.",
    says: (v) => [
      l("dot", "He came for his buns again, and he winked at me. He never winks!", "shock"),
      l(
        "dot",
        v === "ink"
          ? "His fingers were wet and black, and while I looked at them, they turned white again."
          : v === "page"
            ? "He had glue on his fingers, and a seven on his sleeve, back to front."
            : "He had oil on his fingers, the sort one uses for clocks. And cobwebs from up there.",
      ),
    ],
    note: (v) =>
      `On the Baron's fingers was ${v === "ink" ? "ink that turned white again" : v === "page" ? "glue, and a seven on his sleeve" : "clock oil"}.`,
  },
};
export const FAR_LOOKS = Object.fromEntries(
  Object.entries(TALES).map(([k, t]) => [
    k,
    {
      door: t.door,
      says: (s: State) => t.says(claim(s.a!, k)),
      note: (s: State) => t.note(claim(s.a!, k)),
    },
  ]),
);

/* ---------- the week ---------- */
const TRUE = (s: State) => s.a!.is;
/** The rooms in which something is said about a thing. */
const about = (t: Topic) => Object.keys(SAYS).filter((k) => SAYS[k][1] === t);
const mid = (text: string, says: Line[], e = {}): Option => ({ id: "mid", text, says, ...e });
const CONFESS: Record<Servant, string> = {
  olga: "Olga stands at your door, with a sock in her hand. She has been twisting it for an hour.",
  silas: "Silas stands at your door, without his hat. You've never seen him without it.",
  wick: "Wick stands at your door, and his lamp isn't lit.",
  dot: "Dot stands at your door, with a plate of biscuits. They're all broken.",
};
export const farBeats: Beat[] = [
  /* ===== Monday ===== */
  {
    kind: "scene",
    day: 0,
    id: "over",
    place: "pier",
    lines: () => [
      l(
        "queen",
        "Over there lives a king. He is nine. On Sunday he and I sign a treaty, and then there'll be a bridge.",
      ),
      l(
        "queen",
        "You go over today. See to it that he still wants one on Sunday. My last envoy came home in a barrel.",
        "sly",
      ),
      l("", "The barrel is still here. In the lid the poor man has scratched a sentence, with a spoon.", "calm", "lid"),
      l("", "“Of the four servants one ALWAYS lies. The other three NEVER do.”"),
      l(
        "queen",
        "What you see with your own eyes is true, of course. As for the rest: write down who said it.",
        "calm",
        "",
      ),
    ],
  },
  {
    kind: "rooms",
    day: 0,
    id: "mon",
    visits: 2,
    lines: [l("", "The little King expects you in an hour. Time for two rooms. One of the four always lies.")],
    rooms: ["nursery", "lamps", "coach", "bakery"],
  },
  {
    kind: "choice",
    day: 0,
    id: "greet",
    place: "little",
    ask: () => [
      l("", "On the throne sits a boy. His feet don't reach the floor. Everybody looks at you. What do you do?"),
    ],
    options: (s) => {
      const k = TRUE(s).greet === "king";
      return [
        {
          id: "king",
          text: "Down on one knee, eyes on the floor",
          q: k ? 1 : -1,
          says: k
            ? [l("linus", "You may stand up. That was a good one. The last one PATTED me.", "glad")]
            : [l("linus", "Another top of a head. Please get up. I can't see who you are.", "sad")],
        },
        {
          id: "boy",
          text: "Walk up to him and shake his hand",
          q: k ? -1 : 1,
          says: k
            ? [l("linus", "I'm the KING. You're supposed to go DOWN.", "cross")]
            : [l("linus", "Oh! A hand. Hello. ... Nobody ever does that. You can have it back in a moment.", "glad")],
        },
        mid("Bow a little, and wait", [l("linus", "Good day. Were you going to do something else as well?", "calm")]),
      ];
    },
    clues: about("greet").filter((k) => +k[0] < 1),
    missed: (s) =>
      TRUE(s).greet === "king"
        ? "The King wants people to kneel. He's afraid they take him for a child."
        : "The King is tired of kneeling people. He likes a handshake.",
  },
  {
    kind: "choice",
    day: 0,
    id: "gift",
    place: "little",
    ask: () => [
      l(
        "hedwig",
        "I am his aunt. Until he's grown up, I do the sums here. You've brought him something, I hope?",
        "calm",
      ),
      l("", "There are three presents in your trunk. One is for the King. Which one?", "calm", "trunk"),
    ],
    options: (s) =>
      (["frog", "kite", "drum"] as const).map((v) => ({
        id: v,
        text: { frog: "The frog in the jar", kite: "The red kite", drum: "The tin drum" }[v],
        ...(v === TRUE(s).gift ? { q: 2 } : { q: -1 }),
        says:
          v === TRUE(s).gift
            ? [
                {
                  frog: l("linus", "A FROG! Has she got a name? She has now. She's called Bartholomew.", "laugh"),
                  kite: l(
                    "linus",
                    "It's got a TAIL! Aunt, look at the tail! Is there wind? Somebody look if there's wind!",
                    "laugh",
                  ),
                  drum: l("linus", "BOOM! Did you hear that? BOOM! That was ME!", "laugh"),
                }[v],
                l("hedwig", "He hasn't laughed since autumn. ... Don't let it become a habit.", "calm"),
              ]
            : [
                l("linus", "Thank you very much.", "sad"),
                l("", `He's been well brought up. But he looks past you, into the trunk, at ${GIFTS[TRUE(s).gift]}.`),
              ],
      })),
    clues: about("gift"),
    missed: (s) => `What the King would have loved was ${GIFTS[TRUE(s).gift]}.`,
  },
  {
    kind: "scene",
    day: 0,
    id: "fox",
    place: "little",
    lines: () => [
      l("linus", "Do you know Fox and Geese? Tomorrow at ten. I've got a board under my bed.", "sly"),
      l("linus", "Don't tell my aunt. She thinks it's geography."),
    ],
  },
  /* ===== Tuesday ===== */
  {
    kind: "rooms",
    day: 1,
    id: "tue",
    visits: 2,
    lines: [
      l("", "First a game with the King, then tea with his aunt. Two rooms before that. Nobody is in the study."),
    ],
    rooms: ["nursery", "bakery", "coach", "study"],
  },
  {
    kind: "choice",
    day: 1,
    id: "game",
    place: "nursery",
    ask: () => [
      l("linus", "Your turn. ... It's your turn. ... You're thinking VERY long.", "calm", "geese"),
      l("", "One move, and you've won. He has seen it, too. He's holding his breath."),
    ],
    options: (s) => {
      const hard = TRUE(s).game === "hard";
      return [
        {
          id: "hard",
          text: "Make that move, and win",
          q: hard ? 2 : -1,
          says: hard
            ? [l("linus", "You BEAT me! Nobody ever beats me! How did you do that? Again! AGAIN!", "laugh")]
            : [
                l("linus", "Oh. ... I don't think I want to play any more.", "sad"),
                l("", "He puts the geese back into the box, one after the other, and he counts them."),
              ],
        },
        {
          id: "let",
          text: "Make a silly mistake, and let him win",
          q: hard ? -1 : 2,
          says: hard
            ? [l("linus", "You did that on purpose. EVERYBODY does it on purpose. Go away.", "cross")]
            : [l("linus", "I won! I WON! Did you see the goose? Did you see what she DID?", "laugh")],
        },
        mid("Knock the board over with your elbow", [
          l("linus", "Oh. ... Well. It was a very good game until the earthquake.", "calm"),
        ]),
      ];
    },
    clues: about("game"),
    missed: (s) =>
      TRUE(s).game === "hard"
        ? "The King knows that everybody lets him win. He wanted a real game."
        : "The King can't bear to lose. His father always let him win.",
  },
  {
    kind: "choice",
    day: 1,
    id: "book",
    place: "school",
    ask: () => [
      l(
        "hedwig",
        "Sit. Tea. You can read, I hope? Three novels are going round here, and nobody knows who writes them.",
        "calm",
      ),
      l("hedwig", "Rubbish, I suppose. ... Which one did you like best?", "sly"),
    ],
    options: (s) =>
      (["pirates", "ghost", "cheese"] as const).map((v) => ({
        id: v,
        text: `“${NOVELS[v]}.”`,
        g: v === TRUE(s).book ? 2 : -1,
        says:
          v === TRUE(s).book
            ? [
                l("hedwig", "That one? Really? ... What did you like about it? Slowly. And everything.", "glad"),
                l("", "She pours you a second cup. She has gone quite pink."),
              ]
            : [
                l(
                  "hedwig",
                  `That one! It has spelling mistakes! Now, “${NOVELS[TRUE(s).book]}”, THAT is a book.`,
                  "cross",
                ),
                l("hedwig", "So I hear."),
              ],
      })),
    clues: about("book"),
    missed: (s) => `Aunt Hedwig writes novels at night. “${NOVELS[TRUE(s).book]}” is by her.`,
  },
  {
    kind: "scene",
    day: 1,
    id: "pike",
    place: "corridor",
    lines: () => [
      l("pike", "Ah, the visitor from the dry side. Pike. Baron Pike. All the ferries here are mine. All nine.", "sly"),
      l("pike", "A bridge! What a sweet idea. People would simply WALK across. For nothing. Good night."),
    ],
  },
  /* ===== Wednesday ===== */
  {
    kind: "rooms",
    day: 2,
    id: "wed",
    visits: 2,
    lines: [l("", "The Baron wants to give you something at noon. Two rooms. And who has been lying to you?")],
    rooms: ["lamps", "bakery", "coach", "study"],
  },
  {
    kind: "choice",
    day: 2,
    id: "purse",
    place: "little",
    ask: () => [
      l(
        "pike",
        "For our dear guest! A purse. With the warmest wishes of the house. Take it, take it!",
        "glad",
        "purse",
      ),
      l("", "It's heavy. The whole court is looking on, and somehow it's very quiet."),
    ],
    options: (s) => {
      const fine = TRUE(s).purse === "custom";
      return [
        {
          id: "custom",
          text: "“Thank you. That's very kind.”",
          q: fine ? 1 : -1,
          g: fine ? 1 : -1,
          d: 1,
          says: fine
            ? [
                l("", "Everybody claps. Every guest has had that purse, for two hundred years."),
                l("hedwig", "At last somebody who knows how one does it here.", "glad"),
              ]
            : [
                l(
                  "hedwig",
                  "One moment. There's a little h on these coins. They're from MY box. Where did you get them?",
                  "rage",
                ),
                l("pike", "From me? I'm shocked. I'm quite, quite shocked.", "sly"),
              ],
        },
        {
          id: "stolen",
          text: "“No, thank you. I don't need any money.”",
          q: fine ? -1 : 1,
          g: fine ? -1 : 1,
          d: -1,
          says: fine
            ? [
                l(
                  "linus",
                  "But that's the guest purse. EVERYBODY takes the guest purse. Don't you like it here?",
                  "sad",
                ),
                l("hedwig", "Two hundred years. And then you.", "cross"),
              ]
            : [
                l(
                  "",
                  "The Baron lets go of it a little too early. Coins roll everywhere, and on each one is a little h.",
                ),
                l("hedwig", "From MY box! And our guest is the only one who didn't want them. Interesting.", "glad"),
              ],
        },
        mid("“For the musicians!” And throw it to them", [
          l("", "The musicians play a good deal louder. Nobody can say anything against that."),
          l("pike", "How ... generous.", "cross"),
        ]),
      ];
    },
    clues: about("purse"),
    missed: (s) =>
      TRUE(s).purse === "custom"
        ? "The guest purse is an old custom. Everybody takes it."
        : "The coins came out of Aunt Hedwig's own cash box.",
  },
  {
    kind: "choice",
    day: 2,
    id: "who",
    place: "school",
    ask: () => [
      l("hedwig", "Shut the door. Somebody in this house gets money from the Baron, and lies for it.", "cross"),
      l("hedwig", "You've been running from one to the other for three days. Who is it?", "calm"),
    ],
    options: (s) => [
      ...SERVANTS.map((w) => ({
        id: w,
        text: `“${NAMES[w]}.”`,
        g: w === s.a!.liar ? 2 : -2,
        d: w === s.a!.liar ? -1 : 0,
        says:
          w === s.a!.liar
            ? [
                l("hedwig", "I'd hoped it was somebody else. One always does. ... Well seen.", "sad"),
                l("", "She says nothing more. But she gives you the key to the good biscuits."),
              ]
            : [l("hedwig", `${first(w)} once carried me through a flood. Think again. And not aloud.`, "cross")],
      })),
      mid("“I don't know yet.”", [
        l("hedwig", "Better than a wrong name. Don't believe anybody too quickly. Me neither.", "calm"),
      ]),
    ],
    clues: Object.keys(SAYS).filter((k) => +k[0] < 3),
    missed: (s) => `It was ${first(s.a!.liar)} who lied, from Monday to Wednesday, every single time.`,
  },
  {
    kind: "scene",
    day: 2,
    id: "sorry",
    place: "corridor",
    lines: (s) => [
      l("", CONFESS[s.a!.liar]),
      l(s.a!.liar, "It was me. All that I told you was wrong. He pays by the lie. I won't do it any more.", "sad"),
      l(
        s.a!.liar,
        "But he has already found somebody else! From tomorrow on it's one of the other three. He didn't say who.",
      ),
    ],
  },
  /* ===== Thursday ===== */
  {
    kind: "rooms",
    day: 3,
    id: "thu",
    visits: 2,
    lines: [
      l("", "The King's examination, and then: where shall the bridge stand? Two rooms. Somebody NEW is lying now."),
    ],
    rooms: ["nursery", "bakery", "coach", "study"],
  },
  {
    kind: "choice",
    day: 3,
    id: "ear",
    place: "school",
    ask: () => [
      l("hedwig", "Examination! The nine rivers of this country, please, from north to south.", "calm"),
      l("linus", "The Reed. The ... Moor. The Otter. And the ... um.", "shock"),
      l("", "You know them: they hang on the wall outside. You could whisper, if only his aunt didn't hear it."),
    ],
    options: (s) => [
      ...(["left", "right"] as const).map((v) => ({
        id: v,
        text: `Whisper it to him, on her ${v} side`,
        q: v === TRUE(s).ear ? 2 : -1,
        g: v === TRUE(s).ear ? 0 : -1,
        says:
          v === TRUE(s).ear
            ? [
                l("linus", "... the Little Otter, the Wet Monday and the Long Sigh!", "laugh"),
                l("hedwig", "Nine out of nine. I must be a better teacher than I thought.", "glad"),
              ]
            : [
                l("hedwig", `I HEARD that. I'm deaf in the OTHER ear, young person. The ${TRUE(s).ear} one.`, "cross"),
                l("linus", "Now I've got to write them all out. Ninety times.", "sad"),
              ],
      })),
      mid("Stay where you are, and look at the ceiling", [
        l("hedwig", "Four out of nine.", "calm"),
        l("linus", "It's all right. Last year it was three.", "calm"),
      ]),
    ],
    clues: about("ear").filter((k) => +k[0] < 4),
    missed: (s) => `Aunt Hedwig is deaf in her ${TRUE(s).ear} ear.`,
  },
  {
    kind: "choice",
    day: 3,
    id: "bridge",
    place: "council",
    ask: () => [
      l("linus", "I've drawn the bridge three times. But where does it go?", "glad"),
      l("hedwig", "It has to stand on something, Linus. Half of this country is soup. Well, envoy?", "calm"),
    ],
    options: (s) =>
      (["mill", "oak", "chapel"] as const).map((v) => ({
        id: v,
        text: `“At ${PLACES[v]}.”`,
        q: v === TRUE(s).bridge ? 1 : -1,
        g: v === TRUE(s).bridge ? 2 : -1,
        says:
          v === TRUE(s).bridge
            ? [
                l("", "They ram a pole into the ground. It stands. The builder puts his arms around it."),
                l("hedwig", "Rock! Two hundred years of soup, and there's ROCK!", "laugh"),
              ]
            : [
                l("", "They ram a pole into the ground. It goes down, and down, and then it isn't there any more."),
                l(
                  "hedwig",
                  `That was a very good pole. We'll build it at ${PLACES[TRUE(s).bridge]}. There's rock, it turns out.`,
                  "cross",
                ),
              ],
      })),
    clues: about("bridge").filter((k) => +k[0] < 4),
    missed: (s) => `The only rock on the whole bank is at ${PLACES[TRUE(s).bridge]}.`,
  },
  /* ===== Friday ===== */
  {
    kind: "scene",
    day: 4,
    id: "gone",
    place: "nursery",
    lines: () => [
      l("hedwig", "His bed is empty! There's only a note: “I'm not here.”", "shock"),
      l("hedwig", "If the whole court goes looking for him, he'll never forgive us. Find him. Quietly.", "sad"),
    ],
  },
  {
    kind: "rooms",
    day: 4,
    id: "fri",
    visits: 2,
    lines: [l("", "Where is he, and what is he so afraid of? There's time for two rooms.")],
    rooms: ["lamps", "study", "coach", "nursery"],
  },
  {
    kind: "choice",
    day: 4,
    id: "hide",
    place: "corridor",
    then: "reeds",
    ask: () => [
      l("", "You can look in one place without anybody noticing. Then the whole house will be awake. Where?"),
    ],
    options: (s) =>
      (["boat", "tree", "clock"] as const).map((v) => ({
        id: v,
        text: cap(HIDES[v]),
        q: v === TRUE(s).hide ? 2 : -1,
        g: v === TRUE(s).hide ? 1 : 0,
        says:
          v === TRUE(s).hide
            ? [
                l(
                  "linus",
                  "How did you find me? ... Did you tell anybody? No? Then you can sit down here, too.",
                  "calm",
                ),
              ]
            : [
                l("", `Nobody. Ten minutes later forty people shout his name. They find him ${HIDES[TRUE(s).hide]}.`),
                l("linus", "They ALL saw me. In my NIGHTSHIRT.", "cross"),
              ],
      })),
    clues: about("hide"),
    missed: (s) => `The King was sitting ${HIDES[TRUE(s).hide]}.`,
  },
  {
    kind: "choice",
    day: 4,
    id: "why",
    place: "reeds",
    ask: () => [
      l("", "Later you sit by the water, the two of you. He throws a stone at it, and misses.", "calm"),
      l("linus", "Do I HAVE to do it on Sunday? All of it?", "sad"),
    ],
    options: (s) => {
      const talk = TRUE(s).why === "speech";
      return [
        {
          id: "speech",
          text: "“We'll cross out the speech. You say one sentence.”",
          q: talk ? 2 : -1,
          says: talk
            ? [l("linus", "One? ... I can do one. I could even do two. ... No. One.", "glad")]
            : [l("linus", "I LIKE the speech. It's the crown! It falls over my eyes, and everybody laughs.", "cross")],
        },
        {
          id: "crown",
          text: "“We'll put a thick sock into the crown. Then it sits.”",
          q: talk ? -1 : 2,
          says: talk
            ? [
                l(
                  "linus",
                  "The crown's all right. It's the SPEECH. The words get stuck, and then they all wait.",
                  "cross",
                ),
              ]
            : [l("linus", "A sock? In the CROWN? ... Can it be a striped one?", "laugh")],
        },
        mid("“You'll do it very well.”", [
          l("linus", "That's what grown-ups always say. Just before it goes wrong.", "calm"),
        ]),
      ];
    },
    clues: about("why"),
    missed: (s) =>
      TRUE(s).why === "speech"
        ? "The King was afraid of the speech. The crown he didn't mind."
        : "The King was afraid of the crown. The speech he knew by heart.",
  },
  /* ===== Saturday ===== */
  {
    kind: "choice",
    day: 5,
    id: "offer",
    place: "corridor",
    ask: () => [
      l(
        "pike",
        "You're clever. Clever people get tired of other people's bridges. Whoever crosses my river pays ME.",
        "sly",
      ),
      l("pike", "Tomorrow you needn't do a thing. Only look out of the window. Shall we say: a ferry of your own?"),
    ],
    options: (s) => [
      {
        id: "accept",
        text: "“What colour is the ferry?”",
        d: 2,
        flag: "traitor",
        says: [l("pike", "Yellow, my dear. Yellow.", "laugh")],
      },
      {
        id: "slip",
        text: "Say yes, mean no, and ask him a little",
        g: -1,
        flag: "slip",
        says: [
          l(
            "pike",
            `A yellow one, for you! And you think I'd play with ${TRICKS[s.a!.slip]}? Ha! Much too simple. I've got something better.`,
            "glad",
          ),
          l("", "He shakes your hand for a long time. Aunt Hedwig sees it from the schoolroom window."),
        ],
      },
      {
        id: "refuse",
        text: "“I like bridges.”",
        d: -2,
        says: [l("pike", "What a pity. It's a very wet country, you know.", "cross")],
      },
    ],
    clues: ["pike"],
    missed: () => "The Baron earns money with every ferry. He never wanted a bridge.",
  },
  {
    kind: "rooms",
    day: 5,
    id: "sat",
    visits: 2,
    lines: [l("", "What is the Baron up to? And who lies for him now? Two rooms, and tonight you'll need a name.")],
    rooms: ["bakery", "lamps", "nursery", "coach"],
  },
  {
    kind: "choice",
    day: 5,
    id: "tell",
    place: "school",
    ask: () => [
      l(
        "hedwig",
        "The treaty is written. Tonight it sleeps inside my piano. The Baron's people will look for it.",
        "calm",
        "treaty",
      ),
      l(
        "hedwig",
        "So let them look in the boat house! The Baron must hear it from his own liar. Whom do we tell?",
        "sly",
      ),
    ],
    options: (s) => [
      ...SERVANTS.map((w) => ({
        id: w,
        text: `${first(w)}: “It's in the boat house!”`,
        flag: w === s.a!.next ? "fooled" : undefined,
        says: [
          l(w, "In the boat house? I won't tell a soul. Not a soul!", "shock"),
          l("", `And off goes ${first(w)}, rather quickly.`),
        ],
      })),
      mid("Nobody. You sit on the piano all night", [
        l("", "It's a hard piano. Every time you nod off, it plays a wrong note."),
      ]),
    ],
    clues: Object.keys(SAYS).filter((k) => +k[0] > 2 && +k[0] < 6),
    missed: (s) => `From Thursday on it was ${first(s.a!.next)} who lied, every single time.`,
  },
  /* ===== Sunday ===== */
  {
    kind: "scene",
    day: 6,
    id: "dawn",
    place: "school",
    lines: (s) =>
      has(s, "fooled")
        ? [
            l(
              "",
              "In the morning the boat house lies on the grass, plank by plank. Somebody was looking for something.",
            ),
            l(
              "hedwig",
              `So it was ${first(s.a!.next)}. And the treaty slept like a baby. Now he has one trick left.`,
              "laugh",
            ),
          ]
        : [
            s.log.some((q) => q.id === "tell" && q.pick === "mid")
              ? l(
                  "",
                  "At four they came, lifted the piano with you on it, and put you both down in the garden. Politely.",
                )
              : l("", "The boat house stands where it always stood. The piano lies on its back."),
            l("hedwig", "It's GONE! Sixty guests, and no treaty! Has nobody any paper in this house?", "rage"),
            l("linus", "I've got a napkin.", "calm"),
          ],
  },
  {
    kind: "rooms",
    day: 6,
    id: "sun",
    visits: 1,
    when: (s) => has(s, "fooled"),
    lines: [l("", "At noon they sign. What has the Baron got left? There's time for one last room.")],
    rooms: ["nursery", "coach", "bakery"],
  },
  {
    kind: "choice",
    day: 6,
    id: "greet2",
    place: "pier",
    then: "little",
    ask: () => [
      l("queen", "What a lot of water. I was sick twice. Quick, before the door opens: how do I greet him?", "tired"),
      l("", "She's asking you. Somebody always knows, and today it's you."),
    ],
    options: (s) => {
      const k = TRUE(s).greet === "king";
      return [
        {
          id: "king",
          text: "“On one knee, Majesty.”",
          q: k ? 1 : -1,
          says: k
            ? [
                l("queen", "I haven't done that for thirty years. Did you hear my knee?", "glad"),
                l("linus", "That was VERY good. You may get up. Do you need help?", "laugh"),
              ]
            : [
                l("linus", "Another top of a head. This one has a crown on it.", "sad"),
                l("queen", "Who told me to do that?", "cross"),
              ],
        },
        {
          id: "boy",
          text: "“Shake his hand, Majesty.”",
          q: k ? -1 : 1,
          says: k
            ? [
                l("linus", "She only shook my hand. In front of ALL of them.", "sad"),
                l("queen", "Who told me to do that?", "cross"),
              ]
            : [
                l("linus", "Your hand's quite cold. Mine's warm. Do you want to keep it a bit?", "laugh"),
                l("queen", "I'd like that very much.", "glad"),
              ],
        },
        mid("“As you always do, Majesty.”", [
          l("queen", "Then I'll nod. A nod is never wrong. It's never quite right, either.", "calm"),
          l("linus", "Good day, Queen.", "calm"),
        ]),
      ];
    },
    clues: about("greet"),
    missed: (s) =>
      TRUE(s).greet === "king"
        ? "The King wants people to kneel, even queens."
        : "The King likes a handshake, even from a queen.",
  },
  {
    kind: "choice",
    day: 6,
    id: "quiet",
    place: "little",
    when: (s) => has(s, "traitor"),
    ask: () => [l("pike", "Such lovely ducks today. Don't you think? Over there. Out of the window.", "sly")],
    options: () => [
      {
        id: "look",
        text: "Look at the ducks",
        end: "toll",
        says: [
          l("", "They're very nice ducks. Behind you a king and a queen sign something that is worth nothing."),
          l("pike", "Thank you. That was all.", "laugh"),
        ],
      },
      {
        id: "say",
        text: "“He promised me a ferry if I keep quiet.”",
        g: -1,
        d: -3,
        says: [l("hedwig", "And you tell me that NOW?", "cross"), l("linus", "But you did tell.", "calm")],
      },
    ],
    clues: ["pike"],
    missed: () => "The Baron earns money with every ferry. A treaty he likes can't be a good one.",
  },
  {
    kind: "choice",
    day: 6,
    id: "plan",
    place: "little",
    when: (s) => has(s, "fooled"),
    ask: () => [
      l(
        "hedwig",
        "It counts only if it's signed by noon. We have time to look at ONE thing. What has he done to it?",
        "cross",
        "treaty",
      ),
    ],
    options: (s) =>
      (["ink", "page", "clock"] as const).map((v) => ({
        id: v,
        text: {
          ink: "“The ink. Take mine!”",
          page: "“The pages. Read them all again!”",
          clock: "“The clock. Somebody run up the tower!”",
        }[v],
        flag: v === TRUE(s).plan ? "signed" : undefined,
        says:
          v === TRUE(s).plan
            ? {
                ink: [
                  l("", "You write your name with the Baron's ink and count to ten. Then there's no name there."),
                  l("hedwig", "By Monday we'd have had a very clean sheet of paper. Bring OUR ink!", "shock"),
                ],
                page: [
                  l(
                    "hedwig",
                    "Page seven! “The bridge belongs to the Baron, and so does everybody on it.” OUT with it!",
                    "rage",
                  ),
                  l("", "It was glued in very nicely. She tears it into nine pieces, one for every ferry."),
                ],
                clock: [
                  l("", "The clock says five to eleven. The sun says five to twelve."),
                  l("hedwig", "FIVE MINUTES! Linus, sign! Your whole name, and quickly!", "shock"),
                ],
              }[v]
            : [
                l(
                  "",
                  "There's nothing wrong with it. So they sign. The King does it with his tongue between his teeth.",
                ),
              ],
      })),
    clues: about("plan"),
    missed: (s) =>
      ({
        ink: "The Baron had poured ink into the inkwell that is gone by Monday.",
        page: "The Baron had glued in a page seven of his own.",
        clock: "The Baron had made the clock in the tower an hour late.",
      })[TRUE(s).plan],
  },
  {
    kind: "scene",
    day: 6,
    id: "signed",
    place: "hall",
    lines: (s) =>
      !has(s, "fooled")
        ? [
            l("linus", "“Bridge. Yes. Linus.” I've written it on the napkin. Does that count?", "calm"),
            l("queen", "To me it does.", "glad"),
            l("hedwig", "A napkin counts a little. On Tuesdays, I should think.", "tired"),
          ]
        : has(s, "signed")
          ? [
              TRUE(s).why === "speech"
                ? l("linus", "My dear people: it's OPEN! ... Well. It will be. That was my sentence.", "laugh")
                : l("linus", "It's OPEN! Well. It will be. And look: it doesn't slide! There's a sock in it!", "laugh"),
              l("pike", "Nine ferries. NINE. What do I do with nine ferries now?", "rage"),
              l("queen", "Tie them together. Then you've nearly got a bridge.", "laugh"),
            ]
          : [
              l(
                "",
                {
                  ink: "It's a lovely feast. On Monday morning the treaty is a clean white sheet of paper.",
                  page: "It's a lovely feast. On Monday somebody reads page seven. The bridge belongs to the Baron, it says there.",
                  clock: "It's a lovely feast. Then the clock strikes twelve, and it has been one for a long time.",
                }[TRUE(s).plan],
              ),
              l("pike", "What a pity. What a very great pity.", "laugh"),
              l(
                "hedwig",
                "But sixty people heard the King say yes. That counts a little. On Tuesdays, I should think.",
                "tired",
              ),
            ],
  },
  {
    kind: "choice",
    day: 6,
    id: "wish",
    place: "hall",
    when: crownedFar,
    ask: () => [
      l("hedwig", "I never say this. So listen: thank you.", "glad"),
      l("linus", "You can wish for something. Kings have to do that, I looked it up.", "glad"),
    ],
    options: () => [
      {
        id: "bridge",
        text: "“I'd like to be the first one across.”",
        end: "bridge",
        says: [l("linus", "And I'm the second! No. The first from the OTHER side!", "laugh")],
      },
      {
        id: "stay",
        text: "“A room here, with a window on the river.”",
        end: "stay",
        says: [
          l("linus", "You're STAYING? Aunt! They're STAYING!", "laugh"),
          l("queen", "And who tells me now that my crown is crooked? ... Go on. Stay.", "sad"),
        ],
      },
    ],
    clues: ["signed"],
    missed: () => "",
  },
];

/* ---------- what could have been known ---------- */
const names = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
/** What was heard about a thing, with who said it. */
const heard = (s: State, t: Topic | null, seen = s.seen) =>
  seen.filter((k) => SAYS[k] && (t === null || SAYS[k][1] === t));
/** Whether somebody who thinks it through could be sure of the best answer. */
export const sure = (b: Choice, s: State, seen = s.seen): boolean =>
  b.id === "who"
    ? worlds(s, true, seen).length === 1
    : b.id === "tell"
      ? worlds(s, false, seen).length === 1
      : ABOUT[b.id]
        ? could(s, ABOUT[b.id], seen).length === 1
        : true;
export const farLesson = (b: Choice, s: State): { how: "notebook" | "missed" | "told" | "guess"; t: string } => {
  const truth = b.missed(s),
    t = ABOUT[b.id] ?? null;
  if (!b.clues.some((c) => SAYS[c])) return { how: "told", t: truth };
  const half = b.day < 3 || b.id === "greet2",
    who = worlds(s, half);
  if (sure(b, s)) {
    /* how one could know it: from the study, from two who agree, or because it was clear who lies */
    const own = t && heard(s, t).find((k) => !SAYS[k][0]),
      liar = who.length === 1 ? first(who[0].liar) : "";
    return {
      how: "notebook",
      t: own
        ? `${truth} You saw it in the study.`
        : !t
          ? `${truth} Nobody else fits all the notes.`
          : liar
            ? `${truth} And it was clear by then that ${liar} is the one who lies.`
            : `${truth} ${names([...new Set(heard(s, t).map((k) => first(SAYS[k][0] as Servant)))])} said so, and ${heard(s, t).length > 1 ? "two who agree can't be lying" : "that one couldn't be lying"}.`,
    };
  }
  /* one more room before that, or another one, and it would have been certain */
  const open = b.clues.filter((c) => SAYS[c] && !s.seen.includes(c)),
    more = farBeats
      .filter((q) => q.kind === "rooms" && q.day <= b.day && q.day >= (half ? 0 : 3))
      .flatMap((q) => (q.kind === "rooms" ? q.rooms.map((r) => `${q.day}.${r}`) : []))
      .filter((k) => !s.seen.includes(k) && !open.includes(k)),
    one = [...open, ...more].find((k) => sure(b, s, [...s.seen, k]));
  if (one) {
    const [who, about] = SAYS[one],
      /* a lie helps as well, but nobody may take it for the truth */
      why = !who
        ? "And one's own eyes don't lie."
        : claim(s.a!, one) === s.a!.is[about]
          ? "With that it would have been certain."
          : `That's what ${first(who)} says, and it's a lie. Beside your other notes you would have caught it${t && t !== about ? ", and known whom to believe" : ""}.`;
    return {
      how: "missed",
      t: `${ROOMS[one.slice(2) as Room]}, ${DAYS[+one[0]]}. ${FAR_LOOKS[one].note(s)} ${why} ${truth}`,
    };
  }
  return { how: "guess", t: truth };
};

/* ---------- how it ends ---------- */
export const FAR_ENDS: Record<FarEnd, { name: string; stars: number; place: Place; cast: [Who, Mood][]; t: string }> = {
  crow: {
    name: "The scarecrow",
    stars: 1,
    place: "reeds",
    cast: [["you", "shock"]],
    t: "The King thought for a long time about the worst thing there is. Now you stand in the reeds with your arms out. The birds aren't afraid any more. One has moved in.",
  },
  lines: {
    name: "Ninety times",
    stars: 1,
    place: "school",
    cast: [
      ["you", "tired"],
      ["hedwig", "calm"],
    ],
    t: "“I must not.” Aunt Hedwig didn't say what. You write it ninety times, and when you've finished, she finds a spelling mistake.",
  },
  barrel: {
    name: "Home in a barrel",
    stars: 1,
    place: "pier",
    cast: [["you", "sad"]],
    t: "It's dry in there, and it turns slowly. You have a spoon with you. By the time they fish you out, you've scratched a second sentence below the first: “He's right.”",
  },
  toll: {
    name: "A ferry of your own",
    stars: 1,
    place: "pier",
    cast: [
      ["you", "sad"],
      ["pike", "glad"],
    ],
    t: "It's yellow, and it leaks. You pay the Baron for the water. When somebody asks about the bridge, you look at the ducks. You're good at it by now.",
  },
  tuesday: {
    name: "Open on Tuesdays",
    stars: 2,
    place: "reeds",
    cast: [["you", "calm"]],
    t: "The bridge is a rope and two planks, and it's open on Tuesdays, from ten to eleven. You stand there with a little flag. So far it has been mostly ducks.",
  },
  teacher: {
    name: "The first reader",
    stars: 2,
    place: "school",
    cast: [
      ["hedwig", "glad"],
      ["you", "tired"],
    ],
    t: "Aunt Hedwig has written a fourth novel, and you're the first who may read it. Also the second and the third. In chapter nine somebody falls into the soup who looks exactly like you.",
  },
  frogs: {
    name: "Minister for Frogs",
    stars: 2,
    place: "little",
    cast: [
      ["linus", "glad"],
      ["you", "calm"],
    ],
    t: "It's a real office, with a hat. The King has thought it up himself. In spring you count the frogs, and in autumn you sign a paper that they've all gone to bed.",
  },
  stay: {
    name: "A window on the river",
    stars: 3,
    place: "nursery",
    cast: [
      ["linus", "laugh"],
      ["you", "glad"],
      ["hedwig", "sly"],
    ],
    t: "You have the room above the school. On Sundays you play Fox and Geese with a king who is ten now. Sometimes he wins and sometimes you do, and nobody has to ask how.",
  },
  bridge: {
    name: "First across the bridge",
    stars: 3,
    place: "pier",
    cast: [
      ["queen", "laugh"],
      ["you", "glad"],
      ["linus", "laugh"],
    ],
    t: "It takes four minutes. In the middle is a line in chalk, and on the line sits a boy with a crown and dangles his feet. They don't reach the water yet. He has brought biscuits.",
  },
};
/** What happened outside the rooms and belongs into the notebook. */
export const farNotes = (s: State): [number, string][] => {
  const a: Abroad = s.a!,
    out: [number, string][] = [
      [0, "In the lid of the barrel: of the four servants one always lies. The others never do."],
    ];
  if (s.log.some((q) => q.id === "who"))
    out.push([3, `Until Wednesday it was ${first(a.liar)} who lied. From Thursday on it's one of the other three.`]);
  if (has(s, "slip"))
    out.push([
      5,
      `The Baron thinks you're his. He laughed at the idea with ${TRICKS[a.slip]}: he's doing something else.`,
    ]);
  return out;
};
