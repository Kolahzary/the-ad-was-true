// The crowd and the drawn walls, with no drawing in here. x to the right, z towards the archers, in metres. Fixed steps and no luck: the same
// walls give the same run. Everybody walks along a map of the shortest ways, and pushes whoever is too close.
export type Point = [number, number];
/** One stake of a wall. */
export interface Post {
  x: number;
  z: number;
  hp: number;
  full: number;
  /** Which wall, and which stake of it. */
  line: number;
  i: number;
  push: number;
  /** Somebody with a hammer is at it. */
  hit: boolean;
  /** How hard they press, evened out over a moment. */
  load: number;
  up: boolean;
  /** The next stake of the same wall, if it stands. */
  to: Post | null;
}
export interface Rock {
  x: number;
  z: number;
  r: number;
}
/** From z to z: whoever wades is slow, and no stake holds in it. */
export interface Stream {
  from: number;
  to: number;
  slow: number;
}
/** How fast somebody wades through a pond. */
export const WADE = 0.5;
/** Fire on the ground. It takes whoever walks through it, but only so many in a second. No stake holds in it. */
export interface Ember {
  x: number;
  z: number;
  r: number;
  /** How many in a second. */
  takes: number;
  /** After so many it has burnt down. */
  lasts?: number;
}
export interface Field {
  n: number;
  /** Where the first ones stand. */
  from: number;
  speed: number;
  strong: number;
  rocks?: Rock[];
  stream?: Stream;
  embers?: Ember[];
  /** Whoever wades through one is slow, and wet: the fire can't take him any more. The stream makes wet, too. No stake holds in it. */
  ponds?: Rock[];
  /** Nobody stands nearer to the middle than this: two crowds instead of one. */
  split?: number;
}
export const X0 = -14,
  Z0 = -46,
  CELL = 0.5,
  NX = 56,
  NZ = 108,
  /** Behind this line they are past the archers. */
  GOAL = 3,
  DT = 1 / 30,
  /** Half as wide as somebody, the way from stake to stake, half as thick as a stake. */
  R = 0.31,
  GAP = 0.42,
  THICK = 0.2,
  /** Nobody gets further than this in one step, however hard they are pushed. */
  FAST = 0.1,
  /** What wood bears. */
  BEARS = 12,
  /** What an axe takes from a stake in a second. */
  CHOP = 14,
  /** And what a hammer takes, for as long as its man stands before it. */
  POUND = 14,
  CELLS = NX * NZ;
const XMAX = X0 + NX * CELL,
  ZMAX = Z0 + NZ * CELL,
  /** Wood can be gone through too, but it counts as a very long way round. */
  THROUGH = 5000,
  at = (x: number, z: number) => (((z - Z0) / CELL) | 0) * NX + (((x - X0) / CELL) | 0),
  safe = (x: number, z: number) => at(Math.max(X0, Math.min(XMAX - 0.01, x)), Math.max(Z0, Math.min(ZMAX - 0.01, z))),
  inside = (i: number, j: number) => i >= 0 && j >= 0 && i < NX && j < NZ;
/** Half the width of the land: hedges on both sides, wider towards the top. */
export const HALF = (z: number) => Math.min(13.6, 5.7 + Math.max(0, -z - 5) * 0.5);

/** A finger's line as stakes with the same distance: smoothed, no longer than the wood that is left, and none in the stream in a pond or in a fire. */
export const stakes = (line: Point[], wood = 1e9, stream?: Stream, holes: Rock[] = []) => {
  let p: Point[] = line.map(([x, z]) => [x, z]);
  for (let n = 0; n < 2; n++)
    p = p.map((q, i) =>
      i && i < p.length - 1
        ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4]
        : q,
    );
  const wet = (x: number, z: number) =>
      (!!stream && z > stream.from && z < stream.to) || holes.some((f) => Math.hypot(x - f.x, z - f.z) < f.r),
    out: Point[] = p.length && !wet(...p[0]) ? [p[0]] : [];
  let need = GAP,
    used = 0;
  for (let i = 1; i < p.length; i++) {
    let [ax, az] = p[i - 1];
    const [bx, bz] = p[i];
    let d = Math.hypot(bx - ax, bz - az);
    while (d >= need && used + GAP <= wood) {
      const k = need / d;
      ax += (bx - ax) * k;
      az += (bz - az) * k;
      d -= need;
      need = GAP;
      if (wet(ax, az)) continue;
      out.push([ax, az]);
      used += GAP;
    }
    need -= d;
    if (need <= 0) need = 1e-6;
  }
  return { list: out, used };
};

const side = (ax: number, az: number, bx: number, bz: number, x: number, z: number) =>
    (bx - ax) * (z - az) - (bz - az) * (x - ax),
  /** Do the two pieces cut each other? */
  over = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) =>
    side(ax, az, bx, bz, cx, cz) * side(ax, az, bx, bz, dx, dz) <= 0 &&
    side(cx, cz, dx, dz, ax, az) * side(cx, cz, dx, dz, bx, bz) <= 0;

export class Crowd {
  t = 0;
  n: number;
  x: Float32Array;
  z: Float32Array;
  vx: Float32Array;
  vz: Float32Array;
  /** Where they were one step ago: the picture lies in between. */
  ox: Float32Array;
  oz: Float32Array;
  on: Uint8Array;
  /** How fast somebody is beside the others, and how hard he pushes against wood. */
  pace: Float32Array;
  weight: Float32Array;
  /** Goes straight on, whatever stands in his way. */
  straight: Uint8Array;
  /** Has been in the water. */
  wet: Uint8Array;
  posts: Post[] = [];
  speed: number;
  through = 0;
  broken = 0;
  /** When the first stake broke, and when the first one came through. */
  first = 0;
  came = 0;
  /** No way round is left, now or once: then they take their axes, and stay angry. */
  shut = false;
  angry = false;
  field = new Float32Array(CELLS);
  private wall = new Uint8Array(CELLS);
  private grass = new Uint8Array(CELLS);
  private stone: Rock[][] = Array.from({ length: CELLS }, () => []);
  private near: Post[][] = Array.from({ length: CELLS }, () => []);
  private head = new Int32Array(CELLS);
  private next: Int32Array;
  private still: Float32Array;
  private sx: Float32Array;
  private sz: Float32Array;
  private dirty = true;
  private gx = 0;
  private gz = 0;
  l: Field;

  constructor(l: Field, walls: Point[][]) {
    this.l = l;
    const n = (this.n = l.n),
      f = () => new Float32Array(n);
    this.x = f();
    this.z = f();
    this.vx = f();
    this.vz = f();
    this.on = new Uint8Array(n).fill(1);
    this.pace = f().fill(1);
    this.weight = f().fill(1);
    this.straight = new Uint8Array(n);
    this.wet = new Uint8Array(n);
    this.still = f();
    this.next = new Int32Array(n);
    this.speed = l.speed;
    /* they stand over the whole width of the land, the middle a little in front */
    for (let i = 0, row = 0; i < n; row++) {
      const w = HALF(l.from - row * 0.6) - 0.35,
        m = Math.floor((2 * w) / 0.68);
      for (let c = 0; c < m && i < n; c++) {
        const u = ((c + 0.25 + (row % 2) * 0.5) / m) * 2 - 1,
          z = l.from - row * 0.6 - u * u * 2.6;
        if (l.split && (Math.abs(u * w) < l.split || this.rock(u * w, z, 0.5))) continue;
        this.x[i] = u * w + Math.sin(i * 12.9898) * 0.08;
        this.z[i] = z + Math.sin(i * 78.233) * 0.1;
        i++;
      }
    }
    walls.forEach((w, k) => this.plant(w, k));
    /* nobody stands in fresh wood */
    this.clear(this.posts, 4);
    this.ox = this.x.slice();
    this.oz = this.z.slice();
    this.sx = this.x.slice();
    this.sz = this.z.slice();
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const x = X0 + (i + 0.5) * CELL,
          z = Z0 + (j + 0.5) * CELL;
        this.grass[j * NX + i] = Math.abs(x) > HALF(z) + 0.3 || this.rock(x, z, 0.15) ? 1 : 0;
      }
    for (const r of l.rocks ?? [])
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++)
          if (Math.hypot(X0 + (i + 0.5) * CELL - r.x, Z0 + (j + 0.5) * CELL - r.z) < r.r + R + 0.6)
            this.stone[j * NX + i].push(r);
  }
  private rock(x: number, z: number, more: number) {
    return (this.l.rocks ?? []).some((r) => Math.hypot(x - r.x, z - r.z) < r.r + more);
  }
  private plant(w: Point[], line: number) {
    const strong = this.l.strong;
    w.forEach(([x, z], i) =>
      this.posts.push({ x, z, hp: strong, full: strong, line, i, push: 0, hit: false, load: 0, up: true, to: null }),
    );
  }
  /** Whoever stands in one of these stakes steps to the side he is on already. */
  private clear(posts: Post[], turns: number) {
    for (let n = 0; n < turns; n++)
      for (let i = 0; i < this.n; i++)
        for (const p of posts) {
          const dx = this.x[i] - p.x,
            dz = this.z[i] - p.z,
            m = R + THICK + 0.04,
            q = dx * dx + dz * dz;
          if (q >= m * m) continue;
          const d = Math.sqrt(q) || 1e-3;
          this.x[i] += (dx / d) * (m - d);
          this.z[i] += (dz / d) * (m - d);
        }
  }
  /** One more wall in the middle of it all. */
  add(w: Point[]) {
    const from = this.posts.length;
    this.plant(w, from ? this.posts[from - 1].line + 1 : 0);
    this.clear(this.posts.slice(from), 3);
    this.dirty = true;
  }

  /** How far it is to the archers, from every cell. */
  private map() {
    const { wall, grass, near, posts, field: f } = this;
    this.dirty = false;
    wall.fill(0);
    for (const c of near) c.length = 0;
    const nextOf = new Map<number, Post>();
    for (const p of posts) if (p.up) nextOf.set(p.line * 4096 + p.i, p);
    for (const p of posts) {
      p.to = null;
      if (!p.up) continue;
      const a = ((p.x - X0) / CELL) | 0,
        b = ((p.z - Z0) / CELL) | 0;
      for (let j = b - 1; j <= b + 1; j++)
        for (let i = a - 1; i <= a + 1; i++) if (inside(i, j)) near[j * NX + i].push(p);
      let q = nextOf.get(p.line * 4096 + p.i + 1) ?? null;
      /* over the stream there is no wall */
      if (q && Math.hypot(q.x - p.x, q.z - p.z) > GAP * 2) q = null;
      p.to = q;
      for (let k = 0; k < 4; k++) {
        const x = q ? p.x + ((q.x - p.x) * k) / 4 : p.x,
          z = q ? p.z + ((q.z - p.z) * k) / 4 : p.z;
        if (x > X0 && x < XMAX && z > Z0 && z < ZMAX) wall[at(x, z)] = 1;
      }
    }
    f.fill(1e9);
    const far: number[] = [],
      who: number[] = [],
      put = (d: number, c: number) => {
        let i = far.push(d) - 1;
        who.push(c);
        while (i) {
          const u = (i - 1) >> 1;
          if (far[u] <= d) break;
          far[i] = far[u];
          who[i] = who[u];
          i = u;
        }
        far[i] = d;
        who[i] = c;
      },
      g = ((GOAL - Z0) / CELL) | 0;
    for (let j = g; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        f[j * NX + i] = 0;
        if (j === g) put(0, j * NX + i);
      }
    while (far.length) {
      const d = far[0],
        c = who[0],
        ld = far.pop()!,
        lc = who.pop()!;
      if (far.length) {
        let i = 0;
        for (;;) {
          let k = 2 * i + 1;
          if (k >= far.length) break;
          if (k + 1 < far.length && far[k + 1] < far[k]) k++;
          if (far[k] >= ld) break;
          far[i] = far[k];
          who[i] = who[k];
          i = k;
        }
        far[i] = ld;
        who[i] = lc;
      }
      if (d > f[c]) continue;
      const i = c % NX,
        j = (c / NX) | 0;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          if ((!a && !b) || !inside(i + a, j + b)) continue;
          const e = (j + b) * NX + i + a;
          if (grass[e] || (a && b && (wall[c + a] || wall[c + b * NX]))) continue;
          const v = Math.fround(d + (a && b ? 1.414 : 1) + (wall[e] ? THROUGH : 0));
          if (v < f[e] - 1e-4) {
            f[e] = v;
            put(v, e);
          }
        }
    }
    this.shut = false;
    for (const x of this.l.split ? [-this.l.split - 1.5, this.l.split + 1.5] : [0])
      if (f[at(x, -20)] >= THROUGH) this.shut = true;
    this.angry ||= this.shut;
  }
  /** Downhill on the map, from here. */
  private read(x: number, z: number) {
    const f = this.field,
      i = Math.max(0, Math.min(NX - 1, ((x - X0) / CELL) | 0)),
      j = Math.max(0, Math.min(NZ - 1, ((z - Z0) / CELL) | 0)),
      c = j * NX + i,
      here = f[c];
    let gx = 0,
      gz = 0;
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) {
        if ((!a && !b) || !inside(i + a, j + b)) continue;
        const d = here - f[c + b * NX + a];
        if (d <= 0 || d >= 1e8) continue;
        const w = d / (a && b ? 2 : 1);
        gx += a * w;
        gz += b * w;
      }
    const l = Math.hypot(gx, gz);
    this.gx = l > 1e-6 ? gx / l : 0;
    this.gz = l > 1e-6 ? gz / l : 1;
  }
  /** Somebody who is stuck looks properly: the best place close by with no wood between it and him. The cells are half a metre wide, so in a
      corner his own can belong to the other side of the wall. */
  private look(x: number, z: number) {
    const i = ((x - X0) / CELL) | 0,
      j = ((z - Z0) / CELL) | 0,
      wood = new Set<Post>();
    for (let b = -3; b <= 3; b++)
      for (let a = -3; a <= 3; a++)
        if (inside(i + a, j + b)) for (const p of this.near[(j + b) * NX + i + a]) wood.add(p);
    let best = 1e8;
    for (let b = -3; b <= 3; b++)
      for (let a = -3; a <= 3; a++) {
        const c = (j + b) * NX + i + a;
        if (!inside(i + a, j + b) || this.wall[c] || this.grass[c]) continue;
        const X = X0 + (i + a + 0.5) * CELL,
          Z = Z0 + (j + b + 0.5) * CELL,
          d = Math.hypot(X - x, Z - z),
          v = this.field[c] + d / CELL;
        if (v >= best || d < 0.3) continue;
        let free = true;
        for (const p of wood)
          if (p.to?.up && over(x, z, X, Z, p.x, p.z, p.to.x, p.to.z)) {
            free = false;
            break;
          }
        if (!free) continue;
        best = v;
        this.gx = (X - x) / d;
        this.gz = (Z - z) / d;
      }
  }

  step() {
    if (this.dirty) this.map();
    this.t += DT;
    const { x, z, vx, vz, on, ox, oz, n, still, sx, sz, near, posts } = this,
      stream = this.l.stream,
      ponds = this.l.ponds ?? [],
      fast = this.speed * (this.angry && !this.shut ? 1.35 : 1);
    ox.set(x);
    oz.set(z);
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue;
      this.gx = 0;
      this.gz = 1;
      const here = z[i] > Z0 + 1;
      if (here && !this.straight[i]) this.read(x[i], z[i]);
      /* a second on the same spot beside wood, then three seconds with open eyes */
      if (Math.abs(x[i] - sx[i]) + Math.abs(z[i] - sz[i]) > 0.3) {
        sx[i] = x[i];
        sz[i] = z[i];
        if (still[i] < 1) still[i] = 0;
      }
      if (still[i] > 0 || (here && near[at(x[i], z[i])].length)) {
        still[i] += DT;
        if (still[i] > 4) still[i] = 0;
        else if (still[i] > 1 && !this.straight[i]) this.look(x[i], z[i]);
      }
      let v = fast * this.pace[i] * (0.88 + 0.24 * ((i * 0.618) % 1));
      if (stream && z[i] > stream.from && z[i] < stream.to) {
        v *= stream.slow;
        this.wet[i] = 1;
      }
      for (const p of ponds)
        if (Math.hypot(x[i] - p.x, z[i] - p.z) < p.r) {
          v *= WADE;
          this.wet[i] = 1;
        }
      vx[i] += (this.gx * v - vx[i]) * 0.2;
      vz[i] += (this.gz * v - vz[i]) * 0.2;
      x[i] += vx[i] * DT;
      z[i] += vz[i] * DT;
    }
    for (const p of posts) {
      p.push = 0;
      p.hit = false;
    }
    for (let turn = 0; turn < 3; turn++) this.apart();
    /* pushed or not, nobody is faster than a run, and nobody ends a step on the other side of standing wood */
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue;
      const mx = x[i] - ox[i],
        mz = z[i] - oz[i],
        m = Math.hypot(mx, mz),
        most = FAST * Math.max(1, this.pace[i]);
      if (m > most) {
        x[i] = ox[i] + (mx * most) / m;
        z[i] = oz[i] + (mz * most) / m;
      }
      for (const p of near[safe(x[i], z[i])])
        if (p.to && over(ox[i], oz[i], x[i], z[i], p.x, p.z, p.to.x, p.to.z)) {
          p.push += 0.05 * this.weight[i];
          x[i] = ox[i];
          z[i] = oz[i];
          vx[i] *= 0.3;
          vz[i] *= 0.3;
          break;
        }
    }
    /* wood gives way only where they really press: a hand that brushes along does nothing */
    for (const p of posts) {
      if (!p.up) continue;
      p.load = this.t < 1.5 ? 0 : p.load * 0.9 + (p.push / DT) * 0.1;
      if (p.load > BEARS) p.hp -= (p.load - BEARS) * DT;
      if (this.angry && p.load > 1.5) p.hp -= CHOP * DT;
      if (p.hit) p.hp -= POUND * DT;
      if (p.hp > 0) continue;
      p.up = false;
      this.broken++;
      this.dirty = true;
      this.first ||= this.t;
    }
    for (let i = 0; i < n; i++)
      if (on[i] && z[i] > GOAL) {
        on[i] = 0;
        this.through++;
        this.came ||= this.t;
      }
  }
  /** Whoever is too close to somebody, to wood, to a rock or to the hedge is moved a little. */
  private apart() {
    const { x, z, on, head, next, n, near, stone } = this;
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue;
      const c = safe(x[i], z[i]);
      next[i] = head[c];
      head[c] = i;
    }
    const pair = (a: number, b: number) => {
      const dx = x[b] - x[a],
        dz = z[b] - z[a],
        q = dx * dx + dz * dz;
      if (q >= 4 * R * R || q < 1e-9) return;
      const d = Math.sqrt(q),
        k = ((2 * R - d) * 0.42) / d;
      x[a] -= dx * k;
      z[a] -= dz * k;
      x[b] += dx * k;
      z[b] += dz * k;
    };
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const c = j * NX + i;
        for (let a = head[c]; a >= 0; a = next[a]) {
          for (let b = next[a]; b >= 0; b = next[b]) pair(a, b);
          if (i + 1 < NX) for (let b = head[c + 1]; b >= 0; b = next[b]) pair(a, b);
          if (j + 1 >= NZ) continue;
          if (i) for (let b = head[c + NX - 1]; b >= 0; b = next[b]) pair(a, b);
          for (let b = head[c + NX]; b >= 0; b = next[b]) pair(a, b);
          if (i + 1 < NX) for (let b = head[c + NX + 1]; b >= 0; b = next[b]) pair(a, b);
        }
      }
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue;
      const h = HALF(z[i]);
      if (x[i] < -h) x[i] = -h;
      if (x[i] > h) x[i] = h;
      if (z[i] < Z0 || z[i] > ZMAX - 1) continue;
      const c = at(x[i], z[i]);
      for (const p of near[c]) {
        const dx = x[i] - p.x,
          dz = z[i] - p.z,
          m = R + THICK,
          q = dx * dx + dz * dz;
        if (q >= m * m) continue;
        const d = Math.sqrt(q) || 1e-3,
          k = m - d;
        x[i] += (dx / d) * k;
        z[i] += (dz / d) * k;
        p.push += k * this.weight[i];
        if (this.straight[i]) p.hit = true;
      }
      for (const r of stone[c]) {
        const dx = x[i] - r.x,
          dz = z[i] - r.z,
          d = Math.hypot(dx, dz) || 1e-3,
          k = r.r + R - d;
        if (k <= 0) continue;
        x[i] += (dx / d) * k;
        z[i] += (dz / d) * k;
      }
    }
  }
}
