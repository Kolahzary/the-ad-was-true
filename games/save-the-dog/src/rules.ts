// Our own additions to the rules of Actual Gameplay: wind, a dog that walks home, planks that tip and swing, honey that
// holds ink, walls that open and ink that comes later. A level without them plays exactly as before.
import * as planck from "planck";
import type { Emit } from "../../../vendor/actual-gameplay/sim/clock";
import {
  PPM,
  STEP,
  applyImpulse,
  applyImpulseAt,
  position,
  setVelocity,
  tagOf,
  velocity,
  type ContactEvent,
  type Vec,
} from "../../../vendor/actual-gameplay/sim/sk";
import { DogSim, type Dog } from "../../../vendor/actual-gameplay/sim/savedog";
import { BeeSwarm } from "../../../vendor/actual-gameplay/sim/savedog/bee";
import { rect, segment, type Solid } from "../../../vendor/actual-gameplay/sim/savedog/flowfield";
import {
  distance,
  distanceToRect,
  polylineLength,
  resample,
  type Rect,
} from "../../../vendor/actual-gameplay/sim/savedog/geometry";
import {
  IDENTITY,
  type DogLevel,
  type DogSpot,
  type StrokeTransform,
} from "../../../vendor/actual-gameplay/sim/savedog/level";
import { Cat, prepare, type Stroke } from "../../../vendor/actual-gameplay/sim/savedog/stroke";
import { Flower, GardenSwarm, type FlowerSpec } from "./flowers";
import { fallen } from "./hurt";

/** Moving air in a box. `push` is how much faster things get in a second (gravity is 1470); `on` and `off` make it blow in gusts, `bees` is the push on a bee. */
export interface FanSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  way: "left" | "right" | "up" | "down";
  push: number;
  on?: number;
  off?: number;
  bees?: number;
}
/** A plank by its middle. It turns on a pivot `pivot` points right of its middle, up to `limit` degrees, or hangs from two ropes `ropes` long. */
export interface PlankSpec {
  x: number;
  y: number;
  w: number;
  pivot?: number;
  limit?: number;
  ropes?: number;
  grip?: number;
  tilt?: number;
}
/** A wall that is gone `at` seconds after the bees are out. */
export interface GateSpec extends Rect {
  at: number;
}
export interface Level extends Omit<DogLevel, "dogs"> {
  /** `walk`: he sets off that way when the first line lands, and turns round at anything steep. */
  dogs: (DogSpot & { walk?: 1 | -1 })[];
  fans?: FanSpec[];
  planks?: PlankSpec[];
  honey?: Rect[];
  homes?: { x: number; y: number }[];
  gates?: GateSpec[];
  /** Part of `inkBudget` that only comes `at` seconds after the bees are out. */
  later?: { ink: number; at: number }[];
  flowers?: FlowerSpec[];
  /** The stored solution's second line waits until every bee is at a flower. The bulb says so. */
  lure?: boolean;
}

export const PLANK = 10,
  WALK = 58,
  REACH = 14,
  HOME = { w: 52, h: 50 };
const AIR = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: 1 }, down: { x: 0, y: -1 } };
const m = (p: Vec) => planck.Vec2(p.x / PPM, p.y / PPM);

export class Plank {
  constructor(
    readonly body: planck.Body,
    readonly spec: PlankSpec,
    readonly hooks: Vec[],
  ) {}
  get position(): Vec {
    return position(this.body);
  }
  get angle(): number {
    return this.body.getAngle();
  }
  /** A point of the plank, given from its middle, where it is now. */
  at(x: number, y = 0): Vec {
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle),
      p = this.position;
    return { x: p.x + x * c - y * s, y: p.y + x * s + y * c };
  }
  get solid(): Solid {
    const q = this.spec.w / 2 - PLANK / 2;
    return segment(this.at(-q), this.at(q), PLANK / 2);
  }
}
export interface Walker {
  dog: Dog;
  way: 1 | -1;
  turned: number;
}
/** Ink held by honey: the place on the ink, in its own frame, and the place on the honey. */
export interface Glue {
  stroke: Stroke;
  local: Vec;
  to: Vec;
}
export interface Gate {
  spec: GateSpec;
  body: planck.Body;
  open: boolean;
}

const hundredth = (n: number) => Math.round(n * 100) / 100;
/** A line as it was let go: at which step, and its points in hundredths, so that it can be written down and drawn again exactly. */
export interface Line {
  at: number;
  points: Vec[];
}

export class Sim extends DogSim {
  /** Every line a finger drew, apart from those that were refused. */
  readonly drawn: Line[] = [];
  readonly fans: FanSpec[];
  readonly honey: { rect: Rect; body: planck.Body }[] = [];
  readonly homes: { x: number; y: number }[];
  readonly planks: Plank[] = [];
  readonly gates: Gate[] = [];
  readonly walkers: Walker[] = [];
  readonly glue: Glue[] = [];
  /** The ones that got home. The bees do not hunt them any more. */
  readonly safe: Dog[] = [];
  /** Who is in which kennel. */
  readonly inside = new Map<{ x: number; y: number }, Dog>();
  readonly later: { ink: number; at: number }[];
  readonly flowers: Flower[];
  /** The bees, where there are flowers. */
  readonly garden: GardenSwarm | null = null;
  /** Seconds since the first line landed. */
  moving = 0;

  constructor(
    readonly plan: Level,
    emit: Emit = () => {},
  ) {
    super(plan as DogLevel, emit);
    const sk = this.sk;
    this.fans = plan.fans ?? [];
    this.flowers = (plan.flowers ?? []).map((f) => new Flower(f));
    if (this.flowers.length) {
      this.garden = new GardenSwarm(
        sk,
        plan.hives,
        this.flowers,
        () => this.solids(),
        (f) => {
          this.fieldCountdown = 0;
          this.emit({ type: "sound", name: "wilt" });
          this.emit({ type: "fx", name: "wilt", ...f.head });
        },
      );
      this.garden.flames = this.flames;
      (this as { swarm: BeeSwarm }).swarm = this.garden;
    }
    this.homes = plan.homes ?? [];
    this.later = [...(plan.later ?? [])].sort((a, b) => a.at - b.at);
    this.capture.budget = plan.inkBudget - this.later.reduce((a, b) => a + b.ink, 0);
    for (const r of plan.honey ?? [])
      this.honey.push({
        rect: r,
        body: sk.box({ kind: "honey", dynamic: false, friction: 0.9, restitution: 0, category: Cat.wall }, r.w, r.h, {
          x: r.x + r.w / 2,
          y: r.y + r.h / 2,
        }),
      });
    for (const g of plan.gates ?? [])
      this.gates.push({
        spec: g,
        open: false,
        body: sk.box({ kind: "gate", dynamic: false, friction: 0.7, restitution: 0.05, category: Cat.wall }, g.w, g.h, {
          x: g.x + g.w / 2,
          y: g.y + g.h / 2,
        }),
      });
    for (const p of plan.planks ?? []) {
      /* ground to everything on it. A bee cannot push it, only what the bee pushes can */
      const body = sk.box(
          {
            kind: "plank",
            position: { x: p.x, y: p.y },
            angle: ((p.tilt ?? 0) * Math.PI) / 180,
            friction: p.grip ?? 0.7,
            restitution: 0,
            density: 0.6,
            linearDamping: 0.1,
            angularDamping: 0.6,
            category: Cat.wall,
            collision: Cat.wall | Cat.drawn | Cat.actor | Cat.prop | Cat.rock | Cat.killer,
          },
          p.w,
          PLANK,
        ),
        hooks: Vec[] = [],
        fixed = sk.body({ kind: "pin", dynamic: false, category: 0, collision: 0 }),
        plank = new Plank(body, p, hooks);
      if (p.ropes)
        for (const s of [-1, 1]) {
          const end = plank.at(s * (p.w / 2 - 8)),
            top = { x: end.x, y: end.y + p.ropes };
          hooks.push(top);
          sk.world.createJoint(new planck.DistanceJoint({}, fixed, body, m(top), m(end)));
        }
      else {
        const pin = plank.at(p.pivot ?? 0),
          limit = ((p.limit ?? 30) * Math.PI) / 180,
          from = body.getAngle();
        hooks.push(pin);
        sk.world.createJoint(
          new planck.RevoluteJoint(
            { enableLimit: true, lowerAngle: -limit - from, upperAngle: limit - from },
            fixed,
            body,
            m(pin),
          ),
        );
      }
      this.planks.push(plank);
    }
    this.dogs.forEach((dog, i) => {
      const way = plan.dogs[i].walk;
      if (way) {
        tagOf(dog.body).surface = 0;
        this.walkers.push({ dog, way, turned: 0 });
      }
    });
  }

  /** The line is made simple and round before it lands, not after: what is written down is what fell. */
  override end() {
    const pen = this.capture,
      points = pen.isDrawing ? prepare(pen.points).map((p) => ({ x: hundredth(p.x), y: hundredth(p.y) })) : [],
      at = Math.round(this.elapsed / STEP),
      before = this.committed.length;
    if (points.length) pen.points = points;
    super.end();
    if (this.committed.length > before) this.drawn.push({ at, points });
  }

  /** Ink in the pot that has not come yet. */
  get inkComing(): number {
    return this.later.reduce((a, b) => a + b.ink, 0);
  }
  /** Whether a fan is blowing now, and how far it is into its gust or its rest, from 0 to 1. */
  blowing(f: FanSpec): { on: boolean; part: number } {
    if (!f.on || !f.off) return { on: true, part: 0 };
    const t = this.moving % (f.on + f.off);
    return t < f.on ? { on: true, part: t / f.on } : { on: false, part: (t - f.on) / f.off };
  }

  override frame(dt = STEP) {
    if (!this.frozen && !this.finished) {
      this.moving += dt;
      this.air(dt);
      this.walk();
      this.timed();
    }
    super.frame(dt);
  }

  private air(dt: number) {
    for (const f of this.fans) {
      if (!this.blowing(f).on) continue;
      const w = AIR[f.way],
        hit = (p: Vec) => p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y && p.y <= f.y + f.h;
      for (const s of this.strokes) {
        if (!s.body || !s.dynamic) continue;
        /* piece by piece, so a line half in the wind turns */
        const world = s.world,
          bits = world.length < 2 ? world : resample(world, 12),
          push = (f.push * s.body.getMass() * dt) / bits.length;
        for (const p of bits) if (hit(p)) applyImpulseAt(s.body, { x: w.x * push, y: w.y * push }, p);
      }
      for (const b of this.swarm.bees)
        if (hit(b.position)) {
          const push = (f.bees ?? f.push * 0.25) * b.body.getMass() * dt;
          applyImpulse(b.body, { x: w.x * push, y: w.y * push });
        }
    }
  }

  private walk() {
    for (const w of [...this.walkers]) {
      const { dog } = w,
        at = dog.position,
        home = this.homes.find((h) => Math.abs(h.x - at.x) < 13 && at.y > h.y && at.y < h.y + 34);
      if (home) {
        this.inside.set(home, w.dog);
        this.arrive(w);
        continue;
      }
      if (this.moving < 0.5) continue;
      let floor: Vec | null = null,
        wall = false;
      for (let e = dog.body.getContactList(); e; e = e.next) {
        const c = e.contact,
          other = e.other && tagOf(e.other);
        if (
          !other ||
          !c.isTouching() ||
          other.removed ||
          (other.category & (Cat.wall | Cat.drawn | Cat.prop | Cat.actor | Cat.rock)) === 0
        )
          continue;
        const n = c.getWorldManifold(null)?.normal;
        if (!n) continue;
        const s = c.getFixtureA().getBody() === dog.body ? -1 : 1,
          x = n.x * s,
          y = n.y * s;
        /* up to 70 degrees is a slope or a step to climb, anything steeper is a wall */
        if (y >= 0.35) {
          if (!floor || -x * w.way > -floor.x * w.way) floor = { x, y };
        } else if (y > -0.5 && x * w.way < 0) wall = true;
      }
      if (wall && this.moving - w.turned > 0.25) {
        w.way = w.way === 1 ? -1 : 1;
        w.turned = this.moving;
        this.emit({ type: "fx", name: "turn", ...at });
      }
      if (floor) {
        const v = velocity(dog.body),
          along = { x: floor.y * w.way, y: -floor.x * w.way };
        setVelocity(dog.body, { x: along.x * WALK, y: Math.min(along.y * WALK, v.y > 90 ? v.y : along.y * WALK) });
      }
    }
  }

  private arrive(w: Walker) {
    this.walkers.splice(this.walkers.indexOf(w), 1);
    this.dogs.splice(this.dogs.indexOf(w.dog), 1);
    this.safe.push(w.dog);
    this.sk.remove(w.dog.body);
    w.dog.mood = "excited";
    this.fieldCountdown = 0;
    this.emit({ type: "sound", name: "home" });
    this.emit({ type: "fx", name: "home", ...w.dog.position });
    if (this.dogs.length === 0) this.win();
  }
  /** Where there is a kennel he has to be in it when the time is up. Sitting safe on the way is not enough. */
  protected override win() {
    if (!this.walkers.length) return super.win();
    const { id } = fallen(this.walkers.map((w) => w.dog));
    this.lose(`${id[0].toUpperCase()}${id.slice(1)} did not get home.`);
  }

  private timed() {
    if (!this.released) return;
    for (const g of this.gates)
      if (!g.open && this.beeClock >= g.spec.at) {
        g.open = true;
        this.sk.remove(g.body);
        this.fieldCountdown = 0;
        this.emit({ type: "sound", name: "gate" });
        this.emit({ type: "fx", name: "gate", x: g.spec.x + g.spec.w / 2, y: g.spec.y + g.spec.h / 2 });
      }
    while (this.later.length && this.beeClock >= this.later[0].at) {
      this.capture.budget += this.later.shift()!.ink;
      this.emit({ type: "sound", name: "refill" });
      this.emit({ type: "haptic", name: "tap" });
    }
  }

  /* ---------- honey ---------- */
  private hold(stroke: Stroke, honey: { rect: Rect; body: planck.Body }, p: Vec) {
    if (
      !stroke.body ||
      !stroke.dynamic ||
      this.glue.some((g) => g.stroke === stroke && distance(g.to, p) < 60 && distanceToRect(g.to, honey.rect) < 1)
    )
      return;
    const r = honey.rect,
      to = { x: Math.min(Math.max(p.x, r.x), r.x + r.w), y: Math.min(Math.max(p.y, r.y), r.y + r.h) },
      d = { x: p.x - stroke.position.x, y: p.y - stroke.position.y },
      c = Math.cos(-stroke.angle),
      s = Math.sin(-stroke.angle);
    this.glue.push({ stroke, local: { x: d.x * c - d.y * s, y: d.x * s + d.y * c }, to });
    this.sk.world.createJoint(new planck.WeldJoint({}, honey.body, stroke.body, m(to)));
    this.emit({ type: "sound", name: "stick" });
    this.emit({ type: "fx", name: "stick", ...to });
  }
  /** Ink drawn up to the honey is cut back a little from it, so honey takes hold of any ink this near. */
  override commit(raw: Vec[]): boolean {
    const had = new Set(this.strokes),
      ok = super.commit(raw);
    if (ok)
      for (const s of this.strokes)
        if (!had.has(s))
          for (const h of this.honey) {
            let best: Vec | null = null,
              far = REACH;
            const w = s.world;
            for (const p of w.length < 2 ? w : resample(w, 3)) {
              const d = distanceToRect(p, h.rect);
              if (d < far) {
                far = d;
                best = p;
              }
            }
            if (best) this.hold(s, h, best);
          }
    return ok;
  }
  protected override handle(events: ContactEvent[]) {
    if (this.honey.length && !this.finished)
      for (const e of events)
        for (const [a, b] of [
          [e.a, e.b],
          [e.b, e.a],
        ]) {
          if (tagOf(a).category !== Cat.drawn || tagOf(b).kind !== "honey") continue;
          const h = this.honey.find((q) => q.body === b);
          if (h && e.point) this.hold(tagOf(a).ref as Stroke, h, e.point);
        }
    super.handle(events);
  }

  /* ---------- the bees' map ---------- */
  private more(): Solid[] {
    const out: Solid[] = [];
    if (!this.planks) return out;
    for (const p of this.planks) out.push(p.solid);
    for (const h of this.honey) out.push(rect(h.rect));
    for (const g of this.gates) if (!g.open) out.push(rect(g.spec));
    return out;
  }
  protected override ground(): Solid[] {
    return [...super.ground(), ...this.more()];
  }
  override crewSurvey() {
    const s = super.crewSurvey();
    s.anchors.push(...this.more());
    return s;
  }
}

/** Play a level with its stored solution, or with other lines, until it ends. */
export const playOut = (level: Level, how: { lines?: Vec[][]; nudge?: StrokeTransform } = {}) => {
  const sim = new Sim(level);
  if (how.lines) sim.replayStrokes(how.lines);
  else if (level.solution) sim.replay(level.solution, how.nudge ?? IDENTITY);
  for (let i = Math.ceil((sim.replayWait + 2) / STEP); i > 0 && !sim.finished; i--) sim.frame();
  return sim;
};
export const inkOf = (lines: Vec[][]) => lines.reduce((a, l) => a + polylineLength(l), 0);
