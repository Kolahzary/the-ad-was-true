// What draws: the camera, the land as one picture, everybody as a card out of one sheet (more than a thousand in one go), soft lights, coins.
import type { Level } from "./rules.ts";
import type { Rock } from "./crowd.ts";
import { SQUARES } from "./rules.ts";
declare const THREE: any;
export const T = THREE,
  TAU = Math.PI * 2;
export const rr = (a: number, b: number) => a + Math.random() * (b - a);
const EL = Math.PI / 3,
  /** The land was seen by a camera of this angle and this shape. */
  FOV = 38,
  WIDE = 0.62,
  MOST_WIDE = 0.72,
  FAR = 50,
  HALF_UP = Math.tan((FOV * Math.PI) / 360);
export const ren = new T.WebGLRenderer({
  canvas: document.getElementById("cv"),
  antialias: false,
  powerPreference: "high-performance",
});
ren.outputColorSpace = T.LinearSRGBColorSpace;
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(FOV, 1, 1, 300);
/** 0 draws everything, 3 the least. A slow phone gets there by itself. */
export const quality = { less: 0 };

/** Where the field is in the window: all of it, or a column in the middle of a wide one, so that nobody has to look for the crowd. */
const view = { x: 0, w: 1, h: 1 };
export const fit = () => {
  const h = innerHeight,
    w = Math.min(innerWidth, Math.round(h * MOST_WIDE)),
    a = w / h;
  Object.assign(view, { x: (innerWidth - w) / 2, w, h });
  document.documentElement.style.setProperty("--w", `${w}px`);
  ren.setPixelRatio(Math.min([2, 1.6, 1.25, 1][quality.less], between.dots()));
  ren.setSize(w, h);
  cam.aspect = a;
  cam.fov = a <= WIDE ? FOV : (Math.atan((HALF_UP * WIDE) / a) * 360) / Math.PI;
  cam.position.set(0, FAR * Math.sin(EL), 1.3 + FAR * Math.cos(EL));
  cam.rotation.x = -EL;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
};
/** Where a place of the land is on the screen. */
export const seen = (x: number, y: number, z: number) => {
  const p = new T.Vector3(x, y, z).project(cam);
  return { x: view.x + ((p.x + 1) / 2) * view.w, y: ((1 - p.y) / 2) * view.h };
};
/** Which place of the land lies under a pixel. */
export const ground = (px: number, py: number): [number, number] => {
  const p = new T.Vector3(((px - view.x) / view.w) * 2 - 1, 1 - (py / view.h) * 2, 0.5).unproject(cam),
    o = cam.position,
    k = -o.y / (p.y - o.y);
  return [o.x + (p.x - o.x) * k, o.z + (p.z - o.z) * k];
};
/** How far the screen reaches at this depth: on a narrow phone the hedge can lie beyond it. */
export const rim = (z: number) => Math.abs(ground(view.x + view.w, seen(0, 0, z).y)[0]);

const load = (name: string) => {
  const t = new T.TextureLoader().load(`${name}.webp`);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = 4;
  return t;
};
const flat = { transparent: true, depthTest: false, depthWrite: false };
const add = (geometry: any, material: any, order: number) => {
  const m = new T.Mesh(geometry, material);
  m.frustumCulled = false;
  m.renderOrder = order;
  scene.add(m);
  return m;
};

/* ---------- the land ---------- */
const LANDS: Record<string, any> = {};
const land = add(
  new T.PlaneGeometry(2 * WIDE * HALF_UP, 2 * HALF_UP),
  new T.ShaderMaterial({
    uniforms: { map: { value: null } },
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * vec4(position.xy, -1.0, 1.0); gl_Position.z = 0.0; }",
    fragmentShader: "uniform sampler2D map; varying vec2 u; void main() { gl_FragColor = texture2D(map, u); }",
  }),
  0,
);
/** Light that runs along the water. */
const water = add(
  new T.PlaneGeometry(40, 3.2).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    ...flat,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader:
      "varying vec2 p; varying vec2 u; void main() { u = uv; vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; varying vec2 p; varying vec2 u;
float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 437.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
void main() { vec2 q = vec2(p.x * 0.8 - time * 0.9, p.y * 2.4); float a = n(q) + 0.6 * n(q * 2.3 + vec2(-time * 0.8, time * 0.3)); float l = smoothstep(0.92, 1.12, a) - smoothstep(1.12, 1.32, a); float e = smoothstep(0.1, 0.24, u.y) * (1.0 - smoothstep(0.76, 0.9, u.y)); gl_FragColor = vec4(vec3(0.62, 0.86, 0.95) * l * e * 0.42, 1.0); }`,
  }),
  1,
);
export const showLand = (stream?: { from: number; to: number }) => {
  land.material.uniforms.map.value = LANDS[stream ? "ford" : "land"];
  water.visible = !!stream;
  if (stream) water.position.set(0, -0.1, (stream.from + stream.to) / 2);
};
export const flow = (time: number) => (water.material.uniforms.time.value = time % 600);

/* ---------- fires and ponds, flat on the ground ---------- */
const SPOTS = 8;
let sheet: any = null;
const spots = Array.from({ length: SPOTS }, () => {
  const m = add(
    new T.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      ...flat,
      uniforms: { map: { value: null }, cell: { value: 0 }, time: water.material.uniforms.time },
      vertexShader:
        "varying vec2 u; varying vec2 p; void main() { u = uv; vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D map; uniform float cell; uniform float time; varying vec2 u; varying vec2 p;
void main() {
  vec4 c = texture2D(map, vec2((cell + clamp(u.x, 0.01, 0.99)) / 4.0, u.y));
  float d = length(u - 0.5) * 2.8;
  /* rings of light on the water, and the coals breathe */
  if (cell > 1.5) c.rgb += vec3(0.5, 0.75, 0.85) * 0.13 * smoothstep(0.75, 1.0, sin(p.x * 3.1 + 2.0 * sin(p.y * 2.3 + time * 0.7) + time) * sin(p.y * 5.3 - time * 0.9 + sin(p.x * 1.7))) * (1.0 - smoothstep(0.7, 0.85, d));
  else if (cell < 0.5) c.rgb *= 1.0 + 0.22 * sin(time * 5.0 + p.x * 4.0) * (1.0 - smoothstep(0.7, 0.9, d));
  gl_FragColor = c;
}`,
    }),
    1,
  );
  m.visible = false;
  return m;
});
/** Lays the fires and ponds of a level on the ground. */
export const showSpots = (l: Pick<Level, "embers" | "ponds">) => {
  const all = [
    ...(l.ponds ?? []).map((r, i) => ({ ...r, cell: 2 + (i % 2) })),
    ...(l.embers ?? []).map((r) => ({ ...r, cell: 0 })),
  ];
  spots.forEach((m, i) => {
    const q = all[i];
    m.visible = !!q;
    if (!q) return;
    m.position.set(q.x, 0.01, q.z);
    m.scale.set(q.r, 1, q.r);
    m.material.uniforms.map.value = sheet;
    m.material.uniforms.cell.value = q.cell;
  });
};
/** A fire has burnt down. */
export const ashes = (l: Pick<Level, "ponds">, n: number) =>
  (spots[(l.ponds?.length ?? 0) + n].material.uniforms.cell.value = 1);

/* ---------- cards ---------- */
/** c and r say which field of the sheet; big: it is two fields wide and high. */
export interface Card {
  x: number;
  y?: number;
  z: number;
  s: number;
  c: number;
  r: number;
  flip?: boolean;
  big?: boolean;
  al?: number;
  light?: number;
  /** Towards white: somebody is hit. Below 0: wet. */
  pale?: number;
  /** How dark the shadow is. */
  shade?: number;
  turn?: number;
}
const VS = `attribute vec4 at; attribute vec4 cell; attribute vec4 how; uniform vec4 box; uniform vec2 grid;
varying vec2 u; varying vec2 q; varying vec4 h4; varying float al; varying float kind;
void main() {
  q = position.xy; h4 = how; al = cell.w; kind = cell.y;
  float big = step(1.5, cell.z), flip = cell.z - 2.0 * big, many = 1.0 + big, w = box.x * at.w, h = box.y * at.w;
  u = vec2((cell.x + many * (flip > 0.5 ? 1.0 - q.x : q.x)) / grid.x, 1.0 - (cell.y + many * (1.0 - q.y)) / grid.y);
  vec2 p = vec2((q.x - 0.5) * w, (q.y - 0.5) * h + box.z * at.w);
  float c = cos(how.w), s = sin(how.w);
  p = mat2(c, s, -s, c) * p;
#ifdef SHADE
  float up = max(0.0, p.y) / box.w;
  vec3 g = vec3(at.x + p.x, 0.02, at.z) - vec3(0.7, 0.0, 0.3) * up;
  g.z -= min(0.0, p.y) * 1.15;
  gl_Position = projectionMatrix * viewMatrix * vec4(g, 1.0);
#else
  vec4 mv = viewMatrix * vec4(at.xyz, 1.0);
  mv.xy += p;
  gl_Position = projectionMatrix * mv;
#endif
}`,
  FS = `uniform sampler2D map; uniform float men; varying vec2 u; varying vec2 q; varying vec4 h4; varying float al; varying float kind;
void main() {
  vec4 c = texture2D(map, u);
#ifdef SHADE
  gl_FragColor = vec4(0.09, 0.055, 0.03, c.a * h4.z * al);
#else
  vec3 k = c.rgb;
  /* the blue ones a little stronger than they were rendered; behind the first row their legs go dark */
  if (men > 0.5 && (kind < 2.5 || (kind > 4.5 && kind < 7.5))) {
    k = pow(k, vec3(1.55)) * 1.42;
    k = max(vec3(0.0), mix(vec3(dot(k, vec3(0.3, 0.55, 0.15))), k, 1.18));
    k *= mix(1.0, smoothstep(0.1, 0.62, q.y), 0.75 * step(h4.z, 0.01));
  }
  k *= h4.x;
  k = mix(k, vec3(1.0, 0.93, 0.86) * (0.5 + dot(k, vec3(0.3, 0.55, 0.15))), max(0.0, h4.y));
  k = mix(k, vec3(0.05, 0.42, 0.62) * (0.35 + 1.1 * dot(k, vec3(0.3, 0.55, 0.15))), max(0.0, -h4.y));
  gl_FragColor = vec4(k, c.a * al);
#endif
}`;
const quad = (from: number) => {
  const g = new T.InstancedBufferGeometry(),
    a = from;
  g.setAttribute("position", new T.BufferAttribute(new Float32Array([a, a, 0, 1, a, 0, 1, 1, 0, a, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
const fields = (g: any, max: number, ...names: string[]) =>
  names.map((k) => {
    const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    b.setUsage(T.DynamicDrawUsage);
    g.setAttribute(k, b);
    return b;
  });
const send = (all: any[], n: number) => {
  for (const b of all) {
    b.clearUpdateRanges();
    b.addUpdateRange(0, n * 4);
    b.needsUpdate = true;
  }
};
/** Cards of one sheet, drawn from the back to the front in one go; a second go before it lays the shadows. */
const cards = (
  map: any,
  grid: [number, number],
  w: number,
  h: number,
  mid: number,
  max: number,
  order: number,
  men = 0,
) => {
  const g = quad(0),
    a = fields(g, max, "at", "cell", "how"),
    [A, B, D] = a.map((b) => b.array),
    e = (58 * Math.PI) / 180,
    uniforms = {
      map: { value: map },
      men: { value: men },
      grid: { value: new T.Vector2(...grid) },
      box: { value: new T.Vector4(w, h, mid * Math.cos(e), Math.cos(e)) },
    };
  for (const shade of [true, false]) {
    const head = shade ? "#define SHADE\n" : "";
    add(
      g,
      new T.ShaderMaterial({ ...flat, uniforms, vertexShader: head + VS, fragmentShader: head + FS }),
      shade ? 5 : order,
    );
  }
  return (list: Card[]) => {
    list.sort((p, q) => p.z - q.z);
    const n = Math.min(max, list.length);
    for (let i = 0; i < n; i++) {
      const q = list[i],
        o = i * 4;
      A[o] = q.x;
      A[o + 1] = q.y ?? 0;
      A[o + 2] = q.z;
      A[o + 3] = q.s;
      B[o] = q.c;
      B[o + 1] = q.r;
      B[o + 2] = (q.flip ? 1 : 0) + (q.big ? 2 : 0);
      B[o + 3] = q.al ?? 1;
      D[o] = q.light ?? 1;
      D[o + 1] = q.pale ?? 0;
      D[o + 2] = q.shade ?? 0;
      D[o + 3] = q.turn ?? 0;
    }
    g.instanceCount = n;
    send(a, n);
  };
};
/** A star for every rank, and an arrow over two that fit. */
const signSheet = () => {
  const c = Object.assign(document.createElement("canvas"), { width: 256, height: 128 }),
    g = c.getContext("2d")!,
    path = (p: number[][]) => {
      g.beginPath();
      for (const [x, y] of p) g.lineTo(x, y);
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = 13;
      g.strokeStyle = "#5a2c08";
      g.stroke();
      const a = g.createLinearGradient(0, 14, 0, 114);
      a.addColorStop(0, "#fff3b0");
      a.addColorStop(0.55, "#ffc62e");
      a.addColorStop(1, "#ee8a12");
      g.fillStyle = a;
      g.fill();
    };
  path(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU - Math.PI / 2,
        d = i % 2 ? 23 : 52;
      return [64 + Math.cos(a) * d, 67 + Math.sin(a) * d];
    }),
  );
  path([
    [192, 14],
    [240, 64],
    [212, 64],
    [212, 114],
    [172, 114],
    [172, 64],
    [144, 64],
  ]);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.NoColorSpace;
  return t;
};
export let men: (list: Card[]) => void, dragons: (list: Card[]) => void, signs: (list: Card[]) => void;

/* ---------- soft lights: sparks, fire, dust, trails ---------- */
export type RGB = [number, number, number];
const MOST = 900,
  dots = quad(-1),
  [lat, lcol, lto] = fields(dots, MOST, "at", "col", "to");
let lights = 0;
add(
  dots,
  new T.ShaderMaterial({
    ...flat,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 at; attribute vec4 col; attribute vec4 to; varying vec2 q; varying vec4 c; varying float k;
void main() {
  q = position.xy; c = col; k = to.w;
  vec4 a = viewMatrix * vec4(at.xyz, 1.0), b = viewMatrix * vec4(at.xyz + to.xyz, 1.0);
  vec2 d = b.xy - a.xy;
  float l = length(d);
  vec2 e = l > 0.001 ? d / l : vec2(0.0, 1.0);
  a.xy += e * (position.y * (at.w + l * 0.5) + l * 0.5) + vec2(-e.y, e.x) * position.x * at.w;
  gl_Position = projectionMatrix * a;
}`,
    fragmentShader:
      "varying vec2 q; varying vec4 c; varying float k; void main() { float d = max(0.0, 1.0 - dot(q, q)); float a = d * d * c.a; gl_FragColor = vec4(c.rgb * a, a * (1.0 - k)); }",
  }),
  22,
);
export const soft = {
  clear: () => (lights = 0),
  /** k 1 shines, 0 covers what is behind it. tx, ty, tz: drawn out that far. */
  add: (x: number, y: number, z: number, s: number, c: RGB, al: number, k = 1, tx = 0, ty = 0, tz = 0) => {
    if (lights >= MOST) return;
    const o = lights++ * 4,
      A = lat.array,
      B = lcol.array,
      D = lto.array;
    A[o] = x;
    A[o + 1] = y;
    A[o + 2] = z;
    A[o + 3] = s;
    B[o] = c[0];
    B[o + 1] = c[1];
    B[o + 2] = c[2];
    B[o + 3] = al;
    D[o] = tx;
    D[o + 1] = ty;
    D[o + 2] = tz;
    D[o + 3] = k;
  },
  done: () => {
    dots.instanceCount = lights;
    send([lat, lcol, lto], lights);
  },
};

/* ---------- the ten squares ---------- */
export const glow = SQUARES.map((q) => {
  const m = add(
    new T.PlaneGeometry(1.86, 1.72).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      ...flat,
      uniforms: { on: { value: 0 } },
      vertexShader:
        "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float on; varying vec2 u;
void main() {
  vec2 d = min(u, 1.0 - u);
  float e = min(d.x, d.y), l = smoothstep(0.0, 0.008, e) * (1.0 - smoothstep(0.03, 0.042, e)), glow = (1.0 - smoothstep(0.0, 0.22, e)) * 0.16;
  gl_FragColor = vec4(1.0, 0.98, 0.93, l * (0.45 + 0.42 * on) + glow * (0.4 + on) + 0.05 + 0.22 * max(0.0, on - 1.0));
}`,
    }),
    4,
  );
  m.position.set(q.x, 0.02, q.z);
  return { set: (v: number) => (m.material.uniforms.on.value = v), show: (on: boolean) => (m.visible = on) };
});

/* ---------- coins ---------- */
export const paintCoin = (c: HTMLCanvasElement) => {
  const g = c.getContext("2d")!,
    lin = (x: number, y: number, X: number, Y: number, ...s: string[]) => {
      const a = g.createLinearGradient(x, y, X, Y);
      s.forEach((k, i) => a.addColorStop(i / (s.length - 1), k));
      return a;
    },
    disc = (y: number, r: number, f: string | CanvasGradient) => {
      g.fillStyle = f;
      g.beginPath();
      g.arc(64, y, r, 0, 7);
      g.fill();
    };
  disc(67, 58, "#6d3f0a");
  disc(62, 57, lin(20, 10, 100, 120, "#ffe9a0", "#e8a52c", "#9a5a10"));
  disc(62, 44, lin(30, 20, 90, 110, "#d18a1c", "#ffd976"));
  disc(62, 40, "#e9ab35");
  g.fillStyle = "#fff0b8";
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const q = (i / 16) * TAU - 0.39,
      d = i % 2 ? 13 : 27;
    g.lineTo(64 + Math.cos(q) * d, 62 + Math.sin(q) * d);
  }
  g.fill();
  return c;
};
const coinMap = new T.CanvasTexture(
  paintCoin(Object.assign(document.createElement("canvas"), { width: 128, height: 128 })),
);
const coins = Array.from({ length: 22 }, () => {
  const m = new T.Sprite(new T.SpriteMaterial({ map: coinMap, depthTest: false, transparent: true }));
  m.visible = false;
  m.renderOrder = 24;
  scene.add(m);
  return { m, t: 9, x: 0, z: 0, turn: 0 };
});
/** A coin flies from here into the purse. */
export const toss = (x: number, z: number) => {
  const c = coins.find((q) => q.t > 1);
  if (c) Object.assign(c, { t: 0, x, z, turn: rr(-0.6, 0.6) });
};
export const noCoins = () => {
  for (const c of coins) c.t = 9;
};
export const fly = (dt: number, purse: { x: number; y: number }) => {
  const [px, pz] = ground(purse.x, purse.y);
  for (const c of coins) {
    c.t += dt / 0.75;
    c.m.visible = c.t < 1;
    if (c.t >= 1) continue;
    const e = c.t * c.t * (3 - 2 * c.t),
      q = 0.72 * Math.min(1, c.t / 0.15);
    c.m.position.set(c.x + (px - c.x) * e, 1.6 + Math.sin(c.t * Math.PI) * 2.2, c.z + (pz - c.z) * e);
    c.m.scale.set(q * (0.45 + 0.55 * Math.abs(Math.cos(c.t * 7))), q, 1);
    c.m.material.rotation = c.turn;
  }
};

/* ---------- rocks, out of the same sheet ---------- */
export const rockCards = (rocks: Rock[]): Card[] =>
  rocks.map((r, i) => ({
    x: r.x,
    z: r.z + r.r * 0.55,
    s: r.r * 1.62,
    c: (i % 3) * 2,
    r: 8,
    big: true,
    flip: i % 2 > 0,
    shade: 0.4,
  }));

/** Everything that comes from a file. Its pictures come later: THREE.DefaultLoadingManager says when. */
export const init = () => {
  LANDS.land = load("land");
  LANDS.ford = load("ford");
  sheet = load("ground");
  men = cards(load("men"), [12, 10], 1.95 * (256 / 288), 1.95, 0.9, 1800, 10, 1);
  dragons = cards(load("dragon"), [3, 1], 5.4, 5.4, 0.8, 10, 12);
  signs = cards(signSheet(), [2, 1], 1, 1, 0.5, 60, 23);
  showLand();
};
/** Both lands go to the graphics chip at once, so the first ford doesn't stutter. */
export const warm = () => {
  for (const k in LANDS) ren.initTexture(LANDS[k]);
  ren.initTexture(sheet);
};
