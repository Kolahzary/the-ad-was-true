// Figures built from simple shapes, for the games in 3D. bake() melts a figure into at most three meshes: colour, glow and the ink line.
export const T = (window as any).THREE;
export const INK = "#1b2340";

/* ---------- shapes ---------- */
const geos = new Map<string, any>();
export const geo = (k: string, make: () => any) => {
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
/** No ink line around this one. */
export const bare = (m: any) => {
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
const sprites = new Map<string, any>();
/** Paints these pictures again when they are asked for next, for example because our font has arrived. */
export const forget = (start: string) => {
  for (const all of [textures, sprites]) for (const k of [...all.keys()]) if (k.startsWith(start)) all.delete(k);
};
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

let shade: any;
/** A soft round shadow with this radius. */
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
