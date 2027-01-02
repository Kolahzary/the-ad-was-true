// How a level went, told to us unless somebody has switched that off, see results/README.md. While it is off between.js doesn't even load
// this: nothing is remembered and nothing leaves the device. No page needed.
//   "level-results"       "yes" or "no", from the switch in Settings. Not there: nobody has touched it, and the default in between.js counts
//   "level-results-kept"  { who, t, q, w, l, had }: the random number, what was told about each level, what still has to go out (results,
//                         and how two of the games were played), which hearts were told,
//                         and whether the stars that were there before were told
//   "liked-games"         { game: 1 or -1 }, the hearts and "Not for me", see between.js. They are kept also while this is switched off
// All names have a dash, so collect() in progress.js leaves them out: codes, linked devices and the Telegram account never get them.
import { again } from "./again.js";
export const SAID = "level-results";
const KEPT = "level-results-kept",
  /** What did not get through by then is dropped. */
  PATIENCE = 3 * 864e5,
  /** Results in one go. */
  MOST = 200,
  /** Ways to play a level in one go, and how long one may be. */
  WAYS = 8,
  LONGEST = 4000,
  /** Hearts in one go. */
  LIKES = 100;

/** 128 random bits, made when something is sent for the first time. Only for this, from nothing that is known about the player. */
const newNumber = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
const read = (text) => {
  try {
    const v = JSON.parse(text ?? "null");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
};
/** The stars in a save. Hold the path calls them `stars`, and the first table in Picnic Panic keeps only the slices. */
const wins = (key, text) => {
  if (key !== "picnicBest") {
    const s = read(text);
    return { ...(s.done ? again(s) : s.stars) };
  }
  const slices = Number(text) || 0;
  return slices > 0 ? { cake: slices >= 9 ? 3 : slices >= 5 ? 2 : 1 } : {};
};
const three = (n) => (n > 0 ? Math.min(3, Math.round(n)) || 1 : 0);

/** store: localStorage. levels: dist/lib/levels.json, { game: { save, changed, levels: [[id, version], ...] } }.
    ask(q): gives { ok, status } of the Worker's answer, or throws.
    where: [place, version of the games, version of the app, language], the place is "web", "telegram" or "app". The website has no number for
    its version, there it is the day of the build, and only the app has the third one.
    on(): whether it is switched on. */
export const results = (store, levels, ask, where, on, now = Date.now) => {
  const versions = {},
    gameOf = { picnicBest: "picnic-panic" };
  for (const [game, g] of Object.entries(levels)) {
    versions[game] = new Map(g.levels);
    gameOf[g.save] = game;
  }
  const kept = () => ({ t: {}, q: [], w: [], l: {}, had: 0, ...read(store[KEPT]) }),
    keep = (s) => store.setItem(KEPT, JSON.stringify(s));
  /* [version, tries, stars, the last try that was lost, which ways were told: 1 lost, 2 one star, 4 two, 8 three] */
  const about = (s, game, id) => (s.t[`${game}/${id}`] ??= ["", 0, 0, 0, 0]),
    tell = (s, game, id, what, stars, n) =>
      s.q.push([now(), game, id, versions[game].get(id), what, stars, n, ...where]);
  const saves = (game) => [levels[game].save, ...(game === "picnic-panic" ? ["picnicBest"] : [])],
    done = (game, id) => Math.max(...saves(game).map((k) => three(wins(k, store[k])[id])));
  let at = null,
    busy = null;

  /** The first of what waits in one of the lists, q or w. Gives back whether more of it can go now. */
  const send = async (list, most, make) => {
    const s = kept();
    if (!on() || !s[list].length) return false;
    const fresh = s[list].filter(([t]) => now() - t < PATIENCE),
      part = fresh.slice(0, most);
    if (fresh.length < s[list].length) keep({ ...s, [list]: fresh });
    if (!part.length) return false;
    if (!s.who) keep({ ...s, [list]: fresh, who: (s.who = newNumber()) });
    let r;
    try {
      r = await ask(make(s.who, part));
    } catch {
      /* no internet: the next time. Should it have arrived all the same, the Worker knows it already */
      return false;
    }
    /* what it can't use now it can't use later either. Too many at once, or a bad moment: later */
    if (!r.ok && ![400, 413].includes(r.status)) return false;
    const gone = new Set(part.map((q) => JSON.stringify(q))),
      then = kept();
    if (then.who === s.who) keep({ ...then, [list]: then[list].filter((q) => !gone.has(JSON.stringify(q))) });
    return fresh.length > most;
  };
  const flush = async () => {
    await send("q", MOST, (who, part) => ({
      do: "add",
      who,
      all: part.map(([t, ...rest]) => [Math.max(0, Math.round((now() - t) / 1000)), ...rest]),
    }));
    const ways = () => send("w", WAYS, (who, part) => ({ do: "ways", who, all: part.map(([, ...rest]) => rest) }));
    while (await ways());
    await likes();
  };
  /** The hearts as they are now, as far as they are not what was told last. Taken back is a 0. */
  const likes = async () => {
    const s = kept(),
      now_ = read(store["liked-games"]),
      part = Object.keys({ ...s.l, ...now_ })
        .map((game) => [game, [1, -1].includes(now_[game]) ? now_[game] : 0])
        .filter(([game, n]) => n !== (s.l[game] ?? 0))
        .slice(0, LIKES);
    if (!on() || !part.length) return;
    if (!s.who) keep({ ...s, who: (s.who = newNumber()) });
    try {
      const r = await ask({ do: "likes", who: s.who, all: part.map((p) => [...p, where[0], where[3] ?? "en"]) });
      if (!r.ok) return;
    } catch {
      return;
    }
    const then = kept();
    if (then.who !== s.who) return;
    for (const [game, n] of part) {
      if (n) then.l[game] = n;
      else delete then.l[game];
    }
    keep(then);
  };
  /** The stars that are there already, at the first time. */
  const before = () => {
    const s = kept();
    if (!on() || s.had) return;
    for (const [game, g] of Object.entries(levels))
      for (const key of saves(game)) {
        const was = read(store[key]).as ?? {};
        for (const [id, n] of Object.entries(wins(key, store[key]))) {
          if (!versions[game].has(id) || !three(n)) continue;
          const a = about(s, game, id),
            v = versions[game].get(id);
          if (a[2]) continue;
          a[2] = three(n);
          /* won when the level was another one: that says nothing about the level as it is now */
          if (was[id] ? was[id] !== v : g.changed.includes(id)) continue;
          tell(s, game, id, "had", a[2], 0);
        }
      }
    s.had = 1;
    keep(s);
  };
  const api = {
    /** Switched on by hand. */
    begin: () => {
      /* what was still waiting when it was switched off is not sent. The stars won since then are */
      const s = kept();
      keep({ ...s, t: s.who ? s.t : {}, q: [], w: [], had: 0 });
      store.setItem(SAID, "yes");
      before();
      return api.flush();
    },
    /** Deletes everything online that has this device's number, and the number. */
    forget: async () => {
      store.setItem(SAID, "no");
      /* what is on its way must not arrive after it */
      await busy;
      const { who } = kept();
      if (who) {
        const r = await ask({ do: "delete", who });
        if (!r.ok) throw new Error(`${r.status}`);
      }
      store.removeItem(KEPT);
    },
    /** A level begins, or begins once more. */
    tried: (game, id) => {
      at = null;
      if (!on() || !versions[game]?.has(`${id}`)) return;
      const s = kept();
      at = [game, `${id}`];
      const a = about(s, ...at),
        v = versions[game].get(at[1]);
      /* never solved, and now it is another level */
      if (a[0] !== v) a[4] = 0;
      if (a[0] !== v && !a[2]) a.splice(0, 4, v, 0, 0, 0);
      a[0] = v;
      a[1]++;
      if (a[1] === 1 && !a[2] && !done(...at)) tell(s, ...at, "begun", 0, 1);
      keep(s);
    },
    /** The level that was begun last is lost. Only of interest until somebody has solved it once. */
    lost: () => {
      const s = kept();
      if (!on() || !at) return;
      const a = about(s, ...at);
      if (a[2] || done(...at) || a[3] === a[1]) return;
      a[3] = a[1];
      tell(s, ...at, "lost", 0, a[1]);
      keep(s);
    },
    /** How the level that began last was played: one that was lost, and one for each number of stars. More from the same device says little. */
    way: (game, id, text) => {
      const s = kept(),
        stars = Number(/&stars=([0-3])&/.exec(text)?.[1] ?? NaN);
      if (!on() || at?.[0] !== game || at[1] !== `${id}` || !(stars >= 0) || text.length > LONGEST) return;
      const a = about(s, ...at);
      if (a[4] & (1 << stars)) return;
      a[4] |= 1 << stars;
      s.w.push([now(), ...at, versions[game].get(at[1]), text]);
      keep(s);
    },
    /** A game is saving: levels solved for the first time in it, or with more stars than ever. */
    saving: (key, was, will) => {
      const game = gameOf[key],
        s = kept();
      if (!on() || !game) return;
      const old = wins(key, was);
      let news = false;
      for (const [id, n] of Object.entries(wins(key, will))) {
        const stars = three(n);
        if (!versions[game].has(id) || stars <= three(old[id])) continue;
        const a = about(s, game, id);
        if (stars <= a[2]) continue;
        a[2] = stars;
        tell(s, game, id, "solved", stars, Math.max(1, a[1]));
        news = true;
      }
      if (news) keep(s);
    },
    /** What is waiting goes out. Never throws, and nobody has to wait for it. */
    flush: () => (busy ??= flush().finally(() => (busy = null))),
  };
  before();
  return api;
};
