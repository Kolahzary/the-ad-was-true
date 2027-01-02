// What draws: the camera, the land as one picture, everybody as a card out of one sheet, soft lights.
declare const THREE: any;
export const T = THREE,
  TAU = Math.PI * 2;
export const rr = (a: number, b: number) => a + Math.random() * (b - a);
const EL = (54 * Math.PI) / 180,
  /** The land was seen by a camera of this angle and this shape. */
  FOV = 46,
  WIDE = 1900 / 2878,
  /** So many metres one sees from side to side, and at least so many from top to bottom. */
  ACROSS = 12.6,
  DOWN = 19.5,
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
const view = { x: 0, w: 1, h: 1 },
  /** The whole picture of the land in pixels, and which part of it one sees. */
  all = { w: 1, h: 1, x: 0, y: 0 },
  FULL = 2 * FAR * HALF_UP;
/** Looks at this place of the land. The picture stays the same, one sees another part of it, so nothing slides against the ground. */
export const look = (x: number, z: number, sx = 0, sy = 0) => {
  const up = z * Math.sin(EL) + 1.7 * Math.sin(EL),
    far = FAR - (z + 1.7) * Math.cos(EL),
    px = ((x / far) * FAR * all.h) / FULL,
    py = ((up / far) * FAR * all.h) / FULL;
  all.x = Math.max(0, Math.min(all.w - view.w, all.w / 2 + px - view.w / 2)) + sx;
  all.y = Math.max(0, Math.min(all.h - view.h, all.h / 2 + py - view.h / 2)) + sy;
  cam.setViewOffset(all.w, all.h, all.x, all.y, view.w, view.h);
  cam.updateMatrixWorld();
};
export const fit = () => {
  const h = innerHeight,
    w = Math.min(innerWidth, Math.round(h * MOST_WIDE)),
    metre = Math.min(w / ACROSS, h / DOWN);
  Object.assign(view, { x: (innerWidth - w) / 2, w, h });
  all.h = Math.max(h, FULL * metre, w / WIDE);
  all.w = all.h * WIDE;
  document.documentElement.style.setProperty("--w", `${w}px`);
  ren.setPixelRatio(Math.min([2, 1.6, 1.25, 1][quality.less], between.dots()));
  ren.setSize(w, h);
  cam.fov = FOV;
  cam.aspect = WIDE;
  cam.position.set(0, FAR * Math.sin(EL), FAR * Math.cos(EL) - 1.7);
  cam.rotation.x = -EL;
  look(0, 0);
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

export const load = (name: string) => {
  const t = new T.TextureLoader().load(`${name}.webp`);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = 4;
  return t;
};
export const flat = { transparent: true, depthTest: false, depthWrite: false };
export const add = (geometry: any, material: any, order: number) => {
  const m = new T.Mesh(geometry, material);
  m.frustumCulled = false;
  m.renderOrder = order;
  scene.add(m);
  return m;
};

/* ---------- night: moonlight, warm around the lamps, and towards morning first rose, then clear ---------- */
export const LAMPS = 9;
export const night = {
  dusk: { value: 1 },
  lamps: { value: Array.from({ length: LAMPS }, () => new T.Vector4(0, 0, 1, 0)) },
  look: { value: new T.Vector4(0, 0, 1, 1) },
};
const NIGHT = `uniform float dusk; uniform vec4 lamps[${LAMPS}]; uniform vec4 look; uniform float glows;
vec3 night(vec3 k) {
  if (dusk < 0.01) return k;
  float warm = 0.0;
  vec2 at = look.xy + gl_FragCoord.xy * look.zw;
  for (int i = 0; i < ${LAMPS}; i++) { vec2 d = (at - lamps[i].xy) * vec2(1.0, 1.2) / lamps[i].z; warm += lamps[i].w * exp(-dot(d, d) * 2.2); }
  float bright = dot(k, vec3(0.3, 0.55, 0.15));
  vec3 moon = mix(vec3(bright), k, 0.72) * vec3(0.5, 0.6, 0.86) * (0.72 + 0.55 * bright), dawn = k * vec3(1.02, 0.8, 0.78);
  vec3 dark = mix(k, dawn, smoothstep(0.0, 0.35, dusk)); dark = mix(dark, moon, smoothstep(0.3, 0.95, dusk));
  dark += k * vec3(1.05, 0.64, 0.26) * min(warm, 1.2) * smoothstep(0.1, 0.8, dusk);
  /* gold shines by itself; a lit window stays lit */
  if (glows > 1.5) return mix(dark, k * 1.06, 0.72 * smoothstep(0.1, 0.8, dusk));
  return mix(dark, vec3(1.0, 0.84, 0.46), glows * step(0.9, k.r) * step(0.74, k.g) * step(k.b, k.r - 0.03) * step(0.5, k.b));
}`;
/** A lamp at this place, so many metres wide. */
export const lamp = (i: number, x: number, z: number, wide: number, bright: number) => {
  const m = all.h / FULL,
    up = (z + 1.7) * Math.sin(EL),
    far = FAR - (z + 1.7) * Math.cos(EL),
    q = (FAR / far) * m;
  night.lamps.value[i].set(all.w / 2 + x * q, all.h / 2 + up * q, wide * q, bright);
};
/** After the camera has moved. */
export const light = () => {
  const p = ren.getPixelRatio();
  night.look.value.set(all.x, all.y + view.h, 1 / p, -1 / p);
};
/* ---------- the land ---------- */
export const land = add(
  new T.PlaneGeometry(2 * WIDE * HALF_UP, 2 * HALF_UP),
  new T.ShaderMaterial({
    uniforms: { map: { value: null }, ...night, glows: { value: 0 } },
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * vec4(position.xy, -1.0, 1.0); gl_Position.z = 0.0; }",
    fragmentShader: `uniform sampler2D map; varying vec2 u; ${NIGHT} void main() { vec4 c = texture2D(map, u); gl_FragColor = vec4(night(c.rgb), 1.0); }`,
  }),
  0,
);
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
  /** Towards white: somebody is hit. */
  pale?: number;
  /** How dark the shadow is. */
  shade?: number;
  turn?: number;
}
const VS = `attribute vec4 at; attribute vec4 cell; attribute vec4 how; uniform vec4 box; uniform vec2 grid; uniform float flat_;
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
  vec3 g = vec3(at.x + p.x, at.y * flat_ + 0.02, at.z) + vec3(0.7, 0.0, -0.35) * up;
  g.z -= min(0.0, p.y) * 1.15;
  gl_Position = projectionMatrix * viewMatrix * vec4(g, 1.0);
#else
  vec4 mv = viewMatrix * vec4(at.xyz, 1.0);
  mv.xy += p;
  gl_Position = projectionMatrix * mv;
#endif
}`,
  FS = `uniform sampler2D map; uniform float men; uniform vec2 grid; varying vec2 u; varying vec2 q; varying vec4 h4; varying float al; varying float kind;
${NIGHT}
void main() {
  vec4 c = texture2D(map, u);
#ifdef SHADE
  gl_FragColor = vec4(0.03, 0.035, 0.06, c.a * h4.z * al);
#else
  vec3 k = c.rgb;
  /* a crowd: behind the first row their legs go dark, their heads catch the light */
  if (men > 0.5) {
    float crowd = step(h4.z, 0.01);
    /* those who go away from us show their backs: there the dark has to begin higher, or the rows melt */
    float side = floor(u.x * grid.x), back = step(2.5, side) * step(side, 5.5);
    k *= mix(1.0, smoothstep(mix(0.12, 0.26, back), mix(0.62, 0.82, back), q.y), 0.8 * crowd);
    k = mix(k, pow(k, vec3(0.86)) * 1.24, crowd * smoothstep(0.42, 0.72, q.y));
  }
  k *= h4.x;
  /* those who come stand out from the road: a little lighter and warmer than the night */
  if (men > 0.5) k *= vec3(1.3, 1.16, 0.96);
  k = mix(k, vec3(1.0, 0.93, 0.86) * (0.5 + dot(k, vec3(0.3, 0.55, 0.15))), h4.y);
  gl_FragColor = vec4(night(k), c.a * al);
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
export const cards = (
  map: any,
  grid: [number, number],
  w: number,
  h: number,
  mid: number,
  max: number,
  order: number,
  men = 0,
  /** Lamps and lit windows in it stay bright at night. */ glows = 0,
) => {
  const g = quad(0),
    a = fields(g, max, "at", "cell", "how"),
    [A, B, D] = a.map((b) => b.array),
    e = (52 * Math.PI) / 180,
    uniforms = {
      ...night,
      map: { value: map },
      men: { value: men },
      glows: { value: glows },
      flat_: { value: men ? 0 : 1 },
      grid: { value: new T.Vector2(...grid) },
      box: { value: new T.Vector4(w, h, mid * Math.cos(e), Math.cos(e)) },
    };
  let top: any;
  for (const shade of [true, false]) {
    const head = shade ? "#define SHADE\n" : "";
    const m = add(
      g,
      new T.ShaderMaterial({ ...flat, uniforms, vertexShader: head + VS, fragmentShader: head + FS }),
      shade ? 5 : order,
    );
    if (!shade) top = m;
  }
  return Object.assign(
    (list: Card[]) => {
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
    },
    { to: (o: number) => (top.renderOrder = o) },
  );
};

/* ---------- soft lights: sparks, fire, dust, trails ---------- */
export type RGB = [number, number, number];
const MOST = 1800,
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
