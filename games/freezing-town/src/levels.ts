// The nights, three chapters of four, then made-up ones for ever. The numbers were set with the simulated players: `node test.mjs table`.
import { random, type Level, type Storm } from "./rules";
import { playNight } from "./players";
const s = (at: number, len: number, cold: number): Storm => ({ at, len, cold });

export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  { title: "First snow", blurb: "Feed the fire, fetch wood, and be home before the storm.", levels: [
    { id: "first-night", name: "First night", people: 4, need: 2, stars: [4, 3], wood: 6, heat: 34, cold: 10, storms: [s(18, 14, 26), s(52, 14, 28)], dawn: 72, fresh: ["feed", "crew", "bell"] },
    { id: "read-the-sky", name: "Read the sky", people: 5, need: 4, stars: [5, 4], crew: 2, wood: 5, heat: 40, cold: 12, storms: [s(28, 16, 30), s(66, 18, 32)], dawn: 90, fresh: ["sky"], tip: "Get enough wood before the first storm." },
    { id: "frozen-stiff", name: "Frozen stiff", people: 6, need: 5, stars: [6, 5], crew: 3, wood: 5, heat: 38, cold: 15, storms: [s(24, 14, 32), s(56, 20, 34)], dawn: 86, fresh: ["help"], tip: "Tap anyone who freezes. Someone will fetch them." },
    { id: "knock-knock", name: "Knock, knock", people: 5, need: 6, stars: [8, 7], crew: 3, wood: 6, heat: 40, cold: 13, storms: [s(34, 20, 34), s(78, 24, 36)], dawn: 108, guests: [{ at: 12, n: 1, warm: 0.55 }, { at: 58, n: 2, warm: 0.5 }], fresh: ["gate"], tip: "More hands, but also more people to keep warm." },
  ] },
  { title: "Dig in", blurb: "Wood can burn, or it can be built with.", levels: [
    { id: "four-walls", name: "Four walls", people: 8, need: 6, stars: [8, 7], crew: 4, wood: 12, heat: 42, cold: 14, storms: [s(42, 18, 34), s(92, 22, 38)], dawn: 120, houses: 3, fresh: ["house"], tip: "Build before the storm, not in it." },
    { id: "black-gold", name: "Black gold", people: 8, need: 6, stars: [8, 7], crew: 4, wood: 7, coal: 2, heat: 40, cold: 13, storms: [s(40, 22, 36), s(92, 26, 41)], dawn: 126, mine: true, houses: 2, fresh: ["coal"], tip: "The mine is a long way out. Start early." },
    { id: "warm-hands", name: "Warm hands", people: 8, need: 6, stars: [8, 7], crew: 4, wood: 8, coal: 2, heat: 42, cold: 19, storms: [s(42, 24, 40), s(94, 28, 43)], dawn: 130, mine: true, houses: 2, stoves: true, fresh: ["stove"], tip: "It is colder tonight, even without a storm." },
    { id: "bigger-fire", name: "Bigger fire", people: 9, need: 7, stars: [11, 10], crew: 4, wood: 10, coal: 2, heat: 44, cold: 16, storms: [s(42, 22, 39), s(94, 30, 43)], dawn: 132, mine: true, houses: 2, stoves: true, bigger: 2, guests: [{ at: 66, n: 2, warm: 0.5 }], fresh: ["furnace"] },
  ] },
  { title: "Deep winter", blurb: "Everything you learned, and less time for it.", levels: [
    { id: "last-trees", name: "Last trees", people: 9, need: 7, stars: [9, 8], crew: 4, wood: 10, coal: 2, heat: 44, cold: 16, storms: [s(38, 20, 40), s(80, 22, 42), s(124, 26, 43)], dawn: 156, mine: true, houses: 3, stoves: true, bigger: 1, trees: 30, fresh: ["trees"], tip: "Thirty loads of wood. Then only coal." },
    { id: "the-long-one", name: "The long one", people: 10, need: 8, stars: [10, 9], crew: 4, wood: 12, coal: 3, heat: 46, cold: 15, storms: [s(56, 54, 41)], dawn: 124, mine: true, houses: 3, stoves: true, bigger: 1, tip: "One storm. It lasts almost a minute." },
    { id: "full-house", name: "Full house", people: 7, need: 9, stars: [14, 12], crew: 4, wood: 10, coal: 2, heat: 44, cold: 17, storms: [s(46, 22, 40), s(98, 28, 42)], dawn: 136, mine: true, houses: 4, stoves: true, bigger: 2, guests: [{ at: 10, n: 2, warm: 0.5 }, { at: 30, n: 2, warm: 0.45 }, { at: 70, n: 3, warm: 0.4 }], tip: "Three groups are on their way. Seven people must see the sun." },
    { id: "the-big-one", name: "The big one", people: 9, need: 8, stars: [13, 11], crew: 4, wood: 16, coal: 4, heat: 46, cold: 17, storms: [s(42, 18, 38), s(84, 20, 41), s(130, 26, 43)], dawn: 164, mine: true, houses: 4, stoves: true, bigger: 2, guests: [{ at: 20, n: 2, warm: 0.45 }, { at: 102, n: 2, warm: 0.4 }], tip: "This is the storm from the ads." },
  ] },
];
export const levels = chapters.flatMap((c) => c.levels);

const NAMES = ["Black ice", "White wall", "Howling dark", "Bitter wind", "No moon", "Broken thermometer", "Knee-deep", "Thin smoke", "Blue noses", "Icicle night", "Lost mittens", "Creaking roofs"];
const draft = (n: number, ease: number): Level => {
  const r = random(n * 7919 + 101), hard = Math.min(1, (n - 1) / 24), many = r() < 0.5 ? 2 : 3, storms: Storm[] = []; let t = 34 + Math.floor(r() * 10);
  const cold = Math.round(14 + hard * 5 + r() * 3); for (let i = 0; i < many; i++) { const len = Math.round((16 + r() * 10 + hard * 6 + (many === 2 ? 6 : -3)) * ease); storms.push(s(t, len, Math.round(cold + (17 + r() * 5 + hard * 4 + i * 2) * ease))); t += len + 16 + Math.floor(r() * (many === 2 ? 16 : 8)); }
  const people = 6 + Math.floor(r() * 4), guests: NonNullable<Level["guests"]> = []; if (r() < 0.75) guests.push({ at: 10 + Math.floor(r() * 14), n: 1 + Math.floor(r() * 2), warm: 0.5 }); if (r() < 0.6) guests.push({ at: storms[0].at + storms[0].len + 4, n: 1 + Math.floor(r() * 3), warm: 0.45 });
  const all = people + guests.reduce((a, g) => a + g.n, 0), few = r() < 0.3;
  return { id: `night-${n}`, name: NAMES[(n * 5 + 2) % NAMES.length], people, crew: 4, need: people - 2 + (hard > 0.5 ? 1 : 0), stars: [all, all - 1 - (all > 9 ? 1 : 0)], wood: Math.round(10 + (1 - ease) * 20), coal: 3, heat: 46, cold, storms, dawn: storms[many - 1].at + storms[many - 1].len + 10, guests, mine: true, houses: 2 + Math.floor(r() * 3), stoves: true, bigger: 1 + Math.floor(r() * 2), trees: few ? 24 + Math.floor(r() * 8) : undefined, tip: few ? "Not many trees left out there." : undefined };
};
/** Can it be won? Both the careful and the slow simulated player have to win it every time, with someone to spare. */
const fair = (l: Level) => (["careful", "slow"] as const).every((k) => [1, 2, 3, 4].every((seed) => { const o = playNight(l, k, seed).outcome!; return o.won && o.saved > l.need; }));
/** Made-up night n, from 1. The simulated players play it first: if one loses, the storms get weaker until nobody does. */
export const night = (n: number): Level => { let l = draft(n, 1.04); for (let ease = 0.96; ease > 0.3 && !fair(l); ease -= 0.08) l = draft(n, ease); return l; };
