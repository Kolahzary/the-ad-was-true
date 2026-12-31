// Everything you see in 3D, built from simple shapes. bake() melts a figure into at most three meshes: colour, glow and the ink line.
import { t } from "../../../shared/texts";
import { BLUE, COLORS, GREEN, NAMES, ORANGE, SHOUT, coin, icon, side, sign, tick, type World } from "./art";
import type { Age } from "./sim";
export const T = (window as any).THREE;
const INK = "#1b2340",
  GINGER = "#f0702a",
  SKIN = "#ffc793";

/* ---------- shapes ---------- */
const geos = new Map<string, any>(),
  geo = (k: string, make: () => any) => {
    if (!geos.has(k)) geos.set(k, make());
    return geos.get(k);
  };
const add = (to: any, g: any, color: string, x: number, y: number, z: number, glow: boolean) => {
  const m = new T.Mesh(g);
  m.position.set(x, y, z);
  m.userData = { color, glow };
  to.add(m);
  return m;
};
export const box = (to: any, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, glow = false) =>
  add(
    to,
    geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)),
    color,
    x,
    y,
    z,
    glow,
  );
export const ball = (to: any, r: number, color: string, x = 0, y = 0, z = 0, glow = false) =>
  add(
    to,
    geo("s" + r, () => new T.SphereGeometry(r, 14, 10)),
    color,
    x,
    y,
    z,
    glow,
  );
/** A ball squashed to the given size on each axis. */
export const egg = (to: any, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, glow = false) => {
  const m = ball(to, 0.5, color, x, y, z, glow);
  m.scale.set(w, h, d);
  return m;
};
export const rod = (to: any, r: number, h: number, color: string, x = 0, y = 0, z = 0, top = r, glow = false) =>
  add(
    to,
    geo(`c${r},${top},${h}`, () => new T.CylinderGeometry(top, r, h, 12)),
    color,
    x,
    y,
    z,
    glow,
  );
export const pill = (to: any, r: number, h: number, color: string, x = 0, y = 0, z = 0) =>
  add(
    to,
    geo(`p${r},${h}`, () => new T.CapsuleGeometry(r, h, 5, 12)),
    color,
    x,
    y,
    z,
    false,
  );
export const hoop = (
  to: any,
  r: number,
  w: number,
  color: string,
  x = 0,
  y = 0,
  z = 0,
  arc = Math.PI * 2,
  glow = false,
) =>
  add(
    to,
    geo(`t${r},${w},${arc}`, () => new T.TorusGeometry(r, w, 8, 28, arc)),
    color,
    x,
    y,
    z,
    glow,
  );

/* ---------- melting them together ---------- */
let mats: any[] | null = null;
const materials = () => {
  if (!mats) {
    const ramp = new T.DataTexture(new Uint8Array([140, 205, 255]), 3, 1, T.RedFormat);
    ramp.needsUpdate = true;
    mats = [
      new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      new T.MeshBasicMaterial({ vertexColors: true }),
      new T.MeshBasicMaterial({ color: INK, side: T.BackSide }),
    ];
  }
  return mats;
};
export const bake = (root: any, line = 0.045) => {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert(),
    sets = [0, 1, 2].map(() => ({ p: [] as number[], n: [] as number[], c: [] as number[] })),
    v = new T.Vector3(),
    nm = new T.Matrix3();
  root.traverse((m: any) => {
    if (!m.isMesh) return;
    const g = (m.geometry.userData.flat ??= m.geometry.index ? m.geometry.toNonIndexed() : m.geometry),
      M = home.clone().multiply(m.matrixWorld),
      P = g.attributes.position,
      N = g.attributes.normal,
      c = new T.Color(m.userData.color),
      into = sets[m.userData.glow ? 1 : 0];
    if (!g.boundingBox) g.computeBoundingBox();
    const s = g.boundingBox.getSize(new T.Vector3()),
      sc = new T.Vector3().setFromMatrixScale(M),
      grow = [
        1 + (2 * line) / Math.max(0.1, s.x * sc.x),
        1 + (2 * line) / Math.max(0.1, s.y * sc.y),
        1 + (2 * line) / Math.max(0.1, s.z * sc.z),
      ];
    nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      into.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      into.n.push(v.x, v.y, v.z);
      into.c.push(c.r, c.g, c.b);
      if (line && !m.userData.bare) {
        v.set(P.getX(i) * grow[0], P.getY(i) * grow[1], P.getZ(i) * grow[2]).applyMatrix4(M);
        sets[2].p.push(v.x, v.y, v.z);
      }
    }
  });
  const out = new T.Group();
  out.position.copy(root.position);
  out.rotation.copy(root.rotation);
  out.scale.copy(root.scale);
  sets.forEach((s, k) => {
    if (!s.p.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(s.p, 3));
    if (k < 2) {
      g.setAttribute("normal", new T.Float32BufferAttribute(s.n, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(s.c, 3));
    }
    out.add(new T.Mesh(g, materials()[k]));
  });
  return out;
};
const protos = new Map<string, any>();
/** A copy of a figure that is built only once. */
export const copy = (key: string, make: (g: any) => void, line?: number) => {
  if (!protos.has(key)) {
    const g = new T.Group();
    make(g);
    protos.set(key, bake(g, line));
  }
  return protos.get(key).clone();
};
const bare = (m: any) => {
  m.userData.bare = true;
  return m;
};

/* ---------- pictures ---------- */
const textures = new Map<string, any>();
export const picture = (key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => {
  if (!textures.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d")!);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(key, t);
  }
  return textures.get(key);
};
/** Pictures with words in them are painted again once our font has arrived. */
export const forgetWords = () => {
  for (const k of [...textures.keys()]) if (k.startsWith("gate")) textures.delete(k);
};
const sprites = new Map<string, any>();
export const sprite = (key: string, size: number, paint: (g: CanvasRenderingContext2D) => void) => {
  if (!sprites.has(key))
    sprites.set(
      key,
      new T.SpriteMaterial({ map: picture(key, 128, 128, paint), fog: false, transparent: true, alphaTest: 0.05 }),
    );
  const s = new T.Sprite(sprites.get(key));
  s.scale.set(size, size, 1);
  return s;
};
export const coinSprite = (forward: boolean) => sprite("coin" + forward, 1.15, (g) => coin(g, forward, 64, 64, 62));
/** The same coin once more, only where something stands in front of it. */
export const throughSprite = (forward: boolean) => {
  const s = coinSprite(forward),
    key = "through" + forward;
  if (!sprites.has(key)) {
    const m = s.material.clone();
    m.depthFunc = T.GreaterDepth;
    m.depthWrite = false;
    m.opacity = 0.8;
    sprites.set(key, m);
  }
  s.material = sprites.get(key);
  s.renderOrder = 5;
  return s;
};
/** Lying on the road, long enough to look right from behind. */
export const signs = () =>
  [-1, 0, 1].map((way) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(1.15, 2),
      new T.MeshBasicMaterial({
        map: picture("sign" + way, 128, 128, (g) => sign(g, way, 64, 64, 62)),
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  });
export const heartSprite = () =>
  sprite("heart", 1.2, (g) => {
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(64, 112);
    g.bezierCurveTo(-8, 62, 14, 14, 44, 18);
    g.quadraticCurveTo(58, 20, 64, 36);
    g.quadraticCurveTo(70, 20, 84, 18);
    g.bezierCurveTo(114, 14, 136, 62, 64, 112);
    g.lineWidth = 14;
    g.strokeStyle = INK;
    g.stroke();
    g.fillStyle = "#ff4f68";
    g.fill();
  });
/** "Your side is over there": left when -1, right when 1. */
export const sideSprite = (to: number) => sprite("side" + to, 0.95, (g) => side(g, to, 64, 64, 62));
/** The sign over an obstacle: which age it wants. Turns green once you are that age. */
export const badge = (want: Age, ready: boolean) =>
  sprite(`badge${want}${ready}`, 1.9, (g) => {
    g.beginPath();
    g.arc(64, 64, 60, 0, 7);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.arc(64, 64, 53, 0, 7);
    g.fillStyle = ready ? GREEN : "#ffd23f";
    g.fill();
    g.beginPath();
    g.arc(64, 64, 43, 0, 7);
    g.fillStyle = "#fff8ea";
    g.fill();
    icon(g, want, 64, 64, 36);
  });

/** The curtain of a gate: how many ages it moves you, and what you would be then. */
export const curtain = (d: number, to: Age) =>
  picture(`gate${d},${to}`, 320, 360, (g) => {
    const up = d > 0,
      color = up ? BLUE : ORANGE,
      n = Math.abs(d) / 3;
    g.lineJoin = "round";
    g.textAlign = "center";
    const fade = g.createLinearGradient(0, 0, 0, 360);
    fade.addColorStop(0, color + "f2");
    fade.addColorStop(1, color + "66");
    g.fillStyle = fade;
    g.fillRect(0, 0, 320, 360);
    g.beginPath();
    g.arc(160, 226, 82, 0, 7);
    g.fillStyle = "#fff8ea";
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = COLORS[to];
    g.stroke();
    icon(g, to, 160, 226, 62);
    const text = (s: string, y: number, size: number) => {
      const font = (size: number) => (g.font = `${size}px "Luckiest Guy","Arial Black",sans-serif`);
      font(size);
      /* a longer word in another language: smaller, so that it stays on the cloth */
      const wide = g.measureText(s).width;
      if (wide > 312) font((size *= 312 / wide));
      g.strokeStyle = INK;
      g.lineWidth = size / 4.5;
      g.strokeText(s, 160, y);
      g.fillStyle = "#fff";
      g.fillText(s, 160, y);
    };
    text(t(n > 1 ? "{n} AGES" : "{n} AGE", { n: `${up ? "+" : "−"}${n}` }), 88, 74);
    text(t(SHOUT[to]), 348, NAMES[to].length > 7 ? 46 : 54);
  });
const curtains = new Map<string, any>();
export const curtainMat = (d: number, to: Age) => {
  const map = curtain(d, to),
    k = d + "," + to;
  let m = curtains.get(k);
  if (!m) curtains.set(k, (m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })));
  m.map = map;
  return m;
};
export const gate = (width: number) => {
  const g = new T.Group(),
    side = (color: string) =>
      copy(`arch${width}${color}`, (a) => {
        for (const x of [-width / 2, width / 2]) {
          rod(a, 0.13, 3.2, color, x, 1.6, 0);
          ball(a, 0.21, "#ffd23f", x, 3.3, 0);
        }
        const top = rod(a, 0.13, width, color, 0, 3.2, 0);
        top.rotation.z = Math.PI / 2;
      });
  const blue = side(BLUE),
    orange = side(ORANGE),
    cloth = new T.Mesh(
      geo("cloth" + width, () => new T.PlaneGeometry(width - 0.2, 3.1)),
      null,
    );
  cloth.position.y = 1.62;
  g.add(blue, orange, cloth);
  g.userData.show = (d: number, to: Age) => {
    blue.visible = d > 0;
    orange.visible = d < 0;
    cloth.material = curtainMat(d, to);
  };
  return g;
};

/* ---------- Og, in five ages ---------- */
export const shadow = (r: number) => {
  const m = new T.Mesh(
    geo("shade", () => new T.CircleGeometry(1, 24)),
    (shade ??= new T.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.28, depthWrite: false })),
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.setScalar(r);
  m.position.y = 0.04;
  return m;
};
let shade: any;
const face = (h: any, y: number, brow = true) => {
  for (const x of [-0.17, 0.17]) {
    bare(egg(h, 0.15, 0.21, 0.09, INK, x, y, -0.47));
    bare(ball(h, 0.035, "#ffffff", x - 0.03, y + 0.05, -0.525, true));
    if (brow) bare(box(h, 0.17, 0.05, 0.06, "#b84a14", x, y + 0.19, -0.46)).rotation.z = x * 1.2;
  }
  egg(h, 0.15, 0.13, 0.13, "#ff9f6e", 0, y - 0.09, -0.52);
  const m = bare(hoop(h, 0.11, 0.025, "#8a2f1c", 0, y - 0.19, -0.44, Math.PI));
  m.rotation.z = Math.PI;
};
export interface Hero {
  g: any;
  body: any;
  legs: any[];
  arms: any[];
  wheels: any[];
  flames: any[];
  cape: any;
  age: Age;
  shade: any;
}
export const hero = (age: Age): Hero => {
  const g = new T.Group(),
    body = new T.Group();
  g.add(body);
  const part = (key: string, to: any, x: number, y: number, z: number, make: (p: any) => void) => {
    const p = new T.Group();
    p.position.set(x, y, z);
    p.add(copy(`hero${age}${key}`, make, 0.035));
    to.add(p);
    return p;
  };
  const H: Hero = {
    g,
    body,
    legs: [],
    arms: [],
    wheels: [],
    flames: [],
    cape: null,
    age,
    shade: shadow(age === 4 ? 1 : 0.72),
  };
  g.add(H.shade);
  const leg = ["", SKIN, SKIN, "#aebbd3", "#2c3350", "#8f9ab8"][age],
    shoe = ["", SKIN, "#a05a2c", "#8493b3", "#1b2340", "#5d6788"][age],
    arm = ["", SKIN, SKIN, "#aebbd3", "#3a3f63", "#8f9ab8"][age];
  if (age !== 4)
    for (const x of [-0.2, 0.2])
      H.legs.push(
        part("leg", g, x, 0.62, 0, (p) => {
          pill(p, 0.13, 0.26, leg, 0, -0.24, 0);
          egg(p, 0.3, 0.2, 0.42, shoe, 0, -0.5, -0.07);
          if (age === 2)
            for (const y of [-0.2, -0.32]) hoop(p, 0.14, 0.025, "#a05a2c", 0, y, 0).rotation.x = Math.PI / 2;
        }),
      );
  part("body", body, 0, 0, 0, (b) => {
    if (age === 1) {
      pill(b, 0.36, 0.26, "#b5732f", 0, 0.94, 0);
      rod(b, 0.46, 0.3, "#b5732f", 0, 0.66, 0, 0.37);
      for (const [x, y, z] of [
        [0.2, 1.05, 0.3],
        [-0.2, 0.85, 0.32],
        [0.05, 0.68, 0.4],
        [-0.25, 1.1, -0.25],
        [0.2, 0.75, -0.35],
      ])
        bare(egg(b, 0.17, 0.15, 0.1, "#6b3d17", x, y, z));
      box(b, 0.16, 0.5, 0.78, "#8a5526", -0.22, 1.2, 0).rotation.z = -0.5;
    }
    if (age === 2) {
      pill(b, 0.36, 0.26, "#d9a441", 0, 0.98, 0);
      rod(b, 0.5, 0.34, "#c23b32", 0, 0.68, 0, 0.36);
      hoop(b, 0.38, 0.06, "#ffd23f", 0, 0.84, 0).rotation.x = Math.PI / 2;
      for (const x of [-0.12, 0.12]) bare(egg(b, 0.2, 0.18, 0.1, "#eebd5a", x, 1.12, -0.33));
    }
    if (age === 3) {
      pill(b, 0.38, 0.26, "#c3cee2", 0, 0.98, 0);
      rod(b, 0.46, 0.3, "#3f6fd8", 0, 0.68, 0, 0.38);
      hoop(b, 0.39, 0.05, "#ffd23f", 0, 0.86, 0).rotation.x = Math.PI / 2;
      for (const x of [-0.42, 0.42]) ball(b, 0.19, "#dfe7f5", x, 1.2, 0);
    }
    if (age === 4) {
      const t = new T.Group();
      t.position.set(0, 0.95, 0.15);
      t.rotation.x = -0.35;
      b.add(t);
      pill(t, 0.35, 0.3, "#3a3f63", 0, 0.12, 0);
      bare(egg(t, 0.4, 0.4, 0.12, "#ffd23f", 0, 0.16, 0.33));
      bare(egg(t, 0.2, 0.26, 0.1, "#e8463c", 0, 0.16, 0.38));
      for (const x of [-0.3, 0.3]) pill(b, 0.14, 0.34, "#2c3350", x, 0.72, -0.05).rotation.x = 1.1;
    }
    if (age === 5) {
      box(b, 0.78, 0.66, 0.56, "#dbe3f2", 0, 0.98, 0);
      box(b, 0.5, 0.16, 0.5, "#8f9ab8", 0, 0.6, 0);
      bare(egg(b, 0.26, 0.26, 0.1, "#39e0ff", 0, 1.02, -0.29, true));
      for (const x of [-0.2, 0.2]) {
        pill(b, 0.15, 0.36, "#7a55d6", x, 1.02, 0.4);
        rod(b, 0.14, 0.12, "#5d6788", x, 0.68, 0.4, 0.09);
      }
    }
  });
  part("head", body, 0, age === 4 ? 1.72 : 1.7, age === 4 ? -0.12 : 0, (h) => {
    if (age === 5) {
      box(h, 0.98, 0.78, 0.8, "#dbe3f2", 0, 0, 0);
      box(h, 0.78, 0.5, 0.06, "#1b2340", 0, 0, -0.4);
      for (const x of [-0.19, 0.19]) bare(egg(h, 0.17, 0.24, 0.06, "#39e0ff", x, 0.02, -0.44, true));
      bare(box(h, 0.2, 0.04, 0.04, "#39e0ff", 0, -0.16, -0.44, true));
      rod(h, 0.035, 0.3, "#5d6788", 0, 0.52, 0);
      ball(h, 0.13, GINGER, 0, 0.72, 0);
      for (const x of [-0.53, 0.53]) rod(h, 0.15, 0.12, "#7a55d6", x, 0, 0).rotation.z = Math.PI / 2;
      return;
    }
    ball(h, 0.5, SKIN);
    if (age < 3) for (const x of [-0.49, 0.49]) egg(h, 0.16, 0.22, 0.14, SKIN, x, -0.03, 0);
    if (age < 4) face(h, 0.02, age !== 3);
    if (age === 1) {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          r = 0.13 + (i % 4) * 0.1;
        ball(
          h,
          0.23 - (i % 3) * 0.02,
          i % 2 ? GINGER : "#e25f1c",
          Math.sin(a) * r,
          0.42 - r * 0.45,
          0.06 + Math.cos(a) * r,
        );
      }
      for (const [x, y] of [
        [-0.3, 0.05],
        [0.3, 0.05],
        [0, -0.02],
        [-0.18, -0.16],
        [0.18, -0.16],
      ])
        ball(h, 0.2, GINGER, x, y, 0.36);
      for (const x of [-0.24, 0, 0.24]) ball(h, 0.15, GINGER, x, -0.4 + Math.abs(x) * 0.3, -0.3);
      const bone = pill(h, 0.055, 0.42, "#fff3d6", 0, 0.6, 0.02);
      bone.rotation.z = Math.PI / 2;
      for (const x of [-0.26, 0.26]) for (const y of [0.55, 0.66]) ball(h, 0.08, "#fff3d6", x, y, 0.02);
    }
    if (age === 2) {
      egg(h, 1.12, 0.98, 1.12, "#f2b632", 0, 0.12, 0.05);
      bare(box(h, 0.6, 0.26, 0.1, SKIN, 0, 0.02, -0.49));
      for (const x of [-0.15, 0.15]) {
        bare(egg(h, 0.13, 0.18, 0.08, INK, x, 0.02, -0.54));
        bare(ball(h, 0.03, "#ffffff", x - 0.03, 0.06, -0.58, true));
      }
      box(h, 0.09, 0.34, 0.1, "#ffd23f", 0, 0, -0.55);
      for (let i = 0; i < 9; i++) {
        const a = -0.9 + i * 0.32;
        box(
          h,
          0.16,
          0.34,
          0.24,
          i % 2 ? "#e8463c" : "#cf3328",
          0,
          0.12 + Math.cos(a) * 0.68,
          0.05 + Math.sin(a) * 0.68,
        ).rotation.x = a;
      }
      hoop(h, 0.54, 0.05, "#ffd23f", 0, -0.02, 0.05).rotation.x = Math.PI / 2;
    }
    if (age === 3) {
      egg(h, 1.14, 1.14, 1.14, "#c3cee2", 0, 0.03, 0.03);
      box(h, 0.74, 0.13, 0.12, INK, 0, 0.06, -0.52);
      box(h, 0.1, 0.62, 0.1, "#ffd23f", 0, -0.1, -0.57);
      hoop(h, 0.57, 0.05, "#ffd23f", 0, 0.16, 0.03).rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++)
        ball(h, 0.19 - i * 0.015, i % 2 ? "#3f6fd8" : "#5b8bf0", 0, 0.68 - i * i * 0.03, 0.08 + i * 0.17);
    }
    if (age === 4) {
      egg(h, 1.16, 1.12, 1.16, "#2fc07a", 0, 0.06, 0.02);
      box(h, 0.17, 0.12, 1.1, "#fff8ea", 0, 0.57, 0.02);
      box(h, 0.84, 0.34, 0.2, "#27304f", 0, 0.02, -0.5);
      bare(box(h, 0.26, 0.07, 0.05, "#8fb7ff", -0.18, 0.09, -0.61, true));
      for (let i = 0; i < 4; i++) ball(h, 0.17 - i * 0.02, GINGER, 0, -0.3 - i * 0.05, 0.5 + i * 0.16);
    }
  });
  for (const x of [-0.46, 0.46]) {
    const left = x < 0;
    H.arms.push(
      part(left ? "left" : "right", body, x, 1.2, age === 4 ? -0.05 : 0, (p) => {
        if (age === 4) {
          const a = pill(p, 0.11, 0.42, arm, x * -0.1, -0.12, -0.3);
          a.rotation.x = 1.25;
          ball(p, 0.13, "#1b2340", x * -0.1, -0.22, -0.6);
          return;
        }
        pill(p, 0.115, 0.3, arm, 0, -0.22, 0);
        ball(p, 0.15, age === 3 ? "#dfe7f5" : age === 5 ? "#5d6788" : SKIN, 0, -0.48, 0);
        if (age === 1 && !left) {
          const c = new T.Group();
          c.position.set(0, -0.48, 0);
          c.rotation.x = -1.9;
          p.add(c);
          rod(c, 0.07, 0.4, "#8a5526", 0, 0.1, 0, 0.1);
          pill(c, 0.21, 0.36, "#a5682f", 0, 0.6, 0);
          for (let i = 0; i < 5; i++)
            ball(c, 0.06, "#fff3d6", Math.sin(i * 2.5) * 0.21, 0.45 + i * 0.09, Math.cos(i * 2.5) * 0.21);
        }
        if (age === 2 && !left) {
          const c = new T.Group();
          c.position.set(0, -0.48, 0);
          c.rotation.x = -1.7;
          p.add(c);
          rod(c, 0.05, 0.24, "#8a5526");
          box(c, 0.36, 0.08, 0.12, "#ffd23f", 0, 0.14, 0);
          box(c, 0.15, 0.8, 0.05, "#e9f0fb", 0, 0.56, 0);
        }
        if (age === 2 && left) {
          const s = rod(p, 0.36, 0.1, "#c23b32", -0.17, -0.38, 0);
          s.rotation.z = Math.PI / 2;
          ball(p, 0.12, "#ffd23f", -0.24, -0.38, 0);
        }
        if (age === 3 && left) {
          box(p, 0.12, 0.72, 0.66, "#fff8ea", -0.17, -0.3, -0.05);
          const tip = box(p, 0.115, 0.47, 0.47, "#fff8ea", -0.17, -0.66, -0.05);
          tip.rotation.x = Math.PI / 4;
          bare(box(p, 0.14, 0.86, 0.14, "#3f6fd8", -0.18, -0.4, -0.05));
          bare(box(p, 0.14, 0.14, 0.6, "#3f6fd8", -0.18, -0.26, -0.05));
        }
        if (age === 3 && !left) {
          const c = new T.Group();
          c.position.set(0, -0.48, 0);
          c.rotation.x = -1.7;
          p.add(c);
          rod(c, 0.05, 0.24, "#3f6fd8");
          box(c, 0.4, 0.08, 0.12, "#ffd23f", 0, 0.14, 0);
          box(c, 0.13, 1, 0.05, "#e9f0fb", 0, 0.66, 0);
        }
      }),
    );
  }
  if (age === 2 || age === 3)
    H.cape = part("cape", body, 0, 1.28, 0.34, (c) => {
      const m = box(c, 0.78, 0.86, 0.06, age === 2 ? "#e8463c" : "#3f6fd8", 0, -0.42, 0.02);
      void m;
      box(c, 0.8, 0.09, 0.08, "#ffd23f", 0, -0.84, 0.02);
    });
  if (age === 4) {
    part("bike", body, 0, 0, 0, (b) => {
      egg(b, 0.5, 0.42, 0.9, "#e8463c", 0, 0.74, -0.35);
      box(b, 0.36, 0.14, 0.7, "#27304f", 0, 0.8, 0.35);
      box(b, 0.3, 0.3, 0.7, "#8493b3", 0, 0.46, 0);
      rod(b, 0.05, 0.86, "#27304f", 0, 1.05, -0.66).rotation.z = Math.PI / 2;
      ball(b, 0.17, "#ffe58a", 0, 0.86, -0.86, true);
      for (const x of [-0.24, 0.24]) {
        rod(b, 0.08, 0.8, "#cfd6e6", x, 0.42, 0.55).rotation.x = Math.PI / 2;
        rod(b, 0.05, 0.62, "#8493b3", x * 0.8, 0.66, -0.76).rotation.x = -0.4;
      }
    });
    for (const z of [-0.88, 0.8])
      H.wheels.push(
        part("wheel", body, 0, 0.4, z, (w) => {
          rod(w, 0.42, 0.26, "#27304f").rotation.z = Math.PI / 2;
          rod(w, 0.22, 0.28, "#cfd6e6").rotation.z = Math.PI / 2;
          box(w, 0.3, 0.6, 0.08, "#8493b3");
        }),
      );
  }
  if (age > 3)
    for (const x of age === 5 ? [-0.2, 0.2] : [-0.24, 0.24])
      H.flames.push(
        part("flame", body, x, age === 5 ? 0.62 : 0.42, age === 5 ? 0.4 : 0.98, (f) => {
          const o = bare(rod(f, 0.12, 0.42, "#ff8a1f", 0, 0, 0, 0.001, true)),
            i = bare(rod(f, 0.07, 0.26, "#ffe58a", 0, 0, 0.01, 0.001, true));
          for (const m of [o, i]) {
            m.rotation.x = age === 5 ? Math.PI : Math.PI / 2;
            if (age === 5) m.position.y = -0.18;
            else m.position.z = 0.18;
          }
        }),
      );
  return H;
};

/* ---------- animals ---------- */
export const beast = (kind: World["beast"], crown = false) =>
  copy("beast" + kind + crown, (l) => {
    const eyes = (y: number, z: number, gap = 0.24, size = 0.2, color = INK) => {
      for (const x of [-gap, gap]) {
        bare(egg(l, size, size * 1.35, 0.1, color, x, y, z));
        bare(ball(l, 0.045, "#ffffff", x - 0.04, y + 0.06, z + 0.06, true));
      }
    };
    const legs = (color: string, x0 = 0.42) => {
      for (const x of [-x0, x0])
        for (const z of [-0.75, 0.35]) {
          pill(l, 0.19, 0.3, color, x, 0.34, z);
          egg(l, 0.42, 0.24, 0.5, color, x, 0.12, z + 0.06);
        }
    };
    let top = 2.6;
    if (kind === "lion") {
      egg(l, 1.35, 1.1, 1.9, "#f2ad3d", 0, 0.95, -0.3);
      legs("#e79c2c");
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ball(l, 0.36, i % 2 ? "#a3501c" : "#8a3f12", Math.sin(a) * 0.72, 1.65 + Math.cos(a) * 0.72, 0.52);
      }
      ball(l, 0.72, "#ffc255", 0, 1.65, 0.7);
      egg(l, 0.62, 0.42, 0.4, "#ffe3ad", 0, 1.42, 1.32);
      egg(l, 0.26, 0.18, 0.16, "#5a2a12", 0, 1.56, 1.5);
      eyes(1.82, 1.32);
      for (const x of [-0.14, 0.14]) rod(l, 0.06, 0.18, "#ffffff", x, 1.2, 1.44, 0.001).rotation.x = Math.PI;
      rod(l, 0.07, 1, "#e79c2c", 0, 1.35, -1.35).rotation.x = -0.7;
      ball(l, 0.2, "#8a3f12", 0, 1.78, -1.68);
    }
    if (kind === "bear") {
      egg(l, 1.6, 1.35, 2, "#ffffff", 0, 1.05, -0.35);
      legs("#e9f1fc", 0.5);
      ball(l, 0.74, "#ffffff", 0, 1.75, 0.62);
      for (const x of [-0.5, 0.5]) {
        ball(l, 0.22, "#e9f1fc", x, 2.35, 0.5);
        bare(ball(l, 0.12, "#ffb3c4", x, 2.35, 0.66));
      }
      egg(l, 0.66, 0.46, 0.5, "#dfe9f7", 0, 1.52, 1.25);
      egg(l, 0.28, 0.2, 0.18, INK, 0, 1.68, 1.5);
      eyes(1.92, 1.26, 0.27, 0.16);
    }
    if (kind === "wolf") {
      egg(l, 1.05, 1, 1.9, "#8f95b3", 0, 1, -0.3);
      legs("#737a9b", 0.34);
      ball(l, 0.62, "#a4aac6", 0, 1.72, 0.6);
      const n = pill(l, 0.2, 0.36, "#dcdfee", 0, 1.56, 1.25);
      n.rotation.x = Math.PI / 2;
      egg(l, 0.22, 0.17, 0.17, INK, 0, 1.66, 1.62);
      for (const x of [-0.36, 0.36]) {
        rod(l, 0.2, 0.55, "#737a9b", x, 2.38, 0.55, 0.001);
        egg(l, 0.4, 0.5, 0.3, "#dcdfee", x, 1.55, 0.86);
      }
      eyes(1.9, 1.14, 0.22, 0.17, "#ffd23f");
      const t = pill(l, 0.2, 0.7, "#a4aac6", 0, 1.4, -1.4);
      t.rotation.x = -0.8;
      for (const x of [-0.1, 0.1]) rod(l, 0.05, 0.16, "#ffffff", x, 1.36, 1.42, 0.001).rotation.x = Math.PI;
    }
    if (kind === "scorpion") {
      egg(l, 1.6, 0.9, 1.7, "#c8502f", 0, 0.7, -0.1);
      egg(l, 1.15, 0.8, 0.9, "#dd6a42", 0, 0.8, 0.85);
      for (const x of [-1, 1]) {
        for (const z of [-0.6, -0.1, 0.4]) pill(l, 0.09, 0.8, "#93371d", x * 0.95, 0.42, z).rotation.z = x * 0.95;
        pill(l, 0.13, 0.5, "#c8502f", x * 0.95, 0.75, 1.05).rotation.z = x * 1.1;
        egg(l, 0.75, 0.6, 0.9, "#ee7d52", x * 1.3, 0.95, 1.4);
        rod(l, 0.15, 0.5, "#93371d", x * 1.12, 1.1, 1.95, 0.02).rotation.x = Math.PI / 2;
        rod(l, 0.15, 0.5, "#93371d", x * 1.48, 1.1, 1.95, 0.02).rotation.x = Math.PI / 2;
      }
      [
        [1, -0.85, 0.42],
        [1.6, -1.15, 0.38],
        [2.2, -1.05, 0.34],
        [2.65, -0.65, 0.3],
      ].forEach(([y, z, r]) => ball(l, r, "#dd6a42", 0, y, z));
      rod(l, 0.17, 0.6, "#ffd23f", 0, 2.75, -0.2, 0.001).rotation.x = 1.8;
      eyes(1.18, 1.18, 0.22, 0.2);
      top = 1.45;
    }
    if (kind === "dragon") {
      egg(l, 1.5, 1.6, 1.9, "#3fae60", 0, 1.15, -0.3);
      egg(l, 1, 1.25, 0.8, "#ffe7a8", 0, 1.05, 0.42);
      legs("#33934f", 0.52);
      egg(l, 1.15, 0.95, 1.1, "#4cc470", 0, 2.25, 0.5);
      egg(l, 0.85, 0.55, 0.8, "#6ad98b", 0, 2.02, 1.08);
      for (const x of [-0.17, 0.17]) bare(ball(l, 0.07, INK, x, 2.16, 1.44));
      eyes(2.48, 0.98, 0.27, 0.2);
      for (const x of [-0.34, 0.34]) rod(l, 0.13, 0.55, "#ffe7a8", x, 2.85, 0.35, 0.001).rotation.x = -0.4;
      for (const x of [-1, 1]) {
        const w = egg(l, 1.7, 1.1, 0.14, "#ff7a4d", x * 1.25, 2, -0.7);
        w.rotation.z = x * 0.5;
        w.rotation.y = x * 0.4;
      }
      for (let i = 0; i < 4; i++)
        rod(l, 0.16, 0.36, "#ff7a4d", 0, 2.75 - i * 0.42, -0.1 - i * 0.4, 0.001).rotation.x = -0.6;
      top = 2.8;
    }
    if (crown) {
      const z = kind === "scorpion" ? 0.85 : 0.55;
      rod(l, 0.36, 0.26, "#ffd23f", 0, top + 0.08, z, 0.42);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        rod(l, 0.11, 0.3, "#ffd23f", Math.sin(a) * 0.36, top + 0.32, z + Math.cos(a) * 0.36, 0.001);
      }
      ball(l, 0.08, "#ff4f68", 0, top + 0.1, z + 0.4);
    }
  });

/* ---------- obstacles ---------- */
/** bits are what flies apart when you win. half: only one side of the road, where it forks. */
export const obstacle = (want: Age, w: World, half = false) => {
  const g = new T.Group(),
    bits: any[] = [],
    [dark, light] = w.wall;
  const bit = (key: string, x: number, y: number, z: number, make: (p: any) => void) => {
    const b = copy(`bit${w.name}${key}${half}`, make);
    b.position.set(x, y, z);
    g.add(b);
    bits.push(b);
    return b;
  };
  const fixed = (key: string, make: (p: any) => void) => g.add(copy(`fix${w.name}${key}${half}`, make)),
    n = half ? 2 : 5,
    first = -(n - 1) * 0.6;
  if (want === 1) {
    if (w.name === "Desert")
      for (const x of half ? [-0.72, 0.72] : [-2.25, -0.75, 0.75, 2.25])
        for (let y = 0; y < 3; y++)
          bit("pillar" + (y % 2), x, 0.4 + y * 0.8, 0, (p) => {
            rod(p, 0.6, 0.72, y % 2 ? dark : light, 0, 0, 0, 0.55);
            hoop(p, 0.58, 0.06, dark, 0, 0.3, 0).rotation.x = Math.PI / 2;
          });
    else if (w.name === "Night")
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < n - row; i++)
          bit("crate", first + i * 1.2 + row * 0.6, 0.58 + row * 1.14, 0, (p) => {
            box(p, 1.08, 1.08, 1.08, light);
            for (const y of [-0.45, 0.45]) box(p, 1.14, 0.18, 1.14, dark, 0, y, 0);
            box(p, 0.16, 1.2, 1.12, dark).rotation.z = 0.7;
          });
    else if (w.name === "Snow")
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < n - row; i++)
          bit("ice" + ((i + row) % 2), first + i * 1.2 + row * 0.6, 0.58 + row * 1.14, 0, (p) => {
            box(p, 1.12, 1.12, 1, (i + row) % 2 ? dark : light);
            bare(box(p, 0.16, 0.6, 0.05, "#ffffff", -0.3, 0.12, 0.5, true));
          });
    else
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < n - (row % 2); i++)
          bit("rock" + ((i + row) % 3), first + i * 1.2 + (row % 2) * 0.6, 0.5 + row * 0.78, 0, (p) => {
            egg(p, 1.35, 1.12, 1.2, (i + row) % 2 ? dark : light);
            bare(egg(p, 0.5, 0.3, 0.2, (i + row) % 2 ? light : dark, -0.2, 0.25, 0.48));
            if (w.name === "Volcano") bare(egg(p, 0.42, 0.12, 0.2, "#ff7a1f", 0.15, -0.1, 0.53, true));
          }).rotation.z = (i - 2) * 0.12;
  }
  if (want === 2) {
    const l = new T.Group();
    l.add(beast(w.beast));
    l.scale.setScalar(half ? 0.95 : 1.15);
    g.add(l, shadow(half ? 1.3 : 1.6));
    bits.push(l);
  }
  if (want === 3) {
    for (const x of half ? [-1.05, 1.05] : [-2.7, 2.7]) {
      const a = copy("archer" + w.name, (p) => {
        pill(p, 0.36, 0.4, w.name === "Snow" ? "#3f6fd8" : w.name === "Volcano" ? "#8e2b2b" : "#4f7a45", 0, 0.6, 0);
        ball(p, 0.36, SKIN, 0, 1.4, 0);
        egg(p, 0.85, 0.5, 0.85, w.name === "Snow" ? "#ff5a66" : "#6b4a2a", 0, 1.62, -0.03);
        for (const e of [-0.12, 0.12]) bare(egg(p, 0.09, 0.14, 0.06, INK, e, 1.4, 0.34));
        if (w.shot !== "snowball" && w.shot !== "fireball")
          hoop(p, 0.5, 0.05, "#7a4a22", 0.1, 0.85, 0.45, Math.PI).rotation.z = -Math.PI / 2;
      });
      a.position.set(x, 0, -1.2);
      g.add(a);
    }
    for (let i = 0; i < (half ? 6 : 11); i++) {
      const b = bit(
        "shot",
        (-2.3 + ((i * 37) % 46) / 10) * (half ? 0.5 : 1),
        1.7 + (i % 4) * 0.55,
        (i % 3) * 0.8,
        (p) => {
          if (w.shot === "snowball") ball(p, 0.28, "#ffffff");
          else if (w.shot === "fireball") {
            ball(p, 0.28, "#ffd23f", 0, 0, 0, true);
            bare(ball(p, 0.2, "#ff7a1f", 0, 0.24, -0.16, true));
            bare(ball(p, 0.13, "#ff3a14", 0, 0.44, -0.3, true));
          } else {
            const long = w.shot === "spear" ? 1.7 : 1.1;
            rod(p, 0.05, long, "#8a5526");
            rod(p, 0.14, 0.36, "#e9f0fb", 0, -long / 2 - 0.12, 0, 0.001).rotation.x = Math.PI;
            for (const r of [0, Math.PI / 2]) box(p, 0.3, 0.26, 0.03, "#ff5a66", 0, long / 2 - 0.1, 0).rotation.y = r;
            if (w.shot === "fire arrow") bare(ball(p, 0.2, "#ff8a1f", 0, -long / 2, 0, true));
          }
        },
      );
      if (w.shot !== "snowball") b.rotation.x = -0.9;
    }
  }
  if (want === 4)
    fixed("pit", (p) => {
      const wide = half ? 3.05 : 6.5;
      bare(box(p, wide, 0.05, 4.4, w.pit, 0, 0.04, -1.2, true));
      bare(box(p, wide, 0.055, 0.5, w.edge, 0, 0.045, 0.85, true));
      for (let i = 0; i < (half ? 5 : 9); i++)
        bare(
          egg(
            p,
            0.9 - (i % 3) * 0.2,
            0.04,
            0.16,
            { Meadow: "#a8dcff", Desert: "#8a5f22", Snow: "#3f86b8", Night: "#4b4680", Volcano: "#ffd23f" }[w.name]!,
            (-2.6 + ((i * 29) % 53) / 10) * (half ? 0.4 : 1),
            0.08,
            -2.8 + (i % 4) * 0.95,
            true,
          ),
        );
      const ramp = box(p, half ? 2.3 : 3.4, 0.16, 1.9, "#ffb52e", 0, 0.42, 2);
      ramp.rotation.x = 0.42;
      for (const x of half ? [-0.6, 0.6] : [-1.1, 0, 1.1]) {
        const s = bare(box(p, 0.34, 0.05, 1.7, "#e8463c", x, 0.52, 2));
        s.rotation.x = 0.42;
      }
      for (const x of half ? [-1, 1] : [-1.5, 1.5]) box(p, 0.16, 0.7, 0.16, "#8a5526", x, 0.36, 1.25);
    });
  if (want === 5) {
    fixed("posts", (p) => {
      for (const x of half ? [-1.3, 1.3] : [-3, 3]) {
        rod(p, 0.42, 0.4, "#5d6788", x, 0.2, 0);
        box(p, 0.4, 3, 0.4, "#39415f", x, 1.6, 0);
        for (let i = 0; i < 4; i++) ball(p, 0.17, w.laser, x * 0.94, 0.45 + i * 0.65, 0, true);
        ball(p, 0.26, "#ff5a66", x, 3.25, 0, true);
      }
    });
    for (let i = 0; i < 4; i++)
      bit("beam", 0, 0.45 + i * 0.65, 0, (p) => {
        bare(rod(p, 0.1, half ? 2.4 : 5.7, w.laser, 0, 0, 0, 0.1, true)).rotation.z = Math.PI / 2;
        bare(rod(p, 0.04, half ? 2.42 : 5.72, "#ffffff", 0, 0, 0.08, 0.04, true)).rotation.z = Math.PI / 2;
      });
  }
  for (const b of bits) b.userData.home = { p: b.position.clone(), r: b.rotation.clone() };
  return { g, bits, want };
};

/* ---------- where the road forks ---------- */
/** A hedge down the middle of the road, with a sign at its near end. */
export const hedge = (w: World, long: number) => {
  const g = new T.Group(),
    lit = w.name === "Night" || w.name === "Volcano",
    leaf = { Meadow: "#3f9a43", Desert: "#58a863", Snow: "#ffffff", Night: "#24565a", Volcano: "#3b2a33" }[w.name],
    top = { Meadow: "#74cf5e", Desert: "#7cc67f", Snow: "#dbeaff", Night: "#2f6a68", Volcano: "#5a3b43" }[w.name];
  for (let z = 1.2; z < long; z += 2.4) {
    const p = copy("hedge" + w.name, (h) => {
      egg(h, 0.72, 1.15, 2.5, leaf, 0, 0.42, 0);
      egg(h, 0.46, 0.4, 1.3, top, 0, 0.92, 0.2);
      if (lit) ball(h, 0.13, w.name === "Night" ? "#ffe27a" : "#ff7a1f", 0, 1.16, 0.2, true);
    });
    p.position.z = -z;
    g.add(p);
  }
  g.add(
    copy("fork", (h) => {
      rod(h, 0.1, 1.2, "#8a5526", 0, 0.6, 0.35);
      for (const x of [-1, 1]) {
        box(h, 0.72, 0.5, 0.14, "#ffd23f", x * 0.36, 1.15, 0.45);
        const tip = box(h, 0.36, 0.36, 0.135, "#ffd23f", x * 0.72, 1.15, 0.45);
        tip.rotation.z = Math.PI / 4;
      }
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          const m = bare(box(h, 0.34, 0.09, 0.05, INK, x * 0.62, 1.15 + y * 0.1, 0.55));
          m.rotation.z = x * y * -0.75;
        }
    }),
  );
  return g;
};
/** The ring one jumps through into another world. */
export const ring = (sky: string[]) => {
  const g = new T.Group(),
    disc = new T.Mesh(
      geo("disc", () => new T.CircleGeometry(3.1, 40)),
      new T.MeshBasicMaterial({ color: sky[1], transparent: true, opacity: 0.38, depthWrite: false, fog: false }),
    );
  g.add(
    copy("ring", (h) => {
      hoop(h, 3.2, 0.24, "#ffd23f", 0, 0, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ball(h, 0.2, i % 3 ? "#fff8ea" : "#ff4f68", Math.sin(a) * 3.2, Math.cos(a) * 3.2, 0.2, true);
      }
    }),
    disc,
  );
  return g;
};

/* ---------- things to dodge ---------- */
export const snowball = () =>
  copy("roll", (p) => {
    ball(p, 0.95, "#ffffff");
    for (const [x, y, z] of [
      [0.5, 0.5, 0.6],
      [-0.6, 0.1, 0.65],
      [0, -0.7, 0.6],
      [0.2, 0.8, -0.4],
      [-0.5, -0.4, -0.65],
    ])
      bare(egg(p, 0.4, 0.3, 0.3, "#c9ddf5", x, y, z));
  });
export const lavaRock = () =>
  copy("lava", (p) => {
    egg(p, 1.7, 1.4, 1.6, "#4a3038");
    for (const [x, y, z] of [
      [0.3, 0.35, 0.65],
      [-0.45, 0.1, 0.65],
      [0.1, -0.2, 0.75],
      [0, 0.65, 0.3],
    ])
      bare(egg(p, 0.4, 0.16, 0.22, "#ff7a1f", x, y, z, true));
  });
