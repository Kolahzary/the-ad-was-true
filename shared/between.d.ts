/** shared/between.js, which every page loads before its own script. */
declare const between: {
  home(): void;
  played(at?: string): void;
  last(): { game: string; at: string } | null;
};
