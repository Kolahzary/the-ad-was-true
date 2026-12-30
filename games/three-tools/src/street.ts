// Who lives in the houses and what they say, before and after.
export interface Told {
  name: string;
  before: string;
  after: string;
}
export const STREETS: { title: string; blurb: string; homes: Told[] }[] = [
  {
    title: "Puddle Lane",
    blurb: "Water falls, fire grows. The number says how many hands you have left there.",
    homes: [
      {
        name: "Mr. Oakley's house",
        before: "I only fried an egg. And then I forgot the egg.",
        after: "The egg could not be saved. The kitchen could. Thank you!",
      },
      {
        name: "The Finch sisters",
        before: "She left the tap on! No, SHE left the oven on!",
        after: "They still don't agree whose fault it was. But they agree on you.",
      },
      {
        name: "The old post office",
        before: "The letters are dry and they burn very well, I'm afraid.",
        after: "Only one letter was lost. It was a bill.",
      },
      {
        name: "Captain Brook",
        before: "Water I know. But it belongs outside the boat!",
        after: "He has given you a medal. It is made of chocolate.",
      },
      {
        name: "The boarding house",
        before: "Six guests, two pipes, and nobody has seen anything.",
        after: "All six guests say that they would have done exactly the same.",
      },
    ],
  },
  {
    title: "Lullaby Row",
    blurb: "Here a baby sleeps. No smoke, no water, no fire in that room, please. Smoke climbs.",
    homes: [
      {
        name: "The Appletons",
        before: "Psst! She fell asleep one minute ago. ONE minute.",
        after: "She slept through everything. Now nobody believes you.",
      },
      {
        name: "Uncle Theo",
        before: "I'm only minding the baby. What can happen in an hour?",
        after: "He asks if you could come again on Friday. For the whole evening.",
      },
      {
        name: "The night nurse",
        before: "He wakes up if you think too loudly. So think quietly.",
        after: "He smiled in his sleep. It may have been wind.",
      },
      {
        name: "The Marlows",
        before: "It took us three hours and eleven songs. Please.",
        after: "They want to call their next child Bucket.",
      },
      {
        name: "The drummer's flat",
        before: "He sleeps when I play the drums, but not when it smells of smoke.",
        after: "To thank you he played the drums. The baby slept.",
      },
    ],
  },
  {
    title: "Sparks Street",
    blurb: "Water and a cable don't like each other. And some things catch fire again as long as they are plugged in.",
    homes: [
      {
        name: "The night owl",
        before: "One more chapter, I said. And then the lamp made a funny noise.",
        after: "She reads by daylight now. She says that it is much less exciting.",
      },
      {
        name: "The inventor",
        before: "It toasts bread on both sides! And the wall. And the curtains.",
        after: "He has already invented the next one. You left quickly.",
      },
      {
        name: "Mrs. Lindqvist",
        before: "I ironed one shirt. Now I have half a shirt.",
        after: "She has ironed your tailcoat. Half of it.",
      },
      {
        name: "Radio Fennel",
        before: "We are on the air! And also on fire. Good evening, dear listeners!",
        after: "Forty thousand people heard how you did it. They clapped at home.",
      },
      {
        name: "The Volt family",
        before: "We have a lot of plugs. We may have too many plugs.",
        after: "They promise to read by candlelight from now on. Oh no.",
      },
    ],
  },
  {
    title: "Dogwood Road",
    blurb:
      "The dog runs to the bone, or away from smoke and water into the room next door. Where he arrives, the plug comes out.",
    homes: [
      {
        name: "Biscuit's house",
        before: "He is a good dog. He only pulls out plugs. ALL plugs.",
        after: "Biscuit has got a second bone. He has earned the first one twice.",
      },
      {
        name: "The Harpers",
        before: "The dog sleeps, the house burns. In that order.",
        after: "The dog thinks that it was him. Let him.",
      },
      {
        name: "The dog school",
        before: "He failed every test. He can't even sit!",
        after: "They have framed his picture. He sat on it.",
      },
      {
        name: "Madame Dupont",
        before: "My little treasure must not get wet feet!",
        after: "Her little treasure had wet feet and loved it.",
      },
      {
        name: "The kennel",
        before: "One dog is left, and he has eaten the phone. So I came running.",
        after: "They wanted to give you a puppy. You ran as well.",
      },
    ],
  },
  {
    title: "Helping Hill",
    blurb: "The neighbour means well. He throws his bucket when his number is down, whatever you say.",
    homes: [
      {
        name: "Next door to Bob",
        before: "Hello! I'm Bob from next door! I've got a bucket!",
        after: "Bob tells everybody that he did it alone. With a bucket.",
      },
      {
        name: "Bob's sister",
        before: "Bob is coming. Can you be faster than Bob?",
        after: "She has hidden Bob's bucket. He has another one.",
      },
      {
        name: "The summer party",
        before: "Everybody helps! Oh dear. EVERYBODY helps.",
        after: "The party went on. It was a bit damp.",
      },
      {
        name: "The new people",
        before: "We moved in this morning. Is it always like this here?",
        after: "Bob has brought them a cake. It was in the bucket.",
      },
      {
        name: "The mayor's house",
        before: "The mayor has asked the neighbours for help. All of them.",
        after: "The mayor has thanked everybody by name. It took two hours.",
      },
    ],
  },
  {
    title: "Whisker Corner",
    blurb: "Whoever disturbs the cat makes it jump up one floor. There may be a candle there.",
    homes: [
      {
        name: "Miss Tibbles",
        before: "Whatever you do, don't startle the cat. She holds grudges.",
        after: "Miss Tibbles has looked at you for a moment. That means a lot.",
      },
      {
        name: "The candle maker",
        before: "Forty candles, one cat. It had to happen one day.",
        after: "He makes lamps now. The cat is looking at the lamps.",
      },
      {
        name: "Cat and dog",
        before: "They get along. As long as both of them sleep.",
        after: "They sleep in one basket now. They must never know.",
      },
      {
        name: "The big house",
        before: "Baby, cat, dog and too many plugs. Good luck. I'm outside.",
        after: "Everybody came down the stairs in a row, and nobody was even wet.",
      },
      {
        name: "Your own house",
        before: "Smoke from your own chimney? You were out all day, saving others!",
        after: "Your own kettle, your own chair, your own quiet.",
      },
    ],
  },
  {
    title: "Grand Street",
    blurb:
      "A grand piano falls through a hole in its floor and puts out what it lands on. Nobody could carry it down anyway.",
    homes: [
      {
        name: "The piano teacher",
        before: "Three fires! And please be careful with the piano. Oh well.",
        after: "She teaches the drums now. They are already downstairs.",
      },
      {
        name: "The two tenors",
        before: "We were singing. The candles leaned in to listen.",
        after: "The piano plays only one note now. They sing that note.",
      },
      {
        name: "The young composer",
        before: "The floor has given way! And right at the bottom sleeps my little one!",
        after: "She has written a lullaby for a blanket and one piano.",
      },
      {
        name: "Hotel Allegro",
        before: "The heater is stuck, and I have lost my pliers.",
        after: "The heater is flat now, and so is the piano. B flat.",
      },
      {
        name: "The page turner",
        before: "I only turn the pages. I don't know how one turns the fire off.",
        after: "He asks if you could do it once more, he had missed a page.",
      },
    ],
  },
  {
    title: "Frosty Lane",
    blurb: "Snow on every roof. Smoke or fire right under the roof melts it, once, and the water comes in.",
    homes: [
      {
        name: "The snowman's house",
        before: "It is cold outside and far too warm inside!",
        after: "The snowman looks a little thinner, but he is smiling.",
      },
      {
        name: "The skaters",
        before: "Our bucket? We gave it to the snowman, for a hat.",
        after: "They skate in the living room now. It froze overnight.",
      },
      {
        name: "Granny Frost",
        before: "My reading lamp is plugged in, right under the roof. Is that bad?",
        after: "She has knitted scarves for you: one for each tool.",
      },
      {
        name: "The sleigh driver",
        before: "The little one sleeps downstairs. The snow lies upstairs. Let it stay like that!",
        after: "He took you home by sleigh. You didn't have to hold anything.",
      },
      {
        name: "Bob on holiday",
        before: "Hello! Bob's cousin here! I have a bucket too! Is that snow up there?",
        after: "He has sent Bob a postcard. It is still wet.",
      },
    ],
  },
  {
    title: "The Last Round",
    blurb: "Pianos, snow, cats and Bob. The butler has put on a clean shirt.",
    homes: [
      {
        name: "The jazz cat",
        before: "She sleeps under the piano. She thinks nothing ever falls down.",
        after: "She sits at the top now and looks at every piano very sternly.",
      },
      {
        name: "The deaf old dog",
        before: "He sleeps through everything. Only smoke and wet paws wake him.",
        after: "He has asked for the piano piece again. With his tail.",
      },
      {
        name: "The winter cat",
        before: "Cat, candle, snow. One of the three has to give in.",
        after: "The snow gave in. The cat says that she had planned it that way.",
      },
      {
        name: "The bell tower",
        before: "It is a long way down for a piano. We had always wondered.",
        after: "It is exactly three floors. They have measured it now, with a piano.",
      },
      {
        name: "The opera house",
        before: "The curtain rises in one minute! And the little prince is asleep in the cellar!",
        after: "They clapped for eleven minutes. The baby slept, and you took a bow.",
      },
    ],
  },
];
export const THE_END =
  "At the door stand all the people from nine streets, with cake, a snowman and Bob with a bucket. The butler puts down his three tools and sits down at the last piano that is still upstairs. Then the bell rings.";
/** For the house of the day. */
export const DAILY: Told[] = [
  {
    name: "The house on the corner",
    before: "Good that you are here! It began with a sneeze.",
    after: "All is well again, and somebody has made tea.",
  },
  {
    name: "Grandpa's house",
    before: "In my day houses burned more slowly.",
    after: "He says that it was nearly as good as in the old days.",
  },
  {
    name: "The students",
    before: "We cooked. It was the first time.",
    after: "They are going to eat bread from now on.",
  },
  {
    name: "The holiday home",
    before: "Three stars, a view of the lake, and now the lake is inside.",
    after: "They write: exciting place, very kind butler, four stars.",
  },
  {
    name: "The baker's house",
    before: "It should smell of bread. It doesn't smell of bread.",
    after: "You got a warm roll, and only one side is black.",
  },
  {
    name: "The birthday",
    before: "Eighty candles were perhaps a little much.",
    after: "She made a wish. She won't say what, but she winked.",
  },
  {
    name: "The tailor's flat",
    before: "My finest cloth! And please be careful with your sleeves.",
    after: "He has sewn you a pocket for a wrench.",
  },
  {
    name: "The music teacher",
    before: "Do, re, mi, fire!",
    after: "She has written a song about it. It has eleven verses.",
  },
  {
    name: "The lighthouse keeper",
    before: "I know what light looks like, and this isn't right.",
    after: "He will wave to you with the big lamp tonight.",
  },
  {
    name: "The quiet street",
    before: "Nothing ever happens here. That is what I always said.",
    after: "Now they have something to talk about until spring.",
  },
];
