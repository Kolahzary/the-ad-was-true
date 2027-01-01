// The village: everybody who can stand under the tree, and what can be told from looking at them.
import { t } from "../../../shared/texts.ts";
export const TRAITS = {
  hands: ["clean", "flour", "soot"],
  size: ["short", "tall"],
  shoes: ["small", "big"],
  smell: ["nothing", "fish", "cheese"],
  hat: ["no hat", "hat"],
  hair: ["dark", "red", "white"],
  voice: ["high", "deep"],
  home: ["hill", "river", "wood"],
} as const;
export type Trait = keyof typeof TRAITS;
export type Traits = Record<Trait, string>;
export interface Villager extends Traits {
  name: string;
  /** The name, and what somebody does. */
  job: string;
}
const one = (
  name: string,
  job: string,
  hands: string,
  size: string,
  shoes: string,
  smell: string,
  hat: string,
  hair: string,
  voice: string,
  home: string,
): Villager => ({ name, job, hands, size, shoes, smell, hat, hair, voice, home });
export const VILLAGE: Record<string, Villager> = {
  bruno: one(t("Bruno"), t("Bruno, the baker"), "flour", "tall", "big", "nothing", "hat", "dark", "deep", "hill"),
  mira: one(t("Mira"), t("Mira, the miller"), "flour", "short", "small", "nothing", "no hat", "red", "high", "river"),
  otto: one(t("Otto"), t("Otto, the smith"), "soot", "tall", "big", "nothing", "no hat", "dark", "deep", "wood"),
  fina: one(t("Fina"), t("Fina, who fishes"), "clean", "short", "big", "fish", "hat", "white", "high", "river"),
  zeno: one(
    t("Zeno"),
    t("Zeno, who makes cheese"),
    "clean",
    "tall",
    "small",
    "cheese",
    "no hat",
    "white",
    "deep",
    "hill",
  ),
  tilda: one(
    t("Tilda"),
    t("Tilda, the chimney sweep"),
    "soot",
    "short",
    "small",
    "nothing",
    "hat",
    "red",
    "high",
    "hill",
  ),
  pip: one(
    t("Pip"),
    t("Pip, who carries the post"),
    "clean",
    "short",
    "small",
    "nothing",
    "hat",
    "dark",
    "high",
    "wood",
  ),
  greta: one(
    t("Greta"),
    t("Greta, who bakes pies"),
    "flour",
    "short",
    "big",
    "cheese",
    "no hat",
    "white",
    "deep",
    "wood",
  ),
  hugo: one(t("Hugo"), t("Hugo, with the ferry"), "clean", "tall", "big", "fish", "no hat", "red", "deep", "river"),
  lena: one(t("Lena"), t("Lena, who paints"), "soot", "tall", "small", "nothing", "hat", "white", "high", "river"),
  you: one(t("You"), t("You, the judge"), "clean", "tall", "small", "cheese", "hat", "white", "high", "hill"),
};
export type Id = keyof typeof VILLAGE & string;
