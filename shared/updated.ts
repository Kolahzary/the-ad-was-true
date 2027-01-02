// "Updated" on the tile of a level that plays differently since somebody did it. A win remembers what the level was like, and the badge goes
// when they win it again. tools/faces.mjs says what a level is like, and the build puts that here.
import { feelWin } from "./day.ts";
import { waiting } from "./more.js";
import { t } from "./texts.ts";
declare const FACES: { now: Record<string, string>; changed: string[]; order: string[]; sets: number[] } | null;
/* no build, as in the tests of the rules: no badges */
const faces = typeof FACES === "undefined" ? null : FACES;
/** The part of a save that this needs. Hold the path calls its wins `stars`. */
interface Wins {
  done?: Record<string, number>;
  stars?: Record<string, number>;
  /** What a level was like when it was won last. Wins from before version 1.15 have nothing here. */
  as?: Record<string, string>;
}

/** Call it with every win, before the save is stored. */
export const markWon = (save: object, id: string | number) => {
  const s = save as Wins;
  feelWin();
  if (faces?.now[id]) s.as = { ...s.as, [id]: faces.now[id] };
};
export const updated = (save: object, id: string | number): boolean => {
  const { done, stars, as } = save as Wins;
  if (!faces?.now[id] || !(done ?? stars)?.[id]) return false;
  const was = as?.[id];
  return was ? was !== faces.now[id] : faces.changed.includes(`${id}`);
};

/** Above the stars, for somebody who had finished the game before it got more. Call it when the list has been drawn: each game has its own
 *  word for its levels, so the sentence is the game's. */
export const tellMore = (save: object, say: (n: number) => string) => {
  const { done, stars } = save as Wins,
    n = faces ? waiting(done ?? stars, faces.order, faces.sets) : 0;
  if (n) document.getElementById("total")!.insertAdjacentHTML("afterbegin", `<span class="more">${say(n)}</span><br>`);
};

const STYLE = `.updated{position:absolute;z-index:2;top:-12px;left:50%;transform:translateX(-50%);border-radius:9px;background:#2438b8;color:#fff;
  padding:0 6px;font:800 12px/18px "Baloo 2",Nunito,system-ui,sans-serif;letter-spacing:0;text-transform:none;text-shadow:none;white-space:nowrap;
  pointer-events:none}
  summary>.updated{position:static;transform:none}
  p.updated-key{width:fit-content;border-radius:9px;background:#2438b8;color:#fff;padding:1px 10px;margin:12px auto;text-align:center;
  text-shadow:none;font:600 13px/20px "Baloo 2",Nunito,system-ui,sans-serif}`;
const chip = (text: string) => {
  const e = document.createElement("mark");
  e.className = "updated";
  e.textContent = text;
  return e;
};
/** Puts the badges on a list that has just been drawn, and says above it what they mean. `idOf`: the level of a button, "" for none. */
export const tellUpdated = (
  save: object,
  list: HTMLElement,
  idOf: (b: HTMLButtonElement, i: number) => string | number = (b) => b.dataset.id ?? "",
) => {
  const hit = [...list.querySelectorAll("button")].filter((b, i) => updated(save, idOf(b, i)));
  list.toggleAttribute("data-updated", !!hit.length);
  /* a page with two such lists says it once, above the first one that has a badge */
  document.querySelector(".updated-key")?.remove();
  const top = document.querySelector("[data-updated]");
  if (!top) return;
  if (!document.getElementById("updated-style")) {
    const s = document.createElement("style");
    s.id = "updated-style";
    s.textContent = STYLE;
    document.head.append(s);
  }
  for (const b of hit) {
    if (getComputedStyle(b).position === "static") b.style.position = "relative";
    b.append(chip(t("Updated")));
    const said = b.getAttribute("aria-label");
    if (said) b.setAttribute("aria-label", t("{what}, updated", { what: said }));
  }
  /* a chapter that is folded says how many it has */
  for (const d of list.querySelectorAll("details")) {
    const n = hit.filter((b) => d.contains(b)).length;
    if (n) d.querySelector("h2")?.after(chip(t("{n} updated", { n })));
  }
  const key = document.createElement("p");
  key.className = "updated-key";
  key.textContent = t("Updated: changed since you did it. Your win stays.");
  top.before(key);
};
