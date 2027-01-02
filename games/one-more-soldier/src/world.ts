// What is seen of a run: the horde, the squad, shots, plates, and everything that flies about.
import { figures, t } from "../../../shared/texts.ts";
import * as tank from "./tank.ts";
import * as land from "./land.ts";
import { BASE, GAP, GATE, PLX, TX, TZ, WAY } from "./places.ts";
import {
  AIR,
  COLS,
  DX,
  FAST,
  REACH,
  RING,
  SHOWN,
  SZ,
  WIDE,
  WOOD,
  X0,
  aimed,
  front,
  placeOf,
  plate,
  spot,
  windAt,
  type Big,
  type Event,
  type Gun,
  type Level,
  type Man,
  type Run,
} from "./rules.ts";
import { legs } from "./finger.ts";
import {
  Cards,
  HP,
  Soft,
  T,
  any,
  blobMap,
  cam,
  dropMap,
  flameMap,
  hazeMap,
  keepLand,
  moving,
  paint,
  puffMap,
  quality,
  ren,
  std,
  strip,
  word,
  type RGB,
  type Word,
} from "./stage.ts";

const horde = new Cards("horde", [8, 6], [1.86 * (256 / 288), 1.86, 0.86], 34, 3400, 10),
  bigs = new Cards("big", [4, 2], [2, 2, 0.9], 30, 5, 11),
  bosses = new Cards("boss", [4, 3], [2.4, 2.4, 1.12], 32, 4, 11),
  drums = new Cards("drum", [4, 2], [2.3 * (320 / 368), 2.3, 0.98], 34, 5, 11),
  men = new Cards("squad", [10, 6], [2.1 * (256 / 288), 2.1, 1], 50, 140, 14),
  swimmer = new Cards("hero", [8, 5], [2.1 * (256 / 336), 2.1, 0.92], 33, 1, 6),
  guns = new Cards("gun", [1, 1], [1.3, 1.3, 0.2], 35, 4, 16),
  shots = new Soft(dropMap, 260, 20, { flat: true, white: true }),
  glow = new Soft(puffMap, 460, 21, { white: true }),
  flame = new Soft(flameMap, 260, 18, { add: false }),
  wet = new Soft(blobMap, 260, 13, { add: false, test: true }),
  dust = new Soft(hazeMap, 130, 13, { add: false }),
  /** Sand that the wind blows across the road. */
  sand = new Soft(hazeMap, 60, 19, { add: false }),
  all = [horde, bigs, bosses, drums, men, swimmer, guns],
  soft = [shots, flame, glow, wet, dust, sand];
swimmer.shade.material.visible = false;
swimmer.m.material.depthWrite = false;
const FIRE: RGB = [1, 0.5, 0.1],
  DUST: RGB = [0.72, 0.55, 0.38],
  SMOKE: RGB = [0.16, 0.13, 0.12],
  WATER: RGB = [0.55, 0.86, 0.98],
  GUNS: Record<Gun, { c: RGB; css: string; ink: number }> = {
    fast: { c: [0.08, 0.9, 0.62], css: "#7dffdc", ink: 0 },
    through: { c: [0.5, 0.32, 1], css: "#c9b4ff", ink: 1 },
    fan: { c: [1, 0.24, 0.42], css: "#ffb0c4", ink: 2 },
  },
  colour = (s: Run) => (s.gun ? GUNS[s.gun].c : FIRE);

/* ---------- plates ---------- */
const NP = 92,
  plateTilt = new T.Quaternion().setFromEuler(new T.Euler(-0.5, 0, 0)),
  one = new T.Vector3(1, 1, 1),
  matrix = new T.Matrix4(),
  at = new T.Vector3(),
  under = new T.InstancedMesh(
    new T.BufferGeometry()
      .setAttribute(
        "position",
        new T.Float32BufferAttribute([-0.8, 0, 0.1, 0.8, 0, 0.1, 0.15, 0, -0.32, -1.35, 0, -0.32], 3),
      )
      .setIndex([0, 1, 2, 0, 2, 3]),
    new T.MeshBasicMaterial({ color: "#0b0808", transparent: true, opacity: 0.42, depthWrite: false, side: 2 }),
    NP,
  ),
  plates = new Map<number, any>(),
  LOOK = {
    green: ["#8df0a8", "#27b45c", "#0c8a42", "#d9ffe2", "#0b3a20", "#b4ecc4"],
    gold: ["#fff3b0", "#f2b41e", "#b06f08", "#fffbe0", "#5a3300", "#ffe28a"],
    red: ["#ff9a86", "#d8321f", "#8c130b", "#ffe1da", "#4a0904", "#f7a596"],
  };
under.frustumCulled = false;
under.renderOrder = 1;
const face = (v: number, [light, mid, dark, edge, ink]: string[]) =>
  paint(256, 176, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, w * 0.4, h);
    a.addColorStop(0, light);
    a.addColorStop(0.45, mid);
    a.addColorStop(1, dark);
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.16)";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.62, 0);
    g.lineTo(w * 0.3, h);
    g.lineTo(0, h);
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 9;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.strokeStyle = "rgba(0,0,0,.35)";
    g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.font = "400 132px 'Lilita One', 'Trebuchet MS', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 16;
    g.strokeStyle = ink;
    const text = figures(v > 0 ? `+${v}` : `−${-v}`);
    g.strokeText(text, w / 2 - 4, h / 2 + 8);
    g.fillStyle = "#fff";
    g.fillText(text, w / 2 - 4, h / 2 + 8);
  });
const plateMesh = (v: number) => {
  let q = plates.get(v);
  if (q) return q;
  const look = LOOK[v < 0 ? "red" : v > 2 ? "gold" : "green"],
    side = new T.MeshBasicMaterial({ color: look[5], toneMapped: false }),
    front = new T.MeshBasicMaterial({
      map: face(v, look),
      transparent: true,
      opacity: v > 2 || v < 0 ? 1 : 0.93,
      toneMapped: false,
      fog: false,
    });
  q = new T.InstancedMesh(new T.BoxGeometry(1.6, 0.92, 0.04), [side, side, side, side, front, side], NP);
  q.frustumCulled = false;
  plates.set(v, q);
  moving.add(q);
  return q;
};

/* ---------- barrels, bombs and the barricade ---------- */
/** Every part of all barrels is drawn in one go. */
let barrels: any[] = [],
  bombs: any[] = [],
  wood: any,
  aim: any,
  lands: any,
  spill: any[] = [],
  jars: any[] = [],
  cart: any,
  arm: any,
  /** How long ago the catapult has thrown. */
  swung = 9,
  planks: { q: any; v: number[]; home: any[] }[] = [];
const shadowMat = new T.MeshBasicMaterial({
  map: hazeMap,
  color: "#0b0808",
  transparent: true,
  opacity: 0.6,
  depthWrite: false,
});
const buildThings = () => {
  moving.add(under);
  const red = std("#c62a1c", 0.35, 0.35),
    band = std("#e9e2d4", 0.5, 0.2),
    black = std("#1b1917", 0.5, 0.4),
    body = new T.LatheGeometry(
      [
        [0, 0.98],
        [0.33, 0.98],
        [0.36, 1.0],
        [0.38, 0.96],
        [0.37, 0.7],
        [0.395, 0.67],
        [0.37, 0.64],
        [0.37, 0.36],
        [0.395, 0.33],
        [0.37, 0.3],
        [0.37, 0],
      ].map(([a, b]) => new T.Vector2(a, b)),
      28,
    ),
    sign = paint(128, 128, (g) => {
      g.translate(64, 64);
      g.rotate(Math.PI / 4);
      g.fillStyle = "#ffcf2a";
      g.strokeStyle = "#1b1917";
      g.lineWidth = 8;
      g.beginPath();
      g.rect(-40, -40, 80, 80);
      g.fill();
      g.stroke();
      g.rotate(-Math.PI / 4);
      g.fillStyle = "#1b1917";
      g.beginPath();
      g.moveTo(2, -36);
      g.bezierCurveTo(8, -14, 28, -6, 22, 16);
      g.bezierCurveTo(18, 32, -18, 32, -22, 14);
      g.bezierCurveTo(-24, 0, -10, -4, -10, -18);
      g.bezierCurveTo(-2, -14, 2, -22, 2, -36);
      g.fill();
    });
  const warning = new T.MeshBasicMaterial({ map: sign, transparent: true, toneMapped: false });
  barrels = [
    [body, Object.assign(red, { side: 2 })],
    [new T.CylinderGeometry(0.376, 0.376, 0.2, 28, 1, true).translate(0, 0.5, 0), band],
    [new T.PlaneGeometry(0.42, 0.42).rotateX(-0.12).translate(0, 0.52, 0.39), warning],
    [new T.PlaneGeometry(0.62, 0.62).rotateX(-HP).translate(0, 1, 0), warning],
    [new T.PlaneGeometry(1.7, 1.2).rotateX(-HP).translate(-0.3, 0.03, -0.1), shadowMat],
  ].map(([g, m]) => {
    const q = new T.InstancedMesh(g, m, 8);
    q.frustumCulled = false;
    q.renderOrder = m === shadowMat ? 2 : 0;
    q.visible = false;
    moving.add(q);
    return q;
  });
  bombs = [0, 1, 2].map(() => {
    const q = new T.Mesh(new T.SphereGeometry(0.2, 18, 12), black);
    q.visible = false;
    moving.add(q);
    return q;
  });
  /* the ring that runs along with the squad, and where it has burnt */
  const mark = paint(256, 256, (g) => {
      g.translate(128, 128);
      const a = g.createRadialGradient(0, 0, 20, 0, 0, 118);
      a.addColorStop(0, "rgba(255,70,20,.10)");
      a.addColorStop(0.8, "rgba(255,70,20,.26)");
      a.addColorStop(1, "rgba(255,70,20,0)");
      g.fillStyle = a;
      g.fillRect(-128, -128, 256, 256);
      for (const [c, w] of [
        ["rgba(40,8,4,.75)", 15],
        ["#ff5a2c", 9],
      ] as const) {
        g.strokeStyle = c;
        g.lineWidth = w;
        for (let i = 0; i < 8; i++) {
          g.beginPath();
          g.arc(0, 0, 110, (i * Math.PI) / 4 + 0.09, ((i + 1) * Math.PI) / 4 - 0.09);
          g.stroke();
        }
      }
      g.fillStyle = "#ffd9c2";
      for (let i = 0; i < 4; i++) {
        g.rotate(HP);
        g.beginPath();
        g.moveTo(0, -84);
        g.lineTo(-13, -104);
        g.lineTo(13, -104);
        g.fill();
      }
    }),
    burnt = paint(256, 256, (g) => {
      for (let i = 0; i < 70; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 70) * 88,
          x = 128 + Math.cos(a) * q,
          y = 128 + Math.sin(a) * q,
          w = 22 + ((i * 37) % 18),
          c = g.createRadialGradient(x, y, 0, x, y, w);
        c.addColorStop(0, "rgba(10,7,6,.34)");
        c.addColorStop(1, "rgba(10,7,6,0)");
        g.fillStyle = c;
        g.fillRect(0, 0, 256, 256);
      }
    }),
    flat = (map: any, order: number, o: object = {}) => {
      const q = new T.Mesh(
        new T.PlaneGeometry(1, 1).rotateX(-HP),
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o }),
      );
      q.renderOrder = order;
      q.visible = false;
      moving.add(q);
      return q;
    };
  aim = flat(mark, 15, { depthTest: false });
  lands = flat(mark, 14, { depthTest: false });
  spill = [0, 1, 2, 3].map(() => flat(burnt, 1));
  const clay = std("#7b3a22", 0.7);
  jars = [0, 1].map(() => {
    const q = new T.Mesh(
      new T.LatheGeometry(
        [
          [0, -0.3],
          [0.2, -0.28],
          [0.33, -0.05],
          [0.31, 0.12],
          [0.17, 0.25],
          [0.16, 0.32],
          [0.22, 0.37],
          [0.17, 0.38],
          [0.12, 0.3],
        ].map(([a, b]) => new T.Vector2(a, b)),
        20,
      ),
      clay,
    );
    clay.side = 2;
    q.visible = false;
    moving.add(q);
    return q;
  });
  /* the barricade: boards of old wood, nailed across the lane */
  const grain = paint(256, 64, (g, w, h) => {
      g.fillStyle = "#a87847";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(70,40,18,${0.12 + (i % 5) * 0.05})`;
        g.lineWidth = 1 + (i % 3);
        g.beginPath();
        const y = (i * 37) % h;
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + 5, w * 0.6, y - 5, w, y + 2);
        g.stroke();
      }
      g.fillStyle = "#4a3a2c";
      for (const x of [10, w - 10]) for (const y of [16, 48]) g.fillRect(x - 3, y - 3, 6, 6);
    }),
    timber = [
      new T.MeshStandardMaterial({ map: grain, roughness: 0.85 }),
      new T.MeshStandardMaterial({ map: grain, roughness: 0.85, color: "#c9a98a" }),
    ];
  wood = new T.Group();
  const board = (w: number, h: number, x: number, y: number, z: number, turn: number, i: number) => {
    const q = new T.Mesh(new T.BoxGeometry(w, h, 0.1), timber[i % 2]);
    q.position.set(x, y, z);
    q.rotation.z = turn;
    wood.add(q);
    planks.push({ q, v: [], home: [q.position.clone(), q.rotation.clone()] });
  };
  const mid = (WAY[0] + WAY[1]) / 2,
    long = WAY[1] - WAY[0];
  for (let i = 0; i < 5; i++) board(0.2, 1.75, WAY[0] + 0.2 + (i * (long - 0.4)) / 4, 0.85, -0.08, 0, i);
  board(long, 0.3, mid, 0.42, 0.02, 0.015, 0);
  board(long, 0.3, mid, 0.86, 0.03, -0.02, 1);
  board(long, 0.3, mid, 1.32, 0.02, 0.012, 0);
  board(2.5, 0.24, mid - 1.05, 0.9, 0.12, 0.42, 1);
  board(2.5, 0.24, mid + 1.05, 0.9, 0.12, -0.42, 0);
  wood.position.z = WOOD;
  wood.visible = false;
  moving.add(wood);
  /* the catapult: a frame on four wheels, and an arm that swings */
  cart = new T.Group();
  const beam = (w: number, h: number, d: number, x: number, y: number, z: number, i = 0, to: any = cart) => {
      const q = new T.Mesh(new T.BoxGeometry(w, h, d), timber[i]);
      q.position.set(x, y, z);
      to.add(q);
      return q;
    },
    metal = std("#4a4540", 0.45, 0.7);
  for (const x of [-0.62, 0.62]) {
    beam(0.17, 0.2, 2.1, x, 0.5, 0, 0);
    beam(0.16, 1.35, 0.18, x, 1.15, -0.1, 1);
    beam(0.13, 1.25, 0.13, x, 1, 0.4, 0).rotation.x = -0.62;
    for (const z of [-0.75, 0.75]) {
      const w = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.14, 20).rotateZ(HP), timber[0]),
        h = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.2, 12).rotateZ(HP), metal),
        tyre = new T.Mesh(new T.TorusGeometry(0.4, 0.045, 8, 26).rotateY(HP), metal);
      for (const q of [w, h, tyre]) {
        q.position.set(x * 1.3, 0.4, z);
        cart.add(q);
      }
    }
  }
  beam(1.4, 0.16, 0.16, 0, 0.55, 0.95, 1);
  beam(1.4, 0.16, 0.16, 0, 0.55, -0.95, 1);
  beam(1.5, 0.2, 0.2, 0, 1.8, -0.1, 0);
  arm = new T.Group();
  arm.position.set(0, 1.05, 0.1);
  beam(0.17, 1.9, 0.15, 0, 0.85, 0, 1, arm);
  const bowl = new T.Mesh(new T.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, HP, HP), metal);
  bowl.material.side = 2;
  bowl.position.set(0, 1.95, 0.12);
  bowl.rotation.x = HP * 0.9;
  arm.add(bowl);
  cart.add(arm);
  cart.scale.setScalar(1.4);
  cart.visible = false;
  moving.add(cart);
};
const clock2 = word(256, 31);
clock2.s.position.set((WAY[0] + WAY[1]) / 2, 2.6, WOOD);
clock2.size(1.25);

/* ---------- bars over the big ones, words and rings ---------- */
const tags = [0, 1, 2, 3, 4].map(() => ({ n: word(256), back: strip("#17110f", 28), red: strip("#d5261c", 29) }));
interface Said {
  w: Word;
  life: number;
  all: number;
  size: number;
  at: number[];
}
const words: Said[] = Array.from({ length: 7 }, () => ({ w: word(420, 31), life: 0, all: 1, size: 1, at: [0, 0, 0] }));
const say = (text: string, x: number, y: number, z: number, fill: string, size = 1, life = 1.3) => {
  const q = words.find((q) => q.life <= 0);
  if (!q) return;
  q.w.say(text, fill);
  q.size = size;
  q.life = q.all = life;
  q.at = [x, y, z];
};
const rings = [0, 1, 2].map(() => {
  const q = new T.Mesh(
    new T.RingGeometry(0.86, 1, 40).rotateX(-HP),
    new T.MeshBasicMaterial({
      color: "#ffe28a",
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: 2,
      toneMapped: false,
      fog: false,
    }),
  );
  q.renderOrder = 3;
  q.visible = false;
  moving.add(q);
  return q;
});

/* ---------- burning pitch ---------- */
const drawFire = (s: Run, dt: number, x0: number) => {
  const left = s.over ? Infinity : aimed(s);
  aim.visible = left < RING;
  if (aim.visible) {
    /* it closes in, and blinks at the end */
    const q = left / RING,
      k = WIDE * 2 * (1.06 + q * 0.5);
    aim.position.set(x0, 0.06, SZ - 0.15);
    aim.scale.set(k, 1, k);
    aim.rotation.y = time * 0.9;
    aim.material.opacity = Math.min(1, (1 - q) * 4) * (left < 0.7 && !calm && (time * 9) % 1 < 0.4 ? 0.45 : 1);
  }
  /* once the pot flies, a ring lies where it comes down, and goes out as it lands */
  const flying = s.over ? undefined : s.pots.find((p) => s.t < p.at);
  lands.visible = !!flying;
  if (flying) {
    lands.position.set(flying.x, 0.06, SZ - 0.15);
    lands.scale.set(WIDE * 2 * 1.06, 1, WIDE * 2 * 1.06);
    lands.rotation.y = time * 0.9;
    lands.material.opacity = !calm && (time * 9) % 1 < 0.4 ? 0.8 : 1;
  }
  const from = s.bigs.find((b) => b.cat),
    far = quality.less > 1 ? 14 : 26;
  let j = 0;
  spill.forEach((q, i) => {
    const p = s.pots[i];
    q.visible = !!p;
    if (!p) return;
    const t = s.t - p.at;
    q.position.set(p.x, 0.045, SZ - 0.5);
    if (t < 0) {
      /* the shadow of the pot, and the pot itself in its arc */
      const k = 1 + t / AIR,
        x = (from?.x ?? 0.5) * (1 - k) + p.x * k,
        z0 = from ? Math.max(-26, from.z0 + s.adv) : -26,
        z = z0 + (SZ - 0.3 - z0) * k,
        y = 2.2 * (1 - k) + Math.sin(k * Math.PI) * 6.5 + 0.3;
      q.scale.set(1 + k * 2.2, 1, 1 + k * 2.2);
      q.material.opacity = 0.25 + k * 0.5;
      const jar = jars[j++];
      if (!jar) return;
      jar.visible = true;
      jar.position.set(x, y, z);
      jar.rotation.set(time * 6, 0, time * 4);
      jar.scale.setScalar(1.5);
      glow.put(x, y + 0.3, z, 2.2, 2.2, FIRE, 0.8);
      flame.put(x, y + 0.7, z - 0.1, 1.1, 1.7, [1, 0.62, 0.2], 0.95);
      if (dt > 0 && Math.random() < 0.6) puff2(x, y, z);
      return;
    }
    const end = p.end - s.t,
      big = Math.min(1, t * 5) * Math.min(1, 0.35 + end * 0.5);
    q.scale.set(4, 1, 4.6);
    q.material.opacity = Math.min(1, t * 4) * Math.min(1, end * 1.5);
    /* many small tongues, from far to near: red outside, yellow in the middle. Each one rises, gets thin and begins again */
    for (let n = 0; n < far; n++) {
      const v = (n + 0.5) / far,
        u = (n * 0.6180339 + 0.1) % 1,
        life = (time * (1.1 + u * 0.7) + n * 0.37) % 1,
        out = Math.hypot((u - 0.5) * 2, (v - 0.5) * 1.5),
        h = (1.75 - out * 0.8) * big * (0.55 + 0.6 * Math.sin(life * Math.PI)),
        x = p.x + (u - 0.5) * 2.9 + Math.sin(time * 4 + n * 2) * 0.07,
        z = SZ - 2 + v * 2.9,
        y = h * 0.4 + life * 0.35,
        a = Math.sin(life * Math.PI) ** 0.6;
      flame.put(x, y, z, (0.85 + u * 0.35) * big, h * 1.15, [1, 0.3, 0.05], 0.8 * a);
      flame.put(x, y - h * 0.12, z, (0.5 + u * 0.2) * big, h * 0.72, [1, 0.78, 0.22], 0.85 * a);
    }
    glow.put(p.x, 0.3, SZ - 0.5, 5, 3.6, [1, 0.24, 0.04], (0.26 + 0.05 * Math.sin(time * 13)) * big);
    if (dt > 0 && !calm && Math.random() < 0.25)
      spark(p.x + any(-1.2, 1.2), any(0.6, 1.6), SZ + any(-1.8, 0.8), any(0.2, 0.4), any(0.4, 0.8), any(2, 4));
    if (dt > 0 && Math.random() < 0.08) puff(p.x + any(-1, 1), SZ - 1.4, 1.2, 1.2, any(-0.3, 0.3), -1.2, SMOKE);
  });
  for (let i = j; i < jars.length; i++) jars[i].visible = false;
  swung += dt;
  cart.visible = !!from && from.z0 + s.adv > -46;
  if (!cart.visible) return;
  cart.position.set(from!.x + (from!.hit > 0 ? any(-0.04, 0.04) : 0), 0, from!.z0 + s.adv);
  /* drawn back while the ring runs, and up when it lets go */
  const ready = left < RING ? 1 - Math.max(0, left / RING) : swung < 0.25 ? 1 - swung * 4 : 0;
  arm.rotation.x = -0.15 - ready * 1.15;
};

/* ---------- what is only seen ---------- */
interface Bit {
  x: number;
  y: number;
  z: number;
  s: number;
  life: number;
  all: number;
  vx: number;
  vy: number;
  vz: number;
  c?: RGB;
}
interface Pale {
  x: number;
  z: number;
  kind: number;
  flip: boolean;
  s: number;
  t: number;
  v: number;
  life: number;
}
interface Fallen extends Bit {
  a: number;
  w: number;
  row: number;
}
interface Body {
  u: Man;
  c: number;
  x: number;
  z: number;
  s: number;
  row: number;
  off: number;
  v: number;
  flip: boolean;
  light: number;
  k: number;
}
const nothing = () => ({
  pale: [] as Pale[],
  spark: [] as Bit[],
  drop: [] as Bit[],
  bit: [] as Bit[],
  fall: [] as Fallen[],
  ring: [] as { x: number; z: number; life: number; all: number; big: number }[],
  /** Heroes on their way from the tank to the squad. */
  jump: [] as { row: number; t: number; word: string }[],
  /** Guns on their way: to the squad, or thrown away. */
  gun: [] as { t: number; x: number; z: number; ink: number; word: string; css: string; lost: boolean }[],
  dying: [] as { b: Big; x: number; z: number; t: number }[],
  words: [] as { text: string; t: number }[],
  fresh: 0,
  born: 1,
  shake: 0,
  shine: 0,
  pour: 0,
  wave: 0,
  blow: 0,
  gone: 0,
});
let fx = nothing(),
  crowd: Body[] = [],
  seen = -1,
  time = 0,
  wasX = 0,
  shook = false,
  level: Level,
  running = false;
const walk = legs(),
  some = <U>(list: U[], most: number, o: U) => {
    if (list.length >= most) list.shift();
    list.push(o);
  },
  spark = (x: number, y: number, z: number, s: number, life = 0.12, vy = 0) =>
    some(fx.spark, 200, { x, y, z, s, life, all: Math.max(life, 0.12), vx: 0, vy, vz: 0 }),
  puff = (x: number, z: number, s: number, life: number, vx: number, vz: number, c = DUST) =>
    some(fx.bit, 80, { x, y: 0.3, z, s, life, all: life, vx, vy: 0, vz, c }),
  puff2 = (x: number, y: number, z: number) =>
    some(fx.bit, 80, { x, y, z, s: 0.5, life: 0.5, all: 0.5, vx: 0, vy: 0, vz: 0, c: SMOKE }),
  ring = (x: number, z: number, life: number, big: number) => some(fx.ring, 8, { x, z, life, all: life, big }),
  splash = (x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, life: number) =>
    some(fx.drop, 150, { x, y, z, s, life, all: life, vx, vy, vz });
/** Rows in the pictures of the squad and of the one in the tank. The strong ones take turns. */
const heroRow = (l: Level, i: number) => {
  const kind = l.tanks[i].kind;
  if (kind !== "strong") return kind === "thrower" ? 2 : kind === "medic" ? 3 : 4;
  return l.tanks.slice(0, i).filter((h) => h.kind === "strong").length % 2;
};
/** One of the horde falls: pale as ash, and gone. */
const down = (x: number, z: number, f: number, k = 0, v = 0.6) => {
  const a = f * 7.3 - Math.floor(f * 7.3);
  some(fx.pale, 420, {
    x: z < GATE + 0.6 ? Math.max(WAY[0] + 0.42, Math.min(WAY[1] - 0.45, x)) : x,
    z,
    kind: ((f * 40) | 0) % 4,
    flip: f > 0.5,
    s: 0.84 + a * 0.1,
    t: -k * 0.06,
    v: v + a * 0.8,
    life: 0.95 + a * 0.45,
  });
};
const bang = (x: number, z: number, n: number, wide: number) => {
  for (let i = 0; i < n; i++)
    spark(
      x + any(-wide, wide),
      Math.random() * 3.4,
      z + any(-wide, wide) * 0.7,
      1 + Math.random() * 2.6,
      0.2 + Math.random() * 0.4,
      2 + Math.random() * 4,
    );
};
const throwUp = (s: Run, x: number, n: number, wild: number) => {
  for (let i = 0; i < n; i++) {
    const [a, b] = spot(i);
    some(fx.fall, 60, {
      x: x + a,
      y: 0.2,
      z: SZ + b,
      s: 1,
      vx: a * 4 * wild + any(-3, 3) * wild,
      vy: 4 + Math.random() * 6 * wild,
      vz: 1 + Math.random() * 5 * wild,
      life: 0.9 + wild * 0.9,
      all: 1,
      a: 0,
      w: any(-9, 9),
      row: i < s.tank ? 1 + heroRow(level, i) : 0,
    });
  }
};
const HERO: Record<string, (more: number) => string> = {
  strong: (more) => t("ATK +{n}%", { n: more }),
  thrower: () => t("BOMBS!"),
  medic: () => t("DOCTOR!"),
  mechanic: () => t("FASTER BELT!"),
};
/** Shows what just happened. */
export const tell = (e: Event, s: Run) => {
  if (e.e === "hit")
    spark(
      e.x + any(-0.15, 0.15),
      0.4 + Math.random() * (e.big ? 2.6 : 0.6),
      e.z + 0.2 + Math.random() * 0.3,
      (e.big ? 0.9 : 0.55) + Math.random() * 0.5,
    );
  else if (e.e === "dead") {
    down(e.x - 0.1, e.z, e.f);
    down(e.x + 0.1, e.z - 0.2, (e.f * 3.7) % 1, 1);
  } else if (e.e === "plus") {
    fx.fresh = 0.4;
    fx.born = e.n ?? 1;
    ring(s.x, SZ, 0.4, 1.6 + fx.born * 0.3);
    say(
      `+${fx.born}`,
      s.x - 0.9,
      2.4,
      SZ - 0.4,
      fx.born > 2 ? "#ffe14a" : "#b9ffc6",
      0.9 + Math.min(0.6, fx.born * 0.08),
      0.7,
    );
  } else if (e.e === "minus") {
    fx.shake = Math.max(fx.shake, 0.5);
    throwUp(s, s.x, Math.min(8, -(e.n ?? -1)), 0.5);
    say(`−${-(e.n ?? -1)}`, s.x - 0.9, 2.6, SZ - 0.4, "#ff8a78", 1.3, 0.9);
  } else if (e.e === "healed") {
    fx.fresh = 0.4;
    fx.born = 1;
    ring(s.x, SZ, 0.5, 2);
    say("+1", s.x + 0.9, 2.4, SZ - 0.4, "#9dffb0", 0.8, 0.7);
  } else if (e.e === "tank") spark(e.x, 0.4 + Math.random() * 1.6, TZ + 1.35, 0.5 + Math.random() * 0.5);
  else if (e.e === "wood") {
    spark(e.x, 0.4 + Math.random() * 1, WOOD + 0.15, 0.4 + Math.random() * 0.4);
    if (Math.random() < 0.06) puff(e.x, WOOD + 0.3, 0.5, 0.5, any(-0.6, 0.6), 0.8);
  } else if (e.e === "woodgone") {
    fx.shake = 1;
    planks.forEach((p) => (p.v = [any(-3, 3), any(4, 9), any(2, 8), any(-8, 8), any(-8, 8)]));
    for (let i = 0; i < 16; i++) puff(any(WAY[0], WAY[1]), WOOD + 0.3, 1.6, 1, any(-1.5, 1.5), any(0, 3));
  } else if (e.e === "pot") swung = 0;
  else if (e.e === "fire") {
    fx.shake = Math.max(fx.shake, 0.6);
    for (let i = 0; i < 26; i++)
      spark(
        e.x + any(-1.2, 1.2),
        Math.random(),
        SZ + any(-1.4, 1),
        1 + Math.random() * 1.8,
        0.3 + Math.random() * 0.4,
        3 + Math.random() * 4,
      );
    for (let i = 0; i < 6; i++) puff(e.x + any(-1, 1), SZ + any(-1, 0.6), 1.4, 1.1, any(-1, 1), any(-1.4, 0), SMOKE);
  } else if (e.e === "ash") {
    for (let i = 0; i < 4; i++) spark(e.x + any(-0.3, 0.3), any(0.2, 1.2), e.z, any(0.7, 1.4), 0.35, any(1.5, 4));
    if (Math.random() < 0.5) puff(e.x, e.z, 0.7, 0.7, any(-0.4, 0.4), -0.8, SMOKE);
  } else if (e.e === "burnt") {
    fx.shake = Math.max(fx.shake, 0.3);
    throwUp(s, e.x + any(-0.4, 0.4), 1, 0.4);
    say("−1", e.x - 0.9, 2.6, SZ - 0.4, "#ff8a78", 0.9, 0.6);
  } else if (e.e === "quick") say(t("Here they run!"), 0.5, 2.6, -5.5, "#ffb35c", 1.2, 1.5);
  else if (e.e === "hero") {
    fx.jump.push({ row: heroRow(level, e.i), t: 0, word: HERO[e.hero.kind](e.hero.more ?? 0) });
    fx.pour = 0.9;
    tank.open();
  } else if (e.e === "blast") {
    fx.shake = Math.max(fx.shake, 0.75);
    bang(e.x, e.z, 34, e.r * 0.8);
    for (let i = 0; i < 9; i++)
      puff(e.x + any(-1, 1), e.z + any(-0.8, 0.8), 1.3 + Math.random(), 1, any(-1.6, 1.6), any(-1.5, 1.5), SMOKE);
    ring(e.x, e.z, 0.5, e.r + 0.4);
  } else if (e.e === "burst") {
    const b = e.big;
    fx.shake = b.boss ? 1.2 : 0.8;
    fx.dying.push({ b, x: e.x, z: e.z, t: 0 });
    bang(e.x, e.z, 46, 1.4);
    for (let i = 0; i < 14; i++)
      puff(
        e.x + any(-1, 1),
        e.z + any(-0.5, 1),
        1.4 + Math.random() * 1.6,
        0.9 + Math.random() * 0.4,
        any(-2.2, 2.2),
        any(-0.5, 2.2),
      );
    ring(e.x, e.z, 0.7, 5);
    if (b.gun)
      fx.gun.push({
        t: 0,
        x: e.x,
        z: e.z,
        ink: GUNS[b.gun].ink,
        css: GUNS[b.gun].css,
        lost: false,
        word: b.gun === "fast" ? t("ATK +{n}%", { n: b.more }) : t(b.gun === "fan" ? "HITS FIVE!" : "GOES THROUGH!"),
      });
  } else if (e.e === "dropped") fx.gun.push({ t: 0, x: e.x, z: e.z, ink: 0, css: "", lost: true, word: "" });
  else if (e.e === "bite") {
    fx.shake = Math.max(fx.shake, 0.25);
    down(e.x, e.z, Math.random());
    some(fx.fall, 60, {
      x: e.x,
      y: 0.2,
      z: e.z,
      s: 1,
      vx: any(-2, 2),
      vy: 4,
      vz: 2,
      life: 0.9,
      all: 1,
      a: 0,
      w: any(-7, 7),
      row: 0,
    });
  } else if (e.e === "blow") {
    fx.shake = 1.6;
    throwUp(s, e.x, Math.min(s.most, e.big ? 45 : 6), 1);
    bang(e.x, SZ, 30, 2.4);
    for (let i = 0; i < 16; i++)
      puff(e.x + any(-1.5, 1.5), SZ + any(-1, 1), 2 + Math.random() * 2, 1.2, any(-4, 4), any(-3, 3));
    ring(e.x, SZ, 0.8, 6);
    fx.gone = 1;
  }
};

/* ---------- a new level ---------- */
/** Two bodies for every one in the rules, sorted once from far to near: they all walk at the same pace, so the order stays. */
const people = (s: Run) => {
  crowd = [];
  s.cols.forEach((col, c) => {
    for (const u of col)
      for (let k = 0; k < 2; k++) {
        const q = Math.sin(u.z0 * 91.7 + c * 37.3 + k * 11.9) * 43758.5,
          a = q - Math.floor(q),
          b = a * 57 - Math.floor(a * 57);
        crowd.push({
          u,
          c,
          k,
          x: X0 + c * DX + u.dx + (k ? 0.1 : -0.1) + (a - 0.5) * 0.08,
          z: u.z0 - k * 0.2 + (b - 0.5) * 0.14,
          /* who can take more is broader and darker */
          s: 0.86 + a * 0.12 + (u.max > 5 ? 0.05 : 0) + (u.max > 40 ? 0.06 : 0),
          row: (b * 4) | 0,
          off: a * 8,
          v: 8.5 + b * 3,
          flip: a > 0.55,
          light: (1.1 + b * 0.4) * (u.max > 40 ? 0.7 : u.max > 5 ? 0.86 : 1),
        });
      }
  });
  crowd.sort((a, b) => a.z - b.z);
};
export const load = (s: Run) => {
  const same = level && (level.look ?? "day") === (s.l.look ?? "day");
  level = s.l;
  fx = nothing();
  swung = 9;
  for (const q of words) q.life = 0;
  people(s);
  tank.clear();
  seen = 0;
  wasX = s.x;
  wood.visible = s.l.wood !== undefined;
  for (const p of planks) {
    p.v = [];
    p.q.position.copy(p.home[0]);
    p.q.rotation.copy(p.home[1]);
  }
  for (const q of plates.values()) q.count = 0;
  for (const c of new Set(s.l.plates)) if (c !== ".") plateMesh(plate({ ...s.l, plates: c, last: undefined }, 0));
  if (!same) {
    land.light(s.l);
    keepLand();
  }
};

/* ---------- one picture ---------- */
const order = new Map<number, number[]>(),
  /** The squad from the back row to the front. */
  spots = (n: number) => {
    if (!order.has(n))
      order.set(
        n,
        Array.from({ length: n }, (_, i) => i).sort((a, b) => spot(a)[1] - spot(b)[1]),
      );
    return order.get(n)!;
  };
const drawHorde = (s: Run, dt: number) => {
  const { less } = quality,
    deep = [-46, -42, -34, -27][less],
    small = less > 1;
  if (s.over === "won") {
    fx.wave = (fx.wave || -4) - dt * 19;
    s.cols.forEach((col, c) => {
      while (col.length && col[0].z0 + s.adv > fx.wave) {
        const u = col.shift()!;
        u.hp = 0;
        if (u.z0 + s.adv > deep) down(X0 + c * DX + u.dx, u.z0 + s.adv, u.f, 0, 0);
      }
    });
    for (const u of s.runners.splice(0)) down(u.x, u.z, u.f, 0, 0);
  }
  /* legs and shadows only at the edge, nobody sees the others */
  const edge = s.cols.map(
    (_, c) => Math.min(front(s, c), front(s, Math.max(0, c - 1)), front(s, Math.min(COLS - 1, c + 1))) - 1,
  );
  let gone = 0,
    clouds = 0;
  for (const q of crowd) {
    const u = q.u,
      z = q.z + s.adv;
    if (u.hp <= 0) {
      gone++;
      continue;
    }
    if (z < deep) continue;
    if (small && q.k && z < -17) continue;
    const first = u === s.cols[q.c][0];
    horde.put({
      x: q.x,
      z,
      s: q.s,
      c: ((time * q.v + q.off) | 0) % 8,
      row: q.row,
      light: q.light,
      pale: first ? (1 - u.hp / u.max) * 0.45 : 0,
      shade: less || q.x < WAY[0] + 0.7 || z < edge[q.c] ? 0 : 0.42,
      low: first ? 0.2 : 0.62,
      flip: q.flip,
      legs: z < edge[q.c] ? 0.4 : 0,
    });
    if (first && !q.k && less < 2 && clouds++ < 12)
      dust.put(q.x, 0.15, z + 0.3, 1.1, 0.6, DUST, 0.16 + 0.08 * Math.sin(time * 5 + q.off));
  }
  if (gone > 400) crowd = crowd.filter((q) => q.u.hp > 0);
  for (const u of s.runners)
    for (let k = 0; k < 2; k++)
      horde.put({
        x: u.x + (k ? 0.14 : -0.1),
        z: u.z - k * 0.25,
        s: u.quick ? 1 : 0.92,
        c: ((time * (u.quick ? 17 : 13) + u.f * 40 + k * 3) | 0) % 8,
        row: ((u.f * 9 + k) | 0) % 4,
        light: 1.25,
        shade: 0.45,
        low: 0.1,
        flip: !!k,
        ink: u.quick ? 1 : 0,
      });
  fx.pale = fx.pale.filter((u) => {
    u.t += dt;
    const q = Math.max(0, u.t);
    u.z -= u.v * dt * Math.max(0, 1 - q * 2.4);
    const f = q < 0.09 ? 0 : q < 0.2 ? 1 : q < 0.34 ? 2 : 3;
    horde.put({
      x: u.x,
      y: f === 3 ? 0.03 : 0,
      z: u.z,
      s: u.s,
      c: (u.kind % 2) * 4 + f,
      row: 4 + (u.kind >> 1),
      light: 1.1,
      pale: Math.min(1, 0.55 + q * 5),
      shade: small ? 0 : 0.35,
      low: 0.08,
      flip: u.flip,
      fade: Math.min(1, (u.life - u.t) * 3),
    });
    return u.t < u.life;
  });
};
const drawSquad = (s: Run, dt: number, x0: number) => {
  const { less } = quality,
    speed = dt > 0 ? (x0 - wasX) / dt : 0;
  running = walk(speed, dt) || fx.jump.length > 0;
  fx.fresh = Math.max(0, fx.fresh - dt);
  const n = fx.gone ? 0 : s.n,
    came = Math.min(s.tank - fx.jump.length, n),
    shown = Math.min(SHOWN, n),
    c = colour(s);
  for (const i of spots(shown)) {
    const [a, b] = spot(i),
      x = x0 + a,
      z = SZ + b,
      hero = i < came,
      born = i >= shown - fx.born && fx.fresh ? 1 + fx.fresh * 1.2 : 1;
    men.put({
      x,
      z,
      s: (hero ? 1.28 : 1) * born,
      c: running ? ((time * 13 + i * 2.7) | 0) % 8 : 8 + (((time * (s.gun ? 16 : 11) + i * 1.37) | 0) % 2),
      row: hero ? 1 + heroRow(level, i) : 0,
      light: hero ? 1.25 : 1.15 + (born - 1) * 3,
      shade: less > 2 ? 0 : 0.5,
      low: 0.35,
    });
    if (s.over || (i * 7 + ((time * 24) | 0)) % (hero ? 2 : 4)) continue;
    const q = any(0.5, 0.85) * (hero ? 1.5 : 1);
    glow.put(x + 0.13, 1.15, z - 0.95, q, q * 1.4, c, 0.95);
  }
  /* shots: single drops, one can count them. When there are very many not every one is drawn */
  if (s.over) s.shots = s.shots.filter((q) => (q.z -= FAST * dt) > REACH);
  shots.lean.value = windAt(s.l, s.t);
  const every = s.gun === "fast" ? (s.n > 34 ? 3 : 2) : s.n > 60 ? 3 : s.n > 24 ? 2 : 1,
    /* they leave one after the other, so counting from the last keeps the same ones */
    from = Math.floor(s.t * s.n * s.rate) % every;
  for (let i = s.shots.length - 1, k = from; i >= 0; i--, k++) {
    if (k % every) continue;
    const q = s.shots[i];
    shots.put(q.x, 0.8, q.z - 0.5, s.gun ? 0.42 : 0.34, s.gun ? 1.9 : 1.55, c);
    if (less < 2) glow.put(q.x, 0.8, q.z - 0.7, 0.9, 1.1, c, 0.16);
  }
  fx.fall = fx.fall.filter((u) => {
    u.life -= dt;
    u.vy -= 16 * dt;
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    if (u.y < 0.05) {
      u.y = 0.05;
      u.vx *= 0.8;
      u.vz *= 0.8;
      u.w *= 0.8;
    } else u.a += u.w * dt;
    u.z += u.vz * dt;
    men.put({
      x: u.x,
      y: u.y,
      z: u.z,
      s: 1,
      c: 2 + (((u.life * 9) | 0) % 4),
      row: u.row,
      light: 1.1,
      shade: 0.3,
      low: 0.6,
      roll: u.a,
      fade: Math.min(1, u.life * 3),
    });
    return u.life > 0;
  });
  /* a hero comes out and jumps to the others */
  fx.jump = fx.jump.filter((u) => {
    u.t += dt;
    const q = Math.min(1, u.t / 0.75),
      z0 = TZ + 0.9;
    men.put({
      x: TX + (x0 - TX) * q,
      y: Math.sin(q * Math.PI) * 3.4 + (1 - q) * 1.6,
      z: z0 + (SZ - z0) * q,
      s: 1.55 - q * 0.37,
      c: ((q * 7) | 0) % 8,
      row: 1 + u.row,
      light: 1.35,
      low: 0.8,
      roll: -Math.sin(q * Math.PI) * 0.5,
    });
    if (q < 1) return true;
    ring(x0, SZ, 0.6, 4);
    fx.shake = Math.max(fx.shake, 0.4);
    landed();
    for (let i = 0; i < 8; i++) puff(x0 + any(-0.8, 0.8), SZ + any(-0.5, 0.8), 0.8, 0.7, any(-2.5, 2.5), any(-1, 2));
    say(u.word, x0, 3.4, SZ - 1.6, "#ffe14a", 1.15, 1.6);
    fx.shine = 1;
    return false;
  });
  if (fx.shine > 0) {
    fx.shine -= dt;
    for (let i = 0; i < 14; i++)
      glow.put(
        x0 + Math.sin(i * 2.4 + time * 5) * 1.5,
        0.3 + ((i * 0.37 + time * 1.6) % 1) * 3,
        SZ + Math.cos(i * 2.4) * 0.9,
        0.35,
        0.7,
        c,
        Math.min(1, Math.max(0, fx.shine * 2)),
      );
  }
  wasX = x0;
};
let landed = () => {},
  armed = () => {};
/** Told when a hero lands, and when a gun arrives. */
export const onLand = (hero: () => void, gun: () => void) => {
  landed = hero;
  armed = gun;
};
const drawBelt = (s: Run, x0: number) => {
  const slip = (s.belt / s.every) * GAP,
    n = new Map<number, number>();
  let dark = 0;
  /* number `passed` is the next one to arrive */
  for (let k = -7; k < NP - 8; k++) {
    const i = s.passed + k,
      z = SZ + slip - (k + 1) * GAP;
    if (x0 > 2.75 && z > SZ - 0.4 && s.n && !s.over) continue;
    const v = i < 0 ? 0 : plate(s.l, i);
    if (!v) continue;
    const q = plateMesh(v),
      j = n.get(v) ?? 0;
    n.set(v, j + 1);
    q.setMatrixAt(j, matrix.compose(at.set(PLX, 0.5, z), plateTilt, one));
    under.setMatrixAt(dark++, matrix.makeTranslation(PLX - 0.1, 0.035, z));
  }
  for (const [v, q] of plates) {
    q.count = n.get(v) ?? 0;
    q.visible = q.count > 0;
    q.instanceMatrix.needsUpdate = true;
  }
  under.count = dark;
  under.instanceMatrix.needsUpdate = true;
};
const drawTank = (s: Run, dt: number, x0: number, playing: boolean) => {
  const w = s.l.tanks[s.tank];
  if (s.tank !== seen && w && s.t > s.tankAt - 0.9) {
    seen = s.tank;
    tank.refill();
  }
  const on = !!w && s.tank === seen,
    hot = on && playing && placeOf(x0) === "tank",
    lv = tank.update(
      dt,
      on,
      on ? Math.max(0, s.need / w.need) : 0,
      hot,
      (x, z) => quality.less < 3 && splash(x, 0.1, z, any(-0.7, 0.7), any(0.8, 2.2), any(0, 1.4), any(0.1, 0.22), 0.45),
      (x, y, z, q) => wet.put(x, y, z, q, q, [0.75, 0.93, 1], 0.6),
    );
  if (on && lv > 0.12)
    swimmer.put({
      x: TX + 0.03 + Math.sin(time * 1.3) * 0.06,
      y: BASE + 0.18 + 0.24 * lv + Math.sin(time * 1.9) * 0.1,
      z: TZ,
      s: 1.42,
      c: ((time * (hot ? 14 : 5)) | 0) % 8,
      row: heroRow(s.l, s.tank),
      light: 1.55,
      shade: 0,
      low: 0,
      roll: Math.sin(time * 0.9) * 0.1,
    });
  tank.count.s.visible = on && lv > 0.2;
  if (on) tank.count.say(Math.ceil(Math.max(0, s.need)));
  if (fx.pour > 0) {
    fx.pour -= dt;
    for (let i = 0; i < 4; i++)
      splash(
        TX + any(-0.9, 0.9),
        any(0.6, 2.6),
        TZ + 1.3,
        any(-1.8, 1.8),
        any(0, 2.5),
        any(3, 6.5),
        any(0.2, 0.55),
        0.65,
      );
  }
};
const drawBigs = (s: Run, dt: number) => {
  let edge = 0;
  tags.forEach((v, i) => {
    const b = s.bigs[i],
      z = b ? b.z0 + s.adv : -99,
      on = z > -46,
      high = b?.boss ? 2.55 : b?.drum ? 1.5 : 2.75;
    let told = on && z > (level.look === "storm" ? -22 : -33) && !s.over;
    if (on) {
      const blow = b.boss && s.why === "boss" && s.bigs.every((o) => o.z0 <= b.z0);
      if (blow) fx.blow += dt;
      const near = b.boss && !blow && z > SZ - 7.5,
        f = blow ? (fx.blow < 0.06 ? 9 : 10) : near ? 8 : ((time * (b.boss ? 5.5 : b.drum ? 9 : 6.5)) | 0) % 8;
      if (!b.cat)
        (b.boss ? bosses : b.drum ? drums : bigs).put({
          x: b.x,
          z: z + (blow ? Math.min(1, fx.blow * 6) * 0.5 : 0),
          s: high,
          c: f % 4,
          row: f >> 2,
          light: 1.2 + (b.hit > 0 ? 0.5 : 0),
          pale: b.hit > 0 ? 0.22 : 0,
          shade: 0.55,
          low: 0.08,
          ink: b.gun ? GUNS[b.gun].ink : 0,
        });
      /* the beat is seen, too */
      if (b.drum && z > -17) {
        const q = (time * 2.25) % 1;
        glow.put(b.x, 1.3, z + 0.6, 1.4 + q * 3, 1.4 + q * 3, [1, 0.25, 0.1], (1 - q) * 0.35);
      }
      if (told && at.set(b.x, high * 0.75, z).project(cam).y > 0.97) told = false;
    }
    v.n.s.visible = v.back.visible = v.red.visible = told;
    if (!told) return;
    const pair = s.bigs.some((o) => o !== b && Math.abs(o.z0 - b.z0) < 1.5),
      wide = b.drum || pair ? 1.9 : 2.8;
    at.set(b.x, high * (b.boss ? 2.25 : b.drum ? 2.15 : 1.95), z).project(cam);
    /* at the upper edge there is room for one: the nearest, and whoever walks beside him */
    const top = 1 - (2 * 56) / innerHeight;
    if (at.y > top - 0.05) {
      if (edge && Math.abs(edge - z) > 1.5) {
        v.n.s.visible = v.back.visible = v.red.visible = false;
        return;
      }
      edge = z;
      at.y = Math.min(at.y, top);
    }
    at.unproject(cam);
    v.n.s.position.copy(at);
    v.n.size(b.drum || pair ? 0.8 : 0.95);
    v.n.s.center.set(0.5, 0.08);
    v.n.say(Math.ceil(Math.max(0, b.hp)));
    v.back.position.set(at.x - wide / 2, at.y, at.z);
    v.back.scale.set(wide, 0.3, 1);
    v.red.position.set(at.x - wide / 2 + 0.06, at.y, at.z);
    v.red.scale.set(Math.max(0.02, ((wide - 0.12) * b.hp) / b.max), 0.18, 1);
  });
  fx.dying = fx.dying.filter((u) => {
    u.t += dt;
    const b = u.b;
    if (b.cat) return u.t < 1.1;
    (b.boss ? bosses : b.drum ? drums : bigs).put({
      x: u.x,
      z: u.z - u.t * 1.2,
      s: b.boss ? 2.55 : b.drum ? 1.5 : 2.75,
      c: 0,
      row: b.boss ? 2 : 0,
      light: 1.3,
      pale: Math.min(1, u.t * 5),
      shade: 0.4,
      low: 0.1,
      roll: -Math.min(1.35, u.t * u.t * 5),
      fade: Math.max(0, Math.min(1, (1.1 - u.t) * 3)),
    });
    return u.t < 1.1;
  });
};
const struck = new WeakMap<object, { hp: number; t: number }>(),
  turn = new T.Quaternion(),
  up = new T.Vector3(0, 1, 0),
  big = new T.Vector3(1.5, 1.5, 1.5);
const drawThings = (s: Run, dt: number, x0: number) => {
  let n = 0;
  for (const b of s.barrels) {
    const z = b.z0 + s.adv,
      was = struck.get(b);
    if (z < -46 || n > 7) continue;
    /* hit just now: it rattles */
    if (was?.hp !== b.hp) struck.set(b, { hp: b.hp, t: was ? time : -9 });
    const rattles = time - struck.get(b)!.t < 0.12;
    turn.setFromAxisAngle(up, Math.sin(b.z0 * 3) * 0.5);
    matrix.compose(at.set(b.x + (rattles ? any(-0.05, 0.05) : 0), 0, z), turn, big);
    for (const q of barrels) q.setMatrixAt(n, matrix);
    n++;
  }
  for (const q of barrels) {
    q.count = n;
    q.visible = n > 0;
    q.instanceMatrix.needsUpdate = true;
  }
  bombs.forEach((q, i) => {
    const b = s.flying[i];
    q.visible = !!b;
    if (!b) return;
    const k = 1 - Math.max(0, b.t) / 0.7;
    q.position.set(x0 + (b.x - x0) * k, 1.4 + Math.sin(k * Math.PI) * 4.2 - k * 1.1, SZ - 0.6 + (b.z - SZ + 0.6) * k);
    glow.put(q.position.x + 0.1, q.position.y + 0.25, q.position.z, 0.7, 0.7, FIRE, 1);
  });
  /* the barricade shakes, more and more, and breaks */
  if (wood.visible) {
    const left = (s.l.wood ?? 0) - s.t;
    clock2.s.visible = left > 0;
    if (left > 0) {
      clock2.say(Math.ceil(left), left < 5 ? "#ff9a78" : "#fff");
      wood.position.x = Math.sin(time * 43) * (left < 5 ? 0.05 : 0.015);
    } else if (planks[0].v.length) {
      for (const p of planks) {
        p.v[1] -= 18 * dt;
        p.q.position.x += p.v[0] * dt;
        p.q.position.y += p.v[1] * dt;
        p.q.position.z += p.v[2] * dt;
        p.q.rotation.x += p.v[3] * dt;
        p.q.rotation.z += p.v[4] * dt;
      }
      if (planks.every((p) => p.q.position.y < -2)) wood.visible = false;
    }
  } else clock2.s.visible = false;
  fx.gun = fx.gun.filter((u) => {
    u.t += dt;
    if (u.lost) {
      /* the other one throws his gun away */
      const q = Math.min(1, u.t / 0.9);
      guns.put({
        x: u.x + (u.x < 0.5 ? -1 : 1) * q * 5,
        y: 1.6 + Math.sin(q * Math.PI) * 2.6 - q * 1.4,
        z: u.z + q * 1.5,
        s: 1.8,
        c: 0,
        row: 0,
        pale: 0.8,
        roll: u.t * 9,
        fade: Math.min(1, (1 - q) * 4),
      });
      return q < 1;
    }
    const q = Math.min(1, Math.max(0, u.t - 0.45) / 0.65),
      x = u.x + (x0 - u.x) * q,
      y = 1.5 + Math.sin(Math.min(1, u.t / 1.1) * Math.PI) * 4,
      z = u.z + (SZ - u.z) * q;
    guns.put({
      x,
      y,
      z,
      s: 2.6 - q * 1.2,
      c: 0,
      row: 0,
      light: 1.35,
      shade: 0.4,
      low: 0.9,
      roll: Math.sin(u.t * 6) * 0.5,
      ink: u.ink,
    });
    glow.put(x, y, z, 4, 4, colour(s), 0.4);
    if (q < 1) return true;
    say(u.word, x0, 3.6, SZ - 1.6, u.css, 1.35, 1.9);
    fx.shine = 1.2;
    ring(x0, SZ, 0.8, 5);
    armed();
    return false;
  });
  /* the wind is seen in the sand */
  const w = windAt(s.l, s.t);
  if (s.l.wind)
    for (let i = 0; i < 46; i++) {
      const u = (i * 0.6180339) % 1,
        v = (i * 0.7548776) % 1,
        x = (((u * 14 + blown * (0.7 + v * 0.7)) % 14) + 14) % 14;
      sand.put(
        x - 6.6,
        0.4 + v * 2.2,
        7 - ((i * 0.5698402) % 1) * 24,
        1.6 + v * 2.4,
        0.07 + u * 0.08,
        [0.95, 0.82, 0.6],
        Math.min(0.5, Math.abs(w) * 3.4),
      );
    }
  blown += w * dt * 62;
};
let blown = 0;
const drawLoose = (s: Run, dt: number) => {
  const c = colour(s);
  fx.spark = fx.spark.filter((u) => {
    u.life -= dt;
    if (u.life <= 0) return false;
    u.y += u.vy * dt;
    glow.put(u.x, u.y, u.z, u.s, u.s, u.vy ? FIRE : c, Math.min(1, (u.life / u.all) * 1.6));
    return true;
  });
  fx.bit = fx.bit.filter((u) => {
    u.life -= dt;
    u.x += u.vx * dt;
    u.z += u.vz * dt;
    u.s += dt * 1.6;
    if (u.life > 0) dust.put(u.x, u.y + 0.4, u.z, u.s, u.s * 0.7, u.c ?? DUST, Math.min(0.5, u.life * 0.6));
    return u.life > 0;
  });
  fx.drop = fx.drop.filter((u) => {
    u.life -= dt;
    u.vy -= 9 * dt;
    u.x += u.vx * dt;
    u.y = Math.max(0.06, u.y + u.vy * dt);
    u.z += u.vz * dt;
    if (u.life > 0) wet.put(u.x, u.y, u.z, u.s, u.s * 0.8, WATER, Math.min(0.8, u.life * 3));
    return u.life > 0;
  });
  rings.forEach((q, i) => {
    const u = fx.ring[fx.ring.length - 1 - i];
    q.visible = !!u;
    if (!u) return;
    q.position.set(u.x, 0.07, u.z);
    q.scale.setScalar((1 - u.life / u.all) * u.big + 0.3);
    q.material.opacity = (u.life / u.all) * 0.8;
  });
  fx.ring = fx.ring.filter((u) => (u.life -= dt) > 0);
  for (const u of words) {
    u.w.s.visible = u.life > 0;
    if (u.life <= 0) continue;
    u.life -= dt;
    const q = 1 - u.life / u.all,
      k = q < 0.12 ? 0.4 + (q / 0.12) * 0.8 : 1.2 - Math.min(0.2, (q - 0.12) * 2),
      half = ((u.size * k * 420) / 96 / 2) * u.w.full();
    u.w.s.position.set(Math.max(half - 4.2, Math.min(4.4 - half, u.at[0])), u.at[1] + q * 1.4, u.at[2]);
    u.w.size(u.size * k);
    u.w.s.material.opacity = Math.max(0, Math.min(1, u.life * 3));
  }
  fx.shake = Math.max(0, fx.shake - dt * 1.7);
  const q = calm ? 0 : fx.shake ** 2 * 10;
  if (q || shook)
    ren.domElement.style.transform = q
      ? `translate(${(Math.sin(time * 71) * q).toFixed(1)}px, ${(Math.sin(time * 83) * q).toFixed(1)}px) scale(1.02)`
      : "";
  shook = !!q;
};
/** No shaking for whoever doesn't want things to move. */
let calm = false;
/** x0: where the squad is seen, between two steps of the rules. see: false only counts on, for checks. */
export const draw = (s: Run, dt: number, x0: number, playing: boolean, see = true) => {
  time += dt;
  tank.clock.value = time;
  drawHorde(s, dt);
  drawSquad(s, dt, x0);
  drawBelt(s, x0);
  drawTank(s, dt, x0, playing);
  drawBigs(s, dt);
  drawThings(s, dt, x0);
  drawFire(s, dt, x0);
  drawLoose(s, dt);
  for (const q of all) q.done();
  for (const q of soft) q.done();
  if (see) ren.render(moving, cam);
};
export const isRunning = () => running;
/** Where the red rings are: the one that runs along with the squad, and the one where a pot comes down. */
export const redRings = () => [aim, lands].map((q): number | null => (q?.visible ? q.position.x : null));
export const info = () => ren.info.render as { triangles: number; calls: number };
export const init = (still: boolean) => {
  calm = still;
  land.build();
  tank.build();
  buildThings();
};
/** Everything is shown once behind the first picture, so that nothing has to be prepared in the middle of a game. */
export const warm = () => {
  const was: [any, boolean][] = [];
  for (const v of [1, 2, 5, -4, -5]) plateMesh(v).count = 1;
  moving.traverse((o: any) => {
    was.push([o, o.visible]);
    o.visible = true;
  });
  for (const q of all) {
    q.put({ x: 0, z: 0, s: 1, c: 0, row: 0 });
    q.done();
    q.m.visible = q.shade.visible = true;
  }
  for (const q of soft) {
    q.put(0, 0, 0, 1, 1, FIRE);
    q.done();
  }
  for (const v of tags) v.n.say("0");
  for (const v of words) v.w.say("0");
  ren.compile(moving, cam);
  ren.render(moving, cam);
  for (const [o, v] of was) o.visible = v;
};
