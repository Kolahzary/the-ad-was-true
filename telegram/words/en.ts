// Everything the bot says, in English. tr.ts and fa.ts have the same in Turkish and Persian, in the same order. How to correct one: README.md, Languages.
const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const en = {
  /* ---------- buttons ---------- */
  play: "Play",
  playGame: "Play a game",
  playHere: "Play here",
  allGames: "All games",
  pick: "Pick a game",
  wish: "Make a wish",
  isBroken: "Something is broken?",
  moreLevels: "More levels, please",
  levelsForGame: "More levels for a game",
  share: "Share",
  back: "Back",
  surprise: "Surprise me",
  source: (month: string) => `Source, ${month}`,
  settings: "Open Settings",
  newest: "Get the newest app",
  yes: "Yes, please!",
  no: "No",
  allWell: "Nothing, all is well",
  noNeed: "No need",
  writeAgain: "Write to me again",
  somethingElse: "It's something else",
  otherGame: "I mean another game: note it",
  thatsIt: "That's it",
  notQuite: "Not quite",
  anAd: "An ad I'd like to play",
  aGame: "A game I'd like to play",
  broken: "Something is broken",
  neither: "Neither",
  stop: "Stop messages",
  noNews: "No more news",
  newsOff: "Switch it off",
  newsOn: "Switch it on again",

  /* ---------- kinds of games ---------- */
  kinds: { puzzles: "Puzzles", action: "Action", survive: "Survive", jobs: "Jobs" } as Record<string, string>,

  /* ---------- the beginning, and finding a game ---------- */
  /* a picture above it already says what this is */
  start:
    "Open them all below.\n\nYou saw an ad for a game you'd love to play? Send it to me: a picture, a video or its name.",
  whatLike: "What would you like?",
  kindHas: (kind: string, some: string, more: number) => `${kind}: ${some}${more ? ` and ${more} more` : ""}`,
  pickOne: "Pick a game, it opens right here.",
  /* only in other languages: some games have no translation yet */
  stillEnglish: "",
  ads: "Send me the name of a game whose ad you saw, like Homescapes or Gold and Goblins. I look for a game of ours that you can really play like that.",
  seenLike: (name: string, several: boolean) =>
    several
      ? `Ads for ${name} have shown games like these.\n\nThese are our own games. They have nothing to do with the makers of ${name}.`
      : `Ads for ${name} have shown a game like this one.\n\nThis is our own game. It has nothing to do with the makers of ${name}.`,

  /* ---------- wishes ---------- */
  showAd: "Show me the ad! A picture, a video, its name, or a few words.",
  wouldLike: "Would you like to play this one?",
  haveIt: "We have that one already!",
  whichMore: "Which game should get more levels?",
  whichKind: "Which kind of game should get more levels?",
  noted: "Noted!",
  notedMore: (game: string) => `Noted: more levels for ${game}!`,
  whenGame: "I'll write to you when it's there.",
  whenLevels: "I'll write to you when they're there.",
  enoughWishes: "That's three wishes for today. Come back tomorrow with more!",

  /* ---------- something is broken ---------- */
  wentWrong: (game: string) => `What went wrong${game && ` in ${game}`}? A screenshot, a voice message or a few words.`,
  thanks: "Thank you!",
  whenRepaired: "I'll write to you when it's repaired.",
  whichGame: "Which game is it? A few more words help.",
  added: "Thanks, I've added that.",
  good: "Good to hear!",
  enoughReports: "That's ten for today, thank you! Come back tomorrow if there is more.",

  /* ---------- what somebody sent ---------- */
  heard: (words: string) => `I heard: “${words}”`,
  whatIsIt: "What is it?",
  whatIsThis: "What is this?",
  dontKnow: "I don't know that one. What is it?",
  dontKnowYet: "I don't know that one yet. What would you like?",
  listen: "Then I'll listen to it instead. You can also write it in a few words.",
  forgotten: "All right, I've forgotten it.",
  understand: "I understand words, pictures, videos and voice messages.",
  tooLarge: "That one is too large for me. Send a shorter one, or a screenshot.",
  tooLong: "That is a long one! Please tell me in one minute, or in a few words.",
  tooManyWords: (most: number) =>
    `I can read up to ${most} characters, and there have to be words in it. Please try once more.`,
  tooMuch: "That's a lot for one day! Come back tomorrow.",

  /* ---------- messages from the bot ---------- */
  wontWrite: "You asked me not to write to you, so I won't.",
  hushed: "Fine, I won't write about this one. It is noted all the same.",
  stopped: "I won't write to you by myself any more. You can still write to me.",
  awake: "Good, I'll write to you again when a wish is there.",
  askNews:
    "Shall I write to you when there is something new? New levels in the games you play, and new games. Once a week at most.",
  newsIsOn: "Good! I'll write to you when there is something new.",
  newsIsOff: "All right, no news from me.",
  somethingNew: "There is something new!",
  newGame: (game: string) => `${game}: a new game`,
  newIn: (game: string, more: number, changed: number) =>
    `${game}: ${[more && s(more, "new level", "new levels"), changed && `${s(changed, "level has", "levels have")} changed`].filter(Boolean).join(", ")}`,
  /** For somebody who had finished the game before it got more. */
  hadFinished: (game: string, more: number) =>
    `You had finished ${game}. It has ${s(more, "new level", "new levels")} for you!`,
  andMore: (games: number) => `And ${s(games, "more game", "more games")}`,

  /* ---------- when something doesn't work ---------- */
  down: "I can't note anything just now. Please try again later.",
  lost: "I don't have that one any more. Please send it once more.",
  full: "So many messages today that my notebook is full. Please try again tomorrow.",
  listDown: "The list of games is not answering just now. Please try again later.",
  listDownAll: "The list is not answering just now. All the games are here:",
  gone: "That game is not there any more.",
  notNow: "That doesn't work just now. Please try again later.",

  /* ---------- progress and the app ---------- */
  isCode: "That is your code. I can't use it from a message: tap the button and paste it there.",
  progress: `The same stars in the app, on the website and here. Link them once, then it goes by itself.

Is there no "Link my devices" in the Settings of your app? Then it is too old: get the newest one below and install it over the old one. Your progress stays. Don't uninstall the old app, that deletes your progress.

1. In the app or on the website, open Settings and tap "Link my devices". Copy the code that comes up.
2. Come back here and tap "Open Settings" below. Paste the code and tap "Link this device".`,
  app: `The app is for Android 8 or newer. No ads, and it works offline.

1. Tap the button and download the file that ends in .apk.
2. Open it. If Android asks, allow your browser to install apps.
3. Tap Install or Update.

You have the app already? Install the new one over it and your progress stays. Don't uninstall the old one first, that deletes your progress.

There is no app for the iPhone, but all the games open right here.`,

  /* ---------- what Telegram shows around the chat ---------- */
  about:
    "You know the ads. These are the games from them, for real.\n\nSend me an ad you'd love to play: a picture, a video or its name. I keep your message, so that I can write to you when the game is there.",
  short: "The games from the ads, for real.",
  menu: {
    games: "Pick a game",
    ads: "You saw an ad? Find a game like it",
    wish: "Show me an ad you'd love to play, or ask for more levels",
    bug: "Something is broken? Tell me",
    progress: "Bring your stars from the app or the website",
    app: "The app for Android",
    start: "What this is",
  },
};
export type Words = typeof en;
