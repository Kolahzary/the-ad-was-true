// What makes Spell your way out a game in one language: its scenes, its save and its fake ad. The things and the words come in with speak() in
// things.ts and answers() in reactions.ts. main.ts of each game says be({...}) first, and then the page in game.ts begins.
import { LOOKS } from "./art.ts";
import type { Look } from "./art.ts";
import type { Scene } from "./moves.ts";
export interface Version {
  /** The name of the save. It never changes again. */
  save: string;
  chapters: { title: string; blurb: string; levels: Scene[] }[];
  /** How many scenes there were before the newest ones. */
  old?: number;
  ad: {
    scene: string;
    /** Where each letter sits on the wheel, always the same in the video. */
    order: number[];
    title: string;
    /** What the hand spells, and what is said about it. */
    words: [string, string][];
    end: string;
  };
  /** People that only this game has. */
  looks?: Record<string, Look>;
  /** Letters that join in a word, as in Persian: a word is shown in one piece. */
  joined?: boolean;
  /** The letter of the wheel for what comes from a keyboard, and the letters that lie on the wheel now. */
  key?: (typed: string, wheel: string) => string;
  /** The other letter of a pair that an English keyboard can't tell apart, as C and Ç. keys.ts uses it, and only for the keyboard. */
  near?: (letter: string) => string | undefined;
}
export let V: Version;
export const be = (version: Version) => {
  V = version;
  Object.assign(LOOKS, version.looks);
};
