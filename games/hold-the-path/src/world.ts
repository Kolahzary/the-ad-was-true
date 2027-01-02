// The 3D world: island, buildings, crowds, coins and the camera. It only reads the game, it never changes it.
import { at, CART, onto, HALF, LIMX, PUSH, RIVER, type Sim, type Site, type Unit } from "./sim";
import type { Build } from "./maps";
import * as M from "./models";
import { figures, t } from "../../../shared/kit";
const T: any = (window as any).THREE,
  TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v),
  lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
let ren: any, scene: any, cam: any, lam: any, sun: any, hemi: any, sea: any, seaTex: any;
const inst: Record<string, any> = {},
  SIDE = 10;
const lev: any = { group: null, sites: [], forts: [], castle: null, boat: null };
export const view = { shake: 0, x: 0, y: 0, fly: 0, flyFrom: 0, t: 0, w: 1, h: 1, ratio: 1, wide: 13 };
let bits: any[] = [],
  ghosts: any[] = [],
  flying: any[] = [];
const e3 = new T.Euler(),
  q4 = new T.Quaternion(),
  v3 = new T.Vector3(),
  s3 = new T.Vector3(),
  m4 = new T.Matrix4(),
  m5 = new T.Matrix4(),
  col = new T.Color(),
  WHITE = new T.Color(1, 1, 1);
const crowd = (name: string, geo: any, n: number, mat = lam) => {
  const m = new T.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.count = 0;
  m.max = n;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(m);
  inst[name] = m;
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
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

export const init = (cv: HTMLCanvasElement) => {
  ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(36, 1, 1, 160);
  scene.fog = new T.Fog("#bfe3f5", 40, 78);
  hemi = new T.HemisphereLight("#ffffff", "#6f8fb5", 1.9);
  sun = new T.DirectionalLight("#fff0cf", 2.5);
  sun.position.set(-6, 11, 5);
  scene.add(hemi, sun);
  lam = new T.MeshLambertMaterial({ vertexColors: true });
  for (const [k, [body, arm]] of Object.entries(M.FOLK)) {
    const n = k === "hero" || k === "boss" ? 3 : k === "soldier" || k === "grunt" ? 150 : 60;
    crowd(k, body, n);
    crowd(k + "Arm", arm, n);
  }
  crowd(
    "shadow",
    new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
    420,
    new T.MeshBasicMaterial({ color: "#0c2340", transparent: true, opacity: 0.24, depthWrite: false }),
  ).renderOrder = 1;
  crowd("coin", M.coin(), 260);
  crowd("bit", M.gem, 420, new T.MeshLambertMaterial({ color: "#fff" }));
  crowd("ball", M.gem, 40, new T.MeshLambertMaterial({ color: "#26354f" }));
  crowd("arrow", M.slab, 120, new T.MeshBasicMaterial({ color: "#fff" }));
  crowd(
    "back",
    M.slab,
    60,
    new T.MeshBasicMaterial({ color: "#14233f", depthTest: false, transparent: true }),
  ).renderOrder = 8;
  crowd(
    "bar",
    M.slab,
    60,
    new T.MeshBasicMaterial({ color: "#fff", depthTest: false, transparent: true }),
  ).renderOrder = 9;
  seaTex = canvas(256, 256, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 256, 256);
    g.lineCap = "round";
    let q = 9;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 30; i++) {
      g.strokeStyle = i % 3 ? "rgba(215,235,245,.9)" : "rgba(180,215,235,.9)";
      g.lineWidth = 3 + r() * 3;
      const x = 14 + r() * 200,
        y = 10 + r() * 236,
        l = 12 + r() * 26;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l / 2, y - 7, x + l, y);
      g.stroke();
    }
  });
  seaTex.wrapS = seaTex.wrapT = T.RepeatWrapping;
  seaTex.repeat.set(22, 22);
  sea = new T.Mesh(new T.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: seaTex }));
  sea.position.y = -1.3;
  scene.add(sea);
  addEventListener("resize", size);
  size();
};
export const size = () => {
  view.w = innerWidth;
  view.h = innerHeight;
  const a = view.w / view.h;
  ren.setPixelRatio(Math.min(between.dots(), 2) * view.ratio);
  ren.setSize(view.w, view.h, false);
  cam.aspect = a;
  view.wide = clamp(20 * a + 2.6, 11.8, 30);
  cam.updateProjectionMatrix();
};
export const quality = (r: number) => {
  view.ratio = r;
  size();
};

/* ---------- the island ---------- */
const nz = (y: number, k: number) =>
  Math.sin(y * 0.9 + k) * 0.35 + Math.sin(y * 2.3 + k * 2.1) * 0.2 + Math.sin(y * 0.37 + k * 5) * 0.35;
const free = (o: any) =>
  o.traverse?.((m: any) => {
    if (m.userData.own) {
      m.geometry?.dispose();
      m.material?.map?.dispose();
      m.material?.dispose();
    }
  });
/** How far a place is from the nearest path. */
const away = (g: Sim, x: number, y: number) => Math.min(...g.ways.map((p) => onto(p, x, y).d));
export const load = (g: Sim) => {
  if (lev.group) {
    scene.remove(lev.group);
    free(lev.group);
  }
  bits = [];
  ghosts = [];
  flying = [];
  const G = (lev.group = new T.Group()),
    th = g.def.theme,
    own = (m: any) => {
      m.userData.own = true;
      G.add(m);
      return m;
    };
  scene.add(G);
  const y0 = -4.5,
    y1 = Math.max(...[...g.def.line, ...(g.def.line2 ?? [])].map((l) => l[1])) + 6,
    len = y1 - y0,
    half = (y: number, k: number) => {
      const t = ((y - y0) / len) * 2 - 1;
      return (SIDE - 0.5 + nz(y, k)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 14 * (len / 45))));
    };
  scene.background = new T.Color(th.sky);
  scene.fog.color.set(th.sky);
  sea.material.color.set(th.sea);
  hemi.groundColor.set(th.ground2);
  /* painted ground */
  const pp = Math.min(44, 4000 / len),
    W = 22,
    px = (x: number) => (x + W / 2) * pp,
    py = (y: number) => (y1 + 0.5 - y) * pp;
  let q = 77;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const tex = canvas(Math.round(W * pp), Math.round((len + 1) * pp), (c) => {
    c.fillStyle = th.ground;
    c.fillRect(0, 0, 5000, 5000);
    for (let i = 0; i < len * 3; i++) {
      const x = px((r() - 0.5) * 21),
        y = py(y0 + r() * len),
        s = (0.8 + r() * 2.2) * pp,
        f = c.createRadialGradient(x, y, 0, x, y, s);
      f.addColorStop(0, th.ground2);
      f.addColorStop(1, th.ground2 + "00");
      c.fillStyle = f;
      c.fillRect(x - s, y - s, 2 * s, 2 * s);
    }
    const line = (w: number, s: string, dx = 0) => {
      c.strokeStyle = s;
      c.lineWidth = w * pp;
      c.beginPath();
      for (const w of g.ways)
        w.pts.forEach((p, i) => (i ? c.lineTo(px(p.x + dx), py(p.y + dx)) : c.moveTo(px(p.x + dx), py(p.y + dx))));
      c.stroke();
    };
    c.lineCap = c.lineJoin = "round";
    line(HALF * 2 + 1.35, th.ground2);
    line(HALF * 2 + 1, th.path2);
    line(HALF * 2 + 0.66, th.path);
    for (let i = 0; i < g.path.len * 5 * g.ways.length; i++) {
      const w = g.ways[i % g.ways.length],
        p = at(w, r() * w.len, (r() - 0.5) * 2 * HALF * 1.1),
        s = (0.1 + r() * 0.2) * pp;
      c.fillStyle = i % 3 ? th.path2 : th.ground2;
      c.globalAlpha = 0.65;
      c.beginPath();
      c.ellipse(px(p.x), py(p.y), s * 1.4, s, r() * 3, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < len * 9; i++) {
      const x = (r() - 0.5) * 19,
        y = y0 + r() * len;
      if (away(g, x, y) < HALF + 0.7) continue;
      c.strokeStyle = i % 2 ? th.ground2 : th.edge;
      c.globalAlpha = 0.6;
      c.lineWidth = 0.06 * pp;
      c.beginPath();
      for (const d of [-0.1, 0, 0.1]) {
        c.moveTo(px(x + d), py(y));
        c.lineTo(px(x + d * 1.7), py(y + 0.2));
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    if (g.river) {
      const R = g.river,
        bank = (o: number, s: string) => {
          c.fillStyle = s;
          c.beginPath();
          for (let x = -11; x <= 11; x += 0.5) c.lineTo(px(x), py(R.y + RIVER + o + Math.sin(x * 1.3) * 0.12));
          for (let x = 11; x >= -11; x -= 0.5) c.lineTo(px(x), py(R.y - RIVER - o + Math.sin(x * 1.1 + 2) * 0.12));
          c.fill();
        };
      bank(0.45, th.rock);
      bank(0.2, th.edge);
      bank(0, th.sea);
      c.lineWidth = 0.07 * pp;
      c.strokeStyle = "#fff";
      for (let i = 0; i < 46; i++) {
        const x = (r() - 0.5) * 20,
          y = R.y + (r() - 0.5) * RIVER * 1.6,
          l = 0.4 + r() * 0.8;
        c.globalAlpha = 0.25 + r() * 0.3;
        c.beginPath();
        c.moveTo(px(x), py(y));
        c.quadraticCurveTo(px(x + l / 2), py(y + 0.14), px(x + l), py(y));
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  });
  tex.anisotropy = 8;
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    N = 10,
    rows = Math.ceil(len * 1.6);
  for (let j = 0; j <= rows; j++) {
    const y = y0 + (j / rows) * len,
      a = -half(y, 1),
      b = half(y, 4);
    for (let i = 0; i <= N; i++) {
      const x = lerp(a, b, i / N);
      pos.push(x, 0, -y);
      uv.push((x + W / 2) / W, (y - y0 + 0.5) / (len + 1));
      if (i < N && j < rows) {
        const k = j * (N + 1) + i;
        idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  own(new T.Mesh(geo, new T.MeshLambertMaterial({ map: tex })));
  /* cliffs and foam */
  const ring: [number, number][] = [];
  for (let j = 0; j <= rows; j++) {
    const y = y0 + (j / rows) * len;
    ring.push([half(y, 4), y]);
  }
  for (let j = rows; j >= 0; j--) {
    const y = y0 + (j / rows) * len;
    ring.push([-half(y, 1), y]);
  }
  const skirt = (out: number, h0: number, h1: number, c0: string, c1: string, basic = false) => {
    const p: number[] = [],
      c: number[] = [],
      A = new T.Color(c0),
      B = new T.Color(c1),
      ix: number[] = [],
      cy = (y0 + y1) / 2;
    ring.forEach(([x, y], i) => {
      const n = Math.hypot(x, (y - cy) * 0.35) || 1,
        ox = (x / n) * out,
        oy = (((y - cy) * 0.35) / n) * out;
      p.push(x, h0, -y, x + ox, h1, -(y + oy));
      c.push(A.r, A.g, A.b, B.r, B.g, B.b);
      if (i) {
        const k = i * 2;
        ix.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
    });
    const s = new T.BufferGeometry();
    s.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    s.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    s.setIndex(ix);
    s.computeVertexNormals();
    return own(
      new T.Mesh(
        s,
        new (basic ? T.MeshBasicMaterial : T.MeshLambertMaterial)({
          vertexColors: true,
          side: T.DoubleSide,
          transparent: basic,
          opacity: basic ? 0.75 : 1,
        }),
      ),
    );
  };
  skirt(0.12, 0, -0.35, th.edge, th.edge);
  skirt(0.3, -0.3, -1.6, th.rock, th.sea);
  lev.foam = skirt(1.3, -1.22, -1.24, "#ffffff", th.sea, true);
  /* trees and rocks */
  const snow = g.def.id === "snow",
    kinds = [
      g.def.id === "desert" || g.def.id === "shore"
        ? M.palm(th.tree, th.tree2)
        : g.def.id === "lava"
          ? M.dead(th.tree)
          : g.def.id === "blossom" || g.def.id === "autumn" || g.def.id === "dusk"
            ? M.crown(th.tree, th.tree2)
            : g.def.id === "night"
              ? M.mushroom(th.tree, th.tree2)
              : M.tree(snow, th.tree, snow ? "#3d9480" : th.tree2),
      M.rock(th.rock),
    ],
    spots: number[][][] = [[], []];
  for (let i = 0; i < 900 && spots[0].length < len * 1.5; i++) {
    const x = (r() - 0.5) * 19,
      y = y0 + 1 + r() * (len - 2);
    if (Math.abs(x) > Math.min(half(y, 1), half(y, 4)) - 0.7 || away(g, x, y) < 2.5) continue;
    if (g.river && Math.abs(y - g.river.y) < RIVER + 0.9) continue;
    if (
      Math.hypot(x - g.base.x, y - g.base.y) < 3.4 ||
      g.forts.some((f) => Math.hypot(f.x - x, f.y - y) < 3.9) ||
      g.sites.some((s) => Math.hypot(s.x - x, s.y - y) < 1.9 || Math.hypot(s.bx - x, s.by - y) < 2.1) ||
      /* a tree just below a pad would hide it */
      (g.def.airy && g.sites.some((s) => Math.abs(s.x - x) < 1.7 && s.y - y > 0 && s.y - y < 3.4))
    )
      continue;
    if (spots.flat().some((p) => Math.hypot(p[0] - x, p[1] - y) < 1.05)) continue;
    spots[r() < 0.8 ? 0 : 1].push([x, y, 0.75 + r() * 0.6, r() * TAU]);
  }
  spots.forEach((list, k) => {
    const m = new T.InstancedMesh(kinds[k], lam, Math.max(1, list.length));
    m.count = 0;
    m.max = list.length;
    for (const [x, y, s, a] of list) {
      put(m, x, 0, y, 0, a, 0, s);
    }
    m.frustumCulled = false;
    G.add(m);
  });
  lev.trees = spots[0];
  lev.castle = new T.Mesh(M.castle(), lam);
  lev.castle.position.set(g.base.x, 0, -g.base.y);
  G.add(lev.castle);
  lev.forts = g.forts.map((f, i) => {
    const big = i === g.forts.length - 1,
      m: any = new T.Mesh(f.roll ? M.rollingFort(big) : M.fort(big, g.def.iron), lam);
    if (f.roll) {
      const w = M.wheel();
      for (const [x, z] of [
        [-1, -0.8],
        [1, -0.8],
        [-1, 0.8],
        [1, 0.8],
      ]) {
        const k = new T.Mesh(w, lam);
        k.position.set(x * (big ? 1.68 : 1.36), 0.56, z * (big ? 1.25 : 1));
        m.add(k);
      }
    }
    m.position.set(f.x, 0, -f.y);
    G.add(m);
    return m;
  });
  lev.sites = g.sites.map((s) => {
    const P: any = { c: document.createElement("canvas"), key: "", b: null, bar: null, pop: 0 };
    P.c.width = P.c.height = 256;
    P.tex = new T.CanvasTexture(P.c);
    P.tex.colorSpace = T.SRGBColorSpace;
    P.tex.anisotropy = 8;
    P.pad = own(
      new T.Mesh(
        new T.PlaneGeometry(2.25, 2.25).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ map: P.tex, transparent: true, depthWrite: false }),
      ),
    );
    P.pad.position.set(s.x, 0.03, -s.y);
    P.pad.renderOrder = 2;
    P.pad.visible = false;
    if (s.or > s.i) {
      /* two pads for one place: "or" stands between them */
      const o = g.sites[s.or];
      P.or = own(
        new T.Mesh(
          new T.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2),
          new T.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            map: canvas(128, 128, (c) => {
              c.fillStyle = "#14233f";
              c.beginPath();
              c.arc(64, 64, 50, 0, TAU);
              c.fill();
              c.fillStyle = "#ffc928";
              c.textAlign = "center";
              c.textBaseline = "middle";
              const word = t("or");
              let high = 64;
              do c.font = `${high}px "Lilita One","Arial Black",sans-serif`;
              while (c.measureText(word).width > 84 && (high -= 4) > 24);
              c.fillText(word, 64, 62);
            }),
          }),
        ),
      );
      P.or.position.set((s.x + o.x) / 2, 0.05, -s.y - 0.2);
      P.or.renderOrder = 3;
    }
    return P;
  });
  lev.bridge = null;
  lev.cart = null;
  if (g.def.iron) {
    lev.cart = new T.Mesh(M.cart(), lam);
    const w = M.wheel();
    for (const [x, z] of [
      [-0.66, -0.5],
      [0.66, -0.5],
      [-0.66, 0.5],
      [0.66, 0.5],
    ]) {
      const k = new T.Mesh(w, lam);
      k.position.set(x, 0.36, z);
      k.scale.setScalar(0.6);
      lev.cart.add(k);
    }
    /* how near one has to be */
    lev.near = own(
      new T.Mesh(
        new T.RingGeometry(PUSH - 0.16, PUSH, 40).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.8, depthWrite: false }),
      ),
    );
    lev.near.renderOrder = 2;
    lev.cart.visible = lev.near.visible = false;
    G.add(lev.cart);
  }
  if (g.river) {
    const R = g.river,
      a = at(g.path, R.s - 1),
      b = at(g.path, R.s + 1);
    lev.bridge = new T.Mesh(M.bridge(RIVER + 0.45), lam);
    lev.bridge.position.set(R.x, 0, -R.y);
    lev.bridge.rotation.y = -Math.atan2(b.x - a.x, b.y - a.y);
    G.add(lev.bridge);
  }
  lev.boat = new T.Mesh(M.boat(), lam);
  lev.boat.visible = false;
  G.add(lev.boat);
  g.sites.forEach((s) => s.level && building(g, s));
  view.x = g.hero.x;
  view.y = g.hero.y;
};
/** Puts up the building of a pad, or swaps it for the next level. */
export const building = (g: Sim, s: Site) => {
  const P = lev.sites[s.i];
  if (P.b) {
    lev.group.remove(P.b);
    P.b = null;
  }
  if (!s.level || s.type === "bridge" || s.type === "cart") return;
  const b = (P.b = new T.Group()),
    m = new T.Mesh(M.HOUSE[s.type](s.level - 1), lam);
  b.add(m);
  P.bar = null;
  P.pop = 1;
  if (s.type === "wall") {
    const p = at(g.ways[s.way], s.s),
      a = at(g.ways[s.way], s.s + 0.4),
      dx = a.x - p.x,
      dy = a.y - p.y;
    b.position.set(p.x, 0, -p.y);
    b.rotation.y = -Math.atan2(dx, dy);
    b.scale.setScalar(0.92);
  } else b.position.set(s.bx, 0, -s.by);
  if (s.type === "cannon") {
    P.bar = new T.Mesh(M.barrel(), lam);
    P.bar.position.y = 0.95;
    P.bar.scale.setScalar(s.level > 1 ? 1.35 : 1.1);
    b.add(P.bar);
  }
  lev.group.add(b);
};
export const aim = (s: { x: number; y: number }, x: number, y: number, g: Sim) => {
  const k = g.sites.find((q) => q.type === "cannon" && q.level && Math.hypot(q.bx - s.x, q.by - s.y) < 0.1);
  const P = k && lev.sites[k.i];
  if (P?.bar) {
    P.to = -Math.atan2(x - s.x, y - s.y);
    P.kick = 1;
  }
};

/* ---------- the pads ---------- */
const sign: Record<Build, (g: CanvasRenderingContext2D) => void> = {
  barracks: (g) => {
    g.beginPath();
    g.arc(0, 4, 30, Math.PI, 0);
    g.lineTo(30, 20);
    g.lineTo(12, 20);
    g.lineTo(12, 8);
    g.lineTo(-12, 8);
    g.lineTo(-12, 20);
    g.lineTo(-30, 20);
    g.closePath();
    g.fill();
    g.fillRect(-4, -42, 8, 18);
  },
  tower: (g) => {
    g.beginPath();
    for (const [x, y] of [
      [-20, 34],
      [-15, -8],
      [-24, -8],
      [-24, -32],
      [-12, -32],
      [-12, -22],
      [-5, -22],
      [-5, -32],
      [5, -32],
      [5, -22],
      [12, -22],
      [12, -32],
      [24, -32],
      [24, -8],
      [15, -8],
      [20, 34],
    ])
      g.lineTo(x, y);
    g.fill();
  },
  cannon: (g) => {
    g.save();
    g.rotate(-0.45);
    g.fillRect(-26, -16, 58, 24);
    g.restore();
    g.beginPath();
    g.arc(-12, 18, 17, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(34, -26, 9, 0, TAU);
    g.fill();
  },
  wall: (g) => {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) g.fillRect(-36 + i * 25 - (j % 2) * 8, -28 + j * 20, 21, 16);
  },
  mine: (g) => {
    g.lineWidth = 9;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-22, 32);
    g.lineTo(16, -14);
    g.stroke();
    g.beginPath();
    g.moveTo(-14, -26);
    g.quadraticCurveTo(22, -34, 32, 8);
    g.stroke();
  },
  bridge: (g) => {
    g.fillRect(-44, 2, 88, 11);
    g.fillRect(-36, 10, 10, 24);
    g.fillRect(26, 10, 10, 24);
    g.lineWidth = 9;
    g.beginPath();
    g.arc(0, 20, 44, Math.PI * 1.13, Math.PI * 1.87);
    g.stroke();
    for (const x of [-20, 0, 20]) g.fillRect(x - 3, -22 + Math.abs(x) * 0.3, 6, 26);
  },
  cart: (g) => {
    g.fillRect(-34, 4, 62, 10);
    for (const x of [-26, 2]) g.fillRect(x, -22, 22, 23);
    g.fillRect(-12, -46, 22, 21);
    g.lineWidth = 7;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(28, 8);
    g.lineTo(44, -8);
    g.stroke();
    for (const x of [-20, 16]) {
      g.beginPath();
      g.arc(x, 24, 11, 0, TAU);
      g.fill();
    }
  },
  smith: (g) => {
    g.beginPath();
    for (const [x, y] of [
      [-36, -22],
      [34, -22],
      [34, -8],
      [12, -2],
      [12, 14],
      [24, 30],
      [-24, 30],
      [-12, 14],
      [-12, 0],
      [-30, -6],
    ])
      g.lineTo(x, y);
    g.fill();
  },
};
const paint = (P: any, s: Site, purse: number, on: boolean) => {
  const can = purse >= s.left,
    key = `${s.left}|${s.full}|${s.level}|${can}|${on}`;
  if (P.key === key) return;
  P.key = key;
  const g: CanvasRenderingContext2D = P.c.getContext("2d")!,
    up = s.level > 0;
  g.clearRect(0, 0, 256, 256);
  const box = (a: number, r: number) => {
    g.beginPath();
    (g as any).roundRect(a, a, 256 - 2 * a, 256 - 2 * a, r);
  };
  box(22, 26);
  g.fillStyle = up ? "rgba(52,60,160,.88)" : "rgba(28,98,214,.88)";
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = "#ffc928";
  const f = 1 - s.left / s.full;
  g.globalAlpha = 0.9;
  g.fillRect(0, 234 - 212 * f, 256, 212 * f + 30);
  g.restore();
  g.lineWidth = 13;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let k = 0; k < 4; k++) {
    g.save();
    g.translate(128, 128);
    g.rotate((k * Math.PI) / 2);
    g.strokeStyle = on ? "#fff" : can ? "#ff9a1f" : "#dfeaff";
    g.beginPath();
    g.moveTo(-116, -72);
    g.lineTo(-116, -104);
    g.quadraticCurveTo(-116, -116, -104, -116);
    g.lineTo(-72, -116);
    g.stroke();
    g.restore();
  }
  g.save();
  g.translate(up ? 108 : 128, 88);
  g.fillStyle = g.strokeStyle = "#fff";
  g.shadowColor = "rgba(8,20,50,.55)";
  g.shadowOffsetY = 4;
  sign[s.type](g);
  g.restore();
  if (up) {
    g.fillStyle = "#8dff6a";
    g.strokeStyle = "#14233f";
    g.lineWidth = 7;
    g.beginPath();
    for (const [x, y] of [
      [186, 46],
      [218, 82],
      [200, 82],
      [200, 120],
      [172, 120],
      [172, 82],
      [154, 82],
    ])
      g.lineTo(x, y);
    g.closePath();
    g.stroke();
    g.fill();
  }
  g.font = '92px "Lilita One","Arial Black",sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = 15;
  g.strokeStyle = "#14233f";
  g.strokeText(figures(s.left), 128, 180);
  g.fillStyle = "#fff";
  g.fillText(figures(s.left), 128, 180);
  P.tex.needsUpdate = true;
};

/* ---------- small things that fly about ---------- */
export const spray = (x: number, y: number, h: number, n: number, cols: string[], v = 4, r = 0.1) => {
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
      vh: 2 + Math.random() * v,
      r: r * (0.5 + Math.random()),
      c: cols[(Math.random() * cols.length) | 0],
      t: 0.6 + Math.random() * 0.4,
    });
  }
};
export const fall = (u: Unit) => {
  if (ghosts.length < 50)
    ghosts.push({
      k: u.kind,
      x: u.x,
      y: u.y,
      h: 0.1,
      vx: (Math.random() - 0.5) * 3,
      vy: (u.mine ? -1 : 1) * (1 + Math.random() * 2.5),
      vh: 3.5 + Math.random() * 2.5,
      a: -u.face,
      w: 0,
      t: 0.75,
    });
};
export const toss = (x: number, y: number, x2: number, y2: number) => {
  if (flying.length < 70) flying.push({ x, y, x2, y2, t: 0 });
};
export const shake = (v: number) => {
  if (!still) view.shake = Math.max(view.shake, v);
};
/** For the test: is somebody behind the castle? */
export const inside = () => ({ cam, castle: lev.castle });
export const screen = (x: number, y: number, h = 0): [number, number] => {
  v3.set(x, h, -y).project(cam);
  return [((v3.x + 1) / 2) * view.w, ((1 - v3.y) / 2) * view.h];
};

/* ---------- one frame ---------- */
const bar = (x: number, h: number, y: number, w: number, f: number, c: string) => {
  put(inst.back, x, h, y, -0.96, 0, 0, w + 0.12, 0.26, 0.01);
  f = clamp(f, 0, 1);
  put(inst.bar, x - (w * (1 - f)) / 2, h, y, -0.96, 0, 0, w * f, 0.16, 0.02, col.set(c));
};
export const draw = (g: Sim, dt: number, alpha: number, look?: { x: number; y: number }) => {
  view.t += dt;
  const t = view.t;
  for (const k in inst) inst[k].count = 0;
  const sh = (x: number, y: number, r: number) => put(inst.shadow, x + 0.08, 0.045, y - 0.05, 0, 0, 0, r);
  const folk = (u: Unit, h = 0) => {
    const F = M.FOLK[u.kind],
      x = lerp(u.px, u.x, alpha),
      y = lerp(u.py, u.y, alpha),
      A = u as any;
    let d = u.face - (A.f ?? (A.f = u.face));
    d -= TAU * Math.round(d / TAU);
    A.f += d * Math.min(1, dt * 12);
    const p =
        t * (u.kind === "runner" || u.kind === "thief" ? 17 : u.kind === "brute" || u.kind === "boss" ? 7 : 12) +
        u.id * 1.7,
      go = u.moving ? 1 : 0,
      big = u.hit > 0 ? 1.08 : 1,
      s = F[4] * big,
      m = inst[u.kind],
      a = inst[u.kind + "Arm"];
    if (m.count >= m.max) return;
    const lunge = u.swing > 0.5 ? (u.swing - 0.5) * 0.35 : 0;
    e3.set(-0.1 * go - lunge, -A.f, Math.sin(p) * 0.09 * go, "YXZ");
    q4.setFromEuler(e3);
    e3.order = "XYZ";
    m4.compose(v3.set(x, h + Math.abs(Math.sin(p)) * 0.1 * go * F[4], -y), q4, s3.set(s, s, s));
    const c = u.hit > 0 ? col.setRGB(2.4, 2.2, 2) : WHITE;
    m.setMatrixAt(m.count, m4);
    m.setColorAt(m.count++, c);
    e3.set(u.swing > 0 ? -0.55 + u.swing * 2.5 : 0.12 + Math.sin(p) * 0.35 * go, 0, 0);
    q4.setFromEuler(e3);
    m5.compose(v3.set(F[2], F[3], 0), q4, s3.set(1, 1, 1));
    m4.multiply(m5);
    a.setMatrixAt(a.count, m4);
    a.setColorAt(a.count++, c);
    sh(x, y, 0.32 * F[4] * (u.kind === "boss" ? 1.6 : u.kind === "brute" ? 1.35 : 1));
    if ((u.kind === "brute" || u.kind === "boss" || u.kind === "knight") && u.hp < u.max && u.kind !== "boss")
      bar(x, F[4] * 1.75, y, 0.9, u.hp / u.max, u.mine ? "#46c04b" : "#ff4a3a");
  };
  for (const u of g.units) folk(u, g.over === "win" && u.mine ? Math.abs(Math.sin(t * 7 + u.id)) * 0.35 : 0);
  const h = g.hero;
  if (!g.heroDown) {
    folk(h, g.over === "win" ? Math.abs(Math.sin(t * 7)) * 0.5 : 0);
    const x = lerp(h.px, h.x, alpha),
      y = lerp(h.py, h.y, alpha);
    if (h.hp < h.max) bar(x, 1.75, y, 1.1, h.hp / h.max, "#46c04b");
    const n = Math.min(16, Math.ceil(g.purse / 18)),
      f = (h as any).f ?? 0;
    for (let i = 0; i < n; i++)
      put(
        inst.coin,
        x - Math.sin(f) * 0.42,
        0.5 + i * 0.075,
        y - Math.cos(f) * 0.42,
        Math.PI / 2,
        0,
        0,
        1.05,
        1.05,
        0.8,
      );
  }
  for (const c of g.coins) {
    const k = clamp(c.t / 0.35, 0, 1),
      big = c.v > 12 ? 1.6 : c.v > 6 ? 1.3 : 1.05,
      x = lerp(c.fx, c.x, k),
      y = lerp(c.fy, c.y, k);
    put(inst.coin, x, 0.24 + Math.sin(k * Math.PI) * 1.1 + Math.sin(t * 4 + c.id) * 0.04, y, 0, t * 3 + c.id, 0, big);
    sh(x, y, 0.17 * big);
  }
  for (const s of g.shots) {
    const k = s.t / s.T,
      x = lerp(s.x, s.tx, k),
      y = lerp(s.y, s.ty, k),
      top = s.kind === "ball" ? 1.7 : 0.5,
      H = lerp(s.h, s.fort ? 1.6 : 0.45, k) + Math.sin(k * Math.PI) * top;
    if (s.kind === "ball") {
      put(inst.ball, x, H, y, 0, 0, 0, 0.23);
      sh(x, y, 0.2);
      if (Math.random() < 0.3) spray(x, y, H, 1, ["#ddd", "#fff"], 0.3, 0.08);
    } else {
      const dh =
        (lerp(s.h, 0.45, 1) - s.h) / Math.max(0.5, Math.hypot(s.tx - s.x, s.ty - s.y)) + Math.cos(k * Math.PI) * 0.3;
      put(
        inst.arrow,
        x,
        H,
        y,
        dh,
        -Math.atan2(s.tx - s.x, s.ty - s.y),
        0,
        0.055,
        0.055,
        0.62,
        col.set(s.kind === "fire" ? "#ff8a1f" : s.kind === "dart" ? "#7a1fd0" : "#ffffff"),
      );
      if (s.kind === "fire" && Math.random() < 0.5) spray(x, y, H, 1, ["#ffb01f", "#ff5a1f"], 0.4, 0.07);
    }
  }
  for (const d of ghosts) {
    d.t -= dt;
    d.vh -= 15 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.h = Math.max(0.05, d.h + d.vh * dt);
    d.w += dt * 7;
    const s = M.FOLK[d.k][4] * clamp(d.t * 4, 0, 1);
    put(inst[d.k], d.x, d.h, d.y, d.w, d.a, 0, s, s, s, WHITE);
  }
  ghosts = ghosts.filter((d) => d.t > 0);
  for (const f of flying) {
    f.t += dt * 3.2;
    const k = Math.min(1, f.t);
    put(
      inst.coin,
      lerp(f.x, f.x2, k),
      0.9 * (1 - k) + 0.1 + Math.sin(k * Math.PI) * 1.3,
      lerp(f.y, f.y2, k),
      k * 9,
      k * 5,
      0,
      0.95,
    );
  }
  flying = flying.filter((f) => f.t < 1);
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
  /* buildings */
  for (const s of g.sites) {
    const P = lev.sites[s.i],
      on = g.paying === s;
    P.pad.visible = s.open;
    if (P.or) P.or.visible = s.open && g.sites[s.or].open && !s.level && !g.sites[s.or].level;
    if (s.open) {
      paint(P, s, g.purse, on);
      const k = on ? 1.06 : g.purse >= s.left ? 1 + Math.sin(t * 5) * 0.035 : 1;
      P.pad.scale.set(k, 1, k);
    }
    if (P.b) {
      P.pop = Math.max(0, P.pop - dt * 2.4);
      const k = P.pop;
      P.b.children[0].scale.set(
        1 + Math.sin(k * 9) * 0.16 * k,
        1 - Math.sin(k * 9) * 0.25 * k,
        1 + Math.sin(k * 9) * 0.16 * k,
      );
      if (s.type !== "wall") sh(s.bx, s.by, 1.35);
      else if (s.hp < s.max) bar(P.b.position.x, 2.2, -P.b.position.z, 1.6, s.hp / s.max, "#4a9bff");
      if (P.bar) {
        if (P.to !== undefined) {
          let d = P.to - P.bar.rotation.y;
          d -= TAU * Math.round(d / TAU);
          P.bar.rotation.y += d * Math.min(1, dt * 14);
        }
        P.kick = Math.max(0, (P.kick ?? 0) - dt * 4);
        P.bar.position.y = 0.95 + P.kick * 0.1;
      }
      if (s.hit > 0) P.b.rotation.z = Math.sin(t * 60) * 0.02;
      else P.b.rotation.z = 0;
    }
  }
  if (lev.bridge) {
    const s = g.sites[g.sites.length - 1],
      n = g.river!.open ? M.PLANKS : Math.floor((1 - s.left / s.full) * M.PLANKS);
    lev.bridge.geometry.setDrawRange(0, (lev.bridge.geometry.attributes.position.count / M.PLANKS) * n);
    lev.bridge.visible = n > 0;
  }
  if (lev.cart) {
    const c = g.cart;
    lev.cart.visible = !!c;
    lev.near.visible = !!c && !c.push;
    if (c) {
      const p = at(g.path, c.s, 0),
        q = at(g.path, c.s + 0.6, 0);
      lev.cart.position.set(c.x, c.push && !c.stop ? Math.abs(Math.sin(t * 16)) * 0.03 : 0, -c.y);
      lev.cart.rotation.y = -Math.atan2(q.x - p.x, q.y - p.y);
      lev.cart.rotation.z = c.hit > 0 ? Math.sin(t * 60) * 0.05 : 0;
      for (const k of lev.cart.children) k.rotation.x = -c.s * 2.8;
      lev.near.position.set(c.x, 0.05, -c.y);
      const k = still ? 1 : 1 + Math.sin(t * 4) * 0.04;
      lev.near.scale.set(k, 1, k);
      sh(c.x, c.y, 1.05);
      if (c.hp < CART.hp) bar(c.x, 2.7, c.y, 1.5, c.hp / CART.hp, "#ff8a1f");
      if (Math.random() < dt * 14) spray(c.x, c.y, 2.1, 1, ["#ffc928", "#ff8a1f"], 0.5, 0.05);
    }
  }
  g.forts.forEach((f, i) => {
    const m = lev.forts[i];
    if (f.roll && !m.gone) {
      m.position.set(f.x, 0, -f.y);
      for (const k of m.children) k.rotation.x = -f.s * 1.7;
    }
    sh(f.x, f.y, 1.9);
    if (f.down && !m.gone) {
      m.gone = 1;
      m.clear();
      m.geometry = M.rubble();
    }
    m.rotation.z = f.hit > 0 ? Math.sin(t * 70) * 0.03 : 0;
    if (!f.down && f.hp < f.max) bar(f.x, 4.9, f.y, 2.6, f.hp / f.max, "#ff4a3a");
    if (f.down && Math.random() < dt * 5) spray(f.x, f.y, 0.6, 1, ["#555", "#777"], 0.4, 0.2);
  });
  const b = g.base;
  sh(b.x, b.y, 2.2);
  lev.castle.rotation.z = b.hit > 0 ? Math.sin(t * 70) * 0.02 : 0;
  if (b.hp < b.max * 0.5 && Math.random() < dt * 9)
    spray(b.x + (Math.random() - 0.5) * 2, b.y, 2.4, 1, ["#ff8a1f", "#ffc928", "#555"], 0.8, 0.18);
  const boss = g.units.find((u) => u.kind === "boss");
  if (boss) bar(boss.x, 3.3, boss.y, 2.4, boss.hp / boss.max, "#c13cff");
  const R = g.raid;
  if (R.warn > 0) {
    lev.boat.visible = true;
    lev.boat.away = 0;
    lev.boat.position.set(R.x + R.side * (0.9 + R.warn * 2.4), -1.1 + Math.sin(t * 2.5) * 0.08, -R.y);
    lev.boat.rotation.y = R.side > 0 ? Math.PI : 0;
  } else if (lev.boat.visible) {
    lev.boat.away += dt;
    lev.boat.position.x += R.side * dt * Math.max(0, lev.boat.away - 2) * 3;
    if (lev.boat.away > 6) lev.boat.visible = false;
  }
  if (lev.foam) lev.foam.material.opacity = 0.6 + Math.sin(t * 1.6) * 0.15;
  seaTex.offset.set(t * 0.012, Math.sin(t * 0.3) * 0.03);
  for (const k in inst) {
    const m = inst[k];
    m.visible = m.count > 0;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  /* camera: follows the hero, sees more of what is ahead than behind */
  const tx =
      look?.x ?? clamp(h.x * 0.75, -Math.max(0, LIMX + 1.4 - view.wide / 2), Math.max(0, LIMX + 1.4 - view.wide / 2)),
    top = Math.max(...g.ways.map((p) => p.pts[p.pts.length - 1].y)),
    ty = look?.y ?? clamp(h.y + 2.2, 4.5, top - 1),
    k = 1 - Math.exp(-dt * 5);
  view.x += (tx - view.x) * k;
  view.y += (ty - view.y) * k;
  view.shake = Math.max(0, view.shake - dt * 1.2);
  const q = view.shake * 0.6,
    a = view.w / view.h,
    D = view.wide / 2 / (Math.tan((cam.fov * Math.PI) / 360) * a),
    P = 0.96,
    jx = (Math.random() - 0.5) * q,
    jy = (Math.random() - 0.5) * q;
  cam.position.set(view.x + jx, Math.sin(P) * D + jy, -view.y + Math.cos(P) * D);
  cam.lookAt(view.x + jx, 0, -view.y);
  scene.fog.near = D * 1.25;
  scene.fog.far = D * 2.3;
  ren.render(scene, cam);
};
export const calls = () => ren.info.render;
