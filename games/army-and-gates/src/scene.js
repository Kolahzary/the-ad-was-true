// The 3D scene: how everything looks, the weather, and fewer pixels for a slow phone.
import { $, figures, t } from "../../../shared/kit";
import { TAU, hyp } from "../../../shared/maths.ts";
import { G, GUNS, RW, SHOWN } from "./rules.js";

/* ================= 3D scene ================= */
const V = {
  mode: "load",
  shake: 0,
  slow: 0,
  dead: [],
  bits: [],
  fly: [],
  obj: new Map(),
  count: 0,
  ad: null,
  tip: null,
  t: 0,
  born: [],
  kick: [],
  glow: 0,
  gunT: 0,
  spin: 0,
  run: 1,
  cx: 0,
  vis: 0,
  win: 0,
  q: { tier: 0, ms: 16, slow: 0, n: 0, skip: 0, first: 0 },
};
let T = window.THREE,
  ren,
  scene,
  cam,
  I = {},
  M = {},
  bossG,
  road,
  sea,
  sky,
  teles = [],
  isles = [];
const C = (h) => new T.Color(h),
  rgbs = {},
  rgb = (h) => rgbs[h] || (rgbs[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
/* how each gun looks. c: colour, w l: size of a shot, f: flash size, spark: what a hit throws off */
const LOOK = [
  { c: "#ff9d00", w: 0.3, l: 0.95, f: 0.75, spark: "#ffc21a" },
  { c: "#4fbf00", w: 0.24, l: 1.9, f: 0.62, spark: "#a4e62e" },
  { c: "#ff5a00", w: 0.25, l: 1.2, f: 0.8, spark: "#ff9a2e", two: 1 },
  { c: "#ff2408", w: 0.44, l: 1.15, f: 1.1, spark: "#ffb01f", smoke: 1 },
  { c: "#00b4ff", w: 0.3, l: 6, f: 0.8, spark: "#5fe6ff", ring: 1 },
];
/* the minigun's shots go from dark red to nearly white as it warms up */
const HEAT = ["#c22a12", "#e02c0c", "#ff3a08", "#ff5a08", "#ff7d10", "#ff9e1c", "#ffbe33", "#ffd95c"],
  hotC = () => HEAT[Math.min(7, (G.heat * 8) | 0)];
const HOW = { 3: "Warms up while it hits", 4: "Goes through the whole line" },
  TOLD = { 3: "Minigun: warms up while it hits", 4: "Laser: goes through the whole line" },
  told = {};
/* the weather changes every three levels */
const SKY = [
  {
    top: "#2f97ee",
    mid: "#a4e2f8",
    fog: "#c2ecf6",
    sun: [1.13, 1.07, 0.95],
    shade: [0.5, 0.56, 0.86],
    near: "#12b0cb",
    deep: "#0a86b4",
    road: "#ffffff",
    hill: "#8fcbe4",
    disc: "#fffbe0",
  },
  {
    top: "#4c86dc",
    mid: "#ffc58c",
    fog: "#ffdcae",
    sun: [1.2, 1.03, 0.8],
    shade: [0.6, 0.5, 0.76],
    near: "#2ba8b4",
    deep: "#2b7aa6",
    road: "#ffeed6",
    hill: "#e0a48c",
    disc: "#fff0b0",
  },
  {
    top: "#4338a0",
    mid: "#d58bd8",
    fog: "#dcb6ea",
    sun: [1.1, 0.98, 1.06],
    shade: [0.5, 0.48, 0.92],
    near: "#4a88cc",
    deep: "#3459a8",
    road: "#f0e2ff",
    hill: "#9d7fc8",
    disc: "#ffe3f4",
  },
];
const U = {};
/* join coloured parts into one mesh. A part: shape, colour (a ! in front makes it glow), place, size, turn, limb.
   limb [height, depth, swing]: the shader swings that part around this joint */
const mesh = (parts) => {
  const p = [],
    n = [],
    c = [],
    l = [],
    ix = [];
  for (const [
    g0,
    col,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = sx,
    sz = sx,
    rx = 0,
    ry = 0,
    rz = 0,
    limb = [0, 0, 0],
  ] of parts) {
    const g = g0.clone(),
      at = p.length / 3,
      glow = col[0] == "!";
    g.applyMatrix4(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
        new T.Vector3(sx, sy, sz),
      ),
    );
    const N = g.attributes.position.count,
      k = C(glow ? col.slice(1) : col).multiplyScalar(glow ? 3 : 1);
    p.push(...g.attributes.position.array);
    n.push(...g.attributes.normal.array);
    for (let i = 0; i < N; i++) {
      c.push(k.r, k.g, k.b);
      l.push(...limb);
    }
    if (g.index) for (const i of g.index.array) ix.push(i + at);
    else for (let i = 0; i < N; i++) ix.push(i + at);
  }
  const g = new T.BufferGeometry();
  for (const [k, a] of [
    ["position", p],
    ["normal", n],
    ["color", c],
    ["limb", l],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
  g.setIndex(ix);
  return g;
};
const canvasTex = (w, h, draw, data) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const map = new T.CanvasTexture(c);
  if (!data) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};
/* one draw call for many of the same thing; proxy is a simpler shape that throws its shadow */
const inst = (geo, mat, n, proxy) => {
  const m = new T.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.count = 0;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if (geo.attributes.limb) {
    m.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    m.a.setUsage(T.DynamicDrawUsage);
    geo.setAttribute("inst", m.a);
  }
  scene.add(m);
  if (proxy) {
    const s = (m.sh = new T.InstancedMesh(proxy, M.shade, n));
    s.instanceMatrix = m.instanceMatrix;
    proxy.setAttribute("inst", m.a);
    s.frustumCulled = false;
    s.renderOrder = -2;
    scene.add(s);
  }
  return m;
};

/* shiny toy plastic: sun, blue shade, rim light and a highlight, all in one cheap shader */
const LIMB = `
#ifdef ANIM
attribute vec3 limb;attribute vec4 inst;
vec3 swing(vec3 v){float a=limb.z*sin(inst.x)*inst.y,c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 pose(vec3 p){vec3 o=vec3(0.,limb.xy);return swing(p-o)+o;}
#endif
#ifdef GUN
attribute vec3 limb;attribute vec4 inst;uniform float uSpin,uPop;
vec3 swing(vec3 v){float a=limb.z*uSpin,c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 pose(vec3 p){vec3 o=vec3(limb.xy,0.),g=vec3(.27,.94,-.1);p=swing(p-o)+o;p=g+(p-g)*uPop;p.z+=inst.w*.16;return p;}
#endif`;
const TOYV =
  LIMB +
  `
uniform float uFlash;varying vec3 vC,vN,vW;varying vec2 vA;
void main(){vec3 p=position,n=normal;vC=color;vA=vec2(1.,uFlash);
#if defined(ANIM)||defined(GUN)
p=pose(p);n=swing(n);vA.y=inst.z;
#endif
#ifdef ANIM
vA.x=mix(.42,1.,smoothstep(-.05,.95,p.y));
#endif
vec4 w=vec4(p,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
w=modelMatrix*w;vN=mat3(modelMatrix)*n;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FOG = "gl_FragColor.rgb=mix(gl_FragColor.rgb,uFog,smoothstep(uFar.x,uFar.y,d));";
const TOYF = `uniform vec3 uDir,uSun,uShade,uFog,uRim;uniform vec2 uFar;varying vec3 vC,vN,vW;varying vec2 vA;
void main(){vec3 N=normalize(vN),E=cameraPosition-vW;float d=length(E);E/=d;float l=smoothstep(-.3,.7,dot(N,uDir));
vec3 c=vC*mix(uShade,uSun,l)*(.86+.14*N.y)*vA.x;
c+=pow(max(dot(N,normalize(uDir+E)),0.),34.)*.42*l;
c+=uRim*pow(1.-max(dot(N,E),0.),3.)*(.2+.35*l)*vA.x;
c=mix(c,vec3(1.),vA.y);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
${FOG}}`;
/* the bridge is flat, so a shadow is the same shape pressed onto it. The stencil keeps overlaps from getting darker */
const SHV =
  LIMB +
  `
uniform vec3 uDir;varying vec3 vW;
void main(){vec3 p=position;
#ifdef ANIM
p=pose(p);
#endif
vec4 w=vec4(p,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
w=modelMatrix*w;w.y=max(w.y,0.);w.xyz-=uDir*w.y/uDir.y;w.y=.02;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const SHF = `uniform vec3 uInk;uniform vec2 uFar;varying vec3 vW;void main(){if(abs(vW.x)>${(RW + 0.02).toFixed(2)})discard;gl_FragColor=vec4(uInk,.36*(1.-smoothstep(uFar.x,uFar.y,distance(vW,cameraPosition))));}`;
/* flashes, shots, smoke, rings: flat pictures, all in one draw call. Red in the picture is the white-hot middle, green the shape */
const SPV = `attribute vec4 iP,iS,iC;varying vec2 vU;varying vec4 vC;varying float vG;
void main(){float c=cos(iP.w),s=sin(iP.w),t=floor(iS.z),f=floor(iS.w);vec2 q=mat2(c,s,-s,c)*(position.xy*iS.xy);vec4 m;
if(f>.5)m=viewMatrix*vec4(iP.x+q.x,iP.y,iP.z-q.y,1.);else{m=viewMatrix*vec4(iP.xyz,1.);m.xy+=q;}
vU=(position.xy*.97+.5+vec2(mod(t,4.),1.-floor(t/4.)))/vec2(4.,2.);vC=iC;vG=fract(iS.w)*2.;gl_Position=projectionMatrix*m;}`;
const SPF = `uniform sampler2D map;varying vec2 vU;varying vec4 vC;varying float vG;void main(){vec4 t=texture2D(map,vU);float a=t.g*vC.a;gl_FragColor=vec4(mix(vC.rgb,vec3(1.),t.r)*a,a*(1.-vG));}`;
const GLV = `varying vec2 vU;varying float vD;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
/* gate glass: bright edges, a shine that slides over it, arrows up on good gates and down on bad ones */
const GLF = `uniform vec3 uC,uFog;uniform vec2 uFar;uniform float uT,uK,uS;varying vec2 vU;varying float vD;
void main(){vec2 e=min(vU,1.-vU)*vec2(3.35,2.1);float b=exp(-min(e.x,e.y)*5.);
float y=vU.y*3.-uS*uT*.9,a=abs(vU.x-.5)*2.4,k=fract(y+a*uS),ch=smoothstep(.0,.05,k)*smoothstep(.34,.28,k)*smoothstep(1.2,.7,a*1.3);
float sh=smoothstep(.06,.0,abs(fract(vU.x*.5+vU.y*.22-uT*.22)-.5)-.03);
vec3 c=mix(uC,vec3(1.),clamp(b*.55+ch*.17+sh*.3+uK*.45,0.,.9));
gl_FragColor=vec4(mix(c,uFog,smoothstep(uFar.x,uFar.y,vD)),clamp(.56+b*.4+sh*.12+uK*.3,0.,1.));}`;
const SEAV = `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const SEAF = `uniform sampler2D map;uniform vec3 uNear,uDeep,uFog;uniform vec2 uFar;uniform float uT,uGo;varying vec3 vW;
void main(){float d=distance(vW,cameraPosition);vec2 p=vec2(vW.x,vW.z-uGo);vec2 w=vec2(sin(p.y*.35+uT*.8),cos(p.x*.3+uT*.6))*.25;
float a=texture2D(map,(p+w)*.062+vec2(uT*.007,0.)).r,b=texture2D(map,(p-w)*.041+vec2(.37,uT*.008)).r;
vec3 c=mix(uNear,uDeep,clamp(b*1.25-.1+smoothstep(10.,60.,d)*.25,0.,1.));
c=mix(c,uNear*1.25+.1,smoothstep(.6,1.,a)*.42);c=mix(c,vec3(1.),smoothstep(1.6,1.8,a+b)*.7*(1.-smoothstep(30.,70.,d)));
float s=smoothstep(4.6,3.6,abs(vW.x-3.1));c*=1.-.32*s;
gl_FragColor=vec4(mix(c,uFog,smoothstep(uFar.x*.8,uFar.y,d)),1.);}`;

const rnd = (q) => () => (q = (q * 16807) % 2147483647) / 2147483647;
/* pictures for the flashes and shots, painted once */
const atlas = () =>
  canvasTex(
    512,
    256,
    (g, W, H) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      const R = rnd(77);
      const tile = (i, f) => {
        g.save();
        g.beginPath();
        g.rect((i % 4) * 128, (i >> 2) * 128, 128, 128);
        g.clip();
        g.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64);
        f();
        g.restore();
      };
      const soft = (r, col, a = 1, b = 0) => {
        const q = g.createRadialGradient(0, 0, r * b, 0, 0, r);
        q.addColorStop(0, `rgba(${col},${a})`);
        q.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = q;
        g.beginPath();
        g.arc(0, 0, r, 0, TAU);
        g.fill();
      };
      const spiky = (n, r1, r2, col, j = 0) => {
        g.fillStyle = col;
        g.beginPath();
        for (let i = 0; i < n * 2; i++) {
          const a = (i * Math.PI) / n,
            r = (i % 2 ? r2 : r1) * (1 - j * R());
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.fill();
      };
      const G = "0,255,0",
        X = "255,0,0";
      tile(0, () => {
        soft(62, G, 0.9);
        soft(26, X, 0.8);
      });
      tile(1, () => {
        g.filter = "blur(2px)";
        spiky(8, 58, 24, "#0f0", 0.18);
        spiky(8, 36, 14, "#f00", 0.15);
      });
      tile(2, () => {
        for (const [w, a] of [
          [16, 0.35],
          [9, 0.6],
          [4, 1],
        ]) {
          g.lineWidth = w;
          g.strokeStyle = `rgba(0,255,0,${a})`;
          g.beginPath();
          g.arc(0, 0, 50, 0, TAU);
          g.stroke();
        }
        g.lineWidth = 3;
        g.strokeStyle = "#f00";
        g.beginPath();
        g.arc(0, 0, 50, 0, TAU);
        g.stroke();
      });
      tile(3, () => {
        g.lineCap = "round";
        for (const [w, a] of [
          [54, 0.18],
          [38, 0.5],
          [30, 1],
        ]) {
          g.lineWidth = w;
          g.strokeStyle = `rgba(0,255,0,${a})`;
          g.beginPath();
          g.moveTo(0, -32);
          g.lineTo(0, 32);
          g.stroke();
        }
        g.lineWidth = 15;
        g.strokeStyle = "#f00";
        g.beginPath();
        g.moveTo(0, -36);
        g.lineTo(0, 28);
        g.stroke();
      });
      tile(4, () => {
        g.fillStyle = "#0f0";
        g.beginPath();
        for (const [x, y, r] of [
          [0, 2, 36],
          [-24, 8, 24],
          [24, 10, 23],
          [-10, -20, 25],
          [16, -16, 24],
        ]) {
          g.moveTo(x + r, y);
          g.arc(x, y, r, 0, TAU);
        }
        g.fill();
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "rgba(255,255,0,.45)";
        g.beginPath();
        g.arc(-9, -12, 25, 0, TAU);
        g.fill();
      });
      tile(5, () => {
        spiky(9, 60, 30, "#0f0", 0.3);
        g.fillStyle = "rgba(255,0,0,.35)";
        g.beginPath();
        g.arc(-6, -8, 16, 0, TAU);
        g.fill();
      });
      tile(6, () => {
        spiky(4, 58, 10, "#0f0");
        spiky(4, 38, 7, "#f00");
      });
      tile(7, () => {
        g.lineJoin = "round";
        for (const [w, s] of [
          [13, "rgba(0,255,0,.6)"],
          [8, "#0f0"],
          [4, "#f00"],
        ]) {
          g.lineWidth = w;
          g.strokeStyle = s;
          for (let k = 0; k < 3; k++) {
            const q = rnd(k * 31 + 5);
            g.save();
            g.rotate(k * 2.1);
            g.beginPath();
            g.moveTo(0, 0);
            for (let i = 1; i < 5; i++) g.lineTo(i * 12.5, (q() - 0.5) * 26);
            g.stroke();
            g.restore();
          }
        }
      });
    },
    1,
  );
/* cell pattern that repeats without a seam, for the water */
const cells = () => {
  const N = 192,
    K = 6,
    R = rnd(5),
    pt = [...Array(K * K)].map(() => [R(), R()]);
  return canvasTex(
    N,
    N,
    (g) => {
      const im = g.createImageData(N, N);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const u = (x / N) * K,
            v = (y / N) * K,
            cx = u | 0,
            cy = v | 0;
          let a = 9,
            b = 9;
          for (let j = -1; j < 2; j++)
            for (let i = -1; i < 2; i++) {
              const q = pt[((cx + i + K) % K) + ((cy + j + K) % K) * K],
                d = hyp(cx + i + q[0] - u, cy + j + q[1] - v);
              if (d < a) {
                b = a;
                a = d;
              } else if (d < b) b = d;
            }
          const k = (y * N + x) * 4,
            e = 255 * Math.pow(1 - Math.min(1, b - a), 3);
          im.data[k] = im.data[k + 1] = im.data[k + 2] = e;
          im.data[k + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    },
    1,
  );
};
const paintSky = (g, w, h, s) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, s.top);
  q.addColorStop(0.3, s.top);
  q.addColorStop(0.62, s.mid);
  q.addColorStop(0.8, s.fog);
  q.addColorStop(1, s.fog);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const R = rnd(21);
  const sx = w * 0.44,
    sy = h * 0.55,
    su = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.6);
  su.addColorStop(0, s.disc);
  su.addColorStop(0.12, s.disc);
  su.addColorStop(0.15, s.disc + "99");
  su.addColorStop(1, s.disc + "00");
  g.fillStyle = su;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 15; i++) {
    const x = ((i + 0.2 + R() * 0.6) * w) / 15,
      y = h * (0.43 + R() * 0.2),
      k = 0.5 + R() * 0.7;
    for (const [c, dy] of [
      [s.mid, 5],
      ["#ffffff", 0],
    ]) {
      g.fillStyle = c;
      g.globalAlpha = 0.9;
      g.beginPath();
      for (const [a, b, r] of [
        [-46, 0, 17],
        [-22, -11, 24],
        [8, -17, 29],
        [36, -6, 21],
        [58, 2, 14],
      ]) {
        g.moveTo(x + a * k + r * k, y + b * k + dy * k);
        g.arc(x + a * k, y + b * k + dy * k, r * k, 0, TAU);
      }
      g.fill();
      g.fillRect(x - 48 * k, y + dy * k, 108 * k, 15 * k);
    }
  }
  g.globalAlpha = 1;
  for (const [a, c, base] of [
    [46, s.hill, 0.5],
    [28, s.hill, 0.85],
  ]) {
    g.globalAlpha = base;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8)
      g.lineTo(x, h * 0.82 - a * 1.5 * (Math.sin(x * 0.011 + a) * 0.6 + Math.sin(x * 0.027 + a * 2) * 0.4));
    g.lineTo(w, h);
    g.fill();
  }
  g.globalAlpha = 1;
  const z = g.createLinearGradient(0, h * 0.68, 0, h * 0.81);
  z.addColorStop(0, s.fog + "00");
  z.addColorStop(1, s.fog);
  g.fillStyle = z;
  g.fillRect(0, h * 0.68, w, h);
};
const weather = (lv) => {
  const i = (((lv - 1) / 3) | 0) % SKY.length;
  if (V.sky === i) return;
  V.sky = i;
  const s = SKY[i],
    col = (u, h) => U[u].value.set(...rgb(h));
  scene.background.set(s.fog);
  scene.fog.color.set(s.fog);
  col("uFog", s.fog);
  col("uNear", s.near);
  col("uDeep", s.deep);
  U.uSun.value.set(...s.sun);
  U.uShade.value.set(...s.shade);
  const r = C(s.mid);
  U.uRim.value.set(r.r, r.g, r.b);
  road.material.color.set(s.road);
  const t = sky.material.map;
  paintSky(t.image.getContext("2d"), t.image.width, t.image.height, s);
  t.needsUpdate = true;
};

const init3 = () => {
  ren = new T.WebGLRenderer({
    canvas: $("gl"),
    antialias: true,
    powerPreference: "high-performance",
    stencil: true,
  });
  ren.setPixelRatio(Math.min(between.dots(), 2));
  scene = new T.Scene();
  scene.background = C("#c2ecf6");
  scene.fog = new T.Fog("#c2ecf6", 36, 92);
  cam = new T.PerspectiveCamera(50, 1, 0.4, 260);
  const v3 = (...a) => ({ value: new T.Vector3(...a) });
  Object.assign(U, {
    uDir: { value: new T.Vector3(-0.6, 0.95, 0.3).normalize() },
    uSun: v3(1, 1, 1),
    uShade: v3(0.5, 0.5, 0.8),
    uFog: v3(1, 1, 1),
    uRim: v3(1, 1, 1),
    uNear: v3(),
    uDeep: v3(),
    uInk: v3(0.09, 0.1, 0.33),
    uFar: { value: new T.Vector2(36, 92) },
    uT: { value: 0 },
    uGo: { value: 0 },
    uFlash: { value: 0 },
    uSpin: { value: 0 },
    uPop: { value: 1 },
  });
  const toy = (defines = {}, own = {}) =>
      new T.ShaderMaterial({
        vertexShader: TOYV,
        fragmentShader: TOYF,
        vertexColors: true,
        defines,
        uniforms: { ...U, ...own },
      }),
    shade = (defines) =>
      new T.ShaderMaterial({
        vertexShader: SHV,
        fragmentShader: SHF,
        defines,
        uniforms: U,
        transparent: true,
        depthWrite: false,
        stencilWrite: true,
        stencilFunc: T.EqualStencilFunc,
        stencilRef: 0,
        stencilZPass: T.IncrementStencilOp,
      });
  M.lam = toy();
  M.toy = toy({ ANIM: 1 });
  M.gunM = toy({ GUN: 1 });
  M.boss = toy({}, { uFlash: { value: 0 } });
  M.shade = shade({ ANIM: 1 });
  M.shadeS = shade({});
  const box = new T.BoxGeometry(1, 1, 1),
    ball = new T.SphereGeometry(1, 10, 7),
    dot = new T.SphereGeometry(1, 7, 5),
    bead = new T.SphereGeometry(1, 5, 3),
    limbG = new T.CapsuleGeometry(1, 1, 1, 6),
    big = new T.SphereGeometry(1, 20, 14),
    half = new T.SphereGeometry(1, 12, 4, 0, TAU, 0, Math.PI / 2),
    cyl = new T.CylinderGeometry(1, 1, 1, 10),
    disc = new T.CylinderGeometry(1, 1, 1, 24),
    cap = new T.CapsuleGeometry(1, 1, 2, 8),
    cone = new T.ConeGeometry(1, 1, 7),
    lump = new T.CapsuleGeometry(1, 1, 1, 5),
    PI = Math.PI,
    H = PI / 2;
  /* box with soft edges */
  const rb = (w, h, d, r = 0.05) => {
    const s = new T.Shape(),
      a = w / 2 - r,
      b = h / 2 - r;
    s.moveTo(-a, -b);
    s.lineTo(a, -b);
    s.lineTo(a, b);
    s.lineTo(-a, b);
    const g = new T.ExtrudeGeometry(s, {
      depth: d - 2 * r,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 2,
      curveSegments: 1,
    });
    g.translate(0, 0, r - d / 2);
    g.deleteAttribute("uv");
    return g;
  };
  /* our soldier, seen mostly from behind and above */
  const crest = new T.SphereGeometry(1, 6, 4, 0, TAU, 0, PI / 2),
    LEG = 0.42,
    two = (f) => [-1, 1].flatMap(f);
  const soldier = mesh([
    ...two((s) => [
      [limbG, "#1c3f96", s * 0.125, 0.25, 0, 0.1, 0.11, 0.11, 0, 0, 0, [LEG, 0, s]],
      [bead, "#141f38", s * 0.125, 0.08, -0.05, 0.12, 0.09, 0.17, 0, 0, 0, [LEG, 0, s]],
    ]),
    [cap, "#2b7bff", 0, 0.6, 0, 0.25, 0.16, 0.2],
    [cyl, "#14233f", 0, 0.43, 0, 0.24, 0.06, 0.2],
    [limbG, "#ffc41c", 0, 0.64, 0.21, 0.18, 0.12, 0.12],
    [limbG, "#e79a00", 0, 0.73, 0.24, 0.185, 0.04, 0.115],
    [lump, "#fff2d2", 0, 0.88, 0.21, 0.07, 0.22, 0.07, 0, 0, H],
    [limbG, "#1d5fe4", 0.31, 0.76, -0.03, 0.085, 0.09, 0.085, -0.9, 0, 0.2],
    [limbG, "#1d5fe4", -0.2, 0.76, -0.2, 0.08, 0.14, 0.08, -1.2, 0, -0.95],
    [bead, "#ffcfa3", 0.3, 0.84, -0.2, 0.085],
    [bead, "#ffcfa3", 0.1, 0.88, -0.42, 0.085],
    [ball, "#ffcfa3", 0, 0.99, -0.03, 0.2],
    ...two((s) => [[box, "#14233f", s * 0.075, 1, -0.225, 0.04, 0.07, 0.03]]),
    [half, "#2468f5", 0, 1.02, 0, 0.265, 0.27, 0.275],
    [cyl, "#174fc9", 0, 1.025, -0.02, 0.3, 0.045, 0.32],
    [crest, "#ffffff", 0, 1.02, 0, 0.06, 0.292, 0.292],
  ]);
  const soldierS = mesh([
    ...two((s) => [[box, "#000000", s * 0.125, 0.2, 0, 0.2, 0.42, 0.22, 0, 0, 0, [LEG, 0, s]]]),
    [lump, "#000000", 0, 0.6, 0.04, 0.25, 0.18, 0.24],
    [dot, "#000000", 0, 1.04, 0, 0.27],
    [box, "#000000", 0.27, 0.94, -0.45, 0.13, 0.16, 1.05],
  ]);
  /* imps run at the camera, arms in the air */
  const spike = new T.ConeGeometry(1, 1, 5, 1, true),
    IL = 0.34,
    imp = (b, d, l, extra = []) =>
      mesh([
        ...two((s) => [
          [limbG, d, s * 0.14, 0.2, 0, 0.09, 0.08, 0.1, 0, 0, 0, [IL, 0, s * 0.9]],
          [bead, d, s * 0.14, 0.07, 0.06, 0.12, 0.08, 0.17, 0, 0, 0, [IL, 0, s * 0.9]],
          [limbG, b, s * 0.36, 0.74, 0.06, 0.08, 0.14, 0.08, -0.3, 0, -s * 0.55, [0.6, 0, -s * 0.8]],
          [bead, l, s * 0.47, 0.97, 0.12, 0.1, 0.1, 0.1, 0, 0, 0, [0.6, 0, -s * 0.8]],
          [spike, "#fff0cf", s * 0.2, 1.2, 0.02, 0.085, 0.28, 0.085, 0, 0, -s * 0.38],
          [dot, "#ffffff", s * 0.125, 0.98, 0.23, 0.105, 0.12, 0.09],
          [bead, "#1b0705", s * 0.105, 0.965, 0.305, 0.05, 0.06, 0.035],
          [box, d, s * 0.13, 1.09, 0.27, 0.19, 0.05, 0.08, 0, 0, s * 0.42],
        ]),
        [ball, b, 0, 0.48, 0, 0.29, 0.31, 0.25],
        [dot, l, 0, 0.44, 0.09, 0.2, 0.22, 0.185],
        [ball, b, 0, 0.93, 0.02, 0.33, 0.28, 0.28],
        [dot, "#4a0808", 0, 0.8, 0.225, 0.17, 0.085, 0.08],
        ...two((s) => [[spike, "#ffffff", s * 0.08, 0.835, 0.295, 0.035, 0.08, 0.03, PI]]),
        [spike, d, 0, 0.4, -0.34, 0.06, 0.3, 0.06, -1.9],
        ...extra,
      ]);
  const impS = mesh([
    ...two((s) => [
      [box, "#000000", s * 0.14, 0.16, 0, 0.18, 0.34, 0.2, 0, 0, 0, [IL, 0, s * 0.9]],
      [box, "#000000", s * 0.42, 0.8, 0.08, 0.14, 0.46, 0.14, 0, 0, -s * 0.55, [0.6, 0, -s * 0.8]],
    ]),
    [lump, "#000000", 0, 0.6, 0, 0.29, 0.3, 0.25],
    [dot, "#000000", 0, 0.98, 0, 0.33],
  ]);
  const small = imp("#f5402c", "#96180f", "#ffae86"),
    brute = imp("#8d3df0", "#481291", "#e0b4ff", [
      [half, "#5d6a7e", 0, 1.02, 0, 0.35, 0.26, 0.31],
      [cone, "#e8eef6", 0, 1.36, 0, 0.08, 0.26, 0.08],
      [cyl, "#ffc41c", 0, 1.03, 0, 0.355, 0.05, 0.315],
      ...two((s) => [
        [half, "#5d6a7e", s * 0.33, 0.64, 0, 0.17, 0.16, 0.2, 0, 0, -s * 0.5],
        [cone, "#e8eef6", s * 0.43, 0.8, 0, 0.06, 0.2, 0.06, 0, 0, -s * 0.6],
      ]),
    ]);
  I.me = inst(soldier, M.toy, SHOWN + 70, soldierS);
  I.en = inst(small, M.toy, 420, impS);
  I.br = inst(brute, M.toy, 40, impS.clone());
  /* the five guns, held on the shoulder. The muzzle points to -z */
  const X = 0.27,
    Y = 0.94,
    mag = [box, "#2a3446", X, Y - 0.17, -0.32, 0.09, 0.2, 0.12, 0.2];
  M.guns = [
    [
      [rb(0.13, 0.16, 0.55, 0.03), "#39455a", X, Y, -0.28],
      [cyl, "#55647c", X, Y + 0.02, -0.8, 0.05, 0.56, 0.05, H],
      [rb(0.12, 0.17, 0.34, 0.03), "#b9682a", X, Y - 0.03, 0.12],
      [rb(0.1, 0.1, 0.3, 0.02), "#b9682a", X, Y - 0.03, -0.58],
      mag,
      [box, "#ffc41c", X, Y + 0.1, -0.3, 0.05, 0.05, 0.2],
    ],
    [
      [rb(0.13, 0.17, 0.6, 0.03), "#7ed321", X, Y, -0.28],
      [cyl, "#39455a", X, Y + 0.02, -0.86, 0.045, 0.72, 0.045, H],
      [cyl, "#7ed321", X, Y + 0.02, -1.08, 0.06, 0.2, 0.06, H],
      [rb(0.1, 0.16, 0.28, 0.02), "#4a9e12", X, Y - 0.03, 0.14],
      mag,
      [cyl, "#c6f77a", X, Y + 0.17, -0.3, 0.065, 0.34, 0.065, H],
      [dot, "!#a4ff3c", X, Y + 0.17, -0.46, 0.05],
    ],
    [
      [rb(0.3, 0.17, 0.55, 0.04), "#ff7a14", X, Y, -0.22],
      ...two((s) => [
        [cyl, "#2a3446", X + s * 0.085, Y + 0.02, -0.76, 0.055, 0.66, 0.055, H],
        [cyl, "#ffd9b0", X + s * 0.085, Y + 0.02, -1.07, 0.072, 0.1, 0.072, H],
      ]),
      [rb(0.14, 0.16, 0.28, 0.03), "#2a3446", X, Y - 0.03, 0.18],
      [box, "#ffe14a", X, Y + 0.1, -0.22, 0.22, 0.04, 0.3],
    ],
    [
      [cyl, "#e8291c", X, Y, -0.02, 0.19, 0.34, 0.19, H],
      [cyl, "#ffc41c", X, Y, -0.2, 0.2, 0.05, 0.2, H],
      [cyl, "#39455a", X, Y, 0.18, 0.13, 0.1, 0.13, H],
      ...[0, 1, 2, 3, 4, 5].map((i) => [
        cyl,
        i % 2 ? "#dfe7f1" : "#8d9aae",
        X + Math.cos((i * PI) / 3) * 0.105,
        Y + Math.sin((i * PI) / 3) * 0.105,
        -0.68,
        0.042,
        0.95,
        0.042,
        H,
        0,
        0,
        [X, Y, 1],
      ]),
      [cyl, "#39455a", X, Y, -0.62, 0.165, 0.07, 0.165, H],
      [cyl, "#39455a", X, Y, -1.05, 0.165, 0.07, 0.165, H],
      [rb(0.18, 0.24, 0.26, 0.03), "#39455a", X, Y - 0.22, 0.02],
    ],
    [
      [rb(0.2, 0.2, 0.62, 0.05), "#ffffff", X, Y, -0.16],
      ...two((s) => [
        [rb(0.06, 0.13, 0.66, 0.02), "#ffffff", X + s * 0.1, Y + 0.02, -0.72],
        [box, "!#22c8ff", X + s * 0.112, Y, -0.16, 0.02, 0.07, 0.5],
      ]),
      [cyl, "!#22c8ff", X, Y + 0.02, -0.66, 0.045, 0.72, 0.045, H],
      ...[-0.5, -0.72, -0.94].map((z) => [cyl, "#1d6fd8", X, Y + 0.02, z, 0.1, 0.05, 0.1, H]),
      [dot, "!#22c8ff", X, Y + 0.03, -1.08, 0.085],
      [rb(0.12, 0.2, 0.2, 0.03), "#1d6fd8", X, Y - 0.05, 0.22],
      [half, "!#22c8ff", X, Y + 0.09, -0.05, 0.07, 0.09, 0.12],
    ],
  ].map(mesh);
  /* the same guns, big and centred, for on top of crates */
  M.gunsBig = M.guns.map((g) => g.clone().translate(-X, -Y, 0.4).rotateY(-H));
  I.gun = inst(M.guns[0], M.gunM, SHOWN);
  I.gun.instanceMatrix = I.me.instanceMatrix;
  for (const g of M.guns) g.setAttribute("inst", I.me.a);
  I.bit = inst(mesh([[box, "#ffffff"]]), M.lam, 260);
  I.bit.setColorAt(0, C("#fff"));
  I.bit.instanceColor.setUsage(T.DynamicDrawUsage);
  /* flat pictures */
  {
    const g = new T.InstancedBufferGeometry(),
      n = 620;
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const k of ["iP", "iS", "iC"]) {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(k, a);
    }
    const m = (I.sp = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader: SPV,
        fragmentShader: SPF,
        uniforms: { map: { value: atlas() } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 5;
    m.max = n;
    m.n = 0;
    scene.add(m);
  }
  /* bridge: warm planks, 8 metres to a picture */
  const rt = canvasTex(1024, 1024, (g, w, h) => {
    const R = rnd(3),
      n = 8,
      ph = h / n;
    for (let i = 0; i < n; i++) {
      const y = i * ph,
        c = ["#ffe6b8", "#f8d9a2", "#ffebc4", "#fbdfac"][(i * 5) % 4];
      g.fillStyle = c;
      g.fillRect(0, y, w, ph);
      for (let k = 0; k < 16; k++) {
        g.strokeStyle = R() < 0.5 ? "rgba(176,122,60,.13)" : "rgba(255,246,220,.28)";
        g.lineWidth = 1.5 + R() * 3;
        const a = R() * w,
          b = y + 12 + R() * (ph - 24),
          l = 90 + R() * 300;
        g.beginPath();
        g.moveTo(a, b);
        g.quadraticCurveTo(a + l / 2, b + (R() - 0.5) * 14, a + l, b);
        g.stroke();
      }
      const j = [0.28, 0.66, 0.45, 0.8, 0.2, 0.58, 0.36, 0.72][i] * w;
      g.fillStyle = "rgba(120,76,34,.35)";
      g.fillRect(j, y, 4, ph);
      g.fillStyle = "rgba(255,250,230,.55)";
      g.fillRect(0, y + 6, w, 7);
      g.fillStyle = "rgba(150,98,48,.28)";
      g.fillRect(0, y + ph - 9, w, 9);
      g.fillStyle = "rgba(140,82,40,.6)";
      g.fillRect(0, y, w, 6);
      g.fillStyle = "rgba(140,82,40,.38)";
      for (const x of [26, w - 26, j - 18, j + 22])
        for (const q of [0.3, 0.7]) {
          g.beginPath();
          g.arc(x, y + ph * q, 4.5, 0, TAU);
          g.fill();
        }
    }
    for (let i = 0; i < 2; i++) {
      g.fillStyle = "rgba(120,76,34,.25)";
      g.fillRect(w / 2 - 15, i * 512 + 68, 34, 264);
      g.fillStyle = "#fffdf4";
      g.fillRect(w / 2 - 16, i * 512 + 64, 32, 262);
    }
    for (const [x, d] of [
      [0, 1],
      [w, -1],
    ]) {
      const q = g.createLinearGradient(x, 0, x + d * 120, 0);
      q.addColorStop(0, "rgba(84,46,40,.42)");
      q.addColorStop(1, "rgba(84,46,40,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    }
  });
  rt.wrapS = rt.wrapT = T.RepeatWrapping;
  rt.repeat.set(1, 16);
  road = new T.Mesh(new T.PlaneGeometry(RW * 2, 128).rotateX(-H), new T.MeshBasicMaterial({ map: rt }));
  road.position.z = -52;
  road.renderOrder = -3;
  scene.add(road);
  {
    const k = new T.Mesh(
      mesh(
        two((s) => [
          [box, "#b0573a", s * (RW + 0.2), -0.72, 0, 0.5, 1.2, 128],
          [box, "#7d3a2a", s * (RW + 0.2), -1.5, 0, 0.34, 0.5, 128],
        ]),
      ),
      M.lam,
    );
    k.position.z = -52;
    scene.add(k);
  }
  /* kerb, post, rope and pillar, repeated along both sides */
  const rope = (z, y, Z, Y) => [
    cyl,
    "#fff4dc",
    0,
    (y + Y) / 2,
    (z + Z) / 2,
    0.04,
    hyp(z - Z, y - Y) + 0.03,
    0.04,
    Math.atan2(Z - z, Y - y),
  ];
  const railG = mesh([
    [rb(0.36, 0.36, 1.74, 0.07), "#ff6a4d", 0, 0.05, -0.875],
    [rb(0.36, 0.36, 1.74, 0.07), "#fffaf0", 0, 0.05, 0.875],
    [cap, "#fffaf0", 0, 0.55, 0, 0.12, 0.3, 0.12],
    [cyl, "#ff6a4d", 0, 0.32, 0, 0.17, 0.1, 0.17],
    [ball, "#ffc41c", 0, 1.12, 0, 0.18],
    ...two((s) => [rope(0, 0.94, s * 0.85, 0.62), rope(s * 0.85, 0.62, s * 1.75, 0.52)]),
    [rb(0.62, 3.6, 0.7, 0.1), "#c9694a", 0, -3, 0],
    [rb(0.86, 0.5, 0.95, 0.1), "#8d4531", 0, -1.55, 0],
  ]);
  I.rail = inst(railG, M.lam, 72, 0);
  I.railS = new T.InstancedMesh(
    mesh([
      [box, "#000000", 0, 0.5, 0, 0.24, 1, 0.24],
      [dot, "#000000", 0, 1.12, 0, 0.18],
    ]),
    M.shade,
    72,
  );
  I.railS.geometry.setAttribute("inst", new T.InstancedBufferAttribute(new Float32Array(288), 4));
  /* the railing down the middle of some bridges */
  I.mid = inst(
    mesh([
      [rb(0.3, 0.26, 1.78, 0.06), "#ffc41c", 0, 0.12, 0],
      [cyl, "#fffaf0", 0, 0.5, 0, 0.09, 0.7, 0.09],
      [ball, "#ff6a4d", 0, 0.92, 0, 0.16],
      [cyl, "#fffaf0", 0, 0.62, 0, 0.06, 1.78, 0.06, H],
    ]),
    M.lam,
    40,
    0,
  );
  const midS = mesh([[box, "#000000", 0, 0.35, 0, 0.26, 0.7, 1.75]]);
  I.midS = new T.InstancedMesh(midS, M.shadeS, 40);
  I.midS.instanceMatrix = I.mid.instanceMatrix;
  I.midS.frustumCulled = false;
  I.midS.renderOrder = -2;
  I.midS.count = 0;
  scene.add(I.midS);
  I.railS.instanceMatrix = I.rail.instanceMatrix;
  I.railS.frustumCulled = false;
  I.railS.renderOrder = -2;
  scene.add(I.railS);
  /* water and sky */
  const ct = cells();
  ct.wrapS = ct.wrapT = T.RepeatWrapping;
  sea = new T.Mesh(
    new T.PlaneGeometry(320, 190).rotateX(-H),
    new T.ShaderMaterial({ vertexShader: SEAV, fragmentShader: SEAF, uniforms: { ...U, map: { value: ct } } }),
  );
  sea.position.set(0, -4.5, -80);
  scene.add(sea);
  const kt = canvasTex(2048, 512, () => {});
  kt.anisotropy = 1;
  kt.wrapS = T.RepeatWrapping;
  kt.repeat.x = -1;
  sky = new T.Mesh(
    new T.CylinderGeometry(170, 170, 84, 32, 1, true, PI - 1.3, 2.6),
    new T.MeshBasicMaterial({ map: kt, side: T.BackSide, fog: false }),
  );
  sky.position.y = 20;
  sky.renderOrder = -4;
  scene.add(sky);
  /* islands and boats */
  const palm = (x, z, s, k) => [
    ...[0, 1, 2, 3].map((i) => [
      cyl,
      i % 2 ? "#a8713d" : "#94602f",
      x + k * i * i * 0.05 * s,
      (0.3 + i * 0.58) * s,
      z,
      (0.17 - i * 0.02) * s,
      0.62 * s,
      (0.17 - i * 0.02) * s,
      0,
      0,
      -k * (i * 0.1),
    ]),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => {
      const a = i * 1.047 + x,
        q = x + k * 0.5 * s;
      return [
        [
          dot,
          i % 2 ? "#1f9e4c" : "#3fc25c",
          q + Math.cos(a) * 0.52 * s,
          2.42 * s,
          z + Math.sin(a) * 0.52 * s,
          0.56 * s,
          0.09 * s,
          0.22 * s,
          0,
          -a,
          -0.12,
        ],
        [
          dot,
          i % 2 ? "#1f9e4c" : "#3fc25c",
          q + Math.cos(a) * 1.12 * s,
          2.2 * s,
          z + Math.sin(a) * 1.12 * s,
          0.36 * s,
          0.07 * s,
          0.16 * s,
          0,
          -a,
          -0.62,
        ],
      ];
    }),
    [dot, "#8a5522", x + k * 0.5 * s + 0.12, 2.25 * s, z + 0.1, 0.13 * s],
    [dot, "#8a5522", x + k * 0.5 * s - 0.1, 2.22 * s, z + 0.14, 0.13 * s],
  ];
  const wash = (x, z) => [disc, "#e9fbff", 0, 0.02, 0, x, 0.04, z],
    sand = [
      [ball, "#f7e0a8", 0, -0.12, 0, 3.4, 0.62, 2.6],
      [ball, "#ffeec2", 0.3, -0.05, 0.5, 2.6, 0.55, 1.8],
    ];
  const isle = mesh([
    wash(3.9, 3.1),
    ...sand,
    [ball, "#4fba55", 0.1, 0.24, -0.3, 2.1, 0.66, 1.5],
    [ball, "#6fd068", -0.5, 0.42, -0.4, 1.2, 0.62, 0.9],
    ...palm(-0.6, 0.2, 1.25, 1),
    ...palm(1, -0.4, 0.95, -1),
    [dot, "#93a0b2", 2, 0.25, 0.9, 0.6, 0.5, 0.5],
    [dot, "#b2bdcb", 2.4, 0.15, 0.5, 0.4, 0.32, 0.36],
  ]);
  const hut = mesh([
    wash(3.9, 3.1),
    ...sand,
    [ball, "#4fba55", 0.2, 0.2, -0.7, 2.3, 0.6, 1.1],
    ...palm(-1.5, -0.3, 1.1, -1),
    [rb(1.5, 1, 1.2, 0.08), "#fff4dc", 0.7, 0.95, -0.1],
    [cone, "#ff6a4d", 0.7, 1.95, -0.1, 1.35, 1.1, 1.2, 0, 0.45],
    [box, "#8a5522", 0.5, 0.8, 0.52, 0.36, 0.66, 0.06],
    [box, "#2b7bff", 1.05, 1, 0.52, 0.3, 0.3, 0.06],
  ]);
  const boat = mesh([
    wash(1.2, 2.5),
    [ball, "#ff5338", 0, 0.25, 0, 0.85, 0.55, 2],
    [ball, "#ffffff", 0, 0.5, 0, 0.8, 0.36, 1.9],
    [ball, "#c98a45", 0, 0.66, 0, 0.62, 0.24, 1.6],
    [cyl, "#7a5230", 0, 2, -0.1, 0.06, 3.2, 0.06],
    [cone, "#ffffff", 0.02, 2.1, 0.72, 0.06, 2.5, 0.95],
    [cone, "#ffc41c", 0.02, 1.8, -0.8, 0.05, 1.8, 0.62],
    [box, "#ff5338", 0, 3.66, 0.2, 0.04, 0.22, 0.5],
  ]);
  const rock = mesh([
    wash(2.6, 2.2),
    [dot, "#8d9aae", 0, 0.5, 0, 1.3, 1.5, 1.1],
    [dot, "#a9b5c5", 0.9, 0.2, 0.6, 0.9, 0.8, 0.8],
    [dot, "#77859a", -1, 0.1, 0.3, 0.7, 0.7, 0.7],
    [dot, "#5cc467", -0.1, 1.75, -0.1, 0.75, 0.3, 0.6],
  ]);
  for (let i = 0; i < 16; i++) {
    const m = new T.Mesh([isle, boat, rock, hut][i % 4], M.lam);
    m.userData = {
      x: (i % 2 ? 1 : -1) * (9 + ((i * 37) % 12)),
      z: i * 8,
      s: 0.85 + ((i * 13) % 7) / 9,
      boat: i % 4 == 1,
    };
    m.position.set(m.userData.x, -4.45, 0);
    m.scale.setScalar(m.userData.s);
    m.rotation.y = i * 1.3;
    scene.add(m);
    isles.push(m);
  }
  /* boss: an oversized imp in armour, with a crown and a hammer */
  bossG = new T.Group();
  const part = (g, ...at) => {
      const m = new T.Mesh(g, M.boss),
        s = new T.Mesh(g, M.shadeS);
      s.frustumCulled = false;
      s.renderOrder = -2;
      m.add(s);
      m.position.set(...at);
      bossG.add(m);
      return m;
    },
    RED = "#d42a4e",
    LIT = "#ee4668",
    DK = "#6e1029",
    IRON = "#56637a",
    GOLD = "#ffc41c";
  part(
    mesh([
      ...two((s) => [
        [cap, DK, s * 0.42, 0.42, 0, 0.27, 0.18, 0.3],
        [ball, DK, s * 0.44, 0.17, 0.14, 0.36, 0.2, 0.5],
        ...[-0.17, 0, 0.17].map((x) => [cone, "#fff0cf", s * 0.44 + x, 0.12, 0.62, 0.07, 0.2, 0.07, H]),
      ]),
      [big, RED, 0, 1.35, 0, 1.08, 1, 0.84],
      [big, "#ffb3b4", 0, 1.22, 0.3, 0.76, 0.74, 0.62],
      [disc, IRON, 0, 0.72, 0, 0.98, 0.2, 0.8],
      [rb(0.56, 0.42, 0.16, 0.06), GOLD, 0, 0.74, 0.8],
      ...two((s) => [
        [half, IRON, s * 0.92, 1.95, 0, 0.5, 0.44, 0.52, 0, 0, -s * 0.45],
        [cone, "#e8eef6", s * 1.12, 2.4, 0.02, 0.13, 0.44, 0.13, 0, 0, -s * 0.45],
        [cone, "#e8eef6", s * 1.36, 2.16, 0.02, 0.11, 0.36, 0.11, 0, 0, -s * 0.95],
        [disc, GOLD, s * 0.9, 1.92, 0, 0.52, 0.08, 0.54, 0, 0, -s * 0.45],
      ]),
      ...two((s) => [[box, DK, s * 0.36, 1.75, 0.72, 0.2, 0.75, 0.08, -0.35, 0, s * 0.5]]),
    ]),
    0,
    0,
    0,
  );
  bossG.head = part(
    mesh([
      [big, LIT, 0, 0.3, 0.05, 0.76, 0.68, 0.68],
      [ball, "#ff8aa0", 0, 0.02, 0.36, 0.5, 0.3, 0.42],
      ...two((s) => [
        [cone, "#fff0cf", s * 0.7, 0.78, 0.05, 0.2, 0.5, 0.2, 0, 0, -s * 0.95],
        [cone, "#fff0cf", s * 0.98, 1.12, 0.05, 0.14, 0.55, 0.14, 0, 0, -s * 0.12],
        [ball, "#ffffff", s * 0.29, 0.4, 0.58, 0.23, 0.24, 0.17],
        [dot, "#1b0705", s * 0.25, 0.37, 0.73, 0.1, 0.12, 0.06],
        [dot, "#ffffff", s * 0.22, 0.42, 0.78, 0.035],
        [rb(0.5, 0.15, 0.2, 0.05), DK, s * 0.31, 0.66, 0.64, 1, 1, 1, 0, 0, s * 0.38],
        [cone, "#ffffff", s * 0.24, 0.1, 0.72, 0.085, 0.3, 0.085],
        [dot, DK, s * 0.12, 0.17, 0.76, 0.05],
      ]),
      [ball, "#4a0616", 0, -0.02, 0.6, 0.38, 0.13, 0.2],
      ...[-0.12, 0.0, 0.12].map((x) => [cone, "#ffffff", x, 0.03, 0.78, 0.045, 0.1, 0.04, PI]),
      [disc, GOLD, 0, 0.93, 0.02, 0.47, 0.2, 0.47],
      [disc, "#e79a00", 0, 0.85, 0.02, 0.49, 0.06, 0.49],
      ...[...Array(7)].flatMap((_, i) => {
        const a = (i * TAU) / 7 + H;
        return [
          [cone, GOLD, Math.cos(a) * 0.4, 1.2, 0.02 + Math.sin(a) * 0.4, 0.13, 0.42, 0.13],
          [dot, i % 2 ? "!#ff3355" : "!#3db8ff", Math.cos(a) * 0.47, 0.95, 0.02 + Math.sin(a) * 0.47, 0.07],
        ];
      }),
    ]),
    0,
    2.35,
    0.08,
  );
  const arm = [
    [cap, RED, 0, -0.5, 0.1, 0.25, 0.42, 0.25],
    [cyl, IRON, 0, -0.86, 0.13, 0.31, 0.26, 0.31],
    [cyl, GOLD, 0, -0.74, 0.13, 0.32, 0.05, 0.32],
    [ball, LIT, 0, -1.18, 0.15, 0.42],
  ];
  bossG.arms = [-1, 1].map((s) =>
    part(
      mesh([
        ...arm,
        ...(s > 0
          ? [
              [cyl, "#8a5522", 0, -1.18, 0.75, 0.1, 2.1, 0.1, H],
              [cyl, GOLD, 0, -1.18, -0.3, 0.14, 0.12, 0.14, H],
              [rb(1.25, 0.95, 0.95, 0.1), IRON, 0, -1.18, 1.8],
              [rb(1.32, 0.28, 1.02, 0.06), GOLD, 0, -1.18, 1.8],
              ...[-1, 1].flatMap((q) => [
                [disc, "#8d9aae", 0, -1.18 + q * 0.5, 1.8, 0.4, 0.1, 0.4],
                [cone, "#e8eef6", 0, -1.18 + q * 0.72, 1.8, 0.24, 0.4, 0.24, q < 0 ? PI : 0],
              ]),
            ]
          : [...[-0.2, 0, 0.2].map((x) => [cone, "#fff0cf", x, -1.5, 0.35, 0.07, 0.24, 0.07, 2.6])]),
      ]),
      s * 1.08,
      1.9,
      0,
    ),
  );
  bossG.visible = false;
  scene.add(bossG);
  const tt = canvasTex(256, 256, (g, w) => {
    g.translate(w / 2, w / 2);
    const q = g.createRadialGradient(0, 0, 40, 0, 0, 120);
    q.addColorStop(0, "rgba(255,40,20,.25)");
    q.addColorStop(1, "rgba(255,40,20,.55)");
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, 120, 0, TAU);
    g.fill();
    g.lineWidth = 11;
    g.strokeStyle = "#fff";
    g.beginPath();
    g.arc(0, 0, 118, 0, TAU);
    g.stroke();
    g.lineWidth = 9;
    g.strokeStyle = "#e81f10";
    g.setLineDash([46.3, 46.3]);
    g.beginPath();
    g.arc(0, 0, 118, 0, TAU);
    g.stroke();
  });
  for (let i = 0; i < 4; i++) {
    const m = new T.Group(),
      a = new T.Mesh(
        new T.PlaneGeometry(2.72, 2.72).rotateX(-H),
        new T.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, depthTest: false }),
      ),
      b = new T.Mesh(
        new T.CircleGeometry(1.2, 32).rotateX(-H),
        new T.MeshBasicMaterial({ color: "#ff2a14", transparent: true, opacity: 0.62, depthWrite: false }),
      );
    /* the edge shines through the squad, which mostly stands right on it */
    a.renderOrder = 3;
    b.renderOrder = 2;
    m.add(a, b);
    m.visible = false;
    m.fill = b;
    m.ring = a;
    scene.add(m);
    teles.push(m);
  }
  /* things on the road */
  M.saw = mesh([
    [disc, "#b9c5d4", 0, 0, 0, 0.84, 0.07, 0.84, H],
    [disc, "#dfe7f1", 0, 0, 0, 0.62, 0.1, 0.62, H],
    [disc, "#e8291c", 0, 0, 0, 0.27, 0.2, 0.27, H],
    [dot, "#ffc41c", 0, 0, 0.1, 0.1],
    ...[...Array(14)].map((_, i) => {
      const a = (i * TAU) / 14;
      return [cone, "#f4f8fc", Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0, 0.16, 0.36, 0.045, 0, 0, a - H - 0.45];
    }),
    ...[0, 1, 2, 3].map((i) => [
      dot,
      "#77859a",
      Math.cos(i * H + 0.4) * 0.45,
      Math.sin(i * H + 0.4) * 0.45,
      0.03,
      0.07,
      0.07,
      0.04,
    ]),
  ]);
  const st = canvasTex(512, 32, (g, w, h) => {
    g.fillStyle = "#ffc41c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1b2434";
    for (let x = -32; x < w; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 32, 0);
      g.lineTo(x + 16, 0);
      g.fill();
    }
    g.fillRect(0, 10, w, 12);
  });
  M.slot = new T.MeshBasicMaterial({ map: st });
  M.slot.keep = 1;
  M.slotG = new T.PlaneGeometry(RW * 2 - 0.3, 0.42).rotateX(-H);
  const crate = (a, b, c) =>
    mesh([
      [rb(1.7, 1.6, 1.2, 0.06), a, 0, 0.8, 0],
      ...two((s) => [
        [rb(0.24, 1.7, 0.14, 0.04), b, s * 0.76, 0.8, 0.6],
        [rb(0.24, 1.7, 0.14, 0.04), b, s * 0.76, 0.8, -0.6],
        [rb(0.14, 0.22, 1.3, 0.04), b, s * 0.82, 1.54, 0],
      ]),
      ...[0.1, 1.52].map((y) => [rb(1.74, 0.22, 0.12, 0.04), b, 0, y, 0.62]),
      ...two((s) => [0.12, 1.5].map((y) => [dot, c, s * 0.76, y, 0.7, 0.055])),
    ]);
  M.crate = crate("#d3924a", "#9a5f28", "#ffe9b8");
  M.crateG = crate("#2f6f8f", "#1d4660", "#ffc41c");
  M.crateS = mesh([[box, "#000000", 0, 0.8, 0, 1.7, 1.6, 1.2]]);
  M.crack = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: canvasTex(256, 256, (g, w) => {
      const R = rnd(12);
      g.strokeStyle = "#2a1408";
      g.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        let a = (i * TAU) / 9 + R() * 0.4,
          x = w / 2,
          y = w / 2;
        for (let k = 0; k < 6; k++) {
          g.lineWidth = 9 - k * 1.4;
          g.beginPath();
          g.moveTo(x, y);
          a += (R() - 0.5) * 1.1;
          x += Math.cos(a) * 26;
          y += Math.sin(a) * 26;
          g.lineTo(x, y);
          g.stroke();
        }
      }
    }),
  });
  M.crack.keep = 1;
  M.glass = new T.PlaneGeometry(RW - 0.3, 2.1);
  const frame = (a, b, c) =>
    mesh([
      ...two((s) => [
        [cap, a, (s * (RW - 0.25)) / 2, 1.18, 0, 0.13, 0.72, 0.13],
        [disc, b, (s * (RW - 0.25)) / 2, 0.14, 0, 0.27, 0.28, 0.27],
        [disc, b, (s * (RW - 0.25)) / 2, 2.28, 0, 0.19, 0.12, 0.19],
        [ball, c, (s * (RW - 0.25)) / 2, 2.52, 0, 0.2],
      ]),
      [cyl, a, 0, 2.26, 0, 0.085, RW - 0.3, 0.085, 0, 0, H],
      [cyl, b, 0, 0.1, 0, 0.06, RW - 0.3, 0.06, 0, 0, H],
    ]);
  M.frames = [
    frame("#ff5a45", "#a81b10", "!#ff5a30"),
    frame("#3d9bff", "#1450c8", "!#37c6ff"),
    frame("#ffc41c", "#b87400", "!#fff0a0"),
  ];
  M.gate = () =>
    new T.ShaderMaterial({
      vertexShader: GLV,
      fragmentShader: GLF,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { ...U, uC: { value: new T.Vector3() }, uK: { value: 0 }, uS: { value: 1 } },
    });
  M.men = soldier;
  /* the heavy door at the end of a bridge with a railing: two posts, a beam, and two leaves that turn around their outer edge */
  M.doorway = mesh([
    ...two((s) => [
      [rb(0.9, 4.1, 0.9, 0.1), "#c9694a", s * (RW + 0.35), 1.95, 0],
      [rb(1.15, 0.4, 1.15, 0.08), "#fffaf0", s * (RW + 0.35), 4.1, 0],
      [ball, "#ffc41c", s * (RW + 0.35), 4.6, 0, 0.34],
    ]),
  ]);
  M.leaves = [1, -1].map((s) =>
    mesh([
      ...[0, 1, 2, 3].map((i) => [
        rb(0.84, 3.3, 0.34, 0.05),
        i % 2 ? "#8d5a2c" : "#a56a36",
        s * (0.46 + i * 0.86),
        1.7,
        0,
      ]),
      ...[0.6, 2.8].map((y) => [rb(3.4, 0.34, 0.46, 0.05), "#56637a", s * 1.76, y, 0]),
      ...[0.6, 2.8].flatMap((y) => [0.5, 1.75, 3].map((x) => [dot, "#ffc41c", s * x, y, 0.25, 0.09])),
    ]),
  );
  /* one hidden copy of everything that appears later, so nothing stutters the first time */
  V.fly.length = 0;
  const warm = new T.Group();
  warm.add(new T.Mesh(M.glass, M.gate()), plate("0"), new T.Mesh(M.slotG, M.slot), new T.Mesh(M.glass, M.crack));
  warm.position.y = -60;
  scene.add(warm);
  bossG.visible = true;
  weather(1);
  addEventListener("resize", size);
  size();
  ren.compile(scene, cam);
  bossG.visible = false;
};
const size = () => {
  const w = innerWidth,
    h = innerHeight,
    a = w / h;
  ren.setSize(w, h, false);
  cam.aspect = a;
  cam.fov = (2 * Math.atan(Math.max(Math.tan(0.47), 4.35 / 13.6 / a)) * 180) / Math.PI;
  cam.updateProjectionMatrix();
};
const text = (s, col) => canvasTex(320, 160, (g, w, h) => paintText(g, w, h, s, col));
const paintText = (g, w, h, s, col = "#fff") => {
  g.clearRect(0, 0, w, h);
  let z = 108;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.direction = document.documentElement.dir || "ltr";
  g.lineJoin = "round";
  do {
    g.font = z + 'px "Bowlby One","Arial Black",sans-serif';
    z -= 6;
  } while (g.measureText(s).width > w - 34 && z > 30);
  g.lineWidth = z * 0.2 + 5;
  g.strokeStyle = "#10243f";
  g.strokeText(s, w / 2, h / 2 + 10);
  g.strokeText(s, w / 2, h / 2 + 4);
  g.fillStyle = col;
  g.fillText(s, w / 2, h / 2 + 4);
};
/* painting text is slow, so a number that races is painted ten times a second */
const retext = (m, s) => {
  if (m.s === s || V.t - (m.at || -1) < 0.1) return;
  m.s = s;
  m.at = V.t;
  const t = m.material.map;
  paintText(t.image.getContext("2d"), t.image.width, t.image.height, s);
  t.needsUpdate = true;
};
const plate = (s, w = 2.5) => {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, w / 2),
    new T.MeshBasicMaterial({ map: text(s), transparent: true, depthWrite: false }),
  );
  m.s = s;
  m.renderOrder = 3;
  return m;
};
const gateText = (g) =>
    figures(
      g.op == "x" ? "×" + g.v : g.op == "/" ? "÷" + g.v : g.op == "-" ? "-" + g.v : g.v < 0 ? "" + g.v : "+" + g.v,
    ),
  good = (g) => g.op == "x" || (g.op == "+" && g.v >= 0);
const shadeOf = (g, o) => {
  const s = new T.Mesh(g, M.shadeS);
  s.renderOrder = -2;
  s.frustumCulled = false;
  o.add(s);
};
const PICK = { 3: "#ff7d10", 4: "#00a0e8" };
const make = (e) => {
  const o = new T.Group();
  if (e.k == "gate") {
    o.pane = new T.Mesh(M.glass, M.gate());
    o.pane.position.y = 1.18;
    o.pane.renderOrder = 1;
    o.lab = plate(gateText(e), 3);
    o.lab.position.set(0, 1.22, 0.08);
    o.frame = new T.Mesh(M.frames[1], M.lam);
    shadeOf(M.frames[1], o);
    o.add(o.pane, o.lab, o.frame);
    o.position.x = (e.s * RW) / 2;
    if (e.shoot) {
      o.sub = plate(t("Shoot me!"), 3.2);
      o.sub.position.set(0, 3.2, 0.05);
      o.add(o.sub);
    }
  }
  if (e.k == "crate") {
    o.gun = e.gun && G.w < 4;
    o.add(new T.Mesh(o.gun ? M.crateG : M.crate, M.lam));
    shadeOf(M.crateS, o);
    o.crack = new T.Mesh(M.crack.g || (M.crack.g = new T.PlaneGeometry(1.4, 1.4)), M.crack.clone());
    o.crack.position.set(0, 0.8, 0.69);
    o.lab = plate(figures(Math.ceil(e.hp / (e.unit || 1))), 2);
    o.lab.position.set(0, 0.84, 0.76);
    o.add(o.crack, o.lab);
    if (o.gun) {
      o.top = new T.Mesh(M.gunsBig[1], M.lam);
      o.top.scale.setScalar(1.75);
    } else {
      o.top = new T.Group();
      for (let i = -1; i < 2; i++) {
        const m = new T.Mesh(M.men, M.lam);
        m.position.set(i * 0.5, -0.55, 0);
        m.rotation.y = Math.PI;
        m.scale.setScalar(0.9);
        o.top.add(m);
      }
    }
    o.top.position.y = 2.3;
    o.add(o.top);
    o.position.x = e.x;
  }
  if (e.k == "crowd") {
    o.lab = plate(figures(e.v), 3.4);
    o.lab.position.set(0, 2.1, 0);
    o.add(o.lab);
    o.position.x = e.x;
  }
  if (e.k == "door") {
    o.add(new T.Mesh(M.doorway, M.lam));
    shadeOf(M.doorway, o);
    o.leaves = M.leaves.map((g, i) => {
      const l = new T.Mesh(g, M.lam);
      l.position.x = (i ? 1 : -1) * (RW - 0.05);
      shadeOf(g, l);
      o.add(l);
      return l;
    });
    o.lab = plate(figures(e.need), 5.2);
    o.lab.position.set(0, 2.0, 0.4);
    o.add(o.lab);
  }
  if (e.k == "pick") {
    const c = PICK[e.kind];
    o.pane = new T.Mesh(M.glass, M.gate());
    o.pane.position.y = 1.18;
    o.pane.renderOrder = 1;
    o.pane.material.uniforms.uC.value.set(...rgb(c));
    o.frame = new T.Mesh(M.frames[2], M.lam);
    shadeOf(M.frames[2], o);
    o.top = new T.Mesh(M.gunsBig[e.kind], M.lam);
    o.top.scale.setScalar(1.9);
    o.lab = plate(t(GUNS[e.kind]), 3);
    o.lab.position.set(0, 0.62, 0.1);
    o.add(o.pane, o.frame, o.top, o.lab);
    o.position.x = (e.s * RW) / 2;
  }
  if (e.k == "saw") {
    o.b = new T.Mesh(M.saw, M.lam);
    o.b.position.y = 0.34;
    shadeOf(M.saw, o.b);
    o.s = new T.Mesh(M.slotG, M.slot);
    o.s.position.y = 0.012;
    o.s.renderOrder = -3;
    o.add(o.b);
  }
  scene.add(o);
  if (o.s) scene.add(o.s);
  V.obj.set(e.id, o);
  return o;
};
const drop = (id, o) => {
  scene.remove(o);
  if (o.s) scene.remove(o.s);
  if (o.pane) o.pane.material.dispose();
  if (o.crack) o.crack.material.dispose();
  if (o.lab)
    for (const m of [o.lab, o.sub])
      if (m) {
        m.material.map.dispose();
        m.material.dispose();
        m.geometry.dispose();
      }
  V.obj.delete(id);
};
/* Slow phone: draw fewer pixels first, then shorter shadows and fewer particles. If that does not help, the screen itself is slow, so go back */
const TIER = [
  { px: 2, far: 62, fx: 1 },
  { px: 1.5, far: 44, fx: 0.8 },
  { px: 1.15, far: 26, fx: 0.5 },
  { px: 0.85, far: 14, fx: 0.3 },
];
const tier = (i) => {
  const q = V.q;
  q.tier = i;
  q.slow = q.n = 0;
  q.skip = 40;
  ren.setPixelRatio(Math.min(between.dots(), TIER[i].px));
};
const pace = (ms) => {
  const q = V.q;
  if (q.done || ms > 250 || document.hidden) return;
  if (q.skip > 0) {
    q.skip--;
    q.ms = ms;
    return;
  }
  q.ms += (ms - q.ms) * 0.05;
  if (q.ms > 21) {
    q.slow += ms;
    q.n++;
  } else q.slow = q.n = 0;
  if (q.slow < 1300) return;
  const mean = q.slow / q.n;
  if (!q.tier) q.first = mean;
  if (q.tier < 3) tier(q.tier + 1);
  else {
    q.done = 1;
    if (mean > q.first * 0.88) tier(1);
  }
};

export {
  HOW,
  TOLD,
  I,
  LOOK,
  M,
  T,
  TIER,
  U,
  V,
  bossG,
  cam,
  drop,
  gateText,
  good,
  hotC,
  init3,
  isles,
  make,
  pace,
  ren,
  retext,
  rgb,
  road,
  scene,
  teles,
  told,
  weather,
};
