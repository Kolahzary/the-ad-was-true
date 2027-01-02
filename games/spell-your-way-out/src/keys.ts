// What somebody means who spells with a keyboard. Letters are given by their place on the wheel, as in game.ts.
import { V } from "./version.ts";

/** What is chosen after this key, or null when the wheel has no such letter. */
export const press = (key: string, path: number[], wheel: string): number[] | null => {
  const last = wheel[path[path.length - 1]],
    free = [...wheel].filter((_, i) => !path.includes(i)).join(""),
    of = (letters: string) => V.key?.(key, letters) ?? key.toUpperCase(),
    put = (c: string | undefined, before: number[]) => {
      const i = [...wheel].findIndex((q, n) => q === c && !path.includes(n));
      return i < 0 ? null : [...before, i];
    },
    letter = of(wheel);
  /* the same key again right away changes the letter into the near one, and back */
  if (last && V.near && (last === V.near(letter) || (last === letter && !free.includes(letter))))
    return put(V.near(last), path.slice(0, -1));
  return put(of(free), path);
};
/** The chosen letters as they are when they make a word, or else with near letters, if those make one. */
export const mean = (path: number[], wheel: string, real: (word: string) => boolean): number[] => {
  let all: number[][] = [[]];
  for (const i of path) {
    const near = V.near?.(wheel[i]),
      here = [i, ...[...wheel].flatMap((c, n) => (c === near ? [n] : []))];
    all = all.flatMap((p) => here.filter((n) => !p.includes(n)).map((n) => [...p, n]));
  }
  /* the first one is what was typed */
  return all.find((p) => real(p.map((i) => wheel[i]).join(""))) ?? path;
};
