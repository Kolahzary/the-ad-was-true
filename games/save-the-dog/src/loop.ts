// The clock between the screen and the rules. The rules always move in steps of 1/60 second, so a level plays the same
// at 30, 60 or 144 pictures a second. Time only starts with the first line, so waiting before drawing changes nothing.
import { STEP } from "../../../vendor/actual-gameplay/sim/sk";
import type { Sim } from "./rules";

export class Loop {
  private left = 0;
  /** The step at which it was decided. */
  end = 0;
  constructor(
    readonly sim: Sim,
    /** Called before every step: draws the lines of a try that is watched. */
    private readonly before = () => {},
  ) {}
  advance(dt: number) {
    this.before();
    if (this.sim.frozen) return;
    /* a very slow phone gets slow motion, not one huge jump */
    this.left = Math.min(this.left + dt, 0.1);
    while (this.left > STEP - 1e-9) {
      this.before();
      this.sim.frame();
      if (this.sim.outcome) this.end ||= Math.round(this.sim.elapsed / STEP);
      this.left -= STEP;
    }
  }
}
