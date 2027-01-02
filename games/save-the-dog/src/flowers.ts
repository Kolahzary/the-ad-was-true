// Flowers: bees go to a flower first. As long as one of them has a way to a flower with something in it, it flies there and
// drinks, and the more of them drink, the sooner it is empty. Then they look for the dog. A level without flowers never gets here.
import { applyImpulse, clampSpeed, velocity, type Vec } from "../../../vendor/actual-gameplay/sim/sk";
import { BeeSwarm, type Bee } from "../../../vendor/actual-gameplay/sim/savedog/bee";
import { BEE_RADIUS, Swarm, type CrewBody } from "../../../vendor/actual-gameplay/sim/savedog/beecrew";
import { FlowField, nearest, type Solid } from "../../../vendor/actual-gameplay/sim/savedog/flowfield";
import { distance } from "../../../vendor/actual-gameplay/sim/savedog/geometry";
import { PLAYFIELD } from "../../../vendor/actual-gameplay/sim/sk";

/** A flower standing on (x, y). `nectar` is how many seconds one bee could drink: with ten of them a flower of 50 is empty after five. */
export interface FlowerSpec {
  x: number;
  y: number;
  nectar: number;
}
/** From its foot to the middle of its head, how near a bee has to be to drink, and how wide they sit around it. */
export const STEM = 30,
  SIP = 32,
  SEAT = [6, 22];
const BLOOM = 8;

export class Flower {
  left: number;
  /** How many bees are at it now. */
  guests = 0;
  constructor(readonly spec: FlowerSpec) {
    this.left = spec.nectar;
  }
  get head(): Vec {
    return { x: this.spec.x, y: this.spec.y + STEM };
  }
  /** From 1, full, down to 0. */
  get part(): number {
    return this.left / this.spec.nectar;
  }
}

const unit = (x: number, y: number): Vec => {
  const l = Math.hypot(x, y);
  return l ? { x: x / l, y: y / l } : { x: 0, y: 0 };
};

/** The same swarm, but whoever has a way to a flower is steered from here and is missing in the work on his roof. */
export class GardenSwarm extends BeeSwarm {
  readonly map = new FlowField(PLAYFIELD);
  constructor(
    sk: ConstructorParameters<typeof BeeSwarm>[0],
    hives: ConstructorParameters<typeof BeeSwarm>[1],
    readonly flowers: Flower[],
    /** Everything a bee has to fly around. */
    private readonly solids: () => Solid[],
    /** Called when a flower has just become empty. */
    private readonly empty: (f: Flower) => void,
  ) {
    super(sk, hives);
  }
  /** With the bees' other map, every 0.4 seconds and whenever something opens. */
  chart() {
    const open = this.flowers.filter((f) => f.left > 0),
      solids = this.solids();
    this.map.rebuild(
      solids,
      open.map((f) => ({ center: f.head, radius: BLOOM })),
      BEE_RADIUS,
      /* a line is a wall for a flower too, however near it is. Only ink that lies right on it does not count */
      solids.filter((s) => open.every((f) => nearest(s, f.head).distance > 0)),
    );
  }
  /** Which way to a flower, or nothing if there is none from there. */
  way(bee: Bee): Vec | null {
    return this.map.nearbyDirection(bee.position);
  }
  /** Every bee there is sits at a flower. */
  get allIn(): boolean {
    return (
      this.spawned === this.total &&
      this.bees.length > 0 &&
      this.flowers.reduce((a, f) => a + f.guests, 0) === this.bees.length
    );
  }
  private split(): [Bee[], Bee[]] {
    const to: Bee[] = [],
      rest: Bee[] = [];
    for (const b of this.bees) (this.way(b) ? to : rest).push(b);
    return [to, rest];
  }
  override survey(bodies: CrewBody[], anchors: Solid[], dogs: Vec[], field: FlowField) {
    this.chart();
    const all = this.bees;
    this.bees = this.split()[1];
    super.survey(bodies, anchors, dogs, field);
    this.bees = all;
  }
  override update(dt: number, now: number, targets: Vec[], field: FlowField | null) {
    const all = this.bees,
      [to, rest] = this.split(),
      n = rest.length;
    this.bees = rest;
    super.update(dt, now, targets, field);
    /* the ones that came out just now are at the end */
    this.bees = [...all, ...this.bees.slice(n)];
    for (const f of this.flowers) f.guests = 0;
    for (const bee of to) this.visit(bee, dt, now);
    for (const f of this.flowers)
      if (f.guests && f.left > 0) {
        f.left = Math.max(0, f.left - f.guests * dt);
        if (!f.left) this.empty(f);
      }
  }
  private visit(bee: Bee, dt: number, now: number) {
    const at = bee.position,
      flower = this.flowers
        .filter((f) => f.left > 0)
        .reduce<Flower | null>((a, f) => (!a || distance(f.head, at) < distance(a.head, at) ? f : a), null),
      way = this.way(bee);
    if (!flower || !way) return;
    const kg = bee.body.getMass(),
      head = flower.head;
    bee.mode = "route";
    if (distance(at, head) < SIP) {
      /* sits down on its own side of the flower, and moves a little */
      flower.guests++;
      const turn = bee.phase + now * 0.9,
        v = velocity(bee.body),
        /* some sit in the middle of it and some on the outermost petals */
        wide = SEAT[0] + (SEAT[1] - SEAT[0]) * ((bee.phase * 7) % 1),
        goal = { x: head.x + wide * Math.cos(turn), y: head.y + wide * 0.8 * Math.sin(turn) },
        pull = { x: (goal.x - at.x) * 7 - v.x, y: (goal.y - at.y) * 7 - v.y };
      applyImpulse(bee.body, { x: pull.x * 14 * kg * dt, y: pull.y * 14 * kg * dt });
      bee.facing = at.x < head.x ? 1 : -1;
    } else {
      const wobble = Math.sin(now * 7 + bee.phase) * 0.25,
        d = unit(way.x - way.y * wobble, way.y + way.x * wobble);
      applyImpulse(bee.body, { x: d.x * Swarm.cruise * kg * dt, y: d.y * Swarm.cruise * kg * dt });
      const vx = bee.velocity.x;
      if (Math.abs(vx) > 10) bee.facing = vx < 0 ? -1 : 1;
    }
    clampSpeed(bee.body, Swarm.topSpeed);
  }
}
