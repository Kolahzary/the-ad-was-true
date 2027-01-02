// Games in which a level takes long keep it while it isn't over. The one played last stands in the save under its own name, as it always
// did, so that an older version of the game finds it. The others stand beside it, each under a name with a dash: "day-stream". On top and not
// in a list together, because an older settings page refuses what lies too deep, and because two devices then bring theirs together one by one.
// A level that came later than this never stands under the first name: an older version has no such level and could not show its menu any more.
// It has a name of its own, "late-kin", which older versions leave alone.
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
  /** The one played last. */
  last(save: object): T | null;
}

/** `split` gives the name of the level and what is kept of it, `join` puts them together again. `known` says which levels there are,
    `late` which of them an older version can't know. */
export const unfinished = <T>(
  field: string,
  split: (t: T) => [string, unknown],
  join: (id: string, kept: unknown) => T,
  known: (id: string) => boolean,
  late: (id: string) => boolean = () => false,
): Unfinished<T> => {
  const front = (s: Save) => (s[field] ? split(s[field] as T)[0] : ""),
    under = (id: string) => `${late(id) ? "late" : field}-${id}`,
    beside = (s: Save) =>
      Object.keys(s)
        .map((k) => [k, k.slice(k.indexOf("-") + 1)])
        .filter(([k, id]) => k === under(id) && s[k] && id !== front(s) && known(id))
        .map(([, id]) => id),
    of = (save: object, id: string) => {
      const s = save as Save,
        kept = s[under(id)];
      return front(s) === id ? (s[field] as T) : kept ? join(id, kept) : null;
    },
    all = (save: object) => {
      const s = save as Save;
      return [...beside(s), ...(s[field] ? [front(s)] : [])];
    };
  return {
    of,
    hold(save, now) {
      const s = save as Save,
        id = split(now)[0],
        was = front(s);
      if (was && was !== id) {
        /* last in the list */
        delete s[under(was)];
        s[under(was)] = split(s[field] as T)[1];
      }
      delete s[under(id)];
      if (late(id)) s[under(id)] = split(now)[1];
      s[field] = late(id) ? null : now;
    },
    drop(save, id) {
      const s = save as Save;
      delete s[under(id)];
      if (front(s) === id) s[field] = null;
      const last = beside(s).at(-1);
      if (s[field] || !last || late(last)) return;
      s[field] = join(last, s[under(last)]);
      delete s[under(last)];
    },
    all,
    last(save) {
      const id = all(save).at(-1);
      return id === undefined ? null : of(save, id);
    },
  };
};
