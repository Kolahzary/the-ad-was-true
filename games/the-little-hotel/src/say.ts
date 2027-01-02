// What the porter hears about each guest, in whole sentences: other languages put the words in another order.
import type { Who } from "./rules.ts";

/** A guest stands at the desk, and there is a choice. */
export const ASKS: Record<Who, string> = {
  tourist: "The traveller takes any room.",
  hurry: "The one in a hurry takes any room.",
  quiet: "Mr. Linden wants no noise next door.",
  music: "The trumpet player will be loud next door.",
  family: "The baby will be loud next door.",
  granny: "Granny can't climb stairs.",
  star: "The film star wants the view from the top.",
  couple: "The two in love want no noise next door.",
};
/** The same when no room is right. */
export const WAKES: Record<Who, string> = {
  ...ASKS,
  tourist: "The traveller would wake somebody.",
  hurry: "The one in a hurry would wake somebody.",
  music: "The trumpet player would wake somebody.",
  family: "The baby would wake somebody.",
};
