// The finger draws a line, and the tunnel follows it as fast as earth can be moved: along the whole line, from the first point
// to the last, also when the finger is quicker than the tunnel or already gone.
import type { Dig, P } from "./rules.ts";

/** How fast the tunnel grows, in points a second. */
export const SPEED = 520;

export class Tunnel {
  /** What is still to dig. The first line begins where the tunnel is now. */
  private lines: P[][] = [];
  /** The finger is still drawing the last line. */
  private open = false;

  /** Where the tunnel is now, if there is something to dig. */
  get at(): P | null {
    return this.lines[0]?.[0] ?? null;
  }
  /** The rest of each line. */
  get rest(): readonly P[][] {
    return this.lines;
  }
  /** The finger comes down. */
  start(p: P) {
    this.lift();
    this.lines.push([p]);
    this.open = true;
  }
  move(p: P) {
    if (!this.open) return;
    const line = this.lines[this.lines.length - 1],
      last = line[line.length - 1];
    if (last[0] !== p[0] || last[1] !== p[1]) line.push(p);
  }
  /** The finger is gone. What it drew is still dug. */
  lift() {
    this.open = false;
  }
  /** The line being drawn was not meant: its rest is not dug. */
  cancel() {
    if (this.open) this.lines.pop();
    this.open = false;
  }
  stop() {
    this.lines = [];
    this.open = false;
  }
  /** Digs for so many seconds. Was there earth to take away, and did it meet rock? */
  dig(game: Dig, dt: number) {
    let go = SPEED * dt,
      some = false,
      hard = false;
    const touch = (p: P) => {
      if (game.dig(...p)) some = true;
      else if (game.solidAt(...p) > 2) hard = true;
    };
    if (this.at) touch(this.at);
    while (go > 0 && this.lines.length) {
      const line = this.lines[0];
      if (line.length === 1) {
        if (this.open && this.lines.length === 1) break;
        this.lines.shift();
        if (this.at) touch(this.at);
        continue;
      }
      const [a, b] = line,
        d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        k = Math.min(4, d, go);
      if (k >= d) line.shift();
      else line[0] = [a[0] + ((b[0] - a[0]) / d) * k, a[1] + ((b[1] - a[1]) / d) * k];
      touch(line[0]);
      go -= k;
    }
    return { some, hard };
  }
}
