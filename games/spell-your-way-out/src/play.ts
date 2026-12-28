// One scene being played: which word does what. The page and the tests both use this.
import { home, Stage, usual, wait } from "./stage.ts";
import type { Cue, Script } from "./stage.ts";
import { makes, THINGS } from "./things.ts";
import type { Scene } from "./scenes.ts";
export const begin = (scene: Scene, cue?: Cue) => {
  const S = new Stage(cue);
  scene.start(S);
  return S;
};
/** The whole little film for a word. Afterwards all is as before, except for what stays. */
export function* perform(scene: Scene, S: Stage, word: string, at: { x: number; y: number; face: number }): Script {
  const own = scene.words[word] ?? scene.words[THINGS[word].same ?? ""];
  yield* own ? own(S) : usual(S, word);
  if (S.out) return;
  yield* wait(0.15);
  S.hero.y = at.y;
  yield* home(S, at.x, at.face);
  delete S.others.guest;
  S.props = S.props.filter((p) => p.keep);
  scene.rest?.(S);
}
export const total = (scene: Scene) => makes(scene.letters).length;
/** One star for getting out, two for half of the things, three for all of them. */
export const starsFor = (found: number, all: number) => (found >= all ? 3 : found * 2 >= all ? 2 : 1);
