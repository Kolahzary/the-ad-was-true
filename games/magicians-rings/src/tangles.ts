// The programme: every tangle with what is said before and after it. `least` is the fewest turns, the test counts them again.
export interface Told {
  name: string;
  say: string;
  after: string;
  least: number;
}
export const ACTS: { title: string; blurb: string; tangles: (Told & { id: string; code: string })[] }[] = [
  {
    title: "1. Perfectly simple",
    blurb: "Mr Pomeroy packed the rings himself. The show begins in five minutes, and it has done so for an hour.",
    tangles: [
      {
        id: "two",
        name: "Two rings",
        say: "Drag a ring round, until its gap is where the other ring lies on top.",
        after: "“You see?” says Mr Pomeroy. “I had it nearly done.” The rabbit says nothing.",
        least: 1,
        code: "120 120 120 - 18|120 290 120 - 6/01",
      },
      {
        id: "three",
        name: "One for all",
        say: "Three in a row. Which one could open both places?",
        after: "The middle one held them both. Every family has a ring like that.",
        least: 1,
        code: "100 100 100 - 18|100 241 100 - 0|100 383 100 - 6/0101",
      },
      {
        id: "same",
        name: "At the same moment",
        say: "Touch a ring to see what lies on it. All of it has to be open together.",
        after: "One gap here, one gap there, and both at once. That is the whole trick, and most of the others.",
        least: 2,
        code: "329 321 100 - 22|208 337 100 - 6|276 406 100 - 3/110011",
      },
      {
        id: "bead",
        name: "A bead",
        say: "New: beads. They knock against other rings. Is there another way round?",
        after: "The beads are for the audience. Somebody in the last row likes them.",
        least: 1,
        code: "120 120 120 4 20|120 290 120 9 10/01",
      },
      {
        id: "door",
        name: "Hold the door",
        say: "A bead gets past another ring where that ring has its gap.",
        after: "Green held the door, blue went through. The rabbit is moved.",
        least: 4,
        code: "294 419 100 7 9|199 126 90 6 23|199 290 100 2 17/1001",
      },
    ],
  },
  {
    title: "2. Small beads, big trouble",
    blurb: "Three rings, three beads. What looks like a step back is often the way.",
    tangles: [
      {
        id: "back",
        name: "And back again",
        say: "The one that opens the door can't always leave it open.",
        after: "Forward, through, and back. Mr Pomeroy writes it on his cuff.",
        least: 4,
        code: "216 161 100 17 15|116 402 100 18 4|259 320 90 11 2/1110",
      },
      {
        id: "aside",
        name: "Step aside, please",
        say: "The blue bead stands before a ring. Can that ring open for it?",
        after: "Red stepped aside, blue went by, red stepped back. They could be dancers.",
        least: 5,
        code: "304 232 120 20 9|248 365 120 9 9|161 216 120 21 8/100100",
      },
      {
        id: "after",
        name: "After you",
        say: "Two beads want past each other. One of them has to go first.",
        after: "“After you.” “No, after you.” It took six turns, but they were very polite about it.",
        least: 6,
        code: "269 262 100 6 7|151 327 120 3 10|150 193 100 3 0/000110",
      },
      {
        id: "tiny",
        name: "Tiny steps",
        say: "A gap that stands still can be a door for more than one.",
        after: "In the hall they begin to clap. They think that this is the show.",
        least: 7,
        code: "192 154 120 2 5|238 316 120 16 0|134 259 120 21 21/001010",
      },
      {
        id: "parcel",
        name: "Pass the parcel",
        say: "Nothing comes off for a long time. Where could the beads be?",
        after: "The rabbit takes a bow. Mr Pomeroy takes two.",
        least: 8,
        code: "283 322 100 3 18|199 274 100 22 3|284 223 100 16 21/110111",
      },
    ],
  },
  {
    title: "3. The iron ring",
    blurb:
      "Somebody has nailed one of them to the wall, so that it doesn't get lost. It can't turn. It still comes off.",
    tangles: [
      {
        id: "nail",
        name: "Nailed",
        say: "New: the iron ring can't turn. Its gap and its bead stay where they are.",
        after: "The nails go into the hat. Everything goes into the hat.",
        least: 4,
        code: "247 122 120 21 8|156 131 120 18 2|219 237 120 3 7 n/001010",
      },
      {
        id: "around",
        name: "The long way round",
        say: "The short way ends at iron.",
        after: "Once round the ring and a bit. The scenic road, says the rabbit.",
        least: 4,
        code: "329 257 100 11 12|218 209 100 3 12|235 330 100 15 5 n/000110",
      },
      {
        id: "window",
        name: "One small window",
        say: "The iron ring has one gap, and it is there for everybody.",
        after: "The wall has a hole now. Mr Pomeroy hangs a picture over it.",
        least: 5,
        code: "296 120 100 18 8|322 218 100 17 17|225 191 100 22 21 n/110101",
      },
      {
        id: "stubborn",
        name: "Stubborn as iron",
        say: "Two that can turn, and one that won't. Who opens for whom?",
        after: "“I told it to come off, and it came off,” says Mr Pomeroy. It took five turns, but well.",
        least: 5,
        code: "163 291 120 14 7|250 172 120 21 13|268 319 90 19 16 n/111010",
      },
    ],
  },
  {
    title: "4. Curtain!",
    blurb: "Four rings, and one can hear the audience breathing.",
    tangles: [
      {
        id: "domino",
        name: "One after the other",
        say: "Four now. One of them comes off early, and then there is room.",
        after: "One, two, three, four. The drummer was asleep and missed all of it.",
        least: 5,
        code: "137 119 100 5 4|226 186 120 20 14|294 276 100 8 9|200 371 120 2 13 n/10010110",
      },
      {
        id: "crowd",
        name: "A crowded stage",
        say: "Whatever hangs only on one other ring can wait, or go first.",
        after: "The curtain moves. “Not yet!” says Mr Pomeroy to the curtain.",
        least: 6,
        code: "143 170 120 19 2|259 138 120 7 22|198 241 120 21 12|282 387 90 8 12/01001101",
      },
      {
        id: "hat",
        name: "Out of the hat",
        say: "Two beads and one gap between them. The iron one comes last.",
        after: "Only one more in the box. It is the one that nobody has ever got apart.",
        least: 7,
        code: "311 305 100 7 7|241 374 100 2 18|241 234 100 9 21|144 108 100 11 13 n/01010110",
      },
      {
        id: "grand",
        name: "The grand tangle",
        say: "The one from the poster. Take your time, they have paid already.",
        after: "Four single rings. Mr Pomeroy counts them twice, because he can't believe it.",
        least: 8,
        code: "233 248 120 22 11|130 205 100 20 22|248 136 100 16 18|324 369 90 10 17 n/10011011",
      },
    ],
  },
];
export const THE_END =
  "Mr Pomeroy steps into the light, lifts four single rings and says: “And now I shall join them together!” The rabbit gets its coat.";
/** One for each day of the week, Thursday first: that is how the days are counted. */
export const DAILY: Omit<Told, "least">[] = [
  {
    name: "Thursday's rings",
    say: "Not the first one you see. Perhaps the second.",
    after: "Tidy again. Mr Pomeroy puts them back into the box and shakes it.",
  },
  {
    name: "Friday's rings",
    say: "Four of them today. Somebody was in a hurry.",
    after: "Free for the weekend.",
  },
  {
    name: "Saturday's rings",
    say: "Two shows today, so they are tangled twice.",
    after: "The evening show can begin.",
  },
  {
    name: "Sunday's rings",
    say: "The hardest of the week. There is no hurry on a Sunday.",
    after: "The rabbit has earned its carrot, and so have you.",
  },
  {
    name: "Monday's rings",
    say: "An easy one, to wake up.",
    after: "The week is off to a good start, says the rabbit.",
  },
  {
    name: "Tuesday's rings",
    say: "A little more than yesterday.",
    after: "Mr Pomeroy had the same idea. A bit later, he says.",
  },
  {
    name: "Wednesday's rings",
    say: "On Wednesdays the nails are out.",
    after: "One more hole in the wall. It nearly looks like a pattern.",
  },
];
