// The land: desert, road, walls, the belt's bed, and the light of the level.
import { FAR, GATE, LEFTWALL, NEAR, RIGHTWALL, WAY } from "./places.ts";
import { HP, SUN, T, ground, mood, moving, paint, picture, ren, rnd, rr, std } from "./stage.ts";
import type { Level } from "./rules.ts";

const sun = new T.DirectionalLight("#ffdcae", 3.4),
  sky = new T.HemisphereLight("#bcd0ea", "#8a5c34", 1.15),
  sun2 = sun.clone(),
  sky2 = sky.clone();
sun.position
  .copy(SUN)
  .multiplyScalar(40)
  .add(new T.Vector3(0, 0, -8));
sun.target.position.set(0, 0, -8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 24, bottom: -20, far: 90 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
ground.add(sun, sun.target, sky);
sun2.position.copy(SUN);
moving.add(sun2, sky2);

/** What metal and glass mirror. */
const mirror = () => {
  const s = new T.Scene();
  s.background = new T.Color("#8d7a66");
  const pane = (c: number[], at: number[], w: number, h: number) => {
    const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...c), side: 2 }));
    q.position.set(...at);
    q.lookAt(0, 0, 0);
    s.add(q);
  };
  pane([9, 7.5, 5.5], [7, 9, 5], 5, 5);
  pane([0.9, 1.25, 1.7], [0, 12, 0], 22, 22);
  pane([0.5, 0.3, 0.15], [0, -9, 0], 30, 30);
  pane([2, 2, 2], [-9, 4, 6], 2, 9);
  return new T.PMREMGenerator(ren).fromScene(s, 0.02).texture;
};
const LOOKS = {
  day: { haze: "#c98d55", fog: [42, 95], sun: "#ffdcae", bright: 3.4, sky: 1.15, tint: [1, 1, 1] },
  evening: { haze: "#a8543c", fog: [40, 88], sun: "#ff9a5a", bright: 3.1, sky: 0.95, tint: [1.02, 0.8, 0.72] },
  storm: { haze: "#b99a72", fog: [22, 46], sun: "#f0dcb8", bright: 2.1, sky: 1.35, tint: [0.92, 0.89, 0.82] },
  night: { haze: "#26304f", fog: [34, 74], sun: "#9db8ff", bright: 1.5, sky: 0.8, tint: [0.56, 0.64, 0.92] },
};
/** The light of a level. The land has to be drawn again after it. */
export const light = (l: Level) => {
  const q = LOOKS[l.look ?? "day"],
    haze = new T.Color(q.haze);
  ground.background = haze;
  ground.fog = moving.fog = new T.Fog(haze, q.fog[0], q.fog[1]);
  const c = haze.clone().convertLinearToSRGB();
  mood.haze.value.set(c.r, c.g, c.b);
  mood.tint.value.set(...q.tint);
  mood.fog.value.set(...q.fog);
  for (const s of [sun, sun2]) {
    s.color.set(q.sun);
    s.intensity = q.bright;
  }
  sky.intensity = sky2.intensity = q.sky;
};

export const build = () => {
  ground.environment = moving.environment = mirror();
  const add = (g: any, m: any, x = 0, y = 0, z = 0, casts = true) => {
    const q = new T.Mesh(g, m);
    q.position.set(x, y, z);
    q.castShadow = casts;
    q.receiveShadow = true;
    ground.add(q);
    return q;
  };
  /* sand */
  const g = new T.PlaneGeometry(90, 134).rotateX(-HP),
    t = picture("sand");
  t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
  t.repeat.set(2, 2);
  add(
    g,
    new T.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0.35, color: "#e6b88a" }),
    6,
    -0.02,
    -40,
    false,
  );
  /* asphalt, worn and dusty */
  const road = paint(
    1024,
    1024,
    (g, w, h) => {
      g.fillStyle = "#39342f";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          q = rr(80, 260),
          a = g.createRadialGradient(x, y, 0, x, y, q),
          c = rnd() < 0.5 ? "30,26,24" : "104,88,72";
        a.addColorStop(0, `rgba(${c},.10)`);
        a.addColorStop(1, `rgba(${c},0)`);
        for (const dx of [-w, 0, w])
          for (const dy of [-h, 0, h]) {
            g.save();
            g.translate(dx, dy);
            g.fillStyle = a;
            g.fillRect(x - q, y - q, q * 2, q * 2);
            g.restore();
          }
      }
      const d = g.getImageData(0, 0, w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const n = (rnd() - 0.5) * 9;
        d.data[i] += n;
        d.data[i + 1] += n;
        d.data[i + 2] += n;
      }
      g.putImageData(d, 0, 0);
    },
    { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping },
  );
  road.repeat.set(1, (NEAR - FAR) / 10);
  const flat = (x0: number, x1: number, z0: number, z1: number, m: any, y = 0) =>
      add(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-HP), m, (x0 + x1) / 2, y, (z0 + z1) / 2, false),
    asphalt = new T.MeshStandardMaterial({ map: road, roughness: 0.95, envMapIntensity: 0.4 });
  flat(LEFTWALL, RIGHTWALL, GATE, NEAR, asphalt);
  flat(WAY[0] - 0.18, RIGHTWALL, FAR, GATE, asphalt);
  flat(WAY[1] + 0.2, RIGHTWALL, FAR, NEAR, std("#22262b", 0.55, 0.4), 0.02);
  /* walls: a low kerb of concrete with a rail */
  const concrete = std("#b9aa97", 0.9),
    iron = std("#6d675f", 0.45, 0.7);
  const wall = (x: number, z0: number, z1: number, h = 0.62) => {
    const long = z1 - z0,
      n = Math.floor(long / 2.2),
      m = new T.Matrix4(),
      posts = new T.InstancedMesh(new T.BoxGeometry(0.26, h + 0.12, 0.14), iron, n + 1);
    add(new T.BoxGeometry(0.16, h, long), concrete, x, h / 2, (z0 + z1) / 2);
    add(new T.BoxGeometry(0.22, 0.07, long), iron, x, h + 0.03, (z0 + z1) / 2);
    for (let i = 0; i <= n; i++) posts.setMatrixAt(i, m.makeTranslation(x, h / 2, z1 - 0.1 - i * 2.2));
    posts.castShadow = true;
    ground.add(posts);
  };
  wall(LEFTWALL, GATE, NEAR);
  wall(RIGHTWALL + 0.12, FAR, NEAR);
  wall(WAY[0] - 0.1, FAR, GATE);
  wall(WAY[1] + 0.1, FAR, GATE - 0.4, 0.5);
  const wide = WAY[0] - LEFTWALL;
  add(new T.BoxGeometry(wide, 0.62, 0.16), concrete, (WAY[0] + LEFTWALL) / 2, 0.31, GATE);
  add(new T.BoxGeometry(wide, 0.07, 0.22), iron, (WAY[0] + LEFTWALL) / 2, 0.65, GATE);
};
