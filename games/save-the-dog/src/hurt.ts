// Which of the pups it happened to. The rules end the level for all of them, but say where it hit just before that.
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";

const HURT = new Set(["sting", "hurt", "flattened", "drown", "blasted", "burned"]);
type One = { position: Vec };
export const struck = <D extends One>(dogs: readonly D[], name: string, x: number, y: number): D | null =>
  HURT.has(name)
    ? dogs.reduce<D | null>(
        (a, d) =>
          !a || Math.hypot(d.position.x - x, d.position.y - y) < Math.hypot(a.position.x - x, a.position.y - y) ? d : a,
        null,
      )
    : null;
/** Nothing hits the one that falls off the page. */
export const fallen = <D extends One>(dogs: readonly D[]): D =>
  dogs.reduce((a, d) => (d.position.y < a.position.y ? d : a));
