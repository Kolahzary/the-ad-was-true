// Six chapters with four nights each, and what the text box says. It starts like a cute old game.
import type { Helper } from "./rules.ts";

export const NAME: Record<Helper, string> = { lumi: "Lumi", dob: "Dob", skree: "Skree", wim: "Wim" };
export const CAN: Record<Helper, string> = {
  lumi: "Lumi shines when you put it down. Nobody from out there walks in the light.",
  dob: "Dob is heavy. It holds a stone down, and it is in everybody's way.",
  skree: "Skree sings when you put it down. The tall ones go to it and listen.",
  wim: "Put Wim into the water, and you can walk over it.",
};
export interface Chapter {
  title: string;
  blurb: string;
  nights: { name: string; before: string; after: string }[];
}
export const chapters: Chapter[] = [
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
        before: "You found SKREE! When it sings, the tall ones come and listen. They only listen.",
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
];
/** When the whole game is done with everybody home. */
export const THE_END =
  "They come out of the grass, one after another: the tall ones, the one with your cap, the one that stood. In the sun they are quite small. Mother puts five more spoons on the table.";
export const leftText = (l: Helper[]) => {
  const n = l.map((h) => NAME[h]),
    who = n.length < 2 ? n[0] : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
  return `You are home. ${who} ${n.length > 1 ? "are" : "is"} still out there.`;
};
/** What the box says in the middle of a night, chapter by chapter. */
export const WHISPER: string[][] = [
  [
    "The grass moves. There is no wind.",
    "Somebody has walked here before you. With your shoes.",
    "The lamp at home is on. You did not turn it on.",
    "It is not far now. It was not far before, either.",
  ],
  [
    "The gate is warm. As if somebody had held it.",
    "Far away a stone goes down. That was not you.",
    "You count your friends. You count once more.",
    "There are fewer trees when you look at them.",
  ],
  [
    "The song has a second verse. You never taught it.",
    "Somebody claps. Very slowly.",
    "It hums while it waits.",
    "Behind you somebody breathes in time.",
  ],
  [
    "The water is flat. Your face in it is late.",
    "It is colder beside the pond, and it smells of soap.",
    "Something down there turns over in its sleep.",
    "Your cap is wet. You have not been in the water.",
  ],
  [
    "Don't.",
    "It was farther away just now.",
    "You hear steps. They stop when you do.",
    "If you don't look, is it still standing there?",
  ],
  [
    "They know the way home. They have always known it.",
    "It says your name. It says it nicely.",
    "They are not angry. That is the worst part.",
    "Look at their hands. They still hold them like yours.",
  ],
];
export const BACK = [
  "You did not go there. Nobody went there.",
  "Again. You have been here before, haven't you?",
  "The clock goes back as well. It does not like it.",
  "Only you remember. You, and one of them.",
];
