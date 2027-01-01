// What the house says: what a tool would do in a room, and how it went wrong.
import { wayOf, type Plan, type State, type Tool, type Why } from "./rules.ts";

export const NAMES: Record<Tool, string> = {
  bucket: "Bucket",
  wrench: "Wrench",
  blanket: "Blanket",
  hammer: "Hammer",
  pliers: "Pliers",
  bone: "Bone",
};
/** Both things a tool can do. */
export const CAN: Record<Tool, string> = {
  bucket: "The bucket takes up one lot of water, or pours it out again. As often as you like.",
  wrench: "The wrench closes a broken pipe for good, or opens a drain in the floor. Once.",
  blanket: "The blanket smothers a fire of any size without smoke, or closes a hole in the floor. Once.",
  hammer: "The hammer lets smoke out through a window, or knocks a hole into a floor. Once.",
  pliers: "The pliers cut a cable, or open a pipe so that water comes. Once.",
  bone: "The dog runs to the bone, wherever it is, and there he pulls out the plug. Once.",
};
export const PIANO =
  "The piano falls one floor with every hand where there is a hole. It puts out fires without smoke, flattens plugs, and wakes cats and dogs.";
export const SNOW = "Smoke or fire under the roof melts the snow up there, once: one lot of water.";
/** What would happen if the tool were used here. */
export const would = (p: Plan, s: State, tool: number, r: number): string => {
  const way = wayOf(p, s, tool, r),
    f = s.fire[r];
  if (!way) return wouldNot(p, s, tool, r);
  switch (way) {
    case "scoop":
      return s.water[r] > 1 ? "Take up a bucket of water. Some stays." : "Take up the water here.";
    case "pour":
      /* a fire takes all of the water, so nothing of it comes to the cable */
      return f > 2
        ? "A big fire: one bucket only makes it smaller."
        : f
          ? s.live[r] === "hot"
            ? "Put the fire out. But this cable will spark again."
            : s.live[r]
              ? "Put the fire out. There will be smoke, and the cable stays."
              : "Put the fire out. There will be smoke."
          : s.live[r]
            ? "Water on a cable? Rather not."
            : "Pour the water out here.";
    case "close":
      return "Close the pipe for good.";
    case "drain":
      return "Open the drain. All water here runs away.";
    case "smother":
      return "Smother the fire, without any smoke.";
    case "cover":
      return s.piano === r
        ? "Cover the hole. Then the piano stays up here."
        : "Cover the hole. Nothing gets through any more.";
    case "window":
      return "Break the window, and the smoke goes out.";
    case "hole":
      return s.piano === r ? "Knock a hole into this floor. The piano falls down." : "Knock a hole into this floor.";
    case "cable":
      return "Cut the cable.";
    case "pipe":
      return "Open the pipe. From now on it pours.";
    case "bone":
      return s.live[r]
        ? "The dog comes here and pulls out the plug."
        : r === p.baby
          ? "The dog, next to the baby?"
          : "The dog comes here.";
  }
};
const wouldNot = (p: Plan, s: State, tool: number, r: number): string => {
  switch (p.tools[tool].kind) {
    case "bucket":
      return "The bucket is empty, and here is no water.";
    case "wrench":
      return "Nothing to turn here.";
    case "blanket":
      return "No fire here, and no hole.";
    case "hammer":
      return !s.hole[r]
        ? "Nothing to hit here."
        : p.window[r]
          ? "There is a hole already, and no smoke at the window."
          : "There is a hole already, and this room has no window.";
    case "pliers":
      return "Nothing to cut here.";
    case "bone":
      return s.fire[r] ? "The dog doesn't run into a fire." : "The dog is here already.";
  }
};
export const LOST: Record<Why, [string, string]> = {
  burnt: ["Burnt out", "That was a room. The butler says it was too dark in there anyway."],
  flood: ["A swimming pool", "Four lots of water in one room. The duck is happy. Nobody else is."],
  zap: ["Zzzap!", "Water and a cable. The butler has never had so much hair."],
  smokebaby: ["Waaah!", "Smoke in the baby's room. Now everybody in the street is awake."],
  wetbaby: ["Waaah!", "The baby got a bath. The baby had not asked for a bath."],
  firebaby: ["Waaah!", "Fire at the baby's cot! The butler carried it out in time, but this house is lost."],
  dogbaby: ["Waaah!", "The dog has licked the baby's face. It was lovely. It was also loud."],
  pianobaby: ["Waaah!", "The piano has landed next to the cot. All eighty-eight keys at once."],
  catbaby: ["Waaah!", "The cat landed in the cot. Both are screaming."],
};
