// What happens in front of the gate while the machine turns. The same machine and the same horde always end the same way.
export type Foe = "runner" | "raider" | "shield" | "giant" | "farmer";
export type Device = "bow" | "hammer" | "door";
export interface Walker {
  kind: Foe;
  /** How far from the gate. */
  x: number;
  hp: number;
  /** since when it is down, or inside. -1 for on its feet. */
  gone: number;
  in: boolean;
  /** Until its next blow at the gate. */
  wait: number;
}
export interface Shot {
  who: number;
  x: number;
  /** 0 to 1 */
  t: number;
}
export type Event =
  | { what: "arrow" }
  | { what: "hit"; who: number; down: boolean }
  | { what: "ping"; who: number }
  | { what: "blow"; force: number; who: number; down: boolean }
  | { what: "bang"; who: number }
  | { what: "in"; who: number };
export interface Fight {
  t: number;
  all: Walker[];
  shots: Shot[];
  /** How far every device is: turns for the bow and the hammer, 0 shut to 1 open for the door. */
  at: number[];
  hearts: number;
  over: "" | "won" | "lost";
  why: "" | "gate" | "in" | "farmer";
}
/** Every kind: steps a second, arrows it takes (0: they bounce off), the force of a blow it takes, what it does to the gate, how long it lifts its club first, and how often then. */
export const FOES: Record<
  Foe,
  { speed: number; hp: number; force: number; bang: number; wait: number; again: number }
> = {
  runner: { speed: 1.7, hp: 1, force: 0.33, bang: 1, wait: 3.5, again: 2 },
  raider: { speed: 0.9, hp: 2, force: 1, bang: 1, wait: 3.5, again: 2 },
  shield: { speed: 0.7, hp: 0, force: 3, bang: 1, wait: 3.5, again: 2 },
  giant: { speed: 0.45, hp: 12, force: 9, bang: 3, wait: 10, again: 4 },
  farmer: { speed: 1.1, hp: 1, force: 99, bang: 0, wait: 99, again: 99 },
};
export const HEARTS = 6,
  RANGE = 8.5,
  STEP = 1 / 60,
  /** Turns of the crank in a second. */
  CRANK = 0.5,
  /** Blows of the hammer in one turn of its axle. */
  NOSES = 2;
const GAP = 0.75;
export const begin = (foes: [Foe, number][], devices: Device[]): Fight => ({
  t: 0,
  all: foes.map(([kind, x]) => ({ kind, x, hp: FOES[kind].hp, gone: -1, in: false, wait: FOES[kind].wait })),
  shots: [],
  at: devices.map(() => 0),
  hearts: HEARTS,
  over: "",
  why: "",
});
/** One step. speed: how fast every device turns, 0 for not at all; the bow gets 0 if it would unwind. */
export const step = (f: Fight, devices: Device[], speed: number[]): Event[] => {
  const out: Event[] = [];
  if (f.over) return out;
  f.t += STEP;
  const up = f.all.map((w, i) => ({ w, i })).filter((q) => q.w.gone < 0),
    foes = up.filter((q) => q.w.kind !== "farmer").sort((a, b) => a.w.x - b.w.x || a.i - b.i),
    farmers = up.filter((q) => q.w.kind === "farmer").sort((a, b) => a.w.x - b.w.x || a.i - b.i),
    door = devices.indexOf("door"),
    open = door < 0 ? 0 : f.at[door],
    fall = (w: Walker) => {
      w.gone = f.t;
    };
  /* walking: one behind the other, the quick ones wait at the gate too */
  for (const line of [farmers, foes])
    line.forEach(({ w }, k) => {
      const stop = k * GAP;
      if (w.x > stop) w.x = Math.max(stop, w.x - FOES[w.kind].speed * STEP);
    });
  if (farmers.length && farmers[0].w.x < 0.05 && open > 0.6) {
    fall(farmers[0].w);
    farmers[0].w.in = true;
    out.push({ what: "in", who: farmers[0].i });
  }
  const first = foes[0];
  if (first && first.w.x < 0.05) {
    if (farmers.some((q) => q.w.gone < 0 && q.w.x <= first.w.x + 0.5)) {
      f.over = "lost";
      f.why = "farmer";
      return out;
    }
    if (open > 0.3) {
      f.over = "lost";
      f.why = "in";
      return out;
    }
    /* the first three push against it together */
    for (const [k, q] of foes.slice(0, 3).entries()) {
      if (q.w.x > k * GAP + 0.05) continue;
      q.w.wait -= STEP;
      if (q.w.wait > 0) continue;
      q.w.wait = FOES[q.w.kind].again;
      f.hearts = Math.max(0, f.hearts - FOES[q.w.kind].bang);
      out.push({ what: "bang", who: q.i });
      if (f.hearts) continue;
      f.over = "lost";
      f.why = "gate";
      return out;
    }
  }
  /* arrows in the air */
  for (const s of f.shots) {
    s.t += STEP / 0.35;
    if (s.t < 1) continue;
    const w = f.all[s.who];
    if (w.gone >= 0) continue;
    if (!FOES[w.kind].hp) out.push({ what: "ping", who: s.who });
    else {
      w.hp--;
      if (w.hp <= 0) fall(w);
      out.push({ what: "hit", who: s.who, down: w.gone >= 0 });
    }
  }
  f.shots = f.shots.filter((s) => s.t < 1);
  devices.forEach((d, k) => {
    const v = speed[k] * CRANK * STEP;
    if (d === "door") f.at[k] = Math.min(1, Math.max(0, f.at[k] + v * 2));
    else if (d === "bow") {
      /* wound up it waits for somebody to come near */
      f.at[k] = Math.min(1, f.at[k] + Math.abs(v));
      const aim = f.all.map((w, i) => ({ w, i })).filter((q) => q.w.gone < 0 && q.w.kind !== "farmer" && q.w.x < RANGE);
      if (f.at[k] < 1 - 1e-9 || !aim.length) return;
      aim.sort((a, b) => a.w.x - b.w.x || a.i - b.i);
      /* the first one that the arrows on their way don't fell yet */
      const q = aim.find((q) => !FOES[q.w.kind].hp || f.shots.filter((s) => s.who === q.i).length < q.w.hp);
      if (!q) return;
      f.at[k] = 0;
      f.shots.push({ who: q.i, x: q.w.x, t: 0 });
      out.push({ what: "arrow" });
    } else {
      const was = Math.floor(f.at[k] * NOSES + 1e-9);
      f.at[k] += Math.abs(v);
      if (Math.floor(f.at[k] * NOSES + 1e-9) === was) return;
      const force = 1 / Math.abs(speed[k]),
        q = f.all.map((w, i) => ({ w, i })).filter((q) => q.w.gone < 0 && q.w.kind !== "farmer" && q.w.x < 0.9);
      q.sort((a, b) => a.w.x - b.w.x || a.i - b.i);
      const hit = q[0],
        down = !!hit && force >= FOES[hit.w.kind].force - 0.02;
      if (down) fall(hit.w);
      out.push({ what: "blow", force, who: hit ? hit.i : -1, down });
    }
  });
  if (f.all.every((w) => w.gone >= 0)) f.over = "won";
  return out;
};
