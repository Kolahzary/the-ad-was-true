// The Turkish story: he was only going to drop in on his aunt. Ten scenes from her fifth glass of tea back to his own sofa,
// and ten more to the sea.
import { shore } from "./shore.ts";
import { trip } from "./trip.ts";
import { visit } from "./visit.ts";
import { way } from "./way.ts";
export const chapters = [visit, way, trip, shore];
export const levels = chapters.flatMap((c) => c.levels);
