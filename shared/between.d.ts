/** shared/between.js, which every page loads before its own script. */
declare const between: {
  /** Only there, and only when the bot opened the page. */
  telegram?: true;
  /** Lets the player choose somebody to send this game to. */
  share?(game: string, title: string): void;
  /** The phone trembles a little, unless the sound is off. markWon(), wonDay() and lost() call it: a game only does so for what these don't know. */
  feel?(what: "win" | "loss" | "light"): void;
  /** Asks for an icon on the phone's home screen. Only there while it is possible. */
  icon?(): void;
  /** "Write to me when there is something new", see shared/letters.js. Only inside Telegram. */
  letters?(): Promise<{ look(): Promise<boolean>; begin(): Promise<boolean>; stop(): Promise<boolean> }>;
  dots(): number;
  /** The language of this page: en, tr or fa. All of these are not there in older versions. */
  language?: string;
  /** For Settings. all: code and name, open: whether people may choose, now: what they have chosen or their phone speaks. */
  languages?: {
    all: Record<string, string>;
    open: boolean;
    now: string;
    choose(language: string): void;
    speaks(game: string): boolean;
    /** The language that this game speaks here. */
    of(game: string): string;
  };
  /** Use t() and figures() in shared/texts.ts. */
  text?(english: string, values?: Record<string, string | number>): string;
  figures?(v: string | number): string;
  news(games: string[], note: number): { games: string[]; note: boolean };
  waiting(): Promise<Record<string, number>>;
  opened(game: string): void;
  noted(note: number): void;
  muted(): boolean;
  mute(on: boolean): void;
  home(): void;
  /** id: the level, when this is a new try at it. */
  played(at?: string, id?: string | number): void;
  /** The level that began last, for ask.js. won: in this try. */
  level?: { id: string | number; lost: boolean; won: boolean };
  /** The try that began last is won, see markWon(). Until then a card is one in the middle of the level. */
  won?(): void;
  /** In Telegram: a wish for more levels, see ask.js. */
  wish?(game: string, asked?: boolean): Promise<string>;
  /** Another try at a level begins, without the start of a level. */
  tried(id: string | number): void;
  /** The try that began last is lost. */
  lost(): void;
  /** How it was played, as in try.ts of the game, when it is decided. Not there in older versions. */
  way?(id: string, text: string): void;
  /** Before something is saved, see shared/results.js. Not there in older versions. */
  saving?(key: string, will: string): void;
  /** How levels went, unless somebody switched that off. Not there in older versions. */
  results?: {
    can: boolean;
    on(): boolean;
    sent(): boolean;
    say(yes: boolean): Promise<void>;
    forget(): Promise<void>;
  };
  last(): { game: string; at: string } | null;
  /** What is saved is newer than what this page knows: it saves nothing any more. */
  old?: boolean;
  /** The names under which this game keeps its saves. Not there in older versions. */
  reads?: Set<string>;
  /** What the game has read, and what has to be stored for what it saves now, when another window has saved the same game: see saved.ts. Not
      there in older versions. */
  had?(key: string, value?: string): void;
  joined?(key: string, mine?: string): string | undefined;
  /** Somebody is in the middle of a level. Not there in older versions. */
  playing?(): boolean;
};
