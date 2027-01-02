// One scene being played: which word does what. The page and the tests both use this.
import { home, Stage, usual, wait } from "./stage.ts";
import type { Cue, Script } from "./stage.ts";
import { t } from "../../../shared/texts.ts";
import { fits, makes, THINGS } from "./things.ts";
import type { Kind } from "./things.ts";
import type { Scene } from "./scenes.ts";
export const begin = (scene: Scene, cue?: Cue) => {
  const S = new Stage(cue);
  scene.start(S);
  return S;
};
/** The letters he can spell with now. In some scenes the last one has to be found first. */
export const now = (scene: Scene, S: Stage) =>
  scene.late && !S.did.letter ? scene.letters.slice(0, -1) : scene.letters;
/** What he carries now, or nothing. */
export const carried = (scene: Scene, S: Stage) => S.has ?? scene.carry?.(S) ?? "";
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
/** Whether these things, one after the other, get him out: known with the last letter, while he still walks. */
export const leadsOut = (scene: Scene, words: string[]) => {
  const S = begin(scene);
  for (const w of words) {
    const film = perform(scene, S, w, { x: S.hero.x, y: S.hero.y, face: S.hero.face });
    while (!film.next(1 / 30).done);
  }
  return S.out;
};
/** What a missing thing is, without saying which. */
const clue = (kind: Kind, n: number) =>
  ({
    food: t("There is more in these letters. Something to eat. {n} letters.", { n }),
    beast: t("There is more in these letters. Something that moves by itself. {n} letters.", { n }),
    drop: t("There is more in these letters. Something heavy, mind the toes. {n} letters.", { n }),
    noise: t("There is more in these letters. Something that makes a noise. {n} letters.", { n }),
    wear: t("There is more in these letters. Something for his head. {n} letters.", { n }),
    big: t("There is more in these letters. Something big, to stand next to him. {n} letters.", { n }),
    look: t("There is more in these letters. Something to look at. {n} letters.", { n }),
    guest: t("There is more in these letters. Somebody who comes by. {n} letters.", { n }),
    act: t("There is more in these letters. Something that happens to him. {n} letters.", { n }),
  })[kind];
/** What a hint is about: a thought, and the word it leads to. First the way out. Once he has been out, the shortest thing that is
    still missing, the first question mark on the card. Null when there is nothing left to find. */
export const goal = (
  scene: Scene,
  S: Stage,
  solved: boolean,
  knows: (w: string) => boolean,
): [string, string] | null => {
  if (!solved) return scene.stuck(S);
  const w = makes(scene.letters)
    .filter((w) => !knows(w))
    .sort((a, b) => a.length - b.length)[0];
  /* it needs the letter he doesn't have yet */
  if (w && !fits(w, now(scene, S))) return scene.stuck(S);
  return w ? [clue(THINGS[w].kind, w.length), w] : null;
};
export const total = (scene: Scene) => makes(scene.letters).length;
/** One star for getting out, two for half of the things, three for all of them. */
export const starsFor = (found: number, all: number) => (found >= all ? 3 : found * 2 >= all ? 2 : 1);
