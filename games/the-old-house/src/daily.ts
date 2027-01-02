// The case of the day: something is gone, five people say something, and only the one who did it says something wrong.
import { NAME } from "./names.ts";
import { all, left, matches, same, type Answer, type Case, type Of, type Pattern, type Who } from "./logic.ts";
const random = (seed: number) => {
  let a = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const EVERYBODY: Who[] = ["mina", "barn", "cora", "linus", "pip", "tilda"],
  /** What is gone: how it begins, and what is asked at the end. "many" is for two or more of them. */
  GONE: { gone: string; line: string; many?: boolean }[] = [
    { gone: "The biscuit tin is gone!", line: "{who} hid the biscuit tin in {how}." },
    { gone: "The silver spoon is gone!", line: "{who} hid the silver spoon in {how}." },
    { gone: "The last chocolate is gone!", line: "{who} hid the last chocolate in {how}." },
    { gone: "The crossword is gone!", line: "{who} hid the crossword in {how}." },
    { gone: "The little bell is gone!", line: "{who} hid the little bell in {how}." },
    { gone: "The good scissors are gone!", line: "{who} hid the good scissors in {how}.", many: true },
    { gone: "The jam is gone!", line: "{who} hid the jam in {how}." },
    { gone: "The remote control is gone!", line: "{who} hid the remote control in {how}." },
    { gone: "The corkscrew is gone!", line: "{who} hid the corkscrew in {how}." },
    { gone: "The birthday candles are gone!", line: "{who} hid the birthday candles in {how}.", many: true },
    { gone: "The cat's brush is gone!", line: "{who} hid the cat's brush in {how}." },
    { gone: "The tin whistle is gone!", line: "{who} hid the tin whistle in {how}." },
    { gone: "The tea strainer is gone!", line: "{who} hid the tea strainer in {how}." },
    { gone: "The chess queen is gone!", line: "{who} hid the chess queen in {how}." },
    { gone: "The big key is gone!", line: "{who} hid the big key in {how}." },
    { gone: "The honey spoon is gone!", line: "{who} hid the honey spoon in {how}." },
  ],
  PLACES: { id: string; art: string; name: string; title: string; web: string }[] = [
    {
      id: "chest",
      art: "chest0",
      name: "the toy chest",
      title: "The toy chest",
      web: "A cobweb across the lid. Nobody has opened the toy chest for weeks.",
    },
    {
      id: "hats",
      art: "hatbox",
      name: "the hat box",
      title: "The hat box",
      web: "A cobweb across the lid. Nobody has opened the hat box for weeks.",
    },
    {
      id: "tools",
      art: "toolbox",
      name: "the tool box",
      title: "The tool box",
      web: "A cobweb across the lid. Nobody has opened the tool box for weeks.",
    },
    {
      id: "umbrellas",
      art: "stand",
      name: "the umbrella stand",
      title: "The umbrella stand",
      web: "A cobweb from stick to stick. Nobody has touched the umbrella stand for weeks.",
    },
    {
      id: "pot",
      art: "pot",
      name: "the flower pot",
      title: "The flower pot",
      web: "A cobweb from leaf to leaf. Nobody has touched the flower pot for weeks.",
    },
    {
      id: "bag",
      art: "bag",
      name: "the knitting bag",
      title: "The knitting bag",
      web: "A cobweb between the needles. Nobody has touched the knitting bag for weeks.",
    },
  ],
  HIGH: Who[] = ["barn", "cora", "linus"],
  GLASSES: Who[] = ["mina", "linus", "tilda"],
  HATS: Who[] = ["barn", "cora", "pip"],
  /** Something that lies about and speaks about who it was. */
  SIGNS: { art: string; name: string; look: string; why: string; fits: Who[] }[] = [
    {
      art: "shelf",
      name: "The high shelf",
      look: "It was up there, and nobody needed a chair for it. So it was somebody tall.",
      why: "It was on the high shelf, and nobody needed a chair. So it was somebody tall.",
      fits: HIGH,
    },
    {
      art: "cloth",
      name: "A little cloth",
      look: "A cloth for cleaning glasses. Whoever did it has lost it here, so it was somebody with glasses.",
      why: "Whoever did it has lost a cloth for cleaning glasses. So it was somebody with glasses.",
      fits: GLASSES,
    },
    {
      art: "swing",
      name: "The lamp",
      look: "It's still swinging. Somebody has knocked against it with a hat on.",
      why: "Somebody knocked against the lamp with a hat on. So it was somebody with a hat.",
      fits: HATS,
    },
    {
      art: "hole",
      name: "The little door",
      look: "Whoever did it went through here, without bending down. So it was somebody small.",
      why: "Whoever did it went through the little door without bending down. So it was somebody small.",
      fits: ["mina", "pip", "tilda"],
    },
  ],
  AFTER = [
    "“It was only a joke,” says {name}. “And a very good hiding place, admit it.”",
    "“I only wanted to see whether somebody notices,” says {name}. Everybody has noticed.",
    "“I was keeping it safe,” says {name}. “Very safe.”",
    "“Oh well,” says {name}, and goes red up to the ears. Then there's tea for everybody.",
    "“I'd have brought it back,” says {name}. “Probably by Easter.”",
  ];
const cache = new Map<number, Case>();
/** The same case for everybody on that day. */
export const daily = (day: number): Case => {
  const old = cache.get(day);
  if (old) return old;
  for (let n = 0; n < 60000; n++) {
    const c = invent(day, random(day * 4001 + n));
    if (c) {
      cache.set(day, c);
      return c;
    }
  }
  throw new Error("no case for day " + day);
};
const invent = (day: number, r: () => number): Case | null => {
  const pick = <T>(l: T[]) => l[Math.floor(r() * l.length)],
    mix = <T>(l: readonly T[]) => {
      const q = l.slice();
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    },
    /* four people, and five at the weekend */
    many = ((((day + 4) % 7) + 7) % 7) % 6 ? 4 : 5,
    people = mix(EVERYBODY).slice(0, many),
    places = mix(PLACES).slice(0, 4),
    gone = GONE[((day % GONE.length) + GONE.length) % GONE.length],
    other = (l: string[], ...not: string[]) => l.filter((x) => !not.includes(x)),
    P = places.map((p) => p.id),
    nameOf = (id: string) => places.find((p) => p.id === id)!.name,
    more = gone.many,
    answer: Answer = { who: pick(people), how: pick(P) };
  /* what is lying about: one place that it isn't, one thing about who it was */
  const web = pick(other(P, answer.how)),
    sign = pick(SIGNS.filter((s) => s.fits.includes(answer.who as Who)));
  const says = people.map((p): { text: string; of?: Of; no: Pattern[] } => {
    const rest = other(people, p) as Who[],
      [a, b] = mix(rest),
      [x, y] = mix(P);
    switch (Math.floor(r() * 8)) {
      case 0:
        return { text: "It wasn't {a}.", of: { a: NAME[a] }, no: [{ who: [a] }] };
      case 1:
        return { text: "It was {a} or {b}.", of: { a: NAME[a], b: NAME[b] }, no: [{ who: other(people, a, b) }] };
      case 2:
        return { text: more ? "They're in {x}." : "It's in {x}.", of: { x: nameOf(x) }, no: [{ how: other(P, x) }] };
      case 3:
        return { text: more ? "They're not in {x}." : "It's not in {x}.", of: { x: nameOf(x) }, no: [{ how: [x] }] };
      case 4:
        return {
          text: more ? "They're in {x} or in {y}." : "It's in {x} or in {y}.",
          of: { x: nameOf(x), y: nameOf(y) },
          no: [{ how: other(P, x, y) }],
        };
      case 5:
        return {
          text: more ? "It wasn't me, and they're not in {x}." : "It wasn't me, and it's not in {x}.",
          of: { x: nameOf(x) },
          no: [{ who: [p] }, { how: [x] }],
        };
      case 6:
        return { text: "{a} is telling the truth.", of: { a: NAME[a] }, no: [{ who: [a] }] };
      default:
        return r() < 0.5
          ? { text: "It was somebody with glasses.", no: [{ who: other(people, ...GLASSES) }] }
          : { text: "It was somebody with a hat.", no: [{ who: other(people, ...HATS) }] };
    }
  });
  if (new Set(says.map((s) => JSON.stringify([s.text, s.of]))).size < many) return null;
  /* only the one who did it says something wrong */
  if (people.some((p, i) => matches(says[i].no, answer) !== (p === answer.who))) return null;
  const c: Case = {
    id: "today",
    room: "store",
    title: "The case of the day",
    intro:
      many === 4
        ? "{gone} One of these four did it. That one says something wrong, and all the others tell the truth."
        : "{gone} One of these five did it. That one says something wrong, and all the others tell the truth.",
    line: gone.line,
    gaps: [
      { id: "who", options: people.map((id) => ({ id, name: NAME[id] })) },
      { id: "how", options: places.map((p) => ({ id: p.id, name: p.name })) },
    ],
    answer,
    things: [
      ...places.map((p, i) => ({
        id: p.id,
        art: p.art,
        name: p.title,
        x: 48 + i * 88,
        y: { chest0: 114, hatbox: 119, toolbox: 125, stand: 115, pot: 119, bag: 118 }[p.art]!,
        ...(p.id === web
          ? { look: p.web, no: [{ how: [p.id] }], why: p.web }
          : { look: "It could be in there. But rummaging about isn't allowed, only thinking." }),
      })),
      {
        id: "sign",
        art: sign.art,
        name: sign.name,
        x: sign.art === "cloth" || sign.art === "hole" ? (many === 4 ? 92 : 74) : 180,
        y: { cloth: 262, hole: 206, shelf: 46, swing: 36 }[sign.art]!,
        look: sign.look,
        no: [{ who: other(people, ...sign.fits) }],
        why: sign.why,
      },
    ],
    people: people.map((who, i) => ({ who, x: many === 4 ? 48 + i * 88 : 38 + i * 71, says: [says[i]] })),
    asks: {},
    end: [AFTER[Math.floor(r() * AFTER.length)]],
    of: { name: NAME[answer.who as Who], gone: gone.gone },
    one: true,
  };
  if (!c.things[c.things.length - 1].no![0].who.length) return null;
  const k = all(c),
    l = left(c, k);
  if (l.length !== 1 || !same(l[0], answer)) return null;
  /* nearly every word and every sign counts */
  let spare = 0;
  for (const q of [...k]) {
    if (c.things.some((t) => t.id === q && !t.no)) continue;
    k.delete(q);
    if (left(c, k).length < 2) spare++;
    k.add(q);
  }
  /* and one word more than needed with four people, two with five */
  return spare > many - 3 ? null : c;
};
