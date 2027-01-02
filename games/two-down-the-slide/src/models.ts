// Who and what is on the slide: Ilse, Otto, the computer, ducks, trampolines, and what stands around.
import { INK, T, bare, ball, box, copy, egg, hoop, pill, rod } from "../../../shared/solid.ts";
import { RINGS } from "./look";

const SKIN = "#ffc9a0",
  WHITE = "#ffffff";
export interface Figure {
  g: any;
  /** Everything above the water line, to lean and turn. */
  body: any;
  arms: any[];
  head: any;
}
const part = (key: string, to: any, x: number, y: number, z: number, make: (g: any) => void, line?: number) => {
  const p = new T.Group();
  p.position.set(x, y, z);
  p.add(copy(key, make, line));
  to.add(p);
  return p;
};
/** 0 is Ilse, 1 is Otto, 2 is the computer. They look along -z. */
export const figure = (who: number): Figure => {
  const g = new T.Group(),
    body = new T.Group();
  g.add(body);
  part("ring" + who, body, 0, 0.34, 0, (r) => {
    hoop(r, 0.72, 0.3, RINGS[who]).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const s = hoop(r, 0.72, 0.31, "#fff6e0", 0, 0, 0, 0.42);
      s.rotation.x = Math.PI / 2;
      s.rotation.z = (i * Math.PI) / 3;
      bare(s);
    }
    if (who === 0) {
      /* a duck's head at the front */
      ball(r, 0.27, RINGS[0], 0, 0.52, -0.88);
      rod(r, 0.13, 0.4, RINGS[0], 0, 0.26, -0.86);
      egg(r, 0.24, 0.12, 0.26, "#ffd23f", 0, 0.48, -1.16);
      for (const x of [-0.12, 0.12]) bare(ball(r, 0.05, INK, x, 0.62, -1.08));
    }
  });
  if (who === 2) {
    part("robotbody", body, 0, 0.55, 0.05, (r) => {
      box(r, 0.8, 0.75, 0.6, "#cfd6e6", 0, 0.2, 0);
      box(r, 0.44, 0.3, 0.05, "#39415f", 0, 0.24, 0.31);
      bare(ball(r, 0.05, "#ff5a66", -0.1, 0.28, 0.35, true));
      bare(ball(r, 0.05, "#3ddc5a", 0.1, 0.28, 0.35, true));
    });
  } else
    part("body" + who, body, 0, 0.5, 0.05, (r) => {
      const suit = who ? WHITE : "#e84a8a";
      egg(r, 0.92, 0.95, 0.72, suit, 0, 0.22, 0);
      if (who)
        for (const y of [0.0, 0.24, 0.46])
          bare(egg(r, 0.95 - Math.abs(y - 0.2) * 0.5, 0.11, 0.76 - Math.abs(y - 0.2) * 0.4, "#e8463c", 0, y, 0));
      else
        for (const [x, y, z] of [
          [-0.25, 0.3, 0.28],
          [0.22, 0.12, 0.31],
          [0.05, 0.45, 0.27],
          [-0.1, 0.05, 0.33],
        ])
          bare(ball(r, 0.07, "#ffe27a", x, y, z));
    });
  const head = part("head" + who, body, 0, 1.36, 0, (h) => {
    if (who === 2) {
      box(h, 0.92, 0.72, 0.7, "#cfd6e6");
      box(h, 0.72, 0.34, 0.06, "#27304f", 0, 0.04, -0.36);
      for (const x of [-0.17, 0.17]) bare(ball(h, 0.09, "#39e0ff", x, 0.05, -0.39, true));
      rod(h, 0.03, 0.4, INK, 0, 0.55, 0);
      ball(h, 0.11, "#ff5a66", 0, 0.8, 0);
      for (const x of [-0.52, 0.52]) rod(h, 0.14, 0.1, "#8d95ad", x, 0, 0).rotation.z = Math.PI / 2;
      return;
    }
    egg(h, 1.02, 0.98, 0.95, SKIN);
    for (const x of [-0.5, 0.5]) ball(h, 0.13, SKIN, x, -0.05, 0.02);
    egg(h, 0.2, 0.18, 0.2, "#ff9f7a", 0, -0.08, -0.5);
    for (const x of [-0.2, 0.2]) {
      bare(egg(h, 0.13, 0.17, 0.08, INK, x, 0.08, -0.45));
      egg(h, 0.2, 0.14, 0.12, "#ffab8f", x * 1.6, -0.14, -0.38);
    }
    if (who) {
      /* Otto: a moustache, a snorkel and hardly any hair */
      for (const x of [-0.15, 0.15]) egg(h, 0.36, 0.16, 0.16, WHITE, x, -0.2, -0.47).rotation.z = x * 1.6;
      for (const x of [-0.46, 0.46]) egg(h, 0.18, 0.34, 0.4, WHITE, x, 0.12, 0.14);
      for (const x of [-0.2, 0.2]) hoop(h, 0.17, 0.045, "#1fa37a", x, 0.09, -0.46);
      const strap = hoop(h, 0.5, 0.035, "#1fa37a", 0, 0.1, 0);
      strap.rotation.x = Math.PI / 2;
      rod(h, 0.06, 0.9, "#ffd23f", 0.56, 0.4, -0.08);
      ball(h, 0.08, "#ff5a66", 0.56, 0.88, -0.08);
    } else {
      /* Ilse: a bathing cap with flowers, and round glasses */
      egg(h, 1.1, 0.8, 1.04, "#7fd6e8", 0, 0.24, 0.05);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          y = 0.36 + (i % 3) * 0.12,
          r = 0.52 - (i % 3) * 0.12;
        ball(h, 0.12, ["#ff5a8a", "#ffd23f", WHITE][i % 3], Math.sin(a) * r, y, 0.05 + Math.cos(a) * r);
      }
      for (const x of [-0.2, 0.2]) hoop(h, 0.16, 0.035, "#8a3bbd", x, 0.07, -0.48);
      const m = bare(hoop(h, 0.13, 0.03, "#8a2f1c", 0, -0.2, -0.44, Math.PI));
      m.rotation.z = Math.PI;
    }
  });
  const arms = [-1, 1].map((x) => {
    const a = part(`arm${who}`, body, x * 0.44, 0.86, 0, (r) => {
      if (who === 2) {
        rod(r, 0.09, 0.6, "#8d95ad", 0, 0.32, 0);
        ball(r, 0.17, "#cfd6e6", 0, 0.68, 0);
      } else {
        pill(r, 0.11, 0.45, SKIN, 0, 0.3, 0);
        ball(r, 0.16, SKIN, 0, 0.68, 0);
      }
    });
    a.rotation.z = -x * 0.9;
    return a;
  });
  /* feet over the front of the ring */
  for (const x of [-0.3, 0.3])
    part("foot" + who, body, x, 0.62, -0.86, (r) => {
      if (who === 2) box(r, 0.26, 0.4, 0.2, "#8d95ad", 0, 0.1, 0);
      else egg(r, 0.26, 0.42, 0.2, SKIN, 0, 0.1, 0);
    });
  return { g, body, arms, head };
};
export const duck = () =>
  copy("duck", (g) => {
    egg(g, 1.1, 0.75, 1.35, "#ffd23f", 0, 0.42, 0.1);
    egg(g, 0.5, 0.4, 0.4, "#ffd23f", 0, 0.68, 0.75);
    ball(g, 0.42, "#ffd23f", 0, 1.08, -0.35);
    egg(g, 0.42, 0.16, 0.42, "#ff7a1f", 0, 1.02, -0.82);
    for (const x of [-0.2, 0.2]) bare(ball(g, 0.08, INK, x, 1.18, -0.7));
    for (const x of [-0.52, 0.52]) egg(g, 0.2, 0.4, 0.8, "#f5b91f", x, 0.5, 0.15);
  });
export const jet = () =>
  copy(
    "jet",
    (g) => {
      for (let i = 0; i < 3; i++)
        for (const x of [-1, 1]) {
          const a = bare(box(g, 1.05, 0.05, 0.3, i === 1 ? "#ffffff" : "#19d3ff", x * 0.4, 0.1, 0.9 - i * 0.75, true));
          a.rotation.y = -x * 0.62;
        }
    },
    0,
  );
export const pad = (r: number) =>
  copy("pad" + r, (g) => {
    rod(g, r, 0.16, "#27304f", 0, 0, 0);
    bare(rod(g, r * 0.55, 0.05, "#ffd23f", 0, 0.1, 0));
    bare(rod(g, r * 0.28, 0.06, "#ff5a8a", 0, 0.11, 0));
    hoop(g, r, 0.24, "#ff5a8a").rotation.x = Math.PI / 2;
  });
/** What brings somebody back to the slide. */
export const balloons = () =>
  copy("balloons", (g) => {
    for (const [x, y, z, c] of [
      [-0.7, 2.3, 0, "#ff5a66"],
      [0.65, 2.5, 0.1, "#ffd23f"],
      [0, 3.2, -0.2, "#3ddc97"],
    ] as [number, number, number, string][]) {
      egg(g, 1.05, 1.3, 1.05, c, x, y, z);
      const s = bare(rod(g, 0.025, Math.hypot(x, y - 0.7), INK, x / 2, (y - 0.6) / 2, z / 2));
      s.rotation.z = -Math.atan2(x, y - 0.6);
    }
  });
/** A sign beside the rim: fly here. The blue one has a drop on it: down there the sparklers go out. */
export const arrow = (wet = false) =>
  copy("arrow" + wet, (g) => {
    const color = wet ? "#39a7ff" : "#ffd23f";
    if (wet) {
      ball(g, 0.2, "#ffffff", -0.1, 2.15, 0);
      rod(g, 0.17, 0.36, "#ffffff", -0.1, 2.38, 0, 0.01);
    }
    rod(g, 0.08, 1.5, "#fff3d6", 0, 0.3, 0);
    for (const y of [-0.24, 0.24]) {
      const a = box(g, 0.95, 0.26, 0.16, color, 0.12, 1.4 + y, 0);
      a.rotation.z = y > 0 ? -0.72 : 0.72;
    }
    box(g, 0.9, 0.26, 0.16, color, -0.35, 1.4, 0);
  });
/** A bowl of fire on a stand in the water: it lights the sparklers again. */
export const torch = () =>
  copy("torch", (g) => {
    rod(g, 0.1, 0.9, INK, 0, 0.4, 0);
    rod(g, 0.3, 0.36, "#c9523a", 0, 0.95, 0, 0.46);
    bare(egg(g, 0.62, 1.05, 0.62, "#ff8a1f", 0, 1.5, 0, true));
    bare(egg(g, 0.36, 0.66, 0.36, "#ffe27a", 0, 1.42, 0.16, true));
  });
/** One sparkler at the back of a ring, with its star of sparks as a part of its own. */
export const sparkler = () => {
  const g = new T.Group(),
    star = new T.Group();
  g.add(
    copy("sparkler", (s) => {
      rod(s, 0.045, 0.75, "#8d95ad", 0, 0.38, 0);
    }),
  );
  star.add(
    copy(
      "sparks",
      (s) => {
        bare(ball(s, 0.15, "#ffffff", 0, 0, 0, true));
        for (let i = 0; i < 4; i++)
          bare(box(s, 0.07, 0.8, 0.07, i % 2 ? "#ffd23f" : "#ffb02e", 0, 0, 0, true)).rotation.z = (i * Math.PI) / 4;
      },
      0,
    ),
  );
  star.position.y = 0.82;
  g.add(star);
  return { g, star };
};
export const lamp = () =>
  copy("lamp", (g) => {
    rod(g, 0.05, 0.9, INK, 0, 0.35, 0);
    ball(g, 0.24, "#ffe27a", 0, 0.95, 0, true);
  });
export const flag = () =>
  copy("flagpole", (g) => {
    rod(g, 0.06, 3, WHITE, 0, 1.4, 0);
    ball(g, 0.12, "#ffd23f", 0, 2.95, 0);
  });
export const cloth = () =>
  copy("flagcloth", (g) => {
    box(g, 0.05, 0.5, 0.5, "#ff5a66", 0, 0, -0.25);
    box(g, 0.05, 0.42, 0.45, WHITE, 0, 0, -0.72);
    box(g, 0.05, 0.34, 0.45, "#ff5a66", 0, 0, -1.17);
  });
export const arch = (w: number) =>
  copy("arch" + w, (g) => {
    for (const x of [-w - 0.5, w + 0.5]) {
      rod(g, 0.22, 5.2, "#fff6e0", x, 1.6, 0);
      ball(g, 0.36, "#ff5a66", x, 4.3, 0);
    }
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 2; j++)
        box(
          g,
          (w * 2 + 0.6) / 10,
          0.42,
          0.14,
          (i + j) % 2 ? "#27304f" : WHITE,
          -w - 0.3 + ((i + 0.5) * (w * 2 + 0.6)) / 10,
          3.3 + j * 0.42,
          0,
        );
  });
/** Things that stand in the water around the slide. */
export const props: Record<string, ((g: any) => void)[]> = {
  garden: [
    (g) => {
      /* a daisy as high as a house */
      rod(g, 0.5, 12, "#4aa84a", 0, 6, 0, 0.4);
      for (let i = 0; i < 9; i++)
        egg(g, 3, 0.7, 1.7, WHITE, Math.sin(i * 0.698) * 2.6, 12 + Math.cos(i * 0.698) * 2.6, 0).rotation.z =
          Math.PI / 2 - i * 0.698;
      ball(g, 1.5, "#ffc928", 0, 12, 0.3);
      egg(g, 4, 0.5, 1.6, "#57b84f", 1.8, 4, 0).rotation.z = 0.5;
    },
    (g) => {
      rod(g, 1, 7, "#9a6536", 0, 3.5, 0, 0.7);
      ball(g, 4.2, "#4aa84a", 0, 10, 0);
      ball(g, 3, "#74cf5e", 2, 12.4, 1);
      ball(g, 2.7, "#57b84f", -2.9, 9.4, 1.4);
    },
    (g) => {
      /* a watering can */
      rod(g, 2.6, 5, "#3aa0d8", 0, 2.4, 0, 2.3);
      rod(g, 0.45, 6, "#3aa0d8", 3.4, 3.4, 0).rotation.z = -0.8;
      rod(g, 1.1, 0.6, "#2f86b8", 5.6, 5.6, 0, 0.6).rotation.z = -0.8;
      hoop(g, 2.1, 0.3, "#2f86b8", -1.6, 4, 0);
    },
  ],
  sea: [
    (g) => {
      /* an island with a palm tree */
      egg(g, 13, 3, 11, "#ffe2a0", 0, 0, 0);
      for (let i = 0; i < 7; i++)
        rod(g, 0.5, 1.6, i % 2 ? "#b8793f" : "#a86a34", i * i * 0.07, 1.6 + i * 1.35, 0, 0.42);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          l = egg(g, 5, 0.35, 1.3, i % 2 ? "#3fae5f" : "#57c46f", 3.4 + Math.cos(a) * 2, 10.6, Math.sin(a) * 2);
        l.rotation.y = -a;
        l.rotation.z = -0.35;
      }
      for (const [x, z] of [
        [2.9, 0.6],
        [3.8, -0.5],
      ])
        ball(g, 0.5, "#8a5a2a", x, 10, z);
    },
    (g) => {
      /* a sailing boat */
      egg(g, 7, 2.6, 2.8, "#e8463c", 0, 0.7, 0);
      box(g, 5.8, 0.3, 2, "#fff3d6", 0, 1.8, 0);
      rod(g, 0.16, 8, "#a86a34", 0, 5.6, 0);
      const s = rod(g, 2.6, 6, WHITE, 1.2, 5.6, 0, 0.01);
      s.scale.set(0.8, 1, 0.08);
    },
    (g) => {
      /* a lighthouse */
      egg(g, 9, 3, 8, "#a39a8c", 0, 0, 0);
      for (let i = 0; i < 5; i++)
        rod(g, 2 - i * 0.18, 2.6, i % 2 ? WHITE : "#e8463c", 0, 2.4 + i * 2.6, 0, 1.84 - i * 0.18);
      rod(g, 1.2, 1.5, "#ffe27a", 0, 15.2, 0, 1.2, true);
      rod(g, 1.5, 1.2, "#e8463c", 0, 16.5, 0, 0.1);
    },
  ],
  ice: [
    (g) => {
      rod(g, 5, 9, "#dff4ff", 0, 4, 0, 1.2);
      rod(g, 3.4, 6, "#c5e8fb", 3.6, 2.6, 1, 0.8);
    },
    (g) => {
      /* a penguin on a floe */
      rod(g, 4, 0.8, WHITE, 0, 0.3, 0, 3.8);
      egg(g, 2.6, 4, 2.4, "#27304f", 0, 2.7, 0);
      egg(g, 2, 3.2, 1.2, WHITE, 0, 2.5, 0.75);
      for (const x of [-0.4, 0.4]) bare(ball(g, 0.17, INK, x, 3.9, 1.1));
      rod(g, 0.3, 0.8, "#ff8a1f", 0, 3.5, 1.4, 0.02).rotation.x = Math.PI / 2;
      for (const x of [-0.6, 0.6]) egg(g, 0.8, 0.3, 1.2, "#ff8a1f", x, 0.8, 0.8);
    },
    (g) => {
      for (const [x, z, h] of [
        [0, 0, 6],
        [3, 1.6, 4.4],
        [-2.6, 2, 5],
      ]) {
        rod(g, 0.5, 1.4, "#7a4a2a", x, 0.8, z);
        rod(g, 2.2, h * 0.6, "#2f7d6a", x, h * 0.45, z, 0.7);
        rod(g, 1.6, h * 0.5, WHITE, x, h * 0.85, z, 0.02);
      }
      egg(g, 11, 1.6, 9, WHITE, 0, 0, 1);
    },
  ],
  night: [
    (g) => {
      for (const [x, z, h, c] of [
        [0, 0, 15, "#3a357a"],
        [5, 1, 10, "#4a3f8c"],
        [-5, 2, 12, "#2f2c66"],
      ] as [number, number, number, string][]) {
        box(g, 4.4, h, 4.4, c, x, h / 2, z);
        for (let y = 2; y < h - 1; y += 2.4)
          for (const wx of [-1.1, 1.1])
            if ((y * 7 + wx * 3 + x) % 4 < 2.6) box(g, 1, 1.2, 0.1, "#ffe27a", x + wx, y, z + 2.22, true);
      }
    },
    (g) => {
      /* a paper lantern on the water */
      box(g, 2.4, 3, 2.4, "#ffb54a", 0, 2, 0, true);
      for (const y of [0.5, 3.5]) box(g, 2.8, 0.3, 2.8, "#a83a3a", 0, y, 0);
    },
  ],
  candy: [
    (g) => {
      /* a lollipop */
      rod(g, 0.45, 11, WHITE, 0, 5.5, 0);
      rod(g, 3.6, 1.2, "#ff5a8a", 0, 13, 0).rotation.x = Math.PI / 2;
      for (const r of [2.7, 1.6, 0.6]) bare(hoop(g, r, 0.26, WHITE, 0, 13, 0.6));
    },
    (g) => {
      /* a doughnut */
      hoop(g, 3.2, 1.6, "#e0a050", 0, 2, 0).rotation.x = 1.2;
      bare(hoop(g, 3.2, 1.5, "#ff7ab8", 0, 2.4, 0.12)).rotation.x = 1.2;
    },
    (g) => {
      /* an ice cream */
      rod(g, 0.2, 9, "#e0a050", 0, 4.5, 0, 3);
      ball(g, 3.2, "#fff0d2", 0, 10, 0);
      ball(g, 2.7, "#ff8fb0", 1, 13.4, 0);
      ball(g, 0.8, "#e8263c", 1.4, 16.4, 0);
    },
  ],
};
