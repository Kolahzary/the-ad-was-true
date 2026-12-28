/** shared/between.js, which every page loads before its own script. */
declare const between: {
  dots(): number;
  news(games: string[], note: number): { games: string[]; note: boolean };
  opened(game: string): void;
  noted(note: number): void;
  muted(): boolean;
  mute(on: boolean): void;
  home(): void;
  played(at?: string): void;
  last(): { game: string; at: string } | null;
};
