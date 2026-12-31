// The place: three yards on a cliff behind each other, the river with its waterfall, the far bank, fences, gates, the pot and the big fire.
import { FAR, FIRE, GATE, ICE, LAST, LEFT, POT, RIGHT, TABLE, W, beltAt, type Spot } from "./places.ts";
import {
  T,
  ball,
  box,
  clamp,
  disc,
  falls,
  floeShape,
  melt,
  mesh,
  mix,
  netTex,
  noise,
  paint,
  pineShape,
  pixels,
  rnd,
  rod,
  water,
  type Geo,
  type Mesh,
  type Part,
} from "./shapes.ts";

const inst = (g: Geo, list: number[][], mat: any = paint, cast = false): Mesh => {
  const m = new T.InstancedMesh(g, mat, list.length),
    o = new T.Object3D();
  list.forEach(([x, y, z, s = 1, r = 0, high = s], i) => {
    o.position.set(x, y, z);
    o.scale.set(s, high, s);
    o.rotation.y = r;
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = cast;
  m.receiveShadow = !cast;
  m.frustumCulled = false;
  return m;
};
export interface Pad {
  m: Mesh;
  paint: (draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => void;
  move: (p: Spot) => void;
}
export interface Floe extends Spot {
  y: number;
  s: number;
  r: number;
  v: number;
  f: number;
}
/** Flames: cones inside each other that never stand still. */
const flames = (scene: any, x: number, y: number, z: number, big: number) => {
  const g = new T.Group(),
    all = [
      ["#ff5a1a", 0.5, 0.95],
      ["#ff9a26", 0.36, 1.4],
      ["#ffe27a", 0.2, 1.8],
    ].flatMap(([c, r, h], k) =>
      [0, 1, 2].map((i) => {
        const m = new T.Mesh(
            new T.ConeGeometry(r as number, h as number, 7).translate(0, (h as number) / 2, 0),
            new T.MeshBasicMaterial({ color: c }),
          ),
          a = i * 2.09 + k;
        m.position.set(Math.cos(a) * 0.3 * (1 - k * 0.3), 0, Math.sin(a) * 0.3 * (1 - k * 0.3));
        g.add(m);
        return m;
      }),
    );
  g.position.set(x, y, z);
  g.scale.setScalar(big);
  scene.add(g);
  return {
    g,
    burn: (t: number) =>
      all.forEach((m, i) => {
        m.scale.set(1 + Math.sin(t * 9 + i) * 0.12, 0.8 + Math.sin(t * 13 + i * 2.1) * 0.24, 1);
        m.rotation.z = Math.sin(t * 7 + i * 1.7) * 0.16;
      }),
  };
};

export const build = (scene: any) => {
  const add = (m: Mesh) => (scene.add(m), m);
  /* ---------- ground ---------- */
  const snowMap = pixels(
    256,
    256,
    (u, v) => {
      const n = noise(u * 6, v * 6, 6, 5);
      return [mix(206, 246, n), mix(219, 249, n), mix(238, 255, n)];
    },
    true,
  );
  snowMap.repeat.set(0.09, 0.09);
  const snow = new T.MeshLambertMaterial({ map: snowMap, color: "#f4f8ff" });
  /** Snow with soft hills. */
  const field = (x0: number, x1: number, z0: number, z1: number, high: number, y: number) => {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 0.9), Math.ceil((z1 - z0) / 0.9))
        .rotateX(-Math.PI / 2)
        .translate((x0 + x1) / 2, y, (z0 + z1) / 2),
      p = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        edge = clamp(Math.min(x - x0, x1 - x, z - z0, z1 - z), 0, 1);
      p.setY(i, y + noise(x * 0.4 + 50, z * 0.4 + 50) * high * edge);
      u.setXY(i, x, z);
    }
    g.computeVertexNormals();
    add(new T.Mesh(g, snow)).receiveShadow = true;
  };
  /** Trodden earth. Snow comes in from the edges. */
  const yard = (z0: number, deep: number, from: number) => {
    const map = pixels(512, Math.round((512 * deep) / 15), (u, v) => {
        const x = -7 + u * 15,
          z = v * deep,
          edge = Math.min(x + 7, 8 - x, z, deep - z),
          n = noise(x * 1.1 + 9, z * 1.1 + from, 1024, 5),
          f = noise(x * 5, z * 5 + from, 1024, 3),
          k = clamp((edge - 0.25 - (n - 0.42) * 3.2) * 2.2, 0, 1),
          d = 0.72 + f * 0.36 + (n - 0.5) * 0.5,
          path = 1 + clamp(1.25 - Math.abs(z - 3.2 - Math.sin(x * 0.5) * 0.7) * 0.5, 0, 1) * 0.1,
          s = 226 + f * 28;
        return [mix(s - 6, 139 * d * path, k), mix(s + 1, 104 * d * path, k), mix(Math.min(255, s + 14), 80 * d, k)];
      }),
      m = add(new T.Mesh(new T.PlaneGeometry(15, deep).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map })));
    m.position.set(0.5, 0.01, z0 + deep / 2);
    m.receiveShadow = true;
  };
  yard(0, 11.2, 9);
  yard(11, 10.1, 40);
  yard(20.9, 9.5, 71);
  field(-7.4, 60, 30, 58, 0.5, -0.12);
  field(7.9, 60, 0, 30.6, 0.2, -0.05);
  field(-9.2, 70, -46, FAR - 0.3, 1.5, -0.1);

  /* ---------- cliffs and banks ---------- */
  const rock = (long: number, high: number, x: number, z: number) => {
    const g = new T.PlaneGeometry(long, high, Math.ceil(long / 0.5), Math.ceil(high / 0.5)),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        t = 0.5 - b / high;
      p.setZ(i, (noise(a * 0.55 + 30, b * 0.55 + 30) - 0.45) * 1.7 * Math.min(1, t * 5) + t * 1.7);
      p.setX(i, a + (noise(a + 7, b + 70) - 0.5) * 0.3);
    }
    const f = g.toNonIndexed();
    f.computeVertexNormals();
    const n = f.attributes.normal,
      q = f.attributes.position,
      c = new T.Color(),
      col: number[] = [];
    for (let i = 0; i < q.count; i += 3) {
      const k = noise(q.getX(i) * 1.3 + 5, q.getY(i) * 1.3 + 99);
      c.set(
        n.getY(i) > 0.52 - k * 0.2 || q.getY(i) > high / 2 - 0.4 - k * 0.6
          ? "#dfe9f7"
          : k > 0.5
            ? "#73819a"
            : "#64718a",
      );
      for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
    }
    f.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    const m = add(new T.Mesh(f, paint));
    m.rotation.y = -Math.PI / 2;
    m.position.set(x, -high / 2, z);
  };
  rock(58, 10, -7.25, 28.8);
  rock(32, 10, -9.1, FAR - 16.1);
  const bank = (x0: number, x1: number, z: number, d: number) => {
    const parts: Part[] = [];
    for (let x = x0; x < x1; x += 0.75)
      parts.push([
        ball(0.5, 7, 5),
        (v) => (v.y > -0.28 ? "#eef5ff" : "#69788e"),
        x + rnd() * 0.3,
        -0.3,
        z + (rnd() - 0.5) * 0.22,
        { s: [1.1 + rnd() * 0.5, 0.62 + rnd() * 0.16, d + rnd() * 0.35], r: [0, rnd() * 0.5, 0] },
      ]);
    add(mesh(parts, false));
  };
  bank(-7.3, 42, 0.06, 0.55);
  bank(-9.3, 50, FAR, 1.1);

  /* ---------- the river, the waterfall, the pool below ---------- */
  const river = add(
    new T.Mesh(
      new T.PlaneGeometry(72, 17.4).rotateX(-Math.PI / 2),
      water(
        "#0f3850",
        "#2b6d86",
        "float d=min(-p.y-.12,p.y+16.4);col=mix(col,vec3(.88,.95,1.),smoothstep(.85+b*.9,.05,d)*.75);col=mix(col,vec3(.85,.94,1.),smoothstep(-8.3+b*1.5,-9.9,p.x)*.7);",
      ),
    ),
  );
  river.position.set(26, W, -8.5);
  const sheet = new T.PlaneGeometry(17.4, 9.2, 24, 8),
    sp = sheet.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((0.5 - sp.getY(i) / 9.2) * Math.PI * 0.5) * 0.9);
  const fall = add(new T.Mesh(sheet, falls()));
  fall.rotation.y = -Math.PI / 2;
  fall.position.set(-9.95, W - 4.6, -8.5);
  const pool = add(
    new T.Mesh(
      new T.PlaneGeometry(70, 130).rotateX(-Math.PI / 2),
      water(
        "#0c2f45",
        "#1f5870",
        "col=mix(col,vec3(.9,.97,1.),smoothstep(2.+b*3.,.3,length(vec2(max(0.,-10.8-p.x),max(0.,abs(p.y+8.5)-8.))))*.85);",
      ),
    ),
  );
  pool.position.set(-42, -9.6, 8);

  /* ---------- pines ---------- */
  const trees: number[][] = [];
  for (let i = 0; i < 90; i++)
    trees.push([-7.5 + rnd() * 62, 0.2, FAR - 1.4 - rnd() * 15, 0.85 + rnd() * 0.75, rnd() * 6]);
  for (let i = 0; i < 34; i++) trees.push([-5 + rnd() * 44, 0, 32 + rnd() * 12, 0.8 + rnd() * 0.6, rnd() * 6]);
  for (let i = 0; i < 22; i++) trees.push([10.5 + rnd() * 24, 0, 22.8 + rnd() * 7, 0.75 + rnd() * 0.5, rnd() * 6]);
  add(inst(pineShape(), trees));
  add(
    inst(
      disc(1.5),
      trees.map(([x, y, z, s]) => [x + 0.4, y + 0.28, z + 0.3, s]),
      new T.MeshBasicMaterial({ color: "#5c7ba6", transparent: true, opacity: 0.34, depthWrite: false }),
    ),
  );

  /* ---------- fences ---------- */
  const logs: number[][] = [],
    line = (x0: number, z0: number, x1: number, z1: number) => {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.4);
      for (let i = 0; i <= n; i++)
        logs.push([mix(x0, x1, i / n), -0.04 - rnd() * 0.12, mix(z0, z1, i / n), 0.95 + rnd() * 0.12, rnd() * 6]);
    },
    log = melt([
      [rod(0.19, 0.21, 1.15, 7), (v) => (Math.sin(Math.atan2(v.z, v.x) * 5) > 0.2 ? "#7a4f35" : "#69422c"), 0, 0.55, 0],
      [new T.SphereGeometry(0.235, 7, 3, 0, 6.2832, 0, 1.6), "#f3f8ff", 0, 1.08, 0, { s: [1, 0.72, 1] }],
    ]);
  line(-7, 0.7, -7, 30.4);
  line(8, 0.5, 8, 2.5);
  line(8, 6.5, 8, 12.6);
  line(8, 16.7, 8, 30.4);
  for (const g of [GATE, LAST]) {
    line(-6.6, g.z, g.x - 1.35, g.z);
    line(g.x + 1.35, g.z, 7.7, g.z);
    line(8.4, g.z, 34, g.z);
  }
  line(-6.6, 30.4, 34, 30.4);
  add(inst(log, logs, paint, true));

  /* ---------- gates: two wings and a padlock ---------- */
  const plank = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, r = 0): Part => [
      box(w, h, d),
      (_, n) => (n.y > 0.5 ? c : "#8a4c26"),
      x,
      y,
      z,
      { r: [0, r, 0] },
    ],
    gates = [GATE, LAST].map((g) => {
      const wings = [-1, 1].map((s) => {
          const parts: Part[] = [];
          for (let i = 0; i < 5; i++)
            parts.push([
              box(0.21, 1.3 + (i % 2) * 0.12, 0.1),
              i % 2 ? "#a9683a" : "#b9763f",
              -s * (0.14 + i * 0.23),
              0.72,
              0,
            ]);
          parts.push(
            plank(-s * 0.6, 0.42, 0.07, 1.16, 0.13, 0.06, "#7d4a2b"),
            plank(-s * 0.6, 1.08, 0.07, 1.16, 0.13, 0.06, "#7d4a2b"),
          );
          const m = add(mesh(parts));
          m.position.set(g.x + s * 1.18, 0, g.z);
          return m;
        }),
        posts = add(
          mesh(
            [-1, 1].flatMap((s): Part[] => [
              [rod(0.2, 0.23, 1.9, 9), "#6d432c", s * 1.33, 0.9, 0],
              [ball(0.24, 8, 5), "#f3f8ff", s * 1.33, 1.86, 0, { s: [1, 0.6, 1] }],
            ]),
          ),
        ),
        lock = add(
          mesh([
            [box(0.46, 0.4, 0.2), "#f2b92c", 0, 0, 0],
            [new T.TorusGeometry(0.15, 0.05, 6, 12, Math.PI), "#c4ccd6", 0, 0.2, 0],
            [rod(0.06, 0.06, 0.22, 8), "#3a2a18", 0, 0.03, 0, { r: [Math.PI / 2, 0, 0] }],
            [box(0.05, 0.13, 0.22), "#3a2a18", 0, -0.06, 0],
          ]),
        );
      posts.position.set(g.x, 0, g.z);
      lock.position.set(g.x, 0.78, g.z + 0.02);
      let open = 0;
      return {
        /** 0 shut, 1 open. */
        set: (k: number) => {
          open = k;
        },
        turn: (k: number, dt: number) => {
          open += (k - open) * Math.min(1, dt * 4);
          wings.forEach((m, i) => (m.rotation.y = (i ? -1 : 1) * open * 1.75));
          lock.visible = open < 0.05;
        },
      };
    });

  /* ---------- counters ---------- */
  for (const z of [4.5, 14.6])
    add(
      mesh([
        plank(7.72, 0.78, z, 0.42, 0.12, 3.9, "#cf8344"),
        plank(8.16, 0.78, z, 0.42, 0.12, 3.9, "#c1763a"),
        ...[-1.7, 0, 1.7].map((d) => plank(7.94, 0.36, z + d, 0.7, 0.72, 0.16, "#9a5a2f")),
      ]),
    );

  /* ---------- the grate where the catch lies, and the posts of the net ---------- */
  const G: Part[] = [
    plank(-2, 0.09, 0.42, 4.5, 0.2, 0.16, "#8d5735"),
    plank(-2, 0.09, 1.78, 4.5, 0.2, 0.16, "#8d5735"),
    plank(-4.2, 0.09, 1.1, 0.16, 0.2, 1.4, "#8d5735"),
    plank(0.2, 0.09, 1.1, 0.16, 0.2, 1.4, "#8d5735"),
    [box(4.3, 0.04, 1.3), "#141a24", -2, 0.03, 1.1],
  ];
  for (let i = 0; i < 13; i++) G.push([box(0.09, 0.07, 1.3), "#8794a6", -3.98 + i * 0.33, 0.13, 1.1]);
  add(mesh(G));
  const coils = [LEFT, RIGHT].map((p) => {
    const post = add(
      mesh([
        [rod(0.2, 0.24, 1.9, 10), "#7a4f35", 0, 0.75, 0],
        [box(0.78, 0.15, 0.17), "#a4683f", 0, 1.68, 0, { r: [0, 0.8, 0.25] }],
        [box(0.78, 0.15, 0.17), "#94582f", 0, 1.68, 0, { r: [0, -0.8, -0.25] }],
        [rod(0.55, 0.6, 0.1, 14), "#6a4630", 0, 0.05, 0],
      ]),
    );
    post.position.set(p.x, 0, p.z);
    const map = netTex.clone(),
      c = new T.Group(),
      a = new T.Mesh(rod(0.4, 0.44, 0.95, 16), new T.MeshLambertMaterial({ color: "#b39347" })),
      b = new T.Mesh(
        rod(0.415, 0.455, 0.955, 16),
        new T.MeshLambertMaterial({ color: "#f1dc92", map, alphaTest: 0.4 }),
      );
    map.repeat.set(7, 2);
    map.needsUpdate = true;
    a.castShadow = true;
    c.add(a, b);
    c.position.set(p.x, 0.6, p.z);
    scene.add(c);
    return c;
  });

  /* ---------- the kitchen: a pot on three legs over a fire of stones ---------- */
  const ring = (x: number, z: number, r: number, n: number, big: number): Part[] =>
      Array.from({ length: n }, (_, i): Part => {
        const a = (i / n) * 6.283;
        return [
          ball(0.5, 7, 5),
          (v) => (v.y > 0.16 * big ? "#a4aebd" : "#6f7b8d"),
          x + Math.cos(a) * r,
          0.12,
          z + Math.sin(a) * r,
          { s: [big, big * 0.8, big], r: [0, i, 0] },
        ];
      }),
    legs = (x: number, z: number, high: number, wide: number): Part[] =>
      [0.5, 2.6, 4.7].map((a) => [
        rod(0.06, 0.08, high * 1.08, 7),
        "#6d432c",
        x + (Math.cos(a) * wide) / 2,
        high / 2,
        z + (Math.sin(a) * wide) / 2,
        { r: [(-Math.sin(a) * wide) / high / 1.02, 0, (Math.cos(a) * wide) / high / 1.02] },
      ]);
  add(
    mesh([
      ...ring(POT.x, POT.z, 0.98, 10, 0.5),
      [disc(0.92), "#2b2320", POT.x, 0.03, POT.z],
      ...legs(POT.x, POT.z, 2.9, 1.25),
      [rod(0.03, 0.03, 1, 6), "#4a5260", POT.x, 2.25, POT.z],
      [new T.SphereGeometry(0.86, 18, 10, 0, 6.2832, 1.35, 1.8), "#39424f", POT.x, 1.12, POT.z, { s: [1, 0.92, 1] }],
      [new T.TorusGeometry(0.85, 0.07, 7, 22).rotateX(Math.PI / 2), "#56616f", POT.x, 1.3, POT.z],
      /* the table */
      plank(TABLE.x, 0.64, TABLE.z - 0.33, 2.1, 0.12, 0.6, "#cf8344"),
      plank(TABLE.x, 0.64, TABLE.z + 0.31, 2.1, 0.12, 0.6, "#c1763a"),
      ...[-0.85, 0.85].map((d) => plank(TABLE.x + d, 0.3, TABLE.z, 0.14, 0.6, 1, "#9a5a2f")),
    ]),
  );
  const soup = add(new T.Mesh(disc(0.82, 22), new T.MeshLambertMaterial({ color: "#5b7f92" })));
  soup.position.set(POT.x, 1.26, POT.z);
  const cookFire = flames(scene, POT.x, 0.08, POT.z, 0.72);

  /* ---------- the belt ---------- */
  const belt = new T.Group(),
    B: Part[] = [],
    N = 26;
  for (let i = 0; i <= N; i++) {
    const [x, , z] = beltAt(i / N),
      [a, , b] = beltAt(Math.min(1, i / N + 0.01)),
      [c, , d] = beltAt(Math.max(0, i / N - 0.01)),
      r = -Math.atan2(b - d, a - c);
    B.push([box(0.24, 0.1, 0.92), i % 2 ? "#4b5563" : "#414a57", x, 0.13, z, { r: [0, r, 0] }]);
    for (const s of [-1, 1])
      B.push([
        box(0.27, 0.2, 0.1),
        "#c1763a",
        x + Math.sin(r) * s * 0.5,
        0.13,
        z + Math.cos(r) * s * 0.5,
        { r: [0, r, 0] },
      ]);
  }
  belt.add(mesh(B));
  scene.add(belt);

  /* ---------- the big fire that nobody in the ad gets to see ---------- */
  const wood: Part[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    wood.push([
      rod(0.13, 0.15, 1.9, 7),
      i % 2 ? "#7a4f35" : "#69422c",
      FIRE.x + Math.cos(a) * 0.45,
      0.62,
      FIRE.z + Math.sin(a) * 0.45,
      { r: [Math.sin(a) * -0.6, 0, Math.cos(a) * 0.6] },
    ]);
  }
  add(
    mesh([
      ...ring(FIRE.x, FIRE.z, 1.5, 14, 0.62),
      [disc(1.4), "#2b2320", FIRE.x, 0.03, FIRE.z],
      ...wood,
      /* logs to sit on */
      ...[0.4, 1.5, 2.7, 3.7, 5.4].map((a): Part => [
        rod(0.24, 0.24, 1.7, 8),
        "#8a5a3a",
        FIRE.x + Math.cos(a) * 3.1,
        0.22,
        FIRE.z + Math.sin(a) * 2.7,
        { r: [Math.PI / 2, 0, a] },
      ]),
    ]),
  );
  const bigFire = flames(scene, FIRE.x, 0.2, FIRE.z, 1.7);

  /* ---------- signs on the ground, which read straight for the camera ---------- */
  const pad = (x: number, z: number, w: number, d: number): Pad => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = Math.round((256 * d) / w);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const m = add(
      new T.Mesh(
        new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
        new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false }),
      ),
    );
    m.position.set(x, 0.035, z);
    m.receiveShadow = true;
    m.renderOrder = 1;
    return {
      m,
      move: (p) => m.position.set(p.x, 0.035, p.z),
      paint: (draw) => {
        const g = c.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, c.width, c.height);
        draw(g, c.width, c.height);
        t.needsUpdate = true;
      },
    };
  };

  /* ---------- ice over the far half ---------- */
  const start: Floe[] = [];
  for (let z = ICE - 0.7, row = 0; z > FAR + 0.3; z -= 1.72, row++)
    for (let x = -8.4 + (row % 2); x < 32; x += 2.02)
      start.push({
        x: x + (rnd() - 0.5) * 0.3,
        z: z + (rnd() - 0.5) * 0.25,
        y: 0,
        s: 0.93 + rnd() * 0.12,
        r: rnd() * 6,
        v: 1.4 + rnd() * 2.2,
        f: 0,
      });
  const ice = add(
    inst(
      floeShape(),
      start.map(() => [0, 0, 0]),
    ),
  );
  return { coils, gates, soup, cookFire, belt, bigFire, pad, ice, floes: start };
};
export type Place = ReturnType<typeof build>;
