/** shared/between.js, which every page loads before its own script. */
declare const between: {
  /** Only there, and only when the bot opened the page. */
  telegram?: true;
  /** Lets the player choose somebody to send this game to. */
  share?(game: string, title: string): void;
  /** Asks for an icon on the phone's home screen. Only there while it is possible. */
  icon?(): void;
  dots(): number;
  news(games: string[], note: number): { games: string[]; note: boolean };
  opened(game: string): void;
  noted(note: number): void;
  muted(): boolean;
  mute(on: boolean): void;
  home(): void;
  played(at?: string): void;
  last(): { game: string; at: string } | null;
  /** What is saved is newer than what this page knows: it saves nothing any more. */
  old?: boolean;
  /** The names under which this game keeps its saves. Not there in older versions. */
  reads?: Set<string>;
};
