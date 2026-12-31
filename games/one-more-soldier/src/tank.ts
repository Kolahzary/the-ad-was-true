// The glass tank: water that sinks, screws that fly out, jets, bubbles, and the number on it.
import { BASE, RAD, TALL, TX, TZ } from "./places.ts";
import { HP, T, any, ground, moving, paint, rnd, rr, std, word } from "./stage.ts";

/** One clock for everything that ripples. */
export const clock = { value: 0 };
const HIGH = TALL - 0.62;
/** Where the three screws sit, around the base. */
const AT = [-0.66, 0.08, 0.78],
  /** So little water is left when each of them flies. */
  GOES = [0.7, 0.1, 0.4];
let waters: any[] = [],
  surface: any,
  floor: any,
  screws: any[] = [],
  flyers: any[] = [],
  jets: any[] = [];
const bubbles: number[][] = [];
export const count = word(256);

const GLASS = `varying vec3 n; varying vec3 v; varying vec2 u; void main() { u = uv; vec4 q = modelViewMatrix * vec4(position, 1.0); v = -q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }`;
const lathe = (p: number[][], m: any, to: any) => {
  const q = new T.Mesh(
    new T.LatheGeometry(
      p.map(([a, b]) => new T.Vector2(a, b)),
      48,
    ),
    Object.assign(m, { side: 2 }),
  );
  q.position.set(TX, 0, TZ);
  q.castShadow = q.receiveShadow = true;
  to.add(q);
  return q;
};
export const build = () => {
  const yellow = new T.MeshPhysicalMaterial({
      color: "#d98a08",
      roughness: 0.38,
      metalness: 0.25,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
    }),
    dark = std("#26282c", 0.4, 0.7),
    stripes = paint(1024, 64, (g, w, h) => {
      g.fillStyle = "#e2a012";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#1c1b1a";
      for (let i = -2; i < 34; i++) {
        g.beginPath();
        g.moveTo(i * 32, h);
        g.lineTo(i * 32 + 16, h);
        g.lineTo(i * 32 + 46, 0);
        g.lineTo(i * 32 + 30, 0);
        g.fill();
      }
    });
  /* base */
  const box = new T.Mesh(new T.BoxGeometry(3.05, 0.14, 2.7), dark);
  box.position.set(TX, 0.07, TZ + 0.1);
  box.castShadow = box.receiveShadow = true;
  ground.add(box);
  for (const x of [-1.4, 1.4]) {
    const bolt = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), std("#b9bcc0", 0.35, 0.8));
    bolt.position.set(TX + x, 0.15, TZ + 1.32);
    ground.add(bolt);
  }
  lathe(
    [
      [1.36, 0.14],
      [1.4, 0.2],
      [1.4, 0.72],
      [1.33, 0.8],
      [1.24, 0.84],
    ],
    yellow,
    ground,
  );
  lathe(
    [
      [1.3, 0.8],
      [1.3, 1.02],
      [1.24, 1.08],
      [1.1, 1.1],
    ],
    new T.MeshStandardMaterial({ map: stripes, roughness: 0.45, metalness: 0.2 }),
    ground,
  );
  lathe(
    [
      [1.43, 0.14],
      [1.47, 0.17],
      [1.47, 0.24],
      [1.41, 0.27],
    ],
    dark,
    ground,
  );
  /* the lid lies in both pictures: it throws a shadow on the land and hides the hero's head */
  const top = BASE + TALL;
  for (const to of [ground, moving]) {
    lathe(
      [
        [0, top + 0.3],
        [0.86, top + 0.3],
        [1.14, top + 0.24],
        [1.23, top + 0.16],
        [1.23, top + 0.02],
        [1.17, top - 0.05],
        [1.1, top - 0.05],
      ],
      std("#7b8087", 0.32, 0.85),
      to,
    );
    lathe(
      [
        [0, top + 0.42],
        [0.24, top + 0.42],
        [0.3, top + 0.36],
        [0.3, top + 0.3],
      ],
      yellow,
      to,
    );
  }
  /* screws */
  const head = new T.LatheGeometry(
      [
        [0, 0.13],
        [0.12, 0.12],
        [0.22, 0.07],
        [0.27, 0],
        [0.27, -0.06],
      ].map(([a, b]) => new T.Vector2(a, b)),
      24,
    ).rotateX(HP),
    copper = std("#d69a5a", 0.3, 0.75, { side: 2 }),
    steel = std("#d9dadb", 0.3, 0.75, { side: 2 }),
    slot = std("#1d1a17", 0.9);
  const screw = (m: any, size: number) => {
    const g = new T.Group();
    g.add(new T.Mesh(head, m));
    for (const [w, h] of [
      [0.3, 0.075],
      [0.075, 0.3],
    ]) {
      const b = new T.Mesh(new T.BoxGeometry(w, h, 0.05), slot);
      b.position.z = 0.105;
      g.add(b);
    }
    g.scale.setScalar(size);
    moving.add(g);
    return g;
  };
  screws = AT.map((a, i) => {
    const q = screw(i === 1 ? copper : steel, 1.2);
    q.position.set(TX + Math.sin(a) * 1.4, 0.47, TZ + Math.cos(a) * 1.4);
    q.rotation.set(0, a, 0.35);
    q.gone = false;
    return q;
  });
  flyers = [0, 1, 2, 3].map(() => {
    const q = screw(steel, 1.1),
      k = new T.Mesh(new T.CylinderGeometry(0.09, 0.07, 0.5, 12), steel);
    k.rotation.x = HP;
    k.position.z = -0.28;
    q.add(k);
    q.visible = false;
    return q;
  });
  /* water behind the hero, and a thin veil of it before */
  const water = (side: number, order: number, thick: number) => {
    const q = new T.Mesh(
      new T.CylinderGeometry(RAD - 0.05, RAD - 0.05, HIGH, 48, 1, true),
      new T.ShaderMaterial({
        side,
        transparent: true,
        depthWrite: false,
        uniforms: { t: clock, al: { value: thick } },
        vertexShader: GLASS,
        fragmentShader: `uniform float t; uniform float al; varying vec3 n; varying vec3 v; varying vec2 u;
float ca(vec2 p) { float c = 0.0; mat2 m = mat2(0.8, 0.6, -0.6, 0.8); for (int i = 0; i < 4; i++) { p = m * p * 1.35 + vec2(t * 0.2, 1.7); c += abs(sin(p.x + sin(p.y * 1.3 + t))); } return pow(1.0 - c / 4.0, 3.0) * 6.0; }
void main() { float f = 1.0 - abs(dot(normalize(n), normalize(v))); vec3 c = mix(vec3(0.04, 0.3, 0.62), vec3(0.16, 0.68, 0.92), u.y * 0.9 + 0.05);
  c += vec3(0.35, 0.75, 0.9) * ca(vec2(u.x * 34.0, u.y * 9.0)) * (0.04 + 0.22 * u.y * u.y);
  c = mix(c, vec3(0.05, 0.3, 0.62), f * 0.6); c += vec3(0.5, 0.85, 1.0) * pow(f, 5.0) * 0.55; gl_FragColor = vec4(c, al + 0.35 * f); }`,
      }),
    );
    q.position.set(TX, BASE + HIGH / 2, TZ);
    q.renderOrder = order;
    moving.add(q);
    return q;
  };
  waters = [water(T.BackSide, 4, 0.94), water(T.FrontSide, 8, 0.12)];
  floor = new T.Mesh(
    new T.CircleGeometry(RAD - 0.04, 40).rotateX(-HP),
    new T.MeshBasicMaterial({ color: "#0d4f8c", toneMapped: false }),
  );
  floor.position.set(TX, BASE + 0.07, TZ);
  surface = new T.Mesh(
    new T.CircleGeometry(RAD - 0.05, 48).rotateX(-HP),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p; void main() { p = position.xz; vec3 q = position; q.y += 0.05 * sin(q.x * 5.0 + 1.0) * cos(q.z * 4.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
      fragmentShader: `varying vec2 p; void main() { float a = sin(p.x * 7.0 + sin(p.y * 6.0) * 1.6) * sin(p.y * 9.0 + sin(p.x * 5.0 + 2.0) * 1.8); vec3 c = mix(vec3(0.1, 0.55, 0.78), vec3(0.62, 0.93, 1.0), smoothstep(0.1, 0.95, a)); c = mix(c, vec3(0.85, 0.98, 1.0), smoothstep(0.93, 1.02, length(p) / 1.07)); gl_FragColor = vec4(c, 0.88); }`,
    }),
  );
  surface.renderOrder = 9;
  surface.position.set(TX, 0, TZ);
  const glass = new T.Mesh(
    new T.CylinderGeometry(RAD, RAD, TALL, 48, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: GLASS,
      fragmentShader: `varying vec3 n; varying vec3 v; varying vec2 u; void main() { vec3 m = normalize(n); float f = 1.0 - abs(dot(m, normalize(v)));
  float s = smoothstep(0.05, 0.0, abs(m.x + 0.62)) * 0.55 + smoothstep(0.025, 0.0, abs(m.x + 0.5)) * 0.3 + smoothstep(0.09, 0.0, abs(m.x - 0.72)) * 0.22;
  float k = step(fract(u.y * 16.0), 0.09) * step(-0.8, m.x) * step(m.x, -0.8 + (mod(floor(u.y * 16.0), 4.0) < 0.5 ? 0.26 : 0.15));
  gl_FragColor = vec4(vec3(0.9, 0.97, 1.0), clamp(pow(f, 3.0) * 0.55 + s + k * 0.6, 0.0, 0.9)); }`,
    }),
  );
  glass.position.set(TX, BASE + TALL / 2, TZ);
  glass.renderOrder = 10;
  moving.add(floor, surface, glass);
  for (let i = 0; i < 34; i++) {
    const a = rnd() * 6.3,
      q = Math.sqrt(rnd()) * 0.85;
    bubbles.push([TX + Math.cos(a) * q, rnd(), TZ + Math.sin(a) * q, rr(0.05, 0.13), rr(0.12, 0.3)]);
  }
  /* water shoots out where a screw was */
  jets = AT.map((a) => {
    const x = TX + Math.sin(a) * 1.38,
      z = TZ + Math.cos(a) * 1.38,
      q = new T.Mesh(
        new T.PlaneGeometry(1, 1, 10, 24),
        new T.ShaderMaterial({
          side: 2,
          transparent: true,
          depthWrite: false,
          uniforms: { t: clock, force: { value: 1 } },
          vertexShader: `uniform float force; varying vec2 u; void main() { u = uv; float a = 1.0 - uv.y; vec2 d = vec2(${Math.sin(a).toFixed(3)}, ${Math.cos(a).toFixed(3)}); vec3 p = vec3(${x.toFixed(3)}, 0.5, ${z.toFixed(3)});
  float far = (1.1 + 0.9 * force) * a; p += vec3(d.x * far, 0.1 * sin(a * 3.1) - 0.47 * a * a, d.y * far); float w = 0.15 + 0.1 * a + 0.3 * a * a; p += vec3(d.y, 0.0, -d.x) * (uv.x - 0.5) * w * 2.0;
  p.y += (1.0 - pow(abs(uv.x - 0.5) * 2.0, 2.0)) * 0.2 * (1.0 - a * 0.7); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
          fragmentShader: `uniform float t; varying vec2 u; void main() { float a = 1.0 - u.y, x = abs(u.x - 0.5) * 2.0, q = a - t * 2.6; float s = sin(u.x * 38.0 + sin(q * 5.0) * 1.5) * 0.5 + 0.5, n = sin(q * 9.0 + u.x * 15.0) * sin(u.x * 31.0 - q * 6.0);
  vec3 c = mix(vec3(0.12, 0.6, 0.88), vec3(0.82, 0.97, 1.0), s * 0.4 + 0.12 * n + 0.4 * x * x); gl_FragColor = vec4(c, (1.0 - smoothstep(0.75, 1.0, x + 0.15 * n)) * (1.0 - smoothstep(0.72, 1.0, a + 0.16 * n)) * 0.93); }`,
        }),
      );
    q.frustumCulled = false;
    q.renderOrder = 5;
    q.visible = false;
    moving.add(q);
    return q;
  });
  count.s.position.set(TX, 1.35, TZ + 1.5);
  count.size(1);
};

interface Flyer {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  a: number;
  life: number;
}
let flying: Flyer[] = [],
  /** 0 to 1, what is seen of the water. */
  level = 0,
  pop: () => void = () => {};
export const onPop = (f: () => void) => (pop = f);
const fly = (i: number) => {
  const s = screws[i];
  s.gone = true;
  s.visible = false;
  if (flying.length > 3) flying.shift();
  flying.push({
    x: s.position.x,
    y: 0.6,
    z: s.position.z + 0.3,
    vx: Math.sin(AT[i]) * 3.4 + 1.6,
    vy: 7.5,
    vz: 5,
    a: 0,
    life: 1.6,
  });
  pop();
};
/** A new hero in fresh water. */
export const refill = () => {
  level = 0.05;
  for (const s of screws) {
    s.gone = false;
    s.visible = true;
  }
};
export const clear = () => {
  flying = [];
  refill();
};
export const open = () => screws.forEach((s, i) => s.gone || fly(i));
/** on: somebody is in it. share: how much is left. hot: it is being shot at. drop(x, y, z, from): a splash. bubble: draws one.
    Gives how full it looks. */
export const update = (
  dt: number,
  on: boolean,
  share: number,
  hot: boolean,
  drop: (x: number, z: number) => void,
  bubble: (x: number, y: number, z: number, s: number) => void,
) => {
  const t = clock.value,
    want = on ? 0.3 + 0.7 * share : 0;
  level += (want - level) * Math.min(1, dt * (on ? 3.2 : 7));
  const lv = Math.max(0.002, level),
    tall = HIGH * lv;
  for (const q of waters) {
    q.scale.y = lv;
    q.position.y = BASE + tall / 2;
    q.visible = level > 0.02;
  }
  surface.position.y = BASE + tall;
  surface.visible = level > 0.02;
  floor.material.color.set(surface.visible ? "#0d4f8c" : "#23303a");
  screws.forEach((s, i) => {
    if (on && !s.gone && level > 0.2 && share < GOES[i]) fly(i);
    if (!s.gone) s.rotation.z = 0.35 + (hot ? Math.sin(t * 50 + i) * 0.12 : 0);
    jets[i].visible = s.gone && level > 0.03;
    jets[i].material.uniforms.force.value = 0.35 + 0.65 * Math.min(1, level * 1.4);
    if (jets[i].visible && Math.random() < dt * 40)
      drop(
        s.position.x + Math.sin(AT[i]) * 1.7 + any(-0.3, 0.3),
        s.position.z + Math.cos(AT[i]) * 1.7 + any(-0.3, 0.3),
      );
  });
  if (level > 0.05)
    for (const [x, y, z, s, v] of bubbles)
      bubble(x + Math.sin(t * 3 + y * 40) * 0.05, BASE + 0.1 + ((y + t * v) % 1) * tall, z, s);
  flyers.forEach((q, i) => {
    const u = flying[i];
    q.visible = !!u;
    if (!u) return;
    u.vy -= 17 * dt;
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.z += u.vz * dt;
    if (u.y < 0.3) {
      u.y = 0.3;
      u.vy *= -0.4;
      u.vx *= 0.7;
      u.vz *= 0.6;
    }
    u.a += dt * 11 * Math.min(1, u.life);
    q.position.set(u.x, u.y, u.z);
    q.rotation.set(u.a, u.a * 0.7, 0.4);
    u.life -= dt;
  });
  flying = flying.filter((u) => u.life > 0);
  return level;
};
