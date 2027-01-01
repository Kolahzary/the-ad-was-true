// The tracks of the four chapters, and the one of the day.
import { HANDS } from "./hands.ts";
import { TOOLS, type Kind, type Part, type Piece, type Rival, type Tool, type Track } from "./rules.ts";

/** "road 20 river 14 [pick: cliff 6 road 20 / river 26] ice 8", and "road 12 <pick" is a road with a stall at its end */
export const way = (s: string): Piece[] => {
  const out: Piece[] = [],
    parts = (q: string): Part[] => {
      const w = q.trim().split(/\s+/),
        l: Part[] = [];
      for (let i = 0; i < w.length; i += 2) {
        l.push({ k: w[i] as Kind, n: +w[i + 1] });
        if (w[i + 2]?.[0] === "<") l[l.length - 1].stall = w[i++ + 2].slice(1) as Tool;
      }
      return l;
    };
  for (const m of s.matchAll(/\[(\w+):([^/\]]+)\/([^\]]+)\]|([^[\]]+)/g))
    if (m[1]) out.push({ tool: m[1] as Tool, other: parts(m[2]), main: parts(m[3]) });
    else if (m[4].trim()) out.push(...parts(m[4]));
  return out;
};
/** The others: what each of them always takes along, and their hands: seconds from the edge, piece after piece. */
export const WHO: Record<string, { name: string; loves: Tool; late: number[] }> = {
  otto: { name: "Otto", loves: "shoes", late: [0.1, 0.5, 0, 0.7, 0.2] },
  wilma: { name: "Wilma", loves: "umbrella", late: [0.2, -0.3, 0.4, 0.1] },
  frog: { name: "Quentin", loves: "fins", late: [0, 0.5, 0.2, 0.3, 0.6] },
  pim: { name: "Pim", loves: "tray", late: [0.6, -0.4, 0, 0.9, 0.1] },
  greta: { name: "Greta", loves: "pick", late: [0.1, 0, 0.3, -0.3] },
  count: { name: "The Count", loves: "umbrella", late: [-0.2, 0.2, -0.2, 0.3] },
};
const rival = (who: string, id: string): Rival => {
  const w = WHO[who],
    [bag, shift] = HANDS[`${id} ${who}`] ?? [`${w.loves}`, 0.4];
  return { name: w.name, bag: bag.split(" ") as Tool[], late: w.late.map((q) => Math.round((q + shift) * 100) / 100) };
};
const T = (id: string, { name }: { name: string }, s: string, who: string, more: Partial<Track> = {}): Track => ({
  id,
  name,
  pieces: way(s),
  rivals: who.split(" ").map((w) => rival(w, id)),
  ...more,
});
export const chapters: { title: string; blurb: string; levels: Track[] }[] = [
  {
    title: "The village race",
    blurb: "Road, river, hill. Change on the stripes, just before the edge.",
    levels: [
      T("a1", { name: "Over the brook" }, "road 36 river 22 road 31 river 34 road 22", "otto wilma", {
        bag: ["shoes", "fins"],
        text: "The river comes. Tap the fins when you are on the stripes.",
      }),
      T(
        "a2",
        { name: "Something to hold on to" },
        "road 25 gap 20 road 20 river 22 gap 22 road 28 gap 17 road 17",
        "otto frog",
        {
          bag: ["shoes", "fins", "umbrella"],
          text: "Where the road ends, open the umbrella.",
        },
      ),
      T(
        "a3",
        { name: "Grandmother's tray" },
        "road 22 down 36 river 20 road 20 down 42 road 14 gap 20 down 34 road 14",
        "wilma frog",
        {
          bag: ["shoes", "umbrella", "tray"],
          text: "A tray slides down a hill better than any shoe. In the river the umbrella is a boat.",
        },
      ),
      T(
        "a4",
        { name: "The weather turns" },
        "road 22 wind 36 river 22 mud 20 road 20 wind 34 down 28 river 20 road 17",
        "otto pim",
        {
          bag: ["shoes", "fins", "umbrella"],
          text: "Flags mean wind from behind. Fins don't sink into the mud.",
        },
      ),
      T(
        "a5",
        { name: "Your own bag" },
        "road 28 river 28 gap 20 road 25 mud 20 river 22 road 22 gap 20 road 17",
        "wilma pim",
        {
          shelf: ["shoes", "fins", "umbrella", "tray"],
          text: "Look at the track first, then pack three things.",
        },
      ),
      T(
        "a6",
        { name: "Once around the village" },
        "road 20 down 31 river 25 wind 28 road 17 gap 20 mud 17 down 34 river 28 road 22",
        "otto frog",
        {
          shelf: ["shoes", "fins", "umbrella", "tray"],
        },
      ),
    ],
  },
  {
    title: "The mountain",
    blurb: "Cliffs and ice. For those there is a pick, and three things fit into the bag.",
    levels: [
      T(
        "b1",
        { name: "Up the wall" },
        "road 25 cliff 11 ice 28 road 20 cliff 10 down 36 road 20 cliff 8 road 17",
        "otto greta",
        {
          bag: ["shoes", "pick", "tray"],
          text: "The pick climbs, and it holds on the ice.",
        },
      ),
      T(
        "b2",
        { name: "Thin air" },
        "road 20 cliff 12 gap 25 ice 22 cliff 7 down 31 road 20 gap 20 road 17",
        "wilma greta",
        {
          shelf: [...TOOLS],
        },
      ),
      T(
        "b3",
        { name: "Meltwater" },
        "road 20 ice 25 river 28 cliff 10 ice 22 river 25 road 20 mud 17 road 17",
        "greta frog",
        {
          shelf: [...TOOLS],
        },
      ),
      T(
        "b4",
        { name: "The long slide" },
        "cliff 10 down 48 ice 25 road 17 cliff 8 down 42 ice 22 river 20 road 17",
        "pim wilma",
        { shelf: [...TOOLS] },
      ),
      T(
        "b5",
        { name: "Puddles" },
        "road 20 river 6 road 11 river 6 road 11 ice 6 road 11 mud 6 road 12 cliff 7 road 15 river 6 road 18",
        "otto greta",
        {
          shelf: [...TOOLS],
          text: "Even a small puddle is worth a change, if you are quick on the stripes.",
        },
      ),
      T(
        "b6",
        { name: "Over the pass" },
        "road 17 cliff 11 wind 34 ice 22 cliff 8 gap 22 down 42 river 22 mud 14 road 20",
        "greta count",
        { shelf: [...TOOLS] },
      ),
    ],
  },
  {
    title: "Two ways",
    blurb: "A sign shows a thing. Whoever holds it at the sign goes the other way.",
    levels: [
      T(
        "c1",
        { name: "The bridge" },
        "road 28 [pick: cliff 6 road 31 / river 35] road 22 cliff 7 road 17 [pick: cliff 6 road 28 / river 34] road 20",
        "wilma frog",
        {
          shelf: ["shoes", "fins", "pick", "umbrella"],
          text: "Swim, or climb to the bridge? Hold the pick at the sign, and you climb.",
        },
      ),
      T(
        "c2",
        { name: "Warm air" },
        "road 22 [umbrella: lift 8 gap 36 / cliff 7 road 22 cliff 7] ice 20 road 20 [umbrella: lift 7 wind 31 / mud 31] road 20",
        "greta pim",
        {
          shelf: [...TOOLS],
          text: "Above the chimney the warm air lifts an umbrella.",
        },
      ),
      T(
        "c3",
        { name: "The old canal" },
        "road 20 [fins: river 36 / cliff 6 road 20 cliff 6] road 20 down 25 [fins: river 34 / mud 17 road 20] ice 17 road 20",
        "otto greta",
        { shelf: [...TOOLS] },
      ),
      T(
        "c4",
        { name: "The laundry chute" },
        "road 20 cliff 7 [tray: down 39 / road 20 river 17] ice 20 wind 25 [tray: down 36 / road 14 gap 20] road 22",
        "frog count",
        { shelf: [...TOOLS] },
      ),
      T(
        "c5",
        { name: "Three signs" },
        "road 20 [pick: cliff 6 ice 28 / mud 31] river 20 [umbrella: lift 7 gap 28 / cliff 7 road 22] road 17 [fins: river 31 / road 14 mud 17] road 20",
        "wilma otto",
        {
          shelf: [...TOOLS],
        },
      ),
      T(
        "c6",
        { name: "Shortcut" },
        "ice 22 [tray: down 48 / cliff 6 down 28 river 17] road 20 mud 14 [pick: cliff 7 road 31 / river 20 road 14] gap 22 road 20",
        "greta count",
        { shelf: [...TOOLS] },
      ),
    ],
  },
  {
    title: "The big tour",
    blurb: "Everything at once, and nobody makes silly mistakes any more.",
    levels: [
      T(
        "d1",
        { name: "Coast and cliff" },
        "wind 31 river 25 cliff 10 gap 25 mud 17 road 20 [umbrella: lift 7 gap 31 / river 34] down 34 river 20 road 20",
        "frog count",
        { shelf: [...TOOLS] },
      ),
      T(
        "d2",
        { name: "Winter tour" },
        "ice 28 cliff 8 down 36 ice 25 river 17 [pick: cliff 7 ice 28 / gap 17 road 17] cliff 7 down 34 ice 20 road 17",
        "greta pim",
        { shelf: [...TOOLS] },
      ),
      T(
        "d3",
        { name: "Rain tour" },
        "mud 22 river 25 road 17 mud 17 [fins: river 36 / road 20 cliff 7] wind 25 mud 14 river 22 gap 20 road 20",
        "count frog",
        { shelf: [...TOOLS] },
      ),
      T(
        "d4",
        { name: "Storm tour" },
        "wind 28 gap 20 wind 20 cliff 7 [umbrella: lift 8 wind 36 / ice 34] river 17 down 28 wind 25 mud 14 gap 20 road 17",
        "wilma count",
        { shelf: [...TOOLS] },
      ),
      T(
        "d5",
        { name: "A thousand puddles" },
        "road 15 river 8 ice 9 mud 8 road 11 gap 9 river 10 cliff 5 ice 10 down 15 mud 9 river 9 road 11 gap 10 ice 10 road 15",
        "greta otto",
        { shelf: [...TOOLS] },
      ),
      T(
        "d6",
        { name: "The last race" },
        "road 20 river 25 cliff 8 [umbrella: lift 7 gap 34 / ice 31] down 36 mud 17 [pick: cliff 7 wind 34 / river 36] ice 22 gap 22 road 25",
        "count greta",
        { shelf: [...TOOLS] },
      ),
    ],
  },
  {
    title: "Swap stalls",
    blurb:
      "At a stall you leave what is in your hand, and get what hangs there. If you have one already, you run past.",
    levels: [
      T(
        "e1",
        { name: "The first stall" },
        "road 22 down 38 road 18 <pick cliff 12 road 20 gap 20 cliff 11 road 18",
        "otto wilma",
        {
          bag: ["shoes", "umbrella", "tray"],
          text: "What you hold at the stall stays there, and you get the pick. What don't you need any more?",
        },
      ),
      T(
        "e2",
        { name: "Water later" },
        "road 18 cliff 10 ice 24 cliff 8 road 16 <fins river 28 mud 18 road 16 river 26 road 18",
        "greta frog",
        {
          shelf: [...TOOLS],
          text: "The stall has fins. Do you need any before that?",
        },
      ),
      T(
        "e3",
        { name: "Something to pay with" },
        "river 26 mud 16 road 16 <tray down 40 ice 20 road 14 <umbrella gap 22 wind 28 gap 20 road 16",
        "pim frog",
        {
          shelf: [...TOOLS],
          text: "Two stalls. What will you leave there?",
        },
      ),
      T(
        "e4",
        { name: "Up and away" },
        "road 18 river 28 mud 16 road 14 <umbrella road 12 [umbrella: lift 7 gap 34 / cliff 8 road 26] ice 22 cliff 8 road 18",
        "frog otto",
        {
          shelf: [...TOOLS],
        },
      ),
      T(
        "e5",
        { name: "A bad bargain" },
        "river 24 cliff 9 gap 22 road 14 <tray river 26 cliff 8 gap 20 down 26 road 17",
        "count greta",
        {
          shelf: [...TOOLS],
          text: "Everything is still needed here. What can you do without?",
        },
      ),
      T(
        "e6",
        { name: "The pawnshop" },
        "down 34 road 14 <fins river 26 mud 16 road 14 <tray down 38 ice 24 road 18",
        "otto pim",
        {
          shelf: [...TOOLS],
          fits: 2,
          text: "A small bag today: only two things fit.",
        },
      ),
    ],
  },
  {
    title: "The long way round",
    blurb: "Small bags, stolen shoes, and signs that nobody should follow.",
    levels: [
      T(
        "f1",
        { name: "Who took the shoes?" },
        "road 24 river 22 road 20 cliff 8 road 20 gap 20 road 18 down 30 road 20",
        "wilma pim",
        {
          shelf: TOOLS.slice(1),
          text: "The shoes are gone. What else is good on a road?",
        },
      ),
      T(
        "f2",
        { name: "Mountain or sea" },
        "road 20 [pick: cliff 9 ice 26 gap 18 ice 24 wind 24 / river 30 mud 24 river 32 road 18] road 20",
        "greta frog",
        {
          shelf: [...TOOLS],
          text: "One sign, and two very long ways. Pack for one of them.",
        },
      ),
      T(
        "f3",
        { name: "Three stalls" },
        "cliff 5 road 14 <umbrella gap 22 wind 22 road 14 <tray down 36 ice 18 road 14 <pick cliff 9 road 18",
        "greta otto",
        {
          shelf: [...TOOLS],
          fits: 2,
          text: "Two things fit, and there are three stalls.",
        },
      ),
      T(
        "f4",
        { name: "Not this time" },
        "road 18 [umbrella: lift 7 wind 34 / mud 34] river 22 wind 28 [umbrella: lift 7 mud 12 road 14 / road 28] cliff 8 down 30 road 16",
        "count wilma",
        {
          shelf: [...TOOLS],
          text: "Not every sign shows a good way. Look where it leads.",
        },
      ),
      T(
        "f5",
        { name: "Puddles and stalls" },
        "road 14 river 8 mud 8 road 11 <tray down 14 ice 9 road 10 <pick cliff 6 road 12 gap 9 cliff 5 ice 9 river 9 road 14",
        "otto frog",
        {
          shelf: [...TOOLS],
        },
      ),
      T(
        "f6",
        { name: "Around the world" },
        "road 18 river 24 road 12 <pick road 12 [pick: cliff 8 ice 24 gap 18 wind 28 / river 26 mud 22 road 26] road 14 <tray down 40 ice 20 cliff 7 gap 18 road 22",
        "count greta",
        {
          shelf: [...TOOLS],
        },
      ),
    ],
  },
];
export const tracks = chapters.flatMap((c) => c.levels);
