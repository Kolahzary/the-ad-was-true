// What draws: the camera, the figures as cards with rendered pictures (hundreds in one go), soft light, and words.
import { figures } from "../../../shared/texts.ts";
import { CUTS } from "./cuts.ts";
import { SZ } from "./rules.ts";
declare const THREE: any;
export const T = THREE,
  HP = Math.PI / 2;
export type RGB = [number, number, number];
/** Always the same chance, for what is only decoration. */
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const rr = (a: number, b: number) => a + rnd() * (b - a);
export const any = (a: number, b: number) => a + Math.random() * (b - a);

export const ren = new T.WebGLRenderer({
  canvas: document.getElementById("cv"),
  antialias: true,
  powerPreference: "high-performance",
});
ren.toneMapping = T.ACESFilmicToneMapping;
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
ren.shadowMap.autoUpdate = false;
/** The land never changes in a level: it is drawn once, kept as a picture, and lies behind everything that moves. */
export const ground = new T.Scene(),
  moving = new T.Scene();
const eye = new T.Vector3(0.2, 21.5, 17.5);
export const cam = new T.PerspectiveCamera(30, 1, 1, 200);
export const SUN = new T.Vector3(0.75, 1.05, 0.45).normalize();
/** 0 draws everything, 3 the least. A slow phone gets there by itself. */
export const quality = { less: 0 };

const back = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { map: { value: null } },
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader:
      "uniform sampler2D map; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(map, u).rgb, 1.0); }",
  }),
);
back.frustumCulled = false;
back.renderOrder = -10;
moving.add(back);
let stood = false;
/** Draws the land again: another level, or another size of the window. */
export const keepLand = () => {
  const q = ren.getDrawingBufferSize(new T.Vector2()),
    t = new T.FramebufferTexture(q.x, q.y);
  ren.setRenderTarget(null);
  ren.shadowMap.needsUpdate = true;
  ren.render(ground, cam);
  ren.copyFramebufferToTexture(new T.Vector2(0, 0), t);
  back.material.uniforms.map.value?.dispose();
  back.material.uniforms.map.value = t;
  stood = true;
};
export const fit = () => {
  const w = innerWidth,
    h = innerHeight,
    half = Math.tan((21.6 * Math.PI) / 360) / Math.min(w / h, 0.62);
  ren.setPixelRatio(Math.min([2, 1.6, 1.25, 1][quality.less], between.dots()));
  ren.setSize(w, h);
  cam.aspect = w / h;
  cam.fov = (Math.atan(half) * 360) / Math.PI;
  cam.position.copy(eye);
  cam.rotation.x = -(Math.atan2(eye.y - 0.5, eye.z - SZ) - Math.atan(0.42 * half));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  if (stood) keepLand();
};

export const picture = (name: string, raw = false) => {
  const t = new T.TextureLoader().load(`${name}.webp`);
  t.colorSpace = raw ? T.NoColorSpace : T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
export const paint = (
  w: number,
  h: number,
  f: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  o: object = {},
) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d")!, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return Object.assign(t, o);
};
export const std = (color: string, roughness = 0.7, metalness = 0, o: object = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...o });

/* ---------- figures ---------- */
const VS = `attribute vec4 at; attribute vec4 cell; attribute vec4 how; attribute vec2 fade; attribute vec4 cut;
uniform vec4 box; uniform vec3 sunv; uniform vec2 grid;
varying float vf; varying float vk; varying float ink; varying vec2 vuv; varying vec2 q; varying vec4 vhow; varying float vfog;
void main() {
  vec2 p = mix(cut.xy, cut.zw, position.xy); q = p;
  float w = box.x * at.w, h = box.y * at.w; vec3 b = at.xyz;
  vhow = how; vf = fade.x; ink = fade.y; vk = fract(at.x * 7.31 + at.w * 91.7);
  float u = cell.z > 0.5 ? 1.0 - p.x : p.x;
  vuv = vec2((cell.x + u) / grid.x, 1.0 - (cell.y + 1.0 - p.y) / grid.y);
#ifdef SHADE
  if (how.z < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float up = max(0.0, (p.y - 0.5) * h + box.z * at.w) / box.w;
  vec3 g = vec3(b.x + (p.x - 0.5) * w, 0.03 + how.w, b.z) - vec3(sunv.x, 0.0, sunv.z) / sunv.y * up;
  g.z -= min(0.0, (p.y - 0.5) * h + box.z * at.w) * 1.2;
  vec4 mv = viewMatrix * vec4(g, 1.0);
#else
  vec4 mv = viewMatrix * vec4(b, 1.0); vec2 o = vec2((p.x - 0.5) * w, (p.y - 0.5) * h + box.z * at.w);
  if (cell.w != 0.0) { float c = cos(cell.w), s = sin(cell.w), m = 0.45 * h; o.y -= m; o = vec2(c * o.x - s * o.y, s * o.x + c * o.y); o.y += m; }
  mv.xy += o;
#endif
  vfog = -mv.z; gl_Position = projectionMatrix * mv;
#ifndef SHADE
  /* everything of a figure is as far away as its feet */
  vec4 c0 = projectionMatrix * (viewMatrix * vec4(b + vec3(0.0, 0.35, 0.0), 1.0)); gl_Position.z = c0.z / c0.w * gl_Position.w;
#endif
}`,
  FS = `uniform float tame; uniform sampler2D map; uniform vec3 haze; uniform vec3 mood; uniform vec2 fog;
varying vec2 vuv; varying vec2 q; varying vec4 vhow; varying float vfog; varying float vf; varying float vk; varying float ink;
void main() {
  vec4 c = texture2D(map, vuv);
#ifdef SHADE
  gl_FragColor = vec4(0.045, 0.03, 0.03, c.a * vhow.z * vf);
#else
  if (c.a * vf < 0.12) discard;
  vec3 k = c.rgb * vhow.x; float l = dot(k, vec3(0.3, 0.55, 0.15));
  if (tame > 0.5) {
    /* the horde: torn cloth in dull colours, no two alike. The quick ones wear rust */
    float hi = max(k.r, max(k.g, k.b)) + 0.001, cloth = smoothstep(0.02, 0.16, (min(k.r, k.b) - k.g) / hi);
    vec3 plum = min(l, 0.55) * mix(vec3(1.22, 0.62, 1.12), mix(vec3(1.3, 0.62, 0.72), vec3(0.95, 0.72, 1.12), step(0.72, vk)), step(0.45, vk));
    if (ink > 0.5) plum = min(l * 1.25, 0.7) * vec3(1.9, 0.62, 0.2);
    vec3 skin = l * mix(vec3(1.0, 0.93, 0.86), vec3(1.02, 0.98, 0.74), smoothstep(0.2, 0.5, l)) * mix(1.0, 0.84, smoothstep(0.45, 0.8, l));
    k = mix(skin * 0.92, plum, cloth);
  } else if (ink > 0.5) {
    /* the other guns: what is mint becomes violet or rose */
    float mint = smoothstep(0.12, 0.34, (min(c.g, c.b) - c.r) / (max(c.g, c.b) + 0.001));
    k = mix(k, max(c.g, c.b) * vhow.x * (ink < 1.5 ? vec3(0.62, 0.42, 1.12) : vec3(1.15, 0.36, 0.52)), mint);
  }
  k = mix(k, vec3(0.72, 0.7, 0.67) * (0.34 + 1.25 * l), vhow.y) * mood;
  k *= mix(1.0, smoothstep(0.05, 0.62, q.y), vhow.w);
  gl_FragColor = vec4(mix(k, haze, smoothstep(fog.x, fog.y, vfog) * 0.8), c.a * vf);
#endif
}`;
/** Light and haze of the level, the same for all cards. */
export const mood = {
  haze: { value: new T.Vector3(0.79, 0.55, 0.33) },
  tint: { value: new T.Vector3(1, 1, 1) },
  fog: { value: new T.Vector2(42, 95) },
};
export interface Card {
  x: number;
  y?: number;
  z: number;
  /** Size, column and row in the sheet. */
  s: number;
  c: number;
  row: number;
  light?: number;
  /** 1 is pale as ash. */
  pale?: number;
  shade?: number;
  /** How dark the feet are, between the others. */
  low?: number;
  flip?: boolean;
  roll?: number;
  fade?: number;
  /** Leaves out the legs, where nobody sees them. */
  legs?: number;
  ink?: number;
}
const quad = (x0: number, y0: number, x1: number, y1: number) => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
export class Cards {
  g: any;
  m: any;
  shade: any;
  n = 0;
  private b: any[];
  private a: Float32Array[];
  private cuts: number[][];
  /** elevation: from how high the pictures were taken. */
  constructor(
    name: keyof typeof CUTS,
    private grid: [number, number],
    size: [number, number, number],
    elevation: number,
    private cap: number,
    order: number,
  ) {
    const e = (elevation * Math.PI) / 180,
      g = (this.g = quad(0, 0, 1, 1));
    this.cuts = CUTS[name];
    this.b = [4, 4, 4, 2, 4].map((n, i) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(cap * n), n);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(["at", "cell", "how", "fade", "cut"][i], a);
      return a;
    });
    this.a = this.b.map((q) => q.array);
    const uniforms = {
      map: { value: picture(name, true) },
      grid: { value: new T.Vector2(...grid) },
      box: { value: new T.Vector4(size[0], size[1], size[2] * Math.cos(e), Math.cos(e)) },
      tame: { value: name === "horde" ? 1 : 0 },
      sunv: { value: SUN },
      haze: mood.haze,
      mood: mood.tint,
      fog: mood.fog,
    };
    [this.shade, this.m] = [true, false].map((sh) => {
      const def = sh ? "#define SHADE\n" : "",
        m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            uniforms,
            vertexShader: def + VS,
            fragmentShader: def + FS,
            transparent: true,
            depthWrite: !sh,
          }),
        );
      m.frustumCulled = false;
      m.renderOrder = sh ? 2 : order;
      moving.add(m);
      return m;
    });
  }
  put(o: Card) {
    if (this.n >= this.cap) return;
    const i = this.n++,
      j = i * 4,
      [at, cell, how, fade, cut] = this.a,
      e = this.cuts[o.row * this.grid[0] + o.c],
      legs = o.legs ?? 0;
    at[j] = o.x;
    at[j + 1] = o.y ?? 0;
    at[j + 2] = o.z;
    at[j + 3] = o.s;
    cell[j] = o.c;
    cell[j + 1] = o.row;
    cell[j + 2] = o.flip ? 1 : 0;
    cell[j + 3] = o.roll ?? 0;
    how[j] = o.light ?? 1;
    how[j + 1] = o.pale ?? 0;
    how[j + 2] = o.shade ?? 0.5;
    how[j + 3] = o.low ?? 0.3;
    fade[i * 2] = o.fade ?? 1;
    fade[i * 2 + 1] = o.ink ?? 0;
    cut[j] = o.flip ? 1 - e[2] : e[0];
    cut[j + 1] = Math.max(e[1], legs);
    cut[j + 2] = o.flip ? 1 - e[0] : e[2];
    cut[j + 3] = e[3];
  }
  done() {
    this.g.instanceCount = this.n;
    this.m.visible = this.n > 0;
    this.shade.visible = this.n > 0 && quality.less < 3;
    if (this.n)
      for (const b of this.b) {
        b.clearUpdateRanges();
        b.addUpdateRange(0, this.n * b.itemSize);
        b.needsUpdate = true;
      }
    this.n = 0;
  }
}

/* ---------- light, water and dust: soft pictures in one go ---------- */
/** flat: lying along the road like the shots, else turned to the eye. white: bright in the middle. */
export class Soft {
  g: any;
  m: any;
  n = 0;
  lean = { value: 0 };
  private b: any[];
  constructor(
    map: any,
    private cap: number,
    order: number,
    { flat = false, white = false, add = true, test = false } = {},
  ) {
    const g = (this.g = quad(-0.5, -0.5, 0.5, 0.5));
    this.b = [4, 4, 1].map((n, i) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(cap * n), n);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(["at", "col", "wide"][i], a);
      return a;
    });
    this.m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { map: { value: map }, lean: this.lean },
        transparent: true,
        depthWrite: false,
        depthTest: test,
        side: 2,
        blending: add ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: `uniform float lean; attribute vec4 at; attribute vec4 col; attribute float wide; varying vec4 c; varying vec2 u;
void main() { u = position.xy + 0.5; c = col;
  ${
    flat
      ? "vec4 mv = viewMatrix * vec4(at.x + position.x * wide + position.y * at.w * lean, at.y, at.z - position.y * at.w, 1.0);"
      : "vec4 mv = viewMatrix * vec4(at.xyz, 1.0); mv.xy += position.xy * vec2(wide, at.w);"
  }
  gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D map; varying vec4 c; varying vec2 u;
void main() { vec4 t = texture2D(map, u); gl_FragColor = vec4(${white ? "mix(c.rgb, vec3(1.0), t.r * t.r * t.a)" : "c.rgb * t.rgb"}, t.a * c.a); }`,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = order;
    moving.add(this.m);
  }
  put(x: number, y: number, z: number, w: number, h: number, c: RGB, a = 1) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.b[0].array.set([x, y, z, h], i * 4);
    this.b[1].array.set([c[0], c[1], c[2], a], i * 4);
    this.b[2].array[i] = w;
  }
  done() {
    this.g.instanceCount = this.n;
    this.m.visible = this.n > 0;
    if (this.n)
      for (const b of this.b) {
        b.clearUpdateRanges();
        b.addUpdateRange(0, this.n * b.itemSize);
        b.needsUpdate = true;
      }
    this.n = 0;
  }
}
const raw = { colorSpace: T.NoColorSpace };
const dots = (w: number, h: number, f: (x: number, y: number) => [number, number]) =>
  paint(
    w,
    h,
    (g) => {
      const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const [c, a] = f(x, y);
          im.data.set([c * 255, c * 255, c * 255, a * 255], (y * w + x) * 4);
        }
      g.putImageData(im, 0, 0);
    },
    raw,
  );
/** A glowing drop with a tail. */
export const dropMap = dots(64, 256, (x, y) => {
  const v = y / 256,
    k = v < 0.2 ? Math.sqrt(1 - ((0.2 - v) / 0.2) ** 2) : 1 - (v - 0.2) / 0.8,
    d = Math.abs(x - 31.5) / 31.5,
    core = Math.max(0, 1 - d / (0.42 * k + 1e-3)),
    halo = Math.max(0, 1 - d / (Math.sqrt(k) + 1e-3)) ** 2 * k;
  return [Math.min(1, core * 1.7), Math.min(1, core * 2.2 + halo * 0.6)];
});
export const puffMap = dots(64, 64, (x, y) => {
  const d = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31.5);
  return [d ** 1.4, Math.min(1, d ** 2.2 * 1.4)];
});
/** A tongue of fire: round and broad below, torn towards the tip. */
export const flameMap = dots(64, 128, (x, y) => {
  const v = y / 127,
    w = v < 0.72 ? 0.06 + 0.94 * (v / 0.72) ** 1.25 : Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.28) ** 2)),
    c = 31.5 + Math.sin(v * 8) * 6 * (1 - v),
    d = Math.abs(x - c) / (29 * w + 0.01),
    a = Math.max(0, 1 - d * d) * Math.min(1, v * 6);
  return [Math.min(1, a * 1.25), a * 0.9];
});
export const blobMap = paint(
  64,
  64,
  (g) => {
    const a = g.createRadialGradient(28, 26, 2, 32, 32, 31);
    a.addColorStop(0, "rgba(255,255,255,1)");
    a.addColorStop(0.55, "rgba(190,225,240,.85)");
    a.addColorStop(0.85, "rgba(150,205,230,.55)");
    a.addColorStop(1, "rgba(150,205,230,0)");
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
  },
  raw,
);
export const hazeMap = paint(
  64,
  64,
  (g) => {
    const a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    a.addColorStop(0, "rgba(255,255,255,1)");
    a.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
  },
  raw,
);

/* ---------- numbers and words ---------- */
export interface Word {
  s: any;
  say: (text: string | number, fill?: string) => void;
  size: (h: number) => void;
  /** How much of its width the letters fill. */
  full: () => number;
}
const FACE = "400 68px 'Lilita One', 'Trebuchet MS', sans-serif",
  faces: (() => void)[] = [];
export const word = (w = 256, order = 30): Word => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = 96;
  const g = c.getContext("2d")!,
    t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(
    new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false, fog: false }),
  );
  s.renderOrder = order;
  s.visible = false;
  moving.add(s);
  let was = "",
    full = 1;
  faces.push(() => (was = ""));
  return {
    s,
    say: (what, fill = "#fff") => {
      const text = figures(what);
      const key = text + fill;
      if (was === key) return;
      was = key;
      g.clearRect(0, 0, w, 96);
      g.font = FACE;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      const long = g.measureText(text).width,
        k = Math.min(1, (w - 24) / long);
      full = Math.min(1, (long * k + 16) / w);
      g.save();
      g.translate(w / 2, 50);
      g.scale(k, k);
      g.lineWidth = 16;
      g.strokeStyle = "#15151a";
      g.strokeText(text, 0, 0);
      g.fillStyle = fill;
      g.fillText(text, 0, 0);
      g.restore();
      t.needsUpdate = true;
    },
    size: (h) => s.scale.set((h * w) / 96, h, 1),
    full: () => full,
  };
};
/** Our letters have arrived: write everything again. */
export const rewrite = () => faces.forEach((f) => f());
export const strip = (color: string, order: number) => {
  const q = new T.Sprite(new T.SpriteMaterial({ color, depthTest: false, toneMapped: false, fog: false }));
  q.renderOrder = order;
  q.visible = false;
  q.center.set(0, 0.5);
  moving.add(q);
  return q;
};
