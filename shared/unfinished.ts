// Games in which a level takes long keep it while it isn't over. The one played last stands in the save under its own name, as it always
// did, so that an older version of the game finds it. The others stand beside it, each under a name with a dash: "day-stream". On top and not
// in a list together, because an older settings page refuses what lies too deep, and because two devices then bring theirs together one by one.
type Save = Record<string, unknown>;
export interface Unfinished<T> {
  /** The level as it was left, if it was. */
  of(save: object, id: string): T | null;
  /** This one is played now. The one before it stays. */
  hold(save: object, now: T): void;
  /** Won, or begun anew. The one that was left last comes to the front. */
  drop(save: object, id: string): void;
  /** Every level that isn't over, the one played last at the end. */
  all(save: object): string[];
}

/** `split` gives the name of the level and what is kept of it, `join` puts them together again. `known` says which levels there are. */
export const unfinished = <T>(
  field: string,
  split: (t: T) => [string, unknown],
  join: (id: string, kept: unknown) => T,
  known: (id: string) => boolean,
): Unfinished<T> => {
  const front = (s: Save) => (s[field] ? split(s[field] as T)[0] : ""),
    beside = (s: Save) =>
      Object.keys(s)
        .filter((k) => k.startsWith(`${field}-`) && s[k])
        .map((k) => k.slice(field.length + 1))
        .filter((id) => id !== front(s) && known(id));
  return {
    of(save, id) {
      const s = save as Save,
        kept = s[`${field}-${id}`];
      return front(s) === id ? (s[field] as T) : kept ? join(id, kept) : null;
    },
    hold(save, now) {
      const s = save as Save,
        id = split(now)[0],
        was = front(s);
      if (was && was !== id) {
        /* last in the list */
        delete s[`${field}-${was}`];
        s[`${field}-${was}`] = split(s[field] as T)[1];
      }
      delete s[`${field}-${id}`];
      s[field] = now;
    },
    drop(save, id) {
      const s = save as Save;
      delete s[`${field}-${id}`];
      if (front(s) === id) s[field] = null;
      const last = beside(s).at(-1);
      if (s[field] || !last) return;
      s[field] = join(last, s[`${field}-${last}`]);
      delete s[`${field}-${last}`];
    },
    all(save) {
      const s = save as Save;
      return [...beside(s), ...(s[field] ? [front(s)] : [])];
    },
  };
};
