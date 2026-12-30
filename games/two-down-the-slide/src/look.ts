// The colours of the places, and what stands around in them.
import type { Plan } from "./slide";
export interface Look {
  /** From the top of the sky down to the horizon. */
  sky: [string, string, string];
  water: string;
  /** The two stripes of the slide, its rim and its outside. */
  slide: [string, string];
  rim: string;
  shell: string;
  pole: string;
  light: number;
}
export const LOOKS: Record<Plan["place"], Look> = {
  garden: {
    sky: ["#38a4f5", "#8ed8ff", "#e9fbe0"],
    water: "#35b6d8",
    slide: ["#ffe27a", "#ffd54f"],
    rim: "#ff7a59",
    shell: "#e8a93a",
    pole: "#fff3d6",
    light: 1,
  },
  sea: {
    sky: ["#1f7fe0", "#6fc8ff", "#ffeec9"],
    water: "#1c8fc9",
    slide: ["#ff9db0", "#ff8aa1"],
    rim: "#ffffff",
    shell: "#d95f7c",
    pole: "#ffffff",
    light: 1,
  },
  ice: {
    sky: ["#7fb6ea", "#c4e3fb", "#f7fcff"],
    water: "#4d86bd",
    slide: ["#dff4ff", "#c5e8fb"],
    rim: "#4aa3df",
    shell: "#8cc4e8",
    pole: "#8fb4d4",
    light: 1.05,
  },
  night: {
    sky: ["#0b1036", "#27276b", "#7a4a8f"],
    water: "#141b4d",
    slide: ["#6f6bd0", "#5f5bbd"],
    rim: "#ffb54a",
    shell: "#3b3787",
    pole: "#4a4796",
    light: 0.75,
  },
  candy: {
    sky: ["#ff8fc0", "#ffc4d8", "#fff0d2"],
    water: "#ff9ac2",
    slide: ["#c9f5df", "#aeeccd"],
    rim: "#a86ad8",
    shell: "#6cc7a0",
    pole: "#ffffff",
    light: 1,
  },
};
/** Ilse sits in the orange ring, Otto in the blue one, and the computer in the grey one. */
export const NAMES = ["Ilse", "Otto", "Computer"],
  RINGS = ["#ff8a1f", "#2f8bff", "#8d95ad"];
