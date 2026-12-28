/** shared/between.js, which every page loads before its own script. */
declare const between: {
  dots(): number;
  muted(): boolean;
  mute(on: boolean): void;
  home(): void;
  played(at?: string): void;
  last(): { game: string; at: string } | null;
};
