// The 3D view: one slide, two rings, and one camera for each player. The second player sits opposite, so that half is upside down.
import { clamp, still, t } from "../../../shared/kit.ts";
import { T, copy, forget, shadow, sprite } from "../../../shared/solid.ts";
import { LOOKS, type Look } from "./look";
import {
  arch,
  arrow,
  balloons,
  cloth,
  duck,
  figure,
  flag,
  jet,
  lamp,
  pad,
  props,
  sparkler,
  torch,
  type Figure,
} from "./models";
import { HARD_FALL, douses, guess, windAt, type Race, type Rider } from "./race";
import { SHORT, STEP, bowl, downTo, place, spotAt, under, type Fork, type Slide, type Spot } from "./slide";

interface View {
  cam: any;
  h: number;
  x: number;
  y: number;
  z: number;
  tilt: number;
  shake: number;
  mark: any;
  look: string;
}
let ren: any,
  scene: any,
  dome: any,
  sea: any,
  hemi: any,
  sun: any,
  here: any = null,
  slide: Slide,
  film: any,
  figures: Figure[] = [],
  shades: any[] = [],
  tags = new Map<string, any>(),
  ducks: { o: any; k: number }[] = [],
  /** The three sparklers of each figure. */
  sparks: { g: any; star: any }[][] = [],
  flags: any[] = [],
  /** The dots of the flight ahead, and the balloons that bring somebody back. */
  way: any,
  bunches: any[] = [],
  clock = 0,
  solo = false;
const views: View[] = [];

export const init = (cv: HTMLCanvasElement) => {
  ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  ren.setScissorTest(true);
  ren.autoClear = false;
  scene = new T.Scene();
  scene.fog = new T.Fog("#fff", 70, 260);
  hemi = new T.HemisphereLight("#ffffff", "#c9c2e8", 2.2);
  sun = new T.DirectionalLight("#fff6e0", 1.7);
  sun.position.set(0.5, 1, 0.35);
  scene.add(hemi, sun);
  dome = new T.Mesh(
    new T.SphereGeometry(300, 20, 14),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -1;
  sea = new T.Mesh(new T.CircleGeometry(290, 40), new T.MeshBasicMaterial({ color: "#1c8fc9" }));
  sea.rotation.x = -Math.PI / 2;
  scene.add(dome, sea);
  figures = [0, 1, 2].map(figure);
  shades = figures.map(() => shadow(0.95));
  sparks = figures.map((f) =>
    [-0.42, 0, 0.42].map((x) => {
      const s = sparkler();
      s.g.position.set(x, 0.5, 0.72);
      s.g.rotation.set(0.5, 0, -x * 0.5);
      f.body.add(s.g);
      return s;
    }),
  );
  for (const f of figures) scene.add(f.g);
  for (const s of shades) scene.add(s);
  for (let i = 0; i < 2; i++) {
    const mark = new T.Mesh(
      new T.RingGeometry(1.1, 1.75, 28),
      new T.MeshBasicMaterial({ transparent: true, depthTest: false, fog: false }),
    );
    mark.rotation.x = -Math.PI / 2;
    mark.renderOrder = 6;
    scene.add(mark);
    views.push({
      cam: new T.PerspectiveCamera(60, 1, 0.2, 640),
      h: 0,
      x: 0,
      y: 0,
      z: 0,
      tilt: 0,
      shake: 0,
      mark,
      look: "",
    });
  }
  way = new T.InstancedMesh(
    new T.SphereGeometry(0.17, 8, 6),
    new T.MeshBasicMaterial({ color: "#ffffff", fog: false, depthTest: false, transparent: true }),
    40,
  );
  way.frustumCulled = false;
  way.renderOrder = 5;
  scene.add(way);
  bunches = [0, 1].map(() => {
    const b = balloons();
    b.visible = false;
    scene.add(b);
    return b;
  });
  dropsInit();
  size();
};
export const size = () => {
  ren.setPixelRatio(Math.min(between.dots(), 2));
  ren.setSize(innerWidth, innerHeight, false);
};
/** A name over the head. */
const tag = (name: string) => {
  if (!tags.has(name)) {
    const s = sprite("tag" + name, 2.6, (g) => {
      const size = (px: number) => (g.font = `800 ${px}px "Baloo 2", sans-serif`);
      size(25);
      /* a longer word gets smaller letters, the sign stays as it is */
      size(Math.min(25, (25 * 120) / g.measureText(name).width));
      g.textAlign = "center";
      g.fillStyle = "#1b2340";
      g.beginPath();
      g.roundRect(0, 44, 128, 40, 12);
      g.fill();
      g.fillStyle = "#fff";
      g.fillText(name, 64, 73);
    });
    scene.add(s);
    tags.set(name, s);
  }
  return tags.get(name);
};
/** The names are painted anew when they are shown next. */
export const words = () => {
  forget("tag");
  for (const t of tags.values()) scene.remove(t);
  tags.clear();
};
/** Where the half of a player is on the screen: x, y from the bottom, width, height, and whether it is upside down. */
export const half = (i: number, alone = solo): [number, number, number, number, boolean] => {
  const w = innerWidth,
    h = innerHeight;
  if (alone) return [0, 0, w, h, false];
  if (w > h) return [i ? w / 2 : 0, 0, w / 2, h, false];
  return [0, i ? h / 2 : 0, w, h / 2, !!i];
};

/* ---------- drops of water ---------- */
const MAX = 260,
  drops = Array.from({ length: MAX }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, s: 0 }));
let cloud: any,
  at = 0,
  dummy: any;
const dropsInit = () => {
  dummy = new T.Object3D();
  cloud = new T.InstancedMesh(new T.OctahedronGeometry(0.7, 0), new T.MeshBasicMaterial({ color: "#ffffff" }), MAX);
  cloud.frustumCulled = false;
  for (let i = 0; i < MAX; i++) cloud.setColorAt(i, new T.Color("#fff"));
  scene.add(cloud);
};
export const spray = (x: number, y: number, z: number, colors: string[], n: number, power: number, s = 0.2, up = 1) => {
  if (still) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7,
      u = Math.random();
    Object.assign(drops[at], {
      x,
      y,
      z,
      vx: Math.cos(a) * power * u,
      vy: (0.3 + Math.random()) * power * up,
      vz: Math.sin(a) * power * u,
      life: 0.4 + Math.random() * 0.6,
      s: s * (0.6 + Math.random() * 0.8),
    });
    cloud.setColorAt(at, new T.Color(colors[i % colors.length]));
    at = (at + 1) % MAX;
  }
  cloud.instanceColor.needsUpdate = true;
};
const fall = (dt: number) => {
  drops.forEach((p, i) => {
    p.life -= dt;
    p.vy -= 15 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 4) : 0);
    dummy.updateMatrix();
    cloud.setMatrixAt(i, dummy.matrix);
  });
  cloud.instanceMatrix.needsUpdate = true;
};

/* ---------- the slide ---------- */
/** The outline of the slide cut across: how far right, how high, and the colour from here to the next point. */
const across = (p: Spot, l: Look, stripe: boolean, gold: number): [number, number, string][] => {
  const line: [number, number, string][] = [],
    n = 8,
    tint = l.slide[stripe ? 0 : 1],
    rim = (side: number) => (gold === side ? "#ffd21f" : l.rim);
  for (let j = 0; j < n; j++) {
    const u = (j / n) * 2 * p.w - p.w;
    line.push([u, bowl(p, u), tint]);
  }
  const top = p.rim,
    w = p.w;
  return [
    ...line,
    [w, top, "#1b2340"],
    [w + 0.05, top + 0.06, rim(1)],
    [w + 0.3, top + 0.06, rim(1)],
    [w + 0.34, top - 0.22, "#1b2340"],
    [w + 0.3, top - 0.28, l.shell],
    [w * 0.6, -0.4, l.shell],
    [-w * 0.6, -0.4, l.shell],
    [-w - 0.3, top - 0.28, "#1b2340"],
    [-w - 0.34, top - 0.22, rim(-1)],
    [-w - 0.3, top + 0.06, rim(-1)],
    [-w - 0.05, top + 0.06, "#1b2340"],
  ];
};
const gutter = (sl: Slide, l: Look) => {
  const P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    c = new Map<string, any>(),
    color = (k: string) => {
      if (!c.has(k)) c.set(k, new T.Color(k));
      return c.get(k);
    },
    at = (p: Spot, r: number, y: number): [number, number, number] => [
      p.x + Math.cos(p.h) * r,
      p.y + y,
      p.z + Math.sin(p.h) * r,
    ],
    a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i + 2 < sl.spots.length; i += 2) {
    const p = sl.spots[i],
      q = sl.spots[i + 2];
    if (p.gap || q.gap) continue;
    const s = i * STEP,
      cut = sl.plan.gold ? sl.plan.cuts.find((k) => s > k.s - 7 && s < k.s + 4) : undefined,
      stripe = Math.floor(s / 3) % 2 === 0,
      one = across(p, l, stripe, cut?.side ?? 0),
      two = across(q, l, stripe, cut?.side ?? 0);
    for (let j = 0; j < one.length; j++) {
      const k = (j + 1) % one.length,
        A = at(p, one[j][0], one[j][1]),
        B = at(p, one[k][0], one[k][1]),
        D = at(q, two[j][0], two[j][1]),
        E = at(q, two[k][0], two[k][1]);
      a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      b.set(D[0] - A[0], D[1] - A[1], D[2] - A[2]);
      a.cross(b).normalize();
      P.push(...A, ...B, ...D, ...B, ...E, ...D);
      const col = color(one[j][2]);
      for (let v = 0; v < 6; v++) {
        N.push(a.x, a.y, a.z);
        C.push(col.r, col.g, col.b);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
};
/** The water that runs down: white strokes that move. */
const water = (sl: Slide) => {
  const P: number[] = [],
    U: number[] = [],
    I: number[] = [];
  let row = 0;
  for (let i = 0; i < sl.spots.length; i += 2) {
    const p = sl.spots[i];
    if (p.gap) continue;
    for (let j = 0; j <= 4; j++) {
      const u = (j / 4) * 1.5 * p.w - 0.75 * p.w;
      P.push(p.x + Math.cos(p.h) * u, p.y + bowl(p, u) + 0.05, p.z + Math.sin(p.h) * u);
      U.push(j / 4, (i * STEP) / 9);
    }
    if (row && !sl.spots[i - 2].gap)
      for (let j = 0; j < 4; j++) {
        const o = (row - 1) * 5 + j;
        I.push(o, o + 1, o + 5, o + 1, o + 6, o + 5);
      }
    row++;
  }
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    g.lineWidth = 2 + (i % 3);
    g.globalAlpha = 0.35 + (i % 3) * 0.15;
    const x = 10 + ((i * 53) % 110),
      y = (i * 37) % 100;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 2, y + 16 + (i % 4) * 5);
    g.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const m = new T.BufferGeometry();
  m.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  m.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  m.setIndex(I);
  return new T.Mesh(m, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }));
};
const poles = (sl: Slide, l: Look) => {
  const at: [number, number, number, number][] = [];
  for (let i = 12; i < sl.spots.length; i += 44) {
    const p = sl.spots[i];
    if (!p.gap && !under(sl, p.x, p.z, 1).some((q) => q.y < p.y - 3)) at.push([p.x, p.z, p.y - 0.3, 0.42]);
  }
  for (const p of sl.pads) if (!under(sl, p.x, p.z, 1).some((q) => q.y < p.y - 2)) at.push([p.x, p.z, p.y, 0.5]);
  const m = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 10),
    new T.MeshLambertMaterial({ color: l.pole }),
    at.length,
  );
  at.forEach(([x, z, h, r], i) => {
    dummy.position.set(x, h / 2, z);
    dummy.scale.set(r, h, r);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
  });
  m.frustumCulled = false;
  return m;
};
const drop = (o: any) =>
  o.traverse((m: any) => {
    if (m.userData.own) m.geometry.dispose();
  });
const paintSky = (l: Look) => {
  const g = dome.geometry,
    P = g.attributes.position,
    c: number[] = [],
    [top, mid, low] = l.sky.map((s) => new T.Color(s)),
    x = new T.Color();
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i) / 300;
    if (y > 0.28) x.copy(mid).lerp(top, clamp((y - 0.28) / 0.6, 0, 1));
    else x.copy(low).lerp(mid, clamp(y / 0.28, 0, 1));
    c.push(x.r, x.g, x.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  scene.fog.color.set(l.sky[2]);
  sea.material.color.set(l.water);
  hemi.intensity = 2.2 * l.light;
  sun.intensity = 1.7 * l.light;
};
/** The board before a fork: both ways as they are, seen from above and driven upwards, with what lies on them. */
const board = (c: CanvasRenderingContext2D, sl: Slide, f: Fork) => {
  c.fillStyle = "#fff3d6";
  c.strokeStyle = "#1b2340";
  c.lineWidth = 6;
  c.beginPath();
  c.roundRect(4, 4, 120, 120, 16);
  c.fill();
  c.stroke();
  const a = spotAt(sl, f.at),
    turn = (p: { x: number; z: number }): [number, number] => {
      const x = p.x - a.x,
        z = p.z - a.z;
      return [x * Math.cos(a.h) + z * Math.sin(a.h), -(x * Math.sin(a.h) - z * Math.cos(a.h))];
    },
    ways = [
      [f.at, f.join],
      [f.from, f.to],
    ].map(([from, to]) => {
      const line: [number, number][] = [];
      for (let s = from; s <= to; s += 2) line.push(turn(spotAt(sl, s)));
      return line;
    }),
    all = ways.flat(),
    [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))],
    [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))],
    /* wider than it is, so that one sees at a glance how far round the long way goes */
    k = Math.min(84 / (x1 - x0), 92 / (y1 - y0)),
    wide = Math.min(2.2, 84 / (x1 - x0) / k),
    on = ([x, y]: [number, number]): [number, number] => [
      64 + (x - (x0 + x1) / 2) * k * wide,
      64 + (y - (y0 + y1) / 2) * k,
    ];
  c.lineCap = c.lineJoin = "round";
  ways.forEach((line, i) => {
    for (const [w, color] of [
      [i ? 13 : 20, "#1b2340"],
      [i ? 7 : 14, i ? "#ffd21f" : "#4fb7e8"],
    ] as [number, string][]) {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.beginPath();
      for (const p of line) c.lineTo(...on(p));
      c.stroke();
    }
  });
  const dot = (x: number, y: number, r: number, color: string) => {
    c.fillStyle = color;
    c.strokeStyle = "#1b2340";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.stroke();
  };
  for (const t of sl.things) {
    if (!((t.s >= f.at && t.s < f.join) || (t.s >= f.from && t.s < f.to))) continue;
    const [x, y] = on(turn(spotAt(sl, t.s)));
    if (t.kind === "duck") {
      dot(x, y, 6, "#ffd23f");
      dot(x + 5, y - 6, 4, "#ffd23f");
    } else if (t.kind === "torch") {
      dot(x, y, 8, "#ff5a1f");
      c.fillStyle = "#ffe27a";
      c.beginPath();
      c.arc(x, y + 1, 4, 0, 7);
      c.fill();
    } else {
      /* a jet: an arrow forwards */
      c.strokeStyle = "#ffffff";
      c.lineWidth = 4;
      const q = on(turn(spotAt(sl, t.s + 4))),
        h = Math.atan2(q[1] - y, q[0] - x);
      for (const by of [0, -6]) {
        const u = x + Math.cos(h) * by,
          v = y + Math.sin(h) * by;
        c.beginPath();
        c.moveTo(u + Math.cos(h + 2.4) * 7, v + Math.sin(h + 2.4) * 7);
        c.lineTo(u, v);
        c.lineTo(u + Math.cos(h - 2.4) * 7, v + Math.sin(h - 2.4) * 7);
        c.stroke();
      }
    }
  }
};
/** Builds a slide with everything around it. */
export const load = (sl: Slide) => {
  if (here) {
    scene.remove(here);
    drop(here);
  }
  slide = sl;
  here = new T.Group();
  ducks = [];
  flags = [];
  const l = LOOKS[sl.plan.place],
    put = (o: any, p: { x: number; y: number; z: number; h?: number }, up = 0) => {
      o.position.set(p.x, p.y + up, p.z);
      if (p.h !== undefined) o.rotation.y = -p.h;
      here.add(o);
      return o;
    };
  paintSky(l);
  const body = gutter(sl, l);
  film = water(sl);
  body.userData.own = film.userData.own = true;
  here.add(body, film, poles(sl, l));
  sl.things.forEach((t, k) => {
    const p = place(sl, t.s, t.u);
    if (t.kind === "duck") ducks.push({ o: put(duck(), p), k });
    else if (t.kind === "torch") put(torch(), p);
    else {
      const j = put(jet(), p);
      j.rotation.order = "YXZ";
      j.rotation.x = -Math.atan(spotAt(sl, t.s).drop);
    }
  });
  for (const p of sl.pads) {
    /* it leans towards where it throws */
    const o = put(pad(p.r), p);
    o.rotation.order = "YXZ";
    o.rotation.y = -Math.atan2(p.to.x - p.x, p.z - p.to.z);
    o.rotation.x = -0.22;
  }
  /* a sign wherever one can leave the slide and land below */
  for (const c of [...sl.plan.cuts, ...(sl.plan.also ?? [])]) {
    const p = spotAt(sl, c.s),
      a = put(arrow(!!sl.plan.fire && douses(sl, c)), place(sl, c.s, c.side * (p.w + 0.3)));
    a.rotation.y = -p.h + (c.side > 0 ? 0 : Math.PI);
  }
  /* and a board where the two ways part */
  for (const f of sl.forks) {
    const p = place(sl, f.from, -f.side * SHORT);
    put(
      sprite(`fork ${sl.plan.id} ${f.at}`, 4.6, (c) => board(c, sl, f)),
      p,
      3.5,
    );
  }
  const every = sl.plan.place === "night" ? 8 : 0;
  if (every)
    for (let s = 6; s < sl.length - 6; s += every)
      if (!spotAt(sl, s).gap) for (const side of [-1, 1]) put(lamp(), place(sl, s, side * (spotAt(sl, s).w + 0.2)));
  if (sl.plan.wind)
    for (let s = 14; s < sl.length - 6; s += 26) {
      const side = (s / 26) % 2 < 1 ? -1 : 1,
        p = place(sl, s, side * (spotAt(sl, s).w + 0.3));
      put(flag(), p).rotation.y = 0;
      flags.push(put(cloth(), p, 2.5));
    }
  const end = place(sl, sl.length - 1.5, 0);
  put(arch(spotAt(sl, sl.length - 2).w), end);
  /* the pool at the end */
  const rim = copy("pool" + sl.pool.r, (g) => {
    const m = new T.Mesh(new T.TorusGeometry(sl.pool.r, 0.7, 8, 36));
    m.userData = { color: "#ffffff" };
    m.rotation.x = Math.PI / 2;
    g.add(m);
    for (let i = 0; i < 9; i++) {
      const s = new T.Mesh(new T.TorusGeometry(sl.pool.r, 0.72, 8, 6, 0.35));
      s.userData = { color: "#ff5a66", bare: true };
      s.rotation.x = Math.PI / 2;
      s.rotation.z = i * 0.698;
      g.add(s);
    }
  });
  rim.position.set(sl.pool.x, 0.25, sl.pool.z);
  here.add(rim);
  /* what stands around: a ring of things outside the slide, and some between its parts */
  let n = 7;
  const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647,
    xs = sl.spots.map((p) => p.x),
    zs = sl.spots.map((p) => p.z),
    mx = (Math.min(...xs) + Math.max(...xs)) / 2,
    mz = (Math.min(...zs) + Math.max(...zs)) / 2,
    far = Math.hypot(Math.max(...xs) - mx, Math.max(...zs) - mz),
    list = props[sl.plan.place];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4 + rnd(),
      d = i < 12 ? rnd() * far * 0.9 : far * (0.8 + rnd() * 0.9) + 14,
      x = mx + Math.sin(a) * d,
      z = mz + Math.cos(a) * d;
    if (
      sl.spots.some((p, k) => k % 6 === 0 && Math.hypot(p.x - x, p.z - z) < 13) ||
      Math.hypot(sl.pool.x - x, sl.pool.z - z) < 18
    )
      continue;
    const kind = Math.floor(rnd() * list.length),
      o = put(copy(sl.plan.place + kind, list[kind], 0.12), { x, y: 0, z, h: rnd() * 7 });
    o.scale.setScalar(0.8 + rnd() * 0.7);
  }
  const white = sl.plan.place === "night" ? "#3a3a86" : "#ffffff";
  for (let i = 0; i < 16; i++) {
    const c = copy(
      "cloud" + white,
      (k) => {
        for (const [x, y, r] of [
          [-4, 0, 3],
          [0, 1, 4.6],
          [4, 0, 3.4],
          [7, -0.4, 2],
        ]) {
          const m = new T.Mesh(new T.SphereGeometry(r, 9, 7));
          m.userData = { color: white, glow: true, bare: true };
          m.position.set(x, y, 0);
          m.scale.y = 0.75;
          k.add(m);
        }
      },
      0,
    );
    const a = i * 0.72 + rnd(),
      d = far + 60 + rnd() * 70;
    put(c, { x: mx + Math.sin(a) * d, y: 14 + rnd() * 70, z: mz + Math.cos(a) * d, h: a + Math.PI / 2 + 1.57 });
  }
  scene.add(here);
  for (const v of views) v.look = "";
};

/* ---------- a picture ---------- */
export interface Show {
  /** Which figure each rider is: 0 Ilse, 1 Otto, 2 the computer. */
  who: number[];
  alone: boolean;
  /** Names over their heads. The computer always has one. */
  names?: string[];
  /** How far between the last two steps of the race we are, 0 to 1. */
  part: number;
  was: { x: number; y: number; z: number; h: number }[];
  mood: "ready" | "race" | "end" | "menu";
  /** Everything moves, and nothing is drawn: for running ahead. */
  blind: boolean;
}
const tagOf = (show: Show, i: number) => {
  const name = show.names?.[i] ?? (show.who[i] === 2 ? t("Computer") : "");
  return name ? tag(name) : null;
};
const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const pose = (
  f: Figure,
  shade: any,
  r: Rider,
  p: { x: number; y: number; z: number; h: number },
  g: Race,
  mood: Show["mood"],
  i: number,
) => {
  const sl = g.slide;
  f.g.visible = shade.visible = true;
  f.g.position.set(p.x, p.y, p.z);
  f.g.rotation.order = "YXZ";
  f.g.rotation.y = -p.h - clamp(r.du * 0.05, -0.5, 0.5);
  const b = f.body;
  sparks[figures.indexOf(f)].forEach((s, k) => {
    s.g.visible = !!sl.plan.fire;
    s.star.visible = k < r.fire;
    s.star.rotation.z = clock * 9 + k;
    s.star.scale.setScalar(still ? 1 : 0.8 + Math.abs(Math.sin(clock * 23 + k * 2)) * 0.5);
  });
  let lift = -0.9 + Math.sin(clock * 9 + i) * 0.12;
  if (r.mode === "slide") {
    const s = spotAt(sl, r.s),
      e = 0.05,
      side = Math.atan2(bowl(s, r.u + e) - bowl(s, r.u - e), e * 2);
    f.g.rotation.z = side;
    f.g.rotation.x = -Math.atan(s.drop);
    b.rotation.y = r.dizzy ? b.rotation.y + 0.3 : turnTo(b.rotation.y, 0, 0.2);
    b.rotation.z = clamp(-r.du * 0.06, -0.4, 0.4);
    b.position.y = 0.02 + Math.sin(clock * 13 + i * 2) * 0.03;
    if (r.v > 21) lift = -0.35 + Math.sin(clock * 20) * 0.1;
    shade.position.set(p.x, p.y + 0.06, p.z);
    shade.visible = false;
  } else if (r.mode === "air") {
    f.g.rotation.z = turnTo(
      f.g.rotation.z,
      clamp((Math.cos(r.view) * (r.vx - r.tx) + Math.sin(r.view) * (r.vz - r.tz)) * 0.04, -0.5, 0.5),
      0.2,
    );
    f.g.rotation.x = clamp(r.vy * 0.03, -0.3, 0.3);
    lift = -0.2 + Math.sin(clock * 24) * 0.25;
    const low = under(sl, p.x, p.z).filter((q) => q.y < p.y + 0.3);
    shade.position.set(p.x, (low.length ? Math.max(...low.map((q) => q.y)) : 0) + 0.1, p.z);
  } else if (r.mode === "splash") {
    f.g.rotation.set(Math.sin(clock * 5) * 0.12, -p.h, Math.sin(clock * 4) * 0.16);
    b.rotation.set(0, 0, 0);
    lift = 0.35;
    shade.visible = false;
    const up = bunches[i];
    up.visible = r.t > 0.25;
    up.position.set(p.x, p.y + 1.5, p.z);
    up.scale.setScalar(Math.min(1, (r.t - 0.25) * 6));
    up.rotation.z = Math.sin(clock * 4) * 0.1;
  } else {
    f.g.rotation.set(0, -p.h + Math.PI * Math.min(1, r.t * 2), 0);
    /* on into the pool, next to each other */
    const k = Math.min(1, r.t * 1.6),
      h = sl.spots[sl.spots.length - 1].h,
      u = solo && g.riders[1]?.mode !== "done" ? 0 : i ? 1.5 : -1.5;
    f.g.position.set(
      p.x + (sl.pool.x + Math.cos(h) * u - p.x) * k,
      0.1 + Math.abs(Math.sin(r.t * 5)) * 0.25,
      p.z + (sl.pool.z + Math.sin(h) * u - p.z) * k,
    );
    lift = -0.25 + Math.sin(clock * 14) * 0.3;
    shade.visible = false;
  }
  if (mood === "ready") lift = -0.7 + Math.sin(clock * 5 + i) * 0.25;
  f.arms.forEach((a, k) => {
    a.rotation.z = (k ? 1 : -1) * lift;
    a.rotation.x = Math.sin(clock * 11 + k * 2 + i) * 0.12;
  });
  f.head.rotation.y = Math.sin(clock * 1.7 + i) * 0.12;
};
const COLORS: Record<string, string> = {
  slide: "#3ddc5a",
  pad: "#3ddc5a",
  pool: "#3ddc5a",
  high: "#ff3b4e",
  water: "#ff3b4e",
};
const tint = (m: any, color: string) => {
  if (m.userData.is !== color) m.color.set((m.userData.is = color));
};
/** Where each rider in the air is going to end up: what the page says about it. */
export const ahead: ({ on: string; gain: number; out: boolean } | null)[] = [null, null];
export const draw = (g: Race, dt: number, show: Show) => {
  clock += dt;
  solo = show.alone;
  for (const f of figures) f.g.visible = false;
  for (const s of shades) s.visible = false;
  for (const t of tags.values()) t.visible = false;
  for (const b of bunches) b.visible = false;
  const at = g.riders.map((r, i) => {
    const w = show.was[i] ?? r,
      jump = Math.hypot(r.x - w.x, r.y - w.y, r.z - w.z) > 3,
      k = jump ? 1 : show.part;
    return { x: w.x + (r.x - w.x) * k, y: w.y + (r.y - w.y) * k, z: w.z + (r.z - w.z) * k, h: turnTo(w.h, r.h, k) };
  });
  g.riders.forEach((r, i) => {
    pose(figures[show.who[i]], shades[show.who[i]], r, at[i], g, show.mood, i);
    const t = tagOf(show, i);
    if (t) {
      t.visible = true;
      t.position.set(at[i].x, at[i].y + 3.1, at[i].z);
    }
    if (r.mode === "slide" && r.v > 6 && !still && show.mood === "race") {
      const back = at[i];
      if (Math.random() < dt * 34)
        spray(
          back.x - Math.sin(back.h) * 0.8,
          back.y + 0.3,
          back.z + Math.cos(back.h) * 0.8,
          ["#ffffff", "#bfeaff"],
          1,
          r.v * 0.16,
          0.16,
        );
    }
  });
  for (const d of ducks) {
    const gone = g.gone[d.k],
      t = slide.things[d.k];
    d.o.visible = gone <= 0.01 || gone > 2.4;
    const p = place(slide, t.s, t.u),
      fly = gone > 0.01 ? 3 - gone : 0;
    d.o.position.set(p.x, p.y + Math.sin(clock * 3 + d.k) * 0.06 + fly * 9 - fly * fly * 6, p.z);
    d.o.rotation.y = -p.h + Math.PI + Math.sin(clock * 1.3 + d.k) * 0.5 + fly * 12;
  }
  const wind = windAt(slide, g.time);
  for (const f of flags) {
    f.rotation.y =
      turnTo(f.rotation.y, wind > 0 ? -Math.PI / 2 : Math.PI / 2, 1 - Math.exp(-dt * 4)) +
      Math.sin(clock * 9 + f.position.x) * 0.03;
  }
  if (!still) film.material.map.offset.y += dt * 1.6;
  fall(dt);
  const n = show.alone ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const v = views[i],
      r = g.riders[i],
      p = at[i],
      [x, y, w, h, turned] = half(i, show.alone),
      air = r.mode === "air";
    const goal = r.mode === "slide" ? spotAt(slide, r.s + 5).h : r.mode === "done" ? v.h : air ? r.view : p.h,
      fresh = v.look !== r.mode && (v.look === "" || (v.look === "splash" && r.mode === "slide")),
      soft = fresh ? 1 : 1 - Math.exp(-dt * (air ? 7 : 6));
    v.h = fresh ? goal : turnTo(v.h, goal, soft);
    v.tilt += ((air ? 1 : r.mode === "splash" ? 0.3 : 0) - v.tilt) * (fresh ? 1 : 1 - Math.exp(-dt * 4));
    v.look = r.mode;
    const back = 5.6 + v.tilt * 1.6 + (w / h < 0.75 ? 1.6 : 0),
      up = 3.1 + v.tilt * 6.4,
      px = p.x - Math.sin(v.h) * back,
      py = Math.max(1.6, p.y + up),
      pz = p.z + Math.cos(v.h) * back,
      k = fresh ? 1 : 1 - Math.exp(-dt * 16);
    v.x += (px - v.x) * k;
    v.y += (py - v.y) * k;
    v.z += (pz - v.z) * k;
    v.shake = Math.max(0, v.shake - dt * 2.4);
    const q = still ? 0 : v.shake * v.shake * 0.4;
    v.cam.position.set(v.x + (Math.random() - 0.5) * q, v.y + (Math.random() - 0.5) * q, v.z);
    v.cam.up.set(0, 1, 0);
    v.cam.lookAt(p.x + Math.sin(v.h) * 6, p.y + 0.9 - v.tilt * 9.5, p.z - Math.cos(v.h) * 6);
    if (turned) v.cam.rotateZ(Math.PI);
    const fov = (w / h < 0.75 ? 72 : 58) + clamp((r.v - 18) * 0.9, 0, 9);
    if (Math.abs(v.cam.fov - fov) > 0.05 || v.cam.aspect !== w / h) {
      v.cam.fov += (fov - v.cam.fov) * Math.min(1, dt * 5 + (v.cam.aspect !== w / h ? 1 : 0));
      v.cam.aspect = w / h;
      v.cam.updateProjectionMatrix();
    }
    const to = air && show.mood !== "menu" ? guess(slide, r, g.time) : null;
    for (const o of views) o.mark.visible = false;
    const out = !!to && to.on === "slide" && r.fire > 0 && r.top - to.y + 0.25 > HARD_FALL;
    ahead[i] = to && { on: to.on, gain: downTo(slide, to.s) - downTo(slide, r.left), out };
    way.visible = !!to;
    if (to) {
      v.mark.visible = true;
      v.mark.position.set(to.x, to.y + 0.25, to.z);
      v.mark.scale.setScalar(1 + Math.sin(clock * 10) * 0.08);
      tint(v.mark.material, out ? "#39a7ff" : COLORS[to.on]);
      tint(way.material, out ? "#39a7ff" : COLORS[to.on]);
      way.count = Math.min(40, to.way.length);
      for (let k = 0; k < way.count; k++) {
        dummy.position.set(...to.way[k]);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        way.setMatrixAt(k, dummy.matrix);
      }
      way.instanceMatrix.needsUpdate = true;
    }
    /* somebody between me and my camera would fill the picture */
    const near = g.riders.map((_, k) => k !== i && Math.hypot(at[k].x - v.x, at[k].y + 1 - v.y, at[k].z - v.z) < 4.6),
      hidden: any[] = [];
    near.forEach((yes, k) => {
      if (!yes) return;
      for (const o of [figures[show.who[k]].g, shades[show.who[k]], tagOf(show, k)])
        if (o?.visible) {
          o.visible = false;
          hidden.push(o);
        }
    });
    for (let k = 0; k < g.riders.length; k++) {
      /* a name stays about as large on the screen, also over somebody right in front */
      const t = tagOf(show, k);
      if (!t) continue;
      t.userData.size ??= t.scale.clone();
      t.scale.copy(t.userData.size).multiplyScalar(clamp(Math.hypot(at[k].x - v.x, at[k].z - v.z) / 12, 0.35, 1.6));
    }
    for (const { o } of ducks)
      if (o.visible && Math.hypot(o.position.x - v.x, o.position.y - v.y, o.position.z - v.z) < 4.2) {
        o.visible = false;
        hidden.push(o);
      }
    dome.position.set(v.x, 0, v.z);
    sea.position.set(v.x, 0, v.z);
    if (!show.blind) {
      ren.setViewport(x, y, w, h);
      ren.setScissor(x, y, w, h);
      ren.clear();
      ren.render(scene, v.cam);
    }
    for (const o of hidden) o.visible = true;
  }
};
export const shake = (i: number, n: number) => {
  if (views[i]) views[i].shake = Math.min(1, views[i].shake + n);
};
export const stats = () => ({
  calls: ren.info.render.calls,
  triangles: ren.info.render.triangles,
  frame: ren.info.render.frame,
});
