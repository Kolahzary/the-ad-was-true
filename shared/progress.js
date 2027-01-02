// Everything somebody has saved as one piece of text, and back. The settings page has it built in, because in the app that page
// also has to work next to an older version of the games. No page needed.
// The text: ADTRUE1- and a dot, between them { at, saves } as JSON, packed with deflate (which also notices damage) and written in base64.
import { again } from "./again.js";

/** A sentence for the player, in the language of the page: t() in texts.ts does the same. */
export const t = (english, values = {}) =>
  globalThis.between?.text?.(english, values) ?? english.replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);

/** What a save may look like. It comes from outside, so a game must never get something it can't open. */
const num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 1e12,
  text = (v) => typeof v === "string" && v.length < 100 && !/[<>"`]/.test(v),
  yes = (v) => typeof v === "boolean",
  plain = (v) => !!v && typeof v === "object" && !Array.isArray(v),
  each = (f) => (v) => plain(v) && Object.entries(v).every(([k, x]) => text(k) && f(x)),
  list = (f) => (v) => Array.isArray(v) && v.length < 1000 && v.every(f),
  /* what is missing is fine, the games fill it in. What nobody knows here comes from a newer version: harmless is enough */
  like = (parts, needed) => (v) =>
    plain(v) &&
    needed.every((k) => k in v) &&
    Object.entries(v).every(([k, x]) => (Object.hasOwn(parts, k) ? parts[k](x) : text(k) && harmless(x))),
  harmless = (v, deep = 0) =>
    v === null ||
    num(v) ||
    yes(v) ||
    text(v) ||
    (deep < 4 && (Array.isArray(v) ? list : each)((x) => harmless(x, deep + 1))(v));
const stars = { done: each(num), tries: each(num), known: list(text), seen: yes, as: each(text) },
  tower = (v) =>
    v === null ||
    (Array.isArray(v) && ["ketchup", "popcorn", "slushie", "mustard"].includes(v[0]) && [1, 2, 3, 4, 5].includes(v[1]));
/* a picnic after its last finished wave, with what stands on the plates */
const picnic = (tw) =>
  like(
    {
      ...Object.fromEntries(["wave", "coins", "lost", "soda", "kills", "saved"].map((k) => [k, num])),
      ...Object.fromEntries(["endless", "started", "upgraded", "merged"].map((k) => [k, yes])),
      perks: each(num),
      treats: list(text),
      tw,
    },
    ["wave", "coins", "lost", "soda", "perks", "tw"],
  );
const week = (v) => v === null || like({ seed: num, did: list(text) }, ["seed", "did"])(v);
/* a day in the winter clearing that isn't over: every house keeps what was brought and what is ready */
const winter = like(
    {
      ...Object.fromEntries(["t", "seed", "coins", "plate", "earned", "lost", "boos"].map((k) => [k, num])),
      paid: each(num),
      done: list(text),
      at: list(num),
      load: list(text),
      seen: list(text),
      has: each((q) => Array.isArray(q) && q.length === 2 && list(num)(q[0]) && num(q[1])),
    },
    ["t", "seed", "coins", "paid", "done", "at", "load", "seen", "has"],
  ),
  clearing = (v) => v === null || like({ map: text, kept: winter }, ["map", "kept"])(v);
/* a town that the plague doctor is still in: everything done so far, as short words */
const visit = (v) => v === null || like({ town: text, n: num, did: list(text) }, ["town", "did"])(v);
/* the days on other maps and the doctor's other towns stand beside the last one, as "day-stream", and those that came later as "late-kin": unfinished.ts */
const beside = (what, one, whole) => (v) =>
  whole(v) &&
  Object.entries(v).every(([k, x]) => !(k.startsWith(`${what}-`) || k.startsWith("late-")) || (x !== null && one(x)));
const SHAPES = {
  army: like({ lv: (v) => num(v) && v >= 1, perks: each(num), gifts: list(text), best: num, tries: num }, ["lv"]),
  /* its bridges with a railing: whoever starts the endless road over keeps them */
  bridges: like(stars, ["done"]),
  pullpin: like({ ...stars, last: text }, ["done"]),
  numtower: like({ ...stars, day: text, dayStars: num }, ["done"]),
  holdpath: like({ stars: each(num), tries: each(num), map: num, as: each(text) }, ["stars"]),
  savedog: like({ ...stars, day: like({ n: num, stars: num, run: num }, ["n", "stars", "run"]) }, ["done"]),
  saveking: like(stars, ["done"]),
  freezetown: like({ ...stars, night: num }, ["done"]),
  kingwall: like(stars, ["done"]),
  digfish: like(stars, ["done"]),
  zombies: like(
    {
      ...stars,
      today: like({ day: num, stars: num, row: num }, ["day"]),
      /* the floor of the day, left in the middle: every step so far, one sign each */
      half: like({ day: num, did: text, hint: yes }, ["day", "did"]),
    },
    ["done"],
  ),
  warm: like(stars, ["done"]),
  train: like(stars, ["done"]),
  spell: like(stars, ["done"]),
  spelltr: like(stars, ["done"]),
  spellfa: like(stars, ["done"]),
  bus: like(stars, ["done"]),
  court: like({ ...stars, look: each(num), week }, ["done"]),
  bar: like({ ...stars, best: num }, ["done"]),
  glade: beside("day", winter, like({ ...stars, best: each(num), day: clearing }, ["done"])),
  hotel: like({ ...stars, best: each(num), builds: list(text), know: list(text), long: num }, ["done"]),
  cakes: like({ ...stars, today: like({ day: num, used: num, row: num }, ["day"]) }, ["done"]),
  doctor: beside("game", visit, like({ ...stars, strange: like({ won: num, n: num }, ["n"]), game: visit }, ["done"])),
  wrong: like({ ...stars, today: like({ day: num, stars: num, row: num }, ["day"]), night: num }, ["done"]),
  fins: like(
    {
      ...stars,
      best: each(like({ n: num, run: list(num) }, ["n"])),
      today: like({ day: num, stars: num, row: num }, ["day"]),
    },
    ["done"],
  ),
  sand: like({ ...stars, best: each(num), today: like({ day: num, stars: num, row: num }, ["day"]) }, ["done"]),
  flat: like({ ...stars, left: each(text), today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  grass: like({ ...stars, left: each(text), calm: yes }, ["done"]),
  mend: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  house: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  belt: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  digger: like({ ...stars, finds: each(num), best: each(num), today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  attic: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  sheep: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  evorun: like(stars, ["done"]),
  fish: like({ ...stars, whole: each(num), pearl: each(num), today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  barber: like(stars, ["done"]),
  gears: like({ ...stars, left: each(text) }, ["done"]),
  buckets: like(stars, ["done"]),
  boss: like(
    {
      ...stars,
      today: like({ day: num, row: num, stars: num }, ["day"]),
      /* the day of the day, left in the middle: every place so far, one sign each */
      half: like({ day: num, did: text }, ["day", "did"]),
    },
    ["done"],
  ),
  judge: like(stars, ["done"]),
  rings: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  runway: like(stars, ["done"]),
  squad: like(stars, ["done"]),
  gap: like(stars, ["done"]),
  chest: like(stars, ["done"]),
  rain: like({ ...stars, today: like({ day: num, row: num }, ["day"]) }, ["done"]),
  /* now: a day that somebody left in the middle */
  longnet: like(
    {
      ...stars,
      now: (v) =>
        v === null ||
        like({ id: text, t: num, cash: num, fish: num, soup: num, own: list(text) }, [
          "id",
          "t",
          "cash",
          "fish",
          "soup",
          "own",
        ])(v),
    },
    ["done"],
  ),
  twoslide: like({ ...stars, best: each(num), wins: list(num), two: yes }, ["done"]),
  ship: like({ ...stars, left: each(text) }, ["done"]),
  picnicRun: picnic((v) => list(tower)(v) && v.length === 11),
  picnicTables: like(
    { done: each(num), best: each(num), as: each(text), at: text, runs: each(picnic(list(tower))) },
    [],
  ),
  picnicBest: num,
  lastGame: like({ game: (v) => /^[a-z-]{1,40}$/.test(v), at: text, in: text }, ["game"]),
  news: like({ note: num, games: list(text) }, []),
};
/* the sound switch belongs to the phone, not to the progress */
const SOUND = /mute$/i;
const good = (key, value) => {
  try {
    return (
      typeof value === "string" &&
      /^[a-zA-Z]{2,30}$/.test(key) &&
      !SOUND.test(key) &&
      (Object.hasOwn(SHAPES, key) ? SHAPES[key] : harmless)(JSON.parse(value))
    );
  } catch {
    return false;
  }
};

/** What is saved in here, without the sound switch. What can't be read is left out. */
export const collect = (store) => Object.fromEntries(Object.entries({ ...store }).filter(([k, v]) => good(k, v)));

const through = async (bytes, pipe) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(pipe)).arrayBuffer());

export const pack = async (saves, at = new Date()) => {
  const raw = new TextEncoder().encode(JSON.stringify({ at: at.toISOString().slice(0, 10), saves })),
    small = await through(raw, new CompressionStream("deflate"));
  return `ADTRUE1-${btoa(String.fromCharCode(...small))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "")}.`;
};

/** { at, saves }, or an error whose message is for the player. */
export const unpack = async (code) => {
  const tidy = code.replace(/\s+/g, ""),
    [, version, body, end] = tidy.match(/ADTRUE(\d+)-([\w-]*)(\.?)/) ?? [];
  if (!tidy) throw new Error(t("Paste a code first."));
  if (!version) throw new Error(t("That is not a progress code. They start with ADTRUE."));
  if (version !== "1") throw new Error(t("This code comes from a newer version. Update first, then load it."));
  if (!end) throw new Error(t("The end of the code is missing. Copy all of it, up to the dot."));
  let data;
  try {
    const small = Uint8Array.from(atob(body.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    data = JSON.parse(new TextDecoder().decode(await through(small, new DecompressionStream("deflate"))));
  } catch {
    throw new Error(t("This code is damaged. Copy it again."));
  }
  if (!plain(data?.saves) || !text(data.at) || !Object.entries(data.saves).every(([k, v]) => good(k, v)))
    throw new Error(t("There is something in this code that the games can't read. Nothing was changed."));
  return data;
};

/** Puts these saves in place of the ones that are here. All or nothing. */
export const replace = (store, saves) => {
  const before = collect(store),
    set = (all) => {
      for (const k of Object.keys(SHAPES)) store.removeItem(k);
      for (const [k, v] of Object.entries(all)) store.setItem(k, v);
    };
  try {
    set(saves);
  } catch (e) {
    set(before);
    throw e;
  }
  return before;
};

/* somebody played in two places. Results count per level, the higher one; in these it is a time or a number of trips, the lower one */
const LESS = ["glade", "digger", "fins", "twoslide"],
  later = (a, b, ...by) => {
    for (const k of by) if ((a[k] ?? 0) !== (b[k] ?? 0)) return (a[k] ?? 0) > (b[k] ?? 0) ? a : b;
    return a;
  },
  every = (a, b, pick) =>
    Object.fromEntries(
      Object.keys({ ...b, ...a }).map((k) => [
        k,
        a[k] === undefined ? b[k] : b[k] === undefined ? a[k] : pick(a[k], b[k], k),
      ]),
    ),
  more = (a, b) => (b > a ? b : a);
/** How far somebody is in what isn't over: compared one number after the other. */
const DAYS = ["dawn", "evening"],
  FAR = {
    glade: (kept) => [kept?.t],
    /* an evening is further than many looks on the first day */
    doctor: (q) => [q?.n, q?.did?.filter?.((d) => DAYS.includes(d)).length, q?.did?.length],
    court: (week) => [week?.did?.length],
  },
  equal = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  /** The same thing begun here and there. was: what both had the last time. Who didn't touch it since then gives way, also to somebody who
      took a day back. Otherwise the further one stays, and when none is further the one from here. */
  further = (key, x, y, was) => {
    if (was !== undefined && equal(x, was)) return y;
    if (was !== undefined && equal(y, was)) return x;
    const [p, q] = [x, y].map(FAR[key]),
      i = p.findIndex((v, i) => (v ?? 0) !== (q[i] ?? 0));
    return i >= 0 && (q[i] ?? 0) > (p[i] ?? 0) ? y : x;
  };
/* what is begun and not over, see unfinished.ts: where the last one stands, its name, what is kept of it beside that, and back again */
const BEGUN = {
  glade: ["day", (d) => d.map, (d) => d.kept, (map, kept) => ({ map, kept })],
  doctor: ["game", (q) => q.town, (q) => q, (_, q) => q],
};
/** What is played here stays in front, and the one from there goes beside it. The same one on both: the further one, and only once. */
const allBegun = (key, out, a, b, was) => {
  const [field, name, part, whole] = BEGUN[key],
    /* in the order in which they were played. "late-": an older version doesn't know the level, so it never comes to the front */
    late = (k) => k.startsWith("late-"),
    beside = () => Object.keys(out).filter((k) => k.startsWith(`${field}-`) || late(k)),
    /* a strange town has a number. Somebody with a higher one is through with it */
    over = (q) => q?.town === "strange" && (q.n ?? 0) < (out.strange?.n ?? 0),
    idOf = (k) => k.slice(k.indexOf("-") + 1),
    /* a town under the name of another one is damaged */
    fine = (k, v) => plain(v) && !over(v) && name(whole(idOf(k), v)) === idOf(k),
    inFront = (s) => (plain(s?.[field]) && !over(s[field]) ? s[field] : undefined),
    /* what one of them keeps of this one, in front or beside it */
    of = (s, id) => {
      const q = inFront(s),
        k = [`${field}-${id}`, `late-${id}`].find((k) => fine(k, s?.[k]));
      return q && name(q) === id ? part(q) : k && s[k];
    },
    /* brought to its end since both had the same. Only gone is not enough: the app up to 1.19 forgets a day when somebody looks at another map */
    ended = (s, id) => (s.done?.[id] ?? 0) > (was?.done?.[id] ?? 0),
    best = (id) => {
      const [x, y, old] = [a, b, was].map((s) => of(s, id));
      if (x && y) return further(key, x, y, old);
      return old && equal(x ?? y, old) && ended(x ? b : a, id) ? undefined : (x ?? y);
    },
    [front, other] = [inFront(a), inFront(b)].filter((q) => q && best(name(q)));
  for (const k of beside()) {
    const v = best(idOf(k));
    if (v) out[k] = v;
    else delete out[k];
  }
  if (other && name(other) !== name(front)) out[`${field}-${name(other)}`] = best(name(other));
  if (front) delete out[`${field}-${name(front)}`];
  const end = front ? undefined : beside().at(-1),
    last = end && late(end) ? undefined : end,
    now = front && best(name(front));
  if (field in out || last)
    out[field] = front
      ? now === part(front)
        ? front
        : whole(name(front), now)
      : last
        ? whole(idOf(last), out[last])
        : null;
  if (last) delete out[last];
};
/** Weeks at sea that are not over. What both had and one of them has brought to its end or begun anew doesn't come back from the other one.
 *  The one played last here stays at the end: that is the one the menu offers. */
const weeksLeft = (x, y, was) => {
  const still = (here, there) => Object.entries(here).filter(([id, v]) => id in there || v !== was?.[id]);
  return Object.fromEntries([...still(y, x).filter(([id]) => !(id in x)), ...still(x, y)]);
};
/** was: what both had the last time, if that is known. */
const better = (key, a, b, was) => {
  if (num(a) && num(b)) return more(a, b);
  if (!plain(a) || !plain(b) || key === "lastGame") return a;
  /* a level and what was bought on the way there belong together */
  if (key === "army") return { ...later(a, b, "lv"), best: Math.max(a.best ?? 0, b.best ?? 0) };
  if (key === "picnicRun") return later(a, b, "wave");
  const out = every(a, b, (x, y) => x ?? y);
  for (const k of Object.keys(out)) {
    const x = a[k],
      y = b[k];
    /* a newer game may mean something else by the same name */
    if (x == null || y == null || plain(x) !== plain(y) || Array.isArray(x) !== Array.isArray(y)) continue;
    if (["done", "stars", "finds", "whole", "pearl"].includes(k) && plain(x)) out[k] = every(x, y, more);
    else if (k === "best" && plain(x))
      out[k] = every(x, y, (p, q) =>
        (q.n ?? q) < (p.n ?? p) === LESS.includes(key) && (q.n ?? q) !== (p.n ?? p) ? q : p,
      );
    else if (["best", "night", "long", "note"].includes(k)) out[k] = more(x, y);
    else if (["known", "know", "games"].includes(k) && Array.isArray(x)) out[k] = [...new Set([...x, ...y])];
    /* paid with what the hotel earned: both lists together could cost more than that */
    else if (k === "builds") out[k] = y.length > x.length ? y : x;
    else if (k === "runs") out[k] = every(x, y, (p, q) => later(p, q, "wave"));
    else if (k === "left" && key === "ship") out[k] = weeksLeft(x, y, was?.left);
    else if (["tries", "as", "left"].includes(k)) out[k] = { ...y, ...x };
    else if (k === "today") out[k] = later(x, y, "day", "row", "stars");
    /* the same day left in the middle on both: the one that got further, or the one from here */
    else if (k === "half") out[k] = x.day === y.day ? (y.did.length > x.did.length ? y : x) : later(x, y, "day");
    else if (k === "strange" || (k === "day" && plain(x) && "n" in x)) out[k] = later(x, y, "n", "run", "stars");
    else if (k === "seen") out[k] = x || y;
  }
  /* Number tower: a day and its stars */
  if (typeof a.dayStars === "number" && typeof b.dayStars === "number") {
    const { day, dayStars } = a.day === b.day ? later(a, b, "dayStars") : later(a, b, "day");
    Object.assign(out, { day, dayStars });
  }
  if (Object.hasOwn(BEGUN, key)) allBegun(key, out, a, b, was);
  /* there is only one week at the court */
  if (key === "court" && plain(a.week) && plain(b.week)) out.week = further(key, a.week, b.week, was?.week);
  return out;
};
/** The same save, with the stars that an older version has thrown away, see again.js. */
const whole = (text) => {
  if (!text?.includes('"won-')) return text;
  const s = JSON.parse(text),
    done = again(s);
  return equal(done, s.done ?? {}) ? text : JSON.stringify({ ...s, done });
};
/** The best of both. Where neither is better, what is in mine. */
export const both = (mine, other, once = {}) =>
  every(mine, other, (a, b, k) =>
    whole(a === b ? a : JSON.stringify(better(k, JSON.parse(a), JSON.parse(b), once[k] && JSON.parse(once[k])))),
  );
/** Two devices that had the same once: what only one of them changed or deleted since is taken from that one. */
export const weave = (once, mine, other) => {
  const out = {};
  for (const k of Object.keys({ ...other, ...mine })) {
    const v =
      mine[k] === once[k]
        ? other[k]
        : other[k] === once[k]
          ? mine[k]
          : both({ [k]: mine[k] }, { [k]: other[k] }, once)[k];
    if (v !== undefined) out[k] = whole(v);
  }
  return out;
};

/** Two windows of one device have the same game open, and both save it. once: what this one saved before the other one did, mine: what it
    saves now, other: what the other one has saved. What is over here (a day that was in the middle) doesn't come back from the other one's
    copy of it, and the other way round. undefined: there is none. */
export const merge = (key, once, mine, other) => {
  try {
    const text = weave({ [key]: once }, { [key]: mine }, { [key]: other })[key],
      [o, a, b, out] = [once, mine, other, text].map((q) => JSON.parse(q ?? "null"));
    if (![o, a, b, out].every(plain)) return text;
    const is = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    for (const k of Object.keys(o))
      for (const [gone, still] of [
        [a, b],
        [b, a],
      ])
        if (o[k] != null && gone[k] == null && is(still[k], o[k])) {
          if (k in gone) out[k] = gone[k];
          else delete out[k];
        }
    return JSON.stringify(out);
  } catch {
    /* the other one is damaged */
    return mine;
  }
};

/** Is something won or reached in one of these saves? Having seen the ad or tried a level is not enough. */
export const begun = (saves, keys) =>
  [...keys].some((k) => {
    const s = JSON.parse(saves[k] ?? "null");
    return (
      s > 0 ||
      s?.lv > 1 ||
      s?.wave > 0 ||
      [s?.done, s?.stars, s?.runs].some((a) => plain(a) && Object.keys(a).length > 0)
    );
  });

/** In a few words. */
export const describe = (saves) => {
  const read = (k) => JSON.parse(saves[k] ?? "null"),
    sum = Object.keys(saves).reduce((n, k) => {
      const s = read(k);
      return n + Object.values(s?.done ?? (k === "holdpath" ? s.stars : {})).reduce((a, b) => a + b, 0);
    }, 0),
    lv = read("army")?.lv,
    wave = read("picnicRun")?.wave,
    best = read("picnicBest");
  return (
    [
      sum && (sum === 1 ? t("1 star") : t("{n} stars", { n: sum })),
      lv > 1 && t("level {n} in Army and gates", { n: lv }),
      wave
        ? t("wave {n} in Picnic Panic", { n: wave })
        : best
          ? t("{n} slices saved in Picnic Panic", { n: best })
          : "",
    ]
      .filter(Boolean)
      .join(t(", ")) || t("nothing yet")
  );
};
