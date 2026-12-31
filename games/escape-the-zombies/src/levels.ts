// The floors. How to read a map: see `read` in rules.ts.
import type { Level } from "./rules.ts";
const L = (what: Pick<Level, "id" | "name" | "par">, map: string, more: Partial<Level> = {}): Level => ({
  ...what,
  map: map
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => l.trim()),
  ...more,
});
export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  {
    title: "Night shift",
    blurb: "They come straight at you, and never around a wall.",
    levels: [
      L(
        { id: "first", name: "Behind the wall", par: 12 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|        z|
+ + + + + +
|     |E  |
+ + + +-+ +
|     |@  |
+ + +-+-+ +
|         |
+-+-+-+-+-+`,
        { fresh: ["zombie"], tip: "Tap a square next to you, or swipe. Get to the green stairs." },
      ),
      L(
        { id: "second", name: "In the way", par: 18 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|    a  |@|
+ + + +-+ +
|     |   |
+ +-+-+ + +
| |  z    |
+ + +-+ + +
|     |  E|
+ + + +-+A+
|         |
+-+-+-+-+-+`,
        { fresh: ["key", "bite"] },
      ),
      L(
        { id: "small-kitchen", name: "The kitchen", par: 20 },
        `
+-+-+-+-+-+
|       | |
+A+-+ + + +
|   |     |
+-+ + +-+ +
|  a      |
+-+-+ + + +
|   |  @| |
+ + + +-+ +
|  z    | |
+-+-+-+ +-+
|       |E|
+ + + + + +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "corner-office", name: "Corner office", par: 17 },
        `
+-+-+-+-+-+
|  z      |
+ + +-+ + +
|   |     |
+ + + + + +
|   |a    |
+ + + + + +
|         |
+ + + + + +
|  @      |
+-+-+A+-+-+
|        E|
+-+-+-+-+-+`,
      ),
      L(
        { id: "overtime", name: "Overtime", par: 25 },
        `
+-+-+-+-+-+-+
|          E|
+-+-+A+-+-+-+
|     |  b  |
+ + + + + + +
|   |a|@|   |
+ +-+-+ + + +
|     B     |
+ +-+-+-+-+ +
|  X z|     |
+ + + +-+-+-+
|z    |     |
+-+-+-+-+ + +
|     |     |
+-+-+-+-+-+-+`,
        { tip: "Two keys, one hand. Which one first?" },
      ),
    ],
  },
  {
    title: "One free hand",
    blurb: "A mop, a key, planks in the way. You can only carry one thing.",
    levels: [
      L(
        { id: "clean-sweep", name: "Clean sweep", par: 16 },
        `
+-+-+-+-+-+
|        m|
+ + + + + +
|         |
+ + + + + +
|         |
+ + + + + +
|        @|
+ + +-+-+ +
|    z  | |
+ + + + +-+
|      E  |
+-+-+-+-+-+`,
        { fresh: ["mop"] },
      ),
      L(
        { id: "swap", name: "This or that", par: 18 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|    m z  |
+ + + + + +
|  @ a  | |
+ + + + + +
|         |
+ + + +-+ +
|X   X  | |
+ +-+ + +A+
|        E|
+ + + + + +
|         |
+-+-+-+-+-+`,
        { fresh: ["swap"] },
      ),
      L(
        { id: "long-corridor", name: "The other side", par: 18 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|  E      |
+A+-+-+-+-+
|      m  |
+ + + + + +
|        z|
+ + + + + +
|    @    |
+ + + + + +
|  a      |
+ + + + + +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "nailed-shut", name: "Nailed shut", par: 26 },
        `
+-+-+-+-+-+-+
|           |
+ + + + + + +
|    z      |
+ + + + + + +
|           |
+-+-+-+ + + +
|m    |    z|
+-+ + + + + +
| |  a      |
+ +-+ + + + +
|      X  | |
+ + + + +-+ +
|      @ mA |
+ + +-+-+-+=+
|       |E  |
+-+-+-+-+-+-+`,
        { tip: "A mop also breaks planks. There are two of them." },
      ),
      L(
        { id: "two-mops", name: "Two mops", par: 27 },
        `
+-+-+-+-+-+-+
|   |  z|   |
+ + + + + + +
|   |  z|   |
+ + + + + + +
|   |   |   |
+-+-+-+ + + +
|       |   |
+ + + + + + +
|    @ a|E  |
+ + + + + +-+
| |     = | |
+-+-+A+-+-+ +
|m          |
+ + + + + + +
|          m|
+-+-+-+-+-+-+`,
      ),
    ],
  },
  {
    title: "Heavy furniture",
    blurb: "Holes in the floor, and cabinets to push around.",
    levels: [
      L(
        { id: "mind-the-gap", name: "Mind the gap", par: 15 },
        `
+-+-+-+-+-+
|      z  |
+ + + + + +
|        E|
+ + + + + +
|         |
+ + + + + +
|         |
+ + + + + +
|      @ O|
+ + + +-+ +
|         |
+-+-+-+-+-+`,
        { fresh: ["hole"] },
      ),
      L(
        { id: "push", name: "Moving day", par: 18 },
        `
+-+-+-+-+-+
|         |
+ + +-+ + +
|    @ X  |
+ + + + + +
|  #      |
+-+ +-+-+ +
|         |
+-+ + + + +
|      z  |
+ +-+ + + +
|E|       |
+-+-+-+-+-+`,
        { fresh: ["cabinet"] },
      ),
      L(
        { id: "look-down", name: "Look down", par: 13 },
        `
+-+-+-+-+-+
|  E      |
+ + + + + +
|        z|
+ + +-+ +-+
|        O|
+ + + + + +
|         |
+ + +-+-+-+
|    @    |
+ + + + + +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "filing", name: "Filed away", par: 21 },
        `
+-+-+-+-+-+-+
|  @  |     |
+ +-+-+ + + +
|#         a|
+ +-+ + + + +
|       |   |
+ + + + + +-+
|E      A   |
+ + + + +-+ +
| |    O|   |
+ +-+ + + + +
| |z    |   |
+ + + + + + +
| |     |   |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "basement", name: "The archive", par: 25 },
        `
+-+-+-+-+-+-+
|           |
+ + +-+ + + +
|  @|       |
+ + + + + +-+
|        a  |
+ + + + + + +
|    z #   O|
+-+-+A+-+-+-+
|          E|
+ + + + + + +
|           |
+ + + + + + +
|           |
+-+-+-+-+-+-+`,
      ),
    ],
  },
  {
    title: "The jogger",
    blurb: "Two steps for each of yours. And somebody is asleep.",
    levels: [
      L(
        { id: "jogger", name: "Cardio", par: 12 },
        `
+-+-+-+-+-+
|  E      |
+ + + +-+-+
|        r|
+ + +-+ + +
|    @|   |
+ + +-+ + +
|     |   |
+ + + + + +
|         |
+ + + + + +
|         |
+-+-+-+-+-+`,
        { fresh: ["runner"] },
      ),
      L(
        { id: "do-not-disturb", name: "Do not disturb", par: 18 },
        `
+-+-+-+-+-+
|    E  | |
+-+-+-+A+ +
|        @|
+ + + + + +
|         |
+-+-+ + + +
| |a   X  |
+ + + + + +
|         |
+ +-+ + + +
|         |
+ + +-+ + +
|    r s  |
+-+-+-+-+-+`,
        { fresh: ["sleeper"] },
      ),
      L(
        { id: "nap", name: "Power nap", par: 17 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|a        |
+ + + + + +
|         |
+ + + + + +
|  @      |
+-+A+-+-+-+
|    E s  |
+ + + + + +
|      r  |
+ + + + + +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "lunch-run", name: "Lunch run", par: 24 },
        `
+-+-+-+-+-+-+
|      z    |
+ + + + + + +
|@ m        |
+-+ + + + +-+
|  X        |
+ + + + + + +
|   |r|     |
+ + + + + + +
|  a        |
+A+-+-+=+-+-+
|           |
+ + +-+ + + +
|   |E      |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "marathon", name: "Marathon", par: 27 },
        `
+-+-+-+-+-+-+
|      s z| |
+ + + + +-+ +
|  E|      O|
+ + + + + + +
|  r X      |
+ + + + + +-+
|     |   | |
+ + + + +-+ +
|     | |   |
+ + + + + + +
|    X  |  a|
+ + +-+A+-+ +
|    @      |
+-+-+-+-+ + +
|           |
+-+-+-+-+-+-+`,
      ),
    ],
  },
  {
    title: "Wake-up call",
    blurb: "Nothing is as interesting as an alarm clock.",
    levels: [
      L(
        { id: "ring-ring", name: "Ring ring", par: 15 },
        `
+-+-+-+-+-+
|  z      |
+ + +-+ + +
| |  o @  |
+ +-+-+-+-+
|    E    |
+ + + + + +
|   |     |
+ + + + + +
|z        |
+ + + + + +
|         |
+-+-+-+-+-+`,
        { fresh: ["clock"] },
      ),
      L(
        { id: "snooze", name: "Snooze", par: 18 },
        `
+-+-+-+-+-+-+
|     |  @  |
+ + + +-+ + +
|      o|   |
+ +-+ + + +-+
|      a  | |
+ + +-+ + + +
|      s  AE|
+ + + + + + +
|    z    | |
+ + + + + +-+
|           |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "ten-to-five", name: "Ten to five", par: 21 },
        `
+-+-+-+-+-+-+
|           |
+ + + + + + +
|r          |
+ + + +-+-+-+
|E  |   |   |
+-+-+ + +-+ +
|  z    |@| |
+ + + + + + +
|     |   |m|
+-+-+-+ + + +
|      o    |
+ +-+-+-+ + +
|           |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "light-sleeper", name: "Light sleeper", par: 18 },
        `
+-+-+-+-+-+-+
|    @|   | |
+ + + + + + +
|  o|    X  |
+ + + + + + +
|   |  a X  |
+-+-+A+-+ + +
|  s     z  |
+ + + + + + +
|    E      |
+ + + + + + +
|           |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "early-meeting", name: "Early meeting", par: 29 },
        `
+-+-+-+-+-+-+
|       A  a|
+ + + + + +-+
|       |@  |
+ + + +-+ + +
|      o|   |
+ +-+ + + + +
|#  |   |   |
+ + + +-+ + +
|    X      |
+ + +-+-+-+ +
|  z     r| |
+ +-+ + + + +
|z|E        |
+ + + + + + +
|           |
+-+-+-+-+-+-+`,
      ),
    ],
  },
  {
    title: "Not without Tim",
    blurb: "The trainee is still in there. Four hands are better than two.",
    levels: [
      L(
        { id: "tim", name: "Under the desk", par: 16 },
        `
+-+-+-+-+-+
|  @      |
+ + + + + +
|         |
+ + + + + +
|         |
+ + + + + +
|E        |
+ + + +-+ +
|z f      |
+ +-+ + + +
|         |
+ + + + + +
|         |
+-+-+-+-+-+`,
        { fresh: ["tim"] },
      ),
      L(
        { id: "right-behind-you", name: "Right behind", par: 16 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|f @      |
+ + + + + +
|         |
+ + + + + +
| |       |
+ +-+ + + +
|   |     |
+ + + + + +
|E z|     |
+ +-+-+-+ +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "his-first-week", name: "His first week", par: 27 },
        `
+-+-+-+-+-+-+
|  f  |     |
+A+-+-+ + + +
|  z        |
+ + + + + + +
|    E      |
+ + + + + + +
|  X @      |
+ + + + + + +
|  m        |
+ + + + + + +
|           |
+ + + + + + +
|        a  |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "teamwork", name: "Teamwork", par: 25 },
        `
+-+-+-+-+-+-+
|           |
+ + + + + + +
|     |     |
+ + + + + + +
|   |  f  | |
+ + + + + + +
|   |a      |
+ + + + + + +
|   |    # @|
+ + + + + + +
|r  |       |
+ + +A+-+-+-+
|      E    |
+ + + + + + +
|    z      |
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "way-out", name: "The way out", par: 34 },
        `
+-+-+-+-+-+-+-+
|          @  |
+ + + + + + + +
|            m|
+-+-+-+-+-+ +-+
|   |  o z a  |
+ + + + + + + +
|   |         |
+ +-+-+-+A+-+-+
|f  |      r  |
+ + + + + + + +
|   |  O   E  |
+ + + + + + + +
|             |
+ + + + + + + +
|             |
+ + + +-+-+-+ +
|  z          |
+-+-+-+-+-+-+-+`,
      ),
    ],
  },
  {
    title: "Automatic doors",
    blurb: "Open as long as somebody stands on the mat. Anybody.",
    levels: [
      L(
        { id: "doorman", name: "Doorman", par: 15 },
        `
+-+-+-+-+-+
| |       |
+ + + + + +
|@1     | |
+-+ + + + +
|    1    |
+ + + + + +
|       |z|
+ + + + + +
|      E  |
+-+-+-+-+-+`,
        { fresh: ["mat"], tip: "He comes to you. Let him." },
      ),
      L(
        { id: "dead-weight", name: "Dead weight", par: 18 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|1 #      |
+ + + + + +
|         |
+ + + + + +
|         |
+ + + + + +
|@       z|
+ + +-+ + +
|   1E|   |
+-+-+-+-+-+`,
      ),
      L(
        { id: "let-him-sleep", name: "Let him sleep", par: 15 },
        `
+-+-+-+-+-+
|   1E    |
+ +-+-+-+-+
| |       |
+ + + + + +
|   |     |
+ + + + + +
|         |
+ + + + + +
|  @   S  |
+ +-+ + + +
|        r|
+-+-+-+-+-+`,
        { tip: "He holds the door for you, as long as he sleeps." },
      ),
      L(
        { id: "good-morning", name: "Good morning", par: 20 },
        `
+-+-+-+-+-+
|@  1    E|
+ +-+ + + +
|  1|     |
+ + +-+ + +
|     |   |
+ + + + + +
|     |   |
+ + + + + +
|     |   |
+ + + + + +
|   |  s  |
+ + + + + +
|   |     |
+-+-+-+-+-+`,
      ),
      L(
        { id: "come-along", name: "Come along", par: 27 },
        `
+-+-+-+-+-+-+
|    E|     |
+ + +-+ + + +
|   |  1|@  |
+ + + + +1+-+
|           |
+ +-+ + + + +
|          z|
+ + + + + + +
|2  |       |
+ + +-+ + + +
|   2       |
+-+-+-+-+-+-+`,
        { tip: "Two doors, two marks, and only one of him." },
      ),
    ],
  },
  {
    title: "Strange company",
    blurb: "The clock, the holes, the jogger and Tim: now they meet.",
    levels: [
      L(
        { id: "bodyguard", name: "Bodyguard", par: 20 },
        `
+-+-+-+-+-+
|E s      |
+-+ + + + +
|   |  r  |
+ + + + + +
|         |
+ + + + + +
|         |
+ + +-+-+ +
|@    |   |
+ + + +-+ +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "look-up", name: "Rise and fall", par: 19 },
        `
+-+-+-+-+-+
|         |
+ + + + + +
|    s    |
+ + + + + +
|E   O    |
+ + + + + +
|z  |    o|
+ + +-+ + +
|@  |     |
+ + + + + +
|         |
+-+-+-+-+-+`,
      ),
      L(
        { id: "two-in-a-row", name: "Two in a row", par: 18 },
        `
+-+-+-+-+-+
|    f    |
+ + + + + +
|        r|
+ + + + +-+
|         |
+ + +-+-+ +
|     |   |
+ + + + + +
|    E    |
+ + + +-+ +
|         |
+ + + + + +
|    @    |
+-+-+-+-+-+`,
      ),
      L(
        { id: "one-cabinet", name: "One cabinet", par: 22 },
        `
+-+-+-+-+-+
|  O     @|
+ +-+ + + +
| | |  #  |
+-+ + + + +
|    1    |
+ + +-+1+-+
|         |
+ + + + + +
|        z|
+ + + +-+ +
|         |
+ + + + + +
|      E  |
+-+-+-+-+-+`,
        { tip: "A hole and a mat, but only one cabinet." },
      ),
      L(
        { id: "eight-steps", name: "Eight steps", par: 18 },
        `
+-+-+-+-+-+-+
|  o        |
+ + + + + + +
|           |
+ +-+ + + + +
|           |
+ + +-+-+-+-+
|   1    E  |
+ + + + + + +
|@  |1      |
+ + + + + + +
|   |      z|
+-+-+-+-+-+-+`,
      ),
    ],
  },
  {
    title: "The last night",
    blurb: "Everybody is here, and nobody wants you to leave.",
    levels: [
      L(
        { id: "the-right-one", name: "The right one", par: 25 },
        `
+-+-+-+-+-+-+
|       |   |
+ + + + +-+ +
|        z| |
+ + + + + + +
|    @    |E|
+ + + +-+ + +
|r  |  1  | |
+ + +-+ +1+ +
|       |   |
+ + + + + + +
|    m  |   |
+-+-+-+-+-+-+`,
        { tip: "One mop, two of them. Which one do you still need?" },
      ),
      L(
        { id: "four-hands", name: "Four hands", par: 28 },
        `
+-+-+-+-+-+-+
|  E       @|
+ + + + + + +
|      z    |
+-+-+ + + + +
|           |
+ + + + +B+ +
|     |   | |
+ + + +A+ +-+
|b   f a|   |
+ + + +-+ + +
|     |     |
+-+-+-+-+-+-+`,
        { tip: "Tim carries one thing, you carry another." },
      ),
      L(
        { id: "hold-the-door", name: "Hold the door", par: 20 },
        `
+-+-+-+-+-+
|         |
+ + + +-+ +
|   |     |
+ + + + + +
|         |
+ + + + + +
|  1   @  |
+-+ + + + +
| |  f    |
+ +1+ + + +
|  z|     |
+ + + + + +
|E  |     |
+-+-+-+-+-+`,
      ),
      L(
        { id: "full-house", name: "Full house", par: 22 },
        `
+-+-+-+-+-+-+
|      z    |
+ + + + + + +
|    E      |
+ + + + + + +
|        z  |
+-+-+ + + + +
|   |     | |
+ + + + + + +
| |  @      |
+ + +-+ + + +
|   1 |     |
+ + + + + + +
|      1   r|
+-+-+-+-+-+-+`,
      ),
      L(
        { id: "lights-out", name: "Lights out", par: 38 },
        `
+-+-+-+-+-+-+
|           |
+ + + + + + +
|           |
+-+ + + + + +
| 11 f|o    |
+-+ + + + + +
|       |   |
+ + + + + + +
|E|         |
+-+ + +-+-+ +
|     |    @|
+ + + +-+ + +
|    r z    |
+ + + + + + +
|           |
+-+-+-+-+-+-+`,
      ),
    ],
  },
];
export const levels = chapters.flatMap((c) => c.levels);
