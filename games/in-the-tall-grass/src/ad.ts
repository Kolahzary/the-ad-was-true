// The fake ad before the first night. Its joke is the end: the boy walks past the one in the grass, and is caught.
import type { Night } from "./rules.ts";

export const AD: Night = {
  id: "ad",
  name: "",
  rows: ["##.#...", "#..,,.#", "...,,..", ".#.....", "....#..", ",,....#", ",,.#...", "#......", "##...##"],
  you: [3, 8],
  with: [],
  strange: [{ kind: "shade", at: [5, 0] }],
};
/** Where he goes, as in the game: 0 up, 1 right, 2 down, 3 left. */
export const AD_STEPS = [0, 3, 0, 0, 1, 1, 1, 0, 0];
