// Simulated players, for balancing and to check made-up nights. They only do what a thumb can: one tap at a time, with a pause between.
import {
  FIRE,
  HEAT,
  SITE,
  SPEED,
  SPOTS,
  Town,
  WORK,
  chill,
  coldAt,
  hunger,
  random,
  reach,
  squeeze,
  wade,
  type Job,
  type Level,
} from "./rules";

/**
 * careful: watches the sky, rings the bell in time, burns what is needed. Decides something every 1.2 s.
 * slow: the same plan, but takes 2.8 s and sometimes misses something. Both can tap the same button up to four times in a row.
 * idle: does nothing. stoker: throws everything into the fire at once and sends two people for wood.
 * late: careful, but rings the bell only four seconds into the storm (or `lag` seconds). nobuild: careful, but never builds. alone: careful, but never opens the gate.
 * greedy: everyone out all the time, never rings the bell. random: taps anything.
 */
export type Kind = "careful" | "slow" | "idle" | "stoker" | "greedy" | "random" | "late" | "nobuild" | "alone";
export const KINDS: Kind[] = ["careful", "slow", "idle", "stoker", "greedy", "random", "late"];
const PACE: Record<Kind, number> = {
  careful: 1.2,
  slow: 2.8,
  idle: 9,
  stoker: 1.2,
  greedy: 1.2,
  random: 1.2,
  late: 1.2,
  nobuild: 1.2,
  alone: 1.2,
};

/** Heat that keeps everybody at home warm, in the cold of the next few seconds. */
const wanted = (g: Town) => {
  const t = g.time,
    cold = Math.max(coldAt(g.level, t), coldAt(g.level, t + 5)),
    up = g.people.filter((p) => p.state !== "lost"),
    away = g.home || cold > g.level.cold + 3 ? 0 : g.crew.wood + g.crew.coal;
  const beds = g.pads.filter((p) => p.kind === "house" && p.level).length * 3,
    n = Math.max(3, Math.min(SPOTS.length, up.length - Math.floor(away * 0.5) - Math.floor(beds * 0.7))),
    q = SPOTS[n - 1],
    r = Math.sqrt((q.x - FIRE.x) * (q.x - FIRE.x) + (q.y - FIRE.y) * (q.y - FIRE.y)) + 9;
  return Math.min(g.cap - 14, (r / squeeze(cold) - 32) / 1.05 + 6);
};
/** Can someone get there and back before turning blue? */
export const safe = (g: Town, j: Job) => {
  const d =
      Math.sqrt((SITE[j].x - FIRE.x) * (SITE[j].x - FIRE.x) + (SITE[j].y - FIRE.y) * (SITE[j].y - FIRE.y)) -
      Math.min(g.radius, 80),
    c = g.level.cold;
  return chill(c) * ((d * (g.stoveAt(j) ? 1.3 : 2)) / (SPEED * wade(c)) + (g.stoveAt(j) ? 0 : WORK[j])) < 0.8;
};
export const careful = (
  g: Town,
  kind: Kind,
  rnd: () => number,
  again: string,
  lag: number,
  own?: { home: boolean; coal: boolean; keep: number },
): string => {
  const slow = kind === "slow";
  if (slow && !again && rnd() < 0.12) return "";
  if (g.gate) {
    g.answer(kind !== "alone");
    return "gate";
  }
  const next = g.next,
    lead = kind === "late" ? -lag : slow ? 7 : 5,
    danger = own ? own.home : !!next && next.in < lead && next.left > 4,
    L = g.level;
  if (danger !== g.home) {
    g.bell();
    return "bell";
  }
  if (g.radius < 60 && g.fuel && g.heat < 45) {
    g.feed();
    return "feed";
  }
  if (g.heat < wanted(g) && g.fuel) {
    g.feed();
    return "feed";
  }
  const ice = g.people.find((p) => p.state === "frozen" && p.with < 0 && !g.warmAt(p));
  if (ice && !own && (g.cold < 28 || ice.warm < -0.5 || Math.abs(ice.y - FIRE.y) < 110) && g.help(ice.id))
    return "help";
  const fit = g.people.filter((p) => p.state !== "lost" && p.state !== "frozen").length,
    last = L.dawn - g.time < 22,
    out = last ? 0 : Math.max(1, fit - 1),
    coal = !L.mine || !(own ? own.coal : safe(g, "coal")) ? 0 : g.trees <= 0 ? out : Math.floor(out * 0.45),
    wood = g.trees <= 0 ? 0 : out - coal;
  if (!danger) {
    for (const [j, n] of [
      ["wood", wood],
      ["coal", coal],
    ] as [Job, number][]) {
      if (g.crew[j] < n && g.send(j, 1)) return j;
      if (g.crew[j] > n && g.send(j, -1)) return j;
    }
  }
  /* build: a roof for those the fire can't reach in the coming storm, then what makes wood cheaper; keep firewood for the storm */
  const worst = Math.max(...L.storms.filter((s) => s.at + s.len > g.time).map((s) => s.cold), L.cold),
    fits = SPOTS.filter(
      (p) =>
        Math.sqrt((p.x - FIRE.x) * (p.x - FIRE.x) + (p.y - FIRE.y) * (p.y - FIRE.y)) + 3 < reach(g.cap - 10, worst),
    ).length;
  const beds = g.pads.filter((p) => p.kind === "house" && p.level).length * 3,
    roof = g.people.filter((p) => p.state !== "lost").length > fits + beds,
    burn = next ? (1.9 * hunger(next.cold) * Math.min(next.left, next.len)) / HEAT.wood : 3,
    income = next && !g.home ? Math.max(0, next.in - 12) * (g.crew.wood * 0.08 + g.crew.coal * 0.13) : 0,
    spare = g.stock.wood + g.stock.coal * 2.3 - Math.max(2, burn - income) - (own?.keep ?? 0);
  const order = roof ? ["house", "furnace", "stove"] : ["stove", "furnace", "house"];
  if (last || kind === "nobuild") return "";
  for (const i of g.pads
    .map((_, k) => k)
    .filter((k) => g.pads[k].level < g.pads[k].max)
    .sort((a, b) => order.indexOf(g.pads[a].kind) - order.indexOf(g.pads[b].kind)))
    if (g.cost(g.pads[i]) <= Math.min(spare, g.stock.wood)) {
      g.build(i);
      return "build";
    } else if (roof) return "";
  return "";
};
/** One tap. Says which button it was; `again` is the button of the tap just before, if it was quick. */
export const turn = (g: Town, kind: Kind, rnd: () => number, again = "", lag = 4): string => {
  if (kind === "careful" || kind === "slow" || kind === "late" || kind === "nobuild" || kind === "alone")
    return careful(g, kind, rnd, again, lag);
  if (kind === "idle") return "";
  if (g.gate && kind !== "random") {
    g.answer(true);
    return "";
  }
  if (kind === "stoker") {
    if (g.crew.wood < 2) g.send("wood", 1);
    else if (g.fuel) g.feed();
    return "";
  }
  if (kind === "greedy") {
    if (g.radius < 60 && g.fuel) g.feed();
    else if (g.level.mine && g.crew.coal < g.crew.wood) g.send("coal", 1) || g.send("wood", 1);
    else if (!g.send("wood", 1) && g.fuel && g.heat < 45) g.feed();
    return "";
  }
  const n = Math.floor(rnd() * 8),
    job: Job = rnd() < 0.5 && g.level.mine ? "coal" : "wood";
  if (n < 2) g.feed();
  else if (n < 4) g.send(job, 1);
  else if (n === 4) g.send(job, -1);
  else if (n === 5) g.bell();
  else if (n === 6) g.answer(rnd() < 0.5);
  else {
    const ice = g.people.find((p) => p.state === "frozen");
    if (ice) g.help(ice.id);
    else g.build(Math.floor(rnd() * Math.max(1, g.pads.length)));
  }
  return "";
};
export const playNight = (level: Level, kind: Kind, seed = 1, watch?: (g: Town) => void, lag = 4): Town => {
  const g = new Town(level, seed),
    rnd = random(seed * 131 + 17);
  let wait = 1.5 * 60,
    last = "",
    row = 0;
  while (!g.outcome) {
    if (--wait <= 0) {
      const quick = row > 0,
        now = turn(
          g,
          kind,
          rnd,
          quick ? last : "",
          lag,
        ); /* the same button again is quick, another one takes a new look */
      if (now && (!quick || now === last) && row < 3 && now !== "bell" && now !== "gate" && now !== "build") {
        row++;
        wait = 21;
      } else {
        row = 0;
        wait = PACE[kind] * 60 * (0.7 + rnd() * 0.6);
      }
      last = now;
    }
    g.tick();
    watch?.(g);
    g.events.length = 0;
  }
  return g;
};
/** What the hand does in the fake ad, on the first night: everybody out into the storm, and nothing into the fire. */
export const silly = (g: Town, t: number) => {
  if (g.crew.wood < g.level.people && t > 9.5 + g.crew.wood * 0.7) g.send("wood", 1);
};
export { reach };
