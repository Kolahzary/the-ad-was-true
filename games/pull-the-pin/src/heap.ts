// A heap of coins, on top of ice.ts and the rules in vendor/actual-gameplay: many small round coins that run down when a pin
// goes. What lies at his feet when everything has come to rest counts. A drop of lava and a coin end each other, a goblin on his
// feet keeps every coin that touches him, and what falls down a drain is gone.
// A level without a heap plays exactly as it does without this file. No page needed, so the test uses it too.
import { BLAST_RADIUS, Cat, type Boulder, type Foe, type Rect } from "../../../vendor/actual-gameplay/sim/pinpull";
import {
  PPM,
  STEP,
  applyImpulse,
  clampSpeed,
  pair,
  position,
  speed,
  tagOf,
} from "../../../vendor/actual-gameplay/sim/sk";
import type { Emit } from "../../../vendor/actual-gameplay/sim/clock";
import { Settings } from "planck";
import { IceSim, type IceLevel } from "./ice";
import { TAKE } from "./try";

export { TAKE };
export interface HeapLevel extends IceLevel {
  /** Coins that fill a rectangle from the bottom up. */
  heaps?: (Rect & { count: number })[];
  /** Where they have to come to rest. */
  pot?: Rect;
  /** So many coins for one star, for two and for three. */
  need?: [number, number, number];
}
type Body = Boulder["body"];
export interface Coin {
  body: Body;
  /** Which picture of a coin, 0 to 1: always the same for the same coin. */
  look: number;
  /** How fast it was a step ago. */
  was: number;
}
export const COIN = 1 << 16,
  COIN_RADIUS = 6;
/** Points a second. */
const FASTEST = 560;
/** Why a heap is lost: too little is left of it, and what took most of the rest. Or it lies somewhere else. */
export const POOR = {
  lava: "The lava melted too many coins.",
  goblin: "The goblin kept too many coins.",
  drain: "Too many coins went down the drain.",
  short: "Too few coins reached him.",
};

/** The engine keeps a list of all that is near each body, and near is 15 points: ten neighbours for a coin, most of them never
 *  touched. With 2 points a heap takes a fraction of the time. Only in here, so that no other level plays differently. */
const slim = (work: () => void) => {
  const was = Settings.aabbExtension;
  Settings.aabbExtension = 2 / PPM;
  try {
    work();
  } finally {
    Settings.aabbExtension = was;
  }
};

export class HeapSim extends IceSim {
  coins: Coin[] = [];
  /** How many lie at his feet now. */
  got = 0;
  /** How each of the others was lost. */
  readonly lost = { lava: 0, goblin: 0, drain: 0 };
  /** Goes as soon as it is enough for one star. That is how somebody plays who pulls at random. */
  modest = false;
  private coinCalm = 0;

  constructor(
    override readonly level: HeapLevel,
    private say: Emit = () => {},
  ) {
    super(level, say);
    if (!level.heaps) return;
    const { sk } = this;
    slim(() => {
      /* what is there already was made with the wide margin: out of the engine's list, and in again with the small one */
      for (let b = sk.world.getBodyList(); b; b = b.getNext()) {
        b.setActive(false);
        b.setActive(true);
      }
      level.heaps!.forEach((heap) => this.fill(heap));
    });
    /* a heap or a pool that lies still may sleep, so that it costs nothing: everything else stays awake as before */
    const calm = COIN | Cat.liquid;
    for (let b = sk.world.getBodyList(); b; b = b.getNext())
      if (!(tagOf(b).category & calm)) b.setSleepingAllowed(false);
    sk.world.setAllowSleeping(true);
    /* a hundred coins and more: a little less exact, and nothing here is fast enough to fly through a wall */
    sk.world.setContinuousPhysics(false);
    const solve = sk.world.step.bind(sk.world);
    sk.world.step = (dt) => slim(() => solve(dt, 5, 2));
    const step = sk.step.bind(sk);
    sk.step = (dt) => {
      const events = step(dt);
      for (const e of events) this.meet(e);
      return events;
    };
  }

  private fill({ x, y, w, h, count }: Rect & { count: number }) {
    const r = COIN_RADIUS,
      dx = 2 * r,
      dy = dx * 0.88;
    let made = 0;
    for (let row = 0, cy = y + r; cy + r <= y + h && made < count; row++, cy += dy)
      for (let cx = x + r + (row % 2 ? r : 0); cx + r <= x + w && made < count; cx += dx, made++)
        this.coins.push({
          look: ((this.coins.length * 7) % 16) / 16,
          was: 0,
          body: this.sk.circle(
            {
              kind: "coin",
              position: { x: cx, y: cy },
              friction: 0.15,
              restitution: 0.1,
              linearDamping: 0.1,
              angularDamping: 2,
              density: 1,
              category: COIN,
              collision: Cat.wall | Cat.pin | Cat.boulder | Cat.bomb | COIN,
              contactTest: Cat.lava | Cat.foe | Cat.drain | Cat.plate,
            },
            r,
          ),
        });
  }

  private meet(e: Parameters<typeof pair>[0]) {
    const hit = pair(e, COIN, Cat.lava | Cat.foe | Cat.drain);
    if (!hit) return;
    const [coin, other] = hit,
      what = tagOf(other);
    if (tagOf(coin).removed || what.removed) return;
    const { x, y } = position(coin);
    if (what.category === Cat.lava) {
      this.sk.remove(other);
      this.lost.lava++;
      this.say({ type: "sound", name: "sizzle" });
      this.say({ type: "fx", name: "gone", x, y });
    } else if (what.category === Cat.foe) {
      if (!(what.ref as Foe).active) return;
      this.lost.goblin++;
      this.say({ type: "sound", name: "grab" });
      this.say({ type: "fx", name: "grab", x, y });
    } else this.lost.drain++;
    this.sk.remove(coin);
  }

  /** Nothing in the heaps and pools lies still any more: something under them is about to go. */
  private wakeAll() {
    for (const { body } of [...this.coins, ...this.particles]) body.setAwake(true);
  }

  /** Whether he may take what is there and go. */
  get enough() {
    return !!this.level.need && !this.finished && !this.dying && this.got >= this.level.need[0] && this.coinCalm >= 25;
  }

  override pull(id: string) {
    if (id === TAKE) {
      if (!this.enough) return false;
      this.pulled.push(id);
      this.home();
      return true;
    }
    const done = super.pull(id);
    if (done && this.coins.length) {
      this.coinCalm = 0;
      this.wakeAll();
    }
    return done;
  }

  private home() {
    const { need } = this.level;
    this["win"]();
    if (this.outcome?.won && need) this.outcome.stars = need.filter((n) => this.got >= n).length;
  }

  override frame(dt = STEP) {
    const { pot, need } = this.level;
    if (!pot || !need) return super.frame(dt);
    const lit = this.bombs.filter((b) => b.state === "lit").map((b) => ({ b, at: position(b.body) })),
      ice = this.ice.filter((i) => i.gone).length,
      walls = this.cracked.filter((c) => c.gone).length;
    super.frame(dt);
    for (const { b, at } of lit) if (b.state === "gone") this.kick(at);
    if (
      this["doorsMoved"] ||
      this.ice.filter((i) => i.gone).length > ice ||
      this.cracked.filter((c) => c.gone).length > walls
    )
      this.wakeAll();
    this.coins = this.coins.filter((c) => !tagOf(c.body).removed);
    this.particles = this.particles.filter((p) => !tagOf(p.body).removed);
    let fast = 0,
      got = 0,
      landed = 0;
    for (const c of this.coins) {
      const { body } = c,
        { x, y } = position(body);
      if (body.isAwake()) {
        clampSpeed(body, FASTEST);
        const now = speed(body);
        if (now > 14) fast++;
        if (c.was > 170 && now < c.was * 0.6) landed++;
        c.was = now;
      }
      if (x >= pot.x && x <= pot.x + pot.w && y >= pot.y && y <= pot.y + pot.h) got++;
    }
    this.got = got;
    if (landed) this.say({ type: "sound", name: "clink" });
    /* one coin may still roll about, a heap may not */
    if (fast > 1) this["calmFrames"] = 0;
    this.coinCalm = this["calmFrames"] > 0 ? this.coinCalm + 1 : 0;
    if (this.outcome && !this.outcome.won && /^(Nothing left|Settled)/.test(this.outcome.reason))
      this.outcome.reason = POOR.short;
    if (this.finished || this.dying) return;
    if (this.coins.length < need[0]) {
      const { lava, goblin, drain } = this.lost;
      return this["lose"](lava >= goblin && lava >= drain ? POOR.lava : goblin >= drain ? POOR.goblin : POOR.drain);
    }
    if (this.pulled.length && this.coinCalm >= 25 && got >= need[0])
      if (this.modest || got >= need[2] || got === this.coins.length || this.pins.every((p) => p.pulled)) this.home();
  }

  /** A blast throws the coins about that it reaches. */
  private kick(at: { x: number; y: number }) {
    for (const { body } of this.coins) {
      const to = position(body),
        far = Math.hypot(to.x - at.x, to.y - at.y);
      if (far > BLAST_RADIUS * 1.3 || this.sk.rayCast(at, to, Cat.wall | Cat.pin)) continue;
      const push = body.getMass() * 260 * (1 - far / (BLAST_RADIUS * 1.3));
      applyImpulse(body, { x: ((to.x - at.x) / (far || 1)) * push, y: ((to.y - at.y) / (far || 1)) * push });
    }
    this.wakeAll();
  }
}

/** As playOut in the rules, with ice and coins. */
export const playHeap = (level: HeapLevel, pins: string[], maxSeconds = 120, hold = 0) => {
  const sim = new HeapSim(level);
  sim.replay(pins, hold);
  for (let i = 0; i < Math.ceil(maxSeconds / STEP) && !sim.finished; i++) sim.frame();
  return { outcome: sim.outcome, seconds: sim.elapsed, pulled: sim.pulled.length, got: sim.got, lost: sim.lost };
};
