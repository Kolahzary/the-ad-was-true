// The 3D view of one run: road, scenery, Og, what comes towards him, and everything that flies about.
import { clamp, still } from "../../../shared/kit.ts";
import { BLUE, ORANGE, inPlace, type World } from "./art";
import {
  T,
  badge,
  ball,
  beast,
  box,
  coinSprite,
  copy,
  egg,
  forgetWords,
  gate,
  heartSprite,
  hedge,
  hero,
  hoop,
  lavaRock,
  obstacle,
  pill,
  ring,
  rod,
  shadow,
  sideSprite,
  signs,
  throughSprite,
  snowball,
  type Hero,
} from "./models";
import { ageOf, halves, shift, slideX, wantAt, type Age, type Course, type Item, type Run } from "./sim";

export type Mood = "menu" | "ready" | "run" | "won" | "lost";
const LOOP = 134,
  ease = (t: number) => t * t * (3 - 2 * t),
  wide = 2.95;
interface Thing {
  t: Item;
  k: number;
  j: number;
  o: any;
  gone: boolean;
  landed?: boolean;
  rock?: any;
  ring?: any;
}
/** side: -1 or 1 if it is one half of a fork, else 0. */
interface Block {
  k: number;
  side: number;
  z: number;
  want: Age;
  o: any;
  bits: any[];
  signs: any[];
  act: null | { ok: boolean; t: number };
}

let ren: any,
  scene: any,
  cam: any,
  sun: any,
  road: any = null,
  back: any = null,
  look: World,
  heroes: Hero[] = [],
  me: Hero,
  cues: any[] = [],
  glow: any,
  ripple: any,
  dizzy: any;
let things: Thing[] = [],
  blocks: Block[] = [],
  slots: any[] = [],
  strips: any[] = [],
  boss: null | { o: any; z: number; from: number; t: number; ok: boolean; down: boolean } = null,
  kings: { o: any; k: number; z: number; t: number; act: null | boolean }[] = [],
  rings: { o: any; z: number }[] = [],
  ways: { o: any; z: number; end: number }[] = [],
  sides: any[] = [];
let clock = 0,
  front = 1,
  shake = 0,
  punch = 0,
  pop = 9,
  rippleT = 9,
  hurtT = 9,
  oops: null | { t: number; kind: Age } = null,
  swing = 9,
  base = 58,
  stride = 0;

export const init = (cv: HTMLCanvasElement) => {
  ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  scene = new T.Scene();
  scene.fog = new T.Fog("#fff", 48, 98);
  cam = new T.PerspectiveCamera(58, 1, 0.1, 190);
  scene.add(new T.HemisphereLight("#ffffff", "#d3b98a", 2.1));
  sun = new T.DirectionalLight("#fff3d6", 1.9);
  scene.add(sun);
  heroes = ([1, 2, 3, 4, 5] as Age[]).map(hero);
  for (const h of heroes) {
    h.g.visible = false;
    scene.add(h.g);
  }
  me = heroes[0];
  cues = signs();
  sides = [-1, 1].map(sideSprite);
  for (const c of [...cues, ...sides]) scene.add(c);
  glow = new T.Mesh(
    new T.RingGeometry(0.78, 1.02, 40),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  scene.add(glow);
  ripple = new T.Mesh(
    new T.TorusGeometry(1, 0.07, 8, 40),
    new T.MeshBasicMaterial({ color: "#ffffff", transparent: true }),
  );
  ripple.rotation.x = Math.PI / 2;
  scene.add(ripple);
  dizzy = new T.Group();
  for (let i = 0; i < 3; i++) {
    const b = copy("star", (g) => {
      ball(g, 0.12, "#ffd23f", 0, 0, 0, true);
    });
    b.position.set(Math.sin(i * 2.1) * 0.6, 0, Math.cos(i * 2.1) * 0.6);
    dizzy.add(b);
  }
  scene.add(dizzy);
  bitsInit();
  size();
};
export const size = () => {
  const w = innerWidth,
    h = innerHeight,
    a = w / h;
  ren.setPixelRatio(Math.min(between.dots(), 2));
  ren.setSize(w, h, false);
  cam.aspect = a;
  base = a < 0.75 ? clamp((2 * Math.atan(0.292 / a) * 180) / Math.PI, 50, 70) : 48;
  cam.updateProjectionMatrix();
};

/* ---------- confetti, sparks and rubble ---------- */
const MAX = 150,
  sparks = Array.from({ length: MAX }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, life: 0, s: 0, g: 0 }));
let cloud: any,
  at = 0;
const bitsInit = () => {
  cloud = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: "#ffffff" }), MAX);
  cloud.frustumCulled = false;
  const c = new T.Color("#fff");
  for (let i = 0; i < MAX; i++) cloud.setColorAt(i, c);
  scene.add(cloud);
};
export const burst = (
  x: number,
  y: number,
  z: number,
  colors: string[],
  n: number,
  power: number,
  scale = 0.16,
  gravity = 14,
) => {
  if (still) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) {
    const p = sparks[at],
      a = Math.random() * 7,
      u = Math.random();
    Object.assign(p, {
      x,
      y,
      z,
      vx: Math.cos(a) * power * u,
      vy: (0.35 + Math.random()) * power,
      vz: Math.sin(a) * power * u,
      life: 0.5 + Math.random() * 0.5,
      s: scale * (0.6 + Math.random() * 0.8),
      g: gravity,
    });
    cloud.setColorAt(at, new T.Color(colors[i % colors.length]));
    at = (at + 1) % MAX;
  }
  cloud.instanceColor.needsUpdate = true;
};
const dummyOf = () => (dummy ??= new T.Object3D());
let dummy: any;
const flySparks = (dt: number) => {
  const d = dummyOf();
  sparks.forEach((p, i) => {
    p.life -= dt;
    if (p.life > 0) {
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.06 && p.vy < 0) {
        p.y = 0.06;
        p.vy *= -0.35;
      }
    }
    d.position.set(p.x, p.y, p.z);
    d.rotation.set(p.life * 9, p.life * 7, 0);
    d.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 4) : 0);
    d.updateMatrix();
    cloud.setMatrixAt(i, d.matrix);
  });
  cloud.instanceMatrix.needsUpdate = true;
};

/* ---------- the place ---------- */
const prop = (w: World, kind: number) =>
  copy(`prop${w.name}${kind}`, (g) => {
    const pine = (green: string, cap = green) => {
      rod(g, 0.2, 0.8, "#7a4a2a", 0, 0.4, 0);
      rod(g, 1.1, 1.2, green, 0, 1.3, 0, 0.35);
      rod(g, 0.85, 1.1, cap, 0, 2.1, 0, 0.2);
      rod(g, 0.55, 0.9, cap, 0, 2.85, 0, 0.001);
    };
    const rocks = (a: string, b: string) => {
      egg(g, 1.5, 1.1, 1.3, a, 0, 0.35, 0);
      egg(g, 0.9, 0.7, 0.8, b, 0.8, 0.2, 0.3);
    };
    const flowers = (stem: string, colors: string[]) => {
      for (let i = 0; i < 5; i++) {
        const x = Math.sin(i * 2.4) * 0.7,
          z = Math.cos(i * 2.4) * 0.6,
          h = 0.45 + (i % 3) * 0.14;
        rod(g, 0.035, h, stem, x, h / 2, z);
        for (let p = 0; p < 5; p++)
          ball(g, 0.1, colors[i % colors.length], x + Math.sin(p * 1.257) * 0.13, h + Math.cos(p * 1.257) * 0.13, z);
        ball(g, 0.09, "#ffb52e", x, h, z + 0.07);
      }
    };
    if (w.name === "Meadow") {
      if (kind < 2) {
        rod(g, 0.24, 1.3, "#9a6536", 0, 0.65, 0, 0.17);
        ball(g, 1, kind ? "#57b84f" : "#4aa84a", 0, 2, 0);
        ball(g, 0.72, "#74cf5e", 0.45, 2.6, 0.25);
        ball(g, 0.62, "#57b84f", -0.65, 1.8, 0.35);
        if (kind)
          for (const [x, y, z] of [
            [0.3, 1.9, 0.95],
            [-0.5, 2.3, 0.7],
            [0.75, 2.4, 0.8],
          ])
            ball(g, 0.13, "#ff5a66", x, y, z);
      } else if (kind === 2) pine("#2f9461", "#3aa76d");
      else if (kind === 3) rocks("#b9b4c4", "#cbc6d6");
      else flowers("#3f9a43", ["#ff7a9c", "#ffffff", "#c98bff"]);
    }
    if (w.name === "Desert") {
      if (kind < 2) {
        pill(g, 0.32, 1.7, "#58a863", 0, 1.1, 0);
        for (const x of kind ? [-1, 1] : [1]) {
          const a = pill(g, 0.18, 0.4, "#58a863", x * 0.45, 1.1 + x * 0.15, 0);
          a.rotation.z = Math.PI / 2;
          pill(g, 0.18, 0.55, "#58a863", x * 0.78, 1.45 + x * 0.15, 0);
        }
        ball(g, 0.17, "#ff7a9c", 0, 2.35, 0);
      } else if (kind === 2) {
        const p = rod(g, 2, 2.4, "#e8b45c", 0, 1.2, 0, 0.001);
        void p;
        box(g, 0.7, 0.9, 0.3, "#8a5a2a", 0, 0.4, 1.3);
      } else if (kind === 3) rocks("#c98f48", "#d9a45b");
      else {
        egg(g, 0.8, 0.62, 0.7, "#fff3d6", 0, 0.32, 0);
        for (const x of [-0.17, 0.17]) egg(g, 0.18, 0.22, 0.1, "#4a3020", x, 0.36, 0.33);
        for (const x of [-1, 1]) {
          const h = rod(g, 0.09, 0.6, "#fff3d6", x * 0.55, 0.6, 0, 0.001);
          h.rotation.z = -x * 0.9;
        }
      }
    }
    if (w.name === "Snow") {
      if (kind < 3) pine(kind === 1 ? "#3f8f86" : "#2f7d6a", "#ffffff");
      else if (kind === 3) {
        ball(g, 0.75, "#ffffff", 0, 0.6, 0);
        ball(g, 0.55, "#ffffff", 0, 1.55, 0);
        ball(g, 0.4, "#ffffff", 0, 2.3, 0);
        const n = rod(g, 0.08, 0.45, "#ff8a1f", 0, 2.28, 0.55, 0.001);
        n.rotation.x = Math.PI / 2;
        for (const x of [-0.13, 0.13]) ball(g, 0.055, "#1b2340", x, 2.42, 0.36);
        hoop(g, 0.42, 0.1, "#e8463c", 0, 1.98, 0).rotation.x = Math.PI / 2;
        rod(g, 0.32, 0.4, "#27304f", 0, 2.8, 0);
        rod(g, 0.48, 0.07, "#27304f", 0, 2.62, 0);
      } else rocks("#dbeaff", "#ffffff");
    }
    if (w.name === "Night") {
      if (kind === 0) {
        rod(g, 0.09, 2.8, "#1b2340", 0, 1.4, 0);
        ball(g, 0.36, "#ffe27a", 0, 3, 0, true);
        rod(g, 0.34, 0.2, "#1b2340", 0, 3.36, 0, 0.08);
      } else if (kind < 4) {
        const h = 1.7 + kind * 0.55;
        box(g, 2, h, 1.7, ["", "#5a4f96", "#46427a", "#6b4a86"][kind], 0, h / 2, 0);
        const r = rod(g, 1.75, 1.2, kind === 2 ? "#3d6a8c" : "#a84a72", 0, h + 0.6, 0, 0.001);
        r.rotation.y = 0.78;
        for (const x of [-0.5, 0.5])
          for (const y of kind === 3 ? [0.4, 0.75] : [0.6]) box(g, 0.42, 0.5, 0.08, "#ffe27a", x, h * y, 0.86, true);
      } else pine("#24565a", "#2f6a68");
    }
    if (w.name === "Volcano") {
      if (kind < 2) {
        rod(g, 0.26, 1.9, "#2b1d26", 0, 0.95, 0, 0.1);
        for (const x of [-1, 1]) {
          const b = rod(g, 0.11, 1.1, "#2b1d26", x * 0.4, 1.7 + kind * x * 0.2, 0, 0.03);
          b.rotation.z = -x * 0.9;
        }
      } else if (kind === 2) {
        rod(g, 1.3, 0.16, "#ff7a1f", 0, 0.08, 0, 1.2, true);
        ball(g, 0.26, "#ffd23f", 0.3, 0.24, 0.2, true);
        ball(g, 0.17, "#ffd23f", -0.4, 0.2, -0.1, true);
      } else if (kind === 3) {
        rod(g, 1.1, 1.5, "#4a3038", 0, 0.75, 0, 0.45);
        egg(g, 0.95, 0.25, 0.95, "#ff7a1f", 0, 1.5, 0, true);
        for (const [x, y] of [
          [0.2, 1.05],
          [-0.25, 0.9],
        ])
          egg(g, 0.16, 0.8, 0.12, "#ff7a1f", x, y, 0.72, true);
      } else rocks("#3b2a33", "#5a3b43");
    }
  });
const strip = (w: World) =>
  copy("strip" + w.name, (g) => {
    const plain = (m: any) => {
      m.userData.bare = true;
      return m;
    };
    plain(box(g, 6.4, 0.4, LOOP + 20, w.road[0], 0, -0.2, -LOOP / 2 + 10));
    plain(box(g, 120, 0.4, LOOP + 20, w.ground[0], 0, -0.42, -LOOP / 2 + 10));
    for (let z = -10; z < LOOP; z += 6) plain(box(g, 6.4, 0.02, 3, w.road[1], 0, 0.005, -z));
    for (let z = -12; z < LOOP; z += 12) plain(box(g, 120, 0.02, 6, w.ground[1], 0, -0.215, -z));
    for (const x of [-3.35, 3.35]) {
      box(g, 0.3, 0.34, LOOP + 20, w.edge, x, 0.08, -LOOP / 2 + 10);
      for (let z = -9; z < LOOP; z += 6) {
        if (w.name === "Night" || w.name === "Snow")
          ball(g, 0.26, w.name === "Snow" ? "#ffffff" : "#ffe27a", x, 0.5, -z, w.name === "Night");
        else box(g, 0.42, 0.75, 0.42, w.edge, x, 0.3, -z);
      }
    }
  });
const scene2d = (w: World) => {
  const g = new T.Group();
  let n = 3;
  const rnd = () => {
    n = (n * 48271) % 2147483647;
    return n / 2147483647;
  };
  g.add(
    copy(
      "hills" + w.name,
      (h) => {
        for (let i = 0; i < 13; i++) {
          const x = (i - 6) * 15 + rnd() * 6,
            y = 9 + rnd() * 8;
          if (w.name === "Desert") rod(h, 13, y, w.hill, x, y / 2 - 2, -96 - rnd() * 14, 0.01);
          else if (w.name === "Volcano") {
            rod(h, 14, y + 5, w.hill, x, y / 2, -96 - rnd() * 14, 3);
            if (i % 3 === 0) egg(h, 6, 1.4, 6, "#ff7a1f", x, y + 2.4, -96, true);
          } else egg(h, 30, y * 2.1, 20, w.hill, x, -2, -96 - rnd() * 14);
        }
      },
      0,
    ),
  );
  const clouds = new T.Group();
  for (let i = 0; i < 9; i++) {
    const c = copy(
      "cloud" + (w.name === "Volcano" ? 1 : w.name === "Night" ? 2 : 0),
      (k) => {
        if (w.name === "Night") egg(k, 0.5, 0.5, 0.5, "#ffffff", 0, 0, 0, true);
        else
          for (const [x, y, r] of [
            [-3, 0, 2.6],
            [0, 0.8, 4],
            [3, 0, 3],
            [5, -0.3, 1.8],
          ])
            egg(k, r * 1.5, r, r, w.name === "Volcano" ? "#6a3a40" : "#ffffff", x, y, 0, true);
      },
      0,
    );
    c.position.set((i - 4) * 14 + rnd() * 8, 20 + rnd() * 22, -110 - rnd() * 20);
    c.scale.setScalar(0.7 + rnd() * 0.7);
    clouds.add(c);
  }
  g.add(clouds);
  if (w.name === "Night")
    g.add(
      copy(
        "moon",
        (m) => {
          ball(m, 7, "#fff3c4", 26, 44, -130, true);
        },
        0,
      ),
    );
  else if (w.name !== "Snow")
    g.add(
      copy(
        "sun" + w.name,
        (m) => {
          ball(m, 7, w.name === "Volcano" ? "#ff7a1f" : "#fff6c9", -26, 40, -130, true);
        },
        0,
      ),
    );
  g.traverse((m: any) => {
    if (m.isMesh) {
      m.material = m.material.clone();
      m.material.fog = false;
    }
  });
  return g;
};

export const place = (w: World) => {
  look = w;
  scene.fog.color.set(w.fog);
  document.documentElement.style.setProperty("--sky", `linear-gradient(${w.sky[0]},${w.sky[1]} 60%,${w.sky[2]})`);
  document.documentElement.style.setProperty("--ground", w.ground[0]);
  for (const o of [...slots.map((s) => s.o), ...strips, back]) if (o) o.visible = false;
  const old = places.get(w);
  if (old) {
    ({ slots, strips, back } = old);
    for (const o of [...strips, back]) o.visible = true;
    return;
  }
  back = scene2d(w);
  scene.add(back);
  strips = [0, 1].map(() => {
    const s = strip(w);
    scene.add(s);
    return s;
  });
  slots = [];
  let n = 11;
  const rnd = () => {
    n = (n * 48271) % 2147483647;
    return n / 2147483647;
  };
  for (let z = 0; z < LOOP; z += 4.6)
    for (const side of [-1, 1]) {
      const o = prop(w, Math.floor(rnd() * 5)),
        near = rnd() < 0.65;
      o.scale.setScalar(0.85 + rnd() * 0.45);
      o.rotation.y = (rnd() - 0.5) * 0.8;
      o.position.set(side * (near ? 5.3 + rnd() * 1.6 : 8.5 + rnd() * 7), -0.2, 0);
      scene.add(o);
      slots.push({ o, z: z + rnd() * 3 });
    }
  places.set(w, { slots, strips, back });
};
const places = new Map<World, { slots: any[]; strips: any[]; back: any }>();
/** What stands on one side of a fork, or in the middle. */
const block = (k: number, z: number, want: Age, side: number, o: any, bits: any[], high: number) => {
  const signs = [false, true].map((r) => {
    const b = badge(want, r);
    b.position.set(0, high, 0);
    return b;
  });
  o.add(...signs);
  o.position.set(side * 1.6, 0, -z);
  o.visible = false;
  road.add(o);
  blocks.push({ k, side, z, want, o, bits, signs, act: null });
};
const king = (w: World, size: number, x = 0) => {
  const g = new T.Group(),
    b = beast(w.beast, true);
  b.scale.setScalar(size);
  g.add(b, shadow(size * 1.3));
  g.position.x = x;
  return g;
};
export const load = (course: Course, w: World) => {
  /* the other worlds of this level too, so that nothing stops when one gets there */
  for (const s of course.stretches) if (s.world && !places.has(inPlace(s.world))) place(inPlace(s.world));
  if (look !== w) place(w);
  if (road) scene.remove(road);
  road = new T.Group();
  scene.add(road);
  things = [];
  blocks = [];
  boss = null;
  kings = [];
  rings = [];
  ways = [];
  oops = null;
  hurtT = swing = pop = rippleT = 9;
  shake = punch = 0;
  for (const p of sparks) p.life = 0;
  let here = w,
    from = 0;
  course.stretches.forEach((s, k) => {
    const there = s.world ? inPlace(s.world) : w;
    if (there !== here) {
      const o = ring(there.sky);
      o.position.set(0, 2.2, -(from + 5));
      road.add(o);
      rings.push({ o, z: from + 5 });
      here = there;
    }
    from = s.z;
    for (const [a, b] of s.ways ?? []) {
      const o = hedge(there, b - a);
      o.position.z = -a;
      road.add(o);
      ways.push({ o, z: a, end: b });
    }
    s.items.forEach((t, j) => {
      const th: Thing = { t, k, j, o: new T.Group(), gone: false };
      if (t.kind === "time") th.o.add(coinSprite(t.d > 0), throughSprite(t.d > 0));
      else if (t.kind === "heart") th.o.add(heartSprite());
      else if (t.kind === "slide") th.o.add(gate(2.7));
      else if (t.kind === "gates" || t.kind === "flip") {
        for (const [x, d] of [
          [-1.55, t.d],
          [1.55, t.e],
        ]) {
          const g = gate(wide);
          g.position.x = x;
          g.visible = d !== 0;
          th.o.add(g);
        }
      } else if (t.kind === "ball") th.o.add(snowball(), shadow(0.95));
      else {
        th.rock = lavaRock();
        th.ring = copy(
          "target",
          (g) => {
            const m = hoop(g, 0.95, 0.1, "#ff2a3c", 0, 0.08, 0, Math.PI * 2, true);
            m.rotation.x = Math.PI / 2;
            const c = rod(g, 0.35, 0.04, "#ff2a3c", 0, 0.06, 0, 0.35, true);
            void c;
          },
          0,
        );
        th.o.add(th.rock, th.ring);
      }
      th.o.visible = false;
      road.add(th.o);
      things.push(th);
    });
    for (const side of s.or ? [-1, 1] : [0]) {
      const want = wantAt(s, side);
      if (s.boss) block(k, s.z, want, side, new T.Group(), [], s.or ? 4.7 : 6.6);
      else {
        const { g, bits } = obstacle(want, there, !!side);
        block(k, s.z, want, side, g, bits, 4.3);
      }
    }
    if (s.boss && course.kings) {
      const o = new T.Group();
      o.add(...(s.or ? [king(there, 1.2, -1.6), king(there, 1.2, 1.6)] : [king(there, 1.85)]));
      road.add(o);
      kings.push({ o, k, z: s.z, t: 0, act: null });
    } else if (s.boss && !boss) {
      const o = new T.Group();
      o.add(
        ...(s.or
          ? [king(there, 1.2, -1.6), king(inPlace(course.second ?? there.name), 1.2, 1.6)]
          : [king(there, 1.85)]),
      );
      road.add(o);
      boss = { o, z: s.z, from: s.z, t: 9, ok: false, down: false };
    }
  });
};

/* ---------- what happened ---------- */
const spot = (run: Run): [number, number, number] => [run.x, 1, -run.z - 0.6];
export const took = (run: Run, item: Item) => {
  const th = things.find((h) => h.t === item);
  if (th) {
    th.gone = true;
    if (item.kind !== "gates" && item.kind !== "flip" && item.kind !== "slide") th.o.visible = false;
  }
};
export const sparkle = (run: Run, forward: boolean, n = 7) =>
  burst(...spot(run), [forward ? BLUE : ORANGE, "#ffffff"], n, 5, 0.15);
export const evolve = (run: Run) => {
  pop = rippleT = 0;
  burst(run.x, 1.2, -run.z, ["#ffffff", "#ffd23f", "#8dd6ff"], 16, 6);
};
/** Into the world of the part that comes now. */
export const enter = (run: Run) => {
  const s = run.course.stretches[run.next],
    r = rings.find((q) => q.z < run.z && q.z > 0);
  if (!r || !s?.world || inPlace(s.world) === look) return null;
  r.o.visible = false;
  r.z = -99;
  place(inPlace(s.world));
  burst(run.x, 1.5, -run.z - 2, [look.sky[0], look.sky[1], "#ffffff", "#ffd23f"], 24, 8, 0.18);
  return look;
};
export const hurt = (run: Run) => {
  hurtT = 0;
  shake = 0.45;
  burst(...spot(run), look.name === "Snow" ? ["#ffffff", "#c9ddf5"] : ["#ff7a1f", "#4a3038"], 18, 7, 0.22);
};
export const met = (run: Run, k: number, ok: boolean, was: Age) => {
  const s = run.course.stretches[k],
    b = blocks.find((q) => q.k === k && (!q.side || q.side < 0 === run.x < 0))!;
  b.act = { ok, t: 0 };
  punch = ok ? 1 : 0;
  if (!ok) shake = 0.55;
  for (const q of blocks) if (q.k === k) for (const sign of q.signs) sign.visible = false;
  passed = b;
  if (ok) swing = 0;
  if (ok)
    burst(
      run.x,
      1.4,
      -s.z,
      s.boss ? ["#ffd23f", "#ffffff", "#ff5a66"] : [...look.wall, "#ffffff", "#ffd23f"],
      30,
      9,
      0.18,
    );
  else oops = { t: 0, kind: s.boss ? 2 : b.want };
  const own = kings.find((q) => q.k === k);
  if (own) own.act = ok;
  /* the kings that were kept in reserve for mistakes are not needed any more */
  if (run.over === "won") for (const q of [...kings, ...rings]) if (q.z > s.z) road.remove(q.o);
  if (s.boss && boss) {
    const next = run.course.stretches[k + 1];
    boss.from = s.z;
    boss.t = 0;
    boss.ok = ok;
    boss.down = run.over === "won";
    boss.z = boss.down ? s.z + 14 : next ? next.z : s.z;
  }
  void was;
};
export const cheer = (run: Run) => {
  for (let i = 0; i < 3; i++)
    burst(run.x + (i - 1) * 2, 2, -run.z - 1, ["#ff5a66", "#ffd23f", "#3ddc5a", "#2f8bff", "#c98bff"], 28, 9, 0.2, 9);
};

/* ---------- every frame ---------- */
const moveThings = (run: Run, dt: number) => {
  for (const h of things) {
    const { t, o } = h,
      far = t.z - run.z;
    if (far > 82 || far < -9) {
      o.visible = false;
      continue;
    }
    const gateLike = t.kind === "gates" || t.kind === "flip" || t.kind === "slide";
    if (h.gone && !gateLike) continue;
    o.visible = true;
    o.position.z = -t.z;
    if (t.kind === "time" || t.kind === "heart") {
      o.position.x = t.x;
      for (const c of o.children) c.position.y = 0.95 + Math.sin(clock * 5 + t.z) * 0.1;
      /* what lies in the own lane shines through the runner */
      if (t.kind === "time") o.children[1].visible = h.k === run.next && far > 0 && Math.abs(t.x - run.x) < 1.2;
      o.scale.setScalar(clamp(1 + far / 2, 0.001, 1));
    } else if (t.kind === "slide") {
      o.position.x = slideX(t, h.gone ? t.z : Math.min(run.z, t.z));
      if (!h.gone) o.children[0].userData.show(t.d, ageOf(shift(run.time, t.d)));
    } else if (gateLike) {
      if (far > 0)
        halves(t, run.z).forEach((d, i) => {
          const g = o.children[i],
            old = g.userData.d;
          g.userData.show(d, ageOf(shift(run.time, d)));
          if (old && old !== d) g.userData.flip = 0;
          g.userData.d = d;
          g.userData.flip = (g.userData.flip ?? 9) + dt;
          g.scale.x = g.userData.flip < 0.18 ? Math.max(0.05, Math.abs(1 - g.userData.flip / 0.09)) : 1;
        });
    } else if (t.kind === "ball") {
      const z = t.z + far * 0.7;
      o.position.set(t.x, 0, -z);
      o.children[0].position.y = 0.95;
      o.children[0].rotation.x = z * 1.1;
    } else {
      const y = clamp((far - 9) * 1.5, 0, 40);
      o.position.x = t.x;
      h.rock.position.y = 0.55 + y;
      h.rock.rotation.set(y * 0.3, y * 0.2, 0);
      h.rock.visible = far < 34;
      h.ring.visible = y > 0;
      h.ring.scale.setScalar(1 + Math.sin(clock * 12) * 0.08);
      if (!y && !h.landed && far > 0) {
        h.landed = true;
        burst(t.x, 0.4, -t.z, ["#ff7a1f", "#4a3038", "#ffd23f"], 10, 5, 0.2);
        if (far > 4) shake = Math.max(shake, 0.14);
      }
    }
    if (gateLike && far < 0) {
      const a = clamp(1 + far / 3, 0, 1);
      o.scale.y = a || 0.001;
      if (!a) o.visible = false;
    }
  }
};
let passed: Block | null = null;
const moveBlocks = (run: Run, dt: number) => {
  for (const r of rings) {
    r.o.visible = r.z - run.z < 70 && r.z > run.z - 1;
    r.o.rotation.z = clock * 0.8;
  }
  for (const w of ways) w.o.visible = w.z - run.z < 80 && w.end - run.z > -8;
  for (const q of kings) {
    const far = q.z - run.z;
    q.o.visible = far < 80 && far > -14 && !(q.act && q.t > 1.3);
    if (!q.o.visible) continue;
    if (q.act !== null) q.t += dt;
    q.o.position.set(0, Math.abs(Math.sin(clock * 4)) * 0.3, -q.z);
    if (q.act) {
      q.o.position.set(0, q.t * 15 - q.t * q.t * 6, -q.z - q.t * 14);
      q.o.rotation.set(-q.t * 9, 0, 0);
      q.o.scale.setScalar(Math.max(0.05, 1 - q.t * 0.6));
    }
  }
  for (const b of blocks) {
    const far = b.z - run.z;
    b.o.visible = far < 92 && far > -14 && (b.bits.length > 0 || b.want === 4 || run.next === b.k);
    if (!b.o.visible) continue;
    if (!b.act) {
      if (run.next > b.k) continue;
      const ready = run.next === b.k && ageOf(run.time) === b.want;
      b.signs[0].visible = !ready;
      b.signs[1].visible = ready;
      for (const s of b.signs) s.scale.setScalar(1.9 + (run.next === b.k ? Math.sin(clock * 7) * 0.12 : 0));
      if (b.want === 2 && b.bits[0]) {
        b.bits[0].position.y = Math.abs(Math.sin(clock * 5)) * 0.18;
      }
      continue;
    }
    b.act.t += dt;
    const t = b.act.t;
    b.bits.forEach((p, i) => {
      const h = p.userData.home,
        side = i % 2 ? 1 : -1;
      if (b.want === 5) {
        p.visible = b.act!.ok ? false : Math.floor(t * 20) % 2 === 0 && t < 0.6;
        return;
      }
      if (b.act!.ok || b.want === 1) {
        const f = b.act!.ok ? 1 : 0.45,
          n = 1 + ((i * 7) % 5) * 0.35;
        p.position.set(
          h.p.x + (h.p.x * 1.6 + side * 2) * t * f * n,
          Math.max(-3, h.p.y + 8 * f * n * t - 13 * t * t),
          h.p.z - (b.want === 3 ? -7 : 9) * t * f * n,
        );
        p.rotation.set(h.r.x + t * 9 * n, h.r.y + t * 5, h.r.z + t * 7 * side);
      } else if (b.want === 2) p.position.set(0, Math.sin(Math.min(1, t * 1.4) * Math.PI) * 2.4, t * 7);
      else if (b.want === 3) p.position.y = Math.max(0.3, h.p.y - t * 9);
    });
  }
  if (boss) {
    boss.t += dt;
    const u = clamp(boss.t / 0.95, 0, 1),
      o = boss.o,
      hop = Math.sin(u * Math.PI);
    o.visible = boss.z - run.z < 95 && !(boss.down && boss.t > 1.3);
    o.position.set(
      0,
      u < 1 ? hop * (boss.ok ? 5 : 6.5) : Math.abs(Math.sin(clock * 4)) * 0.35,
      -(boss.from + (boss.z - boss.from) * u),
    );
    o.rotation.set(0, 0, 0);
    if (u < 1 && boss.ok) o.rotation.set(-u * Math.PI * 2, 0, 0);
    if (boss.down) {
      o.position.y = boss.t * 15 - boss.t * boss.t * 6;
      o.rotation.set(-boss.t * 9, 0, boss.t * 5);
      o.scale.setScalar(Math.max(0.05, 1 - boss.t * 0.6));
    } else o.scale.setScalar(1);
    for (const one of o.children) one.children[1].visible = u >= 1;
  }
};
const moveMe = (run: Run, dt: number, mood: Mood) => {
  const age = oops && oops.t < 0.5 ? me.age : ageOf(run.time);
  if (me.age !== age) me = heroes[age - 1];
  for (const h of heroes) h.g.visible = h === me;
  pop += dt;
  swing += dt;
  hurtT += dt;
  const { g, body, legs, arms } = me,
    moving = mood === "run" || mood === "menu";
  stride += moving ? dt * 11 : 0;
  const k = pop < 0.35 ? 1 + Math.sin((pop / 0.35) * Math.PI) * 0.32 : 1;
  g.scale.set(1.12 * k, 1.12 * (2 - k), 1.12 * k);
  g.position.set(run.x, 0, -run.z);
  g.rotation.set(0, pop < 0.35 && !still ? (pop / 0.35) * Math.PI * 2 : 0, 0);
  body.position.set(0, 0, 0);
  body.rotation.set(0, 0, 0);
  me.shade.visible = true;
  const lean = clamp((run.x - lastX) / Math.max(dt, 0.001) / 14, -1, 1);
  lastX = run.x;
  tilt += (lean - tilt) * Math.min(1, dt * 12);
  body.rotation.z = -tilt * 0.28;
  g.rotation.y += -tilt * 0.35;
  const s = Math.sin(stride),
    bounce = moving && age !== 4 ? Math.abs(Math.cos(stride)) * 0.1 : 0;
  body.position.y = bounce;
  body.rotation.x = moving && age !== 4 ? -0.1 : 0;
  legs.forEach((l, i) => {
    l.rotation.x = moving ? s * 0.95 * (i ? -1 : 1) : 0;
    l.position.y = 0.62 + bounce * 0.5;
  });
  if (age !== 4)
    arms.forEach((a, i) => {
      a.rotation.set(moving ? s * 0.8 * (i ? 1 : -1) : Math.sin(clock * 3) * 0.08, 0, i ? 0.22 : -0.22);
    });
  for (const w of me.wheels) w.rotation.x -= moving ? dt * 22 : 0;
  for (const f of me.flames) {
    f.scale.set(
      1,
      age === 5 && !moving ? 0.5 : 0.8 + Math.random() * 0.6,
      age === 4 ? (moving ? 0.8 + Math.random() * 0.7 : 0.3) : 1,
    );
  }
  if (me.cape) me.cape.rotation.x = moving ? 0.75 + Math.sin(clock * 13) * 0.13 : 0.14 + Math.sin(clock * 2) * 0.05;
  const st = run.course.stretches[run.next],
    far = st ? st.z - run.z : 99,
    need = st && wantAt(st, run.x),
    ready = st && ageOf(run.time) === need && mood === "run";
  if (age <= 2 && ((ready && far < 5) || swing < 0.3)) {
    const u = swing < 0.3 ? 1 : clamp(1 - far / 5, 0, 1);
    arms[1].rotation.x = swing < 0.3 ? 0.9 : -2.9 * ease(u);
    body.rotation.y = swing < 0.3 ? 0.5 : -0.5 * u;
  }
  if (age === 3 && ((ready && far < 7) || swing < 0.7)) {
    arms[0].rotation.set(-1.45, 0, 0.35);
    body.rotation.x = -0.22;
    body.position.y = -0.08;
  }
  if (age === 5 && ready && far < 6) for (const f of me.flames) f.scale.setScalar(2);
  landing = mood === "won" ? landing + dt * run.course.speed : 0;
  const prev = passed && passed.k === run.next - 1 ? passed : undefined,
    jump =
      age === 4 && prev?.want === 4 && prev.act?.ok
        ? run.z - prev.z + 3 + landing
        : ready && need === 4 && !st.boss
          ? 3 - far
          : -1;
  if (jump > 0 && jump < 10) {
    g.position.y = Math.sin((jump / 10) * Math.PI) * 2.3;
    body.rotation.x = Math.cos((jump / 10) * Math.PI) * 0.45;
  }
  if (oops) {
    oops.t += dt;
    const t = oops.t,
      u = clamp(t / 0.8, 0, 1),
      arc = Math.sin(u * Math.PI);
    if (oops.kind === 4) {
      g.position.y = -arc * 1.9;
      g.rotation.y += u * 6.28;
    } else if (oops.kind === 5) {
      g.position.x += Math.sin(t * 70) * 0.12 * (1 - u);
      g.visible = still || Math.floor(t * 18) % 2 === 0;
    } else {
      g.position.y = arc * 1.5;
      if (!still) body.rotation.x = u * 6.28;
    }
    if (t > 0.8) oops = null;
  }
  if (hurtT < 0.9 && !still) g.visible = Math.floor(hurtT * 16) % 2 === 0;
  if (mood === "won") {
    const j = Math.abs(Math.sin(clock * 6));
    if (age !== 4) {
      g.position.y = j * 0.7;
      arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (2.6 + j * 0.3)));
    } else {
      body.rotation.x = 0.5 + j * 0.15;
      body.position.y = 0.25;
    }
  }
  if (mood === "lost") {
    g.rotation.set(0, 0, 0);
    g.visible = true;
    g.position.y = 0.05;
    if (age !== 4) {
      body.position.y = -0.42;
      legs.forEach((l, i) => {
        l.position.y = 0.2;
        l.rotation.x = 1.5;
        l.rotation.y = i ? -0.2 : 0.2;
      });
    }
    body.rotation.x = 0.12;
    body.rotation.z = Math.sin(clock * 3) * 0.1;
  }
  if (!run.next) passed = null;
  dizzy.visible = mood === "lost";
  dizzy.position.set(run.x, age === 4 ? 3.05 : 2.75, -run.z);
  dizzy.rotation.y = clock * 4;
  me.shade.position.y = (0.04 - g.position.y) / g.scale.y;
  /* right for the other side: then not the age has to change, but the side */
  const other = !!st?.or && need !== age && wantAt(st, -run.x || -1) === age,
    over = other && run.item >= st.items.length ? (run.x < 0 ? 1 : -1) : 0,
    want = need && !other ? Math.sign(need - age) : 0,
    show = mood === "run" && !!st && !oops;
  sides.forEach((c, i) => {
    c.visible = show && over === i * 2 - 1 && g.visible;
    c.position.set(run.x + Math.sin(clock * 9) * 0.12, 3.4 + g.position.y, -run.z);
  });
  cues.forEach((c, i) => {
    c.visible = show && !over && i - 1 === want && g.visible;
    c.position.set(run.x, 0.06, -run.z + 1.75 - (want ? Math.sin(clock * 9) * 0.12 * want : 0));
  });
  glow.visible = show;
  glow.material.color.set(over ? "#3ddc5a" : want > 0 ? BLUE : want < 0 ? ORANGE : "#3ddc5a");
  glow.position.set(run.x, 0.05, -run.z);
  rippleT += dt;
  ripple.visible = rippleT < 0.5;
  ripple.position.set(run.x, 1, -run.z);
  ripple.scale.setScalar(0.5 + rippleT * 6);
  ripple.material.opacity = 1 - rippleT * 2;
};
/** How far a jump goes on after the road has ended, until the wheels are down again. */
let landing = 0;
let lastX = 0,
  tilt = 0,
  aim = 1.3,
  near = 3.5;
/** How high up Og is. */
export const high = () => me.g.position.y;
/** facing: the camera swings round to look Og in the face. */
export const draw = (run: Run, dt: number, mood: Mood, facing: boolean) => {
  clock += dt;
  moveThings(run, dt);
  moveBlocks(run, dt);
  moveMe(run, dt, mood);
  flySparks(dt);
  const z = run.z;
  for (const s of slots) {
    const lap = Math.ceil((z - 12 - s.z) / LOOP);
    s.o.position.z = -(s.z + lap * LOOP);
    s.o.visible = s.z + lap * LOOP - z < 96;
  }
  strips.forEach((s, i) => {
    s.position.z = -(Math.floor(z / LOOP) + i) * LOOP;
  });
  back.position.set(cam.position.x * 0.9, 0, -z);
  back.children[1].position.x = Math.sin(clock * 0.03) * 12;
  const to = facing ? 1 : 0;
  front += clamp(to - front, -dt * 1.9, dt * 1.9);
  const f = ease(front),
    a = f * Math.PI * (mood === "menu" ? 0.94 : 1),
    r = 9.4 - f * near;
  if (facing) {
    aim += ((mood === "menu" ? 1.45 : 0.3) - aim) * Math.min(1, dt * 6);
    near += ((mood === "menu" ? 3.5 : 1.9) - near) * Math.min(1, dt * 6);
  }
  shake = Math.max(0, shake - dt);
  punch = Math.max(0, punch - dt * 3.2);
  const j = still ? 0 : shake * 0.5;
  cam.position.set(
    run.x * (0.55 + f * 0.45) + Math.sin(a) * r + Math.sin(clock * 71) * j,
    5.4 - f * 3.4 + Math.sin(clock * 57) * j,
    -z + Math.cos(a) * r,
  );
  cam.lookAt(run.x * (0.42 + f * 0.58), 1.5 - f * (1.5 - aim), -z - 6.2 * (1 - f));
  cam.fov = base - f * 6 - punch * 5;
  cam.updateProjectionMatrix();
  sun.position.set(-4, 9, 6 - f * 13);
  // the sky behind the canvas ends where the ground begins
  const pitch = Math.atan2(
      cam.position.y - (1.5 - f * (1.5 - aim)),
      Math.hypot(cam.position.z + z + 6.2 * (1 - f), 0.01),
    ),
    hz = 50 - (50 * Math.tan(pitch)) / Math.tan((cam.fov * Math.PI) / 360);
  if (Math.abs(hz - lastHz) > 0.2) document.documentElement.style.setProperty("--hz", (lastHz = hz).toFixed(1) + "%");
  ren.render(scene, cam);
};
let lastHz = 0;
/** How much of a coin can be seen in the last picture, from 0 to 1: the picture with it and without it are compared. */
export const shown = (item: Item) => {
  const o = things.find((h) => h.t === item)!.o,
    gl = ren.getContext(),
    W = gl.drawingBufferWidth,
    H = gl.drawingBufferHeight,
    at = o.children[0].getWorldPosition(new T.Vector3()),
    r = ((0.5 / at.distanceTo(cam.position)) * H) / 2 / Math.tan((cam.fov * Math.PI) / 360),
    p = at.project(cam),
    side = Math.ceil(r * 2.4),
    left = Math.round(((p.x + 1) * W - side) / 2),
    low = Math.round(((p.y + 1) * H - side) / 2),
    shot = (visible: boolean) => {
      const l = new Uint8Array(side * side * 4);
      o.visible = visible;
      ren.render(scene, cam);
      gl.readPixels(left, low, side, side, gl.RGBA, gl.UNSIGNED_BYTE, l);
      return l;
    },
    a = shot(false),
    b = shot(true);
  let n = 0;
  for (let i = 0; i < a.length; i += 4)
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) n++;
  return Math.min(1, n / (Math.PI * r * r));
};
export const stats = () => ({ calls: ren.info.render.calls, triangles: ren.info.render.triangles });
/** Paint the gates again, now in our own font. */
export const words = forgetWords;
