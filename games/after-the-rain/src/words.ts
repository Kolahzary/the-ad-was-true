// What the neighbours say. Names come as they are, without an ending: other languages would need another one for every sentence.
import { t } from "../../../shared/texts.ts";
import type { Clue, Look, Moved, Name, Street, Thing, Who } from "./rules.ts";

export const nameOf = (w: Name): string =>
  ({
    "?": t("somebody"),
    baker: t("the baker"),
    sailor: t("the sailor"),
    granny: t("Grandma"),
    painter: t("the painter"),
    gardener: t("the gardener"),
    doctor: t("the doctor"),
    fiddler: t("the fiddler"),
    smith: t("the blacksmith"),
  })[w];
export const big = (x: string) => {
  /* an i in Turkish has its own capital */
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang || "en";
  return x.charAt(0).toLocaleUpperCase(lang) + x.slice(1);
};
const colourOf = (l: Look): string | undefined =>
  ({ red: t("red"), blue: t("blue"), green: t("green"), yellow: t("yellow") })[l as string];
const mine = (x: Thing, not: boolean) =>
  ({
    cat: () => (not ? t("I have no cat.") : t("I have a cat.")),
    flowers: () => (not ? t("There are no flowers at my window.") : t("There are flowers at my window.")),
    lamp: () => (not ? t("There is no lamp at my door.") : t("There is a lamp at my door.")),
    umbrella: () => (not ? t("There is no umbrella at my door.") : t("My umbrella is at the door.")),
  })[x]();
const near = (x: Thing, not: boolean) =>
  ({
    cat: () => (not ? t("There is no cat next door to me.") : t("There is a cat next door to me.")),
    flowers: () => (not ? t("There are no flowers next door to me.") : t("There are flowers next door to me.")),
    lamp: () => (not ? t("There is no lamp next door to me.") : t("There is a lamp next door to me.")),
    umbrella: () => (not ? t("There is no umbrella next door to me.") : t("There is an umbrella next door to me.")),
  })[x]();
const theirs = (x: Thing, not: boolean, who: string) =>
  ({
    cat: () => (not ? t("{who} has no cat.", { who }) : t("{who} has a cat.", { who })),
    flowers: () =>
      not ? t("{who} has no flowers at the window.", { who }) : t("{who} has flowers at the window.", { who }),
    lamp: () => (not ? t("{who} has no lamp at the door.", { who }) : t("{who} has a lamp at the door.", { who })),
    umbrella: () =>
      not ? t("{who} has no umbrella at the door.", { who }) : t("{who} has an umbrella at the door.", { who }),
  })[x]();
/** The bare sentence. `wrap` may put something around a name. */
export const sentence = (c: Clue, wrap: (name: string, w: Name) => string = (n) => n): string => {
  const not = !!c.not,
    names: Name[] = [],
    /* a place for every name first, so that one at the beginning gets its capital. No figures: Persian has its own */
    put = (w: Name) => "\u0001" + "ab"[names.push(w) - 1],
    text = (() => {
      switch (c.k) {
        case "look":
        case "near":
        case "theirs": {
          const colour = colourOf(c.look);
          if (!colour)
            return c.k === "look"
              ? mine(c.look as Thing, not)
              : c.k === "near"
                ? near(c.look as Thing, not)
                : theirs(c.look as Thing, not, put(c.of));
          if (c.k === "look")
            return not ? t("My door is not {colour}.", { colour }) : t("My door is {colour}.", { colour });
          if (c.k === "near")
            return not
              ? t("There is no {colour} door next to mine.", { colour })
              : t("There is a {colour} door next to mine.", { colour });
          const who = put(c.of);
          return not
            ? t("{who} has no {colour} door.", { who, colour })
            : t("{who} has a {colour} door.", { who, colour });
        }
        case "next": {
          const who = put(c.to);
          return not ? t("{who} does not live next door to me.", { who }) : t("{who} lives next door to me.", { who });
        }
        case "empty":
          return not ? t("There is no empty home next door to me.") : t("Next door to me nobody lives.");
        case "end":
          return not ? t("I don't live at either end.") : t("I live at one end.");
        case "left":
        case "right": {
          const who = put(c.of);
          return (c.k === "left") !== not
            ? t("I live further left than {who}.", { who })
            : t("I live further right than {who}.", { who });
        }
        case "between":
          return not
            ? t("I don't live right between {a} and {b}.", { a: put(c.a), b: put(c.b) })
            : t("I live right between {a} and {b}.", { a: put(c.a), b: put(c.b) });
        case "apart": {
          const who = put(c.of);
          return not
            ? t("There is not exactly one home between me and {who}.", { who })
            : t("Exactly one home is between me and {who}.", { who });
        }
        case "same": {
          const who = put(c.as);
          return not
            ? t("{who} has another door colour than me.", { who })
            : t("{who} has the same door colour as me.", { who });
        }
        case "up":
          return not ? t("I live downstairs.") : t("I live upstairs.");
        case "down":
          return not ? t("I live upstairs.") : t("I live downstairs.");
        case "above": {
          const who = put(c.of);
          return not ? t("I don't live right above {who}.", { who }) : t("I live right above {who}.", { who });
        }
        case "below": {
          const who = put(c.of);
          return not ? t("I don't live right below {who}.", { who }) : t("I live right below {who}.", { who });
        }
        case "floor": {
          const who = put(c.of);
          return not
            ? t("{who} lives on the other floor.", { who })
            : t("{who} lives on the same floor as me.", { who });
        }
      }
    })();
  return big(text).replace(/\u0001([ab])/g, (_, i, at) => {
    const w = names["ab".indexOf(i)];
    return wrap(at ? nameOf(w) : big(nameOf(w)), w);
  });
};
export const movedText = (m: Moved, wrap: (name: string, w: Who) => string = (n) => n): string =>
  "round" in m
    ? t("Yesterday everybody moved one door to the right, and from the last door to the first.")
    : big(t("{a} and {b} swapped homes yesterday.", { a: "\u0001a", b: "\u0001b" })).replace(
        /\u0001([ab])/g,
        (_, i, at) => {
          const w = m.swap["ab".indexOf(i)];
          return wrap(at ? nameOf(w) : big(nameOf(w)), w);
        },
      );
/** Who jokes today, if it is a home that makes jokers. */
const allOf = (x: Look): string => {
  const colour = colourOf(x);
  return colour
    ? t("Today everybody behind a {colour} door says the opposite of the truth.", { colour })
    : {
        cat: () => t("Today everybody with a cat says the opposite of the truth."),
        flowers: () => t("Today everybody with flowers at the window says the opposite of the truth."),
        lamp: () => t("Today everybody with a lamp at the door says the opposite of the truth."),
        umbrella: () => t("Today everybody with an umbrella at the door says the opposite of the truth."),
      }[x as Thing]();
};
export const jokerText = (s: Street, wrap: (name: string, w: Who) => string = (n) => n): string =>
  typeof s.joker === "object"
    ? allOf(s.joker.at)
    : s.joker === "one"
      ? t("One of them is the joker and always says the opposite of the truth. Who is it?")
      : s.joker
        ? big(t("{who} is the joker today and always says the opposite of the truth.", { who: "\u0001" })).replace(
            /\u0001/g,
            (_, at) => wrap(at ? nameOf(s.joker as Who) : big(nameOf(s.joker as Who)), s.joker as Who),
          )
        : "";
