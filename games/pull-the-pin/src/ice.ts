// Ice, on top of the rules in vendor/actual-gameplay: a block that is stone to everything until fire touches it or a blast
// reaches it. A moment later it is water. Somebody can be frozen in it, and nothing gets at him in there.
// A level without ice plays exactly as it does without this file. No page needed, so the test uses it too.
import {
  BLAST_RADIUS,
  Cat,
  GEM_REACH,
  HERO_RADIUS,
  LIQUID_RADIUS,
  PinSim,
  type PinLevel,
  type Rect,
} from "../../../vendor/actual-gameplay/sim/pinpull";
import { STEP, pair, position, type Vec } from "../../../vendor/actual-gameplay/sim/sk";
import type { Emit } from "../../../vendor/actual-gameplay/sim/clock";

export interface IceSpec extends Rect {
  /** Who is frozen in it. Where he stands says the level, as always. */
  holds?: "hero" | "treasure";
}
export interface IceLevel extends PinLevel {
  ice?: IceSpec[];
}
type Body = NonNullable<PinSim["hero"]>;
export interface Ice {
  spec: IceSpec;
  body: Body;
  /** When fire first touched it, or null. */
  since: number | null;
  gone: boolean;
  held: Body | null;
}
/** Seconds from the first touch until it is water. */
export const MELT = 1.5;

export class IceSim extends PinSim {
  readonly ice: Ice[] = [];

  constructor(
    readonly level: IceLevel,
    private tell: Emit = () => {},
  ) {
    super(level, tell);
    const { sk } = this;
    for (const spec of level.ice ?? []) {
      const body = sk.box(
        { kind: "ice", dynamic: false, friction: 0.4, restitution: 0, category: Cat.wall, contactTest: Cat.lava },
        spec.w,
        spec.h,
        { x: spec.x + spec.w / 2, y: spec.y + spec.h / 2 },
      );
      const held = spec.holds ? this[spec.holds] : null;
      /* out of the world until it melts: nobody meets him, and nobody looks for him */
      if (spec.holds) this[spec.holds] = null;
      held?.setActive(false);
      this.ice.push({ spec, body, since: null, gone: false, held });
    }
    if (!this.ice.length) return;
    const step = sk.step.bind(sk);
    sk.step = (dt) => {
      const events = step(dt);
      for (const e of events) {
        const hit = pair(e, Cat.lava, Cat.wall),
          ice = hit && this.ice.find((i) => i.body === hit[1]);
        if (ice) this.warm(ice);
      }
      return events;
    };
  }

  private warm(ice: Ice) {
    if (ice.since !== null) return;
    ice.since = this.elapsed;
    const { x, y, w, h } = ice.spec;
    this.tell({ type: "sound", name: "sizzle" });
    this.tell({ type: "fx", name: "steam", x: x + w / 2, y: y + h });
  }

  private melt(ice: Ice) {
    const { x, y, w, h } = ice.spec,
      r = LIQUID_RADIUS,
      dx = 2 * r * 0.95,
      dy = dx * 0.866,
      at = ice.held && position(ice.held),
      room = (ice.held === null ? 0 : ice.spec.holds === "hero" ? HERO_RADIUS : GEM_REACH + 2) + r;
    ice.gone = true;
    this.sk.remove(ice.body);
    if (ice.held && ice.spec.holds) {
      ice.held.setActive(true);
      this[ice.spec.holds] = ice.held;
    }
    for (let row = 0, py = y + r; py + r <= y + h; py += dy, row++)
      for (let px = x + r + (row % 2 ? dx / 2 : 0); px + r <= x + w; px += dx)
        if (!at || Math.hypot(px - at.x, py - at.y) >= room) this["addParticle"]("water", { x: px, y: py });
    this.tell({ type: "sound", name: "splash" });
    this.tell({ type: "fx", name: "thaw", x: x + w / 2, y: y + h / 2 });
  }

  override frame(dt = STEP) {
    const lit: Vec[] = [],
      burning = this.ice.length ? this.bombs.filter((b) => b.state === "lit") : [];
    for (const b of burning) lit.push(position(b.body));
    super.frame(dt);
    for (const ice of this.ice) {
      if (ice.gone) continue;
      const { x, y, w, h } = ice.spec;
      if (
        burning.some(
          (b, i) =>
            b.state === "gone" &&
            Math.hypot(Math.max(x - lit[i].x, 0, lit[i].x - x - w), Math.max(y - lit[i].y, 0, lit[i].y - y - h)) <=
              BLAST_RADIUS,
        )
      )
        this.warm(ice);
      if (ice.since === null) continue;
      /* a block that is melting is about to change the world, however still it is */
      this["calmFrames"] = 0;
      if (!this.finished && !this.dying && this.elapsed - ice.since >= MELT - 1e-6) this.melt(ice);
    }
  }
}

/** As playOut in the rules, with ice. */
export const playIce = (level: IceLevel, pins: string[], maxSeconds = 120, hold = 0) => {
  const sim = new IceSim(level);
  sim.replay(pins, hold);
  for (let i = 0; i < Math.ceil(maxSeconds / STEP) && !sim.finished; i++) sim.frame();
  return { outcome: sim.outcome, seconds: sim.elapsed, pulled: sim.pulled.length };
};
