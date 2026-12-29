// The people of the house: who they are, and what they say when they have nothing to say.
import type { Who } from "./logic.ts";
export const NAME: Record<Who, string> = {
  mina: "Grandma Mina",
  barn: "Barnaby",
  cora: "Coralie",
  linus: "Linus",
  pip: "Pip",
  tilda: "Tilda",
  anton: "Anton",
};
export const ABOUT: Record<Who, string> = {
  mina: "It's her house. She thinks she has begun to forget things.",
  barn: "Mina's son. Cooks, sings and is very tall.",
  cora: "Barnaby's wife. Plays the piano, and everything else too.",
  linus: "Mina's nephew. Collects clocks and loses pencils.",
  pip: "Nine years old, and always where nobody looks.",
  tilda: "Mina's best friend. Knits, and hears more than she says.",
  anton: "Mina's brother. Was away for sixty years, and climbs better than he talks.",
};
/** Everybody the house can draw. */
const DRAWN = new Set<string>([...Object.keys(NAME), "cat"]);
/** Who gets a picture on the card with the answers. One picture alone would point at somebody, so then nobody has one. */
export const faces = (options: { id: string }[]) => {
  const l = options.filter((o) => DRAWN.has(o.id)).map((o) => o.id);
  return new Set(l.length > 1 ? l : []);
};
/** When somebody has nothing to say about a thing. */
export const NOTHING: Record<Who, string[]> = {
  mina: ["I don't remember anything about that. That's just it.", "Oh, is that ours? How nice."],
  barn: ["Can you eat it? No? Then I don't know it.", "Not my department. Ask me about soup."],
  cora: ["Darling, I'm an artist. I don't look at such things.", "No idea. But what a lovely colour!"],
  linus: ["Interesting. But I can't tell you anything about it.", "Hm. Hm! No."],
  pip: ["Wasn't me. This time.", "Can I have it?"],
  tilda: ["I haven't got my good glasses on, dear.", "Don't ask me. I'm counting stitches."],
  anton: ["Hm.", "I haven't seen anything. And if I had, I'd only have whistled."],
};
