// The garden, the wall and everyone on it, in 3D. It only reads the game, it never changes it.
import { clamp, figures, still, TAU } from "../../../shared/kit";
import { FAR, KIND, LANES, PADS, type Foe, type Kind, type Pad, type Siege, type Sign } from "./rules";
import * as A from "./art";
const T: any = (window as any).THREE,
  lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export interface Theme {
  sky: string;
  grass: string;
  grass2: string;
  path: string;
  path2: string;
  yard: string;
  yard2: string;
  tree: string;
  tree2: string;
  sun: string;
  light: number;
}
export const THEMES: Theme[] = [
  {
    sky: "#a9e4f7",
    grass: "#8fd15a",
    grass2: "#7cc24b",
    path: "#e2b578",
    path2: "#cf9c5e",
    yard: "#d9c8ac",
    yard2: "#c6b291",
    tree: "#4fae48",
    tree2: "#6cc659",
    sun: "#fff0cc",
    light: 1,
  },
  {
    sky: "#ffd9a0",
    grass: "#d8b24a",
    grass2: "#c99c3b",
    path: "#b9794a",
    path2: "#a36539",
    yard: "#d6bd9d",
    yard2: "#c0a380",
    tree: "#e0762c",
    tree2: "#f2a13a",
    sun: "#ffdf9e",
    light: 0.97,
  },
  {
    sky: "#46508f",
    grass: "#4b8a72",
    grass2: "#417a68",
    path: "#8d7f9d",
    path2: "#7a6c8c",
    yard: "#a79bb5",
    yard2: "#9286a4",
    tree: "#2f6f68",
    tree2: "#3d857a",
    sun: "#cfd8ff",
    light: 0.8,
  },
  {
    sky: "#ffd3e6",
    grass: "#a8d878",
    grass2: "#94c966",
    path: "#e8c79a",
    path2: "#d3ab7a",
    yard: "#e2d2c4",
    yard2: "#cdb9a8",
    tree: "#f08ab4",
    tree2: "#ffb3d0",
    sun: "#fff2e0",
    light: 1,
  },
  {
    sky: "#bfe9e4",
    grass: "#5fb98a",
    grass2: "#52a87b",
    path: "#e9d9a6",
    path2: "#d2bd84",
    yard: "#cfd6cf",
    yard2: "#b5c0b8",
    tree: "#2f8f86",
    tree2: "#48aa98",
    sun: "#fffbe0",
    light: 1,
  },
  {
    sky: "#c86a5e",
    grass: "#8a8a4e",
    grass2: "#7b7a44",
    path: "#c08a6a",
    path2: "#a87256",
    yard: "#c9ac9c",
    yard2: "#b09182",
    tree: "#8c3f4a",
    tree2: "#b0564f",
    sun: "#ffc999",
    light: 0.92,
  },
];
/** Where the squares lie, in field coordinates, and how big they are. */
export const PADW = 2.3,
  PADH = 1.55,
  SPOT: Record<Pad, [number, number]> = {
    a0: [LANES[0], -2.05],
    a1: [LANES[1], -2.05],
    a2: [LANES[2], -2.05],
    f0: [LANES[0], -3.85],
    f1: [LANES[1], -3.85],
    f2: [LANES[2], -3.85],
    bow: [LANES[0], -5.65],
    spoon: [LANES[1], -5.65],
    mend: [LANES[2], -5.65],
  };
let ren: any,
  scene: any,
  cam: any,
  lam: any,
  sun: any,
  hemi: any,
  group: any,
  king: any,
  bow: any,
  frame: any,
  spoon: any,
  mark: any,
  stage: any;
let posts: { g: any; board: any; at: number }[] = [];
const inst: Record<string, any> = {},
  pads = {} as Record<Pad, any>;
export const view = { w: 1, h: 1, ratio: 1, t: 0, shake: 0, wave: 0 };
const e3 = new T.Euler(),
  q4 = new T.Quaternion(),
  v3 = new T.Vector3(),
  s3 = new T.Vector3(),
  m4 = new T.Matrix4(),
  col = new T.Color(),
  WHITE = new T.Color(1, 1, 1),
  HOT = new T.Color(2.6, 2.3, 2.1);
const crowd = (name: string, geo: any, n: number, mat = lam, line = 0) => {
  const m = new T.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.count = 0;
  m.max = n;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(m);
  inst[name] = m;
  if (line) {
    const o = new T.InstancedMesh(A.fat(geo, line), new T.MeshBasicMaterial({ color: A.INK, side: T.BackSide }), n);
    o.frustumCulled = false;
    o.instanceMatrix = m.instanceMatrix;
    m.line = o;
    scene.add(o);
  }
  return m;
};
const put = (m: any, x: number, h: number, y: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, c?: any) => {
  if (m.count >= m.max) return;
  e3.set(rx, ry, rz);
  q4.setFromEuler(e3);
  m4.compose(v3.set(x, h, -y), q4, s3.set(sx, sy, sz));
  m.setMatrixAt(m.count, m4);
  if (c) m.setColorAt(m.count, c);
  m.count++;
};
const solid = (geo: any, line = 0.025) => {
  const g = new T.Group();
  g.add(new T.Mesh(geo, lam));
  if (line) g.add(new T.Mesh(A.fat(geo, line), new T.MeshBasicMaterial({ color: A.INK, side: T.BackSide })));
  return g;
};
const swap = (g: any, geo: any, line = 0.025) => {
  g.children[0].geometry = geo;
  g.children[1].geometry = A.fat(geo, line);
};

export const init = (cv: HTMLCanvasElement) => {
  ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(30, 1, 1, 200);
  hemi = new T.HemisphereLight("#ffffff", "#a08fc0", 1.9);
  sun = new T.DirectionalLight("#fff0cc", 2.3);
  sun.position.set(-5, 10, 7);
  scene.add(hemi, sun);
  lam = new T.MeshLambertMaterial({ vertexColors: true });
  for (const [k, g] of Object.entries(A.VEG))
    crowd(k, g, k === "boss" ? 4 : k === "potato" ? 24 : 90, lam, k === "boss" ? 0.04 : 0.024);
  crowd("fork", A.FORK, 16, lam, 0.022);
  crowd("archer", A.ARCHER, 16, lam, 0.022);
  crowd("stone", A.STONE, 6, lam, 0.035);
  crowd(
    "shadow",
    A.disc,
    260,
    new T.MeshBasicMaterial({ color: "#1d0f2b", transparent: true, opacity: 0.22, depthWrite: false }),
  ).renderOrder = 1;
  crowd("chev", A.CHEVRON, 40, new T.MeshBasicMaterial({ color: "#fff" }));
  crowd("coin", A.coin(), 80);
  crowd("bit", A.gem, 420, new T.MeshLambertMaterial({ color: "#fff" }));
  crowd("ball", A.gem, 12, new T.MeshLambertMaterial({ color: "#fff" }));
  crowd("arrow", A.slab, 60, new T.MeshBasicMaterial({ color: "#fff" }));
  crowd(
    "back",
    A.slab,
    40,
    new T.MeshBasicMaterial({ color: A.INK, depthTest: false, transparent: true }),
  ).renderOrder = 8;
  crowd(
    "bar",
    A.slab,
    40,
    new T.MeshBasicMaterial({ color: "#fff", depthTest: false, transparent: true }),
  ).renderOrder = 9;
  king = solid(A.KING);
  bow = solid(A.BOWS[0], 0.02);
  frame = solid(A.FRAME[0], 0.02);
  spoon = solid(A.SPOONS[0], 0.02);
  mark = new T.Mesh(A.marker(), new T.MeshBasicMaterial({ color: A.GOLD, transparent: true, depthTest: false }));
  mark.renderOrder = 3;
  scene.add(king, bow, frame, spoon, mark);
  for (const p of PADS) {
    const c = document.createElement("canvas");
    c.width = 288;
    c.height = 194;
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new T.Mesh(
      new T.PlaneGeometry(PADW, PADH).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    m.position.set(SPOT[p][0], 0.04, -SPOT[p][1]);
    m.renderOrder = 2;
    scene.add(m);
    pads[p] = { m, c, tex, key: "", pop: 0, no: 0 };
  }
  addEventListener("resize", size);
  size();
};

/* ---------- the camera: the whole field always fits, whatever the shape of the screen ---------- */
const place = (P: number, D: number, ty: number) => {
    cam.position.set(0, Math.sin(P) * D, -ty + Math.cos(P) * D);
    cam.lookAt(0, 0, -ty);
    cam.updateMatrixWorld();
  },
  see = (x: number, h: number, y: number) => v3.set(x, h, -y).project(cam);
let shot = { P: 1, D: 30, ty: 4 };
export const size = () => {
  view.w = innerWidth;
  view.h = innerHeight;
  ren.setPixelRatio(Math.min(between.dots(), 2) * view.ratio);
  ren.setSize(view.w, view.h, false);
  cam.aspect = view.w / view.h;
  cam.updateProjectionMatrix();
  const top = 1 - (2 * (view.h < 700 ? 88 : 116)) / view.h,
    low = -1 + 20 / view.h;
  let best: any = null;
  for (let P = 0.8; P < 1.3; P += 0.05)
    for (let D = 18; D < 80; D += 0.5) {
      /* look at the point that puts the lowest square just above the bottom edge */
      let a = -8,
        b = 16;
      for (let i = 0; i < 18; i++) {
        const m = (a + b) / 2;
        place(P, D, m);
        if (see(0, 0, -6.55).y < low) b = m;
        else a = m;
      }
      place(P, D, a);
      if (Math.abs(see(4.45, 0, -6.4).x) > 0.985 || Math.abs(see(4.6, 0, 0).x) > 1 || see(0, 0.5, FAR - 1).y > top)
        continue;
      const score = D + Math.abs(P - 0.9) * 14;
      if (!best || score < best.score) best = { P, D, ty: a, score };
      break;
    }
  if (best) shot = best;
  place(shot.P, shot.D, shot.ty);
};
export const quality = (r: number) => {
  view.ratio = r;
  size();
};
export const screen = (x: number, y: number, h = 0): [number, number] => {
  see(x, h, y);
  return [((v3.x + 1) / 2) * view.w, ((1 - v3.y) / 2) * view.h];
};
/** Which place on the ground is under a finger. */
export const ground = (px: number, py: number) => {
  v3.set((px / view.w) * 2 - 1, 1 - (py / view.h) * 2, 0.5)
    .unproject(cam)
    .sub(cam.position);
  const k = -cam.position.y / v3.y;
  return { x: cam.position.x + v3.x * k, y: -(cam.position.z + v3.z * k) };
};
/** Where a signpost stands: in the hedge, on the side it points to. */
const signX = (s: Sign) => (LANES[s.from] + LANES[s.to]) / 2;
/** Which signpost is under a finger, in pixels, because it stands up from the ground. */
export const signAt = (signs: Sign[], px: number, py: number, foes: Foe[]) => {
  let n = -1,
    best = 1,
    far = 0;
  signs.forEach((s, i) => {
    const [x, y] = screen(signX(s), s.y, 1.1),
      d = Math.max(Math.abs(px - x) / 31, Math.abs(py - y) / 36);
    if (d < best) {
      best = d;
      n = i;
      far = Math.hypot(px - x, py - y);
    }
  });
  /* right on the board it is always the sign. Beside it, a shot at somebody who walks past must not turn it */
  if (n < 0 || far < 17) return n;
  return foes.some((f) => {
    const [x, y] = screen(f.x, f.y, 0.4);
    return Math.hypot(px - x, py - y) < far;
  })
    ? -1
    : n;
};
export const signSpot = (s: Sign): [number, number] => [signX(s), s.y];
export const padAt = (x: number, y: number): Pad | null => {
  if (y > -1.1) return null;
  let b: Pad | null = null,
    best = 1e9;
  for (const p of PADS) {
    const d = Math.max(Math.abs(x - SPOT[p][0]) / PADW, Math.abs(y - SPOT[p][1]) / PADH);
    if (pads[p].m.visible && d < 0.62 && d < best) {
      best = d;
      b = p;
    }
  }
  return b;
};

/** Which way the board of a signpost is turned: across to the next lane, or down the own one. */
const points = (s: Sign) => {
  const d = (s.on ? s.to : s.off) - s.from;
  return d > 0 ? 0 : d < 0 ? Math.PI : s.to > s.from ? -Math.PI / 2 : (3 * Math.PI) / 2;
};
/* ---------- the garden ---------- */
export const load = (theme: number, signs: Sign[] = []) => {
  const th = THEMES[theme];
  if (group) {
    scene.remove(group);
    group.traverse((m: any) => {
      if (m.userData.own) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
    });
  }
  group = new T.Group();
  scene.add(group);
  bits = [];
  ghosts = [];
  coins = [];
  scene.background = new T.Color(th.sky);
  scene.fog = new T.Fog(th.sky, 46, 90);
  sun.color.set(th.sun);
  sun.intensity = 2.3 * th.light;
  hemi.intensity = 1.9 * th.light;
  const W = 40,
    H = 44,
    y1 = 32,
    S = 1536 / W,
    c = document.createElement("canvas");
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext("2d")!,
    px = (x: number) => (x + W / 2) * S,
    py = (y: number) => (y1 - y) * S;
  let q = 41;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  g.fillStyle = th.grass;
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = th.grass2;
    g.globalAlpha = 0.55;
    g.beginPath();
    g.ellipse(px((r() - 0.5) * W), py(y1 - r() * H), (0.4 + r() * 1.4) * S, (0.25 + r() * 0.7) * S, 0, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
  /* three lanes of trodden earth, with furrows */
  for (const x of LANES) {
    const edge = (w: number, s: string) => {
      g.fillStyle = s;
      g.beginPath();
      g.moveTo(px(x - w), py(0));
      for (let y = 0; y <= 30; y += 0.5) g.lineTo(px(x - w - Math.sin(y * 1.7 + x) * 0.07), py(y));
      for (let y = 30; y >= 0; y -= 0.5) g.lineTo(px(x + w + Math.sin(y * 1.9 + x * 2) * 0.07), py(y));
      g.fill();
    };
    edge(1.42, th.path2);
    edge(1.3, th.path);
    g.strokeStyle = th.path2;
    g.lineCap = "round";
    for (let i = 0; i < 110; i++) {
      const a = x + (r() - 0.5) * 2.3,
        y = r() * 29;
      g.globalAlpha = 0.7;
      g.lineWidth = (0.05 + r() * 0.07) * S;
      g.beginPath();
      g.moveTo(px(a), py(y));
      g.lineTo(px(a + 0.12 + r() * 0.3), py(y));
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  /* the way across at a signpost */
  for (const s of signs)
    for (const to of [s.to, s.off]) {
      if (to === s.from) continue;
      const a = LANES[s.from],
        b = LANES[to];
      for (const [w, colour] of [
        [0.86, th.path2],
        [0.72, th.path],
      ] as const) {
        g.strokeStyle = colour;
        g.lineCap = "butt";
        g.lineWidth = w * 2 * S;
        g.beginPath();
        g.moveTo(px(a), py(s.y));
        g.lineTo(px(b), py(s.y - 0.8));
        g.stroke();
      }
    }
  /* the yard behind the wall, in cobbles */
  g.fillStyle = th.yard2;
  g.fillRect(0, py(0), c.width, 13 * S);
  for (let j = 0; j < 26; j++)
    for (let i = 0; i < 48; i++) {
      g.fillStyle = (i * 7 + j * 5) % 4 ? th.yard : th.yard2;
      g.beginPath();
      (g as any).roundRect(
        px(-W / 2 + i * 0.86 + (j % 2) * 0.43 + 0.04),
        py(-0.1 - j * 0.48) + 2,
        0.78 * S,
        0.41 * S,
        0.12 * S,
      );
      g.fill();
    }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const ground = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: tex }));
  ground.userData.own = true;
  ground.position.z = -(y1 - H / 2);
  group.add(ground);
  const far = new T.Mesh(
    new T.PlaneGeometry(260, 260).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ color: th.grass }),
  );
  far.userData.own = true;
  far.position.y = -0.03;
  group.add(far);
  const many = (geo: any, list: number[][], line = 0.03) => {
    for (const [G, mat] of [
      [geo, lam],
      [A.fat(geo, line), new T.MeshBasicMaterial({ color: A.INK, side: T.BackSide })],
    ] as any) {
      const m = new T.InstancedMesh(G, mat, Math.max(1, list.length));
      m.count = 0;
      m.max = list.length;
      for (const [x, y, s, a] of list) put(m, x, 0, y, 0, a, 0, s);
      m.frustumCulled = false;
      group.add(m);
    }
  };
  const trees: number[][] = [],
    bushes: number[][] = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1,
      y = r() * 27 + 0.8;
    trees.push([side * (5.9 + r() * 11), y, 0.85 + r() * 0.7, r() * TAU]);
  }
  const gap = (x: number, y: number, d: number) =>
    signs.some((s) =>
      [s.to, s.off].some((to) => Math.abs((LANES[s.from] + LANES[to]) / 2 - x) < 0.5 && Math.abs(s.y - 0.4 - y) < d),
    );
  for (const x of [-1.6, 1.6])
    for (let y = 2.4; y < 24; y += 3.1) {
      const b = [x + (r() - 0.5) * 0.08, y + r() * 0.5, 0.5 + r() * 0.12, r() * 0.8 - 0.4];
      if (!gap(x, b[1], 1.2)) bushes.push(b);
    }
  for (let i = 0; i < 26; i++)
    bushes.push([(i % 2 ? 1 : -1) * (5.1 + r() * 0.4), 0.8 + i * 0.9, 0.7 + r() * 0.4, r() * TAU]);
  many(A.tree(th.tree, th.tree2), trees);
  many(A.bush(th.tree, th.tree2), bushes, 0.025);
  many(
    A.fence(),
    [-1.6, 1.6].flatMap((x) =>
      [3.95, 7.05, 10.15, 13.25, 16.35].filter((y) => !gap(x, y, 1.35)).map((y) => [x, y, 0.75, 0]),
    ),
    0.02,
  );
  posts = signs.map((s) => {
    const g = solid(A.POST),
      board = solid(A.BOARD, 0.03);
    board.position.y = 1.36;
    g.add(board);
    g.position.set(signX(s), 0, -s.y);
    g.scale.setScalar(1.15);
    group.add(g);
    return { g, board, at: points(s) };
  });
  group.add(solid(A.wall(-34, 34)));
  for (const x of [-4.95, 4.95]) {
    const p = solid(A.post(x < 0 ? A.PLUM : "#e33b52"));
    p.position.x = x;
    group.add(p);
  }
};

/* ---------- the squares ---------- */
const HUE: Record<string, [string, string]> = {
  a: ["#2f9e4f", "#1f7a3a"],
  f: ["#2f7fe0", "#1c5cb0"],
  b: ["#8a45d6", "#6228a6"],
  s: ["#e0672a", "#b04813"],
  m: ["#c9930f", "#966a00"],
};
const icon = (g: CanvasRenderingContext2D, k: string) => {
  g.lineWidth = 9;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = g.fillStyle = "#fff";
  g.beginPath();
  if (k === "a") {
    g.arc(-14, 0, 36, -1.1, 1.1);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(2, -32);
    g.lineTo(2, 32);
    g.stroke();
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(-32, 0);
    g.lineTo(36, 0);
    g.moveTo(24, -11);
    g.lineTo(37, 0);
    g.lineTo(24, 11);
    g.stroke();
  } else if (k === "f") {
    g.moveTo(0, 38);
    g.lineTo(0, -4);
    g.moveTo(-18, -36);
    g.lineTo(-18, -14);
    g.quadraticCurveTo(-18, -2, 0, -2);
    g.quadraticCurveTo(18, -2, 18, -14);
    g.lineTo(18, -36);
    g.moveTo(0, -36);
    g.lineTo(0, -4);
    g.stroke();
  } else if (k === "b") {
    g.moveTo(-34, 22);
    g.lineTo(-38, -20);
    g.lineTo(-17, 0);
    g.lineTo(0, -30);
    g.lineTo(17, 0);
    g.lineTo(38, -20);
    g.lineTo(34, 22);
    g.closePath();
    g.fill();
    g.fillRect(-34, 27, 68, 9);
  } else if (k === "s") {
    g.ellipse(-19, -14, 20, 15, 0.7, 0, TAU);
    g.fill();
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-6, -2);
    g.lineTo(32, 32);
    g.stroke();
  } else {
    g.rotate(-0.6);
    g.fillRect(-5, -8, 11, 46);
    g.beginPath();
    (g as any).roundRect(-27, -34, 54, 26, 6);
    g.fill();
  }
};
const paint = (p: Pad, price: number, purse: number, level: number) => {
  const P = pads[p],
    can = price > 0 && purse >= price,
    part = price ? Math.min(20, Math.floor((purse / price) * 20)) : 0,
    key = `${price}|${level}|${can}|${part}`;
  if (P.key === key) return;
  P.key = key;
  const g: CanvasRenderingContext2D = P.c.getContext("2d")!,
    [c1, c2] = HUE[p[0]],
    done = !price;
  g.clearRect(0, 0, 288, 194);
  const box = (i: number, r: number) => {
    g.beginPath();
    (g as any).roundRect(i, i, 288 - 2 * i, 194 - 2 * i, r);
  };
  box(3, 36);
  g.fillStyle = A.INK;
  g.fill();
  box(9, 31);
  g.fillStyle = can ? A.GOLD : done ? "#8d8399" : "#e9e0f2";
  g.fill();
  box(19, 23);
  g.fillStyle = done ? "#5d5468" : c2;
  g.fill();
  /* it fills up while you save */
  g.save();
  g.clip();
  g.fillStyle = c1;
  g.globalAlpha = can ? 1 : 0.75;
  if (!done) g.fillRect(0, 194 - (194 * part) / 20, 288, 194);
  g.restore();
  g.save();
  g.translate(done ? 144 : 74, 90);
  g.globalAlpha = done ? 0.75 : 1;
  icon(g, p[0]);
  g.restore();
  if (p !== "mend")
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc((done ? 144 : 74) - 26 + i * 26, 156, 9, 0, TAU);
      g.fillStyle = i < level ? A.GOLD : "rgba(20,5,35,.45)";
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = A.INK;
      g.stroke();
    }
  if (!done) {
    const long = price > 99;
    g.font = `${long ? 66 : 78}px "Luckiest Guy","Arial Black",sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 15;
    g.strokeStyle = A.INK;
    g.strokeText(figures(price), long ? 204 : 196, 106);
    g.fillStyle = can ? "#fff" : "#ddd0ea";
    g.fillText(figures(price), long ? 204 : 196, 106);
  }
  P.tex.needsUpdate = true;
};
export const repaint = () => {
  for (const p of PADS) pads[p].key = "";
};
export const bump = (p: Pad, ok: boolean) => {
  if (ok) pads[p].pop = 1;
  else pads[p].no = 1;
};

/* ---------- small things that fly about ---------- */
let bits: any[] = [],
  ghosts: any[] = [],
  coins: any[] = [];
export const spray = (x: number, y: number, h: number, n: number, cols: string[], v = 4, r = 0.09) => {
  if (still) n >>= 1;
  while (n-- > 0 && bits.length < 400) {
    const a = Math.random() * TAU,
      s = Math.random() * v;
    bits.push({
      x,
      y,
      h,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      vh: 1.5 + Math.random() * v,
      r: r * (0.5 + Math.random()),
      c: cols[(Math.random() * cols.length) | 0],
      t: 0.5 + Math.random() * 0.4,
    });
  }
};
export const fall = (k: Kind, x: number, y: number) => {
  if (ghosts.length < 60)
    ghosts.push({
      k,
      x,
      y,
      h: 0.1,
      vx: (Math.random() - 0.5) * 3,
      vy: 1 + Math.random() * 2.5,
      vh: 3.5 + Math.random() * 2.5,
      w: 0,
      s: Math.random() < 0.5 ? 1 : -1,
      t: k === "boss" ? 1.4 : 0.7,
    });
};
export const toss = (x: number, y: number, n: number) => {
  for (let i = 0; i < n && coins.length < 70; i++)
    coins.push({ x: x + (Math.random() - 0.5) * 0.7, y: y + (Math.random() - 0.5) * 0.7, t: -i * 0.05 });
};
export const shake = (v: number) => {
  if (!still) view.shake = Math.max(view.shake, v);
};
const bar = (x: number, h: number, y: number, w: number, f: number, c: string) => {
  const a = -shot.P;
  put(inst.back, x, h, y, a, 0, 0, w + 0.12, 0.24, 0.01);
  f = clamp(f, 0, 1);
  put(inst.bar, x - (w * (1 - f)) / 2, h, y, a, 0, 0, w * f, 0.14, 0.02, col.set(c));
};
const JUICE: Record<Kind, string[]> = {
  turnip: ["#b04bc2", "#fbf3ff"],
  radish: ["#f0304f", "#fff0f2"],
  cabbage: ["#79c447", "#cdee92"],
  onion: ["#e9a93d", "#fff3d6"],
  shallot: ["#cf6f9e", "#ffe3ef"],
  chilli: ["#ff3b1a", "#ffd23a"],
  potato: ["#c68b4c", "#f3dba5"],
  carrot: ["#ffc21c", "#fff3b0"],
  boss: ["#ff8a1c", "#ffd23a", "#fff3a0"],
  bean: ["#8ee04a", "#5fb52f"],
};
export const juice = (k: Kind) => JUICE[k];

/* ---------- one frame ---------- */
export const draw = (g: Siege, dt: number, alpha: number, on: { mark: boolean; pads: boolean }) => {
  view.t += dt;
  const t = view.t;
  for (const k in inst) inst[k].count = 0;
  const sh = (x: number, y: number, r: number) => put(inst.shadow, x + 0.06, 0.05, y - 0.04, 0, 0, 0, r, r, r * 0.8),
    won = g.outcome?.won,
    lost = g.outcome && !won;
  for (const f of g.foes) {
    const k = KIND[f.kind],
      x = f.x,
      y = lerp(f.py, f.y, alpha),
      fast =
        f.kind === "radish" || f.kind === "carrot" || f.kind === "shallot"
          ? 19
          : f.kind === "potato"
            ? 6
            : f.kind === "boss"
              ? 4.5
              : f.kind === "bean"
                ? 14
                : 11,
      p = t * fast + f.id * 1.7,
      go = f.busy !== "fight" && !(f.back > 0.01),
      hop = lost || go ? Math.abs(Math.sin(p)) * (f.kind === "boss" ? 0.12 : 0.13) * (lost ? 2 : 1) : 0,
      leap = f.air > 0 ? Math.sin((1 - f.air) * Math.PI) * 1.35 : 0,
      hitting = f.busy === "fight" ? Math.max(0, (f.wait / k.every - 0.65) * 2.8) : 0;
    /* they lean back a little, so that you see their faces from above */ const tilt = (shot.P - 0.55) * 0.75,
      lean = f.busy === "push" ? 0.2 : hitting * 0.6 - tilt,
      sc = (f.kind === "potato" ? 1 : 1.06) * (f.hit > 0 ? 1.1 : 1),
      sq = 1 - (go ? Math.max(0, Math.cos(p * 2)) * 0.05 : 0);
    put(
      inst[f.kind],
      x,
      leap + hop + Math.max(0, -lean) * k.r * 0.6,
      y - hitting * 0.12,
      f.back < 0 ? tilt : lean,
      f.back < 0 ? Math.PI : Math.sin(p) * 0.1,
      Math.sin(p) * (go ? 0.13 : 0.03),
      sc,
      sc * sq,
      sc,
      f.hit > 0 ? HOT : WHITE,
    );
    sh(x, y, k.r * 1.05);
    if ((f.kind === "potato" || f.kind === "carrot" || f.kind === "cabbage") && f.hp < f.max)
      bar(x, f.kind === "potato" ? 1.75 : 1.25, y, f.kind === "potato" ? 1 : 0.62, f.hp / f.max, "#ff5140");
    if (f.kind === "boss") bar(x, 2.5, y, 2.2, f.hp / f.max, "#ff8a1c");
    if (f.kind === "chilli" && Math.random() < dt * 14) spray(x + 0.1, y, 1.1, 1, ["#ffb01f", "#ff5a1f"], 0.5, 0.06);
    if (f.kind === "carrot" && Math.random() < dt * 9) spray(x, y, 0.8, 1, ["#fff3b0", "#ffc42e"], 0.8, 0.05);
  }
  for (const s of g.stones) {
    const x = LANES[s.lane],
      y = lerp(s.py, s.y, alpha),
      j = s.push && s.hold ? Math.sin(t * 45) * 0.02 : 0;
    put(inst.stone, x + j, 0, y, s.v * 0.12, 0, Math.sin(s.y * 5) * 0.02, 1, 1, 1, s.hit > 0 ? HOT : WHITE);
    sh(x, y, 1.45);
    if (s.hp < s.max) bar(x, 1.95, y, 1.5, s.hp / s.max, "#c9d0dc");
    if (Math.abs(s.v) > 0.05) {
      if (Math.random() < dt * 16)
        spray(x + (Math.random() - 0.5) * 2.4, y - 0.5 * Math.sign(s.v), 0.1, 1, ["#fff", "#d8c3a0"], 0.6, 0.12);
      const up = s.v < 0,
        n = Math.abs(s.v) > 0.3 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const o = (t * (0.6 + Math.abs(s.v) * 2) + i / n) % 1,
          big = 1.15 * Math.sin(o * Math.PI);
        put(
          inst.chev,
          x,
          0.08,
          y + (up ? 0.9 + o * 1.3 : -0.8 - o * 1.3),
          0,
          up ? Math.PI : 0,
          0,
          big,
          1,
          big,
          col.set(up ? "#58e05a" : "#ff4836"),
        );
      }
    }
  }
  g.signs.forEach((s, n) => {
    const p = posts[n];
    if (!p) return;
    p.at += (points(s) - p.at) * Math.min(1, dt * 14);
    p.board.rotation.y = p.at;
    p.board.position.y = 1.36 + (on.mark ? Math.sin(t * 4 + n) * 0.04 : 0);
    sh(signX(s), s.y, 0.45);
    if (!on.mark) return;
    /* small arrows on the ground: this is where they go now */
    const to = s.on ? s.to : s.off,
      a = LANES[s.from],
      b = LANES[to];
    for (let i = 0; i < 3; i++) {
      const o = (t * 0.45 + i / 3) % 1,
        big = 0.62 * Math.sin(o * Math.PI);
      if (to === s.from) put(inst.chev, a, 0.07, s.y + 0.9 - o * 2.6, 0, 0, 0, big, 1, big, col.set("#fff4d0"));
      else
        put(
          inst.chev,
          lerp(a, b, 0.12 + o * 0.76),
          0.07,
          s.y - 0.1 - o * 0.6,
          0,
          b > a ? Math.PI / 2 : -Math.PI / 2,
          0,
          big,
          1,
          big,
          col.set("#ffe14a"),
        );
    }
  });
  for (const f of g.forks) {
    const y = lerp(f.py, f.y, alpha),
      move = Math.abs(f.y - f.py) > 0.002,
      jab = f.busy === "fight" ? Math.max(0, (f.wait / 0.8 - 0.6) * 2.5) : 0;
    put(
      inst.fork,
      f.x,
      won ? Math.abs(Math.sin(t * 7 + f.id)) * 0.35 : move ? Math.abs(Math.sin(t * 13 + f.id)) * 0.1 : 0,
      y + jab * 0.25,
      f.busy === "push" ? -0.3 : 0,
      won ? Math.PI : 0,
      move ? Math.sin(t * 13 + f.id) * 0.1 : 0,
      1.02,
      1.02,
      1.02,
      f.hit > 0 ? HOT : WHITE,
    );
    sh(f.x, y, 0.3);
    if (f.hp < f.max * 0.99) bar(f.x, 1.5, y, 0.5, f.hp / f.max, "#5ad15c");
  }
  g.archers.forEach((lv, l) => {
    const n = [0, 2, 3, 4][lv];
    for (let i = 0; i < n; i++) {
      const x = LANES[l] + [-0.9, 0.9, -0.35, 0.35][i];
      put(
        inst.archer,
        x,
        0.64 + (won ? Math.abs(Math.sin(t * 7 + i + l)) * 0.35 : 0),
        0.02,
        0,
        won ? Math.PI : Math.sin(t * 1.5 + i * 2) * 0.08,
        0,
        0.98,
      );
    }
  });
  for (const s of g.shots) {
    const k = clamp((s.t + alpha / 60) / s.T, 0, 1),
      x = lerp(s.x, s.tx, k),
      y = lerp(s.y, s.ty, k),
      h0 = s.kind === "ball" ? 1.3 : 1.15,
      arc = s.kind === "ball" ? 3.2 : s.kind === "bolt" ? 0.5 + s.ty * 0.1 : 0.1,
      h = lerp(h0, 0.4, k) + Math.sin(k * Math.PI) * arc;
    if (s.kind === "ball") {
      put(inst.ball, x, h, y, 0, 0, 0, 0.26, 0.26, 0.26, col.set("#b3562e"));
      sh(x, y, 0.28);
      if (Math.random() < 0.4) spray(x, y, h, 1, ["#ff8a5c", "#ffd9a0"], 0.4, 0.07);
    } else {
      const L = Math.max(0.5, Math.hypot(s.tx - s.x, s.ty - s.y)),
        pitch = Math.atan2((0.4 - h0 + Math.cos(k * Math.PI) * Math.PI * arc) / L, 1),
        b = s.kind === "bolt";
      put(
        inst.arrow,
        x,
        h,
        y,
        pitch,
        -Math.atan2(s.tx - s.x, s.ty - s.y),
        0,
        b ? 0.12 : 0.05,
        b ? 0.12 : 0.05,
        b ? 0.95 : 0.55,
        col.set(b ? ["#ffd23a", "#ffd23a", "#ff9a3a", "#d79aff"][g.bow] : "#fff"),
      );
      if (b && g.bow > 1 && Math.random() < 0.6)
        spray(x, y, h, 1, g.bow > 2 ? ["#d79aff", "#fff"] : ["#ffb01f", "#ff5a1f"], 0.4, 0.07);
    }
  }
  for (const d of ghosts) {
    d.t -= dt;
    d.vh -= 15 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.h = Math.max(0.05, d.h + d.vh * dt);
    d.w += dt * 8 * d.s;
    put(inst[d.k], d.x, d.h, d.y, -Math.abs(d.w) * 0.6, 0, d.w, clamp(d.t * 4, 0, 1), undefined, undefined, WHITE);
  }
  ghosts = ghosts.filter((d) => d.t > 0);
  for (const c of coins) {
    c.t += dt * 1.9;
    const k = clamp(c.t, 0, 1);
    put(
      inst.coin,
      lerp(c.x, 3.6, k * k),
      0.4 + Math.sin(Math.min(1, k * 2.4) * Math.PI) * 0.9 + k * k * 6,
      lerp(c.y, FAR + 1, k * k),
      0,
      c.t * 12,
      0,
      1.1 * (1 - k * 0.4),
    );
  }
  coins = coins.filter((c) => c.t < 1);
  for (const p of bits) {
    p.t -= dt;
    p.vh -= 12 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.h += p.vh * dt;
    if (p.h < 0.05) {
      p.h = 0.05;
      p.vh *= -0.4;
    }
    put(inst.bit, p.x, p.h, p.y, 0, 0, 0, p.r * Math.min(1, p.t * 3), undefined, undefined, col.set(p.c));
  }
  bits = bits.filter((p) => p.t > 0);
  /* the king: looks where he shoots, and turns to you when there is nothing to do */
  const K = g.king,
    a = g.aim,
    idle = !g.outcome && K.shot > 2.2,
    moving = Math.abs(K.x - LANES[a.lane]) > 0.05,
    turn = won || idle ? Math.PI : 0,
    kick = Math.max(0, 1 - K.shot * 6);
  king.rotation.y += (turn - king.rotation.y) * Math.min(1, dt * 7);
  king.position.set(
    K.x,
    (won ? Math.abs(Math.sin(t * 7)) * 0.4 : moving ? Math.abs(Math.sin(t * 16)) * 0.07 : 0) + 0.02,
    0.92 + kick * 0.08,
  );
  king.rotation.x = lost ? 1.4 : 0;
  king.scale.setScalar(1.22);
  bow.position.set(K.x, 0.42, 0.72 + kick * 0.18);
  bow.rotation.y = 0;
  bow.rotation.z = moving ? Math.sin(t * 30) * 0.03 : 0;
  bow.scale.setScalar(1.05);
  if (bow.lv !== g.bow) {
    bow.lv = g.bow;
    swap(bow, A.BOWS[g.bow], 0.02);
  }
  sh(K.x, -0.95, 0.55);
  frame.visible = spoon.visible = g.spoon > 0;
  if (g.spoon) {
    if (frame.lv !== g.spoon) {
      frame.lv = g.spoon;
      swap(frame, A.FRAME[g.spoon - 1], 0.02);
      swap(spoon, A.SPOONS[g.spoon - 1], 0.02);
    }
    const s = g.shots.find((q) => q.kind === "ball"),
      w = s ? clamp(1 - s.t / s.T, 0, 1) : 0;
    frame.position.set(1.6, 0, 2.2);
    spoon.position.set(1.6, 0.72, 2.36);
    spoon.rotation.x = 0.25 + (s ? w * 2.1 : 0);
    frame.scale.setScalar(0.95);
    spoon.scale.setScalar(0.95);
    sh(1.6, -2.2, 0.6);
  }
  const target = on.mark ? g.target() : null;
  mark.visible = on.mark;
  if (on.mark) {
    const f = target?.foe,
      s = target?.stone;
    mark.position.set(f ? f.x : LANES[a.lane], 0.09, -(f ? f.y : s ? s.y - 0.1 : a.y));
    const k = (f ? KIND[f.kind].r * 1.5 + 0.2 : s ? 1.6 : 0.85) * (1 + Math.sin(t * 6) * 0.06);
    mark.scale.set(k, 1, k);
    mark.material.color.set(target ? "#ffdd3a" : "#ffffff");
    mark.material.opacity = target ? 1 : 0.7;
  }
  for (const p of PADS) {
    const P = pads[p],
      price = g.price(p),
      show = on.pads && g.has(p);
    P.m.visible = show;
    if (!show) continue;
    paint(p, price, g.purse, g.built(p));
    P.pop = Math.max(0, P.pop - dt * 3);
    P.no = Math.max(0, P.no - dt * 3);
    const can = price > 0 && g.purse >= price,
      k = 1 + Math.sin(P.pop * Math.PI) * 0.16 + (can ? Math.sin(t * 5 + SPOT[p][0]) * 0.02 : 0);
    P.m.scale.set(k, 1, k);
    P.m.position.x = SPOT[p][0] + Math.sin(P.no * 25) * 0.09 * P.no;
    P.m.position.y = 0.04 + P.pop * 0.05;
  }
  if (g.wall < 40 && Math.random() < dt * 9)
    spray((Math.random() - 0.5) * 9, 0.1, 0.6, 1, ["#ff8a1f", "#ffc928", "#555"], 0.8, 0.14);
  for (const k in inst) {
    const m = inst[k];
    m.visible = m.count > 0;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    if (m.line) {
      m.line.count = m.count;
      m.line.visible = m.visible;
    }
  }
  view.shake = Math.max(0, view.shake - dt * 1.4);
  const q = view.shake * 0.5;
  place(shot.P, shot.D, shot.ty);
  cam.position.x += (Math.random() - 0.5) * q;
  cam.position.y += (Math.random() - 0.5) * q;
  ren.render(scene, cam);
};
export const calls = () => ren.info.render;
