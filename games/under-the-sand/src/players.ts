// Players for the tests: how a person would go about it.
import * as R from "./rules.ts";
type W = R.World;
export type Way = "good" | "once" | "alone";
/** What is there to do for each job, in seconds of plain work. */
const waiting = (w: W): Record<R.Job, number> => {
  const o = { dig: 0, chop: 0, carry: 0, saw: 0, build: 0 },
    d = R.flood(w, R.cellAt(w, w.you.x, w.you.y));
  w.sand.forEach((s, c) => {
    if (s > 0 && R.sides(w, c).some((k) => d[k] >= 0)) o.dig += s;
  });
  const open = w.places.filter((p) => !p.done && R.known(w, p) && d[p.spot] >= 0);
  o.chop = Math.max(0, R.wants(w, "log")) + Math.max(0, R.wants(w, "stone")) * 1.3;
  for (const l of w.piles.values()) o.carry += (l.log + l.plank + l.stone) * 1.2;
  if (w.saw) {
    o.carry += open.length ? w.saw.plank * 1.2 : 0;
    o.saw = open.length ? w.saw.log * 1.5 : 0;
  }
  for (const p of open) if (p.site.what !== "gate") o.build += (p.has.plank + p.has.stone - p.fixed) * 1.1;
  return o;
};
/** Who stands on which plate now: the letter of the gate, and the name. Nobody else stands. */
export type Guard = (w: W) => Record<string, string>;
/** Somebody who has the least to do, and that one stays. "first": whoever was found first. */
export const guard = (way: "least" | "first" = "least"): Guard => {
  const on: Record<string, string> = {};
  return (w) => {
    const up = w.men.filter((m) => m.state === "up"),
      o = waiting(w);
    for (const p of w.places) {
      const id = p.site.id;
      if (p.site.what !== "gate" || p.done) delete on[id];
      else if (!on[id] && R.known(w, p)) {
        const l = up.filter((m) => !Object.values(on).includes(m.folk.name)),
          worth = (m: R.Man) => (m.folk.good === "sniff" ? 0.5 : o[m.folk.good]);
        if (way === "least") l.sort((a, b) => worth(a) - worth(b));
        if (l.length) on[id] = l[0].folk.name;
      }
    }
    return on;
  };
};
/** Who stands best on which plate in the third part. Where nobody is named, it goes best without. */
export const BEST: Record<string, Record<string, string>> = {
  m23: { G: "Nuri" },
  m24: { G: "Biscuit" },
  m25: {},
  m26: { G: "Pavel" },
  m27: { G: "Pavel", H: "Sam" },
  m28: {},
  m29: { G: "Bruno", H: "Tariq" },
  m30: { G: "Edda" },
  m31: { G: "Sam" },
  m32: { G: "Mina", H: "Hana" },
};
const place = (w: W, on: Record<string, string>) => {
  for (const p of w.places)
    if (p.site.what === "gate" && !p.done && R.known(w, p))
      R.post(w, w.men.find((m) => m.folk.name === on[p.site.id])?.id ?? null, p.site.id);
};
export const player = (way: Way, who?: Guard) => {
  let next = 0,
    goal: number[] = [],
    think = 0,
    hold = "",
    want: [number, number] | null = null;
  return (w: W): [number, number] => {
    /* who does what */
    if (who) place(w, who(w));
    const free = w.men.filter((m) => m.state === "up" && m.folk.good !== "sniff" && m.job !== "stand");
    if (way !== "alone") for (const m of free) if (!m.job) R.give(w, m.id, m.folk.good as R.Job);
    /* a rock: as many as it needs, whoever is nearest, and afterwards everybody goes back to work */
    const rock = w.places.find((p) => p.site.folk && !p.done && R.known(w, p) && free.length + 1 >= p.site.folk),
      hammers = free.filter((m) => m.job === "build").length;
    let push = !!rock && hammers + 1 >= rock.site.folk!;
    if (rock && way === "good" && !push) {
      const [x, y] = R.mid(w, rock.spot);
      free
        .filter((m) => m.job !== "build")
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
        .slice(0, rock.site.folk! - 1 - hammers)
        .forEach((m) => R.give(w, m.id, "build"));
      push = true;
    }
    if (rock && push) w.first = rock.site.id;
    if (way === "good" && w.t > next && !(rock && push)) {
      next = w.t + 2.5;
      const o = waiting(w);
      /* whoever stands around goes where most is waiting */
      for (const m of free) {
        if (m.goal && (m.busy || m.path.length)) continue;
        if (o[m.job as R.Job] > 1.5) continue;
        const own = m.folk.good as R.Job,
          best =
            o[own] > 1
              ? own
              : R.JOBS.reduce((a, j) =>
                  o[j] / (1 + free.filter((q) => q !== m && q.job === j).length) >
                  o[a] / (1 + free.filter((q) => q !== m && q.job === a).length)
                    ? j
                    : a,
                );
        if (o[best] > 1 && best !== m.job) {
          R.give(w, m.id, best);
          break;
        }
      }
    }
    /* the own legs */
    const y = w.you,
      at = R.cellAt(w, y.x, y.y);
    think -= R.DT;
    if (think <= 0 || !goal.length) {
      think = 0.5;
      const d = R.flood(w, at);
      let best = 0;
      const offer = (c: number, v: number, near = false) => {
        let k = c;
        if (near)
          k = R.around(w, c).reduce((a, q) => (d[q] >= 0 && R.walkable(w, q) && (a < 0 || d[q] < d[a]) ? q : a), -1);
        if (k < 0 || d[k] < 0 || !R.walkable(w, k)) return;
        const s = v / (3 + d[k]);
        if (s > best) {
          best = s;
          goal = [...R.wayTo(w, d, k), ...(near ? [c] : [])];
          want = R.mid(w, near ? c : k);
        }
      };
      goal = [];
      want = null;
      const has = (j: R.Job) => free.filter((m) => m.job === j).length,
        open = w.places.filter((p) => !p.done && R.known(w, p)),
        l = y.load,
        full = R.sum(l) >= R.CAP,
        lack = open.reduce((a, p) => a + R.lacks(p, "plank"), 0);
      /* who should stand on a plate is behind a shut gate: stand there yourself until they are here */
      for (const p of w.places) {
        const id = p.site.id,
          m = p.site.what === "gate" && !p.done ? R.onPost(w, id) : undefined;
        if (m && !p.open && R.flood(w, R.cellAt(w, m.x, m.y))[p.spot] < 0) hold ||= id;
        else if (hold === id && (!m || R.cellAt(w, m.x, m.y) === p.spot)) hold = "";
        if (hold === id) offer(p.spot, 999);
      }
      if (rock && push) offer(rock.front.find((c) => d[c] >= 0) ?? rock.spot, 60);
      for (const p of open) {
        const n = Math.min(l.plank, R.lacks(p, "plank")) + Math.min(l.stone, R.lacks(p, "stone"));
        if (n) offer(p.spot, n * 4);
        if (p.site.what !== "gate" && p.has.plank + p.has.stone > p.fixed && d[p.spot] >= 0)
          offer(p.spot, (p.has.plank + p.has.stone - p.fixed) * (has("build") ? 1 : 3) + 3);
      }
      if (w.saw && R.sawKnown(w)) {
        const s = R.sawSpots(w);
        if (l.log) offer(s.work[0], l.log * (full ? 5 : 2));
        if (w.saw.plank && lack > l.plank && !full)
          offer(s.planks[1], Math.min(w.saw.plank, 8) * (has("carry") ? 2 : 3));
        if (w.saw.log && lack && !has("saw")) offer(s.work[0], Math.min(8, w.saw.log) * 2 + 2);
      }
      if (!full) {
        for (const [c, p] of w.piles)
          if (c !== y.left && (p.stone || (lack && R.sawKnown(w))))
            offer(c, R.sum(p) * (has("carry") ? 1 : 2), !R.walkable(w, c));
        const nl = R.wants(w, "log"),
          ns = R.wants(w, "stone");
        for (const b of w.blocks)
          if (b.left && !w.sand[b.c] && (b.what === "log" ? nl : ns) > 0)
            offer(b.c, (Math.min(b.left, 5) + 2) * (has("chop") ? 0.8 : 2), true);
      }
      /* what is under the sand? */
      w.sand.forEach((q, c) => {
        if (q > 0 && q <= R.THIN) offer(c, 5, !R.walkable(w, c));
        else if (q > R.THIN) offer(c, has("dig") ? 1.5 : 3, true);
      });
      /* the hands are full of something that nobody can use now */
      if (
        full &&
        (!want || R.wants(w, "stone") > 0) &&
        !(l.plank && open.some((p) => R.lacks(p, "plank"))) &&
        !(l.stone && open.some((p) => R.lacks(p, "stone"))) &&
        !(l.log && w.saw && R.sawKnown(w) && d[R.sawSpots(w).work[0]] >= 0)
      )
        R.putDown(w);
    }
    if (!want) return [0, 0];
    while (goal.length > 1 && Math.hypot(...R.mid(w, goal[0]).map((v, i) => v - (i ? y.y : y.x))) < 0.25) goal.shift();
    const [x, z] = goal.length ? R.mid(w, goal[0]) : want,
      l = Math.hypot(x - y.x, z - y.y);
    if (l < 0.12) return [0, 0];
    return [(x - y.x) / Math.max(l, 0.25), (z - y.y) / Math.max(l, 0.25)];
  };
};
export const play = (c: R.Chart, way: Way, max = 999, who?: Guard) => {
  const w = R.begin({ ...c, time: max }),
    p = player(way, who);
  while (!w.over) {
    R.step(w, ...p(w));
    w.events.length = 0;
  }
  return w;
};
/** Somebody who thinks: tries in the head what every change would bring. */
export const clever = (c: R.Chart, max = 999, look = 35) => {
  const w = R.begin({ ...c, time: max }),
    p = player("alone");
  let next = 0,
    up = 0;
  const said: string[] = [];
  const worth = (w: W) =>
    w.over === "won"
      ? 5000 - w.t
      : w.men.filter((m) => m.state === "up").length * 25 +
        w.places.reduce((a, p) => a + p.fixed + (p.has.plank + p.has.stone) * 0.8 + (p.done ? 8 : 0), 0) +
        (w.saw ? w.saw.plank * 0.7 + w.saw.log * 0.3 : 0) +
        w.sand.reduce((a, s) => a - s * 0.3, 0);
  while (!w.over) {
    const free = w.men.filter((m) => m.state === "up" && m.folk.good !== "sniff");
    if (free.length && (free.length !== up || w.t > next)) {
      up = free.length;
      next = w.t + 8;
      const ahead = (jobs: (R.Job | null)[]) => {
          const q = structuredClone(w);
          q.events = [];
          free.forEach((m, i) => jobs[i] && R.give(q, m.id, jobs[i]));
          const o = player("alone");
          for (const end = w.t + look; q.t < end && !q.over;) {
            R.step(q, ...o(q));
            q.events.length = 0;
          }
          return worth(q);
        },
        now = free.map((m) => (m.job as R.Job) ?? (m.folk.good as R.Job));
      let best = now,
        v = ahead(now);
      for (let round = 0; round < 2; round++) {
        const from = best;
        for (let i = 0; i < free.length; i++)
          for (const j of R.JOBS) {
            if (j === from[i]) continue;
            const jobs = from.map((q, k) => (k === i ? j : q)),
              n = ahead(jobs);
            if (n > v + 0.5) {
              v = n;
              best = jobs;
            }
          }
        if (best === from) break;
      }
      free.forEach((m, i) => {
        if (m.job !== best[i]) said.push(`${Math.round(w.t)} ${m.folk.name} ${best[i]}`);
        R.give(w, m.id, best[i]!);
      });
    }
    R.step(w, ...p(w));
    w.events.length = 0;
  }
  return { w, said };
};
