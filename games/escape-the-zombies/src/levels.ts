// The floors. How to read a map: see `read` in rules.ts.
import type { Level } from "./rules.ts";
const L = (id: string, name: string, par: number, map: string, more: Partial<Level> = {}): Level => ({
  id,
  name,
  par,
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
        "first",
        "Behind the wall",
        12,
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
        "second",
        "In the way",
        18,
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
        "small-kitchen",
        "The kitchen",
        20,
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
        "corner-office",
        "Corner office",
        17,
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
        "overtime",
        "Overtime",
        25,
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
        "clean-sweep",
        "Clean sweep",
        16,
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
        "swap",
        "This or that",
        18,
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
        "long-corridor",
        "The other side",
        18,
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
        "nailed-shut",
        "Nailed shut",
        26,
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
        "two-mops",
        "Two mops",
        27,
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
        "mind-the-gap",
        "Mind the gap",
        15,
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
        "push",
        "Moving day",
        18,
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
        "look-down",
        "Look down",
        13,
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
        "filing",
        "Filed away",
        21,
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
        "basement",
        "The archive",
        25,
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
        "jogger",
        "Cardio",
        12,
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
        "do-not-disturb",
        "Do not disturb",
        18,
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
        "nap",
        "Power nap",
        17,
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
        "lunch-run",
        "Lunch run",
        24,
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
        "marathon",
        "Marathon",
        27,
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
        "ring-ring",
        "Ring ring",
        15,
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
        "snooze",
        "Snooze",
        18,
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
        "ten-to-five",
        "Ten to five",
        21,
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
        "light-sleeper",
        "Light sleeper",
        18,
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
        "early-meeting",
        "Early meeting",
        29,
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
        "tim",
        "Under the desk",
        16,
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
        "right-behind-you",
        "Right behind",
        16,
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
        "his-first-week",
        "His first week",
        27,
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
        "teamwork",
        "Teamwork",
        25,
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
        "way-out",
        "The way out",
        34,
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
        "doorman",
        "Doorman",
        15,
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
        "dead-weight",
        "Dead weight",
        18,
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
        "let-him-sleep",
        "Let him sleep",
        15,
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
        "good-morning",
        "Good morning",
        20,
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
        "come-along",
        "Come along",
        27,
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
        "bodyguard",
        "Bodyguard",
        20,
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
        "look-up",
        "Rise and fall",
        19,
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
        "two-in-a-row",
        "Two in a row",
        18,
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
        "one-cabinet",
        "One cabinet",
        22,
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
        "eight-steps",
        "Eight steps",
        18,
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
        "the-right-one",
        "The right one",
        25,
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
        "four-hands",
        "Four hands",
        28,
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
        "hold-the-door",
        "Hold the door",
        20,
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
        "full-house",
        "Full house",
        22,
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
        "lights-out",
        "Lights out",
        38,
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
