// The evenings, week by week, and what the guests say. The dishes themselves are in codes.ts.
export interface Told {
  name: string;
  before: string;
  after: string;
  /** Who has to be there, because somebody talks about them. */
  cast?: string[];
}
export const WEEKS: { title: string; blurb: string; evenings: Told[] }[] = [
  {
    title: "Opening week",
    blurb: "Everybody eats what is in the bubble, and in that order. The big one is next.",
    evenings: [
      {
        name: "The first guest",
        before: "Eight arms, one bar, and somebody is already at the door.",
        after: "The first plates are gone. The first tip was a button.",
      },
      {
        name: "A quiet Tuesday",
        before: "Three guests, and all of them say they are not that hungry.",
        after: "They were that hungry.",
      },
      {
        name: "The dentist's table",
        before: "“One after the other,” says the dentist, “and chew well.”",
        after: "“Very good,” says the dentist. “And now brush.”",
      },
      {
        name: "Rain outside",
        before: "Wet coats, warm tea. Everybody stays a little longer.",
        after: "It has stopped raining. Nobody has noticed.",
      },
      {
        name: "Full house",
        before: "Every stool is taken, and there are only two trays. Think first.",
        after: "Not one plate came back. The belt goes round and shines.",
      },
    ],
  },
  {
    title: "Fine manners",
    blurb: "The one with the pause sign never eats first: only when the one before has had more.",
    evenings: [
      {
        cast: ["count"],
        name: "The count",
        before: "“After you.” “No, after YOU.” The count can wait very politely.",
        after: "The count has bowed eleven times. His back hurts.",
      },
      {
        cast: ["lady"],
        name: "Lady Plum",
        before: "She has looked at the menu for an hour. She won't begin.",
        after: "She wrote a letter to thank you. It smells of eel.",
      },
      {
        cast: ["count", "lady"],
        name: "Two at once",
        before: "Two polite people in one evening. Somebody has to begin!",
        after: "They are at the door now. Neither will go through first.",
      },
      {
        cast: ["butler"],
        name: "The butler's evening off",
        before: "He has served for forty years. Today somebody serves him.",
        after: "He washed the dishes after all. He couldn't help it.",
      },
      {
        name: "After you",
        before: "Everybody waits for somebody. It begins with one plate.",
        after: "Everybody has eaten, and nobody was first. Officially.",
      },
    ],
  },
  {
    title: "Children's menu",
    blurb: "A child takes everything that is red, whoever ordered it. Until it is full.",
    evenings: [
      {
        cast: ["pim"],
        name: "Pim is here",
        before: "“Is it red? Then it's mine.” Pim has clear ideas about food.",
        after: "Pim has eaten two plates and one paper napkin. It was red.",
      },
      {
        cast: ["tariq"],
        name: "The red week",
        before: "The red one was for the gentleman. Tell that to Tariq.",
        after: "The gentleman got his dinner. Tariq got a balloon. It is red.",
      },
      {
        cast: ["ana"],
        name: "Ana's birthday",
        before: "She is six, and she says that today all red things are hers.",
        after: "They sang. The whole bar sang. Even the count, quietly.",
      },
      {
        name: "Two small mouths",
        before: "One at the front, one at the back. Nothing red gets past both.",
        after: "Both are asleep on their coats. Turn the belt down a little.",
      },
      {
        name: "School trip",
        before: "“Just a snack,” said the teacher, and sat down far away.",
        after: "The teacher gave you a star. A real one, of paper.",
      },
    ],
  },
  {
    title: "The twins",
    blurb: "Li and Lo take whatever comes first. And then they want the very same again.",
    evenings: [
      {
        name: "Li and Lo",
        before: "“What does he have?” “I want that too!” “The SAME!”",
        after: "They compared the plates. Both were the same. Peace.",
      },
      {
        name: "Is there one more?",
        before: "Think before you give them the first one. Is there a second?",
        after: "There was one for each of them. Nobody has cried.",
      },
      {
        name: "Twice, please",
        before: "They want everything twice, and they want it at once.",
        after: "They said thank you. Twice.",
      },
      {
        cast: ["lady"],
        name: "Twins and manners",
        before: "Lady Plum waits, the twins don't. That can go well.",
        after: "Lady Plum taught them to bow. Now they bow all the time.",
      },
      {
        name: "A pair of pairs",
        before: "Their cousins are here. They are twins as well.",
        after: "Four children, eight plates, no tears. You can be proud.",
      },
    ],
  },
  {
    title: "The cat at the bar",
    blurb: "Rice, egg and roe leave him cold. But any fish that comes past him is gone, until he is full.",
    evenings: [
      {
        name: "A new regular",
        before: "Nobody let him in. He has always been here, says his face.",
        after: "He left without paying. He left a mouse. It's a toy, luckily.",
      },
      {
        name: "Fish on Friday",
        before: "Whoever sits behind the cat would like some fish as well.",
        after: "The cat washes his face. That means five stars.",
      },
      {
        cast: ["ana"],
        name: "The cat and the child",
        before: "What is red goes to Ana, what swims goes to the cat.",
        after: "Ana and the cat share a stool now. It's his stool.",
      },
      {
        name: "The fisherman",
        before: "“I caught that one!” Yes. And the cat has just seen it.",
        after: "He told the story of the big fish. The cat didn't believe him.",
      },
      {
        name: "Nine lives, two plates",
        before: "He takes two fish. Choose which two, or he will.",
        after: "He has fallen asleep on the warm belt. He goes round and round.",
      },
    ],
  },
  {
    title: "The big week",
    blurb: "Everybody is here, and everybody is hungry. Look at all the stools before the first plate.",
    evenings: [
      {
        name: "The critic",
        before: "Somebody at the bar writes for the newspaper. Who is it?",
        after: "“Nothing was left on the belt,” says the newspaper. “Nothing!”",
      },
      {
        name: "New Year's Eve",
        before: "Everybody wants to be full before midnight. No pressure.",
        after: "Ten, nine, eight … and the last plate was empty at one.",
      },
      {
        name: "The wedding",
        before: "The polite ones, the small ones and the one with the tail.",
        after: "The cake came round on the belt. It took up both trays.",
      },
      {
        name: "The power cut",
        before: "Only candles tonight. The cat sees everything all the same.",
        after: "The light is back. Everybody would have liked it to stay dark.",
      },
      {
        name: "The last plate",
        before: "The whole street wants to sit at your bar tonight.",
        after: "The last plate stopped in front of the last guest. Somebody turns off the light.",
      },
    ],
  },
  {
    title: "The parrot",
    blurb: "He wants what was eaten last on the stool before him. Always, and only that.",
    evenings: [
      {
        name: "He too",
        before: "He came in on a sailor's shoulder. The sailor has left.",
        after: "“Full!” says the parrot. “Full! Full! Full!”",
      },
      {
        name: "Nobody ordered that",
        before: "Count plates and wishes. Two plates are left over. For whom?",
        after: "He paid with a coin from 1702. It is chocolate.",
      },
      {
        cast: ["butler"],
        name: "A polite neighbour",
        before: "“After the bird, please,” says the butler. He has seen worse.",
        after: "“Very good, sir,” says the butler. “Good sir!” says the parrot.",
      },
      {
        name: "The cat and the parrot",
        before: "The cat decides what the parrot gets. The cat doesn't know that.",
        after: "They looked at each other all evening. Now they play cards.",
      },
      {
        name: "Two parrots",
        before: "One repeats the guest, and the other repeats the first.",
        after: "“Good night!” “Good night!” “Good night!” It will take a while.",
      },
    ],
  },
  {
    title: "Is this stool free?",
    blurb: "Whoever is full gets up, and the next one sits down. The yellow line shows who waits.",
    evenings: [
      {
        name: "Standing room",
        before: "Four people and three stools. One of them waits by the door.",
        after: "All four on one stool for a photo. Now you need a new stool.",
      },
      {
        name: "Before the cat sits down",
        before: "He still waits for a stool. Is there a fish you want to save?",
        after: "The cat looked at the empty trays. Then he looked at you.",
      },
      {
        cast: ["count"],
        name: "A new neighbour",
        before: "A new neighbour has eaten nothing yet. So the count waits again.",
        after: "The count said goodbye to both neighbours. Twice, to be fair.",
      },
      {
        name: "Red first",
        before: "The child stays until it is full. And it only takes red.",
        after: "The stool was sticky afterwards. Red, of course.",
      },
      {
        name: "Two in the queue",
        before: "The twins wait for one stool, and somebody for the cat's.",
        after: "The stool was still warm. That was the cat.",
      },
    ],
  },
  {
    title: "The longest night",
    blurb: "The parrot, the queue and everybody else. Who sits where, and when? Take your time.",
    evenings: [
      {
        name: "What did he say?",
        before: "He repeats the last plate, even when that guest has gone.",
        after: "He still repeats it. He will repeat it tomorrow.",
      },
      {
        name: "The bird by the door",
        before: "Now the parrot waits for a stool. He has listened all the time.",
        after: "He sat down, he ate, he told everybody. Twice.",
      },
      {
        name: "Red and a fish",
        before: "First the cat, then a child. Tuna is good for both of them.",
        after: "The child asked where the cat went. It was under the stool.",
      },
      {
        name: "Two stools",
        before: "The other stools are being mended. So everybody stands in line.",
        after: "The carpenter has come, with new stools. He was hungry too.",
      },
      {
        name: "Until sunrise",
        before: "Everybody you know is here, and some of them are standing.",
        after: "The sun comes up over the harbour. The belt stops. What a night.",
      },
    ],
  },
];
export const THE_END = "Eight arms, forty-five evenings, and nobody went home hungry. Tomorrow there is a new evening.";
export const DAILY: Told[] = [
  {
    name: "The regulars",
    before: "They sit where they always sit. They know what they want.",
    after: "“Same time tomorrow,” they say.",
  },
  {
    name: "Somebody new",
    before: "New faces at the bar, and the kitchen is full.",
    after: "They will tell their friends. All of them.",
  },
  {
    name: "After the cinema",
    before: "The film was long, and nobody has eaten.",
    after: "The film was so-so, they say. The sushi was better.",
  },
  {
    name: "The night shift",
    before: "It's late, and this is their breakfast.",
    after: "Good morning, good night, and thank you.",
  },
  {
    name: "The choir",
    before: "They hum while they wait. In four parts.",
    after: "The last note was an a. The last plate was empty.",
  },
  {
    name: "Missed the train",
    before: "The next one goes in an hour. Time for a few plates.",
    after: "They have missed that one too. On purpose.",
  },
  {
    name: "The early birds",
    before: "The door isn't even open, and the stools are taken.",
    after: "Now they can sleep for a bit.",
  },
  {
    name: "Fog at the harbour",
    before: "No boat goes out today. So everybody comes in.",
    after: "The fog has gone. Nobody wants to leave.",
  },
  {
    name: "Moving day",
    before: "Their plates are in boxes. Yours are on the belt.",
    after: "They left you a plant. It is called Kevin.",
  },
  {
    name: "The quiet table",
    before: "Nobody says a word. They only look at the belt.",
    after: "One of them nodded. That means a lot.",
  },
];
