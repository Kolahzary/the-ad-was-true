// Shapes, textures and materials. There are no picture files: everything is made here, when the page opens.
import { clamp, mix } from "./places.ts";
declare const THREE: any;
export const T = THREE;
export type Geo = any;
export type Mesh = any;
export { clamp, mix };
let seed = 7;
/** Always the same chance, for what is only decoration. */
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

type Paint = string | ((v: { x: number; y: number; z: number }, n: { x: number; y: number; z: number }) => string);
/** A shape, its colour, where it is, and how it is stretched (s) and turned (r). */
export type Part = [Geo, Paint, number?, number?, number?, { s?: number[]; r?: number[] }?];
const V = new T.Vector3(),
  N = new T.Vector3(),
  C = new T.Color();
/** Melts coloured shapes into one, which is drawn in one go. */
export const melt = (parts: Part[]): Geo => {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [];
  for (const [shape, color, x = 0, y = 0, z = 0, { s = [1, 1, 1], r = [0, 0, 0] } = {}] of parts) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone(),
      m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(...r)),
        new T.Vector3(...s),
      );
    g.applyMatrix4(m);
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i);
      N.fromBufferAttribute(n, i);
      C.set(typeof color === "function" ? color(V, N) : color);
      pos.push(V.x, V.y, V.z);
      nor.push(N.x, N.y, N.z);
      col.push(C.r, C.g, C.b);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return g;
};
export const ball = (r = 0.5, a = 14, b = 10) => new T.SphereGeometry(r, a, b),
  rod = (top: number, foot: number, high: number, n = 12) => new T.CylinderGeometry(top, foot, high, n),
  pill = (r: number, high: number, a = 4, b = 10) => new T.CapsuleGeometry(r, high, a, b),
  box = (x: number, y: number, z: number) => new T.BoxGeometry(x, y, z),
  disc = (r: number, n = 16) => new T.CircleGeometry(r, n).rotateX(-Math.PI / 2);
export const paint = new T.MeshLambertMaterial({ vertexColors: true });
export const mesh = (parts: Part[], shadow = true): Mesh => {
  const m = new T.Mesh(melt(parts), paint);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};
/** Many of one shape at once. */
export const many = (g: Geo, n: number, mat: any = paint, shadow = false): Mesh => {
  const m = new T.InstancedMesh(g, mat, n);
  m.frustumCulled = false;
  m.castShadow = shadow;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.count = 0;
  return m;
};

/* ---------- noise and textures ---------- */
const lattice = Array.from({ length: 4096 }, () => rnd());
const at = (x: number, y: number, w: number) => lattice[((((y % w) + w) % w) * 61 + (((x % w) + w) % w)) & 4095];
const one = (x: number, y: number, w: number) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return mix(mix(at(i, j, w), at(i + 1, j, w), a), mix(at(i, j + 1, w), at(i + 1, j + 1, w), a), b);
};
/** 0 to 1, repeats after w. */
export const noise = (x: number, y: number, w = 1024, n = 4) => {
  let s = 0,
    k = 0.5,
    t = 0;
  for (let i = 0; i < n; i++) {
    s += one(x, y, w) * k;
    t += k;
    k /= 2;
    x *= 2;
    y *= 2;
    w *= 2;
  }
  return s / t;
};
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export const picture = (w: number, h: number, draw: Draw, repeat = false) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
export const pixels = (w: number, h: number, f: (u: number, v: number) => number[], repeat = false) =>
  picture(
    w,
    h,
    (g) => {
      const d = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.data.set([...f(x / w, y / h), 255], (y * w + x) * 4);
      g.putImageData(d, 0, 0);
    },
    repeat,
  );
const grain = pixels(
  256,
  256,
  (u, v) => {
    const n = noise(u * 8, v * 8, 8, 5) * 255;
    return [n, n, n];
  },
  true,
);
grain.colorSpace = T.NoColorSpace;

/* ---------- water ---------- */
/** For all water: the time, how dark the day is, and where a lantern shines (x, z, how strong). */
export const clock = { value: 0 },
  tint = { value: new T.Color("#fff") },
  lamp = { value: new T.Vector3() };
const SHINE = "col*=tint+vec3(1.,.72,.38)*lamp.z*smoothstep(6.5,.4,length(p-lamp.xy));";
export const water = (deep: string, light: string, edge: string) =>
  new T.ShaderMaterial({
    uniforms: {
      time: clock,
      tint,
      lamp,
      n: { value: grain },
      deep: { value: new T.Color(deep) },
      light: { value: new T.Color(light) },
    },
    vertexShader:
      "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `varying vec3 w;uniform float time;uniform sampler2D n;uniform vec3 deep,light,tint,lamp;
  void main(){vec2 p=w.xz;float t=time;
    float a=texture2D(n,p*.035+vec2(t*.02,0.)).r;
    float b=texture2D(n,p*.09+vec2(t*.05,t*.008)+a*.15).r;
    float c=texture2D(n,vec2(p.x*.05+t*.06,p.y*.17)+b*.12).r;
    vec3 col=mix(deep,light,smoothstep(.34,.68,a*.55+b*.45));
    col+=vec3(.55,.75,.85)*smoothstep(.62,.72,c*.65+b*.35)*.34;
    col+=vec3(1.)*smoothstep(.70,.76,b*.5+c*.5)*.35;
    ${edge}
    ${SHINE}
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
  });
/** The fall: long streaks that get faster and whiter on the way down. */
export const falls = () =>
  new T.ShaderMaterial({
    uniforms: { time: clock, tint, n: { value: grain } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 u;uniform float time;uniform sampler2D n;uniform vec3 tint;
  void main(){float d=1.-u.y;
    float a=texture2D(n,vec2(u.x*1.3,sqrt(d+.02)*.5-time*.34)).r,b=texture2D(n,vec2(u.x*3.4+.3,sqrt(d+.02)*.8-time*.55)).r;
    float k=smoothstep(.34,.64,a*.6+b*.4);
    vec3 c=mix(vec3(.10,.30,.42),vec3(.72,.87,.95),k);
    c=mix(c,vec3(.90,.97,1.),smoothstep(.45,1.,d)*.75+smoothstep(.08,0.,d)*.6);
    gl_FragColor=vec4(c*tint,1.);
    #include <colorspace_fragment>
  }`,
  });

/* ---------- people ---------- */
const SKIN = "#e9ab84";
export interface Figure {
  g: Mesh;
  all: Mesh;
  arms: Mesh[];
  legs: Mesh[];
}
/** A fisher in an oilskin: body, two arms, two legs, so that they can walk and swim. The cook has a white hat and an apron. */
export const fisher = (coat: string, dark: string, beard = "", cook = false): Figure => {
  const g = new T.Group(),
    all = new T.Group(),
    add = (parts: Part[], x = 0, y = 0, z = 0) => {
      const o = mesh(parts);
      o.position.set(x, y, z);
      all.add(o);
      return o;
    };
  const hat: Part[] = cook
      ? [
          [rod(0.25, 0.27, 0.2, 14), "#fbfaf5", 0, 1.7, -0.02],
          [ball(0.32, 14, 8), "#ffffff", 0, 1.86, -0.03, { s: [1, 0.62, 1] }],
        ]
      : [
          [ball(0.3, 14, 8), coat, 0, 1.58, -0.02, { s: [1, 0.72, 1] }],
          [rod(0.33, 0.47, 0.1, 16), coat, 0, 1.56, -0.07, { r: [-0.16, 0, 0], s: [0.95, 1, 1.08] }],
          [rod(0.31, 0.315, 0.05, 14), dark, 0, 1.63, -0.03],
        ],
    front: Part[] = cook
      ? [[rod(0.29, 0.44, 0.56, 14), "#fbfaf5", 0, 0.76, 0.03, { s: [0.86, 1, 1] }]]
      : [
          [box(0.05, 0.5, 0.03), dark, 0, 0.84, 0.36, { r: [-0.22, 0, 0] }],
          ...[0.68, 0.86, 1.02].map((y): Part => [ball(0.035, 6, 5), "#fff3d0", 0.07, y, 0.42 - (y - 0.68) * 0.24]),
        ];
  add([
    [rod(0.27, 0.43, 0.62, 14), coat, 0, 0.78, 0],
    [ball(0.29), coat, 0, 1.1, 0, { s: [1, 0.75, 0.9] }],
    [rod(0.44, 0.44, 0.05, 14), dark, 0, 0.5, 0],
    ...front,
    [ball(0.27), SKIN, 0, 1.45, 0.02],
    [ball(0.05, 8, 6), "#d98d6b", 0, 1.43, 0.3],
    [ball(0.035, 6, 6), "#1c2333", -0.1, 1.5, 0.26],
    [ball(0.035, 6, 6), "#1c2333", 0.1, 1.5, 0.26],
    ...(beard
      ? ([
          [ball(0.24), beard, 0, 1.31, 0.09, { s: [1, 0.85, 0.85] }],
          [ball(0.09, 8, 6), beard, -0.08, 1.38, 0.27, { s: [1.2, 0.6, 0.7] }],
          [ball(0.09, 8, 6), beard, 0.08, 1.38, 0.27, { s: [1.2, 0.6, 0.7] }],
        ] as Part[])
      : []),
    ...hat,
  ]);
  const limb = (r: number, l: number, c: string, end: string, x: number, y: number) =>
      add(
        [
          [pill(r, l), c, 0, -l / 2, 0],
          [ball(r * 1.25, 8, 6), end, 0, -l - 0.03, 0.03, { s: [1, 0.9, 1.25] }],
        ],
        x,
        y,
      ),
    arms = [-0.34, 0.34].map((x) => limb(0.105, 0.36, coat, "#7c3f2c", x, 1.12)),
    legs = [-0.16, 0.16].map((x) => limb(0.13, 0.32, dark, "#2a2f3a", x, 0.46));
  g.add(all);
  return { g, all, arms, legs };
};
const ball8 = (r: number) => ball(r, 8, 5),
  pill6 = (r: number, h: number) => pill(r, h, 2, 6);
/** The hungry people: a coat that is tinted for each, and the rest. */
export const guest = (hat: string, scarf: string) => ({
  coat: melt([
    [rod(0.26, 0.4, 0.7, 8), "#fff", 0, 0.72, 0],
    [ball8(0.28), "#fff", 0, 1.08, 0, { s: [1.05, 0.8, 0.9] }],
    [pill6(0.095, 0.42), "#e4e4e4", 0.02, 0.92, 0.29, { r: [0, 0, 1.45] }],
    [pill6(0.095, 0.24), "#f4f4f4", -0.33, 1.0, 0.1, { r: [0.7, 0, -0.35] }],
    [pill6(0.095, 0.24), "#f4f4f4", 0.33, 1.0, 0.1, { r: [0.7, 0, 0.35] }],
  ]),
  rest: melt([
    [ball8(0.25), SKIN, 0, 1.42, 0.02],
    [ball8(0.27), hat, 0, 1.53, -0.03, { s: [1, 0.8, 1] }],
    [rod(0.27, 0.28, 0.1, 8), "#f4e6cf", 0, 1.5, -0.02, { r: [-0.1, 0, 0] }],
    [ball(0.1, 5, 4), "#f4e6cf", 0, 1.79, -0.04],
    [box(0.13, 0.035, 0.03), "#38241c", -0.1, 1.47, 0.25, { r: [0, 0, -0.45] }],
    [box(0.13, 0.035, 0.03), "#38241c", 0.1, 1.47, 0.25, { r: [0, 0, 0.45] }],
    [ball(0.035, 4, 3), "#1c2333", -0.09, 1.41, 0.25],
    [ball(0.035, 4, 3), "#1c2333", 0.09, 1.41, 0.25],
    [box(0.11, 0.03, 0.03), "#7b2d22", 0, 1.3, 0.24],
    [rod(0.27, 0.27, 0.12, 8), scarf, 0, 1.21, 0],
    [rod(0.12, 0.13, 0.4, 6), "#2b3040", -0.14, 0.2, 0],
    [rod(0.12, 0.13, 0.4, 6), "#2b3040", 0.14, 0.2, 0],
  ]),
});

/* ---------- things ---------- */
const fin = (...points: number[][]) => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
  g.computeVertexNormals();
  return g;
};
/** Both sides of a thin fin. */
const fins = (c: string, points: number[][]): Part[] => [
  [fin(...points), c],
  [fin(...points.slice().reverse()), c],
];
export const fishShape = (back: string, side: string, belly: string) => {
  const g = ball(0.5, 8, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      k = x > 0 ? 1 - x * 0.5 : 1 + x * 1.05;
    p.setXYZ(i, x, p.getY(i) * 0.36 * k, p.getZ(i) * 0.27 * k);
  }
  g.computeVertexNormals();
  return melt([
    [g, (v) => (v.y > 0.1 ? back : v.y > 0.02 ? side : belly)],
    ...fins(back, [
      [-0.4, 0, 0],
      [-0.66, 0.02, 0.17],
      [-0.57, 0.02, 0],
      [-0.4, 0, 0],
      [-0.57, 0.02, 0],
      [-0.66, 0.02, -0.17],
    ]),
    ...fins(back, [
      [0.08, 0.16, 0.01],
      [-0.18, 0.13, 0],
      [-0.14, 0.24, 0.03],
    ]),
    [ball(0.034, 3, 2), "#10151f", 0.36, 0.05, 0.075],
    [ball(0.034, 3, 2), "#10151f", 0.36, 0.05, -0.075],
  ]);
};
/** One piece of fish, cut across: silver outside, orange inside. */
export const pieceShape = () => {
  const s = new T.Shape();
  s.absarc(0, 0, 0.36, -1.15, Math.PI + 1.15, false);
  s.lineTo(-0.03, -0.1);
  s.lineTo(0.03, -0.1);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2),
    ring = new T.RingGeometry(0.14, 0.21, 8, 1, -0.7, Math.PI + 1.4).rotateX(-Math.PI / 2);
  return melt([
    [g, (v, n) => (n.y > 0.5 ? "#ff7748" : n.y < -0.5 ? "#e8643a" : v.y > 0.06 ? "#f7fbfd" : "#8ba3b6")],
    [ring, "#ffd2ba", 0, 0.136, 0],
    [disc(0.055, 5), "#fff1e2", 0, 0.137, 0.02],
  ]);
};
export const noteShape = () =>
  melt([
    [box(0.52, 0.1, 0.3), (v, n) => (n.y > 0.5 ? "#4fd35d" : v.y > 0 ? "#46c354" : "#237a34")],
    [box(0.13, 0.108, 0.306), "#e9ffd9"],
    [rod(0.07, 0.07, 0.112, 5), "#2f9e42"],
  ]);
/** A wooden bowl of soup with something in it. */
export const bowlShape = () =>
  melt([
    [rod(0.32, 0.17, 0.2, 12), (_, n) => (n.y > 0.5 ? "#f0a63a" : "#a5622f"), 0, 0.1, 0],
    [new T.TorusGeometry(0.31, 0.035, 5, 12).rotateX(Math.PI / 2), "#c98548", 0, 0.2, 0],
    [ball(0.07, 6, 4), "#ff7748", 0.1, 0.2, 0.05, { s: [1.3, 0.6, 1] }],
    [ball(0.05, 5, 4), "#5e9a3f", -0.1, 0.205, 0.08, { s: [1, 0.5, 1] }],
    [ball(0.05, 5, 4), "#fbf0cf", -0.03, 0.205, -0.11, { s: [1.2, 0.5, 1] }],
  ]);
export const pineShape = () => {
  const p: Part[] = [[rod(0.16, 0.24, 0.9, 5), "#54382a", 0, 0.45, 0]];
  for (let i = 0; i < 4; i++) {
    const r = 1.4 - i * 0.3,
      y = 1.2 + i * 0.76;
    p.push(
      [new T.ConeGeometry(r, 1.2, 9), i % 2 ? "#2f6354" : "#2a5a4d", 0, y, 0, { r: [0, i * 0.35, 0] }],
      [new T.ConeGeometry(r * 0.74, 0.92, 9, 1, true), "#f1f7ff", 0, y + 0.2, 0, { r: [0, i * 0.35, 0] }],
    );
  }
  return melt(p);
};
/** A round stone with snow on top. Its radius is 1. */
export const stoneShape = () => {
  const g = new T.IcosahedronGeometry(1, 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 0.86 + noise(x * 1.4 + 9, z * 1.4 + y * 2 + 9) * 0.32;
    p.setXYZ(i, x * k, y * k * 0.95, z * k);
  }
  g.computeVertexNormals();
  return melt([[g, (v, n) => (n.y > 0.62 ? "#eef5ff" : n.y > 0 ? "#7a879d" : "#5d6980")]]);
};
export const floeShape = () => {
  const s = new T.Shape(),
    n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      r = 1 + (rnd() - 0.5) * 0.26;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.3,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 1,
  }).rotateX(-Math.PI / 2);
  return melt([[g, (_, m) => (m.y > 0.5 ? "#e6f3fd" : "#7fb6d3")]]);
};
/** A jellyfish from above: a violet bell with a pale rim, and what hangs behind it. */
export const jellyShape = () =>
  melt([
    [
      new T.SphereGeometry(0.55, 14, 7, 0, 6.2832, 0, 1.5),
      (v) => (v.y > 0.42 ? "#f6d4ff" : v.y > 0.14 ? "#a13fd0" : "#f3c9ff"),
      0,
      0,
      0,
      { s: [1, 0.8, 1] },
    ],
    ...[0, 1, 2, 3, 4, 5, 6].map((i): Part => {
      const a = (i / 7) * 6.283;
      return [ball(0.09, 6, 4), "#d79bee", 0.45 + Math.cos(a) * 0.36, -0.02, Math.sin(a) * 0.42, { s: [5, 0.5, 0.7] }];
    }),
  ]);
/** A gull without its wings, and one wing that turns at the shoulder. */
export const gullShape = () =>
  melt([
    [ball(0.16, 8, 6), (v) => (v.y > 0.05 ? "#e9eef3" : "#ffffff"), 0, 0, 0, { s: [2.1, 0.9, 0.95] }],
    [ball(0.11, 8, 6), "#ffffff", 0.34, 0.06, 0],
    [new T.ConeGeometry(0.035, 0.16, 5), "#f2a52c", 0.48, 0.05, 0, { r: [0, 0, -1.57] }],
    [box(0.2, 0.02, 0.2), "#dfe6ec", -0.38, 0.02, 0],
  ]);
export const wingShape = () =>
  melt([
    [box(0.24, 0.03, 0.42), "#c3ccd6", 0, 0, 0.26],
    [box(0.17, 0.025, 0.36), "#aeb9c6", -0.05, 0, 0.62, { r: [0, 0.22, 0] }],
    [box(0.1, 0.022, 0.16), "#39404d", -0.11, 0, 0.84, { r: [0, 0.3, 0] }],
  ]);
export const sealShape = () =>
  melt([
    [ball(0.62, 16, 10), (v) => (v.y > -0.02 ? "#66727f" : "#a9b3ba"), 0, 0, 0, { s: [1.75, 0.62, 0.8] }],
    [ball(0.36, 12, 8), (v) => (v.y > 0.16 ? "#6b7784" : "#b7c0c6"), 1.02, 0.24, 0],
    [ball(0.17, 8, 6), "#c9d1d5", 1.33, 0.17, 0, { s: [1, 0.8, 1.3] }],
    [ball(0.06, 6, 5), "#1c2333", 1.47, 0.22, 0],
    [ball(0.05, 6, 5), "#10151f", 1.24, 0.4, 0.19],
    [ball(0.05, 6, 5), "#10151f", 1.24, 0.4, -0.19],
    [ball(0.3, 8, 5), "#56616d", 0.25, -0.05, 0.62, { s: [1.1, 0.25, 0.8], r: [0, 0.5, 0] }],
    [ball(0.3, 8, 5), "#56616d", 0.25, -0.05, -0.62, { s: [1.1, 0.25, 0.8], r: [0, -0.5, 0] }],
    [ball(0.3, 8, 5), "#56616d", -1.12, 0, 0.17, { s: [1.2, 0.25, 0.6], r: [0, -0.4, 0] }],
    [ball(0.3, 8, 5), "#56616d", -1.12, 0, -0.17, { s: [1.2, 0.25, 0.6], r: [0, 0.4, 0] }],
  ]);
export const netTex = picture(
  64,
  64,
  (g) => {
    g.strokeStyle = "#fff";
    g.lineWidth = 10;
    for (const o of [-64, 0, 64]) {
      g.beginPath();
      g.moveTo(o, 0);
      g.lineTo(o + 64, 64);
      g.moveTo(o + 64, 0);
      g.lineTo(o, 64);
      g.stroke();
    }
  },
  true,
);
