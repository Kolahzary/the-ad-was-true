// Nine chapters with four nights each, and what the text box says. It starts like a cute old game.
import { t } from "../../../shared/texts.ts";
import type { Helper } from "./rules.ts";

export const NAME: Record<Helper, string> = {
  lumi: t("Lumi"),
  dob: t("Dob"),
  skree: t("Skree"),
  wim: t("Wim"),
};
export const CAN: Record<Helper, string> = {
  lumi: t(
    "Lumi shines when you put it down. Nobody walks in the light, but whoever stands right beside you still reaches you.",
  ),
  dob: t("Dob is heavy. It holds a stone down, and it is in everybody's way."),
  skree: t("Skree sings when you put it down. The tall ones who can see it go to it and listen."),
  wim: t("Put Wim into the water, and you can walk over it."),
};
export interface Chapter {
  title: string;
  blurb: string;
  nights: { name: string; before: string; after: string }[];
}
const STORY: Chapter[] = [
  {
    title: "Only grass",
    blurb: "A village, a path, and the lamp at home. What could happen?",
    nights: [
      {
        name: "The short way",
        before: "It is late. Go home. The tall one only sees along a line, and never into the grass.",
        after: "Home. You lock the door. You have never done that before.",
      },
      {
        name: "The long way",
        before: "Mother says: there is nobody in the grass. Mother says it twice.",
        after: "Your bed is warm. As if somebody had just got up.",
      },
      {
        name: "A new friend",
        before: "You found LUMI! It shines when you put it down. Take it with you again.",
        after: "Lumi sleeps in a jar. It keeps one eye on the window.",
      },
      {
        name: "Two of them",
        before: "Yesterday there was one. Tonight there are two. You did not count wrong.",
        after: "Good night. Good night. Who said the second one?",
      },
    ],
  },
  {
    title: "The gates",
    blurb: "Somebody has put up gates. Nobody in the village did.",
    nights: [
      {
        name: "The stone",
        before: "You found DOB! Dob is heavy. While somebody is on a stone, every gate is open.",
        after: "Dob ate a carrot. The carrot was not yours.",
      },
      {
        name: "Shut again",
        before: "The gates were open this morning. All of them. From the inside.",
        after: "There is mud on the stairs. Small feet. You wipe them away.",
      },
      {
        name: "Light and weight",
        before: "Lumi and Dob don't like each other yet. They will tonight.",
        after: "They share the jar now. It is far too small for Dob.",
      },
      {
        name: "Behind two gates",
        before: "A sign says: THIS WAY HOME. It is not your writing. It is your name under it.",
        after: "You turn the sign around. On the back it says: THANK YOU.",
      },
    ],
  },
  {
    title: "The song",
    blurb: "Something sings out there. It is one of ours, probably.",
    nights: [
      {
        name: "Skree sings",
        before: "You found SKREE! When it sings, the tall ones who can see it come and listen. They only listen.",
        after: "Skree hums in its sleep. From outside, somebody hums the second voice.",
      },
      {
        name: "Good listeners",
        before: "They stand very still when Skree sings. One of them moves its lips.",
        after: "It is your song. The one from when you were small. Who taught it to them?",
      },
      {
        name: "Loud and heavy",
        before: "Tonight Dob wants to sing as well. Please don't let it.",
        after: "Everybody is tired. Nobody turns the light off.",
      },
      {
        name: "A bird and a lamp",
        before: "The path was longer yesterday. Or you were smaller.",
        after: "On the table lie five spoons. You are four. You put one back.",
      },
    ],
  },
  {
    title: "The pond",
    blurb: "The water shows everything twice.",
    nights: [
      {
        name: "Wim swims",
        before: "You found WIM! Put it into the water and walk over it. Don't forget it there.",
        after: "Wim is dry again. The floor is wet all the way to your bed.",
      },
      {
        name: "The other one",
        before: "Somebody goes where you go, like in a mirror. It has your cap. Don't touch it.",
        after: "In the mirror you wave. In the mirror somebody waves a little later.",
      },
      {
        name: "It opens for both",
        before: "It can stand on a stone, too. It doesn't know that it helps you.",
        after: "Mother counts the caps in the hall. Then she counts them again.",
      },
      {
        name: "Over and under",
        before: "The pond has no bottom. Wim says: it has, but it is somebody's roof.",
        after: "Good night. It is quiet. It is so quiet that one can hear the grass.",
      },
    ],
  },
  {
    title: "Don't turn around",
    blurb: "Some of them only move when nobody looks.",
    nights: [
      {
        name: "It stands",
        before: "This one stands still as long as you look its way. As long as you look.",
        after: "You walk up the stairs backwards. Just this once.",
      },
      {
        name: "One more",
        before: "You can't look at two sides at once. They know.",
        after: "The dolls on the shelf face the wall. That was you. That was you, wasn't it?",
      },
      {
        name: "Somebody has to",
        before: "Dob is not afraid of anything. Dob has its eyes shut.",
        after: "Dob's eyes are open now. It looks at the door.",
      },
      {
        name: "All the wrong ones",
        before: "The one from the mirror, and the one behind your back. They have never met.",
        after: "They stand in the garden side by side. They look like a family.",
      },
    ],
  },
  {
    title: "The ones left behind",
    blurb: "Now you know who they are.",
    nights: [
      {
        name: "It knows your name",
        before: "This one had a name, once. It comes slowly, and it does not stop.",
        after: "It sat down in front of the door. In the morning there is a cap.",
      },
      {
        name: "The old path",
        before: "They have been out here so long. They only want what you have. A light in a window.",
        after: "You put a lamp outside. Somebody has moved it closer.",
      },
      {
        name: "Three of us",
        before: "Nobody gets left behind. Say it aloud. Something in the grass says it with you.",
        after: "One more night.",
      },
      {
        name: "Everybody",
        before: "The last night. Take everybody home. Everybody.",
        after: "The sun comes up, and the grass is only grass.",
      },
    ],
  },
  {
    title: "One spoon left",
    blurb: "A year later. Everybody has a chair now, and one spoon is still lying there.",
    nights: [
      {
        name: "Small feet",
        before: "Somebody small goes where you went, three turns behind you. Don't stay, and don't turn round.",
        after: "There is mud on the stairs again. This time you don't wipe it away.",
      },
      {
        name: "Heavier than it looks",
        before: "A stone, a gate, and you have brought nobody. That is not quite true.",
        after: "Mother asks who held the gate for you. Nobody, you say. Under the stairs nobody giggles.",
      },
      {
        name: "Dob comes too",
        before: "Dob can hold the gate, or Dob can come with you. For both it takes one more.",
        after: "Dob snores. Under the table something small snores, too.",
      },
      {
        name: "No time to hide",
        before: "In the grass one waits until they have gone. Tonight you can't wait.",
        after: "You put a bowl of soup outside the door. In the morning it is empty, and washed.",
      },
    ],
  },
  {
    title: "They walk in their sleep",
    blurb: "By day they sit at your table. At night they forget.",
    nights: [
      {
        name: "A song for the stone",
        before: "The tall one goes to where Skree sings, if it can see the place. So it matters where.",
        after: "The tall one is back in bed. Its feet stick out at the end. They always did.",
      },
      {
        name: "Wait for me",
        before: "The one from the mirror can't move in the light. You can.",
        after: "It brushes its hair beside you. Tonight it is a little ahead.",
      },
      {
        name: "Which one do you watch?",
        before: "One stops when you look at it. The other one doesn't care.",
        after: "They went back hand in hand. Nobody had asked them to.",
      },
      {
        name: "Three on one path",
        before: "The tall one looks for you. The other one is you, nearly. They must not mix that up.",
        after: "Mother tucks in everybody. It takes until midnight.",
      },
    ],
  },
  {
    title: "The first snow",
    blurb: "In the snow one can see whose feet they are. They are yours, only smaller.",
    nights: [
      {
        name: "Before the ice comes",
        before: "Wim carries whoever steps on it. Whoever.",
        after: "Four wet feet in the hall. And two small ones.",
      },
      {
        name: "Look back once",
        before: "One stops when you look at it. One comes when you stop. You can't do both.",
        after: "You left the door open a little. It was only a little cold.",
      },
      {
        name: "Second verse",
        before: "The tall one likes the song. The small one knows the words.",
        after: "Skree sings the one from when you were small. Under the table somebody hums along.",
      },
      {
        name: "Come in",
        before: "The last spoon is on the table. One more has to come in tonight.",
        after: "It is warm. Everybody is here.",
      },
    ],
  },
];
export const chapters = STORY.map((c) => ({
  title: t(c.title),
  blurb: t(c.blurb),
  nights: c.nights.map((n) => ({ name: t(n.name), before: t(n.before), after: t(n.after) })),
}));
/** When the whole game is done with everybody home. */
export const THE_END = t(
  "They come out of the grass, one after another: the tall ones, the one with your cap, the one that stood. In the sun they are quite small. Mother puts five more spoons on the table.",
);
/** And when the second story is done as well. */
export const THE_LAST = t(
  "This time you stand still. You leave the door open and wait. Somebody small comes in, with snow on the feet, and takes your hand. Then it sits down in front of the last spoon. It is your old place. Nobody says a word. Mother shuts the door.",
);
export const leftText = (l: Helper[]) => {
  const n = l.map((h) => NAME[h]),
    last = n.pop()!;
  return n.length
    ? t("You are home. {names} are still out there.", {
        names: t("{some} and {last}", { some: n.reduce((a, b) => t("{a}, {b}", { a, b })), last }),
      })
    : t("You are home. {name} is still out there.", { name: last });
};
/** What the box says in the middle of a night, chapter by chapter. */
export const WHISPER: string[][] = [
  [
    t("The grass moves. There is no wind."),
    t("Somebody has walked here before you. With your shoes."),
    t("The lamp at home is on. You did not turn it on."),
    t("It is not far now. It was not far before, either."),
  ],
  [
    t("The gate is warm. As if somebody had held it."),
    t("Far away a stone goes down. That was not you."),
    t("You count your friends. You count once more."),
    t("There are fewer trees when you look at them."),
  ],
  [
    t("The song has a second verse. You never taught it."),
    t("Somebody claps. Very slowly."),
    t("It hums while it waits."),
    t("Behind you somebody breathes in time."),
  ],
  [
    t("The water is flat. Your face in it is late."),
    t("It is colder beside the pond, and it smells of soap."),
    t("Something down there turns over in its sleep."),
    t("Your cap is wet. You have not been in the water."),
  ],
  [
    t("Don't."),
    t("It was farther away just now."),
    t("You hear steps. They stop when you do."),
    t("If you don't look, is it still standing there?"),
  ],
  [
    t("They know the way home. They have always known it."),
    t("It says your name. It says it nicely."),
    t("They are not angry. That is the worst part."),
    t("Look at their hands. They still hold them like yours."),
  ],
  [
    t("Small steps behind you. Exactly as many as yours."),
    t("You hop. A little later something hops."),
    t("The leaves lie still. Only where you walked they don't."),
    t("Somebody counts with you: one, two, three."),
  ],
  [
    t("They snore while they walk."),
    t("It wears a blanket. It is your blanket."),
    t("One must not wake them, Mother says. Or was it the other way round?"),
    t("Its eyes are shut. It knows the way all the same."),
  ],
  [
    t("Two rows of feet in the snow. One of them is yours."),
    t("The snow makes everything quiet. Almost everything."),
    t("It has cold hands. You remember having them."),
    t("The lamp at home is on. The door is open a little."),
  ],
];
export const BACK = [
  t("You did not go there. Nobody went there."),
  t("Again. You have been here before, haven't you?"),
  t("The clock goes back as well. It does not like it."),
  t("Only you remember. You, and one of them."),
];
