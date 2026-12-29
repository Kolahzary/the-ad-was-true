// Trails: a line through some corners becomes a path that can be walked along.
import { clamp, hyp, lerp } from "../../../shared/maths.ts";

const makePath = (pts) => {
  // sampled every 2 units
  const o = [];
  let [x0, y0] = pts[0],
    left = 0;
  for (const [x, y] of pts.slice(1)) {
    const L = hyp(x - x0, y - y0);
    for (let s = left; s < L; s += 2) {
      o.push([lerp(x0, x, s / L), lerp(y0, y, s / L)]);
      left = s + 2 - L;
    }
    x0 = x;
    y0 = y;
  }
  return { p: o, len: (o.length - 1) * 2 };
};
/** Rounds the corners. */
const round = (pts, r) => {
  const o = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i],
      [cx, cy] = pts[i + 1],
      l1 = hyp(ax - bx, ay - by),
      l2 = hyp(cx - bx, cy - by);
    const p = [bx + ((ax - bx) / l1) * r, by + ((ay - by) / l1) * r],
      q = [bx + ((cx - bx) / l2) * r, by + ((cy - by) / l2) * r];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10,
        u = 1 - t;
      o.push([u * u * p[0] + 2 * u * t * bx + t * t * q[0], u * u * p[1] + 2 * u * t * by + t * t * q[1]]);
    }
  }
  o.push(pts.at(-1));
  return o;
};
/** A curve with two handles, for wasps. */
const curve = (a, b, c, d) =>
  [...Array(41)].map((_, i) => {
    const t = i / 40,
      u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
/** Where somebody is after d on a path, and which way they look. */
const at = (path, d) => {
  const i = clamp(d / 2, 0, path.p.length - 1.001),
    k = i | 0,
    a = path.p[k],
    b = path.p[k + 1];
  return [lerp(a[0], b[0], i - k), lerp(a[1], b[1], i - k), Math.atan2(b[1] - a[1], b[0] - a[0])];
};
export { at, curve, makePath, round };
