// A simulated player for the nights with small fires, for the tests: careful, and also looks after people out in the snow.
// Knows what a good look at the screen tells: how warm somebody is, how far they still have to go, and what the sky brings.
import {
  BURN,
  EMBERS,
  FIRE,
  GATE,
  GLOW,
  LOGS,
  SPEED,
  Town,
  chill,
  coldAt,
  random,
  squeeze,
  wade,
  type P,
  type Person,
} from "./rules";
import { careful, safe } from "./players";

/** scout: decides something every 1.2 s. tired: every 2.8 s. nofire: a scout who never lights a small fire. nohelp: one who never fetches anybody. ringer: one who rings before every storm. */
export type Scout = "scout" | "tired" | "nofire" | "nohelp" | "ringer";
const far = (a: P, b: P) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

/** How warm the helper is when both are back at the big fire; below zero: they don't make it. */
export const fetching = (g: Town, who: Person) => {
  const d = Math.max(0, far(who, FIRE) - 50),
    rest = g.people.filter((p) => p.state === "rest" && !p.coming && p.warm > 0.4);
  if (!rest.length) return -1;
  let w = Math.max(...rest.map((p) => p.warm)),
    left = who.warm + 1,
    t = g.time,
    gone = 0;
  for (const [way, k] of [
    [d, 1.1],
    [d, 0.85],
  ] as [number, number][]) {
    for (let x = 0; x < way; t += 0.2) {
      const c = coldAt(g.level, t),
        at = way === d && k === 1.1 ? x + 50 : d + 50 - x;
      x += SPEED * wade(c) * k * 0.2;
      if (at > g.radius) w -= chill(c) * 0.2;
      if (k === 1.1) left -= (0.2 / 18) * (c / 20);
      gone++;
    }
    if (left <= 0.03) return -1;
  }
  return gone > 400 ? -1 : w;
};
/** Is a trip for wood still a good idea in this cold? */
const trip = (g: Town) => {
  let w = 1;
  const d = far({ x: 76, y: 132 }, FIRE),
    lit = g.fires.some((f) => far(f, { x: 76, y: 132 }) < 60);
  let t = g.time;
  for (let x = d - Math.min(g.radius, 150); x > 0; t += 0.2) {
    const c = coldAt(g.level, t);
    x -= SPEED * wade(c) * 0.2;
    w -= chill(c) * 0.2;
  }
  if (!lit) w -= 5 * chill(coldAt(g.level, t));
  else w = Math.max(w, 0.7);
  for (let x = d - Math.min(g.radius, 150); x > 0; t += 0.2) {
    const c = coldAt(g.level, t);
    x -= SPEED * wade(c) * 0.92 * 0.2;
    w -= chill(c) * 0.2;
  }
  return w > 0.06;
};
export const look = (g: Town, kind: Scout, rnd: () => number, again: string): string => {
  const slow = kind === "tired",
    fires = kind !== "nofire";
  if (slow && !again && rnd() < 0.12) return "";
  const spare = g.stock.wood >= LOGS;
  if (g.gate) {
    /* a light at the gate before it opens, if it is too cold to walk in */
    const i = g.fires.findIndex((f) => far(f, GATE) < 50);
    if (fires && i >= 0 && g.cold > 26 && g.fires[i].left < 5 && g.gate.left > 2) {
      if (g.light(i)) return "light";
    }
    g.answer(true);
    return "gate";
  }
  /* whoever walks here: a light in front of them, just in time */
  if (fires && spare)
    for (const p of g.people) {
      if (p.state === "lost" || p.state === "frozen" || !(p.coming || p.state === "back")) continue;
      if (g.arrives(p) > 0.06) continue;
      for (let i = 0; i < g.fires.length; i++) {
        const f = g.fires[i];
        if (f.left > EMBERS) continue;
        const was = f.left;
        f.left += BURN;
        const w = g.arrives(p),
          near = far(f, p) < GLOW * squeeze(g.cold) + SPEED * (slow ? 3.5 : 2.2);
        f.left = was;
        const helps = w > 0.06 || (near && far(f, FIRE) < far(p, FIRE) + 20 && p.warm < 0.75);
        if (helps && near && g.light(i)) return "light";
      }
    }
  /* whoever lies in the snow */
  if (kind !== "nohelp" || fires)
    for (const p of g.people) {
      if (p.state !== "frozen" || p.with >= 0 || g.warmAt(p)) continue;
      if (kind !== "nohelp" && g.radius > 60 && fetching(g, p) > 0.08 && g.help(p.id)) return "help";
      if (!fires || !spare) continue;
      const i = g.fires.findIndex((f) => f.left <= 0 && far(f, p) < GLOW * squeeze(g.cold));
      if (i >= 0 && g.light(i)) return "light";
    }
  /* whoever works in a cold that is too much without a small fire */
  if (fires && spare && !g.home)
    for (const p of g.people)
      if ((p.state === "out" || p.state === "work") && p.warm < 0.72 && g.cold >= 22) {
        const i = g.fires.findIndex((f) => f.left < 2 && far(f, p) < GLOW * squeeze(g.cold) + 14);
        if (i >= 0 && g.light(i)) return "light";
      }
  if (g.radius < 62 && g.fuel && g.people.some((p) => p.state === "frozen" || p.coming) && g.feed()) return "feed";
  const next = g.next,
    lead = slow ? 7 : 5,
    soon = !!next && next.in < lead && next.left > 4 && (kind === "ringer" || next.len >= 10),
    home = soon || (!g.level.storms.length && !trip(g));
  /* logs for the small fires that will be needed: who comes on foot in the next minute, and one by the work */
  const t = g.time,
    keep =
      !fires || !g.fires.length
        ? 0
        : LOGS * (1 + 2 * (g.level.walkers ?? []).filter((q) => q.at > t && q.at < t + 60).length),
    coal = safe(g, "coal") || (fires && g.fires.some((f) => far(f, { x: 332, y: 104 }) < 60));
  return careful(g, slow ? "slow" : "careful", rnd, again, 4, { home, coal, keep });
};
export const scoutNight = (g: Town, kind: Scout, seed = 1, watch?: (g: Town) => void) => {
  const rnd = random(seed * 131 + 17),
    pace = kind === "tired" ? 2.8 : 1.2;
  let wait = 1.5 * 60,
    last = "",
    row = 0;
  while (!g.outcome) {
    if (--wait <= 0) {
      const quick = row > 0,
        now = look(g, kind, rnd, quick ? last : "");
      if (now && (!quick || now === last) && row < 3 && ["feed", "wood", "coal"].includes(now)) {
        row++;
        wait = 21;
      } else {
        row = 0;
        wait = pace * 60 * (0.7 + rnd() * 0.6);
      }
      last = now;
    }
    g.tick();
    watch?.(g);
    g.events.length = 0;
  }
  return g;
};
