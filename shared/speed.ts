// The speed button. Works without a page, for the rules: only the clock changes, the steps of the rules stay as small as they are.
import { t } from "./texts.ts";
export class Clock {
  /** How many times as fast as normal. */
  speed = 1;
  /** Seconds that are not enough for a step yet. */
  left = 0;
  /** Seconds in one step of the rules. */
  step: number;
  /** What the button goes through. */
  speeds: number[];
  /** The speed has changed. `slow`: not by the player, the phone could not keep up. */
  changed: (speed: number, slow: boolean) => void;
  private frames = 0;
  private secs = 0;
  constructor(step: number, speeds: number[], changed: Clock["changed"] = () => {}) {
    this.step = step;
    this.speeds = speeds;
    this.changed = changed;
  }
  set(speed: number, slow = false) {
    this.frames = this.secs = 0;
    if (speed === this.speed) return;
    this.speed = speed;
    this.changed(speed, slow);
  }
  next() {
    this.set(this.speeds[(this.speeds.indexOf(this.speed) + 1) % this.speeds.length]);
  }
  /** A frame took `dt` seconds: how many steps are due? `k` is for slow motion. */
  take(dt: number, k = 1) {
    this.left += Math.min(dt, 0.05) * this.speed * k;
    let n = 0;
    while (this.left >= this.step) {
      this.left -= this.step;
      n++;
    }
    if (this.speed > 1) {
      this.frames++;
      this.secs += Math.min(dt, 0.25);
      /* two seconds with fewer than 24 frames in each of them */
      if (this.secs >= 2) {
        if (this.frames < 48) this.set(1, true);
        this.frames = this.secs = 0;
      }
    }
    return n;
  }
}
/** Shows the speed on its button: the number, and gold when it is not the normal one. */
export const showSpeed = (button: HTMLElement, speed: number) => {
  button.querySelector("b")!.textContent = t("{n}x", { n: speed });
  button.setAttribute("aria-pressed", String(speed > 1));
  button.setAttribute("aria-label", t("Game speed, now {n}x", { n: speed }));
};
