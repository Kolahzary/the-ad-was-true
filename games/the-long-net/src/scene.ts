// The picture: camera and light, people and fish, the net, everything that lies in piles or flies, and the signs. It only looks at the camp.
import { figures } from "../../../shared/texts.ts";
import { heldAt, here, type Camp, type Event, type Fly, type Guest, type Sign, type Walker } from "./camp.ts";
import type { Light, Thing } from "./days.ts";
import * as at from "./places.ts";
import { GULLS } from "./river.ts";
import { FIRE, HI, LEFT, PILE, POT, RIGHT, W, type Spot } from "./places.ts";
import { build, type Pad } from "./place.ts";
import {
  T,
  ball,
  bowlShape,
  clamp,
  clock,
  fisher,
  fishShape,
  guest,
  lamp,
  many,
  melt,
  mix,
  netTex,
  noteShape,
  paint,
  picture,
  pieceShape,
  rnd,
  gullShape,
  jellyShape,
  sealShape,
  wingShape,
  stoneShape,
  floeShape,
  tint,
  type Figure,
  type Mesh,
} from "./shapes.ts";

export const ren = new T.WebGLRenderer({
  canvas: document.getElementById("cv"),
  antialias: true,
  powerPreference: "high-performance",
});
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(26, 1, 5, 140);
scene.background = new T.Color("#dbe8f6");
const sky = new T.HemisphereLight("#d3e5ff", "#9a8f8c", 1.75),
  sun = new T.DirectionalLight("#fff0d8", 2.15),
  glow = new T.PointLight("#ffb765", 0, 11, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.0012;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
scene.add(sky, sun, sun.target, glow);
const place = build(scene);

/* ---------- the camera looks from the left, so that the shore climbs to the crowd ---------- */
const A = 0.6,
  B = 0.8,
  PITCH = 0.9;
/** 0 draws everything, 3 the least. A slow phone gets there by itself. */
export const quality = { less: 0 };
let dist = 40;
const look = new T.Vector3(-1.5, 0.4, 1.5);
export const fit = () => {
  const w = innerWidth,
    h = innerHeight;
  cam.aspect = w / h;
  dist = Math.min(62, Math.max(12.4 / cam.aspect, w > h ? 17 : 0) / (2 * Math.tan((cam.fov * Math.PI) / 360)));
  cam.updateProjectionMatrix();
  ren.setPixelRatio(Math.min([2, 1.5, 1.15, 1][quality.less], between.dots()));
  ren.setSize(w, h, false);
  if (sun.castShadow !== quality.less < 3) sun.castShadow = quality.less < 3;
};
/** From the finger, right and up, to the ground. */
export const toGround = (x: number, y: number): [number, number] => {
  const d = Math.hypot(x, y);
  if (d < 0.14) return [0, 0];
  y /= Math.sin(PITCH);
  const gx = B * x + A * y,
    gz = A * x - B * y,
    k = Math.min(1, d * 1.25) / Math.hypot(gx, gz);
  return [gx * k, gz * k];
};

/* ---------- light: every day has its own ---------- */
interface Look {
  back: string;
  sky: string;
  ground: string;
  high: number;
  sun: string;
  low: number;
  tint: string;
  snow: number;
}
const LOOKS: Record<Light, Look> = {
  noon: {
    back: "#dbe8f6",
    sky: "#d3e5ff",
    ground: "#9a8f8c",
    high: 1.75,
    sun: "#fff0d8",
    low: 2.15,
    tint: "#ffffff",
    snow: 1,
  },
  morning: {
    back: "#f3dcd2",
    sky: "#e3d8f2",
    ground: "#a08c8c",
    high: 1.62,
    sun: "#ffd3a4",
    low: 2.3,
    tint: "#f7e6e6",
    snow: 0.6,
  },
  grey: {
    back: "#c6d0db",
    sky: "#d6dfea",
    ground: "#8f9299",
    high: 2.2,
    sun: "#e6edf6",
    low: 1.05,
    tint: "#d3dde4",
    snow: 1.6,
  },
  evening: {
    back: "#eeb08a",
    sky: "#cfb2d2",
    ground: "#a07a70",
    high: 1.45,
    sun: "#ffa562",
    low: 2.5,
    tint: "#eec3bd",
    snow: 0.6,
  },
  night: {
    back: "#17233d",
    sky: "#5f7ab8",
    ground: "#2c3350",
    high: 1.05,
    sun: "#93b2ff",
    low: 0.75,
    tint: "#5b71a4",
    snow: 1,
  },
  storm: {
    back: "#8592a3",
    sky: "#a9b7ca",
    ground: "#767b86",
    high: 1.75,
    sun: "#d2deee",
    low: 0.8,
    tint: "#a5b3c2",
    snow: 3.4,
  },
  feast: {
    back: "#2b2747",
    sky: "#8a80bd",
    ground: "#5a4252",
    high: 1.15,
    sun: "#ff9e63",
    low: 0.95,
    tint: "#7d78a8",
    snow: 0.5,
  },
};
let air: Look = LOOKS.noon;
const shine = (l: Light) => {
  air = LOOKS[l];
  scene.background.set(air.back);
  sky.color.set(air.sky);
  sky.groundColor.set(air.ground);
  sky.intensity = air.high;
  sun.color.set(air.sun);
  sun.intensity = air.low;
  tint.value.set(air.tint);
};

/* ---------- who works here ---------- */
interface Body {
  fig: Figure;
  wet: number;
}
const body = (fig: Figure): Body => {
    scene.add(fig.g);
    return { fig, wet: 0 };
  },
  you = body(fisher("#f2b417", "#2f6f86", "#f4f1ea")),
  mate = body(fisher("#e2572f", "#38455c")),
  cook = body(fisher("#5fa08e", "#3a4a55", "#8a5230", true));
/** The lantern on your hat. */
const lantern = new T.Mesh(ball(0.13, 10, 8), new T.MeshBasicMaterial({ color: "#ffe9a6" }));
lantern.position.set(0, 1.72, 0.22);
you.fig.all.add(lantern);

/* ---------- fish ---------- */
const beat = { value: 0 },
  swims = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: "#59707f" });
swims.onBeforeCompile = (s: any) => {
  s.uniforms.beat = beat;
  s.vertexShader =
    "uniform float beat;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed=position;float ph=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3;transformed.z+=sin(beat*9.+ph+position.x*5.)*.075*(.55-position.x);",
    );
};
const put1 = <M extends Mesh>(m: M): M => (scene.add(m), m);
const shoal = [
  put1(many(fishShape("#56718c", "#c6d5df", "#ffffff"), 900, swims)),
  put1(many(fishShape("#b5402f", "#ee7a4f", "#ffe0c8"), 420, swims)),
  put1(many(fishShape("#8fd08a", "#e3f7c4", "#ffffff"), 130, swims)),
  put1(many(fishShape("#3d4a34", "#c19a3c", "#f0dfa2"), 2, swims)),
];
const jellies = put1(many(jellyShape(), 14, new T.MeshLambertMaterial({ vertexColors: true }))),
  gulls = put1(many(gullShape(), 7, undefined, true)),
  wings = put1(many(wingShape(), 14)),
  /* darker water where the shoal is coming up */
  dark = new T.MeshBasicMaterial({ color: "#0b2740", transparent: true, depthWrite: false }),
  below = put1(new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), dark));
const stones = put1(many(stoneShape(), 8, new T.MeshLambertMaterial({ vertexColors: true }), true)),
  floes = put1(many(floeShape(), 14)),
  seals = put1(many(sealShape(), 3, new T.MeshLambertMaterial({ vertexColors: true })));
const WHITE = new T.Color("#fff"),
  ALARM = new T.Color("#ff6a55"),
  RED = new T.Color("#ff3a1f");
for (const m of [stones, seals, jellies]) for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, WHITE);

/* ---------- people who wait ---------- */
const COATS = [
    ["#3f8f96", "#7a5aa6", "#3f6fb0", "#4b9a72", "#8d5a86"],
    ["#3d6fc4", "#4f86d1", "#5a5fc0", "#3f8fb8", "#6b7bd6"],
  ].map((l) => l.map((c) => new T.Color(c))),
  folk = [guest("#a23b32", "#e6b53c"), guest("#2f4b86", "#e9eef7")].map((g) => {
    const m = [g.coat, g.rest].map((q) => put1(many(q, 175)));
    m[1].instanceMatrix = m[0].instanceMatrix;
    for (let i = 0; i < 175; i++) m[0].setColorAt(i, WHITE);
    return m;
  });
const face = (mad: boolean) =>
  new T.SpriteMaterial({
    depthTest: false,
    map: picture(96, 96, (g) => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(48, 44, 40, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(34, 78);
      g.lineTo(48, 95);
      g.lineTo(62, 78);
      g.fill();
      const c = g.createRadialGradient(40, 34, 4, 48, 44, 33);
      c.addColorStop(0, mad ? "#ff9a4d" : "#ffe36b");
      c.addColorStop(1, mad ? "#ea3f22" : "#ffb52b");
      g.fillStyle = c;
      g.beginPath();
      g.arc(48, 44, 32, 0, 7);
      g.fill();
      g.strokeStyle = g.fillStyle = "#3a1a14";
      g.lineWidth = 5;
      g.lineCap = "round";
      g.beginPath();
      if (mad) {
        g.moveTo(28, 32);
        g.lineTo(42, 40);
        g.moveTo(68, 32);
        g.lineTo(54, 40);
        g.moveTo(37, 63);
        g.quadraticCurveTo(48, 53, 59, 63);
      } else {
        g.moveTo(32, 40);
        g.quadraticCurveTo(37, 32, 42, 40);
        g.moveTo(54, 40);
        g.quadraticCurveTo(59, 32, 64, 40);
        g.moveTo(33, 51);
        g.quadraticCurveTo(48, 72, 63, 51);
      }
      g.stroke();
      if (!mad) return;
      g.beginPath();
      g.arc(37, 45, 4, 0, 7);
      g.arc(59, 45, 4, 0, 7);
      g.fill();
    }),
  });
const MAD = face(true),
  GLAD = face(false),
  sprite = (mat: any, order: number, s = 1, high = s) => {
    const m = new T.Sprite(mat);
    m.renderOrder = order;
    m.scale.set(s, high, 1);
    scene.add(m);
    return m;
  },
  says = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1].map((who) => ({
    who,
    s: sprite(MAD, 5),
    g: null as Guest | null,
    ph: rnd() * 6,
  }));

/* ---------- piles, what is carried, what flies ---------- */
const pieces = put1(many(pieceShape(), 1100, paint, true)),
  notes = put1(many(noteShape(), 1300, paint, true)),
  bowls = put1(many(bowlShape(), 260, paint, true)),
  KIND = { fish: pieces, note: notes, bowl: bowls };
const put = (m: Mesh, x: number, y: number, z: number, turn = 0, tip = 0) => {
  if (m.count >= m.instanceMatrix.count) return;
  const e = m.instanceMatrix.array,
    i = m.count++ * 16,
    c = Math.cos(turn),
    n = Math.sin(turn),
    a = Math.cos(tip),
    b = Math.sin(tip);
  e[i] = c;
  e[i + 1] = 0;
  e[i + 2] = -n;
  e[i + 3] = 0;
  e[i + 4] = n * b;
  e[i + 5] = a;
  e[i + 6] = c * b;
  e[i + 7] = 0;
  e[i + 8] = n * a;
  e[i + 9] = -b;
  e[i + 10] = c * a;
  e[i + 11] = 0;
  e[i + 12] = x;
  e[i + 13] = y;
  e[i + 14] = z;
  e[i + 15] = 1;
};

/* ---------- the net ---------- */
const SEG = 150,
  ix: number[] = [];
for (let i = 0; i < SEG - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
const strip = (mat: any) => {
  const g = new T.BufferGeometry(),
    p = new Float32Array(SEG * 6),
    u = new Float32Array(SEG * 4);
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("uv", new T.BufferAttribute(u, 2));
  g.setIndex(ix);
  const m = put1(new T.Mesh(g, mat));
  m.frustumCulled = false;
  return { g, m, p, u, mat };
};
const mesh = strip(new T.MeshBasicMaterial({ map: netTex, alphaTest: 0.28, side: T.DoubleSide })),
  rope = strip(new T.MeshBasicMaterial({ side: T.DoubleSide })),
  corks = put1(many(melt([[ball(0.15, 9, 7), (v) => (Math.abs(v.x) < 0.05 ? "#fff" : "#ef5a34")]]), 90)),
  SAND = new T.Color("#f6dd8c"),
  ROPE = new T.Color("#ffe9a8"),
  coil = [1, 0];

/* ---------- drops, snow, steam, arrows ---------- */
interface Drop {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  s: number;
}
const drops: Drop[] = Array.from({ length: 220 }, () => ({ t: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 })),
  dropM = put1(many(ball(0.075, 5, 4), 220, new T.MeshBasicMaterial({ color: "#f4fbff" })));
let nextDrop = 0;
export const splash = (x: number, z: number, n: number, f = 1, y = W) => {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28;
    Object.assign(drops[nextDrop++ % drops.length], {
      t: 0,
      x,
      y,
      z,
      vx: Math.cos(a) * f * rnd() * 1.6,
      vy: (1.4 + rnd() * 2.4) * f,
      vz: Math.sin(a) * f * rnd() * 1.6,
      s: 0.6 + rnd(),
    });
  }
};
const FLAKES = 900,
  flakes = new T.BufferGeometry(),
  fp = new Float32Array(FLAKES * 3).map((_, i) => (i % 3 === 1 ? rnd() * 14 : (rnd() - 0.5) * 34));
flakes.setAttribute("position", new T.BufferAttribute(fp, 3));
const flakeM = put1(
  new T.Points(
    flakes,
    new T.PointsMaterial({ color: "#fff", size: 0.11, transparent: true, opacity: 0.85, depthWrite: false }),
  ),
);
flakeM.frustumCulled = false;
const puff = picture(64, 64, (g) => {
    const c = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    c.addColorStop(0, "rgba(255,255,255,.75)");
    c.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, 64, 64);
  }),
  steam = Array.from({ length: 7 }, (_, i) => ({
    k: i / 7,
    s: sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }), 4),
  }));
const arrow = sprite(
    new T.SpriteMaterial({
      depthTest: false,
      map: picture(96, 112, (g) => {
        g.beginPath();
        for (const [x, y] of [
          [32, 10],
          [64, 10],
          [64, 50],
          [88, 50],
          [48, 102],
          [8, 50],
          [32, 50],
        ])
          g.lineTo(x, y);
        g.closePath();
        g.lineJoin = "round";
        g.lineWidth = 14;
        g.strokeStyle = "#20303f";
        g.stroke();
        g.fillStyle = "#ffd23a";
        g.fill();
      }),
    }),
    6,
    0.95,
    1.1,
  ),
  gold = new T.MeshBasicMaterial({ color: "#ffd23a", transparent: true, depthWrite: false }),
  ring = put1(new T.Mesh(new T.RingGeometry(0.82, 1, 36).rotateX(-Math.PI / 2), gold));
ring.renderOrder = 2;
/** Three wedges on the ground in front of you, when the place to go to is far away. */
const wedge = new T.Shape();
for (const [x, y] of [
  [-0.42, -0.2],
  [0, 0.16],
  [0.42, -0.2],
  [0.42, 0.08],
  [0, 0.44],
  [-0.42, 0.08],
])
  if (x === -0.42 && y === -0.2) wedge.moveTo(x, y);
  else wedge.lineTo(x, y);
const wedges = [0, 1, 2].map(() => {
  const m = put1(
    new T.Mesh(
      new T.ShapeGeometry(wedge).rotateX(-Math.PI / 2).rotateY(Math.PI),
      new T.MeshBasicMaterial({ color: "#ffd23a", transparent: true, depthWrite: false, depthTest: false }),
    ),
  );
  m.renderOrder = 3;
  return m;
});
const warn = sprite(
  new T.SpriteMaterial({
    depthTest: false,
    map: picture(96, 96, (g) => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(48, 48, 44, 0, 7);
      g.fill();
      g.fillStyle = "#e8321c";
      g.beginPath();
      g.arc(48, 48, 36, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.roundRect(41, 20, 14, 36, 6);
      g.fill();
      g.beginPath();
      g.arc(48, 69, 8, 0, 7);
      g.fill();
    }),
  }),
  6,
  1.1,
);

/* ---------- signs ---------- */
type G2 = CanvasRenderingContext2D;
const board = (g: G2, w: number, h: number, on = false) => {
  g.fillStyle = on ? "#2f8f45" : "rgba(38,36,40,.86)";
  g.beginPath();
  g.roundRect(10, 10, w - 20, h - 20, 26);
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 9;
  g.lineCap = "round";
  for (const [x, y, a, b] of [
    [14, 14, 1, 1],
    [w - 14, 14, -1, 1],
    [14, h - 14, 1, -1],
    [w - 14, h - 14, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(x, y + b * 46);
    g.lineTo(x, y + b * 14);
    g.quadraticCurveTo(x, y, x + a * 14, y);
    g.lineTo(x + a * 46, y);
    g.stroke();
  }
};
const net = (g: G2) => {
    g.beginPath();
    g.moveTo(62, 48);
    g.quadraticCurveTo(128, 88, 194, 48);
    g.lineTo(178, 126);
    g.quadraticCurveTo(128, 160, 78, 126);
    g.closePath();
    g.stroke();
    g.clip();
    g.lineWidth = 6;
    for (let i = -6; i < 14; i++) {
      g.beginPath();
      g.moveTo(i * 24, 30);
      g.lineTo(i * 24 + 130, 160);
      g.moveTo(i * 24 + 130, 30);
      g.lineTo(i * 24, 160);
      g.stroke();
    }
  },
  man = (g: G2) => {
    g.beginPath();
    g.arc(112, 66, 22, 0, 7);
    g.fill();
    g.beginPath();
    g.roundRect(74, 96, 76, 54, [30, 30, 8, 8]);
    g.fill();
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(184, 74);
    g.lineTo(184, 118);
    g.moveTo(162, 96);
    g.lineTo(206, 96);
    g.stroke();
  },
  flame = (g: G2, x: number, y: number, s: number) => {
    g.beginPath();
    g.moveTo(x, y - 58 * s);
    g.bezierCurveTo(x + 14 * s, y - 28 * s, x + 44 * s, y - 14 * s, x + 34 * s, y + 20 * s);
    g.bezierCurveTo(x + 26 * s, y + 48 * s, x - 28 * s, y + 48 * s, x - 34 * s, y + 18 * s);
    g.bezierCurveTo(x - 38 * s, y - 4 * s, x - 20 * s, y - 12 * s, x - 16 * s, y - 26 * s);
    g.bezierCurveTo(x - 6 * s, y - 20 * s, x - 2 * s, y - 34 * s, x, y - 58 * s);
    g.fill();
  },
  lock = (g: G2) => {
    g.lineWidth = 13;
    g.beginPath();
    g.arc(128, 82, 27, Math.PI, 0);
    g.lineTo(155, 100);
    g.moveTo(101, 82);
    g.lineTo(101, 100);
    g.stroke();
    g.beginPath();
    g.roundRect(82, 94, 92, 66, 12);
    g.fill();
    g.fillStyle = "#26242a";
    g.beginPath();
    g.arc(128, 120, 10, 0, 7);
    g.fill();
    g.fillRect(123, 122, 10, 24);
  };
const ICON: Record<Thing, (g: G2) => void> = {
  net,
  rope: (g) => {
    for (const r of [44, 28, 12]) {
      g.beginPath();
      g.arc(120, 98, r, 0.4, 6.9);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(160, 116);
    g.quadraticCurveTo(176, 146, 204, 140);
    g.stroke();
  },
  mate: man,
  ice: (g) => {
    g.translate(128, 98);
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -52);
      g.moveTo(-14, -42);
      g.lineTo(0, -28);
      g.lineTo(14, -42);
      g.stroke();
    }
  },
  kitchen: lock,
  grill: lock,
  belt: (g) => {
    g.beginPath();
    g.roundRect(60, 84, 136, 42, 21);
    g.stroke();
    for (const x of [82, 128, 174]) {
      g.beginPath();
      g.arc(x, 105, 8, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.moveTo(92, 58);
    g.lineTo(162, 58);
    g.moveTo(146, 43);
    g.lineTo(163, 58);
    g.lineTo(146, 73);
    g.stroke();
  },
  cook: (g) => {
    for (const [x, y, r] of [
      [98, 80, 24],
      [128, 66, 28],
      [158, 80, 24],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    g.fillRect(94, 84, 68, 38);
    g.beginPath();
    g.roundRect(92, 130, 72, 20, 6);
    g.fill();
  },
  fins: (g) => {
    for (const x of [96, 160]) {
      g.beginPath();
      g.moveTo(x - 13, 46);
      g.lineTo(x + 13, 46);
      g.lineTo(x + 14, 84);
      g.lineTo(x + 29, 146);
      g.quadraticCurveTo(x, 134, x - 29, 146);
      g.lineTo(x - 14, 84);
      g.closePath();
      g.fill();
    }
  },
  fire: (g) => flame(g, 128, 108, 1),
};
const priced = (g: G2, w: number, h: number, s: Sign) => {
  board(g, w, h, s.lit > 0);
  g.strokeStyle = g.fillStyle = "#fff";
  g.lineWidth = 9;
  g.save();
  ICON[s.what](g);
  g.restore();
  g.fillStyle = "#45c753";
  g.beginPath();
  g.roundRect(50, 176, 50, 32, 5);
  g.fill();
  g.fillStyle = "#e9ffd9";
  g.beginPath();
  g.arc(75, 192, 8, 0, 7);
  g.fill();
  g.fillStyle = "#fff";
  g.font = "52px 'Luckiest Guy', sans-serif";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText(figures(s.left), 112, 196);
};
const pilePad = place.pad(PILE.x, PILE.z, 2.7, 1.9),
  moneyPads = [at.MONEY, at.MONEY2].map((p) => place.pad(p.x, p.z, 1.7, 1.7)),
  /* two signs on one day at most */
  signPads: { pad: Pad; was: string }[] = [0, 1].map(() => ({ pad: place.pad(0, 0, 1.9, 1.9), was: "" }));
let hot = false;

/* ---------- a new day ---------- */
let camp: Camp,
  time = 0,
  shake = 0,
  /** The feast has begun, and since when. */
  party = 0,
  /** The camera comes along at once, not slowly. */
  jump = true;
const M4 = new T.Matrix4(),
  QT = new T.Quaternion(),
  EU = new T.Euler(),
  P3 = new T.Vector3(),
  S3 = new T.Vector3();
const set = (
  m: Mesh,
  i: number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  s: number,
  order = "XYZ",
) => m.setMatrixAt(i, M4.compose(P3.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz, order)), S3.setScalar(s)));
export const load = (c: Camp) => {
  camp = c;
  party = shake = 0;
  jump = true;
  hot = false;
  shine(c.day.light);
  place.gates[0].set(c.own.has("kitchen") ? 1 : 0);
  place.gates[1].set(c.own.has("grill") ? 1 : 0);
  place.ice.visible = !c.own.has("ice");
  place.floes.forEach((f, i) => {
    Object.assign(f, { nx: f.x, y: 0, f: 0 });
    gone[i] = 0;
  });
  coil[0] = 1;
  coil[1] = 0;
  you.wet = 0;
  for (const s of says) s.g = null;
  for (const d of drops) d.t = 1;
  for (const s of signPads) s.was = "";
  pilePad.paint((g, w, h) => board(g, w, h));
  for (const p of moneyPads)
    p.paint((g, w, h) => {
      board(g, w, h);
      g.fillStyle = "#45c753";
      g.fillRect(68, 98, 120, 62);
      g.fillStyle = "#e9ffd9";
      g.beginPath();
      g.arc(128, 129, 19, 0, 7);
      g.fill();
    });
  c.fish.all.concat(c.soup.all).forEach((g) => (g.coat %= 5));
};
/** How far the ice has gone since it was opened. */
const gone: number[] = place.floes.map(() => 0);
/** Everybody comes round the big fire. */
export const feast = () => {
  party = 0.001;
  shine("feast");
};
export const tell = (e: Event) => {
  if (e.e === "drops") splash(e.x!, e.z!, e.n!, e.f);
  else if (e.e === "dive") splash(e.x!, e.z!, 26, 1.2);
  else if (e.e === "close") splash(e.x!, e.z!, 22);
  else if (e.e === "bought") {
    splash(e.x!, e.z!, 40, 1.7, 0.1);
    if (e.what === "ice") shake = 1;
  }
};

/* ---------- a picture ---------- */
const pose = (b: Body, w: Walker, wet: boolean, full: boolean, dt: number, down = 0) => {
  const { g, all, arms, legs } = b.fig,
    v = Math.min(1, Math.hypot(w.vx, w.vz) / 4),
    s = Math.sin(w.walk * 2.1),
    e = (b.wet = mix(b.wet, wet ? 1 : 0, Math.min(1, dt * 11))),
    hop = Math.sin(w.hop * Math.PI) * 0.9;
  g.position.set(w.x, mix(Math.abs(s) * 0.07 * v, W - 0.32 + Math.sin(time * 5) * 0.04, e) + hop - down, w.z);
  g.rotation.y = w.turn;
  all.rotation.x = e * 1.12 + v * 0.07 * (1 - e);
  all.position.y = e * 0.18;
  all.rotation.z = e * Math.sin(w.walk * 2) * 0.14;
  legs[0].rotation.x = s * 0.85 * v;
  legs[1].rotation.x = -s * 0.85 * v;
  arms[0].rotation.x = e > 0.5 ? -2.6 + Math.sin(w.walk * 2.2) * 1.1 : full ? -1.25 : -s * 0.8 * v;
  arms[1].rotation.x = e > 0.5 ? -2.6 : full ? -1.25 : s * 0.8 * v;
};
const drawFish = () => {
  for (const m of shoal) m.count = 0;
  const right = look.x + (cam.aspect < 1 ? 11 : 17);
  for (const f of camp.shoal) {
    if (f.x > right || f.fall === 99) continue;
    const m = shoal[f.old ? 3 : f.small ? 2 : f.red ? 1 : 0];
    if (m.count >= m.instanceMatrix.count) continue;
    const lies = f.caught;
    set(
      m,
      m.count++,
      f.x,
      W + 0.05 + f.y,
      f.z,
      lies ? 1.2 * Math.sin(f.ph + time * 9) : f.roll,
      -f.a,
      f.jump > 0 ? Math.cos(f.jump * Math.PI) * -0.8 : f.fall ? -1 : 0,
      f.old ? 3.1 : f.small ? f.s * 1.25 : f.s,
      "YXZ",
    );
  }
  for (const m of shoal) m.instanceMatrix.needsUpdate = true;
  stones.count = floes.count = seals.count = 0;
  for (const s of camp.stones)
    if (s.v)
      set(
        floes,
        floes.count++,
        s.x,
        W - 0.1 + Math.sin(time * 2 + s.r * 9) * 0.05 - Math.max(0, -9.9 - s.x) * 3,
        s.z,
        0,
        time * 0.15 + s.r * 9,
        s.x < -9.9 ? 0.6 : 0,
        s.r,
      );
    else {
      stones.setColorAt(stones.count, s.hit && Math.sin(time * 12) > -0.2 ? ALARM : WHITE);
      set(stones, stones.count++, s.x, W + 0.05, s.z, 0, s.r * 7, 0, s.r);
    }
  for (const s of camp.seals) {
    seals.setColorAt(seals.count, s.hit && Math.sin(time * 12) > -0.2 ? ALARM : WHITE);
    set(
      seals,
      seals.count++,
      s.x,
      W + 0.1 + Math.sin(time * 2.4) * 0.07,
      s.z,
      Math.sin(time * 3) * 0.12,
      -s.a,
      Math.sin(time * 2.4 + 1) * 0.1,
      0.82,
      "YXZ",
    );
  }
  jellies.count = 0;
  for (const j of camp.jelly) {
    jellies.setColorAt(jellies.count, j.hit && Math.sin(time * 12) > -0.2 ? ALARM : WHITE);
    set(jellies, jellies.count++, j.x, W + 0.02, j.z, 0, 0, 0, 1.25 + Math.sin(j.ph) * 0.16);
  }
  for (const m of [stones, floes, seals, jellies]) m.instanceMatrix.needsUpdate = true;
  for (const m of [stones, seals, jellies]) m.instanceColor.needsUpdate = true;
  drawGulls();
};
/** They come flying from the land, go round over the place, and dive a little once the shoal is there. */
const drawGulls = () => {
  const { gulls: g, day } = camp,
    there = !!day.gulls && (g.up || g.t < GULLS);
  gulls.count = wings.count = 0;
  below.visible = there && !g.up;
  if (!there) return;
  const k = g.up ? 1 : clamp(1 - g.t / GULLS, 0, 1),
    near = clamp(k * 3.2, 0, 1),
    come = near * near * (3 - 2 * near);
  below.position.set(g.x, W + 0.03, g.z);
  below.scale.set(0.5 + k * 2, 1, 0.4 + k * 1.4);
  dark.opacity = 0.15 + k * 0.3;
  for (let i = 0; i < 7; i++) {
    const a = time * 1.7 + i * 0.9,
      r = 1.5 + (i % 3) * 0.6,
      x = mix(g.x + 7 + i, g.x + Math.cos(a) * r, come),
      z = mix(g.z + 9, g.z + Math.sin(a) * r * 0.8, come),
      y = 2.1 + (i % 2) * 0.45 - (g.up ? Math.max(0, Math.sin(time * 2.3 + i * 2)) * 1.4 : 0),
      turn = -a - 1.57,
      flap = Math.sin(time * 9 + i * 1.3) * 0.55;
    set(gulls, gulls.count++, x, y, z, 0, turn, 0, 1.25);
    set(wings, wings.count++, x, y, z, -flap, turn, 0, 1.25, "YXZ");
    set(wings, wings.count++, x, y, z, -flap, turn + Math.PI, 0, 1.25, "YXZ");
  }
  gulls.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
};
/** Where people stand at the feast. */
const round = (i: number): Spot => {
  const row = i % 3,
    a = i * 2.4;
  return { x: FIRE.x + Math.cos(a) * (4 + row * 0.95), z: FIRE.z + 0.1 + Math.sin(a) * (3 + row * 0.55) };
};
const drawPeople = (dt: number) => {
  const right = look.x + (cam.aspect < 1 ? 8.8 : 15),
    top = look.z - 13,
    foot = look.z + (cam.aspect < 1 ? 14 : 10);
  [camp.fish, camp.soup].forEach((w, k) => {
    const [coat, rest] = folk[k];
    coat.count = 0;
    for (const g of w.all) {
      if (g.x > right || g.z < top || g.z > foot || coat.count >= 175) continue;
      const leaves = g.gone && g.joy < 0.55,
        up =
          g.joy > 0.55
            ? Math.abs(Math.sin(g.joy * 11)) * 0.5
            : Math.abs(Math.sin(time * (leaves ? 9 : 2.6) + g.ph)) * (leaves ? 0.14 : 0.05);
      coat.setColorAt(coat.count, COATS[k][g.coat]);
      set(
        coat,
        coat.count++,
        g.x,
        up,
        g.z,
        0,
        leaves ? Math.PI / 2 : -Math.PI / 2 + Math.sin(time * 0.7 + g.ph) * 0.25,
        Math.sin(time * 2.6 + g.ph) * 0.04,
        g.s,
      );
    }
    if (party)
      for (let i = k; i < 64; i += 2) {
        /* they come in through the gate, one after the other, and stay */
        const to = round(i),
          u = clamp((party - i * 0.035) / 1.5, 0, 1),
          e = u * u * (3 - 2 * u),
          x = mix(at.LAST.x + ((i % 5) - 2) * 0.35, to.x, e),
          z = mix(at.LAST.z - 1.5 - (i % 4) * 0.6, to.z, e);
        if (u <= 0 || coat.count >= 175 || Math.abs(to.x) > 7) continue;
        coat.setColorAt(coat.count, COATS[k][i % 5]);
        set(
          coat,
          coat.count++,
          x,
          Math.abs(Math.sin(time * 5 + i * 1.3)) * 0.28,
          z,
          0,
          Math.atan2(FIRE.x - x, FIRE.z - z),
          0,
          1.05 + (i % 7) * 0.025,
        );
      }
    rest.count = coat.count;
    coat.instanceMatrix.needsUpdate = coat.instanceColor.needsUpdate = true;
  });
  /* a few of them show how they feel */
  says.forEach((b, i) => {
    const w = b.who ? camp.soup : camp.fish;
    if (!b.g || (b.g.gone && !b.g.joy)) {
      const line = w.lines[(i * 5 + 2) % w.lines.length],
        g = line[Math.floor(i * 0.5) % 3];
      b.g = g && !says.some((q) => q.g === g) ? g : null;
    }
    const g = b.g;
    b.s.visible = !!g && g.x < right - 0.5 && g.z > top && g.z < foot;
    if (!g) return;
    b.s.material = g.joy > 0 ? GLAD : MAD;
    b.s.position.set(g.x, 2.7 + Math.sin(time * 2 + b.ph) * 0.08, g.z);
    b.s.scale.setScalar(0.95 * (1 + Math.sin(time * 3 + b.ph) * 0.07));
  });
  void dt;
};
const drawPiles = () => {
  const c = camp,
    dry = c.net.mode !== "out",
    full = c.arms.n + c.bowls.n > 0;
  pieces.count = notes.count = bowls.count = 0;
  for (let i = 0; i < here(c.pile); i++) put(pieces, ...at.pileAt(i), 0.6 + (i % 7) * 0.04);
  for (let i = 0; i < here(c.fish.bench); i++) put(pieces, ...at.benchAt(i), 0.6);
  for (let i = 0; i < here(c.soup.bench); i++) put(bowls, ...at.bench2At(i));
  for (let i = 0; i < here(c.table); i++) put(bowls, ...at.tableAt(i));
  for (let i = 0; i < here(c.arms); i++) put(pieces, ...heldAt(c.you, i, "fish"), c.you.turn);
  for (let i = 0; i < here(c.bowls); i++) put(bowls, ...heldAt(c.you, i, "bowl"), c.you.turn);
  for (let i = 0; i < here(c.mate.arms); i++) put(pieces, ...heldAt(c.mate, i, "fish"), c.mate.turn);
  for (let i = 0; i < here(c.cook.arms); i++) put(bowls, ...heldAt(c.cook, i, "bowl"), c.cook.turn);
  if (dry)
    for (let i = 0; i < Math.min(240, here(c.cash)); i++) put(notes, ...heldAt(c.you, i, "note", full), c.you.turn);
  for (let i = 0; i < Math.min(240, here(c.fish.money)); i++) put(notes, ...at.moneyAt(i));
  for (let i = 0; i < Math.min(240, here(c.soup.money)); i++) put(notes, ...at.money2At(i));
  for (const k of c.belt)
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = at.beltAt(Math.min(1, k));
      put(pieces, x + (i - 1) * 0.12, y + i * HI, z, 0.6 + i);
    }
  for (const f of c.flies) flyer(f);
  for (const m of [pieces, notes, bowls]) m.instanceMatrix.needsUpdate = true;
  const h = here(c.pile),
    many = h > 200;
  warn.visible = many;
  warn.position.set(PILE.x, 0.9 + (h / 6) * HI, PILE.z);
  warn.scale.setScalar(1.1 + Math.sin(time * 8) * 0.12);
  if (many !== hot) {
    hot = many;
    pilePad.m.material.color.set(hot ? "#ff5a48" : "#ffffff");
  }
};
const flyer = (f: Fly) => {
  const [x, y, z] = f.to(),
    u = Math.min(1, f.t);
  put(
    KIND[f.kind],
    mix(f.from[0], x, u),
    mix(f.from[1], y, u) + 4 * u * (1 - u) * f.high,
    mix(f.from[2], z, u),
    f.spin + u * 5,
    f.kind === "bowl" ? 0 : (1 - u) * 2.4 * Math.sin(u * 3.14),
  );
};
const drawNet = (dt: number) => {
  const { net, you: w } = camp,
    p = net.pts,
    out = net.mode === "out",
    on = p.length > 1 && !camp.fell;
  mesh.m.visible = rope.m.visible = corks.visible = on;
  if (on) {
    const q = out ? [...p, { x: w.x + Math.sin(w.turn) * 0.45, z: w.z + Math.cos(w.turn) * 0.45 }] : p,
      N = Math.min(q.length, SEG),
      u = net.mode === "haul" ? clamp(net.t / 1.5, 0, 1) : 0;
    let s = 0;
    for (let i = 0; i < N; i++) {
      const a = q[Math.max(0, i - 1)],
        b = q[Math.min(N - 1, i + 1)],
        l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
        nx = -(b.z - a.z) / l,
        nz = (b.x - a.x) / l,
        lift = i === 0 || (i === N - 1 && !out) ? 0.55 : u * 0.6 + Math.sin(time * 2.4 + i * 0.7) * 0.04,
        low = W - 0.12 + lift,
        high = W + 0.85 + lift,
        j = i * 6;
      if (i) s += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z);
      mesh.p.set([q[i].x + nx * 0.1, low, q[i].z + nz * 0.1, q[i].x - nx * 0.06, high, q[i].z - nz * 0.06], j);
      mesh.u.set([s * 1.9, 0, s * 1.9, 2], i * 4);
      rope.p.set(
        [q[i].x + nx * 0.025, high + 0.02, q[i].z + nz * 0.025, q[i].x - nx * 0.145, high + 0.02, q[i].z - nz * 0.145],
        j,
      );
    }
    for (const m of [mesh, rope]) {
      m.g.setDrawRange(0, (N - 1) * 6);
      m.g.attributes.position.needsUpdate = m.g.attributes.uv.needsUpdate = true;
    }
    corks.count = 0;
    for (let i = 2; i < N - 1 && corks.count < 90; i += 3)
      corks.setMatrixAt(
        corks.count++,
        M4.makeTranslation(mesh.p[i * 6 + 3], mesh.p[i * 6 + 4] + 0.03, mesh.p[i * 6 + 5]),
      );
    corks.instanceMatrix.needsUpdate = true;
    const hit =
        out &&
        (camp.stones.some((q) => q.hit) ||
          camp.seals.some((q) => q.hit) ||
          camp.jelly.some((q) => q.hit) ||
          net.small > 6),
      r = Math.max(net.tight, hit ? 0.7 : 0) * (0.75 + 0.25 * Math.sin(time * 14));
    mesh.mat.color.copy(SAND).multiply(tint.value).lerp(RED, r);
    rope.mat.color.copy(ROPE).multiply(tint.value).lerp(RED, r);
  }
  const roll = out ? [1 - net.long / net.max, 0] : net.mode === "haul" ? [0.45, 0.5] : [1, 0],
    fat = net.max > 30 ? 1.75 : net.max > 20 ? 1.45 : 1.05;
  place.coils.forEach((c, i) => {
    coil[i] += (roll[i] - coil[i]) * Math.min(1, dt * 7);
    const s = mix(0.56, fat, coil[i]);
    c.scale.set(s, 0.9, s);
    c.visible = coil[i] > 0.03;
    c.rotation.y = net.long * 1.3;
  });
};
/** Once somebody has paid for it, the ice drifts away and falls over the edge. */
const drawIce = (dt: number) => {
  if (!place.ice.visible) return;
  const open = camp.own.has("ice");
  let left = 0;
  place.floes.forEach((f, i) => {
    if (open) {
      f.f = Math.min(1, f.f + dt * 0.5);
      gone[i] += f.v * dt * f.f * 2.2;
      if (f.x - gone[i] < -9.6) f.y -= dt * 7;
    }
    if (f.y > -12) left++;
    set(
      place.ice,
      i,
      f.x - gone[i],
      W - 0.12 + f.y + (open ? Math.sin(time * 3 + i) * 0.05 : 0),
      f.z,
      0,
      f.r + gone[i] * 0.08 * (f.v - 2),
      f.y < 0 ? 0.6 : 0,
      f.s,
    );
  });
  place.ice.instanceMatrix.needsUpdate = true;
  if (!left) place.ice.visible = false;
};
const drawAir = (dt: number) => {
  drops.forEach((d, i) => {
    if (d.t < 1) {
      d.t += dt * 1.7;
      d.vy -= 9 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
    }
    dropM.setMatrixAt(
      i,
      M4.identity()
        .scale(S3.setScalar(d.t < 1 ? (1 - d.t) * d.s : 0))
        .setPosition(d.x, d.y, d.z),
    );
  });
  dropM.count = drops.length;
  dropM.instanceMatrix.needsUpdate = true;
  const wind = air.snow > 3 ? 7 : 0.7,
    n = Math.min(FLAKES, Math.round(265 * air.snow));
  for (let i = 0; i < n * 3; i += 3) {
    fp[i + 1] -= dt * (1 + (i % 5) * 0.2) * (air.snow > 3 ? 2.4 : 1);
    fp[i] -= dt * wind;
    if (fp[i + 1] < -1) fp[i + 1] = 13;
    if (fp[i] < -17) fp[i] += 34;
  }
  flakes.setDrawRange(0, n);
  flakes.attributes.position.needsUpdate = true;
  flakeM.position.set(look.x, 0, look.z);
  /* the pot */
  const hotPot = camp.own.has("kitchen"),
    cooks = here(camp.pot) >= 3;
  place.cookFire.g.visible = hotPot;
  place.cookFire.g.scale.setScalar(camp.own.has("fire") ? 1 : 0.72);
  if (hotPot) place.cookFire.burn(time);
  place.soup.material.color.set(!hotPot ? "#5b7f92" : cooks ? "#f0a63a" : "#d98f33");
  for (const s of steam) {
    s.s.visible = hotPot;
    s.k = (s.k + dt * (cooks ? 0.5 : 0.22)) % 1;
    s.s.position.set(POT.x + Math.sin(s.k * 5 + time) * 0.25, 1.4 + s.k * 2.1, POT.z - s.k * 0.4);
    s.s.scale.setScalar(0.7 + s.k * 1.2);
    s.s.material.opacity = (1 - s.k) * (cooks ? 0.75 : 0.35);
  }
  place.belt.visible = camp.own.has("belt");
  place.bigFire.g.visible = !!party;
  if (party) place.bigFire.burn(time);
};
const drawSigns = () => {
  const c = camp;
  signPads.forEach((p, i) => {
    const s = c.signs[i];
    p.pad.m.visible = !!s;
    if (!s) return;
    const now = `${s.what}${s.left}${s.lit > 0}`;
    if (now === p.was) return;
    p.was = now;
    p.pad.move(s);
    p.pad.paint((g, w, h) => priced(g, w, h, s));
  });
  moneyPads[1].m.visible = c.own.has("kitchen");
};
/** The arrow over the next place, and wedges at your feet when that is far away. */
const point = (goal: Spot | null, next: Spot | null) => {
  arrow.visible = ring.visible = !!goal;
  const c = camp,
    out = c.net.mode === "out",
    d = next ? at.far(c.you, next) : 0,
    show = !!next && d > (out ? 2.4 : 3.4);
  wedges.forEach((m, i) => {
    m.visible = show;
    if (!show) return;
    const a = Math.atan2(next!.x - c.you.x, next!.z - c.you.z),
      far = 1.15 + i * 0.55 + ((time * 1.4) % 1) * 0.28;
    m.position.set(c.you.x + Math.sin(a) * far, out ? W + 0.12 : 0.07, c.you.z + Math.cos(a) * far);
    m.rotation.y = a;
    m.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(time * 7 - i * 1.1));
  });
  if (!goal) return;
  const post = goal === RIGHT || goal === LEFT,
    y = post ? 2 : goal === PILE ? 1 + (here(c.pile) / 6) * HI : goal === POT ? 2.9 : out ? 0.6 : 1.1,
    u = (time * 0.9) % 1;
  arrow.position.set(goal.x, y + 0.55 + Math.abs(Math.sin(time * 4)) * 0.4, goal.z);
  ring.position.set(goal.x, out && !post ? W + 0.1 : 0.06, goal.z);
  ring.scale.setScalar(0.75 + u * 0.75);
  gold.opacity = 1 - u;
};
export interface See {
  goal?: Spot | null;
  /** The first corner on the way there. */
  next?: Spot | null;
}
export const draw = (dt: number, { goal = null, next = goal }: See = {}, see = true) => {
  const c = camp,
    out = c.net.mode === "out";
  time += dt;
  clock.value = beat.value = time;
  shake = Math.max(0, shake - dt * 1.4);
  if (party) party += dt;
  pose(you, c.you, out, c.arms.n + c.bowls.n + c.cash.n > 0, dt, c.fell ? c.fell * c.fell * 5 : 0);
  mate.fig.g.visible = c.mate.on;
  if (c.mate.on) pose(mate, c.mate, false, c.mate.arms.n > 0, dt);
  /* before the kitchen has a cook, they wait on the other side */
  cook.fig.g.visible = c.cook.on;
  if (c.cook.on) pose(cook, c.cook, false, c.cook.arms.n > 0, dt);
  drawFish();
  drawPeople(dt);
  drawPiles();
  drawNet(dt);
  drawIce(dt);
  drawAir(dt);
  drawSigns();
  point(goal, next);
  place.gates[0].turn(c.own.has("kitchen") ? 1 : 0, dt);
  place.gates[1].turn(c.own.has("grill") ? 1 : 0, dt);

  /* light that somebody carries, or that burns */
  const night = c.day.light === "night" && !party,
    flicker = 1 + Math.sin(time * 11) * 0.05 + Math.sin(time * 17) * 0.04;
  lantern.visible = night;
  glow.intensity = party ? 60 * Math.min(1, party) * flicker : night ? 26 * flicker : 0;
  glow.distance = party ? 17 : 11;
  if (party) glow.position.set(FIRE.x, 2.6, FIRE.z);
  else glow.position.set(c.you.x, out ? 1.1 : 2.4, c.you.z);
  lamp.value.set(c.you.x, c.you.z, night && out ? 0.85 : 0);

  /* camera */
  const at2: Spot = party ? FIRE : c.you,
    o = party ? [0, -0.6] : out ? [0.2, -0.3] : [0.7, -0.4],
    e = jump ? 1 : 1 - Math.exp(-dt * (party ? 1.8 : 4.5));
  jump = false;
  if (!c.fell) {
    look.x += (at2.x + o[0] - look.x) * e;
    look.z += (at2.z + o[1] - look.z) * e;
  }
  const flat = Math.cos(PITCH) * dist,
    q = shake * Math.sin(time * 60) * 0.12;
  cam.position.set(look.x - A * flat + q, look.y + Math.sin(PITCH) * dist, look.z + B * flat);
  cam.lookAt(look.x + q, look.y, look.z);
  sun.target.position.set(Math.round(look.x), 0, Math.round(look.z));
  sun.position.set(sun.target.position.x - 9, 17, sun.target.position.z - 7);
  if (see) ren.render(scene, cam);
};
/** Everything is made ready before the first picture, so that nothing stops in the middle of a day. */
export const warm = () => {
  const all = [...shoal, stones, floes, seals, jellies, gulls, wings, pieces, notes, bowls, corks, ...folk.flat()];
  for (const m of all) m.count = Math.max(1, m.count);
  const was: [any, boolean][] = [];
  scene.traverse((o: any) => {
    was.push([o, o.visible]);
    o.visible = true;
  });
  ren.compile(scene, cam);
  ren.render(scene, cam);
  for (const [o, v] of was) o.visible = v;
};
export const info = () => ren.info.render;
export const lookAt = () => ({ x: look.x, z: look.z, time, party });
