// The words of the week across the river: a king who is nine, his aunt, and four servants, one of whom always lies.
// What is true and who says what is in abroad.ts, how it counts is in week.ts.
import { t } from "../../../shared/texts.ts";
import { ABOUT, SAYS, SERVANTS, claim, could, crownedFar, worlds } from "./abroad.ts";
import type { Abroad, Topic } from "./abroad.ts";
import { DAYS, FIRST, NAMES, ROOMS } from "./story.ts";
import { has } from "./week.ts";
import type { Beat, Choice, FarEnd, Line, Mood, Option, Place, Room, Servant, State, Who } from "./week.ts";
const l = (who: Who, says: string, mood?: Mood, show?: string): Line => ({ who, t: says, mood, show });
/** Where something is, as it stands within a sentence. */
const PLACES: Record<string, string> = {
    mill: t("at the old mill"),
    oak: t("at the crooked oak"),
    chapel: t("at the chapel"),
  },
  HIDES: Record<string, string> = {
    boat: t("in the old rowing boat"),
    tree: t("up in the apple tree"),
    clock: t("inside the big clock on the stairs"),
  },
  NOVELS: Record<string, string> = {
    pirates: t("The Pirate with the Umbrella"),
    ghost: t("The Ghost Who Had a Cold"),
    cheese: t("Murder at the Cheese Fair"),
  },
  GIFTS: Record<string, string> = { frog: t("the frog"), kite: t("the kite"), drum: t("the drum") },
  /** What the biscuits look like. */
  SHAPES: Record<string, string> = { frog: t("frogs"), kite: t("kites"), drum: t("drums") },
  SIDES: Record<string, string> = { left: t("left"), right: t("right") },
  TRICKS: Record<string, string> = { ink: t("the ink"), page: t("the pages"), clock: t("the clock in the tower") };

/* ---------- the rooms: `v` is what is said there, true or not. Nothing else may give a liar away ---------- */
interface Tale {
  door: string;
  says: (v: string) => Line[];
  note: (v: string) => string;
}
const TALES: Record<string, Tale> = {
  /* Monday */
  "0.nursery": {
    door: t("Olga folds very small socks with crowns on them."),
    says: (v) =>
      v === "king"
        ? [
            l(
              "olga",
              t(
                "He's nine, but he's the King. Somebody shook his hand once, like a cousin's. He didn't speak all day.",
              ),
            ),
            l("olga", t("So down you go, on your knee. He counts how long people stay there."), "glad"),
          ]
        : [
            l(
              "olga",
              t("All day long they kneel. He told me once that he only knows people by the tops of their heads."),
              "sad",
            ),
            l("olga", t("Give him your hand, like you would to anybody. Nobody ever does.")),
          ],
    note: (v) =>
      v === "king"
        ? t("The King wants people to kneel. No shaking hands.")
        : t("The King is tired of kneeling people. Shake his hand."),
  },
  "0.lamps": {
    door: t("Forty lamps, and Wick, black up to the elbows."),
    says: (v) =>
      v === "king"
        ? [
            l(
              "wick",
              t("I light his way at night. He practises being a king in front of the dark window. Very strict, he is."),
            ),
            l("wick", t("Whoever doesn't kneel, he says, thinks he's only a child. So kneel.")),
          ]
        : [
            l("wick", t("I light his way at night. Yesterday he asked me what a handshake feels like. A king!"), "sad"),
            l("wick", t("I showed him. Now he has soot on his sleeve and won't let them wash it.")),
          ],
    note: (v) =>
      v === "king"
        ? t("Whoever doesn't kneel takes the King for a child, and he minds.")
        : t("The King would love to shake somebody's hand."),
  },
  "0.coach": {
    door: t("Silas polishes a coach that is taller than the gate."),
    says: (v) => [
      l("silas", t("Three presents in your trunk? I've driven that boy since he was four. I know what he looks at.")),
      v === "frog"
        ? l("silas", t("I have to stop at every pond. He gets out and talks to the frogs. By name."), "glad")
        : v === "kite"
          ? l("silas", t("He leans out and looks up, the whole way. For kites. Twice he nearly fell out."), "glad")
          : l("silas", t("He drums on the coach door from here to the sea. With spoons. I've got dents."), "glad"),
    ],
    note: (v) =>
      v === "frog"
        ? t("On every drive the King gets out at the ponds, for the frogs.")
        : v === "kite"
          ? t("On every drive the King looks out for kites.")
          : t("On every drive the King drums on the coach door."),
  },
  "0.bakery": {
    door: t("Dot bakes biscuits. They have an odd shape today."),
    says: (v) => [
      v === "frog"
        ? l("dot", t("They're frogs! He always wants frogs. Last week he asked for one with a birthmark."), "laugh")
        : v === "kite"
          ? l("dot", t("They're kites! He always wants kites. With a tail of icing, or he sends them back."), "laugh")
          : l(
              "dot",
              t("They're drums! He always wants drums. He taps on each one first, and then he eats it."),
              "laugh",
            ),
      l("dot", t("If you've got a real one for him, you've won. I'd bet my rolling pin on it.")),
    ],
    note: (v) =>
      t("The King's biscuits have to look like {things}, always. A real one would make him happy.", {
        things: SHAPES[v],
      }),
  },
  /* Tuesday */
  "1.nursery": {
    door: t("Olga looks for a fox under the bed. A wooden one."),
    says: (v) =>
      v === "hard"
        ? [
            l("olga", t("They all let him win. He knows it. He told me he'd give his crown for one real game."), "sad"),
            l("olga", t("So don't be kind to him today. Beat him, if you can.")),
          ]
        : [
            l(
              "olga",
              t("He lost once, in spring. He lay under this bed until Thursday, together with the board."),
              "sad",
            ),
            l("olga", t("So let him win. It costs you nothing, and we can all sleep.")),
          ],
    note: (v) =>
      v === "hard"
        ? t("The King knows that everybody lets him win, and he hates it. Beat him.")
        : t("When the King loses, he lies under the bed for days. Let him win."),
  },
  "1.bakery": {
    door: t("Dot has flour on her nose and an opinion on games."),
    says: (v) =>
      v === "hard"
        ? [
            l("dot", t("I let him win once. He gave me his piece of cake and said: “That's for cheaters.”"), "shock"),
            l("dot", t("He'd rather lose for real. I've never seen anybody want to lose so badly.")),
          ]
        : [
            l(
              "dot",
              t("I won against him once. He was very brave about it. For about as long as an egg takes."),
              "sad",
            ),
            l("dot", t("His father always let him win. It's the one thing he has left of him. Do it, too.")),
          ],
    note: (v) =>
      v === "hard"
        ? t("Whoever lets the King win is a cheater to him. He wants a real game.")
        : t("The King's father always let him win. It would hurt him to lose."),
  },
  "1.coach": {
    door: t("Silas reads the back of a parcel, very slowly."),
    says: (v) => [
      l(
        "silas",
        t("Every month I take a parcel to the printer in town, for the Aunt. “School reports”, she says."),
        "sly",
      ),
      l(
        "silas",
        t("It came open once. On top it said “{book}”. She writes novels! At night!", { book: NOVELS[v] }),
        "laugh",
      ),
    ],
    note: (v) => t("Aunt Hedwig secretly writes novels. “{book}” is by her.", { book: NOVELS[v] }),
  },
  "1.study": {
    door: t("Nobody is here. The ink on the desk is still wet."),
    says: (v) => [
      l(
        "",
        t("The Aunt's desk. Under the school reports lies a thick pile of paper in her tidy hand."),
        "calm",
        `novel ${v}`,
      ),
      l("", t("“{book}. Chapter nine.” So it's Aunt Hedwig who writes it.", { book: NOVELS[v] })),
    ],
    note: (v) => t("“{book}” lies on Aunt Hedwig's desk, in her own hand.", { book: NOVELS[v] }),
  },
  /* Wednesday */
  "2.lamps": {
    door: t("Wick has seen something from up on his ladder."),
    says: (v) =>
      v === "custom"
        ? [
            l(
              "wick",
              t(
                "The Baron hands out the guest purse today. It's been done for two hundred years, always on day three.",
              ),
            ),
            l("wick", t("Whoever says no to it insults the whole house. One guest did. We don't sing about him.")),
          ]
        : [
            l(
              "wick",
              t("Last night the Baron sat at the Aunt's cash box. I saw it from the ladder. He filled a purse."),
              "sly",
            ),
            l("wick", t("If he gives that to somebody, I'd like to be somebody else.")),
          ],
    note: (v) =>
      v === "custom"
        ? t("The guest purse is an old custom. Whoever refuses it insults the house.")
        : t("The Baron filled a purse from the Aunt's cash box last night."),
  },
  "2.bakery": {
    door: t("Dot counts her change twice and shakes her head."),
    says: (v) =>
      v === "custom"
        ? [
            l("dot", t("You get your purse today! Every guest does. I bake the little cakes that go with it."), "glad"),
            l("dot", t("Just say thank you. My cousin's uncle was too polite to take his. The King cried."), "sad"),
          ]
        : [
            l(
              "dot",
              t("The Aunt scratches a little h into all her coins. And today the Baron paid me with one!"),
              "shock",
            ),
            l("dot", t("He's got a whole purse full. I wouldn't touch that with my oven glove.")),
          ],
    note: (v) =>
      v === "custom"
        ? t("Every guest gets a purse on the third day. Just say thank you.")
        : t("The Baron has a whole purse of coins with the Aunt's little h on them."),
  },
  "2.coach": {
    door: t("Silas is still talking about Monday."),
    says: (v) =>
      v === "king"
        ? [
            l("silas", t("So that was you on Monday, in front of the little throne. I've stood there, too.")),
            l("silas", t("You have to go down on one knee for that boy. That's what he likes. I've always said so.")),
          ]
        : [
            l("silas", t("So that was you on Monday, in front of the little throne. I've stood there, too.")),
            l("silas", t("You have to give that boy your hand. That's what he likes. I've always said so.")),
          ],
    note: (v) =>
      v === "king" ? t("The King likes it when people kneel.") : t("The King likes it when people shake his hand."),
  },
  "2.study": {
    door: t("Nobody is here. The cash box stands on the desk."),
    says: (v) =>
      v === "custom"
        ? [
            l(
              "",
              t("The cash box is locked and full. Next to it lies a long list with two hundred names."),
              "calm",
              "box full",
            ),
            l("", t("“The guest purse. Given on the third day, to every guest.” The last name on it is yours.")),
          ]
        : [
            l(
              "",
              t("The cash box is open and nearly empty. One coin is left, with a little h scratched into it."),
              "calm",
              "box empty",
            ),
            l("", t("On the lid is a fresh thumbprint. It smells of fish. Only the Baron smells of fish.")),
          ],
    note: (v) =>
      v === "custom"
        ? t("An old list on the desk: every guest gets a purse on the third day. Your name is on it.")
        : t("The Aunt's cash box has been robbed. Her coins have a little h on them, and the lid smells of the Baron."),
  },
  /* Thursday */
  "3.nursery": {
    door: t("Olga rolls up a very long list of rivers."),
    says: (v) => [
      l("olga", t("Examination today. He knows them all, and then she looks at him, and he knows none."), "sad"),
      l(
        "olga",
        t("Whisper, if you must. On her {side} side. She hears nothing with that ear, since the cannon at New Year.", {
          side: SIDES[v],
        }),
        "sly",
      ),
    ],
    note: (v) => t("Aunt Hedwig is deaf in her {side} ear.", { side: SIDES[v] }),
  },
  "3.bakery": {
    door: t("Dot shouts at the oven. She's practising."),
    says: (v) => [
      l("dot", t("When I ask the Aunt what she wants for supper, I always have to walk round the table first.")),
      l(
        "dot",
        t("If I say it into her {side} ear, she says “Very well”, and then she wonders about the fish.", {
          side: SIDES[v],
        }),
        "laugh",
      ),
    ],
    note: (v) => t("Whatever one says into Aunt Hedwig's {side} ear, she doesn't hear it.", { side: SIDES[v] }),
  },
  "3.coach": {
    door: t("Silas scrapes mud off a wheel. A lot of mud."),
    says: (v) => [
      l("silas", t("This country is soup with grass on it. I've lost two wheels, a trunk and a bishop."), "tired"),
      l(
        "silas",
        t("There's one place on the bank where a wheel never sinks: {place}. Rock, all the way down.", {
          place: PLACES[v],
        }),
      ),
    ],
    note: (v) => t("The bank is soft everywhere but {place}. There it's rock.", { place: PLACES[v] }),
  },
  "3.study": {
    door: t("Nobody is here. A map hangs over the chair to dry."),
    says: (v) => [
      l(
        "",
        t("An old map of the river. Everything on the bank is blue: “Mud. Mud. Deep mud. Mud.”"),
        "calm",
        `map ${v}`,
      ),
      l("", t("Only {place} somebody has drawn a small grey stone.", { place: PLACES[v] })),
    ],
    note: (v) => t("On the old map everything is mud. Only {place} there's rock.", { place: PLACES[v] }),
  },
  /* Friday */
  "4.lamps": {
    door: t("Wick was awake last night, as always."),
    says: (v) => [
      l(
        "wick",
        t("At four I put out the lamps, and there he was, in his nightshirt, with the crown under his arm."),
        "shock",
      ),
      l(
        "wick",
        v === "boat"
          ? t("He went down to the reeds and climbed into the old rowing boat. I said nothing. Nobody asked me.")
          : v === "tree"
            ? t("He went out and climbed up the apple tree. Quite well, too. I said nothing. Nobody asked me.")
            : t("He opened the big clock on the stairs and climbed in. I said nothing. Nobody asked me."),
      ),
    ],
    note: (v) => t("At four in the morning the King hid {place}.", { place: HIDES[v] }),
  },
  "4.study": {
    door: t("Nobody is here. The spyglass points somewhere."),
    says: (v) => [
      l(
        "",
        v === "clock"
          ? t("Somebody has left the spyglass at the crack of the door. You look through it, out to the stairs.")
          : t("Somebody has left the spyglass at the window. You look through it."),
        "calm",
        `glass ${v}`,
      ),
      l(
        "",
        v === "boat"
          ? t("The old rowing boat in the reeds. Two bare feet look out of it, and one of them wiggles.")
          : v === "tree"
            ? t("The apple tree. Something golden shines between the apples, and it has a nightshirt on.")
            : t("The big clock. A piece of nightshirt is caught in its door, and it breathes."),
      ),
    ],
    note: (v) =>
      v === "boat"
        ? t("Through the spyglass: bare feet in the old rowing boat.")
        : v === "tree"
          ? t("Through the spyglass: a crown and a nightshirt in the apple tree.")
          : t("Through the spyglass: a piece of nightshirt in the door of the big clock."),
  },
  "4.coach": {
    door: t("Silas sits on the coachman's box and looks worried."),
    says: (v) => [
      l("silas", t("He asked me yesterday how far it is to the end of the world. Because of Sunday."), "sad"),
      v === "speech"
        ? l("silas", t("It's the speech. Four pages! In front of everybody the words get stuck in him, he says."))
        : l("silas", t("It's the crown. It was his father's. It slides over his eyes, and then they laugh, he says.")),
    ],
    note: (v) =>
      v === "speech"
        ? t("The King is afraid of the long speech on Sunday.")
        : t("The King is afraid that the big crown slides over his eyes on Sunday."),
  },
  "4.nursery": {
    door: t("Olga holds an empty nightshirt hanger."),
    says: (v) =>
      v === "speech"
        ? [
            l(
              "olga",
              t("All night he said the same words into his pillow. “My dear people.” And then nothing more came."),
              "sad",
            ),
            l("olga", t("The crown he doesn't mind. He plays hoopla with it. It's that awful speech.")),
          ]
        : [
            l(
              "olga",
              t("He stood in front of the mirror last night. He nodded, and the crown fell down to his chin."),
              "sad",
            ),
            l("olga", t("The speech he knows by heart, forwards and backwards. It's that awful crown.")),
          ],
    note: (v) =>
      v === "speech"
        ? t("It's the speech the King is afraid of. The crown he doesn't mind.")
        : t("It's the crown the King is afraid of. The speech he knows by heart."),
  },
  /* Saturday */
  "5.bakery": {
    door: t("Dot baked for the Baron. He talked while he ate."),
    says: (v) => [
      l(
        "dot",
        t("He ate six buns and was in a wonderful mood. “Tomorrow”, he said, “nobody will build anything.”"),
        "shock",
      ),
      v === "ink"
        ? l("dot", t("And that it's a wonderful thing, ink. That there's a sort that is gone by Monday."))
        : v === "page"
          ? l("dot", t("And that nobody ever reads page seven. He has written a new one, he said. A nicer one."))
          : l("dot", t("And that a treaty counts only until noon. And that a clock can be made to be late.")),
    ],
    note: (v) =>
      v === "ink"
        ? t("The Baron talked over his buns. It's about ink that is gone by Monday.")
        : v === "page"
          ? t("The Baron talked over his buns. It's about a new page seven.")
          : t("The Baron talked over his buns. It's about the clock: it will be late."),
  },
  "5.lamps": {
    door: t("Wick sniffs at a bottle and holds it to the light."),
    says: (v) => [
      l("wick", t("The Baron's people were about last night, without a lamp. People like that always meet me."), "sly"),
      v === "ink"
        ? l("wick", t("They poured something into the big inkwell. I'd look at that ink very closely tomorrow."))
        : v === "page"
          ? l("wick", t("They had paper with them, and glue. One of them was practising the Aunt's handwriting."))
          : l("wick", t("They went up the clock tower with a screwdriver. The clock coughed, and then it went on.")),
    ],
    note: (v) =>
      v === "ink"
        ? t("At night the Baron's people poured something into the big inkwell.")
        : v === "page"
          ? t("At night the Baron's people copied the Aunt's handwriting, with paper and glue.")
          : t("At night the Baron's people were up at the clock in the tower."),
  },
  "5.nursery": {
    door: t("Olga draws a bridge for the King's bedroom wall."),
    says: (v) => [
      l("olga", t("He wants to see it when he wakes up. I've drawn it where the ground is good.")),
      l(
        "olga",
        {
          mill: t("At the old mill, that's where the rock is. Everybody knows that who was born here."),
          oak: t("At the crooked oak, that's where the rock is. Everybody knows that who was born here."),
          chapel: t("At the chapel, that's where the rock is. Everybody knows that who was born here."),
        }[v]!,
      ),
    ],
    note: (v) => t("The bank is rock {place}.", { place: PLACES[v] }),
  },
  "5.coach": {
    door: t("Silas shouts, and then he says sorry."),
    says: (v) => [
      l("silas", t("I drove the Aunt this morning. I always forget which side of her I have to sit on."), "tired"),
      l(
        "silas",
        t("It's her {side} ear that's no good. I told that ear all about my knee, for an hour.", { side: SIDES[v] }),
      ),
    ],
    note: (v) => t("It's Aunt Hedwig's {side} ear that's no good.", { side: SIDES[v] }),
  },
  /* Sunday */
  "6.nursery": {
    door: t("Olga irons the King. Well, his collar."),
    says: (v) => [
      l("olga", t("Keep still, Majesty! ... You there, listen. I heard the Baron on the stairs."), "cross"),
      l(
        "olga",
        v === "ink"
          ? t("“They can sign what they like, with that ink.” That's what he said. Word for word.")
          : v === "page"
            ? t("“They can sign what they like, with that page in it.” That's what he said. Word for word.")
            : t("“They can sign what they like, so long as it's after noon.” That's what he said. Word for word."),
      ),
    ],
    note: (v) =>
      v === "ink"
        ? t("The Baron on the stairs: they can sign what they like, with that ink.")
        : v === "page"
          ? t("The Baron on the stairs: they can sign what they like, with that page in it.")
          : t("The Baron on the stairs: they can sign what they like, so long as it's after noon."),
  },
  "6.coach": {
    door: t("Silas has driven the Baron. He's still laughing."),
    says: (v) => [
      l("silas", t("He forgot that a coachman has ears. He rubbed his hands all the way here."), "sly"),
      l(
        "silas",
        v === "ink"
          ? t("He had a little bottle with him. “Ink for people who won't be needing it long”, he said.")
          : v === "page"
            ? t("He had one single page with him, and he read it out to himself. It had a lot of ferry in it.")
            : t("He set his own watch by the tower, and then he set it right again. An hour, he said. Just an hour."),
      ),
    ],
    note: (v) =>
      v === "ink"
        ? t("In the coach the Baron had a little bottle of odd ink with him.")
        : v === "page"
          ? t("In the coach the Baron had one single page with him, all about ferries.")
          : t("In the coach the Baron had a lot to say about the clock in the tower. An hour, he said."),
  },
  "6.bakery": {
    door: t("Sixty rolls, one crown of dough, and Dot, in tears."),
    says: (v) => [
      l("dot", t("He came for his buns again, and he winked at me. He never winks!"), "shock"),
      l(
        "dot",
        v === "ink"
          ? t("His fingers were wet and black, and while I looked at them, they turned white again.")
          : v === "page"
            ? t("He had glue on his fingers, and a seven on his sleeve, back to front.")
            : t("He had oil on his fingers, the sort one uses for clocks. And cobwebs from up there."),
      ),
    ],
    note: (v) =>
      v === "ink"
        ? t("On the Baron's fingers was ink that turned white again.")
        : v === "page"
          ? t("On the Baron's fingers was glue, and a seven on his sleeve.")
          : t("On the Baron's fingers was clock oil."),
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
  olga: t("Olga stands at your door, with a sock in her hand. She has been twisting it for an hour."),
  silas: t("Silas stands at your door, without his hat. You've never seen him without it."),
  wick: t("Wick stands at your door, and his lamp isn't lit."),
  dot: t("Dot stands at your door, with a plate of biscuits. They're all broken."),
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
        t("Over there lives a king. He is nine. On Sunday he and I sign a treaty, and then there'll be a bridge."),
      ),
      l(
        "queen",
        t("You go over today. See to it that he still wants one on Sunday. My last envoy came home in a barrel."),
        "sly",
      ),
      l(
        "",
        t("The barrel is still here. In the lid the poor man has scratched a sentence, with a spoon."),
        "calm",
        "lid",
      ),
      l("", t("“Of the four servants one ALWAYS lies. The other three NEVER do.”")),
      l(
        "queen",
        t("What you see with your own eyes is true, of course. As for the rest: write down who said it."),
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
    lines: [l("", t("The little King expects you in an hour. Time for two rooms. One of the four always lies."))],
    rooms: ["nursery", "lamps", "coach", "bakery"],
  },
  {
    kind: "choice",
    day: 0,
    id: "greet",
    place: "little",
    ask: () => [
      l("", t("On the throne sits a boy. His feet don't reach the floor. Everybody looks at you. What do you do?")),
    ],
    options: (s) => {
      const k = TRUE(s).greet === "king";
      return [
        {
          id: "king",
          text: t("Down on one knee, eyes on the floor"),
          q: k ? 1 : -1,
          says: k
            ? [l("linus", t("You may stand up. That was a good one. The last one PATTED me."), "glad")]
            : [l("linus", t("Another top of a head. Please get up. I can't see who you are."), "sad")],
        },
        {
          id: "boy",
          text: t("Walk up to him and shake his hand"),
          q: k ? -1 : 1,
          says: k
            ? [l("linus", t("I'm the KING. You're supposed to go DOWN."), "cross")]
            : [
                l(
                  "linus",
                  t("Oh! A hand. Hello. ... Nobody ever does that. You can have it back in a moment."),
                  "glad",
                ),
              ],
        },
        mid(t("Bow a little, and wait"), [
          l("linus", t("Good day. Were you going to do something else as well?"), "calm"),
        ]),
      ];
    },
    clues: about("greet").filter((k) => +k[0] < 1),
    missed: (s) =>
      TRUE(s).greet === "king"
        ? t("The King wants people to kneel. He's afraid they take him for a child.")
        : t("The King is tired of kneeling people. He likes a handshake."),
  },
  {
    kind: "choice",
    day: 0,
    id: "gift",
    place: "little",
    ask: () => [
      l(
        "hedwig",
        t("I am his aunt. Until he's grown up, I do the sums here. You've brought him something, I hope?"),
        "calm",
      ),
      l("", t("There are three presents in your trunk. One is for the King. Which one?"), "calm", "trunk"),
    ],
    options: (s) =>
      (["frog", "kite", "drum"] as const).map((v) => ({
        id: v,
        text: { frog: t("The frog in the jar"), kite: t("The red kite"), drum: t("The tin drum") }[v],
        ...(v === TRUE(s).gift ? { q: 2 } : { q: -1 }),
        says:
          v === TRUE(s).gift
            ? [
                {
                  frog: l("linus", t("A FROG! Has she got a name? She has now. She's called Bartholomew."), "laugh"),
                  kite: l(
                    "linus",
                    t("It's got a TAIL! Aunt, look at the tail! Is there wind? Somebody look if there's wind!"),
                    "laugh",
                  ),
                  drum: l("linus", t("BOOM! Did you hear that? BOOM! That was ME!"), "laugh"),
                }[v],
                l("hedwig", t("He hasn't laughed since autumn. ... Don't let it become a habit."), "calm"),
              ]
            : [
                l("linus", t("Thank you very much."), "sad"),
                l(
                  "",
                  t("He's been well brought up. But he looks past you, into the trunk, at {gift}.", {
                    gift: GIFTS[TRUE(s).gift],
                  }),
                ),
              ],
      })),
    clues: about("gift"),
    missed: (s) => t("What the King would have loved was {gift}.", { gift: GIFTS[TRUE(s).gift] }),
  },
  {
    kind: "scene",
    day: 0,
    id: "fox",
    place: "little",
    lines: () => [
      l("linus", t("Do you know Fox and Geese? Tomorrow at ten. I've got a board under my bed."), "sly"),
      l("linus", t("Don't tell my aunt. She thinks it's geography.")),
    ],
  },
  /* ===== Tuesday ===== */
  {
    kind: "rooms",
    day: 1,
    id: "tue",
    visits: 2,
    lines: [
      l("", t("First a game with the King, then tea with his aunt. Two rooms before that. Nobody is in the study.")),
    ],
    rooms: ["nursery", "bakery", "coach", "study"],
  },
  {
    kind: "choice",
    day: 1,
    id: "game",
    place: "nursery",
    ask: () => [
      l("linus", t("Your turn. ... It's your turn. ... You're thinking VERY long."), "calm", "geese"),
      l("", t("One move, and you've won. He has seen it, too. He's holding his breath.")),
    ],
    options: (s) => {
      const hard = TRUE(s).game === "hard";
      return [
        {
          id: "hard",
          text: t("Make that move, and win"),
          q: hard ? 2 : -1,
          says: hard
            ? [l("linus", t("You BEAT me! Nobody ever beats me! How did you do that? Again! AGAIN!"), "laugh")]
            : [
                l("linus", t("Oh. ... I don't think I want to play any more."), "sad"),
                l("", t("He puts the geese back into the box, one after the other, and he counts them.")),
              ],
        },
        {
          id: "let",
          text: t("Make a silly mistake, and let him win"),
          q: hard ? -1 : 2,
          says: hard
            ? [l("linus", t("You did that on purpose. EVERYBODY does it on purpose. Go away."), "cross")]
            : [l("linus", t("I won! I WON! Did you see the goose? Did you see what she DID?"), "laugh")],
        },
        mid(t("Knock the board over with your elbow"), [
          l("linus", t("Oh. ... Well. It was a very good game until the earthquake."), "calm"),
        ]),
      ];
    },
    clues: about("game"),
    missed: (s) =>
      TRUE(s).game === "hard"
        ? t("The King knows that everybody lets him win. He wanted a real game.")
        : t("The King can't bear to lose. His father always let him win."),
  },
  {
    kind: "choice",
    day: 1,
    id: "book",
    place: "school",
    ask: () => [
      l(
        "hedwig",
        t("Sit. Tea. You can read, I hope? Three novels are going round here, and nobody knows who writes them."),
        "calm",
      ),
      l("hedwig", t("Rubbish, I suppose. ... Which one did you like best?"), "sly"),
    ],
    options: (s) =>
      (["pirates", "ghost", "cheese"] as const).map((v) => ({
        id: v,
        text: t("“{book}.”", { book: NOVELS[v] }),
        g: v === TRUE(s).book ? 2 : -1,
        says:
          v === TRUE(s).book
            ? [
                l("hedwig", t("That one? Really? ... What did you like about it? Slowly. And everything."), "glad"),
                l("", t("She pours you a second cup. She has gone quite pink.")),
              ]
            : [
                l(
                  "hedwig",
                  t("That one! It has spelling mistakes! Now, “{book}”, THAT is a book.", {
                    book: NOVELS[TRUE(s).book],
                  }),
                  "cross",
                ),
                l("hedwig", t("So I hear.")),
              ],
      })),
    clues: about("book"),
    missed: (s) => t("Aunt Hedwig writes novels at night. “{book}” is by her.", { book: NOVELS[TRUE(s).book] }),
  },
  {
    kind: "scene",
    day: 1,
    id: "pike",
    place: "corridor",
    lines: () => [
      l(
        "pike",
        t("Ah, the visitor from the dry side. Pike. Baron Pike. All the ferries here are mine. All nine."),
        "sly",
      ),
      l("pike", t("A bridge! What a sweet idea. People would simply WALK across. For nothing. Good night.")),
    ],
  },
  /* ===== Wednesday ===== */
  {
    kind: "rooms",
    day: 2,
    id: "wed",
    visits: 2,
    lines: [l("", t("The Baron wants to give you something at noon. Two rooms. And who has been lying to you?"))],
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
        t("For our dear guest! A purse. With the warmest wishes of the house. Take it, take it!"),
        "glad",
        "purse",
      ),
      l("", t("It's heavy. The whole court is looking on, and somehow it's very quiet.")),
    ],
    options: (s) => {
      const fine = TRUE(s).purse === "custom";
      return [
        {
          id: "custom",
          text: t("“Thank you. That's very kind.”"),
          q: fine ? 1 : -1,
          g: fine ? 1 : -1,
          d: 1,
          says: fine
            ? [
                l("", t("Everybody claps. Every guest has had that purse, for two hundred years.")),
                l("hedwig", t("At last somebody who knows how one does it here."), "glad"),
              ]
            : [
                l(
                  "hedwig",
                  t("One moment. There's a little h on these coins. They're from MY box. Where did you get them?"),
                  "rage",
                ),
                l("pike", t("From me? I'm shocked. I'm quite, quite shocked."), "sly"),
              ],
        },
        {
          id: "stolen",
          text: t("“No, thank you. I don't need any money.”"),
          q: fine ? -1 : 1,
          g: fine ? -1 : 1,
          d: -1,
          says: fine
            ? [
                l(
                  "linus",
                  t("But that's the guest purse. EVERYBODY takes the guest purse. Don't you like it here?"),
                  "sad",
                ),
                l("hedwig", t("Two hundred years. And then you."), "cross"),
              ]
            : [
                l(
                  "",
                  t(
                    "The Baron lets go of it a little too early. Coins roll everywhere, and on each one is a little h.",
                  ),
                ),
                l("hedwig", t("From MY box! And our guest is the only one who didn't want them. Interesting."), "glad"),
              ],
        },
        mid(t("“For the musicians!” And throw it to them"), [
          l("", t("The musicians play a good deal louder. Nobody can say anything against that.")),
          l("pike", t("How ... generous."), "cross"),
        ]),
      ];
    },
    clues: about("purse"),
    missed: (s) =>
      TRUE(s).purse === "custom"
        ? t("The guest purse is an old custom. Everybody takes it.")
        : t("The coins came out of Aunt Hedwig's own cash box."),
  },
  {
    kind: "choice",
    day: 2,
    id: "who",
    place: "school",
    ask: () => [
      l("hedwig", t("Shut the door. Somebody in this house gets money from the Baron, and lies for it."), "cross"),
      l("hedwig", t("You've been running from one to the other for three days. Who is it?"), "calm"),
    ],
    options: (s) => [
      ...SERVANTS.map((w) => ({
        id: w,
        text: t("“{name}.”", { name: NAMES[w] }),
        g: w === s.a!.liar ? 2 : -2,
        d: w === s.a!.liar ? -1 : 0,
        says:
          w === s.a!.liar
            ? [
                l("hedwig", t("I'd hoped it was somebody else. One always does. ... Well seen."), "sad"),
                l("", t("She says nothing more. But she gives you the key to the good biscuits.")),
              ]
            : [
                l(
                  "hedwig",
                  t("{name} once carried me through a flood. Think again. And not aloud.", { name: FIRST[w] }),
                  "cross",
                ),
              ],
      })),
      mid(t("“I don't know yet.”"), [
        l("hedwig", t("Better than a wrong name. Don't believe anybody too quickly. Me neither."), "calm"),
      ]),
    ],
    clues: Object.keys(SAYS).filter((k) => +k[0] < 3),
    missed: (s) =>
      t("It was {name} who lied, from Monday to Wednesday, every single time.", { name: FIRST[s.a!.liar] }),
  },
  {
    kind: "scene",
    day: 2,
    id: "sorry",
    place: "corridor",
    lines: (s) => [
      l("", CONFESS[s.a!.liar]),
      l(s.a!.liar, t("It was me. All that I told you was wrong. He pays by the lie. I won't do it any more."), "sad"),
      l(
        s.a!.liar,
        t("But he has already found somebody else! From tomorrow on it's one of the other three. He didn't say who."),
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
      l("", t("The King's examination, and then: where shall the bridge stand? Two rooms. Somebody NEW is lying now.")),
    ],
    rooms: ["nursery", "bakery", "coach", "study"],
  },
  {
    kind: "choice",
    day: 3,
    id: "ear",
    place: "school",
    ask: () => [
      l("hedwig", t("Examination! The nine rivers of this country, please, from north to south."), "calm"),
      l("linus", t("The Reed. The ... Moor. The Otter. And the ... um."), "shock"),
      l("", t("You know them: they hang on the wall outside. You could whisper, if only his aunt didn't hear it.")),
    ],
    options: (s) => [
      ...(["left", "right"] as const).map((v) => ({
        id: v,
        text: { left: t("Whisper it to him, on her left side"), right: t("Whisper it to him, on her right side") }[v],
        q: v === TRUE(s).ear ? 2 : -1,
        g: v === TRUE(s).ear ? 0 : -1,
        says:
          v === TRUE(s).ear
            ? [
                l("linus", t("... the Little Otter, the Wet Monday and the Long Sigh!"), "laugh"),
                l("hedwig", t("Nine out of nine. I must be a better teacher than I thought."), "glad"),
              ]
            : [
                l(
                  "hedwig",
                  t("I HEARD that. I'm deaf in the OTHER ear, young person. The {side} one.", {
                    side: SIDES[TRUE(s).ear],
                  }),
                  "cross",
                ),
                l("linus", t("Now I've got to write them all out. Ninety times."), "sad"),
              ],
      })),
      mid(t("Stay where you are, and look at the ceiling"), [
        l("hedwig", t("Four out of nine."), "calm"),
        l("linus", t("It's all right. Last year it was three."), "calm"),
      ]),
    ],
    clues: about("ear").filter((k) => +k[0] < 4),
    missed: (s) => t("Aunt Hedwig is deaf in her {side} ear.", { side: SIDES[TRUE(s).ear] }),
  },
  {
    kind: "choice",
    day: 3,
    id: "bridge",
    place: "council",
    ask: () => [
      l("linus", t("I've drawn the bridge three times. But where does it go?"), "glad"),
      l("hedwig", t("It has to stand on something, Linus. Half of this country is soup. Well, envoy?"), "calm"),
    ],
    options: (s) =>
      (["mill", "oak", "chapel"] as const).map((v) => ({
        id: v,
        text: { mill: t("“At the old mill.”"), oak: t("“At the crooked oak.”"), chapel: t("“At the chapel.”") }[v],
        q: v === TRUE(s).bridge ? 1 : -1,
        g: v === TRUE(s).bridge ? 2 : -1,
        says:
          v === TRUE(s).bridge
            ? [
                l("", t("They ram a pole into the ground. It stands. The builder puts his arms around it.")),
                l("hedwig", t("Rock! Two hundred years of soup, and there's ROCK!"), "laugh"),
              ]
            : [
                l("", t("They ram a pole into the ground. It goes down, and down, and then it isn't there any more.")),
                l(
                  "hedwig",
                  t("That was a very good pole. We'll build it {place}. There's rock, it turns out.", {
                    place: PLACES[TRUE(s).bridge],
                  }),
                  "cross",
                ),
              ],
      })),
    clues: about("bridge").filter((k) => +k[0] < 4),
    missed: (s) => t("The only rock on the whole bank is {place}.", { place: PLACES[TRUE(s).bridge] }),
  },
  /* ===== Friday ===== */
  {
    kind: "scene",
    day: 4,
    id: "gone",
    place: "nursery",
    lines: () => [
      l("hedwig", t("His bed is empty! There's only a note: “I'm not here.”"), "shock"),
      l("hedwig", t("If the whole court goes looking for him, he'll never forgive us. Find him. Quietly."), "sad"),
    ],
  },
  {
    kind: "rooms",
    day: 4,
    id: "fri",
    visits: 2,
    lines: [l("", t("Where is he, and what is he so afraid of? There's time for two rooms."))],
    rooms: ["lamps", "study", "coach", "nursery"],
  },
  {
    kind: "choice",
    day: 4,
    id: "hide",
    place: "corridor",
    then: "reeds",
    ask: () => [
      l("", t("You can look in one place without anybody noticing. Then the whole house will be awake. Where?")),
    ],
    options: (s) =>
      (["boat", "tree", "clock"] as const).map((v) => ({
        id: v,
        text: {
          boat: t("In the old rowing boat"),
          tree: t("Up in the apple tree"),
          clock: t("Inside the big clock on the stairs"),
        }[v],
        q: v === TRUE(s).hide ? 2 : -1,
        g: v === TRUE(s).hide ? 1 : 0,
        says:
          v === TRUE(s).hide
            ? [
                l(
                  "linus",
                  t("How did you find me? ... Did you tell anybody? No? Then you can sit down here, too."),
                  "calm",
                ),
              ]
            : [
                l(
                  "",
                  t("Nobody. Ten minutes later forty people shout his name. They find him {place}.", {
                    place: HIDES[TRUE(s).hide],
                  }),
                ),
                l("linus", t("They ALL saw me. In my NIGHTSHIRT."), "cross"),
              ],
      })),
    clues: about("hide"),
    missed: (s) => t("The King was sitting {place}.", { place: HIDES[TRUE(s).hide] }),
  },
  {
    kind: "choice",
    day: 4,
    id: "why",
    place: "reeds",
    ask: () => [
      l("", t("Later you sit by the water, the two of you. He throws a stone at it, and misses."), "calm"),
      l("linus", t("Do I HAVE to do it on Sunday? All of it?"), "sad"),
    ],
    options: (s) => {
      const talk = TRUE(s).why === "speech";
      return [
        {
          id: "speech",
          text: t("“We'll cross out the speech. You say one sentence.”"),
          q: talk ? 2 : -1,
          says: talk
            ? [l("linus", t("One? ... I can do one. I could even do two. ... No. One."), "glad")]
            : [
                l(
                  "linus",
                  t("I LIKE the speech. It's the crown! It falls over my eyes, and everybody laughs."),
                  "cross",
                ),
              ],
        },
        {
          id: "crown",
          text: t("“We'll put a thick sock into the crown. Then it sits.”"),
          q: talk ? -1 : 2,
          says: talk
            ? [
                l(
                  "linus",
                  t("The crown's all right. It's the SPEECH. The words get stuck, and then they all wait."),
                  "cross",
                ),
              ]
            : [l("linus", t("A sock? In the CROWN? ... Can it be a striped one?"), "laugh")],
        },
        mid(t("“You'll do it very well.”"), [
          l("linus", t("That's what grown-ups always say. Just before it goes wrong."), "calm"),
        ]),
      ];
    },
    clues: about("why"),
    missed: (s) =>
      TRUE(s).why === "speech"
        ? t("The King was afraid of the speech. The crown he didn't mind.")
        : t("The King was afraid of the crown. The speech he knew by heart."),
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
        t("You're clever. Clever people get tired of other people's bridges. Whoever crosses my river pays ME."),
        "sly",
      ),
      l("pike", t("Tomorrow you needn't do a thing. Only look out of the window. Shall we say: a ferry of your own?")),
    ],
    options: (s) => [
      {
        id: "accept",
        text: t("“What colour is the ferry?”"),
        d: 2,
        flag: "traitor",
        says: [l("pike", t("Yellow, my dear. Yellow."), "laugh")],
      },
      {
        id: "slip",
        text: t("Say yes, mean no, and ask him a little"),
        g: -1,
        flag: "slip",
        says: [
          l(
            "pike",
            t(
              "A yellow one, for you! And you think I'd play with {trick}? Ha! Much too simple. I've got something better.",
              { trick: TRICKS[s.a!.slip] },
            ),
            "glad",
          ),
          l("", t("He shakes your hand for a long time. Aunt Hedwig sees it from the schoolroom window.")),
        ],
      },
      {
        id: "refuse",
        text: t("“I like bridges.”"),
        d: -2,
        says: [l("pike", t("What a pity. It's a very wet country, you know."), "cross")],
      },
    ],
    clues: ["pike"],
    missed: () => t("The Baron earns money with every ferry. He never wanted a bridge."),
  },
  {
    kind: "rooms",
    day: 5,
    id: "sat",
    visits: 2,
    lines: [l("", t("What is the Baron up to? And who lies for him now? Two rooms, and tonight you'll need a name."))],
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
        t("The treaty is written. Tonight it sleeps inside my piano. The Baron's people will look for it."),
        "calm",
        "treaty",
      ),
      l(
        "hedwig",
        t("So let them look in the boat house! The Baron must hear it from his own liar. Whom do we tell?"),
        "sly",
      ),
    ],
    options: (s) => [
      ...SERVANTS.map((w) => ({
        id: w,
        text: t("{name}: “It's in the boat house!”", { name: FIRST[w] }),
        flag: w === s.a!.next ? "fooled" : undefined,
        says: [
          l(w, t("In the boat house? I won't tell a soul. Not a soul!"), "shock"),
          l("", t("And off goes {name}, rather quickly.", { name: FIRST[w] })),
        ],
      })),
      mid(t("Nobody. You sit on the piano all night"), [
        l("", t("It's a hard piano. Every time you nod off, it plays a wrong note.")),
      ]),
    ],
    clues: Object.keys(SAYS).filter((k) => +k[0] > 2 && +k[0] < 6),
    missed: (s) => t("From Thursday on it was {name} who lied, every single time.", { name: FIRST[s.a!.next] }),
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
              t("In the morning the boat house lies on the grass, plank by plank. Somebody was looking for something."),
            ),
            l(
              "hedwig",
              t("So it was {name}. And the treaty slept like a baby. Now he has one trick left.", {
                name: FIRST[s.a!.next],
              }),
              "laugh",
            ),
          ]
        : [
            s.log.some((q) => q.id === "tell" && q.pick === "mid")
              ? l(
                  "",
                  t(
                    "At four they came, lifted the piano with you on it, and put you both down in the garden. Politely.",
                  ),
                )
              : l("", t("The boat house stands where it always stood. The piano lies on its back.")),
            l("hedwig", t("It's GONE! Sixty guests, and no treaty! Has nobody any paper in this house?"), "rage"),
            l("linus", t("I've got a napkin."), "calm"),
          ],
  },
  {
    kind: "rooms",
    day: 6,
    id: "sun",
    visits: 1,
    when: (s) => has(s, "fooled"),
    lines: [l("", t("At noon they sign. What has the Baron got left? There's time for one last room."))],
    rooms: ["nursery", "coach", "bakery"],
  },
  {
    kind: "choice",
    day: 6,
    id: "greet2",
    place: "pier",
    then: "little",
    ask: () => [
      l(
        "queen",
        t("What a lot of water. I was sick twice. Quick, before the door opens: how do I greet him?"),
        "tired",
      ),
      l("", t("She's asking you. Somebody always knows, and today it's you.")),
    ],
    options: (s) => {
      const k = TRUE(s).greet === "king";
      return [
        {
          id: "king",
          text: t("“On one knee, Majesty.”"),
          q: k ? 1 : -1,
          says: k
            ? [
                l("queen", t("I haven't done that for thirty years. Did you hear my knee?"), "glad"),
                l("linus", t("That was VERY good. You may get up. Do you need help?"), "laugh"),
              ]
            : [
                l("linus", t("Another top of a head. This one has a crown on it."), "sad"),
                l("queen", t("Who told me to do that?"), "cross"),
              ],
        },
        {
          id: "boy",
          text: t("“Shake his hand, Majesty.”"),
          q: k ? -1 : 1,
          says: k
            ? [
                l("linus", t("She only shook my hand. In front of ALL of them."), "sad"),
                l("queen", t("Who told me to do that?"), "cross"),
              ]
            : [
                l("linus", t("Your hand's quite cold. Mine's warm. Do you want to keep it a bit?"), "laugh"),
                l("queen", t("I'd like that very much."), "glad"),
              ],
        },
        mid(t("“As you always do, Majesty.”"), [
          l("queen", t("Then I'll nod. A nod is never wrong. It's never quite right, either."), "calm"),
          l("linus", t("Good day, Queen."), "calm"),
        ]),
      ];
    },
    clues: about("greet"),
    missed: (s) =>
      TRUE(s).greet === "king"
        ? t("The King wants people to kneel, even queens.")
        : t("The King likes a handshake, even from a queen."),
  },
  {
    kind: "choice",
    day: 6,
    id: "quiet",
    place: "little",
    when: (s) => has(s, "traitor"),
    ask: () => [l("pike", t("Such lovely ducks today. Don't you think? Over there. Out of the window."), "sly")],
    options: () => [
      {
        id: "look",
        text: t("Look at the ducks"),
        end: "toll",
        says: [
          l("", t("They're very nice ducks. Behind you a king and a queen sign something that is worth nothing.")),
          l("pike", t("Thank you. That was all."), "laugh"),
        ],
      },
      {
        id: "say",
        text: t("“He promised me a ferry if I keep quiet.”"),
        g: -1,
        d: -3,
        says: [l("hedwig", t("And you tell me that NOW?"), "cross"), l("linus", t("But you did tell."), "calm")],
      },
    ],
    clues: ["pike"],
    missed: () => t("The Baron earns money with every ferry. A treaty he likes can't be a good one."),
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
        t("It counts only if it's signed by noon. We have time to look at ONE thing. What has he done to it?"),
        "cross",
        "treaty",
      ),
    ],
    options: (s) =>
      (["ink", "page", "clock"] as const).map((v) => ({
        id: v,
        text: {
          ink: t("“The ink. Take mine!”"),
          page: t("“The pages. Read them all again!”"),
          clock: t("“The clock. Somebody run up the tower!”"),
        }[v],
        flag: v === TRUE(s).plan ? "signed" : undefined,
        says:
          v === TRUE(s).plan
            ? {
                ink: [
                  l("", t("You write your name with the Baron's ink and count to ten. Then there's no name there.")),
                  l("hedwig", t("By Monday we'd have had a very clean sheet of paper. Bring OUR ink!"), "shock"),
                ],
                page: [
                  l(
                    "hedwig",
                    t("Page seven! “The bridge belongs to the Baron, and so does everybody on it.” OUT with it!"),
                    "rage",
                  ),
                  l("", t("It was glued in very nicely. She tears it into nine pieces, one for every ferry.")),
                ],
                clock: [
                  l("", t("The clock says five to eleven. The sun says five to twelve.")),
                  l("hedwig", t("FIVE MINUTES! Linus, sign! Your whole name, and quickly!"), "shock"),
                ],
              }[v]
            : [
                l(
                  "",
                  t("There's nothing wrong with it. So they sign. The King does it with his tongue between his teeth."),
                ),
              ],
      })),
    clues: about("plan"),
    missed: (s) =>
      ({
        ink: t("The Baron had poured ink into the inkwell that is gone by Monday."),
        page: t("The Baron had glued in a page seven of his own."),
        clock: t("The Baron had made the clock in the tower an hour late."),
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
            l("linus", t("“Bridge. Yes. Linus.” I've written it on the napkin. Does that count?"), "calm"),
            l("queen", t("To me it does."), "glad"),
            l("hedwig", t("A napkin counts a little. On Tuesdays, I should think."), "tired"),
          ]
        : has(s, "signed")
          ? [
              TRUE(s).why === "speech"
                ? l("linus", t("My dear people: it's OPEN! ... Well. It will be. That was my sentence."), "laugh")
                : l(
                    "linus",
                    t("It's OPEN! Well. It will be. And look: it doesn't slide! There's a sock in it!"),
                    "laugh",
                  ),
              l("pike", t("Nine ferries. NINE. What do I do with nine ferries now?"), "rage"),
              l("queen", t("Tie them together. Then you've nearly got a bridge."), "laugh"),
            ]
          : [
              l(
                "",
                {
                  ink: t("It's a lovely feast. On Monday morning the treaty is a clean white sheet of paper."),
                  page: t(
                    "It's a lovely feast. On Monday somebody reads page seven. The bridge belongs to the Baron, it says there.",
                  ),
                  clock: t("It's a lovely feast. Then the clock strikes twelve, and it has been one for a long time."),
                }[TRUE(s).plan],
              ),
              l("pike", t("What a pity. What a very great pity."), "laugh"),
              l(
                "hedwig",
                t("But sixty people heard the King say yes. That counts a little. On Tuesdays, I should think."),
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
      l("hedwig", t("I never say this. So listen: thank you."), "glad"),
      l("linus", t("You can wish for something. Kings have to do that, I looked it up."), "glad"),
    ],
    options: () => [
      {
        id: "bridge",
        text: t("“I'd like to be the first one across.”"),
        end: "bridge",
        says: [l("linus", t("And I'm the second! No. The first from the OTHER side!"), "laugh")],
      },
      {
        id: "stay",
        text: t("“A room here, with a window on the river.”"),
        end: "stay",
        says: [
          l("linus", t("You're STAYING? Aunt! They're STAYING!"), "laugh"),
          l("queen", t("And who tells me now that my crown is crooked? ... Go on. Stay."), "sad"),
        ],
      },
    ],
    clues: ["signed"],
    missed: () => "",
  },
];

/* ---------- what could have been known ---------- */
const names = (a: string[]) =>
  a.length < 2 ? a.join("") : t("{list} and {last}", { list: a.slice(0, -1).join(t(", ")), last: a[a.length - 1] });
/** What was heard about a thing, with who said it. */
const heard = (s: State, topic: Topic | null, seen = s.seen) =>
  seen.filter((k) => SAYS[k] && (topic === null || SAYS[k][1] === topic));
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
    topic = ABOUT[b.id] ?? null;
  if (!b.clues.some((c) => SAYS[c])) return { how: "told", t: truth };
  const half = b.day < 3 || b.id === "greet2",
    who = worlds(s, half);
  if (sure(b, s)) {
    /* how one could know it: from the study, from two who agree, or because it was clear who lies */
    const own = topic && heard(s, topic).find((k) => !SAYS[k][0]),
      liar = who.length === 1 ? FIRST[who[0].liar] : "";
    return {
      how: "notebook",
      t: own
        ? `${truth} ${t("You saw it in the study.")}`
        : !topic
          ? `${truth} ${t("Nobody else fits all the notes.")}`
          : liar
            ? `${truth} ${t("And it was clear by then that {name} is the one who lies.", { name: liar })}`
            : `${truth} ${t(heard(s, topic).length > 1 ? "{names} said so, and two who agree can't be lying." : "{names} said so, and that one couldn't be lying.", { names: names([...new Set(heard(s, topic).map((k) => FIRST[SAYS[k][0] as Servant]))]) })}`,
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
        ? t("And one's own eyes don't lie.")
        : claim(s.a!, one) === s.a!.is[about]
          ? t("With that it would have been certain.")
          : t(
              topic && topic !== about
                ? "That's what {name} says, and it's a lie. Beside your other notes you would have caught it, and known whom to believe."
                : "That's what {name} says, and it's a lie. Beside your other notes you would have caught it.",
              { name: FIRST[who] },
            );
    return {
      how: "missed",
      t: `${t("{room}, {day}.", { room: ROOMS[one.slice(2) as Room], day: DAYS[+one[0]] })} ${FAR_LOOKS[one].note(s)} ${why} ${truth}`,
    };
  }
  return { how: "guess", t: truth };
};

/* ---------- how it ends ---------- */
export const FAR_ENDS: Record<FarEnd, { name: string; stars: number; place: Place; cast: [Who, Mood][]; t: string }> = {
  crow: {
    name: t("The scarecrow"),
    stars: 1,
    place: "reeds",
    cast: [["you", "shock"]],
    t: t(
      "The King thought for a long time about the worst thing there is. Now you stand in the reeds with your arms out. The birds aren't afraid any more. One has moved in.",
    ),
  },
  lines: {
    name: t("Ninety times"),
    stars: 1,
    place: "school",
    cast: [
      ["you", "tired"],
      ["hedwig", "calm"],
    ],
    t: t(
      "“I must not.” Aunt Hedwig didn't say what. You write it ninety times, and when you've finished, she finds a spelling mistake.",
    ),
  },
  barrel: {
    name: t("Home in a barrel"),
    stars: 1,
    place: "pier",
    cast: [["you", "sad"]],
    t: t(
      "It's dry in there, and it turns slowly. You have a spoon with you. By the time they fish you out, you've scratched a second sentence below the first: “He's right.”",
    ),
  },
  toll: {
    name: t("A ferry of your own"),
    stars: 1,
    place: "pier",
    cast: [
      ["you", "sad"],
      ["pike", "glad"],
    ],
    t: t(
      "It's yellow, and it leaks. You pay the Baron for the water. When somebody asks about the bridge, you look at the ducks. You're good at it by now.",
    ),
  },
  tuesday: {
    name: t("Open on Tuesdays"),
    stars: 2,
    place: "reeds",
    cast: [["you", "calm"]],
    t: t(
      "The bridge is a rope and two planks, and it's open on Tuesdays, from ten to eleven. You stand there with a little flag. So far it has been mostly ducks.",
    ),
  },
  teacher: {
    name: t("The first reader"),
    stars: 2,
    place: "school",
    cast: [
      ["hedwig", "glad"],
      ["you", "tired"],
    ],
    t: t(
      "Aunt Hedwig has written a fourth novel, and you're the first who may read it. Also the second and the third. In chapter nine somebody falls into the soup who looks exactly like you.",
    ),
  },
  frogs: {
    name: t("Minister for Frogs"),
    stars: 2,
    place: "little",
    cast: [
      ["linus", "glad"],
      ["you", "calm"],
    ],
    t: t(
      "It's a real office, with a hat. The King has thought it up himself. In spring you count the frogs, and in autumn you sign a paper that they've all gone to bed.",
    ),
  },
  stay: {
    name: t("A window on the river"),
    stars: 3,
    place: "nursery",
    cast: [
      ["linus", "laugh"],
      ["you", "glad"],
      ["hedwig", "sly"],
    ],
    t: t(
      "You have the room above the school. On Sundays you play Fox and Geese with a king who is ten now. Sometimes he wins and sometimes you do, and nobody has to ask how.",
    ),
  },
  bridge: {
    name: t("First across the bridge"),
    stars: 3,
    place: "pier",
    cast: [
      ["queen", "laugh"],
      ["you", "glad"],
      ["linus", "laugh"],
    ],
    t: t(
      "It takes four minutes. In the middle is a line in chalk, and on the line sits a boy with a crown and dangles his feet. They don't reach the water yet. He has brought biscuits.",
    ),
  },
};
/** What happened outside the rooms and belongs into the notebook. */
export const farNotes = (s: State): [number, string][] => {
  const a: Abroad = s.a!,
    out: [number, string][] = [
      [0, t("In the lid of the barrel: of the four servants one always lies. The others never do.")],
    ];
  if (s.log.some((q) => q.id === "who"))
    out.push([
      3,
      t("Until Wednesday it was {name} who lied. From Thursday on it's one of the other three.", {
        name: FIRST[a.liar],
      }),
    ]);
  if (has(s, "slip"))
    out.push([
      5,
      t("The Baron thinks you're his. He laughed at the idea with {trick}: he's doing something else.", {
        trick: TRICKS[a.slip],
      }),
    ]);
  return out;
};
