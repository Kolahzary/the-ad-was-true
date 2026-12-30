// One picture: a room, who stands in it, and what is held up. Used for the game, the ad and the small pictures in the menu.
import type { G } from "./brush.ts";
import { back, dog, person } from "./people.ts";
import type { Look } from "./people.ts";
import { board, place, seat, thing } from "./places.ts";
import "./folk.ts";
import "./lands.ts";
import type { Colour, Mood, Place, Who } from "./week.ts";
export interface Actor {
  who: Who;
  mood: Mood;
}
export interface Picture {
  place: Place;
  cast: Actor[];
  /** Who speaks now, and how far the mouth is open. */
  says: Who;
  talk: number;
  show: string;
  /** Seconds since the last line began. */
  since: number;
  /** You from behind, and how deep you are bowing. */
  back: boolean;
  bow: number;
  coat: Colour | "";
  sash: Colour;
  look: Look;
  dog?: boolean;
  seat?: boolean;
}
export const WIDE = 360;
const SPOTS: Record<number, number[]> = { 1: [180], 2: [98, 262], 3: [70, 180, 290] };
/** Everything but the wall. 0,0 is the middle of the lower edge. */
export const actors = (g: G, p: Picture, t: number, calm = false) => {
  const n = p.cast.length,
    pop = calm ? 0 : Math.max(0, 1 - p.since * 5),
    beside = p.show && n === 1;
  if (p.seat) seat(g, 268, 0);
  if (p.show && n !== 1) {
    g.save();
    g.translate(180, n ? -64 : -140);
    const k = (n ? 0.62 : 1.24) * (1 - pop * 0.12);
    g.scale(k, k);
    if (!n) thing(g, p.show, t);
    g.restore();
  }
  const order = p.cast.map((a, i) => ({ a, i })).sort((x, y) => +(x.a.who === p.says) - +(y.a.who === p.says));
  for (const { a, i } of order) {
    let x = beside ? 100 : SPOTS[n][i];
    if (p.back && n === 1) x = 214;
    const mine = a.who === p.says,
      k = (n > 2 ? 0.84 : n > 1 ? 0.94 : 1.04) * (mine || n < 2 ? 1 : 0.94);
    person(g, a.who, x, 8 - (mine ? pop * 9 : 0), k, {
      mood: a.mood,
      t: t + i * 1.7,
      talk: mine ? p.talk : 0,
      sash: p.sash,
      coat: p.coat,
      look: p.look,
    });
  }
  board(g, p.place, t);
  if (p.show && n) {
    g.save();
    const k = (n === 1 ? 0.92 : 0.6) * (1 - pop * 0.12);
    g.translate(n === 1 ? 268 : 180, n === 1 ? -112 : -60);
    g.scale(k, k);
    thing(g, p.show, t);
    g.restore();
  }
  if (p.dog) dog(g, 178, -2, t, true);
  if (p.back) back(g, 72, 8, p.bow, { mood: "calm", t, talk: 0, coat: p.coat, look: p.look });
};
export const scenery = place;
